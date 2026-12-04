#!/usr/bin/env python3
"""Kết quả trúng thầu thuốc do Cục Quản lý Dược (DAV) công bố: tải dòng mặt hàng, lưu kho dòng nén theo tháng.

Nguồn: API công khai (không đăng nhập) phía sau https://dichvucong.dav.gov.vn/congbotrungthauthuoc/index
    POST https://dichvucong.dav.gov.vn/api/services/app/davCongBoTrungThauThuoc/frontEnd_GetAllServerPaging
    body {"skipCount": n, "maxResultCount": m, <bộ lọc tùy chọn: tenGoiThuoc, nuocSanXuat, dangBaoChe, hoatChat,
          tenNhaThau, coSoSanXuat, soQDTrungThau, ...>}
Mỗi bản ghi = một mặt hàng của một quyết định trúng thầu. Thứ tự trả về: id giảm dần (mới nhất trước); tham số
`sorting` bị bỏ qua.

NGUYÊN NHÂN BẢN CŨ DỪNG Ở 02/10/2026 (đã khảo sát 03/12/2026):
  1. Máy chủ giới hạn mỗi request tối đa 100 dòng (maxResultCount > 2000 bị từ chối, 101–2000 vẫn chỉ trả 100) và
     phân trang `skipCount` KHÔNG lọc ở độ sâu ~85k+ bị cắt sau ~30 giây ("An internal error occurred"). Bản cũ nhảy
     skipCount 5000 mỗi trang nên chỉ đọc được phần đầu (mới nhất, từ 30/10/2025) rồi dừng giữa chừng.
  2. File tổng hợp cũ ghi khi mới tải 100.000/199.879 bản ghi; CI chỉ chạy thứ Hai slot sáng với `|| true` nên mọi lỗi
     bị nuốt, không có trạng thái; GitHub Actions bị chặn rồi chuyển GitLab, file không được làm mới từ 05/11/2026.
  3. Bản ghi mới nhất trên cổng DAV hiện có ngày quyết định 02/10/2026 (cổng chưa đăng thêm quyết định sau ngày đó).
Cách sửa: tải theo phân vùng bộ lọc `tenGoiThuoc` (Nhóm 1–5, cộng đúng tổng 199.879 bản ghi; phân trang có lọc đọc sâu
được tới hết phân vùng), mỗi trang 100 dòng, cache nén từng trang, tuần tự, nghỉ giữa các request, thử lại khi lỗi;
chế độ tăng dần chỉ đọc các trang đầu cho tới khi gặp id đã có; ghi trạng thái data/raw/public/dav-tenders/state.json
(kể cả khi lỗi, giữ nguyên dữ liệu cũ); phân vùng không đọc hết thì chia nhỏ theo `dangBaoChe`.

Kho dòng (commit): data/raw/public/dav-tenders/awards-YYYY-MM.jsonl.gz (theo tháng ngày quyết định).

    python scripts/fetch_dav_tenders.py --backfill [--cache DIR]   # tải toàn bộ theo phân vùng (lâu, chạy nền)
    python scripts/fetch_dav_tenders.py                            # tăng dần (CI)
    python scripts/fetch_dav_tenders.py --from-cache DIR           # dựng kho từ cache đã tải, không gọi mạng
"""
import argparse, gzip, hashlib, json, subprocess, sys, time, datetime as dt
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STORE = ROOT / 'data/raw/public/dav-tenders'
STATE = STORE / 'state.json'
API = 'https://dichvucong.dav.gov.vn/api/services/app/davCongBoTrungThauThuoc/frontEnd_GetAllServerPaging'
PAGE = 'https://dichvucong.dav.gov.vn/congbotrungthauthuoc/index'
MAX_DEPTH = 150000         # có lọc theo nhóm thì đọc sâu được; không lọc, skipCount ~85k+ bị máy chủ cắt
PAGE_SIZE = 100            # máy chủ chỉ trả tối đa 100 dòng mỗi request
PAUSE = 0.4                # giây nghỉ giữa hai request
GROUPS = ['Nhóm 1', 'Nhóm 2', 'Nhóm 3', 'Nhóm 4', 'Nhóm 5']
# phân vùng con khi một nhóm vượt MAX_DEPTH (lọc `contains`, các phân vùng có thể chồng nhau, dedupe theo id)
SPLITS = [('dangBaoChe', v) for v in ('viên', 'tiêm', 'bột', 'dung dịch', 'thuốc', 'nang', 'cốm', 'siro', 'kem', 'gel',
                                      'mỡ', 'hỗn dịch', 'nhỏ', 'xịt', 'dán', 'đặt', 'khí', 'lỏng', 'hoàn', 'trà', 'cao',
                                      'nhũ', 'bao', 'rắn', 'túi', 'dùng ngoài', 'a', 'e', 'o', 'i', 'u')]
FIELDS = {  # tên API -> tên gọn trong kho
    'id': 'id', 'soQDTrungThau': 'qd', 'ngayQDTrungThau': 'd', 'soDangKy': 'sdk', 'tenThuoc': 'ten', 'hoatChat': 'hc',
    'hamLuong': 'hl', 'duongDung': 'dd', 'dangBaoChe': 'dbc', 'coSoSanXuat': 'nsx', 'nuocSanXuat': 'nuoc',
    'quyCachDongGoi': 'qc', 'tenDonViTinh': 'dvt', 'soLuong': 'sl', 'donGia': 'dg', 'thanhTien': 'tt',
    'tenNhaThau': 'nt', 'tenGoiThuoc': 'g', 'tenBenhVien_SoYTe': 'bv',
}
# Các trường API luôn rỗng/không mang nghĩa (kiểm 03/12/2026, 100% bản ghi) nên không lưu: parentId, pId, hosoId,
# lastModificationTime (không có phiên bản điều chỉnh), thoiGianThucHien (luôn '1', không phải thời hạn hợp đồng),
# creationTime (= thời điểm truy vấn, không phải ngày công bố), donViTinhId, coSoSanXuatId, maDuongDung, isDeleted (luôn false).


def log(*a):
    print(*a, file=sys.stderr, flush=True)


def post(body, tries=4):
    for i in range(tries):
        try:
            r = subprocess.run(['curl', '-s', '-m', '120', '-X', 'POST', '-H', 'Content-Type: application/json',
                                '-H', 'Accept: application/json', '-A', 'Mozilla/5.0 (compatible; FinSuccessDashboard)',
                                '-d', json.dumps(body, ensure_ascii=False)] + [API], capture_output=True, check=True)
            data = json.loads(r.stdout.decode('utf-8'))
            res = data.get('result')
            if not data.get('success') or not res or not isinstance(res.get('items'), list) or not isinstance(res.get('totalCount'), int):
                raise ValueError('lỗi máy chủ hoặc schema đổi: ' + str(data.get('error'))[:120])
            return res
        except Exception as exc:
            log(f'  thử lại {i + 1}/{tries}: {exc}')
            if i == tries - 1:
                raise
            time.sleep(8 * (i + 1))


def compact(it):
    row = {}
    for k, s in FIELDS.items():
        v = it.get(k)
        if k == 'ngayQDTrungThau' and v:
            v = v[:10]
        if k == 'lastModificationTime' and v:
            v = v[:19]
        if isinstance(v, str):
            v = ' '.join(v.split())
        if v not in (None, ''):
            row[s] = v
    if it.get('isDeleted'):
        row['del'] = 1
    return row


class Cache:
    def __init__(self, d):
        self.d = Path(d) if d else None
        if self.d:
            self.d.mkdir(parents=True, exist_ok=True)

    def path(self, flt, skip, size):
        h = hashlib.md5(json.dumps(flt, sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:10]
        return self.d / f'{h}-{skip}-{size}.json.gz'

    def get(self, flt, skip, size):
        if self.d:
            p = self.path(flt, skip, size)
            if p.exists():
                return json.loads(gzip.decompress(p.read_bytes()))
        return None

    def put(self, flt, skip, size, res):
        if self.d:
            self.path(flt, skip, size).write_bytes(gzip.compress(json.dumps(res, ensure_ascii=False).encode(), 3))


def fetch_partition(flt, cache, rows, offline=False, start=0, stop=None):
    """Tải lần lượt các trang của một bộ lọc tới MAX_DEPTH; trả (tổng theo máy chủ, số dòng mới, đủ chưa)."""
    skip, new, total = start, 0, None
    while True:
        res = cache.get(flt, skip, PAGE_SIZE)
        if res is None:
            if offline:
                return total, new, False
            time.sleep(PAUSE)
            try:
                res = post({'skipCount': skip, 'maxResultCount': PAGE_SIZE, **flt})
            except Exception as exc:
                log(f'  dừng phân vùng {flt} tại skip={skip}: {exc}')
                return total, new, False
            cache.put(flt, skip, PAGE_SIZE, res)
        total = res['totalCount']
        for it in res['items']:
            if it['id'] not in rows:
                rows[it['id']] = compact(it); new += 1
        log(f'  {flt} skip={skip} +{len(res["items"])} tổng={total} kho={len(rows)}')
        skip += PAGE_SIZE
        if not res['items'] or skip >= total:
            return total, new, True
        if stop is not None and skip >= stop:
            return total, new, True
        if skip >= MAX_DEPTH:
            return total, new, False


def load_store():
    rows = {}
    for f in sorted(STORE.glob('awards-*.jsonl.gz')):
        for line in gzip.decompress(f.read_bytes()).decode('utf-8').splitlines():
            if line:
                r = json.loads(line); rows[r['id']] = r
    return rows


def save_store(rows):
    STORE.mkdir(parents=True, exist_ok=True)
    by = defaultdict(list)
    for r in rows.values():
        by[(r.get('d') or '0000-00')[:7]].append(r)
    keep = set()
    for m, rs in by.items():
        f = STORE / f'awards-{m}.jsonl.gz'; keep.add(f.name)
        rs.sort(key=lambda r: r['id'])
        body = ('\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rs) + '\n').encode('utf-8')
        # mtime = 0 để file không đổi byte khi nội dung không đổi
        with open(f, 'wb') as fh, gzip.GzipFile(fileobj=fh, mode='wb', compresslevel=9, mtime=0) as g:
            g.write(body)
    for f in STORE.glob('awards-*.jsonl.gz'):
        if f.name not in keep:
            f.unlink()


def write_state(rows, status, **extra):
    ds = sorted(r['d'] for r in rows.values() if r.get('d'))
    st = {'source': 'Cục Quản lý Dược · công bố kết quả trúng thầu thuốc', 'url': PAGE, 'api': API,
          'checked': dt.datetime.now().astimezone().isoformat(timespec='seconds'), 'status': status,
          'rows': len(rows), 'max_id': max(rows) if rows else None,
          'decision_date_min': ds[0] if ds else None, 'decision_date_max': ds[-1] if ds else None, **extra}
    STORE.mkdir(parents=True, exist_ok=True)
    STATE.write_text(json.dumps(st, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='')
    return st


def backfill(cache, rows, offline, only=None, start=0, stop=None):
    totals = {}
    for g in (only or GROUPS):
        flt = {'tenGoiThuoc': g}
        log(f'== {g}')
        total, new, ok = fetch_partition(flt, cache, rows, offline=offline, start=start, stop=stop)
        totals[g] = total
        have = sum(1 for r in rows.values() if r.get('g') == g)
        if total and have < total and not only:
            log(f'  {g}: có {have}/{total}, chia nhỏ theo dạng bào chế')
            for k, v in SPLITS:
                f2 = {'tenGoiThuoc': g, k: v}
                t2, n2, ok2 = fetch_partition(f2, cache, rows, offline=offline)
                have = sum(1 for r in rows.values() if r.get('g') == g)
                log(f'  {g} + {k}~{v}: tổng {t2}, mới {n2}, có {have}/{total}')
                if have >= total:
                    break
    return totals


def main():
    global PAUSE
    ap = argparse.ArgumentParser()
    ap.add_argument('--backfill', action='store_true')
    ap.add_argument('--from-cache', default='')
    ap.add_argument('--cache', default=str(ROOT / 'data/raw/dav-cache'))
    ap.add_argument('--only', default='', help='chỉ tải các nhóm này (vd "Nhóm 4,Nhóm 5"), chỉ ghi cache, không ghi kho')
    ap.add_argument('--start', type=int, default=0)
    ap.add_argument('--stop', type=int, default=0)
    ap.add_argument('--pause', type=float, default=PAUSE)
    ap.add_argument('--max-pages', type=int, default=300, help='tăng dần: số trang tối đa mỗi lần')
    a = ap.parse_args()
    PAUSE = a.pause
    rows = load_store()
    log(f'kho hiện có {len(rows)} dòng')
    try:
        if a.backfill or a.from_cache:
            cache = Cache(a.from_cache or a.cache)
            if a.only:
                backfill(cache, {}, False, [x.strip() for x in a.only.split(',')], a.start, a.stop or None)
                return
            totals = backfill(cache, rows, offline=bool(a.from_cache))
            total = sum(v or 0 for v in totals.values())
            status = 'ok' if len(rows) >= total > 0 else 'partial'
            save_store(rows)
            st = write_state(rows, status, api_total=total, api_total_by_group=totals)
        else:
            # tăng dần: đọc từ trang đầu (mới nhất) cho tới khi cả trang đã có trong kho
            new, total, skip = 0, None, 0
            for _ in range(a.max_pages):
                time.sleep(PAUSE)
                res = post({'skipCount': skip, 'maxResultCount': PAGE_SIZE})
                total = res['totalCount']
                fresh = [it for it in res['items'] if it['id'] not in rows]
                for it in fresh:
                    rows[it['id']] = compact(it)
                new += len(fresh)
                log(f'  skip={skip}: {len(fresh)}/{len(res["items"])} mới')
                skip += PAGE_SIZE
                if not fresh or not res['items'] or skip >= total:
                    break
            # kho chưa đủ (đang backfill dở): đọc tiếp phần cũ của từng nhóm, mỗi lần tối đa --max-pages trang
            totals = {}
            by_g = Counter(r.get('g') for r in rows.values())
            budget = a.max_pages
            for g in GROUPS:
                res = post({'skipCount': 0, 'maxResultCount': 1, 'tenGoiThuoc': g}); totals[g] = res['totalCount']
                if by_g[g] < totals[g] and budget > 0:
                    start = max(0, by_g[g] - 300)
                    t, n2, ok = fetch_partition({'tenGoiThuoc': g}, Cache(None), rows, start=start, stop=start + budget * PAGE_SIZE)
                    new += n2; budget -= max(1, n2 // PAGE_SIZE)
            if new:
                save_store(rows)
            by_g = Counter(r.get('g') for r in rows.values())
            status = 'ok' if all(by_g[g] >= totals[g] for g in GROUPS) else 'partial'
            st = write_state(rows, status, api_total=sum(totals.values()), api_total_by_group=totals, new_rows=new)
        log(json.dumps(st, ensure_ascii=False))
    except Exception as exc:
        # nguồn lỗi: giữ nguyên kho cũ, chỉ ghi trạng thái
        log(f'LỖI: {exc}; giữ dữ liệu cũ')
        write_state(rows, 'error', error=str(exc)[:300])
        sys.exit(1)


if __name__ == '__main__':
    main()
