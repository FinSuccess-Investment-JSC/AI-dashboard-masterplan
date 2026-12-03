#!/usr/bin/env python3
"""Gắn các tab con tài chính chuẩn theo Điện vào trang ngành (03/12/2026):
   tab 02 "Doanh nghiệp niêm yết" kiểu Điện (sector-companies.js), tab 04 "Định giá · Consensus" (sector-consensus.js),
   tab 03 "Định giá" bỏ hai bảng theo mã (peer-valuation.js opt.noTables).

    python scripts/sync_sector_fin_tabs.py Thep Sua Hang-khong      # ngành chỉ định
    python scripts/sync_sector_fin_tabs.py --all                     # mọi ngành trong SECTORS

Việc làm cho mỗi thư mục ngành (chạy lại nhiều lần không sao):
 1. chép scripts/sector_package/{sector-consensus.js, sector-companies.js, sector-fin-tabs.css} vào <Ngành>/app/;
 2. vá <Ngành>/app/peer-valuation.js: hàm mkTab (tạo sub-tab), đọc window.VALUATION_EXTRA_TABS, opt.noTables = true;
 3. thêm vào <Ngành>/index.html: link sector-fin-tabs.css, script data/consensus-<khóa>.js, sector-consensus.js, sector-companies.js (trước peer-valuation.js).
Dữ liệu consensus: python scripts/build_sector_consensus.py <khóa>. Sau đó chạy scripts/prepare_release.py để cập nhật mã ?v=.
Điện (Dien/) là bản gốc, có power-consensus.js riêng, không chạy script này cho Dien.
"""
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TPL = ROOT / 'scripts' / 'sector_package'
FILES = ['sector-consensus.js', 'sector-companies.js', 'sector-fin-tabs.css']
# thư mục → (khóa consensus, tên ngành trong câu chữ). Thêm ngành: thêm một dòng ở đây và ở scripts/build_sector_consensus.py.
SECTORS = {
    'Thep': ('steel', 'thép'),
    'Sua': ('dairy', 'sữa'),
    'Hang-khong': ('aviation', 'hàng không'),
}

MKTAB = """    // Tạo một sub-tab Định giá (hoặc tab phụ) trong thanh sub-tab của tab Tài chính ngành; trả về phần thân để dựng nội dung.
    const mkTab = (sub, label) => {
      const id = 'of-mt14-' + sub, sec = nav.parentElement, TAB = pp ? '.pp-tab' : old ? '.tabbtn' : '.of-tab', PANE = pp ? ':scope > .pp-pane' : old ? ':scope > .pane-subpane' : ':scope > .of-pane', n = nav.querySelectorAll(TAB).length + 1;
      const b = el('button', pp ? 'tabbtn pp-tab' : old ? 'tabbtn' : 'of-tab', pp ? `<span>${String(n).padStart(2, '0')}</span>${esc(label)}` : old ? esc(label) : `<span class="of-n">${String(n).padStart(2, '0')}</span><b>${esc(label)}</b>`); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.sub = sub; b.id = id + '-tab'; b.setAttribute('aria-selected', 'false');
      const sp = el('div', pp ? 'pane-subpane pp-pane' : 'pane-subpane of-pane'); sp.id = id; sp.dataset.sub = sub; sp.setAttribute('role', 'tabpanel'); sp.hidden = true; const body = el('div', 'of-body'); sp.append(body);
      nav.append(b); const panes = sec.querySelectorAll(PANE); (panes[panes.length - 1] || nav).after(sp);
      const show = on => { sp.hidden = !on; sp.style.display = on ? '' : 'none'; b.setAttribute('aria-selected', String(on)); b.classList.toggle('active', on); if (on) { sec.querySelectorAll(PANE).forEach(p => { if (p !== sp) { p.hidden = true; p.classList.remove('active'); } }); nav.querySelectorAll(TAB).forEach(x => { if (x !== b) { x.setAttribute('aria-selected', 'false'); x.classList.remove('active'); } });
        const u = new URL(location.href); u.searchParams.set('sub', sub); history.replaceState(null, '', u.pathname + u.search + u.hash); setTimeout(() => window.dispatchEvent(new Event('resize')), 30); } };
      nav.addEventListener('click', e => { const t = e.target.closest(TAB); if (t) show(t === b); }, true);
      if (new URL(location.href).searchParams.get('sub') === sub) show(true);
      return body;
    };
    let body = pane.querySelector('#of-mt14-valuation .of-body');
    if (!body && nav) body = mkTab('valuation', 'Định giá');
    if (!body) { body = el('section', 'section pv-auto-sec', '<div class="sectionhead"><div><h2 class="sec">Định giá so sánh giữa các mã</h2></div></div>'); pane.append(body); }
    mount(body, D, opt);
    body.querySelector('.pv-wrap')?.classList.add('of-wide');
    // Tab phụ do trang đăng ký ("Định giá · Consensus"), tách riêng khỏi tab Định giá.
    if (nav) (window.VALUATION_EXTRA_TABS || []).forEach(t => { if (!pane.querySelector('#of-mt14-' + t.sub)) t.mount(mkTab(t.sub, t.label)); });
"""


def patch_pv(path):
    s = path.read_text(encoding='utf-8')
    if 'VALUATION_EXTRA_TABS' in s and 'noTables' in s:
        return 'đã vá'
    a = s.find("    let body = pane.querySelector('#of-mt14-valuation .of-body');")
    m = "    body.querySelector('.pv-wrap')?.classList.add('of-wide');\n"
    b = s.find(m, a)
    if a < 0 or b < 0:
        return 'KHÔNG tìm thấy khối tạo sub-tab trong peer-valuation.js'
    s = s[:a] + MKTAB + s[b + len(m):]
    reps = [
        ("  if (P) { tbl = el('div', 'card pv-tcard',", "  // opt.noTables: bỏ hai bảng theo từng mã (So sánh theo mô hình kinh doanh; số nhập tay), chỉ giữ chart (03/12/2026, theo Điện).\n  if (P && !opt.noTables) { tbl = el('div', 'card pv-tcard',"),
        ("const MD = P?.manual && P.manual.cols.length ? window[P.manual.key] : null,", "const MD = P?.manual && P.manual.cols.length && !opt.noTables ? window[P.manual.key] : null,"),
        ("const opt = {highlight:", "const opt = {noTables: true, highlight:"),
    ]
    # Một số ngành đã có cờ P.noTable ở bảng theo mô hình: giữ cờ đó, thêm opt.noTables.
    alt = ("  if (P && !P.noTable) { tbl = el('div', 'card pv-tcard',",
           "  // opt.noTables: bỏ hai bảng theo từng mã, chỉ giữ chart (03/12/2026, theo Điện).\n  if (P && !P.noTable && !opt.noTables) { tbl = el('div', 'card pv-tcard',")
    if s.count(reps[0][0]) != 1 and s.count(alt[0]) == 1:
        reps[0] = alt
    for old, new in reps:
        if s.count(old) != 1:
            return f'KHÔNG khớp: {old[:40]}…'
        s = s.replace(old, new)
    path.write_text(s, encoding='utf-8', newline='\n')
    return 'đã vá'


def patch_html(path, key, label):
    s = path.read_text(encoding='utf-8')
    if 'sector-consensus.js' in s:
        return 'đã có thẻ'
    pv = re.search(r'<script src="app/peer-valuation\.js[^>]*></script>', s)
    css = re.search(r'<link rel="stylesheet" href="app/dashboard-ui\.css[^>]*>', s)
    if not pv or not css:
        return 'KHÔNG thấy thẻ peer-valuation.js hoặc dashboard-ui.css'
    tags = (f'<script src="../data/consensus-{key}.js?v=0" defer></script>\n<script src="app/sector-consensus.js?v=0" defer></script>\n'
            f'<script src="app/sector-companies.js?v=0" defer data-label="{label}"></script>\n')
    s = s[:pv.start()] + tags + s[pv.start():]
    s = s[:css.end()] + '\n<link rel="stylesheet" href="app/sector-fin-tabs.css?v=0">' + s[css.end():]
    path.write_text(s, encoding='utf-8', newline='\n')
    return 'đã thêm thẻ'


def main():
    args = sys.argv[1:]
    dirs = list(SECTORS) if args == ['--all'] else args
    if not dirs:
        sys.exit(__doc__)
    for d in dirs:
        if d not in SECTORS:
            print(f'{d}: chưa khai báo trong SECTORS')
            continue
        key, label = SECTORS[d]
        app = ROOT / d / 'app'
        for f in FILES:
            shutil.copyfile(TPL / f, app / f)
        print(f'{d}: peer-valuation.js {patch_pv(app / "peer-valuation.js")}; index.html {patch_html(ROOT / d / "index.html", key, label)}')


if __name__ == '__main__':
    main()
