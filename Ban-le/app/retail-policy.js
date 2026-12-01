/* Bán lẻ › Bức tranh ngành › 06 Chính sách & thuế: gắn Policy Monitor (app/policy-monitor.js) vào chỗ chứa #rf-pm-root do retail-frame.js dựng.
   Database: window.RETAIL_POLICY_DB (data/retail-policy.js ← scripts/build_retail_policy.py ← data/retail/policy/*.json).
   Chuỗi số thực tế (6.5) dùng lại window.RETAIL_PUBLIC (cùng nguồn với các chart khác của trang), không chép dữ liệu. */
(() => {
'use strict';
if (document.body.dataset.sector !== 'retail' || document.body.dataset.pkg) return;
const DB = window.RETAIL_POLICY_DB; if (!DB || !window.PolicyMonitor) return;
const B = (window.RETAIL_PUBLIC || {}).blocks || {};
const series = k => (B.macro?.series?.[k] || B.commodity?.series?.[k] || B.gold?.series?.[k])?.records || [];
const go = () => { const root = document.getElementById('rf-pm-root'); if (!root) return false; window.PolicyMonitor.mount(root, DB, {series}); return true; };
if (go()) return;
const mo = new MutationObserver(() => { if (go()) mo.disconnect(); });
mo.observe(document.body, {childList: true, subtree: true});
setTimeout(() => mo.disconnect(), 30000);
})();
