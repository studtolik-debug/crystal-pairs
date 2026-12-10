/* Сцена: фон и два слоя кувшина, запечённые в готовые слои.

   Пока картинки грузятся (или если не загрузились, как в версии-артефакте),
   остаётся сцена, нарисованная кодом: её кувшин строится по тому же PROFILE. */
"use strict";

var BG = null, JUG_BACK = null, JUG_FRONT = null;

var SCENE_IMG = { back: "images/jug/jug-back.png", front: "images/jug/jug-front.png" };

/* Фоны. У меню и бесконечной игры — бар на закате, у каждой остановки
   «Путешествия» свой (STOP_BACKDROP в journey/levels.js). Крыша, столбы и стойка
   у всех на одних местах, а гирлянда у фонов остановок чуть левее — лампочки
   свои. Лампочки — в игровых единицах, поверх них мерцает свечение.
   glint — цвет бликов на дорожке от солнца, у ночного бара она от луны.
   flies — светлячки, нарисованные на фоне: над ними плавно разгорается жёлтый свет.
   sparks — места, где изредка вспыхивает искорка цвета spark: кристаллы,
   плоды, блики на воде, звёзды. Точки — тоже в игровых единицах (drawing/lights.js) */
var BULBS_BAR = [[18,64,"#ffd36b"],[48,74,"#ff7fc8"],[82,78,"#6fdcff"],[115,84,"#8dff7a"],[148,84,"#ffd36b"],
  [183,86,"#ff7fc8"],[217,81,"#ff7fc8"],[249,80,"#ffd36b"],[281,84,"#6fdcff"],[312,85,"#8dff7a"],
  [342,84,"#ffd36b"],[373,84,"#ff7fc8"],[404,78,"#ff7fc8"],[435,74,"#6fdcff"],[462,65,"#ffd36b"]];
var BULBS_STOP = [[11,67,"#ffd36b"],[41,73,"#ff7fc8"],[76,79,"#6fdcff"],[109,83,"#8dff7a"],[144,85,"#ffd36b"],
  [179,85,"#ff7fc8"],[213,80,"#ff7fc8"],[246,80,"#ffd36b"],[278,84,"#6fdcff"],[310,86,"#8dff7a"],
  [340,85,"#ffd36b"],[371,82,"#ff7fc8"],[403,77,"#ff7fc8"],[435,73,"#6fdcff"],[462,66,"#ffd36b"]];
var BACKDROPS = {
  bar:     { src: "images/backgrounds/sunset-bar.jpg",       bulbs: BULBS_BAR },
  beach:   { src: "images/backgrounds/beach-bar.webp",       bulbs: BULBS_STOP,
    sparks: [[48,532],[440,548],[408,297],[304,590]], spark: "#fffbe8" },
  ice:     { src: "images/backgrounds/ice-cove.webp",        bulbs: BULBS_STOP,
    sparks: [[130,260],[54,412],[88,603],[437,294],[411,626]], spark: "#e6fbff" },
  grove:   { src: "images/backgrounds/carambola-grove.webp", bulbs: BULBS_STOP,
    sparks: [[136,156],[349,147],[424,196],[103,622],[384,619]], spark: "#fff3b0" },
  shaker:  { src: "images/backgrounds/shaker-bar.webp",      bulbs: BULBS_STOP, glint: "#dfe9ff",
    flies: [[58,383],[33,486],[44,585],[64,601],[47,620],[410,419],[430,407],[422,566],[424,606]],
    sparks: [[79,257],[403,145],[428,321]], spark: "#ffffff" },
  terrace: { src: "images/backgrounds/sunset-terrace.webp",  bulbs: BULBS_STOP,
    sparks: [[70,490],[413,502],[217,617],[319,197]], spark: "#ffe2b0" }
};
var BG_FROM_IMAGE = false;
var BG_IMG = null;
var BACKDROP = "", BACKDROP_IMG = {};     /* какой фон нужен сейчас и уже пришедшие картинки */
/* Сменить фон. Пока новая картинка грузится, стоит прежний */
function useBackdrop(k){
  if (k === BACKDROP) return;
  BACKDROP = k;
  if (BACKDROP_IMG[k]){ showBackdrop(k); return; }
  var im = new Image();
  im.onload = function(){ BACKDROP_IMG[k] = im; if (BACKDROP === k) showBackdrop(k); };
  im.src = BACKDROPS[k].src;
}
function showBackdrop(k){
  var d = BACKDROPS[k];
  BG_IMG = BACKDROP_IMG[k];
  bakeBg();
  bakeExt();
  BULBS = d.bulbs.map(function(b){ return { x: b[0], y: b[1], c: b[2], p: Math.random()*6.28 }; });
  makeBulbSprites();
  tintGlints(d.glint || GLINT_SUN);
  setTwinkles(d.flies, d.sparks, d.spark);
  BG_FROM_IMAGE = true;
}

/* слои кувшина; фон ставит useBackdrop */
function loadSceneArt(){
  var back = new Image();
  back.onload = function(){
    JUG_BACK = bake(0, 200, W, 540, function(){
      ctx.drawImage(back, CX - JUG_BX*JUG_K, JUG_Y0, back.width*JUG_K, back.height*JUG_K);
    });
  };
  back.src = SCENE_IMG.back;

  var front = new Image();
  front.onload = function(){
    var k = JUG_K/FRONT_S;
    JUG_FRONT = bake(0, 200, W, 540, function(){
      ctx.drawImage(front, CX + (-FRONT_DX/FRONT_S - JUG_BX)*JUG_K, JUG_Y0 - FRONT_DY/FRONT_S*JUG_K,
                    front.width*k, front.height*k);
    });
  };
  front.src = SCENE_IMG.front;
}

/* фон-картинка с тенью кувшина и перекладиной. Печётся ещё раз, когда придёт
   картинка перекладины (pictures.js): до неё перекладина нарисована кодом */
function bakeBg(){
  if (!BG_IMG) return;
  BG = bake(0, 0, W, H, function(){
    ctx.drawImage(BG_IMG, 0, 0, W, H);
    /* тень кувшина на стойке */
    var by = JUG_Y0 + 806*JUG_K;
    var g = ctx.createRadialGradient(CX, by, 10, CX, by, 170);
    g.addColorStop(0, "rgba(0,0,0,.5)"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.save(); ctx.translate(CX, by); ctx.scale(1, 0.07);
    ctx.beginPath(); ctx.arc(0, 0, 170, 0, 6.283); ctx.fill(); ctx.restore();
    drawRail();
  });
}

/* Полосы над и под полем на вытянутом экране (см. fitView). Берутся из уже
   испечённого фона, поэтому подходят и к картинке, и к сцене из кода.
   Сверху — солома с края крыши, слоями вверх; каждый слой чуть крупнее,
   будто крыша нависает над зрителем. Снизу — нижний ряд досок стойки
   (ниже раскосов) вытянут до края экрана. Края затемнены. */
var EXT_TOP = null, EXT_BOT = null;
var ROOF_BAND = 24, PLANK_FROM = 790;
function bakeExt(){
  EXT_TOP = EXT_BOT = null;
  if (!BG || OY < 0.5) return;
  var src = BG.cv, k = src.height / H, hb = VH - H - OY;
  EXT_TOP = bake(0, -OY, W, OY, function(){
    var y = 0, h = ROOF_BAND;
    while (y > -OY){
      ctx.drawImage(src, 0, 0, src.width, ROOF_BAND*k, 0, y - h, W, h);
      y -= h; h *= 1.12;
    }
    var g = ctx.createLinearGradient(0, 0, 0, -OY);
    g.addColorStop(0, "rgba(12,5,2,.1)"); g.addColorStop(1, "rgba(12,5,2,.75)");
    ctx.fillStyle = g; ctx.fillRect(0, -OY, W, OY);
  });
  EXT_BOT = bake(0, H, W, hb, function(){
    ctx.drawImage(src, 0, PLANK_FROM*k, src.width, (H - PLANK_FROM)*k, 0, H, W, hb);
    var g = ctx.createLinearGradient(0, H, 0, H + hb);
    g.addColorStop(0, "rgba(12,5,2,0)"); g.addColorStop(1, "rgba(12,5,2,.65)");
    ctx.fillStyle = g; ctx.fillRect(0, H, W, hb);
  });
}

function buildScene(){
  BG = bake(0, 0, W, H, drawBarRaw);
  JUG_BACK = bake(30, 140, 450, 580, drawJugBackRaw);
  JUG_FRONT = bake(30, 140, 450, 580, drawJugFrontRaw);
  makeBulbSprites();
}
