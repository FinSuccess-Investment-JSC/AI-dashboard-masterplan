# -*- coding: utf-8 -*-
"""Tải trang công bố / PDF (không API giả). Lịch sự: giãn cách, thử lại ít lần, lỗi mạng → NetworkError."""
from __future__ import annotations

import time
import urllib.error
import urllib.request

UA = "electricity-consumption-monitor/1.0 (research; public pages only)"
MIN_GAP = 1.1
MAX_BYTES = 40 * 1024 * 1024


class NetworkError(Exception):
    pass


class Fetcher:
    def __init__(self, min_gap=MIN_GAP, timeout=40, retries=2):
        self.min_gap, self.timeout, self.retries = min_gap, timeout, retries
        self._last = 0.0

    def get(self, url: str):
        """Trả (bytes, content_type)."""
        err = None
        for attempt in range(self.retries + 1):
            wait = self.min_gap - (time.time() - self._last)
            if wait > 0:
                time.sleep(wait)
            self._last = time.time()
            try:
                req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html,application/pdf,*/*"})
                with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                    data = resp.read(MAX_BYTES + 1)
                    if len(data) > MAX_BYTES:
                        raise NetworkError(f"{url}: tệp quá lớn")
                    return data, resp.headers.get("Content-Type", "")
            except urllib.error.HTTPError as e:
                err = e
                if e.code in (400, 401, 403, 404, 410):
                    break
            except (urllib.error.URLError, TimeoutError, OSError) as e:
                err = e
            time.sleep(1.5 * (attempt + 1))
        raise NetworkError(f"{url}: {err}")

    def get_text(self, url: str):
        data, ctype = self.get(url)
        enc = "utf-8"
        if "charset=" in ctype.lower():
            enc = ctype.lower().split("charset=")[1].split(";")[0].strip() or "utf-8"
        return data.decode(enc, "replace"), data, ctype
