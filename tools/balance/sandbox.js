// Запускает index.html без браузера: физика, формы и кувшин — ровно те, что в
// игре, рисование и звук заглушены. Поверх ставятся правила уровней.
//
// Всё собирается в одну функцию, а не в vm-контекст: там каждое обращение к
// глобальной переменной идёт через перехватчик, и физика медленнее раз в сто.
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", "..");

function rng(seed) {                     // mulberry32 — чтобы прогон можно было повторить
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// что из игры нужно снаружи
const OUT = ["physics", "fire", "makeFruit", "pose", "gapBetween", "topOf", "landingY", "dropX", "reset",
  "levelStart", "levelCheck", "levelCanDrop", "mixCost", "FRUITS", "SHAPES", "LEVELS", "DAILY", "RECIPES", "CX", "NECK_HW", "BOTTOM_Y",
  "DANGER_Y", "ICE_REACH", "IT_STAR", "IT_SHAKER", "IT_CHILI", "CHILI_REACH"];

module.exports = function sandbox() {
  const blank = () => new Proxy(function () {}, {
    get: (t, k) => k === Symbol.toPrimitive ? () => 0 : blank(), set: () => true, apply: () => blank()
  });
  const canvas = () => ({ width: 0, height: 0, className: "", style: {}, getContext: blank,
    addEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 480, height: 800 }) });
  const env = {
    performance: { now: () => 0 }, setTimeout() {}, requestAnimationFrame() {},
    document: { getElementById: id => id === "game" ? canvas() : null, createElement: canvas, addEventListener() {} },
    navigator: {}, location: { protocol: "file:" }, Image: function () {}, getComputedStyle: () => ({}),
    localStorage: { getItem: () => null, setItem() { throw 0; }, removeItem() {} },
    window: { innerWidth: 480, innerHeight: 800, addEventListener() {} }
  };
  const read = f => fs.readFileSync(path.join(ROOT, f), "utf8").replace(/\r/g, "");
  const game = [...read("index.html").matchAll(/<script>([\s\S]*?)<\/script>/g)].pop()[1];
  const src = ["levels", "daily", "wallet", "rules", "art", "ui"].map(f => read("journey/" + f + ".js")).join("\n") + "\n" + game + `
    shatter = burst = pop = ring = clink = sfxDrop = sfxShatter = sfxMelon = function(){};
    return { ${OUT.join(", ")}, get S(){ return S; }, get LV(){ return LV; } };`;
  const G = new Function(...Object.keys(env), src)(...Object.values(env));
  G.seed = s => { Math.random = rng(s); };
  return G;
};
