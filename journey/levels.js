/* Рецепты и уровни «Путешествия». Ступени фруктов: 1 вишня, 2 клубника, 3 лайм,
   4 апельсин, 5 драгонфрукт, 6 ананас, 7 арбуз. Фрукт ступени t стоит 2^(t-1)
   вишен — на этой цене держится весь расчёт сложности.

   Названия нарочно без алкоголя: так у игры остаётся детский возрастной рейтинг. */
"use strict";

/* tint — цвет напитка в бокале: сверху и снизу */
var RECIPES = {
  breeze:   { name: "Розовый бриз",        mix: [1,2], tint: ["#ffd0e2","#ff6f9f"] },
  lemonade: { name: "Вишнёвый лимонад",    mix: [1,3], tint: ["#ffe58a","#f0304f"] },
  splash:   { name: "Лаймовый всплеск",    mix: [2,3], tint: ["#e6ff9a","#63c23a"] },
  coral:    { name: "Коралловый риф",      mix: [1,4], tint: ["#ffb37a","#ff4d5e"] },
  sunrise:  { name: "Рассвет на пляже",    mix: [2,4], tint: ["#ffd65a","#ff5a3c"] },
  citrus:   { name: "Цитрусовый прилив",   mix: [3,4], tint: ["#fff07a","#ff9a1f"] },
  carnival: { name: "Фруктовый карнавал",  mix: [2,3,4], tint: ["#b8f06a","#ff4f7d"] },
  kiss:     { name: "Поцелуй дракона",     mix: [1,5], tint: ["#ff9ad0","#b3124f"] },
  flamingo: { name: "Фламинго",            mix: [2,5], tint: ["#ffc2dc","#ff3d9a"] },
  jungle:   { name: "Тайна джунглей",      mix: [3,5], tint: ["#c8f57a","#d6338f"] },
  sunset:   { name: "Огненный закат",      mix: [4,5], tint: ["#ffb83d","#d42a7c"] },
  storm:    { name: "Тропический ливень",  mix: [3,4,5], tint: ["#8fe8d0","#7a4fd0"] },
  gold:     { name: "Солнечный пляж",        mix: [3,6], tint: ["#fff3a0","#ffc02e"] },
  crown:    { name: "Корона острова",      mix: [4,6], tint: ["#ffe45c","#f07a12"] }
};

/* Остановки острова: по 5 уровней на каждой */
var STOPS = ["Пляжный бар", "Ледяная бухта", "Роща карамболы", "Бар «Шейкер»", "Терраса заката"];
var STOP_LEN = 5;

/* pool   — мешок: сколько фруктов каждой ступени в одном мешке, [—, вишня, клубника, ...]
   orders — заказы: [рецепт, сколько]
            С 6-го уровня самый крупный фрукт заказа сверху не падает: его надо
            вырастить. Иначе коктейль собирается сам, одним удачным броском.
            За этим следит tools/balance.js.
   ice    — замороженные фрукты на старте: [ступень, сдвиг от оси кувшина, слоёв льда]
   items  — супер-предметы по очереди, один на каждый every-й бросок
   pass   — какая доля попыток среднего игрока должна удаваться (цель для расчёта)
   drops, stars — считает tools/balance/balance.js --write: запас бросков и пороги
            «потрачено не больше» для трёх и двух звёзд */
var LEVELS = [
  /* ---- Пляжный бар: слияния и первые рецепты ---- */
  { pass:.98, pool:[0,2,1],     orders:[["breeze",3]], drops:19, stars:[8,11] },
  { pass:.97, pool:[0,2,1],     orders:[["breeze",2],["lemonade",2]], drops:17, stars:[12,14] },
  { pass:.95, pool:[0,2,2],     orders:[["lemonade",2],["splash",2]], drops:21, stars:[15,16] },
  { pass:.92, pool:[0,2,2,1],   orders:[["splash",2],["coral",2]], drops:23, stars:[16,18] },
  { pass:.82, pool:[0,2,2,1],   orders:[["coral",2],["sunrise",2],["lemonade",2]], drops:28, stars:[25,26] },
  /* ---- Ледяная бухта: замороженные фрукты ---- */
  { pass:.92, pool:[0,2,3], orders:[["splash",3],["sunrise",2]], ice:[[3,-50,1],[3,50,1]], drops:24, stars:[20,21] },
  { pass:.88, pool:[0,2,2,1], orders:[["sunrise",3],["coral",3]], ice:[[4,0,1],[2,-80,1],[2,80,1]], drops:33, stars:[24,26] },
  { pass:.82, pool:[0,3,2,2], orders:[["citrus",4],["coral",3]], ice:[[4,-60,1],[4,60,1],[1,0,1]], drops:36, stars:[29,30] },
  { pass:.78, pool:[0,3,2,2], orders:[["citrus",3],["sunrise",3],["coral",2]], ice:[[3,-90,1],[3,-25,1],[3,40,1],[3,100,1]], drops:40, stars:[33,34] },
  { pass:.68, pool:[0,2,2,2], orders:[["citrus",6],["sunrise",2]], ice:[[4,0,1],[3,-85,1],[3,85,1],[2,-45,1],[2,45,1]], drops:37, stars:[32,33] },
  /* ---- Роща карамболы: первый супер-предмет ---- */
  { pass:.92, pool:[0,2,2,2], orders:[["kiss",2],["citrus",3]], items:["star"], every:6, drops:38, stars:[24,27] },
  { pass:.85, pool:[0,2,3,2], orders:[["flamingo",3],["sunrise",3]], items:["star"], every:8, drops:43, stars:[29,31] },
  { pass:.80, pool:[0,2,3,2], orders:[["flamingo",3],["coral",3],["citrus",2]], items:["star"], every:9, ice:[[4,-60,1],[4,60,1]], drops:42, stars:[32,34] },
  { pass:.75, pool:[0,2,2,2], orders:[["jungle",2],["citrus",3],["coral",3]], items:["star"], every:10, ice:[[3,-70,1],[5,10,1]], drops:38, stars:[32,35] },
  { pass:.48, pool:[0,2,2,2], orders:[["jungle",2],["kiss",2],["sunrise",4]], items:["star"], every:10, ice:[[4,-90,1],[2,-20,1],[4,50,1]], drops:37, stars:[35,36] },
  /* ---- Бар «Шейкер»: шейкер и рецепты из трёх фруктов ---- */
  { pass:.68, pool:[0,2,3,2], orders:[["carnival",5]], items:["shaker"], every:7, drops:38, stars:[31,32] },
  { pass:.50, pool:[0,2,2,2], orders:[["carnival",3],["jungle",3]], items:["shaker"], every:9, ice:[[3,-80,1],[2,0,1],[3,80,1]], drops:43, stars:[40,41] },
  { pass:.50, pool:[0,2,2,2], orders:[["sunset",3],["carnival",3]], items:["shaker","star"], every:9, ice:[[4,-60,1],[4,60,1]], drops:42, stars:[38,40] },
  { pass:.50, pool:[0,2,2,2], orders:[["sunset",2],["jungle",2],["flamingo",2]], items:["shaker","star"], every:10, ice:[[5,-50,1],[3,50,1],[1,100,1]], drops:44, stars:[39,42] },
  { pass:.48, pool:[0,2,2,2], orders:[["carnival",3],["storm",2],["kiss",2]], items:["shaker","star"], every:9, ice:[[4,-95,1],[3,-10,1],[4,75,1]], drops:45, stars:[42,44] },
  /* ---- Терраса заката: двойной лёд, перец и всё вместе ---- */
  { pass:.62, pool:[0,2,2,2], orders:[["citrus",4],["jungle",2]], items:["chili"], every:6, ice:[[3,-90,2],[4,-20,2],[3,60,2]], drops:35, stars:[32,33] },
  { pass:.45, pool:[0,2,2,2], orders:[["storm",3],["coral",3]], items:["chili","star"], every:9, ice:[[4,-80,2],[5,10,2],[2,90,2]], drops:43, stars:[34,39] },
  { pass:.42, pool:[0,2,2,2], orders:[["gold",2],["carnival",4]], items:["shaker","star"], every:9, ice:[[5,-60,1],[5,60,1]], drops:36, stars:[33,34] },
  { pass:.43, pool:[0,2,3,2], orders:[["gold",1],["storm",2],["flamingo",2]], items:["chili","shaker","star"], every:8, ice:[[4,-100,2],[5,-15,1],[4,80,2]], drops:41, stars:[39,40] },
  { pass:.35, pool:[0,2,2,2], orders:[["gold",3],["carnival",3]], items:["star","shaker","chili"], every:8, ice:[[5,-70,2],[4,0,2],[5,70,2]], drops:41, stars:[37,40] }
];
