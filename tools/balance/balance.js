// Считает сложность уровней «Путешествия» ботами на настоящей физике игры.
//
//   node tools/balance/balance.js                 все уровни, 200 попыток на бота
//   node tools/balance/balance.js --levels 6-10 --runs 400
//   node tools/balance/balance.js --write         вписать drops и stars в journey/levels.js
//   node tools/balance/balance.js --json игры.json       сохранить сыгранные партии
//   node tools/balance/balance.js --from игры.json --write   другая цель pass без новых партий
//   node tools/balance/balance.js --daily --write        то же для заказов дня, journey/daily.js
//   TRY=файл.js node tools/balance/balance.js     посчитать черновики вместо levels.js
//
// Запас бросков уровня — это квантиль: берём столько, чтобы средний игрок
// проходил долю попыток, записанную в уровне как pass.
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads");
const fs = require("fs"), path = require("path"), os = require("os");
const { play, BOTS } = require("./bots");

if (process.argv.includes("--daily")) process.env.DAILY = "1";     // рабочие потоки видят только окружение
const load = () => {
  const G = require("./sandbox")();
  if (process.env.DAILY) G.LEVELS = G.DAILY;
  if (process.env.TRY) G.LEVELS = require(path.resolve(process.env.TRY));
  return G;
};
if (!isMainThread) {
  const G = load();
  parentPort.on("message", job => {
    if (!job) process.exit(0);
    const out = [];
    for (let i = 0; i < job.n; i++)
      out.push(play(G, G.LEVELS[job.level], job.bot, job.seed + i, job.cap));
    parentPort.postMessage({ job, out });
  });
  return;
}

const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i < 0 ? d : (process.argv[i+1] || true); };
const G = load();
const runs = +arg("runs", 200), WRITE = process.argv.includes("--write");
const [from, to] = String(arg("levels", "1-" + G.LEVELS.length)).split("-").map(Number);

// теория: сколько «вишен» нужно заказам и сколько даёт средний бросок
function theory(d) {
  const need = d.orders.reduce((s, o) => s + o[1]*G.mixCost(G.RECIPES[o[0]].mix), 0);
  let w = 0, v = 0;
  d.pool.forEach((n, t) => { if (t) { w += n; v += n*(1 << (t-1)); } });
  const ice = (d.ice || []).reduce((s, i) => s + (1 << (i[0]-1)), 0);
  return { need, per: v/w, min: Math.max(1, (need - ice)/(v/w)) };
}

const FROM = arg("from"), q = (a, p) => a[Math.min(a.length - 1, Math.max(0, Math.ceil(p*a.length) - 1))];
const res = {}, t0 = Date.now();
if (FROM) {
  for (const r of JSON.parse(fs.readFileSync(FROM, "utf8"))) {
    res[r.l] = {};
    for (const b in r.used) res[r.l][b] = r.used[b].map(u => ({ used: u ?? Infinity, lost: "", drops: 0 }));
  }
  return report();
}
const jobs = [], CHUNK = 10;
for (let l = from - 1; l < (to || from); l++) {
  const cap = Math.min(160, Math.max(40, Math.round(theory(G.LEVELS[l]).min*6)));
  for (const bot in BOTS) {
    const n = bot === "master" ? Math.ceil(runs/3) : runs;      // мастер считает каждый бросок раз в 20 дольше
    for (let s = 0; s < n; s += CHUNK)
      jobs.push({ level: l, bot, seed: 1000*(l+1)*100 + s, n: Math.min(CHUNK, n - s), cap });
  }
}
let left = jobs.length;
const W = Math.max(1, os.cpus().length - 2);
for (let i = 0; i < W; i++) {
  const w = new Worker(__filename);
  const next = () => w.postMessage(jobs.shift() || null);
  w.on("error", e => { console.error(e); process.exit(1); });
  w.on("message", m => {
    const r = res[m.job.level] = res[m.job.level] || {};
    (r[m.job.bot] = r[m.job.bot] || []).push(...m.out);
    next();
    if (--left === 0) report();
  });
  next();
}

function report() {
  const pct = x => String(Math.round(x*100)).padStart(4) + "%";
  console.log("ур. | заказы цена | мин. бросков | цель | броски (3*,2*) | наугад новичок средний мастер | переполн. ср. | КПД");
  const rows = [];
  for (const l of Object.keys(res).map(Number).sort((a, b) => a - b)) {
    const d = G.LEVELS[l], th = theory(d), r = res[l], used = {};
    for (const b in r) used[b] = r[b].map(x => x.used).sort((x, y) => x - y);
    let N = q(used.middle, d.pass), note = "";
    const reach = used.middle.filter(x => x < Infinity).length / used.middle.length;
    if (N === Infinity) { N = q(used.middle, Math.max(0.01, reach*0.97)); note = " цель недостижима, предел " + pct(reach); }
    const stars = [q(used.middle, d.pass*0.25), q(used.middle, d.pass*0.6)];
    // пороги обязаны различаться, иначе две звезды получить нельзя
    stars[1] = Math.min(N - 1, Math.max(stars[1], stars[0] + 1)); stars[0] = Math.min(stars[0], stars[1] - 1);
    const top = used.middle.filter(u => u <= stars[0]).length / used.middle.length;
    const ready = d.orders.filter(o => d.pool[Math.max(...G.RECIPES[o[0]].mix)]).map(o => G.RECIPES[o[0]].name);
    if (ready.length && l >= 5 && !process.env.DAILY) note += " главный фрукт падает готовым: " + ready.join(", ");
    if (top < 0.08) note += " три звезды берут лишь " + pct(top).trim() + " — уровень слишком жёсткий";
    const win = b => used[b].filter(x => x <= N).length / used[b].length;
    const over = r.middle.filter(x => x.lost === "overflow" && x.drops <= N).length / r.middle.length;
    rows.push({ l, N, stars, pass: d.pass, used, p: { blind: win("blind"), novice: win("novice"), middle: win("middle"), master: win("master") }, over, min: th.min });
    console.log(String(l+1).padStart(3), "|", String(th.need).padStart(4), "@", th.per.toFixed(2), "|", th.min.toFixed(1).padStart(5),
      "|", pct(d.pass), "|", String(N).padStart(3), "(" + stars.join(",") + ")", "|", pct(win("blind")), pct(win("novice")), pct(win("middle")), pct(win("master")),
      "|", pct(over), "|", (th.min/q(used.middle, reach*0.5)).toFixed(2), "| запас", (N/th.min).toFixed(2), note);
  }
  console.log("прогонов: " + res[Object.keys(res)[0]].middle.length + " на бота, " + ((Date.now() - t0)/1000).toFixed(0) + " с");
  const out = arg("json"); if (out) fs.writeFileSync(out, JSON.stringify(rows));
  if (WRITE) {
    const name = process.env.DAILY ? "daily.js" : "levels.js", f = path.join(__dirname, "..", "..", "journey", name);
    let n = -1; const by = Object.fromEntries(rows.map(r => [r.l, r]));
    fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/drops:\d+(, stars:\[[^\]]*\])?/g, (m, stars) => {
      const r = by[++n]; return r ? `drops:${r.N}` + (stars ? `, stars:[${r.stars.join(",")}]` : "") : m;
    }));
    console.log("вписано в journey/" + name);
  }
  process.exit(0);
}
