const path = require('path');
const puppeteer = require('puppeteer-core');

(async () => {
  const b = await puppeteer.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: 'new',
    args: ['--no-sandbox'],
    defaultViewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  });
  const p = await b.newPage();
  const url = 'https://wuxiao198243-boop.github.io/yikaotong-pro/';
  await p.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
  await new Promise((r) => setTimeout(r, 500));

  const r = await p.evaluate(() => {
    const out = {};
    // 1) 滚动到底，检查考纲卡是否被 tab 遮挡
    const tab = document.getElementById('tabbar');
    const app = document.getElementById('app');
    const kids = [...app.querySelectorAll(':scope > div > *')];
    window.scrollTo(0, document.documentElement.scrollHeight);
    const tabTop = tab.getBoundingClientRect().top;
    let last = null;
    kids.forEach((k) => { const b = k.getBoundingClientRect(); if (b.height > 0) last = b; });
    out.afterScroll = { lastBottom: Math.round(last.bottom), tabTop: Math.round(tabTop), gap: Math.round(tabTop - last.bottom) };

    // 2) 考纲正文是否真的被硬切（line-clamp 是否生效、是否有省略号）
    const p2 = [...app.querySelectorAll('p.cap')].pop();
    const cs2 = p2 ? getComputedStyle(p2) : null;
    out.clampEl = p2 ? {
      textLen: p2.textContent.trim().length,
      clamp: cs2.webkitLineClamp,
      overflowHidden: cs2.overflow,
      scrollH: p2.scrollHeight,
      clientH: p2.clientHeight,
      truncated: p2.scrollHeight > p2.clientHeight + 1,
      fullText: p2.textContent.trim().slice(-30),
    } : null;

    // 3) 页面总高 vs 视口，确认可滚动
    out.scroll = {
      docH: document.documentElement.scrollHeight,
      viewH: window.innerHeight,
      scrollable: document.documentElement.scrollHeight > window.innerHeight,
    };

    // 4) 0% 环的实际 SVG 值
    const arc = document.querySelector('circle.ring-anim');
    if (arc) {
      const da = Number(arc.getAttribute('stroke-dasharray'));
      const dor = Number(arc.getAttribute('stroke-dashoffset'));
      out.ring = { dasharray: da.toFixed(1), dashoffset: dor.toFixed(1), filledPct: (((da - dor) / da) * 100).toFixed(2), stroke: getComputedStyle(arc).stroke };
    }
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  await b.close();
})();
