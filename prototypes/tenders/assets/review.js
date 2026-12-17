window.VYP_REVIEW_CONFIG = window.VYP_REVIEW_CONFIG || { remote: { kind: 'textdb', url: 'https://textdb.dev/api/data/tnd-review-l78544' }, lsPrefix: 'tndReview.v1.' };
/* Режим замечаний для дизайн-ревью прототипа «Агент Тендеров».
   Инструмент ревьюера: не часть макета BusinessPad. Подключается отдельным файлом, код прототипа не меняет.
   Замечания хранятся через адаптеры: localStorage (кэш) + общее хранилище (REMOTE). */
(function () {
  'use strict';
  if (window.__vypReview) return;
  var CFG = window.VYP_REVIEW_CONFIG || {};
  // Общее хранилище. kind: 'textdb' (textdb.dev, без авторизации, CORS) или 'http' (свой бэкенд: GET url -> JSON, POST url -> JSON).
  // null: только localStorage + выгрузка/загрузка JSON.
  var REMOTE = CFG.remote === undefined ? { kind: 'textdb', url: 'https://textdb.dev/api/data/vyp-review-1e31burvqv' } : CFG.remote;
  var POLL_MS = CFG.pollMs || 15000;
  var PFX = CFG.lsPrefix || 'vypReview.v1.';
  var LS_C = PFX + 'comments', LS_A = PFX + 'author';

  /* ---------- утилиты ---------- */
  var mem = {};
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return mem[k] || null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { mem[k] = v; } }
  function nowIso() { return new Date().toISOString(); }
  function uid() { return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function q(s, r) { return (r || document).querySelector(s); }
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'class') e.className = attrs[k];
      else if (k === 'text') e.textContent = attrs[k];
      else if (k.indexOf('on') === 0) e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined) e.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function fmtDate(iso) {
    var d = new Date(iso); if (isNaN(d)) return '';
    return d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  function fmtTime(d) { return d.toLocaleTimeString('ru-RU'); }

  /* ---------- модель замечания ---------- */
  function clean(o) {
    if (!o || typeof o !== 'object' || typeof o.id !== 'string' || !/^[\w-]{3,40}$/.test(o.id)) return null;
    function s(v, n) { return typeof v === 'string' ? v.slice(0, n) : ''; }
    function num(v, a, b) { v = +v; return isFinite(v) ? Math.min(b, Math.max(a, v)) : 0; }
    var created = s(o.createdAt, 30) || nowIso();
    return {
      id: o.id, n: Math.max(0, parseInt(o.n, 10) || 0), kind: o.kind === 'scr' ? 'scr' : 'uc',
      ctxId: s(o.ctxId, 60), ctxTitle: s(o.ctxTitle, 200),
      step: Math.max(1, parseInt(o.step, 10) || 1), stepTotal: Math.max(1, parseInt(o.stepTotal, 10) || 1),
      screenKey: s(o.screenKey, 120),
      x: num(o.x, 0, 100), y: num(o.y, 0, 100), sy: num(o.sy, 0, 100000),
      selector: s(o.selector, 300), elText: s(o.elText, 80),
      text: s(o.text, 2000), author: s(o.author, 60),
      createdAt: created, updatedAt: s(o.updatedAt, 30) || created,
      status: o.status === 'fixed' ? 'fixed' : 'open', deleted: !!o.deleted
    };
  }
  function newer(a, b) { return a.updatedAt > b.updatedAt || (a.updatedAt === b.updatedAt && a.deleted && !b.deleted); }
  function mergeLists(a, b) {
    var m = {};
    [a, b].forEach(function (l) { (l || []).forEach(function (it) { var c = m[it.id]; if (!c || newer(it, c)) m[it.id] = it; }); });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (x, y) { return x.createdAt < y.createdAt ? -1 : x.createdAt > y.createdAt ? 1 : x.id < y.id ? -1 : 1; });
  }
  function sameLists(a, b) {
    if (a.length !== b.length) return false;
    var m = {}; a.forEach(function (i) { m[i.id] = i; });
    return b.every(function (i) { var c = m[i.id]; return c && c.updatedAt === i.updatedAt && c.deleted === i.deleted; });
  }
  function containsAll(list, items) {
    var m = {}; list.forEach(function (i) { m[i.id] = i; });
    return items.every(function (i) { var c = m[i.id]; return c && c.updatedAt >= i.updatedAt; });
  }
  function parseDoc(t) {
    if (!t || !t.trim()) return [];
    var d = JSON.parse(t);
    if (typeof d === 'string') d = JSON.parse(d);
    var arr = Array.isArray(d) ? d : d && d.comments;
    if (!Array.isArray(arr)) throw new Error('bad format');
    return arr.map(clean).filter(Boolean);
  }
  function fetchT(url, opt) {
    var ctl = new AbortController(); var t = setTimeout(function () { ctl.abort(); }, 9000);
    opt = opt || {}; opt.signal = ctl.signal;
    return fetch(url, opt).then(function (r) { clearTimeout(t); return r; }, function (e) { clearTimeout(t); throw e; });
  }

  /* ---------- адаптеры хранилища: единый интерфейс load() / save(items) / list() ---------- */
  // save(items) = слияние по id (побеждает больший updatedAt), возвращает итоговый список.
  function LocalAdapter() { this.kind = 'local'; this._list = []; }
  LocalAdapter.prototype.load = function () {
    var out = [];
    try { out = JSON.parse(lsGet(LS_C) || '[]').map(clean).filter(Boolean); } catch (e) { out = []; }
    this._list = out; return Promise.resolve(out);
  };
  LocalAdapter.prototype.save = function (items) {
    var self = this;
    return this.load().then(function (cur) { self._list = mergeLists(cur, items); lsSet(LS_C, JSON.stringify(self._list)); return self._list; });
  };
  LocalAdapter.prototype.list = function () { return this._list; };

  // Общий JSON-документ по URL. read-merge-write с проверкой: если между чтением и записью
  // кто-то дописал своё, перечитываем и сливаем заново (до 3 попыток).
  function RemoteAdapter(cfg) { this.kind = cfg.kind; this.url = cfg.url; this._list = []; }
  RemoteAdapter.prototype.load = function () {
    var self = this;
    return fetchT(this.url, { cache: 'no-store' }).then(function (r) {
      if (r.status === 404) return '';
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    }).then(function (t) { self._list = parseDoc(t); return self._list; });
  };
  RemoteAdapter.prototype._write = function (list) {
    var body = JSON.stringify({ v: 1, comments: list });
    // text/plain: простой CORS-запрос без preflight
    return fetchT(this.url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: body }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
    });
  };
  RemoteAdapter.prototype.save = function (items) {
    var self = this, attempt = 0;
    function step() {
      return self.load().then(function (remote) {
        var merged = mergeLists(remote, items);
        if (sameLists(remote, merged)) return merged;
        return self._write(merged).then(function () { return self.load(); }).then(function (check) {
          if (containsAll(check, items)) return mergeLists(check, items);
          if (++attempt >= 3) throw new Error('conflict');
          return step();
        });
      });
    }
    return step();
  };
  RemoteAdapter.prototype.list = function () { return this._list; };

  /* ---------- хранилище: localStorage как кэш + общий адаптер ---------- */
  var local = new LocalAdapter();
  var remote = REMOTE ? new RemoteAdapter(REMOTE) : null;
  var S = { items: [], status: remote ? 'busy' : 'local', lastSync: null, pending: 0, ver: 0, busy: false, again: false, timer: null, listeners: [] };
  function changed() { S.ver++; S.listeners.forEach(function (f) { try { f(); } catch (e) { } }); }
  function setItems(list) { S.items = list; changed(); }
  function visibleItems() { return S.items.filter(function (i) { return !i.deleted; }); }

  function sync() {
    if (!remote) return Promise.resolve();
    if (S.busy) { S.again = true; return Promise.resolve(); }
    S.busy = true; S.status = 'busy'; changed();
    return local.save(S.items).then(function (loc) {
      return remote.save(loc).then(function (merged) {
        return local.save(merged).then(function (all) { setItems(all); S.status = 'ok'; S.lastSync = new Date(); S.pending = 0; });
      });
    }).catch(function () {
      S.status = 'offline';
      var m = {}; remote.list().forEach(function (i) { m[i.id] = i; });
      S.pending = S.items.filter(function (i) { var r = m[i.id]; return !r || r.updatedAt !== i.updatedAt; }).length;
      changed();
    }).then(function () { S.busy = false; if (S.again) { S.again = false; return sync(); } });
  }
  function upsert(item) {
    item.updatedAt = nowIso();
    local.save([item]).then(function (all) { setItems(all); sync(); });
  }
  function nextN() { return S.items.reduce(function (m, i) { return Math.max(m, i.n || 0); }, 0) + 1; }
  var store = {
    load: function () { return local.load().then(function (l) { setItems(l); return sync().then(function () { return S.items; }); }); },
    save: upsert,
    list: function () { return visibleItems(); },
    sync: sync
  };

  /* ---------- контекст прототипа (читаем из каркаса, его не меняем) ---------- */
  function frame() { return q('iframe'); }
  function frameRect() {
    var f = frame(); if (!f) return null;
    var r = f.getBoundingClientRect();
    return r.width > 20 && r.height > 20 ? r : null;
  }
  function frameDoc() { try { var f = frame(); return f && f.contentDocument && f.contentWindow.location.href ? f.contentDocument : null; } catch (e) { return null; } }
  function frameScroll() { try { var d = frameDoc(); return d ? (d.scrollingElement || d.documentElement).scrollTop : 0; } catch (e) { return 0; } }
  function curCtx() {
    var t = q('[data-testid=head-title]'), p = q('[data-testid=head-pos]');
    var title = t ? t.textContent.replace(/\s+/g, ' ').trim() : '';
    var m = /^(UC-[^\s«]+|SCR-[^\s«]+)/.exec(title);
    if (!m) return null;
    var pm = /(\d+)\s+из\s+(\d+)/.exec(p ? p.textContent : '');
    var hash = ''; try { hash = decodeURIComponent(frame().contentWindow.location.hash.slice(1)); } catch (e) { }
    var kind = m[1].indexOf('UC-') === 0 ? 'uc' : 'scr';
    var cut = /^(.*?»)/.exec(title);
    return { kind: kind, id: m[1], title: cut ? cut[1] : title, step: kind === 'uc' && pm ? +pm[1] : 1, total: kind === 'uc' && pm ? +pm[2] : 1, screenKey: hash || m[1] };
  }
  function matches(c, cur) {
    if (!cur || c.ctxId !== cur.id) return false;
    return c.kind === 'uc' ? c.step === cur.step : true;
  }
  function cssPath(el) {
    var parts = [], n = 0;
    while (el && el.nodeType === 1 && el.tagName !== 'BODY' && el.tagName !== 'HTML' && n < 5) {
      var s = el.tagName.toLowerCase();
      var tid = el.getAttribute('data-testid');
      if (el.id && !/^mui|^:/.test(el.id)) s += '#' + el.id;
      else if (tid) s += '[data-testid="' + tid + '"]';
      else {
        var cls = (typeof el.className === 'string' ? el.className : '').split(/\s+/).filter(function (c) { return c && !/^(css-|Mui)/.test(c); }).slice(0, 2);
        if (cls.length) s += '.' + cls.join('.');
        var sib = el.parentElement ? Array.prototype.filter.call(el.parentElement.children, function (x) { return x.tagName === el.tagName; }) : [];
        if (sib.length > 1) s += ':nth-of-type(' + (sib.indexOf(el) + 1) + ')';
      }
      parts.unshift(s); el = el.parentElement; n++;
    }
    return parts.join(' > ');
  }
  function anchorAt(clientX, clientY, rect) {
    var d = frameDoc(); if (!d) return { selector: '', elText: '' };
    try {
      var el = d.elementFromPoint(clientX - rect.left, clientY - rect.top);
      if (!el) return { selector: '', elText: '' };
      return { selector: cssPath(el), elText: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) };
    } catch (e) { return { selector: '', elText: '' }; }
  }

  /* ---------- состояние UI ---------- */
  var U = { mode: false, panel: false, filter: 'all', onlyCur: false, pop: null, flashId: null, lastSig: '', toastT: null };
  var root = h('div', { class: 'rv-root' });
  var overlay = null, banner = null, pins = h('div', { class: 'rv-pins' }), panelEl = null, popEl = null, btn = null, badge = null;

  function author() { return lsGet(LS_A) || ''; }
  function counts() {
    var v = visibleItems();
    return { all: v.length, open: v.filter(function (i) { return i.status === 'open'; }).length, fixed: v.filter(function (i) { return i.status === 'fixed'; }).length };
  }
  function toast(t) {
    var e = q('.rv-toast', root); if (e) e.remove();
    e = h('div', { class: 'rv-toast', role: 'status', text: t }); root.appendChild(e);
    clearTimeout(U.toastT); U.toastT = setTimeout(function () { e.remove(); }, 3500);
  }

  /* ---------- кнопка в шапке ---------- */
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  function listIcon() { var i = h('span'); i.style.display = 'inline-flex'; i.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>'; return i; }
  function buildBtn() {
    badge = h('span', { class: 'rv-badge', 'data-rv': 'count', text: '0' });
    var ic = h('span'); ic.innerHTML = ICON; ic.style.display = 'inline-flex';
    btn = h('button', { type: 'button', class: 'rv-btn', 'data-rv': 'toggle', 'aria-pressed': 'false', title: 'Режим замечаний для дизайн-ревью (Esc: выйти)', onclick: function () { setMode(!U.mode); } },
      [ic, h('span', { class: 'rv-btn-text', text: 'Замечания' }), badge]);
  }
  function mountBtn() {
    var t = q('[data-testid=ctl-toggle]');
    if (!t || !btn) return;
    if (btn.parentNode !== t.parentNode || btn.nextSibling !== t) t.parentNode.insertBefore(btn, t);
  }

  /* ---------- режим замечаний ---------- */
  function setMode(on) {
    U.mode = on; closePop();
    if (on) { startPoll(); } else { stopPollIfIdle(); }
    render(true);
  }
  function startPoll() {
    if (!remote) return;
    sync();
    if (!S.timer) S.timer = setInterval(function () { if (U.mode || U.panel) sync(); }, POLL_MS);
  }
  function stopPollIfIdle() { if (!U.mode && !U.panel && S.timer) { clearInterval(S.timer); S.timer = null; } }

  function buildOverlay() {
    overlay = h('div', { class: 'rv-overlay', 'data-rv': 'overlay', onclick: onOverlayClick, onwheel: function (e) {
      try { frame().contentWindow.scrollBy(e.deltaX, e.deltaY); } catch (x) { }
    } });
    banner = h('div', { class: 'rv-banner', text: 'Режим замечаний: кликните по месту на макете. Esc: выйти' });
  }
  function onOverlayClick(e) {
    var rect = frameRect(); var cur = curCtx();
    if (!rect || !cur) return;
    var x = (e.clientX - rect.left) / rect.width * 100, y = (e.clientY - rect.top) / rect.height * 100;
    if (U.pop && U.pop.mode !== 'draft') { closePop(); return; }
    var a = anchorAt(e.clientX, e.clientY, rect);
    var keep = U.pop && U.pop.mode === 'draft' ? U.pop : null;
    U.pop = { mode: 'draft', draft: { x: x, y: y, sy: frameScroll(), selector: a.selector, elText: a.elText, ctx: cur },
      text: keep ? keep.text : '', author: keep ? keep.author : author() };
    if (keep) { var ta = q('textarea', popEl); if (ta) U.pop.text = ta.value; var ai = q('input', popEl); if (ai) U.pop.author = ai.value; }
    renderPop(true); render(true);
  }

  /* ---------- пины ---------- */
  function pinPos(c, rect) {
    var top = rect.top + c.y / 100 * rect.height + (c.sy - frameScroll());
    var left = rect.left + c.x / 100 * rect.width;
    return { left: left, top: top, ok: top >= rect.top - 2 && top <= rect.bottom + 2 };
  }
  function renderPins(rect, cur) {
    pins.textContent = '';
    if (!rect || !(U.mode || U.panel || U.flashId)) return;
    var panelLeft = panelEl ? panelEl.getBoundingClientRect().left : Infinity;
    visibleItems().filter(function (c) { return matches(c, cur); }).forEach(function (c) {
      var p = pinPos(c, rect); if (!p.ok) return;
      if (p.left > panelLeft - 4 && c.id !== U.flashId && !(U.pop && U.pop.id === c.id)) return; // пин под side page прячем, кроме выбранного
      var cls = 'rv-pin' + (c.status === 'fixed' ? ' rv-fixed' : '') + (U.pop && U.pop.id === c.id ? ' rv-sel' : '') + (U.flashId === c.id ? ' rv-flash' : '');
      var el = h('button', { type: 'button', class: cls, 'data-rv-pin': c.id, title: '№' + c.n + ': ' + c.text.slice(0, 60),
        'aria-label': 'Замечание ' + c.n, onclick: function (e) { e.stopPropagation(); openView(c.id); } }, [h('span', { text: String(c.n || '?') })]);
      el.style.left = p.left + 'px'; el.style.top = p.top + 'px';
      pins.appendChild(el);
    });
    if (U.pop && U.pop.mode === 'draft') {
      var d = U.pop.draft; var p2 = pinPos({ x: d.x, y: d.y, sy: d.sy }, rect);
      var el2 = h('div', { class: 'rv-pin rv-draft' }, [h('span', { text: '+' })]);
      el2.style.left = p2.left + 'px'; el2.style.top = p2.top + 'px'; pins.appendChild(el2);
    }
  }

  /* ---------- поповер ---------- */
  function closePop() { U.pop = null; if (popEl) { popEl.remove(); popEl = null; } }
  function openView(id) { U.pop = { mode: 'view', id: id }; renderPop(true); render(true); }
  function popPlace(el, left, top) {
    var vw = window.innerWidth, vh = window.innerHeight;
    var w = el.offsetWidth || 312, hh = el.offsetHeight || 220;
    el.style.left = Math.max(8, Math.min(vw - w - 8, left)) + 'px';
    el.style.top = Math.max(8, Math.min(vh - hh - 8, top)) + 'px';
  }
  function itemById(id) { return S.items.filter(function (i) { return i.id === id && !i.deleted; })[0]; }
  function renderPop(focus) {
    if (popEl) { popEl.remove(); popEl = null; }
    if (!U.pop) return;
    var rect = frameRect(); if (!rect) return;
    var el, ax, ay;
    if (U.pop.mode === 'draft') {
      var d = U.pop.draft;
      var ta = h('textarea', { 'data-rv': 'text', placeholder: 'Что не так на этом месте макета?', maxlength: '2000', 'aria-label': 'Текст замечания' });
      ta.value = U.pop.text || '';
      var au = h('input', { type: 'text', 'data-rv': 'author', maxlength: '60', placeholder: 'Ваше имя', 'aria-label': 'Автор' }); au.value = U.pop.author || '';
      var save = h('button', { type: 'button', class: 'rv-b rv-primary', 'data-rv': 'save', text: 'Сохранить', onclick: function () {
        var text = ta.value.trim(), name = au.value.trim();
        if (!text) { ta.focus(); toast('Напишите текст замечания'); return; }
        if (!name) { au.focus(); toast('Укажите имя автора'); return; }
        lsSet(LS_A, name);
        var c = clean({ id: uid(), n: nextN(), kind: d.ctx.kind, ctxId: d.ctx.id, ctxTitle: d.ctx.title, step: d.ctx.step, stepTotal: d.ctx.total,
          screenKey: d.ctx.screenKey, x: d.x, y: d.y, sy: d.sy, selector: d.selector, elText: d.elText, text: text, author: name, status: 'open', createdAt: nowIso() });
        upsert(c); var id = c.id; closePop(); U.flashId = id; setTimeout(function () { U.flashId = null; render(true); }, 3000); render(true);
      } });
      el = h('div', { class: 'rv-pop', role: 'dialog', 'aria-label': 'Новое замечание', 'data-rv': 'popover' }, [
        h('h4', { text: 'Новое замечание' }),
        h('div', { class: 'rv-anchor', text: d.ctx.id + (d.ctx.kind === 'uc' ? ' · шаг ' + d.ctx.step + ' из ' + d.ctx.total : '') + (d.elText ? ' · «' + d.elText + '»' : '') }),
        h('label', { text: 'Текст' }), ta, h('label', { text: 'Автор' }), au,
        h('div', { class: 'rv-row' }, [save, h('button', { type: 'button', class: 'rv-b', 'data-rv': 'cancel', text: 'Отмена', onclick: function () { closePop(); render(true); } })])
      ]);
      ax = rect.left + d.x / 100 * rect.width; ay = rect.top + d.y / 100 * rect.height + (d.sy - frameScroll());
    } else {
      var c0 = itemById(U.pop.id); if (!c0) { U.pop = null; return; }
      ax = pinPos(c0, rect).left; ay = pinPos(c0, rect).top;
      if (U.pop.mode === 'edit') {
        var ta2 = h('textarea', { 'data-rv': 'text', maxlength: '2000', 'aria-label': 'Текст замечания' }); ta2.value = c0.text;
        el = h('div', { class: 'rv-pop', role: 'dialog', 'data-rv': 'popover' }, [
          h('h4', { text: 'Замечание №' + c0.n + ': правка' }), h('label', { text: 'Текст' }), ta2,
          h('div', { class: 'rv-row' }, [
            h('button', { type: 'button', class: 'rv-b rv-primary', 'data-rv': 'save', text: 'Сохранить', onclick: function () {
              var t = ta2.value.trim(); if (!t) { ta2.focus(); return; }
              c0.text = t.slice(0, 2000); upsert(c0); U.pop = { mode: 'view', id: c0.id }; renderPop(); render(true);
            } }),
            h('button', { type: 'button', class: 'rv-b', text: 'Отмена', onclick: function () { U.pop = { mode: 'view', id: c0.id }; renderPop(); } })])
        ]);
      } else {
        var delRow = h('div', { class: 'rv-row' });
        var fixBtn = h('button', { type: 'button', class: 'rv-b', 'data-rv': 'fix', text: c0.status === 'fixed' ? 'Вернуть в открытые' : 'Отметить исправленным', onclick: function () {
          c0.status = c0.status === 'fixed' ? 'open' : 'fixed'; upsert(c0); renderPop(); render(true); } });
        var editBtn = h('button', { type: 'button', class: 'rv-b', 'data-rv': 'edit', text: 'Редактировать', onclick: function () { U.pop = { mode: 'edit', id: c0.id }; renderPop(true); } });
        var delBtn = h('button', { type: 'button', class: 'rv-b rv-danger', 'data-rv': 'delete', text: 'Удалить', onclick: function () {
          delRow.textContent = '';
          delRow.appendChild(h('span', { class: 'rv-meta', text: 'Удалить замечание?' }));
          delRow.appendChild(h('button', { type: 'button', class: 'rv-b rv-danger', 'data-rv': 'delete-yes', text: 'Да, удалить', onclick: function () { c0.deleted = true; upsert(c0); closePop(); render(true); } }));
          delRow.appendChild(h('button', { type: 'button', class: 'rv-b', text: 'Нет', onclick: function () { renderPop(); } }));
        } });
        [fixBtn, editBtn, delBtn].forEach(function (b) { delRow.appendChild(b); });
        el = h('div', { class: 'rv-pop', role: 'dialog', 'data-rv': 'popover' }, [
          h('h4', {}, ['Замечание №' + c0.n, h('span', { class: 'rv-chip' + (c0.status === 'fixed' ? ' rv-chip-fixed' : ''), text: c0.status === 'fixed' ? 'Исправлено' : 'Открыто' })]),
          h('div', { class: 'rv-meta', text: c0.author + ' · ' + fmtDate(c0.createdAt) + (c0.updatedAt > c0.createdAt ? ' (изм. ' + fmtDate(c0.updatedAt) + ')' : '') }),
          h('div', { class: 'rv-text', text: c0.text }),
          h('div', { class: 'rv-anchor', text: c0.ctxId + (c0.kind === 'uc' ? ' · шаг ' + c0.step + ' из ' + c0.stepTotal + ' · экран ' + c0.screenKey : '') + (c0.elText ? ' · «' + c0.elText + '»' : '') + (c0.selector ? ' · ' + c0.selector : '') }),
          delRow
        ]);
      }
    }
    root.appendChild(el); popEl = el;
    var small = window.innerWidth <= 640;
    if (!small) popPlace(el, ax + 18, ay - 40);
    if (focus) { var f = q('textarea', el); if (f) f.focus(); }
  }

  /* ---------- side page ---------- */
  function setPanel(on) {
    U.panel = on;
    if (on) { startPoll(); } else { stopPollIfIdle(); }
    render(true);
  }
  function syncText() {
    if (!remote) return { cls: 'off', text: 'Общее хранилище не подключено: замечания только на этом устройстве' };
    if (S.status === 'ok') return { cls: 'ok', text: 'Синхронизировано · ' + fmtTime(S.lastSync) };
    if (S.status === 'offline') return { cls: 'off', text: 'Нет связи' + (S.pending ? ' · не отправлено: ' + S.pending : '') + '. Замечания сохранены на этом устройстве' };
    return { cls: 'busy', text: 'Синхронизация…' };
  }
  function buildPanel() {
    var cur = curCtx(), c = counts();
    var p = h('aside', { class: 'rv-panel', role: 'complementary', 'aria-label': 'Замечания к макету', 'data-rv': 'panel' });
    p.appendChild(h('div', { class: 'rv-ph' }, [h('h3', { text: 'Замечания к макету' }), h('button', { type: 'button', 'aria-label': 'Закрыть', 'data-rv': 'panel-close', text: '×', onclick: function () { setPanel(false); } })]));
    var st = syncText();
    p.appendChild(h('div', { class: 'rv-sync ' + st.cls, 'data-rv': 'sync' }, [h('span', { class: 'rv-dot' }), h('span', { class: 'rv-sp', 'data-rv': 'sync-text', text: st.text }),
      remote ? h('button', { type: 'button', class: 'rv-link', 'data-rv': 'refresh', text: 'Обновить', onclick: function () { sync(); } }) : null]));
    p.appendChild(h('div', { class: 'rv-filters' }, [h('button', { type: 'button', class: 'rv-b' + (U.mode ? ' rv-primary' : ''), 'data-rv': 'panel-mode', 'aria-pressed': String(U.mode), style: 'width:100%', text: U.mode ? 'Режим замечаний включён: клик по макету ставит пин (Esc: выйти)' : 'Добавить замечание: включить режим', onclick: function () { setMode(!U.mode); } })]));
    var seg = h('div', { class: 'rv-seg', role: 'group', 'aria-label': 'Фильтр по статусу' });
    [['all', 'Все', c.all], ['open', 'Открытые', c.open], ['fixed', 'Исправленные', c.fixed]].forEach(function (f) {
      seg.appendChild(h('button', { type: 'button', 'data-rv-filter': f[0], 'aria-pressed': String(U.filter === f[0]), text: f[1] + ' (' + f[2] + ')', onclick: function () { U.filter = f[0]; render(true); } }));
    });
    var chk = h('input', { type: 'checkbox', 'data-rv': 'only-cur', onchange: function (e) { U.onlyCur = e.target.checked; render(true); } }); chk.checked = U.onlyCur;
    p.appendChild(h('div', { class: 'rv-filters' }, [seg, h('label', { class: 'rv-chk' }, [chk, 'Только текущий экран' + (cur ? ' (' + cur.id + (cur.kind === 'uc' ? ', шаг ' + cur.step : '') + ')' : '')])]));
    var list = h('div', { class: 'rv-list', 'data-rv': 'list' });
    var items = visibleItems().filter(function (i) {
      if (U.filter !== 'all' && i.status !== U.filter) return false;
      if (U.onlyCur && !matches(i, cur)) return false;
      return true;
    });
    if (!items.length) list.appendChild(h('div', { class: 'rv-empty', text: c.all ? 'Нет замечаний по выбранному фильтру' : 'Замечаний пока нет. Включите режим «Замечания» и кликните по месту на макете.' }));
    var groups = {}, order = [];
    items.forEach(function (i) { var k = i.ctxId; if (!groups[k]) { groups[k] = []; order.push(k); } groups[k].push(i); });
    order.sort(function (a, b) { return a < b ? -1 : 1; }).forEach(function (k) {
      var g = groups[k];
      list.appendChild(h('div', { class: 'rv-g', text: k + (g[0].ctxTitle ? ' ' + g[0].ctxTitle.replace(/^(UC|SCR)-\S+\s*/, '') : '') }));
      g.sort(function (a, b) { return a.step - b.step || a.n - b.n; });
      var lastStep = null;
      g.forEach(function (i) {
        var sk = i.kind === 'uc' ? i.step : 0;
        if (sk !== lastStep && i.kind === 'uc') list.appendChild(h('div', { class: 'rv-s', text: 'Шаг ' + i.step + ' из ' + i.stepTotal + ' · экран ' + i.screenKey }));
        lastStep = sk;
        list.appendChild(h('button', { type: 'button', class: 'rv-it' + (i.status === 'fixed' ? ' rv-fixed' : ''), 'data-rv-item': i.id, onclick: function () { goTo(i); } }, [
          h('span', { class: 'rv-num', text: String(i.n || '?') }),
          h('span', {}, [h('div', { class: 'rv-t', text: i.text }),
            h('div', { class: 'rv-m', text: i.author + ' · ' + fmtDate(i.createdAt) + ' · ' + (i.status === 'fixed' ? 'Исправлено' : 'Открыто') })])]));
      });
    });
    p.appendChild(list);
    var file = h('input', { type: 'file', accept: 'application/json,.json', style: 'display:none', 'data-rv': 'import-file', onchange: function (e) { importFile(e.target.files[0]); e.target.value = ''; } });
    p.appendChild(h('div', { class: 'rv-foot' }, [
      h('button', { type: 'button', class: 'rv-b', 'data-rv': 'export', text: 'Выгрузить JSON', onclick: exportJson }),
      h('button', { type: 'button', class: 'rv-b', 'data-rv': 'import', text: 'Загрузить JSON', onclick: function () { file.click(); } }), file]));
    return p;
  }
  function exportJson() {
    var data = { format: 'vypiska-review', v: 1, exportedAt: nowIso(), comments: S.items };
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var a = h('a', { href: URL.createObjectURL(blob), download: 'tendery-zamechaniya-' + nowIso().slice(0, 10) + '.json' });
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast('Выгружено замечаний: ' + visibleItems().length);
  }
  function importFile(f) {
    if (!f) return;
    f.text().then(function (t) {
      var d = JSON.parse(t); var arr = Array.isArray(d) ? d : d.comments;
      if (!Array.isArray(arr)) throw new Error('format');
      var inc = arr.map(clean).filter(Boolean);
      var before = {}; S.items.forEach(function (i) { before[i.id] = i; });
      var added = 0, upd = 0;
      inc.forEach(function (i) { var b = before[i.id]; if (!b) { if (!i.deleted) added++; } else if (newer(i, b)) upd++; });
      return local.save(inc).then(function (all) { setItems(all); sync(); toast('Загружено: новых ' + added + ', обновлено ' + upd); render(true); });
    }).catch(function () { toast('Не удалось прочитать файл: нужен JSON, выгруженный из этого прототипа'); });
  }

  /* ---------- переход к замечанию ---------- */
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function until(fn, ms) { var t0 = Date.now(); return (function loop() { var v = fn(); if (v) return Promise.resolve(v); if (Date.now() - t0 > ms) return Promise.resolve(null); return wait(80).then(loop); })(); }
  function shown(e) { return e && e.getBoundingClientRect().width > 0; }
  function goTo(c) {
    var cur = curCtx();
    var go = matches(c, cur) ? Promise.resolve(true) : navigate(c);
    return go.then(function (ok) {
      if (!ok) return;
      if (window.innerWidth <= 640) { U.panel = false; stopPollIfIdle(); }
      U.flashId = c.id; render(true);
      setTimeout(function () { if (U.flashId === c.id) { U.flashId = null; render(true); } }, 6000);
    });
  }
  function navigate(c) {
    var paper = q('[data-testid=paper]');
    var wasOpen = shown(paper);
    var openBtn = q('button[aria-label="Открыть сценарии и экраны"]');
    var p0 = wasOpen ? Promise.resolve() : (openBtn ? (openBtn.click(), until(function () { return shown(q('[data-testid=paper]')); }, 1500)) : Promise.resolve());
    return p0.then(function () {
      var tabSel = c.kind === 'uc' ? '[id$="-Tab-uc"]' : '[id$="-Tab-scr"]';
      var tab = q(tabSel); if (tab) tab.click();
      var m = /(\d+)$/.exec(c.ctxId);
      var itemSel = c.kind === 'uc' ? '[data-testid=listItemButton][data-uc="' + (m ? m[1] : '') + '"]' : '[data-testid=listItemButton][data-key="' + c.ctxId.replace(/"/g, '') + '"]';
      return until(function () { return q(itemSel, q('[data-testid=paper]') || document); }, 1500).then(function (it) {
        if (!it) { toast('Сценарий или экран недоступен для текущей роли: смените роль в левой панели'); return false; }
        it.click();
        return until(function () { var x = curCtx(); return x && x.id === c.ctxId; }, 2000).then(function (x) {
          if (!x) return false;
          if (c.kind !== 'uc') return true;
          function stepTo(n) {
            var cu = curCtx(); if (!cu) return Promise.resolve(false);
            if (cu.step === c.step) return Promise.resolve(true);
            if (n > 80) return Promise.resolve(false);
            var fw = cu.step < c.step;
            var b = q(fw ? 'button[aria-label="Следующий шаг"], button[aria-label="Следующее состояние"]' : 'button[aria-label="Предыдущий шаг"], button[aria-label="Предыдущее состояние"]');
            if (!b || b.disabled) return Promise.resolve(false);
            var was = cu.step; b.click();
            return until(function () { var z = curCtx(); return z && z.step !== was; }, 1200).then(function () { return stepTo(n + 1); });
          }
          return stepTo(0);
        });
      });
    }).then(function (ok) {
      if (!wasOpen && window.innerWidth <= 900) { var x = q('[data-testid=paper] [data-testid=iconButton]'); if (x && shown(x)) x.click(); }
      return wait(350).then(function () { return ok; });
    });
  }

  /* ---------- рендер ---------- */
  function render(force) {
    mountBtn();
    var c = counts();
    if (badge) { badge.textContent = String(c.open); badge.title = 'Открытых: ' + c.open + ', всего: ' + c.all; }
    if (btn) btn.setAttribute('aria-pressed', String(U.mode));
    var rect = frameRect(), cur = curCtx();
    var sig = [U.mode, U.panel, U.filter, U.onlyCur, S.ver, S.status, S.lastSync && +S.lastSync, cur ? cur.id + ':' + cur.step + ':' + cur.screenKey : '', rect ? [rect.left, rect.top, rect.width, rect.height].map(Math.round).join(',') : '', frameScroll(), U.flashId, U.pop ? U.pop.mode + (U.pop.id || '') : ''].join('|');
    if (!force && sig === U.lastSig) return;
    var prevSig = U.lastSig; U.lastSig = sig;
    // оверлей
    if (U.mode && rect) {
      if (!overlay.parentNode) { root.appendChild(overlay); root.appendChild(banner); }
      overlay.style.left = rect.left + 'px'; overlay.style.top = rect.top + 'px'; overlay.style.width = rect.width + 'px'; overlay.style.height = rect.height + 'px';
      banner.style.left = rect.left + 'px'; banner.style.top = rect.top + 'px'; banner.style.maxWidth = rect.width + 'px';
    } else { if (overlay.parentNode) overlay.remove(); if (banner.parentNode) banner.remove(); }
    renderPins(rect, cur);
    // поповер: если контекст сменился, закрываем; иначе подвинуть
    if (U.pop && prevSig && cur) {
      var ctxChanged = U.pop.mode === 'draft' ? !(matches({ ctxId: U.pop.draft.ctx.id, kind: U.pop.draft.ctx.kind, step: U.pop.draft.ctx.step }, cur)) : (function () { var it = itemById(U.pop.id); return !it || !matches(it, cur); })();
      if (ctxChanged) closePop();
    }
    // side page: пересобираем только при изменении данных и фильтров
    var psig = [U.panel, U.filter, U.onlyCur, S.ver, S.status, S.lastSync && +S.lastSync, cur ? cur.id + cur.step : ''].join('|');
    if (U.panel) {
      if (force || U.psig !== psig) {
        var sc = panelEl && q('.rv-list', panelEl) ? q('.rv-list', panelEl).scrollTop : 0;
        if (panelEl) panelEl.remove();
        panelEl = buildPanel(); root.appendChild(panelEl);
        var l = q('.rv-list', panelEl); if (l) l.scrollTop = sc;
        U.psig = psig;
      }
    } else if (panelEl) { panelEl.remove(); panelEl = null; U.psig = ''; }
    if (U.pop && popEl && !force) { /* позиция поповера фиксирована при открытии */ }
  }

  /* ---------- клавиши ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (U.pop) { closePop(); render(true); e.stopPropagation(); }
      else if (U.mode) { setMode(false); e.stopPropagation(); }
      else if (U.panel) { setPanel(false); e.stopPropagation(); }
      return;
    }
    // стрелки и прочие клавиши внутри инструмента не должны листать шаги прототипа
    if (root.contains(e.target)) e.stopPropagation();
  }, true);

  /* ---------- запуск ---------- */
  function init() {
    buildBtn(); buildOverlay();
    document.body.appendChild(root); root.appendChild(pins);
    var listBtn = null;
    S.listeners.push(function () { /* изменение данных: перерисовка в цикле */ });
    // кнопка открытия списка: рядом с основной
    listBtn = h('button', { type: 'button', class: 'rv-btn', 'data-rv': 'open-panel', 'aria-label': 'Список замечаний', title: 'Список замечаний (side page)', onclick: function () { setPanel(!U.panel); } }, [listIcon(), h('span', { class: 'rv-btn-text', text: 'Список' })]);
    var mount0 = mountBtn;
    mountBtn = function () {
      var t = q('[data-testid=ctl-toggle]'); if (!t || !btn) return;
      if (btn.parentNode !== t.parentNode || btn.nextSibling !== listBtn || listBtn.nextSibling !== t) { t.parentNode.insertBefore(btn, t); t.parentNode.insertBefore(listBtn, t); }
    };
    local.load().then(function (l) { setItems(l); render(true); });
    if (remote) sync().then(function () { render(true); });
    (function loop() { render(false); requestAnimationFrame(loop); })();
    window.addEventListener('resize', function () { render(true); if (U.pop) renderPop(); });
    window.addEventListener('storage', function (e) { if (e.key === LS_C) local.load().then(function (l) { setItems(mergeLists(S.items, l)); }); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden && (U.mode || U.panel)) sync(); });
  }
  window.__vypReview = { store: store, adapters: { local: local, remote: remote }, config: { REMOTE: REMOTE, POLL_MS: POLL_MS }, state: S, ui: U, merge: mergeLists };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
