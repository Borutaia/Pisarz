'use strict';
/* ============================================================
   commands.js: formatowanie, akapity, style, listy, wstawianie,
   tabele, obrazy, szukanie/zamiana, spis treści, schowek
   ============================================================ */

/* ---------- podstawy ---------- */
function exec(cmd, val = null, css = null) {
  focusEditor();
  Hist.commit();
  if (css !== null) document.execCommand('styleWithCSS', false, css);
  const ok = document.execCommand(cmd, false, val);
  Hist.commit();
  refreshState();
  return ok;
}
/** zmiana DOM bez execCommand – z poprawną historią */
function mutate(fn) {
  focusEditor();
  Hist.commit();
  fn();
  onDocChanged(true);
  Hist.commit();
  refreshState();
}
const fmt = cmd => exec(cmd, null, false);

/* ---------- czcionka ---------- */
function setFontName(name) { exec('fontName', name, true); }
function setFontSize(pt) {
  pt = clamp(parseFloat(pt) || 11, 1, 400);
  focusEditor(); Hist.commit();
  const s = getSelection(), r = selRange();
  if (!r) return;
  if (r.collapsed) {
    const sp = document.createElement('span');
    sp.style.fontSize = pt + 'pt'; sp.textContent = '​';
    r.insertNode(sp);
    const nr = document.createRange(); nr.setStart(sp.firstChild, 1); nr.collapse(true);
    s.removeAllRanges(); s.addRange(nr);
  } else {
    const off = getSelOffsets();
    document.execCommand('styleWithCSS', false, true);
    document.execCommand('fontSize', false, '7');
    $$('font[size="7"], [style*="xxx-large"]', W.editor).forEach(n => {
      if (n.tagName === 'FONT') {
        const sp = document.createElement('span');
        sp.style.fontSize = pt + 'pt';
        while (n.firstChild) sp.append(n.firstChild);
        n.replaceWith(sp);
      } else n.style.fontSize = pt + 'pt';
    });
    if (off) setSelOffsets(off[0], off[1]);
  }
  onDocChanged(true); Hist.commit(); refreshState();
}
function currentFontSize() {
  const s = getSelection();
  if (!s.focusNode) return DEFAULT_SIZE;
  const e = s.focusNode.nodeType === 1 ? s.focusNode : s.focusNode.parentElement;
  return Math.round(parseFloat(getComputedStyle(e).fontSize) * 0.75 * 2) / 2;
}
function stepFontSize(dir) {
  const cur = currentFontSize();
  let next;
  if (dir > 0) next = SIZES.find(x => x > cur + 0.01) || cur + 10;
  else next = [...SIZES].reverse().find(x => x < cur - 0.01) || Math.max(1, cur - 1);
  setFontSize(next);
}
function setTextColor(c) {
  if (c === null) exec('foreColor', '#000000', true); else exec('foreColor', c, true);
}
function setHighlight(c) {
  if (c === null) exec('hiliteColor', 'transparent', true); else exec('hiliteColor', c, true);
}
function changeCase(mode) {
  const r = selRange();
  if (!r || r.collapsed) { toast('Zaznacz tekst, aby zmienić wielkość liter'); return; }
  mutate(() => {
    const w = document.createTreeWalker(W.editor, NodeFilter.SHOW_TEXT);
    let n;
    const tf = {
      upper: s => s.toUpperCase(), lower: s => s.toLowerCase(),
      title: s => s.toLowerCase().replace(/(^|[^\p{L}\p{N}'])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()),
      sentence: s => s.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()),
    }[mode];
    const off = getSelOffsets();
    while ((n = w.nextNode())) {
      if (!r.intersectsNode(n)) continue;
      let a = n === r.startContainer ? r.startOffset : 0;
      let b = n === r.endContainer ? r.endOffset : n.length;
      if (b <= a) continue;
      n.data = n.data.slice(0, a) + tf(n.data.slice(a, b)) + n.data.slice(b);
    }
    if (off) setSelOffsets(off[0], off[1]);
  });
}
function clearFormatting() {
  focusEditor(); Hist.commit();
  document.execCommand('removeFormat');
  selectedBlocks().forEach(b => {
    b.removeAttribute('style'); b.removeAttribute('class');
    $$('span[style],font', b).forEach(x => { x.replaceWith(...x.childNodes); });
    if (/^H[1-6]$/.test(b.tagName)) document.execCommand('formatBlock', false, 'p');
  });
  onDocChanged(true); Hist.commit(); refreshState();
}
/* malarz formatów */
function startPainter() {
  if (W.painter) { W.painter = null; document.body.classList.remove('painting'); return; }
  focusEditor();
  const s = getSelection(); if (!s.focusNode) return;
  const e = s.focusNode.nodeType === 1 ? s.focusNode : s.focusNode.parentElement;
  const cs = getComputedStyle(e);
  const q = c => { try { return document.queryCommandState(c); } catch (x) { return false; } };
  W.painter = {
    b: q('bold'), i: q('italic'), u: q('underline'), s: q('strikeThrough'),
    color: cs.color, bg: cs.backgroundColor, font: cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(),
    size: Math.round(parseFloat(cs.fontSize) * 0.75 * 2) / 2,
  };
  document.body.classList.add('painting');
  toast('Zaznacz tekst, do którego chcesz skopiować formatowanie');
}
function applyPainter() {
  const p = W.painter; if (!p) return;
  const r = selRange(); if (!r || r.collapsed) return;
  W.painter = null; document.body.classList.remove('painting');
  const q = c => { try { return document.queryCommandState(c); } catch (x) { return false; } };
  Hist.commit();
  document.execCommand('styleWithCSS', false, false);
  if (q('bold') !== p.b) document.execCommand('bold');
  if (q('italic') !== p.i) document.execCommand('italic');
  if (q('underline') !== p.u) document.execCommand('underline');
  if (q('strikeThrough') !== p.s) document.execCommand('strikeThrough');
  document.execCommand('styleWithCSS', false, true);
  document.execCommand('foreColor', false, p.color);
  document.execCommand('hiliteColor', false, p.bg === 'rgba(0, 0, 0, 0)' ? 'transparent' : p.bg);
  document.execCommand('fontName', false, p.font);
  setFontSize(p.size);
}

/* ---------- akapit ---------- */
const STYLES = [
  { id: 'p', name: 'Normalny', tag: 'p', cls: '' },
  { id: 'nospace', name: 'Bez odstępów', tag: 'p', cls: 'st-nospace' },
  { id: 'h1', name: 'Nagłówek 1', tag: 'h1', cls: '' },
  { id: 'h2', name: 'Nagłówek 2', tag: 'h2', cls: '' },
  { id: 'h3', name: 'Nagłówek 3', tag: 'h3', cls: '' },
  { id: 'title', name: 'Tytuł', tag: 'p', cls: 'st-title' },
  { id: 'sub', name: 'Podtytuł', tag: 'p', cls: 'st-sub' },
  { id: 'quote', name: 'Cytat', tag: 'p', cls: 'st-quote' },
  { id: 'code', name: 'Kod', tag: 'p', cls: 'st-code' },
];
function blockStyleId(b) {
  if (!b) return 'p';
  const t = b.tagName.toLowerCase();
  if (/^h[1-3]$/.test(t)) return t;
  for (const s of STYLES) if (s.cls && b.classList.contains(s.cls)) return s.id;
  return 'p';
}
function applyStyle(id) {
  const st = STYLES.find(s => s.id === id); if (!st) return;
  focusEditor(); Hist.commit();
  const inLi = selectedBlocks().some(b => b.tagName === 'LI');
  if (!inLi) document.execCommand('formatBlock', false, st.tag);
  selectedBlocks().forEach(b => {
    b.className = st.cls || '';
    if (!st.cls) b.removeAttribute('class');
    if (/^H[1-6]$/.test(b.tagName) || st.cls) { b.style.lineHeight = ''; b.style.marginTop = ''; b.style.marginBottom = ''; }
    if (!b.getAttribute('style')) b.removeAttribute('style');
  });
  onDocChanged(true); Hist.commit(); refreshState();
}
const align = a => exec({ left: 'justifyLeft', center: 'justifyCenter', right: 'justifyRight', justify: 'justifyFull' }[a], null, true);

function setLineHeight(v) { mutate(() => selectedBlocks().forEach(b => { b.style.lineHeight = v; })); }
function setSpacing(which, pt) {
  mutate(() => selectedBlocks().forEach(b => { b.style[which === 'before' ? 'marginTop' : 'marginBottom'] = pt + 'pt'; }));
}
function setIndent(kind, cm) {
  mutate(() => selectedBlocks().forEach(b => {
    if (kind === 'left') b.style.marginLeft = cm + 'cm';
    else b.style.textIndent = cm + 'cm';
  }));
}
function changeIndent(dir) {
  const bl = selectedBlocks();
  if (bl.some(b => b.tagName === 'LI')) { exec(dir > 0 ? 'indent' : 'outdent', null, false); return; }
  mutate(() => bl.forEach(b => {
    const cur = parseFloat(getComputedStyle(b).marginLeft) || 0;
    const next = Math.max(0, cur + dir * 0.5 * CM * 1);
    b.style.marginLeft = next ? Math.round(next / CM * 100) / 100 + 'cm' : '';
    if (!b.getAttribute('style')) b.removeAttribute('style');
  }));
}
function toggleList(ordered) { exec(ordered ? 'insertOrderedList' : 'insertUnorderedList', null, false); }
function setListType(type) {
  const ordered = ['decimal', 'lower-alpha', 'upper-alpha', 'lower-roman', 'upper-roman'].includes(type);
  const inList = () => { const r = selRange(); const e = r && (r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement); return e && e.closest('li') && e.closest('ul,ol'); };
  focusEditor();
  let l = inList();
  if (!l) { toggleList(ordered); l = inList(); }
  if (!l) return;
  mutate(() => {
    if (ordered && l.tagName === 'UL') { document.execCommand('insertOrderedList'); l = inList(); }
    else if (!ordered && l.tagName === 'OL') { document.execCommand('insertUnorderedList'); l = inList(); }
    if (l) l.style.listStyleType = type;
  });
}

/* ---------- wstawianie ---------- */
function insertHTML(html) { return exec('insertHTML', html, false); }
function insertPageBreak() { insertHTML('<div class="page-break" contenteditable="false"></div><p><br></p>'); }
function insertHR() { insertHTML('<hr><p><br></p>'); }
function insertText(t) { exec('insertText', t); }
/* pole daty – aktualizuje się samo każdego dnia (Alt+Shift+D) */
function insertDateField(fmt = 'long') {
  focusEditor();
  const r = selRange();
  if (!r) return;
  mutate(() => {
    r.deleteContents();
    const sp = h('span', { class: 'datefld', 'data-fmt': fmt, contenteditable: 'false' }, dateText(fmt));
    const zw = document.createTextNode('​');
    r.insertNode(zw); r.insertNode(sp);
    const nr = document.createRange(); nr.setStart(zw, 1); nr.collapse(true);
    const s = getSelection(); s.removeAllRanges(); s.addRange(nr);
  });
}
function insertDate() {
  const d = new Date();
  insertText(d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }) + ' ' + d.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }));
}
function insertLink(url, text) {
  if (!url) return;
  if (!/^[a-z]+:/i.test(url)) url = (url.includes('@') ? 'mailto:' : 'https://') + url;
  focusEditor();
  const r = selRange();
  if (r && !r.collapsed) exec('createLink', url, false);
  else insertHTML('<a href="' + escHtml(url) + '">' + escHtml(text || url) + '</a>&#8203;');
}
function insertTable(rows, cols) {
  rows = clamp(rows | 0, 1, 100); cols = clamp(cols | 0, 1, 20);
  const w = (100 / cols).toFixed(2) + '%';
  let t = '<table class="tbl"><colgroup>' + `<col style="width:${w}">`.repeat(cols) + '</colgroup><tbody>';
  for (let r = 0; r < rows; r++) t += '<tr>' + '<td><br></td>'.repeat(cols) + '</tr>';
  t += '</tbody></table><p><br></p>';
  insertHTML(t);
}

/* ---------- tabele ---------- */
function curCell() {
  const s = getSelection();
  if (!s.rangeCount || !inEditor(s.anchorNode)) return null;
  const e = s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement;
  return e && e.closest('td,th');
}
function focusCell(td) {
  if (!td) return;
  const r = document.createRange(); r.selectNodeContents(td); r.collapse(true);
  const s = getSelection(); s.removeAllRanges(); s.addRange(r);
}
function tblGrid(table) {
  const g = [];
  Array.from(table.rows).forEach((tr, r) => {
    g[r] = g[r] || [];
    let c = 0;
    for (const td of tr.cells) {
      while (g[r][c]) c++;
      for (let i = 0; i < td.rowSpan; i++) { g[r + i] = g[r + i] || []; for (let j = 0; j < td.colSpan; j++) g[r + i][c + j] = td; }
      c += td.colSpan;
    }
  });
  return g;
}
function cellPos(g, td) {
  for (let r = 0; r < g.length; r++) for (let c = 0; c < (g[r] || []).length; c++) if (g[r][c] === td) return { r, c };
  return null;
}
function newCell(like) {
  const td = document.createElement(like && like.tagName === 'TH' ? 'th' : 'td');
  td.innerHTML = '<br>';
  return td;
}
function tableAddRow(after) {
  const td = curCell(); if (!td) return;
  mutate(() => {
    const tr = td.parentNode, table = td.closest('table');
    const g = tblGrid(table), pos = cellPos(g, td);
    const ref = after ? table.rows[pos.r + td.rowSpan - 1] || tr : tr;
    const nr = document.createElement('tr');
    const seen = new Set();
    for (const c of g[pos.r]) { if (seen.has(c)) continue; seen.add(c); const n = newCell(c); if (c.colSpan > 1) n.colSpan = c.colSpan; nr.append(n); }
    ref.parentNode.insertBefore(nr, after ? ref.nextSibling : ref);
    focusCell(nr.cells[0]);
  });
}
function tableAddCol(after) {
  const td = curCell(); if (!td) return;
  mutate(() => {
    const table = td.closest('table');
    const g = tblGrid(table), pos = cellPos(g, td);
    const c = after ? pos.c + td.colSpan - 1 : pos.c;
    const done = new Set();
    g.forEach((row, r) => {
      const cell = row[c]; if (!cell || done.has(cell)) return; done.add(cell);
      const p = cellPos(g, cell);
      if (cell.rowSpan > 1 && p.r !== r) return;
      const spansInto = after ? (p.c + cell.colSpan - 1 > c) : (p.c < c);
      if (spansInto) { cell.colSpan++; return; }
      const n = newCell(cell);
      cell.parentNode.insertBefore(n, after ? cell.nextSibling : cell);
    });
    resetColgroup(table);
    focusCell(td);
  });
}
function tableDelRow() {
  const td = curCell(); if (!td) return;
  const table = td.closest('table');
  if (table.rows.length <= 1) { tableDelete(); return; }
  mutate(() => {
    const g = tblGrid(table), pos = cellPos(g, td);
    const tr = table.rows[pos.r];
    const seen = new Set();
    g[pos.r].forEach(c => { if (seen.has(c)) return; seen.add(c); if (cellPos(g, c).r < pos.r) c.rowSpan = Math.max(1, c.rowSpan - 1); });
    const next = table.rows[pos.r + 1] || table.rows[pos.r - 1];
    tr.remove();
    focusCell(next && next.cells[0]);
  });
}
function tableDelCol() {
  const td = curCell(); if (!td) return;
  const table = td.closest('table');
  const g = tblGrid(table), pos = cellPos(g, td);
  if ((g[0] || []).length <= 1) { tableDelete(); return; }
  mutate(() => {
    const done = new Set();
    g.forEach(row => {
      const cell = row[pos.c]; if (!cell || done.has(cell)) return; done.add(cell);
      if (cell.colSpan > 1) cell.colSpan--; else cell.remove();
    });
    resetColgroup(table);
    const rr = table.rows[Math.min(pos.r, table.rows.length - 1)];
    focusCell(rr && rr.cells[Math.min(pos.c, rr.cells.length - 1)]);
  });
}
function tableDelete() {
  const td = curCell(); if (!td) return;
  mutate(() => {
    const t = td.closest('table');
    const nxt = t.nextElementSibling || t.previousElementSibling;
    t.remove();
    if (!W.editor.firstElementChild) W.editor.innerHTML = '<p><br></p>';
    const f = nxt || W.editor.firstElementChild;
    if (f) { const r = document.createRange(); r.selectNodeContents(f); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  });
}
function selCells() {
  const s = getSelection();
  if (!s.rangeCount) return [];
  const a = (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement).closest('td,th');
  const f = (s.focusNode.nodeType === 1 ? s.focusNode : s.focusNode.parentElement).closest('td,th');
  if (!a || !f) return [];
  const table = a.closest('table');
  if (!table || f.closest('table') !== table) return [a];
  if (a === f) return [a];
  const g = tblGrid(table), pa = cellPos(g, a), pf = cellPos(g, f);
  const r0 = Math.min(pa.r, pf.r), r1 = Math.max(pa.r + a.rowSpan - 1, pf.r + f.rowSpan - 1);
  const c0 = Math.min(pa.c, pf.c), c1 = Math.max(pa.c + a.colSpan - 1, pf.c + f.colSpan - 1);
  const set = new Set();
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (g[r] && g[r][c]) set.add(g[r][c]);
  return Array.from(set);
}
function tableMerge() {
  let cells = selCells();
  if (!cells.length) return;
  const table = cells[0].closest('table');
  const g = tblGrid(table);
  if (cells.length === 1) {   // scal z komórką po prawej
    const p = cellPos(g, cells[0]);
    const right = g[p.r][p.c + cells[0].colSpan];
    if (!right || right === cells[0]) { toast('Zaznacz kilka komórek, aby je scalić'); return; }
    cells = [cells[0], right];
  }
  mutate(() => {
    let r0 = 1e9, c0 = 1e9, r1 = -1, c1 = -1;
    cells.forEach(c => { const p = cellPos(g, c); r0 = Math.min(r0, p.r); c0 = Math.min(c0, p.c); r1 = Math.max(r1, p.r + c.rowSpan - 1); c1 = Math.max(c1, p.c + c.colSpan - 1); });
    const first = g[r0][c0];
    cells.forEach(c => {
      if (c === first) return;
      const txt = c.textContent.trim();
      if (txt) { if (first.textContent.trim()) first.append(document.createElement('br')); while (c.firstChild) first.append(c.firstChild); }
      c.remove();
    });
    first.colSpan = c1 - c0 + 1; first.rowSpan = r1 - r0 + 1;
    if (!first.firstChild) first.innerHTML = '<br>';
    focusCell(first);
  });
}
function tableSplit() {
  const td = curCell(); if (!td) return;
  if (td.colSpan === 1 && td.rowSpan === 1) { toast('Ta komórka nie jest scalona'); return; }
  mutate(() => {
    const table = td.closest('table');
    const g = tblGrid(table), pos = cellPos(g, td);
    const cs = td.colSpan, rs = td.rowSpan;
    td.colSpan = 1; td.rowSpan = 1;
    for (let j = 1; j < cs; j++) td.after(newCell(td));
    for (let i = 1; i < rs; i++) {
      const tr = table.rows[pos.r + i]; if (!tr) continue;
      let ref = null;
      for (const c of tr.cells) { const p = cellPos(g, c); if (p.c > pos.c) { ref = c; break; } }
      for (let j = 0; j < cs; j++) tr.insertBefore(newCell(td), ref);
    }
  });
}
function tableShade(color) {
  const cells = selCells(); if (!cells.length) return;
  mutate(() => cells.forEach(c => { if (color) c.style.backgroundColor = color; else c.style.removeProperty('background-color'); if (!c.getAttribute('style')) c.removeAttribute('style'); }));
}
function tableVAlign(v) {
  const cells = selCells(); if (!cells.length) return;
  mutate(() => cells.forEach(c => { c.style.verticalAlign = v; }));
}
function tableBorders(on) {
  const td = curCell(); if (!td) return;
  mutate(() => td.closest('table').classList.toggle('nb', !on));
}
function resetColgroup(table) {
  const g = tblGrid(table), n = (g[0] || []).length;
  let cg = table.querySelector('colgroup');
  if (!cg) { cg = document.createElement('colgroup'); table.prepend(cg); }
  cg.innerHTML = '';
  for (let i = 0; i < n; i++) { const c = document.createElement('col'); c.style.width = (100 / n).toFixed(2) + '%'; cg.append(c); }
  $$('td,th', table).forEach(c => { c.style.width = ''; if (!c.getAttribute('style')) c.removeAttribute('style'); });
}
function tableEqualCols() {
  const td = curCell(); if (!td) return;
  mutate(() => resetColgroup(td.closest('table')));
}
function tableFitPage() {
  const td = curCell(); if (!td) return;
  mutate(() => { td.closest('table').style.width = '100%'; });
}
/* zmiana szerokości kolumn przeciąganiem */
function colWidthsPx(table) {
  const g = tblGrid(table), n = (g[0] || []).length, w = new Array(n).fill(0);
  const sc = W.scale || 1;
  g.forEach((row, r) => { const seen = new Set(); row.forEach((c, ci) => { if (seen.has(c)) return; seen.add(c); if (c.colSpan === 1 && !w[ci]) w[ci] = c.getBoundingClientRect().width / sc; }); });
  const total = table.getBoundingClientRect().width / sc;
  const known = w.reduce((a, b) => a + b, 0), missing = w.filter(x => !x).length;
  return w.map(x => x || Math.max(24, (total - known) / Math.max(1, missing)));
}
function startColResize(td, e) {
  const table = td.closest('table');
  let cg = table.querySelector('colgroup');
  const g = tblGrid(table), pos = cellPos(g, td);
  const ci = pos.c + td.colSpan - 1;
  if (ci >= (g[0] || []).length - 1) { // ostatnia kolumna: zmiana szerokości całej tabeli nie jest wspierana
    return false;
  }
  const widths = colWidthsPx(table);
  const total = widths.reduce((a, b) => a + b, 0);
  if (!cg || cg.children.length !== widths.length) resetColgroup(table), cg = table.querySelector('colgroup');
  const setW = () => widths.forEach((w, i) => { cg.children[i].style.width = (w / total * 100).toFixed(2) + '%'; });
  setW();
  $$('td,th', table).forEach(c => { c.style.width = ''; });
  const sx = e.clientX, a0 = widths[ci], b0 = widths[ci + 1];
  Hist.commit();
  const mv = ev => {
    const d = clamp((ev.clientX - sx) / W.scale, 24 - a0, b0 - 24);
    widths[ci] = a0 + d; widths[ci + 1] = b0 - d; setW();
  };
  const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); onDocChanged(true); Hist.commit(); };
  document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
  return true;
}

/* ---------- obrazy ---------- */
function shrinkImage(file, maxW = 1800) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      URL.revokeObjectURL(url);
      const keepType = /png|gif|svg|webp/.test(file.type);
      if (im.naturalWidth <= maxW && file.size < 1.5e6) {
        const fr = new FileReader(); fr.onload = () => res({ src: fr.result, w: im.naturalWidth, h: im.naturalHeight }); fr.readAsDataURL(file); return;
      }
      const sc = Math.min(1, maxW / im.naturalWidth);
      const c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * sc); c.height = Math.round(im.naturalHeight * sc);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      res({ src: c.toDataURL(keepType ? 'image/png' : 'image/jpeg', 0.86), w: c.width, h: c.height });
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Nie można wczytać obrazu')); };
    im.src = url;
  });
}
async function insertImageFile(file) {
  try {
    const { src, w } = await shrinkImage(file);
    const maxW = W.pw - W.set.ml - W.set.mr;
    const width = Math.min(w, maxW);
    focusEditor();
    insertHTML(`<img src="${src}" style="width:${Math.round(width)}px">`);
  } catch (e) { toast(e.message); }
}
function selectImage(img) {
  if (W.selImg && W.selImg !== img) W.selImg.classList.remove('sel');
  W.selImg = img;
  if (img) img.classList.add('sel');
  positionImgBox();
  refreshState();
}
function positionImgBox() {
  let box = $('#imgBox');
  const img = W.selImg;
  if (!img || !img.isConnected) { if (box) box.hidden = true; if (img && !img.isConnected) W.selImg = null; return; }
  if (!box) {
    box = h('div', { id: 'imgBox' });
    ['nw', 'ne', 'sw', 'se'].forEach(k => box.append(h('i', { class: 'hd hd-' + k, 'data-k': k })));
    W.paper.append(box);
    box.addEventListener('pointerdown', e => {
      const k = e.target.dataset && e.target.dataset.k; if (!k || !W.selImg) return;
      e.preventDefault(); e.stopPropagation();
      const im = W.selImg, w0 = im.getBoundingClientRect().width / W.scale, sx = e.clientX;
      Hist.commit();
      const mv = ev => {
        const d = (ev.clientX - sx) / W.scale * (k.endsWith('w') ? -1 : 1);
        im.style.width = Math.max(20, Math.round(w0 + d)) + 'px'; im.style.height = '';
        positionImgBox(); schedulePaginate();
      };
      const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); onDocChanged(true); Hist.commit(); };
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
    });
  }
  const pr = W.paper.getBoundingClientRect(), r = img.getBoundingClientRect(), s = W.scale;
  box.hidden = false;
  Object.assign(box.style, { left: (r.left - pr.left) / s + 'px', top: (r.top - pr.top) / s + 'px', width: r.width / s + 'px', height: r.height / s + 'px' });
}
function setImageWidth(pct) {
  const im = W.selImg; if (!im) return;
  mutate(() => { const max = W.pw - W.set.ml - W.set.mr; im.style.width = Math.round(max * pct / 100) + 'px'; im.style.height = ''; });
  positionImgBox();
}
function nudgeImage(f) {
  const im = W.selImg; if (!im) return;
  mutate(() => { im.style.width = Math.max(20, Math.round(im.getBoundingClientRect().width / W.scale * f)) + 'px'; im.style.height = ''; });
  positionImgBox();
}
function setImageWrap(mode) {
  const im = W.selImg; if (!im) return;
  mutate(() => {
    im.style.float = ''; im.style.display = ''; im.style.margin = '';
    if (mode === 'left') { im.style.float = 'left'; im.style.margin = '0 12px 6px 0'; }
    else if (mode === 'right') { im.style.float = 'right'; im.style.margin = '0 0 6px 12px'; }
    else if (mode === 'center') { im.style.display = 'block'; im.style.margin = '6px auto'; }
    if (!im.getAttribute('style')) im.removeAttribute('style');
  });
  positionImgBox();
}
function deleteImage() {
  const im = W.selImg; if (!im) return;
  mutate(() => { im.remove(); W.selImg = null; if (!W.editor.firstElementChild) W.editor.innerHTML = '<p><br></p>'; });
  positionImgBox();
}

/* ---------- spis treści ---------- */
function buildTocHTML() {
  const hs = $$('h1,h2,h3', W.editor).filter(x => !x.closest('.toc'));
  const P = W.ph + GAP;
  const eTop = W.editor.getBoundingClientRect().top;
  let rows = '';
  for (const x of hs) {
    const txt = x.textContent.replace(/​/g, '').trim(); if (!txt) continue;
    const y = (x.getBoundingClientRect().top - eTop) / W.scale;
    const pg = Math.max(1, Math.floor((y + 1) / P) + 1);
    rows += `<p class="toc-l toc-${x.tagName[1]}"><span>${escHtml(txt)}</span><i class="toc-dots"></i><span>${pg}</span></p>`;
  }
  return '<p class="toc-title">Spis treści</p>' + (rows || '<p class="toc-l"><span>Dodaj nagłówki (Nagłówek 1–3), aby zbudować spis</span></p>');
}
function insertToc() { insertHTML('<div class="toc">' + buildTocHTML() + '</div><p><br></p>'); }
function updateToc() {
  const tocs = $$('.toc', W.editor);
  if (!tocs.length) { toast('Brak spisu treści w dokumencie'); return; }
  mutate(() => { const html = buildTocHTML(); tocs.forEach(t => { t.innerHTML = html; }); });
  toast('Spis treści zaktualizowany');
}

/* ---------- znajdź i zamień ---------- */
const Find = {
  q: '', rep: '', cs: false, ww: false, ranges: [], cur: -1,
  build() {
    const E = W.editor, parts = []; let text = '', lastBlock = null;
    const w = document.createTreeWalker(E, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      const blk = n.parentElement.closest('p,h1,h2,h3,h4,h5,h6,li,td,th,div,pre,blockquote') || E;
      if (lastBlock && blk !== lastBlock) { parts.push({ node: null, start: text.length, len: 1 }); text += '\n'; }
      lastBlock = blk;
      parts.push({ node: n, start: text.length, len: n.length });
      text += n.data;
    }
    return { text, parts };
  },
  locate(parts, idx, isEnd) {
    for (const p of parts) {
      if (!p.node) continue;
      if (isEnd ? (idx > p.start && idx <= p.start + p.len) : (idx >= p.start && idx < p.start + p.len)) return [p.node, idx - p.start];
    }
    return null;
  },
  search(keepCur) {
    this.ranges = [];
    if (!this.q) { this.paint(); this.updateCount(); return; }
    const { text, parts } = this.build();
    const esc = this.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(this.ww ? `(?<![\\p{L}\\p{N}])${esc}(?![\\p{L}\\p{N}])` : esc, this.cs ? 'gu' : 'giu');
    let m;
    while ((m = re.exec(text)) && this.ranges.length < 5000) {
      if (!m[0].length) { re.lastIndex++; continue; }
      const a = this.locate(parts, m.index, false), b = this.locate(parts, m.index + m[0].length, true);
      if (!a || !b) continue;
      const r = document.createRange(); r.setStart(a[0], a[1]); r.setEnd(b[0], b[1]);
      this.ranges.push(r);
    }
    if (!keepCur || this.cur >= this.ranges.length) this.cur = this.ranges.length ? 0 : -1;
    this.paint(); this.updateCount();
  },
  paint() {
    if (!window.CSS || !CSS.highlights) return;
    CSS.highlights.delete('find'); CSS.highlights.delete('find-cur');
    if (this.ranges.length) CSS.highlights.set('find', new Highlight(...this.ranges));
    if (this.cur >= 0 && this.ranges[this.cur]) CSS.highlights.set('find-cur', new Highlight(this.ranges[this.cur]));
  },
  clear() { this.ranges = []; this.cur = -1; this.paint(); },
  updateCount() { const e = $('#findCount'); if (e) e.textContent = this.ranges.length ? `${this.cur + 1} / ${this.ranges.length}` : (this.q ? '0 wyników' : ''); },
  go(dir) {
    if (!this.ranges.length) { this.search(); if (!this.ranges.length) return; }
    else this.cur = (this.cur + dir + this.ranges.length) % this.ranges.length;
    this.show();
  },
  show() {
    const r = this.ranges[this.cur]; if (!r) return;
    const e = r.startContainer.parentElement; if (e) e.scrollIntoView({ block: 'center', behavior: 'smooth' });
    this.paint(); this.updateCount();
  },
  selectCur() { const r = this.ranges[this.cur]; if (!r) return false; const s = getSelection(); s.removeAllRanges(); s.addRange(r.cloneRange()); return true; },
  replaceOne() {
    if (!this.ranges.length) { this.search(); return; }
    const i = this.cur;
    W.editor.focus({ preventScroll: true });
    if (!this.selectCur()) return;
    Hist.commit();
    document.execCommand('insertText', false, this.rep);
    Hist.commit();
    this.search(true);
    if (this.ranges.length) { this.cur = Math.min(i, this.ranges.length - 1); this.show(); }
  },
  replaceAll() {
    this.search();
    const n = this.ranges.length; if (!n) { toast('Nie znaleziono'); return; }
    W.editor.focus({ preventScroll: true });
    Hist.commit();
    const rs = this.ranges.slice().reverse();
    for (const r of rs) { const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand('insertText', false, this.rep); }
    Hist.commit();
    this.search();
    toast(`Zamieniono: ${n}`);
  }
};

/* ---------- schowek ---------- */
async function clipPaste() {
  focusEditor();
  try {
    if (navigator.clipboard && navigator.clipboard.read) {
      const items = await navigator.clipboard.read();
      for (const it of items) {
        if (it.types.includes('text/html')) { const t = await (await it.getType('text/html')).text(); insertHTML(sanitizeHTML(t)); return; }
        const img = it.types.find(t => t.startsWith('image/'));
        if (img) { await insertImageFile(new File([await it.getType(img)], 'schowek', { type: img })); return; }
        if (it.types.includes('text/plain')) { insertText(await (await it.getType('text/plain')).text()); return; }
      }
    } else if (navigator.clipboard && navigator.clipboard.readText) {
      insertText(await navigator.clipboard.readText()); return;
    }
  } catch (e) { /* brak uprawnień */ }
  toast('Przytrzymaj palec w tekście i wybierz „Wklej” (lub Ctrl+V)');
}
function clipCopy() { focusEditor(); document.execCommand('copy'); toast('Skopiowano'); }
function clipCut() { focusEditor(); Hist.commit(); document.execCommand('cut'); Hist.commit(); }
