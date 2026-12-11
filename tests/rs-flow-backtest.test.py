#!/usr/bin/env python3
"""Kiểm thử nhanh backtest RS & Flow: python tests/rs-flow-backtest.test.py"""
import sys
from pathlib import Path
import numpy as np
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from rsflow import backtest as BT

def check(n, c):
    assert c, 'FAIL: ' + n; print('ok  ', n)

# Spearman: đơn điệu = 1, đảo = -1
a = np.arange(10.)
check('spearman +1', abs(BT.spearman(a, a ** 3) - 1) < 1e-12)
check('spearman -1', abs(BT.spearman(a, -a) + 1) < 1e-12)
check('spearman N nhỏ -> NaN', np.isnan(BT.spearman(a[:5], a[:5])))
rng = np.random.default_rng(1)
# NW: chuỗi iid ~ t thường; AR(1) mạnh phải cho t nhỏ hơn rõ rệt
x = rng.normal(0.1, 1, 2000); m, t = BT.nw_t(x, 4)
check('NW iid ~ t thường', abs(t - x.mean() / (x.std() / np.sqrt(len(x)))) < 0.4)
e = rng.normal(0, 1, 2000); y = np.zeros(2000)
for i in range(1, 2000): y[i] = 0.9 * y[i - 1] + e[i]
y += 0.2
plain = y.mean() / (y.std(ddof=1) / np.sqrt(len(y)))
check('NW AR(1) giảm t so với t thường', abs(BT.nw_t(y, 20)[1]) < abs(plain) * 0.6)
# BH
q = BT.bh_adjust([0.01, 0.04, 0.03, 0.5])
check('BH đơn điệu & >= p', all(q >= np.array([0.01, 0.04, 0.03, 0.5]) - 1e-12) and abs(q[0] - 0.04) < 1e-12)
# bootstrap CI chứa trung bình
ci = BT.block_boot_mean(x, 4, np.random.default_rng(BT.SEED))
check('bootstrap CI chứa TB', ci[0] < x.mean() < ci[1])
# tín hiệu hoàn hảo: IC = 1 ; ngẫu nhiên ~ 0
S = rng.normal(size=(300, 15)); F = S * 0.01
ic = BT.ic_series(S, F)
check('IC tín hiệu hoàn hảo = 1', np.allclose(ic, 1))
ic = BT.ic_series(S, rng.normal(size=(300, 15)))
check('IC ngẫu nhiên ~ 0', abs(ic.mean()) < 0.03)
# tercile top/bottom
o = BT.terciles(np.arange(12.), np.ones(12, bool))
check('tercile top là điểm cao nhất', set(o[0]) == {8, 9, 10, 11} and set(o[1]) == {0, 1, 2, 3})
print('all passed')
