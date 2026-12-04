/* Экраны «Путешествия»: меню, список уровней, заказы над кувшином, панели
   начала, паузы и итогов, лёд, подсказки и сохранённый прогресс.

   Рисуется на той же канве, что и игра, её же функциями. Кнопки объявляются
   прямо при рисовании (hit, btn): что нарисовано последним кадром, то и
   нажимается. Правила уровней — в rules.js, данные — в levels.js. */
"use strict";

var LEVELS_OPEN = 10;                     /* уровней готово; остальные — в итерации 2 */

var SCREEN = "menu";                      /* menu | levels | play */
var PANEL = "";                           /* поверх экрана: intro | pause | win | lose */
var PANEL_T = 0;                          /* секунд с открытия панели */
var PANEL_GUARD = 0.35;                   /* сразу после открытия палец, занятый игрой, не должен ничего нажать */
var UI_FONT = "\"Trebuchet MS\", system-ui, sans-serif";
var ENDLESS = null;                       /* отложенная партия бесконечной игры */

function uiActive(){ return SCREEN !== "play" || PANEL !== ""; }

/* ============== ПРОГРЕСС ==============
   { "1": { s: звёзды, b: меньше всего бросков }, ... } — только пройденные уровни */
var JOURNEY_KEY = "fruitJugJourney";
var PROG = {};
function loadProgress(){
  PROG = {};
  try {
    var o = JSON.parse(storeGet(JOURNEY_KEY) || "{}");
    for (var n=1; n<=LEVELS.length; n++){
      var p = o && o[n];
      if (p && p.s >= 1 && p.s <= 3) PROG[n] = { s: p.s|0, b: p.b|0 };
    }
  } catch(e){}
}
function saveResult(n, stars, used){
  var p = PROG[n];
  PROG[n] = { s: Math.max(stars, p ? p.s : 0), b: p && p.b ? Math.min(used, p.b) : used };
  storeSet(JOURNEY_KEY, JSON.stringify(PROG));
}
function isOpen(n){ return n >= 1 && n <= LEVELS_OPEN && (n === 1 || !!PROG[n-1]); }
/* первый непройденный; после всех — последний */
function nextLevel(){ for (var n=1; n<LEVELS_OPEN; n++) if (!PROG[n]) return n; return LEVELS_OPEN; }
function starSum(){ var s = 0; for (var n=1; n<=LEVELS_OPEN; n++) if (PROG[n]) s += PROG[n].s; return s; }
function stopName(n){ return STOPS[((n-1)/STOP_LEN)|0]; }

/* ============== ПЕРЕХОДЫ ============== */
function uiStart(){ loadProgress(); goMenu(); }
function openPanel(name){ PANEL = name; PANEL_T = 0; HITS = []; keyDir = 0; aiming = false; }

/* В меню стоит тот же кувшин с шестью разными фруктами: сливаться им не с чем */
function showcase(){
  LV = null; reset();
  var put = [[6,-62],[5,66],[4,8],[3,96],[2,-96],[1,30]];
  for (var i=0; i<put.length; i++){
    var x = CX + put[i][1], g = makeFruit(put[i][0], x, 0);
    g.angle = 0; g.y = landingY(x, put[i][0]); pose(g); S.gems.push(g);
    for (var k=0; k<60; k++) physics(1/120);
  }
}
/* уходя из бесконечной игры, партию откладываем — её можно продолжить */
function goMenu(){
  if (SCREEN === "play" && !LV) ENDLESS = !S.over && S.drops > 0 ? S : null;
  showcase();
  SCREEN = "menu"; openPanel("");
}
function goLevels(){
  if (SCREEN === "play") showcase();
  SCREEN = "levels"; openPanel("");
}
function playEndless(){
  LV = null;
  if (ENDLESS){ S = ENDLESS; ENDLESS = null; } else reset();
  SCREEN = "play"; openPanel("");
}
function restartEndless(){ LV = null; reset(); openPanel(""); }
/* again — повторная попытка: заказы игрок уже видел, сразу в игру */
function playLevel(n, again){
  levelStart(LEVELS[n-1]);
  LV.n = n; LV.endT = 0; LV.hint = 0; LV.rung = 0;
  LV.hints = PROG[n] ? [] : HINTS[n] || [];
  for (var i=0; i<LV.need.length; i++){ LV.need[i].at = { x: W/2, y: HUD.y }; LV.need[i].bump = 0; }
  LV.onMerge = fxMerge; LV.onServe = fxServe; LV.onCrack = fxCrack;
  SCREEN = "play"; openPanel(again === true ? "" : "intro");
}
function openPause(){
  if (LV && (LV.won || LV.lost)) return;
  openPanel("pause"); tone(520, 0.10, "sine", 0.07);
}

/* раз в кадр: ждём, пока долетит последний коктейль, и показываем итог */
function uiTick(dt){
  PANEL_T += dt;
  if (!LV || SCREEN !== "play") return;
  var i;
  for (i=0; i<LV.need.length; i++) LV.need[i].bump = Math.max(0, LV.need[i].bump - dt);
  while (LV.hint < LV.hints.length && LV.hints[LV.hint].done()) LV.hint++;
  if (PANEL === "win"){
    /* звёзды загораются по одной */
    while (LV.rung < LV.stars && PANEL_T > 0.35 + LV.rung*0.3){
      var f = [1047,1319,1568][LV.rung++];
      ping(f, 0.5, 0.09, 0); tone(f/2, 0.3, "triangle", 0.06);
    }
    return;
  }
  if (PANEL || !(LV.won || LV.lost)) return;
  LV.endT += dt;
  if (LV.won && !S.flyers.length && LV.endT > 0.9){
    LV.stars = S.drops <= LV.def.stars[0] ? 3 : S.drops <= LV.def.stars[1] ? 2 : 1;
    LV.record = !!PROG[LV.n] && S.drops < PROG[LV.n].b;
    saveResult(LV.n, LV.stars, S.drops);
    openPanel("win"); sfxWin();
  } else if (LV.lost && LV.endT > 0.5){
    openPanel("lose"); sfxOver();
  }
}

/* ============== ЭФФЕКТЫ И ЗВУКИ УРОВНЯ ============== */
function fxMerge(a, b){
  var x = (a.x + b.x)/2, y = (a.y + b.y)/2, t = Math.min(TOP, a.tier + 1);
  ring(x, y, (a.r + b.r)*0.6, FRUITS[t].l);
  S.shake = Math.min(8, 1 + t*1.3);
  sfxShatter(a.tier);
}
function fxServe(n, hit){
  var R = RECIPES[n.id], x = 0, y = 0, i;
  for (i=0; i<hit.length; i++){ x += hit[i].x/hit.length; y += hit[i].y/hit.length; }
  S.flyers.push({ x: x, y: y, t: 0, need: n });
  ring(x, y, 46, [255,255,255]);
  burst(x, y, R.tint[0], 22, 300); burst(x, y, R.tint[1], 22, 220);
  /* надпись не должна уйти за край поля */
  pop(Math.max(120, Math.min(W - 120, x)), y - 46, R.name + "!", "#ffe9c8", 22);
  S.flash = 0.4; S.shake = 6;
  sfxServe();
}
function fxCrack(f){
  burst(f.x, f.y, "#d8f4ff", f.ice ? 14 : 30, f.ice ? 180 : 280);
  ring(f.x, f.y, SHAPES[f.tier].R, [200,240,255]);
  sfxIce(!f.ice);
}
function sfxServe(){
  noise(0.25, 0.07, 0, "bandpass", 900, 1.2);              /* плеснули в бокал */
  var f = [659,880,1109,1319];
  for (var i=0; i<4; i++) tone(f[i], 0.32, "triangle", 0.09, 0.04 + i*0.07);
  ping(2637, 0.5, 0.05, 0.3);
}
function sfxIce(gone){
  noise(0.09, 0.2, 0, "highpass", 3200, 0.8);
  for (var i=0; i<(gone ? 7 : 3); i++) ping(3200 + Math.random()*3400, 0.12 + Math.random()*0.15, 0.035, i*0.03);
}
function sfxWin(){ var f = [523,659,784,1047]; for (var i=0; i<4; i++) tone(f[i], 0.4, "triangle", 0.09, i*0.09); }
function sfxTap(){ ping(1600, 0.2, 0.05, 0); }

/* ============== ПОДСКАЗКИ ==============
   Показываются по очереди, пока игрок не сделает то, о чём речь.
   На уже пройденном уровне их нет. */
var COARSE = typeof matchMedia === "function" && matchMedia("(pointer:coarse)").matches;
function hasTier(t){ for (var i=0; i<S.gems.length; i++) if (S.gems[i].tier === t && !S.gems[i].ice) return true; return false; }
var HINTS = {
  1: [
    { t: COARSE ? "Ведите пальцем и отпустите — фрукт упадёт" : "Наведите мышь и щёлкните — фрукт упадёт",
      done: function(){ return S.drops > 0; } },
    { t: "Бросьте вишню и клубнику рядом: вместе они станут коктейлем", done: function(){ return LV.served > 0; } },
    { t: "Нет клубники? Две вишни рядом сольются в неё", done: function(){ return S.merges > 0 || LV.served > 1; } }
  ],
  2: [{ t: "Две клубники сольются в лайм. Он нужен для лимонада", done: function(){ return hasTier(3) || LV.need[1].left < LV.need[1].total; } }],
  4: [{ t: "Теперь падают и лаймы. Из двух лаймов выйдет апельсин", done: function(){ return hasTier(4) || LV.need[1].left < LV.need[1].total; } }],
  6: [{ t: "Лаймы во льду не работают. Лёд снимет слияние или коктейль вплотную к нему", done: function(){ return LV.thawed > 0; } }]
};
function drawHint(){
  var h = LV.hints[LV.hint];
  if (!h || PANEL || LV.won || LV.lost) return;
  ctx.save();
  ctx.font = "600 16px " + UI_FONT;
  var lines = wrapText(h.t, 250), w = 0, i, lh = 21;
  for (i=0; i<lines.length; i++) w = Math.max(w, ctx.measureText(lines[i]).width);
  var bw = w + 32, bh = lines.length*lh + 20, y = 322 + Math.sin(S.time*2.4)*2;
  roundRect(CX - bw/2, y, bw, bh, 14);
  ctx.fillStyle = "rgba(30,14,5,.8)"; ctx.fill();
  ctx.strokeStyle = "rgba(255,210,130,.6)"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = "#ffeccb"; ctx.textAlign = "center";
  for (i=0; i<lines.length; i++) ctx.fillText(lines[i], CX, y + 25 + i*lh);
  ctx.restore();
}
function wrapText(s, max){
  var words = s.split(" "), out = [], cur = "";
  for (var i=0; i<words.length; i++){
    var next = cur ? cur + " " + words[i] : words[i];
    if (cur && ctx.measureText(next).width > max){ out.push(cur); cur = words[i]; } else cur = next;
  }
  out.push(cur);
  return out;
}

/* ============== ЛЁД ==============
   Гранёный многоугольник, описанный вокруг тела фрукта: граней десять, каждая
   касается тела. Фрукт внутри видно. Второй слой — толще и белее. */
var ICE_SPR = {};
function drawIce(g){
  var key = g.tier + "x" + Math.min(2, g.ice);
  var sp = ICE_SPR[key] || (ICE_SPR[key] = iceSprite(g.tier, Math.min(2, g.ice)));
  ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.angle);
  ctx.drawImage(sp.cv, -sp.b/2, -sp.b/2, sp.b, sp.b);
  ctx.restore();
}
function iceSprite(tier, layers){
  var sh = SHAPES[tier], N = 10, h = [], out = [], i, k;
  for (i=0; i<N; i++){
    var a = (i + 0.25)/N*6.2832, m = 0;
    for (k=0; k<sh.c.length; k++) m = Math.max(m, sh.c[k][0]*Math.cos(a) + sh.c[k][1]*Math.sin(a) + sh.c[k][2]);
    h.push([a, m + (layers > 1 ? 4 : 1)]);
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
    g.addColorStop(0, "rgba(205,242,255," + (layers > 1 ? 0.82 : 0.62) + ")");
    g.addColorStop(0.5, "rgba(98,194,250," + (layers > 1 ? 0.6 : 0.36) + ")");
    g.addColorStop(1, "rgba(36,116,222," + (layers > 1 ? 0.78 : 0.62) + ")");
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
    path(1); ctx.strokeStyle = "rgba(240,252,255,.95)"; ctx.lineWidth = layers > 1 ? 2.6 : 1.8; ctx.stroke();
    star4(-sh.hw*0.5, -sh.top*0.55, 7, 0.95);
    star4(sh.hw*0.55, sh.bot*0.4, 4.5, 0.8);
  }) };
}

/* ============== ЗАКАЗЫ НАД КУВШИНОМ ==============
   Слева запас бросков, справа заказы: фрукты рецепта, сколько осталось, имя.
   Высота та же, что у табличек бесконечной игры, поэтому сцена не сдвигается. */
function drawLevelHud(){
  var u = HUD.u, w = (W - 24)/u, bw = 66, ox = bw + 6, n = LV.need.length, cw = (w - ox)/n, i, k;
  ctx.save();
  ctx.translate(12, HUD.y); ctx.scale(u, u);
  ctx.textBaseline = "alphabetic"; ctx.textAlign = "center";
  sign(0, 0, bw, 52);
  text("БРОСКИ", bw/2, 16, "600 10.5px", "rgba(255,220,160,.8)");
  outlined(String(S.left), bw/2, 42, 25, S.left <= 5 ? "#ff9a8a" : "#fff");
  sign(ox, 0, w - ox, 52);
  for (i=0; i<n; i++){
    var o = LV.need[i], cx = ox + cw*(i + 0.5), R = RECIPES[o.id], left = o.left;
    for (k=0; k<S.flyers.length; k++) if (S.flyers[k].need === o) left++;      /* ещё летят */
    o.at.x = 12 + u*cx; o.at.y = HUD.y + u*20;
    if (i){
      ctx.strokeStyle = "rgba(255,210,150,.22)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(ox + cw*i, 8); ctx.lineTo(ox + cw*i, 44); ctx.stroke();
    }
    ctx.save();
    ctx.translate(cx, 21);
    var full = mixWidth(R.mix, 25) + 30, s = Math.min(1, (cw - 8)/full) * (1 + o.bump*0.5);
    ctx.scale(s, s);
    if (left <= 0) ctx.globalAlpha = 0.45;
    drawMix(R.mix, -full/2, 0, 25);
    ctx.globalAlpha = 1;
    if (left > 0) outlined("×" + left, full/2 - 13, 7, 19, o.bump > 0 ? "#ffd6ea" : "#fff");
    else tick(full/2 - 13, 0, 9);
    ctx.restore();
    fitText(R.name, cx, 45, cw - 8, "600 10.5px", left > 0 ? "rgba(255,230,190,.95)" : "rgba(190,240,170,.8)");
  }
  ctx.restore();
  drawHint();
}
/* фрукты рецепта в ряд с плюсами между ними, от x вправо */
var MIX_GAP = 9;
function mixWidth(mix, size){ return mix.length*size + (mix.length - 1)*MIX_GAP; }
function drawMix(mix, x, y, size){
  for (var i=0; i<mix.length; i++){
    drawFruitIcon(mix[i], x + size/2, y, size, ctx.globalAlpha);
    x += size;
    if (i < mix.length - 1){ text("+", x + MIX_GAP/2, y + 5, "700 13px", "#ffd9a0"); x += MIX_GAP; }
  }
}
function tick(x, y, r){
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fillStyle = "#4da83a"; ctx.fill();
  ctx.strokeStyle = "#fff"; ctx.lineWidth = r*0.28; ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath(); ctx.moveTo(x - r*0.45, y); ctx.lineTo(x - r*0.1, y + r*0.38); ctx.lineTo(x + r*0.48, y - r*0.36); ctx.stroke();
  ctx.restore();
}

/* ============== КИСТИ ИНТЕРФЕЙСА ============== */
function text(s, x, y, font, color){
  ctx.font = font + " " + UI_FONT; ctx.textAlign = "center"; ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function fitText(s, x, y, max, font, color){
  ctx.font = font + " " + UI_FONT;
  var k = Math.min(1, max/ctx.measureText(s).width);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); text(s, 0, 0, font, color); ctx.restore();
}
function outlined(s, x, y, size, color){
  ctx.font = "700 " + size + "px " + UI_FONT; ctx.textAlign = "center";
  ctx.lineWidth = 3; ctx.strokeStyle = "rgba(40,16,4,.6)"; ctx.strokeText(s, x, y);
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function star5(x, y, r, on){
  ctx.beginPath();
  for (var i=0; i<10; i++){
    var a = -Math.PI/2 + i*Math.PI/5, q = i % 2 ? r*0.5 : r;
    ctx[i ? "lineTo" : "moveTo"](x + Math.cos(a)*q, y + Math.sin(a)*q);
  }
  ctx.closePath();
  ctx.lineJoin = "round"; ctx.lineWidth = Math.max(1, r*0.14);
  ctx.fillStyle = on ? "#ffd04a" : "rgba(0,0,0,.35)"; ctx.fill();
  ctx.strokeStyle = on ? "#a85f0c" : "rgba(255,210,150,.28)"; ctx.stroke();
}
function starRow(x, y, r, n){ for (var i=0; i<3; i++) star5(x + (i-1)*r*2.15, y, r, i < n); }
function lock(x, y, s){
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = "rgba(255,220,170,.5)"; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(0, -3, 5.5, Math.PI, 0); ctx.lineTo(5.5, 1); ctx.moveTo(-5.5, -3); ctx.lineTo(-5.5, 1); ctx.stroke();
  roundRect(-8.5, 0, 17, 13, 3); ctx.fillStyle = "rgba(255,220,170,.5)"; ctx.fill();
  ctx.restore();
}

/* Кнопки, нарисованные последним кадром. main — её же нажимает пробел и Enter,
   back — её же нажимает Escape */
var HITS = [];
function hit(x, y, w, h, fn, role){ HITS.push({ x:x, y:y, w:w, h:h, fn:fn, role:role || "" }); }
function btn(x, y, w, h, label, sub, role, fn){
  var main = role === "main", hot = Math.sin(S.time*3)*0.5 + 0.5;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  roundRect(x, y, w, h, Math.min(27, h/2));
  var g = ctx.createLinearGradient(0, y, 0, y + h);
  if (main){ g.addColorStop(0, "#ffa24a"); g.addColorStop(1, "#e0522a"); }
  else { g.addColorStop(0, "#8c5626"); g.addColorStop(1, "#5a3110"); }
  ctx.fillStyle = g; ctx.fill();
  ctx.restore();
  ctx.strokeStyle = main ? "rgba(255,255,255," + (0.3 + 0.3*hot) + ")" : "rgba(255,210,150,.35)";
  ctx.lineWidth = main ? 2 : 1.4; ctx.stroke();
  text(label, x + w/2, y + h/2 + (sub ? -1 : 7), "700 19px", "#fff");
  if (sub) text(sub, x + w/2, y + h/2 + 19, "600 13px", main ? "rgba(255,244,224,.95)" : "rgba(255,225,180,.85)");
  hit(x, y, w, h, fn, role);
}
function uiPress(p){
  if (PANEL && PANEL_T < PANEL_GUARD) return;
  for (var i=HITS.length-1; i>=0; i--) if (inBox(p, HITS[i])){ HITS[i].fn(); return; }
}
function uiKey(e){
  if (PANEL && PANEL_T < PANEL_GUARD) return;
  var role = e.code === "Escape" ? "back" : e.code === "Space" || e.code === "Enter" ? "main" : "";
  if (!role) return;
  e.preventDefault();
  for (var i=0; i<HITS.length; i++) if (HITS[i].role === role){ HITS[i].fn(); return; }
}
function tap(fn){ return function(){ sfxTap(); fn(); }; }

/* ============== ЭКРАНЫ ============== */
function drawUi(){
  if (!uiActive()) return;
  HITS = [];
  ctx.save();
  ctx.textBaseline = "alphabetic";
  if (SCREEN === "menu") drawMenu();
  else if (SCREEN === "levels") drawLevels();
  else {
    ctx.fillStyle = PANEL === "intro" ? "rgba(14,6,2,.6)" : "rgba(14,6,2,.72)"; fillView();
    /* панель чуть вырастает при открытии */
    var e = 1 - Math.pow(1 - Math.min(1, PANEL_T/0.25), 3), k = 0.9 + 0.1*e;
    ctx.globalAlpha = e;
    ctx.translate(240, 400); ctx.scale(k, k); ctx.translate(-240, -400);
    if (PANEL === "intro") drawIntro();
    else if (PANEL === "pause") drawPause();
    else if (PANEL === "win") drawWin();
    else drawLose();
  }
  ctx.restore();
}

function drawMenu(){
  var top = -OY + SAFE_TOP, bot = VH - OY - SAFE_BOT, y = top + Math.max(14, (214 - top - 112)/2);
  /* вывеска на верёвках */
  ctx.strokeStyle = "rgba(200,160,100,.9)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(110, -OY); ctx.lineTo(110, y + 8); ctx.moveTo(370, -OY); ctx.lineTo(370, y + 8); ctx.stroke();
  sign(64, y, 352, 112);
  outlined("Фруктовый", 240, y + 48, 38, "#ffe9a8");
  outlined("кувшин", 240, y + 92, 38, "#ffb3c8");

  var n = nextLevel(), done = !!PROG[LEVELS_OPEN];
  btn(70, bot - 176, 340, 70, "Путешествие",
      (done ? "пройдено" : "уровень " + n) + " · " + starSum() + " из " + LEVELS_OPEN*3 + " звёзд", "main", tap(goLevels));
  btn(70, bot - 92, 340, 70, "Бесконечная игра",
      ENDLESS ? "продолжить: " + ENDLESS.score + " " + plural(ENDLESS.score, "очко", "очка", "очков")
              : best > 0 ? "рекорд: " + best : "на очки", "", tap(playEndless));

  var b = { x: W - 34, y: top + 34, r: 19, u: 1.1 };
  drawSoundBtn(b);
  hit(b.x - 26, b.y - 26, 52, 52, function(){ muted = !muted; if (!muted) sfxTap(); });
}

function drawLevels(){
  ctx.fillStyle = "rgba(14,6,2,.66)"; fillView();
  /* стрелка назад */
  var y = 122;                            /* строка заголовка */
  ctx.beginPath(); ctx.arc(46, y, 21, 0, 6.283); ctx.fillStyle = "rgba(25,12,4,.7)"; ctx.fill();
  ctx.strokeStyle = "rgba(255,210,150,.5)"; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.strokeStyle = "#ffe0b0"; ctx.lineWidth = 3; ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath(); ctx.moveTo(51, y - 9); ctx.lineTo(41, y); ctx.lineTo(51, y + 9); ctx.stroke();
  hit(16, y - 30, 60, 60, tap(goMenu), "back");

  text("Солнечный остров", 240, y + 2, "700 28px", "#fff");
  star5(206, y + 27, 9, true);
  text(starSum() + " из " + LEVELS_OPEN*3, 252, y + 33, "700 16px", "#ffe9a8");

  y += 66;
  var cur = nextLevel(), tw = 76, th = 92, gap = 10, x0 = (W - 5*tw - 4*gap)/2;
  for (var s=0; s*STOP_LEN<LEVELS_OPEN; s++, y+=186){
    panelBg(16, y, W - 32, 168);
    text(STOPS[s], 240, y + 36, "700 19px", "#ffe9a8");
    for (var i=0; i<STOP_LEN; i++) levelTile(s*STOP_LEN + i + 1, x0 + i*(tw + gap), y + 56, tw, th, cur);
  }
  text("Дальше — " + STOPS[s], 240, y + 22, "600 16px", "rgba(255,225,180,.85)");
  text("Уровни 11–25 откроются в следующем обновлении", 240, y + 45, "600 14px", "rgba(255,215,160,.6)");
}
function levelTile(n, x, y, w, h, cur){
  var open = isOpen(n), p = PROG[n], now = n === cur && !p;
  ctx.save();
  if (!open) ctx.globalAlpha = 0.55;
  roundRect(x, y, w, h, 14);
  var g = ctx.createLinearGradient(0, y, 0, y + h);
  if (now){ g.addColorStop(0, "#ffa24a"); g.addColorStop(1, "#e0522a"); }
  else if (open){ g.addColorStop(0, "#9c6230"); g.addColorStop(1, "#633713"); }
  else { g.addColorStop(0, "#3a2414"); g.addColorStop(1, "#26160b"); }
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = now ? "rgba(255,255,255," + (0.5 + 0.35*Math.sin(S.time*3)) + ")" : "rgba(255,210,150,.3)";
  ctx.lineWidth = now ? 2.4 : 1.2; ctx.stroke();
  if (open){
    outlined(String(n), x + w/2, y + 46, 30, "#fff");
    starRow(x + w/2, y + 71, 9, p ? p.s : 0);
    hit(x, y, w, h, tap(function(){ playLevel(n); }), now ? "main" : "");
  } else {
    lock(x + w/2, y + 36, 1.3);
    text(String(n), x + w/2, y + 78, "700 15px", "rgba(255,220,170,.6)");
  }
  ctx.restore();
}

/* строка заказа: бокал, имя, фрукты рецепта, сколько */
function orderRow(y, o, left){
  var R = RECIPES[o.id];
  roundRect(66, y, 348, 70, 14); ctx.fillStyle = "rgba(0,0,0,.26)"; ctx.fill();
  drawCocktail(102, y + 37, 22, R.tint);
  ctx.font = "700 17px " + UI_FONT; ctx.textAlign = "left"; ctx.fillStyle = "#ffeccb";
  ctx.fillText(R.name, 140, y + 26);
  drawMix(R.mix, 140, y + 49, 30);
  outlined("×" + left, 384, y + 45, 27, "#fff");
}
/* за сколько бросков дают звёзды */
function starRule(cx, y, stars, used){
  star5(cx - 36, y - 6, 8, true); star5(cx - 18, y - 6, 8, true); star5(cx, y - 6, 8, stars === 3);
  text("до " + used, cx + 34, y, "600 15px", "rgba(255,230,190,.9)");
}
function drawIntro(){
  var d = LV.def, rows = LV.need.length, h = 282 + rows*78, y = 400 - h/2, i;
  panelBg(44, y, 392, h);
  text("Уровень " + LV.n, 240, y + 46, "700 30px", "#fff");
  text(stopName(LV.n), 240, y + 70, "600 15px", "rgba(255,215,160,.8)");
  for (i=0; i<rows; i++) orderRow(y + 88 + i*78, LV.need[i], LV.need[i].total);
  y += 88 + rows*78;
  text(d.drops + " " + plural(d.drops, "бросок", "броска", "бросков"), 240, y + 24, "700 19px", "#ffe9a8");
  starRule(160, y + 54, 3, d.stars[0]); starRule(318, y + 54, 2, d.stars[1]);
  btn(110, y + 76, 260, 54, "Начать", "", "main", tap(function(){ openPanel(""); }));
  text("К уровням", 240, y + 163, "600 16px", "rgba(255,220,170,.85)");
  hit(160, y + 138, 160, 42, tap(goLevels), "back");
}
function drawPause(){
  panelBg(70, 246, 340, 308);
  text(LV ? "Уровень " + LV.n : "Пауза", 240, 300, "700 30px", "#fff");
  btn(110, 326, 260, 56, "Продолжить", "", "main", tap(function(){ openPanel(""); }));
  btn(110, 396, 260, 56, "Начать заново", "", "", tap(LV ? function(){ playLevel(LV.n, true); } : restartEndless));
  btn(110, 466, 260, 56, LV ? "К уровням" : "В меню", "", "", tap(LV ? goLevels : goMenu));
  hit(0, 0, 0, 0, function(){ openPanel(""); }, "back");
}
function drawWin(){
  var d = LV.def, last = LV.n >= LEVELS_OPEN, i;
  panelBg(54, 196, 372, last ? 408 : 382);
  text("Уровень " + LV.n + " пройден!", 240, 250, "700 28px", "#fff");
  for (i=0; i<3; i++){
    var r = i === 1 ? 44 : 35, x = 240 + (i-1)*92, y = i === 1 ? 314 : 324;
    star5(x, y, r, false);
    var t = Math.min(1, Math.max(0, (PANEL_T - 0.35 - i*0.3)/0.3));
    if (i < LV.stars && t > 0){                  /* с перелётом, как «выдуваются» фрукты */
      star5(x, y, r*(1 + 2.7*Math.pow(t-1, 3) + 1.7*Math.pow(t-1, 2)), true);
      if (t < 1) star4(x, y, r*2*(1 - t), 1 - t);
    }
  }
  text("Потрачено " + S.drops + " " + plural(S.drops, "бросок", "броска", "бросков"), 240, 398, "700 18px", "#ffe9a8");
  var goal = LV.stars < 3 ? d.stars[LV.stars === 2 ? 0 : 1] : 0;
  text(goal ? "На " + (LV.stars + 1) + " звезды нужно уложиться в " + goal : LV.record ? "Новый личный рекорд!" : "Гости в восторге!",
       240, 423, "600 14px", goal ? "rgba(255,215,160,.75)" : "#9dffcf");
  btn(110, 446, 260, 56, last ? "К уровням" : "Дальше", "", "main", tap(last ? goLevels : function(){ playLevel(LV.n + 1); }));
  if (last) text("Это пока последний уровень", 240, 530, "600 14px", "rgba(255,215,160,.75)");
  var by = last ? 544 : 516;
  text("Ещё раз", last ? 240 : 170, by + 29, "600 16px", "rgba(255,220,170,.85)");
  hit(last ? 170 : 100, by, 140, 46, tap(function(){ playLevel(LV.n, true); }));
  if (!last){
    text("К уровням", 310, by + 29, "600 16px", "rgba(255,220,170,.85)");
  }
  hit(last ? 0 : 240, by, last ? 0 : 140, 46, tap(goLevels), "back");
}
function drawLose(){
  var rest = LV.need.filter(function(o){ return o.left > 0; }), h = 232 + rest.length*78, y = 400 - h/2, i;
  panelBg(44, y, 392, h);
  text(LV.lost === "overflow" ? "Кувшин переполнен" : "Броски кончились", 240, y + 50, "700 28px", "#fff");
  text("Гости не дождались:", 240, y + 78, "600 15px", "rgba(255,215,160,.8)");
  for (i=0; i<rest.length; i++) orderRow(y + 94 + i*78, rest[i], rest[i].left);
  y += 94 + rest.length*78;
  btn(110, y + 14, 260, 56, "Ещё раз", "", "main", tap(function(){ playLevel(LV.n, true); }));
  text("К уровням", 240, y + 109, "600 16px", "rgba(255,220,170,.85)");
  hit(160, y + 82, 160, 46, tap(goLevels), "back");
}
