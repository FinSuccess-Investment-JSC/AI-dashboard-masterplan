"""Adapter tùy chọn: S&P Global EDIN. Dataset: field-level production, publication date, revision history. Mặc định tắt; cần SPGLOBAL_EDIN_TOKEN."""
from ._base import VendorAdapter


class Adapter(VendorAdapter):
    name = 'spglobal_edin'
    env_vars = ('SPGLOBAL_EDIN_TOKEN',)
    # fetch(): triển khai khi có quyền truy cập hợp lệ; gắn data_status Reported actual hoặc Vendor estimated đúng cờ nhà cung cấp.


if __name__ == '__main__':
    print(Adapter().run())
