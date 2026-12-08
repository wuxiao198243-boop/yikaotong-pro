/*************************************************************************
 * 视图：答题（练习 / 背题 / 模考共用）
 *************************************************************************/
const Q = {
  title: '',
  list: [],
  i: 0,
  mock: false,
  answers: {},
  totalSec: 0,
  leftSec: 0,
  timer: null,
  report: null,
  from: 'practice',
  showAnalysis: false,
};

function startQuiz({ title, questions, startId, mock = false, minutes = 15, from = 'practice' }) {
  if (!questions || !questions.length) return toast('暂无可答题目', 'warn');
  clearInterval(Q.timer);
  Q.title = title;
  Q.list = questions;
  Q.i = Math.max(0, startId ? questions.findIndex((q) => q.id === startId) : 0);
  Q.mock = mock;
  Q.answers = {};
  Q.report = null;
  Q.from = from;
  Q.showAnalysis = false;
  Q.totalSec = minutes * 60;
  Q.leftSec = Q.totalSec;
  if (mock) {
    Q.timer = setInterval(() => {
      Q.leftSec -= 1;
      const el = document.getElementById('q-timer');
      if (el) el.textContent = mmss(Q.leftSec);
      if (Q.leftSec <= 5 && Q.leftSec > 0) {
        const t = document.getElementById('q-timer-wrap');
        if (t) t.classList.add('text-dangertx');
      }
      if (Q.leftSec <= 0) {
        clearInterval(Q.timer);
        toast('考试时间到，已自动交卷', 'warn');
        submitMock(true);
      }
    }, 1000);
  }
  R.view = 'quiz';
  render();
  window.scrollTo({ top: 0 });
}

function quitQuiz() {
  const answered = Q.mock ? Object.keys(Q.answers).length : Q.list.filter((q) => S.history[q.id]).length;
  modal({
    title: Q.mock ? '退出模考？' : '退出答题？',
    body: `<p>${Q.mock ? '本次模考进度不会保存，退出后需要重新组卷。' : `本次已作答 ${answered} 题，作答记录已实时保存。`}</p>`,
    actions: [
      { text: '继续答题', onClick: () => {} },
      {
        text: '退出',
        style: 'btn-danger',
        onClick: () => {
          clearInterval(Q.timer);
          Q.mock ? go('mock') : go(Q.from === 'review' ? 'review' : 'practice');
        },
      },
    ],
  });
}

function currentQ() { return Q.list[Q.i]; }
function answerOf(q) {
  return Q.mock ? Q.answers[q.id] : S.history[q.id];
}

VIEWS.quiz = {
  hideTab: true,
  render() {
    const q = currentQ();
    if (!q) return `<div class="p-8 text-center cap">题目已结束</div>`;
    const picked = answerOf(q);
    const isRecite = !Q.mock && S.mode === 'recite';
    const revealed = isRecite || (picked && picked.a !== undefined) || Q.showAnalysis;
    const fav = S.fav.includes(q.id);
    const doubt = S.doubt.includes(q.id);
    const isNew = q.isNew2026;

    return `
    <div id="qwrap" class="pb-[92px] min-h-screen">
      <header class="sticky top-0 z-30 bg-bg/92 backdrop-blur-xl px-3 pt-2.5 pb-2 flex items-center gap-1.5">
        <button class="icon-btn -ml-1" data-back aria-label="返回">${icon('close', 'w-[20px] h-[20px]')}</button>
        <div class="flex-1 min-w-0">
          <div class="h-1.5 rounded-full bg-surface-2 overflow-hidden">
            <div class="h-full rounded-full bg-brand transition-[width] duration-300" style="width:${((Q.i + 1) / Q.list.length) * 100}%"></div>
          </div>
        </div>
        <span class="tnum text-[12.5px] text-ink2 shrink-0 px-1">${Q.i + 1} / ${Q.list.length}</span>
        ${Q.mock
          ? `<span id="q-timer-wrap" class="tnum text-[13px] font-semibold px-2 py-1 rounded-lg bg-surface-2 text-ink2"><span id="q-timer">${mmss(Q.leftSec)}</span></span>`
          : `<button class="icon-btn" data-act="sheet" aria-label="答题卡">${icon('layers', 'w-[19px] h-[19px]')}</button>`}
      </header>

      <div class="px-4">
        <div class="flex items-center gap-1.5 mb-3 flex-wrap">
          <span class="chip bg-surface-2 text-ink2">${esc(q.subject)}</span>
          <span class="chip bg-surface-2 text-ink2">${esc(q.type)} 型</span>
          ${isNew ? `<span class="chip bg-brand/10 text-brandtx">${esc(q.syllabusTag)}</span>` : ''}
          ${isRecite ? `<span class="chip bg-warn/10 text-warntx">背题</span>` : ''}
        </div>

        <h2 class="q-stem-text font-medium text-ink">${esc(q.stem)}</h2>

        <div class="mt-4 space-y-2.5" id="opts">
          ${q.options
            .map((opt, idx) => {
              let cls = 'border-line bg-surface';
              let badge = 'bg-line/60 text-ink font-semibold';
              let tail = '';
              if (revealed && !Q.mock) {
                if (idx === q.answer) { cls = 'border-ok bg-ok/[.07]'; badge = 'bg-okfill text-white'; tail = icon('check', 'w-4.5 h-4.5 w-[18px] h-[18px] text-oktx'); }
                else if (picked && picked.a === idx) { cls = 'border-danger bg-danger/[.06] anim-shake'; badge = 'bg-dangertx text-white'; tail = icon('close', 'w-[18px] h-[18px] text-dangertx'); }
              } else if (picked && picked.a === idx) {
                cls = 'border-brand bg-brand/[.06]'; badge = 'bg-brand/20 text-brandtx';
              }
              return `<button class="w-full text-left flex gap-3 p-3.5 rounded-xl border transition-colors press ${cls}" data-opt="${idx}" ${revealed && !Q.mock ? 'disabled' : ''}>
                <span class="w-6 h-6 rounded-lg grid place-items-center text-[12.5px] font-semibold shrink-0 mt-0.5 ${badge}">${LETTERS[idx]}</span>
                <span class="q-opt-text flex-1">${esc(opt)}</span>
                ${tail}
              </button>`;
            })
            .join('')}
        </div>

        <div class="flex items-center justify-between mt-3 px-0.5">
          <div class="flex items-center gap-1">
            <button class="icon-btn ${fav ? 'text-warntx' : ''}" data-act="fav" aria-label="收藏">${icon('star', 'w-[19px] h-[19px]', fav)}</button>
            <button class="icon-btn ${doubt ? 'text-dangertx' : ''}" data-act="doubt" aria-label="存疑">${icon('flag', 'w-[19px] h-[19px]', doubt)}</button>
            <button class="icon-btn" data-act="note" aria-label="笔记">${icon('note', 'w-[19px] h-[19px]')}</button>
          </div>
          <span class="cap">${Q.mock ? '模考不显示答案解析' : '滑动切题'}</span>
        </div>

        ${revealed && !Q.mock ? renderAnalysis(q, picked) : ''}
        ${!revealed && !Q.mock ? `<p class="cap text-center mt-8">选择答案后查看解析与口诀</p>` : ''}
      </div>

      <div class="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[520px] bg-surface/94 backdrop-blur-xl border-t border-line/80 z-40">
        <div class="flex items-center gap-2 px-3 py-2.5 safe-b">
          <button class="btn-quiet h-11 px-4 text-[14px]" data-act="prev" ${Q.i === 0 ? 'disabled' : ''}>上一题</button>
          ${Q.i === Q.list.length - 1
            ? Q.mock
              ? `<button class="btn-primary h-11 flex-1 text-[15px]" data-act="submit">交卷</button>`
              : `<button class="btn-primary h-11 flex-1 text-[15px]" data-act="finish">完成练习</button>`
            : `<button class="btn-primary h-11 flex-1 text-[15px]" data-act="next">下一题</button>`}
        </div>
      </div>
    </div>`;
  },
  mount() {
    const app = document.getElementById('app');
    const q = currentQ();
    if (!q) return;

    app.querySelectorAll('[data-back]').forEach((b) => (b.onclick = quitQuiz));
    app.querySelectorAll('[data-opt]').forEach((b) => {
      b.onclick = () => pickOption(Number(b.dataset.opt));
    });
    const act = (name, fn) => {
      const el = app.querySelector(`[data-act="${name}"]`);
      if (el) el.onclick = fn;
    };
    act('fav', () => toggleFav(q));
    act('doubt', () => toggleDoubt(q));
    act('note', () => openNoteSheet(q));
    act('sheet', openAnswerSheet);
    act('prev', prevQ);
    act('next', nextQ);
    act('finish', finishPractice);
    act('submit', () => confirmSubmitMock());
    act('ai', () => askAI(q));
    bindSwipe();

    // 恢复模考计时显示
    if (Q.mock) {
      const t = document.getElementById('q-timer');
      if (t) t.textContent = mmss(Q.leftSec);
    }
  },
};

function renderAnalysis(q, picked) {
  const ok = picked && picked.a === q.answer;
  const cached = S.aiCache[q.id];
  return `
  <div class="anim-view mt-5 space-y-3">
    <div class="card p-4">
      <div class="flex items-center justify-between mb-3">
        <div class="flex items-center gap-2">
          <span class="text-[13px] text-ink2">正确答案</span>
          <span class="w-6 h-6 rounded-lg bg-okfill text-white grid place-items-center text-[12.5px] font-bold">${LETTERS[q.answer]}</span>
        </div>
        ${picked && picked.a !== undefined
          ? `<span class="text-[12.5px] font-medium ${ok ? 'text-oktx' : 'text-dangertx'}">${ok ? '回答正确' : '答错 · 已入错题本'}</span>`
          : ''}
      </div>
      <div class="rounded-xl bg-surface-2 px-3 py-2 mb-3">
        <span class="text-[12px] text-ink3">核心考点</span>
        <div class="text-[13.5px] font-medium mt-0.5">${esc(q.keyPoint)}</div>
      </div>
      <p class="text-[14px] leading-relaxed text-ink2 whitespace-pre-wrap">${esc(q.explanation)}</p>
    </div>

    <div class="rounded-xl border border-warn/25 bg-warn/[.07] p-3.5">
      <div class="flex items-center gap-1.5 text-[12px] font-medium text-warntx mb-1">${icon('info', 'w-3.5 h-3.5')}速记口诀</div>
      <p class="text-[14px] font-medium leading-relaxed">${esc(q.mnemonic)}</p>
    </div>

    <div class="card p-4">
      <button class="w-full flex items-center justify-between py-2 -my-1" data-act="ai">
        <span class="flex items-center gap-2 text-[13.5px] font-medium">${icon('ai', 'w-4 h-4 text-brandtx')} AI 深度讲解 / 易混鉴别</span>
        <span class="cap">${cached ? '重新生成' : '生成'}</span>
      </button>
      <div id="ai-out" class="mt-2.5 text-[13.5px] leading-relaxed text-ink2 whitespace-pre-wrap ${cached ? '' : 'hidden'}">${cached ? esc(cached) : ''}</div>
    </div>
  </div>`;
}

/* ---------- 答题动作 ---------- */
function pickOption(idx) {
  const q = currentQ();
  if (!q) return;
  if (Q.mock) {
    Q.answers[q.id] = { a: idx };
    if (S.autoNext && Q.i < Q.list.length - 1) { setTimeout(nextQ, 140); }
    else render();
    return;
  }
  if (S.mode === 'recite') {
    toast('背题模式下不记录作答，可切换到刷题模式', 'info');
    return;
  }
  const existing = S.history[q.id];
  if (existing && existing.a !== undefined) return;
  const ok = recordAnswer(q, idx, false);
  if (!ok && navigator.vibrate) navigator.vibrate(30);
  render();
  if (ok && S.autoNext && Q.i < Q.list.length - 1) setTimeout(nextQ, 520);
}

function nextQ() {
  if (Q.i < Q.list.length - 1) {
    Q.i += 1;
    Q.showAnalysis = false;
    render();
    window.scrollTo({ top: 0 });
  } else if (Q.mock) {
    confirmSubmitMock();
  } else {
    finishPractice();
  }
}
function prevQ() {
  if (Q.i > 0) {
    Q.i -= 1;
    Q.showAnalysis = false;
    render();
    window.scrollTo({ top: 0 });
  }
}
function jumpQ(i) {
  Q.i = i;
  Q.showAnalysis = false;
  closeSheet();
  render();
  window.scrollTo({ top: 0 });
}

function toggleFav(q) {
  const i = S.fav.indexOf(q.id);
  if (i >= 0) { S.fav.splice(i, 1); toast('已取消收藏'); }
  else { S.fav.push(q.id); toast('已收藏', 'ok'); }
  save(true);
  render();
}
function toggleDoubt(q) {
  const i = S.doubt.indexOf(q.id);
  if (i >= 0) { S.doubt.splice(i, 1); toast('已取消存疑'); }
  else { S.doubt.push(q.id); toast('已标记存疑，可在错题页查看', 'warn'); }
  save(true);
  render();
}

function openNoteSheet(q) {
  sheet(
    '我的笔记',
    `<textarea id="note-in" rows="6" placeholder="记录易错点、鉴别要点、口诀..." class="w-full p-3 rounded-xl bg-surface-2 border border-line text-[14px] leading-relaxed focus:outline-none focus:border-brand">${esc(S.notes[q.id] || '')}</textarea>
     <div class="flex gap-2.5 mt-3">
       <button class="btn-quiet h-11 flex-1" data-del>清空</button>
       <button class="btn-primary h-11 flex-1" data-save>保存笔记</button>
     </div>`,
    {
      subtitle: q.subject,
      onMount: (root) => {
        root.querySelector('[data-save]').onclick = () => {
          const v = root.querySelector('#note-in').value.trim();
          if (v) { S.notes[q.id] = v; toast('笔记已保存', 'ok'); }
          else { delete S.notes[q.id]; toast('笔记已清空'); }
          save(true);
          closeSheet();
        };
        root.querySelector('[data-del]').onclick = () => {
          delete S.notes[q.id]; save(true); closeSheet(); toast('笔记已清空');
        };
      },
    }
  );
}

function openAnswerSheet() {
  const cells = Q.list
    .map((q, i) => {
      const a = answerOf(q);
      let cls = 'bg-surface-2 text-ink2';
      if (i === Q.i) cls = 'bg-brand-ink text-white';
      else if (a && a.a !== undefined) cls = Q.mock ? 'bg-brand/12 text-brandtx' : a.ok ? 'bg-ok/12 text-oktx' : 'bg-danger/12 text-dangertx';
      else if (Q.mock && Q.answers[q.id]) cls = 'bg-brand/12 text-brandtx';
      return `<button class="h-10 rounded-xl text-[13.5px] font-medium ${cls}" data-jump="${i}">${i + 1}</button>`;
    })
    .join('');
  const done = Q.mock ? Object.keys(Q.answers).length : Q.list.filter((q) => S.history[q.id]).length;
  const s = sheet(
    '答题卡',
    `<div class="flex items-center gap-4 mb-3.5 text-[12px] text-ink2">
      <span class="flex items-center gap-1.5"><i class="w-2.5 h-2.5 rounded bg-ok/60"></i>答对</span>
      <span class="flex items-center gap-1.5"><i class="w-2.5 h-2.5 rounded bg-danger/60"></i>答错</span>
      <span class="flex items-center gap-1.5"><i class="w-2.5 h-2.5 rounded bg-brand/50"></i>当前</span>
      <span class="ml-auto tnum">${done}/${Q.list.length}</span>
    </div>
    <div class="grid grid-cols-5 gap-2.5">${cells}</div>
    <button class="btn-primary h-11 w-full mt-4" data-first-unanswered>跳到第一道未做题</button>`,
    {
      subtitle: Q.title,
      onMount: (root) => {
        root.querySelectorAll('[data-jump]').forEach((b) => (b.onclick = () => jumpQ(Number(b.dataset.jump))));
        root.querySelector('[data-first-unanswered]').onclick = () => {
          const idx = Q.list.findIndex((q) => !answerOf(q));
          jumpQ(idx >= 0 ? idx : Q.list.length - 1);
        };
      },
    }
  );
  return s;
}

function finishPractice() {
  const answered = Q.list.filter((q) => S.history[q.id]).length;
  const ok = Q.list.filter((q) => S.history[q.id] && S.history[q.id].ok).length;
  toast(`练习完成：${answered} 题，正确 ${ok} 题`, 'ok', 2600);
  const wrong = Q.list.filter((q) => S.history[q.id] && !S.history[q.id].ok);
  modal({
    title: '练习完成',
    body: `<div class="text-center py-2">
      <div class="tnum text-[40px] font-semibold leading-none">${answered ? Math.round((ok / answered) * 100) : 0}<span class="text-[18px]">%</span></div>
      <div class="cap mt-2">共 ${answered} 题 · 正确 ${ok} 题 · 错误 ${wrong.length} 题</div>
    </div>`,
    actions: [
      { text: '返回', style: 'btn-quiet', onClick: () => go('home') },
      wrong.length
        ? { text: `重做错题 (${wrong.length})`, style: 'btn-primary', onClick: () => startQuiz({ title: '错题重做', questions: wrong }) }
        : { text: '继续刷题', style: 'btn-primary', onClick: () => startDrill(catQuestions(), '继续刷题') },
    ],
  });
}

/* ---------- 滑动手势 ---------- */
function bindSwipe() {
  const el = document.getElementById('qwrap');
  if (!el) return;
  let x0 = 0, y0 = 0, t0 = 0, lock = false;
  el.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); lock = false;
  }, { passive: true });
  el.addEventListener('touchmove', (e) => {
    if (lock || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - x0;
    const dy = e.touches[0].clientY - y0;
    if (Math.abs(dx) > Math.abs(dy) * 1.6 && Math.abs(dx) > 24) lock = true;
  }, { passive: true });
  el.addEventListener('touchend', (e) => {
    if (!lock) return;
    const dx = e.changedTouches[0].clientX - x0;
    const dt = Date.now() - t0;
    if (Math.abs(dx) > 64 && dt < 700) dx < 0 ? nextQ() : prevQ();
    lock = false;
  }, { passive: true });
}

document.addEventListener('keydown', (e) => {
  if (R.view !== 'quiz') return;
  const tag = (e.target.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  const k = e.key.toUpperCase();
  if (LETTERS.includes(k)) { pickOption(LETTERS.indexOf(k)); e.preventDefault(); }
  else if (e.key === 'ArrowRight') nextQ();
  else if (e.key === 'ArrowLeft') prevQ();
  else if (e.key === 'Escape') quitQuiz();
});

/* ---------- AI 讲解 ---------- */
/* 内置通道：服务端固定模型与额度，客户端不持有任何密钥 */
const BUILTIN_AI = { base: 'https://a2a.yatainewenergy.com/ykt-ai' };
const AI_DEFAULT = { base: 'https://api.deepseek.com', model: 'deepseek-chat' };

function aiRoute() {
  const cfg = S.ai || {};
  if (cfg.mode === 'custom' && cfg.key) {
    return {
      url: (cfg.base || AI_DEFAULT.base).replace(/\/+$/, '') + '/v1/chat/completions',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + cfg.key },
      body: { model: cfg.model || AI_DEFAULT.model },
      custom: true,
    };
  }
  return { url: BUILTIN_AI.base + '/v1/chat/completions', headers: { 'Content-Type': 'application/json' }, body: {}, custom: false };
}

async function aiChat(messages, { temperature = 0.3 } = {}) {
  const r = aiRoute();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 60000);
  let res;
  try {
    res = await fetch(r.url, {
      method: 'POST',
      headers: r.headers,
      signal: ctrl.signal,
      body: JSON.stringify({ ...r.body, messages, temperature }),
    });
  } catch (e) {
    clearTimeout(timer);
    throw new Error(e.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK');
  }
  clearTimeout(timer);
  if (!res.ok) {
    let msg = '';
    try {
      const j = await res.json();
      msg = (j.error && (j.error.message || j.error)) || '';
    } catch (e) { /* 上游可能返回纯文本 */ }
    if (res.status === 429) throw new Error('RATE');
    throw new Error(msg ? String(msg).slice(0, 90) : 'HTTP ' + res.status);
  }
  const data = await res.json();
  const text = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  if (!text) throw new Error('EMPTY');
  return String(text).trim();
}

const AI_ERR = {
  RATE: '免费额度已达上限（每小时 40 次），请稍后再试',
  TIMEOUT: '请求超时，请重试',
  NETWORK: '网络不可达，请检查连接',
  EMPTY: 'AI 返回为空，请重试',
  NO_KEY: '请先在「我的 → AI 模型」填写 API Key',
};

function needKey() {
  modal({
    title: '先配置 AI 模型',
    body: `<p>AI 功能需要你自己的模型 API（默认兼容 OpenAI 协议，如 DeepSeek、通义千问、Kimi 等）。密钥只保存在本机浏览器，不会外传。</p>
      <p class="mt-2 cap">在「我的 → AI 模型」中填写 Base URL 与 API Key 即可启用。</p>`,
    actions: [
      { text: '稍后', onClick: () => {} },
      { text: '去配置', style: 'btn-primary', onClick: () => { go('me'); setTimeout(openAISheet, 260); } },
    ],
  });
}

async function askAI(q) {
  const out = document.getElementById('ai-out');
  const btn = document.querySelector('[data-act="ai"]');
  if (btn) btn.disabled = true;
  if (out) {
    out.classList.remove('hidden');
    out.innerHTML = `<span class="inline-flex items-center gap-1.5 text-ink3">${icon('ai', 'w-4 h-4 animate-pulse')}正在生成讲解…</span>`;
  }
  const prompt = `你是中国国家执业医师资格考试辅导专家。请针对下面这道题给出精炼讲解，控制在 220 字以内：
1) 一句话点出本题考点与干扰项错因；
2) 列出最容易混淆的 1—2 个对比考点（用「A 与 B：区别点」格式）。
题干：${q.stem}
选项：${q.options.map((o, i) => LETTERS[i] + '. ' + o).join(' / ')}
正确答案：${LETTERS[q.answer]}
官方解析：${q.explanation}`;
  try {
    const text = await aiChat([{ role: 'user', content: prompt }]);
    S.aiCache[q.id] = text;
    save();
    if (out) out.textContent = text;
  } catch (e) {
    const msg = AI_ERR[e.message] || e.message;
    if (out) out.textContent = '生成失败：' + msg;
  } finally {
    if (btn) btn.disabled = false;
  }
}
