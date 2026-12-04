const fs = require('fs');
const path = require('path');

const srcBase = path.join(__dirname, '..', 'android-icons');
const resBase = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res');

if (!fs.existsSync(resBase)) {
  console.log('未检测到 android 目录，跳过图标复制。');
  process.exit(0);
}

for (const folder of fs.readdirSync(srcBase)) {
  const srcDir = path.join(srcBase, folder);
  const dstDir = path.join(resBase, folder);
  if (!fs.statSync(srcDir).isDirectory()) continue;
  fs.mkdirSync(dstDir, { recursive: true });
  for (const file of fs.readdirSync(srcDir)) {
    fs.copyFileSync(path.join(srcDir, file), path.join(dstDir, file));
  }
}

const valuesDir = path.join(resBase, 'values');
fs.mkdirSync(valuesDir, { recursive: true });
const bgXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#0F766E</color>
</resources>
`;
fs.writeFileSync(path.join(valuesDir, 'ic_launcher_background.xml'), bgXml, 'utf8');

const anydpiDir = path.join(resBase, 'mipmap-anydpi-v26');
fs.mkdirSync(anydpiDir, { recursive: true });
const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`;
fs.writeFileSync(path.join(anydpiDir, 'ic_launcher.xml'), adaptiveXml, 'utf8');
fs.writeFileSync(path.join(anydpiDir, 'ic_launcher_round.xml'), adaptiveXml, 'utf8');

console.log('✅ Android 应用图标与自适应背景配置完成');
