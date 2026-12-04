// Считает жизни, монеты и темп: сколько дней и попыток уходит на уровни, где
// игрок упирается в пустые жизни и хватает ли монет. В конце проверяет, что
// застрять навсегда нельзя.
//
//   node tools/balance.js --json balance.json
//   node tools/economy.js balance.json [--nohelp] [--stuck]
//
// Жизни, монеты и подмогу ведёт сам journey/wallet.js, только часы здесь свои.
// Бот уже сыграл каждый уровень сотни раз, и известно, сколько бросков ему
// понадобилось. Здесь попытка — случайная запись из этих игр.
//
// Уровни 26–100 ещё не придуманы. Прогноз для них: те же партии первого острова,
// но запас бросков урезан под цель своего острова, а попытка длиннее.
const fs = require("fs"), path = require("path"), file = f => path.join(__dirname, "..", "journey", f);
const base = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const G = new Function(fs.readFileSync(file("levels.js"), "utf8") + "; return { LEVELS, STOP_LEN };")();
if (base.length !== G.LEVELS.length) { console.error("нужны партии всех уровней: в файле " + base.length + " из " + G.LEVELS.length); process.exit(1); }

const HARDER = [0, .15, .28, .36], FLOOR = .18, LONGER = [1, 1.2, 1.4, 1.5];      // по островам
const quant = (a, p) => a[Math.max(0, Math.ceil(p*a.length) - 1)] ?? Infinity;
const rows = [];
for (let k = 0; k < 4; k++) for (const r of base) {
  const pass = k ? Math.max(FLOOR, r.pass - HARDER[k]) : r.pass, d = G.LEVELS[r.l];
  rows.push(k ? { ...r, pass, long: LONGER[k], N: quant(r.used.middle, pass),
    stars: [quant(r.used.middle, pass*0.25), quant(r.used.middle, pass*0.6)] } : { ...r, long: 1, N: d.drops, stars: d.stars });
}

// ---- кошелёк игры с нашими часами и нашей памятью вместо localStorage ----
const MIN = 60000;
let T = 0, mem = {};
const B = new Function("Date", "storeGet", "storeSet", "LEVELS", "STOP_LEN", fs.readFileSync(file("wallet.js"), "utf8") +
  "; return { ECON, loadWallet, walletTick, walletLose, walletUndo, walletWin, walletPay, helpDrops, lifeWait, get W(){ return WALLET; } };")(
  { now: () => T }, k => mem[k] ?? null, (k, v) => { mem[k] = v; return true; }, rows, G.STOP_LEN);
const E = B.ECON;

// допущения: этого в игре ещё нет или знает только живой игрок
const DAILY = 15, WEEK = 40;                    // заказ дня и каждый седьмой день подряд — итерация 4
const ITEM_SAVES = 3;                           // предмет с собой экономит 2–4 броска, см. план
const DROP_SEC = 2.8, MENU_SEC = 15;            // темп живого игрока
// когда и по сколько минут играют за день
const HABIT = { "раз в день, 15 мин": [[21, 15]], "три раза, по 10 мин": [[8, 10], [13, 10], [21, 10]] };
const pickOf = a => a[(Math.random()*a.length) | 0];

function life(bot, habit, help) {
  T = 0; mem = {}; B.loadWallet({});
  const W = B.W;
  let l = 0, waits = 0, play = 0, earned = E.start, spent = 0;
  const tries = rows.map(() => 0), stars = rows.map(() => 0), isl = [];
  for (let day = 0; day < 120 && l < rows.length; day++) {
    const bonus = DAILY + (day % 7 === 6 ? WEEK : 0); W.coins += bonus; earned += bonus;
    for (const [h, len] of habit) {
      T = Math.max(T, (day*1440 + h*60)*MIN); const end = T + len*MIN;
      while (T < end && l < rows.length) {
        B.walletTick();
        if (!W.lives) { waits++; break; }
        const r = rows[l], n = l + 1, fails = W.fails[n] || 0;
        let u = pickOf(r.used[bot]) ?? Infinity;
        if (fails >= 2 && B.walletPay(E.item)) { spent += E.item; u -= ITEM_SAVES; }
        const N = r.N + (help ? B.helpDrops(n) : 0);
        tries[l]++;
        let ok = u <= N, used = Math.min(u, N);
        if (!ok) {
          B.walletLose(n);
          if (u <= N + E.extraDrops && fails >= 1 && B.walletPay(E.extra)) { spent += E.extra; B.walletUndo(n); ok = true; used = u; }
        }
        const t = (used*r.long*DROP_SEC + MENU_SEC)/60; T += t*MIN; play += t;
        if (!ok) continue;
        stars[l] = u <= r.stars[0] ? 3 : u <= r.stars[1] ? 2 : 1;
        earned += B.walletWin(n, 0, stars[l]); l++;
        if (l % 25 === 0) isl.push({ day: day + 1, play, coins: W.coins, earned, spent, waits });
      }
    }
  }
  return { isl, tries, stars };
}
const avg = a => a.reduce((x, y) => x + y, 0)/a.length;
const q = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor(p*(a.length - 1))];
const RU = { blind: "бросает наугад", novice: "новичок", middle: "средний", master: "мастер" }, N = 3000;
const help = !process.argv.includes("--nohelp");
if (!process.argv.includes("--stuck")) for (const hn in HABIT) for (const b in RU) {
  const R = Array.from({ length: N }, () => life(b, HABIT[hn], help));
  console.log(`\n${RU[b]}, ${hn}${help ? "" : ", без подмоги"}`);
  for (let k = 0; k < 4; k++) {
    const on = R.filter(x => x.isl[k]), d = f => avg(on.map(x => f(x.isl[k]) - (k ? f(x.isl[k-1]) : 0)));
    const tr = i => R.map(x => x.tries[i]), from = 25*k, ids = Array.from({ length: 25 }, (_, i) => from + i);
    console.log(`  остров ${k+1}: пройден к дню ${q(on.map(x => x.isl[k].day), .5)} | игры ${Math.round(d(x => x.play))} мин | попыток на ур. ${avg(ids.map(i => avg(tr(i)))).toFixed(2)}`
      + `, на последнем ${avg(tr(from + 24)).toFixed(1)} (у 5% больше ${q(tr(from + 24), .95)}) | жизни кончались ${d(x => x.waits).toFixed(1)} раз`
      + ` | звёзд ${avg(R.map(x => ids.reduce((s, i) => s + x.stars[i], 0))).toFixed(0)}/75 | монет +${Math.round(d(x => x.earned))} −${Math.round(d(x => x.spent))}, в кошельке ${Math.round(avg(on.map(x => x.isl[k].coins)))}`);
  }
}

// ============== ЗАСТРЯТЬ НАВСЕГДА НЕЛЬЗЯ ==============
const bad = [];

// 1. Жизнь всегда возвращается не позже чем через lifeMs, что бы ни случилось с
//    часами и с записью: игру закрывают, время переводят, данные портятся.
const JUNK = ["", "null", "{", "[]", "5", "{\"lives\":-3,\"coins\":-50,\"at\":1e18}", "{\"lives\":\"x\",\"at\":null,\"fails\":7}",
  "{\"lives\":0,\"at\":-1}", "{\"lives\":0.4,\"coins\":1e99,\"fails\":{\"3\":-2,\"4\":1e9}}"];
const rnd = n => Math.floor(Math.random()*n), EVENTS = 300000, seen = {};
T = 1.8e12; mem = {}; B.loadWallet({});
for (let i = 0; i < EVENTS && bad.length < 5; i++) {
  const n = 1 + rnd(25), ev = ["проигрыш", "проигрыш", "проигрыш", "+5 бросков", "победа", "покупка", "прошло время", "часы назад", "часы вперёд", "закрыли", "порча"][rnd(11)];
  seen[ev] = (seen[ev] || 0) + 1;
  B.walletTick();
  if (ev === "проигрыш") { if (B.W.lives) B.walletLose(n); }
  else if (ev === "+5 бросков") { if (B.W.lives) { B.walletLose(n); if (B.walletPay(E.extra)) B.walletUndo(n); } }
  else if (ev === "победа") B.walletWin(n, rnd(4), 1 + rnd(3));
  else if (ev === "покупка") B.walletPay(E.item);
  else if (ev === "прошло время") T += rnd(40*MIN);
  else if (ev === "часы назад") T = Math.max(0, T - rnd(3*365*1440)*MIN);      // раньше 1970 года часов не бывает
  else if (ev === "часы вперёд") T += rnd(3*365*1440)*MIN;
  else if (ev === "закрыли") { T += rnd(90*MIN); B.loadWallet({}); }
  else { mem.fruitJugWallet = JUNK[rnd(JUNK.length)]; B.loadWallet({}); }
  const W = B.W, w = B.lifeWait(1);
  if (!(Number.isInteger(W.lives) && W.lives >= 0 && W.lives <= E.lives)) bad.push(ev + ": жизней " + W.lives);
  if (!(Number.isInteger(W.coins) && W.coins >= 0)) bad.push(ev + ": монет " + W.coins);
  if (!(w >= 0 && w <= E.lifeMs)) bad.push(ev + ": до жизни " + w + " мс");
  for (let k = 1; k <= 25; k++) if (!(B.helpDrops(k) >= 0 && B.helpDrops(k) <= E.helpMax)) bad.push(ev + ": подмога " + B.helpDrops(k));
  if (w) {                                      // закрыли игру и открыли ровно через обещанное время
    const keep = [T, mem.fruitJugWallet];
    T += w; B.loadWallet({});
    if (!B.W.lives) bad.push(ev + ": жизнь не вернулась в срок");
    [T, mem.fruitJugWallet] = keep; B.loadWallet({});
  }
}
console.log(`\nЖизни: ${EVENTS} случайных событий (${Object.keys(seen).join(", ")}), самое долгое ожидание — ${E.lifeMs/MIN} мин`);

// 2. Каждый уровень рано или поздно пройдёт даже тот, кто бросает наугад и не
//    тратит ни монеты. «Ещё хуже» — ему же нужно на четверть больше бросков.
console.log("\nБез монет. Сколько попыток хватит 999 игрокам из 1000, и сколько из-за этого ждать жизни:");
const MAX_TRIES = 30, WORST = { ...RU, worse: "ещё хуже" }; delete WORST.master;
for (const b in WORST) {
  const list = rows.slice(0, 25).map((r, i) => {
    const u = (r.used[b === "worse" ? "blind" : b]).map(x => (x ?? Infinity)*(b === "worse" ? 1.25 : 1));
    const chance = k => { B.W.fails = { [i+1]: k }; const n = r.N + (help ? B.helpDrops(i+1) : 0); return u.filter(x => x <= n).length/u.length; };
    let k = 0, left = 1, half = 0;
    while (left > 0.001 && k < 1000) { left *= 1 - chance(k++); if (!half && left <= 0.5) half = k; }
    return { n: i + 1, first: chance(0), full: chance(99), half, k };
  }).sort((x, y) => y.k - x.k || x.full - y.full);
  console.log("  " + WORST[b]);
  for (const x of list.slice(0, 3)) console.log(`    уровень ${x.n}: с первого раза ${Math.round(100*x.first)}%, с полной подмогой ${Math.round(100*x.full)}%`
    + ` | половине хватит попыток: ${x.half}, 999 из 1000: ${x.k} — это ${(Math.max(0, x.k - E.lives)*E.lifeMs/MIN/60).toFixed(1)} ч ожидания`);
  for (const x of list) if (x.k > MAX_TRIES) bad.push(`${WORST[b]}, уровень ${x.n}: больше ${MAX_TRIES} попыток`);
}
console.log(bad.length ? "\nПЛОХО:\n  " + bad.join("\n  ") : "\nЗастрять навсегда нельзя.");
process.exit(bad.length ? 1 : 0);
