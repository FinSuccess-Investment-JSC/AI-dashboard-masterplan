import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from build_oil_jodi import parse


HEADER = 'REF_AREA,TIME_PERIOD,ENERGY_PRODUCT,FLOW_BREAKDOWN,UNIT_MEASURE,OBS_VALUE,ASSESSMENT_CODE\n'


class BuildOilJodiTests(unittest.TestCase):
    def test_keeps_assessment_and_skips_missing(self):
        raw = HEADER + '\n'.join([
            'SA,2026-07,CRUDEOIL,TOTEXPSB,KBD,4124.6,3',
            'AE,2026-07,CRUDEOIL,TOTEXPSB,KBD,-,3',        # không công bố: không gán 0
            'SA,2026-07,CRUDEOIL,TOTEXPSB,KBBL,99999,3',   # đơn vị khác: bỏ
            'ZZ,2026-07,CRUDEOIL,TOTEXPSB,KBD,10,1',       # nước ngoài danh sách: bỏ
            'CN,2026-07,CRUDEOIL,TOTIMPSB,KBD,11000,2',
        ])
        cells = {}
        parse(raw.encode(), 'primary', cells, 2026)
        self.assertEqual(cells[('crude_exp', 'CRUDEOIL', 'SA')], {'2026-07': (4124.6, '3')})
        self.assertNotIn(('crude_exp', 'CRUDEOIL', 'AE'), cells)
        self.assertEqual(cells[('crude_imp', 'CRUDEOIL', 'CN')]['2026-07'], (11000.0, '2'))

    def test_errors(self):
        item = 'SA,2026-07,CRUDEOIL,TOTEXPSB,KBD,4124,3\n'
        with self.assertRaises(ValueError):
            parse((HEADER + item + item).encode(), 'primary', {}, 2026)   # trùng ô
        with self.assertRaises(ValueError):
            parse((HEADER + item).encode(), 'primary', {}, 2025)          # lệch năm file
        with self.assertRaises(ValueError):
            parse((HEADER + 'SA,2026-07,CRUDEOIL,TOTEXPSB,KBD,4124,9\n').encode(), 'primary', {}, 2026)  # mã đánh giá lạ
        with self.assertRaises(ValueError):
            parse(b'A,B\n1,2\n', 'primary', {}, 2026)                     # cấu trúc đổi

    def test_gas_lng_separate_from_pipeline(self):
        raw = HEADER + 'JP,2026-08,NATGAS,IMPLNG,M3,7000,1\nJP,2026-08,NATGAS,IMPPIP,M3,0,1\n'
        cells = {}
        parse(raw.encode(), 'gas', cells)
        self.assertEqual(list(cells), [('lng_imp', 'NATGAS', 'JP')])


if __name__ == '__main__':
    unittest.main()
