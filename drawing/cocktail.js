/* Коктейль: картинка рецепта (id) или, без id, радужный бокал бесконечной
   игры. Масштаб s — один для таблички, рекордов, книги и итогов. */
"use strict";

/* dark — светлый силуэт без подробностей: рецепт в книге ещё не открыт */
function drawCocktail(x, y, s, id, dark){
  var k = id ? "cocktail-" + id : "cocktail";
  if (dark ? drawCocktailShadow(k, x, y - s*0.08, s*2.3) : drawPicH(k, x, y - s*0.08, s*2.3)) return;
  drawCocktailGlass(x, y, s, dark ? ["#6b5a4c","#4a3c32"] : id && RECIPES[id].tint);
}

/* силуэты печём один раз на картинку */
var COCKTAIL_SHADOWS = {};
function drawCocktailShadow(k, x, y, h){
  var im = PIC[k];
  if (!im) return false;
  var c = COCKTAIL_SHADOWS[k];
  if (!c){
    c = COCKTAIL_SHADOWS[k] = document.createElement("canvas");
    c.width = im.width; c.height = im.height;
    var g2 = c.getContext("2d");
    g2.drawImage(im, 0, 0);
    g2.globalCompositeOperation = "source-in";
    g2.fillStyle = "#ffdcaa"; g2.fillRect(0, 0, c.width, c.height);
  }
  var w = h*im.width/im.height;
  ctx.drawImage(c, x - w/2, y - h/2, w, h);
  return true;
}

/* Пока картинка грузится (или в версии-артефакте без images/) — бокал-купе
   с трубочкой и зонтиком, нарисованный кодом в 20-юнитной сетке.
   tint — цвет напитка [сверху, снизу], у каждого рецепта свой. */
function drawCocktailGlass(x, y, s, tint){
  ctx.save();
  ctx.translate(x, y); ctx.scale(s/20, s/20);
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  /* трубочка — за бокалом */
  ctx.strokeStyle = "#ff4d6d"; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(4, 4); ctx.lineTo(11, -20); ctx.stroke();
  /* зонтик */
  ctx.save();
  ctx.strokeStyle = "#f3e2c0"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-3, 2); ctx.lineTo(-9, -15); ctx.stroke();
  ctx.translate(-9, -15); ctx.rotate(-0.35);
  var uc = ["#ffd34d", "#ff5fa0", "#4fd1ff", "#ff8a3d"];
  for (var k=0;k<4;k++){
    ctx.fillStyle = uc[k];
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.arc(0, 0, 9, Math.PI + k*Math.PI/4, Math.PI + (k+1)*Math.PI/4);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = "rgba(60,20,10,.35)"; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, 0); ctx.stroke();
  ctx.restore();
  /* напиток в чаше */
  ctx.beginPath();
  ctx.moveTo(-16, -8); ctx.quadraticCurveTo(-15, 8, 0, 10); ctx.quadraticCurveTo(15, 8, 16, -8);
  ctx.closePath();
  var dg = ctx.createLinearGradient(0, -8, 0, 10);
  dg.addColorStop(0, tint ? tint[0] : "#ffc24d"); dg.addColorStop(1, tint ? tint[1] : "#ff3f7f");
  ctx.fillStyle = dg; ctx.fill();
  ctx.fillStyle = "rgba(255,245,225,.75)";
  ctx.fillRect(-15.5, -8, 31, 2.2);
  /* стекло: контур, ножка, основание */
  ctx.strokeStyle = "rgba(235,250,255,.9)"; ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-16, -8); ctx.quadraticCurveTo(-15, 8, 0, 10); ctx.quadraticCurveTo(15, 8, 16, -8);
  ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, 19); ctx.stroke();
  ctx.fillStyle = "rgba(235,250,255,.85)";
  ctx.beginPath(); ctx.ellipse(0, 20, 7, 1.8, 0, 0, 6.283); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-11, -4); ctx.quadraticCurveTo(-10, 3, -5, 6); ctx.stroke();
  /* долька лайма на краю */
  ctx.fillStyle = "#9be25a";
  ctx.beginPath(); ctx.arc(15, -9, 4.5, 0, 6.283); ctx.fill();
  ctx.strokeStyle = "#3f8f1f"; ctx.lineWidth = 1; ctx.stroke();
  ctx.strokeStyle = "rgba(240,255,220,.9)"; ctx.lineWidth = 0.6;
  for (k=0;k<3;k++){
    var a = k*2.094;
    ctx.beginPath(); ctx.moveTo(15, -9); ctx.lineTo(15 + Math.cos(a)*3.6, -9 + Math.sin(a)*3.6); ctx.stroke();
  }
  ctx.restore();
}
