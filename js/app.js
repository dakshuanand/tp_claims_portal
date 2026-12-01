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
      title = 'Dashboard';
      opts = { sub: 'Motor Third Party claims overview & portfolio metrics' };
    }
    else if (sub === 'legal') {
      page = TP.pages.legal(p, q);
      view = 'legal';
      title = 'Legal & Litigation';
      opts = { sub: 'Manage legal cases, court proceedings and litigation activities.' };
    }
    else if (sub === 'queue') {
      page = TP.pages.queue(p, q);
      view = 'queue';
      title = p.slug === 'claimant' ? 'My Claims' : 'Work Queue';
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
    else if (sub === 'work-item' || sub === 'edit-work-item') {
      const c = TP.byId[parts[3]] || (TP.claims && TP.claims.find(x => x.id === parts[3] || x.slug === parts[3]));
      page = TP.pages.editWorkItem ? TP.pages.editWorkItem(p, parts[3], q) : { html: '<div class="card" style="padding:24px"><p>Loading work item...</p></div>', after() { } };
      view = 'work-item';
      title = c ? ('Edit Work Item – ' + c.id) : 'Edit Work Item';
      opts = { sub: c ? `${c.claimant} · ${c.loss} · Assigned to ${c.handler || 'Dakshata A A'}` : 'Manage work item assignment, SLA and priority' };
    }
    else if (sub === 'claim') {
      const c = TP.byId[parts[3]];
      page = TP.pages.claim(p, parts[3], q);
      view = 'claim';
      title = c ? ('Claim ' + c.id) : ('Claim ' + (parts[3] || '').replace('-', '/'));
      opts = { sub: c ? `${c.claimant} · ${c.type} · ${c.loss} · Reserve ${TP.fmtLakh(c.reserve)}` : 'Claim details and lifecycle actions' };
    }
    else { location.hash = '#/p/' + p.slug; return; }

    opts.q = q;
    opts.view = view;
    root.innerHTML = TP.shell(p, view, title, page.html, opts);
    document.title = p.name + ' · ' + title + ' – Motor TP Claims';
    window.scrollTo(0, 0);
    page.after(document.getElementById('view'));
  };

  window.addEventListener('hashchange', TP.route);
  document.addEventListener('DOMContentLoaded', TP.route);
})();
