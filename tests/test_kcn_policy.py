"""Chính sách ngành KCN: kiểm data/kcn-policy.js theo các tình huống nghiệm thu (02/12/2026)."""
import json, subprocess, sys, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def load():
    t = (ROOT / 'data/kcn-policy.js').read_text(encoding='utf-8')
    return json.loads(t[t.index('{'):t.rindex('}') + 1])


class KcnPolicy(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.P = load()
        cls.D = {d['id']: d for d in cls.P['docs']}
        cls.T = {t['id']: t for t in cls.P['topics']}

    def test_build_check(self):
        r = subprocess.run([sys.executable, 'scripts/build_kcn_policy.py', '--check'], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def test_five_stages_two_to_three_topics(self):
        self.assertEqual([s['id'] for s in self.P['stages']], ['plan', 'land', 'infra', 'lease', 'tax'])
        for s in self.P['stages']:
            self.assertIn(sum(t['stage'] == s['id'] for t in self.P['topics']), (2, 3))

    def test_ca1_payment_article_202(self):
        t = self.T['l-tra-tien']
        self.assertEqual(t['view'], 'payment')
        self.assertIn(['ld2024', 'current', 'Điều 202'], t['docs'])

    def test_ca2_dates(self):
        ev = self.P['events']
        jul = [e for e in ev if e['date'] == '2027-07-01']
        self.assertEqual({e['docs'][0] for e in jul}, {'ld2026', 'kdbds2026'})
        self.assertTrue(all(e['kind'] == 'effective' and e['lane'] == 'apply' for e in jul))
        jan = [e for e in ev if e['date'] == '2028-01-01']
        self.assertEqual(len(jan), 1); self.assertEqual(jan[0]['kind'], 'effective_special'); self.assertIn('giá đất', jan[0]['label'])
        passed = [e for e in ev if e['date'] == '2026-11-21']
        self.assertTrue(all(e['lane'] == 'doc' and e['kind'] == 'passed' for e in passed))
        self.assertEqual(self.D['ld2026']['transition']['to'], '2027-12-31')

    def test_ca3_audience(self):
        inv_only = {t['id'] for t in self.P['topics'] if t['aud'] == ['investor']}
        self.assertTrue(inv_only)
        for t in self.P['topics']:
            for a in t['aud']:
                self.assertIn(a, t['records'])

    def test_ca4_mou_example_keeps_nulls(self):
        x = self.P['example_mou']
        self.assertEqual(x['ticker'], 'SZC')
        self.assertIsNone(x['ready_to_handover_ha'])
        last = x['rows'][-1]
        self.assertIsNone(last['contract_ha'])
        self.assertGreater(last['mou_contract_ha'], 0)

    def test_unverified_dates_stay_null(self):
        for k in ('nq254', 'nd49'):
            self.assertIsNone(self.D[k]['effective'])


if __name__ == '__main__':
    unittest.main()
