/* ============================================================
   Reports & MIS
   ============================================================ */
(function () {
  'use strict';
  const TP = (window.TP = window.TP || {});
  const { icon, esc } = TP;
  TP.pages = TP.pages || {};
  const CLS = { Mandatory: '#2563eb', Recommended: '#f59e0b', Advanced: '#8b5cf6' };

  TP.reportsOf = (p) => {
    const names = new Set((p && p.cat) || []);
    return (window.TP_CAPS || []).filter(r => r[1] === 'MIS & Reporting' && Array.isArray(r[5]) && r[5].some(x => names.has(x)));
  };

  TP.pages.reports = (p) => {
    const reps = TP.reportsOf(p);
    if (!reps.length) {
      return {
        html: `<section class="card" style="padding:36px;text-align:center">${icon('chart', 28)}<h3 style="margin:10px 0 4px">No Reports Assigned</h3><p style="color:var(--muted);font-size:13px;margin:0">There are no MIS reports configured for the <b>${esc(p.name)}</b> persona.</p></section>`,
        after: () => { }
      };
    }
    const scope = p.scope === 'all' ? TP.claims : TP.scopeOf(p);
    const groups = [
      { key: 'Mandatory', title: 'Mandatory Regulatory & Statutory Reports', sub: 'Core compliance, IRDAI & internal audit extracts', open: true },
      { key: 'Recommended', title: 'Recommended Operational & SLA Reports', sub: 'Turnaround tracking, ageing & pending recovery sheets', open: false },
      { key: 'Advanced', title: 'Advanced Analytics & Actuarial Feeds', sub: 'IBNR trends, fraud signals & litigation forecasting', open: false }
    ];
    const renderCards = (items) => `<div class="grid g3" style="gap:10px">${items.map(r => `<section class="card" style="padding:12px"><div style="display:flex;gap:8px;align-items:flex-start"><div class="ico-tile" style="--c:#06b6d4">${icon('chart', 14)}</div><div style="flex:1;min-width:0"><b style="font-size:12px">${esc(r[2])}</b><p style="color:var(--muted);font-size:11px;margin-top:3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(r[3])}</p><div style="font-size:10.5px;color:var(--muted);margin-top:4px">Used by: <b>${esc((r[5] || []).join(', '))}</b></div></div></div>
  <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;gap:6px;flex-wrap:wrap"><span>${TP.chip(r[7], CLS[r[7]])} ${TP.chip(r[8], '#f97316')} ${r[9] ? TP.chip('Integration', '#0ea5e9') : ''}</span><button type="button" class="btn sm" disabled title="Coming soon" style="height:24px;padding:2px 9px;font-size:10.5px;opacity:0.65;cursor:not-allowed">Coming soon</button></div></section>`).join('')}</div>`;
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
      { cls: 'csb-id', label: 'MIS & Reporting', value: `${reps.length} Templates`, sub: 'Persona-scoped catalogue' },
      { label: 'Claims In Scope', value: `${scope.length}`, sub: 'Filtered to workspace' },
      { label: 'Mandatory', value: `${reps.filter(r => r[7] === 'Mandatory').length}`, sub: 'Regulatory extracts' },
      { label: 'Recommended', value: `${reps.filter(r => r[7] === 'Recommended').length}`, sub: 'Operational views' }
    ])}
<div style="display:flex;flex-direction:column;gap:12px;margin-top:12px">${accs || renderCards(reps)}</div>`;
    return { html, after: () => { } };
  };
})();
