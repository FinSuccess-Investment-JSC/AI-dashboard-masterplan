#!/usr/bin/env python3
"""Chuẩn hóa: gộp observation các nguồn → dedup → chỉ tiêu dẫn xuất (DERIVED) → file processed + CSV + data/offshore-rigs.js.

Quy tắc dẫn xuất (chỉ tính khi đủ đầu vào, cùng nguồn, cùng kỳ, cùng loại giàn, cùng định nghĩa; không nội suy):
  marketed_fleet  = committed_rigs + marketed_available_rigs          (Westwood; chỉ kỳ committed là số tại thời điểm)
  total_fleet     = marketed_fleet + cold_stacked_rigs
    → hai phép cộng chỉ hợp lệ khi đối chiếu utilisation công bố khớp (validate.py); lệch thì vẫn giữ nhưng NEEDS_REVIEW
  available_rig_ratio  = marketed_available_rigs / marketed_fleet (%)
  cold_stacked_ratio   = cold_stacked_rigs / total_fleet (%)
  *_mom_pp / *_yoy_pp  = chênh lệch utilisation (điểm %) với tháng trước / cùng kỳ (chỉ khi kỳ so sánh có số)
  rig_count_yoy_pct    = rig count tuần / tuần cách đúng 364 ngày − 1
  committed_rigs_yoy_pct, marketed_fleet_yoy_pct
Không tính "uncontracted marketed rigs": Westwood dùng committed (không phải contracted) nên phép trừ chỉ trả lại marketed available.
Không tính spread Đông Nam Á − Trung Đông: chưa có chuỗi khu vực cùng định nghĩa (S&P bị chặn).
"""
from __future__ import annotations

import csv
import io
import json
import sys
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import collect_baker_hughes  # noqa: E402
import collect_sp_global  # noqa: E402
import collect_westwood  # noqa: E402
from common import BASE, META, PROCESSED, ROOT, SCHEMA, log, now_iso, obs, obs_key, read_json, write_json  # noqa: E402

WW = collect_westwood.PROVIDER
# Bước nhảy đồng thời ở cả hai chuỗi tuần Westwood (18/04 → 25/04/2022: jack-up 346 → 373, floating 115 → 138), không có lời giải thích
# trên trang; nghi Westwood mở rộng phạm vi đếm. Không sửa số; YoY đi qua mốc này gắn NEEDS_REVIEW.
WEEKLY_BREAKS = ['2022-04-25']


def load_all() -> tuple[list[dict], list[dict]]:
    allobs, review = [], []
    for name, mod in (('westwood', collect_westwood), ('sp_global', collect_sp_global), ('baker_hughes', collect_baker_hughes)):
        o, r = mod.parse()
        allobs += o
        review += [dict(x, source=name) for x in r]
    from manual_sources import load_manual
    o, r = load_manual('supplementary')
    allobs += o
    review += [dict(x, source='supplementary') for x in r]
    return allobs, review


def dedupe(rows: list[dict]) -> tuple[list[dict], list[dict]]:
    """Cùng khóa + cùng giá trị → giữ một. Cùng khóa khác giá trị → giữ bản đầu, gắn SOURCE_CONFLICT, ghi xung đột."""
    seen, out, conflicts = {}, [], []
    for o in rows:
        k = obs_key(o)
        if k not in seen:
            seen[k] = o
            out.append(o)
        elif seen[k]['value'] != o['value']:
            seen[k]['quality_flag'] = 'SOURCE_CONFLICT'
            conflicts.append({'key': list(k), 'kept': seen[k]['value'], 'other': o['value'], 'kept_url': seen[k]['source_url'], 'other_url': o['source_url']})
    return out, conflicts


def latest_vintage(rows: list[dict]) -> dict:
    """Mỗi (nguồn, tần suất, kỳ, vùng, loại giàn, chỉ tiêu) có thể có nhiều bản công bố; chuỗi dùng bản có quality VERIFIED công bố sớm nhất
    (ảnh chụp lần đầu), các bản sau chỉ để đối chiếu sửa số."""
    g = defaultdict(list)
    for o in rows:
        g[(o['source_provider'], o['frequency'], o['period_date'], o['region'], o['country'], o['rig_type'], o['metric'])].append(o)
    pick = {}
    for k, v in g.items():
        v.sort(key=lambda o: (o['quality_flag'] != 'VERIFIED', o['publication_date'] or ''))
        pick[k] = v[0]
    return pick


def derive(rows: list[dict]) -> list[dict]:
    pick = latest_vintage(rows)
    by = defaultdict(dict)   # (provider, freq, rig_type, region) → {period: {metric: obs}}
    for (prov, freq, period, region, country, rt, metric), o in pick.items():
        if country is None:
            by[(prov, freq, rt, region)].setdefault(period, {})[metric] = o
    out = []
    now = now_iso()

    def mk(src: dict, metric: str, value, unit: str, num, den, excerpt: str, definition: str, inputs: list[dict]):
        flag = 'VERIFIED' if all(i['quality_flag'] == 'VERIFIED' for i in inputs) else ('NEEDS_REVIEW' if any(i['quality_flag'] in ('NEEDS_REVIEW', 'SOURCE_CONFLICT') for i in inputs) else 'DEFINITION_UNCLEAR')
        out.append(obs(period_date=src['period_date'], period_start=src['period_start'], period_end=src['period_end'], publication_date=src['publication_date'],
                       frequency=src['frequency'], region=src['region'], country=src['country'], rig_type=src['rig_type'], metric=metric, original_metric_name=None,
                       value=value, unit=unit, numerator=num, denominator=den, source_provider=src['source_provider'], source_url=src['source_url'],
                       source_title=src['source_title'], source_excerpt=excerpt, source_definition=definition, data_status='DERIVED', retrieved_at=max(i['retrieved_at'] or '' for i in inputs) or now, quality_flag=flag))

    for (prov, freq, rt, region), periods in by.items():
        if prov != WW:
            continue
        P = sorted(periods)
        if freq == 'MONTHLY':
            for p in P:
                m = periods[p]
                c, a, cs = m.get('committed_rigs'), m.get('marketed_available_rigs'), m.get('cold_stacked_rigs')
                if c and a:
                    mf = c['value'] + a['value']
                    mk(c, 'marketed_fleet', mf, 'rigs', c['value'], a['value'], f"committed {c['value']} + marketed available {a['value']}",
                       'DERIVED: committed + marketed available (Westwood không công bố trực tiếp; chỉ hợp lệ khi đối chiếu marketed committed utilisation khớp).', [c, a])
                    m['marketed_fleet'] = out[-1]
                    mk(a, 'available_rig_ratio', round(100 * a['value'] / mf, 2), '%', a['value'], mf, f"{a['value']} / {mf}", 'DERIVED: marketed available / marketed fleet.', [c, a])
                    if cs:
                        tf = mf + cs['value']
                        mk(c, 'total_fleet', tf, 'rigs', mf, cs['value'], f"marketed fleet {mf} + cold-stacked {cs['value']}",
                           'DERIVED: committed + marketed available + cold-stacked (chỉ hợp lệ khi đối chiếu total utilisation khớp; không gồm giàn đang đóng mới).', [c, a, cs])
                        m['total_fleet'] = out[-1]
                        mk(cs, 'cold_stacked_ratio', round(100 * cs['value'] / tf, 2), '%', cs['value'], tf, f"{cs['value']} / {tf}", 'DERIVED: cold-stacked / total fleet.', [c, a, cs])
            for metric in ('marketed_committed_utilisation', 'total_fleet_utilisation'):
                for p in P:
                    cur = periods[p].get(metric)
                    if not cur:
                        continue
                    d = date.fromisoformat(p)
                    prev_m = (d.replace(day=1) - timedelta(days=1)).isoformat()
                    prev_y = collect_westwood.month_end(d.year - 1, d.month)
                    for ref, suffix, lab in ((prev_m, 'mom_pp', 'tháng trước'), (prev_y, 'yoy_pp', 'cùng kỳ năm trước')):
                        r0 = periods.get(ref, {}).get(metric)
                        if r0:
                            mk(cur, f'{metric}_{suffix}', round(cur['value'] - r0['value'], 2), 'pp', cur['value'], r0['value'], f"{cur['value']}% − {r0['value']}% ({lab} {ref[:7]})",
                               f'DERIVED: chênh lệch điểm % so với {lab}; utilisation công bố làm tròn số nguyên nên sai số ±1 điểm.', [cur, r0])
            for metric in ('committed_rigs', 'marketed_fleet'):
                for p in P:
                    cur = periods[p].get(metric)
                    d = date.fromisoformat(p)
                    r0 = periods.get(collect_westwood.month_end(d.year - 1, d.month), {}).get(metric)
                    if cur and r0 and r0['value']:
                        mk(cur, f'{metric}_yoy_pct', round(100 * (cur['value'] / r0['value'] - 1), 2), '%', cur['value'], r0['value'], f"{cur['value']} / {r0['value']} − 1",
                           f'DERIVED: {metric} so cùng kỳ năm trước.', [cur, r0])
        elif freq == 'WEEKLY':
            for p in P:
                cur = periods[p].get('rig_count')
                ref = (date.fromisoformat(p) - timedelta(days=364)).isoformat()
                r0 = periods.get(ref, {}).get('rig_count')
                if cur and r0 and r0['value']:
                    brk = [b for b in WEEKLY_BREAKS if ref < b <= p]
                    mk(cur, 'rig_count_yoy_pct', round(100 * (cur['value'] / r0['value'] - 1), 2), '%', cur['value'], r0['value'], f"{cur['value']} / {r0['value']} (tuần {ref}) − 1",
                       'DERIVED: rig count so với tuần cách đúng 52 tuần; không so khi tuần đó thiếu.' + (f' Kỳ so sánh đi qua bước nhảy {brk[0]} (nghi đổi phạm vi đếm) — không dùng làm tăng trưởng thật.' if brk else ''), [cur, r0])
                    if brk:
                        out[-1]['quality_flag'] = 'NEEDS_REVIEW'
    return out


# ---------------------------------------------------------------- datasets
DATASETS = {
    'global_jackup_monthly': dict(title='Global Jack-up Utilisation & fleet (monthly)', freq='MONTHLY', rig={'JACKUP'},
                                  metrics={'marketed_committed_utilisation', 'total_fleet_utilisation', 'committed_rigs', 'committed_rigs_monthly_average', 'marketed_available_rigs',
                                           'cold_stacked_rigs', 'marketed_fleet', 'total_fleet', 'available_rig_ratio', 'cold_stacked_ratio', 'marketed_committed_utilisation_mom_pp',
                                           'marketed_committed_utilisation_yoy_pp', 'total_fleet_utilisation_mom_pp', 'total_fleet_utilisation_yoy_pp', 'committed_rigs_yoy_pct', 'marketed_fleet_yoy_pct'}),
    'global_offshore_weekly': dict(title='Weekly Global Offshore Rig Count', freq='WEEKLY', rig=None, metrics={'rig_count', 'rig_count_yoy_pct'}),
    'regional_offshore_weekly': dict(title='Regional Offshore Rig Utilisation (weekly)', freq='WEEKLY', rig=None, metrics={'total_rigs', 'marketed_rigs', 'contracted_rigs', 'marketed_utilisation', 'total_fleet_utilisation'}, providers={collect_sp_global.PROVIDER}),
    'rig_supply_monthly': dict(title='Global Rig Supply & Availability (monthly, all rig types)', freq='MONTHLY', rig=None,
                               metrics={'committed_rigs', 'committed_rigs_monthly_average', 'marketed_available_rigs', 'cold_stacked_rigs', 'marketed_fleet', 'total_fleet', 'available_rig_ratio', 'cold_stacked_ratio',
                                        'marketed_committed_utilisation', 'total_fleet_utilisation', 'warm_stacked_rigs', 'newbuild_rigs', 'rigs_under_construction', 'reactivated_rigs', 'retired_rigs'}),
    'rig_contracting_activity': dict(title='Rig Contracting Activity & Backlog', freq='MONTHLY', rig=None, metrics={'new_contracts', 'new_contract_days', 'new_contract_rig_years', 'contract_backlog_rig_years'}, all_vintages=True),
    'offshore_drilling_monthly': dict(title='Offshore Drilling Activity — Baker Hughes (monthly)', freq='MONTHLY', rig=None, metrics={'offshore_rig_count'}, providers={collect_baker_hughes.PROVIDER}),
    'jackup_dayrates': dict(title='Dayrates — contract-level fixtures (no market average series)', freq='EVENT', rig=None, metrics={'fixture_dayrate', 'market_avg_dayrate', 'new_fixture_avg_dayrate'}, all_vintages=True),
}


def build_datasets(rows: list[dict]) -> dict:
    out = {}
    for name, d in DATASETS.items():
        sel = [o for o in rows if o['frequency'] == d['freq'] and o['metric'] in d['metrics'] and (d['rig'] is None or o['rig_type'] in d['rig'])
               and ('providers' not in d or o['source_provider'] in d['providers'])]
        if not d.get('all_vintages'):
            pick = latest_vintage(sel)
            sel = list(pick.values())
        sel.sort(key=lambda o: (o['metric'], o['rig_type'] or '', o['region'] or '', o['country'] or '', o['period_date'] or '', o['publication_date'] or ''))
        out[name] = {'dataset': name, 'title': d['title'], 'frequency': d['freq'], 'observations': sel}
    return out


def to_csv(rows: list[dict]) -> str:
    buf = io.StringIO()
    w = csv.DictWriter(buf, fieldnames=SCHEMA, lineterminator='\n')
    w.writeheader()
    for o in sorted(rows, key=lambda o: (o['source_provider'], o['frequency'], o['metric'], o['rig_type'] or '', o['period_date'] or '', o['publication_date'] or '')):
        w.writerow(o)
    return buf.getvalue()


def dashboard_js(datasets: dict, status: dict) -> str:
    """Bản gọn cho dashboard: chuỗi [kỳ, giá trị, cờ] theo (chỉ tiêu, loại giàn); nguồn + ngày cập nhật. Không có đoạn trích dài."""
    series = {}
    for name in ('global_jackup_monthly', 'global_offshore_weekly', 'rig_supply_monthly', 'rig_contracting_activity'):
        for o in datasets[name]['observations']:
            if name == 'rig_contracting_activity' and o['metric'] == 'contract_backlog_rig_years' and o['quality_flag'] != 'VERIFIED':
                continue   # chỉ ảnh chụp lần đầu
            k = f"{o['metric']}|{o['rig_type']}"
            s = series.setdefault(k, {'metric': o['metric'], 'rig_type': o['rig_type'], 'unit': o['unit'], 'frequency': o['frequency'], 'source': o['source_provider'], 'points': {}})
            s['points'][o['period_date']] = [o['value'], o['quality_flag'][0] if o['quality_flag'] != 'VERIFIED' else None, o['data_status'] == 'DERIVED' or None]
    for s in series.values():
        s['points'] = [[p, *v] for p, v in sorted(s['points'].items())]
    fx = [{'date': o['period_date'], 'rig_type': o['rig_type'], 'usd_day': o['value'], 'contract': o['original_metric_name'], 'url': o['source_url']} for o in datasets['jackup_dayrates']['observations']]
    payload = {'schema': 1, 'built_at': now_iso(), 'note': 'Thị trường giàn khoan ngoài khơi quốc tế. Westwood dùng "committed" (không đổi thành contracted); floating = semi + drillship gộp. Điểm thiếu không nối.',
               'sources': {'westwood_monthly': collect_westwood.url_of('offshore-energy-data-dashboard'), 'westwood_weekly': collect_westwood.url_of('weekly-global-offshore-rig-count')},
               'status': {k: {'last_success': v.get('last_success'), 'ok': v.get('ok')} for k, v in status.get('sources', {}).items()},
               'series': sorted(series.values(), key=lambda s: (s['metric'], s['rig_type'] or '')), 'fixtures': fx}
    return 'window.OFFSHORE_RIGS = ' + json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + ';\n'


def write_outputs(rows: list[dict], status: dict) -> dict:
    ds = build_datasets(rows)
    changed = []
    for name, d in ds.items():
        if write_json(PROCESSED / f'{name}.json', d):
            changed.append(name)
    csv_text = to_csv(rows)
    p = PROCESSED / 'offshore_rigs_long.csv'
    if not p.exists() or p.read_bytes() != csv_text.encode('utf-8'):
        p.write_bytes(csv_text.encode('utf-8'))
        changed.append('offshore_rigs_long.csv')
    js = dashboard_js(ds, status)
    jp = ROOT / 'data' / 'offshore-rigs.js'
    old = jp.read_bytes().decode('utf-8') if jp.exists() else ''
    # built_at không tính là thay đổi
    import re
    if re.sub(r'"built_at":"[^"]+"', '', old) != re.sub(r'"built_at":"[^"]+"', '', js):
        jp.write_bytes(js.encode('utf-8'))
        changed.append('data/offshore-rigs.js')
    return {'datasets': ds, 'changed': changed}


if __name__ == '__main__':
    from common import setup_logging
    setup_logging()
    rows, review = load_all()
    rows, conflicts = dedupe(rows)
    rows += derive(rows)
    r = write_outputs(rows, read_json(META / 'update_status.json', {}) or {})
    log.info('normalize: %d observations, %d xung đột, đổi: %s', len(rows), len(conflicts), r['changed'])
