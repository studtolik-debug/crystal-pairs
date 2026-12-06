/* Картинки «Путешествия»: звёзды, сердца, монета, галочка, замок, вывеска и лёд.
   Пока картинка грузится (или если не загрузилась — например, в версии-артефакте
   без папки images/), рисуется прежний рисунок, сделанный кодом. */
"use strict";

var PICTURES = {
  star:       "images/interface/star.png",
  starEmpty:  "images/interface/star-empty.png",
  heart:      "images/interface/heart.png",
  heartEmpty: "images/interface/heart-empty.png",
  coin:       "images/interface/coin.png",
  check:      "images/interface/check.png",
  lock:       "images/interface/lock.png",
  sign:       "images/interface/sign.png",
  ice:        "images/ice/cube.png"
};
var PIC = {};                             /* загруженные картинки по тем же именам */
function loadPictures(){
  for (var k in PICTURES) (function(k){
    var im = new Image();
    im.onload = function(){ PIC[k] = im; };
    im.src = PICTURES[k];
  })(k);
}

/* Картинка с центром в x, y шириной w. false — картинка ещё не пришла.
   Мелкие значки сильно уменьшаются, без сглаживания «high» края рябят. */
function drawPic(k, x, y, w){
  var im = PIC[k];
  if (!im) return false;
  var h = w*im.height/im.width, q = ctx.imageSmoothingQuality;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(im, x - w/2, y - h/2, w, h);
  ctx.imageSmoothingQuality = q;
  return true;
}
