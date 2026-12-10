/* Рисунки «Путешествия», сделанные кодом: лёд, три супер-предмета, сердце,
   монета и сундук. Для льда, сердца и монеты есть картинки (drawing/pictures.js):
   когда они пришли, рисуются они, а рисунки кодом остаются на время загрузки.
   Предметы печёт в спрайты buildSprites, как ящик. Когда появятся картинки,
   они встанут на место drawItem, остальное не изменится. */
"use strict";

/* ============== ЛЁД ==============
   Картинка: кубик со стороной чуть больше тела фрукта, середина полупрозрачная.
   Всё, что торчит из кубика (хвостик, листья), спрятано. Двойной и тройной лёд —
   тот же кубик два и три раза, середина мутнее. */
var ICE_FIT = 1.04;                       /* полсторона кубика в радиусах тела */
function drawFrozen(g, r, glow){
  var s = SHAPES[g.tier].R*ICE_FIT, n = Math.min(3, g.ice);
  ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.angle);
  ctx.save(); roundRect(-s, -s, s*2, s*2, s*0.22); ctx.clip();
  drawFruit(g.tier, 0, 0, r, 0, 1, glow);
  ctx.restore();
  for (var i=0; i<n; i++) drawPic("ice", 0, 0, s*2);
  ctx.restore();
}
/* Пока картинки нет — гранёный многоугольник, описанный вокруг тела фрукта:
   граней десять, каждая касается тела. Фрукт внутри видно. У двойного льда
   толстая кромка, у тройного кромка ещё толще и две каймы внутри. */
var ICE_SPR = {};
function drawIce(g){
  var key = g.tier + "x" + Math.min(3, g.ice);
  var sp = ICE_SPR[key] || (ICE_SPR[key] = iceSprite(g.tier, Math.min(3, g.ice)));
  ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.angle);
  ctx.drawImage(sp.cv, -sp.b/2, -sp.b/2, sp.b, sp.b);
  ctx.restore();
}
function iceSprite(tier, layers){
  var sh = SHAPES[tier], N = 10, h = [], out = [], i, k;
  for (i=0; i<N; i++){
    var a = (i + 0.25)/N*6.2832, m = 0;
    for (k=0; k<sh.c.length; k++) m = Math.max(m, sh.c[k][0]*Math.cos(a) + sh.c[k][1]*Math.sin(a) + sh.c[k][2]);
    h.push([a, m + [0, 1, 4, 7][layers]]);
  }
  for (i=0; i<N; i++){                    /* вершина — пересечение соседних граней */
    var p = h[i], q = h[(i+1)%N], d = Math.sin(q[0] - p[0]);
    out.push([(p[1]*Math.sin(q[0]) - q[1]*Math.sin(p[0]))/d, (q[1]*Math.cos(p[0]) - p[1]*Math.cos(q[0]))/d]);
  }
  function path(s){
    ctx.beginPath();
    for (var j=0; j<N; j++) ctx[j ? "lineTo" : "moveTo"](out[j][0]*s, out[j][1]*s);
    ctx.closePath();
  }
  var box = (sh.R + 14)*2.2, IN = 0.74;
  return { b: box, cv: spriteCanvas(box, function(){
    path(1);
    var g = ctx.createLinearGradient(-sh.hw, -sh.top, sh.hw, sh.bot);
    g.addColorStop(0, "rgba(205,242,255," + [0, 0.62, 0.74, 0.82][layers] + ")");
    g.addColorStop(0.5, "rgba(98,194,250," + [0, 0.36, 0.4, 0.5][layers] + ")");
    g.addColorStop(1, "rgba(36,116,222," + [0, 0.62, 0.72, 0.8][layers] + ")");
    ctx.fillStyle = g; ctx.fill();
    /* скосы: грани сверху слева светлые, снизу справа тёмные */
    for (var j=0; j<N; j++){
      var A = out[j], B = out[(j+1)%N], lit = -((A[0] + B[0])*0.6 + (A[1] + B[1])*0.8)/(2*sh.R);
      ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.lineTo(B[0]*IN, B[1]*IN); ctx.lineTo(A[0]*IN, A[1]*IN);
      ctx.closePath();
      ctx.fillStyle = lit > 0 ? "rgba(255,255,255," + lit*0.5 + ")" : "rgba(20,70,130," + -lit*0.34 + ")";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(A[0]*IN, A[1]*IN); ctx.stroke();
    }
    path(IN); ctx.strokeStyle = "rgba(255,255,255,.45)"; ctx.lineWidth = 1; ctx.stroke();
    path(1); ctx.strokeStyle = "rgba(240,252,255,.95)"; ctx.lineWidth = [0, 1.8, 4.5, 6.5][layers]; ctx.stroke();
    if (layers > 1){                      /* второй слой — толстая кромка и голубая кайма внутри неё */
      path(0.9); ctx.strokeStyle = "rgba(70,150,230,.7)"; ctx.lineWidth = 2; ctx.stroke();
    }
    if (layers > 2){                      /* третий слой — ещё одна кайма, светлая */
      path(0.82); ctx.strokeStyle = "rgba(225,247,255,.75)"; ctx.lineWidth = 2; ctx.stroke();
    }
    star4(-sh.hw*0.5, -sh.top*0.55, 7, 0.95);
    star4(sh.hw*0.55, sh.bot*0.4, 4.5, 0.8);
  }) };
}

/* ============== СУПЕР-ПРЕДМЕТЫ ==============
   Гранёные, как и фрукты, и с мерцающим ореолом: подарок должно быть видно сразу. */
function itemGlow(tier){ return tier > FRUIT_TOP ? 1.1 + 0.4*Math.sin(S.time*4) : 0; }
/* картинка предмета и её высота в радиусах тела: тело круглое, а перец и
   шейкер вытянутые, поэтому они чуть выше круга и уже его */
var ITEM_ART = { star: ["carambola", 2.25], shaker: ["shaker", 2.35], chili: ["chili", 2.4] };
function drawItem(id, r){
  if (drawPicH(ITEM_ART[id][0], 0, 0, r*ITEM_ART[id][1])) return;
  if (id === "star") drawStarfruit(r); else if (id === "shaker") drawShaker(r); else drawChili(r);
}

/* ломаная или многоугольник из [x, y, x, y, ...] в долях r */
function poly(r, p, open){
  ctx.beginPath();
  for (var i=0; i<p.length; i+=2) ctx[i ? "lineTo" : "moveTo"](p[i]*r, p[i+1]*r);
  if (!open) ctx.closePath();
}

/* долька карамболы: пять лучей, грани через одну светлые и тёмные */
function drawStarfruit(r){
  var P = [], i, a, q;
  for (i=0; i<10; i++){
    a = -Math.PI/2 + i*Math.PI/5; q = (i % 2 ? 0.56 : 1.14)*r;
    P.push([Math.cos(a)*q, Math.sin(a)*q]);
  }
  function path(k){
    ctx.beginPath();
    for (var j=0; j<10; j++) ctx[j ? "lineTo" : "moveTo"](P[j][0]*k, P[j][1]*k);
    ctx.closePath();
  }
  ctx.lineJoin = "round";
  path(1); ctx.fillStyle = "#f2a516"; ctx.fill();
  ctx.lineWidth = r*0.2; ctx.strokeStyle = "#f2a516"; ctx.stroke();            /* лучи скруглены обводкой */
  ctx.shadowColor = "rgba(0,0,0,0)";
  for (i=0; i<10; i++){
    var A = P[i], B = P[(i+1)%10];
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.closePath();
    ctx.fillStyle = i % 2 ? "#ffd640" : "#fff09a"; ctx.fill();
  }
  /* светлая мякоть и косточки */
  path(0.62); ctx.fillStyle = "rgba(255,252,214,.72)"; ctx.fill();
  ctx.strokeStyle = "rgba(226,150,10,.55)"; ctx.lineWidth = 1; ctx.stroke();
  for (i=0; i<5; i++){
    a = -Math.PI/2 + i*Math.PI*0.4;
    ctx.save(); ctx.rotate(a); ctx.fillStyle = "#b86a10";
    ctx.beginPath(); ctx.ellipse(r*0.3, 0, r*0.11, r*0.05, 0, 0, 6.283); ctx.fill(); ctx.restore();
  }
  ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(P[8][0]*0.96, P[8][1]*0.96); ctx.lineTo(P[9][0], P[9][1]); ctx.lineTo(P[0][0]*0.96, P[0][1]*0.96); ctx.stroke();
  star4(-r*0.3, -r*0.42, r*0.3, 0.95); star4(r*0.62, -r*0.16, r*0.18, 0.85);
}

/* барный шейкер: стакан, плечики, крышка; сталь с гранями и апельсиновым поясом */
function drawShaker(r){
  ctx.save(); ctx.rotate(0.2); ctx.lineJoin = "round";
  var BODY = [-0.62,-0.3, 0.62,-0.3, 0.47,0.98, -0.47,0.98];
  var NECK = [-0.62,-0.34, -0.36,-0.7, 0.36,-0.7, 0.62,-0.34];
  var CAP  = [-0.27,-0.72, -0.23,-1.06, 0.23,-1.06, 0.27,-0.72];
  function steel(p, dark){
    var g = ctx.createLinearGradient(-0.62*r, 0, 0.62*r, 0);
    g.addColorStop(0, dark ? "#556472" : "#6f8191"); g.addColorStop(0.2, "#f2f9ff"); g.addColorStop(0.42, "#a9bccb");
    g.addColorStop(0.66, "#e4eff7"); g.addColorStop(1, dark ? "#46535f" : "#5c6c7b");
    poly(r, p); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "#33414e"; ctx.lineWidth = 1.5; ctx.stroke();
  }
  steel(BODY);
  ctx.shadowColor = "rgba(0,0,0,0)";
  steel(NECK, true); steel(CAP);
  /* грани на стакане */
  ctx.lineWidth = 0.9; ctx.strokeStyle = "rgba(40,60,78,.3)";
  poly(r, [-0.3,-0.3, -0.24,0.98], true); ctx.stroke();
  poly(r, [0.14,-0.3, 0.1,0.98], true); ctx.stroke();
  /* пояс с долькой */
  poly(r, [-0.575,0.08, 0.575,0.08, 0.52,0.56, -0.52,0.56]);
  var b = ctx.createLinearGradient(-0.6*r, 0, 0.6*r, 0);
  b.addColorStop(0, "#c24a10"); b.addColorStop(0.3, "#ffb04a"); b.addColorStop(0.7, "#ff8a24"); b.addColorStop(1, "#b23f0c");
  ctx.fillStyle = b; ctx.fill();
  ctx.fillStyle = "#fff2cc"; ctx.beginPath(); ctx.arc(0, 0.32*r, 0.19*r, 0, 6.283); ctx.fill();
  ctx.strokeStyle = "#ff8a24"; ctx.lineWidth = 1.2;
  for (var i=0; i<3; i++){
    var a = i*Math.PI/3 + 0.3;
    ctx.beginPath(); ctx.moveTo(-Math.cos(a)*0.15*r, 0.32*r - Math.sin(a)*0.15*r);
    ctx.lineTo(Math.cos(a)*0.15*r, 0.32*r + Math.sin(a)*0.15*r); ctx.stroke();
  }
  star4(-0.36*r, -0.12*r, r*0.26, 0.95); star4(0.1*r, -0.88*r, r*0.15, 0.9);
  ctx.restore();
}

/* острый перец: изогнутый стручок с гранями и зелёная шапочка */
function drawChili(r){
  ctx.save(); ctx.lineJoin = "round";
  function pod(){
    ctx.beginPath(); ctx.moveTo(-0.86*r, -0.5*r);
    ctx.bezierCurveTo(-0.62*r, -1.0*r, 0.02*r, -0.86*r, 0.28*r, -0.36*r);
    ctx.bezierCurveTo(0.52*r, 0.1*r, 0.72*r, 0.5*r, 1.16*r, 0.86*r);
    ctx.bezierCurveTo(0.42*r, 1.06*r, -0.22*r, 0.78*r, -0.52*r, 0.36*r);
    ctx.bezierCurveTo(-0.74*r, 0.06*r, -0.86*r, -0.18*r, -0.86*r, -0.5*r);
    ctx.closePath();
  }
  pod();
  var g = ctx.createLinearGradient(-0.7*r, -0.8*r, 0.5*r, 0.9*r);
  g.addColorStop(0, "#ff6a3c"); g.addColorStop(0.45, "#ee2416"); g.addColorStop(1, "#9c0606");
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowColor = "rgba(0,0,0,0)";
  ctx.save(); pod(); ctx.clip();
  /* грани: светлая полоса по хребту, тёмная по брюшку */
  poly(r, [-0.7,-0.66, -0.2,-0.74, 0.12,-0.28, 0.4,0.26, 1.16,0.86, 0.3,0.42, -0.2,-0.1]);
  ctx.fillStyle = "rgba(255,190,120,.5)"; ctx.fill();
  poly(r, [-0.2,-0.74, 0.28,-0.5, 0.4,0.26, 0.12,-0.28]); ctx.fillStyle = "rgba(255,120,70,.45)"; ctx.fill();
  poly(r, [-0.9,-0.1, -0.42,0.16, 0.1,0.6, 1.16,0.86, 0.1,1.1, -0.7,0.6]); ctx.fillStyle = "rgba(96,0,0,.42)"; ctx.fill();
  ctx.restore();
  pod(); ctx.strokeStyle = "#7c0404"; ctx.lineWidth = 1.4; ctx.stroke();
  /* шапочка и хвостик */
  ctx.strokeStyle = "#2f7d1e"; ctx.lineWidth = r*0.17; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-0.66*r, -0.74*r); ctx.quadraticCurveTo(-0.72*r, -1.06*r, -0.42*r, -1.2*r); ctx.stroke();
  poly(r, [-0.98,-0.42, -0.94,-0.84, -0.56,-0.98, -0.2,-0.82, -0.34,-0.6, -0.5,-0.7, -0.62,-0.44, -0.76,-0.62]);
  ctx.fillStyle = "#57b336"; ctx.fill(); ctx.strokeStyle = "#256416"; ctx.lineWidth = 1.2; ctx.stroke();
  star4(-0.16*r, -0.38*r, r*0.3, 0.95); star4(0.5*r, 0.44*r, r*0.17, 0.8);
  ctx.restore();
}

/* ============== СЕРДЦЕ И МОНЕТА ============== */
/* full — насколько сердце полное, 0..1: так видно, сколько осталось ждать жизнь.
   Красное сердце на картинке наливается снизу поверх тёмного. */
function drawHeart(x, y, r, full){
  if (PIC.heart && PIC.heartEmpty){
    var w = r*2.3, h = w*PIC.heart.height/PIC.heart.width;
    drawPic("heartEmpty", x, y, w);
    if (full > 0){
      ctx.save(); ctx.beginPath(); ctx.rect(x - w/2, y + h/2 - h*full, w, h*full); ctx.clip();
      drawPic("heart", x, y, w);
      ctx.restore();
    }
    return;
  }
  function path(){
    ctx.beginPath(); ctx.moveTo(0, r*0.98);
    ctx.bezierCurveTo(-r*0.45, r*0.6, -r*1.12, r*0.15, -r*1.12, -r*0.36);
    ctx.bezierCurveTo(-r*1.12, -r*0.78, -r*0.8, -r*0.98, -r*0.54, -r*0.98);
    ctx.bezierCurveTo(-r*0.28, -r*0.98, -r*0.08, -r*0.84, 0, -r*0.58);
    ctx.bezierCurveTo(r*0.08, -r*0.84, r*0.28, -r*0.98, r*0.54, -r*0.98);
    ctx.bezierCurveTo(r*0.8, -r*0.98, r*1.12, -r*0.78, r*1.12, -r*0.36);
    ctx.bezierCurveTo(r*1.12, r*0.15, r*0.45, r*0.6, 0, r*0.98);
    ctx.closePath();
  }
  ctx.save(); ctx.translate(x, y); ctx.lineJoin = "round";
  path(); ctx.fillStyle = "rgba(0,0,0,.38)"; ctx.fill();
  if (full > 0){
    ctx.save();
    ctx.beginPath(); ctx.rect(-r*1.3, r - 2*r*full, r*2.6, 2*r*full + 2); ctx.clip();
    path();
    var g = ctx.createLinearGradient(0, -r, 0, r);
    g.addColorStop(0, "#ff7a86"); g.addColorStop(0.5, "#ee2c46"); g.addColorStop(1, "#a80c2c");
    ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); ctx.ellipse(-r*0.52, -r*0.5, r*0.26, r*0.17, -0.6, 0, 6.283);
    ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.fill();
    ctx.restore();
  }
  path(); ctx.lineWidth = Math.max(1, r*0.12);
  ctx.strokeStyle = full >= 1 ? "#6e0620" : "rgba(255,170,170,.4)"; ctx.stroke();
  ctx.restore();
}
/* монета с долькой апельсина */
function drawCoin(x, y, r){
  if (drawPic("coin", x, y, r*2.15)) return;
  ctx.save(); ctx.translate(x, y);
  var g = ctx.createLinearGradient(-r, -r, r, r);
  g.addColorStop(0, "#fff3ae"); g.addColorStop(0.5, "#ffc933"); g.addColorStop(1, "#c97c0a");
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = Math.max(1, r*0.13); ctx.strokeStyle = "#8a4d05"; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r*0.64, 0, 6.283); ctx.fillStyle = "#f08a12"; ctx.fill();
  ctx.strokeStyle = "#ffe99a"; ctx.lineWidth = r*0.12; ctx.stroke();
  ctx.beginPath();
  for (var i=0; i<3; i++){
    var a = 0.5 + i*Math.PI/3, c = Math.cos(a)*r*0.6, s = Math.sin(a)*r*0.6;
    ctx.moveTo(-c, -s); ctx.lineTo(c, s);
  }
  ctx.stroke();
  ctx.restore();
}

/* ============== СУНДУК ==============
   r — половина ширины; open — насколько откинута крышка, glow — сила света, 0..1 */
function drawChest(x, y, r, open, glow){
  var lw = Math.max(1, r*0.07), top = -r*0.12, i;
  var wood = ctx.createLinearGradient(0, -r*0.8, 0, r*0.8);
  wood.addColorStop(0, "#b06a2c"); wood.addColorStop(1, "#6a3610");
  function gold(px, py, w, h){
    roundRect(px, py, w, h, r*0.05);
    ctx.fillStyle = "#ffcf4a"; ctx.fill(); ctx.strokeStyle = "#8a4d05"; ctx.lineWidth = lw*0.7; ctx.stroke();
  }
  ctx.save(); ctx.translate(x, y); ctx.lineJoin = "round";
  if (glow){
    var g = ctx.createRadialGradient(0, top, 0, 0, top, r*1.8);
    g.addColorStop(0, "rgba(255,226,120," + 0.8*glow + ")"); g.addColorStop(1, "rgba(255,200,60,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, top, r*1.8, 0, 6.283); ctx.fill();
  }
  /* картинки: закрытый сундук и открытый с монетами. Открытый выше из-за
     крышки, поэтому стоят они на одном дне. Пока крышка открывается, закрытый
     сундук подпрыгивает и сменяется открытым */
  if (PIC.chest && PIC.chestOpen){
    var w = r*2.15, bot = w*PIC.chest.height/PIC.chest.width/2, k = open >= 0.5 ? "chestOpen" : "chest";
    var hop = open > 0 && open < 1 ? Math.sin(open*Math.PI)*0.08 : 0;
    ctx.translate(0, bot); ctx.scale(1 - hop*0.5, 1 + hop);
    drawPic(k, 0, -w*PIC[k].height/PIC[k].width/2, w);
    ctx.restore();
    return;
  }
  /* крышка: закрытая лежит на коробе, открытая приподнята и видна ниже */
  ctx.save(); ctx.translate(0, top - open*r*0.42); ctx.scale(1, 1 - 0.4*open);
  ctx.beginPath(); ctx.moveTo(-r, r*0.05); ctx.lineTo(-r, -r*0.3);
  ctx.quadraticCurveTo(-r, -r*0.8, -r*0.5, -r*0.8); ctx.lineTo(r*0.5, -r*0.8);
  ctx.quadraticCurveTo(r, -r*0.8, r, -r*0.3); ctx.lineTo(r, r*0.05); ctx.closePath();
  ctx.fillStyle = wood; ctx.fill(); ctx.strokeStyle = "#3a1c06"; ctx.lineWidth = lw; ctx.stroke();
  gold(-r*0.72, -r*0.79, r*0.2, r*0.8); gold(r*0.52, -r*0.79, r*0.2, r*0.8);
  ctx.restore();
  if (open > 0){                          /* нутро и монеты */
    roundRect(-r*0.92, top - open*r*0.42, r*1.84, open*r*0.42 + r*0.1, r*0.06); ctx.fillStyle = "#2a1406"; ctx.fill();
    for (i=0; i<5; i++) drawCoin((i - 2)*r*0.34, top + (i % 2 ? -0.16 : 0.02)*r*open, r*0.23);
  }
  roundRect(-r, top, r*2, r*0.92, r*0.1); ctx.fillStyle = wood; ctx.fill();
  ctx.strokeStyle = "#3a1c06"; ctx.lineWidth = lw; ctx.stroke();
  gold(-r*0.72, top + r*0.01, r*0.2, r*0.9); gold(r*0.52, top + r*0.01, r*0.2, r*0.9);
  gold(-r*0.2, top - r*0.12, r*0.4, r*0.42);
  ctx.beginPath(); ctx.arc(0, top + r*0.07, r*0.08, 0, 6.283); ctx.fillStyle = "#4a2406"; ctx.fill();
  ctx.restore();
}
