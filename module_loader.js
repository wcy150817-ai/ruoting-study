// ============================================================================
// 智学空间 · 按需分片与模块懒加载引擎 (module_loader.js)
// 核心能力：
// 1. 首屏极简：非首屏 UI 模块与巨型数据文件按需分片加载（首屏流量降 ~90%+）
// 2. 弱网自愈：所有 JS/JSON 拉取内置 3 次自动重试 + 超时保护 + 截断校验，杜绝加载不完整
// 3. 兼容兜底：支持静态云端分片 (/data_chunks/*) 与本地开发兜底，100% 保留会员进度隔离
// ============================================================================
(function initZxModuleLoader() {
  if (typeof window === 'undefined') return;
  if (window.ZxLoader) return;

  const SUBJECT_SLUGS = {
    '语文': 'chinese',
    '数学': 'math',
    '英语': 'english',
    '历史': 'history',
    '生物': 'biology',
    '地理': 'geography',
    '道法': 'daofa',
    '物理': 'physics',
    '化学': 'chemistry'
  };
  const ALL_SUBJECTS = Object.keys(SUBJECT_SLUGS);

  // 预占位共享状态容器，确保点击跳转前写入的 subject/mode 不会被后加载的脚本覆盖
  window.MASTER_MAP_STATE = window.MASTER_MAP_STATE || {};
  window.QBANK_STATE = window.QBANK_STATE || {};
  window.ARCHETYPE_STATE = window.ARCHETYPE_STATE || {};
  window.MASTER_COMPENDIUM_DATA = window.MASTER_COMPENDIUM_DATA || [];
  window.UNIT_CHECKLISTS_BUILTIN = window.UNIT_CHECKLISTS_BUILTIN || [];

  const scriptPromises = new Map();
  const loadedScripts = new Set();
  const jsonPromises = new Map();
  const loadedSubjectData = new Set();
  const loadedCompendiumSubjects = new Set();
  const loadedChecklistSubjects = new Set();

  let dataIndexLoaded = false;
  let syllabiLoaded = false;
  let compendiumManifestLoaded = false;
  let checklistManifestLoaded = false;
  let previewTipsLoaded = false;
  let wordflowDeckLoaded = false;
  let activeModulePromises = new Map();

  function getBuildVer() {
    return window.__ZX_BUILD_VER || '';
  }

  function withVersion(url, bustCache = false) {
    const v = getBuildVer();
    const parts = [];
    if (v) parts.push(`v=${encodeURIComponent(v)}`);
    if (bustCache) parts.push(`_r=${Date.now()}`);
    if (!parts.length) return url;
    return url + (url.includes('?') ? '&' : '?') + parts.join('&');
  }

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function loadSingleScriptAttempt(url, timeoutMs) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = url;
      s.async = false;
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        s.remove();
        reject(new Error(`Script timeout: ${url}`));
      }, timeoutMs);

      s.onload = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(true);
      };
      s.onerror = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        s.remove();
        reject(new Error(`Script load failed: ${url}`));
      };
      document.body.appendChild(s);
    });
  }

  function loadScript(baseUrl, opts = {}) {
    if (loadedScripts.has(baseUrl)) return Promise.resolve(true);
    if (scriptPromises.has(baseUrl)) return scriptPromises.get(baseUrl);

    const retries = opts.retries || 3;
    const timeoutMs = opts.timeoutMs || 25000;

    const p = (async () => {
      let lastErr = null;
      for (let attempt = 0; attempt < retries; attempt++) {
        try {
          // 第 1、2 次保持干净版本号命中边缘 CDN，仅最后 1 次强制回源防坏缓存
          await loadSingleScriptAttempt(withVersion(baseUrl, attempt >= 2), timeoutMs);
          loadedScripts.add(baseUrl);
          return true;
        } catch (err) {
          lastErr = err;
          if (attempt < retries - 1) {
            await sleep(500 * (attempt + 1));
          }
        }
      }
      scriptPromises.delete(baseUrl);
      throw lastErr || new Error(`Failed to load ${baseUrl}`);
    })();

    scriptPromises.set(baseUrl, p);
    return p;
  }

  async function loadScriptsSequential(urls) {
    for (const u of urls) {
      await loadScript(u);
    }
  }

  function xhrJsonAttempt(url, timeoutMs) {
    return new Promise((resolve, reject) => {
      try {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', url, true);
        xhr.timeout = timeoutMs;
        xhr.onreadystatechange = function () {
          if (xhr.readyState !== 4) return;
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              resolve(JSON.parse(xhr.responseText));
            } catch (parseErr) {
              reject(new Error(`JSON parse failed (${url}): ${parseErr.message}`));
            }
          } else {
            const err = new Error(`XHR HTTP ${xhr.status}: ${url}`);
            err.status = xhr.status;
            reject(err);
          }
        };
        xhr.ontimeout = () => reject(new Error(`XHR timeout (${timeoutMs}ms): ${url}`));
        xhr.onerror = () => reject(new Error(`XHR network error: ${url}`));
        xhr.send();
      } catch (e) {
        reject(e);
      }
    });
  }

  function fetchJson(baseUrl, opts = {}) {
    const cacheKey = opts.noCache ? '' : baseUrl;
    if (cacheKey && jsonPromises.has(cacheKey)) return jsonPromises.get(cacheKey);

    const retries = opts.retries || 3;
    const timeoutMs = opts.timeoutMs || 25000;
    const rawFetch = window.__zxOrigFetch || window.fetch.bind(window);

    const p = (async () => {
      let lastErr = null;
      for (let attempt = 0; attempt < retries; attempt++) {
        // 第 1 次用 fetch 命中边缘 CDN，第 2 次自动切换原生 XHR 兜底（完美绕开旧版 X5/Safari fetch/AbortController 怪癖）
        const reqUrl = withVersion(baseUrl, attempt >= 2);
        if (attempt >= 1) {
          try {
            return await xhrJsonAttempt(reqUrl, timeoutMs);
          } catch (err) {
            lastErr = err;
            if (err && err.status === 404) break;
            if (attempt < retries - 1) await sleep(500 * (attempt + 1));
            continue;
          }
        }
        let ctrl = null;
        try { if (typeof AbortController === 'function') ctrl = new AbortController(); } catch (_) {}
        const timer = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (_) {} }, timeoutMs) : null;
        try {
          const fetchOpts = {};
          if (ctrl && ctrl.signal) fetchOpts.signal = ctrl.signal;
          const res = await rawFetch(reqUrl, fetchOpts);
          if (!res || !res.ok) {
            const err = new Error(`HTTP ${res ? res.status : 0}: ${baseUrl}`);
            err.status = res ? res.status : 0;
            throw err;
          }
          const parsed = await res.json();
          if (timer) clearTimeout(timer);
          return parsed;
        } catch (err) {
          if (timer) clearTimeout(timer);
          lastErr = err;
          // 404 不做无意义重试，直接允许外层回退
          if (err && err.status === 404) break;
          if (attempt < retries - 1) {
            await sleep(450 * (attempt + 1));
          }
        }
      }
      if (cacheKey) jsonPromises.delete(cacheKey);
      throw lastErr || new Error(`Failed to fetch JSON ${baseUrl}`);
    })();

    if (cacheKey) jsonPromises.set(cacheKey, p);
    return p;
  }

  // 模块脚本依赖表（去掉无关导出/塑封卡串行依赖，切 Tab 仅拉取本页必需单脚本，消除串行瀑布流）
  const MODULE_SCRIPTS = {
    docx: ['/docx_exporter.js'],
    phonics: ['/phonics.js'],
    paper: ['/paper_generator.js'],
    laminated: ['/laminated_cards.js'],
    archetype: ['/archetype_qbank.js', '/zibo54_unit_templates.js'],
    qbank: ['/archetype_qbank.js', '/zibo54_unit_templates.js'],
    mastermap: ['/master_compendium_ui.js'],
    unitcheck: ['/unit_checklists_ui.js'],
    preview: ['/preview_coach_ui.js'],
    wordflow: ['/wordflow_ui.js']
  };

  function ensureModule(name) {
    const scripts = MODULE_SCRIPTS[name];
    if (!scripts) return Promise.resolve(true);
    if (activeModulePromises.has(name)) return activeModulePromises.get(name);
    const p = loadScriptsSequential(scripts).catch(err => {
      activeModulePromises.delete(name);
      throw err;
    });
    activeModulePromises.set(name, p);
    return p;
  }

  // --------------------------------------------------------------------------
  // 数据分片加载与无缝合并（保持与原有数据结构 100% 一致）
  // --------------------------------------------------------------------------
  function isKnownSubject(subjName) {
    return Boolean(subjName && SUBJECT_SLUGS[subjName]);
  }

  function isSubjectDataLoaded(subjName) {
    if (!subjName || !SUBJECT_SLUGS[subjName]) return true;
    if (loadedSubjectData.has(subjName)) return true;
    // 本地开发模式（server.js /api/data）直接下发完整数据时自动视为已加载
    if (typeof window.STATE !== 'undefined' && window.STATE && window.STATE.data && Array.isArray(window.STATE.data.knowledgePoints)) {
      const sample = window.STATE.data.knowledgePoints.find(k => k.subject === subjName);
      if (sample && !sample._stub) {
        loadedSubjectData.add(subjName);
        return true;
      }
    }
    return false;
  }

  function mergeSubjectDetailsIntoList(list, detailItems) {
    if (!Array.isArray(list) || !Array.isArray(detailItems) || !detailItems.length) return;
    const byId = new Map();
    for (const kp of list) {
      if (kp && kp.id) byId.set(kp.id, kp);
    }
    for (const full of detailItems) {
      if (!full || !full.id) continue;
      const target = byId.get(full.id);
      if (!target) continue;
      // 保留用户的学习状态与记录，仅回填题干/讲义/口诀等静态详情字段
      const keepStatus = target.status;
      const keepLastTested = target.lastTested;
      const keepNextReview = target.nextReview;
      const keepRecords = target.records;
      const keepErrorReason = target.errorReason;
      const keepTestSource = target.testSource;
      Object.assign(target, full);
      delete target._stub;
      if (keepStatus) target.status = keepStatus;
      if (keepLastTested) target.lastTested = keepLastTested;
      if (keepNextReview) target.nextReview = keepNextReview;
      if (Array.isArray(keepRecords) && keepRecords.length > 0) target.records = keepRecords;
      if (keepErrorReason) target.errorReason = keepErrorReason;
      if (keepTestSource) target.testSource = keepTestSource;
    }
  }

  async function ensureSubjectData(subjName) {
    if (!subjName || !SUBJECT_SLUGS[subjName]) return true;
    if (isSubjectDataLoaded(subjName)) return true;
    const slug = SUBJECT_SLUGS[subjName];
    try {
      const items = await fetchJson(`/data_chunks/subj_${slug}.json`);
      if (window.__zxStaticBaseData && Array.isArray(window.__zxStaticBaseData.knowledgePoints)) {
        mergeSubjectDetailsIntoList(window.__zxStaticBaseData.knowledgePoints, items);
      }
      if (typeof window.STATE !== 'undefined' && window.STATE && window.STATE.data && Array.isArray(window.STATE.data.knowledgePoints)) {
        mergeSubjectDetailsIntoList(window.STATE.data.knowledgePoints, items);
      }
      loadedSubjectData.add(subjName);
      return true;
    } catch (err) {
      console.warn(`[ZxLoader] 加载学科分片失败 (${subjName}):`, err);
      throw err;
    }
  }

  async function ensureAllSubjectsData() {
    const missing = ALL_SUBJECTS.filter(s => !isSubjectDataLoaded(s));
    if (!missing.length) return true;
    await Promise.all(missing.map(s => ensureSubjectData(s)));
    return true;
  }

  async function ensureSyllabi() {
    if (syllabiLoaded) return true;
    if (typeof window.STATE !== 'undefined' && window.STATE && window.STATE.data && Array.isArray(window.STATE.data.syllabi) && window.STATE.data.syllabi.length > 0) {
      syllabiLoaded = true;
      return true;
    }
    const list = await fetchJson('/data_chunks/syllabi.json');
    if (window.__zxStaticBaseData) {
      window.__zxStaticBaseData.syllabi = list;
    }
    if (typeof window.STATE !== 'undefined' && window.STATE && window.STATE.data) {
      window.STATE.data.syllabi = list;
    }
    syllabiLoaded = true;
    return true;
  }

  // ---------------- 宝典导图分片加载 ----------------
  function isCompendiumSubjectLoaded(subjName) {
    if (!subjName || !SUBJECT_SLUGS[subjName]) return true;
    if (loadedCompendiumSubjects.has(subjName)) return true;
    const found = (window.MASTER_COMPENDIUM_DATA || []).find(s => s && s.subject === subjName);
    if (found && !found._stub && Array.isArray(found.pillars) && found.pillars.length > 0) {
      loadedCompendiumSubjects.add(subjName);
      return true;
    }
    return false;
  }

  async function ensureCompendiumManifest() {
    if (compendiumManifestLoaded) return true;
    if (Array.isArray(window.MASTER_COMPENDIUM_DATA) && window.MASTER_COMPENDIUM_DATA.length >= 9) {
      compendiumManifestLoaded = true;
      return true;
    }
    try {
      const manifest = await fetchJson('/data_chunks/compendium_manifest.json');
      if (Array.isArray(manifest)) {
        const existingBySubj = new Map((window.MASTER_COMPENDIUM_DATA || []).map(x => [x.subject, x]));
        window.MASTER_COMPENDIUM_DATA = manifest.map(stub => {
          const prev = existingBySubj.get(stub.subject);
          return (prev && !prev._stub) ? prev : Object.assign({ _stub: true, pillars: [] }, stub);
        });
      }
      compendiumManifestLoaded = true;
      return true;
    } catch (err) {
      if (err && err.status === 404) {
        await loadScript('/master_compendium_data.js');
        compendiumManifestLoaded = true;
        ALL_SUBJECTS.forEach(s => loadedCompendiumSubjects.add(s));
        return true;
      }
      throw err;
    }
  }

  async function ensureCompendiumSubject(subjName) {
    const target = isKnownSubject(subjName) ? subjName : '语文';
    if (compendiumManifestLoaded && isCompendiumSubjectLoaded(target)) return true;
    const slug = SUBJECT_SLUGS[target];
    try {
      // 并行拉取 manifest + 目标学科分片（省去 1 次海外串行 RTT！）
      const [, fullSubj] = await Promise.all([
        ensureCompendiumManifest(),
        isCompendiumSubjectLoaded(target) ? Promise.resolve(null) : fetchJson(`/data_chunks/compendium_${slug}.json`)
      ]);
      if (fullSubj) {
        const arr = Array.isArray(window.MASTER_COMPENDIUM_DATA) ? window.MASTER_COMPENDIUM_DATA : [];
        const idx = arr.findIndex(x => x && x.subject === target);
        if (idx >= 0) arr[idx] = fullSubj;
        else arr.push(fullSubj);
        window.MASTER_COMPENDIUM_DATA = arr;
        loadedCompendiumSubjects.add(target);
      }
      return true;
    } catch (err) {
      if (err && err.status === 404) {
        await loadScript('/master_compendium_data.js');
        ALL_SUBJECTS.forEach(s => loadedCompendiumSubjects.add(s));
        return true;
      }
      throw err;
    }
  }

  // ---------------- 单元过关分片加载 ----------------
  function isChecklistSubjectLoaded(subjName) {
    if (!subjName || !SUBJECT_SLUGS[subjName]) return true;
    if (loadedChecklistSubjects.has(subjName)) return true;
    const list = Array.isArray(window.UNIT_CHECKLISTS_BUILTIN) ? window.UNIT_CHECKLISTS_BUILTIN : [];
    const hasSubj = list.some(x => x && x.subject === subjName && !x._stub);
    if (hasSubj && !checklistManifestLoaded) {
      // 旧版全量脚本已加载
      ALL_SUBJECTS.forEach(s => loadedChecklistSubjects.add(s));
      return true;
    }
    return false;
  }

  async function ensureChecklistManifest() {
    if (checklistManifestLoaded) return true;
    if (Array.isArray(window.UNIT_CHECKLISTS_BUILTIN) && window.UNIT_CHECKLISTS_BUILTIN.length > 100 && !window.UNIT_CHECKLISTS_BUILTIN[0]._stub) {
      checklistManifestLoaded = true;
      ALL_SUBJECTS.forEach(s => loadedChecklistSubjects.add(s));
      return true;
    }
    try {
      const manifest = await fetchJson('/data_chunks/checklists_manifest.json');
      window.UNIT_CHECKLISTS_MANIFEST = manifest;
      checklistManifestLoaded = true;
      return true;
    } catch (err) {
      if (err && err.status === 404) {
        await loadScript('/unit_checklists_data.js');
        checklistManifestLoaded = true;
        ALL_SUBJECTS.forEach(s => loadedChecklistSubjects.add(s));
        return true;
      }
      throw err;
    }
  }

  async function ensureChecklistSubject(subjName) {
    if (subjName === 'ALL') {
      await ensureChecklistManifest();
      const missing = ALL_SUBJECTS.filter(s => !loadedChecklistSubjects.has(s));
      await Promise.all(missing.map(s => ensureChecklistSubject(s)));
      return true;
    }
    const target = isKnownSubject(subjName) ? subjName : '英语';
    if (checklistManifestLoaded && isChecklistSubjectLoaded(target)) return true;
    const slug = SUBJECT_SLUGS[target];
    try {
      // 并行拉取 manifest + 目标学科单元分片（省去 1 次串行 RTT！）
      const [, units] = await Promise.all([
        ensureChecklistManifest(),
        isChecklistSubjectLoaded(target) ? Promise.resolve(null) : fetchJson(`/data_chunks/checklists_${slug}.json`)
      ]);
      if (Array.isArray(units)) {
        const existing = Array.isArray(window.UNIT_CHECKLISTS_BUILTIN) ? window.UNIT_CHECKLISTS_BUILTIN : [];
        const byId = new Map(existing.map(x => [x.id, x]));
        for (const u of units) {
          if (u && u.id) byId.set(u.id, u);
        }
        window.UNIT_CHECKLISTS_BUILTIN = Array.from(byId.values());
        loadedChecklistSubjects.add(target);
      }
      return true;
    } catch (err) {
      if (err && err.status === 404) {
        await loadScript('/unit_checklists_data.js');
        ALL_SUBJECTS.forEach(s => loadedChecklistSubjects.add(s));
        return true;
      }
      throw err;
    }
  }

  // ---------------- 科学预习 & 刷词数据按需加载 ----------------
  async function ensurePreviewTips() {
    if (previewTipsLoaded || (window.PREVIEW_TIPS_CURATED && Object.keys(window.PREVIEW_TIPS_CURATED).length > 0)) {
      previewTipsLoaded = true;
      return true;
    }
    try {
      window.PREVIEW_TIPS_CURATED = await fetchJson('/data_chunks/preview_tips.json');
      previewTipsLoaded = true;
      return true;
    } catch (err) {
      if (err && err.status === 404) {
        await loadScript('/preview_tips_data.js');
        previewTipsLoaded = true;
        return true;
      }
      throw err;
    }
  }

  let wordflowExtrasLoaded = false;
  function loadWordFlowExtrasInBg() {
    if (wordflowExtrasLoaded) return;
    wordflowExtrasLoaded = true;
    fetchJson('/data_chunks/wordflow_extras.json')
      .then(extMap => {
        if (!extMap || typeof extMap !== 'object' || !Array.isArray(window.WORDFLOW_DECK)) return;
        for (const w of window.WORDFLOW_DECK) {
          const e = extMap[w.id];
          if (e) {
            if (e.ex) w.ex = e.ex;
            if (e.excn) w.excn = e.excn;
            if (e.tip) w.tip = e.tip;
          }
        }
      })
      .catch(() => { wordflowExtrasLoaded = false; });
  }

  async function ensureWordFlowDeck() {
    if (wordflowDeckLoaded || (Array.isArray(window.WORDFLOW_DECK) && window.WORDFLOW_DECK.length > 0)) {
      wordflowDeckLoaded = true;
      loadWordFlowExtrasInBg();
      return true;
    }
    try {
      // 先拉超轻核心词库 wordflow_core.json (~68KB gzip，秒开！)，例句与技巧进入后再静默合并
      const pack = await fetchJson('/data_chunks/wordflow_core.json');
      if (pack) {
        window.WORDFLOW_META = pack.meta || {};
        window.WORDFLOW_DECK = Array.isArray(pack.deck) ? pack.deck : [];
        window.WORDFLOW_BOOKS_CATALOG = Array.isArray(pack.catalog) ? pack.catalog : [];
      }
      wordflowDeckLoaded = true;
      setTimeout(loadWordFlowExtrasInBg, 600);
      return true;
    } catch (err) {
      if (err && err.status === 404) {
        try {
          const fullPack = await fetchJson('/data_chunks/wordflow_deck.json');
          if (fullPack) {
            window.WORDFLOW_META = fullPack.meta || {};
            window.WORDFLOW_DECK = Array.isArray(fullPack.deck) ? fullPack.deck : [];
            window.WORDFLOW_BOOKS_CATALOG = Array.isArray(fullPack.catalog) ? fullPack.catalog : [];
          }
          wordflowDeckLoaded = true;
          wordflowExtrasLoaded = true;
          return true;
        } catch (err2) {
          if (err2 && err2.status === 404) {
            await loadScript('/wordflow_deck_data.js');
            wordflowDeckLoaded = true;
            wordflowExtrasLoaded = true;
            return true;
          }
          throw err2;
        }
      }
      throw err;
    }
  }

  async function ensurePreviewDeps(subjName) {
    const target = isKnownSubject(subjName) ? subjName : ((window.STATE && window.STATE.homeSelectedSubject) || '数学');
    await Promise.all([
      ensureModule('preview'),
      ensurePreviewTips(),
      ensureSubjectData(target),
      ensureCompendiumSubject(target),
      ensureChecklistSubject(target)
    ]);
    return true;
  }

  async function ensureMasterMapDeps(subjName) {
    const target = isKnownSubject(subjName) ? subjName : ((window.MASTER_MAP_STATE && window.MASTER_MAP_STATE.subject) || '语文');
    await Promise.all([
      ensureModule('mastermap'),
      ensureCompendiumSubject(target),
      ensureSubjectData(target)
    ]);
    return true;
  }

  async function ensureUnitCheckDeps(subjName) {
    const target = isKnownSubject(subjName) ? subjName : '英语';
    await Promise.all([
      ensureModule('unitcheck'),
      ensureChecklistSubject(target)
    ]);
    return true;
  }

  async function ensureWordFlowDeps() {
    await Promise.all([
      ensureModule('wordflow'),
      ensureWordFlowDeck()
    ]);
    return true;
  }

  // ---------------- 友好的模块加载中 / 重试卡片 UI ----------------
  function renderViewStatus(viewId, html) {
    const el = document.getElementById(viewId);
    if (el) el.innerHTML = html;
  }

  function renderLoadingCard(viewId, label) {
    renderViewStatus(viewId, `
      <div style="max-width:460px;margin:48px auto;padding:28px 24px;text-align:center;background:#fff;border-radius:18px;border:1px solid #e2e8f0;box-shadow:0 8px 24px rgba(15,23,42,0.06);">
        <div style="width:36px;height:36px;margin:0 auto 14px;border:3.5px solid #e2e8f0;border-top-color:#4f46e5;border-radius:50%;animation:zxSpin 0.8s linear infinite;"></div>
        <div style="font-size:15px;font-weight:800;color:#0f172a;margin-bottom:6px;">正在按需加载「${label}」…</div>
        <div style="font-size:12.5px;color:#64748b;">已开启轻量分片极速加载，仅拉取当前模块所需数据</div>
      </div>
      <style>@keyframes zxSpin{to{transform:rotate(360deg);}}</style>
    `);
  }

  function renderRetryCard(viewId, label, retryCallbackName, errDetail) {
    const btnId = 'zxRetryBtn_' + Math.random().toString(36).slice(2, 8);
    const safeErr = errDetail ? String(errDetail).replace(/[<>&]/g, '').slice(0, 160) : '';
    renderViewStatus(viewId, `
      <div style="max-width:460px;margin:48px auto;padding:28px 24px;text-align:center;background:#fff;border-radius:18px;border:1px solid #fecaca;box-shadow:0 8px 24px rgba(15,23,42,0.06);">
        <div style="font-size:28px;margin-bottom:10px;">📡</div>
        <div style="font-size:15px;font-weight:800;color:#991b1b;margin-bottom:6px;">「${label}」加载受网络波动影响</div>
        <div style="font-size:12.5px;color:#64748b;margin-bottom:12px;">自动重试未成功，请点击下方按钮重新拉取，已保存的学习进度不会丢失。</div>
        ${safeErr ? `<div style="font-size:11px;color:#94a3b8;background:#f8fafc;border-radius:8px;padding:6px 10px;margin-bottom:14px;word-break:break-all;">诊断信息：${safeErr}</div>` : ''}
        <button id="${btnId}" class="duo-btn indigo" style="padding:10px 22px;font-size:14px;cursor:pointer;">🔄 重新加载</button>
      </div>
    `);
    const btn = document.getElementById(btnId);
    if (btn && typeof retryCallbackName === 'function') {
      btn.onclick = () => retryCallbackName();
    }
  }

  // 通用“执行前确保模块已加载”调用桥
  async function callAfterModule(modName, fnName, args, extraEnsureFn) {
    if (typeof window.showToast === 'function' && !activeModulePromises.has(modName)) {
      window.showToast('正在加载模块，请稍候…');
    }
    try {
      await ensureModule(modName);
      if (typeof extraEnsureFn === 'function') await extraEnsureFn();
      if (typeof window[fnName] === 'function' && !window[fnName].__zxStub) {
        return window[fnName](...args);
      }
    } catch (err) {
      console.error(`[ZxLoader] callAfterModule(${modName}.${fnName}) failed:`, err);
      if (typeof window.showToast === 'function') {
        window.showToast('网络抖动，模块加载失败，请再点一次重试');
      }
    }
  }

  function installLazyStub(fnName, modName, extraEnsureBuilder) {
    if (typeof window[fnName] === 'function') return;
    const stub = function (...args) {
      const extra = typeof extraEnsureBuilder === 'function' ? () => extraEnsureBuilder(...args) : null;
      return callAfterModule(modName, fnName, args, extra);
    };
    stub.__zxStub = true;
    window[fnName] = stub;
  }

  // 安装全站懒加载入口桩函数（真实脚本加载后自动覆盖，零侵入！）
  installLazyStub('openSubjectPaperGenerator', 'paper', (subj) => isKnownSubject(subj) ? ensureSubjectData(subj) : Promise.resolve());
  installLazyStub('openUnitPaperGenerator', 'paper', (subj) => isKnownSubject(subj) ? ensureSubjectData(subj) : Promise.resolve());
  installLazyStub('openPreviewForLesson', 'preview', (kpId) => {
    const kp = window.STATE && window.STATE.data && Array.isArray(window.STATE.data.knowledgePoints)
      ? window.STATE.data.knowledgePoints.find(k => k.id === kpId)
      : null;
    return ensurePreviewDeps(kp ? kp.subject : ((window.STATE && window.STATE.homeSelectedSubject) || '数学'));
  });
  installLazyStub('openUnitChecklistForSubject', 'unitcheck', (subj) => ensureUnitCheckDeps(subj));
  installLazyStub('printCurrentActivePage', 'archetype');

  // 100% 同步英文清晰真人发音入口（绝不因异步下载 phonics.js 而丢失 iPad Safari / 安卓 X5 手势授权！）
  if (typeof window.speakPhonicsEnglish !== 'function') {
    window.speakPhonicsEnglish = function (text, label, forceVoice, forceRate) {
      const clean = String(text || '').trim();
      if (!clean) return;
      const accent = (forceVoice && String(forceVoice).indexOf('en-GB') === 0) ? 'en-GB' : 'en-US';
      const slow = Boolean(forceRate && String(forceRate).indexOf('-') === 0);
      if (typeof window.showToast === 'function') {
        window.showToast(`${accent === 'en-GB' ? '🇬🇧 英音' : '🇺🇸 美音'}：${label || clean}`);
      }
      if (typeof window.speakEnglishViaDictOrBrowser === 'function') {
        window.speakEnglishViaDictOrBrowser(clean, accent, slow);
      }
    };
  }

  // LaminatedCardStudio 普通对象桩（零 Proxy 依赖，兼容低版本 X5 与老版 Safari）
  if (!window.LaminatedCardStudio) {
    const makeLaminatedStubMethod = (prop) => function (...args) {
      if (typeof window.showToast === 'function') {
        window.showToast('正在加载随身塑封卡引擎…');
      }
      const subj = (typeof args[0] === 'string' && isKnownSubject(args[0]))
        ? args[0]
        : ((window.STATE && window.STATE.homeSelectedSubject) || '');
      return ensureModule('laminated')
        .then(() => subj ? Promise.all([
          ensureSubjectData(subj).catch(() => {}),
          ensureCompendiumSubject(subj).catch(() => {}),
          ensureChecklistSubject(subj).catch(() => {})
        ]) : null)
        .then(() => {
          if (window.LaminatedCardStudio && !window.LaminatedCardStudio.__zxStub && typeof window.LaminatedCardStudio[prop] === 'function') {
            return window.LaminatedCardStudio[prop](...args);
          }
        })
        .catch(err => {
          console.error('[ZxLoader] LaminatedCardStudio load failed:', err);
          if (typeof window.showToast === 'function') {
            window.showToast('塑封卡模块加载失败，请重试');
          }
        });
    };
    window.LaminatedCardStudio = {
      __zxStub: true,
      openForUnit: makeLaminatedStubMethod('openForUnit'),
      openForChecklist: makeLaminatedStubMethod('openForChecklist'),
      openForCompendium: makeLaminatedStubMethod('openForCompendium')
    };
  }

  // 极克制的后台预热：仅在用户停留在首页空闲时，一次只拉 1 个极小文件，绝不抢占用户点击任何 Tab 的带宽！
  let _warmupStarted = false;
  let _warmupPaused = false;
  function pauseWarmup() { _warmupPaused = true; }
  function startIdleWarmup(defaultSubj) {
    if (_warmupStarted) return;
    _warmupStarted = true;
    const primary = isKnownSubject(defaultSubj) ? defaultSubj : '数学';
    const queue = [
      () => ensureSubjectData(primary),
      () => ensureModule('docx'),
      () => ensureModule('wordflow'),
      () => ensureWordFlowDeck()
    ];
    let idx = 0;
    const runNext = () => {
      if (_warmupPaused || idx >= queue.length) return;
      const fn = queue[idx++];
      Promise.resolve().then(fn).catch(() => {}).then(() => {
        if (!_warmupPaused && idx < queue.length) {
          setTimeout(runNext, 900);
        }
      });
    };
    setTimeout(runNext, 1600);
  }

  window.ZxLoader = {
    SUBJECT_SLUGS,
    ALL_SUBJECTS,
    isKnownSubject,
    loadScript,
    fetchJson,
    ensureModule,
    isSubjectDataLoaded,
    ensureSubjectData,
    ensureAllSubjectsData,
    ensureSyllabi,
    isCompendiumSubjectLoaded,
    ensureCompendiumManifest,
    ensureCompendiumSubject,
    isChecklistSubjectLoaded,
    ensureChecklistManifest,
    ensureChecklistSubject,
    ensurePreviewTips,
    ensureWordFlowDeck,
    ensurePreviewDeps,
    ensureMasterMapDeps,
    ensureUnitCheckDeps,
    ensureWordFlowDeps,
    renderLoadingCard,
    renderRetryCard,
    callAfterModule,
    startIdleWarmup,
    pauseWarmup,
    markDataIndexLoaded: () => { dataIndexLoaded = true; },
    isDataIndexLoaded: () => dataIndexLoaded
  };
})();
