/* ============================================================
   Data model – deterministic mock claims (1,248) + status model
   ============================================================ */
(function () {
  'use strict';
  const TP = (window.TP = window.TP || {});

  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  TP.hash = hash;

  const today = new Date(); today.setHours(0, 0, 0, 0);
  TP.today = today;
  TP.addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  TP.safePast = (base, n) => { const x = TP.addDays(base || today, n); return x > today ? new Date(today) : x; };
  TP.fmtDate = (d) => {
    if (!d) return '—';
    const x = d instanceof Date ? d : new Date(d);
    if (isNaN(x.getTime())) return String(d);
    return String(x.getDate()).padStart(2, '0') + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + x.getFullYear();
  };
  TP.fmtLakh = (l) => l >= 100 ? '₹' + (l / 100).toFixed(2) + ' Cr' : '₹' + l.toFixed(1) + ' L';
  TP.fmtReserve = (c) => {
    if (!c || ['intimated', 'nbnr', 'policy_validation'].includes(c.status)) return 'Not set';
    if (c.status === 'closed' && !(Number(c.reserve) > 0)) return '₹0.00 L';
    return Number(c.reserve) > 0 ? TP.fmtLakh(Number(c.reserve)) : 'Not set';
  };

  TP.TONES = { blue: '#2563eb', sky: '#0ea5e9', cyan: '#06b6d4', teal: '#14b8a6', indigo: '#6366f1', purple: '#8b5cf6', pink: '#ec4899', amber: '#f59e0b', orange: '#f97316', green: '#10b981', red: '#ef4444', gray: '#94a3b8' };

  const VEH_COMMERCIAL = ['Tata 407 LPT', 'Ashok Leyland Dost+', 'Eicher Pro 2049', 'Mahindra Bolero Pik-Up', 'Tata Ace Gold'];
  const VEH_BUS_TOURS = ['Ashok Leyland Lynx', 'Force Traveller 3350', 'Tata Starbus Urban', 'BharatBenz 1017 Coach'];
  const VEH_CAR_CAB = ['Maruti Suzuki Dzire VXi', 'Hyundai Creta 1.5 SX', 'Maruti Suzuki Swift VXi', 'Toyota Innova Crysta'];
  TP.makeModelOf = (c) => {
    if (!c) return '—';
    if (c.makeModel) return c.makeModel;
    if (c.vehicleInfo && c.vehicleInfo.makeModel) return c.vehicleInfo.makeModel;
    const h = hash(c.id || c.slug || String(c.n || ''));
    const ins = String(c.insured || '').toLowerCase();
    if (/transport|logistic|carrier|roadline|cargo|freight|builder/.test(ins)) return VEH_COMMERCIAL[h % VEH_COMMERCIAL.length];
    if (/travel|tour|bus/.test(ins)) return VEH_BUS_TOURS[h % VEH_BUS_TOURS.length];
    return VEH_CAR_CAB[h % VEH_CAR_CAB.length];
  };

  TP.claimWorkflowStatusOf = (c) => {
    if (!c || typeof c !== 'object') {
      const st = TP.STATUS[c];
      return { key: c || 'in_progress', label: st ? st.label : 'In Progress', cls: 'st-in-progress' };
    }
    if (c.status === 'closed') return { key: 'closed', label: 'Closed', cls: 'st-closed' };
    if (c.status === 'repudiated') return { key: 'repudiated', label: 'Repudiated', cls: 'st-repudiated' };
    if (c._returned || c.status === 'payment_failed' || (c.status === 'policy_validation' && c.n % 6 === 0) || (c.status === 'ws_due' && c.n % 5 === 0)) {
      return { key: 'returned', label: 'Returned', cls: 'st-returned' };
    }
    if (c.onHold) return { key: 'on_hold', label: 'On Hold', cls: 'st-on-hold' };
    if (c.status === 'reopened' || c._resubmitted || (c.n % 7 === 0 && !['intimated', 'nbnr', 'closed', 'repudiated'].includes(c.status))) {
      return { key: 'resubmitted', label: 'Resubmitted', cls: 'st-resubmitted' };
    }
    if (c.status === 'intimated' || c.status === 'nbnr') return { key: 'not_started', label: 'Not Started', cls: 'st-not-started' };
    if (['pending_approval', 'payment_initiated', 'award_compliance', 'recovery_pending', 'lok_adalat', 'paid'].includes(c.status)) {
      return { key: 'in_process', label: 'In Process', cls: 'st-in-process' };
    }
    return { key: 'in_progress', label: 'In Progress', cls: 'st-in-progress' };
  };

  /* Chart stages (catalogue stages grouped into 6 lifecycle buckets) */
  TP.STAGES = [
    { key: 'Intimation', color: '#2563eb' }, { key: 'Validation', color: '#06b6d4' }, { key: 'Investigation', color: '#14b8a6' },
    { key: 'Legal', color: '#6366f1' }, { key: 'Settlement', color: '#f59e0b' }, { key: 'Closure', color: '#10b981' }
  ];
  const STAGE_QUOTA = { Intimation: 342, Validation: 268, Investigation: 201, Legal: 142, Settlement: 98, Closure: 76, Archive: 121 };

  /* Configurable statuses (statuses & sub-statuses for pre-litigation, litigation, award, appeal, payment, recovery) */
  const S = (label, short, stage, tone, weight, next, phase) => ({ label, short, stage, tone, weight, next, phase });
  TP.STATUS = {
    intimated: S('Intimated', 'Intimated', 'Intimation', 'blue', 80, ['policy_validation', 'nbnr'], 'Pre-litigation'),
    nbnr: S('NBNR Parked', 'NBNR', 'Intimation', 'gray', 20, ['policy_validation'], 'Pre-litigation'),
    policy_validation: S('Policy Validation', 'Validation', 'Validation', 'cyan', 55, ['registered', 'nbnr'], 'Pre-litigation'),
    registered: S('Registered', 'Registered', 'Validation', 'teal', 45, ['under_investigation'], 'Pre-litigation'),
    under_investigation: S('Under Investigation', 'Investigation', 'Investigation', 'indigo', 46, ['liability_assessment'], 'Pre-litigation'),
    liability_assessment: S('Liability Assessment', 'Liability', 'Investigation', 'purple', 30, ['quantum_assessment', 'repudiated'], 'Pre-litigation'),
    quantum_assessment: S('Quantum Assessment', 'Quantum', 'Investigation', 'pink', 24, ['pending_approval'], 'Pre-litigation'),
    petition_received: S('Petition Received', 'Petition', 'Legal', 'sky', 18, ['ws_due'], 'Litigation'),
    ws_due: S('Written Statement Due', 'WS Due', 'Legal', 'red', 22, ['under_trial'], 'Litigation'),
    under_trial: S('Under Trial', 'Trial', 'Legal', 'indigo', 30, ['lok_adalat', 'award_passed'], 'Litigation'),
    lok_adalat: S('Lok Adalat', 'Lok Adalat', 'Legal', 'teal', 10, ['pending_approval'], 'Litigation'),
    award_passed: S('Award Passed', 'Award', 'Legal', 'purple', 8, ['award_compliance', 'appeal'], 'Award'),
    award_compliance: S('Award Compliance', 'Compliance', 'Legal', 'orange', 8, ['payment_initiated'], 'Award'),
    appeal: S('Appeal Filed', 'Appeal', 'Legal', 'amber', 6, ['award_compliance', 'closed'], 'Appeal'),
    pending_approval: S('Pending Approval', 'Approval', 'Settlement', 'amber', 38, ['offer_made', 'repudiated'], 'Decision'),
    offer_made: S('Offer Made', 'Offer', 'Settlement', 'sky', 20, ['payment_initiated', 'petition_received'], 'Decision'),
    payment_initiated: S('Payment Initiated', 'Payment', 'Settlement', 'blue', 30, ['paid', 'payment_failed'], 'Payment'),
    payment_failed: S('Payment Failed', 'Pay Failed', 'Settlement', 'red', 8, ['payment_initiated'], 'Payment'),
    paid: S('Paid – Closing', 'Paid', 'Closure', 'green', 32, ['recovery_pending', 'closed'], 'Payment'),
    repudiated: S('Repudiated', 'Repudiated', 'Closure', 'gray', 14, ['closed', 'reopened'], 'Closure'),
    recovery_pending: S('Recovery Pending', 'Recovery', 'Closure', 'orange', 20, ['closed'], 'Recovery'),
    reopened: S('Reopened', 'Reopened', 'Closure', 'purple', 10, ['under_investigation'], 'Closure'),
    closed: S('Closed', 'Closed', 'Archive', 'gray', 1, ['reopened'], 'Closure')
  };
  const ORDER = ['intimated', 'nbnr', 'policy_validation', 'registered', 'under_investigation', 'liability_assessment', 'quantum_assessment', 'petition_received', 'ws_due', 'under_trial', 'lok_adalat', 'award_passed', 'award_compliance', 'appeal', 'pending_approval', 'offer_made', 'payment_initiated', 'payment_failed', 'paid', 'recovery_pending', 'repudiated', 'reopened', 'closed'];
  const LEGAL = new Set(['petition_received', 'ws_due', 'under_trial', 'lok_adalat', 'award_passed', 'award_compliance', 'appeal']);
  TP.isLegalStatus = (s) => LEGAL.has(s);
  TP.PRIORITY = { Critical: '#ef4444', High: '#f97316', Medium: '#f59e0b', Low: '#10b981' };
  TP.TYPES = ['Road Accident', 'Hit & Run', 'Property Damage', 'Third Party Injury', 'Others'];
  TP.TYPE_COLORS = { 'Road Accident': '#0ea5e9', 'Hit & Run': '#38bdf8', 'Property Damage': '#f97316', 'Third Party Injury': '#8b5cf6', 'Others': '#2563eb' };
  const TYPE_QUOTA = { 'Road Accident': 524, 'Hit & Run': 225, 'Property Damage': 200, 'Third Party Injury': 150, 'Others': 149 };

  const FIRST = ['Arun', 'Priya', 'Karthik', 'Divya', 'Suresh', 'Lakshmi', 'Ramesh', 'Kavitha', 'Vignesh', 'Meena', 'Rajesh', 'Anitha', 'Manoj', 'Sangeetha', 'Prakash', 'Revathi', 'Naveen', 'Deepa', 'Senthil', 'Gayathri', 'Mohammed', 'Fathima', 'Rahul', 'Sneha', 'Vikram', 'Pooja', 'Abdul', 'Nisha', 'Harish', 'Swathi', 'Balaji', 'Janani', 'Gopal', 'Shalini', 'Murali', 'Bhavani'];
  const LAST = ['Kumar', 'Raj', 'Iyer', 'Nair', 'Reddy', 'Sharma', 'Pillai', 'Das', 'Rao', 'Singh', 'Menon', 'Gupta', 'Naidu', 'Krishnan', 'Patel', 'Khan', 'Joseph', 'Mohan', 'Shetty', 'Ahmed'];
  const INSURED = ['Sri Murugan Transports', 'Kaveri Logistics Pvt Ltd', 'Annai Travels', 'Rajan Agro Carriers', 'Metro City Cabs', 'Southern Roadlines', 'Vel Murugan Motors', 'Green Valley Tours', 'Balaji Cargo Movers', 'Chola Freight Services', 'Sakthi Bus Service', 'Sundaram Builders'];
  const PLACES = [
    { city: 'Chennai', st: 'TN', ps: 'Anna Salai PS', court: 'MACT Chennai', rto: 'TN 09' }, { city: 'Chennai', st: 'TN', ps: 'Adyar PS', court: 'MACT Chennai', rto: 'TN 07' },
    { city: 'Coimbatore', st: 'TN', ps: 'RS Puram PS', court: 'MACT Coimbatore', rto: 'TN 38' }, { city: 'Madurai', st: 'TN', ps: 'Tallakulam PS', court: 'MACT Madurai', rto: 'TN 58' },
    { city: 'Bengaluru', st: 'KA', ps: 'Koramangala PS', court: 'MACT Bengaluru', rto: 'KA 01' }, { city: 'Hyderabad', st: 'TS', ps: 'Banjara Hills PS', court: 'MACT Hyderabad', rto: 'TS 09' },
    { city: 'Mumbai', st: 'MH', ps: 'Andheri PS', court: 'MACT Mumbai', rto: 'MH 02' }, { city: 'Delhi', st: 'DL', ps: 'Dwarka PS', court: 'MACT Dwarka', rto: 'DL 01' },
    { city: 'Kolkata', st: 'WB', ps: 'Salt Lake PS', court: 'MACT Kolkata', rto: 'WB 02' }, { city: 'Pune', st: 'MH', ps: 'Hinjewadi PS', court: 'MACT Pune', rto: 'MH 12' }
  ];
  TP.HANDLERS = ['Dakshata A A', 'Karthik Raman', 'Meena Subramanian', 'Rohit Verma', 'Ananya Iyer', 'Imran Sheikh'];
  const ME = 'Dakshata A A';

  function apportion(total, weights) {
    const sum = weights.reduce((a, b) => a + b, 0);
    const raw = weights.map(w => (w / sum) * total); const base = raw.map(Math.floor);
    let rem = total - base.reduce((a, b) => a + b, 0);
    raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rem-- > 0) base[i]++; });
    return base;
  }
  function shuffle(arr, rnd) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1));[arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
  const pad = (n, l) => String(n).padStart(l, '0');
  const pick = (arr, r) => arr[Math.floor(r() * arr.length)];

  function build() {
    const rnd = mulberry32(20261106);
    const N = 1248;
    // statuses by stage quota
    let statuses = [];
    Object.keys(STAGE_QUOTA).forEach(stage => {
      const keys = ORDER.filter(k => TP.STATUS[k].stage === stage);
      const counts = apportion(STAGE_QUOTA[stage], keys.map(k => TP.STATUS[k].weight));
      keys.forEach((k, i) => { for (let j = 0; j < counts[i]; j++) statuses.push(k); });
    });
    shuffle(statuses, rnd);
    let types = [];
    Object.keys(TYPE_QUOTA).forEach(t => { for (let i = 0; i < TYPE_QUOTA[t]; i++) types.push(t); });
    shuffle(types, rnd);

    const claims = [];
    for (let i = 0; i < N; i++) {
      const n = i + 1, status = statuses[i], type = types[i], st = TP.STATUS[status];
      let loss;
      const r = rnd();
      if (type === 'Property Damage') loss = 'TP Property Damage';
      else if (type === 'Hit & Run') loss = r < .45 ? 'Death' : 'Grievous Injury';
      else if (type === 'Third Party Injury') loss = r < .55 ? 'Grievous Injury' : 'Simple Injury';
      else if (type === 'Road Accident') loss = r < .22 ? 'Death' : r < .6 ? 'Grievous Injury' : 'Simple Injury';
      else loss = r < .15 ? 'Death' : r < .5 ? 'Grievous Injury' : 'Simple Injury';
      const priority = loss === 'Death' ? (rnd() < .55 ? 'Critical' : 'High') : loss === 'Grievous Injury' ? (rnd() < .5 ? 'High' : 'Medium') : loss === 'Simple Injury' ? (rnd() < .6 ? 'Medium' : 'Low') : (rnd() < .6 ? 'Low' : 'Medium');
      const reserve = +(loss === 'Death' ? 15 + rnd() * 45 : loss === 'Grievous Injury' ? 4 + rnd() * 20 : loss === 'Simple Injury' ? .5 + rnd() * 4 : .3 + rnd() * 2.7).toFixed(1);
      const pl = PLACES[Math.floor(rnd() * PLACES.length)];
      const age = st.stage === 'Intimation' ? Math.floor(rnd() * 6) : st.stage === 'Validation' ? 2 + Math.floor(rnd() * 12) : st.stage === 'Investigation' ? 8 + Math.floor(rnd() * 70) : st.stage === 'Legal' ? 60 + Math.floor(rnd() * 640) : st.stage === 'Settlement' ? 40 + Math.floor(rnd() * 300) : 90 + Math.floor(rnd() * 700);
      const claimant = pick(FIRST, rnd) + ' ' + pick(LAST, rnd);
      const isPreReg = ['intimated', 'nbnr', 'policy_validation'].includes(status);
      const isPreInv = ['intimated', 'nbnr', 'policy_validation', 'registered'].includes(status);
      const litigated = LEGAL.has(status) || ((st.stage === 'Settlement' || st.stage === 'Closure' || st.stage === 'Archive') && rnd() < .55);
      const claimReserve = isPreReg ? 0 : reserve;
      const insuredName = pick(INSURED, rnd);
      const claimId = 'IN2025/' + pad(n, 5);
      claims.push({
        id: claimId, slug: 'IN2025-' + pad(n, 5), n, claimant, age: 18 + Math.floor(rnd() * 55), gender: rnd() < .62 ? 'Male' : 'Female',
        type, loss, status, stage: st.stage, priority, reserve: claimReserve, city: pl.city, ps: pl.ps, court: litigated ? pl.court : null, st: pl.st,
        policy: status === 'nbnr' ? null : ('POL/MTR/' + (2024 + Math.floor(rnd() * 2)) + '/' + pad(Math.floor(rnd() * 900000 + 100000), 6)),
        vehicle: pl.rto + ' ' + String.fromCharCode(65 + Math.floor(rnd() * 26)) + String.fromCharCode(65 + Math.floor(rnd() * 26)) + ' ' + pad(Math.floor(rnd() * 9000 + 1000), 4),
        makeModel: TP.makeModelOf({ id: claimId, n, insured: insuredName }),
        insured: insuredName, driver: isPreInv ? null : (pick(FIRST, rnd) + ' ' + pick(LAST, rnd)),
        occupation: null, monthlyIncome: null, hospital: null, driverDl: null, driverRelationship: null, legalHeirs: [],
        firNo: isPreReg && rnd() < 0.4 ? null : ('FIR ' + pad(Math.floor(rnd() * 900 + 100), 3) + '/' + (2025 - Math.floor(age / 365))),
        caseNo: litigated ? ('MCOP ' + pad(Math.floor(rnd() * 900 + 100), 3) + '/' + (2025 - Math.floor(age / 365))) : null,
        advocate: litigated ? pick(['Adv. R. Sankaranarayanan', 'Adv. M. Jayakumar', 'Adv. R. Lakshmi', 'Adv. S. Balasubramanian', 'Adv. K. Meenakshi', 'Adv. V. Karthikeyan'], rnd) : null,
        chassisNo: 'ME4JF5' + pad(Math.floor(rnd() * 900000 + 100000), 6),
        engineNo: 'G4LA' + pad(Math.floor(rnd() * 900000 + 100000), 6),
        mobileNo: '98401' + pad(Math.floor(rnd() * 90000 + 10000), 5),
        accDate: TP.addDays(today, -age - 3), regDate: isPreReg ? null : TP.addDays(today, -age), initDate: TP.addDays(today, -age), ageDays: age, litigated,
        handler: rnd() < .13 ? ME : pick(TP.HANDLERS.slice(1), rnd), dueIn: 7 + Math.floor(rnd() * 24), pending: false, inv: false, extra: []
      });
    }
    // storyline claims used on the dashboard alert panel: swap statuses so stage quotas stay exact
    const swapTo = (target, wantStatus, patch) => {
      if (target.status !== wantStatus) {
        const other = claims.find(x => x !== target && x.status === wantStatus && x.n > 40 && x.n !== 965 && x.n !== 958);
        const keep = { status: target.status, stage: target.stage, hearing: target.hearing, nextHearing: target.nextHearing, litigated: target.litigated, ageDays: target.ageDays };
        Object.assign(other, keep); Object.assign(target, { status: wantStatus, stage: TP.STATUS[wantStatus].stage, litigated: TP.isLegalStatus(wantStatus) });
      }
      Object.assign(target, patch);
    };
    const a = claims[964], b = claims[957];
    swapTo(a, 'ws_due', { handler: ME, type: 'Road Accident', loss: 'Death', priority: 'Critical', reserve: 42.5, ageDays: 210, city: 'Chennai', ps: 'Adyar PS', court: 'High Court bench – Madras', caseNo: 'MCOP 412/2025', advocate: 'Adv. R. Sankaranarayanan', chassisNo: 'ME4JF5166291', engineNo: 'G4LA881920', mobileNo: '9840123456', alert: 'MACT written statement reply due in High Court bench' });
    swapTo(b, 'under_investigation', { handler: ME, priority: 'High', reserve: 12.5, ageDays: 24, ps: 'Anna Salai PS', city: 'Chennai', caseNo: null, advocate: null, chassisNo: 'ME4JF5288102', engineNo: 'G4LA992011', mobileNo: '9840177234', alert: 'DAR FIR details pending verification from Anna Salai PS' });
    [a, b].forEach(x => { x.initDate = TP.addDays(today, -x.ageDays); x.regDate = TP.addDays(today, -x.ageDays); x.accDate = TP.addDays(today, -x.ageDays - 3); });
    a.dueIn = 1; b.dueIn = 2; a.pending = b.pending = true; b.inv = true;
    // controlled SLA / pending / investigation quotas (match dashboard headline numbers)
    const active = shuffle(claims.filter(c => c.stage !== 'Archive' && c.status !== 'paid' && c !== a && c !== b), rnd);
    active.slice(0, 24).forEach(c => c.dueIn = 0);
    active.slice(24, 36).forEach((c, idx) => {
      if (idx < 3) c.handler = ME;
      c.dueIn = -(1 + Math.floor(rnd() * 6));
    });
    active.slice(36, 150).forEach(c => c.dueIn = 1 + Math.floor(rnd() * 2));
    shuffle(active, rnd).slice(0, 84).forEach(c => c.pending = true);
    shuffle(claims.filter(c => c !== b && ['under_investigation', 'liability_assessment', 'registered', 'quantum_assessment'].includes(c.status)), rnd).slice(0, 37).forEach(c => c.inv = true);
    claims.forEach(c => {
      if (c.stage === 'Archive') c.dueIn = null;
      if (LEGAL.has(c.status)) {
        c.hearing = TP.addDays(today, -((hash(c.id) % 24) + 1));
        c.nextHearing = TP.addDays(today, (hash(c.id) % 21) + 2);
      } else {
        c.hearing = null;
        c.nextHearing = null;
      }
    });
    a.hearing = TP.addDays(today, -5);
    a.nextHearing = TP.addDays(today, 4);

    // Initial on-hold and fraud trigger states for handler
    claims.slice(10, 16).forEach((c, idx) => {
      c.onHold = true;
      c.heldReason = ['Awaiting rejoinder from claimant', 'Criminal trial outcome pending', 'High Court stay in force', 'Medico-legal case clarification', 'Investigation re-examination', 'Police charge sheet pending'][idx];
      c.heldReviewDate = TP.addDays(today, 10 + idx * 5);
      c.heldOn = TP.addDays(today, -5 - idx * 3);
      c.heldBy = 'Dakshata A A';
    });
    claims.slice(20, 29).forEach(c => { c.fraudTrigger = true; });

    // Claims Manager store seeding (strictly non-Dakshata claims so Handler's 147 claims remain intact)
    const mgrPool = claims.filter(c => c.handler !== ME && !['closed', 'paid', 'repudiated'].includes(c.status) && c.stage !== 'Archive' && !c.onHold);
    // 1. Unassigned claims (12 claims across courts, stages & loss types)
    mgrPool.slice(0, 12).forEach(c => {
      c.handler = '';
      c.unassignedSince = TP.addDays(today, -(1 + (c.n % 5)));
    });
    // 2. Reassignment requests submitted by handlers (5 claims)
    const reqReasons = ['Tribunal transfer jurisdiction mismatch', 'Handler on planned leave', 'High-value exposure escalation requested', 'Language & regional court alignment', 'Bandwidth balancing across desk'];
    mgrPool.slice(12, 17).forEach((c, idx) => {
      c.reassignmentRequest = {
        requestedBy: c.handler,
        reason: reqReasons[idx],
        requestedDate: TP.addDays(today, -(idx + 1)),
        suggestedTeam: c.reserve >= 25 || c.loss === 'Death' ? 'Senior / Legal Desk' : 'Claims Handling'
      };
    });
    // 3. Escalated claims (leave, inactivity, SLA breach)
    const escReasons = ['SLA Breach (>3d overdue)', 'Handler Leave Coverage', 'Inactivity (>14d no update)', 'SLA Breach (Critical Fatal)', 'Inactivity (>21d stalled)'];
    const escSteps = ['Level 2 – Claims Manager', 'Level 1 – Team Lead', 'Level 2 – Claims Manager', 'Level 3 – Zonal Head', 'Level 2 – Claims Manager'];
    mgrPool.slice(17, 22).forEach((c, idx) => {
      c.escalation = {
        reason: escReasons[idx],
        step: escSteps[idx],
        escalatedOn: TP.addDays(today, -(2 + idx))
      };
    });
    // 4. Mass-casualty / catastrophe event tags (#8, #29)
    claims.filter(c => c.st === 'TN' && c.handler !== ME && !['closed', 'repudiated'].includes(c.status)).slice(0, 4).forEach(c => { c.eventTag = 'EVT-2025-TN01'; });
    claims.filter(c => c.st === 'MH' && c.handler !== ME && !['closed', 'repudiated'].includes(c.status)).slice(0, 3).forEach(c => { c.eventTag = 'EVT-2025-MH02'; });
    // 5. Clock-stopped claims (#233)
    const stopReasons = [
      'Pending with Court – Tribunal adjournment',
      'Pending with Claimant – Succession & bank KYC',
      'Pending with Court – LCR awaited from Sessions',
      'Pending with Claimant – Disability Board appearance',
      'Pending with IO – Final charge sheet awaited',
      'Pending with Court – High Court stay order'
    ];
    claims.filter(c => c.litigated && !c.onHold && c.stage !== 'Archive').slice(0, 6).forEach((c, idx) => {
      c.clockStopped = true;
      c.clockStopReason = stopReasons[idx];
      c.clockStoppedOn = TP.addDays(today, -(8 + idx * 4));
      c.clockStopDays = 8 + idx * 4;
    });

    return claims;
  }

  TP.claims = build();
  TP.byId = {}; TP.claims.forEach(c => { TP.byId[c.slug] = c; });
  TP.version = 1;
  TP.touch = () => { TP.version++; scopeCache = {}; };

  /* SLA – each persona has an SLA on its own task step. Handler / Manager see the claim-level due date. */
  TP.sla = (c, slug) => {
    if (c.dueIn === null) return { d: null, state: 'na', label: '—' };
    let d = c.dueIn;
    if (slug && slug !== 'claims_handler' && slug !== 'claims_manager') {
      const h = hash(c.id + slug) % 100;
      d = h < 4 ? -(1 + (h % 5)) : h < 10 ? 0 : h < 24 ? 1 + (h % 2) : 3 + (h % 25);
    }
    const state = d < 0 ? 'breached' : d === 0 ? 'today' : d <= 2 ? 'risk' : 'ok';
    const label = d < 0 ? 'Overdue ' + (-d) + 'd' : d === 0 ? 'Due today' : d === 1 ? 'Due in 24h' : d === 2 ? '48h SLA' : 'Due in ' + d + 'd';
    return { d, state, label };
  };
  TP.SLA_COLOR = { breached: '#ef4444', today: '#f59e0b', risk: '#f97316', ok: '#10b981', na: '#94a3b8' };

  TP.addClaim = (f) => {
    const n = TP.claims.length + 1;
    const pl = PLACES[0];
    const isNbnr = !!(f.isNbnr || f.status === 'nbnr' || !f.policy);
    const stKey = f.status && TP.STATUS[f.status] ? f.status : (isNbnr ? 'nbnr' : 'intimated');
    const c = {
      id: 'IN2025/' + pad(n, 5), slug: 'IN2025-' + pad(n, 5), n, claimant: f.claimant || 'Unknown claimant', age: f.age || null, gender: f.gender || '—', type: f.type || 'Road Accident', loss: f.loss,
      status: stKey, stage: TP.STATUS[stKey].stage, priority: f.priority || (f.loss === 'Death' ? 'Critical' : f.loss === 'Grievous Injury' ? 'High' : 'Medium'), reserve: 0,
      city: f.place || pl.city, lat: f.lat ? +f.lat : null, lng: f.lng ? +f.lng : null, ps: f.ps || null, court: f.court || null, st: 'TN', policy: f.policy || null, vehicle: f.vehicle || null, insured: f.insured || 'Not captured', driver: f.driver || null,
      occupation: f.occupation || null, monthlyIncome: f.monthlyIncome || null, hospital: f.hospital || null, driverDl: f.driverDl || null, driverRelationship: f.driverRelationship || null, legalHeirs: f.legalHeirs || [],
      chassisNo: f.chassisNo || null, engineNo: f.engineNo || null, mobileNo: f.mobileNo || (f.intimator && f.intimator.phone) || null,
      firNo: f.fir || null, caseNo: f.caseNo || null, advocate: null, accDate: f.accDate ? new Date(f.accDate) : TP.addDays(today, -1), initDate: today, regDate: null, ageDays: 0, litigated: !!f.summons, handler: ME, dueIn: 1, pending: true, inv: false, extra: [{ t: new Date(), s: stKey, actor: 'Claims Intimation User', text: 'TP claim intimated via ' + (f.channel || 'portal') + ' – reference generated' }]
    };
    TP.claims.unshift(c); TP.byId[c.slug] = c; TP.touch(); return c;
  };

  TP.statusOwner = (status) => {
    if (['liability_assessment', 'quantum_assessment'].includes(status)) return 'Liability Assessor';
    if (status === 'pending_approval') return 'Claims Approver';
    if (['payment_initiated', 'payment_failed'].includes(status)) return 'Finance';
    if (TP.isLegalStatus ? TP.isLegalStatus(status) : LEGAL.has(status)) return 'Legal';
    if (status === 'recovery_pending') return 'Recovery Officer';
    if (status === 'repudiated') return 'Claims Approver';
    if (['intimated', 'nbnr', 'policy_validation', 'registered', 'under_investigation', 'offer_made', 'paid', 'closed', 'reopened'].includes(status)) return 'Claims Handler';
    return 'Claims Handler';
  };

  TP.canAct = (p, c) => {
    if (!p || p.readonly || p.slug === 'mis') return false;
    if (!c) return false;
    if (p.slug === 'claims_handler') {
      const handlerStatuses = ['intimated', 'nbnr', 'policy_validation', 'registered', 'under_investigation', 'offer_made', 'paid', 'closed'];
      return handlerStatuses.includes(c.status);
    }
    if (p.slug === 'liability_assessor') {
      return ['liability_assessment', 'quantum_assessment'].includes(c.status);
    }
    if (p.slug === 'claims_approver') {
      return ['pending_approval', 'offer_made', 'repudiated'].includes(c.status);
    }
    if (p.slug === 'finance') {
      return ['payment_initiated', 'payment_failed', 'award_compliance', 'paid'].includes(c.status);
    }
    if (p.slug === 'legal_officer' || p.slug === 'advocate') {
      return TP.isLegalStatus ? TP.isLegalStatus(c.status) : LEGAL.has(c.status);
    }
    if (p.slug === 'recovery') {
      return c.status === 'recovery_pending';
    }
    if (p.slug === 'intimation_user' || p.slug === 'call_centre') {
      return ['intimated', 'nbnr', 'policy_validation'].includes(c.status);
    }
    if (p.slug === 'investigation_unit' || p.slug === 'investigation') {
      return ['under_investigation', 'registered'].includes(c.status);
    }
    if (p.slug === 'surveyor' || p.slug === 'external_assessor') {
      return ['under_investigation', 'quantum_assessment', 'registered'].includes(c.status);
    }
    if (p.slug === 'qc' || p.slug === 'admin') {
      return false;
    }
    if (p.slug === 'claims_manager') return false;
    if (Array.isArray(p.statuses)) return p.statuses.includes(c.status);
    return false;
  };
  TP.canManagerAct = (p, c) => !!(p && p.slug === 'claims_manager' && c && c.status !== 'closed');
  TP.roleClaimPolicy = (slug) => {
    const MAP = {
      intimation_user: { tabs: ['step', 'documents'], note: 'Intake & Registration scope: Validation, Intimation & Document capture only.' },
      call_centre: { tabs: ['step', 'communication'], note: 'Call Centre & CRM scope: Intake details, Claim status & Grievance communication.' },
      claims_approver: { tabs: ['step', 'financial', 'documents'], note: 'Approval Authority scope: Liability, Offer, Compromise, Denial & Reserve sign-offs.' },
      liability_assessor: { tabs: ['step', 'documents', 'financial'], note: 'Assessment scope: Liability evaluation, Statutory defences & Quantum computation.' },
      legal_officer: { tabs: ['step', 'documents', 'financial', 'communication'], note: 'Litigation Officer scope: Court petitions, Advocates, Written Statements & Awards.' },
      advocate: { tabs: ['step', 'documents', 'communication'], note: 'Panel Advocate scope: Written Statements, Hearings, Evidence & Fee bills.' },
      finance: { tabs: ['step', 'financial', 'documents'], note: 'Finance scope: Award deposit, TDS compliance, Payment initiation & Failure reissue.' },
      recovery: { tabs: ['step', 'financial', 'communication'], note: 'Recovery scope: Pay-and-recover, Inter-insurer receipts & Write-off requests.' },
      surveyor: { tabs: ['step', 'documents'], note: 'Surveyor scope: TPPD damage inspection, Repair estimates & Depreciation.' },
      investigation_unit: { tabs: ['step', 'documents'], note: 'Investigation Unit scope: Referrals, Fraud Watchlist, Appointment & TAT tracking.' },
      investigation: { tabs: ['step', 'documents'], note: 'Investigator scope: Field verification (Vehicle, DL, Owner-Driver, Income & Injury).' },
      external_assessor: { tabs: ['step', 'documents'], note: 'External Expert scope: Medical Board, Permanent Disability & TPPD technical assessment.' },
      qc: { tabs: ['step', 'documents', 'financial'], note: 'Quality Reviewer (Read-Only) scope: Closed & Paid claim audit checks.' },
      admin: { tabs: ['step', 'financial'], note: 'Admin Governance (Read-Only) scope: Integration exceptions, Master rules & Audit trail.' },
      mis: { tabs: ['step', 'financial'], note: 'MIS Analyst (Read-Only) scope: Portfolio metrics, Reserve movement & Register inspection.' }
    };
    return MAP[slug] || { tabs: ['step', 'documents', 'financial', 'communication'], note: '' };
  };

  TP.closureChecklistStatus = (c) => {
    const isCourtOpen = !!((c.litigated && ['petition_received', 'ws_due', 'under_trial', 'lok_adalat', 'award_passed'].includes(c.status)) || c.courtCaseOpen);
    const isAppealOpen = !!(c.status === 'appeal' || c.appealOpen);
    const isPaymentOpen = !!(['payment_initiated', 'payment_failed'].includes(c.status) || c.paymentOpen);
    const isRecoveryOpen = !!(c.status === 'recovery_pending' || c.recoveryOpen);
    const isReserveOpen = Number(c.reserve) > 0;

    const blockers = [];
    if (isCourtOpen) blockers.push('Court case / MACT proceeding is still open');
    if (isAppealOpen) blockers.push('Appeal is pending before appellate forum');
    if (isPaymentOpen) blockers.push('Payment transaction is pending / in-progress');
    if (isRecoveryOpen) blockers.push('Recovery proceedings are pending');
    if (isReserveOpen) blockers.push('Outstanding reserve (₹ ' + Number(c.reserve).toFixed(2) + ' L) must be released to nil');

    return {
      canClose: blockers.length === 0,
      blockers,
      items: [
        { name: 'Court Case / MACT Proceedings', open: isCourtOpen },
        { name: 'Appellate Proceedings', open: isAppealOpen },
        { name: 'Payment & Disbursement', open: isPaymentOpen },
        { name: 'Third Party / Owner Recovery', open: isRecoveryOpen },
        { name: 'Reserve Liquidation (Zero Reserve)', open: isReserveOpen }
      ]
    };
  };

  TP.addAudit = (c, who, action, reason) => {
    if (!c) return;
    const when = new Date();
    const actor = who || 'Claims Handler';
    const why = reason || action;
    c.auditLog = c.auditLog || [];
    c.auditLog.unshift({
      who: actor,
      when,
      action,
      reason: why,
      status: c.status
    });
    c.extra = c.extra || [];
    c.extra.push({
      t: when,
      s: c.status,
      actor,
      text: `${action}${reason ? ' — ' + reason : ''} (${actor} · ${TP.fmtDate(when)})`
    });
  };

  TP.setStatus = (c, ns, actor, note, opts) => {
    opts = opts || {};
    if (!c || !TP.STATUS[ns]) return { ok: false, reason: 'Invalid claim or target status' };

    // Gating (#110): liability_assessment & quantum_assessment require confirmed investigator appointment
    if (ns === 'liability_assessment' || ns === 'quantum_assessment') {
      const invConfirmed = c.investigatorAppointment && c.investigatorAppointment.confirmed;
      if (!invConfirmed) {
        return { ok: false, reason: 'Blocked: Investigator appointment not confirmed' };
      }
    }

    // Gating (#187, #188, #189): repudiated only reachable after approval
    if (ns === 'repudiated' && !opts.approved && !(c.denialDetails && c.denialDetails.approved)) {
      return { ok: false, reason: 'Blocked: Raise denial for Pending Approval before repudiating' };
    }

    // Gating (#192-#197): closing requires a reason and zero open blockers
    if (ns === 'closed') {
      const closeReason = (note || (c.closureData && c.closureData.reason) || opts.reason || '').trim();
      if (!closeReason) {
        return { ok: false, reason: 'Blocked: Closure reason is required' };
      }
      const chk = TP.closureChecklistStatus(c);
      if (!chk.canClose) {
        return { ok: false, reason: 'Blocked: ' + chk.blockers[0] };
      }
    }

    // Gating (#198, #200): reopening requires a reason and re-created reserve > 0
    if (ns === 'reopened') {
      const reopenReason = (note || (c.reopeningData && c.reopeningData.reopenReason) || opts.reason || '').trim();
      if (!reopenReason) {
        return { ok: false, reason: 'Blocked: Reopening reason is required' };
      }
      const resAmt = Number(opts.reserve) || Number(c.reserve) || 0;
      if (resAmt <= 0) {
        return { ok: false, reason: 'Blocked: Positive reserve must be re-created on reopen' };
      }
      c.reserve = resAmt;
    }

    const st = TP.STATUS[ns];
    const prevStatus = c.status;
    c.status = ns;
    c.stage = st.stage;
    if (c.stage === 'Archive') c.dueIn = null;
    else if (c.dueIn === null) c.dueIn = 7;

    const reasonText = note || opts.reason || ('Status changed from ' + TP.STATUS[prevStatus].label + ' to ' + st.label);
    TP.addAudit(c, actor || 'Claims Handler', 'Status -> ' + st.label, reasonText);

    if (LEGAL.has(ns)) {
      c.litigated = true;
      c.hearing = c.hearing || new Date(today);
      c.nextHearing = c.nextHearing || TP.addDays(today, 14);
    }

    // Gating (#50, #73): set initial reserve at registration & auto-refer to under_investigation
    if (ns === 'registered') {
      c.regDate = c.regDate || new Date(today);
      if (!(Number(c.reserve) > 0)) {
        c.reserve = c.loss === 'Death' ? 25 : c.loss === 'Grievous Injury' ? 8 : c.loss === 'Simple Injury' ? 1.5 : 1.0;
      }
      c.reserveHistory = c.reserveHistory || [];
      if (!c.reserveHistory.length) {
        c.reserveHistory.push({
          milestone: 'Initial Registration',
          prevAmount: 0,
          revisedAmount: Number(c.reserve),
          change: Number(c.reserve),
          date: TP.fmtDate(c.regDate),
          reason: 'Initial baseline reserve created on claim registration',
          updatedBy: actor || c.handler || 'Claims Handler',
          approvalStatus: 'Within Handler DoA · Auto-approved'
        });
      }
      const invSt = TP.STATUS.under_investigation;
      c.status = 'under_investigation';
      c.stage = invSt.stage;
      c.inv = true;
      c.investigatorAppointment = c.investigatorAppointment || {
        confirmed: false,
        agency: 'Southern Motor Investigations',
        investigatorName: null,
        appointmentDate: TP.fmtDate(today),
        tatDays: 14,
        dueDate: 'Scheduled: ' + TP.fmtDate(TP.addDays(today, 14)),
        status: 'Pending Confirmation'
      };
      TP.addAudit(c, 'System (Automated)', 'Status -> ' + invSt.label, 'Automatic referral to Investigation on registration');
    }

    TP.touch();
    return { ok: true, status: c.status };
  };

  /* ----- derived per-claim data (timeline, documents, validation) ----- */
  const ACTOR = {
    intimated: ['Claims Intimation User', 'TP intimation captured & claim reference generated'], nbnr: ['Claims Handler', 'Parked as Notified-But-Not-Registered (policy/cover not found)'],
    policy_validation: ['System (Automated)', 'Policy, vehicle & licence validated against PAS / Vahan / Sarathi'], registered: ['Claims Handler', 'Claim registered, reserve created, allocated to handler'],
    under_investigation: ['Investigation Unit', 'Referred to investigation – field verification in progress'], liability_assessment: ['Liability Assessor', 'Liability assessment commenced (s.149 / contributory negligence check)'],
    quantum_assessment: ['Liability Assessor', 'Compensation quantum computed (multiplier method)'], petition_received: ['Legal / Litigation Officer', 'MACT petition / summons received and logged'],
    ws_due: ['Legal / Litigation Officer', 'Advocate appointed – written statement due'], under_trial: ['Advocate', 'Evidence stage – hearing dates synced from eCourts'], lok_adalat: ['Legal / Litigation Officer', 'Referred to Lok Adalat for compromise'],
    award_passed: ['Legal / Litigation Officer', 'Tribunal award received'], award_compliance: ['Legal / Litigation Officer', 'Award compliance initiated – deposit due'], appeal: ['Legal / Litigation Officer', 'Appeal filed before High Court'],
    pending_approval: ['Claims Handler', 'Settlement / offer sent for approval as per DoA'], offer_made: ['Claims Approver', 'Approved – offer communicated to claimant / advocate'], payment_initiated: ['Finance / Payment User', 'Payment initiated (penny-drop validated)'],
    payment_failed: ['Finance / Payment User', 'Bank returned the payment – re-issue required'], paid: ['Finance / Payment User', 'Payment confirmed by bank'], recovery_pending: ['Recovery Officer', 'Recovery from owner / third party initiated'],
    repudiated: ['Claims Approver', 'Repudiation approved with reason code'], reopened: ['Claims Approver', 'Claim reopened with approval'], closed: ['Claims Handler', 'Claim closed – closure checklist complete']
  };
  const OPTIONAL = new Set(['nbnr', 'lok_adalat', 'appeal', 'payment_failed', 'repudiated', 'reopened', 'award_passed', 'recovery_pending']);
  TP.pathOf = (c) => {
    const idx = ORDER.indexOf(c.status);
    return ORDER.slice(0, idx + 1).filter(s => s === c.status || (!OPTIONAL.has(s) && (c.litigated || !LEGAL.has(s)) && !(s === 'nbnr') && !(s === 'pending_approval' && c.status !== 'pending_approval' && false)));
  };
  TP.timelineOf = (c) => {
    const path = TP.pathOf(c); const n = path.length; const span = Math.max(c.ageDays, n);
    const ev = path.map((s, i) => ({ t: TP.addDays(today, -Math.round(span * (1 - i / Math.max(n - 1, 1)))), s, actor: ACTOR[s][0], text: ACTOR[s][1] }));
    return ev.concat((c.extra || []).map(e => ({ ...e }))).sort((a, b) => a.t - b.t);
  };
  TP.validationOf = (c) => {
    const h = hash(c.id);
    const isIntOrNbnr = ['intimated', 'nbnr'].includes(c.status);
    const ck = (name, desc, i, warn) => {
      if (isIntOrNbnr) return { name, desc, res: 'pending' };
      const v = (h >> i) % 11;
      const res = (warn && v < 2) ? 'warn' : 'pass';
      return { name, desc, res };
    };
    return [
      ck('Policy in force on accident date', 'Premium realised, policy not cancelled (PAS)', 1), ck('TP liability cover', 'Comprehensive / Liability-only cover confirmed', 2),
      ck('Vehicle verification', 'RC, chassis / engine and class matched (Vahan)', 3), ck('Driving licence verification', 'DL validity and class vs vehicle class (Sarathi)', 4, true),
      ck('Ownership transfer check', 'No unendorsed transfer before accident', 5, true), ck('Close-proximity check', 'Accident vs policy start / expiry date', 6, true),
      ck('Owner / driver authorisation', 'Driver relationship & authorisation', 7, true), ck('Duplicate claim / multiple petition', 'Policy, FIR, claimant & MACT case no. scanned', 8), ck('Previous claims history', 'TP / OD history on policy and vehicle', 9, true)
    ];
  };
  TP.docsOf = (c) => {
    const base = ['FIR / FAR copy', 'Detailed Accident Report (DAR)', 'Site plan & spot panchnama', 'Driving licence copy', 'RC book / registration', 'Policy schedule', 'Claimant ID & address proof'];
    if (c.loss === 'Death') base.push('Post-mortem report', 'Death certificate', 'Legal heir certificate', 'Income proof of deceased');
    else if (c.loss !== 'TP Property Damage') base.push('MLC / medical records', 'Hospital bills', 'Disability certificate');
    else base.push('Damage photographs', 'Repair estimate / invoice');
    if (c.litigated) base.push('Summons / petition copy', 'Written statement draft');
    if (c.stage === 'Settlement' || c.stage === 'Closure') base.push('Bank details & penny-drop proof', 'Discharge voucher');
    const isIntOrNbnr = ['intimated', 'nbnr'].includes(c.status);
    const early = c.stage === 'Intimation' || c.stage === 'Validation';
    const assigned = c.handler || ME;
    return base.map((d) => {
      if (isIntOrNbnr) return { name: d, status: 'Pending', by: 'Not verified' };
      const v = hash(c.id + d) % 10;
      const s = early ? (v < 4 ? 'Pending' : v < 7 ? 'Received' : 'Verified') : (v < 1 ? 'Pending' : v < 3 ? 'Received' : 'Verified');
      return { name: d, status: s, by: s === 'Verified' ? ('Verified by ' + assigned) : 'Not verified' };
    });
  };

  /* ----- Helper: Field State renderer (empty, filled, needs action) ----- */
  TP.fstate = (val, needsAction, emptyTxt) => {
    if (needsAction) return `${val ? `<b>${TP.esc(val)}</b> ` : ''}<span class="chip amber" style="--c:#f59e0b">Needs action</span>`;
    if (!val || val === '—') return `<span class="chip" style="--c:#94a3b8">${TP.esc(emptyTxt || 'Not recorded')}</span>`;
    return `<b>${TP.esc(val)}</b>`;
  };

  /* ----- Part 1A: Accident & Police ----- */
  TP.accidentOf = (c) => {
    const h = hash(c.id);
    const lat = c.lat || +(13.0400 + (h % 70) / 1000).toFixed(4);
    const lng = c.lng || +(80.2000 + ((h >> 3) % 70) / 1000).toFixed(4);
    const secs = ['s. 279, 337 IPC · s. 184 MV Act', 's. 279, 304A IPC (Fatal)', 's. 279, 338 IPC · s. 134(a)(b) MV Act'][h % 3];
    const otherVeh = c.type === 'Hit & Run' ? 'Unidentified Vehicle (Hit & Run)' : (['TN 02 BB 4912 (Two Wheeler)', 'TN 07 CM 8810 (Goods Carrier)', 'KA 01 AB 9044 (Car)'][h % 3]);
    const designated = ['R. Narayanan (Nodal Officer)', 'M. Senthil Nathan (Designated Nodal)', 'P. Anbarasan (MACT Officer)'][h % 3];

    const baseDocs = [
      { name: 'FIR / GD copy', status: 'Verified', date: TP.fmtDate(TP.safePast(c.accDate, 1)), action: 'View copy', code: 'fir' },
      { name: 'IAR (Interim Accident Report)', status: 'Verified', date: TP.fmtDate(TP.safePast(c.accDate, 4)), action: 'View IAR', code: 'iar' },
      { name: 'DAR with annexures', status: (h % 4 === 0 ? 'Pending' : 'Received'), date: TP.fmtDate(TP.safePast(c.accDate, 14)), action: 'Review DAR', code: 'dar', reviewed: (h % 3 !== 0) },
      { name: 'Charge sheet / Final report', status: (h % 3 === 0 ? 'Verified' : 'Pending'), date: TP.fmtDate(TP.safePast(c.accDate, 35)), action: 'View Report', code: 'cs' },
      { name: 'Police panchnama & site memo', status: 'Verified', date: TP.fmtDate(TP.safePast(c.accDate, 2)), action: 'Inspect site memo', code: 'panchnama' },
      { name: 'Owner & Driver forms (Form III/IV)', status: (h % 2 === 0 ? 'Verified' : 'Pending'), date: TP.fmtDate(TP.safePast(c.accDate, 6)), action: 'Examine forms', code: 'odforms' },
      { name: 'Motor vehicle inspection report (MVIR)', status: 'Verified', date: TP.fmtDate(TP.safePast(c.accDate, 5)), action: 'Inspect MVIR', code: 'mvir' }
    ];

    if (c.loss === 'Death') {
      baseDocs.push(
        { name: 'Post-mortem report', status: 'Verified', date: TP.fmtDate(TP.safePast(c.accDate, 2)), action: 'View PMR', code: 'pmr' },
        { name: 'Inquest report & death certificate', status: 'Verified', date: TP.fmtDate(TP.safePast(c.accDate, 3)), action: 'View Inquest', code: 'inquest' },
        { name: 'Legal heir certificate & dependency proof', status: (h % 3 === 0 ? 'Pending' : 'Verified'), date: TP.fmtDate(TP.safePast(c.accDate, 12)), action: 'Verify Heirs', code: 'heir' }
      );
    } else {
      baseDocs.push(
        { name: 'MLC / Wound certificate', status: 'Verified', date: TP.fmtDate(TP.safePast(c.accDate, 1)), action: 'Review MLC', code: 'mlc' },
        { name: 'Disability certificate (Medical Board)', status: (c.loss === 'Grievous Injury' ? (h % 2 === 0 ? 'Verified' : 'Pending') : 'N/A'), date: TP.fmtDate(TP.safePast(c.accDate, 28)), action: 'Assess disability', code: 'disab' },
        { name: 'Hospital discharge summaries & bills', status: 'Received', date: TP.fmtDate(TP.safePast(c.accDate, 10)), action: 'Audit bills', code: 'bills' }
      );
    }

    const edarSubs = [
      { date: TP.fmtDate(TP.safePast(c.accDate, 18)), type: 'Response to DAR Form VI', officer: designated, ref: 'EDAR/TN/2025/' + (10000 + (h % 89999)), link: 'Ack_Receipt.pdf' },
      { date: TP.fmtDate(TP.safePast(c.accDate, 25)), type: 'Offer / Defence Statement', officer: designated, ref: 'EDAR/TN/2025/' + (10001 + (h % 89999)), link: 'Form_VII_Submission.pdf' }
    ];

    const hasDiff = (h % 5 === 0);
    const comparison = [
      { field: 'Accident Date & Time', intimation: TP.fmtDate(c.accDate) + ' 14:30', police: TP.fmtDate(c.accDate) + ' 14:15', match: true },
      { field: 'Accident Location', intimation: c.city + ', ' + c.st, police: c.city + ', ' + c.st, match: true },
      { field: 'Insured Vehicle Registration', intimation: c.vehicle, police: hasDiff ? c.vehicle.slice(0, -1) + '9' : c.vehicle, match: !hasDiff },
      { field: 'Driver Name', intimation: c.driver, police: c.driver, match: true },
      { field: 'Injuries / Fatalities Count', intimation: c.loss, police: c.loss, match: true }
    ];

    return { lat, lng, secs, otherVeh, designated, policeDocs: baseDocs, edarSubs, comparison, hasDiff };
  };

  /* ----- Part 1B: Investigation ----- */
  TP.investigationOf = (c) => {
    const h = hash(c.id);
    const outcomes = ['Genuine', 'Suspicious', 'Inconclusive', 'Fraud established'];
    const outcome = c.fraudTrigger ? 'Suspicious' : outcomes[h % 4];
    const investigators = ['Apex Fact-Finders (P) Ltd', 'Southern Motor Investigations', 'Eagle Eye Claims Verifiers', 'Vigilance Forensic Associates'];
    const invName = investigators[h % investigators.length];
    const recs = [
      'Proceed with liability assessment under section 149(2). Contributory negligence suggested.',
      'Recommend repudiation – evidence points to staged accident with planted two-wheeler.',
      'Substantiate income through employer records before finalizing multiplier quantum.',
      'Obtain certified hospital register entries; discrepancy noted in casualty register.'
    ];

    const fraudRules = [
      { id: 'FR-01', name: 'Planted vehicle check', triggered: (h % 11 === 0), desc: 'Vehicle impounded after delay or mismatched paint transfer' },
      { id: 'FR-02', name: 'Delayed FIR (>48h without justification)', triggered: (h % 7 === 0 || c.ageDays > 40), desc: 'FIR lodged 6 days after accident date' },
      { id: 'FR-03', name: 'Close proximity policy inception', triggered: (h % 13 === 0), desc: 'Policy incepted 3 days prior to accident' },
      { id: 'FR-04', name: 'Repeat advocate / hospital syndicate', triggered: (h % 9 === 0), desc: 'Same advocate & nursing home involved in 14 prior claims' },
      { id: 'FR-05', name: 'Inflated income / fabricated disability', triggered: (h % 8 === 0), desc: 'Private hospital disability certificate without Civil Surgeon sign-off' },
      { id: 'FR-06', name: 'Driving licence validity / fake badge', triggered: (h % 10 === 0), desc: 'Sarathi portal returned non-endorsed transport class' }
    ];

    const evidenceList = [
      { type: 'Accident Spot Photo', source: 'Investigator Site Visit', date: TP.fmtDate(TP.safePast(c.accDate, 5)), file: 'Spot_Panorama_01.jpg' },
      { type: 'CCTV Footage (Junction)', source: 'Traffic Police Smart City Feed', date: TP.fmtDate(TP.safePast(c.accDate, 2)), file: 'CCTV_Camera_14.mp4' },
      { type: 'Driver Statement Audio & Transcript', source: 'Investigator Recording', date: TP.fmtDate(TP.safePast(c.accDate, 6)), file: 'Driver_Statement_Signed.pdf' },
      { type: 'Hospital Casualty Entry Copy', source: 'Hospital Record Clerk', date: TP.fmtDate(TP.safePast(c.accDate, 8)), file: 'Casualty_Extract_MLC.pdf' },
      { type: 'Police GD Extract Copy', source: 'Local Police Station', date: TP.fmtDate(TP.safePast(c.accDate, 3)), file: 'GD_Entry_Copy.pdf' }
    ];

    return {
      referralDate: TP.fmtDate(TP.safePast(c.regDate, 1)),
      pack: ['Claim Registration Pack', 'Policy & Endorsement Schedule', 'FIR & Spot Panchnama', 'Driver DL & Authorisation', 'Photos & GPS Pin'],
      reasons: ['Statutory DAR Compliance', 'Close Proximity Check', 'Bodily Injury Severity', 'Hit & Run Validation'].slice(0, 1 + (h % 3)),
      investigator: { name: invName, appointed: TP.fmtDate(TP.safePast(c.regDate, 2)), tat: '14 Days (Statutory)', status: (h % 2 === 0 ? 'Report Submitted' : 'Field Work in Progress') },
      report: { outcome, rec: recs[h % recs.length], summary: 'Detailed spot inspection conducted, driver and eyewitness statement recorded, casualty register verified.', received: TP.fmtDate(TP.safePast(c.regDate, 12)) },
      cost: { fee: 4500, expense: 1200, total: 5700 },
      evidence: evidenceList,
      fraudRules
    };
  };

  /* ----- Part 1C: Liability & Quantum ----- */
  TP.liabilityOf = (c) => {
    const h = hash(c.id);
    const negTypes = ['Sole', 'Contributory', 'Composite'];
    const neg = negTypes[h % 3];
    const split = neg === 'Sole' ? '100% Insured Vehicle Liability' : neg === 'Contributory' ? '75% Insured / 25% Claimant' : '50% Insured / 50% Co-defendant';
    const decision = c.liabilityDecision || (h % 4 === 0 ? 'Contest' : h % 4 === 1 ? 'Contest with pay-and-recover' : 'Admit');
    const basis = ['FIR / Charge sheet findings', 'DAR Form VII verification', 'Spot Panchnama & road width', 'Eyewitness & driver statements'];

    // Death quantum calculation
    const mInc = 15000 + (h % 25000);
    const fpPct = c.age < 40 ? 40 : c.age < 50 ? 25 : 10;
    const persDed = 33.3;
    const mult = c.age <= 25 ? 18 : c.age <= 30 ? 17 : c.age <= 35 ? 16 : c.age <= 40 ? 15 : c.age <= 45 ? 14 : c.age <= 50 ? 13 : c.age <= 55 ? 11 : c.age <= 60 ? 9 : 7;
    const annIncome = mInc * (1 + fpPct / 100) * (1 - persDed / 100) * 12;
    const lossOfDep = Math.round(annIncome * mult);
    const convHeads = 70000; // Consortium, Funeral, Estate
    const deathTotal = lossOfDep + convHeads;

    // Injury quantum
    const medExp = 65000 + (h % 140000);
    const lossEarn = mInc * 3;
    const painSuff = 40000;
    const attendant = 15000;
    const futureTreat = 25000;
    const disabAmt = Math.round((mInc * 12 * mult) * 0.25);
    const injuryTotal = medExp + lossEarn + painSuff + attendant + futureTreat + disabAmt;

    // TPPD quantum
    const assessedTppd = 45000 + (h % 220000);
    const tppdLimit = 750000;
    const tppdTotal = Math.min(assessedTppd, tppdLimit);

    const activeTotal = c.loss === 'Death' ? deathTotal : c.loss === 'TP Property Damage' ? tppdTotal : injuryTotal;
    const minOffer = Math.round(activeTotal * 0.85);
    const maxOffer = Math.round(activeTotal * 1.05);
    const recOffer = Math.round(activeTotal * 0.95);

    return {
      neg, split, decision, basis,
      death: { mInc, fpPct, persDed, mult, lossOfDep, convHeads, total: deathTotal },
      injury: { medExp, lossEarn, painSuff, attendant, futureTreat, disabAmt, total: injuryTotal },
      tppd: { assessed: assessedTppd, limit: tppdLimit, total: tppdTotal },
      recommendation: { min: minOffer, max: maxOffer, rec: recOffer },
      surveyor: { name: 'S. Ramachandran (SLA No. 44102)', appointed: TP.fmtDate(TP.safePast(c.accDate, 3)), status: 'Survey Complete', assessed: assessedTppd },
      interInsurer: { insurer: 'United India Insurance Co. Ltd', claimRef: 'UIIC/TPPD/2025/9011', claimed: 65000, status: 'Acknowledgement Received' }
    };
  };

  /* ----- Part 1D: Communication ----- */
  TP.commsOf = (c) => {
    const h = hash(c.id);
    const letters = [
      { type: 'Statutory Intimation Acknowledgement', sent: TP.fmtDate(TP.safePast(c.regDate, 1)), to: c.claimant, status: 'Delivered (Speed Post / SMS)' },
      { type: 'Detailed Requirement Letter', sent: TP.fmtDate(TP.safePast(c.regDate, 5)), to: c.claimant, status: 'Delivered (Registered Post AD)' },
      { type: 'Pre-litigation Settlement Offer', sent: TP.fmtDate(TP.safePast(c.regDate, 18)), to: 'Adv. on record for claimant', status: (h % 2 === 0 ? 'Accepted' : 'Under Consideration') },
      { type: 'Bank Penny-Drop & Payment Advice', sent: TP.fmtDate(TP.safePast(c.regDate, 24)), to: c.claimant, status: 'Sent via Email & SMS' }
    ];

    const log = [
      { date: TP.fmtDate(TP.safePast(c.regDate, 1)), channel: 'SMS & Email', dir: 'Outbound', party: 'Claimant', summary: 'Intimation reference IN2025 dispatched with portal tracking link.' },
      { date: TP.fmtDate(TP.safePast(c.regDate, 4)), channel: 'WhatsApp', dir: 'Inbound', party: 'Advocate', summary: 'Received scanned copy of FIR and spot panchnama.' },
      { date: TP.fmtDate(TP.safePast(c.regDate, 8)), channel: 'Telephone', dir: 'Outbound', party: 'Investigator', summary: 'Follow-up regarding casualty register verification status at District Hospital.' },
      { date: TP.fmtDate(TP.safePast(c.regDate, 14)), channel: 'Speed Post', dir: 'Outbound', party: 'Insured Owner', summary: 'Notice under Section 133 MV Act to produce driver licence and permit.' },
      { date: TP.fmtDate(TP.safePast(c.regDate, 20)), channel: 'Portal Feed', dir: 'Inbound', party: 'eCourts System', summary: 'Hearing notice synced for next MACT session.' }
    ];

    const grievances = (h % 4 === 0) ? [
      { id: 'GRV/2025/00481', date: TP.fmtDate(TP.addDays(today, -8)), subject: 'Delay in FastDAR offer communication', status: 'In Review', sla: 'Due in 48h' }
    ] : [];

    return { letters, log, grievances };
  };

  /* ----- Part 2: Overview & Parties & Reserve & Legal Extras ----- */
  TP.overviewExtrasOf = (c) => {
    const h = hash(c.id);
    const category = c.loss === 'Death' ? 'Fatal Claim (Section 166)' : c.loss === 'TP Property Damage' ? 'Third Party Property Damage (TPPD)' : c.loss === 'Grievous Injury' ? 'Permanent / Grievous Disability' : 'Simple Injury / Outpatient';
    const ecAct = (h % 7 === 0) ? 'Yes (Workman Compensation / EC Act 1923)' : 'No (Motor Vehicles Act only)';
    const valueBand = c.reserve > 30 ? 'High Exposure (> ₹30 Lakhs)' : c.reserve > 10 ? 'Medium Exposure (₹10L – ₹30L)' : 'Standard Exposure (< ₹10 Lakhs)';

    const policy = {
      coverType: 'Package / Comprehensive Commercial Policy',
      period: '15-Mar-2025 to 14-Mar-2026',
      premiumStatus: 'Realised (64VB Confirmed)',
      endorsements: 'IMT 28 (Legal Liability to Paid Driver), IMT 33 (Cleaners), IMT 21 (Exclusion of OD)',
      tppdLimit: '₹ 7,50,000 (Statutory Basic TPPD)',
      legalLiability: 'Paid Driver: Covered | Conductors / Cleaners: 2 Covered | Non-fare passengers: Excluded',
      paCovers: 'Owner-Driver CSI ₹15,00,000 (Compulsory PA in force)'
    };

    const event = {
      eventRef: (h % 5 === 0) ? 'EVT-2025-089 (Multi-vehicle collision, GST Road)' : 'None (Independent Single Incident)',
      linkedPetitions: (h % 5 === 0) ? ['MCOP 412/2025', 'MCOP 414/2025', 'MCOP 419/2025'] : ['Single petition on file'],
      odClaim: (h % 3 === 0) ? { no: 'OD/2025/00881', status: 'Repudiated', reason: 'Driver had invalid transport endorsement at time of loss' } : { no: 'OD/2025/00412', status: 'Settled', reason: '' }
    };

    const aiSupport = {
      summary: `${c.loss} claim involving insured vehicle ${c.vehicle} and third-party victim ${c.claimant}. Policy valid, premium confirmed, and initial police documents mapped.`,
      missing: [
        c.loss === 'Death' ? 'Certified legal heir certificate' : 'Medical Board permanent disability %',
        'Final Police Charge Sheet (CC No.)',
        'Penny-drop account holder verification'
      ].slice(0, 2 + (h % 2)),
      actions: [
        'Send formal requisition letter to IO for final Charge Sheet copy.',
        'Review liability apportionment and record FastDAR settlement offer.',
        'Verify bank account details through penny-drop before DoA sign-off.'
      ]
    };

    return { classification: { category, ecAct, valueBand }, policy, event, aiSupport };
  };

  TP.partiesExtrasOf = (c) => {
    const injury = c.injuryData || {
      nature: c.loss === 'Death' ? 'Fatal poly-trauma' : 'Multiple bodily injury',
      hospital: c.hospital || null,
      treatmentPeriod: c.treatmentPeriod || null,
      mlcRef: c.mlcRef || null,
      disabilityClaimed: c.loss === 'Death' ? 'N/A (Fatal)' : (c.disabilityClaimed || null)
    };

    const tppd = c.tppdDetails || {
      property: c.tppdProperty || null,
      owner: c.tppdOwner || null,
      damageDesc: c.tppdDamageDesc || null,
      claimedAmount: c.tppdClaimedAmount || null
    };

    const otherVehicles = c.otherVehicles || [];
    const witnesses = c.witnesses || [];

    return { injury, tppd, otherVehicles, witnesses };
  };

  TP.reserveExtrasOf = (c) => {
    const h = hash(c.id);
    const approvals = {
      claimsLane: { status: 'Approved', approver: 'Arvind Menon (Claims Manager)', date: TP.fmtDate(TP.addDays(today, -10)) },
      legalLane: { status: (h % 3 === 0 ? 'Pending' : 'Approved'), approver: 'Adv. R. Lakshmi (Legal Counsel)', date: TP.fmtDate(TP.addDays(today, -6)) }
    };

    const interest = {
      awardDate: TP.fmtDate(TP.addDays(today, -30)),
      rate: '7.5% per annum',
      petitionDate: TP.fmtDate(TP.addDays(today, -360)),
      accruedInterest: +(c.reserve * 0.075 * 0.98).toFixed(2),
      totalProvision: +(c.reserve + c.reserve * 0.075 * 0.98).toFixed(2)
    };

    const payee = {
      type: c.litigated ? 'MACT Tribunal Court Deposit' : 'Direct Claimant / Legal Heir NEFT',
      share: '100% (Single Designated Account)',
      kycStatus: (h % 4 === 0 ? 'Pending' : 'Verified'),
      amlStatus: 'Clear (No Sanction / PEP match)'
    };

    const paymentStatus = {
      status: c.status === 'payment_failed' ? 'Failed' : ['paid', 'closed'].includes(c.status) ? 'Success' : 'Pending',
      reason: c.status === 'payment_failed' ? 'Core Banking beneficiary account name mismatch (penny-drop flagged)' : '—'
    };

    const discharge = {
      date: TP.fmtDate(TP.addDays(today, -4)),
      ref: 'DISCH/2025/' + c.n,
      link: 'Discharge_Voucher_Signed.pdf'
    };

    const checklist = [
      { item: 'Court proceeding / MACT petition formally disposed', status: ['paid', 'closed'].includes(c.status) ? 'Done' : 'Open' },
      { item: 'High Court limitation / statutory appeal review completed', status: ['paid', 'closed'].includes(c.status) ? 'Done' : 'Open' },
      { item: 'Discharge voucher & satisfaction memo on record', status: ['paid', 'closed'].includes(c.status) ? 'Done' : 'Open' },
      { item: 'Bank payment credit confirmed & UTR generated', status: ['paid', 'closed'].includes(c.status) ? 'Done' : 'Open' },
      { item: 'Section 149 recovery potential evaluated and closed', status: ['paid', 'closed'].includes(c.status) ? 'Done' : 'Open' },
      { item: 'Indemnity & expense reserves reconciled to Nil', status: c.status === 'closed' ? 'Done' : 'Open' }
    ];

    return { approvals, interest, payee, paymentStatus, discharge, checklist };
  };

  TP.docsExtrasOf = (c) => {
    const h = hash(c.id);
    const completeness = { received: 6, total: 8, unreadable: (h % 3 === 0) };
    const extracted = [
      { doc: 'MACT Petition (Form 54)', field: 'Court Case Number', value: 'MCOP ' + (200 + (h % 800)) + '/2025', confidence: '98%', status: 'Accepted' },
      { doc: 'DAR Form VII', field: 'IO Assessed Negligence', value: '100% Insured Driver (Chargesheeted)', confidence: '94%', status: 'Pending Review' },
      { doc: 'Tribunal Award Order', field: 'Adjudicated Compensation', value: '₹ ' + (c.reserve * 0.95).toFixed(2) + ' Lakhs', confidence: '96%', status: 'Accepted' },
      { doc: 'Medical Discharge Card', field: 'Permanent Physical Disability', value: '35% Whole Body Impairment', confidence: '91%', status: 'Pending Review' }
    ];
    return { completeness, extracted };
  };

  TP.legalExtrasOf = (c) => {
    const h = hash(c.id);
    const preLit = {
      darDate: TP.fmtDate(TP.safePast(c.accDate, 14)),
      dueDate: 'Scheduled: ' + TP.fmtDate(TP.addDays(c.accDate, 44)), // 30 days statutory
      amount: +(c.reserve * 0.88).toFixed(2),
      response: (h % 3 === 0 ? 'Accepted' : h % 3 === 1 ? 'Rejected' : 'Pending')
    };

    const fastDar = {
      eligible: (c.loss !== 'Death' && c.reserve <= 10),
      status: (c.loss !== 'Death' && c.reserve <= 10) ? 'Enrolled in FastDAR Track' : 'Normal Track (High Exposure / Fatal)',
      assessment: 'Standard liability matrix applied. Direct settlement without oral evidence.'
    };

    const consentAward = {
      date: TP.fmtDate(TP.safePast(today, -15)),
      amount: +(c.reserve * 0.92).toFixed(2),
      dueDate: 'Scheduled: ' + TP.fmtDate(TP.addDays(today, 15))
    };

    const interim = {
      directed: 50000,
      paid: 50000,
      adjusted: true,
      balanceToPay: +(Math.max(0, c.reserve * 100000 - 50000) / 100000).toFixed(2)
    };

    const finalAward = {
      date: TP.fmtDate(TP.safePast(today, -20)),
      amount: +(c.reserve * 1.02).toFixed(2),
      heads: 'Pecuniary: ₹' + (c.reserve * 0.8).toFixed(1) + 'L | Non-pecuniary: ₹' + (c.reserve * 0.22).toFixed(1) + 'L',
      interest: '7.5% from petition date',
      apportionment: '100% Insurer liability',
      payAndRecover: (h % 4 === 0 ? 'Yes – Pay & Recover from Owner permitted' : 'No – Absolute Insurer liability'),
      complianceDate: 'Scheduled: ' + TP.fmtDate(TP.addDays(today, 10))
    };

    const employeeComp = {
      isEc: (h % 7 === 0),
      commissioner: 'Commissioner for Employee Compensation, Labour Court Chennai',
      caseNo: 'W.C. No. 48/2025',
      status: 'Preliminary Enquiry'
    };

    const compromise = {
      eligible: true,
      proposedAmount: +(c.reserve * 0.90).toFixed(2),
      directTppd: c.loss === 'TP Property Damage'
    };

    const supplementary = {
      enhancedAmount: +(c.reserve * 0.25).toFixed(2),
      differencePayable: +(c.reserve * 0.25).toFixed(2),
      status: 'Pending technical sign-off'
    };

    const approvalChain = [
      { level: 'Branch / Claims Handler', status: 'Approved', approver: 'Dakshata A A', comment: 'Recommended within FastDAR band.' },
      { level: 'Zonal Technical Head', status: 'Approved', approver: 'Karthik Raman', comment: 'Contributory negligence percentage verified.' },
      { level: 'Corporate Claims Committee', status: (c.reserve > 25 ? 'Pending' : 'Approved'), approver: 'DoA Matrix Authority', comment: 'Awaiting final concurrence on multiplier.' }
    ];

    return { preLit, fastDar, consentAward, interim, finalAward, employeeComp, compromise, supplementary, approvalChain };
  };

  /* ----- Work Queue: Tasks & Diary, On Hold, Intimated Bucket ----- */
  TP.tasks = [
    { id: 'TSK-101', claimId: 'IN2025/00965', type: 'Court Hearing', dueDate: TP.fmtDate(TP.addDays(today, 2)), note: 'Attend MACT Chennai for filing WS in MCOP 412/2025', status: 'Pending', rule: 'Litigation weekly review' },
    { id: 'TSK-102', claimId: 'IN2025/00958', type: 'Investigation Deadline', dueDate: TP.fmtDate(TP.addDays(today, 1)), note: 'Obtain final casualty register extracts from IO', status: 'Pending', rule: '30-day investigation SLA' },
    { id: 'TSK-103', claimId: 'IN2025/00882', type: 'Offer Follow-up', dueDate: TP.fmtDate(TP.addDays(today, 3)), note: 'Follow up with claimant counsel on pre-litigation settlement', status: 'Pending', rule: '15-day offer review' },
    { id: 'TSK-104', claimId: 'IN2025/00740', type: 'Award Compliance', dueDate: TP.fmtDate(TP.addDays(today, 4)), note: 'Reconcile interest provision and process court deposit UTR', status: 'Pending', rule: 'Statutory 30-day award deposit' },
    { id: 'TSK-105', claimId: 'IN2025/00612', type: 'DL Verification', dueDate: TP.fmtDate(TP.addDays(today, 5)), note: 'Check Sarathi portal for transport endorsement badge', status: 'Pending', rule: 'Validation checklist' }
  ];

  TP.notifications = [
    { id: 'NOTIF-2025-01', refNo: 'FAR/2025/TN09/108', type: 'Police FAR Notice', vehicle: 'TN 09 AA 8412', accidentDate: TP.fmtDate(TP.addDays(today, -6)), claimant: 'R. Vignesh', status: 'Pending Conversion' },
    { id: 'NOTIF-2025-02', refNo: 'IAR/2025/TN07/441', type: 'Interim Accident Report', vehicle: 'TN 07 BK 9011', accidentDate: TP.fmtDate(TP.addDays(today, -12)), claimant: 'S. Meenakshi', status: 'Pending Conversion' },
    { id: 'NOTIF-2025-03', refNo: 'EDAR/2025/DAR/501', type: 'e-DAR Notification', vehicle: 'TN 38 AB 2210', accidentDate: TP.fmtDate(TP.addDays(today, -4)), claimant: 'K. Balaji', status: 'Pending Conversion' }
  ];

  TP.intimatedBucket = [
    { id: 'FAIL-INT-01', channel: 'e-DAR Integration Feed', reason: 'FIR police station code not mapped in PAS master', date: TP.fmtDate(TP.addDays(today, -1)), payload: 'FIR 412/2025 Anna Salai' },
    { id: 'FAIL-INT-02', channel: 'OEM Broker Partner API', reason: 'Mandatory engine number missing in webhook payload', date: TP.fmtDate(TP.addDays(today, -2)), payload: 'Policy POL/MTR/2024/99104' },
    { id: 'FAIL-INT-03', channel: 'OD Claim Link Webhook', reason: 'Corresponding TP policy cover not confirmed in PAS', date: TP.fmtDate(TP.addDays(today, -3)), payload: 'OD/2025/11094' },
    { id: 'FAIL-INT-04', channel: 'Customer Portal FNOL', reason: 'Accident date outside active policy period (Close Proximity)', date: TP.fmtDate(TP.addDays(today, -5)), payload: 'Claimant M. Prakash' }
  ];

  /* ----- Dashboard Widget: Statutory & Court Deadlines ----- */
  TP.deadlinesOf = () => {
    return [
      { claim: 'IN2025/00965', type: 'Written Statement Due', due: TP.fmtDate(TP.addDays(today, 1)), days: 1, chip: 'breached', label: 'Due in 24h' },
      { claim: 'IN2025/00958', type: 'DAR to Offer (30d)', due: TP.fmtDate(TP.addDays(today, 3)), days: 3, chip: 'risk', label: '3 days left' },
      { claim: 'IN2025/00882', type: 'Consent Award Payment (30d)', due: TP.fmtDate(TP.addDays(today, 6)), days: 6, chip: 'today', label: '6 days left' },
      { claim: 'IN2025/00740', type: 'Award Deposit Compliance', due: TP.fmtDate(TP.addDays(today, 8)), days: 8, chip: 'ok', label: '8 days left' },
      { claim: 'IN2025/00612', type: 'High Court Appeal Limitation', due: TP.fmtDate(TP.addDays(today, 14)), days: 14, chip: 'ok', label: '14 days left' }
    ];
  };
  /* ----- Claims Handler Processing Modules State Initializer ----- */
  TP.initClaimProcessing = (c) => {
    if (!c) return;
    const h = hash(c.id);

    // Safe past date helper that never generates a future date relative to today
    const safePast = (base, days) => {
      const target = TP.addDays(base, days);
      return target > today ? today : target;
    };

    // 1. Settlement Route (#44)
    if (!c.settlementRoute) {
      c.settlementRoute = c.loss === 'TP Property Damage' ? 'TPPD Direct Settlement' : c.litigated ? 'Contest in MACT' : 'Pre-litigation Offer';
    }
    if (!c.recommendedRoute) {
      c.recommendedRoute = c.loss === 'TP Property Damage' ? 'TPPD Direct Settlement' : (c.loss === 'Death' && (h % 3 === 0)) ? 'Employee Compensation Proceedings' : (c.reserve <= 10 && !c.litigated) ? 'Pre-litigation Offer' : 'Contest in MACT';
    }
    if (!c.routeReason) {
      c.routeReason = c.settlementRoute === 'Contest in MACT'
        ? 'MACT summons received from court; negligence and quantum disputed based on spot panchnama.'
        : c.settlementRoute === 'Pre-litigation Offer'
          ? 'DAR Form VII verified by IO; liability clear; FastDAR 30-day pre-litigation settlement recommended.'
          : c.settlementRoute === 'Lok Adalat / Compromise'
            ? 'Parties inclined toward compromise settlement before National Lok Adalat panel.'
            : c.settlementRoute === 'TPPD Direct Settlement'
              ? 'Subrogated claim from co-insurer for property damage within statutory limits.'
              : 'Workman compensation liability under EC Act 1923 for employee driver on duty.';
    }
    if (!c.routeRemarks) {
      c.routeRemarks = 'Assigned handler: ' + (c.handler || ME) + '.';
    }
    if (!c.routeStatus) {
      c.routeStatus = 'Active Route';
    }

    const isPreReg = ['intimated', 'nbnr', 'policy_validation'].includes(c.status);
    const isIntOrNbnr = ['intimated', 'nbnr'].includes(c.status);
    const hasReached = (list) => list.includes(c.status);
    const postInvestigation = !['intimated', 'nbnr', 'policy_validation', 'registered'].includes(c.status);
    const reachedQuantum = ['quantum_assessment', 'pending_approval', 'offer_made', 'petition_received', 'ws_due', 'under_trial', 'lok_adalat', 'award_passed', 'award_compliance', 'appeal', 'payment_initiated', 'payment_failed', 'paid', 'recovery_pending', 'closed', 'reopened'].includes(c.status);

    // 2. Reserve Revision & History (#50, #55) - Match status & real events only
    const handlerDisplay = c.handler || ME;
    if (isPreReg) {
      c.prevReserve = 0;
      c.reserveRevisionDate = null;
      c.reserveRevisionReason = 'Not set (awaiting registration)';
      c.reserveUpdatedBy = '—';
      c.reserveHistory = [];
    } else {
      const regDt = c.regDate || safePast(today, -Math.max(1, c.ageDays || 1));
      if (c.prevReserve === undefined) c.prevReserve = Number(c.reserve || 0);
      if (!c.reserveRevisionDate) c.reserveRevisionDate = TP.fmtDate(regDt);
      if (!c.reserveRevisionReason) c.reserveRevisionReason = 'Initial baseline reserve established on registration.';
      if (!c.reserveUpdatedBy) c.reserveUpdatedBy = handlerDisplay;
      if (!c.reserveHistory || !c.reserveHistory.length) {
        c.reserveHistory = [
          {
            milestone: 'Initial Registration',
            prevAmount: 0,
            revisedAmount: Number(c.reserve || 0),
            change: Number(c.reserve || 0),
            date: TP.fmtDate(regDt),
            reason: 'Initial reserve established at claim registration (' + c.loss + ')',
            updatedBy: handlerDisplay,
            approvalStatus: 'Within Handler DoA'
          }
        ];
        if (c.litigated && Number(c.reserve) > 0) {
          c.reserveHistory.unshift({
            milestone: 'MACT Petition Filed',
            prevAmount: Number(c.reserve),
            revisedAmount: Number(c.reserve),
            change: 0,
            date: TP.fmtDate(safePast(regDt, 20)),
            reason: 'Reserve reviewed upon receipt of formal Tribunal petition / court summons',
            updatedBy: handlerDisplay,
            approvalStatus: 'Reviewed on Litigation Intake'
          });
        }
        if (reachedQuantum && Number(c.reserve) > 0 && !c.litigated) {
          c.reserveHistory.unshift({
            milestone: 'Quantum Assessment Verified',
            prevAmount: Number(c.reserve),
            revisedAmount: Number(c.reserve),
            change: 0,
            date: TP.fmtDate(safePast(regDt, 18)),
            reason: 'Reserve aligned to Liability Assessor statutory multiplier quantum',
            updatedBy: handlerDisplay,
            approvalStatus: 'Approved per DoA'
          });
        }
      }
    }

    // Investigator appointment (#110) - None for Intimated / NBNR / Validation
    if (isPreReg) {
      c.investigatorAppointment = null;
    } else if (!c.investigatorAppointment) {
      const regDt = c.regDate || safePast(today, -Math.max(1, c.ageDays || 1));
      const isConfirmed = c.status !== 'under_investigation' || (h % 3 !== 0);
      const rawDue = TP.addDays(regDt, 14);
      c.investigatorAppointment = {
        confirmed: isConfirmed,
        agency: 'Southern Motor Investigations',
        investigatorName: c.invOfficer || 'Vignesh Raj',
        empId: 'INV-AGT-882',
        appointmentDate: TP.fmtDate(regDt),
        tatDays: 14,
        dueDate: (rawDue > today ? 'Scheduled: ' : '') + TP.fmtDate(rawDue),
        status: isConfirmed ? 'Confirmed' : 'Pending Confirmation'
      };
    }

    // 3. Expense Reserve Breakdown (#57)
    if (isPreReg) {
      c.compReserve = 0;
      c.legalExpenseReserve = 0;
      c.investigationExpenseReserve = 0;
      c.totalExpenseReserve = 0;
      c.expenseHistory = [];
    } else {
      const regDt = c.regDate || safePast(today, -Math.max(1, c.ageDays || 1));
      if (c.compReserve === undefined) c.compReserve = c.reserve;
      if (c.legalExpenseReserve === undefined) c.legalExpenseReserve = c.litigated ? +(c.reserve * 0.05).toFixed(2) : 0;
      if (c.investigationExpenseReserve === undefined) c.investigationExpenseReserve = postInvestigation || c.inv ? +(c.reserve * 0.03).toFixed(2) : 0;
      c.totalExpenseReserve = +(Number(c.legalExpenseReserve || 0) + Number(c.investigationExpenseReserve || 0)).toFixed(2);
      if (!c.expenseHistory) {
        c.expenseHistory = postInvestigation || c.inv ? [
          { date: TP.fmtDate(safePast(regDt, 2)), category: 'Investigation Expense', payee: 'Southern Motor Investigations', amount: '₹ 4,500', status: 'Approved' }
        ] : [];
        if (c.litigated) {
          c.expenseHistory.push({ date: TP.fmtDate(safePast(regDt, 10)), category: 'Legal Expense', payee: c.advocate || 'Panel Counsel', amount: '₹ 7,500', status: 'Provisioned' });
        }
      }
    }

    // 4. Interest Provisioning (#58)
    if (c.awardAmount === undefined) c.awardAmount = reachedQuantum ? Number(c.reserve || 0) : 0;
    if (c.interestRate === undefined) c.interestRate = 7.5;
    if (!c.interestPetitionDate) c.interestPetitionDate = c.litigated ? TP.fmtDate(safePast(c.accDate, 25)) : null;
    if (!c.interestDepositDate) c.interestDepositDate = hasReached(['paid', 'closed']) ? TP.fmtDate(safePast(today, -2)) : null;

    // 5. Police & Statutory Documentation (#60-#72)
    if (!c.firDetails) {
      c.firDetails = {
        firNo: c.firNo || null,
        gdNo: c.firNo ? ('GD-' + (40 + (h % 100)) + '/2025') : null,
        ps: c.ps || null,
        firDate: c.firNo ? TP.fmtDate(safePast(c.accDate, 1)) : null,
        sections: c.firNo ? (c.loss === 'Death' ? 's. 279, 304A IPC & s. 184 MV Act' : 's. 279, 337, 338 IPC & s. 184 MV Act') : null,
        doc: c.firNo ? { name: 'FIR_Certified_Copy_' + c.firNo.replace(/[^a-zA-Z0-9]/g, '_') + '.pdf', size: '1.8 MB', verified: !isIntOrNbnr } : null
      };
    }
    if (!c.iarTracking) {
      c.iarTracking = {
        status: isIntOrNbnr || (h % 5 === 0) ? 'Pending' : 'Received',
        receivedDate: isIntOrNbnr ? null : TP.fmtDate(safePast(c.accDate, 4)),
        doc: isIntOrNbnr ? null : { name: 'IAR_Form_I_Police_Interim_Report.pdf', size: '890 KB' },
        currentStatus: isIntOrNbnr ? 'Pending' : ('Verified by ' + handlerDisplay),
        remarks: isIntOrNbnr ? 'Awaiting Interim Accident Report from police.' : 'Interim Accident Report received within statutory window.'
      };
    }
    if (!c.darReview) {
      c.darReview = {
        ref: isIntOrNbnr ? null : ('DAR/TN/CHE/' + (1000 + (h % 8999)) + '/2025'),
        receivedDate: isIntOrNbnr ? null : TP.fmtDate(safePast(c.accDate, 14)),
        doc: isIntOrNbnr ? null : { name: 'DAR_Form_VII_Detailed_Accident_Report.pdf', size: '4.2 MB' },
        annexures: isIntOrNbnr ? [] : [
          { name: 'Annexure_I_Site_Plan_Map.pdf', size: '1.2 MB' },
          { name: 'Annexure_II_Driver_Licence_Verification.pdf', size: '750 KB' }
        ],
        reviewStatus: isIntOrNbnr ? 'Pending' : (h % 3 === 0 ? 'Under Review' : 'Verified & Completed'),
        reviewRemarks: isIntOrNbnr ? 'Pending DAR submission' : 'IO report and spot inspection reconciled.',
        liabilityReview: isIntOrNbnr ? 'Not started' : 'Driver chargesheet status and spot inspection checked.',
        quantumReview: isIntOrNbnr ? 'Not started' : 'Pending / based on captured claimant income records.',
        legalDefenceReview: isIntOrNbnr ? 'Not started' : 'Policy conditions & driver licence defence check.'
      };
    }
    if (!c.chargeSheet) {
      c.chargeSheet = {
        type: 'Charge Sheet (Section 173 CrPC)',
        submissionDate: isPreReg ? null : TP.fmtDate(safePast(c.accDate, 45)),
        policeDetails: c.ps || 'Not captured',
        doc: isPreReg ? null : { name: 'ChargeSheet_Final_Investigation_Report.pdf', size: '3.6 MB' },
        remarks: isPreReg ? 'Pending investigation completion' : 'Final police report on file.'
      };
    }
    if (!c.panchnama) {
      c.panchnama = {
        date: isIntOrNbnr ? null : TP.fmtDate(safePast(c.accDate, 1)),
        policeDetails: c.ps || 'Not captured',
        panchnamaDoc: isIntOrNbnr ? null : { name: 'Spot_Panchnama_Certified_Copy.pdf', size: '2.1 MB' },
        siteMemoDoc: isIntOrNbnr ? null : { name: 'Rough_Sketch_Site_Inspection_Memo.pdf', size: '1.4 MB' },
        remarks: isIntOrNbnr ? 'Pending police spot inspection copy.' : 'Spot panchnama recorded.'
      };
    }
    if (!c.ownerDriverForms) {
      c.ownerDriverForms = [
        { formName: 'Form III – Driver Particulars & Verification', submittedBy: 'Driver (' + (c.driver || 'Not captured') + ')', dueDate: 'Scheduled: ' + TP.fmtDate(TP.addDays(c.accDate, 15)), receivedDate: isPreReg ? '—' : TP.fmtDate(safePast(c.accDate, 8)), status: isPreReg ? 'Pending' : 'Verified', doc: isPreReg ? null : 'Form_III_Driver_Verified.pdf' },
        { formName: 'Form IV – Owner Statement & Vehicle Details', submittedBy: 'Owner (' + (c.insured || 'Not captured') + ')', dueDate: 'Scheduled: ' + TP.fmtDate(TP.addDays(c.accDate, 15)), receivedDate: isPreReg ? '—' : TP.fmtDate(safePast(c.accDate, 10)), status: isPreReg ? 'Pending' : 'Verified', doc: isPreReg ? null : 'Form_IV_Owner_Verified.pdf' },
        { formName: 'Section 133 MV Act Production of DL / Permit', submittedBy: 'Owner & Driver', dueDate: 'Scheduled: ' + TP.fmtDate(TP.addDays(c.accDate, 20)), receivedDate: isPreReg ? '—' : TP.fmtDate(safePast(c.accDate, 12)), status: isPreReg ? 'Pending' : 'Verified', doc: isPreReg ? null : 'Sec133_Compliance_Docs.pdf' },
        { formName: 'Commercial Permit & Fitness Undertaking', submittedBy: 'Owner', dueDate: 'Scheduled: ' + TP.fmtDate(TP.addDays(c.accDate, 25)), receivedDate: '—', status: 'Pending', doc: null }
      ];
    }
    if (!c.deathDocs) {
      c.deathDocs = [
        { name: 'Post-Mortem Examination Report', type: 'PMR Form 54', receivedDate: isIntOrNbnr ? '—' : TP.fmtDate(safePast(c.accDate, 2)), status: isIntOrNbnr ? 'Pending' : 'Verified', doc: isIntOrNbnr ? null : 'Post_Mortem_Report_Certified.pdf', size: '2.3 MB' },
        { name: 'Inquest Report (Section 174 CrPC)', type: 'Police Inquest', receivedDate: isIntOrNbnr ? '—' : TP.fmtDate(safePast(c.accDate, 3)), status: isIntOrNbnr ? 'Pending' : 'Verified', doc: isIntOrNbnr ? null : 'Inquest_Report_Police.pdf', size: '1.7 MB' },
        { name: 'Government Death Certificate', type: 'Civil Registrar', receivedDate: isIntOrNbnr ? '—' : TP.fmtDate(safePast(c.accDate, 7)), status: isIntOrNbnr ? 'Pending' : 'Verified', doc: isIntOrNbnr ? null : 'Death_Certificate_Corporation.pdf', size: '850 KB' },
        { name: 'Legal Heir Certificate & Dependency Proof', type: 'Revenue Tahsildar', receivedDate: isIntOrNbnr ? '—' : TP.fmtDate(safePast(c.accDate, 14)), status: isIntOrNbnr ? 'Pending' : 'Verified', doc: isIntOrNbnr ? null : 'Legal_Heir_Tahsildar_Order.pdf', size: '1.9 MB' }
      ];
    }
    if (!c.injuryDocs) {
      c.injuryDocs = [
        { name: 'MLC (Medico-Legal Certificate) / Wound Certificate', type: 'Hospital Casualty', receivedDate: isIntOrNbnr ? '—' : TP.fmtDate(safePast(c.accDate, 1)), status: isIntOrNbnr ? 'Pending' : 'Verified', doc: isIntOrNbnr ? null : 'MLC_Wound_Certificate_General_Hospital.pdf', size: '1.5 MB' },
        { name: 'Inpatient Discharge Summary & Case Sheet', type: 'Orthopaedic Ward', receivedDate: isIntOrNbnr ? '—' : TP.fmtDate(safePast(c.accDate, 10)), status: isIntOrNbnr ? 'Pending' : 'Verified', doc: isIntOrNbnr ? null : 'Discharge_Summary_Signed.pdf', size: '2.8 MB' },
        { name: 'Original Medical Bills & Pharmacy Receipts', type: 'Medical Accounts', receivedDate: isIntOrNbnr ? '—' : TP.fmtDate(safePast(c.accDate, 12)), status: isIntOrNbnr ? 'Pending' : 'Received', doc: isIntOrNbnr ? null : 'Medical_Bills_Total_Audited.pdf', size: '3.4 MB' },
        { name: 'Permanent Disability Certificate (Medical Board)', type: 'District Medical Board', receivedDate: isIntOrNbnr ? '—' : TP.fmtDate(safePast(c.accDate, 28)), status: !isIntOrNbnr && c.loss === 'Grievous Injury' ? 'Verified' : 'Pending', doc: isIntOrNbnr ? null : 'Disability_Board_Certificate_Signed.pdf', size: '1.2 MB' }
      ];
    }
    if (!c.mviReport) {
      c.mviReport = {
        vehicleReg: c.vehicle || 'Not captured',
        inspectionDate: isIntOrNbnr ? '—' : TP.fmtDate(safePast(c.accDate, 2)),
        doc: isIntOrNbnr ? null : { name: 'MVI_Motor_Vehicle_Inspection_Report.pdf', size: '1.6 MB' },
        remarks: isIntOrNbnr ? 'Pending MVI inspection' : 'Inspected by Motor Vehicles Inspector.'
      };
    }
    if (!c.designatedOfficer) {
      c.designatedOfficer = {
        name: 'R. Narayanan',
        empId: 'EMP-NOD-402',
        appointmentDate: TP.fmtDate(safePast(c.regDate || c.initDate || today, 1)),
        claimRef: c.id + ' · ' + (c.vehicle || 'Not captured') + ' (' + c.loss + ')'
      };
    }
    if (!c.edarSubmissionHistory) {
      c.edarSubmissionHistory = isPreReg ? [] : [
        {
          officer: 'R. Narayanan (Nodal Officer)',
          submissionType: 'Response to DAR (Form VI)',
          responseDetails: 'Filed response accepting insurance policy validity and submitting driver verification particulars.',
          offerDetails: 'Nil offer (Awaiting income proof & MLC examination)',
          date: TP.fmtDate(safePast(c.accDate, 18)),
          ackRef: 'EDAR/TN/2025/' + (10000 + (h % 89999)),
          docCopy: 'Form_VI_Response_DAR_Signed.pdf'
        },
        ...(hasReached(['offer_made', 'petition_received', 'ws_due', 'under_trial', 'lok_adalat', 'award_passed', 'award_compliance', 'appeal', 'payment_initiated', 'payment_failed', 'paid', 'recovery_pending', 'closed']) ? [{
          officer: 'R. Narayanan (Nodal Officer)',
          submissionType: 'FastDAR Settlement Offer (Form VII)',
          responseDetails: 'Submitted statutory settlement offer with multiplier breakdown and conventional heads compensation.',
          offerDetails: 'Statutory offer of ₹ ' + Number(c.reserve || 0).toFixed(2) + ' Lakhs tendered to claimant counsel.',
          date: TP.fmtDate(safePast(c.accDate, 28)),
          ackRef: 'EDAR/TN/2025/' + (10001 + (h % 89999)),
          docCopy: 'Form_VII_Offer_Submission_Stamped.pdf'
        }] : [])
      ];
    }

    // 6. Evidence Repository (#80)
    if (!c.evidenceList) {
      c.evidenceList = isPreReg ? [] : [
        {
          id: 'EV-101',
          name: 'Accident Spot Wide-Angle Photographs',
          category: 'Accident Photos',
          fileType: 'image/jpeg',
          source: 'Investigator Site Inspection',
          uploadedBy: handlerDisplay,
          uploadDate: TP.fmtDate(safePast(c.accDate, 3)),
          size: '4.8 MB',
          description: 'Spot photos showing skid marks, road alignment, and impact debris.',
          file: 'Spot_Panorama_01.jpg'
        },
        {
          id: 'EV-102',
          name: 'Traffic Junction CCTV Camera Footage',
          category: 'CCTV Videos',
          fileType: 'video/mp4',
          source: 'Traffic Command Feed',
          uploadedBy: handlerDisplay,
          uploadDate: TP.fmtDate(safePast(c.accDate, 2)),
          size: '28.4 MB',
          description: 'Surveillance video capturing intersection impact.',
          file: 'CCTV_Camera_North_Pole.mp4'
        },
        {
          id: 'EV-103',
          name: 'Eyewitness Statement & Signed Transcript',
          category: 'Witness Statements',
          fileType: 'application/pdf',
          source: 'Investigator Interview',
          uploadedBy: 'Southern Motor Investigations',
          uploadDate: TP.fmtDate(safePast(c.accDate, 5)),
          size: '1.2 MB',
          description: 'Recorded statement verifying signal status and vehicle movement.',
          file: 'Witness_Statement_Signed.pdf'
        },
        {
          id: 'EV-104',
          name: 'Hospital Casualty Register & MLC Extract',
          category: 'Hospital Records',
          fileType: 'application/pdf',
          source: 'Hospital Record Section',
          uploadedBy: 'Southern Motor Investigations',
          uploadDate: TP.fmtDate(safePast(c.accDate, 6)),
          size: '2.1 MB',
          description: 'Certified extract of emergency admission register.',
          file: 'Casualty_Extract_MLC_Entry.pdf'
        },
        {
          id: 'EV-105',
          name: 'Police Station General Diary (GD) Entry',
          category: 'Police Records',
          fileType: 'application/pdf',
          source: 'Local Police Station',
          uploadedBy: 'Southern Motor Investigations',
          uploadDate: TP.fmtDate(safePast(c.accDate, 2)),
          size: '1.1 MB',
          description: 'Certified copy of Station GD Entry.',
          file: 'Police_GD_Entry_Certified.pdf'
        }
      ];
    }

    // 7. Inter-Insurer TPPD Claim (#103)
    if (!c.interInsurerTppd) {
      c.interInsurerTppd = {
        otherInsurer: 'United India Insurance Co. Ltd',
        otherClaimNo: 'UIIC/OD/MAS/2025/08912',
        contactDetails: 'nodal.tppd@uiic.co.in · +91 44 2852 1100 · Regional Office, Chennai',
        claimRef: 'UII-TPPD-MAS-2025-014',
        insuredVehicle: c.vehicle,
        otherVehicle: 'TN 02 BB 4912 (Two Wheeler - Honda Activa 6G)',
        accidentDate: TP.fmtDate(c.accDate),
        accidentLocation: (c.city || 'Chennai') + ', ' + (c.st || 'Tamil Nadu'),
        otherOwnerDetails: 'M. Senthil Kumar (OD Policyholder & Registered Owner)',
        propDetails: 'Honda Activa 6G (Two Wheeler) – Front fork, handlebar, wheel rim, headlamp cowl, and apron damaged',
        damageDesc: 'Direct frontal impact sustained during intersection collision. Co-insurer settled Own Damage claim and subrogated rights for TPPD recovery under s.147 MV Act.',
        claimedAmount: 68500,
        assessedAmount: 54200,
        statutoryLimit: 750000,
        assessmentDetails: 'Independent surveyor assessed loss at ₹54,200 after applying statutory depreciation on rubber/plastic parts (30%) and deduction for salvage value (₹2,500). Within ₹7.5 Lakhs statutory limit.',
        settlementStatus: 'Settlement Offer Communicated',
        settlementDate: TP.fmtDate(safePast(c.accDate, 28)),
        supportingDocs: [
          { name: 'OD_Survey_Report_Certified_UIIC.pdf', size: '2.4 MB', date: TP.fmtDate(safePast(c.accDate, 5)) },
          { name: 'Authorised_Service_Center_Final_Bill.pdf', size: '1.8 MB', date: TP.fmtDate(safePast(c.accDate, 12)) },
          { name: 'Salvage_Disposal_Handover_Note.pdf', size: '640 KB', date: TP.fmtDate(safePast(c.accDate, 15)) },
          { name: 'Subrogation_Discharge_Form.pdf', size: '1.1 MB', date: TP.fmtDate(safePast(c.accDate, 20)) }
        ],
        statusHistory: [
          { date: TP.fmtDate(safePast(c.accDate, 16)), status: 'Demand Received', actor: 'United India Insurance', remarks: 'Inter-insurer recovery demand notice received with OD settlement claim pack.' },
          { date: TP.fmtDate(safePast(c.accDate, 20)), status: 'Surveyor Appointed', actor: 'Dakshata A A', remarks: 'Referred to panel surveyor S. Ramachandran for independent bill and damage audit.' },
          { date: TP.fmtDate(safePast(c.accDate, 24)), status: 'Assessment in Review', actor: 'Dakshata A A', remarks: 'Surveyor submitted report assessing admissible loss at ₹54,200.' },
          { date: TP.fmtDate(safePast(c.accDate, 28)), status: 'Settlement Offer Communicated', actor: 'Dakshata A A', remarks: 'Formal counter-offer letter dispatched to United India Insurance for ₹54,200 in full settlement.' }
        ]
      };
    }

    // 8. MACT & Tribunal Proceedings (#129, #131, #132, #134, #135)
    if (!c.preLitigationOffer) {
      c.preLitigationOffer = {
        darRef: c.darReview ? c.darReview.ref : ('DAR/TN/CHE/' + (1000 + (h % 8999)) + '/2025'),
        offerAmount: +(c.reserve * 0.85).toFixed(2),
        offerDate: TP.fmtDate(safePast(c.regDate, 20)),
        designatedOfficer: (c.designatedOfficer ? c.designatedOfficer.name : 'R. Narayanan') + ' (Nodal Officer)',
        submissionRef: 'SUB/MACT/2026/' + (10000 + (h % 80000)),
        submissionDate: TP.fmtDate(safePast(c.regDate, 22)),
        claimantResponse: (h % 3 === 0) ? 'Accepted' : (h % 3 === 1) ? 'Pending' : 'Rejected',
        history: [
          { date: TP.fmtDate(safePast(c.regDate, 22)), amount: +(c.reserve * 0.85).toFixed(2) + ' L', subRef: 'SUB/MACT/2026/' + (10000 + (h % 80000)), response: (h % 3 === 0) ? 'Accepted' : (h % 3 === 1) ? 'Pending' : 'Rejected', officer: 'R. Narayanan' }
        ]
      };
    }

    if (!c.fastDarSettlement) {
      const isElig = c.reserve <= 15 && !c.litigated;
      c.fastDarSettlement = {
        eligible: isElig,
        eligibilityStatus: isElig ? 'Eligible – Uncontested liability & Form VII DAR filed within 30 days' : 'Ineligible – Contested negligence / High quantum contest requiring regular trial',
        assessmentDetails: 'Admissible quantum computed under Section 166 Sarla Verma / Pranay Sethi multiplier matrix: ₹ ' + +(c.reserve * 0.88).toFixed(2) + ' Lakhs.',
        approvalStatus: isElig ? 'Approved by DoA Level 2' : 'Pending Review',
        settlementStatus: isElig ? 'Statutory FastDAR Offer Dispatched' : 'Routed to Regular MACT Trial'
      };
    }

    if (!c.fastDarConversion) {
      c.fastDarConversion = {
        currentRoute: c.fastDarSettlement.eligible ? 'FastDAR Settlement Route' : 'Normal MACT Contest Route',
        previousRoute: 'DAR Initial Intake',
        conversionReason: c.fastDarSettlement.eligible ? 'IO filed uncontested DAR; parties opted for 30-day statutory settlement window.' : 'Disputed liability and contested salary certificate; converted to regular trial.',
        conversionDate: TP.fmtDate(safePast(c.regDate, 16)),
        history: [
          { date: TP.fmtDate(safePast(c.regDate, 16)), fromRoute: 'DAR Initial Intake', toRoute: c.fastDarSettlement.eligible ? 'FastDAR Settlement Route' : 'Normal MACT Contest Route', reason: 'Automatic statutory eligibility triage on Form VII DAR verification', actor: 'System / Dakshata A A' }
        ]
      };
    }

    if (!c.interimCompensation) {
      c.interimCompensation = {
        orderRef: 'MACT/INT/' + (100 + (h % 899)) + '/2025',
        orderDate: TP.fmtDate(safePast(c.regDate, 35)),
        amount: c.loss === 'Death' ? 500000 : 50000,
        dueDate: 'Scheduled: ' + TP.fmtDate(TP.addDays(c.regDate, 65)),
        paymentStatus: (h % 2 === 0) ? 'Paid' : 'Pending Deposit',
        paymentProof: 'Challan_Interim_Deposit_MACT_' + (100 + (h % 899)) + '.pdf',
        history: [
          { date: TP.fmtDate(safePast(c.regDate, 35)), orderRef: 'MACT/INT/' + (100 + (h % 899)) + '/2025', amount: c.loss === 'Death' ? '₹ 5,00,000 (s.164)' : '₹ 50,000 (s.140)', status: (h % 2 === 0) ? 'Paid' : 'Pending Deposit', challan: 'SBI_Challan_29104.pdf' }
        ]
      };
    }

    if (!c.amountAdjustment) {
      const award = +(c.reserve * 0.95).toFixed(2);
      const paid = 0.50;
      const dep = c.loss === 'Death' ? 2.50 : 0.50;
      const totalAdj = +(paid + dep).toFixed(2);
      const rem = +(Math.max(0, award - totalAdj)).toFixed(2);
      c.amountAdjustment = {
        finalAward: award,
        prevPaid: paid,
        prevDeposited: dep,
        totalAdjusted: totalAdj,
        remainingPayable: rem,
        history: [
          { date: TP.fmtDate(safePast(c.regDate, 40)), type: 'Interim No-Fault Payment (s.140)', amount: '₹ 0.50 L', ref: 'INT-PAY-4012' },
          { date: TP.fmtDate(safePast(c.regDate, 55)), type: 'Court Pre-Deposit (High Court Stay Condition)', amount: '₹ ' + dep.toFixed(2) + ' L', ref: 'COURT-DEP-9812' }
        ]
      };
    }

    // 9. TPPD Direct Settlement (#145)
    if (!c.tppdDirectSettlement) {
      c.tppdDirectSettlement = {
        propType: c.loss === 'TP Property Damage' ? 'Two-Wheeler / Commercial Cargo' : 'Third-Party Motor Vehicle',
        propDetails: 'Bajaj Pulsar 150 (TN 09 BK 4102) – Front assembly, fork, handlebar & tank cowl',
        owner: 'S. Ramanathan',
        damageDesc: 'Direct side-impact collision at junction. Damage inspected by licensed independent surveyor.',
        assessedAmt: 38500,
        policyLimit: 750000,
        approvedAmt: 38500,
        policyLimitValid: true,
        claimantConsent: true,
        consentDate: TP.fmtDate(safePast(c.regDate, 18)),
        voucherUploaded: true,
        signedDate: TP.fmtDate(safePast(c.regDate, 22)),
        docStatus: 'Verified & Executed',
        voucherDoc: 'TPPD_Discharge_Voucher_Signed.pdf'
      };
    }

    // 10. Appeal Management (#165)
    if (!c.appealManagement) {
      const orig = +(c.reserve * 0.80).toFixed(2);
      const rev = +(c.reserve * 1.15).toFixed(2);
      const addl = +(rev - orig).toFixed(2);
      c.appealManagement = {
        originalAward: orig,
        revisedAward: rev,
        additionalAward: addl,
        appealRef: 'CMA ' + (420 + (h % 500)) + '/2025 High Court of Madras',
        appealDate: TP.fmtDate(safePast(c.regDate, 90)),
        orderDoc: 'HC_Enhanced_Award_Order_' + (420 + (h % 500)) + '.pdf',
        paymentStatus: 'Pending Supplementary Deposit',
        history: [
          { date: TP.fmtDate(safePast(c.regDate, 70)), forum: 'MACT Principal Tribunal', award: '₹ ' + orig.toFixed(2) + ' L', status: 'Award Pronounced', orderRef: 'MCOP/' + (200 + (h % 600)) },
          { date: TP.fmtDate(safePast(c.regDate, 90)), forum: 'High Court of Madras (CMA)', award: '₹ ' + rev.toFixed(2) + ' L (Enhanced by +₹ ' + addl.toFixed(2) + ' L)', status: 'Appeal Judgment', orderRef: 'CMA/' + (420 + (h % 500)) }
        ]
      };
    }

    // 11. Settlement & Payment (#168, #180)
    if (!c.beneficiaries) {
      c.beneficiaries = isPreReg ? [] : [
        {
          id: 'BEN-01',
          payeeType: c.litigated ? 'Tribunal / Claimant' : 'Claimant',
          name: c.claimant,
          relation: 'Self / Injured Victim',
          sharePct: 100,
          bankName: 'State Bank of India',
          accNo: '••••••••8912',
          ifsc: 'SBIN0001420',
          beneType: 'Direct NEFT / Penny-Drop Verified',
          status: hasReached(['payment_initiated', 'paid', 'closed']) ? 'Verified' : 'Pending KYC'
        }
      ];
    }

    if (!c.dischargeRecords) {
      c.dischargeRecords = hasReached(['offer_made', 'payment_initiated', 'payment_failed', 'paid', 'recovery_pending', 'closed']) ? [
        {
          id: 'DISC-01',
          docType: 'Discharge Voucher',
          signedDate: TP.fmtDate(safePast(c.regDate || today, 30)),
          amount: '₹ ' + Number(c.reserve || 0).toFixed(2) + ' L',
          docName: 'Full_Discharge_Voucher_' + c.id + '.pdf',
          verificationStatus: hasReached(['paid', 'closed']) ? 'Verified' : 'Pending',
          verifiedBy: hasReached(['paid', 'closed']) ? handlerDisplay : 'Not verified'
        }
      ] : [];
    }

    // 12. Claim Repudiation (#187, #189)
    if (!c.denialRequest) {
      c.denialRequest = {
        reason: (h % 4 === 0) ? 'No Valid Policy' : (h % 4 === 1) ? 'Vehicle Not Insured with Company' : (h % 4 === 2) ? 'Vehicle Not Involved' : 'Fake Claim',
        clause: 'Section II - Third Party Liability Exclusion Clause 3(b) & General Exceptions',
        evidence: 'Investigator physical crash reconstruction report and police station GD extract verifying non-involvement.',
        remarks: 'Claim repudiation grounds established based on material misrepresentation and non-existence of valid insurance contract at time of accident.',
        requestDate: TP.fmtDate(safePast(c.regDate, 14)),
        approvalStatus: 'Pending Legal Head Review',
        denialHistory: [
          { date: TP.fmtDate(safePast(c.regDate, 14)), reason: 'Vehicle Not Involved', actor: 'Dakshata A A', status: 'Submitted for Approval' }
        ]
      };
    }

    if (!c.denialCommunication) {
      c.denialCommunication = {
        recipient: c.claimant,
        contact: '+91 98401 22841 · claimant@mail.com',
        template: 'Statutory Repudiation Notice (Section 149(2) MV Act)',
        letterPreview: `SMART CLAIMS INSURANCE CO. LTD.
To: ${c.claimant}
Sub: Motor TP Claim ${c.id} – Notice of Repudiation & Disclaimer of Liability
Ref: Police Station ${c.ps} · FIR No: ${c.firNo}

Dear Sir/Madam,
We refer to the intimation of third party accident dated ${TP.fmtDate(c.accDate)}. Please be advised that upon scrutiny of policy records and official police investigation reports, our Company hereby repudiates and disclaims all liability under the policy on grounds of: ${c.denialRequest.reason}.

Yours faithfully,
For Smart Claims Insurance Co. Ltd.
Authorized Signatory`,
        date: TP.fmtDate(safePast(c.regDate, 18)),
        deliveryStatus: 'Ready to Dispatch (Registered Post AD & Email)'
      };
    }

    // 13. Claim Closure & Reopening
    const isClosed = c.status === 'closed';
    const isClosure = c.stage === 'Closure' || c.stage === 'Archive' || isClosed;

    c.selectedClosureReason = c.selectedClosureReason || 'award';

    if (!c.withdrawalData) {
      if (isClosure && c.selectedClosureReason === 'withdrawal') {
        c.withdrawalData = {
          requested: true,
          reason: 'Claimant settled out-of-court directly with insured / driver.',
          requestDate: TP.fmtDate(safePast(c.regDate, 20)),
          proofDoc: 'Withdrawal_Endorsement_MACT.pdf',
          status: 'Memo Verified by Tribunal'
        };
      } else {
        c.withdrawalData = {
          requested: false,
          reason: '',
          requestDate: '',
          proofDoc: '',
          status: 'Not Requested'
        };
      }
    }

    if (!c.dismissalData) {
      if (isClosure && c.selectedClosureReason === 'dismissed') {
        c.dismissalData = {
          orderRef: 'DISM/' + (100 + (h % 800)) + '/2025',
          dismissalDate: TP.fmtDate(safePast(c.regDate, 25)),
          dismissalType: 'default',
          appealPeriodDays: 90,
          appealPeriodExpired: true,
          status: 'Limitation Expired (No Appeal Filed)',
          approvalStatus: 'Approved for Dismissed Closure'
        };
      } else {
        c.dismissalData = {
          orderRef: '',
          dismissalDate: '',
          dismissalType: 'default',
          appealPeriodDays: 90,
          appealPeriodExpired: false,
          status: 'No Dismissal Order',
          approvalStatus: 'None'
        };
      }
    }

    if (!c.closureNonReceipt) {
      if (isClosure && c.selectedClosureReason === 'non_receipt') {
        c.closureNonReceipt = {
          pendingDocs: ['Original Medical Bills Verification', 'Salary Certificate Form 16', 'Valid Driving Licence Extract'],
          requirementDesc: 'Non-submission of proof of income and medical bills despite repeated statutory notices.',
          reminders: [
            { num: '1st Reminder', date: TP.fmtDate(safePast(c.regDate, 15)), channel: 'Registered Post + SMS' },
            { num: '2nd Reminder', date: TP.fmtDate(safePast(c.regDate, 30)), channel: 'Registered Post + Email' },
            { num: 'Final Notice', date: TP.fmtDate(safePast(c.regDate, 45)), channel: 'Speed Post AD' }
          ],
          lastReminderDate: TP.fmtDate(safePast(c.regDate, 45)),
          cycleCompleted: true,
          approvalStatus: 'Approved by Claims Manager'
        };
      } else {
        c.closureNonReceipt = {
          pendingDocs: [],
          requirementDesc: '',
          reminders: [],
          lastReminderDate: '',
          cycleCompleted: false,
          approvalStatus: 'None'
        };
      }
    }

    if (!c.closureAwardChecklist) {
      c.closureAwardChecklist = {
        fullPayment: isClosed || c.status === 'paid',
        awardSatisfaction: isClosed || c.status === 'paid',
        reserveNil: isClosed || c.reserve === 0,
        closureDocs: isClosed
      };
    }

    if (!c.reopeningData) {
      if (c.status === 'reopened') {
        c.reopeningData = {
          reopened: true,
          reopenReason: 'Restoration of Dismissed Case',
          remarks: 'Claimant counsel filed restoration application before Principal MACT.',
          doc: 'Restoration_Order_MACT_Copy.pdf',
          reopenDate: TP.fmtDate(safePast(c.regDate, 40)),
          approvalStatus: 'Approved by Head of Claims',
          history: [
            { date: TP.fmtDate(safePast(c.regDate, 40)), reason: 'Restoration of Dismissed Case', remarks: 'MACT restored petition for adjudication on merits', actor: 'Claims Manager' }
          ]
        };
      } else {
        c.reopeningData = {
          reopened: false,
          reopenReason: '',
          remarks: '',
          doc: '',
          reopenDate: '',
          approvalStatus: 'None',
          history: []
        };
      }
    }

    // 14. Fraud Management (#203)
    if (!c.fraudReferral) {
      c.fraudReferral = {
        active: c.fraudTrigger || (h % 6 === 0),
        flag: (c.fraudTrigger || (h % 6 === 0)) ? 'Active Referral' : 'Normal',
        category: (h % 2 === 0) ? 'Driver Substitution' : 'Staged Accident / Fake Impact',
        reason: 'Discrepancy noted between eyewitness statement and driver named in FIR; injury severity incompatible with minor vehicle damage.',
        evidence: 'Hospital admission timing precedes police GD entry by 6 hours; surveyor photo reveals rust on bumper impact area.',
        invRef: 'INV-FRD-2026-' + (1000 + (h % 9000)),
        referralDate: TP.fmtDate(safePast(c.regDate, 8)),
        status: (c.fraudTrigger || (h % 6 === 0)) ? 'Field Probe in Progress' : 'No Referral Active'
      };
    }

    // 15. Central Document Centre (#208, #211, #214)
    if (!c.allDocuments) {
      if (isIntOrNbnr) {
        c.allDocuments = TP.docsOf(c).map((d, idx) => ({
          id: 'DOC-' + String(idx + 1).padStart(2, '0'),
          name: d.name,
          category: d.name,
          uploadedBy: '—',
          uploadDate: '—',
          size: '—',
          file: '',
          status: 'Pending',
          verifiedBy: 'Not verified',
          remarks: 'Pending submission',
          annotations: []
        }));
      } else {
        const regRef = c.regDate || safePast(today, -Math.max(1, c.ageDays || 1));
        c.allDocuments = [
          ...(c.litigated ? [{ id: 'DOC-01', name: 'Original MACT Claim Petition (Section 166)', category: 'Petition', uploadedBy: c.advocate || 'Panel Counsel', uploadDate: TP.fmtDate(safePast(regRef, 14)), size: '3.8 MB', file: 'MACT_Claim_Petition_Form_Comp.pdf', status: 'Verified', verifiedBy: handlerDisplay, remarks: 'Certified copy verified against eCourts cause list.', annotations: [] }] : []),
          { id: 'DOC-04', name: 'Certified Police FIR & Site Panchnama', category: 'Police Records', uploadedBy: 'Police / IO Feed', uploadDate: TP.fmtDate(safePast(regRef, 4)), size: '2.6 MB', file: 'Police_FIR_Panchnama_Pack.pdf', status: 'Verified', verifiedBy: handlerDisplay, remarks: 'FIR mapped against Station record.', annotations: [] },
          { id: 'DOC-05', name: c.loss === 'TP Property Damage' ? 'Independent TPPD Survey Report' : 'Hospital MLC & Discharge Sheet', category: c.loss === 'TP Property Damage' ? 'Other Evidence / Record' : 'Medical Records', uploadedBy: handlerDisplay, uploadDate: TP.fmtDate(safePast(regRef, 8)), size: '4.2 MB', file: 'Assessment_Summary.pdf', status: postInvestigation ? 'Verified' : 'Received', verifiedBy: postInvestigation ? handlerDisplay : 'Not verified', remarks: 'Uploaded to document vault.', annotations: [] }
        ];
      }
    }

    // 16. Claimant Communication (#217)
    if (!c.claimantCommunications) {
      const regRef = c.regDate || c.initDate || today;
      c.claimantCommunications = isIntOrNbnr ? [] : [
        {
          id: 'COMM-01',
          type: 'Requirement Letter',
          recipient: c.claimant,
          contact: c.mobileNo || 'Not captured',
          channel: 'Registered Post AD & Email',
          sentDate: TP.fmtDate(safePast(regRef, 5)),
          status: 'Delivered',
          template: 'Standard TP Document Requirement Notice',
          letterContent: `Dear ${c.claimant},\nPlease furnish verified copies of pending claim documents.\nYours faithfully, Smart Claims Insurance Co.`
        },
        ...(hasReached(['offer_made', 'payment_initiated', 'payment_failed', 'paid', 'recovery_pending', 'closed']) ? [{
          id: 'COMM-02',
          type: 'Offer Letter',
          recipient: c.claimant,
          contact: c.mobileNo || 'Not captured',
          channel: 'Registered Post AD & WhatsApp',
          sentDate: TP.fmtDate(safePast(regRef, 20)),
          status: 'Delivered',
          template: 'FastDAR Pre-litigation Settlement Offer',
          letterContent: `Dear ${c.claimant},\nStatutory settlement offer communicated.\nYours faithfully, Smart Claims Insurance Co.`
        }] : [])
      ];
    }

    // 17. Internal Notes (#235)
    if (!c.internalNotes) {
      c.internalNotes = [
        {
          id: 'NOTE-01',
          category: 'DoA Review',
          text: 'Baseline reserve validated against loss category (' + c.loss + '). Headroom available within Claims Handler DoA tier.',
          author: 'Dakshata A A (Claims Handler)',
          date: TP.fmtDate(safePast(c.regDate, 1)) + ' 10:30 AM',
          visibility: 'Internal'
        },
        {
          id: 'NOTE-02',
          category: 'Investigator Feedback',
          text: 'Spot investigator confirms commercial driver valid permit. Contributory negligence evidence noted regarding junction blind spot.',
          author: 'Southern Motor Investigations',
          date: TP.fmtDate(safePast(c.regDate, 6)) + ' 03:15 PM',
          visibility: 'Internal'
        },
        {
          id: 'NOTE-03',
          category: 'Legal Counsel Opinion',
          text: 'Privileged Counsel Opinion: Recommend maintaining settlement offer at ₹' + +(c.reserve * 0.85).toFixed(2) + 'L. If claimant rejects, plead 25% contributory negligence before tribunal.',
          author: 'Adv. R. Sankaranarayanan (Panel Counsel)',
          date: TP.fmtDate(safePast(c.regDate, 18)) + ' 05:45 PM',
          visibility: 'Restricted'
        }
      ];
    }
  };

  let scopeCache = {};
  TP.scopeOf = (p) => {
    const k = p.slug + ':' + TP.version;
    if (scopeCache[k]) return scopeCache[k];
    const st = new Set(p.statuses || []);
    scopeCache[k] = TP.claims.filter(c => p.scope === 'all' ? true : st.has(c.status) && (p.filter ? p.filter(c) : true));
    return scopeCache[k];
  };
  TP.me = ME;

  /* ---- Claims Manager Helpers & Masters (Store-backed) ---- */
  TP.EVENTS = [
    { id: 'EVT-2025-TN01', title: 'NH-48 Tindivanam Highway Multi-Vehicle Pile-Up', date: TP.addDays(today, -19), location: 'Tindivanam, Tamil Nadu', severity: 'Major Catastrophe' },
    { id: 'EVT-2025-MH02', title: 'Pune–Mumbai Expressway Bus & Carrier Collision', date: TP.addDays(today, -32), location: 'Khalapur, Maharashtra', severity: 'Mass Casualty' }
  ];

  TP.tagClaimEvent = (claimOrList, eventId, actor) => {
    const list = Array.isArray(claimOrList) ? claimOrList : [claimOrList];
    const evt = TP.EVENTS.find(e => e.id === eventId) || TP.EVENTS[0];
    if (!evt) return 0;
    let count = 0;
    list.forEach(c => {
      if (!c) return;
      c.eventTag = evt.id;
      if (TP.addAudit) TP.addAudit(c, actor || 'Claims Manager', 'Tagged to Event (' + evt.id + ')', evt.title);
      count++;
    });
    TP.touch();
    return count;
  };

  TP.HANDLER_SKILLS = {
    'Dakshata A A': { skills: ['Death', 'High-Value', 'MACT'], limit: 160 },
    'Karthik Raman': { skills: ['Death', 'Appeals', 'Litigation'], limit: 220 },
    'Meena Subramanian': { skills: ['Disability', 'Grievous Injury'], limit: 220 },
    'Rohit Verma': { skills: ['TPPD', 'Simple Injury', 'Lok Adalat'], limit: 220 },
    'Ananya Iyer': { skills: ['Disability', 'FastDAR', 'Offer'], limit: 220 },
    'Imran Sheikh': { skills: ['Recovery', 'MACT', 'Hit & Run'], limit: 220 }
  };

  TP.ALLOCATION_RULES = [
    { id: 'RUL-01', jurisdiction: 'Chennai / Madras HC', claimType: 'Death / Multiple Fatality', valueBand: '> ₹25 Lakhs', targetSkill: 'Senior Handler · Death / Litigation', ruleText: 'Auto-route fatal & high-exposure matters to Senior Handler (Karthik Raman / Legal Desk)' },
    { id: 'RUL-02', jurisdiction: 'Mumbai / Pune MACT', claimType: 'Grievous Injury / Disability', valueBand: '₹5L – ₹25L', targetSkill: 'Disability / FastDAR', ruleText: 'Match disability quantum cases to handlers certified in Medico-Legal Assessment (Ananya Iyer / Meena Subramanian)' },
    { id: 'RUL-03', jurisdiction: 'All Tribunals', claimType: 'Simple Injury / TPPD', valueBand: '≤ ₹5 Lakhs', targetSkill: 'TPPD / Simple Injury', ruleText: 'Round-robin load balancing under 220 active claims threshold (Rohit Verma / Imran Sheikh)' },
    { id: 'RUL-04', jurisdiction: 'All Regions', claimType: 'Mass-Casualty / Catastrophe Event', valueBand: 'Any', targetSkill: 'Designated Event Lead', ruleText: 'Consolidate all event-tagged claims under a single lead desk for uniform liability stand' }
  ];

  TP.SLA_PARAMS = [
    { stage: 'Intimation', claimType: 'All TP', targetDays: 2, escL1: 'Day 2 (Team Lead)', escL2: 'Day 4 (Claims Manager)', statutory: 'Sec 158(6) / FAR 48h' },
    { stage: 'Validation', claimType: 'Policy / NBNR', targetDays: 5, escL1: 'Day 5 (Team Lead)', escL2: 'Day 7 (Claims Manager)', statutory: 'IRDAI 5-day policy check' },
    { stage: 'Investigation', claimType: 'Death / Grievous', targetDays: 30, escL1: 'Day 25 (Risk Alert)', escL2: 'Day 30 (Claims Manager)', statutory: 'MV Act Form II DAR 30d' },
    { stage: 'Legal', claimType: 'MACT Written Statement', targetDays: 30, escL1: 'Day 21 (Litigation)', escL2: 'Day 30 (Claims Manager)', statutory: 'CPC / MACT Summons 30d' },
    { stage: 'Settlement', claimType: 'Offer to Payment', targetDays: 15, escL1: 'Day 12 (Finance)', escL2: 'Day 15 (Zonal Head)', statutory: 'Sec 149 / Award Deposit 30d' },
    { stage: 'Closure', claimType: 'Post-Pay Reconciliation', targetDays: 10, escL1: 'Day 8 (Handler)', escL2: 'Day 10 (Claims Manager)', statutory: 'Zero-reserve audit closure' }
  ];

  TP.AUTHORITY_MATRIX = [
    { role: 'Claims Handler', reserve: 'Up to ₹5L', offer: 'Up to ₹3L', compromise: 'No', awardPay: 'Recommend only', appeal: 'No', denial: 'Raise only', expense: 'Up to ₹15k' },
    { role: 'Branch Approver', reserve: 'Up to ₹15L', offer: 'Up to ₹10L', compromise: 'Up to ₹8L', awardPay: 'Up to ₹15L', appeal: 'Recommend', denial: 'Up to ₹5L', expense: 'Up to ₹50k' },
    { role: 'Zonal Approver', reserve: 'Up to ₹35L', offer: 'Up to ₹25L', compromise: 'Up to ₹20L', awardPay: 'Up to ₹35L', appeal: 'Yes', denial: 'Up to ₹20L', expense: 'Up to ₹1.5L' },
    { role: 'Technical Committee', reserve: 'Up to ₹75L', offer: 'Up to ₹50L', compromise: 'Up to ₹45L', awardPay: 'Up to ₹75L', appeal: 'Yes (HC)', denial: 'Up to ₹50L', expense: 'Up to ₹3L' },
    { role: 'National / Corporate', reserve: 'Unlimited', offer: 'Unlimited', compromise: 'Unlimited', awardPay: 'Unlimited', appeal: 'SC / HC', denial: 'Unlimited', expense: 'Unlimited' }
  ];

  const RESERVE_BANDS = {
    Death: { min: 15, max: 48 },
    'Grievous Injury': { min: 4, max: 22 },
    'Simple Injury': { min: 0.5, max: 4.5 },
    'TP Property Damage': { min: 0.3, max: 3.0 }
  };

  TP.claimFinancials = (c) => {
    const res = Number(c.reserve) || 0;
    const isPreReg = ['intimated', 'nbnr', 'policy_validation'].includes(c.status);
    const hasOffer = ['offer_made', 'pending_approval', 'payment_initiated', 'payment_failed', 'paid', 'recovery_pending', 'closed'].includes(c.status);
    const hasAward = !!c.litigated && ['award_passed', 'award_compliance', 'appeal', 'payment_initiated', 'paid', 'recovery_pending', 'closed'].includes(c.status);
    const isPaid = ['paid', 'recovery_pending', 'closed'].includes(c.status);
    const claimed = isPreReg ? 0 : +(res * 1.4).toFixed(2);
    const offered = hasOffer && res > 0 ? +(res * 0.85).toFixed(2) : 0;
    const awarded = hasAward && res > 0 ? +(res * 0.92).toFixed(2) : 0;
    const paid = isPaid && res > 0 ? +(res * 0.9).toFixed(2) : 0;
    const band = RESERVE_BANDS[c.loss] || { min: 0.5, max: 25 };
    const outOfTolerance = !isPreReg && res > 0 && (res < band.min || res > band.max);
    const majorLoss = res >= 25;
    return { claimed, offered, awarded, paid, outOfTolerance, majorLoss, band };
  };

  TP.approvalPendencyOf = (c) => {
    const needMap = {
      pending_approval: c.loss === 'Death' || c.reserve >= 25 ? 'Committee' : 'Offer / Proposal',
      offer_made: 'Offer / Proposal',
      liability_assessment: 'Liability Decision',
      lok_adalat: 'Compromise',
      reopened: 'Reopen'
    };
    const type = needMap[c.status];
    if (!type) return null;
    if (c.status === 'liability_assessment' && (c.n % 3 !== 0)) return null;
    const res = Number(c.reserve) || 0;
    const level = res >= 50 ? 'Corporate' : res >= 35 ? 'National' : res >= 20 ? 'Technical' : res >= 10 ? 'Zonal' : 'Branch';
    const pendingAge = Math.max(1, (c.ageDays % 28) + 1);
    return {
      claim: c,
      type,
      amount: res,
      level,
      approverRole: 'Claims Approver',
      age: pendingAge,
      breached: TP.sla(c, 'claims_manager').state === 'breached' || pendingAge > 7
    };
  };

  TP.PROVIDERS = [
    { code: 'ADV-101', name: 'Adv. R. Sankaranarayanan', type: 'Advocate', jurisdiction: 'MACT Chennai · Madras HC', panelStatus: 'Active', outcomeScore: 91, avgCost: 0.42, avgTat: 18, rating: 4.8 },
    { code: 'ADV-102', name: 'Adv. M. Jayakumar', type: 'Advocate', jurisdiction: 'MACT Chennai · Chengalpattu', panelStatus: 'Active', outcomeScore: 86, avgCost: 0.36, avgTat: 21, rating: 4.5 },
    { code: 'ADV-103', name: 'Adv. K. Meenakshi', type: 'Advocate', jurisdiction: 'MACT Madurai · Trichy', panelStatus: 'Active', outcomeScore: 88, avgCost: 0.34, avgTat: 19, rating: 4.6 },
    { code: 'ADV-104', name: 'Adv. V. Karthikeyan', type: 'Advocate', jurisdiction: 'MACT Coimbatore · Salem', panelStatus: 'Active', outcomeScore: 84, avgCost: 0.39, avgTat: 23, rating: 4.3 },
    { code: 'ADV-105', name: 'Adv. S. Balasubramanian', type: 'Advocate', jurisdiction: 'MACT Trichy · Thanjavur', panelStatus: 'Active', outcomeScore: 89, avgCost: 0.33, avgTat: 17, rating: 4.7 },
    { code: 'ADV-106', name: 'Adv. R. Lakshmi', type: 'Advocate', jurisdiction: 'MACT Chennai · Lok Adalat', panelStatus: 'Active', outcomeScore: 93, avgCost: 0.38, avgTat: 15, rating: 4.9 },
    { code: 'INV-201', name: 'Southern Motor Investigations', type: 'Investigator', jurisdiction: 'Tamil Nadu & Puducherry', panelStatus: 'Active', outcomeScore: 90, avgCost: 0.14, avgTat: 9, rating: 4.7 },
    { code: 'INV-202', name: 'Deccan Claims Verification Unit', type: 'Investigator', jurisdiction: 'Telangana & Karnataka', panelStatus: 'Active', outcomeScore: 85, avgCost: 0.16, avgTat: 11, rating: 4.4 },
    { code: 'INV-203', name: 'Western India MedLegal Assessors', type: 'Investigator', jurisdiction: 'Maharashtra & Gujarat', panelStatus: 'Active', outcomeScore: 82, avgCost: 0.18, avgTat: 13, rating: 4.2 },
    { code: 'INV-204', name: 'Apex Spot Survey & IO Desk', type: 'Investigator', jurisdiction: 'Delhi NCR & Haryana', panelStatus: 'Active', outcomeScore: 79, avgCost: 0.15, avgTat: 14, rating: 4.0 }
  ];
  TP.PROVIDER_REQUESTS = [];
  TP.ADVOCATE_HISTORY = [
    { claimId: 'IN2025/00001', prevAdvocate: 'Adv. M. Jayakumar', newAdvocate: 'Adv. R. Sankaranarayanan', date: TP.addDays(today, -14), reason: 'High-exposure Death claim escalation (#123)' },
    { claimId: 'IN2025/00513', prevAdvocate: 'Adv. V. Karthikeyan', newAdvocate: 'Adv. R. Lakshmi', date: TP.addDays(today, -9), reason: 'Tribunal bench transfer to MACT Bengaluru' }
  ];

  TP.qcSamplesOf = () => TP.claims
    .filter(c => c.status === 'closed' || c.status === 'paid')
    .slice(0, 14)
    .map((c, idx) => ({
      claimId: c.id,
      slug: c.slug,
      claimant: c.claimant,
      qcType: c.status === 'paid' ? 'Pre-Payment QC' : 'Post-Payment Closed Sample',
      reviewer: 'Shalini Iyer (QC Reviewer)',
      score: 88 + (c.n % 12),
      result: (c.n % 7 === 0) ? 'Observation Raised' : 'Passed',
      note: (c.n % 7 === 0) ? 'Verify original discharge voucher counter-signature' : 'Documentation, reserve & payment checks compliant',
      date: TP.addDays(today, -(idx + 2))
    }));
})();
