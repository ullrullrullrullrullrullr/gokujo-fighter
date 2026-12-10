/* 極上ファイター — main.js（ゲーム本体）
 * 読み込み順：three r128 → GLTFLoader → look-toon.js → chars.js → chars-glb.js → audio.js → fight/data.js → fight/poses.js → これ
 * 確認用：?debug=1（F2 で判定の表示）  ?gallery=kirari（ポーズの一覧を撮る）  window.__fight（テスト用）
 */
(function(){
'use strict';
var T = window.THREE, C = window.GOKUJO_CHARS_GLB, D = window.FIGHT_DATA, PS = window.FIGHT_POSES, AU = window.GOKUJO_AUDIO;
var CM = D.common, PI = Math.PI, DT = 1/60;
var $ = function(id){ return document.getElementById(id); };
var Q = new URLSearchParams(location.search), DEBUG = Q.get('debug') === '1';
if (!T || !C){ $('loadStep').textContent = '読み込みに失敗しました。再読み込みしてください'; return; }

/* ================= 描画の土台 ================= */
var cv = $('cv');
var renderer = new T.WebGLRenderer({ canvas:cv, antialias:true, preserveDrawingBuffer:!!(Q.get('gallery') || Q.get('steps')) });
var PR = Math.min(window.devicePixelRatio || 1, 1.5); renderer.setPixelRatio(PR);   // 解像度は 1.5 倍まで。重いときは下げる（perfTick）
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
var scene = new T.Scene();
var cam = new T.PerspectiveCamera(28, 1, .1, 200);
scene.add(new T.HemisphereLight(0xfff4e8, 0xb7c0d6, .62));
var sun = new T.DirectionalLight(0xffe2c4, .55); sun.position.set(-5, 11, 9); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 1024); sun.shadow.bias = -.0005; sun.shadow.normalBias = .03; sun.shadow.radius = 2.2;
var sc0 = sun.shadow.camera; sc0.left = -6; sc0.right = 6; sc0.top = 4; sc0.bottom = -2; sc0.near = 1; sc0.far = 30; scene.add(sun); scene.add(sun.target);
function resize(){ var w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); cam.aspect = w/h; cam.updateProjectionMatrix(); lc.width = w; lc.height = h; }
var lc = $('lines'), lctx = lc.getContext('2d');
window.addEventListener('resize', resize);

/* ---------- ステージ：夕方の本社屋上（判定のある床をはっきり、背景は彩度を落として奥へ） ---------- */
function canvasTex(w, h, draw){ var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
function buildStage(){
  var g = new T.Group();
  // 空
  var sky = new T.Mesh(new T.SphereGeometry(90, 24, 12), new T.MeshBasicMaterial({ side:T.BackSide, depthWrite:false, map:canvasTex(8, 256, function(x, w, h){
    var gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4f63a8'); gr.addColorStop(.38, '#9a8fc4'); gr.addColorStop(.5, '#ffb48a'); gr.addColorStop(.56, '#ffd9a8'); gr.addColorStop(1, '#ffd9a8'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }) }));
  g.add(sky);
  // 床（コンクリートの目地。戦う範囲の端は黄色と黒の縞）
  var fl = new T.Mesh(new T.PlaneGeometry(40, 14), new T.MeshLambertMaterial({ map:canvasTex(1024, 360, function(x, w, h){
    x.fillStyle = '#d9d4cb'; x.fillRect(0, 0, w, h);
    for (var i = 0; i < 900; i++){ x.fillStyle = 'rgba(90,80,70,' + (Math.random()*.06) + ')'; x.fillRect(Math.random()*w, Math.random()*h, 2+Math.random()*6, 2+Math.random()*3); }
    x.strokeStyle = 'rgba(80,70,60,.28)'; x.lineWidth = 2;
    for (var u = 0; u <= w; u += w/40){ x.beginPath(); x.moveTo(u, 0); x.lineTo(u, h); x.stroke(); }
    for (var v = 0; v <= h; v += h/14){ x.beginPath(); x.moveTo(0, v); x.lineTo(w, v); x.stroke(); }
    // 戦う帯（少し明るく）
    x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(w*(20-CM.stageHalf-.4)/40, h*(7-1.3)/14, w*(CM.stageHalf*2+.8)/40, h*2.6/14);
    // 端の縞
    [-1, 1].forEach(function(s){ var cx = w*(20+s*(CM.stageHalf+.55))/40, bw = w*.5/40;
      for (var k = 0; k < 14; k++){ x.fillStyle = k % 2 ? '#1b2130' : '#f2c230'; x.fillRect(cx-bw/2, h*k/14, bw, h/14); } });
  }) }));
  fl.material.map.wrapS = T.ClampToEdgeWrapping; fl.rotation.x = -PI/2; fl.position.z = -1; fl.receiveShadow = true; g.add(fl);
  var lip = new T.Mesh(new T.BoxGeometry(40, .25, .4), new T.MeshLambertMaterial({ color:'#b7b0a6' })); lip.position.set(0, -.12, 6); g.add(lip);
  // 手すり
  var rail = new T.MeshLambertMaterial({ color:'#5d6a86' });
  for (var x = -18; x <= 18; x += 1.2){ var p = new T.Mesh(new T.BoxGeometry(.05, 1.1, .05), rail); p.position.set(x, .55, -3.4); g.add(p); }
  [.35, .75, 1.1].forEach(function(y){ var r = new T.Mesh(new T.BoxGeometry(36.5, .05, .05), rail); r.position.set(0, y, -3.4); g.add(r); });
  // 室外機・給水塔（端の目印）
  var unitM = new T.MeshLambertMaterial({ color:'#c7cbd3' }), dark = new T.MeshLambertMaterial({ color:'#7b8193' });
  [[-6.2, -2.2], [6.4, -2.6], [-7.6, -1.2]].forEach(function(q){ var b = new T.Mesh(new T.BoxGeometry(1.1, .8, .6), unitM); b.position.set(q[0], .4, q[1]); b.castShadow = true; g.add(b);
    var f = new T.Mesh(new T.CylinderGeometry(.26, .26, .02, 18), dark); f.rotation.x = PI/2; f.position.set(q[0]-.15, .45, q[1]+.31); g.add(f); });
  var tank = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 1.8, 20), new T.MeshLambertMaterial({ color:'#a9b4c8' })); tank.position.set(9.5, 2.7, -5.5); g.add(tank);
  [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]].forEach(function(q){ var l = new T.Mesh(new T.BoxGeometry(.1, 1.8, .1), dark); l.position.set(9.5+q[0], .9, -5.5+q[1]); g.add(l); });
  // 看板「極上株式会社」
  var sign = new T.Mesh(new T.PlaneGeometry(6.4, 1.5), new T.MeshBasicMaterial({ transparent:true, map:canvasTex(1024, 240, function(x, w, h){
    x.fillStyle = '#1b2130'; x.beginPath(); x.roundRect ? x.roundRect(6, 6, w-12, h-12, 26) : x.rect(6, 6, w-12, h-12); x.fill();
    x.strokeStyle = '#ffcf3a'; x.lineWidth = 10; x.stroke();
    x.fillStyle = '#ffcf3a'; x.font = '900 150px "Dela Gothic One","Hiragino Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('極上株式会社', w/2, h/2+8); }) }));
  sign.position.set(-2.5, 5.2, -9.2); g.add(sign);
  var sp = new T.Mesh(new T.BoxGeometry(.12, 4.5, .12), dark); sp.position.set(-4.6, 2.5, -9.3); g.add(sp); var sp2 = sp.clone(); sp2.position.x = -.4; g.add(sp2);
  // 遠くのビル（空気の色を混ぜて彩度を下げる）
  var winTex = canvasTex(64, 128, function(x, w, h){ x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); for (var yy = 6; yy < h; yy += 12) for (var xx = 5; xx < w; xx += 12){ x.fillStyle = Math.random() < .35 ? '#ffe1a6' : '#c9cbe0'; x.fillRect(xx, yy, 6, 7); } });
  winTex.wrapS = winTex.wrapT = T.RepeatWrapping;
  for (var i = 0; i < 26; i++){
    var bw = 2.5+Math.random()*4, bh = 5+Math.random()*16, z = -16-Math.random()*26, far = (z+16)/-26;
    var col = new T.Color('#8c8fb0').lerp(new T.Color('#e8b8a8'), far*.7);
    var m = new T.MeshBasicMaterial({ color:col, map:winTex.clone() }); m.map.needsUpdate = true; m.map.repeat.set(bw/2, bh/3);
    var b = new T.Mesh(new T.BoxGeometry(bw, bh, 2), m); b.position.set(-34+i*2.7+Math.random()*1.5, bh/2-6, z); g.add(b);
  }
  scene.add(g);
}
buildStage();
scene.fog = new T.Fog(0xf3c7a6, 22, 70);

/* ================= 入力 ================= */
var keys = {};
var KEYMAP = [
  { u:['KeyW'], d:['KeyS'], l:['KeyA'], r:['KeyD'], a:['KeyJ'], b:['KeyK'], c:['KeyL'], t:['Space','KeyI'] },
  { u:['ArrowUp'], d:['ArrowDown'], l:['ArrowLeft'], r:['ArrowRight'], a:['Numpad1','Comma'], b:['Numpad2','Period'], c:['Numpad3','Slash'], t:['Numpad0','ShiftRight'] }
];
var BTN = ['u','d','l','r','a','b','c','t'];
window.addEventListener('keydown', function(e){
  if (e.code === 'F2' && DEBUG){ showBoxes = !showBoxes; e.preventDefault(); return; }
  if (/^(Arrow|Space)/.test(e.code) && !(e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName))) e.preventDefault();
  if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)){ if (e.code === 'Escape') onMenuKey(e); return; }   // 合言葉を打っている間は、ゲームのキーにしない
  if (!keys[e.code]) keys[e.code] = 1; audioInit(); onMenuKey(e);
});
window.addEventListener('keyup', function(e){ keys[e.code] = 0; });
window.addEventListener('blur', function(){ keys = {}; });
document.addEventListener('pointerdown', audioInit);

function padState(i){
  var pads = navigator.getGamepads ? navigator.getGamepads() : [], list = [];
  for (var k = 0; k < pads.length; k++) if (pads[k] && pads[k].connected) list.push(pads[k]);
  var p = list[i]; if (!p) return null;
  var b = function(n){ return p.buttons[n] && p.buttons[n].pressed; }, ax = p.axes || [];
  return { u:b(12) || ax[1] < -.5, d:b(13) || ax[1] > .5, l:b(14) || ax[0] < -.5, r:b(15) || ax[0] > .5, a:b(2), b:b(3), c:b(1), t:b(0) || b(5), start:b(9) };
}
/* ---------- タッチ（スマホの横画面） ---------- */
var IS_TOUCH = Q.get('touch') === '1' || (window.matchMedia && matchMedia('(pointer:coarse)').matches) || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
var TS = { u:0, d:0, l:0, r:0, a:0, b:0, c:0, t:0 };
if (IS_TOUCH){ PR = Math.min(PR, 1.25); renderer.setPixelRatio(PR); sun.shadow.mapSize.set(1024, 512); }
(function(){
  var zone = $('stickZone'), st = $('stick'), knob = st.querySelector('i'), id = null, ox = 0, oy = 0, R = 46, TH = 20;
  function set(dx, dy){
    var d = Math.hypot(dx, dy), k = d > R ? R/d : 1; knob.style.transform = 'translate(' + dx*k + 'px,' + dy*k + 'px)';
    TS.l = dx < -TH; TS.r = dx > TH; TS.u = dy < -TH*1.3; TS.d = dy > TH*1.3;
  }
  zone.addEventListener('pointerdown', function(e){ if (id !== null) return; id = e.pointerId; zone.setPointerCapture(id); var r = zone.getBoundingClientRect(); ox = e.clientX; oy = e.clientY;
    st.style.left = (ox - r.left) + 'px'; st.style.top = (oy - r.top) + 'px'; st.classList.add('act'); set(0, 0); audioInit(); e.preventDefault(); });
  zone.addEventListener('pointermove', function(e){ if (e.pointerId !== id) return; set(e.clientX - ox, e.clientY - oy); e.preventDefault(); });
  function up(e){ if (e.pointerId !== id) return; id = null; st.classList.remove('act'); set(0, 0); }
  zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up);
  document.querySelectorAll('#tbtns button').forEach(function(b){ var k = b.dataset.k;
    b.addEventListener('pointerdown', function(e){ k.split('').forEach(function(c){ TS[c] = 1; }); b.classList.add('on');   /* 「超」は data-k="ab"：弱と強を同時に押す */ try { b.setPointerCapture(e.pointerId); } catch(_){} audioInit(); e.preventDefault(); });
    var off = function(){ k.split('').forEach(function(c){ TS[c] = 0; }); b.classList.remove('on'); }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off); });
  $('tpause').addEventListener('pointerdown', function(e){ e.preventDefault(); onMenuKey({ code:'Escape' }); });
  document.addEventListener('contextmenu', function(e){ if (IS_TOUCH) e.preventDefault(); });
})();
function makeInput(){ return { held:{}, prev:{}, at:{}, hist:[], frame:0, startPrev:false }; }
var INP = [makeInput(), makeInput()];
var padUsed = [false, false];
function readHuman(i, merge){
  var h = {}, m = KEYMAP[i];
  BTN.forEach(function(k){ h[k] = m[k].some(function(c){ return keys[c]; }); });
  if (merge) BTN.forEach(function(k){ h[k] = h[k] || KEYMAP[1][k].some(function(c){ return keys[c]; }); });
  var ps = padState(i); if (ps){ BTN.forEach(function(k){ h[k] = h[k] || ps[k]; }); h.start = ps.start; }
  if (i === 0) BTN.forEach(function(k){ h[k] = h[k] || !!TS[k]; });
  return h;
}
function feed(inp, h, dir){
  inp.frame++;
  inp.prev = inp.held; inp.held = h;
  inp.pAt = inp.pAt || {};
  BTN.forEach(function(k){ if (h[k] && !inp.prev[k]){ inp.pAt[k] = inp.at[k] || -99; inp.at[k] = inp.frame; } });
  var f = dir > 0 ? h.r : h.l, b = dir > 0 ? h.l : h.r;
  var n = (h.u ? 7 : h.d ? 1 : 4) + (b ? 0 : f ? 2 : 1);
  inp.hist.push(n); if (inp.hist.length > 40) inp.hist.shift();
  inp.f = f; inp.b = b;
}
function pressed(inp, k){ return inp.at[k] && inp.frame - inp.at[k] <= CM.buffer; }
function consume(inp, k){ inp.at[k] = 0; }
function cmd(inp, seq){
  var hs = inp.hist, i = hs.length-1, j = seq.length-1, lim = Math.max(0, hs.length-CM.cmdWindow);
  for (; i >= lim && j >= 0; i--) if (seq[j].indexOf(hs[i]) >= 0) j--;
  return j < 0;
}
var CMD = { c623:[[6],[2,1,3],[3]], c236:[[2],[3],[6]], c214:[[2],[1],[4]] };

/* ================= 音 ================= */
var actx = null, aOut = null, audioOK = false;
function audioInit(){
  if (audioOK) return; audioOK = true;
  try { if (AU) AU.init(); } catch(e){}
  try { var AC = window.AudioContext || window.webkitAudioContext; actx = new AC({ latencyHint:'interactive' }); aOut = actx.createDynamicsCompressor(); aOut.threshold.value = -10; aOut.ratio.value = 6; var g = actx.createGain(); g.gain.value = .7; aOut.connect(g); g.connect(actx.destination); } catch(e){ actx = null; }
  if (wantBgm) bgm(wantBgm);
}
var noiseBuf = null;
function noise(){ if (noiseBuf) return noiseBuf; var n = actx.sampleRate*.5|0, b = actx.createBuffer(1, n, actx.sampleRate), d = b.getChannelData(0); for (var i = 0; i < n; i++) d[i] = Math.random()*2-1; return (noiseBuf = b); }
/* 打撃音：アタック強め、残響ほどほど。強い技ほど低く長く（ヒットストップ中に主な部分が終わる長さ） */
function hitSnd(kind){
  if (!once('h' + kind)) return;
  if (!actx) return; var t = actx.currentTime + .005;
  var P = { lt:[1800, .07, 180, .55], md:[1200, .11, 120, .8], hv:[800, .16, 80, 1], blade:[3200, .12, 140, .8], block:[2600, .05, 300, .45], star:[4200, .1, 400, .5], whiff:[900, .08, 0, .25], parry:[1500, .14, 100, 1] }[kind] || [1500, .08, 150, .6];
  var src = actx.createBufferSource(); src.buffer = noise(); src.playbackRate.value = .8+Math.random()*.4;
  var bp = actx.createBiquadFilter(); bp.type = kind === 'whiff' ? 'lowpass' : 'bandpass'; bp.frequency.setValueAtTime(P[0]*(.9+Math.random()*.2), t); bp.Q.value = kind === 'blade' ? 4 : 1.2;
  if (kind === 'whiff'){ bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(P[0], t+P[1]*.6); }
  var g = actx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(P[3], t+.003); g.gain.exponentialRampToValueAtTime(.001, t+P[1]);
  src.connect(bp); bp.connect(g); g.connect(aOut); src.start(t); src.stop(t+P[1]+.05);
  if (P[2]){ var o = actx.createOscillator(), og = actx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(P[2]*1.8, t); o.frequency.exponentialRampToValueAtTime(P[2]*.6, t+P[1]*1.3);
    og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(P[3]*.9, t+.004); og.gain.exponentialRampToValueAtTime(.001, t+P[1]*1.5); o.connect(og); og.connect(aOut); o.start(t); o.stop(t+P[1]*1.6); }
  if (kind === 'blade' || kind === 'star'){ var o2 = actx.createOscillator(), g2 = actx.createGain(); o2.type = 'triangle'; o2.frequency.setValueAtTime(kind === 'star' ? 1760 : 2400, t); o2.frequency.exponentialRampToValueAtTime(kind === 'star' ? 2640 : 1600, t+.15);
    g2.gain.setValueAtTime(.18, t); g2.gain.exponentialRampToValueAtTime(.001, t+.22); o2.connect(g2); g2.connect(aOut); o2.start(t); o2.stop(t+.25); }
}
function sfx(n, o){ if (!once('s' + n)) return; if (AU && audioOK) try { AU.sfx(n, o); } catch(e){} }
var wantBgm = null, curBgm = null;
function bgm(n){ wantBgm = n; if (!AU || !audioOK || curBgm === n) return; try { AU.bgm(n); curBgm = n; } catch(e){} }

/* ================= 選手 ================= */
var fighters = [], projs = [], fx = [];
function makeScythe(){
  var prim = C.primitive.make('tanakappa', 6), s = prim.userData.props.scythe;
  if (!s || !s.isObject3D) return null;
  s.parent && s.parent.remove(s); s.rotation.set(0, 0, 0); s.position.set(0, 0, 0);
  var orient = new T.Group(), inner = new T.Group(); inner.add(s); orient.add(inner);
  inner.scale.setScalar(1.5); s.position.y = .17;   // 握る位置：柄の下寄り
  s.traverse(function(o){ if (o.isMesh) o.castShadow = true; });
  return orient;
}
/* キャラの小物。握る所が原点、+y が先、+x が「前」（技で振ると前を向く） */
function makeTool(kind){
  var orient = new T.Group(), inner = new T.Group(); orient.add(inner); var t = new T.Group(); inner.add(t);
  var dark = toon('#2b2224'), M2 = function(geo, mat, x, y, z, ol){ var m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; t.add(m); if (ol) outl(m, ol); return m; };
  if (kind === 'cane'){ M2(new T.CylinderGeometry(.014, .012, .95, 8), dark, 0, .4, 0, .006); var hk = M2(new T.TorusGeometry(.06, .015, 6, 12, PI), toon('#c9a227'), .06, -.07, 0, .005); hk.rotation.z = PI; M2(new T.SphereGeometry(.02, 8, 6), toon('#c9a227'), 0, .88, 0); }
  else if (kind === 'controller'){ M2(new T.BoxGeometry(.2, .08, .1), toon('#3a3f52'), 0, .03, 0, .006); [-1, 1].forEach(function(s2){ M2(new T.SphereGeometry(.05, 8, 6), toon('#3a3f52'), s2*.09, -.01, 0); }); M2(new T.BoxGeometry(.03, .02, .03), toon('#e8434f'), .05, .08, 0); M2(new T.BoxGeometry(.03, .02, .03), toon('#3d7edb'), -.05, .08, 0); t.rotation.x = PI/2; }
  else if (kind === 'bag'){ M2(new T.BoxGeometry(.26, .2, .1), toon('#e86fa3'), 0, -.2, 0, .008); M2(new T.TorusGeometry(.07, .012, 6, 12, PI), toon('#f6d36b'), 0, -.1, 0); M2(new T.BoxGeometry(.06, .04, .11), toon('#f6d36b'), 0, -.15, .0); }
  else if (kind === 'rose'){ M2(new T.CylinderGeometry(.008, .008, .34, 6), toon('#3f8f45'), 0, .15, 0); M2(new T.SphereGeometry(.06, 10, 8), toon('#d8203a'), 0, .34, 0, .006); }
  else if (kind === 'chair'){ var bl = toon('#2a2d3a'); M2(new T.CylinderGeometry(.025, .025, .55, 8), toon('#9aa3b5'), 0, .3, 0); M2(new T.BoxGeometry(.5, .08, .5), bl, 0, .6, 0, .01); M2(new T.BoxGeometry(.5, .55, .07), bl, 0, .9, -.22, .01);
    for (var i = 0; i < 5; i++){ var leg = M2(new T.BoxGeometry(.04, .03, .3), toon('#9aa3b5'), 0, .02, 0); leg.rotation.y = i*PI*2/5; leg.position.set(Math.sin(i*PI*2/5)*.14, .02, Math.cos(i*PI*2/5)*.14); } }
  return orient;
}
function makeCard(){ var m = new T.Mesh(new T.BoxGeometry(.09, .055, .004), C.toonMat('#ffffff')); C.outline(m, .003); var g = new T.Group(); g.add(m); m.position.y = -.05; g.visible = false; return g; }
function makeFighter(id, side){
  var def = D.chars[id], g = C.make(id, 6), ud = g.userData, u = ud.rig;
  var obj = new T.Group(), shk = new T.Group(); shk.add(g); obj.add(shk); scene.add(obj);
  g.traverse(function(o){ if (o.isMesh && !o.userData.isOutline) o.castShadow = true; });
  if (ud.setProp) ud.setProp('scythe', false);
  noSnap(ud);
  var F = { id:id, def:def, side:side, g:g, obj:obj, shk:shk, ud:ud, u:u, J:u.J, H:def.H,
    x:0, y:0, vx:0, vy:0, dir:1, hp:CM.hp, st:'idle', sf:0, mv:null, mf:0, stun:0, wins:0,
    props:[], pose:null, poseFrom:null, blend:1, blendLen:1, shake:0, shakeAmp:0, combo:0, comboT:0, jug:0, inp:null, ai:null, hitN:0, lastHit:-99, armorUsed:0, counterable:0, faceCam:0, yaw:0, gauge:0, healed:0 };
  // ハリセン（近い手）
  var hs = ud.props && ud.props.harisen; if (hs){ hs.rotation.y += PI/2; F.props.push(seatInfo(hs, 'r')); } F.harisen = hs;   // 扇の面をカメラへ向ける
  var tb = ud.props && ud.props.tablet; if (tb && tb.isObject3D){ F.props.push(seatInfo(tb, 'l')); F.tablet = tb; }
  var ph = ud.props && ud.props.phone; if (ph && ph.isObject3D){ F.props.push(seatInfo(ph, 'r')); F.phone = ph; }
  if (def.tool){ var tl = makeTool(def.tool.kind), hold2 = new T.Group(); hold2.position.set(0, -u.hR*.9, 0); hold2.add(tl); F.scythe = tl; F.scyHold = hold2; }
  if (def.scythe){ var sy = makeScythe(); if (sy){ var hold = new T.Group(); hold.position.set(0, -u.hR*.9, 0); hold.add(sy); F.scythe = sy; F.scyHold = hold; } }
  F.cards = [makeCard(), makeCard()]; F.J.lHand.add(F.cards[0]); F.J.rHand.add(F.cards[1]);
  return F;
}
function seatInfo(o, home){ return { o:o, home:home, p:o.position.clone(), r:o.rotation.clone() }; }
function seatProps(F){
  var near = F.dir > 0 ? 'r' : 'l';
  F.props.forEach(function(s){
    var hand = F.J[near + 'Hand'], mir = near === s.home ? 1 : -1;
    if (s.o.parent !== hand) hand.add(s.o);
    s.o.scale.x = Math.abs(s.o.scale.x)*mir; s.o.position.set(s.p.x*mir, s.p.y, s.p.z); s.o.rotation.set(s.r.x, s.r.y*mir, s.r.z*mir);
  });
  if (F.scyHold){ var h2 = F.J[near + 'Hand']; if (F.scyHold.parent !== h2) h2.add(F.scyHold); }
}

/* ---------- ポーズを当てる ---------- */
var qA = new T.Quaternion(), qB = new T.Quaternion(), qC = new T.Quaternion(), eA = new T.Euler();
function lerpPose(a, b, k){
  if (k >= 1) return b; if (k <= 0) return a;
  var o = {}; PS.KEYS.forEach(function(n){ var x = a[n], y = b[n], r = []; for (var i = 0; i < y.length; i++) r.push(x[i] + (y[i]-x[i])*k); o[n] = r; });
  ['by','bz','rx'].forEach(function(n){ o[n] = a[n] + (b[n]-a[n])*k; });
  o.sc = (a.sc != null && b.sc != null) ? a.sc + (b.sc-a.sc)*k : b.sc; o.noGround = k > .5 ? b.noGround : a.noGround; o.face = k > .5 ? b.face : a.face;
  return o;
}
function drop(u, J, h, k){ var a = J.hip.rotation.x + h; return u.L/2*(Math.cos(a) + Math.cos(a+k)); }
function applyPose(F, P, t){
  var J = F.J, u = F.u, m = F.dir > 0 ? 1 : -1, N = F.dir > 0 ? 'r' : 'l', Fa = F.dir > 0 ? 'l' : 'r', sN = F.dir > 0 ? -1 : 1, sF = -sN;
  J.spine.rotation.set(P.sp[0], P.sp[1]*m, P.sp[2]*m);
  J.neck.rotation.set(P.nk[0], P.nk[1]*m, P.nk[2]*m);
  J.head.rotation.set(P.hd[0], P.hd[1]*m, P.hd[2]*m);
  J.hip.rotation.set(P.pv[0], P.pv[1]*m, P.pv[2]*m);
  function arm(side, s, a, h){ J[side+'Sh'].rotation.set(a[0], s*a[1], s*a[2]); J[side+'El'].rotation.set(a[3], 0, 0); J[side+'Hand'].rotation.set(h[0], s*h[1], s*h[2]); }
  function leg(side, s, l){ J[side+'Hip'].rotation.set(l[0], 0, s*l[1]); J[side+'Kn'].rotation.set(l[2], 0, 0); }
  arm(N, sN, P.nA, P.nH); arm(Fa, sF, P.fA, P.fH); leg(N, sN, P.nL); leg(Fa, sF, P.fL);
  J.body.rotation.set(P.rx || 0, 0, 0);
  // 体の原点は足もと（腰は原点から L の高さ）。倒すポーズ（rx）は腰の位置を by / bz に合わせる
  var rx = P.rx || 0, y, z = P.bz || 0;
  if (P.noGround){ y = (P.by || 0) - u.L*Math.cos(rx); z = (P.bz || 0) - u.L*Math.sin(rx); }
  else y = Math.max(drop(u, J, J.lHip.rotation.x, J.lKn.rotation.x), drop(u, J, J.rHip.rotation.x, J.rKn.rotation.x)) - u.L + (P.by || 0);
  J.body.position.set(0, y, z);
  if (u.skirtUp) u.skirtUp.rotation.x = Math.max(-1.45, Math.min(.45, (J.lHip.rotation.x + J.rHip.rotation.x)/2));
  if (u.hang){ u.hang.rotation.x = -(J.neck.rotation.x + J.head.rotation.x)*.85 - Math.max(0, J.spine.rotation.x)*.5; u.hang.rotation.z = -(J.neck.rotation.z + J.head.rotation.z)*.85; u.hang.rotation.y = -(J.head.rotation.y + J.neck.rotation.y)*.75; }
  var face = P.face || 'normal'; if (face === 'normal' && ((t + F.side*1.3) % 3.4) < .11) face = 'closed';
  if (F.faceNow !== face){ F.faceNow = face; F.ud.setFace && F.ud.setFace(face); }
  F.lastPose = P;
}
/* 床にめり込まない：足・ひざ・腰・頭・手のいちばん低い所が床より下なら、体ごと持ち上げる（地上にいるときだけ） */
var vG = new T.Vector3();
function keepAboveFloor(F, groundY){
  var J = F.J, u = F.u, lo = 1e9, pts = [[J.lKn, -u.L/2], [J.rKn, -u.L/2], [J.lKn, 0], [J.rKn, 0], [J.hip, 0], [J.head, u.hc + u.hr*.9], [J.head, u.hc - u.hr], [J.lHand, 0], [J.rHand, 0], [J.spine, u.TL || .4]];
  F.obj.updateMatrixWorld(true);
  for (var i = 0; i < pts.length; i++){ var b = pts[i][0]; if (!b) continue; vG.set(0, pts[i][1], 0); b.localToWorld(vG); if (vG.y < lo) lo = vG.y; }
  var clear = .04 - (lo - groundY);
  if (clear > 0){ J.body.position.y += clear/Math.max(.05, F.shk.scale.y); }
}
function orientScythe(F, P){
  if (!F.scythe) return;
  var tl = F.def.tool, show = !!(!F.scyBroken && !(F.st === 'tsuk' || F.st === 'tsukOK' || F.autoT > 0) && (!tl || tl.always || (F.st === 'atk' && F.mv && F.mv.prop)));   // three.js は visible === false の時だけ隠すので、必ず真偽値にする
  F.scyHold.visible = show; if (!show) return;
  F.scythe.visible = true;   // 3本技の演出が道具そのものを隠したままにしても、ここで必ず戻す（たなかっぱの大鎌が消えたままになる不具合）
  F.obj.updateMatrixWorld(true);
  var a = P.sc != null ? P.sc : .35;
  F.g.getWorldQuaternion(qA);
  qB.setFromEuler(eA.set(a, 0, 0)); qC.setFromEuler(eA.set(0, -PI/2, 0)); qB.multiply(qC);   // 体の座標：前へ a だけ倒し、刃を前（+z）へ
  qA.multiply(qB);
  F.scyHold.getWorldQuaternion(qC); qC.invert ? qC.invert() : qC.inverse();
  F.scythe.quaternion.copy(qC.multiply(qA));
}

/* ---------- 状態 ---------- */
function M(F, k){ return F.def.moves[k]; }
function onGround(F){ return F.y <= 0 && F.vy <= 0; }
function setSt(F, st, stun){ F.st = st; F.sf = 0; F.stun = stun || 0; if (st !== 'atk'){ F.mv = null; } }
function startMove(F, key){
  var mv = M(F, key); if (!mv) return false; ev('mv_' + F.id[0] + '_' + key);
  if (mv.blade && F.scyBroken){   // 紙の大鎌が折れたあと：大鎌のつもりで素手
    var hb0 = mv.hb; mv = Object.assign({}, mv, { d:Math.round(mv.d*.25), name:'（大鎌のつもり）', blade:0, grows:0, hook:0, hs:Math.min(mv.hs || 0, 18), sfx:'lt', hb:hb0 ? [hb0[0], Math.min(hb0[1], .62), hb0[2], hb0[3]] : hb0 });
  }
  F.paperUsed = 0;
  if (mv.grows){ F.scyN = (F.scyN || 0) + 1; if (scyLevel(F) < F.def.growMax) popAt(F, 'のびた', 'mid', 1.75, 40); }
  if (mv.names){ F.nameI = ((F.nameI || 0) + 1) % mv.names.length; popAt(F, mv.names[F.nameI], 'mid', 1.15); }
  if (mv.line){ line(F, mv.line); if (/ピー/.test(mv.line) && once('bl2')) setTimeout(bleep, 300); }
  if (mv.www) www(F);
  if (mv.glint) glint(F);
  if (mv.petals) petals(F);
  F.st = 'atk'; F.sf = 0; F.mv = mv; F.mvKey = key; F.mf = 0; F.hitN = 0; F.lastHit = -99; F.hitAny = 0; F.armorUsed = 0; F.spawned = 0;
  if (!mv.air && onGround(F)) F.vx = 0;
  if (mv.boke) cue(F, 0, mv.cost | 0); else if (F.reproT > 0) cue(F, 1);
  F.mvId = (F.mvId || 0) + 1;
  if (mv.name) popAt(F, mv.name, 'mid', 1.15);
  hitSnd('whiff');
  return true;
}
function actionable(F){ return F.st === 'idle' || F.st === 'walk' || F.st === 'crouch' || F.st === 'guard' || (F.st === 'land' && F.sf >= CM.landLag); }
function crouching(F){ return F.st === 'crouch' || F.st === 'cblock' || (F.st === 'atk' && F.mv && F.mv.crouch) || F.st === 'getup'; }
function invuln(F){
  if (F.st === 'gag' && F.gag && F.gag.k !== 'star' && F.gag.k !== 'leave') return false;   // ギャグ中も殴れる（ハメをつなげる）。画面の外へ行っている間だけは無理
  if (F.st === 'down' || F.st === 'getup' || F.st === 'ko' || F.st === 'win' || F.st === 'gag') return true;
  if (F.st === 'atk' && F.mv.inv && F.mf >= F.mv.inv[0] && F.mf <= F.mv.inv[1]) return true;
  if (F.st === 'fall' && F.jug > CM.juggleMax) return true;   // 空中で拾い直せるのは juggleMax 回（技の数）まで。そのあとは着地するまで当たらない（画面端で落ちてくる相手を拾い続ける永パを防ぐ）
  return false;
}
function hurtBoxes(F){
  if (invuln(F)) return [];
  var big = F.bigT > 0 ? F.def.bigScale : F.smallT > 0 ? .62 : 1, h = F.H*big, x = F.x, y = F.y, b = [];
  if (F.st === 'atk' && F.mv.sleep && F.mf >= F.mv.s && F.mf < F.mv.s + F.mv.a){ b.push([x-.7, x+.7, 0, .42]); return b; }
  if (F.st === 'zukko') b.push([x-.35, x+.35, 0, .75]);
  else if (F.st === 'gag' && F.gag && F.gag.k === 'flat') b.push([x-.65, x+.65, 0, .35]);
  else if (F.st === 'fall') b.push([x-.4, x+.4, y+.1, y+.9]);
  else if (crouching(F) || F.st === 'cblock' || F.st === 'hitC') b.push([x-.26, x+.26, y, y+h*.62]);
  else if (!onGround(F) || F.st === 'air') b.push([x-.24, x+.24, y+.15, y+h*.88]);
  else b.push([x-.24*big, x+.24*big, y, y+h*.95]);
  if (F.st === 'atk' && F.mv.hb && F.mf >= F.mv.s){ var hb = F.mv.hb, reach = Math.min(1.5, hb[1]*.72); b.push(F.dir > 0 ? [x, x+reach, y+hb[2], y+hb[3]] : [x-reach, x, y+hb[2], y+hb[3]]); }
  return b;
}
function hitBox(F){
  var mv = F.mv; if (!mv || !mv.hb || F.st !== 'atk') return null;
  if (F.mf < mv.s || F.mf >= mv.s + mv.a) return null;
  if (mv.hits){ if (F.hitN >= mv.hits[1]) return null; if (F.hitN > 0 && F.mf - F.lastHit < mv.hits[0]) return null; }
  else if (F.hitN > 0) return null;
  var hb = mv.hb, x = F.x, y = F.y;
  if (mv.grows){ var lv = scyLevel(F); hb = [hb[0], hb[1]*lv, hb[2], hb[3] + (lv-1)*.35]; }
  if (F.bigT > 0){ var bs = F.def.bigScale; hb = [hb[0]*bs, hb[1]*bs, hb[2]*bs, hb[3]*bs]; }
  return F.dir > 0 ? [x+hb[0], x+hb[1], y+hb[2], y+hb[3]] : [x-hb[1], x-hb[0], y+hb[2], y+hb[3]];
}
function overlap(a, b){ return a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3]; }

/* ================= ゲームの進行 ================= */
var G = { mode:'cpu', phase:'boot', round:1, timer:CM.roundSec*60, stop:0, slow:0, slowF:0, frame:0, phaseF:0, ko:null, winner:null, pick:['kirari','tanakappa'], tsukTips:0, parryDone:false, paused:false };
var showBoxes = false, boxG = null;

/* 初めて出る物で一瞬止まらないように、試合の前に描画の準備（シェーダーの準備）を済ませておく。乱入する社長もここで作る */
var warmed = false;
function prewarm(){
  var pre = [];   // この試合で乱入する人を先に作っておく
  fighters.forEach(function(F){ Object.keys(F.def).forEach(function(k){ var c = F.def[k]; if (c && c.model && C.hasGLB && C.hasGLB(c.model)){ var X = extra(c.model); X.obj.visible = true; X.obj.position.set(0, -30, 0); pre.push(X); } }); });
  if (warmed){ try { renderer.compile(scene, cam); } catch(e){} pre.forEach(function(X){ X.obj.visible = false; }); return; }
  var g = new T.Group(); g.position.set(0, -30, 0);
  [toon('#ffffff'), toon('#ff8a8a', { side:T.DoubleSide }), new T.MeshLambertMaterial({ map:canvasTex(4, 4, function(){}) }), bmat('#ffffff'), new T.MeshBasicMaterial({ color:'#000' })].forEach(function(m){ g.add(outl(new T.Mesh(new T.BoxGeometry(.1, .1, .1), m), .01)); });
  g.add(textPlane('w', .3, '#fff', '#1b2130')); g.add(new T.Mesh(burstGeo, bmat('#fff')));
  scene.add(g); try { renderer.compile(scene, cam); } catch(e){} scene.remove(g);
  pre.forEach(function(X){ X.obj.visible = false; }); warmed = true;
}
function startMatch(){
  clearMenuModels();
  fighters.forEach(function(F){ scene.remove(F.obj); }); fighters = [];
  clearProj();
  fighters = [makeFighter(G.pick[0], 0), makeFighter(G.pick[1], 1)];
  fighters[0].inp = INP[0]; fighters[1].inp = INP[1];
  G.seed = (Math.random()*2147483647) | 0;
  if (window.FIGHT_LOG){ FIGHT_LOG.end({ quit:1 }); if ((G.mode === 'cpu' || G.mode === 'vs') && !G.keiko && !G.train) FIGHT_LOG.begin({ mode:G.mode, pick:G.pick.slice(), seed:G.seed, f0:G.frame, lv:G.mode === 'cpu' ? (window.FIGHT_CPU_LV || '') : '' }); }   // プレイの記録（ボタン入力だけ。あとで試合を再現して CPU の調整に使う）
  fighters[1].ai = (G.mode === 'cpu' || G.mode === 'demo') ? { hist:[], plan:null, hold:0, seenMv:null, cool:0 } : null;
  fighters[0].ai = G.mode === 'demo' ? { hist:[], plan:null, hold:0, seenMv:null, cool:0 } : null;
  fighters[0].oppo = fighters[1]; fighters[1].oppo = fighters[0];
  G.aiMask = (fighters[0].ai ? 1 : 0) | (fighters[1].ai ? 2 : 0);   // CPU の側（演出を飛ばすとき、CPU は人に合わせる）
  $('nm0').textContent = fighters[0].def.name; $('nm1').textContent = fighters[1].def.name;
  G.round = 1; fighters.forEach(function(F){ F.wins = 0; F.gauge = GA.start || 0; });   // 試合の開始時、全員ゲージを start（1本）持っている G.dlog = []; G.dc = null;
  G.cine = null; cineBuild(G.pick[0]); cineBuild(G.pick[1]);
  prewarm();
  startRound();
  show('hud'); bgm('event');
}
function startRound(){
  clearProj(); clearFx(); clearEnts(); $('kako').classList.remove('on'); $('tstop').classList.remove('on'); G.ts = null; G.conv = null;
  fighters.forEach(function(F, i){
    F.obj.visible = true; F.obj.rotation.z = 0; F.gag = null; F.boing = 0; F.shk.scale.set(1, 1, 1);
    if (F.afro){ F.afro.parent && F.afro.parent.remove(F.afro); F.afro = null; }
    F.healed = 0; F.harisenN = HAME.per; F.hameT = 0; F.hameDmg = 0; F.hameN = 0;
    F.revived = 0; F.bigT = 0; F.bigVis = 1; F.drunkT = 0; F.smallT = 0; F.clearT = 0; F.autoT = 0; F.reproT = 0; F.noriDmg = 0; F.sealed = {}; F.lastSp = null; $('nm' + i).textContent = F.def.name;
    if (G.round === 1 || G.keiko){ F.paper = F.def.paper || 0; F.scyN = 0; F.scyBroken = !!(F.def.scytheLate && !G.keiko); }   // 大鎌：試合の最初は持っていない（scytheLate）。「後ほど送付致します」で届く。折れた・届いたの状態はラウンドをまたいで持ち越す（けいこでは最初から持つ）
    if (F.scyHold) F.scyHold.visible = !F.scyBroken;
    F.x = i ? 1.35 : -1.35; F.y = 0; F.vx = F.vy = 0; F.dir = i ? -1 : 1; F.hp = CM.hp; F.hpPrev = CM.hp; F.st = 'idle'; F.sf = 0; F.mv = null; F.stun = 0; F.combo = 0; F.comboT = 0; F.jug = 0; F.faceCam = 0; F.trail = CM.hp; F.trailT = 0;
    F.inp.at = {}; F.inp.hist = [];
  });
  if (G.tarai){ scene.remove(G.tarai); G.tarai = null; }
  G.timer = CM.roundSec*60; G.phase = 'intro'; G.phaseF = 0; G.stop = 0; G.slow = 0; G.ko = null; G.winner = null; G.cine = null; G.koCine = 0;
  big(G.round >= 3 ? 'ファイナル' : 'ROUND ' + G.round, 'sm');
  if (G.round === 1 && G.mode === 'cpu' && !G.shownKeys) { G.shownKeys = 1; tip(IS_TOUCH ? '左で移動、右のボタンで攻撃。<kbd>ツッコミ</kbd> は大きいボタン' : '<kbd>J</kbd> 弱　<kbd>K</kbd> 強　<kbd>L</kbd> 必殺　<kbd>Space</kbd> ツッコミ', 150); }
  sfx('cutin');
  updWins(); updHarisen();
}

function holdBuf(){ fighters.forEach(function(F){ var at = F.inp.at; if (at.a) at.a++; if (at.b) at.b++; if (at.c) at.c++; }); }   // ヒットストップ・スローで止まっている間は、先行入力の残り時間を減らさない（止めの間に押した必殺が消えない）
function statusTick(F){   // 巨大化・縮小・酔いの残り時間（描画ではなく、試合のフレームで進める）
  if (G.phase !== 'fight') return;
  if (F.bigT > 0){ F.bigT--; if (F.bigT === 0){ popAt(F, '加工がとれた', 'mid', 1.3, 60); if (!fighters.some(function(o){ return o.bigT > 0; })) $('kako').classList.remove('on'); } }
  if (F.smallT > 0 && !(G.ts && G.ts.o !== F)){ F.smallT--; if (F.smallT === 0) popAt(F, 'もとに戻った', 'mid', 1.3, 40); }
  if (F.reproT > 0) F.reproT--;
  if (F.drunkT > 0){ F.drunkT--; if (F.drunkT % 70 === 0) popAt(F, 'ひっく', 'mid', 1.2, 40); if (F.drunkT === 0) popAt(F, '酔いがさめた', 'mid', 1.3, 50); }
}
function step(ext){   // ext：通信対戦のとき、外から渡す 2 人ぶんの入力
  G.frame++; G.rc = 0;
  var hum0 = ext ? ext[0] : readHuman(0, G.mode === 'cpu'), hum1 = ext ? ext[1] : G.mode === 'cpu' ? null : readHuman(1, false);
  if (G.paused) return;
  dmgLog();
  if (G.defer && G.defer.length){ var dq = G.defer; G.defer = []; dq.forEach(function(d){ if (d.k === 'break') breakScythe(fighters[d.s]); }); }
  // 進行
  G.phaseF++;
  if (G.phase === 'intro'){
    if (G.phaseF === 46 && G.round === 1) fighters.forEach(function(F){ if (F.def.scytheLate && F.scyBroken) popAt(F, '大鎌は発注中（必殺で届く）', 'mid', 1.7, 130); });
    if (G.phaseF === 46){ big('ファイト！'); sfx('whistle_fall', {}); hitSnd('hv'); }
    if (G.phaseF >= 64){ G.phase = 'fight'; }
  }
  // 入力（ヒットストップ中も入力は覚える）
  var F0 = fighters[0], F1 = fighters[1];
  var KK = G.keiko && G.mode === 'cpu' && window.FIGHT_KEIKO;
  var TR = !KK && G.train && G.mode === 'cpu';
  var h1 = F1.ai ? (KK ? KK.think(F1, F0) : TR ? trainThink(F1, F0) : cpuThink(F1, F0)) : hum1;
  if (KK) KK.tick(F0, F1);
  if (TR) trainTick(F0, F1);
  if (F0.ai) hum0 = cpuThink(F0, F1);
  if (KK && KK.demo){ var kd = KK.demo(F0, F1); if (kd) hum0 = kd; }   // けいこのお手本：その間だけ、決まった入力で動かして見せる
  if (G.phase === 'ko'){ var kb = (!F0.ai && hum0 && (hum0.a || hum0.b || hum0.c || hum0.t)) || (!F1.ai && h1 && (h1.a || h1.b || h1.c || h1.t)) ? 1 : 0; if (kb && !G.koHeld && G.phaseF > 50) G.koSkip = 1; G.koHeld = kb; }   // K.O. のあとは、ボタンで先へ進める（押しっぱなしは数えない）
  if (G.phase !== 'fight'){ hum0 = {}; h1 = {}; }
  if (window.FIGHT_LOG && !ext) FIGHT_LOG.frame(encIn(hum0 || {}), encIn(h1 || {}));
  feed(F0.inp, hum0, F0.dir); feed(F1.inp, h1, F1.dir);
  fighters.forEach(function(F){ F.px = F.x; F.py = F.y; });
  if (G.cine){ cineStep(hum0 || {}, h1 || {}); fighters.forEach(shakeTick); return; }   // 3本技の演出中：試合もタイマーも止める
  if (G.stop > 0){ G.stop--; holdBuf(); fighters.forEach(shakeTick); return; }
  if (G.slow > 0){ G.slow--; if ((G.slow % Math.round(1/CM.koSlow)) !== 0){ holdBuf(); fighters.forEach(shakeTick); return; } }
  if (G.ts){ if (--G.ts.t <= 0){ G.ts = null; $('tstop').classList.remove('on'); sfx('chime'); } }
  if (G.conv && G.conv.d && G.phase === 'fight' && G.conv.t % G.conv.e === 0){ var cA = fighters[G.conv.s], cB = cA.oppo;   // 回転寿司：流れてくる皿が、床にいる相手に当たる
    if (cB.y <= 0 && !invuln(cB)){ var chu = hurtBoxes(cB); if (chu.length) contact(cA, cB, { d:G.conv.d, hs:8, bs:0, stop:3, kb:.1, unblock:1, gm:1, sfx:'star' }, chu[0], chu[0], { vx:G.conv.v > 0 ? 1 : -1 }); } }
  if (G.conv && --G.conv.t <= 0) G.conv = null;
  fighters.forEach(statusTick);
  fighters.forEach(tryEscape);
  fighters.forEach(function(F){ update(F); });
  physics();
  fighters.forEach(passiveAura);
  projTick();
  entTick();
  resolveHits();
  // 「1つのハメ」の区切り：食らっていない状態が HAME.free コマ続いたら、コンボ補正・ハメの時間・ハメ中のダメージを 0 に戻す（1〜2コマ動けるだけのつなぎ直しでは戻らない）
  fighters.forEach(function(F){ if (G.ts && G.ts.o !== F) return; if (hamed(F)) F.actT = 0; else F.actT = (F.actT || 0) + 1; if (F.actT >= HAME.free) F.combo = 0; });
  if (G.phase === 'fight'){
    if (G.timer > 0) G.timer--;
    if (G.timer === 0) timeUp();
  }
  if (G.phase === 'ko') koTick();
  fighters.forEach(shakeTick);
}

/* ---- ハメ抜けツッコミ ----
   食らい中・ギャグ中・ダウン前の吹っ飛び中でも、ハリセンが残っていれば Space で必ず抜けられる（タイミングは問わない）。
   ハリセンのアイコンが光っている間に押すと「ハメ返し」：ハメ中に受けたダメージの2倍を返す */
var HAME = { per:3, cycle:64, glow:28, pre:18, min:60, max:400, mul:2, free:12 };   // 【ハメ返しの倍率】mul   // 【ハメ返しの上限】400【1つのハメの区切り】食らっていない状態が 12F 続いたら別のハメ   // 光るのは 36F 目から 28F 間（約0.47秒）。その 18F 前に「せーの」で合図
function hamed(F){ return F.st === 'hit' || F.st === 'gag' || F.st === 'zukko' || F.st === 'fall' || F.st === 'parried' || (F.st === 'atk' && G.ts && G.ts.o !== F); }
function hameGlow(F){ return (F.hameT % HAME.cycle) >= HAME.cycle - HAME.glow; }
function tryEscape(F){
  if (G.phase !== 'fight') return;
  if (!hamed(F) && !(G.ts && G.ts.o !== F)){ F.freeT = (F.freeT || 0) + 1; if (F.freeT > CM.bindFree) F.bindSet = null;   /* 動けるようになって少したつまでは、同じ縛り技は効かないまま（動けた瞬間に重ねる連打も防ぐ） */ if ((F.actT || 0) >= HAME.free){ F.hameT = 0; F.hameDmg = 0; F.hameN = 0; } return; }
  F.hameT = (F.hameT || 0) + 1; F.freeT = 0;
  if (!G.ts && F.hameT % GA.hameEvery === 0) gain(F, GA.hameGain);
  if (F.harisenN > 0 && F.hameT % HAME.cycle === HAME.cycle - HAME.glow - HAME.pre && (F.st === 'gag' || F.combo >= 2 || F.stun - F.sf >= HAME.pre || (G.ts && G.ts.o !== F))) popAt(F, 'せーの', 'mid', 1, HAME.pre);   // 「今！」まで縛られていそうなときだけ合図する
  if (hameGlow(F) && F.hameT % HAME.cycle === HAME.cycle - HAME.glow && F.harisenN > 0) popAt(F, '今！', 'cue', 1.15, HAME.glow);
  if (!(F.inp.at.t && F.inp.frame - F.inp.at.t <= 24) || F.harisenN <= 0) return;   // ヒットストップ中に押しても効くよう、受付は長め
  consume(F.inp, 't');
  var A = F.oppo, glow = hameGlow(F), read = glow && A.st === 'tsuk', perfect = glow && !read;   // read：光っている間にハメる側がツッコミを振っていた（読まれた）→ ハメ返しにならず、ただのハメ抜け。相手もずっこけない
  F.harisenN--; updHarisen(); if (isMe(F) && hintN('out') < 99) hintAdd('out', 99);
  if (G.ts && G.ts.o === A){ G.ts = null; $('tstop').classList.remove('on'); }
  if (F.gag && F.gag.k === 'leave' || Math.abs(F.x) > CM.stageHalf) F.x = Math.sign(F.x)*Math.min(Math.abs(F.x), CM.stageHalf - .3);
  F.obj.visible = true; F.faceCam = 0; F.obj.rotation.z = 0; F.gag = null; F.boing = 0; F.combo = 0; F.jug = 0;
  setSt(F, 'tsukOK', 12); F.vx = 0; if (F.y > 0) F.vy = Math.min(F.vy, 0);
  // ツッコまれた相手はずっこける
  var close = Math.abs(A.x - F.x) < 3.2;
  if (read){ setSt(A, 'tsukOK', 12); A.vx = 0; popAt(A, '読んだ！', 'big', 1.5, 50); gain(A, GA.escape); ev('hameRead'); }
  else if (close && A.st !== 'ko'){ A.st = 'zukko'; A.sf = 0; A.mv = null; A.stun = perfect ? 60 : 34; A.vx = -A.dir*1.2; A.combo = 0; }
  spark(F.x + F.dir*.4, F.y + F.H*.7, 'parry', perfect ? 2.6 : 1.6); sfx('harisen'); hitSnd('parry');
  if (perfect){
    var back = Math.min(HAME.max, Math.max(HAME.min, Math.round((F.hameDmg || 0)*HAME.mul)));
    dcause(A, 'ハメ返し', 8); A.hp = Math.max(0, A.hp - back); A.trailT = 40;
    gain(F, GA.hameBack); big('ハメ返し！'); line(F, pick(F.def.tsukLine)); popAt(A, '-' + back, 'big', 1.2, 60);
    G.stop = 24; G.slow = 40; lines(1.3); flash(3); shakeCam(.1, 20); ev('hameBack'); A.shake = 24; A.shakeAmp = .10; F.shake = 10; F.shakeAmp = .012;
    hpCheck(F, A);
  } else { gain(F, GA.escape); popAt(F, 'ハメ抜け', 'big', 1.3, 50); G.stop = 12; flash(1); shakeCam(.05, 10); ev('hameOut'); if (!read){ A.shake = 12; A.shakeAmp = .06; } }
  F.hameDmg = 0; F.hameN = 0; F.hameT = 0;
}
function updHarisen(){ fighters.forEach(function(F, i){ var el = $('hs' + i); if (!el) return; var c = el.children; for (var k = 0; k < c.length; k++) c[k].className = k < F.harisenN ? 'on' : ''; el.classList.toggle('glow', hamed(F) && hameGlow(F) && F.harisenN > 0); }); }
function update(F){
  var O = F.oppo, inp = F.inp, held = inp.held;
  if (G.ts && G.ts.o !== F) return;   // 時間停止中は止まる
  if (F.autoT > 0) F.autoT--;
  if (F.clearT > 0) F.clearT--;
  F.sf++;
  if (F.st === 'atk') F.mf++;
  if (F.counterable > 0) F.counterable--;
  // 自動で向きを変える（地上で自由なとき）
  if ((actionable(F) || F.st === 'block' || F.st === 'cblock') && onGround(F) && G.phase === 'fight'){
    var nd = O.x >= F.x ? 1 : -1; if (nd !== F.dir && Math.abs(O.x-F.x) > .14){ F.dir = nd; }
  }
  if (G.phase === 'intro' || G.phase === 'end'){ if (F.st !== 'win' && F.st !== 'ko') { F.st = 'idle'; } return; }
  if (G.phase === 'ko' && F.st === 'gag'){ gagTick(F); return; }
  if (G.phase === 'ko'){ if (F.st === 'atk' && F.mf > F.mv.s + F.mv.a + F.mv.r) setSt(F, 'idle'); if (F.st !== 'fall' && F.st !== 'ko' && F.st !== 'win' && F.st !== 'atk' && F.st !== 'down' && onGround(F)) F.st = 'idle'; return; }

  switch (F.st){
    case 'jsq':
      if (pressed(inp, 'c')){ consume(inp, 'c'); F.vy = 0; special(F, 'spB'); break; }
      if (F.sf >= CM.jumpSquat){ F.st = 'air'; F.sf = 0; F.vy = F.def.jumpV; F.vx = F.jdir*F.def.jumpVx; F.airAtk = 0; sfx('step'); }
      break;
    case 'air':
      if (!F.airAtk){
        if (pressed(inp, 'a')){ consume(inp, 'a'); F.airAtk = 1; startMove(F, 'ja'); }
        else if (pressed(inp, 'b') || pressed(inp, 'c')){ consume(inp, 'b'); consume(inp, 'c'); F.airAtk = 1; startMove(F, 'jb'); }
        else if (pressed(inp, 't')){ consume(inp, 't'); startTsuk(F); }
      }
      break;
    case 'atk': atkTick(F); break;
    case 'hit': case 'block': case 'cblock': case 'parried':
      if (onGround(F)) F.vx *= .82;
      if (F.sf >= F.stun) setSt(F, onGround(F) ? (held.d && F.st === 'cblock' ? 'crouch' : 'idle') : 'fall');
      break;
    case 'zukko':
      F.vx *= .8;
      if (F.sf >= F.stun){ setSt(F, 'getup', 0); F.stun = 10; }
      break;
    case 'fall': break;   // 着地で down へ（physics）
    case 'down': if (F.sf >= CM.downF){ setSt(F, 'getup'); F.stun = CM.getupF; } break;
    case 'getup': if (F.sf >= F.stun){ setSt(F, 'idle'); F.jug = 0; } break;
    case 'land': if (F.sf >= CM.landLag) setSt(F, 'idle'); break;
    case 'dash': F.vx = F.dir*F.def.dash; if (F.sf % 5 === 0) smoke(F.x - F.dir*.3, .1, 1, '#d9d4cb');
      if (pressed(inp, 'c') && !held.u && !held.d && F.def.moves.spAd){ consume(inp, 'c'); F.st = 'idle'; F.lastSp = 'spA'; startMove(F, 'spAd'); break; }   // ダッシュ中の必殺（上下なし）は、遠くまで届く投げ
      if (pressed(inp, 'a') || pressed(inp, 'b') || pressed(inp, 'c') || pressed(inp, 't')){ F.st = 'idle'; freeAct(F); break; }
      if (F.sf >= 16){ setSt(F, 'idle'); F.vx = 0; } break;
    case 'tsuk': tsukTick(F); break;
    case 'gag': gagTick(F); break;
    case 'tsukOK': if (F.sf >= F.stun) setSt(F, onGround(F) ? 'idle' : 'air'); break;
    case 'deny': if (F.sf >= GA.deniedF) setSt(F, 'idle'); break;
  }
  if (actionable(F)) freeAct(F);
}
function freeAct(F){
  var inp = F.inp, h = inp.held, O = F.oppo;
  if (G.phase !== 'fight') return;
  // 攻撃
  if (pressed(inp, 't')){ consume(inp, 't'); startTsuk(F); return; }
  if (sp3Want(F) && (F.gauge >= GA.max || inp.at.a === inp.at.b)){ super3(F); return; }   // 3本技：弱＋強。ゲージ不足の「却下」は、ぴったり同時に押したときだけ（連打の暴発で止まらないように）
  if (pressed(inp, 'c')){ consume(inp, 'c'); special(F); return; }
  if (pressed(inp, 'b')){ consume(inp, 'b'); startMove(F, h.d ? 'b2' : 'b5'); return; }
  if (pressed(inp, 'a')){ consume(inp, 'a'); startMove(F, h.d ? 'a2' : 'a5'); return; }
  // ダッシュ（前を2回）：なー
  var fk = F.dir > 0 ? 'r' : 'l';
  if (F.def.dash && inp.at[fk] === inp.frame && inp.frame - (inp.pAt && inp.pAt[fk] || -99) <= 14){ F.st = 'dash'; F.sf = 0; sfx('step_heavy'); smoke(F.x - F.dir*.3, .1, 3, '#d9d4cb'); return; }
  // 移動
  if (h.u){ F.st = 'jsq'; F.sf = 0; F.jdir = inp.f ? F.dir : inp.b ? -F.dir : 0; F.vx = 0; return; }
  if (h.d){ F.st = 'crouch'; F.vx = 0; return; }
  if (inp.f){ F.st = 'walk'; F.vx = F.dir*F.def.walkF; return; }
  if (inp.b){
    var threat = (O.st === 'atk' && Math.abs(O.x-F.x) < 2.4) || projs.some(function(p){ return p.owner !== F && Math.abs(p.x-F.x) < 2.2; });
    if (threat){ F.st = 'guard'; F.vx = 0; return; }
    F.st = 'walk'; F.vx = -F.dir*F.def.walkB; return;
  }
  F.st = 'idle'; F.vx = 0;
}
function special(F, force){
  var inp = F.inp, h = inp.held, k;
  if (force) k = force;
  else if (cmd(inp, CMD.c623) || h.u) k = 'spB';
  else if (cmd(inp, CMD.c236)) k = 'spA';
  else if (cmd(inp, CMD.c214) || inp.f) k = 'spC';
  else if (h.d) k = 'spD';
  else k = 'spA';
  if (F.sealed && F.sealed[k]){ popAt(F, '差し押さえ中', 'big', 1.4, 50); sfx('buzz'); setSt(F, 'hit', 14); F.hitPose = 'hitL'; return; }
  if (F.def.moves[k] && F.def.moves[k].bodyguard){ var bgE = ents.find(function(e){ return e.guardOf === F; }); if (bgE){ bgE.charge = true; popAt(F, 'いけっ', 'mid', 1.4); return; } }
  // 場に残る効果は重ねられない：同じ技の物が残っている間は出せない（モテ期の連打などで相手が何もできなくなるのを防ぐ）
  if (ents.some(function(e){ return e.own === F && e.ownKey === k; }) || (F.def.moves[k] && F.def.moves[k].conveyor && G.conv) || (F.def.moves[k] && F.def.moves[k].proj && !F.def.moves[k].proj.multi && projs.some(function(p){ return p.owner === F; }))){ popAt(F, '稟議中', 'line', 1.3, 40); sfx('buzz'); return; }
  var cost = (F.def.moves[k] && F.def.moves[k].cost) | 0;
  if (cost && F.gauge < cost*GA.unit){ denied(F, F.st === 'atk'); return; }   // ゲージ不足：「却下」
  if (cost){ F.gauge -= cost*GA.unit; hud('cutin', F.side, mvName(F, k), cost); if (cost >= 2) hud('edge', F.side, 40); }   // 出した時点で消費（空振り・ガードでも戻らない）
  F.lastSp = k;
  startMove(F, k);
}
/* ---- 稟議ゲージ ---- */
function gain(F, n){ if (G.phase !== 'fight' || !(n > 0)) return; F.gauge = Math.min(GA.max, (F.gauge || 0) + n); }
function gmv(A, mv, proj){ return !!(mv.gm || mv.cost > 0 || (proj && proj.cost > 0) || (!proj && A.st === 'atk' && A.mv && A.mv.cost > 0)); }   // ゲージ技（とその技が出した物）か。ゲージ技で与えたダメージでは溜まらない
function heal(F, n){ n = Math.max(0, Math.min(n, GA.healCap - (F.healed || 0), CM.hp - F.hp)); F.hp += n; F.healed = (F.healed || 0) + n; return n; }   // 回復は 1 ラウンド合計 healCap まで
function hud(fn, a, b, c){ var H = window.FIGHT_HUD; if (H && typeof H[fn] === 'function' && once('hud' + fn + a)) try { H[fn](a, b, c); } catch (e){} }
function mvName(F, k){ var mv = F.def.moves[k]; if (mv && mv.name) return mv.name; var rows = (D.cmds && D.cmds[F.id]) || []; for (var i = 0; i < rows.length; i++) if (rows[i][0] === k) return rows[i][1]; return ''; }
function denied(F, keep){   // 押して何も起きないボタンを作らない：首を振って「却下」。keep：技の途中（キャンセル）なら文字と音だけで、技は続ける
  if (!keep){ F.st = 'deny'; F.sf = 0; F.mv = null; if (onGround(F)) F.vx = 0; }
  popAt(F, '却下', 'mid', 1.3, 36); sfx('buzz'); hud('denied', F.side); ev('denied');
  if (isMe(F) && !G.keiko && hintN('deny') < 2 && !tipT){ hintAdd('deny'); tip('ハンコ（ゲージ）が足りないと「却下」。必要な数は、ひと休み →「技をみる」', 150); }   // 初めての「却下」には理由を出す
}
function sp3Want(F){   // 弱＋強の同時押し（数フレームのずれは許す）
  var at = F.inp.at; return !!(F.def.moves.sp3 && at.a && at.b && pressed(F.inp, 'a') && pressed(F.inp, 'b') && Math.abs(at.a - at.b) <= GA.sp3Buf);
}
function super3(F){
  var mv = F.def.moves.sp3; consume(F.inp, 'a'); consume(F.inp, 'b');
  if (F.gauge < mv.cost*GA.unit){ denied(F); return; }
  F.gauge -= mv.cost*GA.unit; startMove(F, 'sp3'); hud('cutin', F.side, mv.name, 3); sfx('alarm'); ev('sp3');
}
function atkTick(F){
  var mv = F.mv, inp = F.inp, en0 = ents.length;
  // 弱・強の出始めにもう片方を押したら 3本技へ切り替える（同時押しの猶予。ゲージが足りるときだけ）
  if (F.mf <= GA.sp3Buf && !F.hitAny && onGround(F) && F.gauge >= GA.max && F.def.moves.sp3 && (((F.mvKey === 'a5' || F.mvKey === 'a2') && pressed(inp, 'b')) || ((F.mvKey === 'b5' || F.mvKey === 'b2') && pressed(inp, 'a')))){ super3(F); return; }
  if (mv.go){ if (F.mf >= mv.go[0] && F.mf < mv.go[1]) F.vx = F.dir*mv.go[2]; else if (onGround(F)) F.vx *= .7; }
  else if (onGround(F) && !mv.air) F.vx *= .7;
  if (mv.lift && F.mf === mv.lift[0]){ F.vy = Math.sqrt(2*CM.gUp*mv.lift[2]); }
  if (mv.proj && F.mf === mv.s && !F.spawned){ F.spawned = 1; spawnProj(F, mv); }
  if (F.mf === mv.s){ if (mv.summon) spawnSummon(F, mv.summon); if (mv.gift) spawnGift(F); if (mv.bill){ spawnBill(F); newScythe(F); } if (mv.beam) spawnBeam(F, mv); if (mv.fall) spawnFall(F, mv.fall); if (mv.aura) bijo(F, F.def[mv.aura]); if (mv.kako) kakoOn(F); if (mv.buff) buffOn(F, mv); }
  if (mv.warp && F.mf === mv.s - 2) warp(F);
  if (F.mf === mv.s){
    var O2 = F.oppo;
    if (mv.timestop){ G.ts = { o:F, t:mv.timestop }; $('tstop').classList.add('on'); big('時よ止まれ', 'sm'); sfx('blackout'); flash(2); }
    if (mv.cut) salaryCut(F, mv);
    if (mv.mosaic){ var hm = hurtBoxes(O2); if (hm.length){ F.hitN++; contact(F, O2, { d:20, hs:16, bs:0, stop:10, kb:.2, boke:1, unblock:1, mosaic:mv.mosaic, sfx:'md' }, hm[0], hm[0], null); } }
    if (mv.pull){ var hp2 = hurtBoxes(O2); if (hp2.length){ F.hitN++; contact(F, O2, { d:0, hs:10, bs:0, stop:8, kb:0, boke:1, unblock:1, gag:'pulled', pullF:mv.pull, pop:'今行きます〜', sfx:'lt' }, hp2[0], hp2[0], null); } }
    if (mv.autoTsuk){ F.autoT = mv.autoTsuk; popAt(F, 'オートツッコミ', 'mid', 1.4, 50); sfx('harisen_swing'); }
    if (mv.conveyor) conveyorOn(F, mv);
    if (mv.clear){ F.clearT = mv.clear; popAt(F, '(*´艸`)', 'big', 1.3, 50); }
    if (mv.gacha) gacha(F);
    if (mv.bodyguard) bodyguard(F, mv);
    if (mv.hearts) hearts(F, mv);
    for (var ei = en0; ei < ents.length; ei++){ ents[ei].own = F; ents[ei].ownKey = F.mvKey; ents[ei].cost = mv.cost | 0; }   // 場に残る物に持ち主と技を記す（重ねがけの禁止に使う）
  }
  if (mv.catchStance && F.mf >= mv.s && F.mf < mv.s + mv.a){ var O3 = F.oppo; if (Math.abs(O3.x - F.x) < .95 && onGround(O3) && O3.st !== 'gag'){ var hc = hurtBoxes(O3); if (hc.length){ popAt(F, 'つかまえた', 'mid', 1.5); contact(F, O3, F.def.catchMv, hc[0], hc[0], null); F.mf = mv.s + mv.a; } } }
  if (mv.nori && F.noriDmg > 0){ F.noriT = (F.noriT || 22) - 1; if (F.noriT <= 0 || F.mf >= mv.s + mv.a){ noriBack(F); } }
  if (mv.proj && mv.proj.multi && F.mf > mv.s && mv.proj.multi.indexOf(F.mf - mv.s) >= 0) spawnProj(F, mv);
  if (mv.counter && F.mf === mv.s && mv.reflect) { var kt = textPlane('(°д° )!!', .7, '#ffffff', '#1b2130'); kt.position.set(F.x + F.dir*.55, 1.1, .4); addFx(kt, mv.a, function(f, L){ kt.position.x = F.x + F.dir*.55; kt.scale.setScalar(1 + Math.sin(f*.3)*.05); }); }
  if (mv.sleep && F.mf >= mv.s && F.mf < mv.s + mv.a){ if (mv.heal && (F.mf - mv.s) % (mv.healEvery || 1) === 0) heal(F, 1); if ((F.mf - mv.s) % 36 === 0) popAt(F, 'Zzz', 'mid', .45, 34); }
  if (mv.summon === 'kunchi' && F.mf === 6) line(F, '社長命令です');
  if (mv.qmark && F.mf === 3) spawnQ(F);
  if (mv.omoroi){ if (F.mf === mv.s - 12) line(F, 'おもろい'); if (F.mf === mv.s){ var O = F.oppo, hu = hurtBoxes(O); if (hu.length && G.phase === 'fight'){ F.hitN++; contact(F, O, mv, hu[0], hu[0], null); } } }
  if (mv.armor && mv.hits && F.mf === mv.s + mv.a + 4) line(F, '失礼しました');
  // キャンセル（当たった・ガードされた通常技を必殺技へ）
  if (mv.cancel && F.hitAny && F.mf <= mv.s + mv.a + 8 && pressed(inp, 'c')){ consume(inp, 'c'); special(F); return; }
  var total = mv.s + mv.a + mv.r;
  if (F.mf >= total){
    if (mv.air && !onGround(F)){ F.st = 'air'; F.mv = null; F.airAtk = 1; return; }
    setSt(F, mv.crouch && inp.held.d ? 'crouch' : 'idle');
  }
}
function startTsuk(F){ ev('tsuk'); F.st = 'tsuk'; F.sf = 0; F.tsukAuto = 0; F.tsukR = 0; F.mv = null; F.tsukHit = 0; if (onGround(F)) F.vx = 0; sfx('harisen_swing'); }
function tsukTick(F){
  var ts = CM.tsuk;
  if (F.sf === ts.s + tsA(F)){ hitSnd('whiff'); sfx('harisen_whiff'); F.tsukR = F.def.reproWhiffR && F.oppo.reproT > 0 ? F.def.reproWhiffR : ts.r; F.counterable = F.tsukR; }   // 再現待ちの相手に空振ると隙が大きい
  if (F.sf >= ts.s + tsA(F) + (F.tsukR || ts.r)) setSt(F, onGround(F) ? 'idle' : 'air');
}
function tsA(F){ return F.def.tsukA || CM.tsuk.a; }
function tsukActive(F){ return F.st === 'tsuk' && F.sf >= CM.tsuk.s && F.sf < CM.tsuk.s + tsA(F); }

function physics(){
  fighters.forEach(function(F){
    if (F.st === 'gag') return;   // ギャグ中は gagTick が動かす
    var air = F.y > 0 || F.vy > 0;
    if (G.ts && G.ts.o !== F) return;   // 時間停止中
    if (F.st === 'walk' || F.st === 'idle' || F.st === 'guard' || F.st === 'crouch'){ if (!(F.st === 'walk')) F.vx = 0; }
    if (G.conv && G.conv.t > 0 && F.y <= 0 && F.st !== 'down' && F.st !== 'ko') F.x += G.conv.v*DT;   // 回転寿司
    F.x += F.vx*DT;
    if (air){
      F.y += F.vy*DT; F.vy -= (F.vy > 0 ? (F.def.gUp || CM.gUp) : (F.def.gDown || CM.gDown))*DT;
      if (F.y <= 0){ F.y = 0; F.vy = 0; landed(F); }
    }
    F.x = Math.max(-CM.stageHalf, Math.min(CM.stageHalf, F.x));
  });
  var A = fighters[0], B = fighters[1];
  // 画面の外に出ない
  var sep = B.x - A.x;
  if (Math.abs(sep) > CM.maxSep && A.st !== 'gag' && B.st !== 'gag'){ var ex = (Math.abs(sep) - CM.maxSep)/2*Math.sign(sep); A.x += ex; B.x -= ex; }
  // 押し合い（どちらも低いとき）
  var bothLow = A.y < A.H*.55 && B.y < B.H*.55 && A.st !== 'down' && B.st !== 'down' && A.st !== 'ko' && B.st !== 'ko' && A.st !== 'gag' && B.st !== 'gag';
  if (bothLow){
    var d = B.x - A.x, need = CM.push*2;
    if (Math.abs(d) < need){
      var s = d === 0 ? (A.dir > 0 ? 1 : -1) : Math.sign(d), push = (need - Math.abs(d))/2;
      A.x -= s*push; B.x += s*push;
      [A, B].forEach(function(F){ if (F.x > CM.stageHalf){ var o = F.x-CM.stageHalf; F.x = CM.stageHalf; (F === A ? B : A).x -= o; } if (F.x < -CM.stageHalf){ var o2 = -CM.stageHalf-F.x; F.x = -CM.stageHalf; (F === A ? B : A).x += o2; } });
    }
  }
}
function landed(F){
  if (F.st === 'air' || (F.st === 'atk' && F.mv.air)){ setSt(F, 'land'); F.vx = 0; sfx('step'); return; }
  if (F.st === 'atk' && F.mv.lift){ F.vx = 0; return; }
  if (F.st === 'fall'){ if (G.phase === 'ko' && G.ko === F){ setSt(F, 'ko'); F.vx = 0; sfx('bounce'); shakeCam(.06, 10); return; } setSt(F, 'down'); F.vx = 0; sfx('bounce'); shakeCam(.04, 8); return; }
  if (F.st === 'hit' || F.st === 'parried' || F.st === 'tsuk' || F.st === 'tsukOK' || F.st === 'zukko'){ F.vx *= .5; return; }
  if (F.st === 'jsq') return;
  setSt(F, 'idle');
}

/* ---------- 当たり ---------- */
function resolveHits(){
  var ev = [];
  fighters.forEach(function(A){
    var hb = hitBox(A); if (!hb) return; var B = A.oppo;
    var hurts = hurtBoxes(B); for (var i = 0; i < hurts.length; i++) if (overlap(hb, hurts[i])){ ev.push([A, B, hb, hurts[i], A.mv]); break; }
  });
  ev.forEach(function(e){ contact(e[0], e[1], e[4], e[2], e[3], null); });   // 相打ち：当たった瞬間の技で両方とも処理する
}
window.__ev = {};
function ev(k){ window.__ev[k] = (window.__ev[k] || 0) + 1; }
/* ---- ふりかえり用の記録：だれが・どの技で・いくつ減らしたか（結果の画面の「決まり手」に使う） ----
   体力が減った原因は dcause で札を付け、減った量は毎フレーム体力の差から拾う（どこで減っても漏れない）。fl：1 ボケ 2 飛び道具 4 3本技 8 ハメ返し 16 ツッコミ 32 じわじわ */
var NORM_NAME = { a5:'弱', a2:'しゃがみ弱', b5:'強', b2:'しゃがみ強', ja:'ジャンプ弱', jb:'ジャンプ強' };
function mvLabel(A, mv, proj){ var k = A.mvKey; if (NORM_NAME[k] && !(proj && proj.mv && proj.mv.name)) return NORM_NAME[k]; if (proj && proj.mv && proj.mv.name) return proj.mv.name;
  var r = ((D.cmds && D.cmds[A.id]) || []).filter(function(x){ return x[0] === k; })[0]; return (r ? r[1] : (mv && mv.name) || '必殺') + (k === 'sp3' ? '（3本技）' : ''); }
function dcause(V, name, fl){ if (!G.dc) G.dc = [null, null]; G.dc[V.side] = { n:name, f:G.frame, fl:fl | 0 }; }
function dmgLog(){ if (!fighters.length) return; var L = G.dlog || (G.dlog = []);
  fighters.forEach(function(F){ var p = F.hpPrev == null ? F.hp : F.hpPrev;
    if (F.hp < p){ var c = G.dc && G.dc[F.side], O = F.oppo, ok = c && G.frame - c.f <= 3;
      L.push({ r:G.round, t:Math.ceil(G.timer/60), f:G.frame, v:F.side, n:ok ? c.n : (O && O.st === 'atk' && O.mv ? mvLabel(O, O.mv, null) : 'その他'), fl:ok ? c.fl : 0, d:p - F.hp, h:F.hp }); if (L.length > 240) L.shift(); }
    F.hpPrev = F.hp; }); }
function contact(A, B, mv, hb, hu, proj){
  if (!mv) return;
  if (proj && proj.kind === 'boomerang' && mv.ret && Math.sign(proj.vx) !== proj.dir0){ mv = Object.assign({}, mv, mv.ret); if (mv.pullTo != null) mv.kb = Math.max(0, Math.abs(B.x - A.x) - mv.pullTo)*5.06; }
  else if (proj && proj.kind === 'boomerang' && mv.out && Math.sign(proj.vx) === proj.dir0){ mv = Object.assign({}, mv, mv.out, { pullIn:1 }); if (mv.pullTo != null) mv.kb = Math.max(0, Math.abs(B.x - A.x) - mv.pullTo)*5.06; }   // 行きのコントローラー：これも巻き取る（飛ぶ向きと逆へ引く）   // pullTo：のけぞりの滑りで、持ち主の前 pullTo m に止まる（減速 .82/F から逆算）   // 戻りのコントローラー：持ち主のほうへ引き寄せる
  // 当てた側の記録
  if (!proj){ A.hitN++; A.lastHit = A.mf; A.hitAny = 1; }
  var px = (Math.max(hb[0], hu[0]) + Math.min(hb[1], hu[1]))/2, py = (Math.max(hb[2], hu[2]) + Math.min(hb[3], hu[3]))/2;
  // オートツッコミ（ひへい）
  if (B.autoT > 0 && mv.boke && (actionable(B) || B.st === 'block' || B.st === 'cblock' || B.st === 'guard')){ B.st = 'tsuk'; B.sf = CM.tsuk.s; B.tsukAuto = 1; B.tsukR = 0; popAt(B, 'オート', 'mid', 1.6, 30); }
  // ノリツッコミの構え：殴られても耐える（あとで倍返し）
  if (!mv.sp3 && B.st === 'atk' && B.mv.nori && B.mf >= B.mv.s && B.mf < B.mv.s + B.mv.a){   // 3本技の始動は、構え・アーマーでは止められない（ガード・ツッコミ・よける）
    var nd = Math.round(mv.d*(A.smallT > 0 ? .6 : 1)/(B.def.hpMul || 1)); B.hp = Math.max(0, B.hp - nd); B.noriDmg = (B.noriDmg || 0) + nd; B.combo = 0;
    popAt(B, 'せやな〜', 'big', 1.4, 40); spark(px, py, 'hit', mv.d/80); hitSnd(mv.sfx || 'md'); G.stop = 8; B.shake = 8; B.shakeAmp = .04; hpCheck(A, B); return;
  }
  // 名乗っている なー に殴りかかると、つかまれる
  if (!proj && !mv.sp3 && B.st === 'atk' && B.mv.catchStance && B.mf >= B.mv.s && B.mf < B.mv.s + B.mv.a){ popAt(B, 'つかまえた', 'mid', 1.5); var hcx = hurtBoxes(A); B.mf = B.mv.s + B.mv.a; if (hcx.length) contact(B, A, B.def.catchMv, hcx[0], hcx[0], null); return; }
  // ツッコミ
  if (tsukActive(B)){ ev(mv.boke ? 'parryBoke' : 'parryNorm'); parry(A, B, mv, proj, px, py); return; }
  // 寝ている社長を殴ると、寝返りで反撃される（飛び道具は上を通る）
  var stance = !mv.sp3 && B.st === 'atk' && (B.mv.sleep || B.mv.counter) && B.mf >= B.mv.s && B.mf < B.mv.s + B.mv.a;
  if (stance && proj && B.mv.reflect){ proj.owner = B; proj.vx = -proj.vx*1.3; proj.d = Math.round(proj.d*1.2); popAt(B, '跳ね返し', 'big', 1.5); spark(px, py, 'block', 1.4); hitSnd('block'); G.stop = 8; return; }
  if (stance && !proj && !tsukActive(B)){
    var cm = B.def[B.mv.cmv || 'roll'];
    popAt(B, B.mv.sleep ? 'ねがえり' : '反撃', 'big', B.mv.sleep ? .7 : 1.5); setSt(B, B.mv.sleep ? 'getup' : 'tsukOK', 14); var hu2 = hurtBoxes(A); if (hu2.length) contact(B, A, cm, hu2[0], hu2[0], null); return;
  }
  if (mv.grab && !onGround(B)) return;
  // アーマー（たなかっぱ：動じない）
  // 稟議の通った技（ゲージを使う技）は、出るまで殴られても止まらない（ダメージは半分受ける）。止められるのはツッコミ・ガード・よける
  if (!mv.sp3 && B.st === 'atk' && B.mv.cost >= 1 && CM.gaugeArmor && B.mf < B.mv.s){
    B.hp = Math.max(1, B.hp - Math.round(mv.d*.5/(B.def.hpMul || 1))); G.stop = 6; B.shake = 6; B.shakeAmp = .04; spark(px, py, 'armor', 1); hitSnd('block'); popAt(B, '決裁中', 'blue', 1.5, 30); return;
  }
  if (!mv.sp3 && B.st === 'atk' && B.mv.armor && B.mf < B.mv.s && !B.armorUsed){
    B.armorUsed = 1; B.hp -= Math.round(mv.d*.5); G.stop = 8; B.shake = 8; B.shakeAmp = .05; spark(px, py, 'armor', 1); hitSnd('block'); popAt(B, '動じない', 'blue', 1.5); hpCheck(A, B); return;
  }
  var dirAB = A.x <= B.x ? 1 : -1; if (proj) dirAB = proj.vx > 0 ? 1 : -1; if (mv.pullIn) dirAB = -dirAB;
  var held = B.inp.held, back = dirAB > 0 ? held.r : held.l; if (proj && proj.kind === 'boomerang' && mv.pullIn) back = A.x <= B.x ? held.r : held.l;   // コントローラー投げの行きは、持ち主から離れる向きでガードできる。戻りは背中から来るので、飛んでくる向きに合わせてガードする（めくり）
  var canBlock = !mv.unblock && !(mv.reproUnblock && B.reproT > 0) && onGround(B) && (actionable(B) || B.st === 'block' || B.st === 'cblock' || B.st === 'guard') && back;
  if (!proj && mv.blade && !A.paperUsed){ A.paperUsed = 1; paperHit(A); }   // 大鎌の耐久は1技につき1だけ減る（連打でも1）
  var low = !!mv.low, over = !!mv.over;
  if (canBlock && !(low && !held.d) && !(over && held.d)){
    setSt(B, held.d ? 'cblock' : 'block', mv.bs); B.vx = dirAB*mv.kb*2.4;
    if (Math.abs(B.x) >= CM.stageHalf - .05 && !proj) A.vx = -dirAB*mv.kb*2;
    G.stop = Math.round(mv.stop*.7); B.shake = G.stop; B.shakeAmp = .03; A.shake = G.stop; A.shakeAmp = .008;
    if (!G.ts && !gmv(A, mv, proj)) gain(A, mv.d*GA.block);
    ev('block'); spark(px, py, 'block', mv.d/80); hitSnd('block'); if (mv.sfx === 'blade') sfx('sword_clang');
    return;
  }
  // 落ちている途中の相手を拾えるのは juggleMax 回まで（連続で当たる技は1回と数える）。超えたら、着地するまで当たらない
  if (B.st === 'fall' && !mv.sp3){ var jid = proj ? 'p' + (proj.uid || (proj.uid = (G.uidc = (G.uidc || 0) + 1))) : 'm' + A.mvId; if (B.jugId !== jid){ if (B.jug >= CM.juggleMax){ B.jug = CM.juggleMax + 1; popAt(B, 'もう拾えない', 'mid', 1.4, 34); ev('jugMax'); return; } B.jug++; B.jugId = jid; } }
  // 食らい（ギャグの最中に殴られたら、見た目を戻してから次のハメへ）
  if (B.st === 'gag'){ B.obj.visible = true; B.faceCam = 0; B.obj.rotation.z = 0; B.gag = null; if (B.y > .05) B.vy = 0; }
  if (mv.sp3 && !proj){   // 3本技の始動が当たった：「決裁印ドン」の止めのあと演出へ（ダメージは演出の終わりに入る）
    var ca = A.hp <= CM.hp*(CG.caUnder || 0) ? CG.caMul : 1, d3 = Math.round(Math.max(CG.dmgMin, Math.round(CG.dmg*CM.scale[Math.min(B.combo, CM.scale.length-1)]))*ca); if (ca > 1){ popAt(A, '逆境！', 'big', 1.6, 60); ev('ca'); }   // 逆境：体力が caUnder 以下なら 3本技の威力が上がる
    setSt(B, 'hit', 9999); B.hitPose = 'hitH'; B.vx = 0; B.vy = 0; A.vx = 0; B.shake = CG.stampF; B.shakeAmp = .09; A.shake = CG.stampF; A.shakeAmp = .012;
    spark(px, py, 'parry', 1.5); hitSnd('hv'); sfx('bounce'); big('決裁'); flash(2); shakeCam(.1, 12); lines(1.2); ev('sp3hit');
    cineBegin(A, B, d3); return;
  }
  if (B.def.debugMv && A.reproT > 0){ A.reproT = 0; }   // ひへいが殴られたら、相手の再現待ちは解ける
  if (mv.repro && proj && B.hp > 0){ B.reproT = mv.repro; ev('repro'); var rp = popAt(B, '再現お願いします', 'mid', 1.55, mv.repro); if (rp.el) rp.el.style.color = '#6fd3ff'; }
  var counter = (B.st === 'atk' && B.mf < B.mv.s) || B.counterable > 0;
  var n = B.combo, sc = CM.scale[Math.min(n, CM.scale.length-1)];
  if (mv.shrink || mv.gag === 'pulled') sc = 1;
  var dmg = Math.round(mv.d*sc*(counter ? CM.counterMul : 1)*(A.bigT > 0 && !proj ? A.def.bigDmg : 1)*(A.drunkT > 0 ? A.def.drunkDmg : 1)*(A.smallT > 0 ? .6 : 1)*(B.smallT > 0 ? (CM.smallTaken || 1) : 1)*(A.clearT > 0 && !proj && A.def.clearDmg ? A.def.clearDmg : 1)/(B.def.hpMul || 1));
  if (A.clearT > 0 && !proj && A.def.clearDmg){ A.clearT = 0; popAt(A, '不意打ち！', 'mid', 1.5, 40); }   // 透明からの一撃は強い。当てたら姿が見える
  var lb = mvLabel(A, mv, proj), iid = proj ? 'p' + (proj.uid || (proj.uid = (G.uidc = (G.uidc || 0) + 1))) : 'm' + A.mvId;
  dcause(B, lb, (mv.boke ? 1 : 0) | (proj ? 2 : 0));
  /* 同じ縛り技は、1つのハメの中で1回だけ効く。縛られている最中にもう一度当てても、のけぞりは短く、縛りは付かない（1つの技の連打で縛り続けるのを防ぐ。別の技でつなぐハメはそのまま） */
  var binds = !!(mv.gag || mv.kinteki || (mv.hs || 0) >= CM.bindHs), bs0 = B.bindSet || (B.bindSet = {});
  if (binds && bs0[lb] && bs0[lb] !== iid && !mv.sp3){ mv = Object.assign({}, mv, { gag:null, kinteki:0, hook:0, hs:CM.bindRepHs }); popAt(B, 'もう効かない', 'mid', 1.4, 34); ev('bindRep'); }
  else if (binds) bs0[lb] = iid;
  B.hp = Math.max(0, B.hp - dmg); B.combo++; B.hameDmg = (B.hameDmg || 0) + dmg; if (mv.gag || mv.mosaic || mv.shrink) B.hameN = (B.hameN || 0) + 1; B.comboT = 70; B.trailT = 40;
  if (!G.ts){ if (!gmv(A, mv, proj)) gain(A, dmg*GA.hit); gain(B, dmg*GA.hurt); }
  ev('hit'); if (counter){ ev('counter'); popAt(B, 'カウンター', 'mid', 1.9); }
  var lastHit = mv.hits && A.hitN >= mv.hits[1];
  var kd = mv.kd || (mv.kdLast && lastHit) || mv.launch || !onGround(B) || B.st === 'fall' || B.hp <= 0;
  if (mv.www) popAt(B, 'www', 'mid', 1.05, 80);
  if (mv.mosaic) mosaicOn(B, mv.mosaic);
  if (mv.seal) sealIt(B);
  if (mv.shrink){ B.smallT = mv.shrink; popAt(B, mv.pop || 'ちっちゃくなった', 'big', 1.2, 60); }
  if (mv.kinteki){ popAt(B, '……', 'big', 1.25, 60); popAt(A, '……', 'mid', 1.3, 60); B.hitPose = 'hitL'; }
  if (B.def.revive && !B.revived && B.hp > 0 && B.hp < B.def.revive.under){ B.revived = 1; B.hp += B.def.revive.heal; line(B, B.def.revive.line); sfx('chime'); }
  if (mv.gag && !(mv.hits && !lastHit)){ startGag(B, mv.gag, A, dirAB, mv); }
  else if (kd){
    setSt(B, 'fall'); B.vy = mv.launch ? mv.launch*(B.jug > 1 ? .6 : 1) : CM.fallVy + (B.y > 0 ? 1 : 0); B.vx = dirAB*CM.fallVx*(mv.kb || 1)*.6; if (B.y <= 0) B.y = .01;
  } else {
    var pose = mv.kinteki ? 'hitL' : crouching(B) ? 'hitC' : low ? 'hitL' : 'hitH';
    setSt(B, 'hit', mv.hs); B.hitPose = pose; B.vx = mv.hook ? -dirAB*mv.hook : dirAB*mv.kb*2.6;   // hook：手前に引き寄せる（たなかっぱの大鎌）
    if (Math.abs(B.x) >= CM.stageHalf - .05 && !proj) A.vx = -dirAB*mv.kb*2;
  }
  G.stop = mv.stop + (counter ? 3 : 0); B.shake = G.stop; B.shakeAmp = .045 + mv.d/2600; A.shake = G.stop; A.shakeAmp = .01;
  if (mv.kinteki){ G.stop += 6; hitSnd('lt'); } else { spark(px, py, 'hit', mv.d/80 * (counter ? 1.3 : 1)); hitSnd(mv.sfx || 'md'); } if (mv.d >= 90) { shakeCam(.035 + mv.d/4000, 12); flash(mv.d >= 110 ? 2 : 1); }
  hpCheck(A, B);
}
function parry(A, B, mv, proj, px, py){
  var ts = CM.tsuk;
  B.st = 'tsukOK'; B.sf = 0; B.vx = 0;
  if (proj && proj.onParry){ gain(B, GA.reflect + ((proj.cost | 0) >= 2 ? GA.tsuk2.gain : 0)); B.stun = ts.normRec + 4; G.stop = 14; spark(px, py, 'parry', 1.8); sfx('harisen'); hitSnd('parry'); shakeCam(.06, 12); flash(2); proj.onParry(B); return; }
  if (!proj && mv.blade && A.def.scythe) (G.defer = G.defer || []).push({ k:'break', s:A.side });   // 次のフレームで折れる
  if (proj){
    gain(B, GA.reflect); proj.owner = B; proj.vx = -proj.vx*ts.reflect; proj.reflected = 1; proj.d = Math.round(proj.d*1.3);
    B.stun = ts.normRec + 4; G.stop = 12; spark(px, py, 'parry', 1.4); sfx('harisen'); hitSnd('parry'); popAt(B, '打ち返し！', 'big', 1.7); shakeCam(.05, 10); flash(1);
    return;
  }
  if (A.reproT > 0 && B.def.debugMv && !B.tsukAuto){   // 再現待ちの相手に自分でツッコんだ（ひへい）
    A.reproT = 0; B.stun = ts.myRec; var hd = hurtBoxes(A); line(B, 'デバック完了です'); if (hd.length) contact(B, A, B.def.debugMv, hd[0], hd[0], null); ev('debugDone'); return;
  }
  if (mv.boke){
    var tier = mv.cost != null ? mv.cost | 0 : (A.st === 'atk' && A.mv ? A.mv.cost | 0 : 0), pen = tier >= 3 ? GA.tsuk3 : tier === 2 ? GA.tsuk2 : null;   // 大きい技ほど、ツッコまれたときの罰が重い
    gain(B, GA.zukko + (pen ? pen.gain : 0));
    dcause(A, 'ツッコミ', 16); A.st = 'zukko'; A.sf = 0; A.stun = pen ? pen.zukko : ts.zukko; A.mv = null; A.vx = -B.dir*1.2; A.hp = Math.max(1, A.hp - ts.d); A.combo = 1; A.comboT = 90;
    B.stun = ts.myRec;
    G.stop = ts.stopOK; B.shake = 6; B.shakeAmp = .012; A.shake = ts.stopOK; A.shakeAmp = .07;
    spark(px, py, 'parry', 2.2); sfx('harisen'); hitSnd('parry'); if (once('zk')) setTimeout(function(){ sfx('stars'); sfx('slip'); }, 160);
    popAt(A, tier >= 3 ? '却下' : 'ずこーっ', 'big', 1.2); if (tier >= 3) hud('denied', A.side); line(B, pick(B.def.tsukLine)); lines(1); flash(3); shakeCam(.08, 18);
    G.parryDone = true; tip('', 0);
  } else {
    A.st = 'parried'; A.sf = 0; A.stun = ts.parried; A.mv = null; A.vx = -B.dir*2.2;
    B.stun = ts.normRec; G.stop = ts.stopNorm; A.shake = 9; A.shakeAmp = .04;
    spark(px, py, 'parry', 1.1); sfx('harisen'); popAt(B, 'ツッコミ', 'mid', 1.7);
  }
}
function hpCheck(A, B){
  if (G.train && G.mode === 'cpu'){ if (B.hp <= 0) B.hp = 1; return; }   // トレーニング：K.O. にならない
  if (B.hp > 0 || G.phase !== 'fight') return;
  G.phase = 'ko'; G.phaseF = 0; G.ko = B; G.winner = A; G.koHeld = 1; G.koSkip = 0;
  if (B.st !== 'gag' && B.st !== 'fall'){ setSt(B, 'fall'); B.vy = 6.5; B.vx = (A.x <= B.x ? 1 : -1)*3; B.y = Math.max(B.y, .01); }
  G.stop = 34; G.slow = CM.koSlowF; B.shake = 34; B.shakeAmp = .09;
  big('K.O.'); flash(4); lines(1.4); shakeCam(.12, 24); sfx('explosion'); hitSnd('hv');
}
function timeUp(){
  if (G.phase !== 'fight') return;
  var A = fighters[0], B = fighters[1];
  G.phase = 'ko'; G.phaseF = 0; G.koHeld = 1; G.koSkip = 0; big('タイムアップ', 'sm');
  if (A.hp === B.hp){ G.winner = null; G.ko = null; } else { G.winner = A.hp > B.hp ? A : B; G.ko = G.winner.oppo; }
  G.timeup = 1;
}
function koTick(){
  var f = G.phaseF, L = G.ko, W = G.winner;
  if (G.koSkip){ G.koSkip = 0; if (f < 149 && !G.koCine){ G.phaseF = 149; G.slow = 0; G.stop = 0; return; } if (f > 180 && f < 289){ G.phaseF = 289; return; } }   // 1回目：勝ちポーズへ。2回目：次のラウンド（結果）へ
  if (f === 60 && fighters.some(function(F){ return !F.ai; })) hud('koHint', 0);
  if (L && L.st === 'ko' && !G.tarai && !G.timeup && !G.koCine){ dropTarai(L); }   // 3本技で決めたときはタライを省く（紙吹雪だけ）
  if (G.tarai) taraiTick();
  if (f === 150){
    if (W){ W.st = 'win'; W.sf = 0; W.faceCam = 1; line(W, pick(W.def.winLine)); confetti(W); sfx('laugh'); }
    else big('ひきわけ', 'sm');
  }
  if (f === 150 && W) W.wins++;
  if (f === 150 && L && W && W.wins < CM.winRounds && !G.keiko) koWhy(L);   // 試合が決まったラウンドは、結果の画面に出す
  if (f === 150) updWins();
  if (f >= 290){
    G.timeup = 0;
    var done = fighters.some(function(F){ return F.wins >= CM.winRounds; });
    if (done){ G.phase = 'end'; G.endF = G.frame; if (window.FIGHT_LOG && !NT) FIGHT_LOG.end({ wins:fighters.map(function(F){ return F.wins; }), hp:fighters.map(function(F){ return F.hp; }), f:G.frame }); if (NT) NT.over = true; else result(); }
    else { if (L && W) L.gauge = Math.min(GA.max, (L.gauge || 0) + GA.roundLoss); G.round++; startRound(); }   // ラウンドを落とした側は次の開始時に＋（ゲージは持ち越し）
  }
}

/* ---------- 飛び道具 ---------- */
var starGeo = (function(){ var s = new T.Shape(); for (var i = 0; i < 10; i++){ var r = i % 2 ? .45 : 1, a = PI/2 + i*PI/5; if (i) s.lineTo(Math.cos(a)*r, Math.sin(a)*r); else s.moveTo(Math.cos(a)*r, Math.sin(a)*r); } s.closePath(); return new T.ExtrudeGeometry(s, { depth:.25, bevelEnabled:false }); })();
function spawnProj(F, mv){
  if (!mv.proj.multi && projs.some(function(p){ return p.owner === F; })){ popAt(F, '稟議中', 'line', 1.3, 40); return; }
  var pr = mv.proj, g = new T.Group();
  if (pr.kind === 'boomerang'){
    var ct = makeTool('controller'); ct.scale.setScalar(1.8); g.add(ct);
    var pb = { owner:F, x:F.x + F.dir*.6, y:pr.y, vx:F.dir*pr.v, r:pr.r, life:9999, d:mv.d, mv:mv, g:g, kind:'boomerang', dir0:F.dir, acc:pr.v/.55, lastDir:F.dir, hitDir:0 };
    g.position.set(pb.x, pb.y, .2); scene.add(g); projs.push(pb); hitSnd('md'); return;
  }
  if (pr.kind === 'text'){
    var vr = pr.variants ? pr.variants[(F.txtI = ((F.txtI || 0) + 1)) % pr.variants.length] : pr;
    var tx0 = vr.texts ? vr.texts[(F.txtI = ((F.txtI || 0) + 1)) % vr.texts.length] : vr.text;
    var tp = textPlane(tx0, vr.size || .45, vr.color || '#ffffff', '#1b2130'); g.add(tp); g.userData.wt = tp;
    var p4 = { owner:F, x:F.x + F.dir*.6, y:vr.y || 1.2, vx:F.dir*vr.v, r:vr.r, life:vr.life, d:mv.d, mv:mv, g:g, kind:'text' };
    if (vr.vy){ p4.vy = vr.vy; p4.g2 = vr.g; }
    g.position.set(p4.x, p4.y, .2); scene.add(g); projs.push(p4); hitSnd('lt'); return;
  }
  if (pr.kind === 'don' || pr.kind === 'wtext'){
    if (pr.kind === 'don'){
      var pts = []; [[0,0],[.5,0],[.62,.06],[.9,.62],[.95,.66]].forEach(function(q){ pts.push(new T.Vector2(q[0], q[1])); });
      var bowl = outl(new T.Mesh(new T.LatheGeometry(pts, 24), toon('#e8e2d4', { side:T.DoubleSide })), .015), din = new T.Group(); din.add(bowl);
      var band = new T.Mesh(new T.CylinderGeometry(.93, .78, .14, 24, 1, true), toon('#c8343a', { side:T.DoubleSide })); band.position.y = .42; din.add(band);
      var rice = new T.Mesh(new T.SphereGeometry(.88, 18, 8, 0, PI*2, 0, PI/2), toon('#fbfaf2')); rice.scale.y = .32; rice.position.y = .62; din.add(rice);
      var beef = new T.Mesh(new T.SphereGeometry(.8, 16, 8, 0, PI*2, 0, PI/2), toon('#8a4b2a')); beef.scale.y = .26; beef.position.y = .7; din.add(beef);
      var ginger = new T.Mesh(new T.SphereGeometry(.18, 10, 6), toon('#ff7a8a')); ginger.position.set(.35, .86, .2); ginger.scale.y = .4; din.add(ginger);
      din.rotation.z = PI/2*(F.dir > 0 ? -1 : 1); var wrap = new T.Group(); wrap.add(din); din.position.y = 0; wrap.scale.setScalar(pr.r/.95); g.add(wrap); g.userData.spin = wrap;
    } else {
      var wt = textPlane('WWWWWWWW', .55, '#ffffff', '#1b2130'); g.add(wt); g.userData.spin = null; g.userData.wt = wt;
    }
    var p3 = { owner:F, x:F.x + F.dir*.6, y:pr.kind === 'don' ? pr.r : pr.y, vx:F.dir*pr.v, r:pr.r, life:pr.life, d:mv.d, mv:mv, g:g, kind:pr.kind };
    g.position.set(p3.x, p3.y, .15); scene.add(g); projs.push(p3); hitSnd('md'); return;
  }
  if (pr.kind === 'onigiri' || pr.kind === 'card'){
    if (pr.kind === 'onigiri'){
      var sh = new T.Shape(), R = 1; sh.moveTo(0, R); sh.quadraticCurveTo(.25, R*.95, .85, -.35); sh.quadraticCurveTo(.95, -.62, .6, -.65); sh.lineTo(-.6, -.65); sh.quadraticCurveTo(-.95, -.62, -.85, -.35); sh.quadraticCurveTo(-.25, R*.95, 0, R);
      var rice = outl(new T.Mesh(new T.ExtrudeGeometry(sh, { depth:.7, bevelEnabled:true, bevelSize:.12, bevelThickness:.12, bevelSegments:3 }), toon('#fbfaf2')), .015); rice.position.z = -.35; 
      var inner = new T.Group(); inner.add(rice);
      var nori = new T.Mesh(new T.BoxGeometry(1.05, .62, .98), toon('#1f2a22')); nori.position.y = -.42; inner.add(nori);
      var tara = outl(new T.Mesh(new T.SphereGeometry(.26, 12, 8), toon('#ff8a8a')), .01); tara.scale.set(1.3, .7, .6); tara.position.set(0, .2, .45); inner.add(tara);
      inner.scale.setScalar(pr.r/.65); g.add(inner); g.userData.spin = inner;
    } else {
      var cd = outl(new T.Mesh(new T.BoxGeometry(.26, .16, .01), toon('#ffffff')), .006), tx = textPlane('たなか', .07, '#1b2130'); tx.position.z = .007; g.add(cd); g.add(tx); g.userData.spin = g;
    }
    var p2 = { owner:F, x:F.x + F.dir*.6, y:pr.kind === 'onigiri' ? pr.r*.9 : pr.y, vx:F.dir*pr.v, r:pr.r, life:pr.life, d:mv.d, mv:mv, g:g, kind:pr.kind };
    g.position.set(p2.x, p2.y, .15); scene.add(g); projs.push(p2); hitSnd(pr.kind === 'card' ? 'lt' : 'md'); return;
  }
  var m = new T.Mesh(starGeo, new T.MeshBasicMaterial({ color:'#ffd84a' })); m.scale.setScalar(pr.r); m.position.z = -pr.r*.12; g.add(m);
  var o = new T.Mesh(starGeo, new T.MeshBasicMaterial({ color:'#1b2130' })); o.scale.setScalar(pr.r*1.28); o.position.z = -pr.r*.2; g.add(o);
  var w = new T.Mesh(starGeo, new T.MeshBasicMaterial({ color:'#ffffff' })); w.scale.setScalar(pr.r*.45); w.position.z = pr.r*.06; g.add(w);
  var p = { owner:F, x:F.x + F.dir*.55, y:pr.y, vx:F.dir*pr.v, r:pr.r, life:pr.life, d:mv.d, mv:mv, g:g };
  g.position.set(p.x, p.y, .15); scene.add(g); projs.push(p);
  hitSnd('star');
}
function projTick(){
  for (var i = projs.length-1; i >= 0; i--){
    var p = projs[i]; if (G.ts && G.ts.o !== p.owner) continue;
    if (p.vy != null){ p.y += p.vy*DT; p.vy -= (p.g2 || 12)*DT; if (p.y < .15){ killProj(i); continue; } }
    if (p.kind === 'boomerang'){ p.vx -= p.dir0*p.acc*DT; var bo = p.owner; if (Math.sign(p.vx) !== p.dir0 && Math.abs(p.x - bo.x) < .45){ killProj(i); continue; } if (Math.sign(p.vx) !== p.lastDir){ p.lastDir = Math.sign(p.vx); p.hitDir = 0; } p.g.rotation.z += .5; if (Math.abs(p.x) > CM.stageHalf + 4.5){ killProj(i); continue; } }
    // せきのナイトが飛び道具を止める
    var gd = ents.find(function(e){ return e.guardOf && e.guardOf !== p.owner && !e.charge && Math.abs(e.vis.x - p.x) < .45; }); if (gd){ spark(p.x, p.y, 'block', 1.2); popAt(gd.vis, 'お守りします', 'mid', 1.1, 40); hitSnd('block'); killProj(i); continue; }
    p.x += p.vx*DT; p.life--; p.g.position.set(p.x, p.y, .15);
    if (p.kind === 'onigiri'){ p.g.userData.spin.rotation.z -= p.vx*DT/p.r; if (G.frame % 8 === 0) smoke(p.x - Math.sign(p.vx)*.4, .1, 1, '#d9d4cb'); }
    else if (p.kind === 'card'){ p.g.rotation.y += .5; }
    else if (p.kind === 'text'){ p.g.rotation.z = Math.sin(G.frame*.3)*.08; }
    else if (p.kind === 'don'){ p.g.userData.spin.rotation.z -= p.vx*DT/p.r; if (G.frame % 8 === 0) smoke(p.x - Math.sign(p.vx)*.4, .1, 1, '#d9d4cb'); }
    else if (p.kind === 'wtext'){ var a0 = p.life0 || (p.life0 = p.life + 1); var tt = 1 - p.life/a0; p.g.scale.set(.6 + tt*1.4, .6 + tt*1.4 + Math.sin(G.frame*.9)*.08, 1); p.r = .45*(.6 + tt*1.4); p.g.userData.wt.material.opacity = Math.min(1, p.life/12); }
    else { p.g.rotation.z += .25*(p.vx > 0 ? -1 : 1); if (G.frame % 3 === 0) trailDot(p.x - Math.sign(p.vx)*.15, p.y, '#ffe680'); }
    var B = fighters[0] === p.owner ? fighters[1] : fighters[0];
    var box = [p.x-p.r, p.x+p.r, p.y-p.r, p.y+p.r], hit = false;
    var hurts = hurtBoxes(B); for (var k = 0; k < hurts.length; k++) if (overlap(box, hurts[k])){ hit = hurts[k]; break; }
    if (hit && p.kind === 'boomerang' && p.hitDir) hit = false;
    if (hit && B.st === 'dash'){ hit = false; if (!p.slip){ p.slip = 1; popAt(B, 'すり抜け', 'mid', 1.3, 30); } }   // なーのダッシュは飛び道具をすり抜ける
    if (hit){
      var mv = Object.assign({}, p.mv, { d:p.d, hits:null, sfx:p.mv.sfx || 'star' });
      var was = p.owner; contact(p.owner, B, mv, box, hit, p);
      if (p.kind === 'boomerang'){ p.hitDir = 1; continue; }
      if (p.owner === was){ killProj(i); continue; }
    }
    if (p.life <= 0 || (p.kind !== 'boomerang' && Math.abs(p.x) > CM.stageHalf + 1.5)){ killProj(i); continue; }   // コントローラーは画面の外まで飛んでから戻る
  }
  // 飛び道具どうし
  if (projs.length > 1){ for (var a = 0; a < projs.length; a++) for (var b = a+1; b < projs.length; b++){ var P1 = projs[a], P2 = projs[b]; if (P1.owner !== P2.owner && Math.abs(P1.x-P2.x) < P1.r+P2.r){ spark((P1.x+P2.x)/2, P1.y, 'hit', 1); hitSnd('star'); P1.life = P2.life = 0; } } }
}
function killProj(i){ scene.remove(projs[i].g); disposeTmp(projs[i].g); projs.splice(i, 1); }
function clearProj(){ projs.forEach(function(p){ scene.remove(p.g); }); projs = []; }

/* ================= ありえない技（エクストリーム極上） ================= */
var ents = [];
function textCanvas(text, px, fill, stroke){
  var c = document.createElement('canvas'), x = c.getContext('2d'), f = '900 ' + px + 'px "Dela Gothic One","Hiragino Sans","Apple Color Emoji",sans-serif';
  x.font = f; var w = Math.ceil(x.measureText(text).width) + px*.6, h = Math.ceil(px*1.4);
  c.width = w; c.height = h; x.font = f; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (stroke){ x.lineJoin = 'round'; x.lineWidth = px*.16; x.strokeStyle = stroke; x.strokeText(text, w/2, h/2); }
  x.fillStyle = fill || '#fff'; x.fillText(text, w/2, h/2); return c;
}
var TXT = {};   // 文字の画像と形は同じ文字なら使い回す（毎回作ると GPU のメモリが増え続ける）
function textPlane(text, height, fill, stroke, bottom){
  var k = [text, height, fill, stroke, !!bottom].join('|'), c0 = TXT[k];
  if (!c0){ var c = textCanvas(text, 160, fill, stroke), w = height*c.width/c.height, geo = new T.PlaneGeometry(w, height); if (bottom) geo.translate(0, height/2, 0); c0 = TXT[k] = { t:new T.CanvasTexture(c), g:geo }; }
  var mat = new T.MeshBasicMaterial({ map:c0.t, transparent:true, side:T.DoubleSide, depthWrite:false }); mat.userData.tmp = 1;
  return new T.Mesh(c0.g, mat);
}
function toon(c, o){ return C.toonMat(c, o); }
function outl(m, w){ try { C.outline(m, w || .012); } catch(e){} return m; }
function clearEnts(){ ents.forEach(function(e){ if (e.g) scene.remove(e.g); if (e.kill) e.kill(); }); ents = []; for (var k in extras) extras[k].obj.visible = false; }
function entTick(){ for (var i = ents.length-1; i >= 0; i--){ var e = ents[i]; e.t++; if (e.tick(e) === false){ if (e.g){ scene.remove(e.g); disposeTmp(e.g); } if (e.kill) e.kill(); ents.splice(i, 1); } } }
function smoke(x, y, n, col){ for (var i = 0; i < (n || 6); i++) (function(){ var m = new T.Mesh(GEO.smoke, bmat(col || '#6b6f7d')), a = Math.random()*PI*2, v = .5 + Math.random();
  m.position.set(x + Math.cos(a)*.15, y + Math.sin(a)*.15, .4); addFx(m, 30, function(f, L){ var t = f/L; m.position.x += Math.cos(a)*v*.02; m.position.y += Math.sin(a)*v*.02 + .01; m.scale.setScalar(.6 + t*1.6); m.material.opacity = .9*(1-t); m.quaternion.copy(cam.quaternion); }); })(); }
function boom(x, y, k){ spark(x, y, 'parry', 2.4*(k || 1)); smoke(x, y, 10); sfx('explosion'); hitSnd('hv'); flash(3); shakeCam(.12, 20); lines(1.2); }

/* ---- 食らい方 ---- */
function startGag(B, kind, A, dir, mv){
  var pp = mv && mv.pop;
  if (kind === 'freeze'){ setSt(B, 'hit', (mv && mv.freezeF) || 70); B.hitPose = 'hitH'; B.vx = 0; iceOn(B, (mv && mv.freezeF) || 70); popAt(B, 'カチーン', 'big', 1.2); sfx('blackout'); return; }
  if (kind === 'afro'){ addAfro(B); smoke(B.x, B.y + B.H*.9, 10, '#3a3a44'); popAt(B, 'ボフッ', 'big', 1.1); setSt(B, 'fall'); B.vy = 6.5; B.vx = dir*2.4; B.y = Math.max(B.y, .01); return; }
  if (kind === 'daze'){ setSt(B, 'zukko'); B.stun = (mv && mv.dazeF) || 70; B.vx = 0; popAt(B, pp || '目がーっ', 'big', 1.3); sfx('stars'); return; }
  if (kind === 'fly'){ setSt(B, 'fall'); B.vy = 8; B.vx = dir*8.5; B.y = Math.max(B.y, .01); popAt(B, pp || 'なんで!?', 'big', 1.3); return; }
  setSt(B, 'gag'); B.gag = { k:kind, t:0, dir:dir, A:A }; B.vx = 0; B.vy = 0;
  if (kind === 'flat'){ B.y = 0; popAt(B, 'ぺちゃんこ', 'big', .45, 70); sfx('bounce'); }
  else if (kind === 'wall'){ B.vx = dir*13; B.y = Math.max(B.y, .25); popAt(B, pp || '社長〜!?', 'mid', 1.4); }
  else if (kind === 'star'){ B.vy = 15; popAt(B, 'キラーン', 'big', 1.2); }
  else if (kind === 'pulled'){ B.gag.dur = (mv && mv.pullF) || 90; popAt(B, pp || '今行きます〜', 'line', 1.3, 60); }
  else if (kind === 'leave'){ B.gag.backD = (mv && mv.backD) || 0; B.gag.side = B.x >= A.x ? 1 : -1; popAt(B, pp || 'またね〜', 'line', 1.3, 60); }
  else if (kind === 'mimic'){ B.gag.dur = (mv && mv.mimicF) || 80; popAt(B, 'んゃゅょっ゛ー♡', 'line', 1.35, 70); }
  else if (kind === 'skewer'){ B.gag.ax = A.x + A.dir*.95; B.gag.ay = 2.25; popAt(B, 'ぐさっ', 'big', 1.3); }
}
function endGag(F, st, stun){
  F.obj.visible = true; F.faceCam = 0; F.obj.rotation.z = 0; F.gag = null;
  if (G.phase === 'ko' && G.ko === F){ if (F.y > .05){ setSt(F, 'fall'); F.vy = 0; } else { setSt(F, 'ko'); sfx('bounce'); } return; }
  setSt(F, st, stun);
}
function gagTick(F){
  var g = F.gag; if (!g) return; g.t++;
  if (g.k === 'flat'){ if (g.t >= 72){ F.boing = 22; sfx('bounce'); endGag(F, 'getup', 12); } return; }
  if (g.k === 'wall'){
    if (!g.stuck){
      F.x += F.vx*DT; F.y += (.4 - F.y)*.2;
      if (Math.abs(F.x) >= CM.stageHalf + .2){ F.x = Math.sign(F.x)*(CM.stageHalf + .2); g.stuck = 1; g.t = 0; F.faceCam = 1; whiteboard(F); sfx('bounce'); hitSnd('hv'); shakeCam(.1, 16); popAt(F, 'ズボッ', 'big', 1.5); }
    } else if (g.t >= 64){ F.x -= Math.sign(F.x)*.3; endGag(F, 'fall'); F.vy = .5; F.y = Math.max(F.y, .35); }
    return;
  }
  if (g.k === 'star'){
    if (!g.gone && !g.down){ F.y += F.vy*DT; if (F.y > 7){ g.gone = 1; g.t = 0; F.obj.visible = false; sparkle(F); } }
    else if (g.gone && g.t >= 70){ g.gone = 0; g.down = 1; F.obj.visible = true; F.y = 7; sfx('whistle_fall'); }
    else if (g.down){ F.y -= 13*DT; if (F.y <= F.H*.9){ F.y = 0; popAt(F, 'ドスッ', 'big', .6); shakeCam(.08, 12); hitSnd('hv'); endGag(F, 'down'); } }
    return;
  }
  if (g.k === 'pulled'){ var A = g.A, d = A.x - F.x; F.dir = d >= 0 ? 1 : -1; if (Math.abs(d) > .75) F.x += F.dir*2.4*DT; if (g.t >= g.dur || Math.abs(d) <= .75 && g.t > 30) endGag(F, 'idle'); return; }
  if (g.k === 'mimic'){ if (g.t >= g.dur) endGag(F, 'idle'); return; }
  if (g.k === 'leave'){
    var edge = g.side*(CM.stageHalf + 2.6);
    if (!g.back){ F.dir = g.side; F.x += g.side*3.2*DT; if (Math.abs(F.x) > CM.stageHalf + 1.6) F.obj.visible = false; if (Math.abs(F.x) >= Math.abs(edge)){ F.x = edge; } if (g.t >= 150){ g.back = 1; F.obj.visible = true; F.x = g.side*(CM.stageHalf + 1.6); popAt(F, 'ただいま〜', 'line', 1.3, 50); } }
    else { F.dir = -g.side; F.x -= g.side*3.2*DT; if (Math.abs(F.x) <= CM.stageHalf - .4){ var gA = g.A, bd = g.backD, gs = g.side; endGag(F, 'idle');
      if (bd && G.phase === 'fight'){ var hb0 = hurtBoxes(F); if (hb0.length){ popAt(F, 'おかえり👋', 'big', 1.5, 50); contact(gA, F, { d:bd, hs:20, bs:0, stop:16, kb:1.6, unblock:1, kd:1, gm:1, sfx:'hv' }, hb0[0], hb0[0], { vx:-gs }); } } } }   // またね👋（2本）：戻ってきた瞬間に大ダメージ
    return;
  }
  if (g.k === 'skewer'){ F.x += (g.ax - F.x)*.35; F.y += (g.ay - F.y)*.35; if (g.t >= 56){ endGag(F, 'fall'); F.vy = 1; } }
}
function sparkle(F){
  var m = new T.Mesh(burstGeo, bmat('#fff6c8')), x = F.x, y = 2.45; m.position.set(x, y, .3);
  addFx(m, 40, function(f, L){ var t = f/L, s = t < .3 ? t*1.6 : .48*(1 - (t-.3)/.7) + .02; m.scale.setScalar(s); m.rotation.z = f*.2; m.quaternion.copy(cam.quaternion); m.rotateZ(f*.2); });
  sfx('chime'); hitSnd('star');
}
function addAfro(F){
  if (F.afro) return; var u = F.u, gr = new T.Group(), m = toon('#2b2224');
  for (var i = 0; i < 11; i++){ var a = i*2.4, b = i < 6 ? .55 : -.1, sp = new T.Mesh(new T.SphereGeometry(u.hr*.62, 10, 8), m);
    sp.position.set(Math.cos(a)*u.hr*.95*Math.cos(b), u.hc + u.hr*(.55 + Math.sin(b)*.9), Math.sin(a)*u.hr*.95*Math.cos(b) - u.hr*.1); gr.add(outl(sp, .01)); }
  var top = new T.Mesh(new T.SphereGeometry(u.hr*1.15, 14, 10), m); top.position.set(0, u.hc + u.hr*.9, -u.hr*.1); gr.add(outl(top, .012));
  F.J.head.add(gr); F.afro = gr;
}
var wbTex = null;
function whiteboard(F){
  var w = 1.5, h = 2.3, side = Math.sign(F.x), c = wbTex || (wbTex = canvasTex(300, 460, function(x, W, H){
    x.fillStyle = '#9aa3b5'; x.fillRect(0, 0, W, H); x.fillStyle = '#fbfbf8'; x.fillRect(12, 12, W-24, H-24);
    x.fillStyle = '#e8434f'; x.font = '900 28px sans-serif'; x.fillText('本日の議題', 30, 50);
    x.fillStyle = '#2b2f3a'; x.beginPath(); var cx = W/2, cy = H*.58;   // 人型の穴
    x.arc(cx, cy-150, 34, 0, PI*2); x.fill(); x.fillRect(cx-36, cy-118, 72, 120);
    x.save(); x.translate(cx, cy-110); [-1, 1].forEach(function(s){ x.save(); x.rotate(s*-1.0); x.fillRect(s > 0 ? 0 : -24, -10, 24, 120); x.restore(); }); x.restore();
    [-1, 1].forEach(function(s){ x.save(); x.translate(cx + s*20, cy); x.rotate(s*.45); x.fillRect(-14, 0, 28, 150); x.restore(); });
  }));
  var g = new T.Group(), b = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map:c })); b.position.y = h/2 + .02; g.add(b);
  [-1, 1].forEach(function(s){ var l = new T.Mesh(new T.BoxGeometry(.05, .5, .05), toon('#7b8193')); l.position.set(s*.6, -.2 + .22, 0); g.add(l); });
  g.position.set(side*(CM.stageHalf + .2), 0, -.18); scene.add(g);
  ents.push({ t:0, g:g, tick:function(e){ if (e.t > 260) return false; if (e.t > 230) g.position.y -= .05; } });
}

/* ---- 乱入・設置物 ---- */
function makeExtra(id){
  var g = C.make(id, 6), ud = g.userData, u = ud.rig, obj = new T.Group(), shk = new T.Group(); shk.add(g); obj.add(shk); scene.add(obj); noSnap(ud);
  g.traverse(function(o){ if (o.isMesh && !o.userData.isOutline) o.castShadow = true; });
  return { id:id, g:g, obj:obj, shk:shk, ud:ud, u:u, J:u.J, H:1.6, x:0, y:0, dir:1, side:2, props:[] };
}
var extras = {};
function extra(id){ if (!extras[id]){ extras[id] = makeExtra(id); extras[id].obj.visible = false; } return extras[id]; }
function shipMesh(){
  var g = new T.Group(), hull = toon('#2a2724'), wood = toon('#6b4a32'), white = toon('#f3efe6');
  var h = outl(new T.Mesh(new T.BoxGeometry(3.2, .9, 1.1), hull), .02); h.position.y = .55; g.add(h);
  var bow = outl(new T.Mesh(new T.ConeGeometry(.55, 1.1, 4), hull), .02); bow.rotation.z = -PI/2; bow.rotation.x = PI/4; bow.position.set(2.1, .55, 0); g.add(bow);
  var deck = new T.Mesh(new T.BoxGeometry(3.0, .12, 1.0), wood); deck.position.y = 1.05; g.add(deck);
  var ch = outl(new T.Mesh(new T.CylinderGeometry(.18, .2, 1.3, 12), toon('#1b1b1f')), .015); ch.position.set(-.2, 1.7, 0); g.add(ch);
  [[.9, 2.4], [-1.1, 2.0]].forEach(function(q){ var m = new T.Mesh(new T.CylinderGeometry(.04, .05, q[1], 8), wood); m.position.set(q[0], 1.05 + q[1]/2, 0); g.add(m);
    var sail = outl(new T.Mesh(new T.PlaneGeometry(.9, q[1]*.55), toon('#f3efe6', { side:T.DoubleSide })), .01); sail.position.set(q[0] + .05, 1.25 + q[1]*.45, .05); g.add(sail); });
  var t = textPlane('黒船', .5, '#ffffff', '#1b2130'); t.position.set(.4, .6, .58); g.add(t);
  return g;
}
function spawnSummon(F, key){
  var KM = F.def[key], O = F.oppo, vis = null, g = null;
  if (KM.model){ if (!C.hasGLB || !C.hasGLB(KM.model)){ popAt(F, '（いま会議中）', 'line', 1.3, 90); return; } vis = extra(KM.model); vis.obj.visible = true; vis.obj.position.y = 0; vis.dir = F.dir; vis.trip = false; vis.H = 1.7; }
  else { g = shipMesh(); g.scale.x = F.dir; scene.add(g); vis = { x:0, y:0, H:1.8 }; }
  var e = { t:0, owner:F, x:F.x - F.dir*(KM.model ? 4.6 : 6.5), vx:F.dir*KM.speed, trip:false, hit:false, vis:vis, g:g };
  vis.x = e.x; if (g) g.position.set(e.x, 0, -.3);
  if (KM.line) popAt(vis, KM.line, 'line', 1.35, 80);
  e.onParry = function(B){ e.trip = true; e.vx *= .5; vis.trip = true; popAt(vis, KM.model ? '！？' : '座礁', 'big', 1.3); sfx('slip'); };
  e.tick = function(e){
    e.x += e.vx*DT; if (e.trip) e.vx *= .95; vis.x = e.x; if (g){ g.position.x = e.x; g.rotation.z = e.trip ? Math.min(.4, e.t*.01) : Math.sin(e.t*.3)*.03; }
    if (!e.hit && !e.trip){ var w = KM.model ? .45 : 1.6, box = [e.x-w, e.x+w, 0, 1.6], hu = hurtBoxes(O);
      for (var i = 0; i < hu.length; i++) if (overlap(box, hu[i])){ e.hit = true; contact(F, O, KM, box, hu[i], e); break; } }
    if (Math.abs(e.x) > CM.stageHalf + 8 || (e.trip && e.t > 100)) return false;
  };
  e.kill = function(){ if (KM.model) vis.obj.visible = false; };
  ents.push(e); sfx('step_heavy'); if (!KM.model){ sfx('alarm'); hitSnd('hv'); }
}
function spawnGift(F){
  if (ents.some(function(e){ return e.gift && e.owner === F; })){ popAt(F, '稟議中', 'line', 1.3, 60); return; }
  var GM = F.def.gift, gx = Math.max(-CM.stageHalf, Math.min(CM.stageHalf, F.x + F.dir*1.1)), g = new T.Group();
  var box = outl(new T.Mesh(new T.BoxGeometry(.42, .36, .42), toon('#ff8fb6')), .01); box.position.y = .18; g.add(box);
  var rb = toon('#ffd23f');
  [[.44, .37, .08], [.08, .37, .44]].forEach(function(d){ var r = new T.Mesh(new T.BoxGeometry(d[0], d[1], d[2]), rb); r.position.y = .18; g.add(r); });
  [-1, 1].forEach(function(s){ var bw = outl(new T.Mesh(new T.TorusGeometry(.08, .03, 6, 12), rb), .006); bw.position.set(s*.08, .4, 0); bw.rotation.y = s*.5; g.add(bw); });
  g.position.set(gx, 0, .05); scene.add(g);
  var e = { t:0, owner:F, x:gx, g:g, gift:1, vx:0 };
  var blow = function(V){ var hu = hurtBoxes(V); var hb = [e.x-.3, e.x+.3, 0, .5]; e.vx = Math.sign(V.x - e.x) || 1; boom(e.x, .3, 1); if (hu.length) contact(V.oppo, V, GM, hb, hu[0], e); return false; };
  e.onParry = function(B){ e.blowOn = B.oppo; };
  e.tick = function(e){
    g.rotation.y = Math.sin(e.t*.08)*.15; g.position.y = Math.abs(Math.sin(e.t*.12))*.03;
    if (e.blowOn){ var V = e.blowOn; e.blowOn = null; popAt(B2(V), '打ち返し！', 'big', 1.6); return blow(V); }
    if (e.t > GM.life){ smoke(e.x, .2, 5); popAt({ x:e.x, y:0, H:.6 }, '（中身はたらこ）', 'line', 1, 70); return false; }
    var box = [e.x-.28, e.x+.28, 0, .45];
    for (var k = 0; k < fighters.length; k++){ var X = fighters[k];
      if (e.t < GM.arm) continue;   // 置いてすぐは誰にも反応しない（相手の足もとに置いて即爆発＝ガード不能の投げ、になるのを防ぐ）
      if (tsukActive(X) && Math.abs(X.x - e.x) < .9){ sfx('harisen'); popAt(X, '打ち返し！', 'big', 1.6); return blow(X.oppo); }
      var hb = hitBox(X); if (hb && overlap(hb, [e.x-.3, e.x+.3, 0, .6])){ var near = Math.abs(fighters[0].x - e.x) < Math.abs(fighters[1].x - e.x) ? fighters[0] : fighters[1]; return blow(near); }
      var hu = hurtBoxes(X); var fk = 'fr' + X.side; e[fk] = actionable(X) || X.st === 'air' || X.st === 'atk' || X.st === 'dash' ? (e[fk] || 0) + 1 : 0; if (X !== F && e[fk] < (GM.free || 0)) continue;   // 食らっている・倒れている・起きた直後の相手には反応しない（起き上がりに重ねて抜けられない、を防ぐ）
      for (var i = 0; i < hu.length; i++) if (overlap(box, hu[i])){ if (X === F) popAt(X, '自分で！？', 'big', 1.6); return blow(X); }
    }
  };
  ents.push(e); sfx('confirm');
}
function B2(V){ return V; }
var billTex = null;
function spawnBill(F){
  if (ents.some(function(e){ return e.bill && e.owner === F; })){ popAt(F, '（送付済みです）', 'line', 1.3, 60); return; }
  var BM = F.def.bill, O = F.oppo;
  if (!billTex) billTex = canvasTex(512, 700, function(x, W, H){
    x.fillStyle = '#fffdf6'; x.fillRect(0, 0, W, H); x.strokeStyle = '#2b2f3a'; x.lineWidth = 10; x.strokeRect(14, 14, W-28, H-28);
    x.fillStyle = '#2b2f3a'; x.textAlign = 'center'; x.font = '900 84px sans-serif'; x.fillText('請 求 書', W/2, 130);
    x.font = '700 30px sans-serif'; x.fillText('株式会社極上 御中', W/2, 210);
    x.font = '900 58px sans-serif'; x.fillStyle = '#e8434f'; x.fillText('¥999,999,999-', W/2, 330);
    x.fillStyle = '#2b2f3a'; x.font = '700 26px sans-serif'; x.fillText('品名：おもろい代', W/2, 410); x.fillText('後ほどXにて送付致します', W/2, 460);
    x.strokeStyle = '#e8434f'; x.lineWidth = 8; x.beginPath(); x.arc(W-120, H-130, 62, 0, PI*2); x.stroke(); x.fillStyle = '#e8434f'; x.font = '900 40px sans-serif'; x.fillText('たなか', W-120, H-116);
  });
  var g = new T.Group(), paper = toon('#fffdf6');
  var slab = new T.Mesh(new T.BoxGeometry(2.5, 3.4, .06), [paper, paper, paper, paper, new T.MeshLambertMaterial({ map:billTex }), paper]); outl(slab, .02); slab.position.y = 1.7; g.add(slab);
  var shadow = new T.Mesh(new T.CircleGeometry(1, 28), new T.MeshBasicMaterial({ color:'#1b2130', transparent:true, opacity:0, depthWrite:false })); shadow.rotation.x = -PI/2; shadow.position.y = .015;
  scene.add(shadow); g.visible = false; scene.add(g);
  var e = { t:0, owner:F, bill:1, g:g, tx:0, vx:0, landed:false, bounced:false };
  e.kill = function(){ scene.remove(shadow); };
  e.onParry = function(B){ e.bounced = true; popAt(B, '受け取り拒否！', 'big', 1.7); };
  e.tick = function(e){
    if (e.t === BM.warn){ e.tx = O.x; shadow.position.x = e.tx; popAt({ x:e.tx, y:0, H:1 }, '！', 'cue', 2.4); sfx('whistle_fall'); }
    if (e.t >= BM.warn && !e.landed){ var k = Math.min(1, (e.t - BM.warn)/(BM.land - BM.warn)); shadow.scale.set(1.35*k + .1, .85*k + .05, 1); shadow.material.opacity = .45*k; }
    if (e.t >= BM.fall && !e.landed){
      var k2 = (e.t - BM.fall)/(BM.land - BM.fall); g.visible = true;
      g.position.set(e.tx, 11*(1 - k2*k2), 0); g.rotation.set(-PI/2*Math.min(1, k2*1.1), 0, 0);
      if (e.t >= BM.land){
        e.landed = true; g.position.y = .02; g.rotation.x = -PI/2; shakeCam(.14, 22); hitSnd('hv'); sfx('bounce'); smoke(e.tx, .2, 12, '#d9d4cb'); popAt({ x:e.tx, y:0, H:1 }, 'バーン', 'big', .5);
        var hu = hurtBoxes(O), box = [e.tx-1.3, e.tx+1.3, 0, 1.4]; e.vx = O.x >= e.tx ? 1 : -1;
        for (var i = 0; i < hu.length; i++) if (overlap(box, hu[i])){ contact(F, O, BM, box, hu[i], e); break; }
        if (!e.bounced && O.st !== 'gag') popAt(O, 'セーフ', 'mid', 1.4);
      }
    }
    if (e.bounced){ g.position.y += .25; g.rotation.z += .2; shadow.material.opacity *= .8; if (e.t > BM.land + 40) return false; return; }
    if (e.landed){ shadow.material.opacity *= .9; if (e.t > BM.land + 46){ g.position.y += .12; g.rotation.x += .03; } if (e.t > BM.land + 80) return false; }
  };
  ents.push(e);
}
function spawnBeam(F, mv){
  var g = new T.Group(), L = 12, y = 1.37;
  [['#1b2130', .62], ['#ffcf3a', .5], ['#fff6c8', .3], ['#ffffff', .14]].forEach(function(c, i){ var b = new T.Mesh(new T.BoxGeometry(L, c[1], c[1]*.6), bmat(c[0])); b.material.depthTest = true; b.position.set(L/2, 0, i*.01); b.renderOrder = 9 + i; g.add(b); });
  g.position.set(F.x + F.dir*.25, y, .2); g.scale.x = F.dir; scene.add(g);
  ents.push({ t:0, g:g, tick:function(e){ var k = e.t < 4 ? e.t/4 : e.t > mv.a ? Math.max(0, 1 - (e.t - mv.a)/8) : 1; g.scale.y = g.scale.z = k*(1 + Math.sin(e.t*1.7)*.12); g.position.x = F.x + F.dir*.25; if (e.t % 2 === 0) trailDot(F.x + F.dir*(1 + Math.random()*4), y + (Math.random()-.5)*.4, '#fff6c8'); if (e.t > mv.a + 8) return false; } });
  hitSnd('star'); sfx('chime'); flash(1);
}
function spawnQ(F){
  var m = textPlane('⁉️', 1, '#e8434f', '#1b2130', true);
  m.position.set(F.x + F.dir*.25, F.H - .05, .1); scene.add(m); sfx('cutin');
  ents.push({ t:0, g:m, tick:function(e){ var s = e.t < 6 ? e.t/6*2.6 : e.t > 36 ? Math.max(0, 2.6*(1 - (e.t-36)/8)) : 2.6; m.scale.setScalar(Math.max(.001, s)); m.rotation.z = -F.dir*.32; m.position.x = F.x + F.dir*.25; if (e.t > 44) return false; } });
}
function www(F){
  for (var i = 0; i < 3; i++) (function(i){ var m = textPlane('w', .32, '#ffffff', '#1b2130'); m.position.set(F.x + F.dir*.3, 1.45 - i*.06, .3); m.renderOrder = 11;
    addFx(m, 16, function(f, L){ var t = Math.min(1, (f - i*2)/10); if (t < 0){ m.visible = false; return; } m.visible = true; m.position.x = F.x + F.dir*(.3 + t*.75); m.position.y = 1.45 + Math.sin(t*PI)*.12 - i*.08; m.scale.setScalar(.6 + t*.7); m.material.opacity = f > L-4 ? (L-f)/4 : 1; }); })(i);
}

/* ---- 紙の大鎌 ---- */
function scyLevel(F){ return F.def.scythe ? Math.min(F.def.growMax, 1 + F.def.grow*(F.scyN || 0)) : 1; }
function paperHit(A){
  if (!A.def.scythe || A.scyBroken) return;
  A.paper--; if (A.paper <= 0) breakScythe(A);
  else { popAt(A, ['ペキ…', 'ぐにゃ', 'ぺらっ', 'みしっ'][A.paper % 4], 'mid', 1.6, 40); hitSnd('whiff'); }
}
function newScythe(F){   // 折れた大鎌は「後ほど送付致します」で新しいのが届く
  if (!F.def.scythe || !F.scyBroken) return; F.scyBroken = false; F.paper = F.def.paper || 0; F.scyN = 0; if (F.scyHold) F.scyHold.visible = true;
  popAt(F, '新しい大鎌が届きました', 'mid', 1.75, 70); sfx('chime'); ev('scyNew');
}
function breakScythe(F){
  if (F.scyBroken || !F.scythe) return; F.scyBroken = true; ev('scyBreak');
  F.obj.updateMatrixWorld(true);
  var cl = F.scythe.clone(true), p = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(); F.scythe.matrixWorld.decompose(p, q, s);
  cl.position.copy(p); cl.quaternion.copy(q); cl.scale.copy(s); scene.add(cl); F.scyHold.visible = false;
  var q2 = new T.Quaternion().setFromEuler(new T.Euler(-PI/2 + .2, 0, Math.random()*2 - 1)), q0 = q.clone(), y0 = p.y;
  addFx(cl, 99999, function(f){ var t = Math.min(1, f/26); cl.position.y = y0*(1 - t*t) + .05*t; cl.quaternion.copy(q0).slerp(q2, t); if (f === 26){ cl.scale.y *= .5; smoke(cl.position.x, .1, 4, '#ffffff'); } });
  popAt(F, '紙でした', 'big', 1.5, 80); line(F, '…失礼しました'); hitSnd('block'); sfx('slip'); shakeCam(.04, 10);
}

/* ---- くんち・なー ---- */
function spawnFall(F, key){
  var KM = F.def[key], O = F.oppo, txt = KM.texts ? pick(KM.texts) : KM.text, m = textPlane(txt, KM.size || 1.2, KM.color || '#ffcf3a', '#1b2130', true);
  var mv = KM.gags ? Object.assign({}, KM, { gag:pick(KM.gags) }) : KM;
  var e = { t:0, owner:F, g:m, tx:O.x, vx:0, landed:false, bounced:false };
  m.position.set(e.tx, 9, .3); scene.add(m); sfx('cutin'); if (KM.line) line(F, KM.line);
  e.onParry = function(B){ e.bounced = true; popAt(B, 'いらんわ！', 'big', 1.7); };
  e.tick = function(e){
    if (e.bounced){ m.position.y += .3; m.rotation.z += .25; return e.t < KM.land + 40; }
    if (!e.landed){ var k = Math.min(1, e.t/KM.land); m.position.y = 9*(1 - k*k); m.rotation.z = Math.sin(e.t*.4)*.08*(1-k);
      if (e.t >= KM.land){ e.landed = true; m.position.y = 0; shakeCam(.12, 18); hitSnd('hv'); sfx('bounce'); smoke(e.tx, .2, 10, '#ffe27a'); confettiAt(e.tx, 2.5, 30);
        var hu = hurtBoxes(O), box = [e.tx-1.2, e.tx+1.2, 0, 1.3]; e.vx = O.x >= e.tx ? 1 : -1;
        for (var i = 0; i < hu.length; i++) if (overlap(box, hu[i])){ contact(F, O, mv, box, hu[i], e); break; } } }
    else { m.scale.y = Math.max(.15, 1 - (e.t - KM.land)*.08); if (e.t > KM.land + 50) return false; }
  };
  ents.push(e);
}
function confettiAt(x, y, n){
  var cols = ['#ff6f9c', '#ffcf3a', '#7ad3ff', '#9be38a', '#c59bff', '#ffffff'];
  for (var i = 0; i < n; i++) (function(i){ var m = new T.Mesh(GEO.confetti, bmat(cols[i % cols.length])); m.material.depthTest = true;
    var x0 = x + (Math.random()-.5)*2.4, y0 = y + Math.random(), ph = Math.random()*9; m.position.set(x0, y0, .3);
    addFx(m, 90, function(f){ m.position.y = y0 - f*.03; m.position.x = x0 + Math.sin(f*.08 + ph)*.25; m.rotation.set(f*.2, f*.15, ph); }); })(i);
}
function glint(F){
  var m = new T.Mesh(burstGeo, bmat('#ffffff')), y = F.H*.9;
  m.position.set(F.x + F.dir*.18, y, .5); addFx(m, 12, function(f, L){ m.position.x = F.x + F.dir*.18; m.scale.setScalar(.06 + Math.sin(f/L*PI)*.22); m.quaternion.copy(cam.quaternion); m.rotateZ(f*.3); });
  hitSnd('star');
}
function bijo(F, BM){
  var O = F.oppo, x = F.x, y = F.H*.75, col = BM.color || '#fff6c8';
  var halo = new T.Mesh(ringGeo, bmat(col)); halo.position.set(x, y, -.2);
  addFx(halo, 30, function(f, L){ halo.scale.setScalar(.4 + f/L*BM.range*1.2); halo.material.opacity = 1 - f/L; halo.quaternion.copy(cam.quaternion); });
  for (var i = 0; i < 12; i++) (function(i){ var r = new T.Mesh(GEO.streak, bmat(col === '#1b2130' ? '#5b6477' : '#ffe680')), a = i/12*PI*2; r.position.set(x, y, -.15);
    addFx(r, 26, function(f, L){ var t = f/L; r.position.set(x + Math.cos(a)*(.3 + t*BM.range*.6), y + Math.sin(a)*(.3 + t*BM.range*.6), -.15); r.rotation.z = a; r.scale.set(1.2*(1-t) + .2, 3, 1); r.material.opacity = 1 - t; }); })(i);
  if (BM.bleep){ bleep(); } else { flash(2); sfx('chime'); hitSnd('star'); }
  if (Math.abs(O.x - F.x) <= BM.range && G.phase === 'fight'){ var hu = hurtBoxes(O); if (hu.length){ F.hitN++; contact(F, O, BM, hu[0], hu[0], null); } }
}
function bleep(){   // 「ピー」：自主規制の音
  if (!once('bleep')) return;
  if (!actx) return; var t = actx.currentTime + .01, o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = 1000;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.25, t+.01); g.gain.setValueAtTime(.25, t+.5); g.gain.linearRampToValueAtTime(0, t+.52); o.connect(g); g.connect(aOut); o.start(t); o.stop(t+.55);
}
function buffOn(F, mv){
  if (mv.buff === 'heal'){ var hn = heal(F, mv.heal); popAt(F, hn > 0 ? '+' + hn : '（回復はここまで）', 'mid', 1.4, 50); confettiAt(F.x, 2.4, 20); sfx('chime'); }
  if (mv.buff === 'drunk'){ F.drunkT = F.def.drunkF; popAt(F, 'ひっく', 'big', 1.3, 60); sfx('buzz'); }
}
function warp(F){
  var O = F.oppo, nx = O.x - O.dir*.85; nx = Math.max(-CM.stageHalf, Math.min(CM.stageHalf, nx));
  smoke(F.x, 1, 6, '#ffffff'); F.x = nx; F.px = nx; F.dir = O.x >= F.x ? 1 : -1; smoke(F.x, 1, 6, '#ffffff'); hitSnd('star'); popAt(F, 'さらっ', 'mid', 1.4, 40);
}
function iceOn(B, n){
  var m = new T.Mesh(new T.BoxGeometry(.9, B.H*1.05, .8), new T.MeshBasicMaterial({ color:'#bfe6ff', transparent:true, opacity:.45, depthWrite:false })); m.material.userData.tmp = 1;
  addFx(m, n || 70, function(f, L){ m.position.set(B.x, B.y + B.H*.52, 0); m.material.opacity = f > L-10 ? .45*(L-f)/10 : .45; });
}
function kakoOn(F){
  F.bigT = F.def.bigF; popAt(F, '盛れた', 'big', 1.6, 70); sfx('camera_shutter'); flash(2); confettiAt(F.x, 2.6, 30);
  if (F.side === 0 || G.mode !== 'vs' || true) $('kako').classList.add('on');
}


/* ---- キャラだけの仕組み ---- */
function salaryCut(F, mv){
  var O = F.oppo, hu = hurtBoxes(O);
  var bar = document.querySelector('.lb.' + (O.side ? 'r' : 'l') + ' .frame');
  if (bar && once('cutfx')){ var sc = document.createElement('div'); sc.className = 'cutfx'; sc.textContent = '✂️'; bar.appendChild(sc); setTimeout(function(){ sc.remove(); }, 1100); }
  line(F, '給料カット'); sfx('sword_clang');
  if (!hu.length) return;
  var d = Math.max(40, Math.round(O.hp*mv.cut*(O.def.hpMul || 1)));
  F.hitN++; contact(F, O, Object.assign({}, F.def.cutMv, { d:d, pop:'給料が…' }), hu[0], hu[0], null);
}
function mosaicOn(B, frames){
  var c = canvasTex(64, 96, function(x, w, h){ for (var yy = 0; yy < h; yy += 8) for (var xx = 0; xx < w; xx += 8){ var v = 120 + Math.random()*110|0; x.fillStyle = 'rgb(' + v + ',' + (v-20) + ',' + (v-10) + ')'; x.fillRect(xx, yy, 8, 8); } });
  var m = new T.Mesh(new T.PlaneGeometry(.9, B.H*1.05), new T.MeshBasicMaterial({ map:c, depthWrite:false })); m.material.userData.tmp = 1; m.renderOrder = 8;
  var tag = textPlane('自主規制', .2, '#ffffff', '#1b2130'); tag.position.set(0, B.H*.55, .01); m.add(tag);
  popAt(B, '（ピー）', 'big', 1.3, 50); bleep();
  addFx(m, frames, function(f, L){ m.position.set(B.x, B.y + B.H*.52, .55); m.visible = B.obj.visible; m.quaternion.copy(cam.quaternion); if (f % 8 === 0) c.offset.set(Math.random()*.1, Math.random()*.1); });
}
function sealIt(B){
  var k = B.lastSp || pick(['spA','spB','spC','spD']); B.sealed = B.sealed || {}; B.sealed[k] = 1;
  var mv = B.def.moves[k], nm = (mv && mv.name) || ({ spA:'必殺', spB:'↑必殺', spC:'→必殺', spD:'↓必殺' })[k];
  popAt(B, '差押：' + nm, 'big', 1.5, 80); sfx('camera_shutter');
  $('nm' + B.side).textContent = B.def.name + '（差押 ' + Object.keys(B.sealed).length + '）';
}
function noriBack(F){
  var O = F.oppo, hu = hurtBoxes(O), d = F.noriDmg*2; F.noriDmg = 0; F.noriT = 0;
  popAt(F, '…ってなんでやねん！', 'big', 1.5, 60); sfx('harisen'); lines(1);
  if (hu.length && G.phase === 'fight') contact(F, O, Object.assign({}, F.def.noriMv, { d:d }), hu[0], hu[0], null);
  if (F.mv) F.mf = F.mv.s + F.mv.a;
}
function conveyorOn(F, mv){
  G.conv = { t:mv.conveyor, v:F.dir*1.8, s:F.side, d:mv.convD || 0, e:mv.convEvery || 36 }; big('回転寿司', 'sm'); sfx('elevator_ding');
  var g = new T.Group(), belt = new T.Mesh(new T.BoxGeometry(20, .04, .9), toon('#5b6477')); belt.position.y = .02; g.add(belt);
  var plates = [];
  for (var i = 0; i < 16; i++){ var pl = new T.Group(), dish = new T.Mesh(new T.CylinderGeometry(.18, .14, .03, 16), toon(i % 3 ? '#ffffff' : '#ffd23f')); pl.add(dish); var su = textPlane('🍣', .26, '#fff'); su.position.set(0, .14, 0); pl.add(su); pl.position.set(-10 + i*1.3, .06, .3); g.add(pl); plates.push(pl); }
  g.position.z = .2; scene.add(g);
  ents.push({ t:0, g:g, tick:function(e){ plates.forEach(function(pl){ pl.position.x += G.conv ? G.conv.v*DT : 0; if (pl.position.x > 10) pl.position.x -= 20.8; if (pl.position.x < -10) pl.position.x += 20.8; pl.children[1].quaternion.copy(cam.quaternion); }); if (!G.conv) return false; } });
}
function gacha(F){
  var pool = [['kirari','spA'],['kunchi','spA'],['pekochi','spA'],['tanakappa','a5'],['shiwasu','spA'],['marokichi','spA'],['mahoro','spA'],['hihei','spC']], c = pick(pool), mv = D.chars[c[0]].moves[c[1]]; if (c[0] === 'hihei') mv = Object.assign({}, mv, { out:null, ret:null });   // ひへいのコントローラー：行って戻る。巻き取りと再現待ちは付かない
  popAt(F, 'ガチャ：' + D.chars[c[0]].name, 'mid', 1.45, 50); sfx('cursor');
  if (mv && mv.proj) spawnProj(F, mv);
}
function bodyguard(F, mv){
  if (!C.hasGLB || !C.hasGLB('knight1')){ popAt(F, '（ナイトは休憩中）', 'line', 1.3, 80); return; }
  var X = extra('knight1'); X.obj.visible = true; X.obj.position.y = 0; X.trip = false; X.mode = 'guard'; X.H = 1.75; X.dir = F.dir; X.x = F.x + F.dir*.8;
  popAt(X, 'お守りします', 'line', 1.3, 70); sfx('confirm');
  var O = F.oppo, e = { t:0, guardOf:F, vis:X, cool:30, charge:false, life:mv.bodyguard, vx:0, hit:false };
  e.onParry = function(B){ e.charge = false; X.trip = true; e.t = Math.max(e.t, e.life - 60); popAt(X, '姫ぇ〜', 'big', 1.3); };
  e.tick = function(e){
    if (e.charge){
      if (!e.vx){ e.vx = F.dir*10; X.mode = 'run'; popAt(X, '姫のために！', 'mid', 1.4); }
      X.x += e.vx*DT; X.dir = Math.sign(e.vx);
      if (!e.hit){ var box = [X.x-.45, X.x+.45, 0, 1.6], hu = hurtBoxes(O); for (var i = 0; i < hu.length; i++) if (overlap(box, hu[i])){ e.hit = true; contact(F, O, F.def.knight, box, hu[i], e); break; } }
      return Math.abs(X.x) < CM.stageHalf + 6;
    }
    if (X.trip){ return e.t < e.life; }
    var tx = F.x + F.dir*.8; X.x += (tx - X.x)*.12; X.dir = O.x >= X.x ? 1 : -1;
    if (e.cool > 0) e.cool--;
    if (X.mode === 'strike' && e.cool < 34) X.mode = 'guard';
    if (e.cool <= 0 && Math.abs(O.x - X.x) < 1.35 && G.phase === 'fight'){ var hu2 = hurtBoxes(O); if (hu2.length){ X.mode = 'strike'; e.cool = 46; e.vx = X.dir; contact(F, O, F.def.knightHit, [X.x-.6, X.x+.6, .8, 1.6], hu2[0], e); e.vx = 0; } }
    if (e.t >= e.life){ popAt(X, '失礼します', 'line', 1.3, 40); return false; }
  };
  e.kill = function(){ X.obj.visible = false; X.mode = null; };
  ents.push(e);
}
function hearts(F, mv){
  big('モテ期', 'sm'); sfx('chime');
  var O = F.oppo;
  ents.push({ t:0, life:mv.hearts, list:[], g:null, tick:function(e){
    if (F.st === 'zukko'){ popAt(F, 'モテ期おわり', 'mid', 1.4, 50); return false; }   // ツッコまれたら即終了
    if (e.t < e.life && e.t % (mv.heartEvery || 9) === 0){ var h = textPlane('♥', .4, pick(['#ff6f9c','#ff9ccf','#e8434f']), '#1b2130'); var cx = (mv.heartW ? O.x : (F.x + O.x)/2) + (hrand()-.5)*(mv.heartW || 7);   /* heartW：相手を中心にこの幅で降る */ h.position.set(cx, 4.4, .3); scene.add(h); e.list.push({ m:h, x:cx, y:4.4, ph:hrand()*6 }); }
    for (var i = e.list.length-1; i >= 0; i--){ var it = e.list[i]; it.y -= 2.6*DT; it.m.position.set(it.x + Math.sin(e.t*.08 + it.ph)*.25, it.y, .3); it.m.quaternion.copy(cam.quaternion);
      var hitO = Math.abs(it.x - O.x) < .4 && it.y < O.y + O.H && it.y > O.y, hitF = Math.abs(it.x - F.x) < .4 && it.y < F.y + F.H && it.y > F.y, gone = it.y < .1;
      if (hitO && !invuln(O)){ var hu = hurtBoxes(O); if (hu.length){ contact(F, O, { d:mv.heartD || 16, hs:8, bs:0, stop:3, kb:.2, unblock:1, gm:1, sfx:'star' }, hu[0], hu[0], { vx:F.x <= O.x ? 1 : -1 }); } }
      if (hitF){ if (heal(F, mv.heartHeal || 10) > 0) popAt(F, '♥', 'mid', 1.1, 25); }
      if (hitO || hitF || gone){ scene.remove(it.m); disposeTmp(it.m); e.list.splice(i, 1); } }
    if (e.t >= e.life && !e.list.length) return false;
  }, kill:function(){ this.list && this.list.forEach(function(it){ scene.remove(it.m); }); } });
}
function passiveAura(F){
  var P2 = F.def.passive; if (!P2 || G.phase !== 'fight' || F.st === 'gag' || F.st === 'ko' || F.st === 'down') return;
  var O = F.oppo; if (Math.abs(O.x - F.x) > P2.range || G.frame % P2.every !== 0 || invuln(O)) return;
  dcause(O, 'キラキラ', 32); O.hp = Math.max(0, O.hp - P2.d); O.trailT = 20; trailDot(O.x + (Math.random()-.5)*.4, O.y + O.H*(.5 + Math.random()*.4), '#fff6c8'); if (G.frame % (P2.every*3) === 0) popAt(O, 'キラッ', 'mid', 1.1, 24); hpCheck(F, O);
}
function petals(F){
  for (var i = 0; i < 10; i++) (function(i){ var m = new T.Mesh(GEO.confetti, bmat(pick(['#d8203a','#ff6f9c','#ff9ccf']))); m.material.depthTest = true; var a = (Math.random()-.5)*.8, sp = 3 + Math.random()*2;
    m.position.set(F.x + F.dir*.4, 1.35, .3); addFx(m, 22, function(f){ m.position.x += F.dir*sp*DT; m.position.y += a*.03; m.rotation.set(f*.3, f*.2, f*.4); }); })(i);
}

/* ================= 演出 ================= */
var burstGeo = (function(){ var s = new T.Shape(), n = 9; for (var i = 0; i < n*2; i++){ var r = i % 2 ? .38 : (i % 4 ? .85 : 1), a = i*PI/n; if (i) s.lineTo(Math.cos(a)*r, Math.sin(a)*r); else s.moveTo(r, 0); } s.closePath(); return new T.ShapeGeometry(s); })();
var ringGeo = new T.RingGeometry(.82, 1, 32);
var MAT = {};
function bmat(c, op){ var k = c + (op || ''); if (!MAT[k]) MAT[k] = new T.MeshBasicMaterial({ color:c, transparent:true, depthTest:false, depthWrite:false, side:T.DoubleSide }); var m = MAT[k].clone(); m.userData.tmp = 1; return m; }
var GEO = { streak:new T.PlaneGeometry(1, .05), confetti:new T.PlaneGeometry(.07, .11), smoke:new T.CircleGeometry(.22, 14) };
function disposeTmp(o){ o.traverse(function(c){ if (c.material && c.material.userData && c.material.userData.tmp) c.material.dispose(); }); }
function addFx(mesh, life, tick){ mesh.renderOrder = 10; scene.add(mesh); fx.push({ m:mesh, life:life, t:0, tick:tick }); }
/* ヒットマーク：はっきりした形、暗い縁で明るい背景でも見える、重なった位置から、早く消える。ヒットストップ中も動く */
function spark(x, y, kind, k){
  k = Math.max(.6, Math.min(2.4, k || 1));
  var col = { hit:['#fff6c8', '#ffb21f'], block:['#e6f7ff', '#5fc4ff'], parry:['#fffbe8', '#ff6a2a'], armor:['#eef', '#8f9bff'] }[kind] || ['#fff', '#fc0'];
  var s = .32*k, g = new T.Group();
  var ol = new T.Mesh(burstGeo, bmat('#1b2130')); ol.scale.setScalar(s*1.18); g.add(ol);
  var o = new T.Mesh(burstGeo, bmat(col[1])); o.scale.setScalar(s); o.position.z = .001; g.add(o);
  var i = new T.Mesh(burstGeo, bmat(col[0])); i.scale.setScalar(s*.55); i.position.z = .002; i.rotation.z = .3; g.add(i);
  g.position.set(x, y, .5); g.rotation.z = Math.random()*PI;
  addFx(g, kind === 'parry' ? 16 : 10, function(f, L){ var a = f/L, sc = a < .2 ? .6 + a*3 : 1.2 - (a-.2)*.6; g.scale.setScalar(sc); g.quaternion.copy(cam.quaternion); g.rotateZ(f*.06);
    g.children.forEach(function(c){ c.material.opacity = a > .6 ? 1 - (a-.6)/.4 : 1; }); });
  var r = new T.Mesh(ringGeo, bmat(col[1])); r.position.set(x, y, .45);
  addFx(r, 12, function(f, L){ var a = f/L; r.scale.setScalar(s*(.6 + a*2.2)); r.quaternion.copy(cam.quaternion); r.material.opacity = 1 - a; });
  for (var n = 0; n < (kind === 'parry' ? 10 : 5); n++) streak(x, y, col[1], s);
}
function streak(x, y, c, s){
  var m = new T.Mesh(GEO.streak, bmat(c)), a = Math.random()*PI*2, v = 1.5 + Math.random()*2;
  m.position.set(x, y, .48); m.rotation.z = a;
  addFx(m, 10, function(f, L){ var t = f/L; m.position.x = x + Math.cos(a)*v*s*t*2; m.position.y = y + Math.sin(a)*v*s*t*2; m.scale.set(s*(1-t)*1.4, 1, 1); m.material.opacity = 1-t; });
}
function trailDot(x, y, c){ var m = new T.Mesh(burstGeo, bmat(c)); m.position.set(x, y, .1); m.scale.setScalar(.08); addFx(m, 14, function(f, L){ m.scale.setScalar(.08*(1-f/L)); m.material.opacity = 1-f/L; m.quaternion.copy(cam.quaternion); }); }
function cue(F, repro, tier){   // 予告：0本は白い「！」、1本は黄色い「！」、2本は「！！」、3本は特大の「！！！」
  var p = popAt(F, tier >= 3 ? '！！！' : tier === 2 ? '！！' : '！', 'cue', 1.25, tier >= 3 ? 70 : 50);
  if (p.el && !repro){ if (tier >= 3){ p.el.style.color = '#ff3b4a'; p.k = 1.9; } else if (tier === 2){ p.el.style.color = '#ff8a2a'; p.k = 1.35; } else if (!tier) p.el.style.color = '#ffffff'; }
  sfx('cursor');
  if (repro){ if (p.el) p.el.style.color = '#6fd3ff'; return; }   // 再現待ち（ひへい）の「！」は水色
  if (G.mode === 'cpu' && F.ai && !G.parryDone && G.tsukTips < 3 && G.phase === 'fight'){ G.tsukTips++; tip('<kbd>！</kbd> はボケの合図。' + (IS_TOUCH ? '<kbd>ツッコミ</kbd> ボタン！' : '<kbd>Space</kbd> でツッコミ！'), 80); }
}
function clearFx(){ fx.forEach(function(e){ scene.remove(e.m); disposeTmp(e.m); }); fx = []; }
function fxTick(){
  for (var i = fx.length-1; i >= 0; i--){ var e = fx[i]; e.t++; e.tick(e.t, e.life); if (e.t >= e.life){ scene.remove(e.m); disposeTmp(e.m); fx.splice(i, 1); } }
}
/* 画面の揺れ：最初強く収束、少しランダム */
var camShake = { a:0, f:0, L:1 };
function shakeCam(a, f){ if (!once('sh' + a)) return; if (a >= camShake.a*(1-camShake.f/camShake.L)){ camShake.a = a; camShake.f = 0; camShake.L = f; } }
function shakeTick(F){ if (F.shake > 0) F.shake--; }
/* フラッシュ：白一色にせず明暗を交互に */
var flashQ = [];
function flash(n){ if (!once('fl')) return; var seq = n >= 3 ? ['#fff', '#1b2130', '#fff', '#ffcf3a'] : n >= 2 ? ['#fff', '#1b2130', '#fff'] : ['#fff']; flashQ = seq.slice(0, Math.max(1, n+1)); }
function flashTick(){ var el = $('flash'); if (flashQ.length){ el.style.background = flashQ.shift(); el.style.opacity = .5; } else el.style.opacity = 0; }
/* 集中線 */
var linesT = 0, linesK = 1, linesDirty = false;
function lines(k){ if (!once('ln')) return; linesT = 26; linesK = k; }
function linesTick(){
  var w = lc.width, h = lc.height;
  if (linesT <= 0){ if (linesDirty){ lctx.clearRect(0, 0, w, h); lc.style.opacity = 0; linesDirty = false; } return; }
  lctx.clearRect(0, 0, w, h); linesDirty = true; linesT--; lc.style.opacity = Math.min(1, linesT/10)*.85;
  lctx.fillStyle = '#1b2130'; var cx = w/2, cy = h*.46, R = Math.hypot(w, h);
  for (var i = 0; i < 90; i++){ var a = Math.random()*PI*2, r0 = R*(.26 + Math.random()*.14)/linesK, wd = .008 + Math.random()*.012;
    lctx.beginPath(); lctx.moveTo(cx + Math.cos(a-wd)*R, cy + Math.sin(a-wd)*R); lctx.lineTo(cx + Math.cos(a)*r0, cy + Math.sin(a)*r0); lctx.lineTo(cx + Math.cos(a+wd)*R, cy + Math.sin(a+wd)*R); lctx.fill(); }
}
/* タライ（ドリフ式 KO） */
function dropTarai(L){
  var pts = []; [[0,.02],[.42,.02],[.46,.06],[.5,.24],[.56,.27],[.56,.3]].forEach(function(p){ pts.push(new T.Vector2(p[0], p[1])); });
  var g = new T.Group(), m = new T.Mesh(new T.LatheGeometry(pts, 28), C.toonMat('#e7b445', { side:T.DoubleSide })); g.add(m);
  var ol = new T.Mesh(new T.LatheGeometry(pts, 28), new T.MeshBasicMaterial({ color:'#1b2130', side:T.BackSide })); ol.scale.set(1.05, 1.08, 1.05); g.add(ol);
  g.rotation.x = PI; g.scale.setScalar(.85);
  var hx = L.x - L.dir*.62;
  g.position.set(hx, 7, .05); scene.add(g); G.tarai = g; G.taraiV = 0; G.taraiX = hx; G.taraiB = 0;
  sfx('whistle_fall');
}
function taraiTick(){
  var g = G.tarai; if (!g) return;
  if (G.taraiB === 2) return;
  G.taraiV -= 30*DT; g.position.y += G.taraiV*DT;
  var floor = .28;
  if (g.position.y <= floor){ g.position.y = floor;
    if (G.taraiB === 0){ G.taraiB = 1; G.taraiV = 3.4; sfx('tarai'); spark(G.taraiX, .35, 'hit', 1.8); shakeCam(.07, 14); popAt(G.ko, 'ゴーン', 'big', .9); flash(2); }
    else { G.taraiB = 2; g.rotation.z = .25; g.position.y = .2; }
  }
  if (G.taraiB === 1) g.rotation.z += .05;
}
function confetti(W){
  var cols = ['#ff6f9c', '#ffcf3a', '#7ad3ff', '#9be38a', '#c59bff', '#ffffff'];
  for (var i = 0; i < 90; i++) (function(){
    var m = new T.Mesh(GEO.confetti, bmat(cols[i % cols.length])); m.material.depthTest = true;
    var x = W.x + (Math.random()-.5)*4, y = 3.6 + Math.random()*1.6, z = -.4 + Math.random()*1.4, vx = (Math.random()-.5)*.6, sp = 2 + Math.random()*4, ph = Math.random()*9;
    m.position.set(x, y, z);
    addFx(m, 190, function(f){ m.position.y = y - f*.022; m.position.x = x + Math.sin(f*.06 + ph)*.3 + vx*f*.01; m.rotation.set(f*.05*sp, f*.07, ph + f*.04); });
  })();
}

/* ---------- 画面の文字 ---------- */
var pops = [];
function popAt(F, text, cls, hk, life){
  if (!once('p' + text + '|' + (F.side !== undefined ? F.side : 'x'))) return {};
  var mine = pops.filter(function(q){ return q.F === F; }), same = mine.filter(function(q){ return q.text === text; })[0];
  if (same){ same.life = Math.max(same.life, same.t + (life || 50)); return same; }   // 同じ人の同じ文字がまだ出ていれば、新しく作らずに延ばす
  var hi = function(c){ return c === 'cue' || c === 'big' || c === 'line'; };
  if (mine.length >= 3){ var old = mine.filter(function(q){ return !hi(q.cls); })[0] || (hi(cls) ? mine[0] : null); if (!old) return {}; old.el.remove(); pops.splice(pops.indexOf(old), 1); mine.splice(mine.indexOf(old), 1); }   // 1人ぶんは3つまで（古い小さい文字から消す）
  var row = 0; if (cls !== 'line') while (row < 3 && mine.some(function(q){ return q.row === row && q.cls !== 'line'; })) row++;
  var el = document.createElement('div'); el.className = 'pop ' + (cls || ''); el.textContent = text; $('pops').appendChild(el);
  var p = { el:el, F:F, hk:hk || 1.2, life:life || 50, t:0, dx:(Math.random()-.5)*.2, text:text, cls:cls || '', row:row }; pops.push(p); return p;
}
function line(F, text){ return popAt(F, text, 'line', 1.32, 120); }
var vP = new T.Vector3();
var HUDB = 100;
function popsTick(){
  var w = window.innerWidth, h = window.innerHeight;
  if ((G.frame % 30) === 0 || !HUDB){ var lb = document.querySelector('.lb.l'); HUDB = lb && $('hud').classList.contains('on') ? lb.getBoundingClientRect().bottom + 4 : 8; }
  for (var i = pops.length-1; i >= 0; i--){ var p = pops[i]; p.t++;
    vP.set(p.F.x + p.dx, p.F.y + p.F.H*p.hk, 0).project(cam);
    var rise = p.el.className.indexOf('line') >= 0 ? 0 : Math.min(p.t, 14)*1.6, sc = (p.t < 6 ? 1.6 - p.t*.1 : 1)*(p.k || 1);
    // 体力バーや画面の端に重ならないように押しこむ（文字は下端が基準）
    var ew = p.el.offsetWidth*sc, eh = p.el.offsetHeight*sc, top = HUDB + eh + 4, lx = (vP.x+1)/2*w, ty = (1-vP.y)/2*h - rise - (p.row || 0)*(eh*.8 + 2);
    lx = Math.max(ew/2 + 8, Math.min(w - ew/2 - 8, lx)); ty = Math.max(top, Math.min(h - 6, ty));
    p.el.style.left = lx + 'px'; p.el.style.top = ty + 'px';
    p.el.style.transform = 'translate(-50%,-100%) scale(' + sc + ')'; p.el.style.opacity = p.t > p.life-10 ? (p.life-p.t)/10 : 1;
    if (p.t >= p.life){ p.el.remove(); pops.splice(i, 1); }
  }
}
function clearPops(){ pops.forEach(function(p){ p.el.remove(); }); pops = []; }
var bigT = null;
function big(t, cls){ if (t && !once('big' + t)) return; var el = $('big'); el.className = ''; void el.offsetWidth; el.textContent = t; if (t){ el.className = 'on ' + (cls || ''); } clearTimeout(bigT); if (t) bigT = setTimeout(function(){ if (el.textContent === t) el.className = ''; }, 1300); }
var tipT = 0;
function tip(html, frames){ if (frames && !once('tip')) return; var el = $('tip'); if (!frames){ el.classList.remove('on'); tipT = 0; return; } el.innerHTML = html; el.classList.add('on'); tipT = frames; }
/* 初めての人への一言を、何回出したか（この端末に覚える） */
var HINT = (function(){ try { return JSON.parse(localStorage.getItem('gokujoHint') || '{}') || {}; } catch (e){ return {}; } })();
function hintN(k){ return HINT[k] | 0; }
function hintAdd(k, n){ HINT[k] = n || hintN(k) + 1; try { localStorage.setItem('gokujoHint', JSON.stringify(HINT)); } catch (e){} }
function isMe(F){ return !F.ai && (G.mode !== 'net' || !!(NR && NR.side === F.side)); }
function pick(a){ return a[Math.floor(hrand()*a.length)]; }

/* ---------- HUD ---------- */
function hudTick(){
  fighters.forEach(function(F, i){
    var r = F.hp/CM.hp; $('hp' + i).style.width = (r*100) + '%'; $('hp' + i).classList.toggle('low', r < .3);
    if (F.trailT > 0) F.trailT--; else if (F.trail > F.hp) F.trail = Math.max(F.hp, F.trail - 12);
    if (F.trail < F.hp) F.trail = F.hp;
    $('tr' + i).style.width = (F.trail/CM.hp*100) + '%';
    var cb = $('cb' + (1-i)), n = F.combo;
    if (F.hameN >= 2){ cb.innerHTML = F.hameN + '<small> ハメ</small>'; cb.classList.add('on'); }
    else if (n >= 2){ cb.innerHTML = n + '<small> HIT</small>'; cb.classList.add('on'); } else cb.classList.remove('on');
  });
  $('timer').textContent = G.train && G.mode === 'cpu' ? '∞' : Math.ceil(G.timer/60);
  var trEl = $('train'); if (trEl) trEl.style.display = G.train && G.mode === 'cpu' ? 'block' : 'none';
  // 初めてハメられたとき：ツッコミで抜けられることを伝える（1回でも抜けたら、もう出さない）
  var meF = fighters[G.mode === 'net' && NR ? NR.side : 0];
  if (meF && !meF.ai && G.phase === 'fight' && !G.keiko && !G.train){ if (meF.hameT < 5) G.hintOut = 0; else if (meF.hameT >= 26 && !G.hintOut && meF.harisenN > 0 && hintN('out') < 3 && !tipT){ G.hintOut = 1; hintAdd('out'); tip((IS_TOUCH ? '<kbd>ツッコミ</kbd>' : '<kbd>Space</kbd>') + ' でハメから抜けられる！（ハリセン のこり ' + meF.harisenN + '枚）', 110); } }
  if (G.frame % 3 === 0) updHarisen();
  if (tipT > 0 && --tipT === 0) tip('', 0);
}
function updWins(){ fighters.forEach(function(F, i){ var w = $('w' + i).children; for (var k = 0; k < w.length; k++) w[k].className = k < F.wins ? 'on' : ''; }); }

/* ================= 見た目の更新（毎描画） ================= */
var clock = 0, ALPHA = 1;
function poseFor(F){
  var id = F.id, t = clock, P = null, st = F.st, idle = id === 'tanakappa' ? 'sIdle' : 'guard';
  var get = function(n){ return PS.get(id, n); };
  if (st === 'atk'){
    var k = F.mv.k, f = F.mf + (G.stop > 0 ? 0 : ALPHA), a = k[0], b = null;
    for (var i = 0; i < k.length; i++){ if (k[i][0] <= f) a = k[i]; else { b = k[i]; break; } }
    if (!b) P = get(a[1]);
    else { var e = (f - a[0])/(b[0] - a[0]);
      if (b === k[k.length - 1]) e = e*e;                                   // フォロースルー：余韻を粘ってから戻る
      else if (a === k[0] && k.length > 2) e = e*e*e;                       // 構え：ためてから一気に振り抜く
      else e = 1 - Math.pow(1-e, 2.4);
      P = lerpPose(get(a[1]), get(b[1]), e); }
  }
  else if (st === 'idle' || st === 'land'){ P = get(st === 'land' ? 'land' : idle); P = bob(P, t, id === 'kirari' ? .022 : .008, id === 'kirari' ? 7 : 3.5); }
  else if (st === 'walk'){ P = walkPose(get(idle), t, F.vx*F.dir > 0 ? 1 : -1, F); }
  else if (st === 'crouch' || st === 'jsq') P = get('crouch');
  else if (st === 'dash'){ P = walkPose(get(idle), t*1.8, 1, F); P.sp[0] += .35; }
  else if (st === 'guard' || st === 'block') P = get('block');
  else if (st === 'cblock') P = get('cblock');
  else if (st === 'air') P = get(F.vy > 1 ? 'airUp' : 'air');
  else if (st === 'hit'){ var hp = get(F.hitPose || 'hitH'), k2 = Math.min(1, F.sf/Math.max(4, F.stun)); P = F.sf < 4 ? hp : lerpPose(hp, get(idle), Math.pow(k2, 2)); }   // 1F目は極端に、そこから戻す
  else if (st === 'parried') P = get('parried');
  else if (st === 'deny'){ P = JSON.parse(JSON.stringify(get(idle))); P.hd[1] += Math.sin(F.sf*PI/3)*.55; }   // 却下：首を振る
  else if (st === 'fall') P = get('fall');
  else if (st === 'down' || st === 'ko') P = get('down');
  else if (st === 'getup') P = get('getup');
  else if (st === 'zukko') P = F.sf < 10 ? get('slip') : get('zukko');
  else if (st === 'tsuk'){ var ts = CM.tsuk; P = F.sf < ts.s + tsA(F) ? get('tsW') : get('tsF'); }
  else if (st === 'tsukOK') P = get('tsH');
  else if (st === 'gag'){ var gk = F.gag ? F.gag.k : ''; P = gk === 'pulled' || gk === 'leave' ? walkPose(get(idle), t, 1, F) : gk === 'mimic' ? get('byeH') : gk === 'flat' ? get('hitH') : gk === 'wall' && F.gag.stuck ? get('splat') : get('fall'); }
  else if (st === 'win') P = ((clock*1.2) % 2 < 1 ? get('win') : get('winB'));
  else P = get(idle);
  return P;
}
function bob(P, t, amp, sp){ var o = JSON.parse(JSON.stringify(P)), s = Math.abs(Math.sin(t*sp)); o.nL[2] += s*amp*9; o.fL[2] += s*amp*9; o.nL[0] -= s*amp*4.5; o.fL[0] -= s*amp*4.5; o.sp[0] += s*amp*1.5; return o; }
function walkPose(P, t, way, F){
  var o = JSON.parse(JSON.stringify(P)), ph = t*(way > 0 ? 9 : -8), s = Math.sin(ph), c = Math.cos(ph);
  o.nL[0] += s*.38; o.fL[0] -= s*.38; o.nL[2] += Math.max(0, -c)*.55; o.fL[2] += Math.max(0, c)*.55;
  o.sp[0] += way > 0 ? .06 : -.04; o.by = (o.by || 0) + Math.abs(s)*.012;
  return o;
}
var camPos = new T.Vector3(0, 1.4, 7), camLook = new T.Vector3(0, 1, 0);
function render(dt){
  clock += dt;
  fighters.forEach(function(F){
    var T0 = poseFor(F), P; seatProps(F);
    // ポーズのつなぎ：攻撃・食らいの始まりは一瞬で切り替え（構えは瞬時に）、それ以外はなめらかに寄せる
    var key = F.st + '|' + (F.st === 'atk' ? F.mvId : '');
    var snap = !F.vis || F.st === 'atk' || (key !== F.visKey && /^(hit|tsuk|tsukOK|zukko|parried|fall|block|cblock)$/.test(F.st));
    P = snap ? T0 : lerpPose(F.vis, T0, 1 - Math.exp(-dt*(F.st === 'hit' ? 14 : 26)));
    if (!snap && P === T0) P = T0;
    F.vis = P; F.visKey = key;
    // 向き：相手の方へ、少しカメラ側へ回して顔を見せる。勝ちポーズはカメラを向く
    var target = F.faceCam ? 0 : F.dir*(PI/2 - .38);
    F.yaw += (target - F.yaw)*(F.faceCam ? .12 : .55); F.obj.rotation.y = F.yaw;
    var ix = F.px != null ? F.px + (F.x - F.px)*ALPHA : F.x, iy = F.py != null ? F.py + (F.y - F.py)*ALPHA : F.y;
    F.obj.position.set(ix, iy, 0);
    // 震え：受けた側は大きく、与えた側は小さく。地上は横・空中は縦も。見た目だけ（判定は動かさない）
    if (F.shake > 0){ var a = F.shakeAmp*(F.shake/12 + .3), sg = (G.frame % 2 ? 1 : -1); F.shk.position.set(sg*a, F.y > .05 ? -sg*a*.6 : 0, 0); } else F.shk.position.set(0, 0, 0);
    applyPose(F, P, clock);
    if (iy < .05 && F.obj.rotation.z === 0 && !(F.st === 'gag' && F.gag && F.gag.k === 'flat')) keepAboveFloor(F, 0);
    // ギャグの見た目：ぺちゃんこ、戻るときのボヨン、星になって回る、巨大な手
    var g = F.gag, sx2 = 1, sy2 = 1;
    if (F.st === 'gag' && g && g.k === 'flat'){ sx2 = 1.5; sy2 = .1; }
    else if (F.boing > 0){ var bt = F.boing/22; sy2 = 1 + Math.sin(F.boing*.9)*.35*bt; sx2 = 1 - (sy2-1)*.5; if (G.stop <= 0) F.boing--; }
    var bigS = F.bigT > 0 ? F.def.bigScale : F.smallT > 0 ? .62 : 1; F.bigVis = (F.bigVis || 1) + (bigS - (F.bigVis || 1))*.15;
    F.shk.scale.set(sx2*F.bigVis, sy2*F.bigVis, sx2*F.bigVis);
    F.obj.rotation.z = F.st === 'gag' && g && g.k === 'star' ? (g.down ? PI : clock*14) : F.st === 'gag' && g && g.k === 'skewer' ? Math.sin(clock*18)*.25 : F.drunkT > 0 ? Math.sin(clock*2.3)*.09 : 0;
    if (F.drunkT > 0 && F.faceNow !== 'shy' && F.st !== 'gag'){ F.faceNow = 'shy'; F.ud.setFace && F.ud.setFace('shy'); }
    var hs2 = F.st === 'atk' && F.mv && F.mv.bigHand && F.mf >= F.mv.s - 3 && F.mf <= F.mv.s + F.mv.a + 8 ? F.mv.bigHand : 1;
    F.J.lHand.scale.setScalar(hs2); F.J.rHand.scale.setScalar(hs2);
    if (F.scythe && F.def.scythe){ var lv = scyLevel(F), dmg = (F.def.paper || 5) - (F.paper || 0); F.scythe.children[0].scale.setScalar(1.5*lv); F.scythe.children[0].rotation.z = Math.min(dmg, 4)*.09; }
    var showH = F.st === 'tsuk' || F.st === 'tsukOK' || F.autoT > 0; if (F.harisen) F.harisen.visible = showH;
    if (F.st !== 'gag' || !F.gag || F.gag.k !== 'leave' && F.gag.k !== 'star') F.obj.visible = !(F.clearT > 0) || (G.frame % 12) < 2;
    if (F.tablet) F.tablet.visible = !!(F.st === 'atk' && F.mv && F.mv.tablet);
    if (F.phone) F.phone.visible = !!(F.st === 'atk' && F.mv && F.mv.phone);
    if (F.cards){ var cardOn = F.st === 'atk' && F.mvKey === 'a5' && F.id === 'tanakappa'; var far = F.dir > 0 ? 0 : 1; F.cards[far].visible = cardOn; F.cards[1-far].visible = false; }
    orientScythe(F, P);
  });
  // 乱入した人（社長・ナイト）
  for (var xk in extras){ var X = extras[xk]; if (!X.obj.visible || X.obj.position.y < -10) continue; var KP = X.trip ? PS.get(X.id, 'zukko') : X.mode === 'guard' ? PS.get(X.id, 'guard') : X.mode === 'strike' ? PS.get(X.id, 'jabH') : walkPose(PS.get(X.id, 'tackle'), clock*2.2, 1, X); X.obj.position.set(X.x, 0, .25); X.obj.rotation.y = X.dir*(PI/2 - .25); applyPose(X, KP, clock); }
  // カメラ：2人の中点。離れたら引く。縦の追従は弱く（ギャグで飛んでいった人は追わない）
  if (fighters.length){
    var A = fighters[0], B = fighters[1], gx = function(F){ return F.st === 'gag' ? Math.max(-CM.stageHalf, Math.min(CM.stageHalf, F.x)) : F.x; };
    var mx = (gx(A) + gx(B))/2, sep = Math.abs(gx(A) - gx(B)), my = Math.min(1.6, Math.max(A.st === 'gag' ? 0 : A.y, B.st === 'gag' ? 0 : B.y));
    var dist = Math.max(5.6, Math.min(8.4, 4.9 + sep*.85));
    var tx = Math.max(-CM.stageHalf + 1.6, Math.min(CM.stageHalf - 1.6, mx));
    camPos.x += (tx - camPos.x)*.12; camPos.y += (1.32 + my*.35 - camPos.y)*.08; camPos.z += (dist - camPos.z)*.08;
    camLook.set(camPos.x, .98 + my*.3, 0);
  }
  var sx = 0, sy = 0;
  if (camShake.f < camShake.L){ var k = 1 - camShake.f/camShake.L, a2 = camShake.a*k*(camPos.z/6); sx = (Math.random()-.5)*2*a2; sy = (camShake.f % 2 ? 1 : -1)*a2; camShake.f++; }
  cam.position.set(camPos.x + sx, camPos.y + sy, camPos.z); cam.lookAt(camLook.x + sx, camLook.y + sy, 0);
  cineDraw(sx, sy);
  if (showBoxes) drawBoxes();
  renderer.render(scene, cam);
}

/* ---------- デバッグ：判定の表示 ---------- */
function drawBoxes(){
  if (boxG) scene.remove(boxG); boxG = new T.Group();
  var add = function(b, c){ var g = new T.BufferGeometry().setFromPoints([new T.Vector3(b[0], b[2], .6), new T.Vector3(b[1], b[2], .6), new T.Vector3(b[1], b[3], .6), new T.Vector3(b[0], b[3], .6), new T.Vector3(b[0], b[2], .6)]); boxG.add(new T.Line(g, new T.LineBasicMaterial({ color:c, depthTest:false }))); };
  fighters.forEach(function(F){ hurtBoxes(F).forEach(function(b){ add(b, tsukActive(F) ? 0xffaa00 : 0x33aaff); }); var h = hitBox(F); if (h) add(h, 0xff2244); });
  projs.forEach(function(p){ add([p.x-p.r, p.x+p.r, p.y-p.r, p.y+p.r], 0xff2244); });
  boxG.renderOrder = 20; scene.add(boxG);
}

/* ================= 3本技の演出（cine） =================
   試合の状態は G.cine = { id, f, a, short, skip, d, ko, hold } だけ（巻き戻しで戻る）。f は演出のフレーム（負の間は「決裁印ドン」の止めで、通常画面のまま）。
   絵は fight/cine/<id>.js の draw(api, st, f, A, B, o) が f だけから決める（描画で試合の値は動かさない）。
   演出の舞台は決まった形：撃った側 A が左（x = -0.8、右向き）、受ける側 B が右（x = +0.8、左向き）。実際の立ち位置とは関係なく、毎フレームこの形に置き直してから draw を呼ぶ。
   部品が無い・壊れているときは、汎用の短い演出（CINE_FB）で代わりをする。調整用の数値は CM.cine（data.js）。 */
var CINE = window.FIGHT_CINE = window.FIGHT_CINE || {};
var CG = CM.cine, GA = CM.gauge;
var cineRoot = new T.Group(); scene.add(cineRoot);
var cineGrp = {}, cineSt = {}, cineBad = {}, cineCurG = null, cineCam = null, cineUI = {}, cineUsed = {}, cinePrevF = -1, cineNowF = 0, cinePrevKey = '', cineWas = null, cineDir = [1, -1], cineTintOn = false, cineFov = 28;
var cineTint = document.createElement('div'); cineTint.id = 'cineTint'; cineTint.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0';
(function(){ var fl = $('flash'); if (fl && fl.parentNode) fl.parentNode.insertBefore(cineTint, fl); else document.body.appendChild(cineTint); })();
function chash(a, b){ var h = Math.imul((a | 0) + 0x9e3779b9, 2654435761) ^ Math.imul((b | 0) + 0x7f4a7c15, 1597334677); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; h = Math.imul(h, 3266489917); h ^= h >>> 16; return (h >>> 0)/4294967296; }
function cineIdle(p){ return p.id === 'tanakappa' ? 'sIdle' : 'guard'; }
function cineView(p){ if (!(p.def && p.shk && p.side < 2)) return p; var v = Object.create(p); v.dir = cineDir[p.side]; return v; }   // 本物の選手は、向きだけ差し替えた写しでポーズを当てる（試合の値は書き換えない）
var capi = {
  T:T,
  add:function(o){ if (cineCurG && o) cineCurG.add(o); return o; },
  cam:function(px, py, pz, tx, ty, tz, fov){ cineCam = { px:px, py:py, pz:pz, tx:tx, ty:ty, tz:tz, fov:fov || 28 }; cam.position.set(px, py, pz); cam.lookAt(tx, ty, tz); },
  face:function(o){ if (o) o.quaternion.copy(cam.quaternion); return o; },   // 板をカメラへ向ける（api.cam のあとで呼ぶ）
  text:function(s, h, fill, stroke){ return textPlane(String(s), h || .4, fill || '#ffffff', stroke === undefined ? '#1b2130' : stroke); },
  box:function(w, h, d, c){ var m = new T.Mesh(new T.BoxGeometry(w, h, d), toon(c || '#ffffff')); m.castShadow = true; return outl(m, Math.max(.006, Math.min(.03, Math.max(w, h, d)*.02))); },
  sphere:function(r, c){ var m = new T.Mesh(new T.SphereGeometry(r, 18, 12), toon(c || '#ffffff')); m.castShadow = true; return outl(m, Math.max(.006, Math.min(.03, r*.04))); },
  plane:function(w, h, c){ return new T.Mesh(new T.PlaneGeometry(w, h), toon(c || '#ffffff', { side:T.DoubleSide })); },
  puppet:function(id){
    var p = makeExtra(id); p.isPuppet = 1; p.obj.visible = false; if (cineCurG) cineCurG.add(p.obj);
    var tidy = function(q){ var ud = q.ud; try { if (ud.setProp) ud.setProp('scythe', false); } catch (e){} ['harisen', 'tablet', 'phone'].forEach(function(k){ var o = ud.props && ud.props[k]; if (o && o.isObject3D) o.visible = false; }); };
    tidy(p);
    if (C.hasGLB && !C.hasGLB(id) && C.load) C.load(id).then(function(ok){   // まだ読めていない人は図形の仮の姿で作っておき、読めたら中身を入れ替える
      if (!C.hasGLB(id)) return; var q = makeExtra(id); scene.remove(q.obj); tidy(q); p.obj.remove(p.shk); p.shk = q.shk; p.obj.add(q.shk); p.g = q.g; p.ud = q.ud; p.u = q.u; p.J = q.J; p.faceNow = null; });
    return p;
  },
  pose:function(p, a, b, k){   // api.pose(p, 'win')／api.pose(p, 'jabW', 'jabH', 0.5)（2 つのポーズの間）。place のあとで呼ぶ
    if (!p || !p.J) return; var P = typeof a === 'string' ? PS.get(p.id, a) : a; if (b != null){ var P2 = typeof b === 'string' ? PS.get(p.id, b) : b; P = lerpPose(P, P2, Math.max(0, Math.min(1, k == null ? 1 : k))); }
    var v = cineView(p); applyPose(v, P, clock); if (v !== p){ p.faceNow = v.faceNow; orientScythe(v, P); }
    if (p.obj.position.y < .05 && p.obj.rotation.z === 0 && p.obj.rotation.x === 0) keepAboveFloor(v, p.obj.position.y);
  },
  place:function(p, x, y, dir, scale, z){   // dir：1 で右向き、-1 で左向き。省くと今の向きのまま
    if (!p || !p.obj) return; var real = p.def && p.shk && p.side < 2;
    if (dir){ if (real) cineDir[p.side] = dir > 0 ? 1 : -1; else p.dir = dir > 0 ? 1 : -1; }
    var d = real ? cineDir[p.side] : p.dir;
    p.obj.position.set(x, y || 0, z || 0); p.obj.rotation.y = d*(PI/2 - .38); p.obj.scale.setScalar(scale == null ? 1 : scale); p.obj.visible = true;
    if (!real){ p.x = x; p.y = y || 0; }
  },
  ui:function(key, text, cls, x, y, o){
    var e = cineUI[key]; if (!e){ e = cineUI[key] = document.createElement('div'); $('pops').appendChild(e); }
    var cn = 'pop ' + (cls || ''), s = e.style; if (e.className !== cn) e.className = cn; text = String(text); if (e._t !== text){ e.textContent = text; e._t = text; }
    o = o || {}; s.left = x + '%'; s.top = y + '%'; s.transform = 'translate(-50%,-50%)' + (o.rot ? ' rotate(' + o.rot + 'deg)' : '') + (o.scale != null ? ' scale(' + o.scale + ')' : '');
    s.color = o.color || ''; s.fontSize = o.size ? (typeof o.size === 'number' ? o.size + 'px' : o.size) : ''; s.opacity = o.alpha != null ? o.alpha : 1; cineUsed[key] = 1;
  },
  sfx:function(n, o){ sfx(n, o); },
  blip:function(freq, dur, type, vol){ if (!actx || !audioOK) return; try { var o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime, du = dur || .08; o.type = type || 'square'; o.frequency.value = freq; g.gain.setValueAtTime(vol == null ? .2 : vol, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + du); o.connect(g); g.connect(aOut || actx.destination); o.start(t0); o.stop(t0 + du + .02); } catch (e){} },   // 音程を変えられる短い音（レジ音が上がっていく、など）
  hit:function(kind){ hitSnd(kind || 'md'); },
  flash:function(n){ flash(n || 1); },
  shake:function(a, f){ shakeCam(a, f || 12); },
  tint:function(c, a){ if (!c){ cineTint.style.opacity = 0; return; } cineTint.style.background = c; cineTint.style.opacity = a == null ? .35 : a; cineTintOn = true; },
  cross:function(F0){ return cinePrevF < F0 && F0 <= cineNowF; },
  hash:function(f, i){ return chash(f, i || 0); },
  ease:function(t){ t = t < 0 ? 0 : t > 1 ? 1 : t; return t*t*(3 - 2*t); },
  clamp:function(x, a, b){ return x < a ? a : x > b ? b : x; }
};
/* 部品が無いときの汎用の演出（2.5 秒）：カットイン → 踏み込み → 決め */
var CINE_FB = { name:'', len:150, shortLen:100, finishF:90,
  build:function(api){ var s = { star:api.add(new T.Mesh(burstGeo, new T.MeshBasicMaterial({ color:'#fff6c8', transparent:true, depthTest:false, side:T.DoubleSide }))) }; s.star.renderOrder = 12; return s; },
  draw:function(api, s, f, A, B, o){
    var e = api.ease, k, fin = o.finishF, t = f - fin; s.star.visible = false;
    if (f < 40){ k = e(f/14); api.place(A, -.8, 0, 1); api.pose(A, 'win'); api.place(B, .8, 0, -1); api.cam(-.8 + 1.1*(1 - k), 1.42, 5.2 - k*2.6, -.8, 1.28, 0, 28); api.ui('nm', o.name, 'big', 50, 80, { scale:1 + (1 - k)*.8, rot:-3 }); if (api.cross(0)){ api.sfx('cutin'); api.flash(1); } }
    else if (t < 0){ k = (f - 40)/(fin - 40); api.place(A, -.8 + e(k)*.95, 0, 1); api.pose(A, 'jabW'); api.place(B, .8, 0, -1); api.pose(B, 'block'); api.cam(.1, 1.3, 5.4 - k*1.2, .3, 1.1, 0, 28); api.ui('q', '！？', 'cue', 62, 30); }
    else {
      var stop = Math.min(t, 20), fly = Math.max(0, t - 20), amp = .12*(1 - stop/24);
      api.place(A, .15, 0, 1); api.pose(A, 'jabH');
      api.place(B, .8 + (api.hash(f, 1) - .5)*2*amp*(fly ? 0 : 1) + fly*.11, (fly ? Math.sin(Math.min(1, fly/36)*PI)*1.3 : 0) + (api.hash(f, 2) - .5)*amp*(fly ? 0 : 1), -1); api.pose(B, fly ? 'fall' : 'hitH');
      api.cam(.4, 1.25, 4.6 + fly*.03, .5 + fly*.03, 1.05, 0, 28);
      if (t < 14){ s.star.visible = true; s.star.position.set(.62, 1.15, .6); s.star.scale.setScalar(.25 + t*.04); s.star.rotation.z = t*.3; s.star.material.opacity = 1 - t/14; }
      if (api.cross(fin)){ api.flash(4); api.shake(.14, 26); api.hit('hv'); api.sfx('explosion'); }
      if (t > 22) api.ui('dm', o.name + ' -' + o.dmg, 'big', 50, 30, { rot:-3, scale:t < 30 ? 1.6 - (t - 22)*.075 : 1 });
    }
  },
  clear:function(){} };
function cineOK(id){ var m = CINE[id]; return !!(m && typeof m.draw === 'function' && m.len > 40 && !cineBad[id]); }
function cineInfo(id){   // 試合に効くのは長さだけ（部品が同じなら 2 台で同じ）
  var m = CINE[id]; if (!(m && typeof m.draw === 'function' && m.len > 40)) m = CINE_FB;
  var len = Math.round(m.len), fin = Math.max(CG.cutF + 1, Math.min(len - 1, Math.round(m.finishF || len*.7)));
  return { m:m, len:len, fin:fin, name:m.name || (D.chars[id] && D.chars[id].moves.sp3 && D.chars[id].moves.sp3.name) || '決裁' };
}
function cineBuild(id){   // 試合の始めに 1 回：演出の部品を作っておく（まとまりは隠しておく）
  ['_fb', id].forEach(function(k){
    if (cineGrp[k]) return; var m = k === '_fb' ? CINE_FB : CINE[k]; if (!m) return;
    var g = cineGrp[k] = new T.Group(); g.visible = false; cineRoot.add(g); cineCurG = g;
    try { cineSt[k] = (m.build ? m.build(capi) : null) || {}; } catch (e){ cineBad[k] = 1; cineSt[k] = {}; if (window.console) console.error('cine build ' + k, e); }
    cineCurG = null;
  });
}
function cineRestore(){   // 演出で動かした選手の見た目を戻す
  fighters.forEach(function(F){ F.obj.rotation.x = 0; F.obj.scale.set(1, 1, 1); F.obj.position.z = 0; F.obj.visible = true; F.shk.rotation.set(0, 0, 0); });
}
function cineOff(){
  var k = cineWas; cineWas = null; for (var g in cineGrp) cineGrp[g].visible = false;
  if (k){ var m = k === '_fb' ? CINE_FB : CINE[k]; try { if (m && m.clear){ cineCurG = cineGrp[k]; m.clear(capi, cineSt[k]); } } catch (e){} cineCurG = null; }
  for (var u in cineUI){ cineUI[u].remove(); } cineUI = {}; cineUsed = {}; cineTint.style.opacity = 0; cineTintOn = false;
  if (cineFov !== 28){ cineFov = 28; cam.fov = 28; cam.updateProjectionMatrix(); }
  cineRestore(); cinePrevKey = '';
}
function cineDraw(sx, sy){   // 毎描画：通常の絵を置いたあとで呼ぶ。演出中ならカメラごと上書きする
  var c = G.cine, on = !!(c && c.f >= 0 && fighters.length === 2 && (screen === 'hud' || screen === 'pause'));
  if (!on){ if (cineWas) cineOff(); return; }
  var I = cineInfo(c.id), A = fighters[c.a], B = fighters[1 - c.a], k = cineOK(c.id) && cineGrp[c.id] ? c.id : '_fb', m = k === '_fb' ? CINE_FB : CINE[k];
  if (!cineGrp[k]) cineBuild(c.id);
  if (cineWas && cineWas !== k) cineOff();
  if (!cineWas){ clearPops(); for (var xk in extras) extras[xk].obj.visible = false; }
  cineWas = k; for (var g in cineGrp) cineGrp[g].visible = g === k;
  var key = c.id + '|' + c.a + '|' + (c.n || 0);
  if (key !== cinePrevKey || c.f < cinePrevF || c.f - cinePrevF > 8) cinePrevF = c.f - 1;   // 飛ばした・巻き戻したときは、間の音をまとめて鳴らさない
  cinePrevKey = key; cineNowF = c.f;
  // 決まった舞台に置き直す（A 左・B 右）
  cineRestore(); cineDir[c.a] = 1; cineDir[1 - c.a] = -1; cineCam = null; cineUsed = {}; cineTintOn = false;
  capi.cam(0, 1.35, 6.2, 0, 1, 0, 28); cineCam = null;
  capi.place(A, -.8, 0, 1); capi.pose(A, cineIdle(A)); capi.place(B, .8, 0, -1); capi.pose(B, cineIdle(B));
  [A, B].forEach(function(F){ F.obj.rotation.z = 0; F.shk.position.set(0, 0, 0); F.shk.scale.set(1, 1, 1); if (F.harisen) F.harisen.visible = false; if (F.tablet) F.tablet.visible = false; if (F.phone) F.phone.visible = false; if (F.cards){ F.cards[0].visible = F.cards[1].visible = false; } });
  var o = { short:!!c.short, ko:!!c.ko, len:I.len, finishF:I.fin, skip:c.skip || 0, dmg:c.d || CG.dmg, name:I.name, ax:-.8, bx:.8 };
  cineCurG = cineGrp[k];
  try { m.draw(capi, cineSt[k], c.f, A, B, o); }
  catch (e){ if (!cineBad[k]){ cineBad[k] = 1; if (window.console) console.error('cine draw ' + k, e); window.__cineErr = String(e && e.stack || e); } }
  cineCurG = null;
  for (var u in cineUI) if (!cineUsed[u]){ cineUI[u].remove(); delete cineUI[u]; }
  if (!cineTintOn) cineTint.style.opacity = 0;
  var cc = cineCam || { px:0, py:1.35, pz:6.2, tx:0, ty:1, tz:0, fov:28 };
  if (cc.fov !== cineFov){ cineFov = cc.fov; cam.fov = cc.fov; cam.updateProjectionMatrix(); }
  cam.position.set(cc.px + sx, cc.py + sy, cc.pz); cam.lookAt(cc.tx + sx, cc.ty + sy, cc.tz);
  cinePrevF = c.f;
}
/* ---- 試合の側（巻き戻しの対象）---- */
function cineBegin(A, B, dmg){   // 始動が当たった：場を片付けて、止めのあと演出へ
  clearProj(); clearEnts(); G.ts = null; $('tstop').classList.remove('on'); G.conv = null; G.stop = 0; G.slow = 0;
  A.sp3N = (A.sp3N || 0) + 1;
  G.cine = { id:A.id, f:-CG.stampF, a:A.side, short:A.sp3N > 1 ? 1 : 0, skip:0, d:dmg, ko:B.hp - dmg <= 0 ? 1 : 0, n:A.sp3N, hold:0, koDone:0 };
}
function cineStep(h0, h1){   // 演出中の 1 フレーム：入力は「飛ばす」だけを読む
  var c = G.cine, I = cineInfo(c.id);
  if (c.hold) return;
  if (c.f >= 0){
    var am = G.aiMask | 0;   // CPU の側（試合の始めに決まる。記録の再現でも同じ値になる）
    [h0, h1].forEach(function(h, i){ var p = fighters[i].inp.prev || {}; if (!(am & (1 << i)) && ((h.a && !p.a) || (h.b && !p.b) || (h.c && !p.c) || (h.t && !p.t))) c.skip |= 1 << i; });
    [0, 1].forEach(function(i){ if ((am & (1 << i)) && (c.skip & (1 << (1 - i)))) c.skip |= 1 << i; });   // CPU は人に合わせる
  }
  if (c.f >= 0){   // 再生の速さ：rate 倍（1 未満でゆっくり）。決め以降は rateFin。進めないフレームは同じ絵のまま
    var rt = c.f >= I.fin ? (CG.rateFin || 1) : (CG.rate || 1); c.t = (c.t || 0) + 1;
    if (rt < 1 && Math.floor(c.t*rt) === Math.floor((c.t - 1)*rt)) return;
  }
  c.f++;
  if (c.f < 0) return;
  if (c.short && c.f >= CG.cutF && c.f < I.fin) c.f = I.fin;                       // 2 回目からは、カットインのあと決めへ
  if (c.skip === 3 && c.f >= CG.skipMin && c.f < I.fin) c.f = I.fin;               // 2 人とも押したら決めへ
  if (c.ko && !c.koDone && c.f >= I.fin + 20){ c.koDone = 1; big('K.O.'); sfx('explosion'); }   // 決めカットがそのまま KO 演出
  if (c.f >= I.len) cineEnd();
}
function cineEnd(){
  var c = G.cine, A = fighters[c.a], B = fighters[1 - c.a]; G.cine = null;
  gain(B, c.d*GA.hurt);   // 殴られた側は溜まる（撃った側はゲージ技なので溜まらない）
  dcause(B, ((window.FIGHT_CINE && FIGHT_CINE[c.id] && FIGHT_CINE[c.id].name) || '3本技') + '（3本技）', 4);
  B.hp = Math.max(0, B.hp - c.d); B.trailT = 40; B.combo = 0; B.hameDmg = 0; B.hameN = 0; B.hameT = 0; A.combo = 0;
  if (B.def.revive && !B.revived && B.hp > 0 && B.hp < B.def.revive.under){ B.revived = 1; B.hp += B.def.revive.heal; line(B, B.def.revive.line); sfx('chime'); }
  // 位置：撃った側はその場、受けた側は少し離れてダウン
  var d = A.dir || 1, bx = A.x + d*CG.endGap; if (Math.abs(bx) > CM.stageHalf){ bx = Math.sign(bx)*CM.stageHalf; A.x = bx - d*CG.endGap; }
  [A, B].forEach(function(F){ F.y = 0; F.vx = F.vy = 0; F.gag = null; F.faceCam = 0; F.inp.at = {}; F.jug = 0; F.px = null; F.py = null; });
  B.x = bx; A.dir = d; B.dir = -d; setSt(A, 'idle'); setSt(B, 'down');
  popAt(B, '-' + c.d, 'big', .8, 60);
  if (B.hp <= 0 && G.phase === 'fight'){ G.phase = 'ko'; G.phaseF = CG.koF; G.ko = B; G.winner = A; G.koCine = 1; setSt(B, 'ko'); }
}
/* 確認用：fight.html?cine=mahoro&vs=kirari&at=300（その場面で止める）／&play=1（頭から再生）／&short=1（短縮版）／&ko=1（KO になる場合）／&side=1（撃つ側が 2P） */
function cineTest(id, vs, at, opt){
  opt = opt || {}; var sd = opt.side ? 1 : 0;
  var ready = fighters.length === 2 && fighters[sd].id === id && fighters[1 - sd].id === vs && (screen === 'hud' || screen === 'pause');
  var go = function(){
    if (!ready){ G.mode = 'vs'; G.pick = sd ? [vs, id] : [id, vs]; startMatch(); camPos.set(0, 1.35, 6.2); }
    G.paused = false; G.phase = 'fight'; G.phaseF = 100; G.ko = null; G.winner = null; G.stop = 0; G.slow = 0; big(''); tip('', 0); clearPops();
    var A = fighters[sd], B = fighters[1 - sd]; A.hp = CM.hp; B.hp = opt.ko ? 100 : CM.hp; setSt(A, 'idle'); setSt(B, 'idle');
    A.sp3N = opt.short ? 1 : 0; cineBegin(A, B, CG.dmg);
    G.cine.f = opt.play ? 0 : Math.max(0, at | 0); G.cine.hold = opt.play ? 0 : 1;
    render(DT); document.body.setAttribute('data-ready', '1');
    return { id:id, vs:vs, f:G.cine.f, len:cineInfo(id).len, finishF:cineInfo(id).fin, own:cineOK(id), err:window.__cineErr || null };
  };
  if (ready) return Promise.resolve(go());
  var nd = needIds(id).concat(needIds(vs));
  return Promise.all(nd.map(function(n){ return C.load ? C.load(n) : true; })).then(go);
}

/* ================= トレーニング =================
   相手の動き・ハメ抜け・ゲージ・ハリセンを選べる自由練習（ひとりで遊ぶ形のまま）。体力は自動で戻り、時間は減らず、K.O. にならない。設定は「ひと休み」で変える */
var TRO = { tDummy:{ k:'dummy', n:'相手の動き', v:['棒立ち', 'しゃがみ', 'ガード', 'ジャンプ', 'CPU と戦う'] }, tEsc:{ k:'esc', n:'相手のハメ抜け', v:['しない', 'ハメ抜けする', 'ハメ返しする（光った瞬間）'] },
            tGauge:{ k:'gauge', n:'自分のゲージ', v:['ふつうに溜める', 'いつも満タン'] }, tHari:{ k:'hari', n:'自分のハリセン', v:['3枚', '減らない'] } };
function trainDraw(){ var on = !!(G.train && G.mode === 'cpu'); Object.keys(TRO).concat(['tReset']).forEach(function(m){ var b = $('pmenu').querySelector('[data-m=' + m + ']'); if (!b) return; b.hidden = !on; $('keysP').style.display = on ? 'none' : ''; $('pause').classList.toggle('tr', on); var o = TRO[m]; if (on && o) b.innerHTML = o.n + ' <small>' + o.v[G.train[o.k] || 0] + '（押すと切りかえ）</small>'; }); }
function trainThink(F, O){
  var tr = G.train, out = { u:0, d:0, l:0, r:0, a:0, b:0, c:0, t:0 }; if (G.phase !== 'fight') return out;
  if (tr.dummy === 4) return cpuThink(F, O);
  if (hamed(F) && F.harisenN > 0 && G.frame % 2 === 0 && ((tr.esc === 1 && F.hameT > 20 && !hameGlow(F)) || (tr.esc === 2 && hameGlow(F)))) out.t = 1;
  if (tr.dummy === 1) out.d = 1; else if (tr.dummy === 2) out[O.x > F.x ? 'l' : 'r'] = 1; else if (tr.dummy === 3 && actionable(F)) out.u = 1;
  return out;
}
function trainTick(F0, F1){
  var tr = G.train; if (G.phase !== 'fight') return;
  G.timer = CM.roundSec*60;
  [F0, F1].forEach(function(F){ if (F.hp <= 0) F.hp = 1; if ((F.actT || 0) >= 50 && F.hp < CM.hp && !G.cine){ F.hp = CM.hp; F.trail = CM.hp; F.healed = 0; F.revived = 0; } });   // しばらく食らっていなければ体力を戻す
  if (tr.hari) F0.harisenN = HAME.per; if (tr.dummy !== 4 || !hamed(F1)) F1.harisenN = HAME.per;
  if (tr.gauge === 1 && !G.cine && F0.st !== 'atk') F0.gauge = GA.max;
  if (tr.dummy !== 4) F1.gauge = 0;
  var d = F1.hameDmg || 0; if (d > 0 && F1.combo > 0){ tr.cur = { n:F1.combo, d:d }; if (d > (tr.best || 0)) tr.best = d; }   // 相手に入れたダメージ（1つのハメの合計）
  if (G.frame % 6 === 0){ var el = $('train'); if (el){ var c = tr.cur || { n:0, d:0 }, t = 'トレーニング　ダメージ ' + c.d + '（' + c.n + ' HIT）　最大 ' + (tr.best || 0) + '　' + (IS_TOUCH ? 'Ⅱ で設定' : 'Esc で設定'); if (el.textContent !== t) el.textContent = t; } }
}

/* ================= CPU ================= */
function spDir(out, fwd){ var r = Math.random(); if (r < .28) return; if (r < .52) out[fwd] = 1; else if (r < .74) out.u = 1; else out.d = 1; }
function cpuThink(F, O){
  var ai = F.ai, CP = (G.mode === 'cpu' && D.cpuLv && D.cpuLv[window.FIGHT_CPU_LV]) || D.cpu, out = { u:0, d:0, l:0, r:0, a:0, b:0, c:0, t:0 };   // ひとりで遊ぶときは、選んだ強さ（よわい・ふつう・つよい）
  ai.hist.push({ st:O.st, mv:O.mv, mf:O.mf, id:O.mvId, x:O.x, y:O.y, vy:O.vy, sf:O.sf }); if (ai.hist.length > 40) ai.hist.shift();
  if (G.phase !== 'fight'){ ai.walk = null; return out; }
  // ハメ抜け：大きなハメを食らっていて、ハリセンが残っていれば、ときどき抜ける（光っている時を少し狙う）
  if (hamed(F) && F.harisenN > 0 && F.hameT > 18 && (F.st === 'gag' || F.combo >= 3 || F.hameDmg > 150)){
    var full = F.gauge >= GA.max - 60, want = hameGlow(F) ? (full ? CP.glowFull : .07) : (full ? .008 : .025);   /* ゲージが貯まっていたら、光った瞬間を待つ（ハメ返し → 3本技） */ if (Math.random() < want*(CP.escape || 1) && !(ai.last && ai.last.t)){ out.t = 1; ai.last = out; return out; }
  }
  if (hamed(O) && O.harisenN > 0 && hameGlow(O) && (O.hameDmg || 0) >= 120 && actionable(F) && Math.random() < (CP.readGlow || 0) && !(ai.last && ai.last.t)){ out.t = 1; ai.last = out; return out; }   // ハメている側：相手のハリセンが光ったら、ときどきツッコミを振ってハメ返しを読む
  // 人らしさ①：反応の遅れは毎回ばらつく（20F ごとに引き直す）
  if (!(ai.rT > 0)){ ai.react = CP.react + Math.floor(Math.random()*((CP.reactVar || 0) + 1)); ai.rT = 20; } ai.rT--;
  // 人らしさ②：自分の技が返されたか・通ったかを覚えて、返された技は出しにくくする
  var mem = ai.mem || (ai.mem = {});
  if (F.st === 'zukko' && F.mvKey && ai.zkId !== F.mvId){ ai.zkId = F.mvId; (mem[F.mvKey] = mem[F.mvKey] || { ok:0, bad:0 }).bad++; }
  if (F.st === 'atk' && F.mv && F.hitAny && ai.okId !== F.mvId){ ai.okId = F.mvId; (mem[F.mvKey] = mem[F.mvKey] || { ok:0, bad:0 }).ok++; }
  var seen = ai.hist[Math.max(0, ai.hist.length - 1 - (ai.react || CP.react))], dist = Math.abs(O.x - F.x), fwd = O.x > F.x ? 'r' : 'l', back = fwd === 'r' ? 'l' : 'r';
  var R = Math.random()/(CP.aggr || 1), me = F.id;   // aggr：手数（小さいほど攻めも反応も減る）
  var press = function(k){ if (!ai.last || !ai.last[k]) out[k] = 1; };
  var done = function(){ if (CP.miss && (out.a || out.b || out.c || out.t) && Math.random() < CP.miss){ out.a = out.b = out.c = out.t = 0; } ai.last = out; return out; };   // ときどき押し損じる
  // 大技（ボケ）を出す前に、ツッコまれそうかを見る。返された回数が多い技ほど控える
  var risky = function(){ var k = out.u ? 'spB' : out[fwd] ? 'spC' : out.d ? 'spD' : 'spA', m = F.def.moves[k]; if (!m || !(m.boke || F.reproT > 0)) return false;
    var near = dist < 2.6 && (actionable(O) || O.st === 'tsuk'), r = mem[k] || { ok:0, bad:0 }, trust = (r.ok + 1)/(r.ok + r.bad + 2);
    return near && Math.random() > trust*(CP.bokeDare || 1); };
  // ゲージ：出せる技だけを選ぶ（足りない技を押して「却下」にならない）
  var SPK = ['spA', 'spB', 'spC', 'spD'];
  var canSp = function(k){ var m = F.def.moves[k]; return !!m && !(F.sealed && F.sealed[k]) && (m.cost | 0)*GA.unit <= F.gauge; };
  var spKey = function(k){ if (k === 'spB') out.u = 1; else if (k === 'spC') out[fwd] = 1; else if (k === 'spD') out.d = 1; };
  var costOf = function(n){ return SPK.filter(function(k){ return (F.def.moves[k].cost | 0) === n && canSp(k); }); };
  var spPress = function(){ var free = costOf(0), paid = costOf(1), k = paid.length && Math.random() < (F.gauge >= 200 ? CP.sp1Save : CP.sp1Mix) ? paid[Math.random()*paid.length | 0] : free.length ? free[Math.random()*free.length | 0] : null;   // 1本技は混ぜる。3本を狙って貯めているときは控える
    if (!k) return; press('c'); spKey(k); if (risky()){ out.c = 0; out.u = 0; out.d = 0; out[fwd] = 0; } };
  var s3Press = function(){ press('a'); press('b'); };
  // 歩き・ジャンプは決めたらしばらく続ける（毎フレーム選び直すと前後に震える）
  var walkFor = function(way, n, jump){ ai.walk = { way:way, n:n, jump:!!jump }; };
  // 相手のボケを見てツッコミ（1つの技につき1回だけ判断）
  if (seen.st === 'atk' && seen.mv && (seen.mv.boke || (O.reproT > 0 && F.def.debugMv)) && seen.mf < seen.mv.s && ai.seenMv !== seen.id){
    ai.seenMv = seen.id;
    if (dist < (seen.mv.hb ? seen.mv.hb[1] + .6 + (seen.mv.sp3 ? 1.4 : 0) : 3) && R < CP.tsukChance*(seen.mv.sp3 ? 1.5 : 1)){   /* 3本技の予告（特大の！！！と警報）は気づきやすい */ press('t'); ai.walk = null; return done(); }
  }
  // 飛んでくる星
  var pr = projs.find(function(p){ return p.owner !== F && Math.abs(p.x - F.x) < 1.6 && Math.sign(F.x - p.x) === Math.sign(p.vx); });
  if (pr && !ai.prSeen){ ai.prSeen = 1; ai.prG = Math.random() < (CP.projGuard == null ? 1 : CP.projGuard); if (R < CP.tsukChance*.8){ press('t'); ai.walk = null; return done(); } }
  if (pr && ai.prG && actionable(F)){ out[back] = 1; return done(); }
  if (!pr) ai.prSeen = 0;
  // 対空（1回のジャンプにつき1回だけ判断）
  if (O.y > .4 && dist < 1.7 && O.vx*(F.x - O.x) >= 0 && !ai.aaDone){ ai.aaDone = 1; if (R < CP.antiAir && actionable(F)){ if (canSp('spB')){ press('c'); out.u = 1; } else press('b'); ai.walk = null; return done(); } }
  if (O.y <= 0) ai.aaDone = 0;
  // ガード（1つの技につき1回だけ決めて、その技のあいだは続ける）
  if (seen.st === 'atk' && dist < 2.4){
    if (ai.guardFor !== seen.id){ ai.guardFor = seen.id; ai.guarding = Math.random() < CP.guardChance; ai.guardLow = seen.mv && seen.mv.low && Math.random() < .7; }
    if (ai.guarding && (actionable(F) || F.st === 'block' || F.st === 'cblock')){ out[back] = 1; if (ai.guardLow) out.d = 1; ai.walk = null; return done(); }
  }
  // コンボ・反撃
  if (F.st === 'atk' && F.hitAny && F.mv && F.mv.cancel){ if (ai.cnId !== F.mvId){ ai.cnId = F.mvId; ai.cnOk = Math.random() < (CP.combo == null ? 1 : CP.combo); } var ck = !ai.cnOk ? null : canSp('spC') && (!(F.def.moves.spC.cost > 0) || F.gauge < GA.max - 40) ? 'spC' : canSp('spA') ? 'spA' : null; if (ck){ press('c'); spKey(ck); } return done(); }
  var opening = O.st === 'zukko' || O.st === 'parried' || (O.st === 'tsuk' && O.sf > CM.tsuk.s + CM.tsuk.a) || (O.st === 'atk' && O.mf > O.mv.s + O.mv.a && O.mf < O.mv.s + O.mv.a + O.mv.r - 6);
  if (!opening){ ai.s3No = 0; ai.k2No = 0; ai.pnSet = 0; }
  // 人らしさ③：隙は「遅れて見えた姿」で気づく。気づいても取りこぼす（1つの隙につき1回だけ決める）
  else { var seenOpen = seen.st === 'zukko' || seen.st === 'parried' || (seen.st === 'tsuk' && seen.sf > CM.tsuk.s + CM.tsuk.a) || (seen.st === 'atk' && seen.mv && seen.mf > seen.mv.s + seen.mv.a);
    if (!seenOpen) opening = false; else { if (!ai.pnSet){ ai.pnSet = 1; ai.pnOk = Math.random() < (CP.punish == null ? 1 : CP.punish); } if (!ai.pnOk) opening = false; } }
  if (opening && actionable(F)){
    // 相手の大きな隙：ゲージが満タンなら 3本技（ハメ返しのずっこけ 60F には確定）、2本あれば 2本技。人らしく、ときどき見送る（1つの隙につき1回だけ判断）
    var left = (O.st === 'zukko' || O.st === 'parried') ? O.stun - O.sf : O.st === 'atk' ? O.mv.s + O.mv.a + O.mv.r - O.mf : 0;
    if (F.gauge >= GA.max && dist < 2.1 && left >= 30 && !ai.s3No){ if (Math.random() < CP.sp3Punish){ s3Press(); ai.walk = null; return done(); } ai.s3No = 1; }
    var k2 = costOf(2)[0]; if (k2 && F.gauge < GA.max - 40 && left >= 20 && !ai.k2No){ if (Math.random() < CP.sp2Punish){ press('c'); spKey(k2); ai.walk = null; return done(); } ai.k2No = 1; }
    if (dist < 1.1 || (dist < 1.9 && me === 'tanakappa')) press('b'); else out[fwd] = 1; ai.walk = null; return done(); }
  if (!actionable(F)){ return done(); }
  // 再現待ちにされた側：人は手を出さずに下がるかガードで固まる
  if (F.reproT > 0 && dist < 1.8){ var q0 = Math.random(); if (q0 < .5){ out[back] = 1; } else if (q0 < .9){ out[back] = 1; out.d = q0 < .7 ? 1 : 0; } else if (q0 < .93) press('a'); return done(); }
  // ひへい：再現待ちの相手には 強（ガード不能）か 弱 か 待ってツッコミ
  if (F.def.debugMv && O.reproT > 0 && actionable(F)){ if (dist > 1.15){ out[fwd] = 1; return done(); } var q1 = Math.random(); if (q1 < .05) press('b'); else if (q1 < .08) press('a'); return done(); }
  if (F.def.debugMv && actionable(F) && dist > 1.8 && dist < 2.9 && R < .025){ press('c'); out[fwd] = 1; return done(); }   // コントローラー投げ
  if (F.gauge >= GA.max && dist > .9 && dist < 2.2 && R > 1 - CP.sp3Raw){ s3Press(); ai.walk = null; return done(); }   // ごくたまに、いきなり 3本技（返されるリスクを負う）
  if (dist > 2.6 && R > .98 && R <= 1 - CP.sp3Raw && F.gauge < GA.max - 40){ var kf = costOf(2)[0]; if (kf){ press('c'); spKey(kf); ai.walk = null; return done(); } }   // 離れているときに 2本技で場を作る
  if (F.def.scythe && F.scyBroken && canSp('spA') && dist > 1.5 && actionable(F) && Math.random() < .07){ press('c'); ai.walk = null; return done(); }   // たなかっぱ：大鎌が無ければ、離れたときに「後ほど送付致します」で取り寄せる
  if (F.def.dash){   // なー：ダッシュ（前を2回）で寄って、密着で投げる
    if (ai.dq > 0){ ai.dq--; if (ai.dq === 2 || ai.dq === 0) out[fwd] = 1; ai.walk = null; ai.last = out; return out; }
    if (F.st === 'dash'){ if (dist < 1.3) press('c'); ai.last = out; return out; }
    if (dist > 1.7 && dist < 4.2 && R < .035){ ai.dq = 4; ai.walk = null; ai.last = out; return out; }
    if (dist < .98 && R < .06){ press('c'); ai.walk = null; return done(); }
  }
  // 立ち回り：攻撃は確率、歩きは続ける
  if (F.def.ai !== 'keep'){
    if (dist > 2.5){ if (R < .022){ spPress(); } }
    else if (dist > 1.1){ if (R < .02){ spPress(); } }
    else { if (R < .04) press('a'); else if (R < .065){ press('a'); out.d = 1; } else if (R < .085) press('b'); else if (R < .1){ out.d = 1; press('b'); } else if (R < .106) press('t'); }
  } else {
    if (dist > 2.2){ if (R < .014){ spPress(); } }
    else if (dist > 1.6){ if (R < .018){ spPress(); } }
    else if (dist > 1.05){ if (R < .025) press('b'); else if (R < .04){ out.d = 1; press('b'); } }
    else { if (R < .05) press('a'); else if (R < .07){ out.d = 1; press('a'); } else if (R < .085) press('t'); }
  }
  if (out.a || out.b || out.c || out.t){ ai.walk = null; return done(); }
  if (!ai.walk || ai.walk.n <= 0){
    var want = F.def.ai !== 'keep' ? (dist > 2.5 ? 'stay' : dist > 1.1 ? 'mix' : 'close') : (dist > 1.9 ? 'in' : dist > 1.05 ? 'mid' : 'close');
    var q = Math.random();
    if (want === 'stay') walkFor(q < .5 ? 'f' : q < .62 ? 'f' : 'n', 18 + (q*20|0), q < .08);
    else if (want === 'mix') walkFor(q < .5 ? 'f' : q < .7 ? 'b' : 'n', 12 + (q*18|0), q < .1);
    else if (want === 'close') walkFor(q < .45 ? 'b' : q < .6 ? 'f' : 'n', 10 + (q*14|0), false);
    else if (want === 'in') walkFor(q < .75 ? 'f' : 'n', 16 + (q*20|0), q < .04);
    else walkFor(q < .35 ? 'b' : q < .5 ? 'f' : 'n', 12 + (q*16|0), false);
  }
  var w = ai.walk; w.n--;
  if (w.way === 'f') out[fwd] = 1; else if (w.way === 'b') out[back] = 1;
  if (w.jump){ out.u = 1; w.jump = false; }
  return done();
}

/* ================= 画面の流れ（メニュー） ================= */
var screen = 'load';
function show(id){ ['load','title','select','pause','help','result','moves','online'].forEach(function(s){ $(s).classList.toggle('on', s === id); }); $('hud').classList.toggle('on', id === 'hud' || id === 'pause'); $('touch').classList.toggle('on', IS_TOUCH && id === 'hud'); if (id !== 'hud' && $('koWhy')) $('koWhy').className = ''; if (id !== 'hud' && id !== 'pause') tip('', 0); screen = id;
  if (id !== 'hud') for (var k in TS) TS[k] = 0; }
var menuSel = { tmenu:0, pmenu:0, rmenu:0 };
function menuEl(){ return { title:'tmenu', pause:'pmenu', result:'rmenu' }[screen]; }
function mbtns(id){ return [].filter.call($(id).querySelectorAll('button'), function(b){ return !b.hidden; }); }   // 隠してあるボタン（トレーニングの設定など）は数えない
function drawMenu(){ var m = menuEl(); if (!m) return; var bs = mbtns(m); if (menuSel[m] >= bs.length) menuSel[m] = 0; $(m).querySelectorAll('button').forEach(function(b){ b.classList.toggle('sel', b === bs[menuSel[m]]); }); }
function menuAct(m, v){
  sfx('confirm');
  if (m === 'online'){ show('online'); netSay(''); setTimeout(function(){ try { $('onCode').focus(); } catch (e){} }, 60); return; }
  if (m === 'onBack'){ netClose(); show('title'); drawMenu(); return; }
  if (G.mode === 'net' && NR){
    if (m === 'again'){ if (NR.side === 0) netHostGo(G.pick.slice()); else { NR.tr.sendR({ t:'again' }); $('resLine').textContent = '相手に伝えました…'; } return; }
    if (m === 'select' && screen === 'result'){ NR.tr.sendR({ t:'tosel' }); NT = null; G.paused = false; toSelect(); return; }
    if (m === 'select' || m === 'title'){ netFail('部屋を出ました'); return; }
  }
  if (m === 'cpu' || m === 'vs' || m === 'keiko' || m === 'train'){ G.keiko = m === 'keiko' ? { n:0 } : null; G.train = m === 'train' ? (G.trainSet || (G.trainSet = { dummy:0, esc:0, gauge:1, hari:1 })) : null; G.mode = m === 'keiko' || m === 'train' ? 'cpu' : m; toSelect(); }
  else if (TRO[m]){ var to = TRO[m]; G.train[to.k] = ((G.train[to.k] || 0) + 1) % to.v.length; trainDraw(); drawMenu(); }
  else if (m === 'tReset'){ startRound(); G.phase = 'fight'; big(''); G.train.cur = null; G.train.best = 0; G.paused = false; show('hud'); }
  else if (m === 'kk'){ G.keiko = { n:G.kkQ | 0, card:1 }; G.train = null; G.mode = 'cpu'; G.pick = [G.pick[0], FIGHT_KEIKO.vs]; $('resLine').textContent = 'けいこの準備中…'; goMatch(); }   // 結果の画面から、負けた理由のけいこへ直行   // keiko：けいこ（fight/keiko.js）。ひとりで遊ぶ形のまま、相手が決まった動きをする
  else if (m === 'help'){ $('keysH').innerHTML = keysHtml(); show('help'); }
  else if (m === 'back'){ show('title'); bgm('title'); }
  else if (m === 'moves'){ $('movesBody').innerHTML = movesHtml(); show('moves'); }
  else if (m === 'movesBack'){ show('pause'); drawMenu(); }
  else if (m === 'resume'){ G.paused = false; show('hud'); }
  else if (m === 'select'){ G.paused = false; toSelect(); }
  else if (m === 'title'){ G.paused = false; toTitle(); }
  else if (m === 'again'){ startMatch(); }
}
['tmenu','pmenu','rmenu'].forEach(function(id){ $(id).querySelectorAll('button').forEach(function(b, i){ b.addEventListener('click', function(){ audioInit(); menuSel[id] = Math.max(0, mbtns(id).indexOf(b)); drawMenu(); menuAct(b.dataset.m); }); b.addEventListener('mouseenter', function(){ menuSel[id] = Math.max(0, mbtns(id).indexOf(b)); drawMenu(); }); }); });
$('help').querySelector('button').addEventListener('click', function(){ menuAct('back'); });
$('moves').querySelector('button').addEventListener('click', function(){ menuAct('movesBack'); });
function isKey(e, list){ return list.indexOf(e.code) >= 0; }
var OK = ['Enter','Space','KeyJ','Numpad1','Comma','KeyI'], NG = ['Escape','KeyK','Backspace','Numpad2','Period'];
function onMenuKey(e){
  if (screen === 'online'){ if (e.code === 'Escape') menuAct('onBack'); return; }
  if (screen === 'hud'){ if (e.code === 'Escape' || e.code === 'KeyP'){ if (G.phase !== 'end'){ G.paused = G.mode !== 'net'; $('pmenu').querySelector('[data-m=select]').textContent = G.mode === 'net' ? '部屋を出る' : '選手をえらびなおす'; menuSel.pmenu = 0; $('keysP').innerHTML = keysHtml(); trainDraw(); show('pause'); drawMenu(); } } return; }
  if (screen === 'select'){ selKey(e); return; }
  if (screen === 'help'){ if (isKey(e, OK) || isKey(e, NG)) menuAct('back'); return; }
  if (screen === 'moves'){ if (isKey(e, OK) || isKey(e, NG) || e.code === 'Escape' || e.code === 'KeyP') menuAct('movesBack'); return; }
  if (screen === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')){ menuAct('resume'); return; }
  var m = menuEl(); if (!m) return; var n = mbtns(m).length;
  if (e.code === 'ArrowUp' || e.code === 'KeyW'){ menuSel[m] = (menuSel[m] + n - 1) % n; sfx('cursor'); drawMenu(); }
  else if (e.code === 'ArrowDown' || e.code === 'KeyS'){ menuSel[m] = (menuSel[m] + 1) % n; sfx('cursor'); drawMenu(); }
  else if (isKey(e, OK)){ menuAct(mbtns(m)[menuSel[m]].dataset.m); }
}
/* 技の一覧（ひと休み →「技をみる」）。いま戦っている2人の技を、入力・技名・ひとことで並べる。ボケ（ツッコミで返せる大技）には ！ を付ける */
var CMD_IN = { a5:'弱', b5:'強', spA:'必殺', spC:'前 ＋ 必殺', spB:'↑ ＋ 必殺', spD:'↓ ＋ 必殺', sp3:'弱 ＋ 強' };
function esc(t){ return String(t).replace(/[&<>"]/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }
function movesHtml(){   // 2人ぶんを同じ行どうしで横に並べる（行の高さがそろう）。全員、コツ・弱・強・必殺4つ・3本技の 8 行
  var who = function(i){ return G.mode === 'net' && NR ? (i === NR.side ? 'あなた' : 'あいて') : G.mode === 'cpu' ? (i ? 'CPU' : 'あなた') : (i + 1) + 'P'; };
  var cell = function(F, r){ if (!r) return '<div class="mvrow"></div>';
    var mv = r[0] && F.def.moves[r[0]], boke = mv && mv.boke, cs = mv && mv.cost | 0;
    return '<div class="mvrow"><span class="mvin' + (r[0] ? '' : ' tip0') + '">' + (r[0] ? CMD_IN[r[0]] : 'コツ') + '</span><span class="mvtx"><b>' + esc(r[1]) + (boke ? '<i>！</i>' : '') + (cs ? '<em class="cost c' + cs + '">ゲージ ' + cs + '本</em>' : r[0] && r[0].indexOf('sp') === 0 ? '<em class="cost c0">ゲージなし</em>' : '') + '</b><small>' + esc(r[2]) + '</small></span></div>'; };
  var rows = fighters.map(function(F){ return (D.cmds && D.cmds[F.id]) || []; }), n = Math.max(rows[0].length, rows[1].length), h = '';
  fighters.forEach(function(F, i){ h += '<div class="mvhead p' + (i + 1) + '">' + who(i) + '　' + esc(F.def.name) + '</div>'; });
  for (var k = 0; k < n; k++) fighters.forEach(function(F, i){ h += cell(F, rows[i][k]); });
  return h;
}
function keysHtml(){
  return '<div class="keys"><span></span><b>1P</b><b>2P</b>' +
    '<span>移動・ジャンプ・しゃがみ</span><span><kbd>W A S D</kbd></span><span><kbd>↑ ← ↓ →</kbd></span>' +
    '<span>弱</span><span><kbd>J</kbd></span><span><kbd>1</kbd> / <kbd>,</kbd></span>' +
    '<span>強</span><span><kbd>K</kbd></span><span><kbd>2</kbd> / <kbd>.</kbd></span>' +
    '<span>必殺（方向で変わる）</span><span><kbd>L</kbd></span><span><kbd>3</kbd> / <kbd>/</kbd></span>' +
    '<span>3本技（ゲージ3本）</span><span><kbd>J</kbd>＋<kbd>K</kbd></span><span><kbd>1</kbd>＋<kbd>2</kbd></span>' +
    '<span>ツッコミ</span><span><kbd>Space</kbd></span><span><kbd>0</kbd> / <kbd>右Shift</kbd></span>' +
    '<span>ひと休み</span><span><kbd>Esc</kbd></span><span></span></div>' +
    '<div style="font-size:13px;margin-top:8px;color:#5b6477">必殺は方向で4種類：そのまま／→／↑／↓（↓↘→・↓↙←・→↓↘ のコマンドでも出る）。強い必殺は稟議ゲージを 1〜2 本使う（「技をみる」に本数）。3本たまったら 弱＋強 で決め技。後ろでガード。ガードできないありえない技は、ツッコミで返す。<br>パッド：X 弱・Y 強・B 必殺・A か RB ツッコミ・X＋Y 3本技<br>スマホ：横画面で、左を指でなぞって移動、右のボタンで攻撃。上の Ⅱ でひと休み。</div>';
}
/* キャラ選択 */
var titleM = [];
var sel = { cur:[0, 1], lock:[false, false] }, IDL = ['kirari', 'tanakappa', 'kunchi', 'naa', 'marokichi', 'hihei', 'pekochi', 'shiwasu', 'seki', 'mahoro'], selModels = [], selCache = [{}, {}];
function clearMenuModels(){ titleM.forEach(function(F){ scene.remove(F.obj); }); titleM = []; [0, 1].forEach(function(sd){ Object.keys(selCache[sd]).forEach(function(k){ scene.remove(selCache[sd][k].obj); }); }); selModels = []; }
function toSelect(){
  if (window.FIGHT_LOG) FIGHT_LOG.end({ quit:1 });
  clearMenuModels(); clearEnts();
  fighters.forEach(function(F){ scene.remove(F.obj); }); fighters = []; clearProj(); clearFx(); clearPops();
  sel.cur = [0, G.mode === 'cpu' ? 1 + Math.floor(Math.random()*(IDL.length - 1)) : 1]; sel.lock = [false, false]; if (G.keiko && window.FIGHT_KEIKO){ sel.cur[1] = Math.max(0, IDL.indexOf(FIGHT_KEIKO.vs)); sel.lock[1] = true; }   // けいこ：相手は決まっている。ひとりで遊ぶ：自分 → 相手 の順に選ぶ（相手のカーソルは適当な人から）
  var box = $('cards'); box.innerHTML = '';
  IDL.forEach(function(id, i){ var d = D.chars[id], c = document.createElement('div'); c.className = 'card';
    c.addEventListener('click', function(){ audioInit(); if (G.mode === 'net'){ var np = NR ? NR.side : 0; if (sel.lock[np]) return; if (sel.cur[np] !== i){ sel.cur[np] = i; sfx('cursor'); drawSel(); netSendSel(); } else netSelKey({ code:'KeyJ' }); return; } var sp = G.mode === 'cpu' && sel.lock[0] ? 1 : 0; if (sel.lock[sp]) return; if (sel.cur[sp] !== i){ sel.cur[sp] = i; sfx('cursor'); drawSel(); } else selKey({ code:'KeyJ' }); }); c.innerHTML = '<span class="tag p1">' + (G.mode === 'net' && NR ? (NR.side === 0 ? 'あなた' : 'あいて') : '1P') + '</span><span class="tag p2">' + (G.mode === 'net' && NR ? (NR.side === 1 ? 'あなた' : 'あいて') : G.mode === 'cpu' ? 'CPU' : '2P') + '</span><div class="nm">' + d.name + '</div><div class="rl">' + d.role + '</div><div class="one">' + d.one + '</div>' + (G.mode === 'cpu' && !G.keiko && !G.train ? '<div class="stp">' + ['easy', 'normal', 'hard'].map(function(l){ var rc = (recGet().ch || {})[id]; return '<i class="' + (rc && rc[l] ? 'on' : '') + '">' + ((D.cpuLvName || {})[l] || '').charAt(0) + '</i>'; }).join('') + '</div>' : ''); box.appendChild(c); });
  $('selHint').textContent = IS_TOUCH ? 'タップで選んで、もう一度タップで決定' : G.mode === 'cpu' ? '← → で選ぶ　J で決定　K で戻る（相手はもう1人）' : '1P：A D と J　2P：← → と 1 か ,　K / 2 で戻る';
  if (G.mode === 'net'){ if (NR){ NR.autoSel = 0; NR.going = false; } $('selHint').textContent = IS_TOUCH ? 'タップで選んで、もう一度タップで決定（相手も選んでいます）' : '← → で選ぶ　J で決定　K で選びなおす　Esc で部屋を出る'; }
  show('select'); drawSel(); bgm('title');
}
function needIds(id){ var d = D.chars[id], n = [id]; Object.keys(d).forEach(function(k){ if (d[k] && d[k].model) n.push(d[k].model); }); return n; }
function loaded(id){ return C.hasGLB && C.hasGLB(id); }
function selModel(side, id){   // 選択画面に立たせる人（カーソルの位置の選手）。作ったものは使い回す。まだ読めていなければ読み終わってから
  if (!loaded(id)){ if (C.load) C.load(id).then(function(){ if (screen === 'select') drawSel(); }); return null; }
  var c = selCache[side]; if (!c[id]){ c[id] = makeFighter(id, side); }
  var F = c[id]; F.x = side ? 1.1 : -1.1; F.dir = side ? -1 : 1; F.obj.visible = true; if (!F.obj.parent) scene.add(F.obj); return F;
}
function drawSel(){
  var want = [IDL[sel.cur[0]], IDL[sel.cur[1]]];
  [0, 1].forEach(function(sd){ Object.keys(selCache[sd]).forEach(function(k){ if (k !== want[sd]) selCache[sd][k].obj.visible = false; }); });
  selModels = [selModel(0, want[0]), selModel(1, want[1])].filter(Boolean); if (selModels.length < 2) selModels = [];
  var cards = $('cards').children;
  for (var i = 0; i < cards.length; i++){
    cards[i].querySelector('.p1').classList.toggle('on', sel.cur[0] === i);
    cards[i].querySelector('.p2').classList.toggle('on', (G.mode !== 'cpu' || sel.lock[0]) && sel.cur[1] === i);
    cards[i].classList.toggle('lock1', sel.lock[0] && sel.cur[0] === i);
    cards[i].classList.toggle('lock2', sel.lock[1] && sel.cur[1] === i);
  }
  var h2s = document.querySelector('#select h2'), two = G.mode === 'cpu' && sel.lock[0];
  if (h2s) h2s.textContent = G.mode !== 'cpu' ? '選手をえらぶ' : two ? '相手をえらぶ' : '自分をえらぶ';
  if (G.mode === 'cpu' && !(sel.lock[0] && sel.lock[1])) $('selHint').textContent = IS_TOUCH ? (two ? '相手をタップで選んで、もう一度タップで決定' : '自分をタップで選んで、もう一度タップで決定') : two ? '← → で相手を選ぶ　J で決定　K で自分をえらびなおす' : '← → で自分を選ぶ　J で決定　K で戻る';
}
function selKey(e){
  if (G.mode === 'net'){ netSelKey(e); return; }
  var P1L = ['KeyA'], P1R = ['KeyD'], P2L = ['ArrowLeft'], P2R = ['ArrowRight'];
  if (G.mode === 'cpu'){ P1L = P1L.concat(P2L); P1R = P1R.concat(P2R); }
  var mv = function(p, d){ if (sel.lock[p]) return; sel.cur[p] = (sel.cur[p] + d + IDL.length) % IDL.length; sfx('cursor'); drawSel(); };
  var p1 = G.mode === 'cpu' && sel.lock[0] ? 1 : 0; if (isKey(e, P1L)) mv(p1, -1); else if (isKey(e, P1R)) mv(p1, 1);
  else if (G.mode !== 'cpu' && isKey(e, P2L)) mv(1, -1); else if (G.mode !== 'cpu' && isKey(e, P2R)) mv(1, 1);
  else if (isKey(e, ['KeyJ','Space','KeyI']) || (G.mode === 'cpu' && isKey(e, ['Enter']))){ if (!sel.lock[0]){ sel.lock[0] = true; sfx('confirm'); } else if (G.mode === 'cpu' && !sel.lock[1]){ sel.lock[1] = true; sfx('confirm'); } drawSel(); }
  else if (G.mode !== 'cpu' && isKey(e, ['Numpad1','Comma','Enter','Numpad0'])){ if (!sel.lock[1]){ sel.lock[1] = true; sfx('confirm'); } drawSel(); }
  else if (isKey(e, ['KeyK','Escape'])){ if (sel.lock[0]) sel.lock[0] = false; else { toTitle(); return; } sfx('cancel'); drawSel(); }
  else if (G.mode !== 'cpu' && isKey(e, ['Numpad2','Period'])){ sel.lock[1] = false; sfx('cancel'); drawSel(); }
  if (sel.lock[0] && sel.lock[1]){
    G.pick = [IDL[sel.cur[0]], IDL[sel.cur[1]]];
    selModels = []; [0, 1].forEach(function(sd){ Object.keys(selCache[sd]).forEach(function(k){ scene.remove(selCache[sd][k].obj); }); });
    var need = []; G.pick.forEach(function(id){ need = need.concat(needIds(id)); });
    var wait = need.filter(function(id){ return !loaded(id); });
    if (wait.length && C.load){ $('selHint').textContent = '選手入場の準備中…'; Promise.all(wait.map(function(id){ return C.load(id); })).then(function(){ if (screen === 'select') startMatch(); }); }
    else setTimeout(startMatch, 120);
  }
}
function toTitle(){ G.keiko = null; G.train = null; if (window.FIGHT_LOG) FIGHT_LOG.end({ quit:1 }); clearEnts(); fighters.forEach(function(F){ scene.remove(F.obj); }); fighters = []; clearMenuModels(); clearProj(); clearFx(); clearPops(); G.phase = 'boot'; show('title'); menuSel.tmenu = 0; drawMenu(); bgm('title'); titleModels(); }
function titleModels(){ titleM.forEach(function(F){ scene.remove(F.obj); }); titleM = [makeFighter('kirari', 0), makeFighter('tanakappa', 1)]; titleM[0].x = -1.0; titleM[1].x = 1.0; titleM[0].dir = 1; titleM[1].dir = -1; }
function result(){
  var W = fighters.find(function(F){ return F.wins >= CM.winRounds; });
  $('resTitle').textContent = W ? (G.mode === 'net' && NR ? (W.side === NR.side ? 'かち！' : 'まけ…') : G.mode === 'cpu' ? (W.side === 0 ? 'かち！' : 'まけ…') : (W.side === 0 ? '1P' : '2P') + ' の勝ち') + '（' + W.def.name + '）' : 'ひきわけ';
  $('resLine').textContent = W ? '「' + pick(W.def.winLine) + '」' : '';
  var wy = $('resWhy'); if (wy) wy.innerHTML = whyHtml(W);
  var kq = recKeiko(W), kbn = $('rmenu').querySelector('[data-m=kk]'); if (kbn){ kbn.hidden = !kq; if (kq){ kbn.innerHTML = 'けいこ：' + kq.name + ' <small>負けた理由を練習する</small>'; G.kkQ = kq.i; } }
  var rr = $('resRec'); if (rr) rr.innerHTML = recHtml(W);
  menuSel.rmenu = 0; show('result'); drawMenu(); bgm('result');
}
/* 戦績（ひとりで遊ぶ）：強さごとの勝ち負けと、選手ごとのハンコ（その強さに勝った印）。この端末に覚える */
function recGet(){ try { return JSON.parse(localStorage.getItem('gokujoRec') || '{}') || {}; } catch (e){ return {}; } }
function recHtml(W){
  if (!W || G.mode !== 'cpu' || G.keiko || G.train) return '';
  var order = ['easy', 'normal', 'hard'], lv = order.indexOf(window.FIGHT_CPU_LV) >= 0 ? window.FIGHT_CPU_LV : 'normal', nm = D.cpuLvName || {}, r = recGet(), me = G.pick[0], won = W.side === 0;
  r.lv = r.lv || {}; var L = r.lv[lv] = r.lv[lv] || { w:0, l:0 }; r.ch = r.ch || {}; var c = r.ch[me] = r.ch[me] || {};
  var firstLv = won && !L.w, firstCh = won && !c[lv]; if (won){ L.w++; c[lv] = 1; } else L.l++;
  try { localStorage.setItem('gokujoRec', JSON.stringify(r)); } catch (e){}
  var cnt = IDL.filter(function(id){ return r.ch[id] && r.ch[id][lv]; }).length, nx = order[order.indexOf(lv) + 1], tail = '　ハンコ ' + cnt + '/' + IDL.length + '人';
  if (firstLv) return '<b>「' + nm[lv] + '」に初勝利！</b>' + (nx ? '　次の目標：「' + nm[nx] + '」に勝つ' : '　次の目標：全員で勝つ') + tail;
  if (firstCh) return '<b>' + esc(W.def.name) + ' のハンコをもらった！</b>（「' + nm[lv] + '」）' + tail + (cnt >= IDL.length && nx ? '　次は「' + nm[nx] + '」' : '');
  if (won) return '「' + nm[lv] + '」' + L.w + '勝 ' + L.l + '敗' + tail;
  return '「' + nm[lv] + '」' + L.w + '勝 ' + L.l + '敗' + (c[lv] ? tail : '　勝つと ' + esc(D.chars[me].name) + ' のハンコ');
}
function recKeiko(W){   // 負けた理由に合う「けいこ」のクエスト
  if (!W || G.mode !== 'cpu' || G.keiko || G.train || W.side === 0 || !window.FIGHT_KEIKO) return null;
  var strs = whyStrs(0), fin = strs[strs.length - 1]; if (!fin) return null;
  var id = fin.fl & 8 ? null : fin.fl & 4 ? 'tsuk' : fin.f1 - fin.f0 > 90 && fin.n >= 3 ? 'out' : fin.fl & 1 ? 'tsuk' : fin.fl & 2 ? 'reflect' : 'guard', Q = FIGHT_KEIKO.Q;
  for (var i = 0; i < Q.length; i++) if (Q[i].id === id) return { i:i, name:Q[i].name };
  return null;
}
function goMatch(){ var need = []; G.pick.forEach(function(id){ need = need.concat(needIds(id)); }); var wait = need.filter(function(id){ return !loaded(id); }); if (wait.length && C.load) Promise.all(wait.map(function(id){ return C.load(id); })).then(startMatch); else startMatch(); }
/* 結果の画面の「決まり手」：負けた側が最後に続けて受けた攻撃（コンボごと）と、その前に大きかったもの */
function whyStrs(side){   // その選手が受けた攻撃を、途切れずに続いたまとまり（コンボ）ごとに分ける
  var strs = [], cur = null;
  (G.dlog || []).filter(function(e){ return e.v === side; }).forEach(function(e){
    if (!cur || cur.r !== e.r || e.f - cur.f1 > 100){ cur = { r:e.r, t:e.t, f0:e.f, f1:e.f, d:0, h0:e.h + e.d, h1:e.h, items:[], fl:0, n:0 }; strs.push(cur); }
    cur.f1 = e.f; cur.d += e.d; cur.h1 = e.h; cur.fl |= e.fl; cur.n++; var la = cur.items[cur.items.length - 1]; if (la && la.n === e.n) la.c++; else cur.items.push({ n:e.n, c:1 }); });
  return strs;
}
function whyRow(s, cls){ return '<div class="wy ' + cls + '"><span class="wt">' + s.r + 'R 残り' + s.t + '秒</span><span class="wc">' + s.items.map(function(it){ return esc(it.n) + (it.c > 1 ? ' ×' + it.c : ''); }).join(' → ') + '</span><b>-' + s.d + '</b></div>'; }
function whyTip(fin){ return fin.fl & 4 ? '相手のハンコが3つ揃うと3本技が来る。特大の「！！！」が出たら、ツッコミで却下できる。' : fin.fl & 8 ? 'ハメている最中にハメ返された。相手のハリセンが光ったときにツッコミを振っておくと、ハメ返しを防げる（ただのハメ抜けになる）。' : fin.f1 - fin.f0 > 90 && fin.n >= 3 ? '続けて殴られている間は、ツッコミで抜けられる（ハリセンは1ラウンド3枚）。' : fin.fl & 1 ? '「！」が出る大技が入っている。出る前にツッコめば、相手がずっこける。' : fin.fl & 2 ? '飛び道具は、当たる直前のツッコミで打ち返せる。' : ''; }
function whyMine(Lz){ return G.mode === 'net' && NR ? Lz.side === NR.side : G.mode === 'cpu' ? Lz.side === 0 : false; }
function whyHtml(W){
  if (!W || !G.dlog) return ''; var Lz = W.oppo, strs = whyStrs(Lz.side);
  if (!strs.length) return '';
  var fin = strs[strs.length - 1], rest = strs.slice(0, -1).filter(function(s){ return s.d >= 120 && s.r === fin.r; }).sort(function(a, b){ return b.d - a.d; }).slice(0, 2).sort(function(a, b){ return a.f0 - b.f0; });
  var old = []; for (var r = 1; r < fin.r; r++){ var rs = strs.filter(function(s){ return s.r === r; }), lr = rs[rs.length - 1]; if (lr && lr.h1 <= 0) old.push(lr); }   // 前に落としたラウンドの決まり手
  var mine = whyMine(Lz), tip = whyTip(fin);
  return '<div class="wyh">' + (mine ? 'なぜ負けた？' : '決まり手') + '<small>' + esc(Lz.def.name) + ' が受けた攻撃</small></div>' + old.map(function(s){ return whyRow(s, 'fin old'); }).join('') + rest.map(function(s){ return whyRow(s, ''); }).join('') + whyRow(fin, 'fin') + '<div class="wyn">最後は体力 ' + fin.h0 + ' → ' + fin.h1 + '。' + (mine && tip ? tip : '') + '</div>';
}
/* ラウンドを落としたとき：次のラウンドが始まるまで、画面の下に決まり手を出す */
function koWhy(Lz){
  var el = $('koWhy'); if (!el) return; var strs = whyStrs(Lz.side).filter(function(s){ return s.r === G.round; }), fin = strs[strs.length - 1];
  if (!fin){ el.className = ''; return; } var tip = whyMine(Lz) ? whyTip(fin) : '';
  var big1 = strs.slice(0, -1).filter(function(s){ return s.d >= 120; }).sort(function(a, b){ return b.d - a.d; })[0];   // 最後の一発が小さいときも、その前の大きなコンボが分かるように
  el.innerHTML = '<div class="wyh">決まり手<small>' + esc(Lz.def.name) + ' が受けた攻撃</small></div>' + (big1 ? whyRow(big1, '') : '') + whyRow(fin, 'fin') + (tip ? '<div class="wyn">' + tip + '</div>' : '');
  el.className = ''; void el.offsetWidth; el.className = 'on';
}

/* パッドでもメニューを動かす */
var padPrev = {};
function padMenu(){
  if (screen === 'hud' || screen === 'load') { var ps0 = padState(0); if (ps0 && ps0.start && !padPrev.start && screen === 'hud'){ onMenuKey({ code:'Escape' }); } padPrev = ps0 || {}; return; }
  var ps = padState(0); if (!ps){ padPrev = {}; return; }
  var e = function(code){ onMenuKey({ code:code }); };
  if (ps.u && !padPrev.u) e('ArrowUp'); if (ps.d && !padPrev.d) e('ArrowDown'); if (ps.l && !padPrev.l) e('KeyA'); if (ps.r && !padPrev.r) e('KeyD');
  if ((ps.a || ps.t) && !(padPrev.a || padPrev.t)) e('KeyJ'); if (ps.b && !padPrev.b) e('KeyK'); if (ps.start && !padPrev.start) e(screen === 'pause' ? 'Escape' : 'Enter');
  padPrev = ps;
}

/* ================= 通信対戦（巻き戻し方式） =================
   2台で同じ入力から同じ結果を出す。自分の入力はすぐ使い、相手の入力は「さっきと同じ」と予想して先に進める。
   本当の入力が届いて予想と違ったら、その時点まで状態を戻して計算し直す（巻き戻し）。
   - 状態の保存：試合の状態（G・選手・飛び道具・設置物・演出）を、物の同一性を保ったまま写しておく（snapTake / snapLoad）
   - 画面の物：試合の途中で scene に足した・外した物は記録しておき、戻すときに逆順で取り消す（JR）
   - 音と文字：同じフレームの同じ物は一度だけ出す（once）
   調整用の数値は NETP。 */
var NETP = {
  delay:2,          // 【入力の遅れ】自分の入力を何フレーム先に予約するか（直接つながっているとき）
  maxPred:10,       // 【先読みの上限】相手の入力が無いまま進める最大フレーム。超えたら待つ
  relayDelay:4,     // 中継でつないでいるときの【入力の遅れ】
  relayPred:30,     // 中継でつないでいるときの【先読みの上限】
  keep:44,          // 【保存しておく数】巻き戻せる最大フレーム + 余裕
  hashEvery:20,     // 【照合の間隔】このフレームごとに状態の要約を送り合う
  stallShow:24,     // 【待ちの表示】このフレーム以上止まったら「通信待ち」を出す
  dead:7000,        // 【切断とみなす時間】ミリ秒
  resyncLead:90     // 【仕切り直しの予約】ずれを見つけてから何フレーム先でそろえ直すか
};
var NR = null;   // 部屋（通信がつながっている間）{ tr, side, ... }
var NT = null;   // 試合（巻き戻しの記録）
var NOSNAP = new WeakSet();
function noSnap(o){ if (!o || typeof o !== 'object' || NOSNAP.has(o)) return; var p = Object.getPrototypeOf(o); if (!(Array.isArray(o) || p === Object.prototype)) return; NOSNAP.add(o); for (var k in o) noSnap(o[k]); }
noSnap(D); noSnap(PS);
function isPlain(v){ if (NOSNAP.has(v)) return false; if (Array.isArray(v)) return true; var p = Object.getPrototypeOf(v); return p === Object.prototype; }
var KEEPF = { bigVis:1, faceNow:1, vis:1, visKey:1, yaw:1, pose:1, poseFrom:1, blend:1, blendLen:1, trail:1 };   // 描画が持っている値は戻さない
/* 画面の物の出し入れの記録 */
var rawAdd = T.Object3D.prototype.add, rawRemove = T.Object3D.prototype.remove, JR = [], JRbase = 0, JRon = false;
function inScene(o){ while (o){ if (o === scene) return true; o = o.parent; } return false; }
T.Object3D.prototype.add = function(o){
  if (JRon && arguments.length === 1 && o && o.isObject3D && inScene(this)){
    if (o.parent === this){ JRon = false; var r0 = rawAdd.call(this, o); JRon = true; return r0; }
    JR.push([1, this, o]);
  }
  return rawAdd.apply(this, arguments);
};
T.Object3D.prototype.remove = function(o){
  if (JRon && arguments.length === 1 && o && o.parent === this && inScene(this)) JR.push([0, this, o]);
  return rawRemove.apply(this, arguments);
};
function watchList(){
  var w = [];
  fighters.forEach(function(F){ w.push(F.obj, F.shk); if (F.scyHold) w.push(F.scyHold); });
  for (var k in extras) w.push(extras[k].obj);
  projs.forEach(function(p){ if (p.g) w.push(p.g); });
  ents.forEach(function(e){ if (e.g) w.push(e.g); });
  fx.forEach(function(e){ if (e.m) w.push(e.m); });
  if (G.tarai) w.push(G.tarai);
  return w;
}
function snapTake(){
  var map = new Map(), st = [G, fighters, projs, ents, fx, extras, INP], o, c, v, i, k;
  while (st.length){
    o = st.pop(); if (map.has(o)) continue;
    if (Array.isArray(o)){ c = o.slice(); map.set(o, c); for (i = 0; i < c.length; i++){ v = c[i]; if (v && typeof v === 'object' && !map.has(v) && isPlain(v)) st.push(v); } }
    else { c = Object.assign({}, o); map.set(o, c); for (k in c){ v = c[k]; if (v && typeof v === 'object' && !map.has(v) && isPlain(v)) st.push(v); } }
  }
  var wl = watchList(), w = new Array(wl.length*11), n = 0;
  for (i = 0; i < wl.length; i++){ o = wl[i]; w[n++] = o; w[n++] = o.visible; w[n++] = o.position.x; w[n++] = o.position.y; w[n++] = o.position.z; w[n++] = o.rotation.x; w[n++] = o.rotation.y; w[n++] = o.rotation.z; w[n++] = o.scale.x; w[n++] = o.scale.y; w[n++] = o.scale.z; }
  return { map:map, projs:projs, ents:ents, fx:fx, w:w, j:JRbase + JR.length, n:map.size };
}
function snapLoad(s){
  s.map.forEach(function(c, o){
    var i, k;
    if (Array.isArray(o)){ o.length = c.length; for (i = 0; i < c.length; i++) o[i] = c[i]; return; }
    var keep = o.shk && o.def ? KEEPF : null;
    for (k in o) if (!(k in c) && !(keep && keep[k])) delete o[k];
    for (k in c) if (!(keep && keep[k])) o[k] = c[k];
  });
  projs = s.projs; ents = s.ents; fx = s.fx;
  var on = JRon; JRon = false;
  for (var i = JR.length - 1, i0 = Math.max(0, s.j - JRbase); i >= i0; i--){ var r = JR[i]; if (r[0]) rawRemove.call(r[1], r[2]); else rawAdd.call(r[1], r[2]); }
  JR.length = Math.max(0, s.j - JRbase); JRon = on;
  var w = s.w;
  for (var n = 0; n < w.length; n += 11){ var m = w[n]; m.visible = w[n+1]; m.position.set(w[n+2], w[n+3], w[n+4]); m.rotation.set(w[n+5], w[n+6], w[n+7]); m.scale.set(w[n+8], w[n+9], w[n+10]); }
}
/* 状態の要約（2台で同じになるはずの数。キーの順番によらない） */
var HSKIP = { trail:1, trailT:1, bigVis:1, yaw:1, blend:1, blendLen:1, faceNow:1, visKey:1, shake:1, shakeAmp:1, boing:1, paused:1, shownKeys:1, tsukTips:1, taraiV:1, taraiX:1, taraiB:1, dx:1 };
function sHash(s){ var h = 2166136261; for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
function oHash(o, salt){
  var h = 0, k, v, t;
  for (k in o){ if (HSKIP[k]) continue; v = o[k]; t = typeof v;
    if (t === 'number') h = (h + Math.imul(sHash(k) ^ salt, (Math.round(v*1000) | 0) ^ 0x9e3779b9)) >>> 0;
    else if (t === 'string') h = (h + Math.imul(sHash(k) ^ salt, sHash(v) | 1)) >>> 0;
    else if (t === 'boolean') h = (h + Math.imul(sHash(k) ^ salt, v ? 77 : 33)) >>> 0;
  }
  return h;
}
function stateHash(){
  var h = oHash(G, 1); if (G.cine) h = (h + oHash(G.cine, 61)) >>> 0;
  fighters.forEach(function(F, i){ h = (h + oHash(F, 11 + i)) >>> 0; if (F.gag) h = (h + oHash(F.gag, 21 + i)) >>> 0; if (F.sealed) h = (h + oHash(F.sealed, 31 + i)) >>> 0; });
  h = (h + projs.length*7919) >>> 0; projs.forEach(function(p){ h = (h + oHash(p, 41)) >>> 0; });
  h = (h + ents.length*104729) >>> 0; ents.forEach(function(e){ h = (h + oHash(e, 51)) >>> 0; });
  return h;
}
/* 同じフレームの同じ音・文字は一度だけ（巻き戻して計算し直しても、もう一度は出さない） */
var SEEN = {}, SEENmin = 0;
function once(key){
  if (!NT) return true;
  var f = G.frame, s = SEEN[f] || (SEEN[f] = {});
  if (s[key]) return false; s[key] = 1; return true;
}
function seenPrune(f){ for (; SEENmin < f; SEENmin++) delete SEEN[SEENmin]; }
/* 入力：8 個のボタンを 1 つの数に */
function encIn(h){ var b = 0; for (var i = 0; i < BTN.length; i++) if (h[BTN[i]]) b |= 1 << i; return b; }
function decIn(b){ var h = {}; for (var i = 0; i < BTN.length; i++) h[BTN[i]] = !!(b & (1 << i)); return h; }
function hrand(){   // 試合に効く乱数。フレームと呼んだ回数だけで決まるので、巻き戻しても 2 台で同じになる
  G.rc = (G.rc || 0) + 1;
  var h = Math.imul((G.seed | 0) ^ Math.imul(G.frame + 1, 2654435761), 1597334677) ^ Math.imul(G.rc, 3812015801);
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; h = Math.imul(h, 3266489917); h ^= h >>> 16;
  return (h >>> 0)/4294967296;
}

/* ---- 1 フレーム進める（保存 → 進める → 要約） ---- */
function netSim(f, resim){
  var S = NT;
  S.snaps[f] = snapTake();
  var lb = S.loc[f] || 0, rb = S.rem[f];
  if (rb === undefined) rb = S.remLast >= 1 ? (S.rem[Math.min(S.remLast, f)] || 0) : 0;
  S.used[f] = rb;
  JRon = true;
  try { if (S.evt[f]) netResyncApply(S.evt[f]); step(S.side === 0 ? [decIn(lb), decIn(rb)] : [decIn(rb), decIn(lb)]); fxTick(); } finally { JRon = false; }
  S.hash[f] = stateHash();
  if (resim) S.stat.resim++;
}
function netRollback(to){
  var S = NT, L = S.L, s = S.snaps[to];
  if (!s){ S.stat.lost++; return false; }
  snapLoad(s);
  for (var f = to; f <= L; f++) netSim(f, true);
  S.stat.rb++; S.stat.rbMax = Math.max(S.stat.rbMax, L - to + 1); S.stat.rbSum += L - to + 1;
  return true;
}
function netPrune(){
  var S = NT, lim = S.L - NETP.keep, f;
  for (f = S.pruned; f < lim; f++){ delete S.snaps[f]; delete S.used[f]; if (f < S.ackOut) delete S.loc[f]; delete S.rem[f]; delete S.evt[f]; if (f % NETP.hashEvery) delete S.hash[f]; }
  if (lim > S.pruned) S.pruned = lim;
  var first = S.snaps[S.pruned] || S.snaps[S.pruned + 1];
  if (first && first.j > JRbase){ JR.splice(0, first.j - JRbase); JRbase = first.j; }
  seenPrune(S.L - NETP.keep - 4);
  for (f in S.hash) if (+f < S.L - 600) delete S.hash[f];
}
function netNew(side, seed, bot){
  SEEN = {}; SEENmin = 0; JR = []; JRbase = 0;
  NT = { side:side, seed:seed, L:0, loc:{}, rem:{}, remLast:0, used:{}, snaps:{}, hash:{}, rhash:{}, evt:{}, pruned:0, ackOut:0, rb:0, run:true, over:false, done:false,
    stall:0, skip:0, lastTx:0, remL:0, remLt:0, rtt:0, hashSent:0, hashChk:0, resyncAt:0, bot:bot || null,
    stat:{ rb:0, rbMax:0, rbSum:0, resim:0, stall:0, stallMax:0, desync:0, lost:0, skip:0, snapN:0 } };
  G.frame = 0;
}
/* 相手から届いた入力を取りこむ。予想と違っていたら、そこまで巻き戻す印を付ける */
function netGotInput(s, bits){
  var S = NT; if (!S) return;
  for (var i = 0; i < bits.length; i++){
    var f = s + i; if (f <= S.remLast) continue; if (f !== S.remLast + 1) break;
    S.rem[f] = bits[i]; S.remLast = f;
    if (f <= S.L && S.used[f] !== bits[i] && (!S.rb || f < S.rb)) S.rb = f;
  }
}
function netPacket(){
  var S = NT, s = Math.max(1, S.ackOut + 1), e = S.locLast || 0, b = [];
  if (e - s > 60) s = e - 60;
  for (var f = s; f <= e; f++) b.push(S.loc[f] || 0);
  var m = { t:'i', g:S.seed, s:s, b:b, a:S.remLast, L:S.L, ts:Math.round(performance.now()), te:S.peerTs || 0, td:S.peerTs ? Math.round(performance.now() - S.peerAt) : 0 };
  var hf = Math.floor(Math.min(S.remLast, S.L)/NETP.hashEvery)*NETP.hashEvery;
  if (hf > 0 && S.hash[hf] !== undefined && !S.rb){ m.hf = hf; m.h = S.hash[hf]; }
  return m;
}
function netOnPacket(m){
  var S = NT; if (!S || m.g !== S.seed) return;   // 前の試合の遅れて届いた分は捨てる
  if (m.b) netGotInput(m.s, m.b);
  if (m.a > S.ackOut) S.ackOut = m.a;
  S.remL = m.L; S.remLt = performance.now(); S.peerTs = m.ts; S.peerAt = performance.now();
  if (m.te){ var r = performance.now() - m.te - (m.td || 0); if (r >= 0 && r < 3000) S.rtt = S.rtt ? S.rtt*.9 + r*.1 : r; }
  if (m.hf) S.rhash[m.hf] = m.h;
}
function netCheckHash(){
  var S = NT, conf = Math.min(S.remLast, S.L), f;
  for (f in S.rhash){ f = +f; if (f > conf || S.rb) continue;
    if (S.hash[f] !== undefined && S.hash[f] !== S.rhash[f] && f > S.resyncAt){
      S.stat.desync++;
      if (window.__netDebug) window.__netDebug.push({ f:f, mine:S.hash[f], theirs:S.rhash[f], L:S.L });
      if (S.side === 0) netResyncSend();
    }
    delete S.rhash[f];
  }
}
/* ずれを見つけたら、部屋を作った側の状態でそろえ直す（そのラウンドを体力と残り時間はそのままで仕切り直す） */
function netResyncSend(){
  var S = NT, at = S.L + NETP.resyncLead;
  var ev = { t:'rs', g:S.seed, at:at, hp:fighters.map(function(F){ return F.hp; }), wins:fighters.map(function(F){ return F.wins; }), round:G.round, timer:G.timer };
  S.evt[at] = ev; S.resyncAt = at + 40; NR.tr.sendR(ev);
}
function netResyncApply(ev){
  G.round = ev.round; G.timeup = 0; G.defer = []; G.tarai && scene.remove(G.tarai); G.tarai = null;
  fighters.forEach(function(F, i){ F.wins = ev.wins[i]; });
  startRound();
  fighters.forEach(function(F, i){
    F.hp = ev.hp[i]; F.trail = F.hp;
    F.inp.held = {}; F.inp.prev = {}; F.inp.at = {}; F.inp.pAt = {}; F.inp.hist = []; F.inp.frame = 0; F.inp.f = false; F.inp.b = false;
    F.txtI = 0; F.nameI = 0; F.hitN = 0; F.lastHit = -99; F.armorUsed = 0; F.counterable = 0; F.spawned = 0; F.airAtk = 0; F.noriT = 0; F.jdir = 0; F.hitAny = 0; F.paperUsed = 0; F.mf = 0; F.mvKey = null; F.tsukHit = 0; F.shake = 0; F.boing = 0; F.hitPose = null; F.yaw = 0;
  });
  G.timer = ev.timer;
  if (once('rs')) tip('通信のずれを直しました', 150);
}
/* ---- 毎フレーム（1/60 秒ごと）の進行 ---- */
function netLocalBits(){
  var S = NT;
  if (S.bot){ var F = fighters[S.side], O = fighters[1 - S.side]; F.ai = S.bot; var out = cpuThink(F, O); F.ai = null; return encIn(out); }
  if (screen !== 'hud') return 0;
  return encIn(readHuman(0, true));
}
function netTick(){
  var S = NT, P = NR && NR.tr && NR.tr.kind === 'relay', delay = P ? NETP.relayDelay : NETP.delay, maxPred = P ? NETP.relayPred : NETP.maxPred, now = performance.now();
  // 届いた入力で予想が外れていたら、巻き戻して計算し直す
  if (S.rb){ var to = S.rb; S.rb = 0; if (to <= S.L && !netRollback(to)){ netFail('通信が大きく遅れたので、対戦を終わります'); return; } }
  netCheckHash();
  netLogFlush();
  var wait = false;
  if (S.L + 1 - S.remLast > maxPred) wait = true;
  // 相手より先に進みすぎているときは、ときどき 1 フレーム待って足並みをそろえる
  if (!wait && S.remLt){ var est = S.remL + (now - S.remLt)*.06 + S.rtt*.03, adv = S.L - est; if (adv > 1.5 && (S.skip = (S.skip + 1) % 3) === 0){ wait = true; S.stat.skip++; } }
  if (!wait){
    var fi = S.L + 1 + delay, bits = netLocalBits();
    for (var f = (S.locLast || 0) + 1; f <= fi; f++) S.loc[f] = bits;
    S.locLast = Math.max(S.locLast || 0, fi);
    netSim(S.L + 1, false); S.L++;
    if (S.stall){ S.stat.stallMax = Math.max(S.stat.stallMax, S.stall); S.stall = 0; }
    if (S.L % 30 === 0){ S.stat.snapN = S.snaps[S.L].n; netPrune(); }
  } else { S.stall++; S.stat.stall++; }
  flashTick();
  if (NR && NR.tr && (!P || S.L % 3 === 0 || wait && now - S.lastTx > 50)){ NR.tr.sendU(netPacket()); S.lastTx = now; }
  if (S.over && G.phase === 'end' && !S.done && !S.rb && S.remLast >= G.endF){ S.done = true; netMatchEnd(); }
}
function netLogFlush(upto){   // 両方の入力がそろって、もう巻き戻さないフレームだけを記録に入れる（送るのは試合のあと、log.js が 1 回）
  var S = NT, Lg = window.FIGHT_LOG; if (!S || S.side !== 0 || !Lg || !Lg.cur || S.rb) return;
  var conf = Math.min(S.remLast, S.L); if (upto) conf = Math.min(conf, upto);
  for (var f = (S.logged || 0) + 1; f <= conf; f++){ if (S.loc[f] === undefined || S.rem[f] === undefined){ Lg.cur.gap = (Lg.cur.gap || 0) + 1; } Lg.frame(S.loc[f] || 0, S.rem[f] || 0); S.logged = f; }
}
function netStatus(){
  var el = $('netst'); if (!el) return;
  if (!NT || !NR){ el.textContent = ''; return; }
  var S = NT, t = '';
  if (S.stall >= NETP.stallShow) t = '通信待ち…';
  else if (NR.tr && NR.tr.kind === 'relay') t = '中継でつないでいます（遅れが出ます）';
  if (Q.get('dbg')) t += ' L' + S.L + ' 往復' + Math.round(S.rtt) + 'ms 戻し' + S.stat.rb + '(最大' + S.stat.rbMax + ') 待ち' + S.stat.stall + ' ずれ' + S.stat.desync + ' 保存' + S.stat.snapN;
  if (el.textContent !== t) el.textContent = t;
  $('tstop').classList.toggle('on', !!G.ts);
  $('kako').classList.toggle('on', fighters.some(function(F){ return F.bigT > 0; }));
  fighters.forEach(function(F, i){ var n = F.sealed ? Object.keys(F.sealed).length : 0, tx = F.def.name + (n ? '（差押 ' + n + '）' : ''), e2 = $('nm' + i); if (e2.textContent !== tx) e2.textContent = tx; });
  if (G.frame % 10 === 0) updWins();
}

/* ---- 部屋（合言葉でつなぐ） ---- */
var netLog = window.__netlog = [];
function netSay(t){ var el = $('onStat'); if (el) el.textContent = t || ''; }
function netOpen(role){
  var code = ($('onCode').value || '').trim().toLowerCase().replace(/[^a-z0-9぀-ヿ一-鿿_-]/g, '').slice(0, 16);
  if (code.length < 2){ netSay('合言葉を 2 文字以上で入れてね'); return; }
  if (!window.FIGHT_NET){ netSay('通信の部品が読みこめていません'); return; }
  netClose(); audioInit();
  $('onMake').disabled = $('onJoin').disabled = true;
  netSay(role === 'host' ? '部屋を作っています…' : '部屋を探しています…');
  var room = NR = { side:role === 'host' ? 0 : 1, code:code, tr:null, peer:false, lastRx:0, rdy:[false, false], want:null };
  window.FIGHT_NET.open(code, role, {
    onState:function(t){ if (NR === room && !room.peer) netSay(t); },
    onPeer:function(){ if (NR !== room) return; room.peer = true; room.lastRx = performance.now(); sfx('confirm'); G.mode = 'net'; toSelect(); },
    onMsg:function(m){ if (NR !== room || !m) return; room.lastRx = performance.now(); try { netMsg(m); } catch (e){ if (window.__netDebug) window.__netDebug.push('ERR ' + e.message + ' ' + e.stack); else throw e; } },
    onClose:function(why){ if (NR !== room) return; netFail(why || '相手との通信が切れました'); }
  }).then(function(tr){ if (NR !== room){ tr.close(); return; } room.tr = tr; }).catch(function(e){ if (NR !== room) return; NR = null; $('onMake').disabled = $('onJoin').disabled = false; netSay('つながりませんでした：' + (e && e.message || e)); });
}
function netClose(){
  if (window.FIGHT_LOG && NT && G.mode === 'net') FIGHT_LOG.end({ quit:1 });
  if (NR && NR.tr){ try { NR.tr.sendR({ t:'bye' }); } catch (e){} var tr = NR.tr; setTimeout(function(){ try { tr.close(); } catch (e){} }, 150); }
  NR = null; NT = null; JRon = false;
  if ($('onMake')) $('onMake').disabled = $('onJoin').disabled = false;
  if ($('netst')) $('netst').textContent = '';
}
function netFail(msg){
  netClose(); G.paused = false; G.mode = 'cpu';
  toTitle(); show('online'); netSay(msg);
}
function netSendSel(){ if (NR && NR.tr) NR.tr.sendR({ t:'sel', c:sel.cur[NR.side], k:sel.lock[NR.side] }); }
function netNeed(pick){ var need = []; pick.forEach(function(id){ need = need.concat(needIds(id)); if (id === 'seki') need.push('knight1'); }); return need.filter(function(id){ return !loaded(id); }); }
function netGo(m){   // 選手が決まった：モデルを読んで、準備ができたら知らせる
  var room = NR; room.want = m; room.rdy = [false, false]; room.going = true;
  G.pick = m.pick.slice(); $('selHint').textContent = '選手入場の準備中…';
  var wait = netNeed(G.pick);
  Promise.all(wait.map(function(id){ return C.load ? C.load(id) : true; })).then(function(){ if (NR !== room || room.want !== m) return; room.rdy[room.side] = true; room.tr.sendR({ t:'rdy' }); netMaybeStart(); });
}
function netMaybeStart(){
  var room = NR; if (!room || room.side !== 0 || !room.rdy[0] || !room.rdy[1] || !room.going) return;
  room.going = false; room.tr.sendR({ t:'st' });
  setTimeout(function(){ if (NR === room) netBegin(); }, Math.min(250, Math.max(0, (room.rttLobby || 60)/2)));
}
function netBegin(){
  var room = NR, m = room.want; room.going = false;
  G.mode = 'net'; G.pick = m.pick.slice(); G.paused = false;
  var bot = null; if (Q.get('bot')) bot = { hist:[], plan:null, hold:0, seenMv:null, cool:0 };
  NT = null; startMatch(); netNew(room.side, m.seed, bot); G.seed = m.seed;
  if (window.FIGHT_LOG && room.side === 0 && (!Q.get('auto') || Q.get('logtest'))) FIGHT_LOG.begin({ mode:'net', pick:G.pick.slice(), seed:m.seed, f0:0 });   // 記録は部屋を作った側だけ（1P＝自分、2P＝相手）
  acc = 0;
}
function netMatchEnd(){
  var W = fighters.find(function(F){ return F.wins >= CM.winRounds; });
  if (window.FIGHT_LOG && NT.side === 0){ netLogFlush(G.endF); FIGHT_LOG.end({ wins:fighters.map(function(F){ return F.wins; }), hp:fighters.map(function(F){ return F.hp; }), f:G.endF, rs:NT.stat.desync }); }
  netLog.push({ win:W ? W.side : -1, hp:fighters.map(function(F){ return F.hp; }), wins:fighters.map(function(F){ return F.wins; }), pick:G.pick.slice(), frames:NT.L, stat:JSON.parse(JSON.stringify(NT.stat)), rtt:Math.round(NT.rtt), kind:NR && NR.tr ? NR.tr.kind : '' });
  result();
  var loop = +Q.get('loop') || 0;
  if (loop && NR && NR.side === 0 && netLog.length < loop) setTimeout(function(){ if (NR) netHostGo(netAutoPick()); }, 600);
}
function netAutoPick(){ var a = (Q.get('ch') || '').split(',').filter(Boolean), b = (Q.get('ch2') || '').split(',').filter(Boolean), n = netLog.length; return [a.length ? a[n % a.length] : IDL[n % IDL.length], b.length ? b[n % b.length] : IDL[(n*3 + 1) % IDL.length]]; }
function netHostGo(pick){ if (!NR || NR.side !== 0) return; var m = { t:'go', pick:pick, seed:(Math.random()*2147483647) | 0 }; NR.tr.sendR(m); netGo(m); }
function netMsg(m){
  var room = NR;
  if (m.t === 'i'){ netOnPacket(m); return; }
  if (m.t === 'sel'){ var o = 1 - room.side; sel.cur[o] = m.c | 0; sel.lock[o] = !!m.k; if (screen === 'select'){ drawSel(); netSelCheck(); } return; }
  if (m.t === 'go'){ if (room.side === 1) netGo(m); return; }
  if (m.t === 'rdy'){ room.rdy[1 - room.side] = true; netMaybeStart(); return; }
  if (m.t === 'st'){ if (room.side === 1 && room.want) netBegin(); return; }
  if (m.t === 'rs'){ if (NT && m.g === NT.seed){ NT.evt[m.at] = m; NT.resyncAt = m.at + 40; if (m.at <= NT.L && (!NT.rb || m.at < NT.rb)) NT.rb = m.at; } return; }
  if (m.t === 'again'){ if (room.side === 0 && screen === 'result') netHostGo(G.pick.slice()); return; }
  if (m.t === 'tosel'){ if (screen !== 'select'){ NT = null; G.paused = false; toSelect(); } return; }
  if (m.t === 'ping'){ room.tr.sendR({ t:'pong', ts:m.ts }); return; }
  if (m.t === 'pong'){ room.rttLobby = performance.now() - m.ts; return; }
  if (m.t === 'bye'){ netFail('相手が部屋を出ました'); return; }
}
function netSelKey(e){
  if (!NR || NR.going) return; var p = NR.side;
  var mv = function(d){ if (sel.lock[p]) return; sel.cur[p] = (sel.cur[p] + d + IDL.length) % IDL.length; sfx('cursor'); drawSel(); netSendSel(); };
  if (isKey(e, ['KeyA','ArrowLeft'])) mv(-1); else if (isKey(e, ['KeyD','ArrowRight'])) mv(1);
  else if (isKey(e, ['KeyJ','Space','KeyI','Enter','Numpad1','Comma'])){ if (!sel.lock[p]){ sel.lock[p] = true; sfx('confirm'); drawSel(); netSendSel(); netSelCheck(); } }
  else if (isKey(e, ['KeyK','Escape','Numpad2','Period'])){ if (sel.lock[p]){ sel.lock[p] = false; sfx('cancel'); drawSel(); netSendSel(); } else if (e.code === 'Escape') netFail('部屋を出ました'); }
}
function netSelCheck(){ if (NR && NR.side === 0 && sel.lock[0] && sel.lock[1] && !NR.going && screen === 'select') netHostGo([IDL[sel.cur[0]], IDL[sel.cur[1]]]); }
function netPoll(now){   // 試合の外でも毎描画で呼ぶ：生存確認・自動テスト
  var room = NR; if (!room || !room.tr) return;
  if (room.peer){
    if (now - room.lastRx > NETP.dead){ netFail('相手との通信が切れました'); return; }
    if (!room.pingAt || now - room.pingAt > 1000){ room.pingAt = now; room.tr.sendR({ t:'ping', ts:now }); }
    if (NT && (screen !== 'hud' && screen !== 'pause') && now - NT.lastTx > 100){ room.tr.sendU(netPacket()); NT.lastTx = now; }   // 結果画面でも、相手が追いつくまで入力を送り続ける
  }
  if (Q.get('auto') && room.peer && screen === 'select' && !sel.lock[room.side] && !room.autoSel){ room.autoSel = 1; var p = netAutoPick(); sel.cur[room.side] = Math.max(0, IDL.indexOf(p[room.side])); sel.lock[room.side] = true; drawSel(); netSendSel(); netSelCheck(); }
}
/* 巻き戻しの自己点検（?synctest=N）：毎フレーム N フレーム戻して計算し直し、要約が変わらないことを確かめる */
function syncTest(frames, depth){
  var bots = [{ hist:[], plan:null, hold:0, seenMv:null, cool:0 }, { hist:[], plan:null, hold:0, seenMv:null, cool:0 }], bad = 0, first = null, maxN = 0;
  fighters.forEach(function(F){ F.ai = null; });
  NR = { side:0, tr:null }; netNew(0, 12345, null); G.seed = 12345;
  var S = NT; S.remLast = 1e9;
  for (var i = 0; i < frames; i++){
    var f = S.L + 1;
    fighters.forEach(function(F, sd){ F.ai = bots[sd]; var b = encIn(cpuThink(F, F.oppo)); F.ai = null; if (sd === 0) S.loc[f] = b; else S.rem[f] = b; });
    netSim(f, false); S.L++; flashTick();
    if (S.L > depth + 2 && screen === 'hud'){
      var to = S.L - depth + 1, old = {}; for (var k = to; k <= S.L; k++) old[k] = S.hash[k];
      snapLoad(S.snaps[to]); var hit = false; for (k = to; k <= S.L; k++){ netSim(k, true); if (S.hash[k] !== old[k] && !hit){ hit = true; bad++; if (!first) first = { f:k, L:S.L, st:fighters.map(function(F){ return F.id + '/' + F.st + '/' + (F.mvKey || '') + '/' + F.hp; }).join(' '), ents:ents.length, projs:projs.length }; } }
    }
    maxN = Math.max(maxN, S.snaps[S.L].n);
    if (S.L % 30 === 0) netPrune();
    if (G.phase === 'end') break;
  }
  var r = { frames:S.L, bad:bad, first:first, snapN:maxN, jr:JR.length, wins:fighters.map(function(F){ return F.wins; }) };
  NT = null; NR = null; return r;
}

/* ================= ループ ================= */
var last = performance.now(), acc = 0, perf = { n:0, sum:0 };
function perfTick(dt){   // 2 秒の平均が 22ms（45fps）を超えたら解像度を一段下げる
  perf.n++; perf.sum += dt; if (perf.n < 120) return;
  var avg = perf.sum/perf.n; perf.n = 0; perf.sum = 0;
  if (avg > .022 && PR > 1){ PR = Math.max(1, PR - .25); renderer.setPixelRatio(PR); resize(); }
}
function frame(now){
  requestAnimationFrame(frame);
  var dt = Math.min(.1, (now - last)/1000); last = now;
  perfTick(dt);
  padMenu();
  if (NR) netPoll(now);
  if (G.mode === 'demo' && G.frame % 20 === 0) document.body.setAttribute('data-st', JSON.stringify(window.__fight.state()) + ' f' + G.frame);
  if (screen === 'hud' || screen === 'pause'){
    acc += dt; var n = 0;
    while (acc >= DT && n < 5){ acc -= DT; n++; if (NT && G.mode === 'net'){ if (NT.run) netTick(); } else if (!G.paused){ step(); fxTick(); flashTick(); } }
    if (acc > DT*5) acc = 0;
    ALPHA = G.paused || G.stop > 0 ? 1 : acc/DT;
    hudTick(); if (NT) netStatus(); popsTick(); linesTick();
    render(dt);
  } else {
    // メニュー中：選手を立たせておく
    var list = screen === 'select' ? selModels : titleM;
    if (list.length && fighters.length === 0){ fighters = list; fighters[0].oppo = fighters[1]; fighters[1].oppo = fighters[0];
      fighters.forEach(function(F, i){ F.st = screen === 'select' && sel.lock[i] ? 'win' : 'idle'; F.faceCam = 0; });
      render(dt); fighters = []; } else render(dt);
    fxTick(); popsTick();
  }
}

/* ================= 起動 ================= */
C.ready.then(function(){
  resize();
  if (Q.get('gallery')){ var gid = Q.get('gallery'); (C.load ? C.load(gid) : Promise.resolve()).then(function(){ gallery(gid); }); return; }   // 後から読む選手（まほろなど）も GLB で撮る
  if (Q.get('cine')){ cineTest(Q.get('cine'), Q.get('vs') || (Q.get('cine') === 'kirari' ? 'tanakappa' : 'kirari'), +Q.get('at') || 0, { play:Q.get('play') === '1', short:Q.get('short') === '1', ko:Q.get('ko') === '1', side:Q.get('side') === '1' }); requestAnimationFrame(frame); return; }   // 確認用：3本技の演出だけを見る
  if (Q.get('demo')){ G.mode = 'demo'; G.pick = [Q.get('a') || 'kirari', Q.get('b') || 'tanakappa'];
    var nd = []; G.pick.forEach(function(id){ nd = nd.concat(needIds(id)); });
    Promise.all(nd.map(function(id){ return C.load ? C.load(id) : true; })).then(function(){ startMatch(); camPos.set(0, 1.35, 6.2);
    if (Q.get('gauge')) fighters.forEach(function(F){ F.gauge = +Q.get('gauge'); });   // 確認用：ゲージを貯めた状態から
    var ns = +Q.get('steps') || 0;
    var fm = (Q.get('mv') || '').split(':');   // ?mv=0:spC … 1P が fight 開始の直後にその技を出す（確認用。CPU は止める）
    if (IS_TOUCH) $('touch').classList.add('on');
    if (fm[1]){ fighters.forEach(function(F){ F.ai = null; }); G.mode = 'vs'; if (Q.get('dist')){ fighters[0].x = -(+Q.get('dist'))/2; fighters[1].x = (+Q.get('dist'))/2; } }
    if (Q.get('synctest')){ var sr; try { sr = syncTest(ns || 3000, +Q.get('synctest')); } catch (err2){ sr = { err:err2.message + ' ' + err2.stack }; } var pre0 = document.createElement('pre'); pre0.id = 'log'; pre0.style.display = 'none'; pre0.textContent = 'SYNC ' + JSON.stringify(sr); document.body.appendChild(pre0); return; }
    if (ns){ var log = []; try { for (var i = 0; i < ns; i++){ if (fm[1] && G.phase === 'fight' && G.phaseF === 66) startMove(fighters[+fm[0]], fm[1]); step(); fxTick(); flashTick(); if (i % 30 === 0) log.push(G.frame + ':' + fighters.map(function(F){ return F.id[0] + '/' + F.st + (F.mvKey && F.st === 'atk' ? '.' + F.mvKey : '') + '/' + F.hp + '/' + F.x.toFixed(1); }).join(' ') + ' ' + G.phase + ' w' + fighters[0].wins + fighters[1].wins); } } catch(err){ log.push('ERR ' + err.message + ' ' + err.stack); }
      pops.forEach(function(p){ if (p.t < p.life - 30) p.t = p.life; }); for (var j = 0; j < 30; j++){ render(DT); popsTick(); } hudTick(); linesTick(); render(DT);
      var pre = document.createElement('pre'); pre.id = 'log'; pre.style.display = 'none'; pre.textContent = log.join('\n') + '\nEVENTS ' + JSON.stringify(window.__ev || {}) + '\nEXTRAS ' + JSON.stringify(Object.keys(extras).map(function(k){ var X = extras[k]; return [k, X.obj.visible, +X.x || 0, X.obj.position.y, C.hasGLB(k)]; })) + ' TOOL:' + JSON.stringify(fighters.map(function(F){ return [F.id, F.st, F.mvKey, F.scyHold ? F.scyHold.visible : null, F.scyHold && F.scyHold.parent ? F.scyHold.parent.name : null]; })) + ' GLB:' + ['knight1','kunchi','seki'].map(function(k){ return k + '=' + C.hasGLB(k); }).join(','); document.body.appendChild(pre); document.body.setAttribute('data-ready', '1'); (function ro(){ requestAnimationFrame(ro); render(0); })(); return; }
    requestAnimationFrame(frame); }); return; }
  // ほかの選手は、タイトルの裏で順に読んでおく（最初の待ち時間を短くするため）
  (function bg(list){ if (!list.length || !C.load) return; C.load(list[0]).then(function(){ bg(list.slice(1)); }); })(['kunchi', 'naa', 'marokichi', 'hihei', 'pekochi', 'shiwasu', 'seki', 'knight1', 'mahoro']);
  if (IS_TOUCH) document.querySelector('#title .hint').textContent = 'タップで選ぶ';
  titleModels(); show('title'); drawMenu(); bgm('title');
  if ($('onMake')){ $('onMake').addEventListener('click', function(){ netOpen('host'); }); $('onJoin').addEventListener('click', function(){ netOpen('guest'); }); $('onBack').addEventListener('click', function(){ menuAct('onBack'); }); }
  if (Q.get('auto') && $('onCode')){ $('onCode').value = Q.get('room') || 'test'; show('online'); netOpen(Q.get('auto') === 'host' ? 'host' : 'guest'); }
  camPos.set(0, 1.35, 6.2);
  if (Q.get('sel')) { G.mode = 'cpu'; toSelect(); }   // 確認用：選手選びから始める
  requestAnimationFrame(frame);
}).catch(function(e){ $('loadStep').textContent = 'エラー：' + e.message; });

/* ================= テスト用 ================= */
window.__fight = {
  net:function(){ return NT ? { L:NT.L, remLast:NT.remLast, rtt:Math.round(NT.rtt), stat:NT.stat, kind:NR && NR.tr ? NR.tr.kind : '', screen:screen, phase:G.phase } : { screen:screen, room:!!NR, peer:!!(NR && NR.peer) }; }, NETP:NETP,
  G:G, get fighters(){ return fighters; }, D:D,
  K:{ popAt:popAt, big:big, sfx:sfx, confetti:confetti, toTitle:toTitle, startRound:startRound, hameGlow:hameGlow, hamed:hamed, actionable:actionable, HAME:HAME, projs:function(){ return projs; }, onGround:onGround, crouching:crouching,
       ready:function(id){ return needIds(id).every(loaded); }, load:function(id){ return Promise.all(needIds(id).filter(function(x){ return !loaded(x); }).map(function(x){ return C.load(x); })); } },   // けいこ用
  start:function(mode, a, b){ G.mode = mode || 'vs'; G.pick = [a || 'kirari', b || 'tanakappa']; startMatch(); },
  step:function(n){ for (var i = 0; i < (n || 1); i++){ step(); fxTick(); } render(DT); },
  sim:function(n){ for (var i = 0; i < (n || 1); i++){ step(); fxTick(); } },   // 描画なしで進める（確認用）
  replay:function(lg, upto){ G.mode = lg.mode === 'net' ? 'vs' : lg.mode; G.pick = lg.pick.slice(); startMatch(); G.seed = lg.seed; G.frame = lg.f0 || 0; fighters.forEach(function(F){ F.ai = null; }); var r = lg.r, f = 0;   // 記録した試合をそのまま再現する（調整・分析用）
    for (var i = 0; i < r.length && (!upto || f < upto); i += 2){ for (var k = 0; k < r[i+1]; k++){ step([decIn(r[i] & 255), decIn(r[i] >> 8)]); f++; } } return { f:f, wins:fighters.map(function(F){ return F.wins; }), hp:fighters.map(function(F){ return F.hp; }), phase:G.phase }; },
  cine:function(id, vs, at, opt){ return cineTest(id, vs || (id === 'kirari' ? 'tanakappa' : 'kirari'), at, opt); },   // 確認用：演出の at フレーム目で止める。opt { play, short, ko, side }
  press:function(p, k){ keys[KEYMAP[p][k][0]] = 1; }, release:function(p, k){ keys[KEYMAP[p][k][0]] = 0; },
  state:function(){ return fighters.map(function(F){ return { id:F.id, st:F.st, x:+F.x.toFixed(2), y:+F.y.toFixed(2), hp:F.hp, mv:F.mvKey, mf:F.mf, dir:F.dir, wins:F.wins, gauge:Math.round(F.gauge) }; }).concat([{ phase:G.phase, round:G.round, timer:G.timer }]); },
  render:function(){ render(DT); }
};

/* ポーズの一覧（?gallery=kirari）。調整用 */
function gallery(id){
  document.querySelectorAll('.scr').forEach(function(s){ s.classList.remove('on'); });
  var names = (Q.get('poses') || '').split(',').filter(Boolean);
  if (!names.length) names = Object.keys(PS.sets[id]).concat(['crouch','block','jabW','jabH','hitH','hitL','fall','down','slip','zukko','tsW','tsH','tsF','airKH','lowJabH']);
  var W = 300, H = 340, cols = 6, rows = Math.ceil(names.length/cols), out = document.createElement('canvas'); out.width = W*cols; out.height = H*rows;
  var x2 = out.getContext('2d'); x2.fillStyle = '#222'; x2.fillRect(0, 0, out.width, out.height);
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); cam.aspect = W/H; cam.updateProjectionMatrix();
  var F = makeFighter(id, 0), O = makeFighter(id === 'kirari' ? 'tanakappa' : 'kirari', 1); O.obj.visible = false; F.oppo = O;
  F.dir = Q.get('dir') === '-1' ? -1 : 1; fighters = [F, O];
  names.forEach(function(n, i){
    var P = PS.get(id, n); F.st = /^ts/.test(n) ? 'tsuk' : 'idle'; seatProps(F);
    F.yaw = F.dir*(PI/2 - .38); F.obj.rotation.y = F.yaw; F.obj.position.set(0, n === 'fall' ? .6 : 0, 0);
    applyPose(F, P, 0); if (F.harisen) F.harisen.visible = /^ts/.test(n); if (F.tablet) F.tablet.visible = /^(tab|sweep|airT)/.test(n); orientScythe(F, P);
    cam.position.set(0, 1.1, 4.6); cam.lookAt(0, .85, 0);
    renderer.render(scene, cam);
    x2.drawImage(renderer.domElement, (i % cols)*W, Math.floor(i/cols)*H);
    x2.fillStyle = '#fff'; x2.font = 'bold 20px sans-serif'; x2.fillText(n, (i % cols)*W + 8, Math.floor(i/cols)*H + 26);
  });
  out.style.cssText = 'position:fixed;left:0;top:0;z-index:99;width:' + out.width + 'px'; document.body.appendChild(out);
  document.body.setAttribute('data-ready', '1');
}
})();
