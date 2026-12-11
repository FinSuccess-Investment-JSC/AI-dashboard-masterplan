"""Liên kết chỉ báo chu kỳ Dầu khí -> chart gốc: id phải có trong index.html hoặc JS dựng động; mapping khớp chỉ báo."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import importlib
oil = importlib.import_module("cycle_configs.oil")  # noqa: E402

SRC = (ROOT / 'Dau-khi/index.html').read_text(encoding='utf-8') + ''.join(p.read_text(encoding='utf-8') for p in (ROOT / 'Dau-khi/app').glob('*.js'))
CYC = json.loads((ROOT / 'data/cycle/oil.json').read_text(encoding='utf-8'))


def test_source_chart_ids_exist():
    n = 0
    for ind in oil.CONFIG['indicators']:
        sc = ind.get('source_chart')
        if sc:
            n += 1
            assert sc['el'] in SRC, (ind['id'], sc['el'])
            assert ind.get('transform_note')
    assert n == 6  # pgv_gas_price không có chart gốc


def test_mapping_matches_indicators():
    m = json.loads((ROOT / 'research-audit/mapping/oil.json').read_text(encoding='utf-8'))['oil']['indicators']
    ids = {i['id'] for i in CYC['indicators']}
    assert {x['cycle_indicator'] for x in m} == ids
    for x in m:
        assert x['source_chart_id'] or x['source_chart_missing_reason']
