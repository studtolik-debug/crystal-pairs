/* Заказ дня: один особый уровень в сутки, у всех в один день одинаковый.
   У каждого дня недели своя особенность. Заказов 28, по четыре на каждый день
   недели, и через четыре недели они идут по кругу. Какой сегодня — решает
   wallet.js, по дате телефона, без сети.

   Записаны так же, как уровни в levels.js, только без звёзд. Карамбола во вторник
   и перец в субботу приходят по очереди, как в первых уровнях острова: это их дни. drops считает
   tools/balance/balance.js --daily --write. */
"use strict";

/* понедельник … воскресенье. bg — фон, имя из BACKDROPS (drawing/scene.js) */
var DAY_THEMES = [
  { name: "Ледяной понедельник",   bg: "ice",     text: "Почти всё нужное уже в кувшине, но во льду" },
  { name: "Карамбольный вторник",  bg: "grove",   text: "Карамбола падает каждый четвёртый раз" },
  { name: "Среда одного коктейля", bg: "beach",   text: "Все гости просят одно и то же" },
  { name: "Четверг шейкера",       bg: "shaker",  text: "Рецепты из трёх фруктов, зато шейкеров много" },
  { name: "Пятничная вечеринка",   bg: "shaker",  text: "Простые коктейли, но гостей целая толпа" },
  { name: "Острая суббота",        bg: "terrace", text: "Тройной лёд, а против него — перец" },
  { name: "Воскресенье шефа",      bg: "bar",     text: "Самый трудный заказ недели" }
];

var DAILY = [
  /* ---- неделя 1 ---- */
  { pass:.75, pool:[0,2,2,1],   orders:[["citrus",3],["splash",3]], ice:[[3,-90,1],[4,-20,1],[3,50,1],[4,-60,1],[3,20,1],[2,95,1]], drops:21 },
  { pass:.75, pool:[0,3,2,1],   orders:[["kiss",2],["coral",2]], items:["star"], every:4, drops:21 },
  { pass:.75, pool:[0,3,3,1],   orders:[["splash",7]], drops:33 },
  { pass:.75, pool:[0,2,2,2],   orders:[["carnival",4]], items:["shaker"], every:5, drops:24 },
  { pass:.75, pool:[0,3,2,1],   orders:[["breeze",3],["lemonade",3],["splash",3]], drops:31 },
  { pass:.75, pool:[0,2,2,2],   orders:[["citrus",3],["coral",1]], items:["chili"], every:5, ice:[[4,-90,3],[3,-30,3],[4,30,3],[3,90,3]], drops:17 },
  { pass:.60, pool:[0,2,2,2], orders:[["storm",1],["flamingo",1],["citrus",2]], ice:[[4,-70,1],[4,70,1]], drops:26 },
  /* ---- неделя 2 ---- */
  { pass:.75, pool:[0,3,2,1],   orders:[["coral",3],["sunrise",1]], ice:[[4,-85,1],[4,0,1],[4,85,1],[2,-45,1],[2,45,1]], drops:18 },
  { pass:.75, pool:[0,2,2,1],   orders:[["flamingo",3]], items:["star"], every:4, drops:23 },
  { pass:.75, pool:[0,2,2,1],   orders:[["sunrise",5]], drops:30 },
  { pass:.75, pool:[0,2,2,2], orders:[["storm",2],["carnival",1]], items:["shaker"], every:5, drops:31 },
  { pass:.75, pool:[0,3,3,1],   orders:[["breeze",4],["coral",2],["sunrise",2]], drops:31 },
  { pass:.75, pool:[0,2,2,2],   orders:[["jungle",2],["citrus",1]], items:["chili"], every:5, ice:[[5,-60,3],[5,60,3],[4,0,3]], drops:20 },
  { pass:.59, pool:[0,2,2,2], orders:[["gold",1],["jungle",2]], items:["shaker"], every:16, drops:41 },
  /* ---- неделя 3 ---- */
  { pass:.75, pool:[0,2,2,2],   orders:[["jungle",2],["citrus",3]], ice:[[5,-55,1],[5,55,1],[3,0,1],[3,-100,1],[3,100,1]], drops:19 },
  { pass:.75, pool:[0,2,2,2],   orders:[["jungle",2],["kiss",2]], items:["star"], every:4, drops:28 },
  { pass:.75, pool:[0,2,2,2],   orders:[["citrus",6]], drops:38 },
  { pass:.75, pool:[0,2,2,2], orders:[["carnival",2],["sunset",2]], items:["shaker"], every:5, drops:34 },
  { pass:.75, pool:[0,3,1,2],   orders:[["lemonade",3],["citrus",2],["coral",2]], drops:30 },
  { pass:.75, pool:[0,2,2,2], orders:[["sunset",2],["lemonade",2]], items:["chili"], every:5, ice:[[5,-60,3],[4,0,3],[5,60,3],[4,-20,3]], drops:28 },
  { pass:.60, pool:[0,2,2,2], orders:[["sunset",3],["kiss",1]], drops:45 },
  /* ---- неделя 4 ---- */
  { pass:.75, pool:[0,2,3,1],   orders:[["flamingo",2],["splash",3],["sunrise",1]], ice:[[5,-55,1],[5,55,1],[3,0,1],[2,-100,1],[2,100,1],[3,-20,1]], drops:18 },
  { pass:.75, pool:[0,2,2,2],   orders:[["gold",1],["sunrise",2]], items:["star"], every:4, drops:18 },
  { pass:.75, pool:[0,3,1,2],   orders:[["coral",6]], drops:32 },
  { pass:.75, pool:[0,1,2,2], orders:[["storm",3]], items:["shaker"], every:5, drops:33 },
  { pass:.75, pool:[0,3,3,1],   orders:[["splash",3],["sunrise",2],["breeze",4]], drops:31 },
  { pass:.75, pool:[0,2,2,2], orders:[["storm",2],["splash",1]], items:["chili"], every:5, ice:[[5,-60,3],[4,10,3],[5,70,3],[3,-100,3]], drops:16 },
  { pass:.60, pool:[0,2,2,2], orders:[["gold",1],["storm",2]], items:["shaker"], every:21, ice:[[4,-90,3],[5,0,3],[4,90,3]], drops:28 }
];
