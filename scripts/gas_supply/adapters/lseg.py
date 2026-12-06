"""Adapter tùy chọn: LSEG. Dataset: LNG/gas flows (nếu đã có subscription). Mặc định tắt; cần LSEG_APP_KEY."""
from ._base import VendorAdapter


class Adapter(VendorAdapter):
    name = 'lseg'
    env_vars = ('LSEG_APP_KEY',)
    # fetch(): triển khai khi có quyền truy cập hợp lệ; gắn data_status Reported actual hoặc Vendor estimated đúng cờ nhà cung cấp.


if __name__ == '__main__':
    print(Adapter().run())
