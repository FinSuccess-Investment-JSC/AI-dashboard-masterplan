"""CLI `python -m competition_engine <lệnh>`. Thông điệp tiếng Việt; exit code != 0 khi lỗi."""
from __future__ import annotations

import argparse
import getpass
import json
import os
import sys
from datetime import date
from pathlib import Path
from typing import Optional

from . import audit, competition, export, imports, pipeline, publish, snapshots
from .db import StoreError, all_rows, connect, loads, one, resolve_competition_id, resolve_db_path, s2date


def _date(text: str) -> date:
    try:
        return date.fromisoformat(text)
    except ValueError as exc:
        raise argparse.ArgumentTypeError(f"Ngày không hợp lệ (cần YYYY-MM-DD): {text}") from exc


def _pct(v) -> str:
    return "-" if v is None else f"{float(v) * 100:.2f}%"


def _parse_map(pairs: list[str], map_file: Optional[str]) -> dict:
    out: dict = {}
    if map_file:
        out.update(json.loads(Path(map_file).read_text(encoding="utf-8")))
    for p in pairs or []:
        if "=" not in p:
            raise StoreError(f"--map cần dạng 'Tên=member_id', nhận '{p}'.")
        k, v = p.rsplit("=", 1)
        out[k.strip()] = v.strip()
    return out


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(prog="python -m competition_engine", description="Cuộc thi chọn cổ phiếu: lưu trữ, import, tính, snapshot, export.")
    p.add_argument("--db", help="Đường dẫn SQLite (mặc định competition_engine/var/competition.db hoặc env COMPETITION_DB).")
    p.add_argument("--actor", default=os.environ.get("COMPETITION_ACTOR") or getpass.getuser() or "cli", help="Người thực hiện (ghi vào audit).")
    sub = p.add_subparsers(dest="cmd", required=True)

    def comp(sp):
        sp.add_argument("-c", "--competition", help="id cuộc thi (bỏ trống nếu DB chỉ có một).")

    sub.add_parser("init-db", help="Tạo/migrate DB.")
    sp = sub.add_parser("create-competition", help="Tạo cuộc thi (năm phải ghi rõ).")
    sp.add_argument("--name", required=True); sp.add_argument("--year", required=True, type=int)
    sp.add_argument("--end-date", required=True, type=_date); sp.add_argument("--start-date", type=_date)
    sp.add_argument("--deadline", type=_date); sp.add_argument("--benchmark", default="VNINDEX")
    sp.add_argument("--timezone", default="Asia/Ho_Chi_Minh"); sp.add_argument("--id"); sp.add_argument("--demo", action="store_true")

    sp = sub.add_parser("update-competition", help="Sửa ngày bắt đầu/hạn nộp/ngày kết thúc (sau đó rules-draft + rules-approve lại)."); comp(sp)
    sp.add_argument("--start-date", type=_date); sp.add_argument("--deadline", type=_date); sp.add_argument("--end-date", type=_date)
    sp.add_argument("--reason", default="")

    sp = sub.add_parser("rules-draft", help="Tạo rule version nháp."); comp(sp)
    sp.add_argument("--set", action="append", default=[], metavar="khóa=giá_trị", help="Ghi đè luật, vd ranking_metric=EXCESS_RETURN_PPT.")
    sp.add_argument("--file", help="JSON luật.")
    sp = sub.add_parser("rules-approve", help="Duyệt rule version."); comp(sp)
    sp.add_argument("--version", required=True, type=int); sp.add_argument("--by", required=True); sp.add_argument("--reason", default="")

    sp = sub.add_parser("import-preview", help="Đọc CSV/XLSX, kiểm tra, KHÔNG ghi pick."); comp(sp)
    sp.add_argument("file"); sp.add_argument("--date-format", help="dmy | mdy | ymd (bắt buộc với ngày mơ hồ).")
    sp.add_argument("--map", action="append", default=[], metavar="Tên=member_id"); sp.add_argument("--map-file")
    sp.add_argument("--create-members-by-name", action="store_true"); sp.add_argument("--rows", action="store_true", help="In chi tiết từng dòng.")
    sp = sub.add_parser("import-review", help="Approve/reject dòng cần review.")
    sp.add_argument("import_id"); sp.add_argument("--row", required=True, type=int)
    g = sp.add_mutually_exclusive_group(required=True); g.add_argument("--approve", action="store_true"); g.add_argument("--reject", action="store_true")
    sp.add_argument("--reason", required=True)
    sp = sub.add_parser("import-commit", help="Ghi pick từ import đã preview (idempotent).")
    sp.add_argument("import_id"); sp.add_argument("--allow-partial", action="store_true")
    sp.add_argument("--date-format"); sp.add_argument("--map", action="append", default=[]); sp.add_argument("--map-file")
    sp.add_argument("--create-members-by-name", action="store_true")
    sp = sub.add_parser("import-reject", help="Bỏ một import chưa commit."); sp.add_argument("import_id"); sp.add_argument("--reason", required=True)

    sp = sub.add_parser("sync", help="Đồng bộ giá/benchmark vào DB (revision bất biến)."); comp(sp)
    sp.add_argument("--provider", choices=["csv", "vnd"], default="csv"); sp.add_argument("--data-dir", help="Thư mục CSV (provider csv).")
    sp.add_argument("--demo", action="store_true", help="CSV có hậu tố _demo (sample/).")
    sp.add_argument("--as-of", type=_date, help="Chặn dữ liệu sau ngày này (mặc định min(hôm nay, end_date)).")
    sp.add_argument("--cache-dir", help="Cache cho provider vnd."); sp.add_argument("--cache-mode", default="off", choices=["off", "write", "prefer", "offline"])

    sp = sub.add_parser("calculate", help="Chạy engine, tạo run mới."); comp(sp); sp.add_argument("--as-of", type=_date)

    sp = sub.add_parser("inspect", help="Xem chi tiết pick/thành viên/run."); comp(sp)
    sp.add_argument("--pick"); sp.add_argument("--member"); sp.add_argument("--run"); sp.add_argument("--json", action="store_true")
    sp = sub.add_parser("pick-status", help="Rút/loại/khôi phục pick (có lý do + audit)."); sp.add_argument("pick_id")
    sp.add_argument("--status", required=True, choices=["WITHDRAWN", "DISQUALIFIED", "NONE"]); sp.add_argument("--reason", required=True)
    sp = sub.add_parser("pick-resolve", help="Ghi nhận xử lý pick PENDING/REVIEW (điều kiện finalize)."); sp.add_argument("pick_id")
    sp.add_argument("--type", default="ACKNOWLEDGE_EXCLUDED"); sp.add_argument("--reason", required=True)

    sp = sub.add_parser("finalize", help="Khóa snapshot official."); comp(sp)
    sp.add_argument("--run"); sp.add_argument("--allow-early", action="store_true"); sp.add_argument("--reason", default="")
    sp.add_argument("--check", action="store_true", help="Chỉ liệt kê điều kiện còn thiếu.")
    sp = sub.add_parser("correct", help="Snapshot thay thế (supersedes) từ run mới."); comp(sp)
    sp.add_argument("--run", required=True); sp.add_argument("--reason", required=True); sp.add_argument("--approved-by", required=True)
    sp = sub.add_parser("verify", help="Kiểm manifest_hash của snapshot."); comp(sp); sp.add_argument("--snapshot")

    sp = sub.add_parser("export", help="Xuất CSV/XLSX/zip."); comp(sp)
    sp.add_argument("--format", choices=["csv", "xlsx", "zip"], default="zip"); sp.add_argument("--out", default="competition_engine/var/exports"); sp.add_argument("--run")
    sp = sub.add_parser("publish", help="Ghi view.json + index.json."); comp(sp)
    sp.add_argument("--out", default=str(pipeline.REPO_ROOT / "data" / "competition"))
    sp.add_argument("--all", action="store_true", help="Mọi cuộc thi (mặc định chỉ cuộc thi được chọn)."); sp.add_argument("--include-real", action="store_true")
    sp.add_argument("--anonymize-names", action="store_true", help="Che danh tính (tên rút gọn, Guest User ẩn, member_id đổi) để publish cuộc thi thật lên site công khai.")

    sub.add_parser("status", help="Tổng quan DB.").add_argument("-c", "--competition")
    sp = sub.add_parser("audit-log", help="Xem audit."); sp.add_argument("--entity-type"); sp.add_argument("--entity-id"); sp.add_argument("--limit", type=int, default=30)
    sp = sub.add_parser("demo", help="Chạy toàn bộ pipeline trên sample/ -> data/competition/demo/ (dữ liệu tổng hợp, demo:true).")
    sp.add_argument("--out", help="Thư mục xuất (mặc định data/competition)."); sp.add_argument("--demo-db", help="DB demo (mặc định var/demo.db, được tạo lại).")
    return p


# ---------------------------------------------------------------- handlers
def _print_import(res: dict, show_rows: bool) -> None:
    s = res["summary"]
    print(f"Import {res['import_id']} ({res['filename']}) - trạng thái {res['status']}")
    print(f"  Tổng {s['total']} dòng: OK {s['OK']}, cần review {s['NEEDS_REVIEW']} (chưa quyết {s['undecided_review']}), lỗi {s['ERROR']}, trùng {s['DUPLICATE']}, đã commit {s['committed']}")
    if s.get("layout") == "survey":
        print(f"  Form khảo sát: {s['source_rows']} dòng nguồn -> {s['picks_generated']} pick sinh ra"
              + (f", {s['unknown_ticker_rows']} mã lạ/thiếu mã (dòng lỗi)" if s["unknown_ticker_rows"] else "") + ".")
    elif s.get("warnings"):
        print(f"  {s['source_rows']} dòng nguồn, {s['picks_generated']} pick.")
    if s.get("warnings"):
        wm = s.get("warning_members", {})
        print("  Cảnh báo (số dòng): " + ", ".join(f"{k} {v}" + (f" ({wm[k]} tên)" if k in wm else "") for k, v in s["warnings"].items()))
    if s.get("ignored_columns"):
        print("  Cột bỏ qua: " + ", ".join(s["ignored_columns"]))
    # dòng không OK, hoặc OK nhưng có cảnh báo riêng (trừ EXCHANGE_UNRESOLVED: dòng nào cũng có khi file không có cột sàn)
    bad = [r for r in res.get("rows", []) if r["row_status"] != "OK" or show_rows or any(i["code"] != "EXCHANGE_UNRESOLVED" for i in r["issues"])]
    for r in bad:
        n = r["normalized"]
        src = f" (nguồn dòng {r['raw']['_src_line']}{', ' + n['external_pick_id'] if n.get('external_pick_id') else ''})" if "_src_line" in r.get("raw", {}) else ""
        print(f"  Dòng {r['row_no']:>3}{src} [{r['row_status']}{'/' + r['decision'] if r['decision'] else ''}] {n.get('member_name') or ''} {n.get('ticker') or ''} {n.get('submission_date') or ''}")
        for i in r["issues"]:
            print(f"        - {i['severity']} {i['code']}: {i['message']}")


def cmd_import_preview(conn, a) -> int:
    cid = resolve_competition_id(conn, a.competition)
    res = imports.preview_import(conn, cid, a.file, date_format=a.date_format, member_map=_parse_map(a.map, a.map_file),
                                 create_members_by_name=a.create_members_by_name, actor=a.actor)
    _print_import(res, a.rows)
    s = res["summary"]
    print("Bước tiếp: " + ("`import-commit " + res["import_id"] + "`." if not (s["ERROR"] or s["undecided_review"]) else
                           "sửa lỗi (date_format/--map/nguồn), `import-review` cho dòng cần review, rồi `import-commit`."))
    return 0


def cmd_calculate(conn, a) -> int:
    cid = resolve_competition_id(conn, a.competition)
    res = snapshots.calculate(conn, cid, a.as_of, actor=a.actor)
    s = res["summary"]
    print(f"Run {res['run_id']}: as-of yêu cầu {res['requested_as_of']}, hiệu lực {res['effective_as_of']} (luật {res['rule_status']}).")
    print(f"  Pick {s.get('picks')}: hợp lệ {s.get('valid')}, stale {s.get('stale_provisional')}, chờ {s.get('pending')}, rà soát {s.get('review_required')}, "
          f"không đủ ĐK {s.get('ineligible')}, loại {s.get('excluded')}; lợi suất TB {_pct(s.get('mean_return'))}.")
    if res["rule_status"] != "APPROVED":
        print("  Lưu ý: luật chưa được duyệt, đây chỉ là kết quả DRAFT.")
    return 0


def cmd_inspect(conn, a) -> int:
    cid = resolve_competition_id(conn, a.competition)
    view = publish.build_view(conn, cid, a.run)
    if a.pick:
        item = next((p for p in view["picks"] if p["pick_id"] == a.pick), None)
        if item is None:
            raise StoreError(f"Run này không có pick '{a.pick}'.")
        item = dict(item, series=view["series"].get(a.pick, []))
        if a.json:
            print(json.dumps(item, ensure_ascii=False, indent=1))
            return 0
        print(f"Pick {item['pick_id']}: {item['member_name']} - {item['ticker']} ({item['exchange'] or '?'}), nộp {item['submission_date']}")
        print(f"  Trạng thái {item['status']} (official: {item['official']}), hạng {item['rank']}, metric {item['metric_value']}")
        print(f"  Vào {item['entry_session']} @ {item['entry_price']} ({item['entry_price_source'] or 'giá đóng cửa'}); {item['entry_reason']}")
        print(f"  Định giá {item['price_session']} @ {item['end_price']}; giữ {item['holding_sessions']} phiên / {item['holding_days']} ngày")
        print(f"  Lợi suất CP {_pct(item['stock_return'])}, benchmark {_pct(item['benchmark_return'])}, vượt trội {item['excess_pp']} điểm %, tương đối {_pct(item['relative_return'])}")
        for f in item["flags"]:
            print(f"  [{f['severity']}] {f['code']}: {f['message']}")
        for k, v in item["unavailable"].items():
            print(f"  Không có {k}: {v}")
        for ev in audit.list_events(conn, "pick", a.pick, 10):
            print(f"  audit {ev['created_at']} {ev['action']} bởi {ev['actor']}: {ev['reason']}")
        return 0
    if a.member:
        item = next((m for m in view["members"] if m["member_id"] == a.member), None)
        if item is None:
            raise StoreError(f"Run này không có thành viên '{a.member}'.")
        print(json.dumps(item, ensure_ascii=False, indent=1) if a.json else
              f"Thành viên {item['member_name']} ({item['member_id']}): hạng {item['rank']}, metric {item['metric_value']}, {item['count_valid']}/{item['count_total']} pick hợp lệ, trạng thái {item['status']}")
        return 0
    r = view["run"]
    print(f"Cuộc thi {view['competition']['name']} [{view['competition']['status']}]{' (DEMO)' if view['demo'] else ''}")
    print(f"  Run {r['run_id']} as-of {r['effective_as_of']} - {'OFFICIAL ' + str(r['snapshot_id']) if r['is_official'] else 'chưa official'}")
    top = [p for p in view["picks"] if p["rank"] is not None][:5]
    for p in top:
        print(f"  #{p['rank']} {p['member_name']} {p['ticker']} {_pct(p['stock_return'])}")
    return 0


def cmd_finalize(conn, a) -> int:
    cid = resolve_competition_id(conn, a.competition)
    if a.check:
        run_id = a.run or (snapshots.latest_run(conn, cid) or {"id": None})["id"]
        if not run_id:
            raise StoreError("Chưa có run thành công.")
        blockers, ack = snapshots.check_finalize(conn, cid, run_id, allow_early=a.allow_early)
        print("Đủ điều kiện finalize." if not blockers else "Chưa đủ điều kiện:")
        for b in blockers:
            print(f"  - [{b['code']}] {b['message']}")
        print(f"  Đã xử lý có lý do: {len(ack)} mục.")
        return 0 if not blockers else 1
    res = snapshots.finalize(conn, cid, a.run, actor=a.actor, allow_early=a.allow_early, reason=a.reason)
    print(f"Đã FINALIZE: snapshot {res['snapshot_id']} (run {res['run_id']}), manifest_hash {res['manifest_hash']}")
    return 0


def cmd_status(conn, a) -> int:
    ids = [a.competition] if a.competition else [c["id"] for c in competition.list_competitions(conn)]
    if not ids:
        print("Chưa có cuộc thi nào (DB: " + resolve_db_path(None) + ").")
        return 0
    for cid in ids:
        c = conn.execute("SELECT * FROM competitions WHERE id = ?", (cid,)).fetchone()
        if c is None:
            raise StoreError(f"Không có cuộc thi '{cid}'.")
        n = lambda sql: conn.execute(sql, (cid,)).fetchone()[0]  # noqa: E731
        print(f"{c['id']}: {c['name']} ({c['year']}) [{c['status']}]{' DEMO' if c['demo'] else ''}, kết thúc {c['end_date']}, benchmark {c['benchmark_id']}")
        print(f"  Thành viên {n('SELECT COUNT(DISTINCT member_id) FROM picks WHERE competition_id = ?')}, pick {n('SELECT COUNT(*) FROM picks WHERE competition_id = ?')}, "
              f"import {n('SELECT COUNT(*) FROM imports WHERE competition_id = ?')}, data revision {n('SELECT COUNT(*) FROM data_revisions WHERE competition_id = ?')}, "
              f"run {n('SELECT COUNT(*) FROM calculation_runs WHERE competition_id = ?')}, snapshot {n('SELECT COUNT(*) FROM official_snapshots WHERE competition_id = ?')}")
    return 0


def main(argv: Optional[list[str]] = None) -> int:
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):  # pragma: no cover
            pass
    parser = build_parser()
    a = parser.parse_args(argv)
    try:
        if a.cmd == "demo":
            res = pipeline.run_demo(a.out, a.demo_db)
            for line in res["log"]:
                print(line)
            for w in res["publish"]["written"]:
                print(f"Đã ghi {w['path']}" + ("" if w["changed"] else " (không đổi)"))
            print("Dữ liệu DEMO tổng hợp (demo:true), không phải kết quả thật.")
            return 0
        conn = connect(a.db)
        try:
            if a.cmd == "init-db":
                from .db import schema_version
                print(f"DB sẵn sàng: {resolve_db_path(a.db)} (schema v{schema_version(conn)}).")
            elif a.cmd == "create-competition":
                cid = competition.create_competition(conn, name=a.name, year=a.year, end_date=a.end_date, start_date=a.start_date,
                                                     submission_deadline=a.deadline, benchmark_id=a.benchmark, timezone=a.timezone,
                                                     competition_id=a.id, demo=a.demo, actor=a.actor)
                print(f"Cuộc thi '{cid}' sẵn sàng (DRAFT). Bước tiếp: rules-draft, rules-approve, import-preview.")
            elif a.cmd == "update-competition":
                cid = resolve_competition_id(conn, a.competition)
                res = competition.update_competition_dates(conn, cid, start_date=a.start_date, submission_deadline=a.deadline,
                                                           end_date=a.end_date, actor=a.actor, reason=a.reason)
                print((f"Đã sửa ngày của '{cid}': bắt đầu={res['start_date']}, hạn nộp={res['submission_deadline']}, kết thúc={res['end_date']}. "
                       "Thể lệ đã duyệt không tự đổi: chạy rules-draft (--set ... giữ các luật cũ) rồi rules-approve." if res["changed"] else "Không có thay đổi."))
            elif a.cmd == "rules-draft":
                cid = resolve_competition_id(conn, a.competition)
                over = competition.parse_overrides(a.set)
                if a.file:
                    over = {**json.loads(Path(a.file).read_text(encoding="utf-8")), **over}
                v = competition.draft_rules(conn, cid, over, actor=a.actor)
                print(f"Rule version v{v} (DRAFT) của '{cid}'. Duyệt: rules-approve --version {v} --by <tên>.")
            elif a.cmd == "rules-approve":
                cid = resolve_competition_id(conn, a.competition)
                competition.approve_rules(conn, cid, a.version, a.by, a.reason)
                print(f"Đã duyệt rule v{a.version} của '{cid}' bởi {a.by}.")
            elif a.cmd == "import-preview":
                return cmd_import_preview(conn, a)
            elif a.cmd == "import-review":
                imports.decide_row(conn, a.import_id, a.row, "APPROVED" if a.approve else "REJECTED", a.reason, actor=a.actor)
                print(f"Dòng {a.row} của {a.import_id}: {'APPROVED' if a.approve else 'REJECTED'}.")
            elif a.cmd == "import-commit":
                res = imports.commit_import(conn, a.import_id, allow_partial=a.allow_partial, actor=a.actor, date_format=a.date_format,
                                            member_map=_parse_map(a.map, a.map_file), create_members_by_name=a.create_members_by_name)
                print(("Import đã commit trước đó, không có gì mới." if res["already_committed"] else f"Đã tạo {res['picks_created']} pick.") +
                      (f" Còn {res['unresolved_rows']} dòng chưa xử lý." if res["unresolved_rows"] else ""))
            elif a.cmd == "import-reject":
                imports.reject_import(conn, a.import_id, a.reason, actor=a.actor)
                print(f"Đã reject import {a.import_id}.")
            elif a.cmd == "sync":
                cid = resolve_competition_id(conn, a.competition)
                kw = {}
                if a.provider == "vnd":
                    kw = {"cache_dir": a.cache_dir, "cache_mode": a.cache_mode}
                provider = pipeline.make_provider(a.provider, data_dir=a.data_dir or (pipeline.SAMPLE_DIR if a.demo else None), demo=a.demo, **kw)
                res = pipeline.sync_competition(conn, cid, provider, as_of=a.as_of, actor=a.actor)
                print(f"Sync {a.provider}: revision {res['revision_id']} ({'mới' if res['created'] else 'không đổi'}); vấn đề dữ liệu: "
                      f"{res['issues']['error']} lỗi, {res['issues']['warning']} cảnh báo.")
            elif a.cmd == "calculate":
                return cmd_calculate(conn, a)
            elif a.cmd == "inspect":
                return cmd_inspect(conn, a)
            elif a.cmd == "pick-status":
                audit.set_pick_status(conn, a.pick_id, None if a.status == "NONE" else a.status, a.actor, a.reason)
                print(f"Pick {a.pick_id}: {a.status}.")
            elif a.cmd == "pick-resolve":
                rid = audit.add_resolution(conn, a.pick_id, a.type, a.actor, a.reason)
                print(f"Đã ghi xử lý {rid} cho pick {a.pick_id}.")
            elif a.cmd == "finalize":
                return cmd_finalize(conn, a)
            elif a.cmd == "correct":
                cid = resolve_competition_id(conn, a.competition)
                res = snapshots.correct(conn, cid, a.run, actor=a.actor, reason=a.reason, approved_by=a.approved_by)
                print(f"Snapshot mới {res['snapshot_id']} thay {res['supersedes_id']} (giữ bản cũ). Khác biệt: "
                      f"{len(res['diff']['picks_changed'])} pick, {len(res['diff']['members_changed'])} thành viên.")
            elif a.cmd == "verify":
                cid = resolve_competition_id(conn, a.competition)
                snap = a.snapshot or (snapshots.current_snapshot(conn, cid) or {"id": None})["id"]
                if not snap:
                    raise StoreError("Chưa có snapshot official.")
                res = snapshots.verify_snapshot(conn, snap)
                print(f"Snapshot {snap}: {'KHỚP' if res['ok'] else 'LỆCH'} (hash {res['hash_ok']}, nội dung {res['content_matches_run']}).")
                return 0 if res["ok"] else 1
            elif a.cmd == "export":
                cid = resolve_competition_id(conn, a.competition)
                res = export.export_competition(conn, cid, a.out, a.format, a.run)
                print(f"Đã xuất {a.format} từ run {res['run_id']} ({res['label']}):")
                for p in res["paths"]:
                    print("  " + p)
            elif a.cmd == "publish":
                ids = None if a.all else [resolve_competition_id(conn, a.competition)]
                res = publish.publish(conn, a.out, ids, include_real=a.include_real, anonymize=a.anonymize_names)
                for w in res["written"]:
                    print(f"Đã ghi {w['path']}" + ("" if w["changed"] else " (không đổi)"))
                for s in res["skipped"]:
                    print(f"Bỏ qua {s['id']}: {s['reason']}")
                if not res["written"]:
                    return 1
            elif a.cmd == "status":
                return cmd_status(conn, a)
            elif a.cmd == "audit-log":
                for ev in reversed(audit.list_events(conn, a.entity_type, a.entity_id, a.limit)):
                    print(f"{ev['created_at']} {ev['actor']} {ev['entity_type']}:{ev['entity_id']} {ev['action']} {ev['reason']}")
        finally:
            conn.close()
        return 0
    except StoreError as exc:
        print(f"Lỗi: {exc}", file=sys.stderr)
        return 1
    except (OSError, ValueError, KeyError) as exc:
        print(f"Lỗi: {type(exc).__name__}: {exc}", file=sys.stderr)
        return 1
    except Exception as exc:  # noqa: BLE001 - lỗi từ provider/engine
        print(f"Lỗi: {type(exc).__name__}: {exc}", file=sys.stderr)
        return 1
