#!/usr/bin/env python3
"""Dọn inbox/_nhatky/<Ngành>/<id>/ (file + hướng dẫn analyst gửi AI tóm tắt) khi ghi chú đã duyệt hoặc đã xóa,
và file đính kèm <Ngành>/note-files/ không còn ghi chú nào dùng.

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

    # Tài liệu đính kèm cho khách (<Ngành>/note-files/): xóa file không còn ghi chú nào dùng.
    for f in sorted(ROOT.glob('*/note-files/*/*')):
        rel = str(f.relative_to(ROOT))
        jp = ROOT / rel.split('/')[0] / 'journal.json'
        if jp.exists() and any(a.get('f') == rel for e in json.loads(jp.read_text(encoding='utf-8')).get('entries', [])
                               if not e.get('deleted') for a in e.get('attach') or []):
            continue
        ct = subprocess.run(['git', 'log', '-1', '--format=%ct', '--', rel], cwd=ROOT, capture_output=True, text=True).stdout.strip()
        if ct and time.time() - int(ct) >= 3600:
            f.unlink()
            print('Dọn', rel)


if __name__ == '__main__':
    main()
