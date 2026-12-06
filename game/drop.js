/* Бросок: где висит фрукт, куда он упадёт и можно ли бросать. */
"use strict";

/* нитка привязана к кончику хвостика, а не к макушке тела */
function hoverY(t){ return RAIL_Y + 12 - SHAPES[t].hy; }

function canDrop(){ return LV ? levelCanDrop() : !S.over && S.left > 0; }

function dropX(tier){
  var lim = NECK_HW - SHAPES[tier].hw - 3;
  return Math.max(CX - lim, Math.min(CX + lim, S.aimX));
}

/* куда упадёт фрукт: верх кучи под прицелом или дно */
/* Возвращает, где окажется центр фрукта: опускаем его форму (без поворота)
   по вертикали, пока какой-нибудь её круг не коснётся кучи, дна или бока. */
function landingY(x, tier){
  var sh = SHAPES[tier], fc = sh.c, y = BOTTOM_Y - sh.bot, i, f, p;
  for (i=0;i<S.gems.length;i++){
    var g = S.gems[i];
    if (g.state !== "live" || g.dead) continue;
    if (Math.abs(g.x - x) > SHAPES[g.tier].R + sh.R) continue;
    var w = g.wc;
    for (f=0;f<fc.length;f++) for (p=0;p<w.length;p+=3){
      var dx = w[p] - (x + fc[f][0]), R = w[p+2] + fc[f][2];
      if (Math.abs(dx) >= R) continue;
      var cy = w[p+1] - Math.sqrt(R*R - dx*dx) - fc[f][1];
      if (cy < y) y = cy;
    }
  }
  for (var yy = 380; yy < y + sh.bot; yy += 3){
    if (Math.abs(x - CX) + sh.hw > hwAt(yy)){ y = yy - sh.bot; break; }
  }
  return Math.max(hoverY(tier), y);
}

function fire(){
  if (!canDrop() || S.cool > 0) return;
  var tier = S.queue.shift();
  var g = makeFruit(tier, dropX(tier), hoverY(tier));
  g.vy = 40;
  g.angle = Math.sin(S.time*2.2)*0.12;
  g.spin = (Math.random()-0.5)*1.2;
  pose(g);
  S.gems.push(g);
  /* следующий выбираем, когда брошенный уже в кувшине: правила уровня видят его в полёте.
     Если очередь длиннее, поверх неё лежал предмет с собой */
  if (S.queue.length < 2) S.queue.push(pick());
  if (!LV || tier <= FRUIT_TOP){ S.drops++; S.left--; }   /* супер-предмет — подарок, броска не стоит */
  S.cool = DROP_CD;
  if (LV) levelFired();
  sfxDrop();
}
