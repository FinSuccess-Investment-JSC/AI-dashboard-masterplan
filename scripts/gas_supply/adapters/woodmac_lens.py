"""Adapter tùy chọn: Wood Mackenzie Lens Upstream. Dataset: field-level production, revisions. Mặc định tắt; cần WOODMAC_LENS_TOKEN."""
from ._base import VendorAdapter


class Adapter(VendorAdapter):
    name = 'woodmac_lens'
    env_vars = ('WOODMAC_LENS_TOKEN',)
    # fetch(): triển khai khi có quyền truy cập hợp lệ; gắn data_status Reported actual hoặc Vendor estimated đúng cờ nhà cung cấp.


if __name__ == '__main__':
    print(Adapter().run())
