"""Kiểm dữ liệu Pharmaceutical Tender Monitor: kho dòng, mapping doanh nghiệp, tổng hợp (data/pharma-tender.js), schema fetcher."""
import gzip
import json
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import fetch_dav_tenders as F  # noqa: E402

JS = (ROOT / 'data/pharma-tender.js').read_text(encoding='utf-8')
T = json.loads(re.match(r'window\.PHARMA_TENDER = (.*);\s*$', JS, re.S).group(1))
MAP = json.loads((ROOT / 'data/pharma/tender/company_mapping.json').read_text(encoding='utf-8'))
COV = json.loads((ROOT / 'data/pharma/tender/coverage.json').read_text(encoding='utf-8'))


class TenderData(unittest.TestCase):
    def test_compact_drops_empty_and_normalizes(self):
        r = F.compact({'id': 5, 'tenThuoc': ' A   B ', 'ngayQDTrungThau': '2026-10-02T00:00:00+07:00', 'hosoId': None, 'isDeleted': True, 'thanhTien': 10.0})
        self.assertEqual(r, {'id': 5, 'ten': 'A B', 'd': '2026-10-02', 'tt': 10.0, 'del': 1})

    def test_mapping_patterns_compile_and_match(self):
        pats = {k: re.compile('|'.join(v['patterns'])) for k, v in MAP['entities'].items()}
        self.assertTrue(pats['DVN'].search('CÔNG TY CỔ PHẦN DƯỢC PHẨM CPC1 HÀ NỘI'))
        self.assertTrue(pats['DVN'].search('CÔNG TY CỔ PHẦN DƯỢC PHẨM TRUNG ƯƠNG CODUPHA'))
        self.assertTrue(pats['DP3'].search('CÔNG TY CỔ PHẦN DƯỢC PHẨM TRUNG ƯƠNG 3'))
        self.assertFalse(pats['DP3'].search('CÔNG TY CỔ PHẦN DƯỢC LIỆU TRUNG ƯƠNG 2'))
        self.assertFalse(pats['IMP'].search('CÔNG TY TNHH TIMEXPHARMA'))
        for k, v in MAP['entities'].items():
            self.assertTrue(v.get('ownership_source'), k)

    def test_totals_consistent(self):
        tot = sum(c[0] for m in T['total'].values() for c in m.values())
        by_m = sum(c['value_million_vnd'] for c in COV['by_month'])
        self.assertLessEqual(abs(tot - by_m), len(COV['by_month']) * len(T['groups']))  # làm tròn từng ô triệu đồng
        for mode in ('mfr', 'bid'):
            ent = sum(c[0] for e in T['entities'][mode].values() for m in e.values() for c in m.values())
            self.assertLessEqual(ent, tot + 5000)       # dòng thiếu tên nhà sản xuất/nhà thầu thì không vào doanh nghiệp

    def test_origin_within_total(self):
        for m, gs in T['total'].items():
            for g, c in gs.items():
                self.assertIn(g, T['groups'])
                self.assertTrue(0 <= c[2] <= c[0] + 1, (m, g, c))

    def test_no_future_and_partial_flag(self):
        self.assertLessEqual(T['decision_date_max'], COV['decision_date_max'])
        self.assertTrue(set(T['partial_months']) <= set(T['months']))

    def test_store_rows_unique_and_sorted_by_month(self):
        ids = set()
        for f in sorted((ROOT / 'data/raw/public/dav-tenders').glob('awards-*.jsonl.gz')):
            month = f.name[7:14]
            for line in gzip.decompress(f.read_bytes()).decode('utf-8').splitlines():
                r = json.loads(line)
                self.assertNotIn(r['id'], ids)
                ids.add(r['id'])
                self.assertEqual(r['d'][:7], month)
        self.assertEqual(len(ids), json.loads((ROOT / 'data/raw/public/dav-tenders/state.json').read_text(encoding='utf-8'))['rows'])

    def test_coverage_report_has_required_columns(self):
        for m in COV['by_month']:
            for k in ('decisions', 'bid_packages_qd_group', 'lines', 'buyers', 'value_million_vnd', 'latest_decision_date'):
                self.assertIn(k, m)


if __name__ == '__main__':
    unittest.main()
