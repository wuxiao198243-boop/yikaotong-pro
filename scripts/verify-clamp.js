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
  await p.goto('file:///' + path.join(__dirname, '..', 'www', 'index.html').split(path.sep).join('/'), { waitUntil: 'load' });
  const r = await p.evaluate(() => {
    // 考纲卡正文（clamp-2 应生效）
    const paras = [...document.querySelectorAll('#app p.cap')];
    const target = paras.find((x) => x.className.includes('clamp-2'));
    const out = {};
    if (target) {
      const cs = getComputedStyle(target);
      out.clamp = {
        found: true,
        lineClamp: cs.webkitLineClamp,
        display: cs.display,
        overflow: cs.overflow,
        truncated: target.scrollHeight > target.clientHeight + 1,
        clientH: target.clientHeight,
        scrollH: target.scrollHeight,
      };
    } else {
      out.clamp = { found: false, samples: paras.slice(0, 4).map((x) => x.className) };
    }
    // 错题按钮图标实际尺寸
    const flagPath = [...document.querySelectorAll('#app svg path')].find((x) => (x.getAttribute('d') || '').startsWith('M5 21V3.5'));
    if (flagPath) {
      const svg = flagPath.closest('svg');
      const rect = svg.getBoundingClientRect();
      out.flagIcon = { w: Math.round(rect.width), h: Math.round(rect.height) };
    }
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  await b.close();
})();
