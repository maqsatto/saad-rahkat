# SAAD — сайт партнёра Рахат Кошербаевой

Премиальный одностраничный сайт независимого партнёра SAAD: каталог с поиском и фильтрами, карточки товаров в модальном окне, корзина в `localStorage`, заказ в WhatsApp, отзывы, видео, партнёрская программа и FAQ.

**Стек:** Astro 7 (SSG), TypeScript, Tailwind CSS 4, vanilla TS. Без React, бэкенда и базы данных.

**Языки:** казахский — основной (`/kk/`), русский доступен по переключателю (`/ru/`).

---

## Быстрый старт

Требуется **Node.js >= 22.23.4**.

```bash
git clone https://github.com/maqsatto/saad-rahkat.git
cd saad-rahkat
npm install
npm run dev
```

Сайт: `http://localhost:4321/kk/`

### Скрипты

| Команда | Что делает |
|---|---|
| `npm run dev` | локальная разработка |
| `npm run build` | production-сборка в `dist/` |
| `npm run preview` | просмотр production-сборки |
| `npm run check` | проверка типов Astro/TypeScript |
| `npm run check:i18n` | сверка ключей RU/KK и переводов каталога |
| `npm run optimize:images` | пересборка WebP/AVIF из `assets-src/` |

---

## Структура

```
src/
  data/
    partner.json          # имя, фото, био, контакты, реферальная ссылка
    catalog.json          # 61 товар, категории, цены, RU/KK
    reviews.json          # отзывы (демо)
    videos.json           # видео (демо)
    translations/         # все тексты интерфейса ru.json / kk.json
  components/             # секции и UI
  layouts/Base.astro      # SEO, шрифты, dialogs, общий каркас
  pages/[lang]/index.astro# единственная страница сайта
  scripts/main.ts         # корзина, поиск, фильтры, модалки, меню
  styles/global.css
public/
  images/products/        # 600/1200 + AVIF/WebP
  images/partner/         # фото партнёра 400/800
  media/videos/           # 6 видео + постеры
  fonts/                  # локальные Manrope / Lora
assets-src/               # исходники для скриптов, не нужны в runtime
scripts/
  build-catalog.mjs       # генерация catalog.json из reference.json
  optimize-images.mjs     # оптимизация фото и видео-постеров
  check-i18n.mjs
```

---

## Как изменить данные партнёра

Всё личное — в **`src/data/partner.json`**:

```json
"name": { "ru": "Рахат Кошербаева", "kk": "Рахат Кошербаева" },
"whatsapp": "77000000000",
"phoneDisplay": "+7 700 000 00 00",
"instagram": "",
"referralUrl": "https://saadbeauty.com/authentication/register"
```

- `whatsapp` — **только цифры**, без `+`, пробелов и скобок.
- `phoneDisplay` — как номер показывать на сайте.
- `instagram` — без `@`; если пусто, ссылка не рендерится.
- `referralUrl` — персональная ссылка партнёра с `?ref=...` (сейчас стоит общая регистрация SAAD, без зачёта партнёру).
- `bio` и `role` — тексты на двух языках.
- `photo` — база пути к фото; замените `public/images/partner/partner-800.webp` и `partner-400.webp` (портрет 4:5). Исходник: `assets-src/partner-specialist-2.jpg`, затем `npm run optimize:images`.

> Контакты в репозитории — **placeholders**. Перед публикацией обязательно заменить номер, Instagram и реферальную ссылку.

---

## Каталог, фото, цены

- Данные товаров: `src/data/catalog.json`. Цены — снимок каталога SAAD от **07.12.2026**; перед запуском сверьте с официальным каталогом.
- Фото товаров: `assets-src/products/{id}.jpg` → `npm run optimize:images` создаёт `public/images/products/{id}-{600,1200}.{avif,webp}`.
- `scripts/build-catalog.mjs` — генератор `catalog.json` из `assets-src/reference.json` (категории, слаги, казахские названия). **Если правите `catalog.json` вручную, не запускайте генератор** — он перезапишет файл.
- Новый товар: добавьте его в `catalog.json`, положите фото `{id}.jpg` в `assets-src/products/`, запустите `npm run optimize:images`.
- После правок каталога: `npm run check:i18n`.

---

## Языки

- `/kk/` — основной казахский сайт, `/ru/` — русская версия.
- Все строки интерфейса: `src/data/translations/kk.json` и `ru.json`.
- Названия, описания и применение товаров — внутри `catalog.json` в полях `name`, `description`, `usage` (`ru` / `kk`).
- Проверка полноты: `npm run check:i18n`.
- Если нужен **только казахский**: уберите `ru` из `getStaticPaths` в `src/pages/[lang]/index.astro`, скройте `<LangSwitch>` в `Header`, удалите `ru` из `src/lib/i18n.ts`. Тексты можно оставить.

---

## Производительность и SEO

- Локальные шрифты, preload, `font-display: swap`.
- Изображения: AVIF + WebP, responsive `srcset`, `loading="lazy"` кроме hero.
- Минимум JS: только корзина/фильтры/модалки/меню.
- Canonical, hreflang `ru-KZ` / `kk-KZ`, Open Graph, Twitter Card.
- `sitemap-index.xml` и `robots.txt` генерируются на билде.
- Перед production-сборкой задайте публичный адрес:

```bash
SITE_URL=https://your-domain.kz npm run build
```

или создайте `.env` по примеру `.env.example`. Если переменная не задана, на Cloudflare Pages используется `CF_PAGES_URL`, иначе `https://saad-rahkat.pages.dev`.

---

## Деплой на Cloudflare Pages

1. Подключите репозиторий `maqsatto/saad-rahkat`.
2. Build command: `npm run build`
3. Build output directory: `dist`
4. Node version: **22.23.4+**
5. Environment variable: `SITE_URL=https://ваш-домен` (после привязки домена).
6. `public/_redirects` отправляет `/` на `/kk/`; `public/_headers` задаёт кэш и security headers.

После деплоя проверьте `https://домен/kk/`, `/ru/`, `/robots.txt`, `/sitemap-index.xml`.

---

## Важно

- **Контакты** — placeholders, заменить.
- **Отзывы и видео** взяты из референс-проекта как демо-контент. Перед публикацией получите согласие людей и проверьте формулировки; при необходимости замените файлы в `src/data/reviews.json`, `public/media/videos/` и `src/data/videos.json`.
- **Цены** могут меняться; на сайте есть дисклеймер, актуальную стоимость партнёр подтверждает в WhatsApp.
- **БАД** не является лекарством; дисклеймеры уже есть в каталоге, карточке и подвале.
- Сайт — персональный сайт независимого партнёра, а не официальный сайт SAAD. Это указано в подвале.

---

## Что проверено

- `npm run check` — без ошибок типов и предупреждений.
- `npm run check:i18n` — ключи RU/KK совпадают, все описания и инструкции товаров переведены.
- `npm run build` — статическая сборка, маршруты `/`, `/kk/`, `/ru/`, `/404.html`.
- Lighthouse mobile (Chrome, throttling): **Performance 95, Accessibility 100, Best Practices 100, SEO 100**, LCP ~1.1s, CLS 0.
- Desktop 1000px: hero, каталог, фильтры, карточка товара, корзина, переключение языка.
- Mobile 390×700: hero, каталог, фильтры, мобильное меню, корзина, карточка товара, отзывы, партнёрская программа, контакты.
- Проверено: «Показать ещё», поиск, фильтры, добавление в корзину, переключение RU/KK с сохранением корзины.

Подробный список следующих шагов — в **[TASKS.md](./TASKS.md)**.
