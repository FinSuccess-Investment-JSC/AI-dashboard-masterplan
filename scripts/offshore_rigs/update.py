#!/usr/bin/env python3
"""Pipeline thị trường giàn khoan ngoài khơi quốc tế — chạy toàn bộ:
   collectors (theo lịch) → raw → parse/normalize → reconcile → derive → validate → processed + CSV + JS → metadata.

    python scripts/offshore_rigs/update.py              # theo lịch (CI gọi 2 lần/ngày, mỗi nguồn tối đa 1 lần/ngày)
    python scripts/offshore_rigs/update.py --force      # chạy mọi collector ngay, tải lại cả trang lưu trữ
    python scripts/offshore_rigs/update.py --offline    # không tải, dựng lại từ raw có sẵn
    python scripts/offshore_rigs/update.py --rebuild    # không giữ observation cũ đã biến mất khỏi nguồn (dùng sau khi sửa parser)

Lịch kiểm tra (giờ Việt Nam): Westwood tháng — hằng ngày; Westwood tuần — thứ Hai, thứ Ba (hoặc khi bản mới nhất > 9 ngày);
S&P Global — thứ Sáu, thứ Bảy; Baker Hughes — ngày 1–12 hằng tháng; nguồn bổ sung (nhập tay) — đọc mỗi lần chạy.
Ngày 1 hằng tháng tải lại toàn bộ trang lưu trữ Westwood để bắt số bị sửa.

An toàn dữ liệu: collector lỗi → giữ raw cũ; observation đã có mà lần này không parse ra → giữ lại (trừ --rebuild);
kiểm tra có lỗi mức error → KHÔNG ghi đè file processed, chỉ ghi update_status; số công bố bị sửa → ghi history/changes.jsonl.
Exit code 1 khi có lỗi kiểm tra.
"""
from __future__ import annotations

import argparse
import csv
import json
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import collect_baker_hughes  # noqa: E402
import collect_sp_global  # noqa: E402
import collect_westwood  # noqa: E402
import normalize  # noqa: E402
import validate  # noqa: E402
from common import HISTORY, META, PROCESSED, SCHEMA, log, now_iso, obs_key, read_json, setup_logging, write_json  # noqa: E402

VN = timezone(timedelta(hours=7))
NUMERIC = {'value', 'numerator', 'denominator'}


def write_stable(path, data: dict) -> None:
    """Ghi file metadata chỉ khi nội dung đổi (bỏ qua generated_at) để git không đổi vô nghĩa mỗi lượt."""
    old = read_json(path, None)
    if old is not None and {k: v for k, v in old.items() if k != 'generated_at'} == json.loads(json.dumps({k: v for k, v in data.items() if k != 'generated_at'}, ensure_ascii=False)):
        return
    write_json(path, data)


def due(status: dict, key: str, today: str, ok_days: bool, force: bool) -> bool:
    s = status.get('sources', {}).get(key, {})
    return force or (ok_days and s.get('last_checked_date') != today)


def read_previous() -> list[dict]:
    p = PROCESSED / 'offshore_rigs_long.csv'
    if not p.exists():
        return []
    out = []
    with p.open(encoding='utf-8', newline='') as f:
        for r in csv.DictReader(f):
            o = {k: (r.get(k) or None) for k in SCHEMA}
            for k in NUMERIC:
                if o[k] is not None:
                    v = float(o[k])
                    o[k] = int(v) if v.is_integer() and '.' not in r[k] else v
            out.append(o)
    return out


def mark(status: dict, key: str, today: str, ok: bool, detail: dict) -> None:
    s = status.setdefault('sources', {}).setdefault(key, {})
    s.update(last_checked=now_iso(), last_checked_date=today, ok=ok, detail=detail)
    if ok:
        s['last_success'] = now_iso()


SOURCE_REGISTRY = {
    'westwood_monthly': {'provider': collect_westwood.PROVIDER, 'name': 'Offshore Energy Data Dashboard (monthly)', 'url': collect_westwood.url_of('offshore-energy-data-dashboard'),
                         'archive': [collect_westwood.url_of(s) for s in collect_westwood.MONTHLY_SEED[1:]], 'format': 'HTML văn bản + bảng backlog', 'access': 'công khai, không đăng nhập',
                         'automation': 'tự động (collect_westwood.py)', 'datasets': ['global_jackup_monthly', 'rig_supply_monthly', 'rig_contracting_activity', 'jackup_dayrates'],
                         'publication': 'hằng tháng, cuối tháng; số liệu là của THÁNG TRƯỚC (bản "November 2026" mô tả tháng 10/2026)',
                         'rights': 'Điều khoản westwoodenergy.com/terms-and-conditions: chỉ cho xem/in một bản; cấm sao chép, phân phối, khai thác thương mại nội dung khi không được phép. Chưa có cho phép tái phân phối số liệu — cần xác nhận trước khi đưa lên dashboard công khai.',
                         'definitions': 'Không có định nghĩa công khai cho committed, marketed available, cold-stacked, utilisation, backlog.'},
    'westwood_weekly': {'provider': collect_westwood.PROVIDER, 'name': 'Weekly Global Offshore Rig Count', 'url': collect_westwood.url_of('weekly-global-offshore-rig-count'),
                        'archive': [collect_westwood.url_of(s) for s in collect_westwood.WEEKLY_SEED[1:]], 'format': 'bảng HTML (jack-up, floating) theo thứ Hai', 'access': 'công khai',
                        'automation': 'tự động (collect_westwood.py)', 'datasets': ['global_offshore_weekly'], 'publication': 'hằng tuần, cập nhật theo tháng',
                        'rights': 'như trên', 'definitions': 'Floating = drillships + semisubmersibles (gộp). "Working"/"active" không định nghĩa.'},
    'sp_global_petrodata': {'provider': collect_sp_global.PROVIDER, 'name': 'Petrodata Weekly Offshore Rig Count', 'url': collect_sp_global.URL, 'format': 'bảng HTML theo khu vực (theo mô tả công khai)',
                            'access': 'HTTP 403 (Akamai) với request tự động từ VN, 08/12/2026; không lách chặn', 'automation': 'probe + nhập tay có trích dẫn (raw/sp_global/manual/)',
                            'datasets': ['regional_offshore_weekly'], 'publication': 'thứ Sáu hằng tuần', 'rights': 'Chưa kiểm được điều khoản (trang bị chặn).',
                            'definitions': 'Bảng gộp jack-up + semi + drillship → ALL_OFFSHORE.'},
    'baker_hughes_intl': {'provider': collect_baker_hughes.PROVIDER, 'name': 'International Rig Count', 'url': collect_baker_hughes.URLS[0], 'format': 'xlsx/xlsb tháng theo quốc gia, land/offshore',
                          'access': 'HTTP 403 (Akamai) cả hai host, 08/12/2026; không lách chặn', 'automation': 'probe + nhận file tải tay vào raw/baker_hughes/inbox/ (parser viết khi có file mẫu)',
                          'datasets': ['offshore_drilling_monthly'], 'publication': 'ngày làm việc cuối của tuần đầu mỗi tháng',
                          'rights': 'Chưa kiểm được (trang bị chặn).', 'definitions': 'Giàn đang khoan (activity), không phải utilisation. Không gồm Nga, Caspian, Iran, Sudan, Cuba, Triều Tiên, Trung Quốc trên bờ.'},
    'offshore_magazine': {'provider': 'Offshore Magazine', 'name': 'Data briefs', 'url': 'https://www.offshore-mag.com/rigs/news/55422158/data-briefs', 'access': 'Cloudflare challenge (403), 08/12/2026',
                          'automation': 'không', 'datasets': [], 'rights': 'chưa kiểm'},
}

DICTIONARY = {
    'committed_rigs': ('rigs', 'Số giàn "committed" theo Westwood, số tại thời điểm như câu gốc. Không đổi tên thành contracted/working.'),
    'committed_rigs_monthly_average': ('rigs', 'Số giàn committed Westwood ghi "averaged" (bình quân tháng) — chỉ ở 2023 đến đầu 2024; không nối với committed_rigs.'),
    'marketed_available_rigs': ('rigs', 'Giàn "marketed available" theo Westwood (đang chào thuê, chưa có việc).'),
    'cold_stacked_rigs': ('rigs', 'Giàn "cold-stacked" theo Westwood.'),
    'marketed_committed_utilisation': ('%', 'Westwood; đối chiếu = committed / (committed + marketed available).'),
    'total_fleet_utilisation': ('%', 'Westwood; đối chiếu = committed / (committed + marketed available + cold-stacked).'),
    'marketed_fleet': ('rigs', 'DERIVED = committed + marketed available.'),
    'total_fleet': ('rigs', 'DERIVED = committed + marketed available + cold-stacked (không gồm giàn đóng mới).'),
    'available_rig_ratio': ('%', 'DERIVED = marketed available / marketed fleet.'),
    'cold_stacked_ratio': ('%', 'DERIVED = cold-stacked / total fleet.'),
    'marketed_committed_utilisation_mom_pp': ('pp', 'DERIVED, điểm %.'), 'marketed_committed_utilisation_yoy_pp': ('pp', 'DERIVED, điểm %.'),
    'total_fleet_utilisation_mom_pp': ('pp', 'DERIVED, điểm %.'), 'total_fleet_utilisation_yoy_pp': ('pp', 'DERIVED, điểm %.'),
    'committed_rigs_yoy_pct': ('%', 'DERIVED.'), 'marketed_fleet_yoy_pct': ('%', 'DERIVED.'),
    'rig_count': ('rigs', 'Westwood weekly rig count (jack-up; floating = semi + drillship gộp), "as of" thứ Hai.'),
    'rig_count_yoy_pct': ('%', 'DERIVED, so tuần cách 364 ngày.'),
    'new_contracts': ('contracts', 'Số hợp đồng/fixture mới trong tháng (Westwood; một số kỳ gộp cả option được thực hiện — xem đoạn trích).'),
    'new_contract_days': ('rig-days', 'Tổng ngày của hợp đồng mới trong tháng.'),
    'new_contract_rig_years': ('rig-years', 'Rig-years Westwood công bố (không tự quy đổi).'),
    'contract_backlog_rig_years': ('rig-years', 'Backlog hợp đồng (Westwood), ảnh chụp theo cột tháng; bản sau có thể sửa số kỳ trước — chuỗi dùng ảnh chụp lần đầu.'),
    'fixture_dayrate': ('USD/day', 'Giá thuê của MỘT hợp đồng Westwood nêu làm ví dụ. Không phải giá bình quân thị trường; không nối thành chuỗi.'),
}

RIG_LABEL = {'JACKUP': 'Jack-up', 'SEMISUBMERSIBLE': 'Semi-submersible', 'DRILLSHIP': 'Drillship', 'FLOATER': 'Floating (semi + drillship)', 'ALL_OFFSHORE': 'Tất cả giàn ngoài khơi'}


def coverage_report(datasets: dict, status: dict, recon: list[dict], checks: dict, review: list[dict]) -> dict:
    rep = {'generated_at': now_iso(), 'datasets': {}, 'groups': {}}
    for name, d in datasets.items():
        obs = d['observations']
        by = {}
        for o in obs:
            by.setdefault((o['metric'], o['rig_type']), []).append(o)
        series = []
        for (m, rt), rows in sorted(by.items()):
            cov = validate.coverage_of(rows, d['frequency'])
            series.append({'metric': m, 'rig_type': rt, 'n_obs': len(rows), **{k: v for k, v in cov.items() if k != 'missing'}, 'missing_periods': cov['missing'][:60],
                           'n_missing': len(cov['missing']), 'reported': sum(o['data_status'] == 'REPORTED' for o in rows), 'derived': sum(o['data_status'] == 'DERIVED' for o in rows),
                           'flags': {f: sum(o['quality_flag'] == f for o in rows) for f in sorted({o['quality_flag'] for o in rows})}})
        providers = sorted({o['source_provider'] for o in obs})
        rep['datasets'][name] = {'title': d['title'], 'frequency': d['frequency'], 'providers': providers, 'n_obs': len(obs), 'series': series}
    rep['reconciliation'] = {'checked': len(recon), 'both_ok': sum(1 for r in recon if r['ok_marketed'] and r['ok_total']),
                             'failed': [r for r in recon if r['ok_marketed'] is False or r['ok_total'] is False],
                             'not_checkable': sum(1 for r in recon if r['ok_marketed'] is None or r['ok_total'] is None)}
    rep['validation'] = {'errors': checks['errors'], 'warnings': checks['warnings'], 'info': [i['message'] for i in checks['issues'] if i['level'] == 'info']}
    rep['review_queue'] = len(review)
    rep['groups'] = {
        'A_collected_verified': ['Westwood — global utilisation (marketed committed, total) jack-up / semi / drillship, tháng', 'Westwood — committed, marketed available, cold-stacked theo loại giàn, tháng',
                                 'Westwood — weekly rig count jack-up + floating (gộp), tuần từ 01/2021', 'Westwood — hợp đồng mới, ngày, rig-years, backlog (rig-years) theo loại giàn, tháng',
                                 'Westwood — giá thuê từng hợp đồng nêu trong bản tin (không phải giá thị trường)'],
        'B_source_exists_not_collected': ['S&P Global Petrodata — utilisation theo khu vực (Đông Nam Á, Trung Đông...), tuần: trang 403 với request tự động',
                                          'Baker Hughes — offshore rig count theo quốc gia, tháng: trang 403; chờ file tải tay', 'Westwood monthly trước 10/2022: trang 2022 chỉ có bản 11–12/2022 dạng văn bản',
                                          'Westwood weekly theo khu vực: chỉ có ở dạng ảnh biểu đồ (không OCR, không ước đọc)', 'Offshore Magazine data briefs: Cloudflare challenge'],
        'C_no_reliable_public_source_found': ['Giá thuê jack-up bình quân thị trường theo khu vực (Đông Nam Á, Trung Đông), standard/premium — chỉ có trong sản phẩm trả phí (S&P, Esgian, Westwood RigLogix)',
                                              'Utilisation riêng jack-up theo khu vực (Đông Nam Á, Trung Đông) dạng chuỗi thời gian',
                                              'Warm-stacked, newbuild, đang đóng, tái hoạt động, thanh lý dạng chuỗi số (Westwood chỉ nêu tên giàn rời rạc trong lời bình)',
                                              'Thời hạn hợp đồng bình quân, contracted rig years toàn thị trường'],
    }
    return rep


def run(a) -> int:
    today = datetime.now(VN).date()
    tstr, wd = today.isoformat(), today.weekday()   # 0 = thứ Hai
    status = read_json(META / 'update_status.json', {}) or {}
    status.setdefault('sources', {})
    if not a.offline:
        full = a.force or today.day == 1
        ww_weekly_last = status['sources'].get('westwood_weekly', {}).get('last_success')
        stale_w = not ww_weekly_last or (datetime.now(timezone.utc) - datetime.fromisoformat(ww_weekly_last.replace('Z', '+00:00'))).days > 9
        kinds = tuple(k for k, ok in (('monthly', due(status, 'westwood_monthly', tstr, True, a.force)), ('weekly', due(status, 'westwood_weekly', tstr, wd in (0, 1) or stale_w, a.force))) if ok)
        if kinds:
            st = collect_westwood.collect(kinds, full=full)
            for k in kinds:
                pages = {s: v for s, v in st.items() if v['kind'] == k}
                mark(status, f'westwood_{k}', tstr, bool(pages) and all(v.get('ok') for v in pages.values()), {'pages': pages, 'full': full})
        if due(status, 'sp_global_petrodata', tstr, wd in (4, 5), a.force):
            st = collect_sp_global.collect(True)
            mark(status, 'sp_global_petrodata', tstr, bool(st.get('ok')), st)
        if due(status, 'baker_hughes_intl', tstr, today.day <= 12, a.force):
            st = collect_baker_hughes.collect(True)
            mark(status, 'baker_hughes_intl', tstr, bool(st.get('ok')), st)
    rows, review = normalize.load_all()
    rows, conflicts = normalize.dedupe(rows)
    prev = read_previous()
    prev_rep = {obs_key(o): o for o in prev if o['data_status'] == 'REPORTED'}
    cur_keys = {obs_key(o) for o in rows}
    carried = [o for k, o in prev_rep.items() if k not in cur_keys]
    if carried and not a.rebuild:
        log.warning('giữ lại %d observation cũ không còn parse ra được (nguồn đổi/lỗi?)', len(carried))
        rows += carried
    recon = validate.reconcile(rows)
    rows = [o for o in rows if o['data_status'] != 'DERIVED'] + normalize.derive(rows)
    checks = validate.check(rows)
    # sửa số so với lần trước
    changes = []
    for o in rows:
        if o['data_status'] != 'REPORTED':
            continue
        k = obs_key(o)
        if k in prev_rep and prev_rep[k]['value'] != o['value']:
            changes.append({'detected_at': now_iso(), 'key': list(k), 'old': prev_rep[k]['value'], 'new': o['value'], 'url': o['source_url']})
    new_keys = len([1 for o in rows if o['data_status'] == 'REPORTED' and obs_key(o) not in prev_rep])
    if changes:
        HISTORY.mkdir(parents=True, exist_ok=True)
        with (HISTORY / 'changes.jsonl').open('a', encoding='utf-8', newline='') as f:
            for c in changes:
                f.write(json.dumps(c, ensure_ascii=False) + '\n')
    status.update(last_run=now_iso(), observations=len(rows), new_reported=new_keys, revised=len(changes), carried_over=0 if a.rebuild else len(carried),
                  conflicts=len(conflicts), validation={'errors': checks['errors'], 'warnings': checks['warnings']}, review_queue=len(review))
    if checks['errors']:
        status['last_error'] = {'at': now_iso(), 'issues': [i for i in checks['issues'] if i['level'] == 'error'][:50]}
        write_json(META / 'update_status.json', status)
        log.error('kiểm tra có %d lỗi — KHÔNG ghi đè processed (giữ dữ liệu tốt cũ). Xem metadata/update_status.json', checks['errors'])
        return 1
    status['last_successful_update'] = now_iso()
    out = normalize.write_outputs(rows, status)
    write_json(META / 'source_registry.json', {'sources': SOURCE_REGISTRY})
    write_json(META / 'data_dictionary.json', {'schema_fields': SCHEMA, 'enums': {'frequency': sorted(validate.FREQUENCY), 'rig_type': sorted(validate.RIG_TYPE), 'data_status': sorted(validate.DATA_STATUS), 'quality_flag': sorted(validate.QUALITY)},
                                               'rig_type_labels': RIG_LABEL, 'metrics': {k: {'unit': u, 'definition': d} for k, (u, d) in DICTIONARY.items()}})
    rep = coverage_report(out['datasets'], status, recon, checks, review)
    write_stable(META / 'coverage_report.json', rep)
    write_stable(META / 'review_queue.json', {'generated_at': now_iso(), 'items': review, 'conflicts': conflicts, 'validation_warnings': [i for i in checks['issues'] if i['level'] == 'warning']})
    status['changed_files'] = out['changed']
    write_json(META / 'update_status.json', status)
    log.info('offshore-rigs: %d obs · mới %d · sửa %d · giữ lại %d · cảnh báo %d · đối chiếu khớp %d/%d · đổi: %s', len(rows), new_keys, len(changes), 0 if a.rebuild else len(carried),
             checks['warnings'], rep['reconciliation']['both_ok'], rep['reconciliation']['checked'], out['changed'])
    return 0


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--force', action='store_true')
    ap.add_argument('--offline', action='store_true')
    ap.add_argument('--rebuild', action='store_true')
    a = ap.parse_args()
    setup_logging()
    return run(a)


if __name__ == '__main__':
    sys.exit(main())
