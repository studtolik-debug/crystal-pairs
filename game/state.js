/* Состояние партии: что лежит в кувшине, сколько бросков и очков. */
"use strict";

var S;
function pick(){ if (LV) return levelPick(); return POOL[(Math.random()*POOL.length)|0]; }
function reset(){
  S = {
    gems: [], parts: [], shards: [], rings: [], pops: [], flyers: [], cocktailBump: 0,
    queue: [pick(), pick()],
    drops: 0, left: BASE_DROPS, score: 0, cocktails: 0, jackpots: 0, crates: 0, merges: 0,
    over: false, reason: "", danger: 0, settle: 0, endWait: 0, shake: 0, crateFlash: 0,
    aimX: CX, cool: 0,
    time: 0, flash: 0
  };
  acc = 0; prev = performance.now();   /* чистые часы на рестарт, без скачка dt */
}

function makeFruit(tier, x, y){
  var d = FRUITS[tier], sh = SHAPES[tier], m = d.r*d.r;
  var g = { tier:tier, x:x, y:y, vx:0, vy:0, r:d.r, m:m, im:1/m, iI:1/(m*sh.k2),
            angle: (Math.random()-0.5)*0.6, spin:0,
            dead:false, state:"live", t:0, pop:1, px:x, py:y, pa:0, rs:999,
            sc:1, wc:new Float64Array(sh.c.length*3) };
  pose(g);
  return g;
}

/* Круги тела в мире: поворот и масштаб (новый фрукт «выдувается» и растёт) */
function pose(g){
  var cs = SHAPES[g.tier].c, w = g.wc, s = g.sc;
  var ca = Math.cos(g.angle)*s, sa = Math.sin(g.angle)*s;
  for (var i=0, j=0; i<cs.length; i++, j+=3){
    var c = cs[i];
    w[j]   = g.x + ca*c[0] - sa*c[1];
    w[j+1] = g.y + sa*c[0] + ca*c[1];
    w[j+2] = c[2]*s;
  }
}
/* верхняя точка тела — по ней судим о переполнении */
function topOf(g){
  var w = g.wc, t = 1e9;
  for (var j=0;j<w.length;j+=3) if (w[j+1] - w[j+2] < t) t = w[j+1] - w[j+2];
  return t;
}
