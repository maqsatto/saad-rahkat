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
"whatsapp": "77011932664",
"phoneDisplay": "+7 701 193 2664",
"instagram": "",
"referralUrl": ""
```

- `whatsapp` — **только цифры**, без `+`, пробелов и скобок. Сейчас указан реальный номер.
- `phoneDisplay` — как номер показывать на сайте.
- `instagram` — без `@`; сейчас пусто, ссылка не рендерится.
- `referralUrl` — персональная ссылка партнёра с `?ref=...`; сейчас пусто. Пока поле пустое, кнопка «Стать партнёром» ведёт в WhatsApp.
- `bio` и `role` — тексты на двух языках.
- `photo` — база пути к фото; замените `public/images/partner/partner-800.webp` и `partner-400.webp` (портрет 4:5). Исходник: `assets-src/partner-specialist-2.jpg`, затем `npm run optimize:images`.
- `locations` — дополнительные контакты по городам. Сейчас добавлен Актау: ответственный сотрудник, телефон, адрес, часы работы, обед и выходной.

> WhatsApp уже рабочий. Instagram и реферальная ссылка отсутствуют — при появлении добавьте в `partner.json`.

---

## Каталог, фото, цены

- Данные товаров: `src/data/catalog.json`. Цены — снимок каталога SAAD от **07.12.2026**; перед запуском сверьте с официальным каталогом.
- Порядок витрины: **Chlorella → Long Life → все чаи → остальные БАД → красота → дети → AiMe → дом → подарки**. Задаётся в `productOrder` в `scripts/build-catalog.mjs`.
- Фото товаров: `assets-src/products/{id}.jpg` → `npm run optimize:images` создаёт `public/images/products/{id}-{600,1200}.{avif,webp}` на белом фоне. На сайте белый убирается через `mix-blend-mode: multiply` на фоне страницы/панели. URL фото версионируются (`?v=2`), чтобы сбросить старый кэш.
- `scripts/build-catalog.mjs` — генератор `catalog.json` из `assets-src/reference.json` (категории, слаги, казахские названия, порядок витрины). **Если правите `catalog.json` вручную, не запускайте генератор** — он перезапишет файл.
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

или создайте `.env` по примеру `.env.example`. Если переменная не задана, на Vercel используется `VERCEL_PROJECT_PRODUCTION_URL`, иначе `https://saad-rahkat.vercel.app`.

---

## Деплой на Vercel

1. Импортируйте репозиторий `maqsatto/saad-rahkat` на [vercel.com/new](https://vercel.com/new).
2. Framework Preset: **Astro** (определится автоматически).
3. Build command: `npm run build`
4. Output directory: `dist`
5. Node.js: **22.23.4+**
6. Environment variable: `SITE_URL=https://ваш-домен` — только после привязки кастомного домена; на `*.vercel.app` можно не задавать.
7. `vercel.json` уже содержит редирект `/` → `/kk/` и security/cache headers.

После деплоя проверьте `https://домен/kk/`, `/ru/`, `/robots.txt`, `/sitemap-index.xml`.

Сайт также собирается на Cloudflare Pages (build `npm run build`, output `dist`); для Cloudflare уже лежат `public/_redirects` и `public/_headers`.

---

## Важно

- **WhatsApp** — реальный номер уже указан.
- **Instagram и реферальная ссылка** — отсутствуют; поля пустые. При появлении добавить в `src/data/partner.json`.
- **Отзывы и видео** взяты с референс-сайта по указанию заказчика. Перед публикацией получите согласие людей и проверьте формулировки; при необходимости замените файлы в `src/data/reviews.json`, `public/media/videos/` и `src/data/videos.json`.
- **Цены** взяты с референс-сайта; сверьте с официальным каталогом SAAD перед запуском.
- **БАД** не является лекарством; дисклеймеры уже есть в каталоге, карточке и подвале.
- Сайт — персональный сайт независимого партнёра, а не официальный сайт SAAD. Это указано в подвале.

---

## Что проверено

- `npm run check` — без ошибок типов и предупреждений.
- `npm run check:i18n` — ключи RU/KK совпадают, все описания и инструкции товаров переведены.
- `npm run build` — статическая сборка, маршруты `/`, `/kk/`, `/ru/`, `/404.html`.
- Lighthouse mobile: Accessibility 100, Best Practices 100, SEO 100. Performance 95 на чистом прогоне; локальные повторные прогоны на загруженной машине дают 84–90, финальную цифру перепроверить на Vercel.
- Desktop 1000px: hero, каталог, фильтры, карточка товара, корзина, переключение языка.
- Mobile 390×700: hero, каталог, фильтры, мобильное меню, корзина, карточка товара, отзывы (12), видео (10), партнёрская программа, контакты.
- Проверено: «Показать ещё», поиск, фильтры, добавление в корзину, переключение RU/KK с сохранением корзины.

Подробный список следующих шагов — в **[TASKS.md](./TASKS.md)**.
