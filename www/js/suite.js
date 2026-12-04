'use strict';
/* ============================================================
   suite.js (Pisarz): dwukierunkowa integracja Pisarz ↔ Rachmistrz
   - Odbiór tabel i wykresów z Rachmistrza (Android Intent / BroadcastChannel)
   - Wysyłanie tabeli z Pisarza do Rachmistrza do obliczeń/wykresów
   - Bezpośredni import plików .xlsx i .csv jako tabel Worda!
   ============================================================ */

const SUITE_CHANNEL = 'pisarz-rachmistrz-suite-v1';
const SUITE_KEY_TO_PISARZ = 'suite.inbox.pisarz';
const SUITE_KEY_TO_RACHMISTRZ = 'suite.inbox.rachmistrz';

let suiteBC = null;
try {
  if ('BroadcastChannel' in window) {
    suiteBC = new BroadcastChannel(SUITE_CHANNEL);
    suiteBC.onmessage = ev => {
      if (ev.data && ev.data.target === 'pisarz') handleIncomingFromRachmistrz(ev.data);
    };
  }
} catch (e) { /* */ }

function dispatchToRachmistrz(payload) {
  const packet = { ...payload, source: 'pisarz', target: 'rachmistrz', ts: Date.now() };
  if (window.AndroidSuite && typeof window.AndroidSuite.sendToPartner === 'function') {
    const ok = window.AndroidSuite.sendToPartner(JSON.stringify(packet));
    if (ok) {
      toast('Otwarto tabelę w aplikacji Rachmistrz!');
      return true;
    }
    toast('Nie znaleziono aplikacji Rachmistrz – zainstaluj Rachmistrz.apk (tabelę skopiowano do schowka)', 3600);
    return false;
  }
  try { localStorage.setItem(SUITE_KEY_TO_RACHMISTRZ, JSON.stringify(packet)); } catch (e) { /* */ }
  try { if (suiteBC) suiteBC.postMessage(packet); } catch (e) { /* */ }
  return false;
}

function openRachmistrzApp() {
  if (window.AndroidSuite && typeof window.AndroidSuite.openPartner === 'function') {
    const ok = window.AndroidSuite.openPartner();
    if (!ok) toast('Zainstaluj aplikację Rachmistrz (Rachmistrz.apk), aby przełączać się jednym kliknięciem', 3500);
    return;
  }
  toast('W trybie przeglądarki otwórz Rachmistrza w drugiej karcie – aplikacje synchronizują się na żywo', 3500);
}

/** Wysyła aktualnie zaznaczoną tabelę z Pisarza do Rachmistrza do obliczeń i wykresów */
async function sendCurrentTableToRachmistrz() {
  const td = curCell();
  const tbl = td && td.closest('table');
  if (!tbl) {
    toast('Kliknij wewnątrz tabeli, którą chcesz otworzyć w Rachmistrzu');
    return;
  }
  let tid = tbl.getAttribute('data-suite-id');
  if (!tid) {
    tid = 'tbl_' + Date.now();
    tbl.setAttribute('data-suite-id', tid);
  }
  const clone = tbl.cloneNode(true);
  $$('.pg-spacer', clone).forEach(x => x.remove());
  const html = clone.outerHTML;

  // również skopiuj do schowka
  try {
    if (navigator.clipboard && window.ClipboardItem) {
      await navigator.clipboard.write([new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([clone.innerText || ''], { type: 'text/plain' }),
      })]);
    }
  } catch (e) { /* */ }

  const sentNative = dispatchToRachmistrz({
    kind: 'edit-table',
    tableId: tid,
    docTitle: W.doc.title || 'Dokument',
    sheetName: (W.doc.title || 'Tabela').slice(0, 28),
    html,
  });
  if (!sentNative) {
    toast('Wysłano tabelę do Rachmistrza (i skopiowano do schowka)', 3200);
  }
}

/** Odbiera tabelę lub wykres z Rachmistrza i wstawia (lub aktualizuje!) w Pisarzu */
function handleIncomingFromRachmistrz(packet) {
  if (!packet) return;
  if ((packet.kind === 'insert-table' || packet.kind === 'update-table') && packet.html) {
    const clean = sanitizeHTML(packet.html);
    const existing = packet.tableId ? W.editor.querySelector(`table[data-suite-id="${CSS.escape(packet.tableId)}"]`) : null;
    if (existing && packet.kind === 'update-table') {
      Hist.commit();
      const tmp = document.createElement('div');
      tmp.innerHTML = clean;
      const newTbl = tmp.querySelector('table');
      if (newTbl) {
        newTbl.setAttribute('data-suite-id', packet.tableId);
        existing.replaceWith(newTbl);
        onDocChanged(true);
        toast(`Zaktualizowano tabelę z Rachmistrza (${packet.title || ''})`);
        return;
      }
    }
    focusEditor();
    Hist.commit();
    const wrapHtml = clean + '<p><br></p>';
    document.execCommand('insertHTML', false, wrapHtml);
    if (packet.tableId) {
      const allTbls = $$('table', W.editor);
      const last = allTbls[allTbls.length - 1];
      if (last && !last.getAttribute('data-suite-id')) last.setAttribute('data-suite-id', packet.tableId);
    }
    onDocChanged(true);
    toast(`Wstawiono tabelę z Rachmistrza: ${packet.title || ''}`, 3000);
    return;
  }
  if (packet.kind === 'insert-image' && packet.dataUrl) {
    focusEditor();
    Hist.commit();
    const w = Math.min(580, packet.width || 480);
    document.execCommand('insertHTML', false, `<p><img src="${packet.dataUrl}" style="width:${w}px" alt="${escHtml(packet.title || 'Wykres z Rachmistrza')}"></p><p><br></p>`);
    onDocChanged(true);
    toast(`Wstawiono wykres z Rachmistrza: ${packet.title || ''}`, 3000);
  }
}

window.onSuitePayload = function (jsonStr) {
  try {
    const packet = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr;
    handleIncomingFromRachmistrz(packet);
  } catch (e) {
    console.error('Błąd odbioru danych z Rachmistrza:', e);
  }
};

function checkPendingSuiteInbox() {
  try {
    if (window.AndroidSuite && typeof window.AndroidSuite.consumePendingPayload === 'function') {
      const raw = window.AndroidSuite.consumePendingPayload();
      if (raw) window.onSuitePayload(raw);
    }
  } catch (e) { /* */ }
  try {
    const raw = localStorage.getItem(SUITE_KEY_TO_PISARZ);
    if (raw) {
      localStorage.removeItem(SUITE_KEY_TO_PISARZ);
      const pkt = JSON.parse(raw);
      if (pkt && Date.now() - (pkt.ts || 0) < 300000) handleIncomingFromRachmistrz(pkt);
    }
  } catch (e) { /* */ }
}

window.addEventListener('storage', e => {
  if (e.key === SUITE_KEY_TO_PISARZ && e.newValue) {
    try {
      const pkt = JSON.parse(e.newValue);
      localStorage.removeItem(SUITE_KEY_TO_PISARZ);
      handleIncomingFromRachmistrz(pkt);
    } catch (err) { /* */ }
  }
});

/* ============================================================
   Import .XLSX / .CSV bezpośrednio w Pisarzu (do wstawiania tabel z Rachmistrza!)
   ============================================================ */
function parseSpreadsheetCol(ref) {
  const m = String(ref || '').match(/^([A-Za-z]+)(\d+)$/);
  if (!m) return null;
  let c = 0;
  for (const ch of m[1].toUpperCase()) c = c * 26 + (ch.charCodeAt(0) - 64);
  return { r: parseInt(m[2], 10) - 1, c: c - 1 };
}

async function spreadsheetToHtml(file) {
  const name = file.name || 'Arkusz';
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (ext === 'csv' || ext === 'tsv') {
    const text = (await file.text()).replace(/^\uFEFF/, '');
    const first = text.split(/\r?\n/)[0] || '';
    const sep = ext === 'tsv' || first.includes('\t') ? '\t' : ((first.match(/;/g) || []).length >= (first.match(/,/g) || []).length ? ';' : ',');
    const rows = text.split(/\r?\n/).filter(Boolean).map(l => l.split(sep).map(x => x.replace(/^"|"$/g, '').replace(/""/g, '"')));
    if (!rows.length) return '<p>(Pusty plik CSV)</p>';
    const maxC = Math.max(...rows.map(r => r.length));
    let html = `<table data-suite-id="csv_${Date.now()}"><tbody>`;
    rows.forEach((r, ri) => {
      html += '<tr>';
      for (let c = 0; c < maxC; c++) {
        const tag = ri === 0 ? 'th' : 'td';
        html += `<${tag}${ri === 0 ? ' style="background-color:#eef7f1;font-weight:bold"' : ''}>${escHtml(r[c] || '') || '<br>'}</${tag}>`;
      }
      html += '</tr>';
    });
    return html + '</tbody></table><p><br></p>';
  }

  // .xlsx (korzysta z wbudowanego unzip() z docx.js!)
  const files = await unzip(await file.arrayBuffer());
  const dec = new TextDecoder();
  const readXml = async p => files[p] ? new DOMParser().parseFromString(dec.decode(await files[p]()), 'application/xml') : null;
  const sst = [];
  const ssDoc = await readXml('xl/sharedStrings.xml');
  if (ssDoc) Array.from(ssDoc.getElementsByTagName('si')).forEach(si => sst.push(Array.from(si.getElementsByTagName('t')).map(t => t.textContent).join('')));
  const wbDoc = await readXml('xl/workbook.xml');
  const relsDoc = await readXml('xl/_rels/workbook.xml.rels');
  const relMap = {};
  if (relsDoc) Array.from(relsDoc.getElementsByTagName('Relationship')).forEach(r => { relMap[r.getAttribute('Id')] = r.getAttribute('Target'); });

  const sheetEls = wbDoc ? Array.from(wbDoc.getElementsByTagName('sheet')) : [];
  let out = '';
  for (let i = 0; i < sheetEls.length; i++) {
    const se = sheetEls[i];
    const sName = se.getAttribute('name') || `Arkusz ${i + 1}`;
    const rid = se.getAttribute('r:id') || se.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    let target = relMap[rid] || `worksheets/sheet${i + 1}.xml`;
    if (!target.startsWith('xl/')) target = 'xl/' + target.replace(/^\//, '');
    const sDoc = await readXml(target);
    if (!sDoc) continue;
    const grid = new Map();
    let maxR = -1, maxC = -1;
    Array.from(sDoc.getElementsByTagName('c')).forEach(cEl => {
      const pos = parseSpreadsheetCol(cEl.getAttribute('r'));
      if (!pos) return;
      const t = cEl.getAttribute('t');
      const vEl = cEl.getElementsByTagName('v')[0];
      const isEl = cEl.getElementsByTagName('is')[0];
      let val = '';
      if (t === 's' && vEl) val = sst[parseInt(vEl.textContent, 10)] ?? '';
      else if (t === 'inlineStr' && isEl) val = isEl.textContent || '';
      else if (t === 'b' && vEl) val = vEl.textContent === '1' ? 'PRAWDA' : 'FAŁSZ';
      else if (vEl) val = vEl.textContent || '';
      if (val !== '') {
        grid.set(`${pos.r},${pos.c}`, val);
        if (pos.r > maxR) maxR = pos.r;
        if (pos.c > maxC) maxC = pos.c;
      }
    });
    if (maxR < 0) continue;
    out += `<h2>${escHtml(sName)}</h2><table data-suite-id="xlsx_${Date.now()}_${i}"><tbody>`;
    for (let r = 0; r <= Math.min(maxR, 200); r++) {
      out += '<tr>';
      for (let c = 0; c <= Math.min(maxC, 30); c++) {
        const v = grid.get(`${r},${c}`) || '';
        const tag = r === 0 ? 'th' : 'td';
        out += `<${tag}${r === 0 ? ' style="background-color:#eef7f1;font-weight:bold"' : ''}>${escHtml(v) || '<br>'}</${tag}>`;
      }
      out += '</tr>';
    }
    out += '</tbody></table><p><br></p>';
  }
  return out || '<p>(Brak danych w skoroszycie)</p>';
}

async function insertSpreadsheetFile(file) {
  try {
    const html = await spreadsheetToHtml(file);
    focusEditor();
    Hist.commit();
    document.execCommand('insertHTML', false, sanitizeHTML(html));
    onDocChanged(true);
    toast('Wstawiono arkusz z Rachmistrza: ' + file.name);
  } catch (e) {
    console.error(e);
    toast('Nie udało się wczytać arkusza: ' + e.message, 4000);
  }
}
