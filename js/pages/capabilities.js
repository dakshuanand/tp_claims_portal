/* ============================================================
   Reports & MIS
   ============================================================ */
(function () {
  'use strict';
  const TP = (window.TP = window.TP || {});
  const { icon, esc } = TP;
  TP.pages = TP.pages || {};
  const CLS = { Mandatory: '#2563eb', Recommended: '#f59e0b', Advanced: '#8b5cf6' };

  TP.pages.reports = (p) => {
    const reps = (window.TP_CAPS || []).filter(r => r[1] === 'MIS & Reporting');
    const scope = p.scope === 'all' ? TP.claims : TP.scopeOf(p);
    const html = `
<div style="display:flex;justify-content:flex-end;margin-bottom:10px"><button class="btn sm" id="rall">${icon('download', 13)} Export my scope (CSV)</button></div>
<div class="grid g3" style="gap:8px">${reps.map(r => `<section class="card" style="padding:10px 12px"><div style="display:flex;gap:8px;align-items:flex-start"><div class="ico-tile" style="--c:#06b6d4">${icon('chart', 14)}</div><div style="flex:1;min-width:0"><b style="font-size:11.5px">${esc(r[2])}</b><p style="color:var(--muted);font-size:10.5px;margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(r[3])}</p></div></div>
  <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px"><span>${TP.chip(r[7], CLS[r[7]])} ${TP.chip(r[8], '#f97316')}</span><button class="btn sm" data-r="${esc(r[2])}" style="height:22px;padding:2px 7px;font-size:10px">${icon('download', 11)} Run</button></div></section>`).join('')}</div>`;
    const after = (root) => {
      root.querySelector('#rall').addEventListener('click', () => { TP.exportCSV(scope, p.slug + '-scope', p.slug); TP.toast('Exported ' + scope.length + ' claims', 'download'); });
      root.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; const legal = /litigation|court|tribunal|MACT/i.test(b.dataset.r); TP.exportCSV(legal ? scope.filter(c => TP.isLegalStatus(c.status)) : scope, b.dataset.r.replace(/\W+/g, '_').toLowerCase(), p.slug); TP.toast(b.dataset.r + ' – exported', 'download'); });
    };
    return { html, after };
  };
})();
