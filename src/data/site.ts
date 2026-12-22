/**
 * 站点全局配置 —— 想改名字、简介、头像、链接，改这里就够了。
 */
export const site = {
  /** 站点标题 / 作者署名 */
  title: 'didahzy',
  author: 'didahzy',
  /** 首页打字机轮播的标语；为空时不显示 */
  taglines: [] as string[],
  /** 站点简介（首页 + meta description）；为空时不显示 */
  description: '',
  /** 关于页的自我介绍（每段一项）；为空时不显示 */
  bio: [] as string[],
  /** 头像（放在 public/ 目录下） */
  avatar: '/avatar.png',
  /** 站点地址 */
  url: 'https://didahzy.github.io',
  /** 社交链接 */
  github: 'https://github.com/didahzy',
  rss: '/rss.xml',
  /** 关于页「常驻领域」标签，填你自己真实关注的领域；为空时不显示该板块 */
  skills: [] as string[],
  /** 导航 */
  nav: [
    { href: '/', label: '首页', code: '~' },
    { href: '/posts/', label: '文章', code: 'posts' },
    { href: '/tags/', label: '标签', code: 'tags' },
    { href: '/about/', label: '关于', code: 'about' },
  ],
} as const;

export type Persona = 'cyber' | 'editorial' | 'terminal';
export type ColorMode = 'light' | 'dark';
