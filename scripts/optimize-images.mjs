import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'assets-src');
const PUBLIC = path.join(ROOT, 'public');

const WHITE = { r: 255, g: 255, b: 255, alpha: 1 };
const FOREST = { r: 19, g: 37, b: 28, alpha: 1 };

async function ensure(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function writeVariants(pipeline, basePath, widths, formatOptions = {}) {
  for (const width of widths) {
    const resized = pipeline.clone().resize({ width, withoutEnlargement: false });
    await resized
      .avif({ quality: formatOptions.avifQuality ?? 58, effort: 6 })
      .toFile(`${basePath}-${width}.avif`);
    await resized
      .webp({ quality: formatOptions.webpQuality ?? 82, effort: 5 })
      .toFile(`${basePath}-${width}.webp`);
  }
}

async function productImage(id) {
  const input = path.join(SRC, 'products', `${id}.jpg`);
  const meta = await sharp(input).metadata();

  // Trim the white studio background, then center the product on a clean white square.
  // The site removes the white with mix-blend-mode: multiply over the cream background.
  let trimmedBuffer;
  try {
    trimmedBuffer = await sharp(input)
      .rotate()
      .trim({ background: '#ffffff', threshold: 18 })
      .toBuffer();
    const trimmedMeta = await sharp(trimmedBuffer).metadata();
    if (!trimmedMeta.width || !trimmedMeta.height) throw new Error('empty trim');
  } catch {
    trimmedBuffer = await fs.readFile(input);
  }

  const inner = await sharp(trimmedBuffer)
    .resize({
      width: 1030,
      height: 1030,
      fit: 'inside',
      withoutEnlargement: false,
    })
    .toBuffer();

  const canvas = await sharp({
    create: { width: 1200, height: 1200, channels: 3, background: WHITE },
  })
    .composite([{ input: inner, gravity: 'center' }])
    .png()
    .toBuffer();

  const base = path.join(PUBLIC, 'images', 'products', String(id));
  await writeVariants(sharp(canvas), base, [600, 1200], {
    avifQuality: 60,
    webpQuality: 84,
  });

  return { id, sourceWidth: meta.width, sourceHeight: meta.height };
}

async function heroImages() {
  await ensure(path.join(PUBLIC, 'images', 'hero'));

  const partner = path.join(SRC, 'partner-specialist-2.jpg');
  await writeVariants(
    sharp(partner).resize(800, 1000, { fit: 'cover', position: 'centre' }),
    path.join(PUBLIC, 'images', 'partner', 'partner'),
    [400, 800],
    { avifQuality: 62, webpQuality: 84 },
  );

  const about = path.join(SRC, 'hero', 'about_us.jpg');
  await writeVariants(
    sharp(about),
    path.join(PUBLIC, 'images', 'hero', 'tea-garden'),
    [900, 1600],
    { avifQuality: 58, webpQuality: 82 },
  );
}

async function videos() {
  await ensure(path.join(PUBLIC, 'media', 'videos'));
  const ids = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'r9', 'r10'];
  for (const id of ids) {
    await sharp(path.join(SRC, 'video', `${id}.jpg`))
      .resize(720, 1280, { fit: 'cover' })
      .webp({ quality: 80 })
      .toFile(path.join(PUBLIC, 'media', 'videos', `${id}.webp`));
    await fs.copyFile(
      path.join(SRC, 'video', `${id}.mp4`),
      path.join(PUBLIC, 'media', 'videos', `${id}.mp4`),
    );
  }
}

function sizedLogo(logoSvg, width, height) {
  return logoSvg
    .replace(/width="\d+"/, `width="${width}"`)
    .replace(/height="\d+"/, `height="${height}"`);
}

async function logoAssets() {
  const logoSvg = await fs.readFile(path.join(SRC, 'saad-logo.svg'), 'utf8');
  await fs.writeFile(path.join(PUBLIC, 'favicon.svg'), logoSvg);

  const appleIcon = await sharp({
    create: { width: 180, height: 180, channels: 4, background: FOREST },
  })
    .composite([
      {
        input: Buffer.from(sizedLogo(logoSvg, 96, 108)),
        gravity: 'center',
      },
    ])
    .png()
    .toBuffer();
  await fs.writeFile(path.join(PUBLIC, 'apple-touch-icon.png'), appleIcon);

  // Open Graph card вЂ” official tea garden photo, forest veil, brand mark.
  const ogBase = await sharp(path.join(SRC, 'hero', 'about_us.jpg'))
    .resize(1200, 630, { fit: 'cover', position: 'center' })
    .composite([
      {
        input: Buffer.from(
          '<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">' +
            '<defs><linearGradient id="v" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0" stop-color="#13251C" stop-opacity="0.9"/>' +
            '<stop offset="0.65" stop-color="#13251C" stop-opacity="0.55"/>' +
            '<stop offset="1" stop-color="#13251C" stop-opacity="0.25"/>' +
            '</linearGradient></defs>' +
            '<rect width="1200" height="630" fill="url(#v)"/>' +
            '<text x="80" y="470" font-family="Georgia, serif" font-size="84" fill="#F7F3EB">SAAD</text>' +
            '<text x="82" y="520" font-family="Arial, sans-serif" font-size="20" letter-spacing="6" fill="#C4A574">BOTANICAL WELLNESS В· KAZAKHSTAN</text>' +
            '</svg>',
        ),
        top: 0,
        left: 0,
      },
    ])
    .jpeg({ quality: 88, mozjpeg: true })
    .toBuffer();
  const ogLogo = await sharp(Buffer.from(sizedLogo(logoSvg, 78, 88)))
    .png()
    .toBuffer();
  const og = await sharp(ogBase)
    .composite([{ input: ogLogo, top: 70, left: 80 }])
    .jpeg({ quality: 88, mozjpeg: true })
    .toFile(path.join(PUBLIC, 'og-image.jpg'));

  console.log('og-image', og.width, og.height);
}

async function contactSheet(productIds) {
  const cell = 190;
  const cols = 8;
  const rows = Math.ceil(productIds.length / cols);
  const composites = [];
  for (let i = 0; i < productIds.length; i += 1) {
    const id = productIds[i];
    const img = await sharp(path.join(PUBLIC, 'images', 'products', `${id}-600.webp`))
      .resize(cell, cell)
      .toBuffer();
    composites.push({
      input: img,
      left: (i % cols) * cell,
      top: Math.floor(i / cols) * cell,
    });
  }
  await sharp({
    create: { width: cols * cell, height: rows * cell, channels: 3, background: '#ffffff' },
  })
    .composite(composites)
    .jpeg({ quality: 80 })
    .toFile(path.join(SRC, 'contact-sheet.jpg'));
}

async function main() {
  await ensure(path.join(PUBLIC, 'images', 'products'));
  await ensure(path.join(PUBLIC, 'images', 'partner'));
  await ensure(path.join(PUBLIC, 'images', 'hero'));

  const catalog = JSON.parse(
    await fs.readFile(path.join(ROOT, 'src', 'data', 'catalog.json'), 'utf8'),
  );
  const ids = catalog.products.map((p) => p.id);

  for (const id of ids) {
    await productImage(id);
    process.stdout.write(`${id} `);
  }
  console.log('\nproducts done');

  await heroImages();
  await videos();
  await logoAssets();
  await contactSheet(ids);
  console.log('all images optimized');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

