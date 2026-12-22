# didahzy.github.io

didahzy 的个人站点：分享技术文章与随笔。

- 线上地址：<https://didahzy.github.io>
- 仓库：`didahzy/didahzy.github.io`（GitHub Pages，push 到 `main` 自动构建部署）

## 特性

- **3 种视觉风格 × 亮/暗 = 6 套主题**，右上角一键切换，自动记住选择：
  - ✦ **赛博极光**：星空 + 鼠标星座连线 + 极光渐变 + 霓虹玻璃卡片
  - **Aa 文艺杂志**：暖纸纹理 + 衬线大标题 + 首字下沉 + 漂浮光尘
  - **>_ 极客终端**：代码雨 + CRT 扫描线 + 等宽字体 + 故障标题
- **Markdown 全支持**：GFM 表格、任务列表、数学公式（KaTeX，`$...$` / `$$...$$`）、Shiki 亮暗双主题代码高亮、图片相对路径自动优化 + 点击放大、列表、引用、脚注
- **丰富交互**：页面切换过渡、滚动入场、卡片 3D 倾斜与光斑、打字机标语、数字计数、阅读进度条、目录滚动高亮、代码复制、主题切换扩散动画
- **彩蛋**：试试键盘 `↑ ↑ ↓ ↓ ← → ← → b a`
- 搜索 / 类型筛选 / 标签筛选、标签云、RSS、Sitemap、404 页
- 运行时零外部 CDN 依赖（字体、KaTeX、代码高亮全部本地打包）
- 自动尊重 `prefers-reduced-motion`（系统开启"减弱动态效果"时自动关闭重动效）

## 本地开发

```bash
npm install      # 首次安装依赖
npm run dev      # 本地预览 http://localhost:4321
npm run build    # 构建到 dist/
npm run verify   # 构建产物冒烟校验
npm run preview  # 预览构建结果
```

需要 Node.js 20+（推荐 22）。

## 新增文章（三步）

```bash
# 1. 创建文章（中文标题会自动转成拼音 slug，并带上今天的日期）
npm run new "我的文章标题"

# 可选参数：类型（tech 技术 / essay 随笔）、标签、自定义 slug、摘要、草稿
npm run new "十一月随笔" -- --type essay --tags 随笔,生活
npm run new "My Post" -- --slug my-post --desc "一句话摘要"

# 2. 编辑生成的文件（图片放进同一个文件夹，用 ./xxx.png 引用）
#    src/content/posts/2026-12-22-wo-de-wen-zhang-jiu-xie-zhe-ge/index.md

# 3. 发布（git add + commit + push，GitHub Actions 自动部署）
npm run publish "发布：我的文章标题"
```

也可以不用脚本：直接在 `src/content/posts/` 下新建 `<slug>/index.md`（或单文件 `<slug>.md`），写好后 `npm run publish`。

### 文章格式

```markdown
---
title: "文章标题"          # 必填
description: "一句话摘要"   # 可选，不写会自动截取正文开头
date: 2026-12-22          # 必填
type: tech                # 可选，tech 技术文章（默认）| essay 随笔
tags: [笔记, 数学]         # 可选
draft: false              # 可选，true 表示草稿（只在本机 dev 可见，不会上线）
---

正文从这里开始……
```

### 写作小贴士

- **图片**：和 `index.md` 放在同一个文件夹里，正文写 `![图片说明](./pic.svg)`；图片说明会用作 Lightbox 底部字幕。
- **公式**：行内 `$E = mc^2$`，块级用单独两行 `$$ ... $$` 包裹。
- **普通美元符号**：`$` 会被当作公式定界符，金额等请写成 `\$`。
- **代码块**：` ```python ` 这样的语言标注会显示在代码块头部，并带一键复制按钮。
- **草稿**：`draft: true` 的文章在 `npm run dev` 可见，`npm run build`（线上）自动隐藏。
- **排序**：文章按 `date` 倒序排列，列表页按年份自动分组。

## 自定义

| 想改什么 | 改哪里 |
| --- | --- |
| 站点标题、署名、标语、简介、头像、社交链接、技能标签 | `src/data/site.ts` |
| 头像图片 | `public/avatar.png` |
| 站点图标 | `public/favicon.svg` |
| 六套主题的颜色 / 字体 / 圆角 | `src/styles/tokens.css` |
| 全局布局与组件样式 | `src/styles/global.css` |
| 文章正文排版 | `src/styles/markdown.css` |
| 背景特效（星空 / 光尘 / 代码雨） | `src/scripts/background.ts` |
| 页面交互动效 | `src/scripts/effects.ts` |
| 页面切换过渡等 | `src/scripts/theme.ts`、`src/scripts/article.ts`、`src/scripts/post-list.ts` |

### 主题机制简述

- `<html>` 上两个属性决定当前主题：`data-persona="cyber|editorial|terminal"` 和 `data-mode="light|dark"`。
- 选择保存在 `localStorage`（`didahzy.persona`、`didahzy.mode`），首次访问跟随系统亮暗。
- `<head>` 内联脚本会在首帧绘制前设置属性，避免主题闪烁。
- 所有颜色定义在 `src/styles/tokens.css` 的语义变量里（`--bg`、`--text`、`--accent`…），组件不写死颜色。

## 部署

- 推送到 `main` 后，`.github/workflows/deploy.yml` 会自动 `npm ci` → `npm run build` → `npm run verify` → 部署到 GitHub Pages。
- 首次部署前，需要在 GitHub 仓库 **Settings → Pages → Source** 选择 **GitHub Actions**（如果尚未开启）。
- 也可以在 Actions 页面手动触发 `Deploy to GitHub Pages` 工作流。

## 目录结构

```
src/
  content/posts/          # 文章（每篇一个文件夹或单个 md）
  content.config.ts       # 文章 frontmatter 校验规则
  data/site.ts            # 站点配置
  layouts/BaseLayout.astro
  components/             # Header / Footer / ThemeSwitcher / PostCard / Toc
  pages/                  # 首页、文章、标签、关于、404、RSS、robots
  scripts/                # 主题、背景特效、交互动效、文章页增强、列表筛选
  styles/                 # tokens.css / global.css / markdown.css
scripts/
  new-post.mjs            # npm run new
  publish.mjs             # npm run publish
  verify-dist.mjs         # npm run verify
public/                   # 头像、favicon 等静态文件
docs/superpowers/         # 设计文档与实现计划
```
