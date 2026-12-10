/* Заставка при запуске: картинка из index.html видна сразу, пока грузятся
   шрифты и картинки. Уходит, когда игра готова (splashReady зовёт start.js),
   но не раньше SPLASH_MIN; нажатие убирает её сразу, если игра уже готова.
   Дольше SPLASH_MAX не держится, даже если какая-то картинка не пришла. */
"use strict";

var SPLASH_MIN = 1800, SPLASH_MAX = 6000;     /* мс от открытия страницы */
var SPLASH = document.getElementById("splash"), splashOk = false;
function splashHide(){
  var el = SPLASH;
  if (!el) return;
  SPLASH = null;
  el.className = "gone";                       /* тает за полсекунды (page.css) */
  setTimeout(function(){ if (el.parentNode) el.parentNode.removeChild(el); }, 600);
}
function splashReady(){
  splashOk = true;
  setTimeout(splashHide, Math.max(0, SPLASH_MIN - performance.now()));
}
if (SPLASH){
  setTimeout(splashHide, Math.max(0, SPLASH_MAX - performance.now()));
  SPLASH.addEventListener("pointerdown", function(e){ e.preventDefault(); if (splashOk) splashHide(); });
}
