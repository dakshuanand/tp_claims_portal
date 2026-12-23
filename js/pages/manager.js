/* ============================================================
   Claims Manager Portal Pages
   - Dashboard (Overview, Team Workload, Approvals, SLA Alerts, Ageing, Loss Control, Reserve Alerts)
   - Allocation & Routing (Unassigned, Reassignment Requests, Escalations, Rules, Events)
   - Approvals (Pendency View Only + Authority Matrix)
   - SLA & TAT (Stage vs Target, Breached/Escalations, Clock-Stopped, Statutory Params)
   - Providers & Panel (Advocates, Investigators, Requests, Rating & Deactivation Requests)
   ============================================================ */
(function () {
  'use strict';
  const TP = (window.TP = window.TP || {});
  const { icon, esc, num } = TP;
  TP.pages = TP.pages || {};

  const isClosedLike = (c) => c.status === 'closed' || c.status === 'repudiated' || c.stage === 'Archive';
  const fmtSched = (d) => d ? `Scheduled: ${TP.fmtDate(d)}` : 'Not scheduled';
  const handlerNames = () => TP.HANDLERS || ['Dakshata A A', 'Karthik Raman', 'Meena Subramanian', 'Rohit Verma', 'Ananya Iyer', 'Imran Sheikh'];

  const suggestAllocation = (c) => {
    const fin = TP.claimFinancials ? TP.claimFinancials(c) : { majorLoss: Number(c.reserve) >= 25 };
    if (c.eventTag) {
      return { handler: 'Karthik Raman', reason: 'Rule: Mass-casualty Event Lead consolidation' };
    }
    if (c.loss === 'Death' || fin.majorLoss || c.litigated) {
      return { handler: 'Karthik Raman', reason: 'Skill & Value Rule: High-exposure / Fatal litigation desk' };
    }
    if (c.loss === 'Grievous Injury') {
      const target = c.st === 'MH' || c.st === 'KA' ? 'Ananya Iyer' : 'Meena Subramanian';
      return { handler: target, reason: 'Skill Match: Disability & Medico-Legal quantum' };
    }
    if (c.loss === 'TP Property Damage') {
      return { handler: 'Rohit Verma', reason: 'Skill Match: TPPD assessment & FastDAR balancing' };
    }
    return { handler: c.n % 2 === 0 ? 'Imran Sheikh' : 'Rohit Verma', reason: 'Workload Balancing: Under capacity threshold' };
  };

  /* ------------------------------------------------------------
     PAGE 1: CLAIMS MANAGER DASHBOARD
     ------------------------------------------------------------ */
  TP.pages.managerDashboard = (p) => {
    const allClaims = TP.scopeOf(p);
    const openClaims = allClaims.filter(c => !isClosedLike(c));
    const unassigned = openClaims.filter(c => !c.handler);
    const breached = openClaims.filter(c => TP.sla(c, p.slug).state === 'breached');
    const approvals = allClaims.map(c => TP.approvalPendencyOf && TP.approvalPendencyOf(c)).filter(Boolean);
    const fatalPrio = openClaims.filter(c => c.loss === 'Death' || c.priority === 'Critical');
    const majorLossList = openClaims.filter(c => (TP.claimFinancials ? TP.claimFinancials(c).majorLoss : Number(c.reserve) >= 25));
    const reserveOutList = openClaims.filter(c => TP.claimFinancials && TP.claimFinancials(c).outOfTolerance);

    const kpis = [
      { label: 'Open Claims in Team', val: num(openClaims.length), sub: `Across ${handlerNames().length} handlers`, icon: 'folder', tone: '#2563eb', href: `#/p/${p.slug}/queue?view=team` },
      { label: 'Unassigned', val: num(unassigned.length), sub: 'Awaiting allocation', icon: 'user', tone: '#f59e0b', href: `#/p/${p.slug}/queue?view=unassigned` },
      { label: 'SLA Breached', val: num(breached.length), sub: 'Immediate escalation', icon: 'alert', tone: '#ef4444', href: `#/p/${p.slug}/queue?view=team&sla=breached` },
      { label: 'Pending Approvals', val: num(approvals.length), sub: 'With Claims Approver', icon: 'shieldCheck', tone: '#8b5cf6', href: `#/p/${p.slug}/queue?view=team&status=pending_approval` },
      { label: 'Fatal / Priority', val: num(fatalPrio.length), sub: 'Death or Critical tier', icon: 'flag', tone: '#dc2626', href: `#/p/${p.slug}/queue?view=team&fatal=1` },
      { label: 'Major Loss Alerts', val: num(majorLossList.length), sub: 'Exposure ≥ ₹25 Lakhs', icon: 'zap', tone: '#0ea5e9', href: `#/p/${p.slug}/queue?view=team&major=1` }
    ];

    // Team Workload by Handler
    const workloadRows = handlerNames().map(h => {
      const assigned = openClaims.filter(c => c.handler === h);
      const dueToday = assigned.filter(c => TP.sla(c, p.slug).state === 'today').length;
      const hBreached = assigned.filter(c => TP.sla(c, p.slug).state === 'breached').length;
      const limit = (TP.HANDLER_SKILLS && TP.HANDLER_SKILLS[h] && TP.HANDLER_SKILLS[h].limit) || 220;
      const pct = Math.min(100, Math.round((assigned.length / limit) * 100));
      return { name: h, open: assigned.length, dueToday, breached: hBreached, limit, pct };
    });

    // Pending Approvals by Level
    const levels = ['Branch', 'Zonal', 'Technical', 'National', 'Corporate'];
    const levelRows = levels.map(lv => {
      const items = approvals.filter(a => a.level === lv);
      const oldest = items.reduce((mx, a) => Math.max(mx, a.age), 0);
      return { level: lv, count: items.length, oldest };
    });

    // SLA & TAT Alerts with auto-escalation status
    const slaAlertRows = openClaims
      .filter(c => TP.sla(c, p.slug).state === 'breached' || TP.sla(c, p.slug).state === 'today' || c.escalation)
      .slice()
      .sort((a, b) => TP.sla(a, p.slug).d - TP.sla(b, p.slug).d)
      .slice(0, 6)
      .map(c => {
        const s = TP.sla(c, p.slug);
        const step = (c.escalation && c.escalation.step) || (s.d < -3 ? 'Level 3 – Zonal Head' : s.d < 0 ? 'Level 2 – Claims Manager' : 'Level 1 – Team Lead');
        return { c, s, step };
      });

    // Pending Claims by Ageing Band
    const bands = [
      { label: '0 – 7 days', fn: c => (c.ageDays || 0) <= 7, color: '#10b981' },
      { label: '8 – 30 days', fn: c => (c.ageDays || 0) > 7 && (c.ageDays || 0) <= 30, color: '#2563eb' },
      { label: '31 – 90 days', fn: c => (c.ageDays || 0) > 30 && (c.ageDays || 0) <= 90, color: '#f59e0b' },
      { label: '90+ days', fn: c => (c.ageDays || 0) > 90, color: '#ef4444' }
    ].map(b => {
      const count = openClaims.filter(b.fn).length;
      return { ...b, count, pct: openClaims.length ? Math.round((count / openClaims.length) * 100) : 0 };
    });

    // TAT by Stage vs Target
    const tatRows = (TP.SLA_PARAMS || []).map(sp => {
      const stClaims = allClaims.filter(c => c.stage === sp.stage && c.ageDays != null);
      const avgDays = stClaims.length ? +(stClaims.reduce((s, c) => s + Math.min(c.ageDays, sp.targetDays * 2), 0) / stClaims.length).toFixed(1) : 0;
      return { stage: sp.stage, target: sp.targetDays, actual: avgDays, over: avgDays > sp.targetDays };
    });

    // Loss Control Summary
    const totals = allClaims.reduce((acc, c) => {
      const f = TP.claimFinancials(c);
      acc.claimed += f.claimed;
      acc.offered += f.offered;
      acc.awarded += f.awarded;
      acc.paid += f.paid;
      return acc;
    }, { claimed: 0, offered: 0, awarded: 0, paid: 0 });
    const fmtCrOrL = (v) => v >= 100 ? `₹${(v / 100).toFixed(2)} Cr` : `₹${v.toFixed(1)} L`;

    // Reserve Alerts (outside tolerance + major loss)
    const reserveAlertRows = [...majorLossList, ...reserveOutList.filter(x => !majorLossList.includes(x))].slice(0, 6);

    TP._mgrDashMode = TP._mgrDashMode || 'my';
    const closedClaims = allClaims.filter(isClosedLike);
    const teamSlaAdh = openClaims.length ? Math.round(((openClaims.length - breached.length) / openClaims.length) * 100) : 100;

    const renderMyView = () => `
        <section class="mgr-kpi-grid" aria-label="Manager KPIs">
          ${kpis.map(k => `
            <a class="cc-kpi mgr-kpi-card" href="${k.href}">
              <div class="cc-kpi-icon-box" style="background:${k.tone}18;color:${k.tone}">${icon(k.icon, 17)}</div>
              <div class="cc-kpi-body">
                <span class="cc-kpi-label" title="${esc(k.label)}">${esc(k.label)}</span>
                <span class="cc-kpi-val">${esc(k.val)}</span>
              </div>
              <span class="cc-kpi-caret" aria-hidden="true">${icon('chevronRight', 14)}</span>
            </a>
          `).join('')}
        </section>

        <div class="cc-grid-top">
          <!-- Team Workload Table -->
          <section class="cc-card">
            <div class="cc-card-head">
              <h3 class="cc-card-title">${icon('users', 15)} Team Workload by Handler</h3>
              <a class="cc-view-all" href="#/p/${p.slug}/allocation">Allocation &amp; Routing ${icon('arrowRight', 13)}</a>
            </div>
            <div class="cc-table-wrap">
              <table class="cc-table">
                <thead>
                  <tr><th>Handler</th><th>Open</th><th>Due Today</th><th>Breached</th><th>Capacity</th></tr>
                </thead>
                <tbody>
                  ${workloadRows.map(r => `
                    <tr>
                      <td><a class="cc-claim-link" href="#/p/${p.slug}/queue?view=team&handler=${encodeURIComponent(r.name)}">${esc(r.name)}</a></td>
                      <td class="mono">${num(r.open)}</td>
                      <td class="mono">${num(r.dueToday)}</td>
                      <td>${r.breached ? `<span class="cc-pill cc-pill-red">${num(r.breached)}</span>` : '<span class="cc-pill cc-pill-green">0</span>'}</td>
                      <td style="min-width:120px">
                        <div style="display:flex;align-items:center;gap:6px">
                          <div style="flex:1;height:6px;background:#e2e8f0;border-radius:99px;overflow:hidden">
                            <div style="width:${r.pct}%;height:100%;background:${r.pct > 85 ? '#ef4444' : r.pct > 65 ? '#f59e0b' : '#2563eb'}"></div>
                          </div>
                          <span class="mono" style="font-size:11px;color:var(--muted)">${r.pct}%</span>
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </section>

          <!-- Pending Approvals by Level + Loss Control -->
          <div style="display:flex;flex-direction:column;gap:12px">
            <section class="cc-card">
              <div class="cc-card-head">
                <h3 class="cc-card-title">${icon('shieldCheck', 15)} Pending Approvals by Level</h3>
                <a class="cc-view-all" href="#/p/${p.slug}/approvals">View ${icon('arrowRight', 13)}</a>
              </div>
              <div class="cc-table-wrap">
                <table class="cc-table">
                  <thead><tr><th>Authority Level</th><th>Pending Count</th><th>Oldest Age</th><th>Owner</th></tr></thead>
                  <tbody>
                    ${levelRows.map(l => `
                      <tr>
                        <td><b>${esc(l.level)}</b></td>
                        <td class="mono">${num(l.count)}</td>
                        <td class="mono">${l.count ? l.oldest + 'd' : '—'}</td>
                        <td><span class="cc-pill cc-pill-slate">Claims Approver</span></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </section>

            <section class="cc-card">
              <div class="cc-card-head">
                <h3 class="cc-card-title">${icon('wallet', 15)} Loss Control Summary</h3>
                <a class="cc-view-all" href="#/p/${p.slug}/reports">Loss Control Report ${icon('arrowRight', 13)}</a>
              </div>
              <div class="mgr-loss-strip">
                <div class="mgr-loss-cell"><span>Claimed</span><b>${fmtCrOrL(totals.claimed)}</b></div>
                <div class="mgr-loss-cell"><span>Offered</span><b>${fmtCrOrL(totals.offered)}</b></div>
                <div class="mgr-loss-cell"><span>Awarded</span><b>${fmtCrOrL(totals.awarded)}</b></div>
                <div class="mgr-loss-cell"><span>Paid</span><b style="color:#15803d">${fmtCrOrL(totals.paid)}</b></div>
              </div>
            </section>
          </div>
        </div>

        <div class="cc-grid-mid">
          <!-- SLA & TAT Alerts List with Auto-Escalation -->
          <section class="cc-card">
            <div class="cc-card-head">
              <h3 class="cc-card-title">${icon('alert', 15)} SLA &amp; TAT Alerts (Auto-Escalation)</h3>
              <a class="cc-view-all" href="#/p/${p.slug}/sla">SLA &amp; TAT ${icon('arrowRight', 13)}</a>
            </div>
            <div class="cc-table-wrap">
              <table class="cc-table">
                <thead><tr><th>Claim</th><th>Handler</th><th>SLA Status</th><th>Auto-Escalation Status</th></tr></thead>
                <tbody>
                  ${slaAlertRows.map(r => `
                    <tr>
                      <td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${esc(r.c.slug)}">${esc(r.c.id)}</a></td>
                      <td>${esc(r.c.handler || 'Unassigned')}</td>
                      <td>${TP.slaChip(r.c, p.slug)}</td>
                      <td><span class="cc-pill ${r.s.state === 'breached' ? 'cc-pill-red' : 'cc-pill-amber'}">${esc(r.step)}</span></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </section>

          <!-- Pending Claims by Ageing + TAT by Stage vs Target -->
          <section class="cc-card">
            <div class="cc-card-head">
              <h3 class="cc-card-title">${icon('clock', 15)} Ageing Bands &amp; Stage TAT vs Target</h3>
              <a class="cc-view-all" href="#/p/${p.slug}/sla">View Details ${icon('arrowRight', 13)}</a>
            </div>
            <div class="mgr-dual-cols">
              <div>
                <div class="mgr-sub-h">Pending Claims by Ageing</div>
                ${bands.map(b => `
                  <div style="margin-bottom:7px">
                    <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:3px"><span>${esc(b.label)}</span><b class="mono">${num(b.count)} (${b.pct}%)</b></div>
                    <div style="height:6px;background:#e2e8f0;border-radius:99px;overflow:hidden"><div style="width:${b.pct}%;height:100%;background:${b.color}"></div></div>
                  </div>
                `).join('')}
              </div>
              <div>
                <div class="mgr-sub-h">TAT by Stage vs Target</div>
                <table class="cc-table">
                  <thead><tr><th>Stage</th><th>Actual</th><th>Target</th></tr></thead>
                  <tbody>
                    ${tatRows.map(t => `
                      <tr>
                        <td>${esc(t.stage)}</td>
                        <td class="mono" style="color:${t.over ? '#dc2626' : '#15803d'};font-weight:700">${t.actual}d</td>
                        <td class="mono">${t.target}d</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>

        <!-- Reserve Alerts (Outside Tolerance & Major Loss Thresholds) -->
        <section class="cc-card">
          <div class="cc-card-head">
            <h3 class="cc-card-title">${icon('flag', 15)} Reserve Adequacy &amp; Major Loss Alerts</h3>
            <a class="cc-view-all" href="#/p/${p.slug}/queue?view=team&major=1">Filter Major Losses ${icon('arrowRight', 13)}</a>
          </div>
          <div class="cc-table-wrap">
            <table class="cc-table">
              <thead><tr><th>Claim</th><th>Claimant &amp; Loss</th><th>Reserve</th><th>Expected Band</th><th>Alert Trigger</th><th>Handler</th></tr></thead>
              <tbody>
                ${reserveAlertRows.map(c => {
                  const fin = TP.claimFinancials(c);
                  return `
                    <tr>
                      <td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${esc(c.slug)}">${esc(c.id)}</a></td>
                      <td><b>${esc(c.claimant)}</b> <span style="color:var(--muted)">· ${esc(c.loss)}</span></td>
                      <td class="mono" style="font-weight:700">₹${Number(c.reserve).toFixed(1)}L</td>
                      <td class="mono">₹${fin.band.min}L – ₹${fin.band.max}L</td>
                      <td>
                        ${fin.majorLoss ? '<span class="cc-pill cc-pill-red">Major Loss ≥ ₹25L</span> ' : ''}
                        ${fin.outOfTolerance ? '<span class="cc-pill cc-pill-amber">Outside Tolerance</span>' : ''}
                      </td>
                      <td>${esc(c.handler || 'Unassigned')}</td>
                    </tr>`;
                }).join('') || '<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:12px">No reserve or major loss alerts.</td></tr>'}
              </tbody>
            </table>
          </div>
        </section>

        <!-- Expandable Show Insights Analytics Section -->
        <section class="cc-card">
          <div class="cc-card-head">
            <h3 class="cc-card-title">${icon('chart', 15)} Portfolio Analytics &amp; Insights</h3>
            <button type="button" class="btn sm" id="mgr-toggle-insights">${icon('chart', 13)} Show Insights</button>
          </div>
          <div id="mgr-insights-panel" style="display:none;padding-top:6px">
            <div class="rp-ins-grid">
              <div>
                <b>Portfolio Claims by Stage</b>
                ${TP.charts.pieLegend(TP.STAGES.map(s => ({ label: s.key, value: allClaims.filter(c => c.stage === s.key).length, color: s.color })), true)}
              </div>
              <div>
                <b>Loss Exposure Split</b>
                ${TP.charts.pieLegend(['Death', 'Grievous Injury', 'Simple Injury', 'TP Property Damage'].map((l, idx) => ({ label: l, value: allClaims.filter(c => c.loss === l).length, color: ['#ef4444', '#f59e0b', '#0ea5e9', '#8b5cf6'][idx] })), true)}
              </div>
            </div>
          </div>
        </section>
    `;

    const renderOverallView = () => {
      const teamKpis = [
        { label: 'Team Open Claims', val: num(openClaims.length), icon: 'briefcase', tone: 'blue', href: `#/p/${p.slug}/queue?view=team` },
        { label: 'Claims Closed', val: num(closedClaims.length), icon: 'checkCircle', tone: 'green', href: `#/p/${p.slug}/queue?view=team&closed=1` },
        { label: 'Team SLA Adherence', val: `${teamSlaAdh}%`, icon: 'shieldCheck', tone: 'teal', href: `#/p/${p.slug}/sla` },
        { label: 'Overdue Claims', val: num(breached.length), icon: 'alert', tone: 'red', href: `#/p/${p.slug}/queue?view=team&sla=breached` },
        { label: 'Pending Approvals', val: num(approvals.length), icon: 'flag', tone: 'purple', href: `#/p/${p.slug}/approvals` }
      ];
      const stageItems = (TP.STAGES || []).map(s => {
        const count = s.key === 'Closure'
          ? allClaims.filter(c => c.stage === 'Closure' || c.stage === 'Archive').length
          : allClaims.filter(c => c.stage === s.key).length;
        return { key: s.key, label: s.key, value: count, color: s.color, pct: allClaims.length ? Math.round((count / allClaims.length) * 100) : 0 };
      });
      const buckets = TP.computeMonthlyProductivity ? TP.computeMonthlyProductivity(allClaims) : [];
      const trendHtml = TP.renderMonthlyTrendChart ? TP.renderMonthlyTrendChart(buckets, { primary: 'Team Intake', secondary: 'Team Closed' }) : '';
      const slaBreakdown = [
        { label: 'Within SLA', count: openClaims.filter(c => TP.sla(c, p.slug).state === 'ok').length, color: '#10b981' },
        { label: 'Due Today', count: openClaims.filter(c => TP.sla(c, p.slug).state === 'today').length, color: '#f59e0b' },
        { label: 'At Risk', count: openClaims.filter(c => TP.sla(c, p.slug).state === 'risk').length, color: '#f97316' },
        { label: 'Overdue / Breached', count: breached.length, color: '#ef4444' }
      ];
      const appTypes = ['Liability Decision', 'Offer / Proposal', 'Compromise', 'Committee', 'Reopen'].map(t => {
        const sub = approvals.filter(a => a.type === t);
        return {
          type: t,
          count: sub.length,
          breached: sub.filter(a => a.breached).length,
          oldest: sub.reduce((mx, a) => Math.max(mx, a.age), 0)
        };
      });
      const overdueTop = breached.slice().sort((a, b) => TP.sla(a, p.slug).d - TP.sla(b, p.slug).d).slice(0, 6);

      return `
        <section class="cc-kpis" aria-label="Team Performance KPIs">
          ${teamKpis.map(k => `
            <a class="cc-kpi" href="${k.href}">
              <div class="cc-kpi-icon-box cc-tone-${k.tone}">${icon(k.icon, 17)}</div>
              <div class="cc-kpi-body">
                <span class="cc-kpi-label" title="${esc(k.label)}">${esc(k.label)}</span>
                <span class="cc-kpi-val">${esc(k.val)}</span>
              </div>
              <span class="cc-kpi-caret" aria-hidden="true">${icon('chevronRight', 14)}</span>
            </a>
          `).join('')}
        </section>

        <div class="cc-grid-top">
          <section class="cc-card">
            <div class="cc-card-head">
              <h3 class="cc-card-title">${icon('chart', 15)} Monthly Productivity Trends (Team)</h3>
              <a class="cc-view-all" href="#/p/${p.slug}/reports">Reports &amp; MIS ${icon('arrowRight', 13)}</a>
            </div>
            ${trendHtml}
          </section>

          <section class="cc-card">
            <div class="cc-card-head">
              <h3 class="cc-card-title">${icon('pie', 15)} Claims by Stage</h3>
              <a class="cc-view-all" href="#/p/${p.slug}/queue?view=team">Team Queue ${icon('arrowRight', 13)}</a>
            </div>
            <div class="cc-stage-donut-layout">
              <div class="cc-donut-box">${TP.charts.donutSvg(stageItems.filter(s => s.value > 0), num(allClaims.length), 'Total Claims', 178)}</div>
              <div class="cc-stage-legend">
                ${stageItems.map(s => `
                  <a class="cc-stage-leg-row" href="#/p/${p.slug}/queue?view=team&stage=${encodeURIComponent(s.key)}">
                    <span class="cc-stage-leg-l"><i class="cc-stage-dot" style="background:${s.color}"></i><span class="cc-stage-name">${esc(s.label)}</span></span>
                    <span class="cc-stage-leg-r"><b class="cc-stage-cnt">${num(s.value)}</b><span class="cc-stage-pct">${s.pct}%</span></span>
                  </a>`).join('')}
              </div>
            </div>
          </section>
        </div>

        <div class="cc-grid-mid">
          <section class="cc-card">
            <div class="cc-card-head">
              <h3 class="cc-card-title">${icon('users', 15)} Handler-wise Workload &amp; Team Performance</h3>
              <a class="cc-view-all" href="#/p/${p.slug}/allocation">Allocation ${icon('arrowRight', 13)}</a>
            </div>
            <div class="cc-table-wrap">
              <table class="cc-table">
                <thead><tr><th>Handler</th><th>Open</th><th>Due Today</th><th>Overdue</th><th>SLA %</th><th>Capacity</th></tr></thead>
                <tbody>
                  ${workloadRows.map(r => {
                    const hSla = r.open ? Math.round(((r.open - r.breached) / r.open) * 100) : 100;
                    return `
                      <tr>
                        <td><a class="cc-claim-link" href="#/p/${p.slug}/queue?view=team&handler=${encodeURIComponent(r.name)}">${esc(r.name)}</a></td>
                        <td class="mono">${num(r.open)}</td>
                        <td class="mono">${num(r.dueToday)}</td>
                        <td>${r.breached ? `<span class="cc-pill cc-pill-red">${num(r.breached)}</span>` : '<span class="cc-pill cc-pill-green">0</span>'}</td>
                        <td class="mono"><b>${hSla}%</b></td>
                        <td style="min-width:110px">
                          <div style="display:flex;align-items:center;gap:6px">
                            <div style="flex:1;height:6px;background:#e2e8f0;border-radius:99px;overflow:hidden"><div style="width:${r.pct}%;height:100%;background:${r.pct > 85 ? '#ef4444' : '#2563eb'}"></div></div>
                            <span class="mono" style="font-size:11px;color:var(--muted)">${r.pct}%</span>
                          </div>
                        </td>
                      </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </section>

          <section class="cc-card">
            <div class="cc-card-head">
              <h3 class="cc-card-title">${icon('shieldCheck', 15)} SLA Analysis (${num(openClaims.length)} Open)</h3>
              <a class="cc-view-all" href="#/p/${p.slug}/sla">SLA &amp; TAT ${icon('arrowRight', 13)}</a>
            </div>
            <div class="cc-sla-bars">
              ${slaBreakdown.map(s => {
                const pct = openClaims.length ? Math.round((s.count / openClaims.length) * 100) : 0;
                return `
                  <div class="cc-sla-bar-row">
                    <div class="cc-sla-bar-top"><span>${esc(s.label)}</span><b class="mono">${num(s.count)} (${pct}%)</b></div>
                    <div class="cc-sla-bar-track"><div class="cc-sla-bar-fill" style="width:${pct}%;background:${s.color}"></div></div>
                  </div>`;
              }).join('')}
            </div>
          </section>
        </div>

        <div class="cc-grid-top">
          <section class="cc-card">
            <div class="cc-card-head">
              <h3 class="cc-card-title">${icon('alert', 15)} Overdue Claims (${num(breached.length)})</h3>
              <a class="cc-view-all" href="#/p/${p.slug}/queue?view=team&sla=breached">View All ${icon('arrowRight', 13)}</a>
            </div>
            <div class="cc-table-wrap">
              <table class="cc-table">
                <thead><tr><th>Claim</th><th>Claimant &amp; Loss</th><th>Handler</th><th>SLA Status</th></tr></thead>
                <tbody>
                  ${overdueTop.map(c => `
                    <tr>
                      <td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${esc(c.slug)}">${esc(c.id)}</a></td>
                      <td>${esc(c.claimant)} · <span style="color:var(--muted)">${esc(c.loss)}</span></td>
                      <td>${esc(c.handler || 'Unassigned')}</td>
                      <td>${TP.slaChip(c, p.slug)}</td>
                    </tr>
                  `).join('') || '<tr><td colspan="4" style="text-align:center;color:var(--muted);padding:12px">No overdue claims.</td></tr>'}
                </tbody>
              </table>
            </div>
          </section>

          <section class="cc-card">
            <div class="cc-card-head">
              <h3 class="cc-card-title">${icon('shieldCheck', 15)} Pending Approvals (${num(approvals.length)})</h3>
              <a class="cc-view-all" href="#/p/${p.slug}/approvals">View Pendency ${icon('arrowRight', 13)}</a>
            </div>
            <div class="cc-table-wrap">
              <table class="cc-table">
                <thead><tr><th>Approval Type</th><th>Pending</th><th>Breached</th><th>Oldest Age</th></tr></thead>
                <tbody>
                  ${appTypes.map(a => `
                    <tr>
                      <td><a class="cc-claim-link" href="#/p/${p.slug}/approvals?type=${encodeURIComponent(a.type)}">${esc(a.type)}</a></td>
                      <td class="mono"><b>${num(a.count)}</b></td>
                      <td>${a.breached ? `<span class="cc-pill cc-pill-red">${num(a.breached)}</span>` : '<span class="cc-pill cc-pill-green">0</span>'}</td>
                      <td class="mono">${a.count ? a.oldest + 'd' : '—'}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      `;
    };

    const html = `
      <div class="cc-root" id="mgr-root">
        <div class="cc-switcher-row">
          <div class="cc-seg" id="mgr-view-switch" role="tablist" aria-label="Manager dashboard view">
            <button type="button" class="cc-seg-btn ${TP._mgrDashMode === 'my' ? 'active' : ''}" id="mgr-tab-my" data-mgr-mode="my" role="tab" aria-selected="${TP._mgrDashMode === 'my'}">
              ${icon('user', 14)}<span>My Dashboard</span>
            </button>
            <button type="button" class="cc-seg-btn ${TP._mgrDashMode === 'overall' ? 'active' : ''}" id="mgr-tab-overall" data-mgr-mode="overall" role="tab" aria-selected="${TP._mgrDashMode === 'overall'}">
              ${icon('users', 14)}<span>Overall Work</span>
            </button>
          </div>
        </div>
        <div class="cc-body" id="mgr-dash-body">
          ${TP._mgrDashMode === 'overall' ? renderOverallView() : renderMyView()}
        </div>
      </div>
    `;

    return {
      html,
      after: (root) => {
        if (!root) return;
        const bodyEl = root.querySelector('#mgr-dash-body');
        const tabMy = root.querySelector('#mgr-tab-my');
        const tabOv = root.querySelector('#mgr-tab-overall');

        const bindInsights = () => {
          const btn = root.querySelector('#mgr-toggle-insights');
          const pnl = root.querySelector('#mgr-insights-panel');
          if (btn && pnl) {
            btn.onclick = () => {
              const open = pnl.style.display === 'none';
              pnl.style.display = open ? 'block' : 'none';
              btn.innerHTML = `${icon('chart', 13)} ${open ? 'Hide Insights' : 'Show Insights'}`;
            };
          }
        };

        const switchMgrMode = (next) => {
          TP._mgrDashMode = next === 'overall' ? 'overall' : 'my';
          if (tabMy) {
            tabMy.classList.toggle('active', TP._mgrDashMode === 'my');
            tabMy.setAttribute('aria-selected', TP._mgrDashMode === 'my' ? 'true' : 'false');
          }
          if (tabOv) {
            tabOv.classList.toggle('active', TP._mgrDashMode === 'overall');
            tabOv.setAttribute('aria-selected', TP._mgrDashMode === 'overall' ? 'true' : 'false');
          }
          if (bodyEl) {
            bodyEl.innerHTML = TP._mgrDashMode === 'overall' ? renderOverallView() : renderMyView();
            bindInsights();
          }
        };

        if (tabMy) tabMy.onclick = () => switchMgrMode('my');
        if (tabOv) tabOv.onclick = () => switchMgrMode('overall');
        bindInsights();
      }
    };
  };

  /* ------------------------------------------------------------
     PAGE 3: ALLOCATION & ROUTING
     ------------------------------------------------------------ */
  TP.pages.allocation = (p, q) => {
    const state = { tab: (q && q.tab) || 'unassigned', sel: new Set(), page: 1 };

    const openManualAssignModal = (claimsToAssign, titleLabel, forceHighValue) => {
      const list = Array.isArray(claimsToAssign) ? claimsToAssign : [claimsToAssign];
      const handlers = handlerNames();
      const targetOpts = forceHighValue
        ? ['Karthik Raman (Senior Handler / Appeals)', 'Dakshata A A (Senior Claims Handler)', 'Legal Desk – Adv. Prakash Rao']
        : handlers;
      TP.openModal(`
        <div class="modal-h">
          <div class="ico-tile" style="--c:#2563eb">${icon('users', 18)}</div>
          <h3>${esc(titleLabel)} (${list.length} claim${list.length > 1 ? 's' : ''})</h3>
          <button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 18)}</button>
        </div>
        <div class="modal-b">
          <div class="form">
            <div class="field full">
              <label>${forceHighValue ? 'Route To Senior Handler / Legal Desk' : 'Assign To Handler'} <span style="color:#ef4444">*</span></label>
              <select id="mgr-alloc-target">
                ${targetOpts.map(h => `<option value="${esc(h.split(' (')[0])}">${esc(h)}</option>`).join('')}
              </select>
            </div>
            <div class="field full">
              <label>Assignment / Routing Reason <span style="color:#ef4444">*</span></label>
              <textarea id="mgr-alloc-reason" rows="3" placeholder="Provide reason for manual assignment or escalation routing…"></textarea>
            </div>
          </div>
        </div>
        <div class="modal-f">
          <button type="button" class="btn" data-act="close">Cancel</button>
          <button type="button" class="btn primary" id="mgr-alloc-save">${icon('check', 14)} Confirm Assignment</button>
        </div>
      `);
      const saveBtn = document.getElementById('mgr-alloc-save');
      if (saveBtn) {
        saveBtn.onclick = () => {
          const target = document.getElementById('mgr-alloc-target').value;
          const reason = (document.getElementById('mgr-alloc-reason').value || '').trim();
          if (!reason) { TP.toast('Reason is mandatory for assignment', 'alert'); return; }
          list.forEach(c => {
            const prev = c.handler || 'Unassigned';
            c.handler = target.startsWith('Legal Desk') ? 'Karthik Raman' : target;
            if (target.startsWith('Legal Desk')) c.routedLegalDesk = true;
            c.reassignmentRequest = null;
            c.escalation = null;
            c.assignmentHistory = c.assignmentHistory || [];
            c.assignmentHistory.unshift({ previousAssignee: prev, newAssignee: c.handler, reassignedBy: p.user.name, date: new Date().toISOString().slice(0, 10), reason });
            if (TP.addAudit) TP.addAudit(c, p.user.name, `Allocated (${prev} -> ${c.handler})`, reason);
          });
          TP.touch();
          TP.closeAll();
          TP.toast(`${list.length} claim(s) assigned to ${target}`, 'user');
          TP.route();
        };
      }
    };

    const openTagEventModal = (claimsToTag) => {
      const list = Array.isArray(claimsToTag) ? claimsToTag : [claimsToTag];
      TP.openModal(`
        <div class="modal-h">
          <div class="ico-tile" style="--c:#8b5cf6">${icon('flag', 18)}</div>
          <h3>Tag Mass-Casualty / Catastrophe Event (${list.length})</h3>
          <button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 18)}</button>
        </div>
        <div class="modal-b">
          <div class="form">
            <div class="field full">
              <label>Select Catastrophe / Mass-Casualty Event <span style="color:#ef4444">*</span></label>
              <select id="mgr-evt-select">
                ${TP.EVENTS.map(ev => `<option value="${esc(ev.id)}">${esc(ev.id)} · ${esc(ev.title)} (${esc(ev.location)})</option>`).join('')}
              </select>
            </div>
          </div>
        </div>
        <div class="modal-f">
          <button type="button" class="btn" data-act="close">Cancel</button>
          <button type="button" class="btn primary" id="mgr-evt-save">${icon('check', 14)} Tag Event</button>
        </div>
      `);
      const saveBtn = document.getElementById('mgr-evt-save');
      if (saveBtn) {
        saveBtn.onclick = () => {
          const eid = document.getElementById('mgr-evt-select').value;
          TP.tagClaimEvent(list, eid, p.user.name);
          TP.closeAll();
          TP.toast(`Tagged ${list.length} claim(s) to ${eid}`, 'check');
          TP.route();
        };
      }
    };

    const renderPage = () => {
      const allClaims = TP.scopeOf(p);
      const unassigned = allClaims.filter(c => !isClosedLike(c) && !c.handler);
      const reassignReqs = allClaims.filter(c => !isClosedLike(c) && c.reassignmentRequest);
      const escalations = allClaims.filter(c => !isClosedLike(c) && (c.escalation || TP.sla(c, p.slug).state === 'breached'));
      const openTeam = allClaims.filter(c => !isClosedLike(c));

      const tabs = [
        { key: 'unassigned', label: 'Unassigned', n: unassigned.length },
        { key: 'requests', label: 'Reassignment Requests', n: reassignReqs.length },
        { key: 'escalations', label: 'Escalations', n: escalations.length },
        { key: 'rules', label: 'Rules (View Only)', n: TP.ALLOCATION_RULES.length },
        { key: 'events', label: 'Event View', n: TP.EVENTS.length }
      ];

      let mainHtml = '';
      if (state.tab === 'unassigned') {
        mainHtml = `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px">
            <span style="font-size:12px;color:var(--muted)">Rule &amp; skill recommendations computed from jurisdiction, loss type &amp; value band</span>
            <div style="display:flex;gap:8px">
              <button type="button" class="btn sm primary" id="mgr-auto-alloc">${icon('zap', 13)} Auto-Allocate Selected</button>
              <button type="button" class="btn sm" id="mgr-bulk-tag-evt">${icon('flag', 13)} Tag Event</button>
            </div>
          </div>
          <div class="rp-table-card" style="box-shadow:none">
          <div class="rp-table-scroll rp-table-scroll--split">
            <table class="rp-table rp-table--sticky-act">
              <thead><tr><th style="width:34px;text-align:center"><input type="checkbox" id="mgr-alloc-all"></th><th class="rp-col-claim">Claim</th><th>Loss Type</th><th>Court</th><th class="rp-col-sla">Value Band</th><th class="rp-col-sla">Flags</th><th>Suggested Handler</th><th class="rp-col-act">Actions</th></tr></thead>
              <tbody>
                ${unassigned.slice((state.page - 1) * 12, state.page * 12).map(c => {
                  const sug = suggestAllocation(c);
                  const fin = TP.claimFinancials(c);
                  const vBand = Number(c.reserve) >= 25 ? 'High (>₹25L)' : Number(c.reserve) >= 5 ? 'Mid (₹5–25L)' : 'Standard (≤₹5L)';
                  return `
                    <tr>
                      <td style="text-align:center"><input type="checkbox" class="mgr-alloc-cb" value="${esc(c.slug)}"></td>
                      <td class="rp-col-claim"><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${esc(c.slug)}">${esc(c.id)}</a><div style="font-size:10.5px;color:var(--muted)">${esc(c.claimant)}</div></td>
                      <td>${esc(c.loss)}</td>
                      <td>${esc(c.court || c.city)}</td>
                      <td class="rp-col-sla"><span class="cc-pill cc-pill-slate">${esc(vBand)}</span></td>
                      <td class="rp-col-sla">
                        ${c.loss === 'Death' ? '<span class="cc-pill cc-pill-red">Fatal</span> ' : ''}
                        ${fin.majorLoss ? '<span class="cc-pill cc-pill-amber">High-value</span> ' : ''}
                        ${c.eventTag ? `<span class="cc-pill cc-pill-blue">${esc(c.eventTag)}</span>` : ''}
                      </td>
                      <td><b>${esc(sug.handler)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(sug.reason)}</div></td>
                      <td class="rp-col-act"><div class="rp-act-group">
                        <button type="button" class="btn sm" data-mgr-assign="${esc(c.slug)}">Assign</button>
                        ${(c.loss === 'Death' || fin.majorLoss) ? `<button type="button" class="btn sm" data-mgr-route-hv="${esc(c.slug)}" style="color:#dc2626">Route Senior</button>` : ''}
                        <button type="button" class="btn sm" data-mgr-tag="${esc(c.slug)}">Event</button>
                      </div></td>
                    </tr>`;
                }).join('') || '<tr><td colspan="8" style="text-align:center;color:var(--muted);padding:16px">All claims are currently assigned.</td></tr>'}
              </tbody>
            </table>
          </div>
          ${TP.roleUI ? TP.roleUI.pagerHtml('mgr-al-un', unassigned.length, state.page, 12, 'unassigned claims') : ''}
          </div>`;
      } else if (state.tab === 'requests') {
        mainHtml = `
          <div class="rp-table-card" style="box-shadow:none">
          <div class="rp-table-scroll rp-table-scroll--split">
            <table class="rp-table rp-table--sticky-act">
              <thead><tr><th>Claim</th><th>Claimant</th><th>Requested By</th><th>Reason</th><th>Requested Date</th><th>Action</th></tr></thead>
              <tbody>
                ${reassignReqs.slice((state.page - 1) * 12, state.page * 12).map(c => `
                  <tr>
                    <td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${esc(c.slug)}">${esc(c.id)}</a></td>
                    <td>${esc(c.claimant)} · <span style="color:var(--muted)">${esc(c.loss)}</span></td>
                    <td><b>${esc(c.reassignmentRequest.requestedBy)}</b></td>
                    <td>${esc(c.reassignmentRequest.reason)}</td>
                    <td class="mono">${TP.fmtDate(c.reassignmentRequest.requestedDate)}</td>
                    <td><button type="button" class="btn sm primary" data-mgr-assign="${esc(c.slug)}">Reassign</button></td>
                  </tr>
                `).join('') || '<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:16px">No pending reassignment requests.</td></tr>'}
              </tbody>
            </table>
          </div>
          ${TP.roleUI ? TP.roleUI.pagerHtml('mgr-al-rq', reassignReqs.length, state.page, 12, 'requests') : ''}
          </div>`;
      } else if (state.tab === 'escalations') {
        mainHtml = `
          <div class="rp-table-card" style="box-shadow:none">
          <div class="rp-table-scroll rp-table-scroll--split">
            <table class="rp-table rp-table--sticky-act">
              <thead><tr><th class="rp-col-claim">Claim</th><th>Current Handler</th><th class="rp-col-sla">SLA</th><th>Escalation Trigger</th><th class="rp-col-sla">Step Reached</th><th class="rp-col-act">Action</th></tr></thead>
              <tbody>
                ${escalations.slice((state.page - 1) * 12, state.page * 12).map(c => `
                  <tr>
                    <td class="rp-col-claim"><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${esc(c.slug)}">${esc(c.id)}</a></td>
                    <td>${esc(c.handler || 'Unassigned')}</td>
                    <td class="rp-col-sla">${TP.slaChip(c, p.slug)}</td>
                    <td>${esc((c.escalation && c.escalation.reason) || 'SLA Breach')}</td>
                    <td class="rp-col-sla"><span class="cc-pill cc-pill-red">${esc((c.escalation && c.escalation.step) || 'Level 2 – Claims Manager')}</span></td>
                    <td class="rp-col-act"><div class="rp-act-group"><button type="button" class="btn sm primary" data-mgr-assign="${esc(c.slug)}">Reassign</button></div></td>
                  </tr>
                `).join('') || '<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:16px">No escalated claims.</td></tr>'}
              </tbody>
            </table>
          </div>
          ${TP.roleUI ? TP.roleUI.pagerHtml('mgr-al-es', escalations.length, state.page, 12, 'escalations') : ''}
          </div>`;
      } else if (state.tab === 'rules') {
        mainHtml = `
          <div style="margin-bottom:8px;font-size:12px;color:var(--muted)">Read-only view of business allocation rules configured by Admin.</div>
          <div class="cc-table-wrap">
            <table class="cc-table">
              <thead><tr><th>Rule ID</th><th>Tribunal Jurisdiction</th><th>Claim Type</th><th>Value Band</th><th>Target Skill</th><th>Rule Specification</th></tr></thead>
              <tbody>
                ${TP.ALLOCATION_RULES.map(r => `
                  <tr>
                    <td class="mono"><b>${esc(r.id)}</b></td>
                    <td>${esc(r.jurisdiction)}</td>
                    <td>${esc(r.claimType)}</td>
                    <td><span class="cc-pill cc-pill-slate">${esc(r.valueBand)}</span></td>
                    <td><span class="cc-pill cc-pill-blue">${esc(r.targetSkill)}</span></td>
                    <td>${esc(r.ruleText)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>`;
      } else {
        mainHtml = `
          <div style="display:flex;flex-direction:column;gap:12px">
            ${TP.EVENTS.map(ev => {
              const linked = allClaims.filter(c => c.eventTag === ev.id);
              return `
                <section class="card" style="padding:12px 14px">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px">
                    <div><b>${esc(ev.id)} · ${esc(ev.title)}</b><div style="font-size:11.5px;color:var(--muted)">${esc(ev.location)} · ${TP.fmtDate(ev.date)} · ${esc(ev.severity)}</div></div>
                    <span class="cc-pill cc-pill-blue">${num(linked.length)} linked claims</span>
                  </div>
                  <div class="cc-table-wrap">
                    <table class="cc-table">
                      <thead><tr><th>Claim</th><th>Claimant</th><th>Status</th><th>Handler</th><th>Reserve</th><th>Make / Model</th><th>Loss Type</th><th>Loss Date</th></tr></thead>
                      <tbody>
                        ${linked.map(c => `
                          <tr>
                            <td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${esc(c.slug)}">${esc(c.id)}</a></td>
                            <td>${esc(c.claimant)}</td>
                            <td>${TP.claimStatusChip(c)}</td>
                            <td>${esc(c.handler || 'Unassigned')}</td>
                            <td class="mono">₹${Number(c.reserve).toFixed(1)}L</td>
                            <td>${esc(TP.makeModelOf ? TP.makeModelOf(c) : (c.makeModel || '—'))}</td>
                            <td>${esc(c.loss || '—')}</td>
                            <td class="mono">${TP.fmtDate(c.accDate)}</td>
                          </tr>
                        `).join('') || '<tr><td colspan="8" style="color:var(--muted);text-align:center;padding:8px">No claims tagged yet.</td></tr>'}
                      </tbody>
                    </table>
                  </div>
                </section>`;
            }).join('')}
          </div>`;
      }

      const capPanel = `
        <section class="cc-card">
          <div class="cc-card-head"><h3 class="cc-card-title">${icon('users', 14)} Handler Capacity &amp; Skills</h3></div>
          <div style="display:flex;flex-direction:column;gap:10px">
            ${handlerNames().map(h => {
              const open = openTeam.filter(c => c.handler === h).length;
              const info = (TP.HANDLER_SKILLS && TP.HANDLER_SKILLS[h]) || { skills: ['Motor TP'], limit: 220 };
              const pct = Math.min(100, Math.round((open / info.limit) * 100));
              return `
                <div style="padding:8px 10px;border:1px solid var(--border);border-radius:8px;background:var(--surface-2)">
                  <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px"><b>${esc(h)}</b><span class="mono">${open} / ${info.limit}</span></div>
                  <div style="height:6px;background:#e2e8f0;border-radius:99px;overflow:hidden;margin-bottom:6px"><div style="width:${pct}%;height:100%;background:${pct > 85 ? '#ef4444' : '#2563eb'}"></div></div>
                  <div style="display:flex;flex-wrap:wrap;gap:4px">${info.skills.map(sk => `<span class="cc-pill cc-pill-blue" style="font-size:10px;padding:2px 7px">${esc(sk)}</span>`).join('')}</div>
                </div>`;
            }).join('')}
          </div>
        </section>`;

      return `
        <div class="cc-root">
          <div class="tabs" style="margin-bottom:2px">
            ${tabs.map(t => `<button type="button" class="tab ${state.tab === t.key ? 'active' : ''}" data-mgr-tab="${t.key}">${esc(t.label)} <span class="count">${num(t.n)}</span></button>`).join('')}
          </div>
          <div class="mgr-alloc-layout">
            <section class="cc-card">${mainHtml}</section>
            <div>${capPanel}</div>
          </div>
        </div>`;
    };

    return {
      html: renderPage(),
      after(root) {
        if (!root) return;
        const bind = () => {
          root.querySelectorAll('[data-mgr-tab]').forEach(btn => {
            btn.onclick = () => { state.tab = btn.dataset.mgrTab; state.page = 1; root.innerHTML = renderPage(); bind(); };
          });
          if (TP.roleUI) TP.roleUI.bindPagers(root, (_, np) => { state.page = np; root.innerHTML = renderPage(); bind(); });
          root.querySelectorAll('[data-mgr-assign]').forEach(btn => {
            btn.onclick = () => { const c = TP.byId[btn.dataset.mgrAssign]; if (c) openManualAssignModal(c, 'Manual Claim Assignment', false); };
          });
          root.querySelectorAll('[data-mgr-route-hv]').forEach(btn => {
            btn.onclick = () => { const c = TP.byId[btn.dataset.mgrRouteHv]; if (c) openManualAssignModal(c, 'High-Value / Sensitive Routing', true); };
          });
          root.querySelectorAll('[data-mgr-tag]').forEach(btn => {
            btn.onclick = () => { const c = TP.byId[btn.dataset.mgrTag]; if (c) openTagEventModal(c); };
          });
          const selAll = root.querySelector('#mgr-alloc-all');
          if (selAll) {
            selAll.onchange = () => root.querySelectorAll('.mgr-alloc-cb').forEach(cb => { cb.checked = selAll.checked; });
          }
          const autoBtn = root.querySelector('#mgr-auto-alloc');
          if (autoBtn) {
            autoBtn.onclick = () => {
              const checked = Array.from(root.querySelectorAll('.mgr-alloc-cb:checked')).map(cb => TP.byId[cb.value]).filter(Boolean);
              if (!checked.length) { TP.toast('Select at least one unassigned claim to auto-allocate', 'alert'); return; }
              checked.forEach(c => {
                const sug = suggestAllocation(c);
                c.handler = sug.handler;
                if (TP.addAudit) TP.addAudit(c, p.user.name, `Rule Auto-Allocated -> ${sug.handler}`, sug.reason);
              });
              TP.touch();
              TP.toast(`Auto-allocated ${checked.length} claim(s) using allocation rules`, 'check');
              TP.route();
            };
          }
          const bulkTagBtn = root.querySelector('#mgr-bulk-tag-evt');
          if (bulkTagBtn) {
            bulkTagBtn.onclick = () => {
              const checked = Array.from(root.querySelectorAll('.mgr-alloc-cb:checked')).map(cb => TP.byId[cb.value]).filter(Boolean);
              if (!checked.length) { TP.toast('Select claim(s) to tag to an event', 'alert'); return; }
              openTagEventModal(checked);
            };
          }
        };
        bind();
      }
    };
  };

  /* ------------------------------------------------------------
     PAGE 4: APPROVALS (PENDENCY, VIEW ONLY)
     ------------------------------------------------------------ */
  TP.pages.approvals = (p, q) => {
    const state = { type: (q && q.type) || 'All', page: 1 };
    const allClaims = TP.scopeOf(p);
    const items = allClaims.map(c => TP.approvalPendencyOf(c)).filter(Boolean);
    const types = ['All', 'Liability Decision', 'Offer / Proposal', 'Compromise', 'Committee', 'Reopen'];
    const levels = ['Branch', 'Zonal', 'Technical', 'National', 'Corporate'];

    const renderPage = () => {
      const rows = state.type === 'All' ? items : items.filter(x => x.type === state.type);
      return `
        <div class="cc-root">
          <div class="cc-card" style="background:#f8fbff">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
              <div style="font-size:12.5px;color:#334155">${icon('lock', 14)} <b>View Only for Claims Manager:</b> Approval decisions belong exclusively to <b>Claims Approver</b>. Manager tracks pendency and sends reminders.</div>
              <button type="button" class="btn sm" disabled title="Owned by Claims Approver" style="opacity:0.6;cursor:not-allowed">${icon('lock', 12)} Approve (Owned by Claims Approver)</button>
            </div>
          </div>

          <!-- Level Summary -->
          <div class="mgr-kpi-grid" style="grid-template-columns:repeat(5,minmax(0,1fr))">
            ${levels.map(lv => {
              const sub = items.filter(a => a.level === lv);
              const oldest = sub.reduce((mx, a) => Math.max(mx, a.age), 0);
              return `
                <div class="cc-card" style="padding:10px 12px;gap:4px">
                  <div style="font-size:11.5px;color:var(--muted);font-weight:600">${esc(lv)} Level</div>
                  <div style="font-size:20px;font-weight:800" class="mono">${num(sub.length)}</div>
                  <div style="font-size:11px;color:var(--muted)">Oldest: <b class="mono">${sub.length ? oldest + 'd' : '—'}</b></div>
                </div>`;
            }).join('')}
          </div>

          <!-- Pending Approvals by Type -->
          <section class="rp-table-card">
            <div class="rp-card-head">
              <h3>${icon('shieldCheck', 15)} Pending Approvals by Type (${num(rows.length)})</h3>
              <div class="tabs" style="margin:0">
                ${types.map(t => `<button type="button" class="tab ${state.type === t ? 'active' : ''}" data-app-type="${esc(t)}">${esc(t)}</button>`).join('')}
              </div>
            </div>
            <div class="rp-table-scroll">
              <table class="rp-table rp-table--sticky-act">
                <thead><tr><th class="rp-col-claim">Claim</th><th class="rp-col-sla">Type</th><th class="rp-col-num">Amount</th><th class="rp-col-sla">Level</th><th>Approver Role</th><th class="rp-col-num">Age</th><th class="rp-col-sla">Breached</th><th class="rp-col-act">Actions</th></tr></thead>
                <tbody>
                  ${rows.slice((state.page - 1) * 12, state.page * 12).map(a => `
                    <tr>
                      <td class="rp-col-claim"><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${esc(a.claim.slug)}">${esc(a.claim.id)}</a><div style="font-size:10.5px;color:var(--muted)">${esc(a.claim.claimant)}</div></td>
                      <td class="rp-col-sla"><span class="cc-pill cc-pill-blue">${esc(a.type)}</span></td>
                      <td class="mono rp-col-num">₹${a.amount.toFixed(1)}L</td>
                      <td class="rp-col-sla">${esc(a.level)}</td>
                      <td>${esc(a.approverRole)}</td>
                      <td class="mono rp-col-num">${a.age}d</td>
                      <td class="rp-col-sla">${a.breached ? '<span class="cc-pill cc-pill-red">Yes (Breached)</span>' : '<span class="cc-pill cc-pill-green">No</span>'}</td>
                      <td class="rp-col-act"><div class="rp-act-group">
                        <button type="button" class="btn sm" data-remind-app="${esc(a.claim.slug)}">${icon('bell', 12)} Remind Approver</button>
                        <a class="btn sm" href="#/p/${p.slug}/claim/${esc(a.claim.slug)}">Open Claim</a>
                      </div></td>
                    </tr>
                  `).join('') || '<tr><td colspan="8" style="text-align:center;color:var(--muted);padding:16px">No pending approvals in this category.</td></tr>'}
                </tbody>
              </table>
            </div>
            ${TP.roleUI ? TP.roleUI.pagerHtml('mgr-app', rows.length, state.page, 12, 'pending approvals') : ''}
          </section>

          <!-- Authority Matrix (Read Only) -->
          <section class="cc-card">
            <div class="cc-card-head">
              <h3 class="cc-card-title">${icon('scale', 15)} Financial Authority Matrix (Read Only)</h3>
              <span class="cc-pill cc-pill-slate">Configured by Admin</span>
            </div>
            <div class="cc-table-wrap">
              <table class="cc-table">
                <thead><tr><th>Role / Tier</th><th>Reserve</th><th>Offer</th><th>Compromise</th><th>Award Payment</th><th>Appeal</th><th>Denial</th><th>Expense</th></tr></thead>
                <tbody>
                  ${TP.AUTHORITY_MATRIX.map(m => `
                    <tr>
                      <td><b>${esc(m.role)}</b></td>
                      <td class="mono">${esc(m.reserve)}</td>
                      <td class="mono">${esc(m.offer)}</td>
                      <td class="mono">${esc(m.compromise)}</td>
                      <td class="mono">${esc(m.awardPay)}</td>
                      <td>${esc(m.appeal)}</td>
                      <td class="mono">${esc(m.denial)}</td>
                      <td class="mono">${esc(m.expense)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </section>
        </div>`;
    };

    return {
      html: renderPage(),
      after(root) {
        if (!root) return;
        const bind = () => {
          root.querySelectorAll('[data-app-type]').forEach(b => {
            b.onclick = () => { state.type = b.dataset.appType; state.page = 1; root.innerHTML = renderPage(); bind(); };
          });
          if (TP.roleUI) TP.roleUI.bindPagers(root, (_, np) => { state.page = np; root.innerHTML = renderPage(); bind(); });
          root.querySelectorAll('[data-remind-app]').forEach(b => {
            b.onclick = () => {
              const c = TP.byId[b.dataset.remindApp];
              if (!c) return;
              if (TP.addAudit) TP.addAudit(c, p.user.name, 'Approval Reminder Sent', 'Reminder sent to Claims Approver for pending decision');
              TP.toast(`Reminder sent to Claims Approver for ${c.id}`, 'bell');
            };
          });
        };
        bind();
      }
    };
  };

  /* ------------------------------------------------------------
     PAGE 5: SLA & TAT
     ------------------------------------------------------------ */
  TP.pages.sla = (p) => {
    const allClaims = TP.scopeOf(p);
    const openClaims = allClaims.filter(c => !isClosedLike(c));
    const breachedAndRisk = openClaims
      .filter(c => ['breached', 'risk', 'today'].includes(TP.sla(c, p.slug).state))
      .slice()
      .sort((a, b) => TP.sla(a, p.slug).d - TP.sla(b, p.slug).d);
    const clockStopped = allClaims.filter(c => c.clockStopped);
    let page = 1;

    const renderHtml = () => `
      <div class="cc-root">
        <section class="cc-card">
          <div class="cc-card-head">
            <h3 class="cc-card-title">${icon('clock', 15)} TAT by Stage &amp; Claim Type vs Target (Read Only)</h3>
            <span class="cc-pill cc-pill-slate">Configured by Admin</span>
          </div>
          <div class="cc-table-wrap">
            <table class="cc-table">
              <thead><tr><th>Stage</th><th>Claim Type</th><th>Target TAT</th><th>Actual Avg</th><th>Escalation Step 1</th><th>Escalation Step 2</th><th>Statutory / Court Rule</th></tr></thead>
              <tbody>
                ${TP.SLA_PARAMS.map(sp => {
                  const sub = allClaims.filter(c => c.stage === sp.stage && c.ageDays != null);
                  const avg = sub.length ? +(sub.reduce((s, c) => s + Math.min(c.ageDays, sp.targetDays * 2), 0) / sub.length).toFixed(1) : 0;
                  return `
                    <tr>
                      <td><b>${esc(sp.stage)}</b></td>
                      <td>${esc(sp.claimType)}</td>
                      <td class="mono">${sp.targetDays} days</td>
                      <td class="mono" style="font-weight:700;color:${avg > sp.targetDays ? '#dc2626' : '#15803d'}">${avg} days</td>
                      <td>${esc(sp.escL1)}</td>
                      <td>${esc(sp.escL2)}</td>
                      <td>${esc(sp.statutory)}</td>
                    </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </section>

        <section class="rp-table-card">
          <div class="rp-card-head">
            <h3>${icon('alert', 15)} Breached &amp; At-Risk Claims (${num(breachedAndRisk.length)})</h3>
          </div>
          <div class="rp-table-scroll">
            <table class="rp-table rp-table--sticky-act">
              <thead><tr><th class="rp-col-claim">Claim</th><th>Claimant &amp; Loss</th><th>Handler</th><th class="rp-col-sla">SLA Status</th><th class="rp-col-sla">Auto-Escalation Step</th><th class="rp-col-act">Actions</th></tr></thead>
              <tbody>
                ${breachedAndRisk.slice((page - 1) * 12, page * 12).map(c => {
                  const s = TP.sla(c, p.slug);
                  const step = (c.escalation && c.escalation.step) || (s.d < -3 ? 'Level 3 – Zonal Head' : s.d < 0 ? 'Level 2 – Claims Manager' : 'Level 1 – Team Lead');
                  return `
                    <tr>
                      <td class="rp-col-claim"><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${esc(c.slug)}">${esc(c.id)}</a></td>
                      <td>${esc(c.claimant)} · <span style="color:var(--muted)">${esc(c.loss)}</span></td>
                      <td>${esc(c.handler || 'Unassigned')}</td>
                      <td class="rp-col-sla">${TP.slaChip(c, p.slug)}</td>
                      <td class="rp-col-sla"><span class="cc-pill ${s.state === 'breached' ? 'cc-pill-red' : 'cc-pill-amber'}">${esc(step)}</span></td>
                      <td class="rp-col-act"><div class="rp-act-group">
                        <a class="btn sm" href="#/p/${p.slug}/claim/${esc(c.slug)}">Open Claim</a>
                        <a class="btn sm" href="#/p/${p.slug}/allocation?tab=escalations">Reassign</a>
                      </div></td>
                    </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
          ${TP.roleUI ? TP.roleUI.pagerHtml('mgr-sla', breachedAndRisk.length, page, 12, 'breached / at-risk claims') : ''}
        </section>

        <section class="cc-card">
          <div class="cc-card-head">
            <h3 class="cc-card-title">${icon('pause', 15)} Clock-Stopped Claims (${num(clockStopped.length)})</h3>
          </div>
          <div class="cc-table-wrap">
            <table class="cc-table">
              <thead><tr><th>Claim</th><th>Claimant</th><th>Court / Forum</th><th>Clock-Stop Reason</th><th>Clock Stopped Since</th><th>Days Paused</th><th>Action</th></tr></thead>
              <tbody>
                ${clockStopped.map(c => `
                  <tr>
                    <td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${esc(c.slug)}">${esc(c.id)}</a></td>
                    <td>${esc(c.claimant)}</td>
                    <td>${esc(c.court || c.ps || '—')}</td>
                    <td>${esc(c.clockStopReason)}</td>
                    <td class="mono">${TP.fmtDate(c.clockStoppedOn)}</td>
                    <td class="mono">${num(c.clockStopDays || 0)}d</td>
                    <td><a class="btn sm" href="#/p/${p.slug}/claim/${esc(c.slug)}">Open Claim</a></td>
                  </tr>
                `).join('') || '<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:14px">No clock-stopped claims.</td></tr>'}
              </tbody>
            </table>
          </div>
        </section>
      </div>`;
    return {
      html: renderHtml(),
      after(root) {
        if (!root || !TP.roleUI) return;
        const bind = () => TP.roleUI.bindPagers(root, (_, np) => { page = np; root.innerHTML = renderHtml(); bind(); });
        bind();
      }
    };
  };

  /* ------------------------------------------------------------
     PAGE 6: PROVIDERS & PANEL
     ------------------------------------------------------------ */
  TP.pages.providers = (p, q) => {
    const state = { tab: (q && q.tab) || 'advocates', rankBy: 'rating' };

    const activeCasesFor = (prv) => {
      if (prv.type === 'Advocate') return TP.claims.filter(c => c.advocate === prv.name && !isClosedLike(c)).length;
      return TP.claims.filter(c => c.status === 'under_investigation' && ((TP.hash(c.id) % 4) === TP.PROVIDERS.filter(x => x.type === 'Investigator').indexOf(prv))).length;
    };

    const openDeactModal = (prv) => {
      TP.openModal(`
        <div class="modal-h">
          <div class="ico-tile" style="--c:#ef4444">${icon('alert', 18)}</div>
          <h3>Request Deactivation / Blacklisting (${esc(prv.code)})</h3>
          <button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 18)}</button>
        </div>
        <div class="modal-b">
          <div class="form">
            <div class="field full"><label>Provider</label><input type="text" readonly value="${esc(prv.name + ' (' + prv.type + ')')}" style="background:var(--surface-2)"></div>
            <div class="field full">
              <label>Request Type <span style="color:#ef4444">*</span></label>
              <select id="prv-req-type">
                <option value="Deactivation Request">Panel Deactivation Request</option>
                <option value="Blacklisting Request">Blacklisting Request (Compliance / Quality)</option>
              </select>
            </div>
            <div class="field full">
              <label>Reason &amp; Supporting Evidence <span style="color:#ef4444">*</span></label>
              <textarea id="prv-req-reason" rows="3" placeholder="Provide SLA failure, quality defect or conflict reason…"></textarea>
            </div>
          </div>
        </div>
        <div class="modal-f">
          <button type="button" class="btn" data-act="close">Cancel</button>
          <button type="button" class="btn primary" id="prv-req-submit">${icon('check', 14)} Submit for Approval</button>
        </div>
      `);
      const btn = document.getElementById('prv-req-submit');
      if (btn) {
        btn.onclick = () => {
          const reqType = document.getElementById('prv-req-type').value;
          const reason = (document.getElementById('prv-req-reason').value || '').trim();
          if (!reason) { TP.toast('Reason is mandatory for deactivation/blacklisting request', 'alert'); return; }
          prv.panelStatus = reqType === 'Blacklisting Request' ? 'Blacklisting Pending Approval' : 'Deactivation Pending Approval';
          TP.PROVIDER_REQUESTS.unshift({
            id: 'REQ-' + (TP.PROVIDER_REQUESTS.length + 101),
            code: prv.code,
            name: prv.name,
            type: prv.type,
            action: reqType,
            reason,
            requestedBy: p.user.name,
            date: TP.fmtDate(TP.today),
            status: 'Pending Approval (Admin / Approver)'
          });
          TP.closeAll();
          TP.toast(`${reqType} submitted for ${prv.name}`, 'check');
          state.tab = 'requests';
          TP.route();
        };
      }
    };

    const renderPage = () => {
      const list = state.tab === 'advocates'
        ? TP.PROVIDERS.filter(x => x.type === 'Advocate')
        : state.tab === 'investigators'
          ? TP.PROVIDERS.filter(x => x.type === 'Investigator')
          : [];
      const sortedList = list.slice().sort((a, b) => {
        if (state.rankBy === 'outcome') return b.outcomeScore - a.outcomeScore;
        if (state.rankBy === 'cost') return a.avgCost - b.avgCost;
        if (state.rankBy === 'tat') return a.avgTat - b.avgTat;
        return b.rating - a.rating;
      });

      return `
        <div class="cc-root">
          <div class="cc-card" style="background:#f8fbff">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
              <div style="font-size:12px;color:#334155">${icon('lock', 14)} <b>Governance Scope:</b> Provider &amp; advocate creation/empanelment is performed by Admin, and claim appointments by Legal Officer. Manager rates performance and submits deactivation/blacklisting requests.</div>
              <div style="display:flex;gap:8px">
                <button type="button" class="btn sm" disabled title="Owned by Admin User" style="opacity:0.6;cursor:not-allowed">${icon('lock', 12)} New Provider Code (Owned by Admin)</button>
                <button type="button" class="btn sm" disabled title="Appointed via Legal Workbench" style="opacity:0.6;cursor:not-allowed">${icon('lock', 12)} Appoint Advocate (Owned by Legal)</button>
              </div>
            </div>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div class="tabs" style="margin:0">
              <button type="button" class="tab ${state.tab === 'advocates' ? 'active' : ''}" data-prv-tab="advocates">Advocates <span class="count">${TP.PROVIDERS.filter(x => x.type === 'Advocate').length}</span></button>
              <button type="button" class="tab ${state.tab === 'investigators' ? 'active' : ''}" data-prv-tab="investigators">Investigators <span class="count">${TP.PROVIDERS.filter(x => x.type === 'Investigator').length}</span></button>
              <button type="button" class="tab ${state.tab === 'requests' ? 'active' : ''}" data-prv-tab="requests">Requests <span class="count">${TP.PROVIDER_REQUESTS.length}</span></button>
            </div>
            ${state.tab !== 'requests' ? `
              <div style="display:flex;align-items:center;gap:6px;font-size:12px">
                <span style="color:var(--muted)">Rank by:</span>
                <select class="select sm" id="prv-rank-sel">
                  <option value="rating" ${state.rankBy === 'rating' ? 'selected' : ''}>Rating</option>
                  <option value="outcome" ${state.rankBy === 'outcome' ? 'selected' : ''}>Outcome Score</option>
                  <option value="cost" ${state.rankBy === 'cost' ? 'selected' : ''}>Lowest Avg Cost</option>
                  <option value="tat" ${state.rankBy === 'tat' ? 'selected' : ''}>Fastest TAT</option>
                </select>
              </div>` : ''}
          </div>

          ${state.tab !== 'requests' ? `
            <section class="rp-table-card">
              <div class="rp-table-scroll">
                <table class="rp-table rp-table--sticky-act">
                  <thead><tr><th class="rp-col-claim">Code</th><th>Name</th><th>Type</th><th>Courts / Jurisdiction</th><th class="rp-col-sla">Panel Status</th><th class="rp-col-num">Active Cases</th><th class="rp-col-num">Outcome Score</th><th class="rp-col-num">Avg Cost</th><th class="rp-col-num">TAT</th><th class="rp-col-sla">Rating (Adjust)</th><th class="rp-col-act">Action</th></tr></thead>
                  <tbody>
                    ${sortedList.map(prv => `
                      <tr>
                        <td class="mono rp-col-claim"><b>${esc(prv.code)}</b></td>
                        <td><b>${esc(prv.name)}</b></td>
                        <td>${esc(prv.type)}</td>
                        <td>${esc(prv.jurisdiction)}</td>
                        <td class="rp-col-sla"><span class="cc-pill ${prv.panelStatus === 'Active' ? 'cc-pill-green' : 'cc-pill-red'}">${esc(prv.panelStatus)}</span></td>
                        <td class="mono rp-col-num">${num(activeCasesFor(prv))}</td>
                        <td class="mono rp-col-num">${prv.outcomeScore}%</td>
                        <td class="mono rp-col-num">₹${prv.avgCost.toFixed(2)}L</td>
                        <td class="mono rp-col-num">${prv.avgTat}d</td>
                        <td class="rp-col-sla">
                          <select class="select sm" data-prv-rate="${esc(prv.code)}" aria-label="Adjust rating for ${esc(prv.name)}">
                            ${[5.0, 4.9, 4.8, 4.7, 4.6, 4.5, 4.4, 4.3, 4.2, 4.0, 3.5, 3.0].map(val => `<option value="${val}" ${Number(prv.rating) === val ? 'selected' : ''}>★ ${val.toFixed(1)}</option>`).join('')}
                          </select>
                        </td>
                        <td class="rp-col-act"><div class="rp-act-group">
                          <button type="button" class="btn sm" data-prv-deact="${esc(prv.code)}" style="color:#dc2626">Request Deactivation</button>
                        </div></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </section>
            <section class="cc-card">
              <div class="cc-card-head"><h3 class="cc-card-title">${icon('refresh', 14)} Advocate Change / Substitution History</h3></div>
              <div class="cc-table-wrap">
                <table class="cc-table">
                  <thead><tr><th>Claim</th><th>Previous Advocate</th><th>New Advocate</th><th>Date</th><th>Reason</th></tr></thead>
                  <tbody>
                    ${TP.ADVOCATE_HISTORY.map(h => `
                      <tr>
                        <td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${esc(h.claimId.replace('/', '-'))}">${esc(h.claimId)}</a></td>
                        <td>${esc(h.prevAdvocate)}</td>
                        <td><b>${esc(h.newAdvocate)}</b></td>
                        <td class="mono">${TP.fmtDate(h.date)}</td>
                        <td>${esc(h.reason)}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </section>
          ` : `
            <section class="cc-card">
              <div class="cc-table-wrap">
                <table class="cc-table">
                  <thead><tr><th>Request ID</th><th>Provider</th><th>Action Requested</th><th>Reason</th><th>Requested By</th><th>Date</th><th>Approval Status</th></tr></thead>
                  <tbody>
                    ${TP.PROVIDER_REQUESTS.map(r => `
                      <tr>
                        <td class="mono"><b>${esc(r.id)}</b></td>
                        <td>${esc(r.name)} (${esc(r.code)})</td>
                        <td><span class="cc-pill cc-pill-red">${esc(r.action)}</span></td>
                        <td>${esc(r.reason)}</td>
                        <td>${esc(r.requestedBy)}</td>
                        <td class="mono">${esc(r.date)}</td>
                        <td><span class="cc-pill cc-pill-amber">${esc(r.status)}</span></td>
                      </tr>
                    `).join('') || '<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:16px">No deactivation or blacklisting requests submitted yet.</td></tr>'}
                  </tbody>
                </table>
              </div>
            </section>`}
        </div>`;
    };

    return {
      html: renderPage(),
      after(root) {
        if (!root) return;
        const bind = () => {
          root.querySelectorAll('[data-prv-tab]').forEach(b => {
            b.onclick = () => { state.tab = b.dataset.prvTab; root.innerHTML = renderPage(); bind(); };
          });
          const rankSel = root.querySelector('#prv-rank-sel');
          if (rankSel) rankSel.onchange = () => { state.rankBy = rankSel.value; root.innerHTML = renderPage(); bind(); };
          root.querySelectorAll('[data-prv-rate]').forEach(sel => {
            sel.onchange = () => {
              const prv = TP.PROVIDERS.find(x => x.code === sel.dataset.prvRate);
              if (prv) { prv.rating = parseFloat(sel.value); TP.toast(`Updated rating for ${prv.name} to ★ ${prv.rating.toFixed(1)}`, 'check'); }
            };
          });
          root.querySelectorAll('[data-prv-deact]').forEach(btn => {
            btn.onclick = () => {
              const prv = TP.PROVIDERS.find(x => x.code === btn.dataset.prvDeact);
              if (prv) openDeactModal(prv);
            };
          });
        };
        bind();
      }
    };
  };
})();

