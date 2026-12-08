const puppeteer = require('puppeteer-core');

(async () => {
  const b = await puppeteer.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: 'new',
    args: ['--no-sandbox'],
    defaultViewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  });
  const p = await b.newPage();
  await p.goto('https://wuxiao198243-boop.github.io/yikaotong-pro/', { waitUntil: 'networkidle2', timeout: 60000 });
  await new Promise((r) => setTimeout(r, 400));

  const r = await p.evaluate(() => {
    const app = document.getElementById('app');
    const card = [...app.querySelectorAll('div.card')].pop();
    const para = card ? card.querySelector('p') : null;
    // 也检查所有 p.cap 里以省略号结尾的
    const renderd = para ? para.textContent.trim() : 'NO PARA';
    return {
      rendered: renderd,
      endsWithEllipsis: renderd.endsWith('…'),
      charLen: renderd.length,
      // 是否还有硬裁（scrollHeight > clientHeight）
      hardClipped: para ? para.scrollHeight > para.clientHeight + 1 : null,
    };
  });
  console.log(JSON.stringify(r, null, 1));

  // 四个类别都验证一遍
  for (const cat of ['临床', '中医', '口腔', '公卫人文']) {
    const out = await p.evaluate((c) => {
      S.cat = c;
      save(true);
      applyTheme();
      render();
      const app = document.getElementById('app');
      const card = [...app.querySelectorAll('div.card')].pop();
      const para = card ? card.querySelector('p') : null;
      return para ? { cat: c, text: para.textContent.trim(), ellipsis: para.textContent.trim().endsWith('…') } : { cat: c, text: 'NONE' };
    }, cat);
    console.log(`${out.cat}: ${out.ellipsis ? '✅' : '❌'} ${out.text}`);
  }

  await b.close();
})();
