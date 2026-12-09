import ru from '../data/translations/ru.json';
import kk from '../data/translations/kk.json';

export const languages = ['ru', 'kk'] as const;
export type Lang = (typeof languages)[number];

export type Dict = typeof ru;

export const translations: Record<Lang, Dict> = {
  ru,
  kk: kk as unknown as Dict,
};

export function isLang(value: string | undefined): value is Lang {
  return value === 'ru' || value === 'kk';
}

export function getLang(value: string | undefined): Lang {
  return value === 'kk' ? 'kk' : 'ru';
}

export function getT(lang: Lang): Dict {
  return translations[lang];
}

export function otherLang(lang: Lang): Lang {
  return lang === 'ru' ? 'kk' : 'ru';
}

export function fillTemplate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in vars ? String(vars[key]) : match,
  );
}

export function countLabel(
  count: number,
  lang: Lang,
  forms: { one: string; few: string; many: string },
): string {
  if (lang === 'kk') return forms.one;
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return forms.one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms.few;
  return forms.many;
}

export function formatPrice(amount: number, lang: Lang): string {
  const formatted = new Intl.NumberFormat(lang === 'kk' ? 'kk-KZ' : 'ru-KZ', {
    maximumFractionDigits: 0,
  })
    .format(amount)
    .replace(/,/g, '\u00A0');
  return `${formatted} ₸`;
}

export function waLink(number: string, text?: string): string {
  const digits = String(number).replace(/\D/g, '');
  if (!digits) return '#contact';
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${digits}${query}`;
}

export function instagramLink(username: string): string {
  return `https://www.instagram.com/${encodeURIComponent(username.replace(/^@/, ''))}/`;
}
