/* キラリの3本技「だいたい全部出ます」（SUPER-CONTRACT.md の形で登録する）
 *
 * カット割り（60fps、全 600F = 10 秒。10 カット。等倍で見る前提。カメラは切り替えずに、1 カットの中でゆっくり動かす）
 *   1    0〜 46  カットイン：目の超アップからゆっくり引く「なんでも出ます」キラーン✨（0〜39 が短縮版のカットイン）
 *   2   46〜124  つかみ：バッグを置く → 飛ぶおにぎりを横へ追う → 相手の頭にコツン、きょとん（1 本の横移動）
 *   3  124〜202  2人：「まだ出ますよ〜www」→ バッグがふくらむ → 牛丼、箱（2品、3品）。ゆっくり右へ流す
 *   4  202〜256  床からのあおり：巨大おにぎり、ホワイトボード、コピー機（間隔が詰まる）
 *   5  256〜316  上がりながら引く：机、椅子 → ぐらつく山「8 品」「あ、あと」
 *   6  316〜406  無音（90F）：根元からてっぺんへなめ上げる → 逆光の中を社長が正座で降りて着地 → 「イェイ🤟」へゆっくり寄る
 *   7  406〜450  決めの構え：暗い中でウインクの超アップ「キラーン✨」                    ← finishF
 *   8  450〜496  止め（20F）：ズームの一撃、明暗のフラッシュ、縦揺れ → そのまま引いて爆発（横揺れ）。相手は真上へ、空が夜へ
 *   9  496〜546  夜空：点になって星「キラーン✨」
 *  10  546〜600  品物と社長が降ってくる → 決めポーズ（背景が変わる）へゆっくり回り込み「だいたい全部出ます -400」
 *
 * 桜井流：構えは 1 フレームで切り替える（補間しない）／ヒットの瞬間の形がいちばん長く見える（止めの 20F）／
 *   受けた側を大きく震わせ大→小へ収束／揺れは縦→横で型を変える／フラッシュは明暗交互／爆発は閃光→爆炎→黒煙→収束／
 *   効果は暗い色を混ぜて明るい背景でも見えるように／音はアタック重視で、段が上がるほど低く重く。
 * draw は f だけから絶対値で決める（足し込まない）。ばらつきは hs(f, i)。
 */
(function(){
'use strict';
var PI = Math.PI;
function cl(x, a, b){ return x < a ? a : x > b ? b : x; }
function seg(f, a, b){ return cl((f - a)/(b - a), 0, 1); }
function lerp(a, b, t){ return a + (b - a)*t; }
function outC(t){ t = 1 - t; return 1 - t*t*t; }
function inQ(t){ return t*t; }
function back(t){ var c = 2.2; t -= 1; return 1 + (c + 1)*t*t*t + c*t*t; }
function hs(a, b){ var x = Math.sin(a*127.1 + b*311.7 + 1.3)*43758.5453; return x - Math.floor(x); }
function punch(f, f0, len){ return f < f0 ? 0 : 1 - seg(f, f0, f0 + len); }          // その瞬間 1、len かけて 0
function decay(f, f0, len, amp){ if (f < f0 || f >= f0 + len) return 0; return ((f - f0) % 2 ? -1 : 1)*amp*(1 - (f - f0)/len); }   // 大→小に収束する交互の揺れ

/* 品物が積まれる瞬間（0 番の小さいおにぎりは 92F のコツン）。間隔は 22→20→17→14→12→10 と詰まる */
var LAND = [92, 176, 198, 218, 235, 249, 261, 271];
var F_BAG = 46, F_PUT = 52, F_MORE = 124, F_THROB = 150, C4 = 202, C5 = 256;   // バッグを出す／置く／「まだ出ますよ」／バッグがふくらむ／カット 4・5 の頭
var F_SILENT = 316, F_KD = 342, F_KUN = 364, F_FIN = 406, F_HIT = 450, F_REL = 470, F_SKY = 496, F_STAR = 505, F_RAIN = 546, F_END = 560, LEN = 600;
var L1 = LAND[1], L2 = LAND[2], F_KR = F_RAIN + 12;   // 牛丼・箱の着地／最後に社長が降ってくる着地

function build(api){
  var T = api.T, CH = window.GOKUJO_CHARS_GLB || window.GOKUJO_CHARS || null, st = { objs:[] };
  function mat(c){ return api.box(.01, .01, .01, c).material; }
  function ol(m, w){ try { if (CH && CH.outline) CH.outline(m, w || .012); } catch(e){} return m; }
  function mesh(geo, c, x, y, z, parent, w){ var m = new T.Mesh(geo, typeof c === 'string' ? mat(c) : c); m.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(m); if (w) ol(m, w); return m; }
  function basic(c, o){ var m = new T.MeshBasicMaterial(Object.assign({ color:c, side:T.DoubleSide }, o || {})); m.fog = false; return m; }
  function reg(o){ api.add(o); o.visible = false; st.objs.push(o); return o; }

  /* --- バッグ（底が原点） --- */
  var bag = new T.Group(); mesh(new T.BoxGeometry(.4, .28, .18), '#e86fa3', 0, .14, 0, bag, .01);
  mesh(new T.BoxGeometry(.08, .06, .19), '#f6d36b', 0, .22, 0, bag);
  var hd = mesh(new T.TorusGeometry(.1, .016, 6, 14, PI), '#f6d36b', 0, .28, 0, bag);
  var flap = new T.Group(); flap.position.set(0, .28, -.09); mesh(new T.BoxGeometry(.4, .02, .18), '#d45a90', 0, 0, .09, flap, .008); bag.add(flap);
  mesh(new T.PlaneGeometry(.34, .14), basic('#1b1220'), 0, .281, 0, bag).rotation.x = -PI/2;
  st.bag = reg(bag); st.flap = flap; st.bagHd = hd;

  /* --- 品物 8 つ（それぞれ底が原点） --- */
  function onigiri(R){
    var g = new T.Group(), inner = new T.Group(), sh = new T.Shape();
    sh.moveTo(0, 1); sh.quadraticCurveTo(.25, .95, .85, -.35); sh.quadraticCurveTo(.95, -.62, .6, -.65); sh.lineTo(-.6, -.65); sh.quadraticCurveTo(-.95, -.62, -.85, -.35); sh.quadraticCurveTo(-.25, .95, 0, 1);
    var rice = mesh(new T.ExtrudeGeometry(sh, { depth:.7, bevelEnabled:true, bevelSize:.12, bevelThickness:.12, bevelSegments:3 }), '#fbfaf2', 0, 0, -.35, inner, .015);
    mesh(new T.BoxGeometry(1.05, .62, .98), '#1f2a22', 0, -.42, 0, inner);
    var tara = mesh(new T.SphereGeometry(.26, 12, 8), '#ff8a8a', 0, .2, .45, inner, .01); tara.scale.set(1.3, .7, .6);
    inner.scale.setScalar(R); inner.position.y = .78*R; g.add(inner); return g;
  }
  function gyudon(){
    var g = new T.Group();
    mesh(new T.CylinderGeometry(.36, .2, .24, 18), '#22305a', 0, .12, 0, g, .012);
    mesh(new T.CylinderGeometry(.37, .37, .03, 18), '#c9a227', 0, .24, 0, g);
    var beef = mesh(new T.SphereGeometry(.33, 14, 8, 0, PI*2, 0, PI/2), '#8a4b2a', 0, .24, 0, g); beef.scale.y = .45;
    var gin = mesh(new T.SphereGeometry(.08, 8, 6), '#ff7a8a', .12, .37, .06, g); gin.scale.y = .5;
    return g;
  }
  function gift(){
    var g = new T.Group(); mesh(new T.BoxGeometry(.6, .5, .6), '#ff8fb6', 0, .25, 0, g, .012);
    mesh(new T.BoxGeometry(.62, .51, .1), '#ffd23f', 0, .25, 0, g); mesh(new T.BoxGeometry(.1, .51, .62), '#ffd23f', 0, .25, 0, g);
    [-1, 1].forEach(function(s){ var b = mesh(new T.TorusGeometry(.11, .04, 6, 12), '#ffd23f', s*.11, .56, 0, g, .006); b.rotation.y = s*.5; });
    return g;
  }
  function board(){
    var g = new T.Group(); mesh(new T.BoxGeometry(2.4, .08, 1.5), '#9aa3b5', 0, .04, 0, g, .014); mesh(new T.BoxGeometry(2.2, .09, 1.3), '#fbfbf8', 0, .045, 0, g);
    var t = api.text('本日の議題', .3, '#e8434f'); t.rotation.x = -PI/2; t.position.set(-.45, .095, -.3); g.add(t);
    [-1, 1].forEach(function(s){ mesh(new T.BoxGeometry(.06, .06, .5), '#7b8193', s*1.0, .04, .95, g); });
    return g;
  }
  function copier(){
    var g = new T.Group(); mesh(new T.BoxGeometry(.95, .7, .75), '#dfe3ea', 0, .35, 0, g, .014);
    mesh(new T.BoxGeometry(.97, .09, .77), '#3a3f52', 0, .745, 0, g, .01);
    mesh(new T.BoxGeometry(.5, .04, .4), '#dfe3ea', .7, .5, 0, g, .008); mesh(new T.BoxGeometry(.4, .015, .3), '#ffffff', .72, .53, 0, g);
    mesh(new T.BoxGeometry(.3, .12, .02), '#22305a', -.2, .55, .385, g); mesh(new T.BoxGeometry(.06, .06, .02), '#4fe07a', .3, .55, .385, g);
    return g;
  }
  function desk(){
    var g = new T.Group(); mesh(new T.BoxGeometry(1.8, .09, .85), '#6b4a32', 0, .7, 0, g, .014);
    [-1, 1].forEach(function(s){ mesh(new T.BoxGeometry(.07, .66, .8), '#58391f', s*.84, .33, 0, g, .01); });
    mesh(new T.BoxGeometry(.5, .52, .78), '#58391f', .56, .4, 0, g, .01); [0, 1, 2].forEach(function(i){ mesh(new T.BoxGeometry(.2, .03, .02), '#c9a227', .56, .22 + i*.17, .4, g); });
    var np = mesh(new T.BoxGeometry(.5, .14, .08), '#1b2130', -.3, .82, .2, g); var nt = api.text('社長', .11, '#f6d36b'); nt.position.set(-.3, .82, .245); g.add(nt);
    return g;
  }
  function chair(){
    var g = new T.Group(), bl = '#2a2d3a', si = '#9aa3b5';
    mesh(new T.CylinderGeometry(.03, .03, .5, 8), si, 0, .27, 0, g); mesh(new T.BoxGeometry(.66, .12, .64), bl, 0, .58, 0, g, .012);
    mesh(new T.BoxGeometry(.66, .85, .1), bl, 0, 1.05, -.29, g, .012);
    [-1, 1].forEach(function(s){ mesh(new T.BoxGeometry(.07, .05, .46), bl, s*.36, .8, 0, g, .008); });
    for (var i = 0; i < 5; i++){ var a = i*PI*2/5, l = mesh(new T.BoxGeometry(.05, .04, .4), si, Math.sin(a)*.19, .03, Math.cos(a)*.19, g); l.rotation.y = a; }
    return g;
  }
  st.items = [onigiri(.2), gyudon(), gift(), onigiri(.95), board(), copier(), desk(), chair()].map(reg);
  st.items[7].scale.setScalar(1.15);

  /* --- 社長（正座で降ってくる） --- */
  st.kun = null; try { st.kun = api.puppet('kunchi'); } catch(e){}
  if (st.kun && st.kun.obj) st.kun.obj.visible = false;

  /* --- 光・爆発・背景 --- */
  function starShape(n, r0){ var s = new T.Shape(); for (var i = 0; i < n*2; i++){ var r = i % 2 ? r0 : 1, a = PI/2 + i*PI/n; if (i) s.lineTo(Math.cos(a)*r, Math.sin(a)*r); else s.moveTo(Math.cos(a)*r, Math.sin(a)*r); } s.closePath(); return new T.ShapeGeometry(s); }
  function layered(geo, cols, scs, dt){ var g = new T.Group(); cols.forEach(function(c, i){ var m = new T.Mesh(geo, basic(c, { depthTest:!!dt, depthWrite:false, transparent:true })); m.scale.setScalar(scs[i]); m.position.z = i*(dt ? .03 : .002); m.renderOrder = (dt ? 1 : 50) + i; g.add(m); }); return g; }
  var g4 = starShape(4, .16), g12 = starShape(12, .46);
  st.glint = reg(layered(g4, ['#1b2130', '#ffe45c', '#ffffff'], [1.22, 1, .5]));        // 目元のキラーン（暗い縁つき：明るい背景でも見える）
  st.glint2 = reg(layered(g4, ['#1b2130', '#ffe45c', '#ffffff'], [1.22, 1, .5]));       // 空の星
  st.burst = reg(layered(g12, ['#1b2130', '#ffcf3a', '#fff6c8'], [1.1, 1, .62], 1));       // 爆発の形（止めの間に見せる）
  st.flash = reg(new T.Mesh(new T.SphereGeometry(1, 14, 10), basic('#ffffff')));
  st.fire = []; ['#ffb02e', '#ff6a2a', '#ffe45c', '#ff8a2a', '#ffcf3a', '#ff5a2a', '#ffb02e', '#ffe45c', '#ff6a2a', '#ffcf3a', '#ff8a2a', '#fff2b0'].forEach(function(c){ st.fire.push(reg(api.sphere(1, c))); });
  st.smoke = []; ['#3a3a44', '#55505c', '#2b2b33', '#4a4652', '#3a3a44', '#55505c', '#2b2b33', '#4a4652', '#3a3a44'].forEach(function(c){ st.smoke.push(reg(api.sphere(1, c))); });
  st.dust = [reg(api.sphere(1, '#e9e4da')), reg(api.sphere(1, '#e9e4da')), reg(api.sphere(1, '#e9e4da'))];
  // 集中線の背景（カメラに正対させて置く板）
  var c = document.createElement('canvas'); c.width = c.height = 512; var x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 512, 512); x.translate(256, 256);
  for (var i = 0; i < 46; i++){ var a = i/46*PI*2 + hs(i, 3)*.08, w = .018 + hs(i, 7)*.035, r0 = 70 + hs(i, 9)*70; x.fillStyle = i % 2 ? 'rgba(0,0,0,.20)' : 'rgba(0,0,0,.10)'; x.beginPath(); x.moveTo(Math.cos(a)*r0, Math.sin(a)*r0); x.lineTo(Math.cos(a - w)*420, Math.sin(a - w)*420); x.lineTo(Math.cos(a + w)*420, Math.sin(a + w)*420); x.fill(); }
  st.bg = reg(new T.Mesh(new T.PlaneGeometry(1, 1), basic('#ffffff', { map:new T.CanvasTexture(c) })));
  // 流線の背景（横に流れる線。回して縦にも使う）
  var c2 = document.createElement('canvas'); c2.width = c2.height = 512; var x2 = c2.getContext('2d'); x2.fillStyle = '#ffffff'; x2.fillRect(0, 0, 512, 512);
  for (i = 0; i < 70; i++){ x2.fillStyle = i % 3 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.9)'; var yy = hs(i, 11)*512, ww = 120 + hs(i, 12)*380; x2.fillRect(hs(i, 13)*512 - ww/2, yy, ww, 2 + hs(i, 14)*7); }
  st.bg2 = reg(new T.Mesh(new T.PlaneGeometry(1, 1), basic('#ffffff', { map:new T.CanvasTexture(c2) })));
  // 黒帯（カメラのすぐ前に置く 2 枚の板）
  var bars = new T.Group(); [1, -1].forEach(function(sg){ var b = new T.Mesh(new T.PlaneGeometry(1, 1), basic('#0b0d14', { depthTest:false, depthWrite:false, transparent:true })); b.renderOrder = 900; b.userData.sg = sg; bars.add(b); });
  st.bars = reg(bars);
  // 夜空の星
  st.stars = []; for (i = 0; i < 22; i++){ var sm2 = new T.Mesh(g4, basic(i % 4 ? '#ffffff' : '#ffe45c', { depthWrite:false })); st.stars.push(reg(sm2)); }
  st.q = reg(api.text('？', .34, '#ffffff', '#1b2130'));
  st.kotsu = reg(api.text('コツン', .22, '#ffffff', '#1b2130'));
  st.cp = new T.Vector3(); st.ct = new T.Vector3(); st.v = new T.Vector3();
  return st;
}

/* カメラ。sv / sh は縦・横の揺れ、roll はダッチアングル（core が対応していれば効く） */
function cam(api, st, px, py, pz, tx, ty, tz, fov, sv, sh, roll){
  sv = sv || 0; sh = sh || 0; st.cp.set(px + sh, py + sv, pz); st.ct.set(tx + sh, ty + sv, tz); st.fov = fov;
  api.cam(px + sh, py + sv, pz, tx + sh, ty + sv, tz, fov, roll || 0);
}
/* 注視点のまわりを回るカメラ（a：角度。0 が正面、＋で右へ回り込む） */
function orbit(api, st, tx, ty, tz, a, r, h, fov, sv, sh, roll){ cam(api, st, tx + Math.sin(a)*r, ty + h, tz + Math.cos(a)*r, tx, ty, tz, fov, sv, sh, roll); }
/* 背景の板：注視点の奥 dist に、カメラへ正対させて置く */
function backdrop(st, b, dist, color, rot){
  var v = st.v.copy(st.ct).sub(st.cp), L = v.length(); v.normalize();
  b.position.copy(st.ct).addScaledVector(v, dist); b.lookAt(st.cp); b.rotateZ(rot || 0);
  var h = 2*Math.tan(st.fov*PI/360)*(L + dist)*3.2; b.scale.set(h, h, 1); b.material.color.set(color); b.visible = true;
}
/* 黒帯：amt 1 でシネスコ、0 で無し */
function bars(api, st, amt){
  if (api.bars){ api.bars(amt); return; }
  var g = st.bars; if (amt <= 0){ g.visible = false; return; }
  var v = st.v.copy(st.ct).sub(st.cp).normalize(), D = .5, hh = D*Math.tan(st.fov*PI/360);
  g.visible = true; g.position.copy(st.cp).addScaledVector(v, D); api.face(g);
  for (var i = 0; i < 2; i++){ var b = g.children[i], sg = b.userData.sg; b.scale.set(hh*8, hh, 1); b.position.set(0, sg*(hh*(1 - .22*amt) + hh*.5), 0); }
}
function face(o, cp){ o.quaternion.identity(); o.lookAt(cp); }
function put(api, F, x, y, dir, s, z){ api.place(F, x, y, dir, s == null ? 1 : s, z || 0); F.obj.visible = true; F.obj.rotation.z = 0; }
function setFace(F, name){ try { if (F.faceNow !== name){ F.faceNow = name; F.ud && F.ud.setFace && F.ud.setFace(name); } } catch(e){} }
function seiza(P){
  var J = P.J; if (!J || !J.lHip) return 0;
  ['l', 'r'].forEach(function(s){ J[s + 'Hip'].rotation.set(-1.5, 0, 0); J[s + 'Kn'].rotation.set(2.65, 0, 0); });
  if (J.body) J.body.position.y = 0;
  return (P.u && P.u.L) || .8;
}
var REST = [                                   // 積まれたときの置き場所 [x（山の中心から）, y, z, 傾き z, 傾き x]
  [1.15, 0, .25, 0, 0], [-1.05, 0, .3, 0, 0], [-.3, .22, 0, .1, 0], [.28, .2, -.05, -.08, 0],
  [0, 1.72, 0, .16, .5], [-.28, 1.95, 0, -.1, 0], [.1, 2.68, 0, .07, 0], [0, 3.46, 0, -.03, 0] ];
var RAIN = [[1, F_RAIN + 5, 1.25], [2, F_RAIN + 9, -1.15], [5, F_RAIN + 13, 2.4]];   // 最後に降ってくる品物 [番号, 着地, キラリからの x]
var AX = -1.4, BX = 1.3, PX = 1.4, BAGX = -.65, SEAT = 3.46 + .64*1.15;

/* ---------- 物と人の位置：カメラに関係なく f だけで決まる ---------- */
function world(api, st, f, A, B){
  var i, t, K = st.kun, HB = B.H || 1.6, headY = HB, W = { headY:headY };
  var nLanded = 0; for (i = 0; i < 8; i++) if (f >= LAND[i]) nLanded = i + 1;
  var lastL = nLanded ? LAND[nLanded - 1] : -99; W.n = nLanded; W.lastL = lastL;
  var nxt = -1; for (i = 1; i < 8; i++) if (f < LAND[i]){ nxt = i; break; }
  var toL = nxt > 0 ? LAND[nxt] - f : 99, sinceL = f - lastL;
  var stop = f >= F_HIT && f < F_REL, kS = seg(f, F_HIT, F_REL), tRel = (f - F_REL)/60;
  /* --- 品物 --- */
  var wobAmp = f < LAND[3] ? 0 : f < F_SILENT ? lerp(.006, .04, seg(f, LAND[3], F_SILENT)) : 0;
  var wob = Math.sin(f*.55)*wobAmp + (f >= LAND[7] && f < F_SILENT ? Math.sin(f*.21)*.03 : 0);
  var pileSq = nLanded > 2 ? punch(f, lastL, 7) : 0;
  for (i = 0; i < 8; i++){
    var it = st.items[i], R = REST[i], L = LAND[i], T0 = L - (i ? 16 : 22);
    if (f < T0 || f >= F_SKY) continue;
    it.visible = true; it.rotation.set(0, 0, 0); it.scale.setScalar(i === 7 ? 1.15 : 1);
    var rx = R[0], ry = R[1], rz = R[2], hx = BX, hy = headY + .02;
    if (i === 0 && f < L1 + 14){ var q0 = seg(f, L1, L1 + 14); rx = lerp(hx - PX, R[0], q0); ry = lerp(hy, 0, q0*q0) + Math.sin(q0*PI)*.7; rz = lerp(0, R[2], q0); it.rotation.z = -q0*7;
      if (f >= LAND[0] && f < L1){ var bn = punch(f, LAND[0], 12); ry += Math.sin(bn*PI)*.22; it.rotation.z = Math.sin(bn*PI*2)*.25; } }
    if (i === 1 && f < L2 + 10){ var q1 = seg(f, L2, L2 + 10); rx = lerp(hx - PX, R[0], q1); ry = lerp(hy - .1, 0, q1*q1) + Math.sin(q1*PI)*.4; rz = lerp(0, R[2], q1); it.rotation.z = lerp(PI, PI*2, q1); }
    if (f < L){                                   // バッグから小さく出て、飛びながら本来の大きさになる（ありえない物理）
      t = seg(f, T0, L); var sy = .3, tx2 = PX + rx, pk = Math.max(ry, sy) + (i ? 1.6 + i*.25 : 1.2);
      it.position.set(lerp(BAGX, tx2, t), lerp(sy, ry, t) + Math.sin(t*PI)*(pk - Math.max(ry, sy))*.9, lerp(.1, rz, t));
      it.scale.multiplyScalar(lerp(.12, 1, outC(seg(t, 0, .6)))); it.rotation.z = (1 - t)*(i % 2 ? 5 : -6) + (i === 1 ? PI*t : 0);
      continue;
    }
    var ww = ry > .5 ? wob : 0, cw = Math.cos(ww), sw = Math.sin(ww), wx = rx*cw - ry*sw, wy = rx*sw + ry*cw;
    it.position.set(PX + wx, wy - pileSq*.05*Math.min(1, ry), rz);
    it.rotation.z = R[3] + ww; if (i === 1 && f < L2) it.rotation.z += PI; it.rotation.x = R[4];
    var sq = punch(f, L, 7); sq = sq*sq; it.scale.x *= 1 + sq*.28; it.scale.z *= 1 + sq*.28; it.scale.y *= 1 - sq*.4 - pileSq*.05;
    if (stop){ var kk = 1 - kS, jl = .09*kk + .02;   // 止め：山の中心から外へふくらみ、細かく震える（大→小）
      it.position.x += wx*.16 + (hs(f, i) - .5)*jl; it.position.y += (wy - 1.6)*.16 + .12 + (hs(f, i + 20) - .5)*jl; it.scale.multiplyScalar(1.08); }
    if (f >= F_REL){                              // 解放：四方へ飛ぶ（初速＋一定の重力）
      var ang = PI*(.12 + .76*((i*.37 + .13) % 1)), sp = 9 + hs(i, 5)*6, vx = Math.cos(ang)*sp*(i % 2 ? 1 : -1), vy = Math.sin(ang)*sp + 3;
      it.position.set(PX + wx + vx*tRel, Math.max(-3, wy + vy*tRel - 11*tRel*tRel), rz + (hs(i, 8) - .5)*6*tRel);
      it.rotation.z += tRel*(8 + i*1.7)*(i % 2 ? 1 : -1); it.rotation.x += tRel*5;
    }
  }
  if (f >= F_RAIN) for (i = 0; i < RAIN.length; i++){   // 最後に降ってくる
    var rr = RAIN[i], ri = st.items[rr[0]], tl = seg(f, rr[1] - 12, rr[1]), sq2 = punch(f, rr[1], 7); if (f < rr[1] - 12) continue;
    ri.visible = true; ri.scale.set(1 + sq2*.3, 1 - sq2*.4, 1 + sq2*.3); ri.position.set(AX + rr[2], (1 - tl*tl)*7, -.5 + i*.25); ri.rotation.set(0, i*.7, (1 - tl)*4);
  }
  /* --- バッグ --- */
  var bg = st.bag;
  if (f >= F_BAG && f < F_HIT){ bg.visible = true; bg.rotation.set(0, .35, 0);
    if (f < F_PUT){ bg.position.set(AX + .52, 1.02, .12); bg.scale.setScalar(1); st.flap.rotation.x = 0; }
    else { var bq = punch(f, F_PUT, 8), th = f >= F_THROB && f < F_THROB + 10 ? 1 + Math.abs(Math.sin((f - F_THROB)*.9))*.28 : 1, spit = toL <= 16 && f >= F_THROB + 10 ? punch(f, LAND[nxt] - 16, 6) : 0;
      bg.position.set(BAGX, 0, .1); bg.scale.set((1 + bq*.4 + spit*.5)*th, (1 - bq*.4 - spit*.35)*th, (1 + spit*.5)*th); st.flap.rotation.x = -2.3*outC(seg(f, F_PUT, F_PUT + 4)); } }
  /* --- キラリ --- */
  put(api, A, AX, 0, 1);
  var ap = f < F_BAG ? 'beamW' : f < F_PUT ? 'giftW' : f < F_PUT + 10 ? 'giftH' : f < F_MORE ? 'guard' : f < F_THROB ? 'laughW' : f < F_THROB + 10 ? 'orderW'
    : f < F_SILENT ? (toL <= 16 && toL > 8 ? 'orderW' : toL <= 8 ? 'orderH' : sinceL < 6 ? 'laughH' : f >= LAND[7] + 9 ? 'orderW' : 'laughW')   // 構え→投げ→笑う を 1 フレームで切り替え
    : f < F_FIN ? 'orderW' : f < F_HIT ? 'beamW' : f < F_RAIN ? 'beamH' : f < F_END ? 'laughW' : 'win';
  api.pose(A, ap);
  /* --- 相手 --- */
  if (f < L1){ put(api, B, BX, 0, -1); api.pose(B, 'guard'); if (f < F_BAG) B.obj.visible = false; if (f >= LAND[0]){ var bs = punch(f, LAND[0], 5); B.obj.scale.set(1 + bs*.06, 1 - bs*.1, 1 + bs*.06); }
    if (f >= LAND[0] + 4){ setFace(B, 'surprise'); try { B.J.head.rotation.z += .32*outC(seg(f, LAND[0] + 4, LAND[0] + 10)); } catch(e){} } }
  else if (f < L2){ put(api, B, BX + decay(f, L1, 10, .07), 0, -1); api.pose(B, f < L1 + 12 ? 'hitH' : 'hitL'); }
  else if (f < F_HIT){ put(api, B, BX + .75 + decay(f, lastL, 8, .05 + nLanded*.008), 0, -1); api.pose(B, f < L2 + 6 ? 'zukko' : 'down'); }
  else if (f < F_SKY){ var amp = stop ? lerp(.16, .04, kS) : 0, tr = Math.max(0, tRel);      // 止め：弾き出された形で大きく震える → 真上へ
    put(api, B, PX + 1.75 + (stop ? ((f % 2) ? 1 : -1)*amp : 0) + tr*.8, 2.5 + tr*26 + (stop ? (hs(f, 3) - .5)*amp : 0), -1, 1, .5); api.pose(B, 'hitH'); setFace(B, 'surprise');
    if (!stop) B.obj.rotation.z = -(f - F_REL)*.75; W.by = 2.5 + tr*26; W.bxx = PX + 1.75 + tr*.8; }
  else B.obj.visible = false;
  /* --- 社長 --- */
  if (K && K.obj){ K.obj.visible = false;
    var ky = null, kx = PX, kz = .05, krz = 0, land = 0, yei = f >= F_KUN + 6;
    if (f >= F_KD && f < F_HIT){ ky = lerp(8.2, SEAT, outC(seg(f, F_KD, F_KUN))*.35 + inQ(seg(f, F_KD, F_KUN))*.65); land = punch(f, F_KUN, 8); }
    else if (stop) ky = SEAT + .5;
    else if (f >= F_REL && f < F_SKY){ ky = SEAT + .5 + tRel*9 - 6*tRel*tRel; kx = PX - .2 - tRel*7.5; krz = tRel*2.2; }
    else if (f >= F_KR - 14){ var tk = seg(f, F_KR - 14, F_KR); ky = (1 - tk*tk)*7; kx = AX + .95; kz = -.9; land = punch(f, F_KR, 8); }
    if (ky != null){ api.place(K, kx, 0, 1, 1); api.pose(K, yei ? 'yeiW' : 'guard'); var Lg = seiza(K);
      K.obj.position.set(kx, ky + .13 - Lg, kz); K.obj.rotation.set(0, -.35, krz); K.obj.scale.set(1 + land*.18, 1 - land*.22, 1 + land*.18);
      if (f >= F_KUN && f < F_HIT) st.items[7].scale.y *= 1 - land*.2; }
    W.ky = ky; }
  W.stop = stop; W.kS = kS; W.tRel = tRel; W.toL = toL;
  return W;
}

/* 爆発：止めの間は形を見せ、解放で 閃光 → 爆炎 → 黒煙 */
function explosion(api, st, f, W){
  var i, ex = PX, ey = 2.1;
  if (W.stop || f < F_REL + 6){ var br = st.burst; br.visible = true; br.position.set(ex, ey + .2, -1.6); face(br, st.cp); br.rotateZ(f*.09); br.scale.setScalar(W.stop ? lerp(2.6, 4.4, outC(W.kS)) + (f % 2)*.18 : 4.6 + (f - F_REL)*.9); }
  if (W.stop){ var fl0 = st.flash; fl0.visible = true; fl0.position.set(ex, ey, -.9); fl0.scale.setScalar(lerp(.3, .9, W.kS)); return; }
  var fl = st.flash, tf = seg(f, F_REL, F_REL + 5); if (tf < 1){ fl.visible = true; fl.position.set(ex, ey, .2); fl.scale.setScalar(lerp(1.0, 3.2, outC(tf))*(1 - tf*tf*.6)); }
  for (i = 0; i < st.fire.length; i++){ var fi = st.fire[i], t3 = seg(f, F_REL + 1 + (i % 3), F_REL + 24 + (i % 3)*2), a3 = i/st.fire.length*PI*2 + .4; if (t3 <= 0 || t3 >= 1) continue;
    var rr = (i % 2 ? 1 : .5)*(.8 + hs(i, 6)*.4); fi.visible = true; fi.position.set(ex + Math.cos(a3)*outC(t3)*2.9*rr, ey + Math.sin(a3)*outC(t3)*2.2*rr + t3*.6, .1 + (i % 3)*.3);
    fi.scale.setScalar((.5 + hs(i, 2)*.55)*Math.sin(Math.min(1, t3*1.25)*PI*.5)*(1 - inQ(seg(t3, .55, 1)))); }
  for (i = 0; i < st.smoke.length; i++){ var sm = st.smoke[i], t4 = seg(f, F_REL + 8 + (i % 4)*2, F_SKY + 6), a4 = i/st.smoke.length*PI*2 + 1.1; if (t4 <= 0 || t4 >= 1) continue;
    sm.visible = true; sm.position.set(ex + Math.cos(a4)*(.8 + outC(t4)*1.9), ey - .4 + Math.sin(a4)*(.5 + outC(t4)*.9) + t4*2.2, -.2 + (i % 3)*.25);
    sm.scale.setScalar((.5 + hs(i, 4)*.5)*outC(seg(t4, 0, .35))*(1 - inQ(seg(t4, .6, 1))*.7)); }
}
function glintAt(st, g, x, y, z, sc, rot){ g.visible = true; g.position.set(x, y, z); face(g, st.cp); g.rotateZ(rot); g.scale.setScalar(sc); }

function draw(api, st, f, A, B, o){
  var i, t, k, sv = 0, sh = 0;
  for (i = 0; i < st.objs.length; i++) st.objs[i].visible = false;
  api.tint(null, 0);
  /* ================= 音（通過した瞬間に 1 回） ================= */
  if (api.cross(0)) api.sfx('cutin');
  if (api.cross(5)){ api.sfx('chime'); api.hit('star'); }
  if (api.cross(F_PUT)) api.sfx('unlock');
  if (api.cross(LAND[0] - 22)) api.blip && api.blip(880, .08, 'triangle', .25);
  if (api.cross(LAND[0])){ api.hit('lt'); api.blip && api.blip(1320, .06, 'square', .2); }
  if (api.cross(LAND[0] + 10)) api.sfx('doubt');
  if (api.cross(F_THROB)) api.sfx('tension');
  for (i = 1; i < 8; i++) if (api.cross(LAND[i])){
    api.hit(i < 3 ? 'lt' : i < 6 ? 'md' : 'hv');
    if (api.blip) api.blip(330*Math.pow(2, i/6), .09, 'square', .22); else api.sfx('cursor');
    if (i >= 5) api.sfx('step_heavy');
  }
  // F_SILENT〜F_FIN（316〜406）は無音（社長の着地も鳴らさない）
  if (api.cross(F_FIN + 3)){ api.sfx('chime'); api.hit('star'); }
  if (api.cross(F_HIT)){ api.hit('hv'); api.sfx('explosion'); }
  if (api.cross(F_REL)){ api.hit('hv'); api.sfx('whistle_fall'); }
  if (api.cross(F_STAR)){ api.sfx('chime'); api.hit('star'); }
  for (i = 0; i < RAIN.length; i++) if (api.cross(RAIN[i][1])) api.hit(i === 2 ? 'hv' : 'md');
  if (api.cross(F_END)){ api.hit('md'); api.sfx('confirm'); }

  var W = world(api, st, f, A, B), K = st.kun, hy = W.headY, bar = 1;
  var cnt = function(cx, cy){ if (W.n >= 2){ var hot = W.n >= 7 ? '#ff5a4a' : W.n >= 4 ? '#ffd23f' : '#ffffff'; api.ui('k_cnt', W.n + ' 品', 'big', cx || 50, cy || 22, { color:hot, scale:1.5 + W.n*.06 + punch(f, W.lastL, 6)*.9, rot:W.n % 2 ? -5 : 5 }); } };
  var land = decay(f, W.lastL, 9, .018 + W.n*.012);

  /* ================= カメラ（10 カット。1 カットの中でゆっくり動かす） ================= */
  if (f < F_BAG){        /* 1 カットイン：目の超アップから、ゆっくり引いて胸から上へ。黒帯が閉じる */
    A.obj.rotation.y = .3; k = api.ease(seg(f, 6, 44));
    cam(api, st, AX + lerp(.3, .4, k), 1.51, lerp(1.2, 2.15, k), AX + lerp(.08, .02, k), lerp(1.5, 1.43, k), lerp(.1, 0, k), lerp(15, 24, k));
    backdrop(st, st.bg, 1.2, '#ff86ad', f*.012); bar = seg(f, 0, 6);
    t = punch(f, 4, 12); if (t > 0) glintAt(st, st.glint, AX + .1, 1.5, .3, .05*Math.sin((1 - t)*PI) + .015, f*.3);
    if (f < 2) api.tint('#ffffff', .7 - f*.3);
    if (f >= 5){ api.ui('k_line', 'なんでも出ます', 'big', 50, 78, { color:'#ffffff', rot:-3, scale:1 + punch(f, 5, 6)*.9 });
      api.ui('k_kira', 'キラーン✨', 'mid', 74, 24, { color:'#ffe45c', rot:8, scale:1.3 }); }
  }
  else if (f < F_MORE){  /* 2 つかみ：バッグを置く → 飛ぶおにぎりを横へ追う → コツン、きょとんへ寄る */
    var pp = api.ease(seg(f, 64, 100)), pz = api.ease(seg(f, 86, 122)), dr = seg(f, F_BAG, F_MORE); sv = decay(f, LAND[0], 6, .03);
    cam(api, st, lerp(-1.5, BX - 1.1, pp), lerp(.95, hy*.95, pp), lerp(4.7, 3.0, pz) - dr*.2, lerp(-1.4, BX - .05, pp), lerp(.78, hy*.93, pp), 0, lerp(28, 25, pz), sv);
    if (f >= LAND[0] && f < LAND[0] + 22){ var kt = st.kotsu; kt.visible = true; kt.position.set(BX - .62, hy + .22 + seg(f, LAND[0], LAND[0] + 22)*.1, .4); face(kt, st.cp); kt.rotateZ(.15); kt.scale.setScalar(.8 + punch(f, LAND[0], 5)*.6); }
    if (f >= LAND[0] + 8){ var qm = st.q; qm.visible = true; qm.position.set(BX + .42, hy + .3, .3); face(qm, st.cp); qm.rotateZ(Math.sin(f*.2)*.12 - .2); qm.scale.setScalar(back(seg(f, LAND[0] + 8, LAND[0] + 15))*.8); }
  }
  else if (f < C4){      /* 3 2人「まだ出ますよ〜www」→ バッグがふくらむ → 牛丼、箱。ゆっくり右へ流しながら寄る */
    k = seg(f, F_MORE, C4); cam(api, st, -.4 + k*.8, 1.25, 6.5 - k*.4, -.2 + k*.7, 1.1, 0, 28, land);
    if (f >= F_MORE + 2 && f < F_MORE + 46) api.ui('k_more', 'まだ出ますよ〜www', 'mid', 32, 26, { color:'#ffd6e4', rot:-4, scale:1.2 });
    cnt();
  }
  else if (f < C5){      /* 4 床からのあおり：巨大おにぎり、ホワイトボード、コピー機。少しずつ上がる */
    k = seg(f, C4, C5); cam(api, st, PX - 3.0 - k*.3, .22 + k*.25, 3.7 + k*.2, PX - .1, 1.4 + k*.7, 0, 44, land*.6); cnt();
  }
  else if (f < F_SILENT){ /* 5 上がりながら引く：机、椅子 → ぐらつく山を回り込む「8品」「あ、あと」 */
    k = outC(seg(f, C5, C5 + 34)); var k5 = seg(f, C5, F_SILENT);
    orbit(api, st, PX - .4, lerp(2.0, 2.65, k), 0, lerp(-.5, .15, k5), lerp(10, 13.5, k), lerp(-.3, .1, k), 30, land, f >= LAND[7] ? Math.sin(f*1.7)*.02 : 0); cnt(76, 34);   // 黒帯の分だけ広く撮る（山のてっぺんと足もとが切れない）
    if (f >= F_SILENT - 42) api.ui('k_ato', 'あ、あと', 'mid', 24, 64, { color:'#ffd6e4', scale:1.2 });
  }
  else if (f < F_FIN){   /* 6 無音：根元からてっぺんへなめ上げる → 逆光の中を社長が正座で降りて着地 →「イェイ🤟」へゆっくり寄る */
    k = api.ease(seg(f, F_SILENT, F_SILENT + 36)); var k6 = seg(f, F_KUN, F_FIN);
    cam(api, st, PX - 1.7 + k6*.3, lerp(.8, 3.5, k), 4.4 - k*.5 - k6*.9, PX, lerp(1.0, 4.6, k) + k6*.25, 0, 32 - k6*5);
    backdrop(st, st.bg, 6, '#fff1d6', f*.004); bar = 1 + seg(f, F_SILENT, F_SILENT + 12)*.5; api.tint('#1b2130', .12);
    if (f >= F_KUN && f < F_KUN + 14) for (i = 0; i < 2; i++){ var du = st.dust[i], dt2 = seg(f, F_KUN, F_KUN + 14); du.visible = true; du.position.set(PX + (i ? 1 : -1)*(.35 + dt2*.5), SEAT + .05 + dt2*.1, .3); du.scale.setScalar(.16*Math.sin(dt2*PI)); }
    if (f >= F_KUN + 2) api.ui('k_yei', 'イェイ🤟', 'line', 70, 30, { scale:1.5 });
  }
  else if (f < F_HIT){   /* 7 決めの構え：暗い中でウインクの超アップ。ゆっくり寄る */
    A.obj.rotation.y = .3; k = seg(f, F_FIN, F_HIT);
    cam(api, st, AX + .32, 1.5, 1.6 - k*.3, AX + .04, 1.46, 0, 20);
    backdrop(st, st.bg, 1.1, '#1b2130', f*.02); bar = 1.5;
    if (f >= F_FIN + 3){ glintAt(st, st.glint, AX + .1, 1.5, .3, .02 + back(seg(f, F_FIN + 3, F_FIN + 15))*.03 + Math.sin(f*.5)*.004, f*.15);
      api.ui('k_kira2', 'キラーン✨', 'big', 50, 78, { color:'#ffe45c', rot:-4, scale:1 + punch(f, F_FIN + 3, 6)*.6 }); }
  }
  else if (f < F_SKY){   /* 8 止め（20F）：ズームの一撃、明暗のフラッシュ、縦揺れ → 同じカメラのまま引いて爆発（横揺れ）。空が夜へ */
    explosion(api, st, f, W);
    if (f < F_REL){ sv = decay(f, F_HIT, 20, .22);
      cam(api, st, -.3, 1.0, lerp(10.4, 10.0, W.kS), .55, 2.5, 0, lerp(19, 28, outC(seg(f, F_HIT, F_HIT + 5))), sv);
      if (f < F_HIT + 8) api.tint(['#ffffff', '#1b2130', '#ffffff', '#ffcf3a'][((f - F_HIT) >> 1) % 4], .6); }
    else { sh = decay(f, F_REL, 22, .2); k = outC(seg(f, F_REL, F_SKY));
      cam(api, st, -.3, 1.0 + k*.6, 10.0 + k*2.4, .55, 2.5 + k*1.2, 0, 28 + k*4, 0, sh);
      if (f < F_REL + 4) api.tint((f - F_REL) < 2 ? '#ffffff' : '#1b2130', .5);
      else if (f < F_REL + 12) api.tint('#ff8a2a', .12);
      else api.tint('#141a3c', seg(f, F_REL + 12, F_SKY)*.4); }
    if (f < F_SKY - 2) api.ui('k_don', 'ドーン', 'big', 26, 26, { color:'#ffffff', rot:-8 + (f < F_REL ? ((f % 2) ? 2 : -2) : 0), scale:1.3 });
  }
  else if (f < F_RAIN){  /* 9 夜空：点になって、星 */
    A.obj.visible = false; k = seg(f, F_SKY, F_RAIN);
    cam(api, st, 0, 1.6, 9.5, .3, 10.2 + k*.5, -6, 30);
    backdrop(st, st.bg, 30, '#141a3c', 0);
    var bq = st.bg.quaternion, bp = st.bg.position;
    for (i = 0; i < st.stars.length; i++){ var s1 = st.stars[i], tw = .5 + .5*Math.sin(f*.3 + i*1.7); s1.visible = true; s1.position.set((hs(i, 1) - .5)*34, (hs(i, 2) - .5)*17, .3).applyQuaternion(bq).add(bp); s1.quaternion.copy(bq); s1.rotateZ(i); s1.scale.setScalar((.12 + hs(i, 3)*.22)*(.5 + tw*.5)); }
    var sx = .9, syy = 13.6, t5 = seg(f, F_SKY, F_STAR);
    if (t5 < 1){ var d0 = st.flash; d0.visible = true; d0.position.set(sx - (1 - t5)*.8, syy - (1 - outC(t5))*5.5, -6); d0.scale.setScalar(lerp(.3, .03, t5)); }
    else { var t6 = seg(f, F_STAR, F_RAIN), sc6 = t6 < .2 ? back(t6/.2)*3.0 : lerp(3.0, 1.1, seg(t6, .2, 1)) + Math.sin(f*.5)*.12;
      glintAt(st, st.glint2, sx, syy, -6, sc6, f*.12);
      api.ui('k_kira3', 'キラーン✨', 'big', 50, 66, { color:'#ffe45c', rot:-3, scale:1 + punch(f, F_STAR, 6)*.9 });
      if (f < F_STAR + 3) api.tint('#ffffff', .5 - (f - F_STAR)*.15); }
  }
  else {                 /* 10 品物と社長が降ってくる → 決めポーズ（ここで背景が変わる）。ゆっくり回り込みながら寄る。技名 */
    k = seg(f, F_RAIN, LEN); for (i = 0; i < RAIN.length; i++) sv += decay(f, RAIN[i][1], 7, .05);
    if (f >= F_END) A.obj.rotation.y = .28;
    orbit(api, st, AX + .2, 1.0, 0, lerp(.5, .1, api.ease(k)), lerp(5.4, 4.2, k), .12, 30, sv);
    if (f >= F_END){ backdrop(st, st.bg, 2.2, '#ff86ad', f*.012);
      api.ui('k_name', (o && o.name) || 'だいたい全部出ます', 'mid', 50, 74, { color:'#ffffff', rot:-2, scale:1.5 });
      api.ui('k_dmg', '-' + ((o && o.dmg) || 400), 'big', 50, 86, { color:'#ff5a4a', rot:-4, scale:1.3 + punch(f, F_END, 6)*1.2 });
      if (f < F_END + 2) api.tint('#ffffff', .4); }
  }
  bars(api, st, bar);
}

function clear(api, st){
  for (var i = 0; i < st.objs.length; i++) st.objs[i].visible = false;
  if (st.kun && st.kun.obj){ st.kun.obj.visible = false; st.kun.obj.scale.set(1, 1, 1); st.kun.obj.rotation.set(0, 0, 0); }
  api.tint(null, 0); if (api.bars) api.bars(0);
}

(window.FIGHT_CINE = window.FIGHT_CINE || {}).kirari = {
  name: 'だいたい全部出ます',
  len: LEN,                       // 600：10 秒
  shortLen: 40 + (LEN - F_FIN),   // 234：カットイン 40F ＋ 決め 194F
  finishF: F_FIN,                 // 406：ウインクの超アップから
  build: build, draw: draw, clear: clear
};
})();
