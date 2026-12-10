/* Карта острова — экран выбора уровня: картинка острова, по дорожке от пляжа
   до беседки стоят уровни, у каждой остановки — табличка со звёздами и
   сундуком. Карта выше экрана и прокручивается пальцем или колесом мыши.

   Дорожка — одна сплошная линия, а уровень — место на ней: сколько пройти от
   начала. По этой же линии от уровня к уровню ездит фургон (van.js). */
"use strict";

/* Всё в пикселях картинки (PICTURES.island).
   path  — середина дорожки снизу вверх; последние точки — ступени и беседка
   signs — середины табличек остановок: рядом со своей частью острова, но в
           пределах экрана (по бокам картинка шире, видно x от ~200 до ~700)
           и не на дорожке */
var ISLAND = {
  w: 900, h: 2000,
  path: [[430,1830],[466,1750],[486,1725],[525,1700],[540,1675],[565,1650],[565,1625],[548,1600],[541,1575],
    [501,1550],[485,1525],[456,1500],[400,1475],[350,1450],[330,1425],[318,1400],[301,1375],[319,1350],
    [344,1325],[360,1300],[405,1275],[424,1250],[468,1225],[489,1200],[516,1175],[537,1150],[533,1125],
    [515,1100],[493,1075],[425,1050],[411,1025],[353,1000],[337,975],[328,950],[337,925],[362,900],[381,875],
    [410,850],[449,825],[460,800],[466,790],[461,770],[453,750],[420,730],[370,710],[343,690],[330,670],
    [337,650],[357,630],[394,610],[445,590],[478,570],[505,550],[517,525],[500,500],[419,475],[363,450],
    [341,425],[374,400],[430,375],[455,362],[485,322],[535,300],[590,290]],
  signs: [[282,1827],[282,1215],[614,1065],[614,800],[614,375]]
};
var MAP_HEAD = 92;                        /* высота шапки над картой, игровые единицы */
var MAP_TILE = 32;                        /* ширина плитки уровня, игровые единицы */
/* Плитка в долях своей ширины: высота и радиус звезды. Звёзды — под плиткой
   на подложке PILL_W×PILL_H радиусов звезды */
var TILE_H = 1.1, TILE_STAR = 0.19, PILL_W = 7.2, PILL_H = 2.5;
/* сколько плитка вместе со звёздами занимает от своей середины: в стороны, вверх, вниз */
function tileBox(w){
  var r = w*TILE_STAR;
  return { side: Math.max(w, r*PILL_W)/2, up: w*TILE_H/2, down: w*TILE_H/2 + r*(0.1 + PILL_H) };
}

/* Длина дорожки и сколько пройти до каждой её точки — считаются один раз */
var ISLAND_LEN = 0, ISLAND_AT = null;
function islandMeasure(){
  var p = ISLAND.path;
  ISLAND_AT = [0];
  for (var i=1; i<p.length; i++) ISLAND_AT.push(ISLAND_AT[i-1] + Math.hypot(p[i][0] - p[i-1][0], p[i][1] - p[i-1][1]));
  ISLAND_LEN = ISLAND_AT[p.length - 1];
}
/* точка дорожки в d пикселях картинки от её начала */
function islandPoint(d){
  if (!ISLAND_AT) islandMeasure();
  var p = ISLAND.path, i = 1;
  d = Math.max(0, Math.min(ISLAND_LEN, d));
  while (i < p.length - 1 && ISLAND_AT[i] < d) i++;
  var t = (d - ISLAND_AT[i-1])/(ISLAND_AT[i] - ISLAND_AT[i-1]);
  return { x: p[i-1][0] + (p[i][0] - p[i-1][0])*t, y: p[i-1][1] + (p[i][1] - p[i-1][1])*t };
}

/* Расстановка уровней. Первый — в начале дорожки, дальше каждый следующий
   встаёт на дорожке там, где его плитка со звёздами отстоит от всех прежних
   хотя бы на одну плитку. На поворотах шаг по дорожке поэтому длиннее.
   Масштаб карты — самый мелкий, при котором так помещаются все уровни;
   последний переезжает в конец дорожки, в беседку. Считается один раз.
   MAP_SPOTS — места уровней: сколько пройти по дорожке, пикс. картинки */
var MAP_S = 0, MAP_SPOTS = null;
function mapLayout(){
  if (!ISLAND_AT) islandMeasure();
  var lo = 0.2, hi = 3, i;
  for (i=0; i<24; i++){
    var mid = (lo + hi)/2, got = mapPlace(mid);
    if (got){ hi = mid; MAP_SPOTS = got; } else lo = mid;
  }
  MAP_S = hi;
  MAP_SPOTS[MAP_SPOTS.length - 1] = ISLAND_LEN;
}
/* места уровней при масштабе s или null, если они не влезают на дорожку */
function mapPlace(s){
  var b = tileBox(MAP_TILE), at = [0], pts = [islandPoint(0)], d = 0, q, j;
  for (var n=2; n<=LEVELS.length; n++){
    for (;;){
      d += 3;
      if (d > ISLAND_LEN) return null;
      q = islandPoint(d);
      for (j=0; j<pts.length && tileGap(pts[j], q, s, b) >= MAP_TILE; j++);
      if (j === pts.length) break;
    }
    at.push(d); pts.push(q);
  }
  return at;
}
/* просвет между двумя плитками со звёздами (точки картинки), игровые единицы */
function tileGap(p, q, s, b){
  var dx = Math.abs(p.x - q.x)*s - 2*b.side, dy = Math.abs(p.y - q.y)*s - b.up - b.down;
  return Math.hypot(Math.max(0, dx), Math.max(0, dy));
}
function islandScale(){ if (!MAP_SPOTS) mapLayout(); return MAP_S; }
function levelSpot(n){ if (!MAP_SPOTS) mapLayout(); return islandPoint(MAP_SPOTS[n - 1]); }

/* Прокрутка. MAP_AT — какая высота картинки (в её пикселях) стоит посередине
   между шапкой и низом экрана, MAP_V — скорость после броска пальцем, пикс./с */
var MAP_AT = 1830, MAP_V = 0;
function mapMid(){ return (-OY + SAFE_TOP + MAP_HEAD + VH - OY - SAFE_BOT)/2; }
/* картинка не отходит от краёв экрана: над ней и под ней пусто не бывает */
function mapClamp(){
  var s = islandScale(), mid = mapMid();
  var lo = (mid + OY)/s, hi = ISLAND.h + (mid - VH + OY)/s;
  if (MAP_AT < lo || MAP_AT > hi) MAP_V = 0;
  MAP_AT = Math.max(lo, Math.min(hi, MAP_AT));
}
/* при входе на карту посередине — уровень, у которого фургон (или куда он поедет) */
function mapFocus(){ MAP_AT = levelSpot(VAN.n).y; MAP_V = 0; }
/* Как картинка лежит на экране: s — масштаб, x, y — левый верхний угол */
function islandView(){
  mapClamp();
  var s = islandScale();
  return { s: s, x: (W - ISLAND.w*s)/2, y: mapMid() - MAP_AT*s };
}

/* Палец на карте: сдвинулся больше чем на MAP_SLOP — это прокрутка, иначе
   при отпускании это нажатие (кнопки и плитки срабатывают по отпусканию) */
var MAP_DRAG = null, MAP_SLOP = 9;
function mapGrab(p){
  if (SCREEN !== "levels" || PANEL) return false;
  MAP_DRAG = { x: p.x, y: p.y, last: p.y, t: performance.now(), moved: false };
  MAP_V = 0;
  return true;
}
function mapMove(p){
  var d = MAP_DRAG, now = performance.now(), s = islandScale();
  if (!d.moved && Math.abs(p.x - d.x) + Math.abs(p.y - d.y) < MAP_SLOP) return;
  d.moved = true;
  MAP_AT -= (p.y - d.last)/s;
  MAP_V = 0.7*MAP_V - 0.3*(p.y - d.last)/s/Math.max(0.008, (now - d.t)/1000);
  d.last = p.y; d.t = now;
  mapClamp();
}
function mapDrop(tapped){
  var d = MAP_DRAG;
  MAP_DRAG = null;
  if (!d) return;
  if (!d.moved){ MAP_V = 0; if (tapped) uiPress({ x: d.x, y: d.y }); }
  else if (performance.now() - d.t > 90) MAP_V = 0;   /* палец замер перед тем, как отпустить */
}
/* колесо мыши: dy в игровых единицах */
function mapWheel(dy){
  if (SCREEN !== "levels" || PANEL) return;
  MAP_AT += dy/islandScale(); MAP_V = 0; VAN.follow = false; mapClamp();
}
/* после броска карта едет сама и плавно тормозит */
function mapTick(dt){
  if (MAP_DRAG || !MAP_V) return;
  MAP_AT += MAP_V*dt;
  MAP_V *= Math.pow(0.04, dt);
  if (Math.abs(MAP_V) < 8) MAP_V = 0;
  mapClamp();
}
function drawIsland(v){
  var I = ISLAND, im = PIC.island, i;
  if (!im){                               /* картинка не пришла: море и песчаная дорожка */
    var g = ctx.createLinearGradient(0, -OY, 0, VH - OY);
    g.addColorStop(0, "#e9875a"); g.addColorStop(0.2, "#2f8fb0"); g.addColorStop(1, "#16607e");
    ctx.fillStyle = g; fillView();
    ctx.strokeStyle = "#e6cf98"; ctx.lineWidth = 60*v.s; ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    for (i=0; i<I.path.length; i++) ctx.lineTo(v.x + I.path[i][0]*v.s, v.y + I.path[i][1]*v.s);
    ctx.stroke();
    return;
  }
  var q = ctx.imageSmoothingQuality;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(im, v.x, v.y, I.w*v.s, I.h*v.s);
  ctx.imageSmoothingQuality = q;
}

function drawMap(){
  var v = islandView(), n, cur = nextLevel();
  drawIsland(v);
  if (!ISLAND_AT) islandMeasure();
  for (var s=0; s<STOPS.length; s++) islandSign(s, v.x + ISLAND.signs[s][0]*v.s, v.y + ISLAND.signs[s][1]*v.s);
  /* сверху вниз: нижние плитки ближе и ложатся поверх. Фургон — между ними:
     плитки выше его колёс под ним, ниже — поверх него */
  var van = vanFoot(), p;
  for (n=LEVELS.length; n>=1; n--){
    p = levelSpot(n);
    if (p.y <= van.y) mapTile(n, v.x + p.x*v.s, v.y + p.y*v.s, MAP_TILE, cur);
  }
  drawVan(v.x + van.x*v.s, v.y + van.y*v.s);
  for (n=LEVELS.length; n>=1; n--){
    p = levelSpot(n);
    if (p.y > van.y) mapTile(n, v.x + p.x*v.s, v.y + p.y*v.s, MAP_TILE, cur);
  }

  /* шапка: картинка под ней темнее, чтобы читались надписи */
  var top = -OY + SAFE_TOP, g = ctx.createLinearGradient(0, top, 0, top + MAP_HEAD + 24);
  g.addColorStop(0, "rgba(14,6,2,.8)"); g.addColorStop(0.65, "rgba(14,6,2,.5)"); g.addColorStop(1, "rgba(14,6,2,0)");
  ctx.fillStyle = g; ctx.fillRect(0, -OY, W, OY + top + MAP_HEAD + 24);
  var hy = headerBar("Солнечный остров", goMenu) - 44;
  livesPill(122, hy + 30, 0);
  star5(206, hy + 29, 9, true);
  text(starSum() + " из " + LEVELS.length*3, 252, hy + 35, "700 16px", "#ffe9a8");
  pill(352, hy + 30, "coin", String(WALLET.coins), 0);
  /* книга рецептов */
  disc(W - 44, hy);
  bookIcon(W - 44, hy);
  hit(W - 74, hy - 30, 60, 60, tap(goBook));
}

/* Уровень на дорожке: плитка шириной w с серединой в x, y. Закрытые мельче,
   чтобы дорожка впереди не пестрела замками */
function mapTile(n, x, y, w, cur){
  var open = isOpen(n), p = PROG[n], now = n === cur && !p;
  if (!open) w *= 0.78;
  var h = w*TILE_H, X = x - w/2, Y = y - h/2;
  ctx.save();
  if (now){                               /* текущий: под плиткой мягко пульсирует свет */
    var r = w*(1.05 + 0.08*Math.sin(S.time*3)), g = ctx.createRadialGradient(x, y, w*0.3, x, y, r);
    g.addColorStop(0, "rgba(255,230,150,.75)"); g.addColorStop(1, "rgba(255,200,90,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
  }
  if (!drawFrame(now ? "tileCurrent" : open ? "tileOpen" : "tileLocked", X, Y, w, h, w/200)){
    roundRect(X, Y, w, h, w*0.2);
    ctx.fillStyle = now ? "#f0783a" : open ? "#86522a" : "#3a2414"; ctx.fill();
    ctx.strokeStyle = "rgba(255,210,150,.45)"; ctx.lineWidth = 1.2; ctx.stroke();
  }
  if (open){
    outlined(String(n), x, y + w*0.17, w*0.5, "#fff");
    /* звёзды целиком под плиткой, на тёмной подложке: пустые тоже видны на любом фоне */
    var r = w*TILE_STAR, sy = Y + h + r*(0.1 + PILL_H/2);
    roundRect(x - r*PILL_W/2, sy - r*PILL_H/2, r*PILL_W, r*PILL_H, r*PILL_H/2);
    ctx.fillStyle = "rgba(25,12,4,.72)"; ctx.fill();
    starRow(x, sy, r, p ? p.s : 0);
    hit(X - w*0.3, Y - w*0.3, w*1.6, h + w*0.9, tap(function(){ vanGo(n, true); }), now ? "main" : "");
  } else {
    lock(x, y - h*0.12, w/46);
    text(String(n), x, Y + h*0.88, "700 " + Math.round(w*0.3) + "px", "rgba(255,220,170,.75)");
  }
  ctx.restore();
}

/* Табличка остановки с серединой в x, y: название, звёзды и сундук.
   Полный сундук подпрыгивает, нажатие открывает окно сундука (drawChestPanel) */
var CHEST = 0, CHEST_PAY = 0;
function islandSign(s, x, y){
  var ready = chestReady(PROG, s), got = WALLET.chests[s], w = 140, h = 46;
  ctx.save();
  ctx.translate(x, y);
  roundRect(-w/2, -h/2, w, h, 13);
  ctx.fillStyle = "rgba(25,12,4,.78)"; ctx.fill();
  ctx.strokeStyle = "rgba(255,210,150,.4)"; ctx.lineWidth = 1.2; ctx.stroke();
  fitText(STOPS[s], -18, -4, w - 50, "700 15px", "#ffe9a8");
  star5(-48, 12, 6.5, true);
  text(stopStars(PROG, s) + "/" + STOP_LEN*3, -21, 17, "700 13px", ready ? "#ffe07a" : "rgba(255,230,190,.85)");
  if (!ready) ctx.globalAlpha *= got ? 0.55 : 0.85;
  drawChest(w/2 - 22, -(ready ? Math.abs(Math.sin(S.time*4))*4 : 0), ready ? 15 : 13, got ? 1 : 0,
            ready ? 0.75 + 0.25*Math.sin(S.time*4) : 0);
  ctx.restore();
  hit(x - w/2, y - h/2, w, h, tap(function(){
    CHEST = s; CHEST_PAY = openChest(PROG, s);
    openPanel("chest");
    if (CHEST_PAY) sfxWin();
  }));
}
