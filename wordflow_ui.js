// ============================================================================
// ⚡ 智学空间 · 沉浸式极速刷词舱 & 记忆曲线引擎 (public/wordflow_ui.js)
// 核心体验：
//   1. 中考考频 T1~T3 + 高中高频 T4 + 可选高频短语，跨年级打通去重
//   2. 默认「纯手动」Tinder 式单卡滑动（一键可切「自动连播流」）
//   3. 全端统一手势/键盘：左/← 不会 · 右/→ 会 · 上/↑ 彻底斩掉 · 下/↓ 重读+例句 · 空格/点卡 亮中文 · Z 撤回
//   4. 只读英文（高清自然发音优先 + Web Speech 自动降级），不读中文
//   5. 轻量艾宾浩斯记忆曲线（1/2/4/7/15/30天）+ 不会词隐形插队（+6/+4张）+ 无限流断点续刷
//   6. 真·沉浸式全屏锁死（禁止页面滚动、拦截返回键与 Esc，仅点「退出」展示战报后离开）
//   7. 每次详细计数 + 历史刷词流水 + 云端 Neon Postgres 自动同步
// ============================================================================

(function () {
  const STORAGE_KEY = 'ZX_WORDFLOW_STATE_V1';
  const SRS_INTERVALS = [1, 2, 4, 7, 15, 30]; // 天
  const MAX_SESSIONS_KEEP = 120;
  const MAX_UNDO = 30;

  const TIER_META = {
    1: { code: 'T1', name: '中考极高频', short: 'T1 极高频', desc: '卷面必见核心动词/连词/基础实词', bg: '#fef2f2', fg: '#b91c1c', bd: '#fecaca', bar: '#ef4444' },
    2: { code: 'T2', name: '中考高频主力', short: 'T2 中考主力', desc: '阅读完形拉开分差的主干词', bg: '#fff7ed', fg: '#c2410c', bd: '#fed7aa', bar: '#f97316' },
    3: { code: 'T3', name: '考纲全面补全', short: 'T3 考纲补全', desc: '新课标话题词与低频扫盲词', bg: '#eff6ff', fg: '#1d4ed8', bd: '#bfdbfe', bar: '#3b82f6' },
    4: { code: 'T4', name: '高中较高频', short: '高中高频', desc: '中考压轴阅读常客·只求看懂不强求拼写', bg: '#f5f3ff', fg: '#6d28d9', bd: '#ddd6fe', bar: '#8b5cf6' }
  };

  function getTodayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getDayNum(dateObj) {
    const d = dateObj || new Date();
    return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000);
  }

  function formatDateTime(ts) {
    const d = new Date(ts);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${mm}-${dd} ${hh}:${mi}`;
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.round(sec || 0));
    if (s < 60) return `${s}秒`;
    const m = Math.floor(s / 60);
    const r = s % 60;
    if (m < 60) return r > 0 ? `${m}分${r}秒` : `${m}分钟`;
    const h = Math.floor(m / 60);
    return `${h}小时${m % 60}分`;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function defaultState() {
    return {
      v: 1,
      cards: {}, // id -> { lv, ok, no, seen, due, cut }
      cursorId: '', // 当前线性考频流断点词 ID
      round: 1,
      totalAllTime: 0,
      daily: {}, // 'YYYY-MM-DD' -> { total, ok, no, cut, seen, dur }
      sessions: [], // [{ ts, dur, total, uniq, ok, no, cut, seen, mode }]
      prefs: {
        mode: 'manual', // 默认纯手动！可选 'auto'
        tiers: [1, 2, 3, 4],
        includePhrases: false,
        accent: 'uk', // 'uk' | 'us'
        autoAudio: true,
        revealSec: 1.5,
        dwellSec: 1.0,
        sort: 'freq' // 'freq' | 'wrong' | 'random'
      }
    };
  }

  function loadState() {
    const base = defaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;
      base.cards = (parsed.cards && typeof parsed.cards === 'object') ? parsed.cards : {};
      base.cursorId = typeof parsed.cursorId === 'string' ? parsed.cursorId : '';
      base.round = Math.max(1, Number(parsed.round || 1));
      base.totalAllTime = Math.max(0, Number(parsed.totalAllTime || 0));
      base.daily = (parsed.daily && typeof parsed.daily === 'object') ? parsed.daily : {};
      base.sessions = Array.isArray(parsed.sessions) ? parsed.sessions.slice(0, MAX_SESSIONS_KEEP) : [];
      if (parsed.prefs && typeof parsed.prefs === 'object') {
        base.prefs = Object.assign({}, base.prefs, parsed.prefs);
        if (!Array.isArray(base.prefs.tiers) || base.prefs.tiers.length === 0) {
          base.prefs.tiers = [1, 2, 3, 4];
        }
        base.prefs.mode = base.prefs.mode === 'auto' ? 'auto' : 'manual';
        base.prefs.accent = base.prefs.accent === 'us' ? 'us' : 'uk';
        base.prefs.revealSec = Math.min(3.5, Math.max(0.6, Number(base.prefs.revealSec || 1.5)));
        base.prefs.dwellSec = Math.min(3.0, Math.max(0.5, Number(base.prefs.dwellSec || 1.0)));
      }
    } catch (_) {}
    return base;
  }

  let wfState = loadState();

  function saveState() {
    try {
      // 仅保留最近 90 天每日聚合，保持云同步 JSON 轻量
      const keys = Object.keys(wfState.daily).sort();
      if (keys.length > 90) {
        keys.slice(0, keys.length - 90).forEach(k => { delete wfState.daily[k]; });
      }
      if (wfState.sessions.length > MAX_SESSIONS_KEEP) {
        wfState.sessions = wfState.sessions.slice(0, MAX_SESSIONS_KEEP);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(wfState));
    } catch (_) {}
  }

  function getDeck() {
    return Array.isArray(window.WORDFLOW_DECK) ? window.WORDFLOW_DECK : [];
  }

  function getDeckMap() {
    const deck = getDeck();
    const m = new Map();
    for (const w of deck) m.set(w.id, w);
    return m;
  }

  function computeStreakDays() {
    const today = new Date();
    let streak = 0;
    for (let i = 0; i < 365; i++) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const rec = wfState.daily[key];
      if (rec && Number(rec.total || 0) > 0) {
        streak++;
      } else if (i === 0) {
        // 今天还没刷不算断签，继续看昨天
        continue;
      } else {
        break;
      }
    }
    return streak;
  }

  function getSelectedPool(onlyWrongMode = false) {
    const deck = getDeck();
    const tierSet = new Set(wfState.prefs.tiers);
    const incPh = Boolean(wfState.prefs.includePhrases);
    return deck.filter(w => {
      const c = wfState.cards[w.id];
      if (c && c.cut) return false;
      if (onlyWrongMode) return Boolean(c && Number(c.no || 0) > 0 && Number(c.lv || 0) < 2);
      if (w.p && !incPh) return false;
      if (!w.p && !tierSet.has(w.t)) return false;
      return true;
    });
  }

  function getPoolStats() {
    const deck = getDeck();
    const todayNum = getDayNum();
    const todayRec = wfState.daily[getTodayStr()] || { total: 0, ok: 0, no: 0, cut: 0, seen: 0, dur: 0 };
    let mastered = 0;
    let cutCount = 0;
    let wrongCount = 0;
    let dueCount = 0;
    let coveredWords = 0;
    const tierStats = {
      1: { total: 0, known: 0, covered: 0 },
      2: { total: 0, known: 0, covered: 0 },
      3: { total: 0, known: 0, covered: 0 },
      4: { total: 0, known: 0, covered: 0 }
    };
    let phraseTotal = 0;
    let phraseKnown = 0;

    const tierSet = new Set(wfState.prefs.tiers);
    const incPh = Boolean(wfState.prefs.includePhrases);
    let activeTotal = 0;
    let activeCovered = 0;

    for (const w of deck) {
      const c = wfState.cards[w.id];
      const isCut = Boolean(c && c.cut);
      const isKnown = isCut || Boolean(c && Number(c.lv || 0) >= 1);
      const isTouched = Boolean(c && (c.cut || c.ok || c.no || c.seen));
      if (isCut) cutCount++;
      if (isKnown) mastered++;
      if (isTouched) coveredWords++;
      if (!isCut && c && Number(c.no || 0) > 0 && Number(c.lv || 0) < 2) wrongCount++;

      const inActive = (w.p ? incPh : tierSet.has(w.t));
      if (inActive) {
        activeTotal++;
        if (isTouched) activeCovered++;
        if (!isCut && c && Number(c.due || 0) > 0 && Number(c.due) <= todayNum) dueCount++;
      }

      if (w.p) {
        phraseTotal++;
        if (isKnown) phraseKnown++;
      } else if (tierStats[w.t]) {
        tierStats[w.t].total++;
        if (isKnown) tierStats[w.t].known++;
        if (isTouched) tierStats[w.t].covered++;
      }
    }

    return {
      deckTotal: deck.length,
      todayTotal: Number(todayRec.total || 0),
      todayOk: Number(todayRec.ok || 0),
      todayNo: Number(todayRec.no || 0),
      todayCut: Number(todayRec.cut || 0),
      todayDur: Number(todayRec.dur || 0),
      allTime: wfState.totalAllTime,
      streak: computeStreakDays(),
      mastered,
      cutCount,
      wrongCount,
      dueCount,
      coveredWords,
      activeTotal,
      activeCovered,
      tierStats,
      phraseTotal,
      phraseKnown
    };
  }

  // ==========================================================================
  // 🔊 英文纯发音引擎（高清在线词典发音优先 + 系统 Web Speech 自动降级，绝不读中文）
  // ==========================================================================
  let _audioEl = null;
  let _audioToken = 0;
  let _fallbackTimer = null;

  function ensureAudioEl() {
    if (!_audioEl) {
      _audioEl = new Audio();
      _audioEl.preload = 'auto';
    }
    return _audioEl;
  }

  function unlockAudioContext() {
    try {
      const el = ensureAudioEl();
      el.muted = false;
      if (window.speechSynthesis && window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    } catch (_) {}
  }

  function stopEnglishAudio() {
    _audioToken++;
    if (_fallbackTimer) {
      clearTimeout(_fallbackTimer);
      _fallbackTimer = null;
    }
    try {
      if (_audioEl) {
        _audioEl.pause();
        _audioEl.onplaying = null;
        _audioEl.onerror = null;
        _audioEl.onended = null;
      }
    } catch (_) {}
    try {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    } catch (_) {}
  }

  function speakViaWebSpeech(text, accent) {
    try {
      if (!window.speechSynthesis) return;
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(text);
      utt.lang = accent === 'us' ? 'en-US' : 'en-GB';
      utt.rate = 0.94;
      const voices = window.speechSynthesis.getVoices() || [];
      const targetPrefix = accent === 'us' ? 'en-US' : 'en-GB';
      const picked = voices.find(v => v.lang === targetPrefix && /Samantha|Daniel|Serena|Alex|Karen|Google|Microsoft/i.test(v.name))
        || voices.find(v => v.lang && v.lang.startsWith(targetPrefix))
        || voices.find(v => v.lang && v.lang.startsWith('en'));
      if (picked) utt.voice = picked;
      window.speechSynthesis.speak(utt);
    } catch (_) {}
  }

  function speakEnglish(text, accentOverride) {
    const clean = String(text || '').replace(/\s*\([^)]*\)/g, '').trim();
    if (!clean) return;
    stopEnglishAudio();
    const myToken = _audioToken;
    const accent = accentOverride || wfState.prefs.accent || 'uk';
    const typeCode = accent === 'us' ? 2 : 1; // 1=英音, 2=美音

    // 优先使用在线高清真人/自然英文发音，离线或超 1.1 秒未响应自动降级浏览器英文语音
    if (navigator.onLine !== false) {
      try {
        const el = ensureAudioEl();
        let started = false;
        const doFallback = () => {
          if (started || myToken !== _audioToken) return;
          started = true;
          try { el.pause(); } catch (_) {}
          speakViaWebSpeech(clean, accent);
        };
        el.onplaying = () => {
          started = true;
          if (_fallbackTimer) { clearTimeout(_fallbackTimer); _fallbackTimer = null; }
        };
        el.onerror = doFallback;
        _fallbackTimer = setTimeout(doFallback, 1150);
        el.src = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(clean)}&type=${typeCode}`;
        const p = el.play();
        if (p && typeof p.catch === 'function') p.catch(doFallback);
        return;
      } catch (_) {}
    }
    speakViaWebSpeech(clean, accent);
  }

  // ==========================================================================
  // 🧠 运行时沉浸会话状态 & 无限流记忆曲线队列
  // ==========================================================================
  const SESSION = {
    active: false,
    onlyWrong: false,
    queue: [], // 待出词对象列表（头部为当前卡）
    streamList: [], // 线性考频底池（无限循环续刷用）
    streamIdx: 0,
    revealed: false,
    showExample: false,
    paused: false,
    animating: false,
    settingsOpen: false,
    exitSummaryOpen: false,
    startedAt: 0,
    total: 0,
    ok: 0,
    no: 0,
    cut: 0,
    seen: 0,
    uniqIds: new Set(),
    sessionMissMap: {}, // id -> 本次连续不会次数（控制隐形插队距离）
    undoStack: [],
    savedScrollY: 0,
    historyGuarded: false,
    autoTimer: null,
    autoPhase: 'idle', // 'think' | 'dwell' | 'idle'
    lockToastTimer: null
  };

  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function buildInitialQueue(onlyWrongMode) {
    const pool = getSelectedPool(onlyWrongMode);
    if (!pool.length) return { stream: [], startIdx: 0, queue: [] };

    const todayNum = getDayNum();
    const sortMode = onlyWrongMode ? 'wrong' : (wfState.prefs.sort || 'freq');

    let stream = pool.slice();
    let startIdx = 0;

    if (sortMode === 'wrong') {
      stream.sort((a, b) => {
        const ca = wfState.cards[a.id] || {};
        const cb = wfState.cards[b.id] || {};
        return (Number(cb.no || 0) - Number(ca.no || 0))
          || (Number(ca.lv || 0) - Number(cb.lv || 0))
          || (a.r - b.r);
      });
    } else if (sortMode === 'random') {
      stream = shuffleArray(pool);
    } else {
      // 'freq': 考频 T1 -> T2 -> T3 -> T4 线性推进 + 断点续刷
      stream.sort((a, b) => a.r - b.r);
      if (wfState.cursorId) {
        const found = stream.findIndex(w => w.id === wfState.cursorId);
        if (found >= 0) startIdx = found;
      }
    }

    // 记忆曲线：将「今日已到期需复习」的词优先置入队列前部（最多先混入 20 个，避免一次堆积太多打消翻新词的爽感）
    const dueWords = [];
    const dueIds = new Set();
    if (!onlyWrongMode && sortMode === 'freq') {
      for (const w of stream) {
        const c = wfState.cards[w.id];
        if (c && !c.cut && Number(c.due || 0) > 0 && Number(c.due) <= todayNum) {
          dueWords.push(w);
        }
      }
      dueWords.sort((a, b) => {
        const ca = wfState.cards[a.id] || {};
        const cb = wfState.cards[b.id] || {};
        return (Number(ca.due || 0) - Number(cb.due || 0)) || (Number(cb.no || 0) - Number(ca.no || 0));
      });
      dueWords.slice(0, 20).forEach(w => dueIds.add(w.id));
    }

    const queue = [];
    dueWords.slice(0, 20).forEach(w => queue.push({ word: w, tag: 'due', isStream: false }));

    // 预填充 28 张线性底池词
    let idx = startIdx;
    let added = 0;
    let safety = 0;
    while (added < Math.min(28, stream.length) && safety < stream.length * 2) {
      const w = stream[idx % stream.length];
      idx = (idx + 1) % stream.length;
      safety++;
      if (dueIds.has(w.id) && stream.length > dueIds.size) continue;
      queue.push({ word: w, tag: 'stream', isStream: true });
      added++;
    }

    return { stream, startIdx: idx, queue };
  }

  function refillQueueIfNeeded() {
    const alive = SESSION.streamList.filter(w => !(wfState.cards[w.id] && wfState.cards[w.id].cut));
    if (!alive.length) return;
    if (SESSION.streamList.length !== alive.length) {
      SESSION.streamList = alive;
      SESSION.streamIdx = SESSION.streamIdx % alive.length;
    }
    while (SESSION.queue.length < 18) {
      const prevIdx = SESSION.streamIdx;
      const w = SESSION.streamList[SESSION.streamIdx % SESSION.streamList.length];
      SESSION.streamIdx = (SESSION.streamIdx + 1) % SESSION.streamList.length;
      if (SESSION.streamIdx === 0 && prevIdx > 0 && !SESSION.onlyWrong && wfState.prefs.sort === 'freq') {
        wfState.round = (wfState.round || 1) + 1;
      }
      // 避免紧挨着重复同一词
      const last = SESSION.queue[SESSION.queue.length - 1];
      if (last && last.word.id === w.id && SESSION.streamList.length > 1) continue;
      SESSION.queue.push({ word: w, tag: 'stream', isStream: true });
    }
  }

  // ==========================================================================
  // ⏱️ 自动连播流定时器（用户可一键切换，默认关闭走纯手动模式）
  // ==========================================================================
  function clearAutoTimer() {
    if (SESSION.autoTimer) {
      clearTimeout(SESSION.autoTimer);
      SESSION.autoTimer = null;
    }
    SESSION.autoPhase = 'idle';
    const bar = document.getElementById('wfAutoProgressFill');
    if (bar) {
      bar.style.transition = 'none';
      bar.style.width = '0%';
    }
  }

  function startAutoFlowForCurrentCard() {
    clearAutoTimer();
    if (!SESSION.active || wfState.prefs.mode !== 'auto' || SESSION.paused || SESSION.exitSummaryOpen || SESSION.settingsOpen || SESSION.animating) {
      return;
    }
    const bar = document.getElementById('wfAutoProgressFill');
    if (!SESSION.revealed) {
      SESSION.autoPhase = 'think';
      const ms = Math.round((wfState.prefs.revealSec || 1.5) * 1000);
      if (bar) {
        bar.className = 'wf-auto-bar-fill is-think';
        bar.style.transition = 'none';
        bar.style.width = '0%';
        void bar.offsetWidth;
        bar.style.transition = `width ${ms}ms linear`;
        bar.style.width = '100%';
      }
      SESSION.autoTimer = setTimeout(() => {
        if (!SESSION.active || SESSION.paused || wfState.prefs.mode !== 'auto') return;
        revealCurrentCard(false);
        startAutoFlowForCurrentCard();
      }, ms);
    } else {
      SESSION.autoPhase = 'dwell';
      const ms = Math.round((wfState.prefs.dwellSec || 1.0) * 1000);
      if (bar) {
        bar.className = 'wf-auto-bar-fill is-dwell';
        bar.style.transition = 'none';
        bar.style.width = '100%';
        void bar.offsetWidth;
        bar.style.transition = `width ${ms}ms linear`;
        bar.style.width = '0%';
      }
      SESSION.autoTimer = setTimeout(() => {
        if (!SESSION.active || SESSION.paused || wfState.prefs.mode !== 'auto') return;
        commitCardAction('seen');
      }, ms);
    }
  }

  // ==========================================================================
  // 🔒 真·沉浸式锁定：禁止底层滚动、拦截浏览器返回键与 Esc
  // ==========================================================================
  function lockPageEnvironment() {
    window.__ZX_WORDFLOW_LOCKED = true;
    SESSION.savedScrollY = window.scrollY || window.pageYOffset || 0;
    document.documentElement.classList.add('wf-scroll-locked');
    document.body.classList.add('wf-scroll-locked');
    document.body.style.top = `-${SESSION.savedScrollY}px`;

    if (!SESSION.historyGuarded) {
      try {
        history.pushState({ zxWordFlowGuard: true, ts: Date.now() }, '', window.location.href);
        SESSION.historyGuarded = true;
      } catch (_) {}
    }
  }

  function unlockPageEnvironment() {
    window.__ZX_WORDFLOW_LOCKED = false;
    document.documentElement.classList.remove('wf-scroll-locked');
    document.body.classList.remove('wf-scroll-locked');
    document.body.style.top = '';
    window.scrollTo(0, SESSION.savedScrollY || 0);

    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch (_) {}

    if (SESSION.historyGuarded) {
      SESSION.historyGuarded = false;
      try {
        if (history.state && history.state.zxWordFlowGuard) {
          history.back();
        }
      } catch (_) {}
    }
  }

  function showLockNotice(msg) {
    const el = document.getElementById('wfStageToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (SESSION.lockToastTimer) clearTimeout(SESSION.lockToastTimer);
    SESSION.lockToastTimer = setTimeout(() => {
      el.classList.remove('show');
    }, 1800);
  }

  // 监听 popstate：沉浸锁定期间拦截任何“返回/侧滑后退”操作！
  window.addEventListener('popstate', (e) => {
    if (!SESSION.active) return;
    e.stopImmediatePropagation();
    try {
      history.pushState({ zxWordFlowGuard: true, ts: Date.now() }, '', window.location.href);
    } catch (_) {}
    showLockNotice('🔒 沉浸刷词已锁定，请点击左上角「退出」结束');
  }, true);

  // 监听全局键盘快捷键（沉浸模式期间完全接管）
  window.addEventListener('keydown', (e) => {
    if (!SESSION.active) return;
    const key = e.key;

    // 屏蔽 Esc 直接退出（防止误触退出沉浸模式）
    if (key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (SESSION.settingsOpen) {
        SESSION.settingsOpen = false;
        renderStageOverlays();
        startAutoFlowForCurrentCard();
      } else if (!SESSION.exitSummaryOpen) {
        showLockNotice('🔒 请点击左上角「退出」结束本次刷词');
      }
      return;
    }

    if (SESSION.exitSummaryOpen || SESSION.settingsOpen) return;

    if (key === 'ArrowLeft') {
      e.preventDefault();
      triggerAnimatedAction('no');
    } else if (key === 'ArrowRight') {
      e.preventDefault();
      triggerAnimatedAction('ok');
    } else if (key === 'ArrowUp') {
      e.preventDefault();
      triggerAnimatedAction('cut');
    } else if (key === 'ArrowDown') {
      e.preventDefault();
      handleDownInspect();
    } else if (key === ' ' || key === 'Spacebar') {
      e.preventDefault();
      handleCardPrimaryTap();
    } else if (key === 'z' || key === 'Z' || key === 'Backspace') {
      e.preventDefault();
      undoLastAction();
    } else if (key === 'r' || key === 'R') {
      e.preventDefault();
      replayCurrentAudio();
    } else if (key === 'p' || key === 'P') {
      e.preventDefault();
      toggleAutoPause();
    }
  }, true);

  // ==========================================================================
  // 🎯 核心动作：揭晓中文 / 展开例句 / 判定(会·不会·斩·过眼) / 撤回
  // ==========================================================================
  function getCurrentEntry() {
    return SESSION.queue[0] || null;
  }

  function replayCurrentAudio() {
    const cur = getCurrentEntry();
    if (!cur) return;
    speakEnglish(cur.word.en);
    const spk = document.getElementById('wfSpeakerBtn');
    if (spk) {
      spk.classList.remove('pulse');
      void spk.offsetWidth;
      spk.classList.add('pulse');
    }
  }

  function revealCurrentCard(restartAutoIfNeeded = true) {
    if (SESSION.revealed) return;
    SESSION.revealed = true;
    const wrap = document.getElementById('wfMeaningZone');
    if (wrap) wrap.classList.add('is-revealed');
    const hint = document.getElementById('wfTapHint');
    if (hint) {
      hint.textContent = wfState.prefs.mode === 'auto'
        ? (SESSION.paused ? '已暂停 · 点卡继续播放' : '点卡或空格暂停 · ↓ 看例句')
        : '← 不会 · → 会 · ↑ 斩掉 · ↓ 看例句';
    }
    if (restartAutoIfNeeded && wfState.prefs.mode === 'auto' && !SESSION.paused) {
      startAutoFlowForCurrentCard();
    }
  }

  function handleCardPrimaryTap() {
    if (SESSION.animating || SESSION.exitSummaryOpen || SESSION.settingsOpen) return;
    if (!SESSION.revealed) {
      revealCurrentCard(true);
      return;
    }
    if (wfState.prefs.mode === 'auto') {
      toggleAutoPause();
    } else {
      // 纯手动模式下已亮中文后再点卡：重读英文发音，手感清脆
      replayCurrentAudio();
    }
  }

  function handleDownInspect() {
    if (SESSION.animating || SESSION.exitSummaryOpen || SESSION.settingsOpen) return;
    const cur = getCurrentEntry();
    if (!cur) return;
    SESSION.revealed = true;
    SESSION.showExample = !SESSION.showExample;
    const wrap = document.getElementById('wfMeaningZone');
    if (wrap) wrap.classList.add('is-revealed');
    const exBox = document.getElementById('wfExampleBox');
    if (exBox) exBox.classList.toggle('is-open', SESSION.showExample);
    replayCurrentAudio();
  }

  function toggleAutoPause() {
    if (wfState.prefs.mode !== 'auto') return;
    SESSION.paused = !SESSION.paused;
    const btn = document.getElementById('wfPausePill');
    if (btn) btn.textContent = SESSION.paused ? '▶ 继续' : '⏸ 暂停';
    if (SESSION.paused) {
      clearAutoTimer();
      showLockNotice('⏸ 自动播放已暂停');
    } else {
      startAutoFlowForCurrentCard();
    }
  }

  function triggerAnimatedAction(action) {
    if (!SESSION.active || SESSION.animating || !SESSION.queue.length) return;
    clearAutoTimer();
    SESSION.animating = true;

    const cardEl = document.getElementById('wfActiveCard');
    if (!cardEl) {
      SESSION.animating = false;
      commitCardAction(action);
      return;
    }

    const stamp = document.getElementById('wfDragStamp');
    if (stamp) {
      if (action === 'no') {
        stamp.className = 'wf-drag-stamp is-no show';
        stamp.textContent = '✗ 不会';
      } else if (action === 'ok') {
        stamp.className = 'wf-drag-stamp is-ok show';
        stamp.textContent = '✓ 会';
      } else if (action === 'cut') {
        stamp.className = 'wf-drag-stamp is-cut show';
        stamp.textContent = '⚡ 斩掉';
      }
    }

    cardEl.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.20s ease';
    if (action === 'no') {
      cardEl.style.transform = 'translate3d(-128%, 18px, 0) rotate(-18deg)';
      cardEl.style.opacity = '0';
    } else if (action === 'ok') {
      cardEl.style.transform = 'translate3d(128%, 18px, 0) rotate(18deg)';
      cardEl.style.opacity = '0';
    } else if (action === 'cut') {
      cardEl.style.transform = 'translate3d(0, -125%, 0) scale(0.92)';
      cardEl.style.opacity = '0';
    } else {
      cardEl.style.transform = 'translate3d(-40px, 0, 0) scale(0.96)';
      cardEl.style.opacity = '0';
    }

    const nextEl = document.getElementById('wfNextCard');
    if (nextEl) {
      nextEl.style.transition = 'transform 0.22s ease, opacity 0.22s ease';
      nextEl.style.transform = 'scale(1) translateY(0)';
      nextEl.style.opacity = '1';
    }

    setTimeout(() => {
      SESSION.animating = false;
      commitCardAction(action);
    }, 205);
  }

  function commitCardAction(action) {
    const entry = SESSION.queue.shift();
    if (!entry) return;
    const w = entry.word;
    const todayStr = getTodayStr();
    const todayNum = getDayNum();

    const prevCardSnap = wfState.cards[w.id] ? Object.assign({}, wfState.cards[w.id]) : null;
    const prevCursorId = wfState.cursorId;
    const prevRound = wfState.round;
    const hadUniq = SESSION.uniqIds.has(w.id);
    const prevMiss = SESSION.sessionMissMap[w.id] || 0;

    if (!wfState.daily[todayStr]) {
      wfState.daily[todayStr] = { total: 0, ok: 0, no: 0, cut: 0, seen: 0, dur: 0 };
    }
    const dRec = wfState.daily[todayStr];

    const c = wfState.cards[w.id]
      ? Object.assign({}, wfState.cards[w.id])
      : { lv: 0, ok: 0, no: 0, seen: 0, due: 0, cut: 0 };

    let insertedIdx = -1;
    if (action === 'ok') {
      c.ok = Number(c.ok || 0) + 1;
      c.lv = Math.min(SRS_INTERVALS.length, Number(c.lv || 0) + 1);
      c.due = todayNum + SRS_INTERVALS[c.lv - 1];
      c.cut = 0;
      SESSION.ok++;
      dRec.ok++;
      SESSION.sessionMissMap[w.id] = 0;
    } else if (action === 'no') {
      c.no = Number(c.no || 0) + 1;
      c.lv = 0;
      c.due = todayNum + 1; // 明天继续纳入记忆曲线复习
      c.cut = 0;
      SESSION.no++;
      dRec.no++;
      const missCnt = prevMiss + 1;
      SESSION.sessionMissMap[w.id] = missCnt;
      // 隐形插队：不打断心流，首次不会插到 6 张后，连续不会插到 4 张后
      refillQueueIfNeeded();
      const offset = missCnt >= 2 ? 4 : 6;
      insertedIdx = Math.min(offset, SESSION.queue.length);
      SESSION.queue.splice(insertedIdx, 0, { word: w, tag: 'requeue', isStream: false });
    } else if (action === 'cut') {
      c.cut = 1;
      c.lv = SRS_INTERVALS.length;
      c.due = 0;
      SESSION.cut++;
      dRec.cut++;
      // 同时从当前队列移除同一词的待复习副本
      SESSION.queue = SESSION.queue.filter(it => it.word.id !== w.id);
    } else {
      // 'seen': 自动播过未操作 -> 仅记过眼，不升熟练度，防止走神假过关
      c.seen = Number(c.seen || 0) + 1;
      SESSION.seen++;
      dRec.seen++;
    }

    wfState.cards[w.id] = c;
    SESSION.total++;
    dRec.total++;
    wfState.totalAllTime = Number(wfState.totalAllTime || 0) + 1;
    SESSION.uniqIds.add(w.id);

    // 精确更新断点 cursorId（指向队列中下一个线性底池词）
    refillQueueIfNeeded();
    const nextStreamEntry = SESSION.queue.find(it => it.isStream);
    if (!SESSION.onlyWrong && wfState.prefs.sort === 'freq' && nextStreamEntry) {
      wfState.cursorId = nextStreamEntry.word.id;
    }

    SESSION.undoStack.push({
      entry,
      action,
      prevCardSnap,
      prevCursorId,
      prevRound,
      hadUniq,
      prevMiss,
      todayStr,
      requeuedWordId: insertedIdx >= 0 ? w.id : ''
    });
    if (SESSION.undoStack.length > MAX_UNDO) SESSION.undoStack.shift();

    saveState();

    SESSION.revealed = false;
    SESSION.showExample = false;
    renderCurrentStageCard(true);
  }

  function undoLastAction() {
    if (!SESSION.active || SESSION.animating || !SESSION.undoStack.length) {
      showLockNotice('没有可撤回的上一张');
      return;
    }
    clearAutoTimer();
    const snap = SESSION.undoStack.pop();
    const w = snap.entry.word;

    // 撤回隐形插队的副本
    if (snap.requeuedWordId) {
      const idx = SESSION.queue.findIndex(it => it.tag === 'requeue' && it.word.id === snap.requeuedWordId);
      if (idx >= 0) SESSION.queue.splice(idx, 1);
    }

    if (snap.prevCardSnap) wfState.cards[w.id] = snap.prevCardSnap;
    else delete wfState.cards[w.id];

    wfState.cursorId = snap.prevCursorId;
    wfState.round = snap.prevRound;
    SESSION.sessionMissMap[w.id] = snap.prevMiss;
    if (!snap.hadUniq) SESSION.uniqIds.delete(w.id);

    SESSION.total = Math.max(0, SESSION.total - 1);
    wfState.totalAllTime = Math.max(0, Number(wfState.totalAllTime || 0) - 1);
    const dRec = wfState.daily[snap.todayStr];
    if (dRec) dRec.total = Math.max(0, Number(dRec.total || 0) - 1);

    if (snap.action === 'ok') {
      SESSION.ok = Math.max(0, SESSION.ok - 1);
      if (dRec) dRec.ok = Math.max(0, Number(dRec.ok || 0) - 1);
    } else if (snap.action === 'no') {
      SESSION.no = Math.max(0, SESSION.no - 1);
      if (dRec) dRec.no = Math.max(0, Number(dRec.no || 0) - 1);
    } else if (snap.action === 'cut') {
      SESSION.cut = Math.max(0, SESSION.cut - 1);
      if (dRec) dRec.cut = Math.max(0, Number(dRec.cut || 0) - 1);
    } else {
      SESSION.seen = Math.max(0, SESSION.seen - 1);
      if (dRec) dRec.seen = Math.max(0, Number(dRec.seen || 0) - 1);
    }

    SESSION.queue.unshift(snap.entry);
    SESSION.revealed = false;
    SESSION.showExample = false;
    saveState();
    renderCurrentStageCard(true);
    showLockNotice(`↺ 已撤回：${w.en}`);
  }

  // ==========================================================================
  // 👆 Tinder 物理拖拽手势（支持触屏 + 鼠标拖拽，绝不触发页面滚动）
  // ==========================================================================
  function bindCardGestures(cardEl) {
    if (!cardEl) return;
    let dragging = false;
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let dx = 0;
    let dy = 0;
    let moved = false;

    const stamp = document.getElementById('wfDragStamp');
    const nextEl = document.getElementById('wfNextCard');

    const resetCardVisual = () => {
      cardEl.style.transition = 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)';
      cardEl.style.transform = 'translate3d(0,0,0) rotate(0deg)';
      if (stamp) {
        stamp.className = 'wf-drag-stamp';
        stamp.style.opacity = '0';
      }
      if (nextEl) {
        nextEl.style.transition = 'transform 0.24s ease, opacity 0.24s ease';
        nextEl.style.transform = 'scale(0.95) translateY(12px)';
        nextEl.style.opacity = '0.68';
      }
    };

    let startedOnBtn = null;
    cardEl.addEventListener('pointerdown', (e) => {
      if (SESSION.animating || SESSION.exitSummaryOpen || SESSION.settingsOpen) return;
      if (e.button && e.button !== 0) return;
      startedOnBtn = e.target ? e.target.closest('button') : null;
      dragging = true;
      moved = false;
      pointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      dx = 0;
      dy = 0;
      cardEl.style.transition = 'none';
      if (nextEl) nextEl.style.transition = 'none';
      if (!startedOnBtn) {
        try { cardEl.setPointerCapture(pointerId); } catch (_) {}
      }
    });

    cardEl.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      dx = e.clientX - startX;
      dy = e.clientY - startY;
      if (!moved && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
        moved = true;
        if (startedOnBtn) {
          try { cardEl.setPointerCapture(pointerId); } catch (_) {}
        }
      }
      if (!moved) return;
      e.preventDefault();

      const rot = Math.max(-20, Math.min(20, dx * 0.055));
      cardEl.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${rot}deg)`;

      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      const progress = Math.min(1, Math.max(absX / 110, absY / 100));

      if (nextEl) {
        const sc = 0.95 + 0.05 * progress;
        const ty = 12 * (1 - progress);
        nextEl.style.transform = `scale(${sc.toFixed(3)}) translateY(${ty.toFixed(1)}px)`;
        nextEl.style.opacity = (0.68 + 0.32 * progress).toFixed(2);
      }

      if (stamp) {
        if (absX >= absY && dx < -24) {
          stamp.className = 'wf-drag-stamp is-no';
          stamp.textContent = '✗ 不会';
          stamp.style.opacity = Math.min(1, (absX - 20) / 70).toFixed(2);
        } else if (absX >= absY && dx > 24) {
          stamp.className = 'wf-drag-stamp is-ok';
          stamp.textContent = '✓ 会';
          stamp.style.opacity = Math.min(1, (absX - 20) / 70).toFixed(2);
        } else if (absY > absX && dy < -24) {
          stamp.className = 'wf-drag-stamp is-cut';
          stamp.textContent = '⚡ 斩掉';
          stamp.style.opacity = Math.min(1, (absY - 20) / 70).toFixed(2);
        } else if (absY > absX && dy > 28) {
          stamp.className = 'wf-drag-stamp is-down';
          stamp.textContent = '🔊 重读 / 例句';
          stamp.style.opacity = Math.min(1, (absY - 24) / 70).toFixed(2);
        } else {
          stamp.style.opacity = '0';
        }
      }
    });

    const finishDrag = (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      dragging = false;
      try { cardEl.releasePointerCapture(pointerId); } catch (_) {}

      if (!moved) {
        if (!startedOnBtn) handleCardPrimaryTap();
        startedOnBtn = null;
        return;
      }
      startedOnBtn = null;

      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      const horizThreshold = Math.min(92, window.innerWidth * 0.22);
      const vertThreshold = 78;

      if (absX >= absY && dx < -horizThreshold) {
        triggerAnimatedAction('no');
      } else if (absX >= absY && dx > horizThreshold) {
        triggerAnimatedAction('ok');
      } else if (absY > absX && dy < -vertThreshold) {
        triggerAnimatedAction('cut');
      } else if (absY > absX && dy > vertThreshold) {
        resetCardVisual();
        handleDownInspect();
      } else {
        resetCardVisual();
      }
    };

    cardEl.addEventListener('pointerup', finishDrag);
    cardEl.addEventListener('pointercancel', finishDrag);
  }

  // ==========================================================================
  // 🎨 渲染：沉浸式全屏刷词舞台 (#zxWordFlowStage)
  // ==========================================================================
  function ensureStyles() {
    if (document.getElementById('zxWordFlowCss')) return;
    const st = document.createElement('style');
    st.id = 'zxWordFlowCss';
    st.textContent = `
      html.wf-scroll-locked, body.wf-scroll-locked {
        overflow: hidden !important;
        overscroll-behavior: none !important;
        touch-action: none !important;
        position: fixed !important;
        left: 0; right: 0; width: 100% !important; height: 100% !important;
      }
      /* 封面页样式 (#view-wordflow) */
      .wf-cover {
        max-width: 1040px;
        margin: 0 auto;
        padding: 12px 14px 48px;
        box-sizing: border-box;
      }
      .wf-hero-card {
        background: linear-gradient(135deg, #312e81 0%, #4f46e5 52%, #6366f1 100%);
        color: #fff;
        border-radius: 24px;
        padding: 26px 26px 24px;
        box-shadow: 0 18px 40px rgba(79, 70, 229, 0.24);
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 18px;
        margin-bottom: 18px;
      }
      .wf-hero-info { flex: 1 1 320px; min-width: 0; }
      .wf-hero-eyebrow {
        display: inline-flex; align-items: center; gap: 6px;
        background: rgba(255,255,255,0.16); padding: 4px 11px; border-radius: 99px;
        font-size: 12px; font-weight: 800; letter-spacing: 0.02em; margin-bottom: 10px;
      }
      .wf-hero-title { margin: 0 0 6px; font-size: clamp(22px, 3vw, 29px); font-weight: 900; line-height: 1.25; }
      .wf-hero-sub { margin: 0; font-size: 13.5px; color: rgba(255,255,255,0.88); line-height: 1.55; }
      .wf-hero-cta { display: flex; flex-direction: column; gap: 8px; align-items: stretch; flex: 0 1 250px; }
      .wf-start-btn {
        border: none; border-radius: 16px; padding: 15px 24px;
        background: #ffffff; color: #3730a3; font-size: 16.5px; font-weight: 900;
        cursor: pointer; box-shadow: 0 10px 26px rgba(15, 23, 42, 0.22);
        transition: transform 0.14s ease, box-shadow 0.14s ease;
        white-space: nowrap;
      }
      .wf-start-btn:hover { transform: translateY(-2px); box-shadow: 0 14px 30px rgba(15, 23, 42, 0.28); }
      .wf-start-btn:active { transform: translateY(0); }
      .wf-wrong-btn {
        border: 1.5px solid rgba(255,255,255,0.42); border-radius: 12px; padding: 9px 14px;
        background: rgba(255,255,255,0.12); color: #fff; font-size: 13px; font-weight: 800;
        cursor: pointer; white-space: nowrap;
      }
      .wf-wrong-btn:hover { background: rgba(255,255,255,0.22); }

      .wf-kpi-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 12px;
        margin-bottom: 18px;
      }
      .wf-kpi-card {
        background: #fff; border: 1.5px solid #e2e8f0; border-radius: 18px;
        padding: 14px 16px; box-shadow: 0 4px 14px rgba(15,23,42,0.04);
      }
      .wf-kpi-label { font-size: 12px; font-weight: 800; color: #64748b; }
      .wf-kpi-val { font-size: 26px; font-weight: 900; color: #0f172a; margin: 4px 0 2px; line-height: 1.15; }
      .wf-kpi-meta { font-size: 11.5px; color: #64748b; font-weight: 600; }

      .wf-panel {
        background: #fff; border: 1.5px solid #e2e8f0; border-radius: 20px;
        padding: 18px; margin-bottom: 16px; box-shadow: 0 4px 14px rgba(15,23,42,0.04);
      }
      .wf-panel-head {
        display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
        gap: 8px; margin-bottom: 12px;
      }
      .wf-panel-title { margin: 0; font-size: 15.5px; font-weight: 900; color: #0f172a; }
      .wf-panel-sub { font-size: 12px; color: #64748b; font-weight: 700; }

      .wf-tier-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 10px;
      }
      .wf-tier-card {
        text-align: left !important; border-radius: 15px; padding: 13px 14px; cursor: pointer;
        border: 2px solid #e2e8f0; background: #f8fafc; transition: all 0.14s ease;
        display: flex; flex-direction: column; align-items: stretch !important; gap: 6px;
        width: 100%; box-sizing: border-box;
      }
      .wf-tier-card.active {
        background: var(--t-bg); border-color: var(--t-bar); box-shadow: 0 4px 12px rgba(15,23,42,0.06);
      }
      .wf-tier-top { display: flex; justify-content: space-between; align-items: center; gap: 4px; width: 100%; }
      .wf-tier-badge {
        font-size: 11px; font-weight: 900; padding: 2px 7px; border-radius: 99px;
        background: #e2e8f0; color: #475569;
      }
      .wf-tier-card.active .wf-tier-badge { background: var(--t-bar); color: #fff; }
      .wf-tier-name { font-size: 13.5px; font-weight: 900; color: #0f172a; }
      .wf-tier-desc { font-size: 11.5px; color: #475569; line-height: 1.35; }
      .wf-tier-bar { height: 5px; background: rgba(15,23,42,0.08); border-radius: 99px; overflow: hidden; margin-top: 2px; }
      .wf-tier-bar > i { display: block; height: 100%; background: var(--t-bar); border-radius: 99px; }

      .wf-pref-row {
        display: flex; flex-wrap: wrap; gap: 10px; align-items: center;
      }
      .wf-pref-group {
        display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px;
        background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 6px 10px;
      }
      .wf-pref-label { font-size: 12px; font-weight: 800; color: #475569; margin-right: 2px; }
      .wf-pill-btn {
        border: 1.5px solid #cbd5e1; background: #fff; color: #334155;
        font-size: 12px; font-weight: 800; padding: 5px 10px; border-radius: 8px;
        cursor: pointer; white-space: nowrap;
      }
      .wf-pill-btn.active { background: #eef2ff; border-color: #6366f1; color: #4338ca; }

      .wf-key-guide {
        display: flex; flex-wrap: wrap; gap: 8px 14px; font-size: 12px; color: #475569;
        font-weight: 700; margin-top: 12px; padding-top: 12px; border-top: 1px dashed #e2e8f0;
      }
      .wf-kbd {
        display: inline-block; background: #f1f5f9; border: 1px solid #cbd5e1;
        border-bottom-width: 2px; border-radius: 5px; padding: 1px 6px;
        font-size: 11px; font-weight: 900; color: #0f172a; margin-right: 3px;
      }

      .wf-log-table-wrap { width: 100%; overflow-x: auto; }
      .wf-log-table { width: 100%; border-collapse: collapse; font-size: 13px; min-width: 480px; }
      .wf-log-table th {
        text-align: left; padding: 8px 10px; color: #64748b; font-size: 12px;
        font-weight: 800; border-bottom: 1.5px solid #e2e8f0; background: #f8fafc;
      }
      .wf-log-table td { padding: 9px 10px; border-bottom: 1px solid #f1f5f9; color: #1e293b; font-weight: 700; }

      /* 真·沉浸式全屏舞台 (#zxWordFlowStage) */
      .wf-stage {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100dvh;
        z-index: 20050;
        background: radial-gradient(circle at 50% 0%, #eef2ff 0%, #f1f5f9 48%, #e2e8f0 100%);
        display: none;
        flex-direction: column;
        overflow: hidden;
        touch-action: none;
        overscroll-behavior: none;
        user-select: none;
        -webkit-user-select: none;
        padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px);
        box-sizing: border-box;
      }
      .wf-stage.open { display: flex; }

      .wf-stage-top {
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        padding: 12px 18px 8px; flex-shrink: 0;
      }
      .wf-exit-btn {
        border: 1.5px solid #cbd5e1; background: rgba(255,255,255,0.92); color: #334155;
        font-size: 13px; font-weight: 800; padding: 7px 14px; border-radius: 99px;
        cursor: pointer; display: inline-flex; align-items: center; gap: 5px;
        box-shadow: 0 2px 8px rgba(15,23,42,0.06); flex-shrink: 0;
      }
      .wf-exit-btn:hover { background: #fff; border-color: #94a3b8; color: #0f172a; }

      .wf-counter-bar {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px 12px;
        font-size: 12.5px; font-weight: 800; color: #475569; text-align: center;
      }
      .wf-counter-main {
        background: rgba(255,255,255,0.82); border: 1px solid #cbd5e1;
        padding: 4px 12px; border-radius: 99px; color: #1e293b;
      }
      .wf-counter-main b { color: #4338ca; font-weight: 900; }
      .wf-counter-pills { display: inline-flex; align-items: center; gap: 7px; font-size: 12px; }
      .wf-cp-ok { color: #15803d; }
      .wf-cp-no { color: #dc2626; }
      .wf-cp-cut { color: #6d28d9; }

      .wf-top-tools { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
      .wf-tool-icon {
        border: 1.5px solid #cbd5e1; background: rgba(255,255,255,0.9); color: #334155;
        height: 34px; padding: 0 10px; border-radius: 99px; font-size: 12.5px; font-weight: 800;
        cursor: pointer; display: inline-flex; align-items: center; gap: 4px;
      }
      .wf-tool-icon:hover { background: #fff; border-color: #6366f1; color: #4338ca; }

      .wf-stage-center {
        flex: 1;
        min-height: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 10px 22px;
        position: relative;
      }
      .wf-card-stack {
        position: relative;
        width: min(560px, 100%);
        height: min(440px, 100%);
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .wf-card {
        position: absolute;
        inset: 0;
        background: #ffffff;
        border-radius: 30px;
        border: 1.5px solid #e2e8f0;
        box-shadow: 0 22px 54px rgba(15, 23, 42, 0.12), 0 4px 12px rgba(15, 23, 42, 0.05);
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: 22px 28px 20px;
        box-sizing: border-box;
        touch-action: none;
        will-change: transform;
      }
      .wf-card.is-next {
        transform: scale(0.95) translateY(12px);
        opacity: 0.68;
        pointer-events: none;
        box-shadow: 0 12px 30px rgba(15, 23, 42, 0.08);
      }
      .wf-card.is-active {
        cursor: grab;
        z-index: 2;
      }
      .wf-card.is-active:active { cursor: grabbing; }

      .wf-card-head {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
      }
      .wf-card-rank { font-size: 12px; font-weight: 800; color: #94a3b8; }
      .wf-card-tags { display: flex; align-items: center; gap: 6px; }
      .wf-tag-pill {
        font-size: 11px; font-weight: 800; padding: 3px 9px; border-radius: 99px;
        border: 1px solid transparent;
      }
      .wf-tag-requeue { background: #fef2f2; color: #dc2626; border-color: #fecaca; }
      .wf-tag-due { background: #ecfeff; color: #0e7490; border-color: #a5f3fc; }

      .wf-card-core {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: 8px 4px;
        min-height: 0;
      }
      .wf-word-en {
        font-family: "SF Pro Display", "Helvetica Neue", Arial, -apple-system, sans-serif;
        font-size: clamp(34px, 6.2vw, 58px);
        font-weight: 900;
        color: #0f172a;
        letter-spacing: -0.02em;
        line-height: 1.15;
        word-break: break-word;
      }
      .wf-word-en.is-phrase { font-size: clamp(24px, 4.4vw, 38px); }
      .wf-phon-row {
        display: inline-flex; align-items: center; gap: 8px; margin-top: 12px;
      }
      .wf-phon-txt {
        font-family: "Lucida Sans Unicode", "Arial Unicode MS", -apple-system, sans-serif;
        font-size: 17px; color: #64748b; font-weight: 600;
      }
      .wf-spk-btn {
        border: 1.5px solid #e0e7ff; background: #eef2ff; color: #4338ca;
        height: 32px; padding: 0 11px; border-radius: 99px; font-size: 12.5px; font-weight: 800;
        cursor: pointer; display: inline-flex; align-items: center; gap: 4px;
      }
      .wf-spk-btn:hover { background: #e0e7ff; }
      .wf-spk-btn.pulse { animation: wfSpkPulse 0.36s ease; }
      @keyframes wfSpkPulse { 0%{transform:scale(1)} 45%{transform:scale(1.12)} 100%{transform:scale(1)} }

      .wf-meaning-zone {
        margin-top: 22px;
        min-height: 58px;
        width: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
      }
      .wf-meaning-mask {
        display: inline-flex; align-items: center; gap: 6px;
        padding: 9px 18px; border-radius: 14px;
        background: #f8fafc; border: 1.5px dashed #cbd5e1;
        color: #64748b; font-size: 13.5px; font-weight: 800;
      }
      .wf-meaning-cn {
        display: none;
        font-size: clamp(20px, 3.2vw, 27px);
        font-weight: 800;
        color: #1e293b;
        line-height: 1.4;
        padding: 6px 14px;
        border-radius: 14px;
        background: #f8fafc;
        animation: wfFadeUp 0.16s ease;
      }
      .wf-meaning-zone.is-revealed .wf-meaning-mask { display: none; }
      .wf-meaning-zone.is-revealed .wf-meaning-cn { display: block; }
      @keyframes wfFadeUp { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }

      .wf-example-box {
        display: none;
        margin-top: 12px;
        max-width: 96%;
        background: #f8fafc;
        border-left: 3px solid #6366f1;
        border-radius: 10px;
        padding: 9px 13px;
        text-align: left;
        font-size: 13px;
        line-height: 1.45;
      }
      .wf-example-box.is-open { display: block; animation: wfFadeUp 0.16s ease; }
      .wf-ex-en { font-weight: 700; color: #0f172a; }
      .wf-ex-cn { color: #475569; font-size: 12px; margin-top: 2px; }
      .wf-ex-tip { color: #b45309; font-size: 11.5px; font-weight: 700; margin-top: 4px; }

      .wf-card-foot {
        display: flex; flex-direction: column; align-items: center; gap: 8px;
      }
      .wf-tap-hint { font-size: 11.5px; font-weight: 700; color: #94a3b8; }
      .wf-auto-bar {
        width: 100%; height: 4px; background: #f1f5f9; border-radius: 99px; overflow: hidden;
      }
      .wf-auto-bar-fill { height: 100%; width: 0%; border-radius: 99px; }
      .wf-auto-bar-fill.is-think { background: linear-gradient(90deg, #6366f1, #818cf8); }
      .wf-auto-bar-fill.is-dwell { background: linear-gradient(90deg, #10b981, #34d399); }

      .wf-drag-stamp {
        position: absolute; top: 26px; left: 50%; transform: translateX(-50%);
        font-size: 20px; font-weight: 900; padding: 6px 18px; border-radius: 14px;
        border: 3px solid currentColor; opacity: 0; pointer-events: none; z-index: 5;
        background: rgba(255,255,255,0.95); letter-spacing: 0.04em;
      }
      .wf-drag-stamp.show { opacity: 1 !important; }
      .wf-drag-stamp.is-no { color: #dc2626; left: 26px; transform: rotate(-10deg); }
      .wf-drag-stamp.is-ok { color: #16a34a; left: auto; right: 26px; transform: rotate(10deg); }
      .wf-drag-stamp.is-cut { color: #6d28d9; top: 24px; }
      .wf-drag-stamp.is-down { color: #2563eb; top: auto; bottom: 24px; font-size: 14px; border-width: 2px; }

      .wf-stage-actions {
        flex-shrink: 0;
        padding: 8px 18px 20px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 12px;
      }
      .wf-act-btn {
        border: none; border-radius: 20px; cursor: pointer;
        display: inline-flex; flex-direction: column; align-items: center; justify-content: center;
        font-weight: 900; transition: transform 0.12s ease, box-shadow 0.12s ease;
        box-shadow: 0 8px 20px rgba(15, 23, 42, 0.09);
      }
      .wf-act-btn:active { transform: scale(0.94); }
      .wf-act-sm {
        width: 56px; height: 56px; background: #fff; color: #475569; border: 1.5px solid #cbd5e1;
        font-size: 18px;
      }
      .wf-act-sm span { font-size: 10px; font-weight: 800; color: #64748b; margin-top: 1px; }
      .wf-act-no {
        min-width: 112px; height: 60px; padding: 0 20px;
        background: linear-gradient(135deg, #fee2e2, #fecaca); color: #b91c1c;
        border: 2px solid #fca5a5; font-size: 16px;
      }
      .wf-act-ok {
        min-width: 112px; height: 60px; padding: 0 20px;
        background: linear-gradient(135deg, #dcfce7, #bbf7d0); color: #15803d;
        border: 2px solid #86efac; font-size: 16px;
      }
      .wf-act-cut {
        min-width: 80px; height: 60px; padding: 0 14px;
        background: linear-gradient(135deg, #f3e8ff, #e9d5ff); color: #6d28d9;
        border: 2px solid #c4b5fd; font-size: 14.5px;
      }
      .wf-act-key { font-size: 10px; font-weight: 800; opacity: 0.72; margin-top: 1px; }

      .wf-stage-toast {
        position: fixed; top: 62px; left: 50%; transform: translate(-50%, -8px);
        background: rgba(15, 23, 42, 0.88); color: #fff; font-size: 12.5px; font-weight: 800;
        padding: 7px 16px; border-radius: 99px; opacity: 0; pointer-events: none;
        transition: all 0.2s ease; z-index: 20090; white-space: nowrap;
      }
      .wf-stage-toast.show { opacity: 1; transform: translate(-50%, 0); }

      /* 舞台内子浮层（设置 / 退出战报） */
      .wf-overlay-sheet {
        position: absolute; inset: 0; z-index: 20080;
        background: rgba(15, 23, 42, 0.52); backdrop-filter: blur(5px);
        display: flex; align-items: center; justify-content: center; padding: 18px;
      }
      .wf-overlay-card {
        width: min(440px, 100%); max-height: 86dvh; overflow-y: auto;
        background: #fff; border-radius: 26px; padding: 24px;
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.3);
        touch-action: pan-y;
      }
      .wf-report-big {
        text-align: center; padding: 14px 0 10px;
      }
      .wf-report-num { font-size: 52px; font-weight: 900; color: #4338ca; line-height: 1; }
      .wf-report-grid {
        display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 16px 0;
      }
      .wf-report-cell {
        background: #f8fafc; border-radius: 14px; padding: 10px 6px; text-align: center;
        border: 1px solid #e2e8f0;
      }
      .wf-report-cell b { display: block; font-size: 20px; font-weight: 900; }
      .wf-report-cell span { font-size: 11px; color: #64748b; font-weight: 700; }

      /* 词本抽屉（顽固生词 / 已斩恢复） */
      .wf-book-backdrop {
        position: fixed; inset: 0; z-index: 10040;
        background: rgba(15, 23, 42, 0.55); backdrop-filter: blur(4px);
        display: none; align-items: center; justify-content: center; padding: 14px;
      }
      .wf-book-backdrop.open { display: flex; }
      .wf-book-shell {
        width: min(760px, 100%); height: min(84vh, 720px); background: #fff;
        border-radius: 22px; display: flex; flex-direction: column; overflow: hidden;
        box-shadow: 0 24px 60px rgba(15,23,42,0.28);
      }
      .wf-book-item {
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        padding: 10px 12px; border-bottom: 1px solid #f1f5f9;
      }

      @media (max-width: 900px) {
        .wf-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .wf-tier-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      @media (max-width: 560px) {
        .wf-cover { padding: 8px 10px 36px; }
        .wf-hero-card { padding: 18px 16px; border-radius: 18px; }
        .wf-hero-cta { flex: 1 1 100%; }
        .wf-tier-grid { grid-template-columns: 1fr; }
        .wf-stage-top { padding: 10px 10px 4px; }
        .wf-stage-center { padding: 6px 14px; }
        .wf-card { padding: 16px 18px 14px; border-radius: 24px; }
        .wf-stage-actions { gap: 8px; padding: 6px 10px 14px; }
        .wf-act-no, .wf-act-ok { min-width: 88px; padding: 0 12px; height: 54px; font-size: 14.5px; }
        .wf-act-cut { min-width: 66px; padding: 0 8px; height: 54px; font-size: 13px; }
        .wf-act-sm { width: 46px; height: 54px; font-size: 16px; }
        .wf-act-key { display: none; }
      }
    `;
    document.head.appendChild(st);
  }

  function ensureStageRoot() {
    let stage = document.getElementById('zxWordFlowStage');
    if (!stage) {
      stage = document.createElement('div');
      stage.id = 'zxWordFlowStage';
      stage.className = 'wf-stage';
      // 阻止非滚区域的触屏默认滚动与橡皮筋回弹
      stage.addEventListener('touchmove', (e) => {
        if (!e.target.closest('.wf-overlay-card')) {
          e.preventDefault();
        }
      }, { passive: false });
      document.body.appendChild(stage);
    }
    return stage;
  }

  function renderCardInnerHtml(entry, isActive) {
    const w = entry.word;
    const tm = TIER_META[w.t] || TIER_META[3];
    const isPhrase = Boolean(w.p) || w.en.length > 16;
    const statusBadge = entry.tag === 'requeue'
      ? `<span class="wf-tag-pill wf-tag-requeue">🔁 刚错复刷</span>`
      : (entry.tag === 'due' ? `<span class="wf-tag-pill wf-tag-due">⏰ 曲线复习</span>` : '');
    const tierBadge = w.p
      ? `<span class="wf-tag-pill" style="background:#f1f5f9;color:#475569;border-color:#cbd5e1;">高频短语</span>`
      : `<span class="wf-tag-pill" style="background:${tm.bg};color:${tm.fg};border-color:${tm.bd};">${tm.short}</span>`;

    const hasEx = Boolean(w.ex || w.tip);
    const exHtml = hasEx
      ? `<div id="${isActive ? 'wfExampleBox' : ''}" class="wf-example-box ${isActive && SESSION.showExample ? 'is-open' : ''}">
           ${w.ex ? `<div class="wf-ex-en">${esc(w.ex)}</div>` : ''}
           ${w.excn ? `<div class="wf-ex-cn">${esc(w.excn)}</div>` : ''}
           ${w.tip ? `<div class="wf-ex-tip">💡 ${esc(w.tip)}</div>` : ''}
         </div>`
      : `<div id="${isActive ? 'wfExampleBox' : ''}" class="wf-example-box ${isActive && SESSION.showExample ? 'is-open' : ''}">
           <div class="wf-ex-cn">🔊 已重新朗读英文发音（本词暂无额外例句）</div>
         </div>`;

    return `
      ${isActive ? `<div id="wfDragStamp" class="wf-drag-stamp"></div>` : ''}
      <div class="wf-card-head">
        <span class="wf-card-rank">#${w.r}${w.src ? ` · ${esc(w.src)}` : ''}</span>
        <div class="wf-card-tags">${statusBadge}${tierBadge}</div>
      </div>
      <div class="wf-card-core">
        <div class="wf-word-en ${isPhrase ? 'is-phrase' : ''}">${esc(w.en)}</div>
        <div class="wf-phon-row">
          ${w.ph ? `<span class="wf-phon-txt">${esc(w.ph)}</span>` : ''}
          ${isActive ? `<button type="button" id="wfSpeakerBtn" class="wf-spk-btn" onclick="event.stopPropagation();window.ZxWordFlow.replay();" title="重读英文 (R)">🔊 ${wfState.prefs.accent === 'us' ? '美' : '英'}</button>` : ''}
        </div>
        <div id="${isActive ? 'wfMeaningZone' : ''}" class="wf-meaning-zone ${isActive && SESSION.revealed ? 'is-revealed' : ''}">
          <div class="wf-meaning-mask">轻点卡片 / 空格 显示中文</div>
          <div class="wf-meaning-cn">${esc(w.cn)}</div>
        </div>
        ${isActive ? exHtml : ''}
      </div>
      <div class="wf-card-foot">
        ${isActive ? `<div id="wfTapHint" class="wf-tap-hint">${
          wfState.prefs.mode === 'auto'
            ? (SESSION.paused ? '已暂停 · 点卡继续自动流' : '自动流进行中 · 随时 ←/→/↑ 切卡')
            : (SESSION.revealed ? '← 不会 · → 会 · ↑ 斩掉 · ↓ 看例句' : '心里想一下意思 · 点卡看中文 · 或直接左右滑')
        }</div>` : '<div class="wf-tap-hint">&nbsp;</div>'}
        ${isActive && wfState.prefs.mode === 'auto' ? `<div class="wf-auto-bar"><div id="wfAutoProgressFill" class="wf-auto-bar-fill"></div></div>` : ''}
      </div>
    `;
  }

  function renderStageShell() {
    ensureStyles();
    const stage = ensureStageRoot();
    const stats = getPoolStats();
    const isAuto = wfState.prefs.mode === 'auto';
    const fsSupported = Boolean(document.documentElement.requestFullscreen);

    stage.innerHTML = `
      <div class="wf-stage-top">
        <button type="button" class="wf-exit-btn" onclick="window.ZxWordFlow.requestExit()">← 退出</button>
        <div class="wf-counter-bar" id="wfStageCounterBar">
          <span class="wf-counter-main">本次 <b>${SESSION.total}</b> · 今日 <b>${stats.todayTotal}</b> · 覆盖 <b>${stats.activeCovered}</b>/${stats.activeTotal}</span>
          <span class="wf-counter-pills">
            <span class="wf-cp-ok">✓${SESSION.ok}</span>
            <span class="wf-cp-no">✗${SESSION.no}</span>
            <span class="wf-cp-cut">⚡${SESSION.cut}</span>
          </span>
        </div>
        <div class="wf-top-tools">
          ${isAuto ? `<button type="button" id="wfPausePill" class="wf-tool-icon" onclick="window.ZxWordFlow.togglePause()">${SESSION.paused ? '▶ 继续' : '⏸ 暂停'}</button>` : ''}
          <button type="button" class="wf-tool-icon" onclick="window.ZxWordFlow.toggleSettings()">⚙️ ${isAuto ? '自动' : '手动'}</button>
          ${fsSupported ? `<button type="button" class="wf-tool-icon" onclick="window.ZxWordFlow.toggleFullscreen()" title="浏览器全屏">⛶</button>` : ''}
        </div>
      </div>

      <div class="wf-stage-center" id="wfStageCenter"></div>

      <div class="wf-stage-actions">
        <button type="button" class="wf-act-btn wf-act-sm" onclick="window.ZxWordFlow.undo()" title="撤回上一张 (Z)">↺<span>撤回</span></button>
        <button type="button" class="wf-act-btn wf-act-no" onclick="window.ZxWordFlow.act('no')" title="不会 / 插队复刷 (←)">
          ✗ 不会
          <span class="wf-act-key">← 左滑</span>
        </button>
        <button type="button" class="wf-act-btn wf-act-cut" onclick="window.ZxWordFlow.act('cut')" title="太熟了·彻底斩掉 (↑)">
          ⚡ 斩掉
          <span class="wf-act-key">↑ 上滑</span>
        </button>
        <button type="button" class="wf-act-btn wf-act-ok" onclick="window.ZxWordFlow.act('ok')" title="会 / 记忆曲线推后 (→)">
          ✓ 会
          <span class="wf-act-key">→ 右滑</span>
        </button>
        <button type="button" class="wf-act-btn wf-act-sm" onclick="window.ZxWordFlow.inspect()" title="重读英文并展开例句 (↓)">💬<span>例句</span></button>
      </div>

      <div id="wfStageOverlaySlot"></div>
      <div id="wfStageToast" class="wf-stage-toast"></div>
    `;
    stage.classList.add('open');
  }

  function updateStageCounterBar() {
    const bar = document.getElementById('wfStageCounterBar');
    if (!bar) return;
    const stats = getPoolStats();
    bar.innerHTML = `
      <span class="wf-counter-main">本次 <b>${SESSION.total}</b> · 今日 <b>${stats.todayTotal}</b> · 覆盖 <b>${stats.activeCovered}</b>/${stats.activeTotal}</span>
      <span class="wf-counter-pills">
        <span class="wf-cp-ok">✓${SESSION.ok}</span>
        <span class="wf-cp-no">✗${SESSION.no}</span>
        <span class="wf-cp-cut">⚡${SESSION.cut}</span>
      </span>
    `;
  }

  function renderCurrentStageCard(autoPlaySound = true) {
    updateStageCounterBar();
    const center = document.getElementById('wfStageCenter');
    if (!center) return;

    refillQueueIfNeeded();
    const cur = SESSION.queue[0];
    const next = SESSION.queue[1];

    if (!cur) {
      clearAutoTimer();
      center.innerHTML = `
        <div style="background:#fff;border-radius:26px;padding:34px 28px;text-align:center;max-width:420px;box-shadow:0 16px 40px rgba(15,23,42,.12);">
          <div style="font-size:44px;margin-bottom:8px;">🎉</div>
          <h3 style="margin:0 0 8px;font-size:20px;font-weight:900;color:#0f172a;">当前所选词池已全部斩完！</h3>
          <p style="margin:0 0 18px;font-size:13.5px;color:#64748b;line-height:1.5;">
            太厉害了！你可以退出查看本次战报，并在封面勾选更多梯队或从「已斩熟词本」恢复复习。
          </p>
          <button type="button" class="wf-start-btn" style="background:#4f46e5;color:#fff;width:100%;" onclick="window.ZxWordFlow.requestExit()">查看战报并退出</button>
        </div>
      `;
      return;
    }

    center.innerHTML = `
      <div class="wf-card-stack">
        ${next ? `<div id="wfNextCard" class="wf-card is-next">${renderCardInnerHtml(next, false)}</div>` : ''}
        <div id="wfActiveCard" class="wf-card is-active">${renderCardInnerHtml(cur, true)}</div>
      </div>
    `;

    bindCardGestures(document.getElementById('wfActiveCard'));

    if (autoPlaySound && wfState.prefs.autoAudio) {
      speakEnglish(cur.word.en);
    }
    if (wfState.prefs.mode === 'auto' && !SESSION.paused) {
      startAutoFlowForCurrentCard();
    }
  }

  function renderStageOverlays() {
    const slot = document.getElementById('wfStageOverlaySlot');
    if (!slot) return;

    if (SESSION.exitSummaryOpen) {
      const durSec = Math.max(1, Math.round((Date.now() - SESSION.startedAt) / 1000));
      const stats = getPoolStats();
      slot.innerHTML = `
        <div class="wf-overlay-sheet">
          <div class="wf-overlay-card">
            <h3 style="margin:0;font-size:18px;font-weight:900;color:#0f172a;text-align:center;">
              ${SESSION.total > 0 ? '🎉 本次沉浸刷词战报' : '确认退出沉浸刷词？'}
            </h3>
            <div class="wf-report-big">
              <div class="wf-report-num">${SESSION.total}</div>
              <div style="font-size:13px;font-weight:800;color:#64748b;margin-top:6px;">
                本次刷卡次数（覆盖 ${SESSION.uniqIds.size} 个独立词 · 用时 ${formatDuration(durSec)}）
              </div>
            </div>
            <div class="wf-report-grid">
              <div class="wf-report-cell"><b style="color:#16a34a;">${SESSION.ok}</b><span>会 ✓</span></div>
              <div class="wf-report-cell"><b style="color:#dc2626;">${SESSION.no}</b><span>不会 ✗</span></div>
              <div class="wf-report-cell"><b style="color:#6d28d9;">${SESSION.cut}</b><span>斩掉 ⚡</span></div>
              <div class="wf-report-cell"><b style="color:#475569;">${SESSION.seen}</b><span>过眼 👀</span></div>
            </div>
            <div style="background:#eef2ff;border-radius:14px;padding:10px 14px;font-size:12.5px;font-weight:800;color:#3730a3;text-align:center;margin-bottom:16px;">
              今日累计 <b>${stats.todayTotal}</b> 次 · 历史总刷 <b>${stats.allTime}</b> 次 · 连续 <b>${stats.streak}</b> 天
              <div style="font-size:11.5px;color:#4f46e5;margin-top:3px;">断点已自动保存，下次进入将从当前位置继续</div>
            </div>
            <div style="display:flex;gap:10px;">
              <button type="button" class="wf-pill-btn" style="flex:1;padding:12px;font-size:14px;border-radius:14px;" onclick="window.ZxWordFlow.cancelExit()">继续刷词</button>
              <button type="button" class="wf-start-btn" style="flex:1.2;padding:12px;font-size:14px;border-radius:14px;background:#4f46e5;color:#fff;box-shadow:none;" onclick="window.ZxWordFlow.confirmExit()">
                ${SESSION.total > 0 ? '保存并退出' : '确认退出'}
              </button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    if (SESSION.settingsOpen) {
      const p = wfState.prefs;
      slot.innerHTML = `
        <div class="wf-overlay-sheet" onclick="if(event.target===this)window.ZxWordFlow.toggleSettings()">
          <div class="wf-overlay-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
              <h3 style="margin:0;font-size:16.5px;font-weight:900;color:#0f172a;">⚙️ 刷词即时设置</h3>
              <button type="button" class="wf-pill-btn" onclick="window.ZxWordFlow.toggleSettings()">完成</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:12px;font-size:13px;">
              <div>
                <div style="font-weight:800;color:#475569;margin-bottom:6px;">切卡模式</div>
                <div style="display:flex;gap:8px;">
                  <button type="button" class="wf-pill-btn ${p.mode === 'manual' ? 'active' : ''}" style="flex:1;padding:8px;" onclick="window.ZxWordFlow.setStagePref('mode','manual')">🖐️ 纯手动（推荐）</button>
                  <button type="button" class="wf-pill-btn ${p.mode === 'auto' ? 'active' : ''}" style="flex:1;padding:8px;" onclick="window.ZxWordFlow.setStagePref('mode','auto')">🌊 自动连播流</button>
                </div>
              </div>
              <div>
                <div style="font-weight:800;color:#475569;margin-bottom:6px;">英文发音（不读中文）</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="wf-pill-btn ${p.autoAudio ? 'active' : ''}" onclick="window.ZxWordFlow.setStagePref('autoAudio',${!p.autoAudio})">${p.autoAudio ? '🔊 自动读英文：开' : '🔇 自动读英文：关'}</button>
                  <button type="button" class="wf-pill-btn ${p.accent === 'uk' ? 'active' : ''}" onclick="window.ZxWordFlow.setStagePref('accent','uk')">🇬🇧 英音</button>
                  <button type="button" class="wf-pill-btn ${p.accent === 'us' ? 'active' : ''}" onclick="window.ZxWordFlow.setStagePref('accent','us')">🇺🇸 美音</button>
                </div>
              </div>
              ${p.mode === 'auto' ? `
                <div>
                  <div style="font-weight:800;color:#475569;margin-bottom:6px;">出中文前留白（抢答时间）：<b>${p.revealSec}秒</b></div>
                  <div style="display:flex;gap:6px;">
                    ${[1.0, 1.5, 2.0, 2.5].map(v => `<button type="button" class="wf-pill-btn ${Number(p.revealSec) === v ? 'active' : ''}" style="flex:1;" onclick="window.ZxWordFlow.setStagePref('revealSec',${v})">${v}s</button>`).join('')}
                  </div>
                </div>
                <div>
                  <div style="font-weight:800;color:#475569;margin-bottom:6px;">亮中文后停留：<b>${p.dwellSec}秒</b></div>
                  <div style="display:flex;gap:6px;">
                    ${[0.8, 1.0, 1.5, 2.0].map(v => `<button type="button" class="wf-pill-btn ${Number(p.dwellSec) === v ? 'active' : ''}" style="flex:1;" onclick="window.ZxWordFlow.setStagePref('dwellSec',${v})">${v}s</button>`).join('')}
                  </div>
                </div>
              ` : ''}
            </div>
          </div>
        </div>
      `;
      return;
    }

    slot.innerHTML = '';
  }

  function startSession(onlyWrongMode = false) {
    wfState = loadState();
    const deck = getDeck();
    if (!deck.length) {
      if (typeof showToast === 'function') showToast('⚠️ 刷词词库正在加载，请稍后重试');
      return;
    }
    const built = buildInitialQueue(onlyWrongMode);
    if (!built.queue.length) {
      if (typeof showToast === 'function') {
        showToast(onlyWrongMode ? '🎉 当前没有待攻克的顽固生词！' : '当前所选梯队暂无可刷词汇，请勾选更多梯队或恢复已斩熟词');
      }
      return;
    }

    unlockAudioContext();
    SESSION.active = true;
    SESSION.onlyWrong = Boolean(onlyWrongMode);
    SESSION.streamList = built.stream;
    SESSION.streamIdx = built.startIdx;
    SESSION.queue = built.queue;
    SESSION.revealed = false;
    SESSION.showExample = false;
    SESSION.paused = false;
    SESSION.animating = false;
    SESSION.settingsOpen = false;
    SESSION.exitSummaryOpen = false;
    SESSION.startedAt = Date.now();
    SESSION.total = 0;
    SESSION.ok = 0;
    SESSION.no = 0;
    SESSION.cut = 0;
    SESSION.seen = 0;
    SESSION.uniqIds = new Set();
    SESSION.sessionMissMap = {};
    SESSION.undoStack = [];

    lockPageEnvironment();
    renderStageShell();
    renderCurrentStageCard(true);
  }

  function requestExit() {
    clearAutoTimer();
    stopEnglishAudio();
    SESSION.settingsOpen = false;
    SESSION.exitSummaryOpen = true;
    renderStageOverlays();
  }

  function cancelExit() {
    SESSION.exitSummaryOpen = false;
    renderStageOverlays();
    if (wfState.prefs.mode === 'auto' && !SESSION.paused) {
      startAutoFlowForCurrentCard();
    }
  }

  function confirmExit() {
    clearAutoTimer();
    stopEnglishAudio();

    const durSec = Math.max(1, Math.round((Date.now() - SESSION.startedAt) / 1000));
    if (SESSION.total > 0) {
      const todayStr = getTodayStr();
      if (!wfState.daily[todayStr]) {
        wfState.daily[todayStr] = { total: 0, ok: 0, no: 0, cut: 0, seen: 0, dur: 0 };
      }
      wfState.daily[todayStr].dur = Number(wfState.daily[todayStr].dur || 0) + durSec;
      wfState.sessions.unshift({
        ts: SESSION.startedAt,
        dur: durSec,
        total: SESSION.total,
        uniq: SESSION.uniqIds.size,
        ok: SESSION.ok,
        no: SESSION.no,
        cut: SESSION.cut,
        seen: SESSION.seen,
        mode: SESSION.onlyWrong ? 'wrong' : wfState.prefs.mode
      });
      saveState();
      // 退出结算立即冲刷同步到当前登录会员的云端独立档案（不等待防抖）
      if (window.AuthSync && window.AUTH_STATE && window.AUTH_STATE.user && typeof window.AuthSync.pushNow === 'function') {
        window.AuthSync.pushNow(false);
      }
    }

    SESSION.active = false;
    SESSION.exitSummaryOpen = false;
    SESSION.settingsOpen = false;
    const stage = document.getElementById('zxWordFlowStage');
    if (stage) {
      stage.classList.remove('open');
      stage.innerHTML = '';
    }
    unlockPageEnvironment();
    renderWordFlowView();
  }

  // ==========================================================================
  // 📚 词本查看弹窗（顽固生词 / 已斩熟词恢复 / 到期待复习）
  // ==========================================================================
  let _bookTab = 'wrong';
  let _bookQuery = '';

  function openWordBook(tab = 'wrong') {
    _bookTab = tab;
    _bookQuery = '';
    renderWordBook();
  }

  function closeWordBook() {
    const el = document.getElementById('zxWordFlowBookModal');
    if (el) el.classList.remove('open');
  }

  function restoreCutWord(id) {
    const c = wfState.cards[id];
    if (c) {
      c.cut = 0;
      c.lv = 0;
      c.due = getDayNum();
      saveState();
      renderWordBook();
      renderWordFlowView();
    }
  }

  function renderWordBook() {
    ensureStyles();
    let root = document.getElementById('zxWordFlowBookModal');
    if (!root) {
      root = document.createElement('div');
      root.id = 'zxWordFlowBookModal';
      root.className = 'wf-book-backdrop';
      root.onclick = (e) => { if (e.target === root) closeWordBook(); };
      document.body.appendChild(root);
    }

    const deck = getDeck();
    const todayNum = getDayNum();
    const q = _bookQuery.trim().toLowerCase();

    const wrongList = [];
    const cutList = [];
    const dueList = [];
    for (const w of deck) {
      const c = wfState.cards[w.id];
      if (!c) continue;
      if (c.cut) cutList.push({ w, c });
      else {
        if (Number(c.no || 0) > 0 && Number(c.lv || 0) < 2) wrongList.push({ w, c });
        if (Number(c.due || 0) > 0 && Number(c.due) <= todayNum) dueList.push({ w, c });
      }
    }
    wrongList.sort((a, b) => (b.c.no || 0) - (a.c.no || 0));

    const cur = (_bookTab === 'cut' ? cutList : (_bookTab === 'due' ? dueList : wrongList))
      .filter(({ w }) => !q || w.en.toLowerCase().includes(q) || w.cn.includes(q));

    const rowsHtml = cur.length
      ? cur.slice(0, 200).map(({ w, c }) => `
          <div class="wf-book-item">
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;">
                <strong style="font-size:15.5px;color:#0f172a;">${esc(w.en)}</strong>
                ${w.ph ? `<span style="font-size:12px;color:#64748b;">${esc(w.ph)}</span>` : ''}
                ${_bookTab === 'wrong' ? `<span style="font-size:11px;font-weight:800;color:#dc2626;background:#fef2f2;padding:1px 6px;border-radius:99px;">不会 ${c.no} 次</span>` : ''}
              </div>
              <div style="font-size:13px;color:#334155;margin-top:2px;">${esc(w.cn)}</div>
            </div>
            <div style="display:flex;gap:6px;flex-shrink:0;">
              <button type="button" class="wf-pill-btn" onclick="window.ZxWordFlow.speak('${esc(w.en)}')">🔊</button>
              ${_bookTab === 'cut' ? `<button type="button" class="wf-pill-btn active" onclick="window.ZxWordFlow.restoreCut('${esc(w.id)}')">恢复刷词</button>` : ''}
            </div>
          </div>
        `).join('')
      : `<div style="text-align:center;padding:48px 16px;color:#94a3b8;font-size:13.5px;font-weight:700;">当前列表为空</div>`;

    root.innerHTML = `
      <div class="wf-book-shell">
        <div style="padding:14px 18px;border-bottom:1.5px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="wf-pill-btn ${_bookTab === 'wrong' ? 'active' : ''}" onclick="window.ZxWordFlow.openBook('wrong')">😵 顽固生词 (${wrongList.length})</button>
            <button type="button" class="wf-pill-btn ${_bookTab === 'due' ? 'active' : ''}" onclick="window.ZxWordFlow.openBook('due')">⏰ 到期待复习 (${dueList.length})</button>
            <button type="button" class="wf-pill-btn ${_bookTab === 'cut' ? 'active' : ''}" onclick="window.ZxWordFlow.openBook('cut')">⚡ 已斩熟词 (${cutList.length})</button>
          </div>
          <button type="button" class="wf-pill-btn" onclick="window.ZxWordFlow.closeBook()">✕ 关闭</button>
        </div>
        <div style="padding:10px 18px;border-bottom:1px solid #f1f5f9;">
          <input id="wfBookSearchInput" type="text" value="${esc(_bookQuery)}" placeholder="搜索英文或中文..." oninput="window.ZxWordFlow.setBookQuery(this.value)"
            style="width:100%;box-sizing:border-box;padding:8px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:13px;" />
        </div>
        <div id="wfBookListBody" style="flex:1;overflow-y:auto;padding:4px 12px;">${rowsHtml}</div>
      </div>
    `;
    root.classList.add('open');
  }

  function updateWordBookRowsOnly() {
    const body = document.getElementById('wfBookListBody');
    if (!body) { renderWordBook(); return; }
    const deck = getDeck();
    const todayNum = getDayNum();
    const q = _bookQuery.trim().toLowerCase();
    const list = [];
    for (const w of deck) {
      const c = wfState.cards[w.id];
      if (!c) continue;
      if (_bookTab === 'cut' && c.cut) list.push({ w, c });
      else if (_bookTab === 'wrong' && !c.cut && Number(c.no || 0) > 0 && Number(c.lv || 0) < 2) list.push({ w, c });
      else if (_bookTab === 'due' && !c.cut && Number(c.due || 0) > 0 && Number(c.due) <= todayNum) list.push({ w, c });
    }
    if (_bookTab === 'wrong') list.sort((a, b) => (b.c.no || 0) - (a.c.no || 0));
    const filtered = list.filter(({ w }) => !q || w.en.toLowerCase().includes(q) || w.cn.includes(q));
    body.innerHTML = filtered.length
      ? filtered.slice(0, 200).map(({ w, c }) => `
          <div class="wf-book-item">
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;">
                <strong style="font-size:15.5px;color:#0f172a;">${esc(w.en)}</strong>
                ${w.ph ? `<span style="font-size:12px;color:#64748b;">${esc(w.ph)}</span>` : ''}
                ${_bookTab === 'wrong' ? `<span style="font-size:11px;font-weight:800;color:#dc2626;background:#fef2f2;padding:1px 6px;border-radius:99px;">不会 ${c.no} 次</span>` : ''}
              </div>
              <div style="font-size:13px;color:#334155;margin-top:2px;">${esc(w.cn)}</div>
            </div>
            <div style="display:flex;gap:6px;flex-shrink:0;">
              <button type="button" class="wf-pill-btn" onclick="window.ZxWordFlow.speak('${esc(w.en)}')">🔊</button>
              ${_bookTab === 'cut' ? `<button type="button" class="wf-pill-btn active" onclick="window.ZxWordFlow.restoreCut('${esc(w.id)}')">恢复刷词</button>` : ''}
            </div>
          </div>
        `).join('')
      : `<div style="text-align:center;padding:48px 16px;color:#94a3b8;font-size:13.5px;font-weight:700;">未找到匹配词条</div>`;
  }

  // ==========================================================================
  // 🖥️ 渲染：封面总控页 (#view-wordflow)
  // ==========================================================================
  function renderWordFlowView() {
    ensureStyles();
    wfState = loadState();
    const sec = document.getElementById('view-wordflow');
    if (!sec) return;

    const stats = getPoolStats();
    const p = wfState.prefs;
    const deckMap = getDeckMap();
    const cursorWord = wfState.cursorId ? deckMap.get(wfState.cursorId) : null;
    const hasBreakpoint = Boolean(cursorWord && stats.allTime > 0);
    const meta = window.WORDFLOW_META || {};

    const tiersHtml = [1, 2, 3, 4].map(t => {
      const m = TIER_META[t];
      const ts = stats.tierStats[t];
      const isOn = p.tiers.includes(t);
      const pct = ts.total > 0 ? Math.round((ts.known / ts.total) * 100) : 0;
      return `
        <button type="button" class="wf-tier-card ${isOn ? 'active' : ''}"
          style="--t-bg:${m.bg};--t-bar:${m.bar};"
          onclick="window.ZxWordFlow.toggleTier(${t})">
          <div class="wf-tier-top">
            <span class="wf-tier-badge">${m.code}</span>
            <span style="font-size:11.5px;font-weight:800;color:${isOn ? m.fg : '#94a3b8'};">${isOn ? '✓ 已选' : '未选'}</span>
          </div>
          <div class="wf-tier-name">${m.name}</div>
          <div class="wf-tier-desc">${m.desc}</div>
          <div style="font-size:11.5px;font-weight:800;color:#334155;margin-top:auto;">
            ${ts.total} 词 · 已会 ${ts.known} (${pct}%)
          </div>
          <div class="wf-tier-bar"><i style="width:${pct}%;"></i></div>
        </button>
      `;
    }).join('');

    const recentSessions = wfState.sessions.slice(0, 20);
    const logsHtml = recentSessions.length
      ? `
        <div class="wf-log-table-wrap">
          <table class="wf-log-table">
            <thead>
              <tr>
                <th>时间</th>
                <th>模式</th>
                <th>本次刷卡</th>
                <th>独立词</th>
                <th>会 ✓ / 不会 ✗ / 斩 ⚡</th>
                <th>用时</th>
              </tr>
            </thead>
            <tbody>
              ${recentSessions.map(s => `
                <tr>
                  <td>${formatDateTime(s.ts)}</td>
                  <td>${s.mode === 'wrong' ? '😵 错词专杀' : (s.mode === 'auto' ? '🌊 自动流' : '🖐️ 纯手动')}</td>
                  <td style="color:#4338ca;font-weight:900;">${s.total} 次</td>
                  <td>${s.uniq || s.total} 词</td>
                  <td>
                    <span style="color:#15803d;">✓${s.ok || 0}</span> /
                    <span style="color:#dc2626;">✗${s.no || 0}</span> /
                    <span style="color:#6d28d9;">⚡${s.cut || 0}</span>
                    ${s.seen ? `<span style="color:#64748b;font-size:11.5px;"> (👀${s.seen})</span>` : ''}
                  </td>
                  <td>${formatDuration(s.dur)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `
      : `<div style="text-align:center;padding:24px 12px;color:#94a3b8;font-size:13px;font-weight:700;">还没有刷词记录，点击上方「开始沉浸刷词」开启第一轮吧！每次退出都会自动记录次数与用时。</div>`;

    sec.innerHTML = `
      <div class="wf-cover">
        <div class="wf-hero-card">
          <div class="wf-hero-info">
            <div class="wf-hero-eyebrow">⚡ 中考考频打通 · 艾宾浩斯记忆曲线 · 全屏沉浸防误触</div>
            <h2 class="wf-hero-title">极速闪卡刷词 · 像翻读物一样高频混熟</h2>
            <p class="wf-hero-sub">
              收录 <b>${meta.wordsOnly || stats.deckTotal}</b> 个核心单词（中考考纲 T1~T3 + 高中较高频 T4）与 <b>${meta.phrases || 0}</b> 条高频短语。<br/>
              ${hasBreakpoint
                ? `📍 上次断点：<b>#${cursorWord.r} ${esc(cursorWord.en)}</b>（第 ${wfState.round} 轮 · 当前词池已覆盖 ${stats.activeCovered}/${stats.activeTotal}${stats.dueCount > 0 ? ` · ⏰ <b>${stats.dueCount}</b> 词到期待复习` : ''}）`
                : `📍 已选词池共 <b>${stats.activeTotal}</b> 词 · 按每天 200 词计算约 <b>${Math.max(1, Math.ceil(stats.activeTotal / 200))}</b> 天读完一轮！`}
            </p>
          </div>
          <div class="wf-hero-cta">
            <button type="button" class="wf-start-btn" onclick="window.ZxWordFlow.start(false)">
              ${hasBreakpoint ? '▶ 继续沉浸刷词' : '▶ 开始沉浸刷词'}
            </button>
            ${stats.wrongCount > 0 ? `
              <button type="button" class="wf-wrong-btn" onclick="window.ZxWordFlow.start(true)">
                😵 专刷顽固生词 (${stats.wrongCount} 词)
              </button>
            ` : ''}
          </div>
        </div>

        <div class="wf-kpi-grid">
          <div class="wf-kpi-card">
            <div class="wf-kpi-label">今日已刷次数</div>
            <div class="wf-kpi-val" style="color:#4338ca;">${stats.todayTotal}</div>
            <div class="wf-kpi-meta">✓${stats.todayOk} · ✗${stats.todayNo} · ⚡${stats.todayCut}${stats.todayDur ? ` · ${formatDuration(stats.todayDur)}` : ''}</div>
          </div>
          <div class="wf-kpi-card">
            <div class="wf-kpi-label">历史累计总刷</div>
            <div class="wf-kpi-val">${stats.allTime}</div>
            <div class="wf-kpi-meta">共 ${wfState.sessions.length} 次沉浸记录</div>
          </div>
          <div class="wf-kpi-card">
            <div class="wf-kpi-label">已认识 / 已斩掉</div>
            <div class="wf-kpi-val" style="color:#15803d;">${stats.mastered}</div>
            <div class="wf-kpi-meta">其中彻底斩掉 ${stats.cutCount} 词</div>
          </div>
          <div class="wf-kpi-card">
            <div class="wf-kpi-label">连续刷词打卡</div>
            <div class="wf-kpi-val" style="color:#ea580c;">${stats.streak}<span style="font-size:14px;font-weight:800;"> 天</span></div>
            <div class="wf-kpi-meta">${stats.dueCount > 0 ? `今日到期复习 ${stats.dueCount} 词` : '今日复习已清零'}</div>
          </div>
        </div>

        <div class="wf-panel">
          <div class="wf-panel-head">
            <h3 class="wf-panel-title">🔥 考频梯队选择（跨年级打通 · 去重按考频排序）</h3>
            <span class="wf-panel-sub">当前已选 ${stats.activeTotal} 条</span>
          </div>
          <div class="wf-tier-grid">${tiersHtml}</div>
          <div style="margin-top:12px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
            <button type="button" class="wf-pill-btn ${p.includePhrases ? 'active' : ''}" onclick="window.ZxWordFlow.togglePhrases()">
              ${p.includePhrases ? '✅ 已加入高频短语' : '➕ 可选加入高频短语'}（${stats.phraseTotal} 条）
            </button>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="wf-pill-btn" onclick="window.ZxWordFlow.openBook('wrong')">😵 顽固生词本 (${stats.wrongCount})</button>
              <button type="button" class="wf-pill-btn" onclick="window.ZxWordFlow.openBook('due')">⏰ 到期复习 (${stats.dueCount})</button>
              <button type="button" class="wf-pill-btn" onclick="window.ZxWordFlow.openBook('cut')">⚡ 已斩熟词 (${stats.cutCount})</button>
            </div>
          </div>
        </div>

        <div class="wf-panel">
          <div class="wf-panel-head">
            <h3 class="wf-panel-title">🎛️ 刷词方式与发音偏好</h3>
            <span class="wf-panel-sub">${
              (window.AUTH_STATE && window.AUTH_STATE.user)
                ? `☁️ 专属云端档案：${esc(window.AUTH_STATE.user.nickname)}（@${esc(window.AUTH_STATE.user.username)} · 独立存储）`
                : `<a href="javascript:void(0)" onclick="if(typeof openAuthModal==='function')openAuthModal('login')" style="color:#4f46e5;text-decoration:underline;font-weight:800;">⚠️ 访客模式仅存本机 · 登录/注册后独立云端保存</a>`
            }</span>
          </div>
          <div class="wf-pref-row">
            <div class="wf-pref-group">
              <span class="wf-pref-label">模式</span>
              <button type="button" class="wf-pill-btn ${p.mode === 'manual' ? 'active' : ''}" onclick="window.ZxWordFlow.setPref('mode','manual')">🖐️ 纯手动（默认）</button>
              <button type="button" class="wf-pill-btn ${p.mode === 'auto' ? 'active' : ''}" onclick="window.ZxWordFlow.setPref('mode','auto')">🌊 自动连播流</button>
            </div>
            <div class="wf-pref-group">
              <span class="wf-pref-label">英文发音</span>
              <button type="button" class="wf-pill-btn ${p.autoAudio ? 'active' : ''}" onclick="window.ZxWordFlow.setPref('autoAudio',${!p.autoAudio})">${p.autoAudio ? '🔊 自动读' : '🔇 静音'}</button>
              <button type="button" class="wf-pill-btn ${p.accent === 'uk' ? 'active' : ''}" onclick="window.ZxWordFlow.setPref('accent','uk')">英音</button>
              <button type="button" class="wf-pill-btn ${p.accent === 'us' ? 'active' : ''}" onclick="window.ZxWordFlow.setPref('accent','us')">美音</button>
            </div>
            <div class="wf-pref-group">
              <span class="wf-pref-label">排序</span>
              <button type="button" class="wf-pill-btn ${p.sort === 'freq' ? 'active' : ''}" onclick="window.ZxWordFlow.setPref('sort','freq')">🔥 考频+记忆曲线</button>
              <button type="button" class="wf-pill-btn ${p.sort === 'wrong' ? 'active' : ''}" onclick="window.ZxWordFlow.setPref('sort','wrong')">😵 错频优先</button>
              <button type="button" class="wf-pill-btn ${p.sort === 'random' ? 'active' : ''}" onclick="window.ZxWordFlow.setPref('sort','random')">🔀 随机</button>
            </div>
            ${p.mode === 'auto' ? `
              <div class="wf-pref-group">
                <span class="wf-pref-label">留白</span>
                ${[1.0, 1.5, 2.0, 2.5].map(v => `<button type="button" class="wf-pill-btn ${Number(p.revealSec) === v ? 'active' : ''}" onclick="window.ZxWordFlow.setPref('revealSec',${v})">${v}s</button>`).join('')}
              </div>
            ` : ''}
          </div>
          <div class="wf-key-guide">
            <span><kbd class="wf-kbd">←</kbd> / 左滑：不会（自动插队到 6 张后复刷）</span>
            <span><kbd class="wf-kbd">→</kbd> / 右滑：会（1→2→4→7→15→30天复习）</span>
            <span><kbd class="wf-kbd">↑</kbd> / 上滑：太熟·彻底斩掉</span>
            <span><kbd class="wf-kbd">↓</kbd> / 下滑：重读 + 展开例句</span>
            <span><kbd class="wf-kbd">空格</kbd> / 点卡：显示中文</span>
            <span><kbd class="wf-kbd">Z</kbd>：撤回上一张</span>
          </div>
        </div>

        <div class="wf-panel">
          <div class="wf-panel-head">
            <h3 class="wf-panel-title">📋 每次刷词计数流水</h3>
            <span class="wf-panel-sub">展示最近 ${recentSessions.length} 次（最多存档 ${MAX_SESSIONS_KEEP} 次）</span>
          </div>
          ${logsHtml}
        </div>
      </div>
    `;
  }

  window.__zxReloadWordFlowFromLocal = function () {
    wfState = loadState();
    if (!SESSION.active && window.STATE && window.STATE.activeTab === 'wordflow') {
      renderWordFlowView();
    }
  };

  window.renderWordFlowView = renderWordFlowView;
  window.ZxWordFlow = {
    start: startSession,
    requestExit,
    cancelExit,
    confirmExit,
    act: triggerAnimatedAction,
    undo: undoLastAction,
    replay: replayCurrentAudio,
    inspect: handleDownInspect,
    togglePause: toggleAutoPause,
    toggleSettings: () => {
      SESSION.settingsOpen = !SESSION.settingsOpen;
      if (SESSION.settingsOpen) clearAutoTimer();
      else if (wfState.prefs.mode === 'auto' && !SESSION.paused) startAutoFlowForCurrentCard();
      renderStageOverlays();
    },
    toggleFullscreen: () => {
      try {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen && document.exitFullscreen().catch(() => {});
        }
      } catch (_) {}
    },
    toggleTier: (t) => {
      const idx = wfState.prefs.tiers.indexOf(t);
      if (idx >= 0) {
        if (wfState.prefs.tiers.length <= 1) {
          if (typeof showToast === 'function') showToast('至少保留 1 个考频梯队');
          return;
        }
        wfState.prefs.tiers.splice(idx, 1);
      } else {
        wfState.prefs.tiers.push(t);
        wfState.prefs.tiers.sort();
      }
      saveState();
      renderWordFlowView();
    },
    togglePhrases: () => {
      wfState.prefs.includePhrases = !wfState.prefs.includePhrases;
      saveState();
      renderWordFlowView();
    },
    setPref: (k, v) => {
      wfState.prefs[k] = v;
      saveState();
      renderWordFlowView();
    },
    setStagePref: (k, v) => {
      wfState.prefs[k] = v;
      saveState();
      const topTools = document.querySelector('.wf-top-tools');
      if (topTools) {
        const isAuto = wfState.prefs.mode === 'auto';
        const fsSupported = Boolean(document.documentElement.requestFullscreen);
        topTools.innerHTML = `
          ${isAuto ? `<button type="button" id="wfPausePill" class="wf-tool-icon" onclick="window.ZxWordFlow.togglePause()">${SESSION.paused ? '▶ 继续' : '⏸ 暂停'}</button>` : ''}
          <button type="button" class="wf-tool-icon" onclick="window.ZxWordFlow.toggleSettings()">⚙️ ${isAuto ? '自动' : '手动'}</button>
          ${fsSupported ? `<button type="button" class="wf-tool-icon" onclick="window.ZxWordFlow.toggleFullscreen()" title="浏览器全屏">⛶</button>` : ''}
        `;
      }
      renderStageOverlays();
      renderCurrentStageCard(k === 'accent');
    },
    openBook: openWordBook,
    closeBook: closeWordBook,
    setBookQuery: (val) => { _bookQuery = String(val || ''); updateWordBookRowsOnly(); },
    restoreCut: restoreCutWord,
    speak: (word) => speakEnglish(word),
    _debug: { SESSION, getState: () => wfState }
  };
})();
