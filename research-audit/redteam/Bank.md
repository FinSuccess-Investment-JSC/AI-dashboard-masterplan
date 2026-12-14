# Red team Bank · 11/12/2026

Verdict: pass.

- Diff chỉ gồm Bank/app/bank-wi.js (+52/-40), scripts/cycle_configs/bank.py, data/cycle/bank.json|js, mapping, content. Bank/index.html không đổi nên số canvas/id giữ nguyên. node --check OK.
- Data cycle bank.json: chỉ khác built_at, note, source_chart, transform_note, data_quality.notes (+1); validation/phases y nguyên. Không look-ahead, không đổi số.
- Tự kiểm số: ON min 0,48 (ib_on), OMO đỉnh 255.226 vào 09/09/2026, ROE TTM kỳ cuối 2026Q2 = 17,55%, sector_daily 282 phiên đến 08/10/2026, price_date 01/12/2026, VCB 14.542 / 9.457 / 9.033 có trong data/cycle/bank.json: khớp. Nhãn kỳ chuyển sang động từ dữ liệu.
- Mapping: source_chart el (bank-credit, bank-funding, bank-deposit-rates, bank-money-market, bank-bank-ratios, bank-asset-quality) khớp quy ước id 'bank-'+blockId của bank-wi.js; transform_note nêu đúng khác biệt (yoy3m, TTM vs quý, npl hai mẫu số).
- Không xóa chart/series/filter; P/E <=0 thành n/m (không thành 0). CONFLICT hai nguồn ROE/NPL chỉ gắn nhãn, không chọn.
- Non-blocking: sửa mã hero/global-gap/#coverage-count/macro không hiển thị (chết) và còn hằng số cứng ("413 -> 574 nghìn tỷ", "EIB T1-7"); tab Chu kỳ chưa gắn (handoff); chưa tự chạy lại Playwright, dựa báo cáo agent (0 lỗi console trước/sau).
