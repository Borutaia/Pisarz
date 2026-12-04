'use strict';
/* ============================================================
   docx.js: ZIP, eksport do .docx, import z .docx
   (bez zewnętrznych bibliotek)
   ============================================================ */

/* ---------- ZIP ---------- */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }

function zipStore(files) {
  const enc = new TextEncoder(), parts = [], central = [];
  let off = 0;
  const DT = ((2026 - 1980) << 9) | (1 << 5) | 1;
  for (const f of files) {
    const nm = enc.encode(f.name), data = f.data, crc = crc32(data);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
    lh.setUint16(10, 0, true); lh.setUint16(12, DT, true); lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true);
    lh.setUint32(22, data.length, true); lh.setUint16(26, nm.length, true); lh.setUint16(28, 0, true);
    parts.push(new Uint8Array(lh.buffer), nm, data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
    ch.setUint16(10, 0, true); ch.setUint16(12, 0, true); ch.setUint16(14, DT, true); ch.setUint32(16, crc, true);
    ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, nm.length, true);
    ch.setUint32(42, off, true);
    central.push(new Uint8Array(ch.buffer), nm);
    off += 30 + nm.length + data.length;
  }
  const csize = central.reduce((a, b) => a + b.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, csize, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

async function inflateRaw(u8) {
  const ds = new DecompressionStream('deflate-raw');
  const stream = new Blob([u8]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
async function unzip(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf);
  let e = u8.length - 22;
  while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('To nie jest prawidłowy plik .docx');
  const n = dv.getUint16(e + 10, true);
  let p = dv.getUint32(e + 16, true);
  const dec = new TextDecoder(), files = {};
  for (let i = 0; i < n; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
    const nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lho = dv.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nl));
    p += 46 + nl + el + cl;
    files[name] = async () => {
      const l2 = dv.getUint16(lho + 26, true), e2 = dv.getUint16(lho + 28, true);
      const data = u8.subarray(lho + 30 + l2 + e2, lho + 30 + l2 + e2 + csize);
      return method === 0 ? data : inflateRaw(data);
    };
  }
  return files;
}

/* ============================================================
   EKSPORT
   ============================================================ */
const NS_W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const xesc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function lenToTwips(v, fontPt = 11) {
  if (!v) return 0;
  const m = String(v).match(/^(-?[\d.]+)\s*(px|pt|cm|mm|in|em|rem|%)?$/);
  if (!m) return 0;
  const n = parseFloat(m[1]);
  switch (m[2]) {
    case 'pt': return n * 20; case 'cm': return n * 567; case 'mm': return n * 56.7; case 'in': return n * 1440;
    case 'em': case 'rem': return n * fontPt * 20; case '%': return 0; default: return n * 15;
  }
}
function sizeToHalfPt(v) {
  const m = String(v || '').match(/^([\d.]+)\s*(px|pt)?$/);
  if (!m) return null;
  return Math.round((m[2] === 'pt' ? parseFloat(m[1]) : parseFloat(m[1]) * 0.75) * 2);
}

async function prepareImages(ctx) {
  ctx.imgs = new Map();
  for (const im of $$('img', W.editor)) {
    try {
      let blob;
      const src = im.getAttribute('src') || '';
      if (/^data:image\/(png|jpeg|gif);base64,/i.test(src)) {
        const bin = atob(src.split(',')[1]); const u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        ctx.imgs.set(im, { data: u8, ext: src.match(/image\/(\w+)/)[1].replace('jpeg', 'jpg') });
        continue;
      }
      if (/^data:/.test(src)) blob = await (await fetch(src)).blob();
      else blob = await (await fetch(src)).blob();
      const bm = await createImageBitmap(blob);
      const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height;
      c.getContext('2d').drawImage(bm, 0, 0);
      const png = await new Promise(r => c.toBlob(r, 'image/png'));
      ctx.imgs.set(im, { data: new Uint8Array(await png.arrayBuffer()), ext: 'png' });
    } catch (e) { console.warn('Pominięto obraz', e); }
  }
}

function rPrXml(st) {
  let x = '';
  if (st.font) x += `<w:rFonts w:ascii="${xesc(st.font)}" w:hAnsi="${xesc(st.font)}" w:cs="${xesc(st.font)}"/>`;
  if (st.b) x += '<w:b/><w:bCs/>';
  if (st.i) x += '<w:i/><w:iCs/>';
  if (st.s) x += '<w:strike/>';
  if (st.color) x += `<w:color w:val="${st.color}"/>`;
  if (st.sz) x += `<w:sz w:val="${st.sz}"/><w:szCs w:val="${st.sz}"/>`;
  if (st.u) x += '<w:u w:val="single"/>';
  if (st.bg) x += `<w:shd w:val="clear" w:color="auto" w:fill="${st.bg}"/>`;
  if (st.va) x += `<w:vertAlign w:val="${st.va}"/>`;
  return x ? `<w:rPr>${x}</w:rPr>` : '';
}
function readInlineStyle(el, st) {
  const n = { ...st }, t = el.tagName, s = el.style;
  if (t === 'B' || t === 'STRONG') n.b = !/normal|400/.test(s.fontWeight);
  if (t === 'I' || t === 'EM') n.i = true;
  if (t === 'U') n.u = true;
  if (t === 'S' || t === 'STRIKE' || t === 'DEL') n.s = true;
  if (t === 'SUB') n.va = 'subscript';
  if (t === 'SUP') n.va = 'superscript';
  if (t === 'CODE') n.font = 'Consolas';
  if (s.fontWeight) n.b = s.fontWeight === 'bold' || parseInt(s.fontWeight) >= 600;
  if (s.fontStyle === 'italic') n.i = true;
  const td = s.textDecorationLine || s.textDecoration || '';
  if (/underline/.test(td)) n.u = true;
  if (/line-through/.test(td)) n.s = true;
  if (s.fontFamily) n.font = s.fontFamily.split(',')[0].replace(/["']/g, '').trim();
  if (s.fontSize) { const z = sizeToHalfPt(s.fontSize); if (z) n.sz = z; }
  if (s.color) n.color = cssColorToHex(s.color) || n.color;
  if (s.backgroundColor) n.bg = cssColorToHex(s.backgroundColor) || null;
  if (s.verticalAlign === 'super') n.va = 'superscript';
  if (s.verticalAlign === 'sub') n.va = 'subscript';
  return n;
}
function textRuns(text, st) {
  text = text.replace(/​/g, '');
  if (!text) return '';
  const rp = rPrXml(st);
  return text.split(/(\t)/).map(part => {
    if (part === '\t') return `<w:r>${rp}<w:tab/></w:r>`;
    if (!part) return '';
    return `<w:r>${rp}<w:t xml:space="preserve">${xesc(part)}</w:t></w:r>`;
  }).join('');
}
function drawingXml(im, ctx) {
  const info = ctx.imgs.get(im); if (!info) return '';
  const id = ++ctx.imgN, rid = 'rIdImg' + id, fname = `image${id}.${info.ext}`;
  ctx.media.push({ name: 'word/media/' + fname, data: info.data });
  ctx.rels.push(`<Relationship Id="${rid}" Type="${NS_R}/image" Target="media/${fname}"/>`);
  const r = im.getBoundingClientRect();
  let w = r.width / W.scale, hh = r.height / W.scale;
  if (!w || !hh) { w = im.naturalWidth || 200; hh = im.naturalHeight || 150; }
  const cx = Math.round(w * 9525), cy = Math.round(hh * 9525);
  return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Obraz ${id}" descr="${xesc(im.getAttribute('alt') || '')}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="${fname}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
}
const BLOCK_RE = /^(P|DIV|UL|OL|TABLE|H[1-6]|BLOCKQUOTE|PRE|HR)$/;
function inlineXml(node, st, ctx) {
  let x = '';
  for (const c of node.childNodes) {
    if (c.nodeType === 3) { x += textRuns(c.data, st); continue; }
    if (c.nodeType !== 1 || c.classList.contains('pg-spacer')) continue;
    const t = c.tagName;
    if (t === 'BR') { x += '<w:r><w:br/></w:r>'; continue; }
    if (t === 'IMG') { x += drawingXml(c, ctx); continue; }
    if (t === 'A' && c.getAttribute('href')) {
      const rid = 'rIdLnk' + (++ctx.linkN);
      ctx.rels.push(`<Relationship Id="${rid}" Type="${NS_R}/hyperlink" Target="${xesc(c.getAttribute('href'))}" TargetMode="External"/>`);
      x += `<w:hyperlink r:id="${rid}" w:history="1">${inlineXml(c, { ...readInlineStyle(c, st), u: true, color: st.color || '0563C1' }, ctx)}</w:hyperlink>`;
      continue;
    }
    if (BLOCK_RE.test(t)) { x += inlineXml(c, st, ctx); continue; }
    if (t === 'SPAN' && c.classList.contains('tab')) { x += '<w:r><w:tab/></w:r>'; continue; }
    if (t === 'SPAN' && c.classList.contains('datefld')) {
      const f = c.getAttribute('data-fmt') || 'long';
      x += `<w:fldSimple w:instr=" DATE \\@ &quot;${DOCX_DATE_FMTS[f] || DOCX_DATE_FMTS.long}&quot; ">${textRuns(c.textContent, readInlineStyle(c, st))}</w:fldSimple>`;
      continue;
    }
    x += inlineXml(c, readInlineStyle(c, st), ctx);
  }
  return x;
}
function pPrXml(el, o = {}) {
  let x = '';
  if (o.style) x += `<w:pStyle w:val="${o.style}"/>`;
  if (o.numId) x += `<w:numPr><w:ilvl w:val="${o.ilvl || 0}"/><w:numId w:val="${o.numId}"/></w:numPr>`;
  if (o.hr) x += '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="808080"/></w:pBdr>';
  if (o.tabs) x += o.tabs;
  else if (el && el.getAttribute && el.getAttribute('data-tabs')) {
    const tlist = el.getAttribute('data-tabs').split(',').map(p => {
      const [px, tp] = p.split(':');
      const v = { l: 'left', c: 'center', r: 'right' }[tp] || 'left';
      return `<w:tab w:val="${v}" w:pos="${Math.round((parseInt(px, 10) || 0) * 15)}"/>`;
    }).join('');
    if (tlist) x += `<w:tabs>${tlist}</w:tabs>`;
  }
  const s = el && el.style ? el.style : null;
  if (s) {
    let sp = '';
    const lh = parseFloat(s.lineHeight);
    if (s.lineHeight && !/px|pt|cm/.test(s.lineHeight) && lh) sp += ` w:line="${Math.round(lh * 240)}" w:lineRule="auto"`;
    if (s.marginTop) sp = ` w:before="${Math.round(lenToTwips(s.marginTop))}"` + sp;
    if (s.marginBottom) sp = ` w:after="${Math.round(lenToTwips(s.marginBottom))}"` + sp;
    // kolejność atrybutów nie ma znaczenia
    if (sp) x += `<w:spacing${sp}/>`;
    let ind = '';
    const ml = lenToTwips(s.marginLeft), ti = lenToTwips(s.textIndent);
    if (ml) ind += ` w:left="${Math.round(ml)}"`;
    if (ti > 0) ind += ` w:firstLine="${Math.round(ti)}"`; else if (ti < 0) ind += ` w:hanging="${Math.round(-ti)}"`;
    if (ind && !o.numId) x += `<w:ind${ind}/>`;
    const ta = s.textAlign;
    if (ta) x += `<w:jc w:val="${{ left: 'left', start: 'left', center: 'center', right: 'right', end: 'right', justify: 'both' }[ta] || 'left'}"/>`;
  }
  return x ? `<w:pPr>${x}</w:pPr>` : '';
}
function paraStyleOf(el) {
  const t = el.tagName;
  if (/^H[1-6]$/.test(t)) return 'Heading' + t[1];
  if (el.classList.contains('st-title')) return 'Title';
  if (el.classList.contains('st-sub')) return 'Subtitle';
  if (el.classList.contains('st-quote')) return 'Quote';
  if (el.classList.contains('st-code') || t === 'PRE') return 'Code';
  return null;
}
function paragraphXml(el, ctx, o = {}) {
  const style = o.style !== undefined ? o.style : paraStyleOf(el);
  let inner;
  if (el.classList && el.classList.contains('toc-l')) {
    const sp = el.querySelectorAll(':scope > span');
    const lvl = (el.className.match(/toc-(\d)/) || [0, 1])[1];
    const tw = Math.round((W.pw - W.set.ml - W.set.mr) * 15);
    const tabs = `<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="${tw}"/></w:tabs>`;
    const t1 = sp[0] ? sp[0].textContent : '', t2 = sp[1] ? sp[1].textContent : '';
    return `<w:p><w:pPr>${tabs}<w:ind w:left="${(lvl - 1) * 220}"/></w:pPr>${textRuns(t1 + (t2 ? '\t' + t2 : ''), {})}</w:p>`;
  }
  if (el.classList && el.classList.contains('toc-title')) return `<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr>${textRuns(el.textContent, {})}</w:p>`;
  if (o.inlineOnly) {
    inner = '';
    for (const c of el.childNodes) {
      if (c.nodeType === 1 && /^(UL|OL|TABLE)$/.test(c.tagName)) continue;
      inner += inlineXml({ childNodes: [c] }, {}, ctx);
    }
  } else inner = inlineXml(el, {}, ctx);
  return `<w:p>${pPrXml(el, { ...o, style })}${inner}</w:p>`;
}
/** akapity z kontenera mieszanego (tekst + bloki) */
function containerXml(node, ctx) {
  let x = '', pending = [];
  const flush = () => {
    if (!pending.length) return;
    const inner = inlineXml({ childNodes: pending }, {}, ctx);
    if (inner) x += `<w:p>${inner}</w:p>`;
    pending = [];
  };
  for (const c of node.childNodes) {
    if (c.nodeType === 3) { if (c.data.trim() || pending.length) pending.push(c); continue; }
    if (c.nodeType !== 1 || c.classList.contains('pg-spacer')) continue;
    if (BLOCK_RE.test(c.tagName) || c.classList.contains('page-break')) { flush(); x += blockXml(c, ctx); }
    else pending.push(c);
  }
  flush();
  return x;
}
function blockXml(c, ctx) {
  const t = c.tagName;
  if (c.classList.contains('page-break')) return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
  if (c.classList.contains('pg-spacer')) return '';
  if (c.classList.contains('toc')) return containerXml(c, ctx);
  if (t === 'HR') return `<w:p>${pPrXml(null, { hr: true })}</w:p>`;
  if (t === 'UL' || t === 'OL') return listXml(c, ctx, 0, null);
  if (t === 'TABLE') { const nx = c.nextElementSibling; return tableXml(c, ctx) + ((!nx || nx.tagName === 'TABLE') ? '<w:p/>' : ''); }
  if (/^(P|H[1-6]|PRE)$/.test(t)) return paragraphXml(c, ctx);
  if (t === 'DIV' || t === 'BLOCKQUOTE') {
    if ([...c.children].some(k => BLOCK_RE.test(k.tagName))) return containerXml(c, ctx);
    return paragraphXml(c, ctx, { style: t === 'BLOCKQUOTE' ? 'Quote' : null });
  }
  return '';
}
function listKind(l) {
  const t = l.style.listStyleType;
  if (l.tagName === 'UL') return 'bullet';
  return { 'lower-alpha': 'lowerLetter', 'upper-alpha': 'upperLetter', 'lower-roman': 'lowerRoman', 'upper-roman': 'upperRoman' }[t] || 'decimal';
}
function listXml(l, ctx, lvl, parent) {
  const kind = listKind(l);
  let numId;
  if (parent && parent.kind === kind) numId = parent.numId;
  else { numId = ++ctx.numN; ctx.nums.push({ numId, kind }); }
  let x = '';
  for (const li of l.children) {
    if (li.tagName !== 'LI' || li.classList.contains('pg-spacer')) continue;
    x += paragraphXml(li, ctx, { style: 'ListParagraph', numId, ilvl: Math.min(8, lvl), inlineOnly: true });
    for (const sub of li.children) if (sub.tagName === 'UL' || sub.tagName === 'OL') x += listXml(sub, ctx, lvl + 1, { kind, numId });
  }
  return x;
}
function tableXml(table, ctx) {
  const g = tblGrid(table), ncol = (g[0] || []).length || 1;
  const sc = W.scale || 1;
  const widths = colWidthsPx(table).map(w => Math.round(w * 15));
  const nb = table.classList.contains('nb');
  let x = '<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/>';
  if (!nb) x += '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(k => `<w:${k} w:val="single" w:sz="4" w:space="0" w:color="000000"/>`).join('') + '</w:tblBorders>';
  x += '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="105" w:type="dxa"/><w:right w:w="105" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>';
  for (let i = 0; i < ncol; i++) x += `<w:gridCol w:w="${widths[i] || 1000}"/>`;
  x += '</w:tblGrid>';
  Array.from(table.rows).forEach((tr, r) => {
    if (tr.classList.contains('pg-spacer')) return;
    x += '<w:tr>';
    let c = 0;
    while (c < ncol) {
      const cell = g[r] && g[r][c];
      if (!cell) { x += '<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/></w:tcPr><w:p/></w:tc>'; c++; continue; }
      const p = cellPos(g, cell);
      const span = cell.colSpan;
      let w = 0; for (let i = 0; i < span; i++) w += widths[c + i] || 1000;
      let pr = `<w:tcW w:w="${w}" w:type="dxa"/>`;
      if (span > 1) pr += `<w:gridSpan w:val="${span}"/>`;
      if (cell.rowSpan > 1) pr += p.r === r ? '<w:vMerge w:val="restart"/>' : '<w:vMerge/>';
      else if (p.r !== r) pr += '<w:vMerge/>';
      const bg = cell.style.backgroundColor && cssColorToHex(cell.style.backgroundColor);
      if (bg) pr += `<w:shd w:val="clear" w:color="auto" w:fill="${bg}"/>`;
      const va = cell.style.verticalAlign;
      if (va === 'middle' || va === 'bottom') pr += `<w:vAlign w:val="${va === 'middle' ? 'center' : 'bottom'}"/>`;
      let content = p.r === r ? containerXml(cell, ctx) : '';
      if (!content || !/<w:p[ >]|<w:p\/>/.test(content.slice(-2000))) content += '<w:p/>';
      if (/<\/w:tbl>$/.test(content)) content += '<w:p/>';
      x += `<w:tc><w:tcPr>${pr}</w:tcPr>${content}</w:tc>`;
      c += span;
    }
    x += '</w:tr>';
  });
  return x + '</w:tbl>';
}
function hfXml(kind, slots, tw) {
  const tok = s => {
    const out = [];
    s.split(/(\{n\}|\{N\}|\{data\})/).forEach(p => {
      if (p === '{n}') out.push('<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>');
      else if (p === '{N}') out.push('<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> NUMPAGES </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>');
      else if (p === '{data}') out.push(textRuns(new Date().toLocaleDateString('pl-PL'), {}));
      else if (p) out.push(textRuns(p, {}));
    });
    return out.join('');
  };
  const tabs = `<w:tabs><w:tab w:val="clear" w:pos="4536"/><w:tab w:val="clear" w:pos="9072"/><w:tab w:val="center" w:pos="${Math.round(tw / 2)}"/><w:tab w:val="right" w:pos="${tw}"/></w:tabs>`;
  const tag = kind === 'h' ? 'hdr' : 'ftr';
  const rpr = '<w:rPr><w:sz w:val="18"/><w:color w:val="555555"/></w:rPr>';
  const body = `<w:p><w:pPr>${tabs}<w:spacing w:after="0"/></w:pPr>${tok(slots[0] || '')}<w:r><w:tab/></w:r>${tok(slots[1] || '')}<w:r><w:tab/></w:r>${tok(slots[2] || '')}</w:p>`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:${tag} xmlns:w="${NS_W}" xmlns:r="${NS_R}">${body}</w:${tag}>`;
}
function numberingXml(nums) {
  const kinds = ['bullet', 'decimal', 'lowerLetter', 'upperLetter', 'lowerRoman', 'upperRoman'];
  const bul = ['•', '◦', '▪', '•', '◦', '▪', '•', '◦', '▪'];
  const cyc = k => [k, 'lowerLetter', 'lowerRoman', 'decimal', 'lowerLetter', 'lowerRoman', 'decimal', 'lowerLetter', 'lowerRoman'];
  let x = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="${NS_W}">`;
  kinds.forEach((k, ai) => {
    x += `<w:abstractNum w:abstractNumId="${ai}"><w:multiLevelType w:val="hybridMultilevel"/>`;
    for (let i = 0; i < 9; i++) {
      const fmt = k === 'bullet' ? 'bullet' : cyc(k)[i];
      x += `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/><w:lvlText w:val="${k === 'bullet' ? bul[i] : '%' + (i + 1) + '.'}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${720 * (i + 1)}" w:hanging="360"/></w:pPr>${k === 'bullet' ? '<w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:hint="default"/></w:rPr>' : ''}</w:lvl>`;
    }
    x += '</w:abstractNum>';
  });
  nums.forEach(n => {
    x += `<w:num w:numId="${n.numId}"><w:abstractNumId w:val="${kinds.indexOf(n.kind)}"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`;
  });
  return x + '</w:numbering>';
}
function stylesXml() {
  const ps = (id, name, ppr, rpr, extra = '') => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/>${extra}<w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
  const lt = '<w:rFonts w:ascii="Calibri Light" w:hAnsi="Calibri Light" w:cs="Calibri Light"/>';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="${NS_W}">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="pl-PL"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="259" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
${ps('Heading1', 'heading 1', '<w:keepNext/><w:spacing w:before="240" w:after="0"/><w:outlineLvl w:val="0"/>', lt + '<w:color w:val="2F5496"/><w:sz w:val="32"/><w:szCs w:val="32"/>')}
${ps('Heading2', 'heading 2', '<w:keepNext/><w:spacing w:before="40" w:after="0"/><w:outlineLvl w:val="1"/>', lt + '<w:color w:val="2F5496"/><w:sz w:val="26"/><w:szCs w:val="26"/>')}
${ps('Heading3', 'heading 3', '<w:keepNext/><w:spacing w:before="40" w:after="0"/><w:outlineLvl w:val="2"/>', lt + '<w:color w:val="1F3763"/><w:sz w:val="24"/><w:szCs w:val="24"/>')}
${ps('Heading4', 'heading 4', '<w:keepNext/><w:spacing w:before="40" w:after="0"/><w:outlineLvl w:val="3"/>', '<w:i/><w:color w:val="2F5496"/>')}
${ps('Heading5', 'heading 5', '<w:keepNext/><w:spacing w:before="40" w:after="0"/><w:outlineLvl w:val="4"/>', '<w:color w:val="2F5496"/>')}
${ps('Heading6', 'heading 6', '<w:keepNext/><w:spacing w:before="40" w:after="0"/><w:outlineLvl w:val="5"/>', '<w:color w:val="1F3763"/>')}
${ps('Title', 'Title', '<w:spacing w:after="0" w:line="240" w:lineRule="auto"/>', lt + '<w:spacing w:val="-10"/><w:sz w:val="56"/><w:szCs w:val="56"/>')}
${ps('Subtitle', 'Subtitle', '<w:spacing w:after="160"/>', '<w:color w:val="5A5A5A"/><w:spacing w:val="15"/>')}
${ps('Quote', 'Quote', '<w:spacing w:before="200" w:after="160"/><w:ind w:left="864" w:right="864"/><w:jc w:val="center"/>', '<w:i/><w:iCs/><w:color w:val="404040"/>')}
${ps('Code', 'Code', '<w:shd w:val="clear" w:color="auto" w:fill="F2F2F2"/><w:spacing w:after="0" w:line="240" w:lineRule="auto"/>', '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/><w:sz w:val="20"/>')}
${ps('ListParagraph', 'List Paragraph', '<w:spacing w:after="0"/><w:contextualSpacing/>', '')}
</w:styles>`;
}

async function exportDocx() {
  Hist.commit();
  const ctx = { rels: [], media: [], nums: [], numN: 0, imgN: 0, linkN: 0 };
  await prepareImages(ctx);
  let body = '';
  for (const c of W.editor.children) body += blockXml(c, ctx);
  if (!body || /<\/w:tbl>$/.test(body)) body += '<w:p/>';
  const s = W.set, files = [];
  const tw = Math.round((W.pw - s.ml - s.mr) * 15);
  let sect = '', hfOver = '';
  // warianty: domyślny, pierwsza strona (titlePg), parzyste (evenAndOddHeaders); „ostatnia strona” nie ma odpowiednika w .docx
  const variants = [['default', '', true], ['first', 'F', s.diffFirst], ['even', 'E', s.oddEven]];
  const anyH = variants.some(([, k, on]) => on && s['hdr' + k].some(Boolean)), anyF = variants.some(([, k, on]) => on && s['ftr' + k].some(Boolean));
  for (const [kind, key, tag, ref, dir] of [['h', 'hdr', 'header', 'headerReference', 'hdr'], ['f', 'ftr', 'footer', 'footerReference', 'ftr']]) {
    for (const [type, k, on] of variants) {
      if (!on) continue;
      const slots = s[key + k];
      const needed = type === 'default' ? (kind === 'h' ? anyH : anyF) : (slots.some(Boolean) || (kind === 'h' ? anyH : anyF));
      if (!needed) continue;
      const name = `${tag}_${type}.xml`, rid = `rId${dir}_${type}`;
      ctx.rels.push(`<Relationship Id="${rid}" Type="${NS_R}/${tag}" Target="${name}"/>`);
      sect += `<w:${ref} w:type="${type}" r:id="${rid}"/>`;
      files.push({ name: 'word/' + name, data: new TextEncoder().encode(hfXml(kind, slots, tw)) });
      hfOver += `<Override PartName="/word/${name}" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${tag}+xml"/>`;
    }
  }
  const hasH = anyH, hasF = anyF;
  const titlePg = s.diffFirst && (hasH || hasF) ? '<w:titlePg/>' : '';
  if (s.oddEven && (hasH || hasF)) {
    files.push({ name: 'word/settings.xml', data: new TextEncoder().encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="${NS_W}"><w:evenAndOddHeaders/></w:settings>`) });
    ctx.rels.push(`<Relationship Id="rIdSet" Type="${NS_R}/settings" Target="settings.xml"/>`);
    hfOver += '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>';
  }
  const land = s.orient === 'landscape';
  sect += `<w:pgSz w:w="${Math.round(W.pw * 15)}" w:h="${Math.round(W.ph * 15)}"${land ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="${s.mt * 15}" w:right="${s.mr * 15}" w:bottom="${s.mb * 15}" w:left="${s.ml * 15}" w:header="708" w:footer="708" w:gutter="0"/>${titlePg}`;
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="${NS_W}" xmlns:r="${NS_R}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}<w:sectPr>${sect}</w:sectPr></w:body></w:document>`;
  const enc = new TextEncoder();
  const exts = [...new Set(ctx.media.map(m => m.name.split('.').pop()))];
  const mime = { png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif' };
  const ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${exts.map(e => `<Default Extension="${e}" ContentType="${mime[e]}"/>`).join('')}<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>${hfOver}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`;
  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${NS_R}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`;
  const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdSty" Type="${NS_R}/styles" Target="styles.xml"/><Relationship Id="rIdNum" Type="${NS_R}/numbering" Target="numbering.xml"/>${ctx.rels.join('')}</Relationships>`;
  const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const core = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xesc(W.doc.title)}</dc:title><dc:creator>Pisarz</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`;
  const all = [
    { name: '[Content_Types].xml', data: enc.encode(ct) }, { name: '_rels/.rels', data: enc.encode(rootRels) },
    { name: 'word/document.xml', data: enc.encode(doc) }, { name: 'word/_rels/document.xml.rels', data: enc.encode(docRels) },
    { name: 'word/styles.xml', data: enc.encode(stylesXml()) }, { name: 'word/numbering.xml', data: enc.encode(numberingXml(ctx.nums)) },
    { name: 'docProps/core.xml', data: enc.encode(core) }, ...files, ...ctx.media,
  ];
  return zipStore(all);
}

/* ============================================================
   IMPORT
   ============================================================ */
const HL = { yellow: 'FFFF00', green: '00FF00', cyan: '00FFFF', magenta: 'FF00FF', blue: '0000FF', red: 'FF0000', darkBlue: '000080', darkCyan: '008080', darkGreen: '008000', darkMagenta: '800080', darkRed: '800000', darkYellow: '808000', darkGray: '808080', lightGray: 'C0C0C0', black: '000000' };
const wkids = (el, n) => Array.from(el ? el.children : []).filter(c => c.localName === n);
const wkid = (el, n) => wkids(el, n)[0] || null;
const wval = (el, n = 'val') => el ? (el.getAttributeNS(NS_W, n) ?? el.getAttribute('w:' + n)) : null;
const wonoff = el => { if (!el) return undefined; const v = wval(el); return !(v === '0' || v === 'false' || v === 'off'); };

function readRPr(r) {
  const o = {};
  if (!r) return o;
  const b = wkid(r, 'b'); if (b) o.b = wonoff(b);
  const i = wkid(r, 'i'); if (i) o.i = wonoff(i);
  const u = wkid(r, 'u'); if (u) o.u = wval(u) !== 'none';
  const s = wkid(r, 'strike'); if (s) o.s = wonoff(s);
  const sz = wkid(r, 'sz'); if (sz) o.sz = parseInt(wval(sz)) / 2;
  const c = wkid(r, 'color'); if (c && wval(c) && wval(c) !== 'auto') o.color = wval(c);
  const f = wkid(r, 'rFonts'); if (f) o.font = wval(f, 'ascii') || wval(f, 'hAnsi');
  const hl = wkid(r, 'highlight'); if (hl && wval(hl) !== 'none') o.bg = HL[wval(hl)];
  const sh = wkid(r, 'shd'); if (sh && wval(sh, 'fill') && wval(sh, 'fill') !== 'auto') o.bg = wval(sh, 'fill');
  const va = wkid(r, 'vertAlign'); if (va) o.va = wval(va);
  const rs = wkid(r, 'rStyle'); if (rs) o.rStyle = wval(rs);
  return o;
}
function readPPr(p) {
  const o = {};
  if (!p) return o;
  const st = wkid(p, 'pStyle'); if (st) o.style = wval(st);
  const jc = wkid(p, 'jc'); if (jc) o.jc = wval(jc);
  const sp = wkid(p, 'spacing');
  if (sp) {
    if (wval(sp, 'before') != null) o.before = +wval(sp, 'before');
    if (wval(sp, 'after') != null) o.after = +wval(sp, 'after');
    if (wval(sp, 'line') != null) { o.line = +wval(sp, 'line'); o.lineRule = wval(sp, 'lineRule') || 'auto'; }
  }
  const ind = wkid(p, 'ind');
  if (ind) {
    const l = wval(ind, 'left') ?? wval(ind, 'start'); if (l != null) o.left = +l;
    if (wval(ind, 'firstLine') != null) o.first = +wval(ind, 'firstLine');
    if (wval(ind, 'hanging') != null) o.first = -wval(ind, 'hanging');
  }
  const np = wkid(p, 'numPr');
  if (np) { const id = wkid(np, 'numId'), lv = wkid(np, 'ilvl'); if (id) o.numId = wval(id); if (lv) o.ilvl = +wval(lv); }
  return o;
}
const xml = s => new DOMParser().parseFromString(s, 'application/xml');

async function importDocx(buf) {
  const z = await unzip(buf);
  const rd = async n => z[n] ? new TextDecoder().decode(await z[n]()) : null;
  const docXml = await rd('word/document.xml');
  if (!docXml) throw new Error('Brak word/document.xml – nieprawidłowy plik');
  const D = xml(docXml);
  const rels = {};
  const relXml = await rd('word/_rels/document.xml.rels');
  if (relXml) for (const r of xml(relXml).getElementsByTagName('Relationship')) rels[r.getAttribute('Id')] = { type: r.getAttribute('Type'), target: r.getAttribute('Target'), ext: r.getAttribute('TargetMode') === 'External' };

  /* style */
  const styles = {}; let defRun = {}, defPara = {}, defStyleId = null;
  const sx = await rd('word/styles.xml');
  if (sx) {
    const S = xml(sx);
    const dd = S.getElementsByTagNameNS(NS_W, 'docDefaults')[0];
    if (dd) { defRun = readRPr(wkid(wkid(dd, 'rPrDefault'), 'rPr')); defPara = readPPr(wkid(wkid(dd, 'pPrDefault'), 'pPr')); }
    for (const st of S.getElementsByTagNameNS(NS_W, 'style')) {
      const id = wval(st, 'styleId'), nm = wval(wkid(st, 'name')) || '';
      styles[id] = { id, name: nm.toLowerCase(), type: wval(st, 'type'), based: wval(wkid(st, 'basedOn')), r: readRPr(wkid(st, 'rPr')), p: readPPr(wkid(st, 'pPr')) };
      if (wval(st, 'default') === '1' && wval(st, 'type') === 'paragraph') defStyleId = id;
    }
  }
  const chain = id => { const out = []; let g = 0; while (id && styles[id] && g++ < 12) { out.unshift(styles[id]); id = styles[id].based; } return out; };
  const merged = (id, key) => Object.assign({}, ...chain(id).map(s => s[key]));

  /* numeracja */
  const nums = {}, abs = {};
  const nx = await rd('word/numbering.xml');
  if (nx) {
    const N = xml(nx);
    for (const a of N.getElementsByTagNameNS(NS_W, 'abstractNum')) {
      const lv = {};
      for (const l of wkids(a, 'lvl')) lv[+wval(l, 'ilvl')] = wval(wkid(l, 'numFmt')) || 'decimal';
      abs[wval(a, 'abstractNumId')] = lv;
    }
    for (const n of N.getElementsByTagNameNS(NS_W, 'num')) nums[wval(n, 'numId')] = wval(wkid(n, 'abstractNumId'));
  }
  const listFmt = (numId, lvl) => { const a = abs[nums[numId]]; return (a && a[lvl]) || 'decimal'; };

  /* obrazy */
  const imgCache = {};
  const getImg = async rid => {
    const r = rels[rid]; if (!r) return null;
    if (imgCache[rid]) return imgCache[rid];
    const path = 'word/' + r.target.replace(/^\//, '').replace(/^word\//, '');
    const f = z[path] || z[r.target.replace(/^\//, '')];
    if (!f) return null;
    const data = await f();
    const ext = path.split('.').pop().toLowerCase();
    const mime = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', svg: 'image/svg+xml', webp: 'image/webp' }[ext];
    if (!mime) return null;
    return (imgCache[rid] = 'data:' + mime + ';base64,' + await blobToBase64(new Blob([data], { type: mime })));
  };

  const baseStyle = defStyleId;
  const EDITOR_DEF = { font: 'Calibri', size: 11 };

  function runCss(o) {
    const css = [];
    if (o.font && o.font.toLowerCase() !== EDITOR_DEF.font.toLowerCase()) css.push(`font-family:'${o.font}'`);
    if (o.sz && Math.abs(o.sz - EDITOR_DEF.size) > 0.01) css.push(`font-size:${o.sz}pt`);
    if (o.color) css.push(`color:#${o.color}`);
    if (o.bg) css.push(`background-color:#${o.bg}`);
    return css.join(';');
  }
  function wrapRun(text, o) {
    let h2 = escHtml(text);
    const css = runCss(o);
    if (css) h2 = `<span style="${css}">${h2}</span>`;
    if (o.va === 'superscript') h2 = `<sup>${h2}</sup>`;
    if (o.va === 'subscript') h2 = `<sub>${h2}</sub>`;
    if (o.s) h2 = `<s>${h2}</s>`;
    if (o.u) h2 = `<u>${h2}</u>`;
    if (o.i) h2 = `<i>${h2}</i>`;
    if (o.b) h2 = `<b>${h2}</b>`;
    return h2;
  }

  const ctx = { pageBreakAfter: false };
  async function runsHtml(p, baseRun, isHeading) {
    let out = '';
    const handleRun = async (r, linkHref) => {
      const direct = readRPr(wkid(r, 'rPr'));
      const eff = Object.assign({}, baseRun, direct.rStyle ? merged(direct.rStyle, 'r') : {}, direct);
      let o = eff;
      if (isHeading) o = Object.assign({}, direct.rStyle ? merged(direct.rStyle, 'r') : {}, direct);
      if (linkHref) o = Object.assign({}, o, { u: true, color: o.color || '0563C1' });
      let seg = '';
      for (const c of r.children) {
        switch (c.localName) {
          case 't': seg += c.textContent; break;
          case 'tab': if (seg) { out += wrapRun(seg, o); seg = ''; } out += '<span class="tab" contenteditable="false">\t</span>'; break;
          case 'tab': seg += '\t'; break;
          case 'br': if (wval(c, 'type') === 'page') { if (seg) { out += wrapRun(seg, o); seg = ''; } ctx.pageBreakAfter = true; } else seg += '\n'; break;
          case 'noBreakHyphen': seg += '-'; break;
          case 'drawing': case 'pict': {
            const bl = c.getElementsByTagNameNS('http://schemas.openxmlformats.org/drawingml/2006/main', 'blip')[0];
            if (bl) {
              const rid = bl.getAttributeNS(NS_R, 'embed'); const src = await getImg(rid);
              if (src) {
                if (seg) { out += wrapRun(seg, o); seg = ''; }
                const ext = c.getElementsByTagNameNS('http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing', 'extent')[0];
                const w = ext ? Math.round(+ext.getAttribute('cx') / 9525) : 0;
                out += `<img src="${src}"${w ? ` style="width:${w}px"` : ''}>`;
              }
            }
          } break;
        }
      }
      if (seg) {
        const pieces = seg.split('\n');
        pieces.forEach((pc, i) => { if (i) out += '<br>'; if (pc) out += wrapRun(pc, o); });
      }
    };
    const walk = async (node, href) => {
      for (const c of node.children) {
        switch (c.localName) {
          case 'r': await handleRun(c, href); break;
          case 'hyperlink': {
            const rid = c.getAttributeNS(NS_R, 'id'); const rl = rels[rid];
            const start = out.length; await walk(c, true);
            if (rl && rl.ext) { const inner = out.slice(start); out = out.slice(0, start) + `<a href="${escHtml(rl.target)}">${inner}</a>`; }
          } break;
          case 'ins': case 'smartTag': case 'sdt': case 'fldSimple': await walk(c.localName === 'sdt' ? (wkid(c, 'sdtContent') || c) : c, href); break;
        }
      }
    };
    await walk(p, false);
    return out;
  }
  function paraAttrs(pp, tag) {
    const css = [];
    const jc = pp.jc; if (jc && jc !== 'left' && jc !== 'start') css.push('text-align:' + ({ both: 'justify', center: 'center', right: 'right', end: 'right', distribute: 'justify' }[jc] || 'left'));
    if (tag === 'p') {
      if (pp.before) css.push(`margin-top:${(pp.before / 20).toFixed(1)}pt`);
      if (pp.after != null && pp.after !== 160) css.push(`margin-bottom:${(pp.after / 20).toFixed(1)}pt`);
      if (pp.line && pp.lineRule === 'auto' && Math.abs(pp.line / 240 - 1.08) > 0.03) css.push(`line-height:${(pp.line / 240).toFixed(2)}`);
    }
    if (pp.left) css.push(`margin-left:${Math.round(pp.left / 15)}px`);
    if (pp.first && !pp.numId) css.push(`text-indent:${Math.round(pp.first / 15)}px`);
    return css.length ? ` style="${css.join(';')}"` : '';
  }

  async function blocksHtml(parent) {
    let out = '';
    let stack = [];         // lista zagnieżdżona
    const closeLists = () => { while (stack.length) out += `</li></${stack.pop().tag}>`; };
    for (const c of parent.children) {
      const ln = c.localName;
      if (ln === 'sdt') { closeLists(); out += await blocksHtml(wkid(c, 'sdtContent') || c); continue; }
      if (ln === 'tbl') { closeLists(); out += await tableHtml(c); continue; }
      if (ln !== 'p') continue;
      const dp = readPPr(wkid(c, 'pPr'));
      const sid = dp.style || baseStyle;
      const eff = Object.assign({}, defPara, merged(sid, 'p'), dp);
      const sname = (styles[sid] && styles[sid].name) || '';
      const baseRun = Object.assign({}, defRun, merged(sid, 'r'));
      let tag = 'p', cls = '';
      const hm = sname.match(/^(heading|nagłówek)\s*(\d)/) || (sid || '').match(/^(Heading|Nagwek|Nagowek)(\d)$/i);
      if (hm) tag = 'h' + Math.min(6, +hm[2]);
      else if (sname === 'title' || sname === 'tytuł') cls = 'st-title';
      else if (sname === 'subtitle' || sname === 'podtytuł') cls = 'st-sub';
      else if (sname === 'quote' || sname === 'cytat') cls = 'st-quote';
      const isH = tag !== 'p' || !!cls;
      ctx.pageBreakAfter = false;
      let inner = await runsHtml(c, baseRun, isH);
      const hasNum = eff.numId && eff.numId !== '0';
      if (hasNum) {
        const lvl = eff.ilvl || 0, fmt = listFmt(eff.numId, lvl);
        const ordered = !/bullet|none/.test(fmt);
        const ltype = { decimal: 'decimal', lowerLetter: 'lower-alpha', upperLetter: 'upper-alpha', lowerRoman: 'lower-roman', upperRoman: 'upper-roman', bullet: ['disc', 'circle', 'square'][lvl % 3] }[fmt] || (ordered ? 'decimal' : 'disc');
        while (stack.length > lvl + 1) out += `</li></${stack.pop().tag}>`;
        if (stack.length === lvl + 1 && (stack[lvl].numId !== eff.numId || stack[lvl].ordered !== ordered)) { out += `</li></${stack.pop().tag}>`; }
        else if (stack.length === lvl + 1) out += '</li>';
        while (stack.length < lvl + 1) { const tg = ordered ? 'ol' : 'ul'; out += `<${tg} style="list-style-type:${ltype}">`; stack.push({ tag: tg, numId: eff.numId, ordered }); if (stack.length < lvl + 1) out += '<li style="list-style:none">'; }
        out += `<li>${inner || '<br>'}`;
        if (ctx.pageBreakAfter) { closeLists(); out += '<div class="page-break" contenteditable="false"></div>'; }
        continue;
      }
      closeLists();
      if (!inner && ctx.pageBreakAfter) { out += '<div class="page-break" contenteditable="false"></div>'; continue; }
      if (!inner) inner = '<br>';
      out += `<${tag}${cls ? ` class="${cls}"` : ''}${paraAttrs(eff, tag)}>${inner}</${tag}>`;
      if (ctx.pageBreakAfter) out += '<div class="page-break" contenteditable="false"></div>';
    }
    closeLists();
    return out;
  }
  async function tableHtml(t) {
    const pr = wkid(t, 'tblPr');
    const hasBorders = !!(pr && wkid(pr, 'tblBorders')) || !!(pr && wkid(pr, 'tblStyle') && /grid|siatka/i.test(wval(wkid(pr, 'tblStyle')) || ''));
    const open = []; let rowsHtml = '';
    const grid = wkids(wkid(t, 'tblGrid'), 'gridCol').map(g => Math.round(+wval(g, 'w') / 15));
    const rows = wkids(t, 'tr'); const cellObjs = [];
    for (const tr of rows) {
      let col = 0; const rowCells = [];
      for (const tc of wkids(tr, 'tc')) {
        const tp = wkid(tc, 'tcPr');
        const span = tp && wkid(tp, 'gridSpan') ? +wval(wkid(tp, 'gridSpan')) : 1;
        const vm = tp && wkid(tp, 'vMerge');
        const cell = { col, span, rs: 1, skip: false, tc, tp };
        if (vm) {
          if (wval(vm) === 'restart') open[col] = cell;
          else if (open[col]) { open[col].rs++; cell.skip = true; }
        } else open[col] = null;
        rowCells.push(cell); col += span;
      }
      cellObjs.push(rowCells);
    }
    for (const rowCells of cellObjs) {
      rowsHtml += '<tr>';
      for (const cell of rowCells) {
        if (cell.skip) continue;
        const st = [];
        const w = cell.tp && wkid(cell.tp, 'tcW');
        if (cell.tp) {
          const shd = wkid(cell.tp, 'shd'); const fill = shd && wval(shd, 'fill');
          if (fill && fill !== 'auto') st.push('background-color:#' + fill);
          const va = wkid(cell.tp, 'vAlign'); if (va && wval(va) !== 'top') st.push('vertical-align:' + (wval(va) === 'center' ? 'middle' : wval(va)));
        }
        const inner = await blocksHtml(cell.tc);
        rowsHtml += `<td${cell.span > 1 ? ` colspan="${cell.span}"` : ''}${cell.rs > 1 ? ` rowspan="${cell.rs}"` : ''}${st.length ? ` style="${st.join(';')}"` : ''}>${inner || '<p><br></p>'}</td>`;
      }
      rowsHtml += '</tr>';
    }
    const total = grid.reduce((a, b) => a + b, 0) || 1;
    const cg = grid.length ? '<colgroup>' + grid.map(g => `<col style="width:${(g / total * 100).toFixed(2)}%">`).join('') + '</colgroup>' : '';
    return `<table class="tbl${hasBorders ? '' : ' nb'}">${cg}<tbody>${rowsHtml}</tbody></table>`;
  }

  const body = D.getElementsByTagNameNS(NS_W, 'body')[0];
  let html = await blocksHtml(body);
  /* sekcja */
  const set = defaultSettings();
  const sp = Array.from(body.children).reverse().find(x => x.localName === 'sectPr');
  if (sp) {
    const pg = wkid(sp, 'pgSz'), mg = wkid(sp, 'pgMar');
    if (pg) {
      const w = +wval(pg, 'w') / 15, hh = +wval(pg, 'h') / 15;
      const land = wval(pg, 'orient') === 'landscape' || w > hh;
      const [a, b] = land ? [Math.min(w, hh), Math.max(w, hh)] : [w, hh];
      let best = 'A4', bd = 1e9;
      for (const [k, [pw, ph]] of Object.entries(PAGE_SIZES)) { const d = Math.abs(pw - a) + Math.abs(ph - b); if (d < bd) { bd = d; best = k; } }
      set.size = best; set.orient = land ? 'landscape' : 'portrait';
    }
    if (mg) { set.mt = Math.round(+wval(mg, 'top') / 15) || 96; set.mb = Math.round(+wval(mg, 'bottom') / 15) || 96; set.ml = Math.round(+wval(mg, 'left') / 15) || 96; set.mr = Math.round(+wval(mg, 'right') / 15) || 96; }
    const sx = await rd('word/settings.xml');
    set.oddEven = !!(sx && xml(sx).getElementsByTagNameNS(NS_W, 'evenAndOddHeaders')[0]);
    set.diffFirst = !!wkid(sp, 'titlePg');
    for (const [tag, base, vtype, vk] of [['headerReference', 'hdr', 'default', ''], ['footerReference', 'ftr', 'default', ''],
      ['headerReference', 'hdr', 'first', 'F'], ['footerReference', 'ftr', 'first', 'F'], ['headerReference', 'hdr', 'even', 'E'], ['footerReference', 'ftr', 'even', 'E']]) {
      const key = base + vk;
      const ref = wkids(sp, tag).find(r => wval(r, 'type') === vtype);
      if (!ref) continue;
      const rl = rels[ref.getAttributeNS(NS_R, 'id')]; if (!rl) continue;
      const hx = await rd('word/' + rl.target.replace(/^\//, '').replace(/^word\//, ''));
      if (!hx) continue;
      const H = xml(hx); const p0 = H.getElementsByTagNameNS(NS_W, 'p');
      let txt = '';
      for (const p of p0) {
        if (txt) break;
        let skip = false, s = '';
        for (const n of p.getElementsByTagName('*')) {
          const ln = n.localName;
          if (ln === 'fldSimple') { const ins = n.getAttributeNS(NS_W, 'instr') || n.getAttribute('w:instr') || ''; s += /NUMPAGES/.test(ins) ? '{N}' : /PAGE/.test(ins) ? '{n}' : ''; }
          else if (ln === 'instrText') { s += /NUMPAGES/.test(n.textContent) ? '{N}' : /PAGE/.test(n.textContent) ? '{n}' : ''; }
          else if (ln === 'fldChar') { const t = wval(n, 'fldCharType'); if (t === 'separate') skip = true; if (t === 'end') skip = false; }
          else if (ln === 'tab' && n.parentNode.localName === 'r') s += '\t';
          else if (ln === 't' && !skip && !(n.parentNode.parentNode && n.parentNode.parentNode.localName === 'fldSimple')) s += n.textContent;
        }
        txt = s;
        const jc = wkid(wkid(p, 'pPr'), 'jc'); const j = jc ? wval(jc) : 'left';
        const parts = s.split('\t');
        const slots = ['', '', ''];
        if (parts.length >= 3) { slots[0] = parts[0]; slots[1] = parts[1]; slots[2] = parts.slice(2).join(' '); }
        else if (parts.length === 2) { slots[0] = parts[0]; slots[2] = parts[1]; }
        else slots[j === 'center' ? 1 : (j === 'right' || j === 'end') ? 2 : 0] = s;
        set[key] = slots;
      }
    }
  }
  html = html.replace(/(<p><br><\/p>)+$/, '') || '<p><br></p>';
  return { html: sanitizeHTML(html).replace(/<p><br><\/p>$/, '') || '<p><br></p>', set };
}
