/* Шрифты игры: Stick — для названия на вывеске, Pangolin — для всего остального.
   Файлы в fonts/ урезаны до русских и латинских букв. Лицензии (OFL) лежат
   рядом: fonts/stick-ofl.txt и fonts/pangolin-ofl.txt. */
"use strict";

/* за шрифтом — запасные: если файл не загрузился, текст всё равно будет */
var UI_FONT = "Pangolin, \"Trebuchet MS\", system-ui, sans-serif";
var TITLE_FONT = "Stick, " + UI_FONT;

var FONT_FILES = [
  ["Stick", "fonts/stick.woff2"],
  ["Pangolin", "fonts/pangolin.woff2"]
];
/* Дольше не ждём: без сети игра откроется с запасным шрифтом. */
var FONT_WAIT = 1500;

/* Запуск ждёт шрифты: надпись «+N» на ящике и стрелки лестницы рисуются
   один раз и запоминаются картинкой, а канва сама шрифты не догружает. */
function whenFontsReady(go){
  var started = false;
  function start(){ if (!started){ started = true; go(); } }
  if (!window.FontFace || !document.fonts) return start();
  setTimeout(start, FONT_WAIT);
  Promise.all(FONT_FILES.map(function(f){
    var face = new FontFace(f[0], "url(" + f[1] + ") format(\"woff2\")");
    document.fonts.add(face);
    return face.load();
  })).then(start, start);
}
