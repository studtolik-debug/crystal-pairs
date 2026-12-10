/* Спрайты: готовые картинки фруктов и их вывод на экран.

   Градиенты, листья, точки и блики считать по 30 раз в кадр незачем: вид
   фрукта не меняется, меняются только положение, поворот и размер. */
"use strict";

var SS = Math.max(1, Math.min(2, DPR * 1.35));
var SPRITE_PAD = 30;
var SPRITES = [];
function spriteCanvas(box, fn){
  var c = document.createElement("canvas");
  c.width = c.height = Math.ceil(box * SS);
  var g2 = c.getContext("2d");
  g2.setTransform(SS, 0, 0, SS, box*SS/2, box*SS/2);
  var keep = ctx; ctx = g2; fn(); ctx = keep;
  return c;
}
function buildSprites(){
  for (var i=0;i<FRUITS.length;i++) buildSprite(i);
}
function buildSprite(tier){
  var d = FRUITS[tier], box = (d.r + SPRITE_PAD) * 2;
  var body = spriteCanvas(box, function(){
    ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
    if (d.crate) drawCrate(d.r);
    else if (d.item) drawItem(d.item, d.r);
    else {
      /* тень одним тёмным силуэтом, чтобы полупрозрачное стекло не дало двойную */
      bodyPath(tier, d.r); ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fill();
      ctx.shadowColor = "rgba(0,0,0,0)";
      drawFruitBody(tier, d.r);
    }
  });
  var gloss = d.crate || d.item ? null : spriteCanvas(box, function(){ drawGloss(tier, d.r); });
  SPRITES[tier] = { body: body, gloss: gloss, box: box };
}
/* ящик и супер-предметы рисуются картинками из pictures.js: перепечь, когда те пришли */
function buildPictureSprites(){
  for (var i=0;i<FRUITS.length;i++) if (FRUITS[i].crate || FRUITS[i].item) buildSprite(i);
}

/* Картинки фруктов. Пока картинка грузится (или если не загрузилась —
   например, в версии-артефакте без папки images/), рисуется прежний
   нарисованный кодом фрукт, а физика всё равно идёт по форме картинки. */
var ART_READY = 0;
function imageSprite(tier, im){
  var sh = SHAPES[tier], P = 8, w = sh.iw + P*2, h = sh.ih + P*2;
  var c = document.createElement("canvas");
  c.width = Math.ceil(w*SS); c.height = Math.ceil(h*SS);
  var g2 = c.getContext("2d");
  g2.imageSmoothingQuality = "high";
  g2.setTransform(SS, 0, 0, SS, 0, 0);
  g2.shadowColor = "rgba(0,0,0,.35)"; g2.shadowBlur = 6*SS; g2.shadowOffsetY = 3*SS;
  g2.drawImage(im, P, P, sh.iw, sh.ih);
  /* ox, oy — где на спрайте центр масс; bx, by — центр всей картинки */
  return { img: c, w: w, h: h, ox: P + sh.ix, oy: P + sh.iy, bx: P + sh.iw/2, by: P + sh.ih/2, fit: Math.max(sh.iw, sh.ih) };
}
function loadFruitArt(){
  for (var t=1;t<ART.length;t++) (function(t){
    var im = new Image();
    im.onload = function(){
      SPRITES[t] = imageSprite(t, im);
      /* лестница запечена — перепекаем, когда пришли все картинки */
      if (++ART_READY === ART.length - 1) bakeLadder();
    };
    im.src = ART[t].src;
  })(t);
}

/* значок: картинка целиком (с хвостиком и листьями) вписана в квадрат size */
function drawFruitIcon(tier, x, y, size, alpha){
  var sp = SPRITES[tier];
  if (!sp.img){ drawFruit(tier, x, y, size/2, 0, alpha, 0); return; }
  var f = size / sp.fit;
  ctx.save();
  ctx.globalAlpha = alpha === undefined ? 1 : alpha;
  ctx.drawImage(sp.img, x - sp.bx*f, y - sp.by*f, sp.w*f, sp.h*f);
  ctx.restore();
}

function drawFruit(tier, x, y, r, angle, alpha, glow){
  var d = FRUITS[tier], sp = SPRITES[tier];
  if (sp.img){
    var f = r / d.r;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = (alpha === undefined) ? 1 : alpha;
    if (glow){
      ctx.save(); ctx.globalAlpha *= glow*0.5;
      var g0 = ctx.createRadialGradient(0,0,r*0.4, 0,0,r*2.1);
      g0.addColorStop(0, rgba(d.l, 1)); g0.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g0; ctx.beginPath(); ctx.arc(0,0,r*2.1,0,6.283); ctx.fill();
      ctx.restore();
    }
    if (angle) ctx.rotate(angle);
    ctx.drawImage(sp.img, -sp.ox*f, -sp.oy*f, sp.w*f, sp.h*f);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = (alpha === undefined) ? 1 : alpha;
  if (glow){
    ctx.save(); ctx.globalAlpha *= glow*0.5;
    var gg = ctx.createRadialGradient(0,0,r*0.4, 0,0,r*2.1);
    gg.addColorStop(0, rgba(d.l, 1)); gg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0,0,r*2.1,0,6.283); ctx.fill();
    ctx.restore();
  }
  var w = sp.box * (r / d.r);
  if (angle) ctx.rotate(angle);
  ctx.drawImage(sp.body, -w/2, -w/2, w, w);
  if (angle) ctx.rotate(-angle);
  if (sp.gloss) ctx.drawImage(sp.gloss, -w/2, -w/2, w, w);
  ctx.restore();
}
function drawFruitObj(g){
  var r = g.r, glow = itemGlow(g.tier);
  if (g.pop < 1){
    /* новый фрукт «выдувается» из осколков с лёгким перелётом */
    var q = g.pop, c = 1.7;
    r = g.r * (0.55 + 0.45*(1 + (c+1)*Math.pow(q-1,3) + c*Math.pow(q-1,2)));
    glow = (1 - q)*0.8;
  }
  if (g.ice && PIC.ice){ drawFrozen(g, r, glow); return; }
  drawFruit(g.tier, g.x, g.y, r, g.angle, 1, glow);
  if (g.ice) drawIce(g);
}
