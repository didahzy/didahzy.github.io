/**
 * 文章列表页：实时搜索（标题/摘要/标签）+ 类型筛选 + 标签筛选。
 * 纯前端过滤，无刷新；与滚动显现动画兼容。
 */

let ac: AbortController | null = null;

export function initPostList() {
  const rootEl = document.querySelector<HTMLElement>('[data-post-list]');
  if (!rootEl) return;
  ac?.abort();
  ac = new AbortController();
  const { signal } = ac;

  const searchInput = rootEl.querySelector<HTMLInputElement>('#post-search');
  const typeBtns = Array.from(rootEl.querySelectorAll<HTMLButtonElement>('[data-filter-type]'));
  const tagBtns = Array.from(rootEl.querySelectorAll<HTMLButtonElement>('[data-filter-tag]'));
  const cards = Array.from(rootEl.querySelectorAll<HTMLElement>('[data-post]'));
  const yearGroups = Array.from(rootEl.querySelectorAll<HTMLElement>('[data-year-group]'));
  const countEl = rootEl.querySelector<HTMLElement>('#results-count');
  const emptyEl = rootEl.querySelector<HTMLElement>('#empty-state');
  const resetBtn = rootEl.querySelector<HTMLButtonElement>('#reset-filters');

  const state = { query: '', type: 'all', tag: 'all' };

  const syncButtons = () => {
    typeBtns.forEach((btn) => {
      const active = btn.dataset.filterType === state.type;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    tagBtns.forEach((btn) => {
      const active = btn.dataset.filterTag === state.tag;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  };

  const apply = () => {
    const tokens = state.query
      .toLowerCase()
      .split(/\s+/)
      .map((t) => t.trim())
      .filter(Boolean);
    let visible = 0;
    for (const card of cards) {
      const search = (card.dataset.search || '').toLowerCase();
      const type = card.dataset.type || 'tech';
      const tags = (card.dataset.tags || '').split('|').filter(Boolean);
      const matchQuery = tokens.every((t) => search.includes(t));
      const matchType = state.type === 'all' || type === state.type;
      const matchTag = state.tag === 'all' || tags.includes(state.tag);
      const show = matchQuery && matchType && matchTag;
      card.hidden = !show;
      if (show) {
        visible++;
        // 被筛选隐藏过的卡片可能没触发过入场动画，这里直接显示
        card.classList.add('is-visible');
      }
    }
    for (const group of yearGroups) {
      const any = Array.from(group.querySelectorAll<HTMLElement>('[data-post]')).some((c) => !c.hidden);
      group.hidden = !any;
    }
    if (countEl) countEl.textContent = `共 ${visible} 篇`;
    emptyEl?.classList.toggle('is-visible', visible === 0);
    syncButtons();
  };

  searchInput?.addEventListener(
    'input',
    () => {
      state.query = searchInput.value;
      apply();
    },
    { signal },
  );

  typeBtns.forEach((btn) => {
    btn.addEventListener(
      'click',
      () => {
        state.type = btn.dataset.filterType || 'all';
        apply();
      },
      { signal },
    );
  });

  tagBtns.forEach((btn) => {
    btn.addEventListener(
      'click',
      () => {
        const tag = btn.dataset.filterTag || 'all';
        state.tag = state.tag === tag ? 'all' : tag;
        apply();
      },
      { signal },
    );
  });

  resetBtn?.addEventListener(
    'click',
    () => {
      state.query = '';
      state.type = 'all';
      state.tag = 'all';
      if (searchInput) searchInput.value = '';
      apply();
    },
    { signal },
  );

  apply();
}
