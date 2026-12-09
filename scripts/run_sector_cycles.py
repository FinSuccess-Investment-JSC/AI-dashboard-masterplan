#!/usr/bin/env python3
"""Chạy lại toàn bộ tab Chu kỳ ngành: build dữ liệu -> tải giá -> backtest, từng ngành độc lập.
Lỗi ngành nào thì khôi phục file cũ của ngành đó (không ghi đè dữ liệu hợp lệ bằng dữ liệu hỏng/trống). Idempotent.
Dùng: python scripts/run_sector_cycles.py [key ...]   (không tham số = mọi cấu hình trong scripts/cycle_configs)"""
import glob, os, shutil, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('PYTHONUTF8', '1')


def run(args, timeout):
    try:
        return subprocess.run([sys.executable, *args], cwd=ROOT, timeout=timeout).returncode
    except subprocess.TimeoutExpired:
        return 124


def main(keys):
    cfg = sorted(os.path.splitext(os.path.basename(p))[0] for p in glob.glob(os.path.join(ROOT, 'scripts', 'cycle_configs', '*.py')) if not os.path.basename(p).startswith('_'))
    keys = keys or cfg
    bad = []
    for k in keys:
        files = glob.glob(os.path.join(ROOT, 'data', 'cycle', k + '.*')) + glob.glob(os.path.join(ROOT, 'data', 'cycle', k + '-research.*'))
        bak = tempfile.mkdtemp(prefix='cy_')
        for f in files:
            shutil.copy2(f, bak)
        ok = run(['scripts/sector_cycle_build.py', k], 600) == 0
        if ok:
            run(['scripts/fetch_cycle_market.py', k], 900)  # lỗi tải giá: giữ market.json cũ, backtest vẫn chạy trên bản cũ
            ok = run(['scripts/sector_cycle_research.py', k], 900) == 0
        if not ok:
            bad.append(k)
            for f in os.listdir(bak):
                shutil.copy2(os.path.join(bak, f), os.path.join(ROOT, 'data', 'cycle', f))
            print(f'::warning::sector cycle {k} lỗi; giữ data/cycle/{k}* cũ')
        shutil.rmtree(bak, ignore_errors=True)
    print('xong', len(keys) - len(bad), '/', len(keys), 'lỗi:', bad)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
