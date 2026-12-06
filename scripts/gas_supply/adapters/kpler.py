"""Adapter tùy chọn: Kpler LNG. Dataset: LNG import flows, terminal receipts, origin, cargo count; chỉ lấy confirmed/actual. Mặc định tắt; cần KPLER_API_TOKEN."""
from ._base import VendorAdapter


class Adapter(VendorAdapter):
    name = 'kpler'
    env_vars = ('KPLER_API_TOKEN',)
    # fetch(): triển khai khi có quyền truy cập hợp lệ; gắn data_status Reported actual hoặc Vendor estimated đúng cờ nhà cung cấp.


if __name__ == '__main__':
    print(Adapter().run())
