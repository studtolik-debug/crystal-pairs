/* Окно итогов бесконечной игры. */
"use strict";

var BTN = { x: 140, y: 486, w: 200, h: 54 };
var BTN2 = { x: 170, y: 550, w: 140, h: 44 };      /* «В меню» */
var REASON_OVERFLOW = "кувшин переполнен";
function drawOverlay(){
  if (!S.over) return;
  ctx.save();
  ctx.fillStyle = "rgba(14,6,2,.72)"; fillView();
  panelBg(70, 196, 340, 412);
  ctx.textAlign = "center";
  ctx.font = "700 32px \"Trebuchet MS\", system-ui, sans-serif";
  ctx.fillStyle = "#fff"; ctx.fillText("Бар закрыт", 240, 248);
  ctx.font = "600 13px \"Trebuchet MS\", system-ui, sans-serif";
  ctx.fillStyle = S.reason === REASON_OVERFLOW ? "#ff9a8a" : "rgba(255,215,160,.75)";
  ctx.fillText(S.reason, 240, 272);

  ctx.font = "600 12px \"Trebuchet MS\", system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,215,160,.7)"; ctx.fillText("ВАШ РЕЗУЛЬТАТ", 240, 306);
  ctx.font = "700 58px \"Trebuchet MS\", system-ui, sans-serif";
  ctx.fillStyle = "#ffe9a8"; ctx.fillText(String(S.score), 240, 360);

  drawCocktail(158, 406, 17);
  ctx.font = "700 22px \"Trebuchet MS\", system-ui, sans-serif";
  ctx.fillStyle = "#e4ffe0"; ctx.textAlign = "left";
  ctx.fillText("x " + S.cocktails, 184, 416);
  drawFruit(0, 278, 408, 18, 0, 1, 0.45);
  ctx.fillStyle = "#ffe9a8";
  ctx.fillText("x " + S.crates, 304, 416);

  ctx.textAlign = "center";
  ctx.font = "600 13px \"Trebuchet MS\", system-ui, sans-serif";
  var rec = S.score >= best && S.score > 0;
  ctx.fillStyle = rec ? "#9dffcf" : "rgba(255,215,160,.65)";
  ctx.fillText(rec ? "НОВЫЙ РЕКОРД!" : "рекорд: " + best, 240, 452);

  var hot = Math.sin(S.time*3)*0.5+0.5;
  roundRect(BTN.x, BTN.y, BTN.w, BTN.h, 27);
  var g = ctx.createLinearGradient(0,BTN.y,0,BTN.y+BTN.h);
  g.addColorStop(0,"#ffa24a"); g.addColorStop(1,"#e0522a");
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255," + (0.3+0.3*hot) + ")"; ctx.lineWidth = 2; ctx.stroke();
  ctx.font = "700 19px \"Trebuchet MS\", system-ui, sans-serif";
  ctx.fillStyle = "#fff"; ctx.fillText("Налить ещё", 240, BTN.y + 35);
  ctx.font = "600 16px \"Trebuchet MS\", system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,220,170,.85)"; ctx.fillText("В меню", 240, BTN2.y + 27);
  ctx.restore();
}
