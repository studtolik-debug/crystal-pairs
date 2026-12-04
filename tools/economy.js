// Считает жизни, монеты и темп: сколько дней и попыток уходит на уровни, где
// игрок упирается в пустые жизни и хватает ли монет.
//
//   node tools/balance.js --json balance.json
//   node tools/economy.js balance.json [--nohelp]
//
// Бот уже сыграл каждый уровень сотни раз, и известно, сколько бросков ему
// понадобилось. Здесь попытка — случайная запись из этих игр.
//
// Уровни 26–100 ещё не придуманы. Прогноз для них: те же партии первого острова,
// но запас бросков урезан под цель своего острова, а попытка длиннее.
const base = JSON.parse(require("fs").readFileSync(process.argv[2], "utf8"));
const HARDER = [0, .15, .28, .36], FLOOR = .18, LONGER = [1, 1.2, 1.4, 1.5];      // по островам
const quant = (a, p) => a[Math.max(0, Math.ceil(p*a.length) - 1)] ?? Infinity;
const rows = [];
for (let k = 0; k < 4; k++) for (const r of base) {
  const pass = k ? Math.max(FLOOR, r.pass - HARDER[k]) : r.pass;
  rows.push(k ? { ...r, l: r.l + 25*k, pass, long: LONGER[k], N: quant(r.used.middle, pass),
    stars: [quant(r.used.middle, pass*0.25), quant(r.used.middle, pass*0.6)] } : { ...r, long: 1 });
}

const E = {
  lives: 5, lifeMin: 25,                        // запас и минут на одну жизнь
  start: 50,                                    // монет новичку
  win: [5, 10, 25],                             // обычный / трудный / последний на остановке
  star: 2, daily: 15, week: 40,                 // за новую звезду, заказ дня, каждый седьмой день подряд
  extra: 60, extraDrops: 5,                     // «+5 бросков», когда чуть не хватило
  boost: 40, boostDrops: 3,                     // предмет с собой; экономит 2–4 броска, см. план
  helpFrom: 3, helpStep: 1, helpMax: 4,         // после трёх неудач подряд +1 бросок, потом ещё, не больше +4
  dropSec: 2.8, menuSec: 15                     // темп живого игрока — допущение
};
// когда и по сколько минут играют за день
const HABIT = { "раз в день, 15 мин": [[21, 15]], "три раза, по 10 мин": [[8, 10], [13, 10], [21, 10]] };
const kind = r => (r.l % 5 === 4 ? 2 : r.pass <= 0.65 ? 1 : 0);
const pickOf = a => a[(Math.random()*a.length) | 0];

function life(bot, habit, help) {
  let coins = E.start, lives = E.lives, at = 0, l = 0, fails = 0, waits = 0, play = 0;
  const tries = rows.map(() => 0), stars = rows.map(() => 0), isl = [], mark = () => isl.push({ day: 0, play, coins, earned, spent, waits });
  let earned = E.start, spent = 0;
  for (let day = 0; day < 120; day++) {
    const bonus = E.daily + (day % 7 === 6 ? E.week : 0); coins += bonus; earned += bonus;
    for (const [h, len] of habit) {
      let now = day*1440 + h*60; const end = now + len;
      const fill = () => {
        if (lives >= E.lives) { at = now; return; }
        const n = Math.floor((now - at)/E.lifeMin);
        if (n > 0) { lives = Math.min(E.lives, lives + n); at += n*E.lifeMin; }
      };
      while (now < end && l < rows.length) {
        fill();
        if (!lives) { waits++; break; }
        const r = rows[l]; let u = pickOf(r.used[bot]) ?? Infinity;
        if (fails >= 2 && coins >= E.boost) { coins -= E.boost; spent += E.boost; u -= E.boostDrops; }
        const N = r.N + (help && fails >= E.helpFrom ? Math.min(E.helpMax, E.helpStep*(fails - E.helpFrom + 1)) : 0);
        tries[l]++;
        let ok = u <= N, used = Math.min(u, N);
        if (!ok && u <= N + E.extraDrops && fails >= 1 && coins >= E.extra) { coins -= E.extra; spent += E.extra; ok = true; used = u; }
        const t = (used*r.long*E.dropSec + E.menuSec)/60; now += t; play += t;
        if (ok) {
          const st = u <= r.stars[0] ? 3 : u <= r.stars[1] ? 2 : 1, c = E.win[kind(r)] + E.star*st;
          stars[l] = st; coins += c; earned += c; l++; fails = 0;
          if (l % 25 === 0) { mark(); isl[isl.length - 1].day = day + 1; }
        } else { lives--; fails++; }
      }
    }
    if (l >= rows.length) break;
  }
  return { isl, tries, stars };
}
const avg = a => a.reduce((x, y) => x + y, 0)/a.length;
const q = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor(p*(a.length - 1))];
const RU = { novice: "новичок", middle: "средний", master: "мастер" }, N = 3000;
for (const help of process.argv.includes("--nohelp") ? [false] : [true]) for (const hn in HABIT) for (const b in RU) {
  const R = Array.from({ length: N }, () => life(b, HABIT[hn], help));
  console.log(`
${RU[b]}, ${hn}${help ? "" : ", без подмоги"}`);
  for (let k = 0; k < 4; k++) {
    const on = R.filter(x => x.isl[k]), d = f => avg(on.map(x => f(x.isl[k]) - (k ? f(x.isl[k-1]) : 0)));
    const tr = i => R.map(x => x.tries[i]), from = 25*k, ids = Array.from({ length: 25 }, (_, i) => from + i);
    console.log(`  остров ${k+1}: пройден к дню ${q(on.map(x => x.isl[k].day), .5)} | игры ${Math.round(d(x => x.play))} мин | попыток на ур. ${avg(ids.map(i => avg(tr(i)))).toFixed(2)}`
      + `, на последнем ${avg(tr(from + 24)).toFixed(1)} (у 5% больше ${q(tr(from + 24), .95)}) | жизни кончались ${d(x => x.waits).toFixed(1)} раз`
      + ` | звёзд ${avg(R.map(x => ids.reduce((s, i) => s + x.stars[i], 0))).toFixed(0)}/75 | монет +${Math.round(d(x => x.earned))} −${Math.round(d(x => x.spent))}, в кошельке ${Math.round(avg(on.map(x => x.isl[k].coins)))}`);
  }
}
