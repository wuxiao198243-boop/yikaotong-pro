/**
 * 构建脚本：把 src（模板 + CSS + JS 模块 + 题库 JSON）打成单文件 www/index.html
 * 步骤：1) 校验题库  2) 组装 JS  3) 编译 Tailwind（本地，无 CDN）  4) 内联 CSS 与 JS  5) 写版本号
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
const src = path.join(root, 'src');
const out = path.join(root, 'www');
const read = (p) => fs.readFileSync(p, 'utf8');

/* ---------------- 1. 题库校验（数据门禁） ---------------- */
const bank = JSON.parse(read(path.join(src, 'bank.json')));
const meta = JSON.parse(read(path.join(src, 'meta.json')));
const errors = [];
const ids = new Set();
const cats = Object.keys(meta.categories);

bank.forEach((q, i) => {
  const at = `#${i} ${q.id || '(无id)'}`;
  if (!q.id) errors.push(`${at} 缺少 id`);
  if (ids.has(q.id)) errors.push(`${at} id 重复`);
  ids.add(q.id);
  if (!cats.includes(q.category)) errors.push(`${at} 类别非法：${q.category}`);
  ['subject', 'type', 'stem', 'keyPoint', 'mnemonic', 'explanation'].forEach((k) => {
    if (!q[k] || typeof q[k] !== 'string') errors.push(`${at} 字段缺失/非字符串：${k}`);
  });
  if (!Array.isArray(q.options) || q.options.length !== 5) errors.push(`${at} 选项必须为 5 个`);
  if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 4) errors.push(`${at} 答案索引非法`);
  if (q.options && new Set(q.options).size !== q.options.length) errors.push(`${at} 选项重复`);
  if (typeof q.isNew2026 !== 'boolean') errors.push(`${at} isNew2026 必须为布尔值`);
  if (q.stem && q.stem.length < 6) errors.push(`${at} 题干过短`);
});
if (errors.length) {
  console.error('❌ 题库校验未通过：\n' + errors.map((e) => '  - ' + e).join('\n'));
  process.exit(1);
}
console.log(`✅ 题库校验通过：${bank.length} 题 / ${cats.length} 类别 / 新增考点 ${bank.filter((q) => q.isNew2026).length} 题`);

/* ---------------- 2. 组装 JS ---------------- */
const jsFiles = fs
  .readdirSync(path.join(src, 'js'))
  .filter((f) => f.endsWith('.js'))
  .sort();
let js = jsFiles.map((f) => `/* ===== ${f} ===== */\n` + read(path.join(src, 'js', f))).join('\n');
js = js.replace('"__BANK__"', JSON.stringify(bank)).replace('"__META__"', JSON.stringify(meta));
if (js.includes('"__BANK__"') || js.includes('"__META__"')) {
  console.error('❌ 数据占位符未被替换，请检查 core.js 中的 "__BANK__" / "__META__"');
  process.exit(1);
}

/* ---------------- 3. 编译 Tailwind（本地） ---------------- */
const tmpCss = path.join(root, '.build.css');
try {
  execFileSync(
    process.execPath,
    [
      path.join(root, 'node_modules', 'tailwindcss', 'lib', 'cli.js'),
      '-c', path.join(root, 'tailwind.config.js'),
      '-i', path.join(src, 'css', 'app.css'),
      '-o', tmpCss,
      '--minify',
    ],
    { cwd: root, stdio: ['ignore', 'inherit', 'inherit'] }
  );
} catch (e) {
  console.error('❌ Tailwind 编译失败，请确认已 npm install（需 tailwindcss 3.x）');
  process.exit(1);
}
let css = read(tmpCss);
fs.unlinkSync(tmpCss);

/* ---------------- 4. 内联进模板 ---------------- */
let html = read(path.join(src, 'index.template.html'));
if (!html.includes('/*__CSS__*/') || !html.includes('/*__JS__*/')) {
  console.error('❌ 模板缺少 /*__CSS__*/ 或 /*__JS__*/ 占位符');
  process.exit(1);
}
html = html.replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);

const hash = crypto.createHash('md5').update(html).digest('hex').slice(0, 10);
html = html.replace(/__BUILD__/g, hash);

fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), html, 'utf8');
fs.writeFileSync(path.join(out, 'build.json'), JSON.stringify({ build: hash, at: new Date().toISOString(), questions: bank.length }), 'utf8');

/* ---------------- 5. Service Worker 版本号 ---------------- */
const swPath = path.join(out, 'sw.js');
let sw = read(swPath);
sw = sw.replace(/const CACHE_NAME = '[^']*';/, `const CACHE_NAME = 'ykt-v2-${hash}';`);
fs.writeFileSync(swPath, sw, 'utf8');

const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`✅ 产物：www/index.html  ${kb} KB  build=${hash}  (CSS ${(css.length / 1024).toFixed(1)} KB, JS ${(js.length / 1024).toFixed(1)} KB)`);
