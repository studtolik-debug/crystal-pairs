/* Форма кувшина: стенки для физики и контуры для рисования.
   Считается один раз из PROFILE. */
"use strict";

var SIDE = [];                      /* сглаженный профиль: [y, hw] сверху вниз */
(function(){
  var P = PROFILE, n = P.length, STEPS = 6, i, k;
  function at(i){ return P[Math.max(0, Math.min(n-1, i))]; }
  function cr(a, b, c, d, t){
    var t2 = t*t, t3 = t2*t;
    return 0.5*((2*b) + (-a+c)*t + (2*a-5*b+4*c-d)*t2 + (-a+3*b-3*c+d)*t3);
  }
  for (i=0;i<n-1;i++){
    var p0 = at(i-1), p1 = at(i), p2 = at(i+1), p3 = at(i+2);
    for (k=0;k<STEPS;k++){
      var t = k/STEPS;
      var y = cr(p0[0],p1[0],p2[0],p3[0],t), hw = cr(p0[1],p1[1],p2[1],p3[1],t);
      SIDE.push([Math.min(BOTTOM_Y, y), hw]);
    }
  }
  SIDE.push(P[n-1].slice());
})();

/* полуширина на любой высоте — для страховки и для осколков */
var HWT = new Float32Array(BOTTOM_Y + 2);
(function(){
  var j = 0;
  for (var y=0; y<=BOTTOM_Y+1; y++){
    if (y <= RIM_Y){ HWT[y] = RIM_HW; continue; }
    while (j < SIDE.length-2 && SIDE[j+1][0] < y) j++;
    var a = SIDE[j], b = SIDE[j+1];
    var t = b[0] > a[0] ? (y - a[0])/(b[0] - a[0]) : 1;
    HWT[y] = a[1] + (b[1]-a[1])*Math.max(0, Math.min(1, t));
  }
})();
function hwAt(y){
  if (y <= RIM_Y) return RIM_HW;
  if (y >= BOTTOM_Y) return HWT[BOTTOM_Y];
  return HWT[y|0];
}

/* Стенки — ломаная: невидимая вертикаль над левым краем, левый бок вниз,
   дно, правый бок вверх, вертикаль над правым краем. Внутрь смотрит (dy,-dx). */
var SEGS = [];
var LOOP = [];                      /* замкнутый внутренний контур для рисования */
(function(){
  var pts = [[CX - RIM_HW, -600]], i;
  for (i=0;i<SIDE.length;i++){ pts.push([CX - SIDE[i][1], SIDE[i][0]]); LOOP.push([CX - SIDE[i][1], SIDE[i][0]]); }
  for (i=SIDE.length-1;i>=0;i--){ pts.push([CX + SIDE[i][1], SIDE[i][0]]); LOOP.push([CX + SIDE[i][1], SIDE[i][0]]); }
  pts.push([CX + RIM_HW, -600]);
  for (i=0;i<pts.length-1;i++){
    var a = pts[i], b = pts[i+1];
    var dx = b[0]-a[0], dy = b[1]-a[1], l2 = dx*dx + dy*dy;
    if (l2 < 0.01) continue;
    var len = Math.sqrt(l2);
    SEGS.push({ ax:a[0], ay:a[1], dx:dx, dy:dy, l2:l2, nx:dy/len, ny:-dx/len,
      x0:Math.min(a[0],b[0]), x1:Math.max(a[0],b[0]), y0:Math.min(a[1],b[1]), y1:Math.max(a[1],b[1]) });
  }
})();

/* наружный контур стекла: внутренний, сдвинутый по нормали наружу */
var OUTER = [];
(function(){
  var n = LOOP.length;
  for (var i=0;i<n;i++){
    var p = LOOP[Math.max(0,i-1)], q = LOOP[Math.min(n-1,i+1)];
    var tx = q[0]-p[0], ty = q[1]-p[1], l = Math.sqrt(tx*tx+ty*ty) || 1;
    var t = LOOP[i][1] > BOTTOM_Y - 10 ? GLASS_T + 4 : GLASS_T;
    OUTER.push([LOOP[i][0] - ty/l*t, LOOP[i][1] + tx/l*t]);
  }
})();
