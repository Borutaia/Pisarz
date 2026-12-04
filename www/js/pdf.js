'use strict';
/* ============================================================
   pdf.js: otwieranie i konwersja plików PDF (offline, PDF.js)
   ============================================================ */

if (window.pdfjsLib && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs/pdf.worker.min.js';
}

function choosePdfMode(fileName, numPages) {
  return new Promise(resolve => {
    let done = false;
    const finish = val => { if (!done) { done = true; resolve(val); } };
    const ov = $('#overlay');
    const wrap = h('div', { class: 'dlg', style: { width: '440px' } });
    const close = val => {
      wrap.remove();
      if (!ov.children.length) ov.hidden = true;
      document.removeEventListener('keydown', esc, true);
      finish(val);
    };
    const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); close(null); } };
    document.addEventListener('keydown', esc, true);

    const optBtn = (title, desc, mode) => h('button', {
      type: 'button',
      class: 'big-act',
      style: { width: '100%', textAlign: 'left', marginBottom: '8px' },
      onclick: () => close(mode)
    }, h('b', {}, title), h('small', {}, desc));

    wrap.append(
      h('div', { class: 'dlg-h' }, 'Otwórz plik PDF',
        h('button', { class: 'x', onclick: () => close(null), html: icon('close'), type: 'button', 'aria-label': 'Zamknij' })),
      h('div', { class: 'dlg-b' },
        h('p', { style: { margin: '0 0 12px', fontSize: '13px' } },
          h('b', {}, fileName), ` (${numPages} ${numPages === 1 ? 'strona' : numPages < 5 ? 'strony' : 'stron'})`),
        optBtn('Edytuj treść (konwersja na dokument)',
          'Wyciąga tekst, nagłówki, pogrubienia, tabulatory i podziały stron do pełnej edycji. Zeskanowane strony bez tekstu wstawi jako obrazy.',
          'text'),
        optBtn('Otwórz strony jako obrazy (układ 1:1)',
          'Zachowuje dokładny wygląd każdej strony PDF jako obraz, nad/pod którym możesz dopisywać tekst i notatki.',
          'images')
      ),
      h('div', { class: 'dlg-f' },
        h('button', { class: 'bt', type: 'button', onclick: () => close(null) }, 'Anuluj'))
    );
    ov.hidden = false;
    ov.classList.remove('backstage-on');
    ov.append(wrap);
  });
}

function detectPdfSettings(vp) {
  const set = defaultSettings();
  const wPx = vp.width * (96 / 72);
  const hPx = vp.height * (96 / 72);
  set.orient = wPx > hPx ? 'landscape' : 'portrait';
  const shortSide = Math.min(wPx, hPx);
  const longSide = Math.max(wPx, hPx);
  let best = 'A4', bestDiff = Infinity;
  for (const [name, [pw, ph]] of Object.entries(PAGE_SIZES)) {
    const diff = Math.abs(pw - shortSide) + Math.abs(ph - longSide);
    if (diff < bestDiff) { bestDiff = diff; best = name; }
  }
  set.size = best;
  return set;
}

async function renderPdfPageToHtml(page, scale = 1.8) {
  const vp = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(vp.width);
  canvas.height = Math.round(vp.height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport: vp }).promise;
  const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
  canvas.width = 0; canvas.height = 0;
  return `<p style="margin-bottom:0;text-align:center"><img src="${dataUrl}" style="width:100%"></p>`;
}

function pdfSpanHtml(text, styleInfo, fontName, fontSizePt, baseSizePt) {
  let out = escHtml(text);
  const fn = ((styleInfo && styleInfo.fontFamily) || '') + ' ' + (fontName || '');
  const isBold = /bold|black|heavy|demi|semibold/i.test(fn);
  const isItalic = /italic|oblique/i.test(fn);
  if (isBold) out = `<b>${out}</b>`;
  if (isItalic) out = `<i>${out}</i>`;
  if (Math.abs(fontSizePt - baseSizePt) >= 1.2 && fontSizePt >= 7 && fontSizePt <= 72) {
    out = `<span style="font-size:${Math.round(fontSizePt * 2) / 2}pt">${out}</span>`;
  }
  return out;
}

function extractPdfPageToHtml(textContent, vp) {
  const styles = textContent.styles || {};
  const raw = [];
  for (const it of textContent.items) {
    if (!it.str) continue;
    const tr = it.transform;
    const fontSize = Math.max(6, Math.hypot(tr[0], tr[1]) || Math.abs(tr[3]) || 11);
    const x = tr[4];
    const y = tr[5];
    const w = it.width || 0;
    if (!it.str.trim() && w < 1) continue;
    raw.push({ str: it.str, x, y, w, fs: fontSize, fontName: it.fontName || '', style: styles[it.fontName] });
  }
  const nonWs = raw.reduce((acc, r) => acc + r.str.replace(/\s+/g, '').length, 0);
  if (nonWs < 8) return null; // strona zeskanowana / bez tekstu

  // mediana rozmiaru czcionki (rozmiar tekstu głównego)
  const sizeCounts = new Map();
  for (const r of raw) {
    const k = Math.round(r.fs);
    sizeCounts.set(k, (sizeCounts.get(k) || 0) + r.str.trim().length);
  }
  let baseSize = 11, bestCnt = -1;
  for (const [sz, cnt] of sizeCounts.entries()) {
    if (cnt > bestCnt) { bestCnt = cnt; baseSize = sz; }
  }

  // grupowanie w wiersze (od góry do dołu: y malejące w PDF)
  raw.sort((a, b) => b.y - a.y || a.x - b.x);
  const lines = [];
  for (const it of raw) {
    const tol = Math.max(3, it.fs * 0.45);
    let line = null;
    for (let i = lines.length - 1; i >= Math.max(0, lines.length - 4); i--) {
      if (Math.abs(lines[i].y - it.y) <= tol) { line = lines[i]; break; }
    }
    if (!line) {
      line = { y: it.y, fs: it.fs, items: [] };
      lines.push(line);
    }
    line.items.push(it);
    line.fs = Math.max(line.fs, it.fs);
  }
  for (const l of lines) {
    l.items.sort((a, b) => a.x - b.x);
    l.minX = l.items[0].x;
    const last = l.items[l.items.length - 1];
    l.maxX = last.x + last.w;
  }

  // lewy i prawy margines tekstu na stronie
  const pageLeft = Math.min(...lines.map(l => l.minX));
  const pageRight = Math.max(...lines.map(l => l.maxX));
  const textWidth = Math.max(100, pageRight - pageLeft);

  // składanie wiersza do HTML
  const renderLine = (l, headingTag) => {
    let html = '';
    let prevEnd = null;
    for (const it of l.items) {
      if (prevEnd !== null) {
        const gap = it.x - prevEnd;
        if (gap > it.fs * 1.8) {
          html += '<span class="tab" contenteditable="false">\t</span>';
        } else if (gap > it.fs * 0.28 && !html.endsWith(' ') && !it.str.startsWith(' ')) {
          html += ' ';
        }
      }
      html += pdfSpanHtml(it.str, it.style, it.fontName, it.fs, headingTag ? l.fs : baseSize);
      prevEnd = it.x + it.w;
    }
    return html;
  };

  // grupowanie wierszy w akapity
  const blocks = [];
  let cur = null;
  const flush = () => {
    if (!cur) return;
    const tag = cur.tag;
    const attrs = [];
    if (cur.align) attrs.push(`text-align:${cur.align}`);
    else if (cur.indent > 14 && cur.indent < textWidth * 0.45) attrs.push(`margin-left:${Math.round(cur.indent * (96 / 72))}px`);
    const st = attrs.length ? ` style="${attrs.join(';')}"` : '';
    blocks.push(`<${tag}${st}>${cur.html || '<br>'}</${tag}>`);
    cur = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const lineText = l.items.map(x => x.str).join(' ').trim();
    if (!lineText) continue;

    let tag = 'p';
    if (l.fs >= baseSize * 1.55 && lineText.length < 140) tag = 'h1';
    else if (l.fs >= baseSize * 1.3 && lineText.length < 160) tag = 'h2';
    else if (l.fs >= baseSize * 1.15 && lineText.length < 160 && l.items.every(x => /bold|heavy|demi/i.test(((x.style && x.style.fontFamily) || '') + x.fontName))) tag = 'h3';

    const indent = l.minX - pageLeft;
    const centerMid = (l.minX + l.maxX) / 2;
    const pageMid = vp.width / 2;
    const isCentered = Math.abs(centerMid - pageMid) < 18 && (l.maxX - l.minX) < textWidth * 0.72 && indent > 24;

    const prev = i > 0 ? lines[i - 1] : null;
    const gapY = prev ? (prev.y - l.y) : 0;
    const prevShort = prev && (prev.maxX - pageLeft) < textWidth * 0.72;
    const prevEndsSentence = prev && /[.!?:…]$/.test(prev.items.map(x => x.str).join('').trim());
    const startNew = !cur
      || tag !== 'p' || cur.tag !== 'p'
      || gapY > Math.max(l.fs, prev.fs) * 1.55
      || (prevShort && prevEndsSentence)
      || isCentered || cur.align === 'center'
      || (indent > 16 && Math.abs(indent - cur.indent) > 12);

    const lineHtml = renderLine(l, tag !== 'p');
    if (startNew) {
      flush();
      cur = { tag, html: lineHtml, align: isCentered ? 'center' : '', indent };
    } else {
      cur.html += ' ' + lineHtml;
    }
  }
  flush();
  return blocks.join('');
}

async function importPdf(buf, fileName = 'Dokument.pdf') {
  if (!window.pdfjsLib) throw new Error('Brak biblioteki PDF.js');
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const numPages = pdf.numPages;
  const mode = await choosePdfMode(fileName, numPages);
  if (!mode) return null;

  toast(`Wczytuję PDF (0/${numPages})…`, 60000);
  const firstPage = await pdf.getPage(1);
  const set = detectPdfSettings(firstPage.getViewport({ scale: 1 }));
  const parts = [];

  for (let p = 1; p <= numPages; p++) {
    toast(`Przetwarzam stronę ${p} z ${numPages}…`, 60000);
    const page = p === 1 ? firstPage : await pdf.getPage(p);
    let pageHtml = null;
    if (mode === 'text') {
      const tc = await page.getTextContent();
      pageHtml = extractPdfPageToHtml(tc, page.getViewport({ scale: 1 }));
    }
    if (!pageHtml) {
      pageHtml = await renderPdfPageToHtml(page, 1.8);
    }
    parts.push(pageHtml);
    if (p < numPages) parts.push('<div class="page-break" contenteditable="false"></div>');
  }

  return { html: parts.join('') || '<p><br></p>', set };
}
