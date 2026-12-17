"""Khấu hao bằng 0 giả: nguồn ghi 0 khi doanh nghiệp lập LCTT trực tiếp (không công bố khấu hao trong quý).

Quy tắc dùng chung cho scripts/build_<ngành>_financials.py (ngành Điện có derive_da riêng):
- Số thay thế = mức tăng hao mòn lũy kế TSCĐ hữu hình (ppe_accdep) so với quý trước.
- Chỉ điền khi tổng các quý được điền lệch không quá 10% so với phần còn thiếu
  (khấu hao trong báo cáo năm trừ các quý nguồn đã có số).
- Năm chưa có báo cáo năm: chỉ điền khi mức tăng hao mòn của cả 2 năm liền trước đều khớp báo cáo năm.
- Báo cáo năm cũng ghi 0: lấy mức tăng hao mòn cả năm, chỉ khi 2 năm gần nhất trước đó có báo cáo đều khớp.
- Không kiểm được hoặc không khớp: để trống (None), không để 0.
Kết quả ghi vào checks['da_derived'] và checks['da_blank']; câu ghi chú nguồn lấy bằng da_note(checks).
"""
TOL = .10
# Số nguồn âm hoặc gần 0 bất thường (rà 17/12/2026): coi như chưa công bố, xử lý cùng quy tắc với số 0.
SUSPECT = {('DVP', '2020Q4'), ('TMT', '2024Q3'), ('KTS', '2019Q2'), ('SLS', '2019Q3'), ('SLS', '2020Q3')}


def _near(a, b):
    return a is not None and b is not None and b > 0 and abs(a - b) <= TOL * b


def fix_da(ticker, rows, cf_annual, periods, years, checks):
    """Sửa tại chỗ rows['da'] (theo quý) và cf_annual['da'] (theo năm)."""
    da, acc, ann = rows['da'], rows['ppe_accdep'], dict(zip(years, cf_annual['da']))
    pos = {p: i for i, p in enumerate(periods)}

    def inc(p, q):
        a, b = (acc[pos[x]] if x in pos else None for x in (p, q))
        return round(a - b, 3) if a is not None and b is not None and a > b else None

    def year_ok(y):
        return _near(inc(f'{y}Q4', f'{y - 1}Q4'), ann.get(str(y)))

    for p, i in pos.items():
        if (ticker, p) in SUSPECT and da[i] is not None:
            da[i] = 0
    derived, blank = checks.setdefault('da_derived', []), checks.setdefault('da_blank', [])
    fill, reported = {}, set(y for y in years if ann[y])
    for i, y in enumerate(years):
        if ann[y] != 0:
            continue
        past = [int(x) for x in years[:i] if x in reported][-2:]
        v = inc(f'{y}Q4', f'{int(y) - 1}Q4') if len(past) == 2 and all(year_ok(x) for x in past) else None
        fill[i] = ann[y] = v
        (blank if v is None else derived).append({'ticker': ticker, 'period': y, **({} if v is None else {'value': v})})
    zero_year = {years[i] for i, v in fill.items() if v is None}
    for y in years:
        qs = [f'{y}Q{k}' for k in range(1, 5)]
        zero = [p for p in qs if p in pos and da[pos[p]] == 0]
        if not zero:
            continue
        new = {p: inc(p, f'{y}Q{int(p[-1]) - 1}' if p[-1] != '1' else f'{int(y) - 1}Q4') for p in zero}
        if y in zero_year:
            ok = False
        elif ann.get(y) is None:
            ok = year_ok(int(y) - 1) and year_ok(int(y) - 2)
        else:
            have = [da[pos[p]] if p in pos else None for p in qs]
            ok = None not in have and None not in new.values() and _near(sum(new.values()), ann[y] - sum(have))
        for p in zero:
            v = new[p] if ok else None
            da[pos[p]] = v
            (blank if v is None else derived).append({'ticker': ticker, 'period': p, **({} if v is None else {'value': v})})
    for i, v in fill.items():
        cf_annual['da'][i] = v


def da_note(checks):
    names = lambda k: ', '.join(dict.fromkeys(x['ticker'] for x in checks.get(k, [])))
    d, b = names('da_derived'), names('da_blank')
    out = [f'khấu hao một số quý của {d} suy từ mức tăng hao mòn lũy kế, đã khớp báo cáo năm'] if d else []
    if b:
        out.append(f'khấu hao một số kỳ của {b} để trống vì nguồn ghi 0 hoặc số bất thường và không đối chiếu được')
    return '; '.join(out)
