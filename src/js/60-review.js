/*************************************************************************
 * 视图：错题本 / 收藏 / 笔记 / 存疑
 *************************************************************************/
const RT = { tab: 'wrong', sub: '全部', q: '' };

function reviewList() {
  const all = allQuestions();
  const map = { wrong: [], fav: [], note: [], doubt: [] };
  all.forEach((q) => {
    if (S.wrong[q.id]) map.wrong.push(q);
    if (S.fav.includes(q.id)) map.fav.push(q);
    if (S.notes[q.id]) map.note.push(q);
    if (S.doubt.includes(q.id)) map.doubt.push(q);
  });
  let list = map[RT.tab] || [];
  if (RT.sub !== '全部') list = list.filter((q) => q.subject === RT.sub);
  if (RT.q.trim()) {
    const k = RT.q.trim().toLowerCase();
    list = list.filter((q) => (q.stem + q.subject + q.keyPoint).toLowerCase().includes(k));
  }
  return { list, counts: { wrong: map.wrong.length, fav: map.fav.length, note: map.note.length, doubt: map.doubt.length } };
}

VIEWS.review = {
  render() {
    const { list, counts } = reviewList();
    const tabs = [
      ['wrong', '错题', counts.wrong],
      ['fav', '收藏', counts.fav],
      ['note', '笔记', counts.note],
      ['doubt', '存疑', counts.doubt],
    ];
    const subSet = new Set(allQuestions().filter((q) => (RT.tab === 'wrong' ? S.wrong[q.id] : RT.tab === 'fav' ? S.fav.includes(q.id) : RT.tab === 'note' ? S.notes[q.id] : S.doubt.includes(q.id))).map((q) => q.subject));
    const subs = ['全部'].concat([...subSet]);

    return `
    <div class="page-pb">
      ${pageHead({ title: '错题本', sub: '答错自动收录，答对可自动移出', right: `<button class="icon-btn" data-act="setting" aria-label="设置">${icon('settings', 'w-[19px] h-[19px]')}</button>` })}

      <div class="px-4">
        <div class="seg" data-tabs>
          ${tabs.map(([k, l, n]) => `<button class="seg-item ${RT.tab === k ? 'seg-item-on' : ''}" data-tab="${k}">${l}<span class="tnum ml-1 text-[11.5px] text-ink3">${n}</span></button>`).join('')}
        </div>

        <div class="flex items-center gap-2 mt-3">
          <label class="flex-1 flex items-center gap-2 h-10 px-3 rounded-xl bg-surface border border-line">
            ${icon('search', 'w-4 h-4 text-ink3 shrink-0')}
            <input id="rev-q" value="${esc(RT.q)}" placeholder="搜索题干 / 考点" class="flex-1 bg-transparent text-[13.5px] focus:outline-none min-w-0" />
            ${RT.q ? `<button class="text-ink3" data-clear>${icon('close', 'w-4 h-4')}</button>` : ''}
          </label>
          <button class="h-10 px-3 rounded-xl bg-surface border border-line text-[13px] text-ink2 flex items-center gap-1" data-act="filter">
            ${icon('filter', 'w-4 h-4')}<span class="max-w-[64px] truncate">${esc(RT.sub)}</span>
          </button>
        </div>

        ${list.length
          ? `<button class="btn-primary w-full h-11 mt-3 text-[14px]" data-act="redo">重做当前 ${list.length} 题</button>`
          : ''}
      </div>

      <section class="px-4 mt-3">
        ${list.length
          ? `<div class="space-y-2.5">${list
              .map((q) => {
                const w = S.wrong[q.id];
                const note = S.notes[q.id];
                return `<button class="w-full card p-3.5 text-left press" data-q="${q.id}">
                  <div class="flex items-center gap-1.5 mb-2 flex-wrap">
                    <span class="chip bg-surface-2 text-ink2 !py-0.5">${esc(q.subject)}</span>
                    <span class="chip bg-surface-2 text-ink2 !py-0.5">${esc(q.type)}</span>
                    ${w ? `<span class="chip bg-danger/10 text-dangertx !py-0.5">错 ${w.n} 次</span>` : ''}
                    ${S.fav.includes(q.id) ? `<span class="text-warntx">${icon('star', 'w-3.5 h-3.5', true)}</span>` : ''}
                    ${S.doubt.includes(q.id) ? `<span class="text-dangertx">${icon('flag', 'w-3.5 h-3.5')}</span>` : ''}
                  </div>
                  <p class="text-[14px] leading-snug clamp-2">${esc(q.stem)}</p>
                  ${note ? `<p class="mt-2 text-[12.5px] text-ink2 bg-warn/[.07] rounded-lg px-2.5 py-1.5 clamp-2">笔记：${esc(note)}</p>` : ''}
                </button>`;
              })
              .join('')}</div>`
          : `<div class="card p-8 text-center mt-2">
              <div class="text-ink3 mb-2">${icon(RT.tab === 'wrong' ? 'check' : 'book', 'w-8 h-8 mx-auto')}</div>
              <p class="text-[14px] font-medium mb-1">${RT.tab === 'wrong' ? '没有待消灭的错题' : '这里是空的'}</p>
              <p class="cap">${RT.tab === 'wrong' ? '保持这个状态，继续推进新题' : '在答题页右上角可添加收藏 / 笔记 / 存疑'}</p>
            </div>`}
      </section>
    </div>`;
  },
  mount() {
    const app = document.getElementById('app');
    app.querySelectorAll('[data-tab]').forEach((b) => {
      b.onclick = () => { RT.tab = b.dataset.tab; RT.sub = '全部'; render(); };
    });
    const input = app.querySelector('#rev-q');
    if (input) {
      input.oninput = debounce((e) => {
        RT.q = e.target.value;
        const focus = document.activeElement === input;
        render();
        if (focus) {
          const el = document.getElementById('rev-q');
          if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
        }
      }, 220);
    }
    const clr = app.querySelector('[data-clear]');
    if (clr) clr.onclick = () => { RT.q = ''; render(); };
    const on = (sel, fn) => { const el = app.querySelector(sel); if (el) el.onclick = fn; };
    on('[data-act="filter"]', openSubjectFilter);
    on('[data-act="setting"]', openReviewSetting);
    const redo = app.querySelector('[data-act="redo"]');
    if (redo) redo.onclick = () => {
      const { list } = reviewList();
      if (!list.length) return;
      S.mode = 'practice'; save(true);
      startQuiz({ title: `${RT.tab === 'wrong' ? '错题' : RT.tab === 'fav' ? '收藏' : RT.tab === 'note' ? '笔记' : '存疑'}重做`, questions: list, from: 'review' });
    };
    app.querySelectorAll('[data-q]').forEach((b) => {
      b.onclick = () => {
        const q = byId(b.dataset.q);
        if (q) startQuiz({ title: '单题精练', questions: [q], from: 'review' });
      };
    });
  },
};

function openSubjectFilter() {
  const { list } = reviewList();
  const subs = ['全部'].concat([...new Set(list.map((q) => q.subject))]);
  const s = sheet(
    '按科目筛选',
    subs.map((x) => `<button class="w-full text-left px-3 py-3 rounded-xl mb-1.5 flex items-center justify-between ${RT.sub === x ? 'bg-brand/[.07] text-brandtx' : 'text-ink'}" data-s="${esc(x)}"><span class="text-[14px]">${esc(x)}</span>${RT.sub === x ? icon('check', 'w-4 h-4') : ''}</button>`).join(''),
    {
      onMount: (root) => {
        root.querySelectorAll('[data-s]').forEach((b) => {
          b.onclick = () => { RT.sub = b.dataset.s; s.close(); render(); };
        });
      },
    }
  );
}

function openReviewSetting() {
  sheet(
    '错题本设置',
    `<div class="flex items-center justify-between py-3">
      <div class="pr-3"><div class="text-[14px] font-medium">答对后自动移出错题本</div><div class="cap mt-0.5">错 1 次的题答对即移出，错多次的逐次递减</div></div>
      <button class="w-11 h-6.5 h-[26px] rounded-full transition-colors relative ${S.autoRemoveWrong ? 'bg-ok' : 'bg-line'}" data-toggle>
        <span class="absolute top-0.5 w-[22px] h-[22px] rounded-full bg-white shadow transition-all ${S.autoRemoveWrong ? 'left-[22px]' : 'left-0.5'}"></span>
      </button>
    </div>
    <div class="pt-3 border-t border-line/70">
      <button class="btn-danger w-full h-11" data-clear-all>清空当前类别全部错题记录</button>
    </div>`,
    {
      onMount: (root) => {
        const t = root.querySelector('[data-toggle]');
        t.onclick = () => {
          S.autoRemoveWrong = !S.autoRemoveWrong;
          save(true);
          closeSheet();
          render();
          toast(S.autoRemoveWrong ? '答对将自动移出错题本' : '答对不再自动移出');
        };
        root.querySelector('[data-clear-all]').onclick = async () => {
          closeSheet();
          if (await confirmBox('清空错题？', '仅清空当前类别的错题记录，收藏与笔记保留。', '清空', true)) {
            Object.keys(S.wrong).forEach((id) => {
              const q = byId(id);
              if (q && q.category === S.cat) delete S.wrong[id];
            });
            save(true);
            render();
            toast('错题记录已清空');
          }
        };
      },
    }
  );
}
