/* ============================================================
   Persona catalogue – derived from the "Persona / User Role" columns
   of the Motor TP Claims Requirement Catalogue V2.0
   ============================================================ */
(function () {
  'use strict';
  const TP = (window.TP = window.TP || {});

  // kpi shorthand: [label, icon, tone, calc, trend%?]
  const K = (label, icon, tone, calc, tr) => ({ label, icon, tone, calc, tr });

  TP.GROUPS = ['Intake', 'Claims Handling', 'Assessment', 'Legal', 'Finance & Recovery', 'Governance', 'Platform'];

  TP.PERSONAS = [
    {
      slug: 'intimation_user', name: 'Claims Intimation User', group: 'Intake', icon: 'inbox', tone: 'blue', presence: 'online', cat: ['Claims Intimation User'],
      user: { name: 'Sanjay Kumar', title: 'Claims Intimation User' }, blurb: 'Captures FNOL from every channel – insured, call centre, police FAR, e-DAR – and registers the TP claim.',
      statuses: ['intimated', 'nbnr'], canCreate: true, widget: 'priority', avgTat: 1.1,
      kpis: [K('New Intimations', 'inbox', 'blue', 'status:intimated', 9), K('NBNR Parked', 'alert', 'amber', 'status:nbnr', -4), K('Due Today', 'calendar', 'purple', 'today', -3), K('Overdue', 'alert', 'red', 'overdue', -2), K('Failed Channel Intakes', 'refresh', 'orange', 'num:7', 5), K('Same-day Registration', 'checkCircle', 'green', 'pct:96.4', 3)]
    },
    {
      slug: 'call_centre', name: 'Call Centre', group: 'Intake', icon: 'headset', tone: 'sky', presence: 'busy', cat: ['Call Centre'],
      user: { name: 'Divya Nair', title: 'Call Centre Executive' }, blurb: 'First contact for insured & claimants – logs intimations (even without a policy number), CRM grievances and shares claim status.',
      statuses: ['intimated', 'nbnr', 'policy_validation', 'registered'], filter: c => c.n % 2 === 0, canCreate: true, widget: 'priority', avgTat: .6,
      kpis: [K('Open Intimations', 'inbox', 'sky', 'total', 6), K('Calls Handled Today', 'phone', 'blue', 'num:64', 11), K('Intimations w/o Policy No.', 'search', 'amber', 'num:9', -2), K('Due Today', 'calendar', 'purple', 'today', -3), K('Callbacks Pending', 'clock', 'orange', 'num:14', 4), K('CSAT', 'star', 'green', 'pct:92.6', 2)]
    },
    {
      slug: 'claims_handler', name: 'Claims Handler', group: 'Claims Handling', icon: 'briefcase', tone: 'blue', presence: 'online', cat: ['Claims Handler'], scope: 'all', byStage: true,
      user: { name: 'Dakshata A A', title: 'Claims Handler' }, blurb: 'Owns the TP claim end-to-end – validation, registration, parties, reserve, litigation coordination, settlement and closure.',
      statuses: ['intimated', 'nbnr', 'policy_validation', 'registered', 'under_investigation', 'reopened'], canCreate: true, widget: 'deadlines', avgTat: 14.2, legal: true,
      kpis: [K('My Open Claims', 'briefcase', 'blue', 'total', 12), K('Pending Actions', 'clock', 'amber', 'pending', 8), K('Due Today', 'calendar', 'purple', 'today', -3), K('Overdue Tasks', 'alert', 'red', 'overdue', -3), K('NBNR Pending', 'search', 'sky', 'status:nbnr', -2), K('Active Investigations', 'searchCheck', 'teal', 'inv', 6)]
    },
    {
      slug: 'claims_manager', name: 'Claims Manager', group: 'Claims Handling', icon: 'users', tone: 'indigo', presence: 'online', cat: ['Claims Manager'], scope: 'all', byStage: true,
      user: { name: 'Arvind Menon', title: 'Claims Manager' }, blurb: 'Allocates & reassigns claims, watches team workload, escalations, high-value / sensitive and mass-casualty claims.',
      statuses: ['pending_approval', 'ws_due', 'under_investigation'], canCreate: true, widget: 'priority', avgTat: 13.6, legal: true,
      kpis: [K('Team Claims', 'users', 'indigo', 'total', 12), K('High-value / Sensitive', 'flag', 'red', 'critical', 4), K('Unassigned / To Reassign', 'refresh', 'amber', 'num:17', -6), K('Escalations (SLA breach)', 'alert', 'red', 'overdue', -3), K('Reserve Exposure', 'wallet', 'purple', 'reserve', 7), K('Team SLA', 'checkCircle', 'green', 'pct:93.1', 2)]
    },
    {
      slug: 'claims_approver', name: 'Claims Approver', group: 'Claims Handling', icon: 'shieldCheck', tone: 'amber', presence: 'online', cat: ['Claims Approver'],
      user: { name: 'Rajeshwari S', title: 'Senior Claims Approver' }, blurb: 'Approves reserves, offers, repudiations and reopenings as per the Delegation of Authority matrix.',
      statuses: ['pending_approval', 'offer_made', 'repudiated', 'reopened'], widget: 'approvals', avgTat: 2.4,
      kpis: [K('Pending Approvals', 'clipboardCheck', 'amber', 'status:pending_approval', 6), K('Offers Awaiting Sign-off', 'file', 'sky', 'status:offer_made', 3), K('Repudiations to Review', 'alert', 'red', 'status:repudiated', -2), K('Reopen Requests', 'undo', 'purple', 'status:reopened', 1), K('Value Awaiting Sign-off', 'wallet', 'blue', 'reserve', 9), K('Approved on Time', 'checkCircle', 'green', 'pct:95.8', 2)]
    },
    {
      slug: 'liability_assessor', name: 'Liability Assessor', group: 'Assessment', icon: 'scale', tone: 'purple', presence: 'busy', cat: ['Liability Assessor'],
      user: { name: 'Dr. Meera Krishnan', title: 'Liability & Quantum Assessor' }, blurb: 'Determines liability (s.149, contributory negligence, passenger status) and computes compensation quantum.',
      statuses: ['liability_assessment', 'quantum_assessment'], widget: 'priority', avgTat: 6.2,
      kpis: [K('Liability Cases', 'scale', 'purple', 'status:liability_assessment', 5), K('Quantum Assessments', 'calculator', 'pink', 'status:quantum_assessment', 3), K('Due Today', 'calendar', 'amber', 'today', -3), K('Overdue', 'alert', 'red', 'overdue', -2), K('Contributory Negligence Flags', 'flag', 'orange', 'num:11', 2), K('Quantum Accuracy', 'checkCircle', 'green', 'pct:97.1', 1)]
    },
    {
      slug: 'legal_officer', name: 'Legal / Litigation Officer', group: 'Legal', icon: 'scale', tone: 'indigo', presence: 'online', cat: ['Legal / Litigation Officer'],
      user: { name: 'Adv. Prakash Rao', title: 'Litigation Officer' }, blurb: 'Runs MACT / tribunal matters – petitions, written statements, hearings, awards, Lok Adalat and appeals.',
      statuses: ['petition_received', 'ws_due', 'under_trial', 'lok_adalat', 'award_passed', 'award_compliance', 'appeal'], widget: 'hearings', avgTat: 21.5, legal: true, byStage: false,
      kpis: [K('Active Litigation', 'scale', 'indigo', 'total', 7), K('Written Statements Due', 'file', 'red', 'status:ws_due', -3), K('Hearings This Week', 'calendar', 'purple', 'hearingsWeek', 5), K('Awards to Comply', 'banknote', 'orange', 'status:award_compliance', 2), K('Appeals Due', 'flag', 'amber', 'status:appeal', -1), K('Court-date Compliance', 'checkCircle', 'green', 'pct:97.3', 1)]
    },
    {
      slug: 'advocate', name: 'Advocate / Legal Representative', group: 'Legal', icon: 'gavel', tone: 'purple', presence: 'away', cat: ['Advocate / Legal Representative'],
      user: { name: 'Adv. R. Lakshmi', title: 'Panel Advocate – MACT Chennai' }, blurb: 'Panel advocate portal – updates hearings, orders and stage, uploads written statements and fee bills.',
      statuses: ['ws_due', 'under_trial', 'lok_adalat'], filter: c => c.n % 3 === 0, widget: 'hearings', avgTat: 9.4, legal: true,
      kpis: [K('Assigned Cases', 'briefcase', 'purple', 'total', 4), K('Written Statements Due', 'file', 'red', 'status:ws_due', -2), K('Hearings This Week', 'calendar', 'indigo', 'hearingsWeek', 6), K('Orders to Upload', 'download', 'amber', 'num:6', 2), K('Overdue', 'alert', 'red', 'overdue', -1), K('Fee Bills Pending', 'banknote', 'green', 'num:4', 0)]
    },
    {
      slug: 'finance', name: 'Finance / Payment User', group: 'Finance & Recovery', icon: 'wallet', tone: 'green', presence: 'online', cat: ['Finance / Payment User', 'Finance User'],
      user: { name: 'Naveen Pillai', title: 'Payments Executive' }, blurb: 'Processes settlements and award payments – penny-drop, bank host-to-host, failure handling and reissue.',
      statuses: ['payment_initiated', 'payment_failed', 'award_compliance', 'paid'], widget: 'payments', avgTat: 3.1,
      kpis: [K('Payments Initiated', 'banknote', 'blue', 'status:payment_initiated', 8), K('Failed / Returned', 'alert', 'red', 'status:payment_failed', -5), K('Awards to Pay', 'scale', 'orange', 'status:award_compliance', 2), K('Paid (Awaiting Closure)', 'checkCircle', 'green', 'status:paid', 10), K('Value in Pipeline', 'wallet', 'purple', 'reserve', 6), K('Penny-drop Success', 'shieldCheck', 'teal', 'pct:98.2', 1)]
    },
    {
      slug: 'recovery', name: 'Recovery Officer', group: 'Finance & Recovery', icon: 'refresh', tone: 'orange', presence: 'away', cat: ['Recovery Officer'],
      user: { name: 'Imran Sheikh', title: 'Recovery Officer' }, blurb: 'Tracks recovery from owners / third parties after payment, with write-off under approval.',
      statuses: ['recovery_pending'], widget: 'payments', avgTat: 28,
      kpis: [K('Recovery Cases', 'refresh', 'orange', 'total', 3), K('Due Today', 'calendar', 'purple', 'today', 0), K('Overdue', 'alert', 'red', 'overdue', -2), K('Recoverable Value', 'wallet', 'blue', 'reserve', 5), K('Written-off (YTD)', 'tag', 'gray', 'num:3', 0), K('Recovery Rate', 'checkCircle', 'green', 'pct:61.4', 4)]
    },
    {
      slug: 'investigation_unit', name: 'Investigation Unit', group: 'Assessment', icon: 'shield', tone: 'red', presence: 'online', cat: ['Investigation Unit'],
      user: { name: 'Karthikeyan N', title: 'SIU / Investigation Unit Lead' }, blurb: 'Manages investigation referrals, fraud watchlist, investigator assignment, TAT tracking and legal feedback.',
      statuses: ['under_investigation', 'registered', 'pending_approval'], widget: 'priority', avgTat: 3.9,
      kpis: [K('Unit Referrals', 'searchCheck', 'teal', 'total', 6), K('Watchlist / Fraud Flags', 'flag', 'red', 'num:12', 3), K('Due Today', 'calendar', 'purple', 'today', -2), K('Overdue TAT', 'alert', 'orange', 'overdue', -1)]
    },
    {
      slug: 'investigation', name: 'Investigation Officer / Investigator', group: 'Assessment', icon: 'searchCheck', tone: 'teal', presence: 'busy', cat: ['Investigation Officer / Investigator'],
      user: { name: 'Vignesh Raj', title: 'Field Investigator' }, blurb: 'Executes field verification of vehicle, DL, owner-driver relationship, injury records and income/dependency.',
      statuses: ['under_investigation', 'registered', 'liability_assessment'], widget: 'priority', avgTat: 4.8,
      kpis: [K('Active Investigations', 'searchCheck', 'teal', 'total', 6), K('Reports Due Today', 'calendar', 'purple', 'today', -3), K('Overdue Reports', 'alert', 'red', 'overdue', -2), K('Fraud Flags', 'flag', 'orange', 'num:8', 3), K('Re-investigation Requests', 'refresh', 'amber', 'num:5', 1), K('Report TAT Met', 'checkCircle', 'green', 'pct:92.4', 2)]
    },
    {
      slug: 'surveyor', name: 'Surveyor / Loss Assessor', group: 'Assessment', icon: 'wrench', tone: 'pink', presence: 'online', cat: ['Surveyor / Loss Assessor'],
      user: { name: 'Gopal Naidu', title: 'IRDAI Licensed Surveyor' }, blurb: 'Assesses third-party property damage – inspections, repair estimates, invoices, depreciation and survey reports.',
      statuses: ['under_investigation', 'quantum_assessment', 'registered'], filter: c => c.loss === 'TP Property Damage', widget: 'inspections', avgTat: 2.6,
      kpis: [K('Assigned Inspections', 'wrench', 'pink', 'total', 4), K('Due Today', 'calendar', 'purple', 'today', 0), K('Overdue', 'alert', 'red', 'overdue', -1), K('Reports Submitted (MTD)', 'file', 'green', 'num:31', 8), K('Assessed Value', 'wallet', 'blue', 'reserve', 3), K('Avg Survey TAT', 'clock', 'amber', 'text:2.6 d', -4)]
    },
    {
      slug: 'external_assessor', name: 'External Expert / Assessor', group: 'Assessment', icon: 'activity', tone: 'orange', presence: 'online', cat: ['External Expert / Assessor'],
      user: { name: 'Dr. Anandhi Suresh', title: 'External Medical / Technical Assessor' }, blurb: 'Independent medical board & technical evaluation for permanent disability, medical expenses and TPPD damage.',
      statuses: ['under_investigation', 'quantum_assessment'], filter: c => c.loss === 'Grievous Injury' || c.loss === 'TP Property Damage', widget: 'inspections', avgTat: 4.1,
      kpis: [K('Expert Referrals', 'activity', 'orange', 'total', 3), K('Medical / Disability', 'shieldCheck', 'purple', 'num:14', 2), K('Due Today', 'calendar', 'amber', 'today', 0), K('Completed Opinions', 'checkCircle', 'green', 'num:28', 5)]
    },
    {
      slug: 'qc', name: 'QC Reviewer', group: 'Governance', icon: 'clipboardCheck', tone: 'teal', presence: 'online', cat: ['QC Reviewer'],
      user: { name: 'Shalini Iyer', title: 'Quality Reviewer' }, blurb: 'Audits closed, paid and repudiated claims for accuracy, compliance and documentation quality.',
      statuses: ['paid', 'repudiated', 'closed'], filter: c => c.n % 7 === 0, widget: 'priority', avgTat: 1.8,
      kpis: [K('Sample Queue', 'clipboardCheck', 'teal', 'total', 5), K('Audited (MTD)', 'checkCircle', 'green', 'num:212', 9), K('Defects Found', 'alert', 'red', 'num:18', -7), K('Defect Rate', 'activity', 'amber', 'pct:8.5', -2), K('Due Today', 'calendar', 'purple', 'today', 0), K('Overdue', 'clock', 'orange', 'overdue', -1)]
    },
    {
      slug: 'admin', name: 'Admin User', group: 'Platform', icon: 'settings', tone: 'gray', presence: 'online', cat: ['Admin User'],
      user: { name: 'Bhavani Shankar', title: 'System Administrator' }, blurb: 'Maintains masters – statuses, reason codes, reserve matrix, SLA rules, advocate empanelment and integrations.',
      statuses: ['nbnr', 'payment_failed'], widget: 'masters', avgTat: 1.4,
      kpis: [K('Exceptions to Resolve', 'alert', 'amber', 'total', 4), K('NBNR Parked', 'inbox', 'gray', 'status:nbnr', -3), K('Payment Failures', 'banknote', 'red', 'status:payment_failed', -5), K('Master Changes Pending', 'database', 'purple', 'num:6', 2), K('Empanelled Advocates', 'users', 'blue', 'num:184', 1), K('Integrations Healthy', 'link', 'green', 'text:7 / 8', 0)]
    },
    {
      slug: 'mis', name: 'MIS / Reporting User', group: 'Governance', icon: 'chart', tone: 'cyan', presence: 'away', cat: ['MIS / Reporting User'], scope: 'all', byStage: true,
      user: { name: 'Pooja Shetty', title: 'MIS Analyst' }, blurb: 'Litigation register, reserve, TAT, SLA and regulatory MIS across the TP portfolio.',
      statuses: [], widget: 'reports', avgTat: 14.2, legal: true, readonly: true,
      kpis: [K('Portfolio Claims', 'file', 'cyan', 'total', 12), K('Litigated Matters', 'scale', 'indigo', 'stage:Legal', 6), K('Reserve Outstanding', 'wallet', 'purple', 'reserve', 7), K('Scheduled Reports', 'calendar', 'blue', 'num:14', 0), K('SLA Compliance', 'checkCircle', 'green', 'pct:94.2', -1), K('Avg TAT', 'clock', 'amber', 'text:14.2 d', -3)]
    },
    {
      slug: 'court', name: 'Court / Tribunal', group: 'Legal', icon: 'building', tone: 'indigo', presence: 'online', cat: ['Court / Tribunal'],
      user: { name: 'MACT Registry Chennai', title: 'Tribunal Bench Desk' }, blurb: 'Logs MACT petitions, summons, consent awards, interim directions andLok Adalat listings.',
      statuses: ['petition_received', 'ws_due', 'under_trial', 'lok_adalat', 'award_passed', 'award_compliance'], widget: 'hearings', avgTat: 12.0, legal: true, readonly: true,
      kpis: [K('Pending Matters', 'gavel', 'indigo', 'total', 4), K('Hearings This Week', 'calendar', 'purple', 'hearingsWeek', 2), K('Consent Awards', 'checkCircle', 'green', 'status:lok_adalat', 1), K('Interim Orders', 'flag', 'amber', 'status:award_passed', 0)]
    },
    {
      slug: 'police_io', name: 'Police / Investigating Officer', group: 'Intake', icon: 'shield', tone: 'teal', presence: 'online', cat: ['Police / Investigating Officer (IO)'],
      user: { name: 'SI K. Selvaraj', title: 'Investigating Officer (Traffic)' }, blurb: 'Submits Police FAR, IAR, Detailed Accident Report (DAR Form VII) and spot panchnama records.',
      statuses: ['intimated', 'under_investigation'], widget: 'priority', avgTat: 3.5, readonly: true,
      kpis: [K('DAR Submissions', 'file', 'teal', 'total', 5), K('FAR Logged', 'inbox', 'blue', 'status:intimated', 2), K('Pending Police Reports', 'clock', 'amber', 'status:under_investigation', -1), K('Station Jurisdiction', 'pin', 'sky', 'text:TN Traffic', 0)]
    },
    {
      slug: 'service_provider', name: 'Service Provider', group: 'Assessment', icon: 'wrench', tone: 'orange', presence: 'online', cat: ['External Expert / Assessor', 'Garage / Repairer'],
      user: { name: 'MedLegal & Repair Partners', title: 'External Assessor / Garage' }, blurb: 'Medical boards, external technical experts and repair garages supporting disability & TPPD estimates.',
      statuses: ['under_investigation', 'quantum_assessment'], widget: 'inspections', avgTat: 4.1, readonly: true,
      kpis: [K('Assigned Assessments', 'wrench', 'orange', 'total', 3), K('TPPD Estimates', 'file', 'blue', 'type:Property Damage', 2), K('Avg Turnaround', 'clock', 'amber', 'text:4.1 d', 0)]
    },
    {
      slug: 'insured', name: 'Insured', group: 'Intake', icon: 'user', tone: 'blue', presence: 'online', cat: ['Insured'],
      user: { name: 'M. Ramesh (Insured)', title: 'Policyholder Portal' }, blurb: 'Intimate TP accidents, submit driver statement, owner forms (Form IV) and track cooperation status.',
      statuses: ['intimated', 'policy_validation', 'registered', 'under_investigation', 'under_trial'], filter: c => c.n % 97 === 3, canCreate: true, widget: 'priority', avgTat: 5.0, readonly: true, createLabel: 'Intimate Claim',
      kpis: [K('My Policies & Claims', 'file', 'blue', 'total', 0), K('Owner Forms Due', 'clipboard', 'amber', 'num:1', 0), K('Claim Status Updates', 'bell', 'sky', 'num:3', 0)]
    },
    {
      slug: 'claimant', name: 'Third-Party Claimant', group: 'Intake', icon: 'user', tone: 'sky', presence: 'online', cat: ['Third-Party Claimant'],
      user: { name: 'Arun Kumar', title: 'Claimant Self-Service' }, blurb: 'Self-service view for the third-party claimant – claim status, offer review, pending documents and payments.',
      statuses: ['intimated', 'policy_validation', 'registered', 'under_investigation', 'liability_assessment', 'quantum_assessment', 'under_trial', 'pending_approval', 'offer_made', 'payment_initiated', 'paid'], filter: c => c.n % 97 === 3, canCreate: true, widget: 'priority', avgTat: 14.2, readonly: true, createLabel: 'Intimate Claim',
      kpis: [K('My Claims', 'file', 'sky', 'total', 0), K('Documents Pending', 'download', 'amber', 'num:3', 0), K('Next Hearing', 'calendar', 'purple', 'hearingText', 0), K('Payments Received', 'banknote', 'green', 'status:paid', 0), K('Status Updates', 'bell', 'blue', 'num:5', 0), K('Support Tickets', 'headset', 'gray', 'num:1', 0)]
    }
  ];

  TP.PERSONAS.forEach(p => { p.initials = p.user.name.replace(/Dr\.|Adv\./g, '').trim().split(/\s+/).map(x => x[0]).join('').slice(0, 2).toUpperCase(); p.color = TP.TONES[p.tone]; if (p.scope !== 'all') p.scope = 'statuses'; });
  TP.persona = (slug) => TP.PERSONAS.find(p => p.slug === slug);
  TP.PRESENCE = { online: { label: 'Online', color: '#10b981' }, busy: { label: 'In a Meeting', color: '#f59e0b' }, away: { label: 'Away', color: '#94a3b8' } };

  /* capabilities mapped to a persona */
  TP.capsOf = (p) => {
    const names = new Set(p.cat);
    return (window.TP_CAPS || []).map(r => ({ id: r[0], lifecycle: r[1], name: r[2], desc: r[3], stage: r[4], personas: r[5], primary: r[6], cls: r[7], tl: r[8], integ: r[9] }))
      .filter(c => c.personas.some(x => names.has(x)));
  };
  TP.capPrimary = (p, c) => p.cat.includes(c.primary);
})();
