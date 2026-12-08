/** Tailwind 配置：语义化颜色令牌 -> CSS 变量（支持透明度 alpha） */
module.exports = {
  darkMode: 'class',
  content: ['./src/**/*.{js,html}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"PingFang SC"', '"HarmonyOS Sans SC"', '"MiSans"', '"Microsoft YaHei"', 'system-ui', 'sans-serif'],
        num: ['"SF Pro Display"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: 'rgb(var(--c-brand) / <alpha-value>)',
        'brand-ink': 'rgb(var(--c-brand-ink) / <alpha-value>)',
        brandtx: 'rgb(var(--c-brandtx) / <alpha-value>)',
        bg: 'rgb(var(--c-bg) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        'surface-2': 'rgb(var(--c-surface-2) / <alpha-value>)',
        line: 'rgb(var(--c-line) / <alpha-value>)',
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        ink2: 'rgb(var(--c-ink-2) / <alpha-value>)',
        ink3: 'rgb(var(--c-ink-3) / <alpha-value>)',
        ok: 'rgb(var(--c-ok) / <alpha-value>)',
        oktx: 'rgb(var(--c-oktx) / <alpha-value>)',
        okfill: 'rgb(var(--c-okfill) / <alpha-value>)',
        warn: 'rgb(var(--c-warn) / <alpha-value>)',
        warntx: 'rgb(var(--c-warntx) / <alpha-value>)',
        danger: 'rgb(var(--c-danger) / <alpha-value>)',
        dangertx: 'rgb(var(--c-dangertx) / <alpha-value>)',
      },
      borderRadius: { xl2: '18px' },
      boxShadow: {
        card: '0 1px 2px rgba(16,24,40,.04), 0 1px 3px rgba(16,24,40,.06)',
        pop: '0 12px 32px -8px rgba(16,24,40,.18), 0 4px 12px -4px rgba(16,24,40,.10)',
      },
    },
  },
  plugins: [],
};
