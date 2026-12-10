/* Прицел: фрукт на прищепке, линия броска и черта переполнения. */
"use strict";

function drawDangerLine(){
  /* насколько куча близко к горлышку — по этому же значению краснеет линия */
  var near = 0, i;
  for (i=0;i<S.gems.length;i++){
    var g = S.gems[i];
    if (g.state !== "live" || g.tier === 0) continue;
    if (g.rs > 40) continue;
    var k = (BOTTOM_Y - topOf(g)) / (BOTTOM_Y - DANGER_Y);
    if (k > near) near = k;
  }
  near = Math.max(0, Math.min(1, near));
  var alarm = Math.max(0, (near - 0.72) / 0.28);
  var puls = 0.5 + 0.5*Math.sin(S.time * (3 + alarm*9));
  var hw = hwAt(DANGER_Y) - 6;
  ctx.save();
  ctx.setLineDash([9, 8]);
  ctx.lineWidth = 1.5 + alarm*1.5;
  ctx.strokeStyle = alarm > 0
    ? "rgba(255," + Math.round(150 - alarm*110) + "," + Math.round(140 - alarm*100) + "," + (0.35 + 0.6*alarm*puls) + ")"
    : "rgba(255,230,200,.25)";
  ctx.beginPath();
  ctx.moveTo(CX - hw, DANGER_Y); ctx.lineTo(CX + hw, DANGER_Y);
  ctx.stroke();
  ctx.setLineDash([]);
  if (alarm > 0){
    var gg = ctx.createLinearGradient(0, DANGER_Y, 0, DANGER_Y + 46);
    gg.addColorStop(0, "rgba(255,60,70," + (0.18*alarm*puls) + ")");
    gg.addColorStop(1, "rgba(255,60,70,0)");
    ctx.fillStyle = gg;
    ctx.fillRect(CX - hw, DANGER_Y, hw*2, 46);
  }
  ctx.restore();
}

function drawGuide(){
  if (!canDrop() || S.cool > 0) return;
  var t = S.queue[0], sh = SHAPES[t], x = dropX(t);
  var y1 = landingY(x, t) + sh.bot, y0 = hoverY(t) + sh.bot + 4;
  if (y1 <= y0) return;
  ctx.save();
  var g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,.08)");
  ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.setLineDash([6, 7]);
  ctx.lineDashOffset = -S.time*30;
  ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
  ctx.restore();
}

/* прищепка на бамбуковой перекладине и фрукт под ней */
function drawDropper(){
  var t = S.queue[0], r = FRUITS[t].r, sh = SHAPES[t];
  var x = canDrop() ? dropX(t) : CX;
  var ready = canDrop() ? 1 - Math.max(0, S.cool)/DROP_CD : 0;
  /* прищепка — прямо над кончиком хвостика, нитка висит отвесно */
  var clipX = x + sh.hx;
  ctx.save();
  if (ready > 0){
    var sway = Math.sin(S.time*2.2)*0.12;
    var fy = hoverY(t) + Math.sin(S.time*3)*1.5;
    var e = ready < 1 ? 1 - Math.pow(1 - ready, 3) : 1, k = 0.4 + 0.6*e;
    /* где кончик хвостика при текущем покачивании и росте */
    var hx = (Math.cos(sway)*sh.hx - Math.sin(sway)*sh.hy)*k, hy = (Math.sin(sway)*sh.hx + Math.cos(sway)*sh.hy)*k;
    ctx.strokeStyle = "rgba(240,220,180,.75)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(clipX, RAIL_Y + 10); ctx.lineTo(x + hx, fy + hy + 1); ctx.stroke();
    drawFruit(t, x, fy, r*k, sway, e, itemGlow(t));
  }
  /* прищепка: сидит на перекладине, губки внизу обхватывают бамбук */
  if (!drawPicH("clothespin", clipX, RAIL_Y - 6, 34)){
    ctx.fillStyle = "#c98f4c"; roundRect(clipX - 4.5, RAIL_Y - 9, 9, 22, 3); ctx.fill();
    ctx.strokeStyle = "#5a3412"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "#8a8f96"; ctx.fillRect(clipX - 5, RAIL_Y - 1, 10, 3);
  }
  ctx.restore();
}
