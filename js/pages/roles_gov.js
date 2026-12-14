/* ============================================================
   Role Subpages — Approvals, Legal, Advocate, Finance, Recovery,
                   MIS, Admin & QC Reviewer
   ============================================================ */
(function () {
  'use strict';
  const TP = (window.TP = window.TP || {});
  const { icon, esc, num } = TP;
  const UI = TP.roleUI;
  const REG = (TP.roleSubpages = TP.roleSubpages || {});

  const eyeLink = (slug, c) =>
    `<a class="icon-btn" href="#/p/${slug}/claim/${c.slug}" title="View Claim Details" aria-label="View Claim">${icon('eye', 14)}</a>`;

  /* ==================== 8. CLAIMS APPROVER ==================== */
  REG['claims_approver:liability'] = function (p) {
    let fType = '';
    let qText = '';
    let page = 1;
    const render = () => {
      const ql = qText.toLowerCase();
      const rows = TP.claims
        .filter(c => ['liability_assessment', 'quantum_assessment', 'pending_approval', 'offer_made', 'lok_adalat'].includes(c.status))
        .filter(c => !fType || c.status === fType)
        .filter(c => !ql || [c.id, c.claimant, c.court, c.loss].some(x => String(x || '').toLowerCase().includes(ql)));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Liability, Offer & Compromise Approvals', 'Execute maker-checker sign-off on liability recommendations, settlement offers and compromise notes.')}
          ${UI.renderTableCard({
            id: 'ap-lib',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="ap-lq" class="select sm" style="min-width:220px" placeholder="Search claim, claimant, tribunal…" value="${esc(qText)}"><select id="ap-lt" class="select sm"><option value="">All Approval Types</option><option value="liability_assessment" ${fType === 'liability_assessment' ? 'selected' : ''}>Liability Decision</option><option value="pending_approval" ${fType === 'pending_approval' ? 'selected' : ''}>Pending DoA Approval</option><option value="offer_made" ${fType === 'offer_made' ? 'selected' : ''}>Settlement / Offer</option><option value="lok_adalat" ${fType === 'lok_adalat' ? 'selected' : ''}>Lok Adalat Compromise</option></select></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Claimant &amp; Loss', 'Proposed Reserve', 'Required Level', 'Status', 'SLA', 'Actions'],
            allRows: rows, page, size: 12, noun: 'approvals pending',
            rowHtml: c => {
              const lvl = c.reserve >= 50 ? 'National' : c.reserve >= 20 ? 'Technical' : c.reserve >= 10 ? 'Zonal' : 'Branch';
              return `
                <tr>
                  <td><a class="cc-claim-link mono" href="#/p/claims_approver/claim/${c.slug}">${esc(c.id)}</a></td>
                  <td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.loss)} · ${esc(c.court)}</div></td>
                  <td class="mono"><b>${TP.fmtReserve(c)}</b></td>
                  <td><span class="chip">${lvl} Committee</span></td>
                  <td>${TP.statusChip(c.status)}</td>
                  <td>${TP.slaChip(c, p.slug)}</td>
                  <td style="white-space:nowrap">${eyeLink('claims_approver', c)} <button type="button" class="btn sm primary" data-ap-dec="${esc(c.slug)}">Approve / Decide</button></td>
                </tr>`;
            }
          })}
        </div>`;
    };
    return {
      title: 'Liability & Offer Approvals',
      subTitle: 'Authority-matrix maker-checker approvals across TP reserves and offers.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#ap-lq');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          const sel = root.querySelector('#ap-lt');
          if (sel) sel.onchange = () => { fType = sel.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-ap-dec]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.apDec];
            if (c) UI.openRoleActionModal(p, c, 'approve_decide', () => { root.innerHTML = render(); bind(); });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['claims_approver:litigation'] = function (p) {
    let page = 1;
    let doaPage = 1;
    let qText = '';
    const render = () => {
      const ql = qText.toLowerCase();
      const rows = TP.claims
        .filter(c => c.litigated || c.reserve >= 15 || c.status === 'award_passed' || c.status === 'award_compliance')
        .filter(c => !ql || [c.id, c.claimant, c.court].some(x => String(x || '').toLowerCase().includes(ql)));
      const auth = TP.AUTHORITY_MATRIX || [];
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Litigation Reserves, Fee Bills & Award Decisions', 'Approve high-value litigation reserves, committee references, advocate fee schedules and comply-vs-appeal notes.')}
          <div class="rp-split">
            ${UI.renderTableCard({
              id: 'ap-hv',
              toolbarHtml: `<div class="rp-toolbar"><h3>High-Value &amp; Award Sign-Off Queue</h3><input type="text" id="ap-hq" class="select sm" style="min-width:170px" placeholder="Search claim…" value="${esc(qText)}"></div>`,
              scrollCls: 'rp-table-scroll--split',
              cols: ['Claim', 'Type &amp; Tribunal', 'Amount', 'Status', 'Actions'],
              allRows: rows, page, size: 10, noun: 'litigation approvals', minWidth: 560,
              rowHtml: c => `
                <tr>
                  <td><a class="cc-claim-link mono" href="#/p/claims_approver/claim/${c.slug}">${esc(c.id)}</a><div style="font-size:10.5px;color:var(--muted)">${esc(c.claimant)}</div></td>
                  <td>${c.status === 'award_passed' ? 'Award Comply vs Appeal' : 'High-Value Reserve'}<div style="font-size:10.5px;color:var(--muted)">${esc(c.court)}</div></td>
                  <td class="mono"><b>${TP.fmtReserve(c)}</b></td>
                  <td>${TP.statusChip(c.status)}</td>
                  <td style="white-space:nowrap">${eyeLink('claims_approver', c)} <button type="button" class="btn sm primary" data-lit-dec="${esc(c.slug)}">Sign Off</button></td>
                </tr>`
            })}
            ${UI.renderTableCard({
              id: 'ap-doa',
              toolbarHtml: '<h3>Authority Matrix (DoA Limits)</h3>',
              scrollCls: 'rp-table-scroll--split',
              cols: ['Role / Level', 'Reserve Limit', 'Compromise', 'Appeal'],
              allRows: auth, page: doaPage, size: 10, noun: 'DoA tiers',
              stickyActions: false, minWidth: 460,
              rowHtml: r => `
                <tr>
                  <td><b>${esc(r.role)}</b></td>
                  <td class="mono">${esc(r.reserve)}</td>
                  <td class="mono">${esc(r.compromise)}</td>
                  <td>${esc(r.appeal)}</td>
                </tr>`
            })}
          </div>
        </div>`;
    };
    return {
      title: 'Litigation Reserves & Awards',
      subTitle: 'Committee, reserve and comply-vs-appeal sign-offs.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#ap-hq');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-lit-dec]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.litDec];
            if (c) UI.openRoleActionModal(p, c, 'approve_decide', () => { root.innerHTML = render(); bind(); });
          });
          UI.bindPagers(root, (id, np) => {
            if (id === 'ap-hv') page = np; else doaPage = np;
            root.innerHTML = render(); bind();
          });
        };
        bind();
      }
    };
  };

  REG['claims_approver:exceptions'] = function (p) {
    let qText = '';
    let page = 1;
    const render = () => {
      const ql = qText.toLowerCase();
      const rows = TP.claims
        .filter(c => c.fraudTrigger || c.status === 'repudiated' || c.status === 'reopened' || c._denialProposal || c._reopenReq || c._writeOffReq)
        .filter(c => !ql || [c.id, c.claimant, c.loss].some(x => String(x || '').toLowerCase().includes(ql)));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Denials, Reopen, Write-Off & Fraud Clearance', 'Review repudiation proposals, closed-claim reopen requests, recovery write-offs and SIU red-flag exceptions.')}
          ${UI.renderTableCard({
            id: 'ap-exc',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="ap-eq" class="select sm" style="min-width:220px" placeholder="Search claim, claimant, exception…" value="${esc(qText)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Claimant &amp; Loss', 'Exception Category', 'Reserve / Write-Off', 'Current Status', 'Actions'],
            allRows: rows, page, size: 12, noun: 'exceptions',
            rowHtml: c => {
              const cat = c._writeOffReq ? 'Recovery Write-Off' : c._reopenReq ? 'Claim Reopen Request' : c._denialProposal || c.status === 'repudiated' ? 'Liability Denial / Repudiation' : 'SIU Fraud Exception';
              return `
                <tr>
                  <td><a class="cc-claim-link mono" href="#/p/claims_approver/claim/${c.slug}">${esc(c.id)}</a></td>
                  <td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.loss)}</div></td>
                  <td><span class="cc-pill cc-pill-red">${esc(cat)}</span></td>
                  <td class="mono">${TP.fmtReserve(c)}</td>
                  <td>${TP.statusChip(c.status)}</td>
                  <td style="white-space:nowrap">${eyeLink('claims_approver', c)} <button type="button" class="btn sm primary" data-exc-dec="${esc(c.slug)}">Authorize Exception</button></td>
                </tr>`;
            }
          })}
        </div>`;
    };
    return {
      title: 'Denials, Reopen & Exceptions',
      subTitle: 'Approve denials, claim reopenings, write-offs and SIU fraud clearances.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#ap-eq');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-exc-dec]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.excDec];
            if (c) UI.openRoleActionModal(p, c, 'approve_decide', () => { c._reopenReq = false; c._writeOffReq = false; root.innerHTML = render(); bind(); });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  /* ==================== 9. LEGAL / LITIGATION OFFICER ==================== */
  REG['legal_officer:petitions'] = function (p) {
    let qText = '';
    let page = 1;
    const render = () => {
      let rows = TP.claims.filter(c => c.litigated || c.status === 'petition_received' || c.status === 'ws_due' || c.status === 'closed');
      if (qText) {
        const ql = qText.toLowerCase();
        rows = rows.filter(c => [c.id, c.claimant, c.court, c.advocate, c.mactNo].some(x => String(x || '').toLowerCase().includes(ql)));
      }
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Petitions, Summons, Multi-Claimant Grouping & Counsel', 'Track MACT petitions, group connected accident claims, appoint or substitute counsel and file Sec 170 applications.')}
          ${UI.renderTableCard({
            id: 'lo-pet',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="lp-q" class="select sm" style="min-width:240px" placeholder="Search claim, tribunal, MACT case no, advocate…" value="${esc(qText)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim / MACT', 'Claimant &amp; Tribunal', 'Appointed Advocate', 'Sec 170 / Group', 'WS Status', 'Actions'],
            allRows: rows, page, size: 12, noun: 'litigation petitions',
            rowHtml: c => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/legal_officer/claim/${c.slug}">${esc(c.id)}</a><div class="mono" style="font-size:10.5px;color:var(--muted)">${esc(c.mactNo || 'MCOP Pending')}</div></td>
                <td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.court)}</div></td>
                <td>${esc(c.advocate || 'Unassigned')}</td>
                <td>${c._sec170 ? '<span class="cc-pill cc-pill-blue">Sec 170 Granted</span>' : '<span class="chip">Standard Defence</span>'}</td>
                <td><span class="cc-pill ${c.wsFiled ? 'cc-pill-green' : 'cc-pill-amber'}">${c.wsFiled ? 'WS Filed' : 'WS Due'}</span></td>
                <td style="white-space:nowrap">${eyeLink('legal_officer', c)} <button type="button" class="btn sm primary" data-lp-act="${esc(c.slug)}">Counsel / Sec 170</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'Petitions, Summons & Counsel',
      subTitle: 'Manage MACT summons, panel advocate appointments and Sec 170 permissions.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#lp-q');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-lp-act]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.lpAct];
            if (!c) return;
            const advs = (TP.PROVIDERS || []).filter(x => x.type === 'Advocate');
            UI.openModalWithForm(`Petition & Counsel Action (${c.id})`, 'gavel', '#7c3aed', `
              <div class="field"><label>Appoint / Substitute Panel Advocate</label>
                <select id="lp-adv">${advs.map(a => `<option ${c.advocate === a.name ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select>
              </div>
              <div class="field"><label>Section 170 Contest Permission</label>
                <select id="lp-170"><option value="0" ${!c._sec170 ? 'selected' : ''}>Not Applied / N/A</option><option value="1" ${c._sec170 ? 'selected' : ''}>Application Filed / Granted</option></select>
              </div>
              <div class="field full"><label>Multi-Claimant Accident Group Ref</label><input type="text" id="lp-grp" value="${esc(c.accidentGroup || 'GRP-' + (c.vehicle || 'TP'))}"></div>
              <div class="field full"><label>Instruction to Counsel / Reason *</label><textarea id="lp-rem" rows="2" placeholder="Record substitution rationale, Sec 170 grounds or legal opinion request…"></textarea></div>
            `, 'Save Legal Instruction', () => {
              const adv = document.getElementById('lp-adv').value;
              const prev = c.advocate;
              c.advocate = adv;
              c._sec170 = document.getElementById('lp-170').value === '1';
              c.accidentGroup = document.getElementById('lp-grp').value;
              if (TP.ADVOCATE_HISTORY && prev && prev !== adv) {
                TP.ADVOCATE_HISTORY.unshift({ claimId: c.id, prevAdvocate: prev, newAdvocate: adv, date: TP.fmtDate(TP.today), reason: document.getElementById('lp-rem').value || 'Counsel Substitution' });
              }
              if (TP.addAudit) TP.addAudit(c, p.user.name, `Counsel: ${adv}`, document.getElementById('lp-rem').value || 'Updated petition controls');
              TP.touch(); TP.closeAll(); TP.toast(`Updated counsel & petition on ${c.id}`, 'check'); root.innerHTML = render(); bind();
            });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['legal_officer:trial'] = function (p) {
    let qText = '';
    let page = 1;
    const render = () => {
      const ql = qText.toLowerCase();
      const rows = TP.claims.filter(c => c.litigated)
        .filter(c => !ql || [c.id, c.claimant, c.court, c.advocate].some(x => String(x || '').toLowerCase().includes(ql)));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Trial Tracking, Hearing Diary, WS & Compromise', 'Track Written Statement filing, scheduled tribunal hearings, witness expenses, Lok Adalat referrals and ex-parte/dismissal motions.')}
          ${UI.renderTableCard({
            id: 'lo-trl',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="lt-q" class="select sm" style="min-width:220px" placeholder="Search claim, tribunal, counsel…" value="${esc(qText)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Tribunal &amp; Advocate', 'Hearing Schedule', 'WS / Stage', 'Actions'],
            allRows: rows, page, size: 12, noun: 'trial matters',
            rowHtml: c => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/legal_officer/claim/${c.slug}">${esc(c.id)}</a><div style="font-size:10.5px;color:var(--muted)">${esc(c.claimant)}</div></td>
                <td><b>${esc(c.court)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.advocate || 'Counsel')}</div></td>
                <td class="mono">${c.nextHearing ? 'Scheduled: ' + TP.fmtDate(c.nextHearing) : 'Await Date'}</td>
                <td><span class="cc-pill ${c.wsFiled ? 'cc-pill-green' : 'cc-pill-amber'}">${c.wsFiled ? 'WS Filed' : 'WS Pending'}</span></td>
                <td style="white-space:nowrap">${eyeLink('legal_officer', c)} <button type="button" class="btn sm primary" data-lt-act="${esc(c.slug)}">Update Trial / WS</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'Trial Tracking & Hearing Diary',
      subTitle: 'Update hearing adjournments, WS filings and Lok Adalat referrals.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#lt-q');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-lt-act]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.ltAct];
            if (c) UI.openRoleActionModal(p, c, 'legal_update', () => { root.innerHTML = render(); bind(); });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['legal_officer:awards'] = function (p) {
    let qText = '';
    let page = 1;
    const render = () => {
      const ql = qText.toLowerCase();
      const rows = TP.claims
        .filter(c => c.status === 'award_passed' || c.status === 'award_compliance' || c.status === 'appeal' || c._appealFiled || c.litigated)
        .filter(c => !ql || [c.id, c.claimant, c.court].some(x => String(x || '').toLowerCase().includes(ql)));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Awards, Compliance, Execution & Appeals', 'Decide award compliance vs High Court appeal, track Sec 173 statutory deposits and route Pay-and-Recover files.')}
          ${UI.renderTableCard({
            id: 'lo-awd',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="la-aq" class="select sm" style="min-width:220px" placeholder="Search claim, claimant, tribunal…" value="${esc(qText)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Claimant &amp; Tribunal', 'Award / Reserve', 'Route Decision', 'Statutory Deposit / P&amp;R', 'Actions'],
            allRows: rows, page, size: 12, noun: 'award matters',
            rowHtml: c => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/legal_officer/claim/${c.slug}">${esc(c.id)}</a></td>
                <td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.court)}</div></td>
                <td class="mono"><b>${TP.fmtReserve(c)}</b></td>
                <td><span class="cc-pill ${c._appealFiled ? 'cc-pill-amber' : 'cc-pill-blue'}">${c._appealFiled ? 'Appeal Filed (HC)' : c.status === 'award_passed' ? 'Comply Review' : 'Trial Active'}</span></td>
                <td>${c._payRecover ? '<span class="cc-pill cc-pill-red">Pay &amp; Recover</span>' : '<span class="chip">Standard Award</span>'}</td>
                <td style="white-space:nowrap">${eyeLink('legal_officer', c)} <button type="button" class="btn sm primary" data-aw-go="${esc(c.slug)}">Comply / Appeal</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'Awards, Compliance & Appeals',
      subTitle: 'Manage award satisfaction, statutory deposits, Pay-and-Recover and High Court appeals.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#la-aq');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-aw-go]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.awGo];
            if (!c) return;
            UI.openModalWithForm(`Award Compliance / Appeal (${c.id})`, 'gavel', '#7c3aed', `
              <div class="field"><label>Decision</label><select id="aw-dec"><option value="comply">Recommend Comply &amp; Pay</option><option value="appeal">Recommend High Court Appeal (Sec 173)</option><option value="pr">Comply with Pay &amp; Recover Rights</option></select></div>
              <div class="field"><label>Sec 173 Statutory Deposit (INR)</label><input type="number" id="aw-dep" value="25000"></div>
              <div class="field full"><label>Tribunal Order Summary *</label><textarea id="aw-note" rows="2" placeholder="Record interest % awarded, appeal grounds or pay-and-recover breach…"></textarea></div>
            `, 'Submit Recommendation', () => {
              const d = document.getElementById('aw-dec').value;
              if (d === 'appeal') c._appealFiled = true;
              if (d === 'pr') c._payRecover = true;
              if (d === 'comply' || d === 'pr') c.status = 'award_passed';
              if (TP.addAudit) TP.addAudit(c, p.user.name, `Award Action: ${d.toUpperCase()}`, document.getElementById('aw-note').value || 'Recorded on Award Desk');
              TP.touch(); TP.closeAll(); TP.toast(`Saved award decision on ${c.id}`, 'check'); root.innerHTML = render(); bind();
            });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['legal_officer:feebills'] = function (p) {
    let page = 1;
    let qText = '';
    const seedBills = () => TP.claims.filter(c => c.litigated).slice(0, 24).map((c, i) => ({
      billNo: `FEE-2026-${310 + i}`, claim: c, advocate: c.advocate || 'Panel Counsel', stage: c.wsFiled ? 'Written Statement + Evidence' : 'Appearance', amt: 15000 + (i % 6) * 2500, status: c._feeVerified ? 'Approved for Finance' : 'Submitted'
    }));
    const render = () => {
      const ql = qText.toLowerCase();
      const rows = seedBills().filter(b => !ql || [b.billNo, b.claim.id, b.advocate].some(x => String(x || '').toLowerCase().includes(ql)));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Advocate Fee Bills & Empanelment Performance', 'Verify submitted advocate fee bills against stage fee schedules and forward approved vouchers to Finance.')}
          ${UI.renderTableCard({
            id: 'lo-fee',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="lo-fq" class="select sm" style="min-width:220px" placeholder="Search bill no, claim, advocate…" value="${esc(qText)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Bill No', 'Claim', 'Panel Advocate', 'Stage', 'Claimed (INR)', 'Status', 'Actions'],
            allRows: rows, page, size: 12, noun: 'fee bills',
            rowHtml: b => `
              <tr>
                <td class="mono"><b>${esc(b.billNo)}</b></td>
                <td><a class="cc-claim-link mono" href="#/p/legal_officer/claim/${b.claim.slug}">${esc(b.claim.id)}</a></td>
                <td>${esc(b.advocate)}</td>
                <td>${esc(b.stage)}</td>
                <td class="mono">INR ${num(b.amt)}</td>
                <td><span class="cc-pill ${b.status === 'Approved for Finance' ? 'cc-pill-green' : 'cc-pill-amber'}">${esc(b.status)}</span></td>
                <td style="white-space:nowrap">${eyeLink('legal_officer', b.claim)} ${b.status !== 'Approved for Finance' ? `<button type="button" class="btn sm primary" data-fb-ok="${esc(b.claim.slug)}">Verify &amp; Forward</button>` : ''}</td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'Advocate Fee Bills & Panel',
      subTitle: 'Schedule-aligned verification of advocate invoices.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#lo-fq');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-fb-ok]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.fbOk];
            if (!c) return;
            c._feeVerified = true;
            if (TP.addAudit) TP.addAudit(c, p.user.name, 'Advocate Fee Bill Verified', 'Forwarded to Finance payment desk');
            TP.touch(); TP.toast(`Verified fee bill for ${c.id}`, 'check'); root.innerHTML = render(); bind();
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  /* ==================== 10. ADVOCATE / LEGAL REPRESENTATIVE ==================== */
  REG['advocate:briefs'] = function (p) {
    let qText = '';
    let page = 1;
    const render = () => {
      const ql = qText.toLowerCase();
      const rows = TP.scopeOf(p).filter(c => !ql || [c.id, c.claimant, c.court].some(x => String(x || '').toLowerCase().includes(ql)));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Case Briefs, Written Statements & Pleadings', 'Review assigned TP briefs, draft and upload Written Statements (WS) and record defence notes.')}
          ${UI.renderTableCard({
            id: 'ad-br',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="ad-bq" class="select sm" style="min-width:220px" placeholder="Search claim, claimant, tribunal…" value="${esc(qText)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Claimant &amp; Tribunal', 'Loss &amp; Reserve', 'WS Filing Status', 'Actions'],
            allRows: rows, page, size: 12, noun: 'assigned briefs',
            rowHtml: c => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/advocate/claim/${c.slug}">${esc(c.id)}</a></td>
                <td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.court)} · ${esc(c.mactNo || 'MACT')}</div></td>
                <td class="mono">${esc(c.loss)} · ${TP.fmtReserve(c)}</td>
                <td><span class="cc-pill ${c.wsFiled ? 'cc-pill-green' : 'cc-pill-amber'}">${c.wsFiled ? 'WS Filed' : 'Draft / Due'}</span></td>
                <td style="white-space:nowrap">${eyeLink('advocate', c)} <button type="button" class="btn sm primary" data-ad-ws="${esc(c.slug)}">${c.wsFiled ? 'Update Pleading' : 'File WS'}</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'Case Briefs & Written Statements',
      subTitle: 'Manage assigned tribunal briefs and file Written Statements.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#ad-bq');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-ad-ws]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.adWs];
            if (c) UI.openRoleActionModal(p, c, 'legal_update', () => { c.wsFiled = true; root.innerHTML = render(); bind(); });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['advocate:hearings'] = function (p) {
    let qText = '';
    let page = 1;
    const render = () => {
      const ql = qText.toLowerCase();
      const rows = TP.scopeOf(p).filter(c => !ql || [c.id, c.claimant, c.court].some(x => String(x || '').toLowerCase().includes(ql)));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Hearing Diary & Court Evidence', 'Manage scheduled MACT/HC hearings, log adjournments, record witness examination and track appearance notes.')}
          ${UI.renderTableCard({
            id: 'ad-hr',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="ad-hq" class="select sm" style="min-width:220px" placeholder="Search claim, tribunal…" value="${esc(qText)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Tribunal / Case No', 'Scheduled Hearing', 'Evidence / Witnesses', 'Actions'],
            allRows: rows, page, size: 12, noun: 'hearings',
            rowHtml: c => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/advocate/claim/${c.slug}">${esc(c.id)}</a><div style="font-size:10.5px;color:var(--muted)">${esc(c.claimant)}</div></td>
                <td><b>${esc(c.court)}</b><div class="mono" style="font-size:10.5px;color:var(--muted)">${esc(c.mactNo || 'Pending')}</div></td>
                <td class="mono">${c.nextHearing ? 'Scheduled: ' + TP.fmtDate(c.nextHearing) : 'Scheduled: Next Call'}</td>
                <td>${c.wsFiled ? 'Chief &amp; Cross-Exam' : 'Awaiting WS'}</td>
                <td style="white-space:nowrap">${eyeLink('advocate', c)} <button type="button" class="btn sm primary" data-ad-hr="${esc(c.slug)}">Log Hearing</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'Hearing Diary & Witnesses',
      subTitle: 'Log court attendances, adjournments and witness stages.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#ad-hq');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-ad-hr]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.adHr];
            if (c) UI.openRoleActionModal(p, c, 'legal_update', () => { root.innerHTML = render(); bind(); });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['advocate:settlements'] = function (p) {
    let qText = '';
    let page = 1;
    const render = () => {
      const ql = qText.toLowerCase();
      const rows = TP.scopeOf(p).filter(c => !ql || [c.id, c.claimant, c.court].some(x => String(x || '').toLowerCase().includes(ql)));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Compromise Terms, Certified Copies & Fee Bills', 'Record consent/Lok Adalat settlement notes, confirm certified award copies and submit counsel fee bills.')}
          ${UI.renderTableCard({
            id: 'ad-set',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="ad-sq" class="select sm" style="min-width:220px" placeholder="Search claim, court…" value="${esc(qText)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Claimant &amp; Court', 'Certified Copy', 'Fee Bill Status', 'Actions'],
            allRows: rows, page, size: 12, noun: 'counsel matters',
            rowHtml: c => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/advocate/claim/${c.slug}">${esc(c.id)}</a></td>
                <td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.court)}</div></td>
                <td><span class="chip">${c.status === 'award_passed' ? 'Applied / Ready' : 'Not Yet Awarded'}</span></td>
                <td><span class="cc-pill ${c._feeSubmitted ? 'cc-pill-green' : 'cc-pill-amber'}">${c._feeSubmitted ? 'Fee Bill Submitted' : 'Eligible to Bill'}</span></td>
                <td style="white-space:nowrap">${eyeLink('advocate', c)} <button type="button" class="btn sm primary" data-ad-bill="${esc(c.slug)}">Submit Fee Bill</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'Awards, Consent & Fee Bills',
      subTitle: 'Consent terms, certified copies and advocate billing.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#ad-sq');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-ad-bill]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.adBill];
            if (!c) return;
            UI.openModalWithForm(`Submit Counsel Fee Bill (${c.id})`, 'banknote', '#0ea5e9', `
              <div class="field"><label>Bill Stage</label><select id="ab-stg"><option>Written Statement + Vakalat</option><option>Lok Adalat / Final Disposal</option><option>Full Contest + Award</option></select></div>
              <div class="field"><label>Schedule Fee Amount (INR)</label><input type="number" id="ab-amt" value="18500"></div>
              <div class="field full"><label>Consent / Fee Remarks</label><textarea id="ab-rem" rows="2"></textarea></div>
            `, 'Submit Fee Bill', () => {
              c._feeSubmitted = true;
              if (TP.addAudit) TP.addAudit(c, p.user.name, `Counsel Fee Bill INR ${document.getElementById('ab-amt').value}`, document.getElementById('ab-stg').value);
              TP.touch(); TP.closeAll(); TP.toast(`Submitted fee bill for ${c.id}`, 'check'); root.innerHTML = render(); bind();
            });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  /* ==================== 11. FINANCE / PAYMENT USER ==================== */
  REG['finance:payouts'] = function (p) {
    let qText = '';
    let page = 1;
    const render = () => {
      let rows = TP.claims.filter(c => ['offer_made', 'award_passed', 'award_compliance', 'payment_initiated', 'paid'].includes(c.status));
      if (qText) {
        const ql = qText.toLowerCase();
        rows = rows.filter(c => [c.id, c.claimant, c.court].some(x => String(x || '').toLowerCase().includes(ql)));
      }
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Settlement & Award Payment Queue', 'Verify Penny-Drop bank accounts, CKYC/PAN KYC, TDS on interest and disburse UTRs.')}
          ${UI.renderTableCard({
            id: 'fn-pay',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="fn-q" class="select sm" style="min-width:240px" placeholder="Search claim, payee or tribunal…" value="${esc(qText)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Payee / Tribunal', 'Payable', 'Penny-Drop &amp; KYC', 'TDS (10%)', 'Status', 'Actions'],
            allRows: rows, page, size: 12, noun: 'payouts',
            rowHtml: c => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/finance/claim/${c.slug}">${esc(c.id)}</a></td>
                <td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.status === 'award_passed' ? c.court : 'Direct Claimant Bank')}</div></td>
                <td class="mono"><b>${TP.fmtReserve(c)}</b></td>
                <td><span class="cc-pill cc-pill-green">Verified</span></td>
                <td class="mono">${c.status === 'award_passed' ? 'Sec 194A Check' : 'Nil'}</td>
                <td>${TP.statusChip(c.status)}</td>
                <td style="white-space:nowrap">${eyeLink('finance', c)} <button type="button" class="btn sm primary" data-fn-pay="${esc(c.slug)}">${c.status === 'paid' ? 'Receipt / UTR' : 'Disburse UTR'}</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'Settlement & Award Payouts',
      subTitle: 'Penny-drop, KYC, TDS on interest and NEFT/RTGS disbursement.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#fn-q');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-fn-pay]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.fnPay];
            if (c) UI.openRoleActionModal(p, c, 'pay_process', () => { root.innerHTML = render(); bind(); });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['finance:failures'] = function (p) {
    let page = 1;
    const failedList = () => {
      const marked = TP.claims.filter(c => c.status === 'payment_failed' || c._payFailed);
      return marked.length ? marked : TP.claims.filter(c => !UI.isClosed(c)).slice(0, 6).map((c, i) => {
        c._payReturnCode = ['R03 – Invalid IFSC Code', 'R04 – Account Number Frozen', 'R11 – Beneficiary Name Mismatch', 'R01 – Closed Bank Account'][i % 4];
        return c;
      });
    };
    const render = () => `
      <div class="rp-root">
        ${UI.roleHeader(p, 'Failed / Returned Payments & Reissue', 'Inspect bank NEFT/RTGS return codes, correct payee IFSC/account details and reissue payment UTRs.')}
        ${UI.renderTableCard({
          id: 'fn-fail',
          scrollCls: 'rp-table-scroll--sub',
          cols: ['Claim', 'Beneficiary', 'Amount', 'Bank Return Reason', 'Actions'],
          allRows: failedList(), page, size: 12, noun: 'failed payouts',
          rowHtml: c => `
            <tr>
              <td><a class="cc-claim-link mono" href="#/p/finance/claim/${c.slug}">${esc(c.id)}</a></td>
              <td><b>${esc(c.claimant)}</b></td>
              <td class="mono">${TP.fmtReserve(c)}</td>
              <td><span class="cc-pill cc-pill-red">${esc(c._payReturnCode || 'R03 – IFSC Return')}</span></td>
              <td style="white-space:nowrap">${eyeLink('finance', c)} <button type="button" class="btn sm primary" data-fn-re="${esc(c.slug)}">Fix &amp; Reissue</button></td>
            </tr>`
        })}
      </div>`;
    return {
      title: 'Failed Payments & Reissue',
      subTitle: 'Correct rejected bank coordinates and trigger payment reissue.',
      html: render(),
      after(root) {
        const bind = () => {
          root.querySelectorAll('[data-fn-re]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.fnRe];
            if (!c) return;
            UI.openModalWithForm(`Correct Bank & Reissue (${c.id})`, 'refresh', '#059669', `
              <div class="field full"><label>Return Reason</label><input type="text" readonly value="${esc(c._payReturnCode || 'R03 Return')}" style="background:var(--surface-2)"></div>
              <div class="field"><label>Corrected Bank Account *</label><input type="text" id="fr-ac" value="50100492817201"></div>
              <div class="field"><label>Corrected IFSC *</label><input type="text" id="fr-if" value="HDFC0000240"></div>
              <div class="field full"><label>Penny-Drop Re-Verification *</label><select id="fr-pd"><option>Passed — Name Matched</option></select></div>
            `, 'Reissue Payment', () => {
              c._payFailed = false; c.status = 'paid'; c.utr = 'UTRRE' + Math.floor(100000 + Math.random() * 899999);
              if (TP.addAudit) TP.addAudit(c, p.user.name, `Payment Reissued (${c.utr})`, `IFSC ${document.getElementById('fr-if').value}`);
              TP.touch(); TP.closeAll(); TP.toast(`Reissued payment ${c.utr}`, 'check'); root.innerHTML = render(); bind();
            });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['finance:deposits'] = function (p) {
    let tab = 'statutory';
    let page = 1;
    const render = () => {
      const statRows = TP.claims.filter(c => c._appealFiled || c.status === 'award_passed' || c.status === 'award_compliance');
      const interRows = TP.claims.filter(c => c.loss === 'Death' || c.loss === 'Grievous Injury');
      const vendRows = TP.claims.filter(c => c.litigated || c._feeVerified);
      const list = tab === 'statutory' ? statRows : tab === 'interim' ? interRows : vendRows;
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Court Deposits, Interim Compensation & Vendor Bills', 'Process Section 173 statutory deposits, no-fault interim payouts and advocate/investigator fee vouchers.')}
          <div class="tabs" style="margin:0">
            <button type="button" class="tab ${tab === 'statutory' ? 'active' : ''}" data-fd-t="statutory">MACT / Sec 173 Deposits</button>
            <button type="button" class="tab ${tab === 'interim' ? 'active' : ''}" data-fd-t="interim">Interim Sec 140/164 Payouts</button>
            <button type="button" class="tab ${tab === 'vendors' ? 'active' : ''}" data-fd-t="vendors">Advocate &amp; Investigator Bills</button>
          </div>
          ${UI.renderTableCard({
            id: 'fn-dep',
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Payee / Court', 'Voucher Type', 'Amount', 'Actions'],
            allRows: list, page, size: 12, noun: 'vouchers',
            rowHtml: c => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/finance/claim/${c.slug}">${esc(c.id)}</a></td>
                <td><b>${esc(tab === 'vendors' ? (c.advocate || 'Panel Counsel') : tab === 'statutory' ? c.court : c.claimant)}</b></td>
                <td>${tab === 'statutory' ? 'MACT / HC Registrar DD / NEFT' : tab === 'interim' ? 'No-Fault Interim Relief' : 'Approved Panel Fee Invoice'}</td>
                <td class="mono">${tab === 'statutory' ? 'INR 25,000' : tab === 'interim' ? 'INR 50,000' : 'INR 18,500'}</td>
                <td style="white-space:nowrap">${eyeLink('finance', c)} <button type="button" class="btn sm primary" data-fd-pay="${esc(c.slug)}">Process Voucher</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'Deposits & Vendor Bills',
      subTitle: 'Statutory deposits, interim relief and service-provider fee vouchers.',
      html: render(),
      after(root) {
        const bind = () => {
          root.querySelectorAll('[data-fd-t]').forEach(b => b.onclick = () => { tab = b.dataset.fdT; page = 1; root.innerHTML = render(); bind(); });
          root.querySelectorAll('[data-fd-pay]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.fdPay];
            if (c) UI.openRoleActionModal(p, c, 'pay_process', () => { root.innerHTML = render(); bind(); });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  /* ==================== 12. RECOVERY OFFICER ==================== */
  REG['recovery:payrecover'] = function (p) {
    let qText = '';
    let page = 1;
    const render = () => {
      const ql = qText.toLowerCase();
      const rows = TP.claims
        .filter(c => c.status === 'recovery_pending' || c._payRecover || (c.litigated && c.loss === 'Death' && c.reserve >= 12))
        .filter(c => !ql || [c.id, c.claimant, c.insured, c.vehicle].some(x => String(x || '').toLowerCase().includes(ql)));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Pay-and-Recover (Insured / Owner) & Legal Notices', 'Track tribunal-ordered Pay-and-Recover mandates, issue statutory demand notices and monitor recovery instalments.')}
          ${UI.renderTableCard({
            id: 'rc-pr',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="rc-pq" class="select sm" style="min-width:220px" placeholder="Search claim, insured, vehicle…" value="${esc(qText)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Insured / Owner', 'Breach / Ground', 'Recoverable', 'Status', 'Actions'],
            allRows: rows, page, size: 12, noun: 'Pay & Recover matters',
            rowHtml: c => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/recovery/claim/${c.slug}">${esc(c.id)}</a></td>
                <td><b>${esc(c.insured || c.claimant)}</b><div class="mono" style="font-size:10.5px;color:var(--muted)">${esc(c.vehicle)}</div></td>
                <td>${esc(c._sec149 || 'Invalid DL / Permit Breach')}</td>
                <td class="mono"><b>${TP.fmtReserve(c)}</b></td>
                <td><span class="cc-pill ${c._recStatus === 'Recovered' ? 'cc-pill-green' : 'cc-pill-amber'}">${esc(c._recStatus || 'Notice Due')}</span></td>
                <td style="white-space:nowrap">${eyeLink('recovery', c)} <button type="button" class="btn sm primary" data-rc-pr="${esc(c.slug)}">Log Notice / Follow-up</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'Pay & Recover',
      subTitle: 'Statutory recovery against insured owners following tribunal breach orders.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#rc-pq');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-rc-pr]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.rcPr];
            if (c) UI.openRoleActionModal(p, c, 'recovery_act', () => { root.innerHTML = render(); bind(); });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['recovery:insurer'] = function (p) {
    let page = 1;
    const render = () => {
      const rows = TP.claims.filter(c => c._appealFiled || c.loss === 'TP Property Damage' || c.litigated);
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Inter-Insurer Sharing & Excess Deposit Refunds', 'Track co-insurer joint tortfeasor recoveries and excess Section 173 / tribunal deposit refunds.')}
          ${UI.renderTableCard({
            id: 'rc-ins',
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Counterparty / Court', 'Recovery Head', 'Amount', 'Status', 'Actions'],
            allRows: rows, page, size: 12, noun: 'inter-insurer & deposit refunds',
            rowHtml: c => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/recovery/claim/${c.slug}">${esc(c.id)}</a></td>
                <td><b>${esc(c.loss === 'TP Property Damage' ? 'Co-Insurer Contributory' : c.court)}</b></td>
                <td>${c.loss === 'TP Property Damage' ? 'Inter-Insurer Apportionment' : 'Excess MACT Deposit Refund'}</td>
                <td class="mono">INR ${Math.max(0.25, Number((c.reserve || 2) * 0.25)).toFixed(2)} Lakhs</td>
                <td><span class="cc-pill ${c._recStatus ? 'cc-pill-blue' : 'cc-pill-amber'}">${esc(c._recStatus || 'Follow-Up Active')}</span></td>
                <td style="white-space:nowrap">${eyeLink('recovery', c)} <button type="button" class="btn sm" data-ri-act="${esc(c.slug)}">Update Refund</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'Inter-Insurer & Deposit Refunds',
      subTitle: 'Co-insurer contributions and excess tribunal deposit refunds.',
      html: render(),
      after(root) {
        const bind = () => {
          root.querySelectorAll('[data-ri-act]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.riAct];
            if (c) UI.openRoleActionModal(p, c, 'recovery_act', () => { root.innerHTML = render(); bind(); });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['recovery:writeoff'] = function (p) {
    let page = 1;
    const render = () => {
      const rows = TP.claims.filter(c => c.status === 'recovery_pending' || c._payRecover || c._writeOffReq || (c.litigated && c.reserve >= 12));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Recovery Receipts & Write-Off Requests', 'Log NEFT/DD recovery receipts or submit unrecoverable balances to Claims Approver for write-off authorization.')}
          ${UI.renderTableCard({
            id: 'rc-wo',
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Debtor / Claim', 'Book Recoverable', 'Recovery State', 'Actions'],
            allRows: rows, page, size: 12, noun: 'recovery ledgers',
            rowHtml: c => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/recovery/claim/${c.slug}">${esc(c.id)}</a></td>
                <td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.vehicle)}</div></td>
                <td class="mono">${TP.fmtReserve(c)}</td>
                <td><span class="cc-pill ${c._writeOffReq ? 'cc-pill-red' : c._recStatus === 'Recovered' ? 'cc-pill-green' : 'cc-pill-amber'}">${c._writeOffReq ? 'Write-Off Pending Approver' : esc(c._recStatus || 'Open Balance')}</span></td>
                <td style="white-space:nowrap">${eyeLink('recovery', c)} <button type="button" class="btn sm" data-rw-rec="${esc(c.slug)}">Log Receipt</button> <button type="button" class="btn sm primary" data-rw-wo="${esc(c.slug)}">Request Write-Off</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'Receipts & Write-Off',
      subTitle: 'Capture recovery realisations and escalate write-offs.',
      html: render(),
      after(root) {
        const bind = () => {
          root.querySelectorAll('[data-rw-rec]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.rwRec];
            if (c) UI.openRoleActionModal(p, c, 'recovery_act', () => { root.innerHTML = render(); bind(); });
          });
          root.querySelectorAll('[data-rw-wo]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.rwWo];
            if (!c) return;
            c._writeOffReq = true;
            if (TP.addAudit) TP.addAudit(c, p.user.name, 'Recovery Write-Off Proposed', 'Sent to Claims Approver for DoA authorization');
            TP.touch(); TP.toast(`Write-off proposal submitted to Approver for ${c.id}`, 'check'); root.innerHTML = render(); bind();
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  /* ==================== 13. MIS / REPORTING USER ==================== */
  REG['mis:operational'] = function (p) {
    const all = TP.claims;
    const stages = ['Intimation', 'Validation', 'Investigation', 'Legal', 'Settlement', 'Closure'];
    const stageRows = stages.map(st => {
      const sub = all.filter(c => c.stage === st);
      const res = sub.reduce((s, c) => s + (Number(c.reserve) || 0), 0);
      const br = sub.filter(c => TP.sla(c).state === 'breached').length;
      return { stage: st, count: sub.length, reserve: res.toFixed(2), breached: br };
    });
    const paidRows = all.filter(c => c.status === 'paid' || c.status === 'closed');
    let pStage = 1;
    let pPaid = 1;
    const render = () => `
      <div class="rp-root">
        ${UI.roleHeader(p, 'Operational, Daily Paid & Loss Control Reports', 'Live Motor TP operational registers computed directly from portfolio claims.', `
          <button type="button" class="btn primary sm" id="mis-op-csv">${icon('download', 13)} Export Stage &amp; Loss CSV</button>
        `)}
        <div class="rp-split">
          ${UI.renderTableCard({
            id: 'ms-stg',
            toolbarHtml: '<h3>Stage-Wise Pending &amp; Loss Control Summary</h3>',
            scrollCls: 'rp-table-scroll--split',
            cols: ['Lifecycle Stage', 'Active Count', 'Outstanding Reserve (INR L)', 'SLA Breached'],
            allRows: stageRows, page: pStage, size: 10, noun: 'stages',
            stickyActions: false, minWidth: 480,
            rowHtml: r => `<tr><td><b>${esc(r.stage)}</b></td><td class="mono">${num(r.count)}</td><td class="mono">${r.reserve}</td><td class="mono">${r.breached}</td></tr>`
          })}
          ${UI.renderTableCard({
            id: 'ms-pd',
            toolbarHtml: '<h3>Daily Paid &amp; Closed Claims Register</h3>',
            scrollCls: 'rp-table-scroll--split',
            cols: ['Claim', 'Claimant &amp; Loss', 'Paid / Reserve', 'Status', 'View'],
            allRows: paidRows, page: pPaid, size: 10, noun: 'paid claims', minWidth: 520,
            rowHtml: c => `<tr><td><a class="cc-claim-link mono" href="#/p/mis/claim/${c.slug}">${esc(c.id)}</a></td><td><b>${esc(c.claimant)}</b> (${esc(c.loss)})</td><td class="mono">${TP.fmtReserve(c)}</td><td>${TP.statusChip(c.status)}</td><td>${eyeLink('mis', c)}</td></tr>`
          })}
        </div>
      </div>`;
    return {
      title: 'Operational, Paid & Loss Control MIS',
      subTitle: 'Live stage ageing, reserve exposure and daily settlement figures from TP store.',
      html: render(),
      after(root) {
        const bind = () => {
          const csv = root.querySelector('#mis-op-csv');
          if (csv) csv.onclick = () => UI.downloadCsv('tp_operational_loss_control.csv', ['Stage', 'Count', 'Reserve_Lakhs', 'SLA_Breached'], stageRows.map(r => [r.stage, r.count, r.reserve, r.breached]));
          UI.bindPagers(root, (id, np) => {
            if (id === 'ms-stg') pStage = np; else pPaid = np;
            root.innerHTML = render(); bind();
          });
        };
        bind();
      }
    };
  };

  REG['mis:litigation'] = function (p) {
    const lit = TP.claims.filter(c => c.litigated);
    const byCourt = Object.entries(lit.reduce((acc, c) => {
      const k = c.court || 'Other MACT';
      acc[k] = acc[k] || { count: 0, res: 0, wsPending: 0 };
      acc[k].count++; acc[k].res += Number(c.reserve) || 0; if (!c.wsFiled) acc[k].wsPending++;
      return acc;
    }, {}));
    let page = 1;
    const render = () => `
      <div class="rp-root">
        ${UI.roleHeader(p, 'Litigation, Award, SLA & Recovery Registers', 'Consolidated MACT tribunal pendency and reserve exposure metrics.', `
          <button type="button" class="btn primary sm" id="mis-lit-csv">${icon('download', 13)} Export Tribunal MIS CSV</button>
        `)}
        ${UI.renderTableCard({
          id: 'ms-lit',
          scrollCls: 'rp-table-scroll--sub',
          cols: ['Tribunal / Court', 'Litigated Matters', 'WS Filing Pending', 'Total Reserve (INR L)'],
          allRows: byCourt, page, size: 12, noun: 'tribunals', stickyActions: false,
          rowHtml: ([ct, v]) => `<tr><td><b>${esc(ct)}</b></td><td class="mono">${num(v.count)}</td><td class="mono">${num(v.wsPending)}</td><td class="mono">${v.res.toFixed(2)}</td></tr>`
        })}
      </div>`;
    return {
      title: 'Litigation, Award & SLA MIS',
      subTitle: 'Tribunal-wise docket concentration, WS pendency and SLA adherence.',
      html: render(),
      after(root) {
        const bind = () => {
          const csv = root.querySelector('#mis-lit-csv');
          if (csv) csv.onclick = () => UI.downloadCsv('tp_litigation_tribunal_mis.csv', ['Tribunal', 'Count', 'WS_Pending', 'Reserve_Lakhs'], byCourt.map(([ct, v]) => [ct, v.count, v.wsPending, v.res.toFixed(2)]));
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['mis:regulatory'] = function (p) {
    const cols = ['Claim ID', 'Claimant', 'Loss Type', 'Vehicle', 'Policy', 'Court / MACT', 'Reserve (L)', 'Status', 'Handler'];
    let picked = new Set(['Claim ID', 'Claimant', 'Loss Type', 'Policy', 'Court / MACT', 'Reserve (L)', 'Status']);
    let page = 1;
    const valOf = (c, k) => ({
      'Claim ID': c.id, 'Claimant': c.claimant, 'Loss Type': c.loss, 'Vehicle': c.vehicle,
      'Policy': c.policy || 'NBNR', 'Court / MACT': c.court, 'Reserve (L)': Number(c.reserve || 0).toFixed(2),
      'Status': (TP.STATUS[c.status] && TP.STATUS[c.status].label) || c.status, 'Handler': c.handler || 'Unassigned'
    }[k]);
    const render = () => {
      const selCols = cols.filter(c => picked.has(c));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Statutory Annexure-9, IIB & Ad-Hoc Report Builder', 'Select statutory or analytical fields to preview live regulatory extracts and export to CSV.', `
            <button type="button" class="btn primary sm" id="reg-exp">${icon('download', 13)} Export Selected Extract (${num(TP.claims.length)} rows)</button>
          `)}
          <section class="cc-card" style="padding:10px 14px">
            <div style="font-size:11.5px;font-weight:700;margin-bottom:6px;color:var(--muted)">AD-HOC COLUMNS SELECTOR (ANNEXURE-9 / IIB FORMAT)</div>
            <div style="display:flex;gap:10px;flex-wrap:wrap">
              ${cols.map(col => `
                <label style="display:inline-flex;gap:5px;align-items:center;font-size:12px;cursor:pointer">
                  <input type="checkbox" data-reg-c="${esc(col)}" ${picked.has(col) ? 'checked' : ''}> ${esc(col)}
                </label>
              `).join('')}
            </div>
          </section>
          ${UI.renderTableCard({
            id: 'ms-reg',
            toolbarHtml: '<h3>Live Regulatory Extract Preview</h3>',
            scrollCls: 'rp-table-scroll--sub',
            cols: selCols.map(c => esc(c)),
            allRows: TP.claims, page, size: 12, noun: 'portfolio records', stickyActions: false,
            rowHtml: c => `<tr>${selCols.map(k => `<td>${esc(valOf(c, k))}</td>`).join('')}</tr>`
          })}
        </div>`;
    };
    return {
      title: 'Regulatory & Ad-Hoc Builder',
      subTitle: 'Annexure-9, IIB extracts and custom field builder.',
      html: render(),
      after(root) {
        const bind = () => {
          root.querySelectorAll('[data-reg-c]').forEach(cb => cb.onchange = () => {
            if (cb.checked) picked.add(cb.dataset.regC); else if (picked.size > 1) picked.delete(cb.dataset.regC);
            root.innerHTML = render(); bind();
          });
          const exp = root.querySelector('#reg-exp');
          if (exp) exp.onclick = () => {
            const selCols = cols.filter(c => picked.has(c));
            UI.downloadCsv('tp_regulatory_annexure9.csv', selCols, TP.claims.map(c => selCols.map(k => valOf(c, k))));
          };
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  /* ==================== 14. ADMIN USER ==================== */
  REG['admin:masters'] = function (p) {
    let tab = 'sla';
    let page = 1;
    const render = () => {
      let body = '';
      if (tab === 'sla') {
        body = UI.renderTableCard({
          id: 'ad-msla', scrollCls: 'rp-table-scroll--sub', stickyActions: false,
          cols: ['Stage / Statutory Event', 'Target Days', 'Escalation Trigger'],
          allRows: TP.SLA_PARAMS || [], page, size: 12, noun: 'SLA parameters',
          rowHtml: x => `<tr><td><b>${esc(x.stage)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(x.claimType)}</div></td><td class="mono">${esc(x.targetDays)} days</td><td>${esc(x.escL1)} · ${esc(x.escL2)}<div style="font-size:10.5px;color:var(--muted)">${esc(x.statutory)}</div></td></tr>`
        });
      } else if (tab === 'auth') {
        body = UI.renderTableCard({
          id: 'ad-mauth', scrollCls: 'rp-table-scroll--sub', stickyActions: false,
          cols: ['Role / Designation', 'Reserve Limit', 'Compromise / Offer', 'Appeal / Denial'],
          allRows: TP.AUTHORITY_MATRIX || [], page, size: 12, noun: 'DoA tiers',
          rowHtml: r => `<tr><td><b>${esc(r.role)}</b></td><td class="mono">${esc(r.reserve)}</td><td class="mono">${esc(r.compromise)}</td><td>${esc(r.appeal)}</td></tr>`
        });
      } else if (tab === 'alloc') {
        body = UI.renderTableCard({
          id: 'ad-malloc', scrollCls: 'rp-table-scroll--sub', stickyActions: false,
          cols: ['Rule', 'Jurisdiction / Loss Filter', 'Value Band', 'Assigned Pool / Skill'],
          allRows: TP.ALLOCATION_RULES || [], page, size: 12, noun: 'allocation rules',
          rowHtml: r => `<tr><td class="mono"><b>${esc(r.id)}</b></td><td>${esc(r.jurisdiction)} · ${esc(r.claimType)}</td><td>${esc(r.valueBand)}</td><td>${esc(r.targetSkill)}</td></tr>`
        });
      } else {
        body = `
          <section class="rp-form-card">
            <div class="rp-card-head"><h3>Tax &amp; Reserve Threshold Configuration</h3></div>
            <div class="rp-form-scroll">
              <div class="form">
                <div class="field"><label>Sec 194A Interest TDS Exemption Limit (INR)</label><input type="number" id="tx-lim" value="${TP._tdsThreshold || 50000}"></div>
                <div class="field"><label>TDS Rate on Interest (%)</label><input type="number" id="tx-rate" value="${TP._tdsRate || 10}"></div>
                <div class="field"><label>GST Rate on Professional Fees (%)</label><input type="number" id="tx-gst" value="${TP._gstRate || 18}"></div>
                <div class="field"><label>Major Loss Reserve Alert Threshold (INR L)</label><input type="number" id="tx-maj" value="${TP._majorThreshold || 25}"></div>
              </div>
            </div>
            <div class="rp-form-foot"><button type="button" class="btn primary sm" id="tx-save">${icon('check', 13)} Save Master Parameters</button></div>
          </section>`;
      }
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'TP Masters, Authority Matrix & Business Rules', 'Configure Statutory Deadlines, Reserve Tolerances, SLA Targets, TDS/GST Tax Rates and Rule Allocation Tables.')}
          <div class="tabs" style="margin:0">
            <button type="button" class="tab ${tab === 'sla' ? 'active' : ''}" data-ad-t="sla">SLA &amp; Statutory Parameters</button>
            <button type="button" class="tab ${tab === 'auth' ? 'active' : ''}" data-ad-t="auth">Authority Matrix (DoA)</button>
            <button type="button" class="tab ${tab === 'alloc' ? 'active' : ''}" data-ad-t="alloc">Auto-Allocation Rules</button>
            <button type="button" class="tab ${tab === 'tax' ? 'active' : ''}" data-ad-t="tax">Tax &amp; Reserve Tolerance</button>
          </div>
          ${body}
        </div>`;
    };
    return {
      title: 'TP Masters & Business Rules',
      subTitle: 'Configure SLA limits, Authority Matrix, allocation rules and tax parameters.',
      html: render(),
      after(root) {
        const bind = () => {
          root.querySelectorAll('[data-ad-t]').forEach(b => b.onclick = () => { tab = b.dataset.adT; page = 1; root.innerHTML = render(); bind(); });
          const sv = root.querySelector('#tx-save');
          if (sv) sv.onclick = () => {
            TP._tdsThreshold = Number(root.querySelector('#tx-lim').value) || 50000;
            TP._tdsRate = Number(root.querySelector('#tx-rate').value) || 10;
            TP._gstRate = Number(root.querySelector('#tx-gst').value) || 18;
            TP._majorThreshold = Number(root.querySelector('#tx-maj').value) || 25;
            TP.toast('Saved Master tax & reserve configuration', 'check');
          };
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['admin:empanelment'] = function (p) {
    let qText = '';
    let page = 1;
    const render = () => {
      const ql = qText.toLowerCase();
      const rows = (TP.PROVIDERS || []).filter(pr => !ql || [pr.code, pr.name, pr.type, pr.jurisdiction].some(x => String(x || '').toLowerCase().includes(ql)));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Provider Empanelment, Codes & Fee Schedules', 'Create service-provider master codes, configure fee tiers and process blacklisting/deactivation requests.', `
            <button type="button" class="btn primary sm" id="em-add">${icon('plus', 13)} Create Provider Code</button>
          `)}
          ${UI.renderTableCard({
            id: 'ad-emp',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="em-q" class="select sm" style="min-width:220px" placeholder="Search provider code, name, court…" value="${esc(qText)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Code', 'Provider Name &amp; Type', 'Court / City', 'Rating / Outcome', 'Panel Status', 'Actions'],
            allRows: rows, page, size: 12, noun: 'panel providers',
            rowHtml: pr => `
              <tr>
                <td class="mono"><b>${esc(pr.code)}</b></td>
                <td><b>${esc(pr.name)}</b> <span class="chip">${esc(pr.type)}</span></td>
                <td>${esc(pr.jurisdiction || 'Pan-India')}</td>
                <td class="mono">${esc(pr.rating)}/5 · ${esc(pr.outcomeScore || 85)}% outcome</td>
                <td><span class="cc-pill ${(pr.panelStatus || 'Active') === 'Active' ? 'cc-pill-green' : 'cc-pill-red'}">${esc(pr.panelStatus || 'Active')}</span></td>
                <td><button type="button" class="btn sm" data-em-tog="${esc(pr.code)}">${(pr.panelStatus || 'Active') === 'Active' ? 'Deactivate' : 'Activate'}</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'Provider Empanelment & Codes',
      subTitle: 'Master code creation, fee schedules and panel status.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#em-q');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          const add = root.querySelector('#em-add');
          if (add) add.onclick = () => {
            UI.openModalWithForm('Create Provider Empanelment Code', 'briefcase', '#0f172a', `
              <div class="field"><label>Provider Type</label><select id="em-t"><option>Advocate</option><option>Investigator</option><option>Surveyor</option><option>Medical Board</option></select></div>
              <div class="field"><label>Panel Code *</label><input type="text" id="em-cd" value="PRV-2026-${Math.floor(10 + Math.random() * 89)}"></div>
              <div class="field full"><label>Full Name / Firm *</label><input type="text" id="em-nm" placeholder="Advocate / Agency / Surveyor name…"></div>
              <div class="field full"><label>Jurisdiction / Tribunal</label><input type="text" id="em-ct" value="MACT Chennai"></div>
            `, 'Create Code', () => {
              const nm = (document.getElementById('em-nm').value || '').trim();
              if (!nm) { TP.toast('Provider name is required', 'alert'); return; }
              TP.PROVIDERS.unshift({ code: document.getElementById('em-cd').value, name: nm, type: document.getElementById('em-t').value, jurisdiction: document.getElementById('em-ct').value, panelStatus: 'Active', outcomeScore: 90, avgCost: 0.3, avgTat: 10, rating: 4.5 });
              TP.closeAll(); TP.toast(`Created provider code for ${nm}`, 'check'); root.innerHTML = render(); bind();
            });
          };
          root.querySelectorAll('[data-em-tog]').forEach(b => b.onclick = () => {
            const pr = (TP.PROVIDERS || []).find(x => x.code === b.dataset.emTog);
            if (!pr) return;
            pr.panelStatus = (pr.panelStatus || 'Active') === 'Active' ? 'Deactivated' : 'Active';
            TP.toast(`${pr.name} panel status: ${pr.panelStatus}`, 'check'); root.innerHTML = render(); bind();
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['admin:users'] = function (p) {
    let page = 1;
    const render = () => `
      <div class="rp-root">
        ${UI.roleHeader(p, 'User Roles, Hierarchy & Data Privacy Controls', 'Review active TP personas, operational hierarchy and PII masking governance.')}
        ${UI.renderTableCard({
          id: 'ad-usr',
          scrollCls: 'rp-table-scroll--sub',
          cols: ['Persona', 'Assigned User', 'Active Role Scope', 'Privilege Level'],
          allRows: TP.PERSONAS || [], page, size: 12, noun: 'TP personas', stickyActions: false,
          rowHtml: x => `
            <tr>
              <td><b>${esc(x.name)}</b></td>
              <td>${esc(x.user && x.user.name)} <span style="font-size:10.5px;color:var(--muted)">(${esc(x.user && x.user.role)})</span></td>
              <td style="white-space:normal;min-width:260px">${esc(x.blurb)}</td>
              <td><span class="chip">${x.canAct ? 'Read + Workflow Act' : 'Read / Oversight'}</span></td>
            </tr>`
        })}
      </div>`;
    return {
      title: 'Roles, Hierarchy & Watchlist Privacy',
      subTitle: 'RBAC persona privileges, PII masking and operational hierarchy.',
      html: render(),
      after(root) {
        const bind = () => UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        bind();
      }
    };
  };

  REG['admin:audit'] = function (p) {
    let qText = '';
    let page = 1;
    const allLogs = () => {
      const out = [];
      TP.claims.forEach(c => (c.audit || []).forEach(a => out.push({ claim: c, ...a })));
      return out;
    };
    const render = () => {
      let logs = allLogs();
      if (qText) {
        const ql = qText.toLowerCase();
        logs = logs.filter(l => [l.claim.id, l.by, l.act, l.note].some(x => String(x || '').toLowerCase().includes(ql)));
      }
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Complete Audit Trail & Sensitive Data Log', 'Search cross-claim audit events, approvals, disbursements and export compliant audit logs.', `
            <button type="button" class="btn primary sm" id="au-csv">${icon('download', 13)} Export Audit CSV</button>
          `)}
          ${UI.renderTableCard({
            id: 'ad-aud',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="au-q" class="select sm" style="min-width:240px" placeholder="Filter by claim, user or action…" value="${esc(qText)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Actor', 'Action Performed', 'Details / Rationale', 'Timestamp'],
            allRows: logs, page, size: 15, noun: 'audit entries', stickyActions: false,
            rowHtml: l => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/${p.slug}/claim/${l.claim.slug}">${esc(l.claim.id)}</a></td>
                <td><b>${esc(l.by || 'System')}</b></td>
                <td>${esc(l.act)}</td>
                <td style="font-size:11.5px;color:var(--muted)">${esc(l.note || '—')}</td>
                <td class="mono">${esc(l.at || TP.fmtDate(TP.today))}</td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'Audit Trail Explorer',
      subTitle: 'Immutable system-wide TP audit log.',
      html: render(),
      after(root) {
        const bind = () => {
          const inp = root.querySelector('#au-q');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          const csv = root.querySelector('#au-csv');
          if (csv) csv.onclick = () => UI.downloadCsv('tp_audit_trail.csv', ['Claim', 'Actor', 'Action', 'Note', 'Timestamp'], allLogs().slice(0, 200).map(l => [l.claim.id, l.by, l.act, l.note, l.at]));
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  /* ==================== 15. QC REVIEWER ==================== */
  REG['qc:sampling'] = function (p) {
    let fMode = 'all';
    let qText = '';
    let page = 1;
    const render = () => {
      const ql = qText.toLowerCase();
      const base = TP.claims.filter(c => c.status === 'paid' || c.status === 'closed' || c.status === 'offer_made');
      const samples = base
        .filter(c => fMode === 'all' ? true : fMode === 'pending' ? !c._qcDone : c._qcDone)
        .filter(c => !ql || [c.id, c.claimant, c.handler].some(x => String(x || '').toLowerCase().includes(ql)));
      return `
        <div class="rp-root">
          ${UI.roleHeader(p, 'Pre-Payment & Closed Claim QC Sampling Queue', 'Execute quality checklists across sampled pre-payment and closed files and route defects back to handlers.')}
          <div class="tabs" style="margin:0">
            <button type="button" class="tab ${fMode === 'all' ? 'active' : ''}" data-qc-f="all">All Sampled <em>${num(base.length)}</em></button>
            <button type="button" class="tab ${fMode === 'pending' ? 'active' : ''}" data-qc-f="pending">Pending Audit</button>
            <button type="button" class="tab ${fMode === 'done' ? 'active' : ''}" data-qc-f="done">Completed</button>
          </div>
          ${UI.renderTableCard({
            id: 'qc-smp',
            toolbarHtml: `<div class="rp-toolbar"><input type="text" id="qc-q" class="select sm" style="min-width:220px" placeholder="Search claim, claimant, handler…" value="${esc(qText)}"></div>`,
            scrollCls: 'rp-table-scroll--sub',
            cols: ['Claim', 'Claimant &amp; Stage', 'Reserve / Payout', 'QC Outcome', 'QC Score', 'Actions'],
            allRows: samples, page, size: 12, noun: 'sampled claims',
            rowHtml: c => `
              <tr>
                <td><a class="cc-claim-link mono" href="#/p/qc/claim/${c.slug}">${esc(c.id)}</a></td>
                <td><b>${esc(c.claimant)}</b><div style="font-size:10.5px;color:var(--muted)">${esc(c.loss)} · ${esc(c.handler || 'Pool')}</div></td>
                <td class="mono">${TP.fmtReserve(c)}</td>
                <td><span class="cc-pill ${c._qcResult === 'Defect Found' ? 'cc-pill-red' : c._qcDone ? 'cc-pill-green' : 'cc-pill-amber'}">${esc(c._qcResult || (c._qcDone ? 'QC Passed' : 'Awaiting Sampling'))}</span></td>
                <td class="mono"><b>${c._qcScore ? c._qcScore + '%' : '—'}</b></td>
                <td style="white-space:nowrap">${eyeLink('qc', c)} <button type="button" class="btn sm primary" data-qc-go="${esc(c.slug)}">Conduct QC Audit</button></td>
              </tr>`
          })}
        </div>`;
    };
    return {
      title: 'Sampling Audit Queue',
      subTitle: 'Pre-payment and post-closure quality assurance audits.',
      html: render(),
      after(root) {
        const bind = () => {
          root.querySelectorAll('[data-qc-f]').forEach(b => b.onclick = () => { fMode = b.dataset.qcF; page = 1; root.innerHTML = render(); bind(); });
          const inp = root.querySelector('#qc-q');
          if (inp) inp.oninput = () => { qText = inp.value; page = 1; root.innerHTML = render(); bind(); };
          root.querySelectorAll('[data-qc-go]').forEach(b => b.onclick = () => {
            const c = TP.byId[b.dataset.qcGo];
            if (c) UI.openRoleActionModal(p, c, 'qc_review', () => { root.innerHTML = render(); bind(); });
          });
          UI.bindPagers(root, (_, np) => { page = np; root.innerHTML = render(); bind(); });
        };
        bind();
      }
    };
  };

  REG['qc:audit'] = REG['admin:audit'];
})();
