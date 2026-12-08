/* キラリの3本技「だいたい全部出ます」（SUPER-CONTRACT.md の形で登録する）
 *
 * カット割り（60fps、全 420F = 7.0 秒）
 *   0〜 40  カットイン：ウインクの顔アップ「なんでも出ます」、目元にキラーン
 *  40〜 62  バッグを床に置いてパカッ。小さいおにぎりがふわっと出る（引きの横）
 *  62〜 96  相手の頭にコツン。頭に乗ったまま、相手きょとん「？」（相手に寄る）
 *  96〜120  溜め：「まだ出ますよ〜www」バッグがふくらむ
 * 120〜170  1段目：牛丼（頭にかぶる）・プレゼント箱（倒れる）    横の2人
 * 170〜214  2段目：巨大おにぎり・ホワイトボード・コピー機        床からのあおり
 * 214〜252  3段目：社長机・社長椅子、山がぐらぐら「8品」         大きく引く
 * 252〜310  無音：山のてっぺんの寄り。社長が正座のまま降ってきて着地「イェイ🤟」
 * 310〜318  決め：ウインクの寄り「キラーン✨」
 * 318〜338  止め（20F）：山がふくらんだ形で止まり、相手が大きく震える。明暗のフラッシュ、縦揺れ
 * 338〜372  爆発：閃光→爆炎→黒煙。品物が四方へ、相手は真上へ、社長は正座のまま斜めへ。横揺れ
 * 372〜394  空：相手が点になって星「キラーン✨」
 * 394〜420  キラリの決めポーズ「だいたい全部出ます -400」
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

/* 品物が積まれる瞬間（0 番の小さいおにぎりは 72F のコツン） */
var LAND = [72, 138, 160, 179, 195, 209, 221, 231];
var F_SILENT = 252, F_KUN = 280, F_FIN = 310, F_HIT = 318, F_REL = 338, F_SKY = 372, F_END = 394, LEN = 420;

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
  st.q = reg(api.text('？', .34, '#ffffff', '#1b2130'));
  st.kotsu = reg(api.text('コツン', .22, '#ffffff', '#1b2130'));
  st.cp = new T.Vector3(); st.ct = new T.Vector3(); st.v = new T.Vector3();
  return st;
}

/* カメラ。sv / sh は縦・横の揺れ（すでに計算した値を足すだけ） */
function cam(api, st, px, py, pz, tx, ty, tz, fov, sv, sh){
  sv = sv || 0; sh = sh || 0; st.cp.set(px + sh, py + sv, pz); st.ct.set(tx + sh, ty + sv, tz); st.fov = fov;
  api.cam(px + sh, py + sv, pz, tx + sh, ty + sv, tz, fov);
}
/* 背景の板：注視点の奥 dist に、カメラへ正対させて置く */
function backdrop(st, dist, color, rot){
  var b = st.bg, v = st.v.copy(st.ct).sub(st.cp), L = v.length(); v.normalize();
  b.position.copy(st.ct).addScaledVector(v, dist); b.lookAt(st.cp); b.rotateZ(rot || 0);
  var h = 2*Math.tan(st.fov*PI/360)*(L + dist)*3.2; b.scale.set(h, h, 1); b.material.color.set(color); b.visible = true;
}
function face(o, cp){ o.quaternion.identity(); o.lookAt(cp); }
function put(api, F, x, y, dir, s){ api.place(F, x, y, dir, s == null ? 1 : s); F.obj.visible = true; F.obj.rotation.z = 0; }
function setFace(F, name){ try { if (F.faceNow !== name){ F.faceNow = name; F.ud && F.ud.setFace && F.ud.setFace(name); } } catch(e){} }
/* 正座：ポーズを当てたあとに脚だけ折る */
function seiza(P){
  var J = P.J; if (!J || !J.lHip) return 0;
  ['l', 'r'].forEach(function(s){ J[s + 'Hip'].rotation.set(-1.5, 0, 0); J[s + 'Kn'].rotation.set(2.65, 0, 0); });
  if (J.body) J.body.position.y = 0;
  return (P.u && P.u.L) || .8;
}

function draw(api, st, f, A, B, o){
  var i, t, k;
  var d = 1, cx = 0;                      // 舞台は core が決めた形（A が左で右向き、B が右で左向き）
  var ax = cx - d*1.4, bx = cx + d*1.3, px = bx + d*.1;   // px：山の中心
  var bagX = ax + d*.75, HB = B.H || 1.6, headY = HB*1.0;
  for (i = 0; i < st.objs.length; i++) st.objs[i].visible = false;
  var K = st.kun; if (K && K.obj) K.obj.visible = false;
  api.tint(null, 0);

  /* ================= 音（通過した瞬間に 1 回） ================= */
  if (api.cross(0)) api.sfx('cutin');
  if (api.cross(14)){ api.sfx('chime'); api.hit('star'); }
  if (api.cross(44)) api.sfx('unlock');
  if (api.cross(50)) api.blip && api.blip(880, .08, 'triangle', .25);
  if (api.cross(72)){ api.hit('lt'); api.blip && api.blip(1320, .06, 'square', .2); }
  if (api.cross(82)) api.sfx('doubt');
  if (api.cross(112)) api.sfx('tension');
  for (i = 1; i < 8; i++) if (api.cross(LAND[i])){
    api.hit(i < 3 ? 'lt' : i < 6 ? 'md' : 'hv');
    if (api.blip) api.blip(330*Math.pow(2, i/6), .09, 'square', .22); else api.sfx('cursor');
    if (i >= 5) api.sfx('step_heavy');
  }
  // 252〜310 は無音（着地も鳴らさない）
  if (api.cross(F_FIN + 3)){ api.sfx('chime'); api.hit('star'); }
  if (api.cross(F_HIT)){ api.hit('hv'); api.sfx('explosion'); }
  if (api.cross(F_REL)){ api.hit('hv'); api.sfx('whistle_fall'); }
  if (api.cross(F_SKY + 10)){ api.sfx('chime'); api.hit('star'); }
  if (api.cross(F_END + 2)){ api.hit('md'); api.sfx('confirm'); }

  /* ================= 山（品物）の位置：どのカットでも f だけで決まる ================= */
  // 山全体のぐらつき（積むほど大きく。無音の間はぴたりと止まる）
  var wobAmp = f < 179 ? 0 : f < F_SILENT ? lerp(.006, .04, seg(f, 179, F_SILENT)) : 0;
  var wob = Math.sin(f*.55)*wobAmp + (f >= 231 && f < F_SILENT ? Math.sin(f*.21)*.03 : 0);
  var REST = [                                   // [x（山の中心から、d を掛ける）, y, z, 傾き z, 傾き x]
    [1.15, 0, .25, 0, 0], [-1.05, 0, .3, 0, 0], [-.3, .22, 0, .1, 0], [.28, .2, -.05, -.08, 0],
    [0, 1.72, 0, .16, .5], [-.28, 1.95, 0, -.1, 0], [.1, 2.68, 0, .07, 0], [0, 3.46, 0, -.03, 0] ];
  var seatY = 3.46 + .64*1.15;                  // 椅子の座面の高さ
  var bulge = f >= F_HIT && f < F_REL ? 1 : 0, tRel = (f - F_REL)/60;
  var nLanded = 0; for (i = 0; i < 8; i++) if (f >= LAND[i]) nLanded = i + 1;
  var lastL = nLanded ? LAND[nLanded - 1] : -99, pileSq = nLanded > 2 ? punch(f, lastL, 7) : 0;   // 積まれた瞬間、山全体が沈む
  for (i = 0; i < 8; i++){
    var it = st.items[i], R = REST[i], L = LAND[i], T0 = L - (i ? 16 : 22);
    if (f < T0) continue;
    it.visible = true; it.rotation.set(0, 0, 0); it.scale.setScalar(i === 7 ? 1.15 : 1);
    var rx = R[0]*d, ry = R[1], rz = R[2];
    // 途中の置き場所：小さいおにぎりは頭の上→牛丼で弾かれて床へ。牛丼は頭の上→相手が倒れたら床へ
    var hx = bx, hy = headY + .02;
    if (i === 0 && f < 138 + 14){ var q0 = seg(f, 138, 152); rx = lerp(hx - px, R[0]*d, q0); ry = lerp(hy, 0, q0*q0) + Math.sin(q0*PI)*.7; rz = lerp(0, R[2], q0); it.rotation.z = -d*q0*7; }
    if (i === 1 && f < 160 + 10){ var q1 = seg(f, 160, 170); rx = lerp(hx - px, R[0]*d, q1); ry = lerp(hy - .1, 0, q1*q1) + Math.sin(q1*PI)*.4; rz = lerp(0, R[2], q1); it.rotation.z = lerp(PI, PI*2, q1); }
    if (f < L){                                   // バッグから飛び出して弧を描く（小さく出て、飛びながら本来の大きさになる：ありえない物理）
      t = seg(f, T0, L); var e = t, sx = bagX, sy = .3;
      var tx2 = px + rx, ty2 = ry, pk = Math.max(ty2, sy) + (i ? 1.6 + i*.25 : 1.2);
      it.position.set(lerp(sx, tx2, e), lerp(sy, ty2, e) + Math.sin(e*PI)*(pk - Math.max(ty2, sy))*.9, lerp(.1, rz, e));
      it.scale.multiplyScalar(lerp(.12, 1, outC(seg(t, 0, .6))));
      it.rotation.z = (1 - t)*(i % 2 ? 5 : -6) + (i === 1 ? PI*t : 0);
      continue;
    }
    // 積まれている：ぐらつきは山の根元を中心に回す
    var cw = Math.cos(wob*(ry > .5 ? 1 : 0)), sw = Math.sin(wob*(ry > .5 ? 1 : 0));
    var wx = rx*cw - ry*sw, wy = rx*sw + ry*cw;
    it.position.set(px + wx, wy - pileSq*.05*Math.min(1, ry), rz);
    it.rotation.z = R[3]*d + (ry > .5 ? wob : 0) + (i === 1 && f < 160 ? PI : 0); it.rotation.x = R[4];
    var sq = punch(f, L, 7); sq = sq*sq;         // 着地のつぶれ：縦に縮んで横に広がる
    it.scale.x *= 1 + sq*.28; it.scale.z *= 1 + sq*.28; it.scale.y *= 1 - sq*.4 - pileSq*.05;
    if (bulge){                                   // 止め：山の中心から外へふくらみ、細かく震える（大→小）
      var kk = 1 - seg(f, F_HIT, F_REL), ox = (px + wx) - px, oy = wy + .4 - 2.0, jl = .09*kk + .02;
      it.position.x += ox*.16 + (hs(f, i) - .5)*jl; it.position.y += oy*.16 + .12 + (hs(f, i + 20) - .5)*jl; it.scale.multiplyScalar(1.08);
    }
    if (f >= F_REL){                              // 解放：四方へ飛ぶ（初速＋一定の重力）
      var ang = PI*(.12 + .76*((i*.37 + .13) % 1)), sp = 9 + hs(i, 5)*6, vx = Math.cos(ang)*sp*(i % 2 ? 1 : -1), vy = Math.sin(ang)*sp + 3;
      it.position.set(px + wx + vx*tRel, Math.max(-3, wy + vy*tRel - 11*tRel*tRel), rz + (hs(i, 8) - .5)*6*tRel);
      it.rotation.z += tRel*(8 + i*1.7)*(i % 2 ? 1 : -1); it.rotation.x += tRel*5;
      if (f >= F_SKY) it.visible = false;
    }
  }

  /* ================= カットごと ================= */
  var sv = 0, sh = 0;
  if (f < 40){
    /* --- カットイン：ウインクの顔アップ --- */
    put(api, A, ax, 0, d); A.obj.rotation.y = .3; api.pose(A, 'beamW'); B.obj.visible = false;
    for (i = 0; i < 8; i++) st.items[i].visible = false;
    var z0 = lerp(1.6, 1, outC(seg(f, 0, 4))) * lerp(1, .93, seg(f, 4, 40));     // 一気に寄ってから、じわっと寄る
    cam(api, st, ax + .4*z0, 1.5, 2.1*z0, ax + .02, 1.43, 0, 24);
    backdrop(st, 1.1, '#ff86ad', f*.012);
    t = punch(f, 14, 16); if (t > 0){ var gl = st.glint; gl.visible = true; gl.position.set(ax + .1, 1.5, .3); face(gl, st.cp); gl.rotateZ(f*.25); gl.scale.setScalar(.17*Math.sin(Math.min(1, (1 - t)*2.2)*PI*.5)*(.4 + t*.6)); }
    if (f >= 5) api.ui('k_line', 'なんでも出ます', 'big', 50, 80, { color:'#ffffff', rot:-3 + punch(f, 5, 6)*-6 });
    if (f >= 14 && f < 34) api.ui('k_kira', 'キラーン✨', 'mid', 50 + d*22, 30, { color:'#ffe45c', rot:d*8 });
    if (f < 2) api.tint('#ffffff', .6 - f*.3);
  }
  else if (f < 120){
    /* --- つかみ：バッグを置く → おにぎりが 1 個、頭にコツン → きょとん --- */
    put(api, A, ax, 0, d); put(api, B, bx, 0, -d);
    var bg = st.bag; bg.visible = true; bg.rotation.set(0, d*.35, 0);
    if (f < 44){ api.pose(A, 'giftW'); bg.position.set(ax + d*.52, 1.02, .12); bg.scale.setScalar(1); st.flap.rotation.x = 0; }
    else { api.pose(A, f < 54 ? 'giftH' : f < 96 ? 'guard' : f < 112 ? 'laughW' : 'orderW');
      var bq = punch(f, 44, 8), th = f >= 112 ? 1 + Math.abs(Math.sin((f - 112)*.9))*.28 : 1;     // 置いた瞬間のつぶれ／溜めの間はふくらむ
      bg.position.set(bagX, 0, .1); bg.scale.set((1 + bq*.4)*th, (1 - bq*.4)*th, th); st.flap.rotation.x = -2.3*outC(seg(f, 44, 48)); }
    // 相手：コツンの瞬間だけ縮み、あとは首をかしげる
    api.pose(B, 'guard');
    if (f >= 72){ var bs = punch(f, 72, 5); B.obj.scale.set(1 + bs*.06, 1 - bs*.1, 1 + bs*.06); }
    if (f >= 76){ setFace(B, 'surprise'); try { B.J.head.rotation.z += -d*.32*outC(seg(f, 76, 82)); } catch(e){} }
    // 頭の上のおにぎり：コツンで少し跳ねて、そのまま乗る
    if (f >= 72){ var it0 = st.items[0], bn = punch(f, 72, 12); it0.position.set(bx, headY + .02 + Math.sin(bn*PI)*.22, 0); it0.rotation.z = Math.sin(bn*PI*2)*.25; }
    if (f >= 72 && f < 92){ var kt = st.kotsu; kt.visible = true; kt.position.set(bx - d*1.0, headY + .15 + seg(f, 72, 92)*.15, .3); face(kt, st.cp); kt.rotateZ(d*.15); kt.scale.setScalar(1 + punch(f, 72, 5)*.6); }
    if (f >= 80){ var qm = st.q; qm.visible = true; qm.position.set(bx + d*.35, headY + .62, .2); face(qm, st.cp); qm.rotateZ(Math.sin(f*.2)*.12 - d*.2); qm.scale.setScalar(back(seg(f, 80, 87))); }
    if (f < 62){ k = seg(f, 40, 62); cam(api, st, cx, 1.28, 6.0 - k*.3, cx, 1.05, 0, 28); }
    else if (f < 96){ k = seg(f, 62, 96); sv = decay(f, 72, 6, .03); cam(api, st, bx - d*(1.2 - k*.15), 1.75, 4.3 - k*.25, bx - .1, 1.5, 0, 26, sv); }
    else { k = seg(f, 96, 120); cam(api, st, cx, 1.3, 6.3 - k*.25, cx, 1.08, 0, 28); api.ui('k_more', 'まだ出ますよ〜www', 'mid', 50 - d*18, 24, { color:'#ffd6e4', rot:-d*4 }); }
  }
  else if (f < F_SILENT){
    /* --- 3段でエスカレート：2品…8品 --- */
    put(api, A, ax, 0, d);
    var nxt = -1; for (i = 1; i < 8; i++) if (f < LAND[i]){ nxt = i; break; }
    var toL = nxt > 0 ? LAND[nxt] - f : 99, sinceL = f - lastL;
    api.pose(A, toL <= 16 && toL > 8 ? 'orderW' : toL <= 8 ? 'orderH' : sinceL < 6 ? 'laughH' : f >= 240 ? 'orderW' : 'laughW');   // 構え→投げ→笑う を 1 フレームで切り替え
    var bg2 = st.bag; bg2.visible = true; bg2.rotation.set(0, d*.35, 0); st.flap.rotation.x = -2.3;
    var spit = toL <= 16 ? punch(f, LAND[nxt] - 16, 6) : 0; bg2.position.set(bagX, 0, .1); bg2.scale.set(1 + spit*.5, 1 - spit*.35 + (toL < 22 && toL > 16 ? .25 : 0), 1 + spit*.5);
    // 相手：牛丼でのけぞる → 箱で倒れる → あとは下敷き（積まれるたびに震える）
    if (f < 138){ put(api, B, bx, 0, -d); api.pose(B, 'guard'); setFace(B, 'surprise'); st.items[0].position.set(bx, headY + .02, 0); st.items[0].rotation.set(0, 0, 0); }
    else if (f < 160){ put(api, B, bx + decay(f, 138, 10, .07), 0, -d); api.pose(B, f < 150 ? 'hitH' : 'hitL'); }
    else { put(api, B, bx + d*.75 + decay(f, lastL, 8, .05 + nLanded*.008), 0, -d); api.pose(B, f < 166 ? 'zukko' : 'down'); }
    // カメラ：横 → あおり → 大きく引く。積むたびに縦に揺れ、だんだん大きく
    sv = decay(f, lastL, 9, .018 + nLanded*.012);
    if (f < 170){ cam(api, st, cx, 1.3, 6.0 + seg(f, 120, 170)*.5, cx, 1.1, 0, 28, sv); }
    else if (f < 214){ k = seg(f, 170, 214); cam(api, st, px - d*(2.9 + k*.3), .22, 3.6 + k*.5, px - d*.1, 1.35 + k*.9, 0, 44, sv*.6); }
    else { k = outC(seg(f, 214, 226)); var k2 = seg(f, 226, F_SILENT); cam(api, st, cx - d*.6, 1.7 + k*.4, lerp(8.5, 11.2, k) + k2*.5, cx + d*.35, 1.6 + k*.75, 0, 28, sv, f >= 231 ? Math.sin(f*1.7)*.02 : 0); }
    if (nLanded >= 2){ var hot = nLanded >= 7 ? '#ff5a4a' : nLanded >= 4 ? '#ffd23f' : '#ffffff';
      api.ui('k_cnt', nLanded + ' 品', 'big', 50, 19, { color:hot, scale:1.5 + nLanded*.06 + punch(f, lastL, 6)*.9, rot:(nLanded % 2 ? -5 : 5) }); }
    if (f >= 240) api.ui('k_ato', 'あ、あと', 'mid', 50 - d*24, 62, { color:'#ffd6e4' });
  }
  else if (f < F_FIN){
    /* --- 無音：社長が正座のまま着地「イェイ🤟」 --- */
    put(api, A, ax, 0, d); api.pose(A, 'orderW');
    put(api, B, bx + d*.75, 0, -d); api.pose(B, 'down');
    var bg3 = st.bag; bg3.visible = true; bg3.rotation.set(0, d*.35, 0); bg3.position.set(bagX, 0, .1); bg3.scale.setScalar(1); st.flap.rotation.x = -2.3;
    var ky = f < 262 ? 99 : lerp(9.5, seatY, inQ(seg(f, 262, F_KUN))), land = punch(f, F_KUN, 8);
    if (K && K.obj){
      api.place(K, px, 0, 0, 1); api.pose(K, f >= 288 ? 'yeiW' : 'guard'); var Lg = seiza(K);
      K.obj.visible = f >= 262; K.obj.position.set(px, ky + .13 - Lg, .05); K.obj.rotation.set(0, -d*.35, 0);
      K.obj.scale.set(1 + land*.18, 1 - land*.22, 1 + land*.18);
    }
    st.items[7].scale.y *= 1 - land*.2;
    if (f >= F_KUN && f < F_KUN + 14) for (i = 0; i < 2; i++){ var du = st.dust[i], dt2 = seg(f, F_KUN, F_KUN + 14); du.visible = true; du.position.set(px + (i ? 1 : -1)*(.35 + dt2*.5), seatY + .05 + dt2*.1, .3); du.scale.setScalar(.16*Math.sin(dt2*PI)); }
    if (f < 262) cam(api, st, cx - d*.6, 2.1, 11.7, cx + d*.35, 2.35, 0, 28);                       // 山をそのまま見せて止める
    else { k = seg(f, 262, F_FIN); cam(api, st, px - d*(1.9 - k*.2), 3.5, 3.9 - k*.35, px, 4.55, 0, 32); }   // てっぺんをあおりで
    if (f >= 288) api.ui('k_yei', 'イェイ🤟', 'line', 50 + d*21, 30, { scale:1.5 });
  }
  else if (f < F_HIT){
    /* --- 決めの構え：ウインクの寄り --- */
    put(api, A, ax, 0, d); A.obj.rotation.y = .3; api.pose(A, 'beamW'); B.obj.visible = false;
    for (i = 0; i < 8; i++) st.items[i].visible = false;
    cam(api, st, ax + .3, 1.5, 1.7, ax + .02, 1.45, 0, 22);
    backdrop(st, 1.1, '#1b2130', f*.05);
    t = seg(f, F_FIN + 3, F_HIT); var gl2 = st.glint; gl2.visible = f >= F_FIN + 3; gl2.position.set(ax + .1, 1.5, .3); face(gl2, st.cp); gl2.rotateZ(f*.4); gl2.scale.setScalar(.06 + back(t)*.14);
    api.ui('k_kira2', 'キラーン✨', 'big', 50, 80, { color:'#ffe45c', rot:-4 });
  }
  else if (f < F_SKY){
    /* --- 止め（20F）→ 爆発 --- */
    var stop = f < F_REL, kS = seg(f, F_HIT, F_REL);
    put(api, A, ax, 0, d); api.pose(A, 'beamH');
    // 相手：止めの間は山から弾き出された形で大きく震える（大→小）。解放で真上へ回りながら
    var amp = stop ? lerp(.16, .04, kS) : 0, bsx = stop ? ((f % 2) ? 1 : -1)*amp : 0, bsy = stop ? (hs(f, 3) - .5)*amp : 0;
    var by0 = 2.5, byR = by0 + Math.max(0, tRel)*26;
    put(api, B, px + d*1.75 + bsx + Math.max(0, tRel)*d*.8, (stop ? by0 : byR) + bsy, -d, 1, .5); api.pose(B, 'hitH'); setFace(B, 'surprise');
    if (!stop) B.obj.rotation.z = -d*(f - F_REL)*.75;
    // 社長：正座のまま浮き、解放で斜め上へ（最後までピース）
    if (K && K.obj){
      api.place(K, px, 0, 0, 1); api.pose(K, 'yeiW'); var Lg2 = seiza(K), tk = Math.max(0, tRel);
      K.obj.visible = true; K.obj.position.set(px - d*(.2 + tk*7.5) + (stop ? -bsx*.3 : 0), seatY + .5 + .13 - Lg2 + tk*9 - 6*tk*tk, .05);
      K.obj.rotation.set(0, -d*.35, d*tk*2.2); K.obj.scale.setScalar(1);
    }
    // 爆発の形（止めの間じゅう動かす）→ 閃光 → 爆炎 → 黒煙
    var ex = px, ey = 2.1;
    if (stop){ var br = st.burst; br.visible = true; br.position.set(ex, ey + .2, -1.6); face(br, st.cp); br.rotateZ(f*.09); br.scale.setScalar(lerp(2.6, 4.4, outC(kS)) + (f % 2)*.18);
      var fl0 = st.flash; fl0.visible = true; fl0.position.set(ex, ey, -.9); fl0.scale.setScalar(lerp(.3, .9, kS)); }
    else {
      if (f < F_REL + 6){ var br2 = st.burst; br2.visible = true; br2.position.set(ex, ey + .2, -1.6); face(br2, st.cp); br2.rotateZ(f*.09); br2.scale.setScalar(4.6 + (f - F_REL)*.9); }
      var fl = st.flash, tf = seg(f, F_REL, F_REL + 5); if (tf < 1){ fl.visible = true; fl.position.set(ex, ey, .2); fl.scale.setScalar(lerp(1.0, 3.2, outC(tf))*(1 - tf*tf*.6)); }
      for (i = 0; i < st.fire.length; i++){ var fi = st.fire[i], t3 = seg(f, F_REL + 1 + (i % 3), F_REL + 24 + (i % 3)*2), a3 = i/st.fire.length*PI*2 + .4; if (t3 <= 0 || t3 >= 1) continue;
        fi.visible = true; var rr = (i % 2 ? 1 : .5)*(.8 + hs(i, 6)*.4); fi.position.set(ex + Math.cos(a3)*outC(t3)*2.9*rr, ey + Math.sin(a3)*outC(t3)*2.2*rr + t3*.6, .1 + (i % 3)*.3); fi.scale.setScalar((.5 + hs(i, 2)*.55)*Math.sin(Math.min(1, t3*1.25)*PI*.5)*(1 - inQ(seg(t3, .55, 1)))); }
      for (i = 0; i < st.smoke.length; i++){ var sm = st.smoke[i], t4 = seg(f, F_REL + 8 + (i % 4)*2, F_SKY + 6), a4 = i/st.smoke.length*PI*2 + 1.1; if (t4 <= 0) continue;
        sm.visible = true; sm.position.set(ex + Math.cos(a4)*(.8 + outC(t4)*1.9), ey - .4 + Math.sin(a4)*(.5 + outC(t4)*.9) + t4*2.2, -.2 + (i % 3)*.25); sm.scale.setScalar((.5 + hs(i, 4)*.5)*outC(seg(t4, 0, .35))*(1 - inQ(seg(t4, .6, 1))*.7)); }
    }
    // フラッシュ：明暗交互（最初の 8F）。カメラは引きなので強めでよい
    if (f < F_HIT + 8){ var seqc = ['#ffffff', '#1b2130', '#ffffff', '#ffcf3a']; api.tint(seqc[((f - F_HIT) >> 1) % 4], .6); }
    else if (f >= F_REL && f < F_REL + 4) api.tint((f - F_REL) < 2 ? '#ffffff' : '#1b2130', .5);
    // 揺れ：止めは縦、解放は横（型を変える）。カメラは解放で上へ振る
    sv = stop ? decay(f, F_HIT, 20, .22) : 0; sh = stop ? 0 : decay(f, F_REL, 22, .2);
    var up = stop ? 0 : outC(seg(f, F_REL, F_SKY - 6));
    cam(api, st, cx - d*.3, 1.9 + up*.6, stop ? lerp(10.2, 9.9, kS) : 10.4 + up*1.2, cx + d*.5, 2.3 + up*3.4, 0, 28 + up*4, sv, sh);
    if (stop) api.ui('k_don', 'ドーン', 'big', 50 - d*22, 24, { color:'#ffffff', rot:d*8 + ((f % 2) ? 2 : -2) });
  }
  else if (f < F_END){
    /* --- 空：点になって星 --- */
    A.obj.visible = false; if (K && K.obj) K.obj.visible = false;
    var skx = px + d*.8, t5 = seg(f, F_SKY, F_SKY + 10), sy5 = lerp(9.5, 13.2, outC(t5));
    put(api, B, skx, sy5, -d, lerp(.55, .02, t5)); api.pose(B, 'hitH'); B.obj.position.z = -6; B.obj.rotation.z = -d*(f - F_REL)*.75; B.obj.visible = t5 < 1;
    cam(api, st, px, 1.6, 9.5, px + d*.6, 10.5, -6, 30);
    backdrop(st, 30, '#3b3566', 0);
    if (f >= F_SKY + 10){ var g2 = st.glint2, t6 = seg(f, F_SKY + 10, F_END), sc6 = t6 < .25 ? back(t6/.25)*2.2 : lerp(2.2, .5, seg(t6, .25, 1));
      g2.visible = true; g2.position.set(skx, 13.2, -6); face(g2, st.cp); g2.rotateZ(f*.18); g2.scale.setScalar(sc6);
      api.ui('k_kira3', 'キラーン✨', 'big', 50 + d*4, 62, { color:'#ffe45c', rot:-3 + punch(f, F_SKY + 10, 6)*-8 });
      if (f < F_SKY + 12) api.tint('#ffffff', .35); }
  }
  else {
    /* --- 決めポーズと技名 --- */
    put(api, A, ax, 0, d); A.obj.rotation.y = .28; api.pose(A, 'win'); B.obj.visible = false; if (K && K.obj) K.obj.visible = false;
    k = seg(f, F_END, LEN); var zz = lerp(1.25, 1, outC(seg(f, F_END, F_END + 5)));
    cam(api, st, ax + d*.25, 1.3, (3.5 - k*.2)*zz, ax, 1.12, 0, 28);
    backdrop(st, 1.6, '#ff86ad', f*.012);
    for (i = 0; i < 3; i++){ var s2 = st.smoke[i]; s2.visible = true; s2.position.set(ax + d*(1.25 + i*.3), .25 + i*.3 + k*.5, -1.2); s2.scale.setScalar(.3 + i*.06 - k*.12); }
    api.ui('k_name', (o && o.name) || 'だいたい全部出ます', 'mid', 50, 68, { color:'#ffffff', rot:-2, scale:1.5 });
    if (f >= F_END + 2) api.ui('k_dmg', '-' + ((o && o.dmg) || 400), 'big', 50, 85, { color:'#ff5a4a', rot:-4, scale:1.3 + punch(f, F_END + 2, 6)*1.2 });
    if (f < F_END + 2) api.tint('#ffffff', .4);
  }
}

function clear(api, st){
  for (var i = 0; i < st.objs.length; i++) st.objs[i].visible = false;
  if (st.kun && st.kun.obj){ st.kun.obj.visible = false; st.kun.obj.scale.set(1, 1, 1); st.kun.obj.rotation.set(0, 0, 0); }
  api.tint(null, 0);
}

(window.FIGHT_CINE = window.FIGHT_CINE || {}).kirari = {
  name: 'だいたい全部出ます',
  len: LEN,          // 7.0 秒
  shortLen: 150,     // カットイン 40F ＋ 決め 110F
  finishF: F_FIN,    // 310：ウインクの寄りから
  build: build, draw: draw, clear: clear
};
})();
