/* Физика: как фрукты падают, толкаются, катятся и отскакивают.

   Фрукт — твёрдое тело из нескольких кругов: овальный и вытянутый лежат,
   катятся и переворачиваются по своей форме, а не как шар.

   Шаг устроен «по позициям»: сначала двигаем тела, потом расталкиваем
   пересечения, сдвигая и поворачивая их, и только потом берём скорость
   из фактического сдвига. Поэтому зажатый в куче фрукт стоит со скоростью
   ноль — раньше гравитация копила ему скорость, расталкивание возвращало
   его на место, и он считался «летящим» и мог крутиться без конца.
   Трение покоя держит фрукт на склоне, трение скольжения заставляет
   катиться; отскок — небольшой, стекло о стекло. */
"use strict";

/* Трение подобрано ботами: при 0.35 куча не утрамбовывалась, и кувшин
   переполнялся заметно раньше, чем с прежними круглыми фруктами. */
var MU_S = 0.15, MU_D = 0.08;        /* трение покоя и скольжения между фруктами */
var MU_WALL = 0.18;                  /* стенки кувшина гладкие */
var E_FRUIT = 0.15, E_WALL = 0.3;    /* упругость удара */
var VMAX = 1600, WMAX = 14;          /* потолки скорости и вращения: страховка от рывков */
var CONTACTS = [], NC = 0;

function newContact(){
  if (NC >= CONTACTS.length) CONTACTS.push({});
  return CONTACTS[NC++];
}
/* скорость точки тела, отстоящей от центра на (rx, ry) */
function pvx(g, ry){ return g.vx - g.spin*ry; }
function pvy(g, rx){ return g.vy + g.spin*rx; }

/* Ищем пары кругов, которые касаются или вот-вот коснутся. Список живёт
   один шаг: на нём делаем все итерации расталкивания и затем трение. */
function findContacts(dt){
  NC = 0;
  var gs = S.gems, n = gs.length, i, j, p, q, s, k;
  for (i=0;i<n;i++){
    var a = gs[i];
    if (a.state !== "live" || a.dead) continue;
    var A = a.wc, Ra = SHAPES[a.tier].R*a.sc;
    for (j=i+1;j<n;j++){
      var b = gs[j];
      if (b.state !== "live" || b.dead) continue;
      var dx = b.x - a.x, dy = b.y - a.y, RR = Ra + SHAPES[b.tier].R*b.sc + 2;
      if (dx*dx + dy*dy > RR*RR) continue;
      var B = b.wc;
      for (p=0;p<A.length;p+=3) for (q=0;q<B.length;q+=3){
        var ex = B[q] - A[p], ey = B[q+1] - A[p+1], rr = A[p+2] + B[q+2] + 1;
        var e2 = ex*ex + ey*ey;
        if (e2 >= rr*rr || e2 < 1e-9) continue;
        var e = Math.sqrt(e2), nx = ex/e, ny = ey/e;
        var cx = A[p] + nx*A[p+2], cy = A[p+1] + ny*A[p+2];
        k = newContact();
        k.a = a; k.b = b; k.p = p; k.q = q; k.seg = null; k.ln = 0;
        k.nx = nx; k.ny = ny; k.cx = cx; k.cy = cy;
        /* нормальная скорость сближения до расталкивания — для отскока */
        k.vn0 = (pvx(b, cy - b.y) - pvx(a, cy - a.y))*nx + (pvy(b, cx - b.x) - pvy(a, cx - a.x))*ny;
      }
    }
    /* стенки */
    for (p=0;p<A.length;p+=3){
      var X = A[p], Y = A[p+1], r1 = A[p+2] + 1;
      for (s=0;s<SEGS.length;s++){
        var sg = SEGS[s];
        if (Y + r1 < sg.y0 || Y - r1 > sg.y1 || X + r1 < sg.x0 || X - r1 > sg.x1) continue;
        var t = ((X - sg.ax)*sg.dx + (Y - sg.ay)*sg.dy) / sg.l2;
        t = t < 0 ? 0 : (t > 1 ? 1 : t);
        var wx = X - (sg.ax + sg.dx*t), wy = Y - (sg.ay + sg.dy*t);
        if (wx*wx + wy*wy >= r1*r1) continue;
        k = newContact();
        k.a = a; k.b = null; k.p = p; k.seg = sg; k.ln = 0;
        k.nx = sg.nx; k.ny = sg.ny; k.cx = X; k.cy = Y;
        k.vn0 = pvx(a, Y - a.y)*sg.nx + pvy(a, X - a.x)*sg.ny;
      }
    }
  }
}

/* сдвиг тела позиционным импульсом (jx, jy), приложенным в точке r от центра */
function push(g, jx, jy, rx, ry){
  g.x += jx*g.im; g.y += jy*g.im;
  g.angle += (rx*jy - ry*jx)*g.iI;
  pose(g);
}
/* то же для скорости */
function kick(g, jx, jy, rx, ry){
  g.vx += jx*g.im; g.vy += jy*g.im;
  g.spin += (rx*jy - ry*jx)*g.iI;
}
/* насколько точка тела (cx, cy) сдвинулась за шаг — для трения покоя */
function moved(g, cx, cy){
  var rx = cx - g.x, ry = cy - g.y, da = g.angle - g.pa;
  var c = Math.cos(da), s = Math.sin(da);
  return [g.x - g.px + rx - (c*rx + s*ry), g.y - g.py + ry - (-s*rx + c*ry)];
}
/* трение покоя: если точки касания проскользнули меньше, чем позволяет
   прижатие, — возвращаем их друг к другу, и тело не едет, а катится */
function holdFriction(k, a, b, nx, ny, cx, cy, mu){
  var ma = moved(a, cx, cy), dx = ma[0], dy = ma[1];
  if (b){ var mb = moved(b, cx, cy); dx -= mb[0]; dy -= mb[1]; }
  var dn = dx*nx + dy*ny, tx = dx - dn*nx, ty = dy - dn*ny;
  var lt = Math.sqrt(tx*tx + ty*ty);
  if (lt < 1e-6) return;
  tx /= lt; ty /= lt;
  var rax = cx - a.x, ray = cy - a.y, ra = rax*ty - ray*tx;
  var w = a.im + ra*ra*a.iI, rbx = 0, rby = 0;
  if (b){ rbx = cx - b.x; rby = cy - b.y; var rb = rbx*ty - rby*tx; w += b.im + rb*rb*b.iI; }
  var dl = lt / w;
  if (dl > mu*k.ln) return;           /* прижатие не держит — пусть скользит */
  push(a, -tx*dl, -ty*dl, rax, ray);
  if (b) push(b, tx*dl, ty*dl, rbx, rby);
}

function solvePair(k){
  var a = k.a, b = k.b, A = a.wc, B = b.wc, p = k.p, q = k.q;
  var dx = B[q] - A[p], dy = B[q+1] - A[p+1], rr = A[p+2] + B[q+2], d2 = dx*dx + dy*dy;
  if (d2 >= rr*rr || d2 < 1e-9) return;
  var d = Math.sqrt(d2), nx = dx/d, ny = dy/d, pen = rr - d;
  var cx = A[p] + nx*(A[p+2] - pen/2), cy = A[p+1] + ny*(A[p+2] - pen/2);
  var rax = cx - a.x, ray = cy - a.y, rbx = cx - b.x, rby = cy - b.y;
  var ra = rax*ny - ray*nx, rb = rbx*ny - rby*nx;
  var dl = pen / (a.im + ra*ra*a.iI + b.im + rb*rb*b.iI);
  k.ln += dl; k.nx = nx; k.ny = ny; k.cx = cx; k.cy = cy;
  push(a, -nx*dl, -ny*dl, rax, ray);
  push(b, nx*dl, ny*dl, rbx, rby);
  holdFriction(k, a, b, nx, ny, cx, cy, MU_S);
}

function solveWall(k){
  var g = k.a, A = g.wc, p = k.p, s = k.seg;
  var X = A[p], Y = A[p+1], r = A[p+2];
  var t = ((X - s.ax)*s.dx + (Y - s.ay)*s.dy) / s.l2;
  var inner = t > 0 && t < 1;
  t = t < 0 ? 0 : (t > 1 ? 1 : t);
  var ex = X - (s.ax + s.dx*t), ey = Y - (s.ay + s.dy*t);
  var d = Math.sqrt(ex*ex + ey*ey);
  if (d >= r) return;
  var nx, ny, pen;
  /* центр круга проскочил за стенку — выталкиваем по нормали отрезка.
     Только для середины отрезка: у концов «сзади» бывает и законно внутри. */
  if (inner && ex*s.nx + ey*s.ny < 0){ nx = s.nx; ny = s.ny; pen = r + d; }
  else if (d < 1e-6){ nx = s.nx; ny = s.ny; pen = r; }
  else { nx = ex/d; ny = ey/d; pen = r - d; }
  var cx = X - nx*(r - pen/2), cy = Y - ny*(r - pen/2);
  var rx = cx - g.x, ry = cy - g.y, rn = rx*ny - ry*nx;
  var dl = pen / (g.im + rn*rn*g.iI);
  k.ln += dl; k.nx = nx; k.ny = ny; k.cx = cx; k.cy = cy;
  push(g, nx*dl, ny*dl, rx, ry);
  holdFriction(k, g, null, nx, ny, cx, cy, MU_WALL);
}

/* После расталкивания: отскок и трение скольжения по скоростям */
function bounceAndSlide(k, dt){
  if (k.ln <= 0) return;
  /* Всё считаем как «b относительно a», нормаль — от a к b. Стенка — это
     неподвижное b; её нормаль смотрит от стенки к фрукту, поэтому разворачиваем. */
  var a = k.a, b = k.b, cx = k.cx, cy = k.cy;
  var nx = b ? k.nx : -k.nx, ny = b ? k.ny : -k.ny, vn0 = b ? k.vn0 : -k.vn0;
  var rax = cx - a.x, ray = cy - a.y, rbx = 0, rby = 0, ux, uy;
  if (b){
    rbx = cx - b.x; rby = cy - b.y;
    ux = pvx(b, rby) - pvx(a, ray); uy = pvy(b, rbx) - pvy(a, rax);
  } else { ux = -pvx(a, ray); uy = -pvy(a, rax); }
  var un = ux*nx + uy*ny;               /* < 0 — сближаются */
  var ra = rax*ny - ray*nx, wn = a.im + ra*ra*a.iI;
  if (b){ var rb = rbx*ny - rby*nx; wn += b.im + rb*rb*b.iI; }
  /* отскок — только от настоящего удара, а не от веса соседа сверху */
  var e = -vn0 > 2*GRAV*dt ? (b ? E_FRUIT : E_WALL) : 0;
  var target = Math.max(0, -e*vn0);
  if (-vn0 > (b ? 320 : 260)) clink(-vn0);
  if (un < target){
    var J = (target - un) / wn;
    kick(a, -nx*J, -ny*J, rax, ray);
    if (b) kick(b, nx*J, ny*J, rbx, rby);
    un = target;
  }
  var tx = ux - un*nx, ty = uy - un*ny, ut = Math.sqrt(tx*tx + ty*ty);
  if (ut < 1e-6) return;
  tx /= ut; ty /= ut;
  var rat = rax*ty - ray*tx, wt = a.im + rat*rat*a.iI;
  if (b){ var rbt = rbx*ty - rby*tx; wt += b.im + rbt*rbt*b.iI; }
  var Jt = Math.min(ut / wt, (b ? MU_D : MU_WALL) * k.ln / dt);
  /* гасим относительное скольжение: a — вдоль него, b — против */
  kick(a, tx*Jt, ty*Jt, rax, ray);
  if (b) kick(b, -tx*Jt, -ty*Jt, rbx, rby);
}

function physics(dt){
  var gs = S.gems, i, it, g;
  for (i=0;i<gs.length;i++){
    g = gs[i];
    g.t += dt;
    if (g.pop < 1){ g.pop = Math.min(1, g.pop + dt/0.2); }
    g.sc = 0.6 + 0.4*g.pop;
    g.px = g.x; g.py = g.y; g.pa = g.angle;
    g.vy += GRAV*dt;
    g.vx *= 0.9985;
    g.spin *= 0.995;
    g.x += g.vx*dt; g.y += g.vy*dt;
    g.angle += g.spin*dt;
    pose(g);
  }
  findContacts(dt);
  for (it=0; it<4; it++){
    for (i=0;i<NC;i++){ var k = CONTACTS[i]; if (k.b) solvePair(k); else solveWall(k); }
  }
  for (i=0;i<gs.length;i++){
    g = gs[i];
    /* страховка: что бы ни случилось, центр фрукта остаётся в кувшине */
    if (g.y > RIM_Y){
      var hw = hwAt(g.y);
      if (g.x < CX - hw) g.x = CX - hw + g.r*0.5;
      if (g.x > CX + hw) g.x = CX + hw - g.r*0.5;
    }
    if (g.y > BOTTOM_Y) g.y = BOTTOM_Y - g.r;
    pose(g);
    /* скорость — из фактического сдвига за шаг */
    g.vx = (g.x - g.px)/dt; g.vy = (g.y - g.py)/dt; g.spin = (g.angle - g.pa)/dt;
    var v = Math.sqrt(g.vx*g.vx + g.vy*g.vy);
    if (v > VMAX){ g.vx *= VMAX/v; g.vy *= VMAX/v; }
  }
  for (i=0;i<NC;i++) bounceAndSlide(CONTACTS[i], dt);
  for (i=0;i<gs.length;i++){
    g = gs[i];
    if (g.spin > WMAX) g.spin = WMAX; else if (g.spin < -WMAX) g.spin = -WMAX;
    /* Реальная скорость — по фактическому сдвигу за шаг, сглаженная:
       по ней решаем, улёгся ли фрукт (переполнение, конец партии). */
    var mv = Math.sqrt((g.x - g.px)*(g.x - g.px) + (g.y - g.py)*(g.y - g.py)) / dt;
    g.rs += (mv - g.rs) * 0.08;
    /* улёгшийся фрукт не дрожит поворотом на месте */
    if (g.rs < 12) g.spin *= 0.9;
  }
  for (i=0;i<NC;i++){ CONTACTS[i].a = CONTACTS[i].b = null; }
  if (LV) levelPass();
  else { mergePass(); cratePass(); }
  var alive = [];
  for (i=0;i<S.gems.length;i++) if (!S.gems[i].dead) alive.push(S.gems[i]);
  S.gems = alive;
}
