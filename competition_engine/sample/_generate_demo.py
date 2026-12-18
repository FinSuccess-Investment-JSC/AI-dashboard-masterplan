"""Sinh dữ liệu TỔNG HỢP (DEMO) cho cuộc thi demo 2030. Chạy lại: python competition_engine/sample/_generate_demo.py

Toàn bộ mã (AAA..III), giá và chỉ số DEMOINDEX là GIẢ, không liên quan thị trường thật. Kết quả cố định (seed cố định);
các file CSV đã commit là bản chuẩn, test KHÔNG chạy lại script này.
"""
from __future__ import annotations

import csv
import random
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path

OUT = Path(__file__).resolve().parent
D = date.fromisoformat
HOLIDAYS = {D("2030-09-02"): "Quốc khánh (DEMO)"}
FIRST, LAST_DATA, LAST_CAL = D("2030-07-01"), D("2030-10-02"), D("2030-10-04")


def sessions_until(last: date) -> list[date]:
    out, d = [], FIRST
    while d <= last:
        if d.weekday() < 5 and d not in HOLIDAYS:
            out.append(d)
        d += timedelta(days=1)
    return out


SESS = sessions_until(LAST_DATA)


def tick(p: float) -> int:
    step = 10 if p < 10000 else 50 if p < 50000 else 100
    return int(round(p / step) * step)


def path(anchors: dict[str, float], seed: int, wiggle: float, rnd) -> dict[date, float]:
    """Nội suy tuyến tính giữa các mốc + nhiễu cố định; đúng bằng mốc tại ngày mốc."""
    keys = sorted(D(k) for k in anchors)
    rng = random.Random(seed)
    out: dict[date, float] = {}
    for s in SESS:
        if s < keys[0]:
            base = anchors[keys[0].isoformat()]
        elif s > keys[-1]:
            base = anchors[keys[-1].isoformat()]
        else:
            lo = max(k for k in keys if k <= s)
            hi = min(k for k in keys if k >= s)
            a, b = anchors[lo.isoformat()], anchors[hi.isoformat()]
            if lo == hi:
                out[s] = rnd(a)
                continue
            w = (s - lo).days / (hi - lo).days
            base = a + (b - a) * w
            base *= 1 + rng.uniform(-wiggle, wiggle)
        out[s] = rnd(base)
    # mốc chính xác
    for k, v in anchors.items():
        if D(k) in out:
            out[D(k)] = rnd(v)
    return out


# (exchange, anchors, seed). Giá VND/cp.
TICKERS = {
    "AAA": ("HOSE", {"2030-07-01": 49500, "2030-07-02": 50000, "2030-07-16": 54000, "2030-09-30": 57500}, 11),
    "BBB": ("HNX", {"2030-07-01": 9900, "2030-07-04": 10000, "2030-09-30": 10800}, 12),
    "CCC": ("HOSE", {"2030-07-01": 25500, "2030-07-22": 25000, "2030-09-30": 22500}, 13),
    "DDD": ("HOSE", {"2030-07-01": 38000, "2030-08-06": 40000, "2030-08-19": 42000, "2030-08-20": 21000, "2030-09-30": 23100}, 14),
    "EEE": ("HOSE", {"2030-07-01": 29500, "2030-07-11": 30000, "2030-08-13": 31500, "2030-08-14": 31000, "2030-09-30": 33000}, 15),
    "FFF": ("UPCOM", {"2030-07-01": 14800, "2030-07-26": 15000, "2030-08-27": 16000, "2030-08-28": 15200, "2030-09-30": 17000}, 16),
    "GGG": ("HNX", {"2030-07-01": 11800, "2030-07-08": 12000, "2030-09-09": 13000}, 17),
    "HHH": ("HOSE", {"2030-07-01": 18000, "2030-08-08": 19000, "2030-08-15": 19500, "2030-09-30": 20500}, 18),
    "III": ("HOSE", {"2030-07-01": 19800, "2030-07-02": 20000, "2030-09-03": 22000, "2030-09-30": 23000}, 19),
}
GGG_SUSPEND_FROM = D("2030-09-10")
HHH_GAP = {D("2030-08-09"), D("2030-08-12"), D("2030-08-13"), D("2030-08-14")}
END = D("2030-09-30")
LEAK = {D("2030-10-01"), D("2030-10-02")}  # bẫy: giá SAU cutoff khác hẳn (+30%), engine tuyệt đối không được dùng

ACTIONS = [
    # action_id, ticker, type, ex, record, cash, multiplier, terms_json, verified
    ("DEMO-CA-01", "DDD", "STOCK_SPLIT", "2030-08-20", "2030-08-21", "", "2", '{"ratio":"2:1"}', "true"),
    ("DEMO-CA-02", "EEE", "CASH_DIVIDEND", "2030-08-14", "2030-08-15", "500", "", "{}", "true"),
    ("DEMO-CA-03", "FFF", "RIGHTS", "2030-08-28", "2030-08-29", "", "", '{"ratio":"5:1","subscription_price":"10000"}', "true"),
]

BENCH_ANCHORS = {
    "2030-07-01": 995, "2030-07-02": 1000, "2030-07-04": 1010, "2030-07-08": 1015, "2030-07-11": 1020, "2030-07-16": 1025,
    "2030-07-22": 1030, "2030-07-26": 1040, "2030-08-06": 1035, "2030-08-12": 980, "2030-08-20": 1000, "2030-09-03": 1060,
    "2030-09-30": 1100,
}


def main() -> None:
    rnd_t = tick
    rows: list[dict] = []
    close_by: dict[str, dict[date, int]] = {}
    for tk, (ex, anchors, seed) in TICKERS.items():
        cl = path(anchors, seed, 0.006, rnd_t)
        for s in LEAK:
            cl[s] = rnd_t(cl[END] * 1.3)
        close_by[tk] = cl
    # hệ số điều chỉnh của nhà cung cấp (chỉ để đối chiếu): split + cổ tức tiền mặt
    def adj_factor(tk: str, s: date) -> Decimal:
        f = Decimal(1)
        for a in ACTIONS:
            if a[1] != tk or D(a[3]) <= s:
                continue
            if a[2] == "STOCK_SPLIT":
                f /= Decimal(a[6])
            elif a[2] == "CASH_DIVIDEND":
                prev = max(x for x in SESS if x < D(a[3]))
                pc = Decimal(close_by[tk][prev])
                f *= (pc - Decimal(a[5])) / pc
        return f

    rng = random.Random(2030)
    for tk, (ex, anchors, seed) in TICKERS.items():
        prev = None
        for s in SESS:
            if tk == "HHH" and s in HHH_GAP:
                continue
            if tk == "GGG" and s >= GGG_SUSPEND_FROM:
                rows.append(dict(security=tk, exchange=ex, session=s.isoformat(), open="", close="", adjusted_close="", volume="", status="SUSPENDED"))
                continue
            c = close_by[tk][s]
            o = c if prev is None else rnd_t(prev * (1 + rng.uniform(-0.004, 0.004)))
            adj = (Decimal(c) * adj_factor(tk, s)).quantize(Decimal("0.01"))
            adj_s = format(adj.normalize(), "f")
            vol = int(rng.uniform(150, 2500)) * 1000
            rows.append(dict(security=tk, exchange=ex, session=s.isoformat(), open=o, close=c, adjusted_close=adj_s, volume=vol, status="TRADED"))
            prev = c
    rows.sort(key=lambda r: (r["security"], r["session"]))
    write(OUT / "market_demo.csv", ["security", "exchange", "session", "open", "close", "adjusted_close", "volume", "status"], rows)

    bench = path(BENCH_ANCHORS, 99, 0.002, lambda v: round(v, 2))
    for s in LEAK:
        bench[s] = round(bench[END] * 1.1, 2)
    write(OUT / "benchmark_demo.csv", ["benchmark_id", "session", "close", "basis"],
          [dict(benchmark_id="DEMOINDEX", session=s.isoformat(), close=f"{bench[s]:.2f}", basis="PRICE") for s in SESS])

    write(OUT / "corporate_actions_demo.csv",
          ["action_id", "ticker", "action_type", "ex_date", "record_date", "cash_per_share", "share_multiplier", "terms_json", "verified", "source_id"],
          [dict(action_id=a[0], ticker=a[1], action_type=a[2], ex_date=a[3], record_date=a[4], cash_per_share=a[5], share_multiplier=a[6],
                terms_json=a[7], verified=a[8], source_id="DEMO-CA-SOURCE") for a in ACTIONS])

    cal, d = [], FIRST
    while d <= LAST_CAL:
        if d in HOLIDAYS:
            cal.append(dict(session_date=d.isoformat(), is_trading=0, note=HOLIDAYS[d]))
        elif d.weekday() >= 5:
            cal.append(dict(session_date=d.isoformat(), is_trading=0, note="Cuối tuần"))
        else:
            cal.append(dict(session_date=d.isoformat(), is_trading=1, note=""))
        d += timedelta(days=1)
    write(OUT / "calendar_demo.csv", ["session_date", "is_trading", "note"], cal)

    picks = [
        ("M001", "Thành viên A (DEMO)", "AAA", "HOSE", "2030-07-01", "DEMO-001", "DEMO: cơ bản, vào phiên kế tiếp 02/07"),
        ("M002", "Thành viên B (DEMO)", "AAA", "HOSE", "2030-07-15", "DEMO-002", "DEMO: cùng mã AAA với DEMO-001 nhưng người khác, ngày khác"),
        ("M002", "Thành viên B (DEMO)", "BBB", "HNX", "2030-07-03", "DEMO-003", "DEMO: cơ bản, sàn HNX"),
        ("M003", "Thành viên C (DEMO)", "CCC", "HOSE", "2030-07-20", "DEMO-004", "DEMO: ngày chọn là thứ Bảy"),
        ("M003", "Thành viên C (DEMO)", "DDD", "HOSE", "2030-08-05", "DEMO-005", "DEMO: có chia tách 2:1 ngày 20/08"),
        ("M004", "Thành viên D (DEMO)", "EEE", "HOSE", "2030-07-10", "DEMO-006", "DEMO: có cổ tức tiền mặt 500đ ngày 14/08"),
        ("M004", "Thành viên D (DEMO)", "FFF", "UPCOM", "2030-07-25", "DEMO-007", "DEMO: có quyền mua (rights) ngày 28/08 => rà soát"),
        ("M005", "Thành viên E (DEMO)", "GGG", "HNX", "2030-07-05", "DEMO-008", "DEMO: mã bị tạm ngừng giao dịch từ 10/09"),
        ("M005", "Thành viên E (DEMO)", "HHH", "HOSE", "2030-08-09", "DEMO-009", "DEMO: thiếu giá vào (nguồn thiếu 09-14/08)"),
        ("M001", "Thành viên A (DEMO)", "CCC", "HOSE", "2030-10-02", "DEMO-010", "DEMO: nộp sau ngày kết thúc kỳ => không đủ điều kiện"),
        ("M002", "Thành viên B (DEMO)", "BBB", "HNX", "2030-09-30", "DEMO-011", "DEMO: chọn đúng ngày cuối kỳ (phụ thuộc entry_policy)"),
        ("M003", "Thành viên C (DEMO)", "III", "HOSE", "2030-09-02", "DEMO-012", "DEMO: ngày chọn là ngày nghỉ lễ"),
        ("M005", "Thành viên E (DEMO)", "III", "HOSE", "2030-07-01", "DEMO-013", "DEMO: đồng hạng với DEMO-001 (cùng +15%)"),
    ]
    write(OUT / "picks_demo.csv",
          ["member_id", "member_name", "ticker", "exchange", "submission_date", "submission_timestamp", "official_entry_price",
           "entry_price_source", "thesis", "external_pick_id"],
          [dict(member_id=p[0], member_name=p[1], ticker=p[2], exchange=p[3], submission_date=p[4], submission_timestamp="",
                official_entry_price="", entry_price_source="", thesis=p[6], external_pick_id=p[5]) for p in picks])


def write(path_: Path, fields: list[str], rows: list[dict]) -> None:
    with path_.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields, lineterminator="\n")
        w.writeheader()
        w.writerows(rows)


if __name__ == "__main__":
    main()
