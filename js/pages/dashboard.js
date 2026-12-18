/* ============================================================
   Persona dashboard (Motor TP Claims – Command Centre)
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
      const L = (typeof TP.reportsOf === 'function' ? TP.reportsOf(p) : (window.TP_CAPS || []).filter(r => r[1] === 'MIS & Reporting')).slice(0, 6);
      return { title: 'Scheduled MIS Reports', sub: 'From the MIS & Reporting catalogue', link: L.length ? ['All reports', 'reports'] : null, body: L.map(r => `<div class="li"><div class="ico-tile" style="--c:#06b6d4">${icon('chart', 18)}</div><div class="grow"><b>${esc(r[2])}</b><small>${esc(r[3])}</small></div><button class="btn sm" disabled title="Coming soon" style="opacity:0.65;cursor:not-allowed">Coming soon</button></div>`).join('') };
    }
  };

  /* ---- Shared Monthly Productivity & SVG Trend Helper ---- */
  TP.computeMonthlyProductivity = (claimsList) => {
    const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const baseDate = TP.today instanceof Date ? TP.today : new Date();
    const isClosed = (c) => c.status === 'closed' || c.status === 'paid' || c.status === 'repudiated' || c.stage === 'Archive';
    const buckets = [];
    for (let i = 5; i >= 0; i--) {
      const mDate = new Date(baseDate.getFullYear(), baseDate.getMonth() - i, 1);
      buckets.push({
        key: `${mDate.getFullYear()}-${mDate.getMonth()}`,
        label: MONTHS_SHORT[mDate.getMonth()],
        handled: 0,
        closed: 0
      });
    }
    const list = claimsList || [];
    list.forEach((c, idx) => {
      const age = typeof c.ageDays === 'number' ? c.ageDays : ((TP.hash ? TP.hash(c.id || String(idx)) : idx) % 165);
      const monthsAgo = Math.min(5, Math.max(0, Math.floor((age % 180) / 30)));
      const b = buckets[5 - monthsAgo];
      if (b) {
        b.handled++;
        if (isClosed(c)) b.closed++;
      }
    });
    return buckets;
  };

  TP.renderMonthlyTrendChart = (buckets, opts) => {
    opts = opts || {};
    const primaryLbl = opts.primary || 'Handled';
    const secondaryLbl = opts.secondary || 'Closed';
    const maxVal = Math.max(4, ...buckets.map(b => Math.max(b.handled, b.closed)));
    const W = 420, H = 185, L = 34, R = 14, T = 16, B = 28;
    const iw = W - L - R, ih = H - T - B;
    const step = iw / Math.max(buckets.length, 1);
    const barW = Math.min(18, Math.floor(step * 0.28));
    let svg = '';
    for (let g = 0; g <= 4; g++) {
      const val = Math.round((maxVal * g) / 4);
      const y = T + ih - (g / 4) * ih;
      svg += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="${g ? '3 3' : ''}"/>`;
      svg += `<text x="${L - 6}" y="${y + 3}" text-anchor="end" font-size="10" fill="#64748b">${val}</text>`;
    }
    buckets.forEach((b, i) => {
      const cx = L + step * i + step / 2;
      const h1 = (b.handled / maxVal) * ih;
      const h2 = (b.closed / maxVal) * ih;
      const y1 = T + ih - h1;
      const y2 = T + ih - h2;
      svg += `<rect x="${cx - barW - 2}" y="${y1}" width="${barW}" height="${Math.max(h1, 2)}" rx="3" fill="#2563eb"><title>${esc(b.label)} ${esc(primaryLbl)}: ${num(b.handled)}</title></rect>`;
      svg += `<rect x="${cx + 2}" y="${y2}" width="${barW}" height="${Math.max(h2, 2)}" rx="3" fill="#10b981"><title>${esc(b.label)} ${esc(secondaryLbl)}: ${num(b.closed)}</title></rect>`;
      svg += `<text x="${cx}" y="${H - 8}" text-anchor="middle" font-size="10.5" fill="#475569">${esc(b.label)}</text>`;
    });
    return `
      <div class="cc-trend-wrap">
        <svg viewBox="0 0 ${W} ${H}" class="cc-trend-svg" role="img" aria-label="Monthly productivity trend">${svg}</svg>
        <div class="cc-trend-legend">
          <span><i style="background:#2563eb"></i>${esc(primaryLbl)}</span>
          <span><i style="background:#10b981"></i>${esc(secondaryLbl)}</span>
        </div>
      </div>`;
  };

  /* ---- Claims Handler Dashboard: My Dashboard & My Performance ---- */
  function renderClaimsCommandCentre(p) {
    TP._ccState = TP._ccState || { mode: 'my', period: 'all' };
    if (TP._ccState.mode === 'overall') TP._ccState.mode = 'performance';
    const scopeAll = TP.scopeOf(p);
    const ownerFn = (c) => (typeof TP.ownerOf === 'function' ? TP.ownerOf(c, p) : c.handler);
    const myClaims = scopeAll.filter(c => ownerFn(c) === p.user.name);
    const teamClaims = scopeAll;

    const prioOrder = { Critical: 0, High: 1, Medium: 2, Low: 3 };
    const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const STAGE_COLORS = {
      Intimation: '#2563eb',
      Validation: '#0ea5e9',
      Investigation: '#8b5cf6',
      Legal: '#f59e0b',
      Settlement: '#10b981',
      Closure: '#cbd5e1'
    };

    const parseAnyDate = (s) => {
      if (!s) return null;
      if (s instanceof Date) return isNaN(s.getTime()) ? null : s;
      const m = String(s).match(/^(\d{2})-(\d{2})-(\d{4})$/);
      if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
      const d = new Date(String(s).replace(/^Scheduled:\s*/, ''));
      return isNaN(d.getTime()) ? null : d;
    };

    const fmtPrettyDate = (val) => {
      const d = parseAnyDate(val);
      if (!d) return String(val || '—');
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = MONTHS_SHORT[d.getMonth()] || 'Jan';
      const yyyy = d.getFullYear();
      return `${dd} ${mm} ${yyyy}`;
    };

    const fmtLiveStamp = () => {
      const now = new Date();
      const baseDate = TP.today instanceof Date ? TP.today : now;
      const dd = String(baseDate.getDate()).padStart(2, '0');
      const mm = MONTHS_SHORT[baseDate.getMonth()] || 'Dec';
      const yyyy = baseDate.getFullYear();
      let hh = now.getHours();
      const min = String(now.getMinutes()).padStart(2, '0');
      const ampm = hh >= 12 ? 'PM' : 'AM';
      hh = hh % 12 || 12;
      return `${dd} ${mm} ${yyyy}, ${String(hh).padStart(2, '0')}:${min} ${ampm}`;
    };

    // Build personal vs team unified task records (strictly non-overlapping ownership in My Dashboard)
    const buildTasksPool = (mode) => {
      const targetClaims = mode === 'my' ? myClaims : teamClaims;
      const claimIdsSet = new Set(targetClaims.map(c => c.id));
      const baseTasks = (TP.tasks || [])
        .filter(t => mode === 'overall' || claimIdsSet.has(t.claimId))
        .map(t => {
          const slug = t.claimId.replace('/', '-');
          const linked = TP.byId[slug];
          return {
            id: t.id,
            note: t.note,
            claimId: t.claimId,
            slug,
            dueDate: t.dueDate,
            dueObj: parseAnyDate(t.dueDate) || TP.today,
            prio: (linked && linked.priority) || (t.type === 'Court Hearing' ? 'Critical' : 'High'),
            status: t.status || 'Pending',
            type: t.type,
            isStoreTask: true
          };
        });

      const seenClaims = new Set(baseTasks.map(t => t.claimId));
      const extraClaimTasks = targetClaims
        .filter(c => c.pending && !seenClaims.has(c.id))
        .slice(0, mode === 'my' ? 6 : 12)
        .map(c => {
          const na = TP.nextActionOf ? TP.nextActionOf(c) : { action: 'Review claim action', due: TP.fmtDate(TP.addDays(TP.today, c.dueIn || 1)) };
          return {
            id: 'CLM-' + c.slug,
            note: na.action || c.alert || 'Follow up claim action',
            claimId: c.id,
            slug: c.slug,
            dueDate: na.due || TP.fmtDate(TP.today),
            dueObj: parseAnyDate(na.due) || TP.today,
            prio: c.priority || 'Medium',
            status: c._taskDone ? 'Completed' : 'Pending',
            type: c.stage === 'Investigation' ? 'Investigation Deadline' : 'Action Item',
            claimRef: c,
            isStoreTask: false
          };
        });

      return baseTasks.concat(extraClaimTasks).sort((a, b) => {
        const ac = a.status === 'Completed' ? 1 : 0;
        const bc = b.status === 'Completed' ? 1 : 0;
        if (ac !== bc) return ac - bc;
        return (a.dueObj ? a.dueObj.getTime() : 9e15) - (b.dueObj ? b.dueObj.getTime() : 9e15);
      });
    };

    const getModeData = (mode, periodVal) => {
      const pool = mode === 'my' ? myClaims : teamClaims;
      const viewQuery = mode === 'my' ? 'view=my' : 'view=team';
      const openClaims = pool.filter(c => c.status !== 'closed' && c.status !== 'repudiated');
      const allTasksForMode = buildTasksPool(mode);
      const pendingTasksList = allTasksForMode.filter(t => t.status !== 'Completed');

      const overdueList = openClaims.filter(c => TP.sla(c, p.slug).state === 'breached');
      const dueTodayList = openClaims.filter(c => TP.sla(c, p.slug).state === 'today');
      const myOnHoldList = myClaims.filter(c => c.onHold);
      const newIntimations = teamClaims.filter(c => c.status === 'intimated');
      const inProgressStatuses = Object.keys(TP.STATUS).filter(k => !['intimated', 'closed', 'repudiated', 'paid'].includes(k));
      const inProgressList = teamClaims.filter(c => inProgressStatuses.includes(c.status));
      const unassignedList = teamClaims.filter(c => !ownerFn(c));
      const teamOnHoldList = teamClaims.filter(c => c.onHold);

      const kpiCards = mode === 'my' ? [
        {
          id: 'cc-kpi-assigned',
          label: 'My Assigned Claims',
          value: num(pool.length),
          icon: 'file',
          tone: 'blue',
          href: `#/p/${p.slug}/queue?view=my`
        },
        {
          id: 'cc-kpi-tasks',
          label: 'My Pending Tasks',
          value: num(pendingTasksList.length),
          icon: 'checkCircle',
          tone: 'green',
          href: `#/p/${p.slug}/queue?view=tasks`
        },
        {
          id: 'cc-kpi-overdue',
          label: 'Overdue Claims',
          value: num(overdueList.length),
          icon: 'alert',
          tone: 'red',
          href: `#/p/${p.slug}/queue?view=my&sla=breached`
        },
        {
          id: 'cc-kpi-today',
          label: 'Due Today',
          value: num(dueTodayList.length),
          icon: 'calendar',
          tone: 'orange',
          href: `#/p/${p.slug}/queue?view=my&sla=today`
        },
        {
          id: 'cc-kpi-my-hold',
          label: 'My On-Hold Claims',
          value: num(myOnHoldList.length),
          icon: 'pause',
          tone: 'purple',
          href: `#/p/${p.slug}/queue?view=hold`
        }
      ] : [
        {
          id: 'cc-kpi-open',
          label: 'Total Open Claims',
          value: num(openClaims.length),
          icon: 'briefcase',
          tone: 'blue',
          href: `#/p/${p.slug}/queue?view=team`
        },
        {
          id: 'cc-kpi-intimated',
          label: 'New Intimations',
          value: num(newIntimations.length),
          icon: 'inbox',
          tone: 'green',
          href: `#/p/${p.slug}/queue?view=team&status=intimated`
        },
        {
          id: 'cc-kpi-progress',
          label: 'Claims In Progress',
          value: num(inProgressList.length),
          icon: 'activity',
          tone: 'teal',
          href: `#/p/${p.slug}/queue?view=team&stage=Investigation`
        },
        {
          id: 'cc-kpi-unassigned',
          label: 'Unassigned Claims',
          value: num(unassignedList.length),
          icon: 'user',
          tone: 'orange',
          href: `#/p/${p.slug}/queue?view=team`
        },
        {
          id: 'cc-kpi-hold',
          label: 'On-Hold Claims',
          value: num(teamOnHoldList.length),
          icon: 'pause',
          tone: 'purple',
          href: `#/p/${p.slug}/queue?view=hold`
        }
      ];

      // Stage distribution & donut data
      const daysLimit = periodVal === '7' ? 7 : periodVal === '30' ? 30 : periodVal === '90' ? 90 : periodVal === '180' ? 180 : null;
      const stagePool = daysLimit === null ? pool : pool.filter(c => (c.ageDays || 0) <= daysLimit);
      const totalSub = Math.max(stagePool.length, 1);
      const stages = (TP.STAGES || []).map(s => {
        const count = s.key === 'Closure'
          ? stagePool.filter(c => c.stage === 'Closure' || c.stage === 'Archive').length
          : stagePool.filter(c => c.stage === s.key).length;
        return {
          key: s.key,
          label: s.key,
          value: count,
          color: STAGE_COLORS[s.key] || s.color,
          pct: stagePool.length ? Math.round((count / totalSub) * 100) : 0
        };
      });

      // Priority & SLA Watch: top 3 most urgent rows in current scope
      const slaWatchRows = openClaims
        .filter(c => c.dueIn !== null)
        .slice()
        .sort((a, b) => {
          const sa = TP.sla(a, p.slug).d;
          const sb = TP.sla(b, p.slug).d;
          const ua = sa < 0 ? 0 : sa === 0 ? 1 : sa <= 2 ? 2 : 3;
          const ub = sb < 0 ? 0 : sb === 0 ? 1 : sb <= 2 ? 2 : 3;
          if (ua !== ub) return ua - ub;
          const pa = prioOrder[a.priority] ?? 9;
          const pb = prioOrder[b.priority] ?? 9;
          if (pa !== pb) return pa - pb;
          return sa - sb;
        })
        .slice(0, 4);

      // Upcoming Diary scoped strictly to active pool
      const diaryEntries = [];
      pool.filter(c => c.nextHearing || c.hearing).slice(0, 4).forEach(c => {
        const hDate = c.nextHearing || c.hearing;
        diaryEntries.push({
          dateObj: parseAnyDate(hDate) || TP.today,
          dateLabel: fmtPrettyDate(hDate),
          time: '11:00 AM',
          kind: 'MACT Hearing',
          subText: `${c.court || 'MACT Tribunal'} · ${c.id}`,
          claimId: c.id,
          slug: c.slug
        });
      });
      (TP.deadlinesOf ? TP.deadlinesOf() : []).filter(dl => mode === 'overall' || myClaims.some(m => m.id === dl.claim)).slice(0, 3).forEach(dl => {
        diaryEntries.push({
          dateObj: parseAnyDate(dl.due) || TP.addDays(TP.today, dl.days || 1),
          dateLabel: fmtPrettyDate(dl.due),
          time: '05:00 PM',
          kind: 'Document Submission Deadline',
          subText: `${dl.claim} · ${dl.type}`,
          claimId: dl.claim,
          slug: dl.claim.replace('/', '-')
        });
      });
      allTasksForMode.filter(t => t.status !== 'Completed').slice(0, 3).forEach(t => {
        const isInv = t.type === 'Investigation Deadline';
        diaryEntries.push({
          dateObj: t.dueObj || TP.today,
          dateLabel: fmtPrettyDate(t.dueDate),
          time: isInv ? '10:00 AM' : '02:30 PM',
          kind: isInv ? 'Investigator Follow-up' : 'Important Reminder',
          subText: `${t.claimId} · ${t.note}`,
          claimId: t.claimId,
          slug: t.slug
        });
      });
      const upcomingDiary = diaryEntries.sort((a, b) => a.dateObj - b.dateObj).slice(0, 3);

      // Recent Activity scoped cleanly to active pool (4 concise items)
      const actCandidates = [];
      const seenAct = new Set();
      const relTimes = ['2 mins ago', '5 mins ago', '12 mins ago', '18 mins ago'];
      pool.slice(0, 18).forEach(c => {
        const tl = TP.timelineOf ? TP.timelineOf(c) : [];
        const ev = tl[tl.length - 1];
        let text = `Claim ${c.id} updated`;
        let ico = 'file';
        let tone = 'blue';
        if (c.stage === 'Legal' || (ev && /court|mact|legal|petition|hearing/i.test(ev.text))) {
          text = `Legal notice issued for ${c.id}`;
          ico = 'scale';
          tone = 'purple';
        } else if (c.status === 'liability_assessment' || (ev && /liability|assess/i.test(ev.text))) {
          text = `Liability assessed for ${c.id}`;
          ico = 'checkCircle';
          tone = 'green';
        } else if (c.stage === 'Settlement' || (ev && /settlement|offer|paid|award/i.test(ev.text))) {
          text = `Settlement initiated for ${c.id}`;
          ico = 'banknote';
          tone = 'teal';
        } else if (ev && ev.text) {
          text = `${ev.text} · ${c.id}`;
        }
        if (!seenAct.has(c.id)) {
          seenAct.add(c.id);
          const dt = (ev && ev.t) ? new Date(ev.t) : TP.today;
          actCandidates.push({
            claimId: c.id,
            slug: c.slug,
            text,
            ico,
            tone,
            dt
          });
        }
      });
      const recentActivities = actCandidates.slice(0, 4).map((ev, idx) => ({
        ...ev,
        ago: relTimes[idx] || fmtPrettyDate(ev.dt)
      }));

      return {
        mode,
        viewQuery,
        pool,
        kpiCards,
        stages,
        stageTotal: stagePool.length,
        slaWatchRows,
        tasksRows: allTasksForMode.slice(0, 3),
        pendingTaskCount: pendingTasksList.length,
        upcomingDiary,
        recentActivities
      };
    };

    const renderTasksBodyHtml = (d) => d.tasksRows.map(t => {
      const done = t.status === 'Completed';
      const prioCls = t.prio === 'Critical' ? 'red' : t.prio === 'High' ? 'amber' : t.prio === 'Medium' ? 'blue' : 'slate';
      return `
        <tr>
          <td>
            <div class="cc-task-desc" title="${esc(t.note)}">${esc(t.note)}</div>
          </td>
          <td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${esc(t.slug)}">${esc(t.claimId)}</a></td>
          <td class="cc-date-cell">${esc(fmtPrettyDate(t.dueDate))}</td>
          <td><span class="cc-pill cc-pill-${prioCls}">${esc(t.prio)}</span></td>
          <td>
            <button type="button" class="cc-task-status-btn" data-cc-task-toggle="${esc(t.id)}" title="Click to toggle task status">
              <span class="cc-pill ${done ? 'cc-pill-green' : 'cc-pill-blue'}">${esc(t.status)}</span>
            </button>
          </td>
        </tr>`;
    }).join('') || `<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:14px">No tasks assigned.</td></tr>`;

    const renderStageDonutHtml = (d) => {
      const hasSlice = d.stages.some(s => s.value > 0);
      const donutItems = hasSlice ? d.stages.filter(s => s.value > 0) : [{ label: 'Empty', value: 1, color: '#e2e8f0' }];
      const subLbl = d.mode === 'my' ? 'My Claims' : 'Total Claims';
      const svg = TP.charts.donutSvg(donutItems, num(d.stageTotal), subLbl, 178);
      const legendHtml = d.stages.map(s => `
        <a class="cc-stage-leg-row" href="#/p/${p.slug}/queue?${d.viewQuery}&stage=${encodeURIComponent(s.key)}" data-stage-row="${esc(s.key)}">
          <span class="cc-stage-leg-l">
            <i class="cc-stage-dot" style="background:${s.color}"></i>
            <span class="cc-stage-name">${esc(s.label)}</span>
          </span>
          <span class="cc-stage-leg-r">
            <b class="cc-stage-cnt">${num(s.value)}</b>
            <span class="cc-stage-pct">${s.pct}%</span>
          </span>
        </a>`).join('');
      return `
        <div class="cc-stage-donut-layout">
          <div class="cc-donut-box">${svg}</div>
          <div class="cc-stage-legend">${legendHtml}</div>
        </div>`;
    };

    const renderMyPerformanceBody = (periodVal) => {
      const daysLimit = periodVal === '7' ? 7 : periodVal === '30' ? 30 : periodVal === '90' ? 90 : periodVal === '180' ? 180 : null;
      const pool = daysLimit === null ? myClaims : myClaims.filter(c => (c.ageDays || 0) <= daysLimit);
      const isClosedPersonal = (c) => c.status === 'closed' || c.status === 'paid' || c.status === 'repudiated' || c.stage === 'Archive';
      const myClosed = pool.filter(isClosedPersonal);
      const myPending = pool.filter(c => !isClosedPersonal(c));
      const myBreached = myPending.filter(c => TP.sla(c, p.slug).state === 'breached');
      const slaAdhPct = myPending.length ? Math.round(((myPending.length - myBreached.length) / myPending.length) * 100) : 100;
      const resSource = myClosed.length ? myClosed : pool;
      const avgResDays = resSource.length ? Math.round(resSource.reduce((s, c) => s + (Number(c.ageDays) || 14), 0) / resSource.length) : 0;

      const perfKpis = [
        { id: 'cc-perf-handled', label: 'Claims Handled', value: num(pool.length), icon: 'briefcase', tone: 'blue', href: `#/p/${p.slug}/queue?view=my` },
        { id: 'cc-perf-closed', label: 'Claims Closed', value: num(myClosed.length), icon: 'checkCircle', tone: 'green', href: `#/p/${p.slug}/queue?view=my&closed=1` },
        { id: 'cc-perf-pending', label: 'Pending Claims', value: num(myPending.length), icon: 'clock', tone: 'orange', href: `#/p/${p.slug}/queue?view=my` },
        { id: 'cc-perf-sla', label: 'SLA Adherence', value: `${slaAdhPct}%`, icon: 'shieldCheck', tone: 'teal', href: `#/p/${p.slug}/queue?view=my` },
        { id: 'cc-perf-tat', label: 'Average Resolution Time', value: `${avgResDays}d`, icon: 'activity', tone: 'purple', href: `#/p/${p.slug}/queue?view=my` }
      ];

      const buckets = TP.computeMonthlyProductivity(pool);
      const stageRows = (TP.STAGES || []).map(s => {
        const sub = s.key === 'Closure'
          ? pool.filter(c => c.stage === 'Closure' || c.stage === 'Archive')
          : pool.filter(c => c.stage === s.key);
        const subOpen = sub.filter(c => !isClosedPersonal(c));
        const subBr = subOpen.filter(c => TP.sla(c, p.slug).state === 'breached').length;
        const adh = subOpen.length ? Math.round(((subOpen.length - subBr) / subOpen.length) * 100) : 100;
        const avgAge = sub.length ? Math.round(sub.reduce((a, c) => a + (Number(c.ageDays) || 0), 0) / sub.length) : 0;
        const share = pool.length ? Math.round((sub.length / pool.length) * 100) : 0;
        return { key: s.key, color: s.color, count: sub.length, share, avgAge, adh };
      });

      const lossItems = ['Death', 'Grievous Injury', 'Simple Injury', 'TP Property Damage'].map((l, idx) => ({
        label: l,
        value: pool.filter(c => c.loss === l).length,
        color: ['#ef4444', '#f59e0b', '#0ea5e9', '#8b5cf6'][idx]
      }));

      const slaStats = [
        { label: 'Within SLA', count: myPending.filter(c => TP.sla(c, p.slug).state === 'ok').length, color: '#10b981' },
        { label: 'Due Today', count: myPending.filter(c => TP.sla(c, p.slug).state === 'today').length, color: '#f59e0b' },
        { label: 'At Risk', count: myPending.filter(c => TP.sla(c, p.slug).state === 'risk').length, color: '#f97316' },
        { label: 'Breached', count: myBreached.length, color: '#ef4444' }
      ];

      return `
        <section class="cc-kpis" id="cc-perf-kpis" aria-label="My individual performance metrics">
          ${perfKpis.map(k => `
            <a class="cc-kpi" id="${k.id}" href="${k.href}">
              <div class="cc-kpi-icon-box cc-tone-${k.tone}">${icon(k.icon, 17)}</div>
              <div class="cc-kpi-body">
                <span class="cc-kpi-label" title="${esc(k.label)}">${esc(k.label)}</span>
                <span class="cc-kpi-val">${esc(k.value)}</span>
              </div>
              <span class="cc-kpi-caret" aria-hidden="true">${icon('chevronRight', 15)}</span>
            </a>
          `).join('')}
        </section>

        <div class="cc-grid-top">
          <section class="cc-card" id="cc-perf-trend-card">
            <div class="cc-card-head">
              <div class="cc-card-title-wrap">
                <h3 class="cc-card-title"><span class="cc-title-ico cc-tone-blue">${icon('chart', 15)}</span> Monthly Productivity Trend</h3>
              </div>
              <div class="cc-card-tools">
                <select class="cc-period-select" id="cc-perf-period" aria-label="Filter performance period">
                  <option value="all"${periodVal === 'all' ? ' selected' : ''}>All My Claims</option>
                  <option value="30"${periodVal === '30' ? ' selected' : ''}>Last 30 Days</option>
                  <option value="90"${periodVal === '90' ? ' selected' : ''}>Last 90 Days</option>
                  <option value="180"${periodVal === '180' ? ' selected' : ''}>Last 180 Days</option>
                </select>
              </div>
            </div>
            ${TP.renderMonthlyTrendChart(buckets, { primary: 'Handled', secondary: 'Closed' })}
          </section>

          <section class="cc-card" id="cc-perf-stage-card">
            <div class="cc-card-head">
              <div class="cc-card-title-wrap">
                <h3 class="cc-card-title"><span class="cc-title-ico cc-tone-blue">${icon('layers', 15)}</span> Stage-Wise Performance Analytics</h3>
              </div>
              <div class="cc-card-tools">
                <a class="cc-view-all" href="#/p/${p.slug}/queue?view=my">Open My Queue ${icon('arrowRight', 13)}</a>
              </div>
            </div>
            <div class="cc-table-wrap">
              <table class="cc-table">
                <thead>
                  <tr><th>Stage</th><th>My Claims</th><th>Workload Share</th><th>Avg Age</th><th>SLA Adherence</th></tr>
                </thead>
                <tbody>
                  ${stageRows.map(r => `
                    <tr>
                      <td><a class="cc-claim-link" href="#/p/${p.slug}/queue?view=my&stage=${encodeURIComponent(r.key)}"><i class="cc-stage-dot" style="background:${r.color};margin-right:6px"></i>${esc(r.key)}</a></td>
                      <td class="mono"><b>${num(r.count)}</b></td>
                      <td class="mono">${r.share}%</td>
                      <td class="mono">${r.avgAge}d</td>
                      <td><span class="cc-pill ${r.adh >= 80 ? 'cc-pill-green' : r.adh >= 60 ? 'cc-pill-amber' : 'cc-pill-red'}">${r.adh}%</span></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div class="cc-grid-mid">
          <section class="cc-card" id="cc-perf-loss-card">
            <div class="cc-card-head">
              <div class="cc-card-title-wrap">
                <h3 class="cc-card-title"><span class="cc-title-ico cc-tone-purple">${icon('pie', 15)}</span> Personal Workload by Loss Type</h3>
              </div>
            </div>
            ${TP.charts.pieLegend(lossItems, true)}
          </section>

          <section class="cc-card" id="cc-perf-sla-card">
            <div class="cc-card-head">
              <div class="cc-card-title-wrap">
                <h3 class="cc-card-title"><span class="cc-title-ico cc-tone-teal">${icon('shieldCheck', 15)}</span> My SLA Standing (${num(myPending.length)} Open)</h3>
              </div>
              <div class="cc-card-tools">
                <a class="cc-view-all" href="#/p/${p.slug}/queue?view=my&sla=breached">Review Overdue ${icon('arrowRight', 13)}</a>
              </div>
            </div>
            <div class="cc-sla-bars">
              ${slaStats.map(s => {
                const pct = myPending.length ? Math.round((s.count / myPending.length) * 100) : 0;
                return `
                  <div class="cc-sla-bar-row">
                    <div class="cc-sla-bar-top"><span>${esc(s.label)}</span><b class="mono">${num(s.count)} (${pct}%)</b></div>
                    <div class="cc-sla-bar-track"><div class="cc-sla-bar-fill" style="width:${pct}%;background:${s.color}"></div></div>
                  </div>`;
              }).join('')}
            </div>
          </section>
        </div>
      `;
    };

    const renderDashboardBody = (mode, periodVal) => {
      if (mode === 'performance') return renderMyPerformanceBody(periodVal);
      const d = getModeData(mode, periodVal);
      const isMy = mode === 'my';
      const renderActivityText = (txt, cid, slug) => {
        const idx = txt.indexOf(cid);
        if (idx === -1) return esc(txt);
        return `${esc(txt.slice(0, idx))}<a class="cc-act-claim-link" href="#/p/${p.slug}/claim/${esc(slug)}">${esc(cid)}</a>${esc(txt.slice(idx + cid.length))}`;
      };

      return `
        <!-- Row 1: 5 Equal Compact KPI Cards -->
        <section class="cc-kpis" id="cc-kpis" aria-label="Claims workload summary">
          ${d.kpiCards.map(k => `
            <a class="cc-kpi" id="${k.id}" href="${k.href}">
              <div class="cc-kpi-icon-box cc-tone-${k.tone}">${icon(k.icon, 17)}</div>
              <div class="cc-kpi-body">
                <span class="cc-kpi-label" title="${esc(k.label)}">${esc(k.label)}</span>
                <span class="cc-kpi-val">${esc(k.value)}</span>
              </div>
              <span class="cc-kpi-caret" aria-hidden="true">${icon('chevronRight', 15)}</span>
            </a>
          `).join('')}
        </section>

        <!-- Row 2: Two-Column Stage Donut & Priority SLA Watch -->
        <div class="cc-grid-top">
          <section class="cc-card" id="cc-stage-card">
            <div class="cc-card-head">
              <div class="cc-card-title-wrap">
                <h3 class="cc-card-title"><span class="cc-title-ico cc-tone-blue">${icon('chart', 15)}</span> ${isMy ? 'My Claims by Stage' : 'Claims by Stage'}</h3>
              </div>
              <div class="cc-card-tools">
                <select class="cc-period-select" id="cc-stage-period" aria-label="Filter claims by period">
                  <option value="all"${periodVal === 'all' ? ' selected' : ''}>All Claims</option>
                  <option value="7"${periodVal === '7' ? ' selected' : ''}>Last 7 Days</option>
                  <option value="30"${periodVal === '30' ? ' selected' : ''}>Last 30 Days</option>
                  <option value="90"${periodVal === '90' ? ' selected' : ''}>Last 90 Days</option>
                  <option value="180"${periodVal === '180' ? ' selected' : ''}>Last 180 Days</option>
                </select>
              </div>
            </div>
            <div id="cc-stage-donut-wrap">
              ${renderStageDonutHtml(d)}
            </div>
          </section>

          <section class="cc-card" id="cc-sla-card">
            <div class="cc-card-head">
              <div class="cc-card-title-wrap">
                <h3 class="cc-card-title"><span class="cc-title-ico cc-tone-red">${icon('alert', 15)}</span> Priority &amp; SLA Watch</h3>
              </div>
              <div class="cc-card-tools">
                <a class="cc-view-all" href="#/p/${p.slug}/queue?${d.viewQuery}&sla=breached">View All ${icon('arrowRight', 13)}</a>
              </div>
            </div>
            <div class="cc-table-wrap">
              <table class="cc-table">
                <thead>
                  <tr>
                    <th>Claim No</th>
                    <th>Claimant Name</th>
                    <th>Priority</th>
                    <th>Due Date</th>
                    <th>SLA Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${d.slaWatchRows.map(c => {
        const na = TP.nextActionOf ? TP.nextActionOf(c) : { due: TP.fmtDate(TP.addDays(TP.today, c.dueIn || 0)), isOverdue: (c.dueIn || 0) < 0 };
        const slaInfo = TP.sla(c, p.slug);
        const isOver = slaInfo.state === 'breached' || na.isOverdue;
        const isDueToday = slaInfo.state === 'today';
        const prioCls = c.priority === 'Critical' ? 'red' : c.priority === 'High' ? 'amber' : c.priority === 'Medium' ? 'blue' : 'slate';
        const slaBadge = isOver
          ? `<span class="cc-pill cc-pill-red">${icon('alert', 11)} Overdue</span>`
          : isDueToday
            ? `<span class="cc-pill cc-pill-amber">${icon('clock', 11)} Due Today</span>`
            : `<span class="cc-pill cc-pill-blue">${icon('clock', 11)} ${esc(slaInfo.label || 'Due in 24h')}</span>`;
        return `
                      <tr class="${isOver ? 'is-overdue-row' : ''}">
                        <td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${esc(c.slug)}">${esc(c.id)}</a></td>
                        <td class="cc-claimant-cell">${esc(c.claimant)}</td>
                        <td><span class="cc-pill cc-pill-${prioCls}">${esc(c.priority)}</span></td>
                        <td class="cc-date-cell">${esc(fmtPrettyDate(na.due))}</td>
                        <td>${slaBadge}</td>
                      </tr>`;
      }).join('') || '<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:14px">No urgent SLA claims at this time.</td></tr>'}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <!-- Row 3: Two-Column My Tasks & Upcoming Diary -->
        <div class="cc-grid-mid">
          <section class="cc-card" id="cc-tasks-card">
            <div class="cc-card-head">
              <div class="cc-card-title-wrap">
                <h3 class="cc-card-title"><span class="cc-title-ico cc-tone-blue">${icon('checkCircle', 15)}</span> ${isMy ? 'My Tasks' : 'Team Tasks'}</h3>
              </div>
              <div class="cc-card-tools">
                <a class="cc-view-all" id="cc-btn-view-tasks" href="#/p/${p.slug}/queue?view=tasks">View All ${icon('arrowRight', 13)}</a>
              </div>
            </div>
            <div class="cc-table-wrap">
              <table class="cc-table">
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Claim No</th>
                    <th>Due Date</th>
                    <th>Priority</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody id="cc-tasks-tbody">
                  ${renderTasksBodyHtml(d)}
                </tbody>
              </table>
            </div>
          </section>

          <section class="cc-card" id="cc-diary-card">
            <div class="cc-card-head">
              <div class="cc-card-title-wrap">
                <h3 class="cc-card-title"><span class="cc-title-ico cc-tone-blue">${icon('calendar', 15)}</span> Upcoming Diary</h3>
              </div>
              <div class="cc-card-tools">
                <a class="cc-view-all" id="cc-btn-view-cal" href="#/p/${p.slug}/queue?view=tasks&taskMode=calendar">View Calendar ${icon('arrowRight', 13)}</a>
              </div>
            </div>
            <div class="cc-timeline" id="cc-diary-list">
              ${d.upcomingDiary.map(ev => `
                <a class="cc-diary-item" href="#/p/${p.slug}/claim/${esc(ev.slug)}">
                  <span class="cc-diary-dot"></span>
                  <div class="cc-diary-main">
                    <div class="cc-diary-title">${esc(ev.kind)}</div>
                    <div class="cc-diary-sub" title="${esc(ev.subText)}">${esc(ev.subText)}</div>
                  </div>
                  <div class="cc-diary-when">${esc(ev.dateLabel)} &bull; ${esc(ev.time)}</div>
                </a>
              `).join('') || '<div class="empty" style="padding:14px">No upcoming diary items scheduled.</div>'}
            </div>
          </section>
        </div>

        <!-- Row 4: Full-Width Recent Activity Strip -->
        <section class="cc-card cc-activity-card" id="cc-activity-card">
          <div class="cc-card-head">
            <div class="cc-card-title-wrap">
              <h3 class="cc-card-title"><span class="cc-title-ico cc-tone-blue">${icon('zap', 15)}</span> Recent Activity</h3>
            </div>
            <div class="cc-card-tools">
              <a class="cc-view-all" href="#/p/${p.slug}/queue?${d.viewQuery}">View All ${icon('arrowRight', 13)}</a>
            </div>
          </div>
          <div class="cc-activity-strip" id="cc-activity-list">
            ${d.recentActivities.map(ev => `
              <div class="cc-act-item">
                <div class="cc-act-ico cc-tone-${ev.tone}">${icon(ev.ico, 15)}</div>
                <div class="cc-act-main">
                  <div class="cc-act-desc" title="${esc(ev.text)}">${renderActivityText(ev.text, ev.claimId, ev.slug)}</div>
                  <div class="cc-act-ago">${esc(ev.ago)}</div>
                </div>
              </div>
            `).join('') || '<div style="font-size:12px;color:var(--muted);padding:10px">No recent activity logged yet.</div>'}
          </div>
        </section>`;
    };

    const buildCommandCentreHtml = () => {
      const mode = TP._ccState.mode || 'my';
      const periodVal = TP._ccState.period || 'all';
      return `
        <div class="cc-root" id="cc-root">
          <div class="cc-switcher-row">
            <div class="cc-seg" id="cc-view-switch" role="tablist" aria-label="Dashboard view scope">
              <button type="button" class="cc-seg-btn ${mode === 'my' ? 'active' : ''}" id="cc-tab-my" data-cc-mode="my" role="tab" aria-selected="${mode === 'my'}">
                ${icon('user', 14)}<span>My Dashboard</span>
              </button>
              <button type="button" class="cc-seg-btn ${mode === 'performance' ? 'active' : ''}" id="cc-tab-perf" data-cc-mode="performance" role="tab" aria-selected="${mode === 'performance'}">
                ${icon('chart', 14)}<span>My Performance</span>
              </button>
            </div>
            <div class="cc-live-bar">
              <span class="cc-live-dot" aria-hidden="true"></span>
              <span class="cc-live-txt" id="cc-live-stamp">Live Data &bull; ${esc(fmtLiveStamp())}</span>
              <button type="button" class="cc-refresh-btn" id="cc-btn-refresh" title="Refresh dashboard" aria-label="Refresh dashboard">
                ${icon('refresh', 14)}
              </button>
            </div>
          </div>
          <div class="cc-body" id="cc-body">
            ${renderDashboardBody(mode, periodVal)}
          </div>
        </div>
      `;
    };

    const bindCommandCentre = (root) => {
      const bodyEl = root.querySelector('#cc-body');
      const tabMy = root.querySelector('#cc-tab-my');
      const tabPerf = root.querySelector('#cc-tab-perf');
      const refreshBtn = root.querySelector('#cc-btn-refresh');
      const stampEl = root.querySelector('#cc-live-stamp');

      const bindBodyInteractive = () => {
        const periodSel = root.querySelector('#cc-stage-period');
        const donutWrap = root.querySelector('#cc-stage-donut-wrap');
        if (periodSel && donutWrap) {
          periodSel.onchange = () => {
            TP._ccState.period = periodSel.value || 'all';
            const d = getModeData(TP._ccState.mode, TP._ccState.period);
            donutWrap.innerHTML = renderStageDonutHtml(d);
          };
        }
        const perfPeriodSel = root.querySelector('#cc-perf-period');
        if (perfPeriodSel && bodyEl) {
          perfPeriodSel.onchange = () => {
            TP._ccState.period = perfPeriodSel.value || 'all';
            bodyEl.innerHTML = renderDashboardBody(TP._ccState.mode, TP._ccState.period);
            bindBodyInteractive();
          };
        }

        const bindTaskToggles = () => {
          const tbody = root.querySelector('#cc-tasks-tbody');
          const taskValEl = root.querySelector('#cc-kpi-tasks .cc-kpi-val');
          root.querySelectorAll('[data-cc-task-toggle]').forEach(btn => {
            btn.onclick = () => {
              const id = btn.dataset.ccTaskToggle;
              const storeTask = (TP.tasks || []).find(x => x.id === id);
              let nextStatus = 'Completed';
              if (storeTask) {
                storeTask.status = storeTask.status === 'Completed' ? 'Pending' : 'Completed';
                nextStatus = storeTask.status;
              } else if (id.startsWith('CLM-')) {
                const slug = id.slice(4);
                const cl = TP.byId[slug];
                if (cl) {
                  cl._taskDone = !cl._taskDone;
                  nextStatus = cl._taskDone ? 'Completed' : 'Pending';
                }
              }
              const d = getModeData(TP._ccState.mode, TP._ccState.period);
              if (tbody) tbody.innerHTML = renderTasksBodyHtml(d);
              if (taskValEl && TP._ccState.mode === 'my') {
                taskValEl.textContent = num(d.pendingTaskCount);
              }
              if (typeof TP.toast === 'function') TP.toast(`Task marked ${nextStatus}`, 'check');
              bindTaskToggles();
            };
          });
        };
        bindTaskToggles();
      };

      const switchMode = (nextMode) => {
        TP._ccState.mode = nextMode === 'performance' ? 'performance' : 'my';
        if (tabMy) {
          tabMy.classList.toggle('active', TP._ccState.mode === 'my');
          tabMy.setAttribute('aria-selected', TP._ccState.mode === 'my' ? 'true' : 'false');
        }
        if (tabPerf) {
          tabPerf.classList.toggle('active', TP._ccState.mode === 'performance');
          tabPerf.setAttribute('aria-selected', TP._ccState.mode === 'performance' ? 'true' : 'false');
        }
        if (bodyEl) {
          bodyEl.classList.add('is-switching');
          bodyEl.innerHTML = renderDashboardBody(TP._ccState.mode, TP._ccState.period);
          requestAnimationFrame(() => bodyEl.classList.remove('is-switching'));
          bindBodyInteractive();
        }
      };

      if (tabMy) tabMy.onclick = () => switchMode('my');
      if (tabPerf) tabPerf.onclick = () => switchMode('performance');
      if (refreshBtn) {
        refreshBtn.onclick = () => {
          if (stampEl) stampEl.innerHTML = `Live Data &bull; ${esc(fmtLiveStamp())}`;
          if (bodyEl) {
            bodyEl.innerHTML = renderDashboardBody(TP._ccState.mode, TP._ccState.period);
            bindBodyInteractive();
          }
          if (typeof TP.toast === 'function') TP.toast('Dashboard metrics refreshed', 'check');
        };
      }

      bindBodyInteractive();
    };

    const html = buildCommandCentreHtml();
    const after = (root) => {
      if (root) bindCommandCentre(root);
    };
    return { html, after };
  }

  /* ---- Main Dashboard Router / Renderer ---- */
  TP.pages = TP.pages || {};
  TP.pages.dashboard = (p) => {
    // Claims Handler persona gets the Motor TP Claims Command Centre
    if (p.slug === 'claims_handler') {
      return renderClaimsCommandCentre(p);
    }
    if (p.slug === 'claims_manager' && TP.pages.managerDashboard) {
      return TP.pages.managerDashboard(p);
    }
    if (TP.pages.roleWorkspace) {
      const rw = TP.pages.roleWorkspace(p);
      if (rw) return rw;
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
    <div class="grid g2" style="margin-bottom:0">
      <section class="card" style="box-shadow:none;background:var(--surface-2)"><div class="card-h"><div class="grow"><h3>${p.byStage ? 'Claims by Stage' : 'Claims by Status'}</h3><p>${p.byStage ? 'Current status of claims in the lifecycle' : 'Where your queue sits right now'}</p></div>
        <div class="seg" id="mode"><button class="on" data-m="bar">Bar</button><button data-m="pie">Pie</button><button data-m="donut">Donut</button></div></div>
        <div class="chart-area" id="stage-chart">${TP.charts.bar(stageItems)}</div></section>

      <section class="card" style="box-shadow:none;background:var(--surface-2)"><div class="card-h"><div class="grow"><h3>Claim Trend</h3><p>Claims registered per month</p></div>
        <select class="select" id="range"><option value="3">Last 3 Months</option><option value="6" selected>Last 6 Months</option><option value="12">Last 12 Months</option></select></div>
        <div class="chart-area" id="trend-chart"></div></section>
    </div>`
    })}

${TP.ui.accordion({
      id: 'acc-gen-sla',
      title: 'SLA, TAT & Urgent Alerts',
      sub: 'Statutory & internal turnaround monitoring and immediate SLA exceptions',
      icon: 'clock',
      open: true,
      body: `
    <div class="grid g3" style="margin-bottom:0">
      <section class="card" style="box-shadow:none;background:var(--surface-2)"><div class="card-h"><div class="grow"><h3>SLA &amp; Monitoring</h3><p>Motor Third Party Statutory &amp; Internal SLAs</p></div></div>
        <div class="sla-bar"><span style="width:${g}%;background:#10b981"></span><span style="width:${a}%;background:#f59e0b"></span><span style="width:${r}%;background:#ef4444"></span></div>
        <div class="sla-legend"><span><i style="--c:#10b981"></i><b>${num(nG)}</b>On track</span><span><i style="--c:#f59e0b"></i><b>${num(nA)}</b>At risk</span><span><i style="--c:#ef4444"></i><b>${num(nR)}</b>Breached</span></div></section>

      <section class="card" style="box-shadow:none;background:var(--surface-2)"><div class="card-h"><div class="grow"><h3>TAT Analysis (Turnaround Time)</h3><p>Average resolution speeds by lifecycle phase</p></div><span class="pill blue">Avg: ${avg}</span></div>${tatHtml}</section>

      <section class="card" style="box-shadow:none;background:var(--surface-2)"><div class="card-h"><div class="grow"><h3>SLA &amp; TAT Alerts</h3><p>Action required on critical Third Party claims</p></div><span class="pill red">${urgent} Urgent</span></div>
        <div class="alerts">${al.map(x => `<a class="alert" href="#/p/${p.slug}/claim/${x.c.slug}"><div class="a-t"><b>${x.c.id}</b><span class="pill ${x.s.d <= 1 ? 'red' : 'amber'}" style="font-size:11px;padding:2px 8px">${x.s.d <= 1 ? x.s.label : '48h SLA'}</span></div><p>${esc(x.text)}</p></a>`).join('') || '<div class="empty">No active alerts</div>'}</div></section>
    </div>`
    })}

${TP.ui.accordion({
      id: 'acc-gen-scope',
      title: w.title,
      sub: w.sub,
      icon: 'briefcase',
      open: false,
      body: `<section class="card" style="box-shadow:none;background:var(--surface-2)"><div class="card-h"><div class="grow"><h3>${w.title}</h3><p>${w.sub}</p></div>${w.link ? `<a class="btn sm" href="#/p/${p.slug}/${w.link[1]}">${w.link[0]} ${icon('arrowRight', 14)}</a>` : ''}</div><div class="list">${w.body || '<div class="empty">Nothing here yet</div>'}</div></section>`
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
