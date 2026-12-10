/* Картинки интерфейса, предметов и перекладины: значки, кнопки, рамки, сундуки,
   лёд, коктейли, карта острова, фургон на ней. Пока картинка грузится (или если
   не загрузилась — например, в версии-артефакте без папки images/), рисуется
   прежний рисунок, сделанный кодом. */
"use strict";

var PICTURES = {
  chest:       "images/interface/chest.png",
  chestOpen:   "images/interface/chest-open.png",
  close:       "images/interface/close.png",
  back:        "images/interface/back.png",
  book:        "images/interface/book.png",
  trophy:      "images/interface/trophy.png",
  pause:       "images/interface/pause.png",
  soundOn:     "images/interface/sound-on.png",
  soundOff:    "images/interface/sound-off.png",
  rail:        "images/dropper/rail.png",
  clothespin:  "images/dropper/clothespin.png",
  crate:       "images/items/crate.png",
  carambola:   "images/items/carambola.png",
  shaker:      "images/items/shaker.png",
  chili:       "images/items/chili.png",
  cocktail:    "images/cocktails/rainbow.png",
  star:        "images/interface/star.png",
  starEmpty:   "images/interface/star-empty.png",
  heart:       "images/interface/heart.png",
  heartEmpty:  "images/interface/heart-empty.png",
  coin:        "images/interface/coin.png",
  check:       "images/interface/check.png",
  lock:        "images/interface/lock.png",
  sign:        "images/interface/sign.png",
  buttonMain:  "images/interface/button-main.png",
  button:      "images/interface/button.png",
  buttonRound: "images/interface/button-round.png",
  tileOpen:    "images/interface/tile-open.png",
  tileCurrent: "images/interface/tile-current.png",
  tileLocked:  "images/interface/tile-locked.png",
  bamboo:      "images/interface/bamboo-frame.png",
  plate:       "images/interface/plate.png",
  ice:         "images/ice/cube.png",
  island:      "images/backgrounds/island-map.webp",
  vanUp:        "images/van/van-up.webp",
  vanUpRight:   "images/van/van-up-right.webp",
  vanRight:     "images/van/van-right.webp",
  vanDownRight: "images/van/van-down-right.webp",
  vanDown:      "images/van/van-down.webp"
};
/* у каждого рецепта «Путешествия» свой коктейль: images/cocktails/<рецепт>.png */
Object.keys(RECIPES).forEach(function(id){ PICTURES["cocktail-" + id] = "images/cocktails/" + id + ".png"; });
var PIC = {};                             /* загруженные картинки по тем же именам */
/* done() — когда пришли все картинки (или какие-то не пришли): то, что
   запечено заранее, надо перепечь уже с ними */
function loadPictures(done){
  var left = Object.keys(PICTURES).length;
  function one(){ if (--left === 0 && done) done(); }
  for (var k in PICTURES) (function(k){
    var im = new Image();
    im.onload = function(){ PIC[k] = im; one(); };
    im.onerror = one;
    im.src = PICTURES[k];
  })(k);
}

/* Картинка с центром в x, y шириной w. false — картинка ещё не пришла.
   Мелкие значки сильно уменьшаются, без сглаживания «high» края рябят. */
function drawPic(k, x, y, w){
  var im = PIC[k];
  if (!im) return false;
  var h = w*im.height/im.width, q = ctx.imageSmoothingQuality;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(im, x - w/2, y - h/2, w, h);
  ctx.imageSmoothingQuality = q;
  return true;
}
/* то же, но задана высота: для высоких картинок вроде бокала и шейкера */
function drawPicH(k, x, y, h){
  var im = PIC[k];
  return !!im && drawPic(k, x, y, h*im.width/im.height);
}

/* Рамки и кнопки тянутся под любой размер: картинка режется на девять кусков,
   углы остаются как нарисованы, стороны и середина растягиваются.
   FRAME_CUT — сколько пикселей картинки занимает угол: по ширине и по высоте. */
var FRAME_CUT = {
  tileOpen: [40, 46], tileCurrent: [40, 46], tileLocked: [40, 46],
  buttonMain: [80, 72], button: [80, 72],
  bamboo: [125, 125], plate: [56, 56]
};
/* Рамка k на прямоугольник x, y, w, h. s — сколько экранных единиц выходит
   из пикселя картинки в углах. false — картинка ещё не пришла. */
function drawFrame(k, x, y, w, h, s){
  var im = PIC[k];
  if (!im) return false;
  var c = FRAME_CUT[k], ex = Math.min(c[0]*s, w/2), ey = Math.min(c[1]*s, h/2);
  var sx = [0, c[0], im.width - c[0], im.width], sy = [0, c[1], im.height - c[1], im.height];
  var dx = [x, x + ex, x + w - ex, x + w], dy = [y, y + ey, y + h - ey, y + h];
  var q = ctx.imageSmoothingQuality, o = 0.6;
  ctx.imageSmoothingQuality = "high";
  /* середина, стороны, углы: каждый следующий кусок чуть заходит на соседа
     (нахлёст o), иначе на стыках просвечивают тонкие щели */
  var order = [[1,1], [1,0], [0,1], [2,1], [1,2], [0,0], [2,0], [0,2], [2,2]];
  for (var n=0; n<9; n++){
    var i = order[n][0], j = order[n][1], dw = dx[i+1] - dx[i], dh = dy[j+1] - dy[j];
    if (dw <= 0 || dh <= 0) continue;
    var l = i > 0 ? o : 0, r = i < 2 ? o : 0, t = j > 0 ? o : 0, b = j < 2 ? o : 0;
    ctx.drawImage(im, sx[i], sy[j], sx[i+1] - sx[i], sy[j+1] - sy[j],
                  dx[i] - l, dy[j] - t, dw + l + r, dh + t + b);
  }
  ctx.imageSmoothingQuality = q;
  return true;
}
