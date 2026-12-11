#!/usr/bin/env python3
"""Backtest RS & Flow ngành Điện. Dùng: python scripts/backtest_rs_flow.py [--sector power] [--skip-robust]
Đọc data/rs-flow/power.json; chạy lại engine (không sửa file engine) cho phần độ nhạy. Xuất power-backtest.json + BACKTEST.md."""
from __future__ import annotations
import argparse, importlib.util, json, sys, tempfile, time
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from rsflow import backtest as BT

OUT = ROOT / 'data' / 'rs-flow'
H = BT.HORIZONS
WEIGHT_VARIANTS = {'25/25/25/25': [0.25, 0.25, 0.25, 0.25], '4w-nặng 50/25/15/10': [0.50, 0.25, 0.15, 0.10],
                   '52w-nặng 10/15/25/50': [0.10, 0.15, 0.25, 0.50]}
LIQ_VARIANTS = {'200m': 200_000_000, '500m': 500_000_000}


def rebuild(sector, patch):
    """Chạy lại build() với cfg đã chỉnh (monkeypatch D.load_config trong bộ nhớ, không sửa file)."""
    spec = importlib.util.spec_from_file_location('build_rs_flow', ROOT / 'scripts' / 'build_rs_flow.py')
    B = importlib.util.module_from_spec(spec); spec.loader.exec_module(B)
    orig = B.D.load_config

    def cfg_patched(s):
        c = orig(s); patch(c); return c
    B.D.load_config = cfg_patched
    with tempfile.TemporaryDirectory() as td:
        return B.build(sector, None, True, td)


def key(m, b, h):
    return f'{m}|{b}|h{h}'


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--sector', default='power'); ap.add_argument('--skip-robust', action='store_true')
    a = ap.parse_args()
    t0 = time.time()
    d = json.loads((OUT / f'{a.sector}.json').read_text(encoding='utf-8'))
    P = BT.load_panel(d); pm = BT.period_masks(P)
    rng = np.random.default_rng(BT.SEED)
    res = {'schema': 1, 'sector': a.sector, 'as_of': d['as_of'], 'last_complete_week': d['weeks'][P['Lc']]['id'],
           'design': {'lag_weeks': 1, 'horizons': H, 'is_years': list(BT.IS_YEARS), 'oos_from': BT.OOS_FROM, 'cost_per_side': BT.COST_SIDE,
                      'seed': BT.SEED, 'nboot': BT.NBOOT, 'hac_lag': 'max(4,h)', 'liquidity_min_adtv_vnd': d['params']['liquidity']['min_median_adtv_vnd'],
                      'models': BT.MODEL_NAMES, 'weights_fixed': 'z-score bằng nhau, không tối ưu'}}
    ics, mask, S, Z = BT.analyse_ic(P, rng)
    res['sample'] = {'ticker_weeks_common': int(mask.sum()), 'weeks_with_signal': int((mask.sum(1) >= 8).sum()),
                     'n_median': float(np.median(mask.sum(1)[mask.sum(1) >= 8])), 'n_min': int(mask.sum(1)[mask.sum(1) >= 8].min()),
                     'n_max': int(mask.sum(1).max())}
    # IC
    res['ic'] = {}; res['ic_by_year'] = {}
    for (m, b, h), v in ics.items():
        res['ic'][key(m, b, h)] = {k: x for k, x in v.items() if k != '_ic'}
        if b == 'VN100':
            ic = v['_ic']; yrs = {}
            for y in sorted(set(P['year'].tolist())):
                x = ic[(P['year'] == y)]; x = x[~np.isnan(x)]
                if len(x) >= 8:
                    yrs[str(y)] = {'ic': BT._r(x.mean()), 'n': int(len(x))}
            res['ic_by_year'][key(m, b, h)] = yrs
    # chế độ thị trường
    rg = BT.regime_masks(P); res['regime'] = {}
    for (m, b, h), v in ics.items():
        if b != 'VN100':
            continue
        for rn, rm in rg.items():
            x = v['_ic'][rm & pm['ALL']]; x = x[~np.isnan(x)]
            mm, t = BT.nw_t(x, max(4, h))
            res['regime'].setdefault(key(m, b, h), {})[rn] = {'n': int(len(x)), 'ic': BT._r(mm), 't_nw_approx': BT._r(t)}
            x = v['_ic'][rm & pm['OOS']]; x = x[~np.isnan(x)]
            mm, t = BT.nw_t(x, max(4, h))
            res['regime'][key(m, b, h)][rn + '_OOS'] = {'n': int(len(x)), 'ic': BT._r(mm), 't_nw_approx': BT._r(t)}
    # danh mục
    res['portfolio'] = {}; res['turnover_monthly_top'] = {}
    F = {h: {b: BT.forward_excess(P, h, b) for b in ('VN100', 'LOO')} for h in H}
    for m in BT.MODELS:
        for h in H:
            rows = BT.portfolio(S[m], F[h], h)
            for b in ('VN100', 'LOO'):
                res['portfolio'][key(m, b, h)] = {pn: BT.port_stats(rows, h, b, mk, P) for pn, mk in pm.items()}
        r4 = BT.portfolio(S[m], F[4], 4)
        res['turnover_monthly_top'][m] = {pn: BT._r(0.5 * np.mean([x['trade_top'] for x in r4 if mk[x['t']]][1:])) for pn, mk in pm.items()
                                          if len([x for x in r4 if mk[x['t']]]) > 2}
    # Fama-MacBeth
    res['fama_macbeth'] = {}
    for b in ('VN100', 'LOO'):
        for h in H:
            Fm = np.where(mask, F[h][b], np.nan)
            res['fama_macbeth'][f'{b}|h{h}'] = {pn: BT.fama_macbeth(Z, Fm, h, mk, rng) for pn, mk in pm.items()}
    # trạng thái
    Fs_loo = {h: F[h]['LOO'] for h in (4, 13)}
    ev = BT.event_study(P, P['states'], Fs_loo, rng)
    res['states'] = {'events': {s: {f'h{h}': v for h, v in hv.items()} for s, hv in ev.items()}, 'verdict': BT.state_verdict(ev),
                     'rule': 'tín hiệu chỉ khi OOS (2023+) có n>=30 ở h=4 và 13 và CI95 bootstrap khối loại trừ 0 đúng chiều kỳ vọng (A,B dương; C,D âm)'}
    # độ nhạy
    res['robust'] = {}
    if not a.skip_robust:
        variants = {'cơ sở (trọng số 20/35/30/15, ADTV>=100m)': None}
        for k, w in WEIGHT_VARIANTS.items():
            variants['trọng số ' + k] = (lambda c, w=w: c['residual'].__setitem__('weights', w))
        for k, v in LIQ_VARIANTS.items():
            variants['ADTV>=' + k] = (lambda c, v=v: c['liquidity'].__setitem__('min_median_adtv_vnd', v))
        for name, patch in variants.items():
            if patch is None:
                Pv = P
            else:
                Pv = BT.load_panel(rebuild(a.sector, patch))
            iv, mv, _, _ = BT.analyse_ic(Pv, np.random.default_rng(BT.SEED), benches=('VN100',))
            res['robust'][name] = {'n_median': float(np.median(mv.sum(1)[mv.sum(1) >= 8])),
                                   'oos': {key(m, 'VN100', h): iv[(m, 'VN100', h)]['OOS'] for m in BT.MODELS for h in H}}
    # BH
    fam = [(k, v['OOS']['p']) for k, v in res['ic'].items()]
    q = BT.bh_adjust([p if p is not None else np.nan for _, p in fam])
    res['bh_oos_ic'] = {k: BT._r(x) for (k, _), x in zip(fam, q)}
    fm = [(f'{bh}|{c}', r[c]['p']) for bh, r in ((k, v['OOS']) for k, v in res['fama_macbeth'].items()) for c in ('M2', 'rts', 'cmf')]
    q2 = BT.bh_adjust([p if p is not None else np.nan for _, p in fm])
    res['bh_oos_fm'] = {k: BT._r(x) for (k, _), x in zip(fm, q2)}
    sp = [(f'{s}|h{h}', ev[s][h]['OOS'].get('p_boot')) for s in 'ABCD' for h in (4, 13)]
    q3 = BT.bh_adjust([p if p is not None else np.nan for _, p in sp])
    res['bh_oos_states'] = {k: BT._r(x) for (k, _), x in zip(sp, q3)}
    res['n_tests'] = {'ic_oos_family': len(fam), 'fm_family': len(fm), 'states_family': len(sp),
                      'total_reported_cells': len(res['ic']) * 3 + len(res['portfolio']) * 3 + len(res['fama_macbeth']) * 3 * 4 + len(ev) * 2 * 3}
    res['runtime_s'] = round(time.time() - t0, 1)
    (OUT / f'{a.sector}-backtest.json').write_text(json.dumps(res, ensure_ascii=False, separators=(',', ':'), allow_nan=False), encoding='utf-8')
    (OUT / 'BACKTEST.md').write_text(make_md(res), encoding='utf-8')
    print('ok', res['runtime_s'], 's')


def f(v, nd=3, pct=False):
    if v is None:
        return 'n/a'
    return f'{v * 100:.1f}%' if pct else f'{v:.{nd}f}'


def make_md(r):
    L = []; A = L.append
    ic = r['ic']; bh = r['bh_oos_ic']; pf = r['portfolio']
    A('# Backtest RS & Flow, ngành Điện (nghiên cứu nội bộ, không hiển thị trên UI)\n')
    A(f'Dữ liệu đến tuần đủ cuối {r["last_complete_week"]} (as_of {r["as_of"]}). Sinh tự động bởi `scripts/backtest_rs_flow.py`, số liệu đầy đủ ở `power-backtest.json`.\n')
    A('## Thiết kế')
    A('- Tín hiệu đo cuối tuần t (tuần đủ), vào lệnh cuối tuần t+1 (trễ 1 tuần), thoát cuối t+1+h với h = 1, 4, 13, 26 tuần. Lợi suất vượt trội so với (a) VN100 và (b) chỉ số ngành leave-one-out (bỏ chính mã đó). Chỉ mã đủ điều kiện thanh khoản tại t (ADTV60 trung vị >= 100 triệu).')
    A(f'- Mẫu chung cho cả 4 mô hình (mã có đủ RS, phần dư, RTS, CMF20): trung vị {r["sample"]["n_median"]:.0f} mã/tuần (min {r["sample"]["n_min"]}, max {r["sample"]["n_max"]}), {r["sample"]["weeks_with_signal"]} tuần có tín hiệu.')
    A('- M1 = RS thô so VN100; M2 = động lượng phần dư (VN100); M3 = z(M2) + z(RTS EMA3); M4 = z(M2) + z(RTS) + z(CMF20), trung bình z-score trọng số bằng nhau, cố định trước, không tối ưu.')
    A('- In-sample 2019-2022, out-of-sample 2023-nay (chia cố định, chốt trước khi xem kết quả). Chỉ OOS được dùng để kết luận.')
    A('- IC = Spearman cắt ngang mỗi tuần. t-stat Newey-West (lag = max(4,h)) vì lợi suất h tuần chồng lấn; p dùng phân phối t với bậc tự do bảo thủ ~ n/h - 1. CI 95% bootstrap khối (độ dài khối = max(4,h), seed cố định).')
    A('- Danh mục tercile (N chỉ khoảng 11-19 nên chia 3 nhóm), tái cân bằng không chồng lấn mỗi h tuần, chi phí 25 bps phí + 15 bps trượt giá mỗi chiều trên phần giao dịch. Long-short chỉ là chẩn đoán: nhà đầu tư cá nhân VN không bán khống được, dùng cột top-vs-benchmark (chỉ mua) để đọc khả năng thực thi.\n')

    A('## 1. IC out-of-sample (2023-nay) so với VN100')
    A('| Mô hình | h | IC TB | t NW | p thô | q (BH) | IC>0 | CI95 bootstrap |')
    A('|---|---|---|---|---|---|---|---|')
    for m in BT.MODELS:
        for h in H:
            v = ic[key(m, 'VN100', h)]['OOS']
            A(f'| {m} | {h} | {f(v["ic"])} | {f(v["t_nw"], 2)} | {f(v["p"])} | {f(bh[key(m, "VN100", h)])} | {f(v["hit"], pct=True)} | [{f(v["ci95"][0])}, {f(v["ci95"][1])}] |')
    A('')
    A('Cùng bảng so với chỉ số ngành LOO (OOS):\n')
    A('| Mô hình | h | IC TB | t NW | q (BH) |')
    A('|---|---|---|---|---|')
    for m in BT.MODELS:
        for h in H:
            v = ic[key(m, 'LOO', h)]['OOS']
            A(f'| {m} | {h} | {f(v["ic"])} | {f(v["t_nw"], 2)} | {f(bh[key(m, "LOO", h)])} |')
    A('')
    A('In-sample (2019-2022), VN100, để đối chiếu IS và OOS:\n')
    A('| Mô hình | h | IC IS | t NW IS | IC OOS |')
    A('|---|---|---|---|---|')
    for m in BT.MODELS:
        for h in H:
            A(f'| {m} | {h} | {f(ic[key(m, "VN100", h)]["IS"]["ic"])} | {f(ic[key(m, "VN100", h)]["IS"]["t_nw"], 2)} | {f(ic[key(m, "VN100", h)]["OOS"]["ic"])} |')
    A('')
    A('## 2. IC theo năm (VN100, h = 4 và 13 tuần)')
    yrs = sorted({y for k, v in r['ic_by_year'].items() for y in v})
    A('| Mô hình | h | ' + ' | '.join(yrs) + ' |')
    A('|---|---|' + '---|' * len(yrs))
    for m in BT.MODELS:
        for h in (4, 13):
            v = r['ic_by_year'][key(m, 'VN100', h)]
            A(f'| {m} | {h} | ' + ' | '.join(f(v[y]['ic'], 2) if y in v else '-' for y in yrs) + ' |')
    A('')
    A('## 3. Danh mục tercile, OOS (vượt VN100, không chồng lấn)')
    A('Top-vs-benchmark = nhóm tercile cao nhất chỉ mua; TMB = top trừ bottom (chẩn đoán). Số liệu mỗi kỳ h tuần, sau chi phí.\n')
    A('| Mô hình | h | n kỳ | Top gộp | Bottom | TMB gộp | TMB ròng | t | Top ròng | Top thắng bench | Vòng quay 1 chiều/kỳ | MDD TMB ròng |')
    A('|---|---|---|---|---|---|---|---|---|---|---|---|')
    for m in BT.MODELS:
        for h in H:
            v = pf[key(m, 'VN100', h)]['OOS']
            if v.get('n', 0) < 3:
                A(f'| {m} | {h} | {v.get("n", 0)} | n/a |'); continue
            A(f'| {m} | {h} | {v["n"]} | {f(v["top"], pct=True)} | {f(v["bot"], pct=True)} | {f(v["tmb_gross"], pct=True)} | {f(v["tmb_net"], pct=True)} | {f(v["tmb_net_t"], 2)} | {f(v["top_net"], pct=True)} | {f(v["top_hit_vs_bench"], pct=True)} | {f(v["turnover_oneway_per_rebal"], pct=True)} | {f(v["maxdd_tmb_net"], pct=True)} |')
    A('')
    A('Vòng quay tercile top theo tháng (tái cân bằng 4 tuần, 1 chiều, OOS): ' + ', '.join(f'{m} {f(r["turnover_monthly_top"][m].get("OOS"), pct=True)}' for m in BT.MODELS) + '.\n')

    A('## 4. Giá trị tăng thêm của biến dòng tiền (Fama-MacBeth, OOS, VN100)')
    A('Hồi quy cắt ngang tuần: lợi suất vượt trội ~ z(M2) + z(RTS) + z(CMF20). Hệ số TB (đơn vị: lợi suất mỗi 1 độ lệch chuẩn z).\n')
    A('| h | Biến | Hệ số | t NW | q (BH) |')
    A('|---|---|---|---|---|')
    for h in H:
        v = r['fama_macbeth'][f'VN100|h{h}']['OOS']
        for c, nm in (('M2', 'M2'), ('rts', 'RTS'), ('cmf', 'CMF20')):
            A(f'| {h} | {nm} | {f(v[c]["coef"], 4)} | {f(v[c]["t_nw"], 2)} | {f(r["bh_oos_fm"].get(f"VN100|h{h}|{c}"))} |')
    A('')
    A('## 5. Theo chế độ thị trường (xu hướng VN100 26 tuần trước thời điểm tín hiệu), IC toàn kỳ 2019-nay, h = 4 và 13')
    A('| Mô hình | h | VN100 tăng: n / IC | VN100 giảm: n / IC |')
    A('|---|---|---|---|')
    for m in BT.MODELS:
        for h in (4, 13):
            v = r['regime'][key(m, 'VN100', h)]
            A(f'| {m} | {h} | {v["VN100_up"]["n"]} / {f(v["VN100_up"]["ic"])} | {v["VN100_down"]["n"]} / {f(v["VN100_down"]["ic"])} |')
    A('')
    A('## 6. Độ nhạy (chỉ để xem độ ổn định, không chọn bản tốt nhất): IC OOS vs VN100, h = 4 / 13')
    if r['robust']:
        A('| Biến thể | n mã TB | M1 h4 / h13 | M2 h4 / h13 | M3 h4 / h13 | M4 h4 / h13 |')
        A('|---|---|---|---|---|---|')
        for name, v in r['robust'].items():
            cells = ' | '.join(f'{f(v["oos"][key(m, "VN100", 4)]["ic"], 3)} / {f(v["oos"][key(m, "VN100", 13)]["ic"], 3)}' for m in BT.MODELS)
            A(f'| {name} | {v["n_median"]:.0f} | {cells} |')
    A('')
    A('## 7. Trạng thái quan sát A-D (sự kiện = tuần đầu của chuỗi trạng thái), vượt chỉ số ngành LOO')
    A('Phần bù = lợi suất vượt LOO của mã trừ trung bình các mã đủ điều kiện cùng tuần (loại ảnh hưởng thị trường chung). CI95 bootstrap theo khối tuần. Vào lệnh sau 1 tuần.\n')
    A('| Trạng thái | h | Kỳ | n sự kiện | Phần bù TB | CI95 | Thắng TB |')
    A('|---|---|---|---|---|---|---|')
    for s in 'ABCD':
        for h in (4, 13):
            for pn in ('IS', 'OOS'):
                v = r['states']['events'][s][f'h{h}'][pn]
                if v.get('n', 0) == 0:
                    A(f'| {s} | {h} | {pn} | 0 | n/a | n/a | n/a |'); continue
                A(f'| {s} | {h} | {pn} | {v["n"]} | {f(v["mean_abnormal"], pct=True)} | [{f(v["ci95"][0], pct=True)}, {f(v["ci95"][1], pct=True)}] | {f(v["hit"], pct=True)} |')
    A('')
    A('Quy tắc gọi là "tín hiệu" (đặt trước): ' + r['states']['rule'] + '.\n')
    for s, v in r['states']['verdict'].items():
        A(f'- Trạng thái {s}: ' + ('có thể gọi là tín hiệu' if v['signal'] else 'giữ là "trạng thái quan sát"') + f' ({v["reason"]}).')
    A('')
    A('## 8. Kiểm soát thiên lệch và giới hạn')
    A('- Nhìn trước (look-ahead): tín hiệu cuối tuần t, vào lệnh cuối tuần t+1 (trễ 1 tuần); engine xếp hạng/phần dư/dòng tiền đã kiểm tra PIT (tests/rs-flow*.test.py). Chia IS/OOS cố định, không chọn tham số theo kết quả.')
    A('- Thiên lệch sống sót: rổ là 20 mã Điện hiện tại, mã hủy niêm yết/tạm ngừng trước đây không có mặt; đây là thiên lệch dương cho mọi mô hình. Không có lịch sử thành phần ngành theo thời điểm.')
    A('- Lợi suất chồng lấn (h > 1): dùng t-stat Newey-West lag max(4,h), bootstrap khối, và danh mục không chồng lấn. Mã không có giá cuối kỳ thoát bị loại (không giả định thanh lý).')
    A('- Kiểm định nhiều lần: báo cáo ' + str(r['n_tests']['ic_oos_family']) + ' IC OOS (4 mô hình x 4 h x 2 benchmark), ' + str(r['n_tests']['fm_family']) + ' hệ số Fama-MacBeth và ' + str(r['n_tests']['states_family']) + ' kiểm định trạng thái; q = hiệu chỉnh Benjamini-Hochberg trong từng họ. Bảng độ nhạy và chế độ thị trường chỉ mô tả, không dùng để chọn.')
    A('- N nhỏ (trung vị ' + f'{r["sample"]["n_median"]:.0f}' + ' mã/tuần) nghĩa là IC từng tuần rất nhiễu, tercile chỉ khoảng 4-6 mã/nhóm; 4 năm OOS chứa rất ít kỳ độc lập ở h=13 và 26 (khoảng 15 và 8). Kết quả có công suất kiểm định thấp: không có ý nghĩa thống kê không đồng nghĩa với không có tác dụng, nhưng cũng không đủ để khẳng định có.')
    A('- Chi phí: 40 bps mỗi chiều; chưa tính tác động giá với mã kém thanh khoản (ngưỡng 100 triệu/phiên là thấp), thuế, ngày không giao dịch. Chỉ chạy ngành Điện.')
    A('')
    A('## Kết luận (tự động theo số liệu OOS)')
    sig = [(k, v) for k, v in ((k, ic[k]['OOS']) for k in ic if '|VN100|' in k) if bh[k] is not None and bh[k] < 0.10 and v['ic'] and v['ic'] > 0]
    if sig:
        A('- Có ' + str(len(sig)) + ' ô IC OOS (VN100) dương với q(BH) < 0,10: ' + ', '.join(k for k, _ in sig) + '. Cần đọc cùng bảng danh mục net và độ nhạy trước khi dùng.')
    else:
        A('- Không có ô IC OOS nào so với VN100 dương và có q(BH) < 0,10: dữ liệu OOS KHÔNG ủng hộ khả năng dự báo có ý nghĩa thống kê của các mô hình. Các biểu đồ RS & Flow nên giữ vai trò mô tả hiện trạng, không gắn nhãn dự báo.')
    ver = r['states']['verdict']
    ys = [s for s, v in ver.items() if v['signal']]
    A('- Trạng thái A-D: ' + (('trạng thái ' + ', '.join(ys) + ' đạt quy tắc OOS') if ys else 'không trạng thái nào đạt quy tắc OOS, tất cả vẫn là "trạng thái quan sát".'))
    return '\n'.join(L) + '\n'


if __name__ == '__main__':
    main()
