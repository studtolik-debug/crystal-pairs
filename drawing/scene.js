/* Сцена: фон и два слоя кувшина, запечённые в готовые слои.

   Пока картинки грузятся (или если не загрузились, как в версии-артефакте),
   остаётся сцена, нарисованная кодом: её кувшин строится по тому же PROFILE. */
"use strict";

var BG = null, JUG_BACK = null, JUG_FRONT = null;

var SCENE_IMG = { bg: "images/backgrounds/sunset-bar.jpg", back: "images/jug/jug-back.png", front: "images/jug/jug-front.png" };
/* лампочки гирлянды на картинке фона — поверх них мерцает свечение */
var BG_BULBS = [[36,130,"#ffd36b"],[98,149,"#ff7fc8"],[166,158,"#6fdcff"],[232,169,"#8dff7a"],[300,169,"#ffd36b"],
  [371,174,"#ff7fc8"],[438,163,"#ff7fc8"],[503,162,"#ffd36b"],[569,170,"#6fdcff"],[631,173,"#8dff7a"],
  [692,171,"#ffd36b"],[754,169,"#ff7fc8"],[817,157,"#ff7fc8"],[880,149,"#6fdcff"],[934,131,"#ffd36b"]];
var BG_FROM_IMAGE = false;
var BG_IMG = null;
function loadSceneArt(){
  var bg = new Image();
  bg.onload = function(){
    var sx = W/bg.width, sy = H/bg.height;
    BG_IMG = bg;
    bakeBg();
    bakeExt();
    BULBS = [];
    for (var i=0;i<BG_BULBS.length;i++){
      var b = BG_BULBS[i];
      BULBS.push({ x: b[0]*sx, y: b[1]*sy, c: b[2], p: Math.random()*6.28 });
    }
    makeBulbSprites();
    BG_FROM_IMAGE = true;
  };
  bg.src = SCENE_IMG.bg;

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
