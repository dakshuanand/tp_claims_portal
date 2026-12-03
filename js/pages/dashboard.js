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
    const pool = myClaims.length ? myClaims : TP.claims.slice(0, 20);
    const totalMy = Math.max(1, pool.length);

    // Build selector list prioritized by urgent storyline & active claims across handler pool
    const pickerList = pool
      .slice()
      .sort((a, b) => (a.id === 'IN2025/00965' ? -1 : b.id === 'IN2025/00965' ? 1 : (a.dueIn ?? 999) - (b.dueIn ?? 999)));

    const renderClaimPickerResults = (query, activeSlug) => {
      const q = (query || '').trim().toLowerCase();
      const matched = q
        ? pickerList.filter(x => x.id.toLowerCase().includes(q) || (x.insured || '').toLowerCase().includes(q))
        : pickerList;
      if (!matched.length) {
        return `<div class="cd-claim-dd-empty">No matching claims found${q ? ` for "${esc(query.trim())}"` : ''}.</div>`;
      }
      return matched.slice(0, 60).map(x => `
        <button type="button" class="cd-claim-dd-item ${x.slug === activeSlug ? 'selected' : ''}" role="option" aria-selected="${x.slug === activeSlug ? 'true' : 'false'}" data-claim-slug="${esc(x.slug)}">
          <div class="cd-claim-dd-item-main">
            <span class="cd-claim-dd-id mono">${esc(x.id)}</span>
            <span class="cd-claim-dd-insured">${esc(x.insured)}</span>
          </div>
          ${TP.statusChip(x.status)}
        </button>`).join('');
    };

    const resolveActiveClaim = () => {
      if (TP.ctx && TP.ctx.activeClaimSlug && TP.byId[TP.ctx.activeClaimSlug]) {
        return TP.byId[TP.ctx.activeClaimSlug];
      }
      return pool.find(c => c.id === 'IN2025/00965') || pool.find(c => c.dueIn !== null && c.dueIn <= 2) || pickerList[0] || TP.claims[0];
    };

    const activeTab = (TP.ctx && TP.ctx.wbTab) || 'overview';
    if (TP.ctx) TP.ctx.wbTab = activeTab;

    const getClaimModel = (c) => {
      TP.initClaimProcessing(c);
      const valChecks = TP.validationOf(c);
      const acc = TP.accidentOf(c);
      const inv = TP.investigationOf(c);
      const liab = TP.liabilityOf(c);
      const comms = TP.commsOf(c);
      const ovEx = TP.overviewExtrasOf(c);
      const ptEx = TP.partiesExtrasOf(c);
      const resEx = TP.reserveExtrasOf(c);
      const legEx = TP.legalExtrasOf(c);
      const docsChecklist = TP.docsOf(c);
      const chk = TP.closureChecklistStatus(c);
      const sla = TP.sla(c, p.slug);

      const docs = c.allDocuments || [];
      const verifiedDocs = docs.filter(d => d.status === 'Verified').length;
      const unreadableDocs = docs.filter(d => d.status === 'Unreadable').length;
      const pendingDocsCount = docs.filter(d => d.status === 'Pending' || d.status === 'Unreadable').length;

      const policyVerified = valChecks[0].res === 'pass' && valChecks[1].res === 'pass';
      const vehVerified = valChecks[2].res === 'pass';
      const dlVerified = valChecks[3].res === 'pass';
      const dupClear = valChecks[7].res === 'pass';
      const firDoc = acc.policeDocs.find(d => d.code === 'fir') || { status: 'Pending' };
      const darDoc = acc.policeDocs.find(d => d.code === 'dar') || { status: 'Pending' };
      const csDoc = acc.policeDocs.find(d => d.code === 'cs') || { status: 'Pending' };
      const invConf = !!(c.investigatorAppointment && c.investigatorAppointment.confirmed);
      const invDone = inv.report && inv.report.status !== 'Pending';

      const policyStatusText = c.status === 'nbnr'
        ? 'NBNR – Policy Unverified'
        : policyVerified ? 'In Force (PAS Confirmed)' : 'Attention Needed';
      const policyStatusTone = c.status === 'nbnr' ? '#ef4444' : policyVerified ? '#10b981' : '#f59e0b';

      const timelineEvents = TP.timelineOf(c).concat(
        (c.assignmentHistory || []).map(h => ({
          t: new Date(h.date || TP.today),
          s: c.status,
          actor: h.reassignedBy || 'Claims Manager',
          text: `Reassigned to ${h.newAssignee}: ${h.reason}`
        }))
      );
      const interactionsLog = (c.wbCommLog || []).concat(comms.log || []);

      // Compute compact Claim Information Cards + section progress
      const badgePill = (label, color) => `<span class="chip" style="--c:${color};font-size:10px;padding:1px 7px">${esc(label)}</span>`;
      const isPartyCaptured = Boolean(c.claimant && c.claimant !== '—');
      const hasInjuryCaptured = Boolean(ptEx.injury && (ptEx.injury.hospital || ptEx.injury.mlcRef || ptEx.injury.disabilityClaimed));
      const liabDone = !['intimated', 'nbnr', 'policy_validation', 'registered', 'under_investigation'].includes(c.status);
      const quantumDone = !['intimated', 'nbnr', 'policy_validation', 'registered', 'under_investigation', 'liability_assessment'].includes(c.status);
      const settlementDone = ['offer_made', 'payment_initiated', 'paid', 'closed'].includes(c.status);

      const cards = [
        {
          id: 'ci-policy',
          icon: 'shieldCheck',
          title: 'Policy & Insured Details',
          done: (policyVerified ? 1 : 0) + (c.insured ? 1 : 0) + (vehVerified ? 1 : 0),
          total: 3,
          status: policyVerified ? 'Verified' : c.status === 'nbnr' ? 'Pending' : 'Attention',
          color: policyStatusTone,
          openHref: `#/p/${p.slug}/claim/${c.slug}?tab=policy`,
          items: [
            ['Policy Details', policyVerified ? 'Verified' : 'Pending', policyVerified ? '#10b981' : '#ef4444'],
            ['Insured Details', c.insured ? 'Verified' : 'Pending', c.insured ? '#10b981' : '#f59e0b'],
            ['RC & Ownership Check', vehVerified ? 'Verified' : 'Pending', vehVerified ? '#10b981' : '#f59e0b']
          ],
          detailHtml: TP.ui.infoGrid([
            ['Policy Number', `<span class="mono">${esc(c.policy)}</span>`],
            ['Policy Status', `<span style="color:${policyStatusTone}">${esc(policyStatusText)}</span>`],
            ['Cover Type', esc(ovEx.policy.coverType)],
            ['Policy Period', esc(ovEx.policy.period)],
            ['Premium (64VB)', esc(ovEx.policy.premiumStatus)],
            ['TPPD Limit', esc(ovEx.policy.tppdLimit)],
            ['Insured Name', esc(c.insured)],
            ['Endorsements', esc(ovEx.policy.endorsements), 2]
          ], 3)
        },
        {
          id: 'ci-accident',
          icon: 'car',
          title: 'Accident & Vehicle Details',
          done: (c.accDate && c.city ? 1 : 0) + (c.vehicle && c.chassisNo ? 1 : 0),
          total: 2,
          status: acc.hasDiff ? 'Mismatch Flag' : 'Completed',
          color: acc.hasDiff ? '#f59e0b' : '#10b981',
          openHref: `#/p/${p.slug}/claim/${c.slug}?tab=accident`,
          items: [
            ['Accident Date & Place', 'Completed', '#10b981'],
            ['Insured Vehicle Particulars', c.vehicle ? 'Completed' : 'Pending', '#10b981'],
            ['Police vs Intimation Match', acc.hasDiff ? 'Variance Noted' : 'Matched', acc.hasDiff ? '#f59e0b' : '#10b981']
          ],
          detailHtml: TP.ui.infoGrid([
            ['Accident Date', TP.fmtDate(c.accDate)],
            ['Location / City', `${esc(c.city)}, ${esc(c.st)}`],
            ['Vehicle Reg. No.', `<span class="mono">${esc(c.vehicle)}</span>`],
            ['Chassis / Engine', `<span class="mono">${esc(c.chassisNo)} / ${esc(c.engineNo)}</span>`],
            ['Other Involved Vehicle', esc(acc.otherVeh)],
            ['Loss Classification', esc(c.loss)]
          ], 3)
        },
        {
          id: 'ci-claimant',
          icon: 'users',
          title: 'Third-Party Claimant Details',
          done: (isPartyCaptured ? 1 : 0) + (hasInjuryCaptured ? 1 : 0),
          total: 2,
          status: hasInjuryCaptured ? 'Completed' : 'Partial',
          color: hasInjuryCaptured ? '#10b981' : '#f59e0b',
          openHref: `#/p/${p.slug}/claim/${c.slug}?tab=parties`,
          items: [
            ['Claimant / Victim Identity', isPartyCaptured ? 'Captured' : 'Pending', isPartyCaptured ? '#10b981' : '#ef4444'],
            ['Injury & Treatment Data', hasInjuryCaptured ? 'Captured' : 'Not Captured', hasInjuryCaptured ? '#10b981' : '#f59e0b'],
            ['Other Parties & Witnesses', (ptEx.witnesses && ptEx.witnesses.length) ? `${ptEx.witnesses.length} Recorded` : 'Not Captured', (ptEx.witnesses && ptEx.witnesses.length) ? '#10b981' : '#94a3b8']
          ],
          detailHtml: TP.ui.infoGrid([
            ['Claimant / Victim Name', esc(c.claimant)],
            ['Age / Gender', `${c.age || '—'} yrs / ${esc(c.gender || '—')}`],
            ['Contact Mobile', `<span class="mono">${esc(c.mobileNo || 'Not captured')}</span>`],
            ['Injury Nature', esc(ptEx.injury.nature || 'Not captured')],
            ['Hospital / MLC Ref', esc(ptEx.injury.hospital || ptEx.injury.mlcRef || 'Not captured')],
            ['Driver (Insured)', esc(c.driver || 'Not captured')]
          ], 3)
        },
        {
          id: 'ci-police',
          icon: 'file',
          title: 'FIR & Police Details',
          done: [firDoc, darDoc, csDoc].filter(d => d.status === 'Verified').length,
          total: 3,
          status: firDoc.status === 'Verified' && csDoc.status === 'Verified' ? 'Verified' : 'In Progress',
          color: firDoc.status === 'Verified' ? '#2563eb' : '#f59e0b',
          openHref: `#/p/${p.slug}/claim/${c.slug}?tab=accident`,
          items: [
            ['FIR / GD Entry', firDoc.status, firDoc.status === 'Verified' ? '#10b981' : '#f59e0b'],
            ['DAR with Annexures', darDoc.status, darDoc.status === 'Verified' ? '#10b981' : darDoc.status === 'Received' ? '#2563eb' : '#f59e0b'],
            ['Charge Sheet / Final Report', csDoc.status, csDoc.status === 'Verified' ? '#10b981' : '#f59e0b']
          ],
          detailHtml: TP.ui.infoGrid([
            ['FIR Number', `<span class="mono">${esc(c.firNo)}</span>`],
            ['Police Station', esc(c.ps)],
            ['IPC / MV Act Sections', esc(acc.secs)],
            ['Designated Nodal Officer', esc(acc.designated)],
            ['DL Verification (Sarathi)', dlVerified ? 'Passed' : 'Attention'],
            ['e-DAR Submissions', `${acc.edarSubs.length} filings logged`]
          ], 3)
        },
        {
          id: 'ci-liability',
          icon: 'scale',
          title: 'Liability Assessment',
          done: (invConf ? 1 : 0) + (liabDone ? 1 : 0),
          total: 2,
          status: !invConf ? 'Gate Blocked (#110)' : liabDone ? liab.decision : 'Pending Review',
          color: !invConf ? '#ef4444' : liabDone ? '#10b981' : '#f59e0b',
          openHref: `#/p/${p.slug}/claim/${c.slug}?tab=liability`,
          items: [
            ['Investigator Confirmed', invConf ? 'Confirmed' : 'Pending', invConf ? '#10b981' : '#ef4444'],
            ['Negligence & s.149 Check', liab.neg + ' Negligence', '#2563eb'],
            ['Liability Decision', liab.decision, liab.decision === 'Admit' ? '#10b981' : '#f59e0b']
          ],
          detailHtml: TP.ui.infoGrid([
            ['Investigator Status', esc(c.investigatorAppointment.status)],
            ['Appointed Agency', esc(c.investigatorAppointment.agency)],
            ['Negligence Type', esc(liab.neg)],
            ['Liability Apportionment', esc(liab.split)],
            ['Recommended Strategy', esc(liab.decision)],
            ['Fraud Referral Status', esc(c.fraudReferral.flag)]
          ], 3)
        },
        {
          id: 'ci-quantum',
          icon: 'calculator',
          title: 'Quantum Assessment',
          done: (quantumDone ? 2 : liabDone ? 1 : 0),
          total: 2,
          status: quantumDone ? 'Computed' : 'Awaiting Assessment',
          color: quantumDone ? '#10b981' : '#8b5cf6',
          openHref: `#/p/${p.slug}/claim/${c.slug}?tab=liability`,
          items: [
            ['Statutory Formula Model', c.loss, '#2563eb'],
            ['Recommended Settlement', TP.fmtLakh(liab.recommendation.rec / 100000), '#10b981'],
            ['FastDAR Eligibility', legEx.fastDar.eligible ? 'Eligible' : 'Normal Track', legEx.fastDar.eligible ? '#10b981' : '#64748b']
          ],
          detailHtml: TP.ui.infoGrid([
            ['Loss Category', esc(c.loss)],
            ['Computed Benchmark', `₹ ${(c.loss === 'Death' ? liab.death.total : c.loss === 'TP Property Damage' ? liab.tppd.total : liab.injury.total).toLocaleString('en-IN')}`],
            ['Offer Band (Min – Max)', `₹ ${liab.recommendation.min.toLocaleString('en-IN')} – ₹ ${liab.recommendation.max.toLocaleString('en-IN')}`],
            ['Recommended Offer', `₹ ${liab.recommendation.rec.toLocaleString('en-IN')}`],
            ['FastDAR Status', esc(legEx.fastDar.status)],
            ['Interim Compensation', `₹ ${(c.interimCompensation.amount).toLocaleString('en-IN')} (${esc(c.interimCompensation.paymentStatus)})`]
          ], 3)
        },
        {
          id: 'ci-docs',
          icon: 'folder',
          title: 'Documents & Verification',
          done: verifiedDocs,
          total: Math.max(docs.length, 1),
          status: pendingDocsCount === 0 ? 'All Verified' : `${pendingDocsCount} Pending`,
          color: unreadableDocs > 0 ? '#ef4444' : pendingDocsCount === 0 ? '#10b981' : '#f59e0b',
          openHref: `#/p/${p.slug}/claim/${c.slug}?tab=documents`,
          items: [
            ['Central Vault Documents', `${verifiedDocs}/${docs.length} Verified`, verifiedDocs === docs.length ? '#10b981' : '#2563eb'],
            ['Checklist Completeness', `${docsChecklist.filter(d => d.status === 'Verified').length}/${docsChecklist.length} Verified`, '#2563eb'],
            ['Unreadable Scans', unreadableDocs > 0 ? `${unreadableDocs} Flagged` : 'None', unreadableDocs > 0 ? '#ef4444' : '#10b981']
          ],
          detailHtml: `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-size:12px">
              <span><b>${verifiedDocs}</b> verified of <b>${docs.length}</b> uploaded documents</span>
              <button type="button" class="btn sm primary" data-drawer-open="documents">${icon('folder', 12)} Open Documents Drawer</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:4px">
              ${docs.slice(0, 4).map(d => `<div style="display:flex;justify-content:space-between;font-size:11.5px;padding:3px 0;border-bottom:1px dashed var(--border)"><span>${esc(d.name)}</span>${badgePill(d.status, d.status === 'Verified' ? '#10b981' : d.status === 'Unreadable' ? '#ef4444' : '#f59e0b')}</div>`).join('')}
            </div>`
        },
        {
          id: 'ci-legal',
          icon: 'gavel',
          title: 'Legal & Litigation',
          done: c.litigated ? (c.caseNo ? 2 : 1) : 1,
          total: c.litigated ? 3 : 1,
          status: c.litigated ? TP.STATUS[c.status].short : 'Pre-Litigation',
          color: c.litigated ? '#6366f1' : '#10b981',
          openHref: `#/p/${p.slug}/claim/${c.slug}?tab=legal`,
          items: [
            ['MACT / Court Matter', c.litigated ? (c.caseNo || 'Summons Pending') : 'Not Litigated', c.litigated ? '#6366f1' : '#10b981'],
            ['Panel Advocate', c.advocate ? 'Appointed' : 'Pending', c.advocate ? '#10b981' : '#f59e0b'],
            ['Next Hearing Date', c.hearing ? TP.fmtDate(c.hearing) : 'None Scheduled', c.hearing ? '#2563eb' : '#94a3b8']
          ],
          detailHtml: TP.ui.infoGrid([
            ['Court / Tribunal', esc(c.court || 'MACT ' + c.city)],
            ['Case / MCOP Number', `<span class="mono">${esc(c.caseNo || 'Not filed')}</span>`],
            ['Panel Advocate', esc(c.advocate || 'Not appointed')],
            ['Next Hearing', c.hearing ? TP.fmtDate(c.hearing) : 'Not scheduled'],
            ['Settlement Route', esc(c.settlementRoute)],
            ['Pay & Recover Flag', esc(legEx.finalAward.payAndRecover)]
          ], 3)
        },
        {
          id: 'ci-reserve',
          icon: 'wallet',
          title: 'Reserve & Payment',
          done: (c.reserve > 0 || c.status === 'closed' ? 1 : 0) + (resEx.payee.kycStatus === 'Verified' ? 1 : 0),
          total: 2,
          status: resEx.paymentStatus.status,
          color: resEx.paymentStatus.status === 'Failed' ? '#ef4444' : resEx.paymentStatus.status === 'Success' ? '#10b981' : '#2563eb',
          openHref: `#/p/${p.slug}/claim/${c.slug}?tab=reserve`,
          items: [
            ['Indemnity Reserve', TP.fmtLakh(c.compReserve ?? c.reserve), '#2563eb'],
            ['Expense Reserves (Legal/Inv)', `₹ ${(c.totalExpenseReserve || 0).toFixed(2)} L`, '#8b5cf6'],
            ['Payee KYC & Closure Checks', `${chk.items.filter(i => !i.open).length}/5 Cleared`, chk.canClose ? '#10b981' : '#f59e0b']
          ],
          detailHtml: TP.ui.infoGrid([
            ['Indemnity Reserve', TP.fmtLakh(c.compReserve ?? c.reserve)],
            ['Legal Expense Reserve', `₹ ${(c.legalExpenseReserve || 0).toFixed(2)} L`],
            ['Investigation Reserve', `₹ ${(c.investigationExpenseReserve || 0).toFixed(2)} L`],
            ['Accrued Interest (7.5%)', `₹ ${resEx.interest.accruedInterest} L`],
            ['Payee Mode & KYC', `${esc(resEx.payee.type)} (${esc(resEx.payee.kycStatus)})`],
            ['Payment Status', esc(resEx.paymentStatus.status)]
          ], 3)
        },
        {
          id: 'ci-comms',
          icon: 'mail',
          title: 'Communication & Follow-ups',
          done: comms.letters.filter(l => l.status !== 'Pending').length,
          total: Math.max(comms.letters.length, 1),
          status: comms.grievances.length ? 'Grievance Open' : 'Up to Date',
          color: comms.grievances.length ? '#f59e0b' : '#10b981',
          openHref: `#/p/${p.slug}/claim/${c.slug}?tab=communication`,
          items: [
            ['Notices & Offer Letters', `${comms.letters.length} Dispatched`, '#2563eb'],
            ['Interaction Log Entries', `${interactionsLog.length} Logged`, '#10b981'],
            ['Internal Remarks', `${(c.internalNotes || []).length} Notes`, '#6366f1']
          ],
          detailHtml: `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-size:12px">
              <span>Latest: <b>${esc(comms.letters[0] ? comms.letters[0].type : '—')}</b> (${esc(comms.letters[0] ? comms.letters[0].sent : '—')})</span>
              <button type="button" class="btn sm primary" data-drawer-open="interactions">${icon('mail', 12)} Open Interactions</button>
            </div>
            <div style="font-size:11.5px;color:var(--text-2)">
              ${comms.grievances.length ? `Active Grievance: <b>${esc(comms.grievances[0].id)}</b> (${esc(comms.grievances[0].status)})` : 'No active claimant grievances on record.'}
            </div>`
        }
      ];

      const completedSections = cards.filter(cd => cd.done >= cd.total).length;
      const pendingSections = cards.length - completedSections;
      const progressPct = Math.round((completedSections / cards.length) * 100);

      return {
        c, valChecks, acc, inv, liab, comms, ovEx, ptEx, resEx, legEx,
        docsChecklist, chk, sla, docs, verifiedDocs, unreadableDocs, pendingDocsCount,
        policyVerified, vehVerified, dlVerified, dupClear, firDoc, darDoc, csDoc,
        invConf, invDone, policyStatusText, policyStatusTone, timelineEvents,
        interactionsLog, cards, completedSections, pendingSections, progressPct, badgePill,
        liabDone, quantumDone, settlementDone
      };
    };

    const renderTabOverview = (m) => {
      const { c, ovEx, sla, firDoc, policyVerified, vehVerified, dupClear, invConf, liab, cards, completedSections, pendingSections, progressPct, badgePill } = m;
      const dls = TP.deadlinesOf ? TP.deadlinesOf() : [];
      const matchingDl = dls.find(d => d.claim === c.id) || dls[0];

      const summaryStrip = `
        <section class="cd-overview-strip">
          <!-- A. Claim Progress Summary -->
          <div class="cd-stat-box">
            <div class="cd-box-head">
              <span class="cd-box-title">${icon('activity', 14)} Claim Progress Summary</span>
              ${badgePill(progressPct + '%', '#2563eb')}
            </div>
            <div class="cd-progress-row">
              <span>Stage: <b>${esc(c.stage)}</b></span>
              <span><b>${completedSections}/${cards.length}</b> sections</span>
            </div>
            <div class="cd-progress-track"><div class="cd-progress-fill" style="width:${progressPct}%"></div></div>
            <div class="cd-mini-kv">
              <div><span>Completed</span><b style="color:#10b981">${completedSections}</b></div>
              <div><span>Pending</span><b style="color:#f59e0b">${pendingSections}</b></div>
            </div>
          </div>

          <!-- B. Claim Summary -->
          <div class="cd-stat-box">
            <div class="cd-box-head">
              <span class="cd-box-title">${icon('file', 14)} Claim Summary</span>
              ${badgePill(c.loss, TP.PRIORITY[c.priority] || '#2563eb')}
            </div>
            <p style="margin:0;font-size:11.5px;line-height:1.4;color:var(--text-2)">${esc(c.alert || ovEx.aiSupport.summary)}</p>
            <div style="font-size:11px;color:var(--muted);border-top:1px dashed var(--border);padding-top:5px">
              <b style="color:var(--text)">Next Action:</b> ${esc(ovEx.aiSupport.actions[0])}
            </div>
          </div>

          <!-- C. SLA / TAT Status -->
          <div class="cd-stat-box">
            <div class="cd-box-head">
              <span class="cd-box-title">${icon('clock', 14)} SLA / TAT Status</span>
              ${TP.slaChip(c, p.slug)}
            </div>
            <div class="cd-mini-kv">
              <div><span>State</span><b>${sla.state === 'breached' ? 'Breached' : sla.state === 'ok' ? 'On Track' : sla.state === 'na' ? 'Closed' : 'At Risk'}</b></div>
              <div><span>Remaining</span><b>${sla.d === null ? '—' : sla.d < 0 ? Math.abs(sla.d) + 'd late' : sla.d + 'd left'}</b></div>
            </div>
            <div style="font-size:11px;color:var(--text-2);border-top:1px dashed var(--border);padding-top:5px">
              ${c.hearing ? `<span>Next Hearing: <b class="mono">${TP.fmtDate(c.hearing)}</b></span>` : matchingDl ? `<span>Deadline (${esc(matchingDl.claim)}): <b>${esc(matchingDl.type)}</b> (${esc(matchingDl.due)})</span>` : '<span>No urgent SLA exceptions</span>'}
            </div>
          </div>

          <!-- D. TP Claim Risk Indicators -->
          <div class="cd-stat-box">
            <div class="cd-box-head">
              <span class="cd-box-title">${icon('shield', 14)} TP Claim Risk Indicators</span>
              <a href="#/p/${p.slug}/claim/${c.slug}?tab=policy" style="font-size:10.5px;color:var(--primary);font-weight:600">Details &rarr;</a>
            </div>
            <div class="cd-risk-list">
              <div class="cd-risk-row"><span>Liability Status</span>${badgePill(invConf ? liab.decision : 'Blocked (#110)', invConf ? '#2563eb' : '#ef4444')}</div>
              <div class="cd-risk-row"><span>FIR / Police Verify</span>${badgePill(firDoc.status, firDoc.status === 'Verified' ? '#10b981' : '#f59e0b')}</div>
              <div class="cd-risk-row"><span>Policy &amp; Vehicle Check</span>${badgePill(policyVerified && vehVerified ? 'Verified' : 'Attention', policyVerified && vehVerified ? '#10b981' : '#ef4444')}</div>
              <div class="cd-risk-row"><span>Duplicate / Legal Check</span>${badgePill(dupClear ? (c.litigated ? 'Clear · Litigated' : 'Clear') : 'Review', dupClear ? '#10b981' : '#f59e0b')}</div>
            </div>
          </div>
        </section>
      `;

      const cardsHtml = cards.map(cd => `
        <article class="ci-card" id="${cd.id}">
          <div class="ci-head" role="button" tabindex="0" aria-expanded="false" data-ci-toggle="${cd.id}">
            <div class="ci-head-ico">${icon(cd.icon, 13)}</div>
            <span class="ci-title">${esc(cd.title)}</span>
            <span class="ci-count">${cd.done}/${cd.total} Completed</span>
            ${badgePill(cd.status, cd.color)}
            <span class="ci-chev">${icon('chevronDown', 13)}</span>
          </div>
          <div class="ci-items">
            ${cd.items.map(([lbl, st, col]) => `
              <div class="ci-item-row">
                <span>${esc(lbl)}</span>
                ${badgePill(st, col)}
              </div>`).join('')}
          </div>
          <div class="ci-details">
            ${cd.detailHtml}
            <div style="display:flex;justify-content:flex-end;margin-top:10px;padding-top:8px;border-top:1px dashed var(--border)">
              <a class="btn sm" href="${cd.openHref}">Open Full Section in 360&deg; ${icon('arrowRight', 11)}</a>
            </div>
          </div>
        </article>
      `).join('');

      return `${summaryStrip}<div class="cd-cards-grid">${cardsHtml}</div>`;
    };

    const renderTabInsights = (m) => {
      const { c, docs, docsChecklist, verifiedDocs, pendingDocsCount, unreadableDocs, badgePill } = m;
      const openCount = pool.filter(x => x.status !== 'closed').length;
      const pendingCount = pool.filter(x => x.pending).length;
      const onTrackCount = pool.filter(x => TP.sla(x, p.slug).state === 'ok').length;
      const atRiskCount = pool.filter(x => ['risk', 'today'].includes(TP.sla(x, p.slug).state)).length;
      const breachedCount = pool.filter(x => TP.sla(x, p.slug).state === 'breached').length;
      const invCount = pool.filter(x => x.inv || x.status === 'under_investigation').length;

      const complRate = ((onTrackCount / totalMy) * 100).toFixed(1);
      const onTrackPct = Math.round((onTrackCount / totalMy) * 100);
      const atRiskPct = Math.round((atRiskCount / totalMy) * 100);
      const breachedPct = Math.max(0, 100 - onTrackPct - atRiskPct);

      const ageBuckets = [
        ['0–30 Days', pool.filter(x => x.ageDays <= 30).length, '#10b981'],
        ['31–90 Days', pool.filter(x => x.ageDays > 30 && x.ageDays <= 90).length, '#2563eb'],
        ['91–180 Days', pool.filter(x => x.ageDays > 90 && x.ageDays <= 180).length, '#f59e0b'],
        ['180+ Days', pool.filter(x => x.ageDays > 180).length, '#ef4444']
      ];

      const stageItems = [
        { label: 'Intimation', short: 'Intim.', value: pool.filter(x => ['intimated', 'nbnr'].includes(x.status)).length, color: '#2563eb' },
        { label: 'Validation', short: 'Valid.', value: pool.filter(x => ['policy_validation', 'registered'].includes(x.status)).length, color: '#06b6d4' },
        { label: 'Investigation', short: 'Investig.', value: pool.filter(x => ['under_investigation'].includes(x.status)).length, color: '#14b8a6' },
        { label: 'Assessment', short: 'Assess.', value: pool.filter(x => ['liability_assessment', 'quantum_assessment'].includes(x.status)).length, color: '#8b5cf6' },
        { label: 'Legal', short: 'Legal', value: pool.filter(x => TP.isLegalStatus(x.status)).length, color: '#6366f1' },
        { label: 'Settlement', short: 'Settle.', value: pool.filter(x => ['pending_approval', 'offer_made', 'payment_initiated', 'payment_failed'].includes(x.status)).length, color: '#f59e0b' },
        { label: 'Closure', short: 'Close', value: pool.filter(x => ['paid', 'repudiated', 'recovery_pending', 'reopened', 'closed'].includes(x.status)).length, color: '#10b981' }
      ];

      const handlerTats = [
        ['Intimation & Registration', 1.4, 2],
        ['Validation', 2.1, 3],
        ['Investigation', 4.8, 5],
        ['Assessment', 6.2, 7],
        ['Settlement', 8.4, 10]
      ];

      const liabQueueCnt = pool.filter(x => x.status === 'liability_assessment').length;
      const quantQueueCnt = pool.filter(x => x.status === 'quantum_assessment').length;
      const apprQueueCnt = pool.filter(x => x.status === 'pending_approval').length;
      const litQueueCnt = pool.filter(x => TP.isLegalStatus(x.status)).length;
      const missingChk = docsChecklist.filter(d => d.status !== 'Verified');

      return `
        <div class="grid kpis" style="grid-template-columns:repeat(4,minmax(0,1fr));margin-bottom:0">
          <a class="kpi" href="#/p/${p.slug}/queue">
            <div class="k-top"><div class="ico-tile" style="--c:#2563eb">${icon('briefcase', 12)}</div><span>My Open Claims</span></div>
            <div class="k-val">${num(openCount)}</div><span class="k-tr">Active portfolio</span>
          </a>
          <a class="kpi" href="#/p/${p.slug}/queue?pending=1">
            <div class="k-top"><div class="ico-tile" style="--c:#f59e0b">${icon('clock', 12)}</div><span>Pending Actions</span></div>
            <div class="k-val">${num(pendingCount)}</div><span class="k-tr">Awaiting handler step</span>
          </a>
          <a class="kpi" href="#/p/${p.slug}/queue?sla=breached">
            <div class="k-top"><div class="ico-tile" style="--c:#ef4444">${icon('alert', 12)}</div><span>SLA Breached</span></div>
            <div class="k-val">${num(breachedCount)}</div><span class="k-tr">${num(atRiskCount)} at risk / today</span>
          </a>
          <a class="kpi" href="#/p/${p.slug}/queue?inv=1">
            <div class="k-top"><div class="ico-tile" style="--c:#14b8a6">${icon('searchCheck', 12)}</div><span>Investigations</span></div>
            <div class="k-val">${num(invCount)}</div><span class="k-tr">Field &amp; IO checks</span>
          </a>
        </div>

        <div class="grid g2" style="gap:10px">
          <section class="card">
            <div class="card-h">
              <div class="grow"><h3>${icon('calendar', 13)} Claim Ageing Distribution</h3><p>Active claim ${esc(c.id)} age: <b>${c.ageDays} days</b></p></div>
              <span class="chip blue">${pool.length} Claims</span>
            </div>
            ${ageBuckets.map(([lbl, cnt, col]) => {
        const pct = Math.round((cnt / totalMy) * 100);
        return `<div class="tat-row" style="margin-bottom:7px"><div class="t"><span>${lbl}</span><b>${cnt} <em style="color:var(--muted)">(${pct}%)</em></b></div><div class="bar" style="height:6px"><i style="width:${pct}%;--c:${col}"></i></div></div>`;
      }).join('')}
          </section>

          <section class="card">
            <div class="card-h">
              <div class="grow"><h3>${icon('clock', 13)} SLA / TAT Performance</h3><p>Portfolio turnaround &amp; statutory compliance</p></div>
              <span class="pill green">${complRate}% On Track</span>
            </div>
            <div class="sla-bar" style="margin:4px 0 6px"><span style="width:${onTrackPct}%;background:#10b981"></span><span style="width:${atRiskPct}%;background:#f59e0b"></span><span style="width:${breachedPct}%;background:#ef4444"></span></div>
            <div class="sla-legend" style="margin-bottom:8px;font-size:10.5px">
              <span><i style="--c:#10b981"></i><b>${onTrackCount}</b>On Track</span>
              <span><i style="--c:#f59e0b"></i><b>${atRiskCount}</b>At Risk</span>
              <span><i style="--c:#ef4444"></i><b>${breachedCount}</b>Breached</span>
            </div>
            ${handlerTats.map(([l, act, tg]) => {
        const ratio = act / tg;
        const col = ratio <= 0.85 ? '#10b981' : ratio <= 1 ? '#f59e0b' : '#ef4444';
        return `<div class="tat-row" style="margin-bottom:4px"><div class="t"><span>${l} TAT</span><b>${act}d / ${tg}d</b></div><div class="bar" style="height:5px"><i style="width:${Math.min(100, ratio * 100)}%;--c:${col}"></i></div></div>`;
      }).join('')}
          </section>

          <section class="card">
            <div class="card-h">
              <div class="grow"><h3>${icon('folder', 13)} Pending Document Analysis (${esc(c.id)})</h3><p>${verifiedDocs}/${docs.length} verified · ${unreadableDocs} unreadable</p></div>
              <button type="button" class="btn sm" data-drawer-open="documents">View Docs</button>
            </div>
            ${missingChk.length ? missingChk.slice(0, 5).map(d => `
              <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;padding:4px 0;border-bottom:1px dashed var(--border)">
                <span>${esc(d.name)}</span>
                ${badgePill(d.status, d.status === 'Pending' ? '#ef4444' : '#f59e0b')}
              </div>`).join('') : '<div style="font-size:12px;color:#059669;padding:8px 0">All statutory checklist documents verified for this claim.</div>'}
          </section>

          <section class="card">
            <div class="card-h">
              <div class="grow"><h3>${icon('chart', 13)} Claim Status &amp; Assessment Pipeline</h3><p>Stage counts &amp; active Liability / Quantum workload</p></div>
            </div>
            <div class="chart-area" style="margin-bottom:8px">${TP.charts.bar(stageItems)}</div>
            <div class="cd-mini-kv">
              <div><span>Liability Queue</span><b>${liabQueueCnt}</b></div>
              <div><span>Quantum Queue</span><b>${quantQueueCnt}</b></div>
              <div><span>Pending Approval</span><b>${apprQueueCnt}</b></div>
              <div><span>Active Litigation</span><b>${litQueueCnt}</b></div>
            </div>
          </section>
        </div>`;
    };

    const renderTabLiability = (m) => {
      const { c, liab, inv, invConf, ptEx, resEx, legEx, docs, badgePill } = m;
      const triggeredRules = (inv.fraudRules || []).filter(r => r.triggered);

      const quantumRows = c.loss === 'Death' ? [
        ['Victim Age & Multiplier', `${c.age} yrs (Multiplier ${liab.death.mult})`],
        ['Assessed Monthly Income', `₹ ${liab.death.mInc.toLocaleString('en-IN')}`],
        ['Future Prospects Addition', `${liab.death.fpPct}% (Pranay Sethi)`],
        ['Personal Expense Deduction', `${liab.death.persDed}%`],
        ['Loss of Dependency', `₹ ${liab.death.lossOfDep.toLocaleString('en-IN')}`],
        ['Conventional Heads', `₹ ${liab.death.convHeads.toLocaleString('en-IN')}`],
        ['Total Death Quantum', `<b style="color:var(--primary)">₹ ${liab.death.total.toLocaleString('en-IN')}</b>`],
        ['Recommended Offer Band', `₹ ${liab.recommendation.min.toLocaleString('en-IN')} – ₹ ${liab.recommendation.max.toLocaleString('en-IN')}`]
      ] : c.loss === 'TP Property Damage' ? [
        ['Licensed Surveyor', esc(liab.surveyor.name)],
        ['Survey Status', esc(liab.surveyor.status)],
        ['Assessed TPPD Damage', `₹ ${liab.tppd.assessed.toLocaleString('en-IN')}`],
        ['Statutory Policy Limit', `₹ ${liab.tppd.limit.toLocaleString('en-IN')}`],
        ['Admissible TPPD Quantum', `<b style="color:var(--primary)">₹ ${liab.tppd.total.toLocaleString('en-IN')}</b>`],
        ['Direct TPPD Consent', c.tppdDirectSettlement.claimantConsent ? 'Claimant Consent Signed' : 'Pending Consent']
      ] : [
        ['Injury Nature & Hospital', `${esc(ptEx.injury.nature || c.loss)} · ${esc(ptEx.injury.hospital || 'Not captured')}`],
        ['Medical Expenses', `₹ ${liab.injury.medExp.toLocaleString('en-IN')}`],
        ['Loss of Earnings', `₹ ${liab.injury.lossEarn.toLocaleString('en-IN')}`],
        ['Pain, Suffering & Attendant', `₹ ${(liab.injury.painSuff + liab.injury.attendant).toLocaleString('en-IN')}`],
        ['Disability & Future Care', `₹ ${(liab.injury.disabAmt + liab.injury.futureTreat).toLocaleString('en-IN')}`],
        ['Total Injury Quantum', `<b style="color:var(--primary)">₹ ${liab.injury.total.toLocaleString('en-IN')}</b>`],
        ['Recommended Offer', `₹ ${liab.recommendation.rec.toLocaleString('en-IN')}`],
        ['FastDAR Track', esc(legEx.fastDar.status)]
      ];

      return `
        ${!invConf ? `<div style="background:rgba(239,68,68,0.08);border:1px solid #ef4444;border-radius:8px;padding:8px 12px;color:#b91c1c;font-size:12px;display:flex;justify-content:space-between;align-items:center;gap:8px">
          <span><b>Validation Gate (#110):</b> Investigator appointment is pending confirmation. Liability &amp; quantum sign-off cannot proceed until confirmed.</span>
          <a class="btn sm" href="#/p/${p.slug}/claim/${c.slug}?tab=investigation">Confirm Appointment</a>
        </div>` : ''}

        ${TP.ui.accordion({
        id: 'acc-wb-liab',
        title: 'Liability Assessment & Negligence Details',
        sub: 'Section 149 MV Act defences, negligence apportionment & investigation findings',
        icon: 'scale',
        badge: badgePill(liab.decision, liab.decision === 'Admit' ? '#10b981' : '#f59e0b'),
        open: true,
        body: TP.ui.infoGrid([
          ['Negligence Type', esc(liab.neg)],
          ['Responsibility Split', esc(liab.split)],
          ['Liability Decision', esc(liab.decision)],
          ['Investigator Outcome', esc(inv.report.outcome)],
          ['Assessment Basis', esc(liab.basis.join(' · ')), 2],
          ['Fraud Screening Flags', triggeredRules.length ? triggeredRules.map(r => r.name).join(', ') : 'No fraud indicators triggered', 2]
        ], 3)
      })}

        ${TP.ui.accordion({
        id: 'acc-wb-quantum',
        title: 'Injury / TPPD Info & Compensation Quantum',
        sub: 'Multiplier calculation, third-party damage valuation & recommended offer band',
        icon: 'calculator',
        badge: badgePill(`Rec: ₹ ${liab.recommendation.rec.toLocaleString('en-IN')}`, '#2563eb'),
        open: true,
        body: TP.ui.infoGrid(quantumRows, 4)
      })}

        ${TP.ui.accordion({
        id: 'acc-wb-reserves',
        title: 'Reserve Details & Expense Provisions',
        sub: 'Indemnity, legal & investigation expense reserves, interest & revision history',
        icon: 'wallet',
        badge: badgePill(TP.fmtLakh(c.reserve), '#8b5cf6'),
        open: false,
        body: `
            ${TP.ui.infoGrid([
          ['Compensation Indemnity', TP.fmtLakh(c.compReserve ?? c.reserve)],
          ['Legal Expense Reserve', `₹ ${(c.legalExpenseReserve || 0).toFixed(2)} L`],
          ['Investigation Reserve', `₹ ${(c.investigationExpenseReserve || 0).toFixed(2)} L`],
          ['Interest Provision (7.5%)', `₹ ${resEx.interest.accruedInterest} L`]
        ], 4)}
            <div class="table-wrap" style="margin-top:10px">
              <table class="t" style="font-size:11.5px">
                <thead><tr><th>Milestone</th><th>Prev</th><th>Revised</th><th>Date</th><th>Reason</th><th>Approval</th></tr></thead>
                <tbody>${(c.reserveHistory || []).map(r => `<tr><td><b>${esc(r.milestone)}</b></td><td class="mono">${r.prevAmount}L</td><td class="mono">${r.revisedAmount}L</td><td class="mono">${esc(r.date)}</td><td>${esc(r.reason)}</td><td>${esc(r.approvalStatus)}</td></tr>`).join('')}</tbody>
              </table>
            </div>`
      })}

        ${TP.ui.accordion({
        id: 'acc-wb-supdocs',
        title: 'Supporting Liability & Assessment Documents',
        sub: 'Medical, surveyor, police & quantum evidence files',
        icon: 'folder',
        badge: badgePill(`${docs.length} files`, '#64748b'),
        actions: `<button type="button" class="btn sm" data-drawer-open="documents">Open Panel</button>`,
        open: false,
        body: docs.map(d => `<div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;padding:4px 0;border-bottom:1px dashed var(--border)"><span><b>${esc(d.name)}</b> <small style="color:var(--muted)">(${esc(d.category)})</small></span>${badgePill(d.status, d.status === 'Verified' ? '#10b981' : '#f59e0b')}</div>`).join('')
      })}`;
    };

    const renderTabLegal = (m) => {
      const { c, legEx, docs, badgePill } = m;
      const courtDocs = docs.filter(d => /Petition|Summons|Written|Award/i.test(d.category + ' ' + d.name));
      const dls = (TP.deadlinesOf ? TP.deadlinesOf() : []).filter(d => d.claim === c.id);

      return `
        ${(c.litigated || dls.length) ? `<div style="background:rgba(99,102,241,0.08);border:1px solid #6366f1;border-radius:8px;padding:8px 12px;color:#3730a3;font-size:12px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <span><b>Pending Legal Focus:</b> ${c.status === 'ws_due' ? 'Written Statement filing due under statutory 30-day clock.' : c.hearing ? `Upcoming Tribunal Hearing on ${TP.fmtDate(c.hearing)} at ${esc(c.court)}.` : `Claim in ${esc(TP.STATUS[c.status].label)} before ${esc(c.court || 'MACT')}.`}</span>
          <a class="btn sm" href="#/p/${p.slug}/legal">Open Legal Workbench</a>
        </div>` : ''}

        ${TP.ui.accordion({
        id: 'acc-wb-legal-core',
        title: 'Court Details, Counsel & Upcoming Hearings',
        sub: 'Tribunal jurisdiction, case reference, appointed advocate & pre-litigation / interim status',
        icon: 'gavel',
        badge: badgePill(c.litigated ? TP.STATUS[c.status].short : 'Pre-Litigation', '#6366f1'),
        open: true,
        body: TP.ui.infoGrid([
          ['Court / Tribunal', esc(c.court || 'MACT ' + c.city)],
          ['Case / MCOP Number', `<span class="mono">${esc(c.caseNo || 'Pending Registration')}</span>`],
          ['Litigation Status', esc(TP.STATUS[c.status].label)],
          ['Panel Advocate', esc(c.advocate || 'To be appointed')],
          ['Next Hearing Date', c.hearing ? `<b style="color:#dc2626">${TP.fmtDate(c.hearing)}</b>` : 'Not scheduled'],
          ['Pre-Litigation Offer', `₹ ${legEx.preLit.amount} L (${esc(legEx.preLit.response)})`],
          ['Interim Comp (s.140/164)', `₹ ${c.interimCompensation.amount.toLocaleString('en-IN')} (${esc(c.interimCompensation.paymentStatus)})`],
          ['Award Balance Payable', `₹ ${c.amountAdjustment.remainingPayable} L`]
        ], 4)
      })}

        ${TP.ui.accordion({
        id: 'acc-wb-legal-awards',
        title: 'Awards, Appeal Management & DoA Approval Chain',
        sub: 'Adjudicated compensation, High Court appeals & delegation approvals',
        icon: 'scale',
        badge: badgePill(c.appealManagement.paymentStatus, '#f59e0b'),
        open: false,
        body: `
            ${TP.ui.infoGrid([
          ['Final Award Amount', `₹ ${legEx.finalAward.amount} L`],
          ['Award Compliance Due', esc(legEx.finalAward.complianceDate)],
          ['Pay & Recover Flag', esc(legEx.finalAward.payAndRecover)],
          ['Appeal Case Reference', esc(c.appealManagement.appealRef)],
          ['Revised Award in Appeal', `₹ ${c.appealManagement.revisedAward} L (+₹ ${c.appealManagement.additionalAward} L)`],
          ['Employee Comp (EC Act)', legEx.employeeComp.isEc ? esc(legEx.employeeComp.caseNo) : 'Not applicable']
        ], 3)}
            <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
              ${legEx.approvalChain.map(a => `<div style="flex:1;min-width:180px;padding:7px 9px;border:1px solid var(--border);border-radius:6px;background:var(--surface-2);font-size:11.5px"><b>${esc(a.level)}</b><div>${esc(a.approver)} · ${badgePill(a.status, a.status === 'Approved' ? '#10b981' : '#f59e0b')}</div></div>`).join('')}
            </div>`
      })}

        ${TP.ui.accordion({
        id: 'acc-wb-legal-docs',
        title: 'Legal Notices & Court Documents',
        sub: 'Petition, summons, written statements & award decree copies',
        icon: 'file',
        badge: badgePill(`${courtDocs.length} records`, '#2563eb'),
        actions: `<button type="button" class="btn sm" data-drawer-open="documents">Open Panel</button>`,
        open: false,
        body: courtDocs.map(d => `<div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;padding:5px 0;border-bottom:1px dashed var(--border)"><div><b>${esc(d.name)}</b><br><small style="color:var(--muted)">${esc(d.uploadedBy)} · ${esc(d.uploadDate)}</small></div>${badgePill(d.status, d.status === 'Verified' ? '#10b981' : '#f59e0b')}</div>`).join('') || '<div style="font-size:12px;color:var(--muted)">No court filings recorded yet.</div>'
      })}`;
    };

    const buildWorkbenchHtml = (c) => {
      const m = getClaimModel(c);
      const tab = (TP.ctx && TP.ctx.wbTab) || 'overview';

      const tabHtml = tab === 'insights' ? renderTabInsights(m)
        : tab === 'liability' ? renderTabLiability(m)
          : tab === 'legal' ? renderTabLegal(m)
            : renderTabOverview(m);

      return `
        <div class="cd-shell">
          <!-- Top Compact Claim Summary Area + Right-Side Panel Triggers -->
          <section class="cd-header-card">
            <div class="cd-header-top">
              <div class="cd-header-id">
                <span style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase">Active Claim</span>
                <div class="cd-claim-dd" id="wb-claim-picker" data-value="${esc(c.slug)}">
                  <button type="button" class="cd-claim-dd-trigger" id="wb-claim-dd-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="Select active claim">
                    <span class="cd-claim-dd-val"><b class="mono">${esc(c.id)}</b> &middot; ${esc(c.insured)}</span>
                    <span class="cd-claim-dd-arrow">${icon('chevronDown', 13)}</span>
                  </button>
                  <div class="cd-claim-dd-panel" id="wb-claim-dd-panel" role="listbox" aria-label="Searchable active claim list">
                    <div class="cd-claim-dd-search">
                      <span class="cd-claim-dd-search-ico">${icon('search', 13)}</span>
                      <input type="text" id="wb-claim-search-input" class="cd-claim-dd-input" placeholder="Search by TP Claim Number or Insured Name..." autocomplete="off">
                    </div>
                    <div class="cd-claim-dd-list" id="wb-claim-dd-list">
                      ${renderClaimPickerResults('', c.slug)}
                    </div>
                  </div>
                </div>
                ${TP.statusChip(c.status)}
                ${TP.chip('Stage: ' + c.stage, '#2563eb')}
                ${TP.slaChip(c, p.slug)}
              </div>
              <div class="cd-drawer-triggers">
                <button type="button" class="cd-trigger-btn" data-drawer-open="interactions">
                  ${icon('mail', 13)} <span>Interactions</span>
                  <span class="cd-trigger-cnt">${m.comms.letters.length + m.interactionsLog.length}</span>
                </button>
                <button type="button" class="cd-trigger-btn" data-drawer-open="documents">
                  ${icon('folder', 13)} <span>View Documents</span>
                  <span class="cd-trigger-cnt">${m.docs.length}</span>
                </button>
                <button type="button" class="cd-trigger-btn" data-drawer-open="activity">
                  ${icon('activity', 13)} <span>Activity</span>
                  <span class="cd-trigger-cnt">${(c.internalNotes || []).length + m.timelineEvents.length}</span>
                </button>
                <a class="btn sm primary" href="#/p/${p.slug}/claim/${c.slug}">Open 360&deg; ${icon('arrowRight', 12)}</a>
              </div>
            </div>
            <div class="cd-meta-grid">
              <div class="cd-meta-item"><span class="cd-meta-lbl">TP Claim Number</span><span class="cd-meta-val mono">${esc(c.id)}</span></div>
              <div class="cd-meta-item"><span class="cd-meta-lbl">Insured Name</span><span class="cd-meta-val" title="${esc(c.insured)}">${esc(c.insured)}</span></div>
              <div class="cd-meta-item"><span class="cd-meta-lbl">Third-Party Claimant</span><span class="cd-meta-val" title="${esc(c.claimant)}">${esc(c.claimant)}</span></div>
              <div class="cd-meta-item"><span class="cd-meta-lbl">Vehicle Reg. No.</span><span class="cd-meta-val mono">${esc(c.vehicle)}</span></div>
              <div class="cd-meta-item"><span class="cd-meta-lbl">Make / Claim Type</span><span class="cd-meta-val">${esc(c.makeModel || c.type)}</span></div>
              <div class="cd-meta-item"><span class="cd-meta-lbl">Accident Date</span><span class="cd-meta-val">${TP.fmtDate(c.accDate)}</span></div>
              <div class="cd-meta-item"><span class="cd-meta-lbl">Loss Type</span><span class="cd-meta-val">${esc(c.loss)}</span></div>
              <div class="cd-meta-item"><span class="cd-meta-lbl">Reserve Amount</span><span class="cd-meta-val" style="color:var(--primary)">${TP.fmtLakh(c.reserve)}</span></div>
              <div class="cd-meta-item"><span class="cd-meta-lbl">Policy Status</span><span class="cd-meta-val" style="color:${m.policyStatusTone}">${esc(m.policyStatusText)}</span></div>
              <div class="cd-meta-item"><span class="cd-meta-lbl">Policy Number</span><span class="cd-meta-val mono">${esc(c.policy)}</span></div>
              <div class="cd-meta-item"><span class="cd-meta-lbl">Processing Stage</span><span class="cd-meta-val">${esc(c.stage)} · ${esc(TP.STATUS[c.status].phase)}</span></div>
              <div class="cd-meta-item"><span class="cd-meta-lbl">Tribunal / PS</span><span class="cd-meta-val">${esc(c.litigated ? c.court : c.ps)}</span></div>
            </div>
          </section>

          <!-- Main Horizontal Dashboard Navigation Tabs -->
          <div class="tp-tabs" id="wb-main-tabs" role="tablist">
            <button type="button" class="tp-tab ${tab === 'overview' ? 'active' : ''}" data-wbtab="overview" role="tab">Overview</button>
            <button type="button" class="tp-tab ${tab === 'insights' ? 'active' : ''}" data-wbtab="insights" role="tab">Claim Insights</button>
            <button type="button" class="tp-tab ${tab === 'liability' ? 'active' : ''}" data-wbtab="liability" role="tab">Liability &amp; Quantum</button>
            <button type="button" class="tp-tab ${tab === 'legal' ? 'active' : ''}" data-wbtab="legal" role="tab">Legal &amp; Litigation</button>
          </div>

          <!-- Active Tab Body -->
          <div id="wb-tab-body" style="display:flex;flex-direction:column;gap:10px">
            ${tabHtml}
          </div>
        </div>
      `;
    };

    const renderWorkbench = (root) => {
      const c = resolveActiveClaim();
      root.innerHTML = buildWorkbenchHtml(c);
      bindWorkbenchEvents(root, c);
    };

    const openSlideOutPanel = (mode, activitySubTab, root) => {
      const c = resolveActiveClaim();
      const m = getClaimModel(c);
      const actTab = activitySubTab || 'remarks';

      const drawerTitle = mode === 'interactions' ? 'Interactions & Communications'
        : mode === 'documents' ? 'Claim Documents Vault'
          : 'Activity & Remarks';

      const switchBar = `
        <div class="wb-drawer-switch">
          <button type="button" class="btn sm ${mode === 'interactions' ? 'primary' : ''}" data-drawer-switch="interactions">Interactions</button>
          <button type="button" class="btn sm ${mode === 'documents' ? 'primary' : ''}" data-drawer-switch="documents">Docs</button>
          <button type="button" class="btn sm ${mode === 'activity' ? 'primary' : ''}" data-drawer-switch="activity">Activity</button>
        </div>`;

      let bodyHtml = '';

      if (mode === 'activity') {
        const notes = (c.internalNotes || []).slice();
        const latestTimeline = m.timelineEvents.slice().sort((a, b) => new Date(b.t) - new Date(a.t));
        bodyHtml = `
          <div class="wb-drawer-tabs" id="wb-act-subtabs" style="margin:-20px -22px 14px">
            <button type="button" class="wb-drawer-tab ${actTab === 'remarks' ? 'active' : ''}" data-act-tab="remarks">Remarks (${notes.length})</button>
            <button type="button" class="wb-drawer-tab ${actTab === 'timeline' ? 'active' : ''}" data-act-tab="timeline">Timeline (${latestTimeline.length})</button>
          </div>

          <div id="wb-pane-remarks" style="${actTab === 'remarks' ? '' : 'display:none'}">
            <div style="border:1px solid var(--border);border-radius:8px;padding:10px;background:var(--surface-2);margin-bottom:12px">
              <div style="font-size:11.5px;font-weight:700;margin-bottom:6px;color:var(--text)">Add Remark</div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px">
                <select id="wb-remark-cat" class="select sm" style="font-size:11.5px">
                  <option value="Handler Note">Handler Note</option>
                  <option value="DoA Review">DoA Review</option>
                  <option value="Investigator Follow-up">Investigator Follow-up</option>
                  <option value="Legal Counsel Note">Legal Counsel Note</option>
                  <option value="Settlement Update">Settlement Update</option>
                </select>
                <select id="wb-remark-vis" class="select sm" style="font-size:11.5px">
                  <option value="Internal">Internal</option>
                  <option value="Restricted">Restricted</option>
                </select>
              </div>
              <textarea id="wb-remark-txt" rows="2" class="input full" style="width:100%;box-sizing:border-box;font-size:12px;padding:6px 8px" placeholder="Enter claim remark or processing observation..."></textarea>
              <div style="display:flex;justify-content:flex-end;margin-top:6px">
                <button type="button" class="btn sm primary" id="wb-btn-add-remark">${icon('plus', 12)} Add Remark</button>
              </div>
            </div>
            <div>
              ${notes.map(n => `
                <div class="wb-remark-card">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px">
                    <span class="chip blue" style="font-size:10px">${esc(n.category)}</span>
                    <span class="mono" style="font-size:10px;color:var(--muted)">${esc(n.date)}</span>
                  </div>
                  <div style="font-size:12px;color:var(--text);line-height:1.45;margin-bottom:4px">${esc(n.text)}</div>
                  <div style="font-size:10.5px;color:var(--muted)"><b>${esc(n.author)}</b> · ${esc(n.visibility || 'Internal')}</div>
                </div>`).join('') || '<div class="empty">No remarks added yet.</div>'}
            </div>
          </div>

          <div id="wb-pane-timeline" style="${actTab === 'timeline' ? '' : 'display:none'}">
            <div style="padding-top:4px">
              ${latestTimeline.map(ev => `
                <div class="wb-timeline-item">
                  <span class="wb-timeline-dot"></span>
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:2px">
                    <span style="font-size:11px;font-weight:700;color:var(--text)">${esc(ev.actor)}</span>
                    <span class="mono" style="font-size:10px;color:var(--muted)">${TP.fmtDate(new Date(ev.t))}</span>
                  </div>
                  <div style="font-size:11.5px;color:var(--text-2);line-height:1.4">${esc(ev.text)}</div>
                </div>`).join('')}
            </div>
          </div>`;
      } else if (mode === 'interactions') {
        bodyHtml = `
          <div style="border:1px solid var(--border);border-radius:8px;padding:10px;background:var(--surface-2);margin-bottom:12px">
            <div style="font-size:11.5px;font-weight:700;margin-bottom:6px">Log New Interaction</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px">
              <select id="wb-comm-chan" class="select sm" style="font-size:11.5px">
                <option value="Telephone">Telephone</option>
                <option value="Email">Email</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Speed Post">Speed Post</option>
              </select>
              <select id="wb-comm-party" class="select sm" style="font-size:11.5px">
                <option value="Claimant">Claimant</option>
                <option value="Advocate">Advocate</option>
                <option value="Investigator">Investigator</option>
                <option value="Insured Owner">Insured Owner</option>
              </select>
            </div>
            <textarea id="wb-comm-txt" rows="2" class="input full" style="width:100%;box-sizing:border-box;font-size:12px;padding:6px 8px" placeholder="Summary of call, notice, or follow-up..."></textarea>
            <div style="display:flex;justify-content:flex-end;margin-top:6px">
              <button type="button" class="btn sm primary" id="wb-btn-add-comm">${icon('send', 12)} Log Interaction</button>
            </div>
          </div>
          <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;margin-bottom:6px">Formal Notices &amp; Letters (${m.comms.letters.length})</div>
          ${m.comms.letters.map(l => `
            <div class="wb-comm-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:3px">
                <b style="font-size:12px">${esc(l.type)}</b>
                <span class="chip green" style="font-size:10px">${esc(l.status)}</span>
              </div>
              <div style="font-size:11px;color:var(--muted)">To: ${esc(l.to)} · Sent: ${esc(l.sent)}</div>
            </div>`).join('')}
          <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;margin:10px 0 6px">Communication History (${m.interactionsLog.length})</div>
          ${m.interactionsLog.map(l => `
            <div class="wb-comm-card">
              <div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--muted);margin-bottom:3px">
                <span><b>${esc(l.channel)}</b> (${esc(l.dir)}) · ${esc(l.party)}</span>
                <span class="mono">${esc(l.date)}</span>
              </div>
              <div style="font-size:11.5px;color:var(--text)">${esc(l.summary)}</div>
            </div>`).join('')}`;
      } else if (mode === 'documents') {
        bodyHtml = `
          <div style="border:1px solid var(--border);border-radius:8px;padding:10px;background:var(--surface-2);margin-bottom:12px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <span style="font-size:11.5px;font-weight:700">Upload Document (${m.verifiedDocs}/${m.docs.length} Verified)</span>
              ${m.unreadableDocs > 0 ? `<span class="chip red" style="font-size:10px">${m.unreadableDocs} Unreadable</span>` : ''}
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px">
              <input type="text" id="wb-doc-name" class="input sm" style="font-size:11.5px" placeholder="Document title (e.g. Final CS)">
              <select id="wb-doc-cat" class="select sm" style="font-size:11.5px">
                <option value="Police Records">Police Records</option>
                <option value="Medical Records">Medical Records</option>
                <option value="Petition">Petition / Summons</option>
                <option value="Written Statement">Written Statement</option>
                <option value="Identity & Bank">Identity &amp; Bank</option>
              </select>
            </div>
            <div style="display:flex;gap:6px">
              <input type="text" id="wb-doc-rem" class="input sm" style="flex:1;font-size:11.5px" placeholder="Verification note...">
              <button type="button" class="btn sm primary" id="wb-btn-upload-doc">${icon('upload', 12)} Add</button>
            </div>
          </div>
          ${m.docs.map(d => `
            <div class="wb-doc-card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;margin-bottom:4px">
                <div>
                  <b style="font-size:12px;color:var(--text)">${esc(d.name)}</b>
                  <div style="font-size:10.5px;color:var(--muted)">${esc(d.category)} · ${esc(d.size)} · By ${esc(d.uploadedBy)} (${esc(d.uploadDate)})</div>
                </div>
                <span class="chip ${d.status === 'Verified' ? 'green' : d.status === 'Unreadable' ? 'red' : 'amber'}" style="font-size:10px">${esc(d.status)}</span>
              </div>
              <div style="font-size:11px;color:var(--text-2);margin-bottom:6px">${esc(d.remarks || '—')}</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                ${d.status !== 'Verified' ? `<button type="button" class="btn sm" data-wb-verify="${esc(d.id)}">${icon('check', 11)} Verify</button>` : ''}
                ${d.status !== 'Unreadable' ? `<button type="button" class="btn sm" data-wb-unread="${esc(d.id)}">Flag Unreadable</button>` : ''}
                <button type="button" class="btn sm" data-wb-preview="${esc(d.id)}">${icon('eye', 11)} Preview &amp; Annotate</button>
              </div>
              <div id="wb-doc-prev-${esc(d.id)}" style="display:none;margin-top:8px;padding:8px;border:1px solid var(--border);border-radius:6px;background:var(--surface-2);font-size:11px">
                <div><b>File:</b> <span class="mono">${esc(d.file || d.name)}</span> · Verified By: ${esc(d.verifiedBy || 'Pending')}</div>
                ${(d.annotations && d.annotations.length) ? `<div style="margin-top:4px">${d.annotations.map(a => `<div style="color:var(--primary)">• ${esc(a.text)} <span style="color:var(--muted)">(${esc(a.author)})</span></div>`).join('')}</div>` : '<div style="margin-top:4px;color:var(--muted)">No annotations recorded.</div>'}
                <div style="display:flex;gap:4px;margin-top:6px">
                  <input type="text" class="input sm" id="wb-doc-ann-${esc(d.id)}" style="flex:1;font-size:11px" placeholder="Add review annotation...">
                  <button type="button" class="btn sm primary" data-wb-add-ann="${esc(d.id)}">Save</button>
                </div>
              </div>
            </div>`).join('')}`;
      }

      TP.openDrawer(`
        <div class="drawer-h">
          <div class="grow" style="min-width:0">
            <h3 style="margin:0;font-size:14px;font-weight:700">${esc(drawerTitle)}</h3>
            <div style="font-size:11px;color:var(--muted)" class="mono">${esc(c.id)} · ${esc(c.claimant)}</div>
          </div>
          ${switchBar}
          <button type="button" class="icon-btn" id="wb-drawer-close" aria-label="Close panel">${icon('x', 18)}</button>
        </div>
        <div class="drawer-b">${bodyHtml}</div>
      `);

      const drawer = document.getElementById('drawer');
      if (!drawer) return;
      const closeBtn = drawer.querySelector('#wb-drawer-close');
      if (closeBtn) closeBtn.onclick = TP.closeAll;

      drawer.querySelectorAll('[data-drawer-switch]').forEach(b => {
        b.onclick = () => openSlideOutPanel(b.dataset.drawerSwitch, 'remarks', root);
      });

      drawer.querySelectorAll('[data-act-tab]').forEach(b => {
        b.onclick = () => openSlideOutPanel('activity', b.dataset.actTab, root);
      });

      const addRemarkBtn = drawer.querySelector('#wb-btn-add-remark');
      if (addRemarkBtn) {
        addRemarkBtn.onclick = () => {
          const txt = (drawer.querySelector('#wb-remark-txt')?.value || '').trim();
          if (!txt) { TP.toast('Please enter remark text before adding', 'alert'); return; }
          const cat = drawer.querySelector('#wb-remark-cat')?.value || 'Handler Note';
          const vis = drawer.querySelector('#wb-remark-vis')?.value || 'Internal';
          const nowStr = TP.fmtDate(new Date()) + ' ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
          c.internalNotes = c.internalNotes || [];
          c.internalNotes.push({
            id: 'NOTE-' + String(c.internalNotes.length + 1).padStart(2, '0'),
            category: cat,
            text: txt,
            author: `${p.user.name} (${p.name})`,
            date: nowStr,
            visibility: vis
          });
          c.extra = c.extra || [];
          c.extra.push({ t: new Date(), s: c.status, actor: p.user.name, text: `Remark added [${cat}]: ${txt}` });
          TP.toast('Remark added to claim record', 'check');
          renderWorkbench(root);
          openSlideOutPanel('activity', 'remarks', root);
        };
      }

      const addCommBtn = drawer.querySelector('#wb-btn-add-comm');
      if (addCommBtn) {
        addCommBtn.onclick = () => {
          const txt = (drawer.querySelector('#wb-comm-txt')?.value || '').trim();
          if (!txt) { TP.toast('Enter interaction summary first', 'alert'); return; }
          const channel = drawer.querySelector('#wb-comm-chan')?.value || 'Telephone';
          const party = drawer.querySelector('#wb-comm-party')?.value || 'Claimant';
          c.wbCommLog = c.wbCommLog || [];
          c.wbCommLog.unshift({
            date: TP.fmtDate(new Date()),
            channel,
            dir: 'Outbound',
            party,
            summary: txt
          });
          c.extra = c.extra || [];
          c.extra.push({ t: new Date(), s: c.status, actor: p.user.name, text: `Interaction logged (${channel} with ${party}): ${txt}` });
          TP.toast('Interaction logged successfully', 'check');
          renderWorkbench(root);
          openSlideOutPanel('interactions', null, root);
        };
      }

      const upDocBtn = drawer.querySelector('#wb-btn-upload-doc');
      if (upDocBtn) {
        upDocBtn.onclick = () => {
          const name = (drawer.querySelector('#wb-doc-name')?.value || '').trim();
          if (!name) { TP.toast('Enter a document title to upload', 'alert'); return; }
          const cat = drawer.querySelector('#wb-doc-cat')?.value || 'Police Records';
          const rem = (drawer.querySelector('#wb-doc-rem')?.value || '').trim() || 'Uploaded via Claims Handler Workbench';
          c.allDocuments = c.allDocuments || [];
          c.allDocuments.unshift({
            id: 'DOC-' + String(c.allDocuments.length + 1).padStart(2, '0'),
            name,
            category: cat,
            uploadedBy: p.user.name,
            uploadDate: TP.fmtDate(new Date()),
            size: '1.2 MB',
            file: name.replace(/\W+/g, '_') + '.pdf',
            status: 'Verified',
            verifiedBy: p.user.name,
            remarks: rem,
            annotations: []
          });
          c.extra = c.extra || [];
          c.extra.push({ t: new Date(), s: c.status, actor: p.user.name, text: `Uploaded document: ${name} (${cat})` });
          TP.toast(`Document "${name}" uploaded`, 'check');
          renderWorkbench(root);
          openSlideOutPanel('documents', null, root);
        };
      }

      drawer.querySelectorAll('[data-wb-verify]').forEach(btn => {
        btn.onclick = () => {
          const doc = (c.allDocuments || []).find(d => d.id === btn.dataset.wbVerify);
          if (doc) {
            doc.status = 'Verified';
            doc.verifiedBy = p.user.name;
            c.extra.push({ t: new Date(), s: c.status, actor: p.user.name, text: `Verified document: ${doc.name}` });
            TP.toast(`Document "${doc.name}" verified`, 'check');
            renderWorkbench(root);
            openSlideOutPanel('documents', null, root);
          }
        };
      });

      drawer.querySelectorAll('[data-wb-unread]').forEach(btn => {
        btn.onclick = () => {
          const doc = (c.allDocuments || []).find(d => d.id === btn.dataset.wbUnread);
          if (doc) {
            doc.status = 'Unreadable';
            TP.toast(`Document "${doc.name}" flagged unreadable`, 'alert');
            renderWorkbench(root);
            openSlideOutPanel('documents', null, root);
          }
        };
      });

      drawer.querySelectorAll('[data-wb-preview]').forEach(btn => {
        btn.onclick = () => {
          const box = drawer.querySelector('#wb-doc-prev-' + btn.dataset.wbPreview);
          if (box) box.style.display = box.style.display === 'none' ? 'block' : 'none';
        };
      });

      drawer.querySelectorAll('[data-wb-add-ann]').forEach(btn => {
        btn.onclick = () => {
          const id = btn.dataset.wbAddAnn;
          const doc = (c.allDocuments || []).find(d => d.id === id);
          const inp = drawer.querySelector('#wb-doc-ann-' + id);
          const txt = (inp && inp.value || '').trim();
          if (doc && txt) {
            doc.annotations = doc.annotations || [];
            doc.annotations.push({ text: txt, author: p.user.name, date: TP.fmtDate(new Date()) });
            TP.toast('Annotation added', 'check');
            openSlideOutPanel('documents', null, root);
            const reopenBox = document.getElementById('wb-doc-prev-' + id);
            if (reopenBox) reopenBox.style.display = 'block';
          }
        };
      });
    };

    const bindWorkbenchEvents = (root, c) => {
      const pickerWrap = root.querySelector('#wb-claim-picker');
      const pickerBtn = root.querySelector('#wb-claim-dd-btn');
      const searchInput = root.querySelector('#wb-claim-search-input');
      const listEl = root.querySelector('#wb-claim-dd-list');

      const closePicker = () => {
        if (!pickerWrap || !pickerBtn) return;
        pickerWrap.classList.remove('open');
        pickerBtn.setAttribute('aria-expanded', 'false');
      };

      const bindResultClicks = () => {
        if (!listEl) return;
        listEl.querySelectorAll('[data-claim-slug]').forEach(opt => {
          opt.addEventListener('click', (e) => {
            e.stopPropagation();
            const slug = opt.dataset.claimSlug;
            closePicker();
            if (TP.ctx) TP.ctx.activeClaimSlug = slug;
            renderWorkbench(root);
          });
        });
      };

      if (pickerWrap && pickerBtn) {
        pickerBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const isOpen = pickerWrap.classList.toggle('open');
          pickerBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
          if (isOpen) {
            if (searchInput) {
              searchInput.value = '';
              if (listEl) {
                listEl.innerHTML = renderClaimPickerResults('', c.slug);
                bindResultClicks();
              }
              setTimeout(() => searchInput.focus(), 0);
            }
          }
        });
      }

      if (searchInput && listEl) {
        searchInput.addEventListener('click', (e) => e.stopPropagation());
        searchInput.addEventListener('input', () => {
          listEl.innerHTML = renderClaimPickerResults(searchInput.value, c.slug);
          bindResultClicks();
        });
        searchInput.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') {
            closePicker();
            pickerBtn && pickerBtn.focus();
          }
        });
      }

      bindResultClicks();

      if (TP._wbOutsideClickHandler) {
        document.removeEventListener('click', TP._wbOutsideClickHandler);
      }
      TP._wbOutsideClickHandler = (e) => {
        if (pickerWrap && !pickerWrap.contains(e.target)) {
          closePicker();
        }
      };
      document.addEventListener('click', TP._wbOutsideClickHandler);

      root.querySelectorAll('[data-wbtab]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (TP.ctx) TP.ctx.wbTab = btn.dataset.wbtab;
          renderWorkbench(root);
        });
      });

      root.querySelectorAll('[data-ci-toggle]').forEach(head => {
        const toggleCard = () => {
          const card = head.closest('.ci-card');
          if (!card) return;
          const expanded = card.classList.toggle('expanded');
          head.setAttribute('aria-expanded', expanded ? 'true' : 'false');
        };
        head.addEventListener('click', toggleCard);
        head.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleCard();
          }
        });
      });

      root.querySelectorAll('[data-drawer-open]').forEach(btn => {
        btn.addEventListener('click', () => {
          openSlideOutPanel(btn.dataset.drawerOpen, 'remarks', root);
        });
      });
    };

    // Initial render container (rendered eagerly so initial HTML contains complete dashboard)
    const initialClaim = resolveActiveClaim();
    const html = `<div id="wb-workbench-root">${buildWorkbenchHtml(initialClaim)}</div>`;
    const after = (root) => {
      const mount = root ? (root.querySelector('#wb-workbench-root') || root) : null;
      if (mount) bindWorkbenchEvents(mount, resolveActiveClaim());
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

${TP.ui.accordion({
      id: 'acc-gen-analytics',
      title: 'Portfolio Analytics & Trends',
      sub: 'Lifecycle stage breakdown, monthly registration trend & loss type distribution',
      icon: 'chart',
      open: true,
      body: `
    <div class="grid g3" style="margin-bottom:0">
      <section class="card" style="box-shadow:none;background:var(--surface-2)"><div class="card-h"><div class="grow"><h3>${p.byStage ? 'Claims by Stage' : 'Claims by Status'}</h3><p>${p.byStage ? 'Current status of claims in the lifecycle' : 'Where your queue sits right now'}</p></div>
        <div class="seg" id="mode"><button class="on" data-m="bar">Bar</button><button data-m="pie">Pie</button><button data-m="donut">Donut</button></div></div>
        <div class="chart-area" id="stage-chart">${TP.charts.bar(stageItems)}</div></section>

      <section class="card" style="box-shadow:none;background:var(--surface-2)"><div class="card-h"><div class="grow"><h3>Claim Trend</h3><p>Claims registered per month</p></div>
        <select class="select" id="range"><option value="3">Last 3 Months</option><option value="6" selected>Last 6 Months</option><option value="12">Last 12 Months</option></select></div>
        <div class="chart-area" id="trend-chart"></div></section>

      <section class="card" style="box-shadow:none;background:var(--surface-2)"><div class="card-h"><div class="grow"><h3>Claims Distribution</h3></div></div>
        <div class="dist"><div class="chart-area">${TP.charts.donutSvg(dist, num(total), 'Total Claims')}</div><div class="legend">${TP.charts.legendRows(dist, true)}</div></div></section>
    </div>`
    })}

${TP.ui.accordion({
      id: 'acc-gen-sla',
      title: 'SLA Compliance, TAT & Urgent Alerts',
      sub: 'Statutory & internal turnaround monitoring and immediate SLA exceptions',
      icon: 'clock',
      badge: `<span class="pill green" style="font-size:10px">${compl}% Compliant</span>`,
      open: true,
      body: `
    <div class="grid g3" style="margin-bottom:0">
      <section class="card" style="box-shadow:none;background:var(--surface-2)"><div class="card-h"><div class="grow"><h3>SLA Compliance & Monitoring</h3><p>Motor Third Party Statutory & Internal SLAs</p></div><span class="pill green">${compl}% Compliant</span></div>
        <div class="sla-bar"><span style="width:${g}%;background:#10b981"></span><span style="width:${a}%;background:#f59e0b"></span><span style="width:${r}%;background:#ef4444"></span></div>
        <div class="sla-legend"><span><i style="--c:#10b981"></i><b>${num(nG)}</b>On track</span><span><i style="--c:#f59e0b"></i><b>${num(nA)}</b>At risk</span><span><i style="--c:#ef4444"></i><b>${num(nR)}</b>Breached</span></div>
        <div class="sla-rows"><div class="tat-row" style="margin:0"><div class="t"><span>Statutory (IRDAI / MV Act)</span><b>${(+compl + 1.4).toFixed(1)}%</b></div><div class="bar"><i style="width:${Math.min(100, +compl + 1.4)}%"></i></div></div>
        <div class="tat-row" style="margin:0"><div class="t"><span>Internal TAT</span><b>${(+compl - 1.8).toFixed(1)}%</b></div><div class="bar"><i style="width:${+compl - 1.8}%;--c:#2563eb"></i></div></div></div></section>

      <section class="card" style="box-shadow:none;background:var(--surface-2)"><div class="card-h"><div class="grow"><h3>TAT Analysis (Turnaround Time)</h3><p>Average resolution speeds by lifecycle phase</p></div><span class="pill blue">Avg: ${avg}</span></div>${tatHtml}</section>

      <section class="card" style="box-shadow:none;background:var(--surface-2)"><div class="card-h"><div class="grow"><h3>SLA & TAT Alerts</h3><p>Action required on critical Third Party claims</p></div><span class="pill red">${urgent} Urgent</span></div>
        <div class="alerts">${al.map(x => `<a class="alert" href="#/p/${p.slug}/claim/${x.c.slug}"><div class="a-t"><b>${x.c.id}</b><span class="pill ${x.s.d <= 1 ? 'red' : 'amber'}" style="font-size:11px;padding:2px 8px">${x.s.d <= 1 ? x.s.label : '48h SLA'}</span></div><p>${esc(x.text)}</p></a>`).join('') || '<div class="empty">No active alerts 🎉</div>'}</div></section>
    </div>`
    })}

${TP.ui.accordion({
      id: 'acc-gen-scope',
      title: `${w.title} & Requirement Scope`,
      sub: w.sub,
      icon: 'briefcase',
      open: false,
      body: `
    <div class="grid g-wide" style="margin-bottom:0">
      <section class="card" style="box-shadow:none;background:var(--surface-2)"><div class="card-h"><div class="grow"><h3>Your Requirement Scope</h3><p>From the TP Claims Requirement Catalogue</p></div></div>
        <div class="mini-stat"><div><b>${caps.length}</b><span>In scope</span></div><div><b>${prim.length}</b><span>Primary owner</span></div><div><b>${caps.filter(c => c.tl === 'Day 1').length}</b><span>Day-1 go-live</span></div></div>
        <div style="display:flex;gap:6px;margin-bottom:14px;flex-wrap:wrap">${clsItems.map(c => `<span class="chip dot" style="--c:${c.color}">${c.label} · ${c.value}</span>`).join('')}</div>
        ${topLc.map(([n, v]) => `<div class="tat-row"><div class="t"><span style="font-size:13px">${esc(n)}</span><b>${v}</b></div><div class="bar" style="height:7px"><i style="width:${v / maxLc * 100}%;--c:#2563eb"></i></div></div>`).join('')}</section>
      <section class="card" style="box-shadow:none;background:var(--surface-2)"><div class="card-h"><div class="grow"><h3>${w.title}</h3><p>${w.sub}</p></div>${w.link ? `<a class="btn sm" href="#/p/${p.slug}/${w.link[1]}">${w.link[0]} ${icon('arrowRight', 14)}</a>` : ''}</div><div class="list">${w.body || '<div class="empty">Nothing here yet</div>'}</div></section>
    </div>`
    })}`;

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
