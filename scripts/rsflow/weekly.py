"""Chuyển dữ liệu ngày sang tuần ISO (PIT). Chỉ dùng dữ liệu đến hết tuần t."""
from __future__ import annotations
import numpy as np
import pandas as pd
from . import data as D


def weeks_table(cal: pd.DatetimeIndex, today):
    """Bảng tuần (id,start,end,last,sessions,complete) + wk (mã tuần theo từng ngày) + vị trí phiên đầu/cuối mỗi tuần."""
    tbl = D.iso_weeks(cal, today)
    iso = cal.isocalendar()
    key = (iso['year'].astype(str) + '-W' + iso['week'].astype(int).map(lambda w: f'{w:02d}')).values
    pos = {w: i for i, w in enumerate(tbl['id'])}
    wk = np.array([pos[k] for k in key])
    nw = len(tbl)
    last = np.array([np.where(wk == i)[0].max() for i in range(nw)])
    first = np.array([np.where(wk == i)[0].min() for i in range(nw)])
    return tbl, wk, first, last


def last_traded(price: pd.DataFrame, traded: pd.DataFrame, wk, nw):
    """Giá đóng cửa điều chỉnh của phiên có giao dịch cuối cùng trong tuần; không giao dịch cả tuần -> NaN."""
    p = price.where(traded)
    out = p.groupby(wk).last()
    return out.reindex(range(nw))


def last_valid(df, wk, nw):
    return df.groupby(wk).last().reindex(range(nw))


def sum_val(val: pd.DataFrame, wk, nw):
    """Tổng GTGD khớp lệnh trong tuần (NaN nếu cả tuần không có dòng dữ liệu)."""
    return val.groupby(wk).sum(min_count=1).reindex(range(nw))
