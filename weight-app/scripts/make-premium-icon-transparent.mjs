/**
 * premium アイコンの白・近白色を透過
 *
 *   npm run premium-icon
 */
import sharp from "sharp";
import { existsSync, writeFileSync, renameSync, unlinkSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const defaultSource = resolve(root, "public/rebody-premium-icon.source.png");
const defaultOutput = resolve(root, "public/rebody-premium-icon.png");

const inputPath =
  process.argv[2] ||
  (existsSync(defaultSource) ? defaultSource : defaultOutput);
const finalPath = process.argv[3] || defaultOutput;

/** 背景とみなす明るさ（フラッドフィル用） */
const FLOOD_THRESHOLD = 228;
/** 残った純白〜ごく薄いグレーも透過 */
const FLAT_WHITE = 242;

function isFloodWhite(r, g, b) {
  return r >= FLOOD_THRESHOLD && g >= FLOOD_THRESHOLD && b >= FLOOD_THRESHOLD;
}

function isFlatWhite(r, g, b, a) {
  if (a < 10) return false;
  const avg = (r + g + b) / 3;
  const spread = Math.max(r, g, b) - Math.min(r, g, b);
  return avg >= FLAT_WHITE && spread <= 18;
}

const image = sharp(inputPath);
const { data, info } = await image.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height, channels } = info;
const pixels = new Uint8Array(data);
const visited = new Uint8Array(width * height);
const queue = [];

function idx(x, y) {
  return y * width + x;
}

function pushIfWhite(x, y) {
  if (x < 0 || y < 0 || x >= width || y >= height) return;
  const i = idx(x, y);
  if (visited[i]) return;
  const o = i * channels;
  if (!isFloodWhite(pixels[o], pixels[o + 1], pixels[o + 2])) return;
  visited[i] = 1;
  queue.push(i);
}

for (let x = 0; x < width; x++) {
  pushIfWhite(x, 0);
  pushIfWhite(x, height - 1);
}
for (let y = 0; y < height; y++) {
  pushIfWhite(0, y);
  pushIfWhite(width - 1, y);
}

while (queue.length > 0) {
  const i = queue.pop();
  const x = i % width;
  const y = (i - x) / width;
  pushIfWhite(x - 1, y);
  pushIfWhite(x + 1, y);
  pushIfWhite(x, y - 1);
  pushIfWhite(x, y + 1);
}

let floodCount = 0;
let flatCount = 0;

for (let i = 0; i < width * height; i++) {
  const o = i * channels;
  const r = pixels[o];
  const g = pixels[o + 1];
  const b = pixels[o + 2];
  const a = pixels[o + 3];

  if (visited[i] || isFlatWhite(r, g, b, a)) {
    pixels[o + 3] = 0;
    if (visited[i]) floodCount++;
    else flatCount++;
  }
}

const tmpPath = finalPath + ".tmp.png";
const out = await sharp(pixels, { raw: { width, height, channels } })
  .png({ compressionLevel: 9, adaptiveFiltering: true })
  .toBuffer();
writeFileSync(tmpPath, out);
try {
  unlinkSync(finalPath);
} catch {
  /* noop */
}
renameSync(tmpPath, finalPath);
console.log(`入力: ${inputPath}`);
console.log(`出力: ${finalPath}`);
console.log(`透過: エッジ連結 ${floodCount} + 残白 ${flatCount} ピクセル`);
