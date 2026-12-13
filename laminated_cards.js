// ============================================================================
// 🃏 智学空间 · 全学科单元「随身塑封学习卡」生成与 A4 双面打印工坊 (laminated_cards.js)
// 规格：A4 纸 8 合 1 扑克牌尺寸 (88mm × 64mm，2列×4行，圆角 3.5mm)
// 工艺：正面虚线裁切框 + 左上角 4.6mm 打孔环；反面自动左右镜像 [1,0,3,2,5,4,7,6] + 隐藏外框防家用打印机微偏 + 右上角重合打孔环
// 数据源：100% 复用全站已精校的单元过关词句库 / 同步课节题库 / 宝典导图红字库，零编造占位
// ============================================================================

(function () {
  const SUBJECT_THEMES = {
    '英语': { code: 'E', badgeBg: '#ede9fe', badgeFg: '#5b21b6', accent: '#6366f1', qBg: '#eef2ff', tipBg: '#fff7ed', tipFg: '#7c2d12', tipBd: '#fed7aa' },
    '历史': { code: 'H', badgeBg: '#fef3c7', badgeFg: '#92400e', accent: '#d97706', qBg: '#fffbeb', tipBg: '#eff6ff', tipFg: '#1e3a8a', tipBd: '#bfdbfe' },
    '道法': { code: 'D', badgeBg: '#ffedd5', badgeFg: '#9a3412', accent: '#ea580c', qBg: '#fff7ed', tipBg: '#eff6ff', tipFg: '#1e3a8a', tipBd: '#bfdbfe' },
    '语文': { code: 'C', badgeBg: '#ffe4e6', badgeFg: '#9f1239', accent: '#e11d48', qBg: '#fff1f2', tipBg: '#fefce8', tipFg: '#854d0e', tipBd: '#fde68a' },
    '数学': { code: 'M', badgeBg: '#dbeafe', badgeFg: '#1e40af', accent: '#2563eb', qBg: '#eff6ff', tipBg: '#fff7ed', tipFg: '#9a3412', tipBd: '#fed7aa' },
    '生物': { code: 'B', badgeBg: '#d1fae5', badgeFg: '#065f46', accent: '#059669', qBg: '#ecfdf5', tipBg: '#eff6ff', tipFg: '#1e3a8a', tipBd: '#bfdbfe' },
    '地理': { code: 'G', badgeBg: '#dcfce7', badgeFg: '#166534', accent: '#16a34a', qBg: '#f0fdf4', tipBg: '#fff7ed', tipFg: '#9a3412', tipBd: '#fed7aa' },
    '物理': { code: 'P', badgeBg: '#e0f2fe', badgeFg: '#075985', accent: '#0284c7', qBg: '#f0f9ff', tipBg: '#fff7ed', tipFg: '#9a3412', tipBd: '#fed7aa' },
    '化学': { code: 'K', badgeBg: '#ccfbf1', badgeFg: '#115e59', accent: '#0d9488', qBg: '#f0fdfa', tipBg: '#fff7ed', tipFg: '#9a3412', tipBd: '#fed7aa' }
  };

  function getTheme(subj) {
    return SUBJECT_THEMES[subj] || SUBJECT_THEMES['数学'];
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function cleanMathText(str) {
    let s = String(str == null ? '' : str);
    if (window.SimpleDocx && typeof window.SimpleDocx.cleanMathForWord === 'function') {
      s = window.SimpleDocx.cleanMathForWord(s);
    } else {
      s = s.replace(/\$\$([\s\S]*?)\$\$/g, '$1').replace(/\$([^$]+?)\$/g, '$1').replace(/\*\*(.*?)\*\*/g, '$1');
    }
    return s.replace(/\s+/g, ' ').trim();
  }

  // 把含 {{红字重点}} 或 **加粗** 的文本转为卡片高亮 HTML（正面可挖空，反面标红加粗）
  function renderHighlightHtml(raw, clozeMode = false) {
    let s = String(raw == null ? '' : raw);
    if (window.SimpleDocx && typeof window.SimpleDocx.cleanMathForWord === 'function') {
      // 先保护 {{...}} 与 **...**，再清洗数学符号
      const tokens = [];
      s = s.replace(/\{\{([^}]+)\}\}/g, (_, inner) => {
        const idx = tokens.length;
        tokens.push({ kind: 'key', text: inner });
        return `@@TK${idx}@@`;
      });
      s = s.replace(/\*\*([^*]+)\*\*/g, (_, inner) => {
        const idx = tokens.length;
        tokens.push({ kind: 'bold', text: inner });
        return `@@TK${idx}@@`;
      });
      s = esc(window.SimpleDocx.cleanMathForWord(s));
      s = s.replace(/@@TK(\d+)@@/g, (_, n) => {
        const tk = tokens[Number(n)];
        if (!tk) return '';
        const cleanInner = esc(window.SimpleDocx.cleanMathForWord(tk.text));
        if (clozeMode && tk.kind === 'key') {
          return `<span class="lc-cloze-blank">________</span>`;
        }
        return `<b>${cleanInner}</b>`;
      });
      return s;
    }
    return esc(cleanMathText(s));
  }

  function clipText(str, maxLen) {
    const s = String(str || '').trim();
    if (s.length <= maxLen) return s;
    let cut = s.slice(0, maxLen);
    const lastStop = Math.max(cut.lastIndexOf('。'), cut.lastIndexOf('；'), cut.lastIndexOf('！'), cut.lastIndexOf('？'));
    if (lastStop > maxLen * 0.62) {
      return cut.slice(0, lastStop + 1);
    }
    const lastComma = Math.max(cut.lastIndexOf('，'), cut.lastIndexOf('、'));
    if (lastComma > maxLen * 0.72) {
      cut = cut.slice(0, lastComma);
    }
    cut = cut.replace(/[，、；：,:（(\s]+$/, '');
    const openCn = (cut.match(/（/g) || []).length;
    const closeCn = (cut.match(/）/g) || []).length;
    if (openCn > closeCn) {
      const lastOpen = cut.lastIndexOf('（');
      if (lastOpen > maxLen * 0.45) {
        cut = cut.slice(0, lastOpen).replace(/[，、；：,:（(\s]+$/, '');
      } else {
        cut += '）';
      }
    }
    return cut + '…';
  }

  // 在不截断“______”填空位的前提下压缩过长题干
  function clipKeepBlank(str, maxLen) {
    const s = String(str || '').replace(/[；;]+$/, '').trim();
    if (s.length <= maxLen) return s;
    const m = s.match(/_{2,}/);
    if (!m) return clipText(s, maxLen);
    const blankEnd = m.index + m[0].length;
    if (blankEnd <= maxLen - 2) return clipText(s, maxLen);
    // 先精简填空前的长括号补充说明，再截断
    const compacted = s.replace(/（[^（）]{10,}）/g, '').replace(/\s+/g, ' ').trim();
    if (compacted.length <= maxLen) return compacted;
    const m2 = compacted.match(/_{2,}/);
    if (m2 && m2.index + m2[0].length <= maxLen - 2) return clipText(compacted, maxLen);
    return clipText(compacted, Math.max(maxLen, (m2 ? m2.index + m2[0].length + 6 : maxLen)));
  }

  function formatClozeFrontHtml(prompt, maxLen = 54) {
    const clean = clipKeepBlank(cleanMathText(prompt), maxLen);
    return esc(clean).replace(/_{2,}/g, '<span class="lc-cloze-inline"></span>');
  }

  function formatClozeBackHtml(prompt, answer, maxLen = 58) {
    const p = cleanMathText(prompt).replace(/[；;]+$/, '').trim();
    const a = cleanMathText(answer).trim();
    if (!p) return `<b>${esc(a)}</b>`;
    if (/_{2,}/.test(p)) {
      const kept = clipKeepBlank(p, maxLen);
      return esc(kept).replace(/_{2,}/, `<b>${esc(a)}</b>`);
    }
    return `<b>${esc(a)}</b> — ${esc(clipText(p, Math.max(24, maxLen - a.length - 4)))}`;
  }

  // 英文例句中自动给命中词加下划线（与原版 E01 卡片风格 100% 一致）
  function underlineWordsInSentence(sentence, words) {
    let html = esc(String(sentence || '').trim());
    const targets = (words || [])
      .map(w => String(w || '').trim())
      .filter(w => w.length >= 2 && /^[A-Za-z][A-Za-z\s'-]*$/.test(w))
      .sort((a, b) => b.length - a.length);
    for (const w of targets) {
      const escapedRe = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // 匹配词根及其常见复数/时态后缀，避免匹配 HTML 标签内部（兼容 Safari ≤16.3 / X5，零后行断言）
      const re = new RegExp(`(<[^>]*>)|\\b(${escapedRe}(?:s|es|ed|ing)?)\\b`, 'gi');
      html = html.replace(re, (m, tag, word) => (tag ? tag : `<u>${word}</u>`));
    }
    return html;
  }

  // 拆分多要点答案（识别 ①②③ / 1.2.3. / 换行 / 分号）
  function splitAnswerPoints(text, maxPoints = 4, maxTotalChars = 195) {
    const raw = String(text || '').replace(/\r/g, '').trim();
    if (!raw) return [];
    let chunks = [];
    if (/[①②③④⑤]/.test(raw)) {
      chunks = raw.split(/(?=[①②③④⑤])/).map(x => x.replace(/^[①②③④⑤]\s*/, '').trim()).filter(Boolean);
    } else if (raw.includes('\n')) {
      chunks = raw.split(/\n+/).map(x => x.replace(/^[-•*]\s*|^\(?[1-9]\)[、.．\s]*|^[1-9][、.．]\s*/, '').trim()).filter(Boolean);
    } else if (raw.includes('；')) {
      chunks = raw.split(/；+/).map(x => x.trim()).filter(Boolean);
    } else {
      chunks = [raw];
    }
    const out = [];
    let accLen = 0;
    for (const c of chunks) {
      if (out.length >= maxPoints) break;
      const cleanLen = c.replace(/\{\{|\}\}|\*\*/g, '').length;
      if (accLen + cleanLen > maxTotalChars && out.length >= 1) {
        const remain = maxTotalChars - accLen;
        if (remain >= 24) out.push(clipText(c, remain));
        break;
      }
      out.push(clipText(c, Math.min(95, maxTotalChars - accLen + 12)));
      accLen += cleanLen;
    }
    return out;
  }

  // ==========================================================================
  // 🧱 数据构建器 1：从「单元词句过关库」生成卡片（英语 5词+2句卡 / 其他学科 术语+问答卡）
  // ==========================================================================
  function buildCardsFromChecklist(listObj, opts = {}) {
    if (!listObj) return [];
    const subj = listObj.subject || '英语';
    const unitLabel = listObj.unit || listObj.title || '同步单元';
    const theme = getTheme(subj);
    const onlyUnpassed = Boolean(opts.onlyUnpassed);
    const progressMap = opts.progressMap || {};
    const listId = listObj.id || '';
    const isPassed = (id) => {
      const p = progressMap[`${listId}__${id}`] || progressMap[id];
      if (!p) return false;
      return p.status === 'pass' || Number(p.passCount || 0) > 0;
    };

    const allWords = Array.isArray(listObj.words) ? listObj.words : [];
    const allSents = Array.isArray(listObj.sentences) ? listObj.sentences : [];
    const words = onlyUnpassed ? allWords.filter(w => !isPassed(w.id)) : allWords;
    const sents = onlyUnpassed ? allSents.filter(s => !isPassed(s.id)) : allSents;

    const cards = [];
    let seq = 1;
    const nextCode = () => `${theme.code}${String(seq++).padStart(2, '0')}`;

    if (subj === '英语') {
      // 每 5 个单词排成一张经典英语扑克卡（正面5词，反面2个相关核心句+防坑条）
      const usedSentIds = new Set();
      for (let i = 0; i < words.length; i += 5) {
        const group = words.slice(i, i + 5);
        const wordTokens = group.map(w => String(w.en || '').toLowerCase());
        // 优先匹配包含本组单词的句子
        const scoredSents = allSents.map((s, idx) => {
          const low = String(s.en || '').toLowerCase();
          let hit = 0;
          for (const wt of wordTokens) {
            if (wt.length >= 2 && low.includes(wt)) hit += 2;
          }
          if (!usedSentIds.has(s.id || idx)) hit += 0.5;
          return { s, idx, hit };
        }).sort((a, b) => b.hit - a.hit);

        const picked = [];
        for (const item of scoredSents) {
          if (picked.length >= 2) break;
          picked.push(item.s);
          usedSentIds.add(item.s.id || item.idx);
        }
        const tipText = (group.find(w => w.tip && w.tip.trim()) || {}).tip
          || (picked.find(s => s.tip && s.tip.trim()) || {}).tip
          || '大声朗读 3 遍，遮住中文看词拼写，再翻面用句子语境串记！';

        cards.push({
          kind: 'eng_vocab',
          code: nextCode(),
          subject: subj,
          unitSub: clipText(unitLabel, 24),
          words: group.map(w => ({
            en: String(w.en || '').trim(),
            phonetic: String(w.phonetic || '').trim(),
            cn: clipText(String(w.cn || '').trim(), 18)
          })),
          sentences: picked.map(s => ({
            en: String(s.en || '').trim(),
            cn: clipText(String(s.cn || '').trim(), 34)
          })),
          tip: clipText(cleanMathText(tipText), 64)
        });
      }

      // 剩余未配对的本单元重点句，每 3 句排成一张「句型翻译速背卡」
      const extraSents = sents.filter((s, idx) => !usedSentIds.has(s.id || idx));
      for (let i = 0; i < extraSents.length; i += 3) {
        const sGroup = extraSents.slice(i, i + 3);
        const tipText = (sGroup.find(s => s.tip && s.tip.trim()) || {}).tip
          || '先看正面中文口头翻译，再翻面核对时态、冠词与单复数！';
        cards.push({
          kind: 'eng_sent',
          code: nextCode(),
          subject: subj,
          unitSub: clipText(`${unitLabel} · 重点句`, 24),
          sentences: sGroup.map(s => ({
            en: String(s.en || '').trim(),
            cn: clipText(String(s.cn || '').trim(), 38),
            tip: clipText(String(s.tip || '').trim(), 30)
          })),
          tip: clipText(cleanMathText(tipText), 64)
        });
      }
      return cards;
    }

    // 非英语单元过关（语文/历史/道法/生物/地理/数学/物理/化学）
    // 数据结构约定：w.cn 为采分填空题干（含 ______），w.en 为核心标准答案关键词！
    // 1) 核心采分填空卡（每 3 条一卡：正面遮答案自测，反面标红嵌入标准答案）
    for (let i = 0; i < words.length; i += 3) {
      const group = words.slice(i, i + 3);
      const rawTip = (group.find(w => w.tip && w.tip.trim()) || {}).tip
        || '先在脑中补全正面填空采分词，再翻面核对标红关键词！';
      cards.push({
        kind: 'term_list',
        code: nextCode(),
        subject: subj,
        unitSub: clipText(`${unitLabel} · 采分填空`, 24),
        items: group.map(w => ({
          prompt: cleanMathText(w.cn || w.en || ''),
          answer: cleanMathText(w.en || ''),
          frontHtml: formatClozeFrontHtml(w.cn || w.en || '', 56),
          backHtml: formatClozeBackHtml(w.cn || '', w.en || '', 62)
        })),
        tip: clipText(cleanMathText(rawTip), 62)
      });
    }

    // 2) 核心问答题/必背名句（每条一卡：正面问答/填空，反面标准答案+防坑）
    for (const s of sents) {
      const frontQ = cleanMathText(s.cn || '');
      const backAns = cleanMathText(s.en || '');
      if (!frontQ && !backAns) continue;
      const tipLine = cleanMathText(s.tip || '先合书组织答题要点，再翻面对照标红关键词自查。');
      const hasBlank = /_{2,}/.test(frontQ);
      cards.push({
        kind: hasBlank ? 'qa_html' : 'qa',
        code: nextCode(),
        subject: subj,
        unitSub: clipText(unitLabel, 24),
        qTag: subj === '语文' ? '必背名句' : '核心问答',
        question: clipText(frontQ || backAns, 112),
        questionHtml: hasBlank ? formatClozeFrontHtml(frontQ, 112) : esc(clipText(frontQ || backAns, 112)),
        tips: splitAnswerPoints(tipLine, 2, 108),
        answers: splitAnswerPoints(backAns || frontQ, 4, 195),
        answersHtml: hasBlank
          ? [formatClozeBackHtml(frontQ, backAns, 118)]
          : splitAnswerPoints(backAns || frontQ, 4, 195).map(a => renderHighlightHtml(a, false)),
        scoreTip: clipText(tipLine, 64)
      });
    }

    return cards;
  }

  // ==========================================================================
  // 🧱 数据构建器 2：从「同步课节单元 (knowledgePoints)」生成卡片（九科通用）
  // ==========================================================================
  function buildCardsFromUnitLessons(subject, semester, chapterName, opts = {}) {
    const allKps = (window.STATE && window.STATE.data && Array.isArray(window.STATE.data.knowledgePoints))
      ? window.STATE.data.knowledgePoints
      : [];
    let unitKps = allKps.filter(k =>
      k.subject === subject &&
      (!semester || semester === 'ALL' || k.semester === semester) &&
      (!chapterName || chapterName === 'ALL' || k.chapter === chapterName)
    ).sort((a, b) => (a.order || 0) - (b.order || 0));

    if (opts.onlyUnpassed) {
      const weak = unitKps.filter(k => k.status !== '🟢已吃透');
      if (weak.length > 0) unitKps = weak;
    }

    const theme = getTheme(subject);
    const cards = [];
    let seq = 1;
    const nextCode = () => `${theme.code}${String(seq++).padStart(2, '0')}`;

    const qTagMap = {
      '历史': '问答题',
      '道法': '主观必背',
      '生物': '高频问答',
      '地理': '识图要点',
      '语文': '赏析必背',
      '数学': '母题大招',
      '物理': '公式模型',
      '化学': '方程式/实验',
      '英语': '语法句型'
    };

    for (const kp of unitKps) {
      const titleShort = String(kp.corePoint || kp.id || '').replace(/^\S+\s+/, '').trim() || kp.corePoint || kp.id;
      const isLocked = Boolean(kp.isUnverified || String(kp.status || '').includes('待精校'));

      // 跳过纯空待精校课节（仅用真实有内容的字段；若有真实 understanding/mnemonic 则保留）
      const rawQ = (!isLocked && kp.questionMain) ? kp.questionMain : '';
      const rawAns = (!isLocked && kp.answerText) ? kp.answerText : '';
      const rawMnem = kp.mnemonic || '';
      const rawUnder = kp.understanding || '';
      const rawWarn = kp.habitWarning || '';

      if (!rawQ && !rawMnem && !rawUnder) continue;

      const frontQuestion = rawQ
        ? clipText(cleanMathText(rawQ), 92)
        : clipText(`请合书口述【${titleShort}】的核心概念、关键规律与常见易错点。`, 92);

      const tips = [];
      if (rawUnder) tips.push(`核心理解：${clipText(cleanMathText(rawUnder), 56)}`);
      if (rawWarn && !/答题时注意审清题干/.test(rawWarn)) {
        tips.push(`避坑提醒：${clipText(cleanMathText(rawWarn), 56)}`);
      } else if (Array.isArray(kp.atomicPoints) && kp.atomicPoints.length > 0) {
        tips.push(`要点提示：${clipText(cleanMathText(kp.atomicPoints[0]), 56)}`);
      }
      if (tips.length === 0) tips.push('先在脑中列出 ① ② ③ 采分点，再翻面逐条核对关键词。');

      const ansSource = rawAns || rawMnem || rawUnder;
      const ansPoints = splitAnswerPoints(ansSource, 4, 195);
      const scoreTip = rawWarn && !/答题时注意审清题干/.test(rawWarn)
        ? cleanMathText(rawWarn)
        : (rawMnem ? `记忆口诀：${cleanMathText(rawMnem)}` : `所属章节：${kp.chapter || subject}`);

      cards.push({
        kind: 'qa',
        code: nextCode(),
        subject,
        unitSub: clipText(titleShort, 24),
        qTag: qTagMap[subject] || '核心考点',
        question: frontQuestion,
        tips: tips.slice(0, 2),
        answers: ansPoints.length ? ansPoints : [clipText(cleanMathText(ansSource), 160)],
        scoreTip: clipText(scoreTip, 56)
      });
    }

    return cards;
  }

  // ==========================================================================
  // 🧱 数据构建器 3：从「宝典导图 (MASTER_COMPENDIUM_DATA)」红字条目生成卡片
  // ==========================================================================
  function buildCardsFromCompendium(subjObj, stageLabel, opts = {}) {
    if (!subjObj) return [];
    const subject = subjObj.subject || '语文';
    const theme = getTheme(subject);
    const marks = (window.MASTER_MAP_STATE && window.MASTER_MAP_STATE.marks) || {};
    const onlyUnpassed = Boolean(opts.onlyUnpassed);

    const pillars = (stageLabel && subjObj.semesters && subjObj.semesters[stageLabel] && subjObj.semesters[stageLabel].pillars)
      ? subjObj.semesters[stageLabel].pillars
      : (subjObj.pillars || []);

    const cards = [];
    let seq = 1;
    const nextCode = () => `${theme.code}${String(seq++).padStart(2, '0')}`;

    for (const p of pillars) {
      for (const g of (p.groups || [])) {
        for (const it of (g.items || [])) {
          if (onlyUnpassed) {
            const m = marks[it.id];
            if (m && m.status === 'done') continue;
          }
          const rawTxt = String(it.text || '').trim();
          if (!rawTxt) continue;

          // 正面：把 {{红字核心词}} 挖成下划线，测试自背！
          const hasKeys = /\{\{[^}]+\}\}/.test(rawTxt);
          const clozeSnippet = clipText(rawTxt, 96);
          const frontHtml = hasKeys
            ? renderHighlightHtml(clozeSnippet, true)
            : esc(clipText(`请合书复述【${it.title || g.groupTitle}】的核心要点与采分词。`, 88));

          const backPoints = splitAnswerPoints(rawTxt, 4, 195).map(pt => renderHighlightHtml(pt, false));
          const tips = [
            `专题归属：${clipText(cleanMathText(g.groupTitle || p.title || ''), 48)}`,
            hasKeys ? '请先口头补全上方下划线中的核心红字，再翻面核对！' : '按 ① ② ③ 分条口述要点，再翻面核对关键词！'
          ];

          cards.push({
            kind: 'qa_html',
            code: nextCode(),
            subject,
            unitSub: clipText(it.title || g.groupTitle || subject, 24),
            qTag: it.tag ? clipText(it.tag, 8) : '宝典必背',
            questionHtml: frontHtml,
            tips,
            answersHtml: backPoints.length ? backPoints : [renderHighlightHtml(clipText(rawTxt, 180), false)],
            scoreTip: clipText(`${stageLabel || ''} · ${p.title || ''}`, 54)
          });
          if (cards.length >= 48) return cards; // 单次最多 6 张 A4 (48卡)，防打印过重
        }
      }
    }
    return cards;
  }

  // 查找与当前单元匹配的「单元词句过关库」清单（供学科单元页联动双卡包！）
  function findMatchingChecklist(subject, semester, chapterName) {
    const allLists = (window.__UC_TEST_API && typeof window.__UC_TEST_API.getAllUnitChecklists === 'function')
      ? window.__UC_TEST_API.getAllUnitChecklists()
      : (Array.isArray(window.UNIT_CHECKLISTS_BUILTIN) ? window.UNIT_CHECKLISTS_BUILTIN : []);
    if (!allLists.length) return null;
    const norm = (s) => String(s || '').toLowerCase().replace(/[\s·\-_:：!！?？()（）第单元章课]/g, '');
    const nChap = norm(chapterName);
    const sameSubjSem = allLists.filter(l => l.subject === subject && (!semester || semester === 'ALL' || l.semester === semester));
    if (!sameSubjSem.length) return null;
    if (!nChap || chapterName === 'ALL') return sameSubjSem[0];
    return sameSubjSem.find(l => {
      const nu = norm(l.unit);
      const nt = norm(l.title);
      return (nu && (nChap.includes(nu) || nu.includes(nChap))) || (nt && (nChap.includes(nt) || nt.includes(nChap)));
    }) || null;
  }

  // ==========================================================================
  // 🎨 单张卡片 HTML 渲染器（正面 & 反面，严格 88mm × 64mm 毫米级规格）
  // ==========================================================================
  function renderBlankCard(side, theme, unitTitle) {
    const isFront = side === 'front';
    return `
      <div class="lc-card ${isFront ? 'lc-front' : 'lc-back'} lc-blank-card" style="--lc-badge-bg:${theme.badgeBg};--lc-badge-fg:${theme.badgeFg};--lc-accent:${theme.accent};">
        <div class="lc-punch ${isFront ? 'lc-hole-left' : 'lc-hole-right'}"></div>
        <div class="lc-header ${isFront ? 'lc-header-front' : 'lc-header-back'}">
          ${isFront
            ? `<span class="lc-badge">手写补充卡</span><span class="lc-sub">${esc(clipText(unitTitle, 20))}</span>`
            : `<span class="lc-sub">自填答案 / 错题批注面</span><span class="lc-badge">自填面</span>`}
        </div>
        <div class="lc-blank-lines">
          <div class="lc-blank-line"></div>
          <div class="lc-blank-line"></div>
          <div class="lc-blank-line"></div>
          <div class="lc-blank-line"></div>
          <div class="lc-blank-note">${isFront ? '✏️ 可手写本单元新增易错词、公式或老师补充考点' : '✏️ 翻面记录标准答案、记忆口诀或防坑提示'}</div>
        </div>
      </div>
    `;
  }

  function renderCardFace(card, side) {
    if (!card) return '';
    const theme = getTheme(card.subject);
    const cssVars = `--lc-badge-bg:${theme.badgeBg};--lc-badge-fg:${theme.badgeFg};--lc-accent:${theme.accent};--lc-q-bg:${theme.qBg};--lc-tip-bg:${theme.tipBg};--lc-tip-fg:${theme.tipFg};--lc-tip-bd:${theme.tipBd};`;
    const isFront = side === 'front';

    if (card.kind === 'eng_vocab') {
      if (isFront) {
        const rowsHtml = card.words.map(w => {
          const longCls = w.en.length > 14 ? ' is-long' : '';
          return `
            <div class="lc-eng-row">
              <div class="lc-eng-left">
                <span class="lc-eng-word${longCls}">${esc(w.en)}</span>
                ${w.phonetic ? `<span class="lc-eng-phon">${esc(w.phonetic)}</span>` : ''}
              </div>
              <div class="lc-eng-cn">${esc(w.cn)}</div>
            </div>
          `;
        }).join('');
        return `
          <div class="lc-card lc-front" style="${cssVars}">
            <div class="lc-punch lc-hole-left" title="正面打孔预留位"></div>
            <div class="lc-header lc-header-front">
              <span class="lc-badge">${esc(card.subject)} · ${esc(card.code)}</span>
              <span class="lc-sub">${esc(card.unitSub)}</span>
            </div>
            <div class="lc-eng-list">${rowsHtml}</div>
          </div>
        `;
      } else {
        const wordList = card.words.map(w => w.en);
        const sentsHtml = (card.sentences || []).map((s, idx) => `
          <div class="lc-sent-block">
            <div class="lc-sent-en">${idx + 1}. ${underlineWordsInSentence(s.en, wordList)}</div>
            <div class="lc-sent-cn">${esc(s.cn)}</div>
          </div>
        `).join('');
        return `
          <div class="lc-card lc-back" style="${cssVars}">
            <div class="lc-punch lc-hole-right" title="反面打孔对应位"></div>
            <div class="lc-header lc-header-back">
              <span class="lc-sub">重点句型与语境串记</span>
              <span class="lc-badge">${esc(card.code)} · 句型面</span>
            </div>
            <div class="lc-eng-back-body">
              <div class="lc-sents-wrap">${sentsHtml || `<div class="lc-sent-block"><div class="lc-sent-cn">大声朗读正面 5 个单词并遮住中文自测拼写！</div></div>`}</div>
              <div class="lc-tip-bar">💡 ${esc(card.tip)}</div>
            </div>
          </div>
        `;
      }
    }

    if (card.kind === 'eng_sent') {
      if (isFront) {
        const rowsHtml = card.sentences.map((s, idx) => `
          <div class="lc-sent-block is-prompt">
            <div class="lc-sent-en" style="font-size:8.6pt;">${idx + 1}. ${esc(s.cn)}</div>
            ${s.tip ? `<div class="lc-sent-cn">💡 ${esc(s.tip)}</div>` : ''}
          </div>
        `).join('');
        return `
          <div class="lc-card lc-front" style="${cssVars}">
            <div class="lc-punch lc-hole-left"></div>
            <div class="lc-header lc-header-front">
              <span class="lc-badge">${esc(card.subject)} · ${esc(card.code)}</span>
              <span class="lc-sub">${esc(card.unitSub)}</span>
            </div>
            <div class="lc-eng-back-body">
              <div class="lc-sents-wrap">${rowsHtml}</div>
              <div class="lc-tip-bar">🗣️ 看中文口头译成英文，再翻面核对！</div>
            </div>
          </div>
        `;
      } else {
        const rowsHtml = card.sentences.map((s, idx) => `
          <div class="lc-sent-block">
            <div class="lc-sent-en" style="font-size:8.8pt;">${idx + 1}. ${esc(s.en)}</div>
          </div>
        `).join('');
        return `
          <div class="lc-card lc-back" style="${cssVars}">
            <div class="lc-punch lc-hole-right"></div>
            <div class="lc-header lc-header-back">
              <span class="lc-sub">标准英文参考句</span>
              <span class="lc-badge">${esc(card.code)} · 答案面</span>
            </div>
            <div class="lc-eng-back-body">
              <div class="lc-sents-wrap">${rowsHtml}</div>
              <div class="lc-tip-bar">💡 ${esc(card.tip)}</div>
            </div>
          </div>
        `;
      }
    }

    if (card.kind === 'term_list') {
      if (isFront) {
        const rowsHtml = card.items.map((it, idx) => `
          <div class="lc-term-row">
            <span class="lc-num">${['①', '②', '③', '④'][idx] || (idx + 1) + '.'}</span>
            <div class="lc-term-prompt">${it.frontHtml || esc(it.prompt || '')}</div>
          </div>
        `).join('');
        return `
          <div class="lc-card lc-front" style="${cssVars}">
            <div class="lc-punch lc-hole-left"></div>
            <div class="lc-header lc-header-front">
              <span class="lc-badge">${esc(card.subject)} · ${esc(card.code)}</span>
              <span class="lc-sub">${esc(card.unitSub)}</span>
            </div>
            <div class="lc-qa-body">
              <div class="lc-term-list">${rowsHtml}</div>
              <div class="lc-tip-bar">🧠 口头补全下划线采分词，再翻面核对红字答案！</div>
            </div>
          </div>
        `;
      } else {
        const rowsHtml = card.items.map((it, idx) => `
          <div class="lc-ans-item"><span class="lc-num">${['①', '②', '③', '④'][idx] || ''}</span>${it.backHtml || `<b>${esc(it.answer || '')}</b>`}</div>
        `).join('');
        return `
          <div class="lc-card lc-back" style="${cssVars}">
            <div class="lc-punch lc-hole-right"></div>
            <div class="lc-header lc-header-back">
              <span class="lc-sub">${esc(card.unitSub)}</span>
              <span class="lc-badge">${esc(card.code)} · 红字采分面</span>
            </div>
            <div class="lc-qa-body">
              <div class="lc-ans-list">${rowsHtml}</div>
              <div class="lc-score-tip">🎯 ${esc(card.tip)}</div>
            </div>
          </div>
        `;
      }
    }

    // 通用 QA / 宝典红字卡（历史/道法/生物/地理/语文/数学/物理/化学）
    const nums = ['①', '②', '③', '④'];
    if (isFront) {
      const qHtml = card.kind === 'qa_html' ? card.questionHtml : esc(card.question || '');
      const tipsHtml = (card.tips || []).map(t => `<div class="lc-tip-item">• ${esc(t)}</div>`).join('');
      return `
        <div class="lc-card lc-front" style="${cssVars}">
          <div class="lc-punch lc-hole-left" title="正面打孔预留位"></div>
          <div class="lc-header lc-header-front">
            <span class="lc-badge">${esc(card.subject)} · ${esc(card.code)}</span>
            <span class="lc-sub">${esc(card.unitSub)}</span>
          </div>
          <div class="lc-qa-body">
            <div class="lc-q-box">
              <span class="lc-q-tag">${esc(card.qTag || '考点')}</span>${qHtml}
            </div>
            <div class="lc-tips-box">
              <div class="lc-tips-title">💡 审题与记忆框架 Tips</div>
              ${tipsHtml}
            </div>
          </div>
        </div>
      `;
    } else {
      const list = card.kind === 'qa_html' ? (card.answersHtml || []) : (card.answers || []).map(a => renderHighlightHtml(a, false));
      const totalChars = list.join('').replace(/<[^>]+>/g, '').length;
      const compactCls = totalChars > 145 ? ' is-compact' : '';
      const ansHtml = list.map((htmlStr, idx) => `
        <div class="lc-ans-item${compactCls}"><span class="lc-num">${nums[idx] || (idx + 1) + '.'}</span>${htmlStr}</div>
      `).join('');
      return `
        <div class="lc-card lc-back" style="${cssVars}">
          <div class="lc-punch lc-hole-right" title="反面打孔对应位"></div>
          <div class="lc-header lc-header-back">
            <span class="lc-sub">${esc(card.unitSub)}</span>
            <span class="lc-badge">${esc(card.code)} · 满分答案</span>
          </div>
          <div class="lc-qa-body">
            <div class="lc-ans-list">${ansHtml}</div>
            <div class="lc-score-tip">🎯 ${esc(card.scoreTip || '牢记采分关键词，规范分点作答！')}</div>
          </div>
        </div>
      `;
    }
  }

  // ==========================================================================
  // 🖨️ A4 八合一双面镜像排版生成器（2列×4行，反面 [1,0,3,2,5,4,7,6] 自动精确对齐）
  // ==========================================================================
  function buildA4SheetsHtml(cards, deckTitle, subject, sideFilter = 'duplex') {
    const theme = getTheme(subject);
    const sheets = [];
    for (let i = 0; i < cards.length; i += 8) {
      const slice = cards.slice(i, i + 8);
      while (slice.length < 8) slice.push(null); // 补齐 8 格保证左右镜像绝对精确
      const sheetNo = Math.floor(i / 8) + 1;
      const realCount = slice.filter(Boolean).length;

      // 正面页 [0, 1, 2, 3, 4, 5, 6, 7]
      if (sideFilter === 'duplex' || sideFilter === 'front') {
        const frontCells = slice.map(c => c ? renderCardFace(c, 'front') : renderBlankCard('front', theme, deckTitle)).join('');
        sheets.push(`
          <section class="lc-a4-sheet">
            <div class="lc-grid">${frontCells}</div>
            <div class="lc-sheet-footer">
              <span>✂️ ${esc(deckTitle)} · 第 ${sheetNo} 张 正面（${realCount} 张内容卡${realCount < 8 ? ` + ${8 - realCount} 张手写补充卡` : ''} · 请用 A4 100% 实际大小打印）</span>
              <span>打孔位 ○ 在正面左上角</span>
            </div>
          </section>
        `);
      }

      // 反面镜像页 [1, 0, 3, 2, 5, 4, 7, 6]
      if (sideFilter === 'duplex' || sideFilter === 'back') {
        const mirrorOrder = [1, 0, 3, 2, 5, 4, 7, 6];
        const backCells = mirrorOrder.map(idx => {
          const c = slice[idx];
          return c ? renderCardFace(c, 'back') : renderBlankCard('back', theme, deckTitle);
        }).join('');
        sheets.push(`
          <section class="lc-a4-sheet">
            <div class="lc-grid">${backCells}</div>
            <div class="lc-sheet-footer">
              <span>🔄 ${esc(deckTitle)} · 第 ${sheetNo} 张 反面（已自动左右镜像对齐正面每张卡 · 隐藏外框消除双面微偏）</span>
              <span>打孔位 ○ 在反面右上角（与正面重合）</span>
            </div>
          </section>
        `);
      }
    }
    return sheets.join('\n');
  }

  // 独立打印样式表（完全复刻原版 88×64mm A4 毫米级精度）
  function getCoreCardCss() {
    return `
      .lc-a4-sheet {
        width: 210mm;
        height: 297mm;
        margin: 0 auto 16px auto;
        padding: 14.5mm 14mm;
        background: #ffffff;
        position: relative;
        page-break-after: always;
        break-after: page;
        box-shadow: 0 6px 24px rgba(15, 23, 42, 0.10);
        box-sizing: border-box;
      }
      .lc-a4-sheet:last-child { page-break-after: auto; break-after: auto; }
      .lc-grid {
        width: 182mm;
        height: 268mm;
        display: grid;
        grid-template-columns: 88mm 88mm;
        grid-template-rows: repeat(4, 64mm);
        column-gap: 6mm;
        row-gap: 4mm;
      }
      .lc-sheet-footer {
        position: absolute;
        bottom: 5mm;
        left: 14mm;
        right: 14mm;
        display: flex;
        justify-content: space-between;
        font-size: 7.8pt;
        color: #94a3b8;
      }
      .lc-card {
        width: 88mm;
        height: 64mm;
        border-radius: 3.5mm;
        padding: 2.6mm 3.8mm;
        position: relative;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        background: #ffffff;
        box-sizing: border-box;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
        color: #0f172a;
        text-align: left;
      }
      .lc-front { border: 0.35mm dashed #94a3b8; }
      .lc-back { border: 0.25mm solid transparent; padding: 2.8mm 4.2mm; }
      .lc-punch {
        position: absolute;
        top: 2.5mm;
        width: 4.6mm;
        height: 4.6mm;
        border-radius: 50%;
        border: 0.3mm dashed #cbd5e1;
        background: #f8fafc;
        box-sizing: border-box;
      }
      .lc-hole-left { left: 2.8mm; }
      .lc-hole-right { right: 2.8mm; }
      .lc-header {
        height: 6.4mm;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 2mm;
        border-bottom: 0.3mm solid #e2e8f0;
        margin-bottom: 1.8mm;
        flex-shrink: 0;
      }
      .lc-header-front { padding-left: 6.2mm; }
      .lc-header-back { padding-right: 6.2mm; }
      .lc-badge {
        font-size: 7.8pt;
        font-weight: 800;
        padding: 0.5mm 2mm;
        border-radius: 99px;
        background: var(--lc-badge-bg, #ede9fe);
        color: var(--lc-badge-fg, #5b21b6);
        white-space: nowrap;
        flex-shrink: 0;
      }
      .lc-sub {
        font-size: 7.5pt;
        font-weight: 700;
        color: #64748b;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .lc-eng-list {
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }
      .lc-eng-row {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 1.6mm;
        padding: 1mm 1mm;
        border-bottom: 0.2mm dotted #e2e8f0;
      }
      .lc-eng-row:last-child { border-bottom: none; }
      .lc-eng-left { display: flex; align-items: baseline; gap: 1.5mm; min-width: 0; }
      .lc-eng-word {
        font-family: "Arial", "Helvetica Neue", sans-serif;
        font-size: 11.4pt;
        font-weight: 800;
        color: #0f172a;
        white-space: nowrap;
      }
      .lc-eng-word.is-long { font-size: 9.8pt; }
      .lc-eng-phon {
        font-family: "Lucida Sans Unicode", "Arial Unicode MS", -apple-system, sans-serif;
        font-size: 7.8pt;
        color: #64748b;
        white-space: nowrap;
      }
      .lc-eng-cn {
        font-size: 8.2pt;
        font-weight: 600;
        color: #334155;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        text-align: right;
        max-width: 34mm;
      }
      .lc-eng-back-body, .lc-qa-body {
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 1.4mm;
        min-height: 0;
      }
      .lc-sents-wrap { display: flex; flex-direction: column; gap: 2mm; margin-top: 0.4mm; }
      .lc-sent-block {
        background: #f8fafc;
        border-left: 0.8mm solid var(--lc-accent, #6366f1);
        border-radius: 1.5mm;
        padding: 1.6mm 2.2mm;
      }
      .lc-sent-en {
        font-family: "Arial", "Helvetica Neue", sans-serif;
        font-size: 9.2pt;
        font-weight: 700;
        color: #0f172a;
        line-height: 1.3;
      }
      .lc-sent-en u {
        text-decoration: none;
        border-bottom: 0.45mm solid var(--lc-accent, #6366f1);
        padding-bottom: 0.1mm;
      }
      .lc-sent-cn { font-size: 7.9pt; color: #475569; margin-top: 0.6mm; line-height: 1.25; }
      .lc-tip-bar {
        font-size: 7.4pt;
        font-weight: 700;
        color: var(--lc-tip-fg, #7c2d12);
        background: var(--lc-tip-bg, #fff7ed);
        border: 0.25mm solid var(--lc-tip-bd, #fed7aa);
        border-radius: 1.4mm;
        padding: 0.9mm 1.8mm;
        line-height: 1.24;
      }
      .lc-q-box {
        font-size: 8.9pt;
        font-weight: 800;
        color: #0f172a;
        line-height: 1.34;
        padding: 1.4mm 2mm;
        background: var(--lc-q-bg, #fffbeb);
        border-left: 0.9mm solid var(--lc-accent, #d97706);
        border-radius: 1.5mm;
      }
      .lc-q-tag {
        display: inline-block;
        font-size: 7pt;
        font-weight: 800;
        background: var(--lc-accent, #d97706);
        color: #ffffff;
        padding: 0.2mm 1.3mm;
        border-radius: 1mm;
        margin-right: 1.2mm;
        vertical-align: 0.2mm;
      }
      .lc-cloze-blank {
        display: inline-block;
        min-width: 11mm;
        border-bottom: 0.35mm solid var(--lc-accent, #4f46e5);
        color: transparent;
        margin: 0 0.6mm;
      }
      .lc-cloze-inline {
        display: inline-block;
        width: 11mm;
        height: 0.8em;
        vertical-align: -0.15em;
        border-bottom: 0.4mm solid var(--lc-accent, #d97706);
        margin: 0 0.7mm;
      }
      .lc-tips-box {
        background: #f8fafc;
        border: 0.25mm solid #e2e8f0;
        border-radius: 1.6mm;
        padding: 1.4mm 2mm;
        display: flex;
        flex-direction: column;
        gap: 0.7mm;
      }
      .lc-tips-title { font-size: 7.8pt; font-weight: 800; color: var(--lc-badge-fg, #b45309); }
      .lc-tip-item { font-size: 7.5pt; color: #334155; line-height: 1.28; }
      .lc-ans-list { display: flex; flex-direction: column; gap: 0.8mm; }
      .lc-ans-item { font-size: 7.7pt; color: #1e293b; line-height: 1.29; }
      .lc-ans-item.is-compact { font-size: 7.1pt; line-height: 1.22; }
      .lc-ans-item b { color: #b91c1c; font-weight: 800; }
      .lc-num { font-weight: 900; color: var(--lc-badge-fg, #b45309); margin-right: 0.6mm; }
      .lc-score-tip {
        font-size: 7.2pt;
        font-weight: 700;
        color: #1e3a8a;
        background: #eff6ff;
        border: 0.25mm solid #bfdbfe;
        border-radius: 1.4mm;
        padding: 0.9mm 1.6mm;
        line-height: 1.23;
      }
      .lc-term-list { display: flex; flex-direction: column; gap: 1.3mm; flex: 1; justify-content: center; }
      .lc-term-row {
        display: flex;
        align-items: flex-start;
        gap: 1.1mm;
        padding: 1.1mm 1.5mm;
        background: #f8fafc;
        border-left: 0.65mm solid var(--lc-accent, #d97706);
        border-radius: 1.2mm;
        font-size: 7.7pt;
        line-height: 1.28;
      }
      .lc-term-prompt { font-weight: 700; color: #0f172a; flex: 1; min-width: 0; }
      .lc-blank-lines { flex: 1; display: flex; flex-direction: column; justify-content: space-between; padding: 1.5mm 0 0.5mm; }
      .lc-blank-line { border-bottom: 0.28mm dashed #cbd5e1; height: 8.5mm; }
      .lc-blank-note { font-size: 7pt; color: #94a3b8; text-align: center; margin-top: 1mm; }
    `;
  }

  function buildStandalonePrintHtml(cards, deckTitle, subject, sideFilter = 'duplex') {
    const sheetsHtml = buildA4SheetsHtml(cards, deckTitle, subject, sideFilter);
    const sheetCount = Math.ceil(cards.length / 8);
    const modeLabel = sideFilter === 'front' ? '仅正面' : (sideFilter === 'back' ? '仅反面（已镜像）' : '正反双面镜像');
    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>${esc(deckTitle)} · 随身塑封学习卡 (${modeLabel})</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; background: #f1f5f9; color: #0f172a; }
    @page { size: 210mm 297mm; margin: 0; }
    .print-bar {
      max-width: 210mm; margin: 14px auto; background: #fff; border-radius: 12px; padding: 14px 18px;
      box-shadow: 0 4px 16px rgba(15,23,42,.08); display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;
    }
    .print-bar h1 { font-size: 15.5px; font-weight: 900; color: #0f172a; }
    .print-bar p { font-size: 12px; color: #475569; margin-top: 3px; }
    .print-btn { background: #4f46e5; color: #fff; border: none; border-radius: 9px; padding: 8px 16px; font-size: 13px; font-weight: 800; cursor: pointer; }
    ${getCoreCardCss()}
    @media print {
      body { background: #fff; }
      .no-print { display: none !important; }
      .lc-a4-sheet { margin: 0 !important; box-shadow: none !important; }
    }
  </style>
</head>
<body>
  <div class="print-bar no-print">
    <div>
      <h1>🃏 ${esc(deckTitle)} · 随身塑封学习卡（${cards.length} 张卡 · ${sheetCount} 张 A4 · ${modeLabel}）</h1>
      <p>打印设置：纸张 <b>A4</b> · 缩放 <b>100% 实际大小/无边距</b> · 双面打印选 <b>长边翻转</b>。裁剪后留 3mm 间距放进塑封膜过塑，左上/右上打孔穿环！</p>
    </div>
    <button class="print-btn" onclick="window.print()">🖨️ 立即打印 / 存为 PDF</button>
  </div>
  ${sheetsHtml}
</body>
</html>`;
  }

  // ==========================================================================
  // 🖥️ 站内交互预览与双面打印工坊弹窗 (LaminatedCardStudio)
  // ==========================================================================
  const STUDIO_STATE = {
    open: false,
    title: '',
    subject: '英语',
    semester: '初一上',
    decks: [], // [{ key, label, cards }]
    activeDeckKey: '',
    previewMode: 'flip', // 'flip' | 'a4'
    sideFilter: 'duplex', // 'duplex' | 'front' | 'back'
    sheetFilter: 'all', // 'all' | '1' | '2' ...
    onlyUnpassed: false,
    flippedMap: {},
    sourceCtx: null // 用于切换“仅未过关”时重新构建卡组
  };

  function ensureStudioStyle() {
    if (document.getElementById('zxLaminatedCardStudioCss')) return;
    const st = document.createElement('style');
    st.id = 'zxLaminatedCardStudioCss';
    st.textContent = `
      ${getCoreCardCss()}
      .lc-modal-backdrop {
        position: fixed; inset: 0; z-index: 10020; background: rgba(15, 23, 42, 0.62);
        backdrop-filter: blur(6px); display: none; align-items: center; justify-content: center; padding: 14px;
      }
      .lc-modal-backdrop.open { display: flex; }
      .lc-studio-shell {
        width: 100%; max-width: 1120px; height: min(92vh, 880px); background: #f8fafc;
        border-radius: 20px; border: 2px solid #e0e7ff; box-shadow: 0 24px 70px rgba(15,23,42,.32);
        display: flex; flex-direction: column; overflow: hidden;
      }
      .lc-studio-head {
        background: #ffffff; padding: 14px 18px; border-bottom: 1.5px solid #e2e8f0;
        display: flex; flex-direction: column; gap: 10px; flex-shrink: 0;
      }
      .lc-studio-head-top {
        display: flex; justify-content: space-between; align-items: flex-start; gap: 12px;
      }
      .lc-studio-title { margin: 0; font-size: 17px; font-weight: 900; color: #0f172a; }
      .lc-studio-sub { margin: 3px 0 0; font-size: 12.5px; color: #475569; line-height: 1.45; }
      .lc-studio-close {
        width: 32px; height: 32px; border-radius: 50%; border: 1px solid #cbd5e1; background: #f8fafc;
        font-size: 15px; font-weight: 800; color: #475569; cursor: pointer; flex-shrink: 0;
      }
      .lc-studio-controls {
        display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px;
      }
      .lc-ctrl-group { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
      .lc-chip-btn {
        height: 32px; padding: 0 11px; border-radius: 9px; border: 1.5px solid #cbd5e1; background: #fff;
        color: #334155; font-size: 12.5px; font-weight: 800; cursor: pointer; white-space: nowrap;
      }
      .lc-chip-btn.active { background: #eef2ff; border-color: #6366f1; color: #4338ca; }
      .lc-chip-btn.primary { background: linear-gradient(135deg,#4f46e5,#6366f1); border-color: #4338ca; color: #fff; }
      .lc-chip-select {
        height: 32px; padding: 0 9px; border-radius: 9px; border: 1.5px solid #cbd5e1; background: #fff;
        color: #1e293b; font-size: 12.5px; font-weight: 800;
      }
      .lc-studio-body {
        flex: 1; overflow: auto; padding: 18px; box-sizing: border-box;
      }
      .lc-flip-grid {
        display: grid; grid-template-columns: repeat(auto-fill, minmax(332px, 1fr));
        gap: 16px; justify-items: center;
      }
      .lc-flip-slot {
        display: flex; flex-direction: column; align-items: center; gap: 6px;
        background: #ffffff; padding: 10px; border-radius: 14px; border: 1px solid #e2e8f0;
        box-shadow: 0 4px 12px rgba(15,23,42,.05); cursor: pointer; transition: transform .14s ease;
      }
      .lc-flip-slot:hover { transform: translateY(-2px); border-color: #818cf8; }
      .lc-flip-slot .lc-back { border: 0.35mm dashed #818cf8; }
      .lc-flip-hint { font-size: 11.5px; font-weight: 700; color: #64748b; }
      .lc-a4-preview-wrap {
        display: flex; flex-direction: column; align-items: center; gap: 18px;
      }
      .lc-a4-scale-box {
        transform-origin: top center;
      }
      .lc-guide-strip {
        background: #fffbeb; border: 1px solid #fde68a; color: #92400e; border-radius: 10px;
        padding: 7px 12px; font-size: 12px; font-weight: 700; line-height: 1.5;
      }
      @media (max-width: 640px) {
        .lc-modal-backdrop { padding: 6px; }
        .lc-studio-shell { height: 95vh; border-radius: 14px; }
        .lc-studio-head { padding: 10px 12px; }
        .lc-studio-body { padding: 10px; }
        .lc-flip-grid { grid-template-columns: 1fr; }
        .lc-flip-slot { width: 100%; overflow-x: auto; }
      }
    `;
    document.head.appendChild(st);
  }

  function ensureModalRoot() {
    let root = document.getElementById('zxCardStudioModal');
    if (!root) {
      root = document.createElement('div');
      root.id = 'zxCardStudioModal';
      root.className = 'lc-modal-backdrop';
      root.onclick = (e) => { if (e.target === root) closeStudio(); };
      document.body.appendChild(root);
    }
    return root;
  }

  function getActiveDeck() {
    return STUDIO_STATE.decks.find(d => d.key === STUDIO_STATE.activeDeckKey) || STUDIO_STATE.decks[0] || { key: 'empty', label: '当前卡组', cards: [] };
  }

  function getFilteredCards(deck) {
    const all = (deck && deck.cards) || [];
    if (STUDIO_STATE.sheetFilter === 'all') return all;
    const idx = Number(STUDIO_STATE.sheetFilter);
    if (!Number.isFinite(idx) || idx < 1) return all;
    const start = (idx - 1) * 8;
    const sliced = all.slice(start, start + 8);
    return sliced.length ? sliced : all;
  }

  function rebuildDecksFromContext() {
    const ctx = STUDIO_STATE.sourceCtx;
    if (!ctx) return;
    const decks = [];
    const onlyUnpassed = STUDIO_STATE.onlyUnpassed;

    if (ctx.type === 'checklist') {
      const cards = buildCardsFromChecklist(ctx.listObj, { onlyUnpassed, progressMap: ctx.progressMap });
      const clName = (ctx.listObj && ctx.listObj.subject === '英语') ? '词句过关卡' : '采分填空与问答卡';
      decks.push({ key: 'checklist', label: `${clName} (${cards.length}张)`, cards });
    } else if (ctx.type === 'unit') {
      const isEng = ctx.subject === '英语';
      const matchedList = findMatchingChecklist(ctx.subject, ctx.semester, ctx.chapterName);
      let clDeck = null;
      if (matchedList) {
        let prog = {};
        try { prog = JSON.parse(localStorage.getItem('ZX_UNIT_CHECKLIST_PROGRESS_V1') || '{}'); } catch (_) {}
        const clCards = buildCardsFromChecklist(matchedList, { onlyUnpassed, progressMap: prog });
        if (clCards.length > 0) {
          clDeck = { key: 'checklist', label: `${isEng ? '🔤 单元词句卡' : '🔤 单元采分填空卡'} (${clCards.length}张)`, cards: clCards };
        }
      }
      const lessonCards = buildCardsFromUnitLessons(ctx.subject, ctx.semester, ctx.chapterName, { onlyUnpassed });
      const lessonDeck = lessonCards.length > 0
        ? { key: 'lessons', label: `📘 单元考点问答卡 (${lessonCards.length}张)`, cards: lessonCards }
        : null;

      // 英语优先展示 5词+2句卡，其他学科优先展示本单元考点问答卡，方便直接刷高频大题
      if (isEng) {
        if (clDeck) decks.push(clDeck);
        if (lessonDeck) decks.push(lessonDeck);
      } else {
        if (lessonDeck) decks.push(lessonDeck);
        if (clDeck) decks.push(clDeck);
      }
      if (decks.length === 2) {
        const theme = getTheme(ctx.subject);
        const merged = [...decks[0].cards, ...decks[1].cards].map((c, idx) => Object.assign({}, c, {
          code: `${theme.code}${String(idx + 1).padStart(2, '0')}`
        }));
        decks.push({ key: 'merged', label: `📚 全部合订 (${merged.length}张)`, cards: merged });
      }
    } else if (ctx.type === 'compendium') {
      const cards = buildCardsFromCompendium(ctx.subjObj, ctx.stageLabel, { onlyUnpassed });
      decks.push({ key: 'compendium', label: `宝典红字挖空卡 (${cards.length}张)`, cards });
    }

    STUDIO_STATE.decks = decks;
    if (!decks.some(d => d.key === STUDIO_STATE.activeDeckKey)) {
      STUDIO_STATE.activeDeckKey = (decks[0] && decks[0].key) || '';
    }
  }

  function renderStudio() {
    ensureStudioStyle();
    const root = ensureModalRoot();
    if (!STUDIO_STATE.open) {
      root.classList.remove('open');
      return;
    }

    const deck = getActiveDeck();
    const allCards = deck.cards || [];
    const totalSheets = Math.max(1, Math.ceil(allCards.length / 8));
    if (STUDIO_STATE.sheetFilter !== 'all' && Number(STUDIO_STATE.sheetFilter) > totalSheets) {
      STUDIO_STATE.sheetFilter = 'all';
    }
    const cards = getFilteredCards(deck);
    const sheetCount = Math.max(1, Math.ceil(cards.length / 8));
    const pageCount = STUDIO_STATE.sideFilter === 'duplex' ? sheetCount * 2 : sheetCount;

    const sheetOptionsHtml = totalSheets > 1
      ? `<select class="lc-chip-select" onchange="window.LaminatedCardStudio.setSheetFilter(this.value)" title="分批打印（每张 A4 含 8 张卡）">
          <option value="all" ${STUDIO_STATE.sheetFilter === 'all' ? 'selected' : ''}>全部 ${totalSheets} 张 A4（${allCards.length}卡）</option>
          ${Array.from({ length: totalSheets }, (_, i) => {
            const sNo = i + 1;
            const from = i * 8 + 1;
            const to = Math.min(allCards.length, sNo * 8);
            return `<option value="${sNo}" ${String(STUDIO_STATE.sheetFilter) === String(sNo) ? 'selected' : ''}>仅第 ${sNo} 张 A4（第 ${from}~${to} 卡）</option>`;
          }).join('')}
        </select>`
      : '';

    const deckTabsHtml = STUDIO_STATE.decks.length > 1
      ? STUDIO_STATE.decks.map(d => `
          <button type="button" class="lc-chip-btn ${d.key === deck.key ? 'active' : ''}" onclick="window.LaminatedCardStudio.setDeck('${esc(d.key)}')">${esc(d.label)}</button>
        `).join('')
      : '';

    let stageHtml = '';
    if (cards.length === 0) {
      stageHtml = `
        <div style="text-align:center;padding:48px 20px;background:#fff;border-radius:14px;border:1.5px dashed #cbd5e1;">
          <div style="font-size:34px;margin-bottom:8px;">🃏</div>
          <h3 style="margin:0 0 6px;color:#0f172a;">当前筛选条件下暂无可生成的卡片</h3>
          <p style="margin:0 0 14px;font-size:13px;color:#64748b;">
            ${STUDIO_STATE.onlyUnpassed ? '本单元词句/考点已全部过关！可关闭「仅未过关」打印整套单元复习卡。' : '该单元暂无已精校的词句或问答条目。'}
          </p>
          ${STUDIO_STATE.onlyUnpassed ? `<button type="button" class="lc-chip-btn primary" onclick="window.LaminatedCardStudio.toggleUnpassed()">显示本单元全部卡片</button>` : ''}
        </div>
      `;
    } else if (STUDIO_STATE.previewMode === 'flip') {
      const itemsHtml = cards.map((c, idx) => {
        const isBack = Boolean(STUDIO_STATE.flippedMap[idx]);
        return `
          <div class="lc-flip-slot" onclick="window.LaminatedCardStudio.toggleFlip(${idx})" title="点击翻转查看${isBack ? '正面' : '反面答案'}">
            ${renderCardFace(c, isBack ? 'back' : 'front')}
            <div class="lc-flip-hint">${isBack ? '🔄 当前：反面答案（点击翻回正面）' : '👆 当前：正面自测（点击翻看答案）'}</div>
          </div>
        `;
      }).join('');
      stageHtml = `<div class="lc-flip-grid">${itemsHtml}</div>`;
    } else {
      const sheetsHtml = buildA4SheetsHtml(cards, STUDIO_STATE.title, STUDIO_STATE.subject, STUDIO_STATE.sideFilter);
      stageHtml = `<div class="lc-a4-preview-wrap">${sheetsHtml}</div>`;
    }

    root.innerHTML = `
      <div class="lc-studio-shell" role="dialog" aria-modal="true" aria-label="随身塑封学习卡打印工坊">
        <div class="lc-studio-head">
          <div class="lc-studio-head-top">
            <div>
              <h2 class="lc-studio-title">🃏 ${esc(STUDIO_STATE.title)} · 随身塑封学习卡</h2>
              <p class="lc-studio-sub">扑克牌尺寸 <b>88×64mm</b>（A4 纸八合一 · 正面虚线框 + 反面自动左右镜像无外框防偏 · 左上/右上重合打孔环）· 共 <b>${cards.length}</b> 张卡 / <b>${sheetCount}</b> 张 A4（${pageCount} 面）</p>
            </div>
            <button type="button" class="lc-studio-close" onclick="window.LaminatedCardStudio.close()" aria-label="关闭">✕</button>
          </div>

          <div class="lc-guide-strip">
            🖨️ <b>打印与过塑秘籍：</b>纸张选 <b>A4</b> · 缩放选 <b>100%（实际大小）</b> · 双面打印选 <b>长边翻转</b>（若打印机不支持自动双面，可在右侧先选「仅打正面」再翻纸选「仅打反面」）。裁开后留 3mm 间距摆进 A4 塑封膜过塑，左上角打孔穿活页环！
          </div>

          <div class="lc-studio-controls">
            <div class="lc-ctrl-group">
              ${deckTabsHtml}
              <button type="button" class="lc-chip-btn ${STUDIO_STATE.previewMode === 'flip' ? 'active' : ''}" onclick="window.LaminatedCardStudio.setPreviewMode('flip')">🃏 翻转预览</button>
              <button type="button" class="lc-chip-btn ${STUDIO_STATE.previewMode === 'a4' ? 'active' : ''}" onclick="window.LaminatedCardStudio.setPreviewMode('a4')">📄 A4 双面排版预览</button>
              <button type="button" class="lc-chip-btn ${STUDIO_STATE.onlyUnpassed ? 'active' : ''}" onclick="window.LaminatedCardStudio.toggleUnpassed()">${STUDIO_STATE.onlyUnpassed ? '✅ 仅未过关/薄弱' : '🎯 只打未过关'}</button>
            </div>
            <div class="lc-ctrl-group">
              ${sheetOptionsHtml}
              <select class="lc-chip-select" onchange="window.LaminatedCardStudio.setSideFilter(this.value)" title="选择打印面">
                <option value="duplex" ${STUDIO_STATE.sideFilter === 'duplex' ? 'selected' : ''}>双面长边翻转（正+反镜像）</option>
                <option value="front" ${STUDIO_STATE.sideFilter === 'front' ? 'selected' : ''}>仅打印正面（手动双面第1步）</option>
                <option value="back" ${STUDIO_STATE.sideFilter === 'back' ? 'selected' : ''}>仅打印反面（手动双面第2步）</option>
              </select>
              <button type="button" class="lc-chip-btn" onclick="window.LaminatedCardStudio.downloadHtml()" ${cards.length === 0 ? 'disabled' : ''}>⬇️ 下载离线打印版</button>
              <button type="button" class="lc-chip-btn primary" onclick="window.LaminatedCardStudio.printNow()" ${cards.length === 0 ? 'disabled' : ''}>🖨️ 一键双面打印 / 存 PDF</button>
            </div>
          </div>
        </div>

        <div class="lc-studio-body">
          ${stageHtml}
        </div>
      </div>
    `;
    root.classList.add('open');
  }

  function openForChecklist(listObj, progressMap) {
    if (!listObj) return;
    STUDIO_STATE.open = true;
    STUDIO_STATE.subject = listObj.subject || '英语';
    STUDIO_STATE.semester = listObj.semester || '初一上';
    STUDIO_STATE.title = `${listObj.semester || ''} ${listObj.subject || ''} · ${listObj.unit || listObj.title || ''}`.trim();
    STUDIO_STATE.onlyUnpassed = false;
    STUDIO_STATE.sheetFilter = 'all';
    STUDIO_STATE.flippedMap = {};
    STUDIO_STATE.activeDeckKey = '';
    STUDIO_STATE.sourceCtx = { type: 'checklist', listObj, progressMap: progressMap || {} };
    rebuildDecksFromContext();
    renderStudio();
  }

  function openForUnit(subject, semester, chapterName) {
    STUDIO_STATE.open = true;
    STUDIO_STATE.subject = subject || '数学';
    STUDIO_STATE.semester = semester || '初一上';
    STUDIO_STATE.title = `${semester || ''} ${subject || ''} · ${chapterName || '整册单元'}`.trim();
    STUDIO_STATE.onlyUnpassed = false;
    STUDIO_STATE.sheetFilter = 'all';
    STUDIO_STATE.flippedMap = {};
    STUDIO_STATE.activeDeckKey = '';
    STUDIO_STATE.sourceCtx = { type: 'unit', subject, semester, chapterName };
    rebuildDecksFromContext();
    renderStudio();
  }

  function openForCompendium(subjObj, stageLabel) {
    if (!subjObj) return;
    STUDIO_STATE.open = true;
    STUDIO_STATE.subject = subjObj.subject || '语文';
    STUDIO_STATE.semester = stageLabel || '初一上';
    STUDIO_STATE.title = `${stageLabel || ''} ${subjObj.subject || ''} · 王牌宝典随身卡`.trim();
    STUDIO_STATE.onlyUnpassed = false;
    STUDIO_STATE.sheetFilter = 'all';
    STUDIO_STATE.flippedMap = {};
    STUDIO_STATE.activeDeckKey = '';
    STUDIO_STATE.sourceCtx = { type: 'compendium', subjObj, stageLabel };
    rebuildDecksFromContext();
    renderStudio();
  }

  function closeStudio() {
    STUDIO_STATE.open = false;
    const root = document.getElementById('zxCardStudioModal');
    if (root) root.classList.remove('open');
  }

  function printNow() {
    const deck = getActiveDeck();
    const cards = getFilteredCards(deck);
    if (!cards.length) return;
    const batchTag = STUDIO_STATE.sheetFilter === 'all' ? '' : ` · 第${STUDIO_STATE.sheetFilter}张A4`;
    const html = buildStandalonePrintHtml(cards, STUDIO_STATE.title + batchTag, STUDIO_STATE.subject, STUDIO_STATE.sideFilter);
    const win = window.open('', '_blank', 'width=960,height=780');
    if (!win) {
      if (typeof showToast === 'function') showToast('⚠️ 浏览器拦截了打印弹窗，请点击「⬇️ 下载离线打印版」后打开打印！');
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    setTimeout(() => {
      try { win.focus(); win.print(); } catch (_) {}
    }, 350);
  }

  function downloadHtml() {
    const deck = getActiveDeck();
    const cards = getFilteredCards(deck);
    if (!cards.length) return;
    const batchTag = STUDIO_STATE.sheetFilter === 'all' ? '' : `_第${STUDIO_STATE.sheetFilter}张A4`;
    const html = buildStandalonePrintHtml(cards, STUDIO_STATE.title + (STUDIO_STATE.sheetFilter === 'all' ? '' : ` · 第${STUDIO_STATE.sheetFilter}张A4`), STUDIO_STATE.subject, STUDIO_STATE.sideFilter);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const safeName = `智学空间_随身塑封卡_${STUDIO_STATE.title.replace(/[\\/:*?"<>|\s]+/g, '_')}${batchTag}.html`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    if (typeof showToast === 'function') showToast(`⬇️ 已下载离线双面打印版：${safeName}`);
  }

  window.LaminatedCardStudio = {
    openForChecklist,
    openForUnit,
    openForCompendium,
    close: closeStudio,
    setDeck: (k) => { STUDIO_STATE.activeDeckKey = k; STUDIO_STATE.sheetFilter = 'all'; STUDIO_STATE.flippedMap = {}; renderStudio(); },
    setPreviewMode: (m) => { STUDIO_STATE.previewMode = m; renderStudio(); },
    setSideFilter: (s) => { STUDIO_STATE.sideFilter = s; renderStudio(); },
    setSheetFilter: (sf) => { STUDIO_STATE.sheetFilter = sf; STUDIO_STATE.flippedMap = {}; renderStudio(); },
    toggleUnpassed: () => { STUDIO_STATE.onlyUnpassed = !STUDIO_STATE.onlyUnpassed; STUDIO_STATE.sheetFilter = 'all'; STUDIO_STATE.flippedMap = {}; rebuildDecksFromContext(); renderStudio(); },
    toggleFlip: (idx) => { STUDIO_STATE.flippedMap[idx] = !STUDIO_STATE.flippedMap[idx]; renderStudio(); },
    printNow,
    downloadHtml,
    // 供自动化测试校验镜像排列与结构
    _debug: { buildCardsFromChecklist, buildCardsFromUnitLessons, buildCardsFromCompendium, buildStandalonePrintHtml, STUDIO_STATE }
  };
})();
