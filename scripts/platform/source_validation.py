#!/usr/bin/env python3
"""Check that every source URL in updates/registry.json is reachable.

Polite: one GET per distinct URL, max 4 in flight and 1 request/second per domain,
20 s timeout, no retry on 403/429 (the source's limit is respected, never bypassed).
Records HTTP status, final URL, content type, size, sha256 and a verdict; flags
login/CAPTCHA pages instead of trying to get past them.

    python scripts/platform/source_validation.py            # all sources
    python scripts/platform/source_validation.py --limit 20
"""
from __future__ import annotations

import argparse
import collections
import concurrent.futures as cf
import csv
import hashlib
import json
import re
import ssl
import threading
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'data-platform' / 'quality'
UA = 'Mozilla/5.0 (compatible; FinSuccessDataPlatform/0.1; source availability check)'
_last_hit: dict[str, float] = collections.defaultdict(float)
_lock = threading.Lock()
WALL = re.compile(r'(captcha|cf-challenge|just a moment|đăng nhập|sign in to continue|login required|access denied)', re.I)


def polite_wait(domain: str) -> None:
    while True:
        with _lock:
            gap = time.monotonic() - _last_hit[domain]
            if gap >= 1.0:
                _last_hit[domain] = time.monotonic()
                return
        time.sleep(1.0 - gap)


def check(url: str) -> dict:
    domain = re.sub(r'^https?://([^/]+).*$', r'\1', url)
    polite_wait(domain)
    started = time.monotonic()
    row = {'url': url, 'domain': domain, 'http_status': None, 'final_url': None, 'content_type': None,
           'bytes': None, 'sha256': None, 'elapsed_s': None, 'verdict': None, 'detail': None}
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': '*/*'})
    try:
        with urllib.request.urlopen(req, timeout=20, context=ssl.create_default_context()) as r:
            body = r.read(5_000_000)
            row.update(http_status=r.status, final_url=r.geturl(), content_type=r.headers.get('Content-Type'),
                       bytes=len(body), sha256=hashlib.sha256(body).hexdigest())
            text = body[:200_000].decode('utf-8', 'replace')
            row['verdict'] = 'REACHABLE'
            if 'html' in (row['content_type'] or '') and WALL.search(text) and len(body) < 60_000:
                row['verdict'], row['detail'] = 'WALL_SUSPECTED', WALL.search(text).group(0)
    except urllib.error.HTTPError as e:
        row['http_status'] = e.code
        row['verdict'] = {403: 'FORBIDDEN', 401: 'AUTH_REQUIRED', 404: 'NOT_FOUND', 410: 'GONE', 429: 'RATE_LIMITED'}.get(e.code, 'HTTP_ERROR')
    except ssl.SSLError as e:
        row['verdict'], row['detail'] = 'TLS_ERROR', str(e)[:160]
    except urllib.error.URLError as e:
        reason = str(e.reason)
        row['verdict'] = 'TLS_ERROR' if 'SSL' in reason or 'CERTIFICATE' in reason.upper() else ('TIMEOUT' if 'timed out' in reason else 'UNREACHABLE')
        row['detail'] = reason[:160]
    except TimeoutError:
        row['verdict'] = 'TIMEOUT'
    except Exception as e:  # noqa: BLE001 - recorded
        row['verdict'], row['detail'] = 'ERROR', f'{type(e).__name__}: {e}'[:160]
    row['elapsed_s'] = round(time.monotonic() - started, 2)
    return row


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--limit', type=int)
    args = ap.parse_args(argv)
    reg = json.loads((ROOT / 'updates' / 'registry.json').read_text(encoding='utf-8'))
    by_url = collections.defaultdict(list)
    no_url = []
    for it in reg['items']:
        url = (it.get('source') or {}).get('url')
        (by_url[url].append(it) if url and url.startswith('http') else no_url.append(it))
    urls = list(by_url)[: args.limit] if args.limit else list(by_url)
    results = {}
    with cf.ThreadPoolExecutor(max_workers=4) as pool:
        for row in pool.map(check, urls):
            results[row['url']] = row
    OUT.mkdir(parents=True, exist_ok=True)
    checked_at = datetime.now(timezone.utc).isoformat(timespec='seconds')
    cols = ['source_id', 'tier', 'runner', 'title', 'url', 'domain', 'verdict', 'http_status', 'final_url',
            'content_type', 'bytes', 'sha256', 'elapsed_s', 'detail', 'checked_at', 'note']
    with (OUT / 'SOURCE_VALIDATION.csv').open('w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=cols)
        w.writeheader()
        for url, items in by_url.items():
            r = results.get(url)
            for it in items:
                note = ''
                if r and it.get('runner') == 'vn' and r['verdict'] != 'REACHABLE':
                    note = 'VN-only source: checked from this host; failure abroad is expected'
                w.writerow({'source_id': it['id'], 'tier': it.get('tier'), 'runner': it.get('runner'),
                            'title': it.get('title', '')[:120], 'checked_at': checked_at, 'note': note,
                            **({k: r[k] for k in cols if k in r} if r else {'url': url, 'verdict': 'NOT_CHECKED'})})
        for it in no_url:
            w.writerow({'source_id': it['id'], 'tier': it.get('tier'), 'title': it.get('title', '')[:120],
                        'verdict': 'NO_URL_IN_REGISTRY', 'checked_at': checked_at})
    c = collections.Counter(r['verdict'] for r in results.values())
    summary = {'checked_at': checked_at, 'distinct_urls': len(urls), 'registry_items': len(reg['items']),
               'items_without_url': len(no_url), 'verdicts': dict(c)}
    (OUT / 'source_validation_summary.json').write_text(json.dumps(summary, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(json.dumps(summary, ensure_ascii=False, indent=1))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
