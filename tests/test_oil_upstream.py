"""Dầu khí › Thượng nguồn VN (08/12/2026): dữ liệu xuất khẩu dầu thô (1.10) và timeline dự án (1.1)."""
import json
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_oil_crude_export as ce  # noqa: E402
import build_oil_projects as bpj  # noqa: E402


class CrudeExportTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.out, cls.warn = ce.build()

    def test_continuous_and_customs_preferred(self):
        rows = self.out['monthly']
        self.assertEqual(rows[0][0], '2010-01')
        self.assertTrue(all(r[1] is not None for r in rows))  # WiData phủ đủ 2010 → nay
        cv, cq = ce.load_customs()
        for r in rows:
            if r[0] in cv and cq.get(r[0]):
                self.assertEqual(r[4], 'cus'); self.assertEqual(r[2], round(cq[r[0]]))
            else:
                self.assertEqual(r[4], 'wi'); self.assertIn('qty_derived', r[5])  # lượng suy ra luôn có cờ

    def test_price_identity(self):
        for r in self.out['monthly']:
            self.assertAlmostEqual(r[3], r[1] * 1e6 / r[2], delta=max(1.0, r[3] * 0.002))
            self.assertTrue(100 < r[3] < 1500, r)


class ProjectsTests(unittest.TestCase):
    def test_dates_keep_source_precision(self):
        d = json.loads(bpj.SRC.read_text(encoding='utf-8'))
        for p in d['projects']:
            for m in p['milestones']:
                for k in ('date', 'from', 'to'):
                    if k in m:
                        self.assertRegex(m[k], bpj.DATE)
                # kế hoạch không được ghi ngày cụ thể khi nguồn chỉ có quý/năm
                if m['state'] in ('plan', 'indicative') and 'date' in m:
                    self.assertIsNone(re.match(r'^\d{4}-\d{2}-\d{2}$', m['date']), (p['id'], m['label']))
                self.assertIn(m['src'], d['sources'])


if __name__ == '__main__':
    unittest.main()
