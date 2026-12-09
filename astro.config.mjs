import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

const site = (
  process.env.SITE_URL ||
  process.env.CF_PAGES_URL ||
  'https://saad-rahkat.pages.dev'
).replace(/\/$/, '');

export default defineConfig({
  site,
  trailingSlash: 'always',
  compressHTML: true,
  devToolbar: { enabled: false },
  integrations: [
    sitemap({
      filter: (page) => page !== `${site}/` && !page.endsWith('/404/'),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  build: {
    inlineStylesheets: 'always',
  },
});
