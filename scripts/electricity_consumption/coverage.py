# -*- coding: utf-8 -*-
"""electricity_consumption_coverage (SCHEMA mục 7): độ phủ theo đơn vị / nhóm / tần suất."""
from __future__ import annotations

import collections

from .common import SEGMENT_IDS, parse_period, r


def build_coverage(points, iip, rec_by_id):
    """points: danh sách điểm phẳng của timeseries; iip: [{seg,freq,points:[{p,yoy,rec}]}]."""
    groups = collections.defaultdict(list)   # (geo, seg, freq) -> [point]
    for p in points:
        if p["consumption_gwh"] is not None:
            groups[(p["geography_id"], p["customer_segment_id"], p["frequency"])].append(p)
    order = {s: i for i, s in enumerate(SEGMENT_IDS)}
    rows = []
    for (g, seg, f), pts in sorted(groups.items(), key=lambda kv: (kv[0][0], order[kv[0][1]], kv[0][2])):
        idxs = sorted({parse_period(f, p["period"]) for p in pts})
        first, last = idxs[0], idxs[-1]
        expected = last - first + 1
        recs = [rec_by_id[i] for p in pts for i in p["source_record_ids"] if i in rec_by_id]
        pubs = [x.get("publication_date") for x in recs if x.get("publication_date")]
        orgs = collections.Counter(x.get("source_organization") for x in recs if x.get("source_organization"))
        rows.append({
            "geography_id": g, "customer_segment_id": seg, "frequency": f,
            "first_available_period": _fmt(f, first),
            "latest_available_period": _fmt(f, last),
            "expected_period_count": expected, "available_period_count": len(idxs),
            "missing_period_count": expected - len(idxs),
            "coverage_pct": r(len(idxs) / expected * 100, 2),
            "latest_publication_date": max(pubs) if pubs else None,
            "primary_source": orgs.most_common(1)[0][0] if orgs else None,
        })
    for blk in iip:
        pts = blk["points"]
        if not pts:
            continue
        f = "MONTHLY" if blk["freq"] == "MONTHLY" else "QUARTERLY"
        idxs = sorted({parse_period(f, p["p"]) for p in pts})
        expected = idxs[-1] - idxs[0] + 1
        recs = [rec_by_id[p["rec"]] for p in pts if p["rec"] in rec_by_id]
        pubs = [x.get("publication_date") for x in recs if x.get("publication_date")]
        orgs = collections.Counter(x.get("source_organization") for x in recs if x.get("source_organization"))
        rows.append({
            "geography_id": "VN", "customer_segment_id": blk["seg"], "frequency": f,
            "first_available_period": _fmt(f, idxs[0]), "latest_available_period": _fmt(f, idxs[-1]),
            "expected_period_count": expected, "available_period_count": len(idxs),
            "missing_period_count": expected - len(idxs), "coverage_pct": r(len(idxs) / expected * 100, 2),
            "latest_publication_date": max(pubs) if pubs else None,
            "primary_source": orgs.most_common(1)[0][0] if orgs else None,
        })
    return rows


def _fmt(f, idx):
    from .common import fmt_period
    return fmt_period(f, idx)
