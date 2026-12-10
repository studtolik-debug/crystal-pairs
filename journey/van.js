/* Фургон на карте острова: стоит у уровня, а по нажатию на открытый уровень
   едет к нему по дорожке и, доехав, открывает его. */
"use strict";

/* Картинки по направлению езды: сзади — едет вверх, от игрока; сбоку — вправо;
   спереди — вниз, к игроку; между ними — вполоборота. Влево — те же, отражённые.
   VAN_VIEWS[i] — для направления i·45° против часовой стрелки от «вправо»:
   k — картинка (PICTURES), flip — отразить, ax, ay — точка картинки, которая
   стоит на дорожке (середина места, где колёса касаются земли), в долях её
   ширины и высоты */
var VAN_VIEWS = [
  { k: "vanRight",     ax: 0.50, ay: 0.97 },
  { k: "vanUpRight",   ax: 0.46, ay: 0.83 },
  { k: "vanUp",        ax: 0.50, ay: 0.94 },
  { k: "vanUpRight",   ax: 0.46, ay: 0.83, flip: true },
  { k: "vanRight",     ax: 0.50, ay: 0.97, flip: true },
  { k: "vanDownRight", ax: 0.55, ay: 0.85, flip: true },
  { k: "vanDown",      ax: 0.50, ay: 0.96 },
  { k: "vanDownRight", ax: 0.55, ay: 0.85 }
];
var VAN_PX = 0.4;       /* игровых единиц в пикселе картинки: сбоку фургон ~68 в длину, вдвое длиннее плитки */
var VAN_LIFT = 17;      /* насколько выше середины дорожки стоит, игровые единицы: у уровня — за его плиткой, номер виден */
var VAN_KEEP = 12;      /* на сколько градусов направление должно уйти за границу, чтобы сменилась картинка */
var VAN_EDGE = 70;      /* пока едет, карта держит его и цель хотя бы так далеко от краёв, игровые единицы */

/* Сколько ехать путь L (пикселей картинки). Время растёт как корень из пути:
   к соседнему уровню ~0.95 с — не мельтешит, через 4 уровня ~1.45 с, через
   10 — ~2 с, через весь остров ~2.9 с — не тянется, и дольше 3 с не бывает.
   Скорость нарастает и спадает плавно (по синусу) за a секунд в начале и в
   конце, между ними ровный ход: чем дальше путь, тем дольше разгон, с места
   фургон не срывается. */
function vanTrip(L){
  if (!MAP_SPOTS) mapLayout();
  var step = MAP_SPOTS[MAP_SPOTS.length - 1]/(MAP_SPOTS.length - 1);   /* средний шаг между уровнями */
  var T = Math.min(3, 0.45 + 0.5*Math.sqrt(L/step));
  return { T: T, a: Math.min(T/2, Math.max(0.3, 0.35*T), 0.8) };
}
/* какая доля пути пройдена за t секунд поездки длиной T с разгоном a */
function vanRun(t, T, a){
  var v = 1/(T - a);                      /* ровный ход, долей пути в секунду */
  function speedUp(t){ return v*(t/2 - a/(2*Math.PI)*Math.sin(Math.PI*t/a)); }
  if (t <= 0) return 0;
  if (t >= T) return 1;
  if (t < a) return speedUp(t);
  if (t > T - a) return 1 - speedUp(T - t);
  return v*(t - a/2);
}

var VAN = {
  n: 1,           /* у какого уровня стоит или к какому едет */
  d: 0,           /* где на дорожке: сколько пройдено от её начала, пикс. картинки */
  trip: null,     /* поездка: { from, to, t, T, a, open } — t < 0, пока ждёт отправления */
  hx: 0, hy: -1,  /* куда смотрит: сглаженное направление езды на картинке */
  view: 2,        /* номер в VAN_VIEWS */
  follow: false,  /* карта едет за фургоном, пока игрок сам её не тронул */
  front: 0        /* последний открытый уровень, когда игрок был на карте */
};

/* Поставить у уровня n лицом вперёд по дорожке */
function vanPark(n){
  if (!MAP_SPOTS) mapLayout();
  VAN.n = n; VAN.d = MAP_SPOTS[n - 1]; VAN.trip = null;
  var t = vanAhead(1);
  VAN.hx = t.x; VAN.hy = t.y;
  vanFace(true);
}
/* Поехать к уровню n; open — открыть его, когда доедет; wait — секунд до отправления */
function vanGo(n, open, wait){
  if (!MAP_SPOTS) mapLayout();
  var to = MAP_SPOTS[n - 1];
  if (VAN.trip && VAN.n === n){ VAN.trip.open = VAN.trip.open || open; return; }
  VAN.n = n;
  if (!VAN.trip && Math.abs(VAN.d - to) < 0.5){ if (open) playLevel(n); return; }
  var r = vanTrip(Math.abs(to - VAN.d));
  VAN.trip = { from: VAN.d, to: to, t: -(wait || 0), T: r.T, a: r.a, open: open };
  VAN.follow = true;
}

/* Вход на карту. Из меню (from = 0) фургон ждёт у последнего открытого
   уровня. После уровня from — стоит там, где играли, а если тот открыл
   следующий уровень, немного погодя сам едет к нему. */
function vanEnter(from){
  var last = nextLevel(), front = VAN.front;
  VAN.front = last;
  if (!from){ vanPark(last); return; }
  vanPark(from);
  if (last > from && last > front) vanGo(last, false, 0.6);
}
/* вернулись из книги рецептов: поездку доедем, но уровень не откроем */
function vanBack(){ if (VAN.trip) VAN.trip.open = false; }

/* раз в кадр, пока открыта карта */
function vanTick(dt){
  var r = VAN.trip;
  if (!r) return;
  r.t += dt;
  VAN.d = r.from + (r.to - r.from)*vanRun(r.t, r.T, r.a);
  if (r.t > 0) vanTurn(r.to > r.from ? 1 : -1, dt);
  if (MAP_DRAG) VAN.follow = false;
  if (VAN.follow) vanFollow(r.to, dt);
  if (r.t >= r.T){
    VAN.trip = null;
    if (r.open && !PANEL) playLevel(VAN.n);
  }
}
/* направление дорожки в точке фургона: dir = 1 — вперёд, -1 — назад */
function vanAhead(dir){
  var p = islandPoint(VAN.d - 8), q = islandPoint(VAN.d + 8);
  var x = (q.x - p.x)*dir, y = (q.y - p.y)*dir, l = Math.hypot(x, y) || 1;
  return { x: x/l, y: y/l };
}
/* фургон плавно поворачивает за дорожкой */
function vanTurn(dir, dt){
  var t = vanAhead(dir), k = 1 - Math.exp(-dt*9);
  VAN.hx += (t.x - VAN.hx)*k; VAN.hy += (t.y - VAN.hy)*k;
  vanFace(false);
}
/* Какую картинку показать — ближайшее из восьми направлений. На извилистой
   дорожке картинка меняется, только когда направление ушло от прежнего с
   запасом VAN_KEEP, иначе на каждом изгибе она бы мигала. now — сразу */
function vanFace(now){
  var a = Math.atan2(-VAN.hy, VAN.hx)*180/Math.PI;
  var off = ((a - VAN.view*45)%360 + 540)%360 - 180;
  if (now || Math.abs(off) > 22.5 + VAN_KEEP) VAN.view = (Math.round(a/45) + 8)%8;
}
/* Пока фургон едет, карта сдвигается ровно настолько, чтобы его было видно,
   но уровень, куда он едет, с экрана не уходит */
function vanFollow(to, dt){
  var s = islandScale(), half = (VH - SAFE_TOP - SAFE_BOT - MAP_HEAD)/2/s - VAN_EDGE/s;
  var y = islandPoint(VAN.d).y, ty = islandPoint(to).y;
  var want = Math.max(y - half, Math.min(y + half, MAP_AT));
  want = Math.max(ty - half, Math.min(ty + half, want));
  MAP_AT += (want - MAP_AT)*(1 - Math.exp(-dt*5));
  MAP_V = 0;
  mapClamp();
}

/* Точка картинки острова, где у фургона колёса */
function vanFoot(){
  var p = islandPoint(VAN.d);
  return { x: p.x, y: p.y - VAN_LIFT/islandScale() };
}
/* Фургон колёсами в x, y экрана. Стоящий нажимается — открывает свой уровень */
function drawVan(x, y){
  var r = VAN.trip, V = VAN_VIEWS[VAN.view], im = PIC[V.k];
  var w = im ? im.width*VAN_PX : 50, h = im ? im.height*VAN_PX : 50;
  var bob = r && r.t > 0 ? Math.abs(Math.sin(S.time*16))*1.2 : 0;   /* на ходу чуть подпрыгивает */
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(20,10,0,.3)";     /* тень на дорожке */
  ctx.beginPath(); ctx.ellipse(0, 0, w*0.42, w*0.13, 0, 0, 6.283); ctx.fill();
  ctx.translate(0, -bob);
  if (V.flip) ctx.scale(-1, 1);
  if (im){
    var q = ctx.imageSmoothingQuality;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(im, -V.ax*w, -V.ay*h, w, h);
    ctx.imageSmoothingQuality = q;
  } else vanPlain();
  ctx.restore();
  if (!r && isOpen(VAN.n)){
    var n = VAN.n;
    hit(x - w*0.4, y - h*0.9, w*0.8, h*0.85, tap(function(){ vanGo(n, true); }));
  }
}
/* картинки нет (версия-артефакт без папки images/): фургон, нарисованный кодом */
function vanPlain(){
  roundRect(-25, -36, 50, 30, 8);
  ctx.fillStyle = "#f08a2c"; ctx.fill();
  ctx.strokeStyle = "#7a3d12"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#bfe3f0"; ctx.fillRect(8, -31, 12, 10);
  ctx.fillStyle = "#3a2414";
  ctx.beginPath(); ctx.arc(-14, -6, 6, 0, 6.283); ctx.moveTo(20, -6); ctx.arc(14, -6, 6, 0, 6.283); ctx.fill();
  ctx.fillStyle = "#ffcf3a";
  ctx.beginPath(); ctx.ellipse(-2, -44, 8, 10, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = "#3f9a3a";
  ctx.beginPath(); ctx.moveTo(-2, -64); ctx.lineTo(4, -52); ctx.lineTo(-8, -52); ctx.closePath(); ctx.fill();
}
