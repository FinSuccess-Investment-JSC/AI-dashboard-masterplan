#!/usr/bin/env python3
"""DATA-6: chỉ tiêu dẫn xuất LNG/cung khí. Chạy SAU lng_receipts/lng_regas/lng_terminal và sau DATA-2 (đọc regional_gas_deliveries.json nếu có).
Chỉ tính khi tử/mẫu cùng phạm vi, cùng kỳ, cùng định nghĩa; nếu không thì không sinh dòng nào (không nội suy).
    python scripts/gas_supply/derive_supply.py
"""
import json
from pathlib import Path
from lng_receipts import obs, write_dataset, OUT

PUB = 'derived'


def load(name):
    p = OUT / f'{name}.json'
    return json.loads(p.read_text(encoding='utf-8'))['observations'] if p.exists() else []


def derived(sid, asset, metric, o, value, unit, scope, basis, formula, inputs):
    return obs(sid, asset, metric, o['observation_date'], o['period_start'], o['period_end'], o['frequency'], round(value, 4), unit, basis,
               scope, 'Derived from reported data', 'derived', o['source_url'], o['source_document'], o['publication_date'],
               formula=formula, inputs=inputs)


def main():
    regas = load('lng_regasified_volume')
    receipts = load('lng_confirmed_receipts')
    gsd, rep, trade = [], [], []

    # 1) LNG share of gas supplied: LNG tái hóa / tổng khí tiêu thụ cùng khu vực & cùng kỳ (cả hai từ cùng một báo cáo PV GAS).
    for r in regas:
        tot = r.get('total_se_region_consumption_mm3sm3')
        if tot:
            gsd.append(derived('lng_share_se_region', 'se_region', 'lng_share_of_gas_supplied_pct', r, r['value'] / tot * 100, '%',
                               r['scope'], 'regasified_lng / total_region_gas_consumption_incl_lng',
                               'LNG share = LNG tái hóa / tổng khí tiêu thụ khu vực (gồm LNG) x 100',
                               {'regasified_mm3sm3': r['value'], 'total_mm3sm3': tot}))

    # 2) LNG Replacement Ratio: cần cùng kỳ năm trước, cùng phạm vi, khí nội địa giảm. domestic = tổng - LNG tái hóa.
    idx = {(r['scope'], r['frequency'], r['period_start'][5:], r['period_end'][5:]): r for r in regas}
    for r in regas:
        key = (r['scope'], r['frequency'], r['period_start'][5:], r['period_end'][5:])
        py = str(int(r['period_end'][:4]) - 1)
        prev = next((x for k, x in idx.items() if k == key and x['period_end'][:4] == py), None)
        if not prev or not r.get('total_se_region_consumption_mm3sm3') or not prev.get('total_se_region_consumption_mm3sm3'):
            continue
        dom_now = r['total_se_region_consumption_mm3sm3'] - r['value']
        dom_prev = prev['total_se_region_consumption_mm3sm3'] - prev['value']
        d_dom, d_lng = dom_now - dom_prev, r['value'] - prev['value']
        if d_dom < 0:
            rep.append(derived('lng_replacement_ratio_se', 'se_region', 'lng_replacement_ratio_pct', r, d_lng / abs(d_dom) * 100, '%', r['scope'],
                               'yoy_same_scope_same_period', 'Ratio = dLNG tái hóa YoY / |d khí nội địa YoY| x 100',
                               {'d_lng': d_lng, 'd_domestic': d_dom}))

    # 3) Quy đổi tấn → Sm3 do CHÍNH nguồn nêu cho từng lô/lũy kế (chỉ để tham chiếu, không dùng suy tái hóa).
    for r in receipts:
        sm3 = r.get('sm3_equivalent_stated')
        if sm3 and r['value']:
            trade.append(derived('lng_source_stated_sm3_per_tonne', r['asset_id'], 'sm3_per_tonne_source_stated', r, sm3 / r['value'], 'Sm3/t',
                                 r['scope'], 'ratio_of_source_stated_figures', 'Sm3 nguồn nêu / tấn LNG nguồn nêu',
                                 {'sm3': sm3, 'tonnes': r['value']}))

    n1 = write_dataset('gas_supply_derived_metrics', gsd,
                       'LNG share chỉ tính khi tử và mẫu cùng báo cáo, khu vực và kỳ. Tổng khí cung cấp công bố/waterfall (G6) chưa dựng được: chưa có cặp YoY cùng phạm vi cho LNG tái hóa và khí nội địa.')
    n2 = write_dataset('lng_replacement_metrics', rep,
                       'Trống có chủ đích: cần LNG tái hóa và tổng khí cùng phạm vi cho cả kỳ này và cùng kỳ năm trước, và khí nội địa giảm. Hiện chỉ có 5T/2025 (kỳ 5T/2024 chưa công bố).')
    n3 = write_dataset('lng_trade_derived_metrics', trade,
                       'Hệ số Sm3/tấn lấy từ chính các bài báo PV GAS (làm tròn nên chỉ tham chiếu). KHÔNG dùng để suy ra LNG tái hóa từ lượng nhập.')
    print('gas_supply_derived_metrics', n1, '| lng_replacement_metrics', n2, '| lng_trade_derived_metrics', n3,
          '| DATA-2 regional_gas_deliveries present:', (OUT / 'regional_gas_deliveries.json').exists())


if __name__ == '__main__':
    main()
