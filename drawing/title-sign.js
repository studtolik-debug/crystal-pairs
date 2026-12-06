/* Вывеска меню: доска-картинка с названием игры, вырезанным ножом, качается на ветру.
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

/* Ветер: доска висит на верёвках и качается низом к игроку и от него. */
var TITLE_SWAY = 10*Math.PI/180;          /* наибольший наклон в сильный порыв */
var TITLE_SWING = 2.1;                    /* как быстро качается: около трёх секунд туда и обратно */
var TITLE_EYE = 520;                      /* как далеко глаз: чем ближе, тем шире кажется ближний край */
var TITLE_STRIPS = 48;                    /* на сколько полос режется доска, чтобы сделать перспективу */
var TITLE_SHADE = [0.2, 0.12];            /* насколько темнеет доска, повернувшись к земле, и светлеет к небу */

/* Вывеска с серединой в cx, cy. false — картинки доски ещё нет. */
function drawTitleSign(cx, cy){
  if (!PIC.sign) return false;
  var s = TITLE_SIGN || (TITLE_SIGN = bakeTitleSign());
  var a = titleWind(S.time), top = cy - s.h/2, f = Math.sin(a)/Math.sin(TITLE_SWAY);
  drawTilted(s.cv, cx, top, s.w, s.h, a, 1);
  if (f > 0) drawTilted(s.dark, cx, top, s.w, s.h, a, f*TITLE_SHADE[0]);
  else drawTilted(s.light, cx, top, s.w, s.h, a, -f*TITLE_SHADE[1]);
  return true;
}
/* наклон доски в момент t, плюс — низ к игроку: качается сама по себе,
   а порывы то раскачивают её сильнее, то почти стихают */
function titleWind(t){
  var gust = 0.55 + 0.3*Math.sin(t*0.31) + 0.15*Math.sin(t*0.83 + 1.7);
  return TITLE_SWAY*gust*Math.sin(t*TITLE_SWING + 0.4*Math.sin(t*0.5));
}
/* Картинка im шириной w и высотой h, подвешенная за верхний край на высоте top
   и наклонённая на угол a. Плоский холст не умеет трапеций, поэтому картинка
   рисуется полосами: чем ближе полоса к глазу, тем она шире. */
function drawTilted(im, cx, top, w, h, a, alpha){
  if (alpha <= 0) return;
  var n = TITLE_STRIPS, c = Math.cos(a), z = Math.sin(a)*h, rows = im.height/n;
  function scale(v){ return TITLE_EYE/(TITLE_EYE - v*z); }
  var prev = top;
  ctx.save(); ctx.globalAlpha *= alpha;
  for (var i=0; i<n; i++){
    var v = (i + 1)/n, y = top + v*h*c*scale(v), ww = w*scale(v - 0.5/n);
    /* непрозрачная полоса чуть заходит на следующую, иначе между ними
       просвечивают щели; у полупрозрачной нахлёст лёг бы тёмной чертой */
    ctx.drawImage(im, 0, i*rows, im.width, rows, cx - ww/2, prev, ww, y - prev + (i < n - 1 && alpha >= 1 ? 0.5 : 0));
    prev = y;
  }
  ctx.restore();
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
  /* та же доска одним цветом: ею вывеска темнеет и светлеет, когда наклоняется */
  function tint(color){
    return carveLayer(w, h, function(g){
      g.drawImage(cv, 0, 0, w, h);
      g.globalCompositeOperation = "source-in"; g.fillStyle = color; g.fillRect(0, 0, w, h);
    });
  }
  return { cv: cv, dark: tint("#1e0c02"), light: tint("#fff4d8"), w: w, h: h };
}
