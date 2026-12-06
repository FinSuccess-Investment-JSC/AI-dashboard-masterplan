"""Adapter tùy chọn Phase 4 (nguồn thương mại). Mặc định TẮT; chỉ chạy khi có biến môi trường credential.
Không sinh dữ liệu giả. Dữ liệu estimated/forecast lưu data_status='Vendor estimated' và bị loại khỏi series actual mặc định."""
import os, json
from pathlib import Path
OUT_DIR = Path(__file__).resolve().parents[3] / 'data/raw/gas-supply/vendor'


class VendorAdapter:
    name = 'base'
    env_vars = ()

    def enabled(self):
        return bool(self.env_vars) and all(os.environ.get(v) for v in self.env_vars)

    def fetch(self):
        raise NotImplementedError(f'{self.name}: chưa triển khai; cần license/API hợp lệ')

    def run(self):
        if not self.enabled():
            return dict(source=self.name, status='disabled', reason='thiếu credential ' + ','.join(self.env_vars))
        rows = self.fetch()
        est = [r for r in rows if r.get('data_status') == 'Vendor estimated']
        OUT_DIR.mkdir(parents=True, exist_ok=True)
        json.dump(rows, open(OUT_DIR / f'{self.name}.json', 'w', encoding='utf-8'), ensure_ascii=False)
        return dict(source=self.name, status='ok', rows=len(rows), vendor_estimated_rows=len(est),
                    note='Vendor estimated KHÔNG đưa vào chart actual')
