# -*- coding: utf-8 -*-
"""Pytest cho pipeline electricity_consumption. Fixture chỉ nằm trong file này, ghi vào thư mục tạm,
KHÔNG đụng data/ production.   Chạy: python -m pytest tests/test_electricity_consumption.py"""
import datetime as dt
import json
import os
import sys

import pytest

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(ROOT, "scripts"))

from electricity_consumption import bundle as bundle_mod  # noqa: E402
from electricity_consumption import build as build_mod  # noqa: E402
from electricity_consumption import units  # noqa: E402
from electricity_consumption.common import GROUP_SEGMENTS, Paths, month_end  # noqa: E402
from electricity_consumption.geography import Geography  # noqa: E402
from electricity_consumption.qc import QC  # noqa: E402
from electricity_consumption.sources.base import ArticleRef, Document, IndexPage  # noqa: E402
from electricity_consumption.sources.evn_news import EvnNewsAdapter, detect_period, parse_vn_number  # noqa: E402
from electricity_consumption.validate import validate_record  # noqa: E402


# ----------------------------------------------------------------- helpers
def rec(geo="EVNNPC", seg="TOTAL", y=2025, m=1, val=100.0, freq="MONTHLY", ptype="SINGLE_PERIOD", metric="VOLUME",
        pub="2026-11-05", unit=None, status="ACTUAL", scope="S1", label=None, retrieved="2026-12-07T10:00:00+07:00",
        rev=1, quarter=None):
    if freq == "MONTHLY":
        a, b = dt.date(y, m, 1), month_end(y, m)
    elif freq == "QUARTERLY":
        q = quarter or m
        a, b = dt.date(y, 3 * q - 2, 1), month_end(y, 3 * q)
    else:
        a, b = dt.date(y, 1, 1), dt.date(y, 12, 31)
    if ptype == "YTD":
        a = dt.date(y, 1, 1)
    unit = unit or ("GWh" if metric == "VOLUME" else "%")
    return {
        "id": f"{geo}|{seg}|{freq}|{a.isoformat()}|{ptype}|{metric}|{pub}",
        "period_start": a.isoformat(), "period_end": b.isoformat(), "frequency": freq, "period_type": ptype,
        "geography_id": geo, "geography_name": geo, "geography_type": "UTILITY", "geography_scope_version": scope,
        "customer_segment_original": label or seg, "customer_segment_id": seg, "metric_type": metric,
        "original_value": val, "original_unit": unit, "normalized_value": None, "normalized_unit": None,
        "data_status": status, "publication_date": pub, "source_organization": "TEST", "source_document": "Tài liệu thử",
        "source_url": "https://example.test/doc", "source_page": 1, "source_quote": "dòng gốc thử",
        "retrieved_at": retrieved, "revision_id": rev,
    }


def run(tmp_path, records, geography=None, prior_revisions=None):
    paths = Paths.under(str(tmp_path))
    os.makedirs(paths.raw_dir, exist_ok=True)
    with open(os.path.join(paths.raw_dir, "test.json"), "w", encoding="utf-8") as f:
        json.dump({"source_key": "test", "schema": 1, "records": records}, f, ensure_ascii=False)
    if geography is not None:
        with open(paths.geography, "w", encoding="utf-8") as f:
            json.dump(geography, f, ensure_ascii=False)
    if prior_revisions is not None:
        with open(paths.revisions, "w", encoding="utf-8") as f:
            json.dump(prior_revisions, f)
    qc = QC()
    res = build_mod.compute(paths, qc, "2026-12-07T10:00:00+07:00")
    return res, qc, paths


def pt(res, geo="EVNNPC", seg="TOTAL", period="2026-01", freq="MONTHLY", scope=None):
    for p in res["points"]:
        if (p["geography_id"], p["customer_segment_id"], p["period"], p["frequency"]) == (geo, seg, period, freq) \
                and (scope is None or p["geography_scope_version"] == scope):
            return p
    return None


def two_years(seg="TOTAL", base=100.0, growth=1.10, geo="EVNNPC", scope="S1", y0=2025, months=range(1, 13)):
    out = []
    for m in months:
        out.append(rec(geo, seg, y0, m, base + m, scope=scope))
        out.append(rec(geo, seg, y0 + 1, m, (base + m) * growth, scope=scope))
    return out


# ------------------------------------------------------------------- đơn vị
@pytest.mark.parametrize("unit,val,gwh", [("GWh", 5, 5), ("triệu kWh", 6123.4, 6123.4), ("tỷ kWh", 287.51, 287510.0),
                                          ("MWh", 2500, 2.5), ("kWh", 3e6, 3.0), ("TWh", 1, 1000.0),
                                          ("Triệu kWh", 1, 1), ("tỉ kWh".replace("ỉ", "ỷ"), 1, 1000.0)])
def test_unit_normalization(unit, val, gwh):
    nv, nu = units.normalize_value("VOLUME", val, unit)
    assert nu == "GWh" and nv == pytest.approx(gwh)


def test_unit_annotation_in_parentheses_is_ignored():
    nv, nu = units.normalize_value("VOLUME", 5851.0, "triệu kWh (nguồn ghi dạng N tỷ M triệu kWh)")
    assert nv == pytest.approx(5851.0) and nu == "GWh"


def test_unknown_unit_rejected():
    with pytest.raises(ValueError):
        units.normalize_value("VOLUME", 5, "tấn than")
    with pytest.raises(ValueError):
        units.normalize_value("YOY_GROWTH", 5, "GWh")


# ----------------------------------------------------------------- validate
def test_validate_rejects_missing_source_and_bad_unit_and_null_value():
    geo = Geography([])
    bad = rec(); bad["source_url"] = None
    assert validate_record(bad, geo)[0] is None
    bad = rec(); bad["source_quote"] = ""
    assert validate_record(bad, geo)[0] is None
    bad = rec(unit="tấn")
    assert validate_record(bad, geo)[0] is None
    bad = rec(val=None)
    r, errs, _ = validate_record(bad, geo)
    assert r is None and any("original_value" in e for e in errs)
    bad = rec(); bad["period_end"] = "2025-01-30"
    assert validate_record(bad, geo)[0] is None
    bad = rec(val=300000.0, unit="GWh")      # nghi sai đơn vị: 300 TWh một tháng
    assert validate_record(bad, geo)[0] is None
    ok, errs, _ = validate_record(rec(val=6123.4, unit="triệu kWh"), geo)
    assert ok and ok["normalized_value"] == pytest.approx(6123.4) and ok["normalized_unit"] == "GWh"


def test_rejected_never_reach_production(tmp_path):
    bad = rec(y=2025, m=2); bad["source_quote"] = None
    res, qc, _ = run(tmp_path, [rec(y=2025, m=1), bad])
    assert pt(res, period="2025-01") is not None and pt(res, period="2025-02") is None
    assert len(qc.rejected) == 1 and qc.stats["records_rejected"] == 1


# ----------------------------------------------------------- YoY / MoM / rolling
def test_yoy_mom_gpd_rolling(tmp_path):
    res, _, _ = run(tmp_path, two_years())
    p = pt(res, period="2026-03")
    assert p["consumption_gwh"] == pytest.approx(103 * 1.1)
    assert p["yoy_pct"] == pytest.approx(10.0)
    assert p["mom_pct"] == pytest.approx((103 * 1.1) / (102 * 1.1) * 100 - 100, abs=1e-3)
    assert p["consumption_gwh_per_day"] == pytest.approx(103 * 1.1 / 31, abs=1e-3)
    assert p["rolling_3m_yoy_pct"] == pytest.approx(10.0)
    expect = sum(100 + m for m in range(4, 13)) + sum((100 + m) * 1.1 for m in range(1, 4))
    assert p["rolling_12m_gwh"] == pytest.approx(expect, abs=1e-2)
    assert pt(res, period="2025-06")["rolling_12m_gwh"] is None      # mới có 6 tháng
    p12 = pt(res, period="2026-12")
    assert p12["rolling_12m_gwh"] == pytest.approx(sum((100 + m) * 1.1 for m in range(1, 13)), abs=1e-2)
    assert pt(res, period="2025-03")["yoy_pct"] is None      # không có năm trước → null, không 0
    assert pt(res, period="2025-01")["mom_pct"] is None


def test_missing_component_gives_null_not_zero(tmp_path):
    recs = two_years()
    recs = [x for x in recs if not (x["period_start"] == "2026-02-01")]   # thiếu tháng 2/2026
    res, _, _ = run(tmp_path, recs)
    assert pt(res, period="2026-02") is None
    p = pt(res, period="2026-03")
    assert p["mom_pct"] is None and p["rolling_3m_yoy_pct"] is None and p["yoy_pct"] == pytest.approx(10.0)
    for x in res["points"]:
        assert x["consumption_gwh"] != 0


def test_no_chain_across_scope_version(tmp_path):
    recs = [rec(y=2025, m=m, val=100 + m, scope="OLD") for m in range(1, 13)]
    recs += [rec(y=2026, m=m, val=200 + m, scope="NEW") for m in range(1, 13)]
    res, qc, _ = run(tmp_path, recs)
    p = pt(res, period="2026-01", scope="NEW")
    assert p["yoy_pct"] is None and p["rolling_12m_gwh"] is None
    # r12 của NEW chỉ gồm 12 tháng của chính scope NEW, không lẫn OLD
    p12 = pt(res, period="2026-12", scope="NEW")
    assert p12["rolling_12m_gwh"] == pytest.approx(sum(200 + m for m in range(1, 13)))
    assert pt(res, period="2026-06", scope="NEW")["rolling_12m_gwh"] is None
    assert any("scope_version" in i["msg"] for i in qc.issues if i["cat"] == "scope")


def test_rolling12_inside_one_scope(tmp_path):
    recs = [rec(y=2026, m=m, val=100.0, scope="NEW") for m in range(1, 13)]
    res, _, _ = run(tmp_path, recs)
    assert pt(res, period="2026-12")["rolling_12m_gwh"] == pytest.approx(1200.0)


# --------------------------------------------------------------------- lũy kế
def test_ytd_subtraction_and_first_month(tmp_path):
    recs = [rec(y=2026, m=1, val=100, ptype="YTD"), rec(y=2026, m=2, val=230, ptype="YTD"),
            rec(y=2026, m=3, val=380, ptype="YTD")]
    res, _, _ = run(tmp_path, recs)
    assert pt(res, period="2026-01")["consumption_gwh"] == pytest.approx(100)
    p2 = pt(res, period="2026-02")
    assert p2["consumption_gwh"] == pytest.approx(130) and p2["data_status"] == "DERIVED"
    assert p2["calculation_method"].startswith("DERIVED_FROM_YTD")
    assert pt(res, period="2026-03")["consumption_gwh"] == pytest.approx(150)


def test_ytd_missing_previous_is_blank_not_split(tmp_path):
    recs = [rec(y=2026, m=1, val=100, ptype="YTD"), rec(y=2026, m=3, val=380, ptype="YTD")]
    res, _, _ = run(tmp_path, recs)
    assert pt(res, period="2026-02") is None and pt(res, period="2026-03") is None
    assert pt(res, period="2026-01") is not None


def test_ytd_decrease_or_label_change_not_derived(tmp_path):
    res, qc, _ = run(tmp_path, [rec(y=2026, m=1, val=100, ptype="YTD"), rec(y=2026, m=2, val=90, ptype="YTD")])
    assert pt(res, period="2026-02") is None and qc.count("error", "ytd") == 1
    seg = "INDUSTRY_CONSTRUCTION"
    res, qc, _ = run(tmp_path / "b", [rec(seg=seg, y=2026, m=1, val=100, ptype="YTD", label="Công nghiệp"),
                                      rec(seg=seg, y=2026, m=2, val=250, ptype="YTD", label="Công nghiệp - xây dựng")])
    assert pt(res, seg=seg, period="2026-02") is None


def test_ytd_with_unreconciled_revision_not_derived(tmp_path):
    recs = [rec(y=2026, m=1, val=100, ptype="YTD", pub="2026-02-05"),
            rec(y=2026, m=2, val=250, ptype="YTD", pub="2026-03-05"),
            rec(y=2026, m=1, val=104, ptype="YTD", pub="2026-04-05")]     # số tháng 1 bị điều chỉnh
    res, qc, _ = run(tmp_path, recs)
    assert pt(res, period="2026-02") is None
    assert any("điều chỉnh" in i["msg"] for i in qc.issues if i["cat"] == "ytd")


def test_ytd_revision_within_rounding_still_derives_with_flag(tmp_path):
    recs = [rec(y=2026, m=1, val=100000, ptype="YTD", pub="2026-02-05"),
            rec(y=2026, m=2, val=230000, ptype="YTD", pub="2026-03-05"),
            rec(y=2026, m=1, val=100010, ptype="YTD", pub="2026-04-05")]     # lệch 10 GWh trên 100.000 (0,01%)
    res, _, _ = run(tmp_path, recs)
    p = pt(res, period="2026-02")
    assert p["consumption_gwh"] == pytest.approx(230000 - 100010)
    assert "YTD_REVISION_WITHIN_ROUNDING" in p["calculation_method"]


def test_ytd_total_ignores_label_wording(tmp_path):
    recs = [rec(y=2026, m=1, val=100, ptype="YTD", label="Tổng điện thương phẩm"),
            rec(y=2026, m=2, val=250, ptype="YTD", label="Tổng thương phẩm theo thành phần")]
    res, _, _ = run(tmp_path, recs)
    assert pt(res, period="2026-02")["consumption_gwh"] == pytest.approx(150)


def test_direct_monthly_wins_over_derived(tmp_path):
    recs = [rec(y=2026, m=1, val=100, ptype="YTD"), rec(y=2026, m=2, val=230, ptype="YTD"),
            rec(y=2026, m=2, val=135)]
    res, qc, _ = run(tmp_path, recs)
    assert pt(res, period="2026-02")["consumption_gwh"] == pytest.approx(135)
    assert qc.count("warning", "derive_conflict") == 1


# ------------------------------------------------------------------------ quý
def test_quarter_is_sum_of_three_months_else_published(tmp_path):
    recs = [rec(y=2026, m=m, val=100.0 * m) for m in (1, 2, 3)]
    recs.append(rec(y=2026, freq="QUARTERLY", quarter=1, val=999.0))       # số quý công bố lệch
    recs += [rec(y=2026, m=4, val=50.0), rec(y=2026, m=5, val=60.0)]       # quý 2 thiếu tháng 6
    recs.append(rec(y=2026, freq="QUARTERLY", quarter=2, val=170.0))
    recs += [rec(y=2026, m=7, val=10.0), rec(y=2026, m=8, val=10.0)]       # quý 3 thiếu tháng, không có số quý
    res, qc, _ = run(tmp_path, recs)
    q1 = pt(res, period="2026-Q1", freq="QUARTERLY")
    assert q1["consumption_gwh"] == pytest.approx(600.0) and q1["calculation_method"].startswith("SUM_OF_MONTHS")
    assert qc.count("warning", "derive_conflict") == 1
    q2 = pt(res, period="2026-Q2", freq="QUARTERLY")
    assert q2["consumption_gwh"] == pytest.approx(170.0) and q2["data_status"] == "ACTUAL"
    assert pt(res, period="2026-Q3", freq="QUARTERLY") is None


def test_quarter_yoy_and_qoq(tmp_path):
    recs = []
    for q in (1, 2):
        recs.append(rec(y=2025, freq="QUARTERLY", quarter=q, val=300.0 * q))
        recs.append(rec(y=2026, freq="QUARTERLY", quarter=q, val=330.0 * q))
    res, _, _ = run(tmp_path, recs)
    p = pt(res, period="2026-Q2", freq="QUARTERLY")
    assert p["yoy_pct"] == pytest.approx(10.0) and p["qoq_pct"] == pytest.approx(100.0)
    assert p["mom_pct"] is None


# --------------------------------------------------- tỷ trọng / đóng góp
def groups_dataset(prev, cur, other_cur=None):
    """prev/cur: dict seg→GWh cho T1/2025 và T1/2026; TOTAL = tổng."""
    recs = []
    for y, d in ((2025, prev), (2026, cur)):
        for s, v in d.items():
            recs.append(rec(seg=s, y=y, m=1, val=v))
        recs.append(rec(seg="TOTAL", y=y, m=1, val=sum(d.values())))
    return recs


PREV = {"INDUSTRY_CONSTRUCTION": 600.0, "RESIDENTIAL_ADMIN": 250.0, "COMMERCIAL_SERVICES": 70.0,
        "AGRICULTURE": 30.0, "OTHER": 50.0}
CUR = {"INDUSTRY_CONSTRUCTION": 690.0, "RESIDENTIAL_ADMIN": 270.0, "COMMERCIAL_SERVICES": 77.0,
       "AGRICULTURE": 31.0, "OTHER": 52.0}


def test_share_and_contribution_sum_equals_total_growth(tmp_path):
    res, qc, _ = run(tmp_path, groups_dataset(PREV, CUR))
    tot = pt(res, period="2026-01")
    assert tot["yoy_pct"] == pytest.approx((sum(CUR.values()) / sum(PREV.values()) - 1) * 100, abs=1e-3)
    ind = pt(res, seg="INDUSTRY_CONSTRUCTION", period="2026-01")
    assert ind["share_pct"] == pytest.approx(690 / sum(CUR.values()) * 100, abs=1e-3)
    assert ind["absolute_contribution_gwh"] == pytest.approx(90.0)
    assert ind["contribution_pp"] == pytest.approx(90 / sum(PREV.values()) * 100, abs=1e-3)
    s = sum(pt(res, seg=g, period="2026-01")["contribution_pp"] for g in GROUP_SEGMENTS)
    assert s == pytest.approx(tot["yoy_pct"], abs=1e-2)
    assert tot["contribution_pp"] == pytest.approx(tot["yoy_pct"])
    assert qc.count("error", "contribution") == 0


def test_contribution_withheld_unless_five_groups(tmp_path):
    recs = [x for x in groups_dataset(PREV, CUR) if x["customer_segment_id"] != "OTHER"]
    recs.append(rec(seg="TOTAL", y=2026, m=1, val=sum(CUR.values()), pub="2026-11-06"))   # TOTAL vẫn đủ
    res, _, _ = run(tmp_path, recs)
    p = pt(res, seg="INDUSTRY_CONSTRUCTION", period="2026-01")
    assert p["absolute_contribution_gwh"] is None and p["contribution_pp"] is None
    assert p["share_pct"] is not None            # tỷ trọng vẫn có vì TOTAL cùng kỳ tương thích


def test_contribution_not_reconciled_is_withheld_and_flagged(tmp_path):
    recs = groups_dataset(PREV, CUR)
    for x in recs:       # TOTAL 2026 lệch 40 GWh so với tổng nhóm
        if x["customer_segment_id"] == "TOTAL" and x["period_start"].startswith("2026"):
            x["original_value"] += 40
    res, qc, _ = run(tmp_path, recs)
    assert pt(res, seg="INDUSTRY_CONSTRUCTION", period="2026-01")["contribution_pp"] is None
    assert qc.count("error", "contribution") == 1
    assert qc.count("warning", "group_sum_vs_total") >= 1


def test_contribution_rounding_difference_is_flagged(tmp_path):
    recs = groups_dataset(PREV, CUR)
    for x in recs:
        if x["customer_segment_id"] == "TOTAL" and x["period_start"].startswith("2026"):
            x["original_value"] += 0.4
    res, qc, _ = run(tmp_path, recs)
    p = pt(res, seg="INDUSTRY_CONSTRUCTION", period="2026-01")
    assert p["contribution_pp"] is not None and "CONTRIB_ROUNDING_DIFF" in p["calculation_method"]


# ---------------------------------------------------- YoY công bố / chỉ tăng trưởng
def test_published_growth_only_and_comparison(tmp_path):
    recs = two_years()
    recs.append(rec(y=2026, m=5, metric="YOY_GROWTH", val=10.0))        # chỉ có YoY, không có sản lượng
    recs.append(rec(y=2026, m=3, metric="YOY_GROWTH", val=14.0))        # công bố lệch tự tính (10%)
    res, qc, _ = run(tmp_path, recs)
    assert pt(res, period="2026-05")["consumption_gwh"] is not None     # có sản lượng nên yoy tự tính, không dùng số công bố
    recs2 = [rec(y=2026, m=7, metric="YOY_GROWTH", val=8.0)]
    res2, _, _ = run(tmp_path / "x", recs2)
    p = pt(res2, period="2026-07")
    assert p["consumption_gwh"] is None and p["yoy_pct"] == 8.0 and p["completeness_status"] == "PUBLISHED_GROWTH_ONLY"
    assert pt(res, period="2026-03")["yoy_pct"] == pytest.approx(10.0)      # ưu tiên số tự tính
    assert qc.count("warning", "yoy_published_vs_computed") == 1


def test_share_only_does_not_create_volume(tmp_path):
    res, _, _ = run(tmp_path, [rec(seg="INDUSTRY_CONSTRUCTION", y=2026, m=1, metric="SHARE", val=55.0)])
    p = pt(res, seg="INDUSTRY_CONSTRUCTION", period="2026-01")
    assert p["consumption_gwh"] is None and p["share_pct"] == 55.0


# ------------------------------------------------------------------- revision
def test_revision_keeps_both_numbers_and_uses_latest(tmp_path):
    recs = [rec(y=2026, m=1, val=100.0, pub="2026-02-05"), rec(y=2026, m=1, val=104.0, pub="2026-05-05")]
    res, qc, _ = run(tmp_path, recs)
    assert pt(res, period="2026-01")["consumption_gwh"] == pytest.approx(104.0)
    keys = res["rev_doc"]["keys"]
    k = next(iter(keys))
    vals = sorted(v["normalized_value"] for v in keys[k]["versions"])
    assert vals == [100.0, 104.0] and keys[k]["changed"] is True
    assert qc.stats["keys_with_revision"] == 1


def test_old_revision_survives_when_raw_drops_it(tmp_path):
    recs = [rec(y=2026, m=1, val=100.0, pub="2026-02-05"), rec(y=2026, m=1, val=104.0, pub="2026-05-05")]
    res, _, paths = run(tmp_path, recs)
    with open(paths.revisions, "w", encoding="utf-8") as f:
        json.dump(res["rev_doc"], f)
    # lượt sau: raw chỉ còn số mới
    res2, _, _ = run(tmp_path, [rec(y=2026, m=1, val=104.0, pub="2026-05-05")], prior_revisions=res["rev_doc"])
    k = next(iter(res2["rev_doc"]["keys"]))
    versions = res2["rev_doc"]["keys"][k]["versions"]
    assert sorted(v["normalized_value"] for v in versions) == [100.0, 104.0]
    assert [v["in_raw"] for v in versions if v["normalized_value"] == 100.0] == [False]


def test_identical_duplicates_dropped_conflict_flagged(tmp_path):
    a = rec(y=2026, m=1, val=100.0)
    b = dict(a)
    c = rec(y=2026, m=1, val=111.0)      # cùng id khác số
    res, qc, _ = run(tmp_path, [a, b, c])
    assert qc.stats["records_duplicate_dropped"] == 1
    assert qc.count("error", "duplicate_source") == 1


# ----------------------------------------------------------------- TRACKED_SUM
def test_tracked_sum_only_when_all_five_units(tmp_path):
    units5 = ["EVNNPC", "EVNSPC", "EVNCPC", "EVNHCMC", "EVNHANOI"]
    recs = [rec(geo=g, y=2026, m=1, val=100.0 * (i + 1)) for i, g in enumerate(units5)]
    res, _, _ = run(tmp_path, recs)
    p = pt(res, geo="TRACKED_SUM", period="2026-01")
    assert p["consumption_gwh"] == pytest.approx(1500.0) and p["data_status"] == "DERIVED"
    assert p["calculation_method"].startswith("TRACKED_SUM")
    res2, _, _ = run(tmp_path / "y", recs[:4])
    assert pt(res2, geo="TRACKED_SUM", period="2026-01") is None
    assert not any(s["geo"] == "TRACKED_SUM" for s in res2["bundle"]["series"])
    # VN không được tổng hợp từ các tổng công ty
    assert pt(res, geo="VN", period="2026-01") is None and pt(res, geo="EVN", period="2026-01") is None


def test_tracked_sum_blocked_by_overlap(tmp_path):
    units5 = ["EVNNPC", "EVNSPC", "EVNCPC", "EVNHCMC", "EVNHANOI"]
    geo = [{"geography_id": g, "parent_geography_id": "EVNNPC" if g == "EVNHANOI" else None, "geography_name": g,
            "geography_type": "UTILITY", "effective_from": None, "effective_to": None, "scope_version": "S1"}
           for g in units5]
    recs = [rec(geo=g, y=2026, m=1, val=100.0) for g in units5]
    res, qc, _ = run(tmp_path, recs, geography=geo)
    assert pt(res, geo="TRACKED_SUM", period="2026-01") is None
    assert qc.count("warning", "tracked_sum") == 1


# --------------------------------------------------------------- geography.json
def test_scope_filled_from_geography_by_period(tmp_path):
    geo = [{"geography_id": "EVNNPC", "parent_geography_id": None, "geography_name": "NPC", "geography_type": "UTILITY",
            "effective_from": None, "effective_to": "2025-06-30", "scope_version": "OLD", "predecessor_id": None},
           {"geography_id": "EVNNPC", "parent_geography_id": None, "geography_name": "NPC", "geography_type": "UTILITY",
            "effective_from": "2025-07-01", "effective_to": None, "scope_version": "NEW", "predecessor_id": "EVNNPC"}]
    a, b = rec(y=2025, m=3, val=100, scope=None), rec(y=2025, m=9, val=100, scope=None)
    res, _, _ = run(tmp_path, [a, b], geography=geo)
    assert pt(res, period="2025-03")["geography_scope_version"] == "OLD"
    assert pt(res, period="2025-09")["geography_scope_version"] == "NEW"


def test_geography_reread_each_run(tmp_path):
    res, _, paths = run(tmp_path, [rec(y=2026, m=1, val=100, scope=None)])
    assert pt(res, period="2026-01")["geography_scope_version"] == "UNSPECIFIED"
    geo = [{"geography_id": "EVNNPC", "parent_geography_id": None, "geography_name": "NPC", "geography_type": "UTILITY",
            "effective_from": None, "effective_to": None, "scope_version": "S9", "predecessor_id": None}]
    res2, _, _ = run(tmp_path, [rec(y=2026, m=1, val=100, scope=None)], geography=geo)
    assert pt(res2, period="2026-01")["geography_scope_version"] == "S9"


# ---------------------------------------------------------------------- bundle
def test_empty_bundle_is_valid_and_no_mock(tmp_path):
    paths = Paths.under(str(tmp_path))
    os.makedirs(paths.raw_dir)
    qc = QC()
    res = build_mod.compute(paths, qc, "t")
    b = res["bundle"]
    assert b["series"] == [] and b["iip"] == [] and b["coverage"] == []
    assert bundle_mod.validate_bundle(b) == []
    assert [s["color"] for s in b["segments"]] == ["#2938A8", "#861C52", "#C98A00", "#2E8B8B", "#7F8CC2", "#1D2678"]
    assert all(g["available"] is False for g in b["geographies"])
    assert any(g["id"] == "TRACKED_SUM" and g["available"] is False for g in b["geographies"])


def test_full_build_writes_only_under_tmp_and_js_roundtrips(tmp_path):
    res, qc, paths = run(tmp_path, two_years())
    code = build_mod.run_build(paths, quiet=True)
    assert code == 0
    assert os.path.commonpath([paths.timeseries, str(tmp_path)]) == str(tmp_path)
    js = open(paths.bundle_path, encoding="utf-8").read()
    b = bundle_mod.parse_js(js)
    s = next(x for x in b["series"] if x["geo"] == "EVNNPC" and x["seg"] == "TOTAL" and x["freq"] == "M")
    p = next(x for x in s["points"] if x["p"] == "2026-03")
    assert p["gwh"] == pytest.approx(113.3) and p["yoy"] == pytest.approx(10.0) and p["st"] == "A" and p["cs"] == "C"
    assert all(i in b["sources"] for i in p["src"]) and p["src"]
    geo = next(g for g in b["geographies"] if g["id"] == "EVNNPC")
    assert geo["available"] is True
    ts = json.load(open(paths.timeseries, encoding="utf-8"))
    assert list(ts[0].keys()) == build_mod.TS_KEYS
    cov = json.load(open(paths.coverage, encoding="utf-8"))
    row = next(c for c in cov if c["geography_id"] == "EVNNPC" and c["frequency"] == "MONTHLY")
    assert (row["first_available_period"], row["latest_available_period"], row["coverage_pct"]) == ("2025-01", "2026-12", 100.0)
    # chạy lại không đổi nội dung
    assert build_mod.run_build(paths, quiet=True) == 0


def test_record_count_drop_guard(tmp_path):
    res, qc, paths = run(tmp_path, two_years())
    assert build_mod.run_build(paths, quiet=True) == 0
    with open(os.path.join(paths.raw_dir, "test.json"), "w", encoding="utf-8") as f:
        json.dump({"records": two_years()[:5]}, f)
    assert build_mod.run_build(paths, quiet=True) == 3
    assert build_mod.run_build(paths, force=True, quiet=True) == 0


def test_empty_and_broken_raw_files_ignored(tmp_path):
    paths = Paths.under(str(tmp_path))
    os.makedirs(paths.raw_dir)
    open(os.path.join(paths.raw_dir, "empty.json"), "w").close()
    open(os.path.join(paths.raw_dir, "broken.json"), "w").write("{not json")
    json.dump({"source_key": "x", "records": []}, open(os.path.join(paths.raw_dir, "norecs.json"), "w"))
    assert build_mod.run_build(paths, quiet=True) == 0


# ------------------------------------------------------------------- adapter
SAMPLE_TEXT = (
    "Công bố chi phí sản xuất kinh doanh điện của Tập đoàn Điện lực Việt Nam năm 2025\n"
    "Tổng sản lượng điện thương phẩm thực tế thực hiện năm 2025 là 287,51 tỷ kWh. Tổng chi phí SXKD điện năm 2025 là "
    "601.680,1 tỷ đồng. Giá thành khâu phát điện theo điện thương phẩm là 1.733,35 đ/kWh. "
    "Kế hoạch điện thương phẩm năm 2026 dự kiến đạt 316,2 tỷ kWh. "
    "Điện thương phẩm tháng 10/2026 của Tổng công ty Điện lực miền Bắc đạt 6.123,4 triệu kWh, tăng 9,5% so với cùng kỳ. "
    "Sản lượng điện thương phẩm của khách hàng công nghiệp đạt 100 triệu kWh trong tháng 10/2026. "
    ""
)


def test_evn_adapter_extract_rules():
    ad = EvnNewsAdapter()
    doc = Document("https://www.evn.com.vn/d/vi-VN/news/x-60-142-1", "Công bố chi phí sản xuất kinh doanh điện của Tập đoàn Điện lực Việt Nam năm 2025",
                   SAMPLE_TEXT, "2026-11-20", "abc")
    res = ad.extract(doc)
    vols = [r for r in res.records if r["metric_type"] == "VOLUME"]
    by_geo = {r["geography_id"]: r for r in vols}
    assert set(by_geo) == {"EVN", "EVNNPC"}
    evn = by_geo["EVN"]
    assert (evn["frequency"], evn["period_start"], evn["period_end"]) == ("ANNUAL", "2025-01-01", "2025-12-31")
    assert evn["original_value"] == pytest.approx(287.51) and evn["original_unit"] == "tỷ kWh"
    assert evn["data_status"] == "ACTUAL" and evn["source_url"].startswith("https://")
    assert "287,51" in evn["source_quote"]
    npc = by_geo["EVNNPC"]
    assert (npc["frequency"], npc["period_start"]) == ("MONTHLY", "2026-10-01") and npc["original_value"] == pytest.approx(6123.4)
    yoy = [r for r in res.records if r["metric_type"] == "YOY_GROWTH"]
    assert len(yoy) == 1 and yoy[0]["original_value"] == pytest.approx(9.5)
    reasons = " | ".join(p["reason"] for p in res.pending)
    assert "kế hoạch" in reasons and "nhóm khách hàng" in reasons
    # câu giá thành đ/kWh không bị nhận nhầm là sản lượng; câu không có kỳ/phạm vi → hàng chờ, không nạp
    assert not any(r["original_value"] == pytest.approx(1733.35) for r in vols)
    # các bản ghi trích ra phải qua được validate của pipeline
    geo = Geography([])
    for r in res.records:
        out, errs, _ = validate_record(r, geo)
        assert out is not None, errs
    evn_ok, _, _ = validate_record(evn, geo)
    assert evn_ok["normalized_value"] == pytest.approx(287510.0)


def test_evn_adapter_unclear_period_goes_pending():
    ad = EvnNewsAdapter()
    doc = Document("https://www.evn.com.vn/d/vi-VN/news/y-60-142-2", "Tin vui", "Điện thương phẩm của EVN đạt 5 tỷ kWh.", None, "h")
    res = ad.extract(doc)
    assert res.records == [] and "kỳ" in res.pending[0]["reason"]
    doc = Document("https://www.evn.com.vn/d/vi-VN/news/y-60-142-3", "Tin năm 2026", "Điện thương phẩm toàn hệ thống năm 2026 đạt 5 tỷ kWh.", None, "h")
    res = ad.extract(doc)
    assert res.records == [] and "phạm vi" in res.pending[0]["reason"]


def test_evn_period_detection_by_content():
    assert detect_period("tháng 10/2026")[:2] == ("MONTHLY", "SINGLE_PERIOD")
    f, t, a, b, _ = detect_period("lũy kế 10 tháng năm 2026")
    assert (f, t, a.isoformat(), b.isoformat()) == ("MONTHLY", "YTD", "2026-01-01", "2026-10-31")
    f, t, a, b, _ = detect_period("quý III/2026")
    assert (f, a.isoformat(), b.isoformat()) == ("QUARTERLY", "2026-07-01", "2026-09-30")
    assert detect_period("không có kỳ") is None
    assert parse_vn_number("1.733,35") == pytest.approx(1733.35) and parse_vn_number("287,51") == pytest.approx(287.51)


def test_evn_list_articles_dedupes_and_titles():
    html = ('<a href="/d/vi-VN/news/A-b-60-142-510040"><img src="x"></a>'
            '<h4><a class="x" href="/d/vi-VN/news/A-b-60-142-510040" title="">\n  Công bố chi phí SXKD 2025 \n</a></h4>'
            '<a href="/d/vi-VN/news/C-60-12-510543">Kỹ sư EVN</a>')
    refs = EvnNewsAdapter().list_articles(html, IndexPage("u"))
    assert [r.title for r in refs] == ["Công bố chi phí SXKD 2025", "Kỹ sư EVN"]
    ad = EvnNewsAdapter()
    assert ad.is_candidate(refs[0]) and not ad.is_candidate(refs[1])


def test_update_runner_with_fake_fetcher(tmp_path):
    from electricity_consumption.update import run_adapter
    page_html = '<h4><a href="/d/vi-VN/news/Cp-60-142-1">Công bố chi phí sản xuất kinh doanh điện năm 2025</a></h4>'
    art_html = ('<meta property="og:title" content="Công bố chi phí SXKD điện của Tập đoàn Điện lực Việt Nam năm 2025" />'
                '<div class="tintuc-detail-bgvideo"><h3>Tiêu đề</h3> 20/11/2026 - 09:40 (GMT+7)'
                '<p>Tổng sản lượng điện thương phẩm thực tế thực hiện năm 2025 là 287,51 tỷ kWh. Hết.</p></div>')

    class Fake:
        def get_text(self, url):
            h = art_html if "/d/vi-VN/news/Cp" in url else page_html
            return h, h.encode(), "text/html; charset=utf-8"

    paths = Paths.under(str(tmp_path))
    st = run_adapter(EvnNewsAdapter(), paths, Fake(), QC(), max_docs=5)
    assert st["records_added"] == 1 and st["fetched"] == 1
    raw = json.load(open(os.path.join(paths.raw_dir, "auto_evn_news.json"), encoding="utf-8"))
    assert raw["records"][0]["geography_id"] == "EVN" and raw["records"][0]["publication_date"] == "2026-11-20"
    idx = json.load(open(os.path.join(paths.documents_dir, "index.json"), encoding="utf-8"))
    d = next(iter(idx["documents"].values()))
    assert d["status"] == "extracted" and len(d["sha256"]) == 64 and os.path.exists(os.path.join(paths.documents_dir, d["text_file"]))
    st2 = run_adapter(EvnNewsAdapter(), paths, Fake(), QC(), max_docs=5)       # lần hai: bài đã xử lý, không tải lại
    assert st2["fetched"] == 0 and st2["records_added"] == 0
    # bản ghi tự trích đi hết pipeline
    assert build_mod.run_build(paths, quiet=True) == 0
    b = bundle_mod.parse_js(open(paths.bundle_path, encoding="utf-8").read())
    s = next(x for x in b["series"] if x["geo"] == "EVN" and x["freq"] == "A")
    assert s["points"][0]["gwh"] == pytest.approx(287510.0)


def test_iip_goes_to_bundle_iip_not_series(tmp_path):
    r = rec(geo="VN", seg="IIP_TOTAL", y=2026, m=3, metric="YOY_GROWTH", val=9.8, scope=None)
    res, qc, _ = run(tmp_path, [r])
    assert res["points"] == [] and res["bundle"]["series"] == []
    blk = res["bundle"]["iip"][0]
    assert blk["seg"] == "IIP_TOTAL" and blk["freq"] == "M" and blk["points"][0]["yoy"] == 9.8
    assert not any("scope" in i["msg"] for i in qc.issues if i["cat"] == "record_warning")
    assert any(c["customer_segment_id"] == "IIP_TOTAL" for c in res["coverage"])


def test_ytd_published_growth_and_share_kept_separate(tmp_path):
    seg = "INDUSTRY_CONSTRUCTION"
    recs = [rec(seg=seg, y=2026, m=9, ptype="YTD", metric="YOY_GROWTH", val=9.5, pub="2026-10-05"),
            rec(seg=seg, y=2026, m=9, ptype="YTD", metric="YOY_GROWTH", val=9.7, pub="2026-11-05"),
            rec(seg=seg, y=2026, m=9, ptype="YTD", metric="SHARE", val=55.5),
            rec(seg=seg, y=2026, m=9, metric="YOY_GROWTH", val=3.0)]          # YoY kỳ đơn tách riêng
    res, qc, _ = run(tmp_path, recs)
    p = pt(res, seg=seg, period="2026-09")
    assert p["yoy_ytd_pct"] == 9.7 and p["share_ytd_pct"] == 55.5          # bản mới nhất theo publication_date
    assert p["yoy_pct"] == 3.0 and p["share_pct"] is None and p["consumption_gwh"] is None
    assert p["completeness_status"] == "PUBLISHED_GROWTH_ONLY" and len(p["source_record_ids"]) == 3
    assert any(v["normalized_value"] == 9.5 for k, e in res["rev_doc"]["keys"].items() if "|YTD|YOY" in k for v in e["versions"])
    assert pt(res, seg=seg, period="2026-08") is None and pt(res, seg=seg, period="2026-10") is None
    pb = next(x for x in res["bundle"]["series"] if x["seg"] == seg)["points"][0]
    assert pb["yy"] == 9.7 and pb["shy"] == 55.5 and pb["gwh"] is None


def test_ytd_growth_not_chained_across_scope_and_flags_mismatch(tmp_path):
    recs = [rec(y=2026, m=6, ptype="YTD", val=1100.0, scope="NEW"), rec(y=2025, m=6, ptype="YTD", val=1000.0, scope="OLD"),
            rec(y=2026, m=6, ptype="YTD", metric="YOY_GROWTH", val=12.0, scope="NEW")]
    res, qc, _ = run(tmp_path, recs)
    assert pt(res, period="2026-06", scope="NEW")["yoy_ytd_pct"] == 12.0
    assert qc.count("warning", "yoy_ytd_published_vs_computed") == 0       # nền OLD khác scope: không tự tính
    recs2 = [rec(y=2026, m=6, ptype="YTD", val=1100.0), rec(y=2025, m=6, ptype="YTD", val=1000.0),
             rec(y=2026, m=6, ptype="YTD", metric="YOY_GROWTH", val=12.0)]
    res2, qc2, _ = run(tmp_path / "b", recs2)
    assert pt(res2, period="2026-06")["yoy_ytd_pct"] == 12.0 and qc2.count("warning", "yoy_ytd_published_vs_computed") == 1


# ---- Quy đổi nhãn phạm vi/loại địa bàn của nguồn ngoài (aliases.py) ----
def test_alias_scope_va_loai_dia_ban():
    from scripts.electricity_consumption.aliases import apply_aliases
    r, ch = apply_aliases({"geography_id": "EVNNPC", "geography_scope_version": "PRE_2025_07", "geography_type": "DISTRIBUTION_UTILITY"})
    assert r["geography_scope_version"] == "2019-01" and r["geography_scope_original"] == "PRE_2025_07" and r["geography_type"] == "UTILITY" and ch
    r, _ = apply_aliases({"geography_id": "EVNCPC", "geography_scope_version": "PRE_2025_07"})
    assert r["geography_scope_version"] == "BASELINE"
    r, _ = apply_aliases({"geography_id": "EVNSPC", "geography_scope_version": "POST_2025_07"})
    assert r["geography_scope_version"] == "2025-07"
    r, _ = apply_aliases({"geography_id": "VN", "geography_scope_version": "VN_NATIONAL", "geography_type": "COUNTRY"})
    assert r["geography_scope_version"] is None and r["geography_type"] == "NATIONAL"
    src = {"geography_id": "EVN", "geography_scope_version": "EVN_GROUP"}
    r, _ = apply_aliases(src)
    assert r["geography_scope_version"] == "EVN-GROUP-COMMERCIAL" and src["geography_scope_version"] == "EVN_GROUP"  # không sửa bản ghi gốc
    r, ch = apply_aliases({"geography_id": "EVNNPC", "geography_scope_version": "2019-01"})
    assert r["geography_scope_version"] == "2019-01" and not ch   # nhãn chuẩn giữ nguyên
