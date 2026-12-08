/*************************************************************************
 * 视图：首页
 *************************************************************************/
/** 确定性的文本截断：按字符数截断并在末尾加省略号（不依赖 CSS line-clamp） */
function shorten(str, n) {
  const t = String(str || '').trim();
  if (t.length <= n) return t;
  // 尽量在标点处断开，避免截在词中间
  const cut = t.slice(0, n);
  const m = cut.match(/^[\s\S]*[，。；：、,.;:]/);
  return (m ? m[0] : cut).replace(/[，。；：、,.;:]$/, '') + '…';
}

function ringSvg(pct, { size = 96, stroke = 8, color = 'rgb(var(--c-brand))', track = 'rgb(var(--c-surface-2))', label = '', sub = '' } = {}) {
  const p = clamp(pct, 0, 100);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  // 0% 时不渲染进度弧：stroke-linecap=round 会让 0 长度也留下一个孤点，像渲染错误
  const shown = p;
  return `<div class="relative shrink-0" style="width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" class="-rotate-90">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/>
      ${shown > 0 ? `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round"
        class="ring-anim" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c - (shown / 100) * c).toFixed(1)}"/>` : ''}
    </svg>
    <div class="absolute inset-0 flex flex-col items-center justify-center">
      <span class="tnum font-semibold leading-none" style="font-size:${Math.round(size * 0.26)}px">${label}</span>
      ${sub ? `<span class="text-ink3 mt-0.5" style="font-size:${Math.round(size * 0.12)}px">${sub}</span>` : ''}
    </div>
  </div>`;
}

function bar(pct, cls = 'bg-brand') {
  return `<div class="h-1.5 rounded-full bg-surface-2 overflow-hidden"><div class="h-full rounded-full ${cls} transition-[width] duration-500" style="width:${clamp(pct, 0, 100)}%"></div></div>`;
}

function levelLabel() {
  return META.categories[S.cat].levels[S.lvl];
}

VIEWS.home = {
  render() {
    const st = stats();
    const goal = S.dailyGoal;
    const today = todayCount();
    const goalPct = Math.round((today / goal) * 100);
    const days = daysToExam();
    const weak = weakSubjects();
    const newQ = newQuestions();
    const newDone = newQ.filter((q) => S.history[q.id]).length;
    const wrongN = st.wrong;
    const greet = (() => {
      const h = new Date().getHours();
      return h < 6 ? '夜深了' : h < 11 ? '早上好' : h < 14 ? '中午好' : h < 18 ? '下午好' : '晚上好';
    })();

    return `
    <div class="page-pb">
      <header class="px-4 pt-4 pb-1 flex items-center justify-between gap-2">
        <button class="flex items-center gap-2.5 -ml-1 px-1 py-1 rounded-xl active:opacity-70" data-act="cat">
          <span class="w-9 h-9 rounded-[13px] bg-brand grid place-items-center text-white shadow-[0_4px_10px_-4px_rgb(var(--c-brand)/.8)]">
            ${icon('layers', 'w-[19px] h-[19px]')}
          </span>
          <span class="text-left">
            <span class="flex items-center gap-1">
              <span class="text-[15px] font-semibold leading-tight">${esc(S.cat)}</span>
              ${icon('chevronDown', 'w-3.5 h-3.5 text-ink3')}
            </span>
            <span class="block cap mt-0.5">${esc(levelLabel())}</span>
          </span>
        </button>
        <div class="flex items-center gap-1">
          <button class="icon-btn" data-act="theme" aria-label="切换外观">${icon(effectiveDark() ? 'sun' : 'moon', 'w-[19px] h-[19px]')}</button>
          <button class="icon-btn" data-go="me" aria-label="我的">${icon('settings', 'w-[19px] h-[19px]')}</button>
        </div>
      </header>

      <section class="px-4 mt-2">
        <div class="card p-5 relative overflow-hidden">
          <div class="absolute -right-10 -top-12 w-40 h-40 rounded-full pointer-events-none" aria-hidden="true" style="background:radial-gradient(circle, rgb(var(--c-brand)/.10), transparent 70%)"></div>
          <div class="relative flex items-center justify-between gap-4">
            <div class="min-w-0">
              ${days > 0 ? `
                <p class="cap">${greet}，距综合笔试还有</p>
                <div class="flex items-end gap-1.5 mt-1">
                  <span class="tnum text-[44px] leading-none font-semibold tracking-tight">${days}</span>
                  <span class="text-[13px] text-ink2 mb-1">天</span>
                </div>
              ` : `
                <p class="cap">${greet}，本年度考试已结束</p>
                <div class="mt-1.5">
                  <span class="chip bg-warntx/10 text-warntx">${icon('info', 'w-3.5 h-3.5')}倒计时已归零</span>
                </div>
                <p class="text-[13px] text-ink2 mt-1.5 leading-snug">设置下一次考试日期即可继续倒计时</p>
              `}
              ${days > 0 ? `
                <button class="mt-1 -mb-1 py-2 inline-flex items-center gap-1 text-[12.5px] text-ink2 rounded-lg active:opacity-60" data-act="examDate">
                  ${icon('calendar', 'w-3.5 h-3.5')}
                  <span class="tnum">${cnDate(examDateOf())}</span>
                  <span class="text-ink3">· 目标 ${META.categories[S.cat].scores[S.lvl].pass} 分</span>
                </button>
              ` : `
                <button class="mt-2 py-2.5 px-3 rounded-xl border border-line inline-flex items-center gap-1.5 text-[13px] font-medium text-brandtx active:opacity-70" data-act="examDate">
                  ${icon('calendar', 'w-4 h-4')}<span>设置下一次考试日期</span>${icon('chevron', 'w-3.5 h-3.5')}
                </button>
              `}
            </div>
            ${ringSvg(goalPct, { size: 88, stroke: 7, label: `${today}`, sub: `/${goal} 题` })}
          </div>
          <div class="relative mt-4 flex gap-2.5">
            <button class="btn-primary h-11 flex-1 text-[15px]" data-act="resume">
              ${icon(st.done ? 'arrowRight' : 'play', 'w-4 h-4', true)}<span>${st.done ? '继续刷题' : '开始刷题'}</span>
            </button>
            ${wrongN
              ? `<button class="btn-soft h-11 px-4 text-[14px]" data-act="wrongRedo">${icon('flag', 'w-4 h-4')}<span>错题 ${wrongN}</span></button>`
              : `<div class="h-11 px-3.5 rounded-xl border border-line grid place-items-center text-[12.5px] text-ink3">暂无错题</div>`}
          </div>
        </div>
      </section>

      <section class="px-4 mt-5">
        <div class="flex items-baseline justify-between mb-2.5">
          <h2 class="h2">今日计划</h2>
          <span class="cap tnum">${today}/${goal} 题</span>
        </div>
        <div class="card overflow-hidden divide-y divide-line/70">
          <button class="w-full flex items-center gap-3 p-4 text-left press" data-act="plan-new">
            <span class="w-9 h-9 rounded-xl bg-brand/10 text-brandtx grid place-items-center shrink-0">${icon('flame', 'w-[18px] h-[18px]')}</span>
            <span class="flex-1 min-w-0">
              <span class="block text-[14.5px] font-medium">2026 新纲变动专练</span>
              <span class="block cap mt-0.5 tnum">${newDone}/${newQ.length} 题已掌握</span>
            </span>
            <span class="flex items-center gap-1.5 shrink-0 w-[62px] justify-end">
              <span class="cap tnum">${Math.round((newDone / Math.max(1, newQ.length)) * 100)}%</span>
              ${icon('chevron', 'w-4 h-4 text-ink3')}
            </span>
          </button>
          <button class="w-full flex items-center gap-3 p-4 text-left press" data-go="practice">
            <span class="w-9 h-9 rounded-xl bg-ok/10 text-oktx grid place-items-center shrink-0">${icon('book', 'w-[18px] h-[18px]')}</span>
            <span class="flex-1 min-w-0">
              <span class="block text-[14.5px] font-medium">按科目推进</span>
              <span class="block cap mt-0.5 tnum">本类别覆盖率 ${st.coverage}%</span>
            </span>
            <span class="flex items-center justify-end shrink-0 w-[62px]">${icon('chevron', 'w-4 h-4 text-ink3')}</span>
          </button>
          <button class="w-full flex items-center gap-3 p-4 text-left press" data-act="weak">
            <span class="w-9 h-9 rounded-xl bg-warn/10 text-warntx grid place-items-center shrink-0">${icon('target', 'w-[18px] h-[18px]')}</span>
            <span class="flex-1 min-w-0">
              <span class="block text-[14.5px] font-medium">${weak.length ? '薄弱科目强化' : '薄弱项诊断'}</span>
              <span class="block cap mt-0.5 truncate">${weak.length ? weak.map((w) => w.sub).join(' · ') : '做题满 2 道后自动分析'}</span>
            </span>
            <span class="flex items-center justify-end shrink-0 w-[62px]">${icon('chevron', 'w-4 h-4 text-ink3')}</span>
          </button>
        </div>
      </section>

      <section class="px-4 mt-5">
        <div class="flex items-baseline justify-between mb-2.5">
          <h2 class="h2">学习概览</h2>
          <button class="text-[12.5px] text-brandtx font-medium py-2 -my-2 px-1 -mr-1" data-go="report">详细报告</button>
        </div>
        <div class="grid grid-cols-3 gap-3">
          ${[
            { k: st.done ? st.acc + '%' : '0%', l: '正确率', c: 'text-ink' },
            { k: st.done, l: '已练题数', c: 'text-ink' },
            { k: streakNow(), l: '连续天数', c: 'text-ink' },
          ]
            .map(
              (x) => `<div class="card p-3.5">
                <div class="tnum text-[22px] font-semibold leading-none ${x.c}">${x.k}</div>
                <div class="cap mt-1.5">${x.l}</div>
              </div>`
            )
            .join('')}
        </div>
      </section>

      <section class="px-4 mt-4">
        <div class="card p-4">
          <button class="w-full flex items-center justify-between gap-2 py-2.5 -my-2.5" data-act="syllabus">
            <span class="flex items-center gap-2">
              <span class="w-1.5 h-1.5 rounded-full bg-ok dot-live"></span>
              <span class="text-[14px] font-semibold">2026 考纲与法规已对齐</span>
            </span>
            <span class="flex items-center gap-0.5 text-[12.5px] text-brandtx">${S.seen ? '查看' : '查看变动'}${icon('chevron', 'w-3.5 h-3.5')}</span>
          </button>
          <p class="cap mt-2 leading-relaxed">${esc(shorten(META.categories[S.cat].points[0], 46))}</p>
        </div>
      </section>

      <p class="text-center cap mt-6 mb-2">题库 ${st.allTotal} 题 · 更新于 2025-09</p>
    </div>`;
  },
  mount() {
    const app = document.getElementById('app');
    const on = (name, fn) => {
      const el = app.querySelector(`[data-act="${name}"]`);
      if (el) el.onclick = fn;
    };
    on('cat', openCategorySheet);
    on('theme', () => { cycleTheme(); render(); });
    on('examDate', openExamDateSheet);
    on('resume', resumePractice);
    on('wrongRedo', () => startDrill(allQuestions().filter((q) => S.wrong[q.id]), '错题重做'));
    on('plan-new', () => startDrill(newQuestions(), '2026 新纲变动专练'));
    on('weak', startWeakDrill);
    on('syllabus', openSyllabusSheet);
  },
};

/* ---------- 首页动作 ---------- */
function resumePractice() {
  const qs = catQuestions();
  const next = qs.find((q) => !S.history[q.id]) || qs[0];
  if (!next) return toast('当前类别暂无题目', 'warn');
  startQuiz({ title: '继续刷题', questions: qs, startId: next.id });
}

function startDrill(list, title) {
  if (!list || !list.length) return toast('暂无可练题目', 'warn');
  startQuiz({ title, questions: list });
}

function startWeakDrill() {
  const weak = weakSubjects();
  if (!weak.length) return openDiagnoseSheet();
  const subs = new Set(weak.map((w) => w.sub));
  const qs = catQuestions().filter((q) => subs.has(q.subject) && !(S.history[q.id] && S.history[q.id].ok));
  startDrill(qs.length ? qs : catQuestions().filter((q) => subs.has(q.subject)), '薄弱科目强化');
}

function openDiagnoseSheet() {
  const rows = subjectStats()
    .slice(0, 8)
    .map(
      (s) => `<div class="flex items-center gap-3 py-2.5 border-b border-line/60 last:border-0">
        <span class="flex-1 text-[14px] truncate">${esc(s.sub)}</span>
        <span class="cap tnum">${s.done}/${s.total}</span>
        <span class="w-14">${bar(s.done ? s.acc : 0, s.acc >= 0 && s.acc < 60 ? 'bg-danger' : s.acc < 80 ? 'bg-warn' : 'bg-ok')}</span>
      </div>`
    )
    .join('');
  sheet('薄弱项诊断', `<p class="cap mb-3 leading-relaxed">每科做满 2 题后开始判定；正确率低于 80% 的科目会进入首页「薄弱科目强化」。</p><div>${rows}</div>`);
}

function openSyllabusSheet() {
  S.seen = true; save();
  const c = META.categories[S.cat];
  sheet(
    '2026 考纲与法规变动',
    `<div class="space-y-3">
      <div class="card-flat p-3.5">
        <div class="text-[13px] font-semibold mb-1">${esc(levelLabel())}</div>
        <div class="cap tnum">笔试 ${c.scores[S.lvl].full} 分 · 合格线 ${c.scores[S.lvl].pass} 分 · ${esc(c.examNote[S.lvl])}</div>
      </div>
      ${c.points.map((p, i) => `<div class="flex gap-2.5"><span class="w-5 h-5 rounded-md bg-brand/10 text-brandtx text-[11px] font-semibold grid place-items-center shrink-0 mt-0.5">${i + 1}</span><p class="text-[13.5px] leading-relaxed text-ink2">${esc(p)}</p></div>`).join('')}
      <div class="pt-1">
        <div class="text-[13px] font-semibold mb-2">其他类别速览</div>
        ${CATS.filter((k) => k !== S.cat)
          .map((k) => `<div class="py-2 border-b border-line/60 last:border-0"><div class="text-[13px] font-medium mb-0.5">${esc(k)}</div><p class="cap leading-relaxed">${esc(META.categories[k].points[0])}</p></div>`)
          .join('')}
      </div>
      <div class="pt-1">
        <div class="text-[13px] font-semibold mb-1.5">2026 考试日历</div>
        ${META.calendar.map((e) => `<div class="flex items-baseline gap-3 py-1.5"><span class="cap tnum w-12 shrink-0">${cnDate(e.d)}</span><span class="text-[13px] flex-1">${esc(e.t)}</span><span class="cap">${esc(e.s)}</span></div>`).join('')}
      </div>
      <p class="cap leading-relaxed pt-1">依据：${META.sources.map((s) => esc(s.t)).join('；')}</p>
    </div>`
  );
}

function openCategorySheet() {
  const body = CATS.map((k) => {
    const on = k === S.cat;
    return `<button class="w-full text-left p-3.5 rounded-xl border ${on ? 'border-brand bg-brand/[.06]' : 'border-line'} mb-2" data-cat="${k}">
      <div class="flex items-center justify-between">
        <span class="text-[14.5px] font-medium">${esc(k)}</span>
        ${on ? `<span class="text-brandtx">${icon('check', 'w-4 h-4')}</span>` : ''}
      </div>
      <div class="cap mt-1">${esc(META.categories[k].levels.join(' / '))}</div>
    </button>`;
  }).join('');
  const s = sheet('选择考试类别', body + `
    <div class="mt-3 pt-3 border-t border-line/70">
      <div class="text-[13px] font-medium mb-2">报考级别</div>
      <div class="seg" data-lvl-seg>
        ${META.categories[S.cat].levels.map((l, i) => `<button class="seg-item ${i === S.lvl ? 'seg-item-on' : ''}" data-lvl="${i}">${esc(l.replace('医师', ''))}</button>`).join('')}
      </div>
      <p class="cap mt-2">切换类别后，题库、分值与备考计划会同步切换（学习记录按题目独立保存，不会丢失）。</p>
    </div>`);

  s.root.querySelectorAll('[data-cat]').forEach((b) => {
    b.onclick = () => {
      S.cat = b.dataset.cat;
      S.lvl = 0;
      S.examDate = '';
      save(true);
      applyTheme();
      s.close();
      render();
      toast(`已切换到${S.cat}类别`);
    };
  });
  s.root.querySelectorAll('[data-lvl]').forEach((b) => {
    b.onclick = () => {
      S.lvl = Number(b.dataset.lvl);
      S.examDate = '';
      save(true);
      s.close();
      render();
      toast(`当前报考：${levelLabel()}`);
    };
  });
}

function openExamDateSheet() {
  const val = examDateOf();
  const s = sheet(
    '考试日期',
    `<p class="cap mb-3 leading-relaxed">默认按官方公布的 2026 年医学综合考试第一试日程，可按自己报考的类别调整。</p>
     <label class="block text-[13px] font-medium mb-1.5">我的考试日期</label>
     <input type="date" id="exam-date-input" value="${esc(val)}" class="w-full h-11 px-3 rounded-xl bg-surface-2 border border-line text-[15px] tnum" />
     <div class="grid grid-cols-2 gap-2 mt-3">
       ${META.categories[S.cat].exam.map((d, i) => `<button class="btn-quiet h-10 text-[13px]" data-preset="${d}">${esc(META.categories[S.cat].levels[i])} ${cnDate(d)}</button>`).join('')}
     </div>
     <p class="cap mt-3">提示：倒计时以本机日期为准，仅本地保存。</p>`,
    {
      onMount: (root) => {
        root.querySelectorAll('[data-preset]').forEach((b) => {
          b.onclick = () => { root.querySelector('#exam-date-input').value = b.dataset.preset; };
        });
      },
    }
  );
  s.root.querySelector('#exam-date-input').onchange = (e) => {
    S.examDate = e.target.value || '';
    save(true);
    s.close();
    render();
    toast('考试日期已更新');
  };
}
