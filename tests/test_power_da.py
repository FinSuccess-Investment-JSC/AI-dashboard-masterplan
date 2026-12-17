"""Khấu hao bằng 0 giả (CHP, SBA) phải được thay bằng mức tăng hao mòn lũy kế."""
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from build_power_financials import derive_da  # noqa: E402


class PowerDepreciation(unittest.TestCase):
    def test_rule(self):
        # 0 -> chênh lệch; None và số có sẵn giữ nguyên; hao mòn giảm hoặc thiếu số dư -> None
        self.assertEqual(derive_da([0, 0, 5, None, 0, 0], [10, 14, 20, 25, 22, None]), ([None, 4, 5, None, None, None], [0, 1, 4, 5]))

    def test_data(self):
        d = json.loads((ROOT / 'data/power-financials.json').read_text(encoding='utf-8'))
        for t, v in d['data'].items():
            self.assertNotIn(0, v['da'], t)
            self.assertNotIn(0, d['cf_annual'][t]['da'], t)


if __name__ == '__main__':
    unittest.main()
