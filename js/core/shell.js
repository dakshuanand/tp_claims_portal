/* ============================================================
   App shell: sidebar + topbar (+ global actions)
   ============================================================ */
(function () {
  'use strict';
  const TP = (window.TP = window.TP || {});
  const { icon, esc } = TP;

  const isSidebarCollapsed = () => { try { return localStorage.getItem('tp-sidebar-collapsed') === '1'; } catch (e) { return false; } };
  const dens = () => { try { return localStorage.getItem('tp-density') === '1'; } catch (e) { return false; } };
  TP.ctx = { persona: null };

  TP.alertsOf = (p, n) => {
    const TXT = {
      ws_due: c => 'MACT written statement reply due – ' + c.court, under_trial: c => 'Hearing on ' + TP.fmtDate(c.hearing) + ' – ' + c.court, award_compliance: () => 'Award deposit due – interest provisioning running',
      payment_failed: () => 'Bank returned the payment – re-issue required', under_investigation: c => 'Investigation report pending – ' + c.ps, policy_validation: () => 'Policy / DL verification pending (PAS · Sarathi)',
      intimated: () => 'New intimation awaiting registration', nbnr: () => 'NBNR – policy not found, resolve or withdraw', liability_assessment: () => 'Liability assessment pending – s.149 check',
      quantum_assessment: () => 'Quantum computation pending sign-off', pending_approval: () => 'Settlement offer awaiting DoA approval', petition_received: () => 'Summons received – appoint panel advocate',
      recovery_pending: () => 'Recovery follow-up with owner due', registered: () => 'Reserve review pending after registration', offer_made: () => 'Offer communicated – awaiting claimant response', lok_adalat: c => 'Lok Adalat sitting – ' + c.court, appeal: () => 'Appeal limitation period approaching'
    };
    return TP.scopeOf(p).filter(c => c.dueIn !== null && c.status !== 'paid').map(c => ({ c, s: TP.sla(c, p.slug) }))
      .sort((a, b) => (b.c.alert ? 1 : 0) - (a.c.alert ? 1 : 0) || a.s.d - b.s.d || (a.c.priority > b.c.priority ? 1 : -1)).slice(0, n || 4)
      .map(({ c, s }) => ({ c, s, text: c.alert || (TXT[c.status] ? TXT[c.status](c) : 'Action required') }));
  };

  TP.shell = (p, view, title, content, opts) => {
    opts = opts || {};
    const q = opts.q || {};
    const stage = (q.stage || '').toLowerCase();
    const statusQ = (q.status || '').toLowerCase();
    const qn = p.slug === 'claims_handler'
      ? TP.scopeOf(p).filter(c => (typeof TP.ownerOf === 'function' ? TP.ownerOf(c, p) === p.user.name : c.handler === p.user.name)).length
      : TP.scopeOf(p).filter(c => p.scope === 'all' ? c.pending : true).length;
    const al = TP.alertsOf(p, 3);

    // Availability status
    const PRESENCE_STATUSES = [
      { id: 'online', label: 'Online', color: '#10b981' },
      { id: 'away', label: 'Away', color: '#f59e0b' },
      { id: 'busy', label: 'Busy', color: '#ef4444' },
      { id: 'offline', label: 'Offline', color: '#94a3b8' }
    ];
    let savedPresence = 'online';
    try { savedPresence = localStorage.getItem('tp-user-presence') || 'online'; } catch (e) { }
    const currPresence = PRESENCE_STATUSES.find(s => s.id === savedPresence) || PRESENCE_STATUSES[0];

    const TP_PROFILE_ROLES = [
      { id: 'claims_handler', label: 'Claims Handler', slug: 'claims_handler' },
      { id: 'intimation_user', label: 'Claims Intimation User', slug: 'intimation_user' },
      { id: 'call_centre', label: 'Call Centre', slug: 'call_centre' },
      { id: 'claims_manager', label: 'Claims Manager', slug: 'claims_manager' },
      { id: 'claims_approver', label: 'Claims Approver', slug: 'claims_approver' },
      { id: 'liability_assessor', label: 'Liability Assessor', slug: 'liability_assessor' },
      { id: 'legal_officer', label: 'Legal / Litigation Officer', slug: 'legal_officer' },
      { id: 'surveyor', label: 'Surveyor / Loss Assessor', slug: 'surveyor' },
      { id: 'advocate', label: 'Advocate / Legal Representative', slug: 'advocate' },
      { id: 'finance', label: 'Finance / Payment User', slug: 'finance' },
      { id: 'recovery', label: 'Recovery Officer', slug: 'recovery' },
      { id: 'mis', label: 'MIS / Reporting User', slug: 'mis' },
      { id: 'admin', label: 'Admin User', slug: 'admin' },
      { id: 'qc', label: 'QC Reviewer', slug: 'qc' },
      { id: 'investigation_unit', label: 'Investigation Unit', slug: 'investigation_unit' },
      { id: 'investigation', label: 'Investigation Officer / Investigator', slug: 'investigation' },
      { id: 'external_assessor', label: 'External Expert / Assessor', slug: 'external_assessor' }
    ];
    let savedRoleId = '';
    try { savedRoleId = localStorage.getItem('tp-selected-role') || ''; } catch (e) { }
    const activeRole = TP_PROFILE_ROLES.find(r => r.id === savedRoleId && r.slug === p.slug)
      || TP_PROFILE_ROLES.find(r => r.slug === p.slug)
      || TP_PROFILE_ROLES.find(r => r.id === 'claims_handler');
    const displayEmail = (p.user && p.user.email) || `${(p.user && p.user.name ? p.user.name.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '') : p.slug)}@smartclaims.com`;

    const isIntNav = view === 'queue' && stage === 'intimation';
    const isValNav = view === 'queue' && stage === 'validation';
    const isInvNav = view === 'queue' && stage === 'investigation';
    const isLiabNav = view === 'queue' && (stage === 'liability' || statusQ.includes('liability_assessment') || statusQ.includes('quantum_assessment'));
    const isLegalQueueNav = view === 'queue' && stage === 'legal';
    const isSettleNav = view === 'queue' && stage === 'settlement';
    const isClosureNav = view === 'queue' && stage === 'closure';
    const isBaseQueue = view === 'queue' && !isIntNav && !isValNav && !isInvNav && !isLiabNav && !isLegalQueueNav && !isSettleNav && !isClosureNav;

    const showReports = typeof TP.reportsOf === 'function'
      ? TP.reportsOf(p).length > 0
      : (p.slug === 'mis' || p.slug === 'claims_manager' || p.slug === 'legal_officer' || p.slug === 'finance' || p.slug === 'recovery' || p.slug === 'investigation');

    const isManager = p.slug === 'claims_manager';
    const isDemo = q.demo === '1' || (typeof location !== 'undefined' && /demo=1/.test(location.search || location.hash || ''));
    let navItems;
    if (isManager) {
      const mgrScope = TP.scopeOf(p);
      const unassignedCount = mgrScope.filter(c => !(typeof TP.ownerOf === 'function' ? TP.ownerOf(c, p) : c.handler)).length;
      const onHoldCount = mgrScope.filter(c => c.onHold).length;
      const breachedCount = mgrScope.filter(c => TP.sla(c, p.slug).state === 'breached').length;
      const pendingAppCount = typeof TP.approvalPendencyOf === 'function'
        ? mgrScope.filter(c => !!TP.approvalPendencyOf(c)).length
        : mgrScope.filter(c => c.status === 'pending_approval').length;

      navItems = [
        { id: 'dashboard', label: 'Dashboard', icon: 'grid', href: `#/p/${p.slug}`, active: view === 'dashboard' },
        { id: 'queue', label: 'Team Work Queue', icon: 'clipboard', href: `#/p/${p.slug}/queue`, badge: unassignedCount + onHoldCount, active: view === 'queue' || view === 'claims' },
        { id: 'allocation', label: 'Allocation & Routing', icon: 'sliders', href: `#/p/${p.slug}/allocation`, badge: unassignedCount, active: view === 'allocation' },
        { id: 'approvals', label: 'Approvals', icon: 'shieldCheck', href: `#/p/${p.slug}/approvals`, badge: pendingAppCount, active: view === 'approvals' },
        { id: 'sla', label: 'SLA & TAT', icon: 'clock', href: `#/p/${p.slug}/sla`, badge: breachedCount, active: view === 'sla' },
        { id: 'providers', label: 'Providers & Panel', icon: 'users', href: `#/p/${p.slug}/providers`, active: view === 'providers' },
        { id: 'legal', label: 'Legal Workbench', icon: 'gavel', href: `#/p/${p.slug}/legal`, active: view === 'legal' },
        { id: 'reports', label: 'Reports & MIS', icon: 'chart', href: `#/p/${p.slug}/reports`, active: view === 'reports' },
        ...(isDemo ? [
          { id: 'capabilities', label: 'Requirements', icon: 'layers', href: `#/p/${p.slug}/capabilities`, active: view === 'capabilities' },
          { id: 'persona-hub', label: 'Persona Hub', icon: 'home', href: '#/', active: false }
        ] : [])
      ];
    } else if (p.slug === 'claims_handler') {
      // Locked Claims Handler Sidebar Navigation (unchanged)
      navItems = [
        {
          id: 'dashboard',
          label: 'Dashboard',
          icon: 'grid',
          href: `#/p/${p.slug}`,
          active: view === 'dashboard'
        },
        {
          id: 'queue',
          label: 'My Work Queue',
          icon: 'clipboard',
          href: `#/p/${p.slug}/queue`,
          badge: qn,
          active: isBaseQueue
        },
        ...(p.canCreate ? [{
          id: 'new-claim',
          label: p.createLabel || 'New Claim',
          icon: 'plus',
          href: 'javascript:void(0)',
          act: 'new-claim',
          cls: 'nav-new-claim',
          active: view === 'intimation'
        }] : []),
        {
          id: 'claims',
          label: 'All Claims',
          icon: 'folder',
          href: `#/p/${p.slug}/claims`,
          active: view === 'claims' || view === 'claim'
        },
        {
          id: 'intimation',
          label: 'Intimation',
          icon: 'inbox',
          href: `#/p/${p.slug}/queue?stage=Intimation`,
          active: isIntNav
        },
        {
          id: 'validation',
          label: 'Validation',
          icon: 'shieldCheck',
          href: `#/p/${p.slug}/queue?stage=Validation`,
          active: isValNav
        },
        {
          id: 'investigation',
          label: 'Investigation',
          icon: 'search',
          href: `#/p/${p.slug}/queue?stage=Investigation`,
          active: isInvNav
        },
        {
          id: 'liability-quantum',
          label: 'Liability & Quantum',
          icon: 'scale',
          href: `#/p/${p.slug}/queue?stage=Liability`,
          active: isLiabNav
        },
        {
          id: 'legal',
          label: 'Legal & Litigation',
          icon: 'gavel',
          href: `#/p/${p.slug}/queue?stage=Legal`,
          active: isLegalQueueNav || view === 'legal'
        },
        {
          id: 'settlement',
          label: 'Settlement',
          icon: 'banknote',
          href: `#/p/${p.slug}/queue?stage=Settlement`,
          active: isSettleNav
        },
        {
          id: 'closure',
          label: 'Closure',
          icon: 'checkCircle',
          href: `#/p/${p.slug}/queue?stage=Closure`,
          active: isClosureNav
        },
        ...(showReports ? [{
          id: 'reports',
          label: 'Reports & MIS',
          icon: 'chart',
          href: `#/p/${p.slug}/reports`,
          active: view === 'reports'
        }] : [])
      ];
    } else {
      // Role-scoped dedicated multi-page navigation (leaves claims_handler and claims_manager untouched)
      navItems = TP.roleNavItems
        ? TP.roleNavItems(p, view, q, qn, isDemo)
        : [
            { id: 'dashboard', label: 'Workspace', icon: 'grid', href: `#/p/${p.slug}`, active: view === 'dashboard' },
            { id: 'queue', label: 'Work Queue', icon: 'clipboard', href: `#/p/${p.slug}/queue`, badge: qn, active: view === 'queue' },
            { id: 'claims', label: 'All Claims', icon: 'folder', href: `#/p/${p.slug}/claims`, active: view === 'claims' || view === 'claim' }
          ];
    }

    const isClaimView = view === 'claim';
    const isHandlerDash = view === 'dashboard' && p.slug === 'claims_handler';

    return `
<div class="app ${isClaimView ? 'app-claim-view' : (isSidebarCollapsed() ? 'sidebar-collapsed' : '')} ${isHandlerDash ? 'is-handler-dash' : ''} ${dens() ? 'compact' : ''}" id="app">
  ${isClaimView ? (opts.railHtml || '') : `
  <aside class="sidebar" role="navigation" aria-label="Primary navigation">
    <div class="side-brand">
      <a class="side-brand-link" href="#/p/${p.slug}" title="Motor TP Claims · Third Party Insurance Portal">
        <span class="brand-badge brand-shield-car" aria-hidden="true">
          <svg class="svg" width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M12 2.5 4.5 5.5v5.8c0 4.6 3.1 8.5 7.5 9.9 4.4-1.4 7.5-5.3 7.5-9.9V5.5L12 2.5Z" fill="#2563eb" fill-opacity="0.16" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round"/>
            <path d="M7.8 14.2v-2.4l1.1-2.3h6.2l1.1 2.3v2.4M7 14.2h10v1.5H7z" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="9.2" cy="12.7" r=".7" fill="#ffffff"/><circle cx="14.8" cy="12.7" r=".7" fill="#ffffff"/>
          </svg>
        </span>
        <span class="side-brand-text">
          <span class="brand-title">Motor TP Claims</span>
        </span>
      </a>
      <button type="button" class="side-collapse-btn" data-act="toggle-sidebar" title="Toggle sidebar" aria-label="Toggle sidebar">
        ${icon('chevronLeft', 14)}
      </button>
    </div>

    <nav class="nav">
      ${navItems.map(item => `
        <a href="${item.href}" class="${item.cls ? item.cls + ' ' : ''}${item.active ? 'active' : ''}" ${item.act ? `data-act="${item.act}"` : ''} title="${esc(item.label)}" ${item.active ? 'aria-current="page"' : ''}>
          ${icon(item.icon, 16)}
          <span class="lbl">${esc(item.label)}</span>
          ${item.badge !== undefined && item.badge !== null ? `<span class="count">${item.badge}</span>` : ''}
        </a>
      `).join('')}
    </nav>
  </aside>`}

  <div class="main-col">
    <header class="topbar">
      <div class="topbar-left">
        ${opts.hideTitle ? '' : title ? `
          <div class="topbar-title-wrap">
            <h1>${esc(title)}</h1>
            ${opts.sub ? `<p class="sub">${esc(opts.sub)}</p>` : ''}
          </div>
        ` : `
          <div class="topbar-title-wrap">
            <h1>Motor TP Claims</h1>
            <p class="sub">Third Party Claims Portal</p>
          </div>
        `}
      </div>
      <div class="top-right">
        <button type="button" class="icon-btn topbar-search-btn" data-act="search" title="Search claims (Ctrl+K)" aria-label="Search claims">${icon('search', 18)}</button>
        <div class="topbar-notif-wrap" style="position:relative">
          <button type="button" class="icon-btn" data-act="menu" data-menu="notif" title="Notifications" aria-label="Notifications">${icon('bell', 18)}<span class="badge">${al.length}</span></button>
          <div class="menu notif" id="m-notif"><h6>SLA &amp; TAT alerts</h6>${al.map(a => `<a class="n-item" href="#/p/${p.slug}/claim/${a.c.slug}"><div class="dot-ic" style="--c:${TP.SLA_COLOR[a.s.state]}">${icon('alert', 16)}</div><div><b>${a.c.id}</b> · ${a.s.label}<small>${esc(a.text)}</small></div></a>`).join('') || '<div class="empty">No alerts</div>'}</div>
        </div>
        <div class="user-profile-anchor">
          <button type="button" class="user topbar-profile-trigger" data-act="menu" data-menu="user" title="${esc(p.user.name)} · ${esc(activeRole.label)}" aria-haspopup="true" aria-expanded="false">
            <div class="avatar-wrap">
              <div class="avatar" style="background:${p.color || '#2563eb'}">${p.initials || TP.initials(p.user.name)}</div>
              <span class="presence-dot header-presence-dot" id="header-presence-dot" style="background:${currPresence.color}"></span>
            </div>
            <div class="who">
              <b>${esc(p.user.name)}</b>
              <span>${esc(activeRole.label)}</span>
            </div>
            <span class="chevron-arrow">${icon('chevronDown', 13)}</span>
          </button>

          <div class="menu profile-dropdown topbar-profile-menu" id="m-user" data-stop>
            <div class="pmenu-header">
              <div class="pmenu-user-row">
                <div class="avatar pmenu-user-avatar" style="background:${p.color || '#2563eb'}">${p.initials || TP.initials(p.user.name)}</div>
                <div class="pmenu-user-details">
                  <div class="pmenu-user-name">${esc(p.user.name)}</div>
                  <div class="pmenu-user-email">${esc(displayEmail)}</div>
                </div>
              </div>
              <div class="pmenu-status-section">
                <button type="button" class="pmenu-status-pill" data-act="toggle-presence-dropdown" aria-haspopup="true">
                  <span class="presence-dot" id="pmenu-status-dot" style="background:${currPresence.color}"></span>
                  <span class="pmenu-status-text" id="pmenu-status-label">${esc(currPresence.label)}</span>
                  <span class="pmenu-status-arrow">${icon('chevronDown', 12)}</span>
                </button>
                <div class="pmenu-presence-dropdown" id="pmenu-presence-dropdown" style="display:none">
                  ${PRESENCE_STATUSES.map(st => `
                    <div class="pmenu-presence-opt ${st.id === currPresence.id ? 'active' : ''}" data-act="select-presence" data-presence="${st.id}">
                      <span class="presence-dot" style="background:${st.color}"></span>
                      <span class="pmenu-presence-name">${esc(st.label)}</span>
                      ${st.id === currPresence.id ? `<span class="pmenu-presence-check">${icon('check', 13)}</span>` : ''}
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>

            <div class="pmenu-divider"></div>
            <div class="pmenu-section-heading">Select Role</div>
            <div class="pmenu-role-list" id="pmenu-role-list" role="radiogroup" aria-label="Select Role">
              ${TP_PROFILE_ROLES.map(r => {
                const isSel = r.id === activeRole.id;
                return `
                  <button type="button" class="pmenu-role-opt ${isSel ? 'active' : ''}" data-act="select-role" data-role-id="${esc(r.id)}" data-role-slug="${esc(r.slug)}" data-role-label="${esc(r.label)}" role="radio" aria-checked="${isSel ? 'true' : 'false'}">
                    <input type="radio" class="pmenu-role-input" name="tp-profile-role" value="${esc(r.id)}" ${isSel ? 'checked' : ''} tabindex="-1" aria-hidden="true">
                    <span class="pmenu-role-name">${esc(r.label)}</span>
                  </button>`;
              }).join('')}
            </div>

            <div class="pmenu-divider"></div>
            <a href="javascript:void(0)" class="pmenu-nav-link" data-act="pmenu-settings">
              <span class="pmenu-nav-icon">${icon('settings', 16)}</span>
              <span class="pmenu-nav-text">Settings</span>
            </a>
            <div class="pmenu-sub-divider"></div>
            <a href="javascript:void(0)" class="pmenu-nav-link danger" data-act="sign-out">
              <span class="pmenu-nav-icon">${icon('logout', 16)}</span>
              <span class="pmenu-nav-text">Logout</span>
            </a>
          </div>
        </div>
      </div>
    </header>
    <main class="content" id="view">${content}</main>
  </div>
</div>`;
  };

  /* ---------- New claim (FNOL) – 3-Step Workflow ---------- */
  const ADVOCATE_MASTER = [
    { court: 'Chennai MACT / High Court', name: 'Adv. R. Sankaranarayanan', contact: '+91 98410 44210 · High Court / MACT Chennai' },
    { court: 'Chennai MACT / High Court', name: 'Adv. M. Jayakumar', contact: '+91 94441 55320 · District Court / MACT Chennai' },
    { court: 'Coimbatore MACT', name: 'Adv. K. Venkatesh', contact: '+91 97910 88301 · Coimbatore MACT / Principal Court' },
    { court: 'Madurai Bench / MACT', name: 'Adv. Priya Sharma', contact: '+91 98200 11492 · Madurai Bench High Court' },
    { court: 'Salem MACT', name: 'Adv. S. Ramanathan', contact: '+91 94430 77120 · Salem District & Sessions MACT' }
  ];
  const ADVOCATE_COURTS = [...new Set(ADVOCATE_MASTER.map(a => a.court))];

  /* Predefined Demo Policy Records (#Demo Mode) */
  const DEMO_POLICIES = {
    demo1: {
      key: 'demo1',
      label: 'Demo Policy 1 (Private Car - Creta Package)',
      policyNumber: 'POL-DEMO-2024-001',
      insured: 'R. Balasubramanian',
      contact: '+91 98401 84210 · r.bala@example.com',
      startDate: '15-Jan-2024',
      endDate: '14-Jan-2025',
      period: '15-Jan-2024 to 14-Jan-2025',
      coverType: 'Comprehensive Motor Package Policy',
      premiumStatus: 'Realised & Active · 64VB Confirmed',
      endorsements: 'IMT-28 (Legal liability to paid driver), IMT-29 (Non-fare paying passengers), IMT-22 (Compulsory deductible)',
      tppdLimit: '₹ 7.50 Lakhs (Statutory unlimited for bodily injury/death)',
      tpCoverage: 'Statutory Unlimited Bodily Injury & Death · ₹7.50L TPPD Limit (Active)',
      legalLiability: 'Paid Driver (IMT-28), Cleaner / Conductor (Active)',
      paCovers: 'Owner-Driver ₹ 15.00 Lakhs · Unnamed Passengers ₹ 2.00 Lakhs/seat (4 seats)',
      coverageApplicability: {
        paidDriver: true,
        cleaner: true,
        employees: false,
        nonFarePassengers: true,
        paCoverage: true
      },
      vehicle: 'TN 09 AB 1234',
      makeModel: 'Hyundai Creta 1.5 SX (Petrol)',
      chassisNumber: 'ME4JF516629188420',
      engineNumber: 'G4LA881920334',
      chassisEngine: 'ME4JF516629188420 / G4LA881920334',
      vehicleClass: 'Private Car (4 Wheeler LMV)',
      vehicleOwner: 'R. Balasubramanian',
      permitValidity: 'Not Required (Private LMV)',
      permitStatus: 'Passed',
      fitnessValidity: 'Valid up to 12-Feb-2038 (15 Years)',
      fitnessStatus: 'Passed',
      taxValidity: 'Life Time Tax Paid (Valid on Accident Date)',
      taxStatus: 'Passed',
      vahanMatchStatus: 'Passed',
      driverDl: 'DL-0420110012345',
      dlValidity: 'Valid up to 14-Aug-2032',
      dlVehicleClass: 'LMV-NT, MCWG',
      dlTransportEndorsement: 'Not Applicable (Non-Transport LMV)',
      dlGenuineness: 'Sarathi Verification: Genuine & Active',
      dlStatus: 'Passed',
      prevOwner: 'None (Original First Purchaser)',
      currOwner: 'R. Balasubramanian (On RC)',
      ownershipTransferDate: 'N/A (First Owner)',
      ownershipEndorsementStatus: 'Endorsed in PAS: Passed (Clean Ownership Record)',
      driverName: 'K. Senthil Nathan',
      driverRelWithOwner: 'Paid Driver (IMT-28)',
      authorisedDriver: 'Yes'
    },
    demo2: {
      key: 'demo2',
      label: 'Demo Policy 2 (Commercial Goods - Tata 407)',
      policyNumber: 'POL-DEMO-2024-002',
      insured: 'Venkateswara Logistics Pvt Ltd',
      contact: '+91 94441 55210 · fleet@venkateswaralogistics.in',
      startDate: '01-Apr-2024',
      endDate: '31-Mar-2025',
      period: '01-Apr-2024 to 31-Mar-2025',
      coverType: 'Motor Commercial Goods Carrying Vehicle – Liability Only',
      premiumStatus: 'Realised & Active · 64VB Confirmed',
      endorsements: 'IMT-28 (Paid driver), IMT-39 (Legal liability to employees/coolies), IMT-40 (Hazardous goods transport authorization)',
      tppdLimit: '₹ 7.50 Lakhs (Statutory unlimited for bodily injury/death)',
      tpCoverage: 'Statutory Unlimited Bodily Injury & Death · Commercial Goods Carrier Schedule (Active)',
      legalLiability: 'Paid Driver (IMT-28), Cleaner (IMT-39), 2 Coolies/Loaders covered',
      paCovers: 'Paid Driver PA ₹ 2.00 Lakhs · Cleaner / Helpers Covered under WC Act',
      coverageApplicability: {
        paidDriver: true,
        cleaner: true,
        employees: true,
        nonFarePassengers: false,
        paCoverage: true
      },
      vehicle: 'TN 22 BZ 9876',
      makeModel: 'Tata 407 LPT BS-VI Light Commercial Vehicle',
      chassisNumber: 'MAT613028L9E01244',
      engineNumber: '4SPCR08765432',
      chassisEngine: 'MAT613028L9E01244 / 4SPCR08765432',
      vehicleClass: 'Goods Carrier / Commercial Vehicle (LGV)',
      vehicleOwner: 'Venkateswara Logistics Pvt Ltd',
      permitValidity: 'State Goods Carriage Permit Valid up to 28-Feb-2028',
      permitStatus: 'Passed',
      fitnessValidity: 'Fitness Certificate Valid up to 15-Mar-2026',
      fitnessStatus: 'Passed',
      taxValidity: 'Quarterly Road Tax Paid up to 30-Jun-2025 (Valid on Accident Date)',
      taxStatus: 'Passed',
      vahanMatchStatus: 'Passed',
      driverDl: 'TN-0720180098761',
      dlValidity: 'Valid up to 19-Nov-2028 (Transport)',
      dlVehicleClass: 'TRANS, LMV-GV, HGMV',
      dlTransportEndorsement: 'Valid Commercial Transport Endorsement (Hazardous chemical authorized)',
      dlGenuineness: 'Sarathi Verification: Genuine & Active Commercial License',
      dlStatus: 'Passed',
      prevOwner: 'None (Registered to Company)',
      currOwner: 'Venkateswara Logistics Pvt Ltd',
      ownershipTransferDate: 'N/A (Corporate Fleet Ownership)',
      ownershipEndorsementStatus: 'Endorsed in PAS: Passed (Commercial Schedule Verified)',
      driverName: 'M. Dharmalingam',
      driverRelWithOwner: 'Authorized Employee',
      authorisedDriver: 'Yes'
    }
  };

  const applyDemoPolicy = (demoKey, s, p) => {
    const demo = DEMO_POLICIES[demoKey];
    if (!demo || !s) return;

    s.demoMode = demoKey;
    s.isDemoMode = true;
    s.searchType = 'pol';
    s.searchQuery = demo.policyNumber;
    s.policySearched = true;
    s.policyFound = true;
    s.policyState = 'found_valid';
    s.policyValidationStatus = 'valid';
    s.policyUnknownLinkLater = false;
    s.isNbnr = false;
    s.tpCoverValid = true;

    // Policy details
    s.policy = demo.policyNumber;
    s.insured = demo.insured;
    s.insuredContact = demo.contact;
    s.startDate = demo.startDate;
    s.endDate = demo.endDate;
    s.period = demo.period;
    s.coverType = demo.coverType;
    s.premiumStatus = demo.premiumStatus;
    s.endorsements = demo.endorsements;
    s.tppdLimit = demo.tppdLimit;
    s.tpCoverage = demo.tpCoverage;
    s.legalLiability = demo.legalLiability;
    s.paCovers = demo.paCovers;
    s.coverageApplicability = Object.assign({}, demo.coverageApplicability);

    // Vehicle details
    s.vehicle = demo.vehicle;
    s.makeModel = demo.makeModel;
    s.chassisNumber = demo.chassisNumber;
    s.engineNumber = demo.engineNumber;
    s.chassisEngine = demo.chassisEngine;
    s.vehicleClass = demo.vehicleClass;
    s.vehicleOwner = demo.vehicleOwner;
    s.owner = demo.vehicleOwner;
    s.permitValidity = demo.permitValidity;
    s.permitStatus = demo.permitStatus;
    s.fitnessValidity = demo.fitnessValidity;
    s.fitnessStatus = demo.fitnessStatus;
    s.taxValidity = demo.taxValidity;
    s.taxStatus = demo.taxStatus;
    s.vahanMatchStatus = demo.vahanMatchStatus;

    // Driving licence verification
    s.driverDl = demo.driverDl;
    s.dlValidity = demo.dlValidity;
    s.dlVehicleClass = demo.dlVehicleClass;
    s.dlTransportEndorsement = demo.dlTransportEndorsement;
    s.dlGenuineness = demo.dlGenuineness;
    s.dlStatus = demo.dlStatus;

    // Ownership transfer & driver
    s.prevOwner = demo.prevOwner;
    s.currOwner = demo.currOwner;
    s.ownershipTransferDate = demo.ownershipTransferDate;
    s.ownershipEndorsementStatus = demo.ownershipEndorsementStatus;
    s.driverName = demo.driverName;
    s.driverRelWithOwner = demo.driverRelWithOwner;
    s.authorisedDriver = demo.authorisedDriver;

    // Pre-fill intimator details if empty
    if (!s.intimatorName) s.intimatorName = demo.insured;
    if (!s.intimatorPhone) s.intimatorPhone = demo.contact.split('·')[0].trim();

    TP.renderFnolModal(p || TP.ctx.persona);
    TP.toast(`Demo Mode: Loaded ${demo.label} with verified PAS & registry records`, 'shieldCheck');
  };

  const fmtDMY = (dStr) => {
    if (!dStr) return '—';
    if (typeof dStr === 'string' && /^\d{2}-\d{2}-\d{4}$/.test(dStr.trim())) return dStr.trim();
    const d = new Date(dStr);
    if (isNaN(d.getTime())) return dStr;
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  };

  const shortenLocation = (loc) => {
    if (!loc || !loc.trim()) return '—';
    const rawParts = loc.split(',').map(p => p.trim()).filter(Boolean);
    if (rawParts.length <= 2) return rawParts.join(', ');
    const clean = rawParts.filter(p => !/^\d{5,6}$/.test(p) && !/^(india|tamil nadu|karnataka|maharashtra|delhi|andhra pradesh|kerala|telangana)$/i.test(p));
    if (clean.length === 0) return rawParts[0];
    if (clean.length <= 2) return clean.join(', ');
    return `${clean[0]}, ${clean[clean.length - 1]}`;
  };

  TP.fnolState = null;

  TP.initFnolState = () => ({
    step: 1,
    reviewConfirmed: false,
    channel: 'Portal / App',
    searchType: 'pol', // 'pol' | 'veh' | 'chass' | 'eng' | 'mob'
    searchQuery: '',
    demoMode: '',
    isDemoMode: false,

    // 4 Primary Policy States:
    // 'initial': Before policy search (hide policy details)
    // 'found_valid': Valid policy fetched from PAS
    // 'link_later': Policy not known, link later (notification pending identification)
    // 'nbnr': Confirmed NBNR or explicit registration failure
    // 'found_failed': Policy found but validation failed (expired/OD/mismatch)
    policyState: 'initial',
    policySearched: false,
    policyFound: false,
    policyUnknownLinkLater: false,
    policyValidationStatus: null, // null | 'valid' | 'failed'
    policyValidationFailureReason: '',
    policyValidationEvidence: '',
    notificationRef: 'NOTIF-2025-' + String(Math.floor(1000 + Math.random() * 9000)),
    duplicateFound: false,
    duplicateClaims: [],
    configuredDelayDays: (window.TP && window.TP.CONFIG && window.TP.CONFIG.intimationDelayDays) || 30,

    // Step 1: Policy Details (Read-only from PAS when fetched)
    policy: '',
    insured: '',
    insuredContact: '',
    coverType: '',
    startDate: '',
    endDate: '',
    period: '',
    premiumStatus: '',
    endorsements: '',
    tppdLimit: '',
    tpCoverage: '',
    legalLiability: '',
    paCovers: '',

    // Step 1: Legal Liability & PA Coverage Panel
    coverageApplicability: {
      paidDriver: true,
      cleaner: true,
      employees: false,
      nonFarePassengers: true,
      paCoverage: true
    },

    // Step 1: Vehicle Verification (VAHAN & PAS)
    vehicle: '',
    makeModel: '',
    chassisNumber: '',
    engineNumber: '',
    chassisEngine: '',
    vehicleOwner: '',
    vehicleClass: '',
    permitValidity: '',
    permitStatus: 'Passed',
    fitnessValidity: '',
    fitnessStatus: 'Passed',
    taxValidity: '',
    taxStatus: 'Passed',
    vahanMatchStatus: 'Passed',

    // Step 1: Driving Licence Verification (Sarathi)
    driverDl: '',
    dlValidity: '',
    dlVehicleClass: '',
    dlTransportEndorsement: '',
    dlGenuineness: '',
    dlStatus: 'Passed',

    // Step 1: Ownership Transfer & Driver Authorisation
    prevOwner: '',
    currOwner: '',
    ownershipTransferDate: '',
    ownershipEndorsementStatus: '',
    driverName: '',
    driverRelWithOwner: 'Paid Driver (IMT-28)',
    authorisedDriver: 'Yes',

    // Intimator Details
    intimatorName: '',
    intimatorPhone: '',
    intimatorEmail: '',
    intimatorRel: 'Insured / Policyholder',

    // Channel-specific source fields
    sourceEdarRef: '',
    sourceFir: '',
    sourcePs: '',
    sourceFarRef: '',
    sourceFarPs: '',
    sourceCourt: '',
    sourceCaseNo: '',
    sourcePetitionDate: '',
    sourceSummonsDate: '',
    sourceNextDate: '',
    sourceOdClaim: '',

    // NBNR Details
    isNbnr: false,
    nbnrReason: 'Policy Not Found',
    nbnrRemarks: '',

    // Claimant & Victims (Multiple support)
    claimant: '',
    claimantContact: '',
    claimantType: 'Injured Victim',
    victimCount: 1,
    victims: [
      { name: '', age: '', gender: 'Male', occupation: '', income: '', contact: '', relation: 'Self (Claimant)' }
    ],

    // Appointments
    advocateCourt: 'Chennai MACT / High Court',
    advocate: '',
    advocateContact: '',
    investigator: 'Investigation System Referral',
    investigatorContact: 'Dispatched on registration',

    // Step 2: Accident Information
    accDate: new Date(Date.now() - 864e5).toISOString().slice(0, 10),
    accTime: '14:30',
    addrLine1: 'Anna Salai',
    addrLine2: 'Guindy Industrial Estate',
    landmark: 'Near Guindy Junction Traffic Signal',
    area: 'Guindy',
    city: 'Chennai',
    district: 'Chennai',
    state: 'Tamil Nadu',
    pincode: '600032',
    country: 'India',
    lat: '13.006700',
    lng: '80.202100',
    place: 'Anna Salai, Guindy Industrial Estate, Guindy, Chennai, Tamil Nadu - 600032',
    spotDetails: 'Near Guindy Junction Traffic Signal, Southbound lane',
    accNote: '',
    vehiclesInvolved: 2,
    ps: 'Guindy Traffic Investigation PS',
    fir: 'FIR 214/2025',
    edarRef: '',

    // Step 2: Loss Type & Sub-loss options for Combination
    loss: 'Bodily injury',
    lossCategories: ['Simple Injury'],
    valueBand: 'Medium (₹ 2L - ₹ 10L)',
    isSeriousInjury: '0',
    combinationIncludesDeath: '0',
    combinationIncludesInjury: '1',
    combinationIncludesTppd: '0',

    // Step 2: Death Details (Conditional)
    deathDetails: {
      postMortemNo: '',
      deceasedOccupation: '',
      annualIncome: '',
      legalHeirs: [
        { name: '', age: '', relationship: 'Spouse', dependency: 'Fully Dependent', proofDoc: null }
      ]
    },

    // Step 2: Injury & Treatment Details (Conditional)
    injuryDetails: {
      injuryNature: '',
      hospitalName: '',
      treatmentPeriod: '',
      treatmentStatus: '',
      mlcRef: '',
      disabilityClaimed: '',
      medicalNotes: ''
    },

    // Step 2: Third-Party Property Damage (Conditional)
    propertyDetails: {
      propDescription: '',
      propType: 'Motor Vehicle (Two Wheeler)',
      ownerDetails: '',
      estimatedLoss: '',
      claimedAmount: '',
      photos: []
    },

    // Step 2: Insured Vehicle Driver Details
    driverEmploymentType: 'Paid Driver',
    alcoholInvolvement: 'No',

    // Step 2: Other Vehicles & Insurers
    otherVehicles: [
      { regNo: 'TN 07 BK 9011', owner: 'M. Senthilkumar', insurer: 'ICICI Lombard General Insurance', policyNo: 'POL/3004/2024/91244' }
    ],

    // Step 2: Witness Details
    witnesses: [
      { name: 'K. Balaji', phone: '+91 94441 55210', statement: 'Witnessed collision after motorcycle braked suddenly at intersection.', statementDoc: 'Witness_Statement_Balaji.pdf' }
    ],

    // Documents
    documents: {
      fir: null,
      far: null,
      statement: null,
      sitePlan: { name: 'Accident_Spot_Rough_Sketch.pdf', size: '1.8 MB' },
      accidentPhotos: { name: 'Spot_Photographs_4Nos.pdf', size: '4.2 MB' },
      supporting: null
    },

    isDelay: false,
    delayDays: 1,
    delayReason: 'Hospitalisation of claimant / injured',
    delayExplanation: '',

    summons: '0',
    courtName: '',
    caseNo: '',
    petitionDate: '',
    summonsDate: '',
    courtDate: '',

    // Linked OD claim
    odClaim: 'OD/2025/00412',
    odStatus: 'Registered & Surveyed · Net Liability ₹ 84,500',
    odRepudiationReason: 'None (OD Claim Active & Approved)',

    submittedClaim: null
  });

  const evaluateNbnrStatus = (s) => {
    if (!s) return;
    // Policy unknown link later is explicitly NOT NBNR
    if (s.policyUnknownLinkLater || s.policyState === 'link_later') {
      s.isNbnr = false;
      return;
    }
    // Explicit NBNR
    if (s.policyState === 'nbnr' || s.isNbnr) {
      s.isNbnr = true;
      if (!s.nbnrReason) s.nbnrReason = 'Policy Not Found';
      return;
    }
    // Registration failure
    if (s.policyState === 'found_failed' || s.policyValidationStatus === 'failed') {
      s.isNbnr = true;
      s.nbnrReason = s.policyValidationFailureReason || 'Policy Not Found';
      return;
    }
    // Accident date check
    if (s.policyState === 'found_valid' && s.accDate && s.startDate && s.endDate) {
      const acc = new Date(s.accDate).getTime();
      const st = new Date(s.startDate).getTime();
      const ed = new Date(s.endDate).getTime();
      if (!isNaN(acc) && !isNaN(st) && !isNaN(ed)) {
        if (acc < st || acc > ed) {
          s.policyState = 'found_failed';
          s.policyValidationStatus = 'failed';
          s.policyValidationFailureReason = 'Policy Not in Force on Accident Date';
          s.policyValidationEvidence = `Policy period is ${s.startDate} to ${s.endDate}. Accident date ${fmtDMY(s.accDate)} is outside the active period.`;
          s.isNbnr = true;
          s.nbnrReason = 'Policy Not in Force on Accident Date';
          return;
        }
      }
    }
    s.isNbnr = false;
  };

  const syncFnolFromDOM = () => {
    const s = TP.fnolState;
    if (!s) return;
    const gv = (id) => (document.getElementById(id) || {}).value || '';

    // Step 1 fields
    if (document.getElementById('nc-ch')) s.channel = gv('nc-ch');
    if (document.getElementById('nc-stype')) s.searchType = gv('nc-stype');
    if (document.getElementById('nc-pol-search')) s.searchQuery = gv('nc-pol-search');
    if (document.getElementById('nc-demo-policy')) s.demoMode = gv('nc-demo-policy');

    // Policy unknown link later checkbox
    if (document.getElementById('nc-policy-unknown')) {
      s.policyUnknownLinkLater = document.getElementById('nc-policy-unknown').checked;
      if (s.policyUnknownLinkLater) {
        s.policyState = 'link_later';
        s.isNbnr = false;
      } else if (s.policyState === 'link_later') {
        s.policyState = s.policyFound ? 'found_valid' : 'initial';
      }
    }
    if (document.getElementById('nc-nbnr-reason')) s.nbnrReason = gv('nc-nbnr-reason');

    // Step 1 - F: Driver Authorisation
    if (document.getElementById('nc-driver-rel')) s.driverRelWithOwner = gv('nc-driver-rel');
    if (document.getElementById('nc-auth-driver')) s.authorisedDriver = gv('nc-auth-driver');

    // Intimator Details (Replacing Customer details)
    if (document.getElementById('nc-intimator-name')) s.intimatorName = gv('nc-intimator-name');
    if (document.getElementById('nc-intimator-phone')) s.intimatorPhone = gv('nc-intimator-phone');
    if (document.getElementById('nc-intimator-email')) s.intimatorEmail = gv('nc-intimator-email');
    if (document.getElementById('nc-intimator-rel')) s.intimatorRel = gv('nc-intimator-rel');

    // Channel-specific source fields
    if (document.getElementById('nc-src-edar')) s.sourceEdarRef = gv('nc-src-edar');
    if (document.getElementById('nc-src-fir')) s.sourceFir = gv('nc-src-fir');
    if (document.getElementById('nc-src-ps')) s.sourcePs = gv('nc-src-ps');
    if (document.getElementById('nc-src-far')) s.sourceFarRef = gv('nc-src-far');
    if (document.getElementById('nc-src-far-ps')) s.sourceFarPs = gv('nc-src-far-ps');
    if (document.getElementById('nc-src-court')) s.sourceCourt = gv('nc-src-court');
    if (document.getElementById('nc-src-case')) s.sourceCaseNo = gv('nc-src-case');
    if (document.getElementById('nc-src-pet-date')) s.sourcePetitionDate = gv('nc-src-pet-date');
    if (document.getElementById('nc-src-sum-date')) s.sourceSummonsDate = gv('nc-src-sum-date');
    if (document.getElementById('nc-src-next-date')) s.sourceNextDate = gv('nc-src-next-date');
    if (document.getElementById('nc-src-od')) s.sourceOdClaim = gv('nc-src-od');

    // Third-party Claimant details
    if (document.getElementById('nc-name')) s.claimant = gv('nc-name');
    if (document.getElementById('nc-claimant-phone')) s.claimantContact = gv('nc-claimant-phone');
    if (document.getElementById('nc-claimant-type')) s.claimantType = gv('nc-claimant-type');

    if (document.getElementById('nc-adv-court')) s.advocateCourt = gv('nc-adv-court');
    if (document.getElementById('nc-advocate')) s.advocate = gv('nc-advocate');
    if (document.getElementById('nc-advocate-contact')) s.advocateContact = gv('nc-advocate-contact');
    if (document.getElementById('nc-od')) s.odClaim = gv('nc-od');
    if (document.getElementById('nc-event')) s.eventRef = gv('nc-event');

    // Step 2 fields
    if (document.getElementById('nc-date')) {
      s.accDate = gv('nc-date');
      const d = new Date(s.accDate);
      const delayLimit = s.configuredDelayDays || (window.TP && window.TP.CONFIG && window.TP.CONFIG.intimationDelayDays) || 30;
      const diff = Number.isFinite(d.getTime()) ? Math.floor((Date.now() - d.getTime()) / 864e5) : 0;
      s.isDelay = diff > delayLimit;
      s.delayDays = diff;
    }
    if (document.getElementById('nc-time')) s.accTime = gv('nc-time');
    if (document.getElementById('nc-addr-1')) s.addrLine1 = gv('nc-addr-1');
    if (document.getElementById('nc-addr-2')) s.addrLine2 = gv('nc-addr-2');
    if (document.getElementById('nc-landmark')) s.landmark = gv('nc-landmark');
    if (document.getElementById('nc-area')) s.area = gv('nc-area');
    if (document.getElementById('nc-city')) s.city = gv('nc-city');
    if (document.getElementById('nc-district')) s.district = gv('nc-district');
    if (document.getElementById('nc-state')) s.state = gv('nc-state');
    if (document.getElementById('nc-pincode')) s.pincode = gv('nc-pincode');
    if (document.getElementById('nc-country')) s.country = gv('nc-country');
    if (document.getElementById('nc-lat')) s.lat = gv('nc-lat');
    if (document.getElementById('nc-lng')) s.lng = gv('nc-lng');

    const placeParts = [s.addrLine1, s.addrLine2, s.landmark, s.area, s.city, s.district, s.state, s.pincode, s.country].filter(Boolean);
    if (placeParts.length > 0) {
      s.place = placeParts.join(', ');
    } else if (document.getElementById('nc-place')) {
      s.place = gv('nc-place');
    }

    if (document.getElementById('nc-spot')) s.spotDetails = gv('nc-spot');
    if (document.getElementById('nc-veh-count')) s.vehiclesInvolved = parseInt(gv('nc-veh-count'), 10) || 2;
    if (document.getElementById('nc-driver-name')) s.driverName = gv('nc-driver-name');
    if (document.getElementById('nc-driver-dl')) s.driverDl = gv('nc-driver-dl');
    if (document.getElementById('nc-driver-emp')) s.driverEmploymentType = gv('nc-driver-emp');
    if (document.getElementById('nc-driver-alc')) s.alcoholInvolvement = gv('nc-driver-alc');
    if (document.getElementById('nc-val-band')) s.valueBand = gv('nc-val-band');

    if (document.getElementById('nc-loss')) s.loss = gv('nc-loss');
    if (document.getElementById('nc-serious')) s.isSeriousInjury = gv('nc-serious');
    if (document.getElementById('nc-comb-death')) s.combinationIncludesDeath = document.getElementById('nc-comb-death').checked ? '1' : '0';
    if (document.getElementById('nc-comb-injury')) s.combinationIncludesInjury = document.getElementById('nc-comb-injury').checked ? '1' : '0';
    if (document.getElementById('nc-comb-tppd')) s.combinationIncludesTppd = document.getElementById('nc-comb-tppd').checked ? '1' : '0';
    if (document.getElementById('nc-note')) s.accNote = gv('nc-note');
    if (document.getElementById('nc-fir')) s.fir = gv('nc-fir');
    if (document.getElementById('nc-ps')) s.ps = gv('nc-ps');
    if (document.getElementById('nc-edar')) s.edarRef = gv('nc-edar');
    if (document.getElementById('nc-delay-exp')) s.delayExplanation = gv('nc-delay-exp');
    if (document.getElementById('nc-sum')) s.summons = gv('nc-sum');
    if (document.getElementById('nc-court-name')) s.courtName = gv('nc-court-name');
    if (document.getElementById('nc-court-case')) s.caseNo = gv('nc-court-case');
    if (document.getElementById('nc-court-pet-date')) s.petitionDate = gv('nc-court-pet-date');
    if (document.getElementById('nc-court-sum-date')) s.summonsDate = gv('nc-court-sum-date');
    if (document.getElementById('nc-court-date')) s.courtDate = gv('nc-court-date');

    // Multiple victims
    s.victims.forEach((v, i) => {
      if (document.getElementById(`nc-vname-${i}`)) v.name = gv(`nc-vname-${i}`);
      if (document.getElementById(`nc-vage-${i}`)) v.age = gv(`nc-vage-${i}`);
      if (document.getElementById(`nc-vgender-${i}`)) v.gender = gv(`nc-vgender-${i}`);
      if (document.getElementById(`nc-vocc-${i}`)) v.occupation = gv(`nc-vocc-${i}`);
      if (document.getElementById(`nc-vinc-${i}`)) v.income = gv(`nc-vinc-${i}`);
      if (document.getElementById(`nc-vphone-${i}`)) v.contact = gv(`nc-vphone-${i}`);
      if (document.getElementById(`nc-vrel-${i}`)) v.relation = gv(`nc-vrel-${i}`);
    });

    if (s.victims[0]) {
      if (s.victims[0].name) {
        s.claimant = s.victims[0].name;
      } else if (s.claimant) {
        s.victims[0].name = s.claimant;
      }
      if (s.victims[0].contact) {
        s.claimantContact = s.victims[0].contact;
      } else if (s.claimantContact) {
        s.victims[0].contact = s.claimantContact;
      }
    }
    s.victimCount = s.victims ? s.victims.length : 1;

    // Death details & legal heirs
    if (document.getElementById('nc-death-pm')) s.deathDetails.postMortemNo = gv('nc-death-pm');
    if (document.getElementById('nc-death-occ')) s.deathDetails.deceasedOccupation = gv('nc-death-occ');
    if (document.getElementById('nc-death-inc')) s.deathDetails.annualIncome = gv('nc-death-inc');
    (s.deathDetails.legalHeirs || []).forEach((h, i) => {
      if (document.getElementById(`nc-heir-name-${i}`)) h.name = gv(`nc-heir-name-${i}`);
      if (document.getElementById(`nc-heir-age-${i}`)) h.age = gv(`nc-heir-age-${i}`);
      if (document.getElementById(`nc-heir-rel-${i}`)) h.relationship = gv(`nc-heir-rel-${i}`);
      if (document.getElementById(`nc-heir-dep-${i}`)) h.dependency = gv(`nc-heir-dep-${i}`);
    });

    // Injury details
    if (document.getElementById('nc-inj-nature')) s.injuryDetails.injuryNature = gv('nc-inj-nature');
    if (document.getElementById('nc-inj-hosp')) s.injuryDetails.hospitalName = gv('nc-inj-hosp');
    if (document.getElementById('nc-inj-period')) s.injuryDetails.treatmentPeriod = gv('nc-inj-period');
    if (document.getElementById('nc-inj-mlc')) s.injuryDetails.mlcRef = gv('nc-inj-mlc');
    if (document.getElementById('nc-inj-disab')) s.injuryDetails.disabilityClaimed = gv('nc-inj-disab');
    if (document.getElementById('nc-inj-treat')) s.injuryDetails.treatmentStatus = gv('nc-inj-treat');

    // Property details
    if (document.getElementById('nc-prop-desc')) s.propertyDetails.propDescription = gv('nc-prop-desc');
    if (document.getElementById('nc-prop-type')) s.propertyDetails.propType = gv('nc-prop-type');
    if (document.getElementById('nc-prop-owner')) s.propertyDetails.ownerDetails = gv('nc-prop-owner');
    if (document.getElementById('nc-prop-loss')) s.propertyDetails.claimedAmount = gv('nc-prop-loss');

    // Other vehicles
    (s.otherVehicles || []).forEach((ov, i) => {
      if (document.getElementById(`nc-oveh-reg-${i}`)) ov.regNo = gv(`nc-oveh-reg-${i}`);
      if (document.getElementById(`nc-oveh-owner-${i}`)) ov.owner = gv(`nc-oveh-owner-${i}`);
      if (document.getElementById(`nc-oveh-ins-${i}`)) ov.insurer = gv(`nc-oveh-ins-${i}`);
      if (document.getElementById(`nc-oveh-pol-${i}`)) ov.policyNo = gv(`nc-oveh-pol-${i}`);
    });

    // Witnesses
    (s.witnesses || []).forEach((w, i) => {
      if (document.getElementById(`nc-wit-name-${i}`)) w.name = gv(`nc-wit-name-${i}`);
      if (document.getElementById(`nc-wit-phone-${i}`)) w.phone = gv(`nc-wit-phone-${i}`);
      if (document.getElementById(`nc-wit-stmt-${i}`)) w.statement = gv(`nc-wit-stmt-${i}`);
    });

    evaluateNbnrStatus(s);
  };

  const renderFnolStepper = (curStep) => {
    if (curStep === 'ack') {
      return `
        <div class="fnol-stepper">
          <div class="step done"><span class="b">${icon('check', 13)}</span><span>1. Policy Information</span></div>
          <div class="step done"><span class="b">${icon('check', 13)}</span><span>2. Accident & Injury</span></div>
          <div class="step done"><span class="b">${icon('check', 13)}</span><span>3. Review & Submit</span></div>
        </div>
      `;
    }
    return `
      <div class="fnol-stepper">
        <div class="step ${curStep === 1 ? 'cur' : curStep > 1 ? 'done' : ''}" data-act="fnol-nav-step" data-step="1">
          <span class="b">${curStep > 1 ? icon('check', 13) : '1'}</span>
          <span>1. Policy Information</span>
        </div>
        <div class="step ${curStep === 2 ? 'cur' : curStep > 2 ? 'done' : ''}" data-act="fnol-nav-step" data-step="2">
          <span class="b">${curStep > 2 ? icon('check', 13) : '2'}</span>
          <span>2. Accident & Injury</span>
        </div>
        <div class="step ${curStep === 3 ? 'cur' : ''}" data-act="fnol-nav-step" data-step="3">
          <span class="b">3</span>
          <span>3. Review & Submit</span>
        </div>
      </div>
    `;
  };

  const renderFnolStep1 = (s) => {
    const f = (id, label, input, full) => `<div class="field ${full ? 'full' : ''}"><label for="${id}">${label}</label>${input}</div>`;

    return `
      <!-- Policy Search -->
      <div class="fnol-section">
        <div class="fnol-sec-h">
          <h4>${icon('search', 15)} Policy Search</h4>
        </div>
        <div class="form">
          <div class="field full">
            <label for="nc-pol-search">Policy Search</label>
            <div class="fnol-search-row">
              <div class="fnol-search-type-wrap">
                <select id="nc-stype" class="fnol-search-select" aria-label="Search Type">
                  <option value="pol" ${s.searchType === 'pol' ? 'selected' : ''}>Policy Number</option>
                  <option value="veh" ${s.searchType === 'veh' ? 'selected' : ''}>Registration Number</option>
                  <option value="chass" ${s.searchType === 'chass' ? 'selected' : ''}>Chassis Number</option>
                  <option value="eng" ${s.searchType === 'eng' ? 'selected' : ''}>Engine Number</option>
                  <option value="mob" ${s.searchType === 'mob' ? 'selected' : ''}>Insured Mobile</option>
                </select>
                <span class="fnol-select-arrow">${icon('chevronDown', 13)}</span>
              </div>
              <input id="nc-pol-search" class="fnol-search-input" placeholder="${s.searchType === 'veh' ? 'e.g. TN 09 AB 1234' : s.searchType === 'chass' ? 'e.g. ME4JF5166291' : s.searchType === 'eng' ? 'e.g. G4LA881920' : s.searchType === 'mob' ? 'e.g. 9840123456' : 'e.g. POL/MTR/2024/004812'}" value="${esc(s.searchQuery)}" autocomplete="off" spellcheck="false">
              <button class="btn primary fnol-search-btn" type="button" data-act="fnol-policy-search">
                ${icon('search', 14)} <span>Search Policy</span>
              </button>
              <div class="fnol-demo-picker" title="Quickly populate verified sample policy data for demonstration">
                <span class="fnol-demo-icon">${icon('zap', 13)}</span>
                <select id="nc-demo-policy" class="fnol-demo-select-btn" aria-label="Demo Policy">
                  <option value="" ${!s.demoMode ? 'selected' : ''}>DEMO</option>
                  <option value="demo1" ${s.demoMode === 'demo1' ? 'selected' : ''}>Demo Policy 1</option>
                  <option value="demo2" ${s.demoMode === 'demo2' ? 'selected' : ''}>Demo Policy 2</option>
                </select>
                <span class="fnol-demo-chevron">${icon('chevronDown', 12)}</span>
              </div>
            </div>
            <!-- Workflow options: Policy not known vs NBNR -->
            <div style="margin-top:8px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">
              <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;color:var(--text);cursor:pointer;margin:0">
                <input type="checkbox" id="nc-policy-unknown" style="width:16px;height:16px;accent-color:var(--primary);cursor:pointer" ${s.policyUnknownLinkLater ? 'checked' : ''}>
                <span>Policy number not known, link later</span>
              </label>
              ${!s.isNbnr ? `
                <button type="button" class="btn sm" data-act="fnol-trigger-nbnr" style="font-size:11.5px;color:var(--muted);background:transparent;border:1px dashed var(--border-2)">
                  ${icon('alert', 12)} Record as NBNR directly
                </button>
              ` : ''}
            </div>
            <div id="nc-dupe-alert">
              ${s.duplicateFound && s.duplicateClaims && s.duplicateClaims.length ? `
                <div style="margin-top:8px;padding:6px 10px;border-radius:6px;background:color-mix(in srgb,var(--amber) 12%,transparent);border:1px solid color-mix(in srgb,var(--amber) 30%,transparent);font-size:11.5px;color:#b45309;font-weight:600">
                  Duplicate warning: ${s.duplicateClaims.length} active claim(s) found on this vehicle / policy (${s.duplicateClaims.map(c => c.id).slice(0, 3).join(', ')})
                </div>
              ` : ''}
            </div>
          </div>

          ${f('nc-ch', 'Intimation Channel', `
            <select id="nc-ch">
              <option ${s.channel === 'Insured / Call centre' ? 'selected' : ''}>Insured / Call centre</option>
              <option ${s.channel === 'Agent / Broker' ? 'selected' : ''}>Agent / Broker</option>
              <option ${s.channel === 'Branch' ? 'selected' : ''}>Branch</option>
              <option ${s.channel === 'Email' ? 'selected' : ''}>Email</option>
              <option ${s.channel === 'Portal / App' ? 'selected' : ''}>Portal / App</option>
              <option ${s.channel === 'OEM / Partner' ? 'selected' : ''}>OEM / Partner</option>
              <option ${s.channel === 'Police FAR' ? 'selected' : ''}>Police FAR</option>
              <option ${s.channel === 'MACT summons / notice' ? 'selected' : ''}>MACT summons / notice</option>
              <option ${s.channel === 'e-DAR' ? 'selected' : ''}>e-DAR</option>
              <option ${s.channel === 'OD claim link' ? 'selected' : ''}>OD claim link</option>
            </select>
          `)}
        </div>
      </div>

      <!-- CONDITIONAL POLICY CONTENT BASED ON SEARCH & VALIDATION -->

      ${s.policyState === 'initial' ? `
        <!-- Initial State: Prompt to search policy -->
        <div class="fnol-section" style="background:var(--surface);border:1px dashed var(--border-2);padding:18px 20px;text-align:center;border-radius:10px">
          <div style="width:38px;height:38px;border-radius:50%;background:color-mix(in srgb,var(--primary) 10%,transparent);color:var(--primary);display:inline-grid;place-items:center;margin:0 auto 8px">
            ${icon('search', 18)}
          </div>
          <div style="font-weight:700;font-size:13px;color:var(--text);margin-bottom:3px">Search Policy to Load Verified Coverage</div>
          <div style="font-size:12px;color:var(--muted);max-width:540px;margin:0 auto">
            Enter a search value above to fetch verified insured, policy, and vehicle details from PAS and VAHAN, or select <b>"Policy number not known, link later"</b> to record a statutory notification.
          </div>
        </div>
      ` : s.policyState === 'link_later' ? `
        <!-- State 2: Policy Details Pending / Link Later -->
        <div class="fnol-section" style="background:color-mix(in srgb,var(--primary) 4%,var(--surface));border:1px solid color-mix(in srgb,var(--primary) 25%,var(--border));border-radius:10px;padding:16px 18px">
          <div class="fnol-sec-h" style="margin-bottom:8px;border-bottom:none;padding-bottom:0">
            <div style="display:flex;align-items:center;gap:8px">
              <h4 style="color:var(--primary)">${icon('clock', 16)} Policy Details Pending / Link Later</h4>
              <span class="chip blue" style="font-size:11px">Notification Only</span>
            </div>
            <button type="button" class="btn sm primary" data-act="fnol-link-policy-now" style="font-size:11.5px">
              ${icon('link', 13)} Link Policy Now
            </button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3, 1fr);gap:10px;background:var(--surface);padding:12px;border-radius:8px;border:1px solid var(--border);margin-top:8px">
            <div><small style="color:var(--muted);font-size:11px;display:block">Notification Ref No</small><b class="mono" style="color:var(--primary);font-size:13px">${esc(s.notificationRef)}</b></div>
            <div><small style="color:var(--muted);font-size:11px;display:block">Workflow Status</small><b style="color:#2563eb;font-size:12.5px">Pending Policy Identification</b></div>
            <div><small style="color:var(--muted);font-size:11px;display:block">Intimation Action</small><span style="font-size:12px;color:var(--text-2)">Statutory record without claim number</span></div>
          </div>
          <div style="font-size:11.5px;color:var(--text-2);margin-top:10px;line-height:1.4">
            ℹ Policy number was not available at initial notice. The intimation is logged under Notification Reference <b>${esc(s.notificationRef)}</b>. Policy-dependent coverage details will be linked once documents are received from police, claimant, or insured.
          </div>
        </div>
      ` : s.policyState === 'nbnr' ? `
        <!-- State 3: NBNR Handling -->
        <div class="fnol-section" style="background:color-mix(in srgb,var(--amber) 6%,var(--surface));border:1px solid color-mix(in srgb,var(--amber) 32%,var(--border));border-radius:10px;padding:16px 18px">
          <div class="fnol-sec-h" style="margin-bottom:8px;border-bottom:none;padding-bottom:0">
            <div style="display:flex;align-items:center;gap:8px">
              <h4 style="color:#d97706">${icon('alert', 16)} NBNR – Notified-But-Not-Registered</h4>
              <span class="chip amber" style="--c:#f59e0b">Registration Failure</span>
            </div>
            <div style="display:flex;gap:6px">
              <button type="button" class="btn sm" data-act="fnol-resolve-nbnr" style="font-size:11.5px">${icon('checkCircle', 13)} Review / Resolve</button>
              <button type="button" class="btn sm primary" data-act="fnol-link-policy-now" style="font-size:11.5px">${icon('link', 13)} Link Policy & Revalidate</button>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:10px">
            <div class="field" style="margin:0">
              <label for="nc-nbnr-reason" style="font-weight:700;font-size:12px">NBNR Reason <span style="color:#ef4444">*</span></label>
              <select id="nc-nbnr-reason" style="width:100%;font-size:12.5px;padding:6px 10px;border-radius:6px;border:1px solid var(--border-2);background:var(--surface)">
                <option value="Policy Not Found" ${s.nbnrReason === 'Policy Not Found' ? 'selected' : ''}>1. Policy Not Found</option>
                <option value="Vehicle Not Insured with Company" ${s.nbnrReason === 'Vehicle Not Insured with Company' ? 'selected' : ''}>2. Vehicle Not Insured with Company</option>
                <option value="Policy Not in Force on Accident Date" ${s.nbnrReason === 'Policy Not in Force on Accident Date' ? 'selected' : ''}>3. Policy Not in Force on Accident Date</option>
                <option value="Standalone OD Policy Without TP Cover" ${s.nbnrReason === 'Standalone OD Policy Without TP Cover' ? 'selected' : ''}>4. Standalone OD Policy Without TP Cover</option>
              </select>
            </div>
            <div style="background:var(--surface);padding:10px 12px;border-radius:6px;border:1px solid var(--border);font-size:12px">
              <div><small style="color:var(--muted)">Notification Reference:</small> <b class="mono">${esc(s.notificationRef)}</b></div>
              <div style="margin-top:3px"><small style="color:var(--muted)">NBNR Status:</small> <b style="color:#d97706">Parked as NBNR · Repudiation Track</b></div>
            </div>
          </div>
          <div style="font-size:11.5px;color:var(--text-2);margin-top:8px">
            No registered TP Claim Number will be created. Record is preserved under statutory notification history pending resolution or formal repudiation.
          </div>
        </div>
      ` : s.policyState === 'found_failed' ? `
        <!-- State 4: Policy Validation Failed -->
        <div class="fnol-section" style="background:color-mix(in srgb,var(--red) 5%,var(--surface));border:1px solid color-mix(in srgb,var(--red) 28%,var(--border));border-radius:10px;padding:16px 18px">
          <div class="fnol-sec-h" style="margin-bottom:8px;border-bottom:none;padding-bottom:0">
            <div style="display:flex;align-items:center;gap:8px">
              <h4 style="color:#dc2626">${icon('alert', 16)} Policy Validation Failed</h4>
              <span class="chip red" style="--c:#ef4444">Failed Validation</span>
            </div>
            <div style="display:flex;gap:6px">
              <button type="button" class="btn sm" data-act="fnol-convert-nbnr" style="font-size:11.5px;color:#d97706">${icon('arrowRight', 13)} Proceed to NBNR Workflow</button>
              <button type="button" class="btn sm primary" data-act="fnol-link-policy-now" style="font-size:11.5px">${icon('refresh', 13)} Re-search / Revalidate</button>
            </div>
          </div>
          <div style="background:var(--surface);border:1px solid color-mix(in srgb,var(--red) 20%,var(--border));border-radius:8px;padding:12px;margin-top:8px">
            <div style="display:flex;align-items:center;gap:6px;font-weight:700;color:#dc2626;font-size:12.5px;margin-bottom:4px">
              ${icon('alert', 14)} Reason: ${esc(s.policyValidationFailureReason)}
            </div>
            <div style="font-size:12px;color:var(--text-2);line-height:1.4">
              ${esc(s.policyValidationEvidence)}
            </div>
            ${s.policy ? `
              <div style="display:grid;grid-template-columns:repeat(4, 1fr);gap:8px;margin-top:10px;padding-top:10px;border-top:1px solid var(--border);font-size:11.5px">
                <div><small style="color:var(--muted)">Fetched Policy</small><div class="mono"><b>${esc(s.policy)}</b></div></div>
                <div><small style="color:var(--muted)">Insured</small><div><b>${esc(s.insured || '—')}</b></div></div>
                <div><small style="color:var(--muted)">Policy Period</small><div>${esc(s.period || '—')}</div></div>
                <div><small style="color:var(--muted)">Cover Type</small><div>${esc(s.coverType || '—')}</div></div>
              </div>
            ` : ''}
          </div>
        </div>
      ` : s.policyState === 'found_valid' ? `
        <!-- State 1: Successful Policy Fetch -->
        ${s.isDemoMode ? `
          <div class="fnol-demo-banner">
            <div style="display:flex;align-items:center;gap:10px">
              <span style="color:#d97706;display:flex;align-items:center">${icon('zap', 18)}</span>
              <div>
                <b style="color:#b45309;font-size:12.5px;display:flex;align-items:center;gap:6px">
                  DEMO DATA MODE ACTIVE · ${s.demoMode === 'demo2' ? 'Demo Policy 2 (Commercial LGV)' : 'Demo Policy 1 (Private Car)'}
                </b>
                <div style="font-size:11.5px;color:var(--text-2);margin-top:2px">
                  Pre-configured sample verification data loaded for evaluation. Policy, vehicle, and statutory registry checks are pre-verified.
                </div>
              </div>
            </div>
            <span class="chip amber" style="font-size:11px;font-weight:700">DEMO DATA</span>
          </div>
        ` : ''}

        <!-- Policy Found / Validation Status Indicator -->
        <div style="margin-bottom:12px;padding:10px 14px;border-radius:8px;background:color-mix(in srgb,var(--green) 10%,var(--surface));border:1px solid color-mix(in srgb,var(--green) 30%,var(--border));display:flex;align-items:center;justify-content:space-between">
          <div style="display:flex;align-items:center;gap:8px">
            <span style="color:#059669">${icon('checkCircle', 18)}</span>
            <div>
              <b style="color:#047857;font-size:12.5px">Policy Found & Verified Active</b>
              <div style="font-size:11.5px;color:var(--text-2)">PAS Policy Schedule verified · VAHAN registration confirmed · Sarathi DL active</div>
            </div>
          </div>
          <button type="button" class="btn sm" data-act="fnol-refresh-policy" style="display:inline-flex;align-items:center;gap:5px;font-size:11.5px">
            ${icon('refresh', 13)} Refresh Policy Details
          </button>
        </div>

        <!-- Insured & Policy Details (Read-only) -->
        <div class="fnol-section" style="background:var(--surface)">
          <div class="fnol-sec-h">
            <div style="display:flex;align-items:center;gap:8px">
              <h4>${icon('shield', 15)} Insured & Policy Details</h4>
              <span class="chip green" style="font-size:11px">In Force · Active</span>
              ${s.isDemoMode ? `<span class="chip amber" style="font-size:11px;font-weight:700">DEMO DATA</span>` : ''}
            </div>
          </div>
          <div class="fnol-policy-card" style="margin:0;background:var(--surface-2);border:1px solid var(--border)">
            <div class="fnol-kv-grid" style="grid-template-columns:repeat(3, 1fr);gap:10px 14px">
              <div class="fnol-kv-item"><small>Insured Name</small><b>${esc(s.insured || 'R. Balasubramanian')}</b></div>
              <div class="fnol-kv-item"><small>Contact Details</small><span>${esc(s.insuredContact || s.intimatorPhone || '+91 98401 84210 · r.bala@example.com')}</span></div>
              <div class="fnol-kv-item"><small>Policy Number</small><b class="mono" style="color:var(--primary)">${esc(s.policy || 'POL/MTR/2024/004812')}</b></div>
              <div class="fnol-kv-item"><small>Cover Type</small><b>${esc(s.coverType || 'Comprehensive Motor Package Policy')}</b></div>
              <div class="fnol-kv-item"><small>Policy Start Date</small><span>${esc(s.startDate || '15 Jan 2024')}</span></div>
              <div class="fnol-kv-item"><small>Policy End Date</small><span>${esc(s.endDate || '14 Jan 2025')}</span></div>
              <div class="fnol-kv-item"><small>Premium Status</small><b style="color:#059669">${esc(s.premiumStatus || 'Realised & Active · 64VB Confirmed')}</b></div>
              <div class="fnol-kv-item" style="grid-column:1/-1"><small>IMT Endorsements</small><span>${esc(s.endorsements || 'IMT-28 (Legal liability to paid driver), IMT-29 (Non-fare paying passengers)')}</span></div>
              <div class="fnol-kv-item" style="grid-column:1/-1"><small>Third-Party Coverage</small><b>${esc(s.tpCoverage || 'Statutory Unlimited Bodily Injury & Death · ₹7.50L TPPD Limit (Active)')}</b></div>
              <div class="fnol-kv-item"><small>TPPD Limit</small><b>${esc(s.tppdLimit || '₹ 7.50 Lakhs (Statutory unlimited for bodily injury/death)')}</b></div>
              <div class="fnol-kv-item"><small>Legal Liability Coverage</small><span>${esc(s.legalLiability || 'Paid Driver (IMT-28), Cleaner / Conductor')}</span></div>
              <div class="fnol-kv-item"><small>PA Coverage</small><span>${esc(s.paCovers || 'Owner-Driver ₹ 15 Lakhs · Unnamed Passengers ₹ 2 Lakhs/seat')}</span></div>
            </div>
          </div>
        </div>

        <!-- Legal Liability & PA Coverage Panel -->
        <div class="fnol-section" style="background:var(--surface)">
          <div class="fnol-sec-h">
            <h4>${icon('shieldCheck', 15)} Legal Liability & PA Coverage Identification</h4>
            <span style="font-size:11.5px;color:var(--muted)">Coverage Applicability Matrix</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(5, 1fr);gap:10px">
            <div style="background:var(--surface-2);padding:10px;border-radius:8px;border:1px solid var(--border);text-align:center">
              <small style="color:var(--muted);display:block;font-size:11px;margin-bottom:4px">Paid Driver</small>
              <span class="chip green" style="font-size:11px">${icon('checkCircle', 12)} Applicable</span>
              <div style="font-size:10px;color:var(--muted);margin-top:3px">IMT-28 Covered</div>
            </div>
            <div style="background:var(--surface-2);padding:10px;border-radius:8px;border:1px solid var(--border);text-align:center">
              <small style="color:var(--muted);display:block;font-size:11px;margin-bottom:4px">Cleaner</small>
              <span class="chip green" style="font-size:11px">${icon('checkCircle', 12)} Applicable</span>
              <div style="font-size:10px;color:var(--muted);margin-top:3px">Statutory Cover</div>
            </div>
            <div style="background:var(--surface-2);padding:10px;border-radius:8px;border:1px solid var(--border);text-align:center">
              <small style="color:var(--muted);display:block;font-size:11px;margin-bottom:4px">Employees</small>
              <span class="chip gray" style="font-size:11px">${icon('x', 11)} Not Applicable</span>
              <div style="font-size:10px;color:var(--muted);margin-top:3px">No WC Endorsement</div>
            </div>
            <div style="background:var(--surface-2);padding:10px;border-radius:8px;border:1px solid var(--border);text-align:center">
              <small style="color:var(--muted);display:block;font-size:11px;margin-bottom:4px">Non-fare Passengers</small>
              <span class="chip green" style="font-size:11px">${icon('checkCircle', 12)} Applicable</span>
              <div style="font-size:10px;color:var(--muted);margin-top:3px">IMT-29 Covered</div>
            </div>
            <div style="background:var(--surface-2);padding:10px;border-radius:8px;border:1px solid var(--border);text-align:center">
              <small style="color:var(--muted);display:block;font-size:11px;margin-bottom:4px">PA Coverage</small>
              <span class="chip green" style="font-size:11px">${icon('checkCircle', 12)} Applicable</span>
              <div style="font-size:10px;color:var(--muted);margin-top:3px">Owner ₹15L / Seat ₹2L</div>
            </div>
          </div>
        </div>

        <!-- Policy & Vehicle Verification -->
        <div class="fnol-section" style="background:var(--surface)">
          <div class="fnol-sec-h">
            <div style="display:flex;align-items:center;gap:8px">
              <h4>${icon('checkCircle', 15)} Policy & Vehicle Verification</h4>
              <span class="chip green" style="font-size:11px">VAHAN & PAS Verified</span>
              ${s.isDemoMode ? `<span class="chip amber" style="font-size:11px;font-weight:700">DEMO RECORD</span>` : ''}
            </div>
            <span style="font-size:11.5px;color:var(--muted)">Ministry of Road Transport & Highways Data</span>
          </div>
          <div class="fnol-policy-card" style="margin:0;background:var(--surface-2);border:1px solid var(--border)">
            <div class="fnol-kv-grid" style="grid-template-columns:repeat(4, 1fr);gap:10px 14px">
              <div class="fnol-kv-item"><small>Registration Number</small><b class="mono">${esc(s.vehicle || 'TN 09 AB 1234')}</b></div>
              <div class="fnol-kv-item"><small>Chassis Number</small><b class="mono">${esc(s.chassisNumber || (s.chassisEngine ? s.chassisEngine.split('/')[0].trim() : 'ME4JF516629188420'))}</b></div>
              <div class="fnol-kv-item"><small>Engine Number</small><b class="mono">${esc(s.engineNumber || (s.chassisEngine ? (s.chassisEngine.split('/')[1] || '').trim() : 'G4LA881920334'))}</b></div>
              <div class="fnol-kv-item"><small>Vehicle Make / Model</small><b>${esc(s.makeModel || 'Hyundai Creta 1.5 SX')}</b></div>
              <div class="fnol-kv-item"><small>Vehicle Class</small><b>${esc(s.vehicleClass || 'Private Car (4 Wheeler)')}</b></div>
              <div class="fnol-kv-item"><small>Vehicle Owner</small><b>${esc(s.vehicleOwner || s.insured || 'R. Balasubramanian')}</b></div>
              <div class="fnol-kv-item"><small>Permit Validity</small><div>${esc(s.permitValidity || 'Not Required (Private LMV)')} <span class="chip green" style="font-size:10px">${icon('check', 10)} Passed</span></div></div>
              <div class="fnol-kv-item"><small>Fitness Certificate</small><div>${esc(s.fitnessValidity || 'Valid up to 12-Feb-2038')} <span class="chip green" style="font-size:10px">${icon('check', 10)} Passed</span></div></div>
              <div class="fnol-kv-item" style="grid-column:1/-1"><small>Tax Validity on Accident Date</small><div>${esc(s.taxValidity || 'Life Time Tax Paid (Valid on Accident Date)')} <span class="chip green" style="font-size:10px">${icon('check', 10)} Passed</span></div></div>
            </div>
            <div style="margin-top:10px;padding:8px 12px;border-radius:6px;background:color-mix(in srgb,var(--green) 8%,var(--surface));border:1px solid color-mix(in srgb,var(--green) 24%,var(--border));display:flex;align-items:center;justify-content:space-between;font-size:11.5px">
              <span style="color:#047857;font-weight:600;display:flex;align-items:center;gap:6px">
                ${icon('checkCircle', 13)} Vehicle Match Verification: VAHAN records match PAS policy schedule completely (No discrepancy detected).
              </span>
              <span class="chip green" style="font-size:10.5px">Passed</span>
            </div>
          </div>
        </div>

        <!-- Driving Licence Verification -->
        <div class="fnol-section" style="background:var(--surface)">
          <div class="fnol-sec-h">
            <div style="display:flex;align-items:center;gap:8px">
              <h4>${icon('file', 15)} Driving Licence Verification</h4>
              <span class="chip green" style="font-size:11px">Sarathi API Verified</span>
            </div>
            <span style="font-size:11.5px;color:var(--muted)">Driver Licence Genuineness</span>
          </div>
          <div class="fnol-policy-card" style="margin:0;background:var(--surface-2);border:1px solid var(--border)">
            <div class="fnol-kv-grid" style="grid-template-columns:repeat(3, 1fr);gap:10px 14px">
              <div class="fnol-kv-item"><small>Driving Licence Number</small><b class="mono">${esc(s.driverDl || 'DL-0420110012345')}</b></div>
              <div class="fnol-kv-item"><small>Licence Validity</small><b>${esc(s.dlValidity || 'Valid up to 14-Aug-2032')}</b></div>
              <div class="fnol-kv-item"><small>Authorized Vehicle Class</small><b>${esc(s.dlVehicleClass || 'LMV-NT, MCWG')}</b></div>
              <div class="fnol-kv-item"><small>Transport Endorsement</small><span>${esc(s.dlTransportEndorsement || 'Not Applicable (Non-Transport LMV)')}</span></div>
              <div class="fnol-kv-item" style="grid-column:2/-1"><small>Sarathi Genuineness Status</small><b style="color:#059669">${esc(s.dlGenuineness || 'Sarathi Verification: Genuine & Active')}</b></div>
            </div>
            <div style="margin-top:10px;padding:8px 12px;border-radius:6px;background:color-mix(in srgb,var(--green) 8%,var(--surface));border:1px solid color-mix(in srgb,var(--green) 24%,var(--border));display:flex;align-items:center;justify-content:space-between;font-size:11.5px">
              <span style="color:#047857;font-weight:600;display:flex;align-items:center;gap:6px">
                ${icon('checkCircle', 13)} DL Verification Result: Valid effective driving licence held by driver on date of accident.
              </span>
              <span class="chip green" style="font-size:10.5px">Passed</span>
            </div>
          </div>
        </div>

        <!-- Ownership Transfer & Driver Authorisation -->
        <div class="fnol-section" style="background:var(--surface)">
          <div class="fnol-sec-h">
            <div style="display:flex;align-items:center;gap:8px">
              <h4>${icon('user', 15)} Ownership Transfer & Driver Authorisation</h4>
              <span class="chip blue" style="font-size:11px">Recommended Verification</span>
            </div>
            <span style="font-size:11.5px;color:var(--muted)">Section 157 MV Act & Driver Authorisation</span>
          </div>
          <div class="form">
            <div class="field"><label>Previous Owner</label><input value="${esc(s.prevOwner || 'None (Original Purchaser)')}" readonly disabled style="background:var(--surface-2)"></div>
            <div class="field"><label>Current Owner (on RC)</label><input value="${esc(s.currOwner || s.insured || 'R. Balasubramanian')}" readonly disabled style="background:var(--surface-2)"></div>
            <div class="field"><label>Ownership Transfer Date</label><input value="${esc(s.ownershipTransferDate || 'N/A (First Owner)')}" readonly disabled style="background:var(--surface-2)"></div>
            <div class="field"><label>Policy Endorsement Status</label><input value="${esc(s.ownershipEndorsementStatus || 'Endorsed in PAS: Passed')}" readonly disabled style="background:var(--surface-2)"></div>
            <div class="field"><label>Driver Name</label><input id="nc-driver-name" placeholder="Driver name" value="${esc(s.driverName || 'K. Senthil Nathan')}"></div>
            <div class="field"><label>Driver Relationship with Owner</label>
              <select id="nc-driver-rel">
                <option ${s.driverRelWithOwner === 'Paid Driver (IMT-28)' ? 'selected' : ''}>Paid Driver (IMT-28)</option>
                <option ${s.driverRelWithOwner === 'Self (Owner-Driver)' ? 'selected' : ''}>Self (Owner-Driver)</option>
                <option ${s.driverRelWithOwner === 'Family Member' ? 'selected' : ''}>Family Member</option>
                <option ${s.driverRelWithOwner === 'Authorized Employee' ? 'selected' : ''}>Authorized Employee</option>
                <option ${s.driverRelWithOwner === 'Other' ? 'selected' : ''}>Other</option>
              </select>
            </div>
            <div class="field"><label>Authorised Driver?</label>
              <select id="nc-auth-driver">
                <option value="Yes" ${s.authorisedDriver !== 'No' ? 'selected' : ''}>Yes – Duly authorised by vehicle owner</option>
                <option value="No" ${s.authorisedDriver === 'No' ? 'selected' : ''}>No – Unauthorized driver (Section 149 breach check)</option>
              </select>
            </div>
          </div>
        </div>
      ` : ''}

      <!-- Channel-Specific Source Particulars (shown for all states when channel matches) -->
      ${s.channel === 'e-DAR' ? `
        <div class="fnol-section" style="background:color-mix(in srgb,var(--primary) 4%,var(--surface));border:1px solid color-mix(in srgb,var(--primary) 20%,var(--border))">
          <div class="fnol-sec-h">
            <h4>${icon('shield', 15)} e-DAR Source Particulars</h4>
            <span class="chip" style="--c:var(--primary)">e-DAR Channel</span>
          </div>
          <div class="form">
            ${f('nc-src-edar', 'e-DAR / DAR ref *', `<input id="nc-src-edar" placeholder="e.g. EDAR/TN/2025/11045" value="${esc(s.sourceEdarRef || s.edarRef)}" required>`)}
            ${f('nc-src-fir', 'FIR no. *', `<input id="nc-src-fir" placeholder="e.g. Adyar PS / FIR 214/2025" value="${esc(s.sourceFir || s.fir)}" required>`)}
            ${f('nc-src-ps', 'Police station *', `<input id="nc-src-ps" placeholder="e.g. Adyar Traffic Investigation PS, Chennai" value="${esc(s.sourcePs || s.ps)}" required>`, true)}
          </div>
          <div style="margin-top:8px;display:flex;justify-content:flex-end">
            <button class="btn sm" type="button" data-act="fnol-fetch-edar">${icon('download', 13)} Fetch from e-DAR Portal</button>
          </div>
        </div>
      ` : s.channel === 'Police FAR' ? `
        <div class="fnol-section" style="background:color-mix(in srgb,var(--primary) 4%,var(--surface));border:1px solid color-mix(in srgb,var(--primary) 20%,var(--border))">
          <div class="fnol-sec-h">
            <h4>${icon('file', 15)} Police First Accident Report (FAR) Details</h4>
            <span class="chip" style="--c:var(--primary)">Police FAR</span>
          </div>
          <div class="form">
            ${f('nc-src-far', 'FAR ref', `<input id="nc-src-far" placeholder="e.g. FAR/2025/CHN/00892" value="${esc(s.sourceFarRef)}">`)}
            ${f('nc-src-far-ps', 'Police station', `<input id="nc-src-far-ps" placeholder="e.g. T. Nagar Traffic PS, Chennai" value="${esc(s.sourceFarPs || s.ps)}">`)}
          </div>
        </div>
      ` : s.channel === 'MACT summons / notice' ? `
        <div class="fnol-section" style="background:color-mix(in srgb,var(--amber) 5%,var(--surface));border:1px solid color-mix(in srgb,var(--amber) 25%,var(--border))">
          <div class="fnol-sec-h">
            <h4>${icon('scale', 15)} MACT Summons / Notice Details</h4>
            <span class="chip amber" style="--c:#f59e0b">Statutory Notice</span>
          </div>
          <div class="form">
            ${f('nc-src-court', 'Court', `<input id="nc-src-court" placeholder="e.g. Principal Motor Accidents Claims Tribunal, Chennai" value="${esc(s.sourceCourt || s.courtName)}">`)}
            ${f('nc-src-case', 'Case no.', `<input id="nc-src-case" placeholder="e.g. MCOP 1420 / 2025" value="${esc(s.sourceCaseNo || s.caseNo)}">`)}
            ${f('nc-src-pet-date', 'Petition date', `<input id="nc-src-pet-date" type="date" value="${esc(s.sourcePetitionDate)}">`)}
            ${f('nc-src-sum-date', 'Summons date', `<input id="nc-src-sum-date" type="date" value="${esc(s.sourceSummonsDate)}">`)}
            ${f('nc-src-next-date', 'Next date', `<input id="nc-src-next-date" type="date" value="${esc(s.sourceNextDate || s.courtDate)}">`)}
          </div>
        </div>
      ` : s.channel === 'OD claim link' ? `
        <div class="fnol-section" style="background:color-mix(in srgb,var(--primary) 4%,var(--surface));border:1px solid color-mix(in srgb,var(--primary) 20%,var(--border))">
          <div class="fnol-sec-h">
            <h4>${icon('link', 15)} Linked OD Claim</h4>
            <span class="chip" style="--c:var(--primary)">OD Integration</span>
          </div>
          <div class="form">
            ${f('nc-src-od', 'OD claim no. *', `<input id="nc-src-od" placeholder="e.g. OD/2025/00412" value="${esc(s.sourceOdClaim || s.odClaim)}" required>`, true)}
          </div>
        </div>
      ` : ''}

      <!-- Intimator Details -->
      <div class="fnol-section" id="fnol-sec-intimator">
        <div class="fnol-sec-h">
          <h4>${icon('user', 15)} Intimator Details</h4>
          <span style="font-size:11.5px;color:var(--muted)">Primary contact for statutory intimation & acknowledgements</span>
        </div>
        <div class="form">
          ${f('nc-intimator-name', 'Name *', `<input id="nc-intimator-name" placeholder="Full name of intimator" value="${esc(s.intimatorName)}" required>`)}
          ${f('nc-intimator-phone', 'Mobile *', `<input id="nc-intimator-phone" placeholder="e.g. +91 98401 23456" value="${esc(s.intimatorPhone)}" required>`)}
          ${f('nc-intimator-email', 'Email', `<input id="nc-intimator-email" type="email" placeholder="e.g. intimator@example.com" value="${esc(s.intimatorEmail)}">`)}
          ${f('nc-intimator-rel', 'Relationship / Capacity', `
            <select id="nc-intimator-rel">
              <option ${s.intimatorRel === 'Insured / Policyholder' ? 'selected' : ''}>Insured / Policyholder</option>
              <option ${s.intimatorRel === 'Driver' ? 'selected' : ''}>Driver</option>
              <option ${s.intimatorRel === 'Agent / Broker' ? 'selected' : ''}>Agent / Broker</option>
              <option ${s.intimatorRel === 'Advocate / Legal Counsel' ? 'selected' : ''}>Advocate / Legal Counsel</option>
              <option ${s.intimatorRel === 'Police Authority' ? 'selected' : ''}>Police Authority</option>
              <option ${s.intimatorRel === 'Third-Party Claimant' ? 'selected' : ''}>Third-Party Claimant</option>
              <option ${s.intimatorRel === 'Other' ? 'selected' : ''}>Other</option>
            </select>
          `)}
        </div>
      </div>
    `;
  };

  const renderFnolStep2 = (s) => {
    const f = (id, label, input, full) => `<div class="field ${full ? 'full' : ''}"><label for="${id}">${label}</label>${input}</div>`;

    const delayLimit = s.configuredDelayDays || (window.TP && window.TP.CONFIG && window.TP.CONFIG.intimationDelayDays) || 30;
    const accD = new Date(s.accDate);
    const diffDays = Number.isFinite(accD.getTime()) ? Math.floor((Date.now() - accD.getTime()) / 864e5) : 0;
    const isLate = diffDays > delayLimit;
    s.isDelay = isLate;
    s.delayDays = diffDays;

    return `
      <!-- e-DAR Auto-population Notice (when channel is e-DAR) -->
      ${s.channel.toLowerCase().includes('dar') ? `
        <div style="background:color-mix(in srgb,var(--primary) 8%,var(--surface));border:1px solid color-mix(in srgb,var(--primary) 28%,var(--border));border-radius:10px;padding:12px 16px;margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;gap:12px">
          <div>
            <b style="color:var(--primary);font-size:12.5px;display:flex;align-items:center;gap:6px">
              ${icon('refresh', 14)} e-DAR Portal Integration Connected
            </b>
            <div style="font-size:11.5px;color:var(--text-2);margin-top:2px">
              Direct integration with Ministry / Police e-DAR database is available for auto-populating statutory accident particulars.
            </div>
          </div>
          <button type="button" class="btn primary sm" data-act="fnol-fetch-edar">${icon('download', 14)} Fetch from e-DAR Portal</button>
        </div>
      ` : ''}

      <!-- Accident Information -->
      <div class="fnol-section">
        <div class="fnol-sec-h">
          <h4>${icon('pin', 15)} Accident Information</h4>
        </div>
        <div class="form">
          ${f('nc-date', 'Accident Date *', `
            <input id="nc-date" type="date" value="${s.accDate}">
            <div id="nc-late-alert" style="margin-top:4px">
              ${isLate ? `<span class="chip amber" style="--c:#f59e0b">${icon('clock', 12)} Late intimation (${diffDays} days)</span>` : ''}
            </div>
          `)}
          ${f('nc-time', 'Accident Time *', `<input id="nc-time" type="time" value="${s.accTime || '14:30'}" required>`)}
          <!-- Accident Location Separate Fields with Map Integration -->
          <div class="fnol-loc-block">
            <div class="fnol-loc-block-header">
              <div class="fnol-loc-title">
                <h5>${icon('pin', 14)} Accident Location Details</h5>
                <span class="fnol-loc-sub">Select point on map / GPS to auto-populate address components, or enter manually</span>
              </div>
              <button type="button" class="btn sm primary" data-act="open-loc-picker" id="btn-open-loc-map">
                ${icon('pin', 14)} Select Accident Location on Map
              </button>
            </div>

            <div class="fnol-loc-grid">
              <div class="field col-span-2">
                <label for="nc-addr-1">Address Line 1 *</label>
                <input id="nc-addr-1" placeholder="Door / Building No., Street name" value="${esc(s.addrLine1 || '')}" required>
              </div>
              <div class="field col-span-2">
                <label for="nc-addr-2">Address Line 2</label>
                <input id="nc-addr-2" placeholder="Suite, Floor, Cross road (optional)" value="${esc(s.addrLine2 || '')}">
              </div>
              <div class="field col-span-2">
                <label for="nc-landmark">Landmark</label>
                <input id="nc-landmark" placeholder="Prominent landmark / Junction" value="${esc(s.landmark || '')}">
              </div>
              <div class="field col-span-2">
                <label for="nc-city">City / Town *</label>
                <input id="nc-city" placeholder="City or Town" value="${esc(s.city || '')}" required>
              </div>
              <div class="field">
                <label for="nc-district">District</label>
                <input id="nc-district" placeholder="District name" value="${esc(s.district || '')}">
              </div>
              <div class="field">
                <label for="nc-state">State *</label>
                <input id="nc-state" placeholder="State / UT" value="${esc(s.state || '')}" required>
              </div>
              <div class="field">
                <label for="nc-pincode">PIN Code</label>
                <input id="nc-pincode" placeholder="6-digit PIN code" value="${esc(s.pincode || '')}" maxlength="10">
              </div>
              <div class="field">
                <label for="nc-country">Country</label>
                <input id="nc-country" placeholder="Country" value="${esc(s.country || 'India')}">
              </div>
              <input type="hidden" id="nc-area" value="${esc(s.area || '')}">
              <input type="hidden" id="nc-lat" value="${esc(s.lat || '')}">
              <input type="hidden" id="nc-lng" value="${esc(s.lng || '')}">
              <input type="hidden" id="nc-place" value="${esc(s.place || '')}">
            </div>
          </div>
          ${f('nc-veh-count', 'Vehicles Involved (count)', `<input id="nc-veh-count" type="number" min="1" max="20" value="${s.vehiclesInvolved || 2}">`)}
          ${f('nc-driver-name', 'Insured Vehicle Driver Name (optional)', `<input id="nc-driver-name" placeholder="Driver name" value="${esc(s.driverName || '')}">`)}
          ${f('nc-driver-dl', 'Driving Licence No. (optional)', `<input id="nc-driver-dl" placeholder="e.g. DL-0420110012345" value="${esc(s.driverDl || '')}">`)}
          ${f('nc-loss', 'TP Loss Type *', `
            <select id="nc-loss">
              <option ${s.loss === 'Death' ? 'selected' : ''}>Death</option>
              <option ${s.loss === 'Bodily injury' ? 'selected' : ''}>Bodily injury</option>
              <option ${s.loss === 'TP property damage' ? 'selected' : ''}>TP property damage</option>
              <option ${s.loss === 'Combination' ? 'selected' : ''}>Combination</option>
            </select>
          `)}
          ${f('nc-vcount', 'Number of Victims *', `<input id="nc-vcount" type="number" min="1" max="50" value="${(s.victims && s.victims.length) || s.victimCount || 1}" required>`)}
          ${(s.loss === 'Bodily injury' || s.loss === 'Combination') ? f('nc-serious', 'Serious / grievous injury?', `
            <select id="nc-serious">
              <option value="0" ${s.isSeriousInjury !== '1' ? 'selected' : ''}>No</option>
              <option value="1" ${s.isSeriousInjury === '1' ? 'selected' : ''}>Yes</option>
            </select>
          `) : ''}
          ${s.loss === 'Combination' ? `
            <div class="field full" style="background:var(--surface-2);padding:10px 14px;border-radius:8px;border:1px solid var(--border)">
              <label style="font-size:12px;font-weight:600;color:var(--text);margin-bottom:6px;display:block">Combination Loss Inclusions (Select all that apply) *</label>
              <div style="display:flex;gap:18px;flex-wrap:wrap">
                <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;cursor:pointer">
                  <input type="checkbox" id="nc-comb-injury" ${s.combinationIncludesInjury === '1' ? 'checked' : ''}>
                  <span>Bodily Injury</span>
                </label>
                <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;cursor:pointer">
                  <input type="checkbox" id="nc-comb-death" ${s.combinationIncludesDeath === '1' ? 'checked' : ''}>
                  <span>Death / Fatal</span>
                </label>
                <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;cursor:pointer">
                  <input type="checkbox" id="nc-comb-tppd" ${s.combinationIncludesTppd === '1' ? 'checked' : ''}>
                  <span>Third-Party Property Damage (TPPD)</span>
                </label>
              </div>
            </div>
          ` : ''}
          <div class="field full">
            <label for="nc-note">Accident Statement</label>
            <div class="fnol-textarea-wrap">
              <textarea id="nc-note" placeholder="Verbally describe or type how the accident occurred…">${esc(s.accNote)}</textarea>
              <button type="button" id="fnol-voice-btn" class="fnol-voice-btn-inside" title="Click to speak accident statement" aria-label="Voice input">
                <span class="fnol-voice-btn-icon">${icon('mic', 14)}</span>
              </button>
            </div>
          </div>
          ${isLate ? `
            <div id="nc-delay-box" style="grid-column:1/-1;margin-top:2px">
              <label for="nc-delay-exp" style="font-size:12px;font-weight:600;color:var(--text-2);display:block;margin-bottom:3px">
                Delay Explanation <span style="font-size:11px;color:var(--muted)">(Late intimation >${delayLimit} days)</span>
              </label>
              <textarea id="nc-delay-exp" placeholder="Provide reason / explanation for delayed intimation…">${esc(s.delayExplanation)}</textarea>
            </div>
          ` : ''}
        </div>
      </div>

      <!-- Conditional Sub-Loss Sections -->
      ${(() => {
        const showDeath = s.loss === 'Death' || (s.loss === 'Combination' && s.combinationIncludesDeath === '1');
        const showInjury = s.loss === 'Bodily injury' || (s.loss === 'Combination' && s.combinationIncludesInjury === '1');
        const showTppd = s.loss === 'TP property damage' || (s.loss === 'Combination' && s.combinationIncludesTppd === '1');
        const showVictims = showDeath || showInjury;

        let out = '';

        // 1. Victim & Claimant Details (For Death, Bodily injury, and Combination with Injury/Death)
        if (showVictims) {
          out += `
            <div class="fnol-section" id="fnol-sec-victims">
              <div class="fnol-sec-h">
                <h4>${icon('users', 15)} Victim & Claimant Details</h4>
                <button type="button" class="btn sm" data-act="fnol-add-victim">${icon('plus', 14)} Add Victim</button>
              </div>

              <div class="fnol-victims-list">
                ${s.victims.map((v, i) => `
                  <div class="fnol-victim-row ${i === 0 ? 'is-primary' : ''}">
                    <div class="fnol-vrow-meta">
                      <span class="fnol-vrow-tag">Victim #${i + 1}</span>
                      ${i === 0 ? '<span class="fnol-vrow-primary-chip">Primary Claimant</span>' : ''}
                    </div>
                    <div class="fnol-vrow-grid">
                      <div class="fnol-vcol vname">
                        <label for="nc-vname-${i}">Victim Name</label>
                        <input id="nc-vname-${i}" placeholder="Enter victim name" value="${esc(v.name || (i === 0 ? s.claimant : ''))}">
                      </div>
                      <div class="fnol-vcol vage">
                        <label for="nc-vage-${i}">Age</label>
                        <input id="nc-vage-${i}" type="number" min="1" max="110" placeholder="e.g. 35" value="${esc(v.age || '')}">
                      </div>
                      <div class="fnol-vcol vphone">
                        <label for="nc-vphone-${i}">Contact Number</label>
                        <input id="nc-vphone-${i}" placeholder="Enter contact number" value="${esc(v.contact || (i === 0 ? s.claimantContact : ''))}">
                      </div>
                      ${i > 0 ? `
                        <div class="fnol-vcol vaction">
                          <label class="vaction-spacer" aria-hidden="true">&nbsp;</label>
                          <button type="button" class="fnol-vrow-remove-btn" data-act="fnol-remove-victim" data-vidx="${i}" title="Remove Victim #${i + 1}" aria-label="Remove Victim #${i + 1}">
                            ${icon('trash', 14)}
                          </button>
                        </div>
                      ` : `
                        <div class="fnol-vcol vaction vaction-empty" aria-hidden="true"></div>
                      `}
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          `;
        }

        // 2. Injury & Treatment Details (Clean title, conditional)
        if (showInjury) {
          out += `
            <div class="fnol-section" id="fnol-sec-victims">
              <div class="fnol-sec-h">
                <h4>${icon('activity', 15)} Injury & Treatment Details</h4>
              </div>
              <div class="form">
                ${f('nc-inj-nature', 'Nature of Injury *', `<input id="nc-inj-nature" placeholder="e.g. Compound fracture of femur, head trauma" value="${esc(s.injuryDetails.injuryNature || '')}">`)}
                ${f('nc-inj-hosp', 'Hospital / Clinic Name', `<input id="nc-inj-hosp" placeholder="e.g. Government General Hospital / Apollo" value="${esc(s.injuryDetails.hospitalName || '')}">`)}
                ${f('nc-inj-treat', 'Treatment Status', `
                  <select id="nc-inj-treat">
                    <option value="" ${!s.injuryDetails.treatmentStatus ? 'selected' : ''}>Select treatment status</option>
                    <option value="In-patient" ${s.injuryDetails.treatmentStatus === 'In-patient' ? 'selected' : ''}>In-patient (Hospitalised)</option>
                    <option value="Out-patient" ${s.injuryDetails.treatmentStatus === 'Out-patient' ? 'selected' : ''}>Out-patient (OPD)</option>
                    <option value="Discharged" ${s.injuryDetails.treatmentStatus === 'Discharged' ? 'selected' : ''}>Discharged / Recovered</option>
                  </select>
                `)}
                ${f('nc-inj-mlc', 'MLC / Medico-Legal Certificate No.', `<input id="nc-inj-mlc" placeholder="e.g. MLC/2025/4412" value="${esc(s.injuryDetails.mlcRef || '')}">`)}
              </div>
            </div>
          `;
        }

        // 3. Deceased & Legal Heir Details (Clean title, conditional)
        if (showDeath) {
          out += `
            <div class="fnol-section" id="fnol-sec-victims">
              <div class="fnol-sec-h">
                <h4>${icon('alert', 15)} Deceased & Legal Heir Details</h4>
              </div>
              <div class="form">
                ${f('nc-death-pm', 'Post-Mortem / Death Certificate No.', `<input id="nc-death-pm" placeholder="e.g. PM/2025/0842" value="${esc(s.deathDetails.postMortemNo || '')}">`)}
                ${f('nc-death-occ', 'Deceased Occupation', `<input id="nc-death-occ" placeholder="e.g. Salaried Employee / Business / Agriculture" value="${esc(s.deathDetails.deceasedOccupation || '')}">`)}
                ${f('nc-death-inc', 'Annual Income (₹ Lakhs)', `<input id="nc-death-inc" placeholder="e.g. 6.50" value="${esc(s.deathDetails.annualIncome || '')}">`)}
                ${f('nc-death-heir', 'Primary Legal Heir / Dependent', `<input id="nc-death-heir" placeholder="Name and relationship of primary claimant / legal heir" value="${esc(s.claimant || '')}">`)}
              </div>
            </div>
          `;
        }

        // 4. Third-Party Property Damage Details (Clean title, conditional)
        if (showTppd) {
          out += `
            <div class="fnol-section" id="fnol-sec-victims">
              <div class="fnol-sec-h">
                <h4>${icon('wrench', 15)} Third-Party Property Damage Details</h4>
              </div>
              <div class="form">
                ${f('nc-prop-desc', 'Damaged Property / Vehicle Description', `<input id="nc-prop-desc" placeholder="e.g. Third-party vehicle rear bumper / commercial shop wall" value="${esc(s.propertyDetails.propDescription || '')}">`)}
                ${f('nc-prop-owner', 'Property Owner Name & Contact', `<input id="nc-prop-owner" placeholder="Name and phone number of property owner" value="${esc(s.propertyDetails.ownerDetails || '')}">`)}
                ${f('nc-prop-loss', 'Estimated Loss Amount (₹)', `<input id="nc-prop-loss" placeholder="e.g. 75000" value="${esc(s.propertyDetails.estimatedLoss || '')}">`)}
              </div>
            </div>
          `;
        }

        return out;
      })()}

      <!-- Police & Statutory Details -->
      <div class="fnol-section">
        <div class="fnol-sec-h">
          <h4>${icon('clipboard', 15)} Police & Statutory Details</h4>
        </div>
        <div class="form">
          ${f('nc-fir', (s.channel === 'e-DAR' || s.channel === 'Police FAR') ? 'FIR Number *' : 'FIR Number', `<input id="nc-fir" placeholder="e.g. FIR 214/2025" value="${esc(s.fir)}">`)}
          ${f('nc-ps', (s.channel === 'e-DAR' || s.channel === 'Police FAR') ? 'Police Station *' : 'Police Station', `<input id="nc-ps" placeholder="e.g. Adyar PS, Chennai" value="${esc(s.ps)}">`)}
          ${f('nc-edar', 'e-DAR Reference / Ack', `<input id="nc-edar" placeholder="e.g. EDAR/TN/2025/11045" value="${esc(s.edarRef)}">`)}

          ${f('nc-sum', 'Court summons received?', `
            <select id="nc-sum">
              <option value="0" ${s.summons === '0' ? 'selected' : ''}>No</option>
              <option value="1" ${s.summons === '1' ? 'selected' : ''}>Yes – capture summons details</option>
            </select>
          `)}

          <!-- Conditional Court Summons Fields -->
          <div id="nc-sum-fields" style="grid-column:1/-1;display:${s.summons === '1' ? 'grid' : 'none'};grid-template-columns:1fr 1fr 1fr 1fr 1fr;gap:10px;background:var(--surface-2);padding:10px 12px;border-radius:8px;border:1px solid var(--border)">
            <div class="field"><label>Court</label><input id="nc-court-name" placeholder="e.g. MACT Court, Chennai" value="${esc(s.courtName)}"></div>
            <div class="field"><label>Case no.</label><input id="nc-court-case" placeholder="e.g. MCOP 112/2025" value="${esc(s.caseNo)}"></div>
            <div class="field"><label>Petition date</label><input id="nc-court-pet-date" type="date" value="${esc(s.petitionDate || '')}"></div>
            <div class="field"><label>Summons date</label><input id="nc-court-sum-date" type="date" value="${esc(s.summonsDate || '')}"></div>
            <div class="field"><label>Next date</label><input id="nc-court-date" type="date" value="${esc(s.courtDate || '')}"></div>
          </div>
        </div>
      </div>

      <!-- Document Attachments -->
      <div class="fnol-section" id="fnol-sec-documents">
        <div class="fnol-sec-h">
          <h4>${icon('file', 15)} Document Attachments</h4>
        </div>
          <span style="font-size:11.5px;color:var(--muted)">Compact Uploads</span>
        </div>
        <div class="fnol-doc-grid">
          ${[
        { key: 'fir', label: 'FIR Copy', defName: (s.fir ? s.fir.replace(/[^a-zA-Z0-9]/g, '_') : 'FIR_Adyar_214') + '.pdf' },
        { key: 'far', label: 'FAR / Accident Report', defName: 'FAR_Accident_Report_2025.pdf' },
        { key: 'statement', label: 'Accident Statement', defName: 'Claimant_Statement_Adyar.pdf' },
        { key: 'supporting', label: 'Supporting Documents', defName: 'Hospital_Spot_Photos.pdf' }
      ].map(d => {
        const doc = s.documents[d.key];
        if (doc) {
          return `
                <div class="fnol-doc-box attached">
                  <div>
                    <div style="font-size:12px;font-weight:600;color:var(--text)">${esc(doc.name)}</div>
                    <small style="color:var(--muted)">${doc.size} · <span style="color:#059669;font-weight:600">✓ Uploaded</span></small>
                  </div>
                  <button type="button" class="icon-btn" data-act="fnol-remove-doc" data-doc="${d.key}" title="Remove file" style="color:var(--muted)">${icon('x', 14)}</button>
                </div>
              `;
        }
        return `
              <div class="fnol-doc-box">
                <div>
                  <div style="font-size:12px;font-weight:600">${d.label}</div>
                  <small style="color:var(--muted)">PDF, JPG or PNG (Max 10MB)</small>
                </div>
                <button type="button" class="btn sm" data-act="fnol-upload-doc" data-doc="${d.key}" data-defname="${d.defName}">${icon('upload', 13)} Attach</button>
              </div>
            `;
      }).join('')}
        </div>
      </div>

      <div class="fnol-step2-notice" style="display:flex;align-items:center;gap:8px;margin-top:14px;padding:10px 14px;background:color-mix(in srgb,var(--primary) 6%,var(--surface));border:1px solid color-mix(in srgb,var(--primary) 22%,var(--border));border-radius:8px;font-size:12px;color:var(--text-2)">
        <span style="color:var(--primary);display:inline-flex">${icon('shieldCheck', 15)}</span>
        <span>Completed Accident, Claimant, FIR &amp; Document details? Click <b>Next: Review &amp; Submit</b> below to confirm and review your submission.</span>
      </div>
    `;
  };

  const renderFnolStep3 = (s) => {
    evaluateNbnrStatus(s);
    const docsCount = Object.values(s.documents).filter(Boolean).length;
    const isLateMissingExp = s.isDelay && !s.delayExplanation.trim();
    const delayLimit = s.configuredDelayDays || (window.TP && window.TP.CONFIG && window.TP.CONFIG.intimationDelayDays) || 30;

    const accD = new Date(s.accDate);
    const diffDays = Number.isFinite(accD.getTime()) ? Math.floor((Date.now() - accD.getTime()) / 864e5) : 0;

    const isNotificationChannel = s.channel === 'Police FAR' || s.channel === 'e-DAR';
    const hasPolicy = s.policySearched && s.policy && !s.isNbnr && s.policy !== 'Pending PAS search';
    const isUnconfirmedPolicy = !hasPolicy || s.isNbnr;

    const isPriority = s.loss === 'Death' ||
      (s.loss === 'Combination' && s.combinationIncludesDeath === '1') ||
      s.isSeriousInjury === '1';

    return `
      <!-- Validation Summary -->
      <div class="fnol-section" style="background:color-mix(in srgb,var(--primary) 2%,var(--surface))">
        <div class="fnol-sec-h">
          <h4>${icon('shieldCheck', 15)} Pre-Submission Validation Checklist</h4>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <!-- Duplicate Check -->
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:var(--surface);border:1px solid var(--border);border-radius:6px;font-size:12px">
            <span>Duplicate Claim Check</span>
            ${s.duplicateClaims && s.duplicateClaims.length ? `
              <span class="chip amber" style="--c:#f59e0b">Warning: ${s.duplicateClaims.length} active found</span>
            ` : `
              <span class="chip green">Passed (No duplicates)</span>
            `}
          </div>

          <!-- Policy Validation -->
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:var(--surface);border:1px solid var(--border);border-radius:6px;font-size:12px">
            <span>Policy In-Force Check</span>
            ${hasPolicy ? `
              <span class="chip green">Passed (In force)</span>
            ` : `
              <span class="chip gray">NBNR (${esc(s.nbnrReason || 'Policy Unconfirmed')})</span>
            `}
          </div>

          <!-- TP Cover Validation -->
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:var(--surface);border:1px solid var(--border);border-radius:6px;font-size:12px">
            <span>Third-Party Cover Check</span>
            ${hasPolicy && s.tpCoverValid === true ? `
              <span class="chip green">Passed (TP cover active)</span>
            ` : `
              <span class="chip gray">NBNR (Unconfirmed)</span>
            `}
          </div>

          <!-- Premium Realised Check -->
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:var(--surface);border:1px solid var(--border);border-radius:6px;font-size:12px">
            <span>Premium Realised Check</span>
            ${hasPolicy && (s.premiumStatus && s.premiumStatus.toLowerCase().includes('realised')) ? `
              <span class="chip green">Passed (64VB Confirmed)</span>
            ` : `
              <span class="chip amber" style="--c:#f59e0b">Pending (PAS Verification)</span>
            `}
          </div>

          <!-- Mandatory Fields Check -->
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:var(--surface);border:1px solid var(--border);border-radius:6px;font-size:12px">
            <span>Mandatory Fields Check</span>
            <span class="chip green">Passed (All complete)</span>
          </div>

          <!-- Delay-in-Intimation Check (configured number of days) -->
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:var(--surface);border:1px solid var(--border);border-radius:6px;font-size:12px">
            <span>Delay-in-Intimation Check (${delayLimit} days threshold)</span>
            ${!s.isDelay ? `
              <span class="chip green">Passed (Within ${delayLimit} days)</span>
            ` : !isLateMissingExp ? `
              <span class="chip green">Passed (Explanation logged · ${diffDays} days)</span>
            ` : `
              <span class="chip red" style="--c:#ef4444">Failed (Explanation required · ${diffDays} days)</span>
            `}
          </div>

          <!-- Documents Info Row (collected after registration) -->
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:var(--surface);border:1px solid var(--border);border-radius:6px;font-size:12px;${!isPriority ? 'grid-column:1/-1' : ''}">
            <span>Documents: collected after registration</span>
            <span class="chip ${docsCount > 0 ? 'green' : 'gray'}">${docsCount > 0 ? `${docsCount} attached (Optional at FNOL)` : 'Pending post-registration'}</span>
          </div>

          <!-- Priority Flag Row (shown for Death, Combination or serious injury) -->
          ${isPriority ? `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:color-mix(in srgb,var(--red) 5%,var(--surface));border:1px solid color-mix(in srgb,var(--red) 25%,var(--border));border-radius:6px;font-size:12px">
              <span style="font-weight:600;display:flex;align-items:center;gap:6px;color:var(--text)">
                ${icon('alert', 13)} Priority Handling Flag
              </span>
              <span class="chip red" style="--c:#ef4444;font-weight:700">Priority Flagged · ${s.loss === 'Death' ? 'Fatal Loss' : s.loss === 'Combination' ? 'Fatal & Injury' : 'Serious Injury'}</span>
            </div>
          ` : ''}
        </div>
      </div>

      <!-- Compact Tabular Review & Submit Layout -->
      <div class="fnol-rev-tabular-wrap">
        
        <!-- 1. Policy & Vehicle Details -->
        <div class="fnol-rev-block">
          <div class="fnol-rev-block-h">
            <h4>${icon('shield', 14)} Policy & Vehicle Details</h4>
            <button type="button" class="fnol-rev-edit-btn" data-act="fnol-step-1" data-target="fnol-sec-policy">Edit</button>
          </div>
          <div class="fnol-rev-table-wrap">
            <table class="fnol-rev-table">
              <tbody>
                <tr>
                  <td class="lbl">Policy Number</td>
                  <td class="val">
                    ${hasPolicy ? `<b class="mono" style="color:var(--primary)">${esc(s.policy)}</b>` : (s.policyState === 'link_later' || s.policyUnknownLinkLater) ? `<span class="chip blue" style="font-size:10.5px">Pending Linkage (Link Later)</span>` : `<span class="chip amber" style="font-size:10.5px">Unconfirmed (NBNR)</span>`}
                  </td>
                  <td class="lbl">Insured Name</td>
                  <td class="val">${hasPolicy ? `<b>${esc(s.insured || '—')}</b>` : '<span style="color:var(--muted)">Pending PAS linkage</span>'}</td>
                </tr>
                <tr>
                  <td class="lbl">Cover Type</td>
                  <td class="val">${hasPolicy ? esc(s.coverType || 'Comprehensive Motor Package') : '<span style="color:var(--muted)">—</span>'}</td>
                  <td class="lbl">Policy Period</td>
                  <td class="val">${hasPolicy ? esc(s.period || (fmtDMY(s.startDate) + ' to ' + fmtDMY(s.endDate))) : '<span style="color:var(--muted)">—</span>'}</td>
                </tr>
                <tr>
                  <td class="lbl">Vehicle Number</td>
                  <td class="val"><b class="mono">${esc(s.vehicle || s.searchQuery || '—')}</b></td>
                  <td class="lbl">Make / Model</td>
                  <td class="val">${esc(s.makeModel || '—')}</td>
                </tr>
                <tr>
                  <td class="lbl">Chassis Number</td>
                  <td class="val"><span class="mono">${esc(s.chassisEngine || s.chassisNo || '—')}</span></td>
                  <td class="lbl">Intimation Channel</td>
                  <td class="val"><span class="chip" style="font-size:11px">${esc(s.channel || 'Portal / App')}</span></td>
                </tr>
              </tbody>
            </table>
          </div>
          ${s.policyState === 'nbnr' ? `
            <div class="fnol-sub-panel" style="background:color-mix(in srgb,var(--amber) 8%,var(--surface-2));color:#d97706;border-top:1px solid color-mix(in srgb,var(--amber) 25%,var(--border))">
              <span style="font-weight:700;display:flex;align-items:center;gap:5px">${icon('alert', 13)} Parked as NBNR:</span>
              <span>Reason: <b>${esc(s.nbnrReason || 'Policy Not Found')}</b> · Notification Ref: <span class="mono"><b>${esc(s.notificationRef)}</b></span></span>
            </div>
          ` : ''}
        </div>

        <!-- 2. Intimator & Appointment Details -->
        <div class="fnol-rev-block">
          <div class="fnol-rev-block-h">
            <h4>${icon('user', 14)} Intimator & Appointment Details</h4>
            <button type="button" class="fnol-rev-edit-btn" data-act="fnol-step-1" data-target="fnol-sec-intimator">Edit</button>
          </div>
          <div class="fnol-rev-table-wrap">
            <table class="fnol-rev-table">
              <tbody>
                <tr>
                  <td class="lbl">Intimator Name</td>
                  <td class="val"><b>${esc(s.intimatorName || s.insured || 'Primary Intimator')}</b></td>
                  <td class="lbl">Contact Number</td>
                  <td class="val">${esc(s.intimatorPhone || '—')} ${s.intimatorEmail ? `· <small style="color:var(--muted)">${esc(s.intimatorEmail)}</small>` : ''}</td>
                </tr>
                <tr>
                  <td class="lbl">Capacity</td>
                  <td class="val">${esc(s.intimatorRel || 'Insured / Policyholder')}</td>
                  <td class="lbl">Investigator Status</td>
                  <td class="val">
                    <span class="chip blue" style="font-size:10.5px">Auto-Referral</span>
                    <small style="color:var(--muted);margin-left:4px">Dispatched on registration</small>
                  </td>
                </tr>
                <tr>
                  <td class="lbl">Advocate Appointment</td>
                  <td class="val" colspan="3">
                    ${(s.channel === 'MACT summons / notice' || s.summons === '1') ? `
                      <b>${esc(s.advocate || 'Empaneled Advocate')}</b> (${esc(s.advocateCourt || 'Court Panel')})
                      <span class="chip amber" style="font-size:10.5px;--c:#f59e0b;margin-left:4px">Sent for approval</span>
                      ${s.advocateContact ? `· <small style="color:var(--text-2)">${esc(s.advocateContact)}</small>` : ''}
                    ` : `
                      <span style="color:var(--muted)">Initiated upon receipt of MACT summons / notice</span>
                    `}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- 3. Accident & Police Details -->
        <div class="fnol-rev-block">
          <div class="fnol-rev-block-h">
            <h4>${icon('pin', 14)} Accident & Police Details</h4>
            <button type="button" class="fnol-rev-edit-btn" data-act="fnol-step-2" data-target="fnol-sec-accident">Edit</button>
          </div>
          <div class="fnol-rev-table-wrap">
            <table class="fnol-rev-table">
              <tbody>
                <tr>
                  <td class="lbl">Accident Date & Time</td>
                  <td class="val">
                    <b>${fmtDMY(s.accDate)} · ${esc(s.accTime || '14:30')}</b>
                    ${s.isDelay ? `<span class="chip amber" style="font-size:10px;--c:#f59e0b;margin-left:4px">${icon('clock', 10)} Late (${diffDays}d)</span>` : ''}
                  </td>
                  <td class="lbl">Accident Location</td>
                  <td class="val"><b>${esc(shortenLocation(s.place))}</b></td>
                </tr>
                <tr>
                  <td class="lbl">Loss Type</td>
                  <td class="val">
                    <span class="chip ${s.loss === 'Death' ? 'red' : 'blue'}" style="font-size:11px">${esc(s.loss)}</span>
                    ${isPriority ? `<span class="chip red" style="font-size:10px;--c:#ef4444;margin-left:4px">${icon('alert', 10)} Priority</span>` : ''}
                  </td>
                  <td class="lbl">Number of Vehicles</td>
                  <td class="val"><b>${esc(s.vehiclesInvolved || 2)}</b></td>
                </tr>
                <tr>
                  <td class="lbl">Insured Driver</td>
                  <td class="val"><b>${esc(s.driverName || 'Not reported')}</b> ${s.driverDl ? `· DL: <span class="mono">${esc(s.driverDl)}</span>` : ''}</td>
                  <td class="lbl">Police Station</td>
                  <td class="val">${esc(s.ps || '—')}</td>
                </tr>
                <tr>
                  <td class="lbl">FIR / GD Number</td>
                  <td class="val"><b class="mono">${esc(s.fir || '—')}</b></td>
                  <td class="lbl">Accident Event Ref</td>
                  <td class="val">
                    ${(s.sourceEdarRef || s.edarRef) ? `e-DAR: <b class="mono">${esc(s.sourceEdarRef || s.edarRef)}</b>` : (s.summons === '1' || s.caseNo) ? `MACT: <b class="mono">${esc(s.caseNo || s.courtName || 'Summons logged')}</b>` : s.eventTag ? `<span class="chip">${esc(s.eventTag)}</span>` : '<span style="color:var(--muted)">Normal Intimation</span>'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          ${s.isDelay && s.delayExplanation ? `
            <div class="fnol-sub-panel">
              <span style="font-weight:700;color:var(--muted)">Delay Explanation (${diffDays} days):</span>
              <span><em>${esc(s.delayExplanation)}</em></span>
            </div>
          ` : ''}
          ${(s.summons === '1' || s.caseNo) ? `
            <div class="fnol-sub-panel">
              <span style="font-weight:700;display:flex;align-items:center;gap:5px">${icon('scale', 12)} MACT Summons Details:</span>
              <span>Court: <b>${esc(s.courtName || 'MACT Court')}</b></span>
              <span>Case: <b class="mono">${esc(s.caseNo || '—')}</b></span>
              ${s.petitionDate ? `<span>Petition: ${fmtDMY(s.petitionDate)}</span>` : ''}
              ${s.courtDate ? `<span>Next Date: <b>${fmtDMY(s.courtDate)}</b></span>` : ''}
            </div>
          ` : ''}
        </div>

        <!-- 4. Victims & Claimant Details (Compact Data Table) -->
        <div class="fnol-rev-block">
          <div class="fnol-rev-block-h">
            <h4>${icon('users', 14)} Victims & Claimant Details (${s.victims ? s.victims.length : 1} Victim${s.victims && s.victims.length > 1 ? 's' : ''})</h4>
            <button type="button" class="fnol-rev-edit-btn" data-act="fnol-step-2" data-target="fnol-sec-victims">Edit</button>
          </div>
          <div style="overflow-x:auto;max-height:220px;overflow-y:auto">
            <table class="fnol-rev-data-table">
              <thead>
                <tr>
                  <th style="width:45px">S.No</th>
                  <th>Victim Name</th>
                  <th style="width:65px">Age</th>
                  <th style="width:75px">Gender</th>
                  <th>Occupation</th>
                  <th>Contact</th>
                  <th>Loss Type</th>
                </tr>
              </thead>
              <tbody>
                ${(s.victims && s.victims.length ? s.victims : [{ name: s.claimant, age: '—', gender: '—', occupation: '—', contact: s.claimantContact }]).map((v, i) => `
                  <tr>
                    <td><b>#${i + 1}</b></td>
                    <td>
                      <b>${esc(v.name || (i === 0 ? s.claimant : '') || 'Third-Party Victim')}</b>
                      ${i === 0 ? '<span class="chip" style="font-size:9.5px;padding:1px 5px;margin-left:4px">Primary</span>' : ''}
                    </td>
                    <td>${esc(v.age || '—')}</td>
                    <td>${esc(v.gender || '—')}</td>
                    <td>${esc(v.occupation || '—')}</td>
                    <td>${esc(v.contact || (i === 0 ? s.claimantContact : '') || '—')}</td>
                    <td><span class="chip ${s.loss === 'Death' ? 'red' : 'blue'}" style="font-size:10.5px">${esc(s.loss)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <!-- Death Loss Sub-details (Legal Heirs & Dependents) -->
          ${(s.loss === 'Death' || (s.loss === 'Combination' && s.combinationIncludesDeath === '1')) ? `
            <div class="fnol-sub-panel">
              <span style="font-weight:700;color:var(--red);display:flex;align-items:center;gap:5px">${icon('alert', 12)} Fatal Loss Specifics:</span>
              <span>Post-Mortem No: <b class="mono">${esc(s.deathDetails?.postMortemNo || 'PM-Pending')}</b></span>
              <span>Deceased Occupation: <b>${esc(s.deathDetails?.deceasedOccupation || 'Salaried / Employed')}</b></span>
              <span>Annual Income: <b>₹ ${esc(s.deathDetails?.annualIncome || '6.50')} Lakhs</b></span>
              <span>Legal Heirs: <b>${esc(s.claimant || 'Primary Claimant')} (Dependent)</b></span>
            </div>
          ` : ''}

          <!-- Injury Loss Sub-details (Medical & Treatment) -->
          ${(s.loss === 'Bodily injury' || (s.loss === 'Combination' && s.combinationIncludesInjury === '1')) ? `
            <div class="fnol-sub-panel">
              <span style="font-weight:700;color:var(--primary);display:flex;align-items:center;gap:5px">${icon('activity', 12)} Injury & Medical Particulars:</span>
              <span>Nature of Injury: <b>${esc(s.injuryDetails?.injuryNature || 'Trauma / Multiple fractures')}</b></span>
              <span>Hospital: <b>${esc(s.injuryDetails?.hospitalName || 'General Hospital')}</b></span>
              <span>Treatment Status: <span class="chip" style="font-size:10.5px">${esc(s.injuryDetails?.treatmentStatus || 'In-patient')}</span></span>
              ${s.injuryDetails?.mlcRef ? `<span>MLC Ref: <b class="mono">${esc(s.injuryDetails.mlcRef)}</b></span>` : ''}
            </div>
          ` : ''}

          <!-- TPPD Sub-details -->
          ${(s.loss === 'TP property damage' || (s.loss === 'Combination' && s.combinationIncludesTppd === '1')) ? `
            <div class="fnol-sub-panel">
              <span style="font-weight:700;color:var(--primary);display:flex;align-items:center;gap:5px">${icon('wrench', 12)} Property Damage Particulars:</span>
              <span>Damaged Property: <b>${esc(s.propertyDetails?.propDescription || 'Third-party vehicle/asset')}</b></span>
              <span>Owner: <b>${esc(s.propertyDetails?.ownerDetails || '—')}</b></span>
              <span>Claimed / Est. Amount: <b>₹ ${esc(s.propertyDetails?.estimatedLoss || '75,000')}</b></span>
            </div>
          ` : ''}
        </div>

        <!-- 5. Documents Summary (Compact Inline List / Table) -->
        <div class="fnol-rev-block">
          <div class="fnol-rev-block-h">
            <h4>${icon('file', 14)} Document Summary (${docsCount} Document${docsCount !== 1 ? 's' : ''} Uploaded)</h4>
            <button type="button" class="fnol-rev-edit-btn" data-act="fnol-step-2" data-target="fnol-sec-documents">Edit</button>
          </div>
          <div style="overflow-x:auto">
            <table class="fnol-rev-data-table">
              <thead>
                <tr>
                  <th>Document Name</th>
                  <th>Document Type</th>
                  <th>Uploaded Date</th>
                  <th>Status</th>
                  <th style="text-align:right">View Action</th>
                </tr>
              </thead>
              <tbody>
                ${[
        { key: 'fir', type: 'Police Record', label: 'FIR Copy', defName: (s.fir ? s.fir.replace(/[^a-zA-Z0-9]/g, '_') : 'FIR_214') + '.pdf' },
        { key: 'far', type: 'Statutory Report', label: 'FAR / Accident Report', defName: 'FAR_Accident_Report_2025.pdf' },
        { key: 'statement', type: 'Intimation Evidence', label: 'Accident Statement', defName: 'Claimant_Statement.pdf' },
        { key: 'supporting', type: 'Supporting Evidence', label: 'Supporting Documents', defName: 'Hospital_Spot_Photos.pdf' }
      ].map(d => {
        const doc = s.documents[d.key];
        const isUploaded = !!doc;
        const docName = isUploaded ? doc.name : d.defName;
        const docSize = isUploaded ? doc.size : '—';
        const uploadDate = isUploaded ? fmtDMY(new Date()) : '—';
        return `
                    <tr>
                      <td>
                        <span style="display:inline-flex;align-items:center;gap:6px">
                          ${icon('file', 13)}
                          <b>${esc(docName)}</b>
                          ${isUploaded ? `<small style="color:var(--muted)">(${docSize})</small>` : ''}
                        </span>
                      </td>
                      <td>${esc(d.label)}</td>
                      <td>${uploadDate}</td>
                      <td>
                        ${isUploaded ? `<span class="chip green" style="font-size:10.5px">${icon('check', 10)} Uploaded</span>` : `<span class="chip gray" style="font-size:10.5px">Pending post-registration</span>`}
                      </td>
                      <td style="text-align:right">
                        ${isUploaded ? `
                          <button type="button" class="btn sm" style="font-size:11px;padding:2px 8px" onclick="TP.toast('Previewing ' + '${esc(docName)}', 'file')">
                            ${icon('eye', 12)} View
                          </button>
                        ` : `
                          <span style="font-size:11px;color:var(--muted)">Optional at FNOL</span>
                        `}
                      </td>
                    </tr>
                  `;
      }).join('')}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      <!-- Outcome Banner (Above buttons) -->
      ${s.policyState === 'link_later' || s.policyUnknownLinkLater ? `
        <div style="margin-top:14px;padding:12px 16px;border-radius:10px;display:flex;align-items:center;gap:12px;background:color-mix(in srgb,var(--primary) 8%,var(--surface));border:1px solid color-mix(in srgb,var(--primary) 28%,var(--border));width:100%;box-sizing:border-box">
          <div style="color:var(--primary);flex-shrink:0">${icon('file', 22)}</div>
          <div>
            <div style="font-weight:700;font-size:13px;color:var(--primary)">Saved as TP Notification (Policy Linkage Pending)</div>
            <div style="font-size:11.5px;color:var(--text-2);margin-top:2px">Statutory intimation will be recorded under notification reference <b class="mono">${esc(s.notificationRef)}</b>. No claim number will be generated until policy is linked.</div>
          </div>
        </div>
      ` : s.policyState === 'nbnr' ? `
        <div style="margin-top:14px;padding:12px 16px;border-radius:10px;display:flex;align-items:center;gap:12px;background:color-mix(in srgb,var(--amber) 8%,var(--surface));border:1px solid color-mix(in srgb,var(--amber) 32%,var(--border));width:100%;box-sizing:border-box">
          <div style="color:#d97706;flex-shrink:0">${icon('alert', 22)}</div>
          <div>
            <div style="font-weight:700;font-size:13px;color:#d97706">Parked as NBNR: ${esc(s.nbnrReason || 'Policy Not Found')}</div>
            <div style="font-size:11.5px;color:var(--text-2);margin-top:2px">Unconfirmed policy / validation failure. Record will be parked under reference <b class="mono">${esc(s.notificationRef)}</b> without generating a claim number.</div>
          </div>
        </div>
      ` : isNotificationChannel ? `
        <div style="margin-top:14px;padding:12px 16px;border-radius:10px;display:flex;align-items:center;gap:12px;background:color-mix(in srgb,var(--primary) 8%,var(--surface));border:1px solid color-mix(in srgb,var(--primary) 28%,var(--border));width:100%;box-sizing:border-box">
          <div style="color:var(--primary);flex-shrink:0">${icon('file', 22)}</div>
          <div>
            <div style="font-weight:700;font-size:13px;color:var(--primary)">Saved as TP notification (no claim no.)</div>
            <div style="font-size:11.5px;color:var(--text-2);margin-top:2px">Statutory intimation from ${esc(s.channel)} will be recorded as a TP notification without claim number generation.</div>
          </div>
        </div>
      ` : `
        <div style="margin-top:14px;padding:12px 16px;border-radius:10px;display:flex;align-items:center;gap:12px;background:color-mix(in srgb,var(--green) 8%,var(--surface));border:1px solid color-mix(in srgb,var(--green) 28%,var(--border));width:100%;box-sizing:border-box">
          <div style="color:#059669;flex-shrink:0">${icon('checkCircle', 22)}</div>
          <div>
            <div style="font-weight:700;font-size:13px;color:#059669">Claim will be registered with verified policy</div>
            <div style="font-size:11.5px;color:var(--text-2);margin-top:2px">Third-party claim number will be generated immediately, initial reserve established, and statutory intimations dispatched.</div>
          </div>
        </div>
      `}
    `;
  };

  const renderFnolAck = (s, p) => {
    const isLinkLater = s.policyState === 'link_later' || s.policyUnknownLinkLater;
    const isNbnr = s.policyState === 'nbnr' || s.isNbnr;
    const isDemo = s.isDemoMode || (s.submittedClaim && s.submittedClaim.isDemo);
    const c = s.submittedClaim || {};

    const ackTitle = isDemo
      ? 'Demo Claim Successfully Simulated'
      : isLinkLater
        ? 'Statutory Intimation Logged (Policy Linkage Pending)'
        : isNbnr
          ? 'Claim Parked as NBNR'
          : 'Claim Successfully Registered & Intimated';

    const ackRef = isLinkLater || isNbnr
      ? s.notificationRef
      : c.id;

    return `
      <div class="fnol-ack-box">
        <div class="fnol-ack-badge" style="background:${isDemo ? 'color-mix(in srgb,var(--amber) 15%,var(--surface))' : isLinkLater ? '#eff6ff' : isNbnr ? '#fffbeb' : '#ecfdf5'};color:${isDemo ? '#d97706' : isLinkLater ? '#2563eb' : isNbnr ? '#d97706' : '#059669'}">
          ${icon(isDemo ? 'zap' : isLinkLater ? 'file' : isNbnr ? 'alert' : 'checkCircle', 32)}
        </div>
        <h3 style="font-size:20px;font-weight:700;color:var(--text);margin-bottom:4px">
          ${ackTitle}
        </h3>
        ${isDemo ? `
          <div style="display:inline-flex;align-items:center;gap:6px;background:color-mix(in srgb,var(--amber) 15%,var(--surface));color:#b45309;border:1px solid color-mix(in srgb,var(--amber) 35%,transparent);padding:4px 12px;border-radius:12px;font-size:11.5px;font-weight:700;margin-bottom:12px">
            ${icon('zap', 13)} DEMO DATA SIMULATION · ISOLATED FROM PRODUCTION RECORDS
          </div>
        ` : ''}
        <p style="color:var(--text-2);font-size:13px;margin-bottom:18px">
          ${isDemo
        ? 'Demo claim simulation completed. Verification and policy records were pre-loaded from demo sample data and not submitted to production.'
        : isLinkLater
          ? 'Statutory intimation logged without claim number. Follow-up task created to identify and link policy.'
          : isNbnr
            ? 'Intimation recorded and parked as NBNR (' + esc(s.nbnrReason || 'Policy Not Found') + '). No claim number generated.'
            : 'Unique TP claim registration reference generated. Statutory acknowledgements dispatched.'}
        </p>

        <div style="display:inline-block;padding:8px 20px;border-radius:10px;background:color-mix(in srgb,var(--primary) 10%,transparent);border:1px solid color-mix(in srgb,var(--primary) 25%,transparent);font-size:18px;font-weight:700;color:var(--primary);margin-bottom:18px">
          ${esc(ackRef)}
        </div>

        <div class="fnol-section" style="text-align:left;max-width:620px;margin:0 auto">
          <div class="fnol-kv-grid">
            <div class="fnol-kv-item"><small>Policy Number</small><b>${isLinkLater ? 'Pending Linkage (Link Later)' : isNbnr ? 'Unconfirmed / Not Found' : esc(c.policy || s.policy)}</b></div>
            <div class="fnol-kv-item"><small>Insured Name</small><b>${isLinkLater ? 'Pending Search' : isNbnr ? 'Not confirmed' : esc(c.insured || s.insured)}</b></div>
            <div class="fnol-kv-item"><small>Claimant Name</small><b>${esc(c.claimant || s.claimant || 'Third-party claimant')}</b></div>
            <div class="fnol-kv-item"><small>Loss Type</small><b>${esc(s.loss)}</b></div>
            ${isLinkLater ? `
              <div class="fnol-kv-item"><small>Workflow Status</small><b style="color:#2563eb">TP Notification (Link Later)</b></div>
              <div class="fnol-kv-item"><small>Action Item</small><b>Search & link policy via vehicle / insured</b></div>
              <div class="fnol-kv-item" style="grid-column:1/-1"><small>Notification Reference</small><b class="mono">${esc(s.notificationRef)} (No claim number generated)</b></div>
            ` : isNbnr ? `
              <div class="fnol-kv-item"><small>Reserve</small><b style="color:var(--text-2)">Not set (awaiting registration)</b></div>
              <div class="fnol-kv-item"><small>NBNR Reason</small><b>${esc(s.nbnrReason || 'Policy Not Found')}</b></div>
              <div class="fnol-kv-item" style="grid-column:1/-1"><small>Policy Linkage Target</small><b>Scheduled link by ${fmtDMY(new Date(Date.now() + 15 * 864e5))}, owner ${esc(p.name || 'Claims Handler')}</b></div>
            ` : `
              <div class="fnol-kv-item"><small>Allocated Reserve</small><b style="color:var(--text-2)">${TP.fmtReserve ? TP.fmtReserve(c) : 'Not set (created on registration)'}</b></div>
              <div class="fnol-kv-item"><small>Assigned Handler</small><b>${esc(c.handler || p.name || 'Claims Handler')}</b></div>
              <div class="fnol-kv-item"><small>Current Stage</small><b>${esc(c.stage || 'Intimation')}</b></div>
              <div class="fnol-kv-item"><small>Status</small><b>${esc((c.status || 'intimated').toUpperCase())}</b></div>
            `}
          </div>

          <div style="border-top:1px solid var(--border);margin-top:14px;padding-top:10px;font-size:12px;color:var(--text-2);display:flex;flex-direction:column;gap:5px">
            <b style="color:var(--text);font-size:12px;margin-bottom:2px">Automated Communications & Next Steps:</b>
            <div>✓ Statutory Intimation Acknowledgement dispatched to Intimator (${esc(s.intimatorName || 'Intimator')}) via SMS (${esc(s.intimatorPhone || '—')})</div>
            ${!isLinkLater && !isNbnr ? `
              <div>✓ Intimation reference ${c.id} generated and sent to Claimant</div>
              <div>ℹ Investigation referral triggers automatically upon claim registration</div>
            ` : isLinkLater ? `
              <div>ℹ Record stored under Notification Bucket. Use "Link Policy" in Work Queue once policy details are known.</div>
            ` : `
              <div>ℹ Claim parked under NBNR Queue. Review / Revalidate when policy evidence is submitted.</div>
            `}
          </div>
        </div>
      </div>
    `;
  };

  const renderFnolFooter = (curStep, s, p) => {
    if (curStep === 'ack') {
      const c = s.submittedClaim;
      return `
        <button type="button" class="btn" data-act="close">Close</button>
        <button type="button" class="btn primary" data-act="fnol-view-claim" data-slug="${c ? c.slug : ''}" style="margin-left:auto">
          ${icon('check', 16)} View Claim Workspace
        </button>
      `;
    }

    if (curStep === 1) {
      return `
        <button type="button" class="btn" data-act="close">Cancel</button>
        <button type="button" class="btn primary" data-act="fnol-step-2" style="margin-left:auto">
          Next: Accident & Injury
        </button>
      `;
    }

    if (curStep === 2) {
      return `
        <button type="button" class="btn" data-act="fnol-step-1">Back to Policy Info</button>
        <button type="button" class="btn primary" data-act="fnol-confirm-review" style="margin-left:auto">
          Next: Review & Submit
        </button>
      `;
    }

    // Step 3
    const isLinkLater = s.policyState === 'link_later' || s.policyUnknownLinkLater;
    const isNbnr = s.policyState === 'nbnr';
    const isNotificationChannel = s.channel === 'Police FAR' || s.channel === 'e-DAR';

    let primaryBtnText = `${icon('check', 16)} Intimate &amp; generate claim no.`;
    let primaryAct = 'fnol-submit';

    if (isLinkLater) {
      primaryBtnText = `${icon('file', 14)} Save as TP Notification (Link Later)`;
      primaryAct = 'fnol-save-notification';
    } else if (isNbnr) {
      primaryBtnText = `${icon('shieldCheck', 14)} Save as NBNR`;
      primaryAct = 'fnol-submit';
    } else if (isNotificationChannel) {
      primaryBtnText = `${icon('file', 14)} Save as TP notification`;
      primaryAct = 'fnol-save-notification';
    }

    return `
      <button type="button" class="btn" data-act="fnol-step-2">Back</button>
      <button type="button" class="btn primary" data-act="${primaryAct}" style="margin-left:auto">
        ${primaryBtnText}
      </button>
    `;
  };

  const refreshFnolReviewAndFooter = (s, p) => {
    if (!s || s.step === 'ack') return;
    syncFnolFromDOM();
    if (s.step === 3) {
      const revEl = document.getElementById('fnol-sec-review-inner');
      if (revEl) revEl.innerHTML = renderFnolStep3(s);
    }
    const footerEl = document.getElementById('fnol-modal-footer');
    if (footerEl) {
      footerEl.innerHTML = renderFnolFooter(s.step, s, p);
    }
  };

  const setupFnolScrollNavigation = (scrollContainer) => {
    if (!scrollContainer) return;
    const navBar = document.getElementById('fnol-sticky-nav');
    if (!navBar) return;
    const tabBtns = navBar.querySelectorAll('.fnol-nav-tab');

    tabBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const s = TP.fnolState;
        const p = TP.ctx && TP.ctx.persona;
        if (!s) return;
        const targetId = btn.dataset.target;
        const nextStep = targetId === 'fnol-sec-policy' ? 1 : targetId === 'fnol-sec-accident' ? 2 : 3;

        if (nextStep === s.step) return;

        syncFnolFromDOM();
        if (nextStep === 3 && !s.reviewConfirmed) {
          TP.openFnolConfirmReview && TP.openFnolConfirmReview(p);
          return;
        }
        s.step = nextStep;
        TP.renderFnolModal(p);
      });
    });
  };

  const setupFnolContinuousBindings = (s, p, scrollContainer) => {
    // Channel change
    const chEl = document.getElementById('nc-ch');
    if (chEl) {
      chEl.addEventListener('change', () => {
        syncFnolFromDOM();
        s.channel = chEl.value;
        if (s.channel === 'MACT summons / notice') {
          if (!s.advocateCourt) s.advocateCourt = ADVOCATE_COURTS[0];
          const courtAdvs = ADVOCATE_MASTER.filter(a => a.court === s.advocateCourt);
          if (!s.advocate && courtAdvs.length) {
            s.advocate = courtAdvs[0].name;
            s.advocateContact = courtAdvs[0].contact;
          }
        }
        TP.renderFnolModal(p);
      });
    }

    // Search type
    const stypeEl = document.getElementById('nc-stype');
    if (stypeEl) {
      stypeEl.addEventListener('change', () => {
        s.searchType = stypeEl.value;
        const searchInput = document.getElementById('nc-pol-search');
        if (searchInput) {
          const ph = {
            pol: 'e.g. POL/MTR/2024/004812',
            veh: 'e.g. TN 09 AB 1234',
            chass_eng: 'e.g. ME4JF5166291 or G4LA881920',
            mob: 'e.g. 9840123456'
          };
          searchInput.placeholder = ph[s.searchType] || 'Enter search query';
        }
      });
    }

    // NBNR unknown checkbox
    const nbnrUnknown = document.getElementById('nc-nbnr-unknown');
    if (nbnrUnknown) {
      nbnrUnknown.addEventListener('change', () => {
        s.isNbnr = nbnrUnknown.checked;
        const wrap = document.getElementById('nc-nbnr-wrap');
        if (wrap) wrap.style.display = s.isNbnr ? 'block' : 'none';
        refreshFnolReviewAndFooter(s, p);
      });
    }

    // NBNR reason
    const nbnrReason = document.getElementById('nc-nbnr-reason');
    if (nbnrReason) {
      nbnrReason.addEventListener('change', () => {
        s.nbnrReason = nbnrReason.value;
        refreshFnolReviewAndFooter(s, p);
      });
    }

    // Advocate court
    const courtEl = document.getElementById('nc-adv-court');
    if (courtEl) {
      courtEl.addEventListener('change', () => {
        s.advocateCourt = courtEl.value;
        const courtAdvs = ADVOCATE_MASTER.filter(a => a.court === s.advocateCourt);
        const advEl = document.getElementById('nc-advocate');
        const cEl = document.getElementById('nc-advocate-contact');
        if (courtAdvs.length) {
          s.advocate = courtAdvs[0].name;
          s.advocateContact = courtAdvs[0].contact;
        } else {
          s.advocate = '';
          s.advocateContact = '';
        }
        if (advEl) {
          advEl.innerHTML = '<option value="">Select Advocate</option>' + courtAdvs.map(a => `<option value="${esc(a.name)}" ${s.advocate === a.name ? 'selected' : ''}>${esc(a.name)}</option>`).join('');
        }
        if (cEl) cEl.value = s.advocateContact;
        refreshFnolReviewAndFooter(s, p);
      });
    }

    // Advocate select
    const advEl = document.getElementById('nc-advocate');
    if (advEl) {
      advEl.addEventListener('change', () => {
        s.advocate = advEl.value;
        const match = ADVOCATE_MASTER.find(a => a.name === advEl.value);
        s.advocateContact = match ? match.contact : '';
        const cEl = document.getElementById('nc-advocate-contact');
        if (cEl) cEl.value = s.advocateContact;
        refreshFnolReviewAndFooter(s, p);
      });
    }

    // Demo policy selection (#Demo Mode)
    const demoSelect = document.getElementById('nc-demo-policy');
    if (demoSelect) {
      demoSelect.addEventListener('change', () => {
        const val = demoSelect.value;
        if (val && DEMO_POLICIES[val]) {
          applyDemoPolicy(val, s, p);
        } else if (!val) {
          s.demoMode = '';
          s.isDemoMode = false;
          s.policyState = 'initial';
          s.policySearched = false;
          s.policyFound = false;
          s.searchQuery = '';
          TP.renderFnolModal(p);
        }
      });
    }

    // Policy search on Enter
    const searchInput = document.getElementById('nc-pol-search');
    if (searchInput) {
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          executeFnolPolicySearch();
        }
      });
    }

    // Accident date change & late intimation check
    const dateEl = document.getElementById('nc-date');
    if (dateEl) {
      dateEl.addEventListener('change', () => {
        const d = new Date(dateEl.value);
        const delayLimit = s.configuredDelayDays || (window.TP && window.TP.CONFIG && window.TP.CONFIG.intimationDelayDays) || 30;
        const diff = Number.isFinite(d.getTime()) ? Math.floor((Date.now() - d.getTime()) / 864e5) : 0;
        const alertEl = document.getElementById('nc-late-alert');
        const delayBox = document.getElementById('nc-delay-box');
        if (diff > delayLimit) {
          s.isDelay = true;
          s.delayDays = diff;
          if (alertEl) alertEl.innerHTML = `<span class="chip amber" style="--c:#f59e0b">${icon('clock', 12)} Late intimation (${diff} days)</span>`;
          if (delayBox) delayBox.style.display = 'block';
        } else {
          s.isDelay = false;
          s.delayDays = diff;
          if (alertEl) alertEl.innerHTML = '';
          if (delayBox) delayBox.style.display = 'none';
        }
        refreshFnolReviewAndFooter(s, p);
      });
    }

    // Summons toggle
    const sumSel = document.getElementById('nc-sum');
    if (sumSel) {
      sumSel.addEventListener('change', () => {
        const sumFields = document.getElementById('nc-sum-fields');
        if (sumFields) sumFields.style.display = sumSel.value === '1' ? 'grid' : 'none';
        s.summons = sumSel.value;
        refreshFnolReviewAndFooter(s, p);
      });
    }

    // Policy number not known, link later toggle
    const polUnknown = document.getElementById('nc-policy-unknown');
    if (polUnknown) {
      polUnknown.addEventListener('change', () => {
        syncFnolFromDOM();
        s.policyUnknownLinkLater = polUnknown.checked;
        s.policyState = polUnknown.checked ? 'link_later' : (s.policySearched && s.policyFound ? 'found_valid' : 'initial');
        TP.renderFnolModal(p);
      });
    }

    // Combination loss sub-selection checkboxes
    const combInj = document.getElementById('nc-comb-injury');
    if (combInj) {
      combInj.addEventListener('change', () => {
        s.combinationIncludesInjury = combInj.checked ? '1' : '0';
        syncFnolFromDOM();
        TP.renderFnolModal(p);
      });
    }
    const combDeath = document.getElementById('nc-comb-death');
    if (combDeath && combDeath.type === 'checkbox') {
      combDeath.addEventListener('change', () => {
        s.combinationIncludesDeath = combDeath.checked ? '1' : '0';
        syncFnolFromDOM();
        TP.renderFnolModal(p);
      });
    }
    const combTppd = document.getElementById('nc-comb-tppd');
    if (combTppd) {
      combTppd.addEventListener('change', () => {
        s.combinationIncludesTppd = combTppd.checked ? '1' : '0';
        syncFnolFromDOM();
        TP.renderFnolModal(p);
      });
    }

    // Serious injury toggle
    const seriousSel = document.getElementById('nc-serious');
    if (seriousSel) {
      seriousSel.addEventListener('change', () => {
        s.isSeriousInjury = seriousSel.value;
        refreshFnolReviewAndFooter(s, p);
      });
    }

    // Combination death toggle
    const combDeathSel = document.getElementById('nc-comb-death');
    if (combDeathSel) {
      combDeathSel.addEventListener('change', () => {
        s.combinationIncludesDeath = combDeathSel.value;
        refreshFnolReviewAndFooter(s, p);
      });
    }

    // Loss type change
    const lossSel = document.getElementById('nc-loss');
    if (lossSel) {
      lossSel.addEventListener('change', () => {
        s.loss = lossSel.value;
        syncFnolFromDOM();
        TP.renderFnolModal(p);
      });
    }

    // Live sync to Review section on any input/change
    let syncTimer = null;
    if (scrollContainer) {
      scrollContainer.addEventListener('input', (e) => {
        if (e.target && e.target.id === 'nc-delay-exp') {
          s.delayExplanation = e.target.value;
        }
        if (e.target && e.target.id === 'nc-note') {
          s.accNote = e.target.value;
        }
        clearTimeout(syncTimer);
        syncTimer = setTimeout(() => {
          refreshFnolReviewAndFooter(s, p);
        }, 200);
      });
      scrollContainer.addEventListener('change', () => {
        refreshFnolReviewAndFooter(s, p);
      });
    }

    // Voice-to-Text for Accident Statement (#nc-note)
    const voiceBtn = document.getElementById('fnol-voice-btn');
    const noteArea = document.getElementById('nc-note');

    if (voiceBtn && noteArea) {
      const btnIcon = voiceBtn.querySelector('.fnol-voice-btn-icon');

      const setVoiceState = (state) => {
        if (state === 'ready') {
          if (btnIcon) btnIcon.innerHTML = icon('mic', 14);
          voiceBtn.classList.remove('recording');
          voiceBtn.title = 'Click to speak accident statement';
        } else if (state === 'listening') {
          if (btnIcon) btnIcon.innerHTML = icon('square', 11);
          voiceBtn.classList.add('recording');
          voiceBtn.title = 'Listening... Click to stop recording';
        } else if (state === 'processing') {
          voiceBtn.title = 'Processing speech...';
        } else if (state === 'converted') {
          if (btnIcon) btnIcon.innerHTML = icon('mic', 14);
          voiceBtn.classList.remove('recording');
          voiceBtn.title = 'Speech converted. Click to speak again';
        }
      };

      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

      // Clean up previous active recognition if re-entering
      if (TP._fnolVoiceRecognition) {
        try { TP._fnolVoiceRecognition.abort(); } catch (e) { }
        TP._fnolVoiceRecognition = null;
      }

      let recognition = null;
      let isRecording = false;
      let baseText = '';
      let revertTimeout = null;

      const stopVoice = (isSuccess) => {
        if (!isRecording && !recognition) return;
        isRecording = false;
        if (recognition) {
          try { recognition.stop(); } catch (e) { }
          recognition = null;
          TP._fnolVoiceRecognition = null;
        }
        if (isSuccess) {
          setVoiceState('converted');
          clearTimeout(revertTimeout);
          revertTimeout = setTimeout(() => {
            setVoiceState('ready');
          }, 2500);
        } else {
          setVoiceState('ready');
        }
      };

      voiceBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();

        if (!SpeechRecognition) {
          TP.toast('Voice input is not supported in this browser. Please use Chrome or Edge.', 'alert');
          return;
        }

        if (isRecording) {
          setVoiceState('processing');
          stopVoice(true);
          return;
        }

        try {
          recognition = new SpeechRecognition();
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.lang = 'en-IN';

          baseText = noteArea.value ? noteArea.value.trim() : '';
          if (baseText.length > 0) baseText += ' ';

          recognition.onstart = () => {
            isRecording = true;
            TP._fnolVoiceRecognition = recognition;
            setVoiceState('listening');
          };

          recognition.onresult = (event) => {
            setVoiceState('listening');
            let interimTranscript = '';
            let finalTranscript = '';

            for (let i = 0; i < event.results.length; ++i) {
              if (event.results[i].isFinal) {
                finalTranscript += event.results[i][0].transcript;
              } else {
                interimTranscript += event.results[i][0].transcript;
              }
            }

            const currentSpoken = (finalTranscript + (interimTranscript ? ' ' + interimTranscript : '')).trim();
            const combinedText = (baseText + currentSpoken).trim();
            noteArea.value = combinedText;
            s.accNote = combinedText;
            refreshFnolReviewAndFooter(s, p);
          };

          recognition.onerror = (event) => {
            console.warn('SpeechRecognition error:', event.error);
            if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
              TP.toast('Microphone permission denied. Please allow microphone access in browser.', 'alert');
            } else if (event.error === 'no-speech') {
              return;
            } else if (event.error !== 'aborted') {
              TP.toast('Speech recognition: ' + event.error, 'alert');
            }
            stopVoice(false);
          };

          recognition.onend = () => {
            if (isRecording) {
              stopVoice(true);
            }
          };

          recognition.start();
        } catch (err) {
          console.error('Failed to start speech recognition:', err);
          TP.toast('Could not start microphone: ' + (err.message || 'unknown error'), 'alert');
          stopVoice(false);
        }
      });
    }
  };

  TP.renderFnolModal = (p) => {
    p = p || (TP.ctx && TP.ctx.persona) || {};
    const s = TP.fnolState;
    if (!s) return;

    const prevBody = document.getElementById('fnol-modal-body');
    const prevScroll = (prevBody && TP._fnolLastRenderedStep === s.step) ? prevBody.scrollTop : 0;
    const curStep = (s.step === 2 || s.step === 3) ? s.step : (s.step === 'ack' ? 'ack' : 1);
    if (curStep !== 'ack') s.step = curStep;
    TP._fnolLastRenderedStep = curStep;

    let modalHtml = '';

    if (s.step === 'ack') {
      modalHtml = `
        <div class="fnol-wizard" id="fnol-wizard">
          <div class="modal-h fnol-header">
            <div class="ico-tile" style="--c:#2563eb">
              ${icon('checkCircle', 18)}
            </div>
            <div style="flex:1">
              <h3 style="font-size:16px;font-weight:700;color:var(--text);margin:0">
                Claim Registration Acknowledgement
              </h3>
            </div>
            <button class="icon-btn" style="margin-left:auto" data-act="close" aria-label="Close">${icon('x', 20)}</button>
          </div>

          <div class="modal-b" id="fnol-modal-body" style="flex:1;overflow-y:auto;max-height:calc(92vh - 130px);padding:20px 24px">
            ${renderFnolAck(s, p)}
          </div>

          <div class="modal-f" id="fnol-modal-footer">
            ${renderFnolFooter('ack', s, p)}
          </div>
        </div>
      `;
    } else {
      modalHtml = `
        <div class="fnol-wizard" id="fnol-wizard">
          <div class="modal-b" id="fnol-modal-body" style="flex:1;overflow-y:auto;position:relative;padding:0;max-height:calc(92vh - 65px);scroll-behavior:smooth">
            <!-- Main Page Header (scrolls normally with vertical scroll) -->
            <div class="modal-h fnol-header" id="fnol-header">
              <div class="ico-tile" style="--c:#2563eb">
                ${icon('plus', 18)}
              </div>
              <div style="flex:1">
                <h3 style="font-size:16px;font-weight:700;color:var(--text);margin:0">
                  ${p.slug === 'claimant' ? 'Intimate a TP Claim' : 'New TP Claim – FNOL'}
                </h3>
                <p style="font-size:12px;color:var(--muted);margin:2px 0 0">
                  Motor Third Party First Notice of Loss registration & intimation
                </p>
              </div>
              <button class="icon-btn" style="margin-left:auto" data-act="close" aria-label="Close">${icon('x', 20)}</button>
            </div>

            <!-- Sticky Horizontal Step Navigation Bar -->
            <nav class="fnol-sticky-nav" id="fnol-sticky-nav" aria-label="FNOL section navigation">
              <div class="fnol-nav-tabs" role="tablist">
                <button type="button" class="fnol-nav-tab ${curStep === 1 ? 'on' : ''}" data-target="fnol-sec-policy" role="tab" aria-selected="${curStep === 1 ? 'true' : 'false'}">
                  <span class="tab-num">1</span>
                  <span>Policy Information</span>
                </button>
                <button type="button" class="fnol-nav-tab ${curStep === 2 ? 'on' : ''}" data-target="fnol-sec-accident" role="tab" aria-selected="${curStep === 2 ? 'true' : 'false'}">
                  <span class="tab-num">2</span>
                  <span>Accident & Injury</span>
                </button>
                <button type="button" class="fnol-nav-tab ${curStep === 3 ? 'on' : ''}" data-target="fnol-sec-review" role="tab" aria-selected="${curStep === 3 ? 'true' : 'false'}">
                  <span class="tab-num">3</span>
                  <span>Review & Submit</span>
                </button>
              </div>
            </nav>

            <!-- Conditional Step Content: Show ONLY the active step -->
            <div class="fnol-continuous-body" id="fnol-step-container">
              ${curStep === 1 ? `
                <!-- Section 1: Policy Information -->
                <section id="fnol-sec-policy" class="fnol-scroll-section" style="margin-bottom:24px">
                  <div class="fnol-section-title">
                    <h3>${icon('shield', 17)} Policy Information</h3>
                  </div>
                  ${renderFnolStep1(s)}
                </section>
              ` : curStep === 2 ? `
                <!-- Section 2: Accident & Injury -->
                <section id="fnol-sec-accident" class="fnol-scroll-section" style="margin-bottom:24px">
                  <div class="fnol-section-title">
                    <h3>${icon('pin', 17)} Accident & Injury</h3>
                  </div>
                  ${renderFnolStep2(s)}
                </section>
              ` : `
                <!-- Section 3: Review & Submit -->
                <section id="fnol-sec-review" class="fnol-scroll-section" style="margin-bottom:24px">
                  <div class="fnol-section-title">
                    <h3>${icon('shieldCheck', 17)} Review & Submit</h3>
                  </div>
                  <div id="fnol-sec-review-inner">
                    ${renderFnolStep3(s)}
                  </div>
                </section>
              `}
            </div>
          </div>

          <!-- Sticky Footer Buttons at bottom of modal -->
          <div class="modal-f" id="fnol-modal-footer">
            ${renderFnolFooter(curStep, s, p)}
          </div>
        </div>
      `;
    }

    TP.openModal(modalHtml);

    const m = document.getElementById('modal');
    if (m && m.classList) m.classList.add('fnol-modal');

    const newBody = document.getElementById('fnol-modal-body');
    if (newBody && prevScroll > 0) {
      newBody.scrollTop = prevScroll;
    }

    if (s.step === 'ack') return;

    // Attach Scroll-Spy and Navigation
    setupFnolScrollNavigation(newBody);

    // Dynamic bindings for all fields across continuous page
    setupFnolContinuousBindings(s, p, newBody);
  };

  const validateStep1 = (s) => {
    // Intimator details (replaces Customer details)
    if (!s.intimatorName || s.intimatorName.trim().length < 2) {
      TP.toast('Intimator Name must be at least 2 characters', 'alert');
      const el = document.getElementById('nc-intimator-name');
      if (el) el.focus();
      return false;
    }
    const cleanPhone = (s.intimatorPhone || '').replace(/\s+/g, '').replace(/^(\+91|91)/, '');
    if (!/^\d{10}$/.test(cleanPhone)) {
      TP.toast('Intimator Mobile must be a valid 10-digit number (optional +91)', 'alert');
      const el = document.getElementById('nc-intimator-phone');
      if (el) el.focus();
      return false;
    }
    // NBNR reason mandatory if ticked
    if (s.isNbnr && (!s.nbnrReason || !s.nbnrReason.trim())) {
      TP.toast('Please select an NBNR reason', 'alert');
      const el = document.getElementById('nc-nbnr-reason');
      if (el) el.focus();
      return false;
    }
    // Matching channel source validations
    if (s.channel === 'e-DAR') {
      if (!s.sourceEdarRef || !s.sourceEdarRef.trim()) {
        TP.toast('e-DAR / DAR reference is mandatory for e-DAR channel', 'alert');
        const el = document.getElementById('nc-src-edar');
        if (el) el.focus();
        return false;
      }
      if (!s.sourceFir || !s.sourceFir.trim()) {
        TP.toast('FIR number is mandatory for e-DAR channel', 'alert');
        const el = document.getElementById('nc-src-fir');
        if (el) el.focus();
        return false;
      }
      if (!s.sourcePs || !s.sourcePs.trim()) {
        TP.toast('Police station is mandatory for e-DAR channel', 'alert');
        const el = document.getElementById('nc-src-ps');
        if (el) el.focus();
        return false;
      }
    }
    if (s.channel === 'OD claim link') {
      if (!s.sourceOdClaim || !s.sourceOdClaim.trim()) {
        TP.toast('OD claim number is mandatory for OD claim link channel', 'alert');
        const el = document.getElementById('nc-src-od');
        if (el) el.focus();
        return false;
      }
    }
    return true;
  };

  const validateStep2 = (s) => {
    if (!s.accDate || !s.accDate.trim()) {
      TP.toast('Accident Date is mandatory', 'alert');
      const el = document.getElementById('nc-date');
      if (el) el.focus();
      return false;
    }
    if (!s.accTime || !s.accTime.trim()) {
      TP.toast('Accident Time is mandatory', 'alert');
      const el = document.getElementById('nc-time');
      if (el) el.focus();
      return false;
    }
    const hasLocation = (s.addrLine1 && s.addrLine1.trim()) ||
      (s.city && s.city.trim()) ||
      (s.place && s.place.trim());
    if (!hasLocation) {
      TP.toast('Accident Location (Address Line 1 / City) is mandatory', 'alert');
      const el = document.getElementById('nc-addr-1') || document.getElementById('nc-city') || document.getElementById('nc-place');
      if (el) el.focus();
      return false;
    }
    if ((s.channel === 'e-DAR' || s.channel === 'Police FAR') && (!(s.fir && s.fir.trim()) || !(s.ps && s.ps.trim()))) {
      TP.toast('FIR Number and Police Station are required for ' + s.channel, 'alert');
      const el = !(s.fir && s.fir.trim()) ? document.getElementById('nc-fir') : document.getElementById('nc-ps');
      if (el) el.focus();
      return false;
    }
    if (!s.victims || s.victims.length === 0) {
      s.victims = [{ name: '', age: '', contact: '' }];
    }
    const vcEl = document.getElementById('nc-vcount');
    if (vcEl) {
      const vc = parseInt(vcEl.value, 10);
      if (!(vc >= 1)) {
        TP.toast('Number of victims must be at least 1', 'alert');
        vcEl.focus();
        return false;
      }
      s.victimCount = vc;
    }
    if (s.isDelay) {
      if (!s.delayExplanation || !s.delayExplanation.trim()) {
        TP.toast('Delay explanation is mandatory for late intimation', 'alert');
        const el = document.getElementById('nc-delay-exp');
        if (el) el.focus();
        return false;
      }
    }
    if (s.isNbnr && (!s.nbnrReason || !s.nbnrReason.trim())) {
      s.nbnrReason = 'Policy not found';
    }
    return true;
  };

  TP.openFnolConfirmReview = (p) => {
    syncFnolFromDOM();
    const s = TP.fnolState;
    if (!s) return;

    const cleanup = () => {
      const lm = document.getElementById('loc-modal');
      if (lm && lm.classList) lm.classList.remove('fnol-confirm-modal');
    };

    TP.openSubModal(`
      <div class="modal-h">
        <div class="ico-tile" style="--c:#2563eb">${icon('checkCircle', 18)}</div>
        <h3>Accident &amp; Injury Details Completed</h3>
        <button type="button" class="icon-btn" style="margin-left:auto" data-act="close-loc-picker" aria-label="Close">${icon('x', 18)}</button>
      </div>
      <div class="modal-b" style="gap:12px">
        <p style="margin:0;font-size:13px;line-height:1.55;color:var(--text-2)">
          You have completed the Accident &amp; Injury information. Please ensure that all accident details, claimant information, FIR details and required supporting documents have been entered before proceeding to Review &amp; Submit.
        </p>
      </div>
      <div class="modal-f" style="display:flex;align-items:center;justify-content:flex-end;gap:8px">
        <button type="button" class="btn" id="fnol-confirm-back-btn">Go Back &amp; Edit</button>
        <button type="button" class="btn primary" id="fnol-confirm-proceed-btn">${icon('check', 14)} Continue to Review</button>
      </div>
    `, cleanup);

    const lm = document.getElementById('loc-modal');
    if (lm && lm.classList) lm.classList.add('fnol-confirm-modal');

    const backBtn = document.getElementById('fnol-confirm-back-btn');
    if (backBtn) {
      backBtn.onclick = () => {
        s.reviewConfirmed = false;
        s.step = 2;
        TP.closeSubModal();
      };
    }

    const proceedBtn = document.getElementById('fnol-confirm-proceed-btn');
    if (proceedBtn) {
      proceedBtn.onclick = () => {
        syncFnolFromDOM();
        if (!validateStep1(s)) {
          s.reviewConfirmed = false;
          s.step = 1;
          TP.closeSubModal();
          TP.renderFnolModal(p || (TP.ctx && TP.ctx.persona));
          validateStep1(s);
          return;
        }
        if (!validateStep2(s)) {
          s.reviewConfirmed = false;
          s.step = 2;
          TP.closeSubModal();
          if (document.getElementById('fnol-sec-accident') == null) {
            TP.renderFnolModal(p || (TP.ctx && TP.ctx.persona));
          }
          validateStep2(s);
          return;
        }
        s.reviewConfirmed = true;
        s.step = 3;
        TP.closeSubModal();
        TP.renderFnolModal(p || (TP.ctx && TP.ctx.persona));
      };
    }
  };

  const executeFnolPolicySearch = () => {
    syncFnolFromDOM();
    const s = TP.fnolState;
    if (!s) return;
    const q = (s.searchQuery || '').trim();
    if (!q) {
      TP.toast('Enter search details to search policy records', 'alert');
      const input = document.getElementById('nc-pol-search');
      if (input) input.focus();
      return;
    }

    const qUpper = q.toUpperCase();

    // Check for demo policy searches
    if (qUpper.includes('DEMO-2024-001') || qUpper === 'DEMO1') {
      applyDemoPolicy('demo1', s, TP.ctx.persona);
      return;
    }
    if (qUpper.includes('DEMO-2024-002') || qUpper === 'DEMO2') {
      applyDemoPolicy('demo2', s, TP.ctx.persona);
      return;
    }

    s.demoMode = '';
    s.isDemoMode = false;

    // Check for simulated validation failure scenarios
    if (qUpper.includes('EXPIRE') || qUpper.includes('LAPSE')) {
      s.policySearched = true;
      s.policyFound = true;
      s.policyState = 'found_failed';
      s.policyValidationStatus = 'failed';
      s.policy = qUpper.startsWith('POL') ? qUpper : 'POL/MTR/2023/001928';
      s.insured = 'M. K. Swaminathan';
      s.period = '10-Jan-2023 to 09-Jan-2024 (Expired)';
      s.coverType = 'Comprehensive Motor Package';
      s.policyValidationFailureReason = 'Policy Not in Force on Accident Date';
      s.policyValidationEvidence = `Policy expired on 09-Jan-2024. Accident date (${fmtDMY(s.accDate)}) falls after policy expiration with no renewal endorsement recorded.`;
      TP.renderFnolModal(TP.ctx.persona);
      TP.toast('Policy validation failed: Policy expired on date of accident', 'alert');
      return;
    }

    if (qUpper.includes('OD_ONLY') || qUpper.includes('STANDALONE')) {
      s.policySearched = true;
      s.policyFound = true;
      s.policyState = 'found_failed';
      s.policyValidationStatus = 'failed';
      s.policy = qUpper.startsWith('POL') ? qUpper : 'POL/OD/2024/099182';
      s.insured = 'K. Ramesh';
      s.period = '15-Mar-2024 to 14-Mar-2025';
      s.coverType = 'Standalone Own Damage (OD Only)';
      s.policyValidationFailureReason = 'Standalone OD Policy Without TP Cover';
      s.policyValidationEvidence = 'Policy is registered as Standalone Own Damage under IRDAI guidelines without third-party liability section. Section II (TP Liability) is not covered.';
      TP.renderFnolModal(TP.ctx.persona);
      TP.toast('Policy validation failed: Standalone OD policy without TP cover', 'alert');
      return;
    }

    if (qUpper.includes('NOT_FOUND') || qUpper.includes('UNKNOWN') || qUpper.includes('MISMATCH')) {
      s.policySearched = true;
      s.policyFound = false;
      s.policyState = 'nbnr';
      s.isNbnr = true;
      s.nbnrReason = qUpper.includes('MISMATCH') ? 'Vehicle Not Insured with Company' : 'Policy Not Found';
      s.policyValidationFailureReason = s.nbnrReason;
      s.policyValidationEvidence = `No matching policy or vehicle registration found in core PAS or VAHAN national registry for query "${q}".`;
      TP.renderFnolModal(TP.ctx.persona);
      TP.toast(`Search failed: ${s.nbnrReason} – Parked as NBNR`, 'alert');
      return;
    }

    // Successful policy fetch (State 1)
    const matchingClaims = TP.claims.filter(c =>
      (c.vehicle && c.vehicle.toLowerCase().includes(q.toLowerCase())) ||
      (c.policy && c.policy.toLowerCase().includes(q.toLowerCase())) ||
      (c.insured && c.insured.toLowerCase().includes(q.toLowerCase()))
    );

    s.duplicateClaims = matchingClaims;
    s.duplicateFound = matchingClaims.length > 0;

    const match = matchingClaims[0] || (TP.claims && TP.claims.length ? TP.claims[TP.hash(q) % TP.claims.length] : {});
    s.policySearched = true;
    s.policyFound = true;
    s.policyState = 'found_valid';
    s.policyValidationStatus = 'valid';
    s.policyUnknownLinkLater = false;
    s.isNbnr = false;
    s.tpCoverValid = true;

    // Policy Card (View only - Motor Third Party)
    s.policy = s.searchType === 'pol' ? q.toUpperCase() : (match.policy || ('POL/MTR/2024/' + Math.floor(100000 + Math.random() * 900000)));
    s.insured = match.insured || 'R. Balasubramanian';
    const covers = ['Comprehensive Motor Package Policy', 'Liability-only Policy (TP Only)', 'Long-term Bundled TP Policy'];
    s.coverType = covers[TP.hash(q) % covers.length];
    s.startDate = '15 Jan 2024';
    s.endDate = '14 Jan 2025';
    s.period = '15 Jan 2024 to 14 Jan 2025';
    s.premiumStatus = 'Realised & Active · 64VB Confirmed';
    s.endorsements = 'IMT-28 (Legal liability to paid driver), IMT-29 (Non-fare paying passengers)';
    s.tppdLimit = '₹ 7.50 Lakhs (Statutory unlimited for bodily injury/death)';
    s.tpCoverage = 'Statutory Unlimited Bodily Injury & Death · ₹7.50L TPPD Limit (Active)';
    s.legalLiability = 'Paid Driver (IMT-28), Cleaner / Conductor';
    s.paCovers = 'Owner-Driver ₹ 15 Lakhs · Unnamed Passengers ₹ 2 Lakhs/seat';
    s.insuredContact = '+91 98401 ' + Math.floor(10000 + Math.random() * 90000) + ' · balasubramanian.r@example.com';

    // Vehicle Card (View only)
    s.vehicle = s.searchType === 'veh' ? q.toUpperCase() : (match.vehicle || 'TN 09 AB 1234');
    s.makeModel = (s.vehicle && s.vehicle.includes('TN 09') ? 'Hyundai Creta 1.5 SX' : 'Maruti Suzuki Swift VXi');
    const chass = 'ME4JF51' + Math.floor(100000 + Math.random() * 900000);
    const eng = 'G4LA' + Math.floor(100000 + Math.random() * 900000);
    s.chassisNumber = chass;
    s.engineNumber = eng;
    s.chassisEngine = s.searchType === 'chass_eng' ? q.toUpperCase() : (chass + ' / ' + eng);
    s.vehicleClass = 'Private Car (4 Wheeler)';
    s.owner = s.insured;
    s.vehicleOwner = s.insured;

    if (!s.intimatorName) s.intimatorName = s.insured;
    if (!s.intimatorPhone) s.intimatorPhone = '+91 98401 ' + Math.floor(10000 + Math.random() * 90000);

    TP.renderFnolModal(TP.ctx.persona);
    const searchLabels = { pol: 'Policy no.', veh: 'Vehicle reg.', chass_eng: 'Chassis/engine', mob: 'Insured mobile' };
    TP.toast(`Search by ${searchLabels[s.searchType] || 'Policy'}: Record retrieved · In force · TP cover confirmed`, 'shieldCheck');
  };

  TP.newClaimModal = (p) => {
    TP.fnolState = TP.initFnolState();
    TP.renderFnolModal(p);
  };

  const v = (id) => (document.getElementById(id) || {}).value || '';

  /* ---------- Accident Location Picker with Address Components (#10, #244) ---------- */
  TP.locationPickerModal = () => {
    if (!window.L) {
      TP.toast('Map library failed to load. Check network connection.', 'alert');
      return;
    }
    const existingPlace = v('nc-place').trim();
    const existingLat = parseFloat(v('nc-lat'));
    const existingLng = parseFloat(v('nc-lng'));
    const hasCoords = Number.isFinite(existingLat) && Number.isFinite(existingLng);
    const initLat = hasCoords ? existingLat : 13.0604;
    const initLng = hasCoords ? existingLng : 80.2496;
    const initZoom = hasCoords ? 15 : 13;

    let map = null, marker = null, ctrl = null;
    const state = {
      lat: initLat,
      lng: initLng,
      addrLine1: v('nc-addr-1').trim() || (hasCoords && existingPlace ? existingPlace.split(',')[0].trim() : 'Anna Salai'),
      addrLine2: v('nc-addr-2').trim() || (hasCoords && existingPlace ? (existingPlace.split(',')[1] || '').trim() : 'Guindy Industrial Estate'),
      landmark: v('nc-landmark').trim() || 'Near Guindy Junction Traffic Signal',
      area: v('nc-area').trim() || 'Guindy',
      city: v('nc-city').trim() || 'Chennai',
      district: v('nc-district').trim() || 'Chennai',
      state: v('nc-state').trim() || 'Tamil Nadu',
      pincode: v('nc-pincode').trim() || '600032',
      country: v('nc-country').trim() || 'India',
      fullAddress: existingPlace || 'Anna Salai, Guindy Industrial Estate, Guindy, Chennai, Tamil Nadu - 600032'
    };

    const cleanup = () => {
      if (ctrl) { ctrl.abort(); ctrl = null; }
      document.removeEventListener('click', onDocClick);
      if (map) { map.remove(); map = null; marker = null; }
    };

    TP.openSubModal(`
      <div class="modal-h">
        <div class="ico-tile" style="--c:#2563eb">${icon('pin', 18)}</div>
        <h3>Select Accident Location</h3>
        <button type="button" class="icon-btn" style="margin-left:auto" data-act="close-loc-picker" aria-label="Close">${icon('x', 18)}</button>
      </div>
      <div class="modal-b">
        <div class="loc-controls">
          <div class="loc-search-wrap">
            ${icon('search', 15)}
            <input id="loc-q" placeholder="Search landmark, street, area or PIN code" autocomplete="off">
          </div>
          <button type="button" class="btn primary sm" id="loc-find-btn">Search</button>
          <span class="loc-divider"></span>
          <button type="button" class="btn sm" id="loc-gps-btn">${icon('crosshair', 14)} My Location</button>
          <div class="loc-results" id="loc-results"></div>
        </div>
        <div class="loc-map" id="loc-map"></div>
        
        <div class="loc-summary-card">
          <div class="loc-full-banner">
            <span class="loc-pin-ico">${icon('pin', 16)}</span>
            <div class="loc-full-content">
              <div class="loc-full-label">Accident Location & Formatted Address</div>
              <div class="loc-full-text" id="loc-full-text">${esc(state.fullAddress)}</div>
            </div>
          </div>
          <div class="loc-breakdown-table">
            <div class="loc-bd-item">
              <span class="loc-bd-lbl">Address / Street</span>
              <span class="loc-bd-val" id="loc-bd-street">${esc(state.addrLine1 || '—')}</span>
            </div>
            <div class="loc-bd-item">
              <span class="loc-bd-lbl">Area</span>
              <span class="loc-bd-val" id="loc-bd-area">${esc(state.area || '—')}</span>
            </div>
            <div class="loc-bd-item">
              <span class="loc-bd-lbl">City</span>
              <span class="loc-bd-val" id="loc-bd-city">${esc(state.city || '—')}</span>
            </div>
            <div class="loc-bd-item">
              <span class="loc-bd-lbl">District</span>
              <span class="loc-bd-val" id="loc-bd-district">${esc(state.district || '—')}</span>
            </div>
            <div class="loc-bd-item">
              <span class="loc-bd-lbl">State</span>
              <span class="loc-bd-val" id="loc-bd-state">${esc(state.state || '—')}</span>
            </div>
            <div class="loc-bd-item">
              <span class="loc-bd-lbl">PIN Code</span>
              <span class="loc-bd-val" id="loc-bd-pincode">${esc(state.pincode || '—')}</span>
            </div>
            <div class="loc-bd-item">
              <span class="loc-bd-lbl">Country</span>
              <span class="loc-bd-val" id="loc-bd-country">${esc(state.country || 'India')}</span>
            </div>
            <div class="loc-bd-item">
              <span class="loc-bd-lbl">Coordinates</span>
              <span class="loc-bd-val mono" id="loc-bd-coords">${state.lat.toFixed(6)}, ${state.lng.toFixed(6)}</span>
            </div>
          </div>
        </div>
      </div>
      <div class="modal-f">
        <button type="button" class="btn" data-act="close-loc-picker">Cancel</button>
        <button type="button" class="btn primary" id="loc-confirm-btn">${icon('check', 16)} Use This Location</button>
      </div>`, cleanup);

    const qEl = document.getElementById('loc-q');
    const resEl = document.getElementById('loc-results');
    const findBtn = document.getElementById('loc-find-btn');
    const gpsBtn = document.getElementById('loc-gps-btn');
    const confirmBtn = document.getElementById('loc-confirm-btn');

    const renderSummary = () => {
      const fullEl = document.getElementById('loc-full-text');
      if (fullEl) fullEl.textContent = state.fullAddress || 'Selected location';
      const setVal = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val || '—';
      };
      setVal('loc-bd-street', state.addrLine1);
      setVal('loc-bd-area', state.area);
      setVal('loc-bd-city', state.city);
      setVal('loc-bd-district', state.district);
      setVal('loc-bd-state', state.state);
      setVal('loc-bd-pincode', state.pincode);
      setVal('loc-bd-country', state.country);
      setVal('loc-bd-coords', `${state.lat.toFixed(6)}, ${state.lng.toFixed(6)}`);
    };

    const extractAddressComponents = (data, lat, lng) => {
      const addr = (data && data.address) || {};

      // 1. Street / Road / Address Line 1
      const road = addr.road || addr.street || addr.pedestrian || addr.footway || addr.path || addr.highway || '';
      const houseNo = addr.house_number || addr.building || '';
      const addrLine1 = [houseNo, road].filter(Boolean).join(' ') || addr.neighbourhood || (data && data.name) || '';

      // 2. Address Line 2
      const addrLine2 = addr.suburb || addr.neighbourhood || addr.residential || addr.commercial || addr.industrial || '';

      // 3. Landmark
      const landmark = addr.amenity || addr.shop || addr.tourism || addr.office || addr.leisure || '';

      // 4. Area / Locality
      const area = addr.suburb || addr.neighbourhood || addr.subdistrict || addr.quarter || addr.city_district || '';

      // 5. City / Town
      const city = addr.city || addr.town || addr.village || addr.municipality || addr.hamlet || '';

      // 6. District
      const district = addr.state_district || addr.district || addr.county || '';

      // 7. State
      const st = addr.state || addr.province || '';

      // 8. PIN Code
      const pincode = addr.postcode || '';

      // 9. Country
      const country = addr.country || 'India';

      // Full address
      const fullAddr = data.display_name || [addrLine1, area, city, st, pincode, country].filter(Boolean).join(', ') || `${Number(lat).toFixed(6)}, ${Number(lng).toFixed(6)}`;

      return {
        addrLine1,
        addrLine2: addrLine2 !== addrLine1 ? addrLine2 : '',
        landmark,
        area,
        city,
        district,
        state: st,
        pincode,
        country,
        lat: Number(lat),
        lng: Number(lng),
        fullAddress: fullAddr
      };
    };

    const reverseGeocode = async (lat, lng) => {
      if (ctrl) ctrl.abort();
      ctrl = new AbortController();
      const fullEl = document.getElementById('loc-full-text');
      if (fullEl) fullEl.textContent = 'Resolving address from coordinates…';
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`, {
          signal: ctrl.signal,
          headers: { 'Accept': 'application/json' }
        });
        if (!res.ok) throw new Error('Geocoding failed');
        const data = await res.json();
        const comps = extractAddressComponents(data, lat, lng);
        Object.assign(state, comps);
        renderSummary();
      } catch (err) {
        if (err.name === 'AbortError') return;
        state.lat = Number(lat);
        state.lng = Number(lng);
        state.fullAddress = `Accident Location (${Number(lat).toFixed(6)}, ${Number(lng).toFixed(6)})`;
        renderSummary();
      }
    };

    const setPoint = (lat, lng, shouldReverse, zoom) => {
      state.lat = lat;
      state.lng = lng;
      if (marker) marker.setLatLng([lat, lng]);
      if (map) map.setView([lat, lng], zoom || map.getZoom(), { animate: true });
      renderSummary();
      if (shouldReverse) reverseGeocode(lat, lng);
    };

    map = L.map('loc-map', { zoomControl: true }).setView([initLat, initLng], initZoom);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(map);
    marker = L.marker([initLat, initLng], { draggable: true }).addTo(map);

    map.on('click', (e) => setPoint(e.latlng.lat, e.latlng.lng, true));
    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      setPoint(pos.lat, pos.lng, true);
    });

    setTimeout(() => { if (map) map.invalidateSize(); }, 100);
    if (!hasCoords) reverseGeocode(initLat, initLng);

    const onDocClick = (e) => {
      if (!resEl) return;
      if (!e.target.closest('.loc-controls')) resEl.classList.remove('open');
    };
    document.addEventListener('click', onDocClick);

    const doSearch = async () => {
      const q = (qEl.value || '').trim();
      if (!q) { TP.toast('Enter a landmark, street, area or PIN code', 'alert'); qEl.focus(); return; }
      if (ctrl) ctrl.abort();
      ctrl = new AbortController();
      const origTxt = findBtn.textContent;
      findBtn.disabled = true;
      findBtn.textContent = 'Searching…';
      resEl.classList.remove('open');
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&q=${encodeURIComponent(q)}`, {
          signal: ctrl.signal,
          headers: { 'Accept': 'application/json' }
        });
        if (!res.ok) throw new Error('Search request failed');
        const items = await res.json();
        if (!items || !items.length) {
          TP.toast('No matching location found', 'alert');
          return;
        }
        const applyItem = (it) => {
          const lat = parseFloat(it.lat), lng = parseFloat(it.lon);
          const comps = extractAddressComponents(it, lat, lng);
          Object.assign(state, comps);
          setPoint(lat, lng, false, 16);
          resEl.classList.remove('open');
        };
        applyItem(items[0]);
        if (items.length > 1) {
          resEl.innerHTML = items.map((it, idx) => {
            const parts = (it.display_name || '').split(',');
            return `<button type="button" class="loc-res-item" data-idx="${idx}">${icon('pin', 14)}<div><b>${esc(parts[0] || it.display_name)}</b><small>${esc(parts.slice(1).join(',').trim())}</small></div></button>`;
          }).join('');
          resEl.querySelectorAll('.loc-res-item').forEach(btn => {
            btn.addEventListener('click', () => applyItem(items[+btn.dataset.idx]));
          });
          resEl.classList.add('open');
        }
      } catch (err) {
        if (err.name !== 'AbortError') TP.toast('Location search failed. Please check your connection.', 'alert');
      } finally {
        findBtn.disabled = false;
        findBtn.textContent = origTxt;
      }
    };

    findBtn.addEventListener('click', doSearch);
    qEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doSearch(); } });

    gpsBtn.addEventListener('click', () => {
      if (!navigator.geolocation) {
        TP.toast('Geolocation is not supported by your browser', 'alert');
        return;
      }
      const origHtml = gpsBtn.innerHTML;
      gpsBtn.disabled = true;
      gpsBtn.innerHTML = `${icon('crosshair', 14)} Locating…`;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          gpsBtn.disabled = false;
          gpsBtn.innerHTML = origHtml;
          setPoint(pos.coords.latitude, pos.coords.longitude, true, 16);
        },
        (err) => {
          gpsBtn.disabled = false;
          gpsBtn.innerHTML = origHtml;
          const msgs = {
            1: 'Location permission denied. Please allow location access.',
            2: 'Current location is unavailable.',
            3: 'Location request timed out. Please try again.'
          };
          TP.toast(msgs[err.code] || 'Unable to fetch current location', 'alert');
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });

    confirmBtn.addEventListener('click', () => {
      const setVal = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.value = val !== undefined && val !== null ? val : '';
      };
      setVal('nc-addr-1', state.addrLine1);
      setVal('nc-addr-2', state.addrLine2);
      setVal('nc-landmark', state.landmark);
      setVal('nc-area', state.area);
      setVal('nc-city', state.city);
      setVal('nc-district', state.district);
      setVal('nc-state', state.state);
      setVal('nc-pincode', state.pincode);
      setVal('nc-country', state.country || 'India');
      setVal('nc-lat', state.lat.toFixed(6));
      setVal('nc-lng', state.lng.toFixed(6));
      setVal('nc-place', state.fullAddress);

      if (TP.fnolState) {
        TP.fnolState.addrLine1 = state.addrLine1;
        TP.fnolState.addrLine2 = state.addrLine2;
        TP.fnolState.landmark = state.landmark;
        TP.fnolState.area = state.area;
        TP.fnolState.city = state.city;
        TP.fnolState.district = state.district;
        TP.fnolState.state = state.state;
        TP.fnolState.pincode = state.pincode;
        TP.fnolState.country = state.country || 'India';
        TP.fnolState.lat = state.lat.toFixed(6);
        TP.fnolState.lng = state.lng.toFixed(6);
        TP.fnolState.place = state.fullAddress;
        refreshFnolReviewAndFooter(TP.fnolState, TP.ctx && TP.ctx.persona);
      }
      TP.toast('Accident location & address details populated from map', 'checkCircle');
      TP.closeSubModal();
    });
  };

  /* ---------- Universal Search (#10, #244) ---------- */
  const UNIVERSAL_SEARCH_TYPES = [
    { id: 'claim_no', label: 'Claim Number', placeholder: 'Enter claim number', icon: 'clipboard' },
    { id: 'policy_no', label: 'Policy Number', placeholder: 'Enter policy number', icon: 'shield' },
    { id: 'vehicle_reg', label: 'Vehicle Registration Number', placeholder: 'Enter vehicle registration', icon: 'car' },
    { id: 'chassis_no', label: 'Chassis Number', placeholder: 'Enter chassis number', icon: 'hash' },
    { id: 'engine_no', label: 'Engine Number', placeholder: 'Enter engine number', icon: 'wrench' },
    { id: 'mobile_no', label: 'Insured Mobile Number', placeholder: 'Enter mobile number', icon: 'phone' },
    { id: 'fir_no', label: 'FIR Number', placeholder: 'Enter FIR number', icon: 'file' },
    { id: 'mact_case_no', label: 'MACT Case Number', placeholder: 'Enter MACT case number', icon: 'scale' },
    { id: 'claimant_name', label: 'Claimant Name', placeholder: 'Enter claimant name', icon: 'user' },
    { id: 'advocate_name', label: 'Advocate Name', placeholder: 'Enter advocate name', icon: 'users' },
    { id: 'court_name', label: 'Court Name', placeholder: 'Enter court name', icon: 'building' }
  ];

  TP.searchOverlay = (p) => {
    p = p || (TP.ctx && TP.ctx.persona) || { slug: 'claims_handler' };
    const cmd = document.getElementById('cmd');
    if (cmd) cmd.classList.add('usearch-palette');

    TP.openCmd(`
      <div class="usearch-dialog">
        <div class="usearch-header">
          <div class="usearch-header-title">
            <div class="usearch-header-icon">${icon('search', 18)}</div>
            <div class="usearch-header-text">
              <h3>Universal Search <span class="chip blue" style="font-size:10.5px">Motor Third Party</span></h3>
              <p>Search across all claims by identifier, vehicle, policy, or legal proceedings</p>
            </div>
          </div>
          <div class="usearch-close-wrap">
            <button type="button" class="icon-btn" data-act="close" title="Close search" aria-label="Close search">${icon('x', 18)}</button>
          </div>
        </div>

        <div class="usearch-control-card">
          <div class="usearch-bar">
            <div class="usearch-type-container">
              <span class="usearch-type-icon" id="usearch-type-icon">${icon('clipboard', 16)}</span>
              <select id="usearch-type" class="usearch-type-select" aria-label="Select search type">
                ${UNIVERSAL_SEARCH_TYPES.map(t => `<option value="${t.id}" ${t.id === 'claim_no' ? 'selected' : ''}>${t.label}</option>`).join('')}
              </select>
              <span class="usearch-type-arrow">${icon('chevronDown', 13)}</span>
            </div>

            <div class="usearch-input-container">
              <input type="text" id="usearch-input" class="usearch-input" placeholder="Enter claim number" autocomplete="off" spellcheck="false" aria-label="Search term">
              <button type="button" id="usearch-clear-btn" class="usearch-clear-btn" style="display:none" title="Clear search">${icon('x', 14)}</button>
            </div>

            <button type="button" id="usearch-submit-btn" class="btn primary usearch-submit-btn">
              ${icon('search', 15)} <span>Search</span>
            </button>
          </div>

          <div id="usearch-validation" class="usearch-validation-msg" style="display:none"></div>

          <div class="usearch-quick-chips">
            <span style="font-weight:600">Quick suggestions:</span>
            <span class="usearch-chip-tag" data-type="claim_no" data-val="IN2025/00965">Claim: IN2025/00965</span>
            <span class="usearch-chip-tag" data-type="policy_no" data-val="POL/MTR/2024">Policy: POL/MTR/2024</span>
            <span class="usearch-chip-tag" data-type="vehicle_reg" data-val="TN 09">Vehicle: TN 09</span>
            <span class="usearch-chip-tag" data-type="mact_case_no" data-val="MCOP 412/2025">Case: MCOP 412/2025</span>
            <span class="usearch-chip-tag" data-type="advocate_name" data-val="Sankaranarayanan">Adv: Sankaranarayanan</span>
          </div>
        </div>

        <div class="usearch-results-wrap" id="usearch-results">
          <div class="usearch-empty-box">
            <div class="usearch-empty-icon">${icon('search', 24)}</div>
            <div class="usearch-empty-title">Universal Claims Search</div>
            <div class="usearch-empty-desc">
              Select a search criteria, enter an identifier, and click <b>Search</b> to look up records across ${TP.num(TP.claims.length)} Motor Third Party claims.
            </div>
            <div class="usearch-categories-grid">
              ${UNIVERSAL_SEARCH_TYPES.map(t => `
                <div class="usearch-cat-pill" data-type="${t.id}">
                  <span style="color:var(--primary);display:flex">${icon(t.icon, 13)}</span>
                  <span>${t.label}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `);

    const typeSel = document.getElementById('usearch-type');
    const typeIco = document.getElementById('usearch-type-icon');
    const inputEl = document.getElementById('usearch-input');
    const clearBtn = document.getElementById('usearch-clear-btn');
    const submitBtn = document.getElementById('usearch-submit-btn');
    const valBox = document.getElementById('usearch-validation');
    const resWrap = document.getElementById('usearch-results');

    if (!typeSel || !inputEl || !resWrap) return;
    inputEl.focus();

    const getCurrentType = () => {
      const tid = typeSel.value;
      return UNIVERSAL_SEARCH_TYPES.find(t => t.id === tid) || UNIVERSAL_SEARCH_TYPES[0];
    };

    const updateTypeUI = () => {
      const t = getCurrentType();
      if (typeIco) typeIco.innerHTML = icon(t.icon, 16);
      if (inputEl) inputEl.placeholder = t.placeholder;
      if (valBox) valBox.style.display = 'none';
    };

    const hideValidation = () => {
      if (valBox) {
        valBox.style.display = 'none';
        valBox.innerHTML = '';
      }
    };

    const showValidation = (msg) => {
      if (valBox) {
        valBox.style.display = 'flex';
        valBox.innerHTML = `${icon('alert', 14)} <span>${esc(msg)}</span>`;
      }
    };

    const performSearch = () => {
      hideValidation();
      const rawVal = (inputEl.value || '').trim();
      const currType = getCurrentType();

      if (!rawVal) {
        showValidation(`Please enter a search term for ${currType.label}.`);
        inputEl.focus();
        return;
      }

      const term = rawVal.toLowerCase();
      const matches = TP.claims.filter(c => {
        switch (currType.id) {
          case 'claim_no':
            return (c.id || '').toLowerCase().includes(term) ||
              (c.slug || '').toLowerCase().includes(term) ||
              String(c.n) === term;
          case 'policy_no':
            return (c.policy || '').toLowerCase().includes(term);
          case 'vehicle_reg': {
            const cleanV = (c.vehicle || '').toLowerCase().replace(/\s+/g, '');
            const cleanT = term.replace(/\s+/g, '');
            return cleanV.includes(cleanT) || (c.vehicle || '').toLowerCase().includes(term);
          }
          case 'chassis_no':
            return ((c.chassisNo || c.chassis || '')).toLowerCase().includes(term);
          case 'engine_no':
            return ((c.engineNo || c.engine || '')).toLowerCase().includes(term);
          case 'mobile_no': {
            const cleanM = (c.mobileNo || (c.intimator && c.intimator.phone) || '').replace(/\D/g, '');
            const cleanT = term.replace(/\D/g, '');
            return cleanM.includes(cleanT);
          }
          case 'fir_no':
            return ((c.firNo || '') + ' ' + (c.fir || '')).toLowerCase().includes(term);
          case 'mact_case_no':
            return ((c.caseNo || '') + ' ' + (c.mactCase || '')).toLowerCase().includes(term);
          case 'claimant_name':
            return (c.claimant || '').toLowerCase().includes(term) ||
              (c.insured || '').toLowerCase().includes(term);
          case 'advocate_name':
            return (c.advocate || '').toLowerCase().includes(term);
          case 'court_name':
            return (c.court || '').toLowerCase().includes(term) ||
              (c.city || '').toLowerCase().includes(term);
          default:
            return false;
        }
      });

      if (matches.length === 0) {
        resWrap.innerHTML = `
          <div class="usearch-empty-box">
            <div class="usearch-empty-icon" style="background:rgba(239, 68, 68, 0.08);color:#ef4444">
              ${icon('search', 24)}
            </div>
            <div class="usearch-empty-title">No Matching Records Found</div>
            <div class="usearch-empty-desc">
              No claims match <b>${esc(currType.label)}</b> containing "<b>${esc(rawVal)}</b>".<br>
              Please verify the identifier format or try searching with different criteria.
            </div>
          </div>
        `;
        return;
      }

      resWrap.innerHTML = `
        <div class="usearch-summary-bar">
          <div class="usearch-summary-count">
            Found <b>${matches.length}</b> matching record${matches.length > 1 ? 's' : ''} for <span>${esc(currType.label)}</span> "<b>${esc(rawVal)}</b>"
          </div>
          <div style="font-size:11.5px;color:var(--muted)">Showing ${Math.min(matches.length, 50)} of ${matches.length} results</div>
        </div>
        <div class="usearch-table-wrap">
          <table class="usearch-table">
            <thead>
              <tr>
                <th>Claim Number</th>
                <th>Claimant Name</th>
                <th>Policy Number</th>
                <th>Vehicle Reg</th>
                <th>Accident Date</th>
                <th>MACT Case No</th>
                <th>Stage</th>
                <th>Status</th>
                <th style="text-align:right">Action</th>
              </tr>
            </thead>
            <tbody>
              ${matches.slice(0, 50).map(c => `
                <tr>
                  <td>
                    <a href="#/p/${p.slug}/claim/${c.slug}" class="usearch-claim-link" data-act="open-claim" data-slug="${c.slug}">
                      <b class="mono" style="color:var(--primary);font-size:12.5px">${esc(c.id)}</b>
                    </a>
                  </td>
                  <td>
                    <div style="font-weight:600;color:var(--text)">${esc(c.claimant)}</div>
                    <small style="color:var(--muted);font-size:10.5px">${esc(c.loss || c.type)}</small>
                  </td>
                  <td>
                    <span class="mono" style="font-size:12px;color:var(--text-2)">${esc(c.policy)}</span>
                  </td>
                  <td>
                    <span class="mono" style="font-weight:600;font-size:12px">${esc(c.vehicle)}</span>
                  </td>
                  <td>
                    <span style="font-size:12px;color:var(--text-2);white-space:nowrap">${TP.fmtDate(c.accDate)}</span>
                  </td>
                  <td>
                    ${c.caseNo ? `<span class="mono" style="font-size:11.5px;font-weight:600">${esc(c.caseNo)}</span>` : '<span style="color:var(--muted)">—</span>'}
                  </td>
                  <td>
                    <span class="chip" style="font-size:10.5px;--c:${TP.STAGES.find(s => s.key === c.stage)?.color || '#2563eb'}">${esc(c.stage)}</span>
                  </td>
                  <td>
                    ${TP.statusChip(c.status)}
                  </td>
                  <td style="text-align:right">
                    <a href="#/p/${p.slug}/claim/${c.slug}" class="btn sm primary" data-act="open-claim" data-slug="${c.slug}" style="display:inline-flex;align-items:center;gap:4px;font-size:11.5px;padding:3px 10px;text-decoration:none">
                      ${icon('eye', 13)} <span>View Claim</span>
                    </a>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    };

    // Event listeners
    typeSel.addEventListener('change', () => {
      updateTypeUI();
      inputEl.focus();
    });

    inputEl.addEventListener('input', () => {
      hideValidation();
      if (clearBtn) {
        clearBtn.style.display = inputEl.value ? 'flex' : 'none';
      }
    });

    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        performSearch();
      }
    });

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        inputEl.value = '';
        clearBtn.style.display = 'none';
        hideValidation();
        inputEl.focus();
      });
    }

    if (submitBtn) {
      submitBtn.addEventListener('click', performSearch);
    }

    // Quick suggestion chips
    const cardEl = document.querySelector('.usearch-control-card');
    if (cardEl) {
      cardEl.addEventListener('click', (e) => {
        const chip = e.target.closest('.usearch-chip-tag');
        if (!chip) return;
        const targetType = chip.dataset.type;
        const targetVal = chip.dataset.val;
        if (targetType) {
          typeSel.value = targetType;
          updateTypeUI();
        }
        if (targetVal) {
          inputEl.value = targetVal;
          if (clearBtn) clearBtn.style.display = 'flex';
          performSearch();
        }
      });
    }

    // Category pills in empty state & Claim link clicks
    resWrap.addEventListener('click', (e) => {
      const cat = e.target.closest('.usearch-cat-pill');
      if (cat && cat.dataset.type) {
        typeSel.value = cat.dataset.type;
        updateTypeUI();
        inputEl.focus();
        return;
      }
      const openBtn = e.target.closest('[data-act="open-claim"]');
      if (openBtn) {
        if (cmd) cmd.classList.remove('usearch-palette');
        TP.closeAll();
      }
    });
  };

  /* ---------- global click handling ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-act]');
    const target = t && t.dataset.act === 'menu' && !e.target.closest('.menu') ? document.getElementById('m-' + t.dataset.menu) : null;
    document.querySelectorAll('.menu.open').forEach(m => { if (m !== target && !m.contains(e.target)) m.classList.remove('open'); });
    if (!t) return;
    const p = TP.ctx.persona; const act = t.dataset.act;
    if (act === 'menu') { if (target) target.classList.toggle('open'); }
    else if (act === 'toggle-sidebar') { const a = document.getElementById('app'); a.classList.toggle('sidebar-collapsed'); try { localStorage.setItem('tp-sidebar-collapsed', a.classList.contains('sidebar-collapsed') ? '1' : '0'); } catch (er) { } }
    else if (act === 'theme') { TP.setTheme(TP.theme() === 'dark' ? 'light' : 'dark'); TP.route(); }
    else if (act === 'density') { const a = document.getElementById('app'); a.classList.toggle('compact'); try { localStorage.setItem('tp-density', a.classList.contains('compact') ? '1' : '0'); } catch (er) { } TP.toast(a.classList.contains('compact') ? 'Compact density on' : 'Comfortable density on', 'sliders'); }
    else if (act === 'new-claim') TP.newClaimModal(p);
    else if (act === 'open-loc-picker') TP.locationPickerModal();
    else if (act === 'close-loc-picker') TP.closeSubModal();
    else if (act === 'search') TP.searchOverlay(p);
    else if (act === 'close') TP.closeAll();
    else if (act === 'sign-out') {
      try { localStorage.removeItem('tp-authenticated-user'); } catch (er) { }
      TP.ctx.persona = null;
      location.hash = '#/';
      TP.toast('Logged out successfully', 'shieldCheck');
    }
    else if (act === 'toggle-presence-dropdown') {
      const dd = document.getElementById('pmenu-presence-dropdown');
      if (dd) dd.style.display = dd.style.display === 'none' ? 'block' : 'none';
    }
    else if (act === 'select-presence') {
      const st = t.dataset.presence;
      const PRESENCE_STATUSES = [
        { id: 'online', label: 'Online', color: '#10b981' },
        { id: 'away', label: 'Away', color: '#f59e0b' },
        { id: 'busy', label: 'Busy', color: '#ef4444' },
        { id: 'offline', label: 'Offline', color: '#94a3b8' }
      ];
      const match = PRESENCE_STATUSES.find(s => s.id === st) || PRESENCE_STATUSES[0];
      try { localStorage.setItem('tp-user-presence', match.id); } catch (er) { }

      const pDot = document.getElementById('pmenu-status-dot');
      const pLbl = document.getElementById('pmenu-status-label');
      const hDot = document.getElementById('header-presence-dot');
      if (pDot) pDot.style.background = match.color;
      if (pLbl) pLbl.textContent = match.label;
      if (hDot) hDot.style.background = match.color;

      document.querySelectorAll('.pmenu-presence-opt').forEach(opt => {
        const isMatch = opt.dataset.presence === match.id;
        opt.classList.toggle('active', isMatch);
        let chk = opt.querySelector('.pmenu-presence-check');
        if (isMatch && !chk) {
          const sp = document.createElement('span');
          sp.className = 'pmenu-presence-check';
          sp.innerHTML = icon('check', 13);
          opt.appendChild(sp);
        } else if (!isMatch && chk) {
          chk.remove();
        }
      });
      const dd = document.getElementById('pmenu-presence-dropdown');
      if (dd) dd.style.display = 'none';
      TP.toast('Availability set to ' + match.label, 'checkCircle');
    }
    else if (act === 'select-role') {
      const roleId = t.dataset.roleId || 'claims_handler';
      const roleSlug = t.dataset.roleSlug || 'claims_handler';
      const roleLabel = t.dataset.roleLabel || 'Claims Handler';
      try { localStorage.setItem('tp-selected-role', roleId); } catch (er) { }

      document.querySelectorAll('.pmenu-role-opt').forEach(opt => {
        const isMatch = opt.dataset.roleId === roleId;
        opt.classList.toggle('active', isMatch);
        opt.setAttribute('aria-checked', isMatch ? 'true' : 'false');
        const inp = opt.querySelector('.pmenu-role-input');
        if (inp) inp.checked = isMatch;
      });
      document.querySelectorAll('.menu.open').forEach(m => m.classList.remove('open'));
      const targetHash = '#/p/' + roleSlug;
      if (location.hash !== targetHash) {
        location.hash = targetHash;
      } else if (typeof TP.route === 'function') {
        TP.route();
      }
      TP.toast('Switched role to ' + roleLabel, 'user');
    }
    else if (act === 'pmenu-nav') {
      document.querySelectorAll('.menu.open').forEach(m => m.classList.remove('open'));
    }
    else if (act === 'pmenu-profile' || act === 'pmenu-settings') {
      document.querySelectorAll('.menu.open').forEach(m => m.classList.remove('open'));
      const curPresence = (() => { try { return localStorage.getItem('tp-user-presence') || 'online'; } catch (e) { return 'online'; } })();
      const curTheme = TP.theme();
      const curDense = dens();
      TP.openModal(`
        <div class="modal-h">
          <div class="ico-tile" style="--c:#2563eb">${icon('settings', 18)}</div>
          <h3>Settings &amp; Account Preferences</h3>
          <button class="icon-btn" style="margin-left:auto" data-act="close-modal">${icon('x', 18)}</button>
        </div>
        <div class="modal-b" style="padding:18px 22px;max-height:76vh;overflow-y:auto">
          ${TP.ui.accordion({
        title: 'User Profile & Workspace',
        sub: `${p.user.name} · ${p.name}`,
        icon: 'user',
        open: true,
        body: TP.ui.infoGrid([
          ['Full Name', `<b>${esc(p.user.name)}</b>`],
          ['Role', esc(p.name)],
          ['Email', esc(p.user.email || (p.slug + '@smartclaims.com'))],
          ['Department', 'Motor Third Party Claims'],
          ['Regional Office', 'Chennai Central Hub']
        ], 3)
      })}
          ${TP.ui.accordion({
        title: 'Availability & Display Preferences',
        sub: 'Presence indicator, theme mode and layout density',
        icon: 'sliders',
        open: true,
        body: `
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;align-items:center">
                <div class="field">
                  <label>Availability Status</label>
                  <select class="select sm" onchange="localStorage.setItem('tp-user-presence',this.value);var d=document.getElementById('header-presence-dot');if(d)d.style.background={online:'#10b981',away:'#f59e0b',busy:'#ef4444',offline:'#94a3b8'}[this.value];TP.toast('Availability updated','checkCircle')">
                    <option value="online" ${curPresence === 'online' ? 'selected' : ''}>Online</option>
                    <option value="away" ${curPresence === 'away' ? 'selected' : ''}>Away</option>
                    <option value="busy" ${curPresence === 'busy' ? 'selected' : ''}>Busy</option>
                    <option value="offline" ${curPresence === 'offline' ? 'selected' : ''}>Offline</option>
                  </select>
                </div>
                <div class="field">
                  <label>Theme Mode</label>
                  <button type="button" class="btn sm" data-act="theme">${icon(curTheme === 'dark' ? 'sun' : 'moon', 14)} ${curTheme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}</button>
                </div>
                <div class="field">
                  <label>Table Density</label>
                  <button type="button" class="btn sm" data-act="density">${icon('sliders', 14)} ${curDense ? 'Comfortable' : 'Compact Mode'}</button>
                </div>
              </div>`
      })}
          ${TP.ui.accordion({
        title: 'Security & Change Password',
        sub: 'Update your Smart Claims account credentials',
        icon: 'lock',
        open: false,
        body: `
              <div style="display: flex; flex-direction: column; gap: 8px;">
                <div>
                  <label style="display: block; font-size: 11px; font-weight: 600; color: var(--muted); margin-bottom: 3px;">Current Password</label>
                  <input type="password" id="profile-curr-pw" placeholder="Enter current password" style="width: 100%; box-sizing: border-box; padding: 6px 10px; font-size: 12px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); color: var(--text);">
                </div>
                <div>
                  <label style="display: block; font-size: 11px; font-weight: 600; color: var(--muted); margin-bottom: 3px;">New Password</label>
                  <input type="password" id="profile-new-pw" placeholder="Enter new password (min. 6 characters)" style="width: 100%; box-sizing: border-box; padding: 6px 10px; font-size: 12px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); color: var(--text);">
                </div>
                <div>
                  <label style="display: block; font-size: 11px; font-weight: 600; color: var(--muted); margin-bottom: 3px;">Confirm New Password</label>
                  <input type="password" id="profile-confirm-pw" placeholder="Re-enter new password" style="width: 100%; box-sizing: border-box; padding: 6px 10px; font-size: 12px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); color: var(--text);">
                </div>
                <div id="profile-pw-msg" style="display: none; font-size: 11.5px; padding: 5px 8px; border-radius: 5px; margin-top: 2px;"></div>
                <div style="margin-top: 4px;">
                  <button type="button" class="btn primary sm" data-act="profile-change-pw" style="font-size: 11.5px; padding: 5px 12px; display: inline-flex; align-items: center; gap: 5px;">
                    ${icon('check', 13)} Update Password
                  </button>
                </div>
              </div>`
      })}
        </div>
        <div class="modal-f">
          <button class="btn sm" data-act="close-modal">Close</button>
        </div>
      `);
    }
    else if (act === 'profile-change-pw') {
      const cur = (document.getElementById('profile-curr-pw') || {}).value || '';
      const npw = (document.getElementById('profile-new-pw') || {}).value || '';
      const cpw = (document.getElementById('profile-confirm-pw') || {}).value || '';
      const msg = document.getElementById('profile-pw-msg');
      if (!cur) {
        if (msg) {
          msg.style.display = 'block';
          msg.style.background = 'rgba(239, 68, 68, 0.1)';
          msg.style.color = '#ef4444';
          msg.textContent = 'Please enter your current password.';
        }
        TP.toast('Please enter current password', 'alert');
        return;
      }
      if (!npw || npw.length < 6) {
        if (msg) {
          msg.style.display = 'block';
          msg.style.background = 'rgba(239, 68, 68, 0.1)';
          msg.style.color = '#ef4444';
          msg.textContent = 'New password must be at least 6 characters.';
        }
        TP.toast('Password must be at least 6 characters', 'alert');
        return;
      }
      if (npw !== cpw) {
        if (msg) {
          msg.style.display = 'block';
          msg.style.background = 'rgba(239, 68, 68, 0.1)';
          msg.style.color = '#ef4444';
          msg.textContent = 'New passwords do not match.';
        }
        TP.toast('New passwords do not match', 'alert');
        return;
      }
      if (msg) {
        msg.style.display = 'block';
        msg.style.background = 'rgba(16, 185, 129, 0.1)';
        msg.style.color = '#10b981';
        msg.textContent = 'Password updated successfully!';
      }
      const cIn = document.getElementById('profile-curr-pw');
      const nIn = document.getElementById('profile-new-pw');
      const cfIn = document.getElementById('profile-confirm-pw');
      if (cIn) cIn.value = '';
      if (nIn) nIn.value = '';
      if (cfIn) cfIn.value = '';
      TP.toast('Password updated successfully', 'shieldCheck');
    }
    else if (act === 'close-modal') {
      TP.closeModal();
    }
    else if (act === 'fnol-policy-search' || act === 'policy-search') {
      executeFnolPolicySearch();
    }
    else if (act === 'fnol-confirm-review') {
      TP.openFnolConfirmReview(p);
    }
    else if (act === 'fnol-nav-step' || act === 'fnol-step-1' || act === 'fnol-step-2' || act === 'fnol-step-3') {
      const s = TP.fnolState;
      if (!s) return;
      syncFnolFromDOM();
      const stepNum = act === 'fnol-step-1' ? 1 : act === 'fnol-step-2' ? 2 : act === 'fnol-step-3' ? 3 : parseInt(t.dataset.step, 10);
      if (stepNum === 3 && !s.reviewConfirmed) {
        TP.openFnolConfirmReview(p);
        return;
      }
      s.step = stepNum;
      TP.renderFnolModal(p);
      const targetId = t.dataset.target;
      if (targetId) {
        const targetEl = document.getElementById(targetId);
        const scrollContainer = document.getElementById('fnol-modal-body');
        if (targetEl && scrollContainer && typeof scrollContainer.scrollTo === 'function') {
          const navBar = document.getElementById('fnol-sticky-nav');
          const navH = navBar ? navBar.offsetHeight : 50;
          const top = scrollContainer.scrollTop + (targetEl.getBoundingClientRect().top - scrollContainer.getBoundingClientRect().top) - navH + 4;
          scrollContainer.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        }
      }
    }
    else if (act === 'fnol-fetch-edar') {
      syncFnolFromDOM();
      const s = TP.fnolState;
      if (!s) return;
      s.edarRef = 'EDAR/TN/2025/11045';
      s.fir = 'Adyar PS / FIR 214/2025';
      s.ps = 'Adyar Traffic Investigation PS, Chennai';
      s.ioDetails = 'SI K. Raman (+91 94440 12345)';
      if (!s.place) s.place = 'Anna Salai - Guindy Junction, Chennai';
      s.documents.far = { name: 'eDAR_Detailed_Accident_Report_214.pdf', size: '2.4 MB', status: 'Uploaded' };
      TP.renderFnolModal(p);
      TP.toast('e-DAR records & Police Accident Report auto-populated from statutory portal', 'shieldCheck');
    }
    else if (act === 'fnol-upload-doc') {
      syncFnolFromDOM();
      const s = TP.fnolState;
      if (!s) return;
      const docKey = t.dataset.doc;
      const defName = t.dataset.defname || (docKey + '.pdf');
      s.documents[docKey] = { name: defName, size: '1.4 MB', status: 'Uploaded' };
      TP.renderFnolModal(p);
      TP.toast('Document ' + defName + ' attached', 'file');
    }
    else if (act === 'fnol-remove-doc') {
      syncFnolFromDOM();
      const s = TP.fnolState;
      if (!s) return;
      const docKey = t.dataset.doc;
      s.documents[docKey] = null;
      TP.renderFnolModal(p);
      TP.toast('Document removed', 'alert');
    }
    else if (act === 'fnol-add-victim') {
      syncFnolFromDOM();
      const s = TP.fnolState;
      if (!s) return;
      s.victims.push({ name: '', age: '', contact: '' });
      s.victimCount = s.victims.length;
      TP.renderFnolModal(p);
    }
    else if (act === 'fnol-remove-victim') {
      syncFnolFromDOM();
      const s = TP.fnolState;
      if (!s) return;
      const idx = parseInt(t.dataset.vidx, 10);
      if (idx > 0 && idx < s.victims.length) {
        s.victims.splice(idx, 1);
        s.victimCount = s.victims.length;
        TP.renderFnolModal(p);
      }
    }
    else if (act === 'fnol-convert-nbnr') {
      syncFnolFromDOM();
      const s = TP.fnolState;
      if (!s) return;
      s.policyState = 'nbnr';
      s.isNbnr = true;
      s.nbnrReason = s.policyValidationFailureReason || 'Policy Not in Force on Accident Date';
      TP.renderFnolModal(p);
      TP.toast('Transferred to NBNR workflow: ' + s.nbnrReason, 'alert');
    }
    else if (act === 'fnol-resolve-nbnr' || act === 'fnol-link-policy-now') {
      syncFnolFromDOM();
      const s = TP.fnolState;
      if (!s) return;
      s.policyState = 'initial';
      s.policySearched = false;
      s.policyFound = false;
      s.policyUnknownLinkLater = false;
      s.isNbnr = false;
      TP.renderFnolModal(p);
      const searchIn = document.getElementById('nc-pol-search');
      if (searchIn) searchIn.focus();
    }
    else if (act === 'fnol-refresh-policy') {
      syncFnolFromDOM();
      TP.renderFnolModal(p);
      TP.toast('Policy details & external registry records refreshed', 'checkCircle');
    }
    else if (act === 'fnol-save-notification' || act === 'save-notification') {
      syncFnolFromDOM();
      const s = TP.fnolState || {};
      const notifId = s.notificationRef || ('NOTIF-2025-' + (TP.notifications.length + 1));
      TP.notifications.unshift({
        id: notifId,
        refNo: s.edarRef || ('NOTIF/' + Date.now().toString().slice(-6)),
        type: (s.channel || 'Portal') + (s.policyUnknownLinkLater ? ' (Policy Link Later)' : ' Notification'),
        vehicle: s.vehicle || s.searchQuery || 'TN 09 AB 1234',
        accidentDate: s.accDate || new Date().toISOString().slice(0, 10),
        claimant: s.claimant || 'Pending Claimant',
        status: 'Pending Linkage'
      });
      s.submittedClaim = { id: notifId, policy: 'Pending Linkage', insured: 'Pending Search', claimant: s.claimant, loss: s.loss };
      s.step = 'ack';
      TP.renderFnolModal(p);
      TP.toast('Saved as TP Notification ' + notifId + ' (Policy Linkage Pending)', 'file');
    }
    else if (act === 'fnol-submit' || act === 'create-claim') {
      syncFnolFromDOM();
      const s = TP.fnolState;
      if (!s) return;

      if (!validateStep1(s)) {
        s.step = 1;
        TP.renderFnolModal(p);
        validateStep1(s);
        return;
      }
      if (!validateStep2(s)) {
        s.step = 2;
        TP.renderFnolModal(p);
        validateStep2(s);
        return;
      }

      if (s.isDelay && !s.delayExplanation.trim()) {
        s.step = 2;
        TP.renderFnolModal(p);
        TP.toast('Delay explanation is required for delayed intimation', 'alert');
        const expEl = document.getElementById('nc-delay-exp');
        if (expEl) {
          expEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          expEl.focus();
        }
        return;
      }

      if (s.policyState === 'link_later' || s.policyUnknownLinkLater) {
        const notifId = s.notificationRef || ('NOTIF-2025-' + (TP.notifications.length + 1));
        TP.notifications.unshift({
          id: notifId,
          refNo: s.edarRef || ('NOTIF/' + Date.now().toString().slice(-6)),
          type: (s.channel || 'Portal') + ' (Policy Link Later)',
          vehicle: s.vehicle || s.searchQuery || 'TN 09 AB 1234',
          accidentDate: s.accDate || new Date().toISOString().slice(0, 10),
          claimant: s.claimant || 'Pending Claimant',
          status: 'Pending Linkage'
        });
        s.submittedClaim = { id: notifId, policy: 'Pending Linkage', insured: 'Pending Search', claimant: s.claimant, loss: s.loss };
        s.step = 'ack';
        TP.renderFnolModal(p);
        TP.toast('Saved as TP Notification ' + notifId + ' (Link Later)', 'file');
        return;
      }

      const hasPolicy = s.policySearched && s.policy && !s.isNbnr && s.policy !== 'Pending PAS search';
      if (!hasPolicy) {
        s.isNbnr = true;
        if (!s.nbnrReason) s.nbnrReason = 'Policy not found';
      }

      const c = TP.addClaim({
        channel: s.channel || 'Portal',
        policy: hasPolicy ? s.policy : 'Pending Linkage (NBNR)',
        insured: hasPolicy ? s.insured : 'Not confirmed',
        vehicle: s.vehicle || s.searchQuery || 'TN 09 AA 0001',
        accDate: s.accDate,
        place: s.place,
        lat: s.lat,
        lng: s.lng,
        ps: s.ps,
        fir: s.fir || s.ps,
        type: s.loss,
        loss: s.loss,
        claimant: s.claimant ? s.claimant : (s.isNbnr ? 'Not provided' : 'Third-party claimant'),
        summons: s.summons === '1'
      });

      c.intimator = {
        name: s.intimatorName || s.insured,
        phone: s.intimatorPhone,
        email: s.intimatorEmail,
        capacity: s.intimatorRel
      };
      if (s.channel === 'e-DAR' && s.sourceEdarRef) {
        c.edarRef = s.sourceEdarRef;
        if (s.sourceFir) c.fir = s.sourceFir;
        if (s.sourcePs) c.ps = s.sourcePs;
      }
      if (s.channel === 'Police FAR' && s.sourceFarRef) {
        c.farRef = s.sourceFarRef;
        if (s.sourceFarPs) c.ps = s.sourceFarPs;
      }
      if (s.channel === 'MACT summons / notice') {
        if (s.sourceCourt) c.court = s.sourceCourt;
        if (s.sourceCaseNo) c.caseNo = s.sourceCaseNo;
        if (s.sourceNextDate) c.courtDate = s.sourceNextDate;
      }
      if (s.channel === 'OD claim link' && s.sourceOdClaim) {
        c.odClaim = s.sourceOdClaim;
      }

      c.vehiclesInvolved = s.vehiclesInvolved;
      c.driverName = s.driverName;
      c.driverDl = s.driverDl;
      c.propertyDetails = s.propertyDetails;
      if (s.summons === '1') {
        c.court = s.courtName || c.court;
        c.caseNo = s.caseNo || c.caseNo;
        c.petitionDate = s.petitionDate;
        c.summonsDate = s.summonsDate;
        c.courtDate = s.courtDate || c.courtDate;
      }

      c.advocate = s.advocate;
      c.advocateContact = s.advocateContact;
      c.investigator = s.investigator;
      c.investigatorContact = s.investigatorContact;
      c.victimCount = s.victimCount;
      c.victims = s.victims;
      c.lossDetails = s.lossDetails;
      c.edarRef = c.edarRef || s.edarRef;
      c.isDelay = s.isDelay;
      c.delayExplanation = s.delayExplanation;
      c.isNbnr = s.isNbnr;
      c.nbnrReason = s.nbnrReason;

      if (s.isNbnr) {
        c.status = 'nbnr';
        c.stage = 'Intimation';
        c.extra.push({
          t: new Date(),
          s: 'nbnr',
          actor: p.name || 'Claims Intimation User',
          text: `Marked as Notified-But-Not-Registered (NBNR – ${s.nbnrReason})`
        });
      }

      c.extra.push({
        t: new Date(),
        s: 'intimated',
        actor: 'Statutory System',
        text: `Statutory Intimation Acknowledgement dispatched to Intimator (${c.intimator.name}) via SMS (${c.intimator.phone || '—'}) & Email (${c.intimator.email || '—'})`
      });
      if (c.claimant && s.claimantContact) {
        c.extra.push({
          t: new Date(),
          s: 'intimated',
          actor: 'Notification Gateway',
          text: `TP Claim Intimation Reference ${c.id} dispatched to Claimant (${c.claimant}) via SMS (+91 ${s.claimantContact})`
        });
      }
      if ((s.channel === 'MACT summons / notice' || s.summons === '1') && s.advocate) {
        c.extra.push({
          t: new Date(),
          s: 'intimated',
          actor: 'Appointment Desk',
          text: `Advocate nomination for ${s.advocate} (${s.advocateContact}) sent for approval`
        });
      }
      c.extra.push({
        t: new Date(),
        s: 'intimated',
        actor: 'Investigation Desk',
        text: 'Referral sent to Investigation system on registration. Appointment details appear on the claim when received.'
      });

      if (s.isDemoMode) {
        c.isDemo = true;
        c.id = 'DEMO-' + c.id;
        c.slug = 'demo-' + c.slug;
        c.flag = 'Demo Simulation';
        c.extra.unshift({
          t: new Date(),
          s: 'demo',
          actor: 'Demo Simulation Mode',
          text: 'Demo claim simulation. Verification and policy records loaded from demo data and isolated from production records.'
        });
      }

      TP.touch();
      s.submittedClaim = c;
      s.step = 'ack';
      TP.renderFnolModal(p);
      TP.toast('Claim ' + c.id + (s.isNbnr ? ' parked as NBNR' : ' intimated & registered successfully'), 'checkCircle');
    }
    else if (act === 'fnol-view-claim') {
      const slug = t.dataset.slug;
      TP.closeAll();
      if (slug) {
        location.hash = '#/p/' + p.slug + '/claim/' + slug;
      }
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.menu.open').forEach(m => m.classList.remove('open'));
      const dd = document.getElementById('pmenu-presence-dropdown');
      if (dd) dd.style.display = 'none';
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && TP.ctx.persona) {
      e.preventDefault();
      TP.searchOverlay(TP.ctx.persona);
    }
  });
})();
