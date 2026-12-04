/* Фрукты: размеры, цвета, очки, картинки и формы тел. */
"use strict";

/* c — цвет стекла, d — тёмный край, l — светлая сердцевина.
   Размеры уменьшены на 6% под кувшин с картинки: он вмещает на 10% меньше
   прежнего, и с прежними фруктами переполнялся заметно раньше. */
var FRUITS = [
  { name:"Ящик",     r:30,   c:[255,200,90],  d:[120,70,20],  l:[255,240,190], crate:true },
  { name:"Вишня",    r:21.5, c:[236,28,64],   d:[110,0,28],   l:[255,170,190] },
  { name:"Клубника", r:28,   c:[255,58,78],   d:[140,10,30],  l:[255,195,205] },
  { name:"Лайм",     r:35.5, c:[140,226,60],  d:[38,108,18],  l:[225,255,185] },
  { name:"Апельсин", r:45,   c:[255,150,30],  d:[168,66,0],   l:[255,228,165] },
  { name:"Драгонфрукт", r:54.5, c:[255,62,150], d:[150,0,80], l:[255,200,232] },
  { name:"Ананас",   r:66.5, c:[255,192,58],  d:[150,92,8],   l:[255,242,195] },
  { name:"Арбуз",    r:83.5, c:[72,192,82],   d:[14,78,28],   l:[205,255,205] }
];
var TOP = 7;                        /* арбуз — самый крупный; два арбуза разбиваются насовсем */
var SCORES = [0, 0, 10, 25, 60, 140, 320, 1500];
var JACKPOT = 3000;
var POOL   = [1,1,1,2,2,3,3,4];     /* сверху падают только первые 4 */

/* Картинки фруктов и границы их тел.
   Всё в пикселях исходной картинки (ow x oh); файлы в images/fruits/ — её уменьшенные
   копии, пропорции те же. Тело: эллипсы ["e", cx, cy, a, b, поворот°] и круги
   ["c", cx, cy, r], обведённые по маске прозрачности. Хвостики, листья и
   кончики кроны в тело не входят — они не толкаются.
   unit — сколько пикселей картинки соответствует FRUITS[t].r: площадь тела
   остаётся прежней, баланс не плывёт. */
var ART = [
  null,
  { src:"images/fruits/cherry.png",     ow:1275, oh:1632, unit:564, hook:[960,18], body:[["e",587,1085,590,540,0]] },
  { src:"images/fruits/strawberry.png", ow:1302, oh:1635, unit:580, hook:[978,18], body:[["c",631,920,560],["c",610,1230,400],["c",560,1450,190]] },
  { src:"images/fruits/lime.png",       ow:1538, oh:1719, unit:721, hook:[1218,18], body:[["e",714,995,735,707,-76.8]] },
  { src:"images/fruits/orange.png",     ow:1539, oh:1722, unit:727, hook:[1218,18], body:[["e",723,999,734,721,-85]] },
  { src:"images/fruits/dragon.png",     ow:1323, oh:1709, unit:613, hook:[1143,18], body:[["e",669,988,714,527,-65.5]] },
  { src:"images/fruits/pineapple.png",  ow:943,  oh:1803, unit:457, hook:[464,20], body:[["e",454,1330,444,470,0],["c",455,640,230]] },
  { src:"images/fruits/watermelon.png", ow:1521, oh:1712, unit:747, hook:[1250,16], body:[["e",757,977,763,732,9.4]] }
];

/* Эллипс -> цепочка кругов вдоль большой оси. Радиус каждого — вписанный
   в эллипс в этой точке, крайние касаются вершин, так что цепочка повторяет
   овал почти без зазоров. Почти круглый эллипс — один круг той же площади. */
function ellipseCircles(cx, cy, a, b, deg, out){
  if (a < b){ var t = a; a = b; b = t; deg += 90; }
  if (a/b < 1.06){ out.push([cx, cy, Math.sqrt(a*b)]); return; }
  var th = deg*Math.PI/180, ux = Math.cos(th), uy = Math.sin(th);
  var n = a/b < 1.2 ? 3 : 5, c2 = a*a - b*b, tmax = c2/a;
  for (var i=0;i<n;i++){
    var s = -tmax + 2*tmax*i/(n-1);
    out.push([cx + ux*s, cy + uy*s, b*Math.sqrt(Math.max(0, 1 - s*s/c2))]);
  }
}

/* SHAPES[t]: круги тела в игровых единицах относительно центра масс,
   момент инерции на единицу массы и габариты в покое (угол 0). */
var SHAPES = [];
(function(){
  for (var t=0;t<FRUITS.length;t++){
    var art = ART[t], r = FRUITS[t].r, cs = [], i;
    if (!art) cs.push([0, 0, r]);
    else {
      var px = [], k = r/art.unit;
      for (i=0;i<art.body.length;i++){
        var p = art.body[i];
        if (p[0] === "c") px.push([p[1], p[2], p[3]]);
        else ellipseCircles(p[1], p[2], p[3], p[4], p[5], px);
      }
      for (i=0;i<px.length;i++) cs.push([px[i][0]*k, px[i][1]*k, px[i][2]*k]);
    }
    /* центр масс — среднее центров с весом по площади круга */
    var sw = 0, mx = 0, my = 0;
    for (i=0;i<cs.length;i++){ var w = cs[i][2]*cs[i][2]; sw += w; mx += cs[i][0]*w; my += cs[i][1]*w; }
    mx /= sw; my /= sw;
    var R = 0, k2 = 0, top = 0, bot = 0, hw = 0;
    for (i=0;i<cs.length;i++){
      var c = cs[i]; c[0] -= mx; c[1] -= my;
      var d = Math.sqrt(c[0]*c[0] + c[1]*c[1]);
      R = Math.max(R, d + c[2]);
      k2 += c[2]*c[2] * (c[2]*c[2]/2 + d*d);
      top = Math.max(top, c[2] - c[1]); bot = Math.max(bot, c[1] + c[2]); hw = Math.max(hw, Math.abs(c[0]) + c[2]);
    }
    SHAPES[t] = { c: cs, R: R, k2: k2/sw, top: top, bot: bot, hw: hw,
                  /* где центр масс на картинке — в игровых единицах от её левого верхнего угла */
                  ix: art ? mx : 0, iy: art ? my : 0,
                  iw: art ? art.ow*r/art.unit : 0, ih: art ? art.oh*r/art.unit : 0,
                  /* кончик хвостика — за него фрукт висит на нитке */
                  hx: art ? art.hook[0]*r/art.unit - mx : 0, hy: art ? art.hook[1]*r/art.unit - my : -r };
  }
})();
