"""Kiểm tra dữ liệu BOT (tab 04 Đầu tư & khai thác BOT, trang Xây dựng): lược đồ, đơn vị, không số giả, không cộng trùng."""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data' / 'bot' / 'bot-data.json'
STATUS = {'preparing', 'under_construction', 'completed_not_tolling', 'tolling', 'toll_suspended', 'being_transferred', 'transferred', 'concession_ended'}
BBOX = (8.0, 102.0, 23.6, 110.0)


class BotDataTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if not DATA.exists():
            raise unittest.SkipTest('chưa có data/bot/bot-data.json')
        cls.d = json.loads(DATA.read_text(encoding='utf-8'))
        cls.pids = {p['id'] for p in cls.d['projects']}

    def test_js_matches_json(self):
        js = (ROOT / 'data' / 'bot-data.js').read_text(encoding='utf-8')
        m = re.search(r'window\.BOT_DATA = (.*);\s*$', js, re.S)
        self.assertIsNotNone(m)
        self.assertEqual(json.loads(m.group(1)), self.d)

    def test_projects_unique_and_valid(self):
        ids = [p['id'] for p in self.d['projects']]
        self.assertEqual(len(ids), len(set(ids)), 'project_id trùng')
        for p in self.d['projects']:
            self.assertRegex(p['id'], r'^[a-z0-9]+(-[a-z0-9]+)*$')
            self.assertTrue(p.get('name'))
            if p.get('status') is not None:
                self.assertIn(p['status'], STATUS, p['id'])
            if p.get('inv') is not None:
                self.assertGreater(p['inv'], 0, p['id'])
            if p.get('km') is not None:
                self.assertGreater(p['km'], 0, p['id'])
            if p.get('lat') is not None:
                self.assertTrue(BBOX[0] <= p['lat'] <= BBOX[2] and BBOX[1] <= p['lng'] <= BBOX[3], p['id'])
                self.assertIn(p.get('acc'), ('exact', 'approx_km'), p['id'])

    def test_ownership(self):
        for p in self.d['projects']:
            seen = set()
            for o in p['owners']:
                self.assertNotIn(o['t'], seen, f"{p['id']}: {o['t']} trùng")
                seen.add(o['t'])
                for k in ('direct', 'indirect', 'econ'):
                    if o.get(k) is not None:
                        self.assertTrue(0 <= o[k] <= 100, f"{p['id']}/{o['t']} {k}")
                if o.get('cap') is not None:
                    self.assertGreater(o['cap'], 0)

    def test_ops(self):
        keys = set()
        for r in self.d['ops']:
            self.assertIn(r['p'], self.pids)
            self.assertIn(r['type'], ('month', 'quarter', 'year', 'ytd'))
            self.assertIn(r['scope'], ('project', 'station'), 'không trộn số hợp nhất vào doanh thu dự án')
            k = (r['p'], r['s'], r['per'], r['type'], r['scope'])
            self.assertNotIn(k, keys, f'trùng {k}')
            keys.add(k)
            for f in ('traffic', 'rev', 'plan'):
                if r.get(f) is not None:
                    self.assertGreaterEqual(r[f], 0, f'{k} {f}')
            if r.get('rev') is not None:
                self.assertLess(r['rev'], 20000, f'{k}: doanh thu > 20.000 tỷ đồng, nghi sai đơn vị')

    def test_fin_components_not_exceeding_total(self):
        for f in self.d['fin']:
            self.assertIn(f['p'], self.pids)
            if f.get('total'):
                s = sum(f[k] for k in ('state', 'equity', 'debtOther', 'unclass') if f.get(k) is not None)
                self.assertLessEqual(s, f['total'] * 1.02, f"{f['p']} {f['date']}: cấu phần vượt tổng mức đầu tư")

    def test_geo(self):
        for g in self.d['geo']:
            self.assertIn(g['p'], self.pids)
            self.assertIn(g['acc'], ('exact', 'approx_km'))
            pts = [g['geom']['coordinates']] if g['geom']['type'] == 'Point' else (g['geom']['coordinates'] if g['geom']['type'] == 'LineString' else [q for line in g['geom']['coordinates'] for q in line])
            for lng, lat in pts:
                self.assertTrue(BBOX[0] <= lat <= BBOX[2] and BBOX[1] <= lng <= BBOX[3], g['name'])

    def test_gantt_dates(self):
        for g in self.d.get('gantt', []):
            self.assertIn(g['p'], self.pids)
            ys = [int(str(v)[:4]) for k in ('build', 'op') for v in (g.get(k) or {}).values() if isinstance(v, str)]
            self.assertTrue(ys and all(2000 <= y <= 2100 for y in ys), g['p'])
            if g['op'].get('start') and g['op'].get('end'):
                self.assertLess(int(g['op']['start'][:4]), int(g['op']['end'][:4]), g['p'])

    def test_sources_referenced_exist(self):
        for p in self.d['projects']:
            for k, m in p['m'].items():
                if m.get('src'):
                    self.assertIn(m['src'], self.d['sources'])

    def test_cap_layer(self):
        cap = self.d['cap']
        self.assertEqual(len(cap), 34)
        by = {c['id']: c for c in cap}
        self.assertEqual(len(by), 34)
        self.assertEqual(by['V34']['kind'], 'issuer_estimate')
        self.assertEqual(by['V01']['stack'], ['state', 'investor'])
        self.assertIsNone(by['V01']['equity'])
        valid = {'state', 'equity', 'debt', 'bcc', 'other', 'debtOther', 'investor'}
        raw = {r['record_id']: r for r in json.loads((ROOT / 'data' / 'bot' / 'sources' / 'capital.json').read_text(encoding='utf-8'))['records']}
        for c in cap:
            self.assertIn(c['p'], self.pids, c['id'])
            self.assertTrue(set(c['stack']) <= valid, c['id'])
            for s in c['src']:
                self.assertIn(s, self.d['sources'], c['id'])
            r = raw[c['id']]
            for k, key in (('total', 'total_funding_bn'), ('state', 'state_capital_bn'), ('equity', 'equity_funding_bn'), ('investor', 'investor_funding_total_bn'), ('limit', 'committed_credit_limit_bn'), ('est', 'estimated_outstanding_bcc_bn')):
                self.assertEqual(c[k], r.get(key), f'{c["id"]}.{k}')  # null giữ null, không 0
        self.assertTrue(self.d['capGaps'] and self.d['charterNote'] and self.d['capex'].get('p') and len(self.d['updates']) == 3)

    def test_cap_project_updates(self):
        pr = {p['id']: p for p in self.d['projects']}
        self.assertEqual(pr['bot-quoc-lo-13']['status'], 'under_construction')
        self.assertEqual(pr['bot-quoc-lo-13']['km'], 5.9)
        self.assertEqual(pr['cau-co-chien']['inv'], 1207.968)
        self.assertTrue(pr['cau-co-chien'].get('invNote'))
        self.assertEqual(pr['mo-rong-hcm-trung-luong-my-thuan']['invVersions'][0]['total'], 36172.41)
        g = next(x for x in self.d['gantt'] if x['p'] == 'bot-quoc-lo-13')
        self.assertEqual(g['build']['start'], '2026-08-29')
        self.assertTrue(g['build']['start_actual'])
        self.assertEqual(self.d['updated'], '2026-12-15')


if __name__ == '__main__':
    unittest.main()
