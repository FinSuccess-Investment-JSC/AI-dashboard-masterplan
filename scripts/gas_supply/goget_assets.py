#!/usr/bin/env python3
"""Dựng data/gas-supply/assets.json (asset master). GOGET chỉ dùng làm master (không phải sản lượng tháng).
GOGET tải qua form đăng ký -> không tải tự động. Đặt file đã tải vào data/raw/gas-supply/goget/ (xlsx/csv) rồi chạy với --goget <file>
để gắn goget_id/status/first_production_year theo tên mỏ (khớp chính xác tên, không đoán). Thiếu thì để null."""
import json, sys, csv, datetime as dt
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'data/gas-supply/assets.json'
PVN = 'https://www.petrovietnam.vn/'
GEM = 'https://globalenergymonitor.org/projects/global-oil-gas-extraction-tracker/'
def A(i, n, t, basin=None, region=None, op=None, own=None, first=None, st=None, url=PVN, aka=None):
    return dict(asset_id=i, asset_name=n, asset_type=t, basin=basin, gas_supply_region=region, operator=op, ownership=own,
                first_production_date=first, operating_status=st, source_url=url, aliases=aka or [],
                goget_id=None, master_status='seed_chua_doi_chieu_goget')
ASSETS = [
 A('vn_total','Việt Nam (toàn quốc)','Gas supply region',url=PVN),
 A('region_dong_nam_bo','Đông Nam Bộ','Gas supply region',region='Đông Nam Bộ',url='https://www.pvgas.com.vn/'),
 A('region_tay_nam_bo','Tây Nam Bộ','Gas supply region',region='Tây Nam Bộ',url='https://www.pvgas.com.vn/'),
 A('basin_cuu_long','Bể Cửu Long','Field cluster',basin='Cửu Long',url=GEM,aka=['Cuu Long Basin']),
 A('basin_nam_con_son','Bể Nam Côn Sơn','Field cluster',basin='Nam Côn Sơn',url=GEM,aka=['Nam Con Son Basin']),
 A('basin_malay_tho_chu','Bể Malay–Thổ Chu','Field cluster',basin='Malay–Thổ Chu',url=GEM,aka=['Malay-Tho Chu Basin']),
 A('basin_song_hong','Bể Sông Hồng','Field cluster',basin='Sông Hồng',url=GEM,aka=['Song Hong Basin']),
 A('field_bach_ho','Bạch Hổ','Oil and associated gas field',basin='Cửu Long',region='Đông Nam Bộ',op='Vietsovpetro',url=GEM,aka=['Bach Ho','White Tiger']),
 A('field_su_tu_trang','Sư Tử Trắng','Oil and associated gas field',basin='Cửu Long',url=GEM,aka=['Su Tu Trang']),
 A('field_rong_doi','Rồng Đôi – Rồng Đôi Tây','Gas field',basin='Cửu Long',url=GEM,aka=['Rong Doi','Rong Doi Tay']),
 A('field_lan_tay_lan_do','Lan Tây – Lan Đỏ','Gas field',basin='Nam Côn Sơn',region='Đông Nam Bộ',url=GEM,aka=['Lan Tay','Lan Do']),
 A('field_hai_thach_moc_tinh','Hải Thạch – Mộc Tinh','Gas field',basin='Nam Côn Sơn',region='Đông Nam Bộ',url=GEM,aka=['Hai Thach','Moc Tinh']),
 A('field_sao_vang_dai_nguyet','Sao Vàng – Đại Nguyệt','Gas field',basin='Nam Côn Sơn',url=GEM,aka=['Sao Vang','Dai Nguyet']),
 A('field_thien_ung','Thiên Ưng','Gas field',basin='Nam Côn Sơn',url=GEM,aka=['Thien Ung']),
 A('pm3_caa','PM3–CAA','Gas field',basin='Malay–Thổ Chu',region='Tây Nam Bộ',op='Hibiscus Petroleum (đơn vị vận hành phía Malaysia/Vietnam theo CBU)',url='https://www.hibiscuspetroleum.com/investor-relations/',aka=['PM3 CAA','Block PM3-CAA']),
 A('vsp','Vietsovpetro','Field cluster',basin='Cửu Long',op='Vietsovpetro',url='https://www.vietsov.com.vn/',aka=['VSP']),
 A('pipeline_nam_con_son','Đường ống Nam Côn Sơn','Pipeline system',basin='Nam Côn Sơn',region='Đông Nam Bộ',url='https://www.pvgas.com.vn/'),
 A('pipeline_pm3_ca_mau','Đường ống PM3 – Cà Mau','Pipeline system',basin='Malay–Thổ Chu',region='Tây Nam Bộ',url='https://www.pvgas.com.vn/'),
 A('pipeline_bach_ho_phu_my','Hệ thống ống Bạch Hổ – Dinh Cố – Phú Mỹ','Pipeline system',basin='Cửu Long',region='Đông Nam Bộ',url='https://www.pvgas.com.vn/'),
 A('plant_dinh_co','Nhà máy xử lý khí Dinh Cố','Gas processing facility',region='Đông Nam Bộ',url='https://www.pvgas.com.vn/'),
 A('pipeline_block_b_o_mon','Đường ống Lô B – Ô Môn','Pipeline system',basin='Malay–Thổ Chu',region='Tây Nam Bộ',op='PVN/PV GAS (theo hồ sơ dự án)',first=None,st='Under construction',url='https://theinvestor.vn/12-bln-block-b-o-mon-gas-pipeline-project-due-to-come-on-stream-in-2027-d10468.html'),
 A('terminal_thi_vai','LNG Thị Vải','LNG terminal',region='Đông Nam Bộ',op='PV GAS',st='Operating',url='https://www.pvgas.com.vn/'),
 A('terminal_cai_mep','LNG Cái Mép','LNG terminal',region='Đông Nam Bộ',op='AG&P LNG (Nebula 49%) / Hải Linh (51%)',st='Operating',url='https://giignl-documents.s3.fr-par.scw.cloud/public/giignl-2026-annual-report.pdf'),
 A('terminal_son_my','LNG Sơn Mỹ','LNG terminal',op='Liên doanh PV GAS – AES (theo PV GAS)',st='Planned',url='https://www.pvgas.com.vn/bai-viet/nhap-khau-khi-1'),
 A('terminal_vung_ang','LNG Vũng Áng','LNG terminal',region='Bắc Trung Bộ',op='PV GAS',st='Planned',url='https://www.pvgas.com.vn/bai-viet/nhap-khau-khi-1'),
 A('field_ca_voi_xanh','Cá Voi Xanh (Lô 118)','Gas field',basin='Sông Hồng',st='Planned',url='https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2024/4/41815/49967-1-2024605-606338-qd-ttg.pdf'),
 A('field_kinh_ngu_trang','Kình Ngư Trắng – Kình Ngư Trắng Nam','Oil and associated gas field',st='Operating',url='https://petrovietnam.vn/en/du-an-phat-trien-mo-kinh-ngu-trang-kinh-ngu-trang-nam-chinh-thuc-don-dong-dau-thuong-mai-dau-tien-29590'),
]
def apply_goget(path):
    rows = list(csv.DictReader(open(path, encoding='utf-8-sig'))) if path.suffix == '.csv' else None
    if rows is None: raise SystemExit('Chỉ hỗ trợ CSV (xuất từ xlsx GOGET); mở xlsx và lưu CSV rồi chạy lại.')
    idx = {}
    for r in rows:
        if (r.get('Country/Area') or r.get('Country') or '').strip() == 'Vietnam': idx[(r.get('Unit Name') or r.get('Field name') or '').strip().lower()] = r
    for a in ASSETS:
        for nm in [a['asset_name']] + a['aliases']:
            r = idx.get(nm.lower())
            if r:
                a.update(goget_id=r.get('Unit ID') or r.get('GEM unit ID'), operator=a['operator'] or r.get('Operator'),
                         operating_status=a['operating_status'] or r.get('Status'), master_status='goget_matched_exact_name'); break
def main():
    if '--goget' in sys.argv: apply_goget(Path(sys.argv[sys.argv.index('--goget') + 1]))
    json.dump(dict(dataset='asset_master', generated_at=dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'), assets=ASSETS,
        notes=['asset_id dùng chung cho mọi dataset gas-supply.','Trường để null = chưa xác minh từ nguồn; không điền suy đoán.',
               'GOGET dùng làm master tài sản, không làm sản lượng tháng; file GOGET cần tải thủ công qua form (download-data).']),
        open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(len(ASSETS), 'assets ->', OUT)
if __name__ == '__main__': main()
