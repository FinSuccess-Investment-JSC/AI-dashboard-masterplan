"""Ghi trạng thái job AI tóm tắt vào các mục needsSummary của */journal.json để trang nhật ký hiện tiến độ.

python3 scripts/sector_journal_mark.py start            -> summaryStartedAt = bây giờ, xóa summaryError
python3 scripts/sector_journal_mark.py fail "<lý do>"   -> summaryError = lý do (mục vẫn needsSummary, lượt CI sau thử lại)
In ra số mục đã đổi.
"""
import datetime, glob, json, sys

mode = sys.argv[1]
why = sys.argv[2] if len(sys.argv) > 2 else ""
now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")
n = 0
for p in sorted(glob.glob("*/journal.json")):
    d = json.load(open(p, encoding="utf-8"))
    hit = False
    for e in d.get("entries", []):
        if not e.get("needsSummary"):
            continue
        if mode == "start":
            e["summaryStartedAt"] = now
            e.pop("summaryError", None)
        else:
            e["summaryError"] = why or "job tóm tắt dừng giữa chừng"
            e["summaryFailedAt"] = now
        hit = True
        n += 1
    if hit:
        with open(p, "w", encoding="utf-8") as f:
            f.write(json.dumps(d, ensure_ascii=False, indent=1) + "\n")
print(n)
