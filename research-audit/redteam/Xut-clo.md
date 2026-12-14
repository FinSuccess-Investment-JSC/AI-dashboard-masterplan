# Red team Xut-clo (11/12/2026): PASS
- XC-01: 23000 = LNST cổ đông mẹ (khớp repo: auto_fin_items, build_valuation_bt_input). Builder đọc khóa npat_parent -> nay đúng mẹ (591,9 = 478,2+85,4+28,3). Verdict/p_adj không đổi.
- Hệ quả chưa báo: fin[25] đổi pha slowdown -> contraction (npat_yoy +1,4% -> -1,8%) và vài metric sự kiện; đúng dữ liệu, nên ghi vào changes.md.
- index.html không đổi; node --check 3 file ok; pytest 20 passed. Không mất chart/series/tab. Số đã sửa khớp data.
- Non-blocking: note XC-03 nêu CSV/HVT tăng khi xút giảm, cite e24 chưa kiểm; role p4 đổi sang leading dựa kiểm định lag, evn_tariff CONFLICT giữ nguyên (đúng quy tắc).
