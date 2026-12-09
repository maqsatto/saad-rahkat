import type { Lang } from './i18n';

export function homePath(lang: Lang): string {
  return `/${lang}/`;
}

export function homeAnchor(lang: Lang, id: string): string {
  return `/${lang}/#${id}`;
}

export function alternatePath(pathname: string, lang: Lang): string {
  const parts = pathname.split('/').filter(Boolean);
  if (parts[0] === 'ru' || parts[0] === 'kk') {
    parts[0] = lang;
  } else {
    parts.unshift(lang);
  }
  return `/${parts.join('/')}/`;
}

export function absoluteUrl(path: string, site: URL | undefined): string {
  if (/^https?:\/\//.test(path)) return path;
  if (!site) return path;
  return new URL(path, site).toString();
}

export function canonicalPath(pathname: string): string {
  if (!pathname.endsWith('/')) return `${pathname}/`;
  return pathname;
}
