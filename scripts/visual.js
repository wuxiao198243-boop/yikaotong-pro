/**
 * 视觉与可用性巡检（真实移动视口，puppeteer-core + Edge）
 * 输出：.shots/<view>-light.png / -dark.png + 布局与对比度报告
 * 用法：node scripts/visual.js [home,practice,...] [--dark]
 */
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const root = path.join(__dirname, '..');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const outDir = path.join(root, '.shots');
fs.mkdirSync(outDir, { recursive: true });

const args = process.argv.slice(2);
const onlyDark = args.includes('--dark');
const views = (args.find((a) => !a.startsWith('--')) || 'home,practice,mock,review,me,report,quiz,mockReport,settings').split(',');

const AUDIT = () => {
  const W = document.documentElement.clientWidth;
  const out = {
    w: W,
    docScrollW: document.documentElement.scrollWidth,
    overflow: [],
    tap: [],
    contrast: [],
    tabCover: null,
  };
  const parsed = (c) => {
    const m = String(c).match(/[\d.]+/g);
    if (!m) return null;
    return { r: +m[0], g: +m[1], b: +m[2], a: m.length > 3 ? +m[3] : 1 };
  };
  const lum = (c) => {
    const v = [c.r, c.g, c.b].map((x) => {
      const s = x / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  };
  const bgOf = (el) => {
    const stack = [];
    let e = el;
    while (e) {
      const c = parsed(getComputedStyle(e).backgroundColor);
      if (c && c.a > 0) {
        stack.push(c);
        if (c.a >= 1) break;
      }
      e = e.parentElement;
    }
    if (!stack.length) return { r: 255, g: 255, b: 255 };
    let base = stack[stack.length - 1].a >= 1 ? stack.pop() : { r: 255, g: 255, b: 255 };
    for (let i = stack.length - 1; i >= 0; i--) {
      const t = stack[i];
      base = { r: t.r * t.a + base.r * (1 - t.a), g: t.g * t.a + base.g * (1 - t.a), b: t.b * t.a + base.b * (1 - t.a) };
    }
    return base;
  };

  document.querySelectorAll('#app *').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const cs = getComputedStyle(el);
    const decorative = cs.position === 'absolute' && !(el.textContent || '').trim();
    if (!decorative && (r.right > W + 0.8 || r.left < -0.8)) {
      if (out.overflow.length < 10)
        out.overflow.push({ tag: el.tagName, txt: (el.textContent || '').trim().slice(0, 24), l: Math.round(r.left), r: Math.round(r.right), cls: String(el.className).slice(0, 60) });
    }
    if (el.matches('button,a,[role=button]') && r.height < 34 && r.width > 8 && ((el.textContent||'').trim() || el.getAttribute('aria-label'))) {
      if (out.tap.length < 12) out.tap.push({ h: Math.round(r.height), w: Math.round(r.width), txt: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 22) });
    }
    if (!el.children.length) {
      const t = (el.textContent || '').trim();
      if (!t) return;
      const st = getComputedStyle(el);
      if (st.visibility === 'hidden' || st.display === 'none' || +st.opacity === 0) return;
      if (el.closest('button[disabled], [aria-disabled="true"], .opacity-40')) return; // 禁用态豁免 WCAG
      const fg = parsed(st.color);
      if (!fg) return;
      const bg = bgOf(el);
      const L1 = lum(fg), L2 = lum(bg);
      const cr = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
      if (cr < 4.0 && out.contrast.length < 12) out.contrast.push({ cr: Math.round(cr * 100) / 100, fs: parseFloat(st.fontSize), txt: t.slice(0, 26) });
    }
  });

  const tab = document.querySelector('#tabbar');
  const main = document.querySelector('#app > div');
  if (tab && main) {
    window.scrollTo(0, document.documentElement.scrollHeight);
    const tabTop = tab.getBoundingClientRect().top;
    let maxBottom = 0;
    main.querySelectorAll(':scope > *').forEach((k) => {
      const rr = k.getBoundingClientRect();
      if (rr.height) maxBottom = Math.max(maxBottom, rr.bottom);
    });
    const lastText = main.querySelector('p:last-of-type');
    out.tabCover = { gap: Math.round(tabTop - maxBottom) };
    window.scrollTo(0, 0);
  }
  return out;
};

(async () => {
  const browser = await puppeteer.launch({
    executablePath: EDGE,
    headless: 'new',
    args: ['--no-sandbox', '--hide-scrollbars', '--force-device-scale-factor=2'],
    defaultViewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  });
  const page = await browser.newPage();
  page.on('console', (m) => { if (m.type() === 'error') console.log('  [console]', m.text().slice(0, 200)); });
  page.on('pageerror', (e) => console.log('  [pageerror]', String(e).slice(0, 300)));
  await page.goto('file:///' + path.join(root, 'www', 'index.html').replace(/\\/g, '/'), { waitUntil: 'load' });
  await new Promise((r) => setTimeout(r, 350));

  for (const dark of onlyDark ? [true] : [false, true]) {
    if (dark) {
      await page.evaluate(() => { S.theme = 'dark'; applyTheme(); render(); });
    } else {
      await page.evaluate(() => { S.theme = 'light'; applyTheme(); render(); });
    }
    for (const v of views) {
      await page.evaluate((view) => {
        if (view === 'quiz') {
          startQuiz({ title: '诊断', questions: catQuestions().slice(0, 3) });
          pickOption(0);
        } else if (view === 'quizRecite') {
          S.mode = 'recite';
          startQuiz({ title: '诊断', questions: catQuestions().slice(0, 3) });
        } else if (view === 'mockExam') {
          startQuiz({ title: '模考', questions: catQuestions().slice(0, 5), mock: true, minutes: 10, from: 'mock' });
        } else if (view === 'mockReport') {
          const qs = catQuestions().slice(0, 5);
          startQuiz({ title: '模考', questions: qs, mock: true, minutes: 10, from: 'mock' });
          qs.forEach((q, i) => { Q.answers[q.id] = { a: i % 5 }; });
          submitMock(false);
        } else if (view === 'report') {
          go('report');
        } else {
          go(view);
        }
      }, v);
      await new Promise((r) => setTimeout(r, 260));
      const audit = await page.evaluate(AUDIT);
      const name = `${v}-${dark ? 'dark' : 'light'}`;
      await page.screenshot({ path: path.join(outDir, name + '.png') });
      const flag = audit.docScrollW > audit.w ? ' ⚠横向溢出' : '';
      console.log(`【${name}】W=${audit.w} scrollW=${audit.docScrollW}${flag}${audit.tabCover ? ` 底部余量=${audit.tabCover.gap}px` : ''}`);
      if (audit.overflow.length) audit.overflow.forEach((o) => console.log(`   越界 <${o.tag}> l=${o.l} r=${o.r} "${o.txt}"`));
      if (audit.tap.length) console.log('   小点击区: ' + audit.tap.map((t) => `${t.w}x${t.h}「${t.txt}」`).join(' '));
      if (audit.contrast.length) console.log('   低对比: ' + audit.contrast.map((c) => `${c.cr}:1/${c.fs}px「${c.txt}」`).join(' '));
      if (audit.tabCover && audit.tabCover.gap < 8) console.log(`   ⚠ 内容贴到 tab（余量 ${audit.tabCover.gap}px）`);
    }
  }
  await browser.close();
})();
