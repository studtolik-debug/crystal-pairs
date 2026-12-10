/* Нижние панели: кнопки, лестница фруктов и следующий фрукт. */
"use strict";

/* Лестница из семи фруктов не меняется за партию — печём один раз. */
var LADDER = null;
function drawLadderRaw(){
  var b = LADDER_BOX;
  roundRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4, 14);
  ctx.fillStyle = "rgba(25,12,4,.62)"; ctx.fill();
  ctx.strokeStyle = "rgba(255,210,150,.22)"; ctx.lineWidth = 1; ctx.stroke();
  var rs = [6,7,8.5,10,11.5,13,15], gap = 12, i, total = gap*(TOP-1);
  for (i=0;i<TOP;i++) total += rs[i]*2;
  var x = b.x + b.w/2 - total/2, cy = b.y + b.h/2 + 2;
  for (i=0;i<TOP;i++){
    var r = rs[i], cx = x + r;
    drawFruitIcon(i+1, cx, cy, r*2.3, 1);
    if (i < TOP-1){
      ctx.globalAlpha = 0.5; ctx.fillStyle = "#ffd9a0";
      ctx.font = "600 11px " + UI_FONT; ctx.textAlign = "center";
      ctx.fillText("›", cx + r + gap/2, cy + 4); ctx.globalAlpha = 1;
    }
    x = cx + r + gap;
  }
}

function bakeLadder(){
  var L = LADDER_AT, b = LADDER_BOX;
  LADDER = bake(L.x, L.y, b.w*L.u, b.h*L.u, function(){
    ctx.translate(L.x, L.y); ctx.scale(L.u, L.u); ctx.translate(-b.x, -b.y);
    drawLadderRaw();
  });
}

/* круглая кнопка: рисуется в своей точке и масштабе, icon() — в её центре.
   ROUND_BTN — поперечник картинки. На коротком экране кнопки стоят в ряд через
   42 единицы (layout.js), а справа сразу лестница: шире 40 они бы наезжали */
var ROUND_BTN = 40;
function roundBtn(b, icon){
  ctx.save();
  ctx.translate(b.x, b.y); ctx.scale(b.u, b.u);
  if (!drawPic("buttonRound", 0, 0, ROUND_BTN)){
    ctx.beginPath(); ctx.arc(0, 0, 19, 0, 6.283);
    ctx.fillStyle = "rgba(25,12,4,.62)"; ctx.fill();
    ctx.strokeStyle = "rgba(255,210,150,.4)"; ctx.lineWidth = 1.2; ctx.stroke();
  }
  icon();
  ctx.restore();
}
function drawSoundBtn(b){
  roundBtn(b, function(){
    if (drawPic(muted ? "soundOff" : "soundOn", 1, 0, 24.5)) return;
    ctx.font = "700 12px " + UI_FONT; ctx.fillStyle = "#ffe0b0"; ctx.textAlign = "center";
    ctx.fillText(muted ? "OFF" : "ON", 0, 4);
  });
}
function drawCounterUi(){
  ctx.save();
  ctx.textAlign = "center";
  blit(LADDER);

  var B = NEXT_BOX;
  ctx.save();
  ctx.translate(B.x, B.y); ctx.scale(B.u, B.u);
  roundRect(0, 0, B.w, B.h, 12);
  ctx.fillStyle = "rgba(25,12,4,.62)"; ctx.fill();
  ctx.strokeStyle = "rgba(255,210,150,.3)"; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.font = "600 9px " + UI_FONT;
  ctx.fillStyle = "rgba(255,220,160,.7)";
  ctx.fillText("СЛЕДУЮЩИЙ", B.w/2, B.h - 6);
  if (!LV || levelHasNext()) drawFruitIcon(S.queue[1], B.w/2, 26, 36, 0.95);
  else {                              /* на уровне после последнего броска фруктов не будет */
    ctx.font = "700 22px " + UI_FONT; ctx.fillText("—", B.w/2, 34);
  }
  ctx.restore();

  roundBtn(BTN_MENU, function(){      /* пауза и выход в меню */
    if (drawPicH("pause", 0, 0, 19)) return;
    ctx.fillStyle = "#ffe0b0";
    for (var i=-1;i<=1;i++) ctx.fillRect(-8, i*5.5 - 1.2, 16, 2.4);
  });
  drawSoundBtn(BTN_SOUND);
  /* кнопка рекордов — кубок */
  if (!LV) roundBtn(BTN_REC, function(){
    if (drawPic("trophy", 0, 0, 23)) return;
    ctx.fillStyle = "#ffd75e";
    ctx.fillRect(-9,   1, 5, 6);
    ctx.fillRect(-2.5, -5, 5, 12);
    ctx.fillRect(4,    -2, 5, 9);
  });
  ctx.restore();
}
