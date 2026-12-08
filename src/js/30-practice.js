/*************************************************************************
 * 视图：刷题中心（科目列表 / 入口卡片）
 *************************************************************************/
VIEWS.practice = {
  render() {
    const st = stats();
    const subs = subjectStats();
    const newQ = newQuestions();
    const newDone = newQ.filter((q) => S.history[q.id]).length;

    return `
    <div class="page-pb">
      ${pageHead({
        title: '刷题',
        sub: `${esc(S.cat)} · 已练 ${st.done} / ${st.total} 题 · 正确率 ${st.acc ? st.acc + '%' : '—'}`,
        right: `<button class="icon-btn" data-act="cat" aria-label="切换类别">${icon('swap', 'w-[19px] h-[19px]')}</button>`,
      })}

      <section class="px-4">
        <div class="card p-4">
          <div class="flex items-center justify-between mb-3">
            <span class="text-[13px] font-medium">本类别覆盖率</span>
            <span class="cap tnum">${st.done} / ${st.total}</span>
          </div>
          <div class="h-2 rounded-full bg-surface-2 overflow-hidden">
            <div class="h-full rounded-full bg-brand transition-[width] duration-500" style="width:${st.coverage}%"></div>
          </div>
          <div class="grid grid-cols-2 gap-2.5 mt-3.5">
            <button class="btn-primary h-10.5 h-11 text-[14px]" data-act="seq">
              ${icon('book', 'w-4 h-4')}<span>顺序刷题</span>
            </button>
            <button class="btn-quiet h-11 text-[14px]" data-act="random">
              ${icon('refresh', 'w-4 h-4')}<span>随机 15 题</span>
            </button>
            <button class="btn-quiet h-11 text-[14px]" data-act="new">
              ${icon('flame', 'w-4 h-4')}<span>新纲专练 <span class="tnum text-brandtx">${newQ.length}</span></span>
            </button>
            <button class="btn-quiet h-11 text-[14px]" data-act="recite">
              ${icon('eye', 'w-4 h-4')}<span>背题速记</span>
            </button>
          </div>
        </div>
      </section>

      <section class="px-4 mt-6">
        <div class="flex items-baseline justify-between mb-2.5">
          <h2 class="h2">科目</h2>
          <span class="cap">${subs.length} 个科目</span>
        </div>
        <div class="card divide-y divide-line/70">
          ${subs
            .map((s) => {
              const isNew = catQuestions().some((q) => q.subject === s.sub && q.isNew2026);
              const tone = s.done === 0 ? 'text-ink3' : s.acc >= 80 ? 'text-oktx' : s.acc >= 60 ? 'text-warntx' : 'text-dangertx';
              return `<button class="w-full flex items-center gap-3 p-4 text-left press" data-sub="${esc(s.sub)}">
                <span class="w-9 h-9 rounded-xl bg-surface-2 grid place-items-center text-[12px] font-semibold text-ink2 shrink-0 tnum">${s.done}/${s.total}</span>
                <span class="flex-1 min-w-0">
                  <span class="flex items-center gap-1.5">
                    <span class="text-[14.5px] font-medium truncate">${esc(s.sub)}</span>
                    ${isNew ? `<span class="chip bg-brand/10 text-brandtx !px-1.5 !py-0 !text-[10.5px]">新考点</span>` : ''}
                  </span>
                  <span class="block mt-1.5">${bar(s.done / Math.max(1, s.total) * 100, s.acc >= 80 ? 'bg-ok' : s.acc >= 60 ? 'bg-warn' : 'bg-brand')}</span>
                </span>
                <span class="tnum text-[12.5px] font-medium ${tone} w-10 text-right">${s.done ? s.acc + '%' : '—'}</span>
                ${icon('chevron', 'w-4 h-4 text-ink3 shrink-0')}
              </button>`;
            })
            .join('')}
        </div>
      </section>

      <p class="text-center cap mt-5">左右滑动可快速切题，答错自动入错题本</p>
    </div>`;
  },
  mount() {
    const app = document.getElementById('app');
    app.querySelector('[data-act="cat"]').onclick = openCategorySheet;
    app.querySelector('[data-act="seq"]').onclick = () => startDrill(catQuestions(), `${S.cat} · 顺序刷题`);
    app.querySelector('[data-act="random"]').onclick = () => startDrill(shuffle(catQuestions()).slice(0, 15), '随机 15 题');
    app.querySelector('[data-act="new"]').onclick = () => startDrill(newQuestions(), '2026 新纲变动专练');
    app.querySelector('[data-act="recite"]').onclick = () => {
      S.mode = 'recite'; save(true);
      startDrill(catQuestions(), `${S.cat} · 背题速记`);
    };
    app.querySelectorAll('[data-sub]').forEach((b) => {
      b.onclick = () => {
        const sub = b.dataset.sub;
        S.mode = 'practice'; save(true);
        startDrill(catQuestions().filter((q) => q.subject === sub), sub);
      };
    });
  },
};
