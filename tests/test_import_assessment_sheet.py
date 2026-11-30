import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts import import_assessment_sheet as ia

OV = [['Ngành', 'Mã ngành', 'Điểm (0–10)', 'Quan điểm', 'Kỳ đánh giá', 'Nhãn', 'Analyst phụ trách', 'Ngày cập nhật'],
      ['Thép', 'steel', '6,5', 'Tích cực', 'Q4/2026', 'Chính thức', 'An', '01/12/2026'],
      ['Bia', 'beer', '', 'Trung lập', '', 'Minh họa']]
TH = [['Ngành', 'Thứ tự', 'Tiêu đề luận điểm', 'Nội dung', 'Tác động', 'Số liệu', 'Catalyst liên quan', 'Mốc kiểm chứng', 'Nguồn (tên)', 'Link nguồn', 'Ẩn', 'Người nhập'],
      ['Thép', '2', 'B', 'nội dung B', 'Tiêu cực', '', '', '', '', '', 'FALSE'],
      ['Thép', '1', 'A', '', 'Tích cực', '10%', '', '', 'SHFE', 'https://x', 'TRUE'],
      ['', '', '', '', '', '', '', '', '', '', 'FALSE']]
CA = [['Ngành', 'Thứ tự', 'Sự kiện / catalyst', 'Mốc thời gian', 'Tác động', 'Trạng thái', 'Ghi chú', 'Nguồn (tên)', 'Link nguồn', 'Ẩn', 'Người nhập'],
      ['Thép', '1', 'Thuế CBPG', '15/01/2027', 'Tiêu cực', 'Sắp tới', '', '', '', 'FALSE']]


class ImportSheetTests(unittest.TestCase):
    def run_import(self, files, sheet):
        with tempfile.TemporaryDirectory() as tmp:
            d = Path(tmp)
            for k, v in files.items():
                (d / f'{k}.json').write_text(json.dumps(v, ensure_ascii=False), encoding='utf-8')
            src = d / 'sheet.json'
            src.write_text(json.dumps(sheet, ensure_ascii=False), encoding='utf-8')
            with patch.object(ia, 'DIR', d):
                ia.main([str(src)])
                first = {p.stem: json.loads(p.read_text(encoding='utf-8')) for p in d.glob('*.json') if p.stem != 'sheet'}
                ia.main([str(src)])  # chạy lại: không đổi rev
                second = {p.stem: json.loads(p.read_text(encoding='utf-8')) for p in d.glob('*.json') if p.stem != 'sheet'}
            return first, second

    def test_maps_columns_orders_and_keeps_view_and_actions(self):
        old = {'schema': 1, 'rev': 'r0', 'view': {'leftTitle': 'X'}, 'theses': [{'id': 't-a', 'title': 'A', 'actionLabel': 'Xem', 'actionTarget': '#mt2'}]}
        first, second = self.run_import({'steel': old}, {'overview': OV, 'theses': TH, 'catalysts': CA})
        s = first['steel']
        self.assertEqual((s['score'], s['stance'], s['status'], s['period'], s['updated']), (6.5, 'positive', 'official', 'Q4/2026', '2026-12-01'))
        self.assertEqual([t['title'] for t in s['theses']], ['A', 'B'])
        self.assertTrue(s['theses'][0]['hidden'])
        self.assertEqual((s['theses'][0]['id'], s['theses'][0]['actionTarget']), ('t-a', '#mt2'))
        self.assertEqual(s['view'], {'leftTitle': 'X'})
        self.assertEqual((s['catalysts'][0]['when'], s['catalysts'][0]['status']), ('2027-01-15', 'upcoming'))
        self.assertEqual(second['steel']['rev'], s['rev'])

    def test_unchanged_sector_is_not_rewritten(self):
        beer = {'schema': 1, 'rev': 'keep', 'score': None, 'stance': 'neutral', 'period': '', 'status': 'illustration', 'theses': [], 'catalysts': []}
        first, _ = self.run_import({'beer': beer}, {'overview': OV[:1] + OV[2:], 'theses': TH[:1], 'catalysts': CA[:1]})
        self.assertEqual(first['beer']['rev'], 'keep')


if __name__ == '__main__':
    unittest.main()
