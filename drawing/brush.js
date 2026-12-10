/* Общие приёмы рисования: цвет, фигуры, подложка окна и кнопки, запечённый слой.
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
/* Кнопка без надписи: деревянная или главная оранжевая, которая мягко вспыхивает.
   Одна на все экраны — и «Путешествия», и итогов бесконечной игры.
   true — нарисована картинкой: на ней буквам нужна тень (buttonShadow) */
function buttonFace(x, y, w, h, main){
  var hot = Math.sin(S.time*3)*0.5 + 0.5;
  if (drawFrame(main ? "buttonMain" : "button", x, y, w, h, h/144)){
    if (main){
      roundRect(x + 6, y + 5, w - 12, h*0.62, h*0.31);
      ctx.fillStyle = "rgba(255,255,255," + 0.16*hot + ")"; ctx.fill();
    }
    return true;
  }
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  roundRect(x, y, w, h, Math.min(27, h/2));
  var g = ctx.createLinearGradient(0, y, 0, y + h);
  if (main){ g.addColorStop(0, "#ffa24a"); g.addColorStop(1, "#e0522a"); }
  else { g.addColorStop(0, "#8c5626"); g.addColorStop(1, "#5a3110"); }
  ctx.fillStyle = g; ctx.fill();
  ctx.restore();
  ctx.strokeStyle = main ? "rgba(255,255,255," + (0.3 + 0.3*hot) + ")" : "rgba(255,210,150,.35)";
  ctx.lineWidth = main ? 2 : 1.4; ctx.stroke();
  return false;
}
function buttonShadow(){ ctx.shadowColor = "rgba(70,25,0,.75)"; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1; }

function plural(n, one, few, many){
  var a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
  return many;
}
