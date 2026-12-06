"""Adapter tùy chọn: ICIS. Dataset: LNG (nếu đã có subscription). Mặc định tắt; cần ICIS_API_KEY."""
from ._base import VendorAdapter


class Adapter(VendorAdapter):
    name = 'icis'
    env_vars = ('ICIS_API_KEY',)
    # fetch(): triển khai khi có quyền truy cập hợp lệ; gắn data_status Reported actual hoặc Vendor estimated đúng cờ nhà cung cấp.


if __name__ == '__main__':
    print(Adapter().run())
