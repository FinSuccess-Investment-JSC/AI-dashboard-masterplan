"""Adapter tùy chọn: Rystad Energy UCube. Dataset: Vietnam field-level gas production tháng; gross/marketed/delivered; cờ actual/estimated/forecast. Mặc định tắt; cần RYSTAD_API_KEY."""
from ._base import VendorAdapter


class Adapter(VendorAdapter):
    name = 'rystad'
    env_vars = ('RYSTAD_API_KEY',)
    # fetch(): triển khai khi có quyền truy cập hợp lệ; gắn data_status Reported actual hoặc Vendor estimated đúng cờ nhà cung cấp.


if __name__ == '__main__':
    print(Adapter().run())
