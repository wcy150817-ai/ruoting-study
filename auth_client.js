// ============================================================================
// 🔐 智学空间 · 云端账户系统 & 跨设备实时同步引擎 (public/auth_client.js)
// 支持：自由注册 / 登录 / 退出 / 修改昵称与学段 / 修改密码 / 多用户严格隔离 /
//       Neon Postgres 云端自动防抖同步 + 离线备份导入导出
// ============================================================================

(function () {
  const SYNC_KEYS = [
    'zx_static_kp_updates_v1',
    'zx_static_custom_questions_v1',
    'zx_mistake_records_v1',
    'ZX_MASTER_MARKS_V1',
    'ZX_UNIT_CHECKLISTS_CUSTOM_V1',
    'ZX_UNIT_CHECKLIST_PROGRESS_V1',
    'ZX_WORDFLOW_STATE_V1',
    'ZX_PREVIEW_RECORDS_V1',
    'ZX_PHONICS_MASTERED_IPA_V1',
    'ZX_SELECTED_SEMESTER_V1',
    'ZX_QUIZ_BATCH_SIZE_V1',
    'ZX_QUESTION_HISTORY_V1',
    'ZX_DAILY_PROGRESS_V1',
    'ZX_SPECIAL_CAMP_STATS_V1',
    'ZIBO_54_CUSTOM_CURRICULUM_V4',
    'ZX_BGM_PREFS_V2'
  ];
  const SYNC_KEY_SET = new Set(SYNC_KEYS);

  const GRADE_OPTIONS = [
    { value: '初一上', label: '初一上（六年级上）' },
    { value: '初一下', label: '初一下（六年级下）' },
    { value: '初二上', label: '初二上（七年级上）' },
    { value: '初二下', label: '初二下（七年级下）' },
    { value: '初三上', label: '初三上（八年级上）' },
    { value: '初三下', label: '初三下（八年级下）' },
    { value: '初四上', label: '初四上（九年级上）' },
    { value: '初四下', label: '初四下（九年级下）' }
  ];

  window.AUTH_STATE = {
    initialized: false,
    user: null,
    syncStatus: 'idle', // 'idle' | 'syncing' | 'synced' | 'error'
    lastSyncAt: null,
    version: 0
  };

  let _isHydrating = false;
  let _pushTimer = null;
  let _dirty = false;
  let _modalMode = 'login'; // 'login' | 'register' | 'profile' | 'password' | 'backup'

  function toast(msg) {
    if (typeof window.showToast === 'function') window.showToast(msg);
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // 监听所有 SYNC_KEYS 写入，自动防抖推送至云端 Neon Postgres
  try {
    const origSetItem = Storage.prototype.setItem;
    const origRemoveItem = Storage.prototype.removeItem;
    Storage.prototype.setItem = function (key, value) {
      origSetItem.call(this, key, value);
      if (this === window.localStorage && !_isHydrating && SYNC_KEY_SET.has(String(key))) {
        schedulePush();
      }
    };
    Storage.prototype.removeItem = function (key) {
      origRemoveItem.call(this, key);
      if (this === window.localStorage && !_isHydrating && SYNC_KEY_SET.has(String(key))) {
        schedulePush();
      }
    };
  } catch (e) {}

  function collectLocalSnapshot() {
    const snap = {};
    for (const k of SYNC_KEYS) {
      try {
        const raw = localStorage.getItem(k);
        if (raw === null || raw === undefined) continue;
        try {
          snap[k] = JSON.parse(raw);
        } catch (_) {
          snap[k] = raw;
        }
      } catch (_) {}
    }
    return snap;
  }

  function hasMeaningfulGuestData() {
    const snap = collectLocalSnapshot();
    const checks = [
      'zx_static_kp_updates_v1',
      'zx_mistake_records_v1',
      'ZX_MASTER_MARKS_V1',
      'ZX_PREVIEW_RECORDS_V1',
      'ZX_UNIT_CHECKLIST_PROGRESS_V1',
      'ZX_WORDFLOW_STATE_V1',
      'zx_static_custom_questions_v1'
    ];
    for (const k of checks) {
      const v = snap[k];
      if (Array.isArray(v) && v.length > 0) return true;
      if (v && typeof v === 'object' && Object.keys(v).length > 0) return true;
    }
    return false;
  }

  function applySnapshotToLocal(snap, fallbackGrade) {
    _isHydrating = true;
    try {
      for (const k of SYNC_KEYS) {
        try { localStorage.removeItem(k); } catch (_) {}
      }
      if (snap && typeof snap === 'object') {
        for (const k of SYNC_KEYS) {
          if (snap[k] === undefined || snap[k] === null) continue;
          const val = typeof snap[k] === 'string' ? snap[k] : JSON.stringify(snap[k]);
          try { localStorage.setItem(k, val); } catch (_) {}
        }
      }
      if (fallbackGrade && !localStorage.getItem('ZX_SELECTED_SEMESTER_V1')) {
        try { localStorage.setItem('ZX_SELECTED_SEMESTER_V1', fallbackGrade); } catch (_) {}
      }
    } finally {
      _isHydrating = false;
    }
    // 同步内存状态（错题本、刷题历史、音标进度、刷词进度、已选学期、缓存静态数据）
    try {
      if (typeof window.__zxResetStaticDataCache === 'function') window.__zxResetStaticDataCache();
      if (typeof window.__zxResetQuestionHistoryCache === 'function') window.__zxResetQuestionHistoryCache();
      if (typeof window.__zxReloadWordFlowFromLocal === 'function') window.__zxReloadWordFlowFromLocal();
      if (window.STATE) {
        const mistakes = JSON.parse(localStorage.getItem('zx_mistake_records_v1') || '[]');
        window.STATE.mistakeRecords = Array.isArray(mistakes) ? mistakes : [];
        if (window.STATE.phonics && typeof window.loadMasteredIpaSet === 'function') {
          window.STATE.phonics.masteredIpa = window.loadMasteredIpaSet();
        }
        const savedSem = localStorage.getItem('ZX_SELECTED_SEMESTER_V1') || fallbackGrade || '初一上';
        if (savedSem && !window.location.hash.includes('sem=')) {
          window.STATE.stageFocus = savedSem;
          if (window.STATE.mesoFilter) window.STATE.mesoFilter.semester = savedSem;
        }
      }
    } catch (_) {}
  }

  async function refreshAppViewsAfterAccountChange() {
    if (typeof window.__zxReloadPreviewFromLocal === 'function') window.__zxReloadPreviewFromLocal();
    if (typeof window.__zxReloadUcFromLocal === 'function') window.__zxReloadUcFromLocal();
    if (typeof window.__zxReloadWordFlowFromLocal === 'function') window.__zxReloadWordFlowFromLocal();
    if (typeof window.__zxResetQuestionHistoryCache === 'function') window.__zxResetQuestionHistoryCache();
    try {
      if (window.STATE && window.STATE.phonics && typeof window.loadMasteredIpaSet === 'function') {
        window.STATE.phonics.masteredIpa = window.loadMasteredIpaSet();
      }
      if (window.MASTER_MAP_STATE) {
        const raw = localStorage.getItem('ZX_MASTER_MARKS_V1');
        window.MASTER_MAP_STATE.marks = raw ? JSON.parse(raw) : {};
      }
    } catch (_) {}
    if (typeof window.reloadVaultData === 'function') {
      await window.reloadVaultData(false);
    }
  }

  function schedulePush() {
    if (!window.AUTH_STATE.user) return;
    _dirty = true;
    window.AUTH_STATE.syncStatus = 'syncing';
    renderAuthAnchor();
    clearTimeout(_pushTimer);
    _pushTimer = setTimeout(() => {
      pushStateNow(false);
    }, 1200);
  }

  async function pushStateNow(showFeedback = false, useKeepalive = false) {
    if (!window.AUTH_STATE.user) return false;
    clearTimeout(_pushTimer);
    _dirty = false;
    window.AUTH_STATE.syncStatus = 'syncing';
    renderAuthAnchor();
    try {
      const state = collectLocalSnapshot();
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        keepalive: Boolean(useKeepalive),
        body: JSON.stringify({ state })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        window.AUTH_STATE.syncStatus = 'synced';
        window.AUTH_STATE.version = data.version || window.AUTH_STATE.version + 1;
        window.AUTH_STATE.lastSyncAt = data.updatedAt || new Date().toISOString();
        renderAuthAnchor();
        if (showFeedback) toast('☁️ 学习记录已实时同步到云端！');
        return true;
      }
      window.AUTH_STATE.syncStatus = 'error';
      renderAuthAnchor();
      if (showFeedback) toast(`⚠️ 云端同步失败：${data.error || '请稍后重试'}`);
      return false;
    } catch (err) {
      window.AUTH_STATE.syncStatus = 'error';
      renderAuthAnchor();
      if (showFeedback) toast('⚠️ 网络异常，已暂存在本机浏览器');
      return false;
    }
  }

  async function pullStateFromCloud(fallbackGrade) {
    if (!window.AUTH_STATE.user) return false;
    window.AUTH_STATE.syncStatus = 'syncing';
    renderAuthAnchor();
    try {
      const res = await fetch('/api/sync', { credentials: 'same-origin' });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        applySnapshotToLocal(data.state || {}, fallbackGrade);
        window.AUTH_STATE.syncStatus = 'synced';
        window.AUTH_STATE.version = data.version || 0;
        window.AUTH_STATE.lastSyncAt = data.updatedAt || new Date().toISOString();
        renderAuthAnchor();
        return true;
      }
    } catch (_) {}
    window.AUTH_STATE.syncStatus = 'error';
    renderAuthAnchor();
    return false;
  }

  // 页面隐藏/离开前尽量冲刷未上传的变更
  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && _dirty && window.AUTH_STATE.user) {
      pushStateNow(false, true);
    }
  });
  window.addEventListener('pagehide', () => {
    if (_dirty && window.AUTH_STATE.user) {
      pushStateNow(false, true);
    }
  });

  // 渲染顶部导航栏用户胶囊
  function renderAuthAnchor() {
    const anchor = document.getElementById('authUserAnchor');
    if (!anchor) return;
    const u = window.AUTH_STATE.user;
    if (!u) {
      anchor.innerHTML = `
        <button type="button" class="auth-pill-btn is-guest" onclick="openAuthModal('login')" title="注册或登录智学空间云端账号，跨设备同步进度与错题本">
          <svg class="ui-svg-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
          <span class="auth-pill-label">登录 / 注册</span>
        </button>
      `;
      return;
    }
    const initial = (u.nickname || u.username || '学').slice(0, 1).toUpperCase();
    const syncDotClass = window.AUTH_STATE.syncStatus === 'syncing'
      ? 'is-syncing'
      : (window.AUTH_STATE.syncStatus === 'error' ? 'is-err' : 'is-ok');
    const syncTitle = window.AUTH_STATE.syncStatus === 'syncing'
      ? '正在云端同步...'
      : (window.AUTH_STATE.syncStatus === 'error' ? '云同步暂不可用，已存本机' : '已实时云端同步');
    anchor.innerHTML = `
      <button type="button" class="auth-pill-btn is-logged-in" onclick="openAuthModal('profile')" title="${esc(u.nickname)}（@${esc(u.username)}）· ${syncTitle}">
        <span class="auth-avatar-chip">${esc(initial)}</span>
        <span class="auth-pill-label">${esc(u.nickname)}</span>
        <span class="auth-sync-dot ${syncDotClass}" aria-label="${syncTitle}"></span>
      </button>
    `;
  }

  function ensureModalRoot() {
    let root = document.getElementById('zxAuthModalRoot');
    if (!root) {
      root = document.createElement('div');
      root.id = 'zxAuthModalRoot';
      root.className = 'zx-auth-modal-backdrop';
      root.onclick = (e) => {
        if (e.target === root) closeAuthModal();
      };
      document.body.appendChild(root);
    }
    return root;
  }

  function renderAuthModal() {
    const root = ensureModalRoot();
    const u = window.AUTH_STATE.user;

    if (!u) {
      const isReg = _modalMode === 'register';
      const showMergeOpt = isReg && hasMeaningfulGuestData();
      const gradeOpts = GRADE_OPTIONS.map(g => `<option value="${g.value}">${g.label}</option>`).join('');
      root.innerHTML = `
        <div class="zx-auth-card" role="dialog" aria-modal="true" aria-label="智学空间账号登录与注册">
          <button type="button" class="zx-auth-close" onclick="closeAuthModal()" aria-label="关闭">✕</button>
          <div class="zx-auth-brand-row">
            <img src="/assets/study_mascot.svg" alt="智学空间" class="zx-auth-logo" />
            <div>
              <h2 class="zx-auth-title">智学空间 · 云端同步账号</h2>
              <p class="zx-auth-sub">注册后自动跨设备同步学习进度、预习问号本与个人错题本</p>
            </div>
          </div>

          <div class="zx-auth-tabs">
            <button type="button" class="zx-auth-tab ${!isReg ? 'active' : ''}" onclick="switchAuthModalTab('login')">账号登录</button>
            <button type="button" class="zx-auth-tab ${isReg ? 'active' : ''}" onclick="switchAuthModalTab('register')">免费注册新账号</button>
          </div>

          <div id="zxAuthErrorBox" class="zx-auth-error" style="display:none;"></div>

          ${!isReg ? `
            <form id="zxLoginForm" class="zx-auth-form" onsubmit="handleAuthLoginSubmit(event)">
              <label class="zx-auth-field">
                <span>账号名</span>
                <input type="text" id="zxLoginUsername" required autocomplete="username" placeholder="请输入注册时的账号名（字母/数字）" />
              </label>
              <label class="zx-auth-field">
                <span>登录密码</span>
                <input type="password" id="zxLoginPassword" required autocomplete="current-password" placeholder="请输入登录密码" />
              </label>
              <button type="submit" id="zxAuthSubmitBtn" class="zx-auth-submit">立即登录并同步云端数据</button>
              <div class="zx-auth-foot-note">还没有账号？<a href="javascript:void(0)" onclick="switchAuthModalTab('register')">30 秒免费注册 →</a></div>
            </form>
          ` : `
            <form id="zxRegisterForm" class="zx-auth-form" onsubmit="handleAuthRegisterSubmit(event)">
              <label class="zx-auth-field">
                <span>账号名（用于登录，3~24 位字母/数字/下划线）</span>
                <input type="text" id="zxRegUsername" required autocomplete="username" minlength="3" maxlength="24" pattern="[A-Za-z0-9_\\-]{3,24}" placeholder="例如：xiaoming2026" />
              </label>
              <div class="zx-auth-row-2">
                <label class="zx-auth-field">
                  <span>显示昵称（打印/导出试卷自动填充）</span>
                  <input type="text" id="zxRegNickname" required maxlength="16" placeholder="例如：林小明" />
                </label>
                <label class="zx-auth-field">
                  <span>当前在读学期</span>
                  <select id="zxRegGrade">${gradeOpts}</select>
                </label>
              </div>
              <div class="zx-auth-row-2">
                <label class="zx-auth-field">
                  <span>设置密码（至少 6 位）</span>
                  <input type="password" id="zxRegPassword" required autocomplete="new-password" minlength="6" maxlength="64" placeholder="至少 6 位密码" />
                </label>
                <label class="zx-auth-field">
                  <span>确认密码</span>
                  <input type="password" id="zxRegPassword2" required autocomplete="new-password" minlength="6" maxlength="64" placeholder="再次输入密码" />
                </label>
              </div>
              ${showMergeOpt ? `
                <label class="zx-auth-check">
                  <input type="checkbox" id="zxRegMergeGuest" checked />
                  <span>将当前浏览器里刚刚刷过的访客学习记录一并导入新账号</span>
                </label>
              ` : ''}
              <button type="submit" id="zxAuthSubmitBtn" class="zx-auth-submit">创建云端账号并进入学习</button>
              <div class="zx-auth-foot-note">已有账号？<a href="javascript:void(0)" onclick="switchAuthModalTab('login')">直接登录 →</a></div>
            </form>
          `}
        </div>
      `;
      return;
    }

    // 已登录：个人中心弹窗
    const tab = ['profile', 'password', 'backup'].includes(_modalMode) ? _modalMode : 'profile';
    const gradeOpts = GRADE_OPTIONS.map(g => `<option value="${g.value}" ${g.value === u.grade ? 'selected' : ''}>${g.label}</option>`).join('');
    const syncTimeTxt = window.AUTH_STATE.lastSyncAt
      ? new Date(window.AUTH_STATE.lastSyncAt).toLocaleString('zh-CN', { hour12: false })
      : '刚刚';

    root.innerHTML = `
      <div class="zx-auth-card" role="dialog" aria-modal="true" aria-label="个人账号中心">
        <button type="button" class="zx-auth-close" onclick="closeAuthModal()" aria-label="关闭">✕</button>
        <div class="zx-auth-brand-row">
          <div class="zx-auth-big-avatar">${esc((u.nickname || u.username || '学').slice(0, 1).toUpperCase())}</div>
          <div>
            <h2 class="zx-auth-title">${esc(u.nickname)} <span class="zx-auth-user-tag">@${esc(u.username)}</span></h2>
            <p class="zx-auth-sub">☁️ 云端跨设备同步已开启 · 最近同步：${esc(syncTimeTxt)}</p>
          </div>
        </div>

        <div class="zx-auth-tabs cols-3">
          <button type="button" class="zx-auth-tab ${tab === 'profile' ? 'active' : ''}" onclick="switchAuthModalTab('profile')">个人资料</button>
          <button type="button" class="zx-auth-tab ${tab === 'password' ? 'active' : ''}" onclick="switchAuthModalTab('password')">修改密码</button>
          <button type="button" class="zx-auth-tab ${tab === 'backup' ? 'active' : ''}" onclick="switchAuthModalTab('backup')">同步与备份</button>
        </div>

        <div id="zxAuthErrorBox" class="zx-auth-error" style="display:none;"></div>

        ${tab === 'profile' ? `
          <form class="zx-auth-form" onsubmit="handleAuthProfileSubmit(event)">
            <label class="zx-auth-field">
              <span>显示昵称（将自动填在导出 Word/打印卷的“姓名”栏）</span>
              <input type="text" id="zxProfileNickname" required maxlength="16" value="${esc(u.nickname)}" />
            </label>
            <label class="zx-auth-field">
              <span>当前在读学期</span>
              <select id="zxProfileGrade">${gradeOpts}</select>
            </label>
            <div class="zx-auth-btn-row">
              <button type="submit" id="zxAuthSubmitBtn" class="zx-auth-submit">保存资料</button>
              <button type="button" class="zx-auth-logout-btn" onclick="handleAuthLogout()">退出登录</button>
            </div>
          </form>
        ` : tab === 'password' ? `
          <form class="zx-auth-form" onsubmit="handleAuthPasswordSubmit(event)">
            <label class="zx-auth-field">
              <span>当前密码</span>
              <input type="password" id="zxOldPwd" required autocomplete="current-password" placeholder="输入当前登录密码" />
            </label>
            <label class="zx-auth-field">
              <span>新密码（至少 6 位）</span>
              <input type="password" id="zxNewPwd" required autocomplete="new-password" minlength="6" maxlength="64" placeholder="输入新密码" />
            </label>
            <label class="zx-auth-field">
              <span>确认新密码</span>
              <input type="password" id="zxNewPwd2" required autocomplete="new-password" minlength="6" maxlength="64" placeholder="再次输入新密码" />
            </label>
            <button type="submit" id="zxAuthSubmitBtn" class="zx-auth-submit">确认修改密码</button>
          </form>
        ` : `
          <div class="zx-auth-form">
            <div class="zx-auth-info-card">
              <div><strong>云端版本：</strong>v${window.AUTH_STATE.version || 1}</div>
              <div><strong>自动同步内容：</strong>九科掌握进度、云端错题本、科学预习记录与问号本、宝典导图标记与批注、单元词句过关、音标进度、自定义题库。</div>
            </div>
            <div class="zx-auth-btn-row">
              <button type="button" class="zx-auth-submit" onclick="window.AuthSync.pushNow(true)">☁️ 立即双向同步</button>
              <button type="button" class="zx-auth-sec-btn" onclick="exportPersonalBackupJson()">⬇️ 导出本地备份</button>
            </div>
            <div class="zx-auth-btn-row">
              <label class="zx-auth-sec-btn" style="text-align:center;cursor:pointer;flex:1;">
                ⬆️ 导入备份 JSON
                <input type="file" accept=".json,application/json" style="display:none;" onchange="importPersonalBackupJson(event)" />
              </label>
              <button type="button" class="zx-auth-logout-btn" onclick="handleAuthLogout()">退出登录</button>
            </div>
          </div>
        `}
      </div>
    `;
  }

  function showModalError(msg) {
    const box = document.getElementById('zxAuthErrorBox');
    if (!box) return;
    if (!msg) {
      box.style.display = 'none';
      box.textContent = '';
    } else {
      box.style.display = 'block';
      box.textContent = msg;
    }
  }

  function openAuthModal(mode) {
    _modalMode = mode || (window.AUTH_STATE.user ? 'profile' : 'login');
    const root = ensureModalRoot();
    renderAuthModal();
    root.classList.add('open');
  }

  function closeAuthModal() {
    const root = document.getElementById('zxAuthModalRoot');
    if (root) root.classList.remove('open');
  }

  function switchAuthModalTab(mode) {
    _modalMode = mode;
    renderAuthModal();
  }

  async function handleAuthLoginSubmit(ev) {
    ev.preventDefault();
    showModalError('');
    const btn = document.getElementById('zxAuthSubmitBtn');
    const username = (document.getElementById('zxLoginUsername') || {}).value || '';
    const password = (document.getElementById('zxLoginPassword') || {}).value || '';
    if (btn) { btn.disabled = true; btn.textContent = '正在登录...'; }
    try {
      const res = await fetch('/api/auth?action=login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ username, password })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        showModalError(data.error || '登录失败，请检查账号或密码');
        if (btn) { btn.disabled = false; btn.textContent = '立即登录并同步云端数据'; }
        return;
      }
      clearTimeout(_pushTimer);
      _dirty = false;
      window.AUTH_STATE.user = data.user;
      renderAuthAnchor();
      await pullStateFromCloud(data.user.grade);
      await refreshAppViewsAfterAccountChange();
      renderAuthAnchor();
      closeAuthModal();
      toast(`👋 欢迎回来，${data.user.nickname}！云端学习进度已同步`);
    } catch (err) {
      showModalError('网络连接异常，请稍后重试');
      if (btn) { btn.disabled = false; btn.textContent = '立即登录并同步云端数据'; }
    }
  }

  async function handleAuthRegisterSubmit(ev) {
    ev.preventDefault();
    showModalError('');
    const username = ((document.getElementById('zxRegUsername') || {}).value || '').trim();
    const nickname = ((document.getElementById('zxRegNickname') || {}).value || '').trim();
    const grade = ((document.getElementById('zxRegGrade') || {}).value || '初一上');
    const password = (document.getElementById('zxRegPassword') || {}).value || '';
    const password2 = (document.getElementById('zxRegPassword2') || {}).value || '';
    const mergeEl = document.getElementById('zxRegMergeGuest');
    const shouldMerge = Boolean(mergeEl && mergeEl.checked);

    if (password !== password2) {
      showModalError('两次输入的密码不一致，请重新核对');
      return;
    }

    const btn = document.getElementById('zxAuthSubmitBtn');
    if (btn) { btn.disabled = true; btn.textContent = '正在创建云端账号...'; }
    try {
      const initialState = shouldMerge
        ? Object.assign(collectLocalSnapshot(), { ZX_SELECTED_SEMESTER_V1: grade })
        : { ZX_SELECTED_SEMESTER_V1: grade };

      const res = await fetch('/api/auth?action=register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ username, nickname, grade, password, initialState })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        showModalError(data.error || '注册失败，请检查输入信息');
        if (btn) { btn.disabled = false; btn.textContent = '创建云端账号并进入学习'; }
        return;
      }
      window.AUTH_STATE.user = data.user;
      window.AUTH_STATE.syncStatus = 'synced';
      window.AUTH_STATE.lastSyncAt = new Date().toISOString();
      window.AUTH_STATE.version = 1;
      renderAuthAnchor();
      applySnapshotToLocal(initialState, data.user.grade);
      await refreshAppViewsAfterAccountChange();
      renderAuthAnchor();
      closeAuthModal();
      toast(`🎉 注册成功！欢迎加入智学空间，${data.user.nickname}`);
    } catch (err) {
      showModalError('网络连接异常，请稍后重试');
      if (btn) { btn.disabled = false; btn.textContent = '创建云端账号并进入学习'; }
    }
  }

  async function handleAuthProfileSubmit(ev) {
    ev.preventDefault();
    showModalError('');
    const nickname = ((document.getElementById('zxProfileNickname') || {}).value || '').trim();
    const grade = (document.getElementById('zxProfileGrade') || {}).value || '初一上';
    const btn = document.getElementById('zxAuthSubmitBtn');
    if (btn) { btn.disabled = true; btn.textContent = '正在保存...'; }
    try {
      const res = await fetch('/api/auth?action=profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ nickname, grade })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        showModalError(data.error || '保存失败');
        if (btn) { btn.disabled = false; btn.textContent = '保存资料'; }
        return;
      }
      window.AUTH_STATE.user = data.user;
      try { localStorage.setItem('ZX_SELECTED_SEMESTER_V1', data.user.grade); } catch (_) {}
      renderAuthAnchor();
      closeAuthModal();
      toast('✅ 个人资料已更新并同步');
    } catch (_) {
      showModalError('网络异常，请稍后重试');
      if (btn) { btn.disabled = false; btn.textContent = '保存资料'; }
    }
  }

  async function handleAuthPasswordSubmit(ev) {
    ev.preventDefault();
    showModalError('');
    const oldPassword = (document.getElementById('zxOldPwd') || {}).value || '';
    const newPassword = (document.getElementById('zxNewPwd') || {}).value || '';
    const newPassword2 = (document.getElementById('zxNewPwd2') || {}).value || '';
    if (newPassword !== newPassword2) {
      showModalError('两次输入的新密码不一致');
      return;
    }
    const btn = document.getElementById('zxAuthSubmitBtn');
    if (btn) { btn.disabled = true; btn.textContent = '正在修改...'; }
    try {
      const res = await fetch('/api/auth?action=password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ oldPassword, newPassword })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        showModalError(data.error || '密码修改失败');
        if (btn) { btn.disabled = false; btn.textContent = '确认修改密码'; }
        return;
      }
      closeAuthModal();
      toast('🔐 登录密码已更新！');
    } catch (_) {
      showModalError('网络异常，请稍后重试');
      if (btn) { btn.disabled = false; btn.textContent = '确认修改密码'; }
    }
  }

  async function handleAuthLogout() {
    if (_dirty && window.AUTH_STATE.user) {
      await pushStateNow(false);
    }
    try {
      await fetch('/api/auth?action=logout', {
        method: 'POST',
        credentials: 'same-origin'
      });
    } catch (_) {}
    window.AUTH_STATE.user = null;
    window.AUTH_STATE.syncStatus = 'idle';
    window.AUTH_STATE.lastSyncAt = null;
    window.AUTH_STATE.version = 0;
    // 清空前一位用户的本地学习记录，确保公用设备完全隔离
    applySnapshotToLocal({}, '初一上');
    await refreshAppViewsAfterAccountChange();
    renderAuthAnchor();
    closeAuthModal();
    toast('👋 已安全退出登录，本机学习记录已隔离重置');
  }

  function exportPersonalBackupJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: '智学空间',
      user: window.AUTH_STATE.user ? {
        username: window.AUTH_STATE.user.username,
        nickname: window.AUTH_STATE.user.nickname,
        grade: window.AUTH_STATE.user.grade
      } : null,
      state: collectLocalSnapshot()
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `智学空间_学习档案备份_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('⬇️ 已导出个人学习档案 JSON 备份');
  }

  async function importPersonalBackupJson(ev) {
    const file = ev && ev.target && ev.target.files && ev.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const st = (parsed && parsed.state && typeof parsed.state === 'object') ? parsed.state : parsed;
      applySnapshotToLocal(st, (window.AUTH_STATE.user && window.AUTH_STATE.user.grade) || '初一上');
      if (window.AUTH_STATE.user) {
        await pushStateNow(false);
      }
      await refreshAppViewsAfterAccountChange();
      closeAuthModal();
      toast('✅ 备份档案导入成功并已同步！');
    } catch (err) {
      showModalError('备份文件格式无效，请选择由智学空间导出的 JSON 文件');
    }
  }

  async function initAuth() {
    renderAuthAnchor();
    let loggedInChangedLocal = false;
    try {
      let ctrl = null;
      try { if (typeof AbortController === 'function') ctrl = new AbortController(); } catch (_) {}
      const timer = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (_) {} }, 5000) : null;
      const authFetchOpts = { credentials: 'same-origin' };
      if (ctrl && ctrl.signal) authFetchOpts.signal = ctrl.signal;
      const res = await fetch('/api/auth?action=me', authFetchOpts);
      if (timer) clearTimeout(timer);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok && data.user) {
        window.AUTH_STATE.user = data.user;
        const beforeSnap = JSON.stringify(collectLocalSnapshot());
        await pullStateFromCloud(data.user.grade);
        const afterSnap = JSON.stringify(collectLocalSnapshot());
        loggedInChangedLocal = (beforeSnap !== afterSnap);
        if (typeof window.__zxReloadPreviewFromLocal === 'function') window.__zxReloadPreviewFromLocal();
        if (typeof window.__zxReloadUcFromLocal === 'function') window.__zxReloadUcFromLocal();
        if (typeof window.__zxReloadWordFlowFromLocal === 'function') window.__zxReloadWordFlowFromLocal();
      }
    } catch (_) {}
    window.AUTH_STATE.initialized = true;
    renderAuthAnchor();
    // 仅当云端进度确实有新变化时才刷新界面，避免已同步状态下 1.5 秒后突兀整页重绘！
    if (loggedInChangedLocal && window.STATE && window.STATE.data) {
      await refreshAppViewsAfterAccountChange();
    }
    return window.AUTH_STATE.user;
  }

  window.openAuthModal = openAuthModal;
  window.closeAuthModal = closeAuthModal;
  window.switchAuthModalTab = switchAuthModalTab;
  window.handleAuthLoginSubmit = handleAuthLoginSubmit;
  window.handleAuthRegisterSubmit = handleAuthRegisterSubmit;
  window.handleAuthProfileSubmit = handleAuthProfileSubmit;
  window.handleAuthPasswordSubmit = handleAuthPasswordSubmit;
  window.handleAuthLogout = handleAuthLogout;
  window.exportPersonalBackupJson = exportPersonalBackupJson;
  window.importPersonalBackupJson = importPersonalBackupJson;

  window.AuthSync = {
    init: initAuth,
    schedulePush,
    pushNow: pushStateNow,
    pullNow: pullStateFromCloud,
    renderAnchor: renderAuthAnchor,
    SYNC_KEYS
  };
})();
