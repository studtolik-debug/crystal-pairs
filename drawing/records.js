/* Окно последних партий. */
"use strict";

var showRecords = false;
var REC_PANEL = { x: 44, y: 130, w: 392, h: 516 };
var REC_CLOSE = { x: 404, y: 160, r: 17 };

function fmtDate(ts){
  var d = new Date(ts), p = function(n){ return (n<10?"0":"") + n; };
  return p(d.getDate()) + "." + p(d.getMonth()+1) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
}

function drawRecords(){
  if (!showRecords) return;
  var P = REC_PANEL, i;
  ctx.save();
  ctx.fillStyle = "rgba(14,6,2,.82)"; fillView();
  panelBg(P.x, P.y, P.w, P.h);

  ctx.textAlign = "center";
  ctx.font = "700 24px \"Trebuchet MS\", system-ui, sans-serif";
  ctx.fillStyle = "#fff"; ctx.fillText("Последние партии", 240, P.y + 46);

  ctx.font = "600 12px \"Trebuchet MS\", system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,215,160,.75)";
  ctx.fillText(best > 0 ? "лучший результат: " + best : "рекордов пока нет", 240, P.y + 70);

  if (!STORAGE_OK){
    ctx.font = "600 11px \"Trebuchet MS\", system-ui, sans-serif";
    ctx.fillStyle = "#ff9aa8";
    ctx.fillText("браузер не даёт сохранять — список живёт до перезагрузки", 240, P.y + 88);
  }

  /* крестик */
  ctx.beginPath(); ctx.arc(REC_CLOSE.x, REC_CLOSE.y, REC_CLOSE.r, 0, 6.283);
  ctx.strokeStyle = "rgba(255,200,130,.45)"; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.strokeStyle = "#ffe0b0"; ctx.lineWidth = 2;
  var q = 5.5;
  ctx.beginPath();
  ctx.moveTo(REC_CLOSE.x-q, REC_CLOSE.y-q); ctx.lineTo(REC_CLOSE.x+q, REC_CLOSE.y+q);
  ctx.moveTo(REC_CLOSE.x+q, REC_CLOSE.y-q); ctx.lineTo(REC_CLOSE.x-q, REC_CLOSE.y+q);
  ctx.stroke();

  if (!hist.length){
    ctx.font = "600 14px \"Trebuchet MS\", system-ui, sans-serif";
    ctx.fillStyle = "rgba(255,215,160,.6)";
    ctx.fillText("Сыграйте партию — она появится здесь", 240, P.y + 250);
    ctx.restore();
    return;
  }

  /* при предупреждении о хранилище таблицу сдвигаем ниже, чтобы не наехала на шапку */
  var top = P.y + (STORAGE_OK ? 100 : 116), rowH = 39;
  ctx.font = "600 10px \"Trebuchet MS\", system-ui, sans-serif";
  ctx.fillStyle = "rgba(255,215,160,.5)";
  ctx.textAlign = "left";  ctx.fillText("КОГДА", 74, top - 10);
  ctx.textAlign = "right"; ctx.fillText("ОЧКИ", 406, top - 10);

  var topScore = 0;
  for (i=0;i<hist.length;i++) if (hist[i].s > topScore) topScore = hist[i].s;

  for (i=0;i<hist.length;i++){
    var r = hist[i], y = top + i*rowH, isBest = (r.s === topScore && r.s > 0);
    if (isBest){
      roundRect(P.x+14, y+2, P.w-28, rowH-6, 9);
      ctx.fillStyle = "rgba(255,215,94,.10)"; ctx.fill();
      ctx.strokeStyle = "rgba(255,215,94,.35)"; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.textAlign = "left";
    ctx.font = "700 13px \"Trebuchet MS\", system-ui, sans-serif";
    ctx.fillStyle = isBest ? "#ffe07a" : "rgba(255,230,200,.88)";
    ctx.fillText(fmtDate(r.t), 74, y + 24);

    ctx.font = "600 11px \"Trebuchet MS\", system-ui, sans-serif";
    ctx.fillStyle = "rgba(255,215,160,.6)";
    ctx.fillText(r.n + " " + plural(r.n, "фрукт", "фрукта", "фруктов"), 152, y + 24);

    drawCocktail(258, y + 18, 9);
    ctx.font = "700 12px \"Trebuchet MS\", system-ui, sans-serif";
    ctx.fillStyle = "#e4ffe0"; ctx.fillText("x" + r.d, 270, y + 24);

    drawFruit(0, 306, y + 19, 9, 0, 1, 0);
    ctx.fillStyle = "#ffe9a8"; ctx.fillText("x" + (r.c || 0), 318, y + 24);

    ctx.textAlign = "right";
    ctx.font = "700 19px \"Trebuchet MS\", system-ui, sans-serif";
    ctx.fillStyle = isBest ? "#ffe07a" : "#fff";
    ctx.fillText(String(r.s), 406, y + 25);
  }
  ctx.restore();
}
