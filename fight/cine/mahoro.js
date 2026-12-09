/* まほろの3本技「全社モテ期」（SUPER-CONTRACT.md の形で登録する）
 *
 * カット割り（60fps、全 598F = 9.97 秒、10 カット。等倍で見る前提。切り替えで見せず、1カットの中でカメラをゆっくり動かす）
 *  1    0〜 40  カットイン … 薔薇を持った顔のアップ。じわっと寄って、ウインク「無理しなくていいよ」
 *  2   40〜120  つかみ … 横の引きから、ハートを追って相手へゆっくり寄る。薔薇をひと振り → ハートが 1 個ふわっ → 頭に「ぽふ」「？」
 *  3  120〜166  1段目の頭 … 足元からのあおり。両手を上げると、空がピンクに染まる「— 全社モテ期 —」
 *  4  166〜242  1段目 … 相手の斜め上から、正面の引きへゆっくり下りる。頭にポコポコ → 埋まる → 216「♥×999」で止め
 *  5  242〜288  2段目の頭 … 望遠。夕日を背に、横一列のシルエットが走ってくる「ドドドドド」
 *  6  288〜370  2段目 … 相手「えっ」→ 次々に踏まれる → カメラが左へ送りながら上がり、みんながまほろを囲む。手前にぺちゃんこの相手
 *  7  370〜420  無音の溜め … 暗転、スポット。起き上がった相手の背後に、いつの間にかまほろ「僕がやっとくから〜」
 *  ── 決め（短縮版・飛ばしはここから） ──
 *  8  420〜466  薔薇を一輪、頭にそっと置く → 442 止め 20F「キュン」（ハート形にふくらむ、明暗のフラッシュ、縦揺れ）→ 閃光
 *  9  466〜552  ハート形の爆発（爆炎 → 煙）、相手は空へ。カメラが下りて寄ると、相手が落ちてきて「べちゃ」、背中に薔薇が「プスッ」
 * 10  552〜598  まほろのあおり。花びらの中で決めポーズ「んゃゅょっ゛ー♡」「全社モテ期 -400」
 *
 * 桜井流：構え・食らいは 1 フレームで切り替える（補間しない）／決めの止め 20F、受けた側を大きく・与えた側を小さく、大→小へ収束／
 *   揺れは止めで縦、解放で横（型を変える）／フラッシュは明暗交互／爆発は閃光→爆炎→煙→収束／
 *   ハートや光は暗い縁つきのベタ絵（明るい背景でも見える）／爆発は人の後ろに置いて人を隠さない／
 *   音はアタック重視、ハートの音は段が上がるほど間隔を詰める。溜めは完全な無音。
 * 文字は 1 つ 40F 以上、同時に 2 つまで（例外：カットインの台詞 34F、決めの直前の「そっ…」20F と止めの「キュン」20F）。
 * 殺到は、カメラの手前を足が横切る絵を使わない（走る人はいつもカメラから 4m 以上離れている）。
 * draw は f だけから絶対値で決める（足し込まない）。ばらつきは hs(a, b)。カメラの傾き（控えめ）・ズームの一撃・黒帯は
 *   キャンバスの CSS と自前の帯で出している（core の api に載ったら差し替える）。
 */
(function(){
'use strict';
var PI = Math.PI;
function cl(x, a, b){ return x < a ? a : x > b ? b : x; }
function seg(f, a, b){ return cl((f - a)/(b - a), 0, 1); }
function lerp(a, b, t){ return a + (b - a)*t; }
function outC(t){ t = 1 - t; return 1 - t*t*t; }
function inQ(t){ return t*t; }
function ease(t){ return t*t*(3 - 2*t); }
function back(t){ var c = 2.2; t -= 1; return 1 + (c + 1)*t*t*t + c*t*t; }
function hs(a, b){ var x = Math.sin(a*127.1 + b*311.7 + 1.3)*43758.5453; return x - Math.floor(x); }
function punch(f, f0, len){ return f < f0 ? 0 : 1 - seg(f, f0, f0 + len); }
function decay(f, f0, len, amp){ if (f < f0 || f >= f0 + len) return 0; return ((f - f0) % 2 ? -1 : 1)*amp*(1 - (f - f0)/len); }

var IDS = ['kirari', 'tanakappa', 'kunchi', 'naa', 'marokichi', 'hihei', 'pekochi', 'shiwasu', 'seki'];
var C_TSU = 40, C_SKY = 120, C_STORM = 166, F_999 = 216, C_SIL = 242, C_TRA = 288, C_QUIET = 370,
    F_FIN = 420, F_HIT = 442, F_REL = 462, C_EXP = 466, C_HERO = 552, LEN = 598;
var F_WINK = 12, F_FLICK = 44, F_PUF = 76, F_ARMS = 126, F_BEHIND = 380, F_THUD = 502, F_STICK = 512, TXT = 40;
var IMP = [170, 177, 183, 188, 192, 195];                       // 頭にハートが当たる瞬間
var NH = 64, NPILE = 40, NPET = 36;
var AX = -1.5, BX = 1.5, AX2 = BX + .62;                        // 決めのとき、まほろは相手のすぐ後ろ
var SLOT_X = [.85, 1.35, -.85, 1.0, -1.3, 1.75, -.95, 2.2, -1.7], SLOT_Z = [.55, -.45, .6, -.9, -.5, .35, -1.0, -.3, .9];
var RUN_X0 = 4.0, RUN_V = .2;                                   // 殺到：走りはじめの距離（相手から）と速さ（m/F）
function passT(j){ return Math.round(C_TRA + (RUN_X0 + j*.7)/RUN_V); }      // j 番目が相手を踏む瞬間
var F_FLAT = passT(0);

function heartPt(a){ var s = Math.sin(a), x = 16*s*s*s, y = 13*Math.cos(a) - 5*Math.cos(2*a) - 2*Math.cos(3*a) - Math.cos(4*a); return [x/17, (y + 2.5)/17]; }   // ハートの輪郭（幅・高さ およそ ±1）

function build(api){
  var T = api.T, st = { objs:[] };
  function basic(c, o){ var m = new T.MeshBasicMaterial(Object.assign({ color:c, side:T.DoubleSide }, o || {})); m.fog = false; return m; }
  function reg(o){ api.add(o); o.visible = false; st.objs.push(o); return o; }

  /* --- ハート：暗い縁＋本体＋ハイライトを 1 枚にまとめる（頂点色） --- */
  var hsShape = new T.Shape();
  hsShape.moveTo(0, -.55); hsShape.bezierCurveTo(-.2, -.32, -.62, -.05, -.62, .25); hsShape.bezierCurveTo(-.62, .47, -.46, .58, -.31, .58); hsShape.bezierCurveTo(-.15, .58, -.04, .48, 0, .33);
  hsShape.bezierCurveTo(.04, .48, .15, .58, .31, .58); hsShape.bezierCurveTo(.46, .58, .62, .47, .62, .25); hsShape.bezierCurveTo(.62, -.05, .2, -.32, 0, -.55);
  var heartFlat = new T.ShapeGeometry(hsShape, 10);
  function merged(parts){   // parts: [geo, 色, 拡大, x, y, z]
    var pos = [], col = [], c = new T.Color();
    parts.forEach(function(p){ var g = p[0].index ? p[0].toNonIndexed() : p[0].clone(), a = g.attributes.position; c.set(p[1]);
      for (var i = 0; i < a.count; i++){ pos.push(a.getX(i)*p[2] + p[3], a.getY(i)*p[2] + p[4], p[5]); col.push(c.r, c.g, c.b); } });
    var out = new T.BufferGeometry(); out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return out;
  }
  var hiGeo = new T.CircleGeometry(.5, 10);
  function heartGeo(rim, body, hi){ return merged([[heartFlat, rim, 1.17, 0, .005, 0], [heartFlat, body, 1, 0, 0, .012], [hiGeo, hi, .26, -.3, .28, .024], [hiGeo, hi, .1, -.12, .42, .024]]); }
  var HG = [heartGeo('#5a1230', '#ff5d9e', '#ffe3ef'), heartGeo('#4a0d1c', '#ea2a52', '#ffc9d6'), heartGeo('#6a2448', '#ffa3cb', '#ffffff')];
  var hMat = basic('#ffffff', { vertexColors:true });
  st.hearts = []; for (var i = 0; i < NH; i++) st.hearts.push(reg(new T.Mesh(HG[i % 3], hMat)));
  st.pile = []; for (i = 0; i < NPILE; i++) st.pile.push(reg(new T.Mesh(HG[(i*2 + 1) % 3], hMat)));
  st.hero = reg(new T.Mesh(HG[0], hMat));
  st.imp = []; for (i = 0; i < IMP.length; i++) st.imp.push(reg(new T.Mesh(HG[i % 3], hMat)));
  st.fan = []; for (i = 0; i < 9; i++) st.fan.push(reg(new T.Mesh(HG[(i + 1) % 3], hMat)));       // みんなの頭の上のハート

  /* --- 薔薇（花の中心が原点。茎は下へ） --- */
  var rose = new T.Group();
  var stem = new T.Mesh(new T.CylinderGeometry(.011, .011, .5, 6), api.box(.01, .01, .01, '#2f7d3a').material); stem.position.y = -.27; rose.add(stem);
  [-1, 1].forEach(function(s){ var lf = api.sphere(.05, '#3f9a4a'); lf.scale.set(1.5, .25, .7); lf.position.set(s*.07, -.2 - (s > 0 ? .1 : 0), 0); lf.rotation.z = s*.6; rose.add(lf); });
  var sep = new T.Mesh(new T.ConeGeometry(.05, .07, 6), api.box(.01, .01, .01, '#2f7d3a').material); sep.rotation.x = PI; sep.position.y = -.055; rose.add(sep);
  var core = api.sphere(.05, '#9c0f2a'); core.position.y = .015; rose.add(core);
  for (i = 0; i < 5; i++){ var p1 = api.sphere(.05, '#d8203a'), a1 = i*PI*2/5; p1.scale.set(1, .95, .42); p1.position.set(Math.sin(a1)*.042, .0, Math.cos(a1)*.042); p1.rotation.y = a1; p1.rotation.order = 'YXZ'; p1.rotation.x = .25; rose.add(p1); }
  for (i = 0; i < 6; i++){ var p2 = api.sphere(.055, '#ef3d5c'), a2 = i*PI*2/6 + .5; p2.scale.set(1.15, .85, .36); p2.position.set(Math.sin(a2)*.078, -.018, Math.cos(a2)*.078); p2.rotation.y = a2; p2.rotation.order = 'YXZ'; p2.rotation.x = .55; rose.add(p2); }
  st.rose = reg(rose);

  /* --- 花びら --- */
  var petGeo = new T.CircleGeometry(.5, 8), petCols = ['#d8203a', '#ff6f9c', '#ffb3d0', '#b3122c'].map(function(c){ return basic(c); });
  st.pet = []; for (i = 0; i < NPET; i++){ var pm = reg(new T.Mesh(petGeo, petCols[i % 4])); st.pet.push(pm); }

  /* --- 光・爆発 --- */
  function starShape(n, r0){ var s = new T.Shape(); for (var q = 0; q < n*2; q++){ var r = q % 2 ? r0 : 1, a = PI/2 + q*PI/n; if (q) s.lineTo(Math.cos(a)*r, Math.sin(a)*r); else s.moveTo(Math.cos(a)*r, Math.sin(a)*r); } s.closePath(); return new T.ShapeGeometry(s); }
  function layered(geo, cols, scs, dt){ var g = new T.Group(); g.userData.parts = []; cols.forEach(function(c, q){ var m = new T.Mesh(geo, basic(c, { depthTest:!!dt, depthWrite:false, transparent:true })); m.scale.setScalar(scs[q]); m.position.z = q*(dt ? .03 : .002); m.renderOrder = (dt ? 1 : 50) + q; g.add(m); g.userData.parts.push(m); }); return g; }
  var g4 = starShape(4, .16), g12 = starShape(14, .5);
  st.glint = reg(layered(g4, ['#3a0f24', '#ffe45c', '#ffffff'], [1.22, 1, .5]));
  st.glint2 = reg(layered(g4, ['#3a0f24', '#ffe45c', '#ffffff'], [1.22, 1, .5]));
  st.burst = reg(layered(g12, ['#3a0f24', '#ffd23f', '#fff6c8'], [1.1, 1, .62], 1));
  st.hx = reg(layered(heartFlat, ['#3a0f24', '#ff2f7e', '#ff8fbd', '#fff0f6'], [1.12, 1, .78, .5], 1));     // ハート形の爆発（止めの間に見せる形）
  st.hx2 = reg(layered(heartFlat, ['#b3124f', '#ff7fb2', '#ffc4dc'], [1.08, 1, .8], 1));                  // 決めポーズの後ろの大きなハート
  st.flash = reg(new T.Mesh(new T.SphereGeometry(1, 14, 10), basic('#ffffff')));
  st.fire = []; ['#ff4f93', '#ff86b8', '#ffd1e3', '#ff2f7e', '#ffe45c', '#ff6aa6', '#ffffff', '#ff4f93', '#ffb3d0', '#ff2f7e', '#ff86b8', '#ffe45c', '#ff6aa6', '#ffd1e3', '#ff4f93', '#ff86b8'].forEach(function(c){ st.fire.push(reg(api.sphere(1, c))); });
  st.smoke = []; ['#7a3a5c', '#8f4f70', '#5c2a46', '#a06a86', '#7a3a5c', '#8f4f70', '#5c2a46', '#a06a86', '#7a3a5c', '#8f4f70', '#5c2a46', '#a06a86'].forEach(function(c){ st.smoke.push(reg(api.sphere(1, c))); });
  st.dust = []; for (i = 0; i < 10; i++) st.dust.push(reg(api.sphere(1, i % 2 ? '#e9dccb' : '#cdbba6')));

  /* --- 足跡（ぺちゃんこの相手に付く） --- */
  var sole = new T.Shape(); sole.absellipse(0, .06, .05, .085, 0, PI*2); var heel = new T.Shape(); heel.absellipse(0, -.075, .036, .04, 0, PI*2);
  var footGeo = merged([[new T.ShapeGeometry(sole, 8), '#3a2430', 1, 0, 0, 0], [new T.ShapeGeometry(heel, 8), '#3a2430', 1, 0, 0, 0]]);
  var footMat = basic('#ffffff', { vertexColors:true, depthTest:false, transparent:true, opacity:.85 });
  st.foot = []; for (i = 0; i < 12; i++){ var fm = reg(new T.Mesh(footGeo, footMat)); fm.renderOrder = 30; st.foot.push(fm); }

  /* --- 背景：色を変えられる幕（うっすら縦のグラデーション）、集中線、夕日、床、スポット --- */
  var c1 = document.createElement('canvas'); c1.width = 8; c1.height = 128; var x1 = c1.getContext('2d'), gr = x1.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.55, '#f2f2f2'); gr.addColorStop(1, '#c9c9c9'); x1.fillStyle = gr; x1.fillRect(0, 0, 8, 128);
  st.bg = reg(new T.Mesh(new T.PlaneGeometry(1, 1), basic('#ffffff', { map:new T.CanvasTexture(c1) })));
  var c2 = document.createElement('canvas'); c2.width = c2.height = 512; var x2 = c2.getContext('2d'); x2.translate(256, 256);
  for (i = 0; i < 52; i++){ var a = i/52*PI*2 + hs(i, 3)*.08, w = .016 + hs(i, 7)*.034, r0 = 60 + hs(i, 9)*80; x2.fillStyle = i % 2 ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.28)'; x2.beginPath(); x2.moveTo(Math.cos(a)*r0, Math.sin(a)*r0); x2.lineTo(Math.cos(a - w)*420, Math.sin(a - w)*420); x2.lineTo(Math.cos(a + w)*420, Math.sin(a + w)*420); x2.fill(); }
  st.lines = reg(new T.Mesh(new T.PlaneGeometry(1, 1), basic('#ffffff', { map:new T.CanvasTexture(c2), transparent:true, depthWrite:false })));
  st.disc = reg(new T.Mesh(new T.CircleGeometry(1, 48), basic('#ff86b8')));                                   // 空を染めるワイプ／夕日
  st.halo = reg(new T.Mesh(new T.CircleGeometry(1, 48), basic('#ffd9a0', { transparent:true, opacity:.55, depthWrite:false })));
  st.floor = reg(new T.Mesh(new T.CircleGeometry(60, 40), basic('#1a0d18'))); st.floor.rotation.x = -PI/2; st.floor.position.y = .02;
  st.pool = reg(new T.Mesh(new T.CircleGeometry(1, 36), basic('#6b5572'))); st.pool.rotation.x = -PI/2; st.pool.position.y = .03;
  st.cone = reg(new T.Mesh(new T.ConeGeometry(1, 1, 28, 1, true), basic('#fff0c8', { transparent:true, opacity:.07, depthWrite:false })));
  st.shadow = []; for (i = 0; i < 2; i++){ var sm = reg(new T.Mesh(new T.CircleGeometry(.4, 20), basic('#000000', { transparent:true, opacity:.35, depthWrite:false }))); sm.rotation.x = -PI/2; sm.position.y = .04; st.shadow.push(sm); }

  /* --- 全社員（まほろ以外の 9 人。相手と同じ人は出さない） --- */
  st.crowd = IDS.map(function(id){ var p = null; try { p = api.puppet(id); } catch (e){} if (p && p.obj) p.obj.visible = false; return p; });
  st.blk = new T.MeshBasicMaterial({ color:'#1c0a16' }); st.blk.fog = false;
  st.blkSk = new T.MeshBasicMaterial({ color:'#1c0a16', skinning:true }); st.blkSk.fog = false;

  st.cp = new T.Vector3(); st.ct = new T.Vector3(); st.v = new T.Vector3(); st.v2 = new T.Vector3(); st.fov = 28;
  st.cv = null; st.bars = null; st.css = ['', ''];
  return st;
}

/* ---- カメラと画面 ---- */
function cam(api, st, px, py, pz, tx, ty, tz, fov, sv, sh){
  sv = sv || 0; sh = sh || 0; st.cp.set(px + sh, py + sv, pz); st.ct.set(tx + sh, ty + sv, tz); st.fov = fov;
  api.cam(px + sh, py + sv, pz, tx + sh, ty + sv, tz, fov);
}
/* 幕：注視点の奥 dist に、カメラへ正対させて置く。lines に色を渡すと集中線も重ねる */
function backdrop(api, st, dist, color, lines, rot, lineAlpha){
  var b = st.bg, v = st.v.copy(st.ct).sub(st.cp), L = v.length(); v.normalize();
  b.position.copy(st.ct).addScaledVector(v, dist); api.face(b);
  var h = 2*Math.tan(st.fov*PI/360)*(L + dist)*3.4; b.scale.set(h, h/2.4, 1); b.material.color.set(color); b.visible = true;
  if (lines){ var l = st.lines; l.position.copy(st.ct).addScaledVector(v, dist - .04); api.face(l); l.rotateZ(rot || 0); l.scale.set(h*.75, h*.75, 1); l.material.color.set(lines); l.material.opacity = lineAlpha == null ? 1 : lineAlpha; l.visible = true; }
}
/* 幕の手前に貼る丸（空のワイプ・夕日） */
function discAt(api, st, o, dist, r, ox, oy, color){
  var v = st.v.copy(st.ct).sub(st.cp); v.normalize(); o.position.copy(st.ct).addScaledVector(v, dist); api.face(o); o.translateX(ox || 0); o.translateY(oy || 0); o.scale.setScalar(r); if (color) o.material.color.set(color); o.visible = true;
}
/* 暗転：手すりより手前に黒い壁を立て、床も暗くする */
function darkSet(st, col, floorCol){
  var b = st.bg; b.visible = true; b.position.set(0, 6, -.95); b.quaternion.set(0, 0, 0, 1); b.scale.set(80, 40, 1); b.material.color.set(col);
  st.floor.visible = true; st.floor.position.y = .02; st.floor.material.color.set(floorCol);
}
function face(api, o, rz){ api.face(o); if (rz) o.rotateZ(rz); }
function put(api, F, x, y, dir, s, z){ api.place(F, x, y, dir, s == null ? 1 : s, z || 0); F.obj.visible = true; F.obj.rotation.z = 0; F.obj.rotation.x = 0; }
function setFace(F, name){ try { if (F.faceNow !== name){ F.faceNow = name; F.ud && F.ud.setFace && F.ud.setFace(name); } } catch (e){} }
function hideTool(F){ if (F.scythe) F.scythe.visible = false; }
/* 手の位置（ポーズを当てたあとで呼ぶ） */
function handPos(st, F, side, out){
  try { var b = F.J[side + 'Hand']; F.obj.updateMatrixWorld(true); out.setFromMatrixPosition(b.matrixWorld); return true; } catch (e){ return false; }
}
function nearSide(dir){ return dir > 0 ? 'r' : 'l'; }
/* 走る脚：ポーズを当てたあとで脚だけ回す */
function runLegs(P, ph){
  var J = P.J; if (!J || !J.lHip) return;
  var s = Math.sin(ph), c = Math.cos(ph);
  J.lHip.rotation.x = -.25 + s*1.05; J.rHip.rotation.x = -.25 - s*1.05;
  J.lKn.rotation.x = .35 + Math.max(0, c)*1.5; J.rKn.rotation.x = .35 + Math.max(0, -c)*1.5;
  if (J.lSh && J.rSh){ J.lSh.rotation.x = -.3 - s*.9; J.rSh.rotation.x = -.3 + s*.9; }
}
/* シルエット：人形の材質を黒に差し替える／戻す（人形は演出専用なので、試合の選手には触らない） */
function sil(st, p, on){
  if (!p || !p.g) return; on = !!on;
  if (p._silG === p.g && p._silOn === on) return;
  p.g.traverse(function(o){
    if (!o.isMesh) return;
    if (on){ if (!o.userData._m9) o.userData._m9 = o.material; o.material = o.isSkinnedMesh ? st.blkSk : st.blk; }
    else if (o.userData._m9){ o.material = o.userData._m9; o.userData._m9 = null; }
  });
  p._silG = p.g; p._silOn = on;
}
/* キャンバスの傾き・ズーム・ぼかし、黒帯 */
function screenFx(st, roll, zoom, blur, bar){
  var cv = st.cv || (st.cv = document.getElementById('cv')); if (!cv) return;
  var tr = '', fl = blur > .05 ? 'blur(' + blur.toFixed(1) + 'px)' : '';
  if (roll || zoom !== 1){
    var asp = Math.max(1, (window.innerWidth || 16)/(window.innerHeight || 9)), r = Math.abs(roll)*PI/180, cover = Math.cos(r) + asp*Math.sin(r);
    tr = 'rotate(' + roll.toFixed(2) + 'deg) scale(' + (cover*zoom).toFixed(4) + ')';
  }
  if (st.css[0] !== tr){ cv.style.transform = tr; st.css[0] = tr; }
  if (st.css[1] !== fl){ cv.style.filter = fl; st.css[1] = fl; }
  if (!st.bars && bar > 0 && cv.parentNode){
    st.bars = [0, 1].map(function(q){ var d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;right:0;height:0;background:#0b0610;pointer-events:none;' + (q ? 'bottom:0' : 'top:0'); cv.parentNode.insertBefore(d, cv.nextSibling); return d; });
  }
  if (st.bars){ var h = (bar*10.5).toFixed(2) + 'vh'; if (st.barH !== h){ st.bars[0].style.height = st.bars[1].style.height = h; st.barH = h; } }
}
/* 世界の点が画面のどこ（%）に出るか。cam() のあとで呼ぶ。文字を人の近くに出すのに使う */
function scr(st, x, y, z){
  var c = st.cp, fw = st.v.copy(st.ct).sub(c).normalize(), fx = fw.x, fy = fw.y, fz = fw.z;
  var rx = -fz, rz = fx, rl = Math.sqrt(rx*rx + rz*rz) || 1; rx /= rl; rz /= rl;
  var ux = -rz*fy, uy = rz*fx - rx*fz, uz = rx*fy;
  var dx = x - c.x, dy = y - c.y, dz = (z || 0) - c.z, d = Math.max(.01, dx*fx + dy*fy + dz*fz), tn = Math.tan(st.fov*PI/360), asp = (window.innerWidth || 16)/(window.innerHeight || 9);
  return [cl(50 + 50*(dx*rx + dz*rz)/(d*tn*asp), 10, 90), cl(50 - 50*(dx*ux + dy*uy + dz*uz)/(d*tn), 16, 84)];
}


function draw(api, st, f, A, B, o){
  var i, j, k, t, p, q;
  var HB = B.H || 1.6, HA = A.H || 1.84, hbY = HB*.95, faceA = HA*.9;
  for (i = 0; i < st.objs.length; i++) st.objs[i].visible = false;
  var cw = []; for (i = 0; i < st.crowd.length; i++){ p = st.crowd[i]; if (!p || !p.obj) continue; p.obj.visible = false; if (p.id !== B.id) cw.push(p); }
  var NC = cw.length, silOn = f >= C_SIL && f < C_TRA;
  for (i = 0; i < st.crowd.length; i++) sil(st, st.crowd[i], silOn);
  api.tint(null, 0); hideTool(A); hideTool(B);
  var roll = 0, zoom = 1, blur = 0, bar = 0, sv = 0, sh = 0;
  var V = st.v2, dmg = (o && o.dmg) || 400, name = (o && o.name) || '全社モテ期';

  /* ================= 音（通過した瞬間に 1 回） ================= */
  if (api.cross(0)) api.sfx('cutin');
  if (api.cross(2)) api.hit('star');
  if (api.cross(F_WINK)){ api.sfx('chime'); api.hit('star'); }
  if (api.cross(F_FLICK)){ api.sfx('heart_up'); api.hit('whiff'); }
  if (api.cross(F_PUF)){ api.sfx('bounce'); api.hit('lt'); }
  if (api.cross(F_PUF + 4)) api.sfx('doubt');
  if (api.cross(F_ARMS)){ api.sfx('perfect'); api.hit('md'); api.flash(1); }
  for (i = 0; i < IMP.length; i++) if (api.cross(IMP[i])){ api.hit(i < 3 ? 'lt' : 'md'); api.sfx('heart_tick'); }
  for (i = 0; i < 8; i++){ t = Math.round(IMP[5] + 3 + (F_999 - IMP[5] - 5)*(1 - Math.pow(1 - i/8, 1.5))); if (api.cross(t)){ api.sfx('heart_tick'); if (i % 3 === 0) api.hit('lt'); } }   // 豪雨：間隔が詰まっていく
  if (api.cross(F_999)){ api.hit('hv'); api.sfx('chime'); api.flash(2); }
  for (i = 0; i < 12; i++){ t = Math.round(C_SIL + 2 + 58*(1 - Math.pow(1 - i/12, 1.5))); if (api.cross(t)) api.sfx(i < 5 ? 'step' : 'step_heavy'); }                    // 地鳴り：だんだん速く、重く
  if (api.cross(C_TRA + 2)) api.sfx('gasp');
  for (j = 0; j < 9; j++) if (api.cross(passT(j))){ api.hit(j % 3 === 2 ? 'hv' : 'md'); api.sfx('step_heavy'); }
  if (api.cross(passT(8) + 8)) api.sfx('crowd_ushiro');
  if (api.cross(passT(8) + 16)) api.sfx('heart_up');
  // C_QUIET〜F_FIN は無音
  if (api.cross(F_FIN + 1)) api.hit('whiff');
  if (api.cross(F_HIT)){ api.hit('hv'); api.sfx('heart_up'); api.sfx('tarai'); }
  if (api.cross(F_REL)){ api.hit('hv'); api.sfx('explosion'); }
  if (api.cross(F_REL + 6)) api.sfx('whistle_fall');
  if (api.cross(F_THUD)){ api.hit('hv'); api.sfx('step_heavy'); }
  if (api.cross(F_STICK)){ api.hit('blade'); api.sfx('cursor'); }
  if (api.cross(C_HERO + 2)){ api.sfx('chime'); api.hit('star'); }
  if (api.cross(C_HERO + 6)){ api.hit('md'); api.sfx('confirm'); }

  /* ================= 共通の部品 ================= */
  function heartAt(m, x, y, z, s, rz, sx){ m.visible = true; m.position.set(x, y, z); face(api, m, rz || 0); m.scale.set(s*(sx || 1), s/(sx || 1), s); }
  /* ハートの雨：n 個、中心 cx、幅 W・奥行き D、高さ top から落ち続ける */
  function rain(n, cx, W, D, top, size, zc){
    for (var r = 0; r < Math.min(n, NH); r++){
      var P = 30 + hs(r, 1)*26, u = ((f + hs(r, 2)*P) % P)/P;
      heartAt(st.hearts[r], cx + (hs(r, 3) - .5)*W + Math.sin(f*.09 + r)*.07, top*(1 - u) + .05, (zc || 0) + (hs(r, 4) - .5)*D, size*(.65 + hs(r, 5)*.8), Math.sin(f*.2 + r*1.7)*.4);
    }
  }
  /* 相手を埋めるハートの山：m 個まで。jit は震え、fly は踏まれて飛び散ってからのフレーム数 */
  function pile(m, jit, fly){
    for (var r = 0; r < Math.min(m, NPILE); r++){
      var u = r/NPILE, a = r*2.4, rad = .78*Math.sqrt(1 - u*.85)*(.55 + hs(r, 6)*.5), x = BX + Math.cos(a)*rad, y = .12 + u*HB*.6, z = Math.sin(a)*rad*.7 + .12, s = .24 + hs(r, 7)*.1;
      if (jit){ x += (hs(f, r) - .5)*jit; y += (hs(f, r + 50) - .5)*jit; }
      if (fly > 0){ var tt = fly/60, vx = (hs(r, 8) - .35)*9, vy = 3 + hs(r, 9)*6; x += vx*tt; y = Math.max(.1, y + vy*tt - 14*tt*tt); z += (hs(r, 10) - .5)*5*tt; if (fly > 26) continue; }
      heartAt(st.pile[r], x, y, z, s, (hs(r, 11) - .5)*1.2 + (fly > 0 ? fly*.3*(r % 2 ? 1 : -1) : 0));
    }
  }
  function count(){ return f >= F_999 ? 999 : Math.max(1, Math.floor(1 + Math.pow(seg(f, C_STORM, F_999), 2.4)*998)); }
  /* 薔薇を手に持たせる（ポーズのあと）。戻り値は花の位置 */
  function roseInHand(F, dir, tilt, s){
    var r = st.rose; r.visible = true; r.scale.setScalar(s || 1);
    if (!handPos(st, F, nearSide(dir), V)) V.set(F.obj.position.x + dir*.35, 1.45, .2);
    r.rotation.set(0, 0, -dir*tilt); r.position.set(V.x + dir*Math.sin(tilt)*.2, V.y + Math.cos(tilt)*.2, V.z + .02);
    return r.position;
  }
  function petalsFall(n, cx, W, top, size){
    for (var r = 0; r < Math.min(n, NPET); r++){ var P = 70 + hs(r, 21)*50, u = ((f + hs(r, 22)*P) % P)/P, m = st.pet[r];
      m.visible = true; m.position.set(cx + (hs(r, 23) - .5)*W + Math.sin(f*.05 + r)*.25, top*(1 - u), (hs(r, 24) - .5)*2.2); m.rotation.set(f*.11 + r, f*.07 + r*2, f*.09); m.scale.set(size, size*.62, size); }
  }
  /* 走る社員／はしゃぐ社員 */
  function runner(P, x, y, z, dir, ph, ry){
    api.place(P, x, Math.max(.06, y + Math.abs(Math.sin(ph))*.07), dir, 1, z); api.pose(P, 'tackle'); runLegs(P, ph); if (ry != null) P.obj.rotation.y = ry; hideTool(P);
  }
  function cheer(P, jdx, x, z){
    var hop = Math.abs(Math.sin((f + jdx*7)*.42)), d = x < aNow ? 1 : -1;
    api.place(P, x, .06 + hop*.24, d, 1, z); api.pose(P, ['clapH', 'cuteH', 'wingH'][jdx % 3]); setFace(P, 'laugh'); hideTool(P);
    P.obj.scale.set(1 - (1 - hop)*.05, 1 + (1 - hop)*-.06 + hop*.04, 1);
    heartAt(st.fan[jdx], x + d*.1, (P.H || 1.6) + .32 + hop*.3 + Math.sin(f*.3 + jdx)*.04, z, .2 + hop*.05, Math.sin(f*.25 + jdx)*.3);
  }
  var aNow = AX;   // まほろの今の x（cheer が向きを決めるのに使う）

  /* ================= カットごと ================= */
  var k2, g0;
  if (f < C_TSU){
    /* --- 1 カットイン：薔薇を持った顔のアップ。じわっと寄って、ウインク「無理しなくていいよ」 --- */
    put(api, A, AX, 0, 1); A.obj.rotation.y = .34; api.pose(A, 'roseW'); setFace(A, f < F_WINK ? 'normal' : 'wink'); B.obj.visible = false;
    var rp = roseInHand(A, 1, .25, .7);
    var zz = lerp(1.24, .95, outC(seg(f, 0, C_TSU)));
    cam(api, st, AX + .36*zz, faceA + .02, 1.85*zz, AX + .05, faceA - .06, 0, 24);
    backdrop(api, st, 1.1, '#ff5d9e', '#ffffff', f*.008, .8);
    k = punch(f, 2, 12); if (k > 0){ g0 = st.glint; g0.visible = true; g0.position.set(rp.x + .05, rp.y + .05, rp.z + .12); face(api, g0, f*.25); g0.scale.setScalar(.1*Math.sin(Math.min(1, (1 - k)*2.2)*PI*.5)*(.4 + k*.6)); }
    k = punch(f, F_WINK, 14); if (k > 0){ g0 = st.glint2; g0.visible = true; g0.position.set(AX + .2, faceA + .07, .32); face(api, g0, f*.25); g0.scale.setScalar(.1*Math.sin(Math.min(1, (1 - k)*2.2)*PI*.5)*(.4 + k*.6)); }
    if (f >= 6) api.ui('m_line', '無理しなくていいよ', 'big', 50, 79, { color:'#ffffff', rot:-3, scale:1 + punch(f, 6, 6)*.4 });
    if (f < 3) api.tint('#000000', 1 - f/3);
    roll = -2; bar = 1;
  }
  else if (f < C_SKY){
    /* --- 2 つかみ：薔薇をひと振り → ハートが 1 個、相手の頭に「ぽふ」。横の引きから、ハートを追って相手へゆっくり寄る --- */
    var flick = f >= F_FLICK, puf = f >= F_PUF;
    put(api, A, AX, 0, 1); api.pose(A, !flick ? 'roseW' : !puf ? 'roseH' : 'guard');
    if (!puf) roseInHand(A, 1, flick ? 1.25 : .25);
    put(api, B, BX, 0, -1); api.pose(B, 'guard');
    // ハート：振った先から生まれ、ふわふわ飛んで頭に乗る
    var ht = seg(f, F_FLICK, F_PUF), hx = lerp(AX + .85, BX, ht), hy = lerp(1.5, hbY + .14, ht) + Math.sin(ht*PI)*.32 + Math.sin(f*.33)*.04*(1 - ht), hsz = .24*back(seg(f, F_FLICK, F_FLICK + 6));
    var land = punch(f, F_PUF, 7);
    if (puf){ hy = hbY + .14 + Math.sin(seg(f, F_PUF, F_PUF + 12)*PI)*.1; B.obj.scale.set(1 + land*.05, 1 - land*.08, 1 + land*.05); }
    if (f >= F_PUF + 4){ setFace(B, 'surprise'); try { B.J.head.rotation.z += .3*outC(seg(f, F_PUF + 4, F_PUF + 11)); } catch (e){} }
    k = ease(seg(f, F_FLICK, F_PUF + 14)); sv = decay(f, F_PUF, 6, .025);
    cam(api, st, lerp(-.2, BX - .75, k), lerp(1.05, hbY + .05, k), lerp(6.7, 3.1, k), lerp(0, BX - .15, k), lerp(1.15, hbY - .25, k), 0, 28, sv);
    if (flick) heartAt(st.hero, hx, hy, .02, hsz, Math.sin(f*.28)*.22, 1 + land*.35);
    if (puf && f < F_PUF + TXT){ q = scr(st, BX - .6, hbY + .3, 0); api.ui('m_pof', 'ぽふ', 'mid', q[0], q[1], { color:'#ffd1e3', rot:-8, scale:1.35 + punch(f, F_PUF, 5)*.6 }); }
    if (f >= F_PUF + 4){ q = scr(st, BX + .55, hbY + .28, 0); api.ui('m_q', '？', 'cue', q[0], q[1], { color:'#ffffff', rot:12, scale:back(seg(f, F_PUF + 4, F_PUF + 11))*1.2 }); }
    bar = 1;
  }
  else if (f < C_STORM){
    /* --- 3 1段目の頭：足元からのあおり。両手を上げると、空がピンクに染まる --- */
    var up = f >= F_ARMS;
    put(api, A, AX, 0, 1);
    if (!up){ api.pose(A, 'kitaW'); k = seg(f, C_SKY, F_ARMS); A.obj.scale.set(1 + k*.06, 1 - k*.08, 1 + k*.06); }
    else { api.pose(A, 'kitaH'); k = back(seg(f, F_ARMS, F_ARMS + 6)); A.obj.scale.set(1.08 - k*.08, .86 + k*.14, 1); }
    B.obj.visible = false;
    k = ease(seg(f, C_SKY, C_STORM));
    cam(api, st, AX + 1.25 - k*.2, .14, 2.75 - k*.35, AX + .1, 1.45 + k*.15, 0, 46, up ? decay(f, F_ARMS, 8, .05) : 0);
    backdrop(api, st, 9, f < F_ARMS + 20 ? '#f7c6a2' : '#ff86b8');
    if (up && f < F_ARMS + 20) discAt(api, st, st.disc, 8.7, outC(seg(f, F_ARMS, F_ARMS + 20))*30 + .01, -1.2, 2.2, '#ff86b8');
    if (up) rain(Math.floor(seg(f, F_ARMS + 4, C_STORM)*30), AX + .3, 5, 1.6, 7, .3, -1.0);   // 雨はまほろの奥だけ（手前の大きいハートで本人を隠さない）
    if (up) api.ui('m_mote', '— 全社モテ期 —', 'mid', 60, 22, { color:'#ffffff', scale:1.2 + punch(f, F_ARMS, 6)*.6 });
    roll = 3; bar = 1;
  }
  else if (f < C_SIL){
    /* --- 4 1段目：ハートの豪雨。相手の斜め上から、正面の引きへゆっくり下りる。頭にポコポコ → 埋まる → ♥×999 で止め --- */
    var held = f >= F_999, cnt = count(), lastI = -1; for (i = 0; i < IMP.length; i++) if (f >= IMP[i]) lastI = i;
    put(api, A, AX, 0, 1); api.pose(A, held ? 'bijoH' : 'kitaH');
    // 相手：当たるたびに 1 フレームでのけぞる → だんだん埋まる
    put(api, B, BX, 0, -1);
    if (lastI < 0){ api.pose(B, 'guard'); setFace(B, 'surprise'); }
    else if (f < IMP[IMP.length - 1] + 6){ api.pose(B, lastI % 2 ? 'hitL' : 'hitH'); q = punch(f, IMP[lastI], 5); B.obj.scale.set(1 + q*.08, 1 - q*.12, 1 + q*.08); B.obj.position.x += decay(f, IMP[lastI], 5, .05); }
    else if (!held){ api.pose(B, ((f/8) | 0) % 2 ? 'hitL' : 'hitH'); B.obj.position.x += ((f % 2) ? .015 : -.015); }
    else { api.pose(B, 'hitL'); setFace(B, 'sad'); }
    pile(Math.floor(seg(f, IMP[2], F_999 - 4)*NPILE), held ? 0 : .012, 0);
    k = ease(seg(f, C_STORM, F_999 - 6));
    sv = held ? decay(f, F_999, 8, .09) : lastI >= 0 ? decay(f, IMP[lastI], 5, .03 + lastI*.006) : 0;
    cam(api, st, lerp(BX + .5, .1, k), lerp(4.4, 1.5, k), lerp(4.0, 7.3, k) - (held ? .3 : 0), lerp(BX - .1, .25, k), lerp(.95, 1.3, k), 0, lerp(34, 30, k), sv);
    backdrop(api, st, 12, '#ff86b8');
    rain(held ? 14 : Math.floor(lerp(26, NH, k)), lerp(BX, 0, k), lerp(4, 9, k), 3.2, 6.5, held ? .3 : .34);
    for (i = 0; i < IMP.length; i++){ t = f - IMP[i]; if (t < -14 || t > 12) continue;
      if (t < 0) heartAt(st.imp[i], BX + (hs(i, 31) - .5)*.12, hbY + .12 + (-t)*.32, .05, .34, i*.7);
      else { var bt = t/12, sd = i % 2 ? 1 : -1; heartAt(st.imp[i], BX + sd*bt*1.1, hbY + .12 + Math.sin(bt*PI)*.6 - bt*.3, .05 + bt*.5, .34, i*.7 + sd*t*.4, 1 + punch(f, IMP[i], 3)*.5); } }
    if (held){ api.ui('m_cnt', '♥×999', 'big', 70, 24, { color:'#ffffff', rot:5, scale:1.7 + punch(f, F_999, 6)*1.0 }); if (f < F_999 + 2) api.tint('#ffffff', .5); else if (f < F_999 + 4) api.tint('#5a1230', .35); zoom = 1 + punch(f, F_999, 5)*.1; }
    else api.ui('m_cnt', '♥×' + cnt, 'big', 70, 24, { color:'#ff5d9e', rot:5, scale:1.1 + seg(f, C_STORM, F_999)*.5 + (lastI >= 0 ? punch(f, IMP[lastI], 5)*.3 : 0) });
    bar = 1;
  }
  else if (f < C_TRA){
    /* --- 5 2段目の頭：望遠。夕日を背に、横一列のシルエットが走ってくる --- */
    A.obj.visible = false; B.obj.visible = false;
    k = seg(f, C_SIL, C_TRA); sv = Math.sin(f*1.1)*(.008 + k*.014);
    var Y0 = 300;
    cam(api, st, -5, Y0 + .62, 0, 14, Y0 + 1.15, 0, lerp(11.5, 9.5, k), sv);
    backdrop(api, st, 26, '#ff8a5c');
    discAt(api, st, st.halo, 25.6, 6.2, 0, 1.5, '#ffd9a0'); discAt(api, st, st.disc, 25.5, 4.2, 0, 1.5, '#fff3d6');
    st.floor.visible = true; st.floor.position.y = Y0; st.floor.material.color.set('#1c0a16');
    for (j = 0; j < NC; j++){ var zl = (j - (NC - 1)/2)*.66, xr = 14.5 + hs(j, 41)*1.8 - (f - C_SIL)*.07, ph = f*.5 + j*1.9;
      runner(cw[j], xr, Y0, zl, -1, ph, -PI/2 + (hs(j, 42) - .5)*.2);
      if (j < st.dust.length){ var dm = st.dust[j], du = ((f + j*4) % 12)/12; dm.visible = true; dm.position.set(xr + .4 + du*.6, Y0 + .12 + du*.25, zl); dm.scale.setScalar(.14 + du*.2); } }
    api.ui('m_dodo', f < C_SIL + 14 ? 'ドドド…' : 'ドドドドド', 'cue', 50, 80, { color:'#ffffff', size:26 + k*22, rot:Math.sin(f*.8)*1.5 });
    bar = 1;
  }
  else if (f < C_QUIET){
    /* --- 6 2段目：相手「えっ」→ 踏まれる → まほろを囲む。1 本の送り（相手から左へ送りながら上がる）。走る人はカメラから 4m 以上離す --- */
    var flat = f >= F_FLAT, lastP = -1, endP = passT(NC - 1); for (j = 0; j < NC; j++) if (f >= passT(j)) lastP = j;
    put(api, A, AX, 0, 1); api.pose(A, 'bijoH');
    // 相手：1 フレームでぺちゃんこ。踏まれるたびに潰れて跳ねる
    if (!flat){ put(api, B, BX, 0, 1); api.pose(B, 'block'); setFace(B, 'surprise'); pile(NPILE, .02, 0); }
    else { q = punch(f, passT(lastP), 6); put(api, B, BX, 0, -1); api.pose(B, 'down'); B.obj.position.y += f < endP + 8 ? q*.07 : 0; B.obj.scale.set(1 + q*.12, 1 - q*.3, 1 + q*.12); pile(NPILE, 0, f - F_FLAT + 1);
      if (f >= endP + 8) B.obj.position.x += (f % 12 < 2 ? .012 : 0); }
    // 足跡：踏まれた数だけ増える
    for (j = 0; j <= Math.min(lastP, st.foot.length - 1); j++){ var fm = st.foot[j]; fm.visible = true; fm.position.set(BX + (hs(j, 51) - .5)*1.25, .3, .02 + (hs(j, 52) - .5)*.3); fm.rotation.set(-PI/2, 0, PI/2 + (hs(j, 53) - .5)*.9); fm.scale.setScalar(1.25 + punch(f, passT(j), 4)*.6); }
    // 社員：走ってきて、まほろの周りの持ち場へ
    for (j = 0; j < NC; j++){ var sx = AX + SLOT_X[j], sz = SLOT_Z[j], rx = BX + RUN_X0 + j*.7 - (f - C_TRA)*RUN_V;
      if (rx > sx){ var near = Math.max(0, .34 - Math.abs(rx - BX)*.5), kz = seg(rx, BX, sx); runner(cw[j], rx, flat || rx > BX ? near : 0, lerp(sz*.45, sz, kz), -1, f*.5 + j*2.1); }
      else cheer(cw[j], j, sx, sz); }
    for (i = 0; i < 6; i++){ var dm3 = st.dust[i], du3 = ((f + i*5) % 12)/12; if (f > endP + 10) break; dm3.visible = true; dm3.position.set(BX + (hs(i, 54) - .5)*1.6 - du3*.3, .1 + du3*.35, .3 + (i % 3)*.2); dm3.scale.setScalar((.1 + du3*.2)*(flat ? 1 : .4)); }
    k = ease(seg(f, F_FLAT - 2, C_QUIET - 6)); sv = lastP >= 0 ? decay(f, passT(lastP), 5, .04) : 0;
    cam(api, st, lerp(BX + .7, 1.2, k), lerp(1.0, 3.4, k), lerp(5.2, 5.6, k), lerp(BX + .5, -1.0, k), lerp(.9, 1.1, k), 0, lerp(30, 36, k), sv);   // 終わりは高めの正面寄り：囲まれたまほろの頭が人垣の上に出る
    backdrop(api, st, 12, '#ff86b8'); rain(14, 0, 9, 3, 6.5, .28);
    if (f >= C_TRA + 2 && f < C_TRA + 2 + TXT){ q = scr(st, BX - .7, hbY + .25, 0); api.ui('m_e', 'えっ', 'cue', q[0], q[1], { color:'#ffffff', rot:-8, scale:1 + punch(f, C_TRA + 2, 5)*.8 }); }
    if (flat && f < F_FLAT + TXT){ q = scr(st, BX + .2, 1.25, 0); api.ui('m_mugyu', lastP < 3 ? 'むぎゅ' : lastP < 6 ? 'むぎゅ ぐえ' : 'むぎゅ ぐえ ふぎゃ', 'cue', q[0], q[1], { color:'#ffffff', rot:-6, scale:.8 + punch(f, passT(lastP), 5)*.4 }); }
    if (f >= C_QUIET - TXT) api.ui('m_san', 'まほろさ〜ん♡ 決裁して♡', 'line', 40, 20, { scale:1.3 });
    bar = 1;
  }
  else if (f < F_FIN){
    /* --- 7 無音の溜め：暗転、スポット。背後に、いつの間にかまほろ --- */
    k = seg(f, C_QUIET, F_FIN);
    put(api, B, BX, 0, -1); api.pose(B, f < C_QUIET + 5 ? 'down' : f < C_QUIET + 10 ? 'getup' : 'hitL'); setFace(B, f >= F_BEHIND + 4 ? 'surprise' : 'sad');
    if (f >= C_QUIET + 10) B.obj.position.x += Math.sin(f*.3)*.012;                              // ふらふら
    if (f >= F_BEHIND){ var slide = outC(seg(f, F_BEHIND, F_BEHIND + 6)); put(api, A, lerp(BX + 1.9, AX2, slide), 0, -1, 1, -.18); api.pose(A, 'bijoW'); setFace(A, 'wink'); aNow = AX2; }
    else A.obj.visible = false;
    cam(api, st, BX - 1.75 + k*.2, 1.12, 3.3 - k*.55, BX + .3, 1.12, 0, 30);
    darkSet(st, '#0d0612', '#120a16');
    st.pool.visible = true; st.pool.position.set(BX + .25, .03, 0); st.pool.scale.setScalar(1.45);
    st.cone.visible = true; st.cone.position.set(BX + .25, 3.5, 0); st.cone.scale.set(1.45, 7, 1.45);
    st.shadow[0].visible = true; st.shadow[0].position.set(BX, .04, 0); if (f >= F_BEHIND){ st.shadow[1].visible = true; st.shadow[1].position.set(A.obj.position.x, .04, -.18); }
    if (f >= F_BEHIND){ api.ui('m_boku', '僕がやっとくから〜', 'line', 64, 22, { scale:1.35 }); api.ui('m_bq', '!?', 'mid', 36, 30, { color:'#ffffff', rot:-10, scale:back(seg(f, F_BEHIND, F_BEHIND + 7)) }); }
    if (f < C_QUIET + 2) api.tint('#000000', 1 - (f - C_QUIET)*.5);
    bar = 1;
  }
  else if (f < C_HERO){
    /* --- 8・9 決め：薔薇を一輪、頭にそっと置く → 止め 20F → ハート形の爆発 → 相手が落ちてきて、背中に薔薇がプスッ --- */
    var pre = f < F_HIT, stop = !pre && f < F_REL, wide = f >= C_EXP, kS = seg(f, F_HIT, F_REL), tRel = Math.max(0, (f - F_REL)/60); aNow = AX2;
    var EX = BX, EY = hbY - .25, LX = .55, fallF = F_THUD - 10, thud = f >= F_THUD, stick = f >= F_STICK;
    // カメラ：8 は相手の斜め前から 1 本（置くあいだ、じわっと寄る。止めの頭でズームの一撃）／9 は引きの絵から、落ちてくる所へ下りて寄る
    sv = stop ? decay(f, F_HIT, 20, .16) : 0; sh = f >= F_REL ? decay(f, F_REL, 22, .2) : 0;
    if (!wide){ k2 = ease(seg(f, F_FIN, F_HIT)); cam(api, st, BX - 1.3 + k2*.1, 1.2, 3.5 - k2*.4, BX + .2, 1.15, 0, 32, sv, sh*.4); if (stop){ zoom = 1 + punch(f, F_HIT, 6)*.22; roll = -3; } bar = 1; }
    else { k2 = ease(seg(f, F_REL + 22, F_THUD + 4)); sv = decay(f, F_THUD, 10, .1) + decay(f, F_STICK, 4, .03);
      cam(api, st, lerp(.2, LX - .3, k2), lerp(1.9, .45, k2), lerp(9.4, 4.4, k2), lerp(.9, LX + .25, k2), lerp(3.0, .65, k2), 0, lerp(33, 34, k2), sv, sh); }
    // まほろ：与えた側は小さく震える
    put(api, A, AX2, 0, -1, 1, wide ? -.5 : -.18); k = ease(seg(f, F_FIN, F_HIT - 1));
    if (pre) api.pose(A, 'roseW', 'roseH', k); else api.pose(A, stop ? 'roseH' : f < fallF ? 'bijoH' : 'guard');
    setFace(A, 'wink');
    if (stop && f < F_HIT + 4) A.obj.position.x += ((f % 2) ? .012 : -.012);
    // 相手：止めの間は大きく震える（大→小）。解放で空へ → 落ちてくる
    var amp = stop ? lerp(.17, .04, kS) : 0, bsx = stop ? ((f % 2) ? 1 : -1)*amp : 0, bsy = stop ? (hs(f, 3) - .5)*amp*.6 : 0;
    if (f < F_REL){ put(api, B, BX + bsx, bsy, -1); api.pose(B, pre ? 'hitL' : 'hitH'); setFace(B, 'surprise'); }
    else if (f < fallF){ put(api, B, BX - tRel*3.2, .3 + tRel*30, -1); api.pose(B, 'hitH'); setFace(B, 'surprise'); B.obj.rotation.z = (f - F_REL)*.7; B.obj.visible = f < F_REL + 22; }
    else if (!thud){ put(api, B, LX, lerp(11, .2, inQ(seg(f, fallF, F_THUD))), -1, 1, .5); api.pose(B, 'hitH'); B.obj.rotation.z = (f - fallF)*.6; }
    else { q = punch(f, F_THUD, 7); put(api, B, LX, 0, -1, 1, .5); api.pose(B, 'down'); B.obj.position.y += Math.sin(seg(f, F_THUD, F_THUD + 10)*PI)*.12; B.obj.scale.set(1 + q*.18, 1 - q*.4, 1 + q*.18); }
    // 薔薇：手 → 頭の上 → 真上へ → 落ちてきて背中に刺さる
    var rs = st.rose;
    if (pre){ var hp = roseInHand(A, -1, lerp(.3, 1.25, k), .8); rs.position.set(lerp(hp.x, BX + .06, k), lerp(hp.y, hbY + .1, k*k), lerp(hp.z, .04, k)); }
    else if (stop){ rs.visible = true; rs.scale.setScalar(.8); rs.position.set(BX + .06 + bsx, hbY + .1 + bsy, .04); rs.rotation.set(0, 0, 1.25); }
    else if (f < F_THUD - 2){ rs.visible = f < F_REL + 20; rs.scale.setScalar(.8); rs.position.set(BX + .3, hbY + .2 + tRel*22, .04); rs.rotation.set(0, 0, 1.25 + (f - F_REL)*.5); }
    else { rs.visible = true; rs.scale.setScalar(1.25);
      if (!stick){ rs.position.set(LX - .12, lerp(7.5, .68, inQ(seg(f, F_THUD - 2, F_STICK))), .5); rs.rotation.set(0, 0, .1); }
      else { rs.position.set(LX - .12, .68 - punch(f, F_STICK, 3)*.04, .5); rs.rotation.set(0, 0, .1 + Math.sin((f - F_STICK)*1.3)*.35*(1 - seg(f, F_STICK, F_STICK + 12))); } }
    // 背景と光
    if (pre){
      darkSet(st, '#0d0612', '#120a16'); st.cone.visible = true; st.cone.position.set(BX + .25, 3.5, 0); st.cone.scale.set(1.45, 7, 1.45);
      for (i = 0; i < 3; i++){ var pm2 = st.pet[i]; pm2.visible = true; pm2.position.set(BX - .3 + i*.32, hbY + .55 - ((f - F_FIN + i*9) % 30)*.012, .25); pm2.rotation.set(f*.07 + i, f*.05, i); pm2.scale.set(.05, .032, .05); }
    }
    else if (stop){
      // ハート形：止めの間にふくらむ
      var hx1 = st.hx; hx1.visible = true; hx1.position.set(EX, EY + .15, -.45); face(api, hx1); hx1.scale.setScalar(lerp(.7, 1.75, outC(kS)) + (f % 2)*.07);
      var br = st.burst; br.visible = true; br.position.set(EX, EY + .15, -.6); face(api, br, f*.08); br.scale.setScalar(lerp(1.6, 3.2, outC(kS)) + (f % 2)*.12);
      backdrop(api, st, 1.15, f < F_HIT + 8 ? ['#ffffff', '#2a0a1c', '#ffffff', '#ff2f7e'][((f - F_HIT) >> 1) % 4] : '#ff2f7e', f < F_HIT + 8 ? null : '#ffffff', f*.02, .5);
    }
    else {
      // 閃光 → ハートの輪郭に沿って爆炎（煙は下の共通のところ）
      backdrop(api, st, 14, '#ff86b8');
      t = seg(f, F_REL, F_REL + 10); if (t < 1){ var hx2 = st.hx; hx2.visible = true; hx2.position.set(EX, EY + .3, -.7); face(api, hx2); hx2.scale.setScalar(lerp(1.9, 5.2, outC(t))); for (i = 0; i < 4; i++) hx2.userData.parts[i].material.opacity = 1 - t*t; }
      var fl = st.flash, tf = seg(f, F_REL, F_REL + 5); if (tf < 1){ fl.visible = true; fl.position.set(EX, EY + .2, .3); fl.scale.setScalar(lerp(.9, 2.8, outC(tf))*(1 - tf*tf*.6)); }
      for (i = 0; i < st.fire.length; i++){ var fi = st.fire[i], t3 = seg(f, F_REL + 1 + (i % 3), F_REL + 26 + (i % 3)*2); if (t3 <= 0 || t3 >= 1) continue;
        var hp3 = heartPt(i/st.fire.length*PI*2 + .2), R3 = outC(t3)*2.9; fi.visible = true; fi.position.set(EX + hp3[0]*R3, EY + .4 + hp3[1]*R3 + t3*.3, -.3 + (i % 3)*.25);
        fi.scale.setScalar((.26 + hs(i, 2)*.24)*Math.sin(Math.min(1, t3*1.3)*PI*.5)*(1 - inQ(seg(t3, .55, 1)))); }
      if (f >= fallF - 6) rain(10, 0, 9, 3, 6.5, .26);
      if (thud) for (i = 0; i < 6; i++){ var d6 = st.dust[i], t6 = seg(f, F_THUD, F_THUD + 16); if (t6 >= 1) break; d6.visible = true; d6.position.set(LX + (i - 2.5)*.36*(1 + t6), .12 + t6*.2 + (i % 2)*.1, .7); d6.scale.setScalar(.22*Math.sin(t6*PI)); }
    }
    if (!pre && f < F_HIT + 8) api.tint(['#ffffff', '#2a0a1c', '#ffffff', '#ff2f7e'][((f - F_HIT) >> 1) % 4], .5);
    else if (f >= F_REL && f < F_REL + 4) api.tint((f - F_REL) < 2 ? '#ffffff' : '#2a0a1c', .5);
    // 文字
    if (pre && f >= F_FIN + 2) api.ui('m_so', 'そっ…', 'mid', 26, 30, { color:'#ffd1e3', alpha:seg(f, F_FIN + 2, F_FIN + 6) });
    if (stop) api.ui('m_kyun', 'キュン', 'big', 22, 24, { color:'#ffffff', rot:-10 + ((f % 2) ? 2 : -2), scale:1.2 + punch(f, F_HIT, 5)*.8 });
    if (thud && f < F_THUD + TXT){ q = scr(st, LX - 1.05, .8, .5); api.ui('m_beta', 'べちゃ', 'cue', q[0], q[1], { color:'#ffffff', rot:-8, scale:1 + punch(f, F_THUD, 5)*.8 }); }
    if (stick){ q = scr(st, LX + .6, 1.15, .5); api.ui('m_pusu', 'プスッ', 'mid', q[0], q[1], { color:'#ffd1e3', rot:8, scale:1 + punch(f, F_STICK, 4)*.7 }); }
  }
  if (f >= F_REL && f < C_HERO){
    /* ハート形の煙：爆発のあと空に残り、ゆっくり上がって薄れる */
    var EXs = BX, EYs = hbY + .15;
    for (i = 0; i < st.smoke.length; i++){ var sm = st.smoke[i], t4 = seg(f, F_REL + 8 + (i % 4)*2, LEN + 30); if (t4 <= 0) continue;
      var hp4 = heartPt(i/st.smoke.length*PI*2), R4 = 2.9 + outC(seg(t4, 0, .25))*.5; sm.visible = true; sm.position.set(EXs + hp4[0]*R4, EYs + hp4[1]*R4 + t4*3.2, -.9 + (i % 3)*.2);
      sm.scale.setScalar((.42 + hs(i, 4)*.3)*outC(seg(t4, 0, .12))*(1 - seg(t4, .2, .75)*.75)); }
    // 花びら：爆発から四方へ
    if (f < F_REL + 44) for (i = 0; i < NPET; i++){ var pt = (f - F_REL)/60, pa = hs(i, 61)*PI*2, ps = 3 + hs(i, 62)*6, pmx = st.pet[i]; pmx.visible = true;
      pmx.position.set(EXs + Math.cos(pa)*ps*pt, Math.max(.05, EYs + Math.sin(pa)*ps*pt + 2*pt - 6*pt*pt), (hs(i, 63) - .5)*3*pt); pmx.rotation.set(f*.3 + i, f*.2, f*.25 + i); pmx.scale.set(.11, .07, .11); }
    /* 社員は、暗転のあいだもずっとまほろの持ち場の周り（決めのあと、引きの絵に入る） */
    for (j = 0; j < NC; j++) cheer(cw[j], j, AX + SLOT_X[j]*.9 - .6, SLOT_Z[j] - .3);
  }
  if (f >= C_HERO){
    /* --- 10 決めポーズ：あおり、花びら、技名 --- */
    k = seg(f, C_HERO, LEN); var HXX = 0;
    put(api, A, HXX, 0, 1); A.obj.rotation.y = .3; api.pose(A, 'win'); setFace(A, 'wink'); B.obj.visible = false;
    var zz2 = lerp(1.3, 1, outC(seg(f, C_HERO, C_HERO + 5)));
    cam(api, st, HXX + 1.25 - k*.35, .5, (3.5 - k*.2)*zz2, HXX + .62, 1.22, 0, 30);
    backdrop(api, st, 1.25, '#ff5d9e', '#ffffff', f*.008, .7);
    var hb = st.hx2; hb.visible = true; hb.position.set(HXX + .05, 1.45, -.8); face(api, hb); hb.scale.setScalar(1.9*back(seg(f, C_HERO, C_HERO + 8)) + Math.sin(f*.2)*.04);
    petalsFall(NPET, HXX + .3, 5, 3.6, .09);
    t = punch(f, C_HERO + 2, 16); if (t > 0){ var g2 = st.glint2; g2.visible = true; g2.position.set(HXX + .14, faceA + .02, .35); face(api, g2, f*.25); g2.scale.setScalar(.2*Math.sin(Math.min(1, (1 - t)*2.2)*PI*.5)*(.4 + t*.6)); }
    if (f >= C_HERO + 2) api.ui('m_nya', 'んゃゅょっ゛ー♡', 'cue', 66, 15, { color:'#ffffff', rot:4, scale:1 + punch(f, C_HERO + 2, 6)*.7 });
    if (f >= C_HERO + 6) api.ui('m_dmg', name + ' -' + dmg, 'big', 66, 82, { color:'#ffffff', rot:-3, scale:1.1 + punch(f, C_HERO + 6, 6)*.6 });
    if (f < C_HERO + 2) api.tint('#ffffff', .45);
    roll = -2;
  }

  // 人形の小物は毎回しまう。カメラの傾き・ズーム・ぼかし・黒帯をまとめて反映
  screenFx(st, roll, zoom, blur, bar);
}

function clear(api, st){
  for (var i = 0; i < st.objs.length; i++) st.objs[i].visible = false;
  for (i = 0; i < st.crowd.length; i++){ var p = st.crowd[i]; if (p && p.obj){ sil(st, p, false); p.obj.visible = false; p.obj.scale.set(1, 1, 1); p.obj.rotation.set(0, 0, 0); } }
  screenFx(st, 0, 1, 0, 0);
  api.tint(null, 0);
}

(window.FIGHT_CINE = window.FIGHT_CINE || {}).mahoro = {
  name: '全社モテ期',
  len: LEN,                      // 9.97 秒
  shortLen: 40 + LEN - F_FIN,    // カットイン 40F ＋ 決め 178F
  finishF: F_FIN,                // 420：薔薇を置くところから
  build: build, draw: draw, clear: clear
};
})();
