import './scripts/protect-drafts.mjs';
import { mergeConfig } from 'astro/config';
import react from '@astrojs/react';
import keystatic from '@keystatic/astro';
import site from './astro.config.mjs';

export default mergeConfig(site, {
  cacheDir: './node_modules/.astro-studio',
  integrations: [react(), keystatic()],
});
