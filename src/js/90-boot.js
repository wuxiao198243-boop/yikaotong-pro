/*************************************************************************
 * 启动引导
 *************************************************************************/
const R = { view: 'home', params: {}, hideTab: false };
let deferredPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
});

// 通用返回：优先使用浏览器历史，否则回首页
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-back]');
  if (!b) return;
  if (R.view === 'quiz' || R.view === 'mockReport') return; // 由视图自行处理
  if (history.length > 1) history.back();
  else go('home');
});

(function boot() {
  applyTheme();
  render();
  const bootEl = document.getElementById('boot');
  if (bootEl) {
    bootEl.style.transition = 'opacity .24s ease';
    bootEl.style.opacity = '0';
    setTimeout(() => bootEl.remove(), 260);
  }
  // 每日首访：刷新连续天数（打开即算活跃，但不自动加题量）
  const t = ymd();
  if (S.lastDay && daysBetween(S.lastDay, t) > 1 && !S.daily[t]) {
    S.streak = 0;
    save();
  }
})();

// 不允许拉到空白（iOS 橡皮筋）
document.addEventListener('touchmove', (e) => {
  if (e.touches.length > 1) e.preventDefault();
}, { passive: false });
