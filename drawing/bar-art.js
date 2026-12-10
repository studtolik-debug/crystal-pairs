/* Тропический бар, нарисованный кодом: виден, пока не загрузилась картинка фона. */
"use strict";

var HORIZON = 432, SUN = { x: 322, y: HORIZON, r: 64 };
var COUNTER_Y = 702;

function bambooV(x, w, y0, y1){
  var g = ctx.createLinearGradient(x, 0, x+w, 0);
  g.addColorStop(0,"#6b4a1a"); g.addColorStop(0.35,"#d9b56a"); g.addColorStop(0.7,"#a47a34"); g.addColorStop(1,"#5a3d14");
  ctx.fillStyle = g; ctx.fillRect(x, y0, w, y1-y0);
  for (var y = y0 + 40; y < y1; y += 66){
    ctx.fillStyle = "rgba(60,36,10,.75)"; ctx.fillRect(x, y, w, 3);
    ctx.fillStyle = "rgba(255,230,160,.35)"; ctx.fillRect(x, y+3, w, 1.5);
  }
}
function bambooH(x0, x1, y, h){
  var g = ctx.createLinearGradient(0, y, 0, y+h);
  g.addColorStop(0,"#6b4a1a"); g.addColorStop(0.35,"#e0bd72"); g.addColorStop(0.75,"#a47a34"); g.addColorStop(1,"#5a3d14");
  ctx.fillStyle = g; roundRect(x0, y, x1-x0, h, h/2); ctx.fill();
  for (var x = x0 + 50; x < x1 - 20; x += 84){
    ctx.fillStyle = "rgba(60,36,10,.7)"; ctx.fillRect(x, y, 2.5, h);
  }
}
/* лист пальмы: дугой вверх-наружу, кончик свисает, листочки обвисают вниз */
function frond(x, y, ang, len){
  var ex = x + Math.cos(ang)*len, ey = y + Math.sin(ang)*len*0.6 + len*0.45;
  var cx = x + Math.cos(ang)*len*0.55, cy = y + Math.sin(ang)*len*0.7 - len*0.3;
  ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(cx, cy, ex, ey); ctx.stroke();
  ctx.lineWidth = 2.4; ctx.lineCap = "round";
  for (var i=2;i<=30;i++){
    var t = i/31, u = 1 - t;
    var px = u*u*x + 2*u*t*cx + t*t*ex, py = u*u*y + 2*u*t*cy + t*t*ey;
    var tx = 2*u*(cx-x) + 2*t*(ex-cx), ty = 2*u*(cy-y) + 2*t*(ey-cy), tl = Math.sqrt(tx*tx+ty*ty) || 1;
    tx /= tl; ty /= tl;
    var L = len*0.34*Math.pow(Math.sin(Math.PI*t), 0.7)*(1 - t*0.3);
    for (var s=-1;s<=1;s+=2){
      var dx = -ty*s*0.55 + tx*0.25, dy = tx*s*0.55 + ty*0.25 + 0.9, dl = Math.sqrt(dx*dx+dy*dy);
      ctx.beginPath(); ctx.moveTo(px, py);
      ctx.lineTo(px + dx/dl*L, py + dy/dl*L);
      ctx.stroke();
    }
  }
  ctx.lineCap = "butt";
}
function palm(bx, by, tx, ty, lean){
  ctx.fillStyle = ctx.strokeStyle = "#260f2c";
  var cx = (bx+tx)/2 + lean, cy = (by+ty)/2, i, N = 40, L = [], R = [];
  /* ствол — сплошной сужающийся силуэт с кольцами */
  for (i=0;i<=N;i++){
    var t = i/N, u = 1-t;
    var x = u*u*bx + 2*u*t*cx + t*t*tx, y = u*u*by + 2*u*t*cy + t*t*ty;
    var dx = 2*u*(cx-bx) + 2*t*(tx-cx), dy = 2*u*(cy-by) + 2*t*(ty-cy), dl = Math.sqrt(dx*dx+dy*dy) || 1;
    var w = 10 - t*5 + ((i % 3) === 0 ? 1.2 : 0);
    L.push([x - dy/dl*w, y + dx/dl*w]); R.push([x + dy/dl*w, y - dx/dl*w]);
  }
  ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]);
  for (i=1;i<=N;i++) ctx.lineTo(L[i][0], L[i][1]);
  for (i=N;i>=0;i--) ctx.lineTo(R[i][0], R[i][1]);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(120,60,90,.35)"; ctx.lineWidth = 1;
  for (i=2;i<N;i+=2){ ctx.beginPath(); ctx.moveTo(L[i][0], L[i][1]); ctx.lineTo(R[i][0], R[i][1]); ctx.stroke(); }
  ctx.strokeStyle = "#260f2c";
  /* [угол, длина]: короткие листья вверх, длинные — в стороны и вниз */
  var A = [[-2.85,100],[-2.4,92],[-1.95,58],[-1.2,58],[-0.75,96],[-0.3,104],[0.3,80],[2.85,78]];
  for (var k=0;k<A.length;k++) frond(tx, ty, A[k][0], A[k][1]);
  ctx.beginPath(); ctx.arc(tx-6, ty+6, 7, 0, 6.283); ctx.arc(tx+5, ty+8, 6.5, 0, 6.283); ctx.fill();
}

function drawBarRaw(){
  var i, g;
  /* закатное небо */
  g = ctx.createLinearGradient(0, 40, 0, HORIZON);
  g.addColorStop(0, "#3b1657"); g.addColorStop(0.38, "#a33574");
  g.addColorStop(0.72, "#ff6a55"); g.addColorStop(1, "#ffbd62");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, HORIZON);
  /* перистые облака */
  ctx.fillStyle = "rgba(255,170,160,.22)";
  var CL = [[90,250,90,6],[150,268,60,4],[380,214,110,7],[330,300,80,5],[60,350,70,4],[420,360,60,4]];
  for (i=0;i<CL.length;i++){ ctx.beginPath(); ctx.ellipse(CL[i][0], CL[i][1], CL[i][2], CL[i][3], 0, 0, 6.283); ctx.fill(); }
  /* солнце, наполовину ушедшее за горизонт */
  g = ctx.createRadialGradient(SUN.x, SUN.y, SUN.r*0.6, SUN.x, SUN.y, SUN.r*3.2);
  g.addColorStop(0, "rgba(255,220,140,.55)"); g.addColorStop(1, "rgba(255,160,90,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, HORIZON);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, HORIZON); ctx.clip();
  g = ctx.createLinearGradient(0, SUN.y - SUN.r, 0, SUN.y);
  g.addColorStop(0, "#fff4b8"); g.addColorStop(1, "#ffa24a");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(SUN.x, SUN.y, SUN.r, 0, 6.283); ctx.fill();
  ctx.fillStyle = "rgba(255,110,90,.35)";
  for (i=0;i<4;i++) ctx.fillRect(SUN.x - SUN.r, SUN.y - 10 - i*11, SUN.r*2, 2.5 + i*0.4);
  ctx.restore();
  /* далёкий остров */
  ctx.fillStyle = "#4a1f4d";
  ctx.beginPath(); ctx.moveTo(30, HORIZON); ctx.quadraticCurveTo(80, HORIZON-26, 150, HORIZON-8); ctx.quadraticCurveTo(175, HORIZON-4, 190, HORIZON); ctx.fill();
  /* море */
  g = ctx.createLinearGradient(0, HORIZON, 0, COUNTER_Y);
  g.addColorStop(0, "#d0705a"); g.addColorStop(0.08, "#3d6f8e"); g.addColorStop(0.5, "#17405e"); g.addColorStop(1, "#0b2238");
  ctx.fillStyle = g; ctx.fillRect(0, HORIZON, W, COUNTER_Y - HORIZON);
  ctx.strokeStyle = "rgba(255,255,255,.06)"; ctx.lineWidth = 1;
  for (var y = HORIZON + 8; y < COUNTER_Y; y += 9 + (y-HORIZON)*0.06){
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  /* солнечная дорожка */
  for (i=0;i<40;i++){
    var dd = i/40, yy = HORIZON + 4 + dd*dd*260, ww = 20 + dd*120;
    ctx.fillStyle = "rgba(255,200,120," + (0.32*(1-dd)) + ")";
    ctx.fillRect(SUN.x - ww/2 + (Math.random()-0.5)*ww*0.5, yy, ww*(0.2+Math.random()*0.5), 1.6 + dd*2);
  }
  /* пальмы */
  palm(24, COUNTER_Y, 74, 236, 34);
  palm(474, COUNTER_Y, 424, 300, -30);

  /* бамбуковые стойки и перекладина для прищепки */
  bambooV(0, 16, 0, COUNTER_Y);
  bambooV(W-16, 16, 0, COUNTER_Y);
  drawRail();

  /* соломенная крыша */
  ctx.fillStyle = "#5c3a15"; ctx.fillRect(0, 0, W, 50);
  var straw = ["#c99a4b","#a87a32","#e2bd72","#8a5f22","#d6aa58"];
  for (i=0;i<620;i++){
    var sx = Math.random()*W, sy = Math.random()*44;
    ctx.strokeStyle = straw[i % straw.length]; ctx.lineWidth = 1 + Math.random()*1.2;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (Math.random()-0.5)*6, sy + 8 + Math.random()*16); ctx.stroke();
  }
  for (var fx = -2; fx < W + 4; fx += 3){
    var fl = 12 + Math.random()*15 + Math.sin(fx*0.045)*4;
    ctx.strokeStyle = straw[(Math.random()*straw.length)|0]; ctx.lineWidth = 2 + Math.random()*1.4;
    ctx.beginPath(); ctx.moveTo(fx, 40); ctx.lineTo(fx + (Math.random()-0.5)*5, 40 + fl); ctx.stroke();
  }
  g = ctx.createLinearGradient(0, 0, 0, 30);
  g.addColorStop(0, "rgba(30,14,4,.55)"); g.addColorStop(1, "rgba(30,14,4,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 30);
  /* провод гирлянды */
  ctx.strokeStyle = "rgba(30,16,8,.85)"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(18, 52); ctx.quadraticCurveTo(240, 80, 462, 52); ctx.stroke();

  /* барная стойка */
  g = ctx.createLinearGradient(0, COUNTER_Y, 0, COUNTER_Y + 22);
  g.addColorStop(0, "#c98a48"); g.addColorStop(0.6, "#9a6230"); g.addColorStop(1, "#6a3d18");
  ctx.fillStyle = g; ctx.fillRect(0, COUNTER_Y, W, 22);
  ctx.fillStyle = "rgba(255,230,180,.35)"; ctx.fillRect(0, COUNTER_Y, W, 1.5);
  ctx.fillStyle = "#3a1f0b"; ctx.fillRect(0, COUNTER_Y + 22, W, H - COUNTER_Y - 22);
  for (var bx = -6; bx < W; bx += 26){
    g = ctx.createLinearGradient(bx, 0, bx + 22, 0);
    g.addColorStop(0,"#5a3a14"); g.addColorStop(0.4,"#b48a48"); g.addColorStop(1,"#5e3e16");
    ctx.fillStyle = g; ctx.fillRect(bx, COUNTER_Y + 24, 22, H - COUNTER_Y - 24);
    ctx.fillStyle = "rgba(50,28,8,.7)";
    ctx.fillRect(bx, COUNTER_Y + 50 + (bx % 3)*6, 22, 3);
  }
  g = ctx.createLinearGradient(0, COUNTER_Y + 22, 0, COUNTER_Y + 40);
  g.addColorStop(0, "rgba(0,0,0,.55)"); g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g; ctx.fillRect(0, COUNTER_Y + 22, W, 18);
  /* тень кувшина на стойке */
  g = ctx.createRadialGradient(CX, COUNTER_Y + 10, 10, CX, COUNTER_Y + 10, 190);
  g.addColorStop(0, "rgba(0,0,0,.45)"); g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.save(); ctx.translate(CX, COUNTER_Y + 10); ctx.scale(1, 0.08);
  ctx.beginPath(); ctx.arc(0, 0, 190, 0, 6.283); ctx.fill(); ctx.restore();
}

/* перекладина с двумя верёвками до крыши */
var RAIL_X0 = 54, RAIL_X1 = 414;
/* на картинке перекладины: середина бамбука от её верха и стойки, к которым
   привязаны верёвки, — в долях высоты и ширины */
var RAIL_ART = { mid: 0.375, posts: [0.085, 0.915] };
function drawRail(){
  ctx.strokeStyle = "rgba(200,160,100,.8)"; ctx.lineWidth = 1.5;
  var im = PIC.rail;
  if (im){
    var w = RAIL_X1 - RAIL_X0, h = w*im.height/im.width, top = RAIL_Y - h*RAIL_ART.mid;
    ctx.beginPath();
    for (var i=0; i<2; i++){
      var px = RAIL_X0 + w*RAIL_ART.posts[i];
      ctx.moveTo(px, 50); ctx.lineTo(px, top + 3);
    }
    ctx.stroke();
    drawPic("rail", (RAIL_X0 + RAIL_X1)/2, top + h/2, w);
    return;
  }
  ctx.beginPath(); ctx.moveTo(66, 50); ctx.lineTo(66, RAIL_Y+2); ctx.moveTo(402, 50); ctx.lineTo(402, RAIL_Y+2); ctx.stroke();
  bambooH(RAIL_X0, RAIL_X1, RAIL_Y - 5, 10);
}
