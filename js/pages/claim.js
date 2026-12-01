/* ============================================================
   Claim Detail – Consolidated Claim 360° Workspace (#245)
   Claims Handler Persona Only
   10 Standard Tabs:
   1. Claim Overview (overview)
   2. Policy Details (policy)
   3. Accident & Parties (parties)
   4. Investigation & Fraud (investigation)
   5. Liability & Quantum (liability)
   6. Legal & Tribunal (legal)
   7. Financial Details (financial)
   8. Documents (documents)
   9. Communication (communication)
   10. Claim History & Notes (history)
   ============================================================ */
(function () {
  'use strict';
  const TP = (window.TP = window.TP || {});
  const { icon, esc, num } = TP;
  TP.pages = TP.pages || {};

  // 10-Stage Sequential Timeline (#245)
  const STAGES_10 = [
    { key: 'intimation', label: 'Intimation' },
    { key: 'registration', label: 'Registration' },
    { key: 'investigation', label: 'Investigation' },
    { key: 'assessment', label: 'Assessment' },
    { key: 'litigation', label: 'Pre-litigation / Litigation' },
    { key: 'award', label: 'Award' },
    { key: 'appeal', label: 'Appeal' },
    { key: 'settlement', label: 'Settlement' },
    { key: 'recovery', label: 'Recovery' },
    { key: 'closure', label: 'Closure' }
  ];

  let tab = 'overview';

  TP.pages.claim = (p, slug, q) => {
    const c = TP.byId[slug];
    if (c) TP.initClaimProcessing(c);

    // Tab aliasing for backward compatibility
    const normalizeTab = (t) => {
      if (!t) return 'overview';
      if (t === 'validation') return 'policy';
      if (t === 'statutory') return 'accident';
      if (t === 'reserve' || t === 'tppd') return 'financial';
      if (t === 'comms') return 'communication';
      if (t === 'timeline') return 'history';
      if (t === 'closure' || t === 'reopen') return 'closure';
      return t;
    };

    if (slug !== TP.pages.claim.last) {
      tab = normalizeTab(q && q.tab);
      TP.pages.claim.last = slug;
    } else if (q && q.tab) {
      tab = normalizeTab(q.tab);
    }

    if (!c) {
      return {
        html: `<div class="empty card"><h3>Claim not found</h3><a class="btn" href="#/p/${p.slug}/queue" style="margin-top:12px">Back to work queue</a></div>`,
        after() { }
      };
    }

    const s = TP.STATUS[c.status];
    const can = TP.canAct(p, c);
    const sla = TP.sla(c, p.slug);

    // Map claim status to active index in 10-stage timeline
    const getTimelineIndex = (status) => {
      if (['new_intimation', 'nbnr'].includes(status)) return 0;
      if (['validated', 'assigned'].includes(status)) return 1;
      if (['under_investigation'].includes(status)) return 2;
      if (['liability_assessment', 'quantum_assessment', 'pending_approval'].includes(status)) return 3;
      if (['offer_made', 'petition_received', 'ws_due', 'under_trial', 'lok_adalat'].includes(status)) return 4;
      if (['award_passed', 'award_compliance'].includes(status)) return 5;
      if (['appeal'].includes(status)) return 6;
      if (['payment_initiated', 'payment_failed', 'paid'].includes(status)) return 7;
      if (['recovery_pending'].includes(status)) return 8;
      if (['closed', 'repudiated'].includes(status)) return 9;
      return 2;
    };
    const activeStageIdx = getTimelineIndex(c.status);

    const kv = (rows) => `<dl class="kv">${rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}</dl>`;

    // Settlement / Closure stage detection
    const isSettlementOrClosure = c.stage === 'Settlement' || c.stage === 'Closure' || c.stage === 'Archive' || ['pending_approval', 'offer_made', 'payment_initiated', 'payment_failed', 'paid', 'repudiated', 'recovery_pending', 'reopened', 'closed'].includes(c.status);

    // Standard Horizontal Tabs
    const tabs = [
      ['overview', 'Claim Overview'],
      ['policy', 'Policy Details'],
      ['parties', 'Accident & Parties'],
      ['accident', 'Accident & Police'],
      ['investigation', 'Investigation'],
      ['liability', 'Liability & Quantum'],
      ['legal', 'Legal & Tribunal'],
      ['financial', 'Reserve & Financial'],
      ['documents', 'Documents'],
      ['communication', 'Communication'],
      ['history', 'Claim History']
    ];
    if (isSettlementOrClosure) {
      tabs.push(['closure', 'Closure & Reopen']);
    }

    // Data helpers from store
    const ov = TP.overviewExtrasOf(c);
    const pt = TP.partiesExtrasOf(c);
    const lia = TP.liabilityOf(c);

    /* ============================================================
       TAB PANES
       ============================================================ */
    const panes = {
      /* 1. CLAIM OVERVIEW */
      overview: () => {
        const chk = TP.closureChecklistStatus(c);
        const readyCount = chk.items.filter(it => !it.open).length;
        const nextAction = TP.nextActionOf(c);

        return `
        <!-- Summary Cards Grid -->
        <div class="grid g2" style="margin-bottom:18px">
          <section class="card">
            <div class="card-h"><h3>Claim Details & Classification</h3></div>
            ${kv([
          ['Claim Number', `<b style="color:var(--primary)">${c.id}</b>`],
          ['Status', TP.statusChip(c.status)],
          ['Claim Type', esc(c.type)],
          ['TP Loss Type', `<span class="chip" style="--c:#2563eb">${esc(c.loss)}</span>`],
          ['Priority', TP.prioChip(c.priority)],
          ['Registration Date', TP.fmtDate(c.regDate) + ` (${c.ageDays}d active)`],
          ['Assigned Handler', `<b>${esc(c.handler)}</b>`],
          ['Current Route', `<b>${esc(c.settlementRoute || 'Pre-litigation Offer')}</b>`]
        ])}
          </section>

          <section class="card">
            <div class="card-h"><h3>Accident & Vehicle Particulars</h3></div>
            ${kv([
          ['Accident Date & Time', TP.fmtDate(c.accDate) + ' 14:30 hrs'],
          ['Accident Location', esc(c.city) + ', ' + (c.st || 'Tamil Nadu')],
          ['Police Station', esc(c.ps)],
          ['FIR / GD Number', `<b class="mono">${esc(c.firNo)}</b>`],
          ['Insured Vehicle', `<b class="mono">${esc(c.vehicle)}</b>`],
          ['Insured Name', esc(c.insured)],
          ['Driver Name', esc(c.driver)],
          ['Policy Number', `<b class="mono">${esc(c.policy)}</b>`]
        ])}
          </section>
        </div>

        <!-- Financial Amounts Summary (Reserve / Offered / Awarded / Paid) -->
        <section class="card" style="margin-bottom:18px">
          <div class="card-h">
            <h3>Financial Amounts Summary</h3>
          </div>
          <div class="grid g4" style="gap:12px;padding:14px 16px">
            <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:6px;padding:12px">
              <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.5px">Reserve Amount</div>
              <div style="font-size:18px;font-weight:700;color:var(--primary);margin:4px 0">₹ ${Number(c.reserve).toFixed(2)} L</div>
              <div style="font-size:11.5px;color:var(--muted)">Allocated indemnity liability</div>
            </div>
            <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:6px;padding:12px">
              <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.5px">Offered Amount</div>
              <div style="font-size:18px;font-weight:700;color:var(--text);margin:4px 0">${['intimated', 'nbnr', 'policy_validation'].includes(c.status) ? '—' : `₹ ${Number(c.settlementOffer?.offerAmount || (c.reserve * 0.85)).toFixed(2)} L`}</div>
              <div style="font-size:11.5px;color:var(--muted)">Pre-litigation / DAR offer</div>
            </div>
            <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:6px;padding:12px">
              <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.5px">Awarded Amount</div>
              <div style="font-size:18px;font-weight:700;color:var(--text);margin:4px 0">${['award_passed', 'award_compliance', 'appeal', 'paid', 'closed'].includes(c.status) ? `₹ ${Number(c.awardAmount || (c.reserve * 0.95)).toFixed(2)} L` : '—'}</div>
              <div style="font-size:11.5px;color:var(--muted)">Tribunal / Appellate decree</div>
            </div>
            <div style="background:var(--surface-2);border:1px solid var(--border);border-radius:6px;padding:12px">
              <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.5px">Paid Amount</div>
              <div style="font-size:18px;font-weight:700;color:${['paid', 'closed'].includes(c.status) ? '#10b981' : 'var(--text)'};margin:4px 0">${['paid', 'closed'].includes(c.status) ? `₹ ${Number(c.awardAmount || (c.reserve * 0.90)).toFixed(2)} L` : '₹ 0.00 L'}</div>
              <div style="font-size:11.5px;color:var(--muted)">Disbursed to court / claimant</div>
            </div>
          </div>
        </section>

        <!-- Next Steps -->
        <section class="card" style="margin-bottom:18px">
          <div class="card-h" style="display:flex;justify-content:space-between;align-items:center">
            <h3>Next Steps & Active Directives</h3>
            ${isSettlementOrClosure ? `
              <div style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:20px;background:rgba(16,185,129,0.1);border:1px solid #10b981;color:#10b981;font-size:12px;font-weight:600">
                ${icon('checkCircle', 14)} Closure readiness: ${readyCount} of 5
              </div>
            ` : ''}
          </div>
          <div style="padding:14px 16px">
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:${isSettlementOrClosure ? '12px' : '0'}">
              <div class="ico-tile" style="--c:#2563eb">${icon('arrowRight', 18)}</div>
              <div>
                <div style="font-weight:600;font-size:13.5px;color:var(--text)">${esc(nextAction.text)}</div>
                <div style="font-size:12px;color:var(--muted);margin-top:2px">Target SLA Deadline: <b>${esc(nextAction.due)}</b> (${nextAction.daysLeft} days remaining)</div>
              </div>
            </div>
            ${isSettlementOrClosure ? `
              <div style="font-size:12px;color:var(--text);padding:10px 14px;background:var(--surface-2);border-radius:6px;border:1px solid var(--border);display:flex;justify-content:space-between;align-items:center">
                <span><b>Closure readiness: ${readyCount} of 5</b> statutory checklist prerequisites completed.</span>
                <button type="button" class="btn sm" data-jump-tab="closure" style="display:inline-flex;align-items:center;gap:6px">${icon('shieldCheck', 13)} View Closure & Reopen Tab</button>
              </div>
            ` : ''}
          </div>
        </section>

        <!-- 360° Quick Navigation Jump Cards -->
        <div style="margin-bottom:18px">
          <h4 style="font-size:12px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.5px;margin:0 0 10px">Claim 360° Module Navigation</h4>
          <div class="grid g4">
            <div class="card" style="padding:12px;cursor:pointer;border-left:4px solid #2563eb" data-jump-tab="legal">
              <div style="font-size:11px;color:var(--muted);font-weight:700">LEGAL & TRIBUNAL</div>
              <div style="font-size:13.5px;font-weight:700;color:var(--text);margin:3px 0">${esc(c.court || 'MACT Court')}</div>
              <div style="font-size:11.5px;color:var(--muted)">Pre-litigation · FastDAR · Interim Comp</div>
            </div>
            <div class="card" style="padding:12px;cursor:pointer;border-left:4px solid #10b981" data-jump-tab="financial">
              <div style="font-size:11px;color:var(--muted);font-weight:700">FINANCIALS & RESERVES</div>
              <div style="font-size:13.5px;font-weight:700;color:var(--text);margin:3px 0">₹ ${Number(c.reserve).toFixed(2)} Lakhs</div>
              <div style="font-size:11.5px;color:var(--muted)">Reserves · TPPD Settlement · Payees</div>
            </div>
            <div class="card" style="padding:12px;cursor:pointer;border-left:4px solid #8b5cf6" data-jump-tab="investigation">
              <div style="font-size:11px;color:var(--muted);font-weight:700">EVIDENCE & FRAUD</div>
              <div style="font-size:13.5px;font-weight:700;color:var(--text);margin:3px 0">${(c.evidenceList || []).length} Verified Files</div>
              <div style="font-size:11.5px;color:var(--muted)">CCTV · Spot Photos · Fraud Referral</div>
            </div>
            <div class="card" style="padding:12px;cursor:pointer;border-left:4px solid #f59e0b" data-jump-tab="documents">
              <div style="font-size:11px;color:var(--muted);font-weight:700">DOCUMENT CENTRE</div>
              <div style="font-size:13.5px;font-weight:700;color:var(--text);margin:3px 0">${(c.allDocuments || []).length} Registered Docs</div>
              <div style="font-size:11.5px;color:var(--muted)">Interactive Viewer · Annotation</div>
            </div>
          </div>
        </div>
        `;
      },

      /* 2. POLICY DETAILS (#245) */
      policy: () => `
        <div class="grid g2" style="margin-bottom:18px">
          <section class="card">
            <div class="card-h"><h3>Policy Particulars</h3></div>
            ${kv([
        ['Policy Number', `<b class="mono">${esc(c.policy)}</b>`],
        ['Cover Type', TP.fstate(ov.policy.coverType)],
        ['Policy Inception & Expiry', TP.fstate(ov.policy.period)],
        ['Premium Payment (Section 64VB)', TP.fstate(ov.policy.premiumStatus)],
        ['Underwriting Regional Office', 'Chennai Central Regional Hub (Code 4102)'],
        ['Endorsements Attached', TP.fstate(ov.policy.endorsements)]
      ])}
          </section>

          <section class="card">
            <div class="card-h"><h3>Statutory Coverage Limits & PA</h3></div>
            ${kv([
        ['TPPD Statutory Cap', `<b class="mono">₹ 7,50,000 (s.147(2) MV Act)</b>`],
        ['Third Party Bodily Injury / Death', '<b style="color:#10b981">Unlimited Statutory Indemnity</b>'],
        ['Driver / Cleaner Liability', TP.fstate(ov.policy.legalLiability)],
        ['Compulsory PA Owner-Driver', TP.fstate(ov.policy.paCovers)],
        ['Policy Status at Accident Date', '<b style="color:#10b981">In Force & Valid</b>']
      ])}
          </section>
        </div>

        <section class="card">
          <div class="card-h">
            <div class="grow">
              <h3>External Validation Integrations (PAS · Vahan · Sarathi)</h3>
              <p>Automated verification against Core PAS, Ministry of Road Transport Vahan and Sarathi DL databases</p>
            </div>
            <button class="btn sm" id="btn-rerun-validation">${icon('refresh', 14)} Re-query Databases</button>
          </div>
          ${TP.validationOf(c).map(v => `
            <div class="check" style="margin-bottom:8px">
              <div class="ci" style="--c:${v.res === 'pass' ? '#10b981' : v.res === 'warn' ? '#f59e0b' : '#ef4444'}">
                ${icon(v.res === 'pass' ? 'check' : 'alert', 15)}
              </div>
              <div style="flex:1">
                <b>${esc(v.name)}</b>
                <div style="color:var(--muted);font-size:12.5px">${esc(v.desc)}</div>
              </div>
              ${TP.chip(v.res === 'pass' ? 'Passed' : v.res === 'warn' ? 'Review' : 'Failed', v.res === 'pass' ? '#10b981' : v.res === 'warn' ? '#f59e0b' : '#ef4444')}
            </div>
          `).join('')}
        </section>
      `,

      /* 3. ACCIDENT & PARTIES */
      parties: () => {
        const notCap = '<span class="chip gray" style="--c:#94a3b8">Not captured</span>';
        const heirs = c.legalHeirs || [];
        const otherVeh = pt.otherVehicles || [];
        const wit = pt.witnesses || [];

        return `
          <!-- Row 1: Victim + Driver Particulars -->
          <div class="grid g2" style="margin-bottom:18px">
            <!-- 1. Third-Party Victim / Claimant -->
            <section class="card">
              <div class="card-h">
                <div class="grow">
                  <h3>Third-Party Victim / Claimant</h3>
                  <p>Injured party / deceased victim details</p>
                </div>
                <button class="btn sm" id="btn-edit-victim">${icon('edit', 12)} Edit Victim</button>
              </div>
              ${kv([
          ['Full Name', `<b>${esc(c.claimant)}</b>`],
          ['Age & Gender', `${c.age} Years · ${c.gender}`],
          ['Loss Classification', `<span class="chip" style="--c:#2563eb">${esc(c.loss)}</span>`],
          ['Occupation', c.occupation ? esc(c.occupation) : notCap],
          ['Monthly Income', c.monthlyIncome ? ('₹ ' + Number(c.monthlyIncome).toLocaleString('en-IN')) : notCap],
          ['Legal Representative / Counsel', c.advocate ? esc(c.advocate) : notCap]
        ])}
            </section>

            <!-- 2. Insured & Driver Particulars -->
            <section class="card">
              <div class="card-h">
                <div class="grow">
                  <h3>Insured & Driver Particulars</h3>
                  <p>Policyholder and vehicle driver at accident time</p>
                </div>
                <button class="btn sm" id="btn-edit-driver">${icon('edit', 12)} Edit Driver</button>
              </div>
              ${kv([
          ['Insured Policyholder', `<b>${esc(c.insured)}</b>`],
          ['Insured Vehicle Registration', `<b class="mono">${esc(c.vehicle)}</b>`],
          ['Driver at Time of Accident', c.driver ? esc(c.driver) : notCap],
          ['Driving Licence Extract (DL No.)', c.driverDl ? `<span class="mono">${esc(c.driverDl)}</span>` : notCap],
          ['Relationship with Insured', c.driverRelationship ? esc(c.driverRelationship) : notCap],
          ['Alcohol / Breathalyzer Result', c.alcoholTest ? esc(c.alcoholTest) : '<span style="color:#10b981">Negative (0.00% BAC)</span>']
        ])}
            </section>
          </div>

          <!-- Row 2: Legal Heirs -->
          <section class="card" style="margin-bottom:18px">
            <div class="card-h">
              <div class="grow">
                <h3>Verified Legal Heirs & Dependants (Section 166)</h3>
                <p>Dependency particulars for fatal and catastrophic injury claims</p>
              </div>
              <button class="btn sm primary" id="btn-edit-heirs">${icon('plus', 12)} Add / Edit Legal Heirs</button>
            </div>
            ${heirs.length ? `
              <div class="grid g3">
                ${heirs.map(h => `
                  <div class="li" style="border:1px solid var(--border);border-radius:6px;padding:10px">
                    <div class="ico-tile" style="--c:#8b5cf6">${icon('user', 16)}</div>
                    <div class="grow">
                      <b>${esc(h.name)}</b>
                      <small>${esc(h.relation || 'Dependant')} · Age ${esc(h.age || '—')}</small>
                    </div>
                    ${TP.chip(h.dependency || 'Legal Heir', '#10b981')}
                  </div>
                `).join('')}
              </div>
            ` : `
              <div class="empty" style="padding:16px;text-align:center">
                ${notCap}
                <div style="font-size:12px;color:var(--muted);margin-top:6px">No legal heirs recorded yet. Click "Add / Edit Legal Heirs" to record verified dependants.</div>
              </div>
            `}
          </section>

          <!-- Row 3: Injury & Treatment + Witnesses -->
          <div class="grid g2" style="margin-bottom:18px">
            <!-- 3. Injury & Hospitalization -->
            <section class="card">
              <div class="card-h">
                <div class="grow">
                  <h3>Injury & Hospitalization Particulars</h3>
                  <p>Medical verification, hospital treatment and disability</p>
                </div>
                <button class="btn sm" id="btn-edit-injury">${icon('edit', 12)} Edit Injury</button>
              </div>
              ${kv([
          ['Nature of Injury', pt.injury && pt.injury.nature ? esc(pt.injury.nature) : notCap],
          ['Hospital / Treatment Facility', pt.injury && pt.injury.hospital ? esc(pt.injury.hospital) : notCap],
          ['Treatment Period / Discharge', pt.injury && pt.injury.treatmentPeriod ? esc(pt.injury.treatmentPeriod) : notCap],
          ['MLC / Case Reference Number', pt.injury && pt.injury.mlcRef ? `<b class="mono">${esc(pt.injury.mlcRef)}</b>` : notCap],
          ['Assessed Functional Disability', pt.injury && pt.injury.disabilityClaimed ? esc(pt.injury.disabilityClaimed) : notCap]
        ])}
            </section>

            <!-- 4. Independent Eyewitness Testimonies -->
            <section class="card">
              <div class="card-h">
                <div class="grow">
                  <h3>Independent Eyewitness Testimonies</h3>
                  <p>Spot witnesses recorded in police memo</p>
                </div>
                <button class="btn sm primary" id="btn-edit-witness">${icon('plus', 12)} Add Witness</button>
              </div>
              ${wit.length ? `
                <div style="max-height:220px;overflow-y:auto">
                  ${wit.map(w => `
                    <div class="li" style="border-bottom:1px solid var(--border);padding:8px 0">
                      <div class="ico-tile" style="--c:#3b82f6">${icon('user', 15)}</div>
                      <div class="grow">
                        <b>${esc(w.name)}</b> <span style="font-size:11px;color:var(--muted)">(${esc(w.contact)})</span>
                        <div style="font-size:12px;color:var(--text);margin-top:2px">"${esc(w.statement)}"</div>
                      </div>
                    </div>
                  `).join('')}
                </div>
              ` : `
                <div class="empty" style="padding:16px;text-align:center">
                  ${notCap}
                  <div style="font-size:12px;color:var(--muted);margin-top:6px">No independent eyewitness testimonies recorded. Click "Add Witness" to add.</div>
                </div>
              `}
            </section>
          </div>

          <!-- Row 4: Other Vehicles + TPPD Details -->
          <div class="grid g2">
            <!-- 5. Other Vehicles & Insurers -->
            <section class="card">
              <div class="card-h">
                <div class="grow">
                  <h3>Other Vehicles & Insurers</h3>
                  <p>Co-involved vehicles, composite negligence & insurer details</p>
                </div>
                <button class="btn sm primary" id="btn-edit-other-veh">${icon('plus', 12)} Add Vehicle</button>
              </div>
              ${otherVeh.length ? `
                <div style="max-height:200px;overflow-y:auto;border:1px solid var(--border);border-radius:6px">
                  <table>
                    <thead>
                      <tr>
                        <th>Vehicle Reg</th>
                        <th>Owner</th>
                        <th>Insurer & Policy</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${otherVeh.map(v => `
                        <tr>
                          <td class="mono"><b>${esc(v.reg)}</b></td>
                          <td>${esc(v.owner)}</td>
                          <td><b>${esc(v.insurer)}</b><div class="mono" style="font-size:11px;color:var(--muted)">${esc(v.policy)}</div></td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              ` : `
                <div class="empty" style="padding:16px;text-align:center">
                  ${notCap}
                  <div style="font-size:12px;color:var(--muted);margin-top:6px">No other vehicles recorded. Click "Add Vehicle" to register co-involved vehicles.</div>
                </div>
              `}
            </section>

            <!-- 6. TPPD Details -->
            <section class="card">
              <div class="card-h">
                <div class="grow">
                  <h3>Third-Party Property Damage (TPPD)</h3>
                  <p>Property destruction, owner particulars & claim amount</p>
                </div>
                <button class="btn sm" id="btn-edit-tppd-parties">${icon('edit', 12)} Edit TPPD</button>
              </div>
              ${pt.tppd && pt.tppd.property ? kv([
          ['Damaged Property Description', esc(pt.tppd.property)],
          ['Property Owner Name', esc(pt.tppd.owner || '—')],
          ['Damage Description', esc(pt.tppd.damageDesc || '—')],
          ['Claimed Amount', `<b style="color:var(--primary)">${esc(pt.tppd.claimedAmount || '—')}</b>`]
        ]) : `
                <div class="empty" style="padding:16px;text-align:center">
                  ${notCap}
                  <div style="font-size:12px;color:var(--muted);margin-top:6px">No third-party property damage particulars recorded. Click "Edit TPPD" to update.</div>
                </div>
              `}
            </section>
          </div>
        `;
      },

      /* 3B. ACCIDENT & POLICE */
      accident: () => {
        const fir = c.firDetails || {};
        const iar = c.iarTracking || {};
        const dar = c.darReview || {};
        const cs = c.chargeSheet || {};
        const pan = c.panchnama || {};
        const mvi = c.mviReport || {};
        const doff = c.designatedOfficer || {};
        const edar = c.edarSubmissionHistory || [];

        return `
          <!-- Accident Details Card -->
          <div class="grid g2" style="margin-bottom:18px">
            <section class="card">
              <div class="card-h">
                <div class="grow">
                  <h3>Accident Particulars</h3>
                  <p>Spot coordinates, collision description & jurisdictional police</p>
                </div>
                <a class="btn sm" href="https://maps.google.com/?q=${esc(c.city)}" target="_blank" rel="noopener">
                  ${icon('mapPin', 12)} View Spot Map
                </a>
              </div>
              ${kv([
          ['Accident Date & Time', TP.fmtDate(c.accDate) + ' 14:30 hrs'],
          ['Accident Spot / Place', esc(c.city) + ', ' + (c.st || 'Tamil Nadu')],
          ['Geo-Location Coordinates', '<span class="mono">13.0827° N, 80.2707° E</span> (Verified GPS)'],
          ['Jurisdictional Police Station', esc(c.ps || 'Guindy Traffic PS')],
          ['FIR / GD Number', `<b class="mono">${esc(c.firNo || 'FIR pending')}</b>`],
          ['Penal Sections Invoked', esc(fir.sections || (c.loss === 'Death' ? 's. 279, 304A IPC' : 's. 279, 337 IPC'))],
          ['Vehicles Involved', `<b class="mono">${esc(c.vehicle)}</b> vs Third-party`],
          ['Brief Spot Panchnama Description', esc(pan.remarks || 'Point of impact recorded at junction median; dry tarmac; skid marks noted.')]
        ])}
            </section>

            <!-- Police & Statutory Documents Status Table -->
            <section class="card">
              <div class="card-h">
                <div class="grow">
                  <h3>Police & Statutory Documents</h3>
                  <p>Status of mandatory police reports under Supreme Court guidelines</p>
                </div>
              </div>
              <div style="max-height:280px;overflow-y:auto;border:1px solid var(--border);border-radius:6px">
                <table>
                  <thead>
                    <tr>
                      <th>Document / Item</th>
                      <th>Status</th>
                      <th>Received On</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><b>FIR / GD Copy</b><div style="font-size:11px;color:var(--muted)">${esc(fir.firNo || c.firNo)}</div></td>
                      <td>${TP.chip('Verified', '#10b981')}</td>
                      <td class="mono">${esc(fir.firDate || TP.fmtDate(TP.addDays(c.accDate, 1)))}</td>
                      <td><button class="btn sm" data-action="view-doc-static" data-name="FIR_Certified_Copy.pdf">${icon('eye', 11)} View</button></td>
                    </tr>
                    <tr>
                      <td><b>IAR (Form I - Interim Report)</b><div style="font-size:11px;color:var(--muted)">Mandatory 50-day window</div></td>
                      <td>${TP.chip(iar.status || 'Received', '#10b981')}</td>
                      <td class="mono">${esc(iar.receivedDate || '—')}</td>
                      <td><button class="btn sm" data-action="view-doc-static" data-name="IAR_Form_I.pdf">${icon('eye', 11)} View</button></td>
                    </tr>
                    <tr>
                      <td><b>DAR Form VII & Annexures</b><div style="font-size:11px;color:var(--muted)">Reviewed for liability / quantum / defenses</div></td>
                      <td>${TP.chip(dar.reviewStatus || 'Verified & Completed', '#2563eb')}</td>
                      <td class="mono">${esc(dar.receivedDate || '—')}</td>
                      <td><button class="btn sm" data-action="view-doc-static" data-name="DAR_Form_VII.pdf">${icon('eye', 11)} View</button></td>
                    </tr>
                    <tr>
                      <td><b>Charge Sheet / Final Report</b><div style="font-size:11px;color:var(--muted)">Section 173 CrPC filing</div></td>
                      <td>${TP.chip('Filed', '#10b981')}</td>
                      <td class="mono">${esc(cs.submissionDate || '—')}</td>
                      <td><button class="btn sm" data-action="view-doc-static" data-name="Charge_Sheet.pdf">${icon('eye', 11)} View</button></td>
                    </tr>
                    <tr>
                      <td><b>Spot Panchnama & Site Memo</b><div style="font-size:11px;color:var(--muted)">Scene of crime inspection</div></td>
                      <td>${TP.chip('Verified', '#10b981')}</td>
                      <td class="mono">${esc(pan.date || '—')}</td>
                      <td><button class="btn sm" data-action="view-doc-static" data-name="Spot_Panchnama.pdf">${icon('eye', 11)} View</button></td>
                    </tr>
                    <tr>
                      <td><b>Motor Vehicle Inspection Report</b><div style="font-size:11px;color:var(--muted)">MVI fitness & mechanical check</div></td>
                      <td>${TP.chip('Inspected', '#10b981')}</td>
                      <td class="mono">${esc(mvi.inspectionDate || '—')}</td>
                      <td><button class="btn sm" data-action="view-doc-static" data-name="MVI_Report.pdf">${icon('eye', 11)} View</button></td>
                    </tr>
                    ${c.loss === 'Death' ? `
                      <tr>
                        <td><b>Post-Mortem & Inquest Report</b><div style="font-size:11px;color:var(--muted)">PMR Form 54 & s.174 CrPC</div></td>
                        <td>${TP.chip('Verified', '#10b981')}</td>
                        <td class="mono">${TP.fmtDate(TP.addDays(c.accDate, 2))}</td>
                        <td><button class="btn sm" data-action="view-doc-static" data-name="PMR_Inquest_Report.pdf">${icon('eye', 11)} View</button></td>
                      </tr>
                    ` : `
                      <tr>
                        <td><b>MLC & Wound Certificate</b><div style="font-size:11px;color:var(--muted)">Inpatient casualty case record</div></td>
                        <td>${TP.chip('Verified', '#10b981')}</td>
                        <td class="mono">${TP.fmtDate(TP.addDays(c.accDate, 1))}</td>
                        <td><button class="btn sm" data-action="view-doc-static" data-name="MLC_Wound_Certificate.pdf">${icon('eye', 11)} View</button></td>
                      </tr>
                    `}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <!-- Police Report vs Intimation & Designated Officer -->
          <div class="grid g3" style="margin-bottom:18px">
            <section class="card">
              <div class="card-h">
                <div class="grow">
                  <h3>Designated Nodal Officer</h3>
                  <p>Officer coordinating with police and tribunal</p>
                </div>
                <button class="btn sm" id="btn-change-designated-officer">${icon('refresh', 12)} Change</button>
              </div>
              ${kv([
          ['Officer Name', `<b>${esc(doff.name || 'R. Narayanan')}</b>`],
          ['Employee ID', `<span class="mono">${esc(doff.empId || 'EMP-NOD-402')}</span>`],
          ['Appointment Date', esc(doff.appointmentDate || TP.fmtDate(c.regDate))],
          ['Claim Reference', `<span class="mono">${esc(c.id)}</span>`]
        ])}
            </section>

            <section class="card" style="grid-column:span 2">
              <div class="card-h">
                <div class="grow">
                  <h3>Police Report vs Intimation Reconciliation</h3>
                  <p>Cross-verification of intimation parameters against certified police record</p>
                </div>
              </div>
              <div style="overflow-x:auto;border:1px solid var(--border);border-radius:6px">
                <table>
                  <thead>
                    <tr>
                      <th>Parameter</th>
                      <th>Intimation Record</th>
                      <th>Police FIR / DAR Record</th>
                      <th>Reconciliation Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><b>Date & Time</b></td>
                      <td>${TP.fmtDate(c.accDate)} 14:30 hrs</td>
                      <td>${TP.fmtDate(c.accDate)} 14:30 hrs</td>
                      <td><span class="chip green" style="--c:#10b981">Match</span></td>
                    </tr>
                    <tr>
                      <td><b>Place / Location</b></td>
                      <td>${esc(c.city)}</td>
                      <td>${esc(c.city)} (Near junction signal)</td>
                      <td><span class="chip green" style="--c:#10b981">Match</span></td>
                    </tr>
                    <tr>
                      <td><b>Insured Vehicle No.</b></td>
                      <td class="mono">${esc(c.vehicle)}</td>
                      <td class="mono">${esc(c.vehicle)}</td>
                      <td><span class="chip green" style="--c:#10b981">Match</span></td>
                    </tr>
                    <tr>
                      <td><b>Driver Name</b></td>
                      <td>${esc(c.driver || 'K. Senthil')}</td>
                      <td>${esc(c.driver || 'K. Senthil')}</td>
                      <td><span class="chip green" style="--c:#10b981">Match</span></td>
                    </tr>
                    <tr>
                      <td><b>Loss / Injury Severity</b></td>
                      <td><span class="chip" style="--c:#2563eb">${esc(c.loss)}</span></td>
                      <td><span class="chip" style="--c:#2563eb">${esc(c.loss)}</span></td>
                      <td><span class="chip green" style="--c:#10b981">No Differences</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <!-- e-DAR Submissions -->
          <section class="card">
            <div class="card-h">
              <div class="grow">
                <h3>e-DAR Submissions & Acknowledgements</h3>
                <p>Statutory responses filed onto the state police e-DAR portal</p>
              </div>
              <button class="btn primary sm" id="btn-record-edar-sub">${icon('plus', 12)} Record e-DAR Submission</button>
            </div>
            <div style="overflow-x:auto;border:1px solid var(--border);border-radius:6px">
              <table>
                <thead>
                  <tr>
                    <th>Submission Date</th>
                    <th>Type of Filing</th>
                    <th>Designated Officer</th>
                    <th>e-DAR Ack Reference</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${edar.map(ed => `
                    <tr>
                      <td class="mono">${esc(ed.date)}</td>
                      <td><b>${esc(ed.type)}</b></td>
                      <td>${esc(ed.officer)}</td>
                      <td class="mono"><b style="color:var(--primary)">${esc(ed.ackRef)}</b></td>
                      <td><span class="chip green" style="--c:#10b981">${esc(ed.status)}</span></td>
                      <td><button class="btn sm" data-action="view-doc-static" data-name="${esc(ed.doc)}">${icon('download', 11)} Ack Copy</button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </section>
        `;
      },

      /* 4. INVESTIGATION & FRAUD MANAGEMENT (#80, #60-#72, #203) */
      investigation: () => {
        const evList = c.evidenceList || [];
        const cats = ['All Evidence', 'Accident Photos', 'CCTV Videos', 'Witness Statements', 'Hospital Records', 'Police Records', 'Other Evidence'];

        return `
          <!-- Fraud Referral Section (#203) -->
          <section class="card" style="margin-bottom:18px;border-left:4px solid ${c.fraudReferral.active ? '#ef4444' : '#10b981'}">
            <div class="card-h">
              <div class="grow">
                <h3 style="display:flex;align-items:center;gap:8px">
                  ${icon('searchCheck', 16)} Fraud Referral Interface
                </h3>
                <p>Refer suspicious claims to Investigation Unit via integrated Investigation System · <i>Note: Referral does not automatically confirm fraud</i></p>
              </div>
              <div style="display:flex;gap:8px;align-items:center">
                <span class="chip ${c.fraudReferral.active ? 'red' : 'green'}">${esc(c.fraudReferral.flag)}</span>
                <button class="btn sm" id="btn-open-fraud-referral" style="color:#ef4444;border-color:#ef4444">
                  ${icon('alert', 13)} Refer for Fraud Probe
                </button>
              </div>
            </div>

            <div class="grid g2" style="margin-bottom:0">
              ${kv([
          ['Investigation Reference No.', `<b class="mono">${esc(c.fraudReferral.invRef)}</b>`],
          ['Fraud Category', `<b>${esc(c.fraudReferral.category)}</b>`],
          ['Referral Date', esc(c.fraudReferral.referralDate)],
          ['Current Referral Status', `<span class="chip" style="--c:#f59e0b">${esc(c.fraudReferral.status)}</span>`]
        ])}
              <div>
                <label style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase">Referral Grounds & Red Flags</label>
                <p style="font-size:12.5px;color:var(--text);margin:4px 0 10px">${esc(c.fraudReferral.reason)}</p>
                <label style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase">Supporting Investigation Evidence</label>
                <p style="font-size:12.5px;color:var(--text);margin:4px 0">${esc(c.fraudReferral.evidence)}</p>
              </div>
            </div>
          </section>

          <!-- Investigator Appointment & Agency Particulars (#110, #77) -->
          <section class="card" style="margin-bottom:18px;border-left:4px solid ${c.investigatorAppointment && c.investigatorAppointment.confirmed ? '#10b981' : '#f59e0b'}">
            <div class="card-h">
              <div class="grow">
                <h3 style="display:flex;align-items:center;gap:8px">
                  ${icon('searchCheck', 16)} Investigator Appointment & Agency Confirmation
                </h3>
                <p>Mandatory investigator appointment confirmation required before starting liability and quantum assessment</p>
              </div>
              <div style="display:flex;gap:8px;align-items:center">
                <span class="chip ${c.investigatorAppointment && c.investigatorAppointment.confirmed ? 'green' : 'amber'}">
                  ${c.investigatorAppointment && c.investigatorAppointment.confirmed ? 'Appointment Confirmed' : 'Confirmation Pending'}
                </span>
                ${!(c.investigatorAppointment && c.investigatorAppointment.confirmed) ? `
                  <button class="btn sm primary" id="btn-confirm-investigator-app">
                    ${icon('check', 12)} Confirm Appointment (#110)
                  </button>
                ` : ''}
              </div>
            </div>
            ${kv([
          ['Investigation Agency', `<b>${esc(c.investigatorAppointment ? c.investigatorAppointment.agency : 'Southern Motor Investigations')}</b>`],
          ['Investigator Name & ID', `${esc(c.investigatorAppointment ? c.investigatorAppointment.investigatorName : 'Vignesh Raj')} (${esc(c.investigatorAppointment ? c.investigatorAppointment.empId : 'INV-AGT-882')})`],
          ['Appointment Date', esc(c.investigatorAppointment ? c.investigatorAppointment.appointmentDate : TP.fmtDate(c.regDate))],
          ['Expected TAT / Due Date', `${c.investigatorAppointment ? c.investigatorAppointment.tatDays : 14} Days · Due: ${esc(c.investigatorAppointment ? c.investigatorAppointment.dueDate : '—')}`],
          ['Investigation Fee & Expense', '₹ 4,500 provisioned · <span style="color:#10b981;font-weight:600">Added to Expense Reserve</span>'],
          ['Appointment Status', `<b>${esc(c.investigatorAppointment ? c.investigatorAppointment.status : 'Pending Confirmation')}</b>`]
        ])}
          </section>

          <!-- Investigation Report Findings & Review (#75, #79) -->
          <section class="card" style="margin-bottom:18px">
            <div class="card-h">
              <div class="grow">
                <h3>Investigation Findings & Recommendation</h3>
                <p>Field verification summary, statements analysis and IU recommendations</p>
              </div>
              <span class="chip blue">${esc(c.investigationOutcome || 'Genuine (Accident Substandard)')}</span>
            </div>
            ${kv([
          ['Field Investigation Outcome', `<b>${esc(c.investigationOutcome || 'Genuine claim with contributory negligence indicator')}</b>`],
          ['IU Recommendation', 'Obtain hospital casualty entry sheet; victim sudden pedestrian dash confirmed by shopkeeper.'],
          ['Driver Particulars Verified', 'Driver possessed valid transport endorsement badge; BAC zero; no driver substitution.'],
          ['Report Submission Date', TP.fmtDate(TP.addDays(c.regDate, 12))]
        ])}
            <div style="display:flex;gap:8px;margin-top:14px;border-top:1px solid var(--border);padding-top:10px">
              <button class="btn sm primary" id="btn-accept-inv-findings">${icon('check', 12)} Accept Findings</button>
              <button class="btn sm" id="btn-seek-inv-clarification">${icon('help', 12)} Seek Clarification</button>
              <button class="btn sm" id="btn-req-reinvestigation" style="color:#ef4444;border-color:#ef4444">${icon('refresh', 12)} Request Re-Investigation</button>
            </div>
          </section>

          <!-- Central Evidence Repository (#80) -->
          <section class="card">
            <div class="card-h">
              <div class="grow">
                <h3>Central Evidence Repository</h3>
                <p>Accident photos, CCTV videos, witness audio/PDF, hospital records with verified provenance and date</p>
              </div>
              <button class="btn primary sm" id="btn-open-upload-evidence">${icon('upload', 14)} Upload Evidence</button>
            </div>

            <div class="evidence-toolbar">
              <div class="evidence-filter-pills" id="evidence-filter-pills">
                ${cats.map(cat => {
          const count = cat === 'All Evidence' ? evList.length : evList.filter(e => e.category === cat).length;
          return `<button class="evidence-pill ${cat === 'All Evidence' ? 'active' : ''}" data-ev-cat="${cat}">${cat} (${count})</button>`;
        }).join('')}
              </div>
              <input type="text" id="evidence-search-input" class="select" style="background-image:none;padding:0 12px;font-size:12px;width:200px" placeholder="Search evidence files…">
            </div>

            <div class="evidence-grid" id="evidence-grid" style="margin-top:14px">
              ${evList.map(ev => {
          const ic = ev.category === 'Accident Photos' ? 'camera' : ev.category === 'CCTV Videos' ? 'video' : ev.category === 'Witness Statements' ? 'mic' : ev.category === 'Hospital Records' ? 'heart' : ev.category === 'Police Records' ? 'shield' : 'file';
          return `
                  <div class="evidence-card" data-cat="${esc(ev.category)}" data-title="${esc(ev.name.toLowerCase())}" data-source="${esc(ev.source.toLowerCase())}">
                    <div class="evidence-card-top">
                      <div class="evidence-icon-tile">${icon(ic, 20)}</div>
                      <div style="flex:1;min-width:0">
                        <div class="evidence-card-title">${esc(ev.name)}</div>
                        <span class="chip" style="--c:#2563eb;font-size:10.5px">${esc(ev.category)}</span>
                      </div>
                    </div>
                    <p class="evidence-card-desc">${esc(ev.description)}</p>
                    <div class="evidence-card-meta">
                      <span>Source: <b>${esc(ev.source)}</b></span>
                      <span class="mono">${esc(ev.uploadDate)}</span>
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--border);padding-top:8px">
                      <span style="font-size:11px;color:var(--muted)">By ${esc(ev.uploadedBy.split(' ')[0])} · ${esc(ev.size)}</span>
                      <div class="evidence-card-actions">
                        <button class="btn sm" data-preview-ev="${ev.id}">${icon('eye', 12)} Preview</button>
                        <button class="btn sm" data-download-ev="${ev.file}">${icon('download', 12)}</button>
                      </div>
                    </div>
                  </div>
                `;
        }).join('')}
            </div>
          </section>
        `;
      },

      /* 5. LIABILITY & QUANTUM (#187, #189, #110) */
      liability: () => {
        const invConfirmed = c.investigatorAppointment && c.investigatorAppointment.confirmed;
        return `
        ${!invConfirmed ? `
          <div style="margin-bottom:18px;padding:12px 16px;background:rgba(245,158,11,0.08);border:1px solid #f59e0b;border-radius:8px;display:flex;align-items:center;justify-content:space-between;gap:12px">
            <div style="display:flex;align-items:center;gap:10px">
              <div style="color:#f59e0b">${icon('alert', 22)}</div>
              <div>
                <b style="color:#d97706;font-size:13px">Assessment Blocked: Investigator Appointment Not Confirmed</b>
                <div style="font-size:12px;color:var(--text);margin-top:2px">Liability & Quantum assessment cannot start until investigator appointment is confirmed.</div>
              </div>
            </div>
            <button class="btn sm primary" id="btn-confirm-inv-from-liability" style="background:#f59e0b;border-color:#f59e0b">
              ${icon('check', 12)} Confirm Investigator Appointment Now
            </button>
          </div>
        ` : ''}

        <div class="grid g2" style="margin-bottom:18px">
          <section class="card">
            <div class="card-h"><h3>Negligence & Liability Assessment</h3></div>
            ${kv([
          ['Negligence Assessment', TP.fstate(lia.neg + ' Negligence')],
          ['Fault Apportionment', TP.fstate(lia.split)],
          ['Liability Decision', TP.fstate(lia.decision, lia.decision === 'Contest')],
          ['Contributory Negligence', lia.neg === 'Contributory' ? '<b style="color:#f59e0b">25% Victim Contributory Negligence</b>' : '<b style="color:#10b981">0% (Nil)</b>'],
          ['Evidentiary Basis', TP.fstate(lia.basis.join(' · '))]
        ])}
            <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
              <button class="btn sm ${lia.decision === 'Admit' ? 'primary' : ''}" id="btn-set-liab-admit">Admit Liability</button>
              <button class="btn sm ${lia.decision === 'Contest' ? 'primary' : ''}" id="btn-set-liab-contest">Contest Claim</button>
              <button class="btn sm ${lia.decision.includes('pay-and-recover') ? 'primary' : ''}" id="btn-set-liab-pandr">Pay & Recover</button>
            </div>
          </section>

          <section class="card">
            <div class="card-h"><h3>Settlement Offer Recommendation</h3></div>
            <div class="grid g3" style="margin-bottom:12px">
              <div class="kpi" style="padding:10px"><div class="k-top"><span>Minimum Offer</span></div><div class="k-val" style="font-size:16px">₹ ${(lia.recommendation.min / 100000).toFixed(2)} L</div></div>
              <div class="kpi" style="padding:10px;border-color:var(--primary)"><div class="k-top"><span>Recommended</span></div><div class="k-val" style="font-size:16px;color:var(--primary)">₹ ${(lia.recommendation.rec / 100000).toFixed(2)} L</div></div>
              <div class="kpi" style="padding:10px"><div class="k-top"><span>Maximum Limit</span></div><div class="k-val" style="font-size:16px">₹ ${(lia.recommendation.max / 100000).toFixed(2)} L</div></div>
            </div>
            ${kv([
          ['Normative Standard', 'Section 166 Sarla Verma / Pranay Sethi multiplier matrix'],
          ['Negotiation Band', '± 10% from recommended figure within DoA headroom']
        ])}
          </section>
        </div>

        <!-- Claim Repudiation & Denial Workflows (#187, #189) -->
        <section class="card" style="margin-bottom:18px">
          <div class="card-h">
            <div class="grow">
              <h3 style="color:#dc2626;display:flex;align-items:center;gap:6px">
                ${icon('shieldAlert', 16)} Claim Repudiation & Denial Management
              </h3>
              <p>Two-stage workflow: (A) Raise Denial of Liability Request → (B) Generate & Dispatch Denial Communication</p>
            </div>
            <span class="chip red">${esc(c.denialRequest.status)}</span>
          </div>

          <div class="grid g2" style="margin-bottom:14px">
            <!-- Stage A: Denial Request (#187) -->
            <div style="border:1px solid var(--border);border-radius:6px;padding:12px;background:var(--surface)">
              <b style="font-size:13px;color:var(--text);display:block;margin-bottom:8px">A. Denial of Liability Request</b>
              ${kv([
          ['Denial Reason', `<b style="color:#dc2626">${esc(c.denialRequest.reason)}</b>`],
          ['Policy Clause', esc(c.denialRequest.clause)],
          ['Request Date', esc(c.denialRequest.date)],
          ['Approval Status', `<span class="chip" style="--c:#f59e0b">${esc(c.denialRequest.status)}</span>`]
        ])}
              <div style="margin-top:8px">
                <label style="font-size:10.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Supporting Evidence & Remarks</label>
                <div style="font-size:12px;color:var(--text);margin-top:2px">${esc(c.denialRequest.remarks)}</div>
              </div>
              <div style="margin-top:12px">
                <button class="btn sm" id="btn-raise-denial-modal" style="color:#dc2626;border-color:#dc2626">
                  ${icon('alert', 13)} Edit / Raise Denial Request
                </button>
              </div>
            </div>

            <!-- Stage B: Denial Communication (#189) -->
            <div style="border:1px solid var(--border);border-radius:6px;padding:12px;background:var(--surface)">
              <b style="font-size:13px;color:var(--text);display:block;margin-bottom:8px">B. Denial Communication Interface</b>
              ${kv([
          ['Recipient', esc(c.denialCommunication.recipient)],
          ['Template', esc(c.denialCommunication.template)],
          ['Delivery Status', `<span class="chip" style="--c:#2563eb">${esc(c.denialCommunication.deliveryStatus)}</span>`],
          ['Dispatch Date', esc(c.denialCommunication.date)]
        ])}
              <div style="margin-top:8px">
                <label style="font-size:10.5px;font-weight:700;color:var(--muted);text-transform:uppercase">Generated Letter Preview</label>
                <pre style="background:var(--surface-2);padding:8px;border-radius:5px;font-size:11px;max-height:100px;overflow-y:auto;white-space:pre-wrap;margin:4px 0">${esc(c.denialCommunication.letterPreview)}</pre>
              </div>
              <div style="margin-top:12px;display:flex;gap:8px">
                <button class="btn sm primary" id="btn-send-denial-letter">${icon('send', 13)} Dispatch Repudiation Notice</button>
              </div>
            </div>
          </div>
        </section>
        `;
      },

      /* 6. LEGAL & TRIBUNAL (#129, #131, #132, #134, #135, #165) */
      legal: () => `
        <!-- Section 1: Pre-litigation Offer (#129) & FastDAR (#131, #132) -->
        <div class="grid g2" style="margin-bottom:18px">
          <!-- A. Pre-litigation Offer (#129) -->
          <section class="card">
            <div class="card-h">
              <div class="grow">
                <h3>A. Pre-litigation Offer Tracking</h3>
                <p>Formal offer submission under Section 149 MV Act before summons issuance</p>
              </div>
              <span class="chip ${c.preLitigationOffer.claimantResponse === 'Accepted' ? 'green' : c.preLitigationOffer.claimantResponse === 'Rejected' ? 'red' : 'amber'}">
                Response: ${esc(c.preLitigationOffer.claimantResponse)}
              </span>
            </div>

            ${kv([
        ['DAR Reference', `<b class="mono">${esc(c.preLitigationOffer.darRef)}</b>`],
        ['Offer Amount', `<b class="mono" style="color:var(--primary)">₹ ${Number(c.preLitigationOffer.offerAmount).toFixed(2)} Lakhs</b>`],
        ['Offer Date', esc(c.preLitigationOffer.offerDate)],
        ['Designated Officer', esc(c.preLitigationOffer.designatedOfficer)],
        ['Submission Ref No.', `<span class="mono">${esc(c.preLitigationOffer.submissionRef)}</span>`],
        ['Claimant Response', `<b>${esc(c.preLitigationOffer.claimantResponse)}</b>`]
      ])}

            <div style="margin-top:14px;display:flex;gap:8px">
              <button class="btn sm primary" id="btn-open-offer-modal">${icon('plus', 13)} Prepare / Revise Offer</button>
              <button class="btn sm" id="btn-record-claimant-resp">${icon('check', 13)} Record Response</button>
            </div>
          </section>

          <!-- B. FastDAR Settlement & C. Conversion (#131, #132) -->
          <section class="card">
            <div class="card-h">
              <div class="grow">
                <h3>B & C. FastDAR Settlement & Conversion</h3>
                <p>30-Day fast-track settlement triage and route conversion</p>
              </div>
              <span class="chip ${c.fastDarSettlement.eligible ? 'green' : 'amber'}">
                ${c.fastDarSettlement.eligible ? 'FastDAR Eligible' : 'Normal Trial'}
              </span>
            </div>

            ${kv([
        ['Current Route', `<b>${esc(c.fastDarConversion.currentRoute)}</b>`],
        ['Eligibility Status', esc(c.fastDarSettlement.eligibilityStatus)],
        ['Assessment Details', esc(c.fastDarSettlement.assessmentDetails)],
        ['Approval & Settlement', `${esc(c.fastDarSettlement.approvalStatus)} · ${esc(c.fastDarSettlement.settlementStatus)}`],
        ['Conversion Reason', esc(c.fastDarConversion.conversionReason)]
      ])}

            <div style="margin-top:14px;display:flex;gap:8px">
              <button class="btn sm primary" id="btn-convert-route-modal">${icon('shuffle', 13)} Convert Route</button>
              <button class="btn sm" id="btn-view-conversion-history">${icon('clock', 13)} Route History</button>
            </div>
          </section>
        </div>

        <!-- Section 2: Interim Compensation (#134) & Amount Adjustment (#135) -->
        <div class="grid g2" style="margin-bottom:18px">
          <!-- D. No-fault / Interim Compensation (#134) -->
          <section class="card">
            <div class="card-h">
              <div class="grow">
                <h3>D. No-Fault / Interim Compensation</h3>
                <p>Statutory no-fault liability orders under Section 140 / 164 MV Act</p>
              </div>
              <span class="chip ${c.interimCompensation.paymentStatus === 'Paid' ? 'green' : 'amber'}">
                ${esc(c.interimCompensation.paymentStatus)}
              </span>
            </div>

            ${kv([
        ['Tribunal Order Ref', `<b class="mono">${esc(c.interimCompensation.orderRef)}</b>`],
        ['Order Date', esc(c.interimCompensation.orderDate)],
        ['Interim Compensation Amount', `<b class="mono" style="color:var(--primary)">₹ ${Number(c.interimCompensation.amount).toLocaleString('en-IN')}</b>`],
        ['Compliance Due Date', esc(c.interimCompensation.dueDate)],
        ['Payment Proof / Challan', `<span class="mono">${esc(c.interimCompensation.paymentProof)}</span>`]
      ])}

            <div style="margin-top:14px;display:flex;gap:8px">
              <button class="btn sm primary" id="btn-record-interim-order">${icon('plus', 13)} Record Interim Order</button>
              <button class="btn sm" id="btn-mark-interim-paid">${icon('check', 13)} Mark Deposited / Paid</button>
            </div>
          </section>

          <!-- E. Conditional Amount Adjustment (#135) -->
          <section class="card">
            <div class="card-h">
              <div class="grow">
                <h3>E. Conditional Amount Adjustment</h3>
                <p>Credit deduction of prior interim payments and court pre-deposits from final award</p>
              </div>
              <span class="chip" style="--c:#2563eb">Net Calculation</span>
            </div>

            <div class="interest-calc-card" style="margin-bottom:10px">
              <div class="interest-breakdown-row">
                <span>Final Award Amount</span>
                <span class="mono">₹ ${Number(c.amountAdjustment.finalAward).toFixed(2)} Lakhs</span>
              </div>
              <div class="interest-breakdown-row">
                <span>Less: Prior Interim Payments</span>
                <span class="mono" style="color:#ef4444">- ₹ ${Number(c.amountAdjustment.prevPaid).toFixed(2)} Lakhs</span>
              </div>
              <div class="interest-breakdown-row">
                <span>Less: Court Pre-Deposits</span>
                <span class="mono" style="color:#ef4444">- ₹ ${Number(c.amountAdjustment.prevDeposited).toFixed(2)} Lakhs</span>
              </div>
              <div class="interest-breakdown-row" style="color:var(--primary);font-size:14px">
                <b>Remaining Payable Balance</b>
                <span class="mono"><b>₹ ${Number(c.amountAdjustment.remainingPayable).toFixed(2)} Lakhs</b></span>
              </div>
            </div>

            <div style="display:flex;justify-content:flex-end;gap:8px">
              <button class="btn sm" id="btn-recalc-adjustments">${icon('sliders', 13)} Recalculate Deductions</button>
            </div>
          </section>
        </div>

        <!-- Section 3: Appeal Management & Enhanced Award Processing (#165) -->
        <section class="card">
          <div class="card-h">
            <div class="grow">
              <h3>Appeal Management & Supplementary Award Processing</h3>
              <p>High Court appellate outcome tracking · Automatic calculation of enhanced award increment</p>
            </div>
            <span class="chip" style="--c:#8b5cf6">${esc(c.appealManagement.paymentStatus)}</span>
          </div>

          <div class="reserve-kpi-grid">
            <div class="reserve-kpi-card">
              <div class="reserve-kpi-title">Original MACT Award</div>
              <div class="reserve-kpi-val">₹ ${Number(c.appealManagement.originalAward).toFixed(2)} L</div>
              <div class="reserve-kpi-sub">Tribunal first-instance decree</div>
            </div>
            <div class="reserve-kpi-card" style="border-color:var(--primary)">
              <div class="reserve-kpi-title" style="color:var(--primary)">Revised Appellate Award</div>
              <div class="reserve-kpi-val" style="color:var(--primary)">₹ ${Number(c.appealManagement.revisedAward).toFixed(2)} L</div>
              <div class="reserve-kpi-sub">High Court enhanced order</div>
            </div>
            <div class="reserve-kpi-card" style="border-color:#d97706">
              <div class="reserve-kpi-title" style="color:#d97706">Additional Amount (Revised - Original)</div>
              <div class="reserve-kpi-val" style="color:#d97706">+ ₹ ${Number(c.appealManagement.additionalAward).toFixed(2)} L</div>
              <div class="reserve-kpi-sub">Supplementary payable provision</div>
            </div>
            <div class="reserve-kpi-card">
              <div class="reserve-kpi-title">Appellate Forum & Date</div>
              <div class="reserve-kpi-val" style="font-size:13px">${esc(c.appealManagement.appealDate)}</div>
              <div class="reserve-kpi-sub">${esc(c.appealManagement.appealRef)}</div>
            </div>
          </div>

          <div style="margin-top:14px;display:flex;justify-content:space-between;align-items:center">
            <span style="font-size:12px;color:var(--muted)">Supporting Order Doc: <b class="mono" style="color:var(--text)">${esc(c.appealManagement.orderDoc)}</b></span>
            <div style="display:flex;gap:8px">
              <button class="btn sm" id="btn-update-appeal-details">${icon('sliders', 13)} Edit Appeal Judgment</button>
              <button class="btn sm primary" id="btn-disburse-supplementary">${icon('wallet', 13)} Process Supplementary Deposit</button>
            </div>
          </div>
        </section>
      `,

      /* 7. FINANCIAL DETAILS & RESERVES (#44, #55, #57, #58, #197) */
      financial: () => {
        const chk = TP.closureChecklistStatus(c);
        return `
        <!-- Classification & Reserves (#44, #55, #57, #58) -->
        <section class="card" style="margin-bottom:18px">
          <div class="card-h">
            <div class="grow">
              <h3>Reserve Management & Statutory Expense Segregation</h3>
              <p>Segregated compensation reserve, legal & investigation expense reserves and interest provision</p>
            </div>
            <button class="btn primary sm" id="btn-open-reserve-revision">${icon('plus', 13)} Record Reserve Revision</button>
          </div>

          <div class="reserve-kpi-grid">
            <div class="reserve-kpi-card" style="border-left:4px solid #2563eb">
              <div class="reserve-kpi-title">Compensation Reserve</div>
              <div class="reserve-kpi-val">₹ ${Number(c.compReserve !== undefined ? c.compReserve : c.reserve).toFixed(2)} L</div>
              <div class="reserve-kpi-sub">Indemnity payment liability</div>
            </div>
            <div class="reserve-kpi-card" style="border-left:4px solid #f59e0b">
              <div class="reserve-kpi-title">Legal Expense Reserve</div>
              <div class="reserve-kpi-val">₹ ${Number(c.legalExpenseReserve !== undefined ? c.legalExpenseReserve : c.reserve * 0.05).toFixed(2)} L</div>
              <div class="reserve-kpi-sub">Advocate fees & court charges</div>
            </div>
            <div class="reserve-kpi-card" style="border-left:4px solid #10b981">
              <div class="reserve-kpi-title">Investigation Expense Reserve</div>
              <div class="reserve-kpi-val">₹ ${Number(c.investigationExpenseReserve !== undefined ? c.investigationExpenseReserve : c.reserve * 0.03).toFixed(2)} L</div>
              <div class="reserve-kpi-sub">Spot inspection & investigator fees</div>
            </div>
            <div class="reserve-kpi-card" style="border-left:4px solid #8b5cf6">
              <div class="reserve-kpi-title">Interest Provision</div>
              <div class="reserve-kpi-val" style="color:#8b5cf6">₹ ${Number(c.accruedInterest !== undefined ? c.accruedInterest : c.reserve * 0.075 * 0.98).toFixed(2)} L</div>
              <div class="reserve-kpi-sub">7.5% p.a. from petition date</div>
            </div>
            <div class="reserve-kpi-card" style="border-left:4px solid #0ea5e9">
              <div class="reserve-kpi-title">Total Active Reserve</div>
              <div class="reserve-kpi-val" style="color:#0ea5e9">₹ ${Number(c.reserve).toFixed(2)} L</div>
              <div class="reserve-kpi-sub">Last updated: ${esc(c.reserveRevisionDate || TP.fmtDate(c.regDate))}</div>
            </div>
          </div>
        </section>

        <!-- Real Events Reserve Revision History (#55) - No fixed 60/80/100 percentages -->
        <section class="card" style="margin-bottom:18px">
          <div class="card-h">
            <div class="grow">
              <h3>Reserve Revision History</h3>
              <p>Real event milestone tracking with reason and DoA approval status (no fixed 60/80/100 percentages)</p>
            </div>
          </div>
          <div style="overflow-x:auto;border:1px solid var(--border);border-radius:6px">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Milestone / Event</th>
                  <th>Prev Reserve</th>
                  <th>Revised Reserve</th>
                  <th>Variance</th>
                  <th>Reason for Revision</th>
                  <th>Approval Status</th>
                </tr>
              </thead>
              <tbody>
                ${(c.reserveHistory || []).map(rh => `
                  <tr>
                    <td class="mono">${esc(rh.date)}</td>
                    <td><b>${esc(rh.milestone)}</b></td>
                    <td class="mono">₹ ${Number(rh.prevAmount).toFixed(2)} L</td>
                    <td class="mono"><b style="color:var(--primary)">₹ ${Number(rh.revisedAmount).toFixed(2)} L</b></td>
                    <td class="mono" style="color:${rh.change >= 0 ? '#ef4444' : '#10b981'}"><b>${rh.change >= 0 ? '+' : ''}₹ ${Number(rh.change).toFixed(2)} L</b></td>
                    <td>${esc(rh.reason)}<div style="font-size:11px;color:var(--muted)">By ${esc(rh.updatedBy)}</div></td>
                    <td><span class="chip ${rh.approvalStatus && (rh.approvalStatus.includes('Approved') || rh.approvalStatus.includes('Auto')) ? 'green' : 'amber'}">${esc(rh.approvalStatus || 'Approved')}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>

        <!-- Expense Reserve Tracking (#57) + Interest Provisioning (#58) -->
        <div class="grid g2" style="margin-bottom:18px">
          <section class="card">
            <div class="card-h">
              <div class="grow">
                <h3>Expense Reserve Tracking</h3>
                <p>Allocated legal and investigation expense disbursements</p>
              </div>
            </div>
            <div style="max-height:220px;overflow-y:auto;border:1px solid var(--border);border-radius:6px">
              <table>
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Payee</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${(c.expenseHistory || []).map(eh => `
                    <tr>
                      <td><b>${esc(eh.category)}</b><div class="mono" style="font-size:11px;color:var(--muted)">${esc(eh.date)}</div></td>
                      <td>${esc(eh.payee)}</td>
                      <td class="mono"><b>${esc(eh.amount)}</b></td>
                      <td><span class="chip ${eh.status === 'Paid' ? 'green' : eh.status === 'Approved' ? 'blue' : 'amber'}">${esc(eh.status)}</span></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </section>

          <section class="card">
            <div class="card-h">
              <div class="grow">
                <h3>Interest Provisioning</h3>
                <p>Statutory interest provision under Section 171 Motor Vehicles Act</p>
              </div>
              <button class="btn sm" id="btn-recalc-interest">${icon('refresh', 12)} Recalculate</button>
            </div>
            ${kv([
          ['Petition Filing Date', esc(c.interestPetitionDate || TP.fmtDate(TP.addDays(c.accDate, 25)))],
          ['Expected Deposit Date', esc(c.interestDepositDate || TP.fmtDate(new Date()))],
          ['Statutory Interest Rate', `${c.interestRate || 7.5}% per annum (MACT benchmark)`],
          ['Amount Subject to Interest', `₹ ${Number(c.awardAmount || c.reserve).toFixed(2)} Lakhs`],
          ['Accrued Interest Provision', `<b style="color:#8b5cf6">₹ ${Number(c.accruedInterest !== undefined ? c.accruedInterest : c.reserve * 0.075 * 0.98).toFixed(2)} Lakhs</b>`],
          ['Total Liability with Interest', `<b style="color:var(--primary)">₹ ${Number(c.reserve + (c.accruedInterest !== undefined ? c.accruedInterest : c.reserve * 0.075 * 0.98)).toFixed(2)} Lakhs</b>`]
        ])}
          </section>
        </div>

        <!-- Closure Checklist & Gating (#193-#197) -->
        <section class="card" style="margin-bottom:18px;border-left:4px solid ${chk.canClose ? '#10b981' : '#f59e0b'}">
          <div class="card-h">
            <div class="grow">
              <h3 style="display:flex;align-items:center;gap:8px">
                ${icon('checkCircle', 16)} Claim Closure Checklist & Gating
              </h3>
              <p>Closing is blocked while court case, appeal, payment, recovery or reserve is open</p>
            </div>
            <span class="chip ${chk.canClose ? 'green' : 'amber'}">
              ${chk.canClose ? 'Ready for Closure' : 'Closure Blocked'}
            </span>
          </div>
          <div style="overflow-x:auto;border:1px solid var(--border);border-radius:6px">
            <table>
              <thead>
                <tr>
                  <th>Checklist Requirement</th>
                  <th>Current Track Status</th>
                  <th>Gating Assessment</th>
                </tr>
              </thead>
              <tbody>
                ${chk.items.map(it => `
                  <tr>
                    <td><b>${esc(it.name)}</b></td>
                    <td>
                      <span class="chip ${!it.open ? 'green' : 'red'}">
                        ${!it.open ? 'Satisfied / Closed' : 'Active / Open'}
                      </span>
                    </td>
                    <td>${!it.open ? '<span style="color:#10b981;font-weight:600">✓ No blocker</span>' : '<span style="color:#ef4444;font-weight:600">⚠ Open track - prevents closure</span>'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div style="margin-top:12px;display:flex;justify-content:flex-end">
            <button class="btn sm ${chk.canClose ? 'primary' : ''}" id="btn-close-claim-from-checklist" ${!chk.canClose ? 'disabled style="opacity:0.6;cursor:not-allowed"' : ''}>
              ${icon('checkCircle', 12)} Execute Claim Closure (#193)
            </button>
          </div>
        </section>

        <!-- TPPD Direct Settlement Workflow (#145) -->
        <section class="card" style="margin-bottom:18px">
          <div class="card-h">
            <div class="grow">
              <h3>TPPD Direct Settlement Workflow</h3>
              <p>Direct property damage settlement with assessment, policy limit validation, and claimant consent</p>
            </div>
            <span class="chip ${c.tppdDirectSettlement.claimantConsent ? 'green' : 'amber'}">
              ${c.tppdDirectSettlement.claimantConsent ? 'Consent Verified' : 'Awaiting Consent'}
            </span>
          </div>

          <div class="reserve-kpi-grid">
            <div class="reserve-kpi-card">
              <div class="reserve-kpi-title">Property Type & Owner</div>
              <div class="reserve-kpi-val" style="font-size:13px">${esc(c.tppdDirectSettlement.owner)}</div>
              <div class="reserve-kpi-sub">${esc(c.tppdDirectSettlement.propType)}</div>
            </div>
            <div class="reserve-kpi-card" style="border-color:var(--primary)">
              <div class="reserve-kpi-title" style="color:var(--primary)">Assessed & Approved Settlement</div>
              <div class="reserve-kpi-val" style="color:var(--primary)">₹ ${Number(c.tppdDirectSettlement.approvedAmt).toLocaleString('en-IN')}</div>
              <div class="reserve-kpi-sub">Independent survey assessed</div>
            </div>
            <div class="reserve-kpi-card">
              <div class="reserve-kpi-title">Policy Limit Validation</div>
              <div class="reserve-kpi-val" style="color:#10b981">Valid (≤ ₹ 7.5L Cap)</div>
              <div class="reserve-kpi-sub">Section 147(2) MV Act Limit</div>
            </div>
            <div class="reserve-kpi-card">
              <div class="reserve-kpi-title">Discharge Voucher Status</div>
              <div class="reserve-kpi-val" style="font-size:13px">${esc(c.tppdDirectSettlement.docStatus)}</div>
              <div class="reserve-kpi-sub">Executed on: ${esc(c.tppdDirectSettlement.signedDate)}</div>
            </div>
          </div>

          <div style="margin-top:14px;display:flex;justify-content:flex-end;gap:8px">
            <button class="btn sm" id="btn-edit-tppd-direct">${icon('sliders', 13)} Edit TPPD Assessment</button>
            <button class="btn sm primary" id="btn-execute-tppd-voucher">${icon('check', 13)} Execute Direct Settlement</button>
          </div>
        </section>

        <!-- Settlement & Payment: Beneficiaries & Discharge Records (#168, #180) -->
        <div class="grid g2">
          <!-- A. Beneficiary Confirmation (#168) -->
          <section class="card">
            <div class="card-h">
              <div class="grow">
                <h3>A. Payee & Beneficiary Confirmation</h3>
                <p>Tribunal, Claimant, Legal Heirs, Property Owner, or Hospital</p>
              </div>
              <button class="btn sm primary" id="btn-add-beneficiary">${icon('plus', 13)} Add Beneficiary</button>
            </div>

            <div style="max-height:220px;overflow-y:auto;border:1px solid var(--border);border-radius:6px">
              <table>
                <thead>
                  <tr>
                    <th>Payee Type</th>
                    <th>Name / Relation</th>
                    <th>Share %</th>
                    <th>Bank & Account Details</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${(c.beneficiaries || []).map(b => `
                    <tr>
                      <td><span class="chip" style="--c:#2563eb">${esc(b.payeeType)}</span></td>
                      <td><b>${esc(b.name)}</b><div style="font-size:11px;color:var(--muted)">${esc(b.relation)}</div></td>
                      <td class="mono"><b>${b.sharePct}%</b></td>
                      <td style="font-size:11.5px">
                        <b>${esc(b.bankName)}</b>
                        <div class="mono" style="color:var(--muted)">${esc(b.accNo)} (${esc(b.ifsc)})</div>
                      </td>
                      <td>${TP.chip(b.status, '#10b981')}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </section>

          <!-- B. Discharge / Satisfaction Record (#180) -->
          <section class="card">
            <div class="card-h">
              <div class="grow">
                <h3>B. Discharge & Satisfaction Records</h3>
                <p>Discharge voucher and court satisfaction memos</p>
              </div>
              <button class="btn sm primary" id="btn-upload-discharge-doc">${icon('upload', 13)} Upload Voucher</button>
            </div>

            <div style="max-height:220px;overflow-y:auto;border:1px solid var(--border);border-radius:6px">
              <table>
                <thead>
                  <tr>
                    <th>Document Type</th>
                    <th>Signed Date</th>
                    <th>Amount</th>
                    <th>File</th>
                    <th>Verification</th>
                  </tr>
                </thead>
                <tbody>
                  ${(c.dischargeRecords || []).map(d => `
                    <tr>
                      <td><b>${esc(d.docType)}</b></td>
                      <td class="mono">${esc(d.signedDate)}</td>
                      <td class="mono"><b>${esc(d.amount)}</b></td>
                      <td class="mono" style="font-size:11px">${esc(d.docName)}</td>
                      <td>${TP.chip(d.verificationStatus, '#10b981')}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </section>
        </div>
        `;
      },

      /* 8. DOCUMENTS CENTRE (#208, #209, #214) */
      documents: () => {
        const docs = c.allDocuments || [];
        const unreadableCount = docs.filter(d => d.status === 'Unreadable' || d.status === 'Unreadable / Defective').length;
        const verifiedCount = docs.filter(d => d.status === 'Verified').length;
        const isComplete = docs.length >= 5 && unreadableCount === 0;

        return `
          <!-- Document Completeness & Quality Status Bar -->
          <div class="card" style="margin-bottom:18px;border-left:4px solid ${unreadableCount > 0 ? '#ef4444' : isComplete ? '#10b981' : '#f59e0b'}">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
              <div>
                <b style="font-size:13px">Document Completeness & Quality Status</b>
                <div style="font-size:12px;color:var(--text);margin-top:2px">
                  ${docs.length} of 6 mandatory statutory filings indexed · ${verifiedCount} verified
                </div>
              </div>
              <div style="display:flex;gap:8px;align-items:center">
                ${isComplete ? `
                  <span class="chip green" style="--c:#10b981">
                    ${icon('checkCircle', 12)} Required items complete
                  </span>
                ` : `
                  <span class="chip amber" style="--c:#f59e0b">
                    ${icon('clock', 12)} Required items pending verification
                  </span>
                `}
                ${unreadableCount > 0 ? `
                  <span class="chip red" style="--c:#ef4444">
                    ${icon('alert', 12)} ${unreadableCount} Unreadable scan(s) – Re-upload required
                  </span>
                ` : ''}
              </div>
            </div>
          </div>

          <section class="card" style="margin-bottom:18px">
            <div class="card-h">
              <div class="grow">
                <h3>Central Document Centre & Repository</h3>
                <p>Petition, Court Summons, Written Statement, Court Orders, Award, Police Records, Medical Records</p>
              </div>
              <button class="btn primary sm" id="btn-open-upload-doc">${icon('upload', 14)} Upload Document</button>
            </div>

            <div style="border:1px solid var(--border);border-radius:6px;overflow:hidden">
              <table>
                <thead>
                  <tr>
                    <th>Document Name</th>
                    <th>Category</th>
                    <th>Uploaded By / Date</th>
                    <th>File Size</th>
                    <th>Verification Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${docs.map(d => `
                    <tr>
                      <td>
                        <b>${esc(d.name)}</b>
                        <div style="font-size:11px;color:var(--muted)">${esc(d.remarks)}</div>
                      </td>
                      <td><span class="chip" style="--c:#2563eb">${esc(d.category)}</span></td>
                      <td>
                        <div>${esc(d.uploadedBy)}</div>
                        <div class="mono" style="font-size:11px;color:var(--muted)">${esc(d.uploadDate)}</div>
                      </td>
                      <td class="mono">${esc(d.size)}</td>
                      <td>
                        ${TP.chip(d.status, d.status === 'Verified' ? '#10b981' : d.status === 'Received' ? '#2563eb' : '#ef4444')}
                      </td>
                      <td>
                        <div style="display:flex;gap:4px">
                          <button class="btn sm" data-action="view-annotate" data-doc-id="${d.id}">${icon('eye', 12)} View & Annotate</button>
                          ${d.status !== 'Verified' ? `<button class="btn sm" data-action="verify-doc" data-doc-id="${d.id}">${icon('check', 12)} Verify</button>` : ''}
                          ${d.status !== 'Unreadable / Defective' ? `<button class="btn sm" data-action="mark-unreadable" data-doc-id="${d.id}" style="color:#ef4444">${icon('alert', 12)} Unreadable</button>` : ''}
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </section>

          <!-- Integrated Document Viewer & Annotation Preview (#214) -->
          <section class="card">
            <div class="card-h">
              <div class="grow">
                <h3>Integrated Document Viewer & Annotation Panel</h3>
                <p>PDF/Image preview with zoom controls, highlighter, and saved annotations without altering original file</p>
              </div>
            </div>

            <div class="doc-viewer-container" id="doc-viewer-container">
              <div class="doc-viewer-canvas-wrap">
                <div class="doc-viewer-toolbar">
                  <div style="display:flex;align-items:center;gap:8px">
                    <span style="font-size:12px;font-weight:600" id="viewer-doc-title">Original MACT Claim Petition (Section 166)</span>
                    <span class="chip" style="--c:#10b981;font-size:10px">Original Untampered</span>
                  </div>
                  <div style="display:flex;align-items:center;gap:6px">
                    <button class="btn sm" id="btn-zoom-out" style="padding:2px 8px;background:#334155;color:#fff">${icon('minus', 12)}</button>
                    <span id="zoom-level" style="font-size:11.5px;min-width:40px;text-align:center">100%</span>
                    <button class="btn sm" id="btn-zoom-in" style="padding:2px 8px;background:#334155;color:#fff">${icon('plus', 12)}</button>
                    <button class="btn sm" id="btn-toggle-highlight" style="padding:2px 8px;background:#f59e0b;color:#000;font-size:11px">Highlight</button>
                  </div>
                </div>

                <div class="doc-canvas-area">
                  <div class="doc-page-mock" id="doc-page-canvas">
                    <h4 style="margin:0 0 10px;text-align:center;border-bottom:1px solid #cbd5e1;padding-bottom:8px">
                      BEFORE THE MOTOR ACCIDENTS CLAIMS TRIBUNAL, CHENNAI
                    </h4>
                    <p style="margin:6px 0;font-size:11px"><b>M.C.O.P. No:</b> 312 of 2025</p>
                    <p style="margin:6px 0;font-size:11px"><b>Claimant:</b> ${esc(c.claimant)}</p>
                    <p style="margin:6px 0;font-size:11px"><b>Respondent 1 (Insured):</b> ${esc(c.insured)}</p>
                    <p style="margin:6px 0;font-size:11px"><b>Respondent 2 (Insurer):</b> Smart Claims Insurance Co. Ltd.</p>
                    <hr style="border:none;border-top:1px solid #e2e8f0;margin:10px 0">
                    <p style="margin:6px 0;line-height:1.5">
                      <b>1. Date & Place of Occurrence:</b> On ${TP.fmtDate(c.accDate)} at about 14:30 hours near ${esc(c.city)}, the insured vehicle bearing registration number <mark style="background:#fef08a">${esc(c.vehicle)}</mark> driven by its driver in a rash and negligent manner collided with the victim.
                    </p>
                    <p style="margin:6px 0;line-height:1.5">
                      <b>2. Income & Quantum Claimed:</b> The petitioner was earning ₹35,000 per month as a qualified transport contractor. Total compensation claimed is ₹25,00,000.
                    </p>
                  </div>
                </div>
              </div>

              <div class="doc-viewer-sidebar">
                <b style="font-size:12px;color:var(--text);margin-bottom:8px">Handler Annotations & Notes</b>
                <div style="flex:1;overflow-y:auto" id="annotations-list">
                  <div class="annotation-bubble">
                    <b>Dakshata A A (2026-11-20):</b><br>
                    Disputed monthly income on para 2. Pay slip verification pending from employer.
                  </div>
                  <div class="annotation-bubble">
                    <b>Adv. M. Jayakumar (2026-11-21):</b><br>
                    Highlighted vehicle registration for Section 149 policy condition verification.
                  </div>
                </div>
                <div style="margin-top:8px">
                  <input type="text" id="new-annotation-input" placeholder="Type new annotation…" style="width:100%;font-size:11px;padding:4px 8px;border:1px solid var(--border);border-radius:4px;box-sizing:border-box">
                  <button class="btn sm primary" id="btn-save-annotation" style="width:100%;margin-top:6px">${icon('check', 12)} Save Note</button>
                </div>
              </div>
            </div>
          </section>
        `;
      },

      /* 9. COMMUNICATION (#217, #189) */
      communication: () => `
        <div class="grid g2" style="margin-bottom:18px">
          <!-- Draft & Send Communication (#217) -->
          <section class="card">
            <div class="card-h">
              <div class="grow">
                <h3>Draft Claimant Communication</h3>
                <p>Requirement Letter, Offer Letter, Payment Advice with live preview</p>
              </div>
            </div>

            <div class="form">
              <div class="field">
                <label for="comm-type">Communication Type</label>
                <select id="comm-type" class="select">
                  <option value="Requirement Letter">Requirement Letter (Missing Documents)</option>
                  <option value="Offer Letter">Offer Letter (FastDAR Statutory Offer)</option>
                  <option value="Payment Advice">Payment Advice (Disbursement Notice)</option>
                </select>
              </div>
              <div class="field">
                <label for="comm-channel">Channel</label>
                <select id="comm-channel" class="select">
                  <option value="Registered Post AD & Email">Registered Post AD & Email</option>
                  <option value="Email & SMS">Email & SMS</option>
                  <option value="Speed Post">Speed Post</option>
                  <option value="WhatsApp">WhatsApp</option>
                </select>
              </div>
              <div class="field full">
                <label for="comm-preview-box">Letter Draft Content (Live Preview Before Sending)</label>
                <textarea id="comm-preview-box" rows="5" style="font-family:var(--font-mono, monospace);font-size:12px">SMART CLAIMS INSURANCE CO. LTD.
To: ${c.claimant}
Sub: TP Claim ${c.id} – Notice of Statutory Requirement

Dear Sir/Madam,
With reference to accident dated ${TP.fmtDate(c.accDate)}, please submit: (1) Verified hospital discharge summary, (2) Salary certificate with Form 16, (3) Driving licence extract.

Yours faithfully,
Claims Department</textarea>
              </div>
              <div class="field full" style="display:flex;justify-content:flex-end;gap:8px">
                <button class="btn primary sm" id="btn-send-claimant-comm">${icon('send', 14)} Send Communication</button>
              </div>
            </div>
          </section>

          <!-- Communication History Table (#217) -->
          <section class="card">
            <div class="card-h">
              <div class="grow">
                <h3>Communication History Log</h3>
                <p>Chronological record of official notices, offers, and delivery statuses</p>
              </div>
            </div>

            <div style="max-height:300px;overflow-y:auto;border:1px solid var(--border);border-radius:6px">
              <table>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Date</th>
                    <th>Channel</th>
                    <th>Delivery Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${(c.claimantCommunications || []).map(cc => `
                    <tr>
                      <td><b>${esc(cc.type)}</b></td>
                      <td class="mono">${esc(cc.sentDate)}</td>
                      <td style="font-size:11.5px">${esc(cc.channel)}</td>
                      <td>${TP.chip(cc.status, cc.status === 'Delivered' ? '#10b981' : '#2563eb')}</td>
                      <td><button class="btn sm" data-action="view-comm" data-comm-id="${cc.id}">${icon('eye', 12)} View Copy</button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      `,

      /* 10. CLAIM HISTORY & INTERNAL NOTES (#235) */
      history: () => {
        const tl = TP.timelineOf(c).slice().reverse();
        return `
          <div class="grid g2">
            <!-- Chronological Audit Trail -->
            <section class="card">
              <div class="card-h">
                <div class="grow">
                  <h3>Chronological Claim Lifecycle Timeline</h3>
                  <p>Immutable audit trail of status transitions, approvals, and statutory milestones</p>
                </div>
              </div>
              <div class="timeline" style="max-height:460px;overflow-y:auto">
                ${tl.map(e => `
                  <div class="ev" style="--c:${TP.TONES[TP.STATUS[e.s] ? TP.STATUS[e.s].tone : 'blue']}">
                    <b>${esc(e.text)}</b>
                    <small>${esc(e.actor)} · ${TP.fmtDate(e.t)}</small>
                  </div>
                `).join('')}
              </div>
            </section>

            <!-- Internal Notes (#235) -->
            <section class="card">
              <div class="card-h">
                <div class="grow">
                  <h3>Internal & Legal Privileged Notes</h3>
                  <p>Internal and Restricted visibility notes with role-based restriction</p>
                </div>
              </div>

              <!-- Add note form -->
              <div style="background:var(--surface-2);padding:12px;border-radius:6px;margin-bottom:14px">
                <div class="grid g2" style="margin-bottom:8px">
                  <div class="field">
                    <label for="new-note-cat">Note Category</label>
                    <select id="new-note-cat" class="select">
                      <option value="Legal Counsel Opinion">Legal Counsel Opinion</option>
                      <option value="Investigator Feedback">Investigator Feedback</option>
                      <option value="DoA Review">DoA Review</option>
                      <option value="Reserve Strategy">Reserve Strategy</option>
                      <option value="General Note">General Note</option>
                    </select>
                  </div>
                  <div class="field">
                    <label for="new-note-vis">Visibility</label>
                    <select id="new-note-vis" class="select">
                      <option value="Internal">Internal (All Handlers)</option>
                      <option value="Restricted">Restricted (Legal Privileged)</option>
                    </select>
                  </div>
                </div>
                <textarea id="new-note-text" rows="2" placeholder="Record internal discussion, settlement advice or strategic observation…" style="width:100%;box-sizing:border-box;font-size:12px;padding:6px;border:1px solid var(--border);border-radius:5px"></textarea>
                <div style="display:flex;justify-content:flex-end;margin-top:6px">
                  <button class="btn primary sm" id="btn-submit-internal-note">${icon('plus', 13)} Add Internal Note</button>
                </div>
              </div>

              <!-- Notes list -->
              <div style="max-height:280px;overflow-y:auto;display:flex;flex-direction:column;gap:8px" id="internal-notes-list">
                ${(c.internalNotes || []).map(n => `
                  <div style="border:1px solid var(--border);border-radius:6px;padding:10px;background:var(--surface)">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                      <div style="display:flex;align-items:center;gap:6px">
                        <b>${esc(n.category)}</b>
                        <span class="chip ${n.visibility === 'Restricted' ? 'red' : 'blue'}" style="font-size:10px">${esc(n.visibility)}</span>
                      </div>
                      <span class="mono" style="font-size:11px;color:var(--muted)">${esc(n.date)}</span>
                    </div>
                    <p style="font-size:12px;line-height:1.45;color:var(--text);margin:0 0 4px">${esc(n.text)}</p>
                    <small style="color:var(--muted)">By <b>${esc(n.author)}</b></small>
                  </div>
                `).join('')}
              </div>
            </section>
          </div>
        `;
      },

      /* CLOSURE & REOPEN TAB */
      closure: () => {
        if (!isSettlementOrClosure) {
          return `
            <section class="card" style="padding:48px 24px;text-align:center">
              <div style="font-size:36px;margin-bottom:12px">🔒</div>
              <h3 style="font-size:16px;font-weight:700;color:var(--text);margin:0 0 6px">Not applicable at this stage</h3>
              <p style="color:var(--muted);font-size:13px;max-width:480px;margin:0 auto">Claim closure and reopening actions are only available once the claim reaches the <b>Settlement</b> or <b>Closure</b> stage. Current status: <b>${s.label}</b> (${c.stage || 'Pre-litigation'}).</p>
            </section>
          `;
        }

        const reason = c.selectedClosureReason || 'award';
        const chk = TP.closureChecklistStatus(c);
        const isClosed = c.status === 'closed';

        const renderReasonForm = () => {
          if (reason === 'award') {
            const isPaid = ['paid', 'closed'].includes(c.status) || c.closureAwardChecklist?.fullPayment;
            const isSat = !!c.awardSatisfactionFiled || c.closureAwardChecklist?.awardSatisfaction;
            return `
              <div style="border:1px solid var(--border);border-radius:6px;padding:16px;background:var(--surface);margin-bottom:16px">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                  <div>
                    <h4 style="margin:0;font-size:13.5px;font-weight:700;color:var(--text)">After Award / Settlement Protocol</h4>
                    <p style="margin:2px 0 0;font-size:11.5px;color:var(--muted)">Verified full compensation disbursement and satisfaction memo filed before Tribunal</p>
                  </div>
                  <span class="chip" style="--c:${isPaid && isSat ? '#10b981' : '#f59e0b'}">${isPaid && isSat ? 'Requirements Satisfied' : 'Pending Verification'}</span>
                </div>

                <div class="grid g2" style="gap:14px;margin-bottom:14px">
                  <div style="border:1px solid var(--border);border-radius:6px;padding:12px;background:var(--surface-2)">
                    <div style="font-weight:600;font-size:12.5px;color:var(--text);margin-bottom:8px">1. Payment & Disbursement</div>
                    ${kv([
              ['Disbursement Status', isPaid ? '<b style="color:#10b981">Disbursed / Paid</b>' : '<b style="color:#f59e0b">Disbursement Pending</b>'],
              ['Payee Reference', `<span class="mono">${esc(c.paymentRef || 'PAY/MACT/' + c.id.replace('/', ''))}</span>`],
              ['Total Amount', `₹ ${Number(c.awardAmount || (c.reserve * 0.95)).toFixed(2)} Lakhs`],
              ['Payment Channel', 'Court Escrow Deposit / RTGS']
            ])}
                    <div style="margin-top:10px">
                      <button type="button" class="btn sm" id="btn-toggle-award-payment" style="font-size:12px">${icon('check', 13)} ${isPaid ? 'Mark Payment Pending' : 'Confirm Payment Disbursed'}</button>
                    </div>
                  </div>

                  <div style="border:1px solid var(--border);border-radius:6px;padding:12px;background:var(--surface-2)">
                    <div style="font-weight:600;font-size:12.5px;color:var(--text);margin-bottom:8px">2. Award Satisfaction Memo</div>
                    ${kv([
              ['Satisfaction Status', isSat ? '<b style="color:#10b981">Memo Filed & Recorded</b>' : '<b style="color:#f59e0b">Filing Pending in MACT</b>'],
              ['Memo Filing Date', `<input type="date" id="caward-sat-date" value="${c.awardSatisfactionDate || new Date().toISOString().slice(0, 10)}" style="font-size:12px;padding:2px 6px">`],
              ['Tribunal Memo Copy', `<span class="mono">${esc(c.awardSatisfactionDoc || 'Satisfaction_Memo_' + c.id.replace('/', '_') + '.pdf')}</span>`],
              ['Decree Compliance', isSat ? 'Full satisfaction acknowledged' : 'Awaiting tribunal receipt']
            ])}
                    <div style="margin-top:10px">
                      <button type="button" class="btn sm" id="btn-toggle-award-sat" style="font-size:12px">${icon('check', 13)} ${isSat ? 'Mark Satisfaction Pending' : 'Confirm Satisfaction Filed'}</button>
                    </div>
                  </div>
                </div>
              </div>
            `;
          }

          if (reason === 'withdrawal') {
            const wd = c.withdrawalData || {};
            return `
              <div style="border:1px solid var(--border);border-radius:6px;padding:16px;background:var(--surface);margin-bottom:16px">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                  <div>
                    <h4 style="margin:0;font-size:13.5px;font-weight:700;color:var(--text)">Claim Withdrawal Protocol</h4>
                    <p style="margin:2px 0 0;font-size:11.5px;color:var(--muted)">Record claimant compromise or withdrawal application verified by Tribunal</p>
                  </div>
                  <span class="chip" style="--c:${wd.requested ? '#10b981' : '#2563eb'}">${wd.requested ? 'Withdrawal Recorded' : 'Not Recorded'}</span>
                </div>

                <div class="form" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">
                  <div class="field">
                    <label style="font-size:12px;font-weight:600">Withdrawal Reason</label>
                    <select id="cwith-reason" class="select" style="font-size:12px">
                      <option value="Claimant settled out-of-court directly with insured / driver" ${wd.reason?.includes('settled') ? 'selected' : ''}>Claimant settled out-of-court directly with insured / driver</option>
                      <option value="Claimant unconditionally withdrew petition without liberty" ${wd.reason?.includes('unconditionally') ? 'selected' : ''}>Claimant unconditionally withdrew petition without liberty</option>
                      <option value="Compromise recorded before Lok Adalat / Mediation" ${wd.reason?.includes('Compromise') ? 'selected' : ''}>Compromise recorded before Lok Adalat / Mediation</option>
                      <option value="Duplicate petition withdrawn by claimant counsel" ${wd.reason?.includes('Duplicate') ? 'selected' : ''}>Duplicate petition withdrawn by claimant counsel</option>
                    </select>
                  </div>

                  <div class="field">
                    <label style="font-size:12px;font-weight:600">Withdrawal Date</label>
                    <input type="date" id="cwith-date" value="${wd.requestDate || new Date().toISOString().slice(0, 10)}" style="font-size:12px">
                  </div>

                  <div class="field full">
                    <label style="font-size:12px;font-weight:600">Supporting Proof Document</label>
                    <div style="display:flex;align-items:center;gap:10px">
                      <input type="file" id="cwith-proof-file" style="font-size:12px;flex:1">
                      <span class="mono" style="font-size:11.5px;color:var(--text-2)">${esc(wd.proofDoc || 'Withdrawal_Memo_Copy.pdf')}</span>
                    </div>
                  </div>
                </div>

                <button type="button" class="btn sm" id="btn-save-withdrawal-data">${icon('save', 13)} Save Withdrawal Record</button>
              </div>
            `;
          }

          if (reason === 'dismissed') {
            const dd = c.dismissalData || {};
            const dDateStr = dd.dismissalDate || new Date().toISOString().slice(0, 10);
            const dDateObj = new Date(dDateStr);
            const limDateObj = TP.addDays(dDateObj, dd.appealPeriodDays || 90);
            const isLimExpired = limDateObj <= TP.today;

            return `
              <div style="border:1px solid var(--border);border-radius:6px;padding:16px;background:var(--surface);margin-bottom:16px">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                  <div>
                    <h4 style="margin:0;font-size:13.5px;font-weight:700;color:var(--text)">Dismissed Petition Protocol</h4>
                    <p style="margin:2px 0 0;font-size:11.5px;color:var(--muted)">Order details, dismissal type, and statutory appeal period calculation</p>
                  </div>
                  <span class="chip" style="--c:${isLimExpired ? '#10b981' : '#f59e0b'}">${isLimExpired ? 'Limitation Expired (Closure Permitted)' : 'Appeal Window Active'}</span>
                </div>

                <div class="form" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">
                  <div class="field">
                    <label style="font-size:12px;font-weight:600">Dismissal Order Reference</label>
                    <input type="text" id="cdism-order-ref" value="${esc(dd.orderRef || 'DISM/MACT/' + c.id.replace('/', ''))}" placeholder="e.g. DISM/MACT/2026/042" style="font-size:12px">
                  </div>

                  <div class="field">
                    <label style="font-size:12px;font-weight:600">Dismissal Order Date</label>
                    <input type="date" id="cdism-date" value="${dDateStr}" style="font-size:12px">
                  </div>

                  <div class="field">
                    <label style="font-size:12px;font-weight:600">Dismissal Type</label>
                    <select id="cdism-type" class="select" style="font-size:12px">
                      <option value="default" ${dd.dismissalType !== 'merit' ? 'selected' : ''}>Dismissed for default (non-prosecution)</option>
                      <option value="merit" ${dd.dismissalType === 'merit' ? 'selected' : ''}>Dismissed on merits</option>
                    </select>
                  </div>

                  <div class="field">
                    <label style="font-size:12px;font-weight:600">Statutory Appeal Limitation (90 Days)</label>
                    <div style="padding:7px 10px;background:var(--surface-2);border:1px solid var(--border);border-radius:6px;font-size:12px">
                      <b>End Date:</b> <span class="mono">${TP.fmtDate(limDateObj)}</span> · 
                      <b style="color:${isLimExpired ? '#10b981' : '#f59e0b'}">${isLimExpired ? 'Limitation Expired' : 'Appeal Period Open'}</b>
                    </div>
                  </div>
                </div>

                <button type="button" class="btn sm" id="btn-save-dismissal-data">${icon('save', 13)} Save Dismissal Record</button>
              </div>
            `;
          }

          if (reason === 'non_receipt') {
            const nr = c.closureNonReceipt || {};
            return `
              <div style="border:1px solid var(--border);border-radius:6px;padding:16px;background:var(--surface);margin-bottom:16px">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                  <div>
                    <h4 style="margin:0;font-size:13.5px;font-weight:700;color:var(--text)">Non-Receipt of Requirements Protocol</h4>
                    <p style="margin:2px 0 0;font-size:11.5px;color:var(--muted)">Three-stage reminder cycle dispatched over minimum 45 statutory days</p>
                  </div>
                  <span class="chip" style="--c:${nr.cycleCompleted ? '#10b981' : '#f59e0b'}">${nr.cycleCompleted ? '3-Stage Reminders Completed' : 'Cycle In-Progress'}</span>
                </div>

                <div class="grid g3" style="gap:10px;margin-bottom:12px">
                  <div style="padding:10px;border:1px solid var(--border);border-radius:6px;background:var(--surface-2)">
                    <div style="font-weight:600;font-size:12px">1st Reminder (Day 15)</div>
                    <div style="font-size:11px;color:var(--muted)">Registered Post + SMS</div>
                    <span class="chip green" style="font-size:10px;margin-top:6px">Dispatched</span>
                  </div>
                  <div style="padding:10px;border:1px solid var(--border);border-radius:6px;background:var(--surface-2)">
                    <div style="font-weight:600;font-size:12px">2nd Reminder (Day 30)</div>
                    <div style="font-size:11px;color:var(--muted)">Registered Post + Email</div>
                    <span class="chip green" style="font-size:10px;margin-top:6px">Dispatched</span>
                  </div>
                  <div style="padding:10px;border:1px solid var(--border);border-radius:6px;background:var(--surface-2)">
                    <div style="font-weight:600;font-size:12px">Final Statutory Notice (Day 45)</div>
                    <div style="font-size:11px;color:var(--muted)">Speed Post AD</div>
                    <span class="chip ${nr.cycleCompleted ? 'green' : 'amber'}" style="font-size:10px;margin-top:6px">${nr.cycleCompleted ? 'Delivered' : 'Pending'}</span>
                  </div>
                </div>

                <div style="font-size:12px;color:var(--text-2);margin-bottom:12px">
                  <b>Pending Requirements:</b> Original Medical Bills, Salary Slip Form 16, Valid DL Badge Extract
                </div>

                <button type="button" class="btn sm" id="btn-toggle-nonreceipt-cycle">${icon('refresh', 13)} ${nr.cycleCompleted ? 'Reset Cycle' : 'Confirm 3-Stage Reminder Cycle Completed'}</button>
              </div>
            `;
          }
        };

        return `
          <!-- Closure Header & Reason Select -->
          <div class="card" style="margin-bottom:18px">
            <div class="card-h" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
              <div>
                <h3 style="margin:0;font-size:14px;display:flex;align-items:center;gap:8px">
                  ${icon('shieldCheck', 16)} Claim Closure Management
                </h3>
                <p style="margin:2px 0 0;font-size:12px;color:var(--muted)">Select judicial or administrative closure reason to view and execute specific statutory procedures</p>
              </div>
              <div style="display:flex;align-items:center;gap:8px">
                <label for="sel-closure-reason" style="font-size:12px;font-weight:600;color:var(--text);margin:0">Closure Reason:</label>
                <select id="sel-closure-reason" class="select sm" style="font-weight:600;min-width:230px">
                  <option value="award" ${reason === 'award' ? 'selected' : ''}>After award / settlement</option>
                  <option value="withdrawal" ${reason === 'withdrawal' ? 'selected' : ''}>After withdrawal</option>
                  <option value="dismissed" ${reason === 'dismissed' ? 'selected' : ''}>Dismissed petition</option>
                  <option value="non_receipt" ${reason === 'non_receipt' ? 'selected' : ''}>Non-receipt of requirements</option>
                </select>
              </div>
            </div>

            <div style="padding:16px">
              ${renderReasonForm()}

              <!-- Closure Checklist -->
              <div style="border:1px solid var(--border);border-radius:6px;padding:16px;background:var(--surface-2);margin-bottom:16px">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                  <div>
                    <h4 style="margin:0;font-size:13px;font-weight:700;color:var(--text)">Closure Prerequisites Checklist</h4>
                    <p style="margin:2px 0 0;font-size:11.5px;color:var(--muted)">All 5 statutory prerequisites must be satisfied before executing claim closure</p>
                  </div>
                  <span class="chip" style="--c:${chk.canClose ? '#10b981' : '#ef4444'}">
                    ${chk.canClose ? 'All 5 Checkpoints Cleared' : `${chk.blockers.length} Blocker(s) Open`}
                  </span>
                </div>

                <div class="grid g5" style="gap:8px;margin-bottom:12px">
                  ${chk.items.map((it, idx) => `
                    <div style="padding:10px;border-radius:6px;border:1px solid var(--border);background:var(--surface)">
                      <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;margin-bottom:4px">${idx + 1}. ${esc(it.name)}</div>
                      <div style="display:flex;align-items:center;gap:6px">
                        <span class="chip ${it.open ? 'red' : 'green'}" style="font-size:10px;padding:1px 6px">
                          ${it.open ? 'Open Blocker' : 'Satisfied'}
                        </span>
                      </div>
                    </div>
                  `).join('')}
                </div>

                ${!chk.canClose ? `
                  <div style="background:rgba(239,68,68,0.08);border:1px solid #ef4444;border-radius:6px;padding:10px 14px;color:#ef4444;font-size:12px;margin-bottom:12px">
                    <b>Closure Disabled – The following blocking item(s) are open:</b>
                    <ul style="margin:4px 0 0;padding-left:18px">
                      ${chk.blockers.map(b => `<li>${esc(b)}</li>`).join('')}
                    </ul>
                  </div>
                ` : `
                  <div style="background:rgba(16,185,129,0.08);border:1px solid #10b981;border-radius:6px;padding:8px 12px;color:#059669;font-size:12px;margin-bottom:12px">
                    ✓ All statutory prerequisites verified. Claim is fully cleared for closure and reserve liquidation to nil.
                  </div>
                `}

                <!-- Approval & Execution Controls -->
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;padding-top:8px;border-top:1px solid var(--border)">
                  <div style="display:flex;align-items:center;gap:8px">
                    <span style="font-size:12px;color:var(--muted)">Approval Status:</span>
                    <span class="chip ${c.closureApprovalStatus === 'Approved' ? 'green' : c.closureApprovalStatus === 'Pending Approval' ? 'amber' : 'gray'}">
                      ${esc(c.closureApprovalStatus || 'Not Requested')}
                    </span>
                    ${c.closureApprovalStatus !== 'Approved' && !isClosed ? `
                      <button type="button" class="btn sm" id="btn-send-closure-approval" ${c.closureApprovalStatus === 'Pending Approval' ? 'disabled' : ''}>
                        ${icon('send', 13)} ${c.closureApprovalStatus === 'Pending Approval' ? 'Sent for Approval' : 'Send for Approval'}
                      </button>
                    ` : ''}
                  </div>

                  <div>
                    <button type="button" class="btn primary sm" id="btn-execute-closure-tab" ${(!chk.canClose || isClosed) ? 'disabled title="Cannot close: Resolve open blockers above"' : ''}>
                      ${icon('lock', 13)} Close Claim & Release Reserve to Nil
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- REOPEN SECTION (CLOSED CLAIMS ONLY) -->
          ${isClosed ? `
            <div class="card" style="border:1px solid #d97706;margin-bottom:18px">
              <div class="card-h" style="background:rgba(217,119,6,0.05);display:flex;justify-content:space-between;align-items:center">
                <div>
                  <h3 style="margin:0;font-size:14px;color:#d97706;display:flex;align-items:center;gap:8px">
                    ${icon('refresh', 16)} Reopen Closed Claim (${c.id})
                  </h3>
                  <p style="margin:2px 0 0;font-size:11.5px;color:var(--muted)">Reopen archived claim file upon receipt of fresh legal proceedings or court restoration; re-creates reserve</p>
                </div>
                <span class="chip amber">Claim Closed · Eligible for Reopen</span>
              </div>

              <div style="padding:16px">
                <div class="form" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px">
                  <div class="field">
                    <label style="font-size:12px;font-weight:600">Reopen Reason <span style="color:#ef4444">*</span></label>
                    <select id="tab-reopen-reason" class="select" style="font-size:12px">
                      <option value="Fresh MACT petition">Fresh MACT petition</option>
                      <option value="Restoration of Dismissed Case">Restoration of Dismissed Case</option>
                      <option value="Appellate Court Remand / Outcome">Appellate Court Remand / Outcome</option>
                      <option value="Execution Proceedings Filed">Execution Proceedings Filed</option>
                      <option value="Recovery Action Initiated">Recovery Action Initiated</option>
                    </select>
                  </div>

                  <div class="field">
                    <label style="font-size:12px;font-weight:600">Re-created Reserve Amount (₹ Lakhs) <span style="color:#ef4444">*</span></label>
                    <input type="number" step="0.5" id="tab-reopen-reserve" value="${c.prevReserve || 10.0}" style="font-size:12px">
                  </div>

                  <div class="field full">
                    <label style="font-size:12px;font-weight:600">Judicial Basis & Remarks</label>
                    <textarea id="tab-reopen-remarks" rows="2" style="font-size:12px" placeholder="Enter decree, restoration notice or appellate order reference..."></textarea>
                  </div>
                </div>

                <div style="display:flex;justify-content:flex-end">
                  <button type="button" class="btn sm primary" id="btn-execute-tab-reopen" style="background:#d97706;border-color:#d97706">
                    ${icon('refresh', 13)} Reopen Claim & Re-create Reserve
                  </button>
                </div>
              </div>
            </div>
          ` : ''}
        `;
      }
    };

    /* ============================================================
       PAGE HTML SHELL (#245)
       ============================================================ */
    const html = `
      <div class="claim-360-container" id="claim-360-container">
        <!-- Compact Top Region (Header, Summary, Action Bar) -->
        <div class="claim-360-sticky-header" id="claim-360-sticky-header">
          <!-- Compact Claim Summary Grid (#245) -->
          <div class="claim-summary-grid">
            <div class="claim-summary-item">
              <span class="claim-summary-lbl">Claim Number</span>
              <span class="claim-summary-val" style="color:var(--primary)">${c.id}</span>
            </div>
            <div class="claim-summary-item">
              <span class="claim-summary-lbl">Claim Status</span>
              <span class="claim-summary-val">${TP.statusChip(c.status)}</span>
            </div>
            <div class="claim-summary-item">
              <span class="claim-summary-lbl">Claim Type</span>
              <span class="claim-summary-val">${esc(c.type)}</span>
            </div>
            <div class="claim-summary-item">
              <span class="claim-summary-lbl">Accident Date</span>
              <span class="claim-summary-val mono">${TP.fmtDate(c.accDate)}</span>
            </div>
            <div class="claim-summary-item">
              <span class="claim-summary-lbl">Policy Number</span>
              <span class="claim-summary-val mono">${esc(c.policy)}</span>
            </div>
            <div class="claim-summary-item">
              <span class="claim-summary-lbl">Vehicle Registration</span>
              <span class="claim-summary-val mono">${esc(c.vehicle)}</span>
            </div>
            <div class="claim-summary-item">
              <span class="claim-summary-lbl">Claimant Name</span>
              <span class="claim-summary-val">${esc(c.claimant)}</span>
            </div>
            <div class="claim-summary-item">
              <span class="claim-summary-lbl">Current Stage</span>
              <span class="claim-summary-val"><span class="chip" style="--c:#2563eb">${esc(c.stage)}</span></span>
            </div>
          </div>

          <!-- Compact Action Bar -->
          <div class="claim-head">
            <div style="flex:1;min-width:240px">
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                <span class="chip lg dot" style="--c:${TP.TONES[s.tone]}">${s.label}</span>
                ${TP.prioChip(c.priority)}
                ${sla.state !== 'na' ? TP.slaChip(c, p.slug) : ''}
                ${c.onHold ? '<span class="chip amber" style="--c:#f59e0b">● On Hold</span>' : ''}
                ${c.fraudReferral.active ? '<span class="chip red" style="--c:#ef4444">Fraud Red Flag</span>' : ''}
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center" id="acts">
              ${can ? s.next.map((n, i) => {
      if (n === 'liability_assessment' || n === 'quantum_assessment') {
        const invConfirmed = c.investigatorAppointment && c.investigatorAppointment.confirmed;
        if (!invConfirmed) {
          return `<button class="btn sm" disabled title="Blocked: Investigator appointment must be confirmed before liability/quantum assessment (#110)" style="opacity:0.6;cursor:not-allowed">${icon('lock', 12)} ${TP.STATUS[n].label} <span style="font-size:10px;margin-left:4px">(Investigator appointment unconfirmed)</span></button>`;
        }
      }
      if (n === 'repudiated') {
        return `<button class="btn sm" data-act="raise-denial" style="color:#ef4444;border-color:#ef4444">${icon('alert', 12)} Raise denial</button>`;
      }
      if (n === 'closed') {
        return `<button class="btn sm" data-act="close-claim-modal" style="color:#10b981;border-color:#10b981">${icon('checkCircle', 12)} Close Claim</button>`;
      }
      if (n === 'reopened') {
        return `<button class="btn sm" data-act="reopen-claim-modal" style="color:#8b5cf6;border-color:#8b5cf6">${icon('undo', 12)} Reopen Claim</button>`;
      }
      return `<button class="btn sm ${i === 0 ? 'primary' : ''}" data-next="${n}">${i === 0 ? icon('arrowRight', 14) : ''} ${TP.STATUS[n].label}</button>`;
    }).join('') : `<span class="chip" style="--c:#64748b;display:inline-flex;align-items:center;gap:4px">${icon('lock', 12)} Owned by ${TP.statusOwner(c.status)}</span>`}

              ${c.status === 'pending_approval' && (p.slug === 'claims_approver' || p.slug === 'claims_manager') ? `
                <button class="btn sm" data-act="approve-denial" style="color:#ef4444;border-color:#ef4444">${icon('check', 12)} Approve Repudiation</button>
                <button class="btn sm primary" data-act="approve-offer">${icon('check', 12)} Approve Settlement Offer</button>
              ` : ''}

              <!-- More Actions Header Dropdown (#46, #48, #187-#198) -->
              <div style="position:relative;display:inline-block" id="more-actions-wrap">
                <button class="btn sm" id="btn-more-actions" style="display:inline-flex;align-items:center;gap:4px">
                  More actions ${icon('chevronDown', 12)}
                </button>
                <div class="menu" id="more-actions-menu" style="display:none;position:absolute;top:calc(100% + 4px);right:0;width:250px;z-index:1000;background:var(--surface);border:1px solid var(--border);border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,0.15);padding:6px">
                  <button class="btn sub" data-action="more-hold" style="width:100%;text-align:left;justify-content:flex-start;font-size:12px;padding:6px 10px">${icon('clock', 13)} Hold / Pend</button>
                  <button class="btn sub" data-action="more-reassign" style="width:100%;text-align:left;justify-content:flex-start;font-size:12px;padding:6px 10px">${icon('refresh', 13)} Request Reassignment</button>
                  <button class="btn sub" data-action="more-denial" style="width:100%;text-align:left;justify-content:flex-start;font-size:12px;padding:6px 10px;color:#ef4444">${icon('alert', 13)} Raise Denial</button>
                  ${['intimated', 'nbnr'].includes(c.status) ? `<button class="btn sub" data-action="more-withdraw" style="width:100%;text-align:left;justify-content:flex-start;font-size:12px;padding:6px 10px">${icon('x', 13)} Withdraw Intimation</button>` : ''}
                  <button class="btn sub" data-action="more-dismissal" style="width:100%;text-align:left;justify-content:flex-start;font-size:12px;padding:6px 10px">${icon('file', 13)} Record Withdrawal / Dismissal</button>
                  <button class="btn sub" data-action="more-close" style="width:100%;text-align:left;justify-content:flex-start;font-size:12px;padding:6px 10px;color:#10b981">${icon('checkCircle', 13)} Close Claim</button>
                  <button class="btn sub" data-action="more-reminder" style="width:100%;text-align:left;justify-content:flex-start;font-size:12px;padding:6px 10px">${icon('mail', 13)} Send Reminder for Requirements</button>
                  ${['closed', 'repudiated'].includes(c.status) ? `<button class="btn sub" data-action="more-reopen" style="width:100%;text-align:left;justify-content:flex-start;font-size:12px;padding:6px 10px;color:#8b5cf6">${icon('undo', 13)} Reopen Claim</button>` : ''}
                  <button class="btn sub" data-action="more-task" style="width:100%;text-align:left;justify-content:flex-start;font-size:12px;padding:6px 10px">${icon('calendar', 13)} Add Task / Diary</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Claim 360 Workspace: Left Stepper + Right Details -->
        <div class="claim-360-workspace" id="claim-360-workspace">
          <!-- Left Side: Vertical 10-Stage Claim Lifecycle Stepper -->
          <aside class="claim-lifecycle-aside" id="claim-lifecycle-aside">
            <div class="lifecycle-aside-header">
              <span class="lifecycle-aside-title">Claim Lifecycle</span>
              <span class="lifecycle-stage-badge">${activeStageIdx + 1} of 10</span>
            </div>
            <div class="vertical-stepper">
              ${STAGES_10.map((st, i) => {
      const isDone = i < activeStageIdx;
      const isCur = i === activeStageIdx;
      const cls = isDone ? 'done' : isCur ? 'cur' : 'pending';
      return `
                  <div class="vstep-node ${cls}" data-stage-idx="${i}" title="Stage ${i + 1}: ${st.label} (${isDone ? 'Completed' : isCur ? 'Active Stage' : 'Pending'})">
                    <div class="vstep-indicator-col">
                      <span class="vstep-dot">
                        ${isDone ? icon('check', 10) : (i + 1)}
                      </span>
                      ${i < STAGES_10.length - 1 ? `<span class="vstep-connector ${isDone ? 'done' : ''}"></span>` : ''}
                    </div>
                    <div class="vstep-label-col">
                      <span class="vstep-label">${st.label}</span>
                      ${isCur ? `<span class="vstep-badge">Active</span>` : ''}
                    </div>
                  </div>
                `;
    }).join('')}
            </div>
          </aside>

          <!-- Right Side: Claim Details (Tabs + Scrollable Pane) -->
          <div class="claim-details-wrapper" id="claim-details-wrapper">
            <!-- 10 Horizontal Tabs (#245) -->
            <div class="ctabs" id="ctabs">
              ${tabs.map(t => `<button class="ctab ${tab === t[0] ? 'on' : ''}" data-t="${t[0]}">${t[1]}</button>`).join('')}
            </div>

            <!-- Active Tab Scrollable Content Pane -->
            <div class="claim-360-scroll-body" id="claim-360-scroll-body">
              <div id="pane">${(panes[tab] || panes.overview)()}</div>
            </div>
          </div>
        </div>
      </div>
    `;

    /* ============================================================
       INTERACTIVE EVENT BINDINGS
       ============================================================ */
    const after = (root) => {
      const updateClaim360ScrollHeight = () => {
        const container = root.querySelector('#claim-360-container');
        const stickyHeader = root.querySelector('#claim-360-sticky-header');
        const workspace = root.querySelector('#claim-360-workspace');
        const scrollBody = root.querySelector('#claim-360-scroll-body');
        const aside = root.querySelector('#claim-lifecycle-aside');
        const ctabs = root.querySelector('#ctabs');
        if (!container || !stickyHeader || !scrollBody) return;

        const topbar = document.querySelector('.topbar');
        const topbarH = topbar ? topbar.offsetHeight : 50;
        const availH = Math.max(350, window.innerHeight - topbarH - 22);
        container.style.height = availH + 'px';
        container.style.maxHeight = availH + 'px';

        const headerH = stickyHeader.offsetHeight;
        const workH = Math.max(250, availH - headerH);
        if (workspace) {
          workspace.style.height = workH + 'px';
          workspace.style.maxHeight = workH + 'px';
        }
        if (aside) {
          aside.style.maxHeight = workH + 'px';
        }

        const ctabsH = ctabs ? ctabs.offsetHeight + 8 : 40;
        const scrollH = Math.max(150, workH - ctabsH);
        scrollBody.style.height = scrollH + 'px';
        scrollBody.style.maxHeight = scrollH + 'px';
      };

      const resetScrollAndLayout = () => {
        const sb = root.querySelector('#claim-360-scroll-body');
        if (sb) sb.scrollTop = 0;
        updateClaim360ScrollHeight();
      };

      const bind = () => {
        // Tab click handling
        root.querySelectorAll('.ctab').forEach(btn => {
          btn.onclick = () => {
            tab = btn.dataset.t;
            root.querySelectorAll('.ctab').forEach(b => b.classList.toggle('on', b === btn));
            root.querySelector('#pane').innerHTML = (panes[tab] || panes.overview)();
            bind();
            resetScrollAndLayout();
          };
        });

        // Vertical Stepper click handling (jump to stage-relevant tab)
        root.querySelectorAll('.vstep-node').forEach(node => {
          node.onclick = () => {
            const idx = parseInt(node.dataset.stageIdx, 10);
            const stageTabs = ['overview', 'policy', 'investigation', 'liability', 'legal', 'award', 'legal', 'settlement', 'recovery', 'overview'];
            const targetTab = stageTabs[idx] || 'overview';
            tab = targetTab;
            root.querySelectorAll('.ctab').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
            root.querySelector('#pane').innerHTML = (panes[tab] || panes.overview)();
            bind();
            resetScrollAndLayout();
          };
        });

        // Quick Jump Tab buttons
        root.querySelectorAll('[data-jump-tab]').forEach(btn => {
          btn.onclick = () => {
            tab = btn.dataset.jumpTab;
            root.querySelectorAll('.ctab').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
            root.querySelector('#pane').innerHTML = (panes[tab] || panes.overview)();
            bind();
            resetScrollAndLayout();
          };
        });

        // Collapsible Closure Module Toggle
        const toggleClosure = root.querySelector('#toggle-closure-module');
        const closureBody = root.querySelector('#closure-module-body');
        const closureArrow = root.querySelector('#closure-arrow');
        if (toggleClosure && closureBody) {
          toggleClosure.onclick = () => {
            const isHidden = closureBody.style.display === 'none';
            closureBody.style.display = isHidden ? 'block' : 'none';
            if (closureArrow) closureArrow.style.transform = isHidden ? 'rotate(180deg)' : '';
          };
        }

        // Advance Claim Status buttons
        root.querySelectorAll('[data-next]').forEach(btn => {
          btn.onclick = () => {
            const nextStatus = btn.dataset.next;
            TP.setStatus(c, nextStatus, p.name);
            TP.toast(c.id + ' moved to ' + TP.STATUS[nextStatus].label, 'check');
            TP.route();
          };
        });

        // More Actions Header Dropdown Toggle
        const btnMore = root.querySelector('#btn-more-actions');
        const menuMore = root.querySelector('#more-actions-menu');
        if (btnMore && menuMore) {
          btnMore.onclick = (e) => {
            e.stopPropagation();
            menuMore.style.display = menuMore.style.display === 'none' ? 'block' : 'none';
          };
          document.addEventListener('click', () => { if (menuMore) menuMore.style.display = 'none'; }, { once: false });
        }

        // More Actions - Hold / Pend (#227)
        const btnMoreHold = root.querySelector('[data-action="more-hold"]');
        if (btnMoreHold) {
          btnMoreHold.onclick = () => {
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#f59e0b">${icon('clock', 18)}</div>
                <h3>Hold / Pend Claim (${c.id})</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Hold Reason <span style="color:#ef4444">*</span></label>
                    <select id="mhold-reason">
                      <option value="Awaiting Police FIR / DAR copy">Awaiting Police FIR / DAR copy</option>
                      <option value="Hospital treatment ongoing (injury extent unquantified)">Hospital treatment ongoing</option>
                      <option value="DL / Insurance coverage under investigation">DL / Insurance coverage investigation</option>
                      <option value="Court summons awaiting listing">Court summons awaiting listing</option>
                      <option value="Legal opinion awaited">Legal opinion awaited</option>
                    </select>
                  </div>
                  <div class="field">
                    <label>Review Date <span style="color:#ef4444">*</span></label>
                    <input type="date" id="mhold-date" value="${new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)}">
                  </div>
                  <div class="field full">
                    <label>Specific Remarks</label>
                    <textarea id="mhold-remarks" rows="2" placeholder="Record reason for holding the claim…"></textarea>
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-submit-hold" style="background:#f59e0b;border-color:#f59e0b">${icon('check', 14)} Place On Hold</button>
              </div>
            `);
            const submitHold = document.getElementById('btn-submit-hold');
            if (submitHold) {
              submitHold.onclick = () => {
                c.onHold = true;
                c.holdReason = document.getElementById('mhold-reason').value;
                c.holdReviewDate = document.getElementById('mhold-date').value;
                TP.closeAll();
                TP.toast('Claim ' + c.id + ' placed on hold until ' + c.holdReviewDate, 'alert');
                TP.route();
              };
            }
          };
        }

        // More Actions - Request Reassignment (#46, #48)
        const btnMoreReassign = root.querySelector('[data-action="more-reassign"]');
        if (btnMoreReassign) {
          btnMoreReassign.onclick = () => {
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#2563eb">${icon('refresh', 18)}</div>
                <h3>Request Claim Reassignment</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Currently Assigned Handler</label>
                    <input type="text" readonly value="${esc(c.handler)}" style="background:var(--surface-2)">
                  </div>
                  <div class="field">
                    <label>Reassign To Handler <span style="color:#ef4444">*</span></label>
                    <select id="mreassign-to">
                      ${TP.HANDLERS.filter(h => h !== c.handler).map(h => `<option value="${h}">${h}</option>`).join('')}
                    </select>
                  </div>
                  <div class="field full">
                    <label>Reassignment Reason <span style="color:#ef4444">*</span></label>
                    <select id="mreassign-reason">
                      <option value="Workload balancing">Workload balancing</option>
                      <option value="Handler on leave / inactive">Handler on leave / inactive</option>
                      <option value="Jurisdiction change / transfer">Jurisdiction change / transfer</option>
                      <option value="High exposure / complex escalation">High exposure / complex escalation</option>
                    </select>
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-submit-reassign">${icon('check', 14)} Confirm Reassignment</button>
              </div>
            `);
            const submitReassign = document.getElementById('btn-submit-reassign');
            if (submitReassign) {
              submitReassign.onclick = () => {
                const newH = document.getElementById('mreassign-to').value;
                const reas = document.getElementById('mreassign-reason').value;
                c.handler = newH;
                TP.closeAll();
                TP.toast('Claim ' + c.id + ' reassigned to ' + newH + ' (' + reas + ')', 'check');
                TP.route();
              };
            }
          };
        }

        // Raise Denial / Repudiation (#187, #188)
        const openDenialModal = () => {
          TP.openModal(`
            <div class="modal-h">
              <div class="ico-tile" style="--c:#ef4444">${icon('alert', 18)}</div>
              <h3>Raise Denial of Liability</h3>
              <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
            </div>
            <div class="modal-b">
              <div class="form">
                <div class="field">
                  <label>Denial Grounds / Reason <span style="color:#ef4444">*</span></label>
                  <select id="mdenial-reason">
                    <option value="No valid policy">No valid policy</option>
                    <option value="Vehicle not insured with us">Vehicle not insured with us</option>
                    <option value="Vehicle not involved">Vehicle not involved</option>
                    <option value="Fake claim">Fake claim</option>
                  </select>
                </div>
                <div class="field">
                  <label>Applicable Policy Clause <span style="color:#ef4444">*</span></label>
                  <input type="text" id="mdenial-clause" value="Section II - Liability to Third Parties, Clause 3(b)">
                </div>
                <div class="field full">
                  <label>Detailed Investigation Comments & Justification <span style="color:#ef4444">*</span></label>
                  <textarea id="mdenial-comments" rows="3" placeholder="State specific evidence, IO findings or PAS policy exclusions supporting denial…"></textarea>
                </div>
              </div>
            </div>
            <div class="modal-f">
              <button class="btn" data-act="close">Cancel</button>
              <button class="btn primary" id="btn-submit-denial" style="background:#ef4444;border-color:#ef4444">
                ${icon('send', 14)} Submit for Approval (Pending Approval)
              </button>
            </div>
          `);
          const submitDenial = document.getElementById('btn-submit-denial');
          if (submitDenial) {
            submitDenial.onclick = () => {
              const reason = document.getElementById('mdenial-reason').value;
              const clause = (document.getElementById('mdenial-clause').value || '').trim();
              const comments = (document.getElementById('mdenial-comments').value || '').trim() || 'Denial recommendation based on policy terms.';
              c.denialDetails = { reason, clause, comments, by: p.name, date: new Date().toISOString().slice(0, 10) };
              TP.setStatus(c, 'pending_approval', p.name, 'Denial raised: ' + reason + ' - awaiting sign-off');
              TP.closeAll();
              TP.toast('Denial raised (' + reason + ') and moved to Pending Approval for DoA sign-off', 'alert');
              TP.route();
            };
          }
        };
        root.querySelectorAll('[data-act="raise-denial"], [data-action="more-denial"]').forEach(btn => {
          btn.onclick = openDenialModal;
        });

        // Approver signs off on denial or offer
        const btnApproveDenial = root.querySelector('[data-act="approve-denial"]');
        if (btnApproveDenial) {
          btnApproveDenial.onclick = () => {
            TP.setStatus(c, 'repudiated', p.name, 'Repudiation approved by Claims Approver: ' + (c.denialDetails ? c.denialDetails.reason : 'Policy exclusion'));
            TP.toast('Claim ' + c.id + ' repudiation officially approved and finalized', 'check');
            TP.route();
          };
        }
        const btnApproveOffer = root.querySelector('[data-act="approve-offer"]');
        if (btnApproveOffer) {
          btnApproveOffer.onclick = () => {
            TP.setStatus(c, 'offer_made', p.name, 'Settlement offer approved by Claims Approver');
            TP.toast('Settlement offer approved for ' + c.id, 'check');
            TP.route();
          };
        }

        // More Actions - Withdraw Intimation (#35)
        const btnMoreWithdraw = root.querySelector('[data-action="more-withdraw"]');
        if (btnMoreWithdraw) {
          btnMoreWithdraw.onclick = () => {
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#ef4444">${icon('x', 18)}</div>
                <h3>Withdraw Intimation (${c.id})</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field full">
                    <label>Withdrawal Reason <span style="color:#ef4444">*</span></label>
                    <select id="mwith-reason">
                      <option value="Duplicate intimation created in error">Duplicate intimation created in error</option>
                      <option value="Caller withdrew intimation (no TP damage)">Caller withdrew intimation (no TP damage)</option>
                      <option value="Own Damage only, TP not involved">Own Damage only, TP not involved</option>
                    </select>
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-submit-withdraw-int" style="background:#ef4444;border-color:#ef4444">Confirm Withdrawal</button>
              </div>
            `);
            const sub = document.getElementById('btn-submit-withdraw-int');
            if (sub) {
              sub.onclick = () => {
                const reas = document.getElementById('mwith-reason').value;
                TP.setStatus(c, 'closed', p.name, 'Intimation withdrawn: ' + reas);
                c.reserve = 0;
                TP.closeAll();
                TP.toast('Intimation withdrawn and claim closed', 'check');
                TP.route();
              };
            }
          };
        }

        // More Actions - Record Withdrawal / Dismissal (#191, #192)
        const btnMoreDismissal = root.querySelector('[data-action="more-dismissal"]');
        if (btnMoreDismissal) {
          btnMoreDismissal.onclick = () => {
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#2563eb">${icon('file', 18)}</div>
                <h3>Record Tribunal Withdrawal / Dismissal</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Dismissal / Withdrawal Type</label>
                    <select id="mdism-type">
                      <option value="Dismissal for Default (s.166)">Dismissal for Default (Non-prosecution)</option>
                      <option value="Dismissal on Merits">Dismissal on Merits</option>
                      <option value="Claimant Unconditional Withdrawal">Claimant Unconditional Withdrawal</option>
                    </select>
                  </div>
                  <div class="field">
                    <label>Order Date</label>
                    <input type="date" id="mdism-date" value="${new Date().toISOString().slice(0, 10)}">
                  </div>
                  <div class="field full">
                    <label>Certified Copy Upload</label>
                    <input type="file" id="mdism-file">
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-submit-dismissal">${icon('check', 14)} Record Order</button>
              </div>
            `);
            const sub = document.getElementById('btn-submit-dismissal');
            if (sub) {
              sub.onclick = () => {
                const dt = document.getElementById('mdism-type').value;
                TP.closeAll();
                TP.toast('Recorded ' + dt + ' for claim ' + c.id, 'check');
              };
            }
          };
        }

        // Close Claim Modal (#193-#197)
        const openCloseClaimModal = () => {
          const chk = TP.closureChecklistStatus(c);
          TP.openModal(`
            <div class="modal-h">
              <div class="ico-tile" style="--c:#10b981">${icon('checkCircle', 18)}</div>
              <h3>Execute Claim Closure</h3>
              <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
            </div>
            <div class="modal-b">
              ${!chk.canClose ? `
                <div style="margin-bottom:14px;padding:12px;background:rgba(239,68,68,0.08);border:1px solid #ef4444;border-radius:6px">
                  <b style="color:#ef4444;font-size:12.5px">${icon('alert', 14)} Closure Blocked: The following tracks are open</b>
                  <div style="font-size:12px;color:var(--text);margin-top:6px;line-height:1.5">
                    ${chk.blockers.map(b => '• ' + b).join('<br>')}
                  </div>
                </div>
              ` : `
                <div style="margin-bottom:14px;padding:10px 12px;background:rgba(16,185,129,0.08);border:1px solid #10b981;border-radius:6px;color:#047857;font-size:12px">
                  <b>✓ Checklist Satisfied:</b> All statutory and operational tracks are completed.
                </div>
              `}
              <div class="form">
                <div class="field full">
                  <label>Closure Reason <span style="color:#ef4444">*</span></label>
                  <select id="mclose-reason" ${!chk.canClose ? 'disabled' : ''}>
                    <option value="After award/settlement">After award/settlement</option>
                    <option value="After withdrawal">After withdrawal</option>
                    <option value="Dismissed petition">Dismissed petition</option>
                    <option value="Non-receipt of requirements">Non-receipt of requirements</option>
                  </select>
                </div>
                <div class="field full">
                  <label>Closure Remarks</label>
                  <textarea id="mclose-remarks" rows="2" placeholder="Record final closure review memo…" ${!chk.canClose ? 'disabled' : ''}></textarea>
                </div>
              </div>
            </div>
            <div class="modal-f">
              <button class="btn" data-act="close">Cancel</button>
              <button class="btn primary" id="btn-submit-closure" ${!chk.canClose ? 'disabled style="opacity:0.5;cursor:not-allowed"' : ''}>
                ${icon('checkCircle', 14)} Execute Claim Closure (Release Reserve to Nil)
              </button>
            </div>
          `);
          const sub = document.getElementById('btn-submit-closure');
          if (sub && chk.canClose) {
            sub.onclick = () => {
              const reason = document.getElementById('mclose-reason').value;
              const remarks = (document.getElementById('mclose-remarks').value || '').trim() || reason;
              c.closureData = { reason, remarks, date: new Date().toISOString().slice(0, 10), by: p.name };
              c.prevReserve = c.reserve;
              c.reserve = 0;
              TP.setStatus(c, 'closed', p.name, 'Claim closed: ' + reason);
              TP.closeAll();
              TP.toast('Claim ' + c.id + ' closed successfully (' + reason + '). Reserve released to nil.', 'check');
              TP.route();
            };
          }
        };
        root.querySelectorAll('[data-act="close-claim-modal"], [data-action="more-close"], #btn-close-claim-from-checklist').forEach(btn => {
          btn.onclick = openCloseClaimModal;
        });

        // Reopen Claim Modal (#198, #200)
        const openReopenClaimModal = () => {
          TP.openModal(`
            <div class="modal-h">
              <div class="ico-tile" style="--c:#8b5cf6">${icon('undo', 18)}</div>
              <h3>Reopen Claim (${c.id})</h3>
              <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
            </div>
            <div class="modal-b">
              <div class="form">
                <div class="field">
                  <label>Reopening Reason <span style="color:#ef4444">*</span></label>
                  <select id="mreopen-reason">
                    <option value="Fresh petition">Fresh petition</option>
                    <option value="Restoration">Restoration</option>
                    <option value="Appeal outcome">Appeal outcome</option>
                    <option value="Execution">Execution</option>
                    <option value="Recovery">Recovery</option>
                  </select>
                </div>
                <div class="field">
                  <label>Re-created Reserve Amount (₹ Lakhs) <span style="color:#ef4444">*</span></label>
                  <input type="number" step="0.5" id="mreopen-reserve" value="${c.prevReserve || 10.0}">
                </div>
                <div class="field full">
                  <label>Reopening Remarks & Grounds</label>
                  <textarea id="mreopen-remarks" rows="2" placeholder="Record legal restoration memo, fresh summons particulars or execution petition number…"></textarea>
                </div>
              </div>
            </div>
            <div class="modal-f">
              <button class="btn" data-act="close">Cancel</button>
              <button class="btn primary" id="btn-submit-reopen" style="background:#8b5cf6;border-color:#8b5cf6">
                ${icon('check', 14)} Confirm Reopening & Re-create Reserve
              </button>
            </div>
          `);
          const sub = document.getElementById('btn-submit-reopen');
          if (sub) {
            sub.onclick = () => {
              const reason = document.getElementById('mreopen-reason').value;
              const resAmt = parseFloat(document.getElementById('mreopen-reserve').value) || (c.prevReserve || 10.0);
              const remarks = (document.getElementById('mreopen-remarks').value || '').trim() || reason;

              c.reserve = resAmt;
              c.reopeningData = { reopenReason: reason, remarks, date: new Date().toISOString().slice(0, 10), by: p.name, reserve: resAmt };
              c.reserveHistory = c.reserveHistory || [];
              c.reserveHistory.unshift({
                milestone: 'Claim Reopened (' + reason + ')',
                prevAmount: 0,
                revisedAmount: resAmt,
                change: resAmt,
                date: TP.fmtDate(new Date()),
                reason: 'Reserve re-created upon claim reopening: ' + reason,
                updatedBy: p.name,
                approvalStatus: 'Approved by Claims Approver'
              });

              TP.setStatus(c, 'reopened', p.name, 'Claim reopened: ' + reason);
              TP.closeAll();
              TP.toast('Claim ' + c.id + ' reopened with ₹ ' + resAmt.toFixed(2) + 'L reserve re-created', 'check');
              TP.route();
            };
          }
        };
        root.querySelectorAll('[data-act="reopen-claim-modal"], [data-action="more-reopen"]').forEach(btn => {
          btn.onclick = openReopenClaimModal;
        });

        // Confirm Investigator Appointment (#110)
        const confirmInvApp = () => {
          c.investigatorAppointment = c.investigatorAppointment || {};
          c.investigatorAppointment.confirmed = true;
          c.investigatorAppointment.status = 'Confirmed';
          TP.toast('Investigator appointment confirmed for ' + c.id + '. Liability assessment unlocked', 'check');
          TP.route();
        };
        const btnConfInv = root.querySelector('#btn-confirm-investigator-app');
        if (btnConfInv) btnConfInv.onclick = confirmInvApp;
        const btnConfInv2 = root.querySelector('#btn-confirm-inv-from-liability');
        if (btnConfInv2) btnConfInv2.onclick = confirmInvApp;

        // Parties Edit Forms: 1. Victim
        const btnEditVic = root.querySelector('#btn-edit-victim');
        if (btnEditVic) {
          btnEditVic.onclick = () => {
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#2563eb">${icon('edit', 18)}</div>
                <h3>Edit Victim / Claimant Particulars</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Full Name</label>
                    <input type="text" id="mvic-name" value="${esc(c.claimant)}">
                  </div>
                  <div class="field">
                    <label>Age</label>
                    <input type="number" id="mvic-age" value="${c.age}">
                  </div>
                  <div class="field">
                    <label>Gender</label>
                    <select id="mvic-gender">
                      <option value="Male" ${c.gender === 'Male' ? 'selected' : ''}>Male</option>
                      <option value="Female" ${c.gender === 'Female' ? 'selected' : ''}>Female</option>
                      <option value="Other" ${c.gender === 'Other' ? 'selected' : ''}>Other</option>
                    </select>
                  </div>
                  <div class="field">
                    <label>Occupation</label>
                    <input type="text" id="mvic-occ" value="${esc(c.occupation || '')}" placeholder="e.g. Transport Contractor / Teacher">
                  </div>
                  <div class="field">
                    <label>Assessed Monthly Income (₹)</label>
                    <input type="number" id="mvic-inc" value="${c.monthlyIncome || ''}" placeholder="e.g. 25000">
                  </div>
                  <div class="field">
                    <label>Legal Representative / Counsel</label>
                    <input type="text" id="mvic-adv" value="${esc(c.advocate || '')}" placeholder="e.g. Adv. R. Sankaranarayanan">
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-save-victim">${icon('check', 14)} Save Particulars</button>
              </div>
            `);
            const sub = document.getElementById('btn-save-victim');
            if (sub) {
              sub.onclick = () => {
                c.claimant = (document.getElementById('mvic-name').value || '').trim() || c.claimant;
                c.age = parseInt(document.getElementById('mvic-age').value, 10) || c.age;
                c.gender = document.getElementById('mvic-gender').value;
                c.occupation = (document.getElementById('mvic-occ').value || '').trim() || null;
                c.monthlyIncome = parseFloat(document.getElementById('mvic-inc').value) || null;
                c.advocate = (document.getElementById('mvic-adv').value || '').trim() || null;
                TP.closeAll();
                TP.toast('Victim particulars updated', 'check');
                root.querySelector('#pane').innerHTML = panes.parties();
                bind();
              };
            }
          };
        }

        // Parties Edit Forms: 2. Driver
        const btnEditDri = root.querySelector('#btn-edit-driver');
        if (btnEditDri) {
          btnEditDri.onclick = () => {
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#2563eb">${icon('edit', 18)}</div>
                <h3>Edit Insured & Driver Particulars</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Insured Policyholder</label>
                    <input type="text" id="mdri-ins" value="${esc(c.insured)}">
                  </div>
                  <div class="field">
                    <label>Driver Full Name</label>
                    <input type="text" id="mdri-name" value="${esc(c.driver || '')}" placeholder="e.g. K. Senthil">
                  </div>
                  <div class="field">
                    <label>Driving Licence Number (DL No.)</label>
                    <input type="text" id="mdri-dl" value="${esc(c.driverDl || '')}" placeholder="e.g. TN-02-2018-0091823">
                  </div>
                  <div class="field">
                    <label>Relationship with Insured</label>
                    <select id="mdri-rel">
                      <option value="Paid Professional Driver" ${c.driverRelationship === 'Paid Professional Driver' ? 'selected' : ''}>Paid Professional Driver</option>
                      <option value="Insured Self" ${c.driverRelationship === 'Insured Self' ? 'selected' : ''}>Insured Self</option>
                      <option value="Family Member / Dependant" ${c.driverRelationship === 'Family Member / Dependant' ? 'selected' : ''}>Family Member / Dependant</option>
                      <option value="Unauthorized Person" ${c.driverRelationship === 'Unauthorized Person' ? 'selected' : ''}>Unauthorized Person</option>
                    </select>
                  </div>
                  <div class="field">
                    <label>Alcohol / Breathalyzer Result</label>
                    <select id="mdri-alc">
                      <option value="Negative (0.00% BAC)">Negative (0.00% BAC)</option>
                      <option value="Positive / Above Statutory Limit">Positive / Above Statutory Limit</option>
                      <option value="Test Not Conducted">Test Not Conducted</option>
                    </select>
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-save-driver">${icon('check', 14)} Save Driver Details</button>
              </div>
            `);
            const sub = document.getElementById('btn-save-driver');
            if (sub) {
              sub.onclick = () => {
                c.insured = (document.getElementById('mdri-ins').value || '').trim() || c.insured;
                c.driver = (document.getElementById('mdri-name').value || '').trim() || null;
                c.driverDl = (document.getElementById('mdri-dl').value || '').trim() || null;
                c.driverRelationship = document.getElementById('mdri-rel').value;
                c.alcoholTest = document.getElementById('mdri-alc').value;
                TP.closeAll();
                TP.toast('Driver particulars updated', 'check');
                root.querySelector('#pane').innerHTML = panes.parties();
                bind();
              };
            }
          };
        }

        // Parties Edit Forms: 3. Legal Heirs
        const btnEditHeirs = root.querySelector('#btn-edit-heirs');
        if (btnEditHeirs) {
          btnEditHeirs.onclick = () => {
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#8b5cf6">${icon('plus', 18)}</div>
                <h3>Add Verified Legal Heir</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Heir Full Name <span style="color:#ef4444">*</span></label>
                    <input type="text" id="mheir-name" placeholder="e.g. S. Lakshmi">
                  </div>
                  <div class="field">
                    <label>Relationship <span style="color:#ef4444">*</span></label>
                    <select id="mheir-rel">
                      <option value="Spouse">Spouse</option>
                      <option value="Minor Son">Minor Son</option>
                      <option value="Minor Daughter">Minor Daughter</option>
                      <option value="Dependent Mother">Dependent Mother</option>
                      <option value="Dependent Father">Dependent Father</option>
                      <option value="Other Legal Heir">Other Legal Heir</option>
                    </select>
                  </div>
                  <div class="field">
                    <label>Age</label>
                    <input type="number" id="mheir-age" placeholder="e.g. 36">
                  </div>
                  <div class="field">
                    <label>Dependency Status</label>
                    <select id="mheir-dep">
                      <option value="Primary Dependant">Primary Dependant</option>
                      <option value="Guardian Represented">Guardian Represented</option>
                      <option value="Senior Dependant">Senior Dependant</option>
                      <option value="Non-dependent">Non-dependent</option>
                    </select>
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-save-heir">${icon('check', 14)} Add Legal Heir</button>
              </div>
            `);
            const sub = document.getElementById('btn-save-heir');
            if (sub) {
              sub.onclick = () => {
                const name = (document.getElementById('mheir-name').value || '').trim();
                if (!name) return TP.toast('Please enter heir name', 'alert');
                c.legalHeirs = c.legalHeirs || [];
                c.legalHeirs.push({
                  name: name,
                  relation: document.getElementById('mheir-rel').value,
                  age: document.getElementById('mheir-age').value || '—',
                  dependency: document.getElementById('mheir-dep').value
                });
                TP.closeAll();
                TP.toast('Legal heir "' + name + '" added', 'check');
                root.querySelector('#pane').innerHTML = panes.parties();
                bind();
              };
            }
          };
        }

        // Parties Edit Forms: 4. Injury & Treatment
        const btnEditInj = root.querySelector('#btn-edit-injury');
        if (btnEditInj) {
          btnEditInj.onclick = () => {
            const inj = pt.injury || {};
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#2563eb">${icon('edit', 18)}</div>
                <h3>Edit Injury & Treatment Particulars</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Nature of Injury</label>
                    <input type="text" id="minj-nat" value="${esc(inj.nature || '')}" placeholder="e.g. Fracture tibia/fibula">
                  </div>
                  <div class="field">
                    <label>Hospital / Treatment Facility</label>
                    <input type="text" id="minj-hosp" value="${esc(inj.hospital || '')}" placeholder="e.g. Govt. General Hospital">
                  </div>
                  <div class="field">
                    <label>Treatment Period / Discharge</label>
                    <input type="text" id="minj-period" value="${esc(inj.treatmentPeriod || '')}" placeholder="e.g. 15-Mar to 02-Apr (18 days)">
                  </div>
                  <div class="field">
                    <label>MLC Reference Number</label>
                    <input type="text" id="minj-mlc" value="${esc(inj.mlcRef || '')}" placeholder="e.g. AR No. 4108/2025">
                  </div>
                  <div class="field">
                    <label>Assessed Functional Disability</label>
                    <input type="text" id="minj-dis" value="${esc(inj.disabilityClaimed || '')}" placeholder="e.g. 25% Permanent Impairment">
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-save-injury">${icon('check', 14)} Save Injury Details</button>
              </div>
            `);
            const sub = document.getElementById('btn-save-injury');
            if (sub) {
              sub.onclick = () => {
                c.injuryData = {
                  nature: (document.getElementById('minj-nat').value || '').trim() || null,
                  hospital: (document.getElementById('minj-hosp').value || '').trim() || null,
                  treatmentPeriod: (document.getElementById('minj-period').value || '').trim() || null,
                  mlcRef: (document.getElementById('minj-mlc').value || '').trim() || null,
                  disabilityClaimed: (document.getElementById('minj-dis').value || '').trim() || null
                };
                TP.closeAll();
                TP.toast('Injury particulars updated', 'check');
                root.querySelector('#pane').innerHTML = panes.parties();
                bind();
              };
            }
          };
        }

        // Parties Edit Forms: 5. Other Vehicles
        const btnEditOthVeh = root.querySelector('#btn-edit-other-veh');
        if (btnEditOthVeh) {
          btnEditOthVeh.onclick = () => {
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#2563eb">${icon('plus', 18)}</div>
                <h3>Add Other Vehicle & Insurer</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Vehicle Registration Number <span style="color:#ef4444">*</span></label>
                    <input type="text" id="moth-reg" placeholder="e.g. TN 02 BB 4912">
                  </div>
                  <div class="field">
                    <label>Owner Name</label>
                    <input type="text" id="moth-owner" placeholder="e.g. M. Senthil Kumar">
                  </div>
                  <div class="field">
                    <label>Insurer Name</label>
                    <input type="text" id="moth-ins" placeholder="e.g. The New India Assurance Co. Ltd">
                  </div>
                  <div class="field">
                    <label>Policy Number</label>
                    <input type="text" id="moth-pol" placeholder="e.g. NIA/311800/2024/0992">
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-save-other-veh">${icon('check', 14)} Add Vehicle</button>
              </div>
            `);
            const sub = document.getElementById('btn-save-other-veh');
            if (sub) {
              sub.onclick = () => {
                const reg = (document.getElementById('moth-reg').value || '').trim();
                if (!reg) return TP.toast('Please enter vehicle registration', 'alert');
                c.otherVehicles = c.otherVehicles || [];
                c.otherVehicles.push({
                  reg: reg,
                  owner: (document.getElementById('moth-owner').value || '').trim() || 'Owner',
                  insurer: (document.getElementById('moth-ins').value || '').trim() || 'Third Party Insurer',
                  policy: (document.getElementById('moth-pol').value || '').trim() || 'POL-TP-CO'
                });
                TP.closeAll();
                TP.toast('Other vehicle recorded', 'check');
                root.querySelector('#pane').innerHTML = panes.parties();
                bind();
              };
            }
          };
        }

        // Parties Edit Forms: 6. Witnesses
        const btnEditWit = root.querySelector('#btn-edit-witness');
        if (btnEditWit) {
          btnEditWit.onclick = () => {
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#3b82f6">${icon('plus', 18)}</div>
                <h3>Add Eyewitness Testimony</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Witness Name <span style="color:#ef4444">*</span></label>
                    <input type="text" id="mwit-name" placeholder="e.g. K. Ramamurthy">
                  </div>
                  <div class="field">
                    <label>Contact Phone / Address</label>
                    <input type="text" id="mwit-contact" placeholder="e.g. +91 98401 22819">
                  </div>
                  <div class="field full">
                    <label>Witness Statement Summary <span style="color:#ef4444">*</span></label>
                    <textarea id="mwit-stmt" rows="3" placeholder="Enter witness testimony of how the collision happened…"></textarea>
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-save-witness">${icon('check', 14)} Add Witness</button>
              </div>
            `);
            const sub = document.getElementById('btn-save-witness');
            if (sub) {
              sub.onclick = () => {
                const name = (document.getElementById('mwit-name').value || '').trim();
                const stmt = (document.getElementById('mwit-stmt').value || '').trim();
                if (!name || !stmt) return TP.toast('Please provide name and statement', 'alert');
                c.witnesses = c.witnesses || [];
                c.witnesses.push({
                  name: name,
                  contact: (document.getElementById('mwit-contact').value || '').trim() || '—',
                  statement: stmt
                });
                TP.closeAll();
                TP.toast('Eyewitness statement recorded', 'check');
                root.querySelector('#pane').innerHTML = panes.parties();
                bind();
              };
            }
          };
        }

        // Parties Edit Forms: 7. TPPD
        const btnEditTppdParties = root.querySelector('#btn-edit-tppd-parties');
        if (btnEditTppdParties) {
          btnEditTppdParties.onclick = () => {
            const tp = pt.tppd || {};
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#2563eb">${icon('edit', 18)}</div>
                <h3>Edit TPPD Particulars</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Damaged Property Description</label>
                    <input type="text" id="mtpp-prop" value="${esc(tp.property || '')}" placeholder="e.g. Shop front shutter and display">
                  </div>
                  <div class="field">
                    <label>Property Owner Name</label>
                    <input type="text" id="mtpp-own" value="${esc(tp.owner || '')}" placeholder="e.g. V. Sundaram">
                  </div>
                  <div class="field">
                    <label>Claimed Amount</label>
                    <input type="text" id="mtpp-amt" value="${esc(tp.claimedAmount || '')}" placeholder="e.g. ₹ 2,45,000">
                  </div>
                  <div class="field full">
                    <label>Damage Description</label>
                    <textarea id="mtpp-desc" rows="2" placeholder="Record damaged elements…">${esc(tp.damageDesc || '')}</textarea>
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-save-tppd-parties">${icon('check', 14)} Save TPPD</button>
              </div>
            `);
            const sub = document.getElementById('btn-save-tppd-parties');
            if (sub) {
              sub.onclick = () => {
                c.tppdDetails = {
                  property: (document.getElementById('mtpp-prop').value || '').trim() || null,
                  owner: (document.getElementById('mtpp-own').value || '').trim() || null,
                  claimedAmount: (document.getElementById('mtpp-amt').value || '').trim() || null,
                  damageDesc: (document.getElementById('mtpp-desc').value || '').trim() || null
                };
                TP.closeAll();
                TP.toast('TPPD details updated', 'check');
                root.querySelector('#pane').innerHTML = panes.parties();
                bind();
              };
            }
          };
        }

        // Documents Actions: Mark Unreadable / Mark Verified (#209, #211)
        root.querySelectorAll('[data-action="mark-unreadable"]').forEach(btn => {
          btn.onclick = () => {
            const docId = btn.dataset.docId;
            const target = (c.allDocuments || []).find(d => d.id === docId);
            if (target) {
              target.status = 'Unreadable / Defective';
              TP.toast('Document "' + target.name + '" marked as unreadable. Re-upload requested', 'alert');
              root.querySelector('#pane').innerHTML = panes.documents();
              bind();
            }
          };
        });
        root.querySelectorAll('[data-action="verify-doc"]').forEach(btn => {
          btn.onclick = () => {
            const docId = btn.dataset.docId;
            const target = (c.allDocuments || []).find(d => d.id === docId);
            if (target) {
              target.status = 'Verified';
              target.verifiedBy = p.user.name;
              TP.toast('Document "' + target.name + '" verified successfully', 'check');
              root.querySelector('#pane').innerHTML = panes.documents();
              bind();
            }
          };
        });

        // Documents Actions: Viewer Modal with Annotation (#214)
        root.querySelectorAll('[data-action="view-annotate"]').forEach(btn => {
          btn.onclick = () => {
            const docId = btn.dataset.docId;
            const d = (c.allDocuments || []).find(x => x.id === docId) || (c.allDocuments || [])[0];
            d.annotations = d.annotations || [];

            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#2563eb">${icon('file', 18)}</div>
                <div class="grow" style="margin-left:8px">
                  <h3 style="margin:0">${esc(d.name)}</h3>
                  <div style="font-size:11px;color:var(--muted)">${esc(d.category)} · ${esc(d.size)} · Uploaded by ${esc(d.uploadedBy)}</div>
                </div>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b" style="display:flex;gap:16px;min-height:360px">
                <div style="flex:1;border:1px solid var(--border);border-radius:6px;padding:16px;background:var(--surface);overflow-y:auto;max-height:420px" id="viewer-mock-canvas">
                  <h4 style="text-align:center;border-bottom:1px solid var(--border);padding-bottom:8px;margin:0 0 12px">
                    ${esc(d.name).toUpperCase()}
                  </h4>
                  <p style="font-size:12px;line-height:1.6;color:var(--text)">
                    <b>Claim Reference:</b> ${esc(c.id)}<br>
                    <b>Insured Vehicle:</b> ${esc(c.vehicle)}<br>
                    <b>Accident Date:</b> ${TP.fmtDate(c.accDate)}<br>
                    <b>Petitioner / Victim:</b> ${esc(c.claimant)}<br>
                    <b>Tribunal / Police Station:</b> ${esc(c.court || c.ps)}
                  </p>
                  <hr style="border:none;border-top:1px solid var(--border);margin:12px 0">
                  <p style="font-size:12px;line-height:1.6;color:var(--text)">
                    This certified record has been digitally indexed under document reference <span class="mono">${esc(d.id)}</span>. Verification completed against state repository.
                  </p>
                </div>
                <div style="width:260px;display:flex;flex-direction:column;gap:8px;border-left:1px solid var(--border);padding-left:14px">
                  <b style="font-size:12px">Document Annotations</b>
                  <div style="flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:6px" id="modal-anno-list">
                    ${d.annotations.length ? d.annotations.map(a => `
                      <div class="annotation-bubble">
                        <b>${esc(a.author)} (${esc(a.date)}):</b><br>${esc(a.text)}
                      </div>
                    `).join('') : '<small style="color:var(--muted)">No annotations yet.</small>'}
                  </div>
                  <div style="margin-top:auto">
                    <input type="text" id="modal-anno-input" placeholder="Add annotation…" style="width:100%;font-size:11px;padding:6px;box-sizing:border-box;border:1px solid var(--border);border-radius:4px">
                    <button class="btn sm primary" id="btn-modal-save-anno" style="width:100%;margin-top:6px">${icon('check', 12)} Save Note</button>
                  </div>
                </div>
              </div>
            `);

            const saveAnno = document.getElementById('btn-modal-save-anno');
            if (saveAnno) {
              saveAnno.onclick = () => {
                const inp = document.getElementById('modal-anno-input');
                const txt = inp ? inp.value.trim() : '';
                if (!txt) return;
                d.annotations.push({ text: txt, author: p.user.name, date: new Date().toISOString().slice(0, 10) });
                TP.toast('Annotation added to ' + d.name, 'check');
                TP.closeAll();
                root.querySelector('#pane').innerHTML = panes.documents();
                bind();
              };
            }
          };
        });

        // Recalculate Interest Provision (#58)
        const btnRecalcInt = root.querySelector('#btn-recalc-interest');
        if (btnRecalcInt) {
          btnRecalcInt.onclick = () => {
            c.accruedInterest = +(c.reserve * (c.interestRate || 7.5) / 100 * 1.1).toFixed(2);
            TP.toast('Interest provision recalculated: ₹ ' + c.accruedInterest.toFixed(2) + ' Lakhs', 'check');
            root.querySelector('#pane').innerHTML = panes.financial();
            bind();
          };
        }

        // Closure & Reopen Tab Event Handlers
        const selClosureReason = root.querySelector('#sel-closure-reason');
        if (selClosureReason) {
          selClosureReason.onchange = (e) => {
            c.selectedClosureReason = e.target.value;
            root.querySelector('#pane').innerHTML = panes.closure();
            bind();
            resetScrollAndLayout();
          };
        }

        const btnTogAwardPay = root.querySelector('#btn-toggle-award-payment');
        if (btnTogAwardPay) {
          btnTogAwardPay.onclick = () => {
            c.closureAwardChecklist = c.closureAwardChecklist || {};
            c.closureAwardChecklist.fullPayment = !c.closureAwardChecklist.fullPayment;
            root.querySelector('#pane').innerHTML = panes.closure();
            bind();
          };
        }

        const btnTogAwardSat = root.querySelector('#btn-toggle-award-sat');
        if (btnTogAwardSat) {
          btnTogAwardSat.onclick = () => {
            c.awardSatisfactionFiled = !c.awardSatisfactionFiled;
            c.closureAwardChecklist = c.closureAwardChecklist || {};
            c.closureAwardChecklist.awardSatisfaction = c.awardSatisfactionFiled;
            const satDateInput = root.querySelector('#caward-sat-date');
            if (satDateInput && satDateInput.value) c.awardSatisfactionDate = satDateInput.value;
            root.querySelector('#pane').innerHTML = panes.closure();
            bind();
          };
        }

        const btnSaveWith = root.querySelector('#btn-save-withdrawal-data');
        if (btnSaveWith) {
          btnSaveWith.onclick = () => {
            const rVal = root.querySelector('#cwith-reason')?.value;
            const dVal = root.querySelector('#cwith-date')?.value;
            c.withdrawalData = c.withdrawalData || {};
            c.withdrawalData.requested = true;
            c.withdrawalData.reason = rVal || 'Claimant compromise recorded';
            c.withdrawalData.requestDate = dVal || new Date().toISOString().slice(0, 10);
            c.withdrawalData.status = 'Withdrawal Recorded & Memo Verified';
            TP.toast('Withdrawal record & memo saved successfully', 'check');
            root.querySelector('#pane').innerHTML = panes.closure();
            bind();
          };
        }

        const btnSaveDism = root.querySelector('#btn-save-dismissal-data');
        if (btnSaveDism) {
          btnSaveDism.onclick = () => {
            const oVal = root.querySelector('#cdism-order-ref')?.value;
            const dVal = root.querySelector('#cdism-date')?.value;
            const tVal = root.querySelector('#cdism-type')?.value;
            c.dismissalData = c.dismissalData || {};
            c.dismissalData.orderRef = oVal || c.dismissalData.orderRef;
            c.dismissalData.dismissalDate = dVal || c.dismissalData.dismissalDate;
            c.dismissalData.dismissalType = tVal;
            c.dismissalData.appealPeriodDays = 90;
            const limDate = TP.addDays(new Date(c.dismissalData.dismissalDate || new Date()), 90);
            c.dismissalData.appealPeriodExpired = limDate <= TP.today;
            c.dismissalData.status = c.dismissalData.appealPeriodExpired ? 'Limitation Expired (No Appeal Filed)' : 'Within 90-Day Appeal Window';
            TP.toast('Dismissal order particulars and appeal limitation updated', 'check');
            root.querySelector('#pane').innerHTML = panes.closure();
            bind();
          };
        }

        const btnTogNr = root.querySelector('#btn-toggle-nonreceipt-cycle');
        if (btnTogNr) {
          btnTogNr.onclick = () => {
            c.closureNonReceipt = c.closureNonReceipt || {};
            c.closureNonReceipt.cycleCompleted = !c.closureNonReceipt.cycleCompleted;
            c.closureNonReceipt.approvalStatus = c.closureNonReceipt.cycleCompleted ? 'Approved by Claims Manager' : 'In Progress';
            TP.toast(c.closureNonReceipt.cycleCompleted ? '3-stage reminder cycle marked completed (45 days elapsed)' : 'Reminder cycle reset to active', 'check');
            root.querySelector('#pane').innerHTML = panes.closure();
            bind();
          };
        }

        const btnSendAppr = root.querySelector('#btn-send-closure-approval');
        if (btnSendAppr) {
          btnSendAppr.onclick = () => {
            c.closureApprovalStatus = 'Pending Approval';
            TP.toast('Closure submission sent to Claims Approver for authorization', 'check');
            root.querySelector('#pane').innerHTML = panes.closure();
            bind();
          };
        }

        const btnExecClosure = root.querySelector('#btn-execute-closure-tab');
        if (btnExecClosure) {
          btnExecClosure.onclick = () => {
            const reasonKey = c.selectedClosureReason || 'award';
            const reasonLabel = {
              award: 'After award / settlement',
              withdrawal: 'After withdrawal',
              dismissed: 'Dismissed petition',
              non_receipt: 'Non-receipt of requirements'
            }[reasonKey] || 'Settlement Complete';

            c.prevReserve = c.reserve;
            c.reserve = 0;
            c.closureApprovalStatus = 'Approved';
            TP.setStatus(c, 'closed', p.name, 'Claim closed: ' + reasonLabel + '. Reserve liquidated to nil.');
            TP.toast('Claim ' + c.id + ' closed successfully. Reserve released to nil.', 'check');
            root.querySelector('#pane').innerHTML = panes.closure();
            bind();
            resetScrollAndLayout();
          };
        }

        const btnExecReopen = root.querySelector('#btn-execute-tab-reopen');
        if (btnExecReopen) {
          btnExecReopen.onclick = () => {
            const rReason = root.querySelector('#tab-reopen-reason')?.value || 'Fresh MACT petition';
            const rAmt = parseFloat(root.querySelector('#tab-reopen-reserve')?.value) || (c.prevReserve || 10.0);
            const rRemarks = (root.querySelector('#tab-reopen-remarks')?.value || '').trim() || 'Court proceedings resumed';

            c.reserve = rAmt;
            c.reopeningData = {
              reopened: true,
              reopenReason: rReason,
              remarks: rRemarks,
              reopenDate: TP.fmtDate(new Date()),
              by: p.name,
              reserve: rAmt
            };
            c.reserveHistory = c.reserveHistory || [];
            c.reserveHistory.unshift({
              date: TP.fmtDate(new Date()),
              milestone: 'Reopening Reserve Re-creation',
              prevAmount: 0,
              revisedAmount: rAmt,
              change: rAmt,
              reason: 'Reserve re-created upon claim reopening: ' + rReason,
              approval: 'Auto-approved',
              actor: p.name
            });
            TP.setStatus(c, 'reopened', p.name, 'Claim reopened (' + rReason + ') with ₹' + rAmt.toFixed(2) + 'L reserve re-created');
            TP.toast('Claim ' + c.id + ' reopened with ₹' + rAmt.toFixed(2) + 'L reserve re-created.', 'check');
            root.querySelector('#pane').innerHTML = panes.closure();
            bind();
            resetScrollAndLayout();
          };
        }

        // 6. Fraud Referral Modal (#203)
        const btnFraudRef = root.querySelector('#btn-open-fraud-referral');
        if (btnFraudRef) {
          btnFraudRef.onclick = () => {
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#ef4444">${icon('alert', 18)}</div>
                <h3>Refer Claim for Fraud Probe</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Fraud Category</label>
                    <select id="mfraud-cat">
                      <option value="Driver Substitution">Driver Substitution</option>
                      <option value="Staged Accident">Staged Accident / Pre-existing Damage</option>
                      <option value="Inflated Income / Bogus Documents">Inflated Income / Bogus Documents</option>
                      <option value="Vehicle Swapping">Vehicle Swapping</option>
                      <option value="Ghost Claimant">Ghost Claimant</option>
                    </select>
                  </div>
                  <div class="field">
                    <label>Investigation System Referral Reference</label>
                    <input type="text" id="mfraud-ref" value="INV-FRD-2026-${Math.floor(1000 + Math.random() * 9000)}">
                  </div>
                  <div class="field full">
                    <label>Referral Grounds & Specific Suspicious Indicators</label>
                    <textarea id="mfraud-reason" rows="3" placeholder="Detail the timeline anomalies, witness inconsistencies, or vehicle damage discrepancies…"></textarea>
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-submit-fraud" style="background:#ef4444;border-color:#ef4444">
                  ${icon('send', 14)} Send to Investigation Unit
                </button>
              </div>
            `);

            const submitFraud = document.getElementById('btn-submit-fraud');
            if (submitFraud) {
              submitFraud.onclick = () => {
                c.fraudReferral.active = true;
                c.fraudReferral.flag = 'Active Referral';
                c.fraudReferral.category = document.getElementById('mfraud-cat').value;
                c.fraudReferral.invRef = document.getElementById('mfraud-ref').value;
                c.fraudReferral.reason = (document.getElementById('mfraud-reason').value || '').trim() || 'Suspected driver substitution';
                c.fraudReferral.status = 'Referred to Investigation Unit';
                TP.closeAll();
                TP.toast('Suspicious claim referred to Investigation Unit (Ref: ' + c.fraudReferral.invRef + ')', 'alert');
                root.querySelector('#pane').innerHTML = panes.investigation();
                bind();
              };
            }
          };
        }

        // 7. Evidence Repository filtering (#80)
        root.querySelectorAll('.evidence-pill').forEach(pill => {
          pill.onclick = () => {
            root.querySelectorAll('.evidence-pill').forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            const cat = pill.dataset.evCat;
            root.querySelectorAll('.evidence-card').forEach(card => {
              card.style.display = (cat === 'All Evidence' || card.dataset.cat === cat) ? '' : 'none';
            });
          };
        });

        const evSearch = root.querySelector('#evidence-search-input');
        if (evSearch) {
          evSearch.oninput = (e) => {
            const q = e.target.value.toLowerCase().trim();
            root.querySelectorAll('.evidence-card').forEach(card => {
              const match = !q || card.dataset.title.includes(q) || card.dataset.source.includes(q);
              card.style.display = match ? '' : 'none';
            });
          };
        }

        // 8. Document Verification action (#211)
        root.querySelectorAll('[data-action="verify-doc"]').forEach(btn => {
          btn.onclick = () => {
            const docId = btn.dataset.docId;
            const d = (c.allDocuments || []).find(x => x.id === docId);
            if (d) {
              d.status = 'Verified';
              d.verifiedBy = p.user.name;
              TP.toast('Document "' + d.name + '" verified successfully', 'check');
              root.querySelector('#pane').innerHTML = panes.documents();
              bind();
            }
          };
        });

        // 9. Document Viewer & Annotation zoom controls (#214)
        let zoom = 100;
        const pageCanvas = root.querySelector('#doc-page-canvas');
        const zoomLbl = root.querySelector('#zoom-level');
        const btnZoomIn = root.querySelector('#btn-zoom-in');
        const btnZoomOut = root.querySelector('#btn-zoom-out');
        if (btnZoomIn && pageCanvas && zoomLbl) {
          btnZoomIn.onclick = () => {
            if (zoom < 160) zoom += 20;
            zoomLbl.textContent = zoom + '%';
            pageCanvas.style.transform = `scale(${zoom / 100})`;
          };
        }
        if (btnZoomOut && pageCanvas && zoomLbl) {
          btnZoomOut.onclick = () => {
            if (zoom > 60) zoom -= 20;
            zoomLbl.textContent = zoom + '%';
            pageCanvas.style.transform = `scale(${zoom / 100})`;
          };
        }

        const btnSaveAnno = root.querySelector('#btn-save-annotation');
        if (btnSaveAnno) {
          btnSaveAnno.onclick = () => {
            const inp = root.querySelector('#new-annotation-input');
            const txt = (inp ? inp.value : '').trim();
            if (!txt) return;
            const annosList = root.querySelector('#annotations-list');
            if (annosList) {
              const bubble = document.createElement('div');
              bubble.className = 'annotation-bubble';
              bubble.innerHTML = `<b>${p.user.name} (${new Date().toISOString().slice(0, 10)}):</b><br>${esc(txt)}`;
              annosList.appendChild(bubble);
              inp.value = '';
              TP.toast('Annotation note saved against original document', 'check');
            }
          };
        }

        // 10. Send Claimant Communication (#217)
        const btnSendComm = root.querySelector('#btn-send-claimant-comm');
        if (btnSendComm) {
          btnSendComm.onclick = () => {
            const type = (root.querySelector('#comm-type') || {}).value || 'Requirement Letter';
            const channel = (root.querySelector('#comm-channel') || {}).value || 'Registered Post AD & Email';
            const content = (root.querySelector('#comm-preview-box') || {}).value || '';
            c.claimantCommunications = c.claimantCommunications || [];
            c.claimantCommunications.unshift({
              id: 'COMM-' + Date.now().toString().slice(-4),
              type: type,
              recipient: c.claimant,
              contact: '+91 98401 22841 · claimant@mail.com',
              channel: channel,
              sentDate: new Date().toISOString().slice(0, 10),
              status: 'Delivered',
              template: type,
              letterContent: content
            });
            TP.toast('Communication dispatched to ' + c.claimant + ' via ' + channel, 'check');
            root.querySelector('#pane').innerHTML = panes.communication();
            bind();
          };
        }

        // 11. Add Internal Note (#235)
        const btnSubmitNote = root.querySelector('#btn-submit-internal-note');
        if (btnSubmitNote) {
          btnSubmitNote.onclick = () => {
            const cat = (root.querySelector('#new-note-cat') || {}).value || 'General Note';
            const vis = (root.querySelector('#new-note-vis') || {}).value || 'Internal';
            const txt = (root.querySelector('#new-note-text') || {}).value.trim();
            if (!txt) {
              TP.toast('Please enter note text', 'alert');
              return;
            }
            c.internalNotes = c.internalNotes || [];
            c.internalNotes.unshift({
              id: 'NOTE-' + Date.now().toString().slice(-4),
              category: cat,
              text: txt,
              author: p.user.name + ' (' + p.name + ')',
              date: new Date().toISOString().slice(0, 10) + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              visibility: vis
            });
            TP.toast('Internal note added to claim record', 'check');
            root.querySelector('#pane').innerHTML = panes.history();
            bind();
          };
        }

        // 12. Settlement Route & FastDAR Conversion (#132)
        const btnConvertRoute = root.querySelector('#btn-convert-route-modal');
        if (btnConvertRoute) {
          btnConvertRoute.onclick = () => {
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#2563eb">${icon('shuffle', 18)}</div>
                <h3>Convert Dispute Settlement Route</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Current Route</label>
                    <input type="text" readonly value="${esc(c.fastDarConversion.currentRoute)}" style="background:var(--surface-2)">
                  </div>
                  <div class="field">
                    <label>Target Settlement Route</label>
                    <select id="mroute-target">
                      <option value="Normal MACT Contest Route">Normal MACT Contest Route</option>
                      <option value="FastDAR Settlement Route">FastDAR Settlement Route</option>
                      <option value="Lok Adalat Compromise">Lok Adalat Compromise</option>
                    </select>
                  </div>
                  <div class="field full">
                    <label>Conversion Justification & Legal Reason</label>
                    <textarea id="mroute-reason" rows="3" placeholder="Document the evidentiary, dispute scope, or negotiation ground for changing route…"></textarea>
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-submit-route-conv">${icon('check', 14)} Commit Route Conversion</button>
              </div>
            `);

            const submitRoute = document.getElementById('btn-submit-route-conv');
            if (submitRoute) {
              submitRoute.onclick = () => {
                const target = document.getElementById('mroute-target').value;
                const reason = (document.getElementById('mroute-reason').value || '').trim() || 'Tactical route adjustment';
                const prev = c.fastDarConversion.currentRoute;
                c.fastDarConversion.currentRoute = target;
                c.fastDarConversion.previousRoute = prev;
                c.fastDarConversion.conversionReason = reason;
                c.fastDarConversion.history = c.fastDarConversion.history || [];
                c.fastDarConversion.history.unshift({
                  date: new Date().toISOString().slice(0, 10),
                  fromRoute: prev,
                  toRoute: target,
                  reason: reason,
                  actor: p.user.name
                });
                TP.closeAll();
                TP.toast('Claim converted to ' + target, 'check');
                root.querySelector('#pane').innerHTML = panes.legal();
                bind();
              };
            }
          };
        }

        // 13. Pre-litigation Offer (#129)
        const btnOpenOffer = root.querySelector('#btn-open-offer-modal');
        if (btnOpenOffer) {
          btnOpenOffer.onclick = () => {
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#2563eb">${icon('fileText', 18)}</div>
                <h3>Prepare / Revise Pre-litigation Offer</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>DAR Reference</label>
                    <input type="text" readonly value="${esc(c.preLitigationOffer.darRef)}" style="background:var(--surface-2)">
                  </div>
                  <div class="field">
                    <label>Offer Amount (₹ Lakhs)</label>
                    <input type="number" step="0.25" id="moffer-amt" value="${c.preLitigationOffer.offerAmount}">
                  </div>
                  <div class="field">
                    <label>Designated Officer</label>
                    <input type="text" id="moffer-officer" value="${esc(c.preLitigationOffer.designatedOfficer)}">
                  </div>
                  <div class="field">
                    <label>Submission Reference No.</label>
                    <input type="text" id="moffer-subref" value="${esc(c.preLitigationOffer.submissionRef)}">
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-submit-offer">${icon('send', 14)} Submit Statutory Offer</button>
              </div>
            `);

            const submitOffer = document.getElementById('btn-submit-offer');
            if (submitOffer) {
              submitOffer.onclick = () => {
                const amt = parseFloat(document.getElementById('moffer-amt').value) || c.preLitigationOffer.offerAmount;
                const off = document.getElementById('moffer-officer').value;
                const ref = document.getElementById('moffer-subref').value;
                c.preLitigationOffer.offerAmount = amt;
                c.preLitigationOffer.designatedOfficer = off;
                c.preLitigationOffer.submissionRef = ref;
                c.preLitigationOffer.offerDate = new Date().toISOString().slice(0, 10);
                c.preLitigationOffer.claimantResponse = 'Pending';
                TP.closeAll();
                TP.toast('Pre-litigation offer of ₹ ' + amt.toFixed(2) + 'L submitted to claimant counsel', 'check');
                root.querySelector('#pane').innerHTML = panes.legal();
                bind();
              };
            }
          };
        }

        const btnRecResp = root.querySelector('#btn-record-claimant-resp');
        if (btnRecResp) {
          btnRecResp.onclick = () => {
            const cur = c.preLitigationOffer.claimantResponse;
            const next = cur === 'Pending' ? 'Accepted' : cur === 'Accepted' ? 'Rejected' : 'Pending';
            c.preLitigationOffer.claimantResponse = next;
            TP.toast('Claimant offer response updated to: ' + next, 'check');
            root.querySelector('#pane').innerHTML = panes.legal();
            bind();
          };
        }

        // 14. Interim Compensation (#134)
        const btnRecInterim = root.querySelector('#btn-record-interim-order');
        if (btnRecInterim) {
          btnRecInterim.onclick = () => {
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#2563eb">${icon('calendar', 18)}</div>
                <h3>Record Interim Compensation Order</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Tribunal Order Ref</label>
                    <input type="text" id="mint-ref" value="MACT/INT/${Math.floor(100 + Math.random() * 899)}/2026">
                  </div>
                  <div class="field">
                    <label>Interim Compensation Amount (₹)</label>
                    <input type="number" id="mint-amt" value="${c.interimCompensation.amount}">
                  </div>
                  <div class="field">
                    <label>Compliance Due Date</label>
                    <input type="date" id="mint-due" value="${new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10)}">
                  </div>
                  <div class="field">
                    <label>Payment Proof Document</label>
                    <input type="text" id="mint-proof" value="Challan_Interim_Deposit_MACT.pdf">
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-submit-interim-order">${icon('check', 14)} Record Order</button>
              </div>
            `);

            const submitInterim = document.getElementById('btn-submit-interim-order');
            if (submitInterim) {
              submitInterim.onclick = () => {
                c.interimCompensation.orderRef = document.getElementById('mint-ref').value;
                c.interimCompensation.amount = parseFloat(document.getElementById('mint-amt').value) || 50000;
                c.interimCompensation.dueDate = document.getElementById('mint-due').value;
                c.interimCompensation.paymentProof = document.getElementById('mint-proof').value;
                c.interimCompensation.paymentStatus = 'Pending Deposit';
                TP.closeAll();
                TP.toast('Interim compensation order recorded', 'check');
                root.querySelector('#pane').innerHTML = panes.legal();
                bind();
              };
            }
          };
        }

        const btnMarkInterimPaid = root.querySelector('#btn-mark-interim-paid');
        if (btnMarkInterimPaid) {
          btnMarkInterimPaid.onclick = () => {
            c.interimCompensation.paymentStatus = 'Paid';
            TP.toast('Interim compensation marked as Paid / Deposited in MACT escrow', 'check');
            root.querySelector('#pane').innerHTML = panes.legal();
            bind();
          };
        }

        // 15. Conditional Amount Adjustment (#135)
        const btnRecalcAdj = root.querySelector('#btn-recalc-adjustments');
        if (btnRecalcAdj) {
          btnRecalcAdj.onclick = () => {
            const finalAward = Number(c.amountAdjustment.finalAward);
            const prevPaid = Number(c.amountAdjustment.prevPaid);
            const prevDep = Number(c.amountAdjustment.prevDeposited);
            c.amountAdjustment.totalAdjusted = +(prevPaid + prevDep).toFixed(2);
            c.amountAdjustment.remainingPayable = +(Math.max(0, finalAward - (prevPaid + prevDep))).toFixed(2);
            TP.toast('Adjustments recalculated: Remaining balance is ₹ ' + c.amountAdjustment.remainingPayable.toFixed(2) + ' Lakhs', 'check');
            root.querySelector('#pane').innerHTML = panes.legal();
            bind();
          };
        }

        // 16. Appeal Management (#165)
        const btnUpdateAppeal = root.querySelector('#btn-update-appeal-details');
        if (btnUpdateAppeal) {
          btnUpdateAppeal.onclick = () => {
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#8b5cf6">${icon('sliders', 18)}</div>
                <h3>Edit Appeal Judgment & Enhanced Award</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Original Award Amount (₹ Lakhs)</label>
                    <input type="number" step="0.25" id="mapp-orig" value="${c.appealManagement.originalAward}">
                  </div>
                  <div class="field">
                    <label>Revised Appellate Award Amount (₹ Lakhs)</label>
                    <input type="number" step="0.25" id="mapp-rev" value="${c.appealManagement.revisedAward}">
                  </div>
                  <div class="field">
                    <label>Appeal Reference Number</label>
                    <input type="text" id="mapp-ref" value="${esc(c.appealManagement.appealRef)}">
                  </div>
                  <div class="field">
                    <label>Supporting Order Document</label>
                    <input type="text" id="mapp-doc" value="${esc(c.appealManagement.orderDoc)}">
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-submit-appeal">${icon('check', 14)} Calculate & Save</button>
              </div>
            `);

            const submitApp = document.getElementById('btn-submit-appeal');
            if (submitApp) {
              submitApp.onclick = () => {
                const orig = parseFloat(document.getElementById('mapp-orig').value) || 0;
                const rev = parseFloat(document.getElementById('mapp-rev').value) || 0;
                c.appealManagement.originalAward = orig;
                c.appealManagement.revisedAward = rev;
                c.appealManagement.additionalAward = +(rev - orig).toFixed(2);
                c.appealManagement.appealRef = document.getElementById('mapp-ref').value;
                c.appealManagement.orderDoc = document.getElementById('mapp-doc').value;
                TP.closeAll();
                TP.toast('Appellate award updated: Additional increment of ₹ ' + c.appealManagement.additionalAward.toFixed(2) + 'L calculated', 'check');
                root.querySelector('#pane').innerHTML = panes.legal();
                bind();
              };
            }
          };
        }

        const btnDisburseSupp = root.querySelector('#btn-disburse-supplementary');
        if (btnDisburseSupp) {
          btnDisburseSupp.onclick = () => {
            c.appealManagement.paymentStatus = 'Deposited in High Court Registry';
            TP.toast('Supplementary payment advice of ₹ ' + Number(c.appealManagement.additionalAward).toFixed(2) + 'L issued', 'check');
            root.querySelector('#pane').innerHTML = panes.legal();
            bind();
          };
        }

        // 17. Milestone Reserve Revision (#55)
        const btnOpenRev = root.querySelector('#btn-open-reserve-revision');
        if (btnOpenRev) {
          btnOpenRev.onclick = () => {
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#2563eb">${icon('sliders', 18)}</div>
                <h3>Record Milestone Reserve Revision</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Revision Milestone</label>
                    <select id="mrev-milestone">
                      <option value="DAR Received">DAR Received</option>
                      <option value="Petition Received">Petition Received</option>
                      <option value="Evidence Received">Evidence Received</option>
                      <option value="Compromise / Lok Adalat">Compromise / Lok Adalat</option>
                      <option value="Award Pronounced">Award Pronounced</option>
                      <option value="Appeal Filed">Appeal Filed</option>
                    </select>
                  </div>
                  <div class="field">
                    <label>Current Reserve (₹ Lakhs)</label>
                    <input type="text" readonly value="₹ ${Number(c.reserve).toFixed(2)} L" style="background:var(--surface-2)">
                  </div>
                  <div class="field">
                    <label>New Revised Reserve (₹ Lakhs)</label>
                    <input type="number" step="0.25" id="mrev-amt" value="${Number(c.reserve).toFixed(2)}">
                  </div>
                  <div class="field full">
                    <label>Revision Reason</label>
                    <textarea id="mrev-reason" rows="2" placeholder="Record legal basis or quantum evidence justifying revision…"></textarea>
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-submit-rev">${icon('check', 14)} Commit Revision</button>
              </div>
            `);

            const submitRev = document.getElementById('btn-submit-rev');
            if (submitRev) {
              submitRev.onclick = () => {
                const milestone = document.getElementById('mrev-milestone').value;
                const newAmt = parseFloat(document.getElementById('mrev-amt').value) || c.reserve;
                const reason = (document.getElementById('mrev-reason').value || '').trim() || ('Milestone revision: ' + milestone);
                c.prevReserve = c.reserve;
                c.reserve = newAmt;
                c.reserveRevisionDate = new Date().toISOString().slice(0, 10);
                TP.closeAll();
                TP.toast('Reserve revised to ₹ ' + newAmt.toFixed(2) + ' Lakhs', 'check');
                root.querySelector('#pane').innerHTML = panes.financial();
                bind();
              };
            }
          };
        }

        // 18. TPPD Direct Settlement actions (#145)
        const btnEditTppd = root.querySelector('#btn-edit-tppd-direct');
        if (btnEditTppd) {
          btnEditTppd.onclick = () => {
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#2563eb">${icon('sliders', 18)}</div>
                <h3>Edit TPPD Direct Assessment</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Property Owner</label>
                    <input type="text" id="mtppd-owner" value="${esc(c.tppdDirectSettlement.owner)}">
                  </div>
                  <div class="field">
                    <label>Approved Settlement Amount (₹)</label>
                    <input type="number" id="mtppd-amt" value="${c.tppdDirectSettlement.approvedAmt}">
                  </div>
                  <div class="field full">
                    <label>Damage Description</label>
                    <textarea id="mtppd-desc" rows="2">${esc(c.tppdDirectSettlement.damageDesc)}</textarea>
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-submit-tppd">${icon('check', 14)} Save Assessment</button>
              </div>
            `);

            const submitTppd = document.getElementById('btn-submit-tppd');
            if (submitTppd) {
              submitTppd.onclick = () => {
                c.tppdDirectSettlement.owner = document.getElementById('mtppd-owner').value;
                c.tppdDirectSettlement.approvedAmt = parseFloat(document.getElementById('mtppd-amt').value) || 38500;
                c.tppdDirectSettlement.damageDesc = document.getElementById('mtppd-desc').value;
                TP.closeAll();
                TP.toast('TPPD direct settlement assessment updated', 'check');
                root.querySelector('#pane').innerHTML = panes.financial();
                bind();
              };
            }
          };
        }

        const btnExecTppd = root.querySelector('#btn-execute-tppd-voucher');
        if (btnExecTppd) {
          btnExecTppd.onclick = () => {
            c.tppdDirectSettlement.docStatus = 'Verified & Executed';
            c.tppdDirectSettlement.signedDate = new Date().toISOString().slice(0, 10);
            TP.toast('TPPD direct settlement voucher executed for ₹ ' + Number(c.tppdDirectSettlement.approvedAmt).toLocaleString('en-IN'), 'check');
            root.querySelector('#pane').innerHTML = panes.financial();
            bind();
          };
        }

        // 19. Add Beneficiary (#168)
        const btnAddBene = root.querySelector('#btn-add-beneficiary');
        if (btnAddBene) {
          btnAddBene.onclick = () => {
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#2563eb">${icon('plus', 18)}</div>
                <h3>Add Payee / Beneficiary Confirmation</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Payee Type</label>
                    <select id="mbene-type">
                      <option value="Tribunal">Tribunal</option>
                      <option value="Claimant">Claimant</option>
                      <option value="Legal Heirs">Legal Heirs</option>
                      <option value="Property Owner">Property Owner</option>
                      <option value="Hospital">Hospital</option>
                    </select>
                  </div>
                  <div class="field">
                    <label>Payee Full Name</label>
                    <input type="text" id="mbene-name" placeholder="e.g. S. Murugesan">
                  </div>
                  <div class="field">
                    <label>Relationship with Claimant</label>
                    <input type="text" id="mbene-rel" placeholder="e.g. Dependent Brother / Treating Hospital">
                  </div>
                  <div class="field">
                    <label>Award Share %</label>
                    <input type="number" id="mbene-share" placeholder="e.g. 50">
                  </div>
                  <div class="field">
                    <label>Bank Name & Account No.</label>
                    <input type="text" id="mbene-bank" placeholder="e.g. Canara Bank · 9182390123">
                  </div>
                  <div class="field">
                    <label>IFSC Code</label>
                    <input type="text" id="mbene-ifsc" placeholder="e.g. CNRB0001024">
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-submit-bene">${icon('check', 14)} Add Beneficiary</button>
              </div>
            `);

            const submitBene = document.getElementById('btn-submit-bene');
            if (submitBene) {
              submitBene.onclick = () => {
                const bType = document.getElementById('mbene-type').value;
                const bName = (document.getElementById('mbene-name').value || '').trim() || 'Beneficiary';
                const bRel = (document.getElementById('mbene-rel').value || '').trim() || 'Payee';
                const bShare = parseFloat(document.getElementById('mbene-share').value) || 100;
                const bBank = (document.getElementById('mbene-bank').value || '').trim() || 'State Bank of India';
                const bIfsc = (document.getElementById('mbene-ifsc').value || '').trim() || 'SBIN0001420';

                c.beneficiaries = c.beneficiaries || [];
                c.beneficiaries.push({
                  id: 'BEN-' + (c.beneficiaries.length + 1),
                  payeeType: bType,
                  name: bName,
                  relation: bRel,
                  sharePct: bShare,
                  bankName: bBank,
                  accNo: '••••••••' + Math.floor(1000 + Math.random() * 9000),
                  ifsc: bIfsc,
                  beneType: 'Penny-Drop Verified',
                  status: 'Verified'
                });

                TP.closeAll();
                TP.toast('Beneficiary "' + bName + '" added to payment matrix', 'check');
                root.querySelector('#pane').innerHTML = panes.financial();
                bind();
              };
            }
          };
        }

        // 20. Upload Discharge Document (#180)
        const btnUpDischarge = root.querySelector('#btn-upload-discharge-doc');
        if (btnUpDischarge) {
          btnUpDischarge.onclick = () => {
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#2563eb">${icon('upload', 18)}</div>
                <h3>Upload Discharge / Satisfaction Record</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Document Type</label>
                    <select id="mdis-type">
                      <option value="Discharge Voucher">Discharge Voucher (Form 140 / 147)</option>
                      <option value="Satisfaction Memo">Satisfaction Memo / Full Release (MACT)</option>
                      <option value="Bank Payment Confirmation">Bank Payment Confirmation / UTR Slip</option>
                    </select>
                  </div>
                  <div class="field">
                    <label>Amount (₹ Lakhs)</label>
                    <input type="number" step="0.25" id="mdis-amt" value="${Number(c.reserve).toFixed(2)}">
                  </div>
                  <div class="field full">
                    <label>Select Document File</label>
                    <input type="file" id="mdis-file">
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-submit-discharge-doc">${icon('upload', 14)} Save Record</button>
              </div>
            `);

            const submitDis = document.getElementById('btn-submit-discharge-doc');
            if (submitDis) {
              submitDis.onclick = () => {
                const dType = document.getElementById('mdis-type').value;
                const dAmt = parseFloat(document.getElementById('mdis-amt').value) || c.reserve;
                c.dischargeRecords = c.dischargeRecords || [];
                c.dischargeRecords.unshift({
                  id: 'DISC-' + Date.now().toString().slice(-4),
                  docType: dType,
                  signedDate: new Date().toISOString().slice(0, 10),
                  amount: '₹ ' + dAmt.toFixed(2) + ' L',
                  docName: dType.replace(/[^a-zA-Z0-9]/g, '_') + '_Signed.pdf',
                  verificationStatus: 'Verified',
                  verifiedBy: p.user.name
                });
                TP.closeAll();
                TP.toast('Discharge document record saved', 'check');
                root.querySelector('#pane').innerHTML = panes.financial();
                bind();
              };
            }
          };
        }

        // 21. Upload Document Centre (#208)
        const btnOpenDocUp = root.querySelector('#btn-open-upload-doc');
        if (btnOpenDocUp) {
          btnOpenDocUp.onclick = () => {
            TP.openModal(`
              <div class="modal-h">
                <div class="ico-tile" style="--c:#2563eb">${icon('upload', 18)}</div>
                <h3>Upload to Central Document Centre</h3>
                <button class="icon-btn" style="margin-left:auto" data-act="close">${icon('x', 20)}</button>
              </div>
              <div class="modal-b">
                <div class="form">
                  <div class="field">
                    <label>Document Type / Category <span style="color:#ef4444">*</span></label>
                    <select id="mdoc-cat">
                      <option value="FIR Certified Copy">FIR Certified Copy</option>
                      <option value="IAR (Interim Accident Report)">IAR (Interim Accident Report)</option>
                      <option value="DAR Form VII & Annexures">DAR Form VII & Annexures</option>
                      <option value="Charge Sheet / Final Police Report">Charge Sheet / Final Police Report</option>
                      <option value="Spot Panchnama & Site Sketch">Spot Panchnama & Site Sketch</option>
                      <option value="Post-Mortem / Inquest Report">Post-Mortem / Inquest Report</option>
                      <option value="MLC / Hospital Wound Certificate">MLC / Hospital Wound Certificate</option>
                      <option value="Disability Board Certificate">Disability Board Certificate</option>
                      <option value="MACT Claim Petition (s.166)">MACT Claim Petition (s.166)</option>
                      <option value="Court Summons">Court Summons</option>
                      <option value="Written Statement">Written Statement</option>
                      <option value="Court Award Order">Court Award Order</option>
                      <option value="Driving Licence Extract">Driving Licence Extract</option>
                      <option value="Vehicle RC / Fitness / Permit">Vehicle RC / Fitness / Permit</option>
                      <option value="Discharge Voucher / Release Memo">Discharge Voucher / Release Memo</option>
                      <option value="Other Evidence / Record">Other Evidence / Record</option>
                    </select>
                  </div>
                  <div class="field">
                    <label>Document Title</label>
                    <input type="text" id="mdoc-name" placeholder="e.g. Certified Copy of FIR / Wound Certificate">
                  </div>
                  <div class="field full">
                    <label>Select File Attachment</label>
                    <input type="file" id="mdoc-file">
                  </div>
                  <div class="field full">
                    <label>Remarks & Description</label>
                    <textarea id="mdoc-remarks" rows="2" placeholder="Record verification remarks, court seal or medical board certification…"></textarea>
                  </div>
                </div>
              </div>
              <div class="modal-f">
                <button class="btn" data-act="close">Cancel</button>
                <button class="btn primary" id="btn-submit-doc-up">${icon('upload', 14)} Upload Document</button>
              </div>
            `);

            const submitDoc = document.getElementById('btn-submit-doc-up');
            if (submitDoc) {
              submitDoc.onclick = () => {
                const cat = document.getElementById('mdoc-cat').value;
                const name = (document.getElementById('mdoc-name').value || '').trim() || (cat + ' Document');
                const remarks = (document.getElementById('mdoc-remarks').value || '').trim() || 'Uploaded to document vault';

                c.allDocuments = c.allDocuments || [];
                c.allDocuments.unshift({
                  id: 'DOC-' + Date.now().toString().slice(-4),
                  name: name,
                  category: cat,
                  uploadedBy: p.user.name,
                  uploadDate: new Date().toISOString().slice(0, 10),
                  size: '2.4 MB',
                  file: name.replace(/[^a-zA-Z0-9]/g, '_') + '.pdf',
                  status: 'Verified',
                  verifiedBy: p.user.name,
                  remarks: remarks,
                  annotations: []
                });

                TP.closeAll();
                TP.toast('Document "' + name + '" uploaded to Document Centre', 'check');
                root.querySelector('#pane').innerHTML = panes.documents();
                bind();
              };
            }
          };
        }

        // 22. Liability Decision Quick Toggles
        const btnAdmit = root.querySelector('#btn-set-liab-admit');
        const btnContest = root.querySelector('#btn-set-liab-contest');
        const btnPandr = root.querySelector('#btn-set-liab-pandr');
        if (btnAdmit) btnAdmit.onclick = () => { lia.decision = 'Admit'; TP.toast('Liability decision set to Admit', 'check'); root.querySelector('#pane').innerHTML = panes.liability(); bind(); };
        if (btnContest) btnContest.onclick = () => { lia.decision = 'Contest'; TP.toast('Liability decision set to Contest', 'alert'); root.querySelector('#pane').innerHTML = panes.liability(); bind(); };
        if (btnPandr) btnPandr.onclick = () => { lia.decision = 'Contest with pay-and-recover'; TP.toast('Contest with Pay & Recover set', 'shield'); root.querySelector('#pane').innerHTML = panes.liability(); bind(); };
      };

      bind();
      setTimeout(updateClaim360ScrollHeight, 0);
      window.addEventListener('resize', updateClaim360ScrollHeight);
    };

    return { html, after };
  };
})();
