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
    const groups = [
      { key: 'Mandatory', title: 'Mandatory Regulatory & Statutory Reports', sub: 'Core compliance, IRDAI & internal audit extracts', open: true },
      { key: 'Recommended', title: 'Recommended Operational & SLA Reports', sub: 'Turnaround tracking, ageing & pending recovery sheets', open: false },
      { key: 'Advanced', title: 'Advanced Analytics & Actuarial Feeds', sub: 'IBNR trends, fraud signals & litigation forecasting', open: false }
    ];
    const renderCards = (items) => `<div class="grid g3" style="gap:10px">${items.map(r => `<section class="card" style="padding:12px"><div style="display:flex;gap:8px;align-items:flex-start"><div class="ico-tile" style="--c:#06b6d4">${icon('chart', 14)}</div><div style="flex:1;min-width:0"><b style="font-size:12px">${esc(r[2])}</b><p style="color:var(--muted);font-size:11px;margin-top:3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(r[3])}</p></div></div>
  <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px"><span>${TP.chip(r[7], CLS[r[7]])} ${TP.chip(r[8], '#f97316')}</span><button class="btn sm" data-r="${esc(r[2])}" style="height:24px;padding:2px 9px;font-size:10.5px">${icon('download', 11)} Run</button></div></section>`).join('')}</div>`;
    const accs = groups.map(g => {
      const items = reps.filter(r => r[7] === g.key);
      if (!items.length) return '';
      return TP.ui.accordion({
        id: 'acc-rep-' + g.key.toLowerCase(),
        title: g.title,
        sub: g.sub,
        icon: 'chart',
        badge: `<span class="chip blue">${items.length} reports</span>`,
        open: g.open,
        body: renderCards(items)
      });
    }).join('');
    const html = `
${TP.ui.summaryBanner([
      { cls: 'csb-id', label: 'MIS & Reporting', value: `${reps.length} Templates`, sub: 'CSV & statutory exports' },
      { label: 'Claims In Scope', value: `${scope.length}`, sub: 'Filtered to workspace' },
      { label: 'Mandatory', value: `${reps.filter(r => r[7] === 'Mandatory').length}`, sub: 'Regulatory extracts' },
      { label: 'Recommended', value: `${reps.filter(r => r[7] === 'Recommended').length}`, sub: 'Operational views' },
      { html: `<button class="btn primary sm" id="rall">${icon('download', 13)} Export my scope (CSV)</button>`, cls: 'csb-act' }
    ])}
<div style="display:flex;flex-direction:column;gap:12px;margin-top:12px">${accs || renderCards(reps)}</div>`;
    const after = (root) => {
      root.querySelector('#rall').addEventListener('click', () => { TP.exportCSV(scope, p.slug + '-scope', p.slug); TP.toast('Exported ' + scope.length + ' claims', 'download'); });
      root.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; const legal = /litigation|court|tribunal|MACT/i.test(b.dataset.r); TP.exportCSV(legal ? scope.filter(c => TP.isLegalStatus(c.status)) : scope, b.dataset.r.replace(/\W+/g, '_').toLowerCase(), p.slug); TP.toast(b.dataset.r + ' – exported', 'download'); });
    };
    return { html, after };
  };
})();
