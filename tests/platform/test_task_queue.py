import importlib.util
import json
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve()
spec = importlib.util.spec_from_file_location('task_queue', HERE.parents[2] / 'scripts' / 'platform' / 'task_queue.py')
tq = importlib.util.module_from_spec(spec)
spec.loader.exec_module(tq)


class TaskQueueTest(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        tq.QUEUE = self.tmp / 'q.json'
        tq.STATE = self.tmp / 's.json'
        tq.INVENTORY = self.tmp / 'inv.json'
        tq.INVENTORY.write_text(json.dumps({'pages': [
            {'route': 'home', 'folder': '.'}, {'route': 'power', 'folder': 'Dien'}, {'route': 'oil', 'folder': 'Dau-khi'}]}))

    def ids(self):
        return [t['task_id'] for t in json.loads(tq.QUEUE.read_text(encoding='utf-8'))['tasks']]

    def test_seed_generates_sector_tasks_from_inventory(self):
        tq.main(['seed'])
        self.assertIn('P1-dq-power', self.ids())
        self.assertIn('P1-dq-oil', self.ids())
        self.assertNotIn('P1-dq-home', self.ids())

    def test_reseed_keeps_progress_and_new_sector_appears(self):
        tq.main(['seed'])
        tq.main(['done', 'P0-inventory', '--note', 'ok'])
        inv = json.loads(tq.INVENTORY.read_text(encoding='utf-8'))
        inv['pages'].append({'route': 'steel', 'folder': 'Thep'})
        tq.INVENTORY.write_text(json.dumps(inv))
        tq.main(['seed'])
        q = {t['task_id']: t for t in json.loads(tq.QUEUE.read_text(encoding='utf-8'))['tasks']}
        self.assertEqual(q['P0-inventory']['status'], 'COMPLETED')
        self.assertIn('P1-dq-steel', q)

    def test_dependencies_gate_runnable(self):
        tq.main(['seed'])
        q = json.loads(tq.QUEUE.read_text(encoding='utf-8'))
        runnable = {t['task_id'] for t in tq.runnable(q)}
        self.assertNotIn('P1-dq-power', runnable)  # needs DQ engine + browser baseline
        self.assertIn('P0-inventory', runnable)

    def test_running_task_is_resumed_and_lock_released(self):
        tq.main(['seed'])
        tq.main(['start', 'P0-dq-engine'])
        self.assertEqual(json.loads(tq.STATE.read_text(encoding='utf-8'))['lock']['task_id'], 'P0-dq-engine')
        tq.main(['done', 'P0-dq-engine'])
        self.assertNotIn('lock', json.loads(tq.STATE.read_text(encoding='utf-8')))


if __name__ == '__main__':
    unittest.main()
