/* Осколки, искры, кольца, всплывающие надписи и летящие коктейли: полёт и рисование. */
"use strict";

var SHARD_MAX = 320;
function shatter(g){
  var d = FRUITS[g.tier], n = 8 + g.tier*4, i, j;
  var cs = SHAPES[g.tier].c, ca = Math.cos(g.angle), sa = Math.sin(g.angle), tot = 0;
  for (i=0;i<cs.length;i++) tot += cs[i][2]*cs[i][2];
  for (i=0;i<n;i++){
    /* точка внутри тела: круг — по площади, место в нём — равномерно */
    var pick = Math.random()*tot, c = cs[0];
    for (j=0;j<cs.length;j++){ pick -= cs[j][2]*cs[j][2]; if (pick <= 0){ c = cs[j]; break; } }
    var u = Math.random()*6.283, rr = c[2]*Math.sqrt(Math.random())*0.85;
    var lx = c[0] + Math.cos(u)*rr, ly = c[1] + Math.sin(u)*rr;
    var wx = ca*lx - sa*ly, wy = sa*lx + ca*ly;
    /* летит от центра фрукта */
    var a = (wx*wx + wy*wy > 4) ? Math.atan2(wy, wx) : Math.random()*6.283;
    var sp = (140 + Math.random()*330) * (0.8 + g.tier*0.07);
    var s = Math.max(4, g.r*(0.14 + Math.random()*0.18));
    var k = Math.random() < 0.4 ? 4 : 3, pts = [];
    for (j=0;j<k;j++){
      var aa = j*6.283/k + (Math.random()-0.5)*1.1;
      var rad = s*(0.45 + Math.random()*0.7);
      pts.push(Math.cos(aa)*rad, Math.sin(aa)*rad);
    }
    /* rot начинается с угла фрукта: осколок — кусок картинки ровно с того
       места, где он был, и дальше кувыркается сам */
    S.shards.push({ x:g.x + wx, y:g.y + wy, tier:g.tier, lx:lx, ly:ly,
      vx:Math.cos(a)*sp + g.vx*0.3, vy:Math.sin(a)*sp - 170 + g.vy*0.3,
      rot:g.angle, spin:(Math.random()-0.5)*18, pts:pts,
      fill:rgba(d.c, 0.62), edge:rgba(d.l, 0.95), life:0, max:0.9 + Math.random()*0.7 });
  }
  if (S.shards.length > SHARD_MAX) S.shards.splice(0, S.shards.length - SHARD_MAX);
  /* брызги сока и блёстки */
  burst(g.x, g.y, rgba(d.c, 1), 5 + g.tier*2, 110 + g.tier*30);
  for (i=0;i<3 + g.tier;i++){
    var b = Math.random()*6.283, v = 60 + Math.random()*200;
    S.parts.push({ x:g.x, y:g.y, vx:Math.cos(b)*v, vy:Math.sin(b)*v - 80, life:0,
      max:0.5 + Math.random()*0.5, s:3 + Math.random()*4, c:"#ffffff", star:true });
  }
}
function burst(x, y, color, n, spd){
  spd = spd || 200;
  for (var i=0;i<n;i++){
    var a = Math.random()*6.283, v = spd*(0.35+Math.random()*0.9);
    S.parts.push({ x:x, y:y, vx:Math.cos(a)*v, vy:Math.sin(a)*v - 60,
      life:0, max:0.45+Math.random()*0.6, s:1.6+Math.random()*3.2, c:color });
  }
}
function ring(x, y, r, c){ S.rings.push({ x:x, y:y, r:r, c:rgba(c, 1), life:0, max:0.35 }); }
function pop(x, y, text, color, size){
  S.pops.push({ x:x, y:y, text:text, color:color, size:size||16, life:0, max:1.25 });
}
function updateFx(dt){
  var i, keep = [];
  for (i=0;i<S.parts.length;i++){
    var p = S.parts[i];
    p.life += dt; p.vy += 620*dt; p.x += p.vx*dt; p.y += p.vy*dt; p.vx *= 0.97;
    if (p.life < p.max) keep.push(p);
  }
  S.parts = keep;

  /* осколки падают, отскакивают от стенок и дна и тают */
  keep = [];
  for (i=0;i<S.shards.length;i++){
    var s = S.shards[i];
    s.life += dt;
    s.vy += 1300*dt; s.vx *= 0.99;
    s.x += s.vx*dt; s.y += s.vy*dt; s.rot += s.spin*dt;
    if (s.y > RIM_Y){
      var hw = hwAt(s.y) - 3;
      if (s.x < CX - hw){ s.x = CX - hw; s.vx = Math.abs(s.vx)*0.35; }
      if (s.x > CX + hw){ s.x = CX + hw; s.vx = -Math.abs(s.vx)*0.35; }
      if (s.y > BOTTOM_Y - 3){ s.y = BOTTOM_Y - 3; s.vy = -Math.abs(s.vy)*0.25; s.vx *= 0.7; s.spin *= 0.5; }
    }
    if (s.life < s.max) keep.push(s);
  }
  S.shards = keep;

  keep = [];
  for (i=0;i<S.rings.length;i++){ var r = S.rings[i]; r.life += dt; if (r.life < r.max) keep.push(r); }
  S.rings = keep;

  keep = [];
  for (i=0;i<S.pops.length;i++){
    var q = S.pops[i];
    q.life += dt; q.y -= 42*dt;
    if (q.life < q.max) keep.push(q);
  }
  S.pops = keep;

  /* коктейль летит из кувшина к табличке; долетел — счётчик подпрыгивает */
  keep = [];
  for (i=0;i<S.flyers.length;i++){
    var f = S.flyers[i];
    f.t += dt/0.8;
    if (f.t < 1) keep.push(f);
    else if (f.icon) LV && (LV.shakeBump = 0.4);      /* предмет или фрукт долетел до шейкера */
    else { if (f.need) f.need.bump = 0.4; else S.cocktailBump = 0.4; tone(1568, 0.25, "sine", 0.08); tone(2093, 0.3, "sine", 0.06, 0.06); }
  }
  S.flyers = keep;
  S.cocktailBump = Math.max(0, S.cocktailBump - dt);
}

function drawShards(){
  for (var i=0;i<S.shards.length;i++){
    var s = S.shards[i], t = s.life/s.max, p = s.pts;
    ctx.save();
    ctx.translate(s.x, s.y); ctx.rotate(s.rot);
    ctx.globalAlpha = t < 0.6 ? 1 : (1 - t)/0.4;
    ctx.beginPath(); ctx.moveTo(p[0], p[1]);
    for (var k=2;k<p.length;k+=2) ctx.lineTo(p[k], p[k+1]);
    ctx.closePath();
    var sp = SPRITES[s.tier];
    if (sp && sp.img){
      /* осколок — вырезанный кусок картинки с того места, где он был */
      ctx.save(); ctx.clip();
      ctx.drawImage(sp.img, -s.lx - sp.ox, -s.ly - sp.oy, sp.w, sp.h);
      ctx.restore();
      ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 1; ctx.stroke();
    } else {
      ctx.fillStyle = s.fill; ctx.fill();
      ctx.strokeStyle = s.edge; ctx.lineWidth = 1; ctx.stroke();
    }
    /* грань осколка вспыхивает, когда он повернулся к свету */
    var flare = Math.pow(Math.max(0, Math.sin(s.rot*1.3)), 6);
    if (flare > 0.05){
      ctx.globalAlpha *= flare;
      ctx.fillStyle = "#ffffff"; ctx.fill();
    }
    ctx.restore();
  }
}
function drawParts(){
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (var i=0;i<S.parts.length;i++){
    var p = S.parts[i];
    var t = 1 - p.life/p.max;
    if (p.star){ star4(p.x, p.y, p.s*t + 1, t); continue; }
    ctx.globalAlpha = t;
    ctx.fillStyle = p.c;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.s*t, 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (i=0;i<S.rings.length;i++){
    var r = S.rings[i], q = r.life/r.max;
    ctx.globalAlpha = (1-q)*0.8;
    ctx.strokeStyle = r.c; ctx.lineWidth = 3*(1-q) + 0.5;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r*(0.8 + q*1.6), 0, 6.283); ctx.stroke();
  }
  ctx.restore();
}
function drawPops(){
  ctx.save(); ctx.textAlign = "center";
  for (var i=0;i<S.pops.length;i++){
    var p = S.pops[i];
    var t = p.life/p.max;
    ctx.globalAlpha = t < 0.15 ? t/0.15 : (1-t)*1.15;
    ctx.font = "700 " + p.size + "px \"Trebuchet MS\", system-ui, sans-serif";
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(40,16,4,.7)";
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y);
  }
  ctx.restore();
}

/* летящие к табличке коктейли: дуга вверх, по дороге уменьшаются */
function drawFlyers(){
  for (var i=0;i<S.flyers.length;i++){
    var f = S.flyers[i], t = f.t, e = t*t*(3 - 2*t);
    if (t < 0) continue;                /* ещё не вылетел */
    var to = f.to || (f.need ? f.need.at : COCKTAIL_AT);
    var x = f.x + (to.x - f.x)*e;
    var y = f.y + (to.y - f.y)*e - Math.sin(t*Math.PI)*90;
    var s = 13*HUD.u + 30*Math.sin(Math.min(1, t*1.6)*Math.PI*0.5)*(1 - e);
    ctx.save();
    ctx.globalAlpha = Math.min(1, t*6);
    ctx.shadowColor = "rgba(255,200,120,.8)"; ctx.shadowBlur = 14;
    if (f.icon) drawFruitIcon(f.icon, x, y, FRUITS[f.icon].r*2*(1 - e) + 30*e, ctx.globalAlpha);
    else drawCocktail(x, y, s, f.need && RECIPES[f.need.id].tint);
    ctx.restore();
  }
}
