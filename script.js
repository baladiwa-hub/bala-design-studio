/* ==========================================================================
   Bala Studio — interaction engine (step 1)
   routing · pan/zoom · hover/selection · layers · inspector · theme · boot
   ========================================================================== */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PAGES = { home: 'Home', about: 'About', work: 'Work', skills: 'Skills', components: 'Components', contact: 'Contact' };
  const TYPE_ICON = { Frame: 'i-frame', Text: 'i-text', Component: 'i-comp', Rectangle: 'i-rect' };

  const viewport = $('#viewport');
  const stage = $('#stage');
  const hoverBox = $('#hoverBox');
  const selBox = $('#selBox');

  const view = { x: 0, y: 0, z: 1, moved: false };
  let tool = 'move';
  let selected = null;
  let hovered = null;
  let spaceDown = false;
  let drag = null;
  let suppressClick = false;
  let layerUid = 0;
  let booted = false;
  const closedSecs = new Set();
  const collapsed = new Set();
  const layerById = new Map();
  let tokenMap = {};
  let uiLock = false;      // a modal (palette / shortcuts) is open
  let onView = null, onPlace = null, shortcuts = null, devOn = false, cssBlock = null;

  /* ---------- helpers ---------- */
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

  function toHex(c) {
    const m = (c || '').match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    const a = p.length > 3 ? p[3] : 1;
    if (a === 0) return null;
    const hex = '#' + p.slice(0, 3).map(n => Math.round(n).toString(16).padStart(2, '0')).join('').toUpperCase();
    return a < 1 ? `${hex} · ${Math.round(a * 100)}%` : hex;
  }

  function buildTokens() {
    tokenMap = {};
    const probe = document.createElement('i');
    document.body.appendChild(probe);
    ['accent', 'accent-btn', 'accent-soft', 'text', 'muted', 'panel', 'panel-2', 'canvas', 'border', 'on-accent', 'ok']
      .forEach(n => {
        probe.style.color = `var(--${n})`;
        const h = toHex(getComputedStyle(probe).color);
        if (h) { const k = h.split(' ')[0]; if (!tokenMap[k]) tokenMap[k] = n; }
      });
    probe.remove();
  }

  /* ---------- theme ---------- */
  function setTheme(t, persist = true) {
    root.dataset.theme = t;
    const btn = $('#themeBtn');
    btn.setAttribute('aria-pressed', String(t === 'dark'));
    btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    if (persist) { try { localStorage.setItem('bala-theme', t); } catch (e) {} }
    buildTokens();
    updateSwatches();
    renderInspector();
  }
  $('#themeBtn').addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));

  /* ---------- view: pan / zoom ---------- */
  function clampPan() {
    const vw = viewport.clientWidth, vh = viewport.clientHeight;
    const w = stage.offsetWidth * view.z, h = stage.offsetHeight * view.z, keep = 120;
    view.x = clamp(view.x, keep - w, vw - keep);
    view.y = clamp(view.y, keep - h, vh - keep);
  }

  function applyView() {
    stage.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.z})`;
    const s = 24 * view.z;
    viewport.style.backgroundSize = `${s}px ${s}px`;
    viewport.style.backgroundPosition = `${view.x}px ${view.y}px`;
    const pct = Math.round(view.z * 100) + '%';
    $('#zVal').textContent = pct;
    $('#stZoom').textContent = pct;
    placeOverlays();
    if (onView) onView();
  }

  function fit() {
    const vw = viewport.clientWidth;
    const w = stage.offsetWidth;
    view.z = clamp((vw - (vw < 700 ? 0 : 24)) / w, 0.25, 1);
    view.x = Math.round((vw - w * view.z) / 2);
    view.y = 0;
    view.moved = false;
    applyView();
  }

  function zoomAt(factor, cx, cy) {
    const nz = clamp(view.z * factor, 0.25, 2);
    const k = nz / view.z;
    view.x = cx - (cx - view.x) * k;
    view.y = cy - (cy - view.y) * k;
    view.z = nz;
    view.moved = true;
    clampPan();
    applyView();
  }
  const zoomBy = f => zoomAt(f, viewport.clientWidth / 2, viewport.clientHeight / 2);

  $('#zIn').addEventListener('click', () => zoomBy(1.2));
  $('#zOut').addEventListener('click', () => zoomBy(1 / 1.2));
  $('#zFit').addEventListener('click', fit);
  $('#zVal').addEventListener('click', () => {
    const w = stage.offsetWidth;
    view.z = 1; view.x = Math.round((viewport.clientWidth - w) / 2); view.y = 0; view.moved = true; applyView();
  });

  viewport.addEventListener('wheel', e => {
    if (e.target.closest('.case')) return;
    e.preventDefault();
    const k = e.deltaMode === 1 ? 16 : 1;
    const r = viewport.getBoundingClientRect();
    if (e.ctrlKey || e.metaKey) {
      zoomAt(Math.exp(-e.deltaY * k * 0.01), e.clientX - r.left, e.clientY - r.top);
    } else {
      view.x -= e.deltaX * k; view.y -= e.deltaY * k; view.moved = true;
      clampPan(); applyView();
    }
    setHover(null);
  }, { passive: false });

  /* ---------- tools ---------- */
  function setTool(t) {
    tool = t;
    viewport.dataset.tool = t;
    $$('.tool').forEach(b => {
      const on = b.dataset.tool === t;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    if (t === 'hand') setHover(null);
  }
  $$('.tool').forEach(b => b.addEventListener('click', () => setTool(b.dataset.tool)));

  /* ---------- pointer: pan, hover, select ---------- */
  viewport.addEventListener('pointerdown', e => {
    if (e.target.closest('.dock, .case')) return;
    const pan = tool === 'hand' || spaceDown || e.button === 1 || e.pointerType === 'touch';
    drag = { sx: e.clientX, sy: e.clientY, ox: view.x, oy: view.y, pan, moved: false };
    if (pan && e.pointerType !== 'touch') {
      viewport.setPointerCapture(e.pointerId);
      viewport.classList.add('is-panning');
      setHover(null);
      if (e.button === 1) e.preventDefault();
    }
  });

  viewport.addEventListener('pointermove', e => {
    const r = viewport.getBoundingClientRect();
    $('#stXY').textContent = `x ${Math.round((e.clientX - r.left - view.x) / view.z)} · y ${Math.round((e.clientY - r.top - view.y) / view.z)}`;
    if (drag && drag.pan) {
      const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      const touch = e.pointerType === 'touch';
      if (Math.hypot(dx, dy) > (touch ? 8 : 3)) drag.moved = true;
      if (touch && !drag.moved) return; // a tap, not a pan: let the click through
      if (touch && !drag.captured) {
        drag.captured = true;
        try { viewport.setPointerCapture(e.pointerId); } catch (err) {}
        viewport.classList.add('is-panning');
        setHover(null);
      }
      view.x = drag.ox + dx; view.y = drag.oy + dy; view.moved = true;
      clampPan(); applyView();
      return;
    }
    if (tool === 'hand' || spaceDown) return setHover(null);
    setHover(e.target.closest('.dock, .case, .ct-note') ? null : e.target.closest('[data-layer]'));
  });

  const endDrag = e => {
    if (!drag) return;
    if (drag.pan) {
      viewport.classList.remove('is-panning');
      try { viewport.releasePointerCapture(e.pointerId); } catch (err) {}
      suppressClick = drag.moved;
    }
    drag = null;
  };
  viewport.addEventListener('pointerup', endDrag);
  viewport.addEventListener('pointercancel', endDrag);
  viewport.addEventListener('pointerleave', () => { if (!drag) setHover(null); });

  viewport.addEventListener('click', e => {
    if (suppressClick) { suppressClick = false; return; }
    if (tool === 'hand' || spaceDown || e.target.closest('.dock, .case')) return;
    const title = e.target.closest('[data-select]');
    if (title) return select(document.getElementById(title.dataset.select));
    // real links/buttons keep working like a live site
    const action = e.target.closest('a, button');
    if (action && action.closest('[data-layer]')) return;
    select(e.target.closest('[data-layer]'));
  });

  /* ---------- overlays ---------- */
  function place(box, el) {
    if (!el || !el.isConnected || !el.getClientRects().length) { box.hidden = true; if (onPlace) onPlace(); return; }
    const v = viewport.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    box.style.transform = `translate(${r.left - v.left}px, ${r.top - v.top}px)`;
    box.style.width = r.width + 'px';
    box.style.height = r.height + 'px';
    box.hidden = false;
    const tag = $('.box__tag', box);
    if (box === selBox) tag.textContent = `${Math.round(r.width / view.z)} × ${Math.round(r.height / view.z)}`;
    else tag.textContent = el.dataset.layer || '';
    if (onPlace) onPlace();
  }
  function placeOverlays() { place(hoverBox, hovered); place(selBox, selected); }

  function setHover(el) {
    hovered = el && el !== selected ? el : null;
    place(hoverBox, hovered);
    $$('.layer').forEach(row => row.classList.remove('is-hover'));
  }

  /* ---------- selection ---------- */
  function select(el, reveal = false) {
    selected = el || null;
    hovered = null;
    place(hoverBox, null);
    place(selBox, selected);
    if (selected && reveal) ensureVisible(selected);
    syncLayers();
    renderInspector();
    $('#stSel').textContent = selected ? `${selected.dataset.layer} · ${selected.dataset.type}` : 'No selection';
  }

  function ensureVisible(el) {
    const v = viewport.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const inside = r.top >= v.top && r.bottom <= v.bottom && r.left >= v.left && r.right <= v.right;
    if (inside) return;
    view.x += (v.left + v.width / 2) - (r.left + r.width / 2);
    view.y += (v.top + v.height / 2) - (r.top + r.height / 2);
    view.moved = true;
    clampPan(); applyView();
  }

  /* ---------- layers panel ---------- */
  function layersOf(node) {
    const out = [];
    (function walk(n) {
      for (const c of n.children) { if (c.matches('[data-layer]')) { if (!c.closest('.is-hidden')) out.push(c); } else walk(c); }
    })(node);
    return out;
  }

  function buildLayers() {
    const host = $('#layers');
    host.textContent = '';
    layerById.clear();
    const page = $('.page.is-active');
    let n = 0;
    const walk = (node, depth) => {
      for (const el of layersOf(node)) {
        if (!el.dataset.lid) el.dataset.lid = String(++layerUid);
        const id = el.dataset.lid;
        layerById.set(id, el);
        const kids = layersOf(el);
        const open = !collapsed.has(id);

        const row = document.createElement('div');
        row.className = 'layer';
        row.setAttribute('role', 'button');
        row.tabIndex = 0;
        row.dataset.lid = id;
        row.style.setProperty('--d', depth);
        row.style.setProperty('--n', n++);
        row.innerHTML =
          `<span class="layer__chev ${kids.length ? (open ? 'is-open' : '') : 'is-empty'}"><svg class="ic" style="width:12px;height:12px"><use href="#i-chev"/></svg></span>` +
          `<svg class="ic"><use href="#${TYPE_ICON[el.dataset.type] || 'i-rect'}"/></svg>` +
          `<span class="layer__name"></span>`;
        $('.layer__name', row).textContent = el.dataset.layer;

        row.addEventListener('click', ev => {
          if (ev.target.closest('.layer__chev') && kids.length) {
            open ? collapsed.add(id) : collapsed.delete(id);
            buildLayers();
            return;
          }
          select(el, true);
        });
        row.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select(el, true); } });
        row.addEventListener('mouseenter', () => { hovered = el === selected ? null : el; place(hoverBox, hovered); });
        row.addEventListener('mouseleave', () => setHover(null));
        host.appendChild(row);

        if (kids.length && open) walk(el, depth + 1);
      }
    };
    walk(page, 0);
    syncLayers();
  }

  function syncLayers() {
    $$('.layer').forEach(row => row.classList.toggle('is-selected', !!selected && row.dataset.lid === selected.dataset.lid));
  }

  /* ---------- inspector ---------- */
  const field = (l, v, wide) => `<div class="field ${wide ? 'field--wide' : ''}"><span>${l}</span><b>${v}</b></div>`;
  const colorField = (label, rgb) => {
    const hex = toHex(rgb);
    if (!hex) return field(label, 'None', true);
    const token = tokenMap[hex.split(' ')[0]];
    return `<div class="field field--wide"><span>${label}</span><i class="sw" style="background:${rgb}"></i><b>${hex}</b>${token ? `<em>${token}</em>` : ''}</div>`;
  };
  const section = (title, body) => {
    const closed = closedSecs.has(title);
    return `<section class="insp-sec ${closed ? 'is-collapsed' : ''}" data-sec="${title}"><h3><button class="sec-toggle" type="button" aria-expanded="${!closed}"><svg class="ic chev"><use href="#i-chev"/></svg>${title}</button></h3><div class="sec-body"><div>${body}</div></div></section>`;
  };
  const px = v => (parseFloat(v) ? `${Math.round(parseFloat(v) * 10) / 10}` : '0');

  function renderInspector() {
    const host = $('#inspector');
    host.style.animation = 'none'; void host.offsetWidth; host.style.animation = '';

    if (!selected) {
      const bg = toHex(getComputedStyle(viewport).backgroundColor);
      host.innerHTML =
        `<div class="insp-id"><div class="insp-id__ic"><svg class="ic"><use href="#i-page"/></svg></div><div><b>${PAGES[currentPage()]}</b><small>Page</small></div></div>` +
        section('Canvas', `<div class="stack">${colorField('Fill', getComputedStyle(viewport).backgroundColor)}${field('Grid', 'Dots · 24px', true)}${field('Zoom', Math.round(view.z * 100) + '%', true)}</div>`) +
        (devOn ? `<p class="dev-note">Dev Mode is on. Select a layer to copy its CSS, then hover another layer to measure the spacing between them. Press <kbd>D</kbd> to switch back.</p>` : '') +
        `<p class="hint">Select a layer on the canvas or in the Layers panel to inspect it. <kbd>V</kbd> move · <kbd>H</kbd> hand · <kbd>Space</kbd> drag to pan · <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + scroll to zoom · <kbd>Esc</kbd> deselect.</p>`;
      return;
    }

    const el = selected, cs = getComputedStyle(el), type = el.dataset.type;
    const z = view.z, r = el.getBoundingClientRect();
    const parent = el.parentElement.closest('[data-layer]') || $('.page.is-active');
    const pr = parent.getBoundingClientRect();
    const x = Math.round((r.left - pr.left) / z), y = Math.round((r.top - pr.top) / z);
    const w = Math.round(r.width / z), h = Math.round(r.height / z);

    let html = `<div class="insp-id"><div class="insp-id__ic"><svg class="ic"><use href="#${TYPE_ICON[type] || 'i-rect'}"/></svg></div><div><b></b><small>${type}</small></div></div>`;

    if (devOn && cssBlock) html += section('CSS', cssBlock(el, cs));

    let layout = `<div class="grid2">${field('X', x)}${field('Y', y)}${field('W', w)}${field('H', h)}</div>`;
    const extra = [];
    if (/flex|grid/.test(cs.display)) extra.push(field('Gap', px(cs.columnGap === 'normal' ? cs.rowGap : cs.columnGap), true));
    const pad = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].map(px);
    if (pad.some(v => v !== '0')) extra.push(field('Padding', pad.every(v => v === pad[0]) ? pad[0] : pad.join(' '), true));
    if (extra.length) layout += `<div class="stack" style="margin-top:6px">${extra.join('')}</div>`;
    html += section('Layout', layout);

    html += section('Appearance', `<div class="grid2">${field('◐', Math.round(parseFloat(cs.opacity) * 100) + '%')}${field('◜', px(cs.borderTopLeftRadius))}</div>`);

    const hasGradient = cs.backgroundImage !== 'none';
    html += section('Fill', `<div class="stack">${hasGradient ? field('Fill', 'Gradient', true) : colorField('Fill', cs.backgroundColor)}</div>`);

    if (parseFloat(cs.borderTopWidth) > 0) {
      html += section('Stroke', `<div class="stack">${colorField('Color', cs.borderTopColor)}${field('Width', px(cs.borderTopWidth), true)}</div>`);
    }

    if (type === 'Text' || type === 'Component') {
      const fam = cs.fontFamily.split(',')[0].replace(/["']/g, '');
      const lh = cs.lineHeight === 'normal' ? 'auto' : px(cs.lineHeight);
      html += section('Typography', `<div class="stack">${field('Font', fam, true)}${field('Weight', cs.fontWeight, true)}${field('Size', `${px(cs.fontSize)} / ${lh}`, true)}${colorField('Color', cs.color)}</div>`);
    }

    if (cs.boxShadow !== 'none') html += section('Effects', `<div class="stack">${field('Shadow', 'Drop shadow', true)}</div>`);

    host.innerHTML = html;
    $('.insp-id b', host).textContent = el.dataset.layer;
  }

  /* ---------- routing ---------- */
  const currentPage = () => {
    const k = (location.hash.replace(/^#\/?/, '') || 'home').split('/')[0];
    return PAGES[k] ? k : 'home';
  };

  let lastPage = null;
  const currentCase = () => {
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    return parts[0] === 'work' && window.BALA_CASES && window.BALA_CASES[parts[1]] ? parts[1] : null;
  };

  function route() {
    const page = currentPage();
    if (booted && page === lastPage) { syncCase(); return; }
    lastPage = page;
    $$('.page').forEach(p => p.classList.toggle('is-active', p.dataset.page === page));
    $$('[data-page-link]').forEach(a => {
      if (a.dataset.pageLink === page) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    $('#crumbPage').textContent = PAGES[page];
    document.title = `${PAGES[page]} — Bala · Senior UX/UI Designer`;
    $$('.frame-wrap').forEach(f => f.classList.remove('enter'));
    const wraps = $$('.page.is-active .frame-wrap');
    wraps.forEach((f, i) => f.style.setProperty('--i', i));
    selected = null; hovered = null;
    place(hoverBox, null); place(selBox, null);
    $('#stSel').textContent = 'No selection';
    updateFrameTitles();
    buildLayers();
    fit();
    renderInspector();
    primePreviews(page);
    if (page === 'components') updateSwatches();
    syncCase();
    if (bootStarted) {
      // the cursor draws a page the first time it is opened; later visits show it straight away
      if (drawedPages.has(page)) { drawId++; drawSkip = null; bootEl.classList.add('is-done'); root.classList.remove('is-drawing'); $$('.frame-wrap').forEach(w => w.classList.remove('is-drawn')); $$('.page.is-active .frame-wrap').forEach(w => w.classList.add('is-drawn')); $$('.page.is-active .frame [data-layer]').forEach(l => l.classList.add('is-placed')); }
      else { drawedPages.add(page); root.classList.add('is-drawing'); requestAnimationFrame(() => runDraw(false, true)); }
    }
  }
  addEventListener('hashchange', route);

  function updateFrameTitles() {
    $$('.frame-title').forEach(t => {
      const f = document.getElementById(t.dataset.select);
      if (f && f.offsetWidth) $('.dim', t).textContent = `${f.offsetWidth} × ${f.offsetHeight}`;
    });
  }

  /* ---------- keyboard ---------- */
  addEventListener('keydown', e => {
    if (uiLock) return;
    if (e.target.matches('input, textarea, [contenteditable]')) return;
    if ((e.ctrlKey || e.metaKey) && e.key === '\\') {
      e.preventDefault();
      const bothClosed = app.dataset.left === 'collapsed' && app.dataset.right === 'collapsed';
      setPanel('left', !bothClosed); setPanel('right', !bothClosed);
      return;
    }
    if (e.altKey && (e.code === 'Digit1' || e.code === 'Digit2')) {
      e.preventDefault();
      togglePanel(e.code === 'Digit1' ? 'left' : 'right');
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (shortcuts && shortcuts(e)) return;
    if (k === 'Escape' && isMobile.matches && (app.dataset.left === 'open' || app.dataset.right === 'open')) { closeDrawers(); return; }
    if (caseOpen) { if (k === 'Escape') { e.preventDefault(); location.hash = '#/work'; } return; }
    if (e.code === 'Space' && !e.target.closest('button, a, [role="button"], input')) {
      e.preventDefault();
      if (!spaceDown) { spaceDown = true; viewport.classList.add('is-hand'); setHover(null); }
      return;
    }
    if (e.shiftKey && e.code === 'Digit1') return fit();
    if (e.shiftKey && e.code === 'Digit0') return $('#zVal').click();
    if (k === 'v' || k === 'V') setTool('move');
    else if (k === 'h' || k === 'H') setTool('hand');
    else if (k === 'Escape') select(null);
    else if (k === '+' || k === '=') zoomBy(1.2);
    else if (k === '-' || k === '_') zoomBy(1 / 1.2);
  });
  addEventListener('keyup', e => {
    if (e.code === 'Space') { spaceDown = false; viewport.classList.remove('is-hand'); }
  });

  /* ---------- resize ---------- */
  addEventListener('resize', () => { if (!view.moved) fit(); else { clampPan(); applyView(); } });
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(() => {
      updateFrameTitles();
      if (!view.moved) fit(); else placeOverlays();
      if (selected) renderInspector();
    });
    $$('.frame').forEach(f => ro.observe(f));
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { updateFrameTitles(); if (!view.moved) fit(); if (selected) renderInspector(); });
  }

  /* ---------- Work page: demos, filters, case studies ---------- */
  const esc = t => String(t).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  let caseOpen = null, caseTrigger = null;

  function primePreviews(page) {
    if (page !== 'work' || reduceMotion) return;
    $$('.page[data-page="work"] .proj__preview').forEach((p, i) => {
      p.classList.add('is-loading');
      setTimeout(() => p.classList.remove('is-loading'), 650 + i * 260);
    });
  }

  /* AI pattern demo */
  const aiTimers = new WeakMap();
  function renderDomain(win, key, animate = true) {
    const d = window.BALA_DOMAINS && window.BALA_DOMAINS[key];
    if (!d) return;
    clearTimeout(aiTimers.get(win));
    win.dataset.domain = key;
    $$('[data-domain-tab]', win).forEach(b => {
      const on = b.dataset.domainTab === key;
      b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
    });
    $('[data-ai-user]', win).textContent = d.user;
    const reply = $('[data-ai-reply]', win);
    $('[data-ai-conf]', win).textContent = d.label;
    $('.meter i', win).style.width = d.level + '%';
    const chips = $('[data-ai-chips]', win);
    chips.textContent = '';
    d.chips.forEach((c, i) => { const sp = document.createElement('span'); sp.textContent = c; sp.style.animationDelay = i * 80 + 'ms'; chips.appendChild(sp); });
    if (!animate || reduceMotion) { reply.textContent = d.ai; return; }
    reply.innerHTML = '<span class="dots-typing"><i></i><i></i><i></i></span>';
    let n = 0;
    const step = () => { reply.textContent = d.ai.slice(0, ++n); if (n < d.ai.length) aiTimers.set(win, setTimeout(step, 14)); };
    aiTimers.set(win, setTimeout(step, 450));
  }

  /* QuickCash flow */
  const flowTimers = new WeakMap();
  function setFlow(phone, state) {
    clearTimeout(flowTimers.get(phone));
    phone.dataset.state = state;
    if (state === 'processing') flowTimers.set(phone, setTimeout(() => setFlow(phone, 'success'), reduceMotion ? 300 : 1700));
  }

  function initDemos(scope) {
    $$('.win--ai', scope).forEach(w => renderDomain(w, w.dataset.domain || 'medical', false));
  }

  function applyFilter(cat) {
    $$('[data-filter]').forEach(b => { const on = b.dataset.filter === cat; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); });
    const wraps = $$('.page[data-page="work"] .frame-wrap[data-cat]');
    wraps.forEach(w => w.classList.toggle('is-hidden', cat !== 'all' && w.dataset.cat !== cat));
    if (selected && (!selected.isConnected || selected.closest('.is-hidden'))) select(null);
    buildLayers();
    updateFrameTitles();
    if (!view.moved) fit(); else { clampPan(); applyView(); }
    wraps.filter(w => !w.classList.contains('is-hidden')).forEach((w, i) => {
      w.classList.remove('enter'); w.style.setProperty('--i', i + 1); void w.offsetWidth; w.classList.add('enter');
    });
  }

  document.addEventListener('click', e => {
    const t = e.target;
    let el;
    if ((el = t.closest('.al'))) {
      const open = el.getAttribute('aria-expanded') !== 'true';
      $$('.al', el.parentElement).forEach(a => { const o = a === el && open; a.classList.toggle('is-open', o); a.setAttribute('aria-expanded', String(o)); });
    } else if ((el = t.closest('[data-demo="taken"]'))) {
      const phone = el.closest('.phone');
      const done = phone.classList.toggle('is-done');
      el.textContent = done ? 'Undo' : 'Mark as taken';
      const first = $('.al[data-first]', el.closest('.proj__preview'));
      if (first) {
        const small = $('small', first), sev = $('.sev', first);
        if (!small.dataset.orig) small.dataset.orig = small.textContent;
        small.textContent = done ? 'Patient logged a dose' : small.dataset.orig;
        sev.className = 'sev ' + (done ? 'sev--low' : 'sev--high');
      }
    } else if ((el = t.closest('[data-amount]'))) {
      $$('[data-amount]', el.parentElement).forEach(b => b.classList.toggle('is-on', b === el));
      $('.amt', el.closest('.phone')).textContent = el.dataset.amount;
    } else if ((el = t.closest('[data-flow]'))) {
      const phone = el.closest('.phone');
      const next = { amount: 'pin', pin: 'processing' };
      if (el.dataset.flow === 'reset') setFlow(phone, 'amount');
      else if (next[phone.dataset.state]) setFlow(phone, next[phone.dataset.state]);
    } else if ((el = t.closest('[data-role-tab]'))) {
      const win = el.closest('.win--role');
      win.dataset.role = el.dataset.roleTab;
      $$('[data-role-tab]', win).forEach(b => { const on = b === el; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
      $('[data-role-label]', win).textContent = el.textContent;
    } else if ((el = t.closest('[data-domain-tab]'))) {
      renderDomain(el.closest('.win--ai'), el.dataset.domainTab);
    } else if ((el = t.closest('[data-filter]'))) {
      applyFilter(el.dataset.filter);
    }
  });

  // arrow keys move between tabs
  document.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const tab = e.target.closest && e.target.closest('.tabs button');
    if (!tab) return;
    const all = $$('button', tab.parentElement);
    const next = all[(all.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length];
    e.preventDefault(); next.focus(); next.click();
  });

  /* case study view */
  function sectionHTML(sec, i) {
    let body = '';
    switch (sec.type) {
      case 'text': body = `<p>${esc(sec.body)}</p>`; break;
      case 'quote': body = `<blockquote class="cs-quote">${esc(sec.body)}</blockquote>`; break;
      case 'list': body = `<ol class="cs-list ${sec.check ? 'cs-list--check' : ''}">${sec.items.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`; break;
      case 'personas': body = `<div class="cs-personas">${sec.items.map(p => `<div class="persona"><span class="av">${esc(p.initials)}</span><b>${esc(p.name)}</b><small>${esc(p.role)}</small><blockquote>${esc(p.quote)}</blockquote></div>`).join('')}</div>`; break;
      case 'process': body = `<div class="cs-process">${sec.items.map((p, n) => `<div class="step"><small>${String(n + 1).padStart(2, '0')}</small><b>${esc(p[0])}</b><p>${esc(p[1])}</p></div>`).join('')}</div>`; break;
      case 'flow': {
        const node = st => { const o = typeof st === 'string' ? { t: st } : st; return `<span class="node${o.k ? ' node--' + o.k : ''}">${esc(o.t)}</span>`; };
        const lanes = sec.lanes || [{ label: '', steps: sec.steps }];
        body = `<div class="cs-lanes">${lanes.map(l =>
          `<div class="cs-lane"><div class="cs-lane__head"><b>${esc(l.label)}</b>${l.from ? `<small>branches from ${esc(l.from)}</small>` : ''}</div>` +
          `<div class="cs-flow" role="list">${l.steps.map((st, n) => `${n ? '<span class="arrow" aria-hidden="true">→</span>' : ''}${node(st)}`).join('')}</div></div>`).join('')}</div>` +
          (sec.note ? `<p class="cs-note">${esc(sec.note)}</p>` : '');
        break;
      }
      case 'cards': body = `<div class="cs-cards${sec.items.length % 3 === 0 && sec.items.length > 3 ? ' cs-cards--3' : ''}">${sec.items.map(c => `<div class="cs-card">${c.tag ? `<small class="cs-tag">${esc(c.tag)}</small>` : ''}<b>${esc(c.title)}</b><p>${esc(c.body)}</p></div>`).join('')}</div>`; break;
      case 'problem': body = `<p class="cs-statement">${esc(sec.statement)}</p><dl class="cs-rows">${sec.rows.map(r => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl>`; break;
      case 'decisions': body = `<div class="cs-decisions">${sec.items.map((d, n) =>
        `<article class="cs-dec"><header><small>${String(n + 1).padStart(2, '0')}</small><h3>${esc(d.title)}</h3></header>` +
        `<div class="cs-dec__grid"><div class="is-chose"><small>Chose</small><p>${esc(d.chose)}</p></div><div class="is-over"><small>Over</small><p>${esc(d.over)}</p></div></div>` +
        `<p class="cs-dec__why"><b>Why:</b> ${esc(d.why)}</p></article>`).join('')}</div>`; break;
      case 'iterations': body = `<div class="cs-iters">${sec.items.map((d, n) =>
        `<article class="cs-iter"><header><small>V${n + 1}</small><h3>${esc(d.title)}</h3></header>` +
        `<div class="cs-iter__grid"><div><small>First version</small><p>${esc(d.before)}</p></div><div class="is-why"><small>What went wrong</small><p>${esc(d.why)}</p></div><div class="is-after"><small>What changed</small><p>${esc(d.after)}</p></div></div></article>`).join('')}</div>`; break;
      case 'prototype': body = `<p>${esc(sec.body)}</p>${sec.hint ? `<p class="cs-hint"><b>Where to start:</b> ${esc(sec.hint)}</p>` : ''}` +
        `<div class="cs-proto"><div class="cs-proto__bar"><span class="cs-proto__dots"><i></i><i></i><i></i></span><span class="cs-proto__url">${esc(sec.src)}</span><a href="${esc(sec.src)}" target="_blank" rel="noopener">Open in a new tab ↗</a></div>` +
        `<iframe src="${esc(sec.src)}" title="${esc(sec.title)}" loading="lazy" allow="fullscreen"></iframe></div>`; break;
      case 'status': body = `<div class="cs-status">${sec.columns.map(c => `<div class="cs-status__col is-${c.tone}"><h3>${esc(c.label)}</h3><ul>${c.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>`; break;
    }
    return `<section class="cs-sec" id="cs-${i}"><h2><span>${String(i + 1).padStart(2, '0')}</span>${esc(sec.title)}</h2>${body}</section>`;
  }

  function openCase(id) {
    const c = window.BALA_CASES[id], host = $('#case');
    caseTrigger = document.activeElement;
    caseOpen = id;
    const keys = Object.keys(window.BALA_CASES);
    const idx = keys.indexOf(id);
    const prev = window.BALA_CASES[keys[(idx - 1 + keys.length) % keys.length]], prevId = keys[(idx - 1 + keys.length) % keys.length];
    const next = window.BALA_CASES[keys[(idx + 1) % keys.length]], nextId = keys[(idx + 1) % keys.length];

    host.style.setProperty('--c', c.color);
    host.innerHTML =
      `<div class="case__bar"><button class="btn btn--ghost case__back" type="button"><svg class="ic" style="transform:rotate(180deg)"><use href="#i-chev"/></svg>Work</button>` +
      `<div class="case__crumb"><i class="dot"></i>${esc(c.short)}</div><span class="case__spacer"></span>` +
      `<span class="badge">Esc to close</span></div>` +
      `<div class="case__scroll"><article class="case__doc">` +
        `<p class="cs-kicker">${esc(c.kicker)}</p><h1 class="cs-title">${esc(c.title)}</h1>` +
        `<div class="cs-tags">${c.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>` +
        `<div class="cs-meta">${c.meta.map(m => `<div><small>${esc(m[0])}</small><b>${esc(m[1])}</b></div>`).join('')}</div>` +
        `<div class="cs-preview" data-slot></div>` +
        `<nav class="toc" aria-label="Sections">${c.sections.map((sec, i) => `<button class="toc__chip" type="button" data-goto="cs-${i}">${esc(sec.title)}</button>`).join('')}</nav>` +
        c.sections.map(sectionHTML).join('') +
        `<div class="cs-foot">` +
          `<a class="btn btn--primary" href="${esc(c.file)}" target="_blank" rel="noopener">Original long-form page ↗</a>` +
          (c.live ? `<a class="btn btn--ghost" href="${esc(c.live)}" target="_blank" rel="noopener">View live prototype ↗</a>` : '') +
          `<a class="btn btn--ghost" href="#/work/${prevId}">← ${esc(prev.short)}</a>` +
          `<a class="btn btn--ghost" href="#/work/${nextId}">${esc(next.short)} →</a>` +
        `</div>` +
      `</article></div>`;

    const src = document.querySelector(`#work-${id} .proj__preview`);
    const slot = $('[data-slot]', host);
    if (src) {
      const clone = src.cloneNode(true);
      clone.classList.remove('is-loading');
      clone.removeAttribute('data-layer');
      $$('[data-layer]', clone).forEach(n => n.removeAttribute('data-layer'));
      $$('[data-state]', clone).forEach(n => { n.dataset.state = 'amount'; });
      $$('.is-done', clone).forEach(n => n.classList.remove('is-done'));
      slot.appendChild(clone);
      initDemos(clone);
    } else slot.remove();

    host.hidden = false;
    $('.case__scroll', host).scrollTop = 0;
    $('.case__back', host).focus({ preventScroll: true });
    setHover(null);
    $('#crumbPage').textContent = `Work / ${c.short}`;
    document.title = `${c.short} — Case study · Bala`;
    $('#stSel').textContent = `Case study · ${c.short}`;
  }

  function closeCase() {
    if (!caseOpen) return;
    const host = $('#case');
    host.hidden = true;
    host.textContent = '';
    caseOpen = null;
    $('#crumbPage').textContent = PAGES[currentPage()];
    document.title = `${PAGES[currentPage()]} — Bala · Senior UX/UI Designer`;
    $('#stSel').textContent = selected ? `${selected.dataset.layer} · ${selected.dataset.type}` : 'No selection';
    if (caseTrigger && caseTrigger.isConnected && caseTrigger.focus) caseTrigger.focus({ preventScroll: true });
    caseTrigger = null;
  }

  function syncCase() {
    const id = currentCase();
    if (id === caseOpen) return;
    if (id) { if (caseOpen) closeCase(); openCase(id); } else closeCase();
  }

  $('#case').addEventListener('click', e => {
    if (e.target.closest('.case__back')) { location.hash = '#/work'; return; }
    const chip = e.target.closest('[data-goto]');
    if (chip) { const t = document.getElementById(chip.dataset.goto); if (t) t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
  });

  /* ---------- collapsible panels & sections ---------- */
  const app = $('#app');
  const isMobile = matchMedia('(max-width: 900px)');

  function savePanels() {
    try { localStorage.setItem('bala-panels', JSON.stringify({ left: app.dataset.left === 'collapsed', right: app.dataset.right === 'collapsed' })); } catch (e) {}
  }
  function setPanel(side, collapsed, persist = true) {
    app.dataset[side] = collapsed ? 'collapsed' : 'open';
    const btn = $(side === 'left' ? '#collapseLeft' : '#collapseRight');
    btn.setAttribute('aria-expanded', String(!collapsed));
    btn.setAttribute('aria-label', `${collapsed ? 'Expand' : 'Collapse'} ${side} panel`);
    btn.title = `${collapsed ? 'Expand' : 'Collapse'} panel (Alt+${side === 'left' ? 1 : 2})`;
    if (persist && !isMobile.matches) savePanels();
  }
  const togglePanel = side => setPanel(side, app.dataset[side] !== 'collapsed');
  $('#collapseLeft').addEventListener('click', () => togglePanel('left'));
  $('#collapseRight').addEventListener('click', () => togglePanel('right'));

  // phones and small tablets: panels are drawers opened from the top bar
  const closeDrawers = () => { if (isMobile.matches) { setPanel('left', true, false); setPanel('right', true, false); } };
  const openDrawer = side => {
    const other = side === 'left' ? 'right' : 'left';
    setPanel(other, true, false);
    togglePanel(side);
  };
  $('#openLeft').addEventListener('click', () => openDrawer('left'));
  $('#openRight').addEventListener('click', () => openDrawer('right'));
  $('#scrim').addEventListener('click', closeDrawers);
  $('#pages').addEventListener('click', e => { if (e.target.closest('a')) closeDrawers(); });
  $('#layers').addEventListener('click', e => { if (e.target.closest('.layer') && !e.target.closest('.layer__chev')) closeDrawers(); });
  const onBreakpoint = () => {
    if (isMobile.matches) { closeDrawers(); return; }
    try {
      const saved = JSON.parse(localStorage.getItem('bala-panels') || '{}');
      setPanel('left', !!saved.left, false); setPanel('right', !!saved.right, false);
    } catch (err) { setPanel('left', false, false); setPanel('right', false, false); }
  };
  isMobile.addEventListener('change', onBreakpoint);

  // Pages / Layers sections
  $$('.side-title').forEach(b => b.addEventListener('click', () => {
    const closed = b.closest('.side-section').classList.toggle('is-collapsed');
    b.setAttribute('aria-expanded', String(!closed));
  }));

  // inspector sections (delegated, survive re-renders)
  $('#inspector').addEventListener('click', e => {
    const b = e.target.closest('.sec-toggle');
    if (!b) return;
    const sec = b.closest('.insp-sec');
    const closed = sec.classList.toggle('is-collapsed');
    if (closed) closedSecs.add(sec.dataset.sec); else closedSecs.delete(sec.dataset.sec);
    b.setAttribute('aria-expanded', String(!closed));
  });

  // keep the canvas fitted while panels animate open/closed
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => { if (!view.moved) fit(); else { clampPan(); applyView(); } }).observe(viewport);
  }

  /* ---------- loader: the cursor draws the canvas frames (first load + every page switch) ---------- */
  const bootEl = $('#boot'), bootCursor = $('#bootCursor'), bootLabel = $('#bootLabel'), bootBar = $('#bootBar');
  let drawId = 0, drawSkip = null, drawFirst = false, bootStarted = false;
  const drawedPages = new Set();
  $('#bootSkip').addEventListener('click', () => { if (drawSkip) drawSkip(); });
  addEventListener('keydown', e => { if (drawSkip && (drawFirst || e.key === 'Escape')) drawSkip(); });

  async function runDraw(first, rich = first) {
    const id = ++drawId, alive = () => id === drawId;
    let skipped = false;
    drawSkip = () => { skipped = true; };
    drawFirst = first;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const page = currentPage();

    // reset whatever a previous run left behind
    $$('.boot__box', bootEl).forEach(n => n.remove());
    $$('.frame-wrap.is-drawn').forEach(w => w.classList.remove('is-drawn'));
    $$('.frame [data-layer].is-placed').forEach(l => l.classList.remove('is-placed'));
    bootBar.style.transition = 'none'; bootBar.style.width = '0%'; void bootBar.offsetWidth; bootBar.style.transition = '';
    bootLabel.textContent = first ? 'Opening Bala Studio…' : `Drawing ${PAGES[page]}…`;

    const finish = async () => {
      if (!alive()) return;
      $$('.page.is-active .frame-wrap').forEach(w => w.classList.add('is-drawn'));
      $$('.page.is-active .frame [data-layer]').forEach(l => l.classList.add('is-placed'));
      bootCursor.style.opacity = 0;
      bootEl.classList.add('is-done');
      await wait(first ? 450 : 260);
      if (!alive()) return;
      root.classList.remove('is-booting', 'is-drawing');
      booted = true;
      drawSkip = null;
      $$('.boot__box', bootEl).forEach(n => n.remove());
      placeOverlays();
    };

    if (first) {
      // the workspace chrome appears immediately — only canvas content is drawn
      $$('.part').forEach(p => p.classList.add('is-in'));
    } else {
      root.classList.add('is-drawing');
    }
    if (reduceMotion || caseOpen) return finish(); // a case study covers the canvas, so there is nothing to draw

    bootEl.classList.toggle('is-quick', !rich);
    bootEl.classList.remove('is-done');

    const vp = viewport.getBoundingClientRect();
    const onScreen = r => r.width > 0 && r.bottom > vp.top + 24 && r.top < vp.bottom - 24 && r.right > vp.left && r.left < vp.right;
    const clampPt = (x, y) => [clamp(x, vp.left, vp.right - 4), clamp(y, vp.top, vp.bottom - 4)];
    const frames = $$('.page.is-active .frame');
    const seen = frames.filter(f => onScreen(f.getBoundingClientRect()));
    const kidsOf = f => layersOf(f).filter(c => onScreen(c.getBoundingClientRect()));
    const kidTotal = seen.reduce((n, f) => n + kidsOf(f).length, 0);
    const total = seen.length + kidTotal;
    // later pages share a time budget so busy pages (Components) stay snappy
    const t = rich ? clamp(2600 / Math.max(kidTotal, 1), 70, 280) : clamp(1200 / Math.max(kidTotal, 1), 50, 240);
    const kid = { move: Math.round(t * .4), dur: Math.round(t * .6), gap: rich ? 40 : Math.round(t * .12) };
    const fr = rich ? { move: 240, dur: 460, gap: 120 } : { move: 130, dur: 280, gap: 50 };
    let done = 0;
    const tick = name => { bootLabel.textContent = `Drawing ${name}`; bootBar.style.width = `${Math.min(100, (++done / Math.max(total, 1)) * 100)}%`; };

    async function draw(el, { name = '', small = false, move, dur }) {
      const r = el.getBoundingClientRect();
      if (!onScreen(r)) return null;
      const box = document.createElement('div');
      box.className = 'boot__box' + (small ? ' boot__box--sm' : '');
      box.innerHTML = small ? '' : `<span class="boot__name">${esc(name)}</span><span class="boot__size">0 × 0</span>`;
      Object.assign(box.style, { left: r.left + 'px', top: r.top + 'px', width: '0px', height: '0px' });
      bootEl.appendChild(box);

      const [sx, sy] = clampPt(r.left, r.top);
      bootCursor.style.transitionDuration = move + 'ms';
      bootCursor.style.transform = `translate(${sx}px, ${sy}px)`;
      await wait(move + 20);
      if (skipped || !alive()) return null;

      box.style.transition = `width ${dur}ms var(--ease), height ${dur}ms var(--ease), opacity .3s`;
      bootCursor.style.transitionDuration = dur + 'ms';
      void box.offsetWidth;
      box.style.width = r.width + 'px';
      box.style.height = r.height + 'px';
      const [ex, ey] = clampPt(r.right, r.bottom);
      bootCursor.style.transform = `translate(${ex}px, ${ey}px)`;

      if (!small) {
        const size = $('.boot__size', box), t0 = performance.now();
        (function loop() {
          const b = box.getBoundingClientRect();
          size.textContent = `${Math.round(b.width)} × ${Math.round(b.height)}`;
          if (performance.now() - t0 < dur + 30 && alive()) requestAnimationFrame(loop);
        })();
      }
      await wait(dur + 30);
      return box;
    }
    const fade = (box, ms) => { if (!box) return; box.style.opacity = 0; setTimeout(() => box.remove(), ms); };

    bootCursor.style.transition = 'none';
    bootCursor.style.transform = `translate(${vp.left + vp.width / 2}px, ${vp.top + 40}px)`;
    void bootCursor.offsetWidth;
    bootCursor.style.transition = '';
    bootCursor.style.opacity = 1;
    await wait(first ? 500 : 160); // let the panels fade in on first load
    if (!alive()) return;

    for (const frame of frames) {
      if (skipped || !alive()) break;
      const wrap = frame.closest('.frame-wrap');
      const name = frame.dataset.layer;
      const box = await draw(frame, { name, move: fr.move, dur: fr.dur });
      if (skipped || !alive()) break;
      wrap.classList.add('is-drawn');
      fade(box, 350);
      if (box) tick(`${name} frame`);
      await wait(box ? fr.gap : 0);

      for (const child of layersOf(frame)) {
        if (skipped || !alive()) break;
        const cb = await draw(child, { small: true, move: kid.move, dur: kid.dur });
        if (skipped || !alive()) break;
        child.classList.add('is-placed');
        $$('[data-layer]', child).forEach((n, i) => setTimeout(() => { if (alive()) n.classList.add('is-placed'); }, 60 + i * 55));
        fade(cb, 300);
        if (cb) tick(child.dataset.layer.toLowerCase());
        await wait(cb ? kid.gap : 0);
      }
    }
    if (!alive()) return;
    if (!skipped) { bootLabel.textContent = 'Ready'; bootBar.style.width = '100%'; await wait(first ? 450 : 120); }
    finish();
  }
  function boot() { bootStarted = true; drawedPages.add(currentPage()); return runDraw(true); }

  /* ---------- About · Skills · Components ---------- */
  function updateSwatches() {
    const cs = getComputedStyle(root);
    $$('.cm-sw').forEach(sw => {
      const t = sw.dataset.token;
      $('i', sw).style.background = `var(--${t})`;
      $('code', sw).textContent = cs.getPropertyValue('--' + t).trim().toUpperCase();
    });
  }

  function applySkillFilter(group) {
    $$('[data-sk]').forEach(b => { const on = b.dataset.sk === group; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); });
    $$('.page[data-page="skills"] [data-group]').forEach(el => el.classList.toggle('is-dim', group !== 'all' && el.dataset.group !== group));
  }

  /* toasts */
  const TOASTS = {
    ok:   ['Saved', 'Your changes are up to date.', 'i-check'],
    err:  ['Couldn’t save', 'Check your connection and try again.', 'i-alert'],
    info: ['Heads up', 'This is an info toast. It dismisses itself.', 'i-info']
  };
  function toast(kind = 'info', title, text) {
    const host = $('#toasts'), d = TOASTS[kind] || TOASTS.info;
    const el = document.createElement('div');
    el.className = `cm-toast cm-toast--${TOASTS[kind] ? kind : 'info'}`;
    el.setAttribute('role', kind === 'err' ? 'alert' : 'status');
    el.innerHTML = `<span class="cm-toast__ic"><svg class="ic"><use href="#${d[2]}"/></svg></span><div><b></b><p></p></div><button class="icon-btn cm-toast__x" type="button" aria-label="Dismiss"><svg class="ic"><use href="#i-x"/></svg></button>`;
    $('b', el).textContent = title || d[0];
    $('p', el).textContent = text || d[1];
    const kill = () => { clearTimeout(timer); el.classList.add('is-out'); setTimeout(() => el.remove(), reduceMotion ? 0 : 200); };
    const timer = setTimeout(kill, 3600);
    $('.cm-toast__x', el).addEventListener('click', kill);
    host.appendChild(el);
    while (host.children.length > 3) host.firstElementChild.remove();
  }
  window.BALA_TOAST = toast;

  /* live controls (delegated) */
  const retryTimers = new WeakMap();
  document.addEventListener('click', e => {
    const t = e.target;
    let el;
    if ((el = t.closest('[data-sk]'))) return applySkillFilter(el.dataset.sk);
    if ((el = t.closest('.cm-switch:not(:disabled)'))) {
      el.setAttribute('aria-checked', String(el.getAttribute('aria-checked') !== 'true'));
    } else if ((el = t.closest('.cm-check:not(:disabled)'))) {
      el.setAttribute('aria-checked', String(el.getAttribute('aria-checked') !== 'true'));
    } else if ((el = t.closest('.cm-seg button'))) {
      $$('button', el.parentElement).forEach(b => b.setAttribute('aria-pressed', String(b === el)));
    } else if ((el = t.closest('.cm-tabs [role="tab"]:not(:disabled)'))) {
      $$('[role="tab"]', el.parentElement).forEach(b => b.setAttribute('aria-selected', String(b === el)));
    } else if ((el = t.closest('[data-toast]'))) {
      toast(el.dataset.toast);
    } else if ((el = t.closest('[data-cm="save"]'))) {
      if (el.classList.contains('is-loading')) return;
      el.classList.add('is-loading'); el.setAttribute('aria-busy', 'true');
      setTimeout(() => { el.classList.remove('is-loading'); el.removeAttribute('aria-busy'); toast('ok'); }, reduceMotion ? 200 : 1300);
    } else if ((el = t.closest('[data-retry]'))) {
      const card = el.closest('.cm-state');
      clearTimeout(retryTimers.get(card));
      if (el.dataset.retry === 'reset') { card.dataset.state = 'error'; return; }
      card.dataset.state = 'loading';
      retryTimers.set(card, setTimeout(() => { card.dataset.state = 'ok'; }, reduceMotion ? 300 : 1400));
    }
  });

  document.addEventListener('input', e => {
    const inp = e.target.closest('[data-cm-email]');
    if (!inp) return;
    const msg = document.getElementById(inp.getAttribute('aria-describedby'));
    const v = inp.value.trim();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    inp.classList.toggle('is-valid', !!v && ok);
    inp.classList.toggle('is-error', !!v && !ok);
    if (v && !ok) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid');
    msg.className = !v ? '' : ok ? 'is-valid' : 'is-error';
    msg.textContent = !v ? 'Type an email to try it' : ok ? 'Looks good' : 'Enter a valid email address';
  });

  /* keyboard focus: pan the canvas to a focused element instead of letting the container scroll */
  viewport.addEventListener('scroll', () => { viewport.scrollTop = 0; viewport.scrollLeft = 0; });
  stage.addEventListener('focusin', e => {
    viewport.scrollTop = 0; viewport.scrollLeft = 0;
    const el = e.target;
    if (!(el instanceof Element) || !el.getClientRects().length) return;
    const v = viewport.getBoundingClientRect(), r = el.getBoundingClientRect();
    const margin = 72;
    if (r.top >= v.top + margin && r.bottom <= v.bottom - margin && r.left >= v.left && r.right <= v.right) return;
    view.y += (v.top + v.height / 2) - (r.top + r.height / 2);
    if (r.left < v.left || r.right > v.right) view.x += (v.left + v.width / 2) - (r.left + r.width / 2);
    view.moved = true;
    clampPan(); applyView();
  });

  /* ---------- Contact: the sticky note that won't be caught ---------- */
  const CT_MSGS = [
    'Catch this note if you can!', 'Hahaha', 'You can’t', 'Don’t try, you can’t',
    'Too slow!', 'Nope. Not even close', 'Are you even trying?', 'Okay, I give up',
    'Haha, you fell for it!', 'Seriously, you can’t', 'Okay okay, you win this one', 'Rematch?'
  ];
  const CT_CAUGHT = CT_MSGS.length - 2; // after this message the note stops running and can be clicked

  (function initContact() {
    const stageEl = $('#ctStage'), note = $('#ctNote'), txt = $('#ctText'), count = $('#ctCount');
    if (!stageEl || !note) return;
    const hud = count.parentElement;
    const st = { i: 0, x: 0, y: 0, r: -6, moveAt: 0, msgAt: 0, placed: false };
    const size = () => ({ W: stageEl.offsetWidth, H: stageEl.offsetHeight, w: note.offsetWidth, h: note.offsetHeight });

    function apply(instant) {
      if (instant) note.style.transition = 'none';
      note.style.setProperty('--x', st.x + 'px');
      note.style.setProperty('--y', st.y + 'px');
      note.style.setProperty('--r', st.r + 'deg');
      if (instant) { void note.offsetWidth; note.style.transition = ''; }
      if (selected === note) { const t0 = performance.now(); (function loop() { placeOverlays(); if (performance.now() - t0 < 650) requestAnimationFrame(loop); })(); }
    }

    function setMsg() {
      txt.textContent = CT_MSGS[st.i];
      txt.classList.remove('is-pop'); void txt.offsetWidth; txt.classList.add('is-pop');
      count.textContent = Math.min(st.i, CT_CAUGHT);
      hud.classList.remove('is-bump'); void hud.offsetWidth; hud.classList.add('is-bump');
      stageEl.classList.toggle('show-hint', st.i >= 4);
      const caught = st.i >= CT_CAUGHT;
      note.classList.toggle('is-caught', caught);
      note.title = st.i === CT_CAUGHT ? 'Go on, catch it' : st.i > CT_CAUGHT ? 'Click for another round' : 'Try to catch it';
    }

    function layout() {
      const { W, H, w, h } = size();
      if (!W || !H) return; // page not visible yet
      if (!st.placed) { st.x = (W - w) / 2; st.y = (H - h) / 2 - 8; st.placed = true; apply(true); return; }
      st.x = clamp(st.x, 8, Math.max(8, W - w - 8)); st.y = clamp(st.y, 8, Math.max(8, H - h - 8));
      apply(true);
    }

    function dodge(cx, cy) {
      if (st.i >= CT_CAUGHT) return;
      const now = performance.now();
      if (now - st.moveAt < 280) return;
      st.moveAt = now;
      const { W, H, w, h } = size(), pad = 14;
      if (W < w + pad * 2 || H < h + pad * 2) return;
      const sr = stageEl.getBoundingClientRect();
      const px = (cx - sr.left) / view.z, py = (cy - sr.top) / view.z;
      let best = null;
      for (let k = 0; k < 16; k++) {
        const x = pad + Math.random() * (W - w - 2 * pad), y = pad + Math.random() * (H - h - 2 * pad);
        const dp = Math.hypot(x + w / 2 - px, y + h / 2 - py), dm = Math.hypot(x - st.x, y - st.y);
        const score = Math.min(dp, 300) + Math.min(dm, 220) * 0.7;
        if (!best || score > best.s) best = { x, y, s: score };
      }
      st.x = best.x; st.y = best.y; st.r = Math.round((Math.random() * 28 - 14) * 10) / 10;
      apply();
      if (now - st.msgAt > 520) { st.msgAt = now; st.i++; setMsg(); }
    }

    function burst() {
      if (reduceMotion) return;
      const { w, h } = size(), cx = st.x + w / 2, cy = st.y + h / 2;
      const colors = ['var(--accent)', 'var(--clinico)', 'var(--edupulse)', 'var(--quickcash)', 'var(--ai-patterns)', '#FFDC5F'];
      for (let k = 0; k < 22; k++) {
        const a = Math.random() * Math.PI * 2, d = 70 + Math.random() * 110, el = document.createElement('i');
        el.className = 'ct-bit';
        el.style.cssText = `left:${cx}px;top:${cy}px;--c:${colors[k % colors.length]};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d + 30}px;--rot:${Math.random() * 540 - 270}deg`;
        stageEl.appendChild(el);
        setTimeout(() => el.remove(), 1000);
      }
    }

    function reset() {
      st.i = 0; st.moveAt = st.msgAt = 0; st.r = -6;
      const { W, H, w, h } = size();
      st.x = (W - w) / 2; st.y = (H - h) / 2 - 8;
      apply(); setMsg();
    }

    const near = (cx, cy) => {
      const r = note.getBoundingClientRect(), m = 26 * view.z;
      return cx > r.left - m && cx < r.right + m && cy > r.top - m && cy < r.bottom + m;
    };

    // the chase: the note runs when the pointer gets close
    stageEl.addEventListener('pointermove', e => {
      if (reduceMotion || e.pointerType === 'touch' || tool === 'hand' || spaceDown) return;
      if (near(e.clientX, e.clientY)) dodge(e.clientX, e.clientY);
    });
    // touch and pen: a tap on it makes it run
    note.addEventListener('pointerdown', e => {
      if (reduceMotion || e.pointerType === 'mouse' || st.i >= CT_CAUGHT) return;
      dodge(e.clientX, e.clientY);
    });
    note.addEventListener('click', e => {
      if (st.i < CT_CAUGHT) {
        if (reduceMotion) { st.i++; setMsg(); return; }  // no running for reduced motion: each click is a round
        const r = note.getBoundingClientRect();
        dodge(e.detail === 0 ? r.left + r.width / 2 : e.clientX, e.detail === 0 ? r.top + r.height / 2 : e.clientY); // keyboard users can play too
        return;
      }
      if (st.i === CT_CAUGHT) { st.i++; setMsg(); burst(); return; }  // caught!  -> "Rematch?"
      reset();                                                         // rematch
    });

    if ('ResizeObserver' in window) new ResizeObserver(layout).observe(stageEl);
    setMsg(); count.textContent = '0';
    hud.classList.remove('is-bump');
    layout();
  })();

  /* copy-to-clipboard buttons */
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    const v = b.dataset.copy;
    let ok = false;
    try { await navigator.clipboard.writeText(v); ok = true; }
    catch (err) {
      try { const ta = document.createElement('textarea'); ta.value = v; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove(); } catch (e2) {}
    }
    toast(ok ? 'ok' : 'err', ok ? 'Copied' : 'Couldn’t copy', ok ? v : 'Select the text and copy it manually.');
  });

  /* ---------- Step 4: command palette · shortcuts · Dev Mode · minimap ---------- */
  const isMac = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || '');
  const MOD = isMac ? '⌘' : 'Ctrl';
  $$('.mod-k').forEach(k => { k.textContent = isMac ? '⌘K' : 'Ctrl K'; });
  const ic = (id, extra = '') => `<svg class="ic" ${extra}><use href="#${id}"/></svg>`;

  async function copyText(v, title, text) {
    let ok = false;
    try { await navigator.clipboard.writeText(v); ok = true; }
    catch (err) {
      try { const ta = document.createElement('textarea'); ta.value = v; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove(); } catch (e2) {}
    }
    toast(ok ? 'ok' : 'err', ok ? title : 'Couldn’t copy', ok ? text : 'Select the text and copy it manually.');
    return ok;
  }

  /* --- Dev Mode --- */
  const devBtn = $('#devBtn'), stDev = $('#stDev'), redlines = document.createElement('div');
  redlines.className = 'redlines'; redlines.id = 'redlines';
  $('#overlay').prepend(redlines);

  const TOKEN_FOR = {};
  function tokenName(rgb) {
    const h = toHex(rgb); if (!h) return null;
    return tokenMap[h.split(' ')[0]] || null;
  }
  const r1 = v => Math.round(parseFloat(v) * 10) / 10;

  cssBlock = (el, cs) => {
    const z = view.z, r = el.getBoundingClientRect();
    const rows = [];
    const add = (k, v, tok) => rows.push([k, v, tok]);
    add('width', `${Math.round(r.width / z)}px`);
    add('height', `${Math.round(r.height / z)}px`);
    if (cs.display !== 'inline' && cs.display !== 'block') add('display', cs.display);
    if (/flex/.test(cs.display)) {
      if (cs.flexDirection !== 'row') add('flex-direction', cs.flexDirection);
      if (cs.alignItems !== 'normal') add('align-items', cs.alignItems);
      if (cs.justifyContent !== 'normal') add('justify-content', cs.justifyContent);
    }
    if (/flex|grid/.test(cs.display)) {
      const g = cs.columnGap === 'normal' ? cs.rowGap : cs.columnGap;
      if (parseFloat(g)) add('gap', `${r1(g)}px`);
    }
    const pad = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].map(v => `${r1(v)}px`);
    if (pad.some(v => v !== '0px')) add('padding', pad.every(v => v === pad[0]) ? pad[0] : pad.join(' '));
    if (cs.backgroundImage !== 'none') add('background', 'linear-gradient(…)');
    else { const t = tokenName(cs.backgroundColor); if (toHex(cs.backgroundColor)) add('background', t ? `var(--${t})` : toHex(cs.backgroundColor).split(' ')[0], !!t); }
    if (parseFloat(cs.borderTopWidth) > 0) {
      const t = tokenName(cs.borderTopColor);
      add('border', `${r1(cs.borderTopWidth)}px ${cs.borderTopStyle} ${t ? `var(--${t})` : (toHex(cs.borderTopColor) || '').split(' ')[0]}`, !!t);
    }
    if (parseFloat(cs.borderTopLeftRadius)) add('border-radius', `${r1(cs.borderTopLeftRadius)}px`);
    if (el.dataset.type === 'Text' || el.dataset.type === 'Component') {
      add('font-family', `'${cs.fontFamily.split(',')[0].replace(/["']/g, '')}'`);
      add('font-size', `${r1(cs.fontSize)}px`);
      add('font-weight', cs.fontWeight);
      if (cs.lineHeight !== 'normal') add('line-height', `${r1(cs.lineHeight)}px`);
      if (parseFloat(cs.letterSpacing)) add('letter-spacing', `${r1(cs.letterSpacing)}px`);
      const t = tokenName(cs.color); add('color', t ? `var(--${t})` : (toHex(cs.color) || '').split(' ')[0], !!t);
    }
    if (cs.boxShadow !== 'none') add('box-shadow', cs.boxShadow.length > 44 ? cs.boxShadow.slice(0, 41) + '…' : cs.boxShadow);
    if (parseFloat(cs.opacity) < 1) add('opacity', String(r1(cs.opacity * 100) / 100));
    const name = (el.dataset.layer || 'layer').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const plain = `.${name} {\n${rows.map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}`;
    const html = `<span class="t">.${esc(name)}</span> {\n` + rows.map(([k, v, tok]) => `  <span class="k">${k}</span>: ${tok ? `<span class="t">${esc(v)}</span>` : esc(v)};`).join('\n') + `\n}`;
    return `<div class="code"><div class="code__bar"><span>CSS</span><button class="copy-btn" type="button" data-copy-css="${esc(plain)}">${ic('i-copy')}Copy</button></div><pre><code>${html}</code></pre></div>`;
  };

  function setDev(on, announce = true) {
    devOn = on;
    app.dataset.dev = on ? 'on' : 'off';
    devBtn.setAttribute('aria-checked', String(on));
    stDev.hidden = !on;
    const pt = $('.right__head .panel-title'); if (pt) pt.textContent = on ? 'Inspect' : 'Design';
    renderInspector();
    drawRedlines();
    if (announce) toast('info', on ? 'Dev Mode on' : 'Dev Mode off', on ? 'Select a layer to copy its CSS. Hover another to measure spacing.' : 'Back to the design view.');
  }
  devBtn.addEventListener('click', () => setDev(!devOn));
  $('#inspector').addEventListener('click', e => {
    const b = e.target.closest('[data-copy-css]'); if (!b) return;
    copyText(b.dataset.copyCss, 'CSS copied', 'Paste it into your stylesheet.').then(ok => {
      if (!ok) return;
      b.classList.add('is-done'); b.lastChild.textContent = 'Copied';
      setTimeout(() => { if (b.isConnected) { b.classList.remove('is-done'); b.lastChild.textContent = 'Copy'; } }, 1400);
    });
  });

  /* spacing redlines: padding of the selection, and distances to the hovered layer */
  function drawRedlines() {
    redlines.textContent = '';
    if (!devOn || !selected || !selected.isConnected || !selected.getClientRects().length) return;
    const v = viewport.getBoundingClientRect(), z = view.z;
    const rect = el => { const r = el.getBoundingClientRect(); return { l: r.left - v.left, t: r.top - v.top, r: r.right - v.left, b: r.bottom - v.top }; };
    const box = (cls, x, y, w, h) => { const d = document.createElement('i'); d.className = cls; d.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; redlines.appendChild(d); };
    const lab = (x, y, val) => { const n = Math.round(val / z); if (n < 1) return; const d = document.createElement('span'); d.className = 'rl-lab'; d.style.cssText = `left:${x}px;top:${y}px`; d.textContent = n; redlines.appendChild(d); };
    const A = rect(selected), cs = getComputedStyle(selected);
    const pt = parseFloat(cs.paddingTop) * z, pr = parseFloat(cs.paddingRight) * z, pb = parseFloat(cs.paddingBottom) * z, pl = parseFloat(cs.paddingLeft) * z;
    if (pt) box('rl-pad', A.l, A.t, A.r - A.l, pt);
    if (pb) box('rl-pad', A.l, A.b - pb, A.r - A.l, pb);
    if (pl) box('rl-pad', A.l, A.t + pt, pl, A.b - A.t - pt - pb);
    if (pr) box('rl-pad', A.r - pr, A.t + pt, pr, A.b - A.t - pt - pb);
    if (!hovered || hovered === selected || !hovered.isConnected || !hovered.getClientRects().length) return;
    const B = rect(hovered);
    const hLine = (x1, x2, y) => { if (x2 - x1 < 1) return; box('rl-line', x1, y - .5, x2 - x1, 1); lab((x1 + x2) / 2, y, x2 - x1); };
    const vLine = (y1, y2, x) => { if (y2 - y1 < 1) return; box('rl-line', x - .5, y1, 1, y2 - y1); lab(x, (y1 + y2) / 2, y2 - y1); };
    const inside = (o, i) => i.l >= o.l - 1 && i.r <= o.r + 1 && i.t >= o.t - 1 && i.b <= o.b + 1;
    const overlapX = Math.min(A.r, B.r) - Math.max(A.l, B.l), overlapY = Math.min(A.b, B.b) - Math.max(A.t, B.t);
    const cx = (a, b) => (Math.max(a.l, b.l) + Math.min(a.r, b.r)) / 2, cy = (a, b) => (Math.max(a.t, b.t) + Math.min(a.b, b.b)) / 2;
    if (inside(A, B) || inside(B, A)) {
      const o = inside(A, B) ? A : B, i = o === A ? B : A, mx = (i.l + i.r) / 2, my = (i.t + i.b) / 2;
      hLine(o.l, i.l, my); hLine(i.r, o.r, my); vLine(o.t, i.t, mx); vLine(i.b, o.b, mx);
    } else {
      if (overlapX <= 0) { const [L, R] = A.r <= B.l ? [A, B] : [B, A]; hLine(L.r, R.l, overlapY > 0 ? cy(A, B) : (A.t + A.b) / 2); }
      if (overlapY <= 0) { const [T, Bt] = A.b <= B.t ? [A, B] : [B, A]; vLine(T.b, Bt.t, overlapX > 0 ? cx(A, B) : (A.l + A.r) / 2); }
      if (overlapX > 0 && overlapY > 0) {
        hLine(Math.min(A.l, B.l), Math.max(A.l, B.l), (A.t + A.b) / 2); vLine(Math.min(A.t, B.t), Math.max(A.t, B.t), (A.l + A.r) / 2);
      }
    }
  }
  onPlace = () => { if (devOn) drawRedlines(); };

  /* --- Minimap --- */
  const map = $('#map'), mapView = $('#mapView'), mapWorld = $('#mapWorld'), mapVp = $('#mapVp'), zMap = $('#zMap');
  let mapOn = false, mapS = 1, mapOX = 0, mapOY = 0;

  function buildMap() {
    if (!mapOn) return;
    const W = stage.offsetWidth, H = stage.offsetHeight;
    if (!W || !H) return;
    const mw = mapView.clientWidth || 172, mh = mapView.clientHeight || 112;
    mapS = Math.min(mw / W, mh / H);
    mapOX = (mw - W * mapS) / 2; mapOY = 0;
    mapWorld.style.cssText = `left:${mapOX}px;top:${mapOY}px;width:${W * mapS}px;height:${H * mapS}px`;
    mapWorld.textContent = '';
    const sr = stage.getBoundingClientRect(), z = view.z;
    $$('.page.is-active .frame').forEach(f => {
      const r = f.getBoundingClientRect();
      const d = document.createElement('i'); d.className = 'map__f';
      if (selected && (f === selected || f.contains(selected))) d.classList.add('is-sel');
      d.style.cssText = `left:${(r.left - sr.left) / z * mapS}px;top:${(r.top - sr.top) / z * mapS}px;width:${Math.max(2, r.width / z * mapS)}px;height:${Math.max(2, r.height / z * mapS)}px`;
      mapWorld.appendChild(d);
    });
    updateMapVp();
  }
  function updateMapVp() {
    if (!mapOn) return;
    const z = view.z;
    const x = mapOX + (-view.x / z) * mapS, y = mapOY + (-view.y / z) * mapS;
    mapVp.style.cssText = `left:${x}px;top:${y}px;width:${viewport.clientWidth / z * mapS}px;height:${viewport.clientHeight / z * mapS}px`;
  }
  onView = updateMapVp;

  function setMap(on, persist = true) {
    mapOn = on; map.hidden = !on;
    zMap.setAttribute('aria-pressed', String(on));
    zMap.setAttribute('aria-label', on ? 'Hide minimap' : 'Show minimap');
    if (persist) { try { localStorage.setItem('bala-map', on ? '1' : '0'); } catch (e) {} }
    if (on) buildMap();
  }
  zMap.addEventListener('click', () => setMap(!mapOn));
  $('#mapClose').addEventListener('click', () => { setMap(false); zMap.focus(); });

  function mapGo(clientX, clientY) {
    const r = mapView.getBoundingClientRect();
    const wx = (clientX - r.left - mapOX) / mapS, wy = (clientY - r.top - mapOY) / mapS;
    view.x = viewport.clientWidth / 2 - wx * view.z;
    view.y = viewport.clientHeight / 2 - wy * view.z;
    view.moved = true; clampPan(); applyView();
  }
  let mapDrag = false;
  mapView.addEventListener('pointerdown', e => { mapDrag = true; mapView.setPointerCapture(e.pointerId); mapGo(e.clientX, e.clientY); setHover(null); });
  mapView.addEventListener('pointermove', e => { if (mapDrag) mapGo(e.clientX, e.clientY); });
  const mapEnd = () => { mapDrag = false; };
  mapView.addEventListener('pointerup', mapEnd); mapView.addEventListener('pointercancel', mapEnd);
  mapView.addEventListener('keydown', e => {
    const step = 90, d = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (!d) return;
    e.preventDefault(); view.x += d[0]; view.y += d[1]; view.moved = true; clampPan(); applyView();
  });
  addEventListener('hashchange', () => requestAnimationFrame(buildMap));
  addEventListener('resize', buildMap);
  if ('ResizeObserver' in window) new ResizeObserver(() => buildMap()).observe(stage);
  stage.addEventListener('click', () => requestAnimationFrame(buildMap));

  /* --- Modal helper --- */
  let modalOpen = null, modalFrom = null;
  function openModal(el, focusEl) {
    if (modalOpen) closeModal(false);
    modalFrom = document.activeElement;
    closeDrawers();
    setHover(null);
    modalOpen = el; uiLock = true; el.hidden = false;
    requestAnimationFrame(() => focusEl && focusEl.focus());
  }
  function closeModal(restore = true) {
    if (!modalOpen) return;
    modalOpen.hidden = true; modalOpen = null; uiLock = false;
    if (restore && modalFrom && modalFrom.isConnected) { try { modalFrom.focus({ preventScroll: true }); } catch (e) {} }
    modalFrom = null;
  }
  $$('.modal [data-close]').forEach(b => b.addEventListener('click', () => closeModal()));

  /* --- Shortcuts sheet --- */
  const keys = $('#keys');
  const SHORTCUTS = [
    ['General', [['Command palette', [MOD, 'K']], ['Keyboard shortcuts', ['?']], ['Toggle Dev Mode', ['D']], ['Toggle theme', ['T']], ['Previous / next page', ['[', ']']]]],
    ['Canvas', [['Move tool', ['V']], ['Hand tool', ['H']], ['Pan', ['Space', 'drag']], ['Zoom', [MOD, 'scroll']], ['Zoom in / out', ['+', '−']], ['Fit to screen', ['Shift', '1']], ['Zoom to 100%', ['Shift', '0']], ['Minimap', ['M']]]],
    ['Selection', [['Select a layer', ['Click']], ['Deselect', ['Esc']], ['Close case study', ['Esc']]]],
    ['Panels', [['Left panel', ['Alt', '1']], ['Right panel', ['Alt', '2']], ['Both panels', [MOD, '\\']]]]
  ];
  $('#keysBody').innerHTML = SHORTCUTS.map(([t, rows]) =>
    `<section class="sheet__grp"><h3>${t}</h3><dl>${rows.map(([n, ks]) => `<div class="sheet__row"><dt>${n}</dt><dd>${ks.map(k => `<kbd>${k}</kbd>`).join('')}</dd></div>`).join('')}</dl></section>`).join('');
  const openKeys = () => openModal(keys, $('#keysX'));
  $('#openKeys').addEventListener('click', openKeys);
  $('#keysX').addEventListener('click', () => closeModal());
  keys.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); closeModal(); }
    else if (e.key === 'Tab') { e.preventDefault(); $('#keysX').focus(); }
  });

  /* --- Command palette --- */
  const pal = $('#pal'), palIn = $('#palIn'), palList = $('#palList');
  let palItems = [], palActive = 0;

  const goPage = k => () => { location.hash = `#/${k}`; };
  const link = (url) => () => { window.open(url, '_blank', 'noopener'); };
  function commands() {
    const list = [];
    Object.entries(PAGES).forEach(([k, n]) => list.push({ g: 'Pages', label: `Go to ${n}`, match: n, icon: 'i-page', hint: 'Page', kw: 'page navigate open', run: goPage(k), cur: currentPage() === k }));
    Object.entries(window.BALA_CASES || {}).forEach(([id, c]) => list.push({ g: 'Case studies', label: c.short, match: `${c.short} ${c.title || ''}`, icon: 'i-frame', hint: 'Case study', kw: 'project work case study', run: () => { location.hash = `#/work/${id}`; } }));
    const act = (label, icon, run, o = {}) => list.push(Object.assign({ g: 'Actions', label, match: label, icon, run }, o));
    act('Toggle Dev Mode', 'i-code', () => setDev(!devOn), { hint: ['D'], kw: 'inspect css code developer' });
    act('Toggle dark / light theme', 'i-moon', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'), { hint: ['T'], kw: 'theme dark light mode appearance' });
    act('Toggle minimap', 'i-map', () => setMap(!mapOn), { hint: ['M'], kw: 'map overview navigator' });
    act('Fit canvas to screen', 'i-fit', fit, { hint: ['Shift', '1'], kw: 'zoom reset view' });
    act('Zoom to 100%', 'i-search', () => $('#zVal').click(), { hint: ['Shift', '0'], kw: 'zoom actual size' });
    act('Zoom in', 'i-plus', () => zoomBy(1.2), { hint: ['+'] });
    act('Zoom out', 'i-minus', () => zoomBy(1 / 1.2), { hint: ['−'] });
    act('Toggle layers panel', 'i-panel-left', () => (isMobile.matches ? openDrawer('left') : togglePanel('left')), { hint: ['Alt', '1'], kw: 'left sidebar pages' });
    act('Toggle inspector', 'i-panel-right', () => (isMobile.matches ? openDrawer('right') : togglePanel('right')), { hint: ['Alt', '2'], kw: 'right sidebar properties design' });
    act('Show keyboard shortcuts', 'i-keys', () => setTimeout(openKeys, 0), { hint: ['?'], kw: 'help keys hotkeys' });
    act('Clear selection', 'i-x', () => select(null), { hint: ['Esc'], kw: 'deselect' });
    const ln = (label, icon, run, kw) => list.push({ g: 'Contact', label, match: label, icon, run, hint: 'Link', kw });
    ln('Email Bala', 'i-mail', () => { location.href = 'mailto:bala.diwa@gmail.com'; }, 'contact hire message');
    ln('Copy email address', 'i-copy', () => copyText('bala.diwa@gmail.com', 'Copied', 'bala.diwa@gmail.com'), 'contact clipboard');
    ln('Call +91 82486 14263', 'i-phone', () => { location.href = 'tel:+918248614263'; }, 'phone number contact');
    ln('Download résumé', 'i-page', link('resume.pdf'), 'cv resume pdf');
    ln('Open LinkedIn', 'i-info', link('https://www.linkedin.com/in/bala-subramani-9271ab220'), 'social');
    ln('Open Behance', 'i-frame', link('https://www.behance.net/balasubramani4'), 'social portfolio');
    ln('Open Instagram', 'i-insta', link('https://www.instagram.com/bala.diwa'), 'social');
    ln('Open GitHub', 'i-code', link('https://github.com/baladiwa-hub'), 'social code');
    return list;
  }

  const LAYER_ICON = TYPE_ICON;
  function layerCommands() {
    return $$('.page.is-active [data-layer]').filter(el => el.getClientRects().length).map(el => ({
      g: 'Layers', label: el.dataset.layer, match: el.dataset.layer, icon: LAYER_ICON[el.dataset.type] || 'i-rect', hint: el.dataset.type, kw: '',
      run: () => { if (caseOpen) location.hash = '#/work'; select(el, true); }
    }));
  }

  function score(q, it) {
    const text = it.match.toLowerCase();
    const i = text.indexOf(q);
    if (i === 0) return 1000 - text.length;
    if (i > 0) return (text[i - 1] === ' ' ? 800 : 600) - i;
    if (it.kw && it.kw.indexOf(q) >= 0) return 300;
    let p = 0, gaps = 0, last = -1;
    const lab = it.label.toLowerCase();
    for (const ch of q) { const j = lab.indexOf(ch, p); if (j < 0) return -1; if (last >= 0 && j !== last + 1) gaps++; last = j; p = j + 1; }
    return gaps <= 1 && q.length >= 2 ? 200 - gaps * 8 - lab.length * .1 : -1;
  }
  function highlight(label, q) {
    if (!q) return esc(label);
    const lo = label.toLowerCase(), i = lo.indexOf(q);
    if (i >= 0) return esc(label.slice(0, i)) + '<mark>' + esc(label.slice(i, i + q.length)) + '</mark>' + esc(label.slice(i + q.length));
    let p = 0, out = '';
    for (let k = 0; k < label.length; k++) {
      if (p < q.length && lo[k] === q[p]) { out += '<mark>' + esc(label[k]) + '</mark>'; p++; } else out += esc(label[k]);
    }
    return p === q.length ? out : esc(label);
  }

  const GROUP_ORDER = ['Pages', 'Case studies', 'Actions', 'Contact', 'Layers'];
  function renderPalette() {
    const q = palIn.value.trim().toLowerCase();
    let items = commands();
    if (q) {
      items = items.concat(layerCommands());
      items = items.map(it => ({ it, s: score(q, it) })).filter(x => x.s >= 0).sort((a, b) => b.s - a.s).map(x => x.it);
    }
    const groups = GROUP_ORDER.map(g => [g, items.filter(i => i.g === g)]).filter(([, a]) => a.length);
    if (q) groups.sort((a, b) => 0); // keep fixed group order, ranked inside
    palItems = []; let html = ''; let n = 0;
    groups.forEach(([g, arr]) => {
      html += `<div class="pal__grp" role="presentation">${g}</div>`;
      arr.slice(0, q ? 8 : 12).forEach(it => {
        palItems.push(it);
        const hint = Array.isArray(it.hint) ? it.hint.map(k => `<kbd>${k === 'Alt' && isMac ? '⌥' : k}</kbd>`).join('') : esc(it.hint || '');
        html += `<div class="pal__item" role="option" id="po${n}" data-i="${n}" aria-selected="false"><span class="pal__ic">${ic(it.icon)}</span><span class="pal__lab">${highlight(it.label, q)}</span>${it.cur ? '<span class="pal__hint">Current</span>' : `<span class="pal__hint">${hint}</span>`}</div>`;
        n++;
      });
    });
    if (!palItems.length) html = `<div class="pal__empty">${ic('i-search')}<b>No results for “${esc(palIn.value.trim())}”</b><span>Try a page, a case study, a layer name or an action like “dev mode”.</span></div>`;
    palList.innerHTML = html;
    $('#palCount').textContent = palItems.length ? `${palItems.length} result${palItems.length === 1 ? '' : 's'}` : '';
    setActive(0);
  }
  function setActive(i, scroll = true) {
    palActive = palItems.length ? (i + palItems.length) % palItems.length : 0;
    $$('.pal__item', palList).forEach(el => {
      const on = +el.dataset.i === palActive;
      el.classList.toggle('is-active', on); el.setAttribute('aria-selected', String(on));
      if (on) { palIn.setAttribute('aria-activedescendant', el.id); if (scroll) el.scrollIntoView({ block: 'nearest' }); }
    });
    if (!palItems.length) palIn.removeAttribute('aria-activedescendant');
  }
  function runActive() {
    const it = palItems[palActive]; if (!it) return;
    closeModal(false);
    setTimeout(() => it.run(), 0);
  }
  function openPalette(prefill = '') {
    if (modalOpen === pal) { closeModal(); return; }
    palIn.value = prefill;
    openModal(pal, palIn);
    renderPalette();
  }
  palIn.addEventListener('input', renderPalette);
  palIn.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(palActive + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(palActive - 1); }
    else if (e.key === 'Home' && !palIn.value) { e.preventDefault(); setActive(0); }
    else if (e.key === 'End' && !palIn.value) { e.preventDefault(); setActive(palItems.length - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); runActive(); }
    else if (e.key === 'Escape') { e.preventDefault(); if (palIn.value) { palIn.value = ''; renderPalette(); } else closeModal(); }
    else if (e.key === 'Tab') e.preventDefault();
  });
  palList.addEventListener('pointermove', e => { const el = e.target.closest('.pal__item'); if (el && +el.dataset.i !== palActive) setActive(+el.dataset.i, false); });
  palList.addEventListener('click', e => { const el = e.target.closest('.pal__item'); if (el) { setActive(+el.dataset.i, false); runActive(); } });
  $('#openPalette').addEventListener('click', () => openPalette());

  // global: ⌘K / Ctrl+K works everywhere, even inside inputs and case studies
  addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); openPalette(); }
    else if (uiLock && e.key === 'Escape' && modalOpen && e.target === document.body) closeModal();
  }, true);

  shortcuts = e => {
    const k = e.key;
    if (k === '?') { e.preventDefault(); openKeys(); return true; }
    if (k === '/' ) { e.preventDefault(); openPalette(); return true; }
    if (e.shiftKey) return false;
    if (k === 'd' || k === 'D') { setDev(!devOn); return true; }
    if (k === 'm' || k === 'M') { setMap(!mapOn); return true; }
    if (k === 't' || k === 'T') { setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'); return true; }
    if ((k === '[' || k === ']') && !caseOpen) {
      const ks = Object.keys(PAGES), i = ks.indexOf(currentPage());
      location.hash = `#/${ks[(i + (k === ']' ? 1 : -1) + ks.length) % ks.length]}`;
      return true;
    }
    return false;
  };

  try { setMap(localStorage.getItem('bala-map') !== '0' && !matchMedia('(max-width: 700px)').matches, false); } catch (e) { setMap(true, false); }
  setDev(false, false);

  /* ---------- init ---------- */
  try {
    const saved = JSON.parse(localStorage.getItem('bala-panels') || '{}');
    setPanel('left', !!saved.left, false);
    setPanel('right', !!saved.right, false);
  } catch (e) {
    setPanel('left', false, false);
    setPanel('right', false, false);
  }
  closeDrawers();
  setTheme(root.dataset.theme === 'dark' ? 'dark' : 'light', false);
  // more explorations: cards come from BALA_MORE so the copy lives in one place
  const moreGrid = $('#moreGrid');
  if (moreGrid && window.BALA_MORE) {
    moreGrid.innerHTML = window.BALA_MORE.map(m =>
      `<article class="more-card" data-layer="Card — ${esc(m.title.split(' — ')[0])}" data-type="Component">` +
      `<small class="more-card__kind">${esc(m.kind)}</small><h3>${esc(m.title)}</h3><p>${esc(m.body)}</p>` +
      `<div class="more-card__tags">${m.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>` +
      `<span class="more-card__status"><i></i>${esc(m.status)}</span></article>`).join('');
  }
  initDemos(document);
  route();
  boot();
})();