import type { CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'posts'>;

/** 去掉 Markdown 语法，得到纯文本 */
export function stripMarkdown(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$\n]+\$/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[>*_`~|-]/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** 中英文混合阅读时长（分钟），最少 1 分钟 */
export function readingTime(markdown: string): number {
  const text = stripMarkdown(markdown);
  const cjk = (text.match(/[\u3400-\u9fff\uf900-\ufaff]/g) ?? []).length;
  const words = text.replace(/[\u3400-\u9fff\uf900-\ufaff]/g, ' ').match(/[A-Za-z0-9_]+/g)?.length ?? 0;
  return Math.max(1, Math.round(cjk / 350 + words / 200));
}

/** 字数（中文按字，英文按词） */
export function wordCount(markdown: string): number {
  const text = stripMarkdown(markdown);
  const cjk = (text.match(/[\u3400-\u9fff\uf900-\ufaff]/g) ?? []).length;
  const words = text.replace(/[\u3400-\u9fff\uf900-\ufaff]/g, ' ').match(/[A-Za-z0-9_]+/g)?.length ?? 0;
  return cjk + words;
}

/** 2026-12-22 */
export function formatDate(date: Date): string {
  const d = new Date(date);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** 2026 年 12 月 22 日 */
export function formatDateCN(date: Date): string {
  const d = new Date(date);
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
}

export function yearOf(date: Date): number {
  return new Date(date).getFullYear();
}

export function typeLabel(type: Post['data']['type']): string {
  return type === 'essay' ? '随笔' : '技术';
}

/** 摘要：优先 frontmatter description，否则截取正文 */
export function summaryOf(post: Post, max = 120): string {
  const text = post.data.description?.trim() || stripMarkdown(post.body ?? '');
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

/** 仅已发布文章，按日期倒序 */
export function publishedPosts(posts: Post[]): Post[] {
  const isProd = import.meta.env.PROD;
  return posts
    .filter((p) => (isProd ? !p.data.draft : true))
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** 文章链接 */
export function postUrl(post: Post): string {
  return `/posts/${post.id}/`;
}

/** 所有标签及数量（按数量降序、同名合并） */
export function collectTags(posts: Post[]): { name: string; count: number }[] {
  const map = new Map<string, number>();
  for (const p of posts) {
    for (const t of p.data.tags) map.set(t, (map.get(t) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-Hans-CN'));
}

/** 标签页 URL（安全编码） */
export function tagUrl(tag: string): string {
  return `/tags/${encodeURIComponent(tag)}/`;
}

/** 上一页 / 下一页（按时间倒序列表） */
export function neighbors(posts: Post[], current: Post): { newer?: Post; older?: Post } {
  const idx = posts.findIndex((p) => p.id === current.id);
  if (idx === -1) return {};
  return { newer: posts[idx - 1], older: posts[idx + 1] };
}
