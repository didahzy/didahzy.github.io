/**
 * 主题化背景 Canvas：
 *  cyber     —— 星空 + 随鼠标拉线的星座网络 + 流星
 *  editorial —— 缓慢上浮的光尘与柔焦光斑
 *  terminal  —— 字符代码雨
 * 单例运行，页面切换 / 主题切换时重建；尊重 prefers-reduced-motion。
 */

const root = document.documentElement;
const TAU = Math.PI * 2;

let stopBg: (() => void) | null = null;

interface Star {
  x: number;
  y: number;
  r: number;
  base: number;
  phase: number;
  tw: number;
  vx: number;
  vy: number;
}

interface Dust {
  x: number;
  y: number;
  r: number;
  vy: number;
  sway: number;
  phase: number;
  alpha: number;
}

interface Column {
  x: number;
  y: number;
  speed: number;
  size: number;
  glyphs: string[];
}

interface Shooting {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
}

const MATRIX_CHARS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789ABCDEF<>[]{}/*+-=#$%&@';

function randomChar(): string {
  return MATRIX_CHARS[(Math.random() * MATRIX_CHARS.length) | 0] ?? '0';
}

export function initBackground() {
  stopBg?.();
  stopBg = null;

  const canvas = document.getElementById('bg-canvas') as HTMLCanvasElement | null;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const ac = new AbortController();
  const { signal } = ac;

  let raf = 0;
  let w = 0;
  let h = 0;
  let dpr = 1;
  let persona = root.dataset.persona || 'cyber';
  let fg = '0, 229, 255';
  let fg2 = '255, 43, 214';
  let isDark = root.dataset.mode !== 'light';

  let stars: Star[] = [];
  let dust: Dust[] = [];
  let columns: Column[] = [];
  let shooting: Shooting | null = null;
  let nextShooting = 0;

  const pointer = { x: 0, y: 0, active: false };

  function readPalette() {
    const cs = getComputedStyle(root);
    fg = cs.getPropertyValue('--canvas-fg').trim() || fg;
    fg2 = cs.getPropertyValue('--canvas-fg-2').trim() || fg2;
    isDark = root.dataset.mode !== 'light';
  }

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cv = canvas!;
    cv.width = Math.max(1, Math.floor(w * dpr));
    cv.height = Math.max(1, Math.floor(h * dpr));
    cv.style.width = `${w}px`;
    cv.style.height = `${h}px`;
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function buildStars() {
    const areaFactor = Math.min(1, (w * h) / (1440 * 900));
    const base = w < 640 ? 70 : 150;
    const count = Math.round(base * Math.max(0.45, areaFactor));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.5 + 0.35,
      base: Math.random() * 0.45 + 0.22,
      phase: Math.random() * TAU,
      tw: Math.random() * 0.025 + 0.006,
      vx: (Math.random() - 0.5) * 0.05,
      vy: (Math.random() - 0.5) * 0.05,
    }));
    shooting = null;
    nextShooting = performance.now() + 2500 + Math.random() * 3000;
  }

  function buildDust() {
    const count = w < 640 ? 30 : 52;
    dust = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 2.4 + 0.8,
      vy: -(0.06 + Math.random() * 0.16),
      sway: 8 + Math.random() * 26,
      phase: Math.random() * TAU,
      alpha: (isDark ? 0.34 : 0.26) * (0.4 + Math.random() * 0.6),
    }));
  }

  function makeColumn(size: number, x: number, startY: number): Column {
    const len = 4 + ((Math.random() * 7) | 0);
    return {
      x,
      y: startY,
      speed: 1.1 + Math.random() * 2.2,
      size,
      glyphs: Array.from({ length: len }, randomChar),
    };
  }

  function buildColumns() {
    const size = w < 640 ? 12 : 14;
    // 列间距拉大一些，避免代码雨盖过正文
    const step = size * (w < 640 ? 2.6 : 2.3);
    const count = Math.ceil(w / step);
    columns = Array.from({ length: count }, (_, i) =>
      makeColumn(size, (i + 0.5) * step, Math.random() * h - Math.random() * h * 0.8),
    );
  }

  function build() {
    readPalette();
    resize();
    if (persona === 'cyber') buildStars();
    else if (persona === 'editorial') buildDust();
    else buildColumns();
  }

  function drawCyber(now: number) {
    ctx!.clearRect(0, 0, w, h);

    for (const s of stars) {
      s.x += s.vx;
      s.y += s.vy;
      if (s.x < -4) s.x = w + 4;
      if (s.x > w + 4) s.x = -4;
      if (s.y < -4) s.y = h + 4;
      if (s.y > h + 4) s.y = -4;
      s.phase += s.tw;
      const alpha = s.base * (0.55 + 0.45 * Math.sin(s.phase));
      ctx!.beginPath();
      ctx!.arc(s.x, s.y, s.r, 0, TAU);
      ctx!.fillStyle = `rgba(${fg}, ${alpha.toFixed(3)})`;
      ctx!.fill();
      if (s.r > 1.35) {
        ctx!.beginPath();
        ctx!.arc(s.x, s.y, s.r * 3.2, 0, TAU);
        ctx!.fillStyle = `rgba(${fg}, ${(alpha * 0.12).toFixed(3)})`;
        ctx!.fill();
      }
    }

    // 鼠标附近的星座连线
    if (pointer.active) {
      const R = w < 640 ? 130 : 190;
      const near: Star[] = [];
      for (const s of stars) {
        const dx = s.x - pointer.x;
        const dy = s.y - pointer.y;
        const d = Math.hypot(dx, dy);
        if (d < R) {
          near.push(s);
          const alpha = (1 - d / R) * 0.55;
          ctx!.beginPath();
          ctx!.moveTo(pointer.x, pointer.y);
          ctx!.lineTo(s.x, s.y);
          ctx!.strokeStyle = `rgba(${fg}, ${alpha.toFixed(3)})`;
          ctx!.lineWidth = 0.7;
          ctx!.stroke();
        }
      }
      for (let i = 0; i < near.length; i++) {
        for (let j = i + 1; j < near.length; j++) {
          const a = near[i]!;
          const b = near[j]!;
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 110) {
            ctx!.beginPath();
            ctx!.moveTo(a.x, a.y);
            ctx!.lineTo(b.x, b.y);
            ctx!.strokeStyle = `rgba(${fg2}, ${((1 - d / 110) * 0.32).toFixed(3)})`;
            ctx!.lineWidth = 0.6;
            ctx!.stroke();
          }
        }
      }
      const g = ctx!.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 70);
      g.addColorStop(0, `rgba(${fg}, 0.16)`);
      g.addColorStop(1, `rgba(${fg}, 0)`);
      ctx!.fillStyle = g;
      ctx!.beginPath();
      ctx!.arc(pointer.x, pointer.y, 70, 0, TAU);
      ctx!.fill();
    }

    // 流星
    if (!shooting && now > nextShooting) {
      const startX = Math.random() * w * 0.8 + w * 0.1;
      const startY = Math.random() * h * 0.35;
      shooting = {
        x: startX,
        y: startY,
        vx: 6 + Math.random() * 4,
        vy: 2.5 + Math.random() * 2,
        life: 0,
        max: 60,
      };
    }
    if (shooting) {
      shooting.x += shooting.vx;
      shooting.y += shooting.vy;
      shooting.life++;
      const fade = 1 - shooting.life / shooting.max;
      if (fade <= 0) {
        shooting = null;
        nextShooting = now + 5000 + Math.random() * 7000;
      } else {
        const tail = 14;
        const grad = ctx!.createLinearGradient(
          shooting.x,
          shooting.y,
          shooting.x - shooting.vx * tail,
          shooting.y - shooting.vy * tail,
        );
        grad.addColorStop(0, `rgba(${fg2}, ${(0.75 * fade).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${fg2}, 0)`);
        ctx!.beginPath();
        ctx!.moveTo(shooting.x, shooting.y);
        ctx!.lineTo(shooting.x - shooting.vx * tail, shooting.y - shooting.vy * tail);
        ctx!.strokeStyle = grad;
        ctx!.lineWidth = 1.6;
        ctx!.lineCap = 'round';
        ctx!.stroke();
      }
    }
  }

  function drawEditorial(now: number) {
    ctx!.clearRect(0, 0, w, h);
    const t = now * 0.001;
    for (const d of dust) {
      d.y += d.vy;
      if (d.y < -30) {
        d.y = h + 20;
        d.x = Math.random() * w;
      }
      const x = d.x + Math.sin(t * 0.35 + d.phase) * d.sway;
      const g = ctx!.createRadialGradient(x, d.y, 0, x, d.y, d.r * 4);
      g.addColorStop(0, `rgba(${fg}, ${d.alpha.toFixed(3)})`);
      g.addColorStop(0.45, `rgba(${fg}, ${(d.alpha * 0.35).toFixed(3)})`);
      g.addColorStop(1, `rgba(${fg}, 0)`);
      ctx!.fillStyle = g;
      ctx!.beginPath();
      ctx!.arc(x, d.y, d.r * 4, 0, TAU);
      ctx!.fill();
    }
    // 更大的柔焦光斑
    const spots = w < 640 ? 3 : 5;
    for (let i = 0; i < spots; i++) {
      const bx = ((i * 0.37 + 0.11) % 1) * w + Math.sin(t * 0.08 + i * 1.7) * 60;
      const by = ((i * 0.53 + 0.21) % 1) * h + Math.cos(t * 0.07 + i * 2.1) * 50;
      const br = 90 + ((i * 37) % 80);
      const g = ctx!.createRadialGradient(bx, by, 0, bx, by, br);
      const a = isDark ? 0.07 : 0.06;
      g.addColorStop(0, `rgba(${i % 2 ? fg2 : fg}, ${a})`);
      g.addColorStop(1, `rgba(${i % 2 ? fg2 : fg}, 0)`);
      ctx!.fillStyle = g;
      ctx!.beginPath();
      ctx!.arc(bx, by, br, 0, TAU);
      ctx!.fill();
    }
  }

  function drawTerminal(now: number) {
    ctx!.clearRect(0, 0, w, h);
    const maxAlpha = isDark ? 0.36 : 0.2;
    ctx!.textAlign = 'center';
    ctx!.textBaseline = 'middle';
    for (const col of columns) {
      const size = col.size;
      col.y += col.speed;
      const trailLen = col.glyphs.length;
      const bottom = col.y - trailLen * size;
      if (bottom > h + 20) {
        const next = makeColumn(size, col.x, -Math.random() * h * 0.6 - size * 4);
        col.y = next.y;
        col.speed = next.speed;
        col.glyphs = next.glyphs;
      }
      ctx!.font = `500 ${size}px 'JetBrains Mono', Menlo, monospace`;
      for (let k = 0; k < trailLen; k++) {
        const gy = col.y - k * size;
        if (gy < -size || gy > h + size) continue;
        if (Math.random() < 0.035) {
          col.glyphs[k] = randomChar();
        }
        const glyph = col.glyphs[k]!;
        const fade = k === 0 ? 1 : (1 - k / trailLen) * 0.82;
        const alpha = fade * maxAlpha;
        ctx!.fillStyle = `rgba(${fg}, ${alpha.toFixed(3)})`;
        ctx!.fillText(glyph, col.x, gy);
      }
      void now;
    }
  }

  function draw(now: number) {
    if (persona === 'cyber') drawCyber(now);
    else if (persona === 'editorial') drawEditorial(now);
    else drawTerminal(now);
  }

  let last = performance.now();
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    const dt = Math.min(64, now - last);
    last = now;
    // 终端代码雨的速度按 60fps 设计，按实际帧间隔归一化
    const scale = dt / 16.67;
    if (persona === 'terminal' && scale > 0) {
      for (const c of columns) c.y += c.speed * (scale - 1);
    }
    draw(now);
  }

  window.addEventListener(
    'pointermove',
    (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = e.pointerType !== 'touch';
    },
    { signal, passive: true },
  );

  window.addEventListener('resize', () => {
    build();
    if (reduced.matches) draw(performance.now());
  }, { signal });

  window.addEventListener(
    'dz:theme-change',
    () => {
      persona = root.dataset.persona || 'cyber';
      build();
      if (reduced.matches) draw(performance.now());
    },
    { signal },
  );

  build();
  if (reduced.matches) {
    draw(performance.now());
  } else {
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  stopBg = () => {
    cancelAnimationFrame(raf);
    ac.abort();
    ctx.clearRect(0, 0, 1, 1);
  };
}
