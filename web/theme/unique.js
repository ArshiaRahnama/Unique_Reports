(function () {
  'use strict';
  var KEY = 'unique_theme_v2';
  var OLD = 'unique_theme_v1';
  function T(s) { return (typeof _t === 'function') ? _t(s) : s; }

  var DEFAULTS = {
    theme: 'obsidian', accent: 'gold', custom: '#E8B84A', bg: 'aurora', glow: 'soft',
    radius: 'soft', density: 'comfortable', glass: 'on', motion: 'on',
    font: 'md', size: 'standard', rail: 'full', bubble: 'gradient', time: 'on',
    sound: 'off', volume: '60', keys: 'on'
  };
  var ATTR = { theme: 'data-uq-theme', accent: 'data-uq-accent', bg: 'data-uq-bg', glow: 'data-uq-glow', radius: 'data-uq-radius',
    density: 'data-uq-density', glass: 'data-uq-glass', motion: 'data-uq-motion', font: 'data-uq-font', size: 'data-uq-size',
    rail: 'data-uq-rail', bubble: 'data-uq-bubble', time: 'data-uq-time' };
  var THEMES = [
    ['obsidian', 'Obsidian', 'linear-gradient(160deg,#171A24,#07080C)'],
    ['midnight', 'Midnight', 'linear-gradient(160deg,#16224A,#060A18)'],
    ['graphite', 'Graphite', 'linear-gradient(160deg,#1C1C20,#000)'],
    ['plum',     'Plum',     'linear-gradient(160deg,#2C1A4A,#0A0612)']
  ];
  var ACCENTS = [
    ['gold', '#E8B84A', 'Gold'], ['ice', '#5AA7FF', 'Ice'], ['emerald', '#2FD48C', 'Emerald'],
    ['violet', '#A78BFA', 'Violet'], ['rose', '#FF6B8B', 'Rose'], ['ember', '#FF8A3D', 'Ember']
  ];
  var SEGS = {
    look: [
      { k: 'bg', t: 'Background', o: [['aurora', 'Aurora'], ['grid', 'Grid'], ['plain', 'Plain']] },
      { k: 'glow', t: 'Glow', o: [['off', 'Off'], ['soft', 'Soft'], ['strong', 'Strong']] },
      { k: 'radius', t: 'Corners', o: [['sharp', 'Sharp'], ['soft', 'Soft'], ['round', 'Round']] },
      { k: 'glass', t: 'Glass blur', o: [['on', 'On'], ['off', 'Off (faster)']] }
    ],
    layout: [
      { k: 'size', t: 'Panel size', o: [['compact', 'Compact'], ['standard', 'Standard'], ['large', 'Large']] },
      { k: 'density', t: 'Density', o: [['compact', 'Compact'], ['comfortable', 'Comfort'], ['spacious', 'Spacious']] },
      { k: 'font', t: 'Text size', o: [['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']] },
      { k: 'rail', t: 'Navigation', o: [['full', 'Icons + labels'], ['icons', 'Icons only']] },
      { k: 'bubble', t: 'Chat bubbles', o: [['gradient', 'Gradient'], ['soft', 'Soft'], ['outline', 'Outline']] }
    ]
  };
  var SWITCHES = [
    { k: 'motion', t: 'Animations', d: 'Smooth transitions and the drifting background.' },
    { k: 'time', t: 'Message times', d: 'Show the time next to each chat message.' },
    { k: 'sound', t: 'Sound on new messages', d: 'A short chime for new reports and replies.' },
    { k: 'keys', t: 'Keyboard shortcuts', d: 'J / K, /, number keys and ? for help.' }
  ];

  var user = {}, server = {}, prefs = {};
  function loadUser() {
    var p = {};
    try { p = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { p = null; }
    if (!p) {
      try { p = JSON.parse(localStorage.getItem(OLD) || '{}') || {}; } catch (e) { p = {}; }
    }
    var out = {}, k;
    for (k in p) if (k in DEFAULTS) out[k] = String(p[k]);
    return out;
  }
  function saveUser() { try { localStorage.setItem(KEY, JSON.stringify(user)); } catch (e) {} }
  function merge() { var k; prefs = {}; for (k in DEFAULTS) prefs[k] = user[k] || server[k] || DEFAULTS[k]; }

  function hexRgb(h) {
    h = String(h || '').replace('#', '');
    if (h.length === 3) h = h.replace(/(.)/g, '$1$1');
    var n = parseInt(h, 16);
    return isNaN(n) || h.length !== 6 ? null : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function lighten(c, a) { return c.map(function (v) { return Math.round(v + (255 - v) * a); }); }
  function applyCustom(root) {
    var props = ['--accent', '--accent-2', '--accent-rgb', '--accent-2-rgb', '--uq-ink'];
    if (prefs.accent !== 'custom') { props.forEach(function (p) { root.style.removeProperty(p); }); return; }
    var c = hexRgb(prefs.custom) || [232, 184, 74], l = lighten(c, .38);
    var lum = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
    root.style.setProperty('--accent', 'rgb(' + c.join(',') + ')');
    root.style.setProperty('--accent-2', 'rgb(' + l.join(',') + ')');
    root.style.setProperty('--accent-rgb', c.join(','));
    root.style.setProperty('--accent-2-rgb', l.join(','));
    root.style.setProperty('--uq-ink', lum > .55 ? '#151006' : '#FFFFFF');
  }
  function apply() {
    var root = document.documentElement, k;
    for (k in ATTR) root.setAttribute(ATTR[k], prefs[k]);
    applyCustom(root);
    try { window.dispatchEvent(new Event('uq-theme')); } catch (e) {}
  }

  user = loadUser(); merge(); apply();
  window.addEventListener('storage', function (e) {
    if (e.key === KEY) { user = loadUser(); merge(); apply(); if (modal) paint(); }
  });

  var modal = null, helpEl = null, allow = true;
  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }

  function paint() {
    if (!modal) return;
    modal.querySelectorAll('[data-k]').forEach(function (b) {
      var on = prefs[b.getAttribute('data-k')] === b.getAttribute('data-v');
      if (b.hasAttribute('aria-checked')) b.setAttribute('aria-checked', String(prefs[b.getAttribute('data-k')] === 'on'));
      else b.setAttribute('aria-pressed', String(on));
    });
    var ci = modal.querySelector('#uqCustom'); if (ci) ci.value = prefs.custom;
    var vr = modal.querySelector('#uqVol'); if (vr) { vr.value = prefs.volume; modal.querySelector('#uqVolOut').textContent = prefs.volume + '%'; }
  }
  function set(k, v) { user[k] = String(v); saveUser(); merge(); apply(); paint(); }
  function resetAll() { user = {}; saveUser(); merge(); apply(); paint(); }

  function build() {
    var back = el('div', 'uq-set-back'), box = el('div', 'uq-set');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', T('Appearance'));
    var h = '<div class="uq-set__head"><h3>' + T('Appearance') + '</h3><p class="sub">' + T('Saved on this device and shared by every Unique panel.') + '</p></div>' +
      '<div class="uq-set__nav" role="tablist">';
    [['look', 'Look'], ['layout', 'Layout'], ['behavior', 'Behavior'], ['data', 'Backup']].forEach(function (t, i) {
      h += '<button type="button" role="tab" data-tab="' + t[0] + '" aria-selected="' + (i === 0) + '">' + T(t[1]) + '</button>';
    });
    h += '</div>';

    h += '<div class="uq-set__pane is-on" data-pane="look"><div class="row wide"><label>' + T('Theme') + '</label><div class="uq-themes">';
    THEMES.forEach(function (t) { h += '<button type="button" class="uq-theme" style="--prev:' + t[2] + '" data-k="theme" data-v="' + t[0] + '" aria-pressed="false"><i></i><span>' + T(t[1]) + '</span></button>'; });
    h += '</div></div><div class="row wide"><label>' + T('Accent') + '</label><div class="uq-sw">';
    ACCENTS.forEach(function (a) { h += '<button type="button" style="--c:' + a[1] + '" data-k="accent" data-v="' + a[0] + '" title="' + T(a[2]) + '" aria-label="' + T(a[2]) + '" aria-pressed="false"></button>'; });
    h += '<label class="uq-custom"><input type="color" id="uqCustom" aria-label="' + T('Custom color') + '"><span>' + T('Custom') + '</span></label></div></div><div class="uq-set__cols">';
    SEGS.look.forEach(function (g) { h += seg(g); });
    h += '</div></div>';

    h += '<div class="uq-set__pane" data-pane="layout"><div class="uq-set__cols">';
    SEGS.layout.forEach(function (g) { h += seg(g); });
    h += '</div></div>';

    h += '<div class="uq-set__pane" data-pane="behavior">';
    SWITCHES.forEach(function (s) {
      h += '<div class="uq-switch"><div>' + T(s.t) + '<small>' + T(s.d) + '</small></div><button type="button" role="switch" data-k="' + s.k + '" data-v="on" aria-checked="false" aria-label="' + T(s.t) + '"></button></div>';
    });
    h += '<div class="row" style="margin-top:14px"><label>' + T('Sound volume') + '</label><div class="uq-range"><input type="range" id="uqVol" min="5" max="100" step="5"><output id="uqVolOut"></output>' +
         '<button type="button" class="uq-io-test" id="uqTest" style="padding:6px 12px;border-radius:9px;border:1px solid var(--uq-line-2);font-size:12px;font-weight:700">' + T('Test') + '</button></div></div></div>';

    h += '<div class="uq-set__pane" data-pane="data"><p class="sub" style="margin:0 0 4px;color:var(--uq-muted);font-size:12px">' + T('Copy your settings to another device, or paste a shared preset.') + '</p>' +
         '<div class="uq-io"><button type="button" id="uqExport">' + T('Export') + '</button><button type="button" id="uqImport">' + T('Import') + '</button></div>' +
         '<textarea id="uqIO" spellcheck="false" aria-label="JSON"></textarea></div>';

    h += '<div class="foot"><span>Unique Reports · by Arshia Rahnama</span><div style="display:flex;gap:8px"><button type="button" id="uqReset">' + T('Reset') + '</button><button type="button" class="pri" id="uqDone">' + T('Done') + '</button></div></div>';
    box.innerHTML = h; back.appendChild(box); document.body.appendChild(back);

    box.addEventListener('click', function (e) {
      var t = e.target.closest('[data-tab]');
      if (t) {
        box.querySelectorAll('[data-tab]').forEach(function (x) { x.setAttribute('aria-selected', String(x === t)); });
        box.querySelectorAll('[data-pane]').forEach(function (p) { p.classList.toggle('is-on', p.getAttribute('data-pane') === t.getAttribute('data-tab')); });
        return;
      }
      var b = e.target.closest('[data-k]');
      if (!b) return;
      if (b.hasAttribute('aria-checked')) set(b.getAttribute('data-k'), prefs[b.getAttribute('data-k')] === 'on' ? 'off' : 'on');
      else set(b.getAttribute('data-k'), b.getAttribute('data-v'));
    });
    box.querySelector('#uqCustom').addEventListener('input', function (e) { user.custom = e.target.value; user.accent = 'custom'; saveUser(); merge(); apply(); paint(); });
    box.querySelector('#uqVol').addEventListener('input', function (e) { set('volume', e.target.value); });
    box.querySelector('#uqTest').onclick = function () { chime(true); };
    box.querySelector('#uqExport').onclick = function () { box.querySelector('#uqIO').value = JSON.stringify(prefs); box.querySelector('#uqIO').select(); };
    box.querySelector('#uqImport').onclick = function () {
      try {
        var p = JSON.parse(box.querySelector('#uqIO').value), k;
        for (k in p) if (k in DEFAULTS) user[k] = String(p[k]);
        saveUser(); merge(); apply(); paint();
      } catch (err) { box.querySelector('#uqIO').value = ''; }
    };
    box.querySelector('#uqReset').onclick = resetAll;
    box.querySelector('#uqDone').onclick = close;
    back.addEventListener('mousedown', function (e) { if (e.target === back) close(); });
    modal = back; paint();
  }
  function seg(g) {
    var h = '<div class="row"><label>' + T(g.t) + '</label><div class="uq-seg">';
    g.o.forEach(function (o) { h += '<button type="button" data-k="' + g.k + '" data-v="' + o[0] + '" aria-pressed="false">' + T(o[1]) + '</button>'; });
    return h + '</div></div>';
  }
  function open() { if (!allow) return; closeHelp(); if (!modal) build(); paint(); modal.classList.add('open'); var f = modal.querySelector('[aria-pressed=true]'); if (f) f.focus(); }
  function close() { if (modal) modal.classList.remove('open'); }
  function isOpen() { return modal && modal.classList.contains('open'); }

  function help() {
    if (helpEl) { helpEl.classList.add('open'); return; }
    var rows = [['/', 'Search'], ['J / K', 'Next / previous report'], ['Enter', 'Accept or open the report'], ['1 – 6', 'Switch section'], ['Alt + T', 'Appearance'], ['Esc', 'Close']];
    var back = el('div', 'uq-set-back'), box = el('div', 'uq-set uq-help');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', T('Keyboard shortcuts'));
    var h = '<div class="uq-set__head"><h3>' + T('Keyboard shortcuts') + '</h3></div><div class="uq-set__pane"><div class="uq-keys">';
    rows.forEach(function (r) { h += '<div>' + T(r[1]) + '<span>' + r[0].split(' ').map(function (k) { return k === '/' || k === '–' || k === '+' ? '<small>' + k + '</small>' : '<kbd>' + k + '</kbd>'; }).join('') + '</span></div>'; });
    h += '</div></div><div class="foot"><span></span><button type="button" class="pri" id="uqHelpDone">' + T('Done') + '</button></div>';
    box.innerHTML = h; back.appendChild(box); document.body.appendChild(back);
    box.querySelector('#uqHelpDone').onclick = closeHelp;
    back.addEventListener('mousedown', function (e) { if (e.target === back) closeHelp(); });
    helpEl = back; helpEl.classList.add('open');
  }
  function closeHelp() { if (helpEl) helpEl.classList.remove('open'); }
  function helpOpen() { return helpEl && helpEl.classList.contains('open'); }

  var ctx = null;
  function chime(force) {
    if (!force && prefs.sound !== 'on') return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      var vol = (parseInt(prefs.volume, 10) || 60) / 100 * 0.18, t = ctx.currentTime;
      [[880, 0], [1320, 0.11]].forEach(function (n) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = n[0];
        g.gain.setValueAtTime(0, t + n[1]); g.gain.linearRampToValueAtTime(vol, t + n[1] + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + n[1] + 0.28);
        o.connect(g); g.connect(ctx.destination); o.start(t + n[1]); o.stop(t + n[1] + 0.3);
      });
    } catch (e) {}
  }
  var isReport = function () { return !!document.getElementById('adminPanel'); };
  window.addEventListener('message', function (ev) {
    var d = ev.data || {};
    if (!isReport() || !d._uniqueReport) return;
    if (d.ureport === 'ping' || d.ureport === 'refreshChat') chime();
  });

  function visible(sel) { var n = document.querySelector(sel); return n && !n.classList.contains('hidden') ? n : null; }
  function typing(t) { return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable); }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && (isOpen() || helpOpen())) { e.stopImmediatePropagation(); e.preventDefault(); close(); closeHelp(); return; }
    if (e.altKey && (e.key === 't' || e.key === 'T')) { e.preventDefault(); isOpen() ? close() : open(); return; }
    if (!isReport() || prefs.keys !== 'on' || e.ctrlKey || e.metaKey || e.altKey || typing(e.target) || isOpen() || helpOpen()) return;
    var panel = visible('#adminPanel') || visible('#userPanel');
    if (!panel) return;
    var k = e.key;
    if (k === '?') { e.preventDefault(); help(); }
    else if (k === '/') { var s = panel.querySelector('.search'); if (s) { e.preventDefault(); s.focus(); } }
    else if (k === 'j' || k === 'k' || k === 'J' || k === 'K') {
      var rows = Array.prototype.slice.call(panel.querySelectorAll('.tk')); if (!rows.length) return;
      var i = rows.findIndex(function (r) { return r.classList.contains('is-sel'); });
      i = (k.toLowerCase() === 'j') ? Math.min(rows.length - 1, i + 1) : Math.max(0, i < 0 ? 0 : i - 1);
      rows[i].click();
      var again = panel.querySelectorAll('.tk')[i]; if (again) again.scrollIntoView({ block: 'nearest' });
    }
    else if (k === 'Enter') { var b = panel.querySelector('[data-do="accept"]') || panel.querySelector('[data-do="open"]'); if (b) { e.preventDefault(); b.click(); } }
    else if (/^[1-9]$/.test(k)) { var tabs = Array.prototype.filter.call(panel.querySelectorAll('.tab'), function (t) { return !t.hidden; }); if (tabs[+k - 1]) tabs[+k - 1].click(); }
  }, true);
  document.addEventListener('click', function (e) { if (e.target.closest('[data-uq-help]')) help(); });

  var GEAR = '<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg>';
  function gear() {
    var b = el('button', 'uq-gear iconbtn icon-btn', GEAR);
    b.type = 'button'; b.title = T('Appearance') + ' (Alt+T)'; b.setAttribute('aria-label', T('Appearance'));
    b.addEventListener('click', function (e) { e.stopPropagation(); open(); });
    return b;
  }
  function inject() {
    if (!allow) { document.querySelectorAll('.uq-gear').forEach(function (g) { g.remove(); }); return; }
    var ha = document.querySelector('.header-actions');
    if (ha && !ha.querySelector('.uq-gear')) ha.insertBefore(gear(), ha.querySelector('.close-button'));
    var ta = document.querySelector('.topbar-actions');
    if (ta && !ta.querySelector('.uq-gear')) ta.insertBefore(gear(), ta.querySelector('#btnClose'));
    ['userClose', 'adminClose'].forEach(function (id) {
      var c = document.getElementById(id);
      if (c && !c.parentNode.querySelector('.uq-gear')) c.parentNode.insertBefore(gear(), c);
    });
  }
  function boot() { inject(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.UniqueTheme = {
    open: open, close: close, set: set,
    get: function () { return JSON.parse(JSON.stringify(prefs)); },
    configure: function (ui) {
      if (!ui || typeof ui !== 'object') return;
      var k; server = {};
      for (k in DEFAULTS) if (ui[k] != null && ui[k] !== '') server[k] = String(ui[k]);
      if (ui.accentColor) { server.accent = 'custom'; server.custom = String(ui.accentColor); }
      allow = ui.allowCustomize !== false;
      merge(); apply(); inject(); if (modal) paint();
    }
  };
})();
