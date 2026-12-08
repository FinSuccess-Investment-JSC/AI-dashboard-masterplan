"""Dùng chung cho pipeline thị trường giàn khoan ngoài khơi quốc tế (data/offshore-rigs/).

Quy tắc dữ liệu (xem data/offshore-rigs/README.md):
- mỗi observation là một dòng long-format theo SCHEMA dưới đây, giữ tên chỉ tiêu gốc và đoạn văn nguồn;
- không nội suy, không forward-fill, không gán 0 cho dữ liệu thiếu, không trộn nguồn khác định nghĩa;
- nguồn lỗi thì giữ nguyên dữ liệu cũ (không ghi đè bằng rỗng).
"""
from __future__ import annotations

import hashlib
import json
import logging
import time
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / 'data' / 'offshore-rigs'
RAW = BASE / 'raw'
PROCESSED = BASE / 'processed'
META = BASE / 'metadata'
HISTORY = BASE / 'history'

SCHEMA = ['period_date', 'period_start', 'period_end', 'publication_date', 'frequency', 'region', 'country', 'rig_type',
          'metric', 'original_metric_name', 'value', 'unit', 'numerator', 'denominator', 'source_provider', 'source_url',
          'source_title', 'source_excerpt', 'source_definition', 'data_status', 'retrieved_at', 'quality_flag']
FREQUENCY = {'DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'ANNUAL', 'EVENT'}
RIG_TYPE = {'JACKUP', 'SEMISUBMERSIBLE', 'DRILLSHIP', 'FLOATER', 'ALL_OFFSHORE', 'UNSPECIFIED'}
DATA_STATUS = {'REPORTED', 'DERIVED', 'MISSING', 'UNVERIFIED'}
QUALITY = {'VERIFIED', 'DEFINITION_UNCLEAR', 'SCOPE_MISMATCH', 'SOURCE_CONFLICT', 'SOURCE_UNAVAILABLE', 'NEEDS_REVIEW'}

# Client chung, không gắn thông tin cá nhân. Không giả trình duyệt để vượt chặn: nguồn trả 403/CAPTCHA thì ghi SOURCE_UNAVAILABLE.
USER_AGENT = 'Mozilla/5.0 (compatible; sector-dashboard-data-bot/1.0; public data research)'
MIN_INTERVAL = 2.0   # giây giữa hai request cùng host
RETRIES = 3

log = logging.getLogger('offshore_rigs')
_last_hit: dict[str, float] = {}


def setup_logging(verbose: bool = False) -> None:
    logging.basicConfig(level=logging.DEBUG if verbose else logging.INFO, format='%(asctime)s %(levelname)s %(name)s: %(message)s')


def now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace('+00:00', 'Z')


def sha256(text: str | bytes) -> str:
    return hashlib.sha256(text.encode('utf-8') if isinstance(text, str) else text).hexdigest()


def fetch(url: str, timeout: int = 40) -> tuple[int | None, str | None, str | None]:
    """GET có giới hạn tốc độ theo host và retry có giới hạn (chỉ retry lỗi mạng/5xx; 403/404 không retry).
    Trả (status, text, error)."""
    import requests
    host = url.split('/')[2]
    err = None
    for attempt in range(1, RETRIES + 1):
        wait = MIN_INTERVAL - (time.time() - _last_hit.get(host, 0))
        if wait > 0:
            time.sleep(wait)
        _last_hit[host] = time.time()
        try:
            r = requests.get(url, headers={'User-Agent': USER_AGENT}, timeout=timeout)
        except requests.RequestException as e:
            err = f'{type(e).__name__}: {e}'
            log.warning('fetch %s lần %d lỗi mạng: %s', url, attempt, err)
            time.sleep(2 * attempt)
            continue
        if r.status_code >= 500:
            err = f'HTTP {r.status_code}'
            log.warning('fetch %s lần %d: %s', url, attempt, err)
            time.sleep(2 * attempt)
            continue
        r.encoding = r.encoding if r.encoding and r.encoding.lower() != 'iso-8859-1' else 'utf-8'
        if r.status_code != 200:
            return r.status_code, None, f'HTTP {r.status_code}'
        return 200, r.text, None
    return None, None, err


def read_json(path: Path, default=None):
    try:
        return json.loads(path.read_text(encoding='utf-8'))
    except FileNotFoundError:
        return default


def write_json(path: Path, data, compact: bool = False) -> bool:
    """Ghi JSON ổn định; trả True nếu nội dung đổi."""
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(data, ensure_ascii=False, separators=(',', ':')) if compact else json.dumps(data, ensure_ascii=False, indent=1)
    text += '\n'
    if path.exists() and path.read_bytes() == text.encode('utf-8'):
        return False
    path.write_bytes(text.encode('utf-8'))   # luôn LF (Windows và CI Linux ra cùng một byte)
    return True


def obs(**kw) -> dict:
    """Tạo observation đủ trường theo SCHEMA (trường không có để None, không phải 0)."""
    o = {k: kw.get(k) for k in SCHEMA}
    extra = set(kw) - set(SCHEMA)
    if extra:
        raise KeyError(f'trường lạ: {extra}')
    return o


def obs_key(o: dict) -> tuple:
    """Khóa duy nhất của một observation (dùng dedup + phát hiện sửa số). publication_date nằm trong khóa để giữ các vintage."""
    return (o['source_provider'], o['frequency'], o['period_date'], o['region'], o['country'], o['rig_type'], o['metric'], o['publication_date'])


WORDNUM = {w: i for i, w in enumerate('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split())}


def to_num(s: str):
    s = s.strip().lower().replace(',', '')
    if s in WORDNUM:
        return WORDNUM[s]
    try:
        return int(s)
    except ValueError:
        return float(s)


MONTHS = {m: i for i, m in enumerate(['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'], 1)}
