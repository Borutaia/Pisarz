'use strict';
/* ============================================================
   Pisarz – edytor dokumentów w stylu Worda na tablet
   util.js: helpery, stan, zaznaczenie, historia (cofnij/ponów), sanityzacja HTML
   ============================================================ */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
}

const escHtml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ---------- stałe ---------- */
const PAGE_SIZES = { A4: [794, 1123], A3: [1123, 1587], A5: [559, 794], B5: [665, 945], Letter: [816, 1056], Legal: [816, 1344] };
const GAP = 24;               // przerwa między stronami (px)
const CM = 96 / 2.54;         // px na cm
const FONTS = ['Calibri', 'Arial', 'Times New Roman', 'Cambria', 'Georgia', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Courier New', 'Consolas', 'Roboto', 'Comic Sans MS', 'Impact'];
const FONT_STACKS = {
  'Calibri': 'Calibri, Carlito, "Segoe UI", Roboto, Arial, sans-serif',
};
const SIZES = [8, 9, 10, 10.5, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];
const DEFAULT_FONT = 'Calibri', DEFAULT_SIZE = 11;

const defaultSettings = () => ({
  size: 'A4', orient: 'portrait',
  mt: 96, mb: 96, ml: 96, mr: 96,
  hdr: ['', '', ''], ftr: ['', '', ''],
  hdrF: ['', '', ''], ftrF: ['', '', ''],   // pierwsza strona
  hdrL: ['', '', ''], ftrL: ['', '', ''],   // ostatnia strona
  hdrE: ['', '', ''], ftrE: ['', '', ''],   // strony parzyste
  diffFirst: false, diffLast: false, oddEven: false,
  lang: 'pl'
});
/* który wariant nagłówka/stopki dotyczy strony n z N (kind: 'h' | 'f') */
function hfSlots(kind, n, N, s = W.set) {
  const k = kind === 'h' ? 'hdr' : 'ftr';
  if (s.diffFirst && n === 1) return s[k + 'F'];
  if (s.diffLast && n === N && N > 1) return s[k + 'L'];
  if (s.oddEven && n % 2 === 0) return s[k + 'E'];
  return s[k];
}
function normalizeHF(s) {
  for (const k of ['hdr', 'ftr', 'hdrF', 'ftrF', 'hdrL', 'ftrL', 'hdrE', 'ftrE'])
    if (!Array.isArray(s[k]) || s[k].length !== 3) s[k] = ['', '', ''];
  s.diffFirst = !!s.diffFirst; s.diffLast = !!s.diffLast; s.oddEven = !!s.oddEven;
  return s;
}
/* pole daty aktualizowane codziennie */
const DATE_FMTS = {
  long: d => d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }),
  short: d => d.toLocaleDateString('pl-PL'),
  time: d => d.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })
};
const DOCX_DATE_FMTS = { long: 'd MMMM yyyy', short: 'dd.MM.yyyy', time: 'HH:mm' };
function dateText(fmt, d = new Date()) { return (DATE_FMTS[fmt] || DATE_FMTS.long)(d); }
function refreshDateFields(root = W.editor) {
  if (!root) return;
  let changed = false;
  $$('.datefld', root).forEach(n => {
    const t = dateText(n.getAttribute('data-fmt') || 'long');
    if (n.textContent !== t) { n.textContent = t; changed = true; }
  });
  return changed;
}

/* ---------- stan globalny ---------- */
const W = {
  editor: null, paper: null,
  scale: 1, pages: 1, pw: 794, ph: 1123,
  composing: false, saved: null, painter: null,
  set: defaultSettings(),
  doc: { id: null, title: 'Dokument1', created: 0 },
  dirty: false, selImg: null, showMarks: false, dark: false,
};

/* ---------- zaznaczenie ---------- */
function inEditor(node) {
  if (!node) return false;
  const n = node.nodeType === 1 ? node : node.parentNode;
  return !!n && W.editor.contains(n);
}
function selRange() {
  const s = getSelection();
  return s.rangeCount ? s.getRangeAt(0) : null;
}
function selInEditor() {
  const s = getSelection();
  return s.rangeCount > 0 && inEditor(s.anchorNode);
}
function focusEditor() {
  const E = W.editor;
  if (document.activeElement !== E || !selInEditor()) {
    E.focus({ preventScroll: true });
    if (W.saved && !selInEditor()) {
      try { const s = getSelection(); s.removeAllRanges(); s.addRange(W.saved); } catch (e) { /* ignore */ }
    }
  }
}
function textOffsetOf(node, off) {
  const r = document.createRange();
  r.selectNodeContents(W.editor);
  r.setEnd(node, off);
  return r.toString().length;
}
function getSelOffsets() {
  const s = getSelection();
  if (!s.rangeCount || !inEditor(s.anchorNode)) return null;
  const r = s.getRangeAt(0);
  return [textOffsetOf(r.startContainer, r.startOffset), textOffsetOf(r.endContainer, r.endOffset)];
}
function setSelOffsets(a, b) {
  const E = W.editor;
  const w = document.createTreeWalker(E, NodeFilter.SHOW_TEXT);
  let n, pos = 0, sn = null, so = 0, en = null, eo = 0, last = null;
  while ((n = w.nextNode())) {
    const len = n.length; last = n;
    if (!sn && a <= pos + len) { sn = n; so = a - pos; }
    if (sn && b <= pos + len) { en = n; eo = b - pos; break; }
    pos += len;
  }
  const r = document.createRange();
  if (!sn) {
    if (last) { r.setStart(last, last.length); r.collapse(true); } else { r.selectNodeContents(E); r.collapse(true); }
  } else {
    r.setStart(sn, clamp(so, 0, sn.length));
    if (!en) { en = last; eo = last.length; }
    r.setEnd(en, clamp(eo, 0, en.length));
  }
  const s = getSelection(); s.removeAllRanges(); s.addRange(r);
}

const BLOCK_TAGS = 'p,h1,h2,h3,h4,h5,h6,li,pre';
/** Bloki akapitowe objęte zaznaczeniem */
function selectedBlocks() {
  const r = selRange();
  if (!r || !inEditor(r.commonAncestorContainer)) return [];
  const out = [];
  const w = document.createTreeWalker(W.editor, NodeFilter.SHOW_ELEMENT, {
    acceptNode: n => (n.matches(BLOCK_TAGS) && !n.classList.contains('pg-spacer') && r.intersectsNode(n)) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP
  });
  let n;
  while ((n = w.nextNode())) out.push(n);
  if (!out.length) {
    let e = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentNode;
    while (e && e !== W.editor && !e.matches('td,th,div,blockquote') ) e = e.parentNode;
    if (e && e !== W.editor) out.push(e);
    else {
      let t = r.startContainer;
      while (t && t.parentNode !== W.editor) t = t.parentNode;
      if (t && t.nodeType === 1) out.push(t);
    }
  }
  return out;
}

/* ---------- czyszczenie HTML (bez elementów tymczasowych) ---------- */
function cleanHTML(root = W.editor) {
  const c = root.cloneNode(true);
  $$('.pg-spacer', c).forEach(n => n.remove());
  $$('.page-break', c).forEach(n => { n.removeAttribute('style'); n.innerHTML = ''; });
  $$('img.sel', c).forEach(n => { n.classList.remove('sel'); if (!n.className) n.removeAttribute('class'); });
  c.normalize();
  return c.innerHTML;
}
function removeSpacers(root = W.editor) {
  const parents = new Set();
  $$('.pg-spacer', root).forEach(n => { if (n.parentNode) parents.add(n.parentNode); n.remove(); });
  parents.forEach(p => { if (p.isConnected) p.normalize(); });
}

/* ---------- historia (cofnij / ponów) ---------- */
const Hist = {
  stack: [], idx: -1, timer: null,
  snap() { return { html: cleanHTML(), sel: getSelOffsets() }; },
  init() { this.stack = [this.snap()]; this.idx = 0; clearTimeout(this.timer); this.timer = null; this.updateUI(); },
  schedule() { clearTimeout(this.timer); this.timer = setTimeout(() => this.commit(), 400); },
  commit() {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    const html = cleanHTML();
    if (this.stack[this.idx] && html === this.stack[this.idx].html) { this.stack[this.idx].sel = getSelOffsets() || this.stack[this.idx].sel; return; }
    this.stack.length = this.idx + 1;
    this.stack.push({ html, sel: getSelOffsets() });
    if (this.stack.length > 300) this.stack.shift();
    this.idx = this.stack.length - 1;
    this.updateUI();
  },
  apply(s) {
    W.editor.innerHTML = s.html;
    if (!W.editor.firstChild) W.editor.innerHTML = '<p><br></p>';
    W.editor.focus({ preventScroll: true });
    if (s.sel) setSelOffsets(s.sel[0], s.sel[1]);
    schedulePaginate(true);
    onDocChanged(true);
    this.updateUI();
  },
  undo() { this.commit(); if (this.idx > 0) { this.idx--; this.apply(this.stack[this.idx]); } },
  redo() { this.commit(); if (this.idx < this.stack.length - 1) { this.idx++; this.apply(this.stack[this.idx]); } },
  updateUI() {
    const u = $('#btnUndo'), r = $('#btnRedo');
    if (u) u.disabled = this.idx <= 0;
    if (r) r.disabled = this.idx >= this.stack.length - 1;
  }
};

/* ---------- sanityzacja wklejanego / importowanego HTML ---------- */
const OK_TAGS = new Set('P DIV SPAN B STRONG I EM U S STRIKE DEL SUB SUP BR A UL OL LI TABLE THEAD TBODY TFOOT TR TD TH COLGROUP COL H1 H2 H3 H4 H5 H6 IMG BLOCKQUOTE PRE CODE HR'.split(' '));
const DROP_TAGS = new Set('SCRIPT STYLE META LINK TITLE HEAD XML SVG IFRAME OBJECT EMBED NOSCRIPT FORM INPUT BUTTON SELECT TEXTAREA CANVAS VIDEO AUDIO'.split(' '));
const OK_STYLE = ['font-weight', 'font-style', 'text-decoration-line', 'color', 'background-color', 'font-size', 'font-family', 'text-align', 'line-height', 'margin-left', 'margin-top', 'margin-bottom', 'text-indent', 'vertical-align', 'list-style-type', 'width', 'height', 'float', 'padding', 'border', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-collapse'];
const OK_CLASS = /^(st-[a-z]+|toc(-[a-z0-9]+)?|page-break|tbl|nb|datefld|tab)$/;
const BLOCKISH = new Set('P DIV UL OL LI TABLE THEAD TBODY TFOOT TR TD TH H1 H2 H3 H4 H5 H6 BLOCKQUOTE PRE HR'.split(' '));

function sanitizeNode(node, inPre) {
  for (const c of Array.from(node.childNodes)) {
    if (c.nodeType === 3) {
      if (!inPre) c.data = c.data.replace(/[\r\n\t\f ]+/g, ' ');
      continue;
    }
    if (c.nodeType !== 1) { c.remove(); continue; }
    const t = c.tagName;
    if (DROP_TAGS.has(t) || t.includes(':')) { c.remove(); continue; }
    if (t === 'FONT') {
      const sp = document.createElement('span');
      const col = c.getAttribute('color'), face = c.getAttribute('face'), sz = c.getAttribute('size');
      if (col) sp.style.color = col;
      if (face) sp.style.fontFamily = face;
      if (sz) sp.style.fontSize = ([8, 8, 10, 12, 14, 18, 24, 36][+sz] || 12) + 'pt';
      while (c.firstChild) sp.append(c.firstChild);
      c.replaceWith(sp);
      sanitizeNode(sp, inPre);
      continue;
    }
    sanitizeNode(c, inPre || t === 'PRE');
    if (!OK_TAGS.has(t)) { c.replaceWith(...c.childNodes); continue; }
    // "<b style=font-weight:normal>" (Dokumenty Google) -> rozpakuj
    if ((t === 'B' || t === 'STRONG') && /normal|400/.test(c.style.fontWeight)) { c.replaceWith(...c.childNodes); continue; }
    // atrybuty
    const style = [];
    for (const p of OK_STYLE) {
      const v = c.style.getPropertyValue(p);
      if (v) style.push(p + ':' + v);
    }
    if (c.style.textDecoration && !c.style.textDecorationLine) style.push('text-decoration-line:' + c.style.textDecoration.split(' ')[0]);
    const al = c.getAttribute('align');
    const href = c.getAttribute('href'), src = c.getAttribute('src');
    const cs = c.getAttribute('colspan'), rs = c.getAttribute('rowspan');
    const cls = (c.getAttribute('class') || '').split(/\s+/).filter(x => OK_CLASS.test(x)).join(' ');
    const wid = c.getAttribute('width');
    const suiteId = t === 'TABLE' ? c.getAttribute('data-suite-id') : null;
    const dfmt = /\bdatefld\b/.test(cls) && t === 'SPAN' ? (DATE_FMTS[c.getAttribute('data-fmt')] ? c.getAttribute('data-fmt') : 'long') : null;
    const isTab = /\btab\b/.test(cls) && t === 'SPAN';
    const dtabs = BLOCKISH.has(t) && /^\d+:[lcr](,\d+:[lcr])*$/.test(c.getAttribute('data-tabs') || '') ? c.getAttribute('data-tabs') : null;
    while (c.attributes.length) c.removeAttribute(c.attributes[0].name);
    if (al && !style.some(s => s.startsWith('text-align'))) style.push('text-align:' + al);
    if (t === 'IMG' && wid && !style.some(s => s.startsWith('width'))) style.push('width:' + (/%$/.test(wid) ? wid : parseInt(wid) + 'px'));
    if (style.length) c.setAttribute('style', style.join(';'));
    if (cls) c.setAttribute('class', cls);
    if (suiteId && /^[a-zA-Z0-9_-]{1,64}$/.test(suiteId)) c.setAttribute('data-suite-id', suiteId);
    if (/\bpage-break\b/.test(cls)) c.setAttribute('contenteditable', 'false');
    if (dtabs) c.setAttribute('data-tabs', dtabs);
    if (t === 'A' && href && !/^\s*javascript:/i.test(href)) { c.setAttribute('href', href); }
    if (t === 'IMG') {
      if (src && /^(data:image\/|https?:)/i.test(src)) c.setAttribute('src', src); else { c.remove(); continue; }
    }
    if (cs && +cs > 1) c.setAttribute('colspan', cs);
    if (rs && +rs > 1) c.setAttribute('rowspan', rs);
    if (dfmt) { c.setAttribute('data-fmt', dfmt); c.setAttribute('contenteditable', 'false'); }
    if (isTab) { c.setAttribute('contenteditable', 'false'); }
    // zbędny pusty span bez stylu
    if (t === 'SPAN' && !style.length && !dfmt && !isTab) { c.replaceWith(...c.childNodes); }
  }
  // usuń białe znaki między blokami
  if (BLOCKISH.has(node.tagName) || node.tagName === 'BODY' || node.tagName === 'DIV') {
    const kids = Array.from(node.childNodes);
    const hasBlock = kids.some(k => k.nodeType === 1 && BLOCKISH.has(k.tagName));
    for (const k of kids) {
      if (k.nodeType === 3 && /^\s*$/.test(k.data) && (hasBlock || ['UL', 'OL', 'TABLE', 'TBODY', 'THEAD', 'TR'].includes(node.tagName))) k.remove();
    }
  }
}
function sanitizeHTML(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  sanitizeNode(doc.body, false);
  return doc.body.innerHTML;
}

function toast(msg, ms = 2200) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), ms);
}

function cssColorToHex(str) {
  if (!str) return null;
  const c = cssColorToHex.ctx || (cssColorToHex.ctx = document.createElement('canvas').getContext('2d'));
  c.fillStyle = '#000'; c.fillStyle = str;
  const v = c.fillStyle;
  if (v.startsWith('#')) return v.slice(1).toUpperCase();
  const m = v.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const p = m[1].split(',').map(x => parseFloat(x));
  if (p.length > 3 && p[3] === 0) return null;
  return p.slice(0, 3).map(x => Math.round(x).toString(16).padStart(2, '0')).join('').toUpperCase();
}

function download(blob, name) {
  const a = h('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
function blobToBase64(blob) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result).split(',')[1]);
    fr.onerror = rej;
    fr.readAsDataURL(blob);
  });
}
/** Zapis pliku: w APK (Capacitor) -> arkusz udostępniania / zapis, w przeglądarce -> pobieranie */
async function saveFile(blob, name) {
  const cap = window.Capacitor;
  try {
    if (window.AndroidFiles && typeof window.AndroidFiles.saveAndShare === 'function') {
      const data = await blobToBase64(blob);
      window.AndroidFiles.saveAndShare(name, blob.type || 'application/octet-stream', data);
      return;
    }
    if (cap && cap.isNativePlatform && cap.isNativePlatform()) {
      const FS = cap.registerPlugin('Filesystem'), Share = cap.registerPlugin('Share');
      const data = await blobToBase64(blob);
      const r = await FS.writeFile({ path: name, data, directory: 'CACHE' });
      await Share.share({ title: name, url: r.uri, dialogTitle: 'Zapisz lub wyślij: ' + name });
      return;
    }
  } catch (e) {
    if (e && /cancel/i.test(String(e.message || e))) return;
    console.warn('Zapis natywny nie powiódł się, próbuję pobrania', e);
  }
  download(blob, name);
}
