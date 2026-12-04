/* Сохранение в браузере: рекорд и последние партии. Функции storeGet и storeSet
   зовёт и «Путешествие».

   localStorage доступен не всегда: в data:-URL он запрещён совсем, в file://
   и приватных окнах — как повезёт. Прячем это за две функции и один флаг,
   чтобы игра не падала, а игрок понимал, сохранятся его результаты или нет. */
"use strict";

function storeGet(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
function storeSet(k, v){ try { localStorage.setItem(k, v); return true; } catch(e){ return false; } }
var STORAGE_OK = storeSet("__fj_probe", "1");
if (STORAGE_OK) { try { localStorage.removeItem("__fj_probe"); } catch(e){} }

var BEST_KEY = "fruitJugBest";
var best = parseInt(storeGet(BEST_KEY) || "0", 10) || 0;

var HIST_KEY = "fruitJugHistory";
var HIST_MAX = 10;
var hist = [];
try {
  var raw = storeGet(HIST_KEY);
  hist = raw ? JSON.parse(raw) : [];
  if (!Array.isArray(hist)) hist = [];
} catch(e){ hist = []; }

function pushHistory(){
  hist.unshift({ s:S.score, d:S.cocktails, c:S.crates, n:S.drops, t:Date.now() });
  if (hist.length > HIST_MAX) hist.length = HIST_MAX;
  storeSet(HIST_KEY, JSON.stringify(hist));
}
