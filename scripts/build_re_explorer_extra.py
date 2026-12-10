"""Agent D (10/12/2026): ghi 3 bảng explorer BĐS dân dụng từ số đã trích tay (thuyết minh BCTC Q1-Q3/2026,
lịch đáo hạn TPDN HNX qua Widata cbond) và bản đồ dự án. Chạy: python -X utf8 scripts/build_re_explorer_extra.py
Số trong SEG tính bằng triệu đồng (đúng đơn vị BCTC) hoặc đồng (NVL/NLG/DXG/...) đã quy về triệu ở dưới; xuất tỷ đồng."""
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'data/realestate/explorer'
MAP = json.load(open(ROOT / 'data/realestate/map/du-lieu-ban-do-bds-dan-dung.json', encoding='utf8'))
P = {p['id']: p for p in MAP['projects']}

def w(name, rows):
    (OUT / 'staging').mkdir(parents=True, exist_ok=True)
    json.dump({'table': name, 'rows': rows}, open(OUT / f'{name}.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print(name, len(rows))

# ---------- 1. project_legal_milestones ----------
def ms(pid, m, status, sid, quote, date=None, doc=None, exp=None, pub=None, note=None):
    p = P[pid]
    return {'project_id': pid, 'ticker': p['ticker'], 'milestone': m, 'date': date, 'status': status, 'doc_no': doc,
            'expected_year': exp, 'published': pub, 'source_id': sid,
            'quote': quote, 'quote_basis': 'ghi chú hồ sơ bản đồ (re-map), chưa phải trích nguyên văn nguồn gốc',
            'data_type': 'forecast' if status == 'planned' else 'actual',
            'definition': 'Mốc pháp lý theo trạng thái nêu trong hồ sơ nguồn; không suy ra mốc khác.', 'note': note}
M = [
 ms('kdh-classia', 'title_deed', 'done', 'KDH_AR', 'BCTN ghi nhận hoàn tất thủ tục cấp chứng nhận trong năm 2024.', date='2024'),
 ms('ntl-oxh-01', 'eligible_to_sell', 'done', 'NTL_NOXH', '850 căn đủ điều kiện bán theo nguồn dẫn Sở (cafeland 13/08/2026).', date='2026-08-13', note='Nguồn thứ cấp dẫn Sở; không phải số căn đã bán.'),
 ms('nvl-grand-manhattan', 'construction_permit', 'done', 'NVL_NOV', 'Có GPXD theo IR Novaland 06/11/2026.', date='2026-11-06', note='Ngày = ngày IR; ngày cấp GPXD chưa rõ.'),
 ms('nvl-grand-manhattan', 'eligible_to_sell', 'planned', 'NVL_NOV', 'IR đưa GPBH Q4/2026 dưới dạng kế hoạch.', exp=2026, note='Kế hoạch của doanh nghiệp; chưa có công văn Sở.'),
 ms('nvl-victoria', 'title_deed', 'in_progress', 'NVL_NOV', 'Cấp sổ một phần theo IR; thấp tầng và cao tầng có tiến độ khác nhau.', date='2026-11-06'),
 ms('nvl-sunrise-riverside', 'title_deed', 'in_progress', 'NVL_NOV', 'Đang cấp sổ theo IR; tiến độ công bố ghi đã bắt đầu từ Q3/2024.', date='2026-11-06'),
 ms('nvl-kingston', 'title_deed', 'planned', 'NVL_AGM', 'Có trong dự thảo kế hoạch cấp sổ (tài liệu ĐHĐCĐ NVL 2026); không xác nhận số sổ đã giao.'),
 ms('nvl-sun-avenue', 'title_deed', 'planned', 'NVL_AGM', 'Có trong dự thảo kế hoạch cấp sổ (tài liệu ĐHĐCĐ NVL 2026); không xác nhận số sổ đã giao.'),
 ms('nvl-aqua-waterfront', 'eligible_to_sell', 'in_progress', 'NVL_NOV', 'Có GPBH một phần theo IR; giữ giấy phép dự án và kỳ dự kiến tách riêng.', date='2026-11-06'),
 ms('nvl-aqua-riverside', 'eligible_to_sell', 'in_progress', 'NVL_NOV', 'Có GPBH một phần theo IR (phạm vi con của cụm Aqua City).', date='2026-11-06'),
 ms('nvl-aqua-marina', 'eligible_to_sell', 'in_progress', 'NVL_NOV', 'Có GPBH một phần theo IR; bước hoàn tất nghĩa vụ/GPBH tương lai là kế hoạch.', date='2026-11-06'),
 ms('nvl-phoenix-island', 'eligible_to_sell', 'in_progress', 'NVL_NOV', 'Có GPBH một phần theo IR (hồ sơ thành phần).', date='2026-11-06'),
 ms('hdg-centrosa', 'title_deed', 'in_progress', 'HDG_WEB', 'Có mốc hồ sơ cấp sổ theo block Iris (tin dự án Hà Đô 03/10/2024); không suy toàn dự án đã cấp sổ.', date='2024-10-03'),
 ms('agg-westgate-2', 'investment_policy', 'done', 'AGG_AGM', 'Phê duyệt trong danh mục thí điểm theo NQ 171 (11/2025); không suy đủ điều kiện mở bán.', date='2025-11', doc='NQ 171'),
 ms('agg-gio', 'groundbreaking', 'in_progress', 'AGG_AGM', 'Tài liệu ĐHĐCĐ AGG nêu bắt đầu phần thân tháng 04/2026.', date='2026-04'),
 ms('agg-river-collection', 'groundbreaking', 'in_progress', 'AGG_AGM', 'Thi công móng/cọc (hồ sơ bản đồ, mốc 04/2026).', date='2026-04'),
 ms('tch-tan-duong-hoa-dong', 'investment_policy', 'done', 'TCH_BID', 'Hoàng Huy trúng thầu dự án KĐT Tân Dương – Hoa Động (Báo Đấu thầu 15/09/2026).', date='2026-09-15', note='Kết quả lựa chọn nhà đầu tư; không xác nhận giao đất hay đủ điều kiện bán.'),
 ms('tch-green-river', 'groundbreaking', 'in_progress', 'TCH_FS', 'Đang thi công theo BCTC TCH (mốc 30/06/2025).', date='2025-06-30', note='Mốc BCTC cũ; cần cập nhật theo BCTC Q3/2026.'),
 ms('dig-nam-vinh-yen-noxh', 'groundbreaking', 'planned', 'DIG_AGM', 'Có kế hoạch thi công 2026 (tài liệu ĐHĐCĐ DIG).', exp=2026, note='Số kế hoạch vốn không quy thành khối lượng thi công thực tế.'),
 ms('dig-hiep-phuoc', 'groundbreaking', 'planned', 'DIG_AGM', 'Có kế hoạch triển khai 2026 (xây thô) trong tài liệu ĐHĐCĐ DIG.', exp=2026),
 ms('kdh-phong-phu-2', 'investment_policy', 'in_progress', 'KDH_PIPE', 'Có cập nhật chủ trương theo nguồn thứ cấp (17/11/2026); chờ gắn số văn bản chính thức.', date='2026-11-17', note='Nguồn thứ cấp; doc_no chưa có.'),
 ms('ldg-viva', 'groundbreaking', 'done', 'LDG_WEB', 'Trang lịch sử LDG xác nhận mốc khởi công; không xác nhận tiến độ hiện thời.', note='Mốc lịch sử, ngày chưa trích.'),
 ms('ldg-west-intela', 'groundbreaking', 'done', 'LDG_WEB', 'Trang lịch sử LDG xác nhận mốc khởi công; không xác nhận tiến độ hiện thời.', note='Mốc lịch sử, ngày chưa trích.'),
]
# bàn giao: từ observations map (NVL_NOV 9T/2026, NVL_IR lũy kế 2025-12)
for o in MAP['observations']:
    if o['metric'].startswith('Sản phẩm bàn giao'):
        kỳ = o['period']
        M.append(ms(o['project_id'], 'handover', 'in_progress', o['source_id'],
                    f"{o['metric']}: {int(o['value'])} căn ({kỳ}). {o['note']}",
                    date=('2026-09' if kỳ == '2026M9' else '2025-12'),
                    note='Số lượng bàn giao ghi ở quote; dự án đã bàn giao một phần, chưa hết.'))
w('project_legal_milestones', M)

# ---------- 2. company_segment_financials ----------
PUB = {'VHM1': '2026-04-29', 'VHM2': '2026-07-31', 'VHM3': '2026-10-31', 'NVL': '2026-10-31', 'KDH': '2026-10-30', 'NLG': '2026-10-30',
       'DXG': '2026-10-30', 'PDR': '2026-10-30', 'DIG': '2026-10-30', 'HDG': '2026-11-01', 'CRE': '2026-11-01', 'DXS': '2026-10-30'}
def bn(x): return None if x is None else round(x / 1000, 3)
S = []
def seg(t, per, basis, seg_, rev, gp, sid, pub, note=None, page=None, unit_mn=True, cons='consolidated'):
    f = bn if unit_mn else (lambda x: None if x is None else round(x / 1e9, 3))
    r, g = f(rev), (f(gp) if gp is not None else None)
    S.append({'ticker': t, 'period': per, 'basis': basis, 'segment': seg_, 'revenue_bn': r, 'gross_profit_bn': g,
              'report': cons, 'data_type': 'actual' if gp is None else 'calculated', 'published': pub, 'source_id': sid, 'page': page,
              'definition': 'Doanh thu theo loại hình trong thuyết minh doanh thu BCTC; lợi nhuận gộp = doanh thu cùng loại trừ giá vốn cùng loại ở thuyết minh giá vốn (chỉ khi có), chưa trừ giảm trừ doanh thu trừ khi ghi chú.',
              'note': note})
# VHM (triệu đồng)
v1, v2, v3 = 'vhm-bctc-hn-2026q1', 'vhm-bctc-hn-2026q2', 'vhm-bctc-hn-2026q3'
seg('VHM','2026-Q1','Q','property_sale',54782.505*1e3,None,v1,PUB['VHM1'],'Doanh thu chuyển nhượng BĐS (gồm cả bán buôn dự án nếu có; BCTC không tách bulk sale).',133)
seg('VHM','2026-Q1','Q','construction',5429.076*1e3,None,v1,PUB['VHM1'],'Tổng thầu xây dựng, tư vấn thiết kế, giám sát.',133)
seg('VHM','2026-Q1','Q','service',1002.768*1e3,None,v1,PUB['VHM1'],'Quản lý BĐS và dịch vụ liên quan.',133)
seg('VHM','2026-Q1','Q','other',3899.888*1e3,None,v1,PUB['VHM1'],'"Doanh thu khác" theo BCTC (chưa tách môi giới).',133)
seg('VHM','2026-Q2','Q','property_sale',39548.019*1e3,None,v2,PUB['VHM2'],None,60)
seg('VHM','2026-Q2','Q','construction',8704.284*1e3,None,v2,PUB['VHM2'],None,60)
seg('VHM','2026-Q2','Q','service',1854.828*1e3,None,v2,PUB['VHM2'],'Quản lý BĐS và dịch vụ liên quan.',60)
seg('VHM','2026-Q2','Q','brokerage',2614.5*1e3,None,v2,PUB['VHM2'],'Dòng "tư vấn, môi giới bất động sản và khác" (gồm cả khoản khác).',60)
seg('VHM','2026-Q3','Q','property_sale',75749.655*1e3,50338.129*1e3,v3,PUB['VHM3'],'GP = 75.749,655 - giá vốn chuyển nhượng BĐS 25.411,526 (tỷ đồng x1000).',60)
seg('VHM','2026-Q3','Q','construction',6056.918*1e3,860.509*1e3,v3,PUB['VHM3'],'GP = 6.056,918 - 5.196,409.',60)
seg('VHM','2026-Q3','Q','brokerage',2013.557*1e3,656.104*1e3,v3,PUB['VHM3'],'GP = 2.013,557 - giá vốn "tư vấn, môi giới và khác" 1.357,453.',60)
seg('VHM','2026-Q3','Q','service',1543.878*1e3,-365.042*1e3,v3,PUB['VHM3'],'Dòng "quản lý BĐS và khác"; giá vốn 1.908,920 lớn hơn doanh thu (theo đúng thuyết minh, hai dòng có thể khác phạm vi).',60)
# NVL 9T (đồng)
nv='nvl-bctc-hn-2026q3'
seg('NVL','2026-Q3','9M','property_sale',9830955235714,None,nv,PUB['NVL'],'Doanh thu thuần chuyển nhượng BĐS (đã trừ chiết khấu thương mại).',78,False)
seg('NVL','2026-Q3','9M','service',185149191977,None,nv,PUB['NVL'],'Tư vấn quản lý, phát triển dự án, tư vấn bán hàng và dịch vụ khác.',78,False)
seg('NVL','2026-Q3','9M','leasing',199810972932,None,nv,PUB['NVL'],'Cho thuê tài sản.',78,False)
# KDH (nghìn đồng trong BCTC -> đưa về đồng)
kd='kdh-bctc-hn-2026q3'
def kseg(per,basis,sg,rev,cost,note):
    seg('KDH',per,basis,sg,rev*1e3,(None if cost is None else (rev-cost)*1e3),kd,PUB['KDH'],note,43,False)
kseg('2026-Q3','Q','property_sale',24982183,20933221,'Đơn vị gốc nghìn đồng. GP = doanh thu - giá vốn chuyển nhượng BĐS.')
kseg('2026-Q3','Q','service',12926615,12782486,'Đơn vị gốc nghìn đồng.')
kseg('2026-Q3','Q','leasing',3521293,1560236,'Đơn vị gốc nghìn đồng.')
kseg('2026-Q3','9M','property_sale',433336296,171710189,'Đơn vị gốc nghìn đồng. Doanh thu thuần (sau hàng bán bị trả lại 77,8 tỷ); giá vốn 9T 171,7 tỷ.')
kseg('2026-Q3','9M','service',40476177,37135022,'Đơn vị gốc nghìn đồng.')
kseg('2026-Q3','9M','leasing',9621409,4586268,'Đơn vị gốc nghìn đồng.')
# NLG 9T (đồng)
nl='nlg-bctc-hn-2026q3'
for sg,v,n in [('property_sale',1248573171739,'Bán quyền sử dụng đất, căn hộ, nhà phố, biệt thự.'),('bulk_sale',489619628972,'Doanh thu chuyển nhượng dự án.'),
               ('construction',105642083625,'Dịch vụ xây dựng.'),('service',144364513153,'Cung cấp dịch vụ.'),('leasing',34029266688,'Cho thuê BĐS đầu tư.')]:
    seg('NLG','2026-Q3','9M',sg,v,None,nl,PUB['NLG'],n+' Kỳ "kỳ này" của thuyết minh; đối chiếu với số liệu công ty mẹ 9T cho thấy là lũy kế 9 tháng (cần xác nhận).',51,False)
# DXG (đồng)
dx='dxg-bctc-hn-2026q3'
for per,basis,vals in [('2026-Q3','Q',(156358067331,410448368604,8662617248,107127049281)),('2026-Q3','9M',(1191343346162,1273119249801,179186933149,254149544705))]:
    seg('DXG',per,basis,'property_sale',vals[0],None,dx,PUB['DXG'],'Bán căn hộ và đất nền. Doanh thu trước giảm trừ.',53,False)
    seg('DXG',per,basis,'brokerage',vals[1],None,dx,PUB['DXG'],'Dịch vụ môi giới BĐS (chủ yếu DXS).',53,False)
    seg('DXG',per,basis,'construction',vals[2],None,dx,PUB['DXG'],'Hợp đồng xây dựng và khác.',53,False)
    seg('DXG',per,basis,'service',vals[3],None,dx,PUB['DXG'],'Quản lý, cho thuê và BĐS đầu tư (không tách riêng cho thuê).',53,False)
# PDR Q3 (đồng); giá vốn lấy từ BCTC công ty mẹ (doanh thu mẹ = hợp nhất)
pd='pdr-bctc-hn-2026q3'
seg('PDR','2026-Q3','Q','property_sale',8206260000,8206260000-5931781940,pd,PUB['PDR'],'GP dùng giá vốn từ BCTC công ty mẹ Q3/2026 (doanh thu mẹ 23,937 tỷ bằng hợp nhất).',48,False)
seg('PDR','2026-Q3','Q','service',13441191900,13441191900-13791194741,pd,PUB['PDR'],'GP âm theo thuyết minh giá vốn BCTC công ty mẹ.',48,False)
seg('PDR','2026-Q3','Q','leasing',2289981944,2289981944-1576210130,pd,PUB['PDR'],'Kinh doanh BĐS đầu tư.',48,False)
# DIG hợp nhất (đồng) Q3 & 9T, doanh thu trước giảm trừ
dg='dig-bctc-hn-2026q3'
def dseg(basis,sg,rev,cost,n):
    seg('DIG','2026-Q3',basis,sg,rev,rev-cost,dg,PUB['DIG'],n+' Doanh thu trước giảm trừ (hàng bán bị trả lại).',34,False)
dseg('Q','property_sale',640961819885,536505426002,'')
dseg('Q','service',44176203112,42344261771,'')
dseg('Q','construction',57857425694,-7247688055,'Giá vốn xây lắp quý âm (đảo chi phí) theo thuyết minh.')
dseg('Q','leasing',843558998,722279163,'BĐS đầu tư.')
dseg('Q','other',366556564+17153379664,495484770+28317855278,'Hàng hóa và bán thành phẩm (vật liệu).')
dseg('9M','property_sale',1203979974691,1051454100243,'')
dseg('9M','service',132950345087,126829814828,'')
dseg('9M','construction',162150234739,68001112229,'')
dseg('9M','leasing',2530676994,2166837489,'BĐS đầu tư.')
dseg('9M','other',397094364+17153379664,542548167+28317855278,'Hàng hóa và bán thành phẩm (vật liệu).')
# HDG 9T (đồng)
hd='hdg-bctc-hn-2026q3'
seg('HDG','2026-Q3','9M','property_sale',42932143550,None,hd,PUB['HDG'],'Giá vốn BĐS 9T ghi âm (-197,5 tỷ) trong thuyết minh nên không tính GP.',39,False)
seg('HDG','2026-Q3','9M','construction',1303950279,1303950279-1240365704,hd,PUB['HDG'],None,39,False)
seg('HDG','2026-Q3','9M','service',279954754771+119990626850,(279954754771-196122639205)+(119990626850-50535256662),hd,PUB['HDG'],'Gồm dịch vụ + cho thuê BĐS đầu tư khác (279,95 tỷ) và khách sạn (119,99 tỷ).',39,False)
seg('HDG','2026-Q3','9M','other',1353429549342,1353429549342-458136555738,hd,PUB['HDG'],'Thủy điện, điện mặt trời, điện gió (mảng năng lượng).',39,False)
# CRE 9T (đồng), không có giá vốn
cr='cre-bctc-hn-2026q3'
seg('CRE','2026-Q3','9M','brokerage',497171192235,None,cr,PUB['CRE'],'Trước giảm trừ.',33,False)
seg('CRE','2026-Q3','9M','property_sale',528592203491,None,cr,PUB['CRE'],'Dòng "doanh thu đầu tư bất động sản" (giảm trừ có dòng chuyển nhượng BĐS).',33,False)
seg('CRE','2026-Q3','9M','other',24187495669+57379150947,None,cr,PUB['CRE'],'Đào tạo/tư vấn du học/nhân lực (24,19 tỷ) + MKT, thuê văn phòng và khác (57,38 tỷ).',33,False)
# DXS công ty mẹ
dxs='dxs-bctc-me-2026q3'
seg('DXS','2026-Q3','Q','brokerage',58177647143,58177647143-57759889468,dxs,PUB['DXS'],'Doanh thu dịch vụ BĐS; BCTC riêng công ty mẹ, chưa có hợp nhất.',29,False,'separate')
seg('DXS','2026-Q3','9M','brokerage',281829056509,281829056509-252570351333,dxs,PUB['DXS'],'BCTC riêng công ty mẹ.',29,False,'separate')
seg('DXS','2026-Q3','9M','other',590157091,590157091-484573455,dxs,PUB['DXS'],'Doanh thu khác; BCTC riêng công ty mẹ.',29,False,'separate')
w('company_segment_financials', S)

# ---------- 3. company_debt_schedule ----------
import calendar
def eom(y, m): return f'{y}-{m:02d}-{calendar.monthrange(y, m)[1]:02d}'
D = []
def debt(t, y, m, bnv, asof, cur='VND', note=None):
    D.append({'ticker': t, 'instrument': 'bond', 'code': None, 'issue_date': None, 'maturity_date': eom(y, m),
              'outstanding_bn': bnv, 'restructured': None, 'period': '2026-Q3', 'published': None if asof < '2026-09-30' else asof, 'data_type': 'calculated',
              'source_id': 'hnx-cbond-maturity-2026-12', 'currency': cur,
              'note': 'Gốc đến hạn theo dư nợ còn lại của các mã trong tháng (tổng hợp theo tổ chức phát hành, lịch dự phóng HNX qua Widata ảnh chụp ' + asof + '). Ngày đáo hạn cụ thể chưa có: ghi cuối tháng. restructured chưa xác định.' + (' Ngày chụp ' + asof + ' (trước cuối kỳ 2026-Q3): published để null vì đây là ngày chụp màn hình, không phải ngày công bố tài liệu.' if asof < '2026-09-30' else '') + (' ' + note if note else '')})
for y, m, b, a in [(2027,3,4000,'2026-12-01'),(2027,10,2000,'2026-11-05'),(2027,11,2000,'2026-12-04'),(2027,12,10500,'2026-12-01'),
                   (2028,6,15000,'2026-12-01'),(2028,8,1000,'2026-09-21'),(2028,9,10000,'2026-12-01'),(2028,10,6000,'2026-11-05'),
                   (2028,11,10000,'2026-12-04'),(2028,12,4500,'2026-12-01'),(2029,2,8000,'2026-09-21'),(2029,5,9000,'2026-09-21'),
                   (2029,6,6000,'2026-09-21'),(2029,7,3000,'2026-11-05'),(2029,8,5000,'2026-09-21'),(2029,10,2000,'2026-11-05')]:
    debt('VHM', y, m, b, a)
for y, m, b, a in [(2027,8,950,'2026-11-05'),(2027,11,1000,'2026-11-05'),(2028,6,660,'2026-09-21'),(2028,9,500,'2026-09-21'),(2029,6,550,'2026-09-21')]:
    debt('NLG', y, m, b, a)
for y, m, b, a in [(2027,12,499.9999,'2026-09-21'),(2028,8,170.6,'2026-09-21'),(2028,9,294.0,'2026-09-21')]:
    debt('HDC', y, m, b, a)
debt('NVL', 2028, 7, 1300, '2026-09-21')
debt('NVL', 2028, 7, None, '2026-11-23', 'USD', 'Trái phiếu USD, gốc đến hạn 266,8 triệu USD (không quy đổi sang VND).')
debt('NVL', 2032, 5, 3428, '2026-09-21', note='Ngoài khung 2026-2030, giữ lại để thấy phần đã lùi kỳ hạn (chưa xác định là tái cơ cấu).')
w('company_debt_schedule', D)

# ---------- staging data_sources ----------
H = lambda sid, title, pub, url, doc, dt, note: {'source_id': sid, 'title': title, 'publisher': pub, 'doc_type': doc, 'tier': 'primary', 'url': url, 'published': dt,
    'accessed': '2026-12-10', 'via': 'Cơ sở dữ liệu thông tin của Wi (trích thuyết minh)', 'note': note}
NOTE = 'URL là trang IR/chủ của doanh nghiệp, CHƯA phải link PDF; cần thay bằng link tệp BCTC gốc trước khi phát hành.'
src = [
 H('vhm-bctc-hn-2026q1','BCTC hợp nhất Q1/2026, thuyết minh 27 (doanh thu)','Vinhomes','https://vinhomes.vn/vi/quan-he-co-dong','BCTC','2026-04-29',NOTE),
 H('vhm-bctc-hn-2026q2','BCTC hợp nhất Q2/2026, thuyết minh 27','Vinhomes','https://vinhomes.vn/vi/quan-he-co-dong','BCTC','2026-07-31',NOTE),
 H('vhm-bctc-hn-2026q3','BCTC hợp nhất Q3/2026, thuyết minh 27-28 (doanh thu, giá vốn)','Vinhomes','https://vinhomes.vn/vi/quan-he-co-dong','BCTC','2026-10-31',NOTE),
 H('nvl-bctc-hn-2026q3','BCTC hợp nhất Q3/2026, thuyết minh 31','Novaland','https://www.novaland.com.vn/cong-bo-ket-qua-kinh-doanh','BCTC','2026-10-31',NOTE),
 H('kdh-bctc-hn-2026q3','BCTC hợp nhất Q3/2026, thuyết minh 26-27','Khang Điền','https://www.khangdien.com.vn','BCTC','2026-10-30',NOTE),
 H('nlg-bctc-hn-2026q3','BCTC hợp nhất Q3/2026, thuyết minh 29.1','Nam Long','https://www.namlongvn.com','BCTC','2026-10-30',NOTE),
 H('dxg-bctc-hn-2026q3','BCTC hợp nhất Q3/2026, thuyết minh 28.1','Đất Xanh','https://datxanh.vn/quan-he-co-dong','BCTC','2026-10-30',NOTE),
 H('pdr-bctc-hn-2026q3','BCTC hợp nhất Q3/2026, thuyết minh 24; công ty mẹ thuyết minh 25-26','Phát Đạt','https://www.phatdat.com.vn/wp-content/20261030-pdr-bao-cao-tai-chinh-hop-nhat-q3-2026.pdf','BCTC','2026-10-30','Link PDF lấy từ nguồn PDR_Q3 của bản đồ; trang thuyết minh doanh thu 48.'),
 H('dig-bctc-hn-2026q3','BCTC hợp nhất Q3/2026, thuyết minh doanh thu và giá vốn','DIC Corp','https://www.dic.vn','BCTC','2026-10-30',NOTE),
 H('hdg-bctc-hn-2026q3','BCTC hợp nhất Q3/2026, thuyết minh VI.1-2','Hà Đô','https://hado.com.vn','BCTC','2026-11-01',NOTE),
 H('cre-bctc-hn-2026q3','BCTC hợp nhất Q3/2026, thuyết minh 24','CRE (Bất động sản Thế Kỷ)','https://www.cre.com.vn','BCTC','2026-11-01',NOTE+' Domain CRE chưa kiểm tra.'),
 H('dxs-bctc-me-2026q3','BCTC công ty mẹ Q3/2026, thuyết minh 20-21','Dịch vụ BĐS Đất Xanh','https://datxanhservices.vn','BCTC','2026-10-30',NOTE),
 H('hnx-cbond-maturity-2026-12','Lịch đáo hạn trái phiếu doanh nghiệp (tổng hợp theo tổ chức phát hành, dự phóng theo dư nợ)','HNX','https://hnx.vn','CBTT','2026-12',
   'Số lấy từ bảng bonds_corp_maturity_schedule_monthly của Cơ sở dữ liệu thông tin của Wi (nguồn HNX); chưa có link công bố từng mã. Chỉ phủ VHM, NLG, HDC, NVL: DXG, PDR, DIG, CEO, KDH không có dòng nào trong bảng.'),
]
json.dump({'data_sources': src}, open(OUT / 'staging/data_sources_agentD.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print('sources', len(src))
