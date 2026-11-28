// ============================================================================
// 📋 单元过关抽查舱 (Unit Checklist & Teacher-Style Drill Engine)
// 支持：按学科/学期/单元管理重点句与核心词 · 遮罩速背 · 键盘默写 · 词块拼句 · 智能宽容判分 · A4打印默写纸 · 家长/AI一键批量导入
// ============================================================================

(function () {
  const CUSTOM_LISTS_KEY = 'RUOTING_UNIT_CHECKLISTS_CUSTOM_V1';
  const PROGRESS_KEY = 'RUOTING_UNIT_CHECKLIST_PROGRESS_V1';

  const UC_STATE = {
    subject: '英语',
    semester: (typeof SAVED_DEFAULT_SEMESTER !== 'undefined' ? SAVED_DEFAULT_SEMESTER : '初一上'),
    activeListId: 'ENG_Y1A_U2',
    mode: 'study', // 'study' | 'drill' | 'import'
    studyFilter: 'all', // 'all' | 'sentence' | 'word' | 'unpassed'
    maskMode: 'none', // 'none' | 'hide_en' | 'hide_cn'
    peekIds: {},
    customLists: [],
    progress: {},
    serverLoaded: false,
    drill: {
      active: false,
      scope: 'sentence', // 'sentence' | 'word' | 'mixed' | 'unpassed'
      inputMode: 'type', // 'type' | 'tiles'
      items: [],
      index: 0,
      userInput: '',
      tilePool: [],
      selectedTileIdxs: [],
      showFirstLetter: false,
      submitted: false,
      isCorrect: false,
      diffHtml: '',
      results: [],
      finished: false
    },
    importForm: {
      editingId: '',
      subject: '英语',
      semester: '初一上',
      unit: '',
      title: '',
      sentencesRaw: '',
      wordsRaw: ''
    }
  };

  function ucEsc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function loadLocalStorageState() {
    try {
      const c = JSON.parse(localStorage.getItem(CUSTOM_LISTS_KEY) || '[]');
      if (Array.isArray(c)) UC_STATE.customLists = c;
    } catch (e) {}
    try {
      const p = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}');
      if (p && typeof p === 'object') UC_STATE.progress = p;
    } catch (e) {}
  }
  loadLocalStorageState();

  function persistProgress() {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(UC_STATE.progress));
    } catch (e) {}
  }

  function persistCustomLists() {
    try {
      localStorage.setItem(CUSTOM_LISTS_KEY, JSON.stringify(UC_STATE.customLists));
    } catch (e) {}
    fetch('/api/unit-checklists', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lists: UC_STATE.customLists })
    }).catch(() => {});
  }

  function syncUnitChecklistsFromServer() {
    if (UC_STATE.serverLoaded) return;
    UC_STATE.serverLoaded = true;
    fetch('/api/unit-checklists')
      .then(r => (r && r.ok ? r.json() : null))
      .then(res => {
        if (res && Array.isArray(res.lists) && res.lists.length > 0) {
          const map = new Map();
          UC_STATE.customLists.forEach(x => { if (x && x.id) map.set(x.id, x); });
          res.lists.forEach(x => { if (x && x.id && !map.has(x.id)) map.set(x.id, x); });
          UC_STATE.customLists = Array.from(map.values());
          try {
            localStorage.setItem(CUSTOM_LISTS_KEY, JSON.stringify(UC_STATE.customLists));
          } catch (e) {}
          if (typeof STATE !== 'undefined' && STATE.activeTab === 'unitcheck') {
            renderUnitChecklistView();
          }
        }
      })
      .catch(() => {});
  }

  function getAllUnitChecklists() {
    const builtin = Array.isArray(window.UNIT_CHECKLISTS_BUILTIN) ? window.UNIT_CHECKLISTS_BUILTIN : [];
    const byId = new Map();
    builtin.forEach(item => byId.set(item.id, Object.assign({ isBuiltin: true }, item)));
    UC_STATE.customLists.forEach(item => {
      if (item && item.id) {
        const base = byId.get(item.id);
        byId.set(item.id, Object.assign({}, base || {}, item, { isCustom: true }));
      }
    });
    return Array.from(byId.values());
  }

  function getProgressKey(listId, itemId) {
    return `${listId}__${itemId}`;
  }

  function getItemStatus(listId, itemId) {
    const rec = UC_STATE.progress[getProgressKey(listId, itemId)];
    return rec ? rec.status : 'todo'; // 'pass' | 'fail' | 'todo'
  }

  function setItemStatus(listId, itemId, status, wrongText) {
    const key = getProgressKey(listId, itemId);
    const prev = UC_STATE.progress[key] || { attempts: 0 };
    UC_STATE.progress[key] = {
      status,
      attempts: (prev.attempts || 0) + 1,
      lastWrong: status === 'fail' ? (wrongText || prev.lastWrong || '') : '',
      updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' ')
    };
    persistProgress();
  }

  function computeListStats(list) {
    const sents = Array.isArray(list.sentences) ? list.sentences : [];
    const words = Array.isArray(list.words) ? list.words : [];
    const sPass = sents.filter(x => getItemStatus(list.id, x.id) === 'pass').length;
    const wPass = words.filter(x => getItemStatus(list.id, x.id) === 'pass').length;
    const failCnt = [...sents, ...words].filter(x => getItemStatus(list.id, x.id) === 'fail').length;
    const total = sents.length + words.length;
    const passed = sPass + wPass;
    const pct = total > 0 ? Math.round((passed / total) * 100) : 0;
    return { sTotal: sents.length, sPass, wTotal: words.length, wPass, failCnt, total, passed, pct };
  }

  // --------------------------------------------------------------------------
  // 智能判分引擎（兼容缩写、多套标准答案、标点与大小写，并生成逐词 Diff）
  // --------------------------------------------------------------------------
  function normalizeCheckAnswer(raw, isChineseTarget) {
    let s = String(raw || '').trim();
    s = s
      .replace(/[’‘`]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/[—–]/g, ' ')
      .replace(/\s+/g, ' ');
    if (isChineseTarget) {
      return s.replace(/[\s，。？！、；：,.?!;:'"“”‘’()（）]/g, '');
    }
    s = s.toLowerCase();
    // 统一常见英文缩写，使 I'm === I am, Here's === Here is, aren't === are not 等完全等价
    const contractions = [
      [/\bi'm\b/g, 'i am'],
      [/\bhere's\b/g, 'here is'],
      [/\bthere's\b/g, 'there is'],
      [/\bwhat's\b/g, 'what is'],
      [/\bwhere's\b/g, 'where is'],
      [/\bwho's\b/g, 'who is'],
      [/\bit's\b/g, 'it is'],
      [/\bhe's\b/g, 'he is'],
      [/\bshe's\b/g, 'she is'],
      [/\bthat's\b/g, 'that is'],
      [/\bwe're\b/g, 'we are'],
      [/\bthey're\b/g, 'they are'],
      [/\byou're\b/g, 'you are'],
      [/\baren't\b/g, 'are not'],
      [/\bisn't\b/g, 'is not'],
      [/\bdon't\b/g, 'do not'],
      [/\bdoesn't\b/g, 'does not'],
      [/\bcan't\b/g, 'cannot'],
      [/\bwon't\b/g, 'will not'],
      [/\bi'd\b/g, 'i would']
    ];
    for (const [re, rep] of contractions) {
      s = s.replace(re, rep);
    }
    // 去掉首尾和对话破折号及标点，仅保留字母数字、撇号（所有格）与连字符词
    s = s
      .replace(/(?:^|\s)-\s+/g, ' ')
      .replace(/[.,?!;:，。？！；："'()（）]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return s;
  }

  function isChineseContent(text) {
    return /[\u4e00-\u9fa5]/.test(String(text || ''));
  }

  function gradeUnitCheckAnswer(userRaw, item) {
    const targetMain = String(item.en || '').trim();
    const isCn = isChineseContent(targetMain);
    const normUser = normalizeCheckAnswer(userRaw, isCn);
    if (!normUser) return { isCorrect: false, diffHtml: '' };

    const candidates = [targetMain, ...(Array.isArray(item.acceptAlt) ? item.acceptAlt : [])];
    for (const cand of candidates) {
      if (normUser === normalizeCheckAnswer(cand, isCn)) {
        return { isCorrect: true, diffHtml: '' };
      }
    }

    // 构造逐词 / 逐字对比标红
    if (isCn) {
      const uChars = Array.from(normUser);
      const tChars = Array.from(normalizeCheckAnswer(targetMain, true));
      const html = tChars.map((ch, idx) => {
        const matched = uChars[idx] === ch;
        return matched
          ? `<span style="color:#15803d;font-weight:800;">${ucEsc(ch)}</span>`
          : `<span style="background:#fee2e2;color:#b91c1c;padding:1px 4px;border-radius:4px;font-weight:900;">${ucEsc(ch)}</span>`;
      }).join('');
      return { isCorrect: false, diffHtml: html };
    }

    const uWords = normUser.split(/\s+/).filter(Boolean);
    const uWordSet = new Set(uWords);
    const tTokens = targetMain.split(/\s+/).filter(Boolean);
    const html = tTokens.map(tok => {
      const cleanTok = normalizeCheckAnswer(tok, false);
      const subParts = cleanTok.split(/\s+/).filter(Boolean);
      const hit = subParts.length > 0 && subParts.every(p => uWordSet.has(p));
      return hit
        ? `<span style="color:#15803d;font-weight:800;">${ucEsc(tok)}</span>`
        : `<span style="background:#fee2e2;color:#b91c1c;padding:2px 6px;border-radius:6px;font-weight:900;text-decoration:underline wavy #ef4444;">${ucEsc(tok)}</span>`;
    }).join(' ');
    return { isCorrect: false, diffHtml: html };
  }

  function buildFirstLetterHint(text) {
    const s = String(text || '').trim();
    if (isChineseContent(s)) {
      return Array.from(s).map((ch, idx) => {
        if (/[，。？！、；：,.?!\s]/.test(ch)) return ch;
        return idx % 3 === 0 ? ch : '⬜';
      }).join('');
    }
    return s.split(/\s+/).map(tok => {
      if (tok.length <= 1) return tok;
      const m = tok.match(/^([^a-zA-Z]*)([a-zA-Z])([a-zA-Z'-]*)(.*)$/);
      if (!m) return tok;
      return `${m[1]}${m[2]}${'_'.repeat(Math.max(1, m[3].length))}${m[4]}`;
    }).join(' ');
  }

  function speakUnitCheckItem(text, label) {
    const clean = String(text || '').trim();
    if (!clean) return;
    const isCn = isChineseContent(clean);
    if (!isCn && typeof speakPhonicsText === 'function') {
      speakPhonicsText(clean, label || clean);
      return;
    }
    if (typeof speakText === 'function') {
      speakText(clean, label || '单元过关朗读');
      return;
    }
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = isCn ? 'zh-CN' : 'en-US';
        u.rate = 0.92;
        window.speechSynthesis.speak(u);
      } catch (e) {}
    }
  }

  // --------------------------------------------------------------------------
  // 抽查出题、词块拼句与交互控制
  // --------------------------------------------------------------------------
  function getActiveChecklist() {
    const all = getAllUnitChecklists();
    let found = all.find(x => x.id === UC_STATE.activeListId);
    if (!found) {
      found = all.find(x => x.subject === UC_STATE.subject && x.semester === UC_STATE.semester)
        || all.find(x => x.subject === UC_STATE.subject)
        || all[0];
      if (found) UC_STATE.activeListId = found.id;
    }
    return found || null;
  }

  function prepareCurrentDrillTiles() {
    const d = UC_STATE.drill;
    const cur = d.items[d.index];
    if (!cur) return;
    const raw = String(cur.en || '').trim();
    const tokens = isChineseContent(raw)
      ? Array.from(raw).filter(ch => !/\s/.test(ch))
      : raw.split(/\s+/).filter(Boolean);
    const shuffled = tokens.map((text, origIdx) => ({ text, origIdx }));
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    d.tilePool = shuffled;
    d.selectedTileIdxs = [];
  }

  function startUnitCheckDrill(scope = 'sentence', inputMode = null) {
    const list = getActiveChecklist();
    if (!list) return;
    const sents = (list.sentences || []).map(x => Object.assign({ _kind: 'sentence' }, x));
    const words = (list.words || []).map(x => Object.assign({ _kind: 'word' }, x));

    let pool = [];
    if (scope === 'sentence') pool = sents;
    else if (scope === 'word') pool = words;
    else if (scope === 'mixed') pool = [...sents, ...words];
    else if (scope === 'unpassed') {
      pool = [...sents, ...words].filter(x => getItemStatus(list.id, x.id) !== 'pass');
      if (pool.length === 0) {
        if (typeof showToast === 'function') showToast('🎉 本单元所有词句已经全部过关啦！为你开启全套复习巩固抽查~');
        pool = [...sents, ...words];
      }
    }

    if (pool.length === 0) {
      if (typeof showToast === 'function') showToast('本单元该分类暂无条目，请先切换到其他分类或点击「录入新单元」添加~');
      return;
    }

    // 未过关/错题优先排在前面，同组内随机洗牌
    const failed = pool.filter(x => getItemStatus(list.id, x.id) === 'fail');
    const todo = pool.filter(x => getItemStatus(list.id, x.id) === 'todo');
    const passed = pool.filter(x => getItemStatus(list.id, x.id) === 'pass');
    const shuffleArr = (arr) => {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };

    const ordered = [...shuffleArr(failed), ...shuffleArr(todo), ...shuffleArr(passed)];

    UC_STATE.mode = 'drill';
    UC_STATE.drill = {
      active: true,
      scope,
      inputMode: inputMode || UC_STATE.drill.inputMode || 'type',
      items: ordered,
      index: 0,
      userInput: '',
      tilePool: [],
      selectedTileIdxs: [],
      showFirstLetter: false,
      submitted: false,
      isCorrect: false,
      diffHtml: '',
      results: [],
      finished: false
    };
    prepareCurrentDrillTiles();
    if (typeof playCommercialSound === 'function') playCommercialSound('open');
    renderUnitChecklistView();
  }

  function submitUnitCheckDrillAnswer() {
    const list = getActiveChecklist();
    const d = UC_STATE.drill;
    if (!list || !d.active || d.submitted) return;
    const cur = d.items[d.index];
    if (!cur) return;

    let answerStr = '';
    if (d.inputMode === 'tiles') {
      const joiner = isChineseContent(cur.en) ? '' : ' ';
      answerStr = d.selectedTileIdxs.map(idx => (d.tilePool[idx] ? d.tilePool[idx].text : '')).join(joiner).trim();
    } else {
      const inp = document.getElementById('ucDrillInputField');
      answerStr = String(inp ? inp.value : d.userInput || '').trim();
    }

    if (!answerStr) {
      if (typeof showToast === 'function') showToast('先写下答案或点选词块再提交核对哦~');
      return;
    }

    d.userInput = answerStr;
    const graded = gradeUnitCheckAnswer(answerStr, cur);
    d.submitted = true;
    d.isCorrect = graded.isCorrect;
    d.diffHtml = graded.diffHtml;

    setItemStatus(list.id, cur.id, graded.isCorrect ? 'pass' : 'fail', answerStr);
    d.results.push({
      item: cur,
      userAnswer: answerStr,
      isCorrect: graded.isCorrect
    });

    if (typeof recordDailyQuestionDone === 'function') recordDailyQuestionDone();

    if (graded.isCorrect) {
      if (typeof STATE !== 'undefined') STATE.comboStreak = (STATE.comboStreak || 0) + 1;
      if (typeof playCommercialSound === 'function') playCommercialSound('mastered');
      if (typeof burstMagicConfetti === 'function') burstMagicConfetti();
    } else {
      if (typeof STATE !== 'undefined') STATE.comboStreak = 0;
      if (typeof playCommercialSound === 'function') playCommercialSound('wrong');
    }
    renderUnitChecklistView();
  }

  function nextUnitCheckDrillItem() {
    const d = UC_STATE.drill;
    if (!d.active) return;
    if (typeof playCommercialSound === 'function') playCommercialSound('click');
    if (d.index < d.items.length - 1) {
      d.index += 1;
      d.userInput = '';
      d.showFirstLetter = false;
      d.submitted = false;
      d.isCorrect = false;
      d.diffHtml = '';
      prepareCurrentDrillTiles();
      renderUnitChecklistView();
      setTimeout(() => {
        const inp = document.getElementById('ucDrillInputField');
        if (inp && d.inputMode === 'type') inp.focus();
      }, 60);
    } else {
      d.finished = true;
      if (typeof playCommercialSound === 'function') playCommercialSound('victory');
      renderUnitChecklistView();
    }
  }

  function retryUnitCheckWrongItems() {
    const d = UC_STATE.drill;
    const wrongItems = (d.results || []).filter(r => !r.isCorrect).map(r => r.item);
    if (wrongItems.length === 0) {
      startUnitCheckDrill(d.scope);
      return;
    }
    UC_STATE.drill = {
      active: true,
      scope: 'unpassed',
      inputMode: d.inputMode,
      items: wrongItems,
      index: 0,
      userInput: '',
      tilePool: [],
      selectedTileIdxs: [],
      showFirstLetter: false,
      submitted: false,
      isCorrect: false,
      diffHtml: '',
      results: [],
      finished: false
    };
    prepareCurrentDrillTiles();
    renderUnitChecklistView();
  }

  // --------------------------------------------------------------------------
  // 🖨️ 一键打印「老师同款过关默写纸（A4学生卷 + 家长答案解析页）」
  // --------------------------------------------------------------------------
  function buildPrintableChecklistHtml(list) {
    const sents = Array.isArray(list.sentences) ? list.sentences : [];
    const words = Array.isArray(list.words) ? list.words : [];
    const today = new Date().toISOString().slice(0, 10);

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<title>${ucEsc(list.semester)} ${ucEsc(list.subject)} · ${ucEsc(list.unit)} 过关默写卷</title>
<style>
  @page { size: A4; margin: 14mm 15mm; }
  body { font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; color: #111827; margin: 0; padding: 18px; line-height: 1.55; }
  .no-print { text-align: center; margin-bottom: 16px; padding: 10px; background: #eef2ff; border-radius: 10px; }
  .no-print button { background: #4f46e5; color: #fff; border: none; padding: 10px 22px; border-radius: 8px; font-size: 15px; font-weight: 700; cursor: pointer; margin: 0 6px; }
  .sheet-title { text-align: center; font-size: 20px; font-weight: 900; margin: 0 0 6px; }
  .sheet-meta { display: flex; justify-content: space-between; font-size: 13px; color: #374151; border-bottom: 2px solid #111827; padding-bottom: 8px; margin-bottom: 16px; }
  h2 { font-size: 15px; font-weight: 900; margin: 16px 0 10px; padding: 4px 10px; background: #f3f4f6; border-left: 4px solid #111827; }
  .sent-row { margin-bottom: 14px; page-break-inside: avoid; }
  .sent-cn { font-size: 14px; font-weight: 700; margin-bottom: 6px; }
  .write-line { border-bottom: 1px solid #6b7280; height: 24px; margin-bottom: 4px; }
  .word-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 22px; }
  .word-cell { display: flex; align-items: baseline; gap: 8px; font-size: 13.5px; page-break-inside: avoid; }
  .word-cn { min-width: 115px; font-weight: 600; }
  .word-line { flex: 1; border-bottom: 1px solid #6b7280; height: 20px; }
  .page-break { page-break-before: always; margin-top: 28px; }
  .ans-table { width: 100%; border-collapse: collapse; font-size: 12.5px; margin-top: 8px; }
  .ans-table th, .ans-table td { border: 1px solid #d1d5db; padding: 6px 8px; text-align: left; vertical-align: top; }
  .ans-table th { background: #f3f4f6; font-weight: 800; }
  .ans-en { font-weight: 800; color: #111827; }
  .ans-tip { color: #b91c1c; font-size: 12px; }
  @media print { .no-print { display: none !important; } body { padding: 0; } }
</style>
</head>
<body>
  <div class="no-print">
    <button onclick="window.print()">🖨️ 立即打印 / 存为 PDF</button>
    <button style="background:#64748b;" onclick="window.close()">关闭窗口</button>
  </div>

  <h1 class="sheet-title">${ucEsc(list.semester)} ${ucEsc(list.subject)} · ${ucEsc(list.unit)} 过关默写检测单</h1>
  <div class="sheet-meta">
    <span>姓名：__________</span>
    <span>日期：${today}</span>
    <span>用时：______ 分钟</span>
    <span>过关得分：______ / ${sents.length * 10 + words.length * 2}</span>
  </div>

  ${sents.length > 0 ? `
    <h2>一、核心重点句子默写（共 ${sents.length} 句，请完整准确书写，注意大小写、三单与标点）</h2>
    ${sents.map((s, idx) => `
      <div class="sent-row">
        <div class="sent-cn">${idx + 1}. ${ucEsc(s.cn)}</div>
        <div class="write-line"></div>
      </div>
    `).join('')}
  ` : ''}

  ${words.length > 0 ? `
    <h2>二、单元核心必背词 / 短语默写（共 ${words.length} 词）</h2>
    <div class="word-grid">
      ${words.map((w, idx) => `
        <div class="word-cell">
          <span class="word-cn">${idx + 1}. ${ucEsc(w.cn)}</span>
          <span class="word-line"></span>
        </div>
      `).join('')}
    </div>
  ` : ''}

  <div class="page-break">
    <h1 class="sheet-title">【家长核对专用】${ucEsc(list.unit)} 标准答案与易错防坑批注</h1>
    ${sents.length > 0 ? `
      <h2>一、重点句子标准答案与批改要点</h2>
      <table class="ans-table">
        <thead><tr><th style="width:36px;">序号</th><th style="width:28%;">中文题目</th><th style="width:34%;">标准答案</th><th>老师防坑批注</th></tr></thead>
        <tbody>
          ${sents.map((s, idx) => `
            <tr>
              <td>${idx + 1}</td>
              <td>${ucEsc(s.cn)}</td>
              <td class="ans-en">${ucEsc(s.en)}</td>
              <td class="ans-tip">${ucEsc(s.tip || '')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    ` : ''}
    ${words.length > 0 ? `
      <h2>二、核心词汇标准答案与助记</h2>
      <table class="ans-table">
        <thead><tr><th style="width:36px;">序号</th><th style="width:24%;">中文释义</th><th style="width:24%;">标准拼写</th><th>记忆与易错点</th></tr></thead>
        <tbody>
          ${words.map((w, idx) => `
            <tr>
              <td>${idx + 1}</td>
              <td>${ucEsc(w.cn)}</td>
              <td class="ans-en">${ucEsc(w.en)} ${w.phonetic ? `<span style="font-weight:400;color:#6b7280;">${ucEsc(w.phonetic)}</span>` : ''}</td>
              <td class="ans-tip">${ucEsc(w.tip || '')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    ` : ''}
  </div>
</body>
</html>`;
  }

  function printActiveUnitChecklist() {
    const list = getActiveChecklist();
    if (!list) return;
    const html = buildPrintableChecklistHtml(list);
    const win = window.open('', '_blank', 'width=920,height=760');
    if (!win) {
      if (typeof showToast === 'function') showToast('浏览器拦截了弹出打印窗口，请允许弹窗后重试~');
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
  }

  // --------------------------------------------------------------------------
  // ➕ 批量解析 & 导入新单元检查单（支持“中文 | 英文 | 易错提示 | 可选同义答案”逐行粘贴）
  // --------------------------------------------------------------------------
  function parseBatchChecklistLines(rawText, prefix) {
    const lines = String(rawText || '').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
    const out = [];
    lines.forEach((line, idx) => {
      // 去掉行首序号（如 "1. " 或 "1、"）
      const cleaned = line.replace(/^\d+[.、)）]\s*/, '').trim();
      const parts = cleaned.split(/\s*[|｜]\s*/);
      if (parts.length >= 2 && parts[0] && parts[1]) {
        const cn = parts[0].trim();
        const en = parts[1].trim();
        const tip = (parts[2] || '').trim();
        const altRaw = (parts[3] || '').trim();
        const acceptAlt = altRaw ? altRaw.split(/\s*[\/;；]\s*/).filter(Boolean) : [];
        out.push({
          id: `${prefix}_${Date.now()}_${idx}`,
          cn,
          en,
          acceptAlt,
          tip,
          tags: ['自定义录入']
        });
      }
    });
    return out;
  }

  function openUnitCheckImportModal(editingListId = '') {
    UC_STATE.mode = 'import';
    if (editingListId) {
      const target = getAllUnitChecklists().find(x => x.id === editingListId);
      if (target) {
        UC_STATE.importForm = {
          editingId: target.id,
          subject: target.subject,
          semester: target.semester,
          unit: target.unit,
          title: target.title || `${target.unit} 重点词句过关单`,
          sentencesRaw: (target.sentences || []).map(s =>
            [s.cn, s.en, s.tip || '', (s.acceptAlt || []).join(' / ')].filter((v, i) => i < 2 || v).join(' | ')
          ).join('\n'),
          wordsRaw: (target.words || []).map(w =>
            [w.cn, w.en, w.tip || '', (w.acceptAlt || []).join(' / ')].filter((v, i) => i < 2 || v).join(' | ')
          ).join('\n')
        };
      }
    } else {
      UC_STATE.importForm = {
        editingId: '',
        subject: UC_STATE.subject || '英语',
        semester: UC_STATE.semester || '初一上',
        unit: '',
        title: '',
        sentencesRaw: '',
        wordsRaw: ''
      };
    }
    renderUnitChecklistView();
  }

  function saveUnitCheckImportForm() {
    const subjEl = document.getElementById('ucImpSubject');
    const semEl = document.getElementById('ucImpSemester');
    const unitEl = document.getElementById('ucImpUnit');
    const titleEl = document.getElementById('ucImpTitle');
    const sentEl = document.getElementById('ucImpSentences');
    const wordEl = document.getElementById('ucImpWords');

    const subject = (subjEl ? subjEl.value : UC_STATE.importForm.subject) || '英语';
    const semester = (semEl ? semEl.value : UC_STATE.importForm.semester) || '初一上';
    const unit = String(unitEl ? unitEl.value : '').trim();
    const title = String(titleEl ? titleEl.value : '').trim() || `${unit} 重点词句过关单`;
    const sentences = parseBatchChecklistLines(sentEl ? sentEl.value : '', 'cs');
    const words = parseBatchChecklistLines(wordEl ? wordEl.value : '', 'cw');

    if (!unit) {
      if (typeof showToast === 'function') showToast('请填写单元名称，例如：Unit 4 My Favourite Subject');
      return;
    }
    if (sentences.length === 0 && words.length === 0) {
      if (typeof showToast === 'function') showToast('请至少按「中文 | 英文 | 提示」格式粘贴一条句子或单词哦！');
      return;
    }

    const id = UC_STATE.importForm.editingId || `UC_${Date.now()}`;
    const newList = {
      id,
      subject,
      semester,
      unit,
      title,
      badge: '✨ 家长/老师定制',
      sourceNote: `更新时间 ${new Date().toISOString().slice(0, 10)} · 共 ${sentences.length} 句 / ${words.length} 词`,
      sentences,
      words,
      isCustom: true
    };

    const existIdx = UC_STATE.customLists.findIndex(x => x.id === id);
    if (existIdx >= 0) UC_STATE.customLists[existIdx] = newList;
    else UC_STATE.customLists.unshift(newList);
    persistCustomLists();

    UC_STATE.subject = subject;
    UC_STATE.semester = semester;
    UC_STATE.activeListId = id;
    UC_STATE.mode = 'study';
    if (typeof showToast === 'function') showToast(`✅ 已保存【${unit}】过关单（${sentences.length} 句 + ${words.length} 词），随时可以开始抽查！`);
    renderUnitChecklistView();
  }

  function exportUnitChecklistsBackup() {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      customLists: UC_STATE.customLists,
      progress: UC_STATE.progress
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `若婷单元过关单备份_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (typeof showToast === 'function') showToast('📥 已导出 JSON 备份，可在手机/iPad 上一键导入同步！');
  }

  function importUnitChecklistsBackupFromFile(inputEl) {
    const file = inputEl && inputEl.files && inputEl.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (Array.isArray(parsed.customLists)) {
          const map = new Map();
          UC_STATE.customLists.forEach(x => { if (x && x.id) map.set(x.id, x); });
          parsed.customLists.forEach(x => { if (x && x.id) map.set(x.id, x); });
          UC_STATE.customLists = Array.from(map.values());
          persistCustomLists();
        }
        if (parsed.progress && typeof parsed.progress === 'object') {
          Object.assign(UC_STATE.progress, parsed.progress);
          persistProgress();
        }
        if (typeof showToast === 'function') showToast('✅ 备份导入成功！自定义单元单与过关记录已合并同步。');
        renderUnitChecklistView();
      } catch (e) {
        if (typeof showToast === 'function') showToast('❌ 备份文件格式不正确，请选择导出的 JSON 文件。');
      }
    };
    reader.readAsText(file);
  }

  // --------------------------------------------------------------------------
  // 主视图渲染 (view-unitcheck)
  // --------------------------------------------------------------------------
  function renderUnitChecklistView() {
    syncUnitChecklistsFromServer();
    const container = document.getElementById('view-unitcheck');
    if (!container) return;

    const allLists = getAllUnitChecklists();
    const subjects = ['英语', '语文', '数学', '生物', '历史', '道法', '地理', '物理', '化学'];
    const semesters = ['初一上', '初一下', '初二上', '初二下', '初三上', '初三下', '初四上', '初四下'];

    const filteredLists = allLists.filter(x =>
      (UC_STATE.subject === 'ALL' || x.subject === UC_STATE.subject) &&
      (UC_STATE.semester === 'ALL' || x.semester === UC_STATE.semester)
    );
    const activeList = filteredLists.find(x => x.id === UC_STATE.activeListId) || filteredLists[0] || getActiveChecklist();
    if (activeList) UC_STATE.activeListId = activeList.id;

    // 1. 顶部横幅与学科/学期筛选
    const headerHtml = `
      <div class="uc-hero-bar">
        <div class="uc-hero-left">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <h1 class="uc-hero-title">📋 单元词句过关抽查舱</h1>
            <span class="badge" style="background:#fef3c7;color:#92400e;font-weight:900;">老师同款检查机制</span>
          </div>
          <p class="uc-hero-sub">按单元整理重点句子与必背单词：支持「遮罩速背 → 键盘/词块抽查 → 逐词标红批改 → 一键打印 A4 默写纸 → 错句定向复测」</p>
        </div>
        <div class="uc-hero-actions">
          <button class="duo-btn primary" onclick="window.ucOpenImport('')">➕ 录入/批量导入新单元</button>
          <button class="zen-btn-ghost" onclick="window.ucExportBackup()" title="导出自定义单元单与过关记录">📥 导出备份</button>
          <label class="zen-btn-ghost" style="cursor:pointer;display:inline-flex;align-items:center;gap:4px;" title="从 JSON 备份恢复">
            📤 导入备份
            <input type="file" accept=".json" style="display:none;" onchange="window.ucImportBackupFile(this)" />
          </label>
        </div>
      </div>

      <div class="uc-filter-row">
        <div class="uc-pill-group">
          ${subjects.map(s => {
            const cnt = allLists.filter(x => x.subject === s).length;
            return `<button class="uc-filter-pill ${UC_STATE.subject === s ? 'active' : ''}" onclick="window.ucSetSubject('${s}')">${s}${cnt > 0 ? ` <span class="uc-pill-cnt">${cnt}</span>` : ''}</button>`;
          }).join('')}
        </div>
        <select class="topbar-grade-select" style="background:#fff;color:#0f172a;border-color:#cbd5e1;" onchange="window.ucSetSemester(this.value)">
          <option value="ALL" ${UC_STATE.semester === 'ALL' ? 'selected' : ''}>全部学期</option>
          ${semesters.map(sem => `<option value="${sem}" ${UC_STATE.semester === sem ? 'selected' : ''}>${sem}</option>`).join('')}
        </select>
      </div>
    `;

    // 2. 录入 / 批量导入表单视图
    if (UC_STATE.mode === 'import') {
      const f = UC_STATE.importForm;
      container.innerHTML = `
        <div class="zen-home-wrap">
          ${headerHtml}
          <div class="zen-unit-block" style="margin-top:16px;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
              <h2 style="margin:0;font-size:19px;font-weight:900;color:#0f172a;">
                ${f.editingId ? '✏️ 编辑本单元重点词句单' : '➕ 录入 / 批量粘贴新单元重点句与单词'}
              </h2>
              <button class="zen-btn-ghost" onclick="window.ucSetMode('study')">← 返回单元列表</button>
            </div>

            <div class="uc-import-tip-box">
              💡 <strong>超省事用法</strong>：以后每次学完新单元，把老师发的句子发给我，或让我“按固定格式生成某单元重点句和单词”，你直接<strong>整段复制粘贴</strong>到下面输入框，点保存即可开始听写、拼句抽查和打印 A4 默写纸！<br/>
              每行格式：<code>中文题目 | 标准英文(或标准答案) | 易错提示(选填) | 同义备选答案用 / 隔开(选填)</code>
            </div>

            <div class="uc-import-meta-grid">
              <label>学科
                <select id="ucImpSubject" class="uc-input">
                  ${subjects.map(s => `<option value="${s}" ${f.subject === s ? 'selected' : ''}>${s}</option>`).join('')}
                </select>
              </label>
              <label>学期
                <select id="ucImpSemester" class="uc-input">
                  ${semesters.map(s => `<option value="${s}" ${f.semester === s ? 'selected' : ''}>${s}</option>`).join('')}
                </select>
              </label>
              <label>单元名称（必填）
                <input id="ucImpUnit" type="text" class="uc-input" value="${ucEsc(f.unit)}" placeholder="例如：Unit 4 My Favourite Subject" />
              </label>
              <label>检查单标题（选填）
                <input id="ucImpTitle" type="text" class="uc-input" value="${ucEsc(f.title)}" placeholder="例如：Unit 4 老师重点 10 句 + 核心词" />
              </label>
            </div>

            <div class="uc-import-textarea-grid">
              <label>
                <div style="font-weight:800;margin-bottom:6px;">📝 重点句子（每行 1 句：中文 | 英文 | 易错提示）</div>
                <textarea id="ucImpSentences" class="uc-textarea" rows="10" placeholder="1. 这对球拍真好。 | These ping-pong bats are nice. | these配复数bats和are&#10;2. 他花很多时间读书。 | He spends a lot of time reading. | spends三单 + spend doing">${ucEsc(f.sentencesRaw)}</textarea>
              </label>
              <label>
                <div style="font-weight:800;margin-bottom:6px;">🔤 核心单词 / 短语（每行 1 词：中文 | 英文 | 记忆技巧）</div>
                <textarea id="ucImpWords" class="uc-textarea" rows="10" placeholder="膝盖 | knee | 首字母k不发音&#10;在一起 | together | to + get + her">${ucEsc(f.wordsRaw)}</textarea>
              </label>
            </div>

            <div style="display:flex;justify-content:flex-end;gap:12px;margin-top:16px;">
              <button class="zen-btn-ghost" onclick="window.ucSetMode('study')">取消</button>
              <button class="duo-btn primary" onclick="window.ucSaveImport()">💾 保存并立即开始考察</button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    // 3. 单元选择卡片条
    const unitCardsHtml = filteredLists.length === 0
      ? `<div class="zen-unit-block" style="text-align:center;padding:32px;margin-top:14px;">
          <div style="font-size:38px;margin-bottom:8px;">📝</div>
          <div style="font-size:17px;font-weight:800;color:#0f172a;margin-bottom:6px;">当前筛选下暂无预设单元过关单</div>
          <div style="font-size:13.5px;color:#64748b;margin-bottom:16px;">你可以点击下方按钮一键批量粘贴该单元的重点句子与核心词，马上开启抽查！</div>
          <button class="duo-btn primary" onclick="window.ucOpenImport('')">➕ 为【${ucEsc(UC_STATE.semester)}·${ucEsc(UC_STATE.subject)}】新建单元过关单</button>
        </div>`
      : `
        <div class="uc-unit-cards-grid">
          ${filteredLists.map(item => {
            const st = computeListStats(item);
            const isActive = activeList && activeList.id === item.id;
            return `
              <button class="uc-unit-card ${isActive ? 'active' : ''}" onclick="window.ucSelectList('${item.id}')">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">
                  <span class="badge" style="background:${isActive ? '#e0e7ff' : '#f1f5f9'};color:${isActive ? '#3730a3' : '#475569'};font-weight:800;">${ucEsc(item.badge || item.semester)}</span>
                  <span style="font-size:12.5px;font-weight:900;color:${st.pct >= 80 ? '#15803d' : '#4f46e5'};">过关率 ${st.pct}%</span>
                </div>
                <div class="uc-unit-card-title">${ucEsc(item.unit)}</div>
                <div class="uc-unit-card-meta">
                  <span>📝 句子 ${st.sPass}/${st.sTotal}</span>
                  <span>🔤 单词 ${st.wPass}/${st.wTotal}</span>
                  ${st.failCnt > 0 ? `<span style="color:#dc2626;font-weight:800;">🔴 错项 ${st.failCnt}</span>` : ''}
                </div>
                <div class="uc-progress-track"><div class="uc-progress-fill" style="width:${st.pct}%;"></div></div>
              </button>
            `;
          }).join('')}
        </div>
      `;

    if (!activeList || filteredLists.length === 0) {
      container.innerHTML = `<div class="zen-home-wrap">${headerHtml}${unitCardsHtml}</div>`;
      return;
    }

    const stats = computeListStats(activeList);

    // 4. 当前选中单元的主操作台（模式切换：考前速背 vs 交互抽查 vs 打印）
    let stageHtml = '';
    if (UC_STATE.mode === 'drill') {
      const d = UC_STATE.drill;
      if (d.finished) {
        const rightCnt = d.results.filter(r => r.isCorrect).length;
        const wrongCnt = d.results.length - rightCnt;
        const acc = Math.round((rightCnt / Math.max(1, d.results.length)) * 100);
        stageHtml = `
          <div class="zen-unit-block" style="text-align:center;padding:28px;">
            <div style="font-size:52px;margin-bottom:6px;">${acc === 100 ? '👑' : acc >= 80 ? '🏆' : '💪'}</div>
            <h2 style="font-size:23px;font-weight:900;color:#0f172a;margin:0 0 6px;">
              【${ucEsc(activeList.unit)}】过关抽查完成 · 得分 ${acc}%（${rightCnt}/${d.results.length}）
            </h2>
            <p style="font-size:14px;color:#64748b;margin-bottom:18px;">
              ${wrongCnt === 0 ? '太厉害啦！本轮重点词句 100% 一次通关！' : `有 ${wrongCnt} 项已自动标红加入【未过关复测池】，趁热再过一遍就能彻底记住！`}
            </p>
            <div class="data-table-wrap" style="text-align:left;margin-bottom:20px;">
              <table class="data-table">
                <thead>
                  <tr><th>中文题目</th><th>你的作答</th><th>标准答案</th><th>结果</th></tr>
                </thead>
                <tbody>
                  ${d.results.map(r => `
                    <tr>
                      <td style="font-weight:700;">${ucEsc(r.item.cn)}</td>
                      <td style="font-weight:800;color:${r.isCorrect ? '#15803d' : '#dc2626'};">${ucEsc(r.userAnswer)}</td>
                      <td style="font-weight:800;color:#1e293b;">${ucEsc(r.item.en)}</td>
                      <td>${r.isCorrect ? '<span class="badge status-green">🟢 过关</span>' : '<span class="badge status-red">🔴 待重测</span>'}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
            <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
              ${wrongCnt > 0 ? `<button class="duo-btn primary" onclick="window.ucRetryWrong()">🔁 立即重测这 ${wrongCnt} 道错题</button>` : ''}
              <button class="duo-btn indigo" onclick="window.ucStartDrill('${d.scope}')">🎲 重新全测一轮</button>
              <button class="zen-btn-ghost" onclick="window.ucSetMode('study')">📖 返回背诵清单</button>
            </div>
          </div>
        `;
      } else {
        const cur = d.items[d.index] || d.items[0];
        const isWord = cur._kind === 'word';
        const isCnTarget = isChineseContent(cur.en);
        const tilePreview = d.selectedTileIdxs
          .map(i => (d.tilePool[i] ? d.tilePool[i].text : ''))
          .join(isCnTarget ? '' : ' ');

        stageHtml = `
          <div class="zen-unit-block uc-drill-stage">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="badge" style="background:#eef2ff;color:#4338ca;font-weight:900;">
                  ✍️ ${isWord ? '核心词默写' : '重点句翻译过关'} (${d.index + 1} / ${d.items.length})
                </span>
                ${(cur.tags || []).map(t => `<span class="badge status-gray">${ucEsc(t)}</span>`).join('')}
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="zen-btn-ghost ${d.inputMode === 'type' ? 'active' : ''}" onclick="window.ucSetDrillInputMode('type')">⌨️ 键盘默写</button>
                <button class="zen-btn-ghost ${d.inputMode === 'tiles' ? 'active' : ''}" onclick="window.ucSetDrillInputMode('tiles')">🧩 词块拼句</button>
                <button class="zen-btn-ghost" onclick="window.ucSetMode('study')">← 退出抽查</button>
              </div>
            </div>

            <div class="uc-drill-prompt-box">
              <div style="flex:1;">
                <div style="font-size:13px;font-weight:800;color:#6366f1;margin-bottom:6px;">
                  ${isWord ? '请根据中文释义写出对应的英文单词 / 短语：' : '请将下面这句老师重点句翻译并准确默写出来：'}
                </div>
                <div style="font-size:22px;font-weight:900;color:#0f172a;line-height:1.45;">${ucEsc(cur.cn)}</div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="zen-btn-ghost" onclick="window.ucToggleFirstLetter()">💡 ${d.showFirstLetter ? '隐藏首字母提示' : '提示首字母'}</button>
                <button class="duo-btn primary" onclick="window.ucSpeak('${ucEsc(cur.en)}', '${ucEsc(cur.cn)}')">🔊 听标准读音</button>
              </div>
            </div>

            ${d.showFirstLetter ? `
              <div class="uc-hint-banner">
                💡 <strong>首字母骨架提示：</strong><code>${ucEsc(buildFirstLetterHint(cur.en))}</code>
              </div>
            ` : ''}

            ${d.inputMode === 'type' ? `
              <div class="uc-drill-input-wrap">
                <input
                  id="ucDrillInputField"
                  type="text"
                  class="dictation-text-input ${d.submitted ? (d.isCorrect ? 'is-right' : 'is-wrong') : ''}"
                  value="${ucEsc(d.userInput)}"
                  placeholder="${isWord ? '输入拼写，按回车提交核对...' : '输入完整英文句子（自动兼容缩写与大小写），按回车提交...'}"
                  autocomplete="off"
                  autocapitalize="off"
                  spellcheck="false"
                  oninput="window.ucHandleDrillInput(this.value)"
                  onkeydown="if(event.key==='Enter'){event.preventDefault();${d.submitted ? 'window.ucNextDrill()' : 'window.ucSubmitDrill()'};}"
                  ${d.submitted ? 'readonly' : ''}
                />
                ${!d.submitted ? `
                  <button class="duo-btn primary" style="padding:12px 24px;font-size:15px;" onclick="window.ucSubmitDrill()">✓ 提交核对</button>
                ` : `
                  <button class="duo-btn primary" style="padding:12px 24px;font-size:15px;" onclick="window.ucNextDrill()">${d.index < d.items.length - 1 ? '下一题 ➔' : '查看过关成绩单 🏆'}</button>
                `}
              </div>
            ` : `
              <div class="uc-tiles-answer-zone ${d.submitted ? (d.isCorrect ? 'is-right' : 'is-wrong') : ''}">
                ${d.selectedTileIdxs.length === 0
                  ? '<span style="color:#94a3b8;font-size:14px;">👆 点击下方词块，按正确语序拼出完整句子...</span>'
                  : d.selectedTileIdxs.map((poolIdx, pos) => `
                      <button class="uc-word-tile selected" ${d.submitted ? 'disabled' : `onclick="window.ucRemoveTileAt(${pos})"`}>
                        ${ucEsc(d.tilePool[poolIdx] ? d.tilePool[poolIdx].text : '')}
                      </button>
                    `).join('')}
              </div>
              <div class="uc-tiles-pool">
                ${d.tilePool.map((tok, idx) => {
                  const used = d.selectedTileIdxs.includes(idx);
                  return `<button class="uc-word-tile ${used ? 'used' : ''}" ${(used || d.submitted) ? 'disabled' : `onclick="window.ucPickTile(${idx})"`}>${ucEsc(tok.text)}</button>`;
                }).join('')}
              </div>
              <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:14px;">
                ${!d.submitted ? `
                  <button class="zen-btn-ghost" onclick="window.ucClearTiles()">清空重拼</button>
                  <button class="duo-btn primary" style="padding:11px 24px;" onclick="window.ucSubmitDrill()">✓ 提交核对</button>
                ` : `
                  <button class="duo-btn primary" style="padding:11px 24px;" onclick="window.ucNextDrill()">${d.index < d.items.length - 1 ? '下一题 ➔' : '查看过关成绩单 🏆'}</button>
                `}
              </div>
            `}

            ${d.submitted ? `
              <div class="uc-feedback-card ${d.isCorrect ? 'is-right' : 'is-wrong'}">
                <div style="font-size:16px;font-weight:900;margin-bottom:8px;">
                  ${d.isCorrect ? '🎉 回答正确！已标记为【🟢 已过关】' : '💡 差一点点，对照下面红笔标出的细节再看一遍：'}
                </div>
                <div style="font-size:16px;margin-bottom:6px;">
                  <strong>标准答案：</strong><span style="font-weight:900;color:#0f172a;">${ucEsc(cur.en)}</span>
                  <button class="status-mini-btn" style="margin-left:8px;" onclick="window.ucSpeak('${ucEsc(cur.en)}', '${ucEsc(cur.cn)}')">🔊 跟读</button>
                </div>
                ${!d.isCorrect && d.diffHtml ? `
                  <div style="font-size:15px;margin-bottom:8px;">
                    <strong>逐词标红核对（红底为漏写/拼错词）：</strong>${d.diffHtml}
                  </div>
                ` : ''}
                ${cur.tip ? `
                  <div style="font-size:13.5px;color:#9f1239;background:#fff1f2;padding:8px 12px;border-radius:8px;margin-top:6px;font-weight:700;">
                    ⚠️ <strong>老师防坑批注：</strong>${ucEsc(cur.tip)}
                  </div>
                ` : ''}
              </div>
            ` : ''}
          </div>
        `;
      }
    } else {
      // Study mode: 考前速背与家长口头抽查清单
      const sents = (activeList.sentences || []).map(x => Object.assign({ _kind: 'sentence' }, x));
      const words = (activeList.words || []).map(x => Object.assign({ _kind: 'word' }, x));
      let displayItems = [];
      if (UC_STATE.studyFilter === 'sentence') displayItems = sents;
      else if (UC_STATE.studyFilter === 'word') displayItems = words;
      else if (UC_STATE.studyFilter === 'unpassed') displayItems = [...sents, ...words].filter(x => getItemStatus(activeList.id, x.id) !== 'pass');
      else displayItems = [...sents, ...words];

      stageHtml = `
        <div class="zen-unit-block" style="margin-top:16px;">
          <div class="uc-unit-toolbar">
            <div>
              <h2 style="margin:0 0 4px;font-size:19px;font-weight:900;color:#0f172a;">
                ${ucEsc(activeList.title || activeList.unit)}
              </h2>
              <div style="font-size:13px;color:#64748b;">
                ${ucEsc(activeList.sourceNote || '')} · 总过关进度 <strong>${stats.passed}/${stats.total}</strong>（${stats.pct}%）
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="duo-btn primary" onclick="window.ucStartDrill('sentence')">✍️ 抽查重点句 (${stats.sTotal})</button>
              <button class="duo-btn indigo" onclick="window.ucStartDrill('word')">🔤 听写核心词 (${stats.wTotal})</button>
              <button class="zen-btn-ghost" onclick="window.ucStartDrill('unpassed')" style="border-color:#fda4af;color:#be123c;font-weight:800;">🔁 只测未过关 (${stats.total - stats.passed})</button>
              <button class="zen-btn-ghost" onclick="window.ucPrintSheet()">🖨️ 打印默写纸</button>
              <button class="zen-btn-ghost" onclick="window.ucOpenImport('${activeList.id}')">✏️ 编辑/追加词句</button>
            </div>
          </div>

          <div class="uc-subtoolbar">
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="uc-mini-tab ${UC_STATE.studyFilter === 'all' ? 'active' : ''}" onclick="window.ucSetStudyFilter('all')">全部 (${stats.total})</button>
              <button class="uc-mini-tab ${UC_STATE.studyFilter === 'sentence' ? 'active' : ''}" onclick="window.ucSetStudyFilter('sentence')">📝 重点句 (${stats.sTotal})</button>
              <button class="uc-mini-tab ${UC_STATE.studyFilter === 'word' ? 'active' : ''}" onclick="window.ucSetStudyFilter('word')">🔤 核心词 (${stats.wTotal})</button>
              <button class="uc-mini-tab ${UC_STATE.studyFilter === 'unpassed' ? 'active' : ''}" onclick="window.ucSetStudyFilter('unpassed')">🔴 未过关 (${stats.total - stats.passed})</button>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="uc-mini-tab ${UC_STATE.maskMode === 'none' ? 'active' : ''}" onclick="window.ucSetMask('none')">👁️ 全部显示</button>
              <button class="uc-mini-tab ${UC_STATE.maskMode === 'hide_en' ? 'active' : ''}" onclick="window.ucSetMask('hide_en')">🙈 遮英文背诵</button>
              <button class="uc-mini-tab ${UC_STATE.maskMode === 'hide_cn' ? 'active' : ''}" onclick="window.ucSetMask('hide_cn')">🙈 遮中文自测</button>
            </div>
          </div>

          <div class="uc-items-list">
            ${displayItems.length === 0 ? `
              <div style="text-align:center;padding:28px;color:#15803d;font-weight:800;">
                🎉 太棒了！该筛选下全部条目都已过关！
              </div>
            ` : displayItems.map((it, idx) => {
              const st = getItemStatus(activeList.id, it.id);
              const peekKey = getProgressKey(activeList.id, it.id);
              const isPeeked = Boolean(UC_STATE.peekIds[peekKey]);
              const hideEn = UC_STATE.maskMode === 'hide_en' && !isPeeked;
              const hideCn = UC_STATE.maskMode === 'hide_cn' && !isPeeked;

              return `
                <div class="uc-item-row status-${st}">
                  <div class="uc-item-idx">${it._kind === 'sentence' ? `句${idx + 1}` : `词${idx + 1}`}</div>
                  <div class="uc-item-main">
                    <div class="uc-item-cn ${hideCn ? 'uc-masked' : ''}" ${hideCn ? `onclick="window.ucTogglePeek('${peekKey}')" title="点击偷看中文"` : ''}>
                      ${hideCn ? '🙈 点击查看中文释义' : ucEsc(it.cn)}
                    </div>
                    <div class="uc-item-en ${hideEn ? 'uc-masked' : ''}" ${hideEn ? `onclick="window.ucTogglePeek('${peekKey}')" title="点击核对标准英文"` : ''}>
                      ${hideEn ? '🙈 看上方中文先背一遍，点击核对答案' : `${ucEsc(it.en)} ${it.phonetic ? `<span class="uc-phonetic">${ucEsc(it.phonetic)}</span>` : ''}`}
                    </div>
                    ${it.tip ? `<div class="uc-item-tip">⚠️ ${ucEsc(it.tip)}</div>` : ''}
                  </div>
                  <div class="uc-item-ops">
                    <button class="status-mini-btn" onclick="window.ucSpeak('${ucEsc(it.en)}', '${ucEsc(it.cn)}')" title="朗读发音">🔊</button>
                    <button class="status-mini-btn ${st === 'pass' ? 'is-pass' : ''}" onclick="window.ucMarkItem('${activeList.id}', '${it.id}', '${st === 'pass' ? 'todo' : 'pass'}')" title="家长口头抽查通过">
                      ${st === 'pass' ? '🟢 已过关' : '✓ 过关'}
                    </button>
                    <button class="status-mini-btn ${st === 'fail' ? 'is-fail' : ''}" onclick="window.ucMarkItem('${activeList.id}', '${it.id}', 'fail')" title="标记待重测">
                      ${st === 'fail' ? '🔴 待重测' : '✕ 没记住'}
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="zen-home-wrap">
        ${headerHtml}
        ${unitCardsHtml}
        ${stageHtml}
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // 暴露全局交互接口（供 HTML onclick 与测试脚本调用）
  // --------------------------------------------------------------------------
  window.renderUnitChecklistView = renderUnitChecklistView;
  window.openUnitChecklistForSubject = function (subjName, semCode, unitHint) {
    if (subjName) UC_STATE.subject = subjName;
    if (semCode && semCode !== 'ALL') UC_STATE.semester = semCode;
    if (unitHint) {
      const matched = getAllUnitChecklists().find(x =>
        x.subject === UC_STATE.subject &&
        (x.unit.includes(unitHint) || unitHint.includes(x.unit))
      );
      if (matched) UC_STATE.activeListId = matched.id;
    }
    UC_STATE.mode = 'study';
    if (typeof switchTab === 'function') switchTab('unitcheck');
    else renderUnitChecklistView();
  };

  window.ucSetSubject = function (s) {
    UC_STATE.subject = s;
    UC_STATE.mode = 'study';
    const match = getAllUnitChecklists().find(x => x.subject === s && (UC_STATE.semester === 'ALL' || x.semester === UC_STATE.semester));
    if (match) UC_STATE.activeListId = match.id;
    renderUnitChecklistView();
  };
  window.ucSetSemester = function (sem) {
    UC_STATE.semester = sem;
    UC_STATE.mode = 'study';
    renderUnitChecklistView();
  };
  window.ucSelectList = function (id) {
    UC_STATE.activeListId = id;
    UC_STATE.mode = 'study';
    UC_STATE.peekIds = {};
    renderUnitChecklistView();
  };
  window.ucSetMode = function (mode) {
    UC_STATE.mode = mode;
    renderUnitChecklistView();
  };
  window.ucSetStudyFilter = function (f) {
    UC_STATE.studyFilter = f;
    renderUnitChecklistView();
  };
  window.ucSetMask = function (m) {
    UC_STATE.maskMode = m;
    UC_STATE.peekIds = {};
    renderUnitChecklistView();
  };
  window.ucTogglePeek = function (key) {
    UC_STATE.peekIds[key] = !UC_STATE.peekIds[key];
    renderUnitChecklistView();
  };
  window.ucMarkItem = function (listId, itemId, status) {
    setItemStatus(listId, itemId, status);
    renderUnitChecklistView();
  };
  window.ucSpeak = speakUnitCheckItem;
  window.ucStartDrill = startUnitCheckDrill;
  window.ucSetDrillInputMode = function (mode) {
    UC_STATE.drill.inputMode = mode;
    if (mode === 'tiles' && !UC_STATE.drill.submitted) prepareCurrentDrillTiles();
    renderUnitChecklistView();
  };
  window.ucHandleDrillInput = function (val) {
    UC_STATE.drill.userInput = val;
  };
  window.ucToggleFirstLetter = function () {
    UC_STATE.drill.showFirstLetter = !UC_STATE.drill.showFirstLetter;
    renderUnitChecklistView();
  };
  window.ucPickTile = function (idx) {
    if (UC_STATE.drill.submitted) return;
    if (!UC_STATE.drill.selectedTileIdxs.includes(idx)) {
      UC_STATE.drill.selectedTileIdxs.push(idx);
      if (typeof playCommercialSound === 'function') playCommercialSound('click');
      renderUnitChecklistView();
    }
  };
  window.ucRemoveTileAt = function (pos) {
    if (UC_STATE.drill.submitted) return;
    UC_STATE.drill.selectedTileIdxs.splice(pos, 1);
    renderUnitChecklistView();
  };
  window.ucClearTiles = function () {
    if (UC_STATE.drill.submitted) return;
    UC_STATE.drill.selectedTileIdxs = [];
    renderUnitChecklistView();
  };
  window.ucSubmitDrill = submitUnitCheckDrillAnswer;
  window.ucNextDrill = nextUnitCheckDrillItem;
  window.ucRetryWrong = retryUnitCheckWrongItems;
  window.ucPrintSheet = printActiveUnitChecklist;
  window.ucOpenImport = openUnitCheckImportModal;
  window.ucSaveImport = saveUnitCheckImportForm;
  window.ucExportBackup = exportUnitChecklistsBackup;
  window.ucImportBackupFile = importUnitChecklistsBackupFromFile;

  // 供自动化测试使用的导出句柄
  window.__UC_TEST_API = {
    gradeUnitCheckAnswer,
    buildFirstLetterHint,
    parseBatchChecklistLines,
    buildPrintableChecklistHtml,
    getAllUnitChecklists,
    UC_STATE
  };
})();
