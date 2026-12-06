/* Общие приёмы рисования: цвет, фигуры, подложка окна, запечённый слой.
   Здесь же plural — слово при числе: 1 фрукт, 2 фрукта, 5 фруктов. */
"use strict";

function rgba(c, a){ return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }

function star4(x, y, s, alpha){
  ctx.save(); ctx.translate(x,y); ctx.globalAlpha *= alpha;
  ctx.fillStyle = "#fff"; ctx.beginPath();
  ctx.moveTo(0,-s); ctx.quadraticCurveTo(s*0.16,-s*0.16, s,0);
  ctx.quadraticCurveTo(s*0.16,s*0.16, 0,s);
  ctx.quadraticCurveTo(-s*0.16,s*0.16, -s,0);
  ctx.quadraticCurveTo(-s*0.16,-s*0.16, 0,-s);
  ctx.fill(); ctx.restore();
}
function roundRect(x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}

function bake(x, y, w, h, fn){
  var c = document.createElement("canvas");
  c.width = Math.ceil(w*DPR); c.height = Math.ceil(h*DPR);
  var g2 = c.getContext("2d");
  g2.setTransform(DPR, 0, 0, DPR, -x*DPR, -y*DPR);
  var keep = ctx; ctx = g2; fn(); ctx = keep;
  return { cv:c, x:x, y:y, w:w, h:h };
}
function blit(b){ ctx.drawImage(b.cv, b.x, b.y, b.w, b.h); }

/* окно — в бамбуковой рамке */
function panelBg(x, y, w, h){
  if (!drawFrame("bamboo", x, y, w, h, 0.2)) cardBg(x, y, w, h);
}
/* тёмная карточка: остановки в списке уровней и окно, пока нет картинки */
function cardBg(x, y, w, h){
  roundRect(x, y, w, h, 22);
  var g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, "#4a2a14"); g.addColorStop(1, "#24120a");
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = "rgba(255,200,130,.4)"; ctx.lineWidth = 2; ctx.stroke();
}

function plural(n, one, few, many){
  var a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
  return many;
}
