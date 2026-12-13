import catalogJson from '../data/catalog.json';
import partnerJson from '../data/partner.json';
import reviewsJson from '../data/reviews.json';
import videosJson from '../data/videos.json';
import type { Lang } from './i18n';

export interface LocalizedText {
  ru: string;
  kk: string;
}

export interface Category {
  id: string;
  name: LocalizedText;
  short: LocalizedText;
  cover: number;
  count: number;
}

export interface Product {
  id: number;
  slug: string;
  category: string;
  name: LocalizedText;
  price: number;
  image: string;
  description: LocalizedText | null;
  usage: LocalizedText | null;
  featured: boolean;
}

export interface Review {
  id: string;
  name: LocalizedText;
  product: string;
  text: LocalizedText;
}

export interface Video {
  id: string;
  title: LocalizedText;
  poster: string;
  src: string;
  featured?: boolean;
}

export interface PartnerPhoto {
  base: string;
  widths: number[];
  width: number;
  height: number;
  alt: LocalizedText;
}

export interface PartnerLocation {
  city: LocalizedText;
  employee: string;
  phone: string;
  phoneDigits: string;
  address: LocalizedText;
  hours: LocalizedText;
  lunch: LocalizedText;
  dayOff: LocalizedText;
}

export interface Partner {
  name: LocalizedText;
  shortName: LocalizedText;
  role: LocalizedText;
  city: LocalizedText;
  bio: LocalizedText;
  photo: PartnerPhoto;
  whatsapp: string;
  phoneDisplay: string;
  instagram: string;
  telegram: string;
  tiktok: string;
  email: string;
  referralUrl: string;
  officialSite: string;
  locations?: PartnerLocation[];
}

export interface ProductModalData {
  id: number;
  slug: string;
  name: string;
  names: { ru: string; kk: string };
  price: number;
  category: string;
  description: string;
  usage: string;
  image: string;
  image600: string;
  alt: string;
}

export const partner = partnerJson as unknown as Partner;

export const catalog = catalogJson as unknown as {
  updatedAt: string;
  priceNote: string;
  categories: Category[];
  products: Product[];
};

export const products = catalog.products;
export const categories = catalog.categories;

export const reviews = (reviewsJson.items as unknown as Review[]).map((review) => ({
  ...review,
}));

export const videos = videosJson.items as unknown as Video[];

export const featuredProducts = products.filter((product) => product.featured);

export function getCategory(id: string): Category | undefined {
  return categories.find((category) => category.id === id);
}

export function getProductCategoryName(product: Product, lang: Lang): string {
  return getCategory(product.category)?.name[lang] ?? '';
}

export function getProductBySlug(slug: string): Product | undefined {
  return products.find((product) => product.slug === slug);
}

export function productImage(id: number | string, width: 600 | 1200 = 600): string {
  return `/images/products/${id}-${width}.webp?v=2`;
}

export function productImageAvif(id: number | string, width: 600 | 1200 = 600): string {
  return `/images/products/${id}-${width}.avif?v=2`;
}

export function partnerImage(width: 400 | 800 = 800, format: 'webp' | 'avif' = 'webp'): string {
  return `${partner.photo.base}-${width}.${format}`;
}

export function relatedProducts(product: Product, limit = 4): Product[] {
  const sameCategory = products.filter(
    (candidate) => candidate.id !== product.id && candidate.category === product.category,
  );
  const rest = products.filter(
    (candidate) => candidate.id !== product.id && candidate.category !== product.category,
  );
  return [...sameCategory, ...rest].slice(0, limit);
}
