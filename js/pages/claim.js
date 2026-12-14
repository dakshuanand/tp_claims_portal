/* ============================================================
   TP Claim 360 – 5-Step Lifecycle, Collapsible Claim Info,
   4-Tab Workspace, OD-style Checklists & Activity Drawer
   ============================================================ */
(function () {
  'use strict';
  const TP = window.TP;

  /* ------------------------------------------------------------
     5-Step Lifecycle Definition & Status Mapping (Section A)
     ------------------------------------------------------------ */
  const STEPS_5 = [
    {
      idx: 0,
      id: 'intake',
      title: 'Intake & Validation',
      icon: 'clipboard',
      statuses: ['intimated', 'nbnr', 'policy_validation', 'registered']
    },
    {
      idx: 1,
      id: 'investigation',
      title: 'Investigation',
      icon: 'search',
      statuses: ['under_investigation']
    },
    {
      idx: 2,
      id: 'assessment',
      title: 'Assessment',
      icon: 'scale',
      statuses: ['liability_assessment', 'quantum_assessment', 'pending_approval', 'offer_made']
    },
    {
      idx: 3,
      id: 'legal_route',
      title: 'Legal & Settlement route',
      icon: 'gavel',
      statuses: ['petition_received', 'ws_due', 'under_trial', 'lok_adalat', 'award_passed', 'award_compliance', 'appeal']
    },
    {
      idx: 4,
      id: 'settlement_closure',
      title: 'Settlement & Closure',
      icon: 'checkCircle',
      statuses: ['payment_initiated', 'payment_failed', 'paid', 'recovery_pending', 'repudiated', 'closed', 'reopened']
    }
  ];

  function stepIndexOf(status) {
    const found = STEPS_5.findIndex(s => s.statuses.includes(status));
    return found >= 0 ? found : 0;
  }

  /* Required document checklist mapped by loss type (#207) */
  function requiredDocsByLoss(loss) {
    const common = [
      { key: 'Policy', label: 'Policy & 64VB Verification Extract', categories: ['Policy', 'Vehicle RC / Fitness / Permit', 'Driving Licence Extract'] },
      { key: 'FIR', label: 'FIR / Police Station GD Extract', categories: ['Police Records', 'FIR Certified Copy', 'Spot Panchnama & Site Sketch'] },
      { key: 'DL_RC', label: 'Driver DL & Vehicle RC / Permit', categories: ['Driving Licence Extract', 'Vehicle RC / Fitness / Permit'] }
    ];
    if (loss === 'Death') {
      return [
        ...common,
        { key: 'PM', label: 'Post-Mortem & Inquest Report', categories: ['Post-Mortem / Inquest Report', 'Medical Records'] },
        { key: 'LegalHeir', label: 'Legal Heir / Dependency Certificate', categories: ['MACT Claim Petition (s.166)', 'Petition'] },
        { key: 'DAR', label: 'DAR Form VII / Chargesheet Pack', categories: ['DAR Form VII & Annexures', 'Charge Sheet / Final Police Report'] }
      ];
    }
    if (loss === 'TP Property Damage') {
      return [
        ...common,
        { key: 'Survey', label: 'Independent Surveyor TPPD Report & Photos', categories: ['Other Evidence / Record', 'Vehicle RC / Fitness / Permit'] },
        { key: 'Bills', label: 'Repair Estimate & Final Invoices', categories: ['Other Evidence / Record', 'Discharge Voucher / Release Memo'] }
      ];
    }
    return [
      ...common,
      { key: 'MLC', label: 'Hospital MLC & Discharge Summary', categories: ['Medical Records', 'MLC / Hospital Wound Certificate'] },
      { key: 'Disability', label: loss === 'Grievous Injury' ? 'Disability Board Certificate' : 'Treatment Bills & Receipts', categories: ['Disability Board Certificate', 'Medical Records'] },
      { key: 'DAR', label: 'DAR Form VII / Chargesheet', categories: ['DAR Form VII & Annexures', 'Charge Sheet / Final Police Report'] }
    ];
  }

  TP.pages.claim = function (p, slug, q) {
    const c = TP.byId[slug];
    if (!c) {
      return {
        html: `<div class="empty">Claim not found. <a class="btn sm" href="#/p/${p.slug}/queue">Back to Work Queue</a></div>`,
        railHtml: ''
      };
    }

    TP.initClaimProcessing(c);
    const { icon, esc } = TP;
    const s = TP.STATUS[c.status];
    const activeStepIdx = stepIndexOf(c.status);
    const isEarlyLocked = ['intimated', 'nbnr'].includes(c.status);
    const sla = TP.sla(c, p.slug);
    const can = TP.canAct(p, c);
    const isLitig = TP.isLegalStatus ? TP.isLegalStatus(c.status) : false;

    const val = TP.validationOf(c);
    const ovEx = TP.overviewExtrasOf(c);
    const acc = TP.accidentOf(c);
    const inv = TP.investigationOf(c);
    const lia = TP.liabilityOf(c);
    const docs = TP.docsOf(c);
    const resEx = TP.reserveExtrasOf(c);
    const comms = TP.commsOf(c);
    const legEx = TP.legalExtrasOf(c);
    const parEx = TP.partiesExtrasOf(c);

    // State preserved across interactions inside the Claim 360 page
    let viewingStepIdx = activeStepIdx;
    let infoExpanded = false;
    let tab = (q && ['step', 'documents', 'financial', 'communication'].includes(q.t)) ? q.t : 'step';
    let actPanelOpen = true;
    let actPanelTab = 'remarks';
    let docsPanelOpen = false;
    let selectedDocCat = 'All';
    let selectedDocId = ((c.allDocuments || [])[0] || {}).id || '';
    let docZoom = 100;

    const futureDateLabel = (rawDateStr) => {
      if (!rawDateStr || rawDateStr === '—') return '—';
      if (String(rawDateStr).startsWith('Scheduled')) return String(rawDateStr);
      const parsed = new Date(rawDateStr);
      if (!Number.isNaN(parsed.getTime()) && parsed > TP.today) {
        return 'Scheduled: ' + rawDateStr;
      }
      return String(rawDateStr);
    };

    const getActivityCount = () => {
      const notesLen = (c.internalNotes || []).length;
      const tlLen = TP.timelineOf(c).length + (c.auditLog || []).length;
      return notesLen + tlLen;
    };

    const ro = can ? '' : `disabled title="Read-only: Owned by ${esc(TP.statusOwner(c.status))}"`;

    /* ----------------------------------------------------------
       Checklist UI Builder (Section F)
       ---------------------------------------------------------- */
    const renderChecklistSection = (title, rows, rightMeta) => {
      const doneCount = rows.filter(r => r.done).length;
      return `
        <section class="cl-section">
          <div class="cl-head">
            <div class="cl-head-title">${esc(title)}</div>
            <div class="cl-head-meta">
              <span>${doneCount} of ${rows.length} done</span>
              ${rightMeta || ''}
            </div>
          </div>
          <div class="cl-list">
            ${rows.map(r => `
              <div class="cl-row">
                <div class="cl-left">
                  <span class="cl-ico ${r.icoCls || (r.done ? 'done' : 'pend')}" aria-hidden="true">
                    ${icon(r.done ? 'check' : (r.ico || 'clock'), 12)}
                  </span>
                  <div class="cl-main">
                    <div class="cl-title">${esc(r.title)}</div>
                    <div class="cl-detail">${r.rawDetail ? r.detail : esc(r.detail)}</div>
                  </div>
                </div>
                ${r.actionHtml ? `<div class="cl-act">${r.actionHtml}</div>` : ''}
              </div>
            `).join('')}
          </div>
        </section>
      `;
    };

    const renderNotStarted = (stepTitle, locked) => `
      <section class="c360-not-started">
        <div style="color:var(--muted)">${icon(locked ? 'lock' : 'clock', 26)}</div>
        <h4>${locked ? 'Locked until policy validation' : 'Not started'}</h4>
        <p>${locked
        ? `${esc(stepTitle)} is locked while the claim status is ${esc(s.label)}. Validate policy coverage and register the claim to unlock downstream workflow steps.`
        : `${esc(stepTitle)} has not been started for ${esc(c.id)}. Data will populate once the claim reaches this lifecycle stage.`}</p>
      </section>
    `;

    /* ----------------------------------------------------------
       Collapsible Claim Information Panel (Section C)
       ---------------------------------------------------------- */
    const renderClaimInfoPanel = () => {
      const pol = ovEx.policy;
      const cls = ovEx.classification;
      const evt = ovEx.event;
      const ai = ovEx.aiSupport;
      const heirsTxt = (c.legalHeirs && c.legalHeirs.length) ? c.legalHeirs.map(h => h.name + ' (' + h.rel + ')').join(', ') : 'Not captured';
      const injuryTxt = c.loss === 'TP Property Damage'
        ? (parEx.tppd.property || 'Not captured') + ' · ' + (parEx.tppd.claimedAmount || 'Not captured')
        : `${parEx.injury.nature} · Hospital: ${c.hospital || parEx.injury.hospital || 'Not captured'}${parEx.injury.disabilityClaimed ? ' · ' + parEx.injury.disabilityClaimed : ''}`;
      const nextActText = TP.nextActionOf ? TP.nextActionOf(c).text : (TP.STATUS[c.status] ? TP.STATUS[c.status].label : c.stage);

      const refRow = (ico, tone, label, val, opts) => {
        opts = opts || {};
        return `
          <div class="c360-ref-row">
            <span class="c360-ref-ico" style="--ic:${tone}">${icon(ico, 13)}</span>
            <span class="c360-ref-lbl">${esc(label)}</span>
            <span class="c360-ref-val${opts.bold ? ' is-key' : ''}${opts.mono ? ' mono' : ''}">${opts.raw ? val : esc(val || '—')}</span>
          </div>`;
      };

      const leftRows = [
        refRow('clock', '#f59e0b', 'Next action', nextActText, { bold: true }),
        refRow('hash', '#64748b', 'Policy number', c.policy || 'Not captured (NBNR)', { mono: true }),
        refRow('shield', '#0ea5e9', 'Cover type', c.status === 'nbnr' ? 'Pending verification' : pol.coverType),
        refRow('calendar', '#0ea5e9', 'Policy period', c.status === 'nbnr' ? 'Pending verification' : pol.period),
        refRow('checkCircle', '#10b981', 'Premium / 64VB', c.status === 'nbnr' ? 'Pending / No 64VB Confirmation' : pol.premiumStatus),
        refRow('scale', '#6366f1', 'TPPD limit', pol.tppdLimit),
        refRow('file', '#64748b', 'Endorsements', pol.endorsements),
        refRow('shieldCheck', '#2563eb', 'Legal liability / PA', `${pol.legalLiability} · ${pol.paCovers}`),
        refRow('tag', '#8b5cf6', 'Value band', TP.fmtReserve(c) === 'Not set' ? 'Pending registration' : cls.valueBand),
        refRow('flag', '#f59e0b', 'Event ref', evt.eventRef)
      ].join('');

      const rightRows = [
        refRow('car', '#0ea5e9', 'Insured vehicle', `${c.vehicle || 'Not captured'}${c.model ? ' · ' + c.model : ''}`, { mono: true }),
        refRow('wrench', '#64748b', 'Chassis / Engine', `${c.chassisNo || 'Not captured'} / ${c.engineNo || 'Not captured'}`, { mono: true }),
        refRow('calendar', '#0ea5e9', 'Accident date', TP.fmtDate(c.accDate)),
        refRow('clock', '#10b981', c.regDate ? 'Registration date' : 'Intimation date', TP.fmtDate(c.regDate || c.initDate || c.accDate)),
        refRow('pin', '#f97316', 'Place & state', `${c.city}, ${c.st}`),
        refRow('file', '#6366f1', 'Police station / FIR', `${esc(c.ps || 'Not captured')} · <span class="mono">${esc(c.firNo || 'Not captured')}</span>`, { raw: true }),
        refRow('checkCircle', '#10b981', 'DAR compliance', c.darReview ? c.darReview.reviewStatus : 'Pending'),
        refRow('user', '#64748b', 'Insured & driver', `${c.insured || 'Not captured'} · Driver: ${c.driver || 'Not captured'} (DL: ${c.driverDl || 'Not captured'})`),
        refRow('link', '#64748b', 'Driver relationship', c.driverRelationship || 'Not captured'),
        refRow('users', '#2563eb', 'Victim / Claimant', `${c.claimant}${c.age ? ` (${c.age}y, ${c.gender})` : ''} · ${c.occupation || 'Not captured'}${c.monthlyIncome ? ' · ₹' + TP.num(c.monthlyIncome) + '/m' : ''}`),
      ].join('');

      return `
        <div class="c360-info-panel" id="claim-info-panel" style="display:${infoExpanded ? 'block' : 'none'}">
          <div class="c360-ref-grid">
            <div class="c360-ref-col">${leftRows}</div>
            <div class="c360-ref-col">${rightRows}</div>
          </div>

          <div class="c360-ref-cards">
            <div class="c360-ref-card">
              <div class="c360-ref-card-head">
                <h5>Classification, Injury &amp; Legal Links</h5>
              </div>
              <div class="c360-ref-card-body">
                ${refRow('activity', '#ef4444', c.loss === 'Death' ? 'Legal heirs' : (c.loss === 'TP Property Damage' ? 'TPPD summary' : 'Hospital & injury'), c.loss === 'Death' ? heirsTxt : injuryTxt)}
                ${refRow('tag', '#6366f1', 'Claim category', `${cls.category} · EC Act 1923: ${cls.ecAct}`)}
                ${refRow('gavel', '#7c3aed', 'MACT Case / Court', `${c.caseNo || 'Not captured'} · ${c.court || 'Not applicable'}`)}
                ${refRow('link', '#0ea5e9', 'Linked OD claim', `${evt.odClaim.no} (${evt.odClaim.status})`)}
                ${refRow('users', '#2563eb', 'Handler / Nodal Officer', `${c.handler || 'Unassigned'} · ${c.designatedOfficer ? c.designatedOfficer.name : 'R. Narayanan'}`)}
                ${refRow('headset', '#f59e0b', 'Grievance Linkage (CRM)', comms.grievances && comms.grievances.length ? `${comms.grievances[0].id} · ${comms.grievances[0].status}` : 'No active CRM grievance')}
              </div>
            </div>

            <div class="c360-ref-card">
              <div class="c360-ref-card-head">
                <h5>Case Summary &amp; Missing Information</h5>
              </div>
              <div class="c360-ref-card-body">
                <p class="c360-ref-summary">${esc(ai.summary)}</p>
                <div class="c360-ref-missing">
                  <span class="c360-ref-missing-lbl">Missing info</span>
                  <div class="c360-ref-missing-chips">
                    ${ai.missing.map(m => `<span class="chip amber" style="font-size:11px">${esc(m)}</span>`).join('')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    };

    /* ----------------------------------------------------------
       Step Checklist Views (Steps 1 to 5) (Section F & G)
       ---------------------------------------------------------- */
    const renderStepPane = (stepIdx) => {
      if ((isEarlyLocked && stepIdx > 0) || stepIdx > activeStepIdx) {
        return renderNotStarted(STEPS_5[stepIdx].title, isEarlyLocked && stepIdx > 0);
      }

      // Step 1: Intake & Validation (#1-#3, #9-#10, #17-#27, #33-#34)
      if (stepIdx === 0) {
        const isIntOrNbnr = ['intimated', 'nbnr'].includes(c.status);
        const passCnt = val.filter(v => v.res === 'pass').length;
        const policyValidOk = !isIntOrNbnr && c.status !== 'policy_validation' && passCnt === val.length;
        const occInc = `${c.occupation || 'Not captured'} · Income: ${c.monthlyIncome ? '₹' + TP.num(c.monthlyIncome) + '/m' : 'Not captured'}`;
        const rows = [
          {
            title: 'FNOL Source, Loss Particulars & Categorisation',
            detail: `${c.type} (${c.loss}) · Value Band: ${TP.fmtReserve(c) === 'Not set' ? 'Pending registration' : ovEx.classification.valueBand} · Intimated: ${TP.fmtDate(c.initDate || c.accDate)} · Occ/Income: ${occInc}`,
            done: true,
            actionHtml: `<button type="button" class="btn sm" id="btn-edit-victim" ${ro}>${icon('edit', 12)} Edit Victim</button>`
          },
          {
            title: 'Policy Fetch, In-Force 64VB, TP Cover, PA & LL Endorsements',
            detail: isIntOrNbnr
              ? `${c.policy || 'Policy not captured'} — Checks Pending (${val.length} queued)`
              : `${c.policy || 'Not captured'} · ${ovEx.policy.premiumStatus} · ${ovEx.policy.tppdLimit}`,
            done: policyValidOk,
            ico: c.status === 'nbnr' ? 'alert' : 'clock',
            icoCls: c.status === 'nbnr' ? 'warn' : (policyValidOk ? 'done' : 'pend'),
            actionHtml: `<button type="button" class="btn sm" data-open-activity="checks">${icon('shield', 12)} View Checks</button>`
          },
          {
            title: 'Vehicle, DL, Ownership, Close Proximity, Authorisation, History & Duplicate',
            detail: `Vehicle ${c.vehicle || 'Not captured'} · Driver: ${c.driver || 'Not captured'} · DL: ${c.driverDl || 'Not captured'} · Rel: ${c.driverRelationship || 'Not captured'} · ${passCnt}/${val.length} checks passed`,
            done: !!(c.driver && c.driver !== '—' && c.driverDl) && policyValidOk,
            actionHtml: `<button type="button" class="btn sm" id="btn-edit-driver" ${ro}>${icon('edit', 12)} Edit Driver</button>`
          },
          {
            title: 'Police Station, FIR & Registration Intake',
            detail: `${c.city}, ${c.st} · PS: ${c.ps || 'Not captured'} · FIR: ${c.firNo || 'Not captured'} · ${c.regDate ? 'Registered: ' + TP.fmtDate(c.regDate) : 'Awaiting Registration'}`,
            done: !!(c.firNo && c.firNo !== 'FIR pending'),
            actionHtml: `<button type="button" class="btn sm" id="btn-edit-acc-fir" ${ro}>${icon('edit', 12)} Update FIR</button>`
          },
          {
            title: c.loss === 'TP Property Damage' ? 'TP Property Damage Details Recorded' : (c.loss === 'Death' ? 'Victim Fatal Record & Legal Heirs' : 'Victim Injury / MLC & Hospital Details'),
            detail: c.loss === 'TP Property Damage'
              ? `${parEx.tppd.property || 'Not captured'} · Claimed: ${parEx.tppd.claimedAmount || 'Not captured'}`
              : (c.loss === 'Death'
                ? `Fatal loss · Legal Heirs: ${(c.legalHeirs && c.legalHeirs.length) ? c.legalHeirs.map(h => h.name + ' (' + h.rel + ')').join(', ') : 'Not captured'}`
                : `${parEx.injury.nature} · Hospital: ${c.hospital || parEx.injury.hospital || 'Not captured'}`),
            done: c.loss === 'TP Property Damage' ? !!parEx.tppd.property : (c.loss === 'Death' ? !!(c.legalHeirs && c.legalHeirs.length) : !!(c.hospital || parEx.injury.hospital)),
            actionHtml: c.loss === 'TP Property Damage'
              ? `<button type="button" class="btn sm" id="btn-edit-tppd-parties" ${ro}>${icon('edit', 12)} Edit TPPD</button>`
              : `<button type="button" class="btn sm" id="btn-edit-injury" ${ro}>${icon('edit', 12)} Edit ${c.loss === 'Death' ? 'Heirs' : 'Injury'}</button>`
          }
        ];
        const valGridHtml = `
          <section class="cl-section">
            <div class="cl-head">
              <div class="cl-head-title">Validation Checks (${val.length})</div>
              <div class="cl-head-meta">${isIntOrNbnr ? 'Pending' : `${passCnt}/${val.length} passed`}</div>
            </div>
            <div class="grid g2" style="padding:10px 14px;gap:8px">
              ${val.map(v => {
          const lbl = v.res === 'pass' ? 'Pass' : v.res === 'warn' ? 'Warn' : v.res === 'fail' ? 'Fail' : 'Pending';
          const tone = v.res === 'pass' ? 'green' : v.res === 'warn' ? 'amber' : v.res === 'fail' ? 'red' : 'gray';
          const icCls = v.res === 'pass' ? 'done' : v.res === 'pending' ? 'pend' : 'warn';
          return `<div class="cl-row" style="padding:6px 10px;border:1px solid var(--border);border-radius:6px"><div class="cl-left"><span class="cl-ico ${icCls}">${icon(v.res === 'pass' ? 'check' : (v.res === 'pending' ? 'clock' : 'alert'), 11)}</span><div class="cl-main"><div class="cl-title" style="font-size:11.5px">${esc(v.name)}</div><div class="cl-detail">${esc(v.desc)}</div></div></div><span class="chip ${tone}" style="font-size:10px">${lbl}</span></div>`;
        }).join('')}
            </div>
          </section>
        `;
        return renderChecklistSection('1. Intake & Policy Validation', rows) + valGridHtml;
      }

      // Step 2: Investigation (#11, #36-#43, #60-#70, #74-#80, #110, #201-#203)
      if (stepIdx === 1) {
        const invApp = c.investigatorAppointment || {};
        const invConfirmed = !!invApp.confirmed;
        const fraudActive = !!(c.fraudReferral && c.fraudReferral.active);
        const rows = [
          {
            title: 'Investigator Assignment, Appointment & Cost',
            detail: `${inv.investigator.name} · Appointment: ${invConfirmed ? 'Confirmed' : 'Pending confirmation'} · Fee/Cost: ₹${TP.num(inv.cost.total)}`,
            done: invConfirmed,
            actionHtml: !invConfirmed
              ? `<button type="button" class="btn sm primary" id="btn-confirm-investigator-app" ${ro}>${icon('check', 12)} Confirm Appointment</button>`
              : `<span class="chip green" style="font-size:10.5px">Confirmed</span>`
          },
          {
            title: 'Accident Spot, Victim, Driver, Other Vehicles & Witnesses',
            detail: `${c.city} (${acc.secs}) · Other Veh: ${acc.otherVeh} · Hospital: ${c.hospital || 'Not captured'}`,
            done: activeStepIdx > 1 || !!c.invReportReceived
          },
          {
            title: 'FIR, IAR, DAR, Charge Sheet, Panchnama, Forms III/IV, MVI & Mismatch Check',
            detail: `FIR: ${c.firNo || 'Not captured'} · DAR: ${c.darReview ? c.darReview.reviewStatus : 'Pending'} · Mismatch: ${acc.hasDiff ? 'Discrepancy flagged' : 'Reconciled'}`,
            done: activeStepIdx > 1 || (!acc.hasDiff && c.darReview && c.darReview.reviewStatus !== 'Pending')
          },
          {
            title: 'Field Report Review & Evidence Repository',
            detail: `${inv.report.summary} · ${(c.evidenceList || []).length} evidence items indexed`,
            done: activeStepIdx > 1 || !!c.invReportReceived,
            actionHtml: `<button type="button" class="btn sm" id="btn-log-inv-finding" ${ro}>${icon('edit', 12)} Record Report</button>`
          },
          {
            title: 'Fraud Flags & Investigation Unit Referral',
            detail: fraudActive
              ? `Active Referral (${c.fraudReferral.category}) · Ref: ${c.fraudReferral.invRef}`
              : `${inv.fraudRules.filter(f => f.triggered).length} indicator(s) screened · No active fraud referral`,
            done: !fraudActive || activeStepIdx > 1,
            ico: fraudActive ? 'alert' : 'check',
            icoCls: fraudActive ? 'warn' : 'done',
            actionHtml: `<button type="button" class="btn sm" id="btn-open-fraud-referral" ${ro}>${icon('shield', 12)} ${fraudActive ? 'Update Fraud Ref' : 'Refer Fraud'}</button>`
          }
        ];
        return renderChecklistSection('2. Field Investigation & Verification', rows);
      }

      // Step 3: Assessment (#56, #81, #86, #89, #90, #92, #97, #99, #103, #148, #150, #187-#189)
      if (stepIdx === 2) {
        const hasLiabilityDone = ['quantum_assessment', 'pending_approval', 'offer_made'].includes(c.status) || activeStepIdx > 2;
        const hasQuantumDone = ['pending_approval', 'offer_made'].includes(c.status) || activeStepIdx > 2;
        const hasApprovalDone = c.status === 'offer_made' || activeStepIdx > 2;
        const qDetail = c.loss === 'Death'
          ? `Death Multiplier Quantum: ₹${(lia.death.total / 100000).toFixed(2)}L (Mult ${lia.death.mult})`
          : c.loss === 'TP Property Damage'
            ? `TPPD Survey Assessed: ₹${TP.num(lia.tppd.assessed)} (Limit ₹7.5L) · ${lia.interInsurer.insurer}`
            : `Injury Quantum: ₹${(lia.injury.total / 100000).toFixed(2)}L`;
        const rows = [
          {
            title: 'Negligence Split & Liability Decision',
            detail: `Decision: ${lia.decision} · Apportionment: ${lia.split}`,
            done: hasLiabilityDone,
            actionHtml: `
              <button type="button" class="btn sm" id="btn-set-liab-admit" ${ro}>Admit</button>
              <button type="button" class="btn sm" id="btn-set-liab-contest" ${ro}>Contest</button>
              <button type="button" class="btn sm" id="btn-set-liab-pandr" ${ro}>Pay &amp; Recover</button>
            `
          },
          {
            title: 'Quantum Computation, TPPD Survey & Reserve Adequacy',
            detail: `${qDetail} · Rec Offer: ₹${(lia.recommendation.rec / 100000).toFixed(2)}L · Reserve: ${TP.fmtReserve(c)}`,
            done: hasQuantumDone,
            actionHtml: `<button type="button" class="btn sm" id="btn-open-reserve-revision" ${ro}>${icon('sliders', 12)} Revise Reserve</button>`
          },
          {
            title: 'DoA Approval Chain & Denial Screening',
            detail: c.denialDetails && c.denialDetails.reason
              ? `Denial raised (${c.denialDetails.reason}, ${c.denialDetails.clause}) — ${c.status === 'pending_approval' ? 'Pending Approval' : 'Reviewed'}`
              : (hasApprovalDone ? `Approved via DoA chain (${legEx.approvalChain[0].level})` : 'Awaiting Claims Approver DoA sign-off'),
            done: hasApprovalDone,
            actionHtml: can && !['pending_approval', 'repudiated', 'closed'].includes(c.status)
              ? `<button type="button" class="btn sm" data-act="raise-denial" style="color:#ef4444">${icon('alert', 12)} Raise denial</button>`
              : ''
          },
          {
            title: 'Statutory Offer Preparation',
            detail: c.status === 'offer_made' || activeStepIdx > 2
              ? `Offer dispatched: ₹${c.preLitigationOffer.offerAmount} L · Response: ${c.preLitigationOffer.claimantResponse}`
              : 'Pending completion of approval before offer dispatch',
            done: c.status === 'offer_made' || activeStepIdx > 2
          }
        ];
        return renderChecklistSection('3. Liability & Quantum Assessment', rows);
      }

      // Step 4: Legal & Settlement route (#44, #72, #104, #110, #129-#139, #145, #165, #230)
      if (stepIdx === 3) {
        const routeName = (c.fastDarConversion && c.fastDarConversion.currentRoute) || c.settlementRoute || 'Pre-litigation Offer';
        const rows = [
          {
            title: 'B & C. FastDAR Settlement & Route Classification',
            detail: `Route: ${routeName} · ${c.fastDarSettlement ? c.fastDarSettlement.eligibilityStatus : 'Route evaluated'}`,
            done: true,
            actionHtml: `<button type="button" class="btn sm" id="btn-convert-route-modal" ${ro}>${icon('refresh', 12)} Change Route</button>`
          },
          {
            title: 'MACT Petition, Counsel, e-DAR & Statutory Deadlines',
            detail: `Case No: ${c.caseNo || 'Not captured'} · Court: ${c.court || 'Not captured'} · Advocate: ${c.advocate || 'Not captured'} · e-DAR: ${(c.edarSubmissionHistory || []).length} submission(s)`,
            done: !['petition_received', 'ws_due'].includes(c.status),
            actionHtml: c.nextHearing ? `<span class="chip sky" style="font-size:10.5px">Scheduled: ${TP.fmtDate(c.nextHearing)}</span>` : ''
          }
        ];

        if (c.loss === 'TP Property Damage') {
          rows.push({
            title: 'TPPD Direct Property Settlement & Compromise',
            detail: `Approved Amount: ₹${Number(c.tppdDirectSettlement.approvedAmt).toLocaleString('en-IN')} · Voucher: ${c.tppdDirectSettlement.docStatus}`,
            done: c.tppdDirectSettlement.docStatus === 'Verified & Executed',
            actionHtml: `<button type="button" class="btn sm" id="btn-edit-tppd-direct" ${ro}>${icon('edit', 12)} Edit TPPD</button>`
          });
        } else if (routeName.includes('FastDAR')) {
          rows.push({
            title: 'Pre-Litigation & FastDAR Offer Submission',
            detail: `Offer ₹${c.preLitigationOffer.offerAmount}L (${c.preLitigationOffer.submissionRef}) · Response: ${c.preLitigationOffer.claimantResponse}`,
            done: c.preLitigationOffer.claimantResponse === 'Accepted',
            actionHtml: `<button type="button" class="btn sm" id="btn-record-claimant-resp" ${ro}>${icon('check', 12)} Toggle Response</button>`
          });
        } else {
          rows.push({
            title: 'Interim Compensation, Consent Award & Lok Adalat Compromise',
            detail: `Interim Order ${c.interimCompensation.orderRef}: ₹${Number(c.interimCompensation.amount).toLocaleString('en-IN')} (${c.interimCompensation.paymentStatus}) · Consent Award: ₹${legEx.consentAward.amount}L`,
            done: c.interimCompensation.paymentStatus === 'Paid',
            actionHtml: `<button type="button" class="btn sm" id="btn-mark-interim-paid" ${ro}>${icon('check', 12)} Mark Deposit Paid</button>`
          });
        }

        if (['award_passed', 'award_compliance', 'appeal'].includes(c.status) || activeStepIdx > 3) {
          rows.push({
            title: 'Final Award Compliance & Appeal Management',
            detail: c.status === 'appeal'
              ? `${c.appealManagement.appealRef} · Original ₹${c.appealManagement.originalAward}L -> Revised ₹${c.appealManagement.revisedAward}L`
              : `Award Amount ₹${legEx.finalAward.amount}L (${legEx.finalAward.payAndRecover}) · ${futureDateLabel(legEx.finalAward.complianceDate)}`,
            done: c.status !== 'appeal' && c.status !== 'award_passed',
            actionHtml: `<button type="button" class="btn sm" id="btn-update-appeal-details" ${ro}>${icon('edit', 12)} Update Award / Appeal</button>`
          });
        }

        return renderChecklistSection('4. Legal Proceedings & Settlement Route', rows);
      }

      // Step 5: Settlement & Closure (#168, #171, #177, #180, #193-#200)
      const chk = TP.closureChecklistStatus(c);
      const isClosed = c.status === 'closed';
      const isPaid = ['paid', 'closed', 'recovery_pending'].includes(c.status);
      const rows = [
        {
          title: 'Two-Team Settlement & Disbursement Authorization',
          detail: `Claims: ${resEx.approvals.claimsLane.status} (${resEx.approvals.claimsLane.approver}) · Legal: ${resEx.approvals.legalLane.status}`,
          done: resEx.approvals.claimsLane.status === 'Approved' && resEx.approvals.legalLane.status === 'Approved'
        },
        {
          title: 'Payee Beneficiaries, KYC & Payment Execution',
          detail: `${(c.beneficiaries || []).length} payee(s) configured · KYC: ${resEx.payee.kycStatus} · Payment: ${resEx.paymentStatus.status}`,
          done: isPaid && resEx.payee.kycStatus === 'Verified',
          ico: c.status === 'payment_failed' ? 'alert' : undefined,
          icoCls: c.status === 'payment_failed' ? 'warn' : undefined,
          actionHtml: `<button type="button" class="btn sm" data-jump-tab="financial">${icon('banknote', 12)} Payees &amp; Reserve</button>`
        },
        {
          title: 'Discharge Voucher & Court Satisfaction Memo',
          detail: `${(c.dischargeRecords || []).length} record(s) on file · Latest: ${resEx.discharge.ref} (${resEx.discharge.date})`,
          done: isPaid || !!c.awardSatisfactionFiled,
          actionHtml: `<button type="button" class="btn sm" id="btn-upload-discharge-doc" ${ro}>${icon('upload', 12)} Upload Voucher</button>`
        },
        {
          title: 'Closure Gate, Reasoned Closure & Reopening',
          detail: isClosed
            ? `Claim Closed (${c.closureData ? c.closureData.reason : 'Settlement Complete'}) · Reserve released to ₹0.00 L`
            : (chk.canClose ? 'All 5 closure gates clear — ready to close with reason' : 'Blocked: ' + chk.blockers.join('; ')),
          done: isClosed || chk.canClose,
          actionHtml: isClosed
            ? (can ? `<button type="button" class="btn sm" data-act="reopen-claim-modal">${icon('undo', 12)} Reopen Claim</button>` : '')
            : (can ? `<button type="button" class="btn sm ${chk.canClose ? 'primary' : ''}" data-act="close-claim-modal" ${chk.canClose ? '' : 'disabled'}>${icon('checkCircle', 12)} Close Claim</button>` : '')
        }
      ];
      return renderChecklistSection('5. Settlement Disbursement & Closure', rows);
    };

    /* ----------------------------------------------------------
       4 Tab Panes (Section D)
       ---------------------------------------------------------- */
    const nextCard = () => {
      const nxt = typeof TP.nextActionOf === 'function' ? TP.nextActionOf(c) : { text: 'Review claim file', due: '—' };
      const pendDocs = (c.allDocuments || []).filter(d => d.status !== 'Verified').length;
      return `
        <section class="card" style="padding:12px;margin-top:10px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div>
              <b style="font-size:12.5px">Next actions</b>
              <div style="font-size:12px;color:var(--muted);margin-top:2px">${esc(nxt.text)}${nxt.due && nxt.due !== '—' ? ' · Due: ' + esc(nxt.due) : ''} · ${pendDocs} unverified document(s)</div>
            </div>
            <div style="display:flex;gap:6px">
              <button type="button" class="btn sm" data-jump-tab="documents">${icon('file', 12)} Documents</button>
              <button type="button" class="btn sm" data-open-activity="checks">${icon('shield', 12)} Checks &amp; Activity</button>
            </div>
          </div>
        </section>
      `;
    };

    const panes = {
      step: () => renderStepPane(viewingStepIdx) + nextCard(),

      documents: () => {
        const allDocs = c.allDocuments || [];
        const docEx = TP.docsExtrasOf(c);
        const isIntOrNbnrDocs = ['intimated', 'nbnr'].includes(c.status);
        const reqItems = requiredDocsByLoss(c.loss);
        const unreadableCount = allDocs.filter(d => d.status === 'Unreadable' || d.status === 'Unreadable / Defective').length;
        const reqRows = reqItems.map(req => {
          const matched = allDocs.find(d => req.categories.includes(d.category) || d.name.toLowerCase().includes(req.key.toLowerCase()));
          const verified = matched && matched.status === 'Verified';
          return {
            title: req.label,
            detail: matched ? `${matched.name} · ${matched.status} · ${matched.uploadDate}` : 'Required document pending upload',
            done: !!verified,
            ico: matched && matched.status.includes('Unreadable') ? 'alert' : undefined,
            icoCls: matched && matched.status.includes('Unreadable') ? 'warn' : (verified ? 'done' : 'pend'),
            actionHtml: matched && matched.status !== 'Pending'
              ? `<button type="button" class="btn sm" data-action="view-annotate" data-doc-id="${matched.id}">${icon('eye', 12)} View</button>`
              : `<button type="button" class="btn sm" data-req-cat="${esc(req.categories[0])}" ${ro}>${icon('upload', 12)} Upload</button>`
          };
        });

        return `
          ${renderChecklistSection(`Mandatory Checklist for ${c.loss}`, reqRows, unreadableCount > 0 ? `<span class="chip red">${unreadableCount} Unreadable</span>` : `<span class="chip green">Checklist Active</span>`)}
          <section class="cl-section">
            <div class="cl-head">
              <div class="cl-head-title">${icon('file', 14)} Central Document Repository (${allDocs.length})</div>
              <div class="cl-head-meta">
                <button type="button" class="btn sm primary" id="btn-open-upload-doc" ${ro}>${icon('upload', 13)} Upload Document</button>
              </div>
            </div>
            <div style="overflow-x:auto">
              <table>
                <thead><tr><th>Document</th><th>Category</th><th>Uploaded</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  ${allDocs.map(d => `
                    <tr>
                      <td><b>${esc(d.name)}</b><div style="font-size:11px;color:var(--muted)">${esc(d.remarks || '')} · ${d.status === 'Verified' && d.verifiedBy && d.verifiedBy !== 'Not verified' ? ('Verified by ' + esc(d.verifiedBy)) : 'Not verified'}</div></td>
                      <td><span class="chip" style="--c:#2563eb">${esc(d.category)}</span></td>
                      <td><div style="font-size:11.5px">${esc(d.uploadedBy)}</div><div class="mono" style="font-size:10.5px;color:var(--muted)">${esc(d.uploadDate)} · ${esc(d.size)}</div></td>
                      <td>${TP.chip(d.status, d.status === 'Verified' ? '#10b981' : d.status === 'Received' ? '#2563eb' : (d.status === 'Pending' ? '#f59e0b' : '#ef4444'))}</td>
                      <td>
                        <div style="display:flex;gap:4px">
                          <button type="button" class="btn sm" data-action="view-annotate" data-doc-id="${d.id}">${icon('eye', 12)} View &amp; Annotate</button>
                          ${d.status !== 'Verified' ? `<button type="button" class="btn sm" data-action="verify-doc" data-doc-id="${d.id}" ${ro}>${icon('check', 12)} Verify</button>` : ''}
                          ${d.status !== 'Unreadable / Defective' ? `<button type="button" class="btn sm" data-action="mark-unreadable" data-doc-id="${d.id}" ${ro} style="color:#ef4444">${icon('alert', 12)} Unreadable</button>` : ''}
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </section>
          <section class="cl-section">
            <div class="cl-head">
              <div class="cl-head-title">Extracted Document Fields</div>
              <div class="cl-head-meta">${isIntOrNbnrDocs ? 'Pending extraction' : docEx.extracted.length + ' fields'}</div>
            </div>
            <div style="overflow-x:auto">
              <table>
                <thead><tr><th>Source Document</th><th>Field</th><th>Extracted Value</th><th>Confidence</th><th>Status</th></tr></thead>
                <tbody>
                  ${isIntOrNbnrDocs ? `<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:12px">No documents extracted yet (status: ${esc(s.label)}).</td></tr>` : docEx.extracted.map(ex => `
                    <tr>
                      <td>${esc(ex.doc)}</td>
                      <td><b>${esc(ex.field)}</b></td>
                      <td>${esc(ex.value)}</td>
                      <td class="mono">${esc(ex.confidence)}</td>
                      <td><span class="chip ${ex.status === 'Accepted' ? 'green' : 'amber'}">${esc(ex.status)}</span></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </section>
          ${nextCard()}
        `;
      },

      financial: () => {
        const isPreReg = ['intimated', 'nbnr', 'policy_validation'].includes(c.status);
        const expInv = Number(c.investigationExpenseReserve || 0).toFixed(2);
        const expAdv = Number(c.legalExpenseReserve || 0).toFixed(2);
        const totalExp = Number(c.totalExpenseReserve || 0).toFixed(2);
        const revHist = c.reserveHistory || [];
        return `
          <div class="grid g2" style="margin-bottom:10px">
            <section class="card" style="padding:12px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                <b style="font-size:13px">Indemnity Reserve &amp; Approvals</b>
                <button type="button" class="btn sm primary" id="btn-open-reserve-revision" ${isPreReg ? 'disabled title="Reserve can be set on registration"' : ''}>${icon('plus', 12)} Revise Reserve</button>
              </div>
              <div class="c360-kv"><span>Current Indemnity Reserve</span><span class="mono"><b>${TP.fmtReserve(c)}</b></span></div>
              <div class="c360-kv"><span>Claims Team Approval</span><span>${esc(isPreReg ? 'Not applicable yet' : `${resEx.approvals.claimsLane.status} (${resEx.approvals.claimsLane.approver})`)}</span></div>
              <div class="c360-kv"><span>Legal Team Approval</span><span>${esc(isPreReg ? 'Not applicable yet' : `${resEx.approvals.legalLane.status} (${resEx.approvals.legalLane.approver})`)}</span></div>
              <div class="c360-kv"><span>Expense Reserve</span><span class="mono">${isPreReg ? 'Not set' : `₹ ${totalExp} L (Inv ₹${expInv}L + Legal ₹${expAdv}L)`}</span></div>
            </section>

            <section class="card" style="padding:12px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                <b style="font-size:13px">Statutory Interest &amp; Payee Status</b>
                <button type="button" class="btn sm" id="btn-recalc-interest" ${isPreReg ? 'disabled' : ''}>${icon('refresh', 12)} Recalculate</button>
              </div>
              <div class="c360-kv"><span>Section 171 Interest (${esc(resEx.interest.rate)})</span><span class="mono">${isPreReg ? 'Not applicable' : `₹ ${(c.accruedInterest != null ? c.accruedInterest : resEx.interest.accruedInterest).toFixed(2)} L`}</span></div>
              <div class="c360-kv"><span>Payee Route &amp; KYC</span><span>${isPreReg ? 'Not started' : `${esc(resEx.payee.type)} · KYC: <b>${esc(resEx.payee.kycStatus)}</b>`}</span></div>
              <div class="c360-kv"><span>Payment Execution Status</span><span>${isPreReg ? 'Not started' : esc(resEx.paymentStatus.status)}</span></div>
              <div class="c360-kv"><span>Latest Discharge Record</span><span class="mono">${(c.dischargeRecords && c.dischargeRecords.length) ? esc(c.dischargeRecords[0].docType + ' (' + c.dischargeRecords[0].signedDate + ')') : 'None on record'}</span></div>
            </section>
          </div>

          <section class="cl-section">
            <div class="cl-head">
              <div class="cl-head-title">Reserve Revision History</div>
              <div class="cl-head-meta">${revHist.length} entry(s)</div>
            </div>
            <div class="table-wrap"><table>
              <thead><tr><th>Date</th><th>Milestone</th><th>Revised Reserve</th><th>Reason</th><th>Updated By</th></tr></thead>
              <tbody>
                ${revHist.length ? revHist.map(r => `
                  <tr>
                    <td class="mono">${esc(r.date)}</td>
                    <td><b>${esc(r.milestone)}</b></td>
                    <td class="mono">₹ ${Number(r.revisedAmount).toFixed(2)} L</td>
                    <td>${esc(r.reason)}</td>
                    <td>${esc(r.actor || r.updatedBy || p.name)}</td>
                  </tr>
                `).join('') : `<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:14px">Reserve not set yet — initial reserve is created on claim registration.</td></tr>`}
              </tbody>
            </table></div>
          </section>

          <div class="grid g2">
            <section class="cl-section">
              <div class="cl-head">
                <div class="cl-head-title">Payee Beneficiaries (${(c.beneficiaries || []).length})</div>
                <button type="button" class="btn sm" id="btn-add-beneficiary" ${ro}>${icon('plus', 12)} Add Payee</button>
              </div>
              <div class="table-wrap"><table>
                <thead><tr><th>Payee</th><th>Type / Share</th><th>Bank / IFSC</th><th>Status</th></tr></thead>
                <tbody>
                  ${(c.beneficiaries || []).map(b => `
                    <tr>
                      <td><b>${esc(b.name)}</b><div style="font-size:11px;color:var(--muted)">${esc(b.relation)}</div></td>
                      <td>${esc(b.payeeType)} (${b.sharePct}%)</td>
                      <td class="mono" style="font-size:11px">${esc(b.bankName)}<br>${esc(b.accNo)} · ${esc(b.ifsc)}</td>
                      <td><span class="chip green">${esc(b.status)}</span></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table></div>
            </section>

            <section class="cl-section">
              <div class="cl-head">
                <div class="cl-head-title">Discharge &amp; Satisfaction Records (${(c.dischargeRecords || []).length})</div>
                <button type="button" class="btn sm" id="btn-upload-discharge-doc" ${ro}>${icon('upload', 12)} Upload Voucher</button>
              </div>
              <div class="table-wrap"><table>
                <thead><tr><th>Document</th><th>Date</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>
                  ${(c.dischargeRecords || []).map(d => `
                    <tr>
                      <td><b>${esc(d.docType)}</b><div class="mono" style="font-size:10.5px;color:var(--muted)">${esc(d.docName)}</div></td>
                      <td class="mono">${esc(d.signedDate)}</td>
                      <td class="mono">${esc(d.amount)}</td>
                      <td><span class="chip green">${esc(d.verificationStatus)}</span></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table></div>
            </section>
          </div>
          ${nextCard()}
        `;
      },

      communication: () => `
        <div class="grid g2">
          <section class="card" style="padding:12px">
            <b style="font-size:13px;display:block;margin-bottom:8px">Send Letter / Statutory Reminder</b>
            <div class="form">
              <div class="field">
                <label for="comm-type">Template</label>
                <select id="comm-type" class="select">
                  <option value="Requirement Letter">Requirement Letter (Missing Documents)</option>
                  <option value="Non-Receipt Reminder 1">Reminder Notice – Cycle 1 (15d)</option>
                  <option value="Non-Receipt Final Notice">Final Closure Warning Notice (45d)</option>
                  <option value="Offer Letter">Pre-Litigation Settlement Offer</option>
                  <option value="Payment Advice">Payment Advice (NEFT / Court Deposit)</option>
                </select>
              </div>
              <div class="field">
                <label for="comm-channel">Channel</label>
                <select id="comm-channel" class="select">
                  <option value="Registered Post AD & Email">Registered Post AD &amp; Email</option>
                  <option value="Email & SMS">Email &amp; SMS</option>
                  <option value="Speed Post">Speed Post</option>
                  <option value="WhatsApp">WhatsApp</option>
                </select>
              </div>
              <div class="field full">
                <label for="comm-preview-box">Letter Draft</label>
                <textarea id="comm-preview-box" rows="5" style="font-family:var(--font-mono, monospace);font-size:11.5px">SMART CLAIMS INSURANCE CO. LTD.
To: ${c.claimant}
Sub: TP Claim ${c.id} – Notice of Statutory Requirement

Dear Sir/Madam,
With reference to accident dated ${TP.fmtDate(c.accDate)}, please furnish verified copies of pending documents / bank KYC particulars at the earliest.

Yours faithfully,
Motor TP Claims Department</textarea>
              </div>
              <div class="field full" style="display:flex;justify-content:flex-end">
                <button type="button" class="btn primary sm" id="btn-send-claimant-comm">${icon('send', 13)} Send Communication</button>
              </div>
            </div>
          </section>

          <section class="cl-section">
            <div class="cl-head">
              <div class="cl-head-title">Dispatched Letters &amp; Inbound Log</div>
              <div class="cl-head-meta">${(c.claimantCommunications || []).length + comms.log.length} entries</div>
            </div>
            <div class="table-wrap" style="max-height:330px;overflow-y:auto">
              <table>
                <thead><tr><th>Type / Event</th><th>Date</th><th>Channel</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  ${(c.claimantCommunications || []).map(cc => `
                    <tr>
                      <td><b>${esc(cc.type)}</b></td>
                      <td class="mono">${esc(cc.sentDate)}</td>
                      <td style="font-size:11px">${esc(cc.channel)}</td>
                      <td>${TP.chip(cc.status, cc.status === 'Delivered' ? '#10b981' : '#2563eb')}</td>
                      <td><button type="button" class="btn sm" data-action="view-comm" data-comm-id="${cc.id}">${icon('eye', 12)} View</button></td>
                    </tr>
                  `).join('')}
                  ${comms.log.map(l => `
                    <tr>
                      <td><b>${esc(l.dir)}: ${esc(l.party)}</b><div style="font-size:11px;color:var(--muted)">${esc(l.summary)}</div></td>
                      <td class="mono">${esc(l.date)}</td>
                      <td style="font-size:11px">${esc(l.channel)}</td>
                      <td><span class="chip" style="--c:#64748b">Logged</span></td>
                      <td></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </section>
        </div>
        ${nextCard()}
      `
    };

    /* ----------------------------------------------------------
       Main Header & Workspace Builder (Sections B & D)
       ---------------------------------------------------------- */
    const isIntOrNbnrHdr = ['intimated', 'nbnr'].includes(c.status);
    const policyStatusLabel = c.status === 'nbnr' ? 'NBNR Parked' : (isIntOrNbnrHdr || val.some(v => v.res === 'pending') ? 'Validation Pending' : (val.every(v => v.res === 'pass') ? 'Policy Active' : 'Review Required'));
    const policyStatusTone = c.status === 'nbnr' ? 'red' : (isIntOrNbnrHdr || val.some(v => v.res === 'pending') ? 'amber' : (val.every(v => v.res === 'pass') ? 'green' : 'amber'));

    const renderPrimaryActions = () => {
      const chkH = TP.closureChecklistStatus(c);
      const ownerName = TP.statusOwner(c.status);
      const isIntOrNbnr = ['intimated', 'nbnr'].includes(c.status);
      const isClosedSt = c.status === 'closed';
      const canDenial = can && !['pending_approval', 'repudiated', 'closed'].includes(c.status);
      const canCloseH = can && !isClosedSt && chkH.canClose;

      const statusBtnsHtml = can ? s.next.map((n, i) => {
        if (n === 'liability_assessment' || n === 'quantum_assessment') {
          const invConfirmed = c.investigatorAppointment && c.investigatorAppointment.confirmed;
          if (!invConfirmed) {
            return `<button type="button" class="btn sm" disabled title="Blocked: Investigator appointment must be confirmed first" style="opacity:0.65;cursor:not-allowed">${icon('lock', 12)} ${TP.STATUS[n].label} <span style="font-size:10px;margin-left:4px">(Investigator unconfirmed)</span></button>`;
          }
        }
        if (n === 'repudiated') {
          return `<button type="button" class="btn sm" data-act="raise-denial" style="color:#ef4444;border-color:#ef4444">${icon('alert', 12)} Raise denial</button>`;
        }
        if (n === 'closed') {
          if (!chkH.canClose) {
            return `<button type="button" class="btn sm" disabled title="Closure blocked: ${esc(chkH.blockers.join('; '))}" style="opacity:0.65;cursor:not-allowed">${icon('lock', 12)} Close Claim <span style="font-size:10px;margin-left:4px">(${esc(chkH.blockers[0])})</span></button>`;
          }
          return `<button type="button" class="btn sm" data-act="close-claim-modal" style="color:#10b981;border-color:#10b981">${icon('checkCircle', 12)} Close Claim</button>`;
        }
        if (n === 'reopened') {
          return `<button type="button" class="btn sm" data-act="reopen-claim-modal" style="color:#8b5cf6;border-color:#8b5cf6">${icon('undo', 12)} Reopen Claim</button>`;
        }
        return `<button type="button" class="btn sm ${i === 0 ? 'primary' : ''}" data-next="${n}">${i === 0 ? icon('arrowRight', 13) : ''} ${TP.STATUS[n].label}</button>`;
      }).join('') : (s.next && s.next.length
        ? s.next.map(n => `<button type="button" class="btn sm" disabled title="Owned by ${esc(ownerName)}" style="opacity:0.65;cursor:not-allowed">${icon('lock', 12)} ${n === 'repudiated' ? 'Raise denial' : TP.STATUS[n].label} &middot; Owned by ${esc(ownerName)}</button>`).join('')
        : `<button type="button" class="btn sm" disabled title="Owned by ${esc(ownerName)}" style="opacity:0.65;cursor:not-allowed">${icon('lock', 12)} Owned by ${esc(ownerName)}</button>`);

      const isMgrView = p.slug === 'claims_manager';
      const approverBtnsHtml = c.status === 'pending_approval' && p.slug === 'claims_approver' ? `
        <button type="button" class="btn sm" data-act="approve-denial" style="color:#ef4444;border-color:#ef4444">${icon('check', 12)} Approve Repudiation</button>
        <button type="button" class="btn sm primary" data-act="approve-offer">${icon('check', 12)} Approve Settlement Offer</button>
      ` : '';
      const mgrQuickBtnsHtml = isMgrView ? `
        <button type="button" class="btn sm" data-action="more-tag-event" ${!isClosedSt ? '' : 'disabled'}>${icon('flag', 12)} Tag Event</button>
        <button type="button" class="btn sm" data-action="more-reassign" ${!isClosedSt ? '' : 'disabled'}>${icon('users', 12)} Reassign</button>
        ${c.onHold ? `<button type="button" class="btn sm" data-action="more-release-hold" style="color:#059669;border-color:#059669">${icon('check', 12)} Release Hold</button>` : ''}
      ` : '';

      const moreItem = (act, ic, label, enabled, disReason, colorStyle) => `
        <button type="button" class="claim-more-item ${enabled ? '' : 'disabled'}" data-action="${act}" ${enabled ? '' : 'disabled'} role="menuitem">
          <span class="cmi-icon" ${colorStyle ? `style="color:${colorStyle}"` : ''}>${icon(ic, 14)}</span>
          <div class="cmi-content">
            <div class="cmi-name" ${colorStyle && enabled ? `style="color:${colorStyle}"` : ''}>${esc(label)}</div>
            ${!enabled && disReason ? `<div class="cmi-reason">${esc(disReason)}</div>` : ''}
          </div>
        </button>`;

      const isRestrictedRole = p.slug !== 'claims_handler' && p.slug !== 'claims_manager';
      const hideMoreMenu = isRestrictedRole && !can && p.slug !== 'qc' && p.slug !== 'mis' && p.slug !== 'admin';
      const allowRoleMore = (key) => {
        if (!isRestrictedRole) return true;
        if (p.slug === 'call_centre') return key === 'more-task' || key === 'more-letter';
        if (p.slug === 'legal_officer' || p.slug === 'advocate') return key === 'more-task' || key === 'more-dismissal' || key === 'more-letter';
        return false;
      };

      return `
        ${statusBtnsHtml}
        ${approverBtnsHtml}
        ${mgrQuickBtnsHtml}
        ${hideMoreMenu ? '' : `<div class="claim-more-wrap" id="more-actions-wrap">
          <button type="button" class="btn sm" id="btn-more-actions" aria-haspopup="menu" aria-expanded="false" style="display:inline-flex;align-items:center;gap:4px">
            More actions ${icon('chevronDown', 12)}
          </button>
          <div class="claim-more-menu" id="more-actions-menu" role="menu">
            ${moreItem('more-task', 'calendar', 'Add task / diary', !isMgrView && (!isRestrictedRole || allowRoleMore('more-task')), isMgrView ? 'Read-only for Claims Manager' : 'Not permitted for ' + p.name)}
            ${moreItem('more-letter', 'mail', 'Send letter', !isMgrView && (!isRestrictedRole || allowRoleMore('more-letter')), isMgrView ? 'Read-only for Claims Manager' : 'Not permitted for ' + p.name)}
            ${moreItem('more-hold', 'clock', 'Hold / Pend', !isMgrView && !isRestrictedRole && !isClosedSt, isMgrView ? 'Read-only for Claims Manager' : (isRestrictedRole ? 'Owned by Claims Handler' : 'Claim is already closed'), '#d97706')}
            ${moreItem('more-release-hold', 'check', 'Release hold', isMgrView && c.onHold, isMgrView ? 'Claim is not on hold' : 'Manager hold release only', '#059669')}
            ${moreItem('more-reassign', 'refresh', isMgrView ? 'Reassign with reason' : 'Request reassignment', !isRestrictedRole && !isClosedSt, isRestrictedRole ? 'Owned by Claims Handler / Manager' : 'Claim is already closed')}
            ${moreItem('more-tag-event', 'flag', 'Tag event', isMgrView && !isClosedSt, isMgrView ? 'Claim is already closed' : 'Manager event tagging only', '#8b5cf6')}
            <div class="claim-more-divider"></div>
            ${moreItem('more-withdraw', 'x', 'Withdraw intimation', !isMgrView && (!isRestrictedRole || p.slug === 'intimation_user') && isIntOrNbnr, isMgrView ? 'Read-only for Claims Manager' : 'Available only for Intimated and NBNR', '#ef4444')}
            ${moreItem('more-denial', 'alert', 'Raise denial', !isMgrView && !isRestrictedRole && canDenial, isMgrView ? 'Owned by Claims Handler / Approver' : (!can ? 'Owned by ' + ownerName : 'Unavailable in current status'), '#ef4444')}
            ${moreItem('more-fraud', 'shield', 'Refer to Investigation Unit (fraud)', !isMgrView && (!isRestrictedRole || p.slug === 'investigation_unit') && !isClosedSt, isMgrView ? 'Read-only for Claims Manager' : 'Owned by Handler / SIU', '#ef4444')}
            ${moreItem('more-dismissal', 'file', 'Record withdrawal or dismissal', !isMgrView && (!isRestrictedRole || p.slug === 'legal_officer') && isLitig, isMgrView ? 'Read-only for Claims Manager' : 'Available only for litigation statuses')}
            <div class="claim-more-divider"></div>
            ${moreItem('more-close', 'checkCircle', 'Close claim', !isMgrView && !isRestrictedRole && canCloseH, isMgrView ? 'Read-only for Claims Manager' : (isRestrictedRole ? 'Owned by Claims Handler' : (isClosedSt ? 'Claim is already closed' : !can ? 'Owned by ' + ownerName : 'Blocked: ' + chkH.blockers[0])), '#10b981')}
            ${moreItem('more-reopen', 'undo', 'Reopen claim', !isMgrView && !isRestrictedRole && isClosedSt, isMgrView ? 'Approval owned by Claims Approver' : 'Available only for Closed claims', '#8b5cf6')}
          </div>
        </div>`}
      `;
    };

    /* ----------------------------------------------------------
       Right-Side Persistent Panels (Activity & Documents Preview)
       ---------------------------------------------------------- */
    const getActivityEvents = () => [
      ...TP.timelineOf(c).map(e => ({
        text: e.text,
        actor: e.actor,
        dateObj: e.t ? new Date(e.t) : TP.today,
        dateLabel: TP.fmtDate(e.t),
        tone: TP.STATUS[e.s] ? TP.STATUS[e.s].tone : 'blue'
      })),
      ...(c.auditLog || []).map(a => ({
        text: `${a.action}${a.reason ? ' — ' + a.reason : ''}`,
        actor: a.who || p.name,
        dateObj: a.t ? new Date(a.t) : new Date(),
        dateLabel: a.t ? TP.fmtDate(new Date(a.t)) : TP.fmtDate(new Date()),
        tone: 'indigo'
      }))
    ].sort((a, b) => b.dateObj - a.dateObj);

    const renderActivityPanelHtml = () => {
      if (!actPanelOpen) return '';
      const notes = c.internalNotes || [];
      const events = getActivityEvents();
      const bodyHtml = actPanelTab === 'remarks' ? `
        <div class="c360-remark-form">
          <div class="grid g2" style="gap:6px;margin-bottom:6px">
            <div class="field">
              <label for="act-remark-cat" style="font-size:10.5px">Category</label>
              <select id="act-remark-cat" class="select">
                <option value="General Note">General Note</option>
                <option value="DoA Review">DoA Review</option>
                <option value="Investigator Feedback">Investigator Feedback</option>
                <option value="Legal Counsel Opinion">Legal Counsel Opinion</option>
              </select>
            </div>
            <div class="field">
              <label for="act-remark-vis" style="font-size:10.5px">Visibility</label>
              <select id="act-remark-vis" class="select">
                <option value="Internal">Internal</option>
                <option value="Restricted">Restricted</option>
              </select>
            </div>
          </div>
          <label for="act-remark-text" style="display:block;font-size:10.5px;font-weight:600;color:var(--muted);margin-bottom:3px">Add Remark</label>
          <textarea id="act-remark-text" rows="2" placeholder="Write claim remark…" style="width:100%;box-sizing:border-box;font-size:12px;padding:6px;border:1px solid var(--border);border-radius:5px;background:var(--surface)"></textarea>
          <div style="display:flex;justify-content:flex-end;margin-top:6px">
            <button type="button" class="btn primary sm" id="btn-act-add-remark">${icon('plus', 12)} Add Remark</button>
          </div>
        </div>
        <div class="c360-remark-list">
          ${notes.length ? notes.map(n => `
            <div class="c360-remark-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:3px">
                <b style="font-size:12px">${esc(n.category)}</b>
                <span class="chip ${n.visibility === 'Restricted' ? 'red' : 'blue'}" style="font-size:10px">${esc(n.visibility)}</span>
              </div>
              <p style="margin:0 0 4px;font-size:12px;line-height:1.4;color:var(--text)">${esc(n.text)}</p>
              <small style="color:var(--muted)">${esc(n.author)} · ${esc(n.date)}</small>
            </div>
          `).join('') : '<div style="font-size:12px;color:var(--muted);text-align:center;padding:16px 8px">No remarks recorded yet.</div>'}
        </div>
      ` : `
        <div class="timeline">
          ${events.length ? events.map(e => `
            <div class="ev" style="--c:${TP.TONES[e.tone] || TP.TONES.blue}">
              <b>${esc(e.text)}</b>
              <small>${esc(e.actor)} · ${esc(e.dateLabel)}</small>
            </div>
          `).join('') : '<div style="font-size:12px;color:var(--muted);text-align:center;padding:16px 8px">No timeline events yet.</div>'}
        </div>
      `;

      return `
        <aside class="c360-side-panel c360-side-panel--activity" id="c360-activity-panel" aria-label="Claim Activity">
          <div class="c360-side-head">
            <div class="c360-side-head-title">
              ${icon('activity', 14)}
              <h3>Activity</h3>
              <span class="chip" style="font-size:10px;padding:1px 6px">${notes.length + events.length}</span>
            </div>
            <div class="c360-side-head-actions">
              <button type="button" class="icon-btn" id="btn-close-activity-panel" title="Collapse Activity panel" aria-label="Close Activity panel">${icon('x', 15)}</button>
            </div>
          </div>
          <div class="c360-side-tabs" role="tablist" aria-label="Activity sections">
            <button type="button" class="c360-side-tab ${actPanelTab === 'remarks' ? 'on' : ''}" data-act-tab="remarks" role="tab" aria-selected="${actPanelTab === 'remarks' ? 'true' : 'false'}">Remarks (${notes.length})</button>
            <button type="button" class="c360-side-tab ${actPanelTab === 'timeline' ? 'on' : ''}" data-act-tab="timeline" role="tab" aria-selected="${actPanelTab === 'timeline' ? 'true' : 'false'}">Timeline (${events.length})</button>
          </div>
          <div class="c360-side-body" id="c360-activity-body">
            ${bodyHtml}
          </div>
        </aside>
      `;
    };

    const renderDocsPanelHtml = () => {
      if (!docsPanelOpen) return '';
      const allDocs = c.allDocuments || [];
      const cats = ['All', ...Array.from(new Set(allDocs.map(d => d.category).filter(Boolean)))];
      if (!cats.includes(selectedDocCat)) selectedDocCat = 'All';
      const filteredDocs = selectedDocCat === 'All' ? allDocs : allDocs.filter(d => d.category === selectedDocCat);
      const selDoc = filteredDocs.find(d => d.id === selectedDocId) || filteredDocs[0] || allDocs[0] || null;
      if (selDoc) selectedDocId = selDoc.id;
      const selAnnotations = selDoc ? (selDoc.annotations || []) : [];
      const selTone = selDoc ? (selDoc.status === 'Verified' ? '#10b981' : selDoc.status === 'Received' ? '#2563eb' : (selDoc.status === 'Pending' ? '#f59e0b' : '#ef4444')) : '#64748b';

      return `
        <aside class="c360-side-panel c360-side-panel--docs" id="c360-docs-panel" aria-label="Documents and Preview">
          <div class="c360-side-head">
            <div class="c360-side-head-title">
              ${icon('file', 14)}
              <h3>Documents &amp; Preview</h3>
              <span class="chip" style="font-size:10px;padding:1px 6px">${allDocs.length}</span>
            </div>
            <div class="c360-side-head-actions">
              <button type="button" class="btn sm" id="btn-docs-panel-upload" ${ro} title="Upload document">${icon('upload', 12)} Upload</button>
              <button type="button" class="icon-btn" id="btn-close-docs-panel" title="Close Documents panel" aria-label="Close Documents panel">${icon('x', 15)}</button>
            </div>
          </div>
          <div class="c360-side-body" id="c360-docs-body">
            <div class="c360-docs-controls">
              <div class="field">
                <label for="docs-panel-cat" style="font-size:10.5px">Category Filter</label>
                <select id="docs-panel-cat" class="select">
                  ${cats.map(cat => `<option value="${esc(cat)}" ${selectedDocCat === cat ? 'selected' : ''}>${cat === 'All' ? 'All Categories (' + allDocs.length + ')' : esc(cat)}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label for="docs-panel-doc" style="font-size:10.5px">Document (${filteredDocs.length})</label>
                <select id="docs-panel-doc" class="select">
                  ${filteredDocs.length ? filteredDocs.map(d => `<option value="${esc(d.id)}" ${selDoc && selDoc.id === d.id ? 'selected' : ''}>${esc(d.name)} (${esc(d.status)})</option>`).join('') : '<option value="">No documents in category</option>'}
                </select>
              </div>
            </div>

            ${selDoc ? `
              <div class="c360-docs-toolbar">
                <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap">
                  ${TP.chip(selDoc.status, selTone)}
                  ${selDoc.status !== 'Verified' ? `<button type="button" class="btn sm" id="btn-docs-panel-verify" ${ro}>${icon('check', 11)} Verify</button>` : ''}
                  ${selDoc.status !== 'Unreadable / Defective' ? `<button type="button" class="btn sm" id="btn-docs-panel-unreadable" ${ro} style="color:#ef4444">${icon('alert', 11)} Unreadable</button>` : ''}
                </div>
                <div class="c360-zoom-group" role="group" aria-label="Document zoom controls">
                  <button type="button" class="btn sm" id="btn-doc-zoom-out" aria-label="Zoom out" style="padding:2px 6px">−</button>
                  <span class="c360-zoom-pct" id="doc-zoom-pct">${docZoom}%</span>
                  <button type="button" class="btn sm" id="btn-doc-zoom-in" aria-label="Zoom in" style="padding:2px 6px">+</button>
                  <button type="button" class="btn sm" id="btn-doc-zoom-reset" aria-label="Reset zoom" style="padding:2px 6px;font-size:10.5px">Reset</button>
                </div>
              </div>

              <div class="c360-doc-viewport">
                <div class="c360-doc-sheet" style="width:${Math.max(100, docZoom)}%;font-size:${(11.5 * docZoom / 100).toFixed(1)}px">
                  <h4 class="c360-doc-sheet-title">${esc(selDoc.name)}</h4>
                  <div style="font-size:0.92em;color:var(--muted)">${esc(selDoc.category)} &middot; <span class="mono">${esc(selDoc.file || 'document.pdf')}</span> (${esc(selDoc.size || '—')})</div>
                  <div class="c360-doc-meta-grid">
                    <div class="c360-doc-meta-item"><b>Claim ID</b><span class="mono">${esc(c.id)}</span></div>
                    <div class="c360-doc-meta-item"><b>Vehicle</b><span class="mono">${esc(c.vehicle)}</span></div>
                    <div class="c360-doc-meta-item"><b>Claimant</b><span>${esc(c.claimant)}</span></div>
                    <div class="c360-doc-meta-item"><b>Accident Date</b><span class="mono">${TP.fmtDate(c.accDate)}</span></div>
                    <div class="c360-doc-meta-item"><b>Uploaded</b><span>${esc(selDoc.uploadDate || '—')} &middot; ${esc(selDoc.uploadedBy || '—')}</span></div>
                    <div class="c360-doc-meta-item"><b>Verification</b><span>${selDoc.status === 'Verified' && selDoc.verifiedBy && selDoc.verifiedBy !== 'Not verified' ? ('Verified by ' + esc(selDoc.verifiedBy)) : esc(selDoc.status)}</span></div>
                  </div>
                  <div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border);font-size:0.95em;color:var(--muted)">
                    <strong style="color:var(--text)">Remarks:</strong> ${esc(selDoc.remarks || 'Filed on claim record.')}
                  </div>
                  ${selDoc.status === 'Pending' ? `
                    <div style="margin-top:8px;padding:8px;background:rgba(245,158,11,0.1);border:1px solid rgba(245,158,11,0.3);border-radius:5px;display:flex;justify-content:space-between;align-items:center;gap:6px">
                      <span style="font-size:11px;color:#b45309">Pending document upload</span>
                      <button type="button" class="btn sm primary" id="btn-docs-panel-upload-cat" data-cat="${esc(selDoc.category)}" ${ro}>${icon('upload', 11)} Upload</button>
                    </div>
                  ` : ''}
                </div>
              </div>

              <div class="c360-doc-anno-box">
                <b style="font-size:12px">Annotations (${selAnnotations.length})</b>
                <div style="display:flex;flex-direction:column;gap:6px">
                  ${selAnnotations.length ? selAnnotations.map(a => `<div class="annotation-bubble"><b>${esc(a.author)} (${esc(a.date)}):</b><br>${esc(a.text)}</div>`).join('') : '<small style="color:var(--muted)">No annotations on this document yet.</small>'}
                </div>
                <div style="display:flex;gap:6px;margin-top:2px">
                  <input type="text" id="docs-panel-anno-input" aria-label="Add annotation" placeholder="Add annotation…" style="flex:1;min-width:0;font-size:11.5px;padding:6px 8px;border:1px solid var(--border);border-radius:5px;background:var(--surface)">
                  <button type="button" class="btn sm primary" id="btn-docs-panel-save-anno">${icon('check', 12)} Save</button>
                </div>
              </div>
            ` : `
              <div style="font-size:12px;color:var(--muted);text-align:center;padding:24px 8px">No documents match the selected category.</div>
            `}
          </div>
        </aside>
      `;
    };

    const html = `
      <div class="claim-360-container" id="claim-360-container">
        <div class="claim-360-sticky-header" id="claim-360-sticky-header">
          ${TP.ui.summaryBanner([
      {
        cls: 'csb-primary',
        label: 'Claim & Claimant',
        raw: true,
        value: `<span style="color:var(--primary)">${esc(c.id)}</span> · ${esc(c.claimant)}`,
        sub: `${c.loss} · ${c.type}`
      },
      {
        label: 'Policy Number',
        raw: true,
        value: `<span class="mono">${esc(c.policy || 'Policy not captured')}</span>`,
        rawSub: true,
        sub: `<span class="chip ${policyStatusTone}" style="font-size:10.5px">${esc(policyStatusLabel)}</span>`
      },
      {
        label: 'Vehicle & Accident',
        raw: true,
        value: `<span class="mono">${esc(c.vehicle || 'Not captured')}</span>`,
        sub: `${TP.fmtDate(c.accDate)} · ${esc(c.city)}`
      },
      {
        label: 'Reserve & Priority',
        raw: true,
        value: TP.fmtReserve(c),
        rawSub: true,
        sub: TP.prioChip(c.priority)
      },
      {
        cls: 'csb-status-col',
        label: 'Stage & Status',
        raw: true,
        value: `${TP.statusChip(c.status)} <span class="chip" style="--c:#2563eb">${esc(STEPS_5[activeStepIdx].title)}</span>`
      }
    ])}

          <!-- Single Control Row (Section B) -->
          <div class="c360-ctrl-row" id="c360-ctrl-row">
            <div class="c360-ctrl-left">
              <button type="button" class="c360-info-toggle" id="btn-claim-info-toggle" aria-expanded="false">
                Claim information ${icon('chevronDown', 13)}
              </button>
              ${sla.state !== 'na' ? TP.slaChip(c, p.slug) : ''}
              ${c.onHold ? '<span class="chip amber">● On Hold</span>' : ''}
              ${c.fraudReferral && c.fraudReferral.active ? '<span class="chip red">Fraud Flag</span>' : ''}
              ${p.slug === 'claims_manager' ? (() => {
        const appInfo = TP.approvalPendencyOf ? TP.approvalPendencyOf(c) : null;
        const finInfo = TP.claimFinancials ? TP.claimFinancials(c) : null;
        return `
                  ${appInfo ? `<span class="chip" style="--c:#8b5cf6">Approval: ${esc(appInfo.type)} (${esc(appInfo.level)})</span>` : '<span class="chip" style="--c:#64748b">No Pending Approval</span>'}
                  ${finInfo && finInfo.majorLoss ? '<span class="chip red">Major Loss &ge; ₹25L</span>' : ''}
                  ${finInfo && finInfo.outOfTolerance ? '<span class="chip amber">Reserve Outside Tolerance</span>' : ''}
                `;
      })() : ''}
              ${p.slug !== 'claims_handler' && p.slug !== 'claims_manager' && TP.roleClaimPolicy && TP.roleClaimPolicy(p.slug).note ? `<span class="chip" style="--c:#2563eb" title="${esc(TP.roleClaimPolicy(p.slug).note)}">${esc(p.name)} Scope</span>` : ''}
            </div>
            <div class="c360-ctrl-right" id="acts">
              ${renderPrimaryActions()}
            </div>
          </div>

          ${renderClaimInfoPanel()}
        </div>

        <div class="claim-360-workspace ${(actPanelOpen || docsPanelOpen) ? 'has-side-panels' : ''}" id="claim-360-workspace">
          <div class="claim-details-wrapper" id="claim-details-wrapper">
            <!-- 4-Tab Bar + Right-Side SLA / Upload / Documents / Activity (Section D) -->
            <div class="c360-tabbar" id="c360-tabbar">
              <div class="ctabs" id="ctabs">
                ${(() => {
                  const allowedTabs = (p.slug === 'claims_handler' || p.slug === 'claims_manager' || !TP.roleClaimPolicy)
                    ? ['step', 'documents', 'financial', 'communication']
                    : TP.roleClaimPolicy(p.slug).tabs;
                  const tabDefs = [
                    { id: 'step', label: STEPS_5[viewingStepIdx].title, extra: 'id="ctab-step-btn"' },
                    { id: 'documents', label: 'Documents', extra: '' },
                    { id: 'financial', label: 'Reserve &amp; payments', extra: '' },
                    { id: 'communication', label: 'Communication', extra: '' }
                  ].filter(td => allowedTabs.includes(td.id));
                  if (!allowedTabs.includes(tab)) tab = allowedTabs[0] || 'step';
                  return tabDefs.map(td => `<button type="button" class="ctab ${tab === td.id ? 'on' : ''}" data-t="${td.id}" ${td.extra}>${td.id === 'step' ? esc(td.label) : td.label}</button>`).join('');
                })()}
              </div>
              <div class="c360-tabbar-tools">
                ${sla.state !== 'na' ? `<span class="chip ${sla.state === 'breached' ? 'red' : sla.state === 'today' ? 'amber' : 'sky'}" id="tabbar-sla-timer">${icon('clock', 11)} ${esc(sla.label)}</span>` : ''}
                <button type="button" class="btn sm" id="btn-bar-upload" ${ro}>${icon('upload', 12)} Upload</button>
                <button type="button" class="btn sm ${docsPanelOpen ? 'on' : ''}" id="btn-open-docs-panel" aria-expanded="${docsPanelOpen ? 'true' : 'false'}">${icon('file', 12)} View Documents</button>
                <button type="button" class="btn sm ${actPanelOpen ? 'on' : ''}" id="btn-open-activity" aria-expanded="${actPanelOpen ? 'true' : 'false'}">${icon('activity', 12)} Activity <span class="chip" id="activity-count-chip" style="font-size:10px;padding:1px 6px;margin-left:3px">${getActivityCount()}</span></button>
              </div>
            </div>

            <div class="claim-360-scroll-body" id="claim-360-scroll-body">
              <div id="pane">${(panes[tab] || panes.step)()}</div>
            </div>
          </div>

          <div class="c360-panel-slot" id="c360-activity-slot">${renderActivityPanelHtml()}</div>
          <div class="c360-panel-slot" id="c360-docs-slot">${renderDocsPanelHtml()}</div>
        </div>
      </div>
    `;

    /* ----------------------------------------------------------
       5-Step Dark Navy Vertical Workflow Sidebar (Section A)
       ---------------------------------------------------------- */
    const railHtml = `
      <aside class="claim-workflow-rail" id="claim-workflow-rail" role="navigation" aria-label="Claim lifecycle steps">
        <div class="cwf-top">
          <button type="button" class="cwf-back-btn" id="btn-claim-back" title="Back to Work Queue" aria-label="Back to Work Queue">
            ${icon('arrowLeft', 18)}
            <span class="cwf-tip">Back to Work Queue</span>
          </button>
        </div>

        <div class="cwf-sep"></div>

        <div class="cwf-stages">
          ${STEPS_5.map((st, i) => {
      const isLocked = isEarlyLocked && i > 0;
      const isDone = !isLocked && i < activeStepIdx;
      const isCur = !isLocked && i === activeStepIdx;
      const cls = isLocked ? 'locked pending' : isDone ? 'done' : isCur ? 'cur' : 'pending';
      const stateDesc = isLocked ? 'Locked' : isDone ? 'Completed' : isCur ? 'Current Step' : 'Not started';
      const stepIcon = isDone ? icon('check', 15) : isLocked ? icon('lock', 14) : icon(st.icon, 15);
      return `
              <div class="cwf-stage-wrap">
                <button type="button" class="cwf-stage-btn ${cls}" data-step-idx="${i}" ${isLocked ? 'disabled aria-disabled="true"' : ''} title="${i + 1}. ${esc(st.title)} (${stateDesc})" aria-label="${i + 1}. ${esc(st.title)}" ${isCur ? 'aria-current="step"' : ''}>
                  <span class="cwf-stage-ico">${stepIcon}</span>
                  <span class="cwf-tip">${i + 1}. ${esc(st.title)} &middot; ${stateDesc}</span>
                </button>
                ${i < STEPS_5.length - 1 ? `<span class="cwf-line ${isDone ? 'done' : ''}" aria-hidden="true"></span>` : ''}
              </div>
            `;
    }).join('')}
        </div>

        <div class="cwf-foot">
          <button type="button" class="cwf-foot-btn" id="btn-claim-help" title="Claim Lifecycle Guide" aria-label="Claim Lifecycle Guide">
            ${icon('helpCircle', 17)}
            <span class="cwf-tip">Lifecycle Guide</span>
          </button>
          <button type="button" class="cwf-foot-btn" data-act="sign-out" title="Logout" aria-label="Logout">
            ${icon('logout', 17)}
            <span class="cwf-tip">Logout</span>
          </button>
        </div>
      </aside>
    `;

    /* ----------------------------------------------------------
       Event Binding & Side Panels
       ---------------------------------------------------------- */
    const after = (root) => {
      const updateClaim360ScrollHeight = () => {
        const container = root.querySelector('#claim-360-container');
        const stickyHeader = root.querySelector('#claim-360-sticky-header');
        const workspace = root.querySelector('#claim-360-workspace');
        const scrollBody = root.querySelector('#claim-360-scroll-body');
        const tabbar = root.querySelector('#c360-tabbar');
        if (!container || !stickyHeader || !scrollBody) return;

        const topbar = document.querySelector('.topbar');
        const topbarH = topbar ? topbar.offsetHeight : 50;
        const availH = Math.max(350, window.innerHeight - topbarH - 22);
        container.style.height = availH + 'px';
        container.style.maxHeight = availH + 'px';

        const headerH = stickyHeader.offsetHeight;
        const workH = Math.max(240, availH - headerH);
        if (workspace) {
          workspace.style.height = workH + 'px';
          workspace.style.maxHeight = workH + 'px';
        }
        const tabbarH = tabbar ? tabbar.offsetHeight + 10 : 42;
        const scrollH = Math.max(150, workH - tabbarH);
        scrollBody.style.height = scrollH + 'px';
        scrollBody.style.maxHeight = scrollH + 'px';
      };

      const bindSidePanels = () => {
        const actSlot = root.querySelector('#c360-activity-slot');
        const docsSlot = root.querySelector('#c360-docs-slot');

        if (actSlot) {
          const closeAct = actSlot.querySelector('#btn-close-activity-panel');
          if (closeAct) {
            closeAct.onclick = () => {
              actPanelOpen = false;
              renderSidePanels();
            };
          }
          actSlot.querySelectorAll('[data-act-tab]').forEach(btn => {
            btn.onclick = () => {
              actPanelTab = btn.dataset.actTab === 'timeline' ? 'timeline' : 'remarks';
              renderSidePanels();
            };
          });
          const addRemBtn = actSlot.querySelector('#btn-act-add-remark');
          if (addRemBtn) {
            addRemBtn.onclick = () => {
              const cat = (actSlot.querySelector('#act-remark-cat') || {}).value || 'General Note';
              const vis = (actSlot.querySelector('#act-remark-vis') || {}).value || 'Internal';
              const txt = ((actSlot.querySelector('#act-remark-text') || {}).value || '').trim();
              if (!txt) { TP.toast('Please enter a remark before saving', 'alert'); return; }
              c.internalNotes = c.internalNotes || [];
              c.internalNotes.unshift({
                id: 'NOTE-' + String(c.internalNotes.length + 1).padStart(2, '0'),
                category: cat,
                text: txt,
                author: p.user.name + ' (' + p.role + ')',
                date: TP.fmtDate(new Date()),
                visibility: vis
              });
              TP.addAudit(c, p.name, 'Remark Added (' + cat + ')', txt);
              TP.toast('Remark added to claim activity', 'check');
              renderSidePanels();
            };
          }
        }

        if (docsSlot) {
          const closeDocs = docsSlot.querySelector('#btn-close-docs-panel');
          if (closeDocs) {
            closeDocs.onclick = () => {
              docsPanelOpen = false;
              renderSidePanels();
            };
          }
          const panelUpBtn = docsSlot.querySelector('#btn-docs-panel-upload');
          if (panelUpBtn && !panelUpBtn.disabled) {
            panelUpBtn.onclick = () => openUploadDocModal(selectedDocCat !== 'All' ? selectedDocCat : undefined);
          }
          const catUpBtn = docsSlot.querySelector('#btn-docs-panel-upload-cat');
          if (catUpBtn && !catUpBtn.disabled) {
            catUpBtn.onclick = () => openUploadDocModal(catUpBtn.dataset.cat);
          }
          const catSel = docsSlot.querySelector('#docs-panel-cat');
          if (catSel) {
            catSel.onchange = () => {
              selectedDocCat = catSel.value || 'All';
              const allDocs = c.allDocuments || [];
              const match = selectedDocCat === 'All' ? allDocs : allDocs.filter(d => d.category === selectedDocCat);
              if (match.length && !match.some(d => d.id === selectedDocId)) {
                selectedDocId = match[0].id;
              }
              renderSidePanels();
            };
          }
          const docSel = docsSlot.querySelector('#docs-panel-doc');
          if (docSel) {
            docSel.onchange = () => {
              selectedDocId = docSel.value || '';
              renderSidePanels();
            };
          }
          const verBtn = docsSlot.querySelector('#btn-docs-panel-verify');
          if (verBtn && !verBtn.disabled) {
            verBtn.onclick = () => {
              const target = (c.allDocuments || []).find(d => d.id === selectedDocId);
              if (!target) return;
              target.status = 'Verified';
              target.verifiedBy = p.user.name;
              TP.addAudit(c, p.name, 'Document Verified', target.name);
              TP.toast('Document verified', 'check');
              if (tab === 'documents') refreshPane('documents');
              else renderSidePanels();
            };
          }
          const unrBtn = docsSlot.querySelector('#btn-docs-panel-unreadable');
          if (unrBtn && !unrBtn.disabled) {
            unrBtn.onclick = () => {
              const target = (c.allDocuments || []).find(d => d.id === selectedDocId);
              if (!target) return;
              target.status = 'Unreadable / Defective';
              TP.addAudit(c, p.name, 'Document Marked Unreadable', target.name);
              TP.toast('Marked unreadable', 'alert');
              if (tab === 'documents') refreshPane('documents');
              else renderSidePanels();
            };
          }
          const zoomOut = docsSlot.querySelector('#btn-doc-zoom-out');
          const zoomIn = docsSlot.querySelector('#btn-doc-zoom-in');
          const zoomReset = docsSlot.querySelector('#btn-doc-zoom-reset');
          if (zoomOut) zoomOut.onclick = () => { docZoom = Math.max(70, docZoom - 15); renderSidePanels(); };
          if (zoomIn) zoomIn.onclick = () => { docZoom = Math.min(160, docZoom + 15); renderSidePanels(); };
          if (zoomReset) zoomReset.onclick = () => { docZoom = 100; renderSidePanels(); };

          const saveAnno = docsSlot.querySelector('#btn-docs-panel-save-anno');
          if (saveAnno) {
            saveAnno.onclick = () => {
              const target = (c.allDocuments || []).find(d => d.id === selectedDocId);
              const inp = docsSlot.querySelector('#docs-panel-anno-input');
              const txt = ((inp && inp.value) || '').trim();
              if (!target || !txt) { TP.toast('Enter annotation text before saving', 'alert'); return; }
              target.annotations = target.annotations || [];
              target.annotations.push({ text: txt, author: p.user.name, date: TP.fmtDate(new Date()) });
              TP.toast('Annotation saved', 'check');
              if (tab === 'documents') refreshPane('documents');
              else renderSidePanels();
            };
          }
        }
      };

      const renderSidePanels = () => {
        const ws = root.querySelector('#claim-360-workspace');
        const actSlot = root.querySelector('#c360-activity-slot');
        const docsSlot = root.querySelector('#c360-docs-slot');
        if (actSlot) actSlot.innerHTML = renderActivityPanelHtml();
        if (docsSlot) docsSlot.innerHTML = renderDocsPanelHtml();
        if (ws) ws.classList.toggle('has-side-panels', !!(actPanelOpen || docsPanelOpen));

        const actBtn = root.querySelector('#btn-open-activity');
        if (actBtn) {
          actBtn.classList.toggle('on', actPanelOpen);
          actBtn.setAttribute('aria-expanded', actPanelOpen ? 'true' : 'false');
        }
        const docsBtn = root.querySelector('#btn-open-docs-panel');
        if (docsBtn) {
          docsBtn.classList.toggle('on', docsPanelOpen);
          docsBtn.setAttribute('aria-expanded', docsPanelOpen ? 'true' : 'false');
        }
        const cntChip = root.querySelector('#activity-count-chip');
        if (cntChip) cntChip.textContent = String(getActivityCount());

        bindSidePanels();
        updateClaim360ScrollHeight();
      };

      const refreshPane = (targetTab) => {
        if (targetTab) tab = targetTab;
        const stepBtn = root.querySelector('#ctab-step-btn');
        if (stepBtn) stepBtn.textContent = STEPS_5[viewingStepIdx].title;
        root.querySelectorAll('.ctab').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
        const paneEl = root.querySelector('#pane');
        if (paneEl) paneEl.innerHTML = (panes[tab] || panes.step)();
        const cntChip = root.querySelector('#activity-count-chip');
        if (cntChip) cntChip.textContent = String(getActivityCount());
        bind();
        renderSidePanels();
        const sb = root.querySelector('#claim-360-scroll-body');
        if (sb) sb.scrollTop = 0;
      };

      const openUploadDocModal = (defaultCat) => {
        TP.openModal(`
          <div class="modal-h">
            <div class="ico-tile" style="--c:#2563eb">${icon('upload', 18)}</div>
            <h3>Upload to Central Document Centre</h3>
            <button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
          </div>
          <div class="modal-b">
            <div class="form">
              <div class="field">
                <label>Document Category <span style="color:#ef4444">*</span></label>
                <select id="mdoc-cat">
                  <option value="FIR Certified Copy" ${defaultCat === 'FIR Certified Copy' ? 'selected' : ''}>FIR Certified Copy</option>
                  <option value="DAR Form VII & Annexures" ${defaultCat === 'DAR Form VII & Annexures' ? 'selected' : ''}>DAR Form VII &amp; Annexures</option>
                  <option value="MLC / Hospital Wound Certificate" ${defaultCat === 'MLC / Hospital Wound Certificate' ? 'selected' : ''}>MLC / Hospital Wound Certificate</option>
                  <option value="Post-Mortem / Inquest Report" ${defaultCat === 'Post-Mortem / Inquest Report' ? 'selected' : ''}>Post-Mortem / Inquest Report</option>
                  <option value="Disability Board Certificate">Disability Board Certificate</option>
                  <option value="Driving Licence Extract">Driving Licence Extract</option>
                  <option value="Vehicle RC / Fitness / Permit">Vehicle RC / Fitness / Permit</option>
                  <option value="MACT Claim Petition (s.166)">MACT Claim Petition (s.166)</option>
                  <option value="Court Award Order">Court Award Order</option>
                  <option value="Discharge Voucher / Release Memo">Discharge Voucher / Release Memo</option>
                  <option value="Other Evidence / Record">Other Evidence / Record</option>
                </select>
              </div>
              <div class="field">
                <label>Document Title</label>
                <input type="text" id="mdoc-name" placeholder="e.g. Certified Copy of FIR">
              </div>
              <div class="field full">
                <label>Select File</label>
                <input type="file" id="mdoc-file">
              </div>
              <div class="field full">
                <label>Remarks</label>
                <textarea id="mdoc-remarks" rows="2" placeholder="Verification remarks…"></textarea>
              </div>
            </div>
          </div>
          <div class="modal-f">
            <button type="button" class="btn" data-act="close">Cancel</button>
            <button type="button" class="btn primary" id="btn-submit-doc-up">${icon('upload', 14)} Upload Document</button>
          </div>
        `);
        const sub = document.getElementById('btn-submit-doc-up');
        if (sub) {
          sub.onclick = () => {
            const cat = document.getElementById('mdoc-cat').value;
            const name = (document.getElementById('mdoc-name').value || '').trim() || (cat + ' Document');
            const remarks = (document.getElementById('mdoc-remarks').value || '').trim() || 'Uploaded to document vault';
            const newId = 'DOC-' + Date.now().toString().slice(-4);
            c.allDocuments = c.allDocuments || [];
            c.allDocuments.unshift({
              id: newId,
              name,
              category: cat,
              uploadedBy: p.user.name,
              uploadDate: TP.fmtDate(new Date()),
              size: '2.1 MB',
              file: name.replace(/[^a-zA-Z0-9]/g, '_') + '.pdf',
              status: 'Verified',
              verifiedBy: p.user.name,
              remarks,
              annotations: []
            });
            selectedDocCat = 'All';
            selectedDocId = newId;
            TP.closeAll();
            TP.toast('Document "' + name + '" uploaded', 'check');
            refreshPane(tab);
          };
        }
      };

      const bind = () => {
        // 4 Tabs switching
        root.querySelectorAll('.ctab').forEach(btn => {
          btn.onclick = () => refreshPane(btn.dataset.t);
        });

        root.querySelectorAll('[data-jump-tab]').forEach(btn => {
          btn.onclick = () => refreshPane(btn.dataset.jumpTab);
        });

        // Collapsible Claim Information toggle (Section B & C)
        const infoBtn = root.querySelector('#btn-claim-info-toggle');
        const infoPanel = root.querySelector('#claim-info-panel');
        if (infoBtn && infoPanel) {
          infoBtn.onclick = () => {
            infoExpanded = !infoExpanded;
            infoPanel.style.display = infoExpanded ? 'block' : 'none';
            infoBtn.classList.toggle('open', infoExpanded);
            infoBtn.setAttribute('aria-expanded', infoExpanded ? 'true' : 'false');
            updateClaim360ScrollHeight();
          };
        }

        // Right-side Tab bar tools: Upload, View Documents panel & Activity panel
        const barUpload = root.querySelector('#btn-bar-upload');
        if (barUpload && !barUpload.disabled) barUpload.onclick = () => openUploadDocModal();
        const docsPanelBtn = root.querySelector('#btn-open-docs-panel');
        if (docsPanelBtn) {
          docsPanelBtn.onclick = () => {
            docsPanelOpen = !docsPanelOpen;
            if (docsPanelOpen && !selectedDocId) {
              selectedDocId = ((c.allDocuments || [])[0] || {}).id || '';
            }
            renderSidePanels();
          };
        }
        const actBtn = root.querySelector('#btn-open-activity');
        if (actBtn) {
          actBtn.onclick = () => {
            actPanelOpen = !actPanelOpen;
            renderSidePanels();
          };
        }
        root.querySelectorAll('[data-open-activity]').forEach(btn => {
          btn.onclick = () => {
            const req = btn.dataset.openActivity;
            if (req === 'checks') {
              actPanelOpen = true;
              actPanelTab = 'timeline';
              if (viewingStepIdx !== 0 || tab !== 'step') {
                viewingStepIdx = 0;
                refreshPane('step');
              } else {
                renderSidePanels();
              }
            } else {
              actPanelOpen = true;
              actPanelTab = req === 'timeline' ? 'timeline' : 'remarks';
              renderSidePanels();
            }
          };
        });

        // 5-Step Dark Navy Rail Navigation (Section A)
        const railEl = document.getElementById('claim-workflow-rail');
        if (railEl) {
          const backBtn = railEl.querySelector('#btn-claim-back');
          if (backBtn) {
            backBtn.onclick = () => {
              const target = (TP._lastNonClaimHash && !TP._lastNonClaimHash.includes('/claim/'))
                ? TP._lastNonClaimHash
                : `#/p/${p.slug}/queue`;
              location.hash = target;
            };
          }
          const helpBtn = railEl.querySelector('#btn-claim-help');
          if (helpBtn) {
            helpBtn.onclick = () => {
              TP.openModal(`
                <div class="modal-h">
                  <div class="ico-tile" style="--c:#2563eb">${icon('helpCircle', 18)}</div>
                  <h3>TP Claim Lifecycle Guide (5 Steps)</h3>
                  <button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
                </div>
                <div class="modal-b" style="font-size:12.5px;line-height:1.55">
                  <ol style="margin:0;padding-left:18px">
                    ${STEPS_5.map((st, idx) => `<li><b>${esc(st.title)}</b> — ${idx < activeStepIdx ? 'Completed' : idx === activeStepIdx ? 'Current Step' : (isEarlyLocked && idx > 0 ? 'Locked until policy validation' : 'Not started')}</li>`).join('')}
                  </ol>
                </div>
                <div class="modal-f"><button type="button" class="btn primary" data-act="close">Close</button></div>
              `);
            };
          }
          railEl.querySelectorAll('.cwf-stage-btn').forEach(node => {
            node.onclick = () => {
              const idx = parseInt(node.dataset.stepIdx, 10);
              if (node.disabled || (isEarlyLocked && idx > 0)) {
                TP.toast('Steps 2 to 5 are locked while claim is ' + s.label, 'lock');
                return;
              }
              viewingStepIdx = idx;
              railEl.querySelectorAll('.cwf-stage-btn').forEach(n => n.classList.toggle('viewing', parseInt(n.dataset.stepIdx, 10) === viewingStepIdx));
              refreshPane('step');
            };
          });
        }

        // Advance Status buttons
        root.querySelectorAll('[data-next]').forEach(btn => {
          btn.onclick = () => {
            const nextStatus = btn.dataset.next;
            const res = TP.setStatus(c, nextStatus, p.name, 'Status advanced by ' + p.name);
            if (res && res.ok === false) { TP.toast(res.reason, 'alert'); return; }
            TP.toast(c.id + ' moved to ' + TP.STATUS[c.status].label, 'check');
            TP.route();
          };
        });

        // Claim actions dropdown (closes cleanly on outside click & Escape)
        const moreWrap = root.querySelector('#more-actions-wrap');
        const btnMore = root.querySelector('#btn-more-actions');
        const menuMore = root.querySelector('#more-actions-menu');
        const closeMoreMenu = () => {
          if (menuMore) menuMore.classList.remove('open');
          if (btnMore) btnMore.setAttribute('aria-expanded', 'false');
        };
        if (btnMore && menuMore) {
          btnMore.onclick = (e) => {
            e.stopPropagation();
            const isOpen = menuMore.classList.toggle('open');
            btnMore.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
          };
          if (TP._claimMoreOutside) document.removeEventListener('click', TP._claimMoreOutside);
          if (TP._claimMoreEsc) document.removeEventListener('keydown', TP._claimMoreEsc);
          TP._claimMoreOutside = (e) => { if (moreWrap && !moreWrap.contains(e.target)) closeMoreMenu(); };
          TP._claimMoreEsc = (e) => { if (e.key === 'Escape') closeMoreMenu(); };
          document.addEventListener('click', TP._claimMoreOutside);
          document.addEventListener('keydown', TP._claimMoreEsc);
        }

        // Action 1: Add Task / Diary
        const btnMoreTask = root.querySelector('[data-action="more-task"]');
        if (btnMoreTask && !btnMoreTask.disabled) {
          btnMoreTask.onclick = () => {
            closeMoreMenu();
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#2563eb">${icon('calendar', 18)}</div>
                <h3>Add Task / Diary (${esc(c.id)})</h3>
                <button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Task Type <span style="color:#ef4444">*</span></label>
                    <select id="mtask-type">
                      <option value="Requirement Follow-up">Requirement Follow-up</option>
                      <option value="Investigation Deadline">Investigation Deadline</option>
                      <option value="Offer Follow-up">Offer Follow-up</option>
                      <option value="Court Hearing">Court Hearing</option>
                      <option value="Award Compliance">Award Compliance</option>
                    </select>
                  </div>
                  <div class="field">
                    <label>Scheduled Due Date <span style="color:#ef4444">*</span></label>
                    <input type="date" id="mtask-due" value="${new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)}">
                  </div>
                  <div class="field full">
                    <label>Note <span style="color:#ef4444">*</span></label>
                    <textarea id="mtask-note" rows="2" placeholder="Describe follow-up milestone…"></textarea>
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button type="button" class="btn" data-act="close">Cancel</button>
                <button type="button" class="btn primary" id="btn-submit-task">${icon('check', 14)} Save Task</button>
              </div>
            `);
            const sub = document.getElementById('btn-submit-task');
            if (sub) {
              sub.onclick = () => {
                const type = document.getElementById('mtask-type').value;
                const dueDate = document.getElementById('mtask-due').value;
                const note = (document.getElementById('mtask-note').value || '').trim() || type;
                TP.tasks = TP.tasks || [];
                TP.tasks.unshift({ id: 'TSK-' + (100 + TP.tasks.length + 1), claimId: c.id, type, dueDate, note, status: 'Pending', rule: 'Handler Diary' });
                TP.addAudit(c, p.name, 'Task Added (' + type + ')', note + ' (Scheduled: ' + dueDate + ')');
                TP.closeAll();
                TP.toast('Task added for ' + c.id, 'check');
              };
            }
          };
        }

        // Action 2: Send Letter
        const btnMoreLetter = root.querySelector('[data-action="more-letter"]');
        if (btnMoreLetter && !btnMoreLetter.disabled) {
          btnMoreLetter.onclick = () => { closeMoreMenu(); refreshPane('communication'); };
        }

        // Action 3: Hold / Pend
        const btnMoreHold = root.querySelector('[data-action="more-hold"]');
        if (btnMoreHold && !btnMoreHold.disabled) {
          btnMoreHold.onclick = () => {
            closeMoreMenu();
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#f59e0b">${icon('clock', 18)}</div>
                <h3>Hold / Pend Claim (${esc(c.id)})</h3>
                <button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Hold Reason</label>
                    <select id="mhold-reason">
                      <option value="Awaiting Police FIR / DAR copy">Awaiting Police FIR / DAR copy</option>
                      <option value="Hospital treatment ongoing">Hospital treatment ongoing</option>
                      <option value="DL / Insurance coverage investigation">DL / Insurance coverage investigation</option>
                      <option value="Legal opinion awaited">Legal opinion awaited</option>
                    </select>
                  </div>
                  <div class="field">
                    <label>Scheduled Review Date</label>
                    <input type="date" id="mhold-date" value="${new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)}">
                  </div>
                  <div class="field full">
                    <label>Remarks</label>
                    <textarea id="mhold-remarks" rows="2"></textarea>
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button type="button" class="btn" data-act="close">Cancel</button>
                <button type="button" class="btn primary" id="btn-submit-hold" style="background:#f59e0b;border-color:#f59e0b">Place On Hold</button>
              </div>
            `);
            const sub = document.getElementById('btn-submit-hold');
            if (sub) {
              sub.onclick = () => {
                c.onHold = true;
                c.holdReason = document.getElementById('mhold-reason').value;
                c.holdReviewDate = document.getElementById('mhold-date').value;
                const rem = (document.getElementById('mhold-remarks').value || '').trim();
                TP.addAudit(c, p.name, 'Placed On Hold (Scheduled Review: ' + c.holdReviewDate + ')', c.holdReason + (rem ? ' — ' + rem : ''));
                TP.closeAll();
                TP.toast('Claim ' + c.id + ' placed on hold', 'alert');
                TP.route();
              };
            }
          };
        }

        // Action 4: Reassignment
        const btnMoreReassign = root.querySelector('[data-action="more-reassign"]');
        if (btnMoreReassign && !btnMoreReassign.disabled) {
          btnMoreReassign.onclick = () => {
            closeMoreMenu();
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#2563eb">${icon('refresh', 18)}</div>
                <h3>Request Claim Reassignment</h3>
                <button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field"><label>Current Handler</label><input type="text" readonly value="${esc(c.handler)}" style="background:var(--surface-2)"></div>
                  <div class="field">
                    <label>Reassign To</label>
                    <select id="mreassign-to">${TP.HANDLERS.filter(h => h !== c.handler).map(h => `<option value="${esc(h)}">${esc(h)}</option>`).join('')}</select>
                  </div>
                  <div class="field full">
                    <label>Reason</label>
                    <select id="mreassign-reason">
                      <option value="Workload balancing">Workload balancing</option>
                      <option value="Handler on leave / inactive">Handler on leave / inactive</option>
                      <option value="Jurisdiction change / transfer">Jurisdiction change / transfer</option>
                    </select>
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button type="button" class="btn" data-act="close">Cancel</button>
                <button type="button" class="btn primary" id="btn-submit-reassign">Confirm Reassignment</button>
              </div>
            `);
            const sub = document.getElementById('btn-submit-reassign');
            if (sub) {
              sub.onclick = () => {
                const prevH = c.handler;
                const newH = document.getElementById('mreassign-to').value;
                const reas = document.getElementById('mreassign-reason').value;
                c.handler = newH;
                TP.addAudit(c, p.name, 'Reassigned (' + prevH + ' -> ' + newH + ')', reas);
                TP.closeAll();
                TP.toast('Claim reassigned to ' + newH, 'check');
                TP.route();
              };
            }
          };
        }

        // Manager Action: Tag Event & Release Hold
        root.querySelectorAll('[data-action="more-release-hold"]').forEach(btn => {
          if (!btn.disabled) btn.onclick = () => {
            closeMoreMenu();
            c.onHold = false;
            c.holdHistory = c.holdHistory || [];
            c.holdHistory.unshift({ action: 'Released by Manager', date: new Date().toISOString().slice(0, 10), actor: p.user.name, remarks: 'Hold released from Claim 360' });
            TP.addAudit(c, p.user.name, 'Hold Released', 'Released by Claims Manager on Claim 360');
            TP.touch();
            TP.toast(`Hold released for ${c.id}`, 'check');
            TP.route();
          };
        });
        root.querySelectorAll('[data-action="more-tag-event"]').forEach(btn => {
          if (!btn.disabled) btn.onclick = () => {
            closeMoreMenu();
            TP.openModal(`
              <div class="modal-h"><h3>Tag Event (${esc(c.id)})</h3><button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 18)}</button></div>
              <div class="modal-b"><div class="form"><div class="field full"><label>Select Mass-Casualty / Catastrophe Event</label><select id="c360-evt-sel">${(TP.EVENTS || []).map(ev => `<option value="${esc(ev.id)}" ${c.eventTag === ev.id ? 'selected' : ''}>${esc(ev.id)} · ${esc(ev.title)}</option>`).join('')}</select></div></div></div>
              <div class="modal-f"><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="c360-evt-save">Save Event Tag</button></div>
            `);
            const sv = document.getElementById('c360-evt-save');
            if (sv) sv.onclick = () => {
              const eid = document.getElementById('c360-evt-sel').value;
              TP.tagClaimEvent(c, eid, p.user.name);
              TP.closeAll();
              TP.toast(`Tagged ${c.id} to ${eid}`, 'flag');
              TP.route();
            };
          };
        });

        // Action 5: Withdraw intimation
        const btnMoreWithdraw = root.querySelector('[data-action="more-withdraw"]');
        if (btnMoreWithdraw && !btnMoreWithdraw.disabled) {
          btnMoreWithdraw.onclick = () => {
            closeMoreMenu();
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#ef4444">${icon('x', 18)}</div>
                <h3>Withdraw Intimation (${esc(c.id)})</h3>
                <button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form"><div class="field full"><label>Reason</label>
                  <select id="mwith-reason">
                    <option value="Duplicate intimation created in error">Duplicate intimation created in error</option>
                    <option value="Caller withdrew intimation (no TP damage)">Caller withdrew intimation (no TP damage)</option>
                    <option value="Own Damage only, TP not involved">Own Damage only, TP not involved</option>
                  </select>
                </div></div>
              </div>
              <div class="modal-f">
                <button type="button" class="btn" data-act="close">Cancel</button>
                <button type="button" class="btn primary" id="btn-submit-withdraw-int" style="background:#ef4444;border-color:#ef4444">Confirm Withdrawal</button>
              </div>
            `);
            const sub = document.getElementById('btn-submit-withdraw-int');
            if (sub) {
              sub.onclick = () => {
                const reas = document.getElementById('mwith-reason').value;
                c.prevReserve = c.reserve; c.reserve = 0;
                c.closureData = { reason: 'After withdrawal', remarks: reas, date: TP.fmtDate(new Date()), by: p.name };
                const res = TP.setStatus(c, 'closed', p.name, 'Intimation withdrawn: ' + reas);
                if (res && res.ok === false) { TP.toast(res.reason, 'alert'); return; }
                TP.closeAll(); TP.toast('Intimation withdrawn and claim closed', 'check'); TP.route();
              };
            }
          };
        }

        // Action 6: Raise denial (#187–#189)
        const openDenialModal = () => {
          TP.openModal(`
            <div class="modal-h">
              <div class="ico-tile" style="--c:#ef4444">${icon('alert', 18)}</div>
              <h3>Raise Denial of Liability</h3>
              <button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
            </div>
            <div class="modal-b">
              <div class="form">
                <div class="field">
                  <label>Denial Reason <span style="color:#ef4444">*</span></label>
                  <select id="mdenial-reason">
                    <option value="No valid policy">No valid policy</option>
                    <option value="Vehicle not insured with us">Vehicle not insured with us</option>
                    <option value="Vehicle not involved">Vehicle not involved</option>
                    <option value="Fake claim">Fake claim</option>
                  </select>
                </div>
                <div class="field">
                  <label>Policy Clause <span style="color:#ef4444">*</span></label>
                  <input type="text" id="mdenial-clause" value="Section II - Liability to Third Parties, Clause 3(b)">
                </div>
                <div class="field full">
                  <label>Comments <span style="color:#ef4444">*</span></label>
                  <textarea id="mdenial-comments" rows="3" placeholder="Provide evidence supporting denial…"></textarea>
                </div>
              </div>
            </div>
            <div class="modal-f">
              <button type="button" class="btn" data-act="close">Cancel</button>
              <button type="button" class="btn primary" id="btn-submit-denial" style="background:#ef4444;border-color:#ef4444">Submit for Approval</button>
            </div>
          `);
          const sub = document.getElementById('btn-submit-denial');
          if (sub) {
            sub.onclick = () => {
              const reason = document.getElementById('mdenial-reason').value;
              const clause = (document.getElementById('mdenial-clause').value || '').trim();
              const comments = (document.getElementById('mdenial-comments').value || '').trim();
              if (!comments) { TP.toast('Please provide comments supporting denial', 'alert'); return; }
              c.denialDetails = { reason, clause, comments, approved: false, by: p.name, date: TP.fmtDate(new Date()) };
              TP.setStatus(c, 'pending_approval', p.name, 'Denial raised (' + reason + ', ' + clause + '): ' + comments);
              TP.closeAll(); TP.toast('Denial raised and sent to Pending Approval', 'alert'); TP.route();
            };
          }
        };
        root.querySelectorAll('[data-act="raise-denial"], [data-action="more-denial"]').forEach(btn => {
          if (!btn.disabled) btn.onclick = () => { closeMoreMenu(); openDenialModal(); };
        });

        const btnApproveDenial = root.querySelector('[data-act="approve-denial"]');
        if (btnApproveDenial) {
          btnApproveDenial.onclick = () => {
            c.denialDetails = c.denialDetails || {};
            c.denialDetails.approved = true;
            TP.setStatus(c, 'repudiated', p.name, 'Repudiation approved by ' + p.name, { approved: true });
            TP.toast('Claim ' + c.id + ' repudiation approved', 'check');
            TP.route();
          };
        }
        const btnApproveOffer = root.querySelector('[data-act="approve-offer"]');
        if (btnApproveOffer) {
          btnApproveOffer.onclick = () => {
            TP.setStatus(c, 'offer_made', p.name, 'Settlement offer approved by ' + p.name);
            TP.toast('Settlement offer approved', 'check');
            TP.route();
          };
        }

        // Action 7: Fraud Referral
        const openFraudModal = () => {
          TP.openModal(`
            <div class="modal-h">
              <div class="ico-tile" style="--c:#ef4444">${icon('shield', 18)}</div>
              <h3>Refer to Investigation Unit (Fraud Probe)</h3>
              <button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
            </div>
            <div class="modal-b">
              <div class="form">
                <div class="field">
                  <label>Category</label>
                  <select id="mfraud-cat">
                    <option value="Driver Substitution">Driver Substitution</option>
                    <option value="Staged Accident / Pre-existing Damage">Staged Accident / Pre-existing Damage</option>
                    <option value="Inflated Income / Bogus Documents">Inflated Income / Bogus Documents</option>
                  </select>
                </div>
                <div class="field"><label>Reference</label><input type="text" id="mfraud-ref" value="INV-FRD-2026-${Math.floor(1000 + Math.random() * 9000)}"></div>
                <div class="field full"><label>Indicators &amp; Reason</label><textarea id="mfraud-reason" rows="3"></textarea></div>
              </div>
            </div>
            <div class="modal-f">
              <button type="button" class="btn" data-act="close">Cancel</button>
              <button type="button" class="btn primary" id="btn-submit-fraud" style="background:#ef4444;border-color:#ef4444">Refer Claim</button>
            </div>
          `);
          const sub = document.getElementById('btn-submit-fraud');
          if (sub) {
            sub.onclick = () => {
              const reason = (document.getElementById('mfraud-reason').value || '').trim() || 'Suspicious claim indicators flagged';
              c.fraudTrigger = true;
              c.fraudReferral = Object.assign(c.fraudReferral || {}, { active: true, flag: 'Active Referral', category: document.getElementById('mfraud-cat').value, invRef: document.getElementById('mfraud-ref').value, reason, status: 'Referred to Investigation Unit' });
              TP.addAudit(c, p.name, 'Fraud Referral (' + c.fraudReferral.category + ')', reason);
              TP.closeAll(); TP.toast('Referred to Investigation Unit', 'alert'); TP.route();
            };
          }
        };
        const btnMoreFraud = root.querySelector('[data-action="more-fraud"]');
        if (btnMoreFraud && !btnMoreFraud.disabled) btnMoreFraud.onclick = () => { closeMoreMenu(); openFraudModal(); };
        const btnFraudInline = root.querySelector('#btn-open-fraud-referral');
        if (btnFraudInline) btnFraudInline.onclick = openFraudModal;

        // Action 8: Record Tribunal Withdrawal / Dismissal
        const btnMoreDism = root.querySelector('[data-action="more-dismissal"]');
        if (btnMoreDism && !btnMoreDism.disabled) {
          btnMoreDism.onclick = () => {
            closeMoreMenu();
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#2563eb">${icon('file', 18)}</div>
                <h3>Record Withdrawal / Dismissal Order</h3>
                <button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field"><label>Order Type</label>
                    <select id="mdism-type">
                      <option value="Dismissal for Default (s.166)">Dismissal for Default</option>
                      <option value="Dismissal on Merits">Dismissal on Merits</option>
                      <option value="Claimant Withdrawal">Claimant Withdrawal</option>
                    </select>
                  </div>
                  <div class="field"><label>Order Date</label><input type="date" id="mdism-date" value="${new Date().toISOString().slice(0, 10)}"></div>
                  <div class="field full"><label>Reference</label><input type="text" id="mdism-ref" placeholder="DISM/MACT/2026/042"></div>
                </div>
              </div>
              <div class="modal-f">
                <button type="button" class="btn" data-act="close">Cancel</button>
                <button type="button" class="btn primary" id="btn-submit-dismissal">Record Order</button>
              </div>
            `);
            const sub = document.getElementById('btn-submit-dismissal');
            if (sub) {
              sub.onclick = () => {
                const dt = document.getElementById('mdism-type').value;
                const dRef = (document.getElementById('mdism-ref').value || '').trim();
                TP.addAudit(c, p.name, 'Tribunal Order (' + dt + ')', dRef || 'Order recorded');
                TP.closeAll(); TP.toast('Order recorded', 'check');
              };
            }
          };
        }

        // Action 9: Close Claim Modal (#193–#197)
        const openCloseModal = () => {
          const chk = TP.closureChecklistStatus(c);
          TP.openModal(`
            <div class="modal-h">
              <div class="ico-tile" style="--c:#10b981">${icon('checkCircle', 18)}</div>
              <h3>Close Claim (${esc(c.id)})</h3>
              <button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
            </div>
            <div class="modal-b">
              ${!chk.canClose ? `<div style="margin-bottom:12px;padding:10px;background:rgba(239,68,68,0.08);border:1px solid #ef4444;border-radius:6px;font-size:12px"><b>Blocked:</b> ${esc(chk.blockers.join('; '))}</div>` : ''}
              <div class="form">
                <div class="field full">
                  <label>Closure Reason</label>
                  <select id="mclose-reason" ${!chk.canClose ? 'disabled' : ''}>
                    <option value="After award/settlement">After award/settlement</option>
                    <option value="After withdrawal">After withdrawal</option>
                    <option value="Dismissed petition">Dismissed petition</option>
                    <option value="Non-receipt of requirements">Non-receipt of requirements</option>
                  </select>
                </div>
                <div class="field full"><label>Remarks</label><textarea id="mclose-remarks" rows="2" ${!chk.canClose ? 'disabled' : ''}></textarea></div>
              </div>
            </div>
            <div class="modal-f">
              <button type="button" class="btn" data-act="close">Cancel</button>
              <button type="button" class="btn primary" id="btn-submit-closure" ${!chk.canClose ? 'disabled' : ''}>Execute Claim Closure</button>
            </div>
          `);
          const sub = document.getElementById('btn-submit-closure');
          if (sub && chk.canClose) {
            sub.onclick = () => {
              const reason = document.getElementById('mclose-reason').value;
              const remarks = (document.getElementById('mclose-remarks').value || '').trim() || reason;
              c.closureData = { reason, remarks, date: TP.fmtDate(new Date()), by: p.name };
              c.prevReserve = c.reserve; c.reserve = 0;
              TP.setStatus(c, 'closed', p.name, 'Claim closed: ' + reason);
              TP.closeAll(); TP.toast('Claim ' + c.id + ' closed. Reserve released to nil.', 'check'); TP.route();
            };
          }
        };
        root.querySelectorAll('[data-act="close-claim-modal"], [data-action="more-close"]').forEach(btn => {
          if (!btn.disabled) btn.onclick = () => { closeMoreMenu(); openCloseModal(); };
        });

        // Action 10: Reopen Claim Modal (#198–#200)
        const openReopenModal = () => {
          TP.openModal(`
            <div class="modal-h">
              <div class="ico-tile" style="--c:#8b5cf6">${icon('undo', 18)}</div>
              <h3>Reopen Claim (${esc(c.id)})</h3>
              <button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
            </div>
            <div class="modal-b">
              <div class="form">
                <div class="field"><label>Reason</label>
                  <select id="mreopen-reason">
                    <option value="Fresh petition">Fresh petition</option>
                    <option value="Restoration">Restoration</option>
                    <option value="Appeal outcome">Appeal outcome</option>
                    <option value="Execution">Execution</option>
                    <option value="Recovery">Recovery</option>
                  </select>
                </div>
                <div class="field"><label>Re-created Reserve (₹ Lakhs)</label><input type="number" step="0.5" id="mreopen-reserve" value="${c.prevReserve || 10.0}"></div>
                <div class="field full"><label>Remarks</label><textarea id="mreopen-remarks" rows="2"></textarea></div>
              </div>
            </div>
            <div class="modal-f">
              <button type="button" class="btn" data-act="close">Cancel</button>
              <button type="button" class="btn primary" id="btn-submit-reopen" style="background:#8b5cf6;border-color:#8b5cf6">Reopen &amp; Re-create Reserve</button>
            </div>
          `);
          const sub = document.getElementById('btn-submit-reopen');
          if (sub) {
            sub.onclick = () => {
              const reason = document.getElementById('mreopen-reason').value;
              const resAmt = parseFloat(document.getElementById('mreopen-reserve').value) || (c.prevReserve || 10.0);
              const remarks = (document.getElementById('mreopen-remarks').value || '').trim() || reason;
              c.reserve = resAmt;
              c.reserveHistory = c.reserveHistory || [];
              c.reserveHistory.unshift({ date: TP.fmtDate(new Date()), milestone: 'Claim Reopened (' + reason + ')', prevAmount: 0, revisedAmount: resAmt, change: resAmt, reason: remarks, updatedBy: p.name });
              TP.setStatus(c, 'reopened', p.name, 'Claim reopened: ' + reason);
              TP.closeAll(); TP.toast('Claim reopened with ₹' + resAmt.toFixed(2) + 'L reserve', 'check'); TP.route();
            };
          }
        };
        root.querySelectorAll('[data-act="reopen-claim-modal"], [data-action="more-reopen"]').forEach(btn => {
          if (!btn.disabled) btn.onclick = () => { closeMoreMenu(); openReopenModal(); };
        });

        // Inline Checklist Action Modals
        const btnConfInv = root.querySelector('#btn-confirm-investigator-app');
        if (btnConfInv) {
          btnConfInv.onclick = () => {
            c.investigatorAppointment = c.investigatorAppointment || {};
            c.investigatorAppointment.confirmed = true;
            c.investigatorAppointment.status = 'Confirmed';
            TP.addAudit(c, p.name, 'Investigator Appointment Confirmed', c.investigatorAppointment.agency || 'Southern Motor Investigations');
            TP.toast('Investigator appointment confirmed. Liability assessment unlocked.', 'check');
            TP.route();
          };
        }

        const btnLogInv = root.querySelector('#btn-log-inv-finding');
        if (btnLogInv) {
          btnLogInv.onclick = () => {
            c.invReportReceived = true;
            TP.addAudit(c, p.name, 'Investigation Report Recorded', inv.investigator.name + ' uploaded field verification findings.');
            TP.toast('Investigation report recorded', 'check');
            refreshPane('step');
          };
        }

        const btnEditVic = root.querySelector('#btn-edit-victim');
        if (btnEditVic) {
          btnEditVic.onclick = () => {
            TP.openModal(`
              <div class="modal-h"><div class="ico-tile" style="--c:#2563eb">${icon('edit', 18)}</div><h3>Edit Victim / Claimant Particulars</h3><button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button></div>
              <div class="modal-b"><div class="form">
                <div class="field"><label for="mvic-name">Full Name</label><input type="text" id="mvic-name" value="${esc(c.claimant)}"></div>
                <div class="field"><label for="mvic-age">Age</label><input type="number" id="mvic-age" value="${c.age || ''}" placeholder="Not captured"></div>
                <div class="field"><label for="mvic-gender">Gender</label><select id="mvic-gender"><option value="Male" ${c.gender === 'Male' ? 'selected' : ''}>Male</option><option value="Female" ${c.gender === 'Female' ? 'selected' : ''}>Female</option><option value="Other" ${c.gender === 'Other' ? 'selected' : ''}>Other</option></select></div>
                <div class="field"><label for="mvic-occ">Occupation</label><input type="text" id="mvic-occ" value="${esc(c.occupation || '')}" placeholder="Not captured"></div>
                <div class="field"><label for="mvic-inc">Monthly Income (₹)</label><input type="number" id="mvic-inc" value="${c.monthlyIncome || ''}" placeholder="Not captured"></div>
                <div class="field"><label for="mvic-adv">Legal Counsel</label><input type="text" id="mvic-adv" value="${esc(c.advocate || '')}" placeholder="Not captured"></div>
              </div></div>
              <div class="modal-f"><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="btn-save-victim">Save</button></div>
            `);
            document.getElementById('btn-save-victim').onclick = () => {
              c.claimant = (document.getElementById('mvic-name').value || '').trim() || c.claimant;
              const ageVal = parseInt(document.getElementById('mvic-age').value, 10);
              if (ageVal) c.age = ageVal;
              c.gender = document.getElementById('mvic-gender').value;
              c.occupation = (document.getElementById('mvic-occ').value || '').trim() || null;
              const incVal = parseFloat(document.getElementById('mvic-inc').value);
              c.monthlyIncome = incVal > 0 ? incVal : null;
              c.advocate = (document.getElementById('mvic-adv').value || '').trim() || null;
              TP.closeAll(); TP.toast('Victim particulars updated', 'check'); refreshPane('step');
            };
          };
        }

        const btnEditDri = root.querySelector('#btn-edit-driver');
        if (btnEditDri) {
          btnEditDri.onclick = () => {
            TP.openModal(`
              <div class="modal-h"><div class="ico-tile" style="--c:#2563eb">${icon('edit', 18)}</div><h3>Edit Driver Particulars</h3><button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button></div>
              <div class="modal-b"><div class="form">
                <div class="field"><label for="mdri-name">Driver Name</label><input type="text" id="mdri-name" value="${esc(c.driver || '')}" placeholder="Not captured"></div>
                <div class="field"><label for="mdri-dl">DL Number</label><input type="text" id="mdri-dl" value="${esc(c.driverDl || '')}" placeholder="Not captured"></div>
                <div class="field full"><label for="mdri-rel">Relationship with Insured</label>
                  <select id="mdri-rel">
                    <option value="">Not captured</option>
                    <option value="Paid Professional Driver" ${c.driverRelationship === 'Paid Professional Driver' ? 'selected' : ''}>Paid Professional Driver</option>
                    <option value="Insured Self" ${c.driverRelationship === 'Insured Self' ? 'selected' : ''}>Insured Self</option>
                    <option value="Family Member / Dependant" ${c.driverRelationship === 'Family Member / Dependant' ? 'selected' : ''}>Family Member / Dependant</option>
                    <option value="Unauthorized Person" ${c.driverRelationship === 'Unauthorized Person' ? 'selected' : ''}>Unauthorized Person</option>
                  </select>
                </div>
              </div></div>
              <div class="modal-f"><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="btn-save-driver">Save</button></div>
            `);
            document.getElementById('btn-save-driver').onclick = () => {
              c.driver = (document.getElementById('mdri-name').value || '').trim() || null;
              c.driverDl = (document.getElementById('mdri-dl').value || '').trim() || null;
              c.driverRelationship = document.getElementById('mdri-rel').value || null;
              TP.closeAll(); TP.toast('Driver details updated', 'check'); refreshPane('step');
            };
          };
        }

        const btnEditFir = root.querySelector('#btn-edit-acc-fir');
        if (btnEditFir) {
          btnEditFir.onclick = () => {
            TP.openModal(`
              <div class="modal-h"><div class="ico-tile" style="--c:#2563eb">${icon('edit', 18)}</div><h3>Update FIR &amp; Police Station</h3><button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button></div>
              <div class="modal-b"><div class="form">
                <div class="field"><label for="mfir-no">FIR Number</label><input type="text" id="mfir-no" value="${esc(c.firNo || '')}" placeholder="Not captured"></div>
                <div class="field"><label for="mfir-ps">Police Station</label><input type="text" id="mfir-ps" value="${esc(c.ps || '')}" placeholder="Not captured"></div>
              </div></div>
              <div class="modal-f"><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="btn-save-fir">Save</button></div>
            `);
            document.getElementById('btn-save-fir').onclick = () => {
              c.firNo = (document.getElementById('mfir-no').value || '').trim() || null;
              c.ps = (document.getElementById('mfir-ps').value || '').trim() || null;
              TP.closeAll(); TP.toast('FIR details updated', 'check'); refreshPane('step');
            };
          };
        }

        const btnEditInj = root.querySelector('#btn-edit-injury');
        if (btnEditInj) {
          btnEditInj.onclick = () => {
            const curHeirs = (c.legalHeirs || []).map(h => `${h.name}:${h.rel}`).join(', ');
            TP.openModal(`
              <div class="modal-h"><div class="ico-tile" style="--c:#2563eb">${icon('edit', 18)}</div><h3>${c.loss === 'Death' ? 'Edit Legal Heirs & Hospital' : 'Edit Injury & Hospital Details'}</h3><button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button></div>
              <div class="modal-b"><div class="form">
                <div class="field"><label for="minj-nat">Nature of Injury / Loss</label><input type="text" id="minj-nat" value="${esc(parEx.injury.nature || '')}"></div>
                <div class="field"><label for="minj-hosp">Hospital</label><input type="text" id="minj-hosp" value="${esc(c.hospital || parEx.injury.hospital || '')}" placeholder="Not captured"></div>
                ${c.loss === 'Death' ? `<div class="field full"><label for="minj-heirs">Legal Heirs (Name:Relation, comma-separated)</label><input type="text" id="minj-heirs" value="${esc(curHeirs)}" placeholder="e.g. K. Meena:Spouse, R. Arun:Son"></div>` : ''}
              </div></div>
              <div class="modal-f"><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="btn-save-inj">Save</button></div>
            `);
            document.getElementById('btn-save-inj').onclick = () => {
              const hospVal = (document.getElementById('minj-hosp').value || '').trim() || null;
              c.hospital = hospVal;
              c.injuryData = Object.assign({}, parEx.injury, { nature: document.getElementById('minj-nat').value || parEx.injury.nature, hospital: hospVal });
              const heirsEl = document.getElementById('minj-heirs');
              if (heirsEl) {
                const rawH = heirsEl.value.trim();
                c.legalHeirs = rawH ? rawH.split(',').map(p => p.trim()).filter(Boolean).map(p => { const [n, r] = p.split(':'); return { name: (n || '').trim(), rel: (r || 'Dependant').trim() }; }) : [];
              }
              TP.closeAll(); TP.toast('Saved successfully', 'check'); refreshPane('step');
            };
          };
        }

        const btnEditTppd = root.querySelector('#btn-edit-tppd-parties');
        if (btnEditTppd) {
          btnEditTppd.onclick = () => {
            TP.openModal(`
              <div class="modal-h"><div class="ico-tile" style="--c:#2563eb">${icon('edit', 18)}</div><h3>Edit TPPD Property Details</h3><button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button></div>
              <div class="modal-b"><div class="form">
                <div class="field"><label>Damaged Property / Vehicle</label><input type="text" id="mtpp-prop" value="${esc(parEx.tppd.property || '')}"></div>
                <div class="field"><label>Claimed Amount</label><input type="text" id="mtpp-amt" value="${esc(parEx.tppd.claimedAmount || '')}"></div>
              </div></div>
              <div class="modal-f"><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="btn-save-tppd-parties">Save</button></div>
            `);
            document.getElementById('btn-save-tppd-parties').onclick = () => {
              c.tppdDetails = Object.assign({}, parEx.tppd, { property: document.getElementById('mtpp-prop').value || null, claimedAmount: document.getElementById('mtpp-amt').value || null });
              TP.closeAll(); TP.toast('TPPD details saved', 'check'); refreshPane('step');
            };
          };
        }

        const btnAdmit = root.querySelector('#btn-set-liab-admit');
        const btnContest = root.querySelector('#btn-set-liab-contest');
        const btnPandr = root.querySelector('#btn-set-liab-pandr');
        if (btnAdmit && !btnAdmit.disabled) btnAdmit.onclick = () => { c.liabilityDecision = 'Admit'; TP.addAudit(c, p.name, 'Liability Decision Updated', 'Admit'); TP.toast('Liability set to Admit', 'check'); refreshPane('step'); };
        if (btnContest && !btnContest.disabled) btnContest.onclick = () => { c.liabilityDecision = 'Contest'; TP.addAudit(c, p.name, 'Liability Decision Updated', 'Contest'); TP.toast('Liability set to Contest', 'alert'); refreshPane('step'); };
        if (btnPandr && !btnPandr.disabled) btnPandr.onclick = () => { c.liabilityDecision = 'Contest with pay-and-recover'; TP.addAudit(c, p.name, 'Liability Decision Updated', 'Contest with pay-and-recover'); TP.toast('Pay & Recover enabled', 'shield'); refreshPane('step'); };

        // Convert Route & FastDAR Offer modals
        const btnConvRoute = root.querySelector('#btn-convert-route-modal');
        if (btnConvRoute) {
          btnConvRoute.onclick = () => {
            TP.openModal(`
              <div class="modal-h"><div class="ico-tile" style="--c:#2563eb">${icon('refresh', 18)}</div><h3>Change Settlement Route</h3><button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button></div>
              <div class="modal-b"><div class="form"><div class="field full"><label>Select Route</label>
                <select id="mconv-route">
                  <option value="FastDAR Settlement Route">FastDAR Settlement Route</option>
                  <option value="Normal MACT Contest Route">Normal MACT Contest Route</option>
                  <option value="Lok Adalat / Compromise Track">Lok Adalat / Compromise Track</option>
                </select>
              </div></div></div>
              <div class="modal-f"><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="btn-sub-route">Update Route</button></div>
            `);
            document.getElementById('btn-sub-route').onclick = () => {
              c.fastDarConversion.currentRoute = document.getElementById('mconv-route').value;
              TP.addAudit(c, p.name, 'Settlement Route Updated', c.fastDarConversion.currentRoute);
              TP.closeAll(); TP.toast('Route updated to ' + c.fastDarConversion.currentRoute, 'check'); refreshPane('step');
            };
          };
        }

        const btnRecResp = root.querySelector('#btn-record-claimant-resp');
        if (btnRecResp) {
          btnRecResp.onclick = () => {
            const nxt = c.preLitigationOffer.claimantResponse === 'Accepted' ? 'Pending' : 'Accepted';
            c.preLitigationOffer.claimantResponse = nxt;
            TP.toast('Claimant response updated: ' + nxt, 'check');
            refreshPane('step');
          };
        }

        const btnMarkInt = root.querySelector('#btn-mark-interim-paid');
        if (btnMarkInt) {
          btnMarkInt.onclick = () => {
            c.interimCompensation.paymentStatus = 'Paid';
            TP.toast('Interim deposit marked Paid', 'check');
            refreshPane('step');
          };
        }

        const btnEditTppdDirect = root.querySelector('#btn-edit-tppd-direct');
        if (btnEditTppdDirect) {
          btnEditTppdDirect.onclick = () => {
            c.tppdDirectSettlement.docStatus = 'Verified & Executed';
            TP.toast('TPPD direct settlement marked Verified & Executed', 'check');
            refreshPane('step');
          };
        }

        const btnUpdAppeal = root.querySelector('#btn-update-appeal-details');
        if (btnUpdAppeal) {
          btnUpdAppeal.onclick = () => {
            c.appealManagement.paymentStatus = 'Supplementary Deposit Verified';
            TP.toast('Appeal / Award compliance status updated', 'check');
            refreshPane('step');
          };
        }

        // Documents handlers
        const btnOpenDocUp = root.querySelector('#btn-open-upload-doc');
        if (btnOpenDocUp && !btnOpenDocUp.disabled) btnOpenDocUp.onclick = () => openUploadDocModal();
        root.querySelectorAll('[data-req-cat]').forEach(btn => {
          if (!btn.disabled) btn.onclick = () => openUploadDocModal(btn.dataset.reqCat);
        });

        root.querySelectorAll('[data-action="mark-unreadable"]').forEach(btn => {
          btn.onclick = () => {
            const target = (c.allDocuments || []).find(d => d.id === btn.dataset.docId);
            if (target) { target.status = 'Unreadable / Defective'; TP.toast('Marked unreadable', 'alert'); refreshPane('documents'); }
          };
        });
        root.querySelectorAll('[data-action="verify-doc"]').forEach(btn => {
          btn.onclick = () => {
            const target = (c.allDocuments || []).find(d => d.id === btn.dataset.docId);
            if (target) { target.status = 'Verified'; target.verifiedBy = p.user.name; TP.toast('Document verified', 'check'); refreshPane('documents'); }
          };
        });
        root.querySelectorAll('[data-action="view-annotate"]').forEach(btn => {
          btn.onclick = () => {
            const d = (c.allDocuments || []).find(x => x.id === btn.dataset.docId) || (c.allDocuments || [])[0];
            if (!d) return;
            selectedDocCat = 'All';
            selectedDocId = d.id;
            docsPanelOpen = true;
            renderSidePanels();
          };
        });

        // Reserve & payments handlers
        const btnOpenRev = root.querySelector('#btn-open-reserve-revision');
        if (btnOpenRev) {
          btnOpenRev.onclick = () => {
            TP.openModal(`
              <div class="modal-h"><div class="ico-tile" style="--c:#2563eb">${icon('sliders', 18)}</div><h3>Revise Reserve (${esc(c.id)})</h3><button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button></div>
              <div class="modal-b"><div class="form">
                <div class="field"><label>Milestone</label><select id="mrev-milestone"><option value="DAR Received">DAR Received</option><option value="Petition Received">Petition Received</option><option value="Assessment Review">Assessment Review</option><option value="Award Pronounced">Award Pronounced</option></select></div>
                <div class="field"><label>Revised Amount (₹ Lakhs)</label><input type="number" step="0.25" id="mrev-amt" value="${Number(c.reserve).toFixed(2)}"></div>
                <div class="field full"><label>Reason</label><textarea id="mrev-reason" rows="2"></textarea></div>
              </div></div>
              <div class="modal-f"><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="btn-submit-rev">Save Revision</button></div>
            `);
            document.getElementById('btn-submit-rev').onclick = () => {
              const milestone = document.getElementById('mrev-milestone').value;
              const newAmt = parseFloat(document.getElementById('mrev-amt').value) || c.reserve;
              const reason = (document.getElementById('mrev-reason').value || '').trim() || milestone;
              c.reserveHistory = c.reserveHistory || [];
              c.reserveHistory.unshift({ date: TP.fmtDate(new Date()), milestone, prevAmount: c.reserve, revisedAmount: newAmt, change: +(newAmt - c.reserve).toFixed(2), reason, actor: p.name });
              c.prevReserve = c.reserve; c.reserve = newAmt;
              TP.addAudit(c, p.name, 'Reserve Revised to ₹' + newAmt.toFixed(2) + ' L', reason);
              TP.closeAll(); TP.toast('Reserve updated', 'check'); TP.route();
            };
          };
        }

        const btnRecalcInt = root.querySelector('#btn-recalc-interest');
        if (btnRecalcInt) {
          btnRecalcInt.onclick = () => {
            c.accruedInterest = +(c.reserve * 0.075).toFixed(2);
            TP.toast('Interest recalculated: ₹ ' + c.accruedInterest.toFixed(2) + ' L', 'check');
            refreshPane('financial');
          };
        }

        const btnAddBene = root.querySelector('#btn-add-beneficiary');
        if (btnAddBene) {
          btnAddBene.onclick = () => {
            TP.openModal(`
              <div class="modal-h"><div class="ico-tile" style="--c:#2563eb">${icon('plus', 18)}</div><h3>Add Payee Beneficiary</h3><button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button></div>
              <div class="modal-b"><div class="form">
                <div class="field"><label>Payee Type</label><select id="mbene-type"><option value="Claimant">Claimant</option><option value="Legal Heirs">Legal Heirs</option><option value="Tribunal">Tribunal</option></select></div>
                <div class="field"><label>Name</label><input type="text" id="mbene-name" placeholder="Beneficiary name"></div>
                <div class="field"><label>Share %</label><input type="number" id="mbene-share" value="100"></div>
                <div class="field"><label>IFSC</label><input type="text" id="mbene-ifsc" value="SBIN0001420"></div>
              </div></div>
              <div class="modal-f"><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="btn-submit-bene">Add Payee</button></div>
            `);
            document.getElementById('btn-submit-bene').onclick = () => {
              const name = (document.getElementById('mbene-name').value || '').trim() || 'Beneficiary';
              c.beneficiaries = c.beneficiaries || [];
              c.beneficiaries.push({ id: 'BEN-' + (c.beneficiaries.length + 1), payeeType: document.getElementById('mbene-type').value, name, relation: 'Payee', sharePct: parseFloat(document.getElementById('mbene-share').value) || 100, bankName: 'State Bank of India', accNo: '••••••••' + Math.floor(1000 + Math.random() * 9000), ifsc: document.getElementById('mbene-ifsc').value || 'SBIN0001420', status: 'Verified' });
              TP.closeAll(); TP.toast('Beneficiary added', 'check'); refreshPane('financial');
            };
          };
        }

        const btnUpDisch = root.querySelector('#btn-upload-discharge-doc');
        if (btnUpDisch) {
          btnUpDisch.onclick = () => {
            c.dischargeRecords = c.dischargeRecords || [];
            c.dischargeRecords.unshift({ id: 'DISC-' + Date.now().toString().slice(-4), docType: 'Discharge Voucher', signedDate: TP.fmtDate(new Date()), amount: '₹ ' + Number(c.reserve).toFixed(2) + ' L', docName: 'Discharge_Voucher_Signed.pdf', verificationStatus: 'Verified', verifiedBy: p.user.name });
            c.awardSatisfactionFiled = true;
            TP.toast('Discharge voucher uploaded & verified', 'check');
            refreshPane(tab);
          };
        }

        // Communication handlers
        const btnSendComm = root.querySelector('#btn-send-claimant-comm');
        if (btnSendComm) {
          btnSendComm.onclick = () => {
            const type = (root.querySelector('#comm-type') || {}).value || 'Requirement Letter';
            const channel = (root.querySelector('#comm-channel') || {}).value || 'Registered Post AD & Email';
            const content = (root.querySelector('#comm-preview-box') || {}).value || '';
            c.claimantCommunications = c.claimantCommunications || [];
            c.claimantCommunications.unshift({
              id: 'COMM-' + String(c.claimantCommunications.length + 1).padStart(2, '0'),
              type, recipient: c.claimant, contact: c.mobileNo || 'Registered contact',
              channel, sentDate: TP.fmtDate(new Date()), status: 'Dispatched',
              template: type, letterContent: content
            });
            TP.addAudit(c, p.name, 'Communication Sent (' + type + ')', channel);
            TP.toast(type + ' dispatched to ' + c.claimant, 'check');
            refreshPane('communication');
          };
        }

        root.querySelectorAll('[data-action="view-comm"]').forEach(btn => {
          btn.onclick = () => {
            const cc = (c.claimantCommunications || []).find(x => x.id === btn.dataset.commId);
            if (!cc) return;
            TP.openModal(`
              <div class="modal-h"><div class="ico-tile" style="--c:#2563eb">${icon('mail', 18)}</div><h3>${esc(cc.type)} (${esc(cc.sentDate)})</h3><button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button></div>
              <div class="modal-b"><pre style="white-space:pre-wrap;font-size:12px;margin:0;font-family:var(--font-mono, monospace)">${esc(cc.letterContent || cc.template)}</pre></div>
              <div class="modal-f"><button type="button" class="btn primary" data-act="close">Close</button></div>
            `);
          };
        });
      };

      bind();
      bindSidePanels();
      setTimeout(updateClaim360ScrollHeight, 0);
      if (TP._claim360Resize) window.removeEventListener('resize', TP._claim360Resize);
      TP._claim360Resize = updateClaim360ScrollHeight;
      window.addEventListener('resize', TP._claim360Resize);
    };

    return { html, after, railHtml };
  };
})();
