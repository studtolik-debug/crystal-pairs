/* Звук: звон, треск и сигналы собираются на ходу, звуковых файлов у игры нет. */
"use strict";

var AC = null, OUT = null, NOISE = null, muted = false;
function audio(){
  if (muted) return null;
  try {
    if (!AC){
      AC = new (window.AudioContext||window.webkitAudioContext)();
      var comp = AC.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 5;
      OUT = AC.createGain(); OUT.gain.value = 0.9;
      OUT.connect(comp); comp.connect(AC.destination);
    }
  } catch(e){ return null; }
  if (AC.state === "suspended") AC.resume();
  return AC;
}
function tone(freq, dur, type, vol, delay){
  var ac = audio(); if(!ac) return;
  var t0 = ac.currentTime + (delay||0);
  var o = ac.createOscillator(), g = ac.createGain();
  o.type = type||"sine"; o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol||0.12, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(OUT);
  o.start(t0); o.stop(t0 + dur + 0.05);
}
/* звон стекла: основной тон и два негармоничных обертона, как у бокала */
var PING_PARTIALS = [[1, 1], [2.76, 0.38], [5.4, 0.14]];
function ping(freq, dur, vol, delay){
  var ac = audio(); if(!ac) return;
  var t0 = ac.currentTime + (delay||0);
  for (var i=0;i<PING_PARTIALS.length;i++){
    var m = PING_PARTIALS[i][0], f = freq*m;
    if (f > 16000) continue;
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(f, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol*PING_PARTIALS[i][1], t0 + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur/Math.sqrt(m));
    o.connect(g); g.connect(OUT);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
}
function noise(dur, vol, delay, type, freq, q){
  var ac = audio(); if(!ac) return;
  if (!NOISE){
    NOISE = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    var nd = NOISE.getChannelData(0);
    for (var i=0;i<nd.length;i++) nd[i] = Math.random()*2 - 1;
  }
  var t0 = ac.currentTime + (delay||0);
  var src = ac.createBufferSource(); src.buffer = NOISE;
  var f = ac.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t0);
  if (q) f.Q.setValueAtTime(q, t0);
  var g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f); f.connect(g); g.connect(OUT);
  src.start(t0, Math.random()*0.4); src.stop(t0 + dur + 0.05);
}

/* Разбитое стекло = резкий треск + шелест осколков + россыпь звонких «дзинь».
   Чем крупнее фрукт, тем ниже звон, длиннее хвост и больше осколков. */
var lastShatter = -1;
function sfxShatter(tier){
  var ac = audio(); if(!ac) return;
  var big = tier / TOP;
  /* два слияния за один миг не должны сливаться в оглушительный хлопок */
  var k = (ac.currentTime - lastShatter < 0.06) ? 0.5 : 1;
  lastShatter = ac.currentTime;
  noise(0.05 + big*0.05, 0.34*k, 0, "highpass", 2000, 0.7);
  noise(0.20 + big*0.28, 0.13*k, 0.006, "bandpass", 4300 - big*1600, 2.2);
  var n = 6 + tier*2;
  for (var i=0;i<n;i++){
    var dl = 0.008 + Math.pow(Math.random(), 1.7) * (0.28 + big*0.35);
    var f = (2300 + Math.random()*5200) * (1 - big*0.32);
    ping(f, 0.07 + Math.random()*0.2, (0.022 + Math.random()*0.034)*k, dl);
  }
  if (tier >= 4) tone(170 - tier*10, 0.16, "sine", (0.05 + big*0.05)*k);
}
var lastClink = -1;
function clink(v){
  var ac = audio(); if(!ac) return;
  if (ac.currentTime - lastClink < 0.07) return;
  lastClink = ac.currentTime;
  ping(2500 + Math.random()*2200, 0.09, Math.min(0.045, v/15000), 0);
}
function sfxDrop(){ noise(0.07, 0.05, 0, "bandpass", 1400, 1.2); tone(760, 0.05, "triangle", 0.03); }
function sfxMelon(){ var d=[0.1,0.19,0.28,0.37,0.48]; for(var i=0;i<5;i++) tone(523*Math.pow(1.26,i),0.5,"triangle",0.09,d[i]); }
function sfxOver(){ var f=[440,392,330,262]; for(var i=0;i<4;i++) tone(f[i],0.5,"sine",0.10,i*0.16); }
function sfxCrate(){
  noise(0.09, 0.12, 0, "lowpass", 600, 0.8);
  tone(150, 0.14, "triangle", 0.08);
  var f=[784,988,1175,1568];
  for(var i=0;i<4;i++) tone(f[i], 0.34, "triangle", 0.08, 0.06 + i*0.07);
}
