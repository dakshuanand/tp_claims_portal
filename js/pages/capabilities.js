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
    const isMgr = p.slug === 'claims_manager';
    const scope = p.scope === 'all' ? TP.claims : TP.scopeOf(p);
    const groups = [
      { key: 'Mandatory', title: 'Mandatory Regulatory & Statutory Reports', sub: 'Core compliance, IRDAI & internal audit extracts', open: true },
      { key: 'Recommended', title: 'Recommended Operational & SLA Reports', sub: 'Turnaround tracking, ageing & pending recovery sheets', open: true },
      { key: 'Advanced', title: 'Advanced Analytics & Actuarial Feeds', sub: 'IBNR trends, fraud signals & litigation forecasting', open: isMgr }
    ];
    const renderCards = (items) => `<div class="grid g3" style="gap:10px">${items.map(r => `<section class="card" style="padding:12px"><div style="display:flex;gap:8px;align-items:flex-start"><div class="ico-tile" style="--c:#06b6d4">${icon('chart', 14)}</div><div style="flex:1;min-width:0"><b style="font-size:12px">${esc(r[2])}</b><p style="color:var(--muted);font-size:11px;margin-top:3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(r[3])}</p><div style="font-size:10.5px;color:var(--muted);margin-top:4px">Used by: <b>${esc((r[5] || []).join(', '))}</b></div></div></div>
  <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;gap:6px;flex-wrap:wrap"><span>${TP.chip(r[7], CLS[r[7]])} ${TP.chip(r[8], '#f97316')} ${r[9] ? TP.chip('Integration', '#0ea5e9') : ''}</span>${isMgr ? `<button type="button" class="btn sm primary" data-run-report="${r[0]}" style="height:24px;padding:2px 10px;font-size:11px">${icon('activity', 12)} Run</button>` : `<button type="button" class="btn sm" disabled title="Coming soon" style="height:24px;padding:2px 9px;font-size:10.5px;opacity:0.65;cursor:not-allowed">Coming soon</button>`}</div></section>`).join('')}</div>`;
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

    const qcSamples = isMgr && TP.qcSamplesOf ? TP.qcSamplesOf() : [];
    const qcSection = isMgr ? `
      <section class="cc-card" style="margin-top:14px">
        <div class="cc-card-head">
          <h3 class="cc-card-title">${icon('clipboardCheck', 15)} Quality Check (QC) — Sampled Closed &amp; Pre/Post Payment Audits</h3>
          <span class="cc-pill cc-pill-slate">View Only · Owned by QC Reviewer</span>
        </div>
        <div class="cc-table-wrap">
          <table class="cc-table">
            <thead><tr><th>Claim</th><th>Claimant</th><th>QC Type</th><th>Reviewer</th><th>Score</th><th>Result</th><th>Observation</th><th>Audit Date</th></tr></thead>
            <tbody>
              ${qcSamples.map(q => `
                <tr>
                  <td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${esc(q.slug)}">${esc(q.claimId)}</a></td>
                  <td>${esc(q.claimant)}</td>
                  <td><span class="cc-pill cc-pill-blue">${esc(q.qcType)}</span></td>
                  <td>${esc(q.reviewer)}</td>
                  <td class="mono"><b>${q.score}%</b></td>
                  <td><span class="cc-pill ${q.result === 'Passed' ? 'cc-pill-green' : 'cc-pill-amber'}">${esc(q.result)}</span></td>
                  <td>${esc(q.note)}</td>
                  <td class="mono">${TP.fmtDate(q.date)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>` : '';

    const html = `
${TP.ui.summaryBanner([
      { cls: 'csb-id', label: 'MIS & Reporting', value: `${reps.length} Templates`, sub: 'Persona-scoped catalogue' },
      { label: 'Claims In Scope', value: `${scope.length}`, sub: 'Filtered to workspace' },
      { label: 'Mandatory', value: `${reps.filter(r => r[7] === 'Mandatory').length}`, sub: 'Regulatory extracts' },
      { label: 'Recommended', value: `${reps.filter(r => r[7] === 'Recommended').length}`, sub: 'Operational views' }
    ])}
<div style="display:flex;flex-direction:column;gap:12px;margin-top:12px">${accs || renderCards(reps)}</div>${qcSection}`;

    return {
      html,
      after: (root) => {
        if (!isMgr || !root) return;
        root.querySelectorAll('[data-run-report]').forEach(btn => {
          btn.onclick = () => {
            const rid = +btn.dataset.runReport;
            const rep = reps.find(r => r[0] === rid);
            if (!rep) return;
            const reg = TP.claims.filter(c => c.regDate).length;
            const os = TP.claims.filter(c => !['closed', 'repudiated'].includes(c.status)).length;
            const paid = TP.claims.filter(c => c.status === 'paid' || c.status === 'closed').length;
            const breached = TP.claims.filter(c => TP.sla(c, p.slug).state === 'breached').length;
            const major = TP.claims.filter(c => Number(c.reserve) >= 25).length;
            const totalRes = TP.claims.reduce((s, c) => s + (Number(c.reserve) || 0), 0);
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#06b6d4">${icon('chart', 18)}</div>
                <h3>${esc(rep[2])}</h3>
                <button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 18)}</button>
              </div>
              <div class="modal-b">
                <p style="font-size:12.5px;color:var(--muted);margin:0 0 12px">${esc(rep[3])}</p>
                <div class="cc-table-wrap">
                  <table class="cc-table">
                    <thead><tr><th>Metric</th><th>Store Value</th><th>Scope</th></tr></thead>
                    <tbody>
                      <tr><td>Registered Claims</td><td class="mono"><b>${TP.num(reg)}</b></td><td>Motor TP Portfolio</td></tr>
                      <tr><td>Outstanding Open Claims</td><td class="mono"><b>${TP.num(os)}</b></td><td>Active Queue</td></tr>
                      <tr><td>Paid / Settled Claims</td><td class="mono"><b>${TP.num(paid)}</b></td><td>Disbursed / Closed</td></tr>
                      <tr><td>SLA Breached Count</td><td class="mono"><b>${TP.num(breached)}</b></td><td>Escalation Monitor</td></tr>
                      <tr><td>Major Loss Claims (&ge; ₹25L)</td><td class="mono"><b>${TP.num(major)}</b></td><td>High Exposure</td></tr>
                      <tr><td>Total Reserve Exposure</td><td class="mono"><b>₹${(totalRes / 100).toFixed(2)} Cr</b></td><td>Active Claims</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>
              <div class="modal-f">
                <button type="button" class="btn" data-act="close">Close</button>
                <button type="button" class="btn primary" id="rep-export-csv">${icon('download', 13)} Export CSV</button>
              </div>
            `);
            const expBtn = document.getElementById('rep-export-csv');
            if (expBtn) expBtn.onclick = () => { TP.exportCSV(TP.claims.slice(0, 100), 'manager-report-' + rid, p.slug); TP.toast('Report CSV exported', 'download'); };
          };
        });
      }
    };
  };

  TP.pages.capabilities = (p) => {
    const caps = TP.capsOf(p);
    const primCount = caps.filter(c => TP.capPrimary(p, c)).length;
    const html = `
      ${TP.ui.summaryBanner([
        { cls: 'csb-id', label: 'Persona', value: esc(p.name), sub: `${caps.length} requirements · ${primCount} primary` },
        { label: 'Total Requirements', value: `${caps.length}`, sub: 'Catalogue V2.0' },
        { label: 'Primary Ownership', value: `${primCount}`, sub: 'Direct action accountability' },
        { label: 'Secondary / View', value: `${caps.length - primCount}`, sub: 'Oversight & visibility' }
      ])}
      <section class="cc-card" style="margin-top:12px">
        <div class="cc-table-wrap">
          <table class="cc-table">
            <thead><tr><th>Lifecycle</th><th>Requirement</th><th>Stage</th><th>Ownership</th><th>Priority</th></tr></thead>
            <tbody>
              ${caps.map(c => `
                <tr>
                  <td>${esc(c.lifecycle)}</td>
                  <td><b>${esc(c.name)}</b><div style="font-size:11px;color:var(--muted)">${esc(c.desc)}</div></td>
                  <td>${esc(c.stage)}</td>
                  <td><span class="cc-pill ${TP.capPrimary(p, c) ? 'cc-pill-blue' : 'cc-pill-slate'}">${TP.capPrimary(p, c) ? 'Primary' : 'View / Support'}</span></td>
                  <td>${esc(c.cls)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>`;
    return { html, after: () => {} };
  };
})();
