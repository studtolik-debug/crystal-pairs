/* Живой свет на фоне: блики на море, гирлянда, светлячки и искорки. */
"use strict";

var BULBS = [];
(function(){
  var cols = ["#ffd36b","#ff7f96","#7fe0ff","#a6ff8f","#ffb25c"];
  for (var i=0;i<13;i++){
    var t = (i + 0.5)/13, u = 1 - t;
    var x = u*u*18 + 2*u*t*240 + t*t*462, y = u*u*52 + 2*u*t*80 + t*t*52;
    BULBS.push({ x:x, y:y + 7, c:cols[i % cols.length], p:Math.random()*6.28 });
  }
})();
/* Море живое: блики солнечной дорожки и рябь по всей воде.
   Вода видна от горизонта до барной стойки (SEA_Y1), и сквозь кувшин тоже. */
var SEA_Y1 = 648;
var GLINTS = [];
var GLINT_SUN = "#ffd9a0";
for (var gi=0; gi<40; gi++){
  var gd = Math.random();
  GLINTS.push({ x: SUN.x + (Math.random()-0.5)*(30 + gd*170), y: HORIZON + 6 + gd*gd*(SEA_Y1 - HORIZON - 12),
    w: 6 + Math.random()*18*(0.4+gd), p: Math.random()*6.28, s: 1.5 + Math.random()*2.5, c: GLINT_SUN, a: 0.55, sun: true });
}
/* дорожка бликов под цвет светила на фоне (см. BACKDROPS) */
function tintGlints(c){ for (var i=0; i<GLINTS.length; i++) if (GLINTS[i].sun) GLINTS[i].c = c; }
for (gi=0; gi<46; gi++){
  var gr = Math.random();
  GLINTS.push({ x: 42 + Math.random()*(W - 84), y: HORIZON + 8 + gr*(SEA_Y1 - HORIZON - 14),
    w: 5 + gr*16, p: Math.random()*6.28, s: 1 + gr*1.6, c: "#bfe6ff", a: 0.32 });
}

/* Гирлянда горит ровно и лишь изредка мигает: раз в 2–5 секунд
   одна-две случайные лампочки дважды быстро гаснут. */
var BLINK_NEXT = 0;
function bulbBlink(now){
  if (now > BLINK_NEXT){
    var n = Math.random() < 0.3 ? 2 : 1;
    for (var i=0;i<n;i++) BULBS[(Math.random()*BULBS.length)|0].blink = now;
    BLINK_NEXT = now + 2 + Math.random()*3;
  }
}
/* 1 — горит, 0 — погасла */
function bulbOn(b, now){
  if (b.blink === undefined) return 1;
  var u = (now - b.blink) / 0.5;
  if (u < 0 || u >= 1) return 1;
  return (u < 0.22 || (u >= 0.5 && u < 0.72)) ? 0 : 1;
}

var BULB_SPR = {};
function makeBulbSprites(){
  for (var i=0;i<BULBS.length;i++){
    var c = BULBS[i].c;
    if (BULB_SPR[c]) continue;
    BULB_SPR[c] = bake(-24, -24, 48, 48, (function(col){ return function(){
      var g = ctx.createRadialGradient(0,0,1, 0,0,24);
      g.addColorStop(0, col); g.addColorStop(0.25, col); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = 0.55; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0,0,24,0,6.283); ctx.fill();
    }; })(c));
  }
}

/* Светлячки и искорки на картинке фона (flies, sparks в BACKDROPS, drawing/scene.js).
   Светлячок за 5–7 секунд плавно разгорается жёлтым и так же гаснет.
   Искорка — четырёхлучевая звёздочка: мягко вспыхивает на пару секунд, потом
   пауза. У каждой точки свой темп, поэтому вместе они не мигают. */
var FLIES = [], SPARKS = [], FLY_SPR = null, SPARK_SPR = {}, SPARK_C = "";
function setTwinkles(flies, sparks, c){
  function at(f0, df){ return function(p){ return { x: p[0], y: p[1], p: Math.random()*6.28, f: f0 + Math.random()*df }; }; }
  FLIES = (flies || []).map(at(0.9, 0.35));
  SPARKS = (sparks || []).map(at(0.55, 0.3));
  SPARK_C = c || "#fff";
  if (FLIES.length && !FLY_SPR) FLY_SPR = bake(-20, -20, 40, 40, function(){
    var g = ctx.createRadialGradient(0,0,0, 0,0,20);
    g.addColorStop(0, "rgba(255,246,170,1)"); g.addColorStop(0.18, "rgba(255,226,80,.85)");
    g.addColorStop(0.5, "rgba(255,200,40,.25)"); g.addColorStop(1, "rgba(255,190,30,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0,0,20,0,6.283); ctx.fill();
  });
  if (SPARKS.length && !SPARK_SPR[SPARK_C]) SPARK_SPR[SPARK_C] = bake(-16, -16, 32, 32, function(){
    var g = ctx.createRadialGradient(0,0,0, 0,0,7);
    g.addColorStop(0, SPARK_C); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0,0,7,0,6.283); ctx.fill();
    var ray = ctx.createRadialGradient(0,0,0, 0,0,16);
    ray.addColorStop(0, SPARK_C); ray.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = ray;
    for (var k=0; k<2; k++){             /* два тонких луча крест-накрест, к концам тают */
      ctx.beginPath(); ctx.moveTo(-16,0); ctx.quadraticCurveTo(0,-1.6, 16,0); ctx.quadraticCurveTo(0,1.6, -16,0); ctx.fill();
      ctx.rotate(Math.PI/2);
    }
  });
}
function drawTwinkles(now){
  var i, a, q;
  for (i=0; i<FLIES.length; i++){
    q = FLIES[i]; a = 0.5 - 0.5*Math.cos(now*q.f + q.p);
    ctx.globalAlpha = a*a*0.9;
    ctx.drawImage(FLY_SPR.cv, q.x - 20, q.y - 20, 40, 40);
  }
  for (i=0; i<SPARKS.length; i++){
    q = SPARKS[i]; a = Math.sin(now*q.f + q.p);
    if (a <= 0.02) continue;
    a = a*a*a;
    var r = 9 + 7*a;
    ctx.globalAlpha = a;
    ctx.drawImage(SPARK_SPR[SPARK_C].cv, q.x - r, q.y - r, r*2, r*2);
  }
}

function drawLights(){
  var i;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (i=0;i<GLINTS.length;i++){
    var gl = GLINTS[i], a = Math.max(0, Math.sin(S.time*1.8 + gl.p));
    if (a < 0.05) continue;
    ctx.globalAlpha = a*gl.a;
    ctx.fillStyle = gl.c;
    ctx.fillRect(gl.x - gl.w/2 + Math.sin(S.time*0.7 + gl.p)*4, gl.y, gl.w, gl.s);
  }
  var now = performance.now()/1000;
  drawTwinkles(now);
  bulbBlink(now);
  for (i=0;i<BULBS.length;i++){
    var b = BULBS[i];
    if (!bulbOn(b, now)) continue;
    ctx.globalAlpha = 0.8;
    ctx.drawImage(BULB_SPR[b.c].cv, b.x - 24, b.y - 24, 48, 48);
  }
  ctx.restore();
  for (i=0;i<BULBS.length;i++){
    var q = BULBS[i], on = bulbOn(q, now);
    if (BG_FROM_IMAGE){
      /* лампочка нарисована на фоне — гасим её тёмным пятном поверх */
      if (on) continue;
      var dg = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, 8);
      dg.addColorStop(0, "rgba(40,18,8,.85)"); dg.addColorStop(0.6, "rgba(40,18,8,.6)"); dg.addColorStop(1, "rgba(40,18,8,0)");
      ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(q.x, q.y, 8, 0, 6.283); ctx.fill();
      continue;
    }
    ctx.fillStyle = "#2a160a"; ctx.fillRect(q.x - 2, q.y - 9, 4, 4);
    ctx.fillStyle = on ? q.c : "#4a3020"; ctx.beginPath(); ctx.ellipse(q.x, q.y, 3.6, 5, 0, 0, 6.283); ctx.fill();
    if (on){ ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.beginPath(); ctx.arc(q.x - 1.2, q.y - 1.6, 1.2, 0, 6.283); ctx.fill(); }
  }
}
