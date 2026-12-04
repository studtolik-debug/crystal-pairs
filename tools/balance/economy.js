// Считает жизни, монеты и темп: сколько дней и попыток уходит на уровни, где
// игрок упирается в пустые жизни и хватает ли монет. В конце проверяет, что
// застрять навсегда нельзя.
//
//   node tools/balance/balance.js --json balance.json
//   node tools/balance/balance.js --daily --json daily.json
//   node tools/balance/economy.js balance.json daily.json [--nohelp] [--stuck]
//
// Жизни, монеты, подмогу, заказ дня и сундуки ведёт сам journey/wallet.js, только часы здесь свои.
// Бот уже сыграл каждый уровень сотни раз, и известно, сколько бросков ему
// понадобилось. Здесь попытка — случайная запись из этих игр.
//
// Уровни 26–100 ещё не придуманы. Прогноз для них: те же партии первого острова,
// но запас бросков урезан под цель своего острова, а попытка длиннее.
const fs = require("fs"), path = require("path"), file = f => path.join(__dirname, "..", "..", "journey", f);
const [base, daily] = [2, 3].map(i => JSON.parse(fs.readFileSync(process.argv[i], "utf8")));
const G = new Function(["levels.js", "daily.js"].map(f => fs.readFileSync(file(f), "utf8")).join("\n") + "; return { LEVELS, STOP_LEN, STOPS, DAILY };")();
for (const [a, b, what] of [[base, G.LEVELS, "уровней"], [daily, G.DAILY, "заказов дня"]])
  if (a.length !== b.length) { console.error(`нужны партии всех ${what}: в файле ${a.length} из ${b.length}`); process.exit(1); }
daily.forEach(r => { r.N = G.DAILY[r.l].drops; });

const HARDER = [0, .15, .28, .36], FLOOR = .18, LONGER = [1, 1.2, 1.4, 1.5];      // по островам
const quant = (a, p) => a[Math.max(0, Math.ceil(p*a.length) - 1)] ?? Infinity;
const rows = [];
for (let k = 0; k < 4; k++) for (const r of base) {
  const pass = k ? Math.max(FLOOR, r.pass - HARDER[k]) : r.pass, d = G.LEVELS[r.l];
  rows.push(k ? { ...r, pass, long: LONGER[k], N: quant(r.used.middle, pass),
    stars: [quant(r.used.middle, pass*0.25), quant(r.used.middle, pass*0.6)] } : { ...r, long: 1, N: d.drops, stars: d.stars });
}

[rows, daily].forEach(a => a.forEach(r => { r.drops = r.N; }));        // подмога зависит от запаса уровня

// ---- кошелёк игры с нашими часами и нашей памятью вместо localStorage ----
const MIN = 60000, DAY = 1440*MIN;
let T = 0, mem = {};
class Clock extends Date {
  constructor(...a) { super(...(a.length ? a : [T])); }
  static now() { return T; }
}
const B = new Function("Date", "storeGet", "storeSet", "LEVELS", "STOP_LEN", "STOPS", "DAILY", fs.readFileSync(file("wallet.js"), "utf8") +
  "; return { ECON, loadWallet, walletTick, walletLose, walletUndo, walletBuyLife, walletWin, walletPay, helpDrops, lifeWait, today, dayOrder, dayState, dayWait, dayStart, dayWin, chestReady, openChest, get W(){ return WALLET; } };")(
  Clock, k => mem[k] ?? null, (k, v) => { mem[k] = v; return true; }, rows, G.STOP_LEN, G.STOPS, daily);
const E = B.ECON;

// допущения: это знает только живой игрок
const DAY_FROM = 10, DAY_TRIES = 4;             // заказ дня: открыт после уровня 10, терпения на столько попыток в день
const ITEM_SAVES = 3;                           // предмет с собой экономит 2–4 броска, см. план
const DROP_SEC = 2.8, MENU_SEC = 15;            // темп живого игрока
// когда и по сколько минут играют за день
const HABIT = { "раз в день, 15 мин": [[21, 15]], "три раза, по 10 мин": [[8, 10], [13, 10], [21, 10]], "раз в день, 45 мин": [[20, 45]] };
const pickOf = a => a[(Math.random()*a.length) | 0];

function life(bot, habit, help) {
  const t0 = new Date(2027, 0, 1 + Math.floor(Math.random()*28)).getTime();       // начать можно в любой день круга
  T = t0; mem = {}; B.loadWallet({});
  const W = B.W;
  let l = 0, waits = 0, play = 0, earned = E.start, spent = 0, days = 0, dayWins = 0, dayTries = 0, dayPay = 0, prog = {}, chests = 0, bought = 0, lost = 0;
  const tries = rows.map(() => 0), stars = rows.map(() => 0), isl = [];
  for (let day = 0; day < 120 && l < rows.length; day++) {
    let left = l >= DAY_FROM ? DAY_TRIES : 0;
    if (left) days++;
    for (const [h, len] of habit) {
      T = Math.max(T, t0 + day*DAY + h*60*MIN); const end = T + len*MIN;
      for (; left && T < end; left--) {           // сначала заказ дня: он не стоит жизней
        const t = B.today(); B.dayStart(t);
        const r = B.dayOrder(t), u = pickOf(r.used[bot]) ?? Infinity, N = r.N + (help ? B.helpDrops(0) : 0);
        const m = (Math.min(u, N)*DROP_SEC + MENU_SEC)/60; T += m*MIN; play += m; dayTries++;
        if (u > N) { B.walletLose(0); continue; }
        const c = B.dayWin(t); earned += c; dayPay += c; dayWins++; left = 0; break;
      }
      while (T < end && l < rows.length) {
        B.walletTick();
        if (!W.lives) {                           // жизни кончились: купить или отложить игру
          waits++;
          if (!B.walletBuyLife()) break;
          spent += E.life; bought++;
        }
        const r = rows[l], n = l + 1, fails = W.fails[n] || 0;
        let u = pickOf(r.used[bot]) ?? Infinity;
        if (fails >= 2 && B.walletPay(E.item)) { spent += E.item; u -= ITEM_SAVES; }
        const N = r.N + (help ? B.helpDrops(n) : 0);
        tries[l]++;
        let ok = u <= N, used = Math.min(u, N);
        if (!ok) {
          B.walletLose(n); lost++;
          if (u <= N + E.extraDrops && fails >= 1 && B.walletPay(E.extra)) { spent += E.extra; B.walletUndo(n); lost--; ok = true; used = u; }
        }
        const t = (used*r.long*DROP_SEC + MENU_SEC)/60; T += t*MIN; play += t;
        if (!ok) continue;
        stars[l] = u <= r.stars[0] ? 3 : u <= r.stars[1] ? 2 : 1;
        earned += B.walletWin(n, 0, stars[l]); l++;
        prog[n] = { s: stars[l-1] };
        if (l % G.STOP_LEN === 0) { const c = B.openChest(prog, l/G.STOP_LEN - 1); earned += c; chests += c > 0; }
        if (l % 25 === 0) isl.push({ day: day + 1, play, coins: W.coins, earned, spent, waits, bought, lost });
      }
    }
  }
  return { isl, tries, stars, days, dayWins, dayTries, dayPay, chests };
}
const avg = a => a.reduce((x, y) => x + y, 0)/a.length;
const q = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor(p*(a.length - 1))];
const RU = { blind: "бросает наугад", novice: "новичок", middle: "средний", master: "мастер" }, N = 3000;
const help = !process.argv.includes("--nohelp");
const p3 = (r, b) => r.used[b].filter(u => (u ?? Infinity) <= r.stars[0]).length/r.used[b].length;

// ---- сундуки: сколько лишних побед и попыток стоит собрать все звёзды остановки ----
if (!process.argv.includes("--stuck")) {
  console.log(`Сундук (${E.chest} монет): сколько попыток уйдёт на все 15 звёзд остановки`);
  for (const b in RU) console.log("  " + RU[b] + ": " + G.STOPS.map((s, k) =>
    Math.round(rows.slice(k*G.STOP_LEN, (k + 1)*G.STOP_LEN).reduce((sum, r) => sum + 1/Math.max(1e-3, p3(r, b)), 0))).join(", "));
}
if (!process.argv.includes("--stuck")) for (const hn in HABIT) for (const b in RU) {
  const R = Array.from({ length: N }, () => life(b, HABIT[hn], help));
  console.log(`\n${RU[b]}, ${hn}${help ? "" : ", без подмоги"}`);
  const per = f => avg(R.map(x => x.days ? f(x)/x.days : 0));
  console.log(`  заказ дня: выполнен в ${Math.round(100*per(x => x.dayWins))}% дней, попыток в день ${per(x => x.dayTries).toFixed(1)}, монет в день ${per(x => x.dayPay).toFixed(0)}`
    + ` | сундуков с первых побед: ${avg(R.map(x => x.chests)).toFixed(1)}`);
  for (let k = 0; k < 4; k++) {
    const on = R.filter(x => x.isl[k]), d = f => avg(on.map(x => f(x.isl[k]) - (k ? f(x.isl[k-1]) : 0)));
    const tr = i => R.map(x => x.tries[i]), from = 25*k, ids = Array.from({ length: 25 }, (_, i) => from + i);
    console.log(`  остров ${k+1}: пройден к дню ${q(on.map(x => x.isl[k].day), .5)} | игры ${Math.round(d(x => x.play))} мин | попыток на ур. ${avg(ids.map(i => avg(tr(i)))).toFixed(2)}`
      + `, на последнем ${avg(tr(from + 24)).toFixed(1)} (у 5% больше ${q(tr(from + 24), .95)}) | потеряно жизней ${d(x => x.lost).toFixed(1)}, кончались ${d(x => x.waits).toFixed(1)} раз, куплено ${d(x => x.bought).toFixed(1)}`
      + ` | звёзд ${avg(R.map(x => ids.reduce((s, i) => s + x.stars[i], 0))).toFixed(0)}/75 | монет +${Math.round(d(x => x.earned))} −${Math.round(d(x => x.spent))}, в кошельке ${Math.round(avg(on.map(x => x.isl[k].coins)))}`);
  }
}

// ============== ЗАСТРЯТЬ НАВСЕГДА НЕЛЬЗЯ ==============
const bad = [];

// 1. Жизнь всегда возвращается не позже чем через lifeMs, что бы ни случилось с
//    часами и с записью: игру закрывают, время переводят, данные портятся.
const JUNK = ["", "null", "{", "[]", "5", "{\"lives\":-3,\"coins\":-50,\"at\":1e18}", "{\"lives\":\"x\",\"at\":null,\"fails\":7}",
  "{\"lives\":0,\"at\":-1}", "{\"day\":{\"last\":1e9,\"n\":-4,\"on\":\"x\"},\"chests\":7}", "{\"day\":null,\"chests\":{\"0\":1,\"99\":1}}", "{\"lives\":0.4,\"coins\":1e99,\"fails\":{\"3\":-2,\"4\":1e9}}"];
const rnd = n => Math.floor(Math.random()*n), EVENTS = 300000, seen = {};
T = 1.8e12; mem = {}; B.loadWallet({});
for (let i = 0; i < EVENTS && bad.length < 5; i++) {
  const n = 1 + rnd(25), had = B.W.coins, ev = ["проигрыш", "проигрыш", "проигрыш", "+5 бросков", "победа", "покупка", "прошло время", "часы назад", "часы вперёд", "закрыли", "порча",
    "заказ дня", "заказ дня", "проигран заказ дня", "сундук", "куплена жизнь"][rnd(16)];
  seen[ev] = (seen[ev] || 0) + 1;
  B.walletTick();
  if (ev === "проигрыш") { if (B.W.lives) B.walletLose(n); }
  else if (ev === "+5 бросков") { if (B.W.lives) { B.walletLose(n); if (B.walletPay(E.extra)) B.walletUndo(n); } }
  else if (ev === "победа") B.walletWin(n, rnd(4), 1 + rnd(3));
  else if (ev === "покупка") B.walletPay(E.item);
  else if (ev === "куплена жизнь") {
    const lives = B.W.lives, can = lives < E.lives && had >= E.life, ok = B.walletBuyLife();
    if (ok !== can || B.W.lives !== lives + ok || B.W.coins !== had - ok*E.life) bad.push(`${ev}: было ${lives} жизней и ${had} монет, стало ${B.W.lives} и ${B.W.coins}`);
  }
  else if (ev === "прошло время") T += rnd(40*MIN);
  else if (ev === "часы назад") T = Math.max(2*DAY, T - rnd(3*365*1440)*MIN);  // раньше 1970 года часов не бывает ни в каком поясе
  else if (ev === "часы вперёд") T += rnd(3*365*1440)*MIN;
  else if (ev === "закрыли") { T += rnd(90*MIN); B.loadWallet({}); }
  else if (ev === "заказ дня") {
    const t = B.today(), was = B.dayState(); B.dayStart(t);
    const c = B.dayWin(t), want = was.done ? 0 : E.daily + ((was.n + 1) % 7 ? 0 : E.week);
    if (c !== want || B.W.coins !== had + want) bad.push(`${ev}: дали ${c} вместо ${want}`);
    if (!B.dayState().done || B.dayWin(t)) bad.push(ev + ": награду можно взять дважды");
  }
  else if (ev === "проигран заказ дня") {
    const lives = B.W.lives; B.dayStart(B.today()); B.walletLose(0);
    if (B.W.lives < lives) bad.push(ev + ": отнял жизнь");
  }
  else if (ev === "сундук") {
    const s = rnd(5), p = {}; for (let k = 1; k <= 5; k++) p[s*5 + k] = { s: rnd(12) ? 3 : 2 };
    const ready = !B.W.chests[s] && Object.values(p).every(x => x.s === 3), c = B.openChest(p, s);
    if (c !== (ready ? E.chest : 0) || B.openChest(p, s)) bad.push(ev + ": дали " + c);
  }
  else { mem.fruitJugWallet = JUNK[rnd(JUNK.length)]; B.loadWallet({}); }
  const W = B.W, w = B.lifeWait(1);
  if (!(Number.isInteger(W.lives) && W.lives >= 0 && W.lives <= E.lives)) bad.push(ev + ": жизней " + W.lives);
  if (!(Number.isInteger(W.coins) && W.coins >= 0)) bad.push(ev + ": монет " + W.coins);
  if (!(w >= 0 && w <= E.lifeMs)) bad.push(ev + ": до жизни " + w + " мс");
  for (let k = 1; k <= 25; k++) if (!(B.helpDrops(k) >= 0 && B.helpDrops(k) <= Math.ceil(rows[k-1].N*E.helpPart))) bad.push(ev + ": подмога " + B.helpDrops(k));
  if (!(B.helpDrops(0) >= 0 && B.helpDrops(0) <= Math.ceil(Math.max(...daily.map(r => r.N))*E.helpPart))) bad.push(ev + ": подмога в заказе дня " + B.helpDrops(0));
  if (B.dayState().done) {                      // следующий заказ приходит точно в обещанное время
    const keep = T, wait = B.dayWait();
    if (!(wait > 0 && wait <= 2*DAY + 60*MIN)) bad.push(ev + ": до заказа дня " + wait + " мс");
    T += wait - 1000; if (!B.dayState().done) bad.push(ev + ": заказ дня пришёл раньше срока");
    T += 1000; if (B.dayState().done) bad.push(ev + ": заказ дня не пришёл в срок");
    T = keep;
  }
  if (w) {                                      // закрыли игру и открыли ровно через обещанное время
    const keep = [T, mem.fruitJugWallet];
    T += w; B.loadWallet({});
    if (!B.W.lives) bad.push(ev + ": жизнь не вернулась в срок");
    [T, mem.fruitJugWallet] = keep; B.loadWallet({});
  }
}
console.log(`\nЖизни и заказ дня: ${EVENTS} случайных событий (${Object.keys(seen).join(", ")}), самое долгое ожидание — ${E.lifeMs/MIN} мин`);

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
