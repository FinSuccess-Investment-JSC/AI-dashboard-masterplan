"""wi_delta: plan lấy phần mới khi đã có kho; merge gộp theo ngày, ghi số Wi sửa, dựng bản đầy đủ cho builder."""
import json
import tempfile
import unittest
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import wi_delta  # noqa: E402

CALL = {'block': 'macro_x', 'tool': 'wi_data_macro', 'cadence': 'monthly',
        'input': {'action': 'get_values', 'indicator_id': '1,2', 'from_time': '2020-01-01', 'to_time': '2026-11-04', 'limit': 60},
        'match_keys': ['action', 'indicator_id', 'from_time'], 'pick': 'max_to_time'}


def resp(rows):
    return {'data': [{'indicator_id': i, 'time_type': 'monthly', 'values': [{'date': d, 'value': v} for d, v in vals]} for i, vals in rows.items()]}


class WiDeltaTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        root = Path(self.tmp.name)
        (root / 'data').mkdir()
        (root / 'data' / 'x-wi-contract.json').write_text(json.dumps({'calls': [CALL]}))
        self.old = (wi_delta.ROOT, wi_delta.INBOX, wi_delta.ARCHIVE)
        wi_delta.ROOT, wi_delta.INBOX, wi_delta.ARCHIVE = root, root / 'inbox', root / 'arc'
        wi_delta.INBOX.mkdir()

    def tearDown(self):
        wi_delta.ROOT, wi_delta.INBOX, wi_delta.ARCHIVE = self.old
        self.tmp.cleanup()

    def cap(self, name, inp, r):
        (wi_delta.INBOX / name).write_text(json.dumps({'tool': 'mcp__Widata_MCP__wi_data_macro', 'input': inp, 'captured_at': name[:8], 'response': r}))

    def test_full_then_delta(self):
        p = wi_delta.plan('x', None, '2026-12-14')
        self.assertEqual(p[0]['mode'], 'full')
        self.assertEqual(p[0]['input']['from_time'], '2020-01-01')
        self.cap('20261201-a.json', dict(CALL['input'], to_time='2026-12-01'),
                 resp({1: [('2026-10-01', 10), ('2026-09-01', 9), ('2020-01-01', 1)], 2: [('2026-09-01', 5)]}))
        wi_delta.merge('x')
        p = wi_delta.plan('x', None, '2026-12-14')
        self.assertEqual(p[0]['mode'], 'delta')
        self.assertEqual(p[0]['input']['from_time'], '2026-05-24')  # chuỗi cũ nhất (2026-09-01) lùi 100 ngày
        self.assertEqual(p[0]['input']['to_time'], '2026-12-14')
        self.cap('20261214-b.json', dict(p[0]['input']), resp({1: [('2026-11-01', 11), ('2026-10-01', 10.5)], 2: [('2026-10-01', 6)]}))
        wi_delta.merge('x')
        arc = json.loads((wi_delta.ARCHIVE / 'x' / 'macro_x.json').read_text())
        vals = {r['indicator_id']: [(v['date'], v['value']) for v in r['values']] for r in arc['response']['data']}
        self.assertEqual(vals[1], [('2026-11-01', 11), ('2026-10-01', 10.5), ('2026-09-01', 9), ('2020-01-01', 1)])
        self.assertEqual(vals[2], [('2026-10-01', 6), ('2026-09-01', 5)])
        self.assertEqual([(r['date'], r['old'], r['new']) for r in arc['revisions']], [('2026-10-01', 10, 10.5)])
        # bản đầy đủ cho builder: input đúng from_time của contract, to_time mới nhất
        full = [json.loads(f.read_text()) for f in wi_delta.INBOX.glob('*delta-x-macro_x.json')]
        self.assertTrue(any(f['input']['from_time'] == '2020-01-01' and f['input']['to_time'] == '2026-12-14' for f in full))
        self.assertEqual(sorted(f.name for f in (wi_delta.INBOX / 'used').glob('*.json')), ['20261201-a.json', '20261214-b.json'])


if __name__ == '__main__':
    unittest.main()
