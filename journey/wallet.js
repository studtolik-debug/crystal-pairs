/* Кошелёк «Путешествия»: жизни, монеты, подмога, заказ дня и сундуки.

   Здесь нет ни рисования, ни звука, а время берётся только из Date.now().
   Поэтому tools/balance/economy.js гоняет этот же файл со своими часами и проверяет,
   что застрять навсегда нельзя. Цены и награды меняются только здесь. */
"use strict";

var ECON = {
  lives: 5, lifeMs: 25*60000,             /* запас и время на одну жизнь */
  start: 50,                              /* монет новичку */
  win: [5, 10, 25],                       /* первая победа: обычный уровень, трудный, последний на остановке */
  star: 2,                                /* каждая новая звезда */
  item: 40,                               /* предмет с собой */
  extra: 60, extraDrops: 5,               /* «+5 бросков» после проигрыша */
  life: 40,                               /* жизнь, когда они кончились */
  helpFrom: 3, helpPer: 20, helpPart: .35, /* подмога после трёх неудач подряд: за каждую неудачу по броску
                                             на 20 бросков уровня, всего не больше 35% запаса */
  daily: 15, week: 40,                    /* заказ дня; каждый седьмой день подряд — ещё столько */
  chest: 50                               /* сундук остановки за все её звёзды */
};

/* Отладка: все уровни и предметы открыты. Прогресс, книга и кошелёк у неё свои,
   настоящие не меняются. Включают в меню, см. tapSign в ui.js. */
var DEBUG = false;
function slot(key){ return DEBUG ? key + "Debug" : key; }

/* at — когда начала возвращаться следующая жизнь;
   fails — неудачи подряд по уровням, под номером 0 — заказ дня;
   day — заказ дня: last — день, когда он выполнен, n — сколько дней подряд,
         on — день, к которому относятся его неудачи;
   chests — открытые сундуки остановок */
var WALLET_KEY = "fruitJugWallet";
var WALLET = newWallet();
function newWallet(){
  return { coins: ECON.start, lives: ECON.lives, at: Date.now(), fails: {}, day: { last: 0, n: 0, on: 0 }, chests: {} };
}

function whole(v, lo, hi, def){ return typeof v === "number" && isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : def; }
function saveWallet(){ storeSet(slot(WALLET_KEY), JSON.stringify(WALLET)); }
/* prog — пройденные уровни { n: { s: звёзды } } */
function loadWallet(prog){
  var o = null, n;
  try { o = JSON.parse(storeGet(slot(WALLET_KEY)) || "null"); } catch(e){}
  WALLET = newWallet();
  if (o && typeof o === "object"){
    WALLET.coins = whole(o.coins, 0, 1e6, ECON.start);
    WALLET.lives = whole(o.lives, 0, ECON.lives, ECON.lives);
    WALLET.at = whole(o.at, 0, Infinity, WALLET.at);
    for (n=0; n<=LEVELS.length; n++) if (o.fails && o.fails[n] > 0) WALLET.fails[n] = whole(o.fails[n], 1, 999, 1);
    for (n in WALLET.day) if (o.day) WALLET.day[n] = whole(o.day[n], 0, 1e6, 0);
    for (n=0; n<STOPS.length; n++) if (o.chests && o.chests[n]) WALLET.chests[n] = 1;
  } else {
    /* уровни, пройденные до появления монет, оплачиваем задним числом */
    for (n in prog) WALLET.coins += winCoins(+n, 0, prog[n].s);
  }
  DAY_SHIFT = 0;
  if (DEBUG) DAY_SHIFT = Math.max(0, WALLET.day.last - today());  /* отладка продолжается с того дня, до которого дошли */
  walletTick();
  saveWallet();                           /* если запись чинили, отсчёт жизни не должен начинаться заново при каждом запуске */
}

/* ---- жизни ----
   Таймера нет: помним момент, с которого возвращается жизнь, и считаем по часам.
   Так жизни копятся и при закрытой игре. */
function walletTick(){
  var w = WALLET, t = Date.now();
  if (w.lives >= ECON.lives) return;
  if (w.at > t){ w.at = t; saveWallet(); return; }        /* часы перевели назад: ждать не дольше одной жизни */
  var n = Math.floor((t - w.at)/ECON.lifeMs);
  if (n < 1) return;
  w.lives = Math.min(ECON.lives, w.lives + n); w.at += n*ECON.lifeMs;
  saveWallet();
}
/* сколько ждать, пока жизней станет n; 0 — уже есть */
function lifeWait(n){
  walletTick();
  return WALLET.lives >= n ? 0 : WALLET.at + (n - WALLET.lives)*ECON.lifeMs - Date.now();
}
/* n = 0 — заказ дня: жизней он не стоит */
function walletLose(n){
  walletTick();
  if (n){
    if (WALLET.lives >= ECON.lives) WALLET.at = Date.now();       /* запас был полон: отсчёт начинается сейчас */
    WALLET.lives = Math.max(0, WALLET.lives - 1);
  }
  WALLET.fails[n] = (WALLET.fails[n] || 0) + 1;
  saveWallet();
}
/* попытка продолжается: проигрыша не было */
function walletUndo(n){
  walletTick();
  if (n) WALLET.lives = Math.min(ECON.lives, WALLET.lives + 1);
  if (--WALLET.fails[n] < 1) delete WALLET.fails[n];
  saveWallet();
}
/* Купить одну жизнь. Отсчёт до следующей бесплатной идёт, как шёл. */
function walletBuyLife(){
  walletTick();
  if (WALLET.lives >= ECON.lives || !walletPay(ECON.life)) return false;
  WALLET.lives++;
  saveWallet();
  return true;
}
/* сколько бросков добавить к запасу уровня */
function helpDrops(n){
  var f = WALLET.fails[n] || 0;
  if (f < ECON.helpFrom) return 0;
  var d = (n ? LEVELS[n-1] : dayOrder(WALLET.day.on || today())).drops;
  return Math.min(Math.ceil(d*ECON.helpPart), (f - ECON.helpFrom + 1)*Math.max(1, Math.round(d/ECON.helpPer)));
}

/* ---- монеты ---- */
function winCoins(n, was, stars){
  var kind = n % STOP_LEN === 0 ? 2 : LEVELS[n-1].pass <= 0.65 ? 1 : 0;
  return (was ? 0 : ECON.win[kind]) + ECON.star*Math.max(0, stars - was);
}
/* победа: сколько монет дали. was — звёзд на этом уровне было раньше */
function walletWin(n, was, stars){
  var c = winCoins(n, was, stars);
  WALLET.coins += c;
  delete WALLET.fails[n];
  saveWallet();
  return c;
}
function walletPay(price){
  if (WALLET.coins < price) return false;
  WALLET.coins -= price;
  saveWallet();
  return true;
}

/* ---- заказ дня ----
   Дни считаются по дате телефона, поэтому сеть не нужна. День — это номер суток
   от 1 января 1970 года, он пришёлся на четверг. */
var DAY_MS = 86400000;
var DAY_SHIFT = 0;                        /* двигает только отладка */
function today(){
  var d = new Date(Date.now());
  return Math.max(1, Math.floor((d.getTime() - d.getTimezoneOffset()*60000)/DAY_MS) + DAY_SHIFT);
}
function weekday(t){ return (t + 3) % 7; }                /* 0 — понедельник */
function dayOrder(t){ return DAILY[(t + 3) % DAILY.length]; }
/* done — заказ этого дня уже выполнен, n — сколько дней подряд.
   Вчерашняя дата после перелёта на запад — не новый день. Если же запись из
   далёкого будущего (часы спешили и их поправили), заказ снова доступен. */
function dayState(t){
  var gap = (t || today()) - WALLET.day.last;
  return { done: gap === 0 || gap === -1, n: gap >= -1 && gap <= 1 ? WALLET.day.n : 0 };
}
/* сколько ждать следующего заказа */
function dayWait(){
  var d = new Date(Date.now()), more = today() < WALLET.day.last ? 2 : 1;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + more).getTime() - d.getTime();
}
/* новый день — неудачи вчерашнего заказа забыты */
function dayStart(t){
  if (WALLET.day.on === t) return;
  WALLET.day.on = t; delete WALLET.fails[0];
  saveWallet();
}
/* сколько монет дадут за заказ, если он n-й подряд */
function dayCoins(n){ return ECON.daily + (n % 7 ? 0 : ECON.week); }
/* заказ дня t выполнен: сколько монет дали */
function dayWin(t){
  var s = dayState(t);
  if (s.done) return 0;
  WALLET.day.last = t; WALLET.day.n = s.n + 1; delete WALLET.fails[0];
  var c = dayCoins(WALLET.day.n);
  WALLET.coins += c;
  saveWallet();
  return c;
}

/* ---- сундуки остановок: s — номер остановки с нуля ---- */
function stopStars(prog, s){
  for (var n=s*STOP_LEN+1, sum=0; n<=(s+1)*STOP_LEN; n++) if (prog[n]) sum += prog[n].s;
  return sum;
}
function chestReady(prog, s){ return !WALLET.chests[s] && stopStars(prog, s) >= STOP_LEN*3; }
function openChest(prog, s){
  if (!chestReady(prog, s)) return 0;
  WALLET.chests[s] = 1; WALLET.coins += ECON.chest;
  saveWallet();
  return ECON.chest;
}
