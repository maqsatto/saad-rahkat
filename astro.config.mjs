import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const vercelSite = vercelHost
  ? `https://${vercelHost.replace(/^https?:\/\//, '')}`
  : undefined;

const site = (
  process.env.SITE_URL ||
  vercelSite ||
  process.env.CF_PAGES_URL ||
  'https://saad-rahkat.vercel.app'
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
