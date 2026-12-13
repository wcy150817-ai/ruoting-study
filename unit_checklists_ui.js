// ============================================================================
// 📋 单元词句过关抽查舱 (Unit Checklist & Teacher-Style Drill Engine)
// 两大独立专属频道：🔤 单词单独过关（卡片背诵/盲听拼写/字母积木/纯单词A4打印） + 📝 重点句单独过关（遮罩背诵/键盘翻译/词块拼句/纯句子A4打印）
// ============================================================================

(function () {
  const CUSTOM_LISTS_KEY = 'ZX_UNIT_CHECKLISTS_CUSTOM_V1';
  const PROGRESS_KEY = 'ZX_UNIT_CHECKLIST_PROGRESS_V1';

  const UC_STATE = {
    subject: '英语',
    semester: (typeof SAVED_DEFAULT_SEMESTER !== 'undefined' ? SAVED_DEFAULT_SEMESTER : '初一上'),
    activeListId: 'ENG_Y1A_U2',
    channel: 'words', // 'words'（🔤 单词单独过关） | 'sentences'（📝 重点句单独过关）
    mode: 'study', // 'study' | 'drill' | 'import'
    onlyUnpassed: false,
    maskMode: 'none', // 'none' | 'hide_en' | 'hide_cn'
    peekIds: {},
    customLists: [],
    progress: {},
    serverLoaded: false,
    drill: {
      active: false,
      scope: 'word', // 'word' | 'sentence' | 'unpassed_word' | 'unpassed_sentence' | 'mixed'
      inputMode: 'type', // 'type' | 'tiles'
      autoPlayAudio: false,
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
  if (window.__zxPendingUcRoute) {
    const st = window.__zxPendingUcRoute;
    if (st.sem) UC_STATE.semester = st.sem;
    if (st.subj) UC_STATE.subject = st.subj;
    if (st.list) UC_STATE.activeListId = st.list;
    if (st.ch === 'words' || st.ch === 'sentences') UC_STATE.channel = st.ch;
    window.__zxPendingUcRoute = null;
  }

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
    return rec ? rec.status : 'todo';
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
    const sFail = sents.filter(x => getItemStatus(list.id, x.id) === 'fail').length;
    const wFail = words.filter(x => getItemStatus(list.id, x.id) === 'fail').length;
    const total = sents.length + words.length;
    const passed = sPass + wPass;
    const pct = total > 0 ? Math.round((passed / total) * 100) : 0;
    const wPct = words.length > 0 ? Math.round((wPass / words.length) * 100) : 0;
    const sPct = sents.length > 0 ? Math.round((sPass / sents.length) * 100) : 0;
    return {
      sTotal: sents.length, sPass, sFail, sPct,
      wTotal: words.length, wPass, wFail, wPct,
      failCnt: sFail + wFail, total, passed, pct
    };
  }

  // --------------------------------------------------------------------------
  // 智能判分引擎（兼容缩写、多套答案、单词逐字母标红 & 句子逐词标红）
  // --------------------------------------------------------------------------
  function isChineseContent(text) {
    return /[\u4e00-\u9fa5]/.test(String(text || ''));
  }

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
      [/\bi'd\b/g, 'i would'],
      [/\bi'll\b/g, 'i will'],
      [/\byou'll\b/g, 'you will'],
      [/\bneedn't\b/g, 'need not'],
      [/\bmustn't\b/g, 'must not']
    ];
    for (const [re, rep] of contractions) {
      s = s.replace(re, rep);
    }
    s = s
      .replace(/(?:^|\s)-\s+/g, ' ')
      .replace(/[.,?!;:，。？！；："'()（）]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return s;
  }

  // LCS 逐字符对比（用于单个英文单词或中文词条拼写错误精准标红漏字母/错字母）
  function buildCharDiffHtml(userStr, targetStr) {
    const a = Array.from(userStr.toLowerCase());
    const b = Array.from(targetStr);
    const bl = Array.from(targetStr.toLowerCase());
    const m = a.length;
    const n = bl.length;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i][j] = a[i] === bl[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    const matchedTarget = new Set();
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (a[i] === bl[j]) {
        matchedTarget.add(j);
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        i++;
      } else {
        j++;
      }
    }
    return b.map((ch, idx) => {
      if (matchedTarget.has(idx)) {
        return `<span style="color:#15803d;font-weight:800;">${ucEsc(ch)}</span>`;
      }
      return `<span style="background:#fee2e2;color:#b91c1c;padding:1px 4px;border-radius:4px;font-weight:900;text-decoration:underline;">${ucEsc(ch)}</span>`;
    }).join('');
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

    // 单个单词或中文内容 ➔ 逐字母/逐字精准标红
    const isSingleWord = !isCn && !/\s/.test(targetMain);
    if (isCn || isSingleWord) {
      const cleanT = isCn ? normalizeCheckAnswer(targetMain, true) : targetMain;
      return { isCorrect: false, diffHtml: buildCharDiffHtml(normUser, cleanT) };
    }

    // 英文句子/短语 ➔ 逐词标红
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
    if (!isCn && typeof speakPhonicsEnglish === 'function') {
      speakPhonicsEnglish(clean, label || clean);
      return;
    }
    if (!isCn && typeof window.speakEnglishViaDictOrBrowser === 'function') {
      window.speakEnglishViaDictOrBrowser(clean, 'en-US', false);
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
        const targetLang = isCn ? 'zh-CN' : 'en-US';
        u.lang = targetLang;
        if (typeof window.pickBestSpeechVoice === 'function') {
          const best = window.pickBestSpeechVoice(targetLang);
          if (best) u.voice = best;
        }
        u.rate = 0.92;
        window.speechSynthesis.speak(u);
      } catch (e) {}
    }
  }

  // --------------------------------------------------------------------------
  // 抽查出题（单词字母积木拼词 + 句子词块拼句 + 自动语音听写）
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
    const isWordMode = cur._kind === 'word' && !isChineseContent(raw) && !/\s/.test(raw);
    const tokens = (isWordMode || isChineseContent(raw))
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

  function startUnitCheckDrill(scope = 'word', inputMode = null, autoPlayAudio = false) {
    const list = getActiveChecklist();
    if (!list) return;
    const sents = (list.sentences || []).map(x => Object.assign({ _kind: 'sentence' }, x));
    const words = (list.words || []).map(x => Object.assign({ _kind: 'word' }, x));

    let pool = [];
    if (scope === 'word') pool = words;
    else if (scope === 'sentence') pool = sents;
    else if (scope === 'unpassed_word') {
      pool = words.filter(x => getItemStatus(list.id, x.id) !== 'pass');
      if (pool.length === 0) {
        if (typeof showToast === 'function') showToast('🎉 本单元所有单词已全部过关！为你开启全套复习巩固~');
        pool = words;
      }
    } else if (scope === 'unpassed_sentence') {
      pool = sents.filter(x => getItemStatus(list.id, x.id) !== 'pass');
      if (pool.length === 0) {
        if (typeof showToast === 'function') showToast('🎉 本单元所有重点句已全部过关！为你开启全套复习巩固~');
        pool = sents;
      }
    } else if (scope === 'unpassed') {
      pool = [...sents, ...words].filter(x => getItemStatus(list.id, x.id) !== 'pass');
      if (pool.length === 0) pool = [...sents, ...words];
    } else {
      pool = [...words, ...sents];
    }

    if (pool.length === 0) {
      if (typeof showToast === 'function') showToast('本单元该分类暂无条目，点击「编辑/追加词句」可立即补充~');
      return;
    }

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
      inputMode: inputMode || 'type',
      autoPlayAudio: Boolean(autoPlayAudio),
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
    if (autoPlayAudio && ordered[0]) {
      setTimeout(() => speakUnitCheckItem(ordered[0].en, ordered[0].cn), 220);
    }
  }

  function submitUnitCheckDrillAnswer() {
    const list = getActiveChecklist();
    const d = UC_STATE.drill;
    if (!list || !d.active || d.submitted) return;
    const cur = d.items[d.index];
    if (!cur) return;

    let answerStr = '';
    if (d.inputMode === 'tiles') {
      const isLetterTiles = isChineseContent(cur.en) || (cur._kind === 'word' && !/\s/.test(cur.en));
      const joiner = isLetterTiles ? '' : ' ';
      answerStr = d.selectedTileIdxs.map(idx => (d.tilePool[idx] ? d.tilePool[idx].text : '')).join(joiner).trim();
    } else {
      const inp = document.getElementById('ucDrillInputField');
      answerStr = String(inp ? inp.value : d.userInput || '').trim();
    }

    if (!answerStr) {
      if (typeof showToast === 'function') showToast('先写下答案或点选拼块再提交核对哦~');
      return;
    }

    d.userInput = answerStr;
    const graded = gradeUnitCheckAnswer(answerStr, cur);
    d.submitted = true;
    d.isCorrect = graded.isCorrect;
    d.diffHtml = graded.diffHtml;

    setItemStatus(list.id, cur.id, graded.isCorrect ? 'pass' : 'fail', answerStr);
    d.results.push({ item: cur, userAnswer: answerStr, isCorrect: graded.isCorrect });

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
      const cur = d.items[d.index];
      if (d.autoPlayAudio && cur) {
        setTimeout(() => speakUnitCheckItem(cur.en, cur.cn), 180);
      }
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
      startUnitCheckDrill(d.scope, d.inputMode, d.autoPlayAudio);
      return;
    }
    UC_STATE.drill = {
      active: true,
      scope: d.scope,
      inputMode: d.inputMode,
      autoPlayAudio: d.autoPlayAudio,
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
    if (d.autoPlayAudio && wrongItems[0]) {
      setTimeout(() => speakUnitCheckItem(wrongItems[0].en, wrongItems[0].cn), 180);
    }
  }

  // --------------------------------------------------------------------------
  // 🖨️ 三种独立 A4 打印卷：纯单词听写纸 / 纯重点句默写卷 / 词+句合订卷
  // --------------------------------------------------------------------------
  function buildPrintableChecklistHtml(list, printMode = 'both') {
    const sents = (printMode === 'words') ? [] : (Array.isArray(list.sentences) ? list.sentences : []);
    const words = (printMode === 'sentences') ? [] : (Array.isArray(list.words) ? list.words : []);
    const today = new Date().toISOString().slice(0, 10);
    const modeLabel = printMode === 'words'
      ? '核心单词专项听写卷'
      : printMode === 'sentences'
        ? '重点句子专项默写卷'
        : '重点句与核心词过关默写卷';

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<title>${ucEsc(list.semester)} ${ucEsc(list.subject)} · ${ucEsc(list.unit)} ${modeLabel}</title>
<style>
  @page { size: A4; margin: 14mm 15mm; }
  body { font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif; color: #111827; margin: 0; padding: 18px; line-height: 1.55; }
  .no-print { text-align: center; margin-bottom: 16px; padding: 10px; background: #eef2ff; border-radius: 10px; }
  .no-print button { background: #4f46e5; color: #fff; border: none; padding: 10px 22px; border-radius: 8px; font-size: 15px; font-weight: 700; cursor: pointer; margin: 0 6px; }
  .sheet-title { text-align: center; font-size: 20px; font-weight: 900; margin: 0 0 6px; }
  .sheet-meta { display: flex; justify-content: space-between; font-size: 13px; color: #374151; border-bottom: 2px solid #111827; padding-bottom: 8px; margin-bottom: 16px; }
  h2 { font-size: 15px; font-weight: 900; margin: 16px 0 10px; padding: 4px 10px; background: #f3f4f6; border-left: 4px solid #111827; }
  .sent-row { margin-bottom: 15px; page-break-inside: avoid; }
  .sent-cn { font-size: 14px; font-weight: 700; margin-bottom: 6px; }
  .write-line { border-bottom: 1px solid #6b7280; height: 26px; margin-bottom: 4px; }
  .word-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 24px; }
  .word-cell { display: flex; align-items: baseline; gap: 8px; font-size: 14px; page-break-inside: avoid; }
  .word-cn { min-width: 125px; font-weight: 700; }
  .word-line { flex: 1; border-bottom: 1px solid #6b7280; height: 22px; }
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

  <h1 class="sheet-title">${ucEsc(list.semester)} ${ucEsc(list.subject)} · ${ucEsc(list.unit)} ${modeLabel}</h1>
  <div class="sheet-meta">
    <span>姓名：__________</span>
    <span>日期：${today}</span>
    <span>用时：______ 分钟</span>
    <span>过关得分：______ / ${sents.length * 10 + words.length * 5}</span>
  </div>

  ${words.length > 0 ? `
    <h2>${sents.length > 0 ? '一、' : ''}单元核心单词 / 短语默写（共 ${words.length} 词，每词 5 分）</h2>
    <div class="word-grid">
      ${words.map((w, idx) => `
        <div class="word-cell">
          <span class="word-cn">${idx + 1}. ${ucEsc(w.cn)}</span>
          <span class="word-line"></span>
        </div>
      `).join('')}
    </div>
  ` : ''}

  ${sents.length > 0 ? `
    <h2>${words.length > 0 ? '二、' : ''}核心重点句子默写（共 ${sents.length} 句，每句 10 分，注意三单、大小写与标点）</h2>
    ${sents.map((s, idx) => `
      <div class="sent-row">
        <div class="sent-cn">${idx + 1}. ${ucEsc(s.cn)}</div>
        <div class="write-line"></div>
      </div>
    `).join('')}
  ` : ''}

  <div class="page-break">
    <h1 class="sheet-title">【家长核对专用】${ucEsc(list.unit)} 标准答案与易错批注</h1>
    ${words.length > 0 ? `
      <h2>核心词汇标准答案与助记</h2>
      <table class="ans-table">
        <thead><tr><th style="width:36px;">序号</th><th style="width:24%;">中文释义</th><th style="width:26%;">标准拼写与音标</th><th>拼写助记与防错点</th></tr></thead>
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
    ${sents.length > 0 ? `
      <h2>重点句子标准答案与批改要点</h2>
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
  </div>
</body>
</html>`;
  }

  function printActiveUnitChecklist(printMode = 'both') {
    const list = getActiveChecklist();
    if (!list) return;
    const html = buildPrintableChecklistHtml(list, printMode);
    const win = window.open('', '_blank', 'width=920,height=760');
    if (!win) {
      if (typeof showToast === 'function') showToast('浏览器拦截了弹出打印窗口，请允许弹窗后重试~');
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
  }

  function exportActiveUnitChecklistDocx(exportMode = 'both') {
    if (!window.SimpleDocx) {
      if (typeof showToast === 'function') showToast('⚠️ DOCX 导出引擎未加载，请刷新页面后重试');
      return;
    }
    const list = getActiveChecklist();
    if (!list) return;

    const allWords = list.words || [];
    const allSents = list.sentences || [];
    const words = exportMode === 'sentences' ? [] : allWords;
    const sents = exportMode === 'words' ? [] : allSents;
    const modeTitle = exportMode === 'words'
      ? '核心单词专项默写纸'
      : (exportMode === 'sentences' ? '重点句子专项默写卷' : '核心词句合订默写过关卷');
    const todayStr = new Date().toLocaleDateString('zh-CN');

    const {
      STYLE, wRun, wPara, wTable, docHeader, secHead, blankLines,
      answerPageBanner, createDocxBlob, downloadBlob
    } = window.SimpleDocx;

    const parts = [];
    parts.push(...docHeader(
      `${list.semester} ${list.subject} · ${list.unit} ${modeTitle}`,
      list.sourceNote || `${list.unit} 同步词句默写抽查单（末页附家长核对标准答案）`,
      `日期：${todayStr}     姓名：${(window.SimpleDocx && window.SimpleDocx.getStudentName()) || '____________'}     得分：________     家长签字：____________`
    ));

    const cnNums = ['一', '二'];
    let secNo = 0;

    // 1. 单词双栏默写表
    if (words.length > 0) {
      parts.push(secHead(cnNums[secNo++], '单元核心单词 / 术语默写', `共 ${words.length} 词，每词 5 分`));
      const wRows = [];
      for (let i = 0; i < words.length; i += 2) {
        const w1 = words[i];
        const w2 = words[i + 1];
        const fmt = (w, idx) => w ? `${idx + 1}. ${w.cn}\n______________________` : '';
        wRows.push([fmt(w1, i), fmt(w2, i + 1)]);
      }
      parts.push(wTable(wRows, [4819, 4819], { sz: STYLE.BODY_SZ, padY: 65, padX: 90 }));
    }

    // 2. 重点句子逐行默写区
    if (sents.length > 0) {
      parts.push(secHead(cnNums[secNo++], '核心重点句子默写', `共 ${sents.length} 句，每句 10 分 · 注意大小写与标点`));
      sents.forEach((s, idx) => {
        parts.push(wPara(`${idx + 1}. ${s.cn}`, { bold: true, sz: STYLE.STEM_SZ, color: STYLE.INK, before: 80, after: 25, keepNext: true }));
        parts.push(...blankLines(1));
      });
    }

    // 3. 独立分页参考答案与家长核对页
    parts.push(...answerPageBanner(`${list.semester} · ${list.subject} · ${list.unit} 标准答案与易错批注`));
    let ansNo = 0;

    if (words.length > 0) {
      parts.push(secHead(cnNums[ansNo++], '核心词汇标准答案与助记', `共 ${words.length} 词`));
      const ansWRows = [['序号', '中文释义 / 题干', '标准拼写与音标', '拼写助记与防错点']];
      words.forEach((w, idx) => {
        ansWRows.push([
          { text: String(idx + 1), align: 'center' },
          w.cn || '',
          { text: `${w.en || ''}${w.phonetic ? ` (${w.phonetic})` : ''}`, bold: true, color: STYLE.PRIMARY },
          w.tip || ''
        ]);
      });
      parts.push(wTable(ansWRows, [720, 2900, 2700, 3318], { headerRow: true, sz: 19, padY: 50, padX: 70 }));
    }

    if (sents.length > 0) {
      parts.push(secHead(cnNums[ansNo++], '重点句子标准答案与批改要点', `共 ${sents.length} 句`));
      const ansSRows = [['序号', '中文题目 / 挖空', '标准答案', '老师防坑批注']];
      sents.forEach((s, idx) => {
        ansSRows.push([
          { text: String(idx + 1), align: 'center' },
          s.cn || '',
          { text: s.en || '', bold: true, color: STYLE.PRIMARY },
          s.tip || ''
        ]);
      });
      parts.push(wTable(ansSRows, [720, 2800, 3400, 2718], { headerRow: true, sz: 19, padY: 50, padX: 70 }));
    }

    const blob = createDocxBlob(parts.join('\n'));
    const fileName = `${list.semester}_${list.subject}_${list.unit}_${modeTitle}.docx`;
    downloadBlob(blob, fileName);
    if (typeof showToast === 'function') {
      showToast(`📄 已导出统一排版 Word (.docx)：${fileName}`);
    }
  }

  // --------------------------------------------------------------------------
  // ➕ 批量解析 & 导入新单元检查单
  // --------------------------------------------------------------------------
  function parseBatchChecklistLines(rawText, prefix) {
    const lines = String(rawText || '').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
    const out = [];
    lines.forEach((line, idx) => {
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
      if (typeof showToast === 'function') showToast('请至少按「中文 | 英文 | 提示」格式粘贴一条单词或句子哦！');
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
      sourceNote: `更新时间 ${new Date().toISOString().slice(0, 10)} · 共 ${words.length} 词 / ${sentences.length} 句`,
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
    if (typeof showToast === 'function') showToast(`✅ 已保存【${unit}】过关单（${words.length} 词 + ${sentences.length} 句），随时可以开始抽查！`);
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
    a.download = `智学空间_单元过关单备份_${new Date().toISOString().slice(0, 10)}.json`;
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

    const targetSubj = UC_STATE.subject || '英语';
    if (window.ZxLoader && targetSubj !== 'ALL' && !window.ZxLoader.isChecklistSubjectLoaded(targetSubj)) {
      window.ZxLoader.renderLoadingCard('view-unitcheck', `${targetSubj} · 单元词句过关`);
      window.ZxLoader.ensureChecklistSubject(targetSubj)
        .then(() => {
          if (typeof STATE === 'undefined' || STATE.activeTab === 'unitcheck') {
            renderUnitChecklistView();
          }
        })
        .catch(() => {
          window.ZxLoader.renderRetryCard('view-unitcheck', `${targetSubj} · 单元词句过关`, () => renderUnitChecklistView());
        });
      return;
    }

    const allLists = getAllUnitChecklists();
    const manifest = window.UNIT_CHECKLISTS_MANIFEST || null;
    const totalAllUnits = manifest && manifest.total
      ? Math.max(allLists.length, manifest.total + UC_STATE.customLists.filter(c => !allLists.some(b => b.isBuiltin && b.id === c.id)).length)
      : allLists.length;
    const subjects = ['英语', '语文', '数学', '生物', '历史', '道法', '地理', '物理', '化学'];
    const semesters = ['初一上', '初一下', '初二上', '初二下', '初三上', '初三下', '初四上', '初四下'];

    const filteredLists = allLists.filter(x =>
      (UC_STATE.subject === 'ALL' || x.subject === UC_STATE.subject) &&
      (UC_STATE.semester === 'ALL' || x.semester === UC_STATE.semester)
    );
    const activeList = filteredLists.find(x => x.id === UC_STATE.activeListId) || filteredLists[0] || getActiveChecklist();
    if (activeList) UC_STATE.activeListId = activeList.id;

    // 顶部总览横幅
    const headerHtml = `
      <div class="uc-hero-bar">
        <div class="uc-hero-left">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <h1 class="uc-hero-title">📋 按单元词句过关抽查舱</h1>
            <span class="badge" style="background:#eef2ff;color:#3730a3;font-weight:900;">已覆盖全库 ${totalAllUnits} 个单元</span>
          </div>
          <p class="uc-hero-sub">「🔤 单词单独过关」与「📝 重点句单独过关」双通道分离：独立听音拼写、字母/词块积木、逐字标红批改、单独打印 A4 默写纸</p>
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
            const loadedCnt = allLists.filter(x => x.subject === s).length;
            const manifestCnt = (manifest && manifest.bySubject && manifest.bySubject[s]) || 0;
            const cnt = Math.max(loadedCnt, manifestCnt);
            return `<button class="uc-filter-pill ${UC_STATE.subject === s ? 'active' : ''}" onclick="window.ucSetSubject('${s}')">${s} <span class="uc-pill-cnt">${cnt}</span></button>`;
          }).join('')}
        </div>
        <select class="topbar-grade-select" style="background:#fff;color:#0f172a;border-color:#cbd5e1;" onchange="window.ucSetSemester(this.value)">
          <option value="ALL" ${UC_STATE.semester === 'ALL' ? 'selected' : ''}>全部学期 (${allLists.filter(x => x.subject === UC_STATE.subject).length}单元)</option>
          ${semesters.map(sem => {
            const sc = allLists.filter(x => x.subject === UC_STATE.subject && x.semester === sem).length;
            return `<option value="${sem}" ${UC_STATE.semester === sem ? 'selected' : ''}>${sem} (${sc}单元)</option>`;
          }).join('')}
        </select>
      </div>
    `;

    // 录入 / 编辑界面
    if (UC_STATE.mode === 'import') {
      const f = UC_STATE.importForm;
      container.innerHTML = `
        <div class="zen-home-wrap">
          ${headerHtml}
          <div class="zen-unit-block" style="margin-top:16px;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
              <h2 style="margin:0;font-size:19px;font-weight:900;color:#0f172a;">
                ${f.editingId ? '✏️ 编辑 / 追加本单元单词与重点句' : '➕ 录入 / 批量粘贴新单元单词与重点句'}
              </h2>
              <button class="zen-btn-ghost" onclick="window.ucSetMode('study')">← 返回单元列表</button>
            </div>
            <div class="uc-import-tip-box">
              💡 <strong>每行格式</strong>：<code>中文释义/题目 | 英文单词或句子 | 易错提示(选填) | 同义备选答案用 / 隔开(选填)</code><br/>
              以后只需让我按此格式生成某单元的单词或重点句，直接整段粘贴到对应输入框即可！
            </div>
            <div class="uc-import-meta-grid">
              <label>学科
                <select id="ucImpSubject" class="uc-input">
                  ${subjects.map(s => `<option value="${s}" ${f.subject === s ? 'selected' : ''}>${s}</option>`).join('')}
                </select>
              </label>
              <label>学期
                <select id="ucImpSemester" class="uc-input">
                  ${semesters.map(sem => `<option value="${sem}" ${f.semester === sem ? 'selected' : ''}>${sem}</option>`).join('')}
                </select>
              </label>
              <label>单元名称（必填）
                <input id="ucImpUnit" type="text" class="uc-input" value="${ucEsc(f.unit)}" placeholder="例如：Unit 4 My Favourite Subject" />
              </label>
              <label>检查单标题（选填）
                <input id="ucImpTitle" type="text" class="uc-input" value="${ucEsc(f.title)}" placeholder="例如：Unit 4 老师重点句 + 必背词" />
              </label>
            </div>
            <div class="uc-import-textarea-grid">
              <label>
                <div style="font-weight:800;margin-bottom:6px;">🔤 核心单词 / 短语（每行 1 词：中文 | 英文 | 记忆法）</div>
                <textarea id="ucImpWords" class="uc-textarea" rows="11" placeholder="膝盖 | knee | 首字母k不发音&#10;在一起 | together | to + get + her">${ucEsc(f.wordsRaw)}</textarea>
              </label>
              <label>
                <div style="font-weight:800;margin-bottom:6px;">📝 重点句子（每行 1 句：中文 | 英文 | 易错提示）</div>
                <textarea id="ucImpSentences" class="uc-textarea" rows="11" placeholder="1. 这对球拍真好。 | These ping-pong bats are nice. | these配复数bats和are">${ucEsc(f.sentencesRaw)}</textarea>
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

    // 单元横向选择卡（显示该学科该学期的全部单元）
    const unitCardsHtml = filteredLists.length === 0
      ? `<div class="zen-unit-block" style="text-align:center;padding:28px;margin-top:12px;">
          <div style="font-size:34px;margin-bottom:8px;">📝</div>
          <div style="font-size:16px;font-weight:800;color:#0f172a;margin-bottom:8px;">当前学期该学科暂未开课或无预设单元</div>
          <button class="duo-btn primary" onclick="window.ucOpenImport('')">➕ 手动新建单元过关单</button>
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
                  <span style="font-size:12px;font-weight:900;color:${st.pct >= 80 ? '#15803d' : '#4f46e5'};">${st.pct}%</span>
                </div>
                <div class="uc-unit-card-title">${ucEsc(item.unit)}</div>
                <div class="uc-unit-card-meta">
                  <span>🔤 词 ${st.wPass}/${st.wTotal}</span>
                  <span>📝 句 ${st.sPass}/${st.sTotal}</span>
                  ${st.failCnt > 0 ? `<span style="color:#dc2626;font-weight:800;">🔴 错${st.failCnt}</span>` : ''}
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

    // 两大独立主频道切换栏：🔤 单词单独过关  vs  📝 重点句单独过关
    const channelTabsHtml = `
      <div class="uc-channel-switcher">
        <button class="uc-channel-btn ${UC_STATE.channel === 'words' ? 'active is-words' : ''}" onclick="window.ucSetChannel('words')">
          <span class="uc-channel-icon">🔤</span>
          <span class="uc-channel-text">
            <strong>单词单独过关（${stats.wPass}/${stats.wTotal} 词）</strong>
            <small>音标词卡 · 听音盲拼 · 字母积木 · 纯单词A4纸</small>
          </span>
        </button>
        <button class="uc-channel-btn ${UC_STATE.channel === 'sentences' ? 'active is-sents' : ''}" onclick="window.ucSetChannel('sentences')">
          <span class="uc-channel-icon">📝</span>
          <span class="uc-channel-text">
            <strong>重点句单独过关（${stats.sPass}/${stats.sTotal} 句）</strong>
            <small>遮罩背诵 · 整句翻译 · 词块拼句 · 纯句子A4纸</small>
          </span>
        </button>
      </div>
    `;

    let stageHtml = '';
    if (UC_STATE.mode === 'drill') {
      const d = UC_STATE.drill;
      if (d.finished) {
        const rightCnt = d.results.filter(r => r.isCorrect).length;
        const wrongCnt = d.results.length - rightCnt;
        const acc = Math.round((rightCnt / Math.max(1, d.results.length)) * 100);
        const isWordSession = d.scope.includes('word');
        stageHtml = `
          <div class="zen-unit-block" style="text-align:center;padding:28px;margin-top:14px;">
            <div style="font-size:52px;margin-bottom:6px;">${acc === 100 ? '👑' : acc >= 80 ? '🏆' : '💪'}</div>
            <h2 style="font-size:22px;font-weight:900;color:#0f172a;margin:0 0 6px;">
              【${ucEsc(activeList.unit)}】${isWordSession ? '单词专项抽查' : '重点句专项抽查'}完成 · ${acc}%（${rightCnt}/${d.results.length}）
            </h2>
            <p style="font-size:14px;color:#64748b;margin-bottom:18px;">
              ${wrongCnt === 0 ? '太棒啦！全部一次过关！' : `有 ${wrongCnt} 项已标红加入错项池，立刻再测一遍就能牢记！`}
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
              <button class="duo-btn indigo" onclick="window.ucStartDrill('${d.scope}', '${d.inputMode}', ${d.autoPlayAudio})">🎲 重新全测一轮</button>
              <button class="zen-btn-ghost" onclick="window.ucSetMode('study')">📖 返回本单元清单</button>
            </div>
          </div>
        `;
      } else {
        const cur = d.items[d.index] || d.items[0];
        const isWord = cur._kind === 'word';

        stageHtml = `
          <div class="zen-unit-block uc-drill-stage">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="badge" style="background:${isWord ? '#fdf2f8' : '#eef2ff'};color:${isWord ? '#be185d' : '#4338ca'};font-weight:900;">
                  ${isWord ? (d.autoPlayAudio ? '🎧 单词听音盲拼' : '🔤 单词专项默写') : '✍️ 重点句翻译过关'} (${d.index + 1} / ${d.items.length})
                </span>
                ${cur.phonetic ? `<span class="badge status-gray">${ucEsc(cur.phonetic)}</span>` : ''}
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="zen-btn-ghost ${d.inputMode === 'type' ? 'active' : ''}" onclick="window.ucSetDrillInputMode('type')">⌨️ 键盘拼写</button>
                <button class="zen-btn-ghost ${d.inputMode === 'tiles' ? 'active' : ''}" onclick="window.ucSetDrillInputMode('tiles')">${isWord ? '🔤 字母积木拼词' : '🧩 词块连词成句'}</button>
                <button class="zen-btn-ghost" onclick="window.ucSetMode('study')">← 退出抽查</button>
              </div>
            </div>

            <div class="uc-drill-prompt-box">
              <div style="flex:1;">
                <div style="font-size:13px;font-weight:800;color:#6366f1;margin-bottom:6px;">
                  ${isWord ? '请听发音并结合中文释义，准确拼写出单词/短语：' : '请将下面这句本单元重点句完整默写/翻译出来：'}
                </div>
                <div style="font-size:22px;font-weight:900;color:#0f172a;line-height:1.45;">${ucEsc(cur.cn)}</div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="zen-btn-ghost" onclick="window.ucToggleFirstLetter()">💡 ${d.showFirstLetter ? '隐藏首字母提示' : '提示首字母'}</button>
                <button class="duo-btn primary" onclick="window.ucSpeak('${ucEsc(cur.en)}', '${ucEsc(cur.cn)}')">🔊 播放读音</button>
              </div>
            </div>

            ${d.showFirstLetter ? `
              <div class="uc-hint-banner">
                💡 <strong>首字母/字数提示：</strong><code>${ucEsc(buildFirstLetterHint(cur.en))}</code>（共 ${cur.en.length} 字符）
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
                  ? `<span style="color:#94a3b8;font-size:14px;">👆 点击下方${isWord ? '字母' : '词块'}，按顺序拼出正确答案...</span>`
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
                  ${d.isCorrect ? '🎉 拼写完全正确！已标记为【🟢 已过关】' : '💡 差一点点，对照下面红底标出的错漏位置再记一遍：'}
                </div>
                <div style="font-size:17px;margin-bottom:6px;">
                  <strong>标准答案：</strong><span style="font-weight:900;color:#0f172a;">${ucEsc(cur.en)}</span>
                  <button class="status-mini-btn" style="margin-left:8px;" onclick="window.ucSpeak('${ucEsc(cur.en)}', '${ucEsc(cur.cn)}')">🔊 跟读</button>
                </div>
                ${!d.isCorrect && d.diffHtml ? `
                  <div style="font-size:16px;margin-bottom:8px;letter-spacing:${isWord ? '1.5px' : '0'};">
                    <strong>${isWord ? '逐字母红笔纠错' : '逐词红笔纠错'}：</strong>${d.diffHtml}
                  </div>
                ` : ''}
                ${cur.tip ? `
                  <div style="font-size:13.5px;color:#9f1239;background:#fff1f2;padding:8px 12px;border-radius:8px;margin-top:6px;font-weight:700;">
                    ⚠️ <strong>记忆与防坑提示：</strong>${ucEsc(cur.tip)}
                  </div>
                ` : ''}
              </div>
            ` : ''}
          </div>
        `;
      }
    } else if (UC_STATE.channel === 'words') {
      // ==================== 🔤 单词单独过关频道 ====================
      const allWords = (activeList.words || []).map(x => Object.assign({ _kind: 'word' }, x));
      const words = UC_STATE.onlyUnpassed
        ? allWords.filter(w => getItemStatus(activeList.id, w.id) !== 'pass')
        : allWords;

      stageHtml = `
        <div class="zen-unit-block" style="margin-top:14px;">
          <div class="uc-unit-toolbar">
            <div>
              <h2 style="margin:0 0 4px;font-size:19px;font-weight:900;color:#0f172a;">
                🔤 【${ucEsc(activeList.unit)}】核心单词单独过关
              </h2>
              <div style="font-size:13px;color:#64748b;">
                单词已过关 <strong>${stats.wPass}/${stats.wTotal}</strong>（${stats.wPct}%）· 支持独立盲听拼写、字母积木拼词与纯单词 A4 打印
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="duo-btn primary" onclick="window.ucStartDrill('word', 'type', true)">🎧 听音盲拼 (${stats.wTotal}词)</button>
              <button class="duo-btn indigo" onclick="window.ucStartDrill('word', 'tiles', false)">🔤 字母积木拼词</button>
              <button class="zen-btn-ghost" style="border-color:#fda4af;color:#be123c;font-weight:800;" onclick="window.ucStartDrill('unpassed_word', 'type', true)">🔁 只测未过关词 (${stats.wTotal - stats.wPass})</button>
              <button class="zen-btn-ghost" onclick="window.ucPrintSheet('words')">🖨️ 打印纯单词纸</button>
              <button class="zen-btn-ghost" style="border-color:#6366f1;color:#4338ca;font-weight:800;" onclick="window.ucExportDocx('words')">📄 导出单词 DOCX</button>
              <button class="zen-btn-ghost" style="border-color:#d97706;color:#92400e;background:#fffbeb;font-weight:800;" onclick="window.ucOpenLaminatedCards()" title="生成扑克牌尺寸 (88×64mm) A4 八合一双面镜像随身塑封卡">🃏 本单元塑封卡</button>
              <button class="zen-btn-ghost" onclick="window.ucOpenImport('${activeList.id}')">✏️ 追加单词</button>
            </div>
          </div>

          <div class="uc-subtoolbar">
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="uc-mini-tab ${!UC_STATE.onlyUnpassed ? 'active' : ''}" onclick="window.ucSetOnlyUnpassed(false)">全部单词 (${stats.wTotal})</button>
              <button class="uc-mini-tab ${UC_STATE.onlyUnpassed ? 'active' : ''}" onclick="window.ucSetOnlyUnpassed(true)">🔴 仅看未过关 (${stats.wTotal - stats.wPass})</button>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="uc-mini-tab ${UC_STATE.maskMode === 'none' ? 'active' : ''}" onclick="window.ucSetMask('none')">👁️ 全部显示</button>
              <button class="uc-mini-tab ${UC_STATE.maskMode === 'hide_en' ? 'active' : ''}" onclick="window.ucSetMask('hide_en')">🙈 遮英文背拼写</button>
              <button class="uc-mini-tab ${UC_STATE.maskMode === 'hide_cn' ? 'active' : ''}" onclick="window.ucSetMask('hide_cn')">🙈 遮中文测词义</button>
            </div>
          </div>

          ${words.length === 0 ? `
            <div style="text-align:center;padding:30px;color:#15803d;font-weight:800;">
              🎉 太棒了！本单元单词已全部过关！
            </div>
          ` : `
            <div class="uc-word-cards-grid">
              ${words.map((w, idx) => {
                const st = getItemStatus(activeList.id, w.id);
                const peekKey = getProgressKey(activeList.id, w.id);
                const isPeeked = Boolean(UC_STATE.peekIds[peekKey]);
                const hideEn = UC_STATE.maskMode === 'hide_en' && !isPeeked;
                const hideCn = UC_STATE.maskMode === 'hide_cn' && !isPeeked;

                return `
                  <div class="uc-word-card status-${st}">
                    <div class="uc-word-card-top">
                      <span class="uc-item-idx">词 ${idx + 1}</span>
                      <div style="display:flex;gap:5px;">
                        <button class="status-mini-btn" onclick="window.ucSpeak('${ucEsc(w.en)}', '${ucEsc(w.cn)}')" title="播放标准读音">🔊</button>
                        <button class="status-mini-btn ${st === 'pass' ? 'is-pass' : ''}" onclick="window.ucMarkItem('${activeList.id}', '${w.id}', '${st === 'pass' ? 'todo' : 'pass'}')">${st === 'pass' ? '🟢 过关' : '✓ 会了'}</button>
                        <button class="status-mini-btn ${st === 'fail' ? 'is-fail' : ''}" onclick="window.ucMarkItem('${activeList.id}', '${w.id}', 'fail')">${st === 'fail' ? '🔴 重背' : '✕ 忘了'}</button>
                      </div>
                    </div>
                    <div class="uc-word-en ${hideEn ? 'uc-masked' : ''}" ${hideEn ? `onclick="window.ucTogglePeek('${peekKey}')"` : ''}>
                      ${hideEn ? '🙈 点击核对拼写' : `${ucEsc(w.en)} ${w.phonetic ? `<span class="uc-phonetic">${ucEsc(w.phonetic)}</span>` : ''}`}
                    </div>
                    <div class="uc-word-cn ${hideCn ? 'uc-masked' : ''}" ${hideCn ? `onclick="window.ucTogglePeek('${peekKey}')"` : ''}>
                      ${hideCn ? '🙈 点击核对词义' : ucEsc(w.cn)}
                    </div>
                    ${w.tip ? `<div class="uc-item-tip">💡 ${ucEsc(w.tip)}</div>` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
      `;
    } else {
      // ==================== 📝 重点句单独过关频道 ====================
      const allSents = (activeList.sentences || []).map(x => Object.assign({ _kind: 'sentence' }, x));
      const sents = UC_STATE.onlyUnpassed
        ? allSents.filter(s => getItemStatus(activeList.id, s.id) !== 'pass')
        : allSents;

      stageHtml = `
        <div class="zen-unit-block" style="margin-top:14px;">
          <div class="uc-unit-toolbar">
            <div>
              <h2 style="margin:0 0 4px;font-size:19px;font-weight:900;color:#0f172a;">
                📝 【${ucEsc(activeList.unit)}】重点句子单独过关
              </h2>
              <div style="font-size:13px;color:#64748b;">
                重点句已过关 <strong>${stats.sPass}/${stats.sTotal}</strong>（${stats.sPct}%）· ${ucEsc(activeList.sourceNote || '')}
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="duo-btn primary" onclick="window.ucStartDrill('sentence', 'type', false)">✍️ 键盘默写重点句 (${stats.sTotal})</button>
              <button class="duo-btn indigo" onclick="window.ucStartDrill('sentence', 'tiles', false)">🧩 词块连词成句</button>
              <button class="zen-btn-ghost" style="border-color:#fda4af;color:#be123c;font-weight:800;" onclick="window.ucStartDrill('unpassed_sentence', 'type', false)">🔁 只测未过关句 (${stats.sTotal - stats.sPass})</button>
              <button class="zen-btn-ghost" onclick="window.ucPrintSheet('sentences')">🖨️ 打印纯句子卷</button>
              <button class="zen-btn-ghost" onclick="window.ucPrintSheet('both')">🖨️ 词+句合订卷</button>
              <button class="zen-btn-ghost" style="border-color:#6366f1;color:#4338ca;font-weight:800;" onclick="window.ucExportDocx('both')">📄 导出合订 DOCX</button>
              <button class="zen-btn-ghost" style="border-color:#d97706;color:#92400e;background:#fffbeb;font-weight:800;" onclick="window.ucOpenLaminatedCards()" title="生成扑克牌尺寸 (88×64mm) A4 八合一双面镜像随身塑封卡">🃏 本单元塑封卡</button>
              <button class="zen-btn-ghost" onclick="window.ucOpenImport('${activeList.id}')">✏️ 追加句子</button>
            </div>
          </div>

          <div class="uc-subtoolbar">
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="uc-mini-tab ${!UC_STATE.onlyUnpassed ? 'active' : ''}" onclick="window.ucSetOnlyUnpassed(false)">全部句子 (${stats.sTotal})</button>
              <button class="uc-mini-tab ${UC_STATE.onlyUnpassed ? 'active' : ''}" onclick="window.ucSetOnlyUnpassed(true)">🔴 仅看未过关 (${stats.sTotal - stats.sPass})</button>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="uc-mini-tab ${UC_STATE.maskMode === 'none' ? 'active' : ''}" onclick="window.ucSetMask('none')">👁️ 全部显示</button>
              <button class="uc-mini-tab ${UC_STATE.maskMode === 'hide_en' ? 'active' : ''}" onclick="window.ucSetMask('hide_en')">🙈 遮英文背诵</button>
              <button class="uc-mini-tab ${UC_STATE.maskMode === 'hide_cn' ? 'active' : ''}" onclick="window.ucSetMask('hide_cn')">🙈 遮中文翻译</button>
            </div>
          </div>

          <div class="uc-items-list">
            ${sents.length === 0 ? `
              <div style="text-align:center;padding:28px;color:#15803d;font-weight:800;">
                🎉 太棒了！本单元重点句子已全部过关！
              </div>
            ` : sents.map((it, idx) => {
              const st = getItemStatus(activeList.id, it.id);
              const peekKey = getProgressKey(activeList.id, it.id);
              const isPeeked = Boolean(UC_STATE.peekIds[peekKey]);
              const hideEn = UC_STATE.maskMode === 'hide_en' && !isPeeked;
              const hideCn = UC_STATE.maskMode === 'hide_cn' && !isPeeked;

              return `
                <div class="uc-item-row status-${st}">
                  <div class="uc-item-idx">句 ${idx + 1}</div>
                  <div class="uc-item-main">
                    <div class="uc-item-cn ${hideCn ? 'uc-masked' : ''}" ${hideCn ? `onclick="window.ucTogglePeek('${peekKey}')"` : ''}>
                      ${hideCn ? '🙈 点击查看中文题目' : ucEsc(it.cn)}
                    </div>
                    <div class="uc-item-en ${hideEn ? 'uc-masked' : ''}" ${hideEn ? `onclick="window.ucTogglePeek('${peekKey}')"` : ''}>
                      ${hideEn ? '🙈 看中文先背一遍，点击核对英文答案' : ucEsc(it.en)}
                    </div>
                    ${it.tip ? `<div class="uc-item-tip">⚠️ ${ucEsc(it.tip)}</div>` : ''}
                  </div>
                  <div class="uc-item-ops">
                    <button class="status-mini-btn" onclick="window.ucSpeak('${ucEsc(it.en)}', '${ucEsc(it.cn)}')" title="整句朗读">🔊</button>
                    <button class="status-mini-btn ${st === 'pass' ? 'is-pass' : ''}" onclick="window.ucMarkItem('${activeList.id}', '${it.id}', '${st === 'pass' ? 'todo' : 'pass'}')">${st === 'pass' ? '🟢 已过关' : '✓ 过关'}</button>
                    <button class="status-mini-btn ${st === 'fail' ? 'is-fail' : ''}" onclick="window.ucMarkItem('${activeList.id}', '${it.id}', 'fail')">${st === 'fail' ? '🔴 待重测' : '✕ 没记住'}</button>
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
        ${channelTabsHtml}
        ${stageHtml}
      </div>
    `;
    if (window.ZxRouter && typeof window.ZxRouter.sync === 'function') {
      window.ZxRouter.sync();
    }
  }

  window.__zxGetUcRouteState = function () {
    return {
      sem: UC_STATE.semester || '',
      subj: UC_STATE.subject || '',
      list: UC_STATE.activeListId || '',
      ch: UC_STATE.channel || 'words'
    };
  };
  window.__zxRestoreUcRouteState = function (st) {
    if (!st) return;
    if (st.sem) UC_STATE.semester = st.sem;
    if (st.subj) UC_STATE.subject = st.subj;
    if (st.list) UC_STATE.activeListId = st.list;
    if (st.ch === 'words' || st.ch === 'sentences') UC_STATE.channel = st.ch;
  };
  window.__zxReloadUcFromLocal = function () {
    UC_STATE.customLists = [];
    UC_STATE.progress = {};
    try {
      const c = JSON.parse(localStorage.getItem(CUSTOM_LISTS_KEY) || '[]');
      if (Array.isArray(c)) UC_STATE.customLists = c;
    } catch (_) {}
    try {
      const p = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}');
      if (p && typeof p === 'object') UC_STATE.progress = p;
    } catch (_) {}
  };

  // --------------------------------------------------------------------------
  // 暴露全局交互接口
  // --------------------------------------------------------------------------
  window.renderUnitChecklistView = renderUnitChecklistView;
  window.openUnitChecklistForSubject = function (subjName, semCode, channel = 'words', unitHint = '') {
    if (subjName) UC_STATE.subject = subjName;
    if (semCode && semCode !== 'ALL') UC_STATE.semester = semCode;
    if (channel === 'words' || channel === 'sentences') UC_STATE.channel = channel;
    const finishOpen = () => {
      if (unitHint) {
        const matched = getAllUnitChecklists().find(x =>
          x.subject === UC_STATE.subject && (x.unit.includes(unitHint) || unitHint.includes(x.unit))
        );
        if (matched) UC_STATE.activeListId = matched.id;
      }
      UC_STATE.mode = 'study';
      if (typeof switchTab === 'function') switchTab('unitcheck');
      else renderUnitChecklistView();
    };
    if (window.ZxLoader && UC_STATE.subject && !window.ZxLoader.isChecklistSubjectLoaded(UC_STATE.subject)) {
      window.ZxLoader.ensureChecklistSubject(UC_STATE.subject).then(finishOpen).catch(finishOpen);
      return;
    }
    finishOpen();
  };

  window.ucSetSubject = function (s) {
    UC_STATE.subject = s;
    UC_STATE.mode = 'study';
    if (window.ZxLoader && s !== 'ALL' && !window.ZxLoader.isChecklistSubjectLoaded(s)) {
      renderUnitChecklistView();
      return;
    }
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
  window.ucSetChannel = function (ch) {
    UC_STATE.channel = ch;
    UC_STATE.mode = 'study';
    UC_STATE.onlyUnpassed = false;
    UC_STATE.peekIds = {};
    renderUnitChecklistView();
  };
  window.ucSetMode = function (mode) {
    UC_STATE.mode = mode;
    renderUnitChecklistView();
  };
  window.ucSetOnlyUnpassed = function (flag) {
    UC_STATE.onlyUnpassed = Boolean(flag);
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
  window.ucExportDocx = exportActiveUnitChecklistDocx;
  window.ucOpenLaminatedCards = function () {
    const list = getActiveChecklist();
    if (!list) return;
    if (window.LaminatedCardStudio && typeof window.LaminatedCardStudio.openForChecklist === 'function') {
      window.LaminatedCardStudio.openForChecklist(list, UC_STATE.progress);
    } else if (typeof showToast === 'function') {
      showToast('⚠️ 随身塑封卡引擎未加载，请刷新页面重试');
    }
  };
  window.ucOpenImport = openUnitCheckImportModal;
  window.ucSaveImport = saveUnitCheckImportForm;
  window.ucExportBackup = exportUnitChecklistsBackup;
  window.ucImportBackupFile = importUnitChecklistsBackupFromFile;

  window.__UC_TEST_API = {
    gradeUnitCheckAnswer,
    buildFirstLetterHint,
    parseBatchChecklistLines,
    buildPrintableChecklistHtml,
    getAllUnitChecklists,
    UC_STATE
  };
})();
