/**
 * 主题切换：3 种风格 × 亮/暗 = 6 套主题
 * 状态存在 <html data-persona data-mode>，持久化到 localStorage。
 */

const root = document.documentElement;
const PERSONAS = ['cyber', 'editorial', 'terminal'] as const;
type Persona = (typeof PERSONAS)[number];
type Mode = 'light' | 'dark';

const KEY_PERSONA = 'didahzy.persona';
const KEY_MODE = 'didahzy.mode';

let bound = false;

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* 隐私模式等场景下忽略 */
  }
}

function currentPersona(): Persona {
  const p = root.dataset.persona;
  return (PERSONAS as readonly string[]).includes(p ?? '') ? (p as Persona) : 'cyber';
}

function currentMode(): Mode {
  return root.dataset.mode === 'dark' ? 'dark' : 'light';
}

/** 从 localStorage 解析出该用的主题；没存过时跟随系统亮暗 */
function resolveTheme(): { persona: Persona; mode: Mode } {
  const storedPersona = safeGet(KEY_PERSONA);
  const persona: Persona = (PERSONAS as readonly string[]).includes(storedPersona ?? '')
    ? (storedPersona as Persona)
    : 'cyber';
  const storedMode = safeGet(KEY_MODE);
  const mode: Mode =
    storedMode === 'light' || storedMode === 'dark'
      ? storedMode
      : window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
  return { persona, mode };
}

/**
 * 把持久化的主题重新写回 <html>。
 * ClientRouter 切换页面时会用新页面的 SSR 属性（默认 cyber/light）替换 <html> 上的
 * data-persona / data-mode / class，所以每次页面切换后都要恢复一次。
 */
function restoreTheme() {
  const { persona, mode } = resolveTheme();
  root.classList.add('js');
  const changed = root.dataset.persona !== persona || root.dataset.mode !== mode;
  root.dataset.persona = persona;
  root.dataset.mode = mode;
  if (changed) {
    window.dispatchEvent(new CustomEvent('dz:theme-change', { detail: { persona, mode } }));
  }
}

function syncControls() {
  const persona = currentPersona();
  const mode = currentMode();
  document.querySelectorAll<HTMLElement>('[data-set-persona]').forEach((btn) => {
    const active = btn.dataset.setPersona === persona;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  const toggle = document.querySelector<HTMLElement>('[data-toggle-mode]');
  if (toggle) {
    const next = mode === 'dark' ? '亮色' : '暗色';
    const label = `切换到${next}模式`;
    toggle.setAttribute('aria-label', label);
    toggle.setAttribute('title', label);
  }
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) {
    const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
    if (bg) meta.content = bg;
  }
}

function ripple(x: number, y: number) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const el = document.createElement('div');
  el.className = 'theme-ripple';
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 2.2;
  el.style.width = `${radius}px`;
  el.style.height = `${radius}px`;
  document.body.appendChild(el);
  const anim = el.animate(
    [
      { transform: 'translate(-50%, -50%) scale(0)', opacity: 0.55 },
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 },
    ],
    { duration: 780, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
  );
  anim.onfinish = () => el.remove();
  anim.oncancel = () => el.remove();
}

let animTimer = 0;
function applyTheme(persona: Persona, mode: Mode, origin?: { x: number; y: number }) {
  if (persona === currentPersona() && mode === currentMode()) return;
  root.classList.add('theme-anim');
  root.dataset.persona = persona;
  root.dataset.mode = mode;
  if (origin) ripple(origin.x, origin.y);
  syncControls();
  window.dispatchEvent(new CustomEvent('dz:theme-change', { detail: { persona, mode } }));
  window.clearTimeout(animTimer);
  animTimer = window.setTimeout(() => root.classList.remove('theme-anim'), 520);
}

export function initTheme() {
  restoreTheme();
  syncControls();
  if (bound) return;
  bound = true;

  // 客户端路由切换前，把新文档 <html> 上的 SSR 默认主题直接改成当前持久化主题，
  // 这样新页面在 View Transition 截图前就是正确主题，不会闪一下或丢失
  document.addEventListener('astro:before-swap', (event) => {
    const newDoc = (event as Event & { newDocument?: Document }).newDocument;
    if (!newDoc) return;
    const { persona, mode } = resolveTheme();
    newDoc.documentElement.dataset.persona = persona;
    newDoc.documentElement.dataset.mode = mode;
    newDoc.documentElement.classList.add('js');
  });

  // 点击事件委托：Header 在页面切换后会被替换，委托在 document 上最稳
  document.addEventListener('click', (event) => {
    const target = event.target as Element | null;
    if (!target) return;

    const personaBtn = target.closest<HTMLElement>('[data-set-persona]');
    if (personaBtn) {
      const next = personaBtn.dataset.setPersona as Persona;
      if (!PERSONAS.includes(next)) return;
      safeSet(KEY_PERSONA, next);
      const rect = personaBtn.getBoundingClientRect();
      applyTheme(next, currentMode(), { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
      return;
    }

    const modeBtn = target.closest<HTMLElement>('[data-toggle-mode]');
    if (modeBtn) {
      const next: Mode = currentMode() === 'dark' ? 'light' : 'dark';
      safeSet(KEY_MODE, next);
      const rect = modeBtn.getBoundingClientRect();
      applyTheme(currentPersona(), next, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    }
  });

  // 多个浏览器标签页之间同步主题：一个标签页切换了，其它标签页跟着变
  window.addEventListener('storage', (event) => {
    if (event.key !== null && event.key !== KEY_PERSONA && event.key !== KEY_MODE) return;
    const { persona, mode } = resolveTheme();
    applyTheme(persona, mode);
  });

  // 用户没有手动选过亮暗时，跟随系统变化
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener('change', (event) => {
    if (safeGet(KEY_MODE) === 'light' || safeGet(KEY_MODE) === 'dark') return;
    applyTheme(currentPersona(), event.matches ? 'dark' : 'light');
  });
}
