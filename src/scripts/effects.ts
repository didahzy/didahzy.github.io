/**
 * 全站交互特效：导航滚动/移动端菜单、光标光晕、滚动显现、3D 倾斜、
 * 卡片光斑、数字滚动计数、打字机标语、Konami 彩蛋。
 * 每次 astro:page-load 幂等初始化；上一次的监听通过 AbortController 清理。
 */

const root = document.documentElement;
const TAU = Math.PI * 2;

let ac: AbortController | null = null;
let revealObserver: IntersectionObserver | null = null;
let countObserver: IntersectionObserver | null = null;
let konamiBound = false;

export function initEffects() {
  ac?.abort();
  revealObserver?.disconnect();
  countObserver?.disconnect();
  ac = new AbortController();
  const { signal } = ac;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(pointer: coarse)').matches;

  /* ---------- 导航栏：滚动收缩 + 移动端菜单 ---------- */
  const header = document.querySelector<HTMLElement>('.site-header');
  const onScroll = () => {
    header?.classList.toggle('is-scrolled', window.scrollY > 12);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { signal, passive: true });

  const menuBtn = header?.querySelector<HTMLButtonElement>('.menu-btn');
  const nav = header?.querySelector<HTMLElement>('.site-nav');
  if (header && menuBtn && nav) {
    const setOpen = (open: boolean) => {
      header.classList.toggle('menu-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
    };
    menuBtn.addEventListener(
      'click',
      (e) => {
        e.stopPropagation();
        setOpen(!header.classList.contains('menu-open'));
      },
      { signal },
    );
    nav.addEventListener(
      'click',
      (e) => {
        if ((e.target as Element).closest('a')) setOpen(false);
      },
      { signal },
    );
    document.addEventListener(
      'click',
      (e) => {
        if (header.classList.contains('menu-open') && !header.contains(e.target as Node)) setOpen(false);
      },
      { signal },
    );
    document.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') setOpen(false);
      },
      { signal },
    );
  }

  /* ---------- 光标光晕 ---------- */
  const glow = document.getElementById('cursor-glow');
  if (!coarse && glow && !reduce) {
    let gx = -999;
    let gy = -999;
    let ticking = false;
    const applyGlow = () => {
      ticking = false;
      glow.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
    };
    window.addEventListener(
      'pointermove',
      (e) => {
        root.classList.add('has-pointer');
        gx = e.clientX;
        gy = e.clientY;
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(applyGlow);
        }
      },
      { signal, passive: true },
    );
  }

  /* ---------- 滚动显现 ---------- */
  const reveals = Array.from(document.querySelectorAll<HTMLElement>('.reveal'));
  if (reduce || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('is-visible'));
  } else {
    revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement;
            el.classList.add('is-visible');
            revealObserver?.unobserve(el);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -36px 0px' },
    );
    reveals.forEach((el) => revealObserver!.observe(el));
  }

  /* ---------- 数字滚动计数 ---------- */
  const counters = Array.from(document.querySelectorAll<HTMLElement>('[data-count]'));
  const runCount = (el: HTMLElement) => {
    if (el.dataset.counted) return;
    el.dataset.counted = '1';
    const target = Number(el.dataset.count ?? '0');
    if (!Number.isFinite(target)) return;
    if (reduce) {
      el.textContent = String(target);
      return;
    }
    const duration = 1200;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = String(target);
    };
    requestAnimationFrame(tick);
  };
  if (reduce || !('IntersectionObserver' in window)) {
    counters.forEach(runCount);
  } else {
    countObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            runCount(entry.target as HTMLElement);
            countObserver?.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.4 },
    );
    counters.forEach((el) => countObserver!.observe(el));
  }

  /* ---------- 卡片 3D 倾斜 + 光斑跟随 ---------- */
  if (!coarse && !reduce) {
    const tiltEls = Array.from(
      document.querySelectorAll<HTMLElement>('[data-tilt], .post-card:not(.post-card--row)'),
    );
    const seen = new Set<HTMLElement>();
    for (const el of tiltEls) {
      if (seen.has(el)) continue;
      seen.add(el);
      const max = el.dataset.tilt
        ? Number(el.dataset.tilt)
        : el.classList.contains('post-card')
          ? 3.2
          : 8;
      el.addEventListener(
        'pointermove',
        (e) => {
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) return;
          const px = (e.clientX - r.left) / r.width;
          const py = (e.clientY - r.top) / r.height;
          el.style.setProperty('--rx', `${((0.5 - py) * max * 2).toFixed(2)}deg`);
          el.style.setProperty('--ry', `${((px - 0.5) * max * 2).toFixed(2)}deg`);
        },
        { signal },
      );
      el.addEventListener(
        'pointerleave',
        () => {
          el.style.setProperty('--rx', '0deg');
          el.style.setProperty('--ry', '0deg');
        },
        { signal },
      );
    }
  }
  document.querySelectorAll<HTMLElement>('.card').forEach((card) => {
    card.addEventListener(
      'pointermove',
      (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      },
      { signal, passive: true },
    );
  });

  /* ---------- 打字机标语 ---------- */
  const typeEl = document.querySelector<HTMLElement>('.type-target');
  if (typeEl) {
    let words: string[] = [];
    try {
      words = JSON.parse(typeEl.dataset.words || '[]');
    } catch {
      words = [];
    }
    if (words.length) {
      if (reduce) {
        typeEl.textContent = words[0]!;
      } else {
        let wi = 0;
        let ci = 0;
        let deleting = false;
        const tick = () => {
          if (signal.aborted || !typeEl.isConnected) return;
          const word = words[wi]!;
          ci += deleting ? -1 : 1;
          typeEl.textContent = word.slice(0, ci);
          let delay = deleting ? 42 : 92;
          if (!deleting && ci >= word.length) {
            deleting = true;
            delay = 1900;
          } else if (deleting && ci <= 0) {
            deleting = false;
            wi = (wi + 1) % words.length;
            delay = 340;
          }
          window.setTimeout(tick, delay);
        };
        tick();
      }
    }
  }

  bindKonami();
}

/* =========================================================
   Konami 彩蛋：↑↑↓↓←→←→ba 触发彩带
   ========================================================= */
function bindKonami() {
  if (konamiBound) return;
  konamiBound = true;
  const seq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let idx = 0;
  document.addEventListener('keydown', (e) => {
    const tag = (e.target as Element | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key === seq[idx]) {
      idx++;
      if (idx === seq.length) {
        idx = 0;
        runConfetti();
      }
    } else {
      idx = key === seq[0] ? 1 : 0;
    }
  });
}

function runConfetti() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (document.querySelector('.confetti-canvas')) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'confetti-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }

  const W = window.innerWidth;
  const H = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.scale(dpr, dpr);

  const cs = getComputedStyle(root);
  const colors = ['--accent', '--accent-2', '--accent-3']
    .map((v) => cs.getPropertyValue(v).trim())
    .filter(Boolean);
  if (!colors.length) colors.push('#ff2bd6', '#00e5ff');

  interface Piece {
    x: number;
    y: number;
    vx: number;
    vy: number;
    rot: number;
    vr: number;
    w: number;
    h: number;
    color: string;
    round: boolean;
    born: number;
  }
  const pieces: Piece[] = [];
  const spawn = (x: number, y: number, angle: number, spread: number, power: number, born: number) => {
    const a = angle + (Math.random() - 0.5) * spread;
    const v = power * (0.55 + Math.random() * 0.75);
    pieces.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      rot: Math.random() * TAU,
      vr: (Math.random() - 0.5) * 0.3,
      w: 5 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      color: colors[(Math.random() * colors.length) | 0]!,
      round: Math.random() < 0.25,
      born,
    });
  };

  const start = performance.now();
  let spawnedTop = false;

  const frame = (now: number) => {
    const t = now - start;
    ctx.clearRect(0, 0, W, H);

    if (t < 120) {
      for (let i = 0; i < 6; i++) {
        spawn(W * 0.1, H + 10, -Math.PI / 2 + 0.5, 0.5, 13, start);
        spawn(W * 0.9, H + 10, -Math.PI / 2 - 0.5, 0.5, 13, start);
      }
    }
    if (!spawnedTop && t > 180) {
      spawnedTop = true;
      for (let i = 0; i < 40; i++) {
        spawn(W / 2 + (Math.random() - 0.5) * 60, -20, Math.PI / 2, 1.3, 4, now);
      }
    }

    let alive = 0;
    for (const p of pieces) {
      const age = now - p.born;
      p.vy += 0.17;
      p.vx *= 0.992;
      p.vy *= 0.992;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      const alpha = age < 2400 ? 1 : Math.max(0, 1 - (age - 2400) / 1400);
      if (alpha <= 0 || p.y > H + 60) continue;
      alive++;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(0, 0, p.w * 0.5, 0, TAU);
        ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 0.7)) + 1.5);
      }
      ctx.restore();
    }

    if (t < 4800 && alive > 0) {
      requestAnimationFrame(frame);
    } else {
      canvas.remove();
    }
  };
  requestAnimationFrame(frame);
}
