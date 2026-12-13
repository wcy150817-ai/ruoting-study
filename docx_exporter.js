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
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  // 平衡花括号参数提取辅助（支持嵌套，如 \frac{\sqrt{3}}{2}、\frac{W_{有}}{W_{总}}）
  function readBraceGroup(str, startIdx) {
    let i = startIdx;
    while (i < str.length && str[i] === ' ') i++;
    if (str[i] !== '{') return null;
    let depth = 0;
    for (let j = i; j < str.length; j++) {
      if (str[j] === '\\' && j + 1 < str.length) { j++; continue; }
      if (str[j] === '{') depth++;
      else if (str[j] === '}') {
        depth--;
        if (depth === 0) return { content: str.slice(i + 1, j), end: j + 1 };
      }
    }
    return null;
  }

  function replaceLatexCmd1(str, cmd, fn) {
    const token = '\\' + cmd;
    let out = '';
    let i = 0;
    while (i < str.length) {
      const pos = str.indexOf(token, i);
      if (pos === -1) { out += str.slice(i); break; }
      const after = pos + token.length;
      if (after < str.length && /[a-zA-Z]/.test(str[after])) {
        out += str.slice(i, after);
        i = after;
        continue;
      }
      const g = readBraceGroup(str, after);
      if (!g) {
        out += str.slice(i, after);
        i = after;
        continue;
      }
      out += str.slice(i, pos) + fn(g.content);
      i = g.end;
    }
    return out;
  }

  function replaceLatexCmd2(str, cmd, fn) {
    const token = '\\' + cmd;
    let out = '';
    let i = 0;
    while (i < str.length) {
      const pos = str.indexOf(token, i);
      if (pos === -1) { out += str.slice(i); break; }
      const after = pos + token.length;
      if (after < str.length && /[a-zA-Z]/.test(str[after])) {
        out += str.slice(i, after);
        i = after;
        continue;
      }
      const g1 = readBraceGroup(str, after);
      const g2 = g1 ? readBraceGroup(str, g1.end) : null;
      if (!g1 || !g2) {
        out += str.slice(i, after);
        i = after;
        continue;
      }
      const prevChar = pos > 0 ? str[pos - 1] : '';
      const nextChar = g2.end < str.length ? str[g2.end] : '';
      out += str.slice(i, pos) + fn(g1.content, g2.content, prevChar, nextChar);
      i = g2.end;
    }
    return out;
  }

  // 把含 LaTeX/Markdown 的文本转为干净易读的 Word 文本（支持嵌套分式、根号、上下标、理化公式与常用符号）
  function cleanMathForWord(str) {
    let s = String(str == null ? '' : str);
    // 1. 剥离 $$...$$ 与 $...$ 公式定界符（保留转义 \$；用占位符避免低版本 Safari/X5 不支持的 (?<!) 断言）
    const ESC_DOLLAR = '\uE001';
    s = s.replace(/\\\$/g, ESC_DOLLAR);
    s = s.replace(/\$\$([\s\S]*?)\$\$/g, '$1');
    s = s.replace(/\$([^$\n]+?)\$/g, '$1');
    s = s.replace(/\uE001/g, '\\$');

    // 2. 先处理 \begin{cases}...\end{cases} 方程组/分段函数
    s = s.replace(/\\begin\{cases\}([\s\S]*?)\\end\{cases\}/g, (_, body) => {
      const lines = body
        .split(/\\\\/)
        .map(x => x.replace(/&/g, ' ').trim())
        .filter(Boolean);
      return '{ ' + lines.join('；') + ' }';
    });

    // 3. 处理 \left / \right（必须在 \le / \ge 之前，防止把 \left 误替换成 ≤ft！）
    s = s.replace(/\\(?:left|right)(?![a-zA-Z])\.?/g, '');

    // 4. 处理度数 ^\circ / ^{\circ} / \circ（先吞掉 ^，避免输出 126^°）
    s = s.replace(/\^\s*\{\s*\\circ\s*\}/g, '°')
      .replace(/\^\s*\\circ(?![a-zA-Z])/g, '°')
      .replace(/\\degree(?![a-zA-Z])/g, '°')
      .replace(/\\circ(?![a-zA-Z])/g, '°')
      .replace(/\^°/g, '°');

    // 5. 处理带花括号的结构命令（循环几轮以兼容多层嵌套）
    const supMap = {
      '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
      'n': 'ⁿ', 'i': 'ⁱ', '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾'
    };
    const subMap = {
      '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
      '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎',
      'a': 'ₐ', 'e': 'ₑ', 'o': 'ₒ', 'x': 'ₓ', 'n': 'ₙ', 'i': 'ᵢ', 'j': 'ⱼ'
    };
    const toSup = t => t.split('').map(c => supMap[c] || c).join('');
    const toSub = t => t.split('').map(c => subMap[c] || c).join('');
    const isSimpleToken = t => /^[a-zA-Z0-9πΔαβγθλωρηΩ√∛]+(?:[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ₀₁₂₃₄₅₆₇₈₉°])*$/.test(t.trim());

    for (let pass = 0; pass < 4; pass++) {
      const before = s;
      // 文本/字体壳命令
      for (const cmd of ['text', 'textrm', 'mathrm', 'mathbf', 'boldsymbol', 'textbf', 'textit', 'mathit', 'mathsf', 'operatorname', 'boxed']) {
        s = replaceLatexCmd1(s, cmd, inner => inner);
      }
      // 化学反应条件箭头与等号（支持可选下方条件 \xrightarrow[叶绿体]{光能}）
      s = s.replace(/\\xrightarrow\[([^\]]*)\]/g, (_, sub) => `\\__XARROW_SUB__${sub.trim()}\\__XARROW_END__`);
      s = s.replace(/\\__XARROW_SUB__([\s\S]*?)\\__XARROW_END__\{([^{}]*)\}/g, (_, sub, top) => {
        const parts = [top.trim(), sub.trim()].filter(Boolean);
        return parts.length ? `—(${parts.join('/')})→` : '→';
      });
      s = s.replace(/\\xlongequal\[([^\]]*)\]/g, (_, sub) => `\\__XEQ_SUB__${sub.trim()}\\__XEQ_END__`);
      s = s.replace(/\\__XEQ_SUB__([\s\S]*?)\\__XEQ_END__\{([^{}]*)\}/g, (_, sub, top) => {
        const parts = [top.trim(), sub.trim()].filter(Boolean);
        return parts.length ? `=(${parts.join('/')})=` : '==';
      });
      s = replaceLatexCmd1(s, 'xrightarrow', cond => cond.trim() ? `—(${cond.trim()})→` : '→');
      s = replaceLatexCmd1(s, 'xlongequal', cond => cond.trim() ? `=(${cond.trim()})=`: '==');
      // 化合价 / 上标标注 / 弧符号
      s = replaceLatexCmd2(s, 'stackrel', (top, base) => `${base}(${top.trim()}价)`.replace(/价\)价/g, '价)'));
      s = replaceLatexCmd2(s, 'overset', (top, base) => {
        if (/\\frown/.test(top)) return `⌒${base.trim()}`;
        return `${base.trim()}(${top.trim()})`;
      });
      // 平均数 \bar{x} / \overline{AB}
      s = replaceLatexCmd1(s, 'bar', inner => {
        const t = inner.trim();
        return t.length === 1 ? t + '\u0304' : t;
      });
      s = replaceLatexCmd1(s, 'overline', inner => inner.trim());
      // \underbrace{99...9}_{6个9}
      s = replaceLatexCmd1(s, 'underbrace', inner => inner.trim());
      // n 次根号 \sqrt[3]{a}
      s = s.replace(/\\sqrt\[([^\]]+)\]/g, (_, deg) => {
        const d = deg.trim();
        return d === '3' ? '∛\\__SQRTBODY__' : `${toSup(d)}√\\__SQRTBODY__`;
      });
      s = replaceLatexCmd1(s, '__SQRTBODY__', inner => {
        const t = inner.trim();
        return isSimpleToken(t) ? t : `(${t})`;
      });
      // 二次根号 \sqrt{...}
      s = replaceLatexCmd1(s, 'sqrt', inner => {
        const t = inner.trim();
        if (!t || /^\\quad$/.test(t)) return '√(  )';
        return isSimpleToken(t) ? `√${t}` : `√(${t})`;
      });
      // 分式 \frac / \dfrac / \tfrac（带分数如 3\frac{1}{2} -> 3又1/2；后接字母如 \frac{1}{2}a -> (1/2)a 防歧义）
      for (const fcmd of ['frac', 'dfrac', 'tfrac']) {
        s = replaceLatexCmd2(s, fcmd, (num, den, prevChar, nextChar) => {
          const n = num.trim();
          const d = den.trim();
          if (/[0-9]/.test(prevChar) && /^\d+$/.test(n) && /^\d+$/.test(d)) {
            return `又${n}/${d}`;
          }
          const ns = isSimpleToken(n) ? n : `(${n})`;
          const ds = isSimpleToken(d) ? d : `(${d})`;
          const core = `${ns}/${ds}`;
          return /[a-zA-Z]/.test(nextChar) ? `(${core})` : core;
        });
      }
      if (s === before) break;
    }

    // 6. 常用数学/物理/化学符号（全部加 (?![a-zA-Z]) 防止前缀误伤，如 \cdot 不伤 \cdots）
    const symRules = [
      [/\\cdots(?![a-zA-Z])/g, '…'],
      [/\\ldots(?![a-zA-Z])/g, '…'],
      [/\\dots(?![a-zA-Z])/g, '…'],
      [/\\times(?![a-zA-Z])/g, '×'],
      [/\\div(?![a-zA-Z])/g, '÷'],
      [/\\pm(?![a-zA-Z])/g, '±'],
      [/\\mp(?![a-zA-Z])/g, '∓'],
      [/\\cdoth(?![a-zA-Z])/g, '·h'],
      [/\\cdot(?![a-zA-Z])/g, '·'],
      [/\\leq?(?![a-zA-Z])/g, '≤'],
      [/\\geq?(?![a-zA-Z])/g, '≥'],
      [/\\neq?(?![a-zA-Z])/g, '≠'],
      [/\\approx(?![a-zA-Z])/g, '≈'],
      [/\\equiv(?![a-zA-Z])/g, '≡'],
      [/\\cong(?![a-zA-Z])/g, '≌'],
      [/\\sim(?![a-zA-Z])/g, '~'],
      [/\\propto(?![a-zA-Z])/g, '∝'],
      [/\\angle(?![a-zA-Z])/g, '∠'],
      [/\\triangle(?![a-zA-Z])/g, '△'],
      [/\\parallel(?![a-zA-Z])/g, '∥'],
      [/\\perp(?![a-zA-Z])/g, '⊥'],
      [/\\odot(?![a-zA-Z])/g, '⊙'],
      [/\\frown(?![a-zA-Z])/g, '⌒'],
      [/\\therefore(?![a-zA-Z])/g, '∴'],
      [/\\because(?![a-zA-Z])/g, '∵'],
      [/\\iff(?![a-zA-Z])/g, '⇔'],
      [/\\implies(?![a-zA-Z])/g, '⇒'],
      [/\\Rightarrow(?![a-zA-Z])/g, '⇒'],
      [/\\Leftarrow(?![a-zA-Z])/g, '⇐'],
      [/\\leftrightarrow(?![a-zA-Z])/g, '↔'],
      [/\\rightarrow(?![a-zA-Z])/g, '→'],
      [/\\leftarrow(?![a-zA-Z])/g, '←'],
      [/\\to(?![a-zA-Z])/g, '→'],
      [/\\uparrow(?![a-zA-Z])/g, '↑'],
      [/\\downarrow(?![a-zA-Z])/g, '↓'],
      [/\\infty(?![a-zA-Z])/g, '∞'],
      [/\\notin(?![a-zA-Z])/g, '∉'],
      [/\\in(?![a-zA-Z])/g, '∈'],
      [/\\subset(?![a-zA-Z])/g, '⊂'],
      [/\\cup(?![a-zA-Z])/g, '∪'],
      [/\\cap(?![a-zA-Z])/g, '∩'],
      [/\\emptyset(?![a-zA-Z])/g, '∅'],
      [/\\mum(?![a-zA-Z])/g, 'μm'],
      [/\\Delta(?![a-zA-Z])/g, 'Δ'],
      [/\\Omega(?![a-zA-Z])/g, 'Ω'],
      [/\\Sigma(?![a-zA-Z])/g, 'Σ'],
      [/\\Phi(?![a-zA-Z])/g, 'Φ'],
      [/\\alpha(?![a-zA-Z])/g, 'α'],
      [/\\beta(?![a-zA-Z])/g, 'β'],
      [/\\gamma(?![a-zA-Z])/g, 'γ'],
      [/\\delta(?![a-zA-Z])/g, 'δ'],
      [/\\theta(?![a-zA-Z])/g, 'θ'],
      [/\\lambda(?![a-zA-Z])/g, 'λ'],
      [/\\mu(?![a-zA-Z])/g, 'μ'],
      [/\\pi(?![a-zA-Z])/g, 'π'],
      [/\\rho(?![a-zA-Z])/g, 'ρ'],
      [/\\sigma(?![a-zA-Z])/g, 'σ'],
      [/\\phi(?![a-zA-Z])/g, 'φ'],
      [/\\omega(?![a-zA-Z])/g, 'ω'],
      [/\\eta(?![a-zA-Z])/g, 'η'],
      [/\\(sin|cos|tan|cot|sec|csc|log|ln|lg|max|min|lim|mod)(?![a-zA-Z])/g, '$1'],
      [/\\q?quad(?![a-zA-Z])/g, '  '],
      [/\\[;,:! ]/g, ' '],
      [/\\%/g, '%'],
      [/\\_/g, '_'],
      [/\\&/g, '&'],
      [/\\#/g, '#'],
      [/\\\$/g, '$'],
      [/\\\{/g, '{'],
      [/\\\}/g, '}'],
      [/\\\\/g, '；'],
    ];
    for (const [re, rep] of symRules) s = s.replace(re, rep);

    // 7. 上标/下标转 Unicode（含花括号分组，如 ^{2n} -> ²ⁿ，_{|m|} -> 简洁括号，H_2O -> H₂O）
    s = s.replace(/\{\}\^/g, '^');
    s = s.replace(/\^\{([^{}]+)\}/g, (_, g) => {
      const t = g.trim();
      if ([...t].every(c => supMap[c])) return toSup(t);
      return `^(${t})`;
    });
    s = s.replace(/\^([0-9n])/g, (_, c) => supMap[c] || ('^' + c));

    s = s.replace(/_\{([^{}]+)\}/g, (_, g) => {
      const t = g.trim();
      if ([...t].every(c => subMap[c])) return toSub(t);
      return `(${t})`;
    });
    s = s.replace(/([A-Za-z)\]])_([0-9]+)(?![0-9_])/g, (_, pre, d) => pre + toSub(d));

    // 8. 清理多余 Markdown 语法、连空格和重复冒号（保留首尾有意空格，避免相邻 Run 粘连）
    s = s.replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/[ ]{2,}(?=\S)/g, ' ')
      .replace(/([∠△]) (?=[A-Z])/g, '$1')
      .replace(/(\d) (?=%)/g, '$1')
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
    // 严格遵循 ECMA-376 CT_PPr 元素顺序: keepNext -> keepLines -> pageBreakBefore -> pBdr -> shd -> spacing -> ind -> jc
    const pPrParts = [];
    if (opts.keepNext) pPrParts.push('<w:keepNext/>');
    if (opts.keepLines) pPrParts.push('<w:keepLines/>');
    if (opts.pageBreakBefore) pPrParts.push('<w:pageBreakBefore/>');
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
    if (opts.shading) {
      pPrParts.push(`<w:shd w:val="clear" w:color="auto" w:fill="${opts.shading}"/>`);
    }
    pPrParts.push(`<w:spacing w:before="${opts.before != null ? opts.before : 40}" w:after="${opts.after != null ? opts.after : 70}" w:line="${opts.line || 310}" w:lineRule="auto"/>`);
    if (opts.indentLeft || opts.hanging) {
      pPrParts.push(`<w:ind${opts.indentLeft ? ` w:left="${opts.indentLeft}"` : ''}${opts.hanging ? ` w:hanging="${opts.hanging}"` : ''}/>`);
    }
    if (opts.align) pPrParts.push(`<w:jc w:val="${opts.align}"/>`);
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
        <w:color w:val="1E293B"/>
        <w:sz w:val="20"/><w:szCs w:val="20"/>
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

  // ==========================================================================
  // 🎨 全站统一出版级 DOCX 排版设计系统（所有模块共用，确保版式/字号/配色/横排选项 100% 一致）
  // A4 竖版可用内容宽度 = 9638 twips；主色深蓝 1E3A8A；正文字号 10pt (sz=20)；纯文本复选框 □ / ■
  // ==========================================================================
  const STYLE = {
    CONTENT_W: 9638,
    PRIMARY: '1E3A8A',
    INK: '0F172A',
    TEXT: '1E293B',
    MUTED: '64748B',
    TITLE_SZ: 32,   // 16pt
    SEC_SZ: 24,     // 12pt
    STEM_SZ: 21,    // 10.5pt
    BODY_SZ: 20,    // 10pt
    META_SZ: 18     // 9pt
  };

  const TONE_MAP = {
    indigo: { label: '3730A3', text: '1E1B4B', bg: 'F5F3FF', border: '4F46E5' },
    blue:   { label: '1E3A8A', text: '1E293B', bg: 'EFF6FF', border: '1E3A8A' },
    red:    { label: '9F1239', text: '881337', bg: 'FFF1F2', border: 'E11D48' },
    green:  { label: '065F46', text: '065F46', bg: 'ECFDF5', border: '10B981' },
    amber:  { label: '92400E', text: '78350F', bg: 'FFFBEB', border: 'D97706' }
  };

  function cleanColon(str) {
    return String(str == null ? '' : str)
      .replace(/：+/g, '：')
      .replace(/：\s*:/g, '：')
      .replace(/:\s*：/g, '：')
      .replace(/^[•·\-]\s*/, '')
      .trim();
  }

  function getStudentName() {
    try {
      const nick = window.AUTH_STATE && window.AUTH_STATE.user && window.AUTH_STATE.user.nickname;
      return nick ? String(nick).trim() : '';
    } catch (_) {
      return '';
    }
  }

  // ① 统一文档页眉（大标题 + 副标题 + 日期/状态/签字线 + 底部 1.5pt 实黑分割线）
  function docHeader(title, subtitle, metaLine) {
    const todayStr = new Date().toLocaleDateString('zh-CN');
    const stuName = getStudentName() || '____________';
    const out = [];
    out.push(wPara(title, {
      align: 'center', bold: true, sz: STYLE.TITLE_SZ, color: STYLE.INK, before: 0, after: 80
    }));
    if (subtitle) {
      if (Array.isArray(subtitle)) {
        out.push(wPara(subtitle, { align: 'center', before: 0, after: 45 }));
      } else {
        out.push(wPara(subtitle, { align: 'center', sz: 19, color: '475569', before: 0, after: 45 }));
      }
    }
    const meta = metaLine || `日期：${todayStr}     姓名：${stuName}     家长签字：____________`;
    out.push(wPara(meta, {
      align: 'center', sz: STYLE.META_SZ, color: '475569', before: 0, after: 140,
      borderBottom: STYLE.INK, borderBottomSz: 12
    }));
    return out;
  }

  // ② 统一浅蓝左竖条章节标题栏（全站所有大题/板块共用）
  function secHead(num, title, note) {
    const prefix = num ? `${num}、` : '';
    return wPara([
      wRun(`${prefix}${title}`, { bold: true, sz: STYLE.SEC_SZ, color: STYLE.PRIMARY }),
      note ? wRun(`   （${note}）`, { sz: STYLE.META_SZ, color: STYLE.MUTED }) : ''
    ], {
      before: 180, after: 90, keepNext: true,
      shading: 'EFF6FF', borderLeft: STYLE.PRIMARY, borderLeftSz: 24
    });
  }

  // ③ 统一语义强调色条盒（靶心 / 避坑排雷 / 听讲雷达 / 注意事项）
  function calloutBox(label, text, tone = 'indigo') {
    const t = TONE_MAP[tone] || TONE_MAP.indigo;
    return wPara([
      label ? wRun(`【${label}】 `, { bold: true, sz: STYLE.BODY_SZ, color: t.label }) : '',
      wRun(cleanColon(text), { sz: STYLE.BODY_SZ, color: t.text, bold: tone === 'indigo' })
    ], {
      shading: t.bg, borderLeft: t.border, borderLeftSz: 18, before: 55, after: 80
    });
  }

  // ④ 统一虚线答题/演算横线
  function blankLines(count = 3) {
    const out = [];
    for (let i = 0; i < count; i++) {
      out.push(wPara(' ', {
        borderBottom: '94A3B8', borderBottomVal: 'dashed', borderBottomSz: 4, before: 120, after: 40
      }));
    }
    return out;
  }

  // ⑤ 统一智能横排题目块（选择题自动 4列/2列/竖排；判断题统一 2列；主观题自动附虚线答题区；支持紧跟解析模式）
  function renderQuestionBlock(idx, q, opts = {}) {
    const letters = ['A', 'B', 'C', 'D'];
    const out = [];
    const normType = String(q.type || 'CHOICE').toUpperCase();
    const isChoice = normType === 'CHOICE' && Array.isArray(q.options) && q.options.length > 0;
    const isTf = normType === 'TF';
    const rawPrompt = cleanColon(String(q.prompt || q.q || '').replace(/^判断正误[：:]\s*/, ''));
    const hasParen = /[（(]\s*[）)]\s*$/.test(rawPrompt);
    const scoreTag = q.score ? `（${q.score}分）` : '';
    const metaTag = opts.metaPrefix ? `[${opts.metaPrefix}] ` : '';

    if (opts.metaLine) {
      out.push(wPara(opts.metaLine, { sz: 17, color: STYLE.MUTED, before: 70, after: 15, keepNext: true }));
    }

    const stemSuffix = (isChoice || isTf)
      ? `${isTf ? '（判断对错）' : ''}${hasParen ? '' : '（      ）'}`
      : '';
    out.push(wPara(
      `${idx}. ${scoreTag}${metaTag}${rawPrompt}${stemSuffix}`,
      { bold: true, sz: STYLE.STEM_SZ, color: STYLE.INK, before: opts.metaLine ? 10 : 90, after: 40, keepNext: true }
    ));

    if (isChoice) {
      const cleanedOpts = q.options.map((o, oi) => {
        const cleanO = cleanMathForWord(o).trim();
        const hasPrefix = /^[A-D][.、．\s]/.test(cleanO);
        return hasPrefix ? cleanO : `${letters[oi] || 'A'}. ${cleanO}`;
      });
      const maxLen = Math.max(...q.options.map(o => cleanMathForWord(o).replace(/\s/g, '').length));
      if (maxLen <= 12 && cleanedOpts.length <= 4) {
        out.push(wTable(
          [[cleanedOpts[0] || '', cleanedOpts[1] || '', cleanedOpts[2] || '', cleanedOpts[3] || '']],
          [2409, 2409, 2410, 2410],
          { borderless: true, sz: STYLE.BODY_SZ, padY: 30, padX: 60 }
        ));
      } else if (maxLen <= 24 && cleanedOpts.length <= 4) {
        out.push(wTable(
          [[cleanedOpts[0] || '', cleanedOpts[1] || ''], [cleanedOpts[2] || '', cleanedOpts[3] || '']],
          [4819, 4819],
          { borderless: true, sz: STYLE.BODY_SZ, padY: 30, padX: 60 }
        ));
      } else {
        cleanedOpts.forEach(o => out.push(wPara(o, { indentLeft: 320, sz: STYLE.BODY_SZ, before: 15, after: 25 })));
      }
    } else if (isTf) {
      out.push(wTable(
        [['□ 说法正确（√）', '□ 说法有误（×）']],
        [4819, 4819],
        { borderless: true, sz: STYLE.BODY_SZ, padY: 30, padX: 60 }
      ));
    } else if (!opts.inlineAnswer) {
      out.push(...blankLines(opts.blankLineCount || 3));
    }

    if (opts.inlineAnswer) {
      const ansLines = [];
      if (opts.answerText) ansLines.push(wRun(`【标准答案】${opts.answerText}`, { bold: true, sz: 19, color: STYLE.PRIMARY }));
      if (opts.solutionSteps) ansLines.push(wRun(`\n【解题步骤】${opts.solutionSteps}`, { sz: 19, color: STYLE.TEXT }));
      if (opts.explanation) ansLines.push(wRun(`\n【解析防坑】${opts.explanation}`, { sz: 19, color: '475569' }));
      if (ansLines.length) {
        out.push(wPara(ansLines, {
          shading: 'F8FAFC', borderLeft: '64748B', borderLeftSz: 12, indentLeft: 240, before: 35, after: 75
        }));
      }
    }

    return out;
  }

  // ⑥ 统一独立分页参考答案页眉
  function answerPageBanner(subTitle) {
    return [
      wPara('参考答案与家长抽查核对页', {
        pageBreakBefore: true, align: 'center', bold: true, sz: 28, color: STYLE.INK, before: 0, after: 40
      }),
      wPara(`${subTitle || ''}（建议折起或单独裁剪，防偷看）`, {
        align: 'center', sz: STYLE.META_SZ, color: STYLE.MUTED, before: 0, after: 120,
        borderBottom: '475569', borderBottomVal: 'dashed', borderBottomSz: 8
      })
    ];
  }

  // ⑦ 通用 DOM 结构转统一排版原生 .docx（替代所有旧版伪 HTML .doc 导出！）
  function exportDomToDocx(el, title, subtitle, fileName) {
    if (!el) return;
    const clone = el.cloneNode(true);
    clone.querySelectorAll('button:not(.drill-big-card), .no-print, .comm-segmented-bar, .drill-nav-header, .qbank-filter-bar, .qbank-add-drawer, .universal-page-bar, .answer-mask-box, input, select, textarea, svg, style, script').forEach(n => n.remove());

    const parts = [];
    parts.push(...docHeader(title || '学习资料导出', subtitle || ''));

    const cnNums = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
    let hCount = 0;
    const bodyParts = [];

    const cleanTxt = (n) => String((n && n.textContent) || '').replace(/\s+/g, ' ').trim();

    const walk = (node) => {
      if (!node) return;
      if (node.nodeType === 3) {
        const t = String(node.textContent || '').replace(/\s+/g, ' ').trim();
        if (t.length >= 2) bodyParts.push(wPara(t, { sz: STYLE.BODY_SZ, color: STYLE.TEXT, before: 25, after: 45 }));
        return;
      }
      if (node.nodeType !== 1) return;
      const tag = node.tagName.toLowerCase();
      const cls = String(node.className || '');

      // 跳过隐藏的交互弹层
      if (node.style && node.style.display === 'none') return;

      // 导航大卡片（如 错题与习惯 HOME 的 .drill-big-card）
      if (cls.includes('drill-big-card')) {
        const cTitle = cleanTxt(node.querySelector('.drill-card-title'));
        const cSub = cleanTxt(node.querySelector('.drill-card-sub'));
        const cFoot = cleanTxt(node.querySelector('.drill-card-footer'));
        if (cTitle) {
          bodyParts.push(secHead(cnNums[hCount++] || String(hCount), cTitle));
          if (cSub) bodyParts.push(wPara(cSub, { sz: STYLE.BODY_SZ, color: STYLE.TEXT, before: 25, after: 40 }));
          if (cFoot) bodyParts.push(wPara(`说明：${cFoot}`, { sz: STYLE.META_SZ, color: STYLE.MUTED, before: 10, after: 60 }));
        }
        return;
      }

      if (tag === 'table') {
        const trEls = Array.from(node.querySelectorAll('tr'));
        if (!trEls.length) return;
        const maxCols = Math.max(1, ...trEls.map(tr => tr.children.length));
        const colW = Math.floor(STYLE.CONTENT_W / maxCols);
        const colWidths = Array.from({ length: maxCols }, (_, i) => i === maxCols - 1 ? STYLE.CONTENT_W - colW * (maxCols - 1) : colW);
        const rows = trEls.map(tr => {
          const cells = Array.from(tr.children).map(td => cleanMathForWord(cleanTxt(td)));
          while (cells.length < maxCols) cells.push('');
          return cells.slice(0, maxCols);
        });
        const hasTh = trEls[0] && trEls[0].querySelector('th');
        bodyParts.push(wTable(rows, colWidths, { headerRow: Boolean(hasTh), sz: 19, padY: 50, padX: 75 }));
        return;
      }

      if (tag === 'h1' || tag === 'h2' || cls.includes('aub-unit-title') || cls.includes('kp-title')) {
        const txt = cleanTxt(node);
        if (txt) {
          const hasLeadingNum = /^[一二三四五六七八九十\d]+[、.．]/.test(txt);
          bodyParts.push(secHead(hasLeadingNum ? '' : (cnNums[hCount++] || ''), txt));
        }
        return;
      }

      if (tag === 'h3' || tag === 'h4') {
        const txt = cleanTxt(node);
        if (txt) {
          bodyParts.push(wPara(txt, { bold: true, sz: STYLE.STEM_SZ, color: STYLE.PRIMARY, before: 90, after: 35, keepNext: true }));
        }
        return;
      }

      if (tag === 'li') {
        const txt = cleanTxt(node);
        if (txt) {
          bodyParts.push(wPara(`•  ${txt}`, { indentLeft: 300, hanging: 240, sz: STYLE.BODY_SZ, color: STYLE.TEXT, before: 20, after: 40 }));
        }
        return;
      }

      if (tag === 'p' || (node.children.length === 0)) {
        const txt = cleanTxt(node);
        if (txt) {
          bodyParts.push(wPara(txt, { sz: STYLE.BODY_SZ, color: STYLE.TEXT, before: 25, after: 50 }));
        }
        return;
      }

      Array.from(node.childNodes).forEach(walk);
    };

    Array.from(clone.childNodes).forEach(walk);

    // 兜底保障：若纯表格/纯列表页没有产生浅蓝左竖条章节标题栏，则自动补全统一主章节栏
    if (hCount === 0) {
      parts.push(secHead('一', title || '学习内容明细'));
    }
    parts.push(...bodyParts);

    const blob = createDocxBlob(parts.join('\n'));
    window.SimpleDocx.downloadBlob(blob, fileName || `${title || '学习资料'}.docx`);
  }

  window.SimpleDocx = {
    STYLE,
    getStudentName,
    wRun,
    wPara,
    wTable,
    cleanMathForWord,
    cleanColon,
    docHeader,
    secHead,
    calloutBox,
    blankLines,
    renderQuestionBlock,
    answerPageBanner,
    exportDomToDocx,
    createDocxBlob,
    downloadBlob
  };
})();
