import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  loader: glob({
    base: './content',
    pattern: import.meta.env.DEV ? '{posts,drafts}/*/index.mdoc' : 'posts/*/index.mdoc',
    generateId: ({ entry }) => entry.replace(/\/index\.mdoc$/, ''),
  }),
  schema: z.object({
    title: z.string(), published: z.coerce.date(),
    updated: z.coerce.date().nullish(), tags: z.array(z.string()).default([]),
  }),
});
export const collections = { posts };
