/* Офлайн-режим. Service worker живёт только на http(s); при открытии файла
   напрямую (file://) его нет — игра просто работает без кэша. */
"use strict";

if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0){
  window.addEventListener("load", function(){
    navigator.serviceWorker.register("sw.js").catch(function(){});
  });
}
