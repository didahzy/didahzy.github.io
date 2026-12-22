#!/usr/bin/env node
/**
 * 新建文章：npm run new "文章标题" [-- --type essay --tags 随笔,生活 --slug custom-slug --desc "摘要"]
 *
 * 会在 src/content/posts/<日期>-<拼音slug>/index.md 生成带 frontmatter 的文章，
 * 图片直接放到同一个文件夹里，用 ![](./image.png) 引用即可。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pinyin } from 'pinyin-pro';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const postsDir = path.join(root, 'src', 'content', 'posts');

function fail(message) {
  console.error(`\x1b[31m✗ ${message}\x1b[0m`);
  console.error('\n用法：npm run new "文章标题" [-- --type tech|essay --tags 标签1,标签2 --slug custom-slug --desc "摘要"]');
  process.exit(1);
}

function parseArgs(argv) {
  const out = { title: '', type: 'tech', tags: [], slug: '', desc: '', draft: false };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--') continue;
    if (arg.startsWith('--')) {
      const [key, inline] = arg.slice(2).split('=');
      const take = () => (inline !== undefined ? inline : argv[++i] ?? '');
      switch (key) {
        case 'type':
          out.type = take();
          break;
        case 'tags':
          out.tags = take()
            .split(/[,，]/)
            .map((t) => t.trim())
            .filter(Boolean);
          break;
        case 'slug':
          out.slug = take();
          break;
        case 'desc':
        case 'description':
          out.desc = take();
          break;
        case 'draft':
          out.draft = true;
          break;
        case 'help':
        case 'h':
          fail('需要提供文章标题');
          break;
        default:
          fail(`未知参数：--${key}`);
      }
    } else {
      positional.push(arg);
    }
  }
  out.title = positional.join(' ').trim();
  return out;
}

/** 中文转拼音 + 清理成 URL 友好的 slug */
function slugify(text) {
  const parts = pinyin(text, { toneType: 'none', type: 'array', nonZh: 'consecutive' });
  return parts
    .join('-')
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

function today() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const args = parseArgs(process.argv.slice(2));
if (!args.title) fail('请提供文章标题，例如：npm run new "我的第一篇文章"');
if (!['tech', 'essay'].includes(args.type)) fail(`--type 只能是 tech 或 essay，收到的是：${args.type}`);

const date = today();
let base = args.slug
  ? args.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
  : slugify(args.title);
if (!base) base = 'post';

// 冲突时追加 -2、-3…… 不覆盖已有文章
let slug = `${date}-${base}`;
let n = 2;
while (fs.existsSync(path.join(postsDir, `${slug}`)) || fs.existsSync(path.join(postsDir, `${slug}.md`))) {
  slug = `${date}-${base}-${n++}`;
}

const dir = path.join(postsDir, slug);
const file = path.join(dir, 'index.md');
fs.mkdirSync(dir, { recursive: true });

const tagsYaml = `[${args.tags.map((t) => JSON.stringify(t)).join(', ')}]`;
const frontmatter = [
  '---',
  `title: ${JSON.stringify(args.title)}`,
  `description: ${JSON.stringify(args.desc)}`,
  `date: ${date}`,
  `type: ${args.type}`,
  `tags: ${tagsYaml}`,
  `draft: ${args.draft}`,
  '---',
  '',
  args.title,
  '',
  '在这里开始写正文。',
  '',
].join('\n');

if (fs.existsSync(file)) fail(`文件已存在：${file}`);
fs.writeFileSync(file, frontmatter, 'utf8');

const rel = path.relative(root, file);
console.log(`\x1b[32m✓ 已创建文章\x1b[0m  ${rel}`);
console.log('');
console.log('下一步：');
console.log('  1. 编辑上面的 index.md 写正文；图片放到同一目录，用 ![](./图片名.png) 引用');
console.log('     写作提示：$ 会被当成公式定界符，金额之类的普通 $ 请写成 \\$');
console.log('  2. 本地预览：npm run dev');
console.log(`  3. 发布上线：npm run publish "发布：${args.title}"`);
