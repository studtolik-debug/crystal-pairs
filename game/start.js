/* Запуск: готовит картинки и раскладку, открывает меню и просит первый кадр.
   Всё, что вызывается отсюда, должно быть подключено раньше. */
"use strict";

whenFontsReady(function(){          /* иначе надписи на ящике и лестнице выйдут запасным шрифтом */
  installItems();                   /* карамбола, шейкер и перец «Путешествия» */
  buildSprites();
  buildScene();
  fitView(true);                    /* размер канвы, полосы фона, раскладка панелей и лестница */
  loadFruitArt();
  loadSceneArt();                   /* слои кувшина; фон ставит меню (showcase) */
  /* звёзды, сердца, сундуки, предметы, перекладина и прочее. Ящик, предметы и
     перекладина запечены заранее — перепечь их уже с картинками */
  loadPictures(function(){ buildPictureSprites(); bakeBg(); splashReady(); });
  uiStart();                        /* кувшин для меню и сохранённый прогресс */
  requestAnimationFrame(frame);

  window.addEventListener("resize", function(){ fitView(false); });
});
