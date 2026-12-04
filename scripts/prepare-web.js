const fs = require('fs');
const path = require('path');

const indexPath = path.join(__dirname, '..', 'www', 'index.html');
if (!fs.existsSync(indexPath)) {
  console.error('错误：找不到 www/index.html，请先放入导出的 yikaotong_pro.html');
  process.exit(1);
}

let html = fs.readFileSync(indexPath, 'utf8');

if (html.includes('医考通 Pro · 待替换主文件')) {
  console.warn('⚠️ 提示：当前 www/index.html 仍是占位文件。');
}

const headSnippets = [];
if (!html.includes('rel="manifest"') && !html.includes("rel='manifest'")) {
  headSnippets.push('  <link rel="manifest" href="./manifest.json" />');
}
if (!html.includes('rel="apple-touch-icon"') && !html.includes("rel='apple-touch-icon'")) {
  headSnippets.push('  <link rel="apple-touch-icon" href="./icons/icon-192.png" />');
}
if (headSnippets.length > 0 && html.includes('</head>')) {
  html = html.replace('</head>', headSnippets.join('\n') + '\n</head>');
  console.log('✅ 已自动注入 manifest.json 与 apple-touch-icon 引用');
}

const swSnippet = `
<script>
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function (err) {
        console.warn('SW register skipped:', err);
      });
    });
  }
</script>
`;

if (!html.includes("serviceWorker.register('./sw.js')") && html.includes('</body>')) {
  html = html.replace('</body>', swSnippet + '</body>');
  console.log('✅ 已自动注入 Service Worker 离线缓存注册代码');
}

fs.writeFileSync(indexPath, html, 'utf8');
console.log('✅ www/index.html 预处理完成');
