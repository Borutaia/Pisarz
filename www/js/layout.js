'use strict';
/* ============================================================
   layout.js: ustawienia strony, powiększenie, linijka,
   paginacja (podział na strony A4 z nagłówkami i stopkami)
   ============================================================ */

/* ---------- ustawienia strony ---------- */
function applySettings() {
  const s = W.set;
  let [pw, ph] = PAGE_SIZES[s.size] || PAGE_SIZES.A4;
  if (s.orient === 'landscape') [pw, ph] = [ph, pw];
  W.pw = pw; W.ph = ph;
  const st = document.documentElement.style;
  st.setProperty('--pw', pw + 'px'); st.setProperty('--ph', ph + 'px');
  st.setProperty('--mt', s.mt + 'px'); st.setProperty('--mb', s.mb + 'px');
  st.setProperty('--ml', s.ml + 'px'); st.setProperty('--mr', s.mr + 'px');
  st.setProperty('--gap', GAP + 'px');
  W.editor.lang = s.lang === 'en' ? 'en' : 'pl';
  renderRuler();
  applyZoom();
  schedulePaginate(true);
}

/* ---------- powiększenie ---------- */
function setZoom(z, keepCenter = true) {
  const sc = $('#scroller');
  const before = W.scale;
  W.scale = clamp(Math.round(z * 100) / 100, 0.25, 4);
  if (keepCenter && sc && before) {
    const cy = (sc.scrollTop + sc.clientHeight / 2) / before;
    applyZoom();
    sc.scrollTop = cy * W.scale - sc.clientHeight / 2;
  } else applyZoom();
}
function fitWidth() {
  const sc = $('#scroller');
  const avail = sc.clientWidth - 32;
  setZoom(clamp(avail / W.pw, 0.3, 2), false);
}
function fitPage() {
  const sc = $('#scroller');
  setZoom(clamp(Math.min((sc.clientWidth - 32) / W.pw, (sc.clientHeight - 32) / W.ph), 0.25, 2), false);
}
function applyZoom() {
  const p = W.paper, zw = $('#zoomwrap');
  if (!p || !zw) return;
  p.style.transform = `scale(${W.scale})`;
  zw.style.width = (W.pw * W.scale) + 'px';
  zw.style.height = (p.offsetHeight * W.scale) + 'px';
  const ru = $('#rulerInner');
  if (ru) {
    ru.style.width = (W.pw * W.scale) + 'px';
    const rt = $('.ruler-track', ru);
    if (rt) rt.style.transform = `scale(${W.scale})`;
  }
  const vru = $('#vrulerInner');
  if (vru) {
    vru.style.height = (W.ph * W.scale) + 'px';
    const vrt = $('.vruler-track', vru);
    if (vrt) vrt.style.transform = `scale(${W.scale})`;
  }
  const zl = $('#zoomLabel'); if (zl) zl.textContent = Math.round(W.scale * 100) + '%';
  const zs = $('#zoomSlider'); if (zs) zs.value = Math.round(W.scale * 100);
  positionImgBox && positionImgBox();
}

/* ---------- tabulatory per akapit ---------- */
const TAB_TYPES = ['l', 'c', 'r'];
const TAB_LABELS = { l: 'Lewy (L)', c: 'Środkowy (┻)', r: 'Prawy (⅃)' };
const TAB_GLYPHS = { l: 'L', c: '┻', r: '⅃' };

function parseTabs(str) {
  if (!str) return [];
  return str.split(',').map(p => {
    const [x, t] = p.split(':');
    const nx = parseInt(x, 10);
    return Number.isFinite(nx) && nx >= 0 ? { x: nx, t: TAB_TYPES.includes(t) ? t : 'l' } : null;
  }).filter(Boolean).sort((a, b) => a.x - b.x);
}
function formatTabs(arr) {
  return arr.slice().sort((a, b) => a.x - b.x).map(s => `${Math.round(s.x)}:${s.t}`).join(',');
}
function activeTabBlocks() {
  if (selInEditor()) {
    const bl = selectedBlocks().filter(b => b.matches && b.matches(BLOCK_TAGS));
    if (bl.length) return bl;
  }
  if (W.lastTabBlock && W.lastTabBlock.isConnected) return [W.lastTabBlock];
  const first = W.editor && W.editor.querySelector(BLOCK_TAGS);
  return first ? [first] : [];
}
function getActiveParagraphTabs() {
  const bl = activeTabBlocks();
  return bl.length ? parseTabs(bl[0].getAttribute('data-tabs')) : [];
}
function setActiveParagraphTabs(tabs, commit = true) {
  const bl = activeTabBlocks();
  if (!bl.length) return;
  const val = formatTabs(tabs);
  for (const b of bl) {
    if (val) b.setAttribute('data-tabs', val);
    else b.removeAttribute('data-tabs');
  }
  updateTabWidths();
  renderTabMarkers();
  if (commit) onDocChanged(true);
}

function updateTabWidths(root = W.editor) {
  if (!root || !W.editor) return;
  const spans = $$('span.tab', root);
  if (!spans.length) return;
  const edLeft = W.editor.getBoundingClientRect().left;
  const contentW = Math.max(80, W.pw - W.set.ml - W.set.mr);
  const byBlock = new Map();
  for (const sp of spans) {
    const blk = sp.closest(BLOCK_TAGS) || sp.parentElement;
    if (!blk) continue;
    if (!byBlock.has(blk)) byBlock.set(blk, []);
    byBlock.get(blk).push(sp);
  }
  for (const [blk, list] of byBlock.entries()) {
    const stops = parseTabs(blk.getAttribute('data-tabs'));
    for (const sp of list) sp.style.width = '0px';
    for (const sp of list) {
      const curX = Math.max(0, (sp.getBoundingClientRect().left - edLeft) / (W.scale || 1));
      let stop = stops.find(s => s.x > curX + 2);
      if (!stop) {
        const defX = Math.floor(curX / 48 + 1) * 48;
        stop = { x: Math.min(contentW, defX), t: 'l' };
      }
      let w = stop.x - curX;
      if (stop.t === 'c' || stop.t === 'r') {
        const segRange = document.createRange();
        segRange.setStartAfter(sp);
        let endNode = sp.nextSibling;
        while (endNode) {
          if (endNode.nodeType === 1 && (endNode.classList.contains('tab') || endNode.tagName === 'BR')) break;
          if (endNode.nodeType === 1 && endNode.querySelector && endNode.querySelector('.tab,br')) break;
          endNode = endNode.nextSibling;
        }
        if (endNode) segRange.setEndBefore(endNode);
        else segRange.setEnd(blk, blk.childNodes.length);
        const segW = segRange.getBoundingClientRect().width / (W.scale || 1);
        w = stop.t === 'c' ? (stop.x - curX - segW / 2) : (stop.x - curX - segW);
      }
      sp.style.width = Math.max(4, Math.round(w * 10) / 10) + 'px';
    }
  }
}

function renderTabMarkers() {
  const track = $('#ruler .ruler-track');
  if (!track) return;
  $$('.tab-mark', track).forEach(m => m.remove());
  const tabs = getActiveParagraphTabs();
  const contentW = W.pw - W.set.ml - W.set.mr;
  tabs.forEach((st, idx) => {
    const mk = h('div', {
      class: 'tab-mark tab-' + st.t,
      title: `Tabulator ${TAB_LABELS[st.t] || st.t} (${(st.x / CM).toFixed(2)} cm) – przeciągnij w dół lub kliknij prawym, aby usunąć`,
      style: { left: (W.set.ml + clamp(st.x, 0, contentW)) + 'px' }
    }, TAB_GLYPHS[st.t] || 'L');
    mk.addEventListener('contextmenu', e => {
      e.preventDefault();
      const next = getActiveParagraphTabs();
      next.splice(idx, 1);
      setActiveParagraphTabs(next, true);
    });
    mk.addEventListener('dblclick', e => {
      e.stopPropagation();
      const next = getActiveParagraphTabs();
      next.splice(idx, 1);
      setActiveParagraphTabs(next, true);
    });
    mk.addEventListener('pointerdown', e => {
      if (e.button === 2) return;
      e.preventDefault(); e.stopPropagation();
      mk.setPointerCapture(e.pointerId);
      const sx = e.clientX, sy = e.clientY, startX = st.x;
      let removed = false;
      const mv = ev => {
        const dy = Math.abs(ev.clientY - sy);
        if (dy > 26) {
          removed = true;
          mk.style.opacity = '0.25';
        } else {
          removed = false;
          mk.style.opacity = '';
          const nx = clamp(Math.round((startX + (ev.clientX - sx) / W.scale) / 4) * 4, 4, contentW);
          mk.style.left = (W.set.ml + nx) + 'px';
          const list = getActiveParagraphTabs();
          if (list[idx]) { list[idx].x = nx; }
          const bl = activeTabBlocks();
          const val = formatTabs(list);
          for (const b of bl) { if (val) b.setAttribute('data-tabs', val); else b.removeAttribute('data-tabs'); }
          updateTabWidths();
        }
      };
      const up = () => {
        mk.removeEventListener('pointermove', mv);
        mk.removeEventListener('pointerup', up);
        mk.removeEventListener('pointercancel', up);
        const list = getActiveParagraphTabs();
        if (removed) list.splice(idx, 1);
        setActiveParagraphTabs(list, true);
      };
      mk.addEventListener('pointermove', mv);
      mk.addEventListener('pointerup', up);
      mk.addEventListener('pointercancel', up);
    });
    track.append(mk);
  });
}

/* ---------- linijki (pozioma + boczna) ---------- */
function renderRuler() {
  if (!W.tabType) W.tabType = 'l';
  const host = $('#ruler');
  if (host) {
    host.innerHTML = '';
    const corner = h('button', {
      id: 'rulerCorner',
      type: 'button',
      title: `Typ tabulatora: ${TAB_LABELS[W.tabType]} (kliknij, aby zmienić)`,
      onclick: () => {
        W.tabType = TAB_TYPES[(TAB_TYPES.indexOf(W.tabType) + 1) % TAB_TYPES.length];
        corner.textContent = TAB_GLYPHS[W.tabType];
        corner.title = `Typ tabulatora: ${TAB_LABELS[W.tabType]} (kliknij, aby zmienić)`;
      }
    }, TAB_GLYPHS[W.tabType]);
    corner.addEventListener('pointerdown', e => e.preventDefault());

    const inner = h('div', { id: 'rulerInner' });
    inner.style.width = (W.pw * W.scale) + 'px';
    const track = h('div', { class: 'ruler-track' });
    track.style.width = W.pw + 'px';
    track.style.transform = `scale(${W.scale})`;
    const cm = Math.floor(W.pw / CM);
    for (let i = 0; i <= cm; i++) {
      const x = i * CM;
      track.append(h('i', { class: 'tick big', style: { left: x + 'px' } }));
      if (i > 0 && i < cm) track.append(h('b', { class: 'num', style: { left: (x - 6) + 'px' } }, Math.abs(Math.round((x - W.set.ml) / CM)) || 0));
      track.append(h('i', { class: 'tick', style: { left: (x + CM / 2) + 'px' } }));
    }
    const lz = h('div', { class: 'rz rz-l', style: { width: W.set.ml + 'px' } });
    const rz = h('div', { class: 'rz rz-r', style: { width: W.set.mr + 'px' } });
    const lh = h('div', { class: 'rh rh-l', title: 'Lewy margines', style: { left: W.set.ml + 'px' } });
    const rh = h('div', { class: 'rh rh-r', title: 'Prawy margines', style: { left: (W.pw - W.set.mr) + 'px' } });
    track.append(lz, rz, lh, rh);
    inner.append(track);
    host.append(corner, inner);

    // kliknięcie na białą część linijki dodaje tabulator dla bieżącego akapitu
    track.addEventListener('pointerdown', e => {
      if (e.target.closest('.rh,.tab-mark')) return;
      e.preventDefault();
      const rect = track.getBoundingClientRect();
      const clickX = (e.clientX - rect.left) / W.scale;
      const contentW = W.pw - W.set.ml - W.set.mr;
      const relX = Math.round((clickX - W.set.ml) / 4) * 4;
      if (relX < 4 || relX > contentW) return;
      const tabs = getActiveParagraphTabs();
      if (tabs.some(t => Math.abs(t.x - relX) < 6)) return;
      tabs.push({ x: relX, t: W.tabType });
      setActiveParagraphTabs(tabs, true);
    });

    const dragH = (handle, side) => {
      handle.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation(); handle.setPointerCapture(e.pointerId);
        const sx = e.clientX, start = side === 'l' ? W.set.ml : W.set.mr;
        const mv = ev => {
          const d = (ev.clientX - sx) / W.scale * (side === 'l' ? 1 : -1);
          const v = clamp(Math.round(start + d), 20, W.pw - 20 - (side === 'l' ? W.set.mr : W.set.ml) - 100);
          W.set[side === 'l' ? 'ml' : 'mr'] = v;
          document.documentElement.style.setProperty(side === 'l' ? '--ml' : '--mr', v + 'px');
          lz.style.width = W.set.ml + 'px'; rz.style.width = W.set.mr + 'px';
          lh.style.left = W.set.ml + 'px'; rh.style.left = (W.pw - W.set.mr) + 'px';
          schedulePaginate();
        };
        const up = () => { handle.removeEventListener('pointermove', mv); handle.removeEventListener('pointerup', up); handle.removeEventListener('pointercancel', up); onDocChanged(true); renderRuler(); };
        handle.addEventListener('pointermove', mv); handle.addEventListener('pointerup', up); handle.addEventListener('pointercancel', up);
      });
    };
    dragH(lh, 'l'); dragH(rh, 'r');
    renderTabMarkers();
  }

  // boczna linijka (pionowa)
  const vhost = $('#vruler');
  if (vhost) {
    vhost.innerHTML = '';
    const vinner = h('div', { id: 'vrulerInner' });
    vinner.style.height = (W.ph * W.scale) + 'px';
    const vtrack = h('div', { class: 'vruler-track' });
    vtrack.style.height = W.ph + 'px';
    vtrack.style.transform = `scale(${W.scale})`;
    const vcm = Math.floor(W.ph / CM);
    for (let i = 0; i <= vcm; i++) {
      const y = i * CM;
      vtrack.append(h('i', { class: 'vtick big', style: { top: y + 'px' } }));
      if (i > 0 && i < vcm) vtrack.append(h('b', { class: 'vnum', style: { top: (y - 6) + 'px' } }, Math.abs(Math.round((y - W.set.mt) / CM)) || 0));
      vtrack.append(h('i', { class: 'vtick', style: { top: (y + CM / 2) + 'px' } }));
    }
    const tz = h('div', { class: 'vrz vrz-t', style: { height: W.set.mt + 'px' } });
    const bz = h('div', { class: 'vrz vrz-b', style: { height: W.set.mb + 'px' } });
    const th = h('div', { class: 'vrh vrh-t', title: 'Górny margines', style: { top: W.set.mt + 'px' } });
    const bh = h('div', { class: 'vrh vrh-b', title: 'Dolny margines', style: { top: (W.ph - W.set.mb) + 'px' } });
    vtrack.append(tz, bz, th, bh);
    vinner.append(vtrack);
    vhost.append(vinner);

    const dragV = (handle, side) => {
      handle.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation(); handle.setPointerCapture(e.pointerId);
        const sy = e.clientY, start = side === 't' ? W.set.mt : W.set.mb;
        const mv = ev => {
          const d = (ev.clientY - sy) / W.scale * (side === 't' ? 1 : -1);
          const v = clamp(Math.round(start + d), 20, W.ph - 20 - (side === 't' ? W.set.mb : W.set.mt) - 100);
          W.set[side === 't' ? 'mt' : 'mb'] = v;
          document.documentElement.style.setProperty(side === 't' ? '--mt' : '--mb', v + 'px');
          tz.style.height = W.set.mt + 'px'; bz.style.height = W.set.mb + 'px';
          th.style.top = W.set.mt + 'px'; bh.style.top = (W.ph - W.set.mb) + 'px';
          schedulePaginate();
        };
        const up = () => { handle.removeEventListener('pointermove', mv); handle.removeEventListener('pointerup', up); handle.removeEventListener('pointercancel', up); onDocChanged(true); renderRuler(); };
        handle.addEventListener('pointermove', mv); handle.addEventListener('pointerup', up); handle.addEventListener('pointercancel', up);
      });
    };
    dragV(th, 't'); dragV(bh, 'b');
  }
}

/* ============================================================
   PAGINACJA
   Treść jest jednym ciągłym polem edycji. Co stronę wstawiamy
   niewidoczne dla użytkownika "przekładki" (.pg-spacer), które
   przesuwają kolejny wiersz tekstu/wiersz tabeli na nową stronę
   i rysują stopkę oraz nagłówek między stronami.
   Przekładki NIE trafiają do zapisu, historii ani eksportu.
   ============================================================ */
function schedulePaginate(immediate) {
  clearTimeout(W.pgTimer);
  W.pgTimer = setTimeout(paginate, immediate ? 0 : 200);
}

function hasBlockChild(c) {
  for (const k of c.children) if (/^(P|DIV|UL|OL|TABLE|H[1-6]|BLOCKQUOTE|PRE|HR)$/.test(k.tagName)) return true;
  return false;
}
function collectUnits(root, out) {
  for (const c of root.children) {
    if (c.classList.contains('pg-spacer')) continue;
    const t = c.tagName;
    if (t === 'TABLE') { for (const tr of c.rows) out.push(tr); }
    else if (t === 'UL' || t === 'OL') listUnits(c, out);
    else if ((t === 'DIV' || t === 'BLOCKQUOTE') && !c.classList.contains('page-break') && hasBlockChild(c)) collectUnits(c, out);
    else out.push(c);
  }
}
function listUnits(l, out) {
  for (const li of l.children) {
    if (li.tagName !== 'LI' || li.classList.contains('pg-spacer')) continue;
    out.push(li);
    for (const sub of li.children) if (sub.tagName === 'UL' || sub.tagName === 'OL') listUnits(sub, out);
  }
}

function paginate() {
  W.pgTimer = null;
  const E = W.editor;
  if (!E || W.composing || !W.paper) return;
  const sel = getSelection();
  let live = null;
  if (sel.rangeCount && document.activeElement === E && inEditor(sel.anchorNode)) live = sel.getRangeAt(0).cloneRange();

  removeSpacers(E);
  updateTabWidths(E);
  const mt = W.set.mt, mb = W.set.mb;
  const H = W.ph - mt - mb, P = W.ph + GAP;
  E.style.minHeight = H + 'px';
  const pr = W.paper.getBoundingClientRect();
  const scale = (pr.width / W.paper.offsetWidth) || 1;
  const top0 = E.getBoundingClientRect().top;
  const Y = v => (v - top0) / scale;

  const rg = document.createRange();
  const ownText = (u, n) => {
    if (u.tagName === 'LI') { const li = n.parentElement && n.parentElement.closest('li'); return li === u; }
    return true;
  };
  function getLines(u) {
    if (u.tagName === 'TR' || u.classList.contains('page-break')) {
      const r = u.getBoundingClientRect();
      return [{ top: Y(r.top), bottom: Y(r.bottom) }];
    }
    const rects = [];
    const w = document.createTreeWalker(u, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode(n) {
        if (n.nodeType === 1) {
          if (n.classList.contains('pg-spacer')) return NodeFilter.FILTER_REJECT;
          if (u.tagName === 'LI' && (n.tagName === 'UL' || n.tagName === 'OL' || n.tagName === 'TABLE')) return NodeFilter.FILTER_REJECT;
          return n.tagName === 'IMG' ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
        }
        return n.length ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      }
    });
    let n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 1) { const r = n.getBoundingClientRect(); if (r.height) rects.push(r); }
      else {
        if (!ownText(u, n)) continue;
        rg.selectNodeContents(n);
        for (const r of rg.getClientRects()) if (r.height > 0) rects.push(r);
      }
    }
    if (!rects.length) { const r = u.getBoundingClientRect(); return [{ top: Y(r.top), bottom: Y(r.bottom) }]; }
    rects.sort((a, b) => a.top - b.top || a.left - b.left);
    const lines = [];
    let cur = null;
    for (const r of rects) {
      const t = Y(r.top), b = Y(r.bottom), c = (t + b) / 2;
      if (cur && c <= cur.bottom + 0.5 && c >= cur.top - 0.5) { cur.top = Math.min(cur.top, t); cur.bottom = Math.max(cur.bottom, b); }
      else { cur = { top: t, bottom: b }; lines.push(cur); }
    }
    return lines;
  }

  function posAtLine(u, thr) {
    const w = document.createTreeWalker(u, NodeFilter.SHOW_TEXT, {
      acceptNode: n => (n.length && ownText(u, n) && !n.parentElement.closest('.pg-spacer')) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
    });
    const centerOf = (n, o) => {
      rg.setStart(n, o); rg.setEnd(n, Math.min(o + 1, n.length));
      const rs = rg.getClientRects();
      if (!rs.length || !rs[0].height) return null;
      return Y(rs[0].top + rs[0].height / 2);
    };
    let n;
    while ((n = w.nextNode())) {
      const cl = centerOf(n, n.length - 1);
      if (cl !== null && cl < thr) continue;            // cały węzeł przed linią
      const cf = centerOf(n, 0);
      if (cf !== null && cf >= thr) return { node: n, offset: 0 };
      let lo = 0, hi = n.length - 1;                    // lo: przed, hi: na/po linii
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        const c = centerOf(n, mid);
        if (c !== null && c >= thr) hi = mid; else lo = mid;
      }
      return { node: n, offset: hi };
    }
    return null;
  }

  function tableCols(tr) {
    const table = tr.closest('table');
    let m = 1;
    for (const r of table.rows) { let s = 0; for (const c of r.cells) s += c.colSpan; m = Math.max(m, s); }
    return m;
  }
  function makeSpacer(parent, inline, tr) {
    let sp;
    const t = parent.tagName;
    if (inline) sp = document.createElement('span');
    else if (tr) { sp = document.createElement('tr'); const td = document.createElement('td'); td.colSpan = tableCols(tr); sp.append(td); }
    else if (t === 'UL' || t === 'OL') sp = document.createElement('li');
    else sp = document.createElement('div');
    sp.className = 'pg-spacer' + (inline ? ' inline' : '');
    sp.setAttribute('contenteditable', 'false');
    return sp;
  }
  const setH = (sp, hpx) => { if (sp.tagName === 'TR') sp.firstChild.style.height = hpx + 'px'; else sp.style.height = hpx + 'px'; };

  const decors = [];
  function decorate(sp, k, topY) {
    const host = sp.tagName === 'TR' ? sp.firstChild : sp;
    const r = host.getBoundingClientRect();
    const left = -(r.left - pr.left) / scale;
    const ft = makeDecor('ft'), hd = makeDecor('hd');
    ft.style.left = hd.style.left = left + 'px';
    ft.style.top = (k * P + H - topY) + 'px';
    hd.style.top = ((k + 1) * P - mt - topY) + 'px';
    ft.dataset.p = k + 1; hd.dataset.p = k + 2;
    host.append(ft, hd);
    decors.push(ft, hd);
  }
  function fitSpacer(sp, k) {
    setH(sp, 1);
    const r = (sp.tagName === 'TR' ? sp.firstChild : sp).getBoundingClientRect();
    const top = Y(r.top);
    const hh = (k + 1) * P - top;
    if (hh < 2) { const par = sp.parentNode; sp.remove(); if (par) par.normalize(); return false; }
    setH(sp, hh);
    decorate(sp, k, top);
    return true;
  }
  function pushBefore(u, k) {
    const tr = u.tagName === 'TR' ? u : null;
    const sp = makeSpacer(u.parentNode, false, tr);
    u.parentNode.insertBefore(sp, u);
    return fitSpacer(sp, k);
  }
  function splitAt(u, lines, L, k) {
    const thr = (lines[L - 1].bottom + lines[L].top) / 2;
    const pos = posAtLine(u, thr);
    if (!pos) return false;
    const sp = makeSpacer(u, true);
    const r = document.createRange();
    r.setStart(pos.node, pos.offset); r.collapse(true);
    r.insertNode(sp);
    return fitSpacer(sp, k);
  }
  const pageOf = l => Math.max(0, Math.floor((l.top + 0.5) / P));

  const units = [];
  collectUnits(E, units);
  let forceNext = false, lastLines = null;
  for (const u of units) {
    if (!u.isConnected) continue;
    if (u.classList.contains('page-break')) { forceNext = true; lastLines = getLines(u); continue; }
    const forced = forceNext; forceNext = false;
    let pushed = false;
    for (let guard = 0; guard < 300; guard++) {
      const lines = getLines(u);
      lastLines = lines;
      const n = lines.length;
      if (forced && !pushed) { pushed = true; if (!pushBefore(u, pageOf(lines[0]))) break; continue; }
      // pierwszy wiersz wystający poza obszar swojej strony
      let L = -1;
      for (let i = 0; i < n; i++) { const k = pageOf(lines[i]); if (lines[i].bottom > k * P + H + 0.5) { L = i; break; } }
      if (L === -1) break;
      const kL = pageOf(lines[L]);
      const splittable = n >= 2 && u.tagName !== 'TR';
      if (splittable && L > 0 && pageOf(lines[L - 1]) === kL) {      // sieroty i wdowy
        if (L === 1) L = 0; else if (L === n - 1 && n >= 3) L = n - 2;
      }
      if (L === 0) {
        if (!pushed && lines[0].top - kL * P >= 30) { pushed = true; if (!pushBefore(u, kL)) break; continue; }
        if (splittable) L = 1; else break;
      }
      if (!splitAt(u, lines, L, pageOf(lines[L - 1]))) break;
    }
  }

  // liczba stron
  let bottom = 0;
  if (lastLines && lastLines.length) bottom = lastLines[lastLines.length - 1].bottom;
  const lastUnit = units[units.length - 1];
  if (lastUnit && lastUnit.isConnected) { const l = getLines(lastUnit); bottom = Math.max(bottom, l[l.length - 1].bottom); }
  W.pages = Math.max(1, Math.floor((bottom - 0.5) / P) + 1);
  E.style.minHeight = (W.pages * P - GAP - mt - mb) + 'px';

  // nagłówki i stopki
  const N = W.pages;
  for (const d of decors) { const n = +d.dataset.p; fillDecor(d, hfSlots(d.classList.contains('pg-ft') ? 'f' : 'h', n, N), n, N); }
  fillDecor($('#hdrFirst'), hfSlots('h', 1, N), 1, N);
  fillDecor($('#ftrLast'), hfSlots('f', N, N), N, N);

  if (live && live.startContainer.isConnected && live.endContainer.isConnected) {
    try { sel.removeAllRanges(); sel.addRange(live); } catch (e) { /* ignore */ }
  }
  applyZoom();
  updateStatus && updateStatus();
}

function makeDecor(kind) {
  return h('div', { class: 'pg-dc pg-' + kind, 'contenteditable': 'false' }, h('span'), h('span'), h('span'));
}
function fillDecor(node, slots, n, N) {
  if (!node) return;
  const d = dateText('short');
  const kids = node.children;
  for (let i = 0; i < 3; i++) {
    kids[i].dataset.t = (slots[i] || '').replace(/\{n\}/g, n).replace(/\{N\}/g, N).replace(/\{data\}/g, d);
  }
  node.style.display = slots.some(Boolean) ? '' : 'none';
}

