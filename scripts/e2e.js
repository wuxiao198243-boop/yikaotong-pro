/**
 * 端到端功能验证：真实浏览器里跑一遍关键流程，断言业务结果
 * 用法：node scripts/e2e.js
 */
const path = require('path');
const puppeteer = require('puppeteer-core');

const results = [];
const ok = (name, cond, extra = '') => {
  results.push({ name, pass: !!cond, extra });
  console.log(`${cond ? '✅' : '❌'} ${name}${extra ? '  ' + extra : ''}`);
};

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: 'new',
    args: ['--no-sandbox'],
    defaultViewport: { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
  });
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  const IGN = /manifest|ERR_FAILED|ERR_UNSAFE_PORT|favicon|status of 404|ykt-ai\/v1\/chat\/completions' from origin/;
  page.on('console', (m) => { if (m.type() === 'error' && !IGN.test(m.text())) errs.push(m.text().slice(0, 160)); });
  page.on('requestfailed', () => {});
  const url = process.env.E2E_URL || ('file:///' + path.join(__dirname, '..', 'www', 'index.html').split(path.sep).join('/'));
  await page.goto(url, { waitUntil: 'load' });
  await new Promise((r) => setTimeout(r, 300));

  // 1) 冷启动：数据与视图
  let r = await page.evaluate(() => ({
    view: R.view,
    tabs: document.querySelectorAll('#tabbar [data-go]').length,
    q: allQuestions().length,
    cat: S.cat,
    days: daysToExam(),
    examAt: (() => { const s = '2026-08-22'; const d = parseYmd(s); return d.getMonth() === 7 && d.getDate() === 22 && ymd(d) === s; })(),
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    boot: !!document.getElementById('boot'),
  }));
  ok('冷启动进入首页', r.view === 'home');
  ok('底部 5 个标签', r.tabs === 5, `实际 ${r.tabs}`);
  ok('题库载入 60 题', r.q === 60, `实际 ${r.q}`);
  ok('考试日期为本地时区解析（无 UTC 偏移）', r.examAt);
  ok('首屏无横向溢出', !r.overflow);
  ok('启动骨架已移除', !r.boot);

  // 2) 答题：作答→记录→错题本
  r = await page.evaluate(() => {
    const q = catQuestions()[0];
    startQuiz({ title: 'e2e', questions: [q], from: 'practice' });
    const wrongIdx = (q.answer + 1) % 5;
    pickOption(wrongIdx);
    const rec = S.history[q.id];
    return {
      recorded: !!rec && rec.a === wrongIdx && rec.ok === false,
      inWrong: !!S.wrong[q.id],
      daily: S.daily[ymd()] || 0,
      rendered: !!document.getElementById('ai-out'),
    };
  });
  ok('作答写入历史', r.recorded);
  ok('答错自动入错题本', r.inWrong);
  ok('今日题量计数 +1', r.daily >= 1, `今日 ${r.daily}`);
  ok('解析区已渲染', r.rendered);

  // 3) 答对：自动移出错题本
  r = await page.evaluate(() => {
    const q = catQuestions()[0];
    S.history = {}; S.wrong = {};
    startQuiz({ title: 'e2e', questions: [q], from: 'practice' });
    pickOption((q.answer + 1) % 5);
    const before = !!S.wrong[q.id];
    S.history = {}; S.mode = 'practice';
    startQuiz({ title: 'e2e', questions: [q], from: 'practice' });
    pickOption(q.answer);
    return { before, after: !!S.wrong[q.id] };
  });
  ok('答对后自动移出错题本', r.before && !r.after);

  // 4) 模考：计时、交卷、折算、成绩单
  r = await page.evaluate(() => {
    S.lvl = 0;
    const qs = catQuestions().slice(0, 10);
    startQuiz({ title: '模考', questions: qs, mock: true, minutes: 10, from: 'mock' });
    qs.forEach((q, i) => { Q.answers[q.id] = { a: i < 7 ? q.answer : (q.answer + 1) % 5 }; });
    submitMock(false);
    const rep = Q.report;
    return {
      view: R.view,
      total: rep.total, correct: rep.correct, pct: rep.pct,
      score: rep.score, full: rep.full, passed: rep.passed,
      wrong: rep.wrongIds.length,
      logged: (S.mockLog || []).length,
      tabbar: !!document.getElementById('tabbar'),
      math: rep.score === Math.round((rep.correct / rep.total) * rep.full),
    };
  });
  ok('模考交卷进入成绩单', r.view === 'mockReport');
  ok('折算分计算正确', r.math, `${r.score}/${r.full}`);
  ok('答对 7/10 → 正确率 70%', r.pct === 70, `实际 ${r.pct}%`);
  ok('错误题进入错题清单', r.wrong === 3, `实际 ${r.wrong}`);
  ok('成绩写入历史', r.logged >= 1);
  ok('成绩单页隐藏底部标签栏', !r.tabbar);

  // 5) 视图切换：tab 恢复
  r = await page.evaluate(() => {
    go('review');
    return { view: R.view, tabbar: !!document.getElementById('tabbar'), title: document.querySelector('h1') && document.querySelector('h1').textContent };
  });
  ok('返回错题页恢复标签栏', r.tabbar && r.view === 'review');

  // 6) 导出/导入往返
  r = await page.evaluate(() => {
    const csv = toCsv([['X1', '临床', '循环系统', 'A1', '测试', 'false', '题干', 'A', 'B', 'C', 'D', 'E', 'A', '考点', '口诀', '解析']]);
    const rows = parseCsv(csv);
    const nq = normalizeQ({ stem: '导入测试题干', options: ['a', 'b', 'c', 'd', 'e'], answer: 'B', subject: '测试' }, 0);
    return { head: rows[0][0] === 'id', cells: rows[1].length, valid: !!nq && nq.answer === 1, idPrefixed: nq.id.startsWith('U') };
  });
  ok('CSV 导出可被自身解析', r.head && r.cells === 16, `列数 ${r.cells}`);
  ok('题目标准化校验生效', r.valid && r.idPrefixed);

  // 7) 旧版数据迁移
  r = await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('yikaotong_pro_2026_v2', JSON.stringify({
      category: '中医', levelIndex: 1, darkMode: true, fontSize: 'lg',
      history: { TC01: { answered: 0, correct: true, ts: 1 } },
      wrongBook: { TC02: { count: 2, lastWrong: 5 } },
      favorites: ['TC03'], notes: { TC03: '笔记' }, dailyLog: { '2026-12-01': 5 },
      streakDays: 4, customQuestions: [], practiceMode: 'practice',
    }));
    S = load();
    const st = stats('中医');
    return { cat: S.cat, lvl: S.lvl, theme: S.theme, font: S.font, done: st.done, wrong: st.wrong, fav: st.fav, note: st.note, streak: S.streak };
  });
  ok('旧版数据迁移：类别/级别/外观', r.cat === '中医' && r.lvl === 1 && r.theme === 'dark' && r.font === 'lg');
  ok('旧版数据迁移：学习记录完整', r.done === 1 && r.wrong === 1 && r.fav === 1 && r.note === 1, JSON.stringify(r));

  // 8) 内置 AI 通道（真网络）
  const ai = await page.evaluate(async () => {
    S.ai = { mode: 'builtin', base: '', key: '', model: '' };
    const q = catQuestions()[0];
    try {
      const t = await aiChat([
        { role: 'system', content: '你是医学考试辅导老师，回答不超过 40 字。' },
        { role: 'user', content: '这道题的考点是什么？' + q.stem },
      ]);
      return { ok: true, len: t.length, head: t.slice(0, 50) };
    } catch (e) {
      return { ok: false, err: String(e.message || e) };
    }
  });
  ok('内置 AI 通道真实返回', ai.ok, ai.ok ? `${ai.len} 字：${ai.head}` : ai.err);

  // 9) AI 出错时的人话提示
  r = await page.evaluate(async () => {
    S.ai = { mode: 'custom', base: 'https://127.0.0.1:9', key: 'sk-x', model: 'x' };
    try {
      await aiChat([{ role: 'user', content: 'hi' }]);
      return { threw: false };
    } catch (e) {
      S.ai = { mode: 'builtin', base: '', key: '', model: '' };
      return { threw: true, msg: AI_ERR[e.message] || e.message };
    }
  });
  ok('上游不可达时给出中文提示', r.threw && /网络|超时|不可达/.test(r.msg), r.msg);

  // 10) 无 JS 异常
  ok('全程无脚本错误', errs.length === 0, errs.slice(0, 3).join(' | '));

  const pass = results.filter((x) => x.pass).length;
  console.log(`\n${pass}/${results.length} 通过`);
  await browser.close();
  process.exit(pass === results.length ? 0 : 1);
})();
