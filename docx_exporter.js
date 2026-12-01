// ============================================================================
// 📄 纯前端原生 .docx (OOXML) 生成引擎 (docx_exporter.js)
// 零外部依赖，兼容本地服务与纯静态 Vercel；生成标准 ZIP/OOXML .docx 文件，
// Microsoft Word / WPS / Apple Pages 零弹窗直接打开，支持自由调整字体、字号与排版。
// ============================================================================

(function () {
  // CRC32 校验表（标准 ZIP 必需）
  const CRC_TABLE = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    CRC_TABLE[i] = c >>> 0;
  }

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  // 构建标准 Store 模式 ZIP（所有 Word/WPS/Pages/macOS 100% 原生支持）
  function buildZipBlob(entries) {
    const enc = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const entry of entries) {
      const nameBytes = enc.encode(entry.name);
      const dataBytes = typeof entry.content === 'string' ? enc.encode(entry.content) : entry.content;
      const crc = crc32(dataBytes);
      const size = dataBytes.length;

      // Local File Header (30 bytes + name)
      const lh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true); // signature
      lv.setUint16(4, 20, true);         // version needed
      lv.setUint16(6, 0x0800, true);     // UTF-8 flag
      lv.setUint16(8, 0, true);          // method 0 = Store
      lv.setUint16(10, 0, true);         // mod time
      lv.setUint16(12, 0x5421, true);    // mod date
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);

      localParts.push(lh, dataBytes);

      // Central Directory Header (46 bytes + name)
      const ch = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0x5421, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);

      centralParts.push(ch);
      offset += lh.length + dataBytes.length;
    }

    const centralOffset = offset;
    let centralSize = 0;
    for (const c of centralParts) centralSize += c.length;

    // End of Central Directory Record (22 bytes)
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, centralOffset, true);
    ev.setUint16(20, 0, true);

    const allParts = [...localParts, ...centralParts, eocd];
    let totalLen = 0;
    for (const p of allParts) totalLen += p.length;
    const out = new Uint8Array(totalLen);
    let pos = 0;
    for (const p of allParts) {
      out.set(p, pos);
      pos += p.length;
    }
    return new Blob([out], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });
  }

  function xmlEsc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  // 把含 LaTeX/Markdown 的文本转为干净易读的 Word 文本（支持上标、常用数学符号）
  function cleanMathForWord(str) {
    let s = String(str == null ? '' : str);
    s = s.replace(/\$\$([\s\S]*?)\$\$/g, '$1');
    s = s.replace(/\$([^$]+?)\$/g, '$1');
    s = s.replace(/\\text\{([^}]*)\}/g, '$1');
    s = s.replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)');
    s = s.replace(/\\times/g, '×')
      .replace(/\\div/g, '÷')
      .replace(/\\pm/g, '±')
      .replace(/\\pi/g, 'π')
      .replace(/\\le/g, '≤')
      .replace(/\\ge/g, '≥')
      .replace(/\\neq/g, '≠')
      .replace(/\\approx/g, '≈')
      .replace(/\\cdot/g, '·')
      .replace(/\\circ/g, '°')
      .replace(/\\angle/g, '∠')
      .replace(/\\triangle/g, '△')
      .replace(/\\sqrt\{([^}]*)\}/g, '√($1)')
      .replace(/\\left|\\right/g, '');

    // 常见简单上标转 Unicode（如 ^2 -> ², ^3 -> ³, ^n -> ⁿ）
    const supMap = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', 'n': 'ⁿ', '+': '⁺', '-': '⁻' };
    s = s.replace(/\^\{([0-9n+\-]+)\}/g, (_, g) => g.split('').map(c => supMap[c] || c).join(''));
    s = s.replace(/\^([0-9n])/g, (_, c) => supMap[c] || ('^' + c));

    // 清理多余 Markdown 语法和重复冒号（保留首尾有意空格，避免相邻 Run 粘连）
    s = s.replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/：+/g, '：')
      .replace(/：\s*:/g, '：')
      .replace(/:\s*：/g, '：');
    return s;
  }

  // 构建单段 Word XML（支持加粗片段数组、字号半点单位、颜色、底纹、边框、段前段后距、对齐）
  function wRun(text, opts = {}) {
    const clean = cleanMathForWord(text);
    const sz = opts.sz || 21; // 21 = 10.5pt (五号)
    const font = opts.font || '微软雅黑';
    const rPr = [
      `<w:rFonts w:ascii="${font}" w:eastAsia="${font}" w:hAnsi="${font}" w:cs="${font}"/>`,
      opts.bold ? '<w:b/>' : '',
      opts.italic ? '<w:i/>' : '',
      opts.strike ? '<w:strike/>' : '',
      opts.color ? `<w:color w:val="${opts.color}"/>` : '',
      `<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>`
    ].filter(Boolean).join('');

    const lines = clean.split('\n');
    const body = lines.map((ln, i) => `${i > 0 ? '<w:br/>' : ''}<w:t xml:space="preserve">${xmlEsc(ln)}</w:t>`).join('');
    return `<w:r><w:rPr>${rPr}</w:rPr>${body}</w:r>`;
  }

  function wPara(runsOrText, opts = {}) {
    const pPrParts = [];
    if (opts.align) pPrParts.push(`<w:jc w:val="${opts.align}"/>`);
    if (opts.keepNext) pPrParts.push('<w:keepNext/>');
    if (opts.keepLines) pPrParts.push('<w:keepLines/>');
    if (opts.pageBreakBefore) pPrParts.push('<w:pageBreakBefore/>');
    if (opts.indentLeft || opts.hanging) {
      pPrParts.push(`<w:ind${opts.indentLeft ? ` w:left="${opts.indentLeft}"` : ''}${opts.hanging ? ` w:hanging="${opts.hanging}"` : ''}/>`);
    }
    pPrParts.push(`<w:spacing w:before="${opts.before != null ? opts.before : 40}" w:after="${opts.after != null ? opts.after : 70}" w:line="${opts.line || 310}" w:lineRule="auto"/>`);
    if (opts.shading) {
      pPrParts.push(`<w:shd w:val="clear" w:color="auto" w:fill="${opts.shading}"/>`);
    }
    if (opts.borderBottom || opts.borderLeft || opts.borderBox) {
      const bParts = [];
      if (opts.borderBox) {
        const c = opts.borderColor || 'CBD5E1';
        bParts.push(`<w:top w:val="single" w:sz="4" w:space="4" w:color="${c}"/>`);
        bParts.push(`<w:left w:val="single" w:sz="4" w:space="6" w:color="${c}"/>`);
        bParts.push(`<w:bottom w:val="single" w:sz="4" w:space="4" w:color="${c}"/>`);
        bParts.push(`<w:right w:val="single" w:sz="4" w:space="6" w:color="${c}"/>`);
      } else {
        if (opts.borderLeft) bParts.push(`<w:left w:val="single" w:sz="${opts.borderLeftSz || 18}" w:space="6" w:color="${opts.borderLeft}"/>`);
        if (opts.borderBottom) bParts.push(`<w:bottom w:val="${opts.borderBottomVal || 'single'}" w:sz="${opts.borderBottomSz || 6}" w:space="4" w:color="${opts.borderBottom}"/>`);
      }
      pPrParts.push(`<w:pBdr>${bParts.join('')}</w:pBdr>`);
    }
    const content = Array.isArray(runsOrText) ? runsOrText.join('') : wRun(runsOrText, opts);
    return `<w:p><w:pPr>${pPrParts.join('')}</w:pPr>${content}</w:p>`;
  }

  // 构建标准 Word 表格（用于横排选项 4列/2列、英语双栏词表、提问总单表格）
  // A4 宽 11906 twips，左右边距各 1134 twips (20mm) -> 可用内容宽度 9638 twips
  function wTable(rows, colWidths, opts = {}) {
    const borderVal = opts.borderless ? 'none' : 'single';
    const borderColor = opts.borderColor || 'CBD5E1';
    const borderSz = opts.borderless ? 0 : 4;
    const gridXml = colWidths.map(w => `<w:gridCol w:w="${w}"/>`).join('');
    const totalW = colWidths.reduce((a, b) => a + b, 0);

    const rowsXml = rows.map((row, rIdx) => {
      const cellsXml = row.map((cell, cIdx) => {
        const w = colWidths[cIdx] || 2400;
        const isHeader = opts.headerRow && rIdx === 0;
        const fill = (cell && typeof cell === 'object' && cell.fill) || (isHeader ? 'F1F5F9' : '');
        const inner = (cell && typeof cell === 'object' && cell.xml)
          ? cell.xml
          : wPara(typeof cell === 'object' ? (cell.text || '') : String(cell || ''), {
              bold: isHeader || (cell && cell.bold),
              sz: opts.sz || 20,
              before: opts.cellBefore != null ? opts.cellBefore : 30,
              after: opts.cellAfter != null ? opts.cellAfter : 30,
              line: opts.cellLine || 280,
              align: (cell && cell.align) || (isHeader ? 'left' : undefined),
              color: (cell && cell.color) || undefined
            });
        return `<w:tc>
          <w:tcPr>
            <w:tcW w:w="${w}" w:type="dxa"/>
            ${fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : ''}
            <w:tcMar>
              <w:top w:w="${opts.padY != null ? opts.padY : 60}" w:type="dxa"/>
              <w:bottom w:w="${opts.padY != null ? opts.padY : 60}" w:type="dxa"/>
              <w:left w:w="${opts.padX != null ? opts.padX : 90}" w:type="dxa"/>
              <w:right w:w="${opts.padX != null ? opts.padX : 90}" w:type="dxa"/>
            </w:tcMar>
            <w:vAlign w:val="center"/>
          </w:tcPr>
          ${inner}
        </w:tc>`;
      }).join('');
      return `<w:tr><w:trPr><w:cantSplit/>${opts.headerRow && rIdx === 0 ? '<w:tblHeader/>' : ''}</w:trPr>${cellsXml}</w:tr>`;
    }).join('');

    return `<w:tbl>
      <w:tblPr>
        <w:tblW w:w="${totalW}" w:type="dxa"/>
        <w:tblBorders>
          <w:top w:val="${borderVal}" w:sz="${borderSz}" w:space="0" w:color="${borderColor}"/>
          <w:left w:val="${borderVal}" w:sz="${borderSz}" w:space="0" w:color="${borderColor}"/>
          <w:bottom w:val="${borderVal}" w:sz="${borderSz}" w:space="0" w:color="${borderColor}"/>
          <w:right w:val="${borderVal}" w:sz="${borderSz}" w:space="0" w:color="${borderColor}"/>
          <w:insideH w:val="${opts.insideH || borderVal}" w:sz="${borderSz}" w:space="0" w:color="${borderColor}"/>
          <w:insideV w:val="${opts.insideV || borderVal}" w:sz="${borderSz}" w:space="0" w:color="${borderColor}"/>
        </w:tblBorders>
        <w:tblLayout w:type="fixed"/>
      </w:tblPr>
      <w:tblGrid>${gridXml}</w:tblGrid>
      ${rowsXml}
    </w:tbl>`;
  }

  function createDocxBlob(bodyXml) {
    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;

    const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

    const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="微软雅黑" w:eastAsia="微软雅黑" w:hAnsi="微软雅黑" w:cs="微软雅黑"/>
        <w:sz w:val="21"/><w:szCs w:val="21"/>
        <w:color w:val="111827"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:after="80" w:line="310" w:lineRule="auto"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
  </w:style>
</w:styles>`;

    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyXml}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1020" w:right="1134" w:bottom="1020" w:left="1134" w:header="720" w:footer="720" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

    return buildZipBlob([
      { name: '[Content_Types].xml', content: contentTypes },
      { name: '_rels/.rels', content: rels },
      { name: 'word/_rels/document.xml.rels', content: docRels },
      { name: 'word/styles.xml', content: stylesXml },
      { name: 'word/document.xml', content: documentXml }
    ]);
  }

  function downloadBlob(blob, fileName) {
    const safe = String(fileName || '文档.docx').replace(/[\\/:*?"<>|]/g, '_');
    const finalName = safe.toLowerCase().endsWith('.docx') ? safe : safe + '.docx';
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = finalName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  window.SimpleDocx = {
    wRun,
    wPara,
    wTable,
    cleanMathForWord,
    createDocxBlob,
    downloadBlob
  };
})();
