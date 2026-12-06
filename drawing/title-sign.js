/* Вывеска меню: доска-картинка с названием игры, вырезанным ножом.
   Буквы утоплены в дерево: в бороздке то же дерево, только темнее, от верхнего
   края бороздки падает тень, а нижний край ловит свет. Слоёв много, поэтому
   вывеска печётся в картинку один раз. */
"use strict";

var TITLE_W = 380;                        /* ширина вывески в игровых единицах */
var TITLE_SIZE = 38;                      /* размер букв, если строки помещаются */
var TITLE_ROOM = 0.78;                    /* сколько ширины доски можно занять: по бокам верёвка и самоцветы */
/* строки названия: текст, базовая линия от середины доски, цвет, пока нет картинки */
var TITLE_LINES = [["Фруктовый", -8, "#ffe9a8"], ["кувшин", 36, "#ffb3c8"]];
var TITLE_SIGN = null;

/* Вывеска с серединой в cx, cy. false — картинки доски ещё нет. */
function drawTitleSign(cx, cy){
  if (!PIC.sign) return false;
  var s = TITLE_SIGN || (TITLE_SIGN = bakeTitleSign());
  ctx.drawImage(s.cv, cx - s.w/2, cy - s.h/2, s.w, s.h);
  return true;
}
/* Пока картинки нет: прежняя табличка кодом и цветные буквы с обводкой. */
function drawTitlePlain(cx, cy){
  var k = titleScale(352);
  sign(cx - 176, cy - 56, 352, 112);
  for (var i=0; i<TITLE_LINES.length; i++){
    var L = TITLE_LINES[i];
    outlined(L[0], cx, cy + L[1]*k, TITLE_SIZE*k, L[2], TITLE_FONT);
  }
}
/* во сколько раз уменьшить название, чтобы самая длинная строка уместилась на доске ширины w */
function titleScale(w){
  ctx.save();
  ctx.font = "700 " + TITLE_SIZE + "px " + TITLE_FONT;
  var m = 0;
  for (var i=0; i<TITLE_LINES.length; i++) m = Math.max(m, ctx.measureText(TITLE_LINES[i][0]).width);
  ctx.restore();
  return Math.min(1, w*TITLE_ROOM/m);
}

/* слой размером w×h игровых единиц в разрешении экрана; fn рисует в него */
function carveLayer(w, h, fn){
  var c = document.createElement("canvas");
  c.width = Math.ceil(w*DPR); c.height = Math.ceil(h*DPR);
  var g = c.getContext("2d");
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  fn(g);
  return c;
}
function bakeTitleSign(){
  var w = TITLE_W, h = w*PIC.sign.height/PIC.sign.width, k = titleScale(w);
  function letters(g, dy, color){
    g.font = "700 " + TITLE_SIZE*k + "px " + TITLE_FONT; g.textAlign = "center"; g.fillStyle = color;
    for (var i=0; i<TITLE_LINES.length; i++) g.fillText(TITLE_LINES[i][0], w/2, h/2 + TITLE_LINES[i][1]*k + dy);
  }
  /* тень от верхнего края бороздки: всё, кроме букв, сдвинутых вниз на dy */
  function lip(dy){
    return carveLayer(w, h, function(g){
      g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "destination-out"; letters(g, dy, "#000");
    });
  }
  /* обе строки одной маской: «destination-in» стирает всё вне каждой отдельной
     надписи, и вторая строка стёрла бы первую */
  var mask = carveLayer(w, h, function(g){ letters(g, 0, "#000"); });
  var groove = carveLayer(w, h, function(g){
    g.drawImage(PIC.sign, 0, 0, w, h);
    g.globalCompositeOperation = "destination-in"; g.drawImage(mask, 0, 0, w, h);
    /* дальше рисуется только внутри букв */
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = "rgba(62,26,6,.58)"; g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.3; g.drawImage(lip(1), 0, 0, w, h);
    g.globalAlpha = 0.45; g.drawImage(lip(2.4), 0, 0, w, h);
  });
  var cv = carveLayer(w, h, function(g){
    g.drawImage(PIC.sign, 0, 0, w, h);
    letters(g, 1.3, "rgba(255,236,190,.65)");   /* светлая кромка под буквами */
    g.drawImage(groove, 0, 0, w, h);
  });
  return { cv: cv, w: w, h: h };
}
