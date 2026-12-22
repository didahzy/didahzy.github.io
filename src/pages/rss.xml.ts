import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
import { site } from '../data/site';
import { publishedPosts, summaryOf } from '../lib/utils';

export async function GET(context: APIContext) {
  const posts = publishedPosts(await getCollection('posts'));
  return rss({
    title: site.title,
    description: site.description || site.title,
    site: context.site ?? site.url,
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.date,
      description: summaryOf(post, 200),
      link: `/posts/${post.id}/`,
      categories: post.data.tags,
    })),
    customData: '<language>zh-CN</language>',
  });
}
