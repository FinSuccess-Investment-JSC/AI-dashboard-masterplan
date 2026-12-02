"""Chính sách ngành KCN (03/12/2026): bản build khớp nguồn, nhóm/module đúng khuôn Điện, trang gắn đủ file, registry khớp module."""
import json, os, re, subprocess, sys, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def load():
    t = (ROOT / 'data/kcn-policy.js').read_text(encoding='utf-8')
    return json.loads(t[t.index('{'):t.rindex('}') + 1])


class KcnPolicy(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.src = json.loads((ROOT / 'data/kcn/policy.json').read_text(encoding='utf-8'))
        cls.P = load()

    def test_build_matches(self):
        before = (ROOT / 'data/kcn-policy.js').read_bytes()
        subprocess.run([sys.executable, str(ROOT / 'scripts/build_kcn_policy.py')], check=True, capture_output=True, env={**os.environ, 'PYTHONUTF8': '1'})
        self.assertEqual(before, (ROOT / 'data/kcn-policy.js').read_bytes())
        self.assertNotRegex(before.decode('utf-8'), r'\{[a-z_]+\}')

    def test_groups_modules(self):
        g = self.P['groups']
        self.assertTrue(2 <= len(g) <= 4)
        ids = [m['id'] for m in self.P['modules']]
        self.assertTrue(5 <= len(ids) <= 10)
        self.assertEqual(sorted(i for x in g for i in x['modules']), sorted(ids))
        for m in self.P['modules']:
            self.assertTrue(m['title'].endswith('?'))
            self.assertRegex(m['insight'], r'\d')
            self.assertTrue(m['viz'] and m['impacts'] and m['tickers'])

    def test_us_tariff_and_land_dates(self):
        t = next(m for m in self.P['modules'] if m['id'] == '2.1')['viz'][0]
        vn = next(c for c in t['countries'] if c['c'] == 'Việt Nam')
        self.assertEqual((vn['now'], vn['max'], vn['deal']), (12.5, 35, 20))
        tl = next(m for m in self.P['modules'] if m['id'] == '3.2')['viz'][0]
        d = {e['date'] for e in tl['events']}
        self.assertTrue({'2027-07-01', '2028-01-01', '2026-11-21'} <= d)
        self.assertEqual(tl['transition']['to'], '2027-12-31')

    def test_project_status_follow_source(self):
        ps = {p['key'] for p in json.loads((ROOT / 'data/kcn/project-status.json').read_text(encoding='utf-8'))['projects']}
        ap = next(m for m in self.P['modules'] if m['id'] == '1.1')['viz'][0]['rows']
        self.assertTrue(ap and all(r['key'] in ps for r in ap))
        for r in ap:
            if r['kind'] == 'start':
                self.assertTrue(r['end'] and r['months'] > 0)

    def test_page_and_registry(self):
        page = (ROOT / 'Bat-dong-san-KCN/index.html').read_text(encoding='utf-8')
        for name in ('app/kcn-policy.js', 'app/kcn-policy.css', '../data/kcn-policy.js'):
            self.assertIn(name, page)
        reg = json.loads((ROOT / 'updates/registry.json').read_text(encoding='utf-8'))
        item = next(i for i in reg['items'] if 'kcn-cs-01' in i.get('where', {}).get('blocks', []))
        self.assertEqual({m['block'] for m in self.P['modules']}, set(item['where']['blocks']))


if __name__ == '__main__':
    unittest.main()
