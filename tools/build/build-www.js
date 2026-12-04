// Собирает папку www/ для Capacitor из файлов игры.
// index.html в корне остаётся единственным источником правды —
// www/ каждый раз пересобирается, чтобы копии не разъезжались.
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..", "..");

// список файлов один на всех — ASSETS в sw.js
const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
const ASSETS = new Function("self", sw + "\nreturn ASSETS;")({ addEventListener() {} });
const FILES = ["sw.js", ...ASSETS.filter(f => f !== "./").map(f => f.replace(/^\.\//, ""))];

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
