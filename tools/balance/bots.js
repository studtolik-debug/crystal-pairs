// Модели игроков. Бот видит то же, что человек: кучу, фрукт в руке и заказы.
// Он перебирает места броска, прикидывает, куда фрукт ляжет и чего коснётся,
// и выбирает лучшее — с ошибкой в оценке, промахом руки и бросками невпопад.
const BOTS = {
  //            бросок невпопад | промах, ед. | ошибка оценки | видит лёд | видит цепочки | пауза, с
  blind:  { slip: 1, aim: 0, noise: 0, wait: 1.1 },      // не глядя: по нему видно, сколько на уровне решает случай
  novice: { slip: 0.35, aim: 16, noise: 7.0, ice: 0.2, chain: 0.0, wait: 1.1 },
  middle: { slip: 0.12, aim: 9,  noise: 3.0, ice: 0.7, chain: 0.6, wait: 1.1 },
  /* мастер прокручивает каждый вариант броска на настоящей физике */
  master: { slip: 0,    aim: 3,  noise: 0.15, think: 9, wait: 1.1 }
};
const gauss = () => Math.sqrt(-2*Math.log(1 - Math.random())) * Math.cos(6.283*Math.random());

function chooseX(G, b) {
  const S = G.S, t = S.queue[0], sh = G.SHAPES[t], lim = G.NECK_HW - sh.hw - 3;
  const rnd = () => G.CX + (Math.random()*2 - 1)*lim;
  if (b.think) return thinkX(G, b, lim);
  if (Math.random() < b.slip) return rnd();
  const need = G.LV.need.filter(n => n.left > 0), live = S.gems.filter(g => !g.dead);
  const wanted = need.filter(n => n.mix.includes(t));
  // места: ровная сетка и точки прямо над подходящими фруктами
  const xs = [];
  for (let i = 0; i < 13; i++) xs.push(G.CX - lim + 2*lim*i/12);
  for (const g of live)
    if (g.tier === t || t > 7 || wanted.some(n => n.mix.includes(g.tier))) xs.push(g.x, g.x - g.r*0.5, g.x + g.r*0.5);
  let best = -1e9, bx = rnd();
  for (let x of xs) {
    x = Math.max(G.CX - lim, Math.min(G.CX + lim, x));
    const s = rate(G, b, t, x, live, need) + gauss()*b.noise;
    if (s > best) { best = s; bx = x; }
  }
  return bx + gauss()*b.aim;
}

function rate(G, b, t, x, live, need) {
  const y = G.landingY(x, t), v = G.makeFruit(t, x, y);
  v.angle = 0; G.pose(v);
  const top = G.topOf(v);
  let s = -0.02*(G.BOTTOM_Y - y) - (top < G.DANGER_Y + 70 ? 0.25*(G.DANGER_Y + 70 - top) : 0);
  const near = [];
  for (const g of live) {
    const d = G.gapBetween(v, g, 60);
    if (d < 60) near.push([g, d]);
  }
  const iceBy = o => live.reduce((n, g) => n + (g.ice && G.gapBetween(o, g, G.ICE_REACH) <= G.ICE_REACH ? 1 : 0), 0);

  if (t === G.IT_STAR) {                     // карамбола: растить самый крупный нужный фрукт
    const hit = near.filter(n => n[1] < 10 && n[0].tier < 7).sort((p, q) => p[1] - q[1])[0];
    if (!hit) return s - 5;
    return s + (hit[0].ice ? 4 : 3 + 1.2*(1 << (hit[0].tier - 1))*(hit[0].tier < 6 ? 1 : 0.2));
  }
  if (t === G.IT_SHAKER) return s;           // встряхнёт всё, где бы ни упал
  if (t === G.IT_CHILI) {
    for (const [g, d] of near) if (d <= G.CHILI_REACH) s += 5*(g.ice || 0);
    return s;
  }

  let merged = false;
  for (const [g, d] of near) {
    if (g.ice || g.tier > 7) continue;
    if (g.tier === t) {
      if (d < 8) {
        if (merged) continue;
        merged = true;
        s += 10 + 1.5*t + b.ice*4*(iceBy(v) + iceBy(g));
        if (b.chain) for (const o of live) {          // что окажется рядом с выросшим фруктом
          if (o === g || o.ice) continue;
          if (G.gapBetween(g, o, 22) < 22) {
            if (o.tier === t + 1) s += b.chain*5;
            else if (need.some(n => n.mix.includes(t + 1) && n.mix.includes(o.tier))) s += b.chain*6;
          }
        }
      } else s += 2*(1 - d/60);
    }
  }
  for (const n of need) {
    if (!n.mix.includes(t)) continue;
    const rest = n.mix.filter(m => m !== t);
    const have = rest.filter(m => near.some(([g, d]) => !g.ice && g.tier === m && d < 8)).length;
    if (have === rest.length) s += 12 + 0.3*G.mixCost(n.mix);
    else if (have) s += 4;
    else if (rest.some(m => near.some(([g, d]) => !g.ice && g.tier === m))) s += 1;
  }
  return s;
}

/* ---- мастер ----
   Сколько «вишен» ещё не хватает заказам с учётом того, что уже лежит в кувшине.
   Идём от крупных к мелким: недостающий фрукт ступени t — это два ступени t-1.
   Переросшие фрукты вниз не делятся, поэтому лишнее слияние здесь видно как потеря. */
function lack(G) {
  const d = new Array(9).fill(0), h = new Array(9).fill(0);
  for (const n of G.LV.need) for (const t of n.mix) d[t] += n.left;
  let frozen = 0;
  for (const g of G.S.gems) if (!g.dead && g.tier <= 7) { h[g.tier]++; if (g.ice) frozen += g.ice*Math.min(4, 1 << (g.tier - 1)); }
  let carry = 0;
  for (let t = 7; t >= 1; t--) carry = Math.max(0, d[t] + 2*carry - h[t]);
  return carry + 0.25*frozen;
}
function badness(G) {
  if (G.LV.won) return -100;
  if (G.LV.lost) return 1000;
  const live = G.S.gems.filter(g => !g.dead && !g.ice && g.tier <= 7);
  let s = lack(G), top = 999;
  for (const g of live) top = Math.min(top, G.topOf(g));
  if (top < G.DANGER_Y + 90) s += 0.3*(G.DANGER_Y + 90 - top);
  // одинаковые и парные по рецепту фрукты лучше держать рядом
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], c = live[j];
    const pair = a.tier === c.tier || G.LV.need.some(n => n.left > 0 && n.mix.includes(a.tier) && n.mix.includes(c.tier));
    if (pair) s += 0.0025*Math.min(200, Math.hypot(a.x - c.x, a.y - c.y) - a.r - c.r)*Math.min(a.tier, c.tier);
  }
  return s + 0.08*live.length;
}
function save(G) {
  const S = G.S, LV = G.LV;
  return { gems: S.gems.map(g => Object.assign({}, g, { wc: g.wc.slice() })), queue: S.queue.slice(),
    s: [S.left, S.drops, S.merges, S.danger, S.endWait, S.cool, S.aimX, S.time], need: LV.need.map(n => n.left),
    bag: LV.bag.slice(), due: LV.due.slice(), l: [LV.picked, LV.served, LV.won, LV.lost, LV.quiet, LV.thawed, LV.shake] };
}
function load(G, m) {
  const S = G.S, LV = G.LV;
  S.gems = m.gems.map(g => Object.assign({}, g, { wc: g.wc.slice() })); S.queue = m.queue.slice();
  [S.left, S.drops, S.merges, S.danger, S.endWait, S.cool, S.aimX, S.time] = m.s;
  LV.need.forEach((n, i) => { n.left = m.need[i]; });
  LV.bag = m.bag.slice(); LV.due = m.due.slice();
  [LV.picked, LV.served, LV.won, LV.lost, LV.quiet, LV.thawed, LV.shake] = m.l;
}
function thinkX(G, b, lim) {
  const m = save(G), xs = [];
  for (let i = 0; i < b.think; i++) xs.push(G.CX - lim + 2*lim*(i + Math.random()*0.6)/(b.think - 0.4));
  let best = 1e9, bx = G.CX;
  for (const x of xs) {
    G.S.cool = 0; G.S.aimX = x; G.fire();
    for (let k = 0; k < 108 && !G.LV.won; k++) { G.physics(1/120); if (k % 4 === 3) G.levelCheck(1/30); }
    const s = badness(G) + gauss()*b.noise;
    if (s < best) { best = s; bx = x; }
    load(G, m);
  }
  return bx + gauss()*b.aim;
}

/* Одна попытка. Бросков даём с запасом (cap): сколько их понадобилось, столько
   и вернём. Потом любой лимит N проверяется без новых прогонов: прошёл — если
   понадобилось не больше N. Infinity — кувшин переполнился или не хватило cap. */
function play(G, def, bot, seed, cap) {
  const b = BOTS[bot];
  G.seed(seed);
  G.levelStart(Object.assign({}, def, { drops: cap }));
  const S = G.S, LV = G.LV;
  let used = 0;
  while (!LV.won && !LV.lost) {
    if (G.levelCanDrop()) {
      S.cool = 0; S.aimX = chooseX(G, b);
      G.fire(); used = S.drops;
    }
    const ticks = Math.round(b.wait*30);
    for (let k = 0; k < ticks && !LV.won && !LV.lost; k++) {
      for (let i = 0; i < 4; i++) G.physics(1/120);
      G.levelCheck(1/30);
    }
  }
  return { used: LV.won ? used : Infinity, lost: LV.lost, drops: used };
}
module.exports = { BOTS, play };
