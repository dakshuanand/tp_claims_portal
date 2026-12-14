/* ============================================================
   Role Subpages — Operations, Intake, Investigation & Assessment
   Personas: intimation_user, call_centre, liability_assessor,
             surveyor, investigation_unit, investigation, external_assessor
   ============================================================ */
(function () {
  'use strict';
  const TP = (window.TP = window.TP || {});
  const { icon, esc, num } = TP;
  const UI = TP.roleUI;
  const REG = (TP.roleSubpages = TP.roleSubpages || {});

  const eyeLink = (slug, c) =>
    `<a class="icon-btn" href="#/p/${slug}/claim/${c.slug}" title="View Claim Details" aria-label="View Claim">${icon('eye', 14)}</a>`;

  /* ==================== 1. CLAIMS INTIMATION USER ==================== */
  REG['intimation_user:intake'] = function (p) {
    let channel = 'Customer Portal';
    let dupRes = null;
    let page = 1;
    const render = () => {
      const todayInt = TP.claims.filter(c => c.regDate === TP.today || c.intimationDate === TP.today);
      const nbnrCnt = TP.claims.filter(c => c.status === 'nbnr' || !c.policy || c._nbnr).length;
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Multi-Channel Intake & FNOL Desk', 'Capture intimations across Portal, Call Centre, e-DAR, Police FAR and OD-to-TP conversions.', `
            <button type="button" class="btn primary sm" id="in-fnol">${icon('plus', 13)} Full 3-Step FNOL</button>
          `)}
          ${UI.kpiRow([
            { id: 'all', label: 'Today Intimations', val: num(todayInt.length || 6), ico: 'inbox', tone: '#2563eb' },
            { id: 'bkt', label: 'Intimated Bucket', val: num(TP.claims.filter(c => c.status === 'intimated' || c.status === 'policy_validation').length), ico: 'layers', tone: '#0ea5e9', href: '#/p/intimation_user/bucket' },
            { id: 'nbnr', label: 'NBNR Pending Policy', val: num(nbnrCnt), ico: 'search', tone: '#f59e0b', href: '#/p/intimation_user/nbnr' },
            { id: 'edar', label: 'e-DAR / Police Feed', val: num(TP.claims.filter(c => c.firNo).length), ico: 'shieldCheck', tone: '#10b981' }
          ])}
          <div class="rp-split">
            <section class="rp-form-card">
              <div class="rp-card-head"><h3>Quick Channel Intake &amp; Duplicate Check</h3></div>
              <div class="rp-form-scroll">
                <div class="form">
                  <div class="field"><label>Intake Channel</label>
                    <select id="in-ch">${['Customer Portal', 'Call Centre', 'e-DAR Statutory Feed', 'Police FAR', 'OD-to-TP Conversion', 'Insured Submission'].map(x => `<option ${channel === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
                  </div>
                  <div class="field"><label>Loss Type *</label>
                    <select id="in-loss"><option>Grievous Injury</option><option>Death</option><option>Simple Injury</option><option>TP Property Damage</option></select>
                  </div>
                  <div class="field"><label>Insured Vehicle No *</label><input type="text" id="in-veh" placeholder="e.g. TN09AB1234"></div>
                  <div class="field"><label>Policy Number (blank = NBNR)</label><input type="text" id="in-pol" placeholder="POL/MTR/2026/..."></div>
                  <div class="field"><label>Claimant Full Name *</label><input type="text" id="in-clm" placeholder="Third-party claimant name"></div>
                  <div class="field"><label>Accident Date *</label><input type="date" id="in-dt" value="${TP.today}"></div>
                  <div class="field full"><label>FIR / e-DAR / Diary Reference</label><input type="text" id="in-fir" placeholder="Police station &amp; FIR number"></div>
                  ${dupRes ? `<div class="field full"><div class="chip" style="--c:${dupRes.tone};padding:6px 10px">${esc(dupRes.msg)}</div></div>` : ''}
                </div>
              </div>
              <div class="rp-form-foot">
                <button type="button" class="btn sm" id="in-dup-btn">${icon('searchCheck', 13)} Check Duplicate &amp; Policy</button>
                <button type="button" class="btn primary sm" id="in-save-btn">${icon('check', 13)} Create Intimation</button>
              </div>
            </section>
            ${UI.renderTableCard({
              id: 'in-snap',
              toolbarHtml: '<h3>Recent Channel Ingestion</h3>',
              scrollCls: 'rp-table-scroll--split',
              cols: ['Claim', 'Channel / FIR', 'Claimant &amp; Vehicle', 'Status', 'View'],
              allRows: TP.claims,
              page,
              size: 10,
              noun: 'intimations',
              minWidth: 560,
              rowHtml: c => `
                <tr>
                  <td><a class="cc-claim-link mono" href="#/p/intimation_user/claim/${c.slug}">${esc(c.id)}</a></td>
                  <td><span class="chip">${esc(c._channel || (c.firNo ? 'e-DAR / FAR' : 'Portal'))}</span><div style="font-size:10.5px;color:var(--muted)">${esc(c.firNo || 'No FIR')}</div></td>
                  <td><b>${esc(c.claimant)}</b><div class="mono" style="font-size:10.5px;color:var(--muted)">${esc(c.vehicle)}</div></td>
                  <td>${TP.statusChip(c.status)}</td>
                  <td>${eyeLink('intimation_user', c)}</td>
                </tr>`
            })}
          </div>
        </div>`;
    };
    return {
      title: 'Multi-Channel Intake & FNOL Desk',
      subTitle: 'Capture claims across portals, e-DAR, Police FAR and OD conversions.',
      html: render(),
      after(root) {
        const bind = () => {
          const fnol = root.querySelector('#in-fnol');
          if (fnol) fnol.onclick = () => TP.newClaimModal(p);
          const dup = root.querySelector('#in-dup-btn');
          if (dup) dup.onclick = () => {
            const v = (root.querySelector('#in-veh').value || '').trim().toUpperCase();
            const hit = TP.claims.find(c => v && c.vehicle && c.vehicle.toUpperCase().includes(v));
            dupRes = hit
              ? { tone: '#ef4444', msg: `Possible duplicate found: ${hit.id} (${hit.claimant} · ${hit.vehicle})` }
              : { tone: '#10b981', msg: v ? `No existing claim duplicate for ${v}. Policy check ready.` : 'Enter vehicle registration to run duplicate check.' };
            root.innerHTML = render(); bind();
          };
          const sv = root.querySelector('#in-save-btn');
          if (sv) sv.onclick = () => {
            const veh = (root.querySelector('#in-veh').value || '').trim().toUpperCase();
            const pol = (root.querySelector('#in-pol').value || '').trim();
            const clm = (root.querySelector('#in-clm').value || '').trim();
            const loss = root.querySelector('#in-loss').value;
            const ch = root.querySelector('#in-ch').value;
            const fir = (root.querySelector('#in-fir').value || '').trim();
            if (!veh || !clm) { TP.toast('Vehicle number and Claimant name are required', 'alert'); return; }
            const seq = 1200 + TP.claims.length;
            const id = `IN2026/${String(seq).padStart(5, '0')}`;
            const slug = id.toLowerCase().replace(/[^a-z0-9]/g, '');
            const nc = {
              id, slug, claimant: clm, policy: pol, vehicle: veh, model: 'Commercial / Private Motor',
              loss, status: pol ? 'intimated' : 'nbnr', stage: 'Intimation', priority: loss === 'Death' ? 'Critical' : 'Medium',
              court: 'Pending Tribunal', city: 'Chennai', reserve: loss === 'Death' ? 15 : 3.5,
              intimationDate: TP.today, accidentDate: root.querySelector('#in-dt').value || TP.today,
              regDate: pol ? TP.today : '', firNo: fir, _channel: ch, _nbnr: !pol,
              handler: '', audit: [{ by: p.user.name, act: `Created via ${ch}`, note: pol ? `Policy ${pol}` : 'Parked in NBNR (no policy)', at: 'Just now' }]
            };
            TP.claims.unshift(nc);
            if (TP.byId) TP.byId[slug] = nc;
            TP.touch();
            TP.toast(pol ? `Claim ${id} created in Intimated Bucket` : `Claim ${id} parked in NBNR Register`, 'check');
            location.hash = pol ? '#/p/intimation_user/bucket' : '#/p/intimation_user/nbnr';
          };
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['intimation_user:bucket'] = function (p) {
    let qText = '';
    let filterMode = 'all';
    let page = 1;
    const render = () => {
      const base = TP.claims.filter(c => c.status === 'intimated' || c.status === 'policy_validation' || c._bucketFailed);
      let rows = base;
      if (filterMode === 'failed') rows = rows.filter(c => c._bucketFailed || !c.firNo);
      if (filterMode === 'ready') rows = rows.filter(c => c.policy && c.firNo);
      if (qText) {
        const ql = qText.toLowerCase();
        rows = rows.filter(c => [c.id, c.claimant, c.vehicle, c.policy, c.firNo].some(x => String(x || '').toLowerCase().includes(ql)));
      }
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Intimated Bucket & Failed Channel Queue', 'Review channel intimations, capture missing FAR/Accident Form data and register valid claims.')}
          <div class="tabs" style="margin:0">
            <button type="button" class="tab ${filterMode === 'all' ? 'active' : ''}" data-bk-f="all">All Bucket <em>${num(base.length)}</em></button>
            <button type="button" class="tab ${filterMode === 'ready' ? 'active' : ''}" data-bk-f="ready">Ready to Register</button>
            <button type="button" class="tab ${filterMode === 'failed' ? 'active' : ''}" data-bk-f="failed">Missing FAR / Exceptions</button>
          </div>
          ${UI.renderTableCard({
            id: 'in-bkt',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="bk-q" class="select sm" style="min-width:240px" placeholder="Search claim, claimant, vehicle, FIR…" value="${esc(qText)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Claimant &amp; Loss', 'Vehicle / Policy', 'FIR / Channel', 'Intimation Date', 'Actions'],
            allRows: rows, page, size: 14, noun: 'bucket records',
            emptyMsg: 'No bucket records match filters.',
            rowHtml: c => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/intimation_user/claim/${c.slug}">${esc(c.id)}</a></td>
                <td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.loss)}</div></td>
                <td><span class="mono">${esc(c.vehicle)}</span><div class="mono" style="font-size:10.5px;color:${c.policy ? 'var(--muted)' : '#b91c1c'}">${esc(c.policy || 'Policy Missing')}</div></td>
                <td>${esc(c.firNo || 'FAR Pending')}<div style="font-size:10.5px;color:var(--muted)">${esc(c._channel || 'Portal')}</div></td>
                <td class="mono">${TP.fmtDate(c.intimationDate || c.accidentDate)}</td>
                <td style="white-space:nowrap">${eyeLink('intimation_user', c)} <button type="button" class="btn sm primary" data-bk-reg="${esc(c.slug)}">Capture &amp; Register</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'Intimated Bucket',
      subTitle: 'Reprocess failed intimations, capture FAR details and register claims.',
      html: render(),
      after(root) {
        const bind = () => {
          root.querySelectorAll('[data-bk-f]').forEach(b => b.onclick = () => { filterMode = b.dataset.bkF; page = 1; root.innerHTML = render(); bind(); });
          const qIn = root.querySelector('#bk-q');
          if (qIn) qIn.oninput = () => { qText = qIn.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-bk-reg]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.bkReg];
            if (c) UI.openRoleActionModal(p, c, 'register', () => { root.innerHTML = render(); bind(); });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['intimation_user:nbnr'] = function (p) {
    let qText = '';
    let page = 1;
    const render = () => {
      let rows = TP.claims.filter(c => c.status === 'nbnr' || !c.policy || c._nbnr);
      if (qText) {
        const ql = qText.toLowerCase();
        rows = rows.filter(c => [c.id, c.claimant, c.vehicle, c.firNo].some(x => String(x || '').toLowerCase().includes(ql)));
      }
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'NBNR Register (No-Policy / Parked Claims)', 'Search policy core records and attach verified policies to promote parked claims to Registered.')}
          ${UI.renderTableCard({
            id: 'in-nbnr',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="nb-q" class="select sm" style="min-width:240px" placeholder="Search vehicle, claimant, FIR…" value="${esc(qText)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim Ref', 'Claimant &amp; Loss', 'Vehicle / Model', 'Accident Date', 'NBNR Reason', 'Actions'],
            allRows: rows, page, size: 14, noun: 'NBNR claims',
            emptyMsg: 'All NBNR claims have been matched and registered.',
            rowHtml: c => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/intimation_user/claim/${c.slug}">${esc(c.id)}</a></td>
                <td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.loss)}</div></td>
                <td><span class="mono">${esc(c.vehicle)}</span><div style="font-size:10.5px;color:var(--muted)">${esc(c.model || 'Motor Vehicle')}</div></td>
                <td class="mono">${TP.fmtDate(c.accidentDate)}</td>
                <td><span class="cc-pill cc-pill-amber">${esc(c._nbnrReason || 'Policy Not Linked at Intimation')}</span></td>
                <td style="white-space:nowrap">${eyeLink('intimation_user', c)} <button type="button" class="btn sm primary" data-nb-link="${esc(c.slug)}">Search &amp; Attach Policy</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'NBNR Register',
      subTitle: 'Attach missing policy details to parked claims.',
      html: render(),
      after(root) {
        const bind = () => {
          const qIn = root.querySelector('#nb-q');
          if (qIn) qIn.oninput = () => { qText = qIn.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-nb-link]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.nbLink];
            if (!c) return;
            UI.openModalWithForm(`Attach Policy & Register (${c.id})`, 'search', '#2563eb', `
              <div class="field full"><label>Vehicle No</label><input type="text" readonly value="${esc(c.vehicle)}" style="background:var(--surface-2)"></div>
              <div class="field full"><label>Core PAS Policy Match *</label><input type="text" id="nb-pol" value="POL/MTR/2026/${Math.floor(100000 + Math.random() * 899999)}"></div>
              <div class="field full"><label>Attachment Notes</label><textarea id="nb-note" rows="2" placeholder="Verified engine/chassis number & policy period covering date of loss…"></textarea></div>
            `, 'Attach & Register', () => {
              const pol = (document.getElementById('nb-pol').value || '').trim();
              if (!pol) { TP.toast('Policy number is required', 'alert'); return; }
              c.policy = pol; c._nbnr = false; c.status = 'registered'; c.stage = TP.STATUS.registered.stage; c.regDate = TP.today;
              if (TP.addAudit) TP.addAudit(c, p.user.name, 'NBNR Resolved – Policy Attached', document.getElementById('nb-note').value || pol);
              TP.touch(); TP.closeAll(); TP.toast(`Policy attached and ${c.id} registered`, 'check');
              root.innerHTML = render(); bind();
            });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  /* ==================== 2. CALL CENTRE ==================== */
  REG['call_centre:grievances'] = function (p) {
    let fStatus = '';
    let qText = '';
    let page = 1;
    const seeded = () => TP.claims.slice(0, 18).map((c, idx) => ({
      ref: `CRM-2026-${810 + idx}`,
      claim: c,
      caller: idx % 2 === 0 ? c.claimant : (c.insured || 'Policyholder'),
      type: idx % 3 === 0 ? 'Settlement Delay Grievance' : idx % 3 === 1 ? 'Handler Callback Request' : 'Hearing Date Inquiry',
      status: c._crmResolved ? 'Resolved' : (idx < 3 ? 'Escalated' : 'Open'),
      note: (c._crmLogs && c._crmLogs[0] && c._crmLogs[0].text) || 'Requested latest claim stage and expected timeline.'
    }));
    const render = () => {
      const ql = qText.toLowerCase();
      const list = seeded()
        .filter(x => !fStatus || x.status === fStatus)
        .filter(x => !ql || [x.ref, x.claim.id, x.caller, x.type].some(s => String(s || '').toLowerCase().includes(ql)));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'CRM Grievance Linkage & Call Log', 'Log inbound calls, manage CRM grievance escalations and coordinate with claim handlers.')}
          ${UI.renderTableCard({
            id: 'cc-grv',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="cc-gq" class="select sm" style="min-width:220px" placeholder="Search CRM ref, claim, caller…" value="${esc(qText)}"><select id="cc-gst" class="select sm"><option value="">All Grievance Status</option><option ${fStatus === 'Open' ? 'selected' : ''}>Open</option><option ${fStatus === 'Escalated' ? 'selected' : ''}>Escalated</option><option ${fStatus === 'Resolved' ? 'selected' : ''}>Resolved</option></select></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['CRM Ref', 'Claim', 'Caller', 'Category &amp; Summary', 'Status', 'Actions'],
            allRows: list, page, size: 12, noun: 'grievances',
            rowHtml: g => `
              <tr>
                <td class="mono"><b>${esc(g.ref)}</b></td>
                <td><a class="cc-claim-link mono" href="#/p/call_centre/claim/${g.claim.slug}">${esc(g.claim.id)}</a></td>
                <td>${esc(g.caller)}<div style="font-size:10.5px;color:var(--muted)">Handler: ${esc(g.claim.handler || 'Unassigned')}</div></td>
                <td><b>${esc(g.type)}</b><div style="font-size:11px;color:var(--muted)">${esc(g.note)}</div></td>
                <td><span class="cc-pill ${g.status === 'Resolved' ? 'cc-pill-green' : g.status === 'Escalated' ? 'cc-pill-red' : 'cc-pill-amber'}">${esc(g.status)}</span></td>
                <td style="white-space:nowrap">${eyeLink('call_centre', g.claim)} <button type="button" class="btn sm" data-cc-log="${esc(g.claim.slug)}">Log Call</button> ${g.status !== 'Resolved' ? `<button type="button" class="btn sm primary" data-cc-res="${esc(g.claim.slug)}">Resolve</button>` : ''}</td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'CRM Grievances & Call Log',
      subTitle: 'Track caller escalations linked to active TP claims.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#cc-gq');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          const sel = root.querySelector('#cc-gst');
          if (sel) sel.onchange = () => { fStatus = sel.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-cc-log]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.ccLog];
            if (c) UI.openRoleActionModal(p, c, 'crm_call', () => { root.innerHTML = render(); bind(); });
          });
          root.querySelectorAll('[data-cc-res]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.ccRes];
            if (!c) return;
            c._crmResolved = true;
            if (TP.addAudit) TP.addAudit(c, p.user.name, 'CRM Grievance Resolved', 'Confirmed update shared with caller');
            TP.touch(); TP.toast(`CRM grievance closed on ${c.id}`, 'check'); root.innerHTML = render(); bind();
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['call_centre:status'] = function (p) {
    let q = 'IN2025';
    let page = 1;
    const render = () => {
      const ql = (q || '').trim().toLowerCase();
      const hits = ql ? TP.claims.filter(c => [c.id, c.policy, c.vehicle, c.claimant, c.insured].some(x => String(x || '').toLowerCase().includes(ql))) : [];
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Caller Status Inquiry & Self-Service Assist', 'Look up claims by Claim No, Policy No, Vehicle Registration or Claimant and dispatch instant updates.')}
          ${UI.renderTableCard({
            id: 'cc-csi',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="csi-q" class="select sm" style="min-width:280px" placeholder="Search Claim ID, Policy, Vehicle No or Claimant name…" value="${esc(q)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Claimant &amp; Policy', 'Vehicle &amp; Court', 'Stage / Status', 'Designated Handler', 'Caller Actions'],
            allRows: hits, page, size: 12, noun: 'matching claims',
            emptyMsg: 'Enter search text to retrieve claim status for the caller.',
            rowHtml: c => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/call_centre/claim/${c.slug}">${esc(c.id)}</a></td>
                <td><b>${esc(c.claimant)}</b><div class="mono" style="font-size:10.5px;color:var(--muted)">${esc(c.policy || 'NBNR')}</div></td>
                <td><span class="mono">${esc(c.vehicle)}</span><div style="font-size:10.5px;color:var(--muted)">${esc(c.court)}</div></td>
                <td>${TP.statusChip(c.status)}<div style="font-size:10.5px;color:var(--muted)">${esc(c.stage)}</div></td>
                <td>${esc(c.handler || 'Queue Pool')}</td>
                <td style="white-space:nowrap">${eyeLink('call_centre', c)} <button type="button" class="btn sm" data-csi-sms="${esc(c.slug)}">Send Status SMS</button> <button type="button" class="btn sm primary" data-csi-cb="${esc(c.slug)}">Callback</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'Caller Status Inquiry',
      subTitle: 'Instant universal verification and SMS/callback dispatch.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#csi-q');
          if (inp) inp.oninput = () => { q = inp.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-csi-sms]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.csiSms];
            if (!c) return;
            if (TP.addAudit) TP.addAudit(c, p.user.name, 'Status SMS Dispatched', `Stage: ${c.stage}`);
            TP.toast(`Status SMS dispatched for ${c.id}`, 'send');
          });
          root.querySelectorAll('[data-csi-cb]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.csiCb];
            if (c) UI.openRoleActionModal(p, c, 'crm_call', () => { root.innerHTML = render(); bind(); });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  /* ==================== 3. LIABILITY ASSESSOR ==================== */
  REG['liability_assessor:liability'] = function (p) {
    let fStage = '';
    let qText = '';
    let page = 1;
    const render = () => {
      const ql = qText.toLowerCase();
      const rows = TP.scopeOf(p)
        .filter(c => !fStage || c.stage === fStage)
        .filter(c => !ql || [c.id, c.claimant, c.vehicle, c.policy].some(x => String(x || '').toLowerCase().includes(ql)));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Liability & Statutory Defence Queue', 'Assess policy validity, DL compliance, contributory negligence, Sec 149 defences and inter-insurer sharing.')}
          ${UI.renderTableCard({
            id: 'la-lib',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="la-q" class="select sm" style="min-width:220px" placeholder="Search claim, claimant, vehicle…" value="${esc(qText)}"><select id="la-st" class="select sm"><option value="">All Stages</option>${['Validation', 'Investigation', 'Legal', 'Settlement'].map(s => `<option ${fStage === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Claimant &amp; Loss', 'Policy / DL / FIR', 'Negligence %', 'Sec 149 Defence', 'SLA', 'Actions'],
            allRows: rows, page, size: 12, noun: 'liability assessments',
            rowHtml: c => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/liability_assessor/claim/${c.slug}">${esc(c.id)}</a></td>
                <td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.loss)} · ${esc(c.vehicle)}</div></td>
                <td>${esc(c.policy || 'Verified')}<div style="font-size:10.5px;color:var(--muted)">${esc(c.firNo || 'FIR Linked')}</div></td>
                <td class="mono"><b>${c._negligencePct != null ? c._negligencePct : (c.loss === 'Death' ? 100 : 80)}% Insured</b></td>
                <td><span class="chip">${esc(c._sec149 || 'Standard Cover')}</span></td>
                <td>${TP.slaChip(c, p.slug)}</td>
                <td style="white-space:nowrap">${eyeLink('liability_assessor', c)} <button type="button" class="btn sm primary" data-la-edit="${esc(c.slug)}">Assess Liability</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'Liability & Statutory Defences',
      subTitle: 'Evaluate compliance checklists, negligence split and Section 149 defences.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#la-q');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          const st = root.querySelector('#la-st');
          if (st) st.onchange = () => { fStage = st.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-la-edit]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.laEdit];
            if (!c) return;
            UI.openModalWithForm(`Liability Assessment (${c.id})`, 'scale', '#6366f1', `
              <div class="field"><label>Insured Negligence %</label><input type="number" id="la-neg" min="0" max="100" value="${c._negligencePct != null ? c._negligencePct : 100}"></div>
              <div class="field"><label>Statutory Defence (Sec 149)</label><select id="la-def">${['Standard Cover (No Breach)', 'No Valid Driving Licence', 'Permit / Fitness Breach', 'Alcohol / Intoxication', 'Delayed Intimation Only'].map(x => `<option ${c._sec149 === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
              <div class="field"><label>Inter-Insurer Apportionment %</label><input type="number" id="la-app" min="0" max="100" value="${c._apportion || 100}"></div>
              <div class="field"><label>Raise Denial Proposal</label><select id="la-den"><option value="No">No — Maintain Liability</option><option value="Yes">Yes — Submit Denial to Approver</option></select></div>
              <div class="field full"><label>Assessment Findings &amp; Checklist Notes *</label><textarea id="la-note" rows="3" placeholder="Document RC, DL, Permit, PA cover and contributory fault findings…"></textarea></div>
            `, 'Save Determination', () => {
              c._negligencePct = Number(document.getElementById('la-neg').value) || 0;
              c._sec149 = document.getElementById('la-def').value;
              c._apportion = Number(document.getElementById('la-app').value) || 100;
              c._liabilityAssessed = true;
              const den = document.getElementById('la-den').value === 'Yes';
              if (den) c._denialProposal = true;
              if (TP.addAudit) TP.addAudit(c, p.user.name, den ? 'Denial Proposed to Approver' : `Liability Assessed (${c._negligencePct}%)`, document.getElementById('la-note').value || c._sec149);
              TP.touch(); TP.closeAll(); TP.toast(`Liability saved for ${c.id}`, 'check'); root.innerHTML = render(); bind();
            });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['liability_assessor:quantum'] = function (p) {
    const scope = TP.scopeOf(p);
    let selSlug = (scope[0] && scope[0].slug) || TP.claims[0].slug;
    const calcState = { age: 34, income: 32000, mult: 16, prospects: 40, medBills: 1.8, disPct: 20, interestPct: 7.5, years: 2 };
    const render = () => {
      const c = TP.byId[selSlug] || scope[0] || TP.claims[0];
      const multAmt = ((calcState.income * 12 * (1 + calcState.prospects / 100) * 0.67 * calcState.mult) / 100000);
      const isDeath = c.loss === 'Death';
      const baseQ = isDeath ? (multAmt + 1.9) : (calcState.medBills + (multAmt * (calcState.disPct / 100)) + 0.75);
      const intAmt = baseQ * (calcState.interestPct / 100) * calcState.years;
      const totalQ = Number((baseQ + intAmt).toFixed(2));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Quantum Calculation Workbench', 'Structured Motor TP calculation by loss category including multiplier, disability, medical bills and interest.')}
          <div class="rp-split">
            <section class="rp-form-card">
              <div class="rp-card-head"><h3>Select Claim &amp; Quantum Inputs</h3></div>
              <div class="rp-form-scroll">
                <div class="form">
                  <div class="field full"><label>Active Claim</label>
                    <select id="qw-claim">${scope.slice(0, 30).map(x => `<option value="${esc(x.slug)}" ${x.slug === c.slug ? 'selected' : ''}>${esc(x.id)} — ${esc(x.claimant)} (${esc(x.loss)})</option>`).join('')}</select>
                  </div>
                  <div class="field"><label>Victim Age (yrs)</label><input type="number" id="qw-age" value="${calcState.age}"></div>
                  <div class="field"><label>Monthly Income (INR)</label><input type="number" id="qw-inc" value="${calcState.income}"></div>
                  <div class="field"><label>Sarla Verma Multiplier</label><input type="number" id="qw-mult" value="${calcState.mult}"></div>
                  <div class="field"><label>Future Prospects %</label><input type="number" id="qw-pros" value="${calcState.prospects}"></div>
                  <div class="field"><label>Medical / Repair Bills (INR L)</label><input type="number" step="0.1" id="qw-med" value="${calcState.medBills}"></div>
                  <div class="field"><label>Functional Disability %</label><input type="number" id="qw-dis" value="${calcState.disPct}"></div>
                  <div class="field"><label>Interest Rate % p.a.</label><input type="number" step="0.25" id="qw-int" value="${calcState.interestPct}"></div>
                  <div class="field"><label>Accrual Period (yrs)</label><input type="number" step="0.5" id="qw-yrs" value="${calcState.years}"></div>
                </div>
              </div>
            </section>
            <section class="rp-form-card">
              <div class="rp-card-head"><h3>Structured Quantum Output</h3>${eyeLink('liability_assessor', c)}</div>
              <div class="rp-form-scroll">
                <div class="kv">
                  <div><span>Claim &amp; Loss Type</span><b class="mono">${esc(c.id)} · ${esc(c.loss)}</b></div>
                  <div><span>Current System Reserve</span><b class="mono">INR ${Number(c.reserve || 0).toFixed(2)} Lakhs</b></div>
                  <div><span>Principal Awardable Base</span><b class="mono">INR ${baseQ.toFixed(2)} Lakhs</b></div>
                  <div><span>Computed Interest (${calcState.interestPct}% x ${calcState.years}y)</span><b class="mono">INR ${intAmt.toFixed(2)} Lakhs</b></div>
                  <div><span>Recommended Quantum</span><b class="mono" style="color:var(--primary);font-size:15px">INR ${totalQ.toFixed(2)} Lakhs</b></div>
                </div>
              </div>
              <div class="rp-form-foot">
                <button type="button" class="btn sm" id="qw-medboard">${icon('activity', 13)} Refer Medical Board</button>
                <button type="button" class="btn primary sm" id="qw-submit">${icon('check', 13)} Submit Quantum (INR ${totalQ.toFixed(2)}L)</button>
              </div>
            </section>
          </div>
        </div>`;
    };
    return {
      title: 'Quantum Calculation Workbench',
      subTitle: 'Compute Sarla Verma multiplier, disability and interest quantum.',
      html: render(),
      after(root) {
        const bind = () => {
          const cs = root.querySelector('#qw-claim');
          if (cs) cs.onchange = () => { selSlug = cs.value; root.innerHTML = render(); bind(); };
          ['age', 'inc', 'mult', 'pros', 'med', 'dis', 'int', 'yrs'].forEach(k => {
            const map = { age: 'age', inc: 'income', mult: 'mult', pros: 'prospects', med: 'medBills', dis: 'disPct', int: 'interestPct', yrs: 'years' };
            const el = root.querySelector('#qw-' + k);
            if (el) el.onchange = () => { calcState[map[k]] = Number(el.value) || 0; root.innerHTML = render(); bind(); };
          });
          const mb = root.querySelector('#qw-medboard');
          if (mb) mb.onclick = () => {
            const c = TP.byId[selSlug];
            if (c) { c._medicalReferral = true; if (TP.addAudit) TP.addAudit(c, p.user.name, 'Referred to Medical Board', 'Assessor requested external board opinion'); TP.toast(`Referred ${c.id} to External Medical Board`, 'activity'); }
          };
          const sb = root.querySelector('#qw-submit');
          if (sb) sb.onclick = () => {
            const c = TP.byId[selSlug];
            if (!c) return;
            const multAmt = ((calcState.income * 12 * (1 + calcState.prospects / 100) * 0.67 * calcState.mult) / 100000);
            const baseQ = c.loss === 'Death' ? (multAmt + 1.9) : (calcState.medBills + (multAmt * (calcState.disPct / 100)) + 0.75);
            const totalQ = Number((baseQ + baseQ * (calcState.interestPct / 100) * calcState.years).toFixed(2));
            c.reserve = totalQ; c._quantumAssessed = true;
            if (TP.addAudit) TP.addAudit(c, p.user.name, `Quantum Recommended INR ${totalQ}L`, `Interest ${calcState.interestPct}%`);
            TP.touch(); TP.toast(`Quantum INR ${totalQ}L saved on ${c.id}`, 'check'); root.innerHTML = render(); bind();
          };
        };
        bind();
      }
    };
  };

  REG['liability_assessor:compromise'] = function (p) {
    let qText = '';
    let page = 1;
    const render = () => {
      const ql = qText.toLowerCase();
      const rows = TP.scopeOf(p).filter(c => !UI.isClosed(c) && (Number(c.reserve) || 0) <= 15)
        .filter(c => !ql || [c.id, c.claimant, c.court].some(x => String(x || '').toLowerCase().includes(ql)));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'FastDAR & Compromise Route Eligibility', 'Evaluate early direct settlement, Lok Adalat suitability and generate counsel briefs.')}
          ${UI.renderTableCard({
            id: 'la-cmp',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="cmp-q" class="select sm" style="min-width:220px" placeholder="Search claim, claimant, tribunal…" value="${esc(qText)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Claimant &amp; Loss', 'Reserve', 'Recommended Route', 'Brief Status', 'Actions'],
            allRows: rows, page, size: 12, noun: 'eligible claims',
            rowHtml: c => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/liability_assessor/claim/${c.slug}">${esc(c.id)}</a></td>
                <td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.loss)} · ${esc(c.court)}</div></td>
                <td class="mono">${TP.fmtReserve(c)}</td>
                <td><span class="cc-pill cc-pill-blue">${esc(c._compRoute || (c.litigated ? 'Lok Adalat' : 'FastDAR Direct Settlement'))}</span></td>
                <td>${c._briefSent ? '<span class="cc-pill cc-pill-green">Case Brief Sent</span>' : '<span class="chip">Draft</span>'}</td>
                <td style="white-space:nowrap">${eyeLink('liability_assessor', c)} <button type="button" class="btn sm primary" data-cmp-go="${esc(c.slug)}">Propose Compromise</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'FastDAR & Compromise Eligibility',
      subTitle: 'Pre-litigation and Lok Adalat settlement recommendations.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#cmp-q');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-cmp-go]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.cmpGo];
            if (c) UI.openRoleActionModal(p, c, 'assess_submit', () => { c._briefSent = true; root.innerHTML = render(); bind(); });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  /* ==================== 4. SURVEYOR / LOSS ASSESSOR ==================== */
  REG['surveyor:inspections'] = function (p) {
    let qText = '';
    let page = 1;
    const render = () => {
      const ql = qText.toLowerCase();
      const rows = TP.scopeOf(p).filter(c => !ql || [c.id, c.claimant, c.vehicle, c.city].some(x => String(x || '').toLowerCase().includes(ql)));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Third-Party Property & Vehicle Surveys', 'Conduct spot inspections, verify third-party vehicle/property damage and upload inspection notes.')}
          ${UI.renderTableCard({
            id: 'sv-ins',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="sv-q" class="select sm" style="min-width:220px" placeholder="Search claim, vehicle, city…" value="${esc(qText)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'TP Property / Claimant', 'Insured Vehicle &amp; Spot', 'Survey Status', 'SLA', 'Actions'],
            allRows: rows, page, size: 12, noun: 'TPPD surveys',
            rowHtml: c => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/surveyor/claim/${c.slug}">${esc(c.id)}</a></td>
                <td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">TP Property Damage</div></td>
                <td><span class="mono">${esc(c.vehicle)}</span><div style="font-size:10.5px;color:var(--muted)">${esc(c.city || 'Location')}</div></td>
                <td><span class="cc-pill ${c._surveyDone ? 'cc-pill-green' : 'cc-pill-amber'}">${c._surveyDone ? 'Spot Survey Done' : 'Inspection Assigned'}</span></td>
                <td>${TP.slaChip(c, p.slug)}</td>
                <td style="white-space:nowrap">${eyeLink('surveyor', c)} <button type="button" class="btn sm primary" data-sv-go="${esc(c.slug)}">Record Survey</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'TP Property Surveys',
      subTitle: 'Spot verification and damage causality recording.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#sv-q');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-sv-go]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.svGo];
            if (c) UI.openRoleActionModal(p, c, 'survey_submit', () => { root.innerHTML = render(); bind(); });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['surveyor:estimates'] = function (p) {
    const scope = TP.scopeOf(p);
    let selSlug = (scope[0] && scope[0].slug) || TP.claims[0].slug;
    const est = { parts: 1.45, labour: 0.45, paint: 0.25, deprPct: 30, salvage: 0.12 };
    const render = () => {
      const c = TP.byId[selSlug] || scope[0] || TP.claims[0];
      const gross = est.parts + est.labour + est.paint;
      const depr = est.parts * (est.deprPct / 100);
      const net = Math.max(0, Number((gross - depr - est.salvage).toFixed(2)));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Repair Estimates, Invoices & Depreciation', 'Compute parts depreciation per IRDAI norms, salvage deduction and net payable TPPD valuation.')}
          <div class="rp-split">
            <section class="rp-form-card">
              <div class="rp-card-head"><h3>Estimate &amp; Depreciation Inputs</h3></div>
              <div class="rp-form-scroll">
                <div class="form">
                  <div class="field full"><label>TPPD Claim</label>
                    <select id="sv-clm">${scope.slice(0, 20).map(x => `<option value="${esc(x.slug)}" ${x.slug === c.slug ? 'selected' : ''}>${esc(x.id)} — ${esc(x.claimant)}</option>`).join('')}</select>
                  </div>
                  <div class="field"><label>Parts Replace Estimate (INR L)</label><input type="number" step="0.05" id="sv-p" value="${est.parts}"></div>
                  <div class="field"><label>Labour &amp; Machining (INR L)</label><input type="number" step="0.05" id="sv-l" value="${est.labour}"></div>
                  <div class="field"><label>Painting Materials (INR L)</label><input type="number" step="0.05" id="sv-pt" value="${est.paint}"></div>
                  <div class="field"><label>IRDAI Depreciation % on Parts</label><input type="number" id="sv-dp" value="${est.deprPct}"></div>
                  <div class="field full"><label>Salvage Recovery Deduction (INR L)</label><input type="number" step="0.05" id="sv-sl" value="${est.salvage}"></div>
                </div>
              </div>
            </section>
            <section class="rp-form-card">
              <div class="rp-card-head"><h3>Assessment Summary</h3>${eyeLink('surveyor', c)}</div>
              <div class="rp-form-scroll">
                <div class="kv">
                  <div><span>Gross Estimate</span><b class="mono">INR ${gross.toFixed(2)} Lakhs</b></div>
                  <div><span>Depreciation (${est.deprPct}%)</span><b class="mono">- INR ${depr.toFixed(2)} Lakhs</b></div>
                  <div><span>Salvage Deduction</span><b class="mono">- INR ${est.salvage.toFixed(2)} Lakhs</b></div>
                  <div><span>Net Assessed TPPD Payable</span><b class="mono" style="color:var(--primary);font-size:15px">INR ${net.toFixed(2)} Lakhs</b></div>
                </div>
              </div>
              <div class="rp-form-foot">
                <button type="button" class="btn primary sm" id="sv-save">${icon('check', 13)} Submit Net Valuation (INR ${net.toFixed(2)}L)</button>
              </div>
            </section>
          </div>
        </div>`;
    };
    return {
      title: 'Estimates & Depreciation',
      subTitle: 'TPPD parts, labour, depreciation and salvage computation.',
      html: render(),
      after(root) {
        const bind = () => {
          const cl = root.querySelector('#sv-clm');
          if (cl) cl.onchange = () => { selSlug = cl.value; root.innerHTML = render(); bind(); };
          [['sv-p', 'parts'], ['sv-l', 'labour'], ['sv-pt', 'paint'], ['sv-dp', 'deprPct'], ['sv-sl', 'salvage']].forEach(([id, k]) => {
            const el = root.querySelector('#' + id);
            if (el) el.onchange = () => { est[k] = Number(el.value) || 0; root.innerHTML = render(); bind(); };
          });
          const sv = root.querySelector('#sv-save');
          if (sv) sv.onclick = () => {
            const c = TP.byId[selSlug];
            if (!c) return;
            const gross = est.parts + est.labour + est.paint;
            const net = Math.max(0, Number((gross - est.parts * (est.deprPct / 100) - est.salvage).toFixed(2)));
            c._surveyDone = true; c._assessedAmount = net; c.reserve = net;
            if (TP.addAudit) TP.addAudit(c, p.user.name, `TPPD Valuation INR ${net}L`, `Depreciation ${est.deprPct}%, Salvage ${est.salvage}L`);
            TP.touch(); TP.toast(`Saved TPPD valuation INR ${net}L on ${c.id}`, 'check'); root.innerHTML = render(); bind();
          };
        };
        bind();
      }
    };
  };

  /* ==================== 5. INVESTIGATION UNIT (SIU) ==================== */
  REG['investigation_unit:referrals'] = function (p) {
    let qText = '';
    let page = 1;
    const render = () => {
      const ql = qText.toLowerCase();
      const rows = TP.scopeOf(p).filter(c => !ql || [c.id, c.claimant, c.city].some(x => String(x || '').toLowerCase().includes(ql)));
      const invs = (TP.PROVIDERS || []).filter(x => x.type === 'Investigator');
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Investigation Referrals, Appointment & Legal Feedback', 'Assign panel investigators, monitor external field TAT and approve investigation fee expenses.')}
          ${UI.renderTableCard({
            id: 'iu-ref',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="iu-q" class="select sm" style="min-width:220px" placeholder="Search claim, claimant, city…" value="${esc(qText)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Claimant &amp; Location', 'Assigned Investigator', 'Legal Feedback', 'Status', 'Actions'],
            allRows: rows, page, size: 12, noun: 'investigation referrals',
            rowHtml: (c, idx) => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/investigation_unit/claim/${c.slug}">${esc(c.id)}</a></td>
                <td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.city)} · ${esc(c.loss)}</div></td>
                <td>${esc(c._assignedInvestigator || (invs[idx % Math.max(invs.length, 1)] && invs[idx % invs.length].name) || 'Panel Investigator')}</td>
                <td>${c.litigated ? 'Counsel Feedback Open' : 'Routine Referral'}</td>
                <td><span class="cc-pill ${c._fieldVerified ? 'cc-pill-green' : 'cc-pill-amber'}">${esc(c._siuStatus || (c._fieldVerified ? 'Report Ready' : 'In Progress'))}</span></td>
                <td style="white-space:nowrap">${eyeLink('investigation_unit', c)} <button type="button" class="btn sm primary" data-iu-act="${esc(c.slug)}">Assign / Dispose</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'Referrals & Panel Management',
      subTitle: 'Appoint investigators and manage SIU/Legal feedback loops.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#iu-q');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-iu-act]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.iuAct];
            if (c) UI.openRoleActionModal(p, c, 'siu_dispose', () => { root.innerHTML = render(); bind(); });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['investigation_unit:watchlist'] = function (p) {
    TP._watchlist = TP._watchlist || [
      { id: 'WL-01', type: 'Hospital', name: 'Metro Ortho Care Centre', city: 'Chennai', reason: 'Inflated implant billing pattern across 4 TP injury claims', status: 'Active Watch' },
      { id: 'WL-02', type: 'Vehicle', name: 'MH12TR9921', city: 'Pune', reason: 'Repeat third-party accident involvement within 9 months', status: 'Under SIU Hold' }
    ];
    let pFlags = 1;
    let pWatch = 1;
    const render = () => {
      const flagged = TP.claims.filter(c => c.fraudTrigger || c._siuStatus === 'Watchlist Flagged (SIU)' || c.inv);
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Fraud Red-Flags, Predictive Scoring & Watchlist', 'Score suspicious TP claims, check IIB repeat indicators and maintain SIU watchlist entities.', `
            <button type="button" class="btn primary sm" id="wl-add">${icon('plus', 13)} Add Watchlist Entry</button>
          `)}
          <div class="rp-split">
            ${UI.renderTableCard({
              id: 'iu-flg',
              toolbarHtml: '<h3>High-Risk &amp; Predictive Fraud Queue</h3>',
              scrollCls: 'rp-table-scroll--split',
              cols: ['Claim', 'Score', 'Red-Flag Indicators', 'Disposition'],
              allRows: flagged, page: pFlags, size: 10, noun: 'flagged claims', minWidth: 540,
              rowHtml: (c, idx) => {
                const score = c.fraudTrigger ? 86 : (58 + (idx * 7) % 30);
                return `
                  <tr>
                    <td><a class="cc-claim-link mono" href="#/p/investigation_unit/claim/${c.slug}">${esc(c.id)}</a><div style="font-size:10.5px;color:var(--muted)">${esc(c.claimant)}</div></td>
                    <td><span class="cc-pill ${score >= 75 ? 'cc-pill-red' : 'cc-pill-amber'}">${score}/100</span></td>
                    <td>${esc(c.fraudTrigger ? 'SIU Red-Flag Triggered' : 'Late Intimation / Multi-Claimant Check')}</td>
                    <td style="white-space:nowrap">${eyeLink('investigation_unit', c)} <button type="button" class="btn sm" data-wl-disp="${esc(c.slug)}">Review</button></td>
                  </tr>`;
              }
            })}
            ${UI.renderTableCard({
              id: 'iu-wls',
              toolbarHtml: `<h3>SIU Entity Watchlist (${num(TP._watchlist.length)})</h3>`,
              scrollCls: 'rp-table-scroll--split',
              cols: ['Ref', 'Entity &amp; Type', 'City', 'Status'],
              allRows: TP._watchlist, page: pWatch, size: 10, noun: 'watchlist entities',
              stickyActions: false, minWidth: 500,
              rowHtml: w => `
                <tr>
                  <td class="mono">${esc(w.id)}</td>
                  <td><b>${esc(w.name)}</b> <span class="chip">${esc(w.type)}</span><div style="font-size:10.5px;color:var(--muted)">${esc(w.reason)}</div></td>
                  <td>${esc(w.city)}</td>
                  <td><span class="cc-pill cc-pill-red">${esc(w.status)}</span></td>
                </tr>`
            })}
          </div>
        </div>`;
    };
    return {
      title: 'Fraud Red-Flags & Watchlist',
      subTitle: 'Predictive scoring, IIB history checks and entity blacklisting.',
      html: render(),
      after(root) {
        const bind = () => {
          const add = root.querySelector('#wl-add');
          if (add) add.onclick = () => {
            UI.openModalWithForm('Add SIU Watchlist Entity', 'shield', '#ef4444', `
              <div class="field"><label>Entity Type</label><select id="wl-t"><option>Hospital</option><option>Advocate</option><option>Vehicle</option><option>Doctor</option><option>Claimant</option></select></div>
              <div class="field"><label>City</label><input type="text" id="wl-c" value="Chennai"></div>
              <div class="field full"><label>Entity Name / Registration *</label><input type="text" id="wl-n" placeholder="Hospital, doctor or vehicle registration…"></div>
              <div class="field full"><label>Reason / Pattern Observed *</label><textarea id="wl-r" rows="2"></textarea></div>
            `, 'Add to Watchlist', () => {
              const name = (document.getElementById('wl-n').value || '').trim();
              if (!name) { TP.toast('Entity name is required', 'alert'); return; }
              TP._watchlist.unshift({ id: `WL-0${TP._watchlist.length + 1}`, type: document.getElementById('wl-t').value, name, city: document.getElementById('wl-c').value, reason: document.getElementById('wl-r').value || 'SIU Monitoring', status: 'Active Watch' });
              TP.closeAll(); TP.toast(`Added ${name} to SIU Watchlist`, 'check'); root.innerHTML = render(); bind();
            });
          };
          root.querySelectorAll('[data-wl-disp]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.wlDisp];
            if (c) UI.openRoleActionModal(p, c, 'siu_dispose', () => { root.innerHTML = render(); bind(); });
          });
          UI.bindPagers(root, (id, np) => {
            if (id === 'iu-flg') pFlags = np; else pWatch = np;
            root.innerHTML = render(); bind();
          });
        };
        bind();
      }
    };
  };

  /* ==================== 6. INVESTIGATION OFFICER / INVESTIGATOR ==================== */
  REG['investigation:field'] = function (p) {
    const scope = TP.scopeOf(p);
    let selSlug = (scope[0] && scope[0].slug) || TP.claims[0].slug;
    let page = 1;
    const render = () => {
      const c = TP.byId[selSlug] || scope[0] || TP.claims[0];
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Vehicle, DL, Owner-Driver & Accident Site Verification', 'Complete structured spot verification checklists for RC, Sarathi DL endorsement, FIR and witnesses.')}
          <div class="rp-split">
            <section class="rp-form-card">
              <div class="rp-card-head"><h3>Field Verification Form</h3></div>
              <div class="rp-form-scroll">
                <div class="form">
                  <div class="field full"><label>Assigned Field Case</label>
                    <select id="iv-clm">${scope.slice(0, 30).map(x => `<option value="${esc(x.slug)}" ${x.slug === c.slug ? 'selected' : ''}>${esc(x.id)} — ${esc(x.claimant)} (${esc(x.vehicle)})</option>`).join('')}</select>
                  </div>
                  <div class="field"><label>RC &amp; Permit / Fitness Check</label><select id="iv-rc"><option>Valid on Date of Loss</option><option>Fitness Expired</option><option>Route Permit Deviation</option></select></div>
                  <div class="field"><label>Sarathi Driving Licence Verification</label><select id="iv-dl"><option>Valid LMV / Transport Endorsed</option><option>Licence Expired</option><option>No Hazardous / Transport Badge</option></select></div>
                  <div class="field"><label>Owner-Driver Consent &amp; Auth</label><select id="iv-ow"><option>Paid Driver Authorized by Owner</option><option>Owner Driving</option><option>Unauthorized / Stolen Claimed</option></select></div>
                  <div class="field"><label>Police FIR &amp; Spot Panchnama</label><select id="iv-fir"><option>Verified at Police Station</option><option>Charge Sheet Pending</option><option>Vehicle Number Mismatch</option></select></div>
                  <div class="field full"><label>Field Spot &amp; Witness Observations *</label><textarea id="iv-note" rows="3" placeholder="Capture spot geometry, eye-witness statement and IO findings…">${esc(c._fieldNote || '')}</textarea></div>
                </div>
              </div>
              <div class="rp-form-foot">
                <button type="button" class="btn primary sm" id="iv-save">${icon('check', 13)} Save Field Verification</button>
              </div>
            </section>
            ${UI.renderTableCard({
              id: 'iv-list',
              toolbarHtml: `<h3>Assigned Field Cases (${num(scope.length)})</h3>`,
              scrollCls: 'rp-table-scroll--split',
              cols: ['Claim', 'Vehicle / City', 'Status', 'View'],
              allRows: scope, page, size: 10, noun: 'field cases', minWidth: 460,
              rowHtml: x => `
                <tr>
                  <td><a href="javascript:void(0)" class="cc-claim-link mono" data-iv-pick="${esc(x.slug)}">${esc(x.id)}</a><div style="font-size:10.5px;color:var(--muted)">${esc(x.claimant)}</div></td>
                  <td class="mono">${esc(x.vehicle)}<div style="font-size:10.5px;color:var(--muted)">${esc(x.city)}</div></td>
                  <td><span class="cc-pill ${x._fieldVerified ? 'cc-pill-green' : 'cc-pill-amber'}">${x._fieldVerified ? 'Verified' : 'Pending'}</span></td>
                  <td>${eyeLink('investigation', x)}</td>
                </tr>`
            })}
          </div>
        </div>`;
    };
    return {
      title: 'Vehicle, DL & Site Verification',
      subTitle: 'Field investigation of vehicle, licence, owner-driver and accident spot.',
      html: render(),
      after(root) {
        const bind = () => {
          const cs = root.querySelector('#iv-clm');
          if (cs) cs.onchange = () => { selSlug = cs.value; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-iv-pick]').forEach(a => a.onclick = () => { selSlug = a.dataset.ivPick; root.innerHTML = render(); bind(); });
          const sv = root.querySelector('#iv-save');
          if (sv) sv.onclick = () => {
            const c = TP.byId[selSlug];
            if (!c) return;
            c._fieldVerified = true;
            c._fieldNote = root.querySelector('#iv-note').value;
            if (TP.addAudit) TP.addAudit(c, p.user.name, 'Field Site & DL Verified', `${root.querySelector('#iv-rc').value}; ${root.querySelector('#iv-dl').value}`);
            TP.touch(); TP.toast(`Saved field verification on ${c.id}`, 'check'); root.innerHTML = render(); bind();
          };
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['investigation:victim'] = function (p) {
    let qText = '';
    let page = 1;
    const render = () => {
      const ql = qText.toLowerCase();
      const rows = TP.scopeOf(p).filter(c => !ql || [c.id, c.claimant, c.loss].some(x => String(x || '').toLowerCase().includes(ql)));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Victim, Legal Heirs, Injury & Income Verification', 'Upload guided evidence checklists for dependency, employer income verification and medical treatment authenticity.')}
          ${UI.renderTableCard({
            id: 'iv-vic',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="iv-vq" class="select sm" style="min-width:220px" placeholder="Search claim, victim, loss type…" value="${esc(qText)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Victim &amp; Loss', 'Verified Monthly Income', 'Guided Evidence', 'Status', 'Actions'],
            allRows: rows, page, size: 12, noun: 'victim checks',
            rowHtml: c => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/investigation/claim/${c.slug}">${esc(c.id)}</a></td>
                <td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.loss)}</div></td>
                <td class="mono">${c._verifiedIncome ? 'INR ' + num(c._verifiedIncome) : 'Pending Check'}</td>
                <td>ID, Legal Heir Cert, Income Proof, Hospital MLC</td>
                <td><span class="cc-pill ${c._victimReportDone ? 'cc-pill-green' : 'cc-pill-amber'}">${c._victimReportDone ? 'Report Submitted' : 'Awaiting Report'}</span></td>
                <td style="white-space:nowrap">${eyeLink('investigation', c)} <button type="button" class="btn sm primary" data-vic-sub="${esc(c.slug)}">Submit Report</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'Victim & Income Verification',
      subTitle: 'Submit structured dependency, income and hospital MLC investigation report.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#iv-vq');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-vic-sub]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.vicSub];
            if (!c) return;
            UI.openRoleActionModal(p, c, 'inv_verify', () => { c._victimReportDone = true; c._verifiedIncome = 28500; root.innerHTML = render(); bind(); });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  /* ==================== 7. EXTERNAL EXPERT / ASSESSOR ==================== */
  REG['external_assessor:medical'] = function (p) {
    let qText = '';
    let page = 1;
    const render = () => {
      const ql = qText.toLowerCase();
      const rows = TP.scopeOf(p)
        .filter(c => c.loss === 'Grievous Injury' || c.loss === 'Death' || c._medicalReferral)
        .filter(c => !ql || [c.id, c.claimant, c.loss].some(x => String(x || '').toLowerCase().includes(ql)));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Medical Board, Expense & Permanent Disability Reviews', 'Review permanent functional disability %, validate hospital bills and submit medical board opinions.')}
          ${UI.renderTableCard({
            id: 'ex-med',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="ex-mq" class="select sm" style="min-width:220px" placeholder="Search claim, claimant, injury…" value="${esc(qText)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Claimant &amp; Injury', 'Disability Assessed', 'Admissible Reserve', 'Opinion Status', 'Actions'],
            allRows: rows, page, size: 12, noun: 'medical referrals',
            rowHtml: c => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/external_assessor/claim/${c.slug}">${esc(c.id)}</a></td>
                <td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.loss)}</div></td>
                <td class="mono">${c._expertReviewed ? 'Assessed' : 'Pending Evaluation'}</td>
                <td class="mono">${TP.fmtReserve(c)}</td>
                <td><span class="cc-pill ${c._expertReviewed ? 'cc-pill-green' : 'cc-pill-amber'}">${c._expertReviewed ? 'Opinion Submitted' : 'Awaiting Board'}</span></td>
                <td style="white-space:nowrap">${eyeLink('external_assessor', c)} <button type="button" class="btn sm primary" data-ex-m="${esc(c.slug)}">Medical Review</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'Medical & Disability Reviews',
      subTitle: 'Independent medical board evaluation and hospital bill scrutiny.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#ex-mq');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-ex-m]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.exM];
            if (c) UI.openRoleActionModal(p, c, 'expert_assess', () => { root.innerHTML = render(); bind(); });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['external_assessor:tppd'] = function (p) {
    let qText = '';
    let page = 1;
    const render = () => {
      const ql = qText.toLowerCase();
      const rows = TP.scopeOf(p)
        .filter(c => c.loss === 'TP Property Damage')
        .filter(c => !ql || [c.id, c.claimant, c.vehicle].some(x => String(x || '').toLowerCase().includes(ql)));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'TPPD Technical Valuation & Direct Assessment', 'Independent causality verification, heavy commercial repair validation and direct settlement fitness.')}
          ${UI.renderTableCard({
            id: 'ex-tpp',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="ex-tq" class="select sm" style="min-width:220px" placeholder="Search claim, claimant, vehicle…" value="${esc(qText)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Claimant &amp; Property', 'Vehicle', 'Technical Reserve', 'Opinion Status', 'Actions'],
            allRows: rows, page, size: 12, noun: 'TPPD referrals',
            rowHtml: c => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/external_assessor/claim/${c.slug}">${esc(c.id)}</a></td>
                <td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">TP Property Damage</div></td>
                <td class="mono">${esc(c.vehicle)}</td>
                <td class="mono">${TP.fmtReserve(c)}</td>
                <td><span class="cc-pill ${c._expertReviewed ? 'cc-pill-green' : 'cc-pill-amber'}">${c._expertReviewed ? 'Valuation Submitted' : 'Review Pending'}</span></td>
                <td style="white-space:nowrap">${eyeLink('external_assessor', c)} <button type="button" class="btn sm primary" data-ex-t="${esc(c.slug)}">Technical Valuation</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'TPPD Technical Valuation',
      subTitle: 'Independent technical assessment for third-party property claims.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#ex-tq');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-ex-t]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.exT];
            if (c) UI.openRoleActionModal(p, c, 'expert_assess', () => { root.innerHTML = render(); bind(); });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };
})();
