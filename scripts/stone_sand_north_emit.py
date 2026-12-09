"""Build data/raw/stone-sand/obs_north.csv + manifest_north.json from hand transcriptions.

Transcriptions (read by eye from rendered page images of the Ninh Binh SXD monthly
price bulletins) live in data/raw/stone-sand/readings_north_*.txt. Grammar:
  @doc <key>                       document key (file stem; see DOCS)
  @note <text>                     note attached to every row of the doc
  M <mine> p<page>: item value; .. stone at mine (Phu luc III / at production site)
  S <area> p<page>: item value; .. sand, average price delivered to district centre
  @copy <srcdoc> [shift] [M|S] [setM=N] [setS=N] [<code>=N] [drop=code.item,code.*]
        the doc prints exactly the same values as <srcdoc> (verified visually);
        pages shifted by <shift> or overridden.
Usage: python scripts/stone_sand_north_emit.py [--check]
"""
import argparse, csv, json, re, sys, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/raw/stone-sand'
NB_MAN = ROOT / 'data/raw/vlxd-prices/manifest_ninhbinh_hist.json'
RETRIEVED = '2026-12-09'
VERIF = {k: 'text' for k in ['2024-07','2024-08','2024-10','2024-11','2024-12','2025-01','2025-02','2025-03','2025-05']}  # doc key -> 'text' when values were taken from a checked text layer

MINES = {  # code: (mine_name, supplier, location)
 'TTD_TT': ('mỏ đá vôi Thung Trẽ Dưới', 'DNTN Tuấn Thành', 'xã Ninh Vân, huyện Hoa Lư'),
 'TTD_DLT': ('mỏ đá vôi Thung Trẽ Dưới', 'Công ty TNHH Đại Lương Thành', 'xã Ninh Vân, TP. Hoa Lư'),
 'MV_HD': ('mỏ đá vôi núi Mả Vối', 'DNTN Hệ Dưỡng', 'xã Ninh Vân, huyện Hoa Lư'),
 'MV_VHQ': ('mỏ đá vôi núi Mả Vối', 'Công ty TNHH Việt Hồng Quang', 'xã Ninh Vân, huyện Hoa Lư'),
 'DN_TH': ('mỏ đá vôi núi Đầm Ngang', 'DNTN XD và TM Tuấn Hưng', 'xã Gia Tường, huyện Nho Quan'),
 'TC_ATL': ('mỏ đá vôi núi Thung Chuông', 'Công ty TNHH An Thành Long', 'xã Đức Long, huyện Nho Quan'),
 'NB_XH': ('mỏ đá vôi núi Bảng', 'Công ty TNHH Đầu tư phát triển Xuân Hiếu', 'xã Yên Lâm, huyện Yên Mô'),
 'NH_KP': ('mỏ đá vôi núi Hủng', 'Công ty TNHH Đầu tư xây dựng Kim Phát', 'xã Yên Lâm và xã Yên Thái, huyện Yên Mô'),
 'NM_TAGS': ('mỏ đá vôi núi Mư, Hang Trắng, núi Võng Quốc', 'Công ty TNHH Thảo Anh Gia Sinh', 'xã Gia Minh, huyện Gia Viễn'),
 'NHo_PL': ('mỏ đá vôi núi Hống', 'Công ty TNHH Phúc Lộc', 'xã Gia Thanh, huyện Gia Viễn'),
 'TC_X': ('mỏ đá núi Thung Chuông (khối ghi "của Công ty TNHH An Thành Long")', '', 'xã Đức Long, huyện Nho Quan'),
 'NHo_TCT': ('mỏ đá núi Hống', 'CTCP - Tổng công ty xây dựng và lắp máy Việt Nam', 'xã Gia Thanh, huyện Gia Viễn'),
}
ITEMS = {  # code: (group, material_type, printed spec)
 'hoc': ('STONE', 'da_hoc', 'Đá hộc'), '1x2': ('STONE', 'da_1x2', 'Đá 1x2'),
 '1x2_05x1': ('STONE', 'da_1x2_va_0_5x1', 'Đá 1x2, đá 0,5x1'), '2x4': ('STONE', 'da_2x4', 'Đá 2x4'),
 '4x6': ('STONE', 'da_4x6', 'Đá 4x6'), '4x8': ('STONE', 'da_4x8', 'Đá 4x8'), '5x8': ('STONE', 'da_5x8', 'Đá 5x8'),
 'cp1': ('STONE', 'cap_phoi_loai1', 'Cấp phối đá dăm loại 1'), 'cp2': ('STONE', 'cap_phoi_loai2', 'Cấp phối đá dăm loại 2'),
 'capphoi': ('STONE', 'cap_phoi_khong_ghi_loai', 'Đá cấp phối (không ghi loại)'),
 '1x1': ('STONE', 'da_1x1', 'Đá 1x1'), '2x3': ('STONE', 'da_2x3', 'Đá 2x3'), '05x1': ('STONE', 'da_0_5x1', 'Đá 0,5x1'), '05': ('STONE', 'da_0_5', 'Đá 0,5'),
 'nguyenkhai': ('STONE', 'da_nguyen_khai', 'Đá nguyên khai'), 'xobo': ('STONE', 'da_xo_bo', 'Đá xô bồ'),
 'dam': ('STONE', 'da_dam', 'Đá dăm'), 'mat': ('STONE', 'da_mat', 'Đá mạt'),
 'base': ('STONE', 'da_base', 'Đá base'), 'baseA': ('STONE', 'da_base_a', 'Đá base A'), 'baseB': ('STONE', 'da_base_b', 'Đá base B'),
 'bayA': ('STONE', 'da_bay_a', 'Đá bây A'), 'bayB': ('STONE', 'da_bay_b', 'Đá bây B'), 'bayBmay': ('STONE', 'da_bay_b_may', 'Đá bây B máy'),
 'xay': ('SAND', 'cat_xay', 'Cát xây'), 'bt_viettri': ('SAND', 'cat_be_tong', 'Cát bê tông Việt Trì'),
 'vang_thanhhoa': ('SAND', 'cat_vang', 'Cát vàng Thanh Hóa'), 'vang_nghean': ('SAND', 'cat_vang', 'Cát vàng Nghệ An'),
 'bt_thanhhoa': ('SAND', 'cat_be_tong', 'Cát bê tông Thanh Hóa'),
 'den_sanlap': ('SAND', 'cat_san_lap', 'Cát đen san lấp'),
}
AREAS = {
 'TPNB_HL': 'Khu vực thành phố Ninh Bình, huyện Hoa Lư', 'TPNB': 'TP. Ninh Bình', 'TD': 'TP. Tam Điệp',
 'TPHL': 'TP. Hoa Lư',
}
COLS = 'record_id,series_key,material_group,material_type,product_specification,metric,frequency,period,value,original_value,unit,original_unit,province,geography_version,mine_name,supplier_name,company_ticker,price_type,delivery_terms,vat_status,source_name,source_url,source_page,published_at,retrieved_at,data_status,verification,use_in_chain,notes'.split(',')

def slug(s):
    s = unicodedata.normalize('NFD', s.replace('đ', 'd').replace('Đ', 'D'))
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn').lower()
    return re.sub(r'[^a-z0-9]+', '_', s).strip('_')

def parse_line(line):
    m = re.match(r'([MS]) (\S+) p(\d+): (.*)', line)
    kind, code, page, rest = m.groups()
    vals = []
    for part in rest.split(';'):
        part = part.strip()
        if part:
            it, v = part.split(); vals.append((it, int(v)))
    return [kind, code, int(page), vals]

def load(path):
    docs, order, cur = {}, [], None
    for raw in path.read_text(encoding='utf-8').splitlines():
        line = raw.strip()
        if not line or line.startswith('#'): continue
        if line.startswith('@doc'):
            cur = line.split()[1]; docs[cur] = {'rows': [], 'note': ''}; order.append(cur)
        elif line.startswith('@note'):
            docs[cur]['note'] = line[6:].strip()
        elif line.startswith('@copy'):
            a = line.split()[1:]; src = a[0]; shift = 0; kinds = 'MS'; sets = {}; drop = []
            for t in a[1:]:
                if re.fullmatch(r'[+-]?\d+', t): shift = int(t)
                elif t in ('M', 'S'): kinds = t
                elif t.startswith('drop='): drop = t[5:].split(',')
                elif '=' in t: k, v = t.split('='); sets[k] = int(v)
            for kind, code, page, vals, _src in docs[src]['rows']:
                if kind not in kinds: continue
                pg = page + shift
                if 'set' + kind in sets: pg = sets['set' + kind]
                if code in sets: pg = sets[code]
                vals = [(i, v) for i, v in vals if f'{code}.{i}' not in drop and f'{code}.*' not in drop]
                if vals: docs[cur]['rows'].append([kind, code, pg, vals, src])
        else:
            docs[cur]['rows'].append(parse_line(line) + [None])
    return docs, order

VLXD_MAN = ROOT / 'data/raw/vlxd-prices/manifest.json'
KV = {  # footnote "Về phân chia khu vực" of the 2026 Ninh Bình notices (new province after 07/2025)
 'KV1': 'KV1 (Hoa Lư, Gia Viễn, Yên Khánh, Yên Mô, Ý Yên...)', 'KV2': 'KV2 (Tam Điệp, Nho Quan, Kim Sơn...)',
 'KV3': 'KV3 (Duy Tiên, Bình Lục, Lý Nhân...)', 'KV4': 'KV4 (Phủ Lý, Kim Bảng, Thanh Liêm...)',
 'KV5': 'KV5 (Nam Định, Mỹ Lộc, Vụ Bản, Nam Trực, Trực Ninh, Xuân Trường...)', 'KV6': 'KV6 (Hải Hậu, Giao Thủy, Nghĩa Hưng)'}
FIX_ITEM = {'Đa 1x2': 'Đá 1x2', 'Đá2x2': 'Đá 2x2', 'Đá 0.5x1': 'Đá 0,5x1', 'Đá Base B': 'Đá base B',
            'Đá xây cỡ hạt 0- 3mm': 'Đá xây cỡ hạt 0-3mm'}
MTYPE = [(r'^Đá hộc$', 'da_hoc'), (r'^Đá 1x2$', 'da_1x2'), (r'^Đá 2x4$', 'da_2x4'), (r'^Đá 4x6$', 'da_4x6'),
         (r'^Đá mạt$', 'da_mat'), (r'^Cấp phối đá dăm loại I$', 'cap_phoi_loai1'), (r'^Cấp phối đá dăm loại II$', 'cap_phoi_loai2'),
         (r'^Đá base A$', 'da_base_a'), (r'^Đá base B$', 'da_base_b'), (r'^Đá base$', 'da_base'), (r'^Đá 1x1$', 'da_1x1'),
         (r'^Đá 2x2$', 'da_2x2'), (r'^Đá 2x3$', 'da_2x3'), (r'^Đá 0,5x1$', 'da_0_5x1'), (r'^Đá 0x5$', 'da_0x5'),
         (r'^Cát đen san lấp$', 'cat_san_lap'), (r'^Cát xây', 'cat_xay'), (r'^Cát vàng', 'cat_vang'), (r'^Cát bê tông', 'cat_be_tong'),
         (r'^Cát (nghiền|nhân tạo)', 'cat_nghien')]
EXTRA = '(đã bao gồm chi phí'


def nb2026_rows():
    """Rows parsed by scripts/stone_sand_north_nb2026.py from the 2026 notices (text layer, positions checked on images)."""
    f = OUT / 'parsed_north_nb2026.csv'
    if not f.exists():
        return [], {}
    man = json.loads(VLXD_MAN.read_text(encoding='utf-8'))['docs']
    out, prev, docs = [], {}, {}
    for r in csv.DictReader(open(f, encoding='utf-8')):
        month = r['month']; md = man['ninh_binh-' + month]
        assert md['sha256'] == r['sha256'], ('pdf differs from manifest', month)
        docs['ninh_binh-' + month] = dict(url=md['url'], published_at='', sha256=md['sha256'], pages=md['pages'], bytes=md['bytes'],
            text_layer=True, status='đã đọc nhóm IV Đá xây dựng + V Cát xây dựng (lớp chữ, theo vị trí cột)',
            note='Ninh Bình mới (sáp nhập Hà Nam, Nam Định từ 07/2025); 6 khu vực KV1-KV6. Trang bìa là ảnh scan, số/ngày văn bản chưa ghi.')
        item = FIX_ITEM.get(r['item'], r['item'])
        grp = 'SAND' if r['group'].startswith('Cát') or item.startswith('Cát') else 'STONE'
        if item.startswith('Sản phẩm phụ'):
            grp = 'STONE'
        mtype = next((t for pat, t in MTYPE if re.search(pat, item)), 'khac_' + slug(item))
        sup_txt = r['supplier']
        m = re.match(r'(.*?)\s*\((.*)\)\s*$', sup_txt)
        sup, loc = (m.group(1), m.group(2)) if m else ((sup_txt.split(',', 1)[0], sup_txt.split(',', 1)[1].strip()) if ',' in sup_txt else (sup_txt, ''))
        ptype = r['price_type']; extra = ''
        if EXTRA in ptype:
            i = ptype.index(EXTRA) if ptype.index(EXTRA) > 0 else 0
            base_pt = ptype[:i].strip()
            if base_pt in ('Giá bán tại mỏ', 'Giá bán tại bãi'):
                extra = ptype[i:]; ptype = base_pt
        unit = r['unit']; ou = {'m3': 'đ/m3', 'tấn': 'đ/tấn', '': ''}[unit]
        u = {'m3': 'dong_per_m3', 'tấn': 'dong_per_tonne', '': 'dong_per_unit_blank'}[unit]
        delivery = '; '.join(x for x in [r['delivery'], ptype] if x)
        if sup:
            area = r['kv']; mine_full = loc
        else:
            area = r['kv']; mine_full = ''
        # the cát xanh factory is printed without location in 01-03: same company/product, keep one series
        if 'cát xanh Hà Nam' in sup:
            mine_full = 'nhà máy (Thôn Nam Công, xã Thanh Lâm)'
        skey = '__'.join(slug(x) for x in [item, 'published_price', 'Ninh Bình mới', KV[area], mine_full, sup, delivery, 'chưa VAT', u, 'SXD Ninh Binh 2026'])
        notes = ['Ninh Bình sau sáp nhập 07/2025 (gồm Hà Nam, Nam Định cũ): không nối với chuỗi Ninh Bình cũ.',
                 f'Giá in ở cột {r["kv"]} của bảng (khu vực theo chú thích cuối phụ lục).']
        if not sup:
            notes.append('Giá khảo sát thị trường theo khu vực, không nêu nhà cung cấp.')
        if extra:
            notes.append(f'Kỳ này ô loại giá ghi thêm "{extra}" (giữ cùng chuỗi vì vẫn là giá bán tại mỏ/bãi).')
        if unit == '':
            notes.append('Ô đơn vị để trống trong bảng.')
        if mtype in ('da_1x2', 'da_2x4', 'da_mat') and 'Đại Lương Thành' in sup:
            notes.append('Cùng mỏ Thung Trẽ Dưới/DN với chuỗi Ninh Bình cũ (Đại Lương Thành) nhưng khác văn bản/địa giới.')
        if prev.get(skey) == int(r['value']):
            notes.append('Giá không đổi so với kỳ công bố trước, nhưng được in trong văn bản kỳ này.')
        prev[skey] = int(r['value'])
        v = int(r['value'])
        rid = f'north-nb26-{month}-p{r["page"]}-b{r["block"]}-{slug(item)}-{unit or "x"}-{r["kv"]}'.lower()
        out.append(dict(record_id=rid, series_key=skey, material_group=grp, material_type=mtype, product_specification=item,
            metric='published_price', frequency='M', period=month, value=v, original_value=f'{v:,}'.replace(',', '.'),
            unit=u, original_unit=ou, province='Ninh Bình', geography_version='post_2025_07', mine_name=mine_full,
            supplier_name=sup, company_ticker='', price_type='công bố giá VLXD của Sở XD', delivery_terms=delivery,
            vat_status='chưa VAT', source_name='Sở Xây dựng Ninh Bình - Công bố giá VLXD tháng (bản mirror vatlieuxaydung.org.vn)',
            source_url=md['url'], source_page=r['page'], published_at='', retrieved_at=RETRIEVED, data_status='official_actual',
            verification='text', use_in_chain='no' if unit == '' else 'yes', notes=' '.join(notes)))
    return out, docs


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--check', action='store_true', help='only parse and print counts')
    args = ap.parse_args()
    man = json.loads(NB_MAN.read_text(encoding='utf-8'))['docs']
    out, prev = [], {}
    docs, order = load(OUT / 'readings_north_ninhbinh.txt')
    for key in sorted(order, key=lambda k: k.replace('-Q1', '-03z')):
        d = docs[key]; md = man['ninh_binh-hist-' + key]
        quarterly = '-Q' in key
        period = key.replace('-Q', 'Q') if quarterly else key[:7]
        for kind, code, page, vals, src in d['rows']:
            for it, v in vals:
                grp, mtype, spec = ITEMS[it]
                if kind == 'M':
                    mine, sup, loc = MINES[code]
                    mine_full = f'{mine}, {loc}'; delivery = 'trên phương tiện bên mua tại mỏ'
                    geo_note = 'Bảng giá khảo sát tại vùng mỏ/cơ sở sản xuất (Phụ lục III từ 10/2021; mục "Đá xây dựng các loại" của Phụ lục I trước đó); dòng ghi "Giá trên phương tiện vận chuyển tại mỏ".'
                else:
                    mine_full = ''; sup = ''; delivery = f'tại công trình/trung tâm {AREAS[code]}'
                    geo_note = 'Giá VLXD bình quân đến trung tâm thành phố/huyện (Sở XD tổng hợp, không nêu nhà cung cấp).'
                skey = '__'.join(slug(x) for x in [spec if grp == 'SAND' else mtype, 'published_price', 'Ninh Bình', mine_full, sup, delivery, 'chưa VAT', 'dong_per_m3', 'SXD Ninh Binh'])
                pk = (skey,)
                notes = [geo_note]
                if src: notes.append(f'Bảng in lại đúng các số như bản {src} (đã đối chiếu ảnh trang).')
                if quarterly: notes.append('Sở XD Ninh Bình chỉ công bố theo quý cho quý I/2024 (không có bản tháng 1-3/2024).')
                if prev.get(pk) == v: notes.append('Giá không đổi so với kỳ công bố trước, nhưng được in trong văn bản kỳ này.')
                if d['note']: notes.append(d['note'])
                prev[pk] = v
                rid = f'north-nb-{key}-{code}-{it}'.lower()
                out.append(dict(record_id=rid, series_key=skey, material_group=grp, material_type=mtype,
                    product_specification=spec, metric='published_price', frequency='Q' if quarterly else 'M', period=period, value=v,
                    original_value=f'{v:,}', unit='dong_per_m3', original_unit='đ/m3', province='Ninh Bình',
                    geography_version='pre_2025_07', mine_name=mine_full, supplier_name=sup, company_ticker='',
                    price_type='công bố giá VLXD của Sở XD', delivery_terms=delivery, vat_status='chưa VAT',
                    source_name='Sở Xây dựng Ninh Bình - Công bố giá VLXD hằng tháng', source_url=md['url'],
                    source_page=page, published_at=md.get('published_at', ''), retrieved_at=RETRIEVED,
                    data_status='official_actual', verification=VERIF.get(key, 'image'),
                    use_in_chain='yes', notes=' '.join(notes)))
    extra_rows, extra_docs = nb2026_rows()
    out += extra_rows
    ids = [r['record_id'] for r in out]; assert len(ids) == len(set(ids)), 'duplicate record ids'
    print(len(out), 'rows', len({r['series_key'] for r in out}), 'series')
    if args.check: return
    with open(OUT / 'obs_north.csv', 'w', encoding='utf-8', newline='') as f:
        w = csv.DictWriter(f, COLS); w.writeheader(); w.writerows(out)
    docs_man = {}
    for key in sorted(order, key=lambda k: k.replace('-Q1', '-03z')):
        md = man['ninh_binh-hist-' + key]
        docs_man['ninh_binh-' + key] = dict(url=md['url'], published_at=md.get('published_at', ''), sha256=md['sha256'], pages=md['pages'],
            bytes=md['bytes'], text_layer=md['text_layer'], status='đã đọc bảng đá tại mỏ + cát theo khu vực', note=docs[key]['note'])
    docs_man.update(extra_docs)
    (OUT / 'manifest_north.json').write_text(json.dumps({'schema': 1, 'generated_from': 'scripts/stone_sand_north_emit.py', 'docs': docs_man}, ensure_ascii=False, indent=1), encoding='utf-8')

if __name__ == '__main__':
    main()
