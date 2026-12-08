/**
 * 生成交付截图：关键页面 × 明暗双主题，2x DPR
 * 用法：node scripts/shots.js [baseUrl]
 */
const path = require('path');
const fs = require('fs');
const puppeteer = require('puppeteer-core');

const outDir = path.join(__dirname, '..', 'shots');
fs.mkdirSync(outDir, { recursive: true });
const base = process.argv[2] || 'http://127.0.0.1:5199/index.html';

const PAGES = [
  ['home', () => go('home')],
  ['practice', () => go('practice')],
  ['mock', () => go('mock')],
  ['review', () => go('review')],
  ['me', () => go('me')],
  ['report', () => go('report')],
  ['quiz', () => {
    const q = catQuestions().find((x) => x.id === 'PH03') || catQuestions()[0];
    startQuiz({ title: '2026 新纲变动专练', questions: [q], from: 'practice' });
    pickOption(q.answer);
  }],
  ['mockReport', () => {
    const qs = catQuestions().slice(0, 10);
    startQuiz({ title: '全真模考 · 10 题', questions: qs, mock: true, minutes: 20, from: 'mock' });
    qs.forEach((q, i) => { Q.answers[q.id] = { a: i < 7 ? q.answer : (q.answer + 1) % 5 }; });
    submitMock(false);
  }],
];

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: 'new',
    args: ['--no-sandbox', '--hide-scrollbars'],
    defaultViewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  });
  const page = await browser.newPage();
  await page.goto(base, { waitUntil: 'load' });
  await new Promise((r) => setTimeout(r, 400));

  for (const dark of [false, true]) {
    for (const [name, fn] of PAGES) {
      await page.evaluate((d, fnStr) => {
        localStorage.clear();
        S = clone(DEFAULT_STATE);
        S.theme = d ? 'dark' : 'light';
        // 造一些真实学习数据，避免全部空态
        const qs = catQuestions();
        qs.slice(0, 9).forEach((q, i) => {
          S.history[q.id] = { a: i % 4 === 0 ? (q.answer + 1) % 5 : q.answer, ok: i % 4 !== 0, ts: Date.now() };
          if (i % 4 === 0) S.wrong[q.id] = { n: 1, ts: Date.now() };
        });
        const t = ymd();
        for (let i = 1; i <= 6; i++) {
          const d2 = new Date(Date.now() - i * 86400000);
          S.daily[ymd(d2)] = [6, 12, 18, 9, 24, 15][i - 1];
        }
        S.daily[t] = 13;
        S.streak = 7;
        S.lastDay = t;
        S.fav = [qs[10].id];
        S.notes[qs[11].id] = '对比记忆：分清主症与兼症';
        applyTheme();
        render();
        eval('(' + fnStr + ')()');
      }, dark, fn.toString());
      await new Promise((r) => setTimeout(r, 420));
      const file = path.join(outDir, `${name}${dark ? '-dark' : ''}.png`);
      await page.screenshot({ path: file, fullPage: false });
      console.log('shot', path.basename(file));
    }
  }
  await browser.close();
})();
