// Writes a real Excel file with no library. sheets: [{ name, cols: [{ t, k, w }], rows: [[...]], freeze }]
// k is the kind of column: text, money, date (yyyy-mm-dd), pct (0.86), num, sec or year. Columns left blank in every row are dropped.
const enc = new TextEncoder();
const x = s => String(s).replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const letter = n => (n > 25 ? letter(Math.floor(n / 26) - 1) : '') + String.fromCharCode(65 + n % 26);
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const KINDS = { text: 2, money: 3, date: 4, pct: 5, num: 6, sec: 7, year: 8 };   // positions in cellXfs below
const STYLES = `${HEAD}<styleSheet xmlns="${NS}"><numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0"/><numFmt numFmtId="165" formatCode="mmm\\ d\\,\\ yyyy"/></numFmts>
<fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF262650"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FFDCDFE9"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="10"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
${[[0, 'left" wrapText="1'], [164, 'right'], [165, 'left'], [9, 'right'], [0, 'right'], [2, 'right'], [0, 'left']].map(([f, a]) => `<xf numFmtId="${f}" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" horizontal="${a}"/></xf>`).join('')}<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" horizontal="right" wrapText="1"/></xf></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
const serial = d => Math.round(Date.parse(d + 'T00:00Z') / 864e5) + 25569;
const blank = v => v == null || v === '' || v === false;

function sheetXml({ cols, rows, freeze = 1 }, first) {
  const cell = (v, k, ref) => { if (blank(v)) return `<c r="${ref}" s="${KINDS[k]}"/>`;
    const n = k === 'date' ? serial(v) : k === 'text' ? NaN : Number(v);
    return Number.isFinite(n) ? `<c r="${ref}" s="${KINDS[k]}"><v>${n}</v></c>` : `<c r="${ref}" s="${KINDS.text}" t="inlineStr"><is><t xml:space="preserve">${x(v)}</t></is></c>`; };
  const wide = cols.map((c, i) => c.w || Math.min(38, Math.max(c.k === 'text' ? 10 : 12, ...(c.k === 'text' ? rows.map(r => blank(r[i]) ? 0 : String(r[i]).length + 2) : []), ...c.t.split(' ').map(w => w.length + 3))));
  const last = letter(cols.length - 1), view = `${letter(freeze)}2`;
  return `${HEAD}<worksheet xmlns="${NS}">${cols.length > 12 ? '' : '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>'}<sheetViews><sheetView${first ? ' tabSelected="1"' : ''} workbookViewId="0"><pane xSplit="${freeze}" ySplit="1" topLeftCell="${view}" activePane="bottomRight" state="frozen"/><selection pane="bottomRight" activeCell="${view}" sqref="${view}"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>
<cols>${wide.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>
<sheetData><row r="1" ht="${cols.length > 12 ? 50 : 34}" customHeight="1">${cols.map((c, i) => `<c r="${letter(i)}1" s="${['money', 'pct', 'num', 'sec'].includes(c.k) ? 9 : 1}" t="inlineStr"><is><t>${x(c.t)}</t></is></c>`).join('')}</row>${rows.map((r, j) => `<row r="${j + 2}">${r.map((v, i) => cell(v, cols[i].k, letter(i) + (j + 2))).join('')}</row>`).join('')}</sheetData>
<autoFilter ref="A1:${last}${rows.length + 1}"/><pageMargins left="0.5" right="0.5" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup orientation="landscape"${cols.length > 12 ? '' : ' fitToHeight="0"'}/></worksheet>`;
}

export function workbook(sheets) {
  sheets = sheets.filter(s => s.rows.length).map(s => { const keep = s.cols.map((c, i) => s.rows.some(r => !blank(r[i]))); return { ...s, cols: s.cols.filter((c, i) => keep[i]).map(c => ({ k: 'text', ...c })), rows: s.rows.map(r => r.filter((v, i) => keep[i])) }; });
  const last = s => `$${letter(s.cols.length - 1)}$${s.rows.length + 1}`;
  return zip({
    '[Content_Types].xml': `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
    '_rels/.rels': `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${HEAD}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets>${sheets.map((s, i) => `<sheet name="${x(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><definedNames>${sheets.map((s, i) => `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${x(s.name)}'!$A$1:${last(s)}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="${i}">${s.cols.length > 12 ? `'${x(s.name)}'!$A:$${letter((s.freeze || 1) - 1)},` : ''}'${x(s.name)}'!$1:$1</definedName>`).join('')}</definedNames></workbook>`,
    'xl/_rels/workbook.xml.rels': `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': STYLES,
    ...Object.fromEntries(sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s, !i)])),
  });
}

// An Excel file is a zip of small text files. These are stored without compression, which every program reads.
const TABLE = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (const v of b) c = TABLE[(c ^ v) & 255] ^ c >>> 8; return ~c >>> 0; };
function zip(files) {
  const parts = [], index = []; let at = 0;
  const le = (...f) => { const b = new DataView(new ArrayBuffer(f.reduce((t, [n]) => t + n, 0))); let i = 0; for (const [n, v] of f) { n === 2 ? b.setUint16(i, v, true) : b.setUint32(i, v, true); i += n; } return new Uint8Array(b.buffer); };
  for (const [name, text] of Object.entries(files)) {
    const n = enc.encode(name), d = enc.encode(text), same = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x21], [4, crc(d)], [4, d.length], [4, d.length], [2, n.length], [2, 0]];
    const head = le([4, 0x04034b50], ...same); parts.push(head, n, d);
    index.push(le([4, 0x02014b50], [2, 20], ...same, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]), n); at += head.length + n.length + d.length;
  }
  const size = index.reduce((t, b) => t + b.length, 0), count = index.length / 2, all = [...parts, ...index, le([4, 0x06054b50], [2, 0], [2, 0], [2, count], [2, count], [4, size], [4, at], [2, 0])];
  const out = new Uint8Array(all.reduce((t, b) => t + b.length, 0)); let i = 0; for (const b of all) { out.set(b, i); i += b.length; } return out;
}
