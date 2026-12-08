/*************************************************************************
 * 视图：我的（设置 / 数据 / AI / 安装）与学习报告
 *************************************************************************/
VIEWS.report = {
  render() {
    const st = stats();
    const subs = subjectStats();
    const last14 = (() => {
      const out = [];
      for (let i = 13; i >= 0; i--) {
        const d = new Date(Date.now() - i * DAY);
        const k = ymd(d);
        out.push({ k, n: S.daily[k] || 0, label: d.getDate() });
      }
      return out;
    })();
    const max = Math.max(1, ...last14.map((x) => x.n));
    const totalDays = Object.keys(S.daily).length;
    const totalAnswers = Object.values(S.daily).reduce((a, b) => a + b, 0);

    return `
    <div class="page-pb">
      ${topbar({ title: '学习报告', sub: `${esc(S.cat)} · ${esc(levelLabel())}`, right: `<button class="text-[13px] text-brandtx px-2 py-2 -my-2" data-go="home">返回首页</button>` })}

      <section class="px-4">
        <div class="card p-5 flex items-center gap-5">
          ${ringSvg(st.acc, { size: 104, stroke: 9, label: st.acc + '%', sub: '正确率', color: 'rgb(var(--c-ok))' })}
          <div class="flex-1 grid grid-cols-2 gap-y-3">
            ${[
              ['已练题数', st.done],
              ['覆盖科目', `${new Set(subjectStats().filter((s) => s.done).map((s) => s.sub)).size}/${subs.length}`],
              ['累计作答', totalAnswers],
              ['学习天数', totalDays],
            ]
              .map(([l, v]) => `<div><div class="tnum text-[17px] font-semibold leading-none">${v}</div><div class="cap mt-1">${l}</div></div>`)
              .join('')}
          </div>
        </div>
      </section>

      <section class="px-4 mt-5">
        <h2 class="h2 mb-2.5">近 14 天题量</h2>
        <div class="card p-4">
          <div class="flex items-end gap-1 h-28">
            ${last14
              .map(
                (x) => `<div class="flex-1 flex flex-col items-center justify-end gap-1 h-full">
                  <span class="tnum text-[9.5px] text-ink3">${x.n || ''}</span>
                  <div class="w-full rounded-t-[4px] ${x.n ? 'bg-brand/80' : 'bg-surface-2'}" style="height:${Math.max(3, (x.n / max) * 82)}%"></div>
                  <span class="text-[9.5px] text-ink3 tnum">${x.label}</span>
                </div>`
              )
              .join('')}
          </div>
        </div>
      </section>

      <section class="px-4 mt-5">
        <h2 class="h2 mb-2.5">分科掌握</h2>
        <div class="card divide-y divide-line/70">
          ${subs
            .map((s) => {
              const p = s.done ? s.acc : 0;
              return `<div class="flex items-center gap-3 p-3.5">
                <div class="flex-1 min-w-0">
                  <div class="flex items-baseline justify-between mb-1.5">
                    <span class="text-[13.5px] truncate pr-2">${esc(s.sub)}</span>
                    <span class="cap tnum shrink-0">${s.done}/${s.total}</span>
                  </div>
                  ${bar(p, s.done === 0 ? 'bg-line' : p >= 80 ? 'bg-ok' : p >= 60 ? 'bg-warn' : 'bg-danger')}
                </div>
                <span class="tnum text-[12.5px] font-medium w-9 text-right ${s.done === 0 ? 'text-ink3' : p >= 80 ? 'text-oktx' : p >= 60 ? 'text-warntx' : 'text-dangertx'}">${s.done ? p + '%' : '—'}</span>
              </div>`;
            })
            .join('')}
        </div>
      </section>

      <section class="px-4 mt-5">
        <h2 class="h2 mb-2.5">模考趋势</h2>
        <div class="card p-4">
          ${(S.mockLog || []).length
            ? `<div class="flex items-end gap-2 h-24">
                ${(S.mockLog || [])
                  .slice(-8)
                  .map(
                    (h) => `<div class="flex-1 flex flex-col items-center justify-end gap-1 h-full" title="${h.score}/${h.full}">
                      <span class="tnum text-[9.5px] text-ink3">${h.score}</span>
                      <div class="w-full rounded-t-[4px] ${h.passed ? 'bg-ok/80' : 'bg-danger/70'}" style="height:${clamp((h.pct / 100) * 78, 6, 78)}%"></div>
                      <span class="text-[9.5px] text-ink3">${cnDate(h.day).replace('月', '/').replace('日', '')}</span>
                    </div>`
                  )
                  .join('')}
              </div>
              <p class="cap mt-3">最近 ${Math.min(8, S.mockLog.length)} 次模考折算分，绿色为达线。</p>`
            : `<p class="cap">还没有模考记录，去「模考」做一次 10 题小测即可生成趋势。</p>`}
        </div>
      </section>
    </div>`;
  },
  mount() {
    const app = document.getElementById('app');
    app.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => go(b.dataset.go)));
    app.querySelectorAll('[data-back]').forEach((b) => (b.onclick = () => go('home')));
  },
};

VIEWS.me = {
  render() {
    const st = stats();
    const ai = S.ai || {};
    const aiCustom = ai.mode === 'custom' && !!ai.key;
    const aiOn = !aiCustom || true;
    return `
    <div class="page-pb">
      ${pageHead({ title: '我的', sub: '本地优先 · 数据只存在你的设备上' })}

      <section class="px-4">
        <div class="card p-4 flex items-center gap-3.5">
          <span class="w-12 h-12 rounded-2xl bg-brand grid place-items-center text-white text-[17px] font-semibold">医</span>
          <div class="flex-1 min-w-0">
            <div class="text-[15.5px] font-semibold">${esc(levelLabel())}</div>
            <div class="cap mt-0.5">距考试 ${daysToExam()} 天 · 已练 ${st.done} 题</div>
          </div>
          <button class="btn-soft h-9 px-3 text-[13px] font-medium" data-act="cat">切换</button>
        </div>
      </section>

      <section class="px-4 mt-5">
        <h2 class="h2 mb-2 px-0.5">学习</h2>
        <div class="card divide-y divide-line/70">
          ${row('chart', '学习报告', '正确率 · 分科掌握 · 模考趋势', 'report')}
          ${row('calendar', '考试日期', `${cnDate(examDateOf())} · 倒计时 ${daysToExam()} 天`, 'examDate')}
          ${row('target', '每日目标', `每天 ${S.dailyGoal} 题`, 'goal')}
          ${row('edit', '答题偏好', S.autoNext ? '答对自动下一题' : '手动切题', 'prefs')}
        </div>
      </section>

      <section class="px-4 mt-5">
        <h2 class="h2 mb-2 px-0.5">外观</h2>
        <div class="card p-4 space-y-4">
          <div>
            <div class="text-[13px] text-ink2 mb-2">主题</div>
            <div class="seg" data-theme>
              ${[['system', '跟随系统'], ['light', '浅色'], ['dark', '深色']].map(([k, l]) => `<button class="seg-item ${S.theme === k ? 'seg-item-on' : ''}" data-t="${k}">${l}</button>`).join('')}
            </div>
          </div>
          <div>
            <div class="text-[13px] text-ink2 mb-2">答题字号</div>
            <div class="seg" data-font>
              ${[['sm', '小'], ['md', '标准'], ['lg', '大']].map(([k, l]) => `<button class="seg-item ${S.font === k ? 'seg-item-on' : ''}" data-f="${k}">${l}</button>`).join('')}
            </div>
          </div>
        </div>
      </section>

      <section class="px-4 mt-5">
        <h2 class="h2 mb-2 px-0.5">题库与数据</h2>
        <div class="card divide-y divide-line/70">
          ${row('ai', 'AI 讲解通道', aiCustom ? `自定义 · ${esc(ai.model || '')}` : '内置免费通道 · 无需配置', 'ai', 'text-oktx')}
          ${row('book', '题库管理', `${st.allTotal} 题 · 自建 ${(S.customs || []).length} 题`, 'bank')}
          ${row('upload', '导入题库', 'JSON / CSV', 'import')}
          ${row('download', '导出备份', '题库 + 学习记录', 'export')}
          ${row('trash', '重置学习数据', '清空作答、错题与打卡', 'reset', 'text-dangertx')}
        </div>
      </section>

      <section class="px-4 mt-5">
        <h2 class="h2 mb-2 px-0.5">应用</h2>
        <div class="card divide-y divide-line/70">
          ${row('layers', '安装到手机桌面', 'iOS / Android 全屏运行', 'install')}
          ${row('info', '版本与说明', `v2.0 · 题库 ${st.allTotal} 题`, 'about')}
        </div>
      </section>

      <p class="text-center cap mt-6">医考通 Pro v2.0 · 数据本地存储 · 不收集个人信息</p>
    </div>`;

    function row(ic, title, sub, act, tone = '') {
      return `<button class="w-full flex items-center gap-3 p-4 text-left press" data-act="${act}">
        <span class="w-8 h-8 rounded-lg bg-surface-2 grid place-items-center shrink-0 ${tone || 'text-ink2'}">${icon(ic, 'w-[17px] h-[17px]')}</span>
        <span class="flex-1 min-w-0">
          <span class="block text-[14.5px] font-medium ${tone === 'text-dangertx' ? 'text-dangertx' : ''}">${esc(title)}</span>
          <span class="block cap mt-0.5 truncate">${esc(sub)}</span>
        </span>
        ${icon('chevron', 'w-4 h-4 text-ink3 shrink-0')}
      </button>`;
    }
  },
  mount() {
    const app = document.getElementById('app');
    const on = (name, fn) => { const el = app.querySelector(`[data-act="${name}"]`); if (el) el.onclick = fn; };
    on('cat', openCategorySheet);
    on('examDate', openExamDateSheet);
    on('goal', openGoalSheet);
    on('prefs', openPrefsSheet);
    on('ai', openAISheet);
    on('bank', openBankSheet);
    on('import', () => importBank());
    on('export', openExportSheet);
    on('reset', resetAll);
    on('install', openInstallSheet);
    on('about', openAboutSheet);
    on('report', () => go('report'));

    app.querySelectorAll('[data-t]').forEach((b) => {
      b.onclick = () => { S.theme = b.dataset.t; save(true); applyTheme(); render(); };
    });
    app.querySelectorAll('[data-f]').forEach((b) => {
      b.onclick = () => { S.font = b.dataset.f; save(true); applyTheme(); render(); };
    });
  },
};

function openGoalSheet() {
  const s = sheet(
    '每日目标',
    `<div class="grid grid-cols-4 gap-2">
      ${[10, 20, 30, 50].map((n) => `<button class="h-11 rounded-xl border ${S.dailyGoal === n ? 'border-brand bg-brand/[.06] text-brandtx' : 'border-line text-ink2'} text-[14px] font-medium" data-n="${n}">${n} 题</button>`).join('')}
    </div>
    <label class="block text-[13px] text-ink2 mt-4 mb-1.5">自定义</label>
    <input id="goal-in" type="number" min="5" max="200" value="${S.dailyGoal}" class="w-full h-11 px-3 rounded-xl bg-surface-2 border border-line text-[15px] tnum" />
    <button class="btn-primary w-full h-11 mt-3" data-save>保存</button>`,
    {
      onMount: (root) => {
        root.querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => (root.querySelector('#goal-in').value = b.dataset.n)));
        root.querySelector('[data-save]').onclick = () => {
          const v = clamp(Number(root.querySelector('#goal-in').value) || 20, 5, 200);
          S.dailyGoal = v;
          save(true);
          s.close();
          render();
          toast(`每日目标已设为 ${v} 题`);
        };
      },
    }
  );
}

function openPrefsSheet() {
  sheet(
    '答题偏好',
    `<div class="flex items-center justify-between py-3 border-b border-line/70">
      <div class="pr-3"><div class="text-[14px] font-medium">答对自动下一题</div><div class="cap mt-0.5">答对后约 0.5 秒自动进入下一题</div></div>
      <button class="w-[46px] h-[26px] rounded-full relative ${S.autoNext ? 'bg-ok' : 'bg-line'}" data-next><span class="absolute top-0.5 w-[22px] h-[22px] rounded-full bg-white shadow transition-all ${S.autoNext ? 'left-[22px]' : 'left-0.5'}"></span></button>
    </div>
    <div class="flex items-center justify-between py-3">
      <div class="pr-3"><div class="text-[14px] font-medium">答对自动移出错题本</div><div class="cap mt-0.5">错 1 次答对即移出，错多次逐次递减</div></div>
      <button class="w-[46px] h-[26px] rounded-full relative ${S.autoRemoveWrong ? 'bg-ok' : 'bg-line'}" data-rm><span class="absolute top-0.5 w-[22px] h-[22px] rounded-full bg-white shadow transition-all ${S.autoRemoveWrong ? 'left-[22px]' : 'left-0.5'}"></span></button>
    </div>`,
    {
      onMount: (root) => {
        root.querySelector('[data-next]').onclick = () => {
          S.autoNext = !S.autoNext; save(true); closeSheet(); render();
          toast(S.autoNext ? '答对自动下一题已开启' : '已改为手动切题');
        };
        root.querySelector('[data-rm]').onclick = () => {
          S.autoRemoveWrong = !S.autoRemoveWrong; save(true); closeSheet(); render();
          toast(S.autoRemoveWrong ? '答对将自动移出错题本' : '答对不再自动移出');
        };
      },
    }
  );
}

function openAISheet() {
  const ai = S.ai || {};
  const custom = ai.mode === 'custom';
  const s = sheet(
    'AI 讲解通道',
    `<div class="seg mb-4" data-mode>
      <button class="seg-item ${custom ? '' : 'seg-item-on'}" data-m="builtin">内置通道</button>
      <button class="seg-item ${custom ? 'seg-item-on' : ''}" data-m="custom">用自己的 Key</button>
    </div>
    <div id="pane-builtin" class="${custom ? 'hidden' : ''}">
      <div class="rounded-xl bg-ok/[.07] border border-ok/25 p-3.5">
        <div class="flex items-center gap-1.5 text-[13px] font-medium text-oktx mb-1">${icon('check', 'w-4 h-4')}已内置，开箱可用</div>
        <p class="cap leading-relaxed">深度讲解与出题走应用自带的免费通道，无需填写任何密钥。为避免滥用，每小时最多 40 次。</p>
      </div>
      <button class="btn-quiet w-full h-11 mt-3" data-test>测试连通</button>
    </div>
    <div id="pane-custom" class="${custom ? '' : 'hidden'}">
      <p class="cap leading-relaxed mb-3">兼容 OpenAI 接口协议的模型均可（DeepSeek、通义千问、Kimi、智谱等）。密钥只存在本机浏览器。</p>
      <label class="block text-[12.5px] text-ink2 mb-1">Base URL</label>
      <input id="ai-base" value="${esc(ai.base || AI_DEFAULT.base)}" placeholder="https://api.deepseek.com" class="w-full h-11 px-3 rounded-xl bg-surface-2 border border-line text-[13.5px] focus:outline-none focus:border-brand" />
      <label class="block text-[12.5px] text-ink2 mt-3 mb-1">模型名</label>
      <input id="ai-model" value="${esc(ai.model || AI_DEFAULT.model)}" placeholder="deepseek-chat" class="w-full h-11 px-3 rounded-xl bg-surface-2 border border-line text-[13.5px] focus:outline-none focus:border-brand" />
      <label class="block text-[12.5px] text-ink2 mt-3 mb-1">API Key</label>
      <input id="ai-key" type="password" value="${esc(ai.key || '')}" placeholder="sk-..." autocomplete="off" class="w-full h-11 px-3 rounded-xl bg-surface-2 border border-line text-[13.5px] focus:outline-none focus:border-brand" />
      <button class="btn-primary w-full h-11 mt-3.5" data-save>保存并启用</button>
      <p class="cap mt-2.5 leading-relaxed">示例：DeepSeek → https://api.deepseek.com · deepseek-chat；通义千问 → https://dashscope.aliyuncs.com/compatible-mode · qwen-plus。</p>
    </div>
    <div id="ai-msg" class="cap mt-3"></div>`,
    {
      onMount: (root) => {
        const msg = root.querySelector('#ai-msg');
        const paneB = root.querySelector('#pane-builtin');
        const paneC = root.querySelector('#pane-custom');
        root.querySelectorAll('[data-m]').forEach((b) => {
          b.onclick = () => {
            const m = b.dataset.m;
            root.querySelectorAll('[data-m]').forEach((x) => x.classList.toggle('seg-item-on', x === b));
            paneB.classList.toggle('hidden', m !== 'builtin');
            paneC.classList.toggle('hidden', m !== 'custom');
            if (m === 'builtin') {
              S.ai = Object.assign({}, S.ai, { mode: 'builtin' });
              save(true);
              render();
              toast('已切换为内置通道', 'ok');
            }
          };
        });
        root.querySelector('[data-test]').onclick = async () => {
          msg.className = 'cap mt-3 text-ink2';
          msg.textContent = '正在测试…';
          try {
            const t = await aiChat([{ role: 'user', content: '只回复：可用' }], { temperature: 0 });
            msg.className = 'cap mt-3 text-oktx';
            msg.textContent = '连通正常：' + t.slice(0, 30);
          } catch (e) {
            msg.className = 'cap mt-3 text-dangertx';
            msg.textContent = '失败：' + (AI_ERR[e.message] || e.message);
          }
        };
        const saveBtn = root.querySelector('[data-save]');
        saveBtn.onclick = () => {
          const base = root.querySelector('#ai-base').value.trim();
          const model = root.querySelector('#ai-model').value.trim();
          const key = root.querySelector('#ai-key').value.trim();
          if (!base || !key) return toast('Base URL 与 API Key 均为必填', 'warn');
          S.ai = { mode: 'custom', base, model, key };
          save(true);
          s.close();
          render();
          toast('已启用自定义模型', 'ok');
        };
      },
    }
  );
}

function openBankSheet() {
  const customs = S.customs || [];
  sheet(
    '题库管理',
    `<div class="grid grid-cols-3 gap-2 mb-4">
      ${[
        { k: allQuestions().length, l: '总题数' },
        { k: BANK.length, l: '内置' },
        { k: customs.length, l: '自建' },
      ].map((x) => `<div class="card-flat p-3 text-center"><div class="tnum text-[18px] font-semibold">${x.k}</div><div class="cap mt-0.5">${x.l}</div></div>`).join('')}
    </div>
    <div class="space-y-2">
      <button class="btn-quiet w-full h-11 justify-start px-3.5" data-act-csv>${icon('download', 'w-4 h-4')}<span class="ml-1">导出题库模板 (CSV)</span></button>
      <button class="btn-quiet w-full h-11 justify-start px-3.5" data-act-imp>${icon('upload', 'w-4 h-4')}<span class="ml-1">导入 JSON / CSV 题库</span></button>
      ${customs.length ? `<button class="btn-danger w-full h-11 justify-start px-3.5" data-act-del>${icon('trash', 'w-4 h-4')}<span class="ml-1">删除全部自建题 (${customs.length})</span></button>` : ''}
    </div>
    <p class="cap mt-3 leading-relaxed">导入格式：JSON 数组，每篇须含 id / category / subject / type / stem / options(5 项) / answer(0-4) / explanation。CSV 可用上方模板导出后编辑。</p>`,
    {
      onMount: (root) => {
        root.querySelector('[data-act-csv]').onclick = exportTemplate;
        root.querySelector('[data-act-imp]').onclick = () => { closeSheet(); importBank(); };
        const del = root.querySelector('[data-act-del]');
        if (del)
          del.onclick = async () => {
            closeSheet();
            if (await confirmBox('删除自建题？', '将移除全部导入或 AI 生成的题目，内置题库不受影响。', '删除', true)) {
              S.customs = [];
              save(true);
              render();
              toast('自建题已清空');
            }
          };
      },
    }
  );
}

function download(name, text, mime = 'application/json') {
  const blob = new Blob([text], { type: mime + ';charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1200);
}

const CSV_HEAD = ['id', 'category', 'subject', 'type', 'syllabusTag', 'isNew2026', 'stem', 'A', 'B', 'C', 'D', 'E', 'answer', 'keyPoint', 'mnemonic', 'explanation'];

function toCsv(rows) {
  return (
    '\uFEFF' +
    [CSV_HEAD.join(',')]
      .concat(
        rows.map((r) =>
          r
            .map((v) => `"${String(v === undefined || v === null ? '' : v).replace(/"/g, '""')}"`)
            .join(',')
        )
      )
      .join('\r\n')
  );
}

function exportTemplate() {
  const sample = [
    ['MY001', '临床', '循环系统', 'A1', '自建', 'false', '示例：急性心梗最早升高的心肌坏死标志物是', '肌红蛋白', '肌钙蛋白I', 'CK-MB', 'LDH', 'AST', 'A', '心肌坏死标志物动态', '红早钙特', '肌红蛋白发病 2 小时内升高，最早但特异性低。'],
  ];
  download(`医考通_题库模板_${ymd()}.csv`, toCsv(sample), 'text/csv');
  toast('模板已导出', 'ok');
}

function importBank() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,.csv,application/json,text/csv';
  input.onchange = () => {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = String(e.target.result || '');
      let added = 0, failed = 0;
      try {
        if (/\.json$/i.test(file.name) || text.trim().startsWith('[') || text.trim().startsWith('{')) {
          let arr = JSON.parse(text);
          if (!Array.isArray(arr)) arr = arr.questions || [];
          arr.forEach((it, i) => {
            const q = normalizeQ(it, i);
            if (q) { S.customs.push(q); added++; } else failed++;
          });
        } else {
          const rows = parseCsv(text);
          rows.slice(1).forEach((c, i) => {
            if (!c || c.length < 13) return;
            const q = normalizeQ(
              {
                id: c[0], category: c[1], subject: c[2], type: c[3], syllabusTag: c[4],
                isNew2026: String(c[5]).toLowerCase() === 'true',
                stem: c[6], options: [c[7], c[8], c[9], c[10], c[11]],
                answer: LETTERS.indexOf(String(c[12]).trim().toUpperCase()),
                keyPoint: c[13], mnemonic: c[14], explanation: c[15],
              },
              i
            );
            if (q) { S.customs.push(q); added++; } else failed++;
          });
        }
        save(true);
        render();
        toast(`导入完成：成功 ${added} 题${failed ? `，跳过 ${failed} 行` : ''}`, added ? 'ok' : 'warn', 3000);
      } catch (err) {
        toast('解析失败：请检查 JSON/CSV 格式', 'danger', 3000);
      }
    };
    reader.readAsText(file, 'utf-8');
  };
  input.click();
}

function normalizeQ(it, i) {
  if (!it || !it.stem) return null;
  const options = (it.options || []).map((x) => String(x || '').trim()).filter(Boolean);
  if (options.length !== 5) return null;
  const ans = typeof it.answer === 'number' ? it.answer : LETTERS.indexOf(String(it.answer || '').trim().toUpperCase());
  if (!(ans >= 0 && ans < 5)) return null;
  const cat = CATS.includes(it.category) ? it.category : S.cat;
  return {
    id: 'U' + Date.now().toString(36).toUpperCase() + String(i).padStart(2, '0') + Math.floor(Math.random() * 90 + 10),
    category: cat,
    subject: String(it.subject || '自建科目').slice(0, 24),
    type: String(it.type || 'A1').slice(0, 6),
    syllabusTag: String(it.syllabusTag || '自建').slice(0, 16),
    isNew2026: !!it.isNew2026,
    stem: String(it.stem).slice(0, 1200),
    options,
    answer: ans,
    keyPoint: String(it.keyPoint || '自建考点').slice(0, 120),
    mnemonic: String(it.mnemonic || '—').slice(0, 160),
    explanation: String(it.explanation || '暂无解析').slice(0, 2500),
  };
}

function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', q = false;
  const s = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"') {
        if (s[i + 1] === '"') { cell += '"'; i++; }
        else q = false;
      } else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => String(x).trim() !== ''));
}

function openExportSheet() {
  sheet(
    '导出备份',
    `<div class="space-y-2">
      <button class="btn-quiet w-full h-11 justify-start px-3.5" data-e="state">${icon('download', 'w-4 h-4')}<span class="ml-1">学习记录备份 (JSON)</span></button>
      <button class="btn-quiet w-full h-11 justify-start px-3.5" data-e="bank">${icon('download', 'w-4 h-4')}<span class="ml-1">全部题库 (JSON)</span></button>
      <button class="btn-quiet w-full h-11 justify-start px-3.5" data-e="csv">${icon('download', 'w-4 h-4')}<span class="ml-1">全部题库 (CSV)</span></button>
      <label class="btn-quiet w-full h-11 justify-start px-3.5 cursor-pointer">${icon('upload', 'w-4 h-4')}<span class="ml-1">恢复学习记录 (JSON)</span><input type="file" accept=".json" class="hidden" id="restore-in" /></label>
    </div>
    <p class="cap mt-3 leading-relaxed">换手机或清理浏览器前建议导出一份备份。</p>`,
    {
      onMount: (root) => {
        root.querySelectorAll('[data-e]').forEach((b) => {
          b.onclick = () => {
            const k = b.dataset.e;
            if (k === 'state') download(`医考通_备份_${ymd()}.json`, JSON.stringify(S, null, 1));
            if (k === 'bank') download(`医考通_题库_${ymd()}.json`, JSON.stringify(allQuestions(), null, 1));
            if (k === 'csv')
              download(
                `医考通_题库_${ymd()}.csv`,
                toCsv(allQuestions().map((q) => [q.id, q.category, q.subject, q.type, q.syllabusTag, q.isNew2026, q.stem, ...q.options, LETTERS[q.answer], q.keyPoint, q.mnemonic, q.explanation])),
                'text/csv'
              );
            toast('已导出', 'ok');
          };
        });
        const ri = root.querySelector('#restore-in');
        ri.onchange = () => {
          const f = ri.files && ri.files[0];
          if (!f) return;
          const r = new FileReader();
          r.onload = (e) => {
            try {
              const obj = JSON.parse(String(e.target.result));
              if (!obj || typeof obj !== 'object') throw new Error();
              S = Object.assign(clone(DEFAULT_STATE), obj);
              save(true);
              applyTheme();
              closeSheet();
              render();
              toast('学习记录已恢复', 'ok');
            } catch (err) {
              toast('备份文件无法解析', 'danger');
            }
          };
          r.readAsText(f, 'utf-8');
        };
      },
    }
  );
}

async function resetAll() {
  if (!(await confirmBox('重置学习数据？', '将清空作答记录、错题本、收藏、笔记与打卡，自建题库保留。建议先导出备份。', '重置', true))) return;
  const customs = S.customs;
  const ai = S.ai;
  S = clone(DEFAULT_STATE);
  S.customs = customs;
  S.ai = ai;
  save(true);
  applyTheme();
  go('home');
  toast('学习数据已重置');
}

function openInstallSheet() {
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
  if (standalone) return sheet('已安装', '<p class="text-[14px]">当前已在独立应用模式下运行，无需重复安装。</p>');
  const body = isIOS
    ? `<ol class="space-y-2.5 text-[14px] leading-relaxed list-none">
        <li><b>1.</b> 用 Safari 打开本站页面</li>
        <li><b>2.</b> 点击底部「分享」按钮</li>
        <li><b>3.</b> 选择「添加到主屏幕」→ 添加</li>
      </ol>
      <p class="cap mt-3">安装后全屏运行、支持离线刷题。</p>`
    : `<p class="text-[14px] leading-relaxed">若浏览器弹出「安装应用」提示，点击安装即可；也可以在右上角菜单里选择「添加到主屏幕 / 安装应用」。</p>
      <button class="btn-primary w-full h-11 mt-3" data-install>立即安装</button>
      <p class="cap mt-2.5">Android 也可直接安装我们发布的 APK，覆盖安装不会丢失刷题记录。</p>`;
  sheet('安装到手机桌面', body, {
    onMount: (root) => {
      const b = root.querySelector('[data-install]');
      if (b)
        b.onclick = async () => {
          if (deferredPrompt) {
            deferredPrompt.prompt();
            const { outcome } = await deferredPrompt.userChoice;
            deferredPrompt = null;
            closeSheet();
            toast(outcome === 'accepted' ? '正在安装…' : '已取消安装');
          } else {
            toast('当前浏览器未提供安装入口，请用菜单中的「添加到主屏幕」', 'warn', 3200);
          }
        };
    },
  });
}

function openAboutSheet() {
  sheet(
    '关于医考通 Pro',
    `<div class="space-y-3 text-[13.5px] leading-relaxed text-ink2">
      <p>版本 v2.0 · 题库 ${allQuestions().length} 题 · 覆盖临床、中医、口腔、公共卫生（含医学人文）四类执业与助理医师考试。</p>
      <p>所有作答记录保存在本机浏览器（localStorage），不上传服务器、不收集个人信息。换设备请用「导出备份」迁移。</p>
      <p>题目与解析依据公开考试大纲、官方教材与现行法律法规整理，仅用于学习参考，不作为临床诊疗依据。</p>
      <div class="pt-1">
        <div class="text-[13px] font-medium text-ink mb-1.5">考纲与法规依据</div>
        ${META.sources.map((s) => `<div class="py-1.5 border-b border-line/60 last:border-0"><div class="text-[12.5px] text-ink">${esc(s.t)}</div><a href="${esc(s.u)}" target="_blank" rel="noopener" class="cap break-all text-brandtx">${esc(s.u)}</a></div>`).join('')}
      </div>
      <p class="cap">医学考试内容以国家医学考试中心最新公告为准；如发现题目争议，欢迎反馈修订。</p>
    </div>`
  );
}
