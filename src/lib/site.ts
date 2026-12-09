import { getCollection, type CollectionEntry } from 'astro:content';

export const href = (path = '') => import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + path.replace(/^\//, '');
export const dateLabel = (date: Date) => date.toISOString().slice(0, 10);
export const isDraft = (post: CollectionEntry<'posts'>) => post.id.startsWith('drafts/');
export const postPath = (post: CollectionEntry<'posts'>) => post.id.replace(/^posts\//, '');
export async function allPosts() {
  const posts = await getCollection('posts', post => import.meta.env.DEV || !isDraft(post));
  return posts.sort((a, b) => b.data.published.getTime() - a.data.published.getTime() || a.id.localeCompare(b.id));
}
