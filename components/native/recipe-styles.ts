// The site's own stylesheet: the "答题卡夜读" design system — dark ink-blue
// ground, amber verdict stamp, the answer-sheet grid as the recurring mark.
// Plain CSS only: no fetches, no scripts, no positioning that covers content.
// PageRenderer links this sheet on every page.
export const recipeStyles: string = `
:root{
  --bg:#0c1420;
  --bg-deep:#0a111b;
  --band:#101a28;
  --surface:#152232;
  --surface-2:#1c2c42;
  --text:#e9f0f7;
  --text-dim:#a8b8cb;
  --text-faint:#8fa3bb;
  --accent:#f5b84a;
  --accent-strong:#e3a636;
  --accent-deep:#c8912c;
  --accent-ink:#1a1206;
  --accent-soft:rgba(245,184,74,.12);
  --correct:#46c08a;
  --correct-ink:#062016;
  --wrong:#e5695e;
  --wrong-ink:#240d0a;
  --line:#2a3a52;
  --edge:#6b84a0;
  --edge-strong:#8fa6c0;
  --radius-s:8px;
  --radius-m:12px;
  --radius-l:16px;
  --font:"Noto Sans SC","PingFang SC","Microsoft YaHei",system-ui,-apple-system,"Segoe UI",sans-serif;
  --container:1200px;
  --pad-x:clamp(16px,4vw,32px);
  --space-2:8px;--space-3:12px;--space-4:16px;--space-5:24px;--space-6:32px;--space-7:48px;--space-8:64px;--space-9:96px;
}
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{
  margin:0;
  background:var(--bg);
  color:var(--text);
  font-family:var(--font);
  font-size:16px;
  line-height:1.8;
  text-rendering:optimizeLegibility;
}
::selection{background:var(--accent);color:var(--accent-ink)}
h1,h2,h3,h4,.lead{text-wrap:balance}
p,li,dd,figcaption,.opt-text{text-wrap:pretty}
h1{font-size:clamp(32px,4.6vw,48px);line-height:1.25;font-weight:800;margin:0 0 var(--space-4)}
h2{font-size:clamp(22px,2.6vw,28px);line-height:1.35;font-weight:700;margin:0 0 var(--space-4)}
h3{font-size:19px;line-height:1.5;font-weight:700;margin:0 0 var(--space-3)}
a{color:var(--accent)}
a:hover{color:var(--accent-strong)}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:4px}
img{max-width:100%}
.container{max-width:var(--container);margin-inline:auto;padding-inline:var(--pad-x)}
main{display:block;padding-bottom:var(--space-8)}
.skip-link{
  position:fixed;left:var(--space-4);top:-72px;z-index:200;
  background:var(--accent);color:var(--accent-ink);
  padding:10px 16px;border-radius:10px;font-weight:700;font-size:15px;
  text-decoration:none;transition:top 120ms ease-out;
}
.skip-link:focus-visible{top:12px;color:var(--accent-ink)}
/* ---------- header ---------- */
.site-header{background:var(--bg)}
.site-header-inner{display:flex;align-items:center;justify-content:space-between;gap:var(--space-5);min-height:64px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:18px;color:var(--text);text-decoration:none;white-space:nowrap}
.brand:hover{color:var(--text)}
.brand-mark{width:32px;height:20px;flex:none}
.header-right{display:flex;align-items:center;gap:var(--space-2)}
.site-nav{display:flex;align-items:center;gap:2px}
.nav-link{color:var(--text-dim);text-decoration:none;font-size:15px;padding:10px 12px;border-radius:8px;white-space:nowrap}
.nav-link:hover{color:var(--text);background:var(--surface-2)}
.nav-link[aria-current="page"]{color:var(--accent);font-weight:700}
/* ---------- footer ---------- */
.site-footer{margin-top:var(--space-9);background:var(--bg-deep);padding:var(--space-7) 0 var(--space-6)}
.footer-grid{display:grid;grid-template-columns:minmax(0,2fr) repeat(3,minmax(0,1fr));gap:var(--space-6)}
.footer-brand p{color:var(--text-dim);font-size:14px;line-height:1.75;margin:12px 0 0;max-width:32em}
.footer-group h3{font-size:14px;color:var(--text);margin:0 0 var(--space-3)}
.footer-group a{display:inline-block;color:var(--text-dim);text-decoration:none;padding:7px 0;font-size:14px;min-height:24px}
.footer-group a:hover{color:var(--accent)}
.footer-legal{margin-top:var(--space-6);display:flex;flex-wrap:wrap;gap:var(--space-5);color:var(--text-faint);font-size:13px}
.footer-legal a{color:var(--text-faint);padding:2px 0}
.footer-legal a:hover{color:var(--accent)}
/* ---------- layout ---------- */
.section{padding-block:0;margin-top:var(--space-8)}
.page-article{margin-top:var(--space-6)}
.section-tight{padding-block:0;margin-top:var(--space-7)}
.band{background:var(--band)}
.hero-row{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,4fr);gap:var(--space-6);align-items:start}
.split-row{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:var(--space-6);align-items:start}
.even-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--space-6);align-items:start}
.lead{font-size:17px;line-height:1.85;color:var(--text-dim);margin:0 0 var(--space-5)}
.prose{max-width:48em}
.prose p{margin:0 0 var(--space-4)}
.prose ul,.prose ol{margin:0 0 var(--space-4);padding-left:20px}
.prose li{margin-bottom:6px}
.muted{color:var(--text-dim)}
.small{font-size:13px;color:var(--text-faint);line-height:1.6}
.cta-row{display:flex;flex-wrap:wrap;gap:var(--space-3);align-items:center;margin-top:var(--space-5)}
/* ---------- buttons ---------- */
.btn-primary,.btn-ghost{
  display:inline-flex;align-items:center;justify-content:center;gap:8px;
  min-height:44px;padding:10px 22px;border-radius:999px;
  font-family:inherit;font-size:16px;font-weight:700;cursor:pointer;text-decoration:none;
  transition:background 120ms ease,border-color 120ms ease,color 120ms ease;
}
.btn-primary{background:var(--accent);color:var(--accent-ink);border:2px solid var(--accent)}
.btn-primary:hover{background:var(--accent-strong);border-color:var(--accent-strong);color:var(--accent-ink)}
.btn-primary:active{background:var(--accent-deep);border-color:var(--accent-deep)}
.btn-primary[aria-disabled="true"]{background:var(--surface-2);border-color:var(--line);color:var(--text-faint);cursor:not-allowed}
.btn-ghost{background:transparent;color:var(--text-dim);border:2px solid var(--edge)}
.btn-ghost:hover{border-color:var(--accent);color:var(--accent)}
.btn-ghost:active{background:var(--surface-2)}
.btn-ghost[aria-disabled="true"]{border-color:var(--line);color:var(--text-faint);cursor:not-allowed}
.quiet-link{color:var(--text-dim);text-decoration:underline;text-underline-offset:3px;padding:11px 2px;display:inline-block;line-height:22px;font-size:14px;cursor:pointer}
.quiet-link:hover{color:var(--accent)}
/* ---------- progress capsule ---------- */
.status-strip{background:var(--surface);border-radius:var(--radius-l);padding:var(--space-5)}
.status-strip h2{font-size:15px;margin:0 0 var(--space-4);color:var(--text-dim);font-weight:700}
.meter{height:10px;border-radius:999px;background:var(--surface-2);overflow:hidden;margin-bottom:var(--space-4)}
.meter-fill{height:100%;width:0;background:var(--accent);border-radius:999px;transition:width 300ms ease-out}
.stat-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.stat{background:var(--surface-2);border-radius:10px;padding:10px 12px}
.stat-num{display:block;font-size:22px;font-weight:800;font-variant-numeric:tabular-nums;line-height:1.3}
.stat-label{display:block;font-size:13px;color:var(--text-dim);line-height:1.5}
/* ---------- tool card ---------- */
.tool-card{background:var(--surface);border-radius:var(--radius-l);padding:clamp(20px,3.2vw,34px);margin-top:var(--space-5)}
.tool-topbar{display:flex;justify-content:space-between;align-items:center;gap:var(--space-4);flex-wrap:wrap;margin-bottom:var(--space-4)}
.tool-tags{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.chip{display:inline-flex;align-items:center;gap:6px;padding:3px 12px;border-radius:999px;background:var(--surface-2);color:var(--text-dim);font-size:13px;white-space:nowrap}
.chip-accent{background:var(--accent-soft);color:var(--accent)}
.tool-controls{display:flex;gap:var(--space-4);align-items:end;flex-wrap:wrap;padding-bottom:var(--space-6)}
.field{display:grid;gap:6px}
.field-label{font-size:13px;font-weight:700;color:var(--text-dim)}
.select{
  appearance:none;-webkit-appearance:none;
  background:var(--surface-2) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5 6 6.5 11 1.5' fill='none' stroke='%238fa6c0' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E") no-repeat right 12px center;
  border:1px solid var(--edge);border-radius:10px;color:var(--text);
  font-family:inherit;font-size:15px;min-height:48px;padding:0 36px 0 14px;cursor:pointer;
  transition:border-color 120ms ease;
}
.select:hover{border-color:var(--accent)}
.select:disabled{border-color:var(--line);color:var(--text-faint);cursor:not-allowed}
.capability-actions{display:flex;gap:var(--space-3);align-items:center;flex-wrap:wrap}
.tool-output{margin-top:var(--space-4)}
.idle-hint{
  margin:var(--space-6) 0 0;color:var(--text-dim);font-size:15px;line-height:1.8;
}
.tool-error{margin:var(--space-3) 0 0;color:var(--wrong);font-size:14px;font-weight:700}
.session-done{
  background:var(--surface-2);border-radius:var(--radius-m);
  padding:var(--space-6);text-align:center;color:var(--text-dim);line-height:1.8;
}
/* answer sheet grid */
.sheet{display:grid;grid-template-columns:repeat(auto-fill,minmax(24px,1fr));gap:6px;margin:0 0 var(--space-4)}
.sheet-cell{
  aspect-ratio:1;width:24px;min-width:24px;padding:0;
  border-radius:7px;border:1px solid var(--edge);background:transparent;cursor:pointer;display:grid;place-items:center;
  transition:background 120ms ease,border-color 120ms ease;
}
.sheet-cell:hover{border-color:var(--accent)}
.sheet-cell.ok{background:var(--correct);border-color:var(--correct)}
.sheet-cell.bad{background:var(--wrong);border-color:var(--wrong)}
.sheet-cell.is-current{outline:2px solid var(--accent);outline-offset:2px}
/* question */
.q-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:var(--space-3)}
.q-count{font-size:14px;color:var(--text-dim);font-variant-numeric:tabular-nums;margin-right:auto}
.bookmark-btn{
  display:inline-flex;align-items:center;gap:6px;min-height:40px;
  background:transparent;border:1px solid var(--edge);border-radius:999px;
  color:var(--text-dim);padding:0 14px;font-size:14px;font-family:inherit;cursor:pointer;
  transition:border-color 120ms ease,color 120ms ease;
}
.bookmark-btn:hover{border-color:var(--accent);color:var(--accent)}
.bookmark-btn[aria-pressed="true"]{background:var(--accent-soft);border-color:var(--accent);color:var(--accent)}
.q-stem{font-size:17px;line-height:1.8;margin:0 0 4px;font-weight:600}
.q-stem-en{font-size:14px;line-height:1.7;color:var(--text-dim);margin:0 0 var(--space-4)}
.options{display:grid;gap:10px;margin:0 0 var(--space-4)}
.opt{
  display:flex;gap:12px;align-items:flex-start;width:100%;text-align:left;
  background:var(--surface-2);border:1px solid var(--edge);border-radius:10px;
  padding:12px 14px;cursor:pointer;color:var(--text);font-family:inherit;font-size:16px;line-height:1.6;
  transition:border-color 120ms ease,background 120ms ease;
}
.opt:hover{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 7%,var(--surface-2))}
.opt:active{background:color-mix(in srgb,var(--accent) 12%,var(--surface-2))}
.opt.is-picked{border-color:var(--accent);background:var(--accent-soft)}
.opt.is-correct{border-color:var(--correct)}
.opt.is-correct .opt-bubble{background:var(--correct);border-color:var(--correct);color:var(--correct-ink)}
.opt.is-wrong{border-color:var(--wrong)}
.opt.is-wrong .opt-bubble{background:var(--wrong);border-color:var(--wrong);color:var(--wrong-ink)}
.opt-bubble{
  width:26px;height:26px;flex:none;margin-top:2px;border-radius:7px;
  border:1px solid var(--edge-strong);background:var(--surface);
  display:grid;place-items:center;font-size:14px;font-weight:700;color:var(--text-dim);
}
.opt.is-picked .opt-bubble{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.opt-text{display:block}
.opt-en{display:block;font-size:13px;color:var(--text-dim);line-height:1.55;margin-top:2px}
.q-actions{display:flex;gap:var(--space-3);align-items:center;flex-wrap:wrap;margin-top:var(--space-4)}
.q-actions .spacer{flex:1}
.export-btn{
  display:inline-flex;align-items:center;gap:8px;min-height:40px;
  background:transparent;border:1px solid var(--edge);border-radius:999px;
  color:var(--text-dim);padding:0 16px;font-size:14px;font-family:inherit;cursor:pointer;text-decoration:none;
  transition:border-color 120ms ease,color 120ms ease;
}
.export-btn:hover{border-color:var(--accent);color:var(--accent)}
/* verdict */
.verdict{margin-top:var(--space-4)}
.verdict-band{
  display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;
  border-radius:var(--radius-m);padding:12px 18px;font-weight:700;font-size:16px;
}
.verdict-ok{background:var(--correct);color:var(--correct-ink)}
.verdict-bad{background:var(--wrong);color:var(--wrong-ink)}
.verdict-detail{font-size:14px;font-weight:400;opacity:.85}
.analysis{margin-top:var(--space-3);background:var(--surface-2);border-radius:var(--radius-m);padding:var(--space-4) 18px}
.analysis-title{margin:0 0 8px;font-size:14px;font-weight:700;color:var(--accent)}
.analysis-text{margin:0;line-height:1.8;font-size:15px}
.analysis-en{margin:var(--space-3) 0 0;color:var(--text-dim);font-size:14px;line-height:1.75}
.doc-row{margin-top:var(--space-3);display:flex;gap:var(--space-4);flex-wrap:wrap;align-items:center}
.source-line{font-size:13px;color:var(--text-faint)}
@keyframes verdict-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.verdict,.analysis{animation:verdict-in 240ms ease-out}
/* ---------- items / steps ---------- */
.items-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--space-4)}
/* The pricing page's two audience paragraphs are its only long prose: one
   full-measure column keeps them at 45–75 characters a line (design floor). */
#plans .items-grid{grid-template-columns:1fr}
#plans .item{max-width:56em}
.item{background:var(--surface);border-radius:var(--radius-m);padding:var(--space-5)}
.item-title{display:flex;align-items:baseline;gap:10px;font-size:17px;font-weight:700;margin:0 0 8px}
.item-mark{width:10px;height:10px;border-radius:3px;background:var(--accent);flex:none;transform:translateY(-1px)}
.item-body{margin:0;color:var(--text-dim);line-height:1.8;font-size:15px}
.steps-list{list-style:none;padding:0;margin:0;counter-reset:step;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--space-4) var(--space-6)}
.steps-list li{counter-increment:step;position:relative;padding-left:40px;line-height:1.75}
.steps-list li::before{
  content:counter(step);position:absolute;left:0;top:4px;
  width:26px;height:26px;border-radius:8px;background:var(--accent-soft);
  color:var(--accent);font-size:14px;font-weight:700;display:grid;place-items:center;
}
.steps-list strong{color:var(--text);display:inline;margin-right:6px}
/* ---------- tables ---------- */
.table-scroll{overflow-x:auto;border-radius:var(--radius-m)}
.data-table{width:100%;border-collapse:collapse;background:var(--surface);font-size:14px}
.data-table th{background:var(--surface-2);text-align:left;font-weight:700;padding:10px 14px;font-size:13px;color:var(--text-dim);white-space:nowrap}
.data-table td{padding:10px 14px;border-top:1px solid var(--line);vertical-align:top;line-height:1.65}
.data-table td.num{font-variant-numeric:tabular-nums;white-space:nowrap}
/* ---------- media ---------- */
figure.media{margin:0}
figure.media img{width:100%;display:block;border-radius:var(--radius-m);aspect-ratio:3/2;object-fit:cover;max-height:440px}
figure.media figcaption{font-size:13px;color:var(--text-faint);margin-top:8px;line-height:1.6}
.gallery-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--space-4)}
/* ---------- faq ---------- */
.faq-list{display:grid;gap:var(--space-4);margin:0}
.faq-item{background:var(--surface);border-radius:var(--radius-m);padding:var(--space-4) var(--space-5)}
.faq-item dt{font-weight:700;font-size:16px}
.faq-item dd{margin:8px 0 0;color:var(--text-dim);line-height:1.8}
/* ---------- pricing ---------- */
.billing-toggle{display:inline-flex;background:var(--surface-2);border-radius:999px;padding:4px;gap:4px}
.toggle-btn{
  border:0;background:transparent;color:var(--text-dim);border-radius:999px;
  min-height:40px;padding:0 22px;font-size:15px;font-family:inherit;cursor:pointer;
  transition:background 120ms ease,color 120ms ease;
}
.toggle-btn:hover{color:var(--text)}
.toggle-btn[aria-pressed="true"]{background:var(--accent);color:var(--accent-ink);font-weight:700}
.tiers{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--space-5);margin-top:var(--space-6)}
.tier{background:var(--surface);border-radius:var(--radius-l);padding:var(--space-6);border:2px solid transparent;position:relative}
.tier.is-recommended{border-color:var(--accent)}
.tier-tag{position:absolute;top:-13px;left:var(--space-5);background:var(--accent);color:var(--accent-ink);font-size:13px;font-weight:700;border-radius:999px;padding:4px 12px}
.tier-name{font-size:18px;font-weight:700;margin:0 0 var(--space-3)}
.price-row{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:4px}
.price-big{font-size:44px;font-weight:800;font-variant-numeric:tabular-nums;line-height:1.15}
.price-unit{font-size:15px;color:var(--text-dim)}
.price-was{font-size:15px;color:var(--text-faint);text-decoration:line-through}
.price-later{font-size:15px;color:var(--text-faint)}
.price-note{font-size:13px;color:var(--text-dim);min-height:22px;margin:0 0 var(--space-4)}
.tier-list{list-style:none;padding:0;margin:0 0 var(--space-5);display:grid;gap:10px}
.tier-list li{position:relative;padding-left:28px;color:var(--text-dim);line-height:1.65;font-size:15px}
.tier-list li::before{content:"";position:absolute;left:0;top:8px;width:14px;height:14px;border-radius:4px;border:1px solid var(--edge-strong);background:var(--accent-soft)}
.tier-list li.no::before{background:transparent;border-color:var(--line)}
.coming-soon{background:var(--accent-soft);color:var(--accent);border-radius:10px;padding:12px 16px;font-size:14px;font-weight:700}
/* ---------- contact ---------- */
.contact-form{display:grid;gap:var(--space-4);max-width:640px}
.form-field{display:grid;gap:6px}
.form-field label{font-size:14px;font-weight:700}
.field-input{
  appearance:none;background:var(--surface);border:1px solid var(--edge);border-radius:10px;
  color:var(--text);font-family:inherit;font-size:15px;min-height:44px;padding:10px 14px;
  transition:border-color 120ms ease;
}
textarea.field-input{min-height:140px;resize:vertical;line-height:1.7}
.field-input:hover{border-color:var(--edge-strong)}
.form-status{min-height:24px;margin:0;font-size:14px;color:var(--text-dim)}
.form-status.ok{color:var(--correct)}
.form-status.err{color:var(--wrong)}
/* tool option chips: real radio groups — every option is directly clickable */
.chip-group{border:0;margin:0;padding:0;display:grid;gap:8px}
.chip-group legend{padding:0;font-size:14px;font-weight:700;color:var(--text)}
.chip-row{display:flex;flex-wrap:wrap;gap:8px}
/* radio options, not buttons: the native radio is the affordance, so the
   first screen reads as a choice group rather than a row of action buttons */
.opt{
  display:inline-flex;align-items:center;gap:8px;min-height:32px;padding:4px 6px;
  border:0;border-radius:6px;background:transparent;
  cursor:pointer;font-size:14px;color:var(--text);transition:color 120ms ease;
}
.opt:hover{color:var(--accent)}
.opt[data-selected=true]{color:var(--accent);font-weight:700}
.opt input[type=radio]{appearance:auto;width:16px;height:16px;min-height:0;padding:0;margin:0;accent-color:var(--accent);border:0;cursor:pointer}
.opt input[type=radio]:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
/* ---------- legal ---------- */
.doc-meta{font-size:13px;color:var(--text-faint);margin:0 0 var(--space-5)}
.legal-body{max-width:48em}
.legal-body h2{margin-top:var(--space-6);font-size:20px}
.legal-body p,.legal-body li{color:var(--text-dim);line-height:1.85}
.legal-body a{color:var(--accent)}
/* ---------- responsive ---------- */
@media (max-width:960px){
  .hero-row,.split-row,.even-row{grid-template-columns:1fr}
  .items-grid,.tiers,.gallery-grid{grid-template-columns:1fr}
  .footer-grid{grid-template-columns:1fr 1fr}
  .footer-brand{grid-column:1 / -1}
}
@media (max-width:640px){
  body{font-size:15.5px}
  .site-header-inner{gap:var(--space-3);padding-block:10px}
  .brand{font-size:16px}
  .nav-link{padding:10px 8px;font-size:14px}
  .stat-row{grid-template-columns:repeat(2,minmax(0,1fr))}
  .tool-controls{gap:var(--space-3)}
  .select{flex:1 1 100%}
  .section{margin-top:var(--space-7)}
}
@media (prefers-reduced-motion:reduce){
  *,*::before,*::after{animation-duration:1ms !important;animation-iteration-count:1 !important;transition-duration:1ms !important}
  .verdict,.analysis{animation:none}
}

/* ---------- appended: chrome extras, progress, domains, contact, legal ---------- */
.page{padding:clamp(44px,6vw,76px) 0 clamp(64px,8vw,104px)}
.col-wide{min-width:0}
.section-body{max-width:56em;color:var(--text-dim);line-height:1.85;margin:0 0 var(--space-5)}
.skip-link{position:absolute;left:-9999px;top:0;z-index:60;background:var(--accent);color:var(--accent-ink);padding:12px 22px;border-radius:0 0 var(--radius-s) 0;font-weight:700}
.skip-link:focus{left:0}
.is-idle{opacity:.55}
.tool-error{background:var(--wrong-ink);color:#f2a49c;border-radius:var(--radius-m);padding:var(--space-4);margin:var(--space-4) 0 0;font-size:14px;line-height:1.7}
.soon-chip{display:inline-block;border:1px solid var(--line);color:var(--text-faint);padding:8px 16px;border-radius:999px;font-weight:700}
.form-field{display:grid;gap:8px;margin-bottom:var(--space-4)}
.form-status{min-height:1.5em;font-size:14px;color:var(--text-dim);margin:var(--space-3) 0 0}
/* progress capsule */
.strip-title{font-size:15px;color:var(--text-dim);margin:0 0 var(--space-4);font-weight:700}
.strip-note{font-size:13px;color:var(--text-faint);line-height:1.7;margin:var(--space-4) 0 0}
.meter-line{display:flex;align-items:baseline;gap:10px;font-size:13px;color:var(--text-dim)}
.meter-count{color:var(--text);font-weight:700}
.meter-pct{margin-left:auto;color:var(--accent);font-weight:700;font-variant-numeric:tabular-nums}
.stat-sub{font-size:13px;color:var(--text-faint);margin:4px 0 0}
/* domain weights aside */
.domain-card{background:var(--surface);border-radius:var(--radius-l);padding:var(--space-6)}
.bars{display:grid;gap:12px;margin:var(--space-5) 0}
.bar-row{display:grid;grid-template-columns:128px minmax(0,1fr) 52px;gap:10px;align-items:center;font-size:13px;color:var(--text-dim)}
.bar-label{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bar-track{height:10px;border-radius:999px;background:var(--surface-2);overflow:hidden}
.bar-fill{height:100%;border-radius:999px;background:var(--accent)}
.bar-num{text-align:right;font-weight:700;color:var(--text);font-variant-numeric:tabular-nums}
.domain-items{display:grid;gap:var(--space-4);margin-top:var(--space-5)}
.domain-item-title{margin:0;font-size:14px;font-weight:700}
.domain-item-body{margin:4px 0 0;font-size:13px;color:var(--text-faint);line-height:1.7}
/* contact page */
.contact-split{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:var(--space-6);align-items:start}
.contact-form-col{min-width:0}
.contact-side{min-width:0;background:var(--surface);border-radius:var(--radius-m);padding:var(--space-5)}
.contact-side h2{font-size:19px;margin:0 0 var(--space-4)}
.contact-side p{color:var(--text-dim);line-height:1.8;margin:0 0 var(--space-3)}
.contact-side ul{list-style:none;padding:0;margin:0;display:grid;gap:12px}
.contact-side li{color:var(--text-dim);line-height:1.75}
/* footer links stack, never touch */
.footer-group a{display:block;min-height:44px;line-height:26px;padding:9px 0}
.doc-cta{margin:clamp(32px,4vw,52px) 0 0}
.doc-cta a{color:var(--accent);font-weight:700;text-decoration:underline;text-underline-offset:3px;padding:10px 4px;display:inline-block}
.legal-items{list-style:none;padding:0;margin:var(--space-3) 0 0;display:grid;gap:12px}
.legal-body strong{color:var(--text)}
@media (max-width:960px){
  .contact-split{grid-template-columns:1fr}
  .bar-row{grid-template-columns:96px minmax(0,1fr) 44px}
}

/* ---------- turn-4 patch: state classes the components actually use ---------- */
.select:disabled{border-color:var(--edge);}
/* home hero rules live at the end of the sheet (single definition) */
/* the practice tool's answered states */
.q-index{font-weight:600;color:var(--text-faint);font-size:13px}
.sheet-cell.is-ok{background:var(--correct)}
.sheet-cell.is-bad{background:var(--wrong)}
.sheet-cell.is-current{outline:2px solid var(--accent);outline-offset:1px;background:var(--accent-soft)}
.opt.is-picked{border-color:var(--edge-strong);background:rgba(143,166,192,.1)}
.opt.is-correct,.opt.is-ok{border-color:var(--correct);background:rgba(70,192,138,.1)}
.opt.is-wrong,.opt.is-miss{border-color:var(--wrong);background:rgba(229,105,94,.1)}
.opt.is-revealed{border-color:var(--correct);background:rgba(70,192,138,.1);cursor:default}
.opt-mark{margin-left:auto;font-weight:700;font-size:13px}
.opt-mark-ok{color:var(--correct)}
.opt-mark-bad{color:var(--wrong)}
.btn-bookmark{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 var(--space-4);border-radius:var(--radius-s);border:1px solid var(--line);background:transparent;color:var(--text-dim);font:inherit;font-size:14px;cursor:pointer}
.btn-bookmark:hover{border-color:var(--edge-strong);color:var(--text)}
.btn-bookmark-text{font-size:14px}
.verdict-stamp{display:inline-flex;align-items:center;min-height:40px;padding:0 var(--space-4);border-radius:var(--radius-s);font-weight:700;font-size:15px}
.verdict-ans{font-weight:700;color:var(--text)}
/* pricing */
.tiers-wrap{margin-top:var(--space-5)}
.tier{text-align:left}
.tier.is-recommended{border-color:var(--accent)}
.tier-tag{display:inline-block;padding:2px 10px;border-radius:999px;background:var(--accent);color:var(--accent-ink);font-size:13px;font-weight:700;margin-bottom:var(--space-2)}
.tier-cta{display:inline-flex;align-items:center;justify-content:center;margin-top:var(--space-4);width:100%;text-decoration:none}
.toggle-btn[aria-pressed="true"]{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
/* section pieces Sections.tsx renders that the sheet never drew */
.media{margin:var(--space-5) 0}
.video-embed{position:relative;aspect-ratio:16/9;width:100%;border-radius:var(--radius-m);overflow:hidden;border:1px solid var(--line)}
.video-embed iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.step-body{display:inline}
.brand-footer{display:flex;align-items:center;gap:10px;margin-bottom:var(--space-3)}
/* practice page: the four official domains as a full-width band under the tool */
.domain-items-grid{list-style:none;padding:0;margin:var(--space-5) 0 0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--space-4)}
.domain-items-grid .domain-card{background:var(--surface);border-radius:var(--radius-m);padding:var(--space-5)}
/* home: headline + entry links and the progress capsule share row 1, the card spans row 2 */
.home-hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,340px);column-gap:var(--space-6);row-gap:var(--space-5);align-items:start}
.home-hero-head{grid-column:1;grid-row:1}
.home-hero-side{grid-column:2;grid-row:1}
.home-hero-tool{grid-column:1/-1;grid-row:2;min-width:0}
.home-intro{margin-top:var(--space-5);max-width:56em}
@media (max-width:960px){
  .home-hero{display:flex;flex-direction:column}
  .home-hero-head{order:1}
  .home-hero-tool{order:2}
  .home-hero-side{order:3}
  .domain-items-grid{grid-template-columns:1fr}
}
/* content links read as links without colour alone (axe link-in-text-block) */
main p a,main li a,main dd a,main td a,main dt a,main figcaption a{text-decoration:underline;text-underline-offset:2px}
/* the skip link waits above the viewport, inside its horizontal bounds */
.skip-link{position:absolute;top:-56px;left:16px;transition:top 120ms ease-out}
.skip-link:focus{top:12px}
/* steps paired with a real anchor: the bank's own composition table */
.steps-split{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:var(--space-6);align-items:start}
.bank-aside{min-width:0}
.bank-aside h3{font-size:15px;color:var(--text-dim);margin:0 0 var(--space-3);font-weight:700}
.bank-note{font-size:13px;color:var(--text-faint);margin:var(--space-3) 0 0;line-height:1.7}
@media (max-width:960px){.steps-split{grid-template-columns:1fr}}
/* the tool's primary action is the page's strongest button */
.tool-card .btn-primary{min-height:52px;padding-inline:var(--space-7);font-size:16px}
/* a band with one picture reads as a poster, not half a grid */
.gallery-grid:has(> figure:only-child){grid-template-columns:1fr}
/* the page's last-updated line, muted like the bank note */
.page-updated{font-size:13px;color:var(--text-faint);margin:var(--space-5) 0 0;line-height:1.7}
/* closing section: one line + the tool's own verb, back into the card */
.closing-cta{margin-top:var(--space-7);display:flex;align-items:center;gap:var(--space-5);flex-wrap:wrap}
.closing-line{margin:0;font-size:18px;font-weight:700;color:var(--text)}
.closing-cta .btn-primary{min-height:52px;padding-inline:var(--space-7);font-size:16px}
/* the sticky header must not cover the anchored card */
#tool{scroll-margin-top:84px}
/* "更多选项" fold: rarely used controls (清除本地记录, 会员权益) collapse so
   the first screen shows only inputs, start and export */
.more-options{margin-top:var(--space-4)}
.more-options summary{
  cursor:pointer;color:var(--text-dim);font-size:14px;font-weight:600;
  display:inline-flex;align-items:center;gap:8px;padding:10px 0;list-style:none;
}
.more-options summary::-webkit-details-marker{display:none}
.more-options summary::before{content:"▸";color:var(--accent);font-size:12px}
.more-options[open] summary::before{content:"▾";color:var(--accent);font-size:12px}
.more-options summary:hover{color:var(--accent)}
.more-clear{margin-top:var(--space-2)}
.more-options .member-zone{margin-top:var(--space-3)}
/* first-screen fit (1440x900): compact the hero progress card and tighten the
   hero gap so the tool's loop (controls → start → result → export) ends above
   the fold instead of spilling past 900px */
.home-hero{row-gap:var(--space-4)}
.status-strip{padding:var(--space-3)}
.strip-title{margin:0 0 var(--space-2)}
.meter{height:8px;margin-bottom:var(--space-2)}
.meter-line{margin:0 0 var(--space-2)}
.stat{padding:6px 10px}
.stat-num{font-size:18px;line-height:1.2}
.strip-note{margin:var(--space-2) 0 0;font-size:12px}
/* the fold itself is the loop's last row: keep it tight so panel bottom
   (hero card → controls → start/export → 更多选项 → stats) stays under 900px */
.more-options{margin-top:var(--space-2)}
.more-options summary{padding:4px 0}

/* ---------- practice page drill: answer buttons + the two ledgers ---------- */
/* answer choices get their own class: ".opt" above is the radio-chip group,
   while a choice needs its pressed / correct / wrong states drawn */
.saa-options{display:grid;gap:10px;margin:0 0 var(--space-4)}
.saa-opt{
  display:flex;gap:12px;align-items:flex-start;width:100%;text-align:left;
  background:var(--surface-2);border:1px solid var(--edge);border-radius:10px;
  padding:12px 14px;cursor:pointer;color:var(--text);font-family:inherit;
  font-size:15px;line-height:1.6;
  transition:border-color 120ms ease,background 120ms ease;
}
.saa-opt:hover:not(:disabled){border-color:var(--accent)}
.saa-opt:disabled{cursor:default}
.saa-opt-key{
  width:26px;height:26px;flex:none;margin-top:2px;border-radius:7px;
  border:1px solid var(--edge-strong);background:var(--surface);
  display:grid;place-items:center;font-size:14px;font-weight:700;color:var(--text-dim);
}
.saa-opt.is-picked{border-color:var(--accent);background:var(--accent-soft)}
.saa-opt.is-picked .saa-opt-key{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.saa-opt.is-correct{border-color:var(--correct);background:rgba(70,192,138,.1)}
.saa-opt.is-correct .saa-opt-key{background:var(--correct);border-color:var(--correct);color:var(--correct-ink)}
.saa-opt.is-wrong{border-color:var(--wrong);background:rgba(229,105,94,.1)}
.saa-opt.is-wrong .saa-opt-key{background:var(--wrong);border-color:var(--wrong);color:var(--wrong-ink)}
/* verdict → the two ledgers 错题本 / 连续打卡, then back into 错题复刷 */
.saa-result-links{display:flex;flex-wrap:wrap;gap:var(--space-3);align-items:center;margin-top:var(--space-3)}
.saa-streak-line{margin:0;font-size:14px;color:var(--text-dim);line-height:1.7}
.saa-streak-num{color:var(--accent);font-weight:700;font-variant-numeric:tabular-nums}
`;
