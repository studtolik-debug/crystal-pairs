/* Раскладка: где на экране стоят таблички, кнопки, лестница и следующий фрукт.

   Экран в игровых координатах — от -OY до VH-OY (см. fitView). Таблички
   счёта прижаты к его верху, кнопки, лестница и «следующий» — к низу.
   Чем длиннее экран, тем крупнее таблички; если снизу хватает места,
   лестница фруктов встаёт отдельным рядом над кнопками и «следующим». */
"use strict";

var BTN_MENU  = { x: 22, y: 762, r: 19, u: 1 };
var BTN_SOUND = { x: 64, y: 762, r: 19, u: 1 };
var BTN_REC   = { x: 106, y: 762, r: 19, u: 1 };   /* только в бесконечной игре */
var NEXT_BOX  = { x: 394, y: 732, w: 74, h: 60, u: 1 };
var LADDER_BOX = { x: 128, y: 738, w: 252, h: 48 };

var HUD = { y: 8, u: 1 };            /* u считает fitView: от него зависит место сцены */
var COCKTAIL_AT = { x: 214, y: 33 };
var LADDER_AT = { x: 128, y: 738, u: 1 };
var UI_BTN_U = 1.3, UI_LADDER_U = 1.4, UI_TWO_ROWS = false;
var SAFE_TOP = 0, SAFE_BOT = 0;      /* игровые единицы, считает fitView */
function setBtn(b, x, y, u){ b.x = x; b.y = y; b.u = u; b.r = 19*u; }
function layoutUI(){
  var top = -OY + SAFE_TOP, bot = VH - OY - SAFE_BOT;
  HUD.y = top + 8;
  COCKTAIL_AT.x = W/2 - 26*HUD.u;   /* сюда летят коктейли — центр бокала на табличке */
  COCKTAIL_AT.y = HUD.y + 25*HUD.u;

  var bu = UI_BTN_U, lu = UI_LADDER_U, B = NEXT_BOX;
  if (UI_TWO_ROWS){
    B.u = bu; B.x = W - 12 - B.w*bu; B.y = bot - 10 - B.h*bu;
    var cy = B.y + B.h*bu/2, r = 19*bu;
    setBtn(BTN_MENU, 12 + r, cy, bu);
    setBtn(BTN_SOUND, 12 + 3*r + 12, cy, bu);
    setBtn(BTN_REC, 12 + 5*r + 24, cy, bu);
    LADDER_AT.u = lu;
    LADDER_AT.x = W/2 - LADDER_BOX.w*lu/2;
    LADDER_AT.y = B.y - 10 - LADDER_BOX.h*lu;
  } else {
    /* места мало — один ряд, как задумано для 3:5, просто у нижнего края */
    var dy = bot - H;
    B.u = 1; B.x = 394; B.y = 732 + dy;
    setBtn(BTN_MENU, 22, 762 + dy, 1);
    setBtn(BTN_SOUND, 64, 762 + dy, 1);
    setBtn(BTN_REC, 106, 762 + dy, 1);
    LADDER_AT.u = 1; LADDER_AT.x = LADDER_BOX.x; LADDER_AT.y = LADDER_BOX.y + dy;
  }
  bakeLadder();
}
