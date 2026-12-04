// Собирает версию игры для публикации как Artifact.
// Artifact сам оборачивает файл в <!doctype><html><head><body>, поэтому
// отдаём только <title>, <style> и содержимое <body>.
// Других файлов рядом не будет: стили и скрипты вклеиваем в страницу,
// а манифест, иконки и service worker выкидываем.
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8").replace(/\r/g, "");

const src = read("index.html");

const css = [...src.matchAll(/<link rel="stylesheet" href="([\w./-]+)">/g)].map(m => read(m[1]));
if (!css.length) { console.error("не нашёл стили"); process.exit(1); }

const body = src.match(/<body>([\s\S]*?)<\/body>/);
if (!body) { console.error("не нашёл <body>"); process.exit(1); }

let inner = body[1];

// регистрация service worker — в артефакте sw.js рядом нет
const offline = '<script src="game/offline.js"></script>\n';
if (!inner.includes(offline)) {
  console.error("не нашёл подключение game/offline.js — проверьте вручную");
  process.exit(1);
}
inner = inner.replace(offline, "");

inner = inner.replace(/<script src="([\w./-]+)"><\/script>/g, (m, f) => "<script>\n" + read(f) + "</script>");
if (/<script src="(?!https:)/.test(inner)) { console.error("остался невклеенный скрипт"); process.exit(1); }

const out = "<title>Фруктовый кувшин</title>\n<style>\n" + css.join("\n") + "</style>\n" + inner.trim() + "\n";

// страховка: ничего лишнего не утекло
for (const bad of ["<!doctype", "<html", "<head", "<body", "manifest.webmanifest", "serviceWorker"]) {
  if (out.toLowerCase().includes(bad.toLowerCase())) {
    console.error("в результате осталось лишнее: " + bad);
    process.exit(1);
  }
}

const dest = process.argv[2];
fs.writeFileSync(dest, out, "utf8");
console.log("готово: " + dest);
console.log("  размер: " + Math.round(out.length / 1024) + " КБ (лимит артефакта 16 МБ)");
console.log("  внешних загрузок: " + (out.match(/https?:\/\/[^"'\s)]+/g) || []).length);
