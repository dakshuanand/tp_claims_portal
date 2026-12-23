/* ============================================================
   UI helpers: icons, chips, toast, drawer, modal, tooltip, charts
   ============================================================ */
(function () {
  'use strict';
  const TP = (window.TP = window.TP || {});

  const I = {
    grid: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h6"/>',
    clipboardCheck: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 14l2 2 4-4"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    scale: '<path d="M12 3v18M7 21h10M5 7h14"/><path d="m5 7-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"/>',
    gavel: '<path d="m14 6 4 4M9 11l4 4M7.5 9.5l7-7 4 4-7 7zM4 21l6-6M3 21h8"/>',
    chart: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
    chevronsRight: '<path d="m6 17 5-5-5-5M13 17l5-5-5-5"/>', chevronDown: '<path d="m6 9 6 6 6-6"/>', chevronRight: '<path d="m9 6 6 6-6 6"/>', chevronLeft: '<path d="m15 6-6 6 6 6"/>',
    shield: '<path d="M12 3 4 6v6c0 4.5 3.2 8 8 9 4.8-1 8-4.5 8-9V6z"/>', shieldCheck: '<path d="M12 3 4 6v6c0 4.5 3.2 8 8 9 4.8-1 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', searchCheck: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11l2 2 4-4"/>',
    bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>', plus: '<path d="M12 5v14M5 12h14"/>',
    sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.4v.2"/>', activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>', checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    check: '<path d="m5 12 5 5 9-10"/>', file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>',
    arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>', arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>', arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>', arrowLeft: '<path d="M19 12H5M12 19l-7-7 7-7"/>', helpCircle: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>', users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c2.4.6 4 2.2 4 5.2"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M16 14h2"/>', refresh: '<path d="M20 11a8 8 0 0 0-14-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4l2-2M20 20v-5h-5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>', link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>', phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
    headset: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/><path d="M19 20c0 1.5-2 2-5 2"/>',
    inbox: '<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 3h6l1-3h5"/>', briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 13h18"/>',
    banknote: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 12h.01M18 12h.01"/>', flag: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>', zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0-5 5L3 18l3 3 6.7-6.7a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z"/>', tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>',
    star: '<path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/>', pin: '<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>', crosshair: '<circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="2"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', logout: '<path d="M9 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M16 8l4 4-4 4M20 12H9"/>', calculator: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4-2v-4z"/>', more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>', moreVertical: '<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>', sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"/>',
    car: '<path d="M5 16v-5l2-5h10l2 5v5"/><path d="M3 16h18v3H3zM7 13h.01M17 13h.01"/>', send: '<path d="m4 12 16-8-6 16-3-7z"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', building: '<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2"/>',
    hash: '<path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/>', home: '<path d="m3 11 9-8 9 8M5 10v10h14V10"/>',
    eyeOff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>',
    shieldLock: '<path d="M12 3 4 6v6c0 4.5 3.2 8 8 9 4.8-1 8-4.5 8-9V6z"/><rect x="9.5" y="11" width="5" height="4" rx="1"/><path d="M11 11V9.5a1 1 0 0 1 2 0V11"/>',
    filePlus: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="8" y1="22" x2="16" y2="22"/>',
    square: '<rect x="4" y="4" width="16" height="16" rx="2"/>',
    pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    fileEdit: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M11.5 18.2 17 12.7a1.4 1.4 0 0 0-2-2L9.5 16.2 8.7 19l2.8-.8z"/>'
  };
  TP.icon = (n, s) => `<svg class="svg" width="${s || 20}" height="${s || 20}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${I[n] || I.file}</svg>`;
  const icon = TP.icon;

  TP.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const esc = TP.esc;
  TP.num = (n) => Number(n).toLocaleString('en-IN');
  TP.initials = (n) => n.replace(/Dr\.|Adv\./g, '').trim().split(/\s+/).map(x => x[0]).join('').slice(0, 2).toUpperCase();
  TP.statusChip = (k) => { const s = TP.STATUS[k]; return `<span class="chip dot" style="--c:${TP.TONES[s.tone]}">${esc(s.label)}</span>`; };
  TP.claimStatusChip = (cOrKey) => {
    const c = cOrKey && typeof cOrKey === 'object' ? cOrKey : { status: cOrKey, n: 1 };
    const wf = TP.claimWorkflowStatusOf ? TP.claimWorkflowStatusOf(c) : { label: (TP.STATUS[c.status] && TP.STATUS[c.status].label) || 'In Progress', cls: 'st-in-progress' };
    const sub = TP.STATUS[c.status] ? TP.STATUS[c.status].label : '';
    const tip = sub && sub.toLowerCase() !== wf.label.toLowerCase() ? `${wf.label} · ${sub}` : wf.label;
    return `<span class="tp-status-badge ${wf.cls}" title="${esc(tip)}">${esc(wf.label)}</span>`;
  };
  TP.prioChip = (p) => `<span class="prio" style="--c:${TP.PRIORITY[p]}"><i></i>${p}</span>`;
  TP.slaChip = (c, slug) => { const s = TP.sla(c, slug); if (s.state === 'na') return '<span class="chip">—</span>'; return `<span class="chip" style="--c:${TP.SLA_COLOR[s.state]}">${s.label}</span>`; };
  TP.chip = (t, c) => `<span class="chip" style="--c:${c || '#64748b'}">${esc(t)}</span>`;

  /* ---------- toast ---------- */
  TP.toast = (msg, ic) => {
    let w = document.querySelector('.toast-wrap'); if (!w) { w = document.createElement('div'); w.className = 'toast-wrap'; document.body.appendChild(w); }
    const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = icon(ic || 'checkCircle', 18) + '<span>' + esc(msg) + '</span>'; w.appendChild(t);
    setTimeout(() => { t.style.transition = '.3s'; t.style.opacity = 0; setTimeout(() => t.remove(), 300); }, 2800);
  };

  /* ---------- overlays ---------- */
  function ensureOverlay() {
    if (document.getElementById('scrim')) return;
    document.body.insertAdjacentHTML('beforeend', '<div class="scrim" id="scrim"></div><aside class="drawer" id="drawer"></aside><div class="modal" id="modal"></div><div class="cmd" id="cmd"></div><div class="scrim sub-scrim" id="loc-scrim"></div><div class="modal sub-modal" id="loc-modal"></div><div id="tip"></div>');
    document.getElementById('scrim').addEventListener('click', TP.closeAll);
    document.getElementById('loc-scrim').addEventListener('click', TP.closeSubModal);
  }
  TP.openDrawer = (html) => { ensureOverlay(); document.getElementById('drawer').innerHTML = html; document.getElementById('drawer').classList.add('on'); document.getElementById('scrim').classList.add('on'); };
  TP.openModal = (html) => { ensureOverlay(); document.getElementById('modal').innerHTML = html; document.getElementById('modal').classList.add('on'); document.getElementById('scrim').classList.add('on'); };
  TP.openSubModal = (html, onClose) => { ensureOverlay(); TP._onSubModalClose = onClose || null; const m = document.getElementById('loc-modal'); m.innerHTML = html; m.classList.add('on'); document.getElementById('loc-scrim').classList.add('on'); };
  TP.closeSubModal = () => {
    const m = document.getElementById('loc-modal'), s = document.getElementById('loc-scrim');
    if (m) { m.classList.remove('on'); m.innerHTML = ''; }
    if (s) s.classList.remove('on');
    if (typeof TP._onSubModalClose === 'function') { const fn = TP._onSubModalClose; TP._onSubModalClose = null; fn(); }
  };
  TP.openCmd = (html) => { ensureOverlay(); const c = document.getElementById('cmd'); c.innerHTML = html; c.classList.add('on'); document.getElementById('scrim').classList.add('on'); };
  TP.closeAll = () => {
    if (TP._fnolVoiceRecognition) {
      try { TP._fnolVoiceRecognition.abort(); } catch (e) { }
      TP._fnolVoiceRecognition = null;
    }
    TP.closeSubModal();['drawer', 'modal', 'cmd'].forEach(i => { const e = document.getElementById(i); if (e) { e.classList.remove('on'); e.classList.remove('usearch-palette'); } }); const s = document.getElementById('scrim'); if (s) s.classList.remove('on');
  };
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const lm = document.getElementById('loc-modal');
    if (lm && lm.classList.contains('on')) TP.closeSubModal();
    else TP.closeAll();
  });
  ensureOverlayLater();
  function ensureOverlayLater() { if (document.body) ensureOverlay(); else document.addEventListener('DOMContentLoaded', ensureOverlay); }

  /* tooltip */
  document.addEventListener('mousemove', e => {
    const tip = document.getElementById('tip'); if (!tip) return;
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (!t) { tip.classList.remove('on'); return; }
    tip.textContent = t.getAttribute('data-tip'); tip.classList.add('on');
    tip.style.left = Math.min(e.clientX + 14, window.innerWidth - 270) + 'px'; tip.style.top = (e.clientY + 16) + 'px';
  });

  /* theme */
  TP.theme = () => { try { return localStorage.getItem('tp-theme') || 'light'; } catch (e) { return 'light'; } };
  TP.setTheme = (t) => { document.documentElement.setAttribute('data-theme', t); try { localStorage.setItem('tp-theme', t); } catch (e) { } };
  TP.setTheme(TP.theme());

  /* CSV export */
  TP.exportCSV = (claims, name, slug) => {
    const head = ['Claim ID', 'Claimant', 'Type', 'Loss', 'Status', 'Stage', 'Priority', 'Policy', 'Vehicle', 'City', 'Court', 'Reserve (Lakh)', 'SLA', 'Handler'];
    const rows = claims.map(c => [c.id, c.claimant, c.type, c.loss, TP.STATUS[c.status].label, c.stage, c.priority, c.policy, c.vehicle, c.city, c.court, c.reserve, TP.sla(c, slug).label, c.handler]);
    const csv = [head].concat(rows).map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = (name || 'claims') + '.csv'; document.body.appendChild(a); a.click(); a.remove();
  };

  /* ====================== SVG charts ====================== */
  const C = (TP.charts = {});
  const nice = (max) => { const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000]; const s = steps.find(x => max / x <= 4) || 2000; return { step: s, top: Math.ceil(max / s) * s || s }; };
  const uid = (() => { let i = 0; return () => 'c' + (++i); })();

  C.bar = (items) => {
    const W = 460, H = 175, L = 26, R = 10, T = 22, B = 28; const max = Math.max(...items.map(i => i.value), 1); const nc = nice(max);
    const iw = W - L - R, ih = H - T - B, band = iw / items.length, bw = Math.min(26, band * 0.58);
    let g = ''; for (let v = 0; v <= nc.top; v += nc.step) { const y = T + ih - (v / nc.top) * ih; g += `<line class="grid-l" x1="${L}" x2="${W - R}" y1="${y}" y2="${y}"/><text class="ax" x="${L - 6}" y="${y + 4}" text-anchor="end" style="font-size:9.5px">${v}</text>`; }
    items.forEach((it, i) => {
      const h = (it.value / nc.top) * ih, x = L + band * i + (band - bw) / 2, y = T + ih - h, r = Math.min(4, h);
      const displayLabel = it.short || (it.label === 'Investigation' ? 'Investig.' : it.label.length > 11 ? it.label.slice(0, 10) + '…' : it.label);
      g += `<path data-tip="${esc(it.label)}: ${TP.num(it.value)}" fill="${it.color}" d="M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + bw - r}Q${x + bw},${y} ${x + bw},${y + r}V${y + h}Z"/>`;
      g += `<text class="val" x="${x + bw / 2}" y="${y - 5}" text-anchor="middle" style="font-size:11px">${TP.num(it.value)}</text><text class="ax" x="${x + bw / 2}" y="${H - 8}" text-anchor="middle" style="font-size:9.5px;letter-spacing:-0.15px" data-tip="${esc(it.label)}: ${TP.num(it.value)}">${esc(displayLabel)}</text>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${g}</svg>`;
  };

  function arcs(items, cx, cy, R, r) {
    const tot = items.reduce((a, b) => a + b.value, 0) || 1; let a0 = -Math.PI / 2; let out = '';
    items.forEach(it => {
      const frac = it.value / tot; if (frac <= 0) return; const a1 = a0 + frac * Math.PI * 2 - (items.length > 1 ? (r ? .02 : 0) : 0), big = a1 - a0 > Math.PI ? 1 : 0;
      const p = (rad, a) => [cx + rad * Math.cos(a), cy + rad * Math.sin(a)];
      const [x0, y0] = p(R, a0), [x1, y1] = p(R, a1), [x2, y2] = p(r, a1), [x3, y3] = p(r, a0);
      const full = frac > .9999;
      const d = full ? (r ? `M${cx - R},${cy}A${R},${R} 0 1 1 ${cx + R},${cy}A${R},${R} 0 1 1 ${cx - R},${cy}Z M${cx - r},${cy}A${r},${r} 0 1 0 ${cx + r},${cy}A${r},${r} 0 1 0 ${cx - r},${cy}Z` : `M${cx - R},${cy}A${R},${R} 0 1 1 ${cx + R},${cy}A${R},${R} 0 1 1 ${cx - R},${cy}Z`)
        : r ? `M${x0},${y0}A${R},${R} 0 ${big} 1 ${x1},${y1}L${x2},${y2}A${r},${r} 0 ${big} 0 ${x3},${y3}Z` : `M${cx},${cy}L${x0},${y0}A${R},${R} 0 ${big} 1 ${x1},${y1}Z`;
      out += `<path d="${d}" fill="${it.color}" fill-rule="evenodd" data-tip="${esc(it.label)}: ${TP.num(it.value)} (${Math.round(frac * 100)}%)"/>`;
      a0 += frac * Math.PI * 2;
    });
    return out;
  }
  C.donutSvg = (items, center, sub, size) => {
    const s = size || 160;
    const R = s / 2 - 6, r = s / 2 - 28;
    return `<svg viewBox="0 0 ${s} ${s}" preserveAspectRatio="xMidYMid meet">${arcs(items, s / 2, s / 2, R, r)}<text class="ctr-big" x="${s / 2}" y="${sub ? s / 2 + 2 : s / 2 + 6}" text-anchor="middle">${center}</text>${sub ? `<text class="ctr-sm" x="${s / 2}" y="${s / 2 + 18}" text-anchor="middle">${sub}</text>` : ''}</svg>`;
  };
  C.legendRows = (items, pct) => { const tot = items.reduce((a, b) => a + b.value, 0) || 1; return items.map(i => `<div style="--c:${i.color}"><i></i>${esc(i.label)}<b>${pct ? Math.round(i.value / tot * 100) + '%' : TP.num(i.value)}</b></div>`).join(''); };
  C.pieLegend = (items, donut) => {
    const tot = items.reduce((a, b) => a + b.value, 0);
    return `<div style="display:flex;align-items:center;gap:14px;padding:4px 0 0;width:100%"><div style="width:clamp(115px,40%,155px);flex:none">${donut ? C.donutSvg(items, TP.num(tot), 'Total', 220) : `<svg viewBox="0 0 220 220">${arcs(items, 110, 110, 104, 0)}</svg>`}</div><div class="legend" style="gap:7px;min-width:0">${C.legendRows(items, true)}</div></div>`;
  };

  C.line = (labels, vals) => {
    const W = 560, H = 270, L = 46, R = 16, T = 18, B = 40; const max = Math.max(...vals, 1); const nc = nice(max * 1.02);
    const iw = W - L - R, ih = H - T - B; const id = uid();
    const pts = vals.map((v, i) => [L + 14 + (iw - 28) * (labels.length === 1 ? .5 : i / (labels.length - 1)), T + ih - (v / nc.top) * ih]);
    let g = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2563eb" stop-opacity=".22"/><stop offset="1" stop-color="#2563eb" stop-opacity=".02"/></linearGradient></defs>`;
    for (let v = 0; v <= nc.top; v += nc.step) { const y = T + ih - (v / nc.top) * ih; g += `<line class="grid-l" x1="${L}" x2="${W - R}" y1="${y}" y2="${y}"/><text class="ax" x="${L - 12}" y="${y + 5}" text-anchor="end">${v}</text>`; }
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2, k = .18; d += `C${p1[0] + (p2[0] - p0[0]) * k},${p1[1] + (p2[1] - p0[1]) * k} ${p2[0] - (p3[0] - p1[0]) * k},${p2[1] - (p3[1] - p1[1]) * k} ${p2[0]},${p2[1]}`; }
    g += `<path d="${d}L${pts[pts.length - 1][0]},${T + ih}L${pts[0][0]},${T + ih}Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="#2563eb" stroke-width="2.6" stroke-linecap="round"/>`;
    pts.forEach((p, i) => { g += `<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="var(--surface)" stroke="#2563eb" stroke-width="2.4" data-tip="${labels[i]}: ${TP.num(vals[i])} claims"/><text class="ax" x="${p[0]}" y="${H - 12}" text-anchor="middle">${labels[i]}</text>`; });
    return `<svg viewBox="0 0 ${W} ${H}">${g}</svg>`;
  };
  /* ---------- ABC-inspired Compact Summary, Accordion & Info Grid Helpers ---------- */
  TP.ui = {
    summaryBanner: (cols, opts) => {
      opts = opts || {};
      const itemsHtml = cols.map((col, idx) => {
        const div = idx > 0 ? '<div class="csb-div" aria-hidden="true"></div>' : '';
        if (col.html) return div + `<div class="csb-col ${col.cls || ''}">${col.html}</div>`;
        return div + `<div class="csb-col ${col.cls || ''}">
          ${col.label ? `<span class="csb-lbl">${esc(col.label)}</span>` : ''}
          <span class="csb-val">${col.raw ? col.value : esc(col.value || '—')}</span>
          ${col.sub ? `<span class="csb-sub">${col.rawSub ? col.sub : esc(col.sub)}</span>` : ''}
        </div>`;
      }).join('');
      return `<section class="csb ${opts.cls || ''}" ${opts.id ? `id="${esc(opts.id)}"` : ''}>${itemsHtml}</section>`;
    },

    accordion: ({ id, title, sub, icon: ic, badge, actions, open = true, body, cls = '' }) => {
      const collapsedCls = open ? '' : ' collapsed';
      return `
        <section class="acc-group${collapsedCls} ${cls}" ${id ? `id="${esc(id)}"` : ''}>
          <div class="acc-head" role="button" tabindex="0" aria-expanded="${open ? 'true' : 'false'}">
            <div class="acc-icon">${icon(ic || 'layers', 15)}</div>
            <div class="acc-head-text">
              <div class="acc-title">${esc(title)}</div>
              ${sub ? `<div class="acc-sub">${esc(sub)}</div>` : ''}
            </div>
            ${badge ? `<div class="acc-meta">${badge}</div>` : ''}
            ${actions ? `<div class="acc-actions" data-acc-stop="1">${actions}</div>` : ''}
            <span class="acc-chevron" aria-hidden="true">${icon('chevronDown', 15)}</span>
          </div>
          <div class="acc-body">${body || ''}</div>
        </section>`;
    },

    subSection: (title, body, actionHtml) => `
      <div class="sub-sec">
        <div class="sub-sec-title">
          <span class="sst-text">${esc(title)}</span>
          <span class="sst-rule" aria-hidden="true"></span>
          ${actionHtml ? `<div class="sst-actions">${actionHtml}</div>` : ''}
        </div>
        ${body}
      </div>`,

    infoGrid: (rows, cols) => {
      const colCls = cols === 5 ? 'info-grid-5' : cols === 3 ? 'info-grid-3' : cols === 2 ? 'info-grid-2' : 'info-grid-4';
      return `<div class="info-grid ${colCls}">${rows.map(([k, v, span]) => `
        <div class="info-field"${span ? ` style="grid-column:span ${span}"` : ''}>
          <span class="info-lbl">${esc(k)}</span>
          <span class="info-val">${v == null || v === '' ? '<span class="muted">—</span>' : v}</span>
        </div>`).join('')}</div>`;
    }
  };

  /* Global delegated accordion expand/collapse handler */
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-acc-stop], button, a, input, select, textarea, label')) {
      const head = e.target.closest('.acc-head');
      if (head && !e.target.closest('[data-acc-stop]')) {
        // If clicked directly on a non-interactive element or the head itself, continue; if clicked on a nested button/a, ignore
        if (e.target.closest('button, a, input, select, textarea')) return;
      } else if (e.target.closest('[data-acc-stop]') || (head && e.target.closest('button, a, input, select, textarea'))) {
        return;
      }
    }
    const head = e.target.closest('.acc-head');
    if (!head) return;
    const grp = head.closest('.acc-group');
    if (!grp) return;
    const isCollapsed = grp.classList.toggle('collapsed');
    head.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const head = e.target.closest && e.target.closest('.acc-head');
    if (!head || e.target !== head) return;
    e.preventDefault();
    const grp = head.closest('.acc-group');
    if (!grp) return;
    const isCollapsed = grp.classList.toggle('collapsed');
    head.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
  });

})();
