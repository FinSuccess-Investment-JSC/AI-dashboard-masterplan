"""Kiểm cơ sở dữ liệu RE Company Explorer (data/realestate/explorer -> data/re-explorer.js).

  python tests/test_re_explorer.py          (hoặc pytest tests/test_re_explorer.py)
"""
import json, math, shutil, subprocess, sys, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_re_explorer as B  # noqa: E402


def fin(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)


def load_js():
    s = (ROOT / 'data/re-explorer.js').read_text(encoding='utf-8')
    return json.loads(s[s.index('=') + 1:].rstrip().rstrip(';'))


def run_build(d, rows_by_table, mutate=None):
    """Dựng trên thư mục tạm: copy dữ liệu thật, ghi đè/ghép bảng, trả (mã thoát, qa issues, file js có được ghi)."""
    tmp = Path(tempfile.mkdtemp())
    try:
        dd = tmp / 'explorer'
        shutil.copytree(B.DIR, dd, ignore=shutil.ignore_patterns('staging', '*.md'))
        for t, rows in rows_by_table.items():
            B.save(t, B.load(t, dd) + rows, dd)
        out, qa = tmp / 'out.js', tmp / 'qa.json'
        rc = B.build(d=dd, out=out, qa_out=qa)
        return rc, json.loads(qa.read_text(encoding='utf-8'))['issues'], out.exists()
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


class RealData(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        r = subprocess.run([sys.executable, str(ROOT / 'scripts/build_re_explorer.py')], capture_output=True, text=True, encoding='utf-8')
        assert r.returncode == 0, 'build lỗi:\n' + r.stdout + r.stderr
        cls.X = load_js()
        cls.T = cls.X['tables']

    def test_all_tables_present(self):
        self.assertEqual(set(self.T), set(B.TABLES))
        for t in B.TABLES:
            self.assertIsInstance(self.T[t], list)

    def test_no_errors(self):
        self.assertEqual(self.X['qa']['errors'], 0)
        self.assertEqual(set(self.X), {'schema', 'built', 'tables', 'qa', 'meta'})

    def test_project_ids_unique_and_count(self):
        ids = [p['project_id'] for p in self.T['projects']]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual(len(ids), 110)
        tops = {p['top_id'] for p in self.T['projects'] if not p['is_subproject']}
        self.assertEqual(self.X['meta']['project_count_top'], len(tops))
        self.assertEqual(len(tops), 97)  # 110 hồ sơ - 13 phân khu
        byid = {p['project_id']: p for p in self.T['projects']}
        for p in self.T['projects']:
            self.assertIn(p['top_id'], byid)
            self.assertEqual(p['is_subproject'], p['top_id'] != p['project_id'])
            self.assertFalse(byid[p['top_id']]['is_subproject'])

    def test_coordinates(self):
        for p in self.T['projects']:
            if p['coord_status'] == 'verified':
                self.assertTrue(fin(p['lat']) and fin(p['lon']) and p['coord_source'], p['project_id'])
            if p.get('location_precision') == 'province_only':
                self.assertEqual(p['coord_status'], 'unverified', p['project_id'])
                self.assertIsNone(p['lat'])
                self.assertIsNone(p['lon'])

    def test_null_not_zero(self):
        for p in self.T['projects']:
            for k in ('land_ha', 'units_total', 'nsa_m2', 'gfa_m2'):
                self.assertNotEqual(p.get(k), 0, (p['project_id'], k))

    def test_ownership_refs_and_pct(self):
        ids = {p['project_id'] for p in self.T['projects']}
        self.assertTrue(self.T['project_ownership'])
        for o in self.T['project_ownership']:
            self.assertIn(o['project_id'], ids)
            self.assertTrue(o['relation'] is None or o['relation'] in B.RELATIONS)
            if o.get('interest_pct') is not None:
                self.assertTrue(0 < o['interest_pct'] <= 100)

    def test_every_project_has_owner_and_21_tickers(self):
        owned = {o['project_id'] for o in self.T['project_ownership']}
        self.assertEqual(owned, {p['project_id'] for p in self.T['projects']})
        self.assertEqual(set(B.CORE21), {p['ticker'] for p in self.T['projects']})
        self.assertTrue(set(B.UNIVERSE) <= {c['ticker'] for c in self.T['companies']})

    def test_sources(self):
        src = {s['source_id'] for s in self.T['data_sources']}
        self.assertEqual(len(src), len(self.T['data_sources']))
        for s in self.T['data_sources']:
            self.assertTrue(str(s.get('url') or '').startswith('http'), s['source_id'])
            self.assertNotIn('widata', s['url'].lower(), s['source_id'])
        for t in ('project_ownership', 'project_inventory_snapshots', 'project_legal_milestones', 'project_sales_metrics',
                  'company_segment_financials', 'company_debt_schedule'):
            for r in self.T[t]:
                if r.get('source_id'):
                    self.assertIn(r['source_id'], src, (t, r['source_id']))

    def test_periods_and_actuals(self):
        for t in B.TABLES:
            for r in self.T[t]:
                p = r.get('period')
                if p:
                    self.assertTrue(B.pkey(p), (t, p))
                    if r.get('data_type') in (None, 'actual', 'calculated') and not (t == 'company_market_metrics' and r.get('as_of') is None):  # cổ tức đã công bố
                        self.assertLessEqual(B.pkey(p), B.pkey(B.PERIOD_MAX_ACTUAL), (t, p))
        for r in self.T['project_sales_metrics']:
            if r.get('data_type') == 'forecast':
                self.assertNotIn('-Q', str(r['period']))

    def test_absorption_definition(self):
        for r in self.T['project_inventory_snapshots']:
            if fin(r.get('units_sold')) and fin(r.get('units_launched')):
                self.assertLessEqual(r['units_sold'], r['units_launched'] * 1.0001)
        for r in self.T['project_sales_metrics']:
            if r['metric'] == 'absorption' and fin(r.get('value')):
                self.assertTrue(0 <= r['value'] <= 1.0001)


class QaRules(unittest.TestCase):
    """Dữ liệu xấu phải bị bắt và chặn ghi file build."""

    def codes(self, tables):
        rc, issues, wrote = run_build(None, tables)
        return rc, {i['code'] for i in issues if i['level'] == 'error'}, wrote

    def test_clean_baseline(self):
        rc, errs, wrote = self.codes({})
        self.assertEqual((rc, errs, wrote), (0, set(), True))

    def test_duplicate_project(self):
        p = dict(B.load('projects')[0])
        rc, errs, wrote = self.codes({'projects': [p]})
        self.assertIn('E_DUP_PID', errs)
        self.assertEqual(rc, 1)
        self.assertFalse(wrote)  # có error thì không ghi file build

    def test_zero_instead_of_null(self):
        pid = B.load('projects')[0]['project_id']
        bad = {**B.load('projects')[0], 'project_id': 'zz-test', 'top_id': 'zz-test', 'parent_id': None, 'is_subproject': False, 'units_total': 0}
        self.assertIn('E_ZERO', self.codes({'projects': [bad]})[1])
        self.assertTrue(pid)

    def test_province_only_with_coordinates_or_verified(self):
        base = {**B.load('projects')[0], 'project_id': 'zz-test', 'top_id': 'zz-test', 'parent_id': None, 'is_subproject': False,
                'location_precision': 'province_only', 'coord_status': 'unverified', 'coord_source': None, 'lat': None, 'lon': None}
        self.assertIn('E_COORD_PROV', self.codes({'projects': [{**base, 'lat': 10.8, 'lon': 106.7}]})[1])
        self.assertIn('E_COORD', self.codes({'projects': [{**base, 'coord_status': 'verified'}]})[1])

    def test_absorption_and_future_period_and_published(self):
        pid = B.load('projects')[0]['project_id']
        sid = B.load('data_sources')[0]['source_id']
        snap = {'project_id': pid, 'period': '2026-Q2', 'units_launched': 100, 'units_sold': 150, 'data_type': 'actual', 'definition': 'x', 'source_id': sid}
        self.assertIn('E_ABSORB', self.codes({'project_inventory_snapshots': [snap]})[1])
        self.assertIn('E_PERIOD_FUTURE', self.codes({'project_inventory_snapshots': [{**snap, 'units_sold': 50, 'period': '2026-Q4'}]})[1])
        self.assertIn('E_PUBLISHED', self.codes({'project_inventory_snapshots': [{**snap, 'units_sold': 50, 'published': '2026-06-01'}]})[1])
        self.assertIn('E_PERIOD_FMT', self.codes({'project_inventory_snapshots': [{**snap, 'units_sold': 50, 'period': 'Q2/2026'}]})[1])

    def test_sources_url(self):
        errs = self.codes({'data_sources': [{'source_id': 'zz-empty', 'title': 't', 'url': ''},
                                            {'source_id': 'zz-wi', 'title': 't', 'url': 'https://mcp.widata.vn/nguon/abc'}]})[1]
        self.assertTrue({'E_URL', 'E_URL_WIDATA'} <= errs)

    def test_missing_source_and_unknown_project(self):
        pid = B.load('projects')[0]['project_id']
        errs = self.codes({'project_sales_metrics': [{'ticker': 'VHM', 'project_id': pid, 'period': '2026-Q3', 'basis': 'Q', 'metric': 'presales_bn',
                                                      'value': 1.0, 'data_type': 'actual', 'source_id': 'khong-ton-tai'},
                                                     {'ticker': 'VHM', 'project_id': 'khong-co', 'period': '2026-Q3', 'basis': 'Q', 'metric': 'presales_bn',
                                                      'value': 1.0, 'data_type': 'actual', 'source_id': None}]})[1]
        self.assertTrue({'E_SRC_REF', 'E_SALES_REF', 'E_SRC'} <= errs)

    def test_forecast_on_quarter(self):
        sid = B.load('data_sources')[0]['source_id']
        r = {'ticker': 'VHM', 'project_id': None, 'period': '2027-Q1', 'basis': 'Q', 'metric': 'presales_bn', 'value': 5.0, 'data_type': 'forecast', 'source_id': sid}
        self.assertIn('E_FORECAST_Q', self.codes({'project_sales_metrics': [r]})[1])

    def test_missing_tables_tolerated(self):
        tmp = Path(tempfile.mkdtemp())
        try:
            dd = tmp / 'e'
            dd.mkdir()
            for t in ('companies', 'projects', 'project_ownership', 'data_sources'):
                shutil.copy(B.DIR / f'{t}.json', dd / f'{t}.json')
            rc = B.build(d=dd, out=tmp / 'o.js', qa_out=tmp / 'q.json')
            self.assertEqual(rc, 0)
            X = json.loads((tmp / 'o.js').read_text(encoding='utf-8').split('=', 1)[1].rstrip().rstrip(';'))
            self.assertEqual(X['tables']['company_financials'], [])
            self.assertIn('company_financials', X['meta']['empty_tables'])
        finally:
            shutil.rmtree(tmp, ignore_errors=True)

    def test_period_normalization(self):
        self.assertEqual(B.norm_rows([{'period': '2026Q3'}])[0]['period'], '2026-Q3')
        self.assertEqual(B.period_end('2026-Q3'), '2026-09-30')
        self.assertEqual(B.period_end('2025'), '2025-12-31')


class GdvAndCustomMetrics(unittest.TestCase):
    """gdv_bn (projects) và bảng company_custom_metrics."""

    def codes(self, tables):
        rc, issues, wrote = run_build(None, tables)
        return rc, {i['code'] for i in issues if i['level'] == 'error'}, wrote

    def base_project(self, **kw):
        return {**B.load('projects')[0], 'project_id': 'zz-gdv', 'top_id': 'zz-gdv', 'parent_id': None, 'is_subproject': False, **kw}

    def cm(self, **kw):
        sid = B.load('data_sources')[0]['source_id']
        return {'ticker': 'VHM', 'period': '2026-Q3', 'basis': 'Q', 'metric_key': 'zz_test', 'label': 'Thử', 'value': 1.5, 'unit': 'tỷ đồng',
                'data_type': 'actual', 'source_id': sid, 'definition': 'x', **kw}

    def test_gdv_must_be_estimate_with_source(self):
        sid = B.load('data_sources')[0]['source_id']
        ok = self.base_project(gdv_bn=1200.0, gdv_data_type='estimate', gdv_source_id=sid)
        self.assertEqual(self.codes({'projects': [ok]})[:1] + (self.codes({'projects': [ok]})[1],), (0, set()))
        self.assertIn('E_GDV_TYPE', self.codes({'projects': [{**ok, 'gdv_data_type': 'actual'}]})[1])
        self.assertIn('E_GDV_TYPE', self.codes({'projects': [{**ok, 'gdv_data_type': None}]})[1])
        self.assertIn('E_SRC', self.codes({'projects': [{**ok, 'gdv_source_id': None}]})[1])
        self.assertIn('E_SRC_REF', self.codes({'projects': [{**ok, 'gdv_source_id': 'khong-co'}]})[1])
        self.assertIn('E_ZERO', self.codes({'projects': [{**ok, 'gdv_bn': 0}]})[1])

    def test_gdv_null_is_fine_and_column_present(self):
        X = load_js()
        for p in X['tables']['projects']:
            self.assertIn('gdv_bn', p)
            if p['gdv_bn'] is not None:
                self.assertIn(p['gdv_data_type'], ('estimate', 'forecast'), p['project_id'])
                self.assertTrue(p['gdv_source_id'], p['project_id'])

    def test_gdv_not_in_actual_sums(self):
        # GDV nằm ở cột riêng, không lẫn vào số thực tế của snapshot/sales
        for t in ('project_inventory_snapshots', 'project_sales_metrics'):
            for r in load_js()['tables'][t]:
                self.assertNotIn('gdv_bn', r)

    def test_custom_metrics_qa(self):
        self.assertEqual(self.codes({'company_custom_metrics': [self.cm()]})[:2], (0, set()))
        self.assertIn('E_ZERO', self.codes({'company_custom_metrics': [self.cm(value=0)]})[1])
        self.assertIn('E_SRC_REF', self.codes({'company_custom_metrics': [self.cm(source_id='khong-co')]})[1])
        self.assertIn('E_DTYPE', self.codes({'company_custom_metrics': [self.cm(data_type='guess')]})[1])
        self.assertIn('E_CM_FIELD', self.codes({'company_custom_metrics': [self.cm(unit=None)]})[1])
        self.assertIn('E_PERIOD_FUTURE', self.codes({'company_custom_metrics': [self.cm(period='2026-Q4')]})[1])
        # null được phép (không ghi 0)
        self.assertEqual(self.codes({'company_custom_metrics': [self.cm(value=None)]})[:2], (0, set()))

    def test_custom_metrics_real_data(self):
        rows = load_js()['tables']['company_custom_metrics']
        self.assertTrue(rows)
        srcs = {s['source_id'] for s in load_js()['tables']['data_sources']}
        keys = set()
        for r in rows:
            self.assertIn(r['source_id'], srcs)
            self.assertIn(r['data_type'], B.DTYPES)
            self.assertTrue(r['metric_key'] and r['label'] and r['unit'])
            self.assertNotEqual(r['value'], 0)
            k = (r['ticker'], r['period'], r['basis'], r['metric_key'], r['label'])
            self.assertNotIn(k, keys)
            keys.add(k)

    def test_custom_metrics_match_source_tables(self):
        T = load_js()['tables']
        seg = {(r['ticker'], r['period'], r['basis'], r['segment']): r['revenue_bn'] for r in T['company_segment_financials']}
        for r in T['company_custom_metrics']:
            if r['metric_key'] in ('brokerage_revenue', 'energy_segment', 'building_materials', 'bulk_sale', 'leasing_revenue'):
                self.assertIn(r['value'], [v for (t, p, b, sg), v in seg.items() if (t, p, b) == (r['ticker'], r['period'], r['basis'])])

    def test_missing_custom_metrics_table_tolerated(self):
        tmp = Path(tempfile.mkdtemp())
        try:
            dd = tmp / 'e'
            dd.mkdir()
            for t in ('companies', 'projects', 'project_ownership', 'data_sources'):
                shutil.copy(B.DIR / f'{t}.json', dd / f'{t}.json')
            self.assertEqual(B.build(d=dd, out=tmp / 'o.js', qa_out=tmp / 'q.json'), 0)
            X = json.loads((tmp / 'o.js').read_text(encoding='utf-8').split('=', 1)[1].rstrip().rstrip(';'))
            self.assertEqual(X['tables']['company_custom_metrics'], [])
            B.derive_custom_metrics(dd)  # nguồn rỗng thì ra bảng rỗng, không lỗi
            self.assertEqual(B.load('company_custom_metrics', dd), [])
        finally:
            shutil.rmtree(tmp, ignore_errors=True)


if __name__ == '__main__':
    unittest.main(verbosity=2)
