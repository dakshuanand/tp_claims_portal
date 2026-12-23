/* ============================================================
   Work Queue
   ============================================================ */
(function () {
  'use strict';
  const TP = (window.TP = window.TP || {});
  const { icon, esc, num } = TP;
  TP.pages = TP.pages || {};
  const PO = ['Critical', 'High', 'Medium', 'Low'];
  const TEAM = ['Arjun Das', 'Nisha Ahmed', 'Kiran Rao'];
  const vehMakeModel = (c) => TP.makeModelOf ? TP.makeModelOf(c) : '—';
  const stageColorOf = (stage) => {
    const m = (TP.STAGES || []).find(s => s.key === stage);
    return m ? m.color : '#64748b';
  };
  const lossBadge = (c) => {
    const l = c.loss || 'Simple Injury';
    const map = {
      Death: { label: 'Death', color: '#ef4444' },
      'Grievous Injury': { label: 'Grievous Injury', color: '#f97316' },
      'Simple Injury': { label: 'Simple Injury', color: '#0ea5e9' },
      'TP Property Damage': { label: 'TPPD', color: '#8b5cf6' }
    };
    const cfg = map[l] || { label: l, color: '#64748b' };
    return `<span class="chip" style="--c:${cfg.color}" title="${esc(l)}">${esc(cfg.label)}</span>`;
  };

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

  // Enforce exact role-based canAct permissions
  if (!TP.canAct) {
    TP.canAct = (p, c) => {
      if (!p || p.readonly || p.slug === 'mis' || !c) return false;
      if (p.slug === 'claims_handler') {
        return ['intimated', 'nbnr', 'policy_validation', 'registered', 'under_investigation', 'offer_made', 'paid', 'closed'].includes(c.status);
      }
      if (p.slug === 'liability_assessor') return ['liability_assessment', 'quantum_assessment'].includes(c.status);
      if (p.slug === 'claims_approver') return ['pending_approval', 'offer_made', 'repudiated'].includes(c.status);
      if (p.slug === 'finance') return ['payment_initiated', 'payment_failed', 'award_compliance', 'paid'].includes(c.status);
      if (p.slug === 'legal_officer' || p.slug === 'advocate') return TP.isLegalStatus ? TP.isLegalStatus(c.status) : false;
      if (p.slug === 'claims_manager') return true;
      return Array.isArray(p.statuses) && p.statuses.includes(c.status);
    };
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
          due: daysLeft > 0 && !String(t.dueDate).startsWith('Scheduled') ? ('Scheduled: ' + t.dueDate) : t.dueDate,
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
          due: dl.days > 0 && !String(dl.due).startsWith('Scheduled') ? ('Scheduled: ' + dl.due) : dl.due,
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

  TP.pages.queue = (p, q) => {
    const isMgr = p.slug === 'claims_manager';
    const isManagerOrLead = isMgr;
    const defaultView = q.view || (isManagerOrLead ? 'team' : 'my');
    const st = {
      status: q.status || '',
      stage: q.stage || '',
      sla: q.sla || '',
      priority: q.priority || '',
      type: q.type || '',
      loss: q.loss || '',
      handler: q.handler || '',
      court: q.court || '',
      event: q.event || '',
      fatal: q.fatal === '1',
      major: q.major === '1',
      pending: q.pending === '1',
      inv: q.inv === '1',
      hearing: q.hearing || '',
      openClosed: q.closed === '1' ? 'closed' : 'open',
      view: defaultView,
      text: '',
      sort: { k: 'sla', dir: 1 },
      page: 1,
      size: 12,
      sel: new Set(),
      cols: { reserve: false },
      colsOpen: false,
      taskMode: q.taskMode === 'calendar' ? 'calendar' : 'list' // 'list' | 'calendar'
    };

    const isClosedClaim = (c) => c.status === 'closed' || c.status === 'repudiated' || c.stage === 'Archive';
    const displayStageOf = (c) => {
      if (c.status === 'liability_assessment' || c.status === 'quantum_assessment') return 'Liability & Quantum';
      const sg = (TP.STATUS[c.status] && TP.STATUS[c.status].stage) || c.stage || '—';
      return sg === 'Archive' ? 'Closure' : sg;
    };
    const base = () => TP.scopeOf(p);
    const queueBase = () => {
      const b = base();
      if (st.view === 'unassigned') return b.filter(c => !c.handler && !isClosedClaim(c));
      if (st.view === 'my') return b.filter(c => TP.ownerOf(c, p) === p.user.name);
      if (st.view === 'hold') return b.filter(c => c.onHold);
      if (st.view === 'tasks' || st.view === 'intimated') return isMgr ? b : b.filter(c => TP.ownerOf(c, p) === p.user.name);
      return b;
    };
    const hasMine = p.slug !== 'claimant';
    const isHandlerOrMgr = p.slug === 'claims_handler' || p.slug === 'claims_manager';

    const matchesBaseFilters = (c, skipSla) => {
      if (st.status && !st.status.split(',').includes(c.status)) return false;
      if (st.stage) {
        if (st.stage === 'Liability') {
          if (!['liability_assessment', 'quantum_assessment'].includes(c.status) && c.stage !== 'Liability') return false;
        } else if (st.stage === 'Closure') {
          if (c.stage !== 'Closure' && c.stage !== 'Archive' && !isClosedClaim(c)) return false;
        } else if (c.stage !== st.stage) {
          return false;
        }
      } else if (!st.status && st.view !== 'hold' && st.view !== 'tasks' && st.view !== 'intimated') {
        if (st.openClosed === 'closed' ? !isClosedClaim(c) : isClosedClaim(c)) return false;
      }
      if (st.priority && c.priority !== st.priority) return false;
      if (st.type && c.type !== st.type) return false;
      if (st.loss && c.loss !== st.loss) return false;
      if (st.handler) {
        if (st.handler === '__UNASSIGNED__' ? c.handler : c.handler !== st.handler) return false;
      }
      if (st.court && (c.court || c.city) !== st.court) return false;
      if (st.event && c.eventTag !== st.event) return false;
      if (st.fatal && !(c.loss === 'Death' || c.priority === 'Critical')) return false;
      if (st.major && !(Number(c.reserve) >= 25)) return false;
      if (st.pending && !c.pending) return false;
      if (st.inv && !c.inv) return false;
      if (st.hearing === 'week' && !(c.hearing && (c.hearing - TP.today) / 864e5 >= 0 && (c.hearing - TP.today) / 864e5 <= 7)) return false;
      if (!skipSla && st.sla) { const s = TP.sla(c, p.slug).state; if (st.sla === 'breached' && s !== 'breached') return false; if (st.sla === 'today' && s !== 'today') return false; if (st.sla === 'risk' && s !== 'risk') return false; if (st.sla === 'ok' && s !== 'ok') return false; }
      if (st.text) {
        const t = st.text.toLowerCase();
        const searchStr = [
          c.id, c.policy, c.vehicle, vehMakeModel(c), c.loss, c.type, c.stage,
          (TP.STATUS[c.status] && TP.STATUS[c.status].label),
          c.firNo, c.fir, c.caseNo, c.mactCase, c.claimant, c.advocate, c.court, c.insured
        ].filter(Boolean).join(' ').toLowerCase();
        if (!searchStr.includes(t)) return false;
      }
      return true;
    };

    const filtered = () => {
      let r = queueBase().filter(c => matchesBaseFilters(c, false));
      const k = st.sort.k, d = st.sort.dir; const so = Object.keys(TP.STATUS);
      const val = {
        id: c => c.n,
        claimant: c => c.claimant.toLowerCase(),
        type: c => (c.loss || '').toLowerCase(),
        vehicle: c => (c.vehicle || '').toLowerCase(),
        makeModel: c => vehMakeModel(c).toLowerCase(),
        stage: c => {
          const sg = c.stage === 'Archive' ? 'Closure' : c.stage;
          const idx = TP.STAGES.findIndex(s => s.key === sg);
          return idx === -1 ? 99 : idx;
        },
        status: c => TP.claimWorkflowStatusOf ? TP.claimWorkflowStatusOf(c).label.toLowerCase() : so.indexOf(c.status),
        priority: c => PO.indexOf(c.priority),
        court: c => (c.court || c.city || '').toLowerCase(),
        accDate: c => c.accDate ? new Date(c.accDate).getTime() : 0,
        regDate: c => (c.regDate || c.initDate) ? new Date(c.regDate || c.initDate).getTime() : 0,
        sla: c => { const s = TP.sla(c, p.slug); return s.d === null ? 999 : s.d; },
        dueDate: c => TP.nextActionOf(c).daysLeft,
        age: c => c.ageDays || 0,
        reserve: c => Number(c.reserve) || 0,
        nextAction: c => TP.nextActionOf(c).text.toLowerCase(),
        o: c => TP.ownerOf(c, p).toLowerCase()
      }[k];
      return r.sort((a, b) => {
        const x = val ? val(a) : 0, y = val ? val(b) : 0;
        return (x < y ? -1 : x > y ? 1 : 0) * d || a.n - b.n;
      });
    };

    const th = (k, label, sortable, cls = '') => `<th class="${sortable ? 'sortable' : ''}${cls ? ' ' + cls : ''}" ${sortable ? `data-sort="${k}"` : ''}>${label}${st.sort.k === k ? (st.sort.dir === 1 ? ' ▲' : ' ▼') : ''}</th>`;

    const html = `
<div class="wq-container" id="wq-container">
  <!-- Stationary Top Section: Open/Closed Summary Bar & Filter Toolbar -->
  <div class="wq-fixed-top" id="wq-fixed-top">
    <div class="wq-top-bar" id="wq-top-bar">
      <div class="wq-oc-tabs" id="wq-oc-tabs" role="tablist" aria-label="Claim open or closed filter">
        <button type="button" class="tab wq-oc-btn ${st.openClosed === 'open' ? 'on' : ''}" id="wq-oc-open" data-oc="open">Open Claims <em id="wq-open-cnt">0</em></button>
        <button type="button" class="tab wq-oc-btn ${st.openClosed === 'closed' ? 'on' : ''}" id="wq-oc-closed" data-oc="closed">Closed Claims <em id="wq-closed-cnt">0</em></button>
      </div>
      <div class="wq-summary-strip" id="wq-summary-strip">
        <div class="wq-sum-pill" title="Claims in current view">
          <span class="wq-sum-lbl">Claims</span>
          <b class="mono" id="wq-sum-count">0</b>
        </div>
        <button type="button" class="wq-ind-pill wq-ind-breached ${st.sla === 'breached' ? 'on' : ''}" id="wq-ind-breached" title="Filter breached SLA claims">Breached <b class="mono" id="wq-ind-breached-cnt">0</b></button>
        <button type="button" class="wq-ind-pill wq-ind-risk ${st.sla === 'risk' ? 'on' : ''}" id="wq-ind-risk" title="Filter at-risk SLA claims">At Risk <b class="mono" id="wq-ind-risk-cnt">0</b></button>
        <div class="wq-sum-pill" title="Total reserve in current queue">
          <span class="wq-sum-lbl">Reserve</span>
          <b class="mono" id="wq-sum-reserve">₹0.0 L</b>
        </div>
        <button type="button" class="wq-sum-pill wq-sum-btn" id="wq-sum-diary" title="Open Today's Diary tasks">
          ${icon('calendar', 13)}
          <span class="wq-sum-lbl">Today's Diary</span>
          <b class="mono" id="wq-sum-diary-cnt">0</b>
        </button>
        <button type="button" class="wq-sum-pill wq-sum-btn wq-sum-alert" id="wq-sum-alerts" title="Filter overdue SLA alerts">
          ${icon('alert', 13)}
          <span class="wq-sum-lbl">Alerts</span>
          <b class="mono" id="wq-sum-alerts-cnt">0</b>
        </button>
      </div>
      <div class="wq-task-controls" id="wq-task-controls"></div>
    </div>

    <div class="toolbar ${isMgr ? 'wq-toolbar--mgr' : ''}" id="toolbar">
      <div class="search">${icon('search', 16)}<input id="qs" aria-label="Search claims" placeholder="Search claim no., vehicle, claimant, insured, FIR, MACT…"></div>
      ${hasMine ? `
        <div class="seg" id="view">
          ${isMgr ? `
            <button data-v="team" class="${st.view === 'team' || st.view === 'unassigned' ? 'on' : ''}">Team Queue</button>
            <button data-v="hold" class="${st.view === 'hold' ? 'on' : ''}">On Hold</button>
            <button data-v="tasks" class="${st.view === 'tasks' ? 'on' : ''}">Tasks & Diary</button>
            <button data-v="intimated" class="${st.view === 'intimated' ? 'on' : ''}">Intimated Bucket</button>
          ` : `
            <button data-v="my" class="${st.view === 'my' ? 'on' : ''}">My Queue</button>
            ${isHandlerOrMgr ? `
              <button data-v="tasks" class="${st.view === 'tasks' ? 'on' : ''}">Tasks & Diary</button>
              <button data-v="hold" class="${st.view === 'hold' ? 'on' : ''}">On Hold</button>
              <button data-v="intimated" class="${st.view === 'intimated' ? 'on' : ''}">Intimated Bucket</button>
            ` : ''}
          `}
        </div>
      ` : ''}
      ${isMgr ? `<select class="select sm" id="f-handler" aria-label="Filter by handler"><option value="">All handlers</option><option value="__UNASSIGNED__">Unassigned</option>${(TP.HANDLERS || []).map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join('')}</select>` : ''}
      <select class="select sm" id="f-sla" aria-label="Filter by SLA"><option value="">All SLA</option><option value="breached">Breached / Overdue</option><option value="today">Due today</option><option value="risk">At risk (≤ 48h)</option><option value="ok">On track</option></select>
      <select class="select sm" id="f-pr" aria-label="Filter by priority"><option value="">All priorities</option>${PO.map(x => `<option>${x}</option>`).join('')}</select>
      <select class="select sm" id="f-ty" aria-label="Filter by claim type"><option value="">All claim types</option>${TP.TYPES.map(x => `<option>${x}</option>`).join('')}</select>
      <select class="select sm" id="f-loss" aria-label="Filter by loss category"><option value="">All losses</option><option>Death</option><option>Grievous Injury</option><option>Simple Injury</option><option>TP Property Damage</option></select>
      ${isMgr ? `<select class="select sm" id="f-court" aria-label="Filter by court"><option value="">All courts</option>${[...new Set(TP.claims.map(c => c.court).filter(Boolean))].sort().map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join('')}</select>` : ''}
      ${isMgr ? `<select class="select sm" id="f-evt" aria-label="Filter by event"><option value="">All events</option>${(TP.EVENTS || []).map(x => `<option value="${esc(x.id)}">${esc(x.id)}</option>`).join('')}</select>` : ''}
    </div>
    <div class="wq-chips-bar" id="wq-chips-bar">
      <span id="fchips" class="wq-chips-list"><span class="wq-chips-empty">No active filters</span></span>
      <button type="button" class="btn sm wq-clear-all" id="wq-clear-all" style="display:none">${icon('x', 12)} Clear All</button>
    </div>
  </div>

  <!-- Independently Scrollable Results Area -->
  <div class="wq-results-container" id="wq-results-container">
    <div class="card table-card wq-table-card">
      <div class="table-wrap wq-table-scroll" id="wq-table-scroll">
        <table class="t wq-table wq-table--fixed" id="wq-table">
          <colgroup id="wq-colgroup"></colgroup>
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
      if ($('#f-ty')) $('#f-ty').value = st.type;
      if ($('#f-loss')) $('#f-loss').value = st.loss;
      if ($('#f-handler')) $('#f-handler').value = st.handler;
      if ($('#f-court')) $('#f-court').value = st.court;
      if ($('#f-evt')) $('#f-evt').value = st.event;

      const drawTabs = () => {
        const qb = queueBase();
        const openCnt = qb.filter(c => !isClosedClaim(c)).length;
        const closedCnt = qb.filter(c => isClosedClaim(c)).length;
        if ($('#wq-open-cnt')) $('#wq-open-cnt').textContent = num(openCnt);
        if ($('#wq-closed-cnt')) $('#wq-closed-cnt').textContent = num(closedCnt);
        if ($('#wq-oc-open')) $('#wq-oc-open').classList.toggle('on', st.openClosed === 'open');
        if ($('#wq-oc-closed')) $('#wq-oc-closed').classList.toggle('on', st.openClosed === 'closed');

        const activeRows = (st.view === 'tasks' || st.view === 'intimated') ? qb : filtered();
        const reserveTotal = activeRows.reduce((acc, c) => acc + (Number(c.reserve) || 0), 0);
        const diaryPending = (TP.tasks || []).filter(t => t.status !== 'Completed').length;
        const slaScope = qb.filter(c => matchesBaseFilters(c, true));
        const brCnt = slaScope.filter(c => TP.sla(c, p.slug).state === 'breached').length;
        const rkCnt = slaScope.filter(c => TP.sla(c, p.slug).state === 'risk').length;

        if ($('#wq-sum-count')) $('#wq-sum-count').textContent = num(activeRows.length);
        if ($('#wq-sum-reserve')) $('#wq-sum-reserve').textContent = TP.fmtLakh ? TP.fmtLakh(reserveTotal) : ('₹' + reserveTotal.toFixed(1) + ' L');
        if ($('#wq-sum-diary-cnt')) $('#wq-sum-diary-cnt').textContent = num(diaryPending);
        if ($('#wq-sum-alerts-cnt')) $('#wq-sum-alerts-cnt').textContent = num(brCnt);
        if ($('#wq-ind-breached-cnt')) $('#wq-ind-breached-cnt').textContent = num(brCnt);
        if ($('#wq-ind-risk-cnt')) $('#wq-ind-risk-cnt').textContent = num(rkCnt);
        if ($('#wq-ind-breached')) $('#wq-ind-breached').classList.toggle('on', st.sla === 'breached');
        if ($('#wq-ind-risk')) $('#wq-ind-risk').classList.toggle('on', st.sla === 'risk');

        const ch = [];
        if (st.stage) ch.push(['stage', 'Stage: ' + (st.stage === 'Liability' ? 'Liability & Quantum' : st.stage)]);
        if (st.status) ch.push(['status', 'Status filtered']);
        if (st.sla) ch.push(['sla', 'SLA: ' + (st.sla === 'breached' ? 'Breached' : st.sla === 'risk' ? 'At Risk' : st.sla === 'today' ? 'Due Today' : 'On Track')]);
        if (st.priority) ch.push(['priority', 'Priority: ' + st.priority]);
        if (st.type) ch.push(['type', 'Type: ' + st.type]);
        if (st.loss) ch.push(['loss', 'Loss: ' + st.loss]);
        if (st.handler) ch.push(['handler', 'Handler: ' + (st.handler === '__UNASSIGNED__' ? 'Unassigned' : st.handler)]);
        if (st.court) ch.push(['court', 'Court: ' + st.court]);
        if (st.event) ch.push(['event', 'Event: ' + st.event]);
        if (st.text) ch.push(['text', 'Search: "' + st.text + '"']);
        if (st.pending) ch.push(['pending', 'Pending actions']);
        if (st.inv) ch.push(['inv', 'Active investigations']);
        if (st.hearing) ch.push(['hearing', 'Hearings this week']);
        if (st.fatal) ch.push(['fatal', 'Fatal / Priority']);
        if (st.major) ch.push(['major', 'Major Loss ≥ ₹25L']);
        if (st.view === 'unassigned') ch.push(['unassigned', 'Unassigned Only']);

        if ($('#fchips')) {
          $('#fchips').innerHTML = ch.length
            ? ch.map(c => `<span class="chip lg" style="--c:#2563eb">${esc(c[1])} <a data-x="${c[0]}" title="Remove filter" style="cursor:pointer">${icon('x', 12)}</a></span>`).join('')
            : '<span class="wq-chips-empty">No active filters</span>';
        }
        if ($('#wq-clear-all')) $('#wq-clear-all').style.display = ch.length ? 'inline-flex' : 'none';
        if ($('#wq-chips-bar')) $('#wq-chips-bar').classList.toggle('has-chips', ch.length > 0);
      };

      const applyColSchema = (widths) => {
        const scrollEl = $('#wq-table-scroll');
        const tblEl = (scrollEl && scrollEl.querySelector ? scrollEl.querySelector('table') : null) || $('#wq-table');
        const cgEl = $('#wq-colgroup');
        if (!widths || !widths.length) {
          if (cgEl) cgEl.innerHTML = '';
          if (tblEl) {
            if (tblEl.classList) tblEl.classList.remove('wq-table--fixed');
            if (tblEl.style && typeof tblEl.style.removeProperty === 'function') tblEl.style.removeProperty('--wq-tbl-w');
          }
          return;
        }
        const totalW = widths.reduce((sum, w) => sum + w, 0);
        if (cgEl) cgEl.innerHTML = widths.map(w => `<col style="width:${w}px">`).join('');
        if (tblEl) {
          if (tblEl.classList) tblEl.classList.add('wq-table--fixed');
          if (tblEl.style && typeof tblEl.style.setProperty === 'function') tblEl.style.setProperty('--wq-tbl-w', totalW + 'px');
        }
      };

      const draw = () => {
        const isIntBucket = st.view === 'intimated';
        const scrollEl = $('#wq-table-scroll');
        const tblEl = (scrollEl && scrollEl.querySelector ? scrollEl.querySelector('table') : null) || $('#wq-table');
        const cardEl = root.querySelector ? root.querySelector('.wq-table-card') : null;
        const taskCtrl = $('#wq-task-controls');
        if (scrollEl && scrollEl.classList) scrollEl.classList.toggle('wq-table-scroll--compact', isIntBucket);
        if (tblEl && tblEl.classList) tblEl.classList.toggle('wq-table--intimated', isIntBucket);
        if (cardEl && cardEl.classList) cardEl.classList.toggle('wq-table-card--compact', isIntBucket);
        if (taskCtrl && st.view !== 'tasks') taskCtrl.innerHTML = '';

        if (st.view === 'tasks') {
          if (taskCtrl) {
            taskCtrl.innerHTML = `
              <button type="button" class="btn sm ${st.taskMode === 'list' ? 'primary' : ''}" id="task-view-list">${icon('list', 13)} List View</button>
              <button type="button" class="btn sm ${st.taskMode === 'calendar' ? 'primary' : ''}" id="task-view-cal">${icon('calendar', 13)} Calendar View</button>
            `;
          }
          applyColSchema(st.taskMode === 'list' ? [100, 132, 165, 115, 310, 210, 115, 125] : null);
          $('#thead').innerHTML = st.taskMode === 'list' ? `
            <tr><th>Task ID</th><th>Claim Ref</th><th>Task Type</th><th>Due Date</th><th>Description / Instruction</th><th>Trigger Rule</th><th>Status</th><th class="wq-col-center">Action</th></tr>
          ` : '';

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
          $('#pager').innerHTML = `<span>Showing <b>${TP.tasks.length}</b> diary tasks</span><button type="button" class="btn sm primary" id="btn-create-task">${icon('plus', 13)} Create Task / Reminder</button>`;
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
                  <h3>Create Task / Diary Reminder</h3>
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
          applyColSchema([115, 140, 340, 120, 230, 135]);
          $('#thead').innerHTML = `<tr><th>Failure Ref</th><th>Channel</th><th>Ingestion Error / Rule Failure</th><th>Date</th><th>Payload Reference</th><th class="wq-col-center">Action</th></tr>`;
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

        if (isMgr && st.view === 'hold') {
          applyColSchema([38, 140, 185, 155, 150, 230, 155, 175]);
          $('#thead').innerHTML = `<tr>
            <th class="wq-col-chk"><input type="checkbox" id="all" aria-label="Select all claims on page" ${slice.length && slice.every(c => st.sel.has(c.id)) ? 'checked' : ''}></th>
            ${th('id', 'Claim', 1)}${th('claimant', 'Claimant', 1)}${th('status', 'Status', 1)}${th('o', 'Handler', 1)}<th>Hold Reason</th><th>Review Date</th><th class="wq-actions-th" style="text-align:right">Actions</th>
          </tr>`;
          $('#tbody').innerHTML = slice.map(c => `
            <tr data-id="${c.slug}" class="${st.sel.has(c.id) ? 'sel' : ''}">
              <td class="wq-col-chk"><input type="checkbox" data-sel="${c.id}" ${st.sel.has(c.id) ? 'checked' : ''}></td>
              <td class="id"><div class="wq-claim-id">${esc(c.id)}</div></td>
              <td><div class="wq-cell-main" title="${esc(c.claimant)}">${esc(c.claimant)}</div><span class="sub" title="${esc(c.loss)}">${esc(c.loss)}</span></td>
              <td>${TP.claimStatusChip(c)}</td>
              <td><div class="wq-cell-ellipsis" title="${esc(c.handler || 'Unassigned')}">${esc(c.handler || 'Unassigned')}</div></td>
              <td><div class="wq-cell-ellipsis" title="${esc(c.heldReason || c.holdReason || 'Pending review')}">${esc(c.heldReason || c.holdReason || 'Pending review')}</div></td>
              <td class="mono">${c.heldReviewDate ? 'Scheduled: ' + TP.fmtDate(c.heldReviewDate) : esc(c.holdReviewDate || 'Scheduled: Review pending')}</td>
              <td class="wq-actions-cell" style="white-space:nowrap;text-align:right">
                <button type="button" class="btn sm" data-mgr-release="${c.slug}" style="color:#059669">${icon('check', 12)} Release Hold</button>
                <a class="btn sm" href="#/p/${p.slug}/claim/${c.slug}">View</a>
              </td>
            </tr>
          `).join('') || `<tr><td colspan="8"><div class="empty">No claims currently on hold</div></td></tr>`;
          const pg = []; for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - st.page) <= 1) pg.push(i); else if (pg[pg.length - 1] !== '…') pg.push('…');
          $('#pager').innerHTML = `<span>Showing <b>${rows.length ? (st.page - 1) * st.size + 1 : 0}–${Math.min(rows.length, st.page * st.size)}</b> of <b>${num(rows.length)}</b> on-hold claims</span>
            <span class="sp"><button type="button" data-p="${st.page - 1}" ${st.page === 1 ? 'disabled' : ''}>‹</button>${pg.map(x => x === '…' ? '<span style="padding:0 4px">…</span>' : `<button type="button" data-p="${x}" class="${x === st.page ? 'on' : ''}">${x}</button>`).join('')}<button type="button" data-p="${st.page + 1}" ${st.page === pages ? 'disabled' : ''}>›</button></span>`;
          $('#bulk').innerHTML = '';
          drawTabs();
          return;
        }

        if (isMgr) {
          applyColSchema([38, 152, 176, 124, 96, 172, 136, 116, 66, 198, 162, 136, 108, 108]);
          $('#thead').innerHTML = `<tr>
            <th class="wq-col-chk"><input type="checkbox" id="all" aria-label="Select all claims on page" ${slice.length && slice.every(c => st.sel.has(c.id)) ? 'checked' : ''}></th>
            ${th('id', 'Claim', 1)}
            ${th('claimant', 'Claimant', 1)}
            ${th('status', 'Status', 1)}
            ${th('priority', 'Priority', 1)}
            ${th('court', 'Court / Tribunal', 1)}
            ${th('o', 'Handler', 1)}
            ${th('sla', 'SLA', 1, 'wq-col-center')}
            ${th('age', 'Age', 1, 'wq-col-center')}
            ${th('nextAction', 'Next action', 1)}
            ${th('makeModel', 'Make / Model', 1)}
            ${th('type', 'Loss Type', 1)}
            ${th('accDate', 'Loss Date', 1)}
            <th class="wq-actions-th" style="text-align:right">Actions</th>
          </tr>`;
          $('#tbody').innerHTML = slice.map(c => {
            const na = TP.nextActionOf(c);
            const slaInfo = TP.sla(c, p.slug);
            const isOverdueRow = slaInfo.state === 'breached' || na.isOverdue;
            const makeModel = vehMakeModel(c);
            const lossLabel = c.loss || c.type || '—';
            const lossDateDisplay = TP.fmtDate(c.accDate);
            const rowCls = [st.sel.has(c.id) ? 'sel' : '', isOverdueRow ? 'wq-row-overdue' : ''].filter(Boolean).join(' ');
            return `<tr data-id="${c.slug}" class="${rowCls}">
              <td class="wq-col-chk"><input type="checkbox" data-sel="${c.id}" aria-label="Select claim ${esc(c.id)}" ${st.sel.has(c.id) ? 'checked' : ''}></td>
              <td class="id">
                <div class="wq-claim-id">${esc(c.id)}${c.onHold ? ' <span class="chip amber" style="font-size:10px;padding:1px 6px">Hold</span>' : ''}${c.eventTag ? ` <span class="chip" style="--c:#8b5cf6;font-size:10px;padding:1px 6px">${esc(c.eventTag)}</span>` : ''}</div>
              </td>
              <td><div class="wq-cell-main" title="${esc(c.claimant)}">${esc(c.claimant)}</div><span class="sub" title="${esc(c.insured || 'Third Party')}">${esc(c.insured || 'Third Party')}</span></td>
              <td>${TP.claimStatusChip(c)}</td>
              <td>${TP.prioChip(c.priority)}</td>
              <td><div class="wq-cell-main" title="${esc(c.court || '—')}">${esc(c.court || '—')}</div><span class="sub" title="${esc(c.caseNo || c.city || 'Pre-litigation')}">${esc(c.caseNo || c.city || 'Pre-litigation')}</span></td>
              <td><div class="wq-cell-ellipsis" title="${esc(c.handler || 'Unassigned')}">${c.handler ? esc(c.handler) : '<span class="chip amber" style="font-size:10.5px">Unassigned</span>'}</div></td>
              <td class="wq-col-center">${TP.slaChip(c, p.slug)}</td>
              <td class="mono wq-col-center">${c.ageDays}d</td>
              <td class="wq-next-act-cell"><div class="wq-next-act-txt" title="${esc(na.text)}">${esc(na.text)}</div></td>
              <td><div class="wq-cell-ellipsis" title="${esc(makeModel)}">${esc(makeModel)}</div></td>
              <td><div class="wq-cell-ellipsis" title="${esc(lossLabel)}">${esc(lossLabel)}</div></td>
              <td class="mono">${esc(lossDateDisplay)}</td>
              <td class="wq-actions-cell" style="white-space:nowrap;text-align:right">
                <div style="display:inline-flex;align-items:center;gap:4px">
                  <button type="button" class="icon-btn wq-action-btn wq-view-btn" data-act="view-claim" data-id="${c.slug}" title="View Claim Summary">${icon('eye', 14)}</button>
                  <button type="button" class="icon-btn wq-action-btn wq-lifecycle-btn" data-act="lifecycle-claim" data-id="${c.slug}" title="Open Claim 360">${icon('fileEdit', 14)}</button>
                  <button type="button" class="icon-btn wq-action-btn wq-more-btn" data-act="row-menu" data-id="${c.slug}" title="More actions">${icon('moreVertical', 14)}</button>
                </div>
              </td>
            </tr>`;
          }).join('') || `<tr><td colspan="14"><div class="empty">${icon('inbox', 30)}<p style="margin-top:8px">No claims match these filters</p></div></td></tr>`;

          const pg = []; for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - st.page) <= 1) pg.push(i); else if (pg[pg.length - 1] !== '…') pg.push('…');
          $('#pager').innerHTML = `<span>Showing <b>${rows.length ? (st.page - 1) * st.size + 1 : 0}–${Math.min(rows.length, st.page * st.size)}</b> of <b>${num(rows.length)}</b> claims</span>
            <span class="sp"><button type="button" aria-label="Previous page" data-p="${st.page - 1}" ${st.page === 1 ? 'disabled' : ''}>‹</button>${pg.map(x => x === '…' ? '<span style="padding:0 4px">…</span>' : `<button type="button" data-p="${x}" class="${x === st.page ? 'on' : ''}">${x}</button>`).join('')}<button type="button" aria-label="Next page" data-p="${st.page + 1}" ${st.page === pages ? 'disabled' : ''}>›</button></span>`;
          const n = st.sel.size;
          $('#bulk').innerHTML = n ? `<div class="bulk"><b>${n} selected</b><button class="btn sm" data-bulk="mgr-reassign">${icon('users', 13)} Reassign</button><button class="btn sm" data-bulk="mgr-hearing">${icon('calendar', 13)} Update hearing dates</button><button class="btn sm" data-bulk="mgr-remind">${icon('bell', 13)} Send reminders</button><button class="btn sm" data-bulk="mgr-advocate">${icon('gavel', 13)} Change advocate</button><button class="btn sm" data-bulk="mgr-event">${icon('flag', 13)} Tag as event</button><button class="btn sm" data-bulk="clr">${icon('x', 14)}</button></div>` : '';
          drawTabs();
          return;
        }

        const showStageCol = !st.stage;
        const colCount = 15 + (showStageCol ? 1 : 0) + (st.view === 'team' ? 1 : 0);
        const claimColWidths = showStageCol
          ? (st.view === 'team'
            ? [38, 138, 132, 188, 146, 124, 116, 112, 122, 68, 110, 210, 168, 142, 112, 134, 108]
            : [38, 138, 132, 188, 146, 124, 116, 112, 122, 68, 110, 210, 168, 142, 112, 108])
          : (st.view === 'team'
            ? [38, 142, 136, 196, 124, 116, 112, 124, 70, 112, 220, 172, 146, 114, 136, 108]
            : [38, 142, 136, 196, 124, 116, 112, 124, 70, 112, 220, 172, 146, 114, 108]);
        applyColSchema(claimColWidths);

        $('#thead').innerHTML = `<tr>
          <th class="wq-col-chk"><input type="checkbox" id="all" aria-label="Select all claims on page" ${slice.length && slice.every(c => st.sel.has(c.id)) ? 'checked' : ''}></th>
          ${th('id', 'Claim Number', 1)}
          ${th('vehicle', 'Vehicle Reg. No.', 1)}
          ${th('claimant', 'Claimant / Insured Name', 1)}
          ${showStageCol ? th('stage', 'Claim Stage', 1) : ''}
          ${th('status', 'Claim Status', 1)}
          ${th('sla', 'TAT / SLA', 1, 'wq-col-center')}
          ${th('dueDate', 'Due Date', 1)}
          ${th('regDate', 'Registration Date', 1)}
          ${th('age', 'Ageing', 1, 'wq-col-center')}
          ${th('reserve', 'Reserve Amount', 1, 'wq-col-num')}
          ${th('nextAction', 'Next Action', 1)}
          ${th('makeModel', 'Make / Model', 1)}
          ${th('type', 'Loss Type', 1)}
          ${th('accDate', 'Loss Date', 1)}
          ${st.view === 'team' ? th('o', 'Assigned To', 1) : ''}
          <th class="wq-actions-th" style="text-align:center">Actions</th>
        </tr>`;

        $('#tbody').innerHTML = slice.map(c => {
          const na = TP.nextActionOf(c);
          const slaInfo = TP.sla(c, p.slug);
          const isOverdueRow = slaInfo.state === 'breached' || na.isOverdue;
          const isRiskRow = !isOverdueRow && (slaInfo.state === 'today' || slaInfo.state === 'risk' || na.isUrgent);
          const stageLabel = showStageCol ? displayStageOf(c) : '';
          const stageColor = showStageCol ? stageColorOf(stageLabel === 'Liability & Quantum' ? 'Investigation' : stageLabel) : '';
          const makeModel = vehMakeModel(c);
          const lossLabel = c.loss || c.type || '—';
          const lossDateDisplay = TP.fmtDate(c.accDate);
          const regDisplay = c.regDate ? TP.fmtDate(c.regDate) : 'Pending';
          const initDisplay = c.initDate ? TP.fmtDate(c.initDate) : TP.fmtDate(c.accDate);
          const dueColor = isOverdueRow ? '#ef4444' : isRiskRow ? '#d97706' : 'var(--text)';
          const rowCls = [st.sel.has(c.id) ? 'sel' : '', isOverdueRow ? 'wq-row-overdue' : ''].filter(Boolean).join(' ');

          return `<tr data-id="${c.slug}" class="${rowCls}">
            <td class="wq-col-chk"><input type="checkbox" data-sel="${c.id}" aria-label="Select claim ${esc(c.id)}" ${st.sel.has(c.id) ? 'checked' : ''}></td>
            <td class="id">
              <div class="wq-claim-id">${esc(c.id)}${c.pending ? ' <span title="Pending action" style="color:#f59e0b">●</span>' : ''}${c.onHold ? ' <span class="chip amber" style="font-size:10px;padding:1px 6px">Hold</span>' : ''}</div>
              ${isOverdueRow ? '<span class="wq-overdue-tag">Overdue</span>' : ''}
            </td>
            <td>
              <div class="mono wq-reg-no wq-cell-ellipsis" title="${esc(c.vehicle || 'Not captured')}">${esc(c.vehicle || 'Not captured')}</div>
            </td>
            <td>
              <div class="wq-cell-main" title="${esc(c.claimant)}">${esc(c.claimant)}</div>
              <span class="sub" title="${esc(c.insured || 'Third Party')}">${esc(c.insured || 'Third Party')}</span>
            </td>
            ${showStageCol ? `<td><span class="chip dot" style="--c:${stageColor}">${esc(stageLabel)}</span></td>` : ''}
            <td>${TP.claimStatusChip(c)}</td>
            <td class="wq-col-center">${TP.slaChip(c, p.slug)}</td>
            <td>
              <div class="mono wq-due-val" style="color:${dueColor};font-weight:${isOverdueRow || isRiskRow ? '700' : '600'}">
                ${esc(na.due)}
              </div>
            </td>
            <td>
              <div class="mono wq-cell-ellipsis" style="font-weight:600;color:var(--text)">${c.regDate ? esc(regDisplay) : '<span style="color:var(--muted);font-weight:500">Reg. Pending</span>'}</div>
              <span class="sub mono" style="font-size:11px">Int: ${esc(initDisplay)}</span>
            </td>
            <td class="mono wq-col-center" style="font-weight:600;color:${c.ageDays > 180 ? '#d97706' : 'var(--text)'}">${c.ageDays}d</td>
            <td class="mono wq-col-num" style="font-weight:700;color:${TP.fmtReserve(c) === 'Not set' ? 'var(--muted)' : 'var(--text)'}">${TP.fmtReserve(c)}</td>
            <td class="wq-next-act-cell">
              <div class="wq-next-act-txt" title="${esc(na.text)}">${esc(na.text)}</div>
            </td>
            <td><div class="wq-cell-ellipsis" title="${esc(makeModel)}">${esc(makeModel)}</div></td>
            <td><div class="wq-cell-ellipsis" title="${esc(lossLabel)}">${esc(lossLabel)}</div></td>
            <td class="mono">${esc(lossDateDisplay)}</td>
            ${st.view === 'team' ? `<td><div class="wq-cell-ellipsis" title="${esc(TP.ownerOf(c, p))}">${esc(TP.ownerOf(c, p))}</div></td>` : ''}
            <td class="wq-actions-cell" style="white-space:nowrap;text-align:center">
              <div style="display:inline-flex;align-items:center;justify-content:center;gap:4px">
                <button type="button" class="icon-btn wq-action-btn wq-view-btn" data-act="view-claim" data-id="${c.slug}" title="View Claim Summary" aria-label="View Claim Summary">
                  ${icon('eye', 14)}
                </button>
                <button type="button" class="icon-btn wq-action-btn wq-lifecycle-btn" data-act="lifecycle-claim" data-id="${c.slug}" title="Open Claim Lifecycle" aria-label="Open Claim Lifecycle">
                  ${icon('fileEdit', 14)}
                </button>
                <button type="button" class="icon-btn wq-action-btn wq-more-btn" data-act="row-menu" data-id="${c.slug}" title="More actions" aria-label="More actions" aria-haspopup="menu" aria-expanded="false">
                  ${icon('moreVertical', 14)}
                </button>
              </div>
            </td>
          </tr>`;
        }).join('') || `<tr><td colspan="${colCount}"><div class="empty">${icon('inbox', 30)}<p style="margin-top:8px">No claims match these filters</p></div></td></tr>`;

        const pg = []; for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - st.page) <= 1) pg.push(i); else if (pg[pg.length - 1] !== '…') pg.push('…');
        $('#pager').innerHTML = `<span>Showing <b>${rows.length ? (st.page - 1) * st.size + 1 : 0}–${Math.min(rows.length, st.page * st.size)}</b> of <b>${num(rows.length)}</b> claims</span>
          <span class="sp"><button type="button" aria-label="Previous page" data-p="${st.page - 1}" ${st.page === 1 ? 'disabled' : ''}>‹</button>${pg.map(x => x === '…' ? '<span style="padding:0 4px">…</span>' : `<button type="button" data-p="${x}" class="${x === st.page ? 'on' : ''}">${x}</button>`).join('')}<button type="button" aria-label="Next page" data-p="${st.page + 1}" ${st.page === pages ? 'disabled' : ''}>›</button></span>`;
        const n = st.sel.size;
        $('#bulk').innerHTML = n ? `<div class="bulk"><b>${n} selected</b>${p.slug === 'claims_handler' || p.slug === 'claims_manager' ? `<button class="btn sm" data-bulk="assign">${icon('user', 14)} Assign to me</button>` : ''}<button class="btn sm" data-bulk="adv">${icon('arrowRight', 14)} Advance status</button><button class="btn sm" data-bulk="csv">${icon('download', 14)} Export</button><button class="btn sm" data-bulk="clr">${icon('x', 14)}</button></div>` : '';
        drawTabs();
      };
      draw();

      /* events */
      const ocTabs = $('#wq-oc-tabs');
      if (ocTabs) ocTabs.addEventListener('click', e => {
        const b = e.target.closest('[data-oc]');
        if (!b) return;
        st.openClosed = b.dataset.oc === 'closed' ? 'closed' : 'open';
        st.page = 1;
        if (st.view === 'tasks' || st.view === 'intimated') {
          st.view = isMgr ? 'team' : 'my';
          const vw = $('#view');
          if (vw) vw.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === st.view));
        }
        draw();
      });
      if ($('#wq-sum-diary')) $('#wq-sum-diary').addEventListener('click', () => {
        st.view = 'tasks'; st.page = 1;
        const vw = $('#view');
        if (vw) vw.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === 'tasks'));
        draw();
      });
      const toggleSlaQuick = (val) => {
        st.sla = st.sla === val ? '' : val;
        if ($('#f-sla')) $('#f-sla').value = st.sla;
        st.page = 1; draw();
      };
      if ($('#wq-sum-alerts')) $('#wq-sum-alerts').addEventListener('click', () => toggleSlaQuick('breached'));
      if ($('#wq-ind-breached')) $('#wq-ind-breached').addEventListener('click', () => toggleSlaQuick('breached'));
      if ($('#wq-ind-risk')) $('#wq-ind-risk').addEventListener('click', () => toggleSlaQuick('risk'));
      if ($('#wq-clear-all')) $('#wq-clear-all').addEventListener('click', () => {
        st.status = ''; st.stage = ''; st.sla = ''; st.priority = ''; st.type = ''; st.loss = '';
        st.handler = ''; st.court = ''; st.event = ''; st.text = '';
        st.fatal = false; st.major = false; st.pending = false; st.inv = false; st.hearing = '';
        if (st.view === 'unassigned') st.view = isMgr ? 'team' : 'my';
        $('#qs').value = ''; $('#f-sla').value = ''; $('#f-pr').value = '';
        if ($('#f-ty')) $('#f-ty').value = '';
        if ($('#f-loss')) $('#f-loss').value = '';
        if ($('#f-handler')) $('#f-handler').value = '';
        if ($('#f-court')) $('#f-court').value = '';
        if ($('#f-evt')) $('#f-evt').value = '';
        st.page = 1; draw();
      });
      $('#fchips').addEventListener('click', e => {
        const x = e.target.closest('[data-x]');
        if (!x) return;
        const k = x.dataset.x;
        if (k === 'hearing' || k === 'stage' || k === 'status' || k === 'sla' || k === 'priority' || k === 'type' || k === 'loss' || k === 'handler' || k === 'court' || k === 'event' || k === 'text') {
          st[k] = '';
          if (k === 'sla' && $('#f-sla')) $('#f-sla').value = '';
          if (k === 'priority' && $('#f-pr')) $('#f-pr').value = '';
          if (k === 'type' && $('#f-ty')) $('#f-ty').value = '';
          if (k === 'loss' && $('#f-loss')) $('#f-loss').value = '';
          if (k === 'handler' && $('#f-handler')) $('#f-handler').value = '';
          if (k === 'court' && $('#f-court')) $('#f-court').value = '';
          if (k === 'event' && $('#f-evt')) $('#f-evt').value = '';
          if (k === 'text' && $('#qs')) $('#qs').value = '';
        }
        else if (k === 'unassigned') st.view = isMgr ? 'team' : 'my';
        else st[k] = false;
        st.page = 1; draw();
      });
      $('#qs').addEventListener('input', e => { st.text = e.target.value.trim(); st.page = 1; draw(); });
      $('#f-sla').addEventListener('change', e => { st.sla = e.target.value; st.page = 1; draw(); });
      $('#f-pr').addEventListener('change', e => { st.priority = e.target.value; st.page = 1; draw(); });
      $('#f-ty').addEventListener('change', e => { st.type = e.target.value; st.page = 1; draw(); });
      if ($('#f-loss')) $('#f-loss').addEventListener('change', e => { st.loss = e.target.value; st.page = 1; draw(); });
      if ($('#f-handler')) $('#f-handler').addEventListener('change', e => { st.handler = e.target.value; st.page = 1; draw(); });
      if ($('#f-court')) $('#f-court').addEventListener('change', e => { st.court = e.target.value; st.page = 1; draw(); });
      if ($('#f-evt')) $('#f-evt').addEventListener('change', e => { st.event = e.target.value; st.page = 1; draw(); });
      const vw = $('#view'); if (vw) vw.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.view = b.dataset.v; vw.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); st.page = 1; draw(); });
      const exp = $('#exp'); if (exp) exp.addEventListener('click', () => { TP.exportCSV(filtered(), p.slug + '-queue', p.slug); TP.toast('Exported ' + filtered().length + ' claims to CSV', 'download'); });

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

        const releaseBtn = e.target.closest('[data-mgr-release]');
        if (releaseBtn) {
          e.stopPropagation();
          const c = TP.byId[releaseBtn.dataset.mgrRelease];
          if (c) {
            c.onHold = false;
            c.holdHistory = c.holdHistory || [];
            c.holdHistory.unshift({ action: 'Released by Manager', date: new Date().toISOString().slice(0, 10), actor: p.user.name, remarks: 'Hold released from Team Work Queue' });
            if (TP.addAudit) TP.addAudit(c, p.user.name, 'Hold Released', 'Released by Claims Manager');
            TP.touch();
            TP.toast(`Hold released for ${c.id}`, 'check');
            draw();
          }
          return;
        }

        const lifecycleBtn = e.target.closest('[data-act="lifecycle-claim"]');
        if (lifecycleBtn) {
          e.stopPropagation();
          e.preventDefault();
          closeRowMenu();
          const id = lifecycleBtn.dataset.id;
          const claim = TP.byId[id] || (TP.claims && TP.claims.find(x => x.id === id || x.slug === id));
          if (claim) {
            location.hash = `#/p/${p.slug}/claim/${claim.slug}`;
          }
          return;
        }

        const menuBtn = e.target.closest('[data-act="row-menu"]');
        if (menuBtn) {
          e.stopPropagation();
          e.preventDefault();
          const id = menuBtn.dataset.id;
          const claim = TP.byId[id] || (TP.claims && TP.claims.find(x => x.id === id || x.slug === id));
          if (claim) toggleRowMenu(menuBtn, claim);
          return;
        }

        const viewBtn = e.target.closest('[data-act="view-claim"]');
        if (viewBtn) {
          e.stopPropagation();
          e.preventDefault();
          closeRowMenu();
          const id = viewBtn.dataset.id;
          const claim = TP.byId[id] || (TP.claims && TP.claims.find(x => x.id === id || x.slug === id));
          if (claim) openDrawer(claim);
          return;
        }

        const tr = e.target.closest('tr[data-id]');
        if (tr) { closeRowMenu(); openDrawer(TP.byId[tr.dataset.id]); }
      });

      /* Row Three-Dot Menu + Reassign Claim Workflow */
      let activeRowMenuBtn = null;
      const getOrCreateRowMenu = () => {
        let m = document.getElementById('wq-row-menu');
        if (!m) {
          m = document.createElement('div');
          m.id = 'wq-row-menu';
          m.className = 'wq-row-menu';
          m.setAttribute('role', 'menu');
          document.body.appendChild(m);
        }
        return m;
      };
      const closeRowMenu = () => {
        const m = document.getElementById('wq-row-menu');
        if (m) m.classList.remove('open');
        if (activeRowMenuBtn) {
          activeRowMenuBtn.setAttribute('aria-expanded', 'false');
          activeRowMenuBtn = null;
        }
      };
      const openReassignClaimModal = (c) => {
        const currentAssigneeName = c.handler || 'Unassigned';
        const todayStr = new Date().toISOString().slice(0, 10);
        const meName = (p.user && p.user.name) || 'Dakshata A A';
        const meEmp = TP.EMPLOYEES.find(x => x.name.toLowerCase() === meName.toLowerCase()) || TP.EMPLOYEES[0];

        let savedPresence = 'online';
        try { savedPresence = localStorage.getItem('tp-user-presence') || 'online'; } catch (e) { }
        const personaPresenceByName = {};
        (TP.PERSONAS || []).forEach(pr => {
          if (pr.user && pr.user.name) personaPresenceByName[pr.user.name.toLowerCase()] = pr.presence || 'online';
        });
        const isEmployeeOnline = (emp) => {
          const low = emp.name.toLowerCase();
          if (low === meName.toLowerCase()) return savedPresence === 'online';
          if (personaPresenceByName[low]) return personaPresenceByName[low] === 'online';
          return emp.dept === 'Claims Handling';
        };

        const initialsOf = (name) => (TP.initials ? TP.initials(name) : name.split(/\s+/).map(x => x[0]).join('').slice(0, 2).toUpperCase());

        TP.openModal(`
          <div class="ra-modal" id="ra-modal-root">
            <div class="ra-head">
              <div class="ra-head-text">
                <h3>Reassign Claim (${esc(c.id)})</h3>
                <p class="ra-sub">${esc(c.claimant)} &middot; ${esc(c.loss || c.type)} &middot; Current Assignee: <b>${esc(currentAssigneeName)}</b></p>
              </div>
              <button type="button" class="ra-close-btn" data-act="close" title="Close" aria-label="Close modal">${icon('x', 18)}</button>
            </div>

            <div class="ra-body">
              <div class="ra-toolbar">
                <div class="ra-search-wrap">
                  <span class="ra-search-ico" aria-hidden="true">${icon('search', 15)}</span>
                  <input type="text" class="ra-search-input" id="rw-emp-search" placeholder="Search by name..." autocomplete="off">
                </div>
                <button type="button" class="ra-assign-me-btn" id="rw-btn-assign-me" title="Select ${esc(meName)}">
                  ${icon('user', 14)}
                  <span>Assign to Me</span>
                </button>
              </div>

              <input type="hidden" id="rw-emp-select" value="">

              <div class="ra-list-box" id="rw-emp-list" role="radiogroup" aria-label="Select employee to assign">
                ${TP.EMPLOYEES.map(emp => {
          const isCurrent = c.handler && emp.name.toLowerCase() === currentAssigneeName.toLowerCase();
          const online = isEmployeeOnline(emp);
          return `
                    <label class="ra-emp-row" data-emp-id="${esc(emp.id)}" data-emp-name="${esc(emp.name.toLowerCase())}">
                      <input type="radio" class="ra-radio" name="rw-emp-radio" value="${esc(emp.id)}">
                      <span class="ra-avatar-wrap">
                        <span class="ra-avatar">${esc(initialsOf(emp.name))}</span>
                        ${online ? '<span class="ra-online-dot" title="Online"></span>' : ''}
                      </span>
                      <span class="ra-emp-info">
                        <span class="ra-emp-name">${esc(emp.name)}${isCurrent ? ' <span class="ra-current-badge">Current</span>' : ''}</span>
                        <span class="ra-emp-role">${esc(emp.role)}</span>
                      </span>
                      <span class="ra-emp-tasks">${num(emp.activeClaims)} assigned tasks</span>
                    </label>`;
        }).join('')}
                <label class="ra-emp-row ra-unassign-row" data-emp-id="__UNASSIGN__" data-emp-name="unassign">
                  <input type="radio" class="ra-radio" name="rw-emp-radio" value="__UNASSIGN__">
                  <span class="ra-avatar-wrap">
                    <span class="ra-avatar ra-avatar-unassign">${icon('user', 14)}</span>
                  </span>
                  <span class="ra-emp-info">
                    <span class="ra-emp-name">Unassign</span>
                    <span class="ra-emp-role">Clear current assignee</span>
                  </span>
                  <span class="ra-emp-tasks">Unassigned pool</span>
                </label>
                <div class="ra-empty-search" id="rw-emp-empty" style="display:none">No matching employees found.</div>
              </div>

              <div class="ra-reason-block">
                <label class="ra-reason-lbl" for="rw-reason">Reason for Assignment <span class="ra-req">*</span></label>
                <textarea class="ra-reason-textarea" id="rw-reason" rows="3" placeholder="Explain why this claim is being reassigned..." required></textarea>
              </div>
            </div>

            <div class="ra-foot">
              <button type="button" class="ra-btn-cancel" data-act="close">Cancel</button>
              <button type="button" class="ra-btn-submit" id="btn-submit-rw-reassign">${icon('check', 15)} <span>Submit Assignment</span></button>
            </div>
          </div>
        `);

        const empSearch = document.getElementById('rw-emp-search');
        const empList = document.getElementById('rw-emp-list');
        const empSelectHidden = document.getElementById('rw-emp-select');
        const emptyMsg = document.getElementById('rw-emp-empty');
        const assignMeBtn = document.getElementById('rw-btn-assign-me');

        const syncSelectedRow = (val) => {
          if (empSelectHidden) empSelectHidden.value = val || '';
          if (!empList) return;
          empList.querySelectorAll('.ra-emp-row').forEach(row => {
            const isMatch = row.getAttribute('data-emp-id') === val;
            row.classList.toggle('selected', isMatch);
            const radio = row.querySelector('.ra-radio');
            if (radio) radio.checked = isMatch;
          });
        };

        if (empList) {
          empList.addEventListener('change', (ev) => {
            if (ev.target && ev.target.classList && ev.target.classList.contains('ra-radio')) {
              syncSelectedRow(ev.target.value);
            }
          });
          empList.addEventListener('click', (ev) => {
            const row = ev.target && ev.target.closest && ev.target.closest('.ra-emp-row');
            if (row) {
              const id = row.getAttribute('data-emp-id');
              if (id) syncSelectedRow(id);
            }
          });
        }

        const filterEmployees = (query) => {
          if (!empList) return;
          const q = (query || '').toLowerCase().trim();
          let visibleCount = 0;
          empList.querySelectorAll('.ra-emp-row').forEach(row => {
            const nameText = (row.getAttribute('data-emp-name') || '') + ' ' + (row.textContent || '').toLowerCase();
            const show = !q || nameText.includes(q);
            row.style.display = show ? '' : 'none';
            if (show) visibleCount++;
          });
          if (emptyMsg) emptyMsg.style.display = visibleCount === 0 ? 'block' : 'none';
        };

        if (empSearch) {
          empSearch.addEventListener('input', (ev) => filterEmployees(ev.target.value));
        }

        if (assignMeBtn && meEmp) {
          assignMeBtn.onclick = () => {
            if (empSearch && empSearch.value) {
              empSearch.value = '';
              filterEmployees('');
            }
            syncSelectedRow(meEmp.id);
            const targetRow = empList && empList.querySelector(`.ra-emp-row[data-emp-id="${meEmp.id}"]`);
            if (targetRow && typeof targetRow.scrollIntoView === 'function') {
              targetRow.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            }
          };
        }

        const sub = document.getElementById('btn-submit-rw-reassign');
        if (sub) {
          sub.onclick = () => {
            if (p.readonly || p.slug === 'mis') { TP.toast('Role not authorized to reassign claims', 'alert'); return; }
            const selectedVal = empSelectHidden ? empSelectHidden.value : '';
            const isUnassign = selectedVal === '__UNASSIGN__';
            const newEmp = isUnassign ? null : TP.EMPLOYEES.find(x => x.id === selectedVal);
            if (!isUnassign && !newEmp) {
              TP.toast('Please select an employee or Unassign', 'alert');
              return;
            }
            if (!isUnassign && c.handler && newEmp.name.toLowerCase() === currentAssigneeName.toLowerCase()) {
              TP.toast(`${newEmp.name} is already the active assignee`, 'alert');
              return;
            }
            if (isUnassign && !c.handler) {
              TP.toast('This claim is already unassigned', 'alert');
              return;
            }
            const reasonEl = document.getElementById('rw-reason');
            const reason = reasonEl ? String(reasonEl.value || '').trim() : '';
            if (!reason) {
              TP.toast('Reason for Assignment is mandatory', 'alert');
              if (reasonEl && typeof reasonEl.focus === 'function') reasonEl.focus();
              return;
            }

            const prevAssignee = c.handler || 'Unassigned';
            const nextAssigneeLabel = isUnassign ? 'Unassigned' : newEmp.name;
            c.handler = isUnassign ? '' : newEmp.name;
            c.assignmentHistory = c.assignmentHistory || [];
            c.assignmentHistory.unshift({
              previousAssignee: prevAssignee,
              newAssignee: nextAssigneeLabel,
              reassignedBy: meName,
              date: todayStr,
              reason,
              remarks: reason
            });
            if (TP.addAudit) TP.addAudit(c, meName, `Reassigned (${prevAssignee} -> ${nextAssigneeLabel})`, reason);
            TP.touch();
            TP.closeAll();
            TP.toast(isUnassign ? `Claim ${c.id} unassigned` : `Claim ${c.id} reassigned to ${nextAssigneeLabel}`, 'user');
            draw();
          };
        }
      };
      const toggleRowMenu = (btn, claim) => {
        const m = getOrCreateRowMenu();
        const sameOpen = m.classList.contains('open') && activeRowMenuBtn === btn;
        closeRowMenu();
        if (sameOpen) return;
        m.innerHTML = `<button type="button" class="wq-row-menu-item" data-act="reassign-claim" data-id="${esc(claim.slug)}" role="menuitem">${icon('users', 13)} <span>Reassign Claim</span></button>`;
        m.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        activeRowMenuBtn = btn;
        if (typeof btn.getBoundingClientRect === 'function') {
          const r = btn.getBoundingClientRect();
          const mw = 172, mh = 44;
          const top = (r.bottom + mh + 8 > (window.innerHeight || 900)) ? Math.max(8, r.top - mh - 4) : (r.bottom + 4);
          const left = Math.max(8, r.right - mw);
          m.style.top = top + 'px';
          m.style.left = left + 'px';
        }
        const reassignBtn = m.querySelector('[data-act="reassign-claim"]');
        if (reassignBtn) {
          reassignBtn.onclick = (ev) => {
            ev.stopPropagation();
            closeRowMenu();
            openReassignClaimModal(claim);
          };
        }
      };

      if (TP._wqRowMenuOutside) document.removeEventListener('click', TP._wqRowMenuOutside);
      if (TP._wqRowMenuEsc) document.removeEventListener('keydown', TP._wqRowMenuEsc);
      TP._wqRowMenuOutside = (ev) => {
        const m = document.getElementById('wq-row-menu');
        if (m && !m.contains(ev.target) && (!activeRowMenuBtn || !activeRowMenuBtn.contains(ev.target))) {
          closeRowMenu();
        }
      };
      TP._wqRowMenuEsc = (ev) => { if (ev.key === 'Escape') closeRowMenu(); };
      document.addEventListener('click', TP._wqRowMenuOutside);
      document.addEventListener('keydown', TP._wqRowMenuEsc);
      const tblScroll = document.querySelector('.wq-table-scroll');
      if (tblScroll) tblScroll.addEventListener('scroll', closeRowMenu, { passive: true });
      $('#pager').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) { st.page = +b.dataset.p; draw(); } });
      $('#bulk').addEventListener('click', e => {
        const b = e.target.closest('[data-bulk]'); if (!b) return; const ids = [...st.sel]; const cs = ids.map(id => TP.byId[id.replace('/', '-')]).filter(Boolean);
        const bulkType = b.dataset.bulk;
        if (bulkType === 'clr') { st.sel.clear(); draw(); return; }
        if (bulkType === 'csv') { TP.exportCSV(cs, 'selected-claims', p.slug); draw(); return; }
        if (bulkType === 'assign') { cs.forEach(c => c.handler = p.user.name); TP.toast(cs.length + ' claims assigned to you', 'user'); st.sel.clear(); draw(); return; }
        if (bulkType === 'mgr-remind') {
          cs.forEach(c => { if (TP.addAudit) TP.addAudit(c, p.user.name, 'Manager Reminder Sent', 'Urgent follow-up reminder issued from Team Queue'); });
          TP.toast(`Sent reminders for ${cs.length} claim(s)`, 'bell');
          st.sel.clear(); draw(); return;
        }
        if (bulkType === 'mgr-reassign') {
          TP.openModal(`
            <div class="modal-h"><h3>Bulk Reassign (${cs.length} claims)</h3><button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 18)}</button></div>
            <div class="modal-b"><div class="form">
              <div class="field full"><label>New Handler *</label><select id="blk-h">${(TP.HANDLERS || []).map(h => `<option value="${esc(h)}">${esc(h)}</option>`).join('')}</select></div>
              <div class="field full"><label>Reason *</label><textarea id="blk-r" rows="2" placeholder="Mandatory reassignment reason…"></textarea></div>
            </div></div>
            <div class="modal-f"><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="blk-go">Reassign Selected</button></div>
          `);
          document.getElementById('blk-go').onclick = () => {
            const h = document.getElementById('blk-h').value;
            const r = (document.getElementById('blk-r').value || '').trim();
            if (!r) { TP.toast('Reassignment reason is mandatory', 'alert'); return; }
            cs.forEach(c => {
              const prev = c.handler || 'Unassigned';
              c.handler = h;
              if (TP.addAudit) TP.addAudit(c, p.user.name, `Bulk Reassigned (${prev} -> ${h})`, r);
            });
            TP.touch(); TP.closeAll(); st.sel.clear(); TP.toast(`Reassigned ${cs.length} claim(s) to ${h}`, 'user'); draw();
          };
          return;
        }
        if (bulkType === 'mgr-hearing') {
          const defDate = TP.addDays(TP.today, 7).toISOString().slice(0, 10);
          TP.openModal(`
            <div class="modal-h"><h3>Update Scheduled Hearing Dates (${cs.length})</h3><button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 18)}</button></div>
            <div class="modal-b"><div class="form"><div class="field full"><label>Scheduled Hearing Date *</label><input type="date" id="blk-hd" value="${defDate}"></div></div></div>
            <div class="modal-f"><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="blk-hd-go">Update Dates</button></div>
          `);
          document.getElementById('blk-hd-go').onclick = () => {
            const val = document.getElementById('blk-hd').value;
            if (!val) { TP.toast('Select a scheduled hearing date', 'alert'); return; }
            const dt = new Date(val);
            cs.forEach(c => { c.nextHearing = dt; if (TP.addAudit) TP.addAudit(c, p.user.name, 'Scheduled Hearing Updated', 'Scheduled: ' + TP.fmtDate(dt)); });
            TP.touch(); TP.closeAll(); st.sel.clear(); TP.toast(`Updated scheduled hearing date for ${cs.length} claim(s)`, 'calendar'); draw();
          };
          return;
        }
        if (bulkType === 'mgr-advocate') {
          const advs = (TP.PROVIDERS || []).filter(x => x.type === 'Advocate');
          TP.openModal(`
            <div class="modal-h"><h3>Change Panel Advocate (${cs.length})</h3><button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 18)}</button></div>
            <div class="modal-b"><div class="form">
              <div class="field full"><label>Target Panel Advocate *</label><select id="blk-adv">${advs.map(a => `<option value="${esc(a.name)}">${esc(a.name)} (${esc(a.jurisdiction)})</option>`).join('')}</select></div>
              <div class="field full"><label>Substitution Reason *</label><input type="text" id="blk-adv-r" placeholder="Reason for advocate change…"></div>
            </div></div>
            <div class="modal-f"><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="blk-adv-go">Change Advocate</button></div>
          `);
          document.getElementById('blk-adv-go').onclick = () => {
            const newAdv = document.getElementById('blk-adv').value;
            const r = (document.getElementById('blk-adv-r').value || '').trim() || 'Panel reallocation by Manager';
            cs.forEach(c => {
              const prevAdv = c.advocate || 'Not appointed';
              c.advocate = newAdv;
              if (TP.ADVOCATE_HISTORY) TP.ADVOCATE_HISTORY.unshift({ claimId: c.id, prevAdvocate: prevAdv, newAdvocate: newAdv, date: TP.today, reason: r });
              if (TP.addAudit) TP.addAudit(c, p.user.name, `Advocate Changed (${prevAdv} -> ${newAdv})`, r);
            });
            TP.touch(); TP.closeAll(); st.sel.clear(); TP.toast(`Updated advocate for ${cs.length} claim(s)`, 'gavel'); draw();
          };
          return;
        }
        if (bulkType === 'mgr-event') {
          TP.openModal(`
            <div class="modal-h"><h3>Tag Claims to Event (${cs.length})</h3><button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 18)}</button></div>
            <div class="modal-b"><div class="form"><div class="field full"><label>Catastrophe / Mass-Casualty Event</label><select id="blk-ev">${(TP.EVENTS || []).map(ev => `<option value="${esc(ev.id)}">${esc(ev.id)} · ${esc(ev.title)}</option>`).join('')}</select></div></div></div>
            <div class="modal-f"><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="blk-ev-go">Tag Event</button></div>
          `);
          document.getElementById('blk-ev-go').onclick = () => {
            const eid = document.getElementById('blk-ev').value;
            TP.tagClaimEvent(cs, eid, p.user.name);
            TP.closeAll(); st.sel.clear(); TP.toast(`Tagged ${cs.length} claim(s) to ${eid}`, 'flag'); draw();
          };
          return;
        }
        if (bulkType === 'adv') {
          let k = 0, blockedMsg = '';
          cs.forEach(c => {
            const nx = TP.STATUS[c.status].next[0];
            if (nx && nx !== 'repudiated' && TP.canAct(p, c)) {
              const res = TP.setStatus(c, nx, p.name, 'Bulk advance from Work Queue');
              if (!res || res.ok !== false) k++;
              else if (!blockedMsg) blockedMsg = res.reason;
            }
          });
          TP.toast(k ? k + ' claims advanced' : (blockedMsg || 'None of the selected claims can be advanced by your persona'), k ? 'check' : 'alert');
          st.sel.clear();
        }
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
          <dl class="kv"><dt>Claimant</dt><dd>${esc(c.claimant)}${c.age ? ` (${c.age}, ${c.gender})` : ''}</dd><dt>Loss type</dt><dd>${esc(c.loss)}</dd><dt>Stage / phase</dt><dd>${c.stage} · ${s.phase}</dd><dt>Insured</dt><dd>${esc(c.insured || 'Not captured')}</dd><dt>Policy</dt><dd>${esc(c.policy || 'Policy not captured')}</dd><dt>Vehicle</dt><dd>${esc(c.vehicle || 'Not captured')}</dd><dt>Accident</dt><dd>${TP.fmtDate(c.accDate)} · ${esc(c.city)}</dd><dt>Police station</dt><dd>${esc(c.ps || 'Not captured')} · ${esc(c.firNo || 'Not captured')}</dd><dt>Reserve</dt><dd>${TP.fmtReserve(c)}</dd>${c.nextHearing ? `<dt>Scheduled hearing</dt><dd>Scheduled: ${TP.fmtDate(c.nextHearing)} · ${esc(c.court || '')}</dd>` : (c.hearing ? `<dt>Last hearing</dt><dd>${TP.fmtDate(c.hearing)} · ${esc(c.court || '')}</dd>` : '')}<dt>Assigned to</dt><dd>${esc(TP.ownerOf(c, p))}</dd></dl>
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
          ${can && s.next[0]
            ? (s.next[0] === 'repudiated'
              ? `<button class="btn" disabled style="opacity:0.65;cursor:not-allowed">Open claim to Raise Denial</button>`
              : `<button class="btn" id="dr-adv">&rarr; ${TP.STATUS[s.next[0]].short}</button>`)
            : `<button class="btn" disabled style="opacity:0.65;cursor:not-allowed">${icon('lock', 12)} Owned by ${TP.statusOwner(c.status)}</button>`}
        </div>`);

        const ab = document.getElementById('dr-adv');
        if (ab) ab.addEventListener('click', () => {
          const res = TP.setStatus(c, s.next[0], p.name, 'Advanced from Work Queue drawer');
          if (res && res.ok === false) {
            TP.toast(res.reason, 'alert');
            return;
          }
          TP.closeAll();
          TP.toast(c.id + ' → ' + TP.STATUS[c.status].label, 'check');
          draw();
        });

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
                <h3>Place Claim on Hold / Pend</h3>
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
})();