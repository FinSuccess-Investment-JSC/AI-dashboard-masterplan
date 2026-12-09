#!/usr/bin/env python3
"""Build data/power-plan8.js + data/power-plan8-tables.json for Điện › Chính sách › 1.1 (Quy hoạch điện VIII cập nhật).

Nguồn: Thuyết minh chung Đề án ĐC cập nhật QHĐ VIII, bản thảo lần 4 (Viện Năng lượng, 11/2026; PDF người dùng gửi).
Đầu vào: data/power-plan8/toc.json (mục lục: 156 bảng, 114 hình, mục nội dung) và các file chương
data/power-plan8/ch*.json (schema: tables, figures, sections, series, projects, grid, checks, gaps).
    python3 scripts/build_power_plan8.py
Build dừng khi số liệu sai kiểu (NaN, chuỗi trong ô số của series) hoặc mốc dự án sai định dạng.
"""
import json
import math
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / 'data' / 'power-plan8'
OUT = ROOT / 'data' / 'power-plan8.js'
OUT_T = ROOT / 'data' / 'power-plan8-tables.json'

DOC = {
    'name': 'Đề án Điều chỉnh cập nhật Quy hoạch phát triển điện lực quốc gia thời kỳ 2021–2030, tầm nhìn đến năm 2050 · Thuyết minh chung',
    'short': 'Quy hoạch điện VIII điều chỉnh cập nhật · Thuyết minh chung',
    'author': 'Viện Năng lượng (Bộ Công Thương)',
    'version': 'Bản thảo lần 4',
    'date': '2026-11-23',
    'date_label': '23/11/2026',
    'date_note': 'Bìa ghi tháng 11/2026; ngày 23/11/2026 theo tên file',
    'status': 'Dự thảo · số liệu chưa phê duyệt',
    'scenario': 'KB2A',
    'scenario_text': 'KB2A: giới hạn CO₂ ngành điện bằng 60% giới hạn ngành năng lượng, không tính chi phí carbon, phụ tải cao; kế thừa dự án theo tiến độ phương án 1. Đề án chọn làm kịch bản chính (mục 5.3.3, tr. 233).',
    'pages': 409,
    'baseline': {'label': 'QĐ 768/QĐ-TTg (15/04/2025)', 'url': 'https://chinhphu.vn/default.aspx?docid=213388&pageid=27160'},
}
QUESTION = 'Đến 2030, hệ thống cần đáp ứng bao nhiêu nhu cầu, sử dụng những nguồn nào và mở rộng về đâu?'
CHAPTERS = {'1': 'Bối cảnh, thực trạng', '2': 'Dự báo nhu cầu điện', '3': 'Thông số đầu vào', '4': 'Quan điểm, mục tiêu', '5': 'Phát triển nguồn điện',
            '6': 'Lưới điện truyền tải', '7': 'Vốn đầu tư', '8': 'Đất đai, môi trường', '9': 'Kết luận và kiến nghị'}
# Chủ đề → tab hiển thị.
WHERE = {'context': 'Nhu cầu điện', 'demand': 'Nhu cầu điện', 'demand_sector': 'Nhu cầu điện', 'demand_new': 'Nhu cầu điện', 'region': 'Nhu cầu điện', 'assumption': 'Nhu cầu điện',
         'inputs': 'Nguồn điện', 'cost': 'Nguồn điện', 'fuel': 'Nguồn điện', 'fuel_supply': 'Nguồn điện', 'potential': 'Nguồn điện', 'target': 'Nguồn điện', 'grid_input': 'Nguồn điện',
         'capacity': 'Tổng quan, Nguồn điện', 'generation': 'Nguồn điện', 'scenario': 'Nguồn điện', 'sensitivity': 'Nguồn điện', 'tmax': 'Nguồn điện', 'curtailment': 'Nguồn điện',
         'system_cost': 'Nguồn điện', 'grid_compare': 'Nguồn điện', 'hhi': 'Nguồn điện', 'import_dependency': 'Nguồn điện', 'emission': 'Nguồn điện, Vốn & thực hiện',
         'project': 'Dự án', 'grid': 'Lưới điện', 'grid_project': 'Lưới điện', 'capex': 'Vốn & thực hiện', 'land': 'Vốn & thực hiện', 'environment': 'Vốn & thực hiện',
         'recommendation': 'Vốn & thực hiện', 'kpi': 'Vốn & thực hiện', 'other': 'Dữ liệu hồ sơ'}
SUPPLY_TOPICS = [('tmax', 'Giờ huy động (Tmax)'), ('curtailment', 'Cắt giảm năng lượng tái tạo'), ('system_cost', 'Chi phí hệ thống và chi phí sản xuất điện'),
                 ('emission', 'Phát thải CO₂'), ('import_dependency', 'Phụ thuộc năng lượng nhập khẩu'), ('hhi', 'Mức tập trung cơ cấu nguồn (HHI)'),
                 ('grid_compare', 'Lưới truyền tải theo kịch bản'), ('sensitivity', 'Phương án thay thế và độ nhạy'), ('cost', 'Chi phí công nghệ và LCOE (đầu vào)'),
                 ('fuel', 'Giá nhiên liệu đến nhà máy'), ('fuel_supply', 'Nguồn nhiên liệu sơ cấp'), ('potential', 'Tiềm năng năng lượng tái tạo'),
                 ('target', 'Mục tiêu phát triển (Chương 4)'), ('grid_input', 'Phân vùng và giới hạn truyền tải đầu vào mô hình')]
PROJECT_CATS = {'nuclear': 'Điện hạt nhân', 'coal': 'Nhiệt điện than', 'gas': 'Khí nội địa', 'lng': 'LNG', 'hydro': 'Thủy điện', 'phs': 'Thủy điện tích năng',
                'wind_offshore': 'Gió ngoài khơi', 'wind': 'Gió', 'solar': 'Mặt trời', 'import': 'Nhập khẩu', 'biomass': 'Sinh khối', 'biomass_other': 'Sinh khối, khác',
                'oil': 'Dầu', 'flex': 'Nhiệt điện linh hoạt', 'bess': 'Pin lưu trữ'}
COD = re.compile(r'^(từ \d{4}.*|\d{4}(\s*[–-]\s*\d{4}|-\d{2})?|T\d{1,2}/\d{4}|hiện có.*|đã vận hành.*)$', re.I)


def load_parts():
    parts = []
    for f in sorted(DIR.glob('ch*.json')):
        try:
            parts.append((f.name, json.loads(f.read_text(encoding='utf-8'))))
        except json.JSONDecodeError as e:
            sys.exit(f'{f.name}: JSON lỗi {e}')
    return parts


def num_ok(v):
    return v is None or (isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v))


def main():
    toc = json.loads((DIR / 'toc.json').read_text(encoding='utf-8'))
    parts = load_parts()
    errors, warns = [], []
    tables, figures, series, projects, sections, checks, gaps = {}, {}, [], [], [], [], []
    grid = {'regions': [], 'flows': [], 'works': [], 'volumes': []}
    seen_ser, seen_prj, seen_dup = set(), set(), set()
    for name, d in parts:
        for t in d.get('tables', []):
            tid = t.get('id')
            if str(tid).startswith('Bảng không số'):  # hai agent cùng nạp bảng giá CO₂ không đánh số ở tr. 204
                tid = 'Bảng không số tr. 204'
                t = {**t, 'id': tid}
            if tid in tables:
                warns.append(f'{name}: {tid} trùng, giữ bản đầu')
                continue
            tables[tid] = {**t, '_file': name}
        for f in d.get('figures', []):
            if f.get('id') not in figures:
                figures[f['id']] = {**f, '_file': name}
        for s in d.get('series', []):
            sid = s.get('id') or f"{s.get('topic')}.{s.get('scenario')}.{s.get('key')}"
            if sid in seen_ser:
                sid = f'{sid}#{name[:-5]}'
            seen_ser.add(sid)
            vals = s.get('values') or {}
            bad = [k for k, v in vals.items() if not num_ok(v)]
            if bad:
                errors.append(f'{name}: series {sid} có giá trị không phải số ở {bad[:4]}')
            # Phương án cũ (cột "ĐC QHĐ VIII", "trước cập nhật") chỉ giữ để tra cứu/CSV, không lên chart.
            legacy = bool(re.search(r'ĐC QHĐ ?(VIII|8)|trước cập nhật|QĐ 768', ' '.join(str(s.get(k, '')) for k in ('scenario', 'metric'))))
            series.append({**s, 'id': sid, 'values': {str(k): v for k, v in vals.items()}, **({'legacy': True} if legacy else {})})
        for p in d.get('projects', []):
            pid = p.get('id') or re.sub(r'\W+', '_', p.get('name', '')).lower()
            dup = (re.sub(r'\s*\(.*?\)\s*', '', str(p.get('name', ''))).strip().lower(), p.get('mw'), (re.search(r'Bảng \d+\.\d+', str(p.get('src', ''))) or [''])[0])
            if dup in seen_dup:  # cùng dự án, cùng bảng nguồn do hai agent nạp (Bảng 3.11)
                continue
            seen_dup.add(dup)
            if pid in seen_prj:
                pid = f'{pid}_{name[:-5]}'
            seen_prj.add(pid)
            cod = p.get('cod')
            if cod not in (None, '') and not COD.match(str(cod).strip()):
                warns.append(f'{name}: dự án {pid} mốc lạ "{cod}" (hiển thị nguyên văn)')
            if not num_ok(p.get('mw')):
                errors.append(f'{name}: dự án {pid} mw không phải số: {p.get("mw")}')
            projects.append({**p, 'id': pid})
        for s in d.get('sections', []):
            sections.append(s)
        g = d.get('grid') or {}
        for k in grid:
            grid[k] += g.get(k, [])
        checks += [f'[{name}] {c}' for c in d.get('checks', [])]
        gaps += [f'[{name}] {c}' for c in d.get('gaps', [])]
    # Inventory: mọi bảng/hình trong mục lục phải có đích (đã nạp, tham chiếu hoặc ghi rõ chưa đọc được).
    inv = []
    for it in toc['items']:
        src = (tables if it['kind'] == 'table' else figures).get(it['id'])
        topic = (src or {}).get('topic') or 'other'
        if src is None:
            status = 'missing'
        elif it['kind'] == 'table':
            status = src.get('status') or 'extracted'
        else:
            status = 'data' if src.get('status') == 'data' or src.get('data') else (src.get('status') if src.get('status') in ('unreadable',) else 'referenced')
        inv.append({'id': it['id'], 'kind': it['kind'], 'chapter': it['chapter'], 'title': it['title'], 'page': (src or {}).get('page') or it['page'],
                    'topic': topic, 'status': status, 'where': 'Dữ liệu hồ sơ' + (', ' + WHERE[topic] if topic in WHERE and WHERE[topic] != 'Dữ liệu hồ sơ' else '')})
    extra = sorted(set(tables) | set(figures) - {i['id'] for i in inv})
    for x in extra:
        if x in {i['id'] for i in inv}:
            continue
        s = tables.get(x) or figures.get(x)
        ch = (re.search(r'(\d+)\.', x) or [None, '?'])[1]
        inv.append({'id': x, 'kind': 'table' if x.startswith('Bảng') else 'figure', 'chapter': ch, 'title': s.get('title', ''), 'page': s.get('page', ''), 'topic': s.get('topic') or 'other',
                    'status': s.get('status') or 'extracted', 'where': 'Dữ liệu hồ sơ'})
        warns.append(f'{x} không có trong mục lục, vẫn nạp')
    # KPI tổng quan: chọn chuỗi đúng định nghĩa bảng; thiếu thì để trống, không thay bằng số khác.
    def find(pred):
        return next((s for s in series if pred(s)), None)
    nat = lambda s: s.get('region') in (None, '', 'Toàn quốc')
    k_dem = find(lambda s: s.get('topic') == 'demand' and s.get('key') == 'demand_total' and 'cao' in str(s.get('scenario', '')).lower() and nat(s))
    k_pmax = find(lambda s: s.get('topic') == 'capacity' and s.get('key') == 'pmax' and s.get('scenario') == 'KB2A' and nat(s)) or \
        find(lambda s: s.get('topic') == 'demand' and s.get('key') == 'pmax' and 'cao' in str(s.get('scenario', '')).lower() and nat(s))
    k_cap = find(lambda s: s.get('topic') == 'capacity' and s.get('scenario') == 'KB2A' and (s.get('key') == 'total' or s.get('is_total')) and s.get('key') != 'pmax' and nat(s))
    k_gen = find(lambda s: s.get('topic') == 'generation' and s.get('scenario') == 'KB2A' and (s.get('key') == 'total' or s.get('is_total')) and nat(s))
    kpis = [{'label': 'Điện thương phẩm', 'series': k_dem and k_dem['id'], 'scope': 'phụ tải cao (dùng cho KB2A)'},
            {'label': 'Phụ tải cực đại (Pmax)', 'series': k_pmax and k_pmax['id'], 'scope': (k_pmax or {}).get('scenario', '')},
            {'label': 'Tổng công suất đặt', 'series': k_cap and k_cap['id'], 'scope': 'KB2A'},
            {'label': 'Tổng điện sản xuất', 'series': k_gen and k_gen['id'], 'scope': 'KB2A'}]
    for k in kpis:
        if not k['series']:
            warns.append(f'KPI "{k["label"]}" chưa tìm được chuỗi')
    # Tổng công suất có gồm lưu trữ và nhập khẩu không: so tổng dòng cấp 1 với dòng tổng của bảng.
    notes = {}
    cap = [s for s in series if s.get('topic') == 'capacity' and s.get('scenario') == 'KB2A' and nat(s)]
    top = [s for s in cap if not s.get('parent') and not s.get('is_total') and s.get('key') not in ('total', 'pmax')]
    if k_cap:
        y = '2030' if '2030' in k_cap['values'] else next(iter(k_cap['values']), None)
        sm = sum(s['values'].get(y) or 0 for s in top)
        tot = k_cap['values'].get(y)
        has = [s['label'] for s in top if s.get('key') in ('storage', 'import')]
        if tot:
            cap_src = re.split(r'\s*;\s*', str(k_cap.get('src', '')))[0].rstrip('.')  # tách riêng: CI chạy Python 3.11, không cho \ trong biểu thức f-string
            notes['capacity_total'] = (f'Tổng công suất đặt {y} trong {cap_src}: {tot:,.0f} MW'.replace(',', '.') +
                                       (f', bằng tổng các nhóm kể cả {" và ".join(h.lower() for h in has)}' if abs(sm - tot) <= 5 and has else
                                        f'; tổng các nhóm trên chart {sm:,.0f} MW'.replace(',', '.') + ('' if abs(sm - tot) <= 5 else ' (lệch so với dòng tổng, xem bảng gốc)')) + '.')
    notes['supply'] = 'Công suất và điện năng đặt cạnh nhau, không dùng chung trục. Chỉ hiển thị tổ hợp kịch bản–năm hồ sơ công bố.'
    out = {
        'doc': DOC, 'question': QUESTION,
        'chapters': [{'id': c, 'title': t} for c, t in CHAPTERS.items()],
        'inventory': inv, 'kpis': kpis, 'notes': notes,
        'series': series, 'projects': projects, 'project_cats': PROJECT_CATS, 'grid': grid,
        'sections': sorted(sections, key=lambda s: [int(x) if x.isdigit() else 0 for x in re.findall(r'\d+', str(s.get('id', '0')))]),
        'supply_topics': [{'topic': t, 'label': lab} for t, lab in SUPPLY_TOPICS],
        'checks': checks, 'gaps': gaps,
        'tables_url': '../data/power-plan8-tables.json',
    }
    if errors:
        print('\n'.join(errors))
        sys.exit(f'{len(errors)} lỗi; không ghi {OUT.name}')
    OUT.write_text('window.POWER_PLAN8=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8', newline='\n')
    strip = lambda d: {k: v for k, v in d.items() if not k.startswith('_')}
    OUT_T.write_text(json.dumps({'tables': {k: strip(v) for k, v in tables.items()}, 'figures': {k: strip(v) for k, v in figures.items()}}, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')
    st = {}
    for i in inv:
        st[(i['kind'], i['status'])] = st.get((i['kind'], i['status']), 0) + 1
    print(f'{len(parts)} file chương · {len(series)} chuỗi · {len(projects)} dự án · lưới {len(grid["flows"])} luồng/{len(grid["works"])} công trình/{len(grid["volumes"])} khối lượng · {len(sections)} mục')
    print('inventory:', ', '.join(f'{k[0]}/{k[1]}={v}' for k, v in sorted(st.items())))
    print(f'{OUT.name} {OUT.stat().st_size // 1024} KB · {OUT_T.name} {OUT_T.stat().st_size // 1024} KB')
    for w in warns[:40]:
        print('cảnh báo:', w)
    if len(warns) > 40:
        print(f'… {len(warns) - 40} cảnh báo nữa')


if __name__ == '__main__':
    main()
