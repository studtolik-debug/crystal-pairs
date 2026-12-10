/* Ввод: мышь, палец и клавиши. */
"use strict";

function toLocal(e){
  var r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width),
           y: (e.clientY - r.top)  * (VH / r.height) - OY };
}

function near(p, b, pad){
  var dx = p.x - b.x, dy = p.y - b.y, r = b.r + (pad || 5);
  return dx*dx + dy*dy < r*r;
}

function inBox(p, b){ return p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h; }

cv.addEventListener("pointermove", function(e){
  if (MAP_DRAG){ mapMove(toLocal(e)); return; }   /* карта острова едет за пальцем */
  if (e.pointerType === "touch" && !aiming) return;   /* палец не «водит» мышью просто так */
  S.aimX = toLocal(e).x;
});

/* На мыши фрукт едет за курсором, поэтому клик = бросок.
   На тач-экране ведёшь пальцем — фрукт едет за ним, отпускаешь — падает. */
cv.addEventListener("pointerup", function(e){
  if (MAP_DRAG){ mapDrop(true); return; }
  if (!aiming) return;
  aiming = false;
  S.aimX = toLocal(e).x;
  fire();
});
cv.addEventListener("pointercancel", function(){ aiming = false; mapDrop(false); });
cv.addEventListener("pointerleave", function(){ aiming = false; mapDrop(false); });
cv.addEventListener("wheel", function(e){
  e.preventDefault();
  mapWheel(e.deltaY*(e.deltaMode ? 40 : 1)*VH/cv.getBoundingClientRect().height);
}, { passive: false });

cv.addEventListener("pointerdown", function(e){
  e.preventDefault();
  var p = toLocal(e);

  /* пока открыты рекорды — игра ввод не получает */
  if (showRecords){
    var P = REC_PANEL;
    if (near(p, REC_CLOSE, 9) ||
        p.x < P.x || p.x > P.x + P.w || p.y < P.y || p.y > P.y + P.h){
      showRecords = false;
      tone(300, 0.08, "sine", 0.06);
    }
    return;
  }

  /* карта острова: прокрутка или нажатие решится, когда палец отпустят */
  if (mapGrab(p)) return;
  /* меню, книга и панели ловят нажатия сами */
  if (uiActive()){ uiPress(p); return; }
  if (near(p, BTN_MENU) && !S.over){ openPause(); return; }

  if (near(p, BTN_SOUND)){
    muted = !muted;
    if (!muted) ping(1800, 0.2, 0.06, 0);
    return;
  }
  if (!LV && near(p, BTN_REC)){
    showRecords = true;
    tone(520, 0.10, "sine", 0.07);
    return;
  }
  if (S.over){
    if (inBox(p, BTN)){ reset(); ping(1600, 0.25, 0.06, 0); ping(2400, 0.3, 0.05, 0.08); }
    else if (inBox(p, BTN2)) goMenu();
    return;
  }
  if (LV && tapKit(p)) return;                    /* предметы с собой слева от кувшина */
  S.aimX = p.x;
  if (e.pointerType === "touch") aiming = true;   /* бросок произойдёт на отпускании */
  else fire();
});
window.addEventListener("keydown", function(e){
  if (showRecords){
    if (e.code === "Escape" || e.code === "KeyT" || e.code === "Space"){ e.preventDefault(); showRecords = false; }
    return;
  }
  if (e.code === "KeyM") muted = !muted;
  if (uiActive()){ uiKey(e); return; }
  if (e.code === "Escape"){ if (S.over) goMenu(); else openPause(); return; }
  if (e.code === "Space"){ e.preventDefault(); if (S.over) reset(); else fire(); }
  if (e.code === "ArrowLeft" || e.code === "KeyA"){ e.preventDefault(); keyDir = -1; }
  if (e.code === "ArrowRight" || e.code === "KeyD"){ e.preventDefault(); keyDir = 1; }
  if (e.code === "ArrowDown" || e.code === "KeyS"){ e.preventDefault(); fire(); }
  if (e.code === "KeyR"){ if (LV) openPause(); else reset(); }   /* на уровне перезапуск стоит жизни — пусть игрок решит */
  if (e.code === "KeyT" && !LV) showRecords = true;
});
window.addEventListener("keyup", function(e){
  if ((e.code === "ArrowLeft" || e.code === "KeyA") && keyDir < 0) keyDir = 0;
  if ((e.code === "ArrowRight" || e.code === "KeyD") && keyDir > 0) keyDir = 0;
});
window.addEventListener("contextmenu", function(e){ e.preventDefault(); });
