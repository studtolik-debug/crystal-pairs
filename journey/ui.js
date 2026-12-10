/* Экраны «Путешествия»: меню, список уровней, книга рецептов, заказ дня,
   сундуки, заказы над кувшином, предметы с собой, панели начала, паузы и
   итогов, подсказки и сохранённый прогресс.

   Рисуется на той же канве, что и игра, её же функциями. Кнопки объявляются
   прямо при рисовании (hit, btn): что нарисовано последним кадром, то и
   нажимается. Правила уровней — в rules.js, данные — в levels.js и daily.js,
   жизни, монеты и дни подряд — в wallet.js, лёд и предметы рисует art.js.

   Заказ дня — тоже уровень: у него LV.n = 0, а LV.day — номер дня. */
"use strict";

var SCREEN = "menu";                      /* menu | levels | book | play */
var PANEL = "";                           /* поверх экрана: intro | pause | win | lose | wait (нет жизней) | lives | day | chest */
var PANEL_T = 0;                          /* секунд с открытия панели */
var PANEL_GUARD = 0.35;                   /* сразу после открытия палец, занятый игрой, не должен ничего нажать */
var ENDLESS = null;                       /* отложенная партия бесконечной игры */

function uiActive(){ return SCREEN !== "play" || PANEL !== ""; }

/* ============== ПРОГРЕСС ==============
   { "1": { s: звёзды, b: меньше всего бросков }, ... } — только пройденные уровни */
var JOURNEY_KEY = "fruitJugJourney";
var PROG = {};
var DEBUG_KEY = "fruitJugDebug";
function loadProgress(){
  DEBUG = storeGet(DEBUG_KEY) === "1";
  PROG = {};
  try {
    var o = JSON.parse(storeGet(slot(JOURNEY_KEY)) || "{}");
    for (var n=1; n<=LEVELS.length; n++){
      var p = o && o[n];
      if (p && p.s >= 1 && p.s <= 3) PROG[n] = { s: p.s|0, b: p.b|0 };
    }
  } catch(e){}
  loadBook();
  loadWallet(PROG);
}
function saveResult(n, stars, used){
  var p = PROG[n];
  PROG[n] = { s: Math.max(stars, p ? p.s : 0), b: p && p.b ? Math.min(used, p.b) : used };
  storeSet(slot(JOURNEY_KEY), JSON.stringify(PROG));
}
function isOpen(n){ return n >= 1 && n <= LEVELS.length && (DEBUG || n === 1 || !!PROG[n-1]); }
/* первый непройденный; после всех — последний */
function nextLevel(){ for (var n=1; n<LEVELS.length; n++) if (!PROG[n]) return n; return LEVELS.length; }
function starSum(){ var s = 0; for (var n=1; n<=LEVELS.length; n++) if (PROG[n]) s += PROG[n].s; return s; }
function stopName(n){ return STOPS[((n-1)/STOP_LEN)|0]; }

/* Книга рецептов: сколько каждого коктейля приготовлено, { breeze: 12, ... }.
   Рецепт открывается с первого бокала, даже если уровень потом проигран. */
var BOOK_KEY = "fruitJugBook";
var BOOK = {};
function loadBook(){
  BOOK = {};
  try {
    var o = JSON.parse(storeGet(slot(BOOK_KEY)) || "{}");
    for (var id in RECIPES) if (o && o[id] > 0) BOOK[id] = o[id]|0;
  } catch(e){}
  /* уровни, пройденные до появления книги */
  for (var n=1; n<=LEVELS.length; n++) if (PROG[n]) LEVELS[n-1].orders.forEach(function(q){ BOOK[q[0]] = Math.max(BOOK[q[0]] || 0, q[1]); });
}
function addToBook(id){ BOOK[id] = (BOOK[id] || 0) + 1; storeSet(slot(BOOK_KEY), JSON.stringify(BOOK)); }
/* рецепты острова по порядку появления: [id, первый уровень] */
var BOOK_LIST = [];
LEVELS.forEach(function(d, i){
  d.orders.forEach(function(q){
    if (!BOOK_LIST.some(function(b){ return b[0] === q[0]; })) BOOK_LIST.push([q[0], i + 1]);
  });
});
/* какие предметы приходят на уровне: подарок и очередь */
function levelItems(def){ return (def.gift ? [def.gift] : []).concat(def.items || []); }
/* уровень, на котором предмет встречается впервые */
var ITEM_FROM = {};
LEVELS.forEach(function(d, i){ levelItems(d).forEach(function(id){ ITEM_FROM[id] = ITEM_FROM[id] || i + 1; }); });
function newItems(n, def){
  return levelItems(def).filter(function(id){ return n ? ITEM_FROM[id] === n : !PROG[ITEM_FROM[id]]; });
}

/* ============== ОТЛАДКА ==============
   Семь быстрых нажатий на вывеску в меню. В отладке нажатие на монеты добавляет
   сотню, а в окне жизней появляется строка, которая даёт все жизни или отнимает их. */
var SIGN = { n: 0, t: 0 };
function tapSign(){
  var t = performance.now();
  SIGN.n = t - SIGN.t < 700 ? SIGN.n + 1 : 1; SIGN.t = t;
  if (SIGN.n >= 7){ SIGN.n = 0; setDebug(!DEBUG); }
}
function setDebug(on){ storeSet(DEBUG_KEY, on ? "1" : ""); loadProgress(); sfxWin(); }
function debugLives(){ WALLET.lives = WALLET.lives < ECON.lives ? ECON.lives : 0; WALLET.at = Date.now(); saveWallet(); }
function debugCoins(){ WALLET.coins += 100; saveWallet(); }
function debugDay(){ DAY_SHIFT++; openPanel(""); }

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
function goBook(){ SCREEN = "book"; openPanel(""); }
function playEndless(){
  LV = null;
  if (ENDLESS){ S = ENDLESS; ENDLESS = null; } else reset();
  SCREEN = "play"; openPanel("");
}
function restartEndless(){ LV = null; reset(); openPanel(""); }
/* again — повторная попытка: заказы игрок уже видел, сразу в игру */
var WANT = 1;                             /* на какой уровень не хватило жизни */
function playLevel(n, again){
  walletTick();
  if (!WALLET.lives){
    if (SCREEN !== "levels") goLevels();
    WANT = n; openPanel("wait");
    return;
  }
  beginLevel(n, LEVELS[n-1], again);
}
/* Заказ дня открывается после второй остановки: к этому времени игрок знает
   слияния, рецепты и лёд. Повтор после полуночи доигрывает вчерашний заказ. */
var DAY_FROM = 10;
function dayOpen(){ return isOpen(DAY_FROM + 1); }
function playDay(again){
  var t = again === true ? LV.day : today();
  dayStart(t);
  beginLevel(0, dayOrder(t), again);
  LV.day = t;
}
function beginLevel(n, def, again){
  levelStart(def, helpDrops(n));
  LV.kit = kitFor(def);
  LV.gifts = newItems(n, def);
  LV.n = n; LV.endT = 0; LV.rung = 0; LV.shakeBump = 0; LV.used = {}; LV.mixed = 0;
  LV.fresh = {};                          /* рецепты, которых ещё нет в книге: на панели начала у них пометка */
  LV.need.forEach(function(o){ LV.fresh[o.id] = !BOOK[o.id]; });
  LV.hints = !n || PROG[n] ? [] : (HINTS[n] || []).slice();
  for (var i=0; i<LV.need.length; i++){ LV.need[i].at = { x: W/2, y: HUD.y }; LV.need[i].bump = 0; }
  LV.onMerge = fxMerge; LV.onServe = fxServe; LV.onCrack = fxCrack; LV.onItem = fxItem; LV.onTake = fxTake;
  SCREEN = "play"; openPanel(again === true ? "" : "intro");
}
function restart(){ if (LV.n) playLevel(LV.n, true); else playDay(true); }
function leave(){ if (LV.n) goLevels(); else goMenu(); }
function openPause(){
  if (LV && (LV.won || LV.lost)) return;
  openPanel("pause"); tone(520, 0.10, "sine", 0.07);
}
/* Бросить начатый уровень — то же, что проиграть. Закрытая игра проигрышем не
   считается: телефон мог выгрузить её сам. */
function giveUp(){ if (LV && LV.touched && !LV.won && !LV.lost) walletLose(LV.n); }
/* «+5 бросков»: партия идёт дальше, жизнь и счёт неудач возвращаются */
function buyExtra(){
  if (!walletPay(ECON.extra)) return;
  walletUndo(LV.n);
  levelMore(ECON.extraDrops); LV.endT = 0;
  openPanel(""); sfxCoin();
  pop(CX, 330, "+" + ECON.extraDrops + " бросков", "#ffe07a", 26);
}

/* жизнь за монеты: панель остаётся, и на ней оживает кнопка игры */
function buyLife(){ if (walletBuyLife()) sfxCoin(); }
function lifeBtn(y){
  var rich = WALLET.coins >= ECON.life;
  btn(110, y, 260, 56, "Купить жизнь", ECON.life + " монет, у вас " + WALLET.coins, "main", rich ? tap(buyLife) : null);
  if (rich) HITS[HITS.length-1].role = "";     /* пробел и Enter монеты не тратят */
}

/* раз в кадр: ждём, пока долетит последний коктейль, и показываем итог */
function uiTick(dt){
  PANEL_T += dt;
  walletTick();
  if (!LV || SCREEN !== "play") return;
  var i;
  for (i=0; i<LV.need.length; i++) LV.need[i].bump = Math.max(0, LV.need[i].bump - dt);
  LV.shakeBump = Math.max(0, LV.shakeBump - dt);
  LV.hints = LV.hints.filter(function(h){ return !h.done(); });
  for (i=0; i<S.flyers.length; i++){
    var c = S.flyers[i];                  /* шейкер домешал — коктейль вылетает из него */
    if (c.wait && c.t >= 0){ c.wait = false; fxPour(c.need, c.x, c.y); }
  }
  if (PANEL === "win"){
    /* звёзды загораются по одной */
    while (LV.rung < LV.stars && PANEL_T > 0.35 + LV.rung*0.3){
      var f = [1047,1319,1568][LV.rung++];
      ping(f, 0.5, 0.09, 0); tone(f/2, 0.3, "triangle", 0.06);
    }
    if (LV.pay && !LV.paid && PANEL_T > payT()){ LV.paid = true; sfxCoin(); }
    return;
  }
  if (PANEL || !(LV.won || LV.lost)) return;
  LV.endT += dt;
  if (LV.won && !S.flyers.length && LV.endT > 0.9){
    if (!LV.n){
      LV.stars = 0;
      LV.pay = dayWin(LV.day);
      openPanel("win"); sfxWin();
      return;
    }
    LV.stars = S.drops <= LV.def.stars[0] ? 3 : S.drops <= LV.def.stars[1] ? 2 : 1;
    LV.record = !!PROG[LV.n] && S.drops < PROG[LV.n].b;
    LV.pay = walletWin(LV.n, PROG[LV.n] ? PROG[LV.n].s : 0, LV.stars);
    saveResult(LV.n, LV.stars, S.drops);
    openPanel("win"); sfxWin();
  } else if (LV.lost && LV.endT > 0.5){
    walletLose(LV.n);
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
function fxServe(n, hit, byShaker){
  var x = 0, y = 0, i;
  addToBook(n.id);
  if (byShaker){
    /* фрукты летят в шейкер, он встряхивает, и только потом вылетает бокал */
    LV.mixed++;
    for (i=0; i<hit.length; i++) S.flyers.push({ x: hit[i].x, y: hit[i].y, t: 0, icon: hit[i].tier, to: SHAKER_AT });
    S.flyers.push({ x: SHAKER_AT.x, y: SHAKER_AT.y, t: -1.5, need: n, wait: true });
    sfxShake();
    return;
  }
  for (i=0; i<hit.length; i++){ x += hit[i].x/hit.length; y += hit[i].y/hit.length; }
  S.flyers.push({ x: x, y: y, t: 0, need: n });
  fxPour(n, x, y);
}
function fxPour(n, x, y){
  var R = RECIPES[n.id];
  ring(x, y, 46, [255,255,255]);
  burst(x, y, R.tint[0], 22, 300); burst(x, y, R.tint[1], 22, 220);
  /* надпись не должна уйти за край поля */
  pop(Math.max(120, Math.min(W - 120, x)), y - 46, R.name + "!", "#ffe9c8", 22);
  S.flash = 0.4; S.shake = 6;
  sfxServe();
}
function fxItem(it, hit){
  LV.used[it.tier] = (LV.used[it.tier] || 0) + 1;
  if (it.tier === IT_SHAKER){
    S.flyers.push({ x: it.x, y: it.y, t: 0, icon: IT_SHAKER, to: SHAKER_AT });
    ring(it.x, it.y, it.r, [230,245,255]);
    noise(0.12, 0.12, 0, "highpass", 2600, 0.8); ping(1500, 0.4, 0.06, 0.02);
    return;
  }
  shatter(it);
  if (it.tier === IT_STAR){
    var at = hit || it;
    ring(at.x, at.y, at.r*1.3, [255,236,130]);
    burst(at.x, at.y, "#ffe45c", 34, 320); burst(at.x, at.y, "#fff8c8", 16, 180);
    S.flash = 0.35; S.shake = 5;
    for (var i=0; i<6; i++) ping(1047*Math.pow(1.19, i), 0.35, 0.05, i*0.05);
    return;
  }
  ring(it.x, it.y, CHILI_REACH*0.75, [255,120,40]);
  burst(it.x, it.y, "#ff7a1c", 46, 430); burst(it.x, it.y, "#ffd24a", 26, 300); burst(it.x, it.y, "#ff2a12", 26, 220);
  S.flash = 0.55; S.shake = 10;
  noise(0.5, 0.2, 0, "lowpass", 900, 0.7); noise(0.7, 0.07, 0.08, "highpass", 4200, 0.6);      /* вспышка и шипение */
  tone(120, 0.3, "sine", 0.12);
}
/* брошен предмет с собой: только теперь он стоит монет */
function fxTake(){
  walletPay(ECON.item); sfxCoin();
  pop(KIT_X + 22, KIT_Y - 44, "−" + ECON.item, "#ffe07a", 20);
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
function sfxShake(){ for (var i=0; i<5; i++){ noise(0.07, 0.11, 0.5 + i*0.13, "highpass", 3000, 1); ping(2100 + (i%2)*500, 0.09, 0.03, 0.5 + i*0.13); } }
function sfxIce(gone){
  noise(0.09, 0.2, 0, "highpass", 3200, 0.8);
  for (var i=0; i<(gone ? 7 : 3); i++) ping(3200 + Math.random()*3400, 0.12 + Math.random()*0.15, 0.035, i*0.03);
}
function sfxWin(){ var f = [523,659,784,1047]; for (var i=0; i<4; i++) tone(f[i], 0.4, "triangle", 0.09, i*0.09); }
function sfxCoin(){ ping(1976, 0.12, 0.07, 0); ping(2637, 0.4, 0.07, 0.07); }
function sfxTap(){ ping(1600, 0.2, 0.05, 0); }

/* ============== ПОДСКАЗКИ ==============
   Показывается первая из списка, у которой нет условия when или оно выполнено.
   Пропадает, когда игрок сделал то, о чём речь (done). На пройденном уровне
   подсказок нет. */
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
  6: [{ t: "Лаймы во льду не работают. Лёд снимет слияние или коктейль вплотную к нему", done: function(){ return LV.thawed > 0; } }],
  11: [
    { t: "Карамбола — подарок, броска не стоит. Фрукт, которого она коснётся, станет на ступень крупнее",
      when: function(){ return S.queue[0] === IT_STAR; }, done: function(){ return LV.used[IT_STAR] > 0; } },
    { t: "Дракону нужен драгонфрукт. Он выходит из двух апельсинов", done: function(){ return hasTier(5) || S.drops > 8; } }
  ],
  12: [{ t: "Карамболу теперь можно взять за монеты: она слева от кувшина. Передумали — нажмите ещё раз",
         when: function(){ return WALLET.coins >= ECON.item || LV.hand; }, done: function(){ return LV.gone.star || S.drops > 6; } }],
  16: [
    { t: "Шейкер — подарок. Бросьте его куда угодно: следующий коктейль он смешает сам",
      when: function(){ return S.queue[0] === IT_SHAKER; }, done: function(){ return LV.used[IT_SHAKER] > 0; } },
    { t: "Шейкер ждёт, пока в кувшине окажутся все фрукты заказа. Касаться им не нужно",
      when: function(){ return LV.shake > 0; }, done: function(){ return LV.mixed > 0; } },
    { t: "В рецепте три фрукта. Хватит, чтобы один из них касался двух других", done: function(){ return LV.served > 0; } }
  ],
  21: [
    { t: "Перец — подарок. Он растопит весь лёд рядом, а с остального снимет слой",
      when: function(){ return S.queue[0] === IT_CHILI; }, done: function(){ return LV.used[IT_CHILI] > 0; } },
    { t: "Этот лёд толще обычного: его нужно расколоть трижды", done: function(){ return LV.thawed > 0 || S.gems.some(function(g){ return g.ice && g.ice < 3; }); } }
  ],
  22: [{ t: "Перец теперь можно взять за монеты: он слева от кувшина. Пока есть лёд",
         when: function(){ return WALLET.coins >= ECON.item || LV.hand; }, done: function(){ return LV.gone.chili || S.drops > 6; } }],
  23: [{ t: "Для «Солнечного пляжа» нужен ананас. Он выходит из двух драгонфруктов", done: function(){ return hasTier(6) || S.drops > 10; } }]
};
function curHint(){
  for (var i=0; i<LV.hints.length; i++) if (!LV.hints[i].when || LV.hints[i].when()) return LV.hints[i];
}
function drawHint(){
  var h = curHint();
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
  drawCharged();
  drawKit();
  drawHint();
}
/* Заряженный шейкер висит справа от горлышка и ждёт фрукты заказа */
var SHAKER_AT = { x: 428, y: 182 };
function drawCharged(){
  var n = LV.shake, busy = false, i;
  for (i=0; i<S.flyers.length; i++){
    var f = S.flyers[i];
    if (f.icon === IT_SHAKER) n--;        /* ещё летит сюда */
    if (f.wait) busy = true;              /* мешает: правила его уже потратили */
  }
  if (n <= 0 && !busy) return;
  var x = SHAKER_AT.x, y = SHAKER_AT.y + Math.sin(S.time*2.6)*2, k = 1 + LV.shakeBump*0.5;
  if (busy){ x += Math.sin(S.time*44)*4; y += Math.cos(S.time*37)*5; }
  ctx.save();
  ctx.translate(x, y); ctx.scale(k, k);
  drawFruit(IT_SHAKER, 0, 0, 26, busy ? Math.sin(S.time*40)*0.25 : Math.sin(S.time*2)*0.08, 1, itemGlow(IT_SHAKER));
  if (n > 1) outlined("×" + n, 22, 24, 16, "#fff");
  ctx.restore();
}
/* Предметы с собой стоят слева от горлышка: нажал — предмет в руке вместо фрукта,
   нажал ещё раз — вернулся. Монеты уходят при броске. Свои только те предметы,
   с которыми игрок уже прошёл уровень; перец нужен лишь там, где есть лёд. */
var KIT_X = 42, KIT_Y = 136, KIT_STEP = 70;
function kitFor(def){
  return Object.keys(ITEMS).filter(function(id){ return (DEBUG || PROG[ITEM_FROM[id]]) && (id !== "chili" || def.ice); });
}
/* почему предмет сейчас нельзя взять; пустая строка — можно */
function kitBar(id){
  if (!itemUseful(id)) return id === "chili" ? "Льда больше нет" : "Кувшин ещё пуст";
  return WALLET.coins < ECON.item ? "Не хватает монет" : "";
}
function drawKit(){
  if (!LV.kit.length) return;
  ctx.save();
  ctx.textBaseline = "alphabetic";
  pill(KIT_X - 32, KIT_Y - 42, "coin", String(WALLET.coins), -1);
  for (var i=0; i<LV.kit.length; i++){
    var id = LV.kit[i], y = KIT_Y + i*KIT_STEP, held = LV.hand === id, gone = LV.gone[id], off = !held && (gone || kitBar(id));
    ctx.globalAlpha = off ? 0.5 : 1;
    if (!drawPic("buttonRound", KIT_X, y, 58)){
      ctx.beginPath(); ctx.arc(KIT_X, y, 25, 0, 6.283);
      ctx.fillStyle = held ? "rgba(190,110,20,.85)" : "rgba(25,12,4,.7)"; ctx.fill();
    }
    if (held || !PIC.buttonRound){        /* предмет в руке — золотое кольцо */
      ctx.beginPath(); ctx.arc(KIT_X, y, 25, 0, 6.283);
      ctx.strokeStyle = held ? "#ffe07a" : "rgba(255,210,150,.5)"; ctx.lineWidth = held ? 3 : 1.4; ctx.stroke();
    }
    drawFruit(ITEMS[id].tier, KIT_X, y, 17, 0, 1, 0);
    if (gone) tick(KIT_X, y + 34, 8);
    else if (held) outlined("в руке", KIT_X, y + 40, 13, "#ffe9a8");
    else { drawCoin(KIT_X - 12, y + 35, 7); outlined(String(ECON.item), KIT_X + 7, y + 40, 14, "#fff"); }
  }
  ctx.restore();
}
function tapKit(p){
  for (var i=0; i<LV.kit.length; i++){
    var y = KIT_Y + i*KIT_STEP, id = LV.kit[i];
    if (Math.abs(p.x - KIT_X) > 36 || p.y < y - 30 || p.y > y + 40) continue;
    var why = LV.gone[id] ? "Один раз за попытку" : LV.hand === id ? "" : kitBar(id);
    if (why){ pop(KIT_X + 112, y, why, "#ffc9b0", 17); tone(220, 0.12, "sine", 0.07); }
    else { levelTake(id); sfxTap(); }
    return true;
  }
  return false;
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
  if (drawPic("check", x, y, r*2.3)) return;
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
function outlined(s, x, y, size, color, family){
  ctx.font = "700 " + size + "px " + (family || UI_FONT); ctx.textAlign = "center";
  ctx.lineWidth = 3; ctx.strokeStyle = "rgba(40,16,4,.6)"; ctx.strokeText(s, x, y);
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function star5(x, y, r, on){
  if (drawPic(on ? "star" : "starEmpty", x, y - r*0.08, r*2.05)) return;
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
  if (drawPic("lock", x, y + 2*s, 23*s)) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = "rgba(255,220,170,.5)"; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(0, -3, 5.5, Math.PI, 0); ctx.lineTo(5.5, 1); ctx.moveTo(-5.5, -3); ctx.lineTo(-5.5, 1); ctx.stroke();
  roundRect(-8.5, 0, 17, 13, 3); ctx.fillStyle = "rgba(255,220,170,.5)"; ctx.fill();
  ctx.restore();
}

/* плашка со значком: жизни или монеты. align: -1 — x это левый край, 0 — середина, 1 — правый край */
function pill(x, y, icon, label, align){
  ctx.font = "700 16px " + UI_FONT;
  var tw = ctx.measureText(label).width, w = tw + 42;
  x -= w*(align + 1)/2;
  roundRect(x, y - 14, w, 28, 14); ctx.fillStyle = "rgba(25,12,4,.74)"; ctx.fill();
  ctx.strokeStyle = "rgba(255,210,150,.35)"; ctx.lineWidth = 1.2; ctx.stroke();
  if (icon === "coin") drawCoin(x + 17, y, 9.5); else drawHeart(x + 17, y, 9, WALLET.lives ? 1 : lifePart());
  text(label, x + 30 + tw/2, y + 5.5, "700 16px", "#fff");
  if (DEBUG && icon === "coin" && SCREEN !== "play") hit(x, y - 20, w, 40, tap(debugCoins));
  return w;
}
/* нажатие открывает окно жизней */
function livesPill(x, y, align){
  var w = pill(x, y, "heart", WALLET.lives + (WALLET.lives < ECON.lives ? " · " + clockText(lifeWait(WALLET.lives + 1)) : ""), align);
  hit(x - w*(align + 1)/2, y - 20, w, 40, tap(function(){ openPanel("lives"); }));
  return w;
}
/* какая часть следующей жизни уже вернулась */
function lifePart(){ return WALLET.lives >= ECON.lives ? 0 : 1 - lifeWait(WALLET.lives + 1)/ECON.lifeMs; }
/* 24:59, а от часа — 1 ч 52 мин */
function clockText(ms){
  var s = Math.ceil(ms/1000), m = Math.floor(s/60);
  if (m >= 60) return Math.floor(m/60) + " ч " + (m % 60) + " мин";
  return m + ":" + (s % 60 < 10 ? "0" : "") + s % 60;
}
/* Все жизни в ряд. drop — сердце, которое только что потрачено, сжимается на глазах */
function heartRow(y, r, drop){
  for (var i=0; i<ECON.lives; i++){
    var x = 240 + (i - (ECON.lives - 1)/2)*r*2.9;
    drawHeart(x, y, r, i < WALLET.lives ? 1 : i === WALLET.lives ? lifePart() : 0);
    var t = drop && i === WALLET.lives ? Math.min(1, Math.max(0, (PANEL_T - 0.35)/0.45)) : 1;
    if (t < 1){ ctx.save(); ctx.globalAlpha *= 1 - t; drawHeart(x, y + t*t*26, r*(1 + 0.25*Math.sin(t*3.14)), 1); ctx.restore(); }
  }
}

/* Кнопки, нарисованные последним кадром. main — её же нажимает пробел и Enter,
   back — её же нажимает Escape */
var HITS = [];
function hit(x, y, w, h, fn, role){ HITS.push({ x:x, y:y, w:w, h:h, fn:fn, role:role || "" }); }
/* без fn кнопка бледная и не нажимается */
function btn(x, y, w, h, label, sub, role, fn){
  var main = role === "main", hot = Math.sin(S.time*3)*0.5 + 0.5, a = ctx.globalAlpha;
  if (!fn){ ctx.globalAlpha = a*0.6; main = false; }
  if (drawFrame(main ? "buttonMain" : "button", x, y, w, h, h/144)){
    if (main){                            /* главная кнопка мягко вспыхивает */
      roundRect(x + 6, y + 5, w - 12, h*0.62, h*0.31);
      ctx.fillStyle = "rgba(255,255,255," + 0.16*hot + ")"; ctx.fill();
    }
  } else {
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
  }
  ctx.save();
  if (PIC.button){                        /* на светлой кнопке-картинке буквам нужна тень */
    ctx.shadowColor = "rgba(70,25,0,.75)"; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1;
  }
  fitText(label, x + w/2, y + h/2 + (sub ? -1 : 7), w - 24, "700 19px", "#fff");
  if (sub) fitText(sub, x + w/2, y + h/2 + 19, w - 24, "600 13px", main ? "rgba(255,244,224,.95)" : "rgba(255,225,180,.85)");
  ctx.restore();
  ctx.globalAlpha = a;
  if (fn) hit(x, y, w, h, fn, role);
}
function link(label, x, y, fn, role){
  text(label, x, y, "600 16px", "rgba(255,220,170,.85)");
  hit(x - 80, y - 29, 160, 46, tap(fn), role);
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
  else if (SCREEN === "book") drawBook();
  if (PANEL){
    HITS = [];                            /* под панелью ничего не нажимается */
    ctx.fillStyle = PANEL === "intro" ? "rgba(14,6,2,.6)" : "rgba(14,6,2,.72)"; fillView();
    /* панель чуть вырастает при открытии */
    var e = 1 - Math.pow(1 - Math.min(1, PANEL_T/0.25), 3), k = 0.9 + 0.1*e;
    ctx.globalAlpha = e;
    ctx.translate(240, 400); ctx.scale(k, k); ctx.translate(-240, -400);
    if (PANEL === "intro") drawIntro();
    else if (PANEL === "pause") drawPause();
    else if (PANEL === "win") drawWin();
    else if (PANEL === "wait") drawWait();
    else if (PANEL === "lives") drawLives();
    else if (PANEL === "day") drawDay();
    else if (PANEL === "chest") drawChestPanel();
    else drawLose();
  }
  ctx.restore();
}

function drawMenu(){
  var top = -OY + SAFE_TOP, bot = VH - OY - SAFE_BOT, y = top + Math.max(14, (214 - top - 112)/2);
  /* вывеска на верёвках */
  ctx.strokeStyle = "rgba(200,160,100,.9)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(110, -OY); ctx.lineTo(110, y + 8); ctx.moveTo(370, -OY); ctx.lineTo(370, y + 8); ctx.stroke();
  if (!drawTitleSign(240, y + 56)) drawTitlePlain(240, y + 56);
  hit(64, y, 352, 112, tapSign);
  if (DEBUG) btn(120, y + 122, 240, 48, "Отладка включена", "нажмите, чтобы выключить", "", function(){ setDebug(false); });

  var n = nextLevel(), done = !!PROG[LEVELS.length];
  btn(40, bot - 176, 400, 70, "Путешествие",
      (done ? "пройдено" : "уровень " + n) + " · " + starSum() + " из " + LEVELS.length*3 + " звёзд", "main", tap(goLevels));
  drawDayButton(40, bot - 92, 196, 70);
  btn(244, bot - 92, 196, 70, "Бесконечная игра",
      ENDLESS ? "продолжить: " + ENDLESS.score + " " + plural(ENDLESS.score, "очко", "очка", "очков")
              : best > 0 ? "рекорд: " + best : "на очки", "", tap(playEndless));

  pill(22 + livesPill(14, top + 28, -1), top + 28, "coin", String(WALLET.coins), -1);
  var b = { x: W - 34, y: top + 34, r: 19, u: 1.1 };
  drawSoundBtn(b);
  hit(b.x - 26, b.y - 26, 52, 52, function(){ muted = !muted; if (!muted) sfxTap(); });
}

function drawDayButton(x, y, w, h){
  if (!dayOpen()){ btn(x, y, w, h, "Заказ дня", "после уровня " + DAY_FROM, "", null); return; }
  var s = dayState();
  if (s.done){ btn(x, y, w, h, "Заказ дня", "новый через " + clockText(dayWait()), "", tap(function(){ openPanel("day"); })); return; }
  btn(x, y, w, h, "Заказ дня", DAY_THEMES[weekday(today())].name, "", tap(playDay));
  /* сегодня ещё не выполнен: на уголке награда */
  var k = 1 + 0.05*Math.sin(S.time*4);
  ctx.save(); ctx.translate(x + 38, y); ctx.scale(k, k);
  roundRect(-32, -13, 64, 26, 13); ctx.fillStyle = "#ffd04a"; ctx.fill();
  ctx.strokeStyle = "#8a4d05"; ctx.lineWidth = 1.4; ctx.stroke();
  drawCoin(-16, 0, 8.5); text("+" + dayCoins(s.n + 1), 10, 5.5, "700 15px", "#5a3110");
  ctx.restore();
}

/* шапка списка и книги: стрелка назад, заголовок, строка под ним.
   Возвращает y, с которого начинается содержимое */
function header(title, back){
  var y = -OY + SAFE_TOP + 40;
  ctx.fillStyle = "rgba(14,6,2,.66)"; fillView();
  disc(44, y);
  if (!drawPic("back", 43, y, 28)){
    ctx.strokeStyle = "#ffe0b0"; ctx.lineWidth = 3; ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(49, y - 9); ctx.lineTo(39, y); ctx.lineTo(49, y + 9); ctx.stroke();
  }
  hit(14, y - 30, 60, 60, tap(back), "back");
  text(title, 240, y + 4, "700 28px", "#fff");
  return y + 44;
}
function disc(x, y){
  if (drawPic("buttonRound", x, y, 50)) return;
  ctx.beginPath(); ctx.arc(x, y, 22, 0, 6.283); ctx.fillStyle = "rgba(25,12,4,.7)"; ctx.fill();
  ctx.strokeStyle = "rgba(255,210,150,.5)"; ctx.lineWidth = 1.4; ctx.stroke();
}
/* Пять остановок делят высоту экрана поровну: на 3:5 тесно, на вытянутом
   телефоне просторно, прокрутки нет нигде */
function drawLevels(){
  var y = header("Солнечный остров", goMenu), hy = y - 44, bot = VH - OY - SAFE_BOT - 12;
  livesPill(122, hy + 30, 0);
  star5(206, hy + 29, 9, true);
  text(starSum() + " из " + LEVELS.length*3, 252, hy + 35, "700 16px", "#ffe9a8");
  pill(352, hy + 30, "coin", String(WALLET.coins), 0);
  y += 8;
  /* книга рецептов */
  disc(W - 44, hy);
  bookIcon(W - 44, hy);
  hit(W - 74, hy - 30, 60, 60, tap(goBook));

  var N = LEVELS.length/STOP_LEN, B = Math.min(180, (bot - y)/N), roomy = B > 160, hd = roomy ? 50 : 34;
  var cur = nextLevel(), tw = 78, th = Math.min(100, B - 18 - hd), gap = 9, x0 = (W - 5*tw - 4*gap)/2;
  y += (bot - y - B*N)/2;
  for (var s=0; s<N; s++, y+=B){
    cardBg(14, y, W - 28, B - 8);
    text(STOPS[s], 240, y + (roomy ? 34 : 24), "700 " + (roomy ? 19 : 17) + "px", "#ffe9a8");
    stopChest(s, y + (roomy ? 28 : 18));
    for (var i=0; i<STOP_LEN; i++) levelTile(s*STOP_LEN + i + 1, x0 + i*(tw + gap), y + hd, tw, th, cur);
  }
}
/* сундук остановки справа от её названия: сколько звёзд собрано, а готовый подпрыгивает */
var CHEST = 0, CHEST_PAY = 0;
function stopChest(s, y){
  var ready = chestReady(PROG, s), got = WALLET.chests[s], x = 434;
  if (!got){
    star5(363, y - 1, 7, true);
    text(stopStars(PROG, s) + "/" + STOP_LEN*3, 391, y + 4, "700 14px", ready ? "#ffe07a" : "rgba(255,230,190,.8)");
  }
  ctx.save();
  if (!ready) ctx.globalAlpha *= got ? 0.55 : 0.8;
  drawChest(x, y - (ready ? Math.abs(Math.sin(S.time*4))*4 : 0), ready ? 15 : 13, got ? 1 : 0, ready ? 0.75 + 0.25*Math.sin(S.time*4) : 0);
  ctx.restore();
  hit(346, y - 18, 112, 34, tap(function(){
    CHEST = s; CHEST_PAY = openChest(PROG, s);
    openPanel("chest");
    if (CHEST_PAY) sfxWin();
  }));
}
function drawChestPanel(){
  var got = WALLET.chests[CHEST], t = CHEST_PAY ? Math.min(1, Math.max(0, (PANEL_T - 0.4)/0.35)) : got ? 1 : 0;
  panelBg(54, 216, 372, 368);
  text("Сундук остановки", 240, 264, "700 28px", "#fff");
  text(STOPS[CHEST], 240, 290, "600 16px", "rgba(255,215,160,.85)");
  t = 1 - Math.pow(1 - t, 3);
  drawChest(240, 378, 56, t, t);
  if (CHEST_PAY){
    ctx.save(); ctx.globalAlpha *= t;
    drawCoin(156, 464, 14); outlined("+" + CHEST_PAY, 198, 472, 25, "#ffe07a");
    text("всего " + WALLET.coins, 288, 470, "600 16px", "rgba(255,230,190,.9)");
    ctx.restore();
  } else if (got) text("Этот сундук уже открыт", 240, 468, "600 17px", "rgba(255,230,190,.9)");
  else {
    text("Внутри " + ECON.chest + " монет. Нужны все " + STOP_LEN*3 + " звёзд", 240, 458, "700 17px", "#ffe9a8");
    text("Собрано " + stopStars(PROG, CHEST) + " из " + STOP_LEN*3, 240, 482, "600 15px", "rgba(255,215,160,.85)");
  }
  btn(130, 504, 220, 54, CHEST_PAY ? "Забрать" : "Понятно", "", "main", tap(function(){ openPanel(""); }));
  hit(0, 0, 0, 0, function(){ openPanel(""); }, "back");
}
function bookIcon(x, y){
  if (drawPic("book", x, y, 33)) return;
  ctx.save(); ctx.translate(x, y); ctx.lineJoin = "round";
  ctx.fillStyle = "#ffd75e"; ctx.strokeStyle = "#7a4208"; ctx.lineWidth = 1.4;
  for (var k=-1; k<=1; k+=2){
    ctx.beginPath(); ctx.moveTo(0, -7); ctx.quadraticCurveTo(k*6, -11, k*12, -8); ctx.lineTo(k*12, 7);
    ctx.quadraticCurveTo(k*6, 4, 0, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

/* Книга: рецепты острова в порядке появления. Закрытый — силуэт бокала и
   уровень, на котором он встретится. */
function drawBook(){
  var y = header("Книга рецептов", goLevels), hy = y - 44, bot = VH - OY - SAFE_BOT - 10, i;
  var known = BOOK_LIST.filter(function(b){ return BOOK[b[0]]; }).length;
  text("открыто " + known + " из " + BOOK_LIST.length, 240, hy + 30, "600 15px", "#ffe9a8");
  var rows = Math.ceil(BOOK_LIST.length/2), B = Math.min(124, (bot - y)/rows), h = B - 8, w = 222;
  y += (bot - y - B*rows)/2;
  for (i=0; i<BOOK_LIST.length; i++){
    var id = BOOK_LIST[i][0], R = RECIPES[id], n = BOOK[id] || 0;
    /* последний без пары — посередине */
    var x = i === BOOK_LIST.length - 1 && i % 2 === 0 ? (W - w)/2 : i % 2 ? 244 : 14, cy = y + (i>>1)*B + h/2;
    roundRect(x, cy - h/2, w, h, 14);
    ctx.fillStyle = n ? "rgba(92,52,22,.94)" : "rgba(34,20,11,.85)"; ctx.fill();
    ctx.strokeStyle = n ? "rgba(255,210,150,.4)" : "rgba(255,210,150,.16)"; ctx.lineWidth = 1.3; ctx.stroke();
    if (!n){
      ctx.save(); ctx.globalAlpha = 0.22; drawCocktail(x + 40, cy + 3, 21, ["#6b5a4c","#4a3c32"]); ctx.restore();
      ctx.save(); ctx.translate(x + 142, 0);
      text("?", 0, cy + 2, "700 26px", "rgba(255,220,170,.5)");
      text("уровень " + BOOK_LIST[i][1], 0, cy + 24, "600 14px", "rgba(255,220,170,.6)");
      ctx.restore();
      continue;
    }
    drawCocktail(x + 40, cy + 3, 21, R.tint);
    fitText(R.name, x + 144, cy - 18, w - 84, "700 15px", "#ffeccb");
    drawMix(R.mix, x + 144 - mixWidth(R.mix, 28)/2, cy + 5, 28);
    text("приготовлено " + n, x + 144, cy + 35, "600 12.5px", "rgba(255,220,170,.75)");
  }
}
function levelTile(n, x, y, w, h, cur){
  var open = isOpen(n), p = PROG[n], now = n === cur && !p;
  ctx.save();
  if (drawFrame(now ? "tileCurrent" : open ? "tileOpen" : "tileLocked", x, y, w, h, w/200)){
    if (now){                             /* текущий уровень мягко вспыхивает */
      roundRect(x + 9, y + 9, w - 18, h - 22, 8);
      ctx.fillStyle = "rgba(255,255,255," + 0.12*(0.5 + 0.5*Math.sin(S.time*3)) + ")"; ctx.fill();
    }
  } else {
    if (!open) ctx.globalAlpha = 0.55;
    roundRect(x, y, w, h, 14);
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    if (now){ g.addColorStop(0, "#ffa24a"); g.addColorStop(1, "#e0522a"); }
    else if (open){ g.addColorStop(0, "#9c6230"); g.addColorStop(1, "#633713"); }
    else { g.addColorStop(0, "#3a2414"); g.addColorStop(1, "#26160b"); }
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = now ? "rgba(255,255,255," + (0.5 + 0.35*Math.sin(S.time*3)) + ")" : "rgba(255,210,150,.3)";
    ctx.lineWidth = now ? 2.4 : 1.2; ctx.stroke();
  }
  if (open){
    outlined(String(n), x + w/2, y + h*0.52, 29, "#fff");
    starRow(x + w/2, y + h*0.78, 9, p ? p.s : 0);
    hit(x, y, w, h, tap(function(){ playLevel(n); }), now ? "main" : "");
  } else {
    var a = ctx.globalAlpha;              /* замок ярче бледной плитки */
    ctx.globalAlpha = Math.max(a, 0.85);
    lock(x + w/2, y + h*0.38, 1.2);
    ctx.globalAlpha = a;
    text(String(n), x + w/2, y + h*0.86, "700 15px", "rgba(255,220,170,.6)");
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
/* предмет, который игрок видит впервые: что он делает */
var ITEM_TEXT = {
  star: "Фрукт, которого она коснётся, станет на ступень крупнее",
  shaker: "Сам смешает следующий коктейль, даже если фрукты не касаются",
  chili: "Растопит весь лёд рядом, а с остального снимет слой"
};
function itemRow(y, id){
  roundRect(66, y, 348, 78, 14); ctx.fillStyle = "rgba(255,196,80,.13)"; ctx.fill();
  ctx.strokeStyle = "rgba(255,214,110,.6)"; ctx.lineWidth = 1.5; ctx.stroke();
  drawFruit(ITEMS[id].tier, 102, y + 39, 24, Math.sin(S.time*2)*0.1, 1, itemGlow(ITEMS[id].tier));
  ctx.textAlign = "left"; ctx.fillStyle = "#ffe07a"; ctx.font = "700 17px " + UI_FONT;
  ctx.fillText(ITEMS[id].name + " — подарок", 140, y + 25);
  ctx.font = "600 14px " + UI_FONT; ctx.fillStyle = "#ffeccb";
  wrapText(ITEM_TEXT[id], 264).forEach(function(l, i){ ctx.fillText(l, 140, y + 45 + i*18); });
}
/* за сколько бросков дают звёзды */
function starRule(cx, y, stars, used){
  star5(cx - 36, y - 6, 8, true); star5(cx - 18, y - 6, 8, true); star5(cx, y - 6, 8, stars === 3);
  text("до " + used, cx + 34, y, "600 15px", "rgba(255,230,190,.9)");
}
/* Семь дней: сколько подряд уже есть и что на седьмой. t — насколько виден
   сегодняшний кружок, он загорается на панели победы */
function weekRow(y, t){
  var s = dayState(LV ? LV.day : 0), on = s.done ? (s.n - 1) % 7 + 1 : s.n % 7, i;
  for (i=0; i<7; i++){
    var x = 240 + (i - 3)*44 - (i < 6 ? 4 : -4), r = i < 6 ? 15 : 20, k = i < on - 1 || (i === on - 1 && !s.done) ? 1 : i === on - 1 ? t : 0;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fill();
    ctx.strokeStyle = !s.done && i === on ? "#ffe07a" : "rgba(255,210,150,.4)"; ctx.lineWidth = !s.done && i === on ? 2.4 : 1.3; ctx.stroke();
    if (i === 6){ drawCoin(x, y - 5, 8); text("+" + ECON.week, x, y + 13, "700 11px", "#ffe9a8"); }
    else text(String(i + 1), x, y + 5, "700 14px", "rgba(255,230,190,.75)");
    if (k > 0){ ctx.save(); ctx.globalAlpha *= k; tick(x, y, r*(1.6 - 0.6*k)); ctx.restore(); }
  }
  var gift = PANEL === "win" && on === 7, days = s.n + " " + plural(s.n, "день", "дня", "дней") + " подряд";
  text(gift ? days + "! Подарок +" + ECON.week : s.n ? days : "Семь дней подряд — ещё " + ECON.week + " монет",
       240, y + 42, gift ? "700 16px" : "600 14px", gift ? "#9dffcf" : "rgba(255,215,160,.85)");
}
function drawIntro(){
  var d = LV.def, rows = LV.need.length, i, items = d.items || [], fresh = LV.gifts, day = !LV.n;
  var old = items.filter(function(id){ return fresh.indexOf(id) < 0; });
  var h = 282 + rows*78 + fresh.length*86 + (old.length ? 44 : 0) + (day ? 66 : 0), y = 400 - h/2;
  panelBg(44, y, 392, h);
  text(day ? "Заказ дня" : "Уровень " + LV.n, 240, y + 46, "700 30px", "#fff");
  var theme = day && DAY_THEMES[weekday(LV.day)];
  text(day ? theme.name : stopName(LV.n), 240, y + 70, day ? "700 16px" : "600 15px", day ? "#ffe07a" : "rgba(255,215,160,.8)");
  if (day){ fitText(theme.text, 240, y + 91, 360, "600 14px", "rgba(255,215,160,.85)"); y += 20; }
  for (i=0; i<rows; i++){
    var o = LV.need[i], ry = y + 88 + i*78;
    orderRow(ry, o, o.total);
    if (LV.fresh[o.id]){                  /* рецепта ещё нет в книге */
      roundRect(334, ry - 8, 88, 21, 10.5); ctx.fillStyle = "#ffd04a"; ctx.fill();
      text("новый", 378, ry + 7, "700 13px", "#5a3110");
    }
  }
  y += 88 + rows*78;
  for (i=0; i<fresh.length; i++, y+=86) itemRow(y, fresh[i]);
  if (old.length){                        /* знакомые предметы — одной строкой */
    ctx.font = "600 15px " + UI_FONT;
    var s = "Подарки:", tw = ctx.measureText(s).width, x = 240 - (tw + old.length*40)/2;
    text(s, x + tw/2, y + 24, "600 15px", "rgba(255,230,190,.9)");
    for (i=0; i<old.length; i++) drawFruit(ITEMS[old[i]].tier, x + tw + 26 + i*40, y + 19, 15, 0, 1, 0);
    y += 44;
  }
  var help = S.left - d.drops;
  text(d.drops + " " + plural(d.drops, "бросок", "броска", "бросков") + (help ? " и " + help + " в подмогу" : ""), 240, y + 24, "700 19px", "#ffe9a8");
  if (day){ weekRow(y + 58, 1); y += 46; }
  else { starRule(160, y + 54, 3, d.stars[0]); starRule(318, y + 54, 2, d.stars[1]); }
  btn(110, y + 76, 260, 54, "Начать", day ? "жизни не нужны" : "", "main", tap(function(){ openPanel(""); }));
  link(day ? "В меню" : "К уровням", 240, y + 163, leave, "back");
}
function drawPause(){
  panelBg(70, 246, 340, 308);
  text(!LV ? "Пауза" : LV.n ? "Уровень " + LV.n : "Заказ дня", 240, 300, "700 30px", "#fff");
  btn(110, 326, 260, 56, "Продолжить", "", "main", tap(function(){ openPanel(""); }));
  var cost = LV && LV.n && LV.touched ? "минус жизнь" : "";
  btn(110, 396, 260, 56, "Начать заново", cost, "", tap(LV ? function(){ giveUp(); restart(); } : restartEndless));
  btn(110, 466, 260, 56, LV && LV.n ? "К уровням" : "В меню", cost, "", tap(LV ? function(){ giveUp(); leave(); } : goMenu));
  hit(0, 0, 0, 0, function(){ openPanel(""); }, "back");
}
/* награда: монеты появляются с ростом, t — от 0 до 1 */
function payRow(y, t){
  ctx.save();
  ctx.globalAlpha *= t; ctx.translate(240, y); ctx.scale(0.7 + 0.3*t, 0.7 + 0.3*t);
  drawCoin(-82, 0, 13);
  outlined("+" + LV.pay, -44, 8, 23, "#ffe07a");
  text("всего " + WALLET.coins, 46, 6, "600 16px", "rgba(255,230,190,.9)");
  ctx.restore();
}
function drawDayWin(){
  var t = Math.min(1, Math.max(0, (PANEL_T - 0.35)/0.4));
  panelBg(54, 196, 372, 408);
  text("Заказ выполнен!", 240, 246, "700 28px", "#fff");
  text(DAY_THEMES[weekday(LV.day)].name, 240, 271, "700 16px", "#ffe07a");
  for (var i=0, n=LV.need.length; i<n; i++) drawCocktail(240 + (i - (n-1)/2)*66, 316, 26, RECIPES[LV.need[i].id].tint);
  weekRow(376, t);
  if (LV.pay) payRow(454, Math.min(1, Math.max(0, (PANEL_T - payT())/0.25)));
  btn(110, 490, 260, 56, "Путешествие", "", "main", tap(goLevels));
  link("В меню", 240, 582, goMenu, "back");
}
/* заказ на сегодня выполнен */
function drawDay(){
  panelBg(54, 226, 372, DEBUG ? 384 : 348);
  text("Сегодня готово", 240, 276, "700 28px", "#fff");
  weekRow(326, 1);
  text("Новый заказ через " + clockText(dayWait()), 240, 412, "700 19px", "#ffe9a8");
  text("Дальше: " + DAY_THEMES[weekday(WALLET.day.last + 1)].name, 240, 438, "600 15px", "rgba(255,215,160,.85)");
  btn(110, 458, 260, 56, "Путешествие", "", "main", tap(goLevels));
  link("Закрыть", 240, 550, function(){ openPanel(""); }, "back");
  if (DEBUG) link("Отладка: следующий день", 240, 588, debugDay);
}
function drawWin(){
  if (!LV.n){ drawDayWin(); return; }
  var d = LV.def, last = LV.n >= LEVELS.length, i;
  panelBg(54, 196, 372, (last ? 408 : 382) + (LV.pay ? 36 : 0));
  text(last ? "Остров пройден!" : "Уровень " + LV.n + " пройден!", 240, 250, "700 28px", "#fff");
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
  var chest = chestReady(PROG, ((LV.n-1)/STOP_LEN)|0);
  fitText(goal ? "На " + (LV.stars + 1) + " звезды нужно уложиться в " + goal : chest ? "Все звёзды остановки! Сундук ждёт в списке уровней"
       : LV.record ? "Новый личный рекорд!" : "Гости в восторге!", 240, 423, 350, "600 14px", goal ? "rgba(255,215,160,.75)" : "#9dffcf");
  var y = 446;
  if (LV.pay){ payRow(y + 9, Math.min(1, Math.max(0, (PANEL_T - payT())/0.25))); y += 36; }
  btn(110, y, 260, 56, last ? "К уровням" : "Дальше", "", "main", tap(last ? goLevels : function(){ playLevel(LV.n + 1); }));
  if (last) text("Впереди остров Лагуна, но он ещё строится", 240, y + 84, "600 14px", "rgba(255,215,160,.75)");
  y += last ? 127 : 99;
  link("Ещё раз", last ? 240 : 170, y, restart);
  if (last) hit(0, 0, 0, 0, tap(goLevels), "back");
  else link("К уровням", 310, y, goLevels, "back");
}
/* монеты появляются после звёзд */
function payT(){ return 0.55 + LV.stars*0.3; }
function drawLose(){
  var rest = LV.need.filter(function(o){ return o.left > 0; }), help = helpDrops(LV.n), more = LV.lost === "drops", i;
  var day = !LV.n, lives = day ? 1 : WALLET.lives;            /* заказ дня жизней не стоит */
  var h = (day ? 230 : 260) + rest.length*78 + (help ? 26 : 0) + (more ? 66 : 0), y = 400 - h/2;
  panelBg(44, y, 392, h);
  text(LV.lost === "overflow" ? "Кувшин переполнен" : "Броски кончились", 240, y + 46, "700 28px", "#fff");
  text("Гости не дождались:", 240, y + 72, "600 15px", "rgba(255,215,160,.8)");
  for (i=0; i<rest.length; i++) orderRow(y + 84 + i*78, rest[i], rest[i].left);
  y += 84 + rest.length*78;
  if (day){ text("Жизни не тратятся, пробуйте ещё", 240, y + 20, "600 15px", "rgba(255,215,160,.9)"); y -= 30; }
  else heartRow(y + 18, 13, true);
  if (!day) text(lives >= ECON.lives ? "Все жизни снова с вами" : (lives ? "Новая жизнь через " : "Жизни кончились, новая через ") + clockText(lifeWait(lives + 1)),
       240, y + 52, "600 15px", "rgba(255,215,160,.9)");
  y += 62;
  if (help){
    text("Подмога: теперь на " + help + " " + plural(help, "бросок", "броска", "бросков") + " больше", 240, y + 14, "700 15px", "#9dffcf");
    y += 26;
  }
  if (more){
    var rich = WALLET.coins >= ECON.extra;
    btn(110, y + 4, 260, 56, "+" + ECON.extraDrops + " бросков, доиграть", ECON.extra + " монет, у вас " + WALLET.coins, "", rich ? tap(buyExtra) : null);
    y += 66;
  }
  if (lives) btn(110, y + 4, 260, 56, "Ещё раз", "", "main", tap(restart));
  else lifeBtn(y + 4);
  link(day ? "В меню" : "К уровням", lives ? 240 : 150, y + 94, leave, "back");
  if (!lives) link("Бесконечная игра", 310, y + 94, playEndless);
}
/* Жизней нет, а игрок выбрал уровень. Бесконечная игра жизней не требует. */
function drawWait(){
  var ok = WALLET.lives > 0;
  panelBg(54, 236, 372, ok ? 328 : 394);
  text(ok ? "Жизнь вернулась!" : "Жизни кончились", 240, 288, "700 28px", "#fff");
  heartRow(332, 16);
  if (ok) text("Можно играть", 240, 396, "700 20px", "#9dffcf");
  else {
    text("Новая через " + clockText(lifeWait(1)), 240, 390, "700 20px", "#ffe9a8");
    text("Все пять через " + clockText(lifeWait(ECON.lives)), 240, 414, "600 15px", "rgba(255,215,160,.8)");
  }
  if (ok) btn(110, 432, 260, 60, "Уровень " + WANT, "", "main", tap(function(){ playLevel(WANT); }));
  else {
    lifeBtn(434);
    btn(110, 500, 260, 56, "Бесконечная игра", "жизни не нужны", WALLET.coins >= ECON.life ? "" : "main", tap(playEndless));
  }
  link("К уровням", 240, ok ? 530 : 596, function(){ openPanel(""); }, "back");
}
/* Окно жизней: открывается нажатием на сердце в меню и в списке уровней.
   Сколько жизней есть и когда вернутся остальные; время идёт на глазах. */
function drawLives(){
  var n = WALLET.lives, full = n >= ECON.lives, all = n < ECON.lives - 1, min = Math.round(ECON.lifeMs/60000);
  var h = 348 + (all ? 24 : 0) + (DEBUG ? 40 : 0), y = 400 - h/2;
  panelBg(54, y, 372, h);
  text("Жизни", 240, y + 50, "700 28px", "#fff");
  heartRow(y + 96, 16);
  outlined(n + " из " + ECON.lives, 240, y + 150, 26, "#fff");
  text(full ? "Все жизни на месте" : "Новая через " + clockText(lifeWait(n + 1)), 240, y + 186, "700 19px", full ? "#9dffcf" : "#ffe9a8");
  if (all){                               /* у последней жизни это время то же, что у новой */
    text("Все пять через " + clockText(lifeWait(ECON.lives)), 240, y + 210, "600 15px", "rgba(255,215,160,.8)");
    y += 24;
  }
  text("Проигрыш уровня стоит одну жизнь", 240, y + 222, "600 14px", "rgba(255,215,160,.75)");
  text("Каждая вернётся сама за " + min + " " + plural(min, "минуту", "минуты", "минут"), 240, y + 242, "600 14px", "rgba(255,215,160,.75)");
  var close = function(){ openPanel(""); };
  btn(110, y + 266, 260, 54, "Понятно", "", "main", tap(close));
  hit(0, 0, 0, 0, close, "back");
  if (DEBUG) link("Отладка: все жизни или ни одной", 240, y + 364, debugLives);
}
