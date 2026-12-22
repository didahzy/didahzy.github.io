/**
 * 文章页增强：阅读进度、目录高亮、标题锚点、表格横向滚动包裹、
 * 代码块语言标签与复制按钮、图片 Lightbox、返回顶部。
 * 在不含对应元素的页面上自动跳过；每次 astro:page-load 幂等初始化。
 */

let ac: AbortController | null = null;

export function initArticle() {
  ac?.abort();
  ac = new AbortController();
  const { signal } = ac;

  /* ---------- 阅读进度条 ---------- */
  const progress = document.querySelector<HTMLElement>('.reading-progress');
  const main = document.querySelector<HTMLElement>('.article-main');
  if (progress && main) {
    let ticking = false;
    const update = () => {
      ticking = false;
      const rect = main.getBoundingClientRect();
      const top = rect.top + window.scrollY;
      const total = rect.height;
      const y = window.scrollY + window.innerHeight * 0.35;
      const p = Math.min(1, Math.max(0, (y - top) / Math.max(1, total)));
      progress.style.transform = `scaleX(${p.toFixed(4)})`;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener('scroll', onScroll, { signal, passive: true });
    window.addEventListener('resize', onScroll, { signal, passive: true });
  }

  /* ---------- 文章正文 DOM 增强 ---------- */
  const prose = document.querySelector<HTMLElement>('.prose');
  if (prose) {
    // 标题锚点
    prose.querySelectorAll<HTMLElement>('h2[id], h3[id], h4[id]').forEach((h) => {
      if (h.querySelector('.heading-anchor')) return;
      const a = document.createElement('a');
      a.className = 'heading-anchor';
      a.href = `#${h.id}`;
      a.setAttribute('aria-label', '链接到本节');
      a.textContent = '#';
      h.prepend(a);
    });

    // 表格横向滚动包裹
    prose.querySelectorAll<HTMLTableElement>('table').forEach((table) => {
      if (table.parentElement?.classList.contains('table-wrap')) return;
      const wrap = document.createElement('div');
      wrap.className = 'table-wrap';
      wrap.tabIndex = 0;
      table.parentNode?.insertBefore(wrap, table);
      wrap.appendChild(table);
    });

    // 代码块：语言标签 + 复制按钮
    prose.querySelectorAll<HTMLPreElement>('pre').forEach((pre) => {
      if (pre.parentElement?.classList.contains('code-block')) return;
      const code = pre.querySelector('code');
      const lang =
        pre.dataset.language ||
        code?.className.match(/language-([\w+-]+)/)?.[1] ||
        'text';
      const wrapper = document.createElement('div');
      wrapper.className = 'code-block';

      const head = document.createElement('div');
      head.className = 'code-head';
      const dots = document.createElement('span');
      dots.className = 'code-dots';
      dots.innerHTML = '<i></i><i></i><i></i>';
      dots.setAttribute('aria-hidden', 'true');
      const langEl = document.createElement('span');
      langEl.className = 'code-lang';
      langEl.textContent = lang;
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'code-copy';
      copyBtn.textContent = '复制';
      copyBtn.setAttribute('aria-label', '复制代码');
      head.append(dots, langEl, copyBtn);

      let resetTimer = 0;
      copyBtn.addEventListener(
        'click',
        async () => {
          const text = code?.innerText ?? pre.innerText;
          let ok = false;
          try {
            await navigator.clipboard.writeText(text);
            ok = true;
          } catch {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            try {
              ok = document.execCommand('copy');
            } catch {
              ok = false;
            }
            ta.remove();
          }
          copyBtn.textContent = ok ? '已复制 ✓' : '复制失败';
          copyBtn.classList.toggle('is-copied', ok);
          window.clearTimeout(resetTimer);
          resetTimer = window.setTimeout(() => {
            copyBtn.textContent = '复制';
            copyBtn.classList.remove('is-copied');
          }, 1600);
        },
        { signal },
      );

      pre.parentNode?.insertBefore(wrapper, pre);
      wrapper.append(head, pre);
    });

    /* ---------- 图片 Lightbox ---------- */
    const imgs = Array.from(prose.querySelectorAll<HTMLImageElement>('img'));
    if (imgs.length) {
      const box = document.createElement('div');
      box.className = 'lightbox';
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      box.setAttribute('aria-label', '图片预览');
      box.innerHTML =
        '<button type="button" class="lightbox-close" aria-label="关闭预览">✕</button><img alt="" /><div class="lightbox-cap"></div>';
      document.body.appendChild(box);
      const boxImg = box.querySelector('img')!;
      const cap = box.querySelector<HTMLElement>('.lightbox-cap')!;
      const closeBtn = box.querySelector<HTMLButtonElement>('.lightbox-close')!;
      let lastFocus: HTMLElement | null = null;

      const close = () => {
        box.classList.remove('is-open');
        document.body.style.overflow = '';
        lastFocus?.focus?.();
      };
      const open = (img: HTMLImageElement) => {
        lastFocus = img;
        boxImg.src = img.currentSrc || img.src;
        boxImg.alt = img.alt || '';
        cap.textContent = img.alt || '';
        cap.style.display = img.alt ? '' : 'none';
        box.classList.add('is-open');
        document.body.style.overflow = 'hidden';
        closeBtn.focus();
      };

      imgs.forEach((img) => {
        img.tabIndex = 0;
        img.setAttribute('role', 'button');
        img.setAttribute('aria-label', `放大查看图片${img.alt ? '：' + img.alt : ''}`);
        img.addEventListener('click', () => open(img), { signal });
        img.addEventListener(
          'keydown',
          (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              open(img);
            }
          },
          { signal },
        );
      });
      box.addEventListener('click', close, { signal });
      document.addEventListener(
        'keydown',
        (e) => {
          if (e.key === 'Escape' && box.classList.contains('is-open')) close();
        },
        { signal },
      );
    }
  }

  /* ---------- 目录滚动高亮 ---------- */
  const tocLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('.toc a[href^="#"]'));
  if (tocLinks.length) {
    const items = tocLinks
      .map((a) => {
        const id = decodeURIComponent(a.getAttribute('href')!.slice(1));
        const heading = document.getElementById(id);
        return heading ? { a, heading, id } : null;
      })
      .filter((v): v is { a: HTMLAnchorElement; heading: HTMLElement; id: string } => Boolean(v));

    let ticking = false;
    const update = () => {
      ticking = false;
      let current = items[0]?.id ?? '';
      const offset = 150;
      for (const item of items) {
        if (item.heading.getBoundingClientRect().top <= offset) current = item.id;
      }
      tocLinks.forEach((a) => {
        const id = decodeURIComponent(a.getAttribute('href')!.slice(1));
        a.classList.toggle('is-active', id === current);
      });
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener('scroll', onScroll, { signal, passive: true });
  }

  /* ---------- 返回顶部 ---------- */
  const toTop = document.querySelector<HTMLElement>('.to-top');
  if (toTop) {
    let ticking = false;
    const update = () => {
      ticking = false;
      toTop.classList.toggle('is-visible', window.scrollY > 520);
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener('scroll', onScroll, { signal, passive: true });
    toTop.addEventListener(
      'click',
      () => {
        window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      },
      { signal },
    );
  }
}
