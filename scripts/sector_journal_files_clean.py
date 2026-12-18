#!/usr/bin/env python3
"""Dọn inbox/_nhatky/<Ngành>/<id>/ (file + hướng dẫn analyst gửi AI tóm tắt) khi ghi chú đã duyệt hoặc đã xóa.

Nháp và mục chờ tóm tắt được giữ để analyst còn "Tóm tắt lại". Thư mục có commit trong 1 giờ gần đây cũng giữ:
trang tải file lên trước rồi mới lưu ghi chú. Chạy trong job sector-journal-summary.
"""
import json, shutil, subprocess, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main():
    base = ROOT / 'inbox' / '_nhatky'
    for d in sorted(base.glob('*/*')) if base.exists() else []:
        if not d.is_dir():
            continue
        jp = ROOT / d.parent.name / 'journal.json'
        entries = json.loads(jp.read_text(encoding='utf-8')).get('entries', []) if jp.exists() else []
        e = next((x for x in entries if x.get('id') == d.name), None)
        if e and not e.get('deleted') and (e.get('status') == 'draft' or e.get('needsSummary')):
            continue
        ct = subprocess.run(['git', 'log', '-1', '--format=%ct', '--', str(d.relative_to(ROOT))],
                            cwd=ROOT, capture_output=True, text=True).stdout.strip()
        if not ct or time.time() - int(ct) < 3600:
            continue
        shutil.rmtree(d)
        print('Dọn', d.parent.name + '/' + d.name)


if __name__ == '__main__':
    main()
