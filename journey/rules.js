/* Правила уровней «Путешествия»: рецепты, лёд, супер-предметы, победа и проигрыш.
   Здесь нет ни рисования, ни звука — только состояние. Поэтому одни и те же
   правила работают и в игре, и в симуляторе баланса (tools/balance/balance.js).

   Файл подключается перед скриптом игры и пользуется её функциями: makeFruit,
   pose, gapBetween, topOf, landingY, physics. Игра сама спрашивает правила:
   если идёт уровень (LV не пустой), physics() зовёт levelPass(), pick() —
   levelPick(), а frame() — levelCheck(). Эффекты и звуки экран вешает на
   LV.onMerge, LV.onServe, LV.onCrack, LV.onItem и LV.onTake. */
"use strict";

/* Супер-предметы — обычные тела кувшина со своими номерами после арбуза */
var IT_STAR = 8, IT_SHAKER = 9, IT_CHILI = 10;
var ITEMS = {
  /* первый задетый фрукт вырастает на ступень */
  star:   { tier: IT_STAR,   name: "Карамбола", r: 28, c: [255,206,56],  d: [160,98,4],   l: [255,246,170] },
  /* следующий заказ смешается сам, без касания */
  shaker: { tier: IT_SHAKER, name: "Шейкер",    r: 30, c: [186,204,220], d: [62,78,96],   l: [244,252,255] },
  /* весь лёд рядом и по слою с остального */
  chili:  { tier: IT_CHILI,  name: "Перец",     r: 24, c: [240,44,24],   d: [120,8,0],    l: [255,170,90] }
};
var CHILI_REACH = 95;
var ICE_REACH = 16;                       /* лёд тает, если слияние или коктейль было ближе */
var FRUIT_TOP = 7;

var LV = null;                            /* идущий уровень; null — бесконечная игра */

/* Предметы — такие же тела, как фрукты, только круглые: дописываем их в таблицы игры */
function installItems(){
  for (var id in ITEMS){
    var it = ITEMS[id];
    FRUITS[it.tier] = { name: it.name, r: it.r, c: it.c, d: it.d, l: it.l, item: id };
    SHAPES[it.tier] = { c: [[0, 0, it.r]], R: it.r, k2: it.r*it.r/2, top: it.r, bot: it.r, hw: it.r,
                        ix: 0, iy: 0, iw: 0, ih: 0, hx: 0, hy: -it.r };
  }
}

/* ---- что падает ----
   Фрукты тянутся из перемешанного мешка: за один мешок выпадает ровно то, что
   записано в уровне. Полоса невезения не длиннее мешка, и уровень не бывает
   непроходимым из-за случая.

   Предметы приходят двумя путями. gift — один подарок за попытку на уровне, где
   предмет показывают впервые. items — по очереди на каждый every-й бросок.
   Пришедший предмет ждёт, пока от него будет толк: перец без льда и карамбола
   в пустом кувшине пропали бы зря. Остальное время перец и карамболу берут за
   монеты, см. «предметы с собой» в ui.js.

   GIFT_AT больше двух: первые два фрукта выбирает reset(), когда кувшина ещё нет. */
var GIFT_AT = 4;
function levelPick(){
  var d = LV.def;
  LV.picked++;
  if (d.items && LV.picked % d.every === 0) LV.due.push(d.items[(LV.picked/d.every - 1) % d.items.length]);
  if (d.gift && LV.picked === GIFT_AT) LV.due.push(d.gift);
  for (var i=0; i<LV.due.length; i++)
    if (itemReady(LV.due[i])) return ITEMS[LV.due.splice(i, 1)[0]].tier;
  return bagPick();
}
function bagPick(){
  var pool = LV.def.pool;
  if (!LV.bag.length){
    for (var t=1; t<pool.length; t++) for (var n=0; n<pool[t]; n++) LV.bag.push(t);
    for (var i=LV.bag.length-1; i>0; i--){
      var j = (Math.random()*(i+1))|0, x = LV.bag[i]; LV.bag[i] = LV.bag[j]; LV.bag[j] = x;
    }
  }
  return LV.bag.pop();
}
/* Есть ли от предмета толк прямо сейчас: перцу нужен лёд, карамболе — фрукт,
   который можно вырастить или расколоть. Шейкер дождётся фруктов сам. */
function itemUseful(id){
  if (id === "shaker") return true;
  for (var i=0; i<S.gems.length; i++){
    var g = S.gems[i];
    if (!g.dead && g.tier <= FRUIT_TOP && (g.ice || (id === "star" && g.tier < FRUIT_TOP))) return true;
  }
  return false;
}
/* Пора ли выдать предмет из очереди: толк есть, а прежний такой же уже сработал.
   Иначе второй перец придёт следом за первым, а первый растопит весь лёд. */
function itemReady(id){
  var t = ITEMS[id].tier;
  if (S.queue.indexOf(t) >= 0) return false;
  for (var i=0; i<S.gems.length; i++) if (S.gems[i].tier === t && !S.gems[i].dead) return false;
  return itemUseful(id);
}

/* Можно ли бросить то, что в руке. Предмет — подарок: его можно бросить,
   даже когда бросков не осталось. Так же считали боты запас бросков. */
function levelCanDrop(){ return !LV.won && !LV.lost && (S.left > 0 || S.queue[0] > FRUIT_TOP); }
/* дойдёт ли очередь до следующего фрукта */
function levelHasNext(){ return S.queue[1] > FRUIT_TOP || S.left > (S.queue[0] > FRUIT_TOP ? 0 : 1); }

/* Предмет с собой: игрок берёт его в руку вместо фрукта, когда сам решит.
   Повторный вызов кладёт обратно. За попытку — по одному каждого вида. */
function levelTake(id){
  if (LV.won || LV.lost || LV.gone[id]) return;
  var had = LV.hand;
  if (had){ S.queue.shift(); LV.hand = ""; }
  if (had !== id){ S.queue.unshift(ITEMS[id].tier); LV.hand = id; }
}
/* зовёт fire(): брошено то, что было в руке */
function levelFired(){
  var id = LV.hand;
  LV.touched = true;
  if (id){
    LV.hand = ""; LV.gone[id] = true;
    if (LV.onTake) LV.onTake(id);
  }
  /* Предмет выбран на бросок вперёд. Если, пока он ждал, растаял последний лёд,
     в руку идёт фрукт, а предмет возвращается в очередь */
  var t = S.queue[0];
  if (t > FRUIT_TOP && !itemUseful(FRUITS[t].item)){ LV.due.unshift(FRUITS[t].item); S.queue[0] = bagPick(); }
}

/* help — броски сверх запаса уровня: подмога после неудач */
function levelStart(def, help){
  LV = { def: def, bag: [], picked: 0, due: [], need: [], served: 0, won: false, lost: "", quiet: 0, thawed: 0, shake: 0,
         hand: "", gone: {}, touched: false };
  reset();
  S.left = def.drops + (help || 0);
  for (var i=0; i<def.orders.length; i++){
    var o = def.orders[i];
    LV.need.push({ id: o[0], mix: RECIPES[o[0]].mix, left: o[1], total: o[1] });
  }
  /* замороженные фрукты лежат в кувшине с начала: [ступень, сдвиг от оси, слоёв льда] */
  var ice = def.ice || [];
  for (i=0; i<ice.length; i++){
    var x = CX + ice[i][1], g = makeFruit(ice[i][0], x, 0);
    g.angle = 0; g.y = landingY(x, ice[i][0]); g.ice = ice[i][2] || 1;
    pose(g); S.gems.push(g);
  }
  for (i=0; i<180 && ice.length; i++) physics(1/120);   /* улеглись до первого броска */
}

/* ---- один шаг правил, после физики ---- */
function levelPass(){
  itemPass();
  var gs = S.gems, i, j;
  for (i=0; i<gs.length; i++){
    var a = gs[i];
    if (a.dead || a.ice || a.tier > FRUIT_TOP) continue;
    for (j=i+1; j<gs.length; j++){
      var b = gs[j];
      if (b.dead || b.ice || b.tier !== a.tier) continue;
      var tol = touchTol(a, b);
      if (gapBetween(a, b, tol) <= tol){ levelMerge(a, b); break; }
    }
  }
  recipePass();
}
function touchTol(a, b){ return Math.max(2, 0.08*Math.min(a.r, b.r)); }
function touching(a, b){ var t = touchTol(a, b); return gapBetween(a, b, t) <= t; }

function levelMerge(a, b){
  thawNear([a, b]);
  a.dead = b.dead = true;
  shatter(a); shatter(b);
  S.merges++;
  if (a.tier < FRUIT_TOP)                 /* два арбуза, как и раньше, исчезают */
    grow(a.tier + 1, (a.x + b.x)/2, (a.y + b.y)/2, (a.vx + b.vx)*0.25, (a.vy + b.vy)*0.25 - 40);
  if (LV.onMerge) LV.onMerge(a, b);
}
function grow(tier, x, y, vx, vy){
  var g = makeFruit(tier, x, y);
  g.vx = vx; g.vy = vy; g.pop = 0; g.sc = 0.6; pose(g);
  S.gems.push(g);
  return g;
}

/* Коктейль: фрукты рецепта касаются друг друга. Для тройки достаточно цепочки —
   один из трёх задевает двух других. Реагируют только ещё нужные заказы;
   дорогой проверяется раньше дешёвого, чтобы тот не съел его фрукты. */
function recipePass(){
  for (var i=0, list=mixOrder(); i<list.length; i++){
    var n = list[i], hit;
    while (n.left > 0 && (hit = findMix(n.mix))) serve(n, hit);
  }
  /* заряженный шейкер ждёт, пока в кувшине наберутся фрукты любого заказа,
     и смешивает его сам: касаться друг друга им не нужно */
  for (i=0; i<list.length && LV.shake; i++){
    n = list[i];
    if (n.left > 0 && n.mix.every(function(t){ return freeOf(t).length; })){
      LV.shake--; serve(n, n.mix.map(function(t){ return freeOf(t)[0]; }), true);
    }
  }
}
function mixOrder(){
  return LV.order || (LV.order = LV.need.slice().sort(function(a, b){ return mixCost(b.mix) - mixCost(a.mix); }));
}
function mixCost(mix){ for (var s=0, i=0; i<mix.length; i++) s += 1 << (mix[i]-1); return s; }
function freeOf(tier){
  var out = [], gs = S.gems;
  for (var i=0; i<gs.length; i++) if (gs[i].tier === tier && !gs[i].dead && !gs[i].ice) out.push(gs[i]);
  return out;
}
function findMix(mix){
  var A = freeOf(mix[0]), B = freeOf(mix[1]), i, j, k;
  if (!A.length || !B.length) return null;
  if (mix.length === 2){
    for (i=0; i<A.length; i++) for (j=0; j<B.length; j++) if (touching(A[i], B[j])) return [A[i], B[j]];
    return null;
  }
  var C = freeOf(mix[2]);
  if (!C.length) return null;
  for (i=0; i<A.length; i++) for (j=0; j<B.length; j++){
    var ab = touching(A[i], B[j]);
    for (k=0; k<C.length; k++){
      var ac = touching(A[i], C[k]);
      if (ab && ac) return [A[i], B[j], C[k]];
      if ((ab || ac) && touching(B[j], C[k])) return [A[i], B[j], C[k]];
    }
  }
  return null;
}
function serve(n, hit, byShaker){
  thawNear(hit);
  for (var i=0; i<hit.length; i++){ hit[i].dead = true; if (!byShaker) shatter(hit[i]); }
  n.left--; LV.served++;
  if (LV.onServe) LV.onServe(n, hit, !!byShaker);
  for (i=0; i<LV.need.length; i++) if (LV.need[i].left > 0) return;
  LV.won = true;
}

/* ---- лёд ----
   Слияние или коктейль снимает один слой, и только с ближайшего замороженного
   фрукта. Раньше слой снимался со всех в округе, а лёд лежит кучкой у дна,
   поэтому весь он, даже двойной, таял к пятому броску. */
function thawNear(list){
  var near = null, best = ICE_REACH;
  for (var i=0; i<S.gems.length; i++){
    var f = S.gems[i];
    if (!f.ice || f.dead) continue;
    for (var j=0; j<list.length; j++){
      var d = gapBetween(f, list[j], ICE_REACH);
      if (d <= best){ best = d; near = f; }
    }
  }
  if (near) crack(near, 1);
}
function crack(f, n){
  f.ice = Math.max(0, f.ice - n);
  if (!f.ice) LV.thawed++;
  if (LV.onCrack) LV.onCrack(f);
}

/* ---- супер-предметы: срабатывают от первого касания ---- */
function itemPass(){
  var gs = S.gems, n = gs.length, i, j;
  for (i=0; i<n; i++){
    var it = gs[i];
    if (it.dead || it.tier <= FRUIT_TOP) continue;
    var hit = null;
    for (j=0; j<n && !hit; j++) if (gs[j] !== it && !gs[j].dead && touching(it, gs[j])) hit = gs[j];
    if (!hit){
      if (it.rs < 12 && it.t > 1) useItem(it, null);       /* лёг на пустое дно */
      continue;
    }
    useItem(it, hit);
  }
}
function useItem(it, hit){
  var gs = S.gems, n = gs.length, i;
  it.dead = true;
  if (LV.onItem) LV.onItem(it, hit);
  if (it.tier === IT_STAR){
    if (!hit || hit.tier > FRUIT_TOP) return;
    if (hit.ice) crack(hit, 1);
    else if (hit.tier < FRUIT_TOP){ hit.dead = true; shatter(hit); grow(hit.tier + 1, hit.x, hit.y, hit.vx, hit.vy); }
    return;
  }
  if (it.tier === IT_CHILI){
    for (i=0; i<n; i++) if (gs[i].ice && !gs[i].dead) crack(gs[i], gapBetween(it, gs[i], CHILI_REACH) <= CHILI_REACH ? gs[i].ice : 1);
    return;
  }
  LV.shake++;                             /* шейкер: сработает в recipePass */
}

/* «+5 бросков»: та же партия идёт дальше */
function levelMore(drops){
  LV.lost = ""; LV.quiet = 0;
  S.endWait = 0; S.left += drops;
}

/* ---- конец уровня ----
   Зовётся раз в кадр. Проигрыш — переполнение (как в бесконечной игре) или
   кончились броски и куча улеглась: последний бросок обязан доиграть. */
function levelCheck(dt){
  if (LV.won || LV.lost) return;
  var above = false, busy = false, i;
  for (i=0; i<S.gems.length; i++){
    var g = S.gems[i];
    if (g.rs > 30) busy = true;
    if (g.rs <= 40 && topOf(g) < DANGER_Y) above = true;
  }
  S.danger = above ? S.danger + dt : 0;
  if (S.danger > DANGER_HOLD){ LV.lost = "overflow"; return; }
  if (levelCanDrop()){ LV.quiet = 0; S.endWait = 0; return; }
  LV.quiet = busy ? 0 : LV.quiet + dt;
  S.endWait += dt;
  if (LV.quiet > 0.8 || S.endWait > 5) LV.lost = "drops";
}
