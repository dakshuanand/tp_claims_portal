/* ============================================================
   Persona dashboard (Claims Handler Workbench)
   ============================================================ */
(function () {
  'use strict';
  const TP = (window.TP = window.TP || {});
  const { icon, esc, num } = TP;

  /* ---- KPI calculation ---- */
  TP.kpi = (d, p, scope) => {
    const i = d.calc.indexOf(':'); const kind = i < 0 ? d.calc : d.calc.slice(0, i), arg = i < 0 ? '' : d.calc.slice(i + 1);
    let v = 0, href = 'queue', pct = false;
    const sla = (c) => TP.sla(c, p.slug).state;
    switch (kind) {
      case 'total': v = num(scope.length); break;
      case 'pending': v = num(scope.filter(c => c.pending).length); href = 'queue?pending=1'; break;
      case 'today': v = num(scope.filter(c => sla(c) === 'today').length); href = 'queue?sla=today'; break;
      case 'overdue': v = num(scope.filter(c => sla(c) === 'breached').length); href = 'queue?sla=breached'; break;
      case 'inv': v = num(scope.filter(c => c.inv).length); href = 'queue?inv=1'; break;
      case 'critical': v = num(scope.filter(c => c.priority === 'Critical').length); href = 'queue?priority=Critical'; break;
      case 'status': { const s = arg.split(','); v = num(scope.filter(c => s.includes(c.status)).length); href = 'queue?status=' + arg; break; }
      case 'stage': v = num(scope.filter(c => c.stage === arg).length); href = 'queue?stage=' + arg; break;
      case 'reserve': v = TP.fmtLakh(scope.reduce((a, c) => a + c.reserve, 0)); break;
      case 'hearingsWeek': v = num(scope.filter(c => c.hearing && (c.hearing - TP.today) / 864e5 >= 0 && (c.hearing - TP.today) / 864e5 <= 7).length); href = 'queue?hearing=week'; break;
      case 'hearingText': { const h = scope.filter(c => c.hearing && c.hearing >= TP.today).sort((a, b) => a.hearing - b.hearing)[0]; v = h ? TP.fmtDate(h.hearing).slice(0, 6) : '—'; break; }
      case 'pct': v = arg + '%'; pct = true; href = null; break;
      case 'num': v = arg; href = null; break;
      case 'text': v = arg; href = null; break;
    }
    return { v, href, pct };
  };

  const TAT = {
    'Intake': [['Intimation capture', 1.1, 1], ['Policy search & validation', 1.4, 2], ['Registration', 1.2, 2]],
    'Claims Handling': [['Intake & Registration', 1.4, 2], ['Validation', 2.1, 3], ['Investigation', 4.8, 5], ['Assessment', 6.2, 7], ['Settlement', 9.6, 8]],
    'Assessment': [['Referral to appointment', 1.2, 2], ['Field verification', 3.9, 5], ['Report submission', 4.8, 5], ['Quality review', 1.9, 2]],
    'Legal': [['Summons to advocate appointment', 1.8, 3], ['Written statement filing', 12.4, 30], ['Hearing compliance', 2.2, 3], ['Award compliance', 24.5, 30]],
    'Finance & Recovery': [['Approval to payment', 1.9, 2], ['Penny-drop validation', .4, 1], ['Bank confirmation', 1.1, 1], ['Failure re-issue', 2.4, 2]],
    'Governance': [['Sample selection', .6, 1], ['Audit completion', 1.8, 2], ['Defect closure', 2.7, 3]],
    'Platform': [['Rule execution', .1, .5], ['Integration response', .3, .5], ['Exception resolution', 1.2, 1]]
  };

  TP.widgets = {
    deadlines: (p, scope) => {
      const dls = TP.deadlinesOf ? TP.deadlinesOf() : [];
      return {
        title: 'Statutory & Court Deadlines',
        sub: 'MV Act, DAR statutory timeline & court compliance',
        link: ['Open work queue', 'queue'],
        body: dls.map(d => `<a class="li" href="#/p/${p.slug}/claim/${d.claim.replace('/', '-')}"><div class="ico-tile" style="--c:${TP.SLA_COLOR[d.chip]}">${icon('scale', 18)}</div><div class="grow"><b>${d.claim}</b> · ${d.type}<small>Due: ${d.due}</small></div>${TP.chip(d.label, TP.SLA_COLOR[d.chip])}</a>`).join('')
      };
    },
    priority: (p, scope) => {
      const rows = scope.filter(c => c.dueIn !== null).sort((a, b) => ['Critical', 'High', 'Medium', 'Low'].indexOf(a.priority) - ['Critical', 'High', 'Medium', 'Low'].indexOf(b.priority) || TP.sla(a, p.slug).d - TP.sla(b, p.slug).d).slice(0, 6);
      return { title: 'Priority Claims', sub: 'Highest severity & nearest SLA first', link: ['Open work queue', 'queue'], body: rows.map(c => `<a class="li" href="#/p/${p.slug}/claim/${c.slug}"><div class="ico-tile" style="--c:${TP.PRIORITY[c.priority]}">${icon(c.loss === 'Death' ? 'flag' : c.loss === 'TP Property Damage' ? 'car' : 'activity', 18)}</div><div class="grow"><b>${c.id}</b> · ${esc(c.claimant)}<small>${esc(c.loss)} · ${esc(c.city)} · ${TP.fmtLakh(c.reserve)}</small></div>${TP.statusChip(c.status)}${TP.slaChip(c, p.slug)}</a>`).join('') };
    },
    hearings: (p, scope) => {
      const rows = scope.filter(c => c.hearing).sort((a, b) => Math.abs(a.hearing - TP.today) - Math.abs(b.hearing - TP.today)).filter(c => c.hearing >= TP.addDays(TP.today, -1)).sort((a, b) => a.hearing - b.hearing).slice(0, 6);
      return { title: 'Upcoming Hearings', sub: 'Synced from eCourts via Legistify', link: ['Open legal workbench', 'queue?stage=Legal'], body: rows.map(c => { const d = Math.round((c.hearing - TP.today) / 864e5); return `<a class="li" href="#/p/${p.slug}/claim/${c.slug}"><div class="ico-tile" style="--c:#6366f1">${icon('calendar', 18)}</div><div class="grow"><b>${c.id}</b> · ${esc(c.claimant)}<small>${esc(c.court)} · ${TP.STATUS[c.status].label}</small></div><div class="r"><b style="color:var(--text)">${TP.fmtDate(c.hearing).slice(0, 6)}</b><br>${d <= 0 ? 'Today' : 'in ' + d + 'd'}</div></a>`; }).join('') };
    },
    payments: (p, scope) => {
      const rows = scope.slice().sort((a, b) => b.reserve - a.reserve).slice(0, 6); const modes = ['NEFT', 'RTGS', 'IMPS'];
      return { title: p.slug === 'recovery' ? 'Recovery Follow-ups' : 'Payment Pipeline', sub: p.slug === 'recovery' ? 'Owner / third-party recoveries by value' : 'Bank host-to-host with penny-drop validation', link: ['Open work queue', 'queue'], body: rows.map(c => `<a class="li" href="#/p/${p.slug}/claim/${c.slug}"><div class="ico-tile" style="--c:#10b981">${icon('banknote', 18)}</div><div class="grow"><b>${c.id}</b> · ${esc(c.claimant)}<small>${modes[TP.hash(c.id) % 3]} · penny-drop ${TP.hash(c.id) % 9 ? 'verified' : 'pending'}</small></div><b class="mono">${TP.fmtLakh(c.reserve)}</b>${TP.statusChip(c.status)}</a>`).join('') };
    },
    approvals: (p, scope) => {
      const rows = scope.filter(c => c.status === 'pending_approval' || c.status === 'offer_made').sort((a, b) => b.reserve - a.reserve).slice(0, 6);
      const lvl = (r) => r > 40 ? 'L4 · Head' : r > 20 ? 'L3 · AVP' : r > 8 ? 'L2 · Manager' : 'L1 · Senior';
      return { title: 'Approvals by Authority', sub: 'Delegation of Authority matrix', link: ['Open work queue', 'queue'], body: rows.map(c => `<a class="li" href="#/p/${p.slug}/claim/${c.slug}"><div class="ico-tile" style="--c:#f59e0b">${icon('shieldCheck', 18)}</div><div class="grow"><b>${c.id}</b> · ${esc(c.claimant)}<small>${esc(c.loss)} · reserve ${TP.fmtLakh(c.reserve)}</small></div>${TP.chip(lvl(c.reserve), '#6366f1')}${TP.slaChip(c, p.slug)}</a>`).join('') };
    },
    inspections: (p, scope) => {
      const rows = scope.slice(0, 6);
      return { title: 'Inspection Schedule', sub: 'TP property damage surveys', link: ['Open work queue', 'queue'], body: rows.map(c => `<a class="li" href="#/p/${p.slug}/claim/${c.slug}"><div class="ico-tile" style="--c:#ec4899">${icon('car', 18)}</div><div class="grow"><b>${c.id}</b> · ${esc(c.vehicle)}<small>${esc(c.city)} · owner ${esc(c.claimant)}</small></div><div class="r"><b style="color:var(--text)">${TP.fmtDate(TP.addDays(TP.today, TP.hash(c.id) % 5)).slice(0, 6)}</b><br>10:30 AM</div></a>`).join('') };
    },
    integrations: () => {
      const L = [['Policy Admin System (PAS)', 'Policy, cover, endorsement', 'ok', 182], ['Vahan / Sarathi', 'RC & DL verification', 'ok', 340], ['eCourts via Legistify', 'Hearing & case status sync', 'ok', 410], ['e-DAR portal', 'Accident reports (manual + feed)', 'warn', 1240], ['Bank host-to-host', 'Payment & penny-drop', 'ok', 220], ['CRM · WhatsApp · Chatbot', 'Intimation & status', 'ok', 95], ['Broker platform', 'Intimations & status share', 'ok', 160], ['Investigation system', 'Referral, reports, feedback', 'ok', 275]];
      return { title: 'Integration Health', sub: 'Live status of connected systems', link: null, body: L.map(r => `<div class="li"><div class="ico-tile" style="--c:${r[2] === 'ok' ? '#10b981' : '#f59e0b'}">${icon('link', 18)}</div><div class="grow"><b>${r[0]}</b><small>${r[1]}</small></div><span class="mono" style="color:var(--muted);font-size:12.5px">${r[3]} ms</span>${TP.chip(r[2] === 'ok' ? 'Healthy' : 'Degraded', r[2] === 'ok' ? '#10b981' : '#f59e0b')}</div>`).join('') };
    },
    masters: () => {
      const L = [['Status & reason-code masters', 'NBNR, denial, closure, withdrawal, reopen, recovery, appeal', 42], ['Reserve matrix', 'By claim type & petition section', 18], ['SLA / TAT rules', 'Statutory & internal clocks', 26], ['Advocate empanelment', 'Enrolment no., courts, fee schedule', 184], ['Delegation of Authority', 'Approval limits by level', 12], ['Document checklists', 'By claim type & stage', 38]];
      return { title: 'Master Data & Configuration', sub: 'Click a master to maintain it', link: null, body: L.map(r => `<a class="li" href="javascript:void(0)" onclick="TP.toast('${r[0]} – opens configuration screen','settings')"><div class="ico-tile" style="--c:#64748b">${icon('database', 18)}</div><div class="grow"><b>${r[0]}</b><small>${r[1]}</small></div>${TP.chip(r[2] + ' records', '#2563eb')}${icon('chevronRight', 16)}</a>`).join('') };
    },
    reports: (p) => {
      const L = (window.TP_CAPS || []).filter(r => r[1] === 'MIS & Reporting').slice(0, 6);
      return { title: 'Scheduled MIS Reports', sub: 'From the MIS & Reporting catalogue', link: ['All reports', 'reports'], body: L.map(r => `<div class="li"><div class="ico-tile" style="--c:#06b6d4">${icon('chart', 18)}</div><div class="grow"><b>${esc(r[2])}</b><small>${esc(r[3])}</small></div><button class="btn sm" onclick="TP.toast('Report queued for export','download')">${icon('download', 14)} Run</button></div>`).join('') };
    }
  };

  /* ---- Dedicated Claims Handler Dashboard Workbench ---- */
  function renderClaimsHandlerWorkbench(p) {
    const myClaims = TP.claims.filter(c => TP.ownerOf(c, p) === p.user.name);
    const totalMy = Math.max(1, myClaims.length);

    // 1. KPI metrics based strictly on Claims Handler claims
    const openCount = myClaims.filter(c => c.status !== 'closed').length;
    const pendingCount = myClaims.filter(c => c.pending).length;
    const dueTodayCount = myClaims.filter(c => TP.sla(c, p.slug).state === 'today').length;
    const overdueCount = myClaims.filter(c => TP.sla(c, p.slug).state === 'breached').length;
    const nbnrCount = myClaims.filter(c => c.status === 'nbnr' || c.isNbnr).length;
    const invCount = myClaims.filter(c => c.inv || c.status === 'under_investigation').length;

    const kpiCardsHtml = `
      <div class="grid kpis">
        <a class="kpi" href="#/p/${p.slug}/queue" title="View all assigned open claims">
          <div class="k-top">
            <div class="ico-tile" style="--c:#2563eb">${icon('briefcase', 12)}</div>
            <span>My Open Claims</span>
          </div>
          <div class="k-val">${num(openCount)}</div>
          <span class="k-tr"><b class="up">${icon('activity', 10)} Active</b> in queue</span>
        </a>
        <a class="kpi" href="#/p/${p.slug}/queue?pending=1" title="View claims with pending actions">
          <div class="k-top">
            <div class="ico-tile" style="--c:#f59e0b">${icon('clock', 12)}</div>
            <span>Pending Actions</span>
          </div>
          <div class="k-val">${num(pendingCount)}</div>
          <span class="k-tr"><b class="up">${icon('arrowUp', 10)} Awaiting</b> handler action</span>
        </a>
        <a class="kpi" href="#/p/${p.slug}/queue?sla=today" title="View claims due today">
          <div class="k-top">
            <div class="ico-tile" style="--c:#8b5cf6">${icon('calendar', 12)}</div>
            <span>Due Today</span>
          </div>
          <div class="k-val">${num(dueTodayCount)}</div>
          <span class="k-tr"><b class="up" style="color:#8b5cf6">${icon('clock', 10)} Immediate</b> priority</span>
        </a>
        <a class="kpi" href="#/p/${p.slug}/queue?sla=breached" title="View overdue claims and tasks">
          <div class="k-top">
            <div class="ico-tile" style="--c:#ef4444">${icon('alert', 12)}</div>
            <span>Overdue Tasks</span>
          </div>
          <div class="k-val">${num(overdueCount)}</div>
          <span class="k-tr"><b class="down">${icon('alert', 10)} SLA</b> breached</span>
        </a>
        <a class="kpi" href="#/p/${p.slug}/queue?status=nbnr" title="View NBNR claims awaiting resolution">
          <div class="k-top">
            <div class="ico-tile" style="--c:#0284c7">${icon('search', 12)}</div>
            <span>NBNR Pending</span>
          </div>
          <div class="k-val">${num(nbnrCount)}</div>
          <span class="k-tr"><b class="up" style="color:#0284c7">${icon('link', 10)} Policy</b> link pending</span>
        </a>
        <a class="kpi" href="#/p/${p.slug}/queue?inv=1" title="View active investigations">
          <div class="k-top">
            <div class="ico-tile" style="--c:#10b981">${icon('searchCheck', 12)}</div>
            <span>Active Investigations</span>
          </div>
          <div class="k-val">${num(invCount)}</div>
          <span class="k-tr"><b class="up">${icon('activity', 10)} Field / IO</b> verification</span>
        </a>
      </div>
    `;

    // 2. Chart 1 – My Claims by Stage
    const stageItems = [
      { label: 'Intimation', short: 'Intimation', value: myClaims.filter(c => ['intimated', 'nbnr'].includes(c.status)).length, color: '#2563eb' },
      { label: 'Validation', short: 'Validation', value: myClaims.filter(c => ['policy_validation', 'registered'].includes(c.status)).length, color: '#06b6d4' },
      { label: 'Investigation', short: 'Investig.', value: myClaims.filter(c => ['under_investigation'].includes(c.status)).length, color: '#14b8a6' },
      { label: 'Assessment', short: 'Assessment', value: myClaims.filter(c => ['liability_assessment', 'quantum_assessment'].includes(c.status)).length, color: '#8b5cf6' },
      { label: 'Legal', short: 'Legal', value: myClaims.filter(c => ['petition_received', 'ws_due', 'under_trial', 'lok_adalat', 'award_passed', 'award_compliance', 'appeal'].includes(c.status)).length, color: '#6366f1' },
      { label: 'Settlement', short: 'Settlement', value: myClaims.filter(c => ['pending_approval', 'offer_made', 'payment_initiated', 'payment_failed'].includes(c.status)).length, color: '#f59e0b' },
      { label: 'Closure', short: 'Closure', value: myClaims.filter(c => ['paid', 'repudiated', 'recovery_pending', 'reopened', 'closed'].includes(c.status)).length, color: '#10b981' }
    ];

    // 3. Chart 2 – My Claim Types (Donut)
    let deathCount = 0, injuryCount = 0, disabilityCount = 0, tppdCount = 0;
    myClaims.forEach(c => {
      const l = (c.loss || '').toLowerCase();
      const t = (c.type || '').toLowerCase();
      if (l.includes('death') || t.includes('fatal')) deathCount++;
      else if (l.includes('disability') || l.includes('permanent') || l.includes('grievous')) disabilityCount++;
      else if (l.includes('property') || t.includes('property')) tppdCount++;
      else injuryCount++;
    });
    const typeItems = [
      { label: 'Death', value: deathCount, color: '#ef4444' },
      { label: 'Bodily Injury', value: injuryCount, color: '#3b82f6' },
      { label: 'Permanent Disability', value: disabilityCount, color: '#8b5cf6' },
      { label: 'TP Property Damage (TPPD)', value: tppdCount, color: '#10b981' }
    ].filter(it => it.value > 0);

    // 4. SLA & TAT metrics
    const onTrackCount = myClaims.filter(c => TP.sla(c, p.slug).state === 'ok').length;
    const atRiskCount = myClaims.filter(c => ['risk', 'today'].includes(TP.sla(c, p.slug).state)).length;
    const breachedCount = myClaims.filter(c => TP.sla(c, p.slug).state === 'breached').length;
    const complRate = ((onTrackCount / totalMy) * 100).toFixed(1);
    const onTrackPct = Math.round((onTrackCount / totalMy) * 100);
    const atRiskPct = Math.round((atRiskCount / totalMy) * 100);
    const breachedPct = Math.max(0, 100 - onTrackPct - atRiskPct);

    // Ageing indicators
    const ageUnder30 = myClaims.filter(c => c.ageDays <= 30).length;
    const age30To90 = myClaims.filter(c => c.ageDays > 30 && c.ageDays <= 90).length;
    const ageOver90 = myClaims.filter(c => c.ageDays > 90).length;

    // Configured TAT targets
    const handlerTats = [
      ['Intimation & Registration', 1.4, 2],
      ['Validation', 2.1, 3],
      ['Investigation', 4.8, 5],
      ['Assessment', 6.2, 7],
      ['Settlement', 8.4, 10]
    ];
    const tatBarsHtml = handlerTats.map(([l, act, tg]) => {
      const ratio = act / tg;
      const col = ratio <= 0.85 ? '#10b981' : ratio <= 1 ? '#f59e0b' : '#ef4444';
      return `<div class="tat-row" style="margin-bottom:4px">
        <div class="t"><span style="font-size:11px">${l} TAT</span><b>${act}d <em style="color:var(--muted)">/ ${tg}d target</em></b></div>
        <div class="bar" style="height:5px"><i style="width:${Math.min(100, ratio * 100)}%;--c:${col}"></i></div>
      </div>`;
    }).join('');

    // 5. SLA & TAT Alerts
    const alertCandidates = [];
    const claimA = myClaims.find(c => c.id === 'IN2025/00965') || TP.claims.find(c => c.id === 'IN2025/00965');
    if (claimA) {
      alertCandidates.push({
        id: claimA.id, slug: claimA.slug, claimant: claimA.claimant,
        priority: 'Critical', prioTone: '#ef4444',
        desc: 'MACT written statement reply due in High Court bench (Statutory 30d window)',
        dueDate: TP.fmtDate(TP.addDays(TP.today, 1)), isUrgent: true, badge: 'Due in 24h'
      });
    }
    const claimB = myClaims.find(c => c.id === 'IN2025/00958') || TP.claims.find(c => c.id === 'IN2025/00958');
    if (claimB) {
      alertCandidates.push({
        id: claimB.id, slug: claimB.slug, claimant: claimB.claimant,
        priority: 'High', prioTone: '#f97316',
        desc: 'DAR FIR details pending verification from Anna Salai PS (Investigation SLA)',
        dueDate: TP.fmtDate(TP.addDays(TP.today, 2)), isUrgent: true, badge: 'Due in 2d'
      });
    }
    myClaims.filter(c => c.dueIn < 0 && c !== claimA && c !== claimB).slice(0, 2).forEach(c => {
      alertCandidates.push({
        id: c.id, slug: c.slug, claimant: c.claimant,
        priority: c.priority, prioTone: TP.PRIORITY[c.priority] || '#ef4444',
        desc: `SLA Breached: Operational action overdue by ${Math.abs(c.dueIn)} days (${c.stage})`,
        dueDate: TP.fmtDate(TP.addDays(TP.today, c.dueIn)), isUrgent: true, badge: 'Overdue'
      });
    });
    myClaims.filter(c => c.dueIn === 0 && c !== claimA && c !== claimB).slice(0, 1).forEach(c => {
      alertCandidates.push({
        id: c.id, slug: c.slug, claimant: c.claimant,
        priority: c.priority, prioTone: TP.PRIORITY[c.priority] || '#f59e0b',
        desc: `Action deadline expiring today for ${c.stage} review (${esc(c.loss)})`,
        dueDate: TP.fmtDate(TP.today), isUrgent: true, badge: 'Due Today'
      });
    });
    myClaims.filter(c => c.inv && !alertCandidates.some(a => a.id === c.id)).slice(0, 1).forEach(c => {
      alertCandidates.push({
        id: c.id, slug: c.slug, claimant: c.claimant,
        priority: c.priority, prioTone: TP.PRIORITY[c.priority] || '#14b8a6',
        desc: `Active investigation follow-up required with panel investigator / IO (${c.city})`,
        dueDate: TP.fmtDate(TP.addDays(TP.today, 3)), isUrgent: false, badge: '3 days left'
      });
    });

    const handlerAlertsHtml = alertCandidates.map(a => `
      <a class="alert" href="#/p/${p.slug}/claim/${a.slug}" style="display:block;padding:6px 9px;border-radius:7px;border:1px solid var(--border);margin-bottom:5px;background:var(--surface)">
        <div class="a-t" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:2px">
          <div><b style="color:var(--primary);font-size:11.5px">${a.id}</b> <span style="font-size:11px;color:var(--text)">· ${esc(a.claimant)}</span></div>
          ${TP.prioChip(a.priority)}
        </div>
        <p style="margin:2px 0 4px;font-size:10.5px;color:var(--text-2);line-height:1.35">${esc(a.desc)}</p>
        <div style="display:flex;align-items:center;justify-content:space-between;font-size:10.5px">
          <span class="mono" style="color:var(--muted);display:flex;align-items:center;gap:4px">
            ${icon('calendar', 11)} Due: <b style="color:${a.isUrgent ? '#ef4444' : 'var(--text)'}">${a.dueDate}</b>
          </span>
          <span class="pill ${a.isUrgent ? 'red' : 'amber'}" style="font-size:9.5px;padding:1px 5px">${a.badge}</span>
        </div>
      </a>
    `).join('') || '<div class="empty">No urgent alerts for your claims</div>';

    // 6. Needs Attention (5 items)
    const docPendingCount = myClaims.filter(c => c.status === 'policy_validation' || (c.stage === 'Validation' && c.pending)).length;
    const onHoldCount = myClaims.filter(c => c.onHold).length;

    const attentionItems = [
      { title: 'NBNR Claims Awaiting Resolution', desc: 'Unconfirmed policies requiring PAS lookup or withdrawal', count: nbnrCount, href: 'queue?status=nbnr', color: '#0284c7', icon: 'search' },
      { title: 'Documents Pending Verification', desc: 'Driving licence, RC, and statutory policy endorsements', count: docPendingCount, href: 'queue?stage=Validation', color: '#06b6d4', icon: 'file' },
      { title: 'Claims On Hold Awaiting Review', desc: 'Review dates due for rejoinders & medico-legal clarification', count: onHoldCount, href: 'queue?view=hold', color: '#f59e0b', icon: 'pause' },
      { title: 'Claims Requiring Follow-up', desc: 'Pending operational steps assigned to handler queue', count: pendingCount, href: 'queue?pending=1', color: '#8b5cf6', icon: 'clock' },
      { title: 'Claims with SLA / TAT Breaches', desc: 'Overdue statutory or internal turnaround target dates', count: breachedCount, href: 'queue?sla=breached', color: '#ef4444', icon: 'alert' }
    ];

    const needsAttentionHtml = attentionItems.map(item => `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:4px 6px;background:var(--surface);border:1px solid var(--border);border-radius:6px">
        <div style="display:flex;align-items:center;gap:6px;min-width:0">
          <div class="ico-tile" style="--c:${item.color}">${icon(item.icon, 12)}</div>
          <div style="min-width:0">
            <b style="font-size:10.5px;color:var(--text);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${item.title}</b>
            <span style="font-size:9.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block">${item.desc}</span>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:5px;flex-shrink:0">
          <span class="chip" style="font-size:10px;font-weight:700;--c:${item.color};padding:1px 5px">${item.count}</span>
          <a href="#/p/${p.slug}/${item.href}" class="btn sm" style="font-size:9.5px;height:20px;padding:1px 5px;display:inline-flex;align-items:center;gap:2px">
            Resolve ${icon('arrowRight', 9)}
          </a>
        </div>
      </div>
    `).join('');

    // 7. My Tasks & Reminders
    const tasksList = (TP.tasks || []).map(t => {
      const isUrgent = t.dueDate && (t.dueDate.includes('Today') || t.dueDate.includes('19 Nov'));
      return {
        id: t.id,
        claimId: t.claimId,
        claimSlug: t.claimId.replace('/', '-'),
        title: t.type,
        sub: t.note,
        due: t.dueDate,
        statusLabel: t.status,
        color: '#2563eb',
        icon: t.type === 'Court Hearing' ? 'scale' : t.type === 'DL Verification' ? 'file' : 'clock',
        isUrgent
      };
    });

    const hearingClaims = myClaims.filter(c => c.hearing).slice(0, 2);
    hearingClaims.forEach(c => {
      tasksList.unshift({
        id: 'HRG-' + c.n,
        claimId: c.id,
        claimSlug: c.slug,
        title: 'Tribunal Hearing',
        sub: `Attend ${c.court} · ${esc(c.claimant)}`,
        due: TP.fmtDate(c.hearing),
        statusLabel: 'Court Date',
        color: '#6366f1',
        icon: 'scale',
        isUrgent: true
      });
    });

    const tasksPendingCount = tasksList.filter(t => t.statusLabel !== 'Completed').length;
    const tasksDueTodayCount = tasksList.filter(t => t.due && (t.due.includes('Today') || t.due.includes('19 Nov'))).length;
    const tasksOverdueCount = tasksList.filter(t => t.due && t.due.includes('Overdue')).length;

    const tasksListHtml = tasksList.slice(0, 6).map(t => `
      <a class="li" href="#/p/${p.slug}/claim/${t.claimSlug}" style="padding:3px 4px">
        <div class="ico-tile" style="--c:${t.color}">${icon(t.icon, 12)}</div>
        <div class="grow" style="min-width:0">
          <div style="font-size:10.5px;font-weight:600;color:var(--text)">${t.title} · <span class="mono" style="color:var(--primary)">${t.claimId}</span></div>
          <small style="color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;font-size:9.5px">${esc(t.sub)}</small>
        </div>
        <div class="r" style="text-align:right;flex-shrink:0">
          <b class="mono" style="font-size:10px;color:${t.isUrgent ? '#ef4444' : 'var(--text)'}">${t.due}</b>
          <br><span class="chip" style="font-size:9px;padding:0 4px;--c:${t.color}">${t.statusLabel}</span>
        </div>
      </a>
    `).join('') || '<div class="empty">No scheduled tasks or reminders</div>';

    // 8. Statutory & Court Deadlines
    const dls = TP.deadlinesOf ? TP.deadlinesOf() : [];
    const deadlinesListHtml = dls.map(d => `
      <a class="li" href="#/p/${p.slug}/claim/${d.claim.replace('/', '-')}" style="padding:3px 4px">
        <div class="ico-tile" style="--c:${TP.SLA_COLOR[d.chip]}">${icon('scale', 12)}</div>
        <div class="grow">
          <div style="display:flex;align-items:center;gap:5px">
            <b class="mono" style="color:var(--primary);font-size:10.5px">${d.claim}</b>
            <span style="font-weight:600;font-size:10.5px;color:var(--text)">${d.type}</span>
          </div>
          <small style="color:var(--muted);font-size:9px">MV Act statutory timeline · Strict liability cutoff</small>
        </div>
        <div class="r" style="text-align:right">
          <span class="mono" style="font-size:10px;font-weight:600;color:var(--text)">${d.due}</span>
          <div style="margin-top:1px">${TP.chip(d.label, TP.SLA_COLOR[d.chip])}</div>
        </div>
      </a>
    `).join('');

    const html = `
      <!-- Row 1: Six Compact KPI Cards -->
      ${kpiCardsHtml}

      <!-- Row 2: Three Analytics Cards (Stage, Loss Type, SLA & TAT) -->
      <div class="grid g3" style="margin-bottom:7px">
        <section class="card">
          <div class="card-h">
            <div class="grow">
              <h3>${icon('chart', 13)} My Claims by Stage</h3>
              <p>Assigned claims across seven lifecycle stages</p>
            </div>
            <span class="chip" style="--c:#2563eb;font-size:10px">${myClaims.length} Claims</span>
          </div>
          <div class="chart-area" id="stage-chart">${TP.charts.bar(stageItems)}</div>
        </section>

        <section class="card">
          <div class="card-h">
            <div class="grow">
              <h3>${icon('activity', 13)} My Claim Types</h3>
              <p>Breakdown by loss severity</p>
            </div>
          </div>
          <div class="dist">
            <div class="chart-area">${TP.charts.donutSvg(typeItems, num(myClaims.length), 'Assigned Claims')}</div>
            <div class="legend">${TP.charts.legendRows(typeItems, true)}</div>
          </div>
        </section>

        <section class="card">
          <div class="card-h">
            <div class="grow">
              <h3>${icon('clock', 13)} My SLA & TAT Status</h3>
              <p>Turnaround performance & SLA compliance</p>
            </div>
            <span class="pill green" style="font-size:9.5px;padding:1px 5px">${complRate}% On Track</span>
          </div>
          <div class="sla-bar" style="margin:4px 0 5px">
            <span style="width:${onTrackPct}%;background:#10b981"></span>
            <span style="width:${atRiskPct}%;background:#f59e0b"></span>
            <span style="width:${breachedPct}%;background:#ef4444"></span>
          </div>
          <div class="sla-legend" style="margin-bottom:6px;font-size:10px">
            <span><i style="--c:#10b981"></i><b>${onTrackCount}</b>On Track</span>
            <span><i style="--c:#f59e0b"></i><b>${atRiskCount}</b>At Risk</span>
            <span><i style="--c:#ef4444"></i><b>${breachedCount}</b>Breached</span>
          </div>
          <div style="font-weight:600;font-size:10.5px;color:var(--text);margin-bottom:3px">Stage-wise TAT Performance</div>
          ${tatBarsHtml}
        </section>
      </div>

      <!-- Row 3: Three Action Panels (Alerts, Needs Attention, Tasks & Deadlines) -->
      <div class="grid g3" style="margin-bottom:7px">
        <section class="card">
          <div class="card-h">
            <div class="grow">
              <h3>${icon('alert', 13)} SLA & TAT Alerts</h3>
              <p>Action required on handler-assigned critical claims</p>
            </div>
            <span class="pill red" style="font-size:9.5px;padding:1px 5px">${alertCandidates.length} Urgent</span>
          </div>
          <div class="alerts" style="max-height:190px">
            ${handlerAlertsHtml}
          </div>
        </section>

        <section class="card">
          <div class="card-h">
            <div class="grow">
              <h3>${icon('flag', 13)} Needs Attention</h3>
              <p>Actionable buckets requiring prompt resolution</p>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:4px">
            ${needsAttentionHtml}
          </div>
        </section>

        <section class="card">
          <div class="card-h">
            <div class="grow">
              <h3>${icon('checkCircle', 13)} Tasks & Deadlines</h3>
              <p>Operational diary & statutory court dates</p>
            </div>
            <div class="seg" id="wb-task-toggle" style="margin-left:auto">
              <button class="on" data-target="tasks">Tasks (${tasksList.length})</button>
              <button data-target="deadlines">Deadlines (${dls.length})</button>
            </div>
          </div>
          <div class="mini-stat" style="grid-template-columns:repeat(4,1fr);gap:4px;margin-bottom:5px">
            <div style="padding:2px 4px;text-align:center"><b>${tasksPendingCount}</b><span style="font-size:9px">Pending</span></div>
            <div style="padding:2px 4px;text-align:center"><b style="color:#8b5cf6">${tasksDueTodayCount}</b><span style="font-size:9px">Due Today</span></div>
            <div style="padding:2px 4px;text-align:center"><b style="color:#ef4444">${tasksOverdueCount}</b><span style="font-size:9px">Overdue</span></div>
            <div style="padding:2px 4px;text-align:center"><b style="color:#0284c7">${dls.length}</b><span style="font-size:9px">Court Dls</span></div>
          </div>
          <div id="wb-tasks-list" class="list" style="max-height:165px;overflow:auto">
            ${tasksListHtml}
          </div>
          <div id="wb-deadlines-list" class="list" style="display:none;max-height:165px;overflow:auto">
            ${deadlinesListHtml}
          </div>
        </section>
      </div>
    `;

    const after = (root) => {
      const toggle = root.querySelector('#wb-task-toggle');
      if (toggle) {
        const btns = toggle.querySelectorAll('button');
        const tList = root.querySelector('#wb-tasks-list');
        const dList = root.querySelector('#wb-deadlines-list');
        btns.forEach(b => {
          b.addEventListener('click', () => {
            btns.forEach(x => x.classList.toggle('on', x === b));
            const target = b.dataset.target;
            if (target === 'tasks') {
              if (tList) tList.style.display = '';
              if (dList) dList.style.display = 'none';
            } else {
              if (tList) tList.style.display = 'none';
              if (dList) dList.style.display = '';
            }
          });
        });
      }
    };

    return { html, after };
  }

  /* ---- Main Dashboard Router / Renderer ---- */
  TP.pages = TP.pages || {};
  TP.pages.dashboard = (p) => {
    // Claims Handler persona gets the tailored Workbench
    if (p.slug === 'claims_handler') {
      return renderClaimsHandlerWorkbench(p);
    }

    // Default dashboard for other personas
    const scope = TP.scopeOf(p); const total = scope.length;
    const kpis = p.kpis.map(d => {
      const k = TP.kpi(d, p, scope); const tr = d.tr;
      const trend = tr ? `<span class="k-tr"><b class="${tr > 0 ? 'up' : 'down'}">${icon(tr > 0 ? 'arrowUp' : 'arrowDown', 10)}${Math.abs(tr)}%</b> ${k.pct ? 'vs last month' : 'vs last 30 days'}</span>` : `<span class="k-tr">${p.readonly && p.slug === 'claimant' ? 'Live status' : 'No change vs last 30 days'}</span>`;
      const body = `<div class="k-top"><div class="ico-tile" style="--c:${TP.TONES[d.tone]}">${icon(d.icon, 12)}</div><span>${esc(d.label)}</span></div><div class="k-val">${k.v}</div>${trend}`;
      return k.href ? `<a class="kpi" href="#/p/${p.slug}/${k.href}" title="Open in work queue">${body}</a>` : `<div class="kpi">${body}</div>`;
    }).join('');

    let stageItems;
    if (p.byStage) stageItems = TP.STAGES.map(s => ({ label: s.key, value: scope.filter(c => c.stage === s.key).length, color: s.color }));
    else stageItems = [...new Set([...p.statuses])].map(k => ({ label: TP.STATUS[k].short, value: scope.filter(c => c.status === k).length, color: TP.TONES[TP.STATUS[k].tone] })).filter(i => i.value > 0);
    if (!stageItems.length) stageItems = [{ label: 'No claims', value: 0, color: '#94a3b8' }];
    const dist = TP.TYPES.map(t => ({ label: t, value: scope.filter(c => c.type === t).length, color: TP.TYPE_COLORS[t] })).filter(i => i.value > 0);

    const h = TP.hash(p.slug); let g = 82, a = 12.2, r = 5.8;
    if (p.slug !== 'claims_handler') { r = 3 + (h % 70) / 10; a = 8 + (h % 90) / 10; g = 100 - r - a; }
    const slaTotal = Math.max(total, 1); const nR = Math.round(slaTotal * r / 100), nA = Math.round(slaTotal * a / 100), nG = slaTotal - nR - nA;
    const compl = (100 - r).toFixed(1);

    const rows = TAT[p.group] || TAT['Claims Handling'];
    const tatHtml = rows.map(([l, act, tg], i) => { const f = .6 + (TP.hash(p.slug + l) % 55) / 100; const a2 = +(act * f).toFixed(1); const ratio = a2 / tg; const col = ratio <= .85 ? '#10b981' : ratio <= 1 ? '#f59e0b' : '#ef4444'; return `<div class="tat-row"><div class="t"><span>${l} TAT</span><b>${a2}d <em>/ ${tg}d target</em></b></div><div class="bar"><i style="width:${Math.min(100, ratio * 100)}%;--c:${col}"></i></div></div>`; }).join('');
    const avg = p.avgTat < 1 ? Math.round(p.avgTat * 24) + 'h' : p.avgTat + ' Days';

    const al = TP.alertsOf(p, 4);
    const urgent = al.filter(x => x.s.d <= 2).length;

    const caps = TP.capsOf(p); const prim = caps.filter(c => TP.capPrimary(p, c));
    const cl = (k) => caps.filter(c => c.cls === k).length;
    const lc = {}; caps.forEach(c => lc[c.lifecycle] = (lc[c.lifecycle] || 0) + 1);
    const topLc = Object.entries(lc).sort((x, y) => y[1] - x[1]).slice(0, 5);
    const maxLc = topLc.length ? topLc[0][1] : 1;
    const clsItems = [['Mandatory', cl('Mandatory'), '#2563eb'], ['Recommended', cl('Recommended'), '#f59e0b'], ['Advanced', cl('Advanced'), '#8b5cf6']].map(x => ({ label: x[0], value: x[1], color: x[2] }));

    const w = (TP.widgets[p.widget] || TP.widgets.priority)(p, scope);

    const html = `
<div class="grid kpis">${kpis}</div>

<div class="grid g3">
  <section class="card"><div class="card-h"><div class="grow"><h3>${p.byStage ? 'Claims by Stage' : 'Claims by Status'}</h3><p>${p.byStage ? 'Current status of claims in the lifecycle' : 'Where your queue sits right now'}</p></div>
    <div class="seg" id="mode"><button class="on" data-m="bar">Bar</button><button data-m="pie">Pie</button><button data-m="donut">Donut</button></div></div>
    <div class="chart-area" id="stage-chart">${TP.charts.bar(stageItems)}</div></section>

  <section class="card"><div class="card-h"><div class="grow"><h3>Claim Trend</h3><p>Claims registered per month</p></div>
    <select class="select" id="range"><option value="3">Last 3 Months</option><option value="6" selected>Last 6 Months</option><option value="12">Last 12 Months</option></select></div>
    <div class="chart-area" id="trend-chart"></div></section>

  <section class="card"><div class="card-h"><div class="grow"><h3>Claims Distribution</h3></div></div>
    <div class="dist"><div class="chart-area">${TP.charts.donutSvg(dist, num(total), 'Total Claims')}</div><div class="legend">${TP.charts.legendRows(dist, true)}</div></div></section>
</div>

<div class="grid g3">
  <section class="card"><div class="card-h"><div class="grow"><h3>SLA Compliance & Monitoring</h3><p>Motor Third Party Statutory & Internal SLAs</p></div><span class="pill green">${compl}% Compliant</span></div>
    <div class="sla-bar"><span style="width:${g}%;background:#10b981"></span><span style="width:${a}%;background:#f59e0b"></span><span style="width:${r}%;background:#ef4444"></span></div>
    <div class="sla-legend"><span><i style="--c:#10b981"></i><b>${num(nG)}</b>On track</span><span><i style="--c:#f59e0b"></i><b>${num(nA)}</b>At risk</span><span><i style="--c:#ef4444"></i><b>${num(nR)}</b>Breached</span></div>
    <div class="sla-rows"><div class="tat-row" style="margin:0"><div class="t"><span>Statutory (IRDAI / MV Act)</span><b>${(+compl + 1.4).toFixed(1)}%</b></div><div class="bar"><i style="width:${Math.min(100, +compl + 1.4)}%"></i></div></div>
    <div class="tat-row" style="margin:0"><div class="t"><span>Internal TAT</span><b>${(+compl - 1.8).toFixed(1)}%</b></div><div class="bar"><i style="width:${+compl - 1.8}%;--c:#2563eb"></i></div></div></div></section>

  <section class="card"><div class="card-h"><div class="grow"><h3>TAT Analysis (Turnaround Time)</h3><p>Average resolution speeds by lifecycle phase</p></div><span class="pill blue">Avg: ${avg}</span></div>${tatHtml}</section>

  <section class="card"><div class="card-h"><div class="grow"><h3>SLA & TAT Alerts</h3><p>Action required on critical Third Party claims</p></div><span class="pill red">${urgent} Urgent</span></div>
    <div class="alerts">${al.map(x => `<a class="alert" href="#/p/${p.slug}/claim/${x.c.slug}"><div class="a-t"><b>${x.c.id}</b><span class="pill ${x.s.d <= 1 ? 'red' : 'amber'}" style="font-size:11px;padding:2px 8px">${x.s.d <= 1 ? x.s.label : '48h SLA'}</span></div><p>${esc(x.text)}</p></a>`).join('') || '<div class="empty">No active alerts 🎉</div>'}</div></section>
</div>

<div class="grid g-wide">
  <section class="card"><div class="card-h"><div class="grow"><h3>Your Requirement Scope</h3><p>From the TP Claims Requirement Catalogue</p></div></div>
    <div class="mini-stat"><div><b>${caps.length}</b><span>In scope</span></div><div><b>${prim.length}</b><span>Primary owner</span></div><div><b>${caps.filter(c => c.tl === 'Day 1').length}</b><span>Day-1 go-live</span></div></div>
    <div style="display:flex;gap:6px;margin-bottom:14px;flex-wrap:wrap">${clsItems.map(c => `<span class="chip dot" style="--c:${c.color}">${c.label} · ${c.value}</span>`).join('')}</div>
    ${topLc.map(([n, v]) => `<div class="tat-row"><div class="t"><span style="font-size:13px">${esc(n)}</span><b>${v}</b></div><div class="bar" style="height:7px"><i style="width:${v / maxLc * 100}%;--c:#2563eb"></i></div></div>`).join('')}</section>
  <section class="card"><div class="card-h"><div class="grow"><h3>${w.title}</h3><p>${w.sub}</p></div>${w.link ? `<a class="btn sm" href="#/p/${p.slug}/${w.link[1]}">${w.link[0]} ${icon('arrowRight', 14)}</a>` : ''}</div><div class="list">${w.body || '<div class="empty">Nothing here yet</div>'}</div></section>
</div>`;

    const after = (root) => {
      const sc = root.querySelector('#stage-chart'); const modeEls = root.querySelectorAll('#mode button');
      if (sc && modeEls.length) {
        modeEls.forEach(b => b.addEventListener('click', () => {
          modeEls.forEach(x => x.classList.toggle('on', x === b)); const m = b.dataset.m;
          sc.innerHTML = m === 'bar' ? TP.charts.bar(stageItems) : TP.charts.pieLegend(stageItems.filter(i => i.value > 0), m === 'donut');
        }));
      }
      const tc = root.querySelector('#trend-chart'); const shape12 = [70, 85, 92, 100, 118, 136, 108, 180, 185, 245, 290, 362];
      const rangeSelect = root.querySelector('#range');
      if (tc && rangeSelect) {
        const draw = (n) => {
          const now = new Date(); const labels = [], vals = []; const scale = total / 1248;
          for (let i = n - 1; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); labels.push(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]); vals.push(Math.max(1, Math.round(shape12[12 - 1 - i] * scale))); }
          tc.innerHTML = TP.charts.line(labels, vals);
        };
        draw(6);
        rangeSelect.addEventListener('change', e => draw(+e.target.value));
      }
    };
    return { html, after };
  };
})();
