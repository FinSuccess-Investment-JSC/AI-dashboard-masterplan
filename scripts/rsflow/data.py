"""Nạp bộ đệm giá ngày (data/raw/sector-intel, do scripts/build_sector_weekly.py tải từ VNDirect finfo/dchart).

Trả về DataFrame index = ngày giao dịch (DatetimeIndex, phiên của VNINDEX), cột = mã. Ngày mã không có dòng => NaN
(KHÔNG forward-fill). VN100 chưa có trong cache của Sector Intelligence: fetch_index_if_missing() tải bằng cùng API
dchart rồi lưu vào data/raw/sector-intel/index/VN100.json (cùng định dạng).
"""
from __future__ import annotations
import datetime as dt
import json
import time
import urllib.request
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / 'data' / 'raw' / 'sector-intel'
DCHART = 'https://dchart-api.vndirect.com.vn/dchart/history'
PRICE_FIELDS = ['open', 'high', 'low', 'close', 'adClose', 'nmVolume', 'nmValue', 'ptVolume', 'ptValue', 'floor']


def load_config(sector: str) -> dict:
    return json.loads((ROOT / 'config' / 'rs-flow' / f'{sector}.json').read_text(encoding='utf-8'))


def _rows(kind: str, code: str) -> dict:
    p = CACHE / kind / f'{code}.json'
    if not p.exists():
        return {}
    return json.loads(p.read_text(encoding='utf-8')).get('rows', {})


def fetch_index_if_missing(sym: str, start: str = '2017-01-01', refresh_days: int = 0) -> None:
    """Tải chỉ số ngày từ dchart (VNDirect) nếu chưa có cache hoặc cache cũ hơn refresh_days ngày."""
    p = CACHE / 'index' / f'{sym}.json'
    c = json.loads(p.read_text(encoding='utf-8')) if p.exists() else {'rows': {}}
    if c['rows'] and refresh_days >= 0:
        last = max(c['rows'])
        if (dt.date.today() - dt.date.fromisoformat(last)).days <= refresh_days:
            return
    frm = int(time.mktime(dt.date.fromisoformat(start if not c['rows'] else max(c['rows'])).timetuple())) - 10 * 86400
    url = f'{DCHART}?symbol={sym}&resolution=D&from={frm}&to={int(time.time()) + 86400}'
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0', 'Accept': '*/*'})
    d = json.loads(urllib.request.urlopen(req, timeout=30).read().decode('utf-8'))
    if d.get('s') == 'ok':
        for i, ts in enumerate(d['t']):
            day = dt.datetime.fromtimestamp(ts, dt.timezone.utc).date().isoformat()
            c['rows'][day] = [d['o'][i], d['h'][i], d['l'][i], d['c'][i], d['v'][i]]
    c.update(fetched=dt.date.today().isoformat(), source='dchart-api.vndirect.com.vn/dchart/history',
             fields=['open', 'high', 'low', 'close', 'volume'])
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(c, ensure_ascii=False), encoding='utf-8')


def load_index(sym: str) -> pd.DataFrame:
    r = _rows('index', sym)
    df = pd.DataFrame.from_dict(r, orient='index', columns=['open', 'high', 'low', 'close', 'volume'])
    df.index = pd.to_datetime(df.index)
    return df.sort_index().astype(float)


def load_universe(cfg: dict) -> pd.DataFrame:
    """[{t, group}] từ file nhóm của dashboard (power-financials.json companies[].group). Không tự đổi phân loại.
    Ngành khác có thể khai thẳng rổ trong config: "universe": [{"t","group","name"}] (lấy từ rổ sẵn có của trang ngành)."""
    if cfg.get('universe'):
        return pd.DataFrame([{'t': x['t'], 'group': x['group'], 'name': x.get('name', '')} for x in cfg['universe']])
    d = json.loads((ROOT / cfg['groups_source']).read_text(encoding='utf-8'))
    comps = d['companies'] if isinstance(d['companies'], list) else [dict(v, ticker=k) for k, v in d['companies'].items()]
    rows = [{'t': c.get('ticker') or c.get('t') or c.get('code'), 'group': c.get('group'), 'name': c.get('name') or c.get('short') or ''} for c in comps]
    have = {r['t'] for r in rows}
    # Mã bổ sung ngoài rổ BCTC (config.extra_tickers, mỗi mã ghi căn cứ phân nhóm); không đổi nhóm của mã đã có.
    rows += [{'t': x['t'], 'group': x['group'], 'name': x.get('name', '')} for x in cfg.get('extra_tickers', []) if x['t'] not in have]
    return pd.DataFrame(rows)


def load_daily(tickers: list[str], start: str) -> dict[str, pd.DataFrame]:
    """dict field -> DataFrame(ngày x mã). field: open, high, low, close, adClose, nmValue, ptValue, nmVolume, mcap,
    fbuy, fsell, fnet. Lịch phiên = phiên VNINDEX từ start. Không forward-fill."""
    cal = load_index('VNINDEX')
    cal = cal.index[cal.index >= pd.Timestamp(start)]
    # Phiên hôm nay chỉ dùng sau 15:30 giờ VN (đã đóng cửa); chạy trong phiên thì bỏ số tạm của hôm nay.
    now_vn = dt.datetime.now(dt.timezone(dt.timedelta(hours=7)))
    if now_vn.time() < dt.time(15, 30):
        cal = cal[cal < pd.Timestamp(now_vn.date())]
    out = {f: pd.DataFrame(index=cal, columns=tickers, dtype=float) for f in
           ['open', 'high', 'low', 'close', 'adClose', 'nmVolume', 'nmValue', 'ptValue', 'mcap', 'fbuy', 'fsell', 'fnet']}
    for t in tickers:
        pr = _rows('prices', t)
        if pr:
            df = pd.DataFrame.from_dict(pr, orient='index', columns=PRICE_FIELDS)
            df.index = pd.to_datetime(df.index)
            df = df[~df.index.duplicated()].reindex(cal)
            for f in ['open', 'high', 'low', 'close', 'adClose', 'nmVolume', 'nmValue', 'ptValue']:
                out[f][t] = pd.to_numeric(df[f], errors='coerce')
        mc = _rows('mcap', t)
        if mc:
            s = pd.Series({pd.Timestamp(k): (v[0] if v else None) for k, v in mc.items()}, dtype=float)
            out['mcap'][t] = s[~s.index.duplicated()].reindex(cal)
        fg = _rows('foreign', t)
        if fg:
            df = pd.DataFrame.from_dict(fg, orient='index', columns=['buyVal', 'sellVal', 'netVal', 'totalRoom', 'currentRoom'])
            df.index = pd.to_datetime(df.index)
            df = df[~df.index.duplicated()].reindex(cal)
            out['fbuy'][t] = pd.to_numeric(df['buyVal'], errors='coerce')
            out['fsell'][t] = pd.to_numeric(df['sellVal'], errors='coerce')
            out['fnet'][t] = pd.to_numeric(df['netVal'], errors='coerce')
    # Phiên "có giao dịch" = nmVolume > 0. Ngày không có dòng giá hoặc volume 0: giá đóng cửa vẫn giữ (nếu nguồn có)
    # nhưng lợi suất của ngày đó và ngày đầu tiên sau chuỗi không giao dịch phải bị loại ở các engine (không ffill).
    out['traded'] = (out['nmVolume'].fillna(0) > 0)
    return out


def iso_weeks(cal: pd.DatetimeIndex, today: dt.date | None = None) -> pd.DataFrame:
    """Bảng tuần ISO: id 'YYYY-Www', start (thứ Hai), end (CN), last (phiên cuối trong tuần), sessions, complete.
    Tuần chưa hoàn tất = tuần chứa hôm nay và hôm nay chưa qua Chủ nhật (hoặc phiên cuối < thứ Sáu của tuần và tuần chưa kết thúc)."""
    today = today or dt.date.today()
    iso = cal.isocalendar()
    key = iso['year'].astype(str) + '-W' + iso['week'].astype(int).map(lambda w: f'{w:02d}')
    rows = []
    for wid, idx in pd.Series(cal, index=cal).groupby(key.values):
        days = idx.sort_values()
        start = (days.iloc[0] - pd.Timedelta(days=days.iloc[0].weekday())).date()
        end = start + dt.timedelta(days=6)
        rows.append({'id': wid, 'start': start.isoformat(), 'end': end.isoformat(), 'last': days.iloc[-1].date().isoformat(),
                     'sessions': len(days), 'complete': end < today})
    return pd.DataFrame(rows).sort_values('start').reset_index(drop=True)


def refresh_daily_cache(tickers: list[str]) -> dict:
    """Tải gia tăng giá/khối ngoại/vốn hóa của rổ và chỉ số VNINDEX, VN100 vào data/raw/sector-intel (git-ignored),
    dùng đúng hàm tải của scripts/build_sector_weekly.py (cùng định dạng cache). Không ghi file nào được commit.
    Trả {mã: lỗi} cho phần tải hỏng; phần hỏng giữ cache cũ."""
    import importlib.util
    spec = importlib.util.spec_from_file_location('bsw', ROOT / 'scripts' / 'build_sector_weekly.py')
    bsw = importlib.util.module_from_spec(spec); spec.loader.exec_module(bsw)
    errors = {}
    for t in tickers:
        for fn in (bsw.fetch_prices, bsw.fetch_foreign, bsw.fetch_mcap):
            try:
                fn(t)
            except Exception as e:  # mạng lỗi: giữ cache cũ
                errors[f'{t}:{fn.__name__}'] = str(e)[:200]
    for sym in ('VNINDEX', 'VN100'):
        try:
            bsw.fetch_index(sym)
        except Exception as e:
            errors[f'{sym}:index'] = str(e)[:200]
    return errors


def fetch_missing(tickers: list[str]) -> list[str]:
    """Mã chưa có cache giá: tải riêng giá/khối ngoại/vốn hóa (không đụng cache chỉ số, an toàn khi nhiều ngành build song song)."""
    miss = [t for t in tickers if not (CACHE / 'prices' / f'{t}.json').exists()]
    if not miss:
        return []
    import importlib.util
    spec = importlib.util.spec_from_file_location('bsw', ROOT / 'scripts' / 'build_sector_weekly.py')
    bsw = importlib.util.module_from_spec(spec); spec.loader.exec_module(bsw)
    for t in miss:
        for fn in (bsw.fetch_prices, bsw.fetch_foreign, bsw.fetch_mcap):
            try:
                fn(t)
            except Exception as e:
                print('Tải lỗi', t, fn.__name__, str(e)[:120])
    return miss
