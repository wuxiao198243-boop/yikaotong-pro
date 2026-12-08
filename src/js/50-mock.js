/*************************************************************************
 * 视图：模考（组卷 / 答题 / 成绩单 / 历史）
 *************************************************************************/
VIEWS.mock = {
  render() {
    const meta = META.categories[S.cat];
    const pool = catQuestions();
    const full = meta.scores[S.lvl];
    const hist = (S.mockLog || []).slice(-3).reverse();

    return `
    <div class="page-pb">
      ${pageHead({
        title: '模考',
        sub: `${esc(levelLabel())} · 满分 ${full.full} · 合格 ${full.pass}`,
        right: `<button class="icon-btn" data-act="cat" aria-label="切换">${icon('swap', 'w-[19px] h-[19px]')}</button>`,
      })}

      <section class="px-4">
        <div class="card p-4">
          <div class="text-[13px] font-medium mb-2.5">组卷题量</div>
          <div class="grid grid-cols-3 gap-2" data-group="count">
            ${[10, 20, Math.min(40, pool.length)]
              .filter((v, i, a) => a.indexOf(v) === i)
              .map(
                (n, i) => `<button class="h-10 rounded-xl border text-[13.5px] font-medium ${i === 0 ? 'border-brand bg-brand/[.06] text-brandtx' : 'border-line text-ink2'}" data-val="${n}">${n} 题</button>`
              )
              .join('')}
          </div>

          <div class="text-[13px] font-medium mt-4 mb-2.5">范围</div>
          <div class="grid grid-cols-2 gap-2" data-group="scope">
            <button class="h-10 rounded-xl border border-brand bg-brand/[.06] text-brandtx text-[13px] font-medium" data-val="cat">本类别 ${pool.length} 题</button>
            <button class="h-10 rounded-xl border border-line text-ink2 text-[13px] font-medium" data-val="all">全库 ${allQuestions().length} 题</button>
          </div>

          <div class="text-[13px] font-medium mt-4 mb-2.5">限时</div>
          <div class="grid grid-cols-3 gap-2" data-group="mins">
            ${[10, 20, 30].map((m, i) => `<button class="h-10 rounded-xl border text-[13.5px] font-medium ${i === 1 ? 'border-brand bg-brand/[.06] text-brandtx' : 'border-line text-ink2'}" data-val="${m}">${m} 分钟</button>`).join('')}
          </div>

          <button class="btn-primary w-full h-12 mt-5 text-[15px] font-semibold" data-act="launch">
            ${icon('play', 'w-4 h-4', true)}开始模考
          </button>
          <p class="cap text-center mt-2.5">按答对率折算 ${full.full} 分制，${Math.round((full.pass / full.full) * 100)}% 为合格线</p>
        </div>
      </section>

      <section class="px-4 mt-6">
        <div class="flex items-baseline justify-between mb-2.5">
          <h2 class="h2">历史成绩</h2>
          ${(S.mockLog || []).length ? `<button class="text-[12.5px] text-ink2 py-2 -my-2 px-1" data-act="clear">清空</button>` : ''}
        </div>
        ${hist.length
          ? `<div class="card divide-y divide-line/70">${hist
              .map(
                (h) => `<button class="w-full flex items-center gap-3 p-3.5 text-left press" data-id="${h.id}">
                  <span class="w-11 h-11 rounded-xl grid place-items-center shrink-0 ${h.passed ? 'bg-ok/10 text-oktx' : 'bg-danger/10 text-dangertx'}">
                    <span class="tnum text-[14px] font-semibold">${h.score}</span>
                  </span>
                  <span class="flex-1 min-w-0">
                    <span class="block text-[14px] font-medium">${esc(h.title)}</span>
                    <span class="block cap mt-0.5 tnum">${cnDate(h.day)} · ${h.correct}/${h.total} 题 · 正确率 ${h.pct}%</span>
                  </span>
                  <span class="chip ${h.passed ? 'bg-ok/10 text-oktx' : 'bg-danger/10 text-dangertx'}">${h.passed ? '合格' : '未达线'}</span>
                </button>`
              )
              .join('')}</div>`
          : `<div class="card p-6 text-center">
              <div class="text-ink3 mb-1">${icon('target', 'w-7 h-7 mx-auto')}</div>
              <p class="cap">还没有模考记录，先来一次 10 题的小测</p>
            </div>`}
      </section>
    </div>`;
  },
  mount() {
    const app = document.getElementById('app');
    const on = (sel, fn) => { const el = app.querySelector(sel); if (el) el.onclick = fn; };
    on('[data-act="cat"]', openCategorySheet);

    const state = { count: 10, scope: 'cat', mins: 20 };
    app.querySelectorAll('[data-group]').forEach((g) => {
      g.querySelectorAll('[data-val]').forEach((b) => {
        b.onclick = () => {
          const key = g.dataset.group;
          state[key] = key === 'scope' ? b.dataset.val : Number(b.dataset.val);
          g.querySelectorAll('[data-val]').forEach((x) => {
            const on = x === b;
            x.className = `h-10 rounded-xl border text-[13.5px] font-medium ${on ? 'border-brand bg-brand/[.06] text-brandtx' : 'border-line text-ink2'}`;
          });
        };
      });
    });

    on('[data-act="launch"]', () => {
      const pool = state.scope === 'all' ? allQuestions() : catQuestions();
      const n = Math.min(state.count, pool.length);
      const qs = shuffle(pool).slice(0, n);
      startQuiz({
        title: `全真模考 · ${n} 题`,
        questions: qs,
        mock: true,
        minutes: state.mins,
        from: 'mock',
      });
    });

    const clear = app.querySelector('[data-act="clear"]');
    if (clear)
      clear.onclick = async () => {
        if (await confirmBox('清空模考记录？', '仅删除成绩单，不影响错题本与练习记录。', '清空', true)) {
          S.mockLog = [];
          save(true);
          render();
        }
      };

    app.querySelectorAll('[data-id]').forEach((b) => {
      b.onclick = () => openMockDetail(b.dataset.id);
    });
  },
};

function confirmSubmitMock() {
  const total = Q.list.length;
  const answered = Object.keys(Q.answers).length;
  modal({
    title: '确认交卷？',
    body: `<p>共 ${total} 题，已作答 <b class="text-ink">${answered}</b> 题${answered < total ? `，剩余 <b class="text-dangertx">${total - answered}</b> 题未答` : '，全部作答完毕'}。</p>`,
    actions: [
      { text: '继续检查', onClick: () => {} },
      { text: '交卷', style: 'btn-primary', onClick: () => submitMock(false) },
    ],
  });
}

function submitMock(auto) {
  clearInterval(Q.timer);
  const meta = META.categories[S.cat];
  const full = meta.scores[S.lvl];
  let correct = 0;
  const subMap = new Map();
  const wrongList = [];
  Q.list.forEach((q) => {
    const a = Q.answers[q.id];
    const ok = a && a.a === q.answer;
    if (!subMap.has(q.subject)) subMap.set(q.subject, { total: 0, ok: 0 });
    const s = subMap.get(q.subject);
    s.total += 1;
    if (ok) { s.ok += 1; correct += 1; }
    else wrongList.push(q);
    if (a) recordAnswer(q, a.a, true);
  });
  const pct = Math.round((correct / Q.list.length) * 100);
  const score = Math.round((correct / Q.list.length) * full.full);
  const report = {
    id: 'M' + Date.now(),
    day: ymd(),
    title: `${S.cat} · ${Q.list.length} 题`,
    total: Q.list.length,
    correct,
    pct,
    score,
    full: full.full,
    pass: full.pass,
    passed: score >= full.pass,
    used: Q.totalSec - Q.leftSec,
    auto: !!auto,
    subs: [...subMap.entries()].map(([k, v]) => ({ sub: k, ...v })).sort((a, b) => a.ok / a.total - b.ok / b.total),
    wrongIds: wrongList.map((q) => q.id),
  };
  S.mockLog = (S.mockLog || []).concat(report).slice(-30);
  save(true);
  Q.report = report;
  Q.mockWrong = wrongList;
  R.view = 'mockReport';
  render();
  window.scrollTo({ top: 0 });
}

VIEWS.mockReport = {
  hideTab: true,
  render() {
    const r = Q.report;
    if (!r) return `<div class="p-6 cap text-center">暂无成绩单</div>`;
    const tone = r.passed ? 'text-oktx' : 'text-dangertx';
    const wrongCount = (Q.mockWrong || []).length;
    const minutes = Math.floor(r.used / 60);
    const secs = r.used % 60;
    return `
    <div class="pb-[110px] min-h-screen">
      ${topbar({ title: '模考成绩单', sub: `${esc(r.title)} · ${cnDate(r.day)}${r.auto ? ' · 超时自动交卷' : ''}`, right: `<button class="text-[13px] text-ink2 px-2 py-2 -my-2" data-back>关闭</button>` })}

      <section class="px-4">
        <div class="card p-5 text-center">
          <div class="cap">折算成绩</div>
          <div class="mt-1.5 flex items-end justify-center gap-1">
            <span class="tnum text-[52px] leading-none font-semibold tracking-tight ${tone}">${r.score}</span>
            <span class="text-[14px] text-ink2 mb-1.5">/ ${r.full}</span>
          </div>
          <div class="mt-2 inline-flex items-center gap-1.5 chip ${r.passed ? 'bg-ok/10 text-oktx' : 'bg-danger/10 text-dangertx'}">
            ${icon(r.passed ? 'check' : 'warn', 'w-3.5 h-3.5')}${r.passed ? '达到合格线' : `距合格线 ${r.pass - r.score} 分`}
          </div>
          <div class="grid grid-cols-3 gap-2 mt-5 pt-4 border-t border-line/70">
            ${[
              { k: `${r.correct}/${r.total}`, l: '答对' },
              { k: `${r.pct}%`, l: '正确率' },
              { k: `${minutes}:${String(secs).padStart(2, '0')}`, l: '用时' },
            ]
              .map((x) => `<div><div class="tnum text-[16px] font-semibold">${x.k}</div><div class="cap mt-0.5">${x.l}</div></div>`)
              .join('')}
          </div>
        </div>
      </section>

      <section class="px-4 mt-5">
        <h2 class="h2 mb-2.5">分科表现</h2>
        <div class="card p-4 space-y-3">
          ${r.subs
            .map((s) => {
              const p = Math.round((s.ok / s.total) * 100);
              return `<div>
                <div class="flex items-baseline justify-between text-[13px] mb-1.5">
                  <span class="truncate pr-2">${esc(s.sub)}</span>
                  <span class="cap tnum shrink-0">${s.ok}/${s.total} · ${p}%</span>
                </div>
                ${bar(p, p >= 80 ? 'bg-ok' : p >= 60 ? 'bg-warn' : 'bg-danger')}
              </div>`;
            })
            .join('')}
        </div>
      </section>

      <p class="px-4 mt-3 cap leading-relaxed">建议：正确率低于 60% 的科目优先回到「刷题」做专项，再把错题重做一遍。</p>

      <div class="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[520px] bg-surface/94 backdrop-blur-xl border-t border-line/80 z-40 px-3 py-2.5 safe-b flex gap-2.5">
        <button class="btn-quiet h-11 flex-1" data-act="again">再考一次</button>
        ${wrongCount ? `<button class="btn-primary h-11 flex-[1.2]" data-act="redoWrong">重做错题 (${wrongCount})</button>` : `<button class="btn-primary h-11 flex-1" data-act="done">完成</button>`}
      </div>
    </div>`;
  },
  mount() {
    const app = document.getElementById('app');
    app.querySelectorAll('[data-back]').forEach((b) => (b.onclick = () => go('mock')));
    const again = app.querySelector('[data-act="again"]');
    if (again) again.onclick = () => go('mock');
    const rw = app.querySelector('[data-act="redoWrong"]');
    if (rw) rw.onclick = () => startQuiz({ title: '模考错题重做', questions: Q.mockWrong || [], from: 'mock' });
    const done = app.querySelector('[data-act="done"]');
    if (done) done.onclick = () => go('home');
  },
};

function openMockDetail(id) {
  const h = (S.mockLog || []).find((x) => x.id === id);
  if (!h) return;
  const wrongs = h.wrongIds.map(byId).filter(Boolean);
  sheet(
    h.title,
    `<div class="grid grid-cols-3 gap-2 mb-4">
      ${[
        { k: h.score + '/' + h.full, l: '折算分' },
        { k: h.correct + '/' + h.total, l: '答对' },
        { k: h.pct + '%', l: '正确率' },
      ].map((x) => `<div class="card-flat p-3 text-center"><div class="tnum text-[16px] font-semibold">${x.k}</div><div class="cap mt-0.5">${x.l}</div></div>`).join('')}
    </div>
    ${wrongs.length ? `<button class="btn-primary h-11 w-full mb-3" data-redo>重做本次错题 (${wrongs.length})</button>
      <div class="space-y-0.5">${wrongs.map((q) => `<button class="w-full text-left py-2.5 border-b border-line/60 last:border-0" data-q="${q.id}"><div class="text-[13.5px] clamp-2">${esc(q.stem)}</div><div class="cap mt-1">${esc(q.subject)} · 正确答案 ${LETTERS[q.answer]}</div></button>`).join('')}</div>`
      : `<p class="cap">本次全部答对，无需重做。</p>`}`,
    {
      subtitle: cnDate(h.day),
      onMount: (root) => {
        const rb = root.querySelector('[data-redo]');
        if (rb) rb.onclick = () => { closeSheet(); startQuiz({ title: '历史错题重做', questions: wrongs, from: 'mock' }); };
        root.querySelectorAll('[data-q]').forEach((b) => {
          b.onclick = () => {
            const q = byId(b.dataset.q);
            if (q) { closeSheet(); startQuiz({ title: '单题精练', questions: [q], from: 'mock' }); }
          };
        });
      },
    }
  );
}
