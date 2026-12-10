/* Офлайн-кэш: после первой загрузки игра работает без сети.
   Версию бампать при изменении файлов, иначе телефон отдаст старую копию. */
const CACHE = "fruitjug-v28";
/* Все файлы игры. По этому же списку tools/build/build-www.js собирает www/. */
const ASSETS = [
  "./",
  "./index.html",
  "./journey/levels.js",
  "./journey/daily.js",
  "./journey/wallet.js",
  "./journey/rules.js",
  "./journey/art.js",
  "./journey/ui.js",
  "./journey/map.js",
  "./journey/van.js",
  "./game/constants.js",
  "./game/fruits.js",
  "./game/jug.js",
  "./game/sound.js",
  "./game/storage.js",
  "./game/state.js",
  "./game/drop.js",
  "./game/physics.js",
  "./game/merge.js",
  "./game/loop.js",
  "./game/splash.js",
  "./game/start.js",
  "./game/input.js",
  "./game/offline.js",
  "./drawing/page.css",
  "./drawing/fonts.js",
  "./drawing/canvas.js",
  "./drawing/brush.js",
  "./drawing/pictures.js",
  "./drawing/fruit-art.js",
  "./drawing/fruit-sprites.js",
  "./drawing/bar-art.js",
  "./drawing/jug-art.js",
  "./drawing/lights.js",
  "./drawing/scene.js",
  "./drawing/aim.js",
  "./drawing/cocktail.js",
  "./drawing/effects.js",
  "./drawing/layout.js",
  "./drawing/hud.js",
  "./drawing/title-sign.js",
  "./drawing/panels.js",
  "./drawing/records.js",
  "./drawing/results.js",
  "./manifest.webmanifest",
  "./images/icons/icon-192.png",
  "./images/icons/icon-512.png",
  "./images/icons/icon-maskable-512.png",
  "./images/fruits/cherry.png",
  "./images/fruits/strawberry.png",
  "./images/fruits/lime.png",
  "./images/fruits/orange.png",
  "./images/fruits/dragon.png",
  "./images/fruits/pineapple.png",
  "./images/fruits/watermelon.png",
  "./images/backgrounds/sunset-bar.jpg",
  "./images/backgrounds/beach-bar.webp",
  "./images/backgrounds/ice-cove.webp",
  "./images/backgrounds/carambola-grove.webp",
  "./images/backgrounds/shaker-bar.webp",
  "./images/backgrounds/sunset-terrace.webp",
  "./images/backgrounds/island-map.webp",
  "./images/backgrounds/splash.webp",
  "./images/van/van-up.webp",
  "./images/van/van-up-right.webp",
  "./images/van/van-right.webp",
  "./images/van/van-down-right.webp",
  "./images/van/van-down.webp",
  "./images/jug/jug-back.png",
  "./images/jug/jug-front.png",
  "./fonts/stick.woff2",
  "./fonts/stick-ofl.txt",
  "./fonts/pangolin.woff2",
  "./fonts/pangolin-ofl.txt",
  "./images/interface/star.png",
  "./images/interface/star-empty.png",
  "./images/interface/heart.png",
  "./images/interface/heart-empty.png",
  "./images/interface/coin.png",
  "./images/interface/check.png",
  "./images/interface/lock.png",
  "./images/interface/sign.png",
  "./images/interface/button-main.png",
  "./images/interface/button.png",
  "./images/interface/button-round.png",
  "./images/interface/tile-open.png",
  "./images/interface/tile-current.png",
  "./images/interface/tile-locked.png",
  "./images/interface/bamboo-frame.png",
  "./images/interface/plate.png",
  "./images/interface/chest.png",
  "./images/interface/chest-open.png",
  "./images/interface/close.png",
  "./images/interface/back.png",
  "./images/interface/book.png",
  "./images/interface/trophy.png",
  "./images/interface/pause.png",
  "./images/interface/sound-on.png",
  "./images/interface/sound-off.png",
  "./images/dropper/rail.png",
  "./images/dropper/clothespin.png",
  "./images/items/crate.png",
  "./images/items/carambola.png",
  "./images/items/shaker.png",
  "./images/items/chili.png",
  "./images/cocktails/rainbow.png",
  "./images/cocktails/breeze.png",
  "./images/cocktails/lemonade.png",
  "./images/cocktails/splash.png",
  "./images/cocktails/coral.png",
  "./images/cocktails/sunrise.png",
  "./images/cocktails/citrus.png",
  "./images/cocktails/carnival.png",
  "./images/cocktails/kiss.png",
  "./images/cocktails/flamingo.png",
  "./images/cocktails/jungle.png",
  "./images/cocktails/sunset.png",
  "./images/cocktails/storm.png",
  "./images/cocktails/gold.png",
  "./images/cocktails/crown.png",
  "./images/ice/cube.png"
];

/* reload — брать файлы с сервера, а не из памяти браузера: там могла остаться
   прежняя версия, и новая игра собралась бы вперемешку со старой. */
self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS.map(f => new Request(f, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request).then(hit => {
      if (hit) return hit;
      return fetch(e.request).then(resp => {
        const copy = resp.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
        return resp;
      }).catch(() => caches.match("./index.html"));
    })
  );
});
