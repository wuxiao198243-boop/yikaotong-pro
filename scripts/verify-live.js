/**
 * 线上环境验收：直接打开 GitHub Pages 地址，真机视口渲染并断言
 * 用法：node scripts/verify-live.js [url]
 */
const path = require('path');
const fs = require('fs');
const puppeteer = require('puppeteer-core');

const url = process.argv[2] || 'https://wuxiao198243-boop.github.io/yikaotong-pro/';
const outDir = path.join(__dirname, '..', 'shots-live');
fs.mkdirSync(outDir, { recursive: true });

const res = [];
const ok = (n, c, e = '') => { res.push(c); console.log(`${c ? '✅' : '❌'} ${n}${e ? '  ' + e : ''}`); };

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: 'new',
    args: ['--no-sandbox', '--hide-scrollbars'],
    defaultViewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  });
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|manifest|404/i.test(m.text())) errs.push(m.text().slice(0, 120)); });

  const t0 = Date.now();
  const resp = await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
  const loadMs = Date.now() - t0;
  ok('线上地址可访问', resp && resp.status() === 200, `HTTP ${resp && resp.status()} / ${loadMs}ms`);

  await new Promise((r) => setTimeout(r, 600));

  const r = await page.evaluate(() => {
    const cs = getComputedStyle(document.body);
    const card = document.querySelector('.card');
    const cardCs = card ? getComputedStyle(card) : null;
    return {
      title: document.title,
      // CSS 是否生效的三个硬证据
      bodyBg: cs.backgroundColor,
      cardRadius: cardCs ? cardCs.borderRadius : null,
      cardShadow: cardCs ? cardCs.boxShadow : null,
      // 运行时状态
      view: typeof R !== 'undefined' ? R.view : null,
      qCount: typeof allQuestions !== 'undefined' ? allQuestions().length : 0,
      buildHash: typeof BUILD !== 'undefined' ? BUILD : (window.__build || null),
      bootGone: !document.getElementById('boot'),
      tabs: document.querySelectorAll('#tabbar [data-go]').length,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      // 外部依赖检查
      extScripts: [...document.querySelectorAll('script[src]')].map((s) => s.src),
      extLinks: [...document.querySelectorAll('link[href]')].map((l) => l.href),
      swReg: !!(navigator.serviceWorker && navigator.serviceWorker.controller),
      swSupported: 'serviceWorker' in navigator,
    };
  });

  ok('页面标题正确', /医考通/.test(r.title), r.title);
  ok('CSS 已内联生效（body 背景非透明）', r.bodyBg !== 'rgba(0, 0, 0, 0)', r.bodyBg);
  ok('组件样式生效（.card 圆角 18px）', r.cardRadius === '18px', r.cardRadius);
  // Tailwind 的 ring 占位是 rgba(0,0,0,0)，真实阴影在其后，须检查是否存在非透明颜色
  const realShadow = (r.cardShadow || '').split(/,(?![^(]*\))/).some((s) => /rgba?\((?!0, 0, 0, 0\))/.test(s.trim()));
  ok('卡片阴影生效', realShadow, (r.cardShadow || '').slice(-60));
  ok('JS 运行正常（进入首页）', r.view === 'home', r.view);
  ok('题库载入 60 题', r.qCount === 60, String(r.qCount));
  ok('启动骨架已移除', r.bootGone);
  ok('底部 5 个标签', r.tabs === 5, String(r.tabs));
  ok('无横向溢出', !r.overflow);
  ok('无任何外部脚本依赖', r.extScripts.length === 0, r.extScripts.join(',') || 'none');
  ok('仅本地 assets 引用', r.extLinks.every((h) => h.includes('wuxiao198243-boop.github.io')), r.extLinks.join(','));
  // 首访时 SW 尚在 installing，controller 必然为 null；接管与离线能力由 verify-sw.js 实测
  ok('Service Worker 可用', r.swSupported);

  await page.screenshot({ path: path.join(outDir, 'live-home.png') });

  // 走一遍答题流程，确认线上可用
  const flow = await page.evaluate(() => {
    const q = catQuestions()[0];
    startQuiz({ title: '线上验收', questions: [q], from: 'practice' });
    pickOption(q.answer);
    return {
      analysis: !!document.getElementById('ai-out'),
      recorded: !!(S.history[q.id] && S.history[q.id].ok),
    };
  });
  ok('线上答题流程可用（作答+解析）', flow.analysis && flow.recorded);
  await page.screenshot({ path: path.join(outDir, 'live-quiz.png') });

  // 暗色
  await page.evaluate(() => { S.theme = 'dark'; save(true); applyTheme(); go('home'); });
  await new Promise((r) => setTimeout(r, 400));
  await page.screenshot({ path: path.join(outDir, 'live-home-dark.png') });

  const darkOk = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  ok('深色主题生效', darkOk !== r.bodyBg, darkOk);

  ok('全程无脚本错误', errs.length === 0, errs.slice(0, 2).join(' | '));

  console.log(`\n${res.filter(Boolean).length}/${res.length} 通过`);
  console.log('截图：', outDir);
  await browser.close();
  process.exit(res.every(Boolean) ? 0 : 1);
})();
