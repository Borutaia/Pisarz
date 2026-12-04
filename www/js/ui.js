'use strict';
/* ============================================================
   ui.js: ikony, wstążka, okna, menu Plik, pasek stanu, zapis
   ============================================================ */

const ICONS = {
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
  save: '<path d="M5 3h11l4 4v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M8 3v5h7V3"/><path d="M7 21v-7h10v7"/>',
  paste: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1M9 11h6M9 15h6"/>',
  cut: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
  painter: '<rect x="4" y="3" width="14" height="6" rx="1"/><path d="M18 6h2v6h-8v3"/><rect x="10" y="15" width="4" height="6" rx="1"/>',
  left: '<path d="M3 6h18M3 10h12M3 14h18M3 18h12"/>',
  center: '<path d="M3 6h18M6 10h12M3 14h18M6 18h12"/>',
  right: '<path d="M3 6h18M9 10h12M3 14h18M9 18h12"/>',
  justify: '<path d="M3 6h18M3 10h18M3 14h18M3 18h18"/>',
  bullets: '<circle cx="4.5" cy="7" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="17" r="1"/><path d="M9 7h12M9 12h12M9 17h12"/>',
  numbers: '<path d="M10 7h11M10 12h11M10 17h11"/><path d="M3.5 5.5 5 5v4M3.5 11.5h3L3.5 14.5h3M3.5 16.5h3v1.7h-2m2 0V20h-3"/>',
  indent: '<path d="M3 5h18M11 9h10M11 13h10M3 17h18"/><path d="m3 9 4 3-4 3z"/>',
  outdent: '<path d="M3 5h18M11 9h10M11 13h10M3 17h18"/><path d="m7 9-4 3 4 3z"/>',
  linesp: '<path d="M13 6h8M13 12h8M13 18h8"/><path d="M6 4v16M3 7l3-3 3 3M3 17l3 3 3-3"/>',
  marks: '<path d="M13 4v16M17 4v16M13 4H9a4 4 0 0 0 0 8h4"/>',
  clear: '<path d="M5 4h10M10 4 7 20"/><path d="m13 14 7 7m0-7-7 7"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 8"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  pagebreak: '<path d="M5 8V3h14v5M5 16v5h14v-5"/><path d="M2 12h4M10 12h4M18 12h4"/>',
  hr: '<path d="M3 12h18"/><path d="M7 7h10M7 17h10" opacity=".4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-5-5"/>',
  replace: '<path d="M4 7h13l-3-3M20 17H7l3 3"/>',
  selall: '<rect x="4" y="4" width="16" height="16" rx="1" stroke-dasharray="3 2"/><path d="M8 9h8M8 12h8M8 15h5"/>',
  print: '<path d="M7 9V3h10v6"/><rect x="4" y="9" width="16" height="8" rx="2"/><rect x="7" y="14" width="10" height="7"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 21h16"/>',
  open: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  newdoc: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M12 12v6M9 15h6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  zoomin: '<circle cx="11" cy="11" r="7"/><path d="m21 21-5-5M11 8v6M8 11h6"/>',
  zoomout: '<circle cx="11" cy="11" r="7"/><path d="m21 21-5-5M8 11h6"/>',
  moon: '<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"/>',
  nav: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M5.5 8h1M5.5 12h1M5.5 16h1"/>',
  ruler: '<rect x="2" y="8" width="20" height="8" rx="1"/><path d="M6 8v3M10 8v4M14 8v3M18 8v4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  rowA: '<rect x="3" y="12" width="18" height="8" rx="1"/><path d="M12 3v6M9 6h6"/>',
  rowB: '<rect x="3" y="4" width="18" height="8" rx="1"/><path d="M12 15v6M9 18h6"/>',
  colL: '<rect x="12" y="3" width="9" height="18" rx="1"/><path d="M3 12h6M6 9v6"/>',
  colR: '<rect x="3" y="3" width="9" height="18" rx="1"/><path d="M15 12h6M18 9v6"/>',
  delRow: '<rect x="3" y="9" width="18" height="6" rx="1"/><path d="m9 4 6 3M15 4 9 7M9 17l6 3M15 17l-6 3" opacity=".0"/><path d="m8 18 8 4M16 18l-8 4" opacity="0"/><path d="M9 3l6 4M15 3 9 7"/>',
  delCol: '<rect x="9" y="3" width="6" height="18" rx="1"/><path d="m3 9 4 6M7 9l-4 6"/>',
  merge: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M12 5v4M12 15v4M8 12h8M10 10l-2 2 2 2M14 10l2 2-2 2"/>',
  split: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M12 5v14M7 12h2M15 12h2"/>',
  bucket: '<path d="m5 12 7-8 7 8-7 8z"/><path d="M19 17c1.5 2 1.5 3.5 0 3.5S17.500 19 19 17z"/>',
  border: '<rect x="4" y="4" width="16" height="16"/><path d="M4 12h16M12 4v16"/>',
  valign: '<path d="M3 4h18M3 20h18M8 9h8M8 12h8M8 15h8" />',
  eq: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M8 4v16M12 4v16M16 4v16" />',
  fitw: '<path d="M4 12h16M4 12l3-3M4 12l3 3M20 12l-3-3M20 12l-3 3"/><path d="M4 5v14M20 5v14"/>',
  toc: '<path d="M4 6h16M4 12h16M4 18h16M8 9h12M8 15h12" opacity=".9"/>',
  hf: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M4 8h16M4 16h16M8 5.5h8M8 18.5h8"/>',
  omega: '<path d="M5 19h4v-2a7 7 0 1 1 6 0v2h4"/>',
  date: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  portrait: '<rect x="6" y="3" width="12" height="18" rx="1"/>',
  landscape: '<rect x="3" y="6" width="18" height="12" rx="1"/>',
  margins: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M7 3v18M17 3v18M4 6h16M4 18h16" opacity=".6"/>',
  size: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  lang: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.1"/>',
  doc: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>',
  up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', refresh: '<path d="M20 12a8 8 0 1 1-3-6.2M20 4v5h-5"/>',
  wrapL: '<rect x="4" y="5" width="7" height="7" rx="1"/><path d="M14 6h6M14 10h6M4 16h16M4 20h16"/>',
  wrapR: '<rect x="13" y="5" width="7" height="7" rx="1"/><path d="M4 6h6M4 10h6M4 16h16M4 20h16"/>',
  wrapC: '<rect x="8" y="5" width="8" height="8" rx="1"/><path d="M4 17h16M4 21h16"/>',
  wrapI: '<rect x="4" y="8" width="6" height="6" rx="1"/><path d="M12 11h8M4 18h16M4 4h16"/>',
};
const icon = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

/* ---------- wyskakujące menu ---------- */
function closePopup() { const p = $('#popup'); if (p) { p.hidden = true; p.innerHTML = ''; W.popAnchor = null; } }
function openPopup(anchor, content) {
  const p = $('#popup');
  if (!p.hidden && W.popAnchor === anchor) { closePopup(); return; }
  p.innerHTML = ''; p.append(content); p.hidden = false; W.popAnchor = anchor;
  const r = anchor.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
  p.style.left = '0px'; p.style.top = '0px';
  const pw = p.offsetWidth, ph = p.offsetHeight;
  let x = r.left, y = r.bottom + 2;
  if (x + pw > vw - 6) x = vw - pw - 6;
  if (y + ph > vh - 6) y = Math.max(6, r.top - ph - 2);
  p.style.left = Math.max(6, x) + 'px'; p.style.top = y + 'px';
}
function menu(items) {
  return h('div', { class: 'menu' }, items.map(it => it === '-' ? h('hr') : h('button', {
    type: 'button', class: 'mi' + (it.on ? ' on' : ''), onpointerdown: e => e.preventDefault(),
    onclick: () => { closePopup(); it.fn && it.fn(); }
  }, it.icon ? h('span', { class: 'mico', html: icon(it.icon) }) : h('span', { class: 'mico' }), h('span', {}, it.label), it.hint ? h('small', {}, it.hint) : null)));
}
const PALETTE = [
  '#000000', '#434343', '#666666', '#999999', '#b7b7b7', '#cccccc', '#d9d9d9', '#efefef', '#f3f3f3', '#ffffff',
  '#980000', '#ff0000', '#ff9900', '#ffff00', '#00ff00', '#00ffff', '#4a86e8', '#0000ff', '#9900ff', '#ff00ff',
  '#e6b8af', '#f4cccc', '#fce5cd', '#fff2cc', '#d9ead3', '#d0e0e3', '#c9daf8', '#cfe2f3', '#d9d2e9', '#ead1dc',
  '#dd7e6b', '#ea9999', '#f9cb9c', '#ffe599', '#b6d7a8', '#a2c4c9', '#a4c2f4', '#9fc5e8', '#b4a7d6', '#d5a6bd',
  '#cc4125', '#e06666', '#f6b26b', '#ffd966', '#93c47d', '#76a5af', '#6d9eeb', '#6fa8dc', '#8e7cc3', '#c27ba0',
  '#a61c00', '#cc0000', '#e69138', '#f1c232', '#6aa84f', '#45818e', '#3c78d8', '#3d85c6', '#674ea7', '#a64d79',
  '#2f5496', '#1f3763', '#548235', '#bf8f00', '#c55a11', '#7030a0', '#c00000', '#ffc000', '#00b050', '#00b0f0',
];
function palette(onPick, label = 'Automatyczny') {
  const grid = h('div', { class: 'pal' }, PALETTE.map(c => h('button', { type: 'button', class: 'sw', style: { background: c }, title: c, onpointerdown: e => e.preventDefault(), onclick: () => { closePopup(); onPick(c); } })));
  const custom = h('input', { type: 'color', class: 'colorin', value: '#2b579a', oninput: e => { onPick(e.target.value); } });
  return h('div', { class: 'palwrap' },
    h('button', { type: 'button', class: 'mi', onpointerdown: e => e.preventDefault(), onclick: () => { closePopup(); onPick(null); } }, h('span', { class: 'mico' }), label),
    grid, h('label', { class: 'mi' }, h('span', { class: 'mico' }), 'Więcej kolorów… ', custom));
}

/* ---------- okna dialogowe ---------- */
function dialog({ title, body, ok = 'OK', cancel = 'Anuluj', onOk, width }) {
  const ov = $('#overlay');
  const wrap = h('div', { class: 'dlg', style: width ? { width } : null });
  const close = () => { wrap.remove(); if (!ov.children.length) ov.hidden = true; document.removeEventListener('keydown', esc, true); };
  const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  document.addEventListener('keydown', esc, true);
  wrap.append(
    h('div', { class: 'dlg-h' }, title, h('button', { class: 'x', onclick: close, html: icon('close'), type: 'button', 'aria-label': 'Zamknij' })),
    h('div', { class: 'dlg-b' }, body),
    h('div', { class: 'dlg-f' }, cancel ? h('button', { class: 'bt', type: 'button', onclick: close }, cancel) : null,
      h('button', { class: 'bt pri', type: 'button', onclick: () => { if (!onOk || onOk() !== false) close(); } }, ok))
  );
  ov.hidden = false; ov.classList.remove('backstage-on'); ov.append(wrap);
  const f = $('input,textarea,select', wrap); if (f) setTimeout(() => f.focus(), 30);
  wrap.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); $('.pri', wrap).click(); } });
  return { close, el: wrap };
}
const field = (label, input) => h('label', { class: 'fld' }, h('span', {}, label), input);

function linkDialog(existing) {
  focusEditor();
  const sel = getSelection().toString();
  const t = h('input', { type: 'text', value: existing ? existing.textContent : sel, placeholder: 'Tekst do wyświetlenia' });
  const u = h('input', { type: 'url', value: existing ? existing.getAttribute('href') : '', placeholder: 'https://…', inputmode: 'url' });
  dialog({
    title: 'Link', body: [field('Tekst', t), field('Adres', u)], ok: existing ? 'Zapisz' : 'Wstaw', onOk() {
      if (!u.value.trim()) return false;
      if (existing) { mutate(() => { existing.setAttribute('href', /^[a-z]+:/i.test(u.value) ? u.value : 'https://' + u.value); if (t.value) existing.textContent = t.value; }); }
      else insertLink(u.value.trim(), t.value.trim());
    }
  });
}
function tableDialog() {
  const r = h('input', { type: 'number', min: 1, max: 100, value: 4 }), c = h('input', { type: 'number', min: 1, max: 20, value: 3 });
  dialog({ title: 'Wstaw tabelę', body: [field('Wiersze', r), field('Kolumny', c)], ok: 'Wstaw', onOk() { insertTable(+r.value, +c.value); } });
}
function symbolDialog() {
  const set = 'ąćęłńóśźżĄĆĘŁŃÓŚŹŻ€£¥©®™°±×÷≠≈≤≥∞√∑∏∫∆πΩμαβγδεθλσφψω←→↑↓↔⇒⇔•◦▪■□▲▼★☆✓✗♥♦♣♠§¶†‡«»„”‚’…–—¼½¾²³¹‰№'.split('');
  const g = h('div', { class: 'symgrid' }, set.map(ch => h('button', { type: 'button', class: 'sym', onpointerdown: e => e.preventDefault(), onclick: () => { insertText(ch); } }, ch)));
  dialog({ title: 'Symbole (dotknij, aby wstawić)', body: g, ok: 'Gotowe', cancel: null, width: '520px' });
}
function headerFooterDialog() {
  const S = W.set, VK = ['', 'F', 'E', 'L'];
  const work = { h: {}, f: {} };
  VK.forEach(k => { work.h[k] = [...S['hdr' + k]]; work.f[k] = [...S['ftr' + k]]; });
  const mk = () => h('input', { type: 'text', value: '' });
  const hd = [mk(), mk(), mk()], ft = [mk(), mk(), mk()];
  let cur = '', last = ft[1];
  [...hd, ...ft].forEach(i => i.addEventListener('focus', () => { last = i; }));
  const chk = (label, on) => { const i = h('input', { type: 'checkbox' }); i.checked = !!on; return [i, h('label', { class: 'hfchk' }, i, ' ' + label)]; };
  const [cFirst, lFirst] = chk('Inna pierwsza strona', S.diffFirst);
  const [cEven, lEven] = chk('Inne strony parzyste i nieparzyste', S.oddEven);
  const [cLast, lLast] = chk('Inna ostatnia strona', S.diffLast);
  const sel = h('select', { class: 'hfsel' });
  const store = () => { work.h[cur] = hd.map(i => i.value); work.f[cur] = ft.map(i => i.value); };
  const load = () => { hd.forEach((i, n) => { i.value = work.h[cur][n]; }); ft.forEach((i, n) => { i.value = work.f[cur][n]; }); };
  const rebuild = () => {
    const opts = [['F', 'Edytujesz: pierwsza strona', cFirst.checked], ['', cEven.checked ? 'Edytujesz: strony nieparzyste' : 'Edytujesz: wszystkie pozostałe strony', true],
      ['E', 'Edytujesz: strony parzyste', cEven.checked], ['L', 'Edytujesz: ostatnia strona', cLast.checked]].filter(o => o[2]);
    if (!opts.some(o => o[0] === cur)) cur = '';
    sel.replaceChildren(...opts.map(o => h('option', { value: o[0] }, o[1])));
    sel.value = cur;
  };
  sel.addEventListener('change', () => { store(); cur = sel.value; load(); });
  [cFirst, cEven, cLast].forEach(c => c.addEventListener('change', () => { store(); rebuild(); load(); }));
  rebuild(); load();
  const tokBtn = (lbl, tok) => h('button', { type: 'button', class: 'bt sm', onclick: () => { last.value += tok; last.focus(); } }, lbl);
  const row = (name, arr) => h('div', { class: 'hfrow' }, h('b', {}, name), h('div', { class: 'hfcols' }, ['Lewa', 'Środek', 'Prawa'].map((l, i) => h('label', {}, h('small', {}, l), arr[i]))));
  const quick = h('div', { class: 'hfquick' },
    h('span', {}, 'Wstaw w aktywne pole:'), tokBtn('Numer strony', '{n}'), tokBtn('Liczba stron', '{N}'), tokBtn('Data', '{data}'),
    h('button', { type: 'button', class: 'bt sm', onclick: () => { ft.forEach(i => i.value = ''); ft[1].value = '{n}'; } }, 'Numer na środku dołu'),
    h('button', { type: 'button', class: 'bt sm', onclick: () => { ft.forEach(i => i.value = ''); ft[1].value = 'Strona {n} z {N}'; } }, '„Strona X z Y”'));
  dialog({
    title: 'Nagłówek i stopka', width: '640px', body: [h('div', { class: 'hfopts' }, lFirst, lEven, lLast), sel, row('Nagłówek', hd), row('Stopka', ft), quick],
    onOk() {
      store();
      VK.forEach(k => { S['hdr' + k] = work.h[k]; S['ftr' + k] = work.f[k]; });
      S.diffFirst = cFirst.checked; S.oddEven = cEven.checked; S.diffLast = cLast.checked;
      onDocChanged(true); schedulePaginate(true);
    }
  });
}
function marginsDialog() {
  const mk = v => h('input', { type: 'number', step: '0.1', min: 0, value: (v / CM).toFixed(2) });
  const t = mk(W.set.mt), b = mk(W.set.mb), l = mk(W.set.ml), r = mk(W.set.mr);
  dialog({
    title: 'Marginesy (cm)', body: h('div', { class: 'grid2' }, field('Górny', t), field('Dolny', b), field('Lewy', l), field('Prawy', r)), ok: 'Zastosuj', onOk() {
      const v = x => clamp(Math.round(parseFloat(x.value) * CM) || 0, 0, 400);
      W.set.mt = v(t); W.set.mb = v(b); W.set.ml = v(l); W.set.mr = v(r);
      applySettings(); onDocChanged(true);
    }
  });
}
function paragraphDialog() {
  const bl = selectedBlocks()[0], cs = bl ? getComputedStyle(bl) : null;
  const num = (v, st = '0.1') => h('input', { type: 'number', step: st, value: v });
  const left = num(cs ? (parseFloat(cs.marginLeft) / CM).toFixed(2) : 0), first = num(cs ? (parseFloat(cs.textIndent) / CM).toFixed(2) : 0);
  const bef = num(cs ? Math.round(parseFloat(cs.marginTop) * 0.75) : 0, '1'), aft = num(cs ? Math.round(parseFloat(cs.marginBottom) * 0.75) : 8, '1');
  const lh = h('select', {}, ['1', '1.08', '1.15', '1.5', '2', '2.5', '3'].map(v => h('option', { value: v }, v)));
  const cl = bl && bl.style.lineHeight ? bl.style.lineHeight : '1.08'; lh.value = ['1', '1.08', '1.15', '1.5', '2', '2.5', '3'].includes(cl) ? cl : '1.08';
  dialog({
    title: 'Akapit', body: h('div', { class: 'grid2' }, field('Wcięcie z lewej (cm)', left), field('Pierwszy wiersz (cm)', first), field('Odstęp przed (pt)', bef), field('Odstęp po (pt)', aft), field('Interlinia', lh)),
    onOk() {
      mutate(() => selectedBlocks().forEach(b => {
        b.style.marginLeft = (+left.value || 0) + 'cm'; b.style.textIndent = (+first.value || 0) + 'cm';
        b.style.marginTop = (+bef.value || 0) + 'pt'; b.style.marginBottom = (+aft.value || 0) + 'pt'; b.style.lineHeight = lh.value;
      }));
    }
  });
}
function findToggle(show, replace) {
  const bar = $('#findBar');
  bar.hidden = !show;
  $('#replRow').hidden = !replace;
  if (show) {
    const s = getSelection().toString();
    if (s && s.length < 80 && !/\n/.test(s)) { $('#findIn').value = s; Find.q = s; }
    setTimeout(() => $('#findIn').focus(), 30);
    Find.search();
  } else Find.clear();
}

/* ---------- wstążka ---------- */
function btn(o) {
  const b = h('button', { type: 'button', class: 'btn ' + (o.cls || ''), title: o.title || o.label || '', 'data-state': o.state || null, id: o.id || null, 'data-dd': o.dd ? '1' : null },
    o.icon ? h('span', { class: 'ico', html: o.icon.startsWith('<') ? o.icon : icon(o.icon) }) : null,
    o.label ? h('span', { class: 'lbl', html: o.label }) : null);
  b.addEventListener('pointerdown', e => e.preventDefault());
  b.addEventListener('click', e => { e.preventDefault(); if (!o.dd) closePopup(); o.onClick && o.onClick(b, e); });
  return b;
}
const dd = (o, build) => btn({ ...o, dd: true, onClick: b => openPopup(b, build()) });
const group = (name, ...kids) => h('div', { class: 'grp' }, h('div', { class: 'grp-body' }, kids), h('div', { class: 'grp-name' }, name));
const row = (...k) => h('div', { class: 'row' }, k);
const stack = (...k) => h('div', { class: 'stack' }, k);
const sep = () => h('span', { class: 'vsep' });

function colorBtn(o) {
  let cur = o.def;
  const bar = h('i', { class: 'cbar', style: { background: cur } });
  const main = btn({ title: o.title, cls: 'sm colmain', icon: o.glyph, onClick: () => o.apply(cur) });
  main.append(bar);
  const arrow = btn({ title: o.title + ' – wybierz kolor', cls: 'sm arrow', label: '▾', dd: true, onClick: b => openPopup(b, palette(c => { if (c) { cur = c; bar.style.background = c; } o.apply(c); }, o.none)) });
  return h('div', { class: 'split' }, main, arrow);
}

function homeTab() {
  const fontSel = h('select', { id: 'fontSel', class: 'fontsel', title: 'Czcionka' }, FONTS.map(f => h('option', { value: f, style: { fontFamily: f } }, f)));
  fontSel.addEventListener('change', () => { setFontName(fontSel.value); focusEditor(); });
  const sizeInp = h('input', { id: 'sizeInp', class: 'sizeinp', type: 'text', inputmode: 'decimal', title: 'Rozmiar czcionki', value: '11' });
  sizeInp.addEventListener('change', () => { setFontSize(sizeInp.value.replace(',', '.')); focusEditor(); });
  sizeInp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); sizeInp.dispatchEvent(new Event('change')); } });
  const sizeDD = btn({ cls: 'sm arrow', label: '▾', title: 'Rozmiary', dd: true, onClick: b => openPopup(b, menu(SIZES.map(s => ({ label: String(s), fn: () => setFontSize(s) })))) });
  const gallery = h('div', { class: 'gallery' }, STYLES.map(s => {
    const b = h('button', { type: 'button', class: 'sty st-prev-' + s.id, 'data-style': s.id, title: s.name }, h('span', {}, s.name));
    b.addEventListener('pointerdown', e => e.preventDefault());
    b.addEventListener('click', () => applyStyle(s.id));
    return b;
  }));
  return [
    group('Schowek',
      btn({ icon: 'paste', label: 'Wklej', cls: 'big', onClick: clipPaste }),
      stack(btn({ icon: 'cut', label: 'Wytnij', cls: 'sm wide', onClick: clipCut }), btn({ icon: 'copy', label: 'Kopiuj', cls: 'sm wide', onClick: clipCopy }), btn({ icon: 'painter', label: 'Malarz', cls: 'sm wide', id: 'btnPainter', onClick: startPainter, title: 'Malarz formatów' }))),
    group('Czcionka',
      stack(
        row(fontSel, sizeInp, sizeDD, btn({ label: 'A▲', cls: 'sm', title: 'Zwiększ czcionkę', onClick: () => stepFontSize(1) }), btn({ label: 'A▼', cls: 'sm', title: 'Zmniejsz czcionkę', onClick: () => stepFontSize(-1) }),
          btn({ label: 'Aa', cls: 'sm', title: 'Zmień wielkość liter', dd: true, onClick: b => openPopup(b, menu([{ label: 'Wielkie litery', fn: () => changeCase('upper') }, { label: 'małe litery', fn: () => changeCase('lower') }, { label: 'Każdy Wyraz Wielką', fn: () => changeCase('title') }, { label: 'Pierwsze zdania wielką.', fn: () => changeCase('sentence') }])) }),
          btn({ icon: 'clear', cls: 'sm', title: 'Wyczyść formatowanie', onClick: clearFormatting })),
        row(btn({ label: '<b>B</b>', cls: 'sm', state: 'bold', title: 'Pogrubienie (Ctrl+B)', onClick: () => fmt('bold') }),
          btn({ label: '<i>I</i>', cls: 'sm', state: 'italic', title: 'Kursywa (Ctrl+I)', onClick: () => fmt('italic') }),
          btn({ label: '<u>U</u>', cls: 'sm', state: 'underline', title: 'Podkreślenie (Ctrl+U)', onClick: () => fmt('underline') }),
          btn({ label: '<s>S</s>', cls: 'sm', state: 'strikeThrough', title: 'Przekreślenie', onClick: () => fmt('strikeThrough') }),
          btn({ label: 'x<sub>2</sub>', cls: 'sm', state: 'subscript', title: 'Indeks dolny', onClick: () => fmt('subscript') }),
          btn({ label: 'x<sup>2</sup>', cls: 'sm', state: 'superscript', title: 'Indeks górny', onClick: () => fmt('superscript') }),
          sep(),
          colorBtn({ glyph: '<b class="gl">A</b>', title: 'Kolor czcionki', def: '#c00000', none: 'Automatyczny (czarny)', apply: setTextColor }),
          colorBtn({ glyph: '<b class="gl hl">ab</b>', title: 'Kolor wyróżnienia', def: '#ffff00', none: 'Brak koloru', apply: setHighlight })))),
    group('Akapit',
      stack(
        row(btn({ icon: 'bullets', cls: 'sm', state: 'insertUnorderedList', title: 'Lista punktowana', onClick: () => toggleList(false) }),
          btn({ cls: 'sm arrow', label: '▾', dd: true, title: 'Styl punktora', onClick: b => openPopup(b, menu([{ label: '● Kółko', fn: () => setListType('disc') }, { label: '○ Okrąg', fn: () => setListType('circle') }, { label: '■ Kwadrat', fn: () => setListType('square') }])) }),
          btn({ icon: 'numbers', cls: 'sm', state: 'insertOrderedList', title: 'Lista numerowana', onClick: () => toggleList(true) }),
          btn({ cls: 'sm arrow', label: '▾', dd: true, title: 'Styl numeracji', onClick: b => openPopup(b, menu([{ label: '1. 2. 3.', fn: () => setListType('decimal') }, { label: 'a. b. c.', fn: () => setListType('lower-alpha') }, { label: 'A. B. C.', fn: () => setListType('upper-alpha') }, { label: 'i. ii. iii.', fn: () => setListType('lower-roman') }, { label: 'I. II. III.', fn: () => setListType('upper-roman') }])) }),
          btn({ icon: 'outdent', cls: 'sm', title: 'Zmniejsz wcięcie', onClick: () => changeIndent(-1) }), btn({ icon: 'indent', cls: 'sm', title: 'Zwiększ wcięcie', onClick: () => changeIndent(1) }),
          btn({ icon: 'linesp', cls: 'sm', title: 'Interlinia', dd: true, onClick: b => openPopup(b, menu([...['1.0', '1.08', '1.15', '1.5', '2.0', '2.5', '3.0'].map(v => ({ label: v, fn: () => setLineHeight(v) })), '-', { label: 'Opcje akapitu…', fn: paragraphDialog }])) }),
          btn({ icon: 'marks', cls: 'sm', id: 'btnMarks', title: 'Pokaż znaki formatowania (¶)', onClick: toggleMarks })),
        row(btn({ icon: 'left', cls: 'sm', state: 'justifyLeft', title: 'Do lewej (Ctrl+L)', onClick: () => align('left') }), btn({ icon: 'center', cls: 'sm', state: 'justifyCenter', title: 'Wyśrodkuj (Ctrl+E)', onClick: () => align('center') }),
          btn({ icon: 'right', cls: 'sm', state: 'justifyRight', title: 'Do prawej (Ctrl+R)', onClick: () => align('right') }), btn({ icon: 'justify', cls: 'sm', state: 'justifyFull', title: 'Wyjustuj (Ctrl+J)', onClick: () => align('justify') })))),
    group('Style', gallery),
    group('Edytowanie',
      stack(btn({ icon: 'search', label: 'Znajdź', cls: 'sm wide', onClick: () => findToggle(true, false) }), btn({ icon: 'replace', label: 'Zamień', cls: 'sm wide', onClick: () => findToggle(true, true) }), btn({ icon: 'selall', label: 'Zaznacz', cls: 'sm wide', onClick: () => { focusEditor(); document.execCommand('selectAll'); } }))),
  ];
}

function tablePicker() {
  const label = h('div', { class: 'tplabel' }, 'Wybierz rozmiar tabeli');
  const grid = h('div', { class: 'tpgrid' });
  const cells = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 10; c++) {
    const d = h('i', { 'data-r': r + 1, 'data-c': c + 1 }); cells.push(d); grid.append(d);
  }
  const hl = (R, C) => { cells.forEach(d => d.classList.toggle('on', +d.dataset.r <= R && +d.dataset.c <= C)); label.textContent = `${C} × ${R}`; };
  grid.addEventListener('pointermove', e => { const d = e.target.closest('i'); if (d) hl(+d.dataset.r, +d.dataset.c); });
  grid.addEventListener('click', e => { const d = e.target.closest('i'); if (d) { closePopup(); insertTable(+d.dataset.r, +d.dataset.c); } });
  grid.addEventListener('pointerdown', e => e.preventDefault());
  return h('div', { class: 'tpick' }, label, grid, h('button', { type: 'button', class: 'mi', onpointerdown: e => e.preventDefault(), onclick: () => { closePopup(); tableDialog(); } }, 'Wstaw tabelę…'));
}

function insertTab() {
  return [
    group('Strony', btn({ icon: 'pagebreak', label: 'Podział strony', cls: 'big', onClick: insertPageBreak })),
    group('Tabele',
      dd({ icon: 'table', label: 'Tabela', cls: 'big' }, tablePicker),
      btn({ icon: 'table', label: 'Z Rachmistrza\n(.xlsx/.csv)', cls: 'big rachmistrz-accent', title: 'Wstaw tabelę z pliku Rachmistrza / Excela', onClick: () => $('#fileSheet').click() })),
    group('Ilustracje', btn({ icon: 'image', label: 'Obraz', cls: 'big', onClick: () => $('#fileImg').click() }), btn({ icon: 'camera', label: 'Aparat', cls: 'big', onClick: () => $('#fileCam').click() })),
    group('Linki', btn({ icon: 'link', label: 'Link', cls: 'big', onClick: () => linkDialog() })),
    group('Nagłówek i stopka', btn({ icon: 'hf', label: 'Nagłówek i stopka', cls: 'big', onClick: headerFooterDialog }),
      dd({ icon: 'doc', label: 'Numer strony', cls: 'big' }, () => menu([
        { label: 'Na dole – po lewej', fn: () => setPageNum(0) }, { label: 'Na dole – środek', fn: () => setPageNum(1) }, { label: 'Na dole – po prawej', fn: () => setPageNum(2) }, '-',
        { label: 'Usuń numery stron', fn: () => setPageNum(-1) }]))),
    group('Tekst',
      dd({ icon: 'toc', label: 'Spis treści', cls: 'big' }, () => menu([{ label: 'Wstaw spis treści', fn: insertToc }, { label: 'Aktualizuj spis treści', fn: updateToc }])),
      dd({ icon: 'date', label: 'Data i godzina', cls: 'big' }, () => menu([
        { label: 'Data – aktualizowana codziennie (Alt+Shift+D)', fn: () => insertDateField('long') },
        { label: 'Data krótka – aktualizowana (np. 02.12.2026)', fn: () => insertDateField('short') },
        { label: 'Godzina – aktualizowana', fn: () => insertDateField('time') }, '-',
        { label: 'Data i godzina – stała (bez aktualizacji)', fn: insertDate }]))),
    group('Symbole', btn({ icon: 'omega', label: 'Symbol', cls: 'big', onClick: symbolDialog }), btn({ icon: 'hr', label: 'Linia pozioma', cls: 'big', onClick: insertHR })),
  ];
}
function setPageNum(slot) {
  const S = W.set;
  const keys = ['ftr', 'ftrF', 'ftrE', 'ftrL'];
  const active = k => k === 'ftr' || (k === 'ftrF' && S.diffFirst) || (k === 'ftrE' && S.oddEven) || (k === 'ftrL' && S.diffLast);
  keys.forEach(k => {
    S[k] = S[k].map(s => s.replace(/\{n\}/g, '').replace(/\{N\}/g, ''));
    if (slot >= 0 && active(k)) S[k][slot] = (S[k][slot] + '{n}').trim();
  });
  onDocChanged(true); schedulePaginate(true);
}

function layoutTab() {
  const num = (id, title, apply, step = '0.1') => {
    const i = h('input', { type: 'number', step, id, class: 'numin', title });
    i.addEventListener('change', () => { apply(parseFloat(i.value) || 0); });
    i.addEventListener('focus', () => { });
    return i;
  };
  const sizeMenu = () => menu(Object.keys(PAGE_SIZES).map(k => ({ label: `${k}  (${(PAGE_SIZES[k][0] / CM * 10).toFixed(0)} × ${(PAGE_SIZES[k][1] / CM * 10).toFixed(0)} mm)`, on: W.set.size === k, fn: () => { W.set.size = k; applySettings(); onDocChanged(true); } })));
  const marg = (v, name) => ({ label: name, hint: `${v} cm`, fn: () => { const p = v * CM; Object.assign(W.set, { mt: p, mb: p, ml: p, mr: p }); applySettings(); onDocChanged(true); } });
  return [
    group('Ustawienia strony',
      dd({ icon: 'margins', label: 'Marginesy', cls: 'big' }, () => menu([marg(2.54, 'Normalny'), marg(1.27, 'Wąski'), marg(1.9, 'Umiarkowany'), marg(5.08, 'Szeroki'), '-', { label: 'Niestandardowe…', fn: marginsDialog }])),
      dd({ icon: 'portrait', label: 'Orientacja', cls: 'big' }, () => menu([{ label: 'Pionowa', icon: 'portrait', on: W.set.orient === 'portrait', fn: () => { W.set.orient = 'portrait'; applySettings(); onDocChanged(true); } }, { label: 'Pozioma', icon: 'landscape', on: W.set.orient === 'landscape', fn: () => { W.set.orient = 'landscape'; applySettings(); onDocChanged(true); } }])),
      dd({ icon: 'size', label: 'Rozmiar', cls: 'big' }, sizeMenu)),
    group('Akapit',
      stack(row(h('label', { class: 'lab' }, 'Wcięcie z lewej'), num('inLeft', 'Wcięcie z lewej (cm)', v => setIndent('left', v))), row(h('label', { class: 'lab' }, 'Pierwszy wiersz'), num('inFirst', 'Wcięcie pierwszego wiersza (cm)', v => setIndent('first', v)))),
      stack(row(h('label', { class: 'lab' }, 'Odstęp przed'), num('inBefore', 'Odstęp przed (pt)', v => setSpacing('before', v), '1')), row(h('label', { class: 'lab' }, 'Odstęp po'), num('inAfter', 'Odstęp po (pt)', v => setSpacing('after', v), '1'))),
      btn({ icon: 'linesp', label: 'Opcje akapitu', cls: 'big', onClick: paragraphDialog })),
    group('Strona', btn({ icon: 'hf', label: 'Nagłówek i stopka', cls: 'big', onClick: headerFooterDialog }), btn({ icon: 'pagebreak', label: 'Podział strony', cls: 'big', onClick: insertPageBreak })),
  ];
}

function viewTab() {
  return [
    group('Widok',
      btn({ icon: 'nav', label: 'Nawigacja', cls: 'big', id: 'btnNav', onClick: toggleNav }),
      btn({ icon: 'ruler', label: 'Linijka', cls: 'big on', id: 'btnRuler', onClick: toggleRuler }),
      btn({ icon: 'marks', label: 'Znaki ¶', cls: 'big', id: 'btnMarks2', onClick: toggleMarks }),
      btn({ icon: 'moon', label: 'Tryb ciemny', cls: 'big', id: 'btnDark', onClick: toggleDark })),
    group('Powiększenie',
      btn({ icon: 'zoomout', label: 'Pomniejsz', cls: 'big', onClick: () => setZoom(W.scale - 0.1) }),
      btn({ icon: 'zoomin', label: 'Powiększ', cls: 'big', onClick: () => setZoom(W.scale + 0.1) }),
      btn({ label: '100%', cls: 'big txt', onClick: () => setZoom(1) }),
      btn({ icon: 'fitw', label: 'Szerokość strony', cls: 'big', onClick: fitWidth }),
      btn({ icon: 'size', label: 'Cała strona', cls: 'big', onClick: fitPage })),
    group('Język', dd({ icon: 'lang', label: 'Język', cls: 'big' }, () => menu([{ label: 'Polski', on: W.set.lang === 'pl', fn: () => { W.set.lang = 'pl'; applySettings(); } }, { label: 'English', on: W.set.lang === 'en', fn: () => { W.set.lang = 'en'; applySettings(); } }]))),
  ];
}
function tableTab() {
  return [
    group('Wiersze i kolumny',
      btn({ icon: 'rowA', label: 'Wiersz nad', cls: 'big', onClick: () => tableAddRow(false) }), btn({ icon: 'rowB', label: 'Wiersz pod', cls: 'big', onClick: () => tableAddRow(true) }),
      btn({ icon: 'colL', label: 'Kolumna z lewej', cls: 'big', onClick: () => tableAddCol(false) }), btn({ icon: 'colR', label: 'Kolumna z prawej', cls: 'big', onClick: () => tableAddCol(true) }),
      btn({ icon: 'delRow', label: 'Usuń wiersz', cls: 'big', onClick: tableDelRow }), btn({ icon: 'delCol', label: 'Usuń kolumnę', cls: 'big', onClick: tableDelCol })),
    group('Scalanie', btn({ icon: 'merge', label: 'Scal komórki', cls: 'big', onClick: tableMerge }), btn({ icon: 'split', label: 'Podziel komórkę', cls: 'big', onClick: tableSplit })),
    group('Wygląd',
      dd({ icon: 'bucket', label: 'Cieniowanie', cls: 'big' }, () => palette(tableShade, 'Brak cieniowania')),
      dd({ icon: 'border', label: 'Obramowanie', cls: 'big' }, () => menu([{ label: 'Wszystkie krawędzie', fn: () => tableBorders(true) }, { label: 'Bez obramowania', fn: () => tableBorders(false) }])),
      dd({ icon: 'valign', label: 'Wyrównanie', cls: 'big' }, () => menu([{ label: 'Do góry', fn: () => tableVAlign('top') }, { label: 'Do środka', fn: () => tableVAlign('middle') }, { label: 'Do dołu', fn: () => tableVAlign('bottom') }]))),
    group('Rozmiar', btn({ icon: 'eq', label: 'Równe kolumny', cls: 'big', onClick: tableEqualCols }), btn({ icon: 'fitw', label: 'Pełna szerokość', cls: 'big', onClick: tableFitPage }), btn({ icon: 'trash', label: 'Usuń tabelę', cls: 'big', onClick: tableDelete })),
    group('Rachmistrz', btn({ icon: 'table', label: 'Edytuj w\nRachmistrzu', cls: 'big rachmistrz-accent', title: 'Wyślij tę tabelę do Rachmistrza (formuły, sortowanie, wykresy)', onClick: sendCurrentTableToRachmistrz })),
  ];
}
function imageTab() {
  return [
    group('Rozmiar', ...[25, 50, 75, 100].map(p => btn({ label: p + '%', cls: 'big txt', title: `Szerokość ${p}% tekstu`, onClick: () => setImageWidth(p) })),
      btn({ icon: 'zoomout', label: 'Mniejszy', cls: 'big', onClick: () => nudgeImage(0.85) }), btn({ icon: 'zoomin', label: 'Większy', cls: 'big', onClick: () => nudgeImage(1.15) })),
    group('Układ',
      btn({ icon: 'wrapI', label: 'W tekście', cls: 'big', onClick: () => setImageWrap('inline') }), btn({ icon: 'wrapL', label: 'Z lewej', cls: 'big', onClick: () => setImageWrap('left') }),
      btn({ icon: 'wrapC', label: 'Środek', cls: 'big', onClick: () => setImageWrap('center') }), btn({ icon: 'wrapR', label: 'Z prawej', cls: 'big', onClick: () => setImageWrap('right') })),
    group('Obraz', btn({ icon: 'trash', label: 'Usuń obraz', cls: 'big', onClick: deleteImage })),
  ];
}

function buildRibbon() {
  const tabsEl = $('#tabs'), rib = $('#ribbon');
  const defs = [['home', 'Narzędzia główne', homeTab], ['insert', 'Wstawianie', insertTab], ['layout', 'Układ', layoutTab], ['view', 'Widok', viewTab], ['table', 'Tabela', tableTab, true], ['image', 'Obraz', imageTab, true]];
  defs.forEach(([id, name, fn, ctxual]) => {
    const t = h('button', { type: 'button', class: 'tab' + (ctxual ? ' ctx' : ''), 'data-tab': id, hidden: !!ctxual, onclick: () => showTab(id) }, name);
    t.addEventListener('pointerdown', e => e.preventDefault());
    tabsEl.append(t);
    rib.append(h('div', { class: 'pane', 'data-pane': id, hidden: id !== 'home' }, fn()));
  });
}
function showTab(id) {
  W.tab = id;
  $$('#tabs .tab').forEach(t => t.classList.toggle('active', t.dataset.tab === id));
  $$('#ribbon .pane').forEach(p => p.hidden = p.dataset.pane !== id);
  closePopup();
}

/* ---------- przełączniki widoku ---------- */
function toggleMarks() { W.showMarks = !W.showMarks; W.editor.classList.toggle('marks', W.showMarks); $$('#btnMarks,#btnMarks2').forEach(b => b.classList.toggle('on', W.showMarks)); schedulePaginate(true); }
function toggleDark() { W.dark = !W.dark; document.documentElement.dataset.theme = W.dark ? 'dark' : 'light'; $('#btnDark') && $('#btnDark').classList.toggle('on', W.dark); try { localStorage.setItem('pisarz.dark', W.dark ? '1' : '0'); } catch (e) { /* */ } }
function toggleNav() { const p = $('#navPane'); p.hidden = !p.hidden; $('#btnNav').classList.toggle('on', !p.hidden); buildNav(); setTimeout(() => { if (!W.userZoomed) fitWidth(); else applyZoom(); }, 0); }
function toggleRuler() {
  const r = $('#ruler'), vr = $('#vruler');
  const show = r.hidden;
  r.hidden = !show;
  if (vr) vr.hidden = !show;
  $('#btnRuler').classList.toggle('on', show);
  if (show) renderRuler();
}
function buildNav() {
  const p = $('#navList'); if (!p || $('#navPane').hidden) return;
  p.innerHTML = '';
  const hs = $$('h1,h2,h3', W.editor).filter(x => x.textContent.trim());
  if (!hs.length) p.append(h('p', { class: 'muted' }, 'Dodaj nagłówki (styl Nagłówek 1–3), a pojawią się tutaj.'));
  hs.forEach(x => p.append(h('button', { type: 'button', class: 'nv nv' + x.tagName[1], onclick: () => { x.scrollIntoView({ block: 'start', behavior: 'smooth' }); const r = document.createRange(); r.selectNodeContents(x); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } }, x.textContent.replace(/​/g, ''))));
}

/* ---------- stan przycisków i pasek stanu ---------- */
function refreshState() {
  if (W.refQ) return;
  W.refQ = true;
  requestAnimationFrame(() => { W.refQ = false; doRefresh(); });
}
function doRefresh() {
  const s = getSelection();
  const inE = s.rangeCount > 0 && inEditor(s.anchorNode);
  $$('[data-state]').forEach(b => { let on = false; if (inE) { try { on = document.queryCommandState(b.dataset.state); } catch (e) { /* */ } } b.classList.toggle('on', on); });
  if (inE && s.focusNode) {
    const e = s.focusNode.nodeType === 1 ? s.focusNode : s.focusNode.parentElement;
    if (e) {
      const cs = getComputedStyle(e);
      const f = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
      const fs = $('#fontSel'); if (fs && document.activeElement !== fs) { if (![...fs.options].some(o => o.value === f)) fs.append(h('option', { value: f }, f)); fs.value = f; }
      const si = $('#sizeInp'); if (si && document.activeElement !== si) si.value = String(Math.round(parseFloat(cs.fontSize) * 0.75 * 2) / 2).replace('.', ',') && String(Math.round(parseFloat(cs.fontSize) * 0.75 * 2) / 2);
      const bl = selectedBlocks()[0];
      $$('.sty').forEach(b => b.classList.toggle('on', bl && b.dataset.style === blockStyleId(bl)));
      if (bl) {
        const c2 = getComputedStyle(bl);
        const setv = (id, v) => { const i = $('#' + id); if (i && document.activeElement !== i) i.value = v; };
        setv('inLeft', (parseFloat(c2.marginLeft) / CM).toFixed(1)); setv('inFirst', (parseFloat(c2.textIndent) / CM).toFixed(1));
        setv('inBefore', Math.round(parseFloat(c2.marginTop) * 0.75)); setv('inAfter', Math.round(parseFloat(c2.marginBottom) * 0.75));
      }
    }
  }
  const inTbl = !!(inE && curCell());
  const tt = $('.tab[data-tab="table"]'), it = $('.tab[data-tab="image"]');
  tt.hidden = !inTbl; it.hidden = !W.selImg;
  if (tt.hidden && W.tab === 'table') showTab('home');
  if (it.hidden && W.tab === 'image') showTab('home');
  updateStatus();
}
function caretPage() {
  const s = getSelection(), P = W.ph + GAP;
  if (s.rangeCount && inEditor(s.anchorNode)) {
    const r = s.getRangeAt(0).cloneRange(); r.collapse(false);
    let rect = r.getClientRects()[0];
    if (!rect || !rect.height) { const e = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement; rect = e.getBoundingClientRect(); }
    const y = (rect.top - W.editor.getBoundingClientRect().top) / W.scale;
    return clamp(Math.floor((y + 1) / P) + 1, 1, W.pages);
  }
  const sc = $('#scroller').getBoundingClientRect(), pr = W.paper.getBoundingClientRect();
  return clamp(Math.floor((((sc.top + sc.height / 3) - pr.top) / W.scale - W.set.mt) / P) + 1, 1, W.pages);
}
function updateStatus() {
  if (W.stQ) return; W.stQ = true;
  setTimeout(() => {
    W.stQ = false;
    const txt = W.editor.innerText.replace(/​/g, '');
    const words = (txt.match(/\S+/g) || []).length;
    const sel = getSelection().toString().replace(/​/g, '');
    const sw = (sel.match(/\S+/g) || []).length;
    $('#stPage').textContent = `Strona ${caretPage()} z ${W.pages}`;
    $('#stWords').textContent = sw ? `Słowa: ${sw} z ${words}` : `Słowa: ${words}`;
    $('#stChars').textContent = `Znaki: ${txt.replace(/\n/g, '').length}`;
  }, 60);
}

/* ---------- zapis lokalny (IndexedDB) ---------- */
const DB = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      try {
        const rq = indexedDB.open('pisarz', 1);
        rq.onupgradeneeded = () => rq.result.createObjectStore('docs', { keyPath: 'id' });
        rq.onsuccess = () => { this.db = rq.result; res(); };
        rq.onerror = () => rej(rq.error);
      } catch (e) { rej(e); }
    });
  },
  req(mode, fn) { return new Promise((res, rej) => { const st = this.db.transaction('docs', mode).objectStore('docs'); const r = fn(st); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  put(d) { return this.req('readwrite', s => s.put(d)); },
  get(id) { return this.req('readonly', s => s.get(id)); },
  all() { return this.req('readonly', s => s.getAll()); },
  del(id) { return this.req('readwrite', s => s.delete(id)); },
};
function currentDocRecord() {
  return { id: W.doc.id, title: W.doc.title, created: W.doc.created, updated: Date.now(), html: cleanHTML(), set: JSON.parse(JSON.stringify(W.set)) };
}
async function saveNow(manual) {
  if (!W.doc.id) return;
  Hist.commit();
  try { await DB.put(currentDocRecord()); W.dirty = false; $('#saveState').textContent = 'Zapisano'; try { localStorage.setItem('pisarz.last', W.doc.id); } catch (e) { /* */ } if (manual) toast('Zapisano w aplikacji'); }
  catch (e) { $('#saveState').textContent = 'Błąd zapisu'; if (manual) toast('Nie udało się zapisać: ' + e.message); }
}
function scheduleSave() { $('#saveState').textContent = 'Niezapisane zmiany…'; clearTimeout(W.saveTimer); W.saveTimer = setTimeout(() => saveNow(false), 1500); }

function loadDocument(d) {
  W.doc = { id: d.id, title: d.title || 'Dokument', created: d.created || Date.now() };
  W.set = Object.assign(defaultSettings(), d.set || {});
  normalizeHF(W.set);
  W.editor.innerHTML = d.html || '<p><br></p>';
  refreshDateFields();
  $$('.page-break', W.editor).forEach(b => b.setAttribute('contenteditable', 'false'));
  const lastEl = W.editor.lastElementChild;
  if (!lastEl || /^(TABLE|UL|OL|HR)$/.test(lastEl.tagName) || lastEl.classList.contains('page-break')) W.editor.insertAdjacentHTML('beforeend', '<p><br></p>');
  selectImage(null);
  $('#docTitle').value = W.doc.title;
  document.title = W.doc.title + ' – Pisarz';
  applySettings();
  Hist.init();
  buildNav();
  schedulePaginate(true);
  setTimeout(() => { fitWidth(); W.editor.scrollIntoView && ($('#scroller').scrollTop = 0); }, 60);
  try { localStorage.setItem('pisarz.last', W.doc.id); } catch (e) { /* */ }
}
function newDocument() {
  const d = { id: 'd' + Date.now(), title: 'Dokument1', created: Date.now(), html: '<p><br></p>', set: defaultSettings() };
  loadDocument(d); saveNow(false);
  setTimeout(() => { W.editor.focus(); }, 80);
}

/* ---------- import / eksport plików ---------- */
async function openFileObj(file) {
  const name = file.name || 'Dokument';
  const ext = (name.split('.').pop() || '').toLowerCase();
  const base = name.replace(/\.[^.]+$/, '');
  try {
    let html, set = defaultSettings();
    if (ext === 'docx') { const r = await importDocx(await file.arrayBuffer()); html = r.html; set = r.set; }
    else if (ext === 'pdf') { const r = await importPdf(await file.arrayBuffer(), name); if (!r) return; html = r.html; set = r.set; }
    else if (ext === 'xlsx' || ext === 'csv' || ext === 'tsv') { html = sanitizeHTML(await spreadsheetToHtml(file)); }
    else if (ext === 'html' || ext === 'htm') html = sanitizeHTML(await file.text());
    else if (ext === 'doc') { toast('Starszy format .doc nie jest obsługiwany – zapisz plik jako .docx'); return; }
    else html = (await file.text()).split(/\r?\n/).map(l => '<p>' + (escHtml(l) || '<br>') + '</p>').join('');
    loadDocument({ id: 'd' + Date.now(), title: base, created: Date.now(), html, set });
    saveNow(false);
    toast('Otwarto: ' + name);
  } catch (e) { console.error(e); toast('Nie udało się otworzyć pliku: ' + e.message, 4000); }
}
const safeName = () => (W.doc.title || 'Dokument').replace(/[\\/:*?"<>|]+/g, '_').trim() || 'Dokument';
async function exportAsDocx() { try { toast('Tworzę plik .docx…'); await saveFile(await exportDocx(), safeName() + '.docx'); } catch (e) { console.error(e); toast('Błąd eksportu: ' + e.message, 4000); } }
function exportAsHtml() {
  Hist.commit();
  const css = 'body{font:11pt Calibri,Arial,sans-serif;max-width:800px;margin:2em auto;line-height:1.35}table{border-collapse:collapse}td{border:1px solid #000;padding:4px 7px}.nb td{border-color:transparent}img{max-width:100%}.page-break{border-top:1px dashed #999;margin:1em 0}';
  const html = `<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>${escHtml(W.doc.title)}</title><style>${css}</style></head><body>${cleanHTML()}</body></html>`;
  saveFile(new Blob([html], { type: 'text/html' }), safeName() + '.html');
}
function exportAsTxt() { saveFile(new Blob([W.editor.innerText.replace(/​/g, '')], { type: 'text/plain' }), safeName() + '.txt'); }
function cssContentFor(str) {
  if (!str) return '""';
  return str.split(/(\{n\}|\{N\}|\{data\})/).filter(Boolean).map(p => p === '{n}' ? 'counter(page)' : p === '{N}' ? 'counter(pages)' : p === '{data}' ? JSON.stringify(new Date().toLocaleDateString('pl-PL')) : JSON.stringify(p)).join(' ');
}
function printDoc() {
  Hist.commit();
  const s = W.set, root = $('#printRoot');
  root.innerHTML = cleanHTML();
  let st = $('#printStyle'); if (!st) { st = h('style', { id: 'printStyle' }); document.head.append(st); }
  const box = (pos, v, force) => v ? `@${pos}{content:${cssContentFor(v)};font:9pt Calibri,Arial,sans-serif;color:#555}` : force ? `@${pos}{content:""}` : '';
  const boxes = (hdr, ftr, force) => ['top-left', 'top-center', 'top-right'].map((p, i) => box(p, hdr[i], force)).join('') + ['bottom-left', 'bottom-center', 'bottom-right'].map((p, i) => box(p, ftr[i], force)).join('');
  // strona 1 jest „prawa” (:right), więc parzyste to :left; :first ma pierwszeństwo
  // (wariant „ostatnia strona” nie ma odpowiednika w CSS – w druku z aplikacji go pomijamy)
  st.textContent = `@page{size:${W.pw}px ${W.ph}px;margin:${s.mt}px ${s.mr}px ${s.mb}px ${s.ml}px;${boxes(s.hdr, s.ftr, false)}}`
    + (s.oddEven ? `@page :left{${boxes(s.hdrE, s.ftrE, true)}}` : '')
    + (s.diffFirst ? `@page :first{${boxes(s.hdrF, s.ftrF, true)}}` : '');
  closeBackstage();
  setTimeout(() => {
    if (window.AndroidPrint && window.AndroidPrint.print) window.AndroidPrint.print(safeName());
    else window.print();
  }, 150);
}

/* ---------- menu Plik ---------- */
function closeBackstage() { const ov = $('#overlay'); ov.classList.remove('backstage-on'); $$('.bs', ov).forEach(x => x.remove()); if (!ov.children.length) ov.hidden = true; }
async function openBackstage(page = 'home') {
  const ov = $('#overlay');
  $$('.bs', ov).forEach(x => x.remove());
  ov.hidden = false; ov.classList.add('backstage-on');
  const bs = h('div', { class: 'bs' });
  const content = h('div', { class: 'bs-main' });
  const nav = h('div', { class: 'bs-nav' });
  const items = [
    ['back', 'Wróć do dokumentu', closeBackstage],
    ['newdoc', 'Nowy', () => { closeBackstage(); newDocument(); }],
    ['open', 'Otwórz z urządzenia', () => { closeBackstage(); $('#fileOpen').click(); }],
    ['doc', 'Ostatnie dokumenty', () => show('recent')],
    ['save', 'Zapisz', () => { saveNow(true); }],
    ['download', 'Zapisz jako / Eksport', () => show('export')],
    ['print', 'Drukuj / PDF', printDoc],
    ['info', 'Informacje', () => show('info')],
  ];
  items.forEach(([ic, label, fn]) => nav.append(h('button', { type: 'button', class: 'bs-i', onclick: fn }, h('span', { html: icon(ic) }), label)));
  async function show(p) {
    content.innerHTML = '';
    if (p === 'recent') {
      content.append(h('h2', {}, 'Ostatnie dokumenty'));
      let docs = []; try { docs = (await DB.all()).sort((a, b) => b.updated - a.updated); } catch (e) { /* */ }
      if (!docs.length) content.append(h('p', { class: 'muted' }, 'Brak zapisanych dokumentów.'));
      docs.forEach(d => content.append(h('div', { class: 'rec' },
        h('button', { type: 'button', class: 'rec-main', onclick: () => { closeBackstage(); loadDocument(d); } }, h('b', {}, d.title), h('small', {}, new Date(d.updated).toLocaleString('pl-PL'))),
        h('button', { type: 'button', class: 'rec-del', title: 'Usuń', html: icon('trash'), onclick: async () => { if (confirm(`Usunąć „${d.title}”?`)) { await DB.del(d.id); if (d.id === W.doc.id) { closeBackstage(); newDocument(); } else show('recent'); } } }))));
    } else if (p === 'export') {
      content.append(h('h2', {}, 'Zapisz jako'),
        h('button', { type: 'button', class: 'big-act', onclick: exportAsDocx }, h('b', {}, 'Dokument Word (.docx)'), h('small', {}, 'Do otwarcia w Wordzie, LibreOffice, Dokumentach Google')),
        h('button', { type: 'button', class: 'big-act', onclick: printDoc }, h('b', {}, 'PDF'), h('small', {}, 'W oknie drukowania wybierz „Zapisz jako PDF”')),
        h('button', { type: 'button', class: 'big-act', onclick: exportAsHtml }, h('b', {}, 'Strona internetowa (.html)'), h('small', {}, 'Jeden plik HTML')),
        h('button', { type: 'button', class: 'big-act', onclick: exportAsTxt }, h('b', {}, 'Zwykły tekst (.txt)'), h('small', {}, 'Bez formatowania')));
    } else if (p === 'info') {
      const txt = W.editor.innerText.replace(/​/g, '');
      content.append(h('h2', {}, 'Informacje'),
        h('dl', { class: 'info' }, h('dt', {}, 'Nazwa'), h('dd', {}, W.doc.title), h('dt', {}, 'Strony'), h('dd', {}, String(W.pages)), h('dt', {}, 'Słowa'), h('dd', {}, String((txt.match(/\S+/g) || []).length)),
          h('dt', {}, 'Rozmiar papieru'), h('dd', {}, `${W.set.size}, ${W.set.orient === 'portrait' ? 'pionowo' : 'poziomo'}`), h('dt', {}, 'Przechowywanie'), h('dd', {}, 'Dokumenty zapisują się automatycznie w pamięci aplikacji.')),
        h('p', { class: 'muted' }, 'Pisarz – edytor dokumentów w stylu Worda na tablet. Nie jest produktem Microsoft.'));
    } else {
      content.append(h('h2', {}, 'Plik'), h('p', { class: 'muted' }, 'Wybierz opcję z lewej strony.'));
    }
  }
  bs.append(nav, content);
  ov.append(bs);
  show(page === 'home' ? 'recent' : page);
}
