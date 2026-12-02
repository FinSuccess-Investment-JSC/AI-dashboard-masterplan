/* Sữa › Bức tranh ngành › 05 Chính sách & thuế: gắn Policy Monitor (app/policy-monitor.js) vào chỗ chứa #rf-pm-root do pkg-frame.js dựng.
   Database: window.DAIRY_POLICY_DB (data/dairy-policy.js ← scripts/build_sector_policy.py dairy ← data/dairy/policy/*.json).
   Chuỗi số thực tế (5.5) dùng lại window.RETAIL_PUBLIC (cùng nguồn với các chart khác của trang), không chép dữ liệu. */
(() => {
'use strict';
if (document.body.dataset.pkg !== 'dairy') return;
const DB = window.DAIRY_POLICY_DB; if (!DB || !window.PolicyMonitor) return;
const B = (window.RETAIL_PUBLIC || {}).blocks || {};
const series = k => (B.macro?.series?.[k] || B.commodity?.series?.[k])?.records || [];
const go = () => { const root = document.getElementById('rf-pm-root'); if (!root) return false; window.PolicyMonitor.mount(root, DB, {series, prefix: '5'}); return true; };
if (go()) return;
const mo = new MutationObserver(() => { if (go()) mo.disconnect(); });
mo.observe(document.body, {childList: true, subtree: true});
setTimeout(() => mo.disconnect(), 30000);
})();
