"""Vận tải biển › Tổng quan › 0.4 Bản đồ đội tàu: data/shipping/fleet.json hợp lệ và data/ship-fleet.js đã build lại."""
import json
from pathlib import Path

import importlib.util

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('build_ship_fleet', ROOT / 'scripts' / 'build_ship_fleet.py')
B = importlib.util.module_from_spec(spec)
spec.loader.exec_module(B)


def load():
    return json.loads((ROOT / 'data' / 'shipping' / 'fleet.json').read_text(encoding='utf-8'))


def test_fleet_valid():
    assert B.check(load()) == []


def test_cells_have_sources_in_counts_or_vessels():
    d = load()
    have = {(c['ticker'], c['segment']) for c in d['counts']} | {(v['owner_ticker'], v['segment']) for v in d['vessels']}
    for c in d['cells']:
        assert (c['ticker'], c['segment']) in have, c


def test_js_in_sync():
    js = (ROOT / 'data' / 'ship-fleet.js').read_text(encoding='utf-8')
    d = json.loads(js[len('window.SHIP_FLEET = '):].rstrip().rstrip(';'))
    src = load()
    assert d['cells'] == src['cells'] and d['vessels'] == src['vessels']
