# didahzy 个人 GitHub Page 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 用 Astro 构建一个支持 3 套风格 × 亮/暗共 6 套主题、特效丰富、Markdown（公式/表格/图片/代码/列表）完整的个人静态博客，本地提交并启动预览，**不 push**。

**Architecture:** Astro 静态输出（`output: 'static'`）+ 内容集合（`src/content/posts`）+ 原生 TS/CSS。所有主题通过 `<html data-persona data-mode>` 与 CSS 变量驱动；特效为无框架原生脚本（Canvas 2D、IntersectionObserver、Pointer 事件）。GitHub Actions 工作流提前写好但本次不触发。

**Tech Stack:** Astro（当前稳定版）、remark-gfm、remark-math、rehype-katex、katex、@astrojs/rss、@astrojs/sitemap、@fontsource/*、pinyin-pro。

**Spec:** `docs/superpowers/specs/2026-12-22-didahzy-github-page-design.md`

## Global Constraints

- **本次不创建远程仓库、不 push、不开启 Pages**；只做本地 git 提交 + 本地预览服务。
- 运行时零外部 CDN 依赖（字体、KaTeX、代码高亮全本地打包）。
- 不引入 React/Vue/GSAP/Three.js 等框架或动画库。
- 所有主题颜色只通过语义 CSS 变量定义在 `src/styles/tokens.css`，组件不写死颜色。
- 动效必须尊重 `prefers-reduced-motion: reduce`，Canvas 在 `document.hidden` 时暂停。
- 提交身份：仓库级 `didahzy` / `325912274+didahzy@users.noreply.github.com`。
- 所有 DOM 副作用脚本需兼容 Astro ClientRouter 的 `astro:page-load` 事件并幂等。
- 每个任务完成后 `npm run build` 必须通过。

## Review Focus

- Markdown 正文里 `$` 金额符号 / 代码块中的 `$` 不被误当公式（代码块内公式不渲染；README 说明转义）。
- 首帧无主题闪烁：禁用 localStorage 或首次访问时 `data-persona`/`data-mode` 在绘制前正确设置。
- 文章 slug 冲突（同名/中文同音标题）不覆盖已有文件。
- 无 JavaScript 时页面内容仍可读、主题有系统亮暗兜底。
- 移动端（≤ 640px）无横向溢出，导航主题切换可用。

---

### Task 1: 项目初始化与依赖

**Files:** `package.json`, `astro.config.mjs`, `tsconfig.json`, `.gitignore`, `.npmrc`(可选)

- [ ] 确认 Astro 7 实际 API（content collections / markdown 配置 / ClientRouter / shiki 双主题）后写配置
- [ ] `git init -b main`，设置仓库级 user.name/user.email
- [ ] 安装依赖并 `npm run build` 通过

### Task 2: 数据层、内容集合与工具函数

**Files:** `src/data/site.ts`, `src/content.config.ts`, `src/lib/utils.ts`, `scripts/new-post.mjs`, `scripts/publish.mjs`

**Interfaces:**
- `site.ts`: `export const site = { title, author, tagline, description, bio, avatar, url, github, nav }`
- `utils.ts`: `readingTime(text): number`、`formatDate(date): string`、`cnDate(date): string`、`typeLabel(type): string`
- `new-post.mjs`: `npm run new "标题" [-- --type essay --tags a,b --slug x]` → 创建 `src/content/posts/<slug>/index.md`
- `publish.mjs`: `npm run publish ["msg"]` → `git add -A && git commit && git push`

### Task 3: 主题令牌与全局样式 + 基础布局

**Files:** `src/styles/tokens.css`, `src/styles/global.css`, `src/styles/markdown.css`, `src/layouts/BaseLayout.astro`, `src/components/Header.astro`, `src/components/ThemeSwitcher.astro`, `src/components/Footer.astro`

- 6 套主题 CSS 变量；防闪烁内联脚本；导航（滚动毛玻璃、移动端菜单）；主题切换（风格三段 + 亮/暗 toggle，持久化，View Transition 过渡）；页脚；ClientRouter。

### Task 4: 全局特效脚本

**Files:** `src/scripts/theme.ts`, `src/scripts/background.ts`, `src/scripts/effects.ts`, `src/components/BackgroundLayer.astro`

- 背景 Canvas 单例：cyber 星空星座网络 + 鼠标互动；editorial 漂浮尘埃；terminal 代码雨；CSS 极光/颗粒/扫描线叠加层。
- 光标光晕、滚动显现、3D tilt、磁吸/扫光按钮、统计计数、跑马灯、Konami 彩蛋、reduced-motion 处理。

### Task 5: 首页与内容组件

**Files:** `src/pages/index.astro`, `src/components/PostCard.astro`, `src/components/TagCloud.astro`, `src/components/HeroEffects.astro`

- Hero（逐字入场 + 主题化装饰 + 打字机标语 + 头像 + CTA），统计，最新文章，标签云，跑马灯。

### Task 6: 文章列表、标签页

**Files:** `src/pages/posts/index.astro`, `src/pages/tags/index.astro`, `src/pages/tags/[tag].astro`

- 客户端搜索/类型筛选/标签筛选/年份时间线；标签云按数量加权。

### Task 7: 文章详情页与 Markdown 渲染

**Files:** `src/pages/posts/[...slug].astro`, `src/pages/posts/[...slug]` 的脚本：`src/scripts/article.ts`, `src/components/Toc.astro`, `src/components/Lightbox.astro`

- 阅读进度、TOC 滚动高亮、代码复制、图片 Lightbox、上一篇/下一篇、返回顶部、锚点。
- 验证 KaTeX、表格、任务列表、图片相对路径、Shiki 双主题。

### Task 8: 关于、404、RSS、Sitemap、favicon

**Files:** `src/pages/about.astro`, `src/pages/404.astro`, `src/pages/rss.xml.ts`, `public/favicon.svg`

### Task 9: 示例文章、校验脚本与 README

**Files:** `src/content/posts/*`（3 篇 + SVG 插图）, `scripts/verify-dist.mjs`, `README.md`, `.github/workflows/deploy.yml`, `src/pages/robots.txt.ts`(可选)

- `verify-dist.mjs` 检查关键页面、KaTeX/表格/代码/图片、无 draft 泄漏、KaTeX 字体、RSS/sitemap。
- 完成 `npm run build` + `npm run verify` 后本地提交（不 push）。

### Task 10: 本地预览与浏览器实测

- 启动 `npm run preview`（用户已同意），无头浏览器/截图检查 6 套主题与交互，向用户展示预览地址，等待确认后再执行阶段二（push + 部署）。
