# -*- coding: utf-8 -*-
"""Đăng ký adapter nguồn. Thêm nguồn mới: viết lớp kế thừa SourceAdapter rồi khai báo vào ADAPTERS."""
from .evn_news import EvnNewsAdapter

ADAPTERS = {EvnNewsAdapter.key: EvnNewsAdapter}
