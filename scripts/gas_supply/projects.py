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
    knt='https://daibieunhandan.vn/pvep-ptag.html',
    moeco='https://www.moeco.com/en/project/vietnam.html',
    qd338='https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2024/4/41815/49967-1-2024605-606338-qd-ttg.pdf',
    pvn_0606='https://petrovietnam.vn/en/gan-bien-cong-trinh-chan-de-gian-cpp-lo-b-chao-mung-dai-hoi-dang-toan-quoc-lan-thu-xiv-31335',
    pvn_1118='https://petrovietnam.vn/petrovietnam-kiem-tra-tien-do-chuoi-du-an-khi-dien-lo-b-o-mon-tai-can-tho-36445',
    pvn_st9p='https://petrovietnam.vn/chuyen-moi-tren-gian-khoan-ky-1-34447',
    pvn_knt='https://petrovietnam.vn/en/du-an-phat-trien-mo-kinh-ngu-trang-kinh-ngu-trang-nam-chinh-thuc-don-dong-dau-thuong-mai-dau-tien-29590')
VER = 'Tin báo chí dẫn công bố; cần đối chiếu nguồn chính thức (PVN/PVEP/MOIT) trước khi dùng ngày chính xác'


def M(pid, asset, ms, status, date, completed, url, note=None, prec=None, pub=None, doc=None, verified=False, superseded=False, current_plan=None, page=None):
    """verified=True: đã đối chiếu câu/ngày với trang gốc (06/12/2026, agent NẠP-3). superseded: mốc kế hoạch đã bị công bố mới thay."""
    r = dict(project_id=pid, asset_id=asset, milestone=ms, data_status=status, date=date,
             date_precision=prec or ('unverified' if date is None else ('year' if len(date) == 4 else 'month' if len(date) == 7 else 'day')),
             completed=completed, source_url=url, source_document=doc, source_page=page, publication_date=pub, retrieved_at=NOW,
             verification='Đã đối chiếu với trang/tài liệu gốc' if verified else VER, note=note)
    if superseded:
        r['superseded'] = True
    if current_plan is not None:
        r['current_plan'] = current_plan
    return r


MIL = [
    M('block_b_o_mon', 'pipeline_block_b_o_mon', 'FID Lô B (MOECO công bố)', 'Reported actual', '2024-03-28', True, U['moeco'],
      'MOECO: "has made a final investment decision ... on March 28, 2024"; FID của MOECO, không mặc định mọi bên cùng ngày', verified=True, doc='moeco.com/en/project/vietnam.html'),
    M('block_b_o_mon', 'pipeline_block_b_o_mon', 'Thi công đường ống: hàn mối đầu tiên LBV05–Ô Môn GDC', 'Reported actual', '2026-05-25', True, U['blockb_inv'],
      'Theo bản tin PTSC trích trong kết quả tìm kiếm (chưa đối chiếu trang gốc)'),
    M('block_b_o_mon', 'pipeline_block_b_o_mon', 'Khởi công tuyến ống trên bờ (hơn 100 km, An Giang; phần trung nguồn, không phải first gas)', 'Reported actual', '2025-07-02', True, U['pvn_0606'],
      'Petrovietnam: "ngày 2/7/2025 ... tổ chức Lễ khởi công tuyến ống trên bờ dài hơn 100 km tại An Giang"', verified=True, doc='petrovietnam.vn (bản tin tiến độ chuỗi Lô B – Ô Môn, đăng sau 08/11/2025)'),
    M('block_b_o_mon', 'pipeline_block_b_o_mon', 'First gas Lô B — kế hoạch đã thay (QĐ 338/QĐ-TTg: tháng 12/2026)', 'Planned milestone', '2026-12', False, U['qd338'],
      'QĐ 338/QĐ-TTg ngày 24/04/2024: "Dự kiến có dòng khí đầu tiên (first gas) tháng 12/2026"; đã bị các công bố Petrovietnam mới hơn thay', verified=True, superseded=True, current_plan=False,
      pub='2024-04-24', doc='QĐ 338/QĐ-TTg (Công báo 605+606, 10/05/2024)', page=13),
    M('block_b_o_mon', 'pipeline_block_b_o_mon', 'First gas Lô B — kế hoạch đã thay (Petrovietnam: quý III/2027)', 'Planned milestone', '2027-09', False, U['pvn_0606'],
      'Petrovietnam: "kế hoạch đón dòng khí đầu tiên (First Gas) từ Lô B vào quý III/2027"; ngày đặt ở cuối quý chỉ để vẽ trục; bài đăng sau 08/11/2025; đã bị bản 18/11/2026 thay',
      prec='quarter', verified=True, superseded=True, current_plan=False, doc='petrovietnam.vn (bản tin tiến độ chuỗi Lô B – Ô Môn)'),
    M('block_b_o_mon', 'pipeline_block_b_o_mon', 'First gas Lô B — kế hoạch hiện hành (Petrovietnam 18/11/2026: cuối tháng 8/2027)', 'Planned milestone', '2027-08', False, U['pvn_1118'],
      'Petrovietnam: "đón dòng khí đầu tiên (First Gas) vào cuối tháng 8/2027 để cấp cho cụm các nhà máy điện Ô Môn"; không gán ngày cụ thể', prec='month', verified=True, current_plan=True,
      pub='2026-11-18', doc='petrovietnam.vn kiểm tra tiến độ chuỗi Lô B – Ô Môn tại Cần Thơ'),
    M('block_b_o_mon', 'pipeline_block_b_o_mon', 'Ô Môn IV: ký hợp đồng EPC nhà máy điện (1.155 MW; phần hạ nguồn, không phải EPC mỏ)', 'Reported actual', '2025-06-06', True, U['pvn_0606'],
      'Petrovietnam: "ngày 6/6/2025, Petrovietnam ký hợp đồng EPC xây dựng Nhà máy điện Ô Môn IV (1.155 MW)"', verified=True, doc='petrovietnam.vn (bản tin tiến độ chuỗi Lô B – Ô Môn)'),
    M('block_b_o_mon', 'pipeline_block_b_o_mon', 'COD Ô Môn IV (nhà máy điện liên quan; kế hoạch: cuối năm 2028)', 'Planned milestone', '2028', False, U['pvn_1118'],
      'Petrovietnam 18/11/2026: "hướng tới mục tiêu vận hành thương mại vào cuối năm 2028" (cùng mục tiêu ở bản tin 06/2025)', prec='year', verified=True, current_plan=True,
      pub='2026-11-18', doc='petrovietnam.vn kiểm tra tiến độ chuỗi Lô B – Ô Môn tại Cần Thơ'),
    M('su_tu_trang_2b', 'field_su_tu_trang', 'Phê duyệt kế hoạch phát triển mỏ (FDP) bởi Bộ Công Thương', 'Reported actual', '2025-08-20', True, U['st2b_first']),
    M('su_tu_trang_2b', 'field_su_tu_trang', 'First gas thương mại tại giếng ST-9P (mốc giếng, sớm hơn kế hoạch 1 ngày; không đồng nghĩa toàn mỏ đạt plateau)', 'Reported actual', '2026-06-29', True, U['pvn_st9p'],
      'Petrovietnam: "giếng ST-9P đón dòng khí thương mại vào 13h15’ ngày 29-6-2026, sớm hơn kế hoạch 1 ngày"', verified=True, pub='2026-07-20', doc='petrovietnam.vn "Chuyện mới trên giàn khoan (Kỳ 1)"'),
    M('su_tu_trang_2b', 'field_su_tu_trang', 'Mục tiêu dòng khí đầu tiên theo GSPA (nguồn báo chí khác: cuối 2027)', 'Planned milestone', '2027-12', False, U['st2b_gspa'],
      'Chưa đối chiếu; trái với mốc giếng ST-9P đã đạt 29/06/2026 — chưa rõ cùng định nghĩa mốc hay không, không chọn hộ'),
    M('ca_voi_xanh', 'field_ca_voi_xanh', 'First gas Lô 118 Cá Voi Xanh — kế hoạch theo QĐ 338/QĐ-TTg (năm 2028; chưa xác nhận FID)', 'Planned milestone', '2028', False, U['qd338'],
      'QĐ 338/QĐ-TTg: "Lô 118 (Cá Voi Xanh) ... Sông Hồng ... Dự kiến first gas 2028"; mốc kế hoạch công bố 2024, chưa xác nhận FID/EPC', prec='year', verified=True, current_plan=True,
      pub='2024-04-24', doc='QĐ 338/QĐ-TTg (Công báo 605+606, 10/05/2024)', page=13),
    M('kinh_ngu_trang_nam', 'field_kinh_ngu_trang', 'First Oil (dòng DẦU đầu tiên, không phải first gas)', 'Reported actual', '2025-07-14', True, U['pvn_knt'],
      'Petrovietnam: "ngày 14/7/2025, dự án ... (KNT-KTN) ... chính thức đón dòng dầu đầu tiên (First Oil)"; dầu, không phải khí', verified=True, doc='petrovietnam.vn (bản EN)'),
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
    dict(project_id='block_b_o_mon', asset_id='pipeline_block_b_o_mon', metric_id='pipeline_design_capacity_qd338', value=6.4,
         unit='tỷ m³/năm', original_unit='tỷ m3/năm', data_status='Planned capacity', target_year=None,
         source_url=U['qd338'], retrieved_at=NOW, source_document='QĐ 338/QĐ-TTg, Bảng 3 (trang PDF 14)',
         verification='Đã đối chiếu với tài liệu gốc', note='Công suất dự kiến đường ống Lô B – Ô Môn 6,4 tỷ m³/năm, dài 329 km theo quy hoạch 2024; khác số 18,3 triệu m³/ngày ở nguồn báo chí (khác cơ sở); không phải sản lượng'),
    dict(project_id='ca_voi_xanh', asset_id='field_ca_voi_xanh', metric_id='pipeline_design_capacity_qd338', value=None, value_min=7, value_max=11,
         unit='tỷ m³/năm', original_unit='tỷ m3/năm', data_status='Planned capacity', target_year=None,
         source_url=U['qd338'], retrieved_at=NOW, source_document='QĐ 338/QĐ-TTg, Bảng 3 (trang PDF 14)',
         verification='Đã đối chiếu với tài liệu gốc', note='Đường ống Lô 118 (Cá Voi Xanh) về bờ: công suất dự kiến 7–11 tỷ m³/năm, dài 90–110 km; khoảng giá trị, QĐ ghi rõ công suất cụ thể sẽ xác định ở giai đoạn chuẩn bị đầu tư; không phải sản lượng'),
    dict(project_id='ca_voi_xanh', asset_id='field_ca_voi_xanh', metric_id='gas_plant_design_capacity_qd338', value=None, value_min=9, value_max=11,
         unit='tỷ m³/năm', original_unit='tỷ m3/năm', data_status='Planned capacity', target_year=None,
         source_url=U['qd338'], retrieved_at=NOW, source_document='QĐ 338/QĐ-TTg, Bảng 6 (trang PDF 15)',
         verification='Đã đối chiếu với tài liệu gốc', note='Công suất dự kiến nhà máy xử lý khí Cá Voi Xanh 9–11 tỷ m³/năm; QĐ ghi công suất và địa điểm cụ thể sẽ xác định ở giai đoạn chuẩn bị đầu tư; không phải sản lượng'),
]
PROJ = [
    dict(project_id='block_b_o_mon', name='Lô B – Ô Môn', asset_id='pipeline_block_b_o_mon'),
    dict(project_id='ca_voi_xanh', name='Cá Voi Xanh', asset_id='field_ca_voi_xanh', source_url=U['qd338'],
         milestones_status='Chỉ có first gas kế hoạch 2028 theo QĐ 338/QĐ-TTg; chưa xác nhận FID/EPC/thi công'),
    dict(project_id='su_tu_trang_2b', name='Sư Tử Trắng giai đoạn 2B', asset_id='field_su_tu_trang'),
    dict(project_id='kinh_ngu_trang_nam', name='Kình Ngư Trắng – Kình Ngư Trắng Nam', asset_id='field_kinh_ngu_trang', source_url=U['pvn_knt'],
         milestones_status='Chỉ có mốc First Oil 14/07/2025 (dầu); chưa có mốc khí'),
]


def dump(name, rows, notes):
    json.dump({'dataset': name, 'generated_at': NOW, 'projects': PROJ, 'observations': rows, 'notes': notes},
              open(D / f'{name}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


dump('gas_project_milestones', MIL, ['Planned milestone chỉ dùng trong module dự án (Gantt).', 'Không có dự báo ngày do AI tạo; date=null nếu chưa xác minh.'])
dump('gas_project_capacity', CAP, ['Planned capacity tách khỏi sản lượng thực hiện.', 'Sản lượng thực hiện mỏ mới (G4) chỉ nạp khi có số công bố; hiện chưa có.'])
print(len(MIL), 'milestones;', len(CAP), 'capacity')
