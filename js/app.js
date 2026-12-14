/* ============================================================
   Hash router:
     #/                              redirects to Claims Handler Dashboard
     #/p/<slug>                      dashboard
     #/p/<slug>/queue[?status=..]    work queue
     #/p/<slug>/claims               claims search
     #/p/<slug>/capabilities         requirement catalogue
     #/p/<slug>/reports              reports & MIS
     #/p/<slug>/claim/<IN2025-00001> claim detail
   ============================================================ */
(function () {
  'use strict';
  const TP = window.TP;
  const DEFAULT_ROLE = 'claims_handler';

  TP.route = function () {
    const raw = location.hash.replace(/^#\/?/, ''); const [path, qs] = raw.split('?');
    const q = {}; (qs || '').split('&').filter(Boolean).forEach(kv => { const [k, v] = kv.split('='); q[decodeURIComponent(k)] = decodeURIComponent(v || ''); });
    const parts = path.split('/').filter(Boolean); const root = document.getElementById('root');
    TP.closeAll();
    let page, view = 'dashboard', title = '', opts = {};

    if (parts[0] !== 'p' || !TP.persona(parts[1])) {
      try {
        history.replaceState(null, '', '#/p/' + DEFAULT_ROLE);
      } catch (e) {
        location.replace('#/p/' + DEFAULT_ROLE);
        return;
      }
      parts[0] = 'p';
      parts[1] = DEFAULT_ROLE;
      parts.length = 2;
    }

    const p = TP.persona(parts[1]); TP.ctx.persona = p; const sub = parts[2] || '';
    if (sub === '') {
      page = TP.pages.dashboard(p);
      view = 'dashboard';
      title = p.slug === 'claims_handler' ? '' : 'Dashboard';
      opts = {
        sub: p.slug === 'claims_handler' ? '' : 'Motor Third Party claims overview & portfolio metrics',
        hideTitle: p.slug === 'claims_handler'
      };
    }
    else if (sub === 'legal') {
      page = TP.pages.legal(p, q);
      view = 'legal';
      title = p.slug === 'claims_manager' ? 'Legal Workbench' : 'Legal & Litigation';
      opts = { sub: p.slug === 'claims_manager' ? 'Portfolio court matters, hearings, awards & appeals (view only).' : 'Manage legal cases, court proceedings and litigation activities.' };
    }
    else if (sub === 'allocation' && TP.pages.allocation) {
      page = TP.pages.allocation(p, q);
      view = 'allocation';
      title = 'Allocation & Routing';
      opts = { sub: 'Assign unassigned claims, review handler requests, escalations, rules & events.' };
    }
    else if (sub === 'approvals' && TP.pages.approvals) {
      page = TP.pages.approvals(p, q);
      view = 'approvals';
      title = 'Approvals';
      opts = { sub: 'Track approval pendency by level & type (owned by Claims Approver).' };
    }
    else if (sub === 'sla' && TP.pages.sla) {
      page = TP.pages.sla(p, q);
      view = 'sla';
      title = 'SLA & TAT';
      opts = { sub: 'Monitor turnaround compliance, breach escalations & clock-stopped claims.' };
    }
    else if (sub === 'providers' && TP.pages.providers) {
      page = TP.pages.providers(p, q);
      view = 'providers';
      title = 'Providers & Panel';
      opts = { sub: 'Manage advocate & investigator ratings and panel deactivation/blacklisting requests.' };
    }
    else if (sub === 'capabilities' && TP.pages.capabilities) {
      page = TP.pages.capabilities(p, q);
      view = 'capabilities';
      title = 'Requirements Catalogue';
      opts = { sub: 'Capabilities mapped to the ' + p.name + ' persona.' };
    }
    else if (sub === 'queue') {
      page = TP.pages.queue(p, q);
      view = 'queue';
      title = p.slug === 'claimant' ? 'My Claims' : (p.slug === 'claims_manager' ? 'Team Work Queue' : 'Work Queue');
      opts = { sub: p.slug === 'claimant' ? 'Track the status of your claims.' : 'Manage your claims and team priorities with SLA tracking.' };
    }
    else if (sub === 'claims') {
      page = TP.pages.queue(p, q, { all: true });
      view = 'claims';
      title = 'Claims Search';
      opts = { sub: 'Search every Motor TP claim across the portfolio.' };
    }
    else if (sub === 'reports') {
      page = TP.pages.reports(p);
      view = 'reports';
      title = 'Reports & MIS';
      opts = { sub: 'Monitor claims performance and operational insights.' };
    }
    else if (sub === 'intimation' || sub === 'intimate') {
      page = { html: '<div class="card" style="padding:24px"><p>Opening claim intimation...</p></div>', after() { TP.newClaimModal(p); } };
      view = 'intimation';
      title = 'Claim Intimation';
      opts = { sub: 'Intimate and register a new Motor Third Party claim.' };
    }
    else if (sub === 'claim') {
      page = TP.pages.claim(p, parts[3], q);
      view = 'claim';
      title = 'Claim 360';
      opts = {
        railHtml: page && page.railHtml ? page.railHtml : ''
      };
    }
    else if (TP.pages.roleSubpage && (page = TP.pages.roleSubpage(p, sub, q))) {
      view = page.view || sub;
      title = page.title || p.name;
      opts = { sub: page.subTitle || p.blurb };
    }
    else { location.hash = '#/p/' + p.slug; return; }

    if (view !== 'claim') {
      TP._lastNonClaimHash = location.hash || ('#/p/' + p.slug + '/queue');
    }
    opts.q = q;
    opts.view = view;
    root.innerHTML = TP.shell(p, view, title, page.html, opts);
    document.title = p.name + ' · ' + (title || 'Dashboard') + ' – Motor TP Claims';
    window.scrollTo(0, 0);
    page.after(document.getElementById('view'));
  };

  window.addEventListener('hashchange', TP.route);
  document.addEventListener('DOMContentLoaded', TP.route);
})();
