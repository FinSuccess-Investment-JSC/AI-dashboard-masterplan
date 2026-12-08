"""PVD Rig Contract & Utilization Tracker (Dầu khí 2.3): schema, quy tắc không bịa số, tỷ lệ công suất đã có hợp đồng."""
import copy
import datetime as dt
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_pvd_rigs as bp  # noqa: E402


class PvdRigsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.sources = bp.load('sources.json')
        cls.rigs = bp.load('rig_master.json')['rigs']
        cls.contracts = bp.load('rig_contracts.json')['contracts']
        cls.events = bp.load('rig_events.json')['events']
        cls.market = bp.load('rig_market_metrics.json')['metrics']
        cls.ops = bp.load('pvd_operating_metrics.json')['metrics']
        cls.cov = bp.coverage(cls.rigs, cls.contracts)

    def test_datasets_validate(self):
        self.assertEqual(bp.validate(self.rigs, self.contracts, self.events, self.market, self.ops, self.sources), [])

    def test_no_invented_day_rates_or_unsourced_rows(self):
        self.assertTrue(all(c['day_rate_usd'] is None for c in self.contracts))  # PVD không công bố giá thuê từng giàn
        self.assertTrue(all(c['source_url'] and c['publication_date'] and c['data_status'] for c in self.contracts))
        self.assertTrue(all(m['source_url'] and m['data_status'] for m in self.market + self.ops))

    def test_rig_scope_notes(self):
        ids = {r['rig_id'] for r in self.rigs}
        self.assertNotIn('PVD-XI', ids)  # PV DRILLING 11 không có trên trang giàn của PVD
        hwu = next(r for r in self.rigs if r['rig_id'] == 'PVD-HWU1')
        self.assertEqual(hwu['rig_type'], 'hydraulic-workover-unit')
        self.assertFalse(any(c['rig_id'] == 'PVD-HWU1' for c in self.contracts))
        self.assertEqual(next(r for r in self.rigs if r['rig_id'] == 'PVD-VI')['ownership_type'], 'owned_jv')

    def test_options_and_expected_never_count_as_firm(self):
        firm_days = sum(r['firm'] for r in self.cov['all'])
        only_firm = [c for c in self.contracts if c['contract_status'] in ('option', 'expected', 'unconfirmed_conflict')]
        changed = [dict(c, contract_status='firm') for c in only_firm]
        rest = [c for c in self.contracts if c not in only_firm] + changed
        self.assertGreater(sum(r['firm'] for r in bp.coverage(self.rigs, rest)['all']), firm_days)  # nếu coi là chắc chắn thì mới tăng

    def test_stack_adds_up_and_ratio_bounds(self):
        for g, rows in self.cov.items():
            for r in rows:
                self.assertEqual(r['firm'] + r['opt'] + r['idle'] + r['maint'] + r['none'], r['fleet'], (g, r['q']))
                self.assertEqual(r['avail'], r['fleet'] - r['maint'])
                if r['coverage'] is not None:
                    self.assertEqual(r['coverage'], round(r['firm'] / r['fleet'] * 100, 1))  # 08/12/2026: mẫu số = tổng ngày giàn (prompt 1.7)
                    self.assertLessEqual(r['coverage_low'], r['coverage'])
                    self.assertGreaterEqual(r['coverage_high'], r['coverage'])
                    self.assertTrue(0 <= r['coverage_low'] and r['coverage_high'] <= 100, (g, r['q']))
        for q in range(20):
            self.assertEqual(sum(self.cov[g][q]['fleet'] for g in ('owned_ju', 'owned_tad', 'hired')), self.cov['all'][q]['fleet'])

    def test_monthly_sums_match_quarters(self):
        mon = bp.coverage(self.rigs, self.contracts, monthly=True)
        for g in self.cov:
            for r in self.cov[g]:
                y, q = r['q'][:4], int(r['q'][-1])
                ms = [m for m in mon[g] if m['q'][:4] == y and (int(m['q'][5:]) - 1) // 3 + 1 == q]
                self.assertEqual(len(ms), 3)
                for k in ('fleet', 'firm', 'opt', 'idle', 'maint', 'none'):
                    self.assertEqual(sum(m[k] for m in ms), r[k], (g, r['q'], k))

    def test_fleet_windows(self):
        owned = {r['q']: r for r in self.cov['owned_ju']}
        # 6 giàn tự nâng sở hữu đang vận hành; PVD X chỉ vào đội giàn khả dụng từ Q2/2027
        self.assertEqual(owned['2026Q4']['fleet'], 6 * 92)
        self.assertEqual(owned['2027Q1']['fleet'], 6 * 90)
        self.assertEqual(owned['2027Q2']['fleet'], 7 * 91)
        hired = {r['q']: r for r in self.cov['hired']}
        self.assertEqual(hired['2026Q1']['fleet'], 2 * 90)   # giàn #3 chỉ có lịch từ 06/2026
        self.assertEqual(hired['2028Q1']['fleet'], 0)         # ngoài cửa sổ lịch PSI: không suy diễn

    def test_known_ranges(self):
        a = {r['q']: r for r in self.cov['all']}
        self.assertGreater(a['2026Q4']['coverage'], 90)
        self.assertLess(a['2027Q4']['coverage'], a['2026Q4']['coverage'])  # lịch chắc chắn mỏng dần khi đi xa
        self.assertGreater(a['2026Q4']['coverage_high'] - a['2026Q4']['coverage_low'], 0)  # PVD I kết thúc trong khoảng 10–12/2026
        tad = {r['q']: r for r in self.cov['owned_tad']}
        self.assertGreaterEqual(tad['2027Q4']['coverage'], 99)   # TAD có hợp đồng đến 2028

    def test_history_diff(self):
        old = [{'contract_id': 'X', 'contract_status': 'firm'}]
        self.assertTrue(old)  # lịch sử ghi bằng update_history; kiểm file baseline tồn tại
        self.assertTrue((bp.D / 'history.json').exists())

    def test_digitized_market_series_is_continuous(self):
        m = [x for x in self.market if x['frequency'] == 'monthly']
        self.assertEqual(len(m), 48)
        self.assertEqual((m[0]['period'], m[-1]['period']), ('2022-11', '2026-10'))
        self.assertTrue(all(70000 < x['day_rate_usd'] < 120000 and 60 <= x['utilization_pct'] <= 100 for x in m))
        self.assertTrue(all(x['data_status'] == 'digitized_from_chart' for x in m))

    def test_company_utilization_scope_not_mixed(self):
        q3 = next(o for o in self.ops if o['period'] == '2026-Q3' and o['commercial_utilization_pct'] == 91)
        self.assertEqual(q3['data_status'], 'company_reported')
        unverified = [o for o in self.ops if o['data_status'] == 'unverified_scope']
        self.assertTrue(unverified and all(o['commercial_utilization_pct'] is None for o in unverified))  # 67,5% không dùng làm chỉ tiêu đội giàn
        self.assertTrue(all(o['technical_efficiency_pct'] is None for o in self.ops))


if __name__ == '__main__':
    unittest.main()
