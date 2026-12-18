"""Provider API VND (nhãn hiển thị: Widata): giá cổ phiếu finfo `v4/stock_prices`, sự kiện `v4/events`, thông tin mã `v4/stocks`,
chỉ số dchart `dchart/history`. Đã thử gọi thật ngày 18/12/2026: xem docs/DATA_SOURCES.md.

Quy ước đã kiểm chứng trên phản hồi thật:
  * Giá trả về là NGHÌN ĐỒNG (20.05 = 20.050 VND/cp) => nhân 1000 sang VND/cp ở đây, một lần duy nhất.
  * `close` = giá đóng cửa RAW (chưa điều chỉnh); `adClose` = giá điều chỉnh của nhà cung cấp, CHỈ để đối chiếu.
  * Dòng của NGÀY HÔM NAY có thể là ảnh chụp giữa phiên (trường `time` < 15:00): chỉ nhận phiên hôm nay khi đã quá `eod_after` (mặc định 15:30 giờ VN).
  * `events` (type DIVIDEND/STOCKDIV/KINDDIV/ISSUE) là dữ liệu bán công khai, độ phủ không được cam kết => actions_coverage chỉ "COMPLETE" khi đối chiếu adClose chứng minh được (mọi lần nhảy đều có sự kiện verified), còn lại "UNKNOWN".
  * API không có cờ tạm ngừng giao dịch: phiên thị trường thiếu dòng giá được báo MISSING_SESSION, KHÔNG suy ra "tạm ngừng".
Không bịa corporate action; không vượt rào đăng nhập/chặn IP: bị chặn (403/429 kéo dài) thì ném ProviderError rõ ràng.
"""
from __future__ import annotations

import hashlib
import json
import re
import socket
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, time as dtime, timedelta, timezone
from decimal import Decimal
from pathlib import Path
from typing import Callable, Iterable, Optional

from competition_engine.domain import (
    ActionType, BenchmarkBasis, BenchmarkSeries, CorporateAction, SecurityData, TradingCalendar,
)
from .contracts import SOURCE_LABEL_VND, ProviderError, QualityIssue, sha256_bytes
from .validation import RawBar, build_bars

FINFO = "https://api-finfo.vndirect.com.vn/v4/"
DCHART = "https://dchart-api.vndirect.com.vn/dchart/history"
VN_TZ = timezone(timedelta(hours=7))   # Việt Nam không có DST; tránh phụ thuộc gói tzdata trên Windows
PRICE_UNIT = Decimal(1000)             # API trả nghìn đồng
PAGE_SIZE = 3000
UA = "Mozilla/5.0"                     # như các script sẵn có trong repo; không giả danh đăng nhập


_FLOOR_ALIASES = {"HOSE": "HOSE", "HSX": "HOSE", "HOSTC": "HOSE", "HNX": "HNX", "HASTC": "HNX", "UPCOM": "UPCOM", "UPCoM": "UPCOM"}


def _floor(raw) -> str:
    """Nhãn sàn từ trường `floor` của VND -> HOSE/HNX/UPCOM; nhãn lạ giữ nguyên chữ hoa (engine sẽ báo sàn không thuộc danh sách, không đoán)."""
    text = re.sub(r"\s+", "", str(raw or "")).upper()
    return _FLOOR_ALIASES.get(text, text)


def _vnd(x) -> Optional[Decimal]:
    """Nghìn đồng (số JSON) -> Decimal VND/cp, không qua float nhị phân."""
    if x is None:
        return None
    v = Decimal(str(x)) * PRICE_UNIT
    return v.quantize(Decimal(1)) if v == v.to_integral_value() else v.normalize()


def _dec(x) -> Optional[Decimal]:
    return None if x is None else Decimal(str(x))


def _default_fetch(url: str, timeout: float) -> tuple[int, bytes]:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})   # dchart trả 406 nếu Accept: application/json
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, b""


PRICE_EFFECT_TYPES = (ActionType.CASH_DIVIDEND, ActionType.BONUS_SHARES, ActionType.STOCK_DIVIDEND, ActionType.STOCK_SPLIT, ActionType.RIGHTS)


def _auto_verify_stock_actions(actions: list, bars: dict, tol: Decimal = Decimal("0.005"), rights_tol: Decimal = Decimal("0.02"),
                               cash_tol: Decimal = Decimal("0.001")) -> list:
    """Đánh dấu verified cho cổ tức tiền, cổ tức/thưởng cổ phiếu, chia tách và quyền mua khi hệ số adClose/close nhảy đúng tại ngày ex.

    Đối chiếu độc lập với sổ sự kiện. Hệ số điều chỉnh của quá khứ vendor áp dụng cho một ngày ex: f = ((P - c) / P) / m, với P = close thô phiên
    liền trước, c = tổng cổ tức tiền (đ/cp), m = (1 + tổng tỷ lệ thưởng/cổ tức cổ phiếu) * tích hệ số chia/gộp * hệ số TERP quyền mua.
    Dung sai: chỉ cổ tức tiền 0,1% (vendor trừ đúng c nên khớp gần tuyệt đối), cổ phiếu 0,5%, có quyền mua 2% (TERP làm tròn khác).
    Không khớp -> giữ nguyên chưa xác minh.
    """
    from dataclasses import replace
    from competition_engine.domain import SecurityData
    from competition_engine.engine.corp_actions import ADDITIVE_TYPES, rights_multiplier
    parts: dict = {}
    for a in actions:
        if a.action_type not in PRICE_EFFECT_TYPES:
            continue
        if a.action_type == ActionType.RIGHTS:      # kỳ vọng = hệ số TERP từ close liền trước ex (cùng công thức engine)
            m = rights_multiplier(a, SecurityData(a.security_id, a.security_id, "", bars=bars), a.ex_date)
        elif a.action_type == ActionType.CASH_DIVIDEND:
            m = a.terms.get("cash_per_share")
        else:
            m = a.terms.get("share_multiplier")
        if m:
            parts.setdefault(a.ex_date, []).append((a.action_type, Decimal(str(m))))
    ok_days = set()
    days = sorted(bars)
    for ex, items in parts.items():
        prev = [d for d in days if d < ex]
        cur = ex if ex in bars else next((d for d in days if d > ex), None)
        if not prev or cur is None:
            continue
        b0, b1 = bars[prev[-1]], bars[cur]
        if not (b0.adjusted_close and b1.adjusted_close and b0.close > 0 and b1.close > 0):
            continue
        r0, r1 = b0.adjusted_close / b0.close, b1.adjusted_close / b1.close
        cash = sum((m for t, m in items if t == ActionType.CASH_DIVIDEND), Decimal(0))
        mult = 1 + sum((m - 1 for t, m in items if t in ADDITIVE_TYPES), Decimal(0))
        for t, m in items:
            if t in (ActionType.STOCK_SPLIT, ActionType.RIGHTS):
                mult *= m
        expected = ((b0.close - cash) / b0.close) / mult
        has_rights = any(t == ActionType.RIGHTS for t, _ in items)
        has_stock = any(t != ActionType.CASH_DIVIDEND for t, _ in items)
        limit = rights_tol if has_rights else (tol if has_stock else cash_tol)
        if expected > 0 and abs((r0 / r1) / expected - 1) <= limit:
            ok_days.add(ex)
    return [replace(a, verified=True, terms=dict(a.terms, verified_by="adClose/close nhảy đúng hệ số tại ngày ex")) if (a.action_type in PRICE_EFFECT_TYPES and a.ex_date in ok_days) else a for a in actions]


def _actions_coverage(actions: list, bars: dict, jump: Decimal = Decimal("0.0005")) -> str:
    """"COMPLETE" khi sổ sự kiện giải thích được MỌI lần giá điều chỉnh (adClose/close) của vendor đổi, và mọi sự kiện ảnh hưởng giá đều đã verified.

    Mỗi lần nhảy giữa hai phiên liên tiếp phải có sự kiện verified với ngày ex trong (phiên trước, phiên sau]. Thiếu adClose hoặc còn nhảy không giải
    thích được -> "UNKNOWN" (không khẳng định đủ). Đây là bằng chứng gián tiếp (vendor tự điều chỉnh giá), không phải cam kết của nguồn sự kiện.
    """
    days = sorted(bars)
    first = days[0] if days else None
    # Sự kiện có ex_date không muộn hơn phiên đầu của dữ liệu: không có phiên trước để đối chiếu và nằm ngoài mọi kỳ nắm giữ (chỉ nhìn sau ngày vào) -> bỏ qua.
    relevant = [a for a in actions if a.action_type in PRICE_EFFECT_TYPES and (first is None or a.ex_date > first)]
    if any(not a.verified for a in relevant):
        return "UNKNOWN"
    verified_ex = sorted(a.ex_date for a in relevant)
    prev_ratio = None
    prev_day = None
    for d in days:
        bar = bars[d]
        if not bar.adjusted_close or bar.close <= 0 or bar.adjusted_close <= 0:
            return "UNKNOWN"
        ratio = bar.adjusted_close / bar.close
        if prev_ratio is not None and abs(ratio / prev_ratio - 1) > jump:
            if not any(prev_day < ex <= d for ex in verified_ex):
                return "UNKNOWN"
        prev_ratio, prev_day = ratio, d
    return "COMPLETE" if days else "UNKNOWN"


class VndProvider:
    """Cache thô: cache_mode = off (mặc định) | write (luôn tải mới, ghi cache) | prefer (đọc cache nếu có, không thì tải + ghi) | offline (chỉ đọc cache).
    Cache nằm trong competition_engine/var/ (gitignored); mỗi phản hồi một file kèm url, retrieved_at, sha256."""

    name = "vnd"

    def __init__(
        self,
        *,
        cache_dir: Optional[Path | str] = None,
        cache_mode: str = "off",
        fetcher: Optional[Callable[[str, float], tuple[int, bytes]]] = None,
        max_workers: int = 3,
        retries: int = 3,
        backoff: float = 1.0,
        timeout: float = 30.0,
        pause: float = 0.1,
        eod_after: dtime = dtime(15, 30),
        now: Optional[Callable[[], datetime]] = None,
        sleep: Callable[[float], None] = time.sleep,
        fetch_events: bool = True,
        fetch_stock_info: bool = True,
    ):
        if cache_mode not in ("off", "write", "prefer", "offline"):
            raise ValueError("cache_mode phải là off|write|prefer|offline")
        if cache_mode != "off" and cache_dir is None:
            raise ValueError("cache_mode khác 'off' cần cache_dir")
        self.cache_dir = Path(cache_dir) if cache_dir else None
        self.cache_mode = cache_mode
        self._fetcher = fetcher or _default_fetch
        self.max_workers = max(1, int(max_workers))
        self.retries, self.backoff, self.timeout, self.pause = retries, backoff, timeout, pause
        self.eod_after = eod_after
        self._now = now or (lambda: datetime.now(timezone.utc))
        self._sleep = sleep
        self.fetch_events, self.fetch_stock_info = fetch_events, fetch_stock_info
        self.issues: list[QualityIssue] = []
        self._lock = threading.Lock()
        self._records: dict[str, dict] = {}     # url -> {retrieved_at, sha256}
        self._last_session: Optional[date] = None

    # ---- thời gian ------------------------------------------------------------------
    def now_vn(self) -> datetime:
        return self._now().astimezone(VN_TZ)

    def _session_final(self, d: date) -> bool:
        """Phiên d đã chốt dữ liệu cuối ngày chưa (phiên hôm nay chỉ chốt sau eod_after)."""
        n = self.now_vn()
        if d < n.date():
            return True
        if d == n.date():
            return n.time() >= self.eod_after
        return False

    # ---- HTTP + cache ---------------------------------------------------------------
    @staticmethod
    def cache_key(url: str) -> str:
        base = re.sub(r"[^A-Za-z0-9._-]+", "_", url.split("://", 1)[-1])[:120]
        return f"{base}.{hashlib.sha1(url.encode()).hexdigest()[:10]}.json"

    def _cache_path(self, url: str) -> Path:
        assert self.cache_dir is not None
        return self.cache_dir / self.cache_key(url)

    def _record(self, url: str, body: bytes, retrieved_at: str) -> None:
        with self._lock:
            self._records[url] = {"retrieved_at": retrieved_at, "sha256": sha256_bytes(body)}

    def _get_json(self, url: str) -> dict:
        if self.cache_mode in ("prefer", "offline"):
            p = self._cache_path(url)
            if p.is_file():
                rec = json.loads(p.read_text(encoding="utf-8"))
                body = json.dumps(rec["body"], sort_keys=True).encode()
                self._record(url, body, rec.get("retrieved_at", ""))
                return rec["body"]
            if self.cache_mode == "offline":
                raise ProviderError(f"Chế độ offline: không có bản cache cho yêu cầu {url.split('?')[0]} (cần chạy sync online một lần để ghi cache).")
        last_err = ""
        for attempt in range(self.retries + 1):
            try:
                status, raw = self._fetcher(url, self.timeout)
            except (urllib.error.URLError, socket.timeout, TimeoutError, ConnectionError, OSError) as e:
                status, raw, last_err = -1, b"", f"lỗi mạng: {type(e).__name__}"
            else:
                if status == 200:
                    try:
                        body = json.loads(raw.decode("utf-8"))
                    except (ValueError, UnicodeDecodeError) as e:
                        raise ProviderError(f"Phản hồi không phải JSON hợp lệ từ {url.split('?')[0]}: {type(e).__name__}") from e
                    retrieved_at = self._now().astimezone(timezone.utc).isoformat(timespec="seconds")
                    self._record(url, json.dumps(body, sort_keys=True).encode(), retrieved_at)
                    if self.cache_mode in ("write", "prefer"):
                        self._write_cache(url, body, retrieved_at)
                    self._sleep(self.pause)
                    return body
                last_err = f"HTTP {status}"
                if 400 <= status < 500 and status not in (408, 429):
                    # 4xx (trừ 408/429): chặn truy cập, sai tham số hoặc không tồn tại -> không retry, không bypass.
                    raise ProviderError(f"Nguồn từ chối truy cập ({last_err}) tại {url.split('?')[0]}; không vượt rào, hãy dùng CSV provider.")
            if attempt < self.retries:
                self._sleep(self.backoff * (2 ** attempt))
        raise ProviderError(f"Gọi {url.split('?')[0]} thất bại sau {self.retries + 1} lần ({last_err}).")

    def _write_cache(self, url: str, body: dict, retrieved_at: str) -> None:
        self.cache_dir.mkdir(parents=True, exist_ok=True)
        p = self._cache_path(url)
        tmp = p.with_suffix(".tmp")
        tmp.write_text(json.dumps({"url": url, "retrieved_at": retrieved_at, "body": body}, ensure_ascii=False), encoding="utf-8")
        tmp.replace(p)

    def _finfo_all(self, endpoint: str, q: str, sort: str) -> list[dict]:
        rows, page = [], 1
        while True:
            url = f"{FINFO}{endpoint}?q={q}&size={PAGE_SIZE}&page={page}&sort={sort}"
            d = self._get_json(url)
            rows += d.get("data", []) or []
            if page >= int(d.get("totalPages", 1) or 1):
                return rows
            page += 1

    # ---- MarketDataProvider ---------------------------------------------------------
    def get_securities(self, tickers: Iterable[str], start: date, end: date) -> dict[str, SecurityData]:
        tks = sorted({t.strip().upper() for t in tickers if t.strip()})
        out: dict[str, SecurityData] = {}
        with ThreadPoolExecutor(max_workers=self.max_workers) as ex:
            futs = {tk: ex.submit(self._one_security, tk, start, end) for tk in tks}
            for tk, f in futs.items():
                try:
                    sec, issues = f.result()
                except ProviderError as e:
                    with self._lock:
                        self.issues.append(QualityIssue("error", "PROVIDER_ERROR", f"{tk}: {e}", tk))
                    continue
                with self._lock:
                    self.issues.extend(issues)
                if sec is not None:
                    out[tk] = sec
        return out

    def _one_security(self, tk: str, start: date, end: date) -> tuple[Optional[SecurityData], list[QualityIssue]]:
        rows = self._finfo_all("stock_prices", f"code:{tk}~date:gte:{start.isoformat()}~date:lte:{end.isoformat()}", "date:asc")
        raw: list[RawBar] = []
        issues: list[QualityIssue] = []
        exchange, dropped = "", []
        for r in rows:
            if r.get("code") and str(r["code"]).upper() != tk:
                continue
            d = date.fromisoformat(str(r["date"])[:10])
            if not (start <= d <= end):
                continue
            if not self._session_final(d):
                dropped.append(d)
                continue
            exchange = exchange or _floor(r.get("floor"))
            vol = None
            if r.get("nmVolume") is not None or r.get("ptVolume") is not None:
                vol = int((r.get("nmVolume") or 0) + (r.get("ptVolume") or 0))
            raw.append(RawBar(tk, d, _vnd(r.get("close")), _vnd(r.get("open")), _vnd(r.get("adClose")), vol, "TRADED", f"stock_prices {tk} {d}"))
        if dropped:
            issues.append(QualityIssue("info", "INCOMPLETE_SESSION_EXCLUDED", f"{tk}: bỏ phiên {', '.join(x.isoformat() for x in dropped)} vì chưa chốt cuối ngày (sau {self.eod_after:%H:%M} giờ VN mới nhận).", tk))
        if not raw:
            return None, issues
        bars, susp, bissues = build_bars(tk, raw)
        issues.extend(bissues)
        actions: list[CorporateAction] = []
        delisted: Optional[date] = None
        if self.fetch_events:
            actions = _auto_verify_stock_actions(self._actions(tk, start, end), bars)
        if self.fetch_stock_info:
            info = self._finfo_all("stocks", f"code:{tk}", "code")
            if info:
                exchange = exchange or _floor(info[0].get("floor"))
                if info[0].get("delistedDate"):
                    dd = date.fromisoformat(str(info[0]["delistedDate"])[:10])
                    ld = str(info[0].get("listedDate") or "")[:10]
                    listed_date = date.fromisoformat(ld) if ld else None
                    status = str(info[0].get("status") or "").lower()
                    # Nguồn có mã đang niêm yết nhưng còn delistedDate cũ (vd SSI: delisted 2007 < listed): bỏ qua, không đánh dấu hủy niêm yết.
                    stale = status == "listed" or (listed_date is not None and dd <= listed_date)
                    delisted = dd if (dd <= end and not stale) else None
        sec = SecurityData(
            security_id=tk, ticker=tk, exchange=exchange, bars=bars, actions=actions,
            actions_coverage=_actions_coverage(actions, bars) if self.fetch_events else "UNKNOWN",   # COMPLETE chỉ khi mọi lần giá điều chỉnh đều được sự kiện verified giải thích
            suspended_sessions=susp, delisted_on=delisted, source_id="widata:finfo/stock_prices",
        )
        return sec, issues

    def _actions(self, tk: str, start: date, end: date) -> list[CorporateAction]:
        """Đổi `events` (locale VN) sang CorporateAction. Chỉ các loại có ngữ nghĩa rõ; còn lại bỏ, KHÔNG đoán."""
        rows = self._finfo_all("events", f"code:{tk}~locale:VN", "effectiveDate:asc")
        out: list[CorporateAction] = []
        seen: set = set()
        for e in rows:
            ty, eff = e.get("type"), e.get("effectiveDate")
            if not eff or e.get("locale") not in (None, "VN"):   # API trả mỗi sự kiện hai locale (VN, EN_GB): chỉ lấy một bản
                continue
            ex = date.fromisoformat(str(eff)[:10])
            if not (start <= ex <= end):
                continue
            terms: dict = {"source_type": ty, "note": e.get("note") or ""}
            if ty == "DIVIDEND" and e.get("dividend"):
                at = ActionType.CASH_DIVIDEND
                terms["cash_per_share"] = _dec(e["dividend"])           # đồng/cp (không phải nghìn đồng)
            elif ty in ("STOCKDIV", "KINDDIV") and e.get("ratio"):
                at = ActionType.STOCK_DIVIDEND if ty == "STOCKDIV" else ActionType.BONUS_SHARES
                terms["share_multiplier"] = Decimal(1) + _dec(e["ratio"]) / Decimal(100)   # ratio 10 = 100:10 => x1,1
            elif ty == "ISSUE" and e.get("ratio") is not None:
                at = ActionType.RIGHTS                                  # phát hành cho CĐHH: engine không đoán => REVIEW
                terms["ratio_pct"] = _dec(e["ratio"])
                if e.get("price") is not None:
                    terms["subscription_price"] = _dec(e["price"])      # đồng/cp
            else:
                continue        # LISTED, MEETING, meetingRight, ADPAYDATE...: không đổi giá, bỏ
            key = (at, ex, json.dumps({k: str(v) for k, v in terms.items() if k != "note"}, sort_keys=True))
            if key in seen:
                continue
            seen.add(key)
            out.append(CorporateAction(action_id=f"widata:{tk}:{ty}:{ex.isoformat()}", security_id=tk, action_type=at, ex_date=ex,
                                       record_date=None, terms=terms, verified=False, source_id="widata:finfo/events"))
        return out

    def get_benchmark(self, benchmark_id: str, start: date, end: date) -> BenchmarkSeries:
        bid = benchmark_id.strip().upper()
        # Cửa sổ mở rộng 1 ngày mỗi phía vì dchart nhận epoch; lọc lại theo ngày UTC sau đó.
        frm = int(datetime(start.year, start.month, start.day, tzinfo=timezone.utc).timestamp())
        to = int(datetime(end.year, end.month, end.day, tzinfo=timezone.utc).timestamp()) + 86400
        d = self._get_json(f"{DCHART}?symbol={bid}&resolution=D&from={frm}&to={to}")
        st = d.get("s")
        if st == "no_data":
            return BenchmarkSeries(bid, BenchmarkBasis.PRICE, {}, source_id="widata:dchart")
        if st != "ok" or len(d.get("t", [])) != len(d.get("c", [])):
            raise ProviderError(f"Phản hồi dchart cho {bid} bất thường (s={st!r}).")
        closes: dict[date, Decimal] = {}
        dropped = []
        for ts, c in zip(d["t"], d["c"]):
            day = datetime.fromtimestamp(ts, timezone.utc).date()
            if not (start <= day <= end) or c is None:
                continue
            if not self._session_final(day):
                dropped.append(day)
                continue
            closes[day] = _dec(c)   # chỉ số: điểm, KHÔNG nhân 1000
        if dropped:
            self.issues.append(QualityIssue("info", "INCOMPLETE_SESSION_EXCLUDED", f"{bid}: bỏ phiên {dropped[0]} (chưa chốt cuối ngày).", bid))
        return BenchmarkSeries(bid, BenchmarkBasis.PRICE, closes, source_id="widata:dchart")

    def get_calendar(self, start: date, end: date, calendar_symbol: str = "VNINDEX") -> TradingCalendar:
        """Lịch phiên suy ra từ các ngày có chỉ số VNINDEX (HOSE). Không biết phiên TƯƠNG LAI/ngày nghỉ sắp tới: lịch chỉ tới ngày dữ liệu mới nhất."""
        bm = self.get_benchmark(calendar_symbol, start, end)
        return TradingCalendar(bm.closes.keys())

    def metadata(self) -> dict:
        recs = dict(self._records)
        stamps = sorted(r["retrieved_at"] for r in recs.values() if r.get("retrieved_at"))
        return {
            "provider": self.name,
            "source": SOURCE_LABEL_VND,
            "demo": False,
            "methodology": "API VND (hiển thị là Widata): finfo v4/stock_prices (close = RAW, adClose = điều chỉnh của nguồn chỉ để đối chiếu; giá nghìn đồng đã đổi sang VND/cp), "
                           "v4/events (cổ tức tiền/cổ phiếu/quyền mua; độ phủ không cam kết), v4/stocks (ngày hủy niêm yết), dchart/history (VNINDEX, giá điểm). "
                           "Phiên hôm nay chỉ nhận sau 15:30 giờ VN. Không có cờ tạm ngừng giao dịch.",
            "retrieved_at": stamps[-1] if stamps else "",
            "content_hash": sha256_bytes(*[(u + "\0" + r["sha256"] + "\n").encode() for u, r in sorted(recs.items())]),
            "endpoints": [FINFO + "stock_prices", FINFO + "events", FINFO + "stocks", DCHART],
            "cache_mode": self.cache_mode,
            "request_count": len(recs),
            "actions_coverage": "UNKNOWN",
            "price_unit": "VND/cp (API trả nghìn đồng, đã nhân 1000)",
        }
