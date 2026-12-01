// ============================================================================
// 📖 科学预习舱 v2.0 (Lesson-Specific Preview Coach & Quality Verification Engine)
// 彻底告别通用套话，实现「一课一策」实战级课前预习：
// 1. 初一上全 6 科 113 课：100% 精编专属预习动作、合书三连自检问答、本课真实避坑与明日听课重点
// 2. 初一下～初四下 922 课：智能实时解析每课真实要点与错题反例，动态生成专属步骤与自检问
// 3. 防假预习实战：遮答案亲手做例题 + 明日课堂「?」疑点本 + 英语单元熟词涂黑初筛
// 4. 预习质量 5 维量化验证（0~100 分 S/A/B/C 体检报告）+ 一道一对答案错题重做 + A4 打印追踪单
// ============================================================================

(function () {
  const STORAGE_KEY = 'RUOTING_PREVIEW_RECORDS_V1';
  const SUBJECT_ORDER = ['数学', '英语', '语文', '生物', '道法', '历史', '地理', '物理', '化学'];

  // 6.4 班 2026-2027 学年真实课表（已校准：数活→数学，英活→英语）
  const CLASS_64_TIMETABLE = {
    className: '6.4班（2026-2027学年）',
    periods: ['早上', '第1节', '第2节', '第3节', '第4节', '第5节', '第6节', '第7节', '第8节'],
    days: {
      1: {
        dayName: '星期一',
        slots: ['升旗', '数学', '语文', '英语', '微机', '美术', '数学', '劳心', '班会'],
        coreSubjects: ['数学', '语文', '英语'],
        note: '周一两节数学（第1节+第6节），无小三科，周日晚最适合主攻数学例题 + 错题三刷。'
      },
      2: {
        dayName: '星期二',
        slots: ['—', '数学', '语文', '道法', '生物', '英语', '校本课程(阅读)', '体育', '自习'],
        coreSubjects: ['数学', '语文', '英语', '道法', '生物'],
        note: '周二上午道法(第3节)+生物(第4节)连排，周一晚记得用10分钟过一遍两科合书三问！第8节有自习可消错题。'
      },
      3: {
        dayName: '星期三',
        slots: ['—', '数学', '英语', '语文', '历史', '自主', '自主', '综合实践', '地方课程(1)'],
        coreSubjects: ['数学', '英语', '语文', '历史'],
        note: '周三上午第4节有历史；下午第5、6节连堂“自主课”，最适合带「?」疑点单在学校当场补漏！'
      },
      4: {
        dayName: '星期四',
        slots: ['—', '生物', '数学', '英语', '体育', '音乐', '语文', '语文', '自习'],
        coreSubjects: ['生物', '数学', '英语', '语文'],
        note: '周四第1节就是生物，下午第6、7节语文连堂！周三晚优先过生物反例与语文重点字词。'
      },
      5: {
        dayName: '星期五',
        slots: ['—', '数学', '英语', '道法', '历史', '语文', '体育', '地方课程(2)', '自习'],
        coreSubjects: ['数学', '英语', '道法', '历史', '语文'],
        note: '周五上午道法(第3节)+历史(第4节)连排，周四晚快速过一遍避坑排雷与合书三连自检！'
      }
    }
  };

  // 根据当前星期自动推断今晚该准备哪一天的课（周日→周一，周一→周二，…，周四→周五，周五/周六→周末深度预习）
  function getDefaultTargetDayKey() {
    const jsDay = new Date().getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
    if (jsDay === 0) return '1';
    if (jsDay >= 1 && jsDay <= 4) return String(jsDay + 1);
    return 'weekend';
  }

  const PV_STATE = {
    semester: (typeof SAVED_DEFAULT_SEMESTER !== 'undefined' ? SAVED_DEFAULT_SEMESTER : '初一上'),
    subject: '数学',
    selectedKpId: '',
    mode: 'quick', // 'quick' (平日15分钟微预习) | 'deep' (周末/寒暑假深度预习)
    records: {},
    serverLoaded: false,
    showDoubtHub: false,
    scheduleDayKey: getDefaultTargetDayKey(), // '1'|'2'|'3'|'4'|'5'|'weekend'
    showFullTimetable: false,
    breathTimer: {
      running: false,
      remainingSec: 120,
      intervalId: null
    }
  };

  function pvEsc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pvMd(str) {
    if (typeof formatSimpleMarkdown === 'function') return formatSimpleMarkdown(str || '');
    return pvEsc(str || '').replace(/\n/g, '<br>');
  }

  function loadLocalRecords() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (raw && typeof raw === 'object') PV_STATE.records = raw;
    } catch (e) {}
  }
  loadLocalRecords();

  function persistRecords() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(PV_STATE.records));
    } catch (e) {}
    fetch('/api/preview-records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ records: PV_STATE.records })
    }).catch(() => {});
  }

  function syncRecordsFromServer() {
    if (PV_STATE.serverLoaded) return;
    PV_STATE.serverLoaded = true;
    fetch('/api/preview-records')
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (data && data.records && typeof data.records === 'object') {
          let changed = false;
          for (const [kpId, rec] of Object.entries(data.records)) {
            const localRec = PV_STATE.records[kpId];
            if (!localRec || (rec.updatedAt || 0) > (localRec.updatedAt || 0)) {
              PV_STATE.records[kpId] = rec;
              changed = true;
            }
          }
          if (changed) {
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(PV_STATE.records)); } catch (e) {}
            if (typeof STATE !== 'undefined' && STATE.activeTab === 'preview') {
              renderPreviewCoachView();
            }
          }
        }
      })
      .catch(() => {});
  }

  function ensureRecord(kpId) {
    if (!PV_STATE.records[kpId]) {
      PV_STATE.records[kpId] = {
        mode: PV_STATE.mode,
        checkedSteps: {},
        checkedPoints: {},
        selfCheckState: {}, // { [idx]: 'pass' | 'miss' }
        selfCheckOpen: {},  // { [idx]: true }
        vocabKnown: {},
        draftNote: '',
        answerRevealed: false,
        exampleEval: '', // 'solo' | 'understood_redone' | 'stuck'
        doubts: [],
        quiz: { answers: {}, retryMode: {}, retryPassed: {} },
        score: 0,
        grade: '',
        updatedAt: 0
      };
    }
    const rec = PV_STATE.records[kpId];
    if (!rec.checkedSteps) rec.checkedSteps = {};
    if (!rec.checkedPoints) rec.checkedPoints = {};
    if (!rec.selfCheckState) rec.selfCheckState = {};
    if (!rec.selfCheckOpen) rec.selfCheckOpen = {};
    if (!rec.vocabKnown) rec.vocabKnown = {};
    if (!Array.isArray(rec.doubts)) rec.doubts = [];
    if (!rec.quiz) rec.quiz = { answers: {}, retryMode: {}, retryPassed: {} };
    if (!rec.quiz.answers) rec.quiz.answers = {};
    if (!rec.quiz.retryMode) rec.quiz.retryMode = {};
    if (!rec.quiz.retryPassed) rec.quiz.retryPassed = {};
    return rec;
  }

  function getAllKps() {
    return (typeof STATE !== 'undefined' && STATE.data && Array.isArray(STATE.data.knowledgePoints))
      ? STATE.data.knowledgePoints
      : [];
  }

  function getAvailableSemesters() {
    const all = getAllKps();
    const order = ['初一上', '初一下', '初二上', '初二下', '初三上', '初三下', '初四上', '初四下'];
    const found = new Set(all.map(k => k.semester).filter(Boolean));
    return order.filter(s => found.has(s));
  }

  function getAvailableSubjects(semester) {
    const all = getAllKps();
    const found = new Set(all.filter(k => !semester || semester === 'ALL' || k.semester === semester).map(k => k.subject));
    return SUBJECT_ORDER.filter(s => found.has(s));
  }

  function getLessonsForSelection(semester, subject) {
    return getAllKps()
      .filter(k => k.subject === subject && (!semester || semester === 'ALL' || k.semester === semester))
      .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
  }

  function getPreviewQuizItems(kp, mode) {
    const items = Array.isArray(kp && kp.quizItems) ? kp.quizItems : [];
    if (mode === 'quick') return items.slice(0, Math.min(3, items.length));
    return items.slice(0, Math.min(6, items.length));
  }

  function isKpLocked(kp) {
    if (!kp) return true;
    return Boolean(
      kp.isUnverified ||
      (kp.status || '').includes('🔒待精校') ||
      (kp.curationStatus || '').includes('🔒待精校')
    );
  }

  function hasRealExample(kp) {
    if (!kp || isKpLocked(kp)) return false;
    const qm = String(kp.questionMain || '').trim();
    if (!qm || qm.length < 15) return false;
    if (/🔒待精校|暂未开放|待人工精编/.test(qm)) return false;
    return true;
  }

  function parseChapNumLocal(str) {
    const s = String(str || '');
    const map = { '序': 0, '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10, '十一': 11, '十二': 12 };
    const m1 = s.match(/第([一二三四五六七八九十]+|\d+)[单元章]/);
    if (m1) return map[m1[1]] !== undefined ? map[m1[1]] : parseInt(m1[1], 10);
    if (s.includes('序章')) return 0;
    const m2 = s.match(/(?:Bridging\s+)?Unit\s+(\d+)/i);
    if (m2) return (s.toLowerCase().includes('bridging') ? -10 : 0) + parseInt(m2[1], 10);
    return null;
  }

  function parseSecRangeLocal(str) {
    const s = String(str || '');
    const map = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10, '十一': 11, '十二': 12 };
    const toN = (v) => (map[v] !== undefined ? map[v] : parseInt(v, 10));
    const mRange = s.match(/第(\d+|[一二三四五六七八九十]+)\s*[~～\-—至]\s*(\d+|[一二三四五六七八九十]+)[节课]/);
    if (mRange) return [toN(mRange[1]), toN(mRange[2])];
    const mSingle = s.match(/第(\d+|[一二三四五六七八九十]+)[节课]/);
    if (mSingle) {
      const n = toN(mSingle[1]);
      return [n, n];
    }
    return null;
  }

  // 从 window.MASTER_COMPENDIUM_DATA 严格按「同学期 + 同章节 + 精确课节/高关键词重合」提取真实教材宝典讲义卡片
  // 绝不跨学期、绝不跨章节串台、绝不截断原文！
  function findMatchingCompendiumCards(kp) {
    if (!kp || !Array.isArray(window.MASTER_COMPENDIUM_DATA)) return [];
    const sObj = window.MASTER_COMPENDIUM_DATA.find(x => x.subject === kp.subject);
    if (!sObj) return [];
    const semObj = kp.semester === '初一上' ? sObj : (sObj.semesters && sObj.semesters[kp.semester]);
    if (!semObj || !Array.isArray(semObj.pillars)) return [];

    const kpChap = parseChapNumLocal(kp.chapter) ?? parseChapNumLocal(kp.corePoint);
    const kpSec = parseSecRangeLocal(kp.corePoint) ?? parseSecRangeLocal(kp.id);
    const coreTitle = String(kp.corePoint || '')
      .replace(/^(?:第[一二三四五六七八九十\d]+[节课章单元]|\d+\*?)\s*/, '')
      .replace(/[（(][^）)]*[）)]/g, '')
      .replace(/·\s*(?:Section\s+[AB]|Over\s+to\s+You).*$/i, '')
      .trim();
    const unitName = String(kp.chapter || '')
      .replace(/^第[一二三四五六七八九十\d]+[单元章]\s*/, '')
      .replace(/^(?:Bridging\s+)?Unit\s+\d+\s*/i, '')
      .trim();
    const rawTokens = `${coreTitle} ${unitName}`
      .split(/[\s、，·—\-：:（）()《》“”的与和及之在中出入认识探究生活世界]+/)
      .filter(t => t.length >= 2);
    const tokens = [...new Set(rawTokens)];

    const pillarLabelMap = {
      BASE: { label: '① 必背核心底子', cls: 'is-base' },
      SOP: { label: '② 题型答题 SOP', cls: 'is-sop' },
      TRAP: { label: '③ 红字易错排雷', cls: 'is-trap' }
    };

    const hits = [];
    for (const p of semObj.pillars) {
      const pMeta = pillarLabelMap[p.key] || { label: p.badge || p.title || '宝典讲义', cls: 'is-base' };
      for (const g of (p.groups || [])) {
        for (const it of (g.items || [])) {
          const hdr = `${g.groupTitle || ''} ${it.title || ''} ${it.tag || ''}`;
          const txt = String(it.text || '');
          const itChap = parseChapNumLocal(it.title) ?? parseChapNumLocal(it.tag) ?? parseChapNumLocal(g.groupTitle);
          if (kpChap !== null && itChap !== null && kpChap !== itChap) continue;

          // 若卡片明确标注了“第X节/第X课”，而本课明确是另一节/另一课，则精准排除（避免第2~3节混入第1节）
          const itSec = parseSecRangeLocal(it.title) ?? parseSecRangeLocal(it.tag);
          if (kpSec && itSec && (kpSec[1] < itSec[0] || kpSec[0] > itSec[1])) continue;

          let sc = 0;
          if (kpChap !== null && itChap !== null && kpChap === itChap) sc += 40;
          if (kpSec && itSec && kpSec[0] >= itSec[0] && kpSec[0] <= itSec[1]) sc += 55;
          if (coreTitle.length >= 2 && hdr.includes(coreTitle)) sc += 70;
          if (coreTitle.length >= 2 && txt.includes(coreTitle)) sc += 32;
          if (unitName.length >= 2 && hdr.includes(unitName)) sc += 34;
          for (const tk of tokens) {
            if (hdr.includes(tk)) sc += 16;
            else if (txt.includes(tk)) sc += 8;
          }
          if (sc >= 34 && txt.trim().length >= 20) {
            hits.push({
              id: it.id || `${p.key}_${hits.length}`,
              pillar: p.key,
              pillarLabel: pMeta.label,
              pillarCls: pMeta.cls,
              title: String(it.title || '').replace(/^\d+[\.、\s]*/, '').trim(),
              tag: String(it.tag || '').trim(),
              text: txt.trim(),
              sc
            });
          }
        }
      }
    }

    // 去重并按“必背底子优先 + 相关度降序”保留最精准的 5 张原生宝典讲义卡
    const seenTitle = new Set();
    const dedup = [];
    hits.sort((a, b) => b.sc - a.sc);
    for (const h of hits) {
      if (seenTitle.has(h.title)) continue;
      seenTitle.add(h.title);
      dedup.push(h);
      if (dedup.length >= 5) break;
    }
    const orderRank = { BASE: 1, SOP: 2, TRAP: 3 };
    dedup.sort((a, b) => (orderRank[a.pillar] || 9) - (orderRank[b.pillar] || 9) || (b.sc - a.sc));
    return dedup;
  }

  function renderCompendiumRichHtml(rawText) {
    // 先把 {{红字核心}} 替换为可点击遮罩自测的占位符，避免被 Markdown 转义；内层剥离块级 <p> 保证严格行内排版！
    const tokens = [];
    const withPlaceholders = String(rawText || '').replace(/\{\{([\s\S]*?)\}\}/g, (_, inner) => {
      const idx = tokens.length;
      tokens.push(inner);
      return `@@PVRED${idx}@@`;
    });
    let html = pvMd(withPlaceholders);
    tokens.forEach((inner, idx) => {
      const inlineInner = pvMd(inner).replace(/^<p>|<\/p>$/g, '').trim();
      html = html.replace(
        `@@PVRED${idx}@@`,
        `<span class="pv-red-key" onclick="this.classList.toggle('is-masked')" title="点击隐藏/显示核心考点自测">${inlineInner}</span>`
      );
    });
    return html;
  }

  function cleanCompendiumTextForPlain(rawText) {
    return String(rawText || '')
      .replace(/\{\{([\s\S]*?)\}\}/g, '【$1】')
      .replace(/\*\*/g, '')
      .trim();
  }

  function parseFocusPoints(kp) {
    if (!kp || isKpLocked(kp)) return [];
    const list = [];
    const seen = new Set();
    const pushClean = (txt) => {
      const clean = String(txt || '').replace(/^(核心理解|必背要点|包含子篇目\/框题)[:：]\s*/, '').trim();
      if (!clean || seen.has(clean)) return;
      if (/待人工精校|待精校目录课/.test(clean)) return;
      seen.add(clean);
      list.push(clean);
    };
    if (kp.mnemonic) {
      const parts = String(kp.mnemonic).split(/(?=[①②③④⑤⑥⑦⑧⑨⑩])/).map(s => s.trim()).filter(Boolean);
      if (parts.length > 1) parts.forEach(pushClean);
      else pushClean(kp.mnemonic);
    }
    if (Array.isArray(kp.atomicPoints)) {
      kp.atomicPoints.forEach(pt => {
        const s = String(pt || '').trim();
        if (s.startsWith('核心理解：') && kp.understanding && s.includes(kp.understanding.slice(0, 15))) return;
        const subParts = s.replace(/^必背要点[:：]\s*/, '').split(/(?=[①②③④⑤⑥⑦⑧⑨⑩])/).map(x => x.trim()).filter(Boolean);
        if (subParts.length > 1) subParts.forEach(pushClean);
        else pushClean(s);
      });
    }
    return list.slice(0, 8);
  }

  // 严格诚实的三级预习指南引擎（零编造 / 零占位套话）：
  // - Tier 1 (full): 命中 113 课手写精编库 window.PREVIEW_TIPS_CURATED（初一上 6 科 100% 满配）
  // - Tier 2 (bank_only): 已精校真题课（如初一下~初四下语文、初三上英语），只呈现真实考点/例题/真题/宝典讲义，绝不编造假步骤或假三连问！
  // - Tier 3 (locked): 待精校高年级目录课，彻底不生成虚假步骤/假自检/假例题/假分数，仅如实展示匹配到的真实宝典讲义与词句！
  function getLessonPreviewGuide(kp, mode) {
    const locked = isKpLocked(kp);
    const curated = (!locked && window.PREVIEW_TIPS_CURATED && window.PREVIEW_TIPS_CURATED[kp.id]) || null;
    if (curated) {
      const steps = curated.steps.slice();
      if (mode === 'deep') {
        steps.push({
          id: 's_deep',
          tag: '深度加练',
          title: '补刷教材课后基础题并完成全部 6 题深度质检',
          how: '周末/假期时间充裕：把课本课后基础题遮答案独立做完，再把下方全部 6 道验收题做到错题合解析重做过关。'
        });
      }
      return {
        tier: 'full',
        isCurated: true,
        isLocked: false,
        target: curated.target,
        steps,
        selfChecks: curated.selfChecks || [],
        traps: curated.traps || [],
        listenFocus: curated.listenFocus || ''
      };
    }

    if (locked) {
      return {
        tier: 'locked',
        isCurated: false,
        isLocked: true,
        target: '',
        steps: [],
        selfChecks: [],
        traps: [],
        listenFocus: ''
      };
    }

    // Tier 2: 已精校真题课（暂未人工编写一课一策预习动作脚本）—— 只提取真实存在的防坑提醒，绝不编造任何假步骤、假三连问或假听讲雷达！
    const realTraps = [];
    const hw = String(kp.habitWarning || '').trim();
    if (hw && hw.length >= 12 && !/答题时注意审清题干关键词|🔒待精校/.test(hw)) {
      hw.split(/[；;]\s*/).map(s => s.trim()).filter(s => s.length >= 10).forEach(s => {
        if (realTraps.length < 3) realTraps.push(s);
      });
    }
    return {
      tier: 'bank_only',
      isCurated: false,
      isLocked: false,
      target: '',
      steps: [],
      selfChecks: [],
      traps: realTraps,
      listenFocus: ''
    };
  }

  // 自动联动同单元已验证词句过关单（不仅限于英语，也供所有学科预习参考）
  function findMatchingUnitChecklist(kp) {
    if (!kp) return null;
    const builtin = Array.isArray(window.UNIT_CHECKLISTS_BUILTIN) ? window.UNIT_CHECKLISTS_BUILTIN : [];
    if (!builtin.length) return null;
    const samePool = builtin.filter(u => u.subject === kp.subject && u.semester === kp.semester);
    if (!samePool.length) return null;
    const kpChap = parseChapNumLocal(kp.chapter) ?? parseChapNumLocal(kp.id);
    const chRaw = String(kp.chapter || kp.id || '').toLowerCase();
    const unitMatch = chRaw.match(/(bridging\s*unit\s*\d+|unit\s*\d+)/i);
    if (unitMatch) {
      const key = unitMatch[1].replace(/\s+/g, ' ').toLowerCase();
      const hit = samePool.find(u =>
        String(u.unit || '').toLowerCase().includes(key) ||
        String(u.title || '').toLowerCase().includes(key)
      );
      if (hit) return hit;
    }
    if (kpChap !== null) {
      const hitChap = samePool.find(u => parseChapNumLocal(u.unit) === kpChap);
      if (hitChap) return hitChap;
    }
    const normCh = chRaw.replace(/[^a-z0-9\u4e00-\u9fa5]/g, '');
    const hit2 = samePool.find(u => {
      const t = String(u.unit || '').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]/g, '');
      return t && (normCh.includes(t) || t.includes(normCh));
    });
    return hit2 || null;
  }

  // 自动联动英语单元词表（用于“黑笔涂黑熟词初筛”）
  function findMatchingEnglishUnitWords(kp) {
    if (!kp || kp.subject !== '英语') return null;
    const hit = findMatchingUnitChecklist(kp);
    return (hit && Array.isArray(hit.words) && hit.words.length) ? hit : null;
  }

  // 诚实量化评估算法：
  // - Tier 1 (full): 步骤20 + 合书自检20 + 遮答案例题20 + 真题快测35 + 重点与疑点闭环5 = 100
  // - Tier 2 (bank_only): 仅对真实存在板块计分：遮答案例题30 + 真题快测60 + 重点与疑点闭环10 = 100（绝不凭空白送 0 题的分数！）
  // - Tier 3 (locked): 标记 notApplicable，绝不给出虚假满分或虚假评级！
  function evaluatePreviewQuality(kp, rec, mode) {
    const guide = getLessonPreviewGuide(kp, mode);
    const qItems = getPreviewQuizItems(kp, mode);
    const totalQ = qItems.length;
    const realExample = hasRealExample(kp);

    if (guide.tier === 'locked') {
      return {
        tier: 'locked',
        notApplicable: true,
        total: 0,
        stepScore: 0,
        selfCheckScore: 0,
        exampleScore: 0,
        quizScore: 0,
        loopScore: 0,
        doneSteps: 0,
        totalSteps: 0,
        passedSc: 0,
        triedSc: 0,
        totalSc: 0,
        answeredQ: 0,
        totalQ: 0,
        firstRightQ: 0,
        retryFixedQ: 0,
        hasStarted: false,
        grade: '🔒 待精校讲义模式',
        gradeCode: '',
        badgeColor: '#b45309',
        badgeBg: '#fef3c7',
        title: '本课为高年级待精校目录课（仅开放真实宝典讲义阅读与课堂疑点记录）',
        advice: '系统已严格清退所有编造占位与模板假题；如需完整 5 步一课一策预习体验，请切回当前在读的【初一上（113课满配）】。'
      };
    }

    const steps = guide.steps || [];
    const totalSteps = steps.length;
    const doneSteps = steps.filter(s => !!rec.checkedSteps[s.id]).length;

    const scList = guide.selfChecks || [];
    const totalSc = scList.length;
    let passedSc = 0;
    let triedSc = 0;
    scList.forEach((_, idx) => {
      const st = rec.selfCheckState[idx];
      if (st === 'pass') { passedSc++; triedSc++; }
      else if (st === 'miss') { triedSc++; }
    });
    const scEffective = passedSc + (triedSc - passedSc) * 0.4;

    let answeredQ = 0;
    let firstRightQ = 0;
    let retryFixedQ = 0;
    qItems.forEach((item, idx) => {
      const ans = rec.quiz.answers[idx];
      if (ans !== undefined && ans !== null) {
        answeredQ++;
        const isCorrect = item.type === 'CHOICE'
          ? Number(ans) === Number(item.correctIdx || 0)
          : Boolean(ans) === Boolean(item.tfCorrect);
        if (isCorrect) firstRightQ++;
        else if (rec.quiz.retryPassed[idx]) retryFixedQ++;
      }
    });
    const effectiveRight = firstRightQ + retryFixedQ * 0.75;

    const focusPts = parseFocusPoints(kp);
    const checkedPts = focusPts.filter((_, i) => !!rec.checkedPoints[i]).length;
    const focusRatio = focusPts.length > 0 ? (checkedPts / focusPts.length) : 1;
    const hasDoubtWhenNeeded = (rec.exampleEval === 'stuck' || firstRightQ < answeredQ || passedSc < triedSc)
      ? (rec.doubts.length > 0 || retryFixedQ > 0)
      : true;

    let stepScore = 0;
    let selfCheckScore = 0;
    let exampleScore = 0;
    let quizScore = 0;
    let loopScore = 0;
    let maxExample = 20;
    let maxQuiz = 35;
    let maxLoop = 5;

    if (guide.tier === 'full') {
      stepScore = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 20) : 0;
      selfCheckScore = totalSc > 0 ? Math.round((scEffective / totalSc) * 20) : 0;
      if (rec.exampleEval === 'solo') exampleScore = 20;
      else if (rec.exampleEval === 'understood_redone') exampleScore = 18;
      else if (rec.exampleEval === 'stuck') exampleScore = 11;
      else if (rec.answerRevealed) exampleScore = 6;
      quizScore = totalQ > 0 ? Math.round((effectiveRight / totalQ) * 35) : 0;
      loopScore = Math.min(5, Math.round(focusRatio * 3) + (hasDoubtWhenNeeded ? 2 : 0));
    } else {
      // Tier 2 (bank_only): 仅按真实存在维度（例题30 + 快测60 + 闭环10 = 100）
      maxExample = realExample ? 30 : 0;
      maxQuiz = totalQ > 0 ? (realExample ? 60 : 90) : 0;
      maxLoop = 10;
      if (realExample) {
        if (rec.exampleEval === 'solo') exampleScore = maxExample;
        else if (rec.exampleEval === 'understood_redone') exampleScore = Math.round(maxExample * 0.9);
        else if (rec.exampleEval === 'stuck') exampleScore = Math.round(maxExample * 0.55);
        else if (rec.answerRevealed) exampleScore = Math.round(maxExample * 0.3);
      }
      quizScore = totalQ > 0 ? Math.round((effectiveRight / totalQ) * maxQuiz) : 0;
      loopScore = Math.min(maxLoop, Math.round(focusRatio * 6) + (hasDoubtWhenNeeded ? 4 : 0));
    }

    const total = Math.min(100, stepScore + selfCheckScore + exampleScore + quizScore + loopScore);
    const hasStarted = doneSteps > 0 || triedSc > 0 || !!rec.exampleEval || answeredQ > 0 || rec.doubts.length > 0;

    let grade = '待验收';
    let gradeCode = '';
    let badgeColor = '#64748b';
    let badgeBg = '#f1f5f9';
    let title = guide.tier === 'full'
      ? '完成合书三连自检、例题自评与验收快测，生成本课预习体检报告'
      : '完成本课典型例题自评与精校真题验收快测，生成本课掌握度报告';
    let advice = guide.tier === 'full'
      ? '先照着 STEP 1 的具体动作翻书动手做，再合上书过一遍「30 秒口头三连自检」，最后一道一道完成验收快测。'
      : '先对照上方本课考点与同步宝典讲义梳理核心知识，再遮答案完成典型例题与精校真题快测。';

    if (hasStarted) {
      if (total >= 85 && answeredQ === totalQ && totalQ > 0) {
        grade = 'S 级 · 学霸预习';
        gradeCode = 'S';
        badgeColor = '#047857';
        badgeBg = '#d1fae5';
        title = '已达到“听课锦上添花”水平！';
        advice = guide.listenFocus
          ? `本课核心概念、口头自检和例题全部打通！明天上课重点对照「${guide.listenFocus}」，紧跟课堂提问即可。`
          : '本课核心考点、例题和验收真题全部高分过关！明天上课紧跟老师拓展例题与深层赏析即可。';
      } else if (total >= 70) {
        grade = 'A 级 · 扎实入门';
        gradeCode = 'A';
        badgeColor = '#1d4ed8';
        badgeBg = '#dbeafe';
        title = '主干知识已立住，带着目标去听课！';
        advice = rec.doubts.length > 0
          ? `你已经精准抓出了 ${rec.doubts.length} 个课堂「?」疑点！明天上课专听这几个卡壳点，并把快测做错的题合上解析再独立做一遍。`
          : '基础框架已经建好，建议把做错或拿不准的那条顺手记进「?」疑点本，明天课堂重点突破。';
      } else if (total >= 50) {
        grade = 'B 级 · 初步扫盲';
        gradeCode = 'B';
        badgeColor = '#b45309';
        badgeBg = '#fef3c7';
        title = '初步混了眼熟，还差“独立做对”临门一脚！';
        advice = '千万别只看解析觉得“哦懂了”！请把例题和快测做错的题合上答案重新独立做一遍，卡壳处记进「?」疑点本。';
      } else {
        grade = 'C 级 · 需回课本补底';
        gradeCode = 'C';
        badgeColor = '#b91c1c';
        badgeBg = '#fee2e2';
        title = '当前小板块尚未打通（别熬夜死磕，精准找起点！）';
        advice = '看不懂详解不是笨，而是概念还没混熟。先把本课教材原文与上方宝典讲义再读一遍，把卡住的步骤写进「?」疑点本，明天上课重点听老师拆解。';
      }
    }

    return {
      tier: guide.tier,
      notApplicable: false,
      total,
      stepScore,
      selfCheckScore,
      exampleScore,
      quizScore,
      loopScore,
      maxExample,
      maxQuiz,
      maxLoop,
      doneSteps,
      totalSteps,
      passedSc,
      triedSc,
      totalSc,
      answeredQ,
      totalQ,
      firstRightQ,
      retryFixedQ,
      hasStarted,
      grade,
      gradeCode,
      badgeColor,
      badgeBg,
      title,
      advice
    };
  }

  function updateRecordScore(kp) {
    const rec = ensureRecord(kp.id);
    const ev = evaluatePreviewQuality(kp, rec, PV_STATE.mode);
    rec.mode = PV_STATE.mode;
    rec.score = ev.total;
    rec.grade = ev.gradeCode;
    rec.updatedAt = Date.now();
    persistRecords();
    return ev;
  }

  function ensureValidSelection() {
    const sems = getAvailableSemesters();
    if (!sems.length) return null;
    if (typeof STATE !== 'undefined' && STATE.stageFocus && STATE.stageFocus !== 'ALL' && sems.includes(STATE.stageFocus) && !PV_STATE._manualSem) {
      PV_STATE.semester = STATE.stageFocus;
    }
    if (!sems.includes(PV_STATE.semester)) PV_STATE.semester = sems[0];

    const subjs = getAvailableSubjects(PV_STATE.semester);
    if (!subjs.includes(PV_STATE.subject)) {
      PV_STATE.subject = (typeof STATE !== 'undefined' && STATE.homeSelectedSubject && subjs.includes(STATE.homeSelectedSubject))
        ? STATE.homeSelectedSubject
        : (subjs[0] || '数学');
    }

    const lessons = getLessonsForSelection(PV_STATE.semester, PV_STATE.subject);
    if (!lessons.length) return null;
    let kp = lessons.find(l => l.id === PV_STATE.selectedKpId);
    if (!kp) {
      kp = lessons.find(l => {
        const r = PV_STATE.records[l.id];
        return !r || !['S', 'A'].includes(r.grade);
      }) || lessons[0];
      PV_STATE.selectedKpId = kp.id;
    }
    return { sems, subjs, lessons, kp };
  }

  function collectAllActiveDoubts() {
    const kps = getAllKps();
    const kpMap = new Map(kps.map(k => [k.id, k]));
    const result = [];
    for (const [kpId, rec] of Object.entries(PV_STATE.records)) {
      if (!rec || !Array.isArray(rec.doubts) || !rec.doubts.length) continue;
      const kp = kpMap.get(kpId);
      rec.doubts.forEach(d => {
        result.push({
          kpId,
          subject: kp ? kp.subject : '其他',
          semester: kp ? kp.semester : '',
          corePoint: kp ? kp.corePoint : kpId,
          ...d
        });
      });
    }
    return result.sort((a, b) => Number(!!a.resolved) - Number(!!b.resolved) || (b.ts || 0) - (a.ts || 0));
  }

  function getStepTagClass(tag) {
    if (tag.includes('翻书') || tag.includes('熟词')) return 'tag-blue';
    if (tag.includes('动手') || tag.includes('加练')) return 'tag-emerald';
    if (tag.includes('重点')) return 'tag-amber';
    return 'tag-rose';
  }

  // 主视图渲染
  window.renderPreviewCoachView = function () {
    syncRecordsFromServer();
    const container = document.getElementById('view-preview');
    if (!container) return;

    const sel = ensureValidSelection();
    if (!sel) {
      container.innerHTML = `<div class="pv-empty">正在加载全科课程数据，请稍候…</div>`;
      return;
    }

    const { sems, subjs, lessons, kp } = sel;
    const rec = ensureRecord(kp.id);
    const guide = getLessonPreviewGuide(kp, PV_STATE.mode);
    const steps = guide.steps;
    const focusPts = parseFocusPoints(kp);
    const qItems = getPreviewQuizItems(kp, PV_STATE.mode);
    const evalRes = evaluatePreviewQuality(kp, rec, PV_STATE.mode);
    const engUnit = findMatchingEnglishUnitWords(kp);
    const matchedChecklist = findMatchingUnitChecklist(kp);
    const compCards = findMatchingCompendiumCards(kp);
    const realExample = hasRealExample(kp);
    const allDoubts = collectAllActiveDoubts();
    const openDoubtsCount = allDoubts.filter(d => !d.resolved).length;

    const previewedCount = lessons.filter(l => {
      const r = PV_STATE.records[l.id];
      return r && ['S', 'A', 'B', 'C'].includes(r.grade);
    }).length;
    const highGradeCount = lessons.filter(l => {
      const r = PV_STATE.records[l.id];
      return r && ['S', 'A'].includes(r.grade);
    }).length;

    const bt = PV_STATE.breathTimer;
    const btMin = String(Math.floor(bt.remainingSec / 60)).padStart(2, '0');
    const btSec = String(bt.remainingSec % 60).padStart(2, '0');
    const cycleSec = (120 - bt.remainingSec) % 10;
    const breathPhase = !bt.running
      ? '预习前 2 分钟缓慢呼吸（每 10 秒 1 次，静心不走神）'
      : cycleSec < 4
        ? '🌬️ 慢慢深吸气（4 秒）…'
        : cycleSec < 5
          ? '✨ 轻停 1 秒…'
          : '🍃 缓缓长呼气（5 秒）…';

    // 诚实标注每个学期的真实精编覆盖度，杜绝误以为未精校学期也有满配预习脚本
    const allKps = getAllKps();
    const semOptionsHtml = sems.map(s => {
      const sList = allKps.filter(k => k.semester === s);
      const fullCnt = sList.filter(k => !isKpLocked(k) && window.PREVIEW_TIPS_CURATED && window.PREVIEW_TIPS_CURATED[k.id]).length;
      const bankCnt = sList.filter(k => !isKpLocked(k) && !(window.PREVIEW_TIPS_CURATED && window.PREVIEW_TIPS_CURATED[k.id])).length;
      const lockCnt = sList.filter(k => isKpLocked(k)).length;
      let suffix = '';
      if (fullCnt === sList.length && fullCnt > 0) suffix = `（✨ ${fullCnt}课满配一课一策）`;
      else if (bankCnt > 0 && lockCnt > 0) suffix = `（📘 ${bankCnt}课精校真题 · 🔒${lockCnt}课待精校）`;
      else if (lockCnt > 0) suffix = `（🔒 待精校 · 仅宝典讲义）`;
      return `<option value="${pvEsc(s)}" ${s === PV_STATE.semester ? 'selected' : ''}>${pvEsc(s + suffix)}</option>`;
    }).join('');

    const chaptersMap = new Map();
    lessons.forEach(l => {
      const ch = l.chapter || '同步章节';
      if (!chaptersMap.has(ch)) chaptersMap.set(ch, []);
      chaptersMap.get(ch).push(l);
    });
    let lessonOptionsHtml = '';
    for (const [ch, list] of chaptersMap.entries()) {
      lessonOptionsHtml += `<optgroup label="${pvEsc(ch)}">`;
      list.forEach(l => {
        const r = PV_STATE.records[l.id];
        const lLocked = isKpLocked(l);
        const lCurated = !lLocked && window.PREVIEW_TIPS_CURATED && window.PREVIEW_TIPS_CURATED[l.id];
        const prefix = lLocked
          ? '🔒 [待精校·仅讲义] '
          : (r && r.grade
              ? `[${r.grade}级 ${r.score}分] `
              : (lCurated ? '✨ ' : '📘 [精校真题] '));
        lessonOptionsHtml += `<option value="${pvEsc(l.id)}" ${l.id === kp.id ? 'selected' : ''}>${pvEsc(prefix)}${pvEsc(l.corePoint || l.id)}</option>`;
      });
      lessonOptionsHtml += `</optgroup>`;
    }

    // 同步教材宝典讲义卡片组（点击红字可遮罩自测，绝不编造、绝不截断！）
    const compCardsHtml = compCards.length ? `
      <div class="pv-comp-box">
        <div class="pv-comp-head">
          <div>
            <strong>📚 本课同步教材宝典原文精讲（${compCards.length} 条原汁原味核心卡片）</strong>
            <div class="pv-sub-desc">直接同步自「宝典导图」同章节手写精编原稿，涵盖必背公式/原文、题型答题 SOP 与易错排雷；点击<span class="pv-red-key-demo">红字核心</span>可遮罩自测！</div>
          </div>
          <button type="button" class="pv-mini-btn" onclick="pvOpenCompendiumForCurrent()">🗺️ 在宝典导图中展开全册</button>
        </div>
        <div class="pv-comp-list">
          ${compCards.map(c => `
            <div class="pv-comp-item ${c.pillarCls}">
              <div class="pv-comp-item-head">
                <span class="pv-comp-badge ${c.pillarCls}">${pvEsc(c.pillarLabel)}</span>
                <span class="pv-comp-title">${pvEsc(c.title)}</span>
              </div>
              <div class="pv-comp-body md-rendered">${renderCompendiumRichHtml(c.text)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    // 英语单元生词初筛卡片
    let engVocabHtml = '';
    if (engUnit) {
      const knownCount = engUnit.words.filter(w => !!rec.vocabKnown[w.en]).length;
      const unknownCount = engUnit.words.length - knownCount;
      engVocabHtml = `
        <div class="pv-subcard pv-vocab-box">
          <div class="pv-subcard-head">
            <div>
              <strong>🖍️ 本单元生词初筛（《学霸觉醒》第 05 课“黑笔涂黑熟词法”）</strong>
              <div class="pv-sub-desc">已经认识的词点「熟词划掉」，把 100% 精力留给剩下的 <b>${unknownCount}</b> 个生词！（已划掉 ${knownCount}/${engUnit.words.length}）</div>
            </div>
            <button type="button" class="pv-mini-btn" onclick="pvResetVocabScreen()">重置初筛</button>
          </div>
          <div class="pv-vocab-grid">
            ${engUnit.words.map((w, wi) => {
              const isKnown = !!rec.vocabKnown[w.en];
              const safeWord = pvEsc(w.en).replace(/'/g, "\\'");
              return `
                <div class="pv-vocab-chip ${isKnown ? 'is-known' : ''}">
                  <div class="pv-vocab-main">
                    <span class="pv-vocab-en">${pvEsc(w.en)}</span>
                    <span class="pv-vocab-cn">${pvEsc(w.cn)}</span>
                  </div>
                  <div class="pv-vocab-ops">
                    <button type="button" class="pv-icon-mini" title="朗读单词" onclick="if(typeof speakPhonicsEnglish==='function') speakPhonicsEnglish('${safeWord}', '${safeWord}'); else if(typeof speakText==='function') speakText('${safeWord}', '英语单词')">🔊</button>
                    <button type="button" class="pv-vocab-toggle ${isKnown ? 'is-known' : ''}" onclick="pvToggleVocabKnown(${wi})">
                      ${isKnown ? '已划掉' : '熟词划掉'}
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    // 预习质检快测题目
    const letters = ['A', 'B', 'C', 'D'];
    const isLockedLesson = Boolean(kp.isUnverified || (kp.status || '').includes('🔒待精校'));
    const quizHtml = qItems.length === 0
      ? (isLockedLesson
          ? `<div class="pv-muted-tip" style="border-left:3px solid #d97706;padding:10px 12px;background:#fffbeb;border-radius:8px;color:#92400e;">🔒 <strong>本课属于高年级待精校预习章节</strong>：系统已严格清退所有低质模板假题，当前开放课本讲义与课堂「?」疑点记录；进入对应学期后将开放人工精编验收真题！</div>`
          : `<div class="pv-muted-tip">本课暂未配置互动验收题，请重点完成上方合书三连自检与遮答案例题自评。</div>`)
      : qItems.map((item, idx) => {
          const userAns = rec.quiz.answers[idx];
          const answered = userAns !== undefined && userAns !== null;
          const inRetry = !!rec.quiz.retryMode[idx];
          const retryPassed = !!rec.quiz.retryPassed[idx];
          const isChoice = item.type === 'CHOICE' && Array.isArray(item.options);
          const isCorrect = answered && (isChoice ? Number(userAns) === Number(item.correctIdx || 0) : Boolean(userAns) === Boolean(item.tfCorrect));
          const correctLabel = isChoice ? `${letters[Number(item.correctIdx || 0)]}` : (item.tfCorrect ? '对（正确）' : '错（有误）');

          const showFeedback = answered && !inRetry;
          let statusBadge = `<span class="pv-q-tag">第 ${idx + 1} 题 · 待作答</span>`;
          if (inRetry) statusBadge = `<span class="pv-q-tag is-retry">🔁 合上解析独立重做中</span>`;
          else if (answered && isCorrect) statusBadge = `<span class="pv-q-tag is-ok">✅ 一次做对</span>`;
          else if (answered && !isCorrect && retryPassed) statusBadge = `<span class="pv-q-tag is-fixed">💪 重做已过关</span>`;
          else if (answered && !isCorrect) statusBadge = `<span class="pv-q-tag is-wrong">❌ 暴露知识漏洞（好机会！）</span>`;

          const optsHtml = isChoice
            ? `<div class="pv-opts-grid">
                ${item.options.map((o, oi) => {
                  let cls = '';
                  if (showFeedback) {
                    if (oi === Number(item.correctIdx || 0)) cls = 'is-right';
                    else if (oi === Number(userAns)) cls = 'is-wrong';
                  }
                  return `
                    <button type="button" class="pv-opt-btn ${cls}" ${showFeedback ? 'disabled' : ''} onclick="pvAnswerQuiz(${idx}, ${oi}, false)">
                      <span class="pv-opt-letter">${letters[oi]}</span>
                      <span class="md-rendered">${pvMd(o)}</span>
                    </button>
                  `;
                }).join('')}
              </div>`
            : `<div class="pv-opts-grid is-tf">
                <button type="button" class="pv-opt-btn ${showFeedback ? (item.tfCorrect ? 'is-right' : (userAns === true ? 'is-wrong' : '')) : ''}" ${showFeedback ? 'disabled' : ''} onclick="pvAnswerQuiz(${idx}, true, true)">
                  <span class="pv-opt-letter">✓</span><span>说法正确（对）</span>
                </button>
                <button type="button" class="pv-opt-btn ${showFeedback ? (!item.tfCorrect ? 'is-right' : (userAns === false ? 'is-wrong' : '')) : ''}" ${showFeedback ? 'disabled' : ''} onclick="pvAnswerQuiz(${idx}, false, true)">
                  <span class="pv-opt-letter">✕</span><span>说法有误（错）</span>
                </button>
              </div>`;

          const promptSummary = String(item.prompt || '').replace(/\s+/g, ' ').slice(0, 36);
          return `
            <div class="pv-q-card ${showFeedback ? (isCorrect || retryPassed ? 'is-done-ok' : 'is-done-wrong') : ''}">
              <div class="pv-q-head">
                ${statusBadge}
                <span class="pv-q-hint">一道一对答案 · 做一道会一道</span>
              </div>
              <div class="pv-q-prompt md-rendered">${pvMd(item.prompt)}</div>
              ${optsHtml}
              ${showFeedback ? `
                <div class="pv-q-explain ${isCorrect || retryPassed ? 'is-ok' : 'is-wrong'}">
                  <div class="pv-q-exp-title">
                    <strong>标准答案：${correctLabel}</strong>
                    ${isCorrect ? ' · 太棒了，这一考点预习已过关！' : (retryPassed ? ' · 已按“错一个会一个”独立重做过关！' : ' · 别跳过！看懂解析后点下方「合上解析重做一次」')}
                  </div>
                  <div class="md-rendered">${pvMd(item.explanation || '紧扣本课核心定义与例题步骤推导即可。')}</div>
                  ${!isCorrect ? `
                    <div class="pv-q-exp-actions">
                      ${!retryPassed ? `<button type="button" class="pv-btn-retry" onclick="pvStartQuizRetry(${idx})">🔁 合上解析，立刻独立重做本题</button>` : ''}
                      <button type="button" class="pv-mini-btn" onclick="pvQuickAddDoubt('验收第${idx + 1}题仍需听讲：${pvEsc(promptSummary).replace(/'/g, "\\'")}…')">❓ 收入明日课堂「?」疑点</button>
                    </div>
                  ` : ''}
                </div>
              ` : ''}
            </div>
          `;
        }).join('');

    const doubtHubHtml = PV_STATE.showDoubtHub ? `
      <div class="pv-card pv-doubt-hub">
        <div class="pv-card-head">
          <div>
            <h3>📋 明日课堂「?」提问总单（跨学科汇总 · 待听讲 ${openDoubtsCount} 条）</h3>
            <p class="pv-sub-desc">爸爸验收 & 女儿上课对照清单：第二天上课竖着耳朵专听这些红点，听懂了就点「✅ 课堂已听懂」！</p>
          </div>
          <div class="pv-head-btns">
            <button type="button" class="pv-mini-btn" onclick="pvPrintDoubtHub()">🖨️ 打印课堂提问单</button>
            <button type="button" class="pv-mini-btn is-indigo" onclick="pvExportDoubtHubDocx()">📄 导出 DOCX</button>
            <button type="button" class="pv-mini-btn" onclick="pvToggleDoubtHub()">收起</button>
          </div>
        </div>
        ${allDoubts.length === 0
          ? `<div class="pv-muted-tip">目前还没有未解决的课堂「?」疑点。预习时遇到看不懂的步骤，随时记进疑点本，带着问题进教室！</div>`
          : `<div class="pv-doubt-list">
              ${allDoubts.map(d => `
                <div class="pv-doubt-item ${d.resolved ? 'is-resolved' : ''}">
                  <div class="pv-doubt-left">
                    <span class="pv-doubt-subj">${pvEsc(d.semester)} · ${pvEsc(d.subject)}</span>
                    <a href="javascript:void(0)" class="pv-doubt-kp" onclick="openPreviewForLesson('${pvEsc(d.kpId)}')">${pvEsc(d.corePoint)}</a>
                    <div class="pv-doubt-text">${d.resolved ? '✅ ' : '❓ '}${pvEsc(d.text)}</div>
                  </div>
                  <div class="pv-doubt-ops">
                    <button type="button" class="pv-mini-btn ${d.resolved ? '' : 'is-green'}" onclick="pvToggleDoubtResolved('${pvEsc(d.kpId)}', '${pvEsc(d.id)}')">
                      ${d.resolved ? '标为未懂' : '✅ 课堂已听懂'}
                    </button>
                    <button type="button" class="pv-icon-mini" title="删除" onclick="pvDeleteDoubt('${pvEsc(d.kpId)}', '${pvEsc(d.id)}')">✕</button>
                  </div>
                </div>
              `).join('')}
            </div>`
        }
      </div>
    ` : '';

    // 构建 6.4 班真实课表联动导航条（今晚准备明日哪些课）
    const dayTabs = [
      { key: '1', label: '周日晚 → 备周一' },
      { key: '2', label: '周一晚 → 备周二' },
      { key: '3', label: '周二晚 → 备周三' },
      { key: '4', label: '周三晚 → 备周四' },
      { key: '5', label: '周四晚 → 备周五' },
      { key: 'weekend', label: '周末 → 深度预习' }
    ];
    const activeDayKey = PV_STATE.scheduleDayKey || getDefaultTargetDayKey();
    const isWeekendTab = activeDayKey === 'weekend';
    const targetDayObj = !isWeekendTab ? CLASS_64_TIMETABLE.days[Number(activeDayKey)] : null;
    const recSubjects = isWeekendTab ? ['数学', '英语', '语文'] : targetDayObj.coreSubjects;
    const scheduleBannerDesc = isWeekendTab
      ? '周末无次日新课压力：建议切到「☀️ 周末/假期深度预习」，提前打通下周数学新节《教材帮》例题 + 英语新单元熟词涂黑初筛！'
      : targetDayObj.note;

    const fullTimetableHtml = PV_STATE.showFullTimetable ? `
      <div class="pv-timetable-wrap">
        <table class="pv-timetable-tbl">
          <thead>
            <tr>
              <th>节次</th>
              ${[1, 2, 3, 4, 5].map(d => `<th class="${String(d) === activeDayKey ? 'is-target-col' : ''}">${CLASS_64_TIMETABLE.days[d].dayName}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${CLASS_64_TIMETABLE.periods.map((pName, pIdx) => `
              <tr>
                <td class="pv-tt-period">${pName}</td>
                ${[1, 2, 3, 4, 5].map(d => {
                  const cell = CLASS_64_TIMETABLE.days[d].slots[pIdx];
                  const isCore = ['数学', '英语', '语文', '生物', '道法', '历史'].includes(cell);
                  const isMinor = ['生物', '道法', '历史'].includes(cell);
                  const isSelf = ['自习', '自主'].includes(cell);
                  const colCls = String(d) === activeDayKey ? 'is-target-col' : '';
                  const cellCls = isMinor ? 'is-minor' : isCore ? 'is-core' : isSelf ? 'is-self' : '';
                  return `<td class="${colCls} ${cellCls}" ${isCore ? `onclick="pvPickSubjectFromSchedule('${cell}', '${d}')" title="点击预习${cell}" style="cursor:pointer;"` : ''}>${pvEsc(cell)}</td>`;
                }).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    ` : '';

    const scheduleBarHtml = `
      <div class="pv-schedule-box">
        <div class="pv-schedule-top">
          <div class="pv-schedule-title-wrap">
            <span class="pv-schedule-badge">📅 ${CLASS_64_TIMETABLE.className} 课表联动</span>
            <strong>${isWeekendTab ? '周末深度预习推荐学科' : `今晚重点准备【${targetDayObj.dayName}】课程`}</strong>
          </div>
          <div class="pv-schedule-day-pills">
            ${dayTabs.map(dt => `
              <button type="button" class="pv-day-pill ${dt.key === activeDayKey ? 'active' : ''}" onclick="pvSelectScheduleDay('${dt.key}')">
                ${dt.label}
              </button>
            `).join('')}
            <button type="button" class="pv-mini-btn" onclick="pvToggleFullTimetable()">
              ${PV_STATE.showFullTimetable ? '▲ 收起总课表' : '📋 查看完整课表'}
            </button>
          </div>
        </div>
        <div class="pv-schedule-subjects-row">
          <span class="pv-schedule-hint">一键直达对应学科预习：</span>
          ${recSubjects.map(s => {
            const isMinor = ['道法', '生物', '历史'].includes(s);
            const isCur = s === kp.subject && PV_STATE.semester === '初一上';
            return `
              <button type="button" class="pv-subj-jump-btn ${isCur ? 'active' : ''} ${isMinor ? 'is-minor' : ''}" onclick="pvPickSubjectFromSchedule('${s}', '${activeDayKey}')">
                ${isMinor ? '⭐ ' : ''}${s}${isCur ? '（当前）' : ''}
              </button>
            `;
          }).join('')}
        </div>
        <div class="pv-schedule-note">💡 ${pvEsc(scheduleBannerDesc)}</div>
        ${fullTimetableHtml}
      </div>
    `;

    const doubtNotebookRightHtml = `
      <div class="pv-example-right">
        <div class="pv-box-label">❓ 本课「明日课堂 ? 疑点本」（当前 ${rec.doubts.length} 条）</div>
        <p class="pv-sub-desc" style="margin:0 0 10px;">写下你预习时没看懂的概念、例题卡壳的步骤，明天上课专门听老师讲这几点！</p>
        <div class="pv-doubt-input-row">
          <input type="text" id="pvDoubtInput" placeholder="例如：例题第(2)问为什么这样变形没看懂…" onkeydown="if(event.key==='Enter'){pvAddDoubtFromInput();}" />
          <button type="button" class="pv-btn-accent" onclick="pvAddDoubtFromInput()">+ 记「?」</button>
        </div>
        <div class="pv-local-doubts">
          ${rec.doubts.length === 0
            ? `<div class="pv-muted-tip">还没有记录疑点。只要有一点点模棱两可，就顺手记下来带进明天课堂！</div>`
            : rec.doubts.map(d => `
                <div class="pv-local-doubt-row ${d.resolved ? 'is-resolved' : ''}">
                  <span>${d.resolved ? '✅' : '❓'} ${pvEsc(d.text)}</span>
                  <div class="pv-doubt-ops">
                    <button type="button" class="pv-mini-btn ${d.resolved ? '' : 'is-green'}" onclick="pvToggleDoubtResolved('${pvEsc(kp.id)}', '${pvEsc(d.id)}')">
                      ${d.resolved ? '未懂' : '已听懂'}
                    </button>
                    <button type="button" class="pv-icon-mini" onclick="pvDeleteDoubt('${pvEsc(kp.id)}', '${pvEsc(d.id)}')">✕</button>
                  </div>
                </div>
              `).join('')
          }
        </div>
      </div>
    `;

    // 根据诚实三级状态构建页面主体：绝不为未精编课节编造任何虚假步骤、虚假三连问、虚假例题或虚假得分！
    let mainBodyHtml = '';

    if (guide.tier === 'locked') {
      const checklistPreviewHtml = (matchedChecklist && ((matchedChecklist.sentences && matchedChecklist.sentences.length) || (matchedChecklist.words && matchedChecklist.words.length))) ? `
        <div class="pv-subcard" style="margin-top:12px;">
          <div class="pv-subcard-head">
            <div>
              <strong>📋 同单元已验证核心词句速览（${pvEsc(matchedChecklist.unit)}）</strong>
              <div class="pv-sub-desc">摘自「单元过关」已质检词句库（${(matchedChecklist.words || []).length} 词 + ${(matchedChecklist.sentences || []).length} 句），预习时可先混个眼熟。</div>
            </div>
            <button type="button" class="pv-mini-btn" onclick="if(typeof switchTab==='function') switchTab('unitcheck')">前往单元过关抽查 →</button>
          </div>
          ${(matchedChecklist.words || []).length ? `
            <div class="pv-locked-terms">
              ${matchedChecklist.words.slice(0, 8).map(w => `
                <div class="pv-locked-term-row">
                  <span class="pv-locked-term-key">${pvEsc(w.en)}</span>
                  <span class="pv-locked-term-val">${pvEsc(w.cn)}</span>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      ` : '';

      mainBodyHtml = `
        <section class="pv-card pv-locked-honest-card">
          <div class="pv-locked-banner">
            <div class="pv-locked-icon">🔒</div>
            <div class="pv-locked-text">
              <h3>本课属于高年级【待精校】预习目录课（绝不编造虚假步骤与模板假题）</h3>
              <p>系统已严格清除所有自动拼接的套话、虚假“三连自检问”与模板刷题。下方仅如实展示从「宝典导图」与「单元过关库」中精准匹配到本章节的真实权威讲义；一课一策预习动作与人工精编真题将在进入对应学期后逐课解锁。</p>
              <div class="pv-locked-actions">
                <button type="button" class="pv-btn-primary" onclick="pvJumpToCuratedY1A()">✨ 一键切回初一上（全部 113 课满配精编）</button>
                <button type="button" class="pv-btn-secondary" onclick="pvOpenCompendiumForCurrent()">🗺️ 查看 ${pvEsc(kp.semester)}·${pvEsc(kp.subject)} 完整宝典导图</button>
              </div>
            </div>
          </div>

          ${compCardsHtml || `
            <div class="pv-honest-empty-box">
              <strong>📌 诚实说明：</strong>本课《${pvEsc(kp.corePoint || kp.id)}》为 ${pvEsc(kp.semester)}·${pvEsc(kp.subject)}（${pvEsc(kp.chapter || '同步章节')}）教材目录课节，当前尚未拆分为独立单课讲义卡。若需提前预习本学期主干知识，请点击上方按钮前往「宝典导图」浏览 ${pvEsc(kp.semester)}·${pvEsc(kp.subject)} 完整必背体系，或对照学校纸质教材阅读并在下方记录「?」疑点。
            </div>
          `}

          ${engVocabHtml}
          ${checklistPreviewHtml}
        </section>

        <section class="pv-card">
          ${doubtNotebookRightHtml}
          <div class="pv-report-actions" style="margin-top:14px;">
            <button type="button" class="pv-btn-primary" onclick="pvPrintCurrentLessonSheet()">🖨️ 打印本课真实讲义与疑点单</button>
            <button type="button" class="pv-btn-secondary" onclick="pvExportCurrentLessonDocx()">📄 导出 Word (.docx)</button>
            <button type="button" class="pv-btn-secondary" onclick="pvJumpNextLesson()">➡ 查看下一课</button>
          </div>
        </section>
      `;
    } else if (guide.tier === 'bank_only') {
      mainBodyHtml = `
        <div class="pv-tier2-notice">
          <span>📘</span>
          <div>
            <strong>精校真题预习模式（诚实透明 · 零编造占位）：</strong>本课已收录人工精校的<b>核心脉络、必背要点、典型例题与 6 道真题</b>；因本课暂未手写“一课一策 4 步动作与合书三连脚本”，系统已自动隐藏相关空白模块，绝不自动编造空话凑数。
          </div>
        </div>

        <section class="pv-card">
          <div class="pv-card-head">
            <div>
              <span class="pv-step-kicker">核心讲义 · 真实教材考点与宝典精讲</span>
              <h3>🎯 本课核心脉络、必背要点与同步宝典讲义</h3>
            </div>
            <button type="button" class="pv-mini-btn" onclick="if(typeof speakText==='function') speakText('${pvEsc((kp.understanding || '') + '。要点：' + (kp.mnemonic || '')).replace(/'/g, "\\'")}', '本课预习重点')">🔊 朗读重点</button>
          </div>

          ${kp.understanding ? `
            <div class="pv-understanding-box">
              <div class="pv-box-label">📌 本课核心脉络</div>
              <div class="md-rendered">${pvMd(kp.understanding)}</div>
            </div>
          ` : ''}

          ${focusPts.length > 0 ? `
            <div class="pv-focus-list">
              <div class="pv-box-label">⭐ 本课必看要点（看懂一条勾掉一条）</div>
              ${focusPts.map((pt, i) => {
                const done = !!rec.checkedPoints[i];
                return `
                  <label class="pv-focus-item ${done ? 'is-checked' : ''}">
                    <input type="checkbox" ${done ? 'checked' : ''} onchange="pvToggleFocusPoint(${i})" />
                    <span class="md-rendered">${pvMd(pt)}</span>
                  </label>
                `;
              }).join('')}
            </div>
          ` : ''}

          ${guide.traps.length > 0 ? `
            <div class="pv-traps-box">
              <div class="pv-box-label" style="color:#9f1239;margin-bottom:6px;">💣 本课真实防坑提醒</div>
              <ul class="pv-traps-list">
                ${guide.traps.map(t => `<li class="md-rendered">${pvMd(t)}</li>`).join('')}
              </ul>
            </div>
          ` : ''}

          ${compCardsHtml}
          ${engVocabHtml}
        </section>

        ${realExample ? `
          <section class="pv-card pv-example-card">
            <div class="pv-card-head">
              <div>
                <span class="pv-step-kicker">动笔实战 · 杜绝“只用眼睛看”的假预习</span>
                <h3>✍️ 遮答案亲手做本课典型例题 & 标记课堂「?」疑点</h3>
                <p class="pv-sub-desc">先自己在草稿纸上从头算完或写下思路，再点「揭晓详解答案」；看完详解仍卡壳的地方，立刻记入右侧疑点本带进明天课堂！</p>
              </div>
              <span class="pv-progress-chip ${rec.exampleEval ? 'is-ok' : ''}">
                ${rec.exampleEval === 'solo' ? '🟢 已独立做对' : rec.exampleEval === 'understood_redone' ? '🔵 看详解后已重做' : rec.exampleEval === 'stuck' ? '🔴 已标记卡壳待听讲' : '⚪ 待完成例题自测'}
              </span>
            </div>
            <div class="pv-example-split">
              <div class="pv-example-left">
                <div class="pv-example-q">
                  <div class="pv-box-label">📘 本课核心典型例题</div>
                  <div class="md-rendered">${pvMd(kp.questionMain)}</div>
                </div>
                <div class="pv-draft-wrap">
                  <label class="pv-box-label" for="pvDraftInput">📝 我的预习思路 / 演算结果</label>
                  <textarea id="pvDraftInput" class="pv-draft-input" rows="3" placeholder="在这里写下你的答案、思路或卡住的地方…" oninput="pvSaveDraftNote(this.value)">${pvEsc(rec.draftNote || '')}</textarea>
                </div>
                <div class="pv-reveal-bar">
                  <button type="button" class="pv-btn-primary" onclick="pvToggleAnswerReveal()">
                    ${rec.answerRevealed ? '🙈 重新遮住详解答案（准备独立重做）' : '👀 我已动笔思考，揭晓详解答案'}
                  </button>
                </div>
                ${rec.answerRevealed ? `
                  <div class="pv-answer-box">
                    <div class="pv-box-label">✅ 标准详解答案</div>
                    <div class="md-rendered">${pvMd(kp.answerText || '核对上方核心要点与例题要求。')}</div>
                  </div>
                  <div class="pv-self-eval">
                    <div class="pv-box-label">🎯 诚实自评这道例题的掌握情况（再次点击可取消）：</div>
                    <div class="pv-eval-btns">
                      <button type="button" class="pv-eval-btn is-solo ${rec.exampleEval === 'solo' ? 'active' : ''}" onclick="pvSetExampleEval('solo')">🟢 独立做对（已入门！）</button>
                      <button type="button" class="pv-eval-btn is-redone ${rec.exampleEval === 'understood_redone' ? 'active' : ''}" onclick="pvSetExampleEval('understood_redone')">🔵 看详解懂了，已合答案重做一遍</button>
                      <button type="button" class="pv-eval-btn is-stuck ${rec.exampleEval === 'stuck' ? 'active' : ''}" onclick="pvSetExampleEval('stuck')">🔴 看完详解还是卡壳（记「?」听课）</button>
                    </div>
                  </div>
                ` : ''}
              </div>
              ${doubtNotebookRightHtml}
            </div>
          </section>
        ` : `<section class="pv-card">${doubtNotebookRightHtml}</section>`}

        <section class="pv-card">
          <div class="pv-card-head">
            <div>
              <span class="pv-step-kicker">真题验收 · 一道一对答案</span>
              <h3>🧪 预习质量硬核验收快测（${PV_STATE.mode === 'quick' ? `精选 ${qItems.length} 题` : `全套 ${qItems.length} 题`}）</h3>
              <p class="pv-sub-desc">采用「一道一对答案」模式：做错不可怕，立刻点「合上解析重做」把漏洞当场补上！</p>
            </div>
            <div class="pv-head-btns">
              <span class="pv-progress-chip">已做 ${evalRes.answeredQ}/${evalRes.totalQ} · 一次正确 ${evalRes.firstRightQ} 题</span>
              ${evalRes.answeredQ > 0 ? `<button type="button" class="pv-mini-btn" onclick="pvResetQuiz()">重测本组题</button>` : ''}
            </div>
          </div>
          <div class="pv-quiz-list">${quizHtml}</div>
        </section>

        <section class="pv-card pv-report-card" style="border-color:${evalRes.badgeColor}40;">
          <div class="pv-report-top">
            <div class="pv-report-score-ring" style="background:${evalRes.badgeBg};color:${evalRes.badgeColor};">
              <div class="pv-score-big">${evalRes.hasStarted ? evalRes.total : '--'}</div>
              <div class="pv-score-lbl">${evalRes.hasStarted ? '实测掌握分' : '待检测'}</div>
            </div>
            <div class="pv-report-main">
              <div class="pv-report-badge" style="background:${evalRes.badgeBg};color:${evalRes.badgeColor};">${evalRes.grade}</div>
              <h3 class="pv-report-title">${evalRes.title}</h3>
              <p class="pv-report-advice md-rendered">${pvMd(evalRes.advice)}</p>
            </div>
          </div>
          <div class="pv-metrics-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));">
            <div class="pv-metric-box">
              <div class="pv-metric-head"><span>1. 遮答案例题</span><b>${evalRes.exampleScore} / ${evalRes.maxExample}</b></div>
              <div class="pv-metric-bar"><div style="width:${evalRes.maxExample ? (evalRes.exampleScore / evalRes.maxExample) * 100 : 0}%"></div></div>
            </div>
            <div class="pv-metric-box">
              <div class="pv-metric-head"><span>2. 精校真题快测</span><b>${evalRes.quizScore} / ${evalRes.maxQuiz}</b></div>
              <div class="pv-metric-bar"><div style="width:${evalRes.maxQuiz ? (evalRes.quizScore / evalRes.maxQuiz) * 100 : 0}%"></div></div>
            </div>
            <div class="pv-metric-box">
              <div class="pv-metric-head"><span>3. 重点与疑点闭环</span><b>${evalRes.loopScore} / ${evalRes.maxLoop}</b></div>
              <div class="pv-metric-bar"><div style="width:${evalRes.maxLoop ? (evalRes.loopScore / evalRes.maxLoop) * 100 : 0}%"></div></div>
            </div>
          </div>
          <div class="pv-report-actions">
            <button type="button" class="pv-btn-primary" onclick="pvPrintCurrentLessonSheet()">🖨️ 打印 A4《本课预习与验收单》</button>
            <button type="button" class="pv-btn-secondary" onclick="pvExportCurrentLessonDocx()">📄 导出 Word (.docx 可改字体字号)</button>
            <button type="button" class="pv-btn-secondary" onclick="openSingleKpQuizModal('${pvEsc(kp.id)}', 'quest')">⚡ 挑战本课全屏闯关</button>
            <button type="button" class="pv-btn-secondary" onclick="pvJumpNextLesson()">➡ 预习下一课</button>
            ${evalRes.hasStarted ? `<button type="button" class="pv-mini-btn" onclick="pvResetCurrentLesson()">🧹 重置本课预习</button>` : ''}
          </div>
        </section>
      `;
    } else {
      // Tier 1 (full): 初一上全部 113 课满配一课一策 + 同步宝典原文讲义加持！
      mainBodyHtml = `
        <div class="pv-grid">
          <!-- STEP 1：本课专属操作步骤 Tips -->
          <section class="pv-card">
            <div class="pv-card-head">
              <div>
                <span class="pv-step-kicker">STEP 1 · 这节课具体怎么预习（一课一策）</span>
                <h3>🧭 本课专属预习动作清单</h3>
              </div>
              <span class="pv-progress-chip">${evalRes.doneSteps} / ${evalRes.totalSteps} 步已完成</span>
            </div>
            <div class="pv-target-banner">
              <span class="pv-target-lbl">🎯 本课预习唯一靶心</span>
              <div class="md-rendered">${pvMd(guide.target)}</div>
            </div>
            <div class="pv-checklist">
              ${steps.map((st, idx) => {
                const checked = !!rec.checkedSteps[st.id];
                return `
                  <label class="pv-check-row ${checked ? 'is-checked' : ''}">
                    <input type="checkbox" ${checked ? 'checked' : ''} onchange="pvToggleStep('${st.id}')" />
                    <div class="pv-check-body">
                      <div class="pv-check-title">
                        <span class="pv-tag-pill ${getStepTagClass(st.tag)}">${pvEsc(st.tag)}</span>
                        <span class="md-rendered"><b>第 ${idx + 1} 步：</b>${pvMd(st.title)}</span>
                      </div>
                      <div class="pv-check-tip md-rendered">${pvMd(st.how)}</div>
                    </div>
                  </label>
                `;
              }).join('')}
            </div>
          </section>

          <!-- STEP 2：本课预习重点 + 真实避坑排雷 + 明日听课重点 -->
          <section class="pv-card">
            <div class="pv-card-head">
              <div>
                <span class="pv-step-kicker">STEP 2 · 预习看哪几个重点、避开哪几个真坑</span>
                <h3>🎯 本课重点、真实避坑与课堂雷达</h3>
              </div>
              <button type="button" class="pv-mini-btn" onclick="if(typeof speakText==='function') speakText('${pvEsc((guide.target || '') + '。重点：' + (kp.mnemonic || kp.understanding || '')).replace(/'/g, "\\'")}', '本课预习重点')">🔊 朗读重点</button>
            </div>

            ${kp.understanding ? `
              <div class="pv-understanding-box">
                <div class="pv-box-label">📌 本课核心脉络</div>
                <div class="md-rendered">${pvMd(kp.understanding)}</div>
              </div>
            ` : ''}

            ${focusPts.length > 0 ? `
              <div class="pv-focus-list">
                <div class="pv-box-label">⭐ 本课必看要点（看懂一条勾掉一条）</div>
                ${focusPts.map((pt, i) => {
                  const done = !!rec.checkedPoints[i];
                  return `
                    <label class="pv-focus-item ${done ? 'is-checked' : ''}">
                      <input type="checkbox" ${done ? 'checked' : ''} onchange="pvToggleFocusPoint(${i})" />
                      <span class="md-rendered">${pvMd(pt)}</span>
                    </label>
                  `;
                }).join('')}
              </div>
            ` : ''}

            ${guide.traps.length > 0 ? `
              <div class="pv-traps-box">
                <div class="pv-box-label" style="color:#9f1239;margin-bottom:6px;">💣 本课真实避坑排雷（预习时先识破这些高频陷阱！）</div>
                <ul class="pv-traps-list">
                  ${guide.traps.map(t => `<li class="md-rendered">${pvMd(t)}</li>`).join('')}
                </ul>
              </div>
            ` : ''}

            ${guide.listenFocus ? `
              <div class="pv-listen-box">
                <div class="pv-box-label" style="color:#065f46;margin-bottom:4px;">🎧 明日课堂最值钱的 5 分钟（听讲雷达）</div>
                <div class="md-rendered">${pvMd(guide.listenFocus)}</div>
              </div>
            ` : ''}

            ${engVocabHtml}
          </section>
        </div>

        ${compCardsHtml ? `<section class="pv-card">${compCardsHtml}</section>` : ''}

        <!-- STEP 3：合书 30 秒口头自检三连问 -->
        <section class="pv-card pv-selfcheck-card">
          <div class="pv-card-head">
            <div>
              <span class="pv-step-kicker">STEP 3 · 30 秒口头验证（合上书自问自答 / 爸爸直接照着抽查！）</span>
              <h3>🗣️ 合书三连自检问：能脱口答对才算真看进去了</h3>
              <p class="pv-sub-desc">先合上课本试着口头回答下面 3 个针对本课最要害的问题，再点「核对标准答案」诚实标记！没答上来的会自动建议记进课堂「?」疑点本。</p>
            </div>
            <span class="pv-progress-chip ${evalRes.passedSc === evalRes.totalSc && evalRes.totalSc > 0 ? 'is-ok' : ''}">
              已答出 ${evalRes.passedSc} / ${evalRes.totalSc} 问
            </span>
          </div>
          <div class="pv-selfcheck-grid">
            ${guide.selfChecks.map((sc, idx) => {
              const st = rec.selfCheckState[idx] || '';
              const isOpen = !!rec.selfCheckOpen[idx];
              const qShort = String(sc.q || '').replace(/\$/g, '').slice(0, 38);
              return `
                <div class="pv-sc-item ${st === 'pass' ? 'is-pass' : st === 'miss' ? 'is-miss' : ''}">
                  <div class="pv-sc-q">
                    <span class="pv-sc-num">Q${idx + 1}</span>
                    <div class="md-rendered">${pvMd(sc.q)}</div>
                  </div>
                  <div class="pv-sc-ops">
                    <button type="button" class="pv-mini-btn" onclick="pvToggleSelfCheckAns(${idx})">
                      ${isOpen ? '🙈 收起标准答案' : '👀 核对标准答案'}
                    </button>
                    <button type="button" class="pv-sc-btn is-pass ${st === 'pass' ? 'active' : ''}" onclick="pvMarkSelfCheck(${idx}, 'pass')">
                      ✅ 答出来了
                    </button>
                    <button type="button" class="pv-sc-btn is-miss ${st === 'miss' ? 'active' : ''}" onclick="pvMarkSelfCheck(${idx}, 'miss')">
                      ❓ 没答上来
                    </button>
                  </div>
                  ${isOpen ? `
                    <div class="pv-sc-ans">
                      <strong>自检标准答案：</strong><span class="md-rendered">${pvMd(sc.a)}</span>
                      ${st === 'miss' ? `
                        <div style="margin-top:6px;">
                          <button type="button" class="pv-mini-btn" onclick="pvQuickAddDoubt('合书自检Q${idx + 1}未答出：${pvEsc(qShort).replace(/'/g, "\\'")}…')">+ 收入明日课堂「?」疑点</button>
                        </div>
                      ` : ''}
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <!-- STEP 4：遮答案亲手做例题 + 明日课堂「?」疑点本 -->
        <section class="pv-card pv-example-card">
          <div class="pv-card-head">
            <div>
              <span class="pv-step-kicker">STEP 4 · 杜绝“只用眼睛看”的假预习</span>
              <h3>✍️ 遮答案亲手做本课典型例题 & 标记课堂「?」疑点</h3>
              <p class="pv-sub-desc">先自己在草稿纸上从头算完或写下思路，再点「揭晓详解答案」；看完详解仍卡壳的地方，立刻记入右侧疑点本带进明天课堂！</p>
            </div>
            <span class="pv-progress-chip ${rec.exampleEval ? 'is-ok' : ''}">
              ${rec.exampleEval === 'solo' ? '🟢 已独立做对' : rec.exampleEval === 'understood_redone' ? '🔵 看详解后已重做' : rec.exampleEval === 'stuck' ? '🔴 已标记卡壳待听讲' : '⚪ 待完成例题自测'}
            </span>
          </div>

          <div class="pv-example-split">
            <div class="pv-example-left">
              <div class="pv-example-q">
                <div class="pv-box-label">📘 本课核心典型例题</div>
                <div class="md-rendered">${pvMd(kp.questionMain)}</div>
              </div>

              <div class="pv-draft-wrap">
                <label class="pv-box-label" for="pvDraftInput">📝 我的预习思路 / 演算结果（写完再看答案，防眼高手低）</label>
                <textarea id="pvDraftInput" class="pv-draft-input" rows="3" placeholder="在这里写下你的答案、列式思路或卡住的地方（也可以在纸上算完把结果填进来）…" oninput="pvSaveDraftNote(this.value)">${pvEsc(rec.draftNote || '')}</textarea>
              </div>

              <div class="pv-reveal-bar">
                <button type="button" class="pv-btn-primary" onclick="pvToggleAnswerReveal()">
                  ${rec.answerRevealed ? '🙈 重新遮住详解答案（准备独立重做）' : '👀 我已动笔思考，揭晓详解答案'}
                </button>
              </div>

              ${rec.answerRevealed ? `
                <div class="pv-answer-box">
                  <div class="pv-box-label">✅ 标准详解答案（《学霸觉醒》第 22 课判准：能看懂详解说明基础够用！）</div>
                  <div class="md-rendered">${pvMd(kp.answerText || '')}</div>
                </div>

                <div class="pv-self-eval">
                  <div class="pv-box-label">🎯 诚实自评这道例题的掌握情况（再次点击可取消）：</div>
                  <div class="pv-eval-btns">
                    <button type="button" class="pv-eval-btn is-solo ${rec.exampleEval === 'solo' ? 'active' : ''}" onclick="pvSetExampleEval('solo')">
                      🟢 独立做对（已入门！）
                    </button>
                    <button type="button" class="pv-eval-btn is-redone ${rec.exampleEval === 'understood_redone' ? 'active' : ''}" onclick="pvSetExampleEval('understood_redone')">
                      🔵 看详解懂了，已合答案重做一遍
                    </button>
                    <button type="button" class="pv-eval-btn is-stuck ${rec.exampleEval === 'stuck' ? 'active' : ''}" onclick="pvSetExampleEval('stuck')">
                      🔴 看完详解还是卡壳（不死磕，记「?」听课）
                    </button>
                  </div>
                  ${rec.exampleEval === 'stuck' ? `
                    <div class="pv-stuck-tip">
                      💡 <strong>太棒了，这正是预习最值钱的收获！</strong> 千万别熬夜硬想，把具体卡在哪一步写进右侧「明日课堂 ? 疑点本」，明天老师讲到这里时你一定会瞬间开窍！
                    </div>
                  ` : ''}
                </div>
              ` : ''}
            </div>

            ${doubtNotebookRightHtml}
          </div>
        </section>

        <!-- STEP 5：预习质量验证快测（一道一对答案） -->
        <section class="pv-card">
          <div class="pv-card-head">
            <div>
              <span class="pv-step-kicker">STEP 5 · 验证预习质量（一道一对答案）</span>
              <h3>🧪 预习质量硬核验收快测（${PV_STATE.mode === 'quick' ? '微预习精选 3 题' : '深度预习全套 6 题'}）</h3>
              <p class="pv-sub-desc">采用《学霸觉醒》第 21 课「一道一对答案」模式：做错不可怕，立刻点「合上解析重做」把漏洞当场补上！</p>
            </div>
            <div class="pv-head-btns">
              <span class="pv-progress-chip">已做 ${evalRes.answeredQ}/${evalRes.totalQ} · 一次正确 ${evalRes.firstRightQ} 题</span>
              ${evalRes.answeredQ > 0 ? `<button type="button" class="pv-mini-btn" onclick="pvResetQuiz()">重测本组题</button>` : ''}
            </div>
          </div>
          <div class="pv-quiz-list">
            ${quizHtml}
          </div>
        </section>

        <!-- 预习质量 5 维综合体检报告 -->
        <section class="pv-card pv-report-card" style="border-color:${evalRes.badgeColor}40;">
          <div class="pv-report-top">
            <div class="pv-report-score-ring" style="background:${evalRes.badgeBg};color:${evalRes.badgeColor};">
              <div class="pv-score-big">${evalRes.hasStarted ? evalRes.total : '--'}</div>
              <div class="pv-score-lbl">${evalRes.hasStarted ? '预习质量分' : '待检测'}</div>
            </div>
            <div class="pv-report-main">
              <div class="pv-report-badge" style="background:${evalRes.badgeBg};color:${evalRes.badgeColor};">${evalRes.grade}</div>
              <h3 class="pv-report-title">${evalRes.title}</h3>
              <p class="pv-report-advice md-rendered">${pvMd(evalRes.advice)}</p>
            </div>
          </div>

          <div class="pv-metrics-grid is-5">
            <div class="pv-metric-box">
              <div class="pv-metric-head"><span>1. 专属步骤打卡</span><b>${evalRes.stepScore} / 20</b></div>
              <div class="pv-metric-bar"><div style="width:${(evalRes.stepScore / 20) * 100}%"></div></div>
            </div>
            <div class="pv-metric-box">
              <div class="pv-metric-head"><span>2. 合书口头自检</span><b>${evalRes.selfCheckScore} / 20</b></div>
              <div class="pv-metric-bar"><div style="width:${(evalRes.selfCheckScore / 20) * 100}%"></div></div>
            </div>
            <div class="pv-metric-box">
              <div class="pv-metric-head"><span>3. 遮答案例题</span><b>${evalRes.exampleScore} / 20</b></div>
              <div class="pv-metric-bar"><div style="width:${(evalRes.exampleScore / 20) * 100}%"></div></div>
            </div>
            <div class="pv-metric-box">
              <div class="pv-metric-head"><span>4. 验收快测质量</span><b>${evalRes.quizScore} / 35</b></div>
              <div class="pv-metric-bar"><div style="width:${(evalRes.quizScore / 35) * 100}%"></div></div>
            </div>
            <div class="pv-metric-box">
              <div class="pv-metric-head"><span>5. 重点与疑点闭环</span><b>${evalRes.loopScore} / 5</b></div>
              <div class="pv-metric-bar"><div style="width:${(evalRes.loopScore / 5) * 100}%"></div></div>
            </div>
          </div>

          <div class="pv-report-actions">
            <button type="button" class="pv-btn-primary" onclick="pvPrintCurrentLessonSheet()">🖨️ 打印 A4《本课预习与课堂 ? 追踪单》</button>
            <button type="button" class="pv-btn-secondary" onclick="pvExportCurrentLessonDocx()">📄 导出 Word (.docx 可改字体字号)</button>
            <button type="button" class="pv-btn-secondary" onclick="openSingleKpQuizModal('${pvEsc(kp.id)}', 'quest')">⚡ 挑战本课全屏闯关</button>
            <button type="button" class="pv-btn-secondary" onclick="pvJumpNextLesson()">➡ 预习下一课</button>
            ${evalRes.hasStarted ? `<button type="button" class="pv-mini-btn" onclick="pvResetCurrentLesson()">🧹 重置本课预习</button>` : ''}
          </div>
        </section>
      `;
    }

    const heroKickerText = guide.tier === 'full'
      ? '✨ 本课已启用 · 初一上 113 课手写一课一策满配指南 + 同步宝典讲义'
      : guide.tier === 'bank_only'
        ? '📘 本课为精校真题模式 · 仅呈现真实考点/宝典/例题/真题（零编造占位）'
        : '🔒 本课为高年级待精校目录课 · 仅呈现真实匹配的同步宝典讲义（零编造占位）';

    container.innerHTML = `
      <div class="pv-shell">
        <!-- 顶部标题舱与控制条 -->
        <div class="pv-hero">
          <div class="pv-hero-top">
            <div>
              <div class="pv-hero-kicker">${heroKickerText}</div>
              <h2 class="pv-hero-title">📖 科学预习舱 · 一课一策步骤 Tips 与质量验证</h2>
              <p class="pv-hero-sub">坚持真材实料、零编造占位：初一上全部 113 课满配<b>一课一策步骤、同步宝典讲义、合书三连自检、遮答案例题与真题验收</b>；未精校高年级课仅展示真实匹配的宝典原文。</p>
            </div>
            <div class="pv-hero-stats">
              <div class="pv-stat-pill">
                <span class="pv-stat-num">${previewedCount} / ${lessons.length}</span>
                <span class="pv-stat-lbl">本学期${pvEsc(kp.subject)}已预习</span>
              </div>
              <div class="pv-stat-pill is-emerald">
                <span class="pv-stat-num">${highGradeCount}</span>
                <span class="pv-stat-lbl">S/A 级达标课</span>
              </div>
              <button type="button" class="pv-doubt-hub-btn ${openDoubtsCount > 0 ? 'has-open' : ''}" onclick="pvToggleDoubtHub()">
                ❓ 课堂提问总单 <b>${openDoubtsCount}</b>
              </button>
            </div>
          </div>

          ${scheduleBarHtml}

          <div class="pv-toolbar">
            <div class="pv-selectors">
              <label class="pv-sel-field">
                <span>学期</span>
                <select onchange="pvChangeSemester(this.value)">
                  ${semOptionsHtml}
                </select>
              </label>
              <label class="pv-sel-field">
                <span>学科</span>
                <select onchange="pvChangeSubject(this.value)">
                  ${subjs.map(s => `<option value="${pvEsc(s)}" ${s === PV_STATE.subject ? 'selected' : ''}>${pvEsc(s)}</option>`).join('')}
                </select>
              </label>
              <label class="pv-sel-field is-lesson">
                <span>预习课次</span>
                <select onchange="pvChangeLesson(this.value)">
                  ${lessonOptionsHtml}
                </select>
              </label>
            </div>

            <div class="pv-mode-switch" role="group" aria-label="预习节奏模式">
              <button type="button" class="pv-mode-btn ${PV_STATE.mode === 'quick' ? 'active' : ''}" onclick="pvSetMode('quick')" title="上学日晚上用：10~15分钟搞定本课专属4步+合书三问+3题验收，绝不熬夜">
                🌙 平日 15 分钟微预习
              </button>
              <button type="button" class="pv-mode-btn ${PV_STATE.mode === 'deep' ? 'active' : ''}" onclick="pvSetMode('deep')" title="周末/寒暑假用：加练教材课后题+全6题深度质检">
                ☀️ 周末/假期深度预习
              </button>
            </div>
          </div>

          <!-- 收心 2 分钟缓慢呼吸条 -->
          <div class="pv-breath-bar ${bt.running ? 'is-running' : ''}">
            <div class="pv-breath-left">
              <span class="pv-breath-dot ${bt.running ? 'is-pulsing' : ''}"></span>
              <div>
                <strong>🧘 预习前收心 · 2 分钟缓慢呼吸法</strong>
                <span class="pv-breath-phase">${breathPhase}</span>
              </div>
            </div>
            <div class="pv-breath-right">
              <span class="pv-breath-clock" id="pvBreathClock">${btMin}:${btSec}</span>
              <button type="button" class="pv-mini-btn ${bt.running ? 'is-amber' : 'is-indigo'}" onclick="pvToggleBreathTimer()">
                ${bt.running ? '⏸ 暂停' : '▶ 开始收心'}
              </button>
              ${bt.remainingSec < 120 ? `<button type="button" class="pv-mini-btn" onclick="pvResetBreathTimer()">重置</button>` : ''}
            </div>
          </div>
        </div>

        ${doubtHubHtml}

        <!-- 当前预习课程横幅 -->
        <div class="pv-lesson-banner">
          <div>
            <div class="pv-lesson-crumb">${pvEsc(kp.semester)} · ${pvEsc(kp.subject)} · ${pvEsc(kp.chapter || '同步章节')}</div>
            <h3 class="pv-lesson-title">${pvEsc(kp.corePoint || kp.id)}</h3>
          </div>
          <div class="pv-lesson-banner-right">
            <span class="pv-grade-pill" style="background:${evalRes.badgeBg};color:${evalRes.badgeColor};">
              ${evalRes.notApplicable ? evalRes.grade : (evalRes.hasStarted ? `${evalRes.grade}（${evalRes.total}分）` : '⚪ 尚未开始预习验收')}
            </span>
            <button type="button" class="pv-mini-btn" onclick="pvPrintCurrentLessonSheet()">🖨️ 打印本课预习单</button>
            <button type="button" class="pv-mini-btn is-indigo" onclick="pvExportCurrentLessonDocx()" title="导出原生 Word (.docx) 文件，支持在 Word/WPS/Pages 中自由调整字体字号">📄 导出 DOCX</button>
            <button type="button" class="pv-mini-btn" onclick="openMicroDrawer('${pvEsc(kp.id)}')">📘 查看完整讲义</button>
          </div>
        </div>

        ${mainBodyHtml}
      </div>
    `;

    if (typeof renderMathInContainer === 'function') {
      renderMathInContainer(container);
    }
    const dayStrip = container.querySelector('.pv-schedule-day-pills');
    const activeDayPill = dayStrip && dayStrip.querySelector('.pv-day-pill.active');
    if (dayStrip && activeDayPill && dayStrip.scrollWidth > dayStrip.clientWidth) {
      dayStrip.scrollLeft = Math.max(0, activeDayPill.offsetLeft - (dayStrip.clientWidth - activeDayPill.offsetWidth) / 2);
    }
  };

  // ---------------- 交互事件 ----------------
  window.openPreviewForLesson = function (kpId) {
    const kp = getAllKps().find(k => k.id === kpId);
    if (kp) {
      PV_STATE._manualSem = true;
      PV_STATE.semester = kp.semester;
      PV_STATE.subject = kp.subject;
      PV_STATE.selectedKpId = kp.id;
      PV_STATE.showDoubtHub = false;
    }
    if (typeof closeMicroDrawer === 'function') closeMicroDrawer();
    if (typeof switchTab === 'function') switchTab('preview');
    else renderPreviewCoachView();
  };

  window.pvChangeSemester = function (sem) {
    PV_STATE._manualSem = true;
    PV_STATE.semester = sem;
    PV_STATE.selectedKpId = '';
    renderPreviewCoachView();
  };

  window.pvChangeSubject = function (subj) {
    PV_STATE.subject = subj;
    PV_STATE.selectedKpId = '';
    renderPreviewCoachView();
  };

  window.pvChangeLesson = function (kpId) {
    PV_STATE.selectedKpId = kpId;
    renderPreviewCoachView();
  };

  window.pvSetMode = function (mode) {
    PV_STATE.mode = mode === 'deep' ? 'deep' : 'quick';
    renderPreviewCoachView();
  };

  window.pvToggleDoubtHub = function () {
    PV_STATE.showDoubtHub = !PV_STATE.showDoubtHub;
    renderPreviewCoachView();
  };

  window.pvSelectScheduleDay = function (dayKey) {
    PV_STATE.scheduleDayKey = dayKey;
    if (dayKey === 'weekend') PV_STATE.mode = 'deep';
    else PV_STATE.mode = 'quick';
    renderPreviewCoachView();
  };

  window.pvToggleFullTimetable = function () {
    PV_STATE.showFullTimetable = !PV_STATE.showFullTimetable;
    renderPreviewCoachView();
  };

  window.pvPickSubjectFromSchedule = function (subj, dayKey) {
    PV_STATE._manualSem = true;
    PV_STATE.semester = '初一上';
    PV_STATE.subject = subj;
    PV_STATE.selectedKpId = '';
    if (dayKey) PV_STATE.scheduleDayKey = String(dayKey);
    if (dayKey === 'weekend') PV_STATE.mode = 'deep';
    renderPreviewCoachView();
  };

  window.pvToggleStep = function (stepId) {
    const sel = ensureValidSelection();
    if (!sel) return;
    const rec = ensureRecord(sel.kp.id);
    rec.checkedSteps[stepId] = !rec.checkedSteps[stepId];
    updateRecordScore(sel.kp);
    renderPreviewCoachView();
  };

  window.pvToggleFocusPoint = function (idx) {
    const sel = ensureValidSelection();
    if (!sel) return;
    const rec = ensureRecord(sel.kp.id);
    rec.checkedPoints[idx] = !rec.checkedPoints[idx];
    updateRecordScore(sel.kp);
    renderPreviewCoachView();
  };

  window.pvToggleSelfCheckAns = function (idx) {
    const sel = ensureValidSelection();
    if (!sel) return;
    const rec = ensureRecord(sel.kp.id);
    rec.selfCheckOpen[idx] = !rec.selfCheckOpen[idx];
    renderPreviewCoachView();
  };

  window.pvMarkSelfCheck = function (idx, status) {
    const sel = ensureValidSelection();
    if (!sel) return;
    const rec = ensureRecord(sel.kp.id);
    rec.selfCheckState[idx] = rec.selfCheckState[idx] === status ? '' : status;
    if (rec.selfCheckState[idx]) rec.selfCheckOpen[idx] = true;
    updateRecordScore(sel.kp);
    renderPreviewCoachView();
  };

  window.pvToggleVocabKnown = function (wordIdx) {
    const sel = ensureValidSelection();
    if (!sel) return;
    const engUnit = findMatchingEnglishUnitWords(sel.kp);
    if (!engUnit || !engUnit.words[wordIdx]) return;
    const w = engUnit.words[wordIdx];
    const rec = ensureRecord(sel.kp.id);
    rec.vocabKnown[w.en] = !rec.vocabKnown[w.en];
    rec.updatedAt = Date.now();
    persistRecords();
    renderPreviewCoachView();
  };

  window.pvResetVocabScreen = function () {
    const sel = ensureValidSelection();
    if (!sel) return;
    const rec = ensureRecord(sel.kp.id);
    rec.vocabKnown = {};
    rec.updatedAt = Date.now();
    persistRecords();
    renderPreviewCoachView();
  };

  window.pvSaveDraftNote = function (val) {
    const sel = ensureValidSelection();
    if (!sel) return;
    const rec = ensureRecord(sel.kp.id);
    rec.draftNote = String(val || '');
    rec.updatedAt = Date.now();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(PV_STATE.records)); } catch (e) {}
  };

  window.pvToggleAnswerReveal = function () {
    const sel = ensureValidSelection();
    if (!sel) return;
    const rec = ensureRecord(sel.kp.id);
    rec.answerRevealed = !rec.answerRevealed;
    updateRecordScore(sel.kp);
    renderPreviewCoachView();
  };

  window.pvSetExampleEval = function (evalType) {
    const sel = ensureValidSelection();
    if (!sel) return;
    const rec = ensureRecord(sel.kp.id);
    rec.exampleEval = rec.exampleEval === evalType ? '' : evalType;
    if (rec.exampleEval === 'solo' || rec.exampleEval === 'understood_redone') {
      rec.checkedSteps.s2 = true;
    }
    updateRecordScore(sel.kp);
    if (typeof showToast === 'function' && rec.exampleEval) {
      const msg = rec.exampleEval === 'solo'
        ? '🟢 太赞了！典型例题独立做对，已计入预习质量分'
        : rec.exampleEval === 'understood_redone'
          ? '🔵 合格！看详解后合上答案独立重做，这才叫真学会'
          : '🔴 很诚实！快把卡壳的具体步骤记进右侧「?」疑点本吧';
      showToast(msg);
    }
    renderPreviewCoachView();
  };

  window.pvResetCurrentLesson = function () {
    const sel = ensureValidSelection();
    if (!sel) return;
    delete PV_STATE.records[sel.kp.id];
    persistRecords();
    if (typeof showToast === 'function') showToast('🧹 已重置本课预习记录');
    renderPreviewCoachView();
  };

  window.pvAddDoubtFromInput = function () {
    const inp = document.getElementById('pvDoubtInput');
    if (!inp) return;
    const txt = inp.value.trim();
    if (!txt) {
      if (typeof showToast === 'function') showToast('请先输入你预习中卡住的疑问');
      return;
    }
    pvQuickAddDoubt(txt);
  };

  window.pvQuickAddDoubt = function (text) {
    const sel = ensureValidSelection();
    if (!sel) return;
    const rec = ensureRecord(sel.kp.id);
    const clean = String(text || '').trim();
    if (!clean) return;
    if (!rec.doubts.some(d => d.text === clean)) {
      rec.doubts.unshift({
        id: 'd_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        text: clean,
        resolved: false,
        ts: Date.now()
      });
    }
    rec.checkedSteps.s4 = true;
    updateRecordScore(sel.kp);
    if (typeof showToast === 'function') showToast('❓ 已记入明日课堂「?」疑点本！');
    renderPreviewCoachView();
  };

  window.pvToggleDoubtResolved = function (kpId, doubtId) {
    const rec = ensureRecord(kpId);
    const item = rec.doubts.find(d => d.id === doubtId);
    if (item) item.resolved = !item.resolved;
    rec.updatedAt = Date.now();
    persistRecords();
    renderPreviewCoachView();
  };

  window.pvDeleteDoubt = function (kpId, doubtId) {
    const rec = ensureRecord(kpId);
    rec.doubts = rec.doubts.filter(d => d.id !== doubtId);
    rec.updatedAt = Date.now();
    persistRecords();
    renderPreviewCoachView();
  };

  window.pvAnswerQuiz = function (qIdx, choiceVal, isTf) {
    const sel = ensureValidSelection();
    if (!sel) return;
    const qItems = getPreviewQuizItems(sel.kp, PV_STATE.mode);
    const item = qItems[qIdx];
    if (!item) return;

    const rec = ensureRecord(sel.kp.id);
    const isCorrect = isTf
      ? Boolean(choiceVal) === Boolean(item.tfCorrect)
      : Number(choiceVal) === Number(item.correctIdx || 0);

    if (rec.quiz.retryMode[qIdx]) {
      rec.quiz.retryMode[qIdx] = false;
      if (isCorrect) {
        rec.quiz.retryPassed[qIdx] = true;
        if (typeof showToast === 'function') showToast('💪 独立重做答对！漏洞已当场补上！');
      } else {
        if (typeof showToast === 'function') showToast('这道题还是选错了，再仔细看一遍解析后重试吧！');
      }
    } else {
      rec.quiz.answers[qIdx] = choiceVal;
    }

    updateRecordScore(sel.kp);
    renderPreviewCoachView();
  };

  window.pvStartQuizRetry = function (qIdx) {
    const sel = ensureValidSelection();
    if (!sel) return;
    const rec = ensureRecord(sel.kp.id);
    rec.quiz.retryMode[qIdx] = true;
    renderPreviewCoachView();
  };

  window.pvResetQuiz = function () {
    const sel = ensureValidSelection();
    if (!sel) return;
    const rec = ensureRecord(sel.kp.id);
    rec.quiz = { answers: {}, retryMode: {}, retryPassed: {} };
    updateRecordScore(sel.kp);
    renderPreviewCoachView();
  };

  window.pvJumpNextLesson = function () {
    const sel = ensureValidSelection();
    if (!sel) return;
    const idx = sel.lessons.findIndex(l => l.id === sel.kp.id);
    if (idx >= 0 && idx + 1 < sel.lessons.length) {
      PV_STATE.selectedKpId = sel.lessons[idx + 1].id;
      renderPreviewCoachView();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (typeof showToast === 'function') {
      showToast('🎉 这已经是本学期该学科最后一课啦！');
    }
  };

  window.pvJumpToCuratedY1A = function () {
    PV_STATE._manualSem = true;
    PV_STATE.semester = '初一上';
    const subjs = getAvailableSubjects('初一上');
    if (!subjs.includes(PV_STATE.subject)) {
      PV_STATE.subject = subjs[0] || '数学';
    }
    PV_STATE.selectedKpId = '';
    renderPreviewCoachView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (typeof showToast === 'function') showToast('✨ 已切回初一上（全部 113 课满配一课一策精编）');
  };

  window.pvOpenCompendiumForCurrent = function () {
    const sel = ensureValidSelection();
    if (sel && window.MASTER_MAP_STATE) {
      window.MASTER_MAP_STATE.subject = sel.kp.subject;
      window.MASTER_MAP_STATE.semester = sel.kp.semester;
    }
    if (typeof switchTab === 'function') {
      switchTab('mastermap');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // ---------------- 2 分钟缓慢呼吸计时器 ----------------
  window.pvToggleBreathTimer = function () {
    const bt = PV_STATE.breathTimer;
    if (bt.running) {
      bt.running = false;
      clearInterval(bt.intervalId);
      bt.intervalId = null;
      renderPreviewCoachView();
      return;
    }
    if (bt.remainingSec <= 0) bt.remainingSec = 120;
    bt.running = true;
    bt.intervalId = setInterval(() => {
      bt.remainingSec -= 1;
      if (bt.remainingSec <= 0) {
        bt.remainingSec = 0;
        bt.running = false;
        clearInterval(bt.intervalId);
        bt.intervalId = null;
        if (typeof showToast === 'function') showToast('✨ 2 分钟呼吸收心完成！大脑已进入最佳专注状态，开始预习吧！');
      }
      if (typeof STATE !== 'undefined' && STATE.activeTab === 'preview') {
        renderPreviewCoachView();
      }
    }, 1000);
    renderPreviewCoachView();
  };

  window.pvResetBreathTimer = function () {
    const bt = PV_STATE.breathTimer;
    bt.running = false;
    if (bt.intervalId) clearInterval(bt.intervalId);
    bt.intervalId = null;
    bt.remainingSec = 120;
    renderPreviewCoachView();
  };

  // ---------------- A4 打印预习单 / 课堂提问总单（教辅级印刷排版 + 纯 CSS 复选框 + 智能横排选项 + KaTeX） ----------------
  function cleanPrintColon(str) {
    return String(str || '')
      .replace(/：+/g, '：')
      .replace(/：\s*:/g, '：')
      .replace(/:\s*：/g, '：')
      .replace(/^[•·\-]\s*/, '')
      .trim();
  }

  function formatTrapForPrint(raw) {
    const s = cleanPrintColon(raw);
    const m = s.match(/^([^：:]{2,18})[：:]\s*(.+)$/);
    if (m) return `<b>${pvMd(m[1])}</b><span class="sep-dash">—</span>${pvMd(m[2])}`;
    return pvMd(s);
  }

  window.pvPrintCurrentLessonSheet = function () {
    const sel = ensureValidSelection();
    if (!sel) return;
    const { kp } = sel;
    const rec = ensureRecord(kp.id);
    const guide = getLessonPreviewGuide(kp, PV_STATE.mode);
    const focusPts = parseFocusPoints(kp);
    const qItems = getPreviewQuizItems(kp, PV_STATE.mode);
    const engUnit = findMatchingEnglishUnitWords(kp);
    const compCards = findMatchingCompendiumCards(kp);
    const realExample = hasRealExample(kp);
    const ev = evaluatePreviewQuality(kp, rec, PV_STATE.mode);
    const letters = ['A', 'B', 'C', 'D'];
    const todayStr = new Date().toLocaleDateString('zh-CN');
    const cleanListen = cleanPrintColon(String(guide.listenFocus || '').replace(/^明天课堂最值钱的\s*5\s*分钟[：:]\s*/, ''));
    const cnNums = ['一', '二', '三', '四', '五', '六'];
    let secNo = 0;
    const nextSecNum = () => cnNums[secNo++] || String(secNo);

    const stepsPrintHtml = guide.steps.length ? `
      <div class="sec-box">
        <div class="sec-head">
          <span class="sec-num">${nextSecNum()}</span>
          <h2>本课专属预习靶心与动手步骤</h2>
          <span class="sec-note">${PV_STATE.mode === 'deep' ? '周末/假期深度预习' : '平日 15 分钟微预习'}</span>
        </div>
        ${guide.target ? `<div class="target-strip"><span class="mini-tag is-indigo">预习靶心</span>${pvMd(cleanPrintColon(guide.target))}</div>` : ''}
        <div class="check-list">
          ${guide.steps.map((s, idx) => `
            <div class="check-row">
              <span class="chk ${rec.checkedSteps[s.id] ? 'is-on' : ''}"></span>
              <div class="check-content">
                <div class="step-title"><span class="mini-tag">${pvEsc(s.tag)}</span>第 ${idx + 1} 步　${pvMd(cleanPrintColon(s.title))}</div>
                <div class="step-how">${pvMd(cleanPrintColon(s.how))}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    const coreKnowledgePrintHtml = (guide.tier !== 'locked' && (kp.understanding || focusPts.length || guide.traps.length || cleanListen)) ? `
      <div class="sec-box">
        <div class="sec-head">
          <span class="sec-num">${nextSecNum()}</span>
          <h2>本课核心重点${guide.traps.length ? '、真实避坑' : ''}${cleanListen ? '与明日听讲重点' : ''}</h2>
        </div>
        ${kp.understanding ? `<div class="sub-block"><span class="mini-tag is-indigo">核心脉络</span>${pvMd(cleanPrintColon(kp.understanding))}</div>` : ''}
        ${focusPts.length ? `
          <div class="check-list" style="margin-top:5px;">
            ${focusPts.map((p, i) => `
              <div class="check-row">
                <span class="chk ${rec.checkedPoints[i] ? 'is-on' : ''}"></span>
                <div class="check-content">${pvMd(cleanPrintColon(p))}</div>
              </div>
            `).join('')}
          </div>
        ` : ''}
        ${guide.traps.length ? `
          <div class="trap-panel">
            <div><span class="mini-tag is-red">避坑排雷</span><b>预习时先识破这 ${guide.traps.length} 个高频易错点</b></div>
            ${guide.traps.map((t, ti) => `<div class="trap-row"><span class="trap-idx">${ti + 1}.</span><div>${formatTrapForPrint(t)}</div></div>`).join('')}
          </div>
        ` : ''}
        ${cleanListen ? `
          <div class="listen-panel"><span class="mini-tag is-green">听讲雷达</span><b>明日课堂最值钱的 5 分钟</b><span class="sep-dash">—</span>${pvMd(cleanListen)}</div>
        ` : ''}
      </div>
    ` : '';

    const compPrintHtml = compCards.length ? `
      <div class="sec-box">
        <div class="sec-head">
          <span class="sec-num">${nextSecNum()}</span>
          <h2>本课同步教材宝典讲义</h2>
          <span class="sec-note">摘自同步宝典原文（加粗框为必背得分点）</span>
        </div>
        ${compCards.map(c => `
          <div class="sub-block" style="margin-bottom:6px;padding-bottom:5px;border-bottom:1px dotted #e2e8f0;">
            <div><span class="mini-tag is-indigo">${pvEsc(c.pillarLabel)}</span><b>${pvEsc(c.title)}</b></div>
            <div style="margin-top:3px;">${pvMd(cleanCompendiumTextForPlain(c.text))}</div>
          </div>
        `).join('')}
      </div>
    ` : (guide.tier === 'locked' ? `
      <div class="sec-box">
        <div class="sec-head"><span class="sec-num">${nextSecNum()}</span><h2>待精校课程说明</h2></div>
        <div class="sub-block">本课属于高年级待精校目录课，系统未编造任何虚假步骤与模板题；请对照学校教材原文阅读并在下方记录课堂「?」疑点。</div>
      </div>
    ` : '');

    const engVocabPrintHtml = engUnit ? `
      <div class="sec-box">
        <div class="sec-head">
          <span class="sec-num">词表</span>
          <h2>本单元核心生词速筛表</h2>
          <span class="sec-note">已认识的词直接用黑笔划掉，专注生词</span>
        </div>
        <div class="vocab-2col">
          ${engUnit.words.map((w, i) => `
            <div class="vocab-row ${rec.vocabKnown[w.en] ? 'is-known' : ''}">
              <span class="v-left"><span class="chk ${rec.vocabKnown[w.en] ? 'is-on' : ''}"></span><span class="v-idx">${i + 1}.</span> <b>${pvEsc(w.en)}</b></span>
              <span class="v-cn">${pvEsc(w.cn)}</span>
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    const selfCheckPrintHtml = guide.selfChecks.length ? `
      <div class="sec-box keep-together">
        <div class="sec-head">
          <span class="sec-num">${nextSecNum()}</span>
          <h2>合书 30 秒口头三连自检</h2>
          <span class="sec-note">合上课本口答 · 标准答案见末页</span>
        </div>
        ${guide.selfChecks.map((sc, i) => `
          <div class="sc-row">
            <div class="sc-left">
              <span class="sc-idx">${i + 1}.</span>
              <div>${pvMd(cleanPrintColon(sc.q))}</div>
            </div>
            <div class="sc-mark">
              <span><span class="chk ${rec.selfCheckState[i] === 'pass' ? 'is-on' : ''}"></span>已答出</span>
              <span><span class="chk ${rec.selfCheckState[i] === 'miss' ? 'is-on' : ''}"></span>待巩固</span>
            </div>
          </div>
        `).join('')}
      </div>
    ` : '';

    const exampleAndDoubtPrintHtml = `
      <div class="sec-box keep-together">
        <div class="sec-head">
          <span class="sec-num">${nextSecNum()}</span>
          <h2>${realExample ? '本课典型例题演算区与明日课堂「?」疑点' : '明日课堂「?」疑点追踪区'}</h2>
          <span class="sec-note">${realExample ? '先遮答案算完，卡壳处记入疑点' : '预习看不懂的地方记入下方，明天专听老师讲'}</span>
        </div>
        ${realExample ? `
          <div class="example-stem"><span class="mini-tag is-indigo">典型例题</span>${pvMd(kp.questionMain)}</div>
          ${rec.draftNote
            ? `<div class="sub-block"><span class="mini-tag">我的草稿</span>${pvEsc(rec.draftNote)}</div>`
            : '<div class="blank-lines"></div><div class="blank-lines"></div><div class="blank-lines"></div>'
          }
        ` : ''}
        <div class="doubt-sub" style="${realExample ? '' : 'border-top:none;margin-top:0;padding-top:0;'}">
          <div style="margin-bottom:4px;"><span class="mini-tag is-red">课堂疑点</span><b>带进明天课堂的「?」卡壳点（课堂听懂后打勾）</b></div>
          ${rec.doubts.length
            ? `<div class="check-list">${rec.doubts.map(d => `<div class="check-row"><span class="chk ${d.resolved ? 'is-on' : ''}"></span><div class="check-content">${pvEsc(d.text)}</div></div>`).join('')}</div>`
            : '<div class="blank-lines"></div><div class="blank-lines"></div>'
          }
        </div>
      </div>
    `;

    const quizPrintHtml = qItems.length ? `
      <div class="sec-box">
        <div class="sec-head">
          <span class="sec-num">${nextSecNum()}</span>
          <h2>预习质量验收快测</h2>
          <span class="sec-note">共 ${qItems.length} 题 · 一道一对答案，错题合答案重做</span>
        </div>
        <div class="q-list">
          ${qItems.map((item, idx) => {
            const isChoice = item.type === 'CHOICE' && Array.isArray(item.options);
            let colsCls = 'cols-1';
            if (isChoice) {
              const maxOptLen = Math.max(...item.options.map(o => String(o || '').replace(/\$|\*\*|\s/g, '').length));
              colsCls = maxOptLen <= 12 ? 'cols-4' : maxOptLen <= 24 ? 'cols-2' : 'cols-1';
            }
            const rawPrompt = String(item.prompt || '').replace(/^判断正误[：:]\s*/, '').trim();
            const hasParen = /[（(]\s*[）)]\s*$/.test(rawPrompt);
            return `
              <div class="q-item">
                <div class="q-stem-row">
                  <span class="q-idx">${idx + 1}.</span>
                  <div class="q-stem-text">${pvMd(rawPrompt)}${!isChoice ? '（判断对错）' : ''}</div>
                  ${!hasParen ? `<span class="q-paren">（　　）</span>` : ''}
                </div>
                ${isChoice
                  ? `<div class="q-opts ${colsCls}">${item.options.map((o, oi) => `<div class="q-opt"><span class="opt-k">${letters[oi]}.</span><span>${pvMd(o)}</span></div>`).join('')}</div>`
                  : `<div class="q-opts cols-2"><div class="q-opt"><span class="chk"></span>说法正确（√）</div><div class="q-opt"><span class="chk"></span>说法有误（×）</div></div>`
                }
              </div>
            `;
          }).join('')}
        </div>
      </div>
    ` : '';

    const hasAnyAnswerPage = guide.selfChecks.length > 0 || (realExample && kp.answerText) || qItems.length > 0;
    let ansNo = 0;
    const nextAnsNum = () => cnNums[ansNo++] || String(ansNo);
    const answerPageHtml = hasAnyAnswerPage ? `
      <div class="ans-page">
        <div class="ans-banner">
          <div class="ans-banner-title">参考答案与家长抽查核对页</div>
          <div class="ans-banner-sub">${pvEsc(kp.semester)} · ${pvEsc(kp.subject)} · ${pvEsc(kp.corePoint)}（建议折起或单独裁剪，防偷看）</div>
        </div>

        ${guide.selfChecks.length ? `
          <div class="sec-box keep-together">
            <div class="sec-head"><span class="sec-num">${nextAnsNum()}</span><h2>合书 30 秒口头三连自检 · 标准答案</h2></div>
            <div class="ans-list">
              ${guide.selfChecks.map((sc, i) => `
                <div class="ans-row">
                  <span class="ans-idx">Q${i + 1}</span>
                  <div class="ans-body">${pvMd(cleanPrintColon(sc.a))}</div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        ${(realExample && kp.answerText) ? `
          <div class="sec-box keep-together">
            <div class="sec-head"><span class="sec-num">${nextAnsNum()}</span><h2>本课典型例题 · 标准详解</h2></div>
            <div class="ans-plain">${pvMd(kp.answerText)}</div>
          </div>
        ` : ''}

        ${qItems.length ? `
          <div class="sec-box">
            <div class="sec-head"><span class="sec-num">${nextAnsNum()}</span><h2>预习质量验收快测 · 答案与解析</h2></div>
            <div class="ans-list">
              ${qItems.map((item, idx) => {
                const isChoice = item.type === 'CHOICE' && Array.isArray(item.options);
                const ansLbl = isChoice ? letters[Number(item.correctIdx || 0)] : (item.tfCorrect ? '√ 正确' : '× 有误');
                return `
                  <div class="ans-row">
                    <span class="ans-idx">第${idx + 1}题</span>
                    <div class="ans-body"><b class="ans-key">【${ansLbl}】</b> ${pvMd(item.explanation || '')}</div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    ` : '';

    const html = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">
    <title>课前预习与质量验收单 - ${pvEsc(kp.corePoint)}</title>
    <link rel="stylesheet" href="https://s4.zstatic.net/ajax/libs/KaTeX/0.16.9/katex.min.css" crossorigin="anonymous" onerror="this.href='https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css'">
    <script src="https://s4.zstatic.net/ajax/libs/KaTeX/0.16.9/katex.min.js" crossorigin="anonymous"></script>
    <script src="https://s4.zstatic.net/ajax/libs/KaTeX/0.16.9/contrib/auto-render.min.js" crossorigin="anonymous"></script>
    <style>
      @page { size: A4 portrait; margin: 12mm 13mm 13mm 13mm; }
      * { box-sizing: border-box; }
      html, body {
        display: block !important;
        height: auto !important;
        overflow: visible !important;
        margin: 0;
        padding: 0;
        background: #ffffff;
        color: #111827;
        font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif;
        font-size: 9.8pt;
        line-height: 1.58;
        -webkit-font-smoothing: antialiased;
      }
      .print-toolbar {
        position: sticky; top: 0; z-index: 99;
        background: #1e1b4b; color: #ffffff;
        padding: 10px 18px; margin-bottom: 14px;
        display: flex; justify-content: space-between; align-items: center;
      }
      .print-toolbar button {
        background: #10b981; color: #fff; border: none; border-radius: 6px;
        padding: 7px 16px; font-weight: 800; font-size: 13px; cursor: pointer; margin-left: 8px;
      }
      .print-toolbar button.sec { background: #475569; }
      .sheet-wrap { max-width: 790px; margin: 0 auto; padding: 0 10px 20px; display: block; }

      /* 页眉 */
      .doc-header {
        border-bottom: 2px solid #0f172a;
        padding-bottom: 8px;
        margin-bottom: 11px;
      }
      .doc-title {
        font-size: 15.5pt;
        font-weight: 900;
        text-align: center;
        letter-spacing: 0.8px;
        color: #0f172a;
        margin: 0 0 6px;
      }
      .doc-meta-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
        font-size: 9pt;
        color: #334155;
      }
      .doc-lesson-name { font-weight: 800; color: #0f172a; }
      .doc-sign-fields { display: flex; gap: 12px; align-items: center; }
      .grade-chip {
        display: inline-block;
        padding: 1px 7px;
        border: 1px solid #94a3b8;
        border-radius: 3px;
        font-weight: 800;
        font-size: 8.6pt;
        color: #1e293b;
      }

      /* 纯 CSS 印刷级方框（对齐基线、绝不歪斜） */
      .chk {
        display: inline-block;
        width: 10.5px;
        height: 10.5px;
        border: 1.25px solid #334155;
        border-radius: 2px;
        margin-right: 7px;
        margin-top: 4px;
        flex-shrink: 0;
        position: relative;
        background: #ffffff;
        vertical-align: -1px;
      }
      .chk.is-on {
        background: #1e293b;
        border-color: #1e293b;
      }
      .chk.is-on::after {
        content: "";
        position: absolute;
        left: 2.5px;
        top: 0.5px;
        width: 3.5px;
        height: 6.5px;
        border: solid #ffffff;
        border-width: 0 1.6px 1.6px 0;
        transform: rotate(45deg);
      }

      /* 板块卡片 */
      .sec-box {
        display: block;
        border: 1px solid #cbd5e1;
        border-radius: 5px;
        padding: 9px 12px;
        margin-bottom: 10px;
        background: #ffffff;
      }
      .sec-box.keep-together { break-inside: avoid; page-break-inside: avoid; }
      .sec-head {
        display: flex;
        align-items: center;
        gap: 7px;
        border-bottom: 1px solid #e2e8f0;
        padding-bottom: 5px;
        margin-bottom: 8px;
        break-after: avoid;
        page-break-after: avoid;
      }
      .sec-num {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 20px;
        height: 19px;
        padding: 0 5px;
        border-radius: 3px;
        background: #1e3a8a;
        color: #ffffff;
        font-size: 8.8pt;
        font-weight: 800;
      }
      .sec-head h2 {
        margin: 0;
        font-size: 10.8pt;
        font-weight: 800;
        color: #0f172a;
      }
      .sec-note {
        margin-left: auto;
        font-size: 8.5pt;
        color: #64748b;
      }

      /* 行内小标签 */
      .mini-tag {
        display: inline-block;
        font-size: 8.2pt;
        font-weight: 800;
        padding: 1px 6px;
        border-radius: 3px;
        border: 1px solid #cbd5e1;
        background: #f1f5f9;
        color: #1e293b;
        margin-right: 6px;
        vertical-align: 0.5px;
      }
      .mini-tag.is-indigo { background: #eef2ff; border-color: #c7d2fe; color: #3730a3; }
      .mini-tag.is-red { background: #fff1f2; border-color: #fecdd3; color: #9f1239; }
      .mini-tag.is-green { background: #ecfdf5; border-color: #a7f3d0; color: #065f46; }

      .target-strip {
        background: #f8fafc;
        border-left: 3px solid #1e3a8a;
        padding: 5px 9px;
        margin-bottom: 8px;
        font-size: 9.6pt;
      }

      /* 步骤与要点列表（悬挂缩进，彻底消灭黑点叠加） */
      .check-list { display: block; }
      .check-row {
        display: flex;
        align-items: flex-start;
        margin-bottom: 6px;
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .check-row:last-child { margin-bottom: 0; }
      .check-content { flex: 1; min-width: 0; }
      .step-title { font-weight: 800; color: #0f172a; }
      .step-how { color: #334155; font-size: 9.3pt; margin-top: 2px; }

      /* 核心重点、避坑与听讲雷达 */
      .sub-block {
        margin-bottom: 7px;
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .sub-block:last-child { margin-bottom: 0; }
      .trap-panel {
        background: #fff8f8;
        border: 1px solid #fecdd3;
        border-radius: 4px;
        padding: 6px 9px;
        margin-top: 7px;
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .trap-row {
        display: flex;
        align-items: flex-start;
        gap: 6px;
        margin-top: 4px;
        font-size: 9.3pt;
        color: #881337;
      }
      .trap-idx { font-weight: 800; flex-shrink: 0; }
      .sep-dash { color: #94a3b8; margin: 0 5px; }
      .listen-panel {
        background: #f4fdf8;
        border: 1px solid #bbf7d0;
        border-radius: 4px;
        padding: 6px 9px;
        margin-top: 7px;
        font-size: 9.3pt;
        color: #065f46;
        break-inside: avoid;
        page-break-inside: avoid;
      }

      /* 英语双栏生词表 */
      .vocab-2col { display: grid; grid-template-columns: 1fr 1fr; gap: 3px 16px; }
      .vocab-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 6px;
        border-bottom: 1px dotted #cbd5e1;
        padding: 3px 0;
        font-size: 9.2pt;
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .vocab-row.is-known { text-decoration: line-through; color: #94a3b8; }
      .v-left { display: flex; align-items: center; }
      .v-left .chk { margin-top: 0; }
      .v-idx { color: #64748b; margin-right: 4px; font-size: 8.6pt; }
      .v-cn { color: #334155; text-align: right; }

      /* 合书三连自检 */
      .sc-row {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 10px;
        padding: 4px 0;
        border-bottom: 1px dotted #e2e8f0;
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .sc-row:last-child { border-bottom: none; }
      .sc-left { display: flex; align-items: flex-start; gap: 6px; flex: 1; }
      .sc-idx { font-weight: 800; color: #1e3a8a; flex-shrink: 0; }
      .sc-mark { display: flex; align-items: center; gap: 8px; flex-shrink: 0; font-size: 8.6pt; color: #475569; white-space: nowrap; padding-top: 1px; }
      .sc-mark .chk { margin-top: 0; margin-right: 3px; }

      /* 例题与留白 */
      .example-stem { margin-bottom: 6px; }
      .blank-lines { border-bottom: 1px dashed #94a3b8; height: 22px; margin-top: 3px; }
      .doubt-sub { margin-top: 9px; padding-top: 7px; border-top: 1px solid #e2e8f0; }

      /* 验收快测（正规试卷式横排选项） */
      .q-item {
        padding: 6px 0;
        border-bottom: 1px dotted #cbd5e1;
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .q-item:last-child { border-bottom: none; }
      .q-stem-row {
        display: flex;
        align-items: baseline;
        gap: 5px;
        margin-bottom: 4px;
      }
      .q-idx { font-weight: 800; flex-shrink: 0; }
      .q-stem-text { flex: 1; font-weight: 600; color: #0f172a; }
      .q-paren { flex-shrink: 0; font-weight: 700; color: #0f172a; margin-left: 8px; }
      .q-opts { padding-left: 16px; }
      .q-opts.cols-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 3px 10px; }
      .q-opts.cols-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3px 16px; }
      .q-opts.cols-1 { display: block; }
      .q-opt {
        display: flex;
        align-items: flex-start;
        gap: 3px;
        margin: 2px 0;
        font-size: 9.4pt;
        color: #1e293b;
      }
      .q-opt .chk { margin-top: 3px; margin-right: 4px; }
      .opt-k { font-weight: 800; flex-shrink: 0; }

      /* 末页独立参考答案页 */
      .ans-page { break-before: page; page-break-before: always; padding-top: 2px; }
      .ans-banner {
        border-top: 2px dashed #475569;
        border-bottom: 1.5px solid #0f172a;
        padding: 7px 0;
        margin-bottom: 10px;
        text-align: center;
      }
      .ans-banner-title { font-size: 13pt; font-weight: 900; color: #0f172a; }
      .ans-banner-sub { font-size: 8.8pt; color: #475569; margin-top: 2px; }
      .ans-row {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        padding: 4px 0;
        border-bottom: 1px dotted #e2e8f0;
        break-inside: avoid;
        page-break-inside: avoid;
        font-size: 9.4pt;
      }
      .ans-row:last-child { border-bottom: none; }
      .ans-idx { font-weight: 800; color: #1e3a8a; min-width: 36px; flex-shrink: 0; }
      .ans-body { flex: 1; }
      .ans-key { color: #0f172a; }
      .ans-plain { font-size: 9.4pt; line-height: 1.65; }

      @media print {
        .print-toolbar { display: none !important; }
        .sheet-wrap { max-width: 100%; padding: 0; }
        body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      }
    </style></head><body>
      <div class="print-toolbar">
        <div><strong>教辅级 A4 预习与验收单已生成</strong>（纯 CSS 复选框 · 智能横排选项 · 独立参考答案页）</div>
        <div>
          <button onclick="window.print()">立即打印 / 存为 PDF</button>
          <button class="sec" onclick="window.close()">关闭</button>
        </div>
      </div>
      <div class="sheet-wrap">
        <div class="doc-header">
          <div class="doc-title">${guide.tier === 'locked' ? '同步宝典讲义与课堂「?」追踪单（待精校）' : '一课一策 · 课前预习与质量验收追踪单'}</div>
          <div class="doc-meta-row">
            <span class="doc-lesson-name">${pvEsc(kp.semester)} · ${pvEsc(kp.subject)} · ${pvEsc(kp.chapter || '')} · ${pvEsc(kp.corePoint)}</span>
            <span class="doc-sign-fields">
              <span>日期：${todayStr}</span>
              <span class="grade-chip">${ev.notApplicable ? '待精校讲义' : (ev.hasStarted ? `${ev.grade}（${ev.total}分）` : '预习打卡中')}</span>
              <span>家长签字：________</span>
            </span>
          </div>
        </div>

        ${stepsPrintHtml}
        ${coreKnowledgePrintHtml}
        ${compPrintHtml}
        ${engVocabPrintHtml}
        ${selfCheckPrintHtml}
        ${exampleAndDoubtPrintHtml}
        ${quizPrintHtml}
        ${answerPageHtml}
      </div>
      <script>
        window.addEventListener('load', function () {
          try {
            if (typeof renderMathInElement === 'function') {
              renderMathInElement(document.body, {
                delimiters: [
                  { left: '$$', right: '$$', display: true },
                  { left: '$', right: '$', display: false },
                  { left: '\\\\(', right: '\\\\)', display: false },
                  { left: '\\\\[', right: '\\\\]', display: true }
                ],
                throwOnError: false
              });
            }
          } catch (e) {}
          setTimeout(function () { window.print(); }, 350);
        });
      </script>
    </body></html>`;
    const w = window.open('', '_blank');
    if (w) {
      w.document.open();
      w.document.write(html);
      w.document.close();
    } else if (typeof showToast === 'function') {
      showToast('⚠️ 浏览器拦截了打印弹窗，请允许本网站弹出窗口后再点打印');
    }
  };

  window.pvPrintDoubtHub = function () {
    const doubts = collectAllActiveDoubts().filter(d => !d.resolved);
    const html = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><title>明日课堂提问总单</title>
    <style>
      @page { size: A4; margin: 14mm; }
      body { font-family: "PingFang SC","Microsoft YaHei",sans-serif; color:#111827; font-size:10pt; line-height:1.65; margin:0; }
      h1 { font-size:15pt; text-align:center; border-bottom:2px solid #0f172a; padding-bottom:8px; margin:0 0 12px; }
      table { width:100%; border-collapse:collapse; }
      th, td { border:1px solid #94a3b8; padding:7px 9px; text-align:left; vertical-align:middle; }
      th { background:#f1f5f9; font-weight:800; }
      .chk { display:inline-block; width:11px; height:11px; border:1.3px solid #334155; border-radius:2px; }
    </style></head><body>
      <h1>明日课堂重点听讲「?」提问总单（待解决 ${doubts.length} 条）</h1>
      <table>
        <thead><tr><th style="width:16%;">学期 / 学科</th><th style="width:28%;">对应课次</th><th>我的卡壳疑点（课堂听懂打勾）</th><th style="width:10%;text-align:center;">已听懂</th></tr></thead>
        <tbody>
          ${doubts.length === 0
            ? '<tr><td colspan="4" style="text-align:center;color:#64748b;">当前暂无待解决的课堂疑点</td></tr>'
            : doubts.map(d => `<tr><td>${pvEsc(d.semester)} · ${pvEsc(d.subject)}</td><td>${pvEsc(d.corePoint)}</td><td>${pvEsc(d.text)}</td><td style="text-align:center;"><span class="chk"></span></td></tr>`).join('')
          }
        </tbody>
      </table>
      <script>window.onload=function(){setTimeout(function(){window.print();},250);};</script>
    </body></html>`;
    const w = window.open('', '_blank');
    if (w) { w.document.open(); w.document.write(html); w.document.close(); }
  };

  // ---------------- 原生 Word (.docx) 导出（Word / WPS / Apple Pages 零警告打开，自由改字号） ----------------
  window.pvExportCurrentLessonDocx = function () {
    if (!window.SimpleDocx) {
      if (typeof showToast === 'function') showToast('⚠️ DOCX 导出引擎未加载，请刷新页面后重试');
      return;
    }
    const sel = ensureValidSelection();
    if (!sel) return;
    const { kp } = sel;
    const rec = ensureRecord(kp.id);
    const guide = getLessonPreviewGuide(kp, PV_STATE.mode);
    const focusPts = parseFocusPoints(kp);
    const qItems = getPreviewQuizItems(kp, PV_STATE.mode);
    const engUnit = findMatchingEnglishUnitWords(kp);
    const compCards = findMatchingCompendiumCards(kp);
    const realExample = hasRealExample(kp);
    const ev = evaluatePreviewQuality(kp, rec, PV_STATE.mode);
    const letters = ['A', 'B', 'C', 'D'];
    const todayStr = new Date().toLocaleDateString('zh-CN');
    const cleanListen = cleanPrintColon(String(guide.listenFocus || '').replace(/^明天课堂最值钱的\s*5\s*分钟[：:]\s*/, ''));
    const { wRun, wPara, wTable, cleanMathForWord, createDocxBlob, downloadBlob } = window.SimpleDocx;

    const cnNums = ['一', '二', '三', '四', '五', '六'];
    let docSecIdx = 0;
    const nextDocNum = () => cnNums[docSecIdx++] || String(docSecIdx);

    const parts = [];
    const secHead = (num, title, note) => wPara([
      wRun(`${num}、${title}`, { bold: true, sz: 24, color: '1E3A8A' }),
      note ? wRun(`   （${note}）`, { sz: 18, color: '64748B' }) : ''
    ], {
      before: 180, after: 90, keepNext: true,
      shading: 'EFF6FF', borderLeft: '1E3A8A', borderLeftSz: 24
    });

    // 页眉标题与元信息
    parts.push(wPara(guide.tier === 'locked' ? '同步宝典讲义与课堂「?」追踪单（待精校）' : '一课一策 · 课前预习与质量验收追踪单', {
      align: 'center', bold: true, sz: 32, color: '0F172A', before: 0, after: 80
    }));
    parts.push(wPara([
      wRun(`${kp.semester} · ${kp.subject} · ${kp.chapter || ''} · `, { sz: 19, color: '475569' }),
      wRun(kp.corePoint || kp.id, { bold: true, sz: 20, color: '0F172A' })
    ], { align: 'center', before: 0, after: 40 }));
    parts.push(wPara(
      `日期：${todayStr}     状态：${ev.notApplicable ? '待精校讲义' : (ev.hasStarted ? `${ev.grade}（${ev.total}分）` : '预习打卡中')}     家长签字：____________`,
      { align: 'center', sz: 18, color: '475569', before: 0, after: 140, borderBottom: '0F172A', borderBottomSz: 12 }
    ));

    // 1. 预习靶心与动手步骤（仅限有真实手写步骤的精编课）
    if (guide.steps.length) {
      parts.push(secHead(nextDocNum(), '本课专属预习靶心与动手步骤', PV_STATE.mode === 'deep' ? '周末/假期深度预习' : '平日 15 分钟微预习'));
      if (guide.target) {
        parts.push(wPara([
          wRun('【预习靶心】 ', { bold: true, sz: 21, color: '3730A3' }),
          wRun(cleanPrintColon(guide.target), { bold: true, sz: 21, color: '1E1B4B' })
        ], { shading: 'F5F3FF', borderLeft: '4F46E5', borderLeftSz: 18, before: 40, after: 100 }));
      }
      guide.steps.forEach((s, idx) => {
        const box = rec.checkedSteps[s.id] ? '■' : '□';
        parts.push(wPara([
          wRun(`${box}  `, { bold: true, sz: 22, color: '1E3A8A' }),
          wRun(`[${s.tag}] `, { bold: true, sz: 20, color: '3730A3' }),
          wRun(`第 ${idx + 1} 步  ${cleanPrintColon(s.title)}`, { bold: true, sz: 21, color: '0F172A' })
        ], { indentLeft: 320, hanging: 320, before: 60, after: 20, keepNext: true }));
        parts.push(wPara(cleanPrintColon(s.how), {
          indentLeft: 320, sz: 20, color: '334155', before: 0, after: 80
        }));
      });
    }

    // 2. 核心重点、真实避坑与听讲雷达（仅非锁定课）
    if (guide.tier !== 'locked' && (kp.understanding || focusPts.length || guide.traps.length || cleanListen)) {
      parts.push(secHead(nextDocNum(), `本课核心重点${guide.traps.length ? '、真实避坑' : ''}${cleanListen ? '与明日听讲重点' : ''}`));
      if (kp.understanding) {
        parts.push(wPara([
          wRun('【核心脉络】 ', { bold: true, sz: 20, color: '1E3A8A' }),
          wRun(cleanPrintColon(kp.understanding), { sz: 20, color: '1E293B' })
        ], { before: 40, after: 70 }));
      }
      focusPts.forEach((p, i) => {
        const box = rec.checkedPoints[i] ? '■' : '□';
        parts.push(wPara([
          wRun(`${box}  `, { bold: true, sz: 21, color: '1E3A8A' }),
          wRun(cleanPrintColon(p), { sz: 20, color: '1E293B' })
        ], { indentLeft: 300, hanging: 300, before: 20, after: 50 }));
      });
      if (guide.traps.length) {
        parts.push(wPara('【避坑排雷】 预习时先识破以下高频易错点', {
          bold: true, sz: 20, color: '9F1239', shading: 'FFF1F2', borderLeft: 'E11D48', borderLeftSz: 18, before: 80, after: 40, keepNext: true
        }));
        guide.traps.forEach((t, ti) => {
          const s = cleanPrintColon(t);
          const m = s.match(/^([^：:]{2,18})[：:]\s*(.+)$/);
          const runs = m
            ? [wRun(`${ti + 1}. `, { bold: true, sz: 20, color: '9F1239' }), wRun(m[1], { bold: true, sz: 20, color: '881337' }), wRun(` — ${m[2]}`, { sz: 20, color: '881337' })]
            : [wRun(`${ti + 1}. ${s}`, { sz: 20, color: '881337' })];
          parts.push(wPara(runs, { indentLeft: 300, hanging: 260, shading: 'FFF8F8', before: 20, after: 40 }));
        });
      }
      if (cleanListen) {
        parts.push(wPara([
          wRun('【听讲雷达】 明日课堂最值钱的 5 分钟 — ', { bold: true, sz: 20, color: '065F46' }),
          wRun(cleanListen, { sz: 20, color: '065F46' })
        ], { shading: 'ECFDF5', borderLeft: '10B981', borderLeftSz: 18, before: 70, after: 80 }));
      }
    }

    // 同步教材宝典讲义原文
    if (compCards.length) {
      parts.push(secHead(nextDocNum(), '本课同步教材宝典讲义', '摘自同步宝典原文，【】内为高频采分关键词'));
      compCards.forEach(c => {
        parts.push(wPara([
          wRun(`[${c.pillarLabel}] `, { bold: true, sz: 20, color: '1E3A8A' }),
          wRun(c.title, { bold: true, sz: 20, color: '0F172A' })
        ], { before: 70, after: 25, keepNext: true }));
        parts.push(wPara(cleanCompendiumTextForPlain(c.text), { indentLeft: 240, sz: 19, color: '1E293B', before: 0, after: 60 }));
      });
    } else if (guide.tier === 'locked') {
      parts.push(secHead(nextDocNum(), '待精校课程说明'));
      parts.push(wPara('本课属于高年级待精校目录课，系统未编造任何虚假步骤与模板题；请对照学校纸质教材阅读，并在下方记录课堂「?」疑点。', { sz: 20, color: '475569', before: 40, after: 80 }));
    }

    // 英语专属：双栏单元生词表
    if (engUnit) {
      parts.push(secHead('词表', '本单元核心生词速筛表', '已认识的词直接划掉，专注生词'));
      const vRows = [];
      for (let i = 0; i < engUnit.words.length; i += 2) {
        const w1 = engUnit.words[i];
        const w2 = engUnit.words[i + 1];
        const fmt = (w, idx) => w ? `${rec.vocabKnown[w.en] ? '■' : '□'} ${idx + 1}. ${w.en}   ${w.cn}` : '';
        vRows.push([fmt(w1, i), fmt(w2, i + 1)]);
      }
      parts.push(wTable(vRows, [4819, 4819], { sz: 19, padY: 45, padX: 80 }));
    }

    // 合书 30 秒口头三连自检（仅限存在真实自检问时导出）
    if (guide.selfChecks.length) {
      parts.push(secHead(nextDocNum(), '合书 30 秒口头三连自检', '合上课本口答 · 标准答案见末页'));
      const scRows = guide.selfChecks.map((sc, i) => [
        { text: `${i + 1}. ${cleanPrintColon(sc.q)}`, bold: false },
        { text: `${rec.selfCheckState[i] === 'pass' ? '■' : '□'} 已答出   ${rec.selfCheckState[i] === 'miss' ? '■' : '□'} 待巩固`, align: 'center', color: '475569' }
      ]);
      parts.push(wTable(scRows, [7138, 2500], { sz: 20, padY: 55, padX: 80 }));
    }

    // 典型例题演算区与明日课堂「?」疑点
    parts.push(secHead(nextDocNum(), realExample ? '本课典型例题演算区与明日课堂「?」疑点' : '明日课堂「?」疑点追踪区', realExample ? '先遮答案算完，卡壳处记入疑点' : '预习看不懂的问题记在下方'));
    if (realExample) {
      parts.push(wPara([
        wRun('【典型例题】 ', { bold: true, sz: 20, color: '1E3A8A' }),
        wRun(kp.questionMain, { sz: 20, color: '0F172A' })
      ], { before: 40, after: 80 }));
      if (rec.draftNote) {
        parts.push(wPara([wRun('【我的草稿】 ', { bold: true, sz: 19, color: '475569' }), wRun(rec.draftNote, { sz: 19 })], { before: 20, after: 80 }));
      } else {
        for (let ln = 0; ln < 3; ln++) {
          parts.push(wPara(' ', { borderBottom: '94A3B8', borderBottomVal: 'dashed', borderBottomSz: 4, before: 120, after: 40 }));
        }
      }
    }
    parts.push(wPara('【课堂疑点】 带进明天课堂的「?」卡壳点（听懂后打勾）：', { bold: true, sz: 20, color: '9F1239', before: 100, after: 40 }));
    if (rec.doubts.length) {
      rec.doubts.forEach(d => {
        parts.push(wPara(`${d.resolved ? '■' : '□'}  ${d.text}`, { indentLeft: 300, hanging: 300, sz: 20, before: 20, after: 40 }));
      });
    } else {
      parts.push(wPara(' ', { borderBottom: '94A3B8', borderBottomVal: 'dashed', borderBottomSz: 4, before: 100, after: 40 }));
      parts.push(wPara(' ', { borderBottom: '94A3B8', borderBottomVal: 'dashed', borderBottomSz: 4, before: 100, after: 40 }));
    }

    // 预习质量验收快测（仅限存在真实精校题时导出）
    if (qItems.length) {
      parts.push(secHead(nextDocNum(), '预习质量验收快测', `共 ${qItems.length} 题 · 一道一对答案，错题合答案重做`));
      qItems.forEach((item, idx) => {
        const isChoice = item.type === 'CHOICE' && Array.isArray(item.options);
        const rawPrompt = String(item.prompt || '').replace(/^判断正误[：:]\s*/, '').trim();
        const hasParen = /[（(]\s*[）)]\s*$/.test(rawPrompt);
        parts.push(wPara(
          `${idx + 1}. ${rawPrompt}${!isChoice ? '（判断对错）' : ''}${hasParen ? '' : '（      ）'}`,
          { bold: true, sz: 21, color: '0F172A', before: 90, after: 40, keepNext: true }
        ));
        if (isChoice) {
          const maxOptLen = Math.max(...item.options.map(o => cleanMathForWord(o).replace(/\s/g, '').length));
          const opts = item.options.map((o, oi) => `${letters[oi]}. ${cleanMathForWord(o)}`);
          if (maxOptLen <= 12) {
            parts.push(wTable([[opts[0] || '', opts[1] || '', opts[2] || '', opts[3] || '']], [2409, 2409, 2410, 2410], { borderless: true, sz: 20, padY: 30, padX: 60 }));
          } else if (maxOptLen <= 24) {
            parts.push(wTable([[opts[0] || '', opts[1] || ''], [opts[2] || '', opts[3] || '']], [4819, 4819], { borderless: true, sz: 20, padY: 30, padX: 60 }));
          } else {
            opts.forEach(o => parts.push(wPara(o, { indentLeft: 320, sz: 20, before: 15, after: 25 })));
          }
        } else {
          parts.push(wTable([['□ 说法正确（√）', '□ 说法有误（×）']], [4819, 4819], { borderless: true, sz: 20, padY: 30, padX: 60 }));
        }
      });
    }

    // 末页：独立分页参考答案与家长抽查页（仅当存在真实答案时生成）
    const hasDocxAns = guide.selfChecks.length > 0 || (realExample && kp.answerText) || qItems.length > 0;
    if (hasDocxAns) {
      let ansIdx = 0;
      const nextAnsDocNum = () => cnNums[ansIdx++] || String(ansIdx);
      parts.push(wPara('参考答案与家长抽查核对页', {
        pageBreakBefore: true, align: 'center', bold: true, sz: 28, color: '0F172A', before: 0, after: 40
      }));
      parts.push(wPara(`${kp.semester} · ${kp.subject} · ${kp.corePoint}（建议折起或单独裁剪，防偷看）`, {
        align: 'center', sz: 18, color: '64748B', before: 0, after: 120, borderBottom: '475569', borderBottomVal: 'dashed', borderBottomSz: 8
      }));

      if (guide.selfChecks.length) {
        parts.push(secHead(nextAnsDocNum(), '合书 30 秒口头三连自检 · 标准答案'));
        guide.selfChecks.forEach((sc, i) => {
          parts.push(wPara([
            wRun(`Q${i + 1}：`, { bold: true, sz: 20, color: '1E3A8A' }),
            wRun(cleanPrintColon(sc.a), { sz: 20, color: '1E293B' })
          ], { indentLeft: 420, hanging: 420, before: 30, after: 50 }));
        });
      }

      if (realExample && kp.answerText) {
        parts.push(secHead(nextAnsDocNum(), '本课典型例题 · 标准详解'));
        parts.push(wPara(kp.answerText, { sz: 20, before: 40, after: 80 }));
      }

      if (qItems.length) {
        parts.push(secHead(nextAnsDocNum(), '预习质量验收快测 · 答案与解析'));
        qItems.forEach((item, idx) => {
          const isChoice = item.type === 'CHOICE' && Array.isArray(item.options);
          const ansLbl = isChoice ? letters[Number(item.correctIdx || 0)] : (item.tfCorrect ? '√ 正确' : '× 有误');
          parts.push(wPara([
            wRun(`第 ${idx + 1} 题  【${ansLbl}】 `, { bold: true, sz: 20, color: '1E3A8A' }),
            wRun(item.explanation || '', { sz: 20, color: '1E293B' })
          ], { before: 30, after: 55 }));
        });
      }
    }

    const blob = createDocxBlob(parts.join('\n'));
    const shortTitle = String(kp.corePoint || kp.id).replace(/（.*?）/, '').trim();
    downloadBlob(blob, `${kp.semester}_${kp.subject}_预习单_${shortTitle}.docx`);
    if (typeof showToast === 'function') showToast('📄 已导出原生 Word (.docx) 预习单，可用 Word / WPS / Pages 自由改字号！');
  };

  window.pvExportDoubtHubDocx = function () {
    if (!window.SimpleDocx) return;
    const { wPara, wTable, createDocxBlob, downloadBlob } = window.SimpleDocx;
    const doubts = collectAllActiveDoubts().filter(d => !d.resolved);
    const parts = [];
    parts.push(wPara(`明日课堂重点听讲「?」提问总单（待解决 ${doubts.length} 条）`, {
      align: 'center', bold: true, sz: 30, color: '0F172A', before: 0, after: 120, borderBottom: '0F172A', borderBottomSz: 12
    }));
    const rows = [['学期 / 学科', '对应课次', '我的卡壳疑点（课堂听懂打勾）', '已听懂']];
    if (doubts.length === 0) {
      rows.push(['—', '—', '当前暂无待解决的课堂疑点', '□']);
    } else {
      doubts.forEach(d => rows.push([`${d.semester} · ${d.subject}`, d.corePoint, d.text, { text: '□', align: 'center' }]));
    }
    parts.push(wTable(rows, [1600, 2600, 4538, 900], { headerRow: true, sz: 20, padY: 65, padX: 80 }));
    const blob = createDocxBlob(parts.join('\n'));
    downloadBlob(blob, `明日课堂提问总单_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.docx`);
    if (typeof showToast === 'function') showToast('📄 已导出原生 Word (.docx) 课堂提问总单！');
  };
})();
