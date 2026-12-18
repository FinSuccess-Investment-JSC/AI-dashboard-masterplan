"""Guards of scripts/fetch_fia.py (Cục Đầu tư nước ngoài FDI reports): HTTP status, Content-Type PDF, UTF-8 decoding
and empty text are checked before any regex; industry rows are accepted only when their columns add up."""
import sys, unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import fetch_fia as F  # noqa: E402

# Layout as pypdf (layout mode) gives it for the 8-month 2026 report (columns spaced, one row per line).
GOOD = """
                 BÁO CÁO NHANH ĐẦU TƯ NƯỚC NGOÀI 08 THÁNG NĂM 2026
1     Vốn thực hiện                                     triệu USD          15.400         17.250     ↑12,0%
2     Hoạt động kinh doanh bất động sản        1.359      88.533,77      15,8%
                                          THU HÚT ĐẦU TƯ NƯỚC NGOÀI 08 THÁNG ĐẦU NĂM 2026
                                                    THEO NGÀNH
     1   Công nghiệp chế biến, chế tạo           663     12.147,36    476    8.030,21     370     898,28    21.075,85     ↑37,8%
     2   Hoạt động kinh doanh bất động sản        49      2.140,68     20    3.181,38      64     426,42     5.748,48      ↑5,9%
     4   Thông tin và truyền thông               151      3.032,14     48      111,77     114      59,97     3.203,88   ↑6789,7%
     7   Dịch vụ lưu trú và ăn uống               69        356,00     14       70,41     152      26,62       453,03      ↓5,4%
     8   Vận tải kho bãi                          85        147,15     19       91,77      69     209,59       448,50    ↑205,5%
    10   Xây dựng                                 57         63,00     16       81,16      54      44,77       188,93      ↓3,7%
    16   Giáo dục và đào tạo                      26         19,80      4  -    17,87      26      17,76        19,68     ↓82,8%
                         Tổng số               2.771     21.714,18    819   12.206,74   2.062   6.704,53    40.625,46     ↑55,4%
                                                 THEO ĐỐI TÁC ĐẦU TƯ
"""

# Same report as the Windows (mingw) pdftotext -layout prints it: names and numbers on different lines.
BROKEN = """
      BÁO CÁO NHANH ĐẦU TƯ NƯỚC NGOÀI 08 THÁNG NĂM 2026
1     Vốn thực hiện                                     triệu USD                      15.400
2     Vốn đăng ký*                                      triệu USD                   26.144,50  17.250     ↑12,0%
THEO NGÀNH
    7 Dịch vụ lưu trú và ăn uống                                                          chỉnh vốn                   cổ phần        phần            21.075,85             ↑37,8%
    8 Vận tải kho bãi                                                                                                            (triệu USD)           5.748,48              ↑5,9%
   10 Xây dựng                                             49             2.140,68         20         3.181,38        64                898,28         3.203,88           ↑972,0%
THEO ĐỐI TÁC
"""


class ResponseChecks(unittest.TestCase):
    def test_http_status(self):
        with self.assertRaises(F.FetchError):
            F.check_response(404, 'text/html; charset=utf-8', b'<html></html>', 'html')
        with self.assertRaises(F.FetchError):
            F.check_response(503, 'application/pdf', b'%PDF-1.7', 'pdf')

    def test_pdf_content_type_and_magic(self):
        with self.assertRaises(F.FetchError):
            F.check_response(200, 'text/html', b'%PDF-1.7', 'pdf')          # error page served instead of the PDF
        with self.assertRaises(F.FetchError):
            F.check_response(200, 'application/pdf', b'<html>', 'pdf')      # wrong body
        self.assertEqual(F.check_response(200, 'application/pdf', b'%PDF-1.7 x', 'pdf'), b'%PDF-1.7 x')
        self.assertTrue(F.check_response(200, 'application/octet-stream', b'%PDF-1.4', 'pdf'))

    def test_html_utf8(self):
        with self.assertRaises(F.FetchError):
            F.check_response(200, 'text/html', 'Báo cáo'.encode('cp1258'), 'html')
        with self.assertRaises(F.FetchError):
            F.check_response(200, 'application/json', b'{}', 'html')
        self.assertEqual(F.check_response(200, 'text/html; charset=utf-8', 'Báo cáo'.encode(), 'html'), 'Báo cáo')

    def test_empty_text(self):
        for t in (None, '', '   \n\f  ', 'x' * 50):
            with self.assertRaises(F.FetchError):
                F.check_text(t)
        self.assertEqual(F.check_text(GOOD), GOOD)


class Parse(unittest.TestCase):
    def test_good_layout(self):
        key, v = F.parse(GOOD)
        self.assertEqual(key, '2026-08')
        self.assertEqual(v['fdi_realized_ytd'], (17250.0, 15400.0))
        self.assertEqual(v['fdi_mfg_ytd'][0], 21075.85)
        self.assertAlmostEqual(v['fdi_mfg_ytd'][1], 21075.85 / 1.378)
        self.assertEqual(v['fdi_re_ytd'][0], 5748.48)
        self.assertEqual(v['fdi_ict_ytd'][0], 3203.88)
        self.assertEqual(v['fdi_accommodation_ytd'][0], 453.03)
        self.assertEqual(v['fdi_transport_ytd'][0], 448.5)
        self.assertEqual(v['fdi_construction_ytd'][0], 188.93)
        self.assertEqual(v['fdi_total_ytd'][0], 40625.46)
        self.assertEqual(v['fdi_re_stock'], (88533.77, None))

    def test_negative_adjustment_row(self):
        v, c = F.row_values('   26  19,80   4  -    17,87   26   17,76   19,68   ↓82,8%')
        self.assertEqual(v[3], -17.87)
        self.assertAlmostEqual(c, -0.828)

    def test_misaligned_layout_is_rejected(self):
        key, v = F.parse(BROKEN)
        self.assertEqual(key, '2026-08')
        for k in ('fdi_realized_ytd', 'fdi_accommodation_ytd', 'fdi_transport_ytd', 'fdi_construction_ytd'):
            self.assertNotIn(k, v)

    def test_no_title(self):
        self.assertEqual(F.parse('THEO NGÀNH\n1 Xây dựng 1 1,00 0 0,00 0 0,00 1,00 ↑1,0%\nTHEO ĐỐI TÁC'), (None, {}))

    def test_extractors_disagree_drop_key(self):
        other = GOOD.replace('188,93', '188,94').replace('44,77', '44,78')
        ex = (('a', lambda p: GOOD), ('b', lambda p: other))
        with mock.patch.object(F, 'EXTRACTORS', ex):
            key, v = F.parse_pdf('x.pdf', log=lambda *_: None)
        self.assertEqual(key, '2026-08')
        self.assertNotIn('fdi_construction_ytd', v)
        self.assertEqual(v['fdi_mfg_ytd'][0], 21075.85)

    def test_fallback_when_first_extractor_fails(self):
        def boom(p):
            raise F.FetchError('text rỗng sau khi trích PDF')
        with mock.patch.object(F, 'EXTRACTORS', (('a', boom), ('b', lambda p: GOOD))):
            key, v = F.parse_pdf('x.pdf', log=lambda *_: None)
        self.assertEqual((key, v['fdi_total_ytd'][0]), ('2026-08', 40625.46))


if __name__ == '__main__':
    unittest.main()
