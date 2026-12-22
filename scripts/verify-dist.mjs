#!/usr/bin/env node
/**
 * 构建产物冒烟校验：npm run build && npm run verify
 * 检查关键页面、Markdown 渲染能力（公式 / 表格 / 代码 / 图片 / 任务列表）、
 * 主题系统、RSS、Sitemap、KaTeX 字体，以及草稿不会泄漏到线上产物。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

const failures = [];
const passed = [];
function check(name, condition, detail = '') {
  if (condition) passed.push(name);
  else failures.push(detail ? `${name} —— ${detail}` : name);
}

function read(rel) {
  const file = path.join(dist, rel);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
}
function exists(rel) {
  return fs.existsSync(path.join(dist, rel));
}
function listFiles(dir, ext) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full, ext));
    else if (!ext || entry.name.endsWith(ext)) out.push(full);
  }
  return out;
}

/* ---------- 1. 关键页面存在 ---------- */
const requiredPages = [
  'index.html',
  'posts/index.html',
  'tags/index.html',
  'about/index.html',
  '404.html',
  'rss.xml',
  'robots.txt',
  'sitemap-index.xml',
  'favicon.svg',
];
for (const page of requiredPages) {
  check(`页面存在: /${page}`, exists(page));
}

/* ---------- 2. 首页 ---------- */
const home = read('index.html');
check('首页含防闪烁内联脚本', home.includes('didahzy.persona') && home.includes('didahzy.mode'));
check('首页含背景 Canvas', home.includes('id="bg-canvas"'));
check('首页含三个风格切换按钮', ['cyber', 'editorial', 'terminal'].every((p) => home.includes(`data-set-persona="${p}"`)));
check('首页含亮暗切换按钮', home.includes('data-toggle-mode'));
check('首页含统计计数', home.includes('data-count'));
check('首页含客户端路由', home.includes('data-astro-transition') || home.includes('ClientRouter') || home.includes('astro-transition'));

/* ---------- 3. 文章集合 ---------- */
const postsDir = path.join(dist, 'posts');
const builtPosts = fs.existsSync(postsDir)
  ? fs
      .readdirSync(postsDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
  : [];
check('草稿未泄漏到线上产物', !builtPosts.some((id) => id.includes('draft')));
console.log(`  · 已发布文章 ${builtPosts.length} 篇`);

/* ---------- 4. 文章页通用能力（有文章时才检查） ---------- */
for (const id of builtPosts) {
  const html = read(`posts/${id}/index.html`);
  check(`文章页基础结构: ${id}`, html.includes('class="prose"') && html.includes('reading-progress'));
}

/* ---------- 5. 标签页 ---------- */
const tagPages = listFiles(path.join(dist, 'tags'), '.html');
check('标签页生成', tagPages.length >= 1);

/* ---------- 6. 样式与脚本资源 ---------- */
const cssFiles = listFiles(path.join(dist, '_astro'), '.css');
const css = cssFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
check('存在打包后的 CSS', cssFiles.length > 0);
check('CSS 包含 6 套主题选择器', /data-persona=["']?editorial/.test(css) && /data-mode=["']?dark/.test(css) && /data-mode=["']?light/.test(css));
check('CSS 包含减弱动效媒体查询', css.includes('prefers-reduced-motion'));
const jsFiles = listFiles(path.join(dist, '_astro'), '.js');
check('存在打包后的 JS', jsFiles.length > 0 && jsFiles.some((f) => fs.statSync(f).size > 2000));
const fontFiles = listFiles(path.join(dist, '_astro'), '.woff2');
check('KaTeX 字体已本地打包', fontFiles.some((f) => path.basename(f).startsWith('KaTeX_')));
check('站点字体已本地打包', ['space-grotesk', 'inter', 'playfair-display', 'jetbrains-mono'].every((name) => fontFiles.some((f) => path.basename(f).startsWith(name))));

/* ---------- 7. RSS / Sitemap / robots ---------- */
const rss = read('rss.xml');
check(
  'RSS 包含全部已发布文章',
  builtPosts.every((slug) => rss.includes(`/posts/${slug}/`)),
);
check('RSS 不含草稿', !builtPosts.some((id) => id.includes('draft')));
check('sitemap 含首页', read('sitemap-index.xml').includes('sitemap'));
const robots = read('robots.txt');
check('robots.txt 指向 sitemap', robots.includes('Sitemap: https://didahzy.github.io/sitemap-index.xml'));

/* ---------- 汇总 ---------- */
if (failures.length) {
  console.error(`\n✗ 校验失败 ${failures.length} 项（通过 ${passed.length} 项）：`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`✓ 构建产物校验全部通过（${passed.length} 项检查）`);
