/*************************************************************************
 * 通用 UI：图标 / Toast / Modal / Sheet / 顶栏 / 底部导航 / 路由
 *************************************************************************/
const ICON = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.5"/><path d="M9.5 21v-6h5v6"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H19v3H6.5A2.5 2.5 0 0 1 4 20.5z"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',
  flag: '<path d="M5 21V3.5"/><path d="M5 4.5h10.2a1 1 0 0 1 .92 1.4l-1.35 2.85a1 1 0 0 0 0 .9l1.35 2.85a1 1 0 0 1-.92 1.4H5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5"/>',
  back: '<path d="M15 19l-7-7 7-7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>',
  chevronDown: '<path d="M6 9l6 6 6-6"/>',
  check: '<path d="M4.5 12.5l5 5 10-11"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  star: '<path d="M12 3.6l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.8l5.9-.9z"/>',
  note: '<path d="M5 4.5h11l3 3V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1z"/><path d="M8 10h8M8 14h5"/>',
  ai: '<path d="M12 3.5l1.9 4.4 4.6 1.9-4.6 1.9L12 16.1l-1.9-4.4-4.6-1.9 4.6-1.9z"/><path d="M18.5 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/>',
  chart: '<path d="M4 19V5"/><path d="M4 19h16"/><path d="M8 19v-6M13 19V8M18 19v-9"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4.5V10h-5.5"/>',
  download: '<path d="M12 4v11"/><path d="M8 11.5l4 4 4-4"/><path d="M5 19.5h14"/>',
  upload: '<path d="M12 19V8"/><path d="M8 11.5l4-4 4 4"/><path d="M5 19.5h14"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 14.5a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1A2 2 0 1 1 4.2 16.5l.1-.1a1.7 1.7 0 0 0-1.2-2.9 2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2 2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9 2 2 0 1 1 0 4 1.7 1.7 0 0 0-1.5 1z"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2.5 12h2M19.5 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/>',
  text: '<path d="M5 6.5V5h14v1.5"/><path d="M12 5v14"/><path d="M9 19h6"/>',
  trash: '<path d="M4 7h16"/><path d="M9.5 7V4.5h5V7"/><path d="M6.5 7l1 12.5a1 1 0 0 0 1 .9h7a1 1 0 0 0 1-.9L17.5 7"/>',
  play: '<path d="M7 4.5l12 7.5-12 7.5z"/>',
  flame: '<path d="M12 21c4 0 6.5-2.6 6.5-6 0-4.5-4-6.5-4-10.5-2.5 1-4 3.4-4 5.5 0 1.4-1 2-1.8 1.2C8 10.4 8 9 8 8c-1.6 1.8-2.5 4-2.5 7 0 3.4 2.5 6 6.5 6z"/>',
  layers: '<path d="M12 3.5l8.5 4.5L12 12.5 3.5 8z"/><path d="M3.5 12.5L12 17l8.5-4.5"/><path d="M3.5 17L12 21.5l8.5-4.5"/>',
  arrowRight: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><circle cx="12" cy="8" r=".9" fill="currentColor" stroke="none"/>',
  warn: '<path d="M12 4.5l8.5 15h-17z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.2" r=".9" fill="currentColor" stroke="none"/>',
  edit: '<path d="M4 20h4L20 8l-4-4L4 16z"/><path d="M14.5 5.5l4 4"/>',
  swap: '<path d="M7 7h11l-3-3"/><path d="M17 17H6l3 3"/>',
  eye: '<path d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
};
function icon(name, cls = 'w-5 h-5', fill = false) {
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name] || ''}</svg>`;
}

/* ---------- Toast ---------- */
function toast(msg, type = 'info', ms = 2200) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const tone = {
    info: 'bg-ink text-white dark:bg-surface-2 dark:text-ink',
    ok: 'bg-oktx text-white',
    warn: 'bg-warntx text-white',
    danger: 'bg-dangertx text-white',
  }[type] || 'bg-ink text-white';
  const el = document.createElement('div');
  el.className = `anim-toast ${tone} pointer-events-auto max-w-full rounded-xl px-3.5 py-2.5 text-[13px] font-medium shadow-pop flex items-center gap-2`;
  el.innerHTML = `${type === 'ok' ? icon('check', 'w-4 h-4 shrink-0') : ''}<span class="truncate">${esc(msg)}</span>`;
  root.appendChild(el);
  setTimeout(() => {
    el.style.transition = 'opacity .18s ease, transform .18s ease';
    el.style.opacity = '0';
    el.style.transform = 'translateY(-8px)';
    setTimeout(() => el.remove(), 200);
  }, ms);
}

/* ---------- Modal ---------- */
function modal({ title, body, actions = [], onClose, full = false }) {
  const root = document.getElementById('modal-root');
  root.className = `fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-ink/40 backdrop-blur-[2px] px-0 sm:px-4`;
  root.innerHTML = `
    <div class="anim-sheet sm:anim-pop w-full sm:max-w-[420px] ${full ? 'h-[92vh]' : 'max-h-[88vh]'} bg-surface rounded-t-[22px] sm:rounded-[22px] shadow-pop flex flex-col overflow-hidden">
      <div class="px-5 pt-3.5 pb-3 flex items-start justify-between gap-3 shrink-0">
        <h3 class="h2 pt-0.5">${esc(title || '')}</h3>
        <button class="icon-btn -mr-1.5 -mt-1" data-close>${icon('close', 'w-[18px] h-[18px]')}</button>
      </div>
      <div class="px-5 pb-4 overflow-y-auto no-scrollbar flex-1 text-[14px] text-ink2 leading-relaxed">${body || ''}</div>
      ${actions.length ? `<div class="px-4 pt-2 pb-4 safe-b border-t border-line/70 flex gap-2.5 shrink-0">${actions
        .map((a, i) => `<button class="${a.style || 'btn-quiet'} flex-1 h-11 text-[15px]" data-act="${i}">${esc(a.text)}</button>`)
        .join('')}</div>` : ''}
    </div>`;
  const close = () => { root.classList.add('hidden'); root.innerHTML = ''; onClose && onClose(); };
  root.querySelector('[data-close]').onclick = close;
  root.querySelectorAll('[data-act]').forEach((b) => {
    b.onclick = () => {
      const a = actions[Number(b.dataset.act)];
      if (a.keepOpen) { a.onClick && a.onClick(); } else { close(); a.onClick && a.onClick(); }
    };
  });
  root.onclick = (e) => { if (e.target === root) close(); };
  root._close = close;
  return close;
}
function closeModal() {
  const root = document.getElementById('modal-root');
  root.classList.add('hidden');
  root.innerHTML = '';
}
function confirmBox(title, text, okText = '确定', danger = false) {
  return new Promise((resolve) => {
    modal({
      title,
      body: `<p>${text}</p>`,
      actions: [
        { text: '取消', onClick: () => resolve(false) },
        { text: okText, style: danger ? 'btn-danger' : 'btn-primary', onClick: () => resolve(true) },
      ],
    });
  });
}

/* ---------- Sheet ---------- */
function sheet(title, bodyHtml, { subtitle = '', onMount } = {}) {
  const root = document.getElementById('sheet-root');
  root.className = 'fixed inset-0 z-[65] flex items-end justify-center bg-ink/40 backdrop-blur-[2px]';
  root.innerHTML = `
    <div class="anim-sheet w-full max-w-[520px] bg-surface rounded-t-[22px] shadow-pop flex flex-col max-h-[80vh]">
      <div class="px-5 pt-3.5 pb-2 flex items-center justify-between gap-3 shrink-0">
        <div class="flex items-baseline gap-2 min-w-0">
          <h3 class="h2 truncate">${esc(title)}</h3>
          <span class="cap truncate">${esc(subtitle)}</span>
        </div>
        <button class="icon-btn -mr-1.5" data-close>${icon('close', 'w-[18px] h-[18px]')}</button>
      </div>
      <div class="px-5 pb-5 pt-1 overflow-y-auto no-scrollbar flex-1" data-body>${bodyHtml}</div>
    </div>`;
  const close = () => { root.classList.add('hidden'); root.innerHTML = ''; };
  root.querySelector('[data-close]').onclick = close;
  root.onclick = (e) => { if (e.target === root) close(); };
  root._close = close;
  onMount && onMount(root);
  return { close, root };
}
function closeSheet() {
  const root = document.getElementById('sheet-root');
  root.classList.add('hidden');
  root.innerHTML = '';
}

/* ---------- 主题 ---------- */
const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
function effectiveDark() {
  return S.theme === 'dark' || (S.theme === 'system' && mq && mq.matches);
}
function applyTheme() {
  const dark = effectiveDark();
  document.documentElement.classList.toggle('dark', !!dark);
  document.body.dataset.cat = S.cat;
  document.body.dataset.font = S.font;
  const meta = document.getElementById('meta-theme-color');
  if (meta) {
    const c = getComputedStyle(document.body).getPropertyValue('--c-brand').trim().split(/\s+/);
    meta.setAttribute('content', dark ? '#090e15' : '#ffffff');
    void c;
  }
}
if (mq && mq.addEventListener) mq.addEventListener('change', () => { if (S.theme === 'system') { applyTheme(); } });

function cycleTheme() {
  S.theme = S.theme === 'system' ? 'light' : S.theme === 'light' ? 'dark' : 'system';
  save(true);
  applyTheme();
  toast(S.theme === 'system' ? '跟随系统外观' : S.theme === 'dark' ? '深色模式' : '浅色模式');
}

/* ---------- 路由 ---------- */
const TABS = [
  { id: 'home', label: '首页', icon: 'home' },
  { id: 'practice', label: '刷题', icon: 'book' },
  { id: 'mock', label: '模考', icon: 'target' },
  { id: 'review', label: '错题', icon: 'flag' },
  { id: 'me', label: '我的', icon: 'user' },
];
const VIEWS = {};
function go(view, params) {
  const prev = R.view;
  R.view = view;
  R.params = params || {};
  if (prev && VIEWS[view] && prev !== view) window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  render();
}
function render() {
  const app = document.getElementById('app');
  const view = VIEWS[R.view] || VIEWS.home;
  const showTab = !view.hideTab;
  app.innerHTML = view.render(R.params) + (showTab ? tabbar() : '');
  app.firstElementChild && app.firstElementChild.classList.add('anim-view');
  view.mount && view.mount(R.params);
  if (showTab) {
    app.querySelectorAll('[data-go]').forEach((b) => {
      b.onclick = () => go(b.dataset.go);
    });
    markTab();
  }
}
function markTab() {
  document.querySelectorAll('#tabbar [data-go]').forEach((b) => {
    const on = b.dataset.go === R.view || (R.view === 'quiz' && b.dataset.go === 'practice');
    b.setAttribute('aria-current', on ? 'true' : 'false');
  });
}
function tabbar() {
  return `<nav id="tabbar" class="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[520px] bg-surface/92 backdrop-blur-xl border-t border-line/80 z-40">
    <div class="flex items-stretch px-1.5 pt-1 safe-b">${TABS.map(
      (t) => `<button data-go="${t.id}" class="tabbar-item" aria-current="false">
        ${icon(t.icon, 'w-[22px] h-[22px]')}
        <span class="text-[10.5px] font-medium leading-none">${t.label}</span>
      </button>`
    ).join('')}</div>
  </nav>`;
}

/* ---------- 顶栏组件 ---------- */
function topbar({ title, sub = '', back = true, right = '', sticky = true }) {
  return `<header class="${sticky ? 'sticky top-0 z-30 bg-bg/88 backdrop-blur-xl' : ''} px-4 pt-3 pb-2 flex items-center gap-2">
    ${back ? `<button class="icon-btn -ml-2" data-back>${icon('back', 'w-[21px] h-[21px]')}</button>` : ''}
    <div class="min-w-0 flex-1">
      <h1 class="h1 truncate leading-tight">${esc(title)}</h1>
      ${sub ? `<p class="cap mt-0.5 truncate">${esc(sub)}</p>` : ''}
    </div>
    ${right}
  </header>`;
}
function pageHead({ title, sub = '', right = '' }) {
  return `<header class="px-4 pt-4 pb-2 flex items-start justify-between gap-3">
    <div class="min-w-0">
      <h1 class="h1 leading-tight">${esc(title)}</h1>
      ${sub ? `<p class="cap mt-1">${sub}</p>` : ''}
    </div>
    ${right}
  </header>`;
}
