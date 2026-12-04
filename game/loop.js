/* Цикл игры: шаг физики, конец партии и порядок рисования кадра. */
"use strict";

var acc = 0, prev = performance.now();
/* что сейчас держит игрок: стрелку или палец. Ловит их input.js, а отпускает
   и openPanel из journey/ui.js, поэтому они нужны уже при запуске */
var keyDir = 0;
var aiming = false;

function frame(now){
  var dt = (now - prev)/1000; prev = now;
  if (dt > 0.1) dt = 0.1;
  if (dt < 0) dt = 0;                 /* часы назад не идут: иначе аккумулятор ухнет в минус и физика встанет намертво */
  S.time += dt;

  /* в меню и при открытых панелях «Путешествия» игра стоит */
  if (!S.over && !uiActive()){
    acc += dt;
    var step = 1/120, n = 0;
    while (acc >= step && n < 8){ physics(step); acc -= step; n++; }
    if (acc > step || acc < 0) acc = 0;
    S.cool = Math.max(0, S.cool - dt);
    if (keyDir) S.aimX = Math.max(CX - NECK_HW, Math.min(CX + NECK_HW, S.aimX + keyDir*320*dt));
  }
  updateFx(dt);
  S.shake *= 0.86;
  S.crateFlash = Math.max(0, S.crateFlash - dt);
  S.flash *= 0.90;

  /* переполнение: улёгшийся фрукт торчит над горлышком дольше DANGER_HOLD.
     Падающие и подпрыгнувшие не считаются — иначе бросок убивал бы партию.
     У уровней «Путешествия» свой конец партии — levelCheck. */
  var endless = !LV && !uiActive();
  if (LV && !uiActive()) levelCheck(dt);
  if (endless && !S.over){
    var above = false, i, g;
    for (i=0;i<S.gems.length;i++){
      g = S.gems[i];
      if (g.state !== "live" || g.tier === 0) continue;
      if (g.rs > 40) continue;          /* реальная скорость, а не vx/vy — см. physics() */
      if (topOf(g) < DANGER_Y){ above = true; break; }
    }
    S.danger = above ? S.danger + dt : 0;
    if (S.danger > DANGER_HOLD) endGame(REASON_OVERFLOW);
  }

  /* Фрукты кончились — ждём, пока куча уляжется, и подводим итог.
     Ждём не бесконечно: что бы ни случилось с физикой, экран итогов
     обязан появиться, иначе игрок застревает без кнопки рестарта. */
  if (endless && !S.over && S.left <= 0){
    var busy = false;
    for (var k=0;k<S.gems.length;k++){
      var q = S.gems[k];
      if (q.state !== "live" || q.rs > 30){ busy = true; break; }
    }
    S.settle = busy ? 0 : S.settle + dt;
    S.endWait += dt;
    if (S.settle > 1.0 || S.endWait > 4.0) endGame("фрукты закончились");
  } else if (endless){
    S.settle = 0; S.endWait = 0;      /* ящик вернул фрукты — партия продолжается */
  }

  uiTick(dt);
  var play = SCREEN === "play";

  ctx.setTransform(DPR,0,0,DPR,0,OY*DPR);
  ctx.fillStyle = "#140906"; fillView();
  ctx.save();
  if (S.shake > 0.4) ctx.translate((Math.random()-0.5)*S.shake, (Math.random()-0.5)*S.shake);
  if (EXT_TOP) blit(EXT_TOP);
  if (EXT_BOT) blit(EXT_BOT);
  blit(BG);
  drawLights();
  blit(JUG_BACK);
  if (play){ drawDangerLine(); drawGuide(); }
  /* листья и хвостики не толкаются и могли бы торчать сквозь стекло —
     обрезаем рисунок фруктов по стенкам кувшина (выше края — без обрезки) */
  ctx.save(); jugClip(); ctx.clip();
  for (var j=0;j<S.gems.length;j++) drawFruitObj(S.gems[j]);
  ctx.restore();
  drawShards();
  blit(JUG_FRONT);
  if (play) drawDropper();
  drawParts();
  drawPops();
  ctx.restore();

  if (play){
    if (LV) drawLevelHud(); else drawHud();
    drawFlyers();
    drawCounterUi();
  }

  if (S.flash > 0.02){
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = "rgba(255,230,190," + (S.flash*0.3) + ")";
    fillView(); ctx.restore();
  }
  drawOverlay();
  drawUi();
  drawRecords();
  requestAnimationFrame(frame);
}

function endGame(reason){
  S.over = true;
  S.reason = reason || "";
  pushHistory();
  if (S.score > best){
    best = S.score;
    storeSet(BEST_KEY, String(best));
  }
  sfxOver();
}
