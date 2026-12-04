'use strict';
/* ============================================================
   app.js: inicjalizacja, zdarzenia, skróty klawiszowe
   ============================================================ */

function onDocChanged(force) {
  W.dirty = true;
  if (force) Hist.commit(); else Hist.schedule();
  schedulePaginate(!!force);
  scheduleSave();
  clearTimeout(W.navT); W.navT = setTimeout(buildNav, 600);
  if (!$('#findBar').hidden && Find.q) { clearTimeout(W.findT); W.findT = setTimeout(() => Find.search(true), 400); }
  updateStatus();
  if (W.selImg) positionImgBox();
}

function buildChrome() {
  const q = $('#qat');
  const undo = btn({ icon: 'undo', cls: 'tbi', title: 'Cofnij (Ctrl+Z)', id: 'btnUndo', onClick: () => { focusEditor(); Hist.undo(); } });
  const redo = btn({ icon: 'redo', cls: 'tbi', title: 'Ponów (Ctrl+Y)', id: 'btnRedo', onClick: () => { focusEditor(); Hist.redo(); } });
  q.append(btn({ icon: 'save', cls: 'tbi', title: 'Zapisz (Ctrl+S)', onClick: () => saveNow(true) }), undo, redo);
  const r = $('#tbRight');
  const suiteBtn = h('button', { type: 'button', class: 'suite-pill', title: 'Przełącz do aplikacji Rachmistrz (arkusze kalkulacyjne)', onclick: openRachmistrzApp }, h('span', { class: 'dot' }), 'Rachmistrz');
  r.append(suiteBtn,
    btn({ icon: 'search', cls: 'tbi', title: 'Znajdź (Ctrl+F)', onClick: () => findToggle($('#findBar').hidden, false) }),
    btn({ icon: 'print', cls: 'tbi', title: 'Drukuj / PDF (Ctrl+P)', onClick: printDoc }));
  $('#btnFile').addEventListener('click', () => openBackstage('home'));

  const sb = $('#statusbar');
  sb.append(h('span', { id: 'stPage' }, 'Strona 1 z 1'), h('span', { id: 'stWords' }, 'Słowa: 0'), h('span', { id: 'stChars' }, 'Znaki: 0'), h('span', { class: 'grow' }),
    btn({ icon: 'zoomout', cls: 'tbi sbz', title: 'Pomniejsz', onClick: () => setZoom(W.scale - 0.1) }),
    h('input', { id: 'zoomSlider', type: 'range', min: 25, max: 300, value: 100, oninput: e => setZoom(e.target.value / 100) }),
    btn({ icon: 'zoomin', cls: 'tbi sbz', title: 'Powiększ', onClick: () => setZoom(W.scale + 0.1) }),
    h('button', { id: 'zoomLabel', type: 'button', class: 'zl', title: 'Dopasuj do szerokości', onclick: fitWidth }, '100%'));

  // pasek wyszukiwania
  $('#findIn').addEventListener('input', e => { Find.q = e.target.value; Find.cur = 0; Find.search(); if (Find.ranges.length) Find.show(); });
  $('#findIn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); Find.go(e.shiftKey ? -1 : 1); } if (e.key === 'Escape') findToggle(false); });
  $('#replIn').addEventListener('input', e => { Find.rep = e.target.value; });
  $('#findPrev').onclick = () => Find.go(-1); $('#findNext').onclick = () => Find.go(1);
  $('#findClose').onclick = () => findToggle(false);
  $('#replOne').onclick = () => Find.replaceOne(); $('#replAll').onclick = () => Find.replaceAll();
  $('#optCase').onchange = e => { Find.cs = e.target.checked; Find.search(); };
  $('#optWord').onchange = e => { Find.ww = e.target.checked; Find.search(); };
  $('#navClose').onclick = toggleNav;

  // tytuł dokumentu
  $('#docTitle').addEventListener('input', e => { W.doc.title = e.target.value || 'Dokument'; document.title = W.doc.title + ' – Pisarz'; scheduleSave(); });
  $('#docTitle').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); W.editor.focus(); } });

  // pliki
  $('#fileOpen').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) openFileObj(f); });
  $('#fileSheet') && $('#fileSheet').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) insertSpreadsheetFile(f); });
  const imgIn = e => { const fs = Array.from(e.target.files); e.target.value = ''; (async () => { for (const f of fs) await insertImageFile(f); })(); };
  $('#fileImg').addEventListener('change', imgIn); $('#fileCam').addEventListener('change', imgIn);
}

function nextCellFrom(td, dir) {
  const all = $$('td,th', td.closest('table')).filter(c => c.closest('table') === td.closest('table'));
  return all[all.indexOf(td) + dir] || null;
}

function bindEditor() {
  const E = W.editor;
  E.addEventListener('beforeinput', e => {
    if (e.inputType === 'historyUndo') { e.preventDefault(); Hist.undo(); }
    else if (e.inputType === 'historyRedo') { e.preventDefault(); Hist.redo(); }
  });
  E.addEventListener('input', () => { onDocChanged(false); refreshState(); });
  E.addEventListener('compositionstart', () => { W.composing = true; });
  E.addEventListener('compositionend', () => { W.composing = false; schedulePaginate(); });
  E.addEventListener('focus', () => { document.execCommand('defaultParagraphSeparator', false, 'p'); });

  // wklejanie – czyścimy HTML
  E.addEventListener('paste', async e => {
    const cd = e.clipboardData; if (!cd) return;
    const files = Array.from(cd.files || []).filter(f => f.type.startsWith('image/'));
    const html = cd.getData('text/html');
    if (files.length && !html) { e.preventDefault(); for (const f of files) await insertImageFile(f); return; }
    if (html) { e.preventDefault(); Hist.commit(); document.execCommand('insertHTML', false, sanitizeHTML(html)); Hist.commit(); }
  });
  E.addEventListener('drop', async e => {
    const files = Array.from(e.dataTransfer ? e.dataTransfer.files : []).filter(f => f.type.startsWith('image/'));
    if (files.length) { e.preventDefault(); for (const f of files) await insertImageFile(f); }
  });

  // klawisze
  document.addEventListener('keydown', e => {
    const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    const tgt = e.target;
    const inField = tgt && /^(INPUT|SELECT|TEXTAREA)$/.test(tgt.tagName);
    if (c && k === 's') { e.preventDefault(); saveNow(true); return; }
    if (c && k === 'p') { e.preventDefault(); printDoc(); return; }
    if (c && (k === 'f' || k === 'h') && !e.altKey) { e.preventDefault(); findToggle(true, k === 'h'); return; }
    if (inField || !inEditor(tgt) && tgt !== E) return;
    if (e.altKey && e.shiftKey && !c && e.code === 'KeyD') { e.preventDefault(); insertDateField('long'); return; }
    if (e.altKey && e.shiftKey && !c && e.code === 'KeyT') { e.preventDefault(); insertDateField('time'); return; }
    if (c && k === 'z') { e.preventDefault(); e.shiftKey ? Hist.redo() : Hist.undo(); return; }
    if (c && k === 'y') { e.preventDefault(); Hist.redo(); return; }
    if (c && k === 'k') { e.preventDefault(); const a = (getSelection().anchorNode || {}).parentElement; linkDialog(a && a.closest && a.closest('a')); return; }
    if (c && !e.shiftKey && !e.altKey && ['l', 'e', 'r', 'j'].includes(k)) { e.preventDefault(); align({ l: 'left', e: 'center', r: 'right', j: 'justify' }[k]); return; }
    if (c && e.key === 'Enter') { e.preventDefault(); insertPageBreak(); return; }
    if (c && e.altKey && ['1', '2', '3', '0'].includes(e.key)) { e.preventDefault(); applyStyle(e.key === '0' ? 'p' : 'h' + e.key); return; }
    if (c && e.shiftKey && (e.key === '>' || e.key === '.')) { e.preventDefault(); stepFontSize(1); return; }
    if (c && e.shiftKey && (e.key === '<' || e.key === ',')) { e.preventDefault(); stepFontSize(-1); return; }
    if (c && e.key === '=' && !e.shiftKey) { e.preventDefault(); fmt('subscript'); return; }
    if (c && e.key === '+' ) { e.preventDefault(); fmt('superscript'); return; }
    if (e.key === 'Tab') {
      const td = curCell();
      if (td) {
        e.preventDefault();
        const nx = nextCellFrom(td, e.shiftKey ? -1 : 1);
        if (nx) focusCell(nx); else if (!e.shiftKey) { tableAddRow(true); }
        return;
      }
      const bl = selectedBlocks();
      if (bl.some(b => b.tagName === 'LI')) { e.preventDefault(); exec(e.shiftKey ? 'outdent' : 'indent', null, false); return; }
      e.preventDefault();
      if (!e.shiftKey) {
        const rg = selRange();
        if (rg) {
          Hist.commit();
          rg.deleteContents();
          const sp = h('span', { class: 'tab', contenteditable: 'false' }, '\t');
          rg.insertNode(sp);
          rg.setStartAfter(sp); rg.collapse(true);
          const s = getSelection(); s.removeAllRanges(); s.addRange(rg);
          updateTabWidths();
          onDocChanged(true);
        }
      }
    }
  }, true);

  // kliknięcia: obrazy, linki, zmiana szerokości kolumn
  E.addEventListener('pointerdown', e => {
    const td = e.target.closest && e.target.closest('td,th');
    if (td && e.button === 0) {
      const r = td.getBoundingClientRect();
      if (Math.abs(e.clientX - r.right) <= 7 && startColResize(td, e)) { e.preventDefault(); return; }
    }
  });
  E.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || e.buttons) return;
    const td = e.target.closest && e.target.closest('td,th');
    E.style.cursor = (td && Math.abs(e.clientX - td.getBoundingClientRect().right) <= 5) ? 'col-resize' : '';
  });
  E.addEventListener('click', e => {
    const im = e.target.closest && e.target.closest('img');
    if (im && E.contains(im)) { selectImage(im); return; }
    selectImage(null);
    const a = e.target.closest && e.target.closest('a[href]');
    if (a) {
      const items = [{ label: 'Otwórz link', fn: () => window.open(a.href, '_blank') }, { label: 'Edytuj link…', fn: () => linkDialog(a) },
        { label: 'Usuń link', fn: () => mutate(() => a.replaceWith(...a.childNodes)) }];
      setTimeout(() => { closePopup(); openPopup(a, menu(items)); }, 0);
    }
  });
  // klik poniżej tekstu → kursor na końcu
  W.paper.addEventListener('pointerdown', e => {
    if (e.target === W.paper || e.target === $('#zoomwrap')) {
      const last = E.lastElementChild;
      if (last && e.clientY > last.getBoundingClientRect().bottom && !last.matches('table')) { setTimeout(() => { E.focus(); const r = document.createRange(); r.selectNodeContents(last); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }, 0); }
    }
  });

  document.addEventListener('selectionchange', () => {
    const r = selRange();
    if (r && E.contains(r.commonAncestorContainer)) {
      W.saved = r.cloneRange();
      const bl = selectedBlocks().filter(b => b.matches && b.matches(BLOCK_TAGS));
      if (bl.length && bl[0] !== W.lastTabBlock) {
        W.lastTabBlock = bl[0];
        renderTabMarkers();
      }
    }
    refreshState();
  });
  document.addEventListener('pointerup', () => { if (W.painter) setTimeout(applyPainter, 0); });
  document.addEventListener('pointerdown', e => {
    const p = $('#popup');
    if (!p.hidden && !p.contains(e.target) && !(e.target.closest && e.target.closest('[data-dd]'))) closePopup();
  }, true);

  // powiększanie gestem
  const sc = $('#scroller');
  let pinch = null;
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  sc.addEventListener('touchstart', e => { if (e.touches.length === 2) pinch = { d: dist(e.touches), s: W.scale }; }, { passive: true });
  sc.addEventListener('touchmove', e => { if (pinch && e.touches.length === 2) { e.preventDefault(); setZoom(pinch.s * dist(e.touches) / pinch.d); } }, { passive: false });
  sc.addEventListener('touchend', e => { if (e.touches.length < 2) pinch = null; });
  sc.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); setZoom(W.scale * (e.deltaY < 0 ? 1.08 : 0.93)); } }, { passive: false });
  sc.addEventListener('scroll', () => { updateStatus(); if (W.selImg) positionImgBox(); }, { passive: true });

  new ResizeObserver(() => applyZoom()).observe(W.paper);
  window.addEventListener('resize', () => { positionImgBox(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(false); else { dailyRefresh(); checkPendingSuiteInbox(); } });
  // pola daty i nagłówki aktualizują się same po zmianie dnia
  let lastDay = new Date().toDateString();
  function dailyRefresh() {
    const day = new Date().toDateString();
    if (day === lastDay) return;
    lastDay = day;
    if (refreshDateFields()) { onDocChanged(true); }
    schedulePaginate(true);
  }
  setInterval(dailyRefresh, 60000);
  window.addEventListener('pagehide', () => { saveNow(false); });
}

window.addEventListener('DOMContentLoaded', async () => {
  W.editor = $('#editor'); W.paper = $('#paper');
  try { if (localStorage.getItem('pisarz.dark') === '1') { W.dark = true; document.documentElement.dataset.theme = 'dark'; } } catch (e) { /* */ }
  buildRibbon(); buildChrome(); bindEditor();
  if (W.dark) $('#btnDark') && $('#btnDark').classList.add('on');
  showTab('home');
  try { await DB.open(); } catch (e) { console.warn('IndexedDB niedostępne', e); }
  let doc = null;
  try { const last = localStorage.getItem('pisarz.last'); if (last && DB.db) doc = await DB.get(last); } catch (e) { /* */ }
  if (doc) loadDocument(doc);
  else {
    loadDocument({ id: 'd' + Date.now(), title: 'Dokument1', created: Date.now(), set: defaultSettings(), html: welcomeHTML() });
    saveNow(false);
  }
  Hist.updateUI();
  checkPendingSuiteInbox();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => schedulePaginate(true));
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform())) navigator.serviceWorker.register('sw.js').catch(() => { });
  window.addEventListener('resize', () => { clearTimeout(W.rsT); W.rsT = setTimeout(() => { if (!W.userZoomed) fitWidth(); }, 200); });
  $('#scroller').addEventListener('touchstart', () => { W.userZoomed = true; }, { passive: true });
});

function welcomeHTML() {
  return '<h1>Witaj w Pisarzu</h1>' +
    '<p>To edytor dokumentów w stylu Worda, zrobiony z myślą o dużym tablecie. Pisz tutaj, a dokument zapisuje się sam.</p>' +
    '<p>Spróbuj: <b>pogrubienia</b>, <i>kursywy</i>, <u>podkreślenia</u>, kolorów, list, tabel (Wstawianie → Tabela), obrazów i spisu treści. Strony A4 dzielą się automatycznie, a zapis do <b>.docx</b> znajdziesz w menu <b>Plik → Zapisz jako</b>.</p>' +
    '<h2>Skróty klawiszowe</h2>' +
    '<ul><li>Ctrl+B, Ctrl+I, Ctrl+U – pogrubienie, kursywa, podkreślenie</li><li>Ctrl+Z / Ctrl+Y – cofnij / ponów</li><li>Ctrl+F, Ctrl+H – znajdź, zamień</li><li>Ctrl+Enter – podział strony</li><li>Ctrl+S – zapisz, Ctrl+P – drukuj / PDF</li></ul><p><br></p>';
}
