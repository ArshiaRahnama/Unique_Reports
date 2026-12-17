'use strict';

var __i18n = { dir: 'ltr', strings: {} };
function _t(s) { var d = __i18n.strings; return Object.prototype.hasOwnProperty.call(d, s) ? d[s] : s; }
function _tf(s) {
  var a = Array.prototype.slice.call(arguments, 1);
  return _t(s).replace(/\{(\d+)\}/g, function (m, i) { return a[i] === undefined ? '' : a[i]; });
}
function __applyStatic() {
  document.querySelectorAll('[data-i18n]').forEach(function (el) {
    if (!el.dataset.i18nKey) el.dataset.i18nKey = el.textContent;
    el.textContent = _t(el.dataset.i18nKey);
  });
  ['title', 'placeholder', 'aria-label'].forEach(function (a) {
    var k = 'data-i18n-' + a;
    document.querySelectorAll('[' + k + ']').forEach(function (el) { el.setAttribute(a, _t(el.getAttribute(k))); });
  });
}
function __setLocale(l) {
  if (!l || !l.strings) return;
  __i18n = { dir: l.dir || 'ltr', strings: l.strings };
  var r = document.documentElement;
  r.setAttribute('dir', __i18n.dir);
  r.setAttribute('lang', l.lang || 'en');
  __applyStatic();
}


const RES = (typeof GetParentResourceName === 'function') ? GetParentResourceName() : 'Unique_Reports';

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

function esc(v) {
  if (v === null || v === undefined) return '';
  return String(v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function uiConfirm(message) {
  return new Promise(resolve => {
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);font-family:inherit';
    ov.innerHTML = `
      <div style="min-width:320px;max-width:420px;background:#161b27;color:#e6e9f0;border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:18px 20px;box-shadow:0 20px 60px rgba(0,0,0,.6)">
        <div style="font-size:14px;line-height:1.9;margin-bottom:16px">${esc(message)}</div>
        <div style="display:flex;gap:8px;justify-content:flex-start">
          <button data-ok style="padding:7px 18px;border-radius:8px;border:0;cursor:pointer;background:#e5484d;color:#fff;font-family:inherit">${_t("Confirm")}</button>
          <button data-no style="padding:7px 18px;border-radius:8px;border:1px solid rgba(255,255,255,.18);cursor:pointer;background:transparent;color:inherit;font-family:inherit">${_t("Cancel")}</button>
        </div>
      </div>`;
    const done = v => { document.removeEventListener('keydown', onKey, true); ov.remove(); resolve(v); };
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } else if (e.key === 'Enter') { e.stopPropagation(); done(true); } };
    ov.querySelector('[data-ok]').onclick = () => done(true);
    ov.querySelector('[data-no]').onclick = () => done(false);
    ov.addEventListener('click', e => { if (e.target === ov) done(false); });
    document.addEventListener('keydown', onKey, true);
    document.body.appendChild(ov);
    ov.querySelector('[data-ok]').focus();
  });
}

async function nui(name, data = {}) {
  try {
    const res = await fetch(`https://${RES}/${name}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify(data),
    });
    return await res.json();
  } catch (e) {
    return { r: false, msg: _t("Could not reach the server.") };
  }
}

function toast(msg, kind) {
  const host = $('#toastHost');
  const el = document.createElement('div');
  el.className = 'toast' + (kind ? ` toast--${kind}` : '');
  el.textContent = msg;
  host.appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

function ago(seconds) {
  seconds = Number(seconds) || 0;
  if (seconds < 60)    return _tf('{0} sec', seconds);
  if (seconds < 3600)  return _tf('{0} min', Math.floor(seconds / 60));
  if (seconds < 86400) return _tf('{0} h', Math.floor(seconds / 3600));
  return _tf('{0} d', Math.floor(seconds / 86400));
}

function clock(ts) {
  if (!ts) return '';
  const d = new Date(Number(ts) * 1000);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const len = (s) => Array.from(String(s || '')).length;

const SKEL = Array.from({length:6}).map(()=>
  '<div class="skel-row"><div class="skel"></div><div class="skel"></div></div>').join('');

const S = {
  cfg: { categories: [], priorities: {}, limits: {}, server: 'Unique RP', site: 'arshiahub.ir' },
  userView:  'ticket',
  adminView: 'queue',
  compose:   { category: null },
  tickets:   [],
  selected:  null,
  active:    null,
  mine:      null,
  filter:    'all',
  sort:      'priority',
  search:    '',
  auditKind: 'all',
  auditQ:    '',
  rating:    { id: null, value: 0 },
  lastMsgCount: { user: 0, admin: 0 },
};

const catOf   = (k) => S.cfg.categories.find(c => c.key === k);
const catName = (k) => (catOf(k) || {}).label || k || '—';
const catIcon = (k) => (catOf(k) || {}).icon  || 'fa-circle-question';

const priOf = (p) => {
  const P = S.cfg.priorities;
  const fallback = { label: '—', color: '#7c8698' };
  if (!P) return fallback;
  const hit = Array.isArray(P) ? P[Number(p) - 1] : P[p];
  return hit || (Array.isArray(P) ? P[0] : P[1]) || fallback;
};

function showStage(id) {
  ['#userPanel', '#adminPanel', '#ratePanel'].forEach(sel => {
    const el = $(sel);
    const on = sel === id;
    el.classList.toggle('hidden', !on);
    el.setAttribute('aria-hidden', String(!on));
  });
}

function hideAll() {
  ['#userPanel', '#adminPanel', '#ratePanel'].forEach(sel => {
    $(sel).classList.add('hidden');
    $(sel).setAttribute('aria-hidden', 'true');
  });
}

function applyConfig(cfg) {
  if (!cfg) return;
  S.cfg = Object.assign(S.cfg, cfg);

  nui('macros').then(r => { if (r && r.r && Array.isArray(r.data) && r.data.length) S.cfg.canned = r.data; });
  $('#brandNameUser').textContent  = S.cfg.server;
  $('#brandNameAdmin').textContent = S.cfg.server;
  const auditTab = $('#tabAudit');
  if (auditTab) auditTab.hidden = !S.cfg.audit;
  if (window.UniqueTheme) window.UniqueTheme.configure(S.cfg.ui);
  $$('#siteLinkUser span, #siteLinkAdmin span').forEach(el => { el.textContent = S.cfg.site; });
}

const HEADS = {
  user: {
    compose: ['Report a player', 'Describe what happened. Coordinates and ping are attached automatically.'],
    mine:    ['My report', 'Chat with the admin who is handling your report.'],
    ticket:  ['New ticket', 'Open a general ticket for the staff team.'],
    board:   ['Top admins', 'The staff members who handled the most reports.'],
  },
  admin: {
    queue:   ['Report queue', ''],
    active:  ['Active case', 'The report you are handling right now.'],
    stats:   ['Statistics', 'Queue health, satisfaction and the staff leaderboard.'],
    archive: ['Archive', 'Closed and archived reports.'],
    audit:   ['Activity log', 'Everything that happened to reports, newest first.'],
    tickets: ['Ticket desk', 'General tickets from players.'],
  },
};
function setHead(side, view, sub) {
  const h = (HEADS[side] || {})[view]; if (!h) return;
  const t = $('#' + side + 'Title'), s = $('#' + side + 'Sub');
  if (t) t.textContent = _t(h[0]);
  if (s) s.textContent = sub != null ? sub : (h[1] ? _t(h[1]) : (S.cfg.server || ''));
}

function renderUser() {
  const body = $('#userBody');
  setHead('user', S.userView);
  $$('#userPanel .tab').forEach(t => t.classList.toggle('is-on', t.dataset.view === S.userView));

  if (S.userView === 'compose') return renderCompose(body);
  if (S.userView === 'mine')    return renderMine(body);
  if (S.userView === 'board')   return renderBoard(body);
  if (S.userView === 'ticket')  return renderTicketCompose(body);
}

function renderCompose(body) {
  const L = S.cfg.limits || {};
  body.className = 'body scroller';
  body.innerHTML = `
    <div class="compose-wrap">
    <form class="compose" id="composeForm" novalidate>
      <p class="compose__lede">
        ${_t("The more precisely you write, the faster it gets handled. Include time, place and the IDs of everyone involved.")}
        ${_t("You cannot create a new report until this one is closed.")}
      </p>

      <div class="field">
        <label class="field__label" for="cTitle">${_t("Title")}</label>
        <input class="input" id="cTitle" maxlength="${esc(L.titleMax || 64)}"
               placeholder="${_t("e.g. A player shot me for no reason")}" autocomplete="off">
        <div class="counter" id="cTitleCount">0 / ${esc(L.titleMax || 64)}</div>
      </div>

      <div class="field">
        <span class="field__label">${_t("Subject")}</span>
        <div class="cats" id="cCats">
          ${S.cfg.categories.map(c => `
            <button type="button" class="cat" data-key="${esc(c.key)}">
              <i class="fa-solid ${esc(c.icon)}"></i><span>${esc(c.label)}</span>
            </button>`).join('')}
        </div>
      </div>

      <div class="field">
        <label class="field__label" for="cTarget">${_t("Reported player ID")} <b>(${_t("optional")})</b></label>
        <input class="input" id="cTarget" type="number" min="1" inputmode="numeric"
               placeholder="${_t("If this report is about a specific player, enter their ID")}" autocomplete="off">
      </div>

      <div class="field">
        <label class="field__label" for="cInfo">${_t("Description")}</label>
        <textarea class="textarea" id="cInfo" maxlength="${esc(L.infoMax || 1000)}"
                  placeholder="${_t("What happened? When and where? What was the other player's ID?")}"></textarea>
        <div class="counter" id="cInfoCount">0 / ${esc(L.infoMax || 1000)}</div>
      </div>

      <button class="btn btn--go" id="cSend" type="submit">
        <i class="fa-solid fa-paper-plane"></i> ${_t("Submit report")}
      </button>
    </form>
    <aside class="tips">
      <div class="tipcard">
        <h4><i class="fa-solid fa-lightbulb"></i> ${_t("A good report")}</h4>
        <ul>
          <li>${_t("Write a short, precise title; the main point in one sentence.")}</li>
          <li>${_t("Mention the approximate time, place and IDs of the people involved.")}</li>
          <li>${_t("If you have a clip or evidence, say so in the description.")}</li>
          <li>${_t("Pick the right category so it reaches the right admin faster.")}</li>
        </ul>
      </div>
      <div class="tipcard">
        <h4><i class="fa-solid fa-clock"></i> ${_t("After submitting")}</h4>
        <ul>
          <li>${_t("Your report enters the queue and the first free admin accepts it.")}</li>
          <li>${_t("From the \"My report\" tab you can chat with the admin.")}</li>
          <li>${_t("At the end you can rate how the admin handled it.")}</li>
        </ul>
      </div>
      <div class="tipcard tipcard--warn">
        <h4><i class="fa-solid fa-triangle-exclamation"></i> ${_t("Reminder")}</h4>
        <ul>
          <li>${_t("False or duplicate reports are punished.")}</li>
          <li>${_t("You cannot create a new report until your previous one is closed.")}</li>
        </ul>
      </div>
    </aside>
    </div>`;

  $$('#cCats .cat').forEach(btn => {
    btn.classList.toggle('is-on', btn.dataset.key === S.compose.category);
    btn.addEventListener('click', () => {
      S.compose.category = btn.dataset.key;
      $$('#cCats .cat').forEach(b => b.classList.toggle('is-on', b === btn));
    });
  });

  const bind = (inputId, countId, min, max) => {
    const inp = $(`#${inputId}`), out = $(`#${countId}`);
    const upd = () => {
      const n = len(inp.value);
      out.textContent = `${n} / ${max}`;
      const bad = n > 0 && n < min;
      out.classList.toggle('is-bad', bad || n > max);
      inp.classList.toggle('is-bad', n > max);
    };
    inp.addEventListener('input', upd);
    upd();
  };
  bind('cTitle', 'cTitleCount', L.titleMin || 5,  L.titleMax || 64);
  bind('cInfo',  'cInfoCount',  L.infoMin  || 15, L.infoMax  || 1000);

  $('#composeForm').addEventListener('submit', submitReport);
}

async function submitReport(ev) {
  ev.preventDefault();
  const L = S.cfg.limits || {};
  const title = $('#cTitle').value.trim();
  const info  = $('#cInfo').value.trim();
  const targetRaw = $('#cTarget').value.trim();
  const targetId = targetRaw ? Number(targetRaw) : undefined;

  const fail = (el, msg) => {
    el.classList.add('is-bad');
    setTimeout(() => el.classList.remove('is-bad'), 1200);
    toast(msg, 'bad');
  };

  if (len(title) < (L.titleMin || 5))  return fail($('#cTitle'), _tf('Title must be at least {0} characters.', L.titleMin || 5));
  if (!S.compose.category)             return toast(_t("Choose a category."), 'bad');
  if (len(info) < (L.infoMin || 15))   return fail($('#cInfo'), _tf('Description must be at least {0} characters.', L.infoMin || 15));
  if (targetRaw && (!Number.isInteger(targetId) || targetId < 1)) return fail($('#cTarget'), _t("The ID must be a whole number."));

  const btn = $('#cSend');
  btn.disabled = true;
  btn.innerHTML = ('<i class="fa-solid fa-circle-notch fa-spin"></i> ' + _t("Sending"));

  const res = await nui('create', { title, info, category: S.compose.category, targetId });

  btn.disabled = false;
  btn.innerHTML = ('<i class="fa-solid fa-paper-plane"></i> ' + _t("Submit report"));

  if (res && res.r) {
    toast(res.msg || _t("Report submitted."), 'ok');
    S.compose.category = null;
    S.userView = 'mine';
    renderUser();
  } else {
    toast((res && res.msg) || _t("Could not submit the report."), 'bad');
  }
}

async function renderTicketCompose(body) {
  body.className = 'body scroller';

  if (!S.ticketCfg) {
    body.innerHTML = `<div class="empty"><i class="fa-solid fa-circle-notch fa-spin"></i></div>`;
    const res = await nui('ticket:config');
    if (!res || !res.r) {
      body.innerHTML = `<div class="empty"><i class="fa-solid fa-triangle-exclamation"></i>
        <h3>${_t("Ticket system is not available")}</h3><p>${_t("Try again in a moment.")}</p></div>`;
      return;
    }
    S.ticketCfg = res;
  }
  if (S.userView !== 'ticket') return;

  const cats = S.ticketCfg.categories || [];
  const prios = S.ticketCfg.priorities || [];
  if (!S.ticketCompose) S.ticketCompose = { category: cats[0] && cats[0].id, priority: 2 };

  body.innerHTML = `
    <form class="compose" id="ticketComposeForm" novalidate>
      <p class="compose__lede">
        ${_t("This section is for general topics (questions, billing problems, bugs, punishment appeals...) - not for reporting a specific player.")}
        ${_t("To report a player, use the \"Report player\" tab (or the /report command).")}
      </p>

      <div class="field">
        <label class="field__label" for="tTitle">${_t("Title")}</label>
        <input class="input" id="tTitle" maxlength="120" placeholder="${_t("e.g. I paid but it never reached my account")}" autocomplete="off">
        <div class="counter" id="tTitleCount">0 / 120</div>
      </div>

      <div class="field">
        <span class="field__label">${_t("Category")}</span>
        <div class="cats" id="tCats">
          ${cats.map(c => `<button type="button" class="cat cat--sky" data-key="${esc(c.id)}"><span>${esc(c.label)}</span></button>`).join('')}
        </div>
      </div>

      <div class="field">
        <span class="field__label">${_t("Priority")}</span>
        <div class="cats" id="tPrios">
          ${prios.map(p => `<button type="button" class="cat cat--sky" data-key="${esc(p.id)}" style="--pc:${esc(p.color)}"><span>${esc(p.label)}</span></button>`).join('')}
        </div>
      </div>

      <div class="field">
        <label class="field__label" for="tInfo">${_t("Description")}</label>
        <textarea class="textarea" id="tInfo" maxlength="1000" placeholder="${_t("Explain everything so we can help you faster...")}"></textarea>
        <div class="counter" id="tInfoCount">0 / 1000</div>
      </div>

      <button class="btn" id="tMine" type="button"><i class="fa-solid fa-comments"></i> ${_t("My tickets")}</button>
      <button class="btn btn--go btn--sky" id="tSend" type="submit">
        <i class="fa-solid fa-paper-plane"></i> ${_t("Submit ticket")}
      </button>
    </form>`;

  $$('#tCats .cat').forEach(btn => {
    btn.classList.toggle('is-on', btn.dataset.key === S.ticketCompose.category);
    btn.addEventListener('click', () => {
      S.ticketCompose.category = btn.dataset.key;
      $$('#tCats .cat').forEach(b => b.classList.toggle('is-on', b === btn));
    });
  });
  $$('#tPrios .cat').forEach(btn => {
    btn.classList.toggle('is-on', Number(btn.dataset.key) === S.ticketCompose.priority);
    btn.addEventListener('click', () => {
      S.ticketCompose.priority = Number(btn.dataset.key);
      $$('#tPrios .cat').forEach(b => b.classList.toggle('is-on', b === btn));
    });
  });

  const bind = (inputId, countId, max) => {
    const inp = $(`#${inputId}`), out = $(`#${countId}`);
    const upd = () => { out.textContent = `${len(inp.value)} / ${max}`; };
    inp.addEventListener('input', upd);
    upd();
  };
  bind('tTitle', 'tTitleCount', 120);
  bind('tInfo', 'tInfoCount', 1000);

  $('#ticketComposeForm').addEventListener('submit', submitTicket);
  $('#tMine').addEventListener('click', () => nui('ticket:openMine'));
}

async function submitTicket(ev) {
  ev.preventDefault();
  const title = $('#tTitle').value.trim();
  const message = $('#tInfo').value.trim();

  const fail = (el, msg) => {
    el.classList.add('is-bad');
    setTimeout(() => el.classList.remove('is-bad'), 1200);
    toast(msg, 'bad');
  };

  if (len(title) < 5)   return fail($('#tTitle'), _t("Title must be at least 5 characters."));
  if (len(message) < 10) return fail($('#tInfo'), _t("Description must be at least 10 characters."));

  const btn = $('#tSend');
  btn.disabled = true;
  btn.innerHTML = ('<i class="fa-solid fa-circle-notch fa-spin"></i> ' + _t("Sending"));

  const res = await nui('ticket:create', {
    title, message,
    category: S.ticketCompose.category,
    priority: S.ticketCompose.priority,
  });

  btn.disabled = false;
  btn.innerHTML = ('<i class="fa-solid fa-paper-plane"></i> ' + _t("Submit ticket"));

  if (res && res.r) {
    toast(_tf('Ticket #{0} submitted - press "My tickets" to follow up and chat with an admin.', res.id), 'ok');
    $('#ticketComposeForm').reset();
    S.ticketCompose = { category: (S.ticketCfg.categories[0] || {}).id, priority: 2 };
  } else {
    toast((res && res.msg) || _t("Could not submit the ticket."), 'bad');
  }
}

async function renderMine(body) {
  body.className = 'body';
  body.innerHTML = `<div class="empty"><i class="fa-solid fa-circle-notch fa-spin"></i></div>`;

  const res = await nui('getMine');
  S.mine = res;
  $('#userUnread').hidden = true;

  if (!res || !res.r) {
    const pending = res && res.msg === 'pending';
    body.innerHTML = `
      <div class="empty">
        <i class="fa-solid ${pending ? 'fa-hourglass-half' : 'fa-inbox'}"></i>
        <h3>${pending ? _t("Your report is in the queue") : _t("You have no active report")}</h3>
        <p>${pending
            ? _tf('Report {0} is registered and has been waiting {1}. It opens here as soon as an admin accepts it.', esc(res.id), esc(ago(res.waited)))
            : _t("You can open a report from the \"Report player\" tab.")}</p>
      </div>`;
    return;
  }

  const d = res.data;
  body.innerHTML = `
    <div class="pane" style="flex:1">
      <ol class="steps">
        <li class="step is-done"><i class="fa-solid fa-check"></i><span>${_t("Submitted")}</span></li>
        <li class="step is-now"><i class="fa-solid fa-headset"></i><span>${_t("Accepted")}</span></li>
        <li class="step"><i class="fa-solid fa-flag-checkered"></i><span>${_t("Resolved")}</span></li>
      </ol>
      <div class="pane__head">
        <img class="avatar" src="${esc(d.AdminAvatar || './img/self.png')}" alt="">
        <div class="pane__who">
          <div class="pane__name">${esc(d.AdminName)}</div>
          <div class="pane__sub">
            <span>${esc(d.AdminRank)}</span>
            <span>${esc(d.AdminXP)} XP</span>
            <span><i class="dot ${d.AdminOnline ? 'dot--on' : 'dot--off'}"></i>
              ${d.AdminOnline ? _t("Online") : _t("Offline")}</span>
          </div>
        </div>
        <div class="pane__acts">
          <span class="pill">${_tf('Report {0}', esc(d.ID))}</span>
          <span class="pill">${esc(catName(d.category))}</span>
        </div>
      </div>
      <div class="thread scroller" id="userThread"></div>
      <div class="composer">
        <input class="input" id="userMsg" placeholder="${_t("Write your message…")}"
               maxlength="${esc((S.cfg.limits || {}).chatMax || 500)}" autocomplete="off">
        <button class="sendbtn" id="userSend"><i class="fa-solid fa-paper-plane"></i></button>
      </div>
    </div>`;

  paintThread('#userThread', d.chat, 'user');
  S.lastMsgCount.user = (d.chat || []).length;

  const doSend = async () => {
    const inp = $('#userMsg');
    const text = inp.value.trim();
    if (!text) return;
    inp.value = '';
    const r = await nui('chat', { id: d.ID, text });
    if (r && r.r) { renderMine(body); }
    else { toast((r && r.msg) || _t("The message was not sent."), 'bad'); inp.value = text; }
  };
  $('#userSend').addEventListener('click', doSend);
  $('#userMsg').addEventListener('keydown', e => { if (e.key === 'Enter') doSend(); });
  $('#userMsg').focus();
}

function paintThread(sel, chat, mySide) {
  const box = $(sel);
  if (!box) return;
  const list = Array.isArray(chat) ? chat : [];

  if (!list.length) {
    box.innerHTML = `<div class="empty"><p>${_t("No messages have been exchanged yet.")}</p></div>`;
    return;
  }

  box.innerHTML = list.map(m => {
    if (m.user === 'system') {
      return `<div class="msg msg--sys"><div class="msg__body">${esc(m.text)}</div></div>`;
    }
    const mine = m.user === mySide;
    const who  = m.name ? esc(m.name) : (m.user === 'admin' ? _t("Admin") : _t("Player"));
    return `
      <div class="msg ${mine ? 'msg--me' : 'msg--them'}">
        <div class="msg__who">${who}${m.at ? ' <time class="msg__t">· ' + esc(clock(m.at)) + '</time>' : ''}</div>
        <div class="msg__body">${esc(m.text)}</div>
      </div>`;
  }).join('');

  box.scrollTop = box.scrollHeight;
}

async function renderBoard(body) {
  body.className = 'body scroller';
  body.innerHTML = `<div class="empty"><i class="fa-solid fa-circle-notch fa-spin"></i></div>`;

  const res = await nui('topAdmins');
  if (!res || !res.r || !res.data || !res.data.length) {
    body.innerHTML = `<div class="empty"><i class="fa-solid fa-ranking-star"></i>
      <h3>${_t("No stats yet")}</h3><p>${_t("After a few reports are handled, the table fills up here.")}</p></div>`;
    return;
  }

  const podOrder = [1, 0, 2].filter(i => res.data[i]);
  const podium = res.data.length >= 3 ? `
    <div class="podium">
      ${podOrder.map(i => { const a = res.data[i]; return `
        <div class="pod pod--${i + 1}">
          <span class="pod__medal">${['🥇', '🥈', '🥉'][i]}</span>
          <div class="pod__name">${esc(a.name || '—')}</div>
          <div class="pod__sub">${esc(a.rank)}</div>
          <div class="pod__num">${_tf('{0} handled', esc(a.handled))}${a.avg_rating ? ' · ' + esc(Number(a.avg_rating).toFixed(1)) + ' ★' : ''}</div>
        </div>`; }).join('')}
    </div>` : '';
  body.innerHTML = `
    ${podium}
    <div class="board">
      <div class="board__row board__row--head">
        <span>#</span><span>${_t("Admin")}</span><span>${_t("Handled")}</span><span>${_t("Average rating")}</span><span>XP</span>
      </div>
      ${res.data.map((a, i) => `
        <div class="board__row">
          <span class="board__pos ${i === 0 ? 'board__pos--1' : ''}">${i + 1}</span>
          <span class="board__name">
            <i class="dot ${a.online ? 'dot--on' : 'dot--off'}"></i>
            <span>${esc(a.name || '—')}</span>
            <span class="board__rank">${esc(a.rank)}</span>
          </span>
          <span class="board__num">${esc(a.handled)}</span>
          <span class="board__num">${a.avg_rating ? esc(Number(a.avg_rating).toFixed(1)) + ' ★' : '—'}</span>
          <span class="board__num">${esc(a.xp)}</span>
        </div>`).join('')}
    </div>`;
}

function renderAdmin() {
  const body = $('#adminBody');
  setHead('admin', S.adminView);
  $$('#adminPanel .tab').forEach(t => t.classList.toggle('is-on', t.dataset.view === S.adminView));

  if (S.adminView === 'queue')   return renderQueue(body, false);
  if (S.adminView === 'archive') return renderQueue(body, true);
  if (S.adminView === 'active')  return renderActive(body);
  if (S.adminView === 'stats')   return renderStats(body);
  if (S.adminView === 'tickets') return renderTicketAdmin(body);
  if (S.adminView === 'audit')   return renderAudit(body);
}

async function renderQueue(body, archived) {
  body.className = 'body';
  body.innerHTML = `<div class="split"><div class="queue">${SKEL}</div><div class="pane"></div></div>`;

  const res = await nui('getAll', { status: archived ? 'archive' : 'live' });
  S.tickets = (res && res.r && res.data) ? res.data : [];

  const waiting = S.tickets.filter(t => t.status === 'pending').length;
  $('#queueCount').textContent = waiting;
  const pendAges = S.tickets.filter(t => t.status === 'pending').map(t => Number(t.age) || 0);
  const oldestWait = pendAges.length ? ago(Math.max.apply(null, pendAges)) : '—';

  body.innerHTML = `
    <div class="split">
      <div class="queue">
        <div class="qstats">
          <div class="qchip qchip--wait"><b>${waiting}</b><span>${_t("Waiting")}</span></div>
          <div class="qchip qchip--live"><b>${S.tickets.filter(t => t.status === 'accept').length}</b><span>${_t("In review")}</span></div>
          <div class="qchip qchip--old"><b>${esc(oldestWait)}</b><span>${_t("Oldest wait")}</span></div>
        </div>
        <div class="queue__tools">
          <input class="search" id="qSearch" placeholder="${_t("Search by title, player or number…")}"
                 value="${esc(S.search)}" autocomplete="off">
          <div class="filters">
            <button class="filt ${S.filter === 'all'     ? 'is-on' : ''}" data-f="all">${_t("All")}</button>
            <button class="filt ${S.filter === 'pending' ? 'is-on' : ''}" data-f="pending">${_t("Waiting")}</button>
            <button class="filt ${S.filter === 'accept'  ? 'is-on' : ''}" data-f="accept">${_t("In review")}</button>
          </div>
          <div class="sortbar" role="group" aria-label="${_t("Sort by")}">
            <span>${_t("Sort by")}</span>
            ${[['priority', 'Priority'], ['oldest', 'Oldest first'], ['newest', 'Newest first']].map(o =>
              `<button type="button" data-sort="${o[0]}" aria-pressed="${S.sort === o[0]}">${_t(o[1])}</button>`).join('')}
          </div>
        </div>
        <div class="list scroller" id="qList"></div>
      </div>
      <div class="pane" id="qDetail"></div>
    </div>`;

  $('#qSearch').addEventListener('input', e => { S.search = e.target.value; paintQueue(); });
  $$('.filt').forEach(b => b.addEventListener('click', () => {
    S.filter = b.dataset.f;
    $$('.filt').forEach(x => x.classList.toggle('is-on', x === b));
    paintQueue();
  }));

  $$('[data-sort]').forEach(b => b.addEventListener('click', () => {
    S.sort = b.dataset.sort;
    $$('[data-sort]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    paintQueue();
  }));

  setHead('admin', archived ? 'archive' : 'queue',
    archived ? null : _tf('{0} waiting · {1} in review', waiting, S.tickets.filter(t => t.status === 'accept').length));
  paintQueue();
  paintDetail();
}

function visibleTickets() {
  const q = S.search.trim().toLowerCase();
  const rows = S.tickets.filter(t => {
    if (S.filter !== 'all' && t.status !== S.filter) return false;
    if (!q) return true;
    return String(t.ID).includes(q)
        || String(t.title || '').toLowerCase().includes(q)
        || String(t.Name  || '').toLowerCase().includes(q);
  });
  const age = (t) => Number(t.age) || 0;
  const pri = (t) => Number(t.priority) || 0;
  if (S.sort === 'priority')    rows.sort((a, b) => (pri(b) - pri(a)) || (age(b) - age(a)));
  else if (S.sort === 'oldest') rows.sort((a, b) => age(b) - age(a));
  else if (S.sort === 'newest') rows.sort((a, b) => age(a) - age(b));
  return rows;
}

function paintQueue() {
  const list = $('#qList');
  if (!list) return;
  const rows = visibleTickets();

  if (!rows.length) {
    list.innerHTML = `<div class="empty"><i class="fa-solid fa-inbox"></i>
      <h3>${_t("Nothing here")}</h3><p>${_t("No reports match this filter.")}</p></div>`;
    return;
  }

  list.innerHTML = rows.map(t => {
    const pr = priOf(t.priority);

    const mins = (Number(t.age) || 0) / 60;
    const heat = t.status !== 'pending' ? 0 : mins > 20 ? 3 : mins > 10 ? 2 : mins > 4 ? 1 : 0;
    const initial = esc(String(t.Name || '?').trim().charAt(0).toUpperCase() || '?');
    const statusPill =
      t.status === 'pending' ? ('<span class="pill pill--wait">' + _t("Waiting") + '</span>') :
      t.status === 'accept'  ? ('<span class="pill pill--live">' + _t("In review") + '</span>') :
                               ('<span class="pill pill--done">' + _t("Closed") + '</span>');
    return `
      <div class="tk tk__grid ${t.status === 'pending' ? 'tk--wait' : ''} ${S.selected === t.ID ? 'is-sel' : ''}"
           data-id="${esc(t.ID)}" data-heat="${heat}">
        <span class="tk__spine" style="background:${esc(pr.color)};color:${esc(pr.color)}"></span>
        <span class="tk__ava">${initial}</span>
        <div class="tk__main">
          <div class="tk__top">
            <span class="tk__id">#${esc(t.ID)}</span>
            <span class="tk__title">${esc(t.title)}</span>
          </div>
          <div class="tk__meta">
            <span><i class="fa-solid ${esc(catIcon(t.category))}"></i> ${esc(catName(t.category))}</span>
            <span><i class="dot ${t.online ? 'dot--on' : 'dot--off'}"></i> ${esc(t.Name)}</span>
            <span class="tk__age"><i class="fa-regular fa-clock"></i> ${esc(ago(t.age))}</span>
            ${t.msgCount ? `<span><i class="fa-regular fa-comment"></i> ${esc(t.msgCount)}</span>` : ''}
            ${t.hasNote ? `<span title="${_t("Shift note")}"><i class="fa-solid fa-note-sticky"></i></span>` : ''}
            ${t.targetFlagged ? `<span class="flag-badge" title="${_t("The target of this report currently has an active system flag")}">
              <i class="fa-solid fa-triangle-exclamation"></i> ${_t("Flagged")}</span>` : ''}
          </div>
        </div>
        <div class="tk__side">${statusPill}<span class="prio" style="--c:${esc(pr.color)}">${esc(pr.label)}</span></div>
      </div>`;
  }).join('');

  paintPressure();

  $$('.tk', list).forEach(row => row.addEventListener('click', () => {
    S.selected = Number(row.dataset.id);
    paintQueue();
    paintDetail();
  }));
}

function paintPressure() {
  const bar = $('#pressureBar');
  if (!bar) return;
  const total = S.tickets.length || 1;
  const wait  = S.tickets.filter(t => t.status === 'pending').length;
  const live  = S.tickets.filter(t => t.status === 'accept').length;
  bar.innerHTML =
    `<span class="pressure__seg pressure__seg--wait" style="width:${(wait / total) * 100}%"></span>` +
    `<span class="pressure__seg pressure__seg--live" style="width:${(live / total) * 100}%"></span>`;
}

function paintDetail() {
  const pane = $('#qDetail');
  if (!pane) return;

  const t = S.tickets.find(x => x.ID === S.selected);
  if (!t) {
    pane.innerHTML = `<div class="empty"><i class="fa-solid fa-hand-pointer"></i>
      <h3>${_t("Select a report")}</h3><p>${_t("Details and action buttons appear here.")}</p></div>`;
    return;
  }

  const pr = priOf(t.priority);
  const canDelete = true;

  pane.innerHTML = `
    <div class="pane__head">
      <div class="pane__who">
        <div class="pane__name">#${esc(t.ID)} — ${esc(t.title)}</div>
        <div class="pane__sub">
          <span>${esc(catName(t.category))}</span>
          <span style="color:${esc(pr.color)}">${_tf('Priority {0}', esc(pr.label))}</span>
          <span>${_tf('{0} ago', esc(ago(t.age)))}</span>
          ${t.targetFlagged ? `<span class="flag-badge"><i class="fa-solid fa-triangle-exclamation"></i> ${_t("Flagged target")}</span>` : ''}
        </div>
      </div>
      <div class="pane__acts">
        ${t.status === 'pending'
          ? `<button class="btn btn--jade btn--sm" data-do="accept"><i class="fa-solid fa-check"></i> ${_t("Accept")}</button>`
          : ''}
        ${t.status === 'accept'
          ? `<button class="btn btn--ghost btn--sm" data-do="open"><i class="fa-solid fa-comments"></i> ${_t("Open chat")}</button>`
          : ''}
        <button class="btn btn--ghost btn--sm" data-do="archive"><i class="fa-solid fa-box-archive"></i> ${_t("Archive")}</button>
        <button class="btn btn--ghost btn--sm" data-do="ticketize" data-report-id="${esc(t.ID)}"><i class="fa-solid fa-ticket-alt"></i> ${_t("Convert to ticket")}</button>
        ${canDelete ? `<button class="btn btn--rust btn--sm" data-do="delete"><i class="fa-solid fa-trash"></i> ${_t("Delete")}</button>` : ''}
      </div>
    </div>

    <div class="thread scroller">
      <div class="msg msg--them" style="max-width:100%">
        <div class="msg__who">${esc(t.Name)} ${t.pid ? `· ID ${esc(t.pid)}` : ''}</div>
        <div class="msg__body">${esc(t.sub)}</div>
      </div>
      ${t.AdminName && t.status !== 'pending'
        ? `<div class="msg msg--sys"><div class="msg__body">${_tf('Handled by {0}', esc(t.AdminName))}</div></div>`
        : ''}
      ${t.admin_note
        ? `<div class="msg msg--sys"><div class="msg__body"><i class="fa-solid fa-note-sticky"></i> ${_tf('Note: {0}', esc(t.admin_note))}</div></div>`
        : ''}
      ${t.rating > 0
        ? `<div class="msg msg--sys"><div class="msg__body">${_tf('Player rating: {0} of 5', esc(t.rating))}</div></div>`
        : ''}
    </div>`;

  $$('[data-do]', pane).forEach(btn => btn.addEventListener('click', () => detailAction(btn.dataset.do, t)));

  nui('ticket:getReportTicketIds', { reportId: t.ID }).then(res => {
    const btn = $('[data-do="ticketize"]', pane);
    if (!btn || !res || !res.r) return;
    if (res.data && res.data.length) {
      const first = res.data[0];
      btn.innerHTML = `<i class="fa-solid fa-ticket-alt"></i> ${_tf('Ticket #{0} ({1})', esc(first.id), esc(first.status))}`;
      btn.title = res.data.length > 1 ? _tf('{0} tickets were created from this report', res.data.length) : _t("A ticket was already created from this report - click to create another one");
    }
  });
}

async function detailAction(what, t) {
  if (what === 'open') { S.adminView = 'active'; return renderAdmin(); }

  if (what === 'delete' && !(await uiConfirm(_tf('Delete report #{0} permanently?', t.ID)))) return;

  if (what === 'ticketize') {
    const res = await nui('ticket:createFromReport', { reportId: t.ID });
    if (res && res.r) {
      toast(_tf('Ticket #{0} was created from this report.', res.id), 'ok');
      paintDetail();
    } else {
      toast((res && res.msg) || _t("Could not create the ticket."), 'bad');
    }
    return;
  }

  const res = await nui(what, { id: t.ID });
  if (res && res.r) {
    toast(res.msg || _t("Done."), 'ok');
    if (what === 'accept') { S.adminView = 'active'; return renderAdmin(); }
    S.selected = null;
    renderAdmin();
  } else {
    toast((res && res.msg) || _t("Could not complete the action."), 'bad');
  }
}

async function renderActive(body) {
  body.className = 'body';
  body.innerHTML = `<div class="empty"><i class="fa-solid fa-circle-notch fa-spin"></i></div>`;

  const res = await nui('getActive');
  S.active = res;
  $('#adminUnread').hidden = true;

  if (!res || !res.r) {
    body.innerHTML = `<div class="empty"><i class="fa-solid fa-headset"></i>
      <h3>${_t("You have no report in progress")}</h3>
      <p>${_t("Accept a report from the \"Queue\" tab to open it here.")}</p></div>`;
    return;
  }

  const d  = res.data;
  const p  = d.perms || {};
  const pr = priOf(d.priority);
  const t  = d.target || null;

  const act = (key, icon, label, on) => on
    ? `<button class="btn btn--ghost btn--sm" data-act="${key}"><i class="fa-solid ${icon}"></i> ${label}</button>`
    : '';

  const riskLevelLabel = { low: _t("Low"), med: _t("Medium"), high: _t("High") };

  const isClosing = (c) => (c.close == 1 || c.close === true);
  const sec = (txt) => `<div class="card__title">${txt}</div>`;

  body.innerHTML = `
    <div class="case">
      <section class="case__main">
        <header class="case__head">
          <div class="case__ava">
            <img class="avatar" src="${esc(d.avatar || './img/self.png')}" alt="">
            <i class="dot ${d.online ? 'dot--on' : 'dot--off'}"></i>
          </div>
          <div class="case__who">
            <div class="case__name">${esc(d.name)}</div>
            <div class="case__chips">
              <span class="chip">#${esc(d.ID)}</span>
              <span class="chip">${esc(catName(d.category))}</span>
              <span class="chip chip--pri" style="--c:${esc(pr.color)}">${esc(pr.label)}</span>
              <span class="chip">${d.online ? 'ID ' + esc(d.pid) : _t("Offline")}</span>
              ${d.age != null ? `<span class="chip"><i class="fa-solid fa-clock"></i> ${esc(ago(d.age))}</span>` : ''}
            </div>
          </div>
        </header>
        <div class="thread scroller" id="adminThread"></div>
        <div class="canned">
          ${(S.cfg.canned || []).map(c => `<button class="canned__chip" data-canned="${esc(c.key)}" title="${isClosing(c) ? _t("Send and close report") : _t("Send reply")}">${esc(c.label)}${isClosing(c) ? ' ✓' : ''}</button>`).join('')}
        </div>
        <div class="composer">
          <input class="input" id="adminMsg" placeholder="${_t("Write your reply…")}"
                 maxlength="${esc((S.cfg.limits || {}).chatMax || 500)}" autocomplete="off">
          <button class="sendbtn" id="adminSend"><i class="fa-solid fa-paper-plane"></i></button>
        </div>
      </section>

      <aside class="case__side scroller">
        <div class="card">
          ${sec('<i class="fa-solid fa-folder-open"></i> ' + _t("Case file"))}
          <div class="card__h">${esc(d.title || '')}</div>
          ${d.detail ? `<p class="card__p">${esc(d.detail)}</p>` : ''}
        </div>

        ${t ? `
        <div class="card card--intel">
          ${sec('<i class="fa-solid fa-crosshairs"></i> ' + _tf('Target: {0}', esc(t.name)) + ' <i class="dot ' + (t.online ? 'dot--on' : 'dot--off') + '"></i>')}
          ${t.risk ? `
            <div class="meter meter--${esc(t.risk.level)}"><span style="width:${Math.max(4, Math.min(100, Number(t.risk.score) || 0))}%"></span></div>
            <div class="meter__label"><span class="risk-badge risk-badge--${esc(t.risk.level)}">${_tf('Risk {0} · {1}', esc(t.risk.score), esc(riskLevelLabel[t.risk.level] || t.risk.level))}</span></div>` : ''}
          ${t.recentReports > 0 ? `<span class="pill pill--wait"><i class="fa-solid fa-clock-rotate-left"></i> ${_tf('{0} other reports (last 7 days)', esc(t.recentReports))}</span>` : ''}
          ${t.risk && t.risk.reasons && t.risk.reasons.length ? `
            <details class="target-intel__reasons">
              <summary>${_t("Why this score?")}</summary>
              <ul>${t.risk.reasons.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
            </details>` : ''}
          <div class="inline-panel hidden" id="voicePanel"></div>
          <div class="inline-panel hidden" id="banPanel"></div>
        </div>` : ''}

        <div class="card">
          ${sec('<i class="fa-solid fa-bolt"></i> ' + _t("Actions"))}
          <div class="actgrid">
            ${act('teleport', 'fa-location-arrow', _t("Go to"), p.teleport && d.online)}
            ${act('bring',    'fa-hand',           _t("Bring"),    p.bring    && d.online)}
            ${act('return',   'fa-rotate-left',    _t("Return"),     true)}
            ${act('spect',    'fa-eye',            _t("Spectate"),     p.spect    && d.online)}
            ${act('revive',   'fa-heart-pulse',    _t("Revive"),    p.revive   && d.online)}
            ${act('freeze',   'fa-snowflake',      _t("Freeze"),     p.freeze   && d.online)}
            ${act('givecar',  'fa-car',            _t("Car"),     p.givecar)}
            ${t ? `<button class="btn btn--ghost btn--sm" id="voiceBtn"><i class="fa-solid fa-microphone-lines"></i> ${_t("Voice check")}</button>` : ''}
          </div>
        </div>

        <div class="card note-strip">
          <button class="note-strip__toggle" id="noteToggle">
            <i class="fa-solid fa-note-sticky"></i> ${_t("Shift note")} <span class="note-strip__hint">(${_t("only admins can see this")})</span>
            <i class="fa-solid fa-chevron-down note-strip__chev"></i>
          </button>
          <div class="note-strip__body hidden" id="noteBody">
            <textarea class="textarea" id="noteText" rows="2" placeholder="${_t("e.g. Waiting for them to send a clip, no reply yet…")}">${esc(d.adminNote || '')}</textarea>
            <button class="btn btn--ghost btn--sm" id="noteSave"><i class="fa-solid fa-check"></i> ${_t("Save note")}</button>
          </div>
        </div>

        <div class="card card--end">
          ${t && p.ban ? `<button class="btn btn--rust" id="banBtn" ${!t.online ? ('disabled title="' + _t("The target is not online") + '"') : ''}>
            <i class="fa-solid fa-gavel"></i> ${_t("Close with ban")}</button>` : ''}
          <button class="btn btn--jade" id="closeActive">
            <i class="fa-solid fa-flag-checkered"></i> ${_t("Close report")}
          </button>
        </div>
      </aside>
    </div>`;

  paintThread('#adminThread', d.chat, 'admin');
  S.lastMsgCount.admin = (d.chat || []).length;

  $$('[data-act]', body).forEach(b => b.addEventListener('click', () => {
    nui('action', { kind: b.dataset.act, id: d.pid });
  }));

  $('#closeActive').addEventListener('click', async () => {
    const r = await nui('close', { id: d.ID });
    if (r && r.r) { toast(_t("Report closed."), 'ok'); S.adminView = 'queue'; renderAdmin(); }
    else toast((r && r.msg) || _t("Could not close it."), 'bad');
  });

  $('#noteToggle')?.addEventListener('click', () => {
    $('#noteBody').classList.toggle('hidden');
    $('#noteToggle').classList.toggle('is-open');
  });
  $('#noteSave')?.addEventListener('click', async () => {
    const note = $('#noteText').value;
    const r = await nui('setNote', { id: d.ID, note });
    toast(r && r.r ? _t("Note saved.") : (r && r.msg) || _t("Could not save."), r && r.r ? 'ok' : 'bad');
  });

  $('#voiceBtn')?.addEventListener('click', async () => {
    const panel = $('#voicePanel');
    const opening = panel.classList.contains('hidden');
    $('#banPanel')?.classList.add('hidden');
    if (!opening) { panel.classList.add('hidden'); return; }

    panel.classList.remove('hidden');
    panel.innerHTML = `<div class="inline-panel__loading"><i class="fa-solid fa-circle-notch fa-spin"></i> ${_t("Checking…")}</div>`;
    const r = await nui('voiceCheck', { pid: t.pid });
    if (!r || !r.r) { panel.innerHTML = `<p class="inline-panel__empty">${_t("The check failed.")}</p>`; return; }
    if (!r.data || !r.data.length) {
      panel.innerHTML = `<p class="inline-panel__empty">${_tf('Nobody within voice range ({0} m).', esc(r.range))}</p>`;
      return;
    }
    panel.innerHTML = `
      <div class="inline-panel__title">${_tf('Within voice range ({0} m):', esc(r.range))}</div>
      ${r.data.map(n => `
        <div class="voice-row">
          <span>${esc(n.name)} <span class="voice-row__id">ID ${esc(n.id)}</span></span>
          <span class="voice-row__dist">${_tf('{0} m', esc(n.distance))}</span>
        </div>`).join('')}`;
  });

  $('#banBtn')?.addEventListener('click', async () => {
    const panel = $('#banPanel');
    const opening = panel.classList.contains('hidden');
    $('#voicePanel')?.classList.add('hidden');
    if (!opening) { panel.classList.add('hidden'); return; }

    panel.classList.remove('hidden');
    panel.innerHTML = `<div class="inline-panel__loading"><i class="fa-solid fa-circle-notch fa-spin"></i> ${_t("Loading presets…")}</div>`;
    const r = await nui('banPresets');
    const presets = (r && r.data) || [];
    if (!presets.length) { panel.innerHTML = `<p class="inline-panel__empty">${_t("No ban presets are defined.")}</p>`; return; }

    panel.innerHTML = `
      <div class="inline-panel__title">${_t("Pick a preset - the report is closed at the same time:")}</div>
      ${presets.map(ps => `
        <button class="ban-preset" data-preset="${esc(ps.id)}">
          <span class="ban-preset__label">${esc(ps.label)}</span>
          <span class="ban-preset__meta">${ps.minutes === 0 ? _t('Permanent') : _tf('{0} min', ps.minutes)}</span>
        </button>`).join('')}`;

    $$('.ban-preset', panel).forEach(b => b.addEventListener('click', async () => {
      if (!(await uiConfirm(`${_t("Are you sure? The player will be banned and the report closed.")}`))) return;
      b.disabled = true;
      const res2 = await nui('banClose', { id: d.ID, presetId: b.dataset.preset });
      if (res2 && res2.r) {
        toast(res2.msg || _t("Done."), 'ok');
        S.adminView = 'queue';
        renderAdmin();
      } else {
        toast((res2 && res2.msg) || _t("Could not ban."), 'bad');
        b.disabled = false;
      }
    }));
  });

  $$('[data-canned]', body).forEach(chip => chip.addEventListener('click', async () => {
    const preset = (S.cfg.canned || []).find(c => c.key === chip.dataset.canned);
    if (!preset) return;
    chip.disabled = true;

    const r = await nui('macro', { id: d.ID, key: preset.key });
    chip.disabled = false;
    if (r && r.r && r.closed) { toast(_t("Reply sent and report closed."), 'ok'); S.adminView = 'queue'; renderAdmin(); }
    else if (r && r.r) renderActive(body);
    else toast((r && r.msg) || _t("Could not send."), 'bad');
  }));

  const doSend = async () => {
    const inp = $('#adminMsg');
    const text = inp.value.trim();
    if (!text) return;
    inp.value = '';
    const r = await nui('chat', { id: d.ID, text });
    if (r && r.r) renderActive(body);
    else { toast((r && r.msg) || _t("Could not send."), 'bad'); inp.value = text; }
  };
  $('#adminSend').addEventListener('click', doSend);
  $('#adminMsg').addEventListener('keydown', e => { if (e.key === 'Enter') doSend(); });
  $('#adminMsg').focus();
}

async function renderStats(body) {
  body.className = 'body scroller';
  body.innerHTML = `<div class="empty"><i class="fa-solid fa-circle-notch fa-spin"></i></div>`;

  const [st, top] = await Promise.all([nui('stats'), nui('topAdmins')]);
  const d = (st && st.r && st.data) ? st.data : {};

  const card = (cls, n, l) => `<div class="stat ${cls}"><span class="stat__n">${esc(n)}</span><span class="stat__l">${esc(l)}</span></div>`;

  body.innerHTML = `
    <div class="stats">
      <div class="stats__grid">
        ${card('stat--wait', d.pending || 0, _t("Waiting"))}
        ${card('stat--live', d.active  || 0, _t("In review"))}
        ${card('stat--done', d.closed  || 0, _t("Completed"))}
        ${card('', d.total || 0, _t("Total reports"))}
        ${card('', d.avg_rating ? Number(d.avg_rating).toFixed(1) + ' ★' : '—', _t("Average satisfaction"))}
        ${card('', d.avg_response ? ago(Math.round(d.avg_response)) : '—', _t("Average response time"))}
      </div>
      <div class="dist">
        <div class="dist__bar" role="img" aria-label="${_t("Reports by status")}">
          ${[['pending', 'var(--accent)'], ['active', 'var(--uq-ok)'], ['closed', 'var(--uq-info)']].map(x =>
            `<span style="width:${((Number(d[x[0]]) || 0) / Math.max(1, (Number(d.pending) || 0) + (Number(d.active) || 0) + (Number(d.closed) || 0))) * 100}%;background:${x[1]}"></span>`).join('')}
        </div>
        <div class="dist__legend">
          <span style="--c:var(--accent)"><i></i>${_t("Waiting")}<b>${esc(d.pending || 0)}</b></span>
          <span style="--c:var(--uq-ok)"><i></i>${_t("In review")}<b>${esc(d.active || 0)}</b></span>
          <span style="--c:var(--uq-info)"><i></i>${_t("Completed")}<b>${esc(d.closed || 0)}</b></span>
        </div>
      </div>
      <div id="monthlyBoard"></div>
      <div id="statsBoard"></div>
    </div>`;

  const monthly = (top && top.monthly) || [];
  if (monthly.length) {
    $('#monthlyBoard').innerHTML = `
      <div class="monthly">
        <div class="monthly__title"><i class="fa-solid fa-trophy"></i> ${_t("Top of this month")}</div>
        <div class="monthly__grid">
          ${monthly.map((m, i) => `
            <div class="monthly__card monthly__card--${i}">
              <div class="monthly__badge">${['🥇', '🥈', '🥉'][i] || ''}</div>
              <div class="monthly__name">${esc(m.name || '—')}</div>
              <div class="monthly__title2">${esc(m.title || '')}</div>
              <div class="monthly__stats">
                <span>${_tf('{0} reports', esc(m.handled))}</span>
                ${m.avg_rating ? `<span>${esc(Number(m.avg_rating).toFixed(1))} ★</span>` : ''}
              </div>
            </div>`).join('')}
        </div>
      </div>`;
  }

  const boardHost = $('#statsBoard');
  if (top && top.r && top.data && top.data.length) {
    boardHost.innerHTML = `
      <div class="board" style="padding:0">
        <div class="board__row board__row--head">
          <span>#</span><span>${_t("Admin")}</span><span>${_t("Handled")}</span><span>${_t("Rating")}</span><span>${_t("Avg. response")}</span>
        </div>
        ${top.data.map((a, i) => `
          <div class="board__row">
            <span class="board__pos ${i === 0 ? 'board__pos--1' : ''}">${i + 1}</span>
            <span class="board__name">
              <i class="dot ${a.online ? 'dot--on' : 'dot--off'}"></i>
              <span>${esc(a.name || '—')}</span>
              <span class="board__rank">${esc(a.rank)}</span>
            </span>
            <span class="board__num">${esc(a.handled)}</span>
            <span class="board__num">${a.avg_rating ? esc(Number(a.avg_rating).toFixed(1)) + ' ★' : '—'}</span>
            <span class="board__num">${a.avg_response ? esc(ago(Math.round(a.avg_response))) : '—'}</span>
          </div>`).join('')}
      </div>`;
  }
}

const TS = {
  filter: 'all', mine: false, search: '',
  list: [], selectedId: null, detail: null,
  cfg: null, open: { players: false, admins: false },
  gen: 0,
};

function ticketStatusPill(s) {
  if (s === 'open')        return ('<span class="pill pill--wait">' + _t("Open") + '</span>');
  if (s === 'in_progress') return ('<span class="pill pill--live">' + _t("In progress") + '</span>');
  return ('<span class="pill pill--done">' + _t("Completed") + '</span>');
}
function ticketPriColor(p) {
  const found = ((TS.cfg && TS.cfg.priorities) || []).find(x => x.id === Number(p));
  return (found && found.color) || '#7c8698';
}
function ticketPriLabel(p) {
  const found = ((TS.cfg && TS.cfg.priorities) || []).find(x => x.id === Number(p));
  return (found && found.label) || '—';
}
function ticketCatLabel(c) {
  const found = ((TS.cfg && TS.cfg.categories) || []).find(x => x.id === c);
  return (found && found.label) || c || '—';
}

async function renderTicketAdmin(body) {
  body.className = 'body';
  body.innerHTML = `<div class="split"><div class="queue">${SKEL}</div><div class="pane"></div></div>`;

  if (!TS.cfg) {
    const cfgRes = await nui('ticket:config');
    if (cfgRes && cfgRes.r) TS.cfg = cfgRes;
  }
  if (S.adminView !== 'tickets') return;

  body.innerHTML = `
    <div class="split">
      <div class="queue">
        <div class="queue__tools">
          <input class="search" id="tqSearch" placeholder="${_t("Search by title or number…")}" value="${esc(TS.search)}" autocomplete="off">
          <div class="filters">
            <button class="filt ${TS.filter === 'all' && !TS.mine ? 'is-on' : ''}" data-tf="all">${_t("All")}</button>
            <button class="filt ${TS.filter === 'open' ? 'is-on' : ''}" data-tf="open">${_t("Open")}</button>
            <button class="filt ${TS.filter === 'in_progress' ? 'is-on' : ''}" data-tf="in_progress">${_t("In progress")}</button>
            <button class="filt ${TS.filter === 'closed' ? 'is-on' : ''}" data-tf="closed">${_t("Completed")}</button>
            <button class="filt ${TS.mine ? 'is-on' : ''}" data-tf="mine">${_t("My tickets")}</button>
          </div>
        </div>
        <div class="list scroller" id="tqList"></div>
      </div>
      <div class="pane" id="tqDetail"></div>
    </div>`;

  $('#tqSearch').addEventListener('input', e => { TS.search = e.target.value; paintTicketQueue(); });
  syncTicketFilterButtons();
  $$('.filt', $('#tqList').closest('.queue')).forEach(b => b.addEventListener('click', () => {
    if (b.dataset.tf === 'mine') { TS.mine = !TS.mine; }
    else { TS.mine = false; TS.filter = b.dataset.tf; }
    syncTicketFilterButtons();
    loadTicketQueue();
  }));

  await loadTicketQueue();
}

function syncTicketFilterButtons() {
  const bar = $('#tqSearch');
  if (!bar) return;
  $$('.filt', bar.closest('.queue')).forEach(b => {
    const on = b.dataset.tf === 'mine' ? TS.mine : (!TS.mine && b.dataset.tf === TS.filter);
    b.classList.toggle('is-on', on);
  });
}

async function loadTicketQueue() {
  const res = await nui('ticket:getAll', { status: TS.mine ? 'all' : TS.filter, mine: TS.mine });
  TS.list = (res && res.r && res.data) || [];
  paintTicketQueue();
  paintTicketDetail();
}

function visibleTicketRows() {
  const q = TS.search.trim().toLowerCase();
  if (!q) return TS.list;
  return TS.list.filter(t => String(t.id).includes(q) || String(t.title || '').toLowerCase().includes(q));
}

function paintTicketQueue() {
  const list = $('#tqList');
  if (!list) return;
  const rows = visibleTicketRows();

  if (!rows.length) {
    list.innerHTML = `<div class="empty"><i class="fa-solid fa-ticket-alt"></i>
      <h3>${_t("No tickets")}</h3><p>${_t("Nothing matches this filter.")}</p></div>`;
    return;
  }

  list.innerHTML = rows.map(t => `
    <div class="tk tk__grid ${t.status === 'open' ? 'tk--wait' : ''} ${TS.selectedId === t.id ? 'is-sel' : ''}" data-tid="${esc(t.id)}">
      <span class="tk__spine" style="background:${esc(ticketPriColor(t.priority))};color:${esc(ticketPriColor(t.priority))}"></span>
      <span class="tk__ava">${esc(String(t.creator.name || '?').trim().charAt(0).toUpperCase() || '?')}</span>
      <div class="tk__main">
        <div class="tk__top">
          <span class="tk__id">#${esc(String(t.id).padStart(4, '0'))}</span>
          <span class="tk__title">${esc(t.title)}</span>
        </div>
        <div class="tk__meta">
          <span>${esc(ticketCatLabel(t.category))}</span>
          <span>${esc(t.creator.name || '')}</span>
          ${t.sourceReportId ? `<span><i class="fa-solid fa-link"></i> ${_tf('Report #{0}', esc(t.sourceReportId))}</span>` : ''}
        </div>
      </div>
      <div class="tk__side">${ticketStatusPill(t.status)}</div>
    </div>`).join('');

  $$('.tk', list).forEach(row => row.addEventListener('click', () => {
    TS.selectedId = Number(row.dataset.tid);
    TS.open = { players: false, admins: false };
    paintTicketQueue();
    paintTicketDetail();
  }));
}

async function paintTicketDetail() {
  const pane = $('#tqDetail');
  if (!pane) return;
  const myGen = ++TS.gen;

  if (!TS.selectedId) {
    pane.innerHTML = `<div class="empty"><i class="fa-solid fa-ticket-alt"></i>
      <h3>${_t("Select a ticket")}</h3><p>${_t("Details, chat and options appear here.")}</p></div>`;
    return;
  }

  const res = await nui('ticket:getDetail', { id: TS.selectedId });
  if (myGen !== TS.gen) return;
  if (!res || !res.r) {
    pane.innerHTML = `<div class="empty"><i class="fa-solid fa-triangle-exclamation"></i><h3>${_t("Not found")}</h3></div>`;
    return;
  }
  TS.detail = res;
  const t = res.ticket;
  const prios = (TS.cfg && TS.cfg.priorities) || [];
  const stats = (TS.cfg && TS.cfg.statuses) || [];

  pane.innerHTML = `
    <div class="pane__head">
      <span class="tk__ava" style="width:40px;height:40px">${esc(String(t.creator.name || '?').charAt(0).toUpperCase())}</span>
      <div class="pane__who">
        <div class="pane__name">#${esc(String(t.id).padStart(4, '0'))} - ${esc(t.title)}</div>
        <div class="pane__sub">
          <span><span class="tpri-dot" style="background:${esc(ticketPriColor(t.priority))}"></span> ${esc(ticketCatLabel(t.category))}</span>
          <span>${esc(t.creator.name || '-')}</span>
          ${t.sourceReportId ? `<span id="tLinkedReport" class="pill" style="cursor:pointer"><i class="fa-solid fa-link"></i> ${_tf('Linked report #{0}', esc(t.sourceReportId))}</span>` : ''}
        </div>
      </div>
      <div class="pane__acts">
        ${ticketStatusPill(t.status)}
      </div>
    </div>

    <div class="queue__tools">
      <div class="filters" style="flex-wrap:wrap">
        <select class="input" id="tStatusSel" style="width:auto">
          ${stats.map(s => `<option value="${esc(s.id)}" ${s.id === t.status ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
        </select>
        <select class="input" id="tPrioSel" style="width:auto">
          ${prios.map(p => `<option value="${esc(p.id)}" ${p.id === t.priority ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}
        </select>
        <button class="filt ${TS.open.players ? 'is-on' : ''}" id="tTogglePlayers"><i class="fa-solid fa-users"></i> ${_tf('Players ({0})', res.participants.length)}</button>
        <button class="filt ${TS.open.admins ? 'is-on' : ''}" id="tToggleAdmins"><i class="fa-solid fa-shield"></i> ${_tf('Admins ({0})', res.admins.length)}</button>
      </div>
    </div>

    ${TS.open.players ? `
    <div class="tpanel" id="tPlayersBox">
      <input class="search tpanel__search" id="tPlayerSearch" placeholder="${_t("Search by player name or ID…")}" autocomplete="off">
      <div id="tPlayerResults" class="tpanel__results"></div>
      <div class="tpanel__sectitle">${_t("Players in this ticket")}</div>
      ${res.participants.map(p => `
        <div class="tpanel__row">
          <span>${esc(p.name || p.identifier)}<span class="tpanel__role">(${esc(p.role)})</span></span>
          ${p.role !== 'creator' ? `<button class="tpanel__remove" data-rm-player="${esc(p.identifier)}"><i class="fa-solid fa-xmark"></i></button>` : ''}
        </div>`).join('') || ('<p class="tpanel__empty">' + _t("No players added.") + '</p>')}
    </div>` : ''}

    ${TS.open.admins ? `
    <div class="tpanel" id="tAdminsBox">
      <div class="tpanel__sectitle">${_t("Online admins")}</div>
      <div id="tAdminOnline" class="tpanel__results"></div>
      <div class="tpanel__sectitle">${_t("Admins in charge of this ticket")}</div>
      ${res.admins.map(a => `
        <div class="tpanel__row">
          <span><i class="fa-solid fa-shield"></i> ${esc(a.name || a.identifier)}</span>
          <button class="tpanel__remove" data-rm-admin="${esc(a.identifier)}"><i class="fa-solid fa-xmark"></i></button>
        </div>`).join('') || ('<p class="tpanel__empty">' + _t("No admin is in charge yet.") + '</p>')}
    </div>` : ''}

    <div class="thread scroller" id="tThread"></div>
    <div class="composer">
      <input class="input" id="tMsg" placeholder="${_t("Write your message…")}" maxlength="1000" autocomplete="off">
      <button class="sendbtn" id="tSend"><i class="fa-solid fa-paper-plane"></i></button>
    </div>`;

  paintTicketThread(res.messages || []);

  $('#tStatusSel').addEventListener('change', async e => {
    const val = e.target.value;
    if (val === 'closed' && !(await uiConfirm(_tf('Close ticket #{0} permanently? It can only be closed this way.', t.id)))) {
      e.target.value = t.status;
      return;
    }
    await nui('ticket:setStatus', { id: t.id, status: val });
    loadTicketQueue();
  });
  $('#tPrioSel').addEventListener('change', async e => {
    await nui('ticket:setPriority', { id: t.id, priority: Number(e.target.value) });
    loadTicketQueue();
  });

  $('#tTogglePlayers').addEventListener('click', () => { TS.open.players = !TS.open.players; TS.open.admins = false; paintTicketDetail(); });
  $('#tToggleAdmins').addEventListener('click', () => { TS.open.admins = !TS.open.admins; TS.open.players = false; paintTicketDetail(); });

  const reportLink = $('#tLinkedReport');
  if (reportLink) reportLink.addEventListener('click', () => openLinkedReportView(t.sourceReportId));

  if (TS.open.players) {
    let deb = null;
    $('#tPlayerSearch').addEventListener('input', e => {
      clearTimeout(deb);
      const q = e.target.value.trim();
      deb = setTimeout(async () => {
        const resultsBox = $('#tPlayerResults');
        if (!resultsBox) return;
        if (q.length < 2) { resultsBox.innerHTML = ''; return; }
        const r = await nui('ticket:searchPlayer', { query: q });
        if (myGen !== TS.gen) return;
        const resultsBox2 = $('#tPlayerResults');
        if (!resultsBox2) return;
        const found = (r && r.data) || [];
        resultsBox2.innerHTML = found.map(p => `
          <div class="tpanel__row">
            <span>${esc(p.name)}${p.online ? ' 🟢' : ''}</span>
            <button class="tpanel__add" data-add-player="${esc(p.identifier)}" data-name="${esc(p.name)}">${_t("Add")}</button>
          </div>`).join('') || ('<p class="tpanel__empty">' + _t("No results.") + '</p>');
        $$('[data-add-player]', resultsBox2).forEach(btn => btn.addEventListener('click', async () => {
          await nui('ticket:addParticipant', { id: t.id, identifier: btn.dataset.addPlayer, name: btn.dataset.name });
          paintTicketDetail();
        }));
      }, 300);
    });
    $$('[data-rm-player]', pane).forEach(btn => btn.addEventListener('click', async () => {
      await nui('ticket:removeParticipant', { id: t.id, identifier: btn.dataset.rmPlayer });
      paintTicketDetail();
    }));
  }

  if (TS.open.admins) {
    const r = await nui('ticket:getOnlineAdmins');
    if (myGen !== TS.gen) return;
    const onlineBox = $('#tAdminOnline');
    if (!onlineBox) return;
    const found = (r && r.data) || [];
    onlineBox.innerHTML = found.map(a => `
      <div class="tpanel__row">
        <span>${esc(a.name)}</span>
        <button class="tpanel__add" data-add-admin="${esc(a.identifier)}" data-name="${esc(a.name)}">${_t("Add to ticket")}</button>
      </div>`).join('') || ('<p class="tpanel__empty">' + _t("No admin is online.") + '</p>');
    $$('[data-add-admin]', pane).forEach(btn => btn.addEventListener('click', async () => {
      await nui('ticket:assignAdmin', { id: t.id, identifier: btn.dataset.addAdmin, name: btn.dataset.name });
      paintTicketDetail();
    }));
    $$('[data-rm-admin]', pane).forEach(btn => btn.addEventListener('click', async () => {
      await nui('ticket:unassignAdmin', { id: t.id, identifier: btn.dataset.rmAdmin });
      paintTicketDetail();
    }));
  }

  const doSend = async () => {
    const inp = $('#tMsg');
    const text = inp.value.trim();
    if (!text) return;
    inp.value = '';
    const r = await nui('ticket:sendMessage', { id: t.id, text });
    if (r && r.r) paintTicketDetail();
    else { toast((r && r.msg) || _t("The message was not sent."), 'bad'); inp.value = text; }
  };
  $('#tSend').addEventListener('click', doSend);
  $('#tMsg').addEventListener('keydown', e => { if (e.key === 'Enter') doSend(); });
}

function paintTicketThread(messages) {
  const box = $('#tThread');
  if (!box) return;
  if (!messages.length) {
    box.innerHTML = `<div class="empty"><p>${_t("No messages yet.")}</p></div>`;
    return;
  }
  box.innerHTML = messages.map(m => {
    if (m.is_system) return `<div class="msg msg--sys"><div class="msg__body">${esc(m.message)}</div></div>`;
    const side = m.is_admin ? 'msg--me' : 'msg--them';
    return `<div class="msg ${side}">
      <div class="msg__who">${esc(m.name || '')}${m.is_admin ? ' <i class="fa-solid fa-shield"></i>' : ''}</div>
      <div class="msg__body">${esc(m.message)}</div>
    </div>`;
  }).join('');
  box.scrollTop = box.scrollHeight;
}

async function openLinkedReportView(reportId) {
  const r = await nui('ticket:getLinkedReport', { reportId });
  if (!r || !r.r) return toast(_t("Report not found."), 'bad');
  const rp = r.report;

  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);backdrop-filter:blur(3px);';
  wrap.innerHTML = `
    <div style="width:420px;max-height:70vh;overflow:auto;background:#151a22;border:1px solid #2a323f;border-radius:14px;padding:18px;color:#dfe5ee;font-size:13px;line-height:1.9;box-shadow:0 20px 50px rgba(0,0,0,.5);">
      <div style="font-weight:800;font-size:15px;margin-bottom:10px;display:flex;align-items:center;gap:8px;">
        <i class="fa-solid fa-link"></i> ${_tf('Report #{0}', esc(rp.id))}
      </div>
      <div style="color:#7c8698;font-size:11px;">${_t("Title")}</div><div>${esc(rp.title || '-')}</div>
      <div style="color:#7c8698;font-size:11px;margin-top:8px;">${_t("Type")}</div><div>${esc(rp.category || '-')}</div>
      <div style="color:#7c8698;font-size:11px;margin-top:8px;">${_t("Description")}</div><div>${esc(rp.detail || '-')}</div>
      <div style="color:#7c8698;font-size:11px;margin-top:8px;">${_t("Status")}</div><div>${esc(rp.status || '-')}</div>
      ${rp.adminName ? `<div style="color:#7c8698;font-size:11px;margin-top:8px;">${_t("Handling admin")}</div><div>${esc(rp.adminName)}</div>` : ''}
      <button id="tReportViewClose" style="margin-top:16px;width:100%;padding:8px;border-radius:8px;border:1px solid #3a4553;background:#1d232d;color:#dfe5ee;cursor:pointer;">${_t("Close")}</button>
    </div>`;
  document.body.appendChild(wrap);
  const close = () => wrap.remove();
  wrap.addEventListener('click', e => { if (e.target === wrap) close(); });
  $('#tReportViewClose', wrap).addEventListener('click', close);
}

function openRating(id, adminName) {
  S.rating = { id, value: 0 };
  $('#rateAdminName').textContent = adminName ? _tf('Handled by {0}', adminName) : '';
  $('#rateHint').textContent = _t("Pick a rating");
  $('#rateSend').disabled = true;
  $$('#rateStars .star').forEach(s => s.classList.remove('is-lit'));
  showStage('#ratePanel');
}

const RATE_WORDS = ['', _t("Not satisfied at all"), _t("Could have been better"), _t("Acceptable"), _t("Good"), _t("Excellent")];

$$('#rateStars .star').forEach(star => {
  star.addEventListener('click', () => {
    const v = Number(star.dataset.v);
    S.rating.value = v;
    $$('#rateStars .star').forEach(s => s.classList.toggle('is-lit', Number(s.dataset.v) <= v));
    $('#rateHint').textContent = RATE_WORDS[v];
    $('#rateSend').disabled = false;
  });
});

$('#rateSend').addEventListener('click', async () => {
  if (!S.rating.value) return;
  await nui('rate', { id: S.rating.id, rating: S.rating.value });
  hideAll();
  toast(_t("Thanks for your rating."), 'ok');
});

$('#rateSkip').addEventListener('click', () => { nui('exit'); hideAll(); });

$$('#userPanel .tab').forEach(t => t.addEventListener('click', () => {
  S.userView = t.dataset.view; renderUser();
}));
$$('#adminPanel .tab').forEach(t => t.addEventListener('click', () => {
  S.adminView = t.dataset.view; renderAdmin();
}));

$('#userClose').addEventListener('click',  () => { nui('exit'); hideAll(); });
$('#adminClose').addEventListener('click', () => { nui('exit'); hideAll(); });

$$('#siteLinkUser, #siteLinkAdmin').forEach(b => b.addEventListener('click', () => {
  const text = S.cfg.site;
  navigator.clipboard?.writeText(text).catch(() => {});
  nui('copy', { text });
  toast(_tf('Site address copied: {0}', text), 'ok');
}));

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const anyOpen = ['#userPanel', '#adminPanel', '#ratePanel']
    .some(s => !$(s).classList.contains('hidden'));
  if (!anyOpen) return;
  nui('exit');
  hideAll();
});


const AUDIT_KINDS = {
  create:    { i: 'fa-flag',            c: '#6AA9FF', t: 'New report' },
  accept:    { i: 'fa-check',           c: '#3DDC97', t: 'Accepted' },
  close:     { i: 'fa-flag-checkered',  c: '#3DDC97', t: 'Closed' },
  archive:   { i: 'fa-box-archive',     c: '#878C9B', t: 'Archived' },
  delete:    { i: 'fa-trash',           c: '#FF5C6C', t: 'Deleted' },
  rate:      { i: 'fa-star',            c: '#E8B84A', t: 'Rated' },
  ban:       { i: 'fa-gavel',           c: '#FF5C6C', t: 'Closed with ban' },
  action:    { i: 'fa-bolt',            c: '#A78BFA', t: 'Admin action' },
  autoclose: { i: 'fa-hourglass-half',  c: '#FFB020', t: 'Auto-closed' },
};
let auditRows = [];
let auditTimer = null;

function auditDate(ts) {
  const d = new Date(Number(ts) * 1000);
  return d.toLocaleDateString(document.documentElement.lang === 'fa' ? 'fa-IR' : undefined, { month: 'short', day: 'numeric' });
}

function auditCsv(rows) {
  const q = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  return ['time,event,report,actor,target,detail'].concat(rows.map(r =>
    [new Date(Number(r.at) * 1000).toISOString(), r.kind, r.report_id || '', r.actor || '', r.target || '', r.detail || ''].map(q).join(','))).join('\n');
}

function copyText(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (e) { return false; }
}

function paintAudit() {
  const host = $('#auditList');
  if (!host) return;
  if (!auditRows.length) {
    host.innerHTML = `<div class="empty"><i class="fa-solid fa-clock-rotate-left"></i>
      <h3>${_t("No activity yet")}</h3><p>${_t("Report events appear here as soon as they happen.")}</p></div>`;
    return;
  }
  host.innerHTML = auditRows.map(r => {
    const k = AUDIT_KINDS[r.kind] || { i: 'fa-circle', c: '#878C9B', t: r.kind };
    const who = [r.actor, r.target ? '→ ' + r.target : ''].filter(Boolean).join(' ');
    return `<div class="ev" style="--c:${k.c}">
      <span class="ev__ic"><i class="fa-solid ${k.i}"></i></span>
      <div><div class="ev__t">${esc(_t(k.t))}${r.report_id ? ' #' + esc(r.report_id) : ''}</div>
           <div class="ev__d">${esc([who, r.detail].filter(Boolean).join(' · '))}</div></div>
      <div class="ev__time"><b>${esc(clock(r.at))}</b>${esc(auditDate(r.at))}</div>
    </div>`;
  }).join('');
}

async function loadAudit() {
  const res = await nui('audit', { kind: S.auditKind, q: S.auditQ, limit: 200 });
  auditRows = (res && res.r && Array.isArray(res.data)) ? res.data : [];
  paintAudit();
  const c = $('#auditCount');
  if (c) c.textContent = auditRows.length;
}

async function renderAudit(body) {
  body.className = 'body';
  const kinds = ['all'].concat(Object.keys(AUDIT_KINDS));
  body.innerHTML = `
    <div class="audit">
      <div class="audit__tools">
        <input class="search" id="auditSearch" placeholder="${_t("Search player, admin or report…")}" value="${esc(S.auditQ)}" autocomplete="off">
        <div class="chips">
          ${kinds.map(k => `<button type="button" class="chipbtn" data-kind="${k}" aria-pressed="${S.auditKind === k}">${k === 'all' ? _t("All") : _t(AUDIT_KINDS[k].t)}</button>`).join('')}
        </div>
        <span style="flex:1"></span>
        <span class="kbd" id="auditCount">0</span>
        <button type="button" class="btn btn--ghost btn--sm" id="auditCopy"><i class="fa-solid fa-copy"></i> ${_t("Copy CSV")}</button>
      </div>
      <div class="audit__list scroller" id="auditList">${SKEL}</div>
    </div>`;
  $('#auditSearch').addEventListener('input', e => {
    S.auditQ = e.target.value;
    clearTimeout(auditTimer);
    auditTimer = setTimeout(loadAudit, 250);
  });
  $$('[data-kind]', body).forEach(b => b.addEventListener('click', () => {
    S.auditKind = b.dataset.kind;
    $$('[data-kind]', body).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    loadAudit();
  }));
  $('#auditCopy').addEventListener('click', () => {
    toast(copyText(auditCsv(auditRows)) ? _t("Copied to clipboard.") : _t("Could not copy."), 'ok');
  });
  loadAudit();
}

window.addEventListener('message', ev => {
  const d = ev.data || {};
  if (!d._uniqueReport) return;
  if (d.i18n) __setLocale(d.i18n);

  switch (d.ureport) {
    case 'showUserPanel':
      applyConfig(d.config);
      {

        const viaChat = !!(d.config && d.config.chatBridge);
        const tab = $('#tabCompose');
        if (tab) tab.hidden = viaChat;
        const tabMine = $('#tabMine');
        if (tabMine) tabMine.hidden = viaChat;
        S.userView = viaChat ? 'ticket' : 'compose';
      }
      showStage('#userPanel');
      renderUser();
      break;

    case 'showAdminPanel':
      applyConfig(d.config);
      showStage('#adminPanel');
      renderAdmin();
      break;

    case 'openTicketsTab':
      S.adminView = 'tickets';
      if (!$('#adminPanel').classList.contains('hidden')) renderAdmin();
      break;

    case 'hideAll':
      hideAll();
      break;

    case 'refreshList':
      if (!$('#adminPanel').classList.contains('hidden') &&
          (S.adminView === 'queue' || S.adminView === 'archive')) {
        renderAdmin();
      }
      break;

    case 'refreshChat':
      if (d.side === 'admin') {
        if (!$('#adminPanel').classList.contains('hidden') && S.adminView === 'active') renderAdmin();
        else $('#adminUnread').hidden = false;
      } else {
        if (!$('#userPanel').classList.contains('hidden') && S.userView === 'mine') renderUser();
        else $('#userUnread').hidden = false;
      }
      break;

    case 'activeClosed':
      if (!$('#adminPanel').classList.contains('hidden') && S.adminView === 'active') {
        S.adminView = 'queue';
        renderAdmin();
      }
      break;

    case 'askRating':
      openRating(d.id, d.adminName);
      break;

    case 'ping':

      if (d.kind === 'new')    $('#adminUnread').hidden = false;
      if (d.kind === 'accept') $('#userUnread').hidden  = false;
      break;
  }
});

(function () {
  function fit() {
    var z = Math.max(0.55, Math.min(innerHeight / 1080, innerWidth / 1920, 1.6));
    document.querySelectorAll('.shell').forEach(function (el) {
      el.style.zoom = z;
      var cs = getComputedStyle(document.documentElement);
      var W = parseInt(cs.getPropertyValue('--uq-w'), 10) || 1240;
      var H = parseInt(cs.getPropertyValue('--uq-h'), 10) || 780;
      el.style.width  = Math.min(W, innerWidth  * 0.94 / z) + 'px';
      el.style.height = Math.min(H, innerHeight * 0.92 / z) + 'px';
    });
  }
  window.addEventListener('resize', fit);
  window.addEventListener('uq-theme', fit);
  window.addEventListener('message', function () { setTimeout(fit, 0); });
  fit();
})();
