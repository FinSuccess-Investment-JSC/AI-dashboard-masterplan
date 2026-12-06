"""NOAA FOSS US imports 2015-2020 (same groups/format as data/pangasius/world/noaa_us_imports.json, which starts 2021).
Usage: python -I scripts/fetch_noaa_whitefish_backfill.py  -> data/pangasius/world/noaa_us_imports_2015_2020.json
Customs-district rows are summed by (group, product name, month, origin country). Nothing interpolated."""
import datetime as dt, json, pathlib, time, urllib.parse, urllib.request
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'data' / 'pangasius' / 'world' / 'noaa_us_imports_2015_2020.json'
URL = 'https://apps-st.fisheries.noaa.gov/ods/foss/trade_data/'
GROUPS = {
    'pang': '%PANGASIUS%',
    'tilapia': 'TILAPIA (OREOCHROMIS SPP.) FILLET FROZEN',
    'pollock': 'GROUNDFISH POLLOCK ALASKA FILLET%FROZEN%',
    'cod': 'GROUNDFISH COD%FILLET%FROZEN%',
    'ictalurus': 'CATFISH (ICTALURUS) FILLET FROZEN',
}
def get(q, offset=0):
    url = URL + '?' + urllib.parse.urlencode({'q': json.dumps(q), 'limit': 10000, 'offset': offset})
    for a in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (research)'}), timeout=180) as r:
                return json.loads(r.read())
        except Exception:
            if a == 4: raise
            time.sleep(5 * (a + 1))
agg, queries = {}, []
for g, like in GROUPS.items():
    for y in range(2015, 2021):
        q = {'source': 'IMP', 'year': y, 'name': {'$like': like}}; off = n = 0
        while True:
            d = get(q, off)
            for it in d.get('items', []):
                k = (g, it['name'], f"{it['year']}-{it['month']}", it['cntry_name']); s = agg.setdefault(k, [0, 0])
                s[0] += it.get('kilos') or 0; s[1] += it.get('val') or 0
            n += d.get('count', 0)
            if not d.get('hasMore'): break
            off += d.get('limit', 10000)
        queries.append({'group': g, 'q': q, 'rows': n}); print(g, y, n, flush=True)
OUT.write_text(json.dumps({'source_name': 'NOAA Fisheries FOSS - US imports (source IMP)', 'url': URL,
    'fetched_at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'queries': queries,
    'columns': ['group', 'name', 'month', 'country', 'kilos', 'val_usd'],
    'records': [[g, nm, m, c, kg, v] for (g, nm, m, c), (kg, v) in sorted(agg.items())]}, ensure_ascii=False), encoding='utf-8', newline='\n')
print('wrote', OUT)
