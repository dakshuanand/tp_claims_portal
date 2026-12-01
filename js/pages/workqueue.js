/* ============================================================
   Work Queue / Claims Search
   ============================================================ */
(function () {
  'use strict';
  const TP = (window.TP = window.TP || {});
  const { icon, esc, num } = TP;
  TP.pages = TP.pages || {};
  const PO = ['Critical', 'High', 'Medium', 'Low'];
  const TEAM = ['Arjun Das', 'Nisha Ahmed', 'Kiran Rao'];

  TP.EMPLOYEES = [
    { id: 'EMP-CH-305', name: 'Dakshata A A', role: 'Claims Handler', dept: 'Claims Handling', email: 'dakshata.a@smartclaims.com', activeClaims: 12 },
    { id: 'EMP-CM-101', name: 'Arvind Menon', role: 'Claims Manager', dept: 'Claims Management', email: 'arvind.menon@smartclaims.com', activeClaims: 8 },
    { id: 'EMP-CH-204', name: 'Arjun Das', role: 'Claims Handler', dept: 'Claims Handling', email: 'arjun.das@smartclaims.com', activeClaims: 15 },
    { id: 'EMP-CH-208', name: 'Nisha Ahmed', role: 'Claims Handler', dept: 'Claims Handling', email: 'nisha.ahmed@smartclaims.com', activeClaims: 11 },
    { id: 'EMP-CH-215', name: 'Kiran Rao', role: 'Claims Handler', dept: 'Claims Handling', email: 'kiran.rao@smartclaims.com', activeClaims: 14 },
    { id: 'EMP-CH-221', name: 'Karthik Raman', role: 'Senior Claims Handler', dept: 'Claims Handling', email: 'karthik.raman@smartclaims.com', activeClaims: 9 },
    { id: 'EMP-CH-224', name: 'Meena Subramanian', role: 'Claims Handler', dept: 'Claims Handling', email: 'meena.s@smartclaims.com', activeClaims: 13 },
    { id: 'EMP-CH-229', name: 'Rohit Verma', role: 'Claims Handler', dept: 'Claims Handling', email: 'rohit.verma@smartclaims.com', activeClaims: 10 },
    { id: 'EMP-CH-233', name: 'Ananya Iyer', role: 'Claims Handler', dept: 'Claims Handling', email: 'ananya.iyer@smartclaims.com', activeClaims: 16 },
    { id: 'EMP-CH-238', name: 'Imran Sheikh', role: 'Claims Handler', dept: 'Claims Handling', email: 'imran.sheikh@smartclaims.com', activeClaims: 12 },
    { id: 'EMP-AP-401', name: 'Rajeshwari S', role: 'Senior Claims Approver', dept: 'Claims Approvals', email: 'rajeshwari.s@smartclaims.com', activeClaims: 6 },
    { id: 'EMP-AS-502', name: 'Dr. Meera Krishnan', role: 'Liability & Quantum Assessor', dept: 'Assessment', email: 'meera.k@smartclaims.com', activeClaims: 7 },
    { id: 'EMP-LG-601', name: 'Adv. Prakash Rao', role: 'Litigation Officer', dept: 'Legal / Litigation', email: 'prakash.rao@smartclaims.com', activeClaims: 9 },
    { id: 'EMP-IN-701', name: 'Vignesh Raj', role: 'Investigation Officer', dept: 'Investigation Unit', email: 'vignesh.raj@smartclaims.com', activeClaims: 8 },
    { id: 'EMP-IT-102', name: 'Sanjay Kumar', role: 'Claims Intimation User', dept: 'Intake', email: 'sanjay.k@smartclaims.com', activeClaims: 5 },
    { id: 'EMP-CC-105', name: 'Divya Nair', role: 'Call Centre Executive', dept: 'Customer Support', email: 'divya.nair@smartclaims.com', activeClaims: 4 }
  ];

  TP.ownerOf = (c, p) => p.slug === 'claims_handler' || p.slug === 'claims_manager' ? c.handler : ([p.user.name].concat(TEAM))[TP.hash(c.id + p.slug) % 4];

  // TP.canAct is defined centrally in store.js; fallback only if not present
  if (!TP.canAct) {
    TP.canAct = (p, c) => !p.readonly && p.slug !== 'mis' && (p.scope === 'all' ? p.slug === 'claims_handler' || p.slug === 'claims_manager' : p.statuses.includes(c.status));
  }

  /* Next Action calculation with deadline */
  TP.nextActionOf = (c) => {
    if (!c) return { text: '—', due: '—', daysLeft: 9999, isOverdue: false, isUrgent: false };

    const candidates = [];

    // 1. Tasks / Diary
    if (TP.tasks && TP.tasks.length) {
      const openTasks = TP.tasks.filter(x => (x.claimId === c.id || x.claimId === c.slug) && x.status !== 'Completed');
      openTasks.forEach(t => {
        let actionText = t.type;
        if (t.type === 'Court Hearing') actionText = 'Attend court hearing';
        else if (t.type === 'Investigation Deadline') actionText = 'Obtain IO casualty report';
        else if (t.type === 'Offer Follow-up') actionText = 'Follow up with claimant counsel';
        else if (t.type === 'Award Compliance') actionText = 'Reconcile interest & court deposit';
        else if (t.type === 'DL Verification') actionText = 'Verify driving licence';
        else if (t.note) actionText = t.note.length > 28 ? t.note.slice(0, 26) + '…' : t.note;

        let daysLeft = 2;
        if (t.dueDate) {
          const dt = new Date(t.dueDate);
          if (!isNaN(dt.getTime())) daysLeft = Math.ceil((dt.getTime() - TP.today.getTime()) / 864e5);
        }
        candidates.push({
          text: actionText,
          due: t.dueDate,
          daysLeft,
          priority: 1
        });
      });
    }

    // 2. Statutory / Court Deadlines
    if (typeof TP.deadlinesOf === 'function') {
      const dls = TP.deadlinesOf().filter(x => x.claim === c.id || x.claim === c.slug);
      dls.forEach(dl => {
        let actionText = dl.type;
        if (dl.type === 'Written Statement Due') actionText = 'Written statement due';
        else if (dl.type === 'DAR to Offer (30d)') actionText = 'Offer due after DAR';
        else if (dl.type === 'Consent Award Payment (30d)') actionText = 'Consent award payment due';
        else if (dl.type === 'Award Deposit Compliance') actionText = 'Award deposit in court';
        else if (dl.type === 'High Court Appeal Limitation') actionText = 'Appeal limitation expiry';

        candidates.push({
          text: actionText,
          due: dl.due,
          daysLeft: dl.days,
          priority: 1
        });
      });
    }

    // 3. Court Hearing
    if (c.hearing) {
      const hDays = Math.ceil((c.hearing - TP.today) / 864e5);
      candidates.push({
        text: 'Court hearing – ' + (c.court || 'MACT'),
        due: TP.fmtDate(c.hearing),
        daysLeft: hDays,
        priority: 2
      });
    }

    // 4. On Hold
    if (c.onHold) {
      const holdDays = c.heldReviewDate ? Math.ceil((c.heldReviewDate - TP.today) / 864e5) : 7;
      candidates.push({
        text: 'Review hold (' + (c.heldReason ? (c.heldReason.length > 20 ? c.heldReason.slice(0, 18) + '…' : c.heldReason) : 'pending') + ')',
        due: TP.fmtDate(c.heldReviewDate || TP.addDays(TP.today, 7)),
        daysLeft: holdDays,
        priority: 2
      });
    }

    // 5. Default stage/status next action
    const s = TP.sla ? TP.sla(c, 'claims_handler') : { d: c.dueIn || 0, state: 'ok' };
    const defaultDays = s.d !== null && s.d !== undefined ? s.d : (c.dueIn || 0);
    const defaultDue = TP.fmtDate(TP.addDays(TP.today, defaultDays));

    const statusMap = {
      intimated: 'Complete initial registration',
      nbnr: 'Resolve policy linkage',
      policy_validation: 'Verify driving licence',
      registered: 'Set initial reserve',
      under_investigation: 'Obtain IO & FAR report',
      liability_assessment: 'Complete liability report',
      quantum_assessment: 'Compute compensation quantum',
      pending_approval: 'DoA reserve/offer approval',
      offer_made: 'Offer due after DAR',
      petition_received: 'Summons received – appoint counsel',
      ws_due: 'Written statement due',
      under_trial: 'Evidence & witness arguments',
      lok_adalat: 'Lok Adalat settlement consent',
      award_passed: 'Review tribunal award',
      award_compliance: 'Deposit award in court',
      payment_initiated: 'Verify penny-drop & release payment',
      payment_failed: 'Resolve payment failure',
      paid: 'Audit file & process closure',
      recovery_pending: 'Issue recovery notice to owner',
      appeal: 'Evaluate High Court appeal',
      repudiated: 'Issue repudiation notice',
      reopened: 'Review reopened petition',
      closed: 'Disposed & archived'
    };

    const fallbackText = statusMap[c.status] || 'Review claim file';
    candidates.push({
      text: fallbackText,
      due: c.status === 'closed' ? '—' : defaultDue,
      daysLeft: c.status === 'closed' ? 9999 : defaultDays,
      priority: 3
    });

    candidates.sort((a, b) => a.daysLeft - b.daysLeft || a.priority - b.priority);
    const chosen = candidates[0];

    return {
      text: chosen.text,
      due: chosen.due,
      daysLeft: chosen.daysLeft,
      isOverdue: chosen.daysLeft < 0 && c.status !== 'closed',
      isUrgent: chosen.daysLeft >= 0 && chosen.daysLeft <= 2 && c.status !== 'closed'
    };
  };

  TP.pages.queue = (p, q, opts) => {
    opts = opts || {};
    const isManagerOrLead = p.slug === 'claims_manager' || (p.cat && p.cat.some(c => /manager|lead/i.test(c)));
    const defaultView = q.view || (isManagerOrLead ? 'team' : 'my');
    const st = {
      status: q.status || '',
      stage: q.stage || '',
      sla: q.sla || '',
      priority: q.priority || '',
      type: '',
      pending: q.pending === '1',
      inv: q.inv === '1',
      hearing: q.hearing || '',
      view: opts.all ? (isManagerOrLead ? 'team' : 'my') : defaultView,
      text: '',
      sort: { k: 'sla', dir: 1 },
      page: 1,
      size: 12,
      sel: new Set(),
      cols: { reserve: false },
      colsOpen: false,
      taskMode: 'list' // 'list' | 'calendar'
    };

    const byStageTabs = true;
    const base = () => opts.all ? TP.claims : TP.scopeOf(p);
    const queueBase = () => {
      const b = base();
      if (st.view === 'my') return b.filter(c => TP.ownerOf(c, p) === p.user.name);
      if (st.view === 'hold') return b.filter(c => c.onHold);
      if (st.view === 'tasks' || st.view === 'intimated') return b.filter(c => TP.ownerOf(c, p) === p.user.name);
      return b;
    };
    const hasMine = !opts.all && p.slug !== 'claimant';
    const isHandlerOrMgr = p.slug === 'claims_handler' || p.slug === 'claims_manager';

    const tabsDef = () => {
      const b = queueBase();
      return TP.STAGES.map(s => {
        const count = s.key === 'Closure'
          ? b.filter(c => c.stage === 'Closure' || c.stage === 'Archive').length
          : b.filter(c => c.stage === s.key).length;
        return { key: s.key, label: s.key, n: count, f: 'stage' };
      });
    };

    const filtered = () => {
      let r = queueBase().filter(c => {
        if (st.status && !st.status.split(',').includes(c.status)) return false;
        if (st.stage) {
          if (st.stage === 'Closure') {
            if (c.stage !== 'Closure' && c.stage !== 'Archive') return false;
          } else if (c.stage !== st.stage) {
            return false;
          }
        }
        if (st.priority && c.priority !== st.priority) return false;
        if (st.type && c.type !== st.type) return false;
        if (st.pending && !c.pending) return false;
        if (st.inv && !c.inv) return false;
        if (st.hearing === 'week' && !(c.hearing && (c.hearing - TP.today) / 864e5 >= 0 && (c.hearing - TP.today) / 864e5 <= 7)) return false;
        if (st.sla) { const s = TP.sla(c, p.slug).state; if (st.sla === 'breached' && s !== 'breached') return false; if (st.sla === 'today' && s !== 'today') return false; if (st.sla === 'risk' && s !== 'risk') return false; if (st.sla === 'ok' && s !== 'ok') return false; }
        if (st.text) {
          const t = st.text.toLowerCase();
          const searchStr = [
            c.id, c.policy, c.vehicle, c.firNo, c.fir, c.caseNo, c.mactCase, c.claimant, c.advocate, c.court, c.insured
          ].filter(Boolean).join(' ').toLowerCase();
          if (!searchStr.includes(t)) return false;
        }
        return true;
      });
      const k = st.sort.k, d = st.sort.dir; const so = Object.keys(TP.STATUS);
      const val = {
        id: c => c.n,
        claimant: c => c.claimant,
        status: c => so.indexOf(c.status),
        priority: c => PO.indexOf(c.priority),
        court: c => (c.court || c.city).toLowerCase(),
        nextAction: c => TP.nextActionOf(c).daysLeft,
        reserve: c => c.reserve,
        sla: c => { const s = TP.sla(c, p.slug); return s.d === null ? 999 : s.d; },
        o: c => TP.ownerOf(c, p),
        age: c => c.ageDays
      }[k];
      return r.sort((a, b) => {
        const x = val ? val(a) : 0, y = val ? val(b) : 0;
        return (x < y ? -1 : x > y ? 1 : 0) * d || a.n - b.n;
      });
    };

    const th = (k, label, sortable) => `<th class="${sortable ? 'sortable' : ''}" ${sortable ? `data-sort="${k}"` : ''}>${label}${st.sort.k === k ? (st.sort.dir === 1 ? ' ▲' : ' ▼') : ''}</th>`;

    const html = `
<div class="wq-container" id="wq-container">
  <!-- Stationary Top Section: Lifecycle Filters & Filter Toolbar -->
  <div class="wq-fixed-top" id="wq-fixed-top">
    <div class="tabs" id="tabs"></div>
    <div class="toolbar" id="toolbar">
      <div class="search">${icon('search', 18)}<input id="qs" placeholder="Search by claim no., policy no., vehicle no., FIR no., MACT case no., claimant, advocate, court…"></div>
      ${hasMine ? `
        <div class="seg" id="view">
          <button data-v="my" class="${st.view === 'my' ? 'on' : ''}">My Queue</button>
          ${isManagerOrLead ? `<button data-v="team" class="${st.view === 'team' ? 'on' : ''}">Team Queue</button>` : ''}
          ${isHandlerOrMgr ? `
            <button data-v="tasks" class="${st.view === 'tasks' ? 'on' : ''}">Tasks & Diary</button>
            <button data-v="hold" class="${st.view === 'hold' ? 'on' : ''}">On Hold</button>
            <button data-v="intimated" class="${st.view === 'intimated' ? 'on' : ''}">Intimated Bucket</button>
          ` : ''}
        </div>
      ` : ''}
      <select class="select sm" id="f-sla"><option value="">All SLA</option><option value="breached">Overdue</option><option value="today">Due today</option><option value="risk">At risk (≤ 48h)</option><option value="ok">On track</option></select>
      <select class="select sm" id="f-pr"><option value="">All priorities</option>${PO.map(x => `<option>${x}</option>`).join('')}</select>
      <select class="select sm" id="f-ty"><option value="">All claim types</option>${TP.TYPES.map(x => `<option>${x}</option>`).join('')}</select>
      <span id="fchips" style="display:flex;gap:6px;flex-wrap:wrap;margin-left:auto"></span>
    </div>
  </div>

  <!-- Independently Scrollable Results Area -->
  <div class="wq-results-container" id="wq-results-container">
    <div class="card table-card wq-table-card">
      <div class="table-wrap wq-table-scroll" id="wq-table-scroll">
        <table class="t">
          <thead id="thead"></thead>
          <tbody id="tbody"></tbody>
        </table>
      </div>
      <div class="pager" id="pager"></div>
    </div>
    <div id="bulk"></div>
  </div>
</div>`;

    const after = (root) => {
      const $ = (s) => root.querySelector(s);
      $('#f-sla').value = st.sla; $('#f-pr').value = st.priority;

      const drawTabs = () => {
        $('#tabs').style.display = 'flex';
        const qb = queueBase();
        const tabs = tabsDef();
        const all = qb.length;
        const active = st.stage;
        $('#tabs').innerHTML = `<button class="tab ${!active ? 'on' : ''}" data-k="" data-f="stage">All <em>${num(all)}</em></button>` + tabs.map(t => `<button class="tab ${active === t.key ? 'on' : ''}" data-k="${t.key}" data-f="${t.f}">${esc(t.label)} <em>${num(t.n)}</em></button>`).join('');
        const ch = []; if (st.pending) ch.push(['pending', 'Pending actions']); if (st.inv) ch.push(['inv', 'Active investigations']); if (st.hearing) ch.push(['hearing', 'Hearings this week']);
        $('#fchips').innerHTML = ch.map(c => `<span class="chip lg" style="--c:#2563eb">${c[1]} <a data-x="${c[0]}" style="cursor:pointer">${icon('x', 12)}</a></span>`).join('');
      };

      const draw = () => {
        if (st.view === 'tasks') {
          $('#thead').innerHTML = `
            <tr>
              <th colspan="8" style="background:var(--surface);padding:8px 12px">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <div style="display:flex;gap:6px">
                    <button class="btn sm ${st.taskMode === 'list' ? 'primary' : ''}" id="task-view-list">${icon('list', 13)} List View</button>
                    <button class="btn sm ${st.taskMode === 'calendar' ? 'primary' : ''}" id="task-view-cal">${icon('calendar', 13)} Calendar View</button>
                  </div>
                  <button class="btn sm primary" id="btn-create-task">${icon('plus', 13)} Create Task / Reminder</button>
                </div>
              </th>
            </tr>
            ${st.taskMode === 'list' ? `
              <tr><th>Task ID</th><th>Claim Ref</th><th>Task Type</th><th>Due Date</th><th>Description / Instruction</th><th>Trigger Rule</th><th>Status</th><th>Action</th></tr>
            ` : ''}
          `;

          if (st.taskMode === 'calendar') {
            const today = new Date();
            const daysInMonth = 28;
            const cells = [];
            for (let d = 1; d <= daysInMonth; d++) {
              const dtStr = `2026-11-${d < 10 ? '0' + d : d}`;
              const dayTasks = TP.tasks.filter(t => t.dueDate === dtStr || (t.dueDate && t.dueDate.endsWith('-' + (d < 10 ? '0' + d : d))));
              cells.push(`
                <div class="task-cal-cell" style="${d === 23 ? 'border-color:var(--primary);background:rgba(37,99,235,0.03)' : ''}">
                  <div class="task-cal-header" style="${d === 23 ? 'color:var(--primary)' : ''}">${d} Nov ${d === 23 ? '(Today)' : ''}</div>
                  ${dayTasks.map(t => `
                    <span class="task-cal-badge" style="background:${t.status === 'Completed' ? '#ecfdf5;color:#059669' : '#eff6ff;color:#2563eb'}" title="${esc(t.type)}: ${esc(t.note)}">
                      ● <b>${esc(t.claimId)}</b> ${esc(t.type)}
                    </span>
                  `).join('')}
                </div>
              `);
            }
            $('#tbody').innerHTML = `
              <tr>
                <td colspan="8" style="padding:16px">
                  <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;font-size:11px;font-weight:700;color:var(--muted);text-align:center;margin-bottom:6px">
                    <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
                  </div>
                  <div class="task-calendar-grid">
                    ${cells.join('')}
                  </div>
                </td>
              </tr>
            `;
          } else {
            $('#tbody').innerHTML = TP.tasks.map(t => `
              <tr>
                <td class="mono"><b>${t.id}</b></td>
                <td><a href="#/p/${p.slug}/claim/${t.claimId.replace('/', '-')}" style="color:var(--primary);font-weight:600">${t.claimId}</a></td>
                <td><span class="chip" style="--c:#2563eb">${esc(t.type)}</span></td>
                <td class="mono">${t.dueDate}</td>
                <td style="max-width:260px">${esc(t.note)}</td>
                <td style="color:var(--muted);font-size:12.5px">${esc(t.rule)}</td>
                <td>${TP.chip(t.status, t.status === 'Completed' ? '#10b981' : '#f59e0b')}</td>
                <td><button class="btn sm" onclick="TP.toast('Task ${t.id} marked as completed','check');this.closest('tr').style.opacity='0.5';">${icon('check', 13)} Resolve</button></td>
              </tr>
            `).join('') || `<tr><td colspan="8"><div class="empty">No tasks in diary</div></td></tr>`;
          }
          $('#pager').innerHTML = `<span>Showing <b>${TP.tasks.length}</b> diary tasks</span>`;
          $('#bulk').innerHTML = '';
          drawTabs();

          // Bind Task View toggles & Create Task
          const btnList = $('#task-view-list');
          const btnCal = $('#task-view-cal');
          if (btnList) btnList.onclick = () => { st.taskMode = 'list'; draw(); };
          if (btnCal) btnCal.onclick = () => { st.taskMode = 'calendar'; draw(); };
          const btnCreateT = $('#btn-create-task');
          if (btnCreateT) {
            btnCreateT.onclick = () => {
              const todayStr = new Date().toISOString().slice(0, 10);
              TP.openModal(`
                <div class="modal-h">
                  <div class="ico-tile" style="--c:#2563eb">${icon('calendar', 18)}</div>
                  <h3>Create Task / Diary Reminder (#225)</h3>
                  <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
                </div>
                <div class="modal-b">
                  <div class="form">
                    <div class="field">
                      <label>Task Name / Subject</label>
                      <input type="text" id="mtask-name" placeholder="e.g. Verify IO Chargesheet / Attend MACT Hearing">
                    </div>
                    <div class="field">
                      <label>Related Claim</label>
                      <select id="mtask-claim">
                        ${TP.claims.slice(0, 15).map(c => `<option value="${c.id}">${c.id} – ${esc(c.claimant)} (${esc(c.vehicle)})</option>`).join('')}
                      </select>
                    </div>
                    <div class="field">
                      <label>Task Type</label>
                      <select id="mtask-type">
                        <option value="Court Hearing">Court Hearing</option>
                        <option value="Written Statement Deadline">Written Statement Deadline</option>
                        <option value="Investigation Deadline">Investigation Deadline</option>
                        <option value="Offer Follow-up">Offer Follow-up</option>
                        <option value="Award Compliance">Award Compliance</option>
                        <option value="General Reminder">General Reminder</option>
                      </select>
                    </div>
                    <div class="field">
                      <label>Assigned User</label>
                      <input type="text" id="mtask-user" value="${p.user.name}">
                    </div>
                    <div class="field">
                      <label>Due Date</label>
                      <input type="date" id="mtask-due" value="${todayStr}">
                    </div>
                    <div class="field">
                      <label>Reminder Date</label>
                      <input type="date" id="mtask-remind" value="${todayStr}">
                    </div>
                    <div class="field full">
                      <label>Instructions & Description</label>
                      <textarea id="mtask-desc" rows="3" placeholder="Enter detailed action required, contact coordinates, or hearing courtroom…"></textarea>
                    </div>
                  </div>
                </div>
                <div class="modal-f">
                  <button class="btn" data-act="close">Cancel</button>
                  <button class="btn primary" id="btn-submit-new-task">${icon('check', 14)} Create Task</button>
                </div>
              `);

              const submitBtn = document.getElementById('btn-submit-new-task');
              if (submitBtn) {
                submitBtn.onclick = () => {
                  const tName = (document.getElementById('mtask-name').value || '').trim() || 'Claim Follow-up';
                  const cId = document.getElementById('mtask-claim').value;
                  const tType = document.getElementById('mtask-type').value;
                  const dDate = document.getElementById('mtask-due').value || todayStr;
                  const desc = (document.getElementById('mtask-desc').value || '').trim() || tName;
                  TP.tasks.unshift({
                    id: 'TSK-' + (Date.now().toString().slice(-4)),
                    claimId: cId,
                    type: tType,
                    dueDate: dDate,
                    note: desc,
                    rule: 'Manual handler diary entry',
                    status: 'Open'
                  });
                  TP.closeAll();
                  TP.toast('Task "' + tName + '" created in diary', 'check');
                  draw();
                };
              }
            };
          }
          return;
        }

        if (st.view === 'intimated') {
          $('#thead').innerHTML = `<tr><th>Failure Ref</th><th>Channel</th><th>Ingestion Error / Rule Failure</th><th>Date</th><th>Payload Reference</th><th>Action</th></tr>`;
          $('#tbody').innerHTML = TP.intimatedBucket.map(b => `
            <tr>
              <td class="mono"><b>${b.id}</b></td>
              <td><span class="chip" style="--c:#2563eb">${esc(b.channel)}</span></td>
              <td style="color:#ef4444;font-weight:500">${esc(b.reason)}</td>
              <td class="mono">${b.date}</td>
              <td class="mono" style="color:var(--muted)">${esc(b.payload)}</td>
              <td><button class="btn sm primary" onclick="TP.toast('Reprocessing intimation ${b.id}...','refresh');this.closest('tr').style.opacity='0.4';">${icon('refresh', 13)} Reprocess</button></td>
            </tr>
          `).join('') || `<tr><td colspan="6"><div class="empty">No failed intimations in bucket</div></td></tr>`;
          $('#pager').innerHTML = `<span>Showing <b>${TP.intimatedBucket.length}</b> failed/pending intimations</span>`;
          $('#bulk').innerHTML = '';
          drawTabs();
          return;
        }

        const rows = filtered(); const pages = Math.max(1, Math.ceil(rows.length / st.size)); st.page = Math.min(st.page, pages);
        const slice = rows.slice((st.page - 1) * st.size, st.page * st.size);

        $('#thead').innerHTML = `<tr>
          <th style="width:36px"><input type="checkbox" id="all" ${slice.length && slice.every(c => st.sel.has(c.id)) ? 'checked' : ''}></th>
          ${th('id', 'Claim ID', 1)}
          ${th('claimant', 'Claimant', 1)}
          ${th('status', 'Status', 1)}
          ${th('priority', 'Priority', 1)}
          ${th('court', 'Court / Tribunal', 1)}
          ${th('nextAction', 'Next action', 1)}
          ${th('sla', 'SLA', 1)}
          ${st.view === 'team' ? th('o', 'Assigned To', 1) : ''}
          ${st.cols.reserve ? th('reserve', 'Reserve', 1) : ''}
          ${th('age', 'Age', 1)}
          <th style="width:72px;text-align:right">Actions</th>
        </tr>`;

        $('#tbody').innerHTML = slice.map(c => {
          const na = TP.nextActionOf(c);
          return `<tr data-id="${c.slug}" class="${st.sel.has(c.id) ? 'sel' : ''}">
            <td><input type="checkbox" data-sel="${c.id}" ${st.sel.has(c.id) ? 'checked' : ''}></td>
            <td class="id">${c.id}${c.pending ? ' <span title="Pending action" style="color:#f59e0b">●</span>' : ''}${c.onHold ? ' <span class="chip amber" style="font-size:10px;padding:1px 6px">Hold</span>' : ''}</td>
            <td>
              <div class="who-c">
                <div class="mini-av" style="--c:${TP.PRIORITY[c.priority]}">${TP.initials(c.claimant)}</div>
                <div>${esc(c.claimant)}<span class="sub">${esc(c.loss)}</span></div>
              </div>
            </td>
            <td>${TP.statusChip(c.status)}</td>
            <td>${TP.prioChip(c.priority)}</td>
            <td><b>${esc(c.court || ('MACT ' + c.city))}</b></td>
            <td>
              <div style="font-weight:600;font-size:12px;color:var(--text)">${esc(na.text)}</div>
              <div class="sub mono" style="font-size:11px;color:${na.isOverdue ? '#ef4444' : na.isUrgent ? '#f59e0b' : 'var(--muted)'};display:flex;align-items:center;gap:4px">
                ${icon('calendar', 11)} ${esc(na.due)}
              </div>
            </td>
            <td>${TP.slaChip(c, p.slug)}</td>
            ${st.view === 'team' ? `<td>${esc(TP.ownerOf(c, p))}</td>` : ''}
            ${st.cols.reserve ? `<td class="mono">${TP.fmtLakh(c.reserve)}</td>` : ''}
            <td class="mono">${c.ageDays}d</td>
            <td class="wq-actions-cell" style="white-space:nowrap;text-align:right">
              <div style="display:inline-flex;align-items:center;gap:4px">
                <button type="button" class="icon-btn wq-action-btn wq-view-btn" data-act="view-claim" data-id="${c.slug}" title="View Claim Summary (Side Panel)" aria-label="View Claim Summary">
                  ${icon('eye', 14)}
                </button>
                <button type="button" class="icon-btn wq-action-btn wq-edit-btn" data-act="edit-claim" data-id="${c.slug}" title="Edit Work Item & Assignment" aria-label="Edit Work Item & Assignment">
                  ${icon('pencil', 13)}
                </button>
              </div>
            </td>
          </tr>`;
        }).join('') || `<tr><td colspan="${9 + (st.view === 'team' ? 1 : 0) + (st.cols.reserve ? 1 : 0)}"><div class="empty">${icon('inbox', 30)}<p style="margin-top:8px">No claims match these filters</p></div></td></tr>`;

        const pg = []; for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - st.page) <= 1) pg.push(i); else if (pg[pg.length - 1] !== '…') pg.push('…');
        $('#pager').innerHTML = `<span>Showing <b>${rows.length ? (st.page - 1) * st.size + 1 : 0}–${Math.min(rows.length, st.page * st.size)}</b> of <b>${num(rows.length)}</b> claims</span>
          <span class="sp"><button data-p="${st.page - 1}" ${st.page === 1 ? 'disabled' : ''}>‹</button>${pg.map(x => x === '…' ? '<span style="padding:0 4px">…</span>' : `<button data-p="${x}" class="${x === st.page ? 'on' : ''}">${x}</button>`).join('')}<button data-p="${st.page + 1}" ${st.page === pages ? 'disabled' : ''}>›</button></span>`;
        const n = st.sel.size;
        $('#bulk').innerHTML = n ? `<div class="bulk"><b>${n} selected</b>${p.slug === 'claims_handler' || p.slug === 'claims_manager' ? `<button class="btn sm" data-bulk="assign">${icon('user', 14)} Assign to me</button>` : ''}<button class="btn sm" data-bulk="adv">${icon('arrowRight', 14)} Advance status</button><button class="btn sm" data-bulk="csv">${icon('download', 14)} Export</button><button class="btn sm" data-bulk="clr">${icon('x', 14)}</button></div>` : '';
        drawTabs();
      };
      draw();

      /* events */
      $('#tabs').addEventListener('click', e => {
        const b = e.target.closest('.tab');
        if (!b) return;
        st.status = '';
        st.stage = b.dataset.k || '';
        st.page = 1;
        if (st.view === 'tasks' || st.view === 'intimated') {
          st.view = 'my';
          const vw = $('#view');
          if (vw) {
            vw.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === 'my'));
          }
        }
        draw();
      });
      $('#fchips').addEventListener('click', e => { const x = e.target.closest('[data-x]'); if (!x) return; st[x.dataset.x === 'hearing' ? 'hearing' : x.dataset.x] = x.dataset.x === 'hearing' ? '' : false; draw(); });
      $('#qs').addEventListener('input', e => { st.text = e.target.value.trim(); st.page = 1; draw(); });
      $('#f-sla').addEventListener('change', e => { st.sla = e.target.value; st.page = 1; draw(); });
      $('#f-pr').addEventListener('change', e => { st.priority = e.target.value; st.page = 1; draw(); });
      $('#f-ty').addEventListener('change', e => { st.type = e.target.value; st.page = 1; draw(); });
      const vw = $('#view'); if (vw) vw.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.view = b.dataset.v; vw.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); st.page = 1; draw(); });
      const exp = $('#exp'); if (exp) exp.addEventListener('click', () => { TP.exportCSV(filtered(), (opts.all ? 'claims' : p.slug + '-queue'), p.slug); TP.toast('Exported ' + filtered().length + ' claims to CSV', 'download'); });

      $('#thead').addEventListener('click', e => {
        const s = e.target.closest('[data-sort]'); if (s) { const k = s.dataset.sort; st.sort = { k, dir: st.sort.k === k ? -st.sort.dir : 1 }; draw(); return; }
        if (e.target.id === 'all') { const rows = filtered().slice((st.page - 1) * st.size, st.page * st.size); rows.forEach(c => e.target.checked ? st.sel.add(c.id) : st.sel.delete(c.id)); draw(); }
      });
      $('#tbody').addEventListener('click', e => {
        const cb = e.target.closest('[data-sel]');
        if (cb) {
          cb.checked ? st.sel.add(cb.dataset.sel) : st.sel.delete(cb.dataset.sel);
          draw();
          return;
        }

        const editBtn = e.target.closest('[data-act="edit-claim"]');
        if (editBtn) {
          e.stopPropagation();
          e.preventDefault();
          const id = editBtn.dataset.id;
          const claim = TP.byId[id] || (TP.claims && TP.claims.find(x => x.id === id || x.slug === id));
          if (claim) {
            location.hash = `#/p/${p.slug}/work-item/${claim.slug}`;
          }
          return;
        }

        const viewBtn = e.target.closest('[data-act="view-claim"]');
        if (viewBtn) {
          e.stopPropagation();
          e.preventDefault();
          const id = viewBtn.dataset.id;
          const claim = TP.byId[id] || (TP.claims && TP.claims.find(x => x.id === id || x.slug === id));
          if (claim) openDrawer(claim);
          return;
        }

        const tr = e.target.closest('tr[data-id]');
        if (tr) openDrawer(TP.byId[tr.dataset.id]);
      });
      $('#pager').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) { st.page = +b.dataset.p; draw(); } });
      $('#bulk').addEventListener('click', e => {
        const b = e.target.closest('[data-bulk]'); if (!b) return; const ids = [...st.sel]; const cs = ids.map(id => TP.byId[id.replace('/', '-')]);
        if (b.dataset.bulk === 'clr') st.sel.clear();
        if (b.dataset.bulk === 'csv') TP.exportCSV(cs, 'selected-claims', p.slug);
        if (b.dataset.bulk === 'assign') { cs.forEach(c => c.handler = p.user.name); TP.toast(cs.length + ' claims assigned to you', 'user'); st.sel.clear(); }
        if (b.dataset.bulk === 'adv') { let k = 0; cs.forEach(c => { const nx = TP.STATUS[c.status].next[0]; if (nx && TP.canAct(p, c)) { TP.setStatus(c, nx, p.name); k++; } }); TP.toast(k ? k + ' claims advanced' : 'None of the selected claims can be advanced by your persona', k ? 'check' : 'alert'); st.sel.clear(); }
        draw();
      });

      function openDrawer(c) {
        const s = TP.STATUS[c.status]; const tl = TP.timelineOf(c).slice(-3).reverse(); const can = TP.canAct(p, c);
        TP.openDrawer(`<div class="drawer-h"><div class="grow" style="flex:1"><div style="font-size:12px;color:var(--muted)">Claim</div><h3 style="font-size:20px;color:var(--primary)">${c.id}</h3></div>${TP.statusChip(c.status)}<button class="icon-btn" data-act="close">${icon('x', 20)}</button></div>
        <div class="drawer-b">
          <div style="display:flex;gap:8px;margin-bottom:18px;flex-wrap:wrap">
            ${TP.prioChip(c.priority)}${TP.slaChip(c, p.slug)}${TP.chip(c.type, TP.TYPE_COLORS[c.type])}${c.inv ? TP.chip('Investigation', '#14b8a6') : ''}
            ${c.onHold ? '<span class="chip amber" style="--c:#f59e0b">● On Hold</span>' : ''}
          </div>
          <dl class="kv"><dt>Claimant</dt><dd>${esc(c.claimant)} (${c.age}, ${c.gender})</dd><dt>Loss type</dt><dd>${esc(c.loss)}</dd><dt>Stage / phase</dt><dd>${c.stage} · ${s.phase}</dd><dt>Insured</dt><dd>${esc(c.insured)}</dd><dt>Policy</dt><dd>${esc(c.policy)}</dd><dt>Vehicle</dt><dd>${esc(c.vehicle)}</dd><dt>Accident</dt><dd>${TP.fmtDate(c.accDate)} · ${esc(c.city)}</dd><dt>Police station</dt><dd>${esc(c.ps)} · ${esc(c.firNo)}</dd><dt>Reserve</dt><dd>${TP.fmtLakh(c.reserve)}</dd>${c.hearing ? `<dt>Next hearing</dt><dd>${TP.fmtDate(c.hearing)} · ${esc(c.court)}</dd>` : ''}<dt>Assigned to</dt><dd>${esc(TP.ownerOf(c, p))}</dd></dl>
          ${c.onHold ? `
            <div style="margin:14px 0;padding:10px 12px;background:rgba(245,158,11,0.08);border:1px solid #f59e0b;border-radius:6px;font-size:12px">
              <b style="color:#d97706">Claim is currently on hold</b>
              <div style="color:var(--text);margin-top:2px">Reason: ${esc(c.holdReason || 'Pending IO report')} · Review Date: ${esc(c.holdReviewDate || '2026-12-01')}</div>
            </div>
          ` : ''}
          <h4 style="margin:24px 0 12px">Recent activity</h4><div class="timeline">${tl.map(e => `<div class="ev" style="--c:${TP.TONES[TP.STATUS[e.s].tone]}"><b>${esc(e.text)}</b><small>${esc(e.actor)} · ${TP.fmtDate(e.t)}</small></div>`).join('')}</div></div>
        <div class="drawer-f" style="display:flex;gap:6px;flex-wrap:wrap">
          <a class="btn primary" style="flex:1;justify-content:center;min-width:120px" href="#/p/${p.slug}/claim/${c.slug}" data-act="close">Open claim ${icon('arrowRight', 16)}</a>
          ${c.onHold ? `
            <button class="btn" id="dr-resume-hold" style="color:#059669;display:inline-flex;align-items:center;gap:4px">${icon('play', 13)} Resume Claim</button>
          ` : `
            <button class="btn" id="dr-put-hold" style="color:#d97706;display:inline-flex;align-items:center;gap:4px">${icon('clock', 13)} Hold Claim</button>
          `}
          ${can && s.next[0] ? `<button class="btn" id="dr-adv">→ ${TP.STATUS[s.next[0]].short}</button>` : ''}
        </div>`);

        const ab = document.getElementById('dr-adv');
        if (ab) ab.addEventListener('click', () => { TP.setStatus(c, s.next[0], p.name); TP.closeAll(); TP.toast(c.id + ' → ' + TP.STATUS[s.next[0]].label, 'check'); draw(); });

        const resumeBtn = document.getElementById('dr-resume-hold');
        if (resumeBtn) {
          resumeBtn.addEventListener('click', () => {
            c.onHold = false;
            c.holdHistory = c.holdHistory || [];
            c.holdHistory.unshift({
              action: 'Resumed',
              date: new Date().toISOString().slice(0, 10),
              actor: p.user.name,
              remarks: 'Claim resumed from hold to active handling'
            });
            TP.closeAll();
            TP.toast('Claim ' + c.id + ' resumed successfully', 'check');
            draw();
          });
        }

        const holdBtn = document.getElementById('dr-put-hold');
        if (holdBtn) {
          holdBtn.addEventListener('click', () => {
            const todayStr = new Date().toISOString().slice(0, 10);
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#f59e0b">${icon('clock', 18)}</div>
                <h3>Place Claim on Hold / Pend (#227)</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Claim ID</label>
                    <input type="text" readonly value="${c.id}" style="background:var(--surface-2)">
                  </div>
                  <div class="field">
                    <label>Hold Reason</label>
                    <select id="modal-hold-reason">
                      <option value="Awaiting IO Chargesheet & Form VII">Awaiting IO Chargesheet & Form VII</option>
                      <option value="Criminal Court Proceedings Stay">Criminal Court Proceedings Stay</option>
                      <option value="High Court Revision Petition Pending">High Court Revision Petition Pending</option>
                      <option value="Claimant Medical Re-examination Scheduled">Claimant Medical Re-examination Scheduled</option>
                      <option value="Awaiting Subrogation Settlement from Co-Insurer">Awaiting Subrogation Settlement from Co-Insurer</option>
                    </select>
                  </div>
                  <div class="field">
                    <label>Hold Start Date</label>
                    <input type="date" id="modal-hold-start" value="${todayStr}">
                  </div>
                  <div class="field">
                    <label>Scheduled Review Date</label>
                    <input type="date" id="modal-hold-review" value="${new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10)}">
                  </div>
                  <div class="field full">
                    <label>Hold Remarks & Action Plan</label>
                    <textarea id="modal-hold-remarks" rows="3" placeholder="Enter detailed justification and diarized follow-up trigger…"></textarea>
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-submit-hold" style="background:#d97706;border-color:#d97706">${icon('check', 14)} Confirm Hold</button>
              </div>
            `);

            const confirmHold = document.getElementById('btn-submit-hold');
            if (confirmHold) {
              confirmHold.onclick = () => {
                const reason = document.getElementById('modal-hold-reason').value;
                const startDate = document.getElementById('modal-hold-start').value || todayStr;
                const revDate = document.getElementById('modal-hold-review').value;
                const remarks = (document.getElementById('modal-hold-remarks').value || '').trim() || reason;

                c.onHold = true;
                c.holdReason = reason;
                c.holdStartDate = startDate;
                c.holdReviewDate = revDate;
                c.holdRemarks = remarks;
                c.holdHistory = c.holdHistory || [];
                c.holdHistory.unshift({
                  action: 'Placed on Hold',
                  reason: reason,
                  startDate: startDate,
                  reviewDate: revDate,
                  actor: p.user.name,
                  remarks: remarks
                });

                TP.closeAll();
                TP.toast('Claim ' + c.id + ' placed on hold until ' + revDate, 'alert');
                draw();
              };
            }
          });
        }
      }
    };
    return { html, after };
  };

  /* ============================================================
     Dedicated Edit Work Item & Assignment Page
     ============================================================ */
  TP.pages.editWorkItem = function (p, idOrSlug, q) {
    p = p || (TP.ctx && TP.ctx.persona) || { slug: 'claims_handler', user: { name: 'Dakshata A A' } };
    const c = TP.byId[idOrSlug] || (TP.claims && TP.claims.find(x => x.id === idOrSlug || x.slug === idOrSlug));

    if (!c) {
      return {
        html: `
          <div class="card" style="padding:28px;text-align:center;max-width:560px;margin:30px auto">
            <div class="ico-tile" style="--c:#ef4444;margin:0 auto 12px">${icon('alert', 24)}</div>
            <h3 style="font-size:18px;margin-bottom:8px">Work Item Not Found</h3>
            <p style="color:var(--muted);font-size:13px;margin-bottom:18px">The requested claim work item could not be retrieved from the portfolio.</p>
            <a href="#/p/${p.slug}/queue" class="btn primary">${icon('chevronLeft', 14)} Return to Work Queue</a>
          </div>
        `,
        after() {}
      };
    }

    // Ensure assignment history is maintained
    if (!c.assignmentHistory || !c.assignmentHistory.length) {
      c.assignmentHistory = [
        {
          previousAssignee: 'System / Intake',
          newAssignee: c.handler || 'Dakshata A A',
          reassignedBy: 'System Auto-Allocation',
          date: TP.fmtDate(c.regDate || TP.today),
          reason: 'Initial allocation upon claim registration',
          remarks: 'Automatic workload routing based on state jurisdiction and loss category.'
        }
      ];
    }

    if (!c.taskDescription) {
      const na = TP.nextActionOf(c);
      c.taskDescription = `Review and execute pending milestone: ${na.text}. Follow up with concerned authorities, IO and legal counsel as per statutory guidelines.`;
    }

    const currentAssigneeName = c.handler || 'Dakshata A A';
    const currentEmp = TP.EMPLOYEES.find(e => e.name.toLowerCase() === currentAssigneeName.toLowerCase()) || {
      id: 'EMP-CH-305',
      name: currentAssigneeName,
      role: 'Claims Handler',
      dept: 'Claims Handling',
      email: currentAssigneeName.toLowerCase().replace(/\s+/g, '.') + '@smartclaims.com',
      activeClaims: 12
    };

    const na = TP.nextActionOf(c);
    const todayStr = new Date().toISOString().slice(0, 10);
    const defaultDueDate = na.due && !na.due.includes('—') ? na.due : TP.fmtDate(TP.addDays(TP.today, c.dueIn || 5));
    const defaultFollowup = c.followupDate || TP.fmtDate(TP.addDays(TP.today, 7));

    const html = `
      <div class="edit-wi-wrap">
        <!-- Top Navigation & Action Controls -->
        <div class="edit-wi-top-nav">
          <div class="edit-wi-top-left">
            <a href="#/p/${p.slug}/queue" class="edit-wi-back-btn">
              ${icon('chevronLeft', 14)} Back to Work Queue
            </a>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span style="font-size:12px;color:var(--muted)">Claim Number:</span>
              <b class="mono" style="font-size:16px;color:var(--primary)">${esc(c.id)}</b>
              ${TP.statusChip(c.status)}
              ${TP.prioChip(c.priority)}
              <span class="chip ${c.loss === 'Death' ? 'red' : 'blue'}" style="font-size:11px">${esc(c.loss)}</span>
            </div>
          </div>
          <div style="display:inline-flex;align-items:center;gap:8px">
            <button type="button" class="btn" id="ewi-btn-cancel-top">
              ${icon('x', 14)} Cancel
            </button>
            <button type="button" class="btn" id="ewi-btn-save-top">
              ${icon('check', 14)} Save Changes
            </button>
            <button type="button" class="btn primary" id="ewi-btn-reassign-top">
              ${icon('user', 14)} Reassign Work
            </button>
          </div>
        </div>

        <!-- Metric Summary Strip -->
        <div class="edit-wi-summary-bar">
          <div class="edit-wi-metric-card">
            <div class="edit-wi-metric-icon" style="color:var(--primary)">${icon('layers', 18)}</div>
            <div class="edit-wi-metric-data">
              <small>Current Stage / Phase</small>
              <b>${esc(c.stage)} · ${esc(TP.STATUS[c.status].phase)}</b>
            </div>
          </div>
          <div class="edit-wi-metric-card">
            <div class="edit-wi-metric-icon" style="color:#059669">${icon('user', 18)}</div>
            <div class="edit-wi-metric-data">
              <small>Currently Assigned To</small>
              <b>${esc(currentAssigneeName)}</b>
            </div>
          </div>
          <div class="edit-wi-metric-card">
            <div class="edit-wi-metric-icon" style="color:${na.isOverdue ? '#ef4444' : '#f59e0b'}">${icon('clock', 18)}</div>
            <div class="edit-wi-metric-data">
              <small>Next Action & Deadline</small>
              <b>${esc(na.due)} · ${esc(na.text)}</b>
            </div>
          </div>
          <div class="edit-wi-metric-card">
            <div class="edit-wi-metric-icon" style="color:#8b5cf6">${icon('wallet', 18)}</div>
            <div class="edit-wi-metric-data">
              <small>Reserve Exposure</small>
              <b>${TP.fmtLakh(c.reserve)}</b>
            </div>
          </div>
        </div>

        <!-- 2-Column Responsive Workspace Grid -->
        <div class="edit-wi-grid">
          
          <!-- LEFT COLUMN: A. Claim & Work Details + D. Assignment History -->
          <div style="display:flex;flex-direction:column;gap:16px">
            
            <!-- SECTION A: Claim & Work Details -->
            <div class="edit-wi-card">
              <div class="edit-wi-card-h">
                <h3>${icon('briefcase', 16)} A. Claim & Work Details</h3>
                <span style="font-size:11px;color:var(--muted)">Claim particulars & task description</span>
              </div>
              <div class="edit-wi-card-b">
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px 14px;font-size:12px">
                  <div>
                    <label style="display:block;font-size:11px;color:var(--muted);margin-bottom:2px">Claimant Name</label>
                    <div style="font-weight:600;color:var(--text)">${esc(c.claimant)} (${c.age || '—'}, ${c.gender || '—'})</div>
                  </div>
                  <div>
                    <label style="display:block;font-size:11px;color:var(--muted);margin-bottom:2px">Policy Number</label>
                    <div class="mono" style="font-weight:600;color:var(--text)">${esc(c.policy)}</div>
                  </div>
                  <div>
                    <label style="display:block;font-size:11px;color:var(--muted);margin-bottom:2px">Insured Vehicle</label>
                    <div class="mono" style="font-weight:600;color:var(--text)">${esc(c.vehicle)}</div>
                  </div>
                  <div>
                    <label style="display:block;font-size:11px;color:var(--muted);margin-bottom:2px">Accident Location & Date</label>
                    <div style="font-weight:600;color:var(--text)">${TP.fmtDate(c.accDate)} · ${esc(c.city)}</div>
                  </div>
                  <div>
                    <label style="display:block;font-size:11px;color:var(--muted);margin-bottom:2px">Police Station & FIR</label>
                    <div style="font-weight:600;color:var(--text)">${esc(c.ps)} · <span class="mono">${esc(c.firNo)}</span></div>
                  </div>
                  <div>
                    <label style="display:block;font-size:11px;color:var(--muted);margin-bottom:2px">Court / Tribunal</label>
                    <div style="font-weight:600;color:var(--text)">${esc(c.court || ('MACT ' + c.city))} ${c.caseNo ? `· <span class="mono">${esc(c.caseNo)}</span>` : ''}</div>
                  </div>
                  <div>
                    <label style="display:block;font-size:11px;color:var(--muted);margin-bottom:2px">Current Status</label>
                    <div>${TP.statusChip(c.status)}</div>
                  </div>
                  <div>
                    <label style="display:block;font-size:11px;color:var(--muted);margin-bottom:2px">Next Action</label>
                    <div style="font-weight:600;color:var(--primary)">${esc(na.text)}</div>
                  </div>
                </div>

                <div style="margin-top:4px">
                  <label for="ewi-task-desc" style="display:block;font-size:11.5px;font-weight:600;color:var(--text-2);margin-bottom:4px">
                    Task Description & Work Objectives
                  </label>
                  <textarea id="ewi-task-desc" rows="3" class="input full" style="font-size:12.5px;line-height:1.4;resize:vertical;padding:8px 10px;width:100%;box-sizing:border-box" placeholder="Describe specific instructions, investigation requirements or settlement milestones...">${esc(c.taskDescription)}</textarea>
                </div>
              </div>
            </div>

            <!-- SECTION D: Assignment History -->
            <div class="edit-wi-card">
              <div class="edit-wi-card-h">
                <h3>${icon('clipboardCheck', 16)} D. Assignment History</h3>
                <span style="font-size:11px;color:var(--muted)">Audit log of previous handovers</span>
              </div>
              <div class="edit-wi-card-b" style="padding:0">
                <div style="overflow-x:auto">
                  <table class="edit-wi-history-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Previous Assignee</th>
                        <th>New Assignee</th>
                        <th>Reassigned By</th>
                        <th>Reason & Remarks</th>
                      </tr>
                    </thead>
                    <tbody id="ewi-history-tbody">
                      ${c.assignmentHistory.map(h => `
                        <tr>
                          <td class="mono" style="font-weight:600;white-space:nowrap">${esc(h.date)}</td>
                          <td><span class="chip gray" style="font-size:11px">${esc(h.previousAssignee)}</span></td>
                          <td><span class="chip blue" style="font-size:11px;font-weight:600">${esc(h.newAssignee)}</span></td>
                          <td><small style="color:var(--muted)">${esc(h.reassignedBy)}</small></td>
                          <td>
                            <div style="font-weight:600;color:var(--text)">${esc(h.reason)}</div>
                            ${h.remarks ? `<div style="font-size:11px;color:var(--text-2);margin-top:2px"><em>${esc(h.remarks)}</em></div>` : ''}
                          </td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

          </div>

          <!-- RIGHT COLUMN: B. Assignment Details (MAIN) + C. Priority & SLA -->
          <div style="display:flex;flex-direction:column;gap:16px">
            
            <!-- SECTION B: Assignment Details (Main functionality) -->
            <div class="edit-wi-card highlight">
              <div class="edit-wi-card-h" style="background:color-mix(in srgb,var(--primary) 10%,var(--surface-2))">
                <h3 style="color:var(--primary)">${icon('users', 16)} B. Assignment Details</h3>
                <span class="chip blue" style="font-size:10px;font-weight:700">Primary Functionality</span>
              </div>
              <div class="edit-wi-card-b">
                <!-- Currently Assigned To -->
                <div>
                  <label style="display:block;font-size:11.5px;font-weight:600;color:var(--text-2);margin-bottom:4px">
                    Currently Assigned To
                  </label>
                  <div class="edit-wi-curr-emp">
                    <div style="display:flex;align-items:center;gap:10px">
                      <div class="mini-av" style="--c:#2563eb;width:34px;height:34px;font-size:12px">
                        ${TP.initials(currentEmp.name)}
                      </div>
                      <div>
                        <div style="font-weight:700;color:var(--text);font-size:13px">${esc(currentEmp.name)}</div>
                        <div style="font-size:11px;color:var(--muted)">${esc(currentEmp.role)} · ${esc(currentEmp.dept)} · <span class="mono">${esc(currentEmp.id)}</span></div>
                      </div>
                    </div>
                    <span class="chip green" style="font-size:10.5px">Active Assignee</span>
                  </div>
                </div>

                <!-- Reassign To (Searchable Employee Dropdown) -->
                <div>
                  <label for="ewi-reassign-select" style="display:block;font-size:11.5px;font-weight:600;color:var(--text-2);margin-bottom:4px">
                    Reassign To <span style="color:#ef4444">*</span>
                  </label>
                  <div style="position:relative;margin-bottom:6px">
                    <input type="text" id="ewi-emp-search" placeholder="Type to filter employees by name, ID or department…" class="input full" style="padding-left:28px;height:34px;font-size:12px;width:100%;box-sizing:border-box">
                    <span style="position:absolute;left:8px;top:9px;color:var(--muted)">${icon('search', 14)}</span>
                  </div>
                  <select id="ewi-reassign-select" class="select full" style="height:36px;font-size:12.5px;width:100%">
                    <option value="">-- Select Authorized Employee to Reassign --</option>
                    ${TP.EMPLOYEES.map(emp => `
                      <option value="${emp.id}" ${emp.name.toLowerCase() === currentAssigneeName.toLowerCase() ? 'data-is-current="1"' : ''}>
                        ${emp.name} — ${emp.role} (${emp.dept} · ${emp.id}) ${emp.name.toLowerCase() === currentAssigneeName.toLowerCase() ? '★ [Current Assignee]' : ''}
                      </option>
                    `).join('')}
                  </select>
                </div>

                <!-- Selected Employee Preview Box -->
                <div id="ewi-selected-preview" style="display:none">
                  <label style="display:block;font-size:11px;font-weight:600;color:var(--primary);margin-bottom:2px">
                    Selected New Assignee
                  </label>
                  <div class="edit-wi-emp-preview">
                    <div style="display:flex;align-items:center;gap:10px">
                      <div class="mini-av" id="ewi-preview-avatar" style="--c:#059669;width:32px;height:32px;font-size:11px">EA</div>
                      <div>
                        <div id="ewi-preview-name" style="font-weight:700;color:var(--text);font-size:12.5px">Employee Name</div>
                        <div id="ewi-preview-meta" style="font-size:11px;color:var(--muted)">Role · Department · ID</div>
                      </div>
                    </div>
                    <div style="text-align:right">
                      <span id="ewi-preview-workload" class="chip blue" style="font-size:10px">0 Active Claims</span>
                    </div>
                  </div>
                </div>

                <!-- Assignment Date & Assignment Reason -->
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
                  <div>
                    <label for="ewi-assign-date" style="display:block;font-size:11.5px;font-weight:600;color:var(--text-2);margin-bottom:4px">
                      Assignment Date
                    </label>
                    <input type="date" id="ewi-assign-date" value="${todayStr}" class="input full" style="height:34px;font-size:12px;width:100%;box-sizing:border-box">
                  </div>
                  <div>
                    <label for="ewi-assign-reason" style="display:block;font-size:11.5px;font-weight:600;color:var(--text-2);margin-bottom:4px">
                      Assignment Reason <span style="color:#ef4444">*</span>
                    </label>
                    <select id="ewi-assign-reason" class="select full" style="height:34px;font-size:12px;width:100%" required>
                      <option value="">-- Select Reason (Required) --</option>
                      <option value="Workload Balancing & Capacity Distribution">Workload Balancing & Capacity Distribution</option>
                      <option value="Handler Leave / Extended Absence">Handler Leave / Extended Absence</option>
                      <option value="Jurisdiction & Tribunal Specialization">Jurisdiction & Tribunal Specialization</option>
                      <option value="Escalation / High-Value Transition (> ₹25 Lakhs)">Escalation / High-Value Transition (> ₹25 Lakhs)</option>
                      <option value="DoA Matrix Threshold Reallocation">DoA Matrix Threshold Reallocation</option>
                      <option value="Senior Management Directive / Review">Senior Management Directive / Review</option>
                      <option value="Investigation / Specialized Assessment Handover">Investigation / Specialized Assessment Handover</option>
                      <option value="Other Handover">Other Handover</option>
                    </select>
                  </div>
                </div>

                <!-- Handover Remarks -->
                <div>
                  <label for="ewi-remarks" style="display:block;font-size:11.5px;font-weight:600;color:var(--text-2);margin-bottom:4px">
                    Remarks / Handover Instructions
                  </label>
                  <textarea id="ewi-remarks" rows="2" class="input full" style="font-size:12.5px;line-height:1.4;resize:vertical;padding:8px 10px;width:100%;box-sizing:border-box" placeholder="Specific notes, pending action items or special instructions for the new handler..."></textarea>
                </div>
              </div>
            </div>

            <!-- SECTION C: Priority & SLA -->
            <div class="edit-wi-card">
              <div class="edit-wi-card-h">
                <h3>${icon('clock', 16)} C. Priority & SLA</h3>
                <span style="font-size:11px;color:var(--muted)">Task escalation & calendar reminders</span>
              </div>
              <div class="edit-wi-card-b">
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
                  <div>
                    <label for="ewi-priority" style="display:block;font-size:11.5px;font-weight:600;color:var(--text-2);margin-bottom:4px">
                      Priority Level
                    </label>
                    <select id="ewi-priority" class="select full" style="height:34px;font-size:12px;width:100%">
                      <option value="Critical" ${c.priority === 'Critical' ? 'selected' : ''}>Critical (24h SLA)</option>
                      <option value="High" ${c.priority === 'High' ? 'selected' : ''}>High (3-5d SLA)</option>
                      <option value="Medium" ${c.priority === 'Medium' ? 'selected' : ''}>Medium (7-14d SLA)</option>
                      <option value="Low" ${c.priority === 'Low' ? 'selected' : ''}>Low (Standard)</option>
                    </select>
                  </div>
                  <div>
                    <label for="ewi-due-date" style="display:block;font-size:11.5px;font-weight:600;color:var(--text-2);margin-bottom:4px">
                      Due Date & SLA
                    </label>
                    <input type="text" id="ewi-due-date" value="${esc(defaultDueDate)}" class="input full" style="height:34px;font-size:12px;width:100%;box-sizing:border-box">
                  </div>
                </div>

                <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
                  <div>
                    <label for="ewi-followup-date" style="display:block;font-size:11.5px;font-weight:600;color:var(--text-2);margin-bottom:4px">
                      Follow-up Date
                    </label>
                    <input type="text" id="ewi-followup-date" value="${esc(defaultFollowup)}" class="input full" style="height:34px;font-size:12px;width:100%;box-sizing:border-box">
                  </div>
                  <div>
                    <label style="display:block;font-size:11.5px;font-weight:600;color:var(--text-2);margin-bottom:4px">
                      Current SLA Status
                    </label>
                    <div style="display:flex;align-items:center;height:34px;padding:0 8px">
                      ${TP.slaChip(c, p.slug)}
                    </div>
                  </div>
                </div>

                <div style="padding-top:4px;border-top:1px solid var(--border);display:flex;flex-direction:column;gap:6px">
                  <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--text);cursor:pointer">
                    <input type="checkbox" id="ewi-notify-email" checked>
                    <span>Send email notification & assignment summary to new assignee</span>
                  </label>
                  <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--text);cursor:pointer">
                    <input type="checkbox" id="ewi-sync-diary" checked>
                    <span>Add to assignee's daily work diary and calendar sync</span>
                  </label>
                </div>
              </div>
            </div>

          </div>

        </div>

        <!-- Sticky Bottom Actions -->
        <div class="edit-wi-bottom-bar">
          <button type="button" class="btn" id="ewi-btn-cancel-bottom">
            ${icon('x', 14)} Cancel
          </button>
          <div style="display:inline-flex;align-items:center;gap:8px">
            <button type="button" class="btn" id="ewi-btn-save-bottom">
              ${icon('check', 14)} Save Changes
            </button>
            <button type="button" class="btn primary" id="ewi-btn-reassign-bottom">
              ${icon('user', 14)} Reassign Work
            </button>
          </div>
        </div>
      </div>
    `;

    const after = (root) => {
      if (!root) return;
      const empSelect = root.querySelector('#ewi-reassign-select');
      const empSearch = root.querySelector('#ewi-emp-search');
      const previewBox = root.querySelector('#ewi-selected-preview');
      const previewName = root.querySelector('#ewi-preview-name');
      const previewMeta = root.querySelector('#ewi-preview-meta');
      const previewWorkload = root.querySelector('#ewi-preview-workload');
      const previewAvatar = root.querySelector('#ewi-preview-avatar');

      // Live search filter on employee dropdown
      if (empSearch && empSelect) {
        empSearch.addEventListener('input', (e) => {
          const q = e.target.value.toLowerCase().trim();
          Array.from(empSelect.options).forEach((opt, idx) => {
            if (idx === 0) return;
            const txt = opt.textContent.toLowerCase();
            opt.style.display = (!q || txt.includes(q)) ? '' : 'none';
          });
        });
      }

      // Live preview update on employee selection
      const updatePreview = () => {
        if (!empSelect || !previewBox) return;
        const empId = empSelect.value;
        const emp = TP.EMPLOYEES.find(e => e.id === empId);
        if (emp) {
          previewBox.style.display = 'block';
          if (previewName) previewName.textContent = emp.name;
          if (previewMeta) previewMeta.textContent = `${emp.role} · ${emp.dept} · ${emp.id} (${emp.email})`;
          if (previewWorkload) previewWorkload.textContent = `${emp.activeClaims} Active Claims`;
          if (previewAvatar) previewAvatar.textContent = TP.initials(emp.name);
        } else {
          previewBox.style.display = 'none';
        }
      };
      if (empSelect) empSelect.addEventListener('change', updatePreview);

      // Cancel button handler
      const handleCancel = () => {
        location.hash = `#/p/${p.slug}/queue`;
      };
      const btnCancelTop = root.querySelector('#ewi-btn-cancel-top');
      const btnCancelBottom = root.querySelector('#ewi-btn-cancel-bottom');
      if (btnCancelTop) btnCancelTop.onclick = handleCancel;
      if (btnCancelBottom) btnCancelBottom.onclick = handleCancel;

      // Save Changes button handler (saves priority, task description, followup without changing assignee)
      const handleSave = () => {
        const taskDesc = root.querySelector('#ewi-task-desc');
        const prioSel = root.querySelector('#ewi-priority');
        const followup = root.querySelector('#ewi-followup-date');

        if (taskDesc) c.taskDescription = taskDesc.value.trim() || c.taskDescription;
        if (prioSel) c.priority = prioSel.value;
        if (followup) c.followupDate = followup.value.trim() || c.followupDate;

        TP.touch();
        TP.toast(`Work item ${c.id} details updated successfully`, 'check');
        location.hash = `#/p/${p.slug}/queue`;
      };
      const btnSaveTop = root.querySelector('#ewi-btn-save-top');
      const btnSaveBottom = root.querySelector('#ewi-btn-save-bottom');
      if (btnSaveTop) btnSaveTop.onclick = handleSave;
      if (btnSaveBottom) btnSaveBottom.onclick = handleSave;

      // Reassign Work button handler
      const handleReassign = () => {
        if (p.readonly || p.slug === 'mis') {
          TP.toast('Your user role does not have authorization to reassign claims', 'alert');
          return;
        }

        const empId = empSelect ? empSelect.value : '';
        if (!empId) {
          TP.toast('Please select an authorized employee to reassign this work item', 'alert');
          if (empSelect) empSelect.focus();
          return;
        }

        const newEmp = TP.EMPLOYEES.find(e => e.id === empId);
        if (!newEmp) {
          TP.toast('Invalid employee selected', 'alert');
          return;
        }

        if (newEmp.name.toLowerCase() === currentAssigneeName.toLowerCase()) {
          TP.toast(`${newEmp.name} is already the active assignee on this claim. Choose another employee or click Save Changes.`, 'alert');
          if (empSelect) empSelect.focus();
          return;
        }

        const reasonSel = root.querySelector('#ewi-assign-reason');
        const reason = reasonSel ? reasonSel.value : '';
        if (!reason) {
          TP.toast('Assignment Reason is mandatory before reassigning work', 'alert');
          if (reasonSel) reasonSel.focus();
          return;
        }

        const remarksEl = root.querySelector('#ewi-remarks');
        const remarks = remarksEl ? remarksEl.value.trim() : '';
        const assignDateEl = root.querySelector('#ewi-assign-date');
        const assignDate = (assignDateEl && assignDateEl.value) ? assignDateEl.value : todayStr;

        const taskDesc = root.querySelector('#ewi-task-desc');
        const prioSel = root.querySelector('#ewi-priority');
        const followup = root.querySelector('#ewi-followup-date');

        if (taskDesc) c.taskDescription = taskDesc.value.trim() || c.taskDescription;
        if (prioSel) c.priority = prioSel.value;
        if (followup) c.followupDate = followup.value.trim() || c.followupDate;

        const prevAssignee = c.handler || 'Unassigned';
        c.handler = newEmp.name;

        c.assignmentHistory = c.assignmentHistory || [];
        c.assignmentHistory.unshift({
          previousAssignee: prevAssignee,
          newAssignee: newEmp.name,
          reassignedBy: p.user.name,
          date: assignDate,
          reason: reason,
          remarks: remarks
        });

        c.extra = c.extra || [];
        c.extra.push({
          t: new Date(),
          s: c.status,
          actor: p.user.name,
          text: `Work item reassigned from ${prevAssignee} to ${newEmp.name} (${reason})`
        });

        TP.touch();
        TP.toast(`Work item ${c.id} successfully reassigned to ${newEmp.name}`, 'user');
        location.hash = `#/p/${p.slug}/queue`;
      };
      const btnReassignTop = root.querySelector('#ewi-btn-reassign-top');
      const btnReassignBottom = root.querySelector('#ewi-btn-reassign-bottom');
      if (btnReassignTop) btnReassignTop.onclick = handleReassign;
      if (btnReassignBottom) btnReassignBottom.onclick = handleReassign;
    };

    return { html, after };
  };
})();
