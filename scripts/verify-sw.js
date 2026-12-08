const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const b = await puppeteer.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: 'new',
    args: ['--no-sandbox'],
    defaultViewport: { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
  });
  const url = 'https://wuxiao198243-boop.github.io/yikaotong-pro/';

  // 1) 首次访问：只看注册状态，不看 controller
  const p1 = await b.newPage();
  await p1.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
  const first = await p1.evaluate(async () => {
    const regs = await navigator.serviceWorker.getRegistrations();
    return {
      apiAvailable: 'serviceWorker' in navigator,
      registrations: regs.length,
      scopes: regs.map((r) => r.scope),
      scriptURLs: regs.map((r) => (r.active || r.installing || r.waiting || {}).scriptURL || 'none'),
      activeState: regs.map((r) => (r.active ? r.active.state : 'no-active')),
      controller: !!navigator.serviceWorker.controller,
    };
  });
  console.log('首次访问:', JSON.stringify(first, null, 1));

  // 2) 二次访问（同浏览器上下文，SW 应接管）
  await p1.reload({ waitUntil: 'networkidle2' });
  const second = await p1.evaluate(() => ({
    controller: !!navigator.serviceWorker.controller,
    controllerUrl: navigator.serviceWorker.controller ? navigator.serviceWorker.controller.scriptURL : 'none',
  }));
  console.log('二次访问:', JSON.stringify(second, null, 1));

  // 3) 离线能力实测：断网后重载
  await p1.setOfflineMode(true);
  let offlineOk = false;
  let offlineTitle = '';
  try {
    await p1.reload({ waitUntil: 'domcontentloaded', timeout: 20000 });
    offlineTitle = await p1.title();
    offlineOk = /医考通/.test(offlineTitle);
  } catch (e) {
    offlineTitle = 'ERR:' + e.message.slice(0, 60);
  }
  await p1.setOfflineMode(false);
  console.log('离线重载:', offlineOk ? '✅ 可从缓存打开' : '❌ 失败', '|', offlineTitle);

  await b.close();
})();
