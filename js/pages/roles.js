/* ============================================================
   Role-Based Dedicated Workspaces (15 Additional TP Personas)
   Note: Claims Handler (dashboard.js / workqueue.js) and Claims Manager
   (manager.js) remain cleanly isolated and untouched.
   ============================================================ */
(function () {
  'use strict';
  const TP = (window.TP = window.TP || {});
  const { icon, esc, num } = TP;
  TP.pages = TP.pages || {};

  const isClosed = (c) => c.status === 'closed' || c.status === 'repudiated' || c.stage === 'Archive';
  const openModalWithForm = (title, ico, color, bodyHtml, submitLabel, onSave) => {
    TP.openModal(`
      <div class="modal-h">
        <div class="ico-tile" style="--c:${color}">${icon(ico, 18)}</div>
        <h3>${esc(title)}</h3>
        <button type="button" class="icon-btn" style="margin-left:auto" data-act="close" aria-label="Close">${icon('x', 18)}</button>
      </div>
      <div class="modal-b"><div class="form">${bodyHtml}</div></div>
      <div class="modal-f">
        <button type="button" class="btn" data-act="close">Cancel</button>
        <button type="button" class="btn primary" id="rp-modal-save">${icon('check', 14)} ${esc(submitLabel)}</button>
      </div>
    `);
    const btn = document.getElementById('rp-modal-save');
    if (btn) btn.onclick = () => onSave();
  };

  /* ---------- Role Action Modals ---------- */
  function openRoleActionModal(p, c, actionKey, refreshFn) {
    if (actionKey === 'register') {
      openModalWithForm(`Register TP Claim (${c.id})`, 'clipboardCheck', '#2563eb', `
        <div class="field full"><label>Policy Number</label><input type="text" id="rp-pol" value="${esc(c.policy || 'POL/MTR/2026/104821')}" placeholder="Enter policy number"></div>
        <div class="field"><label>FIR / e-DAR Reference</label><input type="text" id="rp-fir" value="${esc(c.firNo || 'EDAR-TN-2026-4412')}"></div>
        <div class="field"><label>Loss Type</label><select id="rp-loss">${['Death', 'Grievous Injury', 'Simple Injury', 'TP Property Damage'].map(x => `<option ${c.loss === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
        <div class="field full"><label>Remarks</label><textarea id="rp-rem" rows="2" placeholder="Validation & registration notes…"></textarea></div>
      `, 'Register Claim', () => {
        const pol = (document.getElementById('rp-pol').value || '').trim();
        if (!pol) { TP.toast('Policy number is required for registration', 'alert'); return; }
        c.policy = pol;
        c.firNo = document.getElementById('rp-fir').value.trim() || c.firNo;
        c.loss = document.getElementById('rp-loss').value;
        c.regDate = TP.today;
        c.status = 'registered';
        c.stage = TP.STATUS.registered.stage;
        if (TP.addAudit) TP.addAudit(c, p.user.name, 'Registered from Intimation Queue', document.getElementById('rp-rem').value || ('Policy ' + pol + ' verified'));
        TP.touch(); TP.closeAll(); TP.toast(`Claim ${c.id} registered`, 'check'); refreshFn();
      });
    } else if (actionKey === 'crm_call') {
      openModalWithForm(`Log Call / CRM Grievance (${c.id})`, 'headset', '#0ea5e9', `
        <div class="field"><label>Caller Type</label><select id="rp-caller"><option>Insured</option><option>Third-Party Claimant</option><option>Panel Advocate / Relative</option></select></div>
        <div class="field"><label>Interaction Type</label><select id="rp-itype"><option>Status Inquiry</option><option>CRM Grievance Escalation</option><option>Policy Number Clarification</option></select></div>
        <div class="field full"><label>Call Summary / Grievance Detail *</label><textarea id="rp-cdesc" rows="3" placeholder="Capture caller request, callback schedule or grievance details…"></textarea></div>
      `, 'Save Interaction', () => {
        const desc = (document.getElementById('rp-cdesc').value || '').trim();
        if (!desc) { TP.toast('Please enter call or grievance summary', 'alert'); return; }
        const itype = document.getElementById('rp-itype').value;
        c._crmLogs = c._crmLogs || [];
        c._crmLogs.unshift({ type: itype, caller: document.getElementById('rp-caller').value, text: desc, date: TP.fmtDate(TP.today), by: p.user.name });
        if (TP.addAudit) TP.addAudit(c, p.user.name, itype, desc);
        TP.touch(); TP.closeAll(); TP.toast(`${itype} logged on ${c.id}`, 'check'); refreshFn();
      });
    } else if (actionKey === 'approve_decide') {
      openModalWithForm(`Maker-Checker Decision (${c.id})`, 'shieldCheck', '#2563eb', `
        <div class="field"><label>Claimant &amp; Loss</label><input type="text" readonly value="${esc(c.claimant + ' · ' + c.loss)}" style="background:var(--surface-2)"></div>
        <div class="field"><label>Proposed Reserve / Offer</label><input type="text" readonly value="₹${Number(c.reserve || 0).toFixed(2)} Lakhs" style="background:var(--surface-2)"></div>
        <div class="field full"><label>Approver Decision *</label><select id="rp-dec">
          <option value="Approve">Approve (DoA Sign-Off)</option>
          <option value="Return">Return for Clarification</option>
          <option value="Refer">Refer to Legal / Claims Committee</option>
          <option value="Reject">Reject / Uphold Repudiation</option>
        </select></div>
        <div class="field full"><label>Approver Rationale *</label><textarea id="rp-dec-r" rows="2" placeholder="Record DoA verification & maker-checker rationale…"></textarea></div>
      `, 'Submit Decision', () => {
        const dec = document.getElementById('rp-dec').value;
        const r = (document.getElementById('rp-dec-r').value || '').trim();
        if (!r) { TP.toast('Approver rationale is mandatory', 'alert'); return; }
        if (dec === 'Approve') {
          c.status = c.status === 'offer_made' ? 'payment_initiated' : 'offer_made';
          c.stage = TP.STATUS[c.status].stage;
        } else if (dec === 'Return') {
          c.status = 'quantum_assessment';
          c.stage = TP.STATUS.quantum_assessment.stage;
        } else if (dec === 'Reject') {
          c.status = 'repudiated';
          c.stage = TP.STATUS.repudiated.stage;
        }
        c._lastApprovalDecision = dec;
        if (TP.addAudit) TP.addAudit(c, p.user.name, `Approver Decision: ${dec}`, r);
        TP.touch(); TP.closeAll(); TP.toast(`${c.id}: ${dec} recorded`, 'check'); refreshFn();
      });
    } else if (actionKey === 'assess_liab') {
      openModalWithForm(`Liability & Quantum Assessment (${c.id})`, 'scale', '#8b5cf6', `
        <div class="field"><label>Insured Negligence %</label><input type="number" id="rp-neg" min="0" max="100" value="${c._negPct != null ? c._negPct : 100}"></div>
        <div class="field"><label>Statutory Defence (s.149)</label><select id="rp-def"><option>None – Policy &amp; DL Valid</option><option>Breach of Permit / Route Deviation</option><option>Fake / Invalid Driving Licence</option><option>Gratuitous Passenger / Uncovered Risk</option></select></div>
        <div class="field"><label>Recommended Reserve / Quantum (₹ Lakhs)</label><input type="number" step="0.1" id="rp-qamt" value="${Number(c.reserve || 5).toFixed(1)}"></div>
        <div class="field"><label>Doctor / Medical Expert Required?</label><select id="rp-docreq"><option>No</option><option>Yes – Refer Disability Board</option></select></div>
        <div class="field full"><label>Assessment Notes *</label><textarea id="rp-qnote" rows="2" placeholder="Summary of negligence, multiplier / medical bills & statutory defence…"></textarea></div>
      `, 'Save Assessment', () => {
        const amt = parseFloat(document.getElementById('rp-qamt').value);
        const note = (document.getElementById('rp-qnote').value || '').trim() || document.getElementById('rp-def').value;
        if (isNaN(amt) || amt <= 0) { TP.toast('Enter a valid positive quantum amount', 'alert'); return; }
        c._negPct = parseInt(document.getElementById('rp-neg').value, 10) || 100;
        c.reserve = +amt.toFixed(2);
        c.status = c.status === 'liability_assessment' ? 'quantum_assessment' : 'pending_approval';
        c.stage = TP.STATUS[c.status].stage;
        if (TP.addAudit) TP.addAudit(c, p.user.name, `Liability (${c._negPct}%) & Quantum ₹${c.reserve}L`, note);
        TP.touch(); TP.closeAll(); TP.toast(`Saved assessment for ${c.id} (₹${c.reserve}L)`, 'check'); refreshFn();
      });
    } else if (actionKey === 'survey_submit') {
      openModalWithForm(`TPPD Survey & Estimate (${c.id})`, 'wrench', '#ec4899', `
        <div class="field"><label>Garage Repair Estimate (₹ Lakhs)</label><input type="number" step="0.1" id="rp-est" value="${Number(c.reserve || 1.5).toFixed(1)}"></div>
        <div class="field"><label>Depreciation &amp; Salvage (%)</label><input type="number" min="0" max="60" id="rp-dep" value="20"></div>
        <div class="field full"><label>Survey Inspection Findings *</label><textarea id="rp-snote" rows="3" placeholder="Verify third-party vehicle / property damage photos, parts vs labour…"></textarea></div>
      `, 'Submit Survey Report', () => {
        const est = parseFloat(document.getElementById('rp-est').value) || 0;
        const dep = parseFloat(document.getElementById('rp-dep').value) || 0;
        const net = +(est * (1 - dep / 100)).toFixed(2);
        c.reserve = net;
        c._surveyDone = true;
        c.status = 'quantum_assessment';
        c.stage = TP.STATUS.quantum_assessment.stage;
        if (TP.addAudit) TP.addAudit(c, p.user.name, `TPPD Survey Net ₹${net}L (${dep}% dep.)`, document.getElementById('rp-snote').value || 'Survey verified');
        TP.touch(); TP.closeAll(); TP.toast(`Survey submitted for ${c.id}: Net ₹${net}L`, 'check'); refreshFn();
      });
    } else if (actionKey === 'advocate_update') {
      openModalWithForm(`Case Stage & Fee Bill (${c.id})`, 'gavel', '#6366f1', `
        <div class="field"><label>Case Stage Update</label><select id="rp-cst"><option>Written Statement Filed</option><option>Chief &amp; Cross Examination</option><option>Arguments Heard</option><option>Referred to Lok Adalat</option></select></div>
        <div class="field"><label>Fee Bill Amount (₹)</label><input type="number" id="rp-fee" value="18500"></div>
        <div class="field full"><label>Court Order / Hearing Notes *</label><textarea id="rp-cnote" rows="2" placeholder="Record proceeding minutes or next steps…"></textarea></div>
      `, 'Submit Update', () => {
        const stg = document.getElementById('rp-cst').value;
        const fee = document.getElementById('rp-fee').value;
        const note = (document.getElementById('rp-cnote').value || '').trim() || stg;
        if (c.status === 'ws_due' && stg === 'Written Statement Filed') { c.status = 'under_trial'; c.stage = 'Legal'; }
        c._advocateStage = stg;
        if (TP.addAudit) TP.addAudit(c, p.user.name, `${stg} · Fee Bill ₹${num(fee)}`, note);
        TP.touch(); TP.closeAll(); TP.toast(`Updated court progress for ${c.id}`, 'check'); refreshFn();
      });
    } else if (actionKey === 'finance_pay') {
      openModalWithForm(`Process / Reissue Payment (${c.id})`, 'banknote', '#10b981', `
        <div class="field"><label>Payee</label><input type="text" readonly value="${esc(c.claimant)}" style="background:var(--surface-2)"></div>
        <div class="field"><label>Payout Amount (₹ Lakhs)</label><input type="number" step="0.01" id="rp-pamt" value="${Number(c.reserve || 2).toFixed(2)}"></div>
        <div class="field"><label>Penny-Drop Status</label><select id="rp-pd"><option>Verified – Name Match OK</option><option>TDS Sec 194A Waiver Applied</option></select></div>
        <div class="field"><label>Bank UTR / Reference *</label><input type="text" id="rp-utr" value="UTR${Math.floor(10000000 + Math.random() * 89999999)}"></div>
      `, 'Execute Payment', () => {
        const utr = (document.getElementById('rp-utr').value || '').trim();
        if (!utr) { TP.toast('UTR reference is mandatory', 'alert'); return; }
        c.status = 'paid';
        c.stage = TP.STATUS.paid.stage;
        c._utr = utr;
        if (TP.addAudit) TP.addAudit(c, p.user.name, `Payment Executed (${utr})`, document.getElementById('rp-pd').value);
        TP.touch(); TP.closeAll(); TP.toast(`Payment executed for ${c.id} (${utr})`, 'check'); refreshFn();
      });
    } else if (actionKey === 'recovery_log') {
      openModalWithForm(`Recovery Receipt / Action (${c.id})`, 'refresh', '#f97316', `
        <div class="field"><label>Recovery Mode</label><select id="rp-rmode"><option>Pay-and-Recover (Owner Notice)</option><option>Inter-Insurer Contribution</option><option>Excess Court Deposit Refund</option><option>Write-off Referral to Approver</option></select></div>
        <div class="field"><label>Amount Recovered (₹ Lakhs)</label><input type="number" step="0.1" id="rp-ramt" value="${Number((c.reserve || 4) * 0.5).toFixed(1)}"></div>
        <div class="field full"><label>Recovery Notes *</label><textarea id="rp-rnote" rows="2" placeholder="Record demand notice, NEFT receipt or write-off justification…"></textarea></div>
      `, 'Record Recovery', () => {
        const mode = document.getElementById('rp-rmode').value;
        const amt = parseFloat(document.getElementById('rp-ramt').value) || 0;
        const note = (document.getElementById('rp-rnote').value || '').trim() || mode;
        c._recoveredAmt = (c._recoveredAmt || 0) + amt;
        if (mode !== 'Write-off Referral to Approver' && amt >= (c.reserve || 0)) { c.status = 'closed'; c.stage = 'Closure'; }
        if (TP.addAudit) TP.addAudit(c, p.user.name, `${mode} (₹${amt.toFixed(1)}L)`, note);
        TP.touch(); TP.closeAll(); TP.toast(`Recorded recovery action for ${c.id}`, 'check'); refreshFn();
      });
    } else if (actionKey === 'qc_audit') {
      openModalWithForm(`Quality Check Review (${c.id})`, 'clipboardCheck', '#14b8a6', `
        <div class="field"><label>Audit Outcome</label><select id="rp-qres"><option>Passed</option><option>Observation Raised</option></select></div>
        <div class="field"><label>QC Compliance Score (%)</label><input type="number" min="0" max="100" id="rp-qscr" value="94"></div>
        <div class="field full"><label>Defect / Audit Observation *</label><textarea id="rp-qobs" rows="2" placeholder="Checklist findings on documents, reserve release & payout…"></textarea></div>
      `, 'Save QC Audit', () => {
        const res = document.getElementById('rp-qres').value;
        const scr = document.getElementById('rp-qscr').value;
        const obs = (document.getElementById('rp-qobs').value || '').trim() || 'Sample audit completed';
        c._qcResult = res; c._qcScore = +scr; c._qcNote = obs;
        if (TP.addAudit) TP.addAudit(c, p.user.name, `QC Audit: ${res} (${scr}%)`, obs);
        TP.touch(); TP.closeAll(); TP.toast(`QC review saved for ${c.id}`, 'check'); refreshFn();
      });
    } else if (actionKey === 'siu_dispose') {
      openModalWithForm(`SIU / Investigation Unit Action (${c.id})`, 'shield', '#ef4444', `
        <div class="field"><label>Assign Field Investigator</label><select id="rp-inv-name">${(TP.PROVIDERS || []).filter(x => x.type === 'Investigator').map(x => `<option>${esc(x.name)}</option>`).join('')}</select></div>
        <div class="field"><label>Fraud Watchlist / Disposition</label><select id="rp-siu-st"><option>Active Investigation</option><option>Watchlist Flagged (SIU)</option><option>Cleared – Genuine Claim</option><option>Legal Feedback Requested</option></select></div>
        <div class="field full"><label>Unit Instructions *</label><textarea id="rp-siu-r" rows="2" placeholder="Scope of field verification or SIU trigger clearance…"></textarea></div>
      `, 'Update Investigation', () => {
        const inv = document.getElementById('rp-inv-name').value;
        const st = document.getElementById('rp-siu-st').value;
        c.fraudTrigger = st === 'Watchlist Flagged (SIU)';
        c._siuStatus = st;
        c._assignedInvestigator = inv;
        if (TP.addAudit) TP.addAudit(c, p.user.name, `SIU: ${st} (${inv})`, document.getElementById('rp-siu-r').value || st);
        TP.touch(); TP.closeAll(); TP.toast(`Updated SIU status for ${c.id}`, 'check'); refreshFn();
      });
    } else if (actionKey === 'inv_verify') {
      openModalWithForm(`Field Verification Findings (${c.id})`, 'searchCheck', '#14b8a6', `
        <div class="field"><label>Vehicle &amp; DL Verification</label><select id="rp-vdl"><option>Verified Genuine</option><option>DL Endorsement Mismatch</option><option>Vehicle Implantation Suspected</option></select></div>
        <div class="field"><label>Income &amp; Dependency Check</label><select id="rp-inc"><option>Verified via Employer / ITR</option><option>Minimum Wage Schedule Applicable</option><option>Legal Heirs Pending Verification</option></select></div>
        <div class="field full"><label>Field Report Summary *</label><textarea id="rp-fnote" rows="3" placeholder="Spot panchnama, witness statements, hospital MLC verification…"></textarea></div>
      `, 'Submit Verification', () => {
        const vdl = document.getElementById('rp-vdl').value;
        const inc = document.getElementById('rp-inc').value;
        const fn = (document.getElementById('rp-fnote').value || '').trim() || `${vdl}; ${inc}`;
        c.inv = false;
        c._fieldVerified = true;
        if (TP.addAudit) TP.addAudit(c, p.user.name, `Field Report: ${vdl}`, fn);
        TP.touch(); TP.closeAll(); TP.toast(`Field verification submitted for ${c.id}`, 'check'); refreshFn();
      });
    } else if (actionKey === 'expert_assess') {
      openModalWithForm(`External Expert Assessment (${c.id})`, 'activity', '#f97316', `
        <div class="field"><label>Permanent Disability % (if Injury)</label><input type="number" min="0" max="100" id="rp-dis" value="${c.loss === 'Grievous Injury' ? 25 : 0}"></div>
        <div class="field"><label>Admissible Medical / TPPD Value (₹L)</label><input type="number" step="0.1" id="rp-mval" value="${Number(c.reserve || 3).toFixed(1)}"></div>
        <div class="field full"><label>Medical / Technical Board Opinion *</label><textarea id="rp-mnote" rows="3" placeholder="Disability certificate validation, medical bill scrutiny or technical causality…"></textarea></div>
      `, 'Submit Expert Opinion', () => {
        const dis = document.getElementById('rp-dis').value;
        const mv = document.getElementById('rp-mval').value;
        const note = (document.getElementById('rp-mnote').value || '').trim() || `Disability ${dis}% · Admissible ₹${mv}L`;
        c._expertReviewed = true;
        if (TP.addAudit) TP.addAudit(c, p.user.name, `Expert Opinion (${dis}% / ₹${mv}L)`, note);
        TP.touch(); TP.closeAll(); TP.toast(`Expert opinion submitted for ${c.id}`, 'check'); refreshFn();
      });
    }
  }

  /* ---------- Role Configurations ---------- */
  function buildRoleConfig(p) {
    const scope = TP.scopeOf(p);
    const slug = p.slug;
    const allOpen = scope.filter(c => !isClosed(c));

    if (slug === 'intimation_user') {
      return {
        primaryBtn: { label: 'Intimate New Claim', act: 'new-claim', ico: 'plus' },
        kpis: [
          { id: 'all', label: 'Intake Scope Claims', val: num(scope.length), ico: 'inbox', tone: '#2563eb' },
          { id: 'intimated', label: 'New Intimations', val: num(scope.filter(c => c.status === 'intimated').length), ico: 'filePlus', tone: '#0ea5e9' },
          { id: 'nbnr', label: 'NBNR Parked (No Policy)', val: num(scope.filter(c => c.status === 'nbnr').length), ico: 'alert', tone: '#f59e0b' },
          { id: 'bucket', label: 'Failed Channel Intakes', val: num((TP.intimatedBucket || []).length), ico: 'refresh', tone: '#ef4444' }
        ],
        buckets: [
          { key: 'all', label: 'All Intimations', fn: () => true },
          { key: 'intimated', label: 'Ready to Register', fn: c => c.status === 'intimated' },
          { key: 'nbnr', label: 'NBNR (Missing Policy)', fn: c => c.status === 'nbnr' },
          { key: 'edar', label: 'e-DAR / Summons', fn: c => !!c.firNo || c.litigated }
        ],
        cols: ['Claim', 'Claimant', 'Policy / Vehicle', 'Status', 'SLA', 'Make / Model', 'Loss Type', 'Loss Date'],
        rowCells: (c) => [
          `<td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${c.slug}">${esc(c.id)}</a><div style="font-size:10.5px;color:var(--muted)">${esc(c.type)}</div></td>`,
          `<td><b>${esc(c.claimant)}</b></td>`,
          `<td><span class="mono">${esc(c.policy || 'Policy missing')}</span><div style="font-size:10.5px;color:var(--muted)">${esc(c.vehicle)}</div></td>`,
          `<td>${TP.claimStatusChip(c)}</td>`,
          `<td>${TP.slaChip(c, p.slug)}</td>`,
          `<td>${esc(TP.makeModelOf ? TP.makeModelOf(c) : (c.makeModel || '—'))}</td>`,
          `<td>${esc(c.loss)}</td>`,
          `<td class="mono">${TP.fmtDate(c.accDate)}</td>`
        ],
        actionLabel: (c) => c.status === 'nbnr' ? 'Attach Policy' : 'Register',
        actionKey: 'register',
        insights: () => `
          <div class="rp-ins-grid">
            <div><b>Intake Channel &amp; Loss Breakdown</b><p style="font-size:12px;color:var(--muted);margin:4px 0 8px">Live distribution across Death, Injury &amp; TPPD intimations.</p>${TP.charts.pieLegend(TP.TYPES.map(t => ({ label: t, value: scope.filter(c => c.type === t).length, color: TP.TYPE_COLORS[t] })).filter(i => i.value > 0), true)}</div>
            <div><b>Failed Ingestion Bucket</b><div style="display:flex;flex-direction:column;gap:6px;margin-top:8px">${(TP.intimatedBucket || []).map(b => `<div style="font-size:11.5px;padding:6px 8px;border:1px solid var(--border);border-radius:7px"><b>${esc(b.id)}</b> (${esc(b.channel)}) — <span style="color:#dc2626">${esc(b.reason)}</span></div>`).join('')}</div></div>
          </div>`
      };
    }

    if (slug === 'call_centre') {
      return {
        primaryBtn: { label: 'Log FNOL Intimation', act: 'new-claim', ico: 'plus' },
        kpis: [
          { id: 'all', label: 'Caller & Intake Queue', val: num(scope.length), ico: 'headset', tone: '#0ea5e9' },
          { id: 'nbnr', label: 'Without Policy No.', val: num(scope.filter(c => !c.policy || c.status === 'nbnr').length), ico: 'search', tone: '#f59e0b' },
          { id: 'griev', label: 'CRM Grievances', val: num(scope.filter(c => c.n % 4 === 0 || (c._crmLogs && c._crmLogs.length)).length), ico: 'alert', tone: '#ef4444' },
          { id: 'today', label: 'Callbacks Due Today', val: num(scope.filter(c => TP.sla(c, p.slug).state === 'today').length), ico: 'calendar', tone: '#8b5cf6' }
        ],
        buckets: [
          { key: 'all', label: 'All Caller Records', fn: () => true },
          { key: 'griev', label: 'CRM Grievances', fn: c => c.n % 4 === 0 || (c._crmLogs && c._crmLogs.length) },
          { key: 'nbnr', label: 'Without Policy No.', fn: c => !c.policy || c.status === 'nbnr' }
        ],
        cols: ['Claim', 'Claimant & Contact', 'Policy / Vehicle', 'Status', 'SLA', 'Make / Model', 'Loss Type', 'Loss Date'],
        rowCells: (c) => [
          `<td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${c.slug}">${esc(c.id)}</a></td>`,
          `<td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">Mob: ${esc(c.mobileNo || 'Not captured')}</div></td>`,
          `<td><span class="mono">${esc(c.policy || 'Policy not captured')}</span><div style="font-size:10.5px;color:var(--muted)">${esc(c.vehicle)}</div></td>`,
          `<td>${TP.claimStatusChip(c)}</td>`,
          `<td>${TP.slaChip(c, p.slug)}</td>`,
          `<td>${esc(TP.makeModelOf ? TP.makeModelOf(c) : (c.makeModel || '—'))}</td>`,
          `<td>${esc(c.loss)}</td>`,
          `<td class="mono">${TP.fmtDate(c.accDate)}</td>`
        ],
        actionLabel: () => 'Log Call / CRM',
        actionKey: 'crm_call',
        insights: () => `<div class="rp-ins-grid"><div><b>Channel Distribution</b>${TP.charts.pieLegend(TP.TYPES.map(t => ({ label: t, value: scope.filter(c => c.type === t).length, color: TP.TYPE_COLORS[t] })).filter(i => i.value > 0), true)}</div><div><b>Service Metrics</b><p style="font-size:12px;color:var(--muted)">NBNR resolution &amp; CRM grievance SLA compliance are tracked live across ${num(scope.length)} caller records.</p></div></div>`
      };
    }

    if (slug === 'claims_approver') {
      return {
        kpis: [
          { id: 'all', label: 'Pending Approvals', val: num(scope.filter(c => c.status === 'pending_approval').length), ico: 'shieldCheck', tone: '#f59e0b' },
          { id: 'offer_made', label: 'Offers Awaiting Sign-Off', val: num(scope.filter(c => c.status === 'offer_made').length), ico: 'file', tone: '#0ea5e9' },
          { id: 'repudiated', label: 'Denial / Repudiations', val: num(scope.filter(c => c.status === 'repudiated').length), ico: 'alert', tone: '#ef4444' },
          { id: 'reopened', label: 'Reopen Requests', val: num(scope.filter(c => c.status === 'reopened').length), ico: 'undo', tone: '#8b5cf6' }
        ],
        buckets: [
          { key: 'all', label: 'All Sign-Off Queue', fn: () => true },
          { key: 'pending_approval', label: 'Pending DoA', fn: c => c.status === 'pending_approval' },
          { key: 'offer_made', label: 'Offers / Compromise', fn: c => c.status === 'offer_made' },
          { key: 'repudiated', label: 'Repudiations', fn: c => c.status === 'repudiated' },
          { key: 'reopened', label: 'Reopen Requests', fn: c => c.status === 'reopened' }
        ],
        cols: ['Claim', 'Claimant', 'Approval Level', 'Reserve', 'Status', 'SLA', 'Make / Model', 'Loss Type', 'Loss Date'],
        rowCells: (c) => {
          const lv = Number(c.reserve) >= 35 ? 'National / Committee' : Number(c.reserve) >= 15 ? 'Zonal / Technical' : 'Branch DoA';
          return [
            `<td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${c.slug}">${esc(c.id)}</a></td>`,
            `<td><b>${esc(c.claimant)}</b></td>`,
            `<td><span class="cc-pill cc-pill-blue">${lv}</span></td>`,
            `<td class="mono"><b>${TP.fmtReserve(c)}</b></td>`,
            `<td>${TP.claimStatusChip(c)}</td>`,
            `<td>${TP.slaChip(c, p.slug)}</td>`,
            `<td>${esc(TP.makeModelOf ? TP.makeModelOf(c) : (c.makeModel || '—'))}</td>`,
            `<td>${esc(c.loss)}</td>`,
            `<td class="mono">${TP.fmtDate(c.accDate)}</td>`
          ];
        },
        actionLabel: () => 'Decide',
        actionKey: 'approve_decide',
        insights: () => `<div><b>Financial Authority Matrix (Maker-Checker Reference)</b><div class="cc-table-wrap" style="margin-top:8px"><table class="cc-table"><thead><tr><th>Tier</th><th>Reserve</th><th>Offer</th><th>Compromise</th><th>Denial</th></tr></thead><tbody>${(TP.AUTHORITY_MATRIX || []).map(m => `<tr><td><b>${esc(m.role)}</b></td><td class="mono">${esc(m.reserve)}</td><td class="mono">${esc(m.offer)}</td><td class="mono">${esc(m.compromise)}</td><td class="mono">${esc(m.denial)}</td></tr>`).join('')}</tbody></table></div></div>`
      };
    }

    if (slug === 'liability_assessor') {
      return {
        kpis: [
          { id: 'liability_assessment', label: 'Liability Cases', val: num(scope.filter(c => c.status === 'liability_assessment').length), ico: 'scale', tone: '#8b5cf6' },
          { id: 'quantum_assessment', label: 'Quantum Assessments', val: num(scope.filter(c => c.status === 'quantum_assessment').length), ico: 'calculator', tone: '#ec4899' },
          { id: 'fatal', label: 'Death / High-Quantum', val: num(scope.filter(c => c.loss === 'Death').length), ico: 'flag', tone: '#ef4444' },
          { id: 'breached', label: 'SLA Breached', val: num(scope.filter(c => TP.sla(c, p.slug).state === 'breached').length), ico: 'alert', tone: '#f59e0b' }
        ],
        buckets: [
          { key: 'all', label: 'All Assessment Queue', fn: () => true },
          { key: 'liability_assessment', label: 'Liability & Statutory Defence', fn: c => c.status === 'liability_assessment' },
          { key: 'quantum_assessment', label: 'Quantum Computation', fn: c => c.status === 'quantum_assessment' },
          { key: 'fatal', label: 'Death / Disability', fn: c => c.loss === 'Death' || c.loss === 'Grievous Injury' }
        ],
        cols: ['Claim', 'Claimant', 'Driver / Vehicle', 'Status', 'Reserve', 'SLA', 'Make / Model', 'Loss Type', 'Loss Date'],
        rowCells: (c) => [
          `<td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${c.slug}">${esc(c.id)}</a></td>`,
          `<td><b>${esc(c.claimant)}</b></td>`,
          `<td>${esc(c.vehicle)}<div style="font-size:10.5px;color:var(--muted)">${esc(c.driver || 'Driver check')}</div></td>`,
          `<td>${TP.claimStatusChip(c)}</td>`,
          `<td class="mono"><b>${TP.fmtReserve(c)}</b></td>`,
          `<td>${TP.slaChip(c, p.slug)}</td>`,
          `<td>${esc(TP.makeModelOf ? TP.makeModelOf(c) : (c.makeModel || '—'))}</td>`,
          `<td>${esc(c.loss)}</td>`,
          `<td class="mono">${TP.fmtDate(c.accDate)}</td>`
        ],
        actionLabel: () => 'Assess',
        actionKey: 'assess_liab',
        insights: () => `<div><b>Quantum Exposure by Loss Category</b>${TP.charts.pieLegend(['Death', 'Grievous Injury', 'Simple Injury', 'TP Property Damage'].map((l, i) => ({ label: l, value: scope.filter(c => c.loss === l).length, color: ['#ef4444', '#f59e0b', '#0ea5e9', '#8b5cf6'][i] })).filter(x => x.value > 0), true)}</div>`
      };
    }

    if (slug === 'legal_officer' || slug === 'advocate') {
      const isAdv = slug === 'advocate';
      return {
        primaryBtn: { label: 'Open Legal Workbench', href: `#/p/${p.slug}/legal`, ico: 'gavel' },
        kpis: [
          { id: 'all', label: isAdv ? 'Assigned Briefs' : 'Active Litigation', val: num(scope.length), ico: 'gavel', tone: '#6366f1' },
          { id: 'ws_due', label: 'Written Statements Due', val: num(scope.filter(c => c.status === 'ws_due').length), ico: 'file', tone: '#ef4444' },
          { id: 'under_trial', label: 'Under Trial / Hearings', val: num(scope.filter(c => c.status === 'under_trial').length), ico: 'calendar', tone: '#8b5cf6' },
          { id: 'lok_adalat', label: isAdv ? 'Lok Adalat Sittings' : 'Awards & Appeals', val: num(scope.filter(c => isAdv ? c.status === 'lok_adalat' : ['award_passed', 'award_compliance', 'appeal'].includes(c.status)).length), ico: 'scale', tone: '#f59e0b' }
        ],
        buckets: isAdv ? [
          { key: 'all', label: 'All Assigned Briefs', fn: () => true },
          { key: 'ws_due', label: 'WS Filing Due', fn: c => c.status === 'ws_due' },
          { key: 'under_trial', label: 'Under Trial', fn: c => c.status === 'under_trial' },
          { key: 'lok_adalat', label: 'Lok Adalat', fn: c => c.status === 'lok_adalat' }
        ] : [
          { key: 'all', label: 'All Court Matters', fn: () => true },
          { key: 'ws_due', label: 'WS Due', fn: c => c.status === 'ws_due' },
          { key: 'under_trial', label: 'Under Trial', fn: c => c.status === 'under_trial' },
          { key: 'awards', label: 'Awards & Appeals', fn: c => ['award_passed', 'award_compliance', 'appeal'].includes(c.status) }
        ],
        cols: ['Claim', 'MCOP / Court', 'Advocate', 'Hearing Date', 'Status', 'SLA', 'Make / Model', 'Loss Type', 'Loss Date'],
        rowCells: (c) => [
          `<td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${c.slug}">${esc(c.id)}</a><div style="font-size:10.5px;color:var(--muted)">${esc(c.claimant)}</div></td>`,
          `<td><b>${esc(c.caseNo || 'Summons')}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.court || c.city)}</div></td>`,
          `<td>${esc(c.advocate || 'To appoint')}</td>`,
          `<td class="mono">${c.nextHearing ? 'Scheduled: ' + TP.fmtDate(c.nextHearing) : (c.hearing ? TP.fmtDate(c.hearing) : '—')}</td>`,
          `<td>${TP.claimStatusChip(c)}</td>`,
          `<td>${TP.slaChip(c, p.slug)}</td>`,
          `<td>${esc(TP.makeModelOf ? TP.makeModelOf(c) : (c.makeModel || '—'))}</td>`,
          `<td>${esc(c.loss)}</td>`,
          `<td class="mono">${TP.fmtDate(c.accDate)}</td>`
        ],
        actionLabel: () => isAdv ? 'Update Case' : 'Legal Review',
        actionKey: 'advocate_update',
        insights: () => `<div><b>Matters by Court / Tribunal</b><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${[...new Set(scope.map(c => c.court).filter(Boolean))].map(ct => `<span class="cc-pill cc-pill-blue">${esc(ct)}: <b>${scope.filter(c => c.court === ct).length}</b></span>`).join('')}</div></div>`
      };
    }

    if (slug === 'surveyor') {
      return {
        kpis: [
          { id: 'all', label: 'Assigned TPPD Surveys', val: num(scope.length), ico: 'wrench', tone: '#ec4899' },
          { id: 'under_investigation', label: 'Inspection Pending', val: num(scope.filter(c => c.status === 'under_investigation').length), ico: 'clock', tone: '#f59e0b' },
          { id: 'quantum_assessment', label: 'Estimates Under Review', val: num(scope.filter(c => c.status === 'quantum_assessment').length), ico: 'file', tone: '#2563eb' },
          { id: 'breached', label: 'Overdue Surveys', val: num(scope.filter(c => TP.sla(c, p.slug).state === 'breached').length), ico: 'alert', tone: '#ef4444' }
        ],
        buckets: [
          { key: 'all', label: 'All TPPD Queue', fn: () => true },
          { key: 'under_investigation', label: 'Spot Inspection Pending', fn: c => c.status === 'under_investigation' },
          { key: 'quantum_assessment', label: 'Repair Estimate & Depreciation', fn: c => c.status === 'quantum_assessment' }
        ],
        cols: ['Claim', 'Claimant & City', 'TP Property / Vehicle', 'Reserve Estimate', 'Status', 'SLA', 'Make / Model', 'Loss Type', 'Loss Date'],
        rowCells: (c) => [
          `<td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${c.slug}">${esc(c.id)}</a></td>`,
          `<td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.city)}</div></td>`,
          `<td><span class="mono">${esc(c.vehicle)}</span></td>`,
          `<td class="mono"><b>${TP.fmtReserve(c)}</b></td>`,
          `<td>${TP.claimStatusChip(c)}</td>`,
          `<td>${TP.slaChip(c, p.slug)}</td>`,
          `<td>${esc(TP.makeModelOf ? TP.makeModelOf(c) : (c.makeModel || '—'))}</td>`,
          `<td>${esc(c.loss)}</td>`,
          `<td class="mono">${TP.fmtDate(c.accDate)}</td>`
        ],
        actionLabel: () => 'Submit Survey',
        actionKey: 'survey_submit',
        insights: () => `<div><b>TPPD Survey Exposure</b><p style="font-size:12px;color:var(--muted);margin-top:4px">Total TPPD reserve in active survey queue: <b>${TP.fmtLakh(scope.reduce((s, c) => s + (Number(c.reserve) || 0), 0))}</b> across ${num(scope.length)} claims.</p></div>`
      };
    }

    if (slug === 'finance') {
      return {
        kpis: [
          { id: 'payment_initiated', label: 'Payments Initiated', val: num(scope.filter(c => c.status === 'payment_initiated').length), ico: 'banknote', tone: '#2563eb' },
          { id: 'payment_failed', label: 'Failed / Returned', val: num(scope.filter(c => c.status === 'payment_failed').length), ico: 'alert', tone: '#ef4444' },
          { id: 'award_compliance', label: 'Awards / Statutory Deposit', val: num(scope.filter(c => c.status === 'award_compliance').length), ico: 'scale', tone: '#f59e0b' },
          { id: 'paid', label: 'Paid (Awaiting Closure)', val: num(scope.filter(c => c.status === 'paid').length), ico: 'checkCircle', tone: '#10b981' }
        ],
        buckets: [
          { key: 'all', label: 'All Payout Queue', fn: () => true },
          { key: 'payment_initiated', label: 'Initiated', fn: c => c.status === 'payment_initiated' },
          { key: 'payment_failed', label: 'Failed / Reissue', fn: c => c.status === 'payment_failed' },
          { key: 'award_compliance', label: 'Award Deposits', fn: c => c.status === 'award_compliance' },
          { key: 'paid', label: 'Paid', fn: c => c.status === 'paid' }
        ],
        cols: ['Claim', 'Payee / Claimant', 'Payable Reserve', 'Status', 'UTR / Bank', 'SLA', 'Make / Model', 'Loss Type', 'Loss Date'],
        rowCells: (c) => [
          `<td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${c.slug}">${esc(c.id)}</a></td>`,
          `<td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.court || c.city)}</div></td>`,
          `<td class="mono"><b>${TP.fmtReserve(c)}</b></td>`,
          `<td>${TP.claimStatusChip(c)}</td>`,
          `<td class="mono">${esc(c._utr || (c.status === 'paid' ? 'UTR Verified' : 'Penny-drop Ready'))}</td>`,
          `<td>${TP.slaChip(c, p.slug)}</td>`,
          `<td>${esc(TP.makeModelOf ? TP.makeModelOf(c) : (c.makeModel || '—'))}</td>`,
          `<td>${esc(c.loss)}</td>`,
          `<td class="mono">${TP.fmtDate(c.accDate)}</td>`
        ],
        actionLabel: (c) => c.status === 'payment_failed' ? 'Reissue' : (c.status === 'paid' ? 'Receipt' : 'Pay'),
        actionKey: 'finance_pay',
        insights: () => `<div><b>Payment Pipeline Exposure</b>${TP.charts.pieLegend(['payment_initiated', 'payment_failed', 'award_compliance', 'paid'].map(st => ({ label: TP.STATUS[st].label, value: scope.filter(c => c.status === st).length, color: TP.TONES[TP.STATUS[st].tone] })).filter(x => x.value > 0), true)}</div>`
      };
    }

    if (slug === 'recovery') {
      return {
        kpis: [
          { id: 'all', label: 'Active Recovery Cases', val: num(scope.length), ico: 'refresh', tone: '#f97316' },
          { id: 'payrec', label: 'Pay-and-Recover (Owner)', val: num(scope.filter(c => c.litigated).length), ico: 'gavel', tone: '#8b5cf6' },
          { id: 'tppd', label: 'Inter-Insurer / Excess', val: num(scope.filter(c => !c.litigated).length), ico: 'banknote', tone: '#2563eb' },
          { id: 'val', label: 'Recoverable Value', val: TP.fmtLakh(scope.reduce((s, c) => s + (Number(c.reserve) || 0), 0)), ico: 'wallet', tone: '#10b981' }
        ],
        buckets: [
          { key: 'all', label: 'All Recovery Queue', fn: () => true },
          { key: 'payrec', label: 'Owner Pay-and-Recover', fn: c => c.litigated },
          { key: 'tppd', label: 'Inter-Insurer / Refund', fn: c => !c.litigated }
        ],
        cols: ['Claim', 'Insured / Counter-Party', 'Court / Jurisdiction', 'Recoverable Amt', 'Recovered', 'SLA'],
        rowCells: (c) => [
          `<td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${c.slug}">${esc(c.id)}</a></td>`,
          `<td><b>${esc(c.insured || c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.loss)}</div></td>`,
          `<td>${esc(c.court || c.city)}</td>`,
          `<td class="mono"><b>${TP.fmtReserve(c)}</b></td>`,
          `<td class="mono" style="color:#15803d">₹${Number(c._recoveredAmt || 0).toFixed(1)}L</td>`,
          `<td>${TP.slaChip(c, p.slug)}</td>`
        ],
        actionLabel: () => 'Log Receipt',
        actionKey: 'recovery_log',
        insights: () => `<div><b>Recovery Portfolio Summary</b><p style="font-size:12px;color:var(--muted);margin-top:4px">Tracking ${num(scope.length)} post-payment recovery matters totaling <b>${TP.fmtLakh(scope.reduce((s, c) => s + (Number(c.reserve) || 0), 0))}</b>.</p></div>`
      };
    }

    if (slug === 'qc') {
      return {
        kpis: [
          { id: 'all', label: 'QC Sample Queue', val: num(scope.length), ico: 'clipboardCheck', tone: '#14b8a6' },
          { id: 'passed', label: 'Audits Passed', val: num(scope.filter(c => (c._qcResult || (c.n % 7 === 0 ? 'Observation' : 'Passed')) === 'Passed').length), ico: 'checkCircle', tone: '#10b981' },
          { id: 'obs', label: 'Observations Flagged', val: num(scope.filter(c => c._qcResult === 'Observation Raised' || (!c._qcResult && c.n % 7 === 0)).length), ico: 'alert', tone: '#ef4444' },
          { id: 'paid', label: 'Pre-Payment Closed Audit', val: num(scope.filter(c => c.status === 'paid').length), ico: 'wallet', tone: '#2563eb' }
        ],
        buckets: [
          { key: 'all', label: 'All QC Sampled', fn: () => true },
          { key: 'obs', label: 'Observations Raised', fn: c => c._qcResult === 'Observation Raised' || (!c._qcResult && c.n % 7 === 0) },
          { key: 'paid', label: 'Pre-Closure Paid', fn: c => c.status === 'paid' }
        ],
        cols: ['Claim', 'Claimant', 'Handler', 'Reserve / Paid', 'Status', 'QC Audit Result', 'Make / Model', 'Loss Type', 'Loss Date'],
        rowCells: (c) => {
          const res = c._qcResult || (c.n % 7 === 0 ? 'Observation Raised' : 'Passed');
          return [
            `<td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${c.slug}">${esc(c.id)}</a></td>`,
            `<td><b>${esc(c.claimant)}</b></td>`,
            `<td>${esc(c.handler || 'Unassigned')}</td>`,
            `<td class="mono">${TP.fmtReserve(c)}</td>`,
            `<td>${TP.claimStatusChip(c)}</td>`,
            `<td><span class="cc-pill ${res === 'Passed' ? 'cc-pill-green' : 'cc-pill-amber'}">${esc(res)}</span></td>`,
            `<td>${esc(TP.makeModelOf ? TP.makeModelOf(c) : (c.makeModel || '—'))}</td>`,
            `<td>${esc(c.loss)}</td>`,
            `<td class="mono">${TP.fmtDate(c.accDate)}</td>`
          ];
        },
        actionLabel: () => 'Audit',
        actionKey: 'qc_audit',
        insights: () => `<div><b>QC Defect Rate &amp; Sample Outcomes</b>${TP.charts.pieLegend([{ label: 'Passed', value: scope.filter(c => (c._qcResult || (c.n % 7 === 0 ? 'Observation Raised' : 'Passed')) === 'Passed').length, color: '#10b981' }, { label: 'Observation Raised', value: scope.filter(c => c._qcResult === 'Observation Raised' || (!c._qcResult && c.n % 7 === 0)).length, color: '#f59e0b' }], true)}</div>`
      };
    }

    if (slug === 'investigation_unit') {
      return {
        kpis: [
          { id: 'all', label: 'Unit Investigation Referrals', val: num(scope.length), ico: 'shield', tone: '#2563eb' },
          { id: 'fraud', label: 'Watchlist / Fraud Triggers', val: num(scope.filter(c => c.fraudTrigger).length), ico: 'alert', tone: '#ef4444' },
          { id: 'legal', label: 'Legal Feedback Required', val: num(scope.filter(c => c.litigated).length), ico: 'gavel', tone: '#8b5cf6' },
          { id: 'breached', label: 'Overdue Investigation TAT', val: num(scope.filter(c => TP.sla(c, p.slug).state === 'breached').length), ico: 'clock', tone: '#f59e0b' }
        ],
        buckets: [
          { key: 'all', label: 'All Unit Queue', fn: () => true },
          { key: 'fraud', label: 'SIU Watchlist / Fraud', fn: c => !!c.fraudTrigger },
          { key: 'legal', label: 'Legal Feedback Loop', fn: c => c.litigated }
        ],
        cols: ['Claim', 'Claimant & Accident Spot', 'Watchlist / SIU', 'Investigator', 'Status', 'SLA', 'Make / Model', 'Loss Type', 'Loss Date'],
        rowCells: (c) => [
          `<td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${c.slug}">${esc(c.id)}</a></td>`,
          `<td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.city)} · ${esc(c.ps || 'PS')}</div></td>`,
          `<td>${c.fraudTrigger ? '<span class="cc-pill cc-pill-red">Fraud Trigger / Watchlist</span>' : `<span class="cc-pill cc-pill-slate">${esc(c._siuStatus || 'Standard Referral')}</span>`}</td>`,
          `<td>${esc(c._assignedInvestigator || 'Southern Motor Investigations')}</td>`,
          `<td>${TP.claimStatusChip(c)}</td>`,
          `<td>${TP.slaChip(c, p.slug)}</td>`,
          `<td>${esc(TP.makeModelOf ? TP.makeModelOf(c) : (c.makeModel || '—'))}</td>`,
          `<td>${esc(c.loss)}</td>`,
          `<td class="mono">${TP.fmtDate(c.accDate)}</td>`
        ],
        actionLabel: () => 'Manage SIU',
        actionKey: 'siu_dispose',
        insights: () => `<div><b>SIU Watchlist &amp; Fraud Disposition</b><p style="font-size:12px;color:var(--muted);margin-top:4px">${num(scope.filter(c => c.fraudTrigger).length)} active Watchlist / Fraud flagged claims under Investigation Unit oversight.</p></div>`
      };
    }

    if (slug === 'investigation') {
      return {
        kpis: [
          { id: 'all', label: 'Assigned Field Cases', val: num(scope.length), ico: 'searchCheck', tone: '#14b8a6' },
          { id: 'pending', label: 'Vehicle & DL Checks Due', val: num(scope.filter(c => !c._fieldVerified).length), ico: 'car', tone: '#2563eb' },
          { id: 'income', label: 'Income & Dependency', val: num(scope.filter(c => c.loss === 'Death' || c.loss === 'Grievous Injury').length), ico: 'users', tone: '#8b5cf6' },
          { id: 'breached', label: 'Overdue Field Reports', val: num(scope.filter(c => TP.sla(c, p.slug).state === 'breached').length), ico: 'alert', tone: '#ef4444' }
        ],
        buckets: [
          { key: 'all', label: 'All Field Cases', fn: () => true },
          { key: 'pending', label: 'Verification Pending', fn: c => !c._fieldVerified },
          { key: 'income', label: 'Death / Dependency Checks', fn: c => c.loss === 'Death' || c.loss === 'Grievous Injury' }
        ],
        cols: ['Claim', 'Claimant & Spot', 'Vehicle / FIR', 'Verification Scope', 'Field Status', 'SLA'],
        rowCells: (c) => [
          `<td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${c.slug}">${esc(c.id)}</a></td>`,
          `<td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.city)} · ${esc(c.ps || 'PS')}</div></td>`,
          `<td><span class="mono">${esc(c.vehicle)}</span><div style="font-size:10.5px;color:var(--muted)">${esc(c.firNo || 'FIR pending')}</div></td>`,
          `<td>${c.loss === 'Death' ? 'Vehicle, DL &amp; Income/Dependency' : 'Vehicle, DL &amp; Owner Auth'}</td>`,
          `<td><span class="cc-pill ${c._fieldVerified ? 'cc-pill-green' : 'cc-pill-amber'}">${c._fieldVerified ? 'Report Submitted' : 'Field Pending'}</span></td>`,
          `<td>${TP.slaChip(c, p.slug)}</td>`
        ],
        actionLabel: () => 'Verify',
        actionKey: 'inv_verify',
        insights: () => `<div><b>Field Verification Breakdown</b>${TP.charts.pieLegend([{ label: 'Submitted', value: scope.filter(c => c._fieldVerified).length, color: '#10b981' }, { label: 'Field Pending', value: scope.filter(c => !c._fieldVerified).length, color: '#f59e0b' }], true)}</div>`
      };
    }

    if (slug === 'external_assessor') {
      return {
        kpis: [
          { id: 'all', label: 'Expert Referrals', val: num(scope.length), ico: 'activity', tone: '#f97316' },
          { id: 'med', label: 'Medical & Disability Board', val: num(scope.filter(c => c.loss === 'Grievous Injury').length), ico: 'shieldCheck', tone: '#8b5cf6' },
          { id: 'tppd', label: 'TPPD Technical Review', val: num(scope.filter(c => c.loss === 'TP Property Damage').length), ico: 'wrench', tone: '#0ea5e9' },
          { id: 'done', label: 'Opinions Completed', val: num(scope.filter(c => c._expertReviewed).length), ico: 'checkCircle', tone: '#10b981' }
        ],
        buckets: [
          { key: 'all', label: 'All Referrals', fn: () => true },
          { key: 'med', label: 'Medical / Disability', fn: c => c.loss === 'Grievous Injury' },
          { key: 'tppd', label: 'TPPD Technical', fn: c => c.loss === 'TP Property Damage' }
        ],
        cols: ['Claim', 'Claimant & Injury/Damage', 'Referral Scope', 'Reserve', 'Opinion Status', 'SLA'],
        rowCells: (c) => [
          `<td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${c.slug}">${esc(c.id)}</a></td>`,
          `<td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.loss)}</div></td>`,
          `<td>${c.loss === 'TP Property Damage' ? 'TPPD Technical Evaluation' : 'Medical Expense &amp; Disability Board'}</td>`,
          `<td class="mono">${TP.fmtReserve(c)}</td>`,
          `<td><span class="cc-pill ${c._expertReviewed ? 'cc-pill-green' : 'cc-pill-amber'}">${c._expertReviewed ? 'Opinion Submitted' : 'Awaiting Review'}</span></td>`,
          `<td>${TP.slaChip(c, p.slug)}</td>`
        ],
        actionLabel: () => 'Submit Opinion',
        actionKey: 'expert_assess',
        insights: () => `<div><b>Medical &amp; Technical Referral Split</b>${TP.charts.pieLegend([{ label: 'Medical / Disability', value: scope.filter(c => c.loss === 'Grievous Injury').length, color: '#8b5cf6' }, { label: 'TPPD Technical', value: scope.filter(c => c.loss === 'TP Property Damage').length, color: '#0ea5e9' }], true)}</div>`
      };
    }

    return null;
  }

  /* ---------- Specialized MIS Workspace ---------- */
  function renderMisWorkspace(p) {
    const all = TP.claims;
    const reps = TP.reportsOf ? TP.reportsOf(p) : [];
    let showIns = false;
    let qText = '';
    let repPage = 1;
    let sampPage = 1;

    const runReportModal = (rep) => {
      const reg = all.filter(c => c.regDate).length;
      const os = all.filter(c => !isClosed(c)).length;
      const paid = all.filter(c => c.status === 'paid' || c.status === 'closed').length;
      const lit = all.filter(c => c.litigated).length;
      const resTotal = all.reduce((s, c) => s + (Number(c.reserve) || 0), 0);
      TP.openModal(`
        <div class="modal-h">
          <div class="ico-tile" style="--c:#06b6d4">${icon('chart', 18)}</div>
          <h3>${esc(rep[2])}</h3>
          <button type="button" class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 18)}</button>
        </div>
        <div class="modal-b">
          <p style="font-size:12.5px;color:var(--muted);margin:0 0 12px">${esc(rep[3])}</p>
          <table class="cc-table">
            <thead><tr><th>Portfolio Indicator</th><th>Live Store Value</th></tr></thead>
            <tbody>
              <tr><td>Total TP Portfolio</td><td class="mono"><b>${num(all.length)} claims</b></td></tr>
              <tr><td>Registered Claims</td><td class="mono">${num(reg)}</td></tr>
              <tr><td>Outstanding Active</td><td class="mono">${num(os)}</td></tr>
              <tr><td>Litigated / MACT Matters</td><td class="mono">${num(lit)}</td></tr>
              <tr><td>Paid / Closed</td><td class="mono">${num(paid)}</td></tr>
              <tr><td>Reserve Exposure</td><td class="mono"><b>₹${(resTotal / 100).toFixed(2)} Cr</b></td></tr>
            </tbody>
          </table>
        </div>
        <div class="modal-f">
          <button type="button" class="btn" data-act="close">Close</button>
          <button type="button" class="btn primary" id="mis-exp-btn">${icon('download', 13)} Export CSV</button>
        </div>
      `);
      const eb = document.getElementById('mis-exp-btn');
      if (eb) eb.onclick = () => { TP.exportCSV(all.slice(0, 150), 'mis-report-' + rep[0], p.slug); TP.toast('Report exported', 'download'); };
    };

    const renderHtml = () => {
      const filtered = reps.filter(r => !qText || (r[2] + ' ' + r[3]).toLowerCase().includes(qText.toLowerCase()));
      const sampFiltered = all.filter(c => !qText || [c.id, c.claimant, c.loss, c.stage].some(x => String(x || '').toLowerCase().includes(qText.toLowerCase())));
      return `
        <div class="rp-root">
          ${roleHeader(p, 'MIS, Regulatory & BI Workspace', 'Consolidated registers, regulatory extracts, loss control & SLA analytics (Read-Only)', `
            <button type="button" class="btn sm" id="rp-toggle-ins">${icon('chart', 13)} ${showIns ? 'Hide Insights' : 'Show Insights'}</button>
          `)}
          <div class="rp-kpi-grid">
            <div class="cc-kpi"><div class="cc-kpi-icon-box" style="background:#2563eb18;color:#2563eb">${icon('folder', 17)}</div><div class="cc-kpi-body"><span class="cc-kpi-label">Portfolio Claims</span><b class="cc-kpi-val">${num(all.length)}</b></div></div>
            <div class="cc-kpi"><div class="cc-kpi-icon-box" style="background:#7c3aed18;color:#7c3aed">${icon('gavel', 17)}</div><div class="cc-kpi-body"><span class="cc-kpi-label">Litigated Register</span><b class="cc-kpi-val">${num(all.filter(c => c.litigated).length)}</b></div></div>
            <div class="cc-kpi"><div class="cc-kpi-icon-box" style="background:#f59e0b18;color:#f59e0b">${icon('banknote', 17)}</div><div class="cc-kpi-body"><span class="cc-kpi-label">Reserve Exposure</span><b class="cc-kpi-val">${TP.fmtLakh(all.reduce((s, c) => s + (Number(c.reserve) || 0), 0))}</b></div></div>
            <div class="cc-kpi"><div class="cc-kpi-icon-box" style="background:#06b6d418;color:#06b6d4">${icon('chart', 17)}</div><div class="cc-kpi-body"><span class="cc-kpi-label">Catalogue Reports</span><b class="cc-kpi-val">${reps.length}</b></div></div>
          </div>
          ${showIns ? `<section class="cc-card"><div class="rp-ins-grid"><div><b>Portfolio by Stage</b>${TP.charts.pieLegend(TP.STAGES.map(s => ({ label: s.key, value: all.filter(c => c.stage === s.key).length, color: s.color })), true)}</div><div><b>Loss Category Distribution</b>${TP.charts.pieLegend(['Death', 'Grievous Injury', 'Simple Injury', 'TP Property Damage'].map((l, i) => ({ label: l, value: all.filter(c => c.loss === l).length, color: ['#ef4444', '#f59e0b', '#0ea5e9', '#8b5cf6'][i] })), true)}</div></div></section>` : ''}
          <div class="rp-split">
            ${renderTableCard({
              id: 'mis-cat',
              scrollCls: 'rp-table-scroll--split',
              toolbarHtml: `<div class="rp-toolbar"><h3>Statutory &amp; BI Reports</h3><input type="text" id="mis-search" class="select sm" style="min-width:170px" placeholder="Filter reports…" value="${esc(qText)}"></div>`,
              cols: ['Report Name', 'Description', 'Category', 'Action'],
              allRows: filtered,
              page: repPage,
              size: 10,
              noun: 'reports',
              minWidth: 560,
              stickyActions: true,
              rowHtml: r => `
                <tr>
                  <td><b>${esc(r[2])}</b></td>
                  <td style="font-size:11.5px;color:var(--muted);white-space:normal;min-width:200px">${esc(r[3])}</td>
                  <td>${TP.chip(r[7], r[7] === 'Mandatory' ? '#2563eb' : '#f59e0b')}</td>
                  <td><button type="button" class="btn sm primary" data-mis-run="${r[0]}">${icon('activity', 12)} Run</button></td>
                </tr>`
            })}
            ${renderTableCard({
              id: 'mis-samp',
              scrollCls: 'rp-table-scroll--split',
              toolbarHtml: `<h3>Portfolio Inspection Register</h3>`,
              cols: ['Claim', 'Claimant', 'Status', 'Reserve', 'Make / Model', 'Loss Type', 'Loss Date', 'Inspect'],
              allRows: sampFiltered,
              page: sampPage,
              size: 10,
              noun: 'claims',
              minWidth: 720,
              stickyActions: true,
              rowHtml: c => `<tr><td class="mono"><b>${esc(c.id)}</b></td><td>${esc(c.claimant)}</td><td>${TP.claimStatusChip(c)}</td><td class="mono">${TP.fmtReserve(c)}</td><td>${esc(TP.makeModelOf ? TP.makeModelOf(c) : (c.makeModel || '—'))}</td><td>${esc(c.loss)}</td><td class="mono">${TP.fmtDate(c.accDate)}</td><td><a class="icon-btn" href="#/p/${p.slug}/claim/${c.slug}" title="View Claim 360">${icon('eye', 14)}</a></td></tr>`
            })}
          </div>
        </div>`;
    };

    return {
      html: renderHtml(),
      after(root) {
        if (!root) return;
        const bind = () => {
          const ins = root.querySelector('#rp-toggle-ins');
          if (ins) ins.onclick = () => { showIns = !showIns; root.innerHTML = renderHtml(); bind(); };
          const sr = root.querySelector('#mis-search');
          if (sr) sr.oninput = () => { qText = sr.value; repPage = 1; sampPage = 1; root.innerHTML = renderHtml(); bind(); };
          root.querySelectorAll('[data-mis-run]').forEach(b => {
            b.onclick = () => { const rep = reps.find(r => r[0] === +b.dataset.misRun); if (rep) runReportModal(rep); };
          });
          bindPagers(root, (id, np) => {
            if (id === 'mis-cat') repPage = np; else sampPage = np;
            root.innerHTML = renderHtml(); bind();
          });
        };
        bind();
      }
    };
  }

  /* ---------- Specialized Admin Workspace ---------- */
  function renderAdminWorkspace(p) {
    let tab = 'exceptions';
    let showIns = false;
    let qText = '';
    let page = 1;
    const scope = TP.scopeOf(p);

    const openNewProviderModal = (refresh) => {
      openModalWithForm('Empanel / Create Provider Code', 'users', '#2563eb', `
        <div class="field"><label>Provider Type</label><select id="adm-pt"><option>Advocate</option><option>Investigator</option><option>Surveyor</option></select></div>
        <div class="field"><label>Provider Code *</label><input type="text" id="adm-pc" value="PRV-${300 + (TP.PROVIDERS || []).length}"></div>
        <div class="field full"><label>Full Name / Agency *</label><input type="text" id="adm-pn" placeholder="e.g. Adv. R. Madhavan / Apex Surveyors"></div>
        <div class="field full"><label>Jurisdiction / Court *</label><input type="text" id="adm-pj" value="MACT Chennai · High Court"></div>
      `, 'Create Provider Code', () => {
        const code = (document.getElementById('adm-pc').value || '').trim();
        const name = (document.getElementById('adm-pn').value || '').trim();
        if (!code || !name) { TP.toast('Code and Name are required', 'alert'); return; }
        TP.PROVIDERS.unshift({
          code, name, type: document.getElementById('adm-pt').value,
          jurisdiction: document.getElementById('adm-pj').value.trim(),
          panelStatus: 'Active', outcomeScore: 85, avgCost: 0.3, avgTat: 14, rating: 4.5
        });
        TP.closeAll(); TP.toast(`Created provider ${code}: ${name}`, 'check'); refresh();
      });
    };

    const renderHtml = () => {
      const ql = qText.toLowerCase();
      let tableHtml = '';
      if (tab === 'exceptions') {
        const rows = scope.filter(c => !ql || [c.id, c.claimant, c.status].some(x => String(x || '').toLowerCase().includes(ql)));
        tableHtml = renderTableCard({
          id: 'adm-exc',
          toolbarHtml: `<div class="rp-toolbar"><input type="text" id="adm-q" class="select sm" style="min-width:220px" placeholder="Search claim, claimant…" value="${esc(qText)}"></div>`,
          cols: ['Claim', 'Claimant', 'Exception Type', 'Status', 'Reserve', 'Make / Model', 'Loss Type', 'Loss Date', 'Inspect'],
          allRows: rows, page, size: 12, noun: 'exceptions', stickyActions: true,
          rowHtml: c => `<tr><td class="mono"><b>${esc(c.id)}</b></td><td>${esc(c.claimant)}</td><td>${c.status === 'nbnr' ? 'NBNR Missing Policy' : 'Payment Failure / Return'}</td><td>${TP.claimStatusChip(c)}</td><td class="mono">${TP.fmtReserve(c)}</td><td>${esc(TP.makeModelOf ? TP.makeModelOf(c) : (c.makeModel || '—'))}</td><td>${esc(c.loss)}</td><td class="mono">${TP.fmtDate(c.accDate)}</td><td><a class="icon-btn" href="#/p/${p.slug}/claim/${c.slug}" title="View Claim">${icon('eye', 14)}</a></td></tr>`
        });
      } else if (tab === 'matrices') {
        const rows = TP.AUTHORITY_MATRIX || [];
        tableHtml = renderTableCard({
          id: 'adm-mat',
          toolbarHtml: '<h3>Financial Authority Matrix</h3>',
          cols: ['Role / Tier', 'Reserve', 'Offer', 'Compromise', 'Denial'],
          allRows: rows, page, size: 12, noun: 'authority tiers', stickyActions: false,
          rowHtml: m => `<tr><td><b>${esc(m.role)}</b></td><td class="mono">${esc(m.reserve)}</td><td class="mono">${esc(m.offer)}</td><td class="mono">${esc(m.compromise)}</td><td class="mono">${esc(m.denial)}</td></tr>`
        });
      } else if (tab === 'sla') {
        const rows = TP.SLA_PARAMS || [];
        tableHtml = renderTableCard({
          id: 'adm-sla',
          toolbarHtml: '<h3>SLA &amp; TAT Rules</h3>',
          cols: ['Stage', 'Claim Type', 'Target TAT', 'Auto-Escalation', 'Statutory Rule'],
          allRows: rows, page, size: 12, noun: 'SLA rules', stickyActions: false,
          rowHtml: s => `<tr><td><b>${esc(s.stage)}</b></td><td>${esc(s.claimType)}</td><td class="mono">${s.targetDays}d</td><td>${esc(s.escL1)} &rarr; ${esc(s.escL2)}</td><td>${esc(s.statutory)}</td></tr>`
        });
      } else {
        const rows = (TP.PROVIDERS || []).filter(x => !ql || (x.name + ' ' + x.code + ' ' + x.type).toLowerCase().includes(ql));
        tableHtml = renderTableCard({
          id: 'adm-prv',
          toolbarHtml: `<div class="rp-toolbar"><input type="text" id="adm-q" class="select sm" style="min-width:220px" placeholder="Search provider code or name…" value="${esc(qText)}"></div><button type="button" class="btn sm primary" id="adm-new-prv">${icon('plus', 13)} Create Provider Code</button>`,
          cols: ['Code', 'Provider Name', 'Type', 'Jurisdiction', 'Panel Status', 'Rating'],
          allRows: rows, page, size: 12, noun: 'providers', stickyActions: false,
          rowHtml: x => `<tr><td class="mono"><b>${esc(x.code)}</b></td><td>${esc(x.name)}</td><td>${esc(x.type)}</td><td>${esc(x.jurisdiction)}</td><td><span class="cc-pill ${x.panelStatus === 'Active' ? 'cc-pill-green' : 'cc-pill-amber'}">${esc(x.panelStatus)}</span></td><td>★ ${x.rating.toFixed(1)}</td></tr>`
        });
      }

      return `
        <div class="rp-root">
          ${roleHeader(p, 'System Administration & Masters', 'Configure statuses, reserve & authority matrices, SLA rules, provider empanelment & exceptions', `
            <button type="button" class="btn sm" id="rp-toggle-ins">${icon('chart', 13)} ${showIns ? 'Hide Insights' : 'Show Insights'}</button>
          `)}
          <div class="rp-kpi-grid">
            <div class="cc-kpi"><div class="cc-kpi-icon-box" style="background:#ef444418;color:#ef4444">${icon('alert', 17)}</div><div class="cc-kpi-body"><span class="cc-kpi-label">Exceptions (NBNR / Failed Pay)</span><b class="cc-kpi-val">${num(scope.length)}</b></div></div>
            <div class="cc-kpi"><div class="cc-kpi-icon-box" style="background:#2563eb18;color:#2563eb">${icon('sliders', 17)}</div><div class="cc-kpi-body"><span class="cc-kpi-label">Configured Claim Statuses</span><b class="cc-kpi-val">${Object.keys(TP.STATUS).length}</b></div></div>
            <div class="cc-kpi"><div class="cc-kpi-icon-box" style="background:#10b98118;color:#10b981">${icon('briefcase', 17)}</div><div class="cc-kpi-body"><span class="cc-kpi-label">Empanelled Providers</span><b class="cc-kpi-val">${(TP.PROVIDERS || []).length}</b></div></div>
            <div class="cc-kpi"><div class="cc-kpi-icon-box" style="background:#f59e0b18;color:#f59e0b">${icon('flag', 17)}</div><div class="cc-kpi-body"><span class="cc-kpi-label">Deactivation Requests</span><b class="cc-kpi-val">${(TP.PROVIDER_REQUESTS || []).length}</b></div></div>
          </div>
          ${showIns ? `<section class="cc-card"><b>Platform Rule &amp; Integration Coverage</b><p style="font-size:12px;color:var(--muted);margin:6px 0 0">PAS Policy Lookup, Sarathi DL, Vahan RC, e-DAR Ingestion, Core Banking Payout &amp; CRM Gateway operational.</p></section>` : ''}
          <div class="tabs" style="margin:0">
            <button type="button" class="tab ${tab === 'exceptions' ? 'active' : ''}" data-adm-tab="exceptions">Exceptions Queue</button>
            <button type="button" class="tab ${tab === 'matrices' ? 'active' : ''}" data-adm-tab="matrices">Authority &amp; Reserve Matrix</button>
            <button type="button" class="tab ${tab === 'sla' ? 'active' : ''}" data-adm-tab="sla">SLA &amp; TAT Rules</button>
            <button type="button" class="tab ${tab === 'providers' ? 'active' : ''}" data-adm-tab="providers">Empanelment &amp; Codes</button>
          </div>
          ${tableHtml}
        </div>`;
    };

    return {
      html: renderHtml(),
      after(root) {
        if (!root) return;
        const bind = () => {
          const ins = root.querySelector('#rp-toggle-ins');
          if (ins) ins.onclick = () => { showIns = !showIns; root.innerHTML = renderHtml(); bind(); };
          root.querySelectorAll('[data-adm-tab]').forEach(b => b.onclick = () => { tab = b.dataset.admTab; page = 1; qText = ''; root.innerHTML = renderHtml(); bind(); });
          const qIn = root.querySelector('#adm-q');
          if (qIn) qIn.oninput = () => { qText = qIn.value; page = 1; root.innerHTML = renderHtml(); bind(); };
          const np = root.querySelector('#adm-new-prv');
          if (np) np.onclick = () => openNewProviderModal(() => { root.innerHTML = renderHtml(); bind(); });
          bindPagers(root, (_, npg) => { page = npg; root.innerHTML = renderHtml(); bind(); });
        };
        bind();
      }
    };
  }

  /* ---------- Generic Role Workspace Entry ---------- */
  TP.pages.roleWorkspace = (p) => {
    if (p.slug === 'mis') return renderMisWorkspace(p);
    if (p.slug === 'admin') return renderAdminWorkspace(p);

    const cfg = buildRoleConfig(p);
    if (!cfg) return null;

    let bucket = 'all';
    let qText = '';
    let fPrio = '';
    let fSla = '';
    let page = 1;
    let showInsights = false;

    const getRows = () => {
      const base = TP.scopeOf(p);
      const bObj = cfg.buckets.find(b => b.key === bucket) || cfg.buckets[0];
      return base.filter(c => {
        if (bObj && !bObj.fn(c)) return false;
        if (fPrio && c.priority !== fPrio) return false;
        if (fSla && TP.sla(c, p.slug).state !== fSla) return false;
        if (qText) {
          const s = [c.id, c.claimant, c.policy, c.vehicle, c.loss, c.court, c.city].filter(Boolean).join(' ').toLowerCase();
          if (!s.includes(qText.toLowerCase())) return false;
        }
        return true;
      });
    };

    const renderHtml = () => {
      const rows = getRows();
      const scope = TP.scopeOf(p);
      const primAct = cfg.primaryBtn
        ? (cfg.primaryBtn.href
          ? `<a class="btn sm primary" href="${cfg.primaryBtn.href}">${icon(cfg.primaryBtn.ico, 14)} ${esc(cfg.primaryBtn.label)}</a>`
          : `<button type="button" class="btn sm primary" data-act="${esc(cfg.primaryBtn.act)}">${icon(cfg.primaryBtn.ico, 14)} ${esc(cfg.primaryBtn.label)}</button>`)
        : '';

      return `
        <div class="rp-root">
          ${roleHeader(p, `${p.name} Workspace`, p.blurb, `
            ${primAct}
            <button type="button" class="btn sm" id="rp-toggle-insights">${icon('chart', 13)} ${showInsights ? 'Hide Insights' : 'Show Insights'}</button>
          `)}

          <section class="rp-kpi-grid">
            ${cfg.kpis.map(k => `
              <button type="button" class="cc-kpi rp-kpi-btn ${bucket === k.id ? 'is-active' : ''}" data-rp-kpi="${esc(k.id)}">
                <div class="cc-kpi-icon-box" style="background:${k.tone}18;color:${k.tone}">${icon(k.ico, 17)}</div>
                <div class="cc-kpi-body">
                  <span class="cc-kpi-label">${esc(k.label)}</span>
                  <span class="cc-kpi-val">${esc(k.val)}</span>
                </div>
                <span class="cc-kpi-caret">${icon('chevronRight', 14)}</span>
              </button>
            `).join('')}
          </section>

          ${showInsights ? `<section class="cc-card">${cfg.insights()}</section>` : ''}

          <div class="tabs" style="margin:0">
            ${cfg.buckets.map(b => `<button type="button" class="tab ${bucket === b.key ? 'active' : ''}" data-rp-bucket="${esc(b.key)}">${esc(b.label)} <em>${num(scope.filter(b.fn).length)}</em></button>`).join('')}
          </div>

          ${renderTableCard({
            id: 'rp-main',
            toolbarHtml: `
              <div class="rp-toolbar">
                <input type="text" id="rp-q" class="select sm" style="min-width:220px" placeholder="Search claim, claimant, vehicle, policy…" value="${esc(qText)}">
                <select id="rp-prio" class="select sm"><option value="">All priorities</option>${['Critical', 'High', 'Medium', 'Low'].map(x => `<option ${fPrio === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
                <select id="rp-sla" class="select sm"><option value="">All SLA</option><option value="breached" ${fSla === 'breached' ? 'selected' : ''}>Breached</option><option value="today" ${fSla === 'today' ? 'selected' : ''}>Due today</option><option value="risk" ${fSla === 'risk' ? 'selected' : ''}>At risk</option></select>
              </div>`,
            cols: [...cfg.cols, 'Actions'],
            allRows: rows,
            page,
            size: 12,
            noun: 'claims',
            stickyActions: true,
            emptyMsg: 'No claims match these filters.',
            rowHtml: c => `
              <tr>
                ${cfg.rowCells(c).join('')}
              <td class="rp-col-act">
                <div class="rp-act-group">
                  <a class="icon-btn" href="#/p/${p.slug}/claim/${c.slug}" title="View Claim Details" aria-label="View Claim">${icon('eye', 14)}</a>
                  <button type="button" class="btn sm" data-rp-act="${esc(c.slug)}">${esc(cfg.actionLabel(c))}</button>
                </div>
              </td>
              </tr>`
          })}
        </div>`;
    };

    return {
      html: renderHtml(),
      after(root) {
        if (!root) return;
        const bind = () => {
          const ins = root.querySelector('#rp-toggle-insights');
          if (ins) ins.onclick = () => { showInsights = !showInsights; root.innerHTML = renderHtml(); bind(); };
          root.querySelectorAll('[data-rp-bucket]').forEach(b => b.onclick = () => { bucket = b.dataset.rpBucket; page = 1; root.innerHTML = renderHtml(); bind(); });
          root.querySelectorAll('[data-rp-kpi]').forEach(b => b.onclick = () => { if (cfg.buckets.some(x => x.key === b.dataset.rpKpi)) { bucket = b.dataset.rpKpi; page = 1; root.innerHTML = renderHtml(); bind(); } });
          const qIn = root.querySelector('#rp-q');
          if (qIn) qIn.oninput = () => { qText = qIn.value; page = 1; root.innerHTML = renderHtml(); bind(); };
          const prSel = root.querySelector('#rp-prio');
          if (prSel) prSel.onchange = () => { fPrio = prSel.value; page = 1; root.innerHTML = renderHtml(); bind(); };
          const slSel = root.querySelector('#rp-sla');
          if (slSel) slSel.onchange = () => { fSla = slSel.value; page = 1; root.innerHTML = renderHtml(); bind(); };
          root.querySelectorAll('[data-rp-act]').forEach(btn => {
            btn.onclick = () => {
              const c = TP.byId[btn.dataset.rpAct];
              if (c) openRoleActionModal(p, c, cfg.actionKey, () => { root.innerHTML = renderHtml(); bind(); });
            };
          });
          bindPagers(root, (_, npg) => { page = npg; root.innerHTML = renderHtml(); bind(); });
        };
        bind();
      }
    };
  };

  /* ---------- Paginated Work-Queue-Style Table & Shared Subpage Helpers ---------- */
  function pagerHtml(idAttr, total, curPage, size, noun) {
    const pages = Math.max(1, Math.ceil(total / size));
    const p = Math.min(Math.max(1, curPage || 1), pages);
    const pg = [];
    for (let i = 1; i <= pages; i++) {
      if (i === 1 || i === pages || Math.abs(i - p) <= 1) pg.push(i);
      else if (pg[pg.length - 1] !== '…') pg.push('…');
    }
    const start = total ? (p - 1) * size + 1 : 0;
    const end = Math.min(total, p * size);
    return `
      <div class="pager" data-rp-pager="${esc(idAttr || 'main')}">
        <span>Showing <b>${start}–${end}</b> of <b>${num(total)}</b> ${esc(noun || 'records')}</span>
        <span class="sp">
          <button type="button" aria-label="Previous page" data-rp-page="${p - 1}" ${p === 1 ? 'disabled' : ''}>‹</button>
          ${pg.map(x => x === '…'
            ? '<span style="padding:0 4px">…</span>'
            : `<button type="button" data-rp-page="${x}" class="${x === p ? 'on' : ''}">${x}</button>`).join('')}
          <button type="button" aria-label="Next page" data-rp-page="${p + 1}" ${p === pages ? 'disabled' : ''}>›</button>
        </span>
      </div>`;
  }

  function classifyColumn(rawLabel) {
    const label = String(rawLabel || '').replace(/&amp;/g, '&').replace(/<[^>]+>/g, '').trim();
    if (/^(view|inspect)$/i.test(label)) return 'rp-col-act rp-col-act--view';
    if (/^(actions?|caller actions|disposition)$/i.test(label)) return 'rp-col-act';
    if (/^(sla|sla status|status|current status|field status|opinion status|panel status|survey status|brief status|ws status|ws filing status|ws \/ stage|qc audit result|qc outcome|qc score|breached|recovery state|certified copy|fee bill status|penny-drop.*|sec 170.*|recommended route|statutory deposit.*|privilege level|priority|score|route decision|category)$/i.test(label)) {
      return 'rp-col-sla';
    }
    if (/^(recovered|rating|negligence %|tds.*)$/i.test(label) || /(reserve|amount|payable|recoverable|count|pending|breached|days|litigated matters|\(inr|\(inr l\)|\(l\))$/i.test(label)) {
      return 'rp-col-num';
    }
    if (/(date|hearing|hearing schedule|timestamp|since)$/i.test(label)) return 'rp-col-date';
    if (/^(claim|claim ref|claim \/ mact|crm ref|bill no|code|ref|rule|claim id)$/i.test(label)) return 'rp-col-claim';
    return 'rp-col-text';
  }

  function alignRowCells(rowStr, colClasses) {
    if (!rowStr || /colspan=/i.test(rowStr)) return rowStr;
    let idx = 0;
    return rowStr.replace(/<td([^>]*)>([\s\S]*?)<\/td>/gi, (_, rawAttrs, inner) => {
      const cls = colClasses[idx++] || 'rp-col-text';
      let attrs = (rawAttrs || '').replace(/text-align\s*:\s*(left|right|center)\s*;?/gi, '');
      attrs = attrs.replace(/style=["']\s*["']/gi, '');
      if (/class=["']/i.test(attrs)) {
        attrs = attrs.replace(/class=["']([^"']*)["']/i, (m, prev) => `class="${prev} ${cls}"`);
      } else {
        attrs = ` class="${cls}"` + attrs;
      }
      let content = inner;
      if (cls.startsWith('rp-col-act') && !inner.includes('rp-act-group')) {
        content = `<div class="rp-act-group">${inner.trim()}</div>`;
      }
      return `<td${attrs}>${content}</td>`;
    });
  }

  function renderTableCard(opts) {
    const allRows = opts.allRows || [];
    const size = opts.size || 12;
    const pages = Math.max(1, Math.ceil(allRows.length / size));
    const page = Math.min(Math.max(1, opts.page || 1), pages);
    const slice = allRows.slice((page - 1) * size, page * size);
    const cols = opts.cols || [];
    const colClasses = cols.map(classifyColumn);
    const sticky = opts.stickyActions !== false;
    const scrollCls = opts.scrollCls ? 'rp-table-scroll ' + opts.scrollCls : 'rp-table-scroll';
    const minW = opts.minWidth ? `style="min-width:${opts.minWidth}px"` : '';

    return `
      <section class="rp-table-card">
        ${opts.toolbarHtml ? `<div class="rp-card-head">${opts.toolbarHtml}</div>` : ''}
        <div class="${scrollCls}">
          <table class="rp-table ${sticky ? 'rp-table--sticky-act' : ''}" ${minW}>
            <thead><tr>${cols.map((c, i) => `<th class="${colClasses[i]}">${c}</th>`).join('')}</tr></thead>
            <tbody>
              ${slice.map((r, i) => alignRowCells(opts.rowHtml(r, i), colClasses)).join('') || `<tr><td colspan="${cols.length || 1}" style="text-align:center;color:var(--muted);padding:20px">${esc(opts.emptyMsg || 'No matching records found.')}</td></tr>`}
            </tbody>
          </table>
        </div>
        ${pagerHtml(opts.id || 'main', allRows.length, page, size, opts.noun || 'records')}
      </section>`;
  }

  function bindPagers(root, onPage) {
    if (!root) return;
    root.querySelectorAll('[data-rp-pager]').forEach(pEl => {
      const id = pEl.dataset.rpPager;
      pEl.querySelectorAll('[data-rp-page]').forEach(btn => {
        btn.onclick = () => {
          const np = Number(btn.dataset.rpPage);
          if (np >= 1) onPage(id, np);
        };
      });
    });
  }

  function downloadCsv(filename, headers, rows) {
    const clean = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const lines = [headers.map(clean).join(','), ...rows.map(r => r.map(clean).join(','))];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
    TP.toast(`Exported ${filename}`, 'download');
  }

  function roleHeader(p, title, sub, actionsHtml) {
    return `
      <div class="rp-page-top">
        <div>
          <h2>${esc(title)}</h2>
          <p>${esc(sub || p.blurb)}</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${actionsHtml || ''}</div>
      </div>`;
  }

  function kpiRow(items, activeId) {
    return `<section class="rp-kpi-grid" style="grid-template-columns:repeat(${Math.min(Math.max(items.length, 3), 5)},minmax(0,1fr))">
      ${items.map(k => `
        <button type="button" class="cc-kpi rp-kpi-btn ${activeId && activeId === k.id ? 'is-active' : ''}" data-sub-kpi="${esc(k.id || '')}" ${k.href ? `data-href="${esc(k.href)}"` : ''}>
          <div class="cc-kpi-icon-box" style="background:${k.tone}18;color:${k.tone}">${icon(k.ico, 17)}</div>
          <div class="cc-kpi-body">
            <span class="cc-kpi-label">${esc(k.label)}</span>
            <span class="cc-kpi-val">${esc(k.val)}</span>
          </div>
          <span class="cc-kpi-caret">${icon('chevronRight', 14)}</span>
        </button>
      `).join('')}
    </section>`;
  }

  TP.roleUI = {
    isClosed,
    openModalWithForm,
    openRoleActionModal,
    downloadCsv,
    roleHeader,
    kpiRow,
    renderTableCard,
    bindPagers,
    pagerHtml
  };
  TP.roleSubpages = TP.roleSubpages || {};

  /* ---------- Role-Specific Sidebar Items (15 Non-Handler/Non-Manager Roles) ---------- */
  TP.roleNavItems = function (p, view, q, qn, isDemo) {
    const slug = p.slug;
    const all = TP.claims || [];
    const scope = TP.scopeOf(p);
    const items = [];
    const push = (id, label, ico, sub, badge, extraAct) => {
      if (extraAct === 'new-claim') {
        items.push({ id, label, icon: ico, href: 'javascript:void(0)', act: 'new-claim', cls: 'nav-new-claim', active: view === 'intimation' });
        return;
      }
      const href = sub ? `#/p/${slug}/${sub}` : `#/p/${slug}`;
      const isActive = sub ? view === sub : view === 'dashboard';
      items.push({ id, label, icon: ico, href, badge, active: isActive });
    };

    if (slug === 'intimation_user') {
      const bkt = all.filter(c => c.status === 'intimated' || c.status === 'policy_validation' || c._bucketFailed).length;
      const nbnr = all.filter(c => c.status === 'nbnr' || !c.policy || c._nbnr).length;
      push('dashboard', 'Workspace', 'grid', '');
      push('new-claim', 'New Claim (FNOL)', 'plus', '', null, 'new-claim');
      push('intake', 'Multi-Channel Intake', 'inbox', 'intake');
      push('bucket', 'Intimated Bucket', 'layers', 'bucket', bkt);
      push('nbnr', 'NBNR Register', 'search', 'nbnr', nbnr);
    } else if (slug === 'call_centre') {
      const grv = all.filter(c => c._crmOpen || (c._crmLogs && c._crmLogs.length)).length || 4;
      push('dashboard', 'Workspace', 'grid', '');
      push('new-claim', 'Log Call / Claim', 'plus', '', null, 'new-claim');
      push('grievances', 'CRM Grievances', 'headset', 'grievances', grv);
      push('status', 'Caller Status Inquiry', 'phone', 'status');
    } else if (slug === 'claims_approver') {
      const lib = all.filter(c => ['liability_assessment', 'quantum_assessment', 'pending_approval', 'offer_made', 'lok_adalat'].includes(c.status)).length;
      const lit = all.filter(c => c.litigated || c.reserve >= 15 || c.status === 'award_passed' || c.status === 'award_compliance').length;
      const exc = all.filter(c => c.fraudTrigger || c.status === 'repudiated' || c.status === 'reopened' || c._reopenReq || c._writeOffReq).length;
      push('dashboard', 'Approver Hub', 'grid', '');
      push('liability', 'Liability & Offers', 'shieldCheck', 'liability', lib);
      push('litigation', 'Litigation & Awards', 'gavel', 'litigation', lit);
      push('exceptions', 'Denials & Exceptions', 'alert', 'exceptions', exc);
    } else if (slug === 'liability_assessor') {
      const comp = scope.filter(c => !isClosed(c) && (Number(c.reserve) || 0) <= 12).length;
      push('dashboard', 'Workspace', 'grid', '');
      push('liability', 'Liability & Defences', 'scale', 'liability', scope.length);
      push('quantum', 'Quantum Workbench', 'calculator', 'quantum');
      push('compromise', 'FastDAR & Compromise', 'flag', 'compromise', comp);
    } else if (slug === 'legal_officer') {
      push('dashboard', 'Workspace', 'grid', '');
      push('petitions', 'Petitions & Counsel', 'briefcase', 'petitions', all.filter(c => c.litigated && !c.wsFiled).length);
      push('trial', 'Trial & Compromise', 'calendar', 'trial', all.filter(c => c.litigated).length);
      push('awards', 'Awards & Appeals', 'gavel', 'awards', all.filter(c => c.status === 'award_passed' || c._appealFiled).length);
      push('feebills', 'Fee Bills & Panel', 'banknote', 'feebills');
      push('legal', 'Legal Workbench', 'scale', 'legal');
    } else if (slug === 'surveyor') {
      const pend = scope.filter(c => !c._surveyDone).length;
      push('dashboard', 'Workspace', 'grid', '');
      push('inspections', 'Property Surveys', 'car', 'inspections', pend);
      push('estimates', 'Estimates & Depr.', 'wrench', 'estimates');
    } else if (slug === 'advocate') {
      const ws = scope.filter(c => !c.wsFiled).length;
      push('dashboard', 'Counsel Desk', 'grid', '');
      push('briefs', 'Briefs & Pleadings', 'file', 'briefs', ws);
      push('hearings', 'Hearing Diary', 'calendar', 'hearings', scope.length);
      push('settlements', 'Awards & Fee Bills', 'banknote', 'settlements');
      push('legal', 'Legal Workbench', 'gavel', 'legal');
    } else if (slug === 'finance') {
      const ready = all.filter(c => ['offer_made', 'award_passed', 'award_compliance', 'payment_initiated'].includes(c.status)).length;
      const fail = all.filter(c => c.status === 'payment_failed' || c._payFailed).length || 3;
      push('dashboard', 'Treasury Hub', 'grid', '');
      push('payouts', 'Settlement Payouts', 'banknote', 'payouts', ready);
      push('failures', 'Failed Payments', 'alert', 'failures', fail);
      push('deposits', 'Deposits & Bills', 'wallet', 'deposits');
    } else if (slug === 'recovery') {
      const pr = all.filter(c => c.status === 'recovery_pending' || c._payRecover || (c.litigated && c.loss === 'Death' && c.reserve >= 12)).length;
      push('dashboard', 'Recovery Desk', 'grid', '');
      push('payrecover', 'Pay & Recover', 'refresh', 'payrecover', pr);
      push('insurer', 'Insurer & Refunds', 'building', 'insurer');
      push('writeoff', 'Receipts & Write-Off', 'wallet', 'writeoff');
    } else if (slug === 'mis') {
      push('dashboard', 'MIS & BI Hub', 'chart', '');
      push('operational', 'Operational & Paid', 'clipboardCheck', 'operational');
      push('litigation', 'Litigation & SLA', 'gavel', 'litigation');
      push('regulatory', 'Regulatory & Ad-Hoc', 'download', 'regulatory');
    } else if (slug === 'admin') {
      push('dashboard', 'Governance Desk', 'grid', '');
      push('masters', 'Masters & Rules', 'sliders', 'masters');
      push('empanelment', 'Provider Empanelment', 'briefcase', 'empanelment');
      push('users', 'Roles & Watchlist', 'users', 'users');
      push('audit', 'Audit Explorer', 'shieldLock', 'audit');
    } else if (slug === 'qc') {
      const samp = all.filter(c => (c.status === 'paid' || c.status === 'closed') && !c._qcDone).length;
      push('dashboard', 'QC Workspace', 'grid', '');
      push('sampling', 'Sampling Audit Queue', 'checkCircle', 'sampling', samp);
      push('audit', 'Audit Explorer', 'shieldLock', 'audit');
    } else if (slug === 'investigation_unit') {
      const flg = all.filter(c => c.fraudTrigger || c._siuStatus === 'Watchlist Flagged (SIU)').length;
      push('dashboard', 'SIU Command', 'grid', '');
      push('referrals', 'Referrals & Panel', 'users', 'referrals', scope.length);
      push('watchlist', 'Fraud & Watchlist', 'shield', 'watchlist', flg);
    } else if (slug === 'investigation') {
      const fp = scope.filter(c => !c._fieldVerified).length;
      push('dashboard', 'Field Workbench', 'grid', '');
      push('field', 'Vehicle, DL & Site', 'car', 'field', fp);
      push('victim', 'Victim & Income Report', 'fileEdit', 'victim');
    } else if (slug === 'external_assessor') {
      const med = scope.filter(c => c.loss === 'Grievous Injury' || c.loss === 'Death').length;
      const tpp = scope.filter(c => c.loss === 'TP Property Damage').length;
      push('dashboard', 'Expert Workbench', 'grid', '');
      push('medical', 'Medical & Disability', 'activity', 'medical', med);
      push('tppd', 'TPPD Valuation', 'wrench', 'tppd', tpp);
    }

    if (!['mis', 'admin'].includes(slug)) {
      push('queue', 'Work Queue', 'clipboard', 'queue', qn);
    }
    if (slug === 'mis') {
      push('legal', 'Legal Workbench', 'gavel', 'legal');
    }
    if (['legal_officer', 'finance', 'recovery'].includes(slug)) {
      push('reports', 'Reports & MIS', 'chart', 'reports');
    }
    if (isDemo) {
      push('capabilities', 'Requirements', 'layers', 'capabilities');
    }
    return items;
  };

  /* ---------- Role Subpage Dispatcher ---------- */
  TP.pages.roleSubpage = function (p, sub, q) {
    const key = `${p.slug}:${sub}`;
    const handler = TP.roleSubpages[key];
    if (!handler) return null;
    const res = handler(p, q);
    if (!res) return null;
    return {
      html: res.html,
      view: sub,
      title: res.title,
      subTitle: res.subTitle,
      after(root) {
        if (typeof res.after === 'function') res.after(root);
        if (root) {
          root.querySelectorAll('[data-href]').forEach(el => {
            if (!el.onclick) el.onclick = () => { location.hash = el.dataset.href; };
          });
        }
      }
    };
  };
})();

