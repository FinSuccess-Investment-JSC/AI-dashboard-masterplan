#!/usr/bin/env python3
"""Dựng gas_project_milestones.json + gas_project_capacity.json từ seed (nguồn báo chí dẫn công bố chính thức).
Mốc đã xảy ra -> completed=True, data_status 'Reported actual'; mốc kế hoạch -> 'Planned milestone'; công suất -> 'Planned capacity'.
date=None khi chưa xác minh ngày; KHÔNG tự dự báo/suy ngày. Cần đối chiếu nguồn chính thức PVN/PVEP/MOIT trước khi dùng ngày chính xác."""
import json, datetime as dt
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
D = ROOT / 'data/gas-supply'
NOW = dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
U = dict(
    blockb_inv='https://theinvestor.vn/vietnam-targets-fair-prices-for-gas-fired-power-prepares-first-gas-from-block-b-in-2026-d12981.html',
    blockb_pipe='https://theinvestor.vn/12-bln-block-b-o-mon-gas-pipeline-project-due-to-come-on-stream-in-2027-d10468.html',
    blockb_fid='https://www.energynewsbulletin.net/global/news/4193217/vietnams-mega-block-b-gas-project-takes-fid',
    blockb_q3='https://nguoiquansat.vn/sieu-du-an-khi-dien-12-ty-usd-hoan-thanh-hang-muc-then-chot-tang-toc-don-dong-khi-dau-tien-vao-nam-2027-296453.html',
    blockb_gsa='https://nguoiquansat.vn/sieu-du-an-12-ty-usd-ngoai-khoi-viet-nam-bat-dau-hang-muc-quan-trong-huong-toi-5-06-ty-m3-khi-moi-nam-298080.html',
    omon4='https://finance.yahoo.com/news/petrovietnam-begins-1bn-o-mon-085007527.html',
    st2b_first='https://vcci.com.vn/tin-tuc/chinh-thuc-don-nhan-dong-khi-dau-tien-vuot-xa-du-kien-tu-mo-su-tu-trang-giai-doan-2b',
    st2b_cap='https://nguoiquansat.vn/viet-nam-sap-mo-van-khi-ngoai-khoi-cach-dat-lien-120km-bo-sung-1-2-ty-m3-nam-cho-nen-kinh-te-298963.html',
    st2b_gspa='https://tienphong.vn/petrovietnam-ky-ket-cac-hop-dong-quan-trong-tao-dong-luc-bao-dam-an-ninh-nang-luong-va-muc-tieu-tang-truong-2-con-so-post1854761.tpo',
    cvx='https://gem.wiki/Ca_Voi_Xanh_Gas_Field_(Vietnam)',
    knt='https://daibieunhandan.vn/pvep-ptag.html')
VER = 'Tin báo chí dẫn công bố; cần đối chiếu nguồn chính thức (PVN/PVEP/MOIT) trước khi dùng ngày chính xác'


def M(pid, asset, ms, status, date, completed, url, note=None):
    return dict(project_id=pid, asset_id=asset, milestone=ms, data_status=status, date=date,
                date_precision='unverified' if date is None else ('month' if len(date) == 7 else 'day'),
                completed=completed, source_url=url, publication_date=None, retrieved_at=NOW, verification=VER, note=note)


MIL = [
    M('block_b_o_mon', 'pipeline_block_b_o_mon', 'FID (Mitsui/MOECO công bố)', 'Reported actual', None, True, U['blockb_fid'],
      'Mitsui công bố FID sau các thỏa thuận thương mại ký 28/03/2024; ngày FID chính xác chưa xác minh'),
    M('block_b_o_mon', 'pipeline_block_b_o_mon', 'Thi công đường ống: hàn mối đầu tiên LBV05–Ô Môn GDC', 'Reported actual', '2026-05-25', True, U['blockb_inv'],
      'Theo bản tin PTSC trích trong kết quả tìm kiếm'),
    M('block_b_o_mon', 'pipeline_block_b_o_mon', 'First gas (mục tiêu công bố, nguồn 1: Q4/2026)', 'Planned milestone', None, False, U['blockb_inv'],
      'Petrovietnam cam kết dòng khí đầu tiên Q4/2026'),
    M('block_b_o_mon', 'pipeline_block_b_o_mon', 'First gas (mục tiêu công bố, nguồn 2: Q3/2027)', 'Planned milestone', None, False, U['blockb_q3'],
      'Hai mục tiêu mâu thuẫn, chưa rõ bản mới nhất; không chọn hộ'),
    M('block_b_o_mon', 'pipeline_block_b_o_mon', 'COD Ô Môn IV (nhà máy điện liên quan)', 'Planned milestone', '2028-12', False, U['omon4']),
    M('su_tu_trang_2b', 'field_su_tu_trang', 'Phê duyệt kế hoạch phát triển mỏ (FDP) bởi Bộ Công Thương', 'Reported actual', '2025-08-20', True, U['st2b_first']),
    M('su_tu_trang_2b', 'field_su_tu_trang', 'First gas (đạt sớm hơn kế hoạch 1 ngày; giếng ST-9P)', 'Reported actual', None, True, U['st2b_first'],
      'Trang hiển thị 01/08/2026 nhưng ngày đăng và ngày first gas chưa xác minh'),
    M('su_tu_trang_2b', 'field_su_tu_trang', 'Mục tiêu dòng khí đầu tiên theo GSPA (nguồn báo chí khác: cuối 2027)', 'Planned milestone', '2027-12', False, U['st2b_gspa'],
      'Mâu thuẫn với first gas đã đạt ở nguồn khác; cần đối chiếu'),
]
CAP = [
    dict(project_id='block_b_o_mon', asset_id='pipeline_block_b_o_mon', metric_id='pipeline_design_capacity', value=18.3,
         unit='triệu m³/ngày', original_unit='million cubic meters per day', data_status='Planned capacity', target_year=None,
         source_url=U['blockb_inv'], retrieved_at=NOW,
         note='Công suất thiết kế đường ống, không phải sản lượng thực tế; không quy đổi sang Sm³'),
    dict(project_id='block_b_o_mon', asset_id='pipeline_block_b_o_mon', metric_id='gsa_plateau_volume', value=5.06,
         unit='tỷ m³/năm', original_unit='billion m3 per year', data_status='Planned capacity', target_year=None,
         source_url=U['blockb_gsa'], retrieved_at=NOW, note='Khối lượng cam kết GSA giai đoạn ổn định; không phải sản lượng'),
    dict(project_id='su_tu_trang_2b', asset_id='field_su_tu_trang', metric_id='planned_gas_supply', value=1.2,
         unit='tỷ m³/năm', original_unit='tỷ m³/năm', data_status='Planned capacity', target_year=2027,
         source_url=U['st2b_cap'], retrieved_at=NOW, note='Dự kiến từ 2027 theo báo chí; chưa có số thực hiện công bố'),
]
PROJ = [
    dict(project_id='block_b_o_mon', name='Lô B – Ô Môn', asset_id='pipeline_block_b_o_mon'),
    dict(project_id='ca_voi_xanh', name='Cá Voi Xanh', asset_id=None, source_url=U['cvx'],
         milestones_status='Chưa xác minh được mốc/ngày chính thức (không xác nhận FID); không tạo mốc'),
    dict(project_id='su_tu_trang_2b', name='Sư Tử Trắng giai đoạn 2B', asset_id='field_su_tu_trang'),
    dict(project_id='kinh_ngu_trang_nam', name='Kình Ngư Trắng – Kình Ngư Trắng Nam', asset_id=None, source_url=U['knt'],
         milestones_status='Chỉ thấy tin dòng DẦU đầu tiên (Vietsovpetro); chưa có mốc khí; không tạo mốc'),
]


def dump(name, rows, notes):
    json.dump({'dataset': name, 'generated_at': NOW, 'projects': PROJ, 'observations': rows, 'notes': notes},
              open(D / f'{name}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


dump('gas_project_milestones', MIL, ['Planned milestone chỉ dùng trong module dự án (Gantt).', 'Không có dự báo ngày do AI tạo; date=null nếu chưa xác minh.'])
dump('gas_project_capacity', CAP, ['Planned capacity tách khỏi sản lượng thực hiện.', 'Sản lượng thực hiện mỏ mới (G4) chỉ nạp khi có số công bố; hiện chưa có.'])
print(len(MIL), 'milestones;', len(CAP), 'capacity')
