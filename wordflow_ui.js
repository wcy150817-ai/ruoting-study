// ============================================================================
// ⚡ 智学空间 · 沉浸式极速刷词舱 & 记忆曲线引擎 (public/wordflow_ui.js)
// v2 抖音式极简刷词体验：
//   1. 9 本全阶段权威词库（中考+高中高频 / 高考3500 / 牛津3000 / CET-4 / CET-6 / 考研 / 雅思 / 托福 / GRE）
//      懒加载分册 JSON，跨书共享掌握度，每本书独立断点，按会员 ID 云端严格隔离存储
//   2. 「以刷为主」零纠结交互（默认纯手动，一键可切自动连播流）：
//      - 触屏：上滑 = 下一张（自然刷过） · 下滑 = 回看上一张 · 双击卡片 = ✓ 会了
//      - 电脑：↓ / 空格 / 滚轮下 = 下一张 · ↑ / 滚轮上 = 上一张 · ← / → / Enter / 双击 = ✓ 会了
//      - 快捷：X 彻底斩掉 · E 展开例句/英解 · R 重读 · Z 撤回
//   3. 自动连读：先读英文（高清自然发音优先 + Web Speech 降级）➔ 读完瞬间快速显示中文 ➔ 只读纯中文意思（自动剔除词性字母！）
//   4. 艾宾浩斯记忆曲线：标「✓ 会了」按 1→2→4→7→15→30 天推后；未标会的自然留在词流里高频复见
//   5. 真·沉浸式全屏锁死：禁页面滚动、拦浏览器返回键与 Esc，仅点左上角「退出」看战报后离开
// ============================================================================

(function () {
  const STORAGE_KEY = 'ZX_WORDFLOW_STATE_V1';
  const SRS_INTERVALS = [1, 2, 4, 7, 15, 30];
  const MAX_SESSIONS_KEEP = 120;
  const MAX_HISTORY_BACK = 60;

  const TIER_STYLES = {
    1: { code: 'T1', bg: '#fef2f2', fg: '#b91c1c', bd: '#fecaca', bar: '#ef4444' },
    2: { code: 'T2', bg: '#fff7ed', fg: '#c2410c', bd: '#fed7aa', bar: '#f97316' },
    3: { code: 'T3', bg: '#eff6ff', fg: '#1d4ed8', bd: '#bfdbfe', bar: '#3b82f6' },
    4: { code: 'T4', bg: '#f5f3ff', fg: '#6d28d9', bd: '#ddd6fe', bar: '#8b5cf6' }
  };

  // 分册词库内存缓存（zhongkao 默认内置 0 网络等待，其余 8 本点击时按需 fetch 并缓存）
  const _BOOK_CACHE = {};
  let _loadingBookId = '';
  let _loadingBookErr = '';

  function getCatalog() {
    if (Array.isArray(window.WORDFLOW_BOOKS_CATALOG) && window.WORDFLOW_BOOKS_CATALOG.length) {
      return window.WORDFLOW_BOOKS_CATALOG;
    }
    const meta = window.WORDFLOW_META || {};
    return [{
      id: 'zhongkao',
      name: '中考考纲 + 高中高频',
      badge: '📘 默认精编',
      desc: '2022新课标中考必考 + 高中高频词',
      color: '#4f46e5',
      builtin: true,
      count: meta.wordsOnly || (window.WORDFLOW_DECK || []).length,
      phrases: meta.phrases || 0,
      t1: meta.t1 || 0,
      t2: meta.t2 || 0,
      t3: meta.t3 || 0,
      t4: meta.t4 || 0,
      tierLabels: ['中考极高频', '中考高频主力', '考纲全面补全', '高中较高频']
    }];
  }

  function getBookInfo(bookId) {
    const cat = getCatalog();
    return cat.find(b => b.id === bookId) || cat[0];
  }

  function getCachedDeck(bookId) {
    const id = bookId || wfState.prefs.bookId || 'zhongkao';
    if (id === 'zhongkao') {
      return Array.isArray(window.WORDFLOW_DECK) ? window.WORDFLOW_DECK : [];
    }
    return Array.isArray(_BOOK_CACHE[id]) ? _BOOK_CACHE[id] : null;
  }

  async function ensureBookLoaded(bookId, rerender = true) {
    const info = getBookInfo(bookId);
    if (!info) return [];
    if (info.builtin || info.id === 'zhongkao') {
      return Array.isArray(window.WORDFLOW_DECK) ? window.WORDFLOW_DECK : [];
    }
    if (Array.isArray(_BOOK_CACHE[info.id])) {
      return _BOOK_CACHE[info.id];
    }
    _loadingBookId = info.id;
    _loadingBookErr = '';
    if (rerender) renderWordFlowView();
    try {
      const res = await fetch(info.file || `/vocab_books/${info.id}.json`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const arr = await res.json();
      if (!Array.isArray(arr)) throw new Error('词库格式异常');
      _BOOK_CACHE[info.id] = arr;
      _loadingBookId = '';
      if (rerender) renderWordFlowView();
      return arr;
    } catch (err) {
      _loadingBookId = '';
      _loadingBookErr = `加载「${info.name}」失败，请检查网络后重试`;
      if (rerender) renderWordFlowView();
      return null;
    }
  }

  function getTodayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function getDayNum(dateObj) {
    const d = dateObj || new Date();
    return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000);
  }

  function formatDateTime(ts) {
    const d = new Date(ts);
    return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.round(sec || 0));
    if (s < 60) return `${s}秒`;
    const m = Math.floor(s / 60);
    const r = s % 60;
    if (m < 60) return r > 0 ? `${m}分${r}秒` : `${m}分钟`;
    return `${Math.floor(m / 60)}小时${m % 60}分`;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // 提取用于语音朗读的「纯中文意思」：彻底剔除词性缩写 (n./v./vt./adj./phr. 等)、括号备注、领域标签，且只读前 2 个核心义项保证节奏干脆！
  function extractCleanChineseForTts(rawCn) {
    let s = String(rawCn || '').trim();
    if (!s) return '';
    // 去掉 [医] [经] 等方括号与括号内补充说明
    s = s.replace(/\[[^\]]*\]/g, ' ')
      .replace(/（[^）]*）/g, ' ')
      .replace(/\([^)]*\)/g, ' ')
      .replace(/<[^>]*>/g, ' ');
    // 去掉英文词性前缀（支持 n.&v. / vt./vi./adj./adv./prep./conj./pron./num./art./int./interj./phr./aux./pl./abbr./modal v. 等）
    s = s.replace(/(?:^|[；;，,\s])(?:(?:modal|aux)\s*)?(?:interj|conj|prep|pron|abbr|adj|adv|art|aux|num|phr|int|vt|vi|pl|v|n|a|s)\.(?:\s*&\s*(?:adj|adv|prep|conj|pron|num|vt|vi|v|n|a)\.)*/gi, '；');
    s = s.replace(/短语[：:]|固定搭配[：:]/g, '');
    s = s.replace(/\.{2,}|…+/g, '');
    // 去掉残留孤立英文字母
    s = s.replace(/[A-Za-z&/]+/g, ' ');
    // 拆分义项，取前 2 个最核心、含汉字的短语朗读（控制在 ~12 字内，语速干脆不啰嗦）
    const parts = s.split(/[；;，,、\n]+/)
      .map(x => x.trim())
      .filter(x => /[\u4e00-\u9fff]/.test(x));
    if (!parts.length) return '';
    const picked = [];
    let len = 0;
    for (const p of parts) {
      if (picked.length >= 2) break;
      if (picked.length >= 1 && len + p.length > 12) break;
      picked.push(p);
      len += p.length;
    }
    return picked.join('，');
  }

  function defaultState() {
    return {
      v: 2,
      cards: {}, // id -> { lv, ok, s, due, cut }（跨全部 9 本词书共享）
      bookCursors: {}, // bookId -> wordId（每本词书独立断点）
      bookRounds: {}, // bookId -> roundNum
      totalAllTime: 0,
      daily: {}, // 'YYYY-MM-DD' -> { total, ok, cut, seen, dur }
      sessions: [], // [{ ts, dur, total, uniq, ok, cut, seen, mode, bookId, bookName }]
      prefs: {
        bookId: 'zhongkao',
        mode: 'manual', // 默认纯手动！可选 'auto'
        tiers: [1, 2, 3, 4],
        includePhrases: false,
        accent: 'uk', // 'uk' | 'us'
        autoAudio: true, // 自动读英文
        readCn: true, // 读完英文后快速显示并朗读纯中文意思（默认开启！）
        cnRate: 1.15,
        dwellSec: 0.55, // 自动流读完中文后的切卡停顿
        sort: 'freq' // 'freq' | 'unseen' | 'random'
      }
    };
  }

  function loadState() {
    const base = defaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const p = JSON.parse(raw);
      if (!p || typeof p !== 'object') return base;
      base.cards = (p.cards && typeof p.cards === 'object') ? p.cards : {};
      base.bookCursors = (p.bookCursors && typeof p.bookCursors === 'object') ? Object.assign({}, p.bookCursors) : {};
      base.bookRounds = (p.bookRounds && typeof p.bookRounds === 'object') ? Object.assign({}, p.bookRounds) : {};
      // 兼容 v1 单书断点
      if (p.cursorId && !base.bookCursors.zhongkao) base.bookCursors.zhongkao = p.cursorId;
      if (p.round && !base.bookRounds.zhongkao) base.bookRounds.zhongkao = Math.max(1, Number(p.round));
      base.totalAllTime = Math.max(0, Number(p.totalAllTime || 0));
      base.daily = (p.daily && typeof p.daily === 'object') ? p.daily : {};
      base.sessions = Array.isArray(p.sessions) ? p.sessions.slice(0, MAX_SESSIONS_KEEP) : [];
      if (p.prefs && typeof p.prefs === 'object') {
        base.prefs = Object.assign({}, base.prefs, p.prefs);
        if (!Array.isArray(base.prefs.tiers) || !base.prefs.tiers.length) base.prefs.tiers = [1, 2, 3, 4];
        base.prefs.mode = base.prefs.mode === 'auto' ? 'auto' : 'manual';
        base.prefs.accent = base.prefs.accent === 'us' ? 'us' : 'uk';
        // 若是旧版没有 readCn 字段，默认开启（按最新需求读完英文读纯中文）
        if (p.prefs.readCn === undefined) base.prefs.readCn = true;
        base.prefs.readCn = Boolean(base.prefs.readCn);
        base.prefs.autoAudio = p.prefs.autoAudio !== false;
        if (!['freq', 'unseen', 'random'].includes(base.prefs.sort)) base.prefs.sort = 'freq';
      }
    } catch (_) {}
    return base;
  }

  let wfState = loadState();

  function saveState() {
    try {
      const keys = Object.keys(wfState.daily).sort();
      if (keys.length > 90) keys.slice(0, keys.length - 90).forEach(k => { delete wfState.daily[k]; });
      if (wfState.sessions.length > MAX_SESSIONS_KEEP) wfState.sessions = wfState.sessions.slice(0, MAX_SESSIONS_KEEP);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(wfState));
    } catch (_) {}
  }

  function computeStreakDays() {
    const today = new Date();
    let streak = 0;
    for (let i = 0; i < 365; i++) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const rec = wfState.daily[key];
      if (rec && Number(rec.total || 0) > 0) streak++;
      else if (i === 0) continue;
      else break;
    }
    return streak;
  }

  function getActiveBookStats(bookId, deck) {
    const info = getBookInfo(bookId);
    const todayNum = getDayNum();
    const todayRec = wfState.daily[getTodayStr()] || { total: 0, ok: 0, cut: 0, seen: 0, dur: 0 };

    // 全局已会/已斩统计（跨所有词书）
    let globalKnown = 0;
    let globalCut = 0;
    for (const k of Object.keys(wfState.cards)) {
      const c = wfState.cards[k];
      if (!c) continue;
      if (c.cut) { globalCut++; globalKnown++; }
      else if (Number(c.lv || 0) >= 1) globalKnown++;
    }

    const tierStats = {
      1: { total: info.t1 || 0, known: 0, seen: 0 },
      2: { total: info.t2 || 0, known: 0, seen: 0 },
      3: { total: info.t3 || 0, known: 0, seen: 0 },
      4: { total: info.t4 || 0, known: 0, seen: 0 }
    };
    const tierSet = new Set(wfState.prefs.tiers);
    const incPh = info.id === 'zhongkao' && Boolean(wfState.prefs.includePhrases);

    let activeTotal = 0;
    let activeCovered = 0;
    let bookKnown = 0;
    let bookCut = 0;
    let bookDue = 0;
    let bookSeenNotKnown = 0;
    let phraseTotal = info.phrases || 0;

    if (Array.isArray(deck)) {
      tierStats[1].total = tierStats[2].total = tierStats[3].total = tierStats[4].total = 0;
      phraseTotal = 0;
      for (const w of deck) {
        const c = wfState.cards[w.id];
        const isCut = Boolean(c && c.cut);
        const isKnown = isCut || Boolean(c && Number(c.lv || 0) >= 1);
        const isTouched = Boolean(c && (c.cut || c.ok || c.no || c.seen || c.s));
        if (isCut) bookCut++;
        if (isKnown) bookKnown++;
        else if (isTouched) bookSeenNotKnown++;

        const inActive = w.p ? incPh : tierSet.has(w.t);
        if (inActive) {
          activeTotal++;
          if (isTouched) activeCovered++;
          if (!isCut && c && Number(c.due || 0) > 0 && Number(c.due) <= todayNum) bookDue++;
        }
        if (w.p) phraseTotal++;
        else if (tierStats[w.t]) {
          tierStats[w.t].total++;
          if (isKnown) tierStats[w.t].known++;
          if (isTouched) tierStats[w.t].seen++;
        }
      }
    } else {
      for (const t of [1, 2, 3, 4]) {
        if (tierSet.has(t)) activeTotal += tierStats[t].total;
      }
      if (incPh) activeTotal += phraseTotal;
    }

    return {
      todayTotal: Number(todayRec.total || 0),
      todayOk: Number(todayRec.ok || 0),
      todayCut: Number(todayRec.cut || 0),
      todaySeen: Number(todayRec.seen || 0) + Number(todayRec.no || 0),
      todayDur: Number(todayRec.dur || 0),
      allTime: wfState.totalAllTime,
      streak: computeStreakDays(),
      globalKnown,
      globalCut,
      activeTotal,
      activeCovered,
      bookKnown,
      bookCut,
      bookDue,
      bookSeenNotKnown,
      tierStats,
      phraseTotal
    };
  }

  // ==========================================================================
  // 🔊 英文 + 纯中文连读引擎（v3 防跳过加固版）
  //    时序：播放英文（预加载有道在线原音 + 防 cancel 竞态 Web Speech 降级重试）
  //          ➔ 播完后 160ms 快速弹出中文 ➔ 只朗读纯中文意思（不含词性！）
  // ==========================================================================
  const SILENT_WAV_DATA_URI = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
  const CN_TTS_VOICE = 'zh-CN-XiaoyiNeural';
  const CN_TTS_BASE_RATE = '+15%';
  const CN_TTS_BASE_SPEED = 1.15;
  const CN_BLOB_CACHE_MAX = 14;
  let _audioEl = null;
  let _cnAudioEl = null;
  let _audioUnlocked = false;
  let _cnAudioUnlocked = false;
  let _audioToken = 0;
  let _activeUtt = null; // 持有当前 SpeechSynthesisUtterance 引用，防 Chrome/Safari 垃圾回收丢音
  let _lastCancelAt = 0; // 记录上次 speechSynthesis.cancel() 时间，避免同拍 speak() 触发 interrupted
  let _youdaoFailStreak = 0;
  let _youdaoCoolUntil = 0;
  let _cnCloudFailStreak = 0;
  let _cnCloudCoolUntil = 0;
  let _englishPlaying = false;
  let _enFallbackTimer = null;
  let _enSafetyDoneTimer = null;
  let _ttsDelayTimer = null;
  let _ttsRetryTimer = null;
  let _cnDelayTimer = null;
  let _cnWaitTimer = null;
  let _cnRevealTimer = null;
  let _cnSafetyDoneTimer = null;
  const _prefetchMap = new Map(); // url -> Audio (最多缓存 4 个即将刷到的英文词)
  const _cnBlobCache = new Map(); // cleanCn -> { status, blobUrl, promise, ts }

  function buildYoudaoUrl(text, accent) {
    const clean = String(text || '').replace(/\s*\([^)]*\)/g, '').trim();
    if (!clean) return '';
    const typeCode = accent === 'us' ? 2 : 1;
    return `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(clean)}&type=${typeCode}`;
  }

  function buildChineseTtsUrl(cleanCn) {
    if (!cleanCn) return '';
    return `/api/tts?voice=${encodeURIComponent(CN_TTS_VOICE)}&rate=${encodeURIComponent(CN_TTS_BASE_RATE)}&text=${encodeURIComponent(cleanCn)}`;
  }

  function computeCnPlaybackRate() {
    const raw = Number(wfState.prefs.cnRate || CN_TTS_BASE_SPEED);
    if (!isFinite(raw) || raw <= 0) return 1.0;
    const ratio = raw / CN_TTS_BASE_SPEED;
    return Math.max(0.78, Math.min(1.45, Math.round(ratio * 100) / 100));
  }

  function evictOldCnBlobsIfNeeded() {
    if (_cnBlobCache.size <= CN_BLOB_CACHE_MAX) return;
    const activeSrc = (_cnAudioEl && _cnAudioEl.src) ? _cnAudioEl.src : '';
    const keys = Array.from(_cnBlobCache.keys());
    for (let i = 0; i < keys.length && _cnBlobCache.size > CN_BLOB_CACHE_MAX; i++) {
      const k = keys[i];
      const item = _cnBlobCache.get(k);
      if (item && item.blobUrl && item.blobUrl === activeSrc) continue;
      if (item && item.blobUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        try { URL.revokeObjectURL(item.blobUrl); } catch (_) {}
      }
      _cnBlobCache.delete(k);
    }
  }

  function clearCnBlobCache() {
    try {
      if (_cnAudioEl) {
        _cnAudioEl.onplaying = null;
        _cnAudioEl.ontimeupdate = null;
        _cnAudioEl.onerror = null;
        _cnAudioEl.onended = null;
        _cnAudioEl.pause();
        _cnAudioEl.removeAttribute('src');
      }
    } catch (_) {}
    if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      _cnBlobCache.forEach((item) => {
        if (item && item.blobUrl) {
          try { URL.revokeObjectURL(item.blobUrl); } catch (_) {}
        }
      });
    }
    _cnBlobCache.clear();
  }

  function prefetchChineseTts(rawCn) {
    const cleanCn = extractCleanChineseForTts(rawCn);
    if (!cleanCn || !wfState.prefs.readCn) return null;
    if (navigator.onLine === false || Date.now() < _cnCloudCoolUntil) return null;
    if (typeof fetch !== 'function' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      return null;
    }

    const existing = _cnBlobCache.get(cleanCn);
    if (existing) {
      if (existing.status === 'ready' || existing.status === 'loading') {
        _cnBlobCache.delete(cleanCn);
        _cnBlobCache.set(cleanCn, existing);
        return existing;
      }
      if (existing.status === 'failed' && Date.now() - existing.ts < 20000) {
        return null;
      }
      _cnBlobCache.delete(cleanCn);
    }

    const url = buildChineseTtsUrl(cleanCn);
    if (!url) return null;

    const entry = {
      status: 'loading',
      blobUrl: '',
      promise: null,
      ts: Date.now()
    };
    _cnBlobCache.set(cleanCn, entry);
    evictOldCnBlobsIfNeeded();

    const ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
    let timeoutId = null;
    const fetchPromise = new Promise((resolve) => {
      let settled = false;
      const done = (okUrl) => {
        if (settled) return;
        settled = true;
        if (timeoutId) { clearTimeout(timeoutId); timeoutId = null; }
        if (okUrl) {
          entry.status = 'ready';
          entry.blobUrl = okUrl;
          entry.ts = Date.now();
          _cnCloudFailStreak = 0;
          resolve(okUrl);
        } else {
          entry.status = 'failed';
          entry.ts = Date.now();
          _cnCloudFailStreak++;
          if (_cnCloudFailStreak >= 5) {
            _cnCloudCoolUntil = Date.now() + 20000;
          }
          resolve('');
        }
      };

      timeoutId = setTimeout(() => {
        if (ctrl) { try { ctrl.abort(); } catch (_) {} }
        done('');
      }, 4200);

      const opts = { cache: 'force-cache' };
      if (ctrl) opts.signal = ctrl.signal;

      fetch(url, opts)
        .then((res) => {
          if (!res || !res.ok) throw new Error('HTTP ' + (res ? res.status : 0));
          const ct = String((res.headers && res.headers.get('content-type')) || '');
          if (ct && ct.indexOf('audio') === -1 && ct.indexOf('octet-stream') === -1) {
            throw new Error('Bad content-type: ' + ct);
          }
          return res.blob();
        })
        .then((blob) => {
          if (!blob || blob.size < 256) throw new Error('Empty audio blob');
          const bUrl = URL.createObjectURL(blob);
          done(bUrl);
        })
        .catch(() => {
          done('');
        });
    });

    entry.promise = fetchPromise;
    return entry;
  }

  function warmCnAudioElementIfReady(entry) {
    if (!entry || entry.status !== 'ready' || !entry.blobUrl) return;
    try {
      const cnEl = ensureCnAudioEl();
      if (cnEl.getAttribute('src') === SILENT_WAV_DATA_URI) return;
      if (cnEl.paused && cnEl.src !== entry.blobUrl) {
        cnEl.onplaying = null;
        cnEl.ontimeupdate = null;
        cnEl.onerror = null;
        cnEl.onended = null;
        cnEl.src = entry.blobUrl;
        cnEl.playbackRate = computeCnPlaybackRate();
        if (typeof cnEl.load === 'function') cnEl.load();
      }
    } catch (_) {}
  }

  function prefetchUpcomingAudio() {
    if (navigator.onLine === false) return;
    const accent = wfState.prefs.accent || 'uk';
    const upcoming = [SESSION.queue[1], SESSION.queue[2]].filter(Boolean);
    for (const item of upcoming) {
      if (wfState.prefs.autoAudio && Date.now() >= _youdaoCoolUntil) {
        const url = buildYoudaoUrl(item.word && item.word.en, accent);
        if (url && !_prefetchMap.has(url)) {
          try {
            const a = new Audio();
            a.preload = 'auto';
            a.src = url;
            _prefetchMap.set(url, a);
            if (_prefetchMap.size > 4) {
              const oldestKey = _prefetchMap.keys().next().value;
              _prefetchMap.delete(oldestKey);
            }
          } catch (_) {}
        }
      }
      // 提前 1~2 张卡预加载云端高清中文 MP3 到本地内存 Blob，实现切卡即播 0ms 等待！
      if (wfState.prefs.readCn && item.word && item.word.cn) {
        prefetchChineseTts(item.word.cn);
      }
    }
  }

  function ensureAudioEl() {
    if (!_audioEl) {
      _audioEl = new Audio();
      _audioEl.preload = 'auto';
    }
    return _audioEl;
  }

  function ensureCnAudioEl() {
    if (!_cnAudioEl) {
      _cnAudioEl = new Audio();
      _cnAudioEl.preload = 'auto';
    }
    return _cnAudioEl;
  }

  function unlockSingleAudioEl(el, alreadyUnlocked, onUnlockChange) {
    el.muted = false;
    if (alreadyUnlocked) return;
    onUnlockChange(true);
    const prevSrc = el.getAttribute('src');
    if (!prevSrc) {
      el.volume = 0;
      el.src = SILENT_WAV_DATA_URI;
      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          // 仅当尚未被正式音频替换时才清理静音占位，绝不误停首张单词发音！
          if (el.getAttribute('src') === SILENT_WAV_DATA_URI) {
            el.pause();
            el.removeAttribute('src');
          }
          el.volume = 1;
        }).catch(() => {
          el.volume = 1;
          onUnlockChange(false);
        });
      } else {
        el.volume = 1;
      }
    }
  }

  function unlockAudio() {
    try {
      // 在同一同步用户手势内同时解锁英文通道与中文通道两个 <audio>，确保 iPad Safari / 安卓 X5 零拦截！
      unlockSingleAudioEl(ensureAudioEl(), _audioUnlocked, (v) => { _audioUnlocked = v; });
      unlockSingleAudioEl(ensureCnAudioEl(), _cnAudioUnlocked, (v) => { _cnAudioUnlocked = v; });
      if (window.speechSynthesis) {
        if (window.speechSynthesis.paused) window.speechSynthesis.resume();
        // 预热语音列表（Safari/Chrome 首次调用 getVoices 会触发加载）
        window.speechSynthesis.getVoices();
      }
    } catch (_) {}
  }

  function cancelSpeechSafely() {
    try {
      if (window.speechSynthesis && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
        window.speechSynthesis.cancel();
        _lastCancelAt = Date.now();
      }
    } catch (_) {}
    _activeUtt = null;
  }

  function stopAllAudio() {
    _audioToken++;
    _englishPlaying = false;
    if (_enFallbackTimer) { clearTimeout(_enFallbackTimer); _enFallbackTimer = null; }
    if (_enSafetyDoneTimer) { clearTimeout(_enSafetyDoneTimer); _enSafetyDoneTimer = null; }
    if (_ttsDelayTimer) { clearTimeout(_ttsDelayTimer); _ttsDelayTimer = null; }
    if (_ttsRetryTimer) { clearTimeout(_ttsRetryTimer); _ttsRetryTimer = null; }
    if (_cnDelayTimer) { clearTimeout(_cnDelayTimer); _cnDelayTimer = null; }
    if (_cnWaitTimer) { clearTimeout(_cnWaitTimer); _cnWaitTimer = null; }
    if (_cnRevealTimer) { clearTimeout(_cnRevealTimer); _cnRevealTimer = null; }
    if (_cnSafetyDoneTimer) { clearTimeout(_cnSafetyDoneTimer); _cnSafetyDoneTimer = null; }
    try {
      if (_audioEl) {
        _audioEl.onplaying = null;
        _audioEl.ontimeupdate = null;
        _audioEl.onerror = null;
        _audioEl.onended = null;
        _audioEl.pause();
      }
    } catch (_) {}
    try {
      if (_cnAudioEl) {
        _cnAudioEl.onplaying = null;
        _cnAudioEl.ontimeupdate = null;
        _cnAudioEl.onerror = null;
        _cnAudioEl.onended = null;
        _cnAudioEl.pause();
      }
    } catch (_) {}
    cancelSpeechSafely();
  }

  function speakWebSpeech(text, lang, rate, token, onDone, retryCount = 0, onStartReveal = null) {
    let called = false;
    let revealed = false;
    const isZh = lang.startsWith('zh');
    const fireReveal = () => {
      if (revealed || token !== _audioToken) return;
      revealed = true;
      if (_cnRevealTimer) { clearTimeout(_cnRevealTimer); _cnRevealTimer = null; }
      if (typeof onStartReveal === 'function') onStartReveal();
    };
    const clearMySafety = () => {
      if (isZh && _cnSafetyDoneTimer) { clearTimeout(_cnSafetyDoneTimer); _cnSafetyDoneTimer = null; }
      if (isZh && _cnRevealTimer) { clearTimeout(_cnRevealTimer); _cnRevealTimer = null; }
      if (!isZh && _enSafetyDoneTimer) { clearTimeout(_enSafetyDoneTimer); _enSafetyDoneTimer = null; }
    };
    const finish = () => {
      if (called) return;
      called = true;
      fireReveal();
      clearMySafety();
      if (_activeUtt && _activeUtt._wfToken === token) _activeUtt = null;
      if (token === _audioToken && typeof onDone === 'function') onDone();
    };
    try {
      if (!window.speechSynthesis || !text) { finish(); return; }
      // 仅当确实有残留朗读时才 cancel，且给 Chrome/Safari 留出 75ms 队列清空窗口，彻底杜绝 cancel+speak 同拍吞音！
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        cancelSpeechSafely();
      }
      const sinceCancel = Date.now() - _lastCancelAt;
      const settleMs = sinceCancel < 75 ? (75 - sinceCancel) : 0;

      const doSpeak = () => {
        if (called || token !== _audioToken) return;
        try {
          if (window.speechSynthesis.paused) window.speechSynthesis.resume();
          const utt = new SpeechSynthesisUtterance(text);
          utt._wfToken = token;
          utt.lang = lang;
          utt.rate = rate;
          if (typeof window.pickBestSpeechVoice === 'function') {
            const picked = window.pickBestSpeechVoice(lang);
            try { if (picked) utt.voice = picked; } catch (_) {}
          } else {
            const voices = window.speechSynthesis.getVoices() || [];
            if (isZh) {
              const picked = voices.find(v => /zh[-_]?CN/i.test(v.lang) && /Tingting|Ting-Ting|Xiaoxiao|Yunxi|Google|Sinji|Meijia|Lili/i.test(v.name))
                || voices.find(v => /zh[-_]?CN/i.test(v.lang))
                || voices.find(v => /^zh/i.test(v.lang));
              try { if (picked) utt.voice = picked; } catch (_) {}
            } else {
              const prefix = lang === 'en-US' ? 'en-US' : 'en-GB';
              const picked = voices.find(v => v.lang === prefix && /Daniel|Serena|Samantha|Alex|Karen|Google|Microsoft/i.test(v.name))
                || voices.find(v => v.lang && v.lang.startsWith(prefix))
                || voices.find(v => v.lang && v.lang.startsWith('en'));
              try { if (picked) utt.voice = picked; } catch (_) {}
            }
          }
          let hasStarted = false;
          utt.onstart = () => {
            hasStarted = true;
            fireReveal();
          };
          utt.onend = finish;
          utt.onerror = () => {
            if (called || token !== _audioToken) return;
            // 若还没发出任何声音就被浏览器瞬时中断（interrupted/canceled/synthesis-failed），120ms 后自动重试一次，不直接跳中文！
            if (!hasStarted && retryCount < 1) {
              called = true;
              clearMySafety();
              _ttsRetryTimer = setTimeout(() => {
                if (token !== _audioToken) return;
                speakWebSpeech(text, lang, rate, token, onDone, retryCount + 1, onStartReveal);
              }, 120);
              return;
            }
            finish();
          };
          _activeUtt = utt;
          if (isZh && typeof onStartReveal === 'function') {
            // 兜底：若个别内核不派发 onstart，220ms 后依然保证显示中文释义
            _cnRevealTimer = setTimeout(fireReveal, 220);
          }
          window.speechSynthesis.speak(utt);
          const maxWait = isZh
            ? Math.min(3400, Math.max(1200, text.length * 250))
            : Math.min(3000, Math.max(1150, text.length * 165));
          const tId = setTimeout(finish, maxWait);
          if (isZh) _cnSafetyDoneTimer = tId;
          else _enSafetyDoneTimer = tId;
        } catch (_) {
          finish();
        }
      };

      if (settleMs > 0) {
        _ttsDelayTimer = setTimeout(doSpeak, settleMs);
      } else {
        doSpeak();
      }
    } catch (_) {
      finish();
    }
  }

  function playEnglishOnce(text, accent, token, onDone, onTailReady = null) {
    const clean = String(text || '').replace(/\s*\([^)]*\)/g, '').trim();
    if (!clean) { if (onDone) onDone(); return; }
    let finished = false;
    let tailFired = false;
    _englishPlaying = true;
    const fireTail = () => {
      if (tailFired || token !== _audioToken) return;
      tailFired = true;
      if (typeof onTailReady === 'function') onTailReady();
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      _englishPlaying = false;
      if (_enFallbackTimer) { clearTimeout(_enFallbackTimer); _enFallbackTimer = null; }
      if (_enSafetyDoneTimer) { clearTimeout(_enSafetyDoneTimer); _enSafetyDoneTimer = null; }
      if (token === _audioToken) {
        fireTail();
        if (typeof onDone === 'function') onDone();
      }
    };
    const lang = accent === 'us' ? 'en-US' : 'en-GB';
    const url = buildYoudaoUrl(clean, accent);

    // 若在线且有道未进入限流冷却期，优先播自然原音（超时 2400ms + 提前预加载）
    if (url && navigator.onLine !== false && Date.now() >= _youdaoCoolUntil) {
      try {
        const el = ensureAudioEl();
        let started = false;
        let fellBack = false;
        const markStarted = () => {
          if (started || fellBack || finished || token !== _audioToken) return;
          started = true;
          _youdaoFailStreak = 0;
          if (_enFallbackTimer) { clearTimeout(_enFallbackTimer); _enFallbackTimer = null; }
          const estMs = (isFinite(el.duration) && el.duration > 0)
            ? Math.min(4800, Math.max(1600, Math.round(el.duration * 1000) + 650))
            : 2900;
          _enSafetyDoneTimer = setTimeout(finish, estMs);
        };
        const doFallback = (countAsFail = true) => {
          if (started || fellBack || finished || token !== _audioToken) return;
          fellBack = true;
          if (_enFallbackTimer) { clearTimeout(_enFallbackTimer); _enFallbackTimer = null; }
          if (countAsFail) {
            _youdaoFailStreak++;
            if (_youdaoFailStreak >= 5) _youdaoCoolUntil = Date.now() + 15000;
          }
          try {
            el.onplaying = el.ontimeupdate = el.onerror = el.onended = null;
            el.pause();
          } catch (_) {}
          speakWebSpeech(clean, lang, 0.96, token, finish, 0);
        };

        // 先清旧监听再换 src，避免上一张的 pause/abort 误触本张的 onerror！
        el.onplaying = null;
        el.ontimeupdate = null;
        el.onerror = null;
        el.onended = null;
        el.pause();
        el.volume = 1;
        el.muted = false;

        el.onplaying = markStarted;
        el.ontimeupdate = () => {
          if (el.currentTime > 0) markStarted();
          // 英文 MP3 末尾常带 ~80-120ms 静音尾音：在剩余 <=90ms 且已播满 0.35s 时无缝衔接中文，消除空档！
          if (started && !tailFired && isFinite(el.duration) && el.duration > 0.45 && el.currentTime >= 0.35 && (el.duration - el.currentTime) <= 0.09) {
            fireTail();
          }
        };
        el.onended = finish;
        el.onerror = () => doFallback(true);
        _enFallbackTimer = setTimeout(() => doFallback(true), 2400);
        el.src = url;
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          p.catch((err) => {
            if (token !== _audioToken) return;
            // AbortError 多因快速切卡引起，不计入有道限流失败
            const isAbort = err && err.name === 'AbortError';
            doFallback(!isAbort);
          });
        }
        return;
      } catch (_) {}
    }
    speakWebSpeech(clean, lang, 0.96, token, finish, 0);
  }

  function playChineseBlobUrl(blobUrl, cleanCn, token, onDone, onStartReveal) {
    let finished = false;
    let revealed = false;
    const fireReveal = () => {
      if (revealed || token !== _audioToken) return;
      revealed = true;
      if (_cnRevealTimer) { clearTimeout(_cnRevealTimer); _cnRevealTimer = null; }
      if (typeof onStartReveal === 'function') onStartReveal();
    };
    const clearTimers = () => {
      if (_cnRevealTimer) { clearTimeout(_cnRevealTimer); _cnRevealTimer = null; }
      if (_cnSafetyDoneTimer) { clearTimeout(_cnSafetyDoneTimer); _cnSafetyDoneTimer = null; }
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      fireReveal();
      clearTimers();
      if (token === _audioToken && typeof onDone === 'function') onDone();
    };
    const fallbackLocal = () => {
      if (finished || token !== _audioToken) return;
      finished = true;
      clearTimers();
      try {
        if (_cnAudioEl) {
          _cnAudioEl.onplaying = null;
          _cnAudioEl.ontimeupdate = null;
          _cnAudioEl.onerror = null;
          _cnAudioEl.onended = null;
          _cnAudioEl.pause();
        }
      } catch (_) {}
      speakWebSpeech(cleanCn, 'zh-CN', Number(wfState.prefs.cnRate || CN_TTS_BASE_SPEED), token, onDone, 0, revealed ? null : onStartReveal);
    };

    try {
      const cnEl = ensureCnAudioEl();
      cnEl.onplaying = null;
      cnEl.ontimeupdate = null;
      cnEl.onerror = null;
      cnEl.onended = null;
      cnEl.pause();
      cnEl.volume = 1;
      cnEl.muted = false;
      const rate = computeCnPlaybackRate();
      cnEl.playbackRate = rate;

      let started = false;
      const markStarted = () => {
        if (started || finished || token !== _audioToken) return;
        started = true;
        // 0ms 音画锁步：云端高清中文开声同一帧亮出中文释义！
        fireReveal();
        const estMs = (isFinite(cnEl.duration) && cnEl.duration > 0)
          ? Math.min(5000, Math.max(900, Math.round((cnEl.duration / rate) * 1000) + 550))
          : Math.min(4000, Math.max(1200, cleanCn.length * 240));
        if (_cnSafetyDoneTimer) clearTimeout(_cnSafetyDoneTimer);
        _cnSafetyDoneTimer = setTimeout(finish, estMs);
      };

      cnEl.onplaying = markStarted;
      cnEl.ontimeupdate = () => { if (cnEl.currentTime > 0) markStarted(); };
      cnEl.onended = finish;
      cnEl.onerror = fallbackLocal;

      // 80ms 视觉保险丝：即使音频解码慢了半拍，中文文字也绝不卡顿，80ms 内必出！
      if (typeof onStartReveal === 'function') {
        _cnRevealTimer = setTimeout(fireReveal, 80);
      }
      _cnSafetyDoneTimer = setTimeout(fallbackLocal, 1400);

      if (cnEl.src !== blobUrl) {
        cnEl.src = blobUrl;
      } else {
        try { cnEl.currentTime = 0; } catch (_) {}
      }
      cnEl.playbackRate = rate;
      const p = cnEl.play();
      if (p && typeof p.catch === 'function') {
        p.catch((err) => {
          if (token !== _audioToken || finished) return;
          if (err && err.name === 'AbortError') return;
          fallbackLocal();
        });
      }
    } catch (_) {
      fallbackLocal();
    }
  }

  function playChineseMeaningOnly(rawCn, token, onDone, onStartReveal = null) {
    const cleanCn = extractCleanChineseForTts(rawCn);
    if (!cleanCn || !wfState.prefs.readCn) {
      if (token === _audioToken) {
        if (typeof onStartReveal === 'function') onStartReveal();
        if (typeof onDone === 'function') onDone();
      }
      return;
    }

    const entry = prefetchChineseTts(rawCn);
    // 路径 1（95%+ 场景）：中文 MP3 已提前下到内存 Blob，0ms 瞬发并和中文亮屏严格锁步！
    if (entry && entry.status === 'ready' && entry.blobUrl) {
      playChineseBlobUrl(entry.blobUrl, cleanCn, token, onDone, onStartReveal);
      return;
    }

    // 路径 2（首张卡冷启动仍在下载中）：最多宽限 550ms；到位立刻播云端高清，超时自动切本地语音不卡顿
    if (entry && entry.status === 'loading' && entry.promise) {
      let decided = false;
      const decide = (blobUrl) => {
        if (decided || token !== _audioToken) return;
        decided = true;
        if (_cnWaitTimer) { clearTimeout(_cnWaitTimer); _cnWaitTimer = null; }
        if (blobUrl) {
          playChineseBlobUrl(blobUrl, cleanCn, token, onDone, onStartReveal);
        } else {
          speakWebSpeech(cleanCn, 'zh-CN', Number(wfState.prefs.cnRate || CN_TTS_BASE_SPEED), token, onDone, 0, onStartReveal);
        }
      };
      _cnWaitTimer = setTimeout(() => decide(''), 550);
      entry.promise.then((bUrl) => decide(bUrl));
      return;
    }

    // 路径 3（离线 / 云端暂不可用）：无缝回退方案 A（本地中文引擎 + onstart 音画同步）
    speakWebSpeech(cleanCn, 'zh-CN', Number(wfState.prefs.cnRate || CN_TTS_BASE_SPEED), token, onDone, 0, onStartReveal);
  }

  // 完整单卡朗读流程：英文起播瞬间即并行预加载本卡中文 MP3 ➔ 英文收尾 0ms 无缝接云端中文 + 同步亮出中文释义
  function runCardAudioSequence(word, onReveal, onSequenceDone) {
    stopAllAudio();
    const myToken = _audioToken;

    // 关键：在英文起播的同一毫秒立即启动当前卡中文 MP3 预拉取（若已在缓存中则提前挂载到 _cnAudioEl 预解码！）
    let cnEntry = null;
    if (wfState.prefs.readCn && word && word.cn) {
      cnEntry = prefetchChineseTts(word.cn);
      if (cnEntry && cnEntry.status === 'ready') {
        warmCnAudioElementIfReady(cnEntry);
      } else if (cnEntry && cnEntry.promise) {
        cnEntry.promise.then((bUrl) => {
          if (bUrl && myToken === _audioToken && _englishPlaying) {
            warmCnAudioElementIfReady(cnEntry);
          }
        });
      }
    }

    let afterTriggered = false;
    const afterEnglish = () => {
      if (afterTriggered || myToken !== _audioToken || !SESSION.active) return;
      afterTriggered = true;
      if (wfState.prefs.readCn) {
        // 取消 160ms 硬编码死等，直接进入 0ms 音画同步播中文！
        playChineseMeaningOnly(word.cn, myToken, () => {
          if (myToken === _audioToken && typeof onSequenceDone === 'function') onSequenceDone();
        }, onReveal);
      } else {
        // 仅看词不读中文时保留 60ms 呼吸感再亮出释义
        _cnDelayTimer = setTimeout(() => {
          if (myToken !== _audioToken || !SESSION.active) return;
          if (typeof onReveal === 'function') onReveal();
          if (typeof onSequenceDone === 'function') onSequenceDone();
        }, 60);
      }
    };

    if (wfState.prefs.autoAudio) {
      playEnglishOnce(word.en, wfState.prefs.accent || 'uk', myToken, afterEnglish, afterEnglish);
    } else {
      // 关闭英文朗读时，260ms 后亮出中文并按开关朗读
      _cnDelayTimer = setTimeout(() => {
        if (myToken !== _audioToken || !SESSION.active) return;
        playChineseMeaningOnly(word.cn, myToken, () => {
          if (myToken === _audioToken && typeof onSequenceDone === 'function') onSequenceDone();
        }, onReveal);
      }, 260);
    }
  }

  // ==========================================================================
  // 🧠 运行时沉浸会话状态（抖音式上下无限流 + 艾宾浩斯记忆曲线）
  // ==========================================================================
  const SESSION = {
    active: false,
    bookId: 'zhongkao',
    bookName: '中考考纲 + 高中高频',
    deck: [],
    onlyReviewUnknown: false,
    queue: [],
    streamList: [],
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
    cut: 0,
    seen: 0,
    uniqIds: new Set(),
    historyStack: [], // 用于「下滑 / ↑ 回看上一张」与「Z 撤回」
    savedScrollY: 0,
    historyGuarded: false,
    autoNextTimer: null,
    lockToastTimer: null,
    lastWheelAt: 0,
    lastTapAt: 0,
    singleTapTimer: null
  };

  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function buildQueueForBook(bookId, deck, onlyReviewUnknown) {
    const todayNum = getDayNum();
    const tierSet = new Set(wfState.prefs.tiers);
    const incPh = bookId === 'zhongkao' && Boolean(wfState.prefs.includePhrases);
    const sortMode = wfState.prefs.sort || 'freq';

    // 过滤：已斩掉的永远跳过；已标「会了」且未到记忆曲线复习日的自动跳过（书越读越薄！）
    const rawPool = deck.filter(w => {
      if (w.p && !incPh) return false;
      if (!w.p && !tierSet.has(w.t)) return false;
      const c = wfState.cards[w.id];
      if (c && c.cut) return false;
      if (onlyReviewUnknown) {
        return Boolean(c && Number(c.lv || 0) === 0 && (c.s || c.seen || c.no));
      }
      // 记忆曲线：已会且尚未到期的暂时隐藏，到期自动浮出！
      if (c && Number(c.lv || 0) >= 1 && Number(c.due || 0) > todayNum) {
        return false;
      }
      return true;
    });

    // 若所选梯队全部都已标会且未到期，退回包含未斩全部词方便继续通读
    const pool = rawPool.length ? rawPool : deck.filter(w => {
      if (w.p && !incPh) return false;
      if (!w.p && !tierSet.has(w.t)) return false;
      const c = wfState.cards[w.id];
      return !(c && c.cut);
    });
    if (!pool.length) return { stream: [], startIdx: 0, queue: [] };

    let stream = pool.slice();
    let startIdx = 0;

    if (sortMode === 'random') {
      stream = shuffleArray(pool);
    } else if (sortMode === 'unseen') {
      stream.sort((a, b) => {
        const ca = wfState.cards[a.id] || {};
        const cb = wfState.cards[b.id] || {};
        const sa = Number(ca.s || ca.seen || 0) + Number(ca.ok || 0);
        const sb = Number(cb.s || cb.seen || 0) + Number(cb.ok || 0);
        return (sa - sb) || (a.r - b.r);
      });
    } else {
      stream.sort((a, b) => a.r - b.r);
      const savedCursor = wfState.bookCursors[bookId];
      if (savedCursor && !onlyReviewUnknown) {
        // 如果断点词刚被标会跳过，则定位到考频紧随其后的下一个词！
        const exact = stream.findIndex(w => w.id === savedCursor);
        if (exact >= 0) {
          startIdx = exact;
        } else {
          const orig = deck.find(w => w.id === savedCursor);
          if (orig) {
            const nextPos = stream.findIndex(w => w.r >= orig.r);
            startIdx = nextPos >= 0 ? nextPos : 0;
          }
        }
      }
    }

    // 记忆曲线到期复习词优先混入前部（最多 20 个，不打断翻新词节奏）
    const dueWords = [];
    const dueIds = new Set();
    if (!onlyReviewUnknown && sortMode === 'freq') {
      for (const w of stream) {
        const c = wfState.cards[w.id];
        if (c && !c.cut && Number(c.lv || 0) >= 1 && Number(c.due || 0) > 0 && Number(c.due) <= todayNum) {
          dueWords.push(w);
        }
      }
      dueWords.sort((a, b) => Number((wfState.cards[a.id] || {}).due || 0) - Number((wfState.cards[b.id] || {}).due || 0));
      dueWords.slice(0, 20).forEach(w => dueIds.add(w.id));
    }

    const queue = [];
    dueWords.slice(0, 20).forEach(w => queue.push({ word: w, tag: 'due', isStream: false }));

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
    const todayNum = getDayNum();
    const alive = SESSION.streamList.filter(w => {
      const c = wfState.cards[w.id];
      if (!c) return true;
      if (c.cut) return false;
      if (Number(c.lv || 0) >= 1 && Number(c.due || 0) > todayNum && SESSION.streamList.length > 5) return false;
      return true;
    });
    if (!alive.length) return;
    if (SESSION.streamList.length !== alive.length) {
      SESSION.streamList = alive;
      SESSION.streamIdx = SESSION.streamIdx % alive.length;
    }
    while (SESSION.queue.length < 18) {
      const prev = SESSION.streamIdx;
      const w = SESSION.streamList[SESSION.streamIdx % SESSION.streamList.length];
      SESSION.streamIdx = (SESSION.streamIdx + 1) % SESSION.streamList.length;
      if (SESSION.streamIdx === 0 && prev > 0 && !SESSION.onlyReviewUnknown && wfState.prefs.sort === 'freq') {
        wfState.bookRounds[SESSION.bookId] = (wfState.bookRounds[SESSION.bookId] || 1) + 1;
      }
      const last = SESSION.queue[SESSION.queue.length - 1];
      if (last && last.word.id === w.id && SESSION.streamList.length > 1) continue;
      SESSION.queue.push({ word: w, tag: 'stream', isStream: true });
    }
  }

  function clearAutoNextTimer() {
    if (SESSION.autoNextTimer) {
      clearTimeout(SESSION.autoNextTimer);
      SESSION.autoNextTimer = null;
    }
    const bar = document.getElementById('wfAutoProgressFill');
    if (bar) {
      bar.style.transition = 'none';
      bar.style.width = '0%';
    }
  }

  function scheduleAutoAdvanceIfEnabled() {
    clearAutoNextTimer();
    if (!SESSION.active || wfState.prefs.mode !== 'auto' || SESSION.paused || SESSION.exitSummaryOpen || SESSION.settingsOpen || SESSION.animating) {
      return;
    }
    const ms = Math.round(Math.max(0.25, Number(wfState.prefs.dwellSec || 0.55)) * 1000);
    const bar = document.getElementById('wfAutoProgressFill');
    if (bar) {
      bar.style.transition = 'none';
      bar.style.width = '0%';
      void bar.offsetWidth;
      bar.style.transition = `width ${ms}ms linear`;
      bar.style.width = '100%';
    }
    SESSION.autoNextTimer = setTimeout(() => {
      if (!SESSION.active || wfState.prefs.mode !== 'auto' || SESSION.paused || SESSION.exitSummaryOpen || SESSION.settingsOpen) return;
      triggerTransition('seen');
    }, ms);
  }

  // ==========================================================================
  // 🔒 真·沉浸式全屏锁死（禁滚、拦返回键、禁 Esc 退出）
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
        if (history.state && history.state.zxWordFlowGuard) history.back();
      } catch (_) {}
    }
  }

  function showStageToast(msg) {
    const el = document.getElementById('wfStageToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (SESSION.lockToastTimer) clearTimeout(SESSION.lockToastTimer);
    SESSION.lockToastTimer = setTimeout(() => el.classList.remove('show'), 1600);
  }

  window.addEventListener('popstate', (e) => {
    if (!SESSION.active) return;
    e.stopImmediatePropagation();
    try {
      history.pushState({ zxWordFlowGuard: true, ts: Date.now() }, '', window.location.href);
    } catch (_) {}
    showStageToast('🔒 沉浸刷词已锁定，请点击左上角「退出」结束');
  }, true);

  // 键盘快捷键：
  //   ↓ / 空格 = 自然刷下一张（不会的就这么顺滑刷！）
  //   ↑ = 回看上一张
  //   ← / → / Enter = 标记「✓ 会了」（左右按键均标会，符合用户习惯）
  //   X = 彻底斩掉（永久跳过） | E = 展开例句/英解 | R = 重读 | Z / Backspace = 撤回
  window.addEventListener('keydown', (e) => {
    if (!SESSION.active) return;
    const k = e.key;
    if (k === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (SESSION.settingsOpen) {
        SESSION.settingsOpen = false;
        renderStageOverlays();
        scheduleAutoAdvanceIfEnabled();
      } else if (!SESSION.exitSummaryOpen) {
        showStageToast('🔒 请点击左上角「退出」结束本次刷词');
      }
      return;
    }
    if (SESSION.exitSummaryOpen || SESSION.settingsOpen) return;

    if (k === 'ArrowDown' || k === ' ' || k === 'Spacebar') {
      e.preventDefault();
      triggerTransition('seen');
    } else if (k === 'ArrowUp') {
      e.preventDefault();
      goBackPreviousCard(false);
    } else if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'Enter') {
      e.preventDefault();
      triggerMarkKnownWithBurst();
    } else if (k === 'x' || k === 'X') {
      e.preventDefault();
      triggerTransition('cut');
    } else if (k === 'e' || k === 'E') {
      e.preventDefault();
      toggleExampleBox();
    } else if (k === 'r' || k === 'R') {
      e.preventDefault();
      replayCurrentCardFull();
    } else if (k === 'z' || k === 'Z' || k === 'Backspace') {
      e.preventDefault();
      goBackPreviousCard(true);
    } else if (k === 'p' || k === 'P') {
      e.preventDefault();
      toggleAutoPause();
    }
  }, true);

  // ==========================================================================
  // 🎯 单卡交互动作（自然刷过 / 双击·左右键标会 / 斩掉 / 回看撤回 / 展开例句）
  // ==========================================================================
  function revealMeaningNow() {
    if (SESSION.revealed) return;
    SESSION.revealed = true;
    const mz = document.getElementById('wfMeaningZone');
    if (mz) mz.classList.add('is-revealed');
  }

  function replayCurrentCardFull() {
    const cur = SESSION.queue[0];
    if (!cur) return;
    if (!_audioUnlocked || !_cnAudioUnlocked) unlockAudio();
    clearAutoNextTimer();
    const spk = document.getElementById('wfSpeakerBtn');
    if (spk) { spk.classList.remove('pulse'); void spk.offsetWidth; spk.classList.add('pulse'); }
    runCardAudioSequence(cur.word, revealMeaningNow, scheduleAutoAdvanceIfEnabled);
  }

  function toggleExampleBox() {
    if (!SESSION.active || SESSION.animating) return;
    revealMeaningNow();
    SESSION.showExample = !SESSION.showExample;
    const box = document.getElementById('wfExampleBox');
    if (box) box.classList.toggle('is-open', SESSION.showExample);
  }

  function toggleAutoPause() {
    if (wfState.prefs.mode !== 'auto') return;
    SESSION.paused = !SESSION.paused;
    const btn = document.getElementById('wfPausePill');
    if (btn) btn.textContent = SESSION.paused ? '▶ 继续' : '⏸ 暂停';
    if (SESSION.paused) {
      clearAutoNextTimer();
      stopAllAudio();
      showStageToast('⏸ 自动刷词已暂停');
    } else {
      scheduleAutoAdvanceIfEnabled();
    }
  }

  // 双击 / ← / → 标「✓ 会了」：弹出治愈绿勾轻弹徽章后丝滑切下一张！
  function triggerMarkKnownWithBurst() {
    if (!SESSION.active || SESSION.animating || !SESSION.queue.length) return;
    const burst = document.getElementById('wfKnownBurst');
    if (burst) {
      burst.classList.remove('pop');
      void burst.offsetWidth;
      burst.classList.add('pop');
    }
    triggerTransition('ok', 140);
  }

  function triggerTransition(action, preDelayMs = 0) {
    if (!SESSION.active || SESSION.animating || !SESSION.queue.length) return;
    clearAutoNextTimer();
    stopAllAudio();
    SESSION.animating = true;

    const runFly = () => {
      const cardEl = document.getElementById('wfActiveCard');
      const nextEl = document.getElementById('wfNextCard');
      if (!cardEl) {
        SESSION.animating = false;
        commitCard(action);
        return;
      }

      const stamp = document.getElementById('wfDragStamp');
      if (stamp) {
        if (action === 'ok') {
          stamp.className = 'wf-drag-stamp is-ok show';
          stamp.textContent = '✓ 会了';
        } else if (action === 'cut') {
          stamp.className = 'wf-drag-stamp is-cut show';
          stamp.textContent = '⚡ 已斩掉';
        }
      }

      cardEl.style.transition = 'transform 0.21s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.19s ease';
      if (action === 'ok') {
        cardEl.style.transform = 'translate3d(0, -108%, 0) scale(0.96)';
        cardEl.style.opacity = '0';
      } else if (action === 'cut') {
        cardEl.style.transform = 'translate3d(115%, -32%, 0) rotate(14deg)';
        cardEl.style.opacity = '0';
      } else {
        // 自然刷下一张（抖音式丝滑向上翻走！）
        cardEl.style.transform = 'translate3d(0, -112%, 0)';
        cardEl.style.opacity = '0';
      }

      if (nextEl) {
        nextEl.style.transition = 'transform 0.21s ease, opacity 0.21s ease';
        nextEl.style.transform = 'scale(1) translateY(0)';
        nextEl.style.opacity = '1';
      }

      setTimeout(() => {
        SESSION.animating = false;
        commitCard(action);
      }, 195);
    };

    if (preDelayMs > 0) setTimeout(runFly, preDelayMs);
    else runFly();
  }

  function commitCard(action) {
    const entry = SESSION.queue.shift();
    if (!entry) return;
    const w = entry.word;
    const todayStr = getTodayStr();
    const todayNum = getDayNum();

    const prevCardSnap = wfState.cards[w.id] ? Object.assign({}, wfState.cards[w.id]) : null;
    const prevCursor = wfState.bookCursors[SESSION.bookId] || '';
    const prevRound = wfState.bookRounds[SESSION.bookId] || 1;
    const hadUniq = SESSION.uniqIds.has(w.id);

    if (!wfState.daily[todayStr]) {
      wfState.daily[todayStr] = { total: 0, ok: 0, cut: 0, seen: 0, dur: 0 };
    }
    const dRec = wfState.daily[todayStr];

    const c = wfState.cards[w.id]
      ? Object.assign({}, wfState.cards[w.id])
      : { lv: 0, ok: 0, s: 0, due: 0, cut: 0 };

    if (action === 'ok') {
      c.ok = Number(c.ok || 0) + 1;
      c.lv = Math.min(SRS_INTERVALS.length, Number(c.lv || 0) + 1);
      c.due = todayNum + SRS_INTERVALS[c.lv - 1];
      c.cut = 0;
      SESSION.ok++;
      dRec.ok = Number(dRec.ok || 0) + 1;
      // 同步移除队列里可能存在的同词副本
      SESSION.queue = SESSION.queue.filter(it => it.word.id !== w.id);
    } else if (action === 'cut') {
      c.cut = 1;
      c.lv = SRS_INTERVALS.length;
      c.due = 0;
      SESSION.cut++;
      dRec.cut = Number(dRec.cut || 0) + 1;
      SESSION.queue = SESSION.queue.filter(it => it.word.id !== w.id);
    } else {
      // 'seen': 自然刷过（不会/还没把握的词就这么轻松刷过，保留 lv=0 继续高频复见）
      c.s = Number(c.s || c.seen || 0) + 1;
      delete c.seen;
      if (entry.tag === 'due') {
        // 到期复习词没标「会了」直接刷过 -> 熟练度温和回落到 0，明天继续见
        c.lv = 0;
        c.due = todayNum + 1;
      }
      SESSION.seen++;
      dRec.seen = Number(dRec.seen || 0) + 1;
    }

    wfState.cards[w.id] = c;
    SESSION.total++;
    dRec.total = Number(dRec.total || 0) + 1;
    wfState.totalAllTime = Number(wfState.totalAllTime || 0) + 1;
    SESSION.uniqIds.add(w.id);

    refillQueueIfNeeded();
    const nextStream = SESSION.queue.find(it => it.isStream);
    if (!SESSION.onlyReviewUnknown && wfState.prefs.sort === 'freq' && nextStream) {
      wfState.bookCursors[SESSION.bookId] = nextStream.word.id;
    }

    SESSION.historyStack.push({
      entry,
      action,
      prevCardSnap,
      prevCursor,
      prevRound,
      hadUniq,
      todayStr
    });
    if (SESSION.historyStack.length > MAX_HISTORY_BACK) SESSION.historyStack.shift();

    saveState();

    SESSION.revealed = false;
    SESSION.showExample = false;
    renderCurrentCard(true);
  }

  // 下滑 / ↑ / Z：丝滑回看上一张并回滚上一张状态（避免重复虚增计数，也可撤回误标会/误斩）
  function goBackPreviousCard(isExplicitUndo) {
    if (!SESSION.active || SESSION.animating || !SESSION.historyStack.length) {
      showStageToast('已经是本次第一张词卡啦');
      return;
    }
    clearAutoNextTimer();
    stopAllAudio();
    const snap = SESSION.historyStack.pop();
    const w = snap.entry.word;

    if (snap.prevCardSnap) wfState.cards[w.id] = snap.prevCardSnap;
    else delete wfState.cards[w.id];

    wfState.bookCursors[SESSION.bookId] = snap.prevCursor;
    wfState.bookRounds[SESSION.bookId] = snap.prevRound;
    if (!snap.hadUniq) SESSION.uniqIds.delete(w.id);

    SESSION.total = Math.max(0, SESSION.total - 1);
    wfState.totalAllTime = Math.max(0, Number(wfState.totalAllTime || 0) - 1);
    const dRec = wfState.daily[snap.todayStr];
    if (dRec) dRec.total = Math.max(0, Number(dRec.total || 0) - 1);

    if (snap.action === 'ok') {
      SESSION.ok = Math.max(0, SESSION.ok - 1);
      if (dRec) dRec.ok = Math.max(0, Number(dRec.ok || 0) - 1);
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
    renderCurrentCard(true, 'fromTop');
    if (isExplicitUndo || snap.action === 'ok' || snap.action === 'cut') {
      showStageToast(`↺ 已撤回上一张：${w.en}`);
    }
  }

  // ==========================================================================
  // 👆 抖音式上下滑动 + 双击标「✓ 会了」手势引擎
  // ==========================================================================
  function bindCardGestures(cardEl) {
    if (!cardEl) return;
    let dragging = false;
    let startedOnBtn = null;
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let dx = 0;
    let dy = 0;
    let moved = false;

    const stamp = document.getElementById('wfDragStamp');
    const nextEl = document.getElementById('wfNextCard');

    const resetVisual = () => {
      cardEl.style.transition = 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)';
      cardEl.style.transform = 'translate3d(0,0,0)';
      if (stamp) { stamp.className = 'wf-drag-stamp'; stamp.style.opacity = '0'; }
      if (nextEl) {
        nextEl.style.transition = 'transform 0.22s ease, opacity 0.22s ease';
        nextEl.style.transform = 'scale(0.95) translateY(14px)';
        nextEl.style.opacity = '0.62';
      }
    };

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

      // 以竖向抖音滑为主（轻微跟手水平阻尼）
      const absY = Math.abs(dy);
      const absX = Math.abs(dx);
      if (absY >= absX) {
        cardEl.style.transform = `translate3d(${(dx * 0.14).toFixed(1)}px, ${dy}px, 0)`;
        if (dy < 0 && nextEl) {
          const p = Math.min(1, absY / 130);
          nextEl.style.transform = `scale(${(0.95 + 0.05 * p).toFixed(3)}) translateY(${(14 * (1 - p)).toFixed(1)}px)`;
          nextEl.style.opacity = (0.62 + 0.38 * p).toFixed(2);
        }
        if (stamp) {
          if (dy < -36) {
            stamp.className = 'wf-drag-stamp is-next-hint';
            stamp.textContent = '↑ 下一张';
            stamp.style.opacity = Math.min(1, (absY - 30) / 65).toFixed(2);
          } else if (dy > 36) {
            stamp.className = 'wf-drag-stamp is-prev-hint';
            stamp.textContent = '↓ 上一张';
            stamp.style.opacity = Math.min(1, (absY - 30) / 65).toFixed(2);
          } else {
            stamp.style.opacity = '0';
          }
        }
      } else {
        // 兼容习惯性左右轻滑：直接标「✓ 会了」（与电脑 ←/→ 一致！）
        const rot = Math.max(-14, Math.min(14, dx * 0.04));
        cardEl.style.transform = `translate3d(${dx}px, ${(dy * 0.25).toFixed(1)}px, 0) rotate(${rot}deg)`;
        if (stamp && absX > 32) {
          stamp.className = 'wf-drag-stamp is-ok';
          stamp.textContent = '✓ 会了';
          stamp.style.opacity = Math.min(1, (absX - 28) / 65).toFixed(2);
        }
      }
    });

    const onEnd = (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      dragging = false;
      try { cardEl.releasePointerCapture(pointerId); } catch (_) {}

      if (!moved) {
        if (!startedOnBtn) handleCardTapOrDoubleTap();
        startedOnBtn = null;
        return;
      }
      startedOnBtn = null;

      const absY = Math.abs(dy);
      const absX = Math.abs(dx);
      const vThresh = 64;
      const hThresh = 95;

      if (absY >= absX && dy < -vThresh) {
        triggerTransition('seen');
      } else if (absY >= absX && dy > vThresh) {
        resetVisual();
        goBackPreviousCard(false);
      } else if (absX > absY && absX > hThresh) {
        triggerMarkKnownWithBurst();
      } else {
        resetVisual();
      }
    };

    cardEl.addEventListener('pointerup', onEnd);
    cardEl.addEventListener('pointercancel', onEnd);
  }

  function handleCardTapOrDoubleTap() {
    if (SESSION.animating || SESSION.exitSummaryOpen || SESSION.settingsOpen) return;
    const now = Date.now();
    if (now - SESSION.lastTapAt < 290) {
      // 双击卡片 ➔ 标记「✓ 会了」！
      SESSION.lastTapAt = 0;
      if (SESSION.singleTapTimer) { clearTimeout(SESSION.singleTapTimer); SESSION.singleTapTimer = null; }
      triggerMarkKnownWithBurst();
      return;
    }
    SESSION.lastTapAt = now;
    if (SESSION.singleTapTimer) clearTimeout(SESSION.singleTapTimer);
    SESSION.singleTapTimer = setTimeout(() => {
      SESSION.singleTapTimer = null;
      if (!SESSION.active || SESSION.animating) return;
      if (!SESSION.revealed) {
        // 提前亮出中文文字；若英文正在加载/朗读中则绝不掐断英文，等英文播完自然衔接中文！
        revealMeaningNow();
        const cur = SESSION.queue[0];
        if (cur && wfState.prefs.readCn && !_englishPlaying) {
          stopAllAudio();
          playChineseMeaningOnly(cur.word.cn, _audioToken, scheduleAutoAdvanceIfEnabled);
        }
      } else {
        // 已亮中文时单击：重读一遍英文 → 纯中文
        replayCurrentCardFull();
      }
    }, 260);
  }

  // ==========================================================================
  // 🎨 样式 & 沉浸式全屏舞台渲染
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
      .wf-cover {
        max-width: 1080px; margin: 0 auto; padding: 12px 14px 48px; box-sizing: border-box;
      }
      .wf-hero-card {
        background: linear-gradient(135deg, #312e81 0%, #4f46e5 52%, #6366f1 100%);
        color: #fff; border-radius: 24px; padding: 24px 26px;
        box-shadow: 0 18px 40px rgba(79, 70, 229, 0.24);
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
        gap: 18px; margin-bottom: 16px;
      }
      .wf-hero-info { flex: 1 1 320px; min-width: 0; }
      .wf-hero-eyebrow {
        display: inline-flex; align-items: center; gap: 6px;
        background: rgba(255,255,255,0.18); padding: 4px 12px; border-radius: 99px;
        font-size: 12px; font-weight: 800; margin-bottom: 9px;
      }
      .wf-hero-title { margin: 0 0 6px; font-size: clamp(21px, 3vw, 28px); font-weight: 900; line-height: 1.25; }
      .wf-hero-sub { margin: 0; font-size: 13.5px; color: rgba(255,255,255,0.9); line-height: 1.55; }
      .wf-hero-cta { display: flex; flex-direction: column; gap: 8px; align-items: stretch; flex: 0 1 250px; }
      .wf-start-btn {
        border: none; border-radius: 16px; padding: 15px 24px;
        background: #ffffff; color: #3730a3; font-size: 16px; font-weight: 900;
        cursor: pointer; box-shadow: 0 10px 26px rgba(15, 23, 42, 0.22);
        transition: transform 0.14s ease; white-space: nowrap;
      }
      .wf-start-btn:hover { transform: translateY(-2px); }
      .wf-start-btn:disabled { opacity: 0.65; cursor: wait; transform: none; }
      .wf-sub-cta {
        border: 1.5px solid rgba(255,255,255,0.42); border-radius: 12px; padding: 8px 14px;
        background: rgba(255,255,255,0.12); color: #fff; font-size: 12.5px; font-weight: 800;
        cursor: pointer; white-space: nowrap;
      }
      .wf-sub-cta:hover { background: rgba(255,255,255,0.22); }

      .wf-kpi-grid {
        display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 16px;
      }
      .wf-kpi-card {
        background: #fff; border: 1.5px solid #e2e8f0; border-radius: 18px;
        padding: 13px 15px; box-shadow: 0 4px 14px rgba(15,23,42,0.04);
      }
      .wf-kpi-label { font-size: 12px; font-weight: 800; color: #64748b; }
      .wf-kpi-val { font-size: 25px; font-weight: 900; color: #0f172a; margin: 3px 0 2px; line-height: 1.15; }
      .wf-kpi-meta { font-size: 11.5px; color: #64748b; font-weight: 600; }

      .wf-panel {
        background: #fff; border: 1.5px solid #e2e8f0; border-radius: 20px;
        padding: 17px 18px; margin-bottom: 15px; box-shadow: 0 4px 14px rgba(15,23,42,0.04);
      }
      .wf-panel-head {
        display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
        gap: 8px; margin-bottom: 12px;
      }
      .wf-panel-title { margin: 0; font-size: 15.5px; font-weight: 900; color: #0f172a; }
      .wf-panel-sub { font-size: 12px; color: #64748b; font-weight: 700; }

      /* 9 本词书切换网格 */
      .wf-book-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 10px;
      }
      .wf-book-card {
        text-align: left !important; align-items: stretch !important;
        display: flex; flex-direction: column; gap: 4px;
        border: 2px solid #e2e8f0; background: #f8fafc; border-radius: 14px;
        padding: 11px 13px; cursor: pointer; transition: all 0.14s ease;
        width: 100%; box-sizing: border-box;
      }
      .wf-book-card:hover { border-color: var(--b-color, #6366f1); background: #fff; }
      .wf-book-card.active {
        border-color: var(--b-color, #4f46e5); background: #ffffff;
        box-shadow: 0 6px 18px rgba(79, 70, 229, 0.14);
      }
      .wf-book-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; width: 100%; }
      .wf-book-badge { font-size: 11px; font-weight: 900; color: var(--b-color, #4f46e5); }
      .wf-book-cnt {
        font-size: 11px; font-weight: 800; color: #475569; background: #e2e8f0;
        padding: 1px 7px; border-radius: 99px;
      }
      .wf-book-card.active .wf-book-cnt { background: var(--b-color, #4f46e5); color: #fff; }
      .wf-book-name { font-size: 14px; font-weight: 900; color: #0f172a; }
      .wf-book-desc { font-size: 11.5px; color: #64748b; line-height: 1.35; }

      .wf-tier-grid {
        display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px;
      }
      .wf-tier-card {
        text-align: left !important; align-items: stretch !important;
        border-radius: 15px; padding: 12px 13px; cursor: pointer;
        border: 2px solid #e2e8f0; background: #f8fafc; transition: all 0.14s ease;
        display: flex; flex-direction: column; gap: 6px; width: 100%; box-sizing: border-box;
      }
      .wf-tier-card.active { background: var(--t-bg); border-color: var(--t-bar); }
      .wf-tier-top { display: flex; justify-content: space-between; align-items: center; gap: 4px; width: 100%; }
      .wf-tier-badge {
        font-size: 11px; font-weight: 900; padding: 2px 7px; border-radius: 99px;
        background: #e2e8f0; color: #475569;
      }
      .wf-tier-card.active .wf-tier-badge { background: var(--t-bar); color: #fff; }
      .wf-tier-name { font-size: 13px; font-weight: 900; color: #0f172a; }
      .wf-tier-bar { width: 100%; height: 5px; background: rgba(15,23,42,0.08); border-radius: 99px; overflow: hidden; }
      .wf-tier-bar > i { display: block; height: 100%; background: var(--t-bar); border-radius: 99px; }

      .wf-pref-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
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
      .wf-log-table { width: 100%; border-collapse: collapse; font-size: 13px; min-width: 520px; }
      .wf-log-table th {
        text-align: left; padding: 8px 10px; color: #64748b; font-size: 12px;
        font-weight: 800; border-bottom: 1.5px solid #e2e8f0; background: #f8fafc;
      }
      .wf-log-table td { padding: 9px 10px; border-bottom: 1px solid #f1f5f9; color: #1e293b; font-weight: 700; }

      /* 真·沉浸式全屏舞台 */
      .wf-stage {
        position: fixed; inset: 0; width: 100vw; height: 100dvh; z-index: 20050;
        background: radial-gradient(circle at 50% 0%, #eef2ff 0%, #f1f5f9 48%, #e2e8f0 100%);
        display: none; flex-direction: column; overflow: hidden;
        touch-action: none; overscroll-behavior: none;
        user-select: none; -webkit-user-select: none;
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
        cursor: pointer; display: inline-flex; align-items: center; gap: 5px; flex-shrink: 0;
      }
      .wf-exit-btn:hover { background: #fff; border-color: #94a3b8; color: #0f172a; }

      .wf-counter-bar {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 5px 10px;
        font-size: 12.5px; font-weight: 800; color: #475569; text-align: center;
      }
      .wf-counter-main {
        background: rgba(255,255,255,0.86); border: 1px solid #cbd5e1;
        padding: 4px 13px; border-radius: 99px; color: #1e293b;
      }
      .wf-counter-main b { color: #4338ca; font-weight: 900; }
      .wf-cp-ok { color: #15803d; }
      .wf-cp-cut { color: #6d28d9; }

      .wf-top-tools { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
      .wf-tool-icon {
        border: 1.5px solid #cbd5e1; background: rgba(255,255,255,0.9); color: #334155;
        height: 34px; padding: 0 11px; border-radius: 99px; font-size: 12.5px; font-weight: 800;
        cursor: pointer; display: inline-flex; align-items: center; gap: 4px;
      }
      .wf-tool-icon:hover { background: #fff; border-color: #6366f1; color: #4338ca; }

      .wf-stage-center {
        flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center;
        padding: 10px 22px; position: relative;
      }
      .wf-card-stack {
        position: relative; width: min(580px, 100%); height: min(460px, 100%);
        display: flex; align-items: center; justify-content: center;
      }
      .wf-card {
        position: absolute; inset: 0; background: #ffffff;
        border-radius: 30px; border: 1.5px solid #e2e8f0;
        box-shadow: 0 22px 54px rgba(15, 23, 42, 0.12), 0 4px 12px rgba(15, 23, 42, 0.05);
        display: flex; flex-direction: column; justify-content: space-between;
        padding: 22px 28px 18px; box-sizing: border-box;
        touch-action: none; will-change: transform;
      }
      .wf-card.is-next {
        transform: scale(0.95) translateY(14px); opacity: 0.62; pointer-events: none;
        box-shadow: 0 12px 28px rgba(15, 23, 42, 0.07);
      }
      .wf-card.is-active { cursor: grab; z-index: 2; }
      .wf-card.is-active:active { cursor: grabbing; }
      .wf-card.enter-from-top { animation: wfEnterTop 0.22s cubic-bezier(0.22, 1, 0.36, 1); }
      @keyframes wfEnterTop { from { opacity: 0.35; transform: translate3d(0, -68px, 0); } to { opacity: 1; transform: translate3d(0,0,0); } }

      .wf-card-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .wf-card-rank { font-size: 12px; font-weight: 800; color: #94a3b8; }
      .wf-card-tags { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
      .wf-tag-pill {
        font-size: 11px; font-weight: 800; padding: 3px 9px; border-radius: 99px; border: 1px solid transparent;
      }
      .wf-tag-due { background: #ecfeff; color: #0e7490; border-color: #a5f3fc; }
      .wf-tag-seen { background: #f1f5f9; color: #64748b; border-color: #e2e8f0; }

      .wf-card-core {
        flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
        text-align: center; padding: 8px 4px; min-height: 0;
      }
      .wf-word-en {
        font-family: "SF Pro Display", "Helvetica Neue", Arial, -apple-system, sans-serif;
        font-size: clamp(34px, 6.2vw, 58px); font-weight: 900; color: #0f172a;
        letter-spacing: -0.02em; line-height: 1.15; word-break: break-word;
      }
      .wf-word-en.is-phrase { font-size: clamp(24px, 4.4vw, 38px); }
      .wf-phon-row { display: inline-flex; align-items: center; gap: 8px; margin-top: 10px; }
      .wf-phon-txt {
        font-family: "Lucida Sans Unicode", "Arial Unicode MS", -apple-system, sans-serif;
        font-size: 17px; color: #64748b; font-weight: 600;
      }
      .wf-spk-btn {
        border: 1.5px solid #e0e7ff; background: #eef2ff; color: #4338ca;
        height: 31px; padding: 0 11px; border-radius: 99px; font-size: 12px; font-weight: 800;
        cursor: pointer; display: inline-flex; align-items: center; gap: 4px;
      }
      .wf-spk-btn.pulse { animation: wfSpkPulse 0.34s ease; }
      @keyframes wfSpkPulse { 0%{transform:scale(1)} 45%{transform:scale(1.12)} 100%{transform:scale(1)} }

      .wf-meaning-zone {
        margin-top: 22px; min-height: 60px; width: 100%;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
      }
      .wf-meaning-wait {
        display: inline-flex; align-items: center; gap: 7px;
        padding: 8px 16px; border-radius: 14px; background: #f8fafc;
        color: #94a3b8; font-size: 13px; font-weight: 700;
      }
      .wf-meaning-cn {
        display: none; font-size: clamp(20px, 3.2vw, 27px); font-weight: 800;
        color: #1e293b; line-height: 1.42; padding: 8px 18px; border-radius: 16px;
        background: #f8fafc; max-width: 96%;
        animation: wfPopIn 0.16s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .wf-meaning-zone.is-revealed .wf-meaning-wait { display: none; }
      .wf-meaning-zone.is-revealed .wf-meaning-cn { display: block; }
      @keyframes wfPopIn { from{opacity:0;transform:translateY(6px) scale(0.98)} to{opacity:1;transform:translateY(0) scale(1)} }

      .wf-example-box {
        display: none; margin-top: 12px; max-width: 96%; background: #f8fafc;
        border-left: 3px solid #6366f1; border-radius: 10px; padding: 9px 13px;
        text-align: left; font-size: 12.8px; line-height: 1.45;
      }
      .wf-example-box.is-open { display: block; animation: wfPopIn 0.15s ease; }
      .wf-ex-en { font-weight: 700; color: #0f172a; }
      .wf-ex-cn { color: #475569; font-size: 12px; margin-top: 2px; }
      .wf-ex-tip { color: #b45309; font-size: 11.5px; font-weight: 700; margin-top: 4px; }

      .wf-card-foot { display: flex; flex-direction: column; align-items: center; gap: 7px; }
      .wf-tap-hint { font-size: 11.5px; font-weight: 700; color: #94a3b8; text-align: center; }
      .wf-auto-bar { width: 100%; height: 4px; background: #f1f5f9; border-radius: 99px; overflow: hidden; }
      .wf-auto-bar-fill { height: 100%; width: 0%; border-radius: 99px; background: linear-gradient(90deg, #4f46e5, #10b981); }

      /* 抖音式双击「✓ 会了」弹跳大徽章 */
      .wf-known-burst {
        position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) scale(0.4);
        pointer-events: none; z-index: 10; opacity: 0;
        background: rgba(22, 163, 74, 0.94); color: #fff;
        font-size: 26px; font-weight: 900; padding: 14px 28px; border-radius: 99px;
        box-shadow: 0 16px 36px rgba(22, 163, 74, 0.38);
      }
      .wf-known-burst.pop { animation: wfBurst 0.38s cubic-bezier(0.22, 1, 0.36, 1); }
      @keyframes wfBurst {
        0% { opacity: 0; transform: translate(-50%, -50%) scale(0.45); }
        45% { opacity: 1; transform: translate(-50%, -50%) scale(1.08); }
        100% { opacity: 0; transform: translate(-50%, -62%) scale(1.0); }
      }

      .wf-drag-stamp {
        position: absolute; left: 50%; transform: translateX(-50%);
        font-size: 16px; font-weight: 900; padding: 5px 16px; border-radius: 99px;
        border: 2px solid currentColor; opacity: 0; pointer-events: none; z-index: 5;
        background: rgba(255,255,255,0.95);
      }
      .wf-drag-stamp.show { opacity: 1 !important; }
      .wf-drag-stamp.is-ok { top: 24px; color: #16a34a; font-size: 19px; }
      .wf-drag-stamp.is-cut { top: 24px; color: #6d28d9; font-size: 18px; }
      .wf-drag-stamp.is-next-hint { bottom: 20px; color: #4338ca; }
      .wf-drag-stamp.is-prev-hint { top: 20px; color: #475569; }

      .wf-stage-actions {
        flex-shrink: 0; padding: 8px 16px 20px;
        display: flex; align-items: center; justify-content: center; gap: 10px;
      }
      .wf-act-btn {
        border: none; border-radius: 18px; cursor: pointer;
        display: inline-flex; flex-direction: column; align-items: center; justify-content: center;
        font-weight: 900; transition: transform 0.12s ease;
        box-shadow: 0 8px 18px rgba(15, 23, 42, 0.08);
      }
      .wf-act-btn:active { transform: scale(0.94); }
      .wf-act-sm {
        width: 58px; height: 56px; background: #fff; color: #475569; border: 1.5px solid #cbd5e1;
        font-size: 16px;
      }
      .wf-act-sm span { font-size: 10px; font-weight: 800; color: #64748b; margin-top: 1px; }
      .wf-act-ok {
        min-width: 118px; height: 58px; padding: 0 18px;
        background: linear-gradient(135deg, #dcfce7, #bbf7d0); color: #15803d;
        border: 2px solid #86efac; font-size: 15.5px;
      }
      .wf-act-next {
        min-width: 128px; height: 58px; padding: 0 22px;
        background: linear-gradient(135deg, #4f46e5, #6366f1); color: #ffffff;
        border: 2px solid #4338ca; font-size: 15.5px;
      }
      .wf-act-cut {
        min-width: 72px; height: 56px; padding: 0 11px;
        background: linear-gradient(135deg, #f3e8ff, #e9d5ff); color: #6d28d9;
        border: 2px solid #c4b5fd; font-size: 13.5px;
      }
      .wf-act-key { font-size: 10px; font-weight: 800; opacity: 0.78; margin-top: 1px; }

      .wf-stage-toast {
        position: fixed; top: 62px; left: 50%; transform: translate(-50%, -8px);
        background: rgba(15, 23, 42, 0.88); color: #fff; font-size: 12.5px; font-weight: 800;
        padding: 7px 16px; border-radius: 99px; opacity: 0; pointer-events: none;
        transition: all 0.2s ease; z-index: 20090; white-space: nowrap;
      }
      .wf-stage-toast.show { opacity: 1; transform: translate(-50%, 0); }

      .wf-overlay-sheet {
        position: absolute; inset: 0; z-index: 20080;
        background: rgba(15, 23, 42, 0.52); backdrop-filter: blur(5px);
        display: flex; align-items: center; justify-content: center; padding: 18px;
      }
      .wf-overlay-card {
        width: min(440px, 100%); max-height: 86dvh; overflow-y: auto;
        background: #fff; border-radius: 26px; padding: 24px;
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.3); touch-action: pan-y;
      }
      .wf-report-big { text-align: center; padding: 12px 0 8px; }
      .wf-report-num { font-size: 52px; font-weight: 900; color: #4338ca; line-height: 1; }
      .wf-report-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 16px 0; }
      .wf-report-cell {
        background: #f8fafc; border-radius: 14px; padding: 11px 6px; text-align: center;
        border: 1px solid #e2e8f0;
      }
      .wf-report-cell b { display: block; font-size: 22px; font-weight: 900; }
      .wf-report-cell span { font-size: 11.5px; color: #64748b; font-weight: 700; }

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

      @media (max-width: 920px) {
        .wf-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .wf-book-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .wf-tier-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      @media (max-width: 560px) {
        .wf-cover { padding: 8px 10px 36px; }
        .wf-hero-card { padding: 18px 16px; border-radius: 18px; }
        .wf-hero-cta { flex: 1 1 100%; }
        .wf-book-grid { grid-template-columns: 1fr; }
        .wf-tier-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .wf-stage-top { padding: 10px 10px 4px; }
        .wf-stage-center { padding: 6px 14px; }
        .wf-card { padding: 16px 18px 14px; border-radius: 24px; }
        .wf-stage-actions { gap: 7px; padding: 6px 8px 14px; }
        .wf-act-ok { min-width: 92px; padding: 0 10px; height: 52px; font-size: 14px; }
        .wf-act-next { min-width: 98px; padding: 0 12px; height: 52px; font-size: 14px; }
        .wf-act-cut { min-width: 58px; padding: 0 6px; height: 52px; font-size: 12.5px; }
        .wf-act-sm { width: 44px; height: 52px; font-size: 15px; }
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
      stage.addEventListener('touchmove', (e) => {
        if (!e.target.closest('.wf-overlay-card')) e.preventDefault();
      }, { passive: false });
      // 电脑鼠标滚轮上下自然刷词（带 260ms 防抖防连跳）
      stage.addEventListener('wheel', (e) => {
        if (!SESSION.active || SESSION.exitSummaryOpen || SESSION.settingsOpen) return;
        if (e.target.closest('.wf-overlay-card')) return;
        e.preventDefault();
        const now = Date.now();
        if (now - SESSION.lastWheelAt < 260) return;
        if (e.deltaY > 22) {
          SESSION.lastWheelAt = now;
          triggerTransition('seen');
        } else if (e.deltaY < -22) {
          SESSION.lastWheelAt = now;
          goBackPreviousCard(false);
        }
      }, { passive: false });
      document.body.appendChild(stage);
    }
    return stage;
  }

  function renderCardInnerHtml(entry, isActive) {
    const w = entry.word;
    const ts = TIER_STYLES[w.t] || TIER_STYLES[3];
    const bInfo = getBookInfo(SESSION.bookId);
    const tLabel = (bInfo.tierLabels && bInfo.tierLabels[w.t - 1]) || `${ts.code}`;
    const isPhrase = Boolean(w.p) || w.en.length > 16;
    const c = wfState.cards[w.id];
    const seenCnt = c ? Number(c.s || c.seen || 0) : 0;

    const statusBadge = entry.tag === 'due'
      ? `<span class="wf-tag-pill wf-tag-due">⏰ 曲线复习</span>`
      : (seenCnt > 0 ? `<span class="wf-tag-pill wf-tag-seen">已刷 ${seenCnt} 遍</span>` : '');
    const tierBadge = w.p
      ? `<span class="wf-tag-pill" style="background:#f1f5f9;color:#475569;border-color:#cbd5e1;">高频短语</span>`
      : `<span class="wf-tag-pill" style="background:${ts.bg};color:${ts.fg};border-color:${ts.bd};">${esc(ts.code)} · ${esc(tLabel.replace(/\s*\(.*?\)/g, ''))}</span>`;

    const hasDetail = Boolean(w.ex || w.def || w.tip);
    const detailHtml = hasDetail
      ? `<div id="${isActive ? 'wfExampleBox' : ''}" class="wf-example-box ${isActive && SESSION.showExample ? 'is-open' : ''}">
           ${w.ex ? `<div class="wf-ex-en">${esc(w.ex)}</div>` : ''}
           ${w.excn ? `<div class="wf-ex-cn">${esc(w.excn)}</div>` : ''}
           ${(!w.ex && w.def) ? `<div class="wf-ex-en" style="color:#334155;">📖 ${esc(w.def)}</div>` : ''}
           ${w.tip ? `<div class="wf-ex-tip">💡 ${esc(w.tip)}</div>` : ''}
         </div>`
      : `<div id="${isActive ? 'wfExampleBox' : ''}" class="wf-example-box ${isActive && SESSION.showExample ? 'is-open' : ''}">
           <div class="wf-ex-cn">本词暂无额外例句，可单击卡片或按 R 重听英文+中文发音</div>
         </div>`;

    return `
      ${isActive ? `<div id="wfDragStamp" class="wf-drag-stamp"></div><div id="wfKnownBurst" class="wf-known-burst">✓ 会了</div>` : ''}
      <div class="wf-card-head">
        <span class="wf-card-rank">${esc(bInfo.name)} · #${w.r}</span>
        <div class="wf-card-tags">${statusBadge}${tierBadge}</div>
      </div>
      <div class="wf-card-core">
        <div class="wf-word-en ${isPhrase ? 'is-phrase' : ''}">${esc(w.en)}</div>
        <div class="wf-phon-row">
          ${w.ph ? `<span class="wf-phon-txt">${esc(w.ph)}</span>` : ''}
          ${isActive ? `<button type="button" id="wfSpeakerBtn" class="wf-spk-btn" onclick="event.stopPropagation();window.ZxWordFlow.replay();" title="重读英文与中文 (R)">🔊 ${wfState.prefs.accent === 'us' ? '美' : '英'}${wfState.prefs.readCn ? '+中' : ''}</button>` : ''}
        </div>
        <div id="${isActive ? 'wfMeaningZone' : ''}" class="wf-meaning-zone ${isActive && SESSION.revealed ? 'is-revealed' : ''}">
          <div class="wf-meaning-wait">🎧 读完英文即刻显示中文...</div>
          <div class="wf-meaning-cn">${esc(w.cn)}</div>
        </div>
        ${isActive ? detailHtml : ''}
      </div>
      <div class="wf-card-foot">
        ${isActive ? `<div class="wf-tap-hint">${
          wfState.prefs.mode === 'auto'
            ? (SESSION.paused ? '已暂停 · 点右上角继续自动刷词' : '自动连播中 · 双击或 ←/→ 标「会了」 · 上下随时切卡')
            : '上滑 / ↓ / 滚轮 刷下一张 · 双击 / ← / → 标「会了」 · 下滑 / ↑ 回看'
        }</div>` : '<div class="wf-tap-hint">&nbsp;</div>'}
        ${isActive && wfState.prefs.mode === 'auto' ? `<div class="wf-auto-bar"><div id="wfAutoProgressFill" class="wf-auto-bar-fill"></div></div>` : ''}
      </div>
    `;
  }

  function renderStageShell() {
    ensureStyles();
    const stage = ensureStageRoot();
    const isAuto = wfState.prefs.mode === 'auto';
    const fsSupported = Boolean(document.documentElement.requestFullscreen);

    stage.innerHTML = `
      <div class="wf-stage-top">
        <button type="button" class="wf-exit-btn" onclick="window.ZxWordFlow.requestExit()">← 退出</button>
        <div class="wf-counter-bar" id="wfStageCounterBar"></div>
        <div class="wf-top-tools">
          ${isAuto ? `<button type="button" id="wfPausePill" class="wf-tool-icon" onclick="window.ZxWordFlow.togglePause()">${SESSION.paused ? '▶ 继续' : '⏸ 暂停'}</button>` : ''}
          <button type="button" class="wf-tool-icon" onclick="window.ZxWordFlow.toggleSettings()">⚙️ ${isAuto ? '自动' : '手动'}</button>
          ${fsSupported ? `<button type="button" class="wf-tool-icon" onclick="window.ZxWordFlow.toggleFullscreen()" title="浏览器全屏">⛶</button>` : ''}
        </div>
      </div>

      <div class="wf-stage-center" id="wfStageCenter"></div>

      <div class="wf-stage-actions">
        <button type="button" class="wf-act-btn wf-act-sm" onclick="window.ZxWordFlow.prev()" title="回看/撤回上一张 (↑ 或 Z)">↑<span>上一张</span></button>
        <button type="button" class="wf-act-btn wf-act-sm" onclick="window.ZxWordFlow.toggleEx()" title="展开例句/英文释义 (E)">💬<span>例句</span></button>
        <button type="button" class="wf-act-btn wf-act-ok" onclick="window.ZxWordFlow.markKnown()" title="标记会了，按记忆曲线推后 (双击 或 ←/→)">
          ✓ 会了
          <span class="wf-act-key">双击 / ← →</span>
        </button>
        <button type="button" class="wf-act-btn wf-act-cut" onclick="window.ZxWordFlow.cut()" title="太熟了·永久斩掉 (X)">
          ⚡ 斩掉
          <span class="wf-act-key">X 键</span>
        </button>
        <button type="button" class="wf-act-btn wf-act-next" onclick="window.ZxWordFlow.next()" title="自然刷下一张 (上滑 / ↓ / 空格 / 滚轮)">
          刷下一张 ↓
          <span class="wf-act-key">上滑 / 空格</span>
        </button>
      </div>

      <div id="wfStageOverlaySlot"></div>
      <div id="wfStageToast" class="wf-stage-toast"></div>
    `;
    updateStageCounterBar();
    stage.classList.add('open');
  }

  function updateStageCounterBar() {
    const bar = document.getElementById('wfStageCounterBar');
    if (!bar) return;
    const stats = getActiveBookStats(SESSION.bookId, SESSION.deck);
    bar.innerHTML = `
      <span class="wf-counter-main">本次 <b>${SESSION.total}</b> · 今日 <b>${stats.todayTotal}</b> · 覆盖 <b>${stats.activeCovered}</b>/${stats.activeTotal}</span>
      <span style="display:inline-flex;gap:8px;font-size:12px;">
        <span class="wf-cp-ok">✓会 ${SESSION.ok}</span>
        <span class="wf-cp-cut">⚡斩 ${SESSION.cut}</span>
      </span>
    `;
  }

  function renderCurrentCard(autoPlay = true, enterAnim = '') {
    updateStageCounterBar();
    const center = document.getElementById('wfStageCenter');
    if (!center) return;

    refillQueueIfNeeded();
    const cur = SESSION.queue[0];
    const next = SESSION.queue[1];

    if (!cur) {
      clearAutoNextTimer();
      stopAllAudio();
      center.innerHTML = `
        <div style="background:#fff;border-radius:26px;padding:34px 28px;text-align:center;max-width:420px;box-shadow:0 16px 40px rgba(15,23,42,.12);">
          <div style="font-size:44px;margin-bottom:8px;">🎉</div>
          <h3 style="margin:0 0 8px;font-size:20px;font-weight:900;color:#0f172a;">当前所选词池已全部刷完！</h3>
          <p style="margin:0 0 18px;font-size:13.5px;color:#64748b;line-height:1.5;">太棒了！可以退出查看战报，并切换更高阶词库（高考/四六级/雅思/托福/GRE）继续挑战。</p>
          <button type="button" class="wf-start-btn" style="background:#4f46e5;color:#fff;width:100%;" onclick="window.ZxWordFlow.requestExit()">查看战报并退出</button>
        </div>
      `;
      return;
    }

    center.innerHTML = `
      <div class="wf-card-stack">
        ${next ? `<div id="wfNextCard" class="wf-card is-next">${renderCardInnerHtml(next, false)}</div>` : ''}
        <div id="wfActiveCard" class="wf-card is-active ${enterAnim === 'fromTop' ? 'enter-from-top' : ''}">${renderCardInnerHtml(cur, true)}</div>
      </div>
    `;

    bindCardGestures(document.getElementById('wfActiveCard'));

    if (autoPlay && !SESSION.paused) {
      runCardAudioSequence(cur.word, revealMeaningNow, scheduleAutoAdvanceIfEnabled);
      prefetchUpcomingAudio();
    } else if (SESSION.paused) {
      revealMeaningNow();
    }
  }

  function renderStageOverlays() {
    const slot = document.getElementById('wfStageOverlaySlot');
    if (!slot) return;

    if (SESSION.exitSummaryOpen) {
      const durSec = Math.max(1, Math.round((Date.now() - SESSION.startedAt) / 1000));
      const stats = getActiveBookStats(SESSION.bookId, SESSION.deck);
      slot.innerHTML = `
        <div class="wf-overlay-sheet">
          <div class="wf-overlay-card">
            <h3 style="margin:0;font-size:18px;font-weight:900;color:#0f172a;text-align:center;">
              ${SESSION.total > 0 ? '🎉 本次沉浸刷词战报' : '确认退出沉浸刷词？'}
            </h3>
            <div style="text-align:center;font-size:12px;font-weight:800;color:#6366f1;margin-top:4px;">📚 ${esc(SESSION.bookName)}</div>
            <div class="wf-report-big">
              <div class="wf-report-num">${SESSION.total}</div>
              <div style="font-size:13px;font-weight:800;color:#64748b;margin-top:6px;">
                本次刷卡次数（覆盖 ${SESSION.uniqIds.size} 个独立词 · 用时 ${formatDuration(durSec)}）
              </div>
            </div>
            <div class="wf-report-grid">
              <div class="wf-report-cell"><b style="color:#4338ca;">${SESSION.seen}</b><span>自然刷过 👀</span></div>
              <div class="wf-report-cell"><b style="color:#16a34a;">${SESSION.ok}</b><span>标为会了 ✓</span></div>
              <div class="wf-report-cell"><b style="color:#6d28d9;">${SESSION.cut}</b><span>彻底斩掉 ⚡</span></div>
            </div>
            <div style="background:#eef2ff;border-radius:14px;padding:10px 14px;font-size:12.5px;font-weight:800;color:#3730a3;text-align:center;margin-bottom:16px;">
              今日累计 <b>${stats.todayTotal}</b> 次 · 历史总刷 <b>${stats.allTime}</b> 次 · 连续 <b>${stats.streak}</b> 天
              <div style="font-size:11.5px;color:#4f46e5;margin-top:3px;">本词书断点已自动保存${window.AUTH_STATE && window.AUTH_STATE.user ? '，退出即刻同步至云端专属档案' : ''}</div>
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
                <div style="font-weight:800;color:#475569;margin-bottom:6px;">切卡方式</div>
                <div style="display:flex;gap:8px;">
                  <button type="button" class="wf-pill-btn ${p.mode === 'manual' ? 'active' : ''}" style="flex:1;padding:8px;" onclick="window.ZxWordFlow.setStagePref('mode','manual')">🖐️ 纯手动上下刷</button>
                  <button type="button" class="wf-pill-btn ${p.mode === 'auto' ? 'active' : ''}" style="flex:1;padding:8px;" onclick="window.ZxWordFlow.setStagePref('mode','auto')">🌊 读完自动换卡</button>
                </div>
              </div>
              <div>
                <div style="font-weight:800;color:#475569;margin-bottom:6px;">朗读设置（读完英文后快速显示中文）</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="wf-pill-btn ${p.autoAudio ? 'active' : ''}" onclick="window.ZxWordFlow.setStagePref('autoAudio',${!p.autoAudio})">${p.autoAudio ? '🔊 读英文：开' : '🔇 读英文：关'}</button>
                  <button type="button" class="wf-pill-btn ${p.readCn ? 'active' : ''}" onclick="window.ZxWordFlow.setStagePref('readCn',${!p.readCn})">${p.readCn ? '🗣️ 读纯中文：开' : '🔇 读纯中文：关'}</button>
                  <button type="button" class="wf-pill-btn ${p.accent === 'uk' ? 'active' : ''}" onclick="window.ZxWordFlow.setStagePref('accent','uk')">🇬🇧 英音</button>
                  <button type="button" class="wf-pill-btn ${p.accent === 'us' ? 'active' : ''}" onclick="window.ZxWordFlow.setStagePref('accent','us')">🇺🇸 美音</button>
                </div>
              </div>
              ${p.readCn ? `
                <div>
                  <div style="font-weight:800;color:#475569;margin-bottom:6px;">中文语速：<b>${p.cnRate}x</b>（自动剔除词性字母）</div>
                  <div style="display:flex;gap:6px;">
                    ${[1.0, 1.15, 1.3, 1.45].map(v => `<button type="button" class="wf-pill-btn ${Number(p.cnRate) === v ? 'active' : ''}" style="flex:1;" onclick="window.ZxWordFlow.setStagePref('cnRate',${v})">${v}x</button>`).join('')}
                  </div>
                </div>
              ` : ''}
              ${p.mode === 'auto' ? `
                <div>
                  <div style="font-weight:800;color:#475569;margin-bottom:6px;">读完中文后停顿切卡：<b>${p.dwellSec}秒</b></div>
                  <div style="display:flex;gap:6px;">
                    ${[0.35, 0.55, 0.9, 1.4].map(v => `<button type="button" class="wf-pill-btn ${Number(p.dwellSec) === v ? 'active' : ''}" style="flex:1;" onclick="window.ZxWordFlow.setStagePref('dwellSec',${v})">${v}s</button>`).join('')}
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

  async function startSession(onlyReviewUnknown = false) {
    // 必须在任何 await 之前的同步用户手势内解锁音频，防止 iOS/Safari 异步加载外置词书后丢掉自动播放权限！
    unlockAudio();
    wfState = loadState();
    const bookId = wfState.prefs.bookId || 'zhongkao';
    const info = getBookInfo(bookId);
    let deck = getCachedDeck(bookId);
    if (!deck) {
      deck = await ensureBookLoaded(bookId, true);
      if (!deck) return;
    }
    const built = buildQueueForBook(bookId, deck, onlyReviewUnknown);
    if (!built.queue.length) {
      if (typeof showToast === 'function') {
        showToast(onlyReviewUnknown ? '当前词书还没有“刷过但未标会”的词' : '当前词池已全部斩完，可勾选其他梯队或切换词书');
      }
      return;
    }

    SESSION.active = true;
    SESSION.bookId = info.id;
    SESSION.bookName = info.name;
    SESSION.deck = deck;
    SESSION.onlyReviewUnknown = Boolean(onlyReviewUnknown);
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
    SESSION.cut = 0;
    SESSION.seen = 0;
    SESSION.uniqIds = new Set();
    SESSION.historyStack = [];
    SESSION.lastTapAt = 0;

    lockPageEnvironment();
    renderStageShell();
    renderCurrentCard(true);
  }

  function requestExit() {
    clearAutoNextTimer();
    stopAllAudio();
    SESSION.settingsOpen = false;
    SESSION.exitSummaryOpen = true;
    renderStageOverlays();
  }

  function cancelExit() {
    SESSION.exitSummaryOpen = false;
    renderStageOverlays();
    if (wfState.prefs.mode === 'auto' && !SESSION.paused) {
      scheduleAutoAdvanceIfEnabled();
    }
  }

  function confirmExit() {
    clearAutoNextTimer();
    stopAllAudio();

    const durSec = Math.max(1, Math.round((Date.now() - SESSION.startedAt) / 1000));
    if (SESSION.total > 0) {
      const todayStr = getTodayStr();
      if (!wfState.daily[todayStr]) wfState.daily[todayStr] = { total: 0, ok: 0, cut: 0, seen: 0, dur: 0 };
      wfState.daily[todayStr].dur = Number(wfState.daily[todayStr].dur || 0) + durSec;
      wfState.sessions.unshift({
        ts: SESSION.startedAt,
        dur: durSec,
        total: SESSION.total,
        uniq: SESSION.uniqIds.size,
        ok: SESSION.ok,
        cut: SESSION.cut,
        seen: SESSION.seen,
        mode: SESSION.onlyReviewUnknown ? 'review' : wfState.prefs.mode,
        bookId: SESSION.bookId,
        bookName: SESSION.bookName
      });
      saveState();
      // 退出结算立即冲刷到当前会员的云端独立档案
      if (window.AuthSync && window.AUTH_STATE && window.AUTH_STATE.user && typeof window.AuthSync.pushNow === 'function') {
        window.AuthSync.pushNow(false);
      }
    }

    SESSION.active = false;
    SESSION.exitSummaryOpen = false;
    SESSION.settingsOpen = false;
    clearCnBlobCache();
    const stage = document.getElementById('zxWordFlowStage');
    if (stage) {
      stage.classList.remove('open');
      stage.innerHTML = '';
    }
    unlockPageEnvironment();
    renderWordFlowView();
  }

  // ==========================================================================
  // 📚 词本查看与恢复弹窗（刷过未会 / 已标会 / 已斩熟词）
  // ==========================================================================
  let _bookTab = 'seen';
  let _bookQuery = '';

  async function openWordBook(tab = 'seen') {
    _bookTab = tab;
    _bookQuery = '';
    const bid = wfState.prefs.bookId || 'zhongkao';
    if (!getCachedDeck(bid)) await ensureBookLoaded(bid, true);
    renderWordBook();
  }

  function closeWordBook() {
    const el = document.getElementById('zxWordFlowBookModal');
    if (el) el.classList.remove('open');
  }

  function restoreWordToFlow(id) {
    const c = wfState.cards[id];
    if (c) {
      c.cut = 0;
      c.lv = 0;
      c.due = 0;
      saveState();
      renderWordBook();
      renderWordFlowView();
    }
  }

  function collectWordBookItems() {
    const deck = getCachedDeck(wfState.prefs.bookId || 'zhongkao') || [];
    const seenList = [];
    const okList = [];
    const cutList = [];
    for (const w of deck) {
      const c = wfState.cards[w.id];
      if (!c) continue;
      if (c.cut) cutList.push({ w, c });
      else if (Number(c.lv || 0) >= 1) okList.push({ w, c });
      else if (c.s || c.seen || c.no) seenList.push({ w, c });
    }
    seenList.sort((a, b) => Number(b.c.s || b.c.seen || 0) - Number(a.c.s || a.c.seen || 0));
    return { seenList, okList, cutList };
  }

  function buildBookRowsHtml(items) {
    const q = _bookQuery.trim().toLowerCase();
    const filtered = items.filter(({ w }) => !q || w.en.toLowerCase().includes(q) || w.cn.includes(q));
    if (!filtered.length) {
      return `<div style="text-align:center;padding:48px 16px;color:#94a3b8;font-size:13.5px;font-weight:700;">当前列表为空</div>`;
    }
    return filtered.slice(0, 200).map(({ w, c }) => `
      <div class="wf-book-item">
        <div style="min-width:0;flex:1;">
          <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;">
            <strong style="font-size:15.5px;color:#0f172a;">${esc(w.en)}</strong>
            ${w.ph ? `<span style="font-size:12px;color:#64748b;">${esc(w.ph)}</span>` : ''}
            ${_bookTab === 'seen' ? `<span style="font-size:11px;font-weight:800;color:#4338ca;background:#eef2ff;padding:1px 6px;border-radius:99px;">已刷 ${Number(c.s || c.seen || 0)} 遍</span>` : ''}
            ${_bookTab === 'ok' ? `<span style="font-size:11px;font-weight:800;color:#15803d;background:#dcfce7;padding:1px 6px;border-radius:99px;">Lv.${c.lv}</span>` : ''}
          </div>
          <div style="font-size:13px;color:#334155;margin-top:2px;">${esc(w.cn)}</div>
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0;">
          <button type="button" class="wf-pill-btn" onclick="window.ZxWordFlow.speakWord('${esc(w.en)}','${esc(w.cn)}')">🔊</button>
          ${_bookTab !== 'seen' ? `<button type="button" class="wf-pill-btn active" onclick="window.ZxWordFlow.restore('${esc(w.id)}')">放回重刷</button>` : ''}
        </div>
      </div>
    `).join('');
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
    const { seenList, okList, cutList } = collectWordBookItems();
    const cur = _bookTab === 'cut' ? cutList : (_bookTab === 'ok' ? okList : seenList);
    root.innerHTML = `
      <div class="wf-book-shell">
        <div style="padding:14px 18px;border-bottom:1.5px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="wf-pill-btn ${_bookTab === 'seen' ? 'active' : ''}" onclick="window.ZxWordFlow.openBook('seen')">👀 刷过待熟 (${seenList.length})</button>
            <button type="button" class="wf-pill-btn ${_bookTab === 'ok' ? 'active' : ''}" onclick="window.ZxWordFlow.openBook('ok')">✓ 已标会了 (${okList.length})</button>
            <button type="button" class="wf-pill-btn ${_bookTab === 'cut' ? 'active' : ''}" onclick="window.ZxWordFlow.openBook('cut')">⚡ 已斩熟词 (${cutList.length})</button>
          </div>
          <button type="button" class="wf-pill-btn" onclick="window.ZxWordFlow.closeBook()">✕ 关闭</button>
        </div>
        <div style="padding:10px 18px;border-bottom:1px solid #f1f5f9;">
          <input type="text" value="${esc(_bookQuery)}" placeholder="搜索英文或中文..." oninput="window.ZxWordFlow.setBookQuery(this.value)"
            style="width:100%;box-sizing:border-box;padding:8px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:13px;" />
        </div>
        <div id="wfBookListBody" style="flex:1;overflow-y:auto;padding:4px 12px;">${buildBookRowsHtml(cur)}</div>
      </div>
    `;
    root.classList.add('open');
  }

  function updateBookRowsOnly() {
    const body = document.getElementById('wfBookListBody');
    if (!body) { renderWordBook(); return; }
    const { seenList, okList, cutList } = collectWordBookItems();
    const cur = _bookTab === 'cut' ? cutList : (_bookTab === 'ok' ? okList : seenList);
    body.innerHTML = buildBookRowsHtml(cur);
  }

  // ==========================================================================
  // 🖥️ 渲染：封面总控页 (#view-wordflow)
  // ==========================================================================
  function renderWordFlowView() {
    ensureStyles();
    wfState = loadState();
    const sec = document.getElementById('view-wordflow');
    if (!sec) return;

    const catalog = getCatalog();
    const p = wfState.prefs;
    const bookInfo = getBookInfo(p.bookId);
    const deck = getCachedDeck(bookInfo.id);
    const isLoading = _loadingBookId === bookInfo.id;

    // 若用户上次选了外置词书且尚未加载，静默触发一次加载
    if (!deck && !isLoading && !_loadingBookErr && !bookInfo.builtin) {
      ensureBookLoaded(bookInfo.id, true);
    }

    const stats = getActiveBookStats(bookInfo.id, deck);
    const cursorId = wfState.bookCursors[bookInfo.id] || '';
    const cursorWord = (cursorId && Array.isArray(deck)) ? deck.find(w => w.id === cursorId) : null;
    const bookRound = wfState.bookRounds[bookInfo.id] || 1;
    const totalCatalogWords = catalog.reduce((s, b) => s + Number(b.count || 0), 0);

    const booksHtml = catalog.map(b => {
      const isAct = b.id === bookInfo.id;
      const hasCur = Boolean(wfState.bookCursors[b.id]);
      return `
        <button type="button" class="wf-book-card ${isAct ? 'active' : ''}" style="--b-color:${b.color || '#4f46e5'};"
          onclick="window.ZxWordFlow.selectBook('${esc(b.id)}')">
          <div class="wf-book-top">
            <span class="wf-book-badge">${esc(b.badge)}</span>
            <span class="wf-book-cnt">${b.count} 词</span>
          </div>
          <div class="wf-book-name">${esc(b.name)}${hasCur ? ' <span style="font-size:10.5px;color:#16a34a;font-weight:800;">· 有断点</span>' : ''}</div>
          <div class="wf-book-desc">${esc(b.desc)}</div>
        </button>
      `;
    }).join('');

    const tierLabels = bookInfo.tierLabels || ['极高频', '高频主力', '常考核心', '进阶拔高'];
    const tiersHtml = [1, 2, 3, 4].map(t => {
      const ts = TIER_STYLES[t];
      const st = stats.tierStats[t];
      const isOn = p.tiers.includes(t);
      const pct = st.total > 0 ? Math.round((st.known / st.total) * 100) : 0;
      return `
        <button type="button" class="wf-tier-card ${isOn ? 'active' : ''}"
          style="--t-bg:${ts.bg};--t-bar:${ts.bar};"
          onclick="window.ZxWordFlow.toggleTier(${t})">
          <div class="wf-tier-top">
            <span class="wf-tier-badge">${ts.code}</span>
            <span style="font-size:11px;font-weight:800;color:${isOn ? ts.fg : '#94a3b8'};">${isOn ? '✓ 已选' : '未选'}</span>
          </div>
          <div class="wf-tier-name">${esc(tierLabels[t - 1])}</div>
          <div style="font-size:11.5px;font-weight:800;color:#334155;margin-top:auto;">
            ${st.total} 词${deck ? ` · 已会 ${st.known} (${pct}%)` : ''}
          </div>
          <div class="wf-tier-bar"><i style="width:${pct}%;"></i></div>
        </button>
      `;
    }).join('');

    const recentSessions = wfState.sessions.slice(0, 20);
    const logsHtml = recentSessions.length
      ? `<div class="wf-log-table-wrap">
          <table class="wf-log-table">
            <thead>
              <tr><th>时间</th><th>词书</th><th>本次刷卡</th><th>独立词</th><th>刷过 / 会 / 斩</th><th>用时</th></tr>
            </thead>
            <tbody>
              ${recentSessions.map(s => `
                <tr>
                  <td>${formatDateTime(s.ts)}</td>
                  <td>${esc(s.bookName || '中考考纲')}</td>
                  <td style="color:#4338ca;font-weight:900;">${s.total} 次</td>
                  <td>${s.uniq || s.total} 词</td>
                  <td>
                    <span style="color:#475569;">👀${(s.seen || 0) + (s.no || 0)}</span> /
                    <span style="color:#15803d;">✓${s.ok || 0}</span> /
                    <span style="color:#6d28d9;">⚡${s.cut || 0}</span>
                  </td>
                  <td>${formatDuration(s.dur)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>`
      : `<div style="text-align:center;padding:22px 12px;color:#94a3b8;font-size:13px;font-weight:700;">还没有刷词记录，点上方「开始沉浸刷词」，像翻读物一样轻松刷起来吧！</div>`;

    const authHint = (window.AUTH_STATE && window.AUTH_STATE.user)
      ? `☁️ 专属云端档案：${esc(window.AUTH_STATE.user.nickname)}（@${esc(window.AUTH_STATE.user.username)} · 独立存储）`
      : `<a href="javascript:void(0)" onclick="if(typeof openAuthModal==='function')openAuthModal('login')" style="color:#4f46e5;text-decoration:underline;font-weight:800;">⚠️ 访客模式仅存本机 · 登录/注册后独立云端保存</a>`;

    sec.innerHTML = `
      <div class="wf-cover">
        <div class="wf-hero-card" style="background:linear-gradient(135deg, #1e1b4b 0%, ${bookInfo.color || '#4f46e5'} 65%, #6366f1 100%);">
          <div class="wf-hero-info">
            <div class="wf-hero-eyebrow">${esc(bookInfo.badge)} · 上下滑刷词 · 读完英文速出中文并朗读</div>
            <h2 class="wf-hero-title">${esc(bookInfo.name)}</h2>
            <p class="wf-hero-sub">
              不用纠结“会不会”，<b>不会的顺手往上滑继续刷</b>，<b>会的双击或按 ←/→</b> 即可按记忆曲线推后！<br/>
              ${_loadingBookErr
                ? `<span style="color:#fde68a;">⚠️ ${esc(_loadingBookErr)}</span>`
                : (isLoading
                  ? `⏳ 正在加载「${esc(bookInfo.name)}」完整词库（${bookInfo.sizeKB || ''} KB）...`
                  : (cursorWord
                    ? `📍 上次断点：<b>#${cursorWord.r} ${esc(cursorWord.en)}</b>（第 ${bookRound} 轮 · 已覆盖 ${stats.activeCovered}/${stats.activeTotal}${stats.bookDue > 0 ? ` · ⏰ <b>${stats.bookDue}</b> 词到期复习` : ''}）`
                    : `📍 当前已选 <b>${stats.activeTotal}</b> 词 · 按每天 250 词刷读约 <b>${Math.max(1, Math.ceil(stats.activeTotal / 250))}</b> 天过完一轮！`))}
            </p>
          </div>
          <div class="wf-hero-cta">
            <button type="button" class="wf-start-btn" ${isLoading ? 'disabled' : ''} onclick="window.ZxWordFlow.start(false)">
              ${isLoading ? '⏳ 加载词库中...' : (cursorWord ? '▶ 继续沉浸刷词' : '▶ 开始沉浸刷词')}
            </button>
            ${stats.bookSeenNotKnown > 0 ? `
              <button type="button" class="wf-sub-cta" onclick="window.ZxWordFlow.start(true)">
                🔁 只重刷待熟词 (${stats.bookSeenNotKnown} 词)
              </button>
            ` : ''}
          </div>
        </div>

        <div class="wf-kpi-grid">
          <div class="wf-kpi-card">
            <div class="wf-kpi-label">今日已刷次数</div>
            <div class="wf-kpi-val" style="color:#4338ca;">${stats.todayTotal}</div>
            <div class="wf-kpi-meta">👀${stats.todaySeen} · ✓${stats.todayOk} · ⚡${stats.todayCut}${stats.todayDur ? ` · ${formatDuration(stats.todayDur)}` : ''}</div>
          </div>
          <div class="wf-kpi-card">
            <div class="wf-kpi-label">历史累计总刷</div>
            <div class="wf-kpi-val">${stats.allTime}</div>
            <div class="wf-kpi-meta">共 ${wfState.sessions.length} 次沉浸记录</div>
          </div>
          <div class="wf-kpi-card">
            <div class="wf-kpi-label">全库累计已会/已斩</div>
            <div class="wf-kpi-val" style="color:#15803d;">${stats.globalKnown}</div>
            <div class="wf-kpi-meta">跨 9 本词书自动共享（斩 ${stats.globalCut}）</div>
          </div>
          <div class="wf-kpi-card">
            <div class="wf-kpi-label">连续刷词打卡</div>
            <div class="wf-kpi-val" style="color:#ea580c;">${stats.streak}<span style="font-size:14px;font-weight:800;"> 天</span></div>
            <div class="wf-kpi-meta">${stats.bookDue > 0 ? `本词书到期 ${stats.bookDue} 词` : '本词书复习已清零'}</div>
          </div>
        </div>

        <div class="wf-panel">
          <div class="wf-panel-head">
            <h3 class="wf-panel-title">📚 切换权威词库（中考 → 高考 → 四六级 → 考研 → 雅思 → 托福 → GRE）</h3>
            <span class="wf-panel-sub">共 ${catalog.length} 本 · ${totalCatalogWords.toLocaleString()} 词 · 掌握度跨书互通</span>
          </div>
          <div class="wf-book-grid">${booksHtml}</div>
        </div>

        <div class="wf-panel">
          <div class="wf-panel-head">
            <h3 class="wf-panel-title">🔥 「${esc(bookInfo.name)}」考频分档筛选</h3>
            <span class="wf-panel-sub">已选 ${stats.activeTotal} 条</span>
          </div>
          <div class="wf-tier-grid">${tiersHtml}</div>
          <div style="margin-top:12px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
            ${bookInfo.id === 'zhongkao' ? `
              <button type="button" class="wf-pill-btn ${p.includePhrases ? 'active' : ''}" onclick="window.ZxWordFlow.togglePhrases()">
                ${p.includePhrases ? '✅ 已加入高频短语' : '➕ 可选加入高频短语'}（${stats.phraseTotal} 条）
              </button>
            ` : `<span style="font-size:12px;color:#64748b;font-weight:700;">✨ 词频按 BNC/COCA 真实语料排序，越常考越靠前</span>`}
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="wf-pill-btn" onclick="window.ZxWordFlow.openBook('seen')">👀 刷过待熟 (${stats.bookSeenNotKnown})</button>
              <button type="button" class="wf-pill-btn" onclick="window.ZxWordFlow.openBook('ok')">✓ 已标会了 (${Math.max(0, stats.bookKnown - stats.bookCut)})</button>
              <button type="button" class="wf-pill-btn" onclick="window.ZxWordFlow.openBook('cut')">⚡ 已斩熟词 (${stats.bookCut})</button>
            </div>
          </div>
        </div>

        <div class="wf-panel">
          <div class="wf-panel-head">
            <h3 class="wf-panel-title">🎛️ 刷词方式与英中连读偏好</h3>
            <span class="wf-panel-sub">${authHint}</span>
          </div>
          <div class="wf-pref-row">
            <div class="wf-pref-group">
              <span class="wf-pref-label">模式</span>
              <button type="button" class="wf-pill-btn ${p.mode === 'manual' ? 'active' : ''}" onclick="window.ZxWordFlow.setPref('mode','manual')">🖐️ 纯手动上下刷（默认）</button>
              <button type="button" class="wf-pill-btn ${p.mode === 'auto' ? 'active' : ''}" onclick="window.ZxWordFlow.setPref('mode','auto')">🌊 读完自动换卡</button>
            </div>
            <div class="wf-pref-group">
              <span class="wf-pref-label">朗读</span>
              <button type="button" class="wf-pill-btn ${p.autoAudio ? 'active' : ''}" onclick="window.ZxWordFlow.setPref('autoAudio',${!p.autoAudio})">${p.autoAudio ? '🔊 读英文' : '🔇 英文静音'}</button>
              <button type="button" class="wf-pill-btn ${p.readCn ? 'active' : ''}" onclick="window.ZxWordFlow.setPref('readCn',${!p.readCn})">${p.readCn ? '🗣️ 读纯中文' : '🔇 不读中文'}</button>
              <button type="button" class="wf-pill-btn ${p.accent === 'uk' ? 'active' : ''}" onclick="window.ZxWordFlow.setPref('accent','uk')">英音</button>
              <button type="button" class="wf-pill-btn ${p.accent === 'us' ? 'active' : ''}" onclick="window.ZxWordFlow.setPref('accent','us')">美音</button>
            </div>
            <div class="wf-pref-group">
              <span class="wf-pref-label">排序</span>
              <button type="button" class="wf-pill-btn ${p.sort === 'freq' ? 'active' : ''}" onclick="window.ZxWordFlow.setPref('sort','freq')">🔥 考频+记忆曲线</button>
              <button type="button" class="wf-pill-btn ${p.sort === 'unseen' ? 'active' : ''}" onclick="window.ZxWordFlow.setPref('sort','unseen')">🆕 少见优先</button>
              <button type="button" class="wf-pill-btn ${p.sort === 'random' ? 'active' : ''}" onclick="window.ZxWordFlow.setPref('sort','random')">🔀 随机</button>
            </div>
          </div>
          <div class="wf-key-guide">
            <span><kbd class="wf-kbd">上滑</kbd> / <kbd class="wf-kbd">↓</kbd> / <kbd class="wf-kbd">空格</kbd> / 滚轮：自然刷下一张</span>
            <span><kbd class="wf-kbd">下滑</kbd> / <kbd class="wf-kbd">↑</kbd>：回看上一张</span>
            <span><kbd class="wf-kbd">双击卡片</kbd> / <kbd class="wf-kbd">←</kbd> / <kbd class="wf-kbd">→</kbd>：标为「✓ 会了」（1→2→4→7→15→30天复习）</span>
            <span><kbd class="wf-kbd">X</kbd>：彻底斩掉</span>
            <span><kbd class="wf-kbd">E</kbd>：例句/英解</span>
            <span><kbd class="wf-kbd">R</kbd>：重读</span>
            <span><kbd class="wf-kbd">Z</kbd>：撤回</span>
          </div>
        </div>

        <div class="wf-panel">
          <div class="wf-panel-head">
            <h3 class="wf-panel-title">📋 每次刷词计数流水</h3>
            <span class="wf-panel-sub">最近 ${recentSessions.length} 次 · 最多存档 ${MAX_SESSIONS_KEEP} 次</span>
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
    selectBook: (bookId) => {
      _loadingBookErr = '';
      wfState.prefs.bookId = bookId;
      saveState();
      if (!getCachedDeck(bookId)) ensureBookLoaded(bookId, true);
      else renderWordFlowView();
    },
    requestExit,
    cancelExit,
    confirmExit,
    next: () => triggerTransition('seen'),
    prev: () => goBackPreviousCard(false),
    markKnown: triggerMarkKnownWithBurst,
    cut: () => triggerTransition('cut'),
    undo: () => goBackPreviousCard(true),
    replay: replayCurrentCardFull,
    toggleEx: toggleExampleBox,
    togglePause: toggleAutoPause,
    toggleSettings: () => {
      SESSION.settingsOpen = !SESSION.settingsOpen;
      if (SESSION.settingsOpen) { clearAutoNextTimer(); stopAllAudio(); }
      else if (wfState.prefs.mode === 'auto' && !SESSION.paused) scheduleAutoAdvanceIfEnabled();
      renderStageOverlays();
    },
    toggleFullscreen: () => {
      try {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
        else document.exitFullscreen && document.exitFullscreen().catch(() => {});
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
      renderCurrentCard(k === 'accent' || k === 'readCn' || k === 'cnRate');
    },
    openBook: openWordBook,
    closeBook: closeWordBook,
    setBookQuery: (val) => { _bookQuery = String(val || ''); updateBookRowsOnly(); },
    restore: restoreWordToFlow,
    speakWord: (en, cn) => {
      unlockAudio();
      stopAllAudio();
      const tok = _audioToken;
      if (cn && wfState.prefs.readCn) prefetchChineseTts(cn);
      let cnStarted = false;
      const runCn = () => {
        if (cnStarted || tok !== _audioToken || !cn || !wfState.prefs.readCn) return;
        cnStarted = true;
        playChineseMeaningOnly(cn, tok);
      };
      playEnglishOnce(en, wfState.prefs.accent || 'uk', tok, runCn, runCn);
    },
    _debug: { SESSION, getState: () => wfState, extractCleanChineseForTts, getCatalog, cnBlobCache: _cnBlobCache, prefetchChineseTts }
  };
})();
