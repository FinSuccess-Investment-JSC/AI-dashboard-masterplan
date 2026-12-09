"""Chuỗi lãi suất huy động 12 tháng nhóm NHTM lớn, WiData macro id 242557 (bảng 42, tháng, 2015-05..2026-11), lấy 10/12/2026.
Mới -> cũ như API trả. known = ngày 3 tháng sau (bảo thủ, NHNN/Wi công bố đầu tháng sau)."""
import json, datetime as dt
from pathlib import Path
V = "5.6375 5.97386 5.9909 5.9125 5.9125 5.95 6.00773 6.14702 5.78068 5.45125 5.50228 5.37391 4.81625 4.70001 4.70001 4.70001 4.69347 4.68572 4.7375 4.75681 4.83512 4.86737 4.8625 4.85795 4.79562 4.80978 4.85088 4.83571 4.77841 4.66 4.52122 4.42976 4.4262 4.66562 4.75114 4.84761 5.1375 5.32272 5.58125 6.10434 6.72381 6.94821 7.18251 7.47751 7.82717 8.24375 8.36667 8.33523 7.68751 6.32023 5.9475 5.89859 5.70524 5.51909 5.36455 5.334 5.27489 5.3539 5.19276 5.16305 5.11363 5.25 5.25 5.1125 5.0875 5.10501 5.125 5.155 5.1375 5.15001 5.1375 5.255 5.6125 5.975 6 6.05 6.27501 6.575 6.57501 6.75 7.075 7.0625 7.0375 6.9875 7.1875 7.13749 7.13749 7.1625 7.13749 7.0375 7.0375 7.0375 6.975 6.88751 6.9125 6.9125 6.9375 6.875 6.875 6.825 6.775 6.8 6.925 6.9 6.8 6.70001 6.7 6.71251 6.725 6.625 6.625 6.625 6.65 6.65 6.65 6.65 6.65 6.71251 6.775 6.71251 6.71251 6.68126 6.65 6.65625 6.6375 6.73333 6.73333 6.73333 6.73333 6.73333 6.73333 6.5 6.58334 6.66666 6.54666 6.42667 6.51334 6.59999 6.53333".split()
vals = [float(x) for x in V][::-1]
months = []
y, m = 2015, 5
for _ in vals:
    months.append(f'{y}-{m:02d}'); m += 1
    if m == 13: y, m = y + 1, 1
assert months[-1] == '2026-11', months[-1]
def known(p):
    y, m = map(int, p.split('-')); m += 1; y += m == 13; m = 1 if m == 13 else m
    return dt.date(y, m, 3).isoformat()
o = dict(id='deposit_rate_12m_large_wi', label='Lãi suất huy động 12 tháng - nhóm NHTM lớn (Wi macro)', unit='%/năm', freq='M',
         source='Wi macro (bảng 42, chỉ tiêu 242557), bình quân tháng', source_url='wi_data_macro id 242557',
         definition='Lãi suất huy động kỳ hạn 12 tháng bình quân nhóm NHTM lớn theo định nghĩa Wi macro (KHÁC nhóm MBB/ACB/TCB/VPB của file macro_deposit_rates_groups trong repo: không ghép).',
         role='leading', direction=-1, publication_lag_days=3, status='actual', fetched='2026-12-10',
         rows=[{'p': p, 'v': v, 'known': known(p)} for p, v in zip(months, vals)])
Path('data/raw/cycle/bank/series/deposit_rate_12m_large_wi.json').write_text(json.dumps(o, ensure_ascii=False, indent=0), encoding='utf8')
print(len(vals), months[0], months[-1])
