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
      const chkLen = val.length;
      return notesLen + tlLen + chkLen;
    };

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
      const injuryTxt = c.loss === 'TP Property Damage'
        ? (parEx.tppd.property || 'Third-party vehicle / property') + ' · ' + (parEx.tppd.claimedAmount || ('Assessed ₹' + (c.tppdDirectSettlement?.assessedAmt || 38500).toLocaleString('en-IN')))
        : `${parEx.injury.nature}${parEx.injury.hospital ? ' · ' + parEx.injury.hospital : ''}${parEx.injury.disabilityClaimed ? ' · ' + parEx.injury.disabilityClaimed : ''}`;

      return `
        <div class="c360-info-panel" id="claim-info-panel" style="display:${infoExpanded ? 'block' : 'none'}">
          <div class="c360-info-grid">
            <div class="c360-info-card">
              <h5>Policy Details (#17, #20)</h5>
              <div class="c360-kv"><span>Policy No.</span><span class="mono">${esc(c.policy)}</span></div>
              <div class="c360-kv"><span>Cover Type</span><span>${esc(pol.coverType)}</span></div>
              <div class="c360-kv"><span>Policy Period</span><span>${esc(pol.period)}</span></div>
              <div class="c360-kv"><span>Premium / 64VB</span><span>${esc(c.status === 'nbnr' ? 'Pending / No 64VB Confirmation' : pol.premiumStatus)}</span></div>
              <div class="c360-kv"><span>TPPD Limit</span><span>${esc(pol.tppdLimit)}</span></div>
              <div class="c360-kv"><span>Endorsements</span><span>${esc(pol.endorsements)}</span></div>
              <div class="c360-kv"><span>Legal Liability / PA</span><span>${esc(pol.legalLiability)} · ${esc(pol.paCovers)}</span></div>
            </div>

            <div class="c360-info-card">
              <h5>Vehicle (#21) &amp; Accident</h5>
              <div class="c360-kv"><span>Insured Vehicle</span><span class="mono">${esc(c.vehicle)}</span></div>
              <div class="c360-kv"><span>Chassis / Engine</span><span class="mono">${esc(c.chassisNo || '—')} / ${esc(c.engineNo || '—')}</span></div>
              <div class="c360-kv"><span>Accident Date</span><span>${TP.fmtDate(c.accDate)}</span></div>
              <div class="c360-kv"><span>Place &amp; State</span><span>${esc(c.city)}, ${esc(c.st)}</span></div>
              <div class="c360-kv"><span>Police Station</span><span>${esc(c.ps)}</span></div>
              <div class="c360-kv"><span>FIR Reference</span><span class="mono">${esc(c.firNo)}</span></div>
              <div class="c360-kv"><span>DAR Compliance</span><span>${esc(c.darReview ? c.darReview.status : ((acc.policeDocs.find(x => x.code === 'dar') || {}).status || 'Pending'))}</span></div>
            </div>

            <div class="c360-info-card">
              <h5>Insured, Driver &amp; Victim</h5>
              <div class="c360-kv"><span>Insured Owner</span><span>${esc(c.insured)}</span></div>
              <div class="c360-kv"><span>Driver / DL Status</span><span>${esc(c.driver || 'Pending confirmation')} · ${esc(c.driverDl || 'Check pending')}</span></div>
              <div class="c360-kv"><span>Victim / Claimant</span><span>${esc(c.claimant)} (${c.age}y, ${esc(c.gender)})</span></div>
              <div class="c360-kv"><span>Contact</span><span class="mono">${esc(c.mobileNo || '—')}</span></div>
              <div class="c360-kv"><span>${c.loss === 'TP Property Damage' ? 'TPPD Summary' : 'Injury Summary'}</span><span>${esc(injuryTxt)}</span></div>
              <div class="c360-kv"><span>Handler</span><span>${esc(c.handler || p.user.name)}</span></div>
              <div class="c360-kv"><span>Designated Officer (#71)</span><span>${esc(c.designatedOfficer ? c.designatedOfficer.name : 'R. Narayanan')}</span></div>
            </div>

            <div class="c360-info-card">
              <h5>Classification &amp; Links (#29–#31, #34)</h5>
              <div class="c360-kv"><span>Claim Category</span><span>${esc(cls.category)}</span></div>
              <div class="c360-kv"><span>EC Act 1923 Flag</span><span>${esc(cls.ecAct)}</span></div>
              <div class="c360-kv"><span>Value Band (#34)</span><span>${esc(cls.valueBand)}</span></div>
              <div class="c360-kv"><span>Event Ref (#29)</span><span>${esc(evt.eventRef)}</span></div>
              <div class="c360-kv"><span>Linked OD Claim (#31)</span><span>${esc(evt.odClaim.no)} (${esc(evt.odClaim.status)})</span></div>
              <div class="c360-kv"><span>Tribunal Court</span><span>${esc(c.court || 'MACT Jurisdictional Bench')}</span></div>
            </div>

            <div class="c360-info-card" style="grid-column:span 2">
              <h5>AI &amp; Claim Summary with Missing Information (#239)</h5>
              <p style="margin:0 0 6px;color:var(--text);line-height:1.45">${esc(ai.summary)}</p>
              <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
                <span style="font-weight:600;color:#b45309">Missing info:</span>
                ${ai.missing.map(m => `<span class="chip amber" style="font-size:10.5px">${esc(m)}</span>`).join('')}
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

      // Step 1: Intake & Validation
      if (stepIdx === 0) {
        const policyValidOk = c.status !== 'nbnr' && val.filter(v => v.status !== 'Pass').length === 0;
        const rows = [
          {
            title: 'FNOL & Claimant Intimation Recorded',
            detail: `${c.type} (${c.loss}) intimated on ${TP.fmtDate(c.regDate)} · Claimant: ${c.claimant}`,
            done: true,
            actionHtml: `<button type="button" class="btn sm" id="btn-edit-victim">${icon('edit', 12)} Edit Victim</button>`
          },
          {
            title: 'Policy Coverage & 64VB Premium Verification',
            detail: c.status === 'nbnr'
              ? `Policy ${c.policy} flagged NBNR — benefit & 64VB confirmation required`
              : `${c.policy} · ${ovEx.policy.premiumStatus} (${val.filter(v => v.status === 'Pass').length}/${val.length} checks passed)`,
            done: policyValidOk,
            ico: c.status === 'nbnr' ? 'alert' : 'clock',
            icoCls: c.status === 'nbnr' ? 'warn' : (policyValidOk ? 'done' : 'pend'),
            actionHtml: `<button type="button" class="btn sm" data-open-activity="checks">${icon('shield', 12)} View Checks</button>`
          },
          {
            title: 'Insured Driver & Vehicle Particulars Confirmed (#21)',
            detail: `Vehicle ${c.vehicle} · Driver: ${c.driver || 'Unconfirmed'} · DL: ${c.driverDl || 'Verification pending'}`,
            done: !!(c.driver && c.driver !== '—'),
            actionHtml: `<button type="button" class="btn sm" id="btn-edit-driver">${icon('edit', 12)} Edit Driver</button>`
          },
          {
            title: 'Accident Location, Police FIR & DAR Mapping',
            detail: `${c.city}, ${c.st} · ${c.ps} · ${c.firNo} · DAR: ${c.darReview ? c.darReview.ref : ((acc.policeDocs.find(x => x.code === 'dar') || {}).status || 'Pending')}`,
            done: !!(c.firNo && c.firNo !== 'FIR pending'),
            actionHtml: `<button type="button" class="btn sm" id="btn-edit-acc-fir">${icon('edit', 12)} Update FIR</button>`
          },
          {
            title: c.loss === 'TP Property Damage' ? 'TP Property Damage Details Recorded' : 'Victim Injury / MLC & Legal Heir Details',
            detail: c.loss === 'TP Property Damage'
              ? `${parEx.tppd.property || 'Third-party vehicle / property'} · Claimed: ${parEx.tppd.claimedAmount || 'Pending estimate'}`
              : `${parEx.injury.nature} · Hospital: ${parEx.injury.hospital || 'Pending update'}`,
            done: c.loss === 'TP Property Damage' ? !!parEx.tppd.property : !!parEx.injury.nature,
            actionHtml: c.loss === 'TP Property Damage'
              ? `<button type="button" class="btn sm" id="btn-edit-tppd-parties">${icon('edit', 12)} Edit TPPD</button>`
              : `<button type="button" class="btn sm" id="btn-edit-injury">${icon('edit', 12)} Edit Injury</button>`
          }
        ];
        return renderChecklistSection('1. Intake & Policy Validation', rows);
      }

      // Step 2: Investigation
      if (stepIdx === 1) {
        const invApp = c.investigatorAppointment || {};
        const invConfirmed = !!invApp.confirmed;
        const fraudActive = !!(c.fraudReferral && c.fraudReferral.active);
        const rows = [
          {
            title: 'Investigator Assignment & Auto-Referral (#73, #110)',
            detail: `${inv.investigator.name} (${invApp.agency || inv.investigator.appointed}) · Appointment: ${invConfirmed ? 'Confirmed' : 'Pending confirmation'}`,
            done: invConfirmed,
            actionHtml: !invConfirmed
              ? `<button type="button" class="btn sm primary" id="btn-confirm-investigator-app">${icon('check', 12)} Confirm Appointment</button>`
              : `<span class="chip green" style="font-size:10.5px">Confirmed</span>`
          },
          {
            title: 'Spot Visit, Site Panchnama & Casualty Verification',
            detail: `Accident site ${c.city} · ${inv.report.summary}`,
            done: activeStepIdx > 1 || !!c.invReportReceived,
            actionHtml: `<button type="button" class="btn sm" id="btn-log-inv-finding">${icon('edit', 12)} Record Report</button>`
          },
          {
            title: 'DL Validity, Permit & Charge Sheet Verification',
            detail: `DL Check: ${c.driverDl ? 'Verified (' + c.driverDl + ')' : 'Pending'} · Chargesheet: ${c.firNo} (${c.ps})`,
            done: activeStepIdx > 1 || !!c.invDlVerified
          },
          {
            title: 'Fraud & Red-Flag Screening (#203)',
            detail: fraudActive
              ? `Active Referral (${c.fraudReferral.category}) · Ref: ${c.fraudReferral.invRef}`
              : 'No fraud indicators flagged during initial screening',
            done: !fraudActive || activeStepIdx > 1,
            ico: fraudActive ? 'alert' : 'check',
            icoCls: fraudActive ? 'warn' : 'done',
            actionHtml: `<button type="button" class="btn sm" id="btn-open-fraud-referral">${icon('shield', 12)} ${fraudActive ? 'Update Fraud Ref' : 'Refer Fraud'}</button>`
          }
        ];
        return renderChecklistSection('2. Field Investigation & Verification', rows);
      }

      // Step 3: Assessment
      if (stepIdx === 2) {
        const hasLiabilityDone = ['quantum_assessment', 'pending_approval', 'offer_made'].includes(c.status) || activeStepIdx > 2;
        const hasQuantumDone = ['pending_approval', 'offer_made'].includes(c.status) || activeStepIdx > 2;
        const hasApprovalDone = c.status === 'offer_made' || activeStepIdx > 2;
        const rows = [
          {
            title: 'Liability & Contributory Negligence Apportionment',
            detail: `Decision: ${lia.decision} · Negligence split: ${lia.neg}% insured / ${100 - lia.neg}% third party`,
            done: hasLiabilityDone,
            actionHtml: `
              <button type="button" class="btn sm" id="btn-set-liab-admit">Admit</button>
              <button type="button" class="btn sm" id="btn-set-liab-contest">Contest</button>
              <button type="button" class="btn sm" id="btn-set-liab-pandr">Pay &amp; Recover</button>
            `
          },
          {
            title: 'Statutory Quantum & Compensation Calculation',
            detail: `Recommended offer band: ₹${(lia.recommendation.min / 100000).toFixed(2)}L – ₹${(lia.recommendation.max / 100000).toFixed(2)}L (Rec: ₹${(lia.recommendation.rec / 100000).toFixed(2)}L) · Reserve: ₹${Number(c.reserve).toFixed(2)}L`,
            done: hasQuantumDone,
            actionHtml: `<button type="button" class="btn sm" id="btn-open-reserve-revision">${icon('sliders', 12)} Revise Reserve</button>`
          },
          {
            title: 'DoA Review & Approval Sign-off',
            detail: c.denialDetails && c.denialDetails.reason
              ? `Denial submission (${c.denialDetails.reason}) — ${c.status === 'pending_approval' ? 'Pending Approver Sign-off' : 'Reviewed'}`
              : (hasApprovalDone ? 'Settlement assessment approved within DoA authority' : 'Awaiting Claims Approver authorization'),
            done: hasApprovalDone
          },
          {
            title: 'Pre-Litigation / FastDAR Offer Evaluation',
            detail: c.status === 'offer_made' || activeStepIdx > 2
              ? `Offer dispatched: ₹${c.preLitigationOffer.offerAmount} L · Claimant response: ${c.preLitigationOffer.claimantResponse}`
              : 'Pending completion of approval before statutory offer dispatch',
            done: c.status === 'offer_made' || activeStepIdx > 2,
            actionHtml: (c.status === 'offer_made' || activeStepIdx > 2)
              ? `<button type="button" class="btn sm" id="btn-open-offer-modal">${icon('edit', 12)} Update Offer</button>`
              : ''
          }
        ];
        return renderChecklistSection('3. Liability & Quantum Assessment', rows);
      }

      // Step 4: Legal & Settlement route
      if (stepIdx === 3) {
        const routeName = c.fastDarConversion.currentRoute || c.settlementRoute || 'Pre-litigation Offer';
        const rows = [
          {
            title: 'B & C. FastDAR Settlement & Route Classification',
            detail: `Current Route: ${routeName} · ${c.fastDarSettlement.eligibilityStatus}`,
            done: true,
            actionHtml: `<button type="button" class="btn sm" id="btn-convert-route-modal">${icon('refresh', 12)} Change Route</button>`
          },
          {
            title: 'MACT Petition, Summons & Written Statement (#129)',
            detail: `${c.caseNo} · Tribunal: ${c.court} · Counsel: ${c.advocate || 'Panel Counsel'} · Status: ${s.label}`,
            done: !['petition_received', 'ws_due'].includes(c.status),
            actionHtml: c.hearing ? `<span class="chip sky" style="font-size:10.5px">Scheduled: ${TP.fmtDate(c.hearing)}</span>` : ''
          }
        ];

        if (c.loss === 'TP Property Damage') {
          rows.push({
            title: 'TPPD Direct Property Settlement Track (#145)',
            detail: `Approved Amount: ₹${Number(c.tppdDirectSettlement.approvedAmt).toLocaleString('en-IN')} · Voucher: ${c.tppdDirectSettlement.docStatus}`,
            done: c.tppdDirectSettlement.docStatus === 'Verified & Executed',
            actionHtml: `<button type="button" class="btn sm" id="btn-edit-tppd-direct">${icon('edit', 12)} Edit TPPD</button>`
          });
        } else if (routeName.includes('FastDAR')) {
          rows.push({
            title: 'FastDAR 30-Day Statutory Offer & Nodal Officer Submission',
            detail: `Offer ₹${c.preLitigationOffer.offerAmount}L submitted (${c.preLitigationOffer.submissionRef}) · Response: ${c.preLitigationOffer.claimantResponse}`,
            done: c.preLitigationOffer.claimantResponse === 'Accepted',
            actionHtml: `<button type="button" class="btn sm" id="btn-record-claimant-resp">${icon('check', 12)} Toggle Response</button>`
          });
        } else {
          rows.push({
            title: 'Interim Compensation & Lok Adalat / Trial Defence',
            detail: `Interim Order ${c.interimCompensation.orderRef}: ₹${Number(c.interimCompensation.amount).toLocaleString('en-IN')} · ${c.interimCompensation.paymentStatus} · ${futureDateLabel(c.interimCompensation.dueDate)}`,
            done: c.interimCompensation.paymentStatus === 'Paid',
            actionHtml: `<button type="button" class="btn sm" id="btn-mark-interim-paid">${icon('check', 12)} Mark Deposit Paid</button>`
          });
        }

        if (['award_passed', 'award_compliance', 'appeal'].includes(c.status) || activeStepIdx > 3) {
          rows.push({
            title: 'Award Order / Consent Decree & Appeal Tracking (#165)',
            detail: c.status === 'appeal'
              ? `${c.appealManagement.appealRef} · Original ₹${c.appealManagement.originalAward}L -> Revised ₹${c.appealManagement.revisedAward}L`
              : `Award Amount ₹${legEx.finalAward.amount}L · Compliance ${futureDateLabel(legEx.finalAward.complianceDate)}`,
            done: c.status !== 'appeal' && c.status !== 'award_passed',
            actionHtml: `<button type="button" class="btn sm" id="btn-update-appeal-details">${icon('edit', 12)} Update Award / Appeal</button>`
          });
        }

        return renderChecklistSection('4. Legal Proceedings & Settlement Route', rows);
      }

      // Step 5: Settlement & Closure
      const chk = TP.closureChecklistStatus(c);
      const isClosed = c.status === 'closed';
      const isPaid = ['paid', 'closed', 'recovery_pending'].includes(c.status);
      const rows = [
        {
          title: 'Two-Team Settlement & Disbursement Authorization (#53)',
          detail: `Claims: ${resEx.approvals.claimsLane.status} (${resEx.approvals.claimsLane.approver}) · Legal: ${resEx.approvals.legalLane.status}`,
          done: resEx.approvals.claimsLane.status === 'Approved' && resEx.approvals.legalLane.status === 'Approved'
        },
        {
          title: 'Payee Beneficiaries, KYC & Payment Execution (#168)',
          detail: `${(c.beneficiaries || []).length} payee(s) configured · KYC: ${resEx.payee.kycStatus} · Payment: ${resEx.paymentStatus.status}`,
          done: isPaid && resEx.payee.kycStatus === 'Verified',
          ico: c.status === 'payment_failed' ? 'alert' : undefined,
          icoCls: c.status === 'payment_failed' ? 'warn' : undefined,
          actionHtml: `<button type="button" class="btn sm" data-jump-tab="financial">${icon('banknote', 12)} Payees &amp; Reserve</button>`
        },
        {
          title: 'Discharge Voucher & Court Satisfaction Memo (#180)',
          detail: `${(c.dischargeRecords || []).length} record(s) on file · Latest: ${resEx.discharge.ref} (${resEx.discharge.date})`,
          done: isPaid || !!c.awardSatisfactionFiled,
          actionHtml: `<button type="button" class="btn sm" id="btn-upload-discharge-doc">${icon('upload', 12)} Upload Voucher</button>`
        },
        {
          title: 'Five-Point Closure Gate & Reserve Release to Nil (#193–#197)',
          detail: isClosed
            ? `Claim Closed (${c.closureData ? c.closureData.reason : 'Settlement Complete'}) · Reserve released to ₹0.00 L`
            : (chk.canClose ? 'All closure prerequisites satisfied — ready for closure' : 'Blocked: ' + chk.blockers.join('; ')),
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
    const panes = {
      step: () => renderStepPane(viewingStepIdx),

      documents: () => {
        const allDocs = c.allDocuments || [];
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
            actionHtml: matched
              ? `<button type="button" class="btn sm" data-action="view-annotate" data-doc-id="${matched.id}">${icon('eye', 12)} View</button>`
              : `<button type="button" class="btn sm" id="btn-open-upload-req" data-req-cat="${esc(req.categories[0])}">${icon('upload', 12)} Upload</button>`
          };
        });

        return `
          ${renderChecklistSection(`Mandatory Checklist for ${c.loss} (#207)`, reqRows, unreadableCount > 0 ? `<span class="chip red">${unreadableCount} Unreadable</span>` : `<span class="chip green">Checklist Active</span>`)}
          <section class="cl-section">
            <div class="cl-head">
              <div class="cl-head-title">${icon('file', 14)} Central Document Repository (${allDocs.length})</div>
              <div class="cl-head-meta">
                <button type="button" class="btn sm primary" id="btn-open-upload-doc">${icon('upload', 13)} Upload Document</button>
              </div>
            </div>
            <div style="overflow-x:auto">
              <table>
                <thead><tr><th>Document</th><th>Category</th><th>Uploaded</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  ${allDocs.map(d => `
                    <tr>
                      <td><b>${esc(d.name)}</b><div style="font-size:11px;color:var(--muted)">${esc(d.remarks || '')}</div></td>
                      <td><span class="chip" style="--c:#2563eb">${esc(d.category)}</span></td>
                      <td><div style="font-size:11.5px">${esc(d.uploadedBy)}</div><div class="mono" style="font-size:10.5px;color:var(--muted)">${esc(d.uploadDate)} · ${esc(d.size)}</div></td>
                      <td>${TP.chip(d.status, d.status === 'Verified' ? '#10b981' : d.status === 'Received' ? '#2563eb' : '#ef4444')}</td>
                      <td>
                        <div style="display:flex;gap:4px">
                          <button type="button" class="btn sm" data-action="view-annotate" data-doc-id="${d.id}">${icon('eye', 12)} View &amp; Annotate</button>
                          ${d.status !== 'Verified' ? `<button type="button" class="btn sm" data-action="verify-doc" data-doc-id="${d.id}">${icon('check', 12)} Verify</button>` : ''}
                          ${d.status !== 'Unreadable / Defective' ? `<button type="button" class="btn sm" data-action="mark-unreadable" data-doc-id="${d.id}" style="color:#ef4444">${icon('alert', 12)} Unreadable</button>` : ''}
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </section>
        `;
      },

      financial: () => {
        const expInv = +(c.expenseInvestigation || 0.25).toFixed(2);
        const expAdv = +(c.expenseLegal || 0.55).toFixed(2);
        const totalExp = +(expInv + expAdv).toFixed(2);
        const revHist = c.reserveHistory || [
          { date: TP.fmtDate(c.regDate), milestone: 'Initial FNOL Reserve', prevAmount: 0, revisedAmount: c.reserve, change: c.reserve, reason: 'Automated actuarial band reserve on registration', actor: c.handler }
        ];
        return `
          <div class="grid g2" style="margin-bottom:10px">
            <section class="card" style="padding:12px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                <b style="font-size:13px">Indemnity Reserve &amp; Approvals (#53)</b>
                <button type="button" class="btn sm primary" id="btn-open-reserve-revision">${icon('plus', 12)} Revise Reserve</button>
              </div>
              <div class="c360-kv"><span>Current Indemnity Reserve</span><span class="mono"><b>₹ ${Number(c.reserve).toFixed(2)} L</b></span></div>
              <div class="c360-kv"><span>Claims Team Approval</span><span>${esc(resEx.approvals.claimsLane.status)} (${esc(resEx.approvals.claimsLane.approver)})</span></div>
              <div class="c360-kv"><span>Legal Team Approval (#53)</span><span>${esc(resEx.approvals.legalLane.status)} (${esc(resEx.approvals.legalLane.approver)})</span></div>
              <div class="c360-kv"><span>Expense Reserve (#57)</span><span class="mono">₹ ${totalExp.toFixed(2)} L (Inv ₹${expInv}L + Legal ₹${expAdv}L)</span></div>
            </section>

            <section class="card" style="padding:12px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                <b style="font-size:13px">Statutory Interest (#58) &amp; Payee Status (#168)</b>
                <button type="button" class="btn sm" id="btn-recalc-interest">${icon('refresh', 12)} Recalculate</button>
              </div>
              <div class="c360-kv"><span>Section 171 Interest (${esc(resEx.interest.rate)})</span><span class="mono">₹ ${(c.accruedInterest != null ? c.accruedInterest : resEx.interest.accruedInterest).toFixed(2)} L</span></div>
              <div class="c360-kv"><span>Payee Route &amp; KYC (#171)</span><span>${esc(resEx.payee.type)} · KYC: <b>${esc(resEx.payee.kycStatus)}</b></span></div>
              <div class="c360-kv"><span>Payment Execution Status</span><span>${esc(resEx.paymentStatus.status)}</span></div>
              <div class="c360-kv"><span>Latest Discharge Record (#177)</span><span class="mono">${esc(resEx.discharge.ref)} (${esc(resEx.discharge.date)})</span></div>
            </section>
          </div>

          <section class="cl-section">
            <div class="cl-head">
              <div class="cl-head-title">Reserve Revision History</div>
              <div class="cl-head-meta">${revHist.length} entry(s)</div>
            </div>
            <table>
              <thead><tr><th>Date</th><th>Milestone</th><th>Revised Reserve</th><th>Reason</th><th>Updated By</th></tr></thead>
              <tbody>
                ${revHist.map(r => `
                  <tr>
                    <td class="mono">${esc(r.date)}</td>
                    <td><b>${esc(r.milestone)}</b></td>
                    <td class="mono">₹ ${Number(r.revisedAmount).toFixed(2)} L</td>
                    <td>${esc(r.reason)}</td>
                    <td>${esc(r.actor || r.updatedBy || p.name)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </section>

          <div class="grid g2">
            <section class="cl-section">
              <div class="cl-head">
                <div class="cl-head-title">Payee Beneficiaries (${(c.beneficiaries || []).length})</div>
                <button type="button" class="btn sm" id="btn-add-beneficiary">${icon('plus', 12)} Add Payee</button>
              </div>
              <table>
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
              </table>
            </section>

            <section class="cl-section">
              <div class="cl-head">
                <div class="cl-head-title">Discharge &amp; Satisfaction Records (${(c.dischargeRecords || []).length})</div>
                <button type="button" class="btn sm" id="btn-upload-discharge-doc">${icon('upload', 12)} Upload Voucher</button>
              </div>
              <table>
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
              </table>
            </section>
          </div>
        `;
      },

      communication: () => `
        <div class="grid g2">
          <section class="card" style="padding:12px">
            <b style="font-size:13px;display:block;margin-bottom:8px">Send Letter / Statutory Reminder (#194, #217–#221)</b>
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
            <div style="max-height:330px;overflow-y:auto">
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
      `
    };

    /* ----------------------------------------------------------
       Main Header & Workspace Builder (Sections B & D)
       ---------------------------------------------------------- */
    const policyStatusLabel = c.status === 'nbnr' ? 'NBNR Parked' : (val.every(v => v.status === 'Pass') ? 'Policy Active' : 'Validation Pending');
    const policyStatusTone = c.status === 'nbnr' ? 'red' : (val.every(v => v.status === 'Pass') ? 'green' : 'amber');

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
            return `<button type="button" class="btn sm" disabled title="Blocked: Investigator appointment must be confirmed first (#110)" style="opacity:0.65;cursor:not-allowed">${icon('lock', 12)} ${TP.STATUS[n].label} <span style="font-size:10px;margin-left:4px">(Investigator unconfirmed)</span></button>`;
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

      const approverBtnsHtml = c.status === 'pending_approval' && (p.slug === 'claims_approver' || p.slug === 'claims_manager') ? `
        <button type="button" class="btn sm" data-act="approve-denial" style="color:#ef4444;border-color:#ef4444">${icon('check', 12)} Approve Repudiation</button>
        <button type="button" class="btn sm primary" data-act="approve-offer">${icon('check', 12)} Approve Settlement Offer</button>
      ` : '';

      const moreItem = (act, ic, label, enabled, disReason, colorStyle) => `
        <button type="button" class="claim-more-item ${enabled ? '' : 'disabled'}" data-action="${act}" ${enabled ? '' : 'disabled'} role="menuitem">
          <span class="cmi-icon" ${colorStyle ? `style="color:${colorStyle}"` : ''}>${icon(ic, 14)}</span>
          <div class="cmi-content">
            <div class="cmi-name" ${colorStyle && enabled ? `style="color:${colorStyle}"` : ''}>${esc(label)}</div>
            ${!enabled && disReason ? `<div class="cmi-reason">${esc(disReason)}</div>` : ''}
          </div>
        </button>`;

      return `
        ${statusBtnsHtml}
        ${approverBtnsHtml}
        <div class="claim-more-wrap" id="more-actions-wrap">
          <button type="button" class="btn sm" id="btn-more-actions" aria-haspopup="menu" aria-expanded="false" style="display:inline-flex;align-items:center;gap:4px">
            Claim actions ${icon('chevronDown', 12)}
          </button>
          <div class="claim-more-menu" id="more-actions-menu" role="menu">
            ${moreItem('more-task', 'calendar', 'Add task / diary', true, '')}
            ${moreItem('more-letter', 'mail', 'Send letter', true, '')}
            ${moreItem('more-hold', 'clock', 'Hold / Pend', !isClosedSt, 'Claim is already closed', '#d97706')}
            ${moreItem('more-reassign', 'refresh', 'Request reassignment', !isClosedSt, 'Claim is already closed')}
            <div class="claim-more-divider"></div>
            ${moreItem('more-withdraw', 'x', 'Withdraw intimation', isIntOrNbnr, 'Available only for Intimated and NBNR', '#ef4444')}
            ${moreItem('more-denial', 'alert', 'Raise denial', canDenial, !can ? 'Owned by ' + ownerName : 'Unavailable in current status', '#ef4444')}
            ${moreItem('more-fraud', 'shield', 'Refer to Investigation Unit (fraud)', !isClosedSt, 'Claim is already closed', '#ef4444')}
            ${moreItem('more-dismissal', 'file', 'Record withdrawal or dismissal', isLitig, 'Available only for litigation statuses')}
            <div class="claim-more-divider"></div>
            ${moreItem('more-close', 'checkCircle', 'Close claim', canCloseH, isClosedSt ? 'Claim is already closed' : !can ? 'Owned by ' + ownerName : 'Blocked: ' + chkH.blockers[0], '#10b981')}
            ${moreItem('more-reopen', 'undo', 'Reopen claim', isClosedSt, 'Available only for Closed claims', '#8b5cf6')}
          </div>
        </div>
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
              value: `<span class="mono">${esc(c.policy)}</span>`,
              rawSub: true,
              sub: `<span class="chip ${policyStatusTone}" style="font-size:10.5px">${esc(policyStatusLabel)}</span>`
            },
            {
              label: 'Vehicle & Accident',
              raw: true,
              value: `<span class="mono">${esc(c.vehicle)}</span>`,
              sub: `${TP.fmtDate(c.accDate)} · ${esc(c.city)}`
            },
            {
              label: 'Reserve & Priority',
              raw: true,
              value: `₹ ${Number(c.reserve).toFixed(2)} L`,
              rawSub: true,
              sub: TP.prioChip(c.priority)
            },
            {
              cls: 'csb-status-col',
              label: 'Stage & Status',
              raw: true,
              value: `${TP.statusChip(c.status)} <span class="chip" style="--c:#2563eb">${esc(STEPS_5[activeStepIdx].title)}</span>`,
              rawSub: true,
              sub: `${sla.state !== 'na' ? TP.slaChip(c, p.slug) : ''}`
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
            </div>
            <div class="c360-ctrl-right" id="acts">
              ${renderPrimaryActions()}
            </div>
          </div>

          ${renderClaimInfoPanel()}
        </div>

        <div class="claim-360-workspace" id="claim-360-workspace">
          <div class="claim-details-wrapper" id="claim-details-wrapper">
            <!-- 4-Tab Bar + Right-Side SLA / Upload / Activity (Section D) -->
            <div class="c360-tabbar" id="c360-tabbar">
              <div class="ctabs" id="ctabs">
                <button type="button" class="ctab ${tab === 'step' ? 'on' : ''}" data-t="step" id="ctab-step-btn">${esc(STEPS_5[viewingStepIdx].title)}</button>
                <button type="button" class="ctab ${tab === 'documents' ? 'on' : ''}" data-t="documents">Documents</button>
                <button type="button" class="ctab ${tab === 'financial' ? 'on' : ''}" data-t="financial">Reserve &amp; payments</button>
                <button type="button" class="ctab ${tab === 'communication' ? 'on' : ''}" data-t="communication">Communication</button>
              </div>
              <div class="c360-tabbar-tools">
                ${sla.state !== 'na' ? `<span class="chip ${sla.state === 'breached' ? 'red' : sla.state === 'today' ? 'amber' : 'sky'}" id="tabbar-sla-timer">${icon('clock', 11)} ${esc(sla.label)}</span>` : ''}
                <button type="button" class="btn sm" id="btn-bar-upload">${icon('upload', 12)} Upload</button>
                <button type="button" class="btn sm" id="btn-open-activity">${icon('activity', 12)} Activity <span class="chip" id="activity-count-chip" style="font-size:10px;padding:1px 6px;margin-left:3px">${getActivityCount()}</span></button>
              </div>
            </div>

            <div class="claim-360-scroll-body" id="claim-360-scroll-body">
              <div id="pane">${(panes[tab] || panes.step)()}</div>
            </div>
          </div>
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
       Right-Side Slide-Out Activity Drawer (Section E)
       ---------------------------------------------------------- */
    const openActivityDrawer = (initialSubTab) => {
      let actTab = initialSubTab || 'notes';
      const buildDrawerHtml = () => {
        const notes = c.internalNotes || [];
        const events = [
          ...TP.timelineOf(c).map(e => ({ text: e.text, actor: e.actor, dateObj: e.t ? new Date(e.t) : TP.today, dateLabel: TP.fmtDate(e.t), tone: TP.STATUS[e.s] ? TP.STATUS[e.s].tone : 'blue' })),
          ...(c.auditLog || []).map(a => ({ text: `${a.action}${a.reason ? ' — ' + a.reason : ''}`, actor: a.who || p.name, dateObj: a.t ? new Date(a.t) : new Date(), dateLabel: a.t ? TP.fmtDate(new Date(a.t)) : TP.fmtDate(new Date()), tone: 'indigo' }))
        ].sort((a, b) => b.dateObj - a.dateObj);

        const flags = [
          { label: 'Priority Level', value: c.priority, tone: c.priority === 'Critical' ? 'red' : c.priority === 'High' ? 'orange' : 'blue' },
          { label: 'Late Intimation (>30d gap)', value: Math.round((new Date(c.regDate) - new Date(c.accDate)) / 86400000) > 30 ? 'Flagged' : 'Timely', tone: Math.round((new Date(c.regDate) - new Date(c.accDate)) / 86400000) > 30 ? 'amber' : 'green' },
          { label: 'Fraud Referral (#203)', value: (c.fraudReferral && c.fraudReferral.active) ? c.fraudReferral.category : 'Clear', tone: (c.fraudReferral && c.fraudReferral.active) ? 'red' : 'green' },
          { label: 'Police / FIR Mismatch', value: (c.firNo && c.firNo !== 'FIR pending') ? 'FIR Matched' : 'Pending / Unverified', tone: (c.firNo && c.firNo !== 'FIR pending') ? 'green' : 'amber' },
          { label: 'Duplicate Claim Check', value: (c.event && ovEx.event.linkedPetitions.length > 1) ? 'Linked Event' : 'No Duplicate Found', tone: 'green' }
        ];

        const innerBody = actTab === 'notes' ? `
          <div style="background:var(--surface-2);padding:10px;border-radius:6px;margin-bottom:12px">
            <div class="grid g2" style="margin-bottom:6px">
              <div class="field">
                <label for="drawer-note-cat" style="font-size:11px">Category</label>
                <select id="drawer-note-cat" class="select">
                  <option value="General Note">General Note</option>
                  <option value="DoA Review">DoA Review</option>
                  <option value="Investigator Feedback">Investigator Feedback</option>
                  <option value="Legal Counsel Opinion">Legal Counsel Opinion</option>
                </select>
              </div>
              <div class="field">
                <label for="drawer-note-vis" style="font-size:11px">Visibility</label>
                <select id="drawer-note-vis" class="select">
                  <option value="Internal">Internal</option>
                  <option value="Restricted">Restricted</option>
                </select>
              </div>
            </div>
            <textarea id="drawer-note-text" rows="2" placeholder="Write claim note…" style="width:100%;box-sizing:border-box;font-size:12px;padding:6px;border:1px solid var(--border);border-radius:5px"></textarea>
            <div style="display:flex;justify-content:flex-end;margin-top:6px">
              <button type="button" class="btn primary sm" id="btn-drawer-add-note">${icon('plus', 12)} Add note</button>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${notes.map(n => `
              <div style="border:1px solid var(--border);border-radius:6px;padding:9px 10px;background:var(--surface)">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px">
                  <b style="font-size:12px">${esc(n.category)}</b>
                  <span class="chip ${n.visibility === 'Restricted' ? 'red' : 'blue'}" style="font-size:10px">${esc(n.visibility)}</span>
                </div>
                <p style="margin:0 0 4px;font-size:12px;line-height:1.4;color:var(--text)">${esc(n.text)}</p>
                <small style="color:var(--muted)">${esc(n.author)} · ${esc(n.date)}</small>
              </div>
            `).join('')}
          </div>
        ` : actTab === 'timeline' ? `
          <div class="timeline">
            ${events.map(e => `
              <div class="ev" style="--c:${TP.TONES[e.tone] || TP.TONES.blue}">
                <b>${esc(e.text)}</b>
                <small>${esc(e.actor)} · ${esc(e.dateLabel)}</small>
              </div>
            `).join('')}
          </div>
        ` : `
          <div style="margin-bottom:12px">
            <b style="font-size:12px;display:block;margin-bottom:6px">Policy &amp; Validation Rules</b>
            <div class="cl-list" style="border:1px solid var(--border);border-radius:6px;overflow:hidden">
              ${val.map(v => `
                <div class="cl-row" style="padding:7px 10px">
                  <div class="cl-left">
                    <span class="cl-ico ${v.status === 'Pass' ? 'done' : 'warn'}">${icon(v.status === 'Pass' ? 'check' : 'alert', 11)}</span>
                    <div class="cl-main">
                      <div class="cl-title" style="font-size:12px">${esc(v.rule)}</div>
                      <div class="cl-detail">${esc(v.note)}</div>
                    </div>
                  </div>
                  <span class="chip ${v.status === 'Pass' ? 'green' : 'amber'}" style="font-size:10px">${esc(v.status)}</span>
                </div>
              `).join('')}
            </div>
          </div>
          <div>
            <b style="font-size:12px;display:block;margin-bottom:6px">Claim Screening Flags</b>
            <div class="cl-list" style="border:1px solid var(--border);border-radius:6px;overflow:hidden">
              ${flags.map(f => `
                <div class="cl-row" style="padding:7px 10px">
                  <div class="cl-main">
                    <div class="cl-title" style="font-size:12px">${esc(f.label)}</div>
                  </div>
                  <span class="chip ${f.tone}" style="font-size:10.5px">${esc(f.value)}</span>
                </div>
              `).join('')}
            </div>
          </div>
        `;

        return `
          <div class="drawer-h">
            <div class="ico-tile" style="--c:#2563eb">${icon('activity', 16)}</div>
            <div class="grow">
              <h3 style="margin:0;font-size:14px">Activity &middot; ${esc(c.id)}</h3>
              <div style="font-size:11px;color:var(--muted)">Notes, chronological timeline &amp; policy validation checks</div>
            </div>
            <button type="button" class="icon-btn" data-act="close" aria-label="Close activity drawer">${icon('x', 18)}</button>
          </div>
          <div class="act-drawer-tabs" role="tablist">
            <button type="button" class="act-dtab ${actTab === 'notes' ? 'on' : ''}" data-dtab="notes">Notes (${notes.length})</button>
            <button type="button" class="act-dtab ${actTab === 'timeline' ? 'on' : ''}" data-dtab="timeline">Timeline (${events.length})</button>
            <button type="button" class="act-dtab ${actTab === 'checks' ? 'on' : ''}" data-dtab="checks">Checks (${val.length})</button>
          </div>
          <div class="drawer-b">${innerBody}</div>
        `;
      };

      const mountDrawer = () => {
        TP.openDrawer(buildDrawerHtml());
        const dr = document.getElementById('drawer');
        if (!dr) return;
        dr.querySelectorAll('.act-dtab').forEach(btn => {
          btn.onclick = () => {
            actTab = btn.dataset.dtab;
            mountDrawer();
          };
        });
        const addBtn = dr.querySelector('#btn-drawer-add-note');
        if (addBtn) {
          addBtn.onclick = () => {
            const cat = (dr.querySelector('#drawer-note-cat') || {}).value || 'General Note';
            const vis = (dr.querySelector('#drawer-note-vis') || {}).value || 'Internal';
            const txt = ((dr.querySelector('#drawer-note-text') || {}).value || '').trim();
            if (!txt) { TP.toast('Please enter a note before saving', 'alert'); return; }
            c.internalNotes = c.internalNotes || [];
            c.internalNotes.unshift({
              id: 'NOTE-' + String(c.internalNotes.length + 1).padStart(2, '0'),
              category: cat,
              text: txt,
              author: p.user.name + ' (' + p.role + ')',
              date: TP.fmtDate(new Date()),
              visibility: vis
            });
            TP.addAudit(c, p.name, 'Internal Note Added (' + cat + ')', txt);
            const cntChip = document.getElementById('activity-count-chip');
            if (cntChip) cntChip.textContent = String(getActivityCount());
            TP.toast('Note saved to claim activity', 'check');
            mountDrawer();
          };
        }
      };

      mountDrawer();
    };

    /* ----------------------------------------------------------
       Event Binding & Modals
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
        const sb = root.querySelector('#claim-360-scroll-body');
        if (sb) sb.scrollTop = 0;
        updateClaim360ScrollHeight();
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
            c.allDocuments = c.allDocuments || [];
            c.allDocuments.unshift({
              id: 'DOC-' + Date.now().toString().slice(-4),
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
            TP.closeAll();
            TP.toast('Document "' + name + '" uploaded', 'check');
            refreshPane('documents');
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

        // Right-side Tab bar tools: Upload & Activity drawer
        const barUpload = root.querySelector('#btn-bar-upload');
        if (barUpload) barUpload.onclick = () => openUploadDocModal();
        const actBtn = root.querySelector('#btn-open-activity');
        if (actBtn) actBtn.onclick = () => openActivityDrawer('notes');
        root.querySelectorAll('[data-open-activity]').forEach(btn => {
          btn.onclick = () => openActivityDrawer(btn.dataset.openActivity || 'checks');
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
              <div class="modal-h"><div class="ico-tile" style="--c:#2563eb">${icon('edit', 18)}</div><h3>Edit Victim / Claimant</h3><button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button></div>
              <div class="modal-b"><div class="form">
                <div class="field"><label>Name</label><input type="text" id="mvic-name" value="${esc(c.claimant)}"></div>
                <div class="field"><label>Age</label><input type="number" id="mvic-age" value="${c.age}"></div>
                <div class="field"><label>Gender</label><select id="mvic-gender"><option value="Male" ${c.gender === 'Male' ? 'selected' : ''}>Male</option><option value="Female" ${c.gender === 'Female' ? 'selected' : ''}>Female</option></select></div>
                <div class="field"><label>Counsel</label><input type="text" id="mvic-adv" value="${esc(c.advocate || '')}"></div>
              </div></div>
              <div class="modal-f"><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="btn-save-victim">Save</button></div>
            `);
            document.getElementById('btn-save-victim').onclick = () => {
              c.claimant = (document.getElementById('mvic-name').value || '').trim() || c.claimant;
              c.age = parseInt(document.getElementById('mvic-age').value, 10) || c.age;
              c.gender = document.getElementById('mvic-gender').value;
              c.advocate = (document.getElementById('mvic-adv').value || '').trim() || c.advocate;
              TP.closeAll(); TP.toast('Victim updated', 'check'); refreshPane('step');
            };
          };
        }

        const btnEditDri = root.querySelector('#btn-edit-driver');
        if (btnEditDri) {
          btnEditDri.onclick = () => {
            TP.openModal(`
              <div class="modal-h"><div class="ico-tile" style="--c:#2563eb">${icon('edit', 18)}</div><h3>Edit Driver Particulars</h3><button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button></div>
              <div class="modal-b"><div class="form">
                <div class="field"><label>Driver Name</label><input type="text" id="mdri-name" value="${esc(c.driver || '')}"></div>
                <div class="field"><label>DL Number</label><input type="text" id="mdri-dl" value="${esc(c.driverDl || '')}"></div>
              </div></div>
              <div class="modal-f"><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="btn-save-driver">Save</button></div>
            `);
            document.getElementById('btn-save-driver').onclick = () => {
              c.driver = (document.getElementById('mdri-name').value || '').trim() || c.driver;
              c.driverDl = (document.getElementById('mdri-dl').value || '').trim() || c.driverDl;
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
                <div class="field"><label>FIR Number</label><input type="text" id="mfir-no" value="${esc(c.firNo || '')}"></div>
                <div class="field"><label>Police Station</label><input type="text" id="mfir-ps" value="${esc(c.ps || '')}"></div>
              </div></div>
              <div class="modal-f"><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="btn-save-fir">Save</button></div>
            `);
            document.getElementById('btn-save-fir').onclick = () => {
              c.firNo = (document.getElementById('mfir-no').value || '').trim() || c.firNo;
              c.ps = (document.getElementById('mfir-ps').value || '').trim() || c.ps;
              TP.closeAll(); TP.toast('FIR details updated', 'check'); refreshPane('step');
            };
          };
        }

        const btnEditInj = root.querySelector('#btn-edit-injury');
        if (btnEditInj) {
          btnEditInj.onclick = () => {
            TP.openModal(`
              <div class="modal-h"><div class="ico-tile" style="--c:#2563eb">${icon('edit', 18)}</div><h3>Edit Injury &amp; Hospital Details</h3><button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button></div>
              <div class="modal-b"><div class="form">
                <div class="field"><label>Nature of Injury</label><input type="text" id="minj-nat" value="${esc(parEx.injury.nature || '')}"></div>
                <div class="field"><label>Hospital</label><input type="text" id="minj-hosp" value="${esc(parEx.injury.hospital || '')}"></div>
              </div></div>
              <div class="modal-f"><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="btn-save-inj">Save</button></div>
            `);
            document.getElementById('btn-save-inj').onclick = () => {
              c.injuryData = Object.assign({}, parEx.injury, { nature: document.getElementById('minj-nat').value || parEx.injury.nature, hospital: document.getElementById('minj-hosp').value || null });
              TP.closeAll(); TP.toast('Injury record saved', 'check'); refreshPane('step');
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
        if (btnAdmit) btnAdmit.onclick = () => { c.liabilityDecision = 'Admit'; TP.toast('Liability set to Admit', 'check'); refreshPane('step'); };
        if (btnContest) btnContest.onclick = () => { c.liabilityDecision = 'Contest'; TP.toast('Liability set to Contest', 'alert'); refreshPane('step'); };
        if (btnPandr) btnPandr.onclick = () => { c.liabilityDecision = 'Contest with pay-and-recover'; TP.toast('Pay & Recover enabled', 'shield'); refreshPane('step'); };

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
        if (btnOpenDocUp) btnOpenDocUp.onclick = () => openUploadDocModal();
        const btnOpenReqUp = root.querySelector('#btn-open-upload-req');
        if (btnOpenReqUp) btnOpenReqUp.onclick = () => openUploadDocModal(btnOpenReqUp.dataset.reqCat);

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
            d.annotations = d.annotations || [];
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#2563eb">${icon('file', 18)}</div>
                <div class="grow"><h3 style="margin:0">${esc(d.name)}</h3><div style="font-size:11px;color:var(--muted)">${esc(d.category)} · ${esc(d.size)}</div></div>
                <button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b" style="display:flex;gap:14px;min-height:300px">
                <div style="flex:1;border:1px solid var(--border);border-radius:6px;padding:14px;background:var(--surface)">
                  <h4 style="margin:0 0 8px">${esc(d.name)}</h4>
                  <p style="font-size:12px"><b>Claim:</b> ${esc(c.id)} · <b>Vehicle:</b> ${esc(c.vehicle)}<br><b>Accident Date:</b> ${TP.fmtDate(c.accDate)} · <b>Claimant:</b> ${esc(c.claimant)}</p>
                  <p style="font-size:12px;color:var(--muted)">${esc(d.remarks || 'Verified filing on record.')}</p>
                </div>
                <div style="width:240px;display:flex;flex-direction:column;gap:8px;border-left:1px solid var(--border);padding-left:12px">
                  <b style="font-size:12px">Annotations</b>
                  <div style="flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:6px">
                    ${d.annotations.length ? d.annotations.map(a => `<div class="annotation-bubble"><b>${esc(a.author)} (${esc(a.date)}):</b><br>${esc(a.text)}</div>`).join('') : '<small style="color:var(--muted)">No annotations yet.</small>'}
                  </div>
                  <input type="text" id="modal-anno-input" placeholder="Add annotation…" style="font-size:11.5px;padding:6px;border:1px solid var(--border);border-radius:4px">
                  <button type="button" class="btn sm primary" id="btn-modal-save-anno">${icon('check', 12)} Save Annotation</button>
                </div>
              </div>
            `);
            document.getElementById('btn-modal-save-anno').onclick = () => {
              const txt = (document.getElementById('modal-anno-input').value || '').trim();
              if (!txt) return;
              d.annotations.push({ text: txt, author: p.user.name, date: TP.fmtDate(new Date()) });
              TP.closeAll(); TP.toast('Annotation saved', 'check'); refreshPane('documents');
            };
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
      setTimeout(updateClaim360ScrollHeight, 0);
      if (TP._claim360Resize) window.removeEventListener('resize', TP._claim360Resize);
      TP._claim360Resize = updateClaim360ScrollHeight;
      window.addEventListener('resize', TP._claim360Resize);
    };

    return { html, after, railHtml };
  };
})();
