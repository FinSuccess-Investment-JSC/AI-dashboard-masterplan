#!/usr/bin/env python3
"""Weekly Drewry World Container Index (WCI) snapshots.

Drewry's WCI page shows only the latest Thursday assessment, so each run reads it and adds that week to the stored
history. From the text "Our detailed assessment for Thursday, <d Mon yyyy>": the composite ("The Drewry World
Container Index (WCI) ... rose/fell x% to $n") and four Shanghai lanes (Rotterdam, Genoa, Los Angeles, New York),
USD per 40ft container. The quote for each value is stored as evidence. Weeks before the first run were opened by
hand (20/08 via Hellenic Shipping News, 08/10 and 15/10 on Drewry) and seeded in SEED.

18/12/2026: Drewry sometimes writes two lanes in one sentence ("spot rates from Shanghai to Rotterdam and Shanghai to
Genoa increased 15% to $4,869 and $6,670 per 40ft container, respectively"); the single-lane regex missed both, so
the 17/12 week was patched by hand. parse() now reads that paired form too (also "Shanghai to Rotterdam and Genoa").
A lane the page did not give is never written as missing: if the week already exists, its stored value and quote
are kept; a new week is stored with the lanes found plus a 'missing' list, and the script exits 2 (CI keeps going
with `|| true`). No value is copied from another week.

    python3 scripts/fetch_drewry_wci.py      # writes data/raw/public/drewry-wci-weekly.json
"""
import datetime as dt
import html
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/raw/public/drewry-wci-weekly.json'
URL = 'https://www.drewry.co.uk/supply-chain-advisors/supply-chain-expertise/world-container-index-assessed-by-drewry'
UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36'
LANES = {'rotterdam': 'Shanghai to Rotterdam', 'genoa': 'Shanghai to Genoa', 'los_angeles': 'Shanghai to Los Angeles',
         'new_york': 'Shanghai to New York'}
SEED = {'2026-08-20': {'composite': 4526},
        '2026-10-08': {'composite': 4351, 'new_york': 10220, 'los_angeles': 7624, 'genoa': 3696, 'rotterdam': 3337}}


def parse(text):
    date = re.search(r'assessment for \w+, (\d{1,2} \w{3} \d{4})', text)
    comp = re.search(r'World Container Index \(WCI\)[^$]{0,160}?\b(?:to|at) \$([\d,]+)', text)
    if not date or not comp:
        raise ValueError('assessment date or composite missing')
    day = dt.datetime.strptime(date.group(1), '%d %b %Y').date().isoformat()
    row, quotes = {'composite': int(comp.group(1).replace(',', ''))}, {'composite': comp.group(0)}
    # paired sentence first: "Shanghai to Rotterdam and (Shanghai to) Genoa ... $A and $B per 40ft"
    city = r'(Rotterdam|Genoa|Los Angeles|New York)'
    pair = re.compile(r'Shanghai to ' + city + r' and (?:Shanghai to )?' + city +
                      r'[^$]{0,80}?\$([\d,]+) and \$([\d,]+) per 40ft(?: container)?(?:,? respectively)?')
    names = {v.split(' to ')[1]: k for k, v in LANES.items()}
    for m in pair.finditer(text):
        for c, v in ((m.group(1), m.group(3)), (m.group(2), m.group(4))):
            key = names[c]
            if key not in row:
                row[key], quotes[key] = int(v.replace(',', '')), m.group(0)
    for key, name in LANES.items():
        if key in row:
            continue
        m = re.search(re.escape(name) + r'(?! and )[^$]{0,60}?\$([\d,]+) per 40ft', text)
        if m:
            row[key], quotes[key] = int(m.group(1).replace(',', '')), m.group(0)
    if not 500 <= row['composite'] <= 20000:
        raise ValueError(f'composite out of range: {row}')
    return day, row, quotes


def merge_week(old_row, old_quotes, row, quotes):
    """Merge a parsed week into the stored one without losing lanes.

    Values the page gave win; a lane the page did not give keeps its stored value and quote (e.g. the hand-checked
    17/12 Rotterdam/Genoa). Lanes still absent are listed in 'missing' instead of being filled from another week.
    """
    merged = {k: v for k, v in (old_row or {}).items() if k != 'missing'}
    merged.update(row)
    ev = dict(old_quotes or {})
    ev.update(quotes)
    missing = [k for k in LANES if k not in merged]
    if missing:
        merged['missing'] = missing
    return merged, ev


def main():
    old = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {}
    weeks = old.get('weeks') or {d: dict(v) for d, v in SEED.items()}
    raw = subprocess.run(['curl', '-sfL', '--compressed', '-m', '60', '-A', UA, URL], check=True, capture_output=True, text=True).stdout
    text = html.unescape(re.sub(r'\s+', ' ', re.sub(r'<script.*?</script>|<style.*?</style>|<[^>]+>', ' ', raw, flags=re.S)))
    day, row, quotes = parse(text)
    weeks[day], evidence = merge_week(weeks.get(day), (old.get('quotes') or {}).get(day), row, quotes)
    all_quotes = old.get('quotes', {})
    all_quotes[day] = evidence
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({'source': 'Drewry World Container Index', 'url': URL, 'unit': 'USD/FEU',
                               'checked': dt.date.today().isoformat(), 'weeks': dict(sorted(weeks.items())),
                               'quotes': dict(sorted(all_quotes.items()))}, ensure_ascii=False, indent=0) + '\n', encoding='utf-8', newline='\n')
    print(day, weeks[day])
    if weeks[day].get('missing'):
        print('WARNING: lanes not found on page:', weeks[day]['missing'])
        raise SystemExit(2)


if __name__ == '__main__':
    main()
