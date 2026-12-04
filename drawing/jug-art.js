/* Кувшин, нарисованный кодом: виден, пока не загрузились его картинки.
   Здесь же jugClip — граница, за которую фрукты не вылезают на рисунке. */
"use strict";

/* Область, где видны фрукты: всё выше края кувшина и внутренность до
   середины толщины стекла. */
function jugClip(){
  var top = RIM_Y - 16, pad = 4, i;
  ctx.beginPath();
  ctx.moveTo(0, -50); ctx.lineTo(W, -50); ctx.lineTo(W, top);
  for (i=0;i<SIDE.length;i++) ctx.lineTo(CX + SIDE[i][1] + pad, Math.max(top, SIDE[i][0]));
  ctx.lineTo(CX + SIDE[SIDE.length-1][1] + pad, BOTTOM_Y + pad);
  ctx.lineTo(CX - SIDE[SIDE.length-1][1] - pad, BOTTOM_Y + pad);
  for (i=SIDE.length-1;i>=0;i--) ctx.lineTo(CX - SIDE[i][1] - pad, Math.max(top, SIDE[i][0]));
  ctx.lineTo(0, top);
  ctx.closePath();
}
function loopPath(P){
  ctx.moveTo(P[0][0], P[0][1]);
  for (var i=1;i<P.length;i++) ctx.lineTo(P[i][0], P[i][1]);
  ctx.closePath();
}
function sidePath(off, y0, y1, right){
  ctx.beginPath();
  var first = true;
  for (var i=0;i<SIDE.length;i++){
    var y = SIDE[i][0]; if (y < y0 || y > y1) continue;
    var x = right ? CX + SIDE[i][1] - off : CX - SIDE[i][1] + off;
    if (first){ ctx.moveTo(x, y); first = false; } else ctx.lineTo(x, y);
  }
}

/* Задняя сторона кувшина: тонированная внутренность и дальняя половина края.
   Тёмный тон нужен, чтобы светлые стеклянные фрукты читались на закате. */
function drawJugBackRaw(){
  ctx.beginPath(); loopPath(LOOP);
  var g = ctx.createLinearGradient(0, RIM_Y, 0, BOTTOM_Y);
  g.addColorStop(0, "rgba(20,40,60,.30)"); g.addColorStop(1, "rgba(8,22,36,.58)");
  ctx.fillStyle = g; ctx.fill();
  g = ctx.createLinearGradient(CX - 200, 0, CX + 200, 0);
  g.addColorStop(0, "rgba(150,215,255,.20)"); g.addColorStop(0.16, "rgba(150,215,255,0)");
  g.addColorStop(0.84, "rgba(150,215,255,0)"); g.addColorStop(1, "rgba(150,215,255,.16)");
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = "rgba(200,235,255,.35)"; ctx.lineWidth = GLASS_T;
  ctx.beginPath(); ctx.ellipse(CX, RIM_Y, RIM_HW + GLASS_T/2, 9, 0, Math.PI, 2*Math.PI); ctx.stroke();
}

/* Передняя сторона: стенка, ручка, носик, блики. Полупрозрачно — фрукты видны. */
function drawJugFrontRaw(){
  var g;
  /* ручка справа */
  ctx.lineCap = "round";
  var h0 = [CX + hwAt(250) + GLASS_T - 2, 250], h1 = [CX + hwAt(486) + GLASS_T - 2, 486];
  function handle(){ ctx.beginPath(); ctx.moveTo(h0[0], h0[1]); ctx.bezierCurveTo(478, 234, 482, 446, h1[0], h1[1]); }
  handle(); ctx.strokeStyle = "rgba(225,245,255,.5)"; ctx.lineWidth = 19; ctx.stroke();
  handle(); ctx.strokeStyle = "rgba(30,62,88,.6)"; ctx.lineWidth = 13; ctx.stroke();
  handle(); ctx.strokeStyle = "rgba(170,225,255,.25)"; ctx.lineWidth = 8; ctx.stroke();
  ctx.save(); ctx.translate(-2.5, -2.5);
  handle(); ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();
  ctx.lineCap = "butt";

  /* стеклянная стенка: между наружным и внутренним контуром */
  ctx.beginPath(); loopPath(OUTER); loopPath(LOOP.slice().reverse());
  ctx.fillStyle = "rgba(205,238,255,.22)"; ctx.fill("evenodd");
  ctx.beginPath(); loopPath(OUTER);
  ctx.strokeStyle = "rgba(235,250,255,.62)"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.beginPath(); loopPath(LOOP);
  ctx.strokeStyle = "rgba(255,255,255,.22)"; ctx.lineWidth = 1; ctx.stroke();

  /* толстое дно */
  g = ctx.createLinearGradient(0, BOTTOM_Y - 4, 0, BOTTOM_Y + 14);
  g.addColorStop(0, "rgba(220,245,255,.10)"); g.addColorStop(1, "rgba(220,245,255,.35)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(CX, BOTTOM_Y + 6, hwAt(BOTTOM_Y) + 4, 7, 0, 0, 6.283); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(CX, BOTTOM_Y + 4, hwAt(BOTTOM_Y) - 4, 4, 0, 0.1, Math.PI - 0.1); ctx.stroke();

  /* вертикальные блики — свет скользит по выпуклому стеклу */
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  sidePath(24, 210, 650, false); ctx.strokeStyle = "rgba(255,255,255,.10)"; ctx.lineWidth = 14; ctx.stroke();
  sidePath(17, 240, 560, false); ctx.strokeStyle = "rgba(255,255,255,.34)"; ctx.lineWidth = 3.5; ctx.stroke();
  sidePath(30, 300, 420, false); ctx.strokeStyle = "rgba(255,255,255,.22)"; ctx.lineWidth = 2; ctx.stroke();
  sidePath(15, 270, 610, true);  ctx.strokeStyle = "rgba(255,255,255,.14)"; ctx.lineWidth = 5; ctx.stroke();
  ctx.lineCap = "butt";

  /* носик слева */
  var lx = CX - RIM_HW;
  ctx.beginPath();
  ctx.moveTo(lx - GLASS_T, RIM_Y + 30);
  ctx.quadraticCurveTo(lx - 12, RIM_Y + 6, lx - 36, RIM_Y - 14);
  ctx.quadraticCurveTo(lx - 10, RIM_Y - 11, lx + 22, RIM_Y - 7);
  ctx.lineTo(lx + 6, RIM_Y + 3);
  ctx.quadraticCurveTo(lx - 4, RIM_Y + 8, lx, RIM_Y + 30);
  ctx.closePath();
  ctx.fillStyle = "rgba(205,238,255,.26)"; ctx.fill();
  ctx.strokeStyle = "rgba(235,250,255,.65)"; ctx.lineWidth = 1.5; ctx.stroke();

  /* ближняя половина края */
  ctx.strokeStyle = "rgba(215,242,255,.45)"; ctx.lineWidth = GLASS_T;
  ctx.beginPath(); ctx.ellipse(CX, RIM_Y, RIM_HW + GLASS_T/2, 9, 0, 0, Math.PI); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(CX, RIM_Y - 1, RIM_HW + GLASS_T/2, 9, 0, 0.15, Math.PI - 0.15); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(CX, RIM_Y, RIM_HW + GLASS_T, 10, 0, Math.PI, 2*Math.PI);
  ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineWidth = 1; ctx.stroke();
  star4(CX - RIM_HW + 30, RIM_Y + 6, 6, 0.8);
}
