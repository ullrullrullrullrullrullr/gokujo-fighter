/* まほろの3本技「全社モテ期」（SUPER-CONTRACT.md の形で登録する）
 *
 * カット割り（60fps、全 580F = 9.67 秒、22 カット）
 *  ── カットイン ──
 *   0〜 12  暗転からスポット。薔薇の超アップ → 顔へティルトアップ
 *  12〜 40  顔のアップ、ウインク「無理しなくていいよ」。ピンクの集中線、ダッチ、じわ寄り
 *  ── つかみ ──
 *  40〜 64  引きの横（ローからクレーンアップ）。薔薇をひと振り、ハートが 1 個ふわっ
 *  64〜 88  ハート越しに相手へ寄っていく（フォロー）
 *  88〜112  相手の顔アップ。頭に「ぽふ」。きょとん「？」
 *  ── 1段目：ハートの豪雨 ──
 * 112〜134  足元からのあおり。両手を上げると、空がピンクに染まる（ワイプ）
 * 134〜164  真上からのクレーン。相手の頭にポコポコ当たる「♥×2…」
 * 164〜194  まほろの背中越し、回り込みながら上がる。豪雨、相手が埋まっていく
 * 194〜236  正面の引き。カウンター暴走 → 226「♥×999」で止め
 *  ── 2段目：全社員が殺到 ──
 * 236〜256  ハートに埋まった相手の顔。地鳴りに気づいて振り向く
 * 256〜282  望遠。夕日を背に、横一列のシルエットが走ってくる
 * 282〜306  地面すれすれの広角あおり。足がカメラをまたいでいく
 * 306〜318  ウィップパン → 相手に急ズーム「えっ」。影が落ちる
 * 318〜352  横の移動撮影。相手が次々に踏まれる。みんなまほろの周りへ
 * 352〜376  まほろを囲んでぴょんぴょん。回り込みながらクレーンアップ。手前にぺちゃんこの相手
 *  ── 無音の溜め ──
 * 376〜412  暗転、スポット。起き上がった相手の背後に、いつの間にかまほろ「僕がやっとくから〜」
 *  ── 決め（短縮版・飛ばしはここから） ──
 * 412〜430  手元の超アップ。薔薇を一輪、頭にそっと置く（スロー）
 * 430〜450  止め 20F。ズームの一撃、ハート形にふくらんで止まる。相手が大きく震える。明暗のフラッシュ、縦揺れ
 * 450〜486  ハート形の爆発（閃光 → 爆炎 → 煙）。相手は空へ、花びら。横揺れ、カメラは引いて上へ
 * 486〜520  地面すれすれ。相手が落ちてきて、背中に薔薇がプスッ
 * 520〜580  まほろのあおり。花びらの中で決めポーズ「んゃゅょっ゛ー♡」「全社モテ期 -400」
 *
 * 桜井流：構え・食らいは 1 フレームで切り替える（補間しない）／決めの止め 20F、受けた側を大きく・与えた側を小さく、大→小へ収束／
 *   揺れは止めで縦、解放で横（型を変える）／フラッシュは明暗交互／爆発は閃光→爆炎→煙→収束／
 *   ハートや光は暗い縁つきのベタ絵（明るい背景でも見える）／爆発は人の後ろに置いて人を隠さない／
 *   音はアタック重視、ハートの音は段が上がるほど間隔を詰める。溜めは完全な無音。
 * draw は f だけから絶対値で決める（足し込まない）。ばらつきは hs(a, b)。カメラの傾き・ズームの一撃・黒帯は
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
var C_FACE = 12, C_TSU = 40, C_FOL = 64, C_PUF = 88, C_SKY = 112, C_TOP = 134, C_ORB = 164, C_STORM = 194, F_999 = 226,
    C_RUM = 236, C_SIL = 256, C_LOW = 282, C_COW = 306, C_TRA = 318, C_SUR = 352, C_QUIET = 376,
    F_FIN = 412, F_HIT = 430, F_REL = 450, C_LAND = 486, C_HERO = 520, LEN = 580;
var F_FLICK = 48, F_PUF = 92, F_ARMS = 118, F_TURN = 246, F_FLAT = 324, F_BEHIND = 396, F_THUD = 496, F_STICK = 508;
var IMP = [138, 145, 151, 156, 160, 163];                       // 真上のカットで頭に当たる瞬間
var NH = 64, NPILE = 40, NPET = 36;
var AX = -1.5, BX = 1.5, AX2 = BX + .62;                        // 決めのとき、まほろは相手のすぐ後ろ
var SLOT_X = [.85, 1.35, -.85, 1.0, -1.3, 1.75, -.95, 2.2, -1.7], SLOT_Z = [.55, -.45, .6, -.9, -.5, .35, -1.0, -.3, .9];
function passT(j){ return Math.round(C_TRA + (2.2 + j*.7)/.34); }           // 横のカットで j 番目が相手を踏む瞬間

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
  st.cone = reg(new T.Mesh(new T.ConeGeometry(1, 1, 28, 1, true), basic('#fff0c8', { transparent:true, opacity:.13, depthWrite:false })));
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

function draw(api, st, f, A, B, o){
  var i, j, k, t, p, q;
  var HB = B.H || 1.6, HA = A.H || 1.84, hbY = HB*.95, faceA = HA*.9;
  for (i = 0; i < st.objs.length; i++) st.objs[i].visible = false;
  var cw = []; for (i = 0; i < st.crowd.length; i++){ p = st.crowd[i]; if (!p || !p.obj) continue; p.obj.visible = false; if (p.id !== B.id) cw.push(p); }
  var NC = cw.length, silOn = f >= C_SIL && f < C_LOW;
  for (i = 0; i < st.crowd.length; i++) sil(st, st.crowd[i], silOn);
  api.tint(null, 0); hideTool(A); hideTool(B);
  var roll = 0, zoom = 1, blur = 0, bar = 0, sv = 0, sh = 0;
  var V = st.v2, dmg = (o && o.dmg) || 400, name = (o && o.name) || '全社モテ期';

  /* ================= 音（通過した瞬間に 1 回） ================= */
  if (api.cross(0)) api.sfx('cutin');
  if (api.cross(4)) api.hit('star');
  if (api.cross(C_FACE)) api.hit('md');
  if (api.cross(20)){ api.sfx('chime'); api.hit('star'); }
  if (api.cross(F_FLICK)){ api.sfx('heart_up'); api.hit('whiff'); }
  if (api.cross(F_PUF)){ api.sfx('bounce'); api.hit('lt'); }
  if (api.cross(98)) api.sfx('doubt');
  if (api.cross(F_ARMS)){ api.sfx('perfect'); api.hit('md'); api.flash(1); }
  for (i = 0; i < IMP.length; i++) if (api.cross(IMP[i])){ api.hit(i < 3 ? 'lt' : 'md'); api.sfx('heart_tick'); }
  for (i = 0; i < 16; i++){ t = Math.round(C_ORB + 62*(1 - Math.pow(1 - i/16, 1.7))); if (api.cross(t)){ api.sfx('heart_tick'); if (i % 3 === 0) api.hit('lt'); } }   // 豪雨：間隔が詰まっていく
  if (api.cross(F_999)){ api.hit('hv'); api.sfx('chime'); api.flash(2); }
  for (i = 0; i < 14; i++){ t = Math.round(C_RUM + 4 + 66*(1 - Math.pow(1 - i/14, 1.5))); if (api.cross(t)) api.sfx(i < 6 ? 'step' : 'step_heavy'); }                 // 地鳴り：だんだん速く、重く
  if (api.cross(F_TURN)) api.sfx('gasp');
  if (api.cross(C_LOW)) api.hit('md');
  if (api.cross(C_COW)){ api.hit('whiff'); api.sfx('slip'); }
  for (j = 0; j < 9; j++) if (api.cross(Math.round(passT(j)))){ api.hit(j % 3 === 2 ? 'hv' : 'md'); api.sfx('step_heavy'); }
  if (api.cross(C_SUR)) api.sfx('crowd_ushiro');
  if (api.cross(C_SUR + 8)) api.sfx('heart_up');
  // 376〜412 は無音
  if (api.cross(F_FIN + 1)) api.hit('whiff');
  if (api.cross(F_HIT)){ api.hit('hv'); api.sfx('heart_up'); api.sfx('tarai'); }
  if (api.cross(F_REL)){ api.hit('hv'); api.sfx('explosion'); }
  if (api.cross(F_REL + 4)) api.sfx('whistle_fall');
  if (api.cross(F_THUD)){ api.hit('hv'); api.sfx('step_heavy'); }
  if (api.cross(F_STICK)){ api.hit('blade'); api.sfx('cursor'); }
  if (api.cross(C_HERO + 2)){ api.sfx('chime'); api.hit('star'); }
  if (api.cross(C_HERO + 18)){ api.hit('md'); api.sfx('confirm'); }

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
      var u = r/NPILE, a = r*2.4, rad = .78*Math.sqrt(1 - u*.85)*(.55 + hs(r, 6)*.5), x = BX + Math.cos(a)*rad, y = .12 + u*HB*.74, z = Math.sin(a)*rad*.7 + .12, s = .3 + hs(r, 7)*.14;
      if (jit){ x += (hs(f, r) - .5)*jit; y += (hs(f, r + 50) - .5)*jit; }
      if (fly > 0){ var tt = fly/60, vx = (hs(r, 8) - .35)*9, vy = 3 + hs(r, 9)*6; x += vx*tt; y = Math.max(.1, y + vy*tt - 14*tt*tt); z += (hs(r, 10) - .5)*5*tt; if (fly > 26) continue; }
      heartAt(st.pile[r], x, y, z, s, (hs(r, 11) - .5)*1.2 + (fly > 0 ? fly*.3*(r % 2 ? 1 : -1) : 0));
    }
  }
  function count(){ return f >= F_999 ? 999 : Math.max(1, Math.floor(1 + Math.pow(seg(f, C_TOP, F_999), 2.4)*998)); }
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
  if (f < C_FACE){
    /* --- 暗転からスポット：薔薇の超アップ → 顔へ --- */
    put(api, A, AX, 0, 1); A.obj.rotation.y = .42; api.pose(A, 'roseW'); B.obj.visible = false;
    var rp = roseInHand(A, 1, .25, .7); rp.z += .06;
    t = outC(seg(f, 2, C_FACE));
    cam(api, st, lerp(rp.x + .22, AX + .3, t), lerp(rp.y + .02, faceA + .02, t), lerp(.95, 1.5, t), lerp(rp.x, AX + .04, t), lerp(rp.y, faceA - .03, t), lerp(rp.z, 0, t), 22);
    backdrop(api, st, 1.2, '#1a0714');
    k = punch(f, 3, 9); if (k > 0){ var g0 = st.glint; g0.visible = true; g0.position.set(rp.x + .05, rp.y + .05, rp.z + .12); face(api, g0, f*.3); g0.scale.setScalar(.09*Math.sin(Math.min(1, (1 - k)*2.2)*PI*.5)*(.4 + k*.6)); }
    if (f < 3) api.tint('#000000', 1 - f/3);
    bar = 1;
  }
  else if (f < C_TSU){
    /* --- 顔のアップ：ウインク「無理しなくていいよ」 --- */
    put(api, A, AX, 0, 1); A.obj.rotation.y = .34; api.pose(A, 'roseW'); setFace(A, f < 18 ? 'normal' : 'wink'); B.obj.visible = false;
    roseInHand(A, 1, .25, .7);
    var zz = lerp(1.55, 1, outC(seg(f, C_FACE, C_FACE + 4)))*lerp(1, .93, seg(f, C_FACE + 4, C_TSU));
    cam(api, st, AX + .36*zz, faceA + .02, 1.85*zz, AX + .05, faceA - .06, 0, 24);
    backdrop(api, st, 1.1, '#ff5d9e', '#ffffff', f*.014, .8);
    k = punch(f, 20, 14); if (k > 0){ var g1 = st.glint; g1.visible = true; g1.position.set(AX + .2, faceA + .07, .32); face(api, g1, f*.25); g1.scale.setScalar(.1*Math.sin(Math.min(1, (1 - k)*2.2)*PI*.5)*(.4 + k*.6)); }
    if (f >= 15) api.ui('m_line', '無理しなくていいよ', 'big', 50, 79, { color:'#ffffff', rot:-3 + punch(f, 15, 6)*-5, scale:1 + punch(f, 15, 5)*.5 });
    if (f < C_FACE + 2) api.tint('#ffffff', .55);
    roll = -4; bar = 1;
  }
  else if (f < C_SKY){
    /* --- つかみ：薔薇をひと振り → ハートが 1 個、相手の頭に「ぽふ」 --- */
    var flick = f >= F_FLICK;
    put(api, A, AX, 0, 1); api.pose(A, !flick ? 'roseW' : f < 80 ? 'roseH' : 'guard');
    if (f < 80) roseInHand(A, 1, flick ? 1.25 : .25);
    put(api, B, BX, 0, -1); api.pose(B, 'guard');
    // ハート：振った先から生まれ、ふわふわ飛んで頭に乗る
    var ht = seg(f, F_FLICK, F_PUF), hx = lerp(AX + .85, BX, ht), hy = lerp(1.5, hbY + .14, ht) + Math.sin(ht*PI)*.5 + Math.sin(f*.33)*.04*(1 - ht), hsz = .24*back(seg(f, F_FLICK, F_FLICK + 6));
    var land = punch(f, F_PUF, 7);
    if (f >= F_PUF){ hy = hbY + .14 + Math.sin(seg(f, F_PUF, F_PUF + 12)*PI)*.1; B.obj.scale.set(1 + land*.05, 1 - land*.08, 1 + land*.05); }
    if (f >= 96){ setFace(B, 'surprise'); try { B.J.head.rotation.z += .3*outC(seg(f, 96, 103)); } catch (e){} }
    if (f < C_FOL){ k = seg(f, C_TSU, C_FOL); cam(api, st, -.3 + k*.35, .7 + k*.55, 6.7 - k*.4, .05 + k*.15, 1.15, 0, 28); }
    else if (f < C_PUF){ k = seg(f, C_FOL, C_PUF); cam(api, st, hx - 1.05, hy - .22, 1.05, lerp(hx + 1.0, BX, k), lerp(hy - .3, hbY - .42, k), 0, 34); }
    else { k = seg(f, C_PUF, C_SKY); sv = decay(f, F_PUF, 6, .025); cam(api, st, BX - 1.0 + k*.08, hbY + .12, 2.35 - k*.2, BX - .05, hbY - .1, 0, 24, sv); }
    if (flick) heartAt(st.hero, hx, hy, .02, hsz, Math.sin(f*.28)*.22, 1 + land*.35);
    if (f >= F_PUF && f < F_PUF + 14) api.ui('m_pof', 'ぽふ', 'mid', 38, 24 - seg(f, F_PUF, F_PUF + 14)*4, { color:'#ffd1e3', rot:-8, scale:1 + punch(f, F_PUF, 5)*.6 });
    if (f >= 98) api.ui('m_q', '？', 'cue', 66, 24, { color:'#ffffff', rot:12 + Math.sin(f*.2)*5, scale:back(seg(f, 98, 105))*1.2 });
    bar = 1;
  }
  else if (f < C_RUM){
    /* --- 1段目：空がピンクに染まり、ハートの豪雨 --- */
    var up = f >= F_ARMS, cnt = count();
    put(api, A, AX, 0, 1);
    if (!up){ api.pose(A, 'kitaW'); k = seg(f, C_SKY, F_ARMS); A.obj.scale.set(1 + k*.06, 1 - k*.08, 1 + k*.06); }
    else if (f < C_STORM){ api.pose(A, 'kitaH'); k = back(seg(f, F_ARMS, F_ARMS + 6)); A.obj.scale.set(1.08 - k*.08, .86 + k*.14, 1); }
    else { api.pose(A, 'bijoH'); }
    // 相手：当たるたびに 1 フレームでのけぞる → だんだん埋まる
    var lastI = -1; for (i = 0; i < IMP.length; i++) if (f >= IMP[i]) lastI = i;
    put(api, B, BX, 0, -1);
    if (f < IMP[0]){ api.pose(B, 'guard'); setFace(B, 'surprise'); }
    else if (f < C_ORB){ api.pose(B, lastI % 2 ? 'hitL' : 'hitH'); q = punch(f, IMP[lastI], 5); B.obj.scale.set(1 + q*.08, 1 - q*.12, 1 + q*.08); B.obj.position.x += decay(f, IMP[lastI], 5, .05); }
    else if (f < F_999){ api.pose(B, ((f/5) | 0) % 2 ? 'hitL' : 'hitH'); B.obj.position.x += ((f % 2) ? .02 : -.02); }
    else { api.pose(B, 'hitL'); setFace(B, 'sad'); }
    var pm = Math.floor(seg(f, 150, F_999 - 4)*NPILE); pile(pm, f >= F_999 ? 0 : .012, 0);
    if (f < C_TOP){
      // 足元からのあおり：染まっていく空
      k = seg(f, C_SKY, C_TOP);
      cam(api, st, AX + 1.25 - k*.1, .14, 2.75 - k*.2, AX + .1, 1.45 + k*.1, 0, 46, up ? decay(f, F_ARMS, 8, .05) : 0);
      backdrop(api, st, 9, f < F_ARMS + 14 ? '#f7c6a2' : '#ff86b8');
      if (up && f < F_ARMS + 14) discAt(api, st, st.disc, 8.7, outC(seg(f, F_ARMS, F_ARMS + 14))*30 + .01, -1.2, 2.2, '#ff86b8');
      if (up) rain(Math.floor(seg(f, F_ARMS + 2, C_TOP)*26), AX + .3, 5, 3, 7, .3);
      if (f >= F_ARMS + 3) api.ui('m_mote', '— 全社モテ期 —', 'mid', 60, 22, { color:'#ffffff', scale:1.2 + punch(f, F_ARMS + 3, 6)*.6 });
      roll = 6; B.obj.visible = false; for (i = 0; i < NPILE; i++) st.pile[i].visible = false;
    }
    else if (f < C_ORB){
      // 真上からのクレーン：頭にポコポコ
      k = seg(f, C_TOP, C_ORB); sv = lastI >= 0 ? decay(f, IMP[lastI], 5, .03 + lastI*.008) : 0;
      cam(api, st, BX + .3, 6.3 - k*1.3, 1.7 - k*.2, BX, .95, 0, 34, 0, sv);
      rain(22, BX, 3.4, 2.4, 5.5, .26);
      for (i = 0; i < IMP.length; i++){ t = f - IMP[i]; if (t < -14 || t > 12) continue;
        if (t < 0) heartAt(st.imp[i], BX + (hs(i, 31) - .5)*.12, hbY + .12 + (-t)*.32, .05, .34, i*.7);
        else { var bt = t/12, sd = i % 2 ? 1 : -1; heartAt(st.imp[i], BX + sd*bt*1.1, hbY + .12 + Math.sin(bt*PI)*.6 - bt*.3, .05 + bt*.5, .34, i*.7 + sd*t*.4, 1 + punch(f, IMP[i], 3)*.5); } }
      api.ui('m_cnt', '♥×' + cnt, 'big', 76, 26, { color:'#ff5d9e', rot:6, scale:1 + (lastI >= 0 ? punch(f, IMP[lastI], 5)*.6 : 0) });
      A.obj.visible = false; st.rose.visible = false; roll = -3;
    }
    else if (f < C_STORM){
      // 背中越し：回り込みながら上がる
      k = ease(seg(f, C_ORB, C_STORM)); sv = Math.sin(f*2.1)*.012;
      cam(api, st, lerp(AX - 2.7, AX - 1.5, k), lerp(.95, 2.0, k), lerp(.7, 2.5, k), AX + 1.3, 1.55, 0, 36, sv);
      backdrop(api, st, 12, '#ff86b8');
      rain(Math.floor(lerp(30, 56, k)), 0, 8, 3.2, 6.5, .34);
      api.ui('m_cnt', '♥×' + cnt, 'big', 70, 24, { color:'#ff5d9e', rot:5, scale:1.1 + k*.3 + (f % 4 < 2 ? .06 : 0) });
      roll = -5;
    }
    else {
      // 正面の引き：暴走 → ♥×999 で止め
      k = seg(f, C_STORM, F_999); var held = f >= F_999;
      sv = held ? decay(f, F_999, 8, .09) : ((f % 2) ? 1 : -1)*lerp(.008, .05, k)*(.7 + hs(f, 2)*.6);
      cam(api, st, 0, 1.5, 7.5 - k*.8 - (held ? .35 : 0), .25, 1.3, 0, 30, sv);
      backdrop(api, st, 12, '#ff86b8');
      rain(held ? 14 : NH, 0, 9, 3.4, 6.5, held ? .3 : .36 + k*.08);
      if (held){ api.ui('m_cnt', '♥×999', 'big', 50, 22, { color:'#ffffff', rot:-4, scale:1.7 + punch(f, F_999, 6)*1.3 }); if (f < F_999 + 2) api.tint('#ffffff', .5); else if (f < F_999 + 4) api.tint('#5a1230', .35); zoom = 1 + punch(f, F_999, 5)*.1; }
      else api.ui('m_cnt', '♥×' + cnt, 'big', 50, 22, { color:'#ff5d9e', rot:(f % 4 < 2 ? -3 : 3), scale:1.2 + k*.5 });
    }
    bar = f < C_STORM ? 1 : 1 - seg(f, C_STORM, C_STORM + 6);
  }
  else if (f < C_SIL){
    /* --- ハートに埋まった相手。地鳴りに気づいて振り向く --- */
    var turn = f >= F_TURN; k = seg(f, C_RUM, C_SIL);
    put(api, B, BX, 0, turn ? 1 : -1); api.pose(B, turn ? 'block' : 'hitL'); setFace(B, turn ? 'surprise' : 'sad');
    A.obj.visible = false;
    pile(NPILE, k*.035, 0); rain(8, BX, 4, 2, 5, .26);
    sv = ((f % 2) ? 1 : -1)*k*.02;
    cam(api, st, BX - .95 + (turn ? .12 : 0), hbY - .02, 2.15 - k*.2, BX + .02, hbY - .22, 0, 26, sv);
    backdrop(api, st, 12, '#ff86b8');
    api.ui('m_dodo', 'ドドド…', 'mid', 80, 62, { color:'#5a1230', size:14 + k*22, rot:-6 + ((f % 2) ? 1.5 : -1.5), alpha:.5 + k*.5 });
    if (turn && f < F_TURN + 10) api.ui('m_ex', '！', 'cue', 30, 26, { color:'#ffffff', scale:1 + punch(f, F_TURN, 5) });
    bar = 1;
  }
  else if (f < C_LOW){
    /* --- 望遠：夕日を背に、横一列のシルエット --- */
    A.obj.visible = false; B.obj.visible = false;
    k = seg(f, C_SIL, C_LOW); sv = ((f % 2) ? 1 : -1)*(.01 + k*.02);
    var Y0 = 300;
    cam(api, st, -5, Y0 + .62, 0, 14, Y0 + 1.15, 0, lerp(11.5, 9.5, k), sv);
    backdrop(api, st, 26, '#ff8a5c');
    discAt(api, st, st.halo, 25.6, 6.2, 0, 1.5, '#ffd9a0'); discAt(api, st, st.disc, 25.5, 4.2, 0, 1.5, '#fff3d6');
    st.floor.visible = true; st.floor.position.y = Y0; st.floor.material.color.set('#1c0a16');
    for (j = 0; j < NC; j++){ var zl = (j - (NC - 1)/2)*.66, xr = 14.5 + hs(j, 41)*1.8 - (f - C_SIL)*.1, ph = f*.62 + j*1.9;
      runner(cw[j], xr, Y0, zl, -1, ph, -PI/2 + (hs(j, 42) - .5)*.2);
      if (j < st.dust.length){ var dm = st.dust[j], du = ((f + j*4) % 10)/10; dm.visible = true; dm.position.set(xr + .4 + du*.6, Y0 + .12 + du*.25, zl); dm.scale.setScalar(.14 + du*.2); } }
    api.ui('m_dodo', 'ドドドドド', 'cue', 50, 80, { color:'#ffffff', size:26 + k*22, rot:((f % 2) ? 1 : -1) });
    bar = 1;
  }
  else if (f < C_COW){
    /* --- 地面すれすれの広角あおり：足がカメラをまたいでいく --- */
    A.obj.visible = false; B.obj.visible = false;
    k = seg(f, C_LOW, C_COW); sv = ((f % 2) ? 1 : -1)*lerp(.03, .07, k)*(.7 + hs(f, 4)*.6);
    var cx0 = BX + 1.2;
    cam(api, st, cx0, .11, .25, cx0 + 4, 1.45, 0, 54, sv);
    backdrop(api, st, 16, '#ff86b8');
    for (j = 0; j < NC; j++){ var xj = cx0 + 3.2 + j*.82 - (f - C_LOW)*.4, sd2 = j % 2 ? 1 : -1, zj = .25 + sd2*(.42 + (j % 3)*.3), leap = j % 4 === 2, yj = 0, ph2 = f*.7 + j*2.1;
      if (leap){ zj = .25; yj = Math.max(0, 1.05 - Math.pow((xj - cx0)/1.5, 2)*1.05); }
      runner(cw[j], xj, yj, zj, -1, ph2, -PI/2 + sd2*.12);
      if (j < st.dust.length && !leap){ var dm2 = st.dust[j], du2 = ((f + j*3) % 8)/8; dm2.visible = true; dm2.position.set(xj + .5 + du2*.5, .1 + du2*.2, zj); dm2.scale.setScalar(.1 + du2*.16); } }
    rain(10, cx0 + 2.5, 6, 3, 6, .3);
    api.ui('m_dodo', 'ドドドドドドド', 'big', 50, 80, { color:'#ffffff', rot:-4 + ((f % 2) ? 1.5 : -1.5), scale:1.15 + k*.4 });
    roll = 8;
  }
  else if (f < C_TRA){
    /* --- ウィップパン → 相手に急ズーム「えっ」 --- */
    A.obj.visible = false; k = seg(f, C_COW, C_COW + 4); var e4 = outC(k);
    put(api, B, BX, 0, 1); api.pose(B, 'block'); setFace(B, 'surprise'); B.obj.position.x += ((f % 2) ? .025 : -.025);
    pile(NPILE, .05, 0);
    sv = ((f % 2) ? 1 : -1)*.05;
    cam(api, st, BX - 1.55, 1.0, 2.9, BX + (1 - e4)*4.5, .98, 0, lerp(44, 23, e4), sv);
    backdrop(api, st, 12, '#ff86b8');
    blur = (1 - e4)*9; api.tint('#1c0a16', seg(f, C_COW + 3, C_TRA)*.42);
    if (f >= C_COW + 4) api.ui('m_e', 'えっ', 'cue', 30, 28, { color:'#ffffff', rot:-8, scale:1 + punch(f, C_COW + 4, 5)*.8 });
    bar = 1;
  }
  else if (f < C_QUIET){
    /* --- 2段目の山場：踏まれる → まほろを囲む --- */
    var flat = f >= F_FLAT, lastP = -1; for (j = 0; j < NC; j++) if (f >= passT(j)) lastP = j;
    put(api, A, AX, 0, 1); api.pose(A, 'bijoH');
    // 相手：1 フレームでぺちゃんこ。踏まれるたびに潰れて跳ねる
    if (!flat){ put(api, B, BX, 0, 1); api.pose(B, 'block'); setFace(B, 'surprise'); pile(NPILE, .05, 0); }
    else { q = lastP >= 0 ? punch(f, passT(lastP), 6) : 0; put(api, B, BX, 0, -1); api.pose(B, 'down'); B.obj.position.y += f < C_SUR ? q*.07 : 0; B.obj.scale.set(1 + q*.12, 1 - q*.3, 1 + q*.12); pile(NPILE, 0, f - F_FLAT + 1);
      if (f >= C_SUR) B.obj.position.x += (f % 6 < 2 ? .012 : 0); }
    // 足跡：踏まれた数だけ増える
    for (j = 0; j <= Math.min(lastP, st.foot.length - 1); j++){ var fm = st.foot[j]; fm.visible = true; fm.position.set(BX + (hs(j, 51) - .5)*1.25, .3, .02 + (hs(j, 52) - .5)*.3); fm.rotation.set(-PI/2, 0, PI/2 + (hs(j, 53) - .5)*.9); fm.scale.setScalar(1.25 + punch(f, passT(j), 4)*.6); }
    // 社員：走ってきて、まほろの周りの持ち場へ
    for (j = 0; j < NC; j++){ var sx = AX + SLOT_X[j], sz = SLOT_Z[j], rx = BX + 2.2 + j*.7 - (f - C_TRA)*.34;
      if (rx > sx){ var near = Math.max(0, .34 - Math.abs(rx - BX)*.5), kz = seg(rx, BX, sx); runner(cw[j], rx, flat || rx > BX ? near : 0, lerp(sz*.45, sz, kz), -1, f*.75 + j*2.1); }
      else cheer(cw[j], j, sx, sz); }
    for (i = 0; i < 6; i++){ var dm3 = st.dust[i], du3 = ((f + i*5) % 12)/12; if (f > C_SUR + 6) break; dm3.visible = true; dm3.position.set(BX + (hs(i, 54) - .5)*1.6 - du3*.3, .1 + du3*.35, .3 + (i % 3)*.2); dm3.scale.setScalar((.1 + du3*.2)*(flat ? 1 : .4)); }
    backdrop(api, st, 12, '#ff86b8'); rain(14, 0, 9, 3, 6.5, .28);
    if (f < C_SUR){
      k = ease(seg(f, C_TRA + 4, C_SUR - 2)); sv = lastP >= 0 ? decay(f, Math.round(passT(lastP)), 5, .05 + lastP*.006) : ((f % 2) ? .02 : -.02);
      var tcx = lerp(BX + .5, AX + 1.5, k);
      cam(api, st, tcx, .5, 5.7, tcx - .25, .95, 0, 30, sv);
      if (flat && f < passT(NC - 1) + 6) api.ui('m_mugyu', ['むぎゅ', 'ぐえ', 'ふぎゃ'][Math.max(0, lastP) % 3], 'cue', lerp(64, 84, k), 66, { color:'#ffffff', rot:(lastP % 2 ? 8 : -8), scale:.8 + punch(f, passT(Math.max(0, lastP)), 5)*.7 });
      api.ui('m_san', 'まほろさ〜ん♡', 'mid', 42, 20, { color:'#ffffff', rot:-3, scale:1.1 + (f % 6 < 3 ? .05 : 0) });
      roll = -3;
    } else {
      k = ease(seg(f, C_SUR, C_QUIET)); var ang = lerp(.35, 1.12, k);
      cam(api, st, AX + .3 + Math.sin(ang)*5.6, lerp(1.1, 2.7, k), Math.cos(ang)*5.6, AX + .5, 1.15, 0, 32);
      api.ui('m_kya', 'キャー♡', 'line', 26, 24 + ((f % 8 < 4) ? 0 : 1.5), { scale:1.3 });
      if (f >= C_SUR + 6) api.ui('m_kessai', '決裁して♡', 'line', 68, 20 + ((f % 8 < 4) ? 1.5 : 0), { scale:1.3 });
      if (f >= C_SUR + 12) api.ui('m_kocchi', 'こっち向いて〜♡', 'line', 50, 36, { scale:1.15 });
      roll = 4;
    }
  }
  else if (f < F_FIN){
    /* --- 無音の溜め：暗転、スポット。背後に、いつの間にかまほろ --- */
    k = seg(f, C_QUIET, F_FIN);
    put(api, B, BX, 0, -1); api.pose(B, f < 384 ? 'down' : f < 392 ? 'getup' : 'hitL'); setFace(B, f >= 404 ? 'surprise' : 'sad');
    if (f >= 392) B.obj.position.x += Math.sin(f*.5)*.012;                                      // ふらふら
    if (f >= F_BEHIND){ var slide = outC(seg(f, F_BEHIND, F_BEHIND + 4)); put(api, A, lerp(BX + 1.9, AX2, slide), 0, -1, 1, -.18); api.pose(A, 'bijoW'); setFace(A, 'wink'); aNow = AX2; }
    else A.obj.visible = false;
    cam(api, st, BX - 1.75 + k*.2, 1.12, 3.3 - k*.55, BX + .3, 1.12, 0, 30);
    darkSet(st, '#0d0612', '#120a16');
    st.pool.visible = true; st.pool.position.set(BX + .25, .03, 0); st.pool.scale.setScalar(1.45);
    st.cone.visible = true; st.cone.position.set(BX + .25, 3.5, 0); st.cone.scale.set(1.45, 7, 1.45);
    st.shadow[0].visible = true; st.shadow[0].position.set(BX, .04, 0); if (f >= F_BEHIND){ st.shadow[1].visible = true; st.shadow[1].position.set(A.obj.position.x, .04, -.18); }
    if (f >= F_BEHIND + 5) api.ui('m_boku', '僕がやっとくから〜', 'line', 64, 22, { scale:1.35 });
    if (f >= 404) api.ui('m_bq', '!?', 'mid', 36, 30, { color:'#ffffff', rot:-10 });
    if (f < C_QUIET + 2) api.tint('#000000', 1 - (f - C_QUIET)*.5);
    bar = 1;
  }
  else if (f < F_HIT){
    /* --- 決めの構え：薔薇を一輪、頭にそっと置く（スロー） --- */
    k = ease(seg(f, F_FIN, F_HIT - 1)); aNow = AX2;
    put(api, B, BX, 0, -1); api.pose(B, 'hitL'); setFace(B, 'surprise');
    put(api, A, AX2, 0, -1, 1, -.18); api.pose(A, 'roseW', 'roseH', k); setFace(A, 'wink');
    var hp = roseInHand(A, -1, lerp(.3, 1.25, k), .8), rxp = lerp(hp.x, BX + .06, k), ryp = lerp(hp.y, hbY + .1, k*k);
    st.rose.position.set(rxp, ryp, lerp(hp.z, .04, k));
    cam(api, st, BX - .8 + k*.1, hbY + .4, 1.5 - k*.22, BX + .12, hbY + .04, 0, 22);
    darkSet(st, '#0d0612', '#120a16'); st.cone.visible = true; st.cone.position.set(BX + .25, 3.5, 0); st.cone.scale.set(1.45, 7, 1.45);
    for (i = 0; i < 3; i++){ var pm2 = st.pet[i]; pm2.visible = true; pm2.position.set(BX - .3 + i*.32, hbY + .55 - ((f - F_FIN + i*9) % 30)*.012, .25); pm2.rotation.set(f*.07 + i, f*.05, i); pm2.scale.set(.05, .032, .05); }
    if (f >= F_FIN + 8) api.ui('m_so', 'そっ…', 'mid', 26, 30, { color:'#ffd1e3', alpha:seg(f, F_FIN + 8, F_FIN + 12) });
    roll = 4; bar = 1;
  }
  else if (f < C_LAND){
    /* --- 止め（20F）→ ハート形の爆発 --- */
    var stop = f < F_REL, kS = seg(f, F_HIT, F_REL), tRel = Math.max(0, (f - F_REL)/60); aNow = AX2;
    var EX = BX, EY = hbY - .25;
    put(api, A, AX2, 0, -1, 1, -.18); api.pose(A, stop ? 'roseH' : 'bijoH'); setFace(A, 'wink');
    if (stop && f < F_HIT + 4) A.obj.position.x += ((f % 2) ? .012 : -.012);
    // 相手：止めの間は大きく震える（大→小）。解放で空へ
    var amp = stop ? lerp(.17, .04, kS) : 0, bsx = stop ? ((f % 2) ? 1 : -1)*amp : 0, bsy = stop ? (hs(f, 3) - .5)*amp*.6 : 0;
    put(api, B, BX + bsx - tRel*3.2, bsy + (stop ? 0 : .3 + tRel*30), -1); api.pose(B, 'hitH'); setFace(B, 'surprise');
    if (!stop){ B.obj.rotation.z = (f - F_REL)*.7; B.obj.visible = f < F_REL + 22; }
    // 薔薇：止めの間は頭の上。解放で真上へ
    var rs = st.rose; rs.visible = true; rs.scale.setScalar(.8);
    if (stop){ rs.position.set(BX + .06 + bsx, hbY + .1 + bsy, .04); rs.rotation.set(0, 0, 1.25); }
    else { rs.position.set(BX + .3, hbY + .2 + tRel*22, .04); rs.rotation.set(0, 0, 1.25 + (f - F_REL)*.5); rs.visible = f < F_REL + 20; }
    // ハート形：止めの間にふくらむ → 閃光 → ハートの輪郭に沿って爆炎 → 煙
    if (stop){
      var hx1 = st.hx; hx1.visible = true; hx1.position.set(EX, EY + .15, -.45); face(api, hx1); hx1.scale.setScalar(lerp(.7, 1.75, outC(kS)) + (f % 2)*.07);
      var br = st.burst; br.visible = true; br.position.set(EX, EY + .15, -.6); face(api, br, f*.08); br.scale.setScalar(lerp(1.6, 3.2, outC(kS)) + (f % 2)*.12);
      backdrop(api, st, 1.15, f < F_HIT + 8 ? ['#ffffff', '#2a0a1c', '#ffffff', '#ff2f7e'][((f - F_HIT) >> 1) % 4] : '#ff2f7e', f < F_HIT + 8 ? null : '#ffffff', f*.02, .5);
    } else {
      backdrop(api, st, 14, '#ff86b8');
      t = seg(f, F_REL, F_REL + 10); if (t < 1){ var hx2 = st.hx; hx2.visible = true; hx2.position.set(EX, EY + .3, -.7); face(api, hx2); hx2.scale.setScalar(lerp(1.9, 5.2, outC(t))); for (i = 0; i < 4; i++) hx2.userData.parts[i].material.opacity = 1 - t*t; }
      var fl = st.flash, tf = seg(f, F_REL, F_REL + 5); if (tf < 1){ fl.visible = true; fl.position.set(EX, EY + .2, .3); fl.scale.setScalar(lerp(.9, 2.8, outC(tf))*(1 - tf*tf*.6)); }
      for (i = 0; i < st.fire.length; i++){ var fi = st.fire[i], t3 = seg(f, F_REL + 1 + (i % 3), F_REL + 26 + (i % 3)*2); if (t3 <= 0 || t3 >= 1) continue;
        var hp3 = heartPt(i/st.fire.length*PI*2 + .2), R3 = outC(t3)*2.9; fi.visible = true; fi.position.set(EX + hp3[0]*R3, EY + .4 + hp3[1]*R3 + t3*.3, -.3 + (i % 3)*.25);
        fi.scale.setScalar((.42 + hs(i, 2)*.4)*Math.sin(Math.min(1, t3*1.3)*PI*.5)*(1 - inQ(seg(t3, .55, 1)))); }
    }
    if (f >= F_HIT && f < F_HIT + 8) api.tint(['#ffffff', '#2a0a1c', '#ffffff', '#ff2f7e'][((f - F_HIT) >> 1) % 4], .5);
    else if (f >= F_REL && f < F_REL + 4) api.tint((f - F_REL) < 2 ? '#ffffff' : '#2a0a1c', .5);
    // 揺れ：止めは縦、解放は横。ズームの一撃は止めの頭
    sv = stop ? decay(f, F_HIT, 20, .16) : 0; sh = stop ? 0 : decay(f, F_REL, 22, .2);
    if (stop){ zoom = 1 + punch(f, F_HIT, 6)*.22; cam(api, st, BX - 1.35, 1.2, lerp(3.5, 3.3, kS), BX + .2, 1.28, 0, 30, sv); roll = -6; }
    else { var up2 = outC(seg(f, F_REL, C_LAND - 4)); cam(api, st, .2, 1.6 + up2*.5, 8.2 + up2*1.6, .9, 1.9 + up2*2.0, 0, 30 + up2*4, 0, sh); }
    if (stop) api.ui('m_kyun', 'キュン', 'big', 22, 24, { color:'#ffffff', rot:-10 + ((f % 2) ? 2 : -2), scale:1.2 + punch(f, F_HIT, 5)*.8 });
    if (stop) bar = 1;
  }
  if (f >= F_REL){
    /* ハート形の煙：爆発のあと空に残り、ゆっくり上がって薄れる（解放〜最後まで共通） */
    var EXs = BX, EYs = hbY + .15;
    for (i = 0; i < st.smoke.length; i++){ var sm = st.smoke[i], t4 = seg(f, F_REL + 8 + (i % 4)*2, LEN + 30); if (t4 <= 0 || f >= C_HERO) continue;
      var hp4 = heartPt(i/st.smoke.length*PI*2), R4 = 2.9 + outC(seg(t4, 0, .25))*.5; sm.visible = true; sm.position.set(EXs + hp4[0]*R4, EYs + hp4[1]*R4 + t4*3.2, -.9 + (i % 3)*.2);
      sm.scale.setScalar((.42 + hs(i, 4)*.3)*outC(seg(t4, 0, .12))*(1 - seg(t4, .2, .75)*.75)); }
    // 花びら：爆発から四方へ
    if (f < C_LAND) for (i = 0; i < NPET; i++){ var pt = (f - F_REL)/60, pa = hs(i, 61)*PI*2, ps = 3 + hs(i, 62)*6, pmx = st.pet[i]; pmx.visible = true;
      pmx.position.set(EXs + Math.cos(pa)*ps*pt, Math.max(.05, EYs + Math.sin(pa)*ps*pt + 2*pt - 6*pt*pt), (hs(i, 63) - .5)*3*pt); pmx.rotation.set(f*.3 + i, f*.2, f*.25 + i); pmx.scale.set(.11, .07, .11); }
  }
  if (f >= F_REL && f < C_HERO){
    /* 社員は、暗転のあいだもずっとまほろの持ち場の周り（決めのあと、引きの絵に入る） */
    for (j = 0; j < NC; j++) cheer(cw[j], j, AX + SLOT_X[j]*.9 - .6, SLOT_Z[j] - .3);
  }
  if (f >= C_LAND && f < C_HERO){
    /* --- 地面すれすれ：相手が落ちてきて、背中に薔薇がプスッ --- */
    var LX = .55, thud = f >= F_THUD, stick = f >= F_STICK; aNow = AX2;
    put(api, A, AX2, 0, -1, 1, -.5); api.pose(A, 'guard');
    if (!thud){ put(api, B, LX, lerp(11, .2, inQ(seg(f, C_LAND, F_THUD))), -1, 1, .5); api.pose(B, 'hitH'); B.obj.rotation.z = (f - C_LAND)*.6; }
    else { q = punch(f, F_THUD, 7); put(api, B, LX, 0, -1, 1, .5); api.pose(B, 'down'); B.obj.position.y += Math.sin(seg(f, F_THUD, F_THUD + 10)*PI)*.12; B.obj.scale.set(1 + q*.18, 1 - q*.4, 1 + q*.18); }
    var rr = st.rose; rr.visible = true; rr.scale.setScalar(1.25);
    if (!stick){ rr.position.set(LX - .12, lerp(7.5, .68, inQ(seg(f, F_THUD - 2, F_STICK))), .5); rr.rotation.set(0, 0, .1); rr.visible = f >= F_THUD - 2; }
    else { rr.position.set(LX - .12, .68 - punch(f, F_STICK, 3)*.04, .5); rr.rotation.set(0, 0, .1 + Math.sin((f - F_STICK)*1.3)*.35*(1 - seg(f, F_STICK, F_STICK + 12))); }
    if (thud) for (i = 0; i < 6; i++){ var d6 = st.dust[i], t6 = seg(f, F_THUD, F_THUD + 16); if (t6 >= 1) break; d6.visible = true; d6.position.set(LX + (i - 2.5)*.36*(1 + t6), .12 + t6*.2 + (i % 2)*.1, .7); d6.scale.setScalar(.22*Math.sin(t6*PI)); }
    sv = decay(f, F_THUD, 10, .13) + decay(f, F_STICK, 4, .03);
    k = seg(f, C_LAND, C_HERO);
    cam(api, st, LX - .5 + k*.15, .32, 3.5 - k*.25, LX + .25, .62, 0, 36, sv);
    backdrop(api, st, 14, '#ff86b8'); rain(10, 0, 9, 3, 6.5, .26);
    if (thud && f < F_THUD + 14) api.ui('m_beta', 'べちゃ', 'cue', 30, 62, { color:'#ffffff', rot:-8, scale:1 + punch(f, F_THUD, 5)*.8 });
    if (stick) api.ui('m_pusu', 'プスッ', 'mid', 60, 60, { color:'#ffd1e3', rot:8, scale:1 + punch(f, F_STICK, 4)*.7 });
    roll = 3;
  }
  else if (f >= C_HERO){
    /* --- 決めポーズ：あおり、花びら、技名 --- */
    k = seg(f, C_HERO, LEN); aNow = AX2; var HXX = 0;
    put(api, A, HXX, 0, 1); A.obj.rotation.y = .3; api.pose(A, 'win'); setFace(A, 'wink'); B.obj.visible = false;
    var zz2 = lerp(1.3, 1, outC(seg(f, C_HERO, C_HERO + 5)));
    cam(api, st, HXX + 1.25 - k*.35, .5, (3.5 - k*.2)*zz2, HXX + .62, 1.22, 0, 30);
    backdrop(api, st, 1.25, '#ff5d9e', '#ffffff', f*.012, .7);
    var hb = st.hx2; hb.visible = true; hb.position.set(HXX + .05, 1.45, -.8); face(api, hb); hb.scale.setScalar(1.9*back(seg(f, C_HERO, C_HERO + 8)) + Math.sin(f*.2)*.04);
    petalsFall(NPET, HXX + .3, 5, 3.6, .09);
    t = punch(f, C_HERO + 2, 16); if (t > 0){ var g2 = st.glint2; g2.visible = true; g2.position.set(HXX + .14, faceA + .02, .35); face(api, g2, f*.25); g2.scale.setScalar(.2*Math.sin(Math.min(1, (1 - t)*2.2)*PI*.5)*(.4 + t*.6)); }
    if (f >= C_HERO + 4) api.ui('m_nya', 'んゃゅょっ゛ー♡', 'cue', 66, 15, { color:'#ffffff', rot:4, scale:1 + punch(f, C_HERO + 4, 6)*.7 });
    if (f >= C_HERO + 14) api.ui('m_name', name, 'mid', 68, 70, { color:'#ffffff', rot:-2, scale:1.5 });
    if (f >= C_HERO + 18) api.ui('m_dmg', '-' + dmg, 'big', 68, 86, { color:'#ff3b5c', rot:-4, scale:1.3 + punch(f, C_HERO + 18, 6)*1.2 });
    if (f < C_HERO + 2) api.tint('#ffffff', .45);
    roll = -3;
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
  len: LEN,                      // 9.67 秒
  shortLen: 40 + LEN - F_FIN,    // カットイン 40F ＋ 決め 168F
  finishF: F_FIN,                // 412：薔薇を置く手元から
  build: build, draw: draw, clear: clear
};
})();
