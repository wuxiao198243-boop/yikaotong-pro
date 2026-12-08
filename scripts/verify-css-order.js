const path = require('path');
const puppeteer = require('puppeteer-core');

(async () => {
  const b = await puppeteer.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: 'new',
    args: ['--no-sandbox'],
    defaultViewport: { width: 390, height: 844, deviceScaleFactor: 1 },
  });
  const p = await b.newPage();
  await p.goto('file:///' + path.join(__dirname, '..', 'www', 'index.html').split(path.sep).join('/'), { waitUntil: 'load' });
  const r = await p.evaluate(() => {
    const el = document.querySelector('#app p.cap.clamp-2') || document.querySelector('.clamp-2');
    if (!el) return { err: 'not found' };
    const out = { className: el.className, matched: [] };
    // 遍历所有样式表，找出所有命中该元素且声明 display 的规则
    for (const sheet of document.styleSheets) {
      let rules;
      try { rules = sheet.cssRules; } catch (e) { continue; }
      for (const rule of rules) {
        if (!rule.selectorText) continue;
        let hit = false;
        try { hit = el.matches(rule.selectorText); } catch (e) { continue; }
        if (!hit) continue;
        const cssText = rule.cssText || '';
        const dm = cssText.match(/(?:^|[{;\s])display\s*:\s*([^;}]+)/);
        if (dm) out.matched.push({ sel: rule.selectorText.slice(0, 60), display: dm[1].trim(), important: /display\s*:[^;}]*!important/.test(cssText) });
      }
    }
    out.computedDisplay = getComputedStyle(el).display;
    out.computedLineClamp = getComputedStyle(el).webkitLineClamp;
    out.tag = el.tagName;
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  await b.close();
})();
