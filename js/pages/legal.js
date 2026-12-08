/* ============================================================
   Legal & Litigation Dashboard
   ============================================================ */
(function () {
  'use strict';
  const TP = (window.TP = window.TP || {});
  const { icon, esc } = TP;
  TP.pages = TP.pages || {};

  const DATA = {
    cases: [
      { id: 'IN2025/00986', slug: 'IN2025-00986', caseNo: 'MCOP 412/2025', court: 'MACT Chennai', advocate: 'Appointed', investigator: 'Appointed', nextDate: '10-12-2026', status: 'Statement Due', tone: '#ef4444', action: 'Open' },
      { id: 'IN2025/00871', slug: 'IN2025-00871', caseNo: 'MCOP 389/2025', court: 'MACT Chennai', advocate: 'Appointed', investigator: 'In progress', nextDate: '12-12-2026', status: 'Evidence', tone: '#8b5cf6', action: 'Open' },
      { id: 'IN2025/00790', slug: 'IN2025-00790', caseNo: 'MCOP 245/2025', court: 'MACT Trichy', advocate: 'Appointed', investigator: 'Appointed', nextDate: '15-12-2026', status: 'Arguments', tone: '#2563eb', action: 'Open' },
      { id: 'IN2025/00655', slug: 'IN2025-00655', caseNo: 'MCOP 198/2025', court: 'MACT Salem', advocate: 'To appoint', investigator: 'Appointed', nextDate: '18-12-2026', status: 'Advocate Needed', tone: '#f59e0b', action: 'Appoint' },
      { id: 'IN2025/01012', slug: 'IN2025-01012', caseNo: 'Summons only', court: 'MACT Madurai', advocate: 'To appoint', investigator: 'To appoint', nextDate: '21-12-2026', status: 'Register Petition', tone: '#f97316', action: 'Register' }
    ],
    hearings: [
      { id: 'IN2025/00986', slug: 'IN2025-00986', caseNo: 'MCOP 412/2025', court: 'MACT Chennai', advocate: 'Adv. R. Lakshmi', investigator: 'Appointed', nextDate: '10-12-2026', status: 'Due in 24h', tone: '#ef4444', action: 'Open' },
      { id: 'IN2025/00871', slug: 'IN2025-00871', caseNo: 'MCOP 389/2025', court: 'MACT Chennai', advocate: 'Adv. R. Lakshmi', investigator: 'In progress', nextDate: '12-12-2026', status: 'Evidence', tone: '#8b5cf6', action: 'Open' },
      { id: 'IN2025/00790', slug: 'IN2025-00790', caseNo: 'MCOP 245/2025', court: 'MACT Trichy', advocate: 'Adv. S. Balasubramanian', investigator: 'Appointed', nextDate: '15-12-2026', status: 'Arguments', tone: '#2563eb', action: 'Open' },
      { id: 'IN2025/00655', slug: 'IN2025-00655', caseNo: 'MCOP 198/2025', court: 'MACT Salem', advocate: 'To appoint', investigator: 'Appointed', nextDate: '18-12-2026', status: 'Advocate Needed', tone: '#f59e0b', action: 'Appoint' },
      { id: 'IN2025/00540', slug: 'IN2025-00540', caseNo: 'MCOP 112/2024', court: 'MACT Chennai', advocate: 'Adv. R. Lakshmi', investigator: 'Completed', nextDate: '20-12-2026', status: 'Award Compliance', tone: '#ef4444', action: 'Open' },
      { id: 'IN2025/00815', slug: 'IN2025-00815', caseNo: 'LA 44/2025', court: 'Lok Adalat Chennai', advocate: 'Adv. K. Meenakshi', investigator: 'Completed', nextDate: '22-12-2026', status: 'Lok Adalat Sitting', tone: '#10b981', action: 'Open' },
      { id: 'IN2025/00488', slug: 'IN2025-00488', caseNo: 'MCOP 084/2024', court: 'MACT Coimbatore', advocate: 'Adv. V. Karthikeyan', investigator: 'Completed', nextDate: '24-12-2026', status: 'Cross-Examination', tone: '#2563eb', action: 'Open' }
    ],
    offers: [
      { id: 'IN2025/00914', slug: 'IN2025-00914', caseNo: 'FDAR 118/2025', court: 'MACT Chennai', advocate: 'Appointed', investigator: 'Completed', nextDate: '11-12-2026', status: 'Offer Sent', tone: '#2563eb', action: 'Open' },
      { id: 'IN2025/00842', slug: 'IN2025-00842', caseNo: 'FDAR 094/2025', court: 'MACT Coimbatore', advocate: 'Appointed', investigator: 'Completed', nextDate: '14-12-2026', status: 'DoA Pending', tone: '#f59e0b', action: 'Open' },
      { id: 'IN2025/00776', slug: 'IN2025-00776', caseNo: 'MCOP 302/2025', court: 'MACT Madurai', advocate: 'Appointed', investigator: 'Appointed', nextDate: '16-12-2026', status: 'FastDAR Filed', tone: '#10b981', action: 'Open' },
      { id: 'IN2025/00698', slug: 'IN2025-00698', caseNo: 'FDAR 071/2025', court: 'MACT Salem', advocate: 'To appoint', investigator: 'Completed', nextDate: '19-12-2026', status: 'Claimant Review', tone: '#8b5cf6', action: 'Appoint' },
      { id: 'IN2025/00612', slug: 'IN2025-00612', caseNo: 'MCOP 156/2025', court: 'MACT Trichy', advocate: 'Appointed', investigator: 'Completed', nextDate: '22-12-2026', status: 'Counter Offer', tone: '#f97316', action: 'Open' }
    ],
    awards: [
      { id: 'IN2025/00540', slug: 'IN2025-00540', caseNo: 'MCOP 112/2024', court: 'MACT Chennai', advocate: 'Appointed', investigator: 'Completed', nextDate: '10-12-2026', status: 'Deposit Due', tone: '#ef4444', action: 'Open' },
      { id: 'IN2025/00488', slug: 'IN2025-00488', caseNo: 'MCOP 084/2024', court: 'MACT Coimbatore', advocate: 'Appointed', investigator: 'Completed', nextDate: '14-12-2026', status: 'Award Passed', tone: '#2563eb', action: 'Open' },
      { id: 'IN2025/00431', slug: 'IN2025-00431', caseNo: 'MCOP 065/2024', court: 'MACT Madurai', advocate: 'Appointed', investigator: 'Completed', nextDate: '17-12-2026', status: 'Interim u/s 140', tone: '#f59e0b', action: 'Open' },
      { id: 'IN2025/00395', slug: 'IN2025-00395', caseNo: 'MCOP 049/2024', court: 'MACT Trichy', advocate: 'Appointed', investigator: 'Completed', nextDate: '20-12-2026', status: 'Compliance Due', tone: '#f97316', action: 'Open' }
    ],
    compromise: [
      { id: 'IN2025/00815', slug: 'IN2025-00815', caseNo: 'LA 44/2025', court: 'Lok Adalat Chennai', advocate: 'Appointed', investigator: 'Completed', nextDate: '11-12-2026', status: 'Lok Adalat', tone: '#10b981', action: 'Open' },
      { id: 'IN2025/00744', slug: 'IN2025-00744', caseNo: 'LA 39/2025', court: 'Lok Adalat Trichy', advocate: 'Appointed', investigator: 'Completed', nextDate: '14-12-2026', status: 'Consent Terms', tone: '#2563eb', action: 'Open' },
      { id: 'IN2025/00680', slug: 'IN2025-00680', caseNo: 'MCOP 211/2025', court: 'MACT Salem', advocate: 'Appointed', investigator: 'Completed', nextDate: '18-12-2026', status: 'Conciliation', tone: '#8b5cf6', action: 'Open' },
      { id: 'IN2025/00599', slug: 'IN2025-00599', caseNo: 'LA 27/2025', court: 'Lok Adalat Madurai', advocate: 'Appointed', investigator: 'Completed', nextDate: '22-12-2026', status: 'Settlement Ready', tone: '#10b981', action: 'Open' },
      { id: 'IN2025/00522', slug: 'IN2025-00522', caseNo: 'LA 19/2025', court: 'Lok Adalat Coimbatore', advocate: 'Appointed', investigator: 'Completed', nextDate: '26-12-2026', status: 'Pre-Lok Adalat', tone: '#2563eb', action: 'Open' }
    ],
    appeals: [
      { id: 'IN2025/00284', slug: 'IN2025-00284', caseNo: 'CMA 142/2025', court: 'Madras High Court', advocate: 'Sr. Counsel', investigator: 'Completed', nextDate: '12-12-2026', status: 'Appeal Filed', tone: '#2563eb', action: 'Open' },
      { id: 'IN2025/00210', slug: 'IN2025-00210', caseNo: 'CMA 118/2025', court: 'Madurai Bench HC', advocate: 'Sr. Counsel', investigator: 'Completed', nextDate: '16-12-2026', status: 'Stay Granted', tone: '#10b981', action: 'Open' },
      { id: 'IN2025/00175', slug: 'IN2025-00175', caseNo: 'MCOP 012/2024', court: 'Madras High Court', advocate: 'To appoint', investigator: 'Completed', nextDate: '21-12-2026', status: 'Limitation Check', tone: '#ef4444', action: 'Appoint' }
    ]
  };

  const TABS = [
    { key: 'cases', label: 'Cases' },
    { key: 'offers', label: 'Offers & FastDAR' },
    { key: 'awards', label: 'Awards & Interim' },
    { key: 'compromise', label: 'Compromise' },
    { key: 'appeals', label: 'Appeals' }
  ];

  const META = {
    cases: { title: 'Cases', sub: 'Court matters, litigation stages, advocate & investigator status' },
    hearings: { title: 'Hearings This Week', sub: 'Scheduled MACT proceedings and tribunal appearance dates' },
    offers: { title: 'Offers & FastDAR', sub: 'Pre-trial settlements, Section 149 offers and FastDAR filings' },
    awards: { title: 'Awards & Interim', sub: 'MACT awards, interim compensation orders and deposit deadlines' },
    compromise: { title: 'Compromise', sub: 'Lok Adalat referrals, conciliation and TPPD direct settlements' },
    appeals: { title: 'Appeals', sub: 'First appeals (s.173), stay applications and limitation review' }
  };

  const HEARINGS = [
    { date: '10-12-2026', id: 'IN2025/00986', slug: 'IN2025-00986', desc: 'MACT Chennai · Written Statement', badge: 'Due in 24h', cls: 'red' },
    { date: '12-12-2026', id: 'IN2025/00871', slug: 'IN2025-00871', desc: 'MACT Chennai · Evidence', badge: 'Scheduled', cls: 'blue' },
    { date: '15-12-2026', id: 'IN2025/00790', slug: 'IN2025-00790', desc: 'MACT Trichy · Arguments', badge: 'Scheduled', cls: 'blue' },
    { date: '18-12-2026', id: 'IN2025/00655', slug: 'IN2025-00655', desc: 'MACT Salem · Appointment of advocate', badge: 'Action', cls: 'amber' }
  ];

  const KPIS = [
    { key: 'cases', label: 'Active Cases', val: '38', tr: 6, sub: 'vs last 30 days', icon: 'gavel', tone: '#2563eb' },
    { key: 'hearings', label: 'Hearings This Week', val: '7', tr: 2, sub: 'vs last week', icon: 'calendar', tone: '#8b5cf6' },
    { key: 'offers', label: 'Offers Pending', val: '5', tr: -3, sub: 'vs last 30 days', icon: 'file', tone: '#f59e0b' },
    { key: 'awards', label: 'Awards to Comply', val: '4', tr: -1, sub: 'vs last 30 days', icon: 'flag', tone: '#ef4444' },
    { key: 'compromise', label: 'Compromise Eligible', val: '9', tr: 8, sub: 'vs last 30 days', icon: 'building', tone: '#10b981' },
    { key: 'appeals', label: 'Appeals', val: '3', tr: 0, sub: 'vs last 30 days', icon: 'layers', tone: '#0ea5e9' }
  ];

  function openRegisterModal(row, onDone) {
    TP.openModal(`
      <div class="modal-h"><div class="ico-tile" style="--c:#2563eb">${icon('filePlus', 18)}</div><h3>Register Petition / Summons</h3><button type="button" class="icon-btn" style="margin-left:auto" data-act="close" aria-label="Close modal">${icon('x', 18)}</button></div>
      <div class="modal-b"><div class="form">
        <div class="field"><label for="lg-id">Claim ID</label><input id="lg-id" value="${esc(row ? row.id : 'IN2025/01012')}" placeholder="IN2025/00001"></div>
        <div class="field"><label for="lg-case">Petition / Case No.</label><input id="lg-case" value="${esc(row && row.caseNo !== 'Summons only' ? row.caseNo : '')}" placeholder="e.g. MCOP 512/2025"></div>
        <div class="field"><label for="lg-court">Tribunal / Court</label><input id="lg-court" value="${esc(row ? row.court : 'MACT Chennai')}"></div>
        <div class="field"><label for="lg-sec">Section</label><select id="lg-sec"><option>Section 166 – Fault Liability</option><option>Section 164 – No-Fault</option><option>Section 140 – Interim Relief</option></select></div>
        <div class="field"><label for="lg-date">First Hearing Date</label><input id="lg-date" type="date" value="2026-12-18"></div>
        <div class="field"><label for="lg-recv">Summons Received Date</label><input id="lg-recv" type="date" value="2026-12-03"></div>
        <div class="field full"><label for="lg-note">Remarks</label><textarea id="lg-note" placeholder="Summons details, claimed amount, or directions…"></textarea></div>
      </div></div>
      <div class="modal-f"><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="lg-save">${icon('check', 16)} Register Petition</button></div>`);
    document.getElementById('lg-save').addEventListener('click', () => {
      const caseNo = document.getElementById('lg-case').value.trim() || 'MCOP 512/2025';
      const cid = document.getElementById('lg-id').value.trim();
      if (row) {
        row.caseNo = caseNo;
        row.status = 'Statement Due';
        row.tone = '#ef4444';
        row.action = 'Open';
      }
      const c = TP.byId[cid.replace('/', '-')];
      if (c) TP.setStatus(c, 'ws_due', 'Legal Officer', `Petition ${caseNo} registered at ${document.getElementById('lg-court').value}`);
      TP.closeAll();
      TP.toast(`Petition ${caseNo} registered for ${cid}`, 'checkCircle');
      if (onDone) onDone();
    });
  }

  function openAppointModal(row, onDone) {
    TP.openModal(`
      <div class="modal-h"><div class="ico-tile" style="--c:#2563eb">${icon('users', 18)}</div><h3>Appoint Advocate / Investigator</h3><button type="button" class="icon-btn" style="margin-left:auto" data-act="close" aria-label="Close modal">${icon('x', 18)}</button></div>
      <div class="modal-b"><div class="form">
        <div class="field"><label for="ap-id">Claim ID</label><input id="ap-id" value="${esc(row ? row.id : 'IN2025/00655')}"></div>
        <div class="field"><label for="ap-type">Appointment Type</label><select id="ap-type"><option>Panel Advocate</option><option>Field Investigator</option><option>Both Advocate & Investigator</option></select></div>
        <div class="field"><label for="ap-adv">Panel Advocate</label><select id="ap-adv"><option>Adv. R. Lakshmi (Madras HC / MACT)</option><option>Adv. S. Balasubramanian</option><option>Adv. K. Meenakshi</option><option>Adv. V. Karthikeyan</option></select></div>
        <div class="field"><label for="ap-inv">Investigator Agency</label><select id="ap-inv"><option>Apex Fact-Finders Pvt Ltd</option><option>Southern Motor Investigations</option><option>Vigilance Claims Audit</option></select></div>
        <div class="field full"><label for="ap-note">Instructions / Scope</label><textarea id="ap-note" placeholder="Specify written statement deadline, DL/RC verification, or spot survey scope…"></textarea></div>
      </div></div>
      <div class="modal-f"><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="ap-save">${icon('check', 16)} Confirm Appointment</button></div>`);
    document.getElementById('ap-save').addEventListener('click', () => {
      const cid = document.getElementById('ap-id').value.trim();
      const adv = document.getElementById('ap-adv').value.split(' (')[0];
      if (row) {
        row.advocate = 'Appointed';
        if (row.investigator === 'To appoint') row.investigator = 'Appointed';
        row.status = 'Evidence';
        row.tone = '#8b5cf6';
        row.action = 'Open';
      }
      const c = TP.byId[cid.replace('/', '-')];
      if (c) c.extra.push({ t: new Date(), s: c.status, actor: 'Legal Officer', text: `Appointed ${adv} for ${c.court}` });
      TP.closeAll();
      TP.toast(`${adv} appointed for ${cid}`, 'checkCircle');
      if (onDone) onDone();
    });
  }

  function openOpinionModal() {
    TP.openModal(`
      <div class="modal-h"><div class="ico-tile" style="--c:#2563eb">${icon('scale', 18)}</div><h3>Request Legal Opinion</h3><button type="button" class="icon-btn" style="margin-left:auto" data-act="close" aria-label="Close modal">${icon('x', 18)}</button></div>
      <div class="modal-b"><div class="form">
        <div class="field"><label for="op-id">Claim ID</label><input id="op-id" value="IN2025/00986"></div>
        <div class="field"><label for="op-topic">Opinion Topic</label><select id="op-topic"><option>Liability & Section 149 Defence</option><option>Quantum & Multiplier Assessment</option><option>Appeal Feasibility (High Court)</option><option>Lok Adalat Compromise Range</option></select></div>
        <div class="field"><label for="op-adv">Assign to Counsel</label><select id="op-adv"><option>Sr. Adv. P. Sundaram</option><option>Adv. R. Lakshmi</option><option>Legal Head – Motor TP</option></select></div>
        <div class="field"><label for="op-date">Target SLA Date</label><input id="op-date" type="date" value="2026-12-16"></div>
        <div class="field full"><label for="op-note">Case Background & Query</label><textarea id="op-note" placeholder="Summarize policy breach, permit/DL issue, or award points for legal review…"></textarea></div>
      </div></div>
      <div class="modal-f"><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="op-save">${icon('send', 15)} Send Request</button></div>`);
    document.getElementById('op-save').addEventListener('click', () => {
      const cid = document.getElementById('op-id').value.trim();
      const adv = document.getElementById('op-adv').value;
      TP.closeAll();
      TP.toast(`Legal opinion requested from ${adv} for ${cid}`, 'checkCircle');
    });
  }

  function renderManagerLegalWorkbench(p, q) {
    const litigated = TP.claims.filter(c => c.litigated && c.status !== 'closed');
    const hearingsWeek = litigated.filter(c => c.nextHearing && (c.nextHearing - TP.today) / 864e5 >= 0 && (c.nextHearing - TP.today) / 864e5 <= 7);
    const wsDue = litigated.filter(c => c.status === 'ws_due');
    const awardsComply = litigated.filter(c => c.status === 'award_passed' || c.status === 'award_compliance');
    const appealsDue = litigated.filter(c => c.status === 'appeal');

    const mapRow = (c) => ({
      id: c.id,
      slug: c.slug,
      caseNo: c.caseNo || 'Summons awaited',
      court: c.court || c.city || '—',
      advocate: c.advocate || 'To appoint (Legal)',
      investigator: c.inv ? 'Assigned' : 'Completed / NA',
      nextDate: c.nextHearing ? ('Scheduled: ' + TP.fmtDate(c.nextHearing)) : (c.hearing ? TP.fmtDate(c.hearing) : '—'),
      status: TP.STATUS[c.status] ? TP.STATUS[c.status].label : c.status,
      tone: TP.TONES[(TP.STATUS[c.status] || {}).tone] || '#2563eb'
    });

    const mgrSets = {
      cases: litigated.slice(0, 30).map(mapRow),
      hearings: hearingsWeek.map(mapRow),
      ws: wsDue.map(mapRow),
      awards: awardsComply.map(mapRow),
      appeals: appealsDue.map(mapRow)
    };
    let activeKey = q && mgrSets[q.tab] ? q.tab : 'cases';

    const courtMap = {};
    litigated.forEach(c => { const k = c.court || 'Other Tribunal'; courtMap[k] = (courtMap[k] || 0) + 1; });
    const byCourt = Object.entries(courtMap).sort((a, b) => b[1] - a[1]);

    const mgrKpis = [
      { key: 'cases', label: 'Active Cases', val: litigated.length, icon: 'gavel', tone: '#2563eb' },
      { key: 'hearings', label: 'Hearings This Week', val: hearingsWeek.length, icon: 'calendar', tone: '#8b5cf6' },
      { key: 'ws', label: 'Pending Written Statements', val: wsDue.length, icon: 'file', tone: '#ef4444' },
      { key: 'awards', label: 'Awards to Comply', val: awardsComply.length, icon: 'flag', tone: '#f59e0b' },
      { key: 'appeals', label: 'Appeals Due', val: appealsDue.length, icon: 'layers', tone: '#0ea5e9' }
    ];
    const mgrTabs = [
      { key: 'cases', label: 'Cases' },
      { key: 'hearings', label: 'Hearings This Week' },
      { key: 'ws', label: 'Pending Written Statements' },
      { key: 'awards', label: 'Awards to Comply' },
      { key: 'appeals', label: 'Appeals Due' }
    ];

    const html = `
      <div class="cc-card" style="background:#f8fbff;margin-bottom:12px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <div style="font-size:12px;color:#334155">${icon('lock', 14)} <b>View Only for Claims Manager:</b> Panel advocate appointments, pleadings and petition registration are executed by Legal / Litigation Officer.</div>
          <button type="button" class="btn sm" disabled title="Owned by Legal Officer" style="opacity:0.6;cursor:not-allowed">${icon('lock', 12)} Appoint Advocate (Legal Only)</button>
        </div>
      </div>

      <div class="mgr-kpi-grid" style="grid-template-columns:repeat(5,minmax(0,1fr));margin-bottom:12px">
        ${mgrKpis.map(k => `
          <div class="kpi ${k.key === activeKey ? 'active' : ''}" data-mgr-lkpi="${k.key}" role="button" tabindex="0">
            <div class="k-top"><div class="ico-tile" style="--c:${k.tone}">${icon(k.icon, 14)}</div><span>${esc(k.label)}</span></div>
            <div class="k-val">${k.val}</div>
          </div>
        `).join('')}
      </div>

      <section class="cc-card" style="margin-bottom:12px">
        <div class="cc-card-head"><h3 class="cc-card-title">${icon('building', 14)} Cases by Court / Tribunal</h3></div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          ${byCourt.map(([ct, cnt]) => `<span class="cc-pill cc-pill-blue">${esc(ct)}: <b>${cnt}</b></span>`).join('')}
        </div>
      </section>

      <div class="tabs" id="legal-tabs" style="margin-bottom:12px">
        ${mgrTabs.map(t => `<button type="button" class="tab ${activeKey === t.key ? 'on' : ''}" data-mgr-ltab="${t.key}">${esc(t.label)} <em>${mgrSets[t.key].length}</em></button>`).join('')}
      </div>

      <section class="cc-card">
        <div class="cc-table-wrap">
          <table class="cc-table">
            <thead><tr><th>Claim ID</th><th>Case No.</th><th>Court</th><th>Advocate</th><th>Hearing / Date</th><th>Status</th><th style="text-align:right">Action</th></tr></thead>
            <tbody id="mgr-legal-tbody"></tbody>
          </table>
        </div>
      </section>`;

    return {
      html,
      after(root) {
        if (!root) return;
        const tbody = root.querySelector('#mgr-legal-tbody');
        const draw = () => {
          const rows = mgrSets[activeKey] || [];
          tbody.innerHTML = rows.map(r => `
            <tr>
              <td class="mono"><a class="cc-claim-link" href="#/p/${p.slug}/claim/${esc(r.slug)}">${esc(r.id)}</a></td>
              <td>${esc(r.caseNo)}</td>
              <td>${esc(r.court)}</td>
              <td>${esc(r.advocate)}</td>
              <td class="mono">${esc(r.nextDate)}</td>
              <td><span class="chip" style="--c:${r.tone}">${esc(r.status)}</span></td>
              <td style="text-align:right"><a class="btn sm" href="#/p/${p.slug}/claim/${esc(r.slug)}">Open Claim</a></td>
            </tr>
          `).join('') || '<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:14px">No matters in this category.</td></tr>';
          root.querySelectorAll('[data-mgr-ltab]').forEach(b => b.classList.toggle('on', b.dataset.mgrLtab === activeKey));
          root.querySelectorAll('[data-mgr-lkpi]').forEach(b => b.classList.toggle('active', b.dataset.mgrLkpi === activeKey));
        };
        root.querySelectorAll('[data-mgr-ltab]').forEach(b => b.onclick = () => { activeKey = b.dataset.mgrLtab; draw(); });
        root.querySelectorAll('[data-mgr-lkpi]').forEach(b => b.onclick = () => { activeKey = b.dataset.mgrLkpi; draw(); });
        draw();
      }
    };
  }

  TP.pages.legal = (p, q) => {
    if (p.slug === 'claims_manager') {
      return renderManagerLegalWorkbench(p, q);
    }
    let activeKey = q && DATA[q.tab] ? q.tab : 'cases';

    const kpiHtml = KPIS.map(k => {
      const trCls = k.tr > 0 ? 'up' : k.tr < 0 ? 'down' : 'up';
      const trIco = k.tr < 0 ? 'arrowDown' : 'arrowUp';
      const isActive = k.key === activeKey;
      return `<div class="kpi ${isActive ? 'active' : ''}" data-kpi="${k.key}" role="button" tabindex="0" title="Click to view ${esc(k.label)}">
        <div class="k-top"><div class="ico-tile" style="--c:${k.tone}">${icon(k.icon, 15)}</div><span>${esc(k.label)}</span></div>
        <div class="k-val">${esc(k.val)}</div>
        <span class="k-tr"><b class="${trCls}">${icon(trIco, 13)}${Math.abs(k.tr)}%</b> ${esc(k.sub)}</span>
      </div>`;
    }).join('');

    const totalCases = (DATA.cases || []).length;

    const html = `
<div class="grid kpis" style="margin-bottom:14px">${kpiHtml}</div>

<div class="tabs" id="legal-tabs" style="margin-bottom:12px" role="tablist" aria-label="Legal workbench views">
  ${TABS.map(t => `<button type="button" class="tab ${activeKey === t.key ? 'on' : ''}" data-ltab="${t.key}" role="tab" aria-selected="${activeKey === t.key}">${esc(t.label)} <em>${(DATA[t.key] || []).length}</em></button>`).join('')}
</div>

<div class="legal-grid">
  ${TP.ui.accordion({
    id: 'acc-legal-cases',
    cls: 'legal-main',
    title: 'Active Cases',
    sub: 'Court matters, litigation stages and advocacy progress',
    icon: 'scale',
    badge: `<span id="legal-table-cnt" class="chip blue">${totalCases} items</span>`,
    open: true,
    body: `
      <div class="table-wrap" style="margin:0 -16px -14px;width:calc(100% + 32px)">
        <table class="t legal-table">
          <thead>
            <tr>
              <th>Claim ID</th>
              <th>Case No.</th>
              <th>Court</th>
              <th>Advocate</th>
              <th>Investigator</th>
              <th>Next Date</th>
              <th>Status</th>
              <th style="text-align:right">Action</th>
            </tr>
          </thead>
          <tbody id="legal-tbody"></tbody>
        </table>
      </div>`
  })}

  <div class="legal-side">
    ${TP.ui.accordion({
      id: 'acc-legal-hearings',
      title: 'Upcoming Hearings',
      sub: 'Scheduled tribunal & court appearances',
      icon: 'calendar',
      badge: `<span class="legal-week-cnt">${HEARINGS.length} this week</span>`,
      open: true,
      body: `
        <div class="hearing-list">
          ${HEARINGS.map(h => `
            <a class="hearing-item" href="#/p/${p.slug}/claim/${h.slug}">
              <span class="h-date">${esc(h.date)}</span>
              <div class="h-body">
                <b>${esc(h.id)}</b>
                <small>${esc(h.desc)}</small>
              </div>
              <span class="pill ${h.cls}">${esc(h.badge)}</span>
            </a>`).join('')}
        </div>`
    })}

    ${TP.ui.accordion({
      id: 'acc-legal-actions',
      title: 'Quick Actions',
      sub: 'Register summons, request opinion or appoint counsel',
      icon: 'filePlus',
      open: true,
      body: `
        <div class="quick-actions" style="padding:0">
          <button type="button" class="btn primary" id="qa-register">${icon('filePlus', 15)} Register Petition</button>
          <button type="button" class="btn" id="qa-opinion">${icon('scale', 15)} Request Legal Opinion</button>
          <button type="button" class="btn" id="qa-appoint">${icon('users', 15)} Appoint Advocate / Investigator</button>
        </div>`
    })}
  </div>
</div>`;

    const after = (root) => {
      const tbodyEl = root.querySelector('#legal-tbody');
      const titleEl = root.querySelector('#acc-legal-cases .acc-title');
      const subEl = root.querySelector('#acc-legal-cases .acc-sub');
      const cntEl = root.querySelector('#legal-table-cnt');

      const renderRows = () => {
        const rows = DATA[activeKey] || [];
        const meta = META[activeKey] || { title: 'Legal Cases', sub: 'Active court matters and proceedings' };
        if (titleEl) titleEl.textContent = `${meta.title} (${rows.length})`;
        if (subEl) subEl.textContent = meta.sub;
        if (cntEl) cntEl.textContent = `${rows.length} items`;

        tbodyEl.innerHTML = rows.map((r, idx) => `
          <tr>
            <td class="id"><a href="#/p/${p.slug}/claim/${r.slug}">${esc(r.id)}</a></td>
            <td>${esc(r.caseNo)}</td>
            <td>${esc(r.court)}</td>
            <td>${esc(r.advocate)}</td>
            <td>${esc(r.investigator)}</td>
            <td class="mono">Scheduled: ${esc(r.nextDate)}</td>
            <td><span class="chip" style="--c:${r.tone}">${esc(r.status)}</span></td>
            <td style="text-align:right">
              ${r.action === 'Open'
                ? `<a class="btn sm" href="#/p/${p.slug}/claim/${r.slug}">Open</a>`
                : `<button type="button" class="btn sm" data-row-act="${r.action}" data-idx="${idx}">${esc(r.action)}</button>`}
            </td>
          </tr>`).join('');

        root.querySelectorAll('[data-ltab]').forEach(tb => {
          const on = tb.dataset.ltab === activeKey;
          tb.classList.toggle('on', on);
          tb.setAttribute('aria-selected', on ? 'true' : 'false');
        });

        tbodyEl.querySelectorAll('[data-row-act]').forEach(btn => {
          btn.addEventListener('click', () => {
            const row = rows[+btn.dataset.idx];
            if (btn.dataset.rowAct === 'Appoint') openAppointModal(row, renderRows);
            else if (btn.dataset.rowAct === 'Register') openRegisterModal(row, renderRows);
          });
        });
      };

      root.querySelectorAll('[data-ltab]').forEach(tb => {
        tb.addEventListener('click', () => {
          activeKey = tb.dataset.ltab;
          root.querySelectorAll('[data-kpi]').forEach(el => el.classList.toggle('active', el.dataset.kpi === activeKey));
          renderRows();
        });
      });

      root.querySelectorAll('[data-kpi]').forEach(kpiEl => {
        const activate = () => {
          activeKey = kpiEl.dataset.kpi;
          root.querySelectorAll('[data-kpi]').forEach(el => el.classList.toggle('active', el.dataset.kpi === activeKey));
          renderRows();
        };
        kpiEl.addEventListener('click', activate);
        kpiEl.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            activate();
          }
        });
      });

      root.querySelector('#qa-register').addEventListener('click', () => openRegisterModal(null, renderRows));
      root.querySelector('#qa-opinion').addEventListener('click', openOpinionModal);
      root.querySelector('#qa-appoint').addEventListener('click', () => openAppointModal(null, renderRows));

      renderRows();
    };

    return { html, after };
  };
})();
