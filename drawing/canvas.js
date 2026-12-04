/* Канва и её подгонка под экран телефона. */
"use strict";

var cv = document.getElementById("game");
var ctx = cv.getContext("2d");
var DPR = Math.min(2, window.devicePixelRatio || 1);
/* Игровое поле всегда 480x800, но телефоны вытянутее 3:5, и сверху и снизу
   оставались пустые полосы. На высоком экране канва растёт до VH игровых
   единиц, поле стоит посередине (OY — высота полосы над ним), а полосы
   достраиваются из краёв фона (bakeExt). На широком экране всё как было. */
var VH = H, OY = 0;
var VH_MAX = 1200;                  /* вытянутее ~2.5:1 — снова поля сверху и снизу */
function fitView(force){
  var w = window.innerWidth, h = window.innerHeight, vh = H;
  if (w > 0 && h > 0) vh = Math.max(H, Math.min(VH_MAX, W*h/w));
  if (!force && Math.abs(vh - VH) < 0.5) return;
  VH = vh;
  /* Таблички счёта висят у верхнего края экрана, панели — у нижнего
     (layoutUI). Если внизу помещаются два ряда панелей, сцену ставим так,
     чтобы просветы между ней и панелями сверху и снизу были равными;
     иначе — посередине, как раньше. Сцена — от края крыши (y 60) до
     переднего края стойки (y 736). */
  var E = VH - H;
  HUD.u = Math.min(1.3, 1 + E/300);
  /* вырез под камеру и полоска «домой» (iPhone): CSS-пиксели -> игровые единицы.
     На Android окно само не заходит под камеру, там они нулевые. */
  var safe = document.getElementById("safe"), k = w > 0 ? W / w : 1;
  SAFE_TOP = safe ? (parseFloat(getComputedStyle(safe).paddingTop) || 0) * k : 0;
  SAFE_BOT = safe ? (parseFloat(getComputedStyle(safe).paddingBottom) || 0) * k : 0;
  var topUI = SAFE_TOP + 8 + 52*HUD.u;
  var bot2 = SAFE_BOT + 20 + NEXT_BOX.h*UI_BTN_U + LADDER_BOX.h*UI_LADDER_U;
  UI_TWO_ROWS = VH >= bot2 + 742 + topUI - 60;
  OY = UI_TWO_ROWS ? Math.max(topUI - 60, (VH - bot2 - 796 + topUI)/2) : E/2;
  cv.width = Math.round(W*DPR); cv.height = Math.round(VH*DPR);
  cv.className = VH > H + 0.5 ? "full" : "";
  ctx.setTransform(DPR,0,0,DPR,0,OY*DPR);
  bakeExt();
  layoutUI();
}
/* весь экран в игровых координатах — для затемнений и вспышек */
function fillView(){ ctx.fillRect(0, -OY, W, VH); }
