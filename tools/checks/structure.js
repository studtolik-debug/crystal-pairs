// Проверяет, что файлы лежат по правилам из AGENTS.md, раздел «Где что лежит».
// Карта папок берётся прямо оттуда, второго списка нет.
//
//   npm run check
const fs = require("fs"), path = require("path");
const { execFileSync, spawnSync } = require("child_process");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8").replace(/\r/g, "");

const errors = [];
const bad = (what, fix) => errors.push("  ✗ " + what + "\n      " + fix);

// файлы проекта: те, что в git, и новые, которые git не пропускает мимо.
// Имена — как их видит git: сайт, в отличие от Windows, различает регистр.
// .claude/ — личные настройки приложения Claude, к проекту не относятся
const files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: ROOT, encoding: "utf8" })
  .split("\0").filter(f => f && !f.startsWith(".claude/") && fs.existsSync(path.join(ROOT, f)));
const has = new Set(files);

// ---------- карта из AGENTS.md ----------
const block = read("AGENTS.md").match(/## Где что лежит\n+```\n([\s\S]*?)\n```/);
if (!block) { console.error("в AGENTS.md нет карты под заголовком «Где что лежит»"); process.exit(1); }
const map = [], open = [];
for (const line of block[1].split("\n")) {
  const [, indent, name] = line.match(/^( *)(\S+)/);
  open.length = indent.length/2;
  const full = open.join("") + name;
  if (name.endsWith("/")) open.push(name);
  map.push(full);
}
const onMap = new Set(map);
// папка, внутри которой карта называет подпапки: сами файлы лежат в подпапках
const parents = new Set(map.filter(d => d.endsWith("/") && map.some(x => x !== d && x.startsWith(d))));

for (const f of files) {
  if (f.startsWith("native/android/")) continue;          // пути внутри задаёт Android
  const dir = f.slice(0, f.lastIndexOf("/") + 1);
  if (onMap.has(f) || (dir && onMap.has(dir) && !parents.has(dir))) continue;
  if (!dir) bad(f + " лежит в корне, а на карте его нет", "переложить в папку по теме или внести в карту в AGENTS.md");
  else if (parents.has(dir)) bad(f + " лежит прямо в " + dir, "переложить в подпапку по теме");
  else bad("папки " + dir + " нет на карте (" + f + ")", "внести папку в карту в AGENTS.md или переложить файл");
}
const absent = map.filter(m => !has.has(m) && !(m.endsWith("/") && files.some(f => f.startsWith(m))));
// То, что создаётся само и не хранится в git, отсутствовать может. Спрашиваем про
// файл внутри папки: путь со слешем на конце git под Windows считает скрытым всегда
const probe = m => m.endsWith("/") ? m + "x" : m;
const ignored = spawnSync("git", ["check-ignore", "--stdin"], { cwd: ROOT, encoding: "utf8", input: absent.map(probe).join("\n") }).stdout.split("\n");
for (const m of absent) if (!ignored.includes(probe(m))) bad("на карте есть " + m + ", а в проекте нет", "убрать строку из карты в AGENTS.md");

// ---------- имена ----------
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*(\.[a-z0-9]+)*$/, COPY = /(^|-)(old|new|copy|final|backup|bak|tmp|temp|v\d+)$/;
for (const f of files) {
  if (f.startsWith("native/android/") || /^(\.gitignore|[A-Z]+\.md)$/.test(f)) continue;
  if (!f.split("/").every(p => KEBAB.test(p))) bad("имя не по правилам: " + f, "английский, строчные буквы, слова через дефис");
  else if (COPY.test(path.posix.basename(f).split(".")[0])) bad("похоже на копию: " + f, "оставить один файл, прежние версии хранит git");
}

// ---------- файлы игры ----------
// всё в папках, кроме документов, инструментов и нативной части, видит игрок
const game = files.filter(f => f.includes("/") && !/^(docs|tools|native)\//.test(f));
const ASSETS = new Function("self", read("sw.js") + "\nreturn ASSETS;")({ addEventListener() {} })
  .filter(f => f !== "./").map(f => f.replace(/^\.\//, ""));
for (const f of game) if (!ASSETS.includes(f)) bad(f + " нет в ASSETS", "внести в sw.js и поднять там CACHE");
for (const f of ASSETS) if (!has.has(f)) bad("в ASSETS есть " + f + ", а файла с таким именем нет", "исправить sw.js: без сети игра не установится целиком");

const code = ["index.html", "manifest.webmanifest", ...game].filter(f => /\.(html|js|css|webmanifest)$/.test(f)).map(f => [f, read(f)]);
const REF = /(?:["']|url\()(?:\.\/)?((?:[\w-]+\/)+[\w.-]+\.(?:js|css|png|jpe?g|webp|svg|mp3|ogg|wav|woff2?))["')]/g;
for (const [f, text] of code)
  for (const [, ref] of text.matchAll(REF)) {
    if (/^(docs|tools|native)\//.test(ref)) bad(f + " зависит от " + ref, "игра не должна зависеть от инструментов и документов");
    else if (!has.has(ref)) bad(f + " ссылается на " + ref + ", а файла с таким именем нет", "исправить путь, регистр букв тоже важен");
  }
for (const f of game) {
  // путь к картинке код может собирать из частей, поэтому ищем только имя
  const name = /\.(js|css)$/.test(f) ? f : path.posix.basename(f).split(".")[0];
  if (!code.some(([c, text]) => c !== f && text.includes(name))) bad(f + " нигде в игре не используется", "удалить файл и строку в sw.js");
}

if (errors.length) {
  console.error("Структура нарушена, замечаний: " + errors.length + "\n" + errors.join("\n") + "\nПравила — в AGENTS.md, раздел «Где что лежит».");
  process.exit(1);
}
console.log("структура в порядке: " + files.length + " файлов, из них в игре " + (ASSETS.length + 1));
