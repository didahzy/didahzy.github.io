# didahzy 个人 GitHub Page 设计文档

日期：2026-12-22
仓库：`didahzy/didahzy.github.io`（公开，用户站点，根路径 `https://didahzy.github.io`）

## 1. 背景与目标

做一个花哨、特效丰富的个人 GitHub Page，用来分享作者以前写的技术文章和随笔。

### 目标

- 3 种视觉风格 × 亮/暗 2 种颜色模式 = **6 套主题**，可随时切换并持久化；默认跟随系统亮暗。
- 界面特效要多、要好看，但正文阅读体验必须清晰（尤其是长文、公式、表格、代码）。
- Markdown 支持：GFM（表格、任务列表、删除线）、数学公式（KaTeX，`$...$` 与 `$$...$$`）、代码高亮、图片（相对路径自动处理 + 点击放大）、有序/无序/嵌套列表、引用、脚注。
- 新增文章步骤少：一条命令建草稿 → 写 Markdown → 一条命令发布（或直接 push）。
- 部署到 GitHub Pages 全自动（push 到 `main` 即构建发布）。

### 非目标

- 不做评论系统、后端、登录、站内管理后台。
- 不做多语言国际化（中文为主，界面文案中文）。
- 不引入 React/Vue 等 UI 框架，不引入重型动画库（GSAP/Three.js）。

### 成功标准

- `git push` 后 GitHub Actions 自动构建并部署成功，访问 `https://didahzy.github.io` 正常。
- 6 套主题在首页、列表页、文章页、标签页、关于页、404 页均正确呈现，刷新后保持选择，无主题闪烁（FOUC）。
- 一篇同时含公式、表格、代码块、列表、图片的 Markdown 文章能完整正确渲染。
- 新增文章只需：`npm run new "标题"` → 编辑生成的 `index.md`（图片放同目录）→ `npm run publish "标题"`。

## 2. 约束与环境事实

- 本机 `~/.ssh/config` 已将 github.com 绑定到 `id_ed25519_didahzy`，`ssh -T git@github.com` 返回 `Hi didahzy!`，SSH 推送可用。
- 本机 `gh` CLI 已登录 `didahzy` 账号，token 具备 `repo` 权限，可直接创建仓库 `didahzy.github.io` 并配置 Pages；默认活跃账号不是 `didahzy`，操作时需为该账号取 token（`gh auth token -u didahzy`）。
- 本机：macOS，Node v23.5.0，npm 10.9.2，git 2.54.0。
- 全局 git 身份是工作邮箱；为避免公开仓库暴露工作邮箱，本仓库本地设置 `user.name "didahzy"`、`user.email "325912274+didahzy@users.noreply.github.com"`。
- GitHub 公开资料没有昵称和简介：站点标题/署名默认 `didahzy`，简介等放在 `src/data/site.ts` 供作者自行修改。
- GitHub Pages 访问源配置为 GitHub Actions（`build_type=workflow`）；若 API 无法开启，则告知用户在仓库 Settings → Pages 里把 Source 改为 GitHub Actions。
- 遵循用户全局规则：启动本地预览服务（`npm run dev` / `preview`）或浏览器实测前先征得同意。
- **用户决定（2026-12-22）**：本次只搭站点，不导入旧文章（示例文章保留作演示，作者之后自行添加）。实现完成后**不要 push**，先在本地启动预览服务给用户看；用户预览确认后再推送并部署。
- 国内访问：运行时不依赖 Google Fonts / 外部 CDN，字体用 `@fontsource` 自托管，KaTeX、Shiki 样式全部打包本地。

## 3. 技术选型

| 方案 | 优点 | 缺点 | 结论 |
|------|------|------|------|
| **Astro（静态输出）** | 内容集合类型安全；Markdown 管线成熟（remark-gfm、remark-math、rehype-katex 即插即用）；Shiki 双主题代码高亮；相对路径图片自动优化；内置 View Transitions；RSS/Sitemap 官方集成；组件化便于多主题布局；默认零 JS，特效按需加 | 需要 Node 构建（GitHub Actions 承担，对作者透明） | **采用** |
| VitePress / Hexo | 上手快，文档型站点成熟 | VitePress 主题定制受限、多套差异大的视觉风格要大量覆盖样式；Hexo 插件老旧、样式与交互特效难精细控制 | 不采用 |
| 自研 Node SSG + 原生 JS | 完全可控、依赖少 | 需手写 Markdown 渲染、图片处理、代码高亮、RSS、路由、开发热更新等，维护成本高 | 不采用 |

**客户端**：纯原生 TypeScript/CSS，无 UI 框架、无动画库。所有动效自己写（Canvas 2D + CSS 动画 + IntersectionObserver + Pointer 事件），体积小、可控。

**版本策略**：实现时使用 `npm install` 解析到的当前稳定版本并写入 `package.json`/lockfile，不手写猜测的版本号。

## 4. 信息架构与页面

顶部导航（所有页面共用）：Logo/站名、首页、文章、标签、关于；右侧主题控制区（3 个风格切换 + 亮/暗切换）。

| 路由 | 页面 | 内容 |
|------|------|------|
| `/` | 首页 | Hero（风格化名字、打字机轮播标语、头像、CTA）、数据统计（文章数/技术/随笔数、标签数，滚动计数动画）、最新文章卡片、标签云、页脚 |
| `/posts/` | 文章列表 | 实时搜索框（标题/摘要/标签）、类型筛选（全部/技术/随笔）、标签筛选、按年份分组时间线、卡片悬停 3D 倾斜 + 光泽 |
| `/posts/[slug]/` | 文章详情 | 顶部阅读进度条、标题/日期/阅读时长/标签/类型、右侧目录（滚动高亮，移动端折叠）、正文（完整 Markdown 样式）、图片点击放大 Lightbox、代码块复制按钮、上一篇/下一篇、返回顶部悬浮按钮 |
| `/tags/` | 标签总览 | 所有标签及文章数，字体大小按数量加权，点击进入标签页 |
| `/tags/[tag]/` | 标签文章列表 | 该标签下的文章卡片 |
| `/about/` | 关于 | 头像、简介、技能标签、GitHub 链接（全部来自 `site.ts`） |
| `/404.html` | 404 | 风格化 404，带返回首页按钮 |
| `/rss.xml`、`/sitemap-index.xml` | 订阅与站点地图 | @astrojs/rss、@astrojs/sitemap |

草稿文章（`draft: true`）在 `npm run build`（生产）中不生成页面也不出现在列表/RSS；开发模式可见。

## 5. 主题系统（核心）

### 5.1 数据模型

`<html>` 上两个属性：

- `data-persona`：`cyber` | `editorial` | `terminal`（默认 `cyber`）
- `data-mode`：`light` | `dark`（默认跟随 `prefers-color-scheme`）

- 持久化：`localStorage` 键 `didahzy.persona`、`didahzy.mode`（`'auto'` 时跟随系统并监听变化）。读写包在 try/catch 中（隐私模式可用）。
- 防闪烁：`<head>` 内联同步脚本在首帧绘制前设置上述属性。
- 切换过渡：支持 `document.startViewTransition` 时用圆形扩散/淡入过渡，否则 CSS 过渡；同时让全局 Canvas 背景与粒子按新主题重建。
- 切换控件：导航栏三段式风格选择器 + 太阳/月亮切换按钮；移动端收纳进菜单，保证可点。

### 5.2 三套风格气质与配色方向（具体色值在实现时定为 CSS 变量）

1. **赛博极光 `cyber`**
   - 暗：近黑蓝底 `#05060f`，极光渐变（青 `#00f0ff` / 品红 `#ff2bd6` / 紫 `#7b5cff`），毛玻璃卡片，霓虹描边与文字辉光，网格地平线，星空粒子 + 随鼠标拉出连线的星座网络，光标径向光晕。
   - 亮：珠光白 / 冰蓝底，柔和粉彩极光色块，彩色弥散阴影，玻璃卡片，浅色星尘粒子。
   - 字体：标题 Space Grotesk / Orbitron 风格，正文 Inter + 系统中文黑体，等宽 JetBrains Mono。
2. **文艺杂志 `editorial`**
   - 亮：暖纸色 `#f8f3ea`，墨色正文，酒红/赤陶点缀，衬线大标题（Playfair Display + 宋体），首字下沉，纸张颗粒纹理（SVG noise），细线分隔，大留白，漂浮尘埃粒子，滚动淡入与视差。
   - 暗：暖炭黑"夜读"模式，米色文字，哑金点缀，同一套衬线气质，微颗粒与漂浮光尘。
3. **极客终端 `terminal`**
   - 暗：纯黑底、荧光绿（辅琥珀）文字，代码雨 Canvas，CRT 扫描线与轻微闪烁，等宽字体全局，窗口标题栏（红黄绿圆点），终端提示符 `didahzy@github:~$`，标题故障抖动。
   - 亮："纸上终端"：浅米绿底、深绿墨色，扫描线减弱但保留，保证可读。

每套风格不仅换色：首页 Hero 布局装饰、背景 Canvas、卡片造型（霓虹玻璃 / 杂志纸卡 / 终端窗口）、标题动效、按钮样式都按风格区分；文章正文区域三套风格共用一套语义化排版结构，按风格切换字体/背景/引用/代码/表格配色，始终高可读。

### 5.3 设计令牌

`src/styles/tokens.css` 用 `[data-persona][data-mode]` 选择器定义语义变量：`--bg`、`--bg-elevated`、`--text`、`--text-muted`、`--accent`、`--accent-2`、`--border`、`--card-bg`、`--card-shadow`、`--radius`、`--font-display`、`--font-body`、`--font-mono`、`--glow` 等。组件只使用语义变量，禁止在组件里写死颜色。

## 6. 特效清单

所有动效遵守：`prefers-reduced-motion: reduce` 时关闭/简化；`document.hidden` 时暂停 Canvas；Canvas 适配 DPR 并限制粒子数；移动端降低粒子密度；不阻塞首屏。

- 全局背景 Canvas（每风格独立实现，单例跨页面复用/重建）：cyber 星空星座网络随鼠标互动 + CSS 极光；editorial 漂浮尘埃/柔光微粒 + 纸张颗粒叠加；terminal 数字/字符代码雨 + 扫描线。
- 光标光晕跟随（cyber、terminal 明显，editorial 为柔和光斑）。
- 页面切换过渡（Astro ClientRouter + View Transitions，淡入/滑动）；脚本在 `astro:page-load` 上重新初始化。
- 滚动显现：IntersectionObserver 交错淡入上移，卡片依次入场。
- 卡片 3D 倾斜 + 指针高光（tilt）；按钮扫光与磁吸微动。
- Hero 标题动效：逐字入场 + 流光渐变 / 终端字符乱码解码；标语打字机轮播。
- 统计数字滚动计数、标签云悬浮微动与跑马灯条。
- 文章页：顶部阅读进度条、目录滚动高亮（scroll spy）、代码块一键复制并显示"已复制"、图片点击 Lightbox 放大、返回顶部按钮、标题锚点悬停显示 `#`。
- 主题切换过渡动画；彩蛋：连续按 `↑↑↓↓←→←→ba` 触发一次全站庆祝彩带（轻量 Canvas 粒子，数秒后自动消失）。
- 导航栏滚动后收缩/毛玻璃化。

## 7. 内容模型与写作流程

### 7.1 目录结构

```
src/content/posts/<slug>/index.md      # 文章正文
src/content/posts/<slug>/<images...>   # 同目录图片，正文用 ![](./pic.png) 引用
```
无图片的文章也可以是单文件 `src/content/posts/<slug>.md`。

### 7.2 Frontmatter（zod 校验）

```yaml
---
title: 文章标题          # 必填
description: 一句话摘要   # 可选，缺省自动取正文前 120 字
date: 2026-12-22        # 必填
type: tech              # 可选，tech(默认，技术文章) | essay(随笔)
tags: [Android, 架构]    # 可选，默认 []
draft: false            # 可选，默认 false
---
```

阅读时长按中英文混合估算（中文 ~350 字/分钟，英文 ~200 词/分钟）。

### 7.3 新增文章脚本

- `npm run new "文章标题" [-- --type essay --tags 随笔,生活 --slug custom-slug]`
  - 用 `pinyin-pro` 把中文标题转成连字符 slug，前缀日期，如 `2026-12-22-wo-de-wen-zhang`；冲突时追加 `-2`。
  - 生成 `src/content/posts/<slug>/index.md`，带完整 frontmatter（标题自动转义、日期今天、type、tags、draft: false）与正文占位提示。
  - 输出文件路径。
- `npm run publish "提交说明（可选）"`：执行 `git add -A` → `git commit`（默认消息 `post: 新增/更新文章`）→ `git push`，推送后 GitHub Actions 自动部署。
- `npm run dev` 本地预览、`npm run build` 本地构建校验。
- README 用 3 步说明新增文章，并说明图片引用方式。

### 7.4 示例文章（种子内容）

仓库自带 3 篇示例文章，覆盖所有能力，作者可删可改：

1. 技术文章：含行内/块级公式、代码块、表格、有序/无序/任务列表、引用、相对路径 SVG 配图。
2. 技术文章或教程：含多级标题（测试目录）、图片放大、长代码块、嵌套列表。
3. 随笔（`type: essay`）：短散文 + 配图，展示杂志风排版。

示例插图用本地生成的 SVG（抽象渐变/示意图），无版权问题。

## 8. Markdown 渲染管线

- `remark-gfm`：表格、任务列表、删除线、自动链接。
- `remark-math` + `rehype-katex`：`$...$` 行内公式与 `$$...$$` 块级公式；全局引入 `katex/dist/katex.min.css`，字体由 Vite 打包到本地；公式溢出提供横向滚动。
- 代码高亮：Astro 内置 Shiki，采用亮/暗双主题（`github-light` / `github-dark` 或同级别主题），通过 CSS 变量按 `data-mode` 切换；顶部显示语言标签与复制按钮。
- 图片：相对路径由 Astro 处理优化；正文样式提供圆角、阴影、图注（`alt` 作为说明可悬停/展示）；点击打开 Lightbox；超大图自适应宽度。
- 表格：包裹横向滚动容器，样式随主题变化（斑马纹/悬停高亮）。
- 标题自动生成 `id` 锚点，用于目录与锚点链接。

## 9. 项目结构（规划）

```
astro.config.mjs              # site、integrations、markdown 插件、Shiki
src/
  content.config.ts           # posts 集合 schema
  data/site.ts                # 站点配置（标题、简介、社交链接、导航）
  content/posts/              # 文章
  layouts/BaseLayout.astro    # html 骨架、防闪烁脚本、背景 Canvas、导航、页脚
  components/                 # Header、ThemeSwitcher、BackgroundCanvas、PostCard、Toc、Lightbox、Footer 等
  pages/                      # index、posts/[...]、tags、about、404、rss.xml
  styles/                     # tokens.css（6 套主题变量）、global.css、markdown.css、persona 特效样式
  scripts/                    # effects（canvas、tilt、reveal、typewriter、lightbox、easter egg 等）
scripts/new-post.mjs          # 新建文章
scripts/publish.mjs           # 发布
scripts/verify-dist.mjs       # 构建产物冒烟校验
.github/workflows/deploy.yml  # GitHub Actions 构建 + 部署 Pages
public/                       # favicon 等静态资源
docs/superpowers/specs/       # 本设计文档
README.md
```

## 10. 部署与仓库初始化

**分两阶段（用户决定）**：

阶段一（本次实现范围）：本地 `git init`、设置仓库级提交身份（didahzy 的 GitHub noreply 邮箱）、完成站点代码与部署工作流文件、本地构建校验、提交到本地 `main`、启动本地预览服务给用户看。**不创建远程仓库、不 push、不开启 Pages。**

阶段二（用户预览确认后）：
1. 用 `didahzy` 账号 token 创建公开仓库 `didahzy/didahzy.github.io`；远程使用 SSH（`git@github.com:didahzy/didahzy.github.io.git`）。
2. 通过 GitHub API 开启 Pages，`build_type=workflow`。
3. 推送到 `main`，用 `gh run watch` 确认工作流成功，并检查 `https://didahzy.github.io` 可访问。

工作流细节（文件在阶段一就写好）：
- `.github/workflows/deploy.yml`：push `main` 或手动触发 → Node 22 → `npm ci` → `npm run build` → `actions/upload-pages-artifact` → `actions/deploy-pages`；权限 `contents: read, pages: write, id-token: write`，`concurrency` 防止并发部署。
- 站点根路径为 `/`，`astro.config.mjs` 设置 `site: 'https://didahzy.github.io'`。

## 11. 验证

- `npm run build` 无错误；`scripts/verify-dist.mjs` 检查：首页/文章列表/标签/关于/404/RSS/sitemap 文件存在；示例文章页面含 KaTeX 标记（`.katex`）、表格 `<table>`、代码高亮、图片 `<img>`；`dist` 中不含 `draft` 文章；`_astro` 下包含 KaTeX 字体。
- 静态检查构建产物中主题属性、内联防闪烁脚本存在。
- 用 `npm run dev` 或 `preview` 做浏览器实测（截图/自动化交互验证 6 套主题、筛选、搜索、Lightbox、公式渲染、移动端宽度）——**用户已同意在构建完成后启动本地预览服务并在本地预览中实测**；服务用完即停。若本机无可用无头浏览器，则以静态校验 + 本地预览服务（供用户查看）完成验证。
- 用户预览确认后，部署并验证线上 URL 返回 200 且内容正确。

## 12. 边界与已知风险

- 数学公式与普通 `$` 符号冲突：通过写作约定（金额等用 `\$` 转义）并在 README 说明。
- `startViewTransition` 仅现代浏览器支持，降级为普通过渡，不影响功能。
- 暗/亮初始无 JS 时默认按系统偏好由 CSS `@media (prefers-color-scheme)` 兜底。
- GitHub API 开启 Pages 失败时，提示用户在网页设置里切换 Source 为 GitHub Actions。
- 中文长标题的 slug 依赖 `pinyin-pro`，同音冲突时脚本追加数字后缀，不覆盖已有文件。
- 主题切换与 ClientRouter 的脚本重用：所有 DOM 副作用在 `astro:page-load` 里幂等初始化，事件监听用 `AbortController` 或标记位防止重复绑定。

## 13. 作者（实现者）决定的事项

- 采用 Astro 静态输出 + 原生 TS/CSS，不引入 UI 框架与动画库。
- 默认风格 `cyber`，默认颜色模式跟随系统。
- 视觉风格具体色值、字体搭配、Canvas 粒子参数由实现者在三套气质范围内定稿。
- 示例文章与插图内容自拟，README 中文书写。
- 仓库级 git 身份使用 GitHub noreply 邮箱（`325912274+didahzy@users.noreply.github.com`）。
