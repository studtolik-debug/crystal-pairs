/* Таблички над кувшином: очки, коктейли и запас фруктов. */
"use strict";

/* деревянная табличка — на ней висят счёт и запас фруктов */
function sign(x, y, w, h){
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  roundRect(x, y, w, h, 9);
  var g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, "#8c5626"); g.addColorStop(1, "#5a3110");
  ctx.fillStyle = g; ctx.fill();
  ctx.restore();
  roundRect(x, y, w, h, 9);
  ctx.strokeStyle = "#2e1606"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.strokeStyle = "rgba(255,210,150,.18)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + 8, y + h*0.55); ctx.lineTo(x + w - 8, y + h*0.55 + 1); ctx.stroke();
  ctx.fillStyle = "#d8c39a";
  ctx.beginPath(); ctx.arc(x + 7, y + 7, 1.8, 0, 6.283); ctx.arc(x + w - 7, y + 7, 1.8, 0, 6.283); ctx.fill();
}
/* табличка с подписью и числом; x0 — левый край относительно точки привязки */
function hudBox(x0, label, value, color){
  sign(x0, 0, 112, 52);
  ctx.textAlign = "center";
  ctx.font = "600 11px \"Trebuchet MS\", system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,220,160,.8)";
  ctx.fillText(label, x0 + 56, 16);
  ctx.font = "700 25px \"Trebuchet MS\", system-ui, sans-serif";
  ctx.lineWidth = 3; ctx.strokeStyle = "rgba(40,16,4,.6)";
  ctx.strokeText(value, x0 + 56, 42);
  ctx.fillStyle = color; ctx.fillText(value, x0 + 56, 42);
}
/* Таблички висят у верхнего края экрана (HUD.y) и крупнеют в HUD.u раз:
   левая прижата к левому краю, правая — к правому, коктейли — по центру. */
function drawHud(){
  var u = HUD.u;
  ctx.save();
  ctx.textBaseline = "alphabetic";
  ctx.save(); ctx.translate(12, HUD.y); ctx.scale(u, u);
  hudBox(0, "ОЧКИ", String(S.score), "#fff");
  ctx.restore();
  /* прибавка из ящика подсвечивается, чтобы её было видно на счётчике */
  ctx.save(); ctx.translate(W - 12, HUD.y); ctx.scale(u, u);
  hudBox(-112, "ФРУКТЫ", String(S.left), S.crateFlash > 0 ? "#ffe07a" : (S.left <= 5 ? "#ff9a8a" : "#fff"));
  ctx.restore();

  /* счёт коктейлей: долетевшие до таблички, летящие ещё не считаем */
  ctx.save(); ctx.translate(W/2, HUD.y); ctx.scale(u, u);
  sign(-50, 0, 100, 48);
  drawCocktail(-26, 25, 13);
  var shown = S.cocktails - S.flyers.length, bump = 1 + S.cocktailBump*0.9;
  ctx.translate(10, 33); ctx.scale(bump, bump);
  ctx.font = "700 20px \"Trebuchet MS\", system-ui, sans-serif";
  ctx.textAlign = "center"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(40,16,4,.6)";
  ctx.strokeText("x" + shown, 0, 0);
  ctx.fillStyle = S.cocktailBump > 0 ? "#ffd6ea" : "#fff"; ctx.fillText("x" + shown, 0, 0);
  ctx.restore();
  ctx.restore();
}
