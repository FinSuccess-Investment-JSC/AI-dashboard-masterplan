import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class MotoDataTest(unittest.TestCase):
    """Tab con Xe máy (O-to-xe-may): dữ liệu VAMM khớp mốc công bố, VinFast tách phạm vi, trang gắn đủ file, registry khớp thẻ."""

    @classmethod
    def setUpClass(cls):
        cls.d = json.loads((ROOT / 'data' / 'moto.json').read_text(encoding='utf-8'))

    def test_vamm_seed(self):
        y, q = self.d['vamm']['y'], self.d['vamm']['q']
        for k, v in {'2021': 2492372, '2022': 3003160, '2023': 2516212, '2024': 2653607, '2025': 2615057}.items():
            self.assertEqual(y[k], v, k)
        for k, v in {'2026-Q1': 729121, '2026-Q2': 638431, '2026-Q3': 686661}.items():
            self.assertEqual(q[k], v, k)

    def test_honda_months_match_calendar_year(self):
        h = self.d['honda']
        for y, v in h['year'].items():
            ms = [f'{y}-{i:02d}' for i in range(1, 13)]
            if all(p in h['m'] for p in ms):
                self.assertEqual(sum(h['m'][p] for p in ms), v, y)

    def test_no_zero_fill(self):
        for name in ('q', 'y'):
            self.assertTrue(all(v and v > 0 for v in self.d['vamm'][name].values()))
        self.assertTrue(all(v and v > 0 for v in self.d['honda']['m'].values()))

    def test_vinfast_scopes_separate(self):
        vf = self.d['vinfast']
        self.assertEqual(vf['vn'].get('2025'), 406453)
        self.assertNotIn('2025', vf['global_q'])
        self.assertTrue(all('-Q' in k for k in vf['global_q']))

    def test_page_and_registry(self):
        html = (ROOT / 'O-to-xe-may' / 'index.html').read_text(encoding='utf-8')
        self.assertIn('../data/moto.js', html)
        self.assertIn('app/moto-sales.js', html)
        reg = json.loads((ROOT / 'updates' / 'registry.json').read_text(encoding='utf-8'))
        job = next(i for i in reg['items'] if i['id'] == 'auto.moto')
        for b in job['where']['blocks']:
            self.assertIn(f'data-block-id="{b}"', html, b)


if __name__ == '__main__':
    unittest.main()
