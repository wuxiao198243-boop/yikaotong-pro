/*************************************************************************
 * 医考通 Pro v2 · 数据层 / 状态 / 工具
 * 题库与考纲数据由构建脚本注入（__BANK__ / __META__）
 *************************************************************************/
const BANK = "__BANK__";
const META = "__META__";

const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const DAY = 86400000;
const CATS = Object.keys(META.categories);

/* ---------- 本地日期（避免 UTC 解析导致的跨时区差一天） ---------- */
function ymd(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function parseYmd(s) {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
function daysBetween(a, b) {
  const A = parseYmd(a), B = parseYmd(b);
  return Math.round((B - A) / DAY);
}

/* ---------- 状态 ---------- */
const KEY = 'ykt_v2';
const LEGACY_KEY = 'yikaotong_pro_2026_v2';

const DEFAULT_STATE = {
  v: 2,
  cat: '临床',
  lvl: 0,
  theme: 'system',
  font: 'md',
  dailyGoal: 20,
  examDate: '',
  autoRemoveWrong: true,
  autoNext: false,
  mode: 'practice',
  history: {},
  wrong: {},
  fav: [],
  doubt: [],
  notes: {},
  daily: {},
  streak: 0,
  lastDay: '',
  customs: [],
  mockLog: [],
  ai: { mode: 'builtin', base: '', key: '', model: '' },
  aiCache: {},
  seen: false,
};

function clone(o) { return JSON.parse(JSON.stringify(o)); }

function migrate(legacy) {
  const s = clone(DEFAULT_STATE);
  if (!legacy || typeof legacy !== 'object') return s;
  s.cat = CATS.includes(legacy.category) ? legacy.category : s.cat;
  s.lvl = legacy.levelIndex === 1 ? 1 : 0;
  s.font = ['sm', 'md', 'lg'].includes(legacy.fontSize) ? legacy.fontSize : s.font;
  s.theme = legacy.darkMode ? 'dark' : 'light';
  s.dailyGoal = Number(legacy.dailyGoal) || s.dailyGoal;
  s.autoRemoveWrong = legacy.autoRemoveWrong !== false;
  s.mode = legacy.practiceMode === 'recite' ? 'recite' : 'practice';
  s.history = legacy.history || {};
  s.notes = legacy.notes || {};
  s.fav = Array.isArray(legacy.favorites) ? legacy.favorites.slice() : [];
  s.doubt = Array.isArray(legacy.doubts) ? legacy.doubts.slice() : [];
  s.customs = Array.isArray(legacy.customQuestions) ? legacy.customQuestions : [];
  s.daily = legacy.dailyLog || {};
  s.streak = Number(legacy.streakDays) || 0;
  s.lastDay = legacy.lastActiveDate || '';
  Object.keys(legacy.wrongBook || {}).forEach((id) => {
    s.wrong[id] = { n: legacy.wrongBook[id].count || 1, ts: legacy.wrongBook[id].lastWrong || Date.now() };
  });
  Object.keys(s.history).forEach((id) => {
    const h = s.history[id];
    if (h && typeof h.answered === 'number') s.history[id] = { a: h.answered, ok: !!h.correct, ts: h.ts || Date.now() };
  });
  s.examDate = s.cat === '临床' ? (legacy.examDate || '') : '';
  return s;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return Object.assign(clone(DEFAULT_STATE), JSON.parse(raw));
    const old = localStorage.getItem(LEGACY_KEY);
    if (old) {
      const s = migrate(JSON.parse(old));
      localStorage.setItem(KEY, JSON.stringify(s));
      return s;
    }
  } catch (e) { /* 存储损坏时静默回落 */ }
  return clone(DEFAULT_STATE);
}

let S = load();
let saveTimer = null;
function save(now) {
  const write = () => {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { toast('本地存储空间不足，本次记录未保存', 'danger'); }
  };
  if (now) { clearTimeout(saveTimer); write(); return; }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(write, 260);
}

/* ---------- 题库 ---------- */
function allQuestions() {
  return BANK.concat(S.customs || []);
}
function byId(id) {
  return allQuestions().find((q) => q.id === id);
}
function catQuestions(cat = S.cat) {
  return allQuestions().filter((q) => q.category === cat);
}
function newQuestions() {
  return allQuestions().filter((q) => q.isNew2026);
}
function subjectsOf(cat = S.cat) {
  const map = new Map();
  catQuestions(cat).forEach((q) => {
    if (!map.has(q.subject)) map.set(q.subject, []);
    map.get(q.subject).push(q);
  });
  return map;
}

/* ---------- 统计 ---------- */
function stats(cat = S.cat) {
  const qs = catQuestions(cat);
  const ids = new Set(qs.map((q) => q.id));
  let done = 0, ok = 0, wrongNow = 0;
  qs.forEach((q) => {
    const h = S.history[q.id];
    if (h) { done++; if (h.ok) ok++; }
    if (S.wrong[q.id]) wrongNow++;
  });
  const allDone = Object.keys(S.history).filter((id) => {
    const q = byId(id);
    if (!q) return false;
    return S.history[id];
  }).length;
  return {
    total: qs.length,
    done,
    left: qs.length - done,
    ok,
    acc: done ? Math.round((ok / done) * 100) : 0,
    coverage: qs.length ? Math.round((done / qs.length) * 100) : 0,
    wrong: wrongNow,
    fav: S.fav.filter((id) => ids.has(id)).length,
    note: Object.keys(S.notes).filter((id) => ids.has(id)).length,
    doubt: S.doubt.filter((id) => ids.has(id)).length,
    allTotal: allQuestions().length,
    allDone,
  };
}
function subjectStats(cat = S.cat) {
  const out = [];
  subjectsOf(cat).forEach((qs, sub) => {
    let done = 0, ok = 0;
    qs.forEach((q) => {
      const h = S.history[q.id];
      if (h) { done++; if (h.ok) ok++; }
    });
    out.push({ sub, total: qs.length, done, ok, acc: done ? Math.round((ok / done) * 100) : -1 });
  });
  return out.sort((a, b) => (b.done - a.done) || (b.total - a.total));
}
function weakSubjects(cat = S.cat, n = 3) {
  return subjectStats(cat)
    .filter((s) => s.done >= 2 && s.acc < 80)
    .sort((a, b) => a.acc - b.acc)
    .slice(0, n);
}
function todayCount() { return S.daily[ymd()] || 0; }

function examDateOf(cat = S.cat) {
  return S.examDate || META.categories[cat].exam[S.lvl] || META.categories[cat].exam[0];
}
function daysToExam(cat = S.cat) {
  return Math.max(0, daysBetween(ymd(), examDateOf(cat)));
}

function streakNow() {
  // 连续天数：昨天或今天有记录才算连续，否则显示 0（避免过期数字挂着）
  const t = ymd();
  if (S.daily[t]) return S.streak || 1;
  const y = ymd(new Date(Date.now() - DAY));
  return S.daily[y] ? S.streak || 1 : 0;
}

function recordAnswer(q, picked, isMock) {
  const ok = picked === q.answer;
  S.history[q.id] = { a: picked, ok, ts: Date.now() };
  const t = ymd();
  if (!S.daily[t]) {
    const gap = S.lastDay ? daysBetween(S.lastDay, t) : 0;
    S.streak = gap === 1 ? (S.streak || 0) + 1 : 1;
    S.lastDay = t;
    S.daily[t] = 0;
  }
  S.daily[t] += 1;
  if (!ok) {
    const w = S.wrong[q.id] || { n: 0 };
    S.wrong[q.id] = { n: w.n + 1, ts: Date.now() };
  } else if (S.wrong[q.id] && !isMock) {
    const w = S.wrong[q.id];
    if (w.n <= 1) delete S.wrong[q.id];
    else S.wrong[q.id] = { n: w.n - 1, ts: w.ts };
  }
  save();
  return ok;
}

/* ---------- 工具 ---------- */
function esc(s) {
  if (s === null || s === undefined) return '';
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function mmss(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
function cnDate(s) {
  const d = parseYmd(s);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function clamp(n, a, b) { return Math.min(b, Math.max(a, n)); }
function debounce(fn, ms) {
  let t = null;
  return function () { clearTimeout(t); const args = arguments; t = setTimeout(() => fn.apply(null, args), ms); };
}
