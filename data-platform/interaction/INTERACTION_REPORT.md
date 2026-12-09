# Interaction test report

Release `20261209T003946Z-platform-sync` · 1440x900 · 31 routes · 363s

Totals: **187 pass / 0 fail / 25 skip**

Run: `python scripts/platform/interaction_tests.py [--routes a,b]`

## Failures

None.

## JS errors captured

None.

## Per route

| Route | tabs | legend | tooltip | right-click | search | links | skips |
|---|---|---|---|---|---|---|---|
| home | - | - | - | - | - | - | 1 |
| oil | pass | pass | pass | skip | skip | pass | 2 |
| sugar | pass | pass | pass | pass | pass | pass | 0 |
| bank | - | - | - | - | - | - | 1 |
| securities | - | - | - | - | - | - | 1 |
| power | pass | pass | pass | pass | pass | pass | 0 |
| realestate | pass | pass | pass | pass | pass | pass | 0 |
| industrial | pass | pass | pass | skip | pass | pass | 1 |
| textile | pass | pass | pass | pass | skip | skip | 2 |
| port | pass | pass | pass | pass | skip | skip | 2 |
| agri | pass | pass | pass | pass | skip | pass | 1 |
| seafood | - | - | - | - | - | - | 1 |
| shipping | pass | pass | pass | pass | skip | pass | 1 |
| aviation | pass | pass | pass | pass | skip | pass | 1 |
| steel | pass | pass | pass | pass | pass | pass | 0 |
| construction | pass | pass | pass | pass | skip | pass | 1 |
| materials | pass | pass | pass | pass | skip | pass | 1 |
| plastic | pass | pass | pass | pass | pass | pass | 0 |
| insurance | - | - | - | - | - | - | 1 |
| retail | pass | pass | pass | pass | pass | pass | 0 |
| livestock | pass | pass | pass | pass | pass | pass | 0 |
| dairy | pass | pass | pass | pass | pass | pass | 0 |
| beer | pass | pass | pass | pass | pass | pass | 0 |
| auto | pass | pass | pass | pass | pass | pass | 0 |
| pharma | pass | pass | pass | pass | pass | skip | 1 |
| fertilizer | pass | pass | pass | pass | skip | skip | 2 |
| chloralkali | pass | pass | pass | pass | skip | skip | 2 |
| telecom | pass | pass | pass | pass | skip | pass | 1 |
| rubber | pass | pass | pass | pass | skip | skip | 2 |
| pangasius | pass | pass | pass | pass | pass | pass | 0 |
| shrimp | pass | pass | pass | pass | pass | pass | 0 |

## Skip reasons

- `home` / all: iframe embed
- `oil` / rightclick-yoy-reset: no chart-types time chart opened a .ct-menu in active tab
- `oil` / search: #comparison-search present but not visible (legacy comparison section hidden by design: of-hidden-legacy)
- `bank` / all: iframe embed
- `securities` / all: iframe embed
- `industrial` / rightclick-yoy-reset: no chart-types time chart opened a .ct-menu in active tab
- `textile` / search: #comparison-search present but not visible (legacy comparison section hidden by design: of-hidden-legacy)
- `textile` / links: no links in source notes/cards
- `port` / search: #comparison-search present but not visible (legacy comparison section hidden by design: of-hidden-legacy)
- `port` / links: no links in source notes/cards
- `agri` / search: no #comparison-search (ticker table); #fsQuery is a sector-name nav lookup, not tested
- `seafood` / all: stub
- `shipping` / search: #comparison-search present but not visible (legacy comparison section hidden by design: of-hidden-legacy)
- `aviation` / search: #comparison-search present but not visible (legacy comparison section hidden by design: of-hidden-legacy)
- `construction` / search: no #comparison-search (ticker table); #fsQuery is a sector-name nav lookup, not tested
- `materials` / search: no #comparison-search (ticker table); #fsQuery is a sector-name nav lookup, not tested
- `insurance` / all: iframe embed
- `pharma` / links: no links in source notes/cards
- `fertilizer` / search: no #comparison-search (ticker table); #fsQuery is a sector-name nav lookup, not tested
- `fertilizer` / links: no links in source notes/cards
- `chloralkali` / search: no #comparison-search (ticker table); #fsQuery is a sector-name nav lookup, not tested
- `chloralkali` / links: no links in source notes/cards
- `telecom` / search: no #comparison-search (ticker table); #fsQuery is a sector-name nav lookup, not tested
- `rubber` / search: no #comparison-search (ticker table); #fsQuery is a sector-name nav lookup, not tested
- `rubber` / links: no links in source notes/cards
