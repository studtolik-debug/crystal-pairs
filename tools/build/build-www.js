// Собирает папку www/ для Capacitor из файлов игры.
// index.html в корне остаётся единственным источником правды —
// www/ каждый раз пересобирается, чтобы копии не разъезжались.
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..", "..");

const FILES = [
  "index.html",
  "journey/levels.js",
  "journey/daily.js",
  "journey/wallet.js",
  "journey/rules.js",
  "journey/art.js",
  "journey/ui.js",
  "sw.js",
  "manifest.webmanifest",
  "images/icons/icon-192.png",
  "images/icons/icon-512.png",
  "images/icons/icon-maskable-512.png",
  "images/fruits/cherry.png",
  "images/fruits/strawberry.png",
  "images/fruits/lime.png",
  "images/fruits/orange.png",
  "images/fruits/dragon.png",
  "images/fruits/pineapple.png",
  "images/fruits/watermelon.png",
  "images/backgrounds/sunset-bar.jpg",
  "images/jug/jug-back.png",
  "images/jug/jug-front.png"
];

const out = path.join(ROOT, "www");
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

let missing = 0;
for (const f of FILES) {
  const src = path.join(ROOT, f);
  if (!fs.existsSync(src)) { console.error("НЕТ ФАЙЛА: " + f); missing++; continue; }
  fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true });
  fs.copyFileSync(src, path.join(out, f));
  console.log("  + " + f + "  (" + fs.statSync(src).size + " байт)");
}
if (missing) { console.error("Не хватает файлов: " + missing); process.exit(1); }
console.log("www/ собрана: " + FILES.length + " файлов");
