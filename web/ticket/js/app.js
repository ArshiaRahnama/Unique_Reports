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

(function () {
  'use strict';

  var ICON = {
    link: '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 14.5 14.5 9.5"/><path d="M11 6.5 12.6 4.9a3.5 3.5 0 1 1 5 5L16 11.4"/><path d="M13 17.5 11.4 19a3.5 3.5 0 1 1-5-5L8 12.6"/></svg>',
    shield: '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4.5 6v6c0 4.5 3.2 7.6 7.5 9 4.3-1.4 7.5-4.5 7.5-9V6Z"/></svg>',
    lock: '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    check: '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7 10 18l-5-5"/></svg>',
    bell: '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6"/><path d="M10 21a2 2 0 0 0 4 0"/></svg>',
  };

  var state = {
    isAdmin: false,
    categories: [], priorities: [], statuses: [],
    tickets: [],
    current: null,
    filterStatus: 'all',
    filterMine: false,
    pendingCloseId: null,
  };

  var $ = function (id) { return document.getElementById(id); };

  function formatId(n) {
    n = parseInt(n, 10) || 0;
    return '#' + String(n).padStart(4, '0');
  }

  function fmtTime(ts) {
    if (!ts) return '';
    var d = new Date(ts * 1000);
    return d.toLocaleString(document.documentElement.lang === 'fa' ? 'fa-IR' : 'en-GB', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
  }

  function post(action, data) {
    return fetch('https://' + ((typeof GetParentResourceName === 'function') ? GetParentResourceName() : 'Unique_Reports') + '/ticket:' + action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify(data || {}),
    }).then(function (r) { return r.json(); }).catch(function () { return { r: false }; });
  }

  window.addEventListener('message', function (event) {
    var data = event.data || {};
    if (!data._uniqueTicket) return;
    if (data.i18n) __setLocale(data.i18n);

    if (data.uticket === 'open') {
      state.isAdmin = !!data.admin;
      $('backdrop').classList.remove('hidden');
      $('brandSub').textContent = state.isAdmin ? _t("Ticket management panel") : _t("Player panel");
      $('adminTabs').classList.toggle('hidden', !state.isAdmin);
      $('fromReportBox').classList.toggle('hidden', !state.isAdmin);
      loadConfig().then(refreshList);
    } else if (data.uticket === 'close') {
      $('backdrop').classList.add('hidden');
      closeAllModals();
    } else if (data.uticket === 'live') {
      if (state.current && state.current.ticket.id === data.id) {
        applyDetail(data.detail);
      }
      refreshList();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!$('modalBackdrop').classList.contains('hidden')) { closeAllModals(); return; }
    requestClose();
  });

  function requestClose() {
    post('exit');
    $('backdrop').classList.add('hidden');
  }
  $('btnClose').addEventListener('click', requestClose);

  function tickClock() {
    $('liveClock').textContent = new Date().toLocaleTimeString(document.documentElement.lang === 'fa' ? 'fa-IR' : 'en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  setInterval(tickClock, 1000);
  tickClock();

  function loadConfig() {
    return post('config').then(function (res) {
      state.categories = res.categories || [];
      state.priorities = res.priorities || [];
      state.statuses = res.statuses || [];

      $('newCategory').innerHTML = state.categories.map(function (c) {
        return '<option value="' + c.id + '">' + c.label + '</option>';
      }).join('');

      var prioOpts = state.priorities.map(function (p) {
        return '<option value="' + p.id + '">' + p.label + '</option>';
      }).join('');
      $('newPriority').innerHTML = prioOpts;
      $('prioritySelect').innerHTML = prioOpts;

      $('statusSelect').innerHTML = state.statuses.map(function (s) {
        return '<option value="' + s.id + '">' + s.label + '</option>';
      }).join('');
    });
  }

  function statusLabel(id) {
    var s = state.statuses.filter(function (x) { return x.id === id; })[0];
    return s ? s.label : id;
  }
  function categoryLabel(id) {
    var c = state.categories.filter(function (x) { return x.id === id; })[0];
    return c ? c.label : id;
  }
  function priorityLabel(id) {
    var p = state.priorities.filter(function (x) { return x.id === parseInt(id, 10); })[0];
    return p ? p.label : id;
  }

  function refreshList() {
    var call = state.isAdmin
      ? post('getAll', { status: state.filterStatus, mine: state.filterMine })
      : post('getMine');

    call.then(function (res) {
      state.tickets = (res && res.data) || [];
      renderList();
    });
  }

  function renderList() {
    var host = $('ticketList');
    if (!state.tickets.length) {
      host.innerHTML = ('<div class="pick-empty">' + _t("There are no tickets.") + '</div>');
      return;
    }
    host.innerHTML = state.tickets.map(function (t) {
      var active = state.current && state.current.ticket.id === t.id ? ' active' : '';
      return (
        '<div class="ticket-card status-' + t.status + active + '" data-id="' + t.id + '">' +
          '<div class="tc-top">' +
            '<span class="tc-title">' + escapeHtml(t.title) + '</span>' +
            '<span class="tc-num">' + formatId(t.id) + '</span>' +
          '</div>' +
          '<div class="tc-meta">' +
            '<span><span class="tc-prio badge prio-' + t.priority + '" style="width:6px;height:6px;padding:0;border:none;background:currentColor;"></span>' + categoryLabel(t.category) + '</span>' +
            '<span>' + escapeHtml(t.creator.name || '') + '</span>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    Array.prototype.forEach.call(host.querySelectorAll('.ticket-card'), function (el) {
      el.addEventListener('click', function () { openTicket(parseInt(el.dataset.id, 10)); });
    });
  }

  $('adminTabs').addEventListener('click', function (e) {
    var btn = e.target.closest('.tab');
    if (!btn) return;
    Array.prototype.forEach.call($('adminTabs').querySelectorAll('.tab'), function (b) { b.classList.remove('active'); });
    btn.classList.add('active');
    if (btn.dataset.mine) {
      state.filterMine = true; state.filterStatus = 'all';
    } else {
      state.filterMine = false; state.filterStatus = btn.dataset.status;
    }
    refreshList();
  });

  function openTicket(id) {
    post('getDetail', { id: id }).then(function (res) {
      if (!res || !res.r) return;
      applyDetail(res);
      $('emptyState').classList.add('hidden');
      $('ticketView').classList.remove('hidden');
      renderList();
    });
  }

  function applyDetail(detail) {
    state.current = detail;
    var t = detail.ticket;

    $('dTitle').textContent = t.title;
    $('dId').textContent = formatId(t.id);
    $('dStatus').textContent = statusLabel(t.status);
    $('dStatus').className = 'badge st-' + t.status;
    $('dPriority').textContent = priorityLabel(t.priority);
    $('dPriority').className = 'badge prio-' + t.priority;
    $('dCategory').textContent = categoryLabel(t.category);
    $('dCreator').textContent = '👤 ' + (t.creator.name || '-');

    var reportBtn = $('dReportLink');
    if (t.sourceReportId) {
      reportBtn.classList.remove('hidden');
      $('dReportLinkText').textContent = (_t("Source report") + ' ') + formatId(t.sourceReportId).replace('#', '#R');
      reportBtn.onclick = function () { openLinkedReport(t.sourceReportId); };
    } else {
      reportBtn.classList.add('hidden');
    }

    var closedInfo = $('dClosedInfo');
    if (t.status === 'closed' && t.closedAt) {
      closedInfo.classList.remove('hidden');
      closedInfo.innerHTML = ICON.lock + ('<span>' + _t("Closed by") + ' ') + escapeHtml(t.closedBy || '-') + (' ' + _t("at") + ' ') + fmtTime(t.closedAt) + '</span>';
    } else {
      closedInfo.classList.add('hidden');
    }

    $('adminControls').classList.toggle('hidden', !state.isAdmin);
    $('statusSelect').value = t.status;
    $('prioritySelect').value = t.priority;

    $('participantChips').innerHTML = (detail.participants || []).map(function (p) {
      return '<span class="chip">' + escapeHtml(p.name || p.identifier) + '</span>';
    }).join('') || '<span class="chip">—</span>';

    $('adminChips').innerHTML = (detail.admins || []).map(function (a) {
      return '<span class="chip admin-chip">' + ICON.shield + escapeHtml(a.name || a.identifier) + '</span>';
    }).join('') || '<span class="chip">—</span>';

    renderThread(detail.messages || []);
  }

  function renderThread(messages) {
    var host = $('thread');
    host.innerHTML = messages.map(function (m) {
      if (m.is_system) {
        return '<div class="msg system">' + escapeHtml(m.message) + '</div>';
      }
      var cls = m.is_admin ? 'from-admin' : 'from-player';
      return (
        '<div class="msg ' + cls + '">' +
          '<div class="m-meta">' + escapeHtml(m.name || '') + (m.is_admin ? ' ' + ICON.shield : '') + '</div>' +
          escapeHtml(m.message) +
        '</div>'
      );
    }).join('');
    host.scrollTop = host.scrollHeight;
  }

  $('statusSelect').addEventListener('change', function () {
    if (!state.current) return;
    var newStatus = this.value;
    if (newStatus === 'closed') {
      state.pendingCloseId = state.current.ticket.id;
      this.value = state.current.ticket.status;
      openModal('modalConfirmClose');
      return;
    }
    post('setStatus', { id: state.current.ticket.id, status: newStatus });
  });

  $('btnConfirmClose').addEventListener('click', function () {
    if (!state.pendingCloseId) return;
    post('setStatus', { id: state.pendingCloseId, status: 'closed' }).then(function () {
      closeAllModals();
      toast((_t("Ticket") + ' ') + formatId(state.pendingCloseId) + (' ' + _t("closed.")));
      state.pendingCloseId = null;
    });
  });

  $('prioritySelect').addEventListener('change', function () {
    if (!state.current) return;
    post('setPriority', { id: state.current.ticket.id, priority: parseInt(this.value, 10) });
  });

  $('replyForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var input = $('replyInput');
    var text = input.value.trim();
    if (!text || !state.current) return;
    post('sendMessage', { id: state.current.ticket.id, text: text }).then(function (res) {
      if (res && res.r) input.value = '';
    });
  });

  $('btnNew').addEventListener('click', function () { openModal('modalNew'); });
  $('btnSubmitNew').addEventListener('click', function () {
    var title = $('newTitle').value.trim();
    var message = $('newMessage').value.trim();
    if (!title || !message) return toast(_t("Fill in the title and description."));
    post('create', { title: title, category: $('newCategory').value, priority: parseInt($('newPriority').value, 10), message: message }).then(function (res) {
      if (res && res.r) {
        $('newTitle').value = ''; $('newMessage').value = '';
        closeAllModals();
        refreshList();
        toast((_t("Ticket") + ' ') + formatId(res.id) + (' ' + _t("submitted.")));
      } else {
        toast((res && res.msg) || _t("Error submitting the ticket."));
      }
    });
  });

  $('btnFromReport').addEventListener('click', function () {
    openModal('modalFromReport');
    post('listOpenReports').then(function (res) {
      var host = $('reportList');
      var list = (res && res.data) || [];
      if (!list.length) { host.innerHTML = ('<div class="pick-empty">' + _t("There are no in-game reports.") + '</div>'); return; }
      host.innerHTML = list.map(function (r) {
        return (
          '<div class="pick-row">' +
            '<div><div>#R' + r.id + ' - ' + escapeHtml(r.category || '-') + '</div>' +
            '<div class="pr-sub">' + escapeHtml(r.owner) + ' - ' + escapeHtml((r.detail || '').slice(0, 60)) + '</div></div>' +
            '<button class="btn btn-sm btn-accent" data-report="' + r.id + ('">' + _t("Create ticket") + '</button>') +
          '</div>'
        );
      }).join('');
      Array.prototype.forEach.call(host.querySelectorAll('[data-report]'), function (btn) {
        btn.addEventListener('click', function () {
          post('createFromReport', { reportId: btn.dataset.report }).then(function (res2) {
            if (res2 && res2.r) {
              closeAllModals(); refreshList(); openTicket(res2.id);
              toast((_t("Ticket") + ' ') + formatId(res2.id) + (' ' + _t("created from the report.")));
            } else {
              toast((res2 && res2.msg) || _t("Error."));
            }
          });
        });
      });
    });
  });

  function openLinkedReport(reportId) {
    openModal('modalReportView');
    $('reportViewBody').innerHTML = ('<div class="pick-empty">' + _t("Loading...") + '</div>');
    post('getLinkedReport', { reportId: reportId }).then(function (res) {
      if (!res || !res.r) { $('reportViewBody').innerHTML = ('<div class="pick-empty">' + _t("Report not found.") + '</div>'); return; }
      var r = res.report;
      $('reportViewBody').innerHTML =
        ('<div class="rv-row"><div class="rv-label">' + _t("Title") + '</div>') + escapeHtml(r.title || '-') + '</div>' +
        ('<div class="rv-row"><div class="rv-label">' + _t("Type") + '</div>') + escapeHtml(r.category || '-') + '</div>' +
        ('<div class="rv-row"><div class="rv-label">' + _t("Description") + '</div>') + escapeHtml(r.detail || '-') + '</div>' +
        ('<div class="rv-row"><div class="rv-label">' + _t("Status") + '</div>') + escapeHtml(r.status || '-') + '</div>' +
        (r.adminName ? ('<div class="rv-row"><div class="rv-label">' + _t("Handling admin") + '</div>') + escapeHtml(r.adminName) + '</div>' : '') +
        ('<div class="rv-row"><div class="rv-label">' + _t("Date submitted") + '</div>') + fmtTime(r.createdAt) + '</div>';
    });
  }

  $('btnManagePlayers').addEventListener('click', function () {
    openModal('modalPlayers');
    $('playerSearch').value = '';
    $('playerResults').innerHTML = '';
    renderCurrentParticipants();
  });

  var searchDebounce = null;
  $('playerSearch').addEventListener('input', function () {
    clearTimeout(searchDebounce);
    var q = this.value.trim();
    searchDebounce = setTimeout(function () {
      if (q.length < 2) { $('playerResults').innerHTML = ''; return; }
      post('searchPlayer', { query: q }).then(function (res) {
        var list = (res && res.data) || [];
        var host = $('playerResults');
        if (!list.length) { host.innerHTML = ('<div class="pick-empty">' + _t("No results.") + '</div>'); return; }
        host.innerHTML = list.map(function (p) {
          return (
            '<div class="pick-row">' +
              '<div>' + escapeHtml(p.name) + (p.online ? ' 🟢' : '') + '</div>' +
              '<button class="btn btn-sm btn-accent" data-add-player="' + p.identifier + '" data-name="' + escapeHtml(p.name) + ('">' + _t("Add") + '</button>') +
            '</div>'
          );
        }).join('');
        Array.prototype.forEach.call(host.querySelectorAll('[data-add-player]'), function (btn) {
          btn.addEventListener('click', function () {
            post('addParticipant', { id: state.current.ticket.id, identifier: btn.dataset.addPlayer, name: btn.dataset.name })
              .then(function () { renderCurrentParticipants(); });
          });
        });
      });
    }, 300);
  });

  function renderCurrentParticipants() {
    var host = $('playerCurrent');
    var list = (state.current && state.current.participants) || [];
    if (!list.length) { host.innerHTML = ('<div class="pick-empty">' + _t("No players have been added yet.") + '</div>'); return; }
    host.innerHTML = list.map(function (p) {
      return (
        '<div class="pick-row">' +
          '<div>' + escapeHtml(p.name || p.identifier) + ' <span class="pr-sub">(' + p.role + ')</span></div>' +
          (p.role !== 'creator' ? '<button class="btn btn-sm btn-danger" data-remove-player="' + p.identifier + ('">' + _t("Delete") + '</button>') : '') +
        '</div>'
      );
    }).join('');
    Array.prototype.forEach.call(host.querySelectorAll('[data-remove-player]'), function (btn) {
      btn.addEventListener('click', function () {
        post('removeParticipant', { id: state.current.ticket.id, identifier: btn.dataset.removePlayer })
          .then(function () { renderCurrentParticipants(); });
      });
    });
  }

  $('btnManageAdmins').addEventListener('click', function () {
    openModal('modalAdmins');
    post('getOnlineAdmins').then(function (res) {
      var list = (res && res.data) || [];
      var host = $('adminOnlineList');
      if (!list.length) { host.innerHTML = ('<div class="pick-empty">' + _t("No admin is online.") + '</div>'); return; }
      host.innerHTML = list.map(function (a) {
        return (
          '<div class="pick-row">' +
            '<div>' + escapeHtml(a.name) + '</div>' +
            '<button class="btn btn-sm btn-accent" data-add-admin="' + a.identifier + '" data-name="' + escapeHtml(a.name) + ('">' + _t("Add to ticket") + '</button>') +
          '</div>'
        );
      }).join('');
      Array.prototype.forEach.call(host.querySelectorAll('[data-add-admin]'), function (btn) {
        btn.addEventListener('click', function () {
          post('assignAdmin', { id: state.current.ticket.id, identifier: btn.dataset.addAdmin, name: btn.dataset.name })
            .then(function () { renderCurrentAdmins(); });
        });
      });
    });
    renderCurrentAdmins();
  });

  function renderCurrentAdmins() {
    var host = $('adminCurrent');
    var list = (state.current && state.current.admins) || [];
    if (!list.length) { host.innerHTML = ('<div class="pick-empty">' + _t("No admin is in charge of this ticket yet.") + '</div>'); return; }
    host.innerHTML = list.map(function (a) {
      return (
        '<div class="pick-row">' +
          '<div>' + ICON.shield + escapeHtml(a.name || a.identifier) + '</div>' +
          '<button class="btn btn-sm btn-danger" data-remove-admin="' + a.identifier + ('">' + _t("Delete") + '</button>') +
        '</div>'
      );
    }).join('');
    Array.prototype.forEach.call(host.querySelectorAll('[data-remove-admin]'), function (btn) {
      btn.addEventListener('click', function () {
        post('unassignAdmin', { id: state.current.ticket.id, identifier: btn.dataset.removeAdmin })
          .then(function () { renderCurrentAdmins(); });
      });
    });
  }

  function openModal(id) {
    $('modalBackdrop').classList.remove('hidden');
    Array.prototype.forEach.call(document.querySelectorAll('.modal'), function (m) { m.classList.add('hidden'); });
    $(id).classList.remove('hidden');
  }
  function closeAllModals() {
    $('modalBackdrop').classList.add('hidden');
    Array.prototype.forEach.call(document.querySelectorAll('.modal'), function (m) { m.classList.add('hidden'); });
  }
  $('modalBackdrop').addEventListener('click', function (e) { if (e.target === this) closeAllModals(); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-close]'), function (btn) {
    btn.addEventListener('click', closeAllModals);
  });

  function toast(msg) {
    var el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = ICON.bell + '<span>' + escapeHtml(msg) + '</span>';
    $('toastHost').appendChild(el);
    setTimeout(function () { el.remove(); }, 4000);
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
})();

(function () {
  function fit() {
    var z = Math.max(0.55, Math.min(innerHeight / 1080, innerWidth / 1920, 1.6));
    document.querySelectorAll('#tablet').forEach(function (el) {
      el.style.zoom = z;
      el.style.width  = Math.min(1220, innerWidth  * 0.94 / z) + 'px';
      el.style.height = Math.min(800, innerHeight * 0.92 / z) + 'px';
    });
  }
  window.addEventListener('resize', fit);
  window.addEventListener('message', function () { setTimeout(fit, 0); });
  fit();
})();
