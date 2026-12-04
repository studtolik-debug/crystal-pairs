/* Слияния: два одинаковых фрукта превращаются в следующий, а иногда выпадает ящик.
   У уровней «Путешествия» свои слияния, они в journey/rules.js. */
"use strict";

function mergePass(){
  var gs = S.gems, i, j;
  for (i=0;i<gs.length;i++){
    var a = gs[i];
    if (a.state!=="live" || a.dead || a.tier === 0) continue;
    for (j=i+1;j<gs.length;j++){
      var b = gs[j];
      if (b.state!=="live" || b.dead) continue;
      if (a.tier !== b.tier) continue;
      /* Зажатые в куче фрукты иногда замирают в паре пикселей друг от друга:
         на глаз они касаются, а тела — нет. Сливаем и с таким зазором. */
      var tol = Math.max(2, 0.08*a.r);
      if (gapBetween(a, b, tol) <= tol){ doMerge(a,b); break; }
    }
  }
}
/* наименьший зазор между телами (меньше нуля — пересекаются);
   дальние пары отсекаем по описанным окружностям */
function gapBetween(a, b, tol){
  var dx = b.x - a.x, dy = b.y - a.y, RR = SHAPES[a.tier].R*a.sc + SHAPES[b.tier].R*b.sc + tol;
  if (dx*dx + dy*dy > RR*RR) return 1e9;
  var A = a.wc, B = b.wc, best = 1e9;
  for (var p=0;p<A.length;p+=3) for (var q=0;q<B.length;q+=3){
    var ex = B[q] - A[p], ey = B[q+1] - A[p+1];
    var g = Math.sqrt(ex*ex + ey*ey) - A[p+2] - B[q+2];
    if (g < best) best = g;
  }
  return best;
}

function doMerge(a, b){
  a.dead = true; b.dead = true;
  var x = (a.x + b.x)/2, y = (a.y + b.y)/2;
  shatter(a); shatter(b);
  S.merges++;

  /* Два арбуза — джекпот: оба вдребезги, и в кувшине разом становится просторно */
  if (a.tier === TOP){
    S.jackpots++; S.score += JACKPOT; S.flash = 1; S.shake = 12;
    shockwave(x, y);
    ring(x, y, a.r*1.2, [255,255,255]);
    burst(x, y, "#ffffff", 46, 440);
    pop(x, y-42, "ДЖЕКПОТ!", "#fff3b0", 32);
    pop(x, y-4, "+" + JACKPOT, "#ffe9a8", 26);
    sfxShatter(TOP); sfxMelon();
    return;
  }

  var nt = a.tier + 1;
  var g = makeFruit(nt, x, y);
  g.vx = (a.vx + b.vx)*0.25;
  g.vy = (a.vy + b.vy)*0.25 - 40;
  g.pop = 0; g.sc = 0.6; pose(g);
  var d = FRUITS[nt];
  ring(x, y, (a.r + b.r)*0.6, d.l);

  if (nt === TOP){
    /* каждый собранный арбуз — коктейль: он вылетает к счётчику наверху */
    S.cocktails++; S.flash = 0.5; S.shake = 8;
    S.flyers.push({ x:x, y:y, t:0 });
    burst(x, y, "#e6ffe0", 30, 320);
    pop(x, y-42, "КОКТЕЙЛЬ!", "#ffd6ea", 28);
    pop(x, y-4, "+" + SCORES[TOP], "#ffe9a8", 24);
    sfxMelon();
  } else {
    pop(x, y, "+" + SCORES[nt], rgba(d.l, 1), 15 + nt*2);
    S.shake = Math.min(8, 1 + nt*1.3);
  }
  S.gems.push(g);
  S.score += SCORES[nt];
  sfxShatter(a.tier);
  if (Math.random() < CRATE_CHANCE) spawnCrate(x, y);
}

function shockwave(x, y){
  for (var i=0;i<S.gems.length;i++){
    var o = S.gems[i];
    if (o.state!=="live" || o.dead) continue;
    var dx = o.x-x, dy = o.y-y, d = Math.sqrt(dx*dx+dy*dy) || 1;
    if (d < 190){
      var f = (1 - d/190) * 900;
      o.vx += dx/d*f; o.vy += dy/d*f - 60;
      o.spin += (Math.random()-0.5)*8;
    }
  }
}

/* ящик выпадает при слиянии; кувыркается и вскрывается, когда уляжется */
function spawnCrate(x, y){
  var c = makeFruit(0, x, y - 12);
  c.vx = (Math.random()-0.5)*240;
  c.vy = -340 - Math.random()*130;
  c.spin = (Math.random()-0.5)*7;
  c.pop = 0; c.sc = 0.6; pose(c);
  S.gems.push(c);
  burst(x, y, "#ffd75e", 14, 210);
}
function cratePass(){
  var gs = S.gems, i;
  for (i=0;i<gs.length;i++){
    var c = gs[i];
    if (c.tier !== 0 || c.dead || c.state !== "live") continue;
    var slow = Math.abs(c.vx) + Math.abs(c.vy) < 70;
    if ((c.t > 0.5 && slow) || c.t > 6) openCrate(c);
  }
}
function openCrate(c){
  c.dead = true;
  S.left += CRATE_BONUS;
  S.score += CRATE_SCORE;
  S.crates++; S.crateFlash = 1.6;
  burst(c.x, c.y, "#ffd75e", 36, 320);
  burst(c.x, c.y, "#fff3c4", 18, 170);
  pop(c.x, c.y - 52, "+" + CRATE_BONUS + " ФРУКТОВ", "#ffe9a8", 24);
  pop(c.x, c.y - 20, "+" + CRATE_SCORE, "#fff3c4", 18);
  S.shake = 8; S.flash = 0.45;
  sfxCrate();
}
