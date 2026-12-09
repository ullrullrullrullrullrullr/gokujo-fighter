/* ひへいの3本技「再現100回」（SUPER-CONTRACT.md の形で登録する）
 *
 * カット割り（60fps、全 600F ＝ 10 秒。カメラの位置は 7 つ。短縮版は 0〜39 → 428〜）
 *  [カットイン]
 *   H1    0〜 46  頭上にコントローラー → 6F で画面を指さす「再現お願いします」。一気に寄ってから、ゆっくり回り込む
 *  [つかみ：夕方の屋上]
 *   H2   46〜106  ひへいの肩ごし（高い所から下りてくる）：振りかぶって投げる → コードが相手を 3 周「ぐるぐるぐる」→ ぐいっと引くと、相手がコマのように回って手前へ
 *   H3  106〜200  真横：ハリセンを振りかぶる（暗くして溜め）→ 126F パァン「1回目」止め 8F → カメラ目線「もう一回、再現お願いします」
 *  [巻き戻し：H3 と同じ真横の構図のまま。カメラは切り替えず、回数の表示と絵の変化で見せる]
 *   R1  200〜280  ◀◀ 走査線と色あせ。ガードしても、しゃがんでも「同じ結果」（2・3回目）
 *   R2  280〜350  間隔が 12F → 4F に詰まる（4〜36回目）。色が濃くなり、カメラはじわっと寄る
 *   R3  350〜382  世界がデバッグ空間に。3F ごとの連打、ハリセンに色ずれの残像「57…99回目」。カメラはゆっくり引く
 *  [無音の溜め：真っ黒]
 *   S1  382〜428  目を閉じた顔の寄り、深呼吸「100回目」。最後に目を開ける
 *  [決め]（finishF = 428）
 *   F1  428〜490  引き：ハリセンが画面幅まで伸びる（構え、暗くして溜め）→ 2F で一閃 → 470 ヒット、止め 20F「パァァン！！」
 *   F2  490〜554  奥のバグ票の壁：相手が飛んできてめり込む →「修正済み」のハンコ。カメラはゆっくり引く
 *   F3  554〜600  あおりの決め絵：手前にひへい、奥に壁「デバック完了です！」「再現100回 -400」
 *
 * 桜井流：構えは瞬時に極端に、振り抜きは 1〜2F／ヒットの瞬間のポーズを止めで長く見せる（真横から）／
 * 受け側を大きく・与えた側を小さく震わせ、大→小へ／フォロースルーを長く粘る／風切りは 1 枚の板を一瞬だけ／
 * フラッシュは明暗を交互に（白一色にしない）、揺れは縦→横、カメラが遠いほど大きく／ヒットマークは止めの間も動かし、キャラを隠しすぎない／
 * 無音の溜め／連打の音は数を絞ってヒット音を優先／黒帯や走査線はキャラを隠さない端だけ。
 * draw は f だけから絵を決める（足し込まない）。ばらつきは api.hash。音は api.cross で 1 回だけ。
 */
(function(){
var PI = Math.PI;
function cl(x){ return x < 0 ? 0 : x > 1 ? 1 : x; }
function seg(f, a, b){ return cl((f - a)/(b - a)); }
function lerp(a, b, t){ return a + (b - a)*t; }
function eo(t){ t = cl(t); return 1 - (1 - t)*(1 - t)*(1 - t); }
function eio(t){ t = cl(t); return t*t*(3 - 2*t); }
function back(t){ t = cl(t); var c = 2.4; return 1 + (c + 1)*Math.pow(t - 1, 3) + c*Math.pow(t - 1, 2); }

/* 調整用の数値（【】は仕様の呼び名） */
var LEN = 600, FIN = 428, i;
var AX = -1.2, BX = 1.2, RX = .12, MX = -.5;   // 【立ち位置】【巻き取ったあとの相手の位置】【2 人の真ん中】
var F_PT = 6, C_H2 = 46;                    // 【指さす】【つかみの頭】
var F_WIND = 48, F_THROW = 52, F_WRAP = 62, F_YANK = 86, F_PULL = 90, F_ARR = 106;   // 【振りかぶる】【投げる】【巻く】【引く】【回って来る】【目の前に着く】
var F_H1 = 126, STOP1 = 8, F_AGAIN = 160, F_R0 = 200;   // 【1回目のヒット】【止め】【もう一回】【巻き戻し開始】
var HW = -1.0, HL = 1.1;                    // 【ハリセンの構えの角度】【長さ】
// 【巻き戻しのヒット（2〜99回目）】①ゆっくり 2 回 ②12F → 4F ③3F ごと
var HT = [238, 280, 292, 302, 311, 319, 326, 332, 337, 342, 346]; for (i = 350; i <= 377; i += 3) HT.push(i);
var CT = [2, 3, 4, 5, 7, 9, 12, 16, 21, 28, 36, 57, 63, 69, 75, 81, 87, 92, 96, 98, 99];
var TRY = ['block', 'crouch', 'airUp', 'cblock', 'block', 'crouch', 'airUp'];   // 【相手の出方】何をしても同じ結果
var N1 = 2, N2 = 11;                        // 【①の回数】【②まで】（HT[N2] ＝ 57回目から ③）
var F_SIL = 382;                            // 【無音の溜め】
var F_SW = FIN + 40, F_HIT = FIN + 42, STOP = 20;   // 【一閃】【ヒット】【止めの長さ】
var F_FLY = F_HIT + STOP, F_WALL = F_FLY + 10, F_STAMP = F_WALL + 10, F_HERO = 554, F_DMG = 558;   // 【吹っ飛び】【壁】【ハンコ】【決め絵】【結果の文字】
var A5 = -1.7, B5 = .9;                     // 【決めの立ち位置】
var WALLZ = -4.4, WX = 2.5, WY = 1.55;      // 【壁の奥行き】【めり込む位置】
var BIG = 7.6;                              // 【特大ハリセンの長さ】
// 【画面の揺れ】[始まり, 長さ, 幅, 縦 v / 横 h]　【寄りの一撃】[始まり, 長さ, 画角を詰める割合]
var SHK = [[F_PT, 8, .03, 'v'], [F_YANK, 5, .03, 'h'], [F_H1, 10, .09, 'v'], [F_SW, 2, .05, 'v'], [F_HIT, 11, .2, 'v'], [F_HIT + 9, 11, .17, 'h'], [F_WALL, 10, .14, 'h'], [F_STAMP + 4, 8, .09, 'v']];
var ZP = [[F_PT, 8, .1], [F_H1, 10, .16], [HT[N2], 8, .14], [F_HIT, 8, .2], [F_WALL, 8, .12], [F_STAMP + 4, 6, .1]];
for (i = 0; i < HT.length; i++){ var gp0 = (i < HT.length - 1 ? HT[i + 1] : F_SIL) - HT[i]; SHK.push([HT[i], gp0 >= 8 ? 6 : 3, gp0 >= 8 ? .06 : .03, 'v']); if (gp0 >= 12) ZP.push([HT[i], 6, .08]); }
function tryOf(c){ return c < 0 ? 'guard' : c < 3 ? TRY[c] : null; }

function build(api){
  var T = api.T, st = { all:[] }, i;
  function flat(c, op, noDepth){ var m = new T.MeshBasicMaterial({ color:c, side:T.DoubleSide, fog:false }); if (op != null && op < 1){ m.transparent = true; m.opacity = op; m.depthWrite = false; } if (noDepth){ m.depthTest = false; m.depthWrite = false; m.transparent = true; } return m; }
  function M(geo, mat, parent, x, y, z){ var m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); (parent || root).add(m); return m; }
  function G(parent){ var g = new T.Group(); (parent || root).add(g); return g; }
  function reg(o){ st.all.push(o); return o; }
  var root = new T.Group(); api.add(root);
  st.vc = new T.PerspectiveCamera(28, 1, .1, 100); st.scr = G(); st.q1 = new T.Quaternion(); st.q2 = new T.Quaternion(); st.v1 = new T.Vector3(); st.v2 = new T.Vector3(); st.v3 = new T.Vector3(); st.up = new T.Vector3(0, 1, 0); st.ax = new T.Vector3();
  st.bx = new T.Vector3(); st.by = new T.Vector3(); st.bz = new T.Vector3(); st.m4 = new T.Matrix4();

  // 背景の幕と流れる線
  st.bd = reg(G()); st.bdP = M(new T.PlaneGeometry(1, 1), flat('#10162e'), st.bd); st.bdP.scale.set(8, 4, 1);
  st.streak = []; for (i = 0; i < 12; i++) st.streak.push(M(new T.PlaneGeometry(1, 1), flat(i % 3 === 0 ? '#e8434f' : i % 3 === 1 ? '#3d7edb' : '#26305c', .9), st.bd, 0, 0, .01));

  // デバッグ空間の床（方眼）と、足もとの丸い影
  var gc = document.createElement('canvas'); gc.width = gc.height = 128; var gx = gc.getContext('2d');
  gx.fillStyle = '#0a1030'; gx.fillRect(0, 0, 128, 128); gx.strokeStyle = '#3d7edb'; gx.lineWidth = 3; gx.strokeRect(0, 0, 128, 128); gx.strokeStyle = 'rgba(90,130,255,.35)'; gx.lineWidth = 1; gx.beginPath(); gx.moveTo(64, 0); gx.lineTo(64, 128); gx.moveTo(0, 64); gx.lineTo(128, 64); gx.stroke();
  var gt = new T.CanvasTexture(gc); gt.wrapS = gt.wrapT = T.RepeatWrapping; gt.repeat.set(60, 60); gt.anisotropy = 4;
  st.vfloor = reg(M(new T.PlaneGeometry(90, 90), new T.MeshBasicMaterial({ map:gt, fog:false }), null, 0, .012, 0)); st.vfloor.rotation.x = -PI/2;
  st.blob = [0, 1].map(function(){ var b = reg(M(new T.CircleGeometry(.36, 20), flat('#02040c', .7), null, 0, .02, 0)); b.rotation.x = -PI/2; return b; });

  // ハリセン：握る所が原点、+y が先。ひだは扇形の板を明暗交互に（はっきり描いた形）
  function harisen(ghost){
    var g = new T.Group(), half = .3, n = 9;
    if (ghost){ g.userData.m = flat('#ffffff', .34); M(new T.CircleGeometry(1, 6, PI/2 - half, half*2), g.userData.m, g); }
    else {
      M(new T.CircleGeometry(1.035, 8, PI/2 - half - .035, half*2 + .07), flat('#2b2224'), g, 0, 0, -.004);
      for (var j = 0; j < n; j++) M(new T.CircleGeometry(1, 1, PI/2 - half + j*half*2/n, half*2/n), flat(j % 2 ? '#d9d3c4' : '#fffdf6'), g);
      M(new T.PlaneGeometry(.085, .2), flat('#2b2224'), g, 0, .03, .003); M(new T.PlaneGeometry(.06, .17), flat('#e8434f'), g, 0, .03, .005);
    }
    root.add(g); return reg(g);
  }
  st.hari = harisen(); st.ghost = []; for (i = 0; i < 6; i++) st.ghost.push(harisen(1));
  // 風切り（一閃の 1 枚板。床と水平な輪の一部）
  st.slash = reg(G()); var s1 = M(new T.RingGeometry(1.4, BIG, 48, 1, -2.6, 2.55), flat('#ffffff', .6), st.slash); s1.rotation.x = -PI/2;
  var s2 = M(new T.RingGeometry(BIG - .5, BIG + .12, 48, 1, -2.6, 2.55), flat('#ffcf3a', .9), st.slash); s2.rotation.x = -PI/2;

  // 投げるコントローラーとコード、相手に巻きつく輪
  var dk = flat('#3a3f52'), cordM = flat('#20232e');
  st.ctrl = reg(G()); M(new T.BoxGeometry(.22, .1, .1), dk, st.ctrl); [-1, 1].forEach(function(q){ M(new T.SphereGeometry(.058, 10, 8), dk, st.ctrl, q*.1, -.04, 0); });
  M(new T.BoxGeometry(.04, .03, .04), flat('#e8434f'), st.ctrl, .06, .06, 0); M(new T.BoxGeometry(.04, .03, .04), flat('#3d7edb'), st.ctrl, -.06, .06, 0);
  M(new T.BoxGeometry(.25, .13, .06), flat('#15171f'), st.ctrl, 0, -.005, -.04);
  var cg = new T.CylinderGeometry(.014, .014, 1, 6); cg.translate(0, .5, 0);
  st.cord = [reg(M(cg, cordM)), reg(M(cg, cordM))];
  st.wrap = reg(G()); st.rings = [];
  for (i = 0; i < 4; i++){ var r = M(new T.TorusGeometry(.27, .02, 6, 20), cordM, st.wrap, 0, .7 + i*.16, 0); r.rotation.x = PI/2 + (i % 2 ? .12 : -.1); st.rings.push(r); }

  // ヒットマーク（暗い輪＋明るいトゲ）
  st.burst = reg(G());
  M(new T.RingGeometry(.62, .8, 28), flat('#1b2130', null, 1), st.burst).renderOrder = 24;
  var tri = new T.ConeGeometry(.13, 1, 3); tri.translate(0, .5, 0);
  for (i = 0; i < 12; i++){ var spk = M(tri, flat(i % 2 ? '#ffffff' : '#ffb300', null, 1), st.burst); spk.rotation.z = i*PI/6; spk.scale.set(1, i % 2 ? 1.05 : 1.5, .01); spk.renderOrder = 25; }
  M(new T.CircleGeometry(.4, 20), flat('#fff6c8', null, 1), st.burst).renderOrder = 26;

  // 画面に貼りつく層：巻き戻しの走査線とノイズの帯、集中線、黒帯
  st.scan = reg(G(st.scr)); st.scanL = [];
  for (i = 0; i < 16; i++){ var ln = M(new T.PlaneGeometry(8, .008), flat('#ffffff', .22, 1), st.scan, 0, 0, -1); ln.renderOrder = 40; st.scanL.push(ln); }
  st.band = M(new T.PlaneGeometry(8, .2), flat('#ffffff', .2, 1), st.scan, 0, 0, -1); st.band.renderOrder = 40;
  st.band2 = M(new T.PlaneGeometry(8, .05), flat('#0b1020', .45, 1), st.scan, 0, 0, -1); st.band2.renderOrder = 40;
  st.spd = reg(G(st.scr)); st.spdL = []; var lg = new T.PlaneGeometry(1, 1); lg.translate(.5, 0, 0);
  for (i = 0; i < 20; i++){ var sl = M(lg, flat(i % 3 === 2 ? '#10162e' : '#ffffff', .85, 1), st.spd, 0, 0, -1); sl.renderOrder = 44; st.spdL.push(sl); }
  st.bars = reg(G(st.scr)); st.barT = M(new T.PlaneGeometry(8, 1), flat('#000000', null, 1), st.bars, 0, 0, -1); st.barB = M(new T.PlaneGeometry(8, 1), st.barT.material, st.bars, 0, 0, -1); st.barT.renderOrder = st.barB.renderOrder = 60;

  // 奥の壁：バグ票の大きな画面
  st.wall = reg(G()); M(new T.PlaneGeometry(40, 16), flat('#10162e'), st.wall, 0, 6, 0);
  var c = document.createElement('canvas'); c.width = 1024; c.height = 512; var x = c.getContext('2d'), ff = '"Dela Gothic One","Hiragino Sans",sans-serif';
  x.fillStyle = '#171f44'; x.fillRect(0, 0, 1024, 512); x.strokeStyle = 'rgba(120,150,255,.16)'; x.lineWidth = 2;
  for (i = 0; i <= 16; i++){ x.beginPath(); x.moveTo(i*64, 0); x.lineTo(i*64, 512); x.stroke(); } for (i = 0; i <= 8; i++){ x.beginPath(); x.moveTo(0, i*64); x.lineTo(1024, i*64); x.stroke(); }
  x.fillStyle = '#3d7edb'; x.fillRect(0, 0, 1024, 84); x.fillStyle = '#ffffff'; x.font = '900 52px ' + ff; x.textBaseline = 'middle'; x.fillText('BUG #0100　再現100回', 28, 44);
  x.font = '900 40px ' + ff; x.fillStyle = '#cfd9ff'; x.fillText('再現手順：1. ハリセンで叩く', 28, 150); x.fillText('再現率　：100 / 100', 28, 222); x.fillText('担当　　：インターン', 28, 294); x.fillStyle = '#ffcf3a'; x.fillText('状態　　：対応中…', 28, 366);
  x.strokeStyle = '#3d7edb'; x.lineWidth = 10; x.strokeRect(5, 5, 1014, 502);
  var wt = new T.CanvasTexture(c); wt.anisotropy = 4; st.panel = M(new T.PlaneGeometry(9.6, 4.8), new T.MeshBasicMaterial({ map:wt, fog:false }), st.wall, 0, 2.9, .02);
  // 壁のひびとハンコ
  st.wcrack = reg(G()); for (i = 0; i < 9; i++){ var cr = M(new T.PlaneGeometry(1, .035), flat('#ffffff'), st.wcrack, 0, 0, .04); cr.geometry.translate(.5, 0, 0); cr.rotation.z = i*PI*2/9 + api.hash(i, 3)*.5; cr.scale.x = .7 + api.hash(i, 4)*1.3; }
  M(new T.CircleGeometry(.75, 14), flat('#0a0e22'), st.wcrack, 0, 0, .03);
  st.stamp = reg(G()); var sm = flat('#3ddc84');
  [[0, .52, 3.5, .09], [0, -.52, 3.5, .09], [-1.71, 0, .09, 1.13], [1.71, 0, .09, 1.13]].forEach(function(q){ M(new T.PlaneGeometry(q[2], q[3]), sm, st.stamp, q[0], q[1], 0); });
  var stx = api.text('修正済み', .86, '#3ddc84', '#0b3d22'); st.stamp.add(stx);
  return st;
}

var CV = null;
function grade(v){ CV = CV || document.getElementById('cv'); if (CV && CV.style.filter !== v) CV.style.filter = v; }   // 3D の絵だけ色を変える（文字はそのまま）

function draw(api, st, f, A, B, o){
  var PS = window.FIGHT_POSES, H = B.H || 1.7, i, t, k;
  function hs(a, b){ return api.hash(a, b); }
  function pose(F, name, ov){ if (!ov){ api.pose(F, name); return; } var b = PS.get(F.id, name), P = {}, q; for (q in b) P[q] = b[q]; for (q in ov) P[q] = ov[q]; api.pose(F, P); }
  function ui(key, text, cls, x, y, opt){ api.ui(key, text, cls, x, y, opt); }
  function hit(F0, kind, snd){ if (api.cross(F0)){ if (kind) api.hit(kind); if (snd) api.sfx(snd); } }
  function jit(F0, n, amp, ch){ var d = f - F0; if (d < 0 || d >= n) return 0; return (d % 2 ? -1 : 1)*amp*(1 - d/n)*(.65 + .35*hs(f, 40 + (ch || 0))); }   // 体の震え：大→小
  // 画面の揺れと寄りの一撃（f だけで決まる）
  var shx = 0, shy = 0, zmul = 1;
  for (i = 0; i < SHK.length; i++){ var e = SHK[i], d = f - e[0]; if (d >= 0 && d < e[1]){ var a = (d % 2 ? -1 : 1)*e[2]*(1 - d/e[1])*(.65 + .35*hs(f, 40 + i)); if (e[3] === 'v') shy += a; else shx += a; } }
  for (i = 0; i < ZP.length; i++){ var z = ZP[i], dz = f - z[0]; if (dz >= 0 && dz < z[1]){ var zk = 1 - dz/z[1]; zmul *= 1 - z[2]*zk*zk; } }
  var cp = null;
  function cam(px, py, pz, tx, ty, tz, fov){   // 傾き（roll）は使わない
    var v = st.vc; v.position.set(px, py, pz); v.lookAt(tx, ty, tz); v.updateMatrixWorld();
    if (shx || shy){ var m = v.matrixWorld.elements, dx = tx - px, dy = ty - py, dz = tz - pz, sc = Math.sqrt(dx*dx + dy*dy + dz*dz)/5.5*Math.tan(fov*PI/360)/.25;   // 遠いほど大きく揺らす
      var ox = (m[0]*shx + m[4]*shy)*sc, oy = (m[1]*shx + m[5]*shy)*sc, oz = (m[2]*shx + m[6]*shy)*sc; px += ox; py += oy; pz += oz; tx += ox; ty += oy; tz += oz; v.position.set(px, py, pz); v.lookAt(tx, ty, tz); v.updateMatrixWorld(); }
    fov *= zmul; api.cam(px, py, pz, tx, ty, tz, fov); cp = { px:px, py:py, pz:pz, tx:tx, ty:ty, tz:tz, fov:fov };
    st.scr.position.set(px, py, pz); st.scr.quaternion.copy(v.quaternion); var h = Math.tan(fov*PI/360); st.scr.scale.set(h, h, 1);
  }
  function bill(m){ m.quaternion.copy(st.vc.quaternion); }
  function backdrop(dist, color, lines){
    var dx = cp.tx - cp.px, dy = cp.ty - cp.py, dz = cp.tz - cp.pz, L = Math.sqrt(dx*dx + dy*dy + dz*dz) || 1, h = Math.tan(cp.fov*PI/360)*dist;
    st.bd.visible = true; st.bd.position.set(cp.px + dx/L*dist, cp.py + dy/L*dist, cp.pz + dz/L*dist); bill(st.bd); st.bd.scale.set(h, h, 1); st.bdP.material.color.set(color);
    for (var q = 0; q < st.streak.length; q++){ var sk = st.streak[q], u = ((hs(q, 11) + f*(.04 + hs(q, 12)*.05)) % 1); sk.visible = !!lines;
      sk.position.set(lerp(-2.6, 2.6, u), lerp(-1.1, 1.1, hs(q, 13)) - (u - .5)*.4, .01); sk.rotation.z = -.16; sk.scale.set(.5 + hs(q, 14)*1.3, .012 + hs(q, 15)*.05, 1); }
  }
  function voidRoom(color, lines, dist){ st.vfloor.visible = true; backdrop(dist || 14, color, lines); }
  function blob(q, x, z, s){ var b = st.blob[q]; b.visible = true; b.position.set(x, .02, z || 0); b.scale.setScalar(s || 1); }
  function bars(a){ if (a <= .002) return; st.bars.visible = true; st.barT.scale.y = a; st.barB.scale.y = a; st.barT.position.y = 1 - a/2; st.barB.position.y = -1 + a/2; }
  // 集中線：(cx, cy) を中心に外へ。毎フレーム形を変える
  function speed(cx, cy, r0, amt){ st.spd.visible = true; var n = st.spdL.length;
    for (var q = 0; q < n; q++){ var m = st.spdL[q], an = q/n*PI*2 + hs(f, 70 + q)*.3, r = r0*(.8 + hs(f, 90 + q)*.6); m.visible = hs(f, 110 + q) < amt;
      m.position.set(cx + Math.cos(an)*r, cy + Math.sin(an)*r, -1); m.rotation.z = an; m.scale.set(1.2 + hs(f, 130 + q)*1.5, .008 + hs(f, 150 + q)*.03, 1); } }
  function wpos(j, v){ return j.getWorldPosition(v || st.v1); }
  function hand(F){ F.obj.updateMatrixWorld(true); return wpos(F.J.rHand, st.v1); }
  // ハリセンを手に持たせる。a：横から見た形の中での傾き（0 ＝真上、＋で前へ倒れる）。面はいつもカメラへ向ける
  function hari(g, a, len, p, w){
    g.visible = true; g.position.copy(p || hand(A)); var dx = Math.sin(a), dy = Math.cos(a);
    var cx = cp.px - g.position.x, cy = cp.py - g.position.y, cz = cp.pz - g.position.z, dd = cx*dx + cy*dy; cx -= dd*dx; cy -= dd*dy; var L = Math.sqrt(cx*cx + cy*cy + cz*cz);
    if (L < .001){ cx = 0; cy = 0; cz = 1; L = 1; } cx /= L; cy /= L; cz /= L;
    st.by.set(dx, dy, 0); st.bz.set(cx, cy, cz); st.bx.crossVectors(st.by, st.bz); st.m4.makeBasis(st.bx, st.by, st.bz); g.quaternion.setFromRotationMatrix(st.m4); g.scale.set(len*(w || 1), len, 1);
  }
  // 特大ハリセン：床と水平に振る。phi：0 ＝カメラの方、π/2 ＝相手の方。eps：先の上がり
  function hariY(g, phi, eps, len){ g.visible = true; g.position.copy(hand(A)); st.q1.setFromAxisAngle(st.up, phi - PI/2); st.q2.setFromAxisAngle(st.ax.set(0, 0, 1), -PI/2 + eps); g.quaternion.copy(st.q1).multiply(st.q2); if (Math.sin(phi) < 0) g.quaternion.multiply(st.q1.setFromAxisAngle(st.up, PI)); g.scale.set(len*.75, len, 1); }   // 奥へ引いた構えでも、ひだのある表をカメラへ向ける
  function cordTo(x1, y1, z1, sag){   // ひへいの奥の手から (x1,y1,z1) へコードを張る（真ん中を少したるませる）
    A.obj.updateMatrixWorld(true); var p0 = wpos(A.J.lHand, st.v2), mx = (p0.x + x1)/2, my = (p0.y + y1)/2 - (sag || 0), mz = (p0.z + z1)/2;
    link(st.cord[0], p0.x, p0.y, p0.z, mx, my, mz); link(st.cord[1], mx, my, mz, x1, y1, z1);
  }
  function link(m, x0, y0, z0, x1, y1, z1){ var dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.sqrt(dx*dx + dy*dy + dz*dz) || .001; m.visible = true; m.position.set(x0, y0, z0); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(st.up, st.ax.set(dx/L, dy/L, dz/L)); }
  function wrapOn(x, y, n, rz, sx, sy, z){ st.wrap.visible = true; st.wrap.position.set(x, y, z || 0); st.wrap.rotation.set(0, 0, rz || 0); st.wrap.scale.set((sx || 1), (sy || 1)*H/1.7, (sx || 1)); for (var q = 0; q < 4; q++) st.rings[q].visible = q < n; }
  function burst(x, y, z, sc, rot){ st.burst.visible = true; st.burst.position.set(x, y, z); bill(st.burst); st.burst.rotateZ(rot); st.burst.scale.setScalar(sc); }
  function rewindFx(amt){
    st.scan.visible = true;
    for (var q = 0; q < st.scanL.length; q++){ var ln = st.scanL[q]; ln.position.y = ((q/st.scanL.length + f*.031) % 1)*2 - 1 + (hs(f, q) - .5)*.02; ln.position.x = (hs(f, 60 + q) - .5)*.3; }
    st.band.position.y = ((f*.085) % 1)*2.4 - 1.2; st.band2.position.y = 1.1 - ((f*.06 + .4) % 1)*2.2; st.band.scale.y = 1 + amt;
  }
  // 色ずれの文字（赤と水色を左右にずらして重ねる）
  function rgbText(key, text, cls, x, y, opt, off){ var a = {}, b = {}, q; for (q in opt){ a[q] = opt[q]; b[q] = opt[q]; } a.color = '#ff2d55'; b.color = '#2de2ff'; a.alpha = b.alpha = .8; if (off > .01){ ui(key + 'r', text, cls, x - off, y, a); ui(key + 'c', text, cls, x + off, y + off*.3, b); } ui(key, text, cls, x, y, opt); }

  for (i = 0; i < st.all.length; i++) st.all[i].visible = false;
  var tint = null, ta = 0, gr = '', squ;
  function fl(F0, list){ var d = f - F0; if (d >= 0 && d < list.length && list[d]){ tint = list[d][0]; ta = list[d][1]; } }   // 明暗を交互に
  var W = '#ffffff', D0 = '#0b1020';
  var WIND = { sp:[-.34, -.85, 0], nk:[.1, .35, 0], nA:[-3.0, 0, .5, -.35], face:'normal' }, HITP = { sp:[.5, .8, -.06], face:'laugh' };   // 構え：大きく反って引く／ヒット：胴をひねって振り下ろす
  var KNOCK = { sp:[.32, -.1, 0], nk:[.3, 0, 0], hd:[.45, .1, .12], nA:[-.15, 0, 1.05, -.35], fA:[-.2, 0, 1.15, -.3], face:'sad' };   // 首をすくめて両腕が跳ねる
  var aimA = 1.5, aimL = HL, aimX = RX, aimY = H;
  function aim(){ B.obj.updateMatrixWorld(true); var q = wpos(B.J.head, st.v3); aimX = q.x; aimY = q.y + .2; var p = hand(A), dx = aimX - p.x, dy = aimY - p.y; aimA = Math.atan2(dx, dy); aimL = Math.max(.8, Math.sqrt(dx*dx + dy*dy)*1.08); }   // ハリセンを相手の頭のてっぺんへ向ける

  if (f < C_H2){
    /* ===== H1 カットイン：頭上のコントローラー → 6F で指さす。カメラは 1 つ、ゆっくり回り込む ===== */
    api.place(A, AX, 0, 1); A.obj.rotation.y = .55; B.obj.visible = false;
    if (f < F_PT){ pose(A, 'ctrlW', { face:'normal' }); k = seg(f, 0, F_PT - 1); A.obj.scale.set(1 + k*.06, 1 - k*.08, 1 + k*.06); }   // 構えは 1F 目から上げ切り、沈む
    else { pose(A, 'jabH', { sp:[.2, .62, -.04], hd:[.02, -.35, .1], fA:[-.3, 0, .6, -1.9], face:'laugh' }); k = back(seg(f, F_PT, F_PT + 6)); A.obj.scale.set(1.08 - k*.08, .9 + k*.1, 1); }   // 1F で指さす
    t = seg(f, 0, C_H2); var th0 = lerp(.5, .2, eio(t)), R0 = lerp(3.1, 2.7, t)*lerp(1.5, 1, eo(seg(f, 0, 7)));
    cam(AX + .18 + Math.sin(th0)*R0, 1.18 + t*.06, Math.cos(th0)*R0, AX + .18, 1.42, 0, 24);
    backdrop(R0 + 1.6, '#10162e', 1); bars(.13);
    if (f >= 2) ui('nm', (o && o.name) || '再現100回', 'big', 50, 15, { color:'#9fe3ff', scale:lerp(1.5, .8, eo(seg(f, 2, 8))) });
    if (f >= F_PT) ui('l1', '再現お願いします', 'big', 50, 82, { color:W, rot:-3, scale:f < F_PT + 6 ? lerp(1.9, 1, back(seg(f, F_PT, F_PT + 6))) : 1 });
    fl(F_PT, [[W, .55], [D0, .4], [W, .2]]);
    hit(1, null, 'cutin'); hit(F_PT, 'parry', 'confirm');
  }
  else if (f < F_R0){
    /* ===== H2・H3 つかみ：投げる → 巻く → 引く ／ 構え → パァン「1回目」→「もう一回」 ===== */
    var h1 = f - F_H1, stop1 = h1 >= 0 && h1 < STOP1;
    // ひへい
    api.place(A, AX + (stop1 ? jit(F_H1, STOP1, .02, 3) : 0), 0, 1);
    if (f < F_WIND) pose(A, 'ctrlW');
    else if (f < F_THROW){ pose(A, 'ctrlW', { sp:[-.35, -.5, 0], hd:[-.1, .3, 0] }); A.obj.scale.set(1.04, .94, 1.04); }                                // 振りかぶる
    else if (f < F_YANK) pose(A, 'orderH', { sp:[.2, .55, 0], face:'laugh' });
    else if (f < F_ARR) pose(A, 'tsW', { fA:[.35, 0, .3, -1.5], sp:[-.1, -.45, 0], face:'laugh' });            // コードをぐいっと引く
    else if (h1 < 0) pose(A, 'tsW', WIND);
    else if (h1 < STOP1 + 4) pose(A, 'tsH', HITP);
    else if (f < F_AGAIN) pose(A, 'tsF');
    else { A.obj.rotation.y = .6; pose(A, 'orderH', { sp:[.1, .3, 0], hd:[.05, -.25, .06], face:'wink' }); }      // 「もう一回」
    // 相手
    var bx = BX, yaw = null, rz = 0, sxy = [1, 1];
    if (f < F_WRAP) pose(B, 'guard', f >= F_THROW + 6 ? { face:'surprise' } : null);
    else if (f < F_PULL){ api.place(B, BX + jit(F_WRAP, 6, .03), 0, -1); pose(B, 'block', { face:'surprise' }); }
    if (f >= F_PULL){
      t = seg(f, F_PULL, F_ARR); bx = lerp(BX, RX, eo(t)); yaw = -(PI/2 - .38) + (1 - eo(t))*PI*2*3;   // コマのように回りながら寄ってくる
      if (f >= F_ARR && h1 < 0) rz = Math.sin((f - F_ARR)*.4)*.12*(1 - seg(f, F_ARR, F_H1)*.5);            // 目が回ってふらふら
      if (stop1){ bx += jit(F_H1, STOP1, .11, 1); sxy = [1.28, .66]; } else if (h1 >= STOP1){ k = h1 - STOP1; sxy[1] = 1 + Math.sin(k*.85)*.3*(1 - seg(k, 0, 16)) - .34*(1 - seg(k, 0, 3)); sxy[0] = 1 - (sxy[1] - 1)*.6; }   // 潰れて、ボヨンと戻る
      api.place(B, bx, 0, -1); B.obj.rotation.y = yaw; B.obj.rotation.z = rz; B.obj.scale.set(sxy[0], sxy[1], sxy[0]);
      if (h1 < 0) pose(B, f < F_ARR ? 'block' : 'guard', { face:'surprise', hd:[-.1, 0, .3] }); else pose(B, 'guard', KNOCK);
    }
    // コントローラーの位置
    var cx = 0, cy = 0, cz = 0, flying = f >= F_THROW && f < F_PULL;
    if (flying){
      if (f < F_WRAP){ t = seg(f, F_THROW, F_WRAP); cx = lerp(AX + .5, BX - .4, t); cy = 1.3 + Math.sin(t*PI)*.3; cz = .1; }
      else { var th = (f - F_WRAP)/(F_YANK - F_WRAP)*PI*2*3 + PI, dn = Math.min(f, F_YANK) - F_WRAP; if (f >= F_YANK) th = PI*7; cx = BX + Math.cos(th)*.4; cy = 1.32 - dn*.021; cz = Math.sin(th)*.4; }
    }
    // カメラ：H2 ひへいの肩ごし（高い所から下りて、引かれてくる相手を追う）／H3 真横（じわっと寄り、ヒットでグッと寄って戻る）
    if (f < F_ARR){ t = eio(seg(f, C_H2, C_H2 + 26)); k = eio(seg(f, F_PULL, F_ARR));
      cam(lerp(AX - 1.9, AX - 1.3, t), lerp(3.0, 1.9, t) - k*.15, lerp(3.7, 2.7, t), lerp(.3, -.1, k), 1.0, 0, 36); }
    else { k = stop1 ? 1 : h1 < 0 ? 0 : 1 - eo(seg(h1, STOP1, STOP1 + 12));
      cam(MX - .05, 1.3, lerp(5.0, 4.8, seg(f, F_ARR, F_H1)) - k*.6 - seg(f, F_AGAIN, F_R0)*.1, MX, 1.12 + k*.06, 0, 26);
      if (h1 < 0){ tint = '#0b1238'; ta = .22*eo(seg(f, F_ARR, F_ARR + 6)); } }
    // コントローラーとコード
    if (flying){
      st.ctrl.visible = true; st.ctrl.position.set(cx, cy, cz); st.ctrl.rotation.set(f*.5, f*.9, f*.7); st.ctrl.scale.setScalar(f < F_WRAP ? 1.3 : 1);
      cordTo(cx, cy, cz, f >= F_YANK ? 0 : .12);
      if (f >= F_WRAP) wrapOn(BX, 0, Math.min(4, 1 + Math.floor((f - F_WRAP)/6)), 0, f >= F_YANK ? .9 : 1, 1);
    } else if (f >= F_PULL){
      st.ctrl.scale.setScalar(1); wrapOn(bx, 0, 4, rz, sxy[0], sxy[1]); cordTo(bx - .27, H*.6*sxy[1], .05, f < F_ARR ? 0 : .22);
      st.ctrl.visible = true; st.ctrl.position.set(bx - .05, H*.52*sxy[1], .3); st.ctrl.rotation.set(0, 0, .3);
    }
    // ハリセン（構えの 1F 目で出し切る）
    if (f >= F_ARR){ var hitNow = h1 >= 0 && h1 < STOP1 + 4; if (hitNow) aim(); var ha = h1 < 0 ? HW + (hs(f, 5) - .5)*.05 : hitNow ? aimA : f < F_AGAIN ? 2.25 : .25; hari(st.hari, ha, hitNow ? aimL : back(seg(f, F_ARR, F_ARR + 4))*HL); }
    if (h1 >= 0 && h1 < STOP1 + 3) burst(aimX - .05, aimY, .45, (h1 < 2 ? lerp(.2, .42, h1/2) : .42 + h1*.01)*(h1 >= STOP1 ? 1 - (h1 - STOP1)/3 : 1), h1*.4);
    // 文字（同時に 2 つまで、1 つ 40F 前後）
    if (f >= F_WRAP && f < F_WRAP + 40) ui('gr', 'ぐるぐるぐる', 'mid', 66, 22, { rot:4, color:'#9fe3ff' });
    if (f >= F_YANK && f < F_YANK + 40) ui('gi', 'ぐいっ', 'cue', 34, 28, { rot:-8, scale:lerp(1.6, 1, eo(seg(f, F_YANK, F_YANK + 4))), alpha:1 - seg(f, F_YANK + 32, F_YANK + 40) });
    if (h1 >= 0 && h1 < 34) ui('pn', 'パァン', 'big', 37, 22, { color:W, rot:-8, scale:lerp(2.2, 1.1, back(seg(h1, 0, 5))), alpha:1 - seg(h1, 26, 34) });
    if (h1 >= 2) ui('ct', '1回目', 'big', 68, 18, { color:'#ffcf3a', rot:4, scale:lerp(2.4, 1.1, back(seg(h1, 2, 8))) });
    if (f >= F_AGAIN) ui('mo', 'もう一回、再現お願いします', 'line', 50, 82, { scale:lerp(1.5, 1.15, back(seg(f, F_AGAIN, F_AGAIN + 6))) });
    fl(F_H1, [[W, .7], [D0, .45], [W, .25]]);
    hit(F_WIND, null, 'cursor'); hit(F_THROW, 'whiff', 'harisen_swing'); hit(F_WRAP + 1, null, 'cursor'); hit(F_WRAP + 9, null, 'cursor'); hit(F_WRAP + 17, null, 'cursor'); hit(F_YANK, 'lt', 'slip'); hit(F_PULL + 2, null, 'whistle_fall'); hit(F_ARR, null, 'harisen_swing');
    hit(F_H1, 'hv', 'harisen'); hit(F_AGAIN, null, 'confirm');
  }
  else if (f < F_SIL){
    /* ===== 巻き戻して繰り返す：2…99回目（カメラは H3 と同じ真横のまま） ===== */
    var n = 0; for (i = 0; i < HT.length; i++) if (f >= HT[i]) n = i + 1;
    var p0 = n ? HT[n - 1] : F_R0, p1 = n < HT.length ? HT[n] : F_SIL, gap = p1 - p0, since = f - p0, stg = n < N1 ? 1 : n <= N2 ? 2 : 3;
    var hold = !n ? 0 : n <= N1 ? 5 : stg === 2 ? Math.min(4, Math.max(1, Math.round(gap*.2))) : 1, rwl = stg === 1 ? 14 : stg === 2 ? (gap >= 8 ? Math.round(gap*.3) : 1) : 0;
    var isHit = n > 0 && since < hold, rew = !isHit && since < hold + rwl, rk = rew ? seg(since, hold, hold + rwl) : 1;
    // この回の相手の出方：何をしても同じ結果になる（ガード、しゃがむ、跳ぶ…）
    var tr = tryOf(n) || TRY[Math.floor(hs(n, 7)*7)], prevTr = tryOf(n - 1) || TRY[Math.floor(hs(n - 1, 7)*7)];
    var cur = isHit || (rew && rk < .5) ? prevTr : tr, low = cur === 'crouch' || cur === 'cblock', jump = cur === 'airUp';
    var headY = low ? H*.6 : jump ? H*.95 + .32 : H*.92, k2 = eio(seg(f, HT[N1 - 1], HT[N2 - 1])), k3 = seg(f, HT[N2], F_SIL), k3e = eio(k3), v3 = stg === 3;
    // ひへい
    api.place(A, AX + (isHit ? jit(p0, hold, .02, 3) : 0), 0, 1);
    if (isHit) pose(A, 'tsH', HITP);
    else if (rew) api.pose(A, PS.get(A.id, 'tsH'), PS.get(A.id, 'tsW'), eo(rk));                                 // 巻き戻し：振り下ろしを逆にたどる
    else pose(A, 'tsW', WIND);
    // 相手
    squ = isHit ? [1.3, .64] : rew ? [lerp(1.3, 1, rk), lerp(.64, 1, rk)] : [1, 1];
    api.place(B, RX + (isHit ? jit(p0, hold + 2, .1, 1) : 0), jump && !isHit ? .32*(rew ? rk : 1) : 0, -1); B.obj.scale.set(squ[0], squ[1], squ[0]);
    if (isHit && !low) pose(B, 'guard', KNOCK); else pose(B, cur, { face: isHit ? 'sad' : 'surprise' });
    var byy = B.obj.position.y, lowk = low ? .62 : 1;
    // カメラ：真横のまま。① 止めたまま（テープのぶれだけ）② じわっと寄る ③ ゆっくり引いて少し上がる
    cam(MX - .05 + (rew && stg === 1 ? (hs(f, 9) - .5)*.03 : 0), 1.3 + k3e*.7, 4.7 - k2*.4 + k3e*2.1, MX, 1.12, 0, 26);
    // 背景と色：① 色あせたテープ ② だんだん色が濃く ③ デバッグ空間
    if (v3){ voidRoom('#070b1e', 1, 16); blob(0, AX, 0, 1); blob(1, RX, 0, 1.1); }
    if (rew && stg === 1) gr = 'saturate(.3) contrast(1.25) brightness(1.08) sepia(.3) hue-rotate(175deg)';
    else if (stg === 2){ gr = 'saturate(' + (1 + k2*.7).toFixed(2) + ') contrast(' + (1 + k2*.22).toFixed(2) + ')'; }
    // ハリセンと残像
    aim(); if (!isHit && !rew){ aimX = RX; aimY = headY + .1; }
    hari(st.hari, isHit ? aimA : rew ? lerp(aimA, HW, eo(rk)) : HW, isHit ? aimL : rew ? lerp(aimL, HL, rk) : HL);
    if (stg === 3) for (i = 0; i < st.ghost.length; i++){ var gh = st.ghost[i]; hari(gh, lerp(-1.3, 1.45, i/5) + (hs(f, i) - .5)*.35, HL + k3*.25, st.hari.position); gh.userData.m.color.set(i % 3 === 0 ? '#ff2d55' : i % 3 === 1 ? '#2de2ff' : '#ffffff'); gh.userData.m.opacity = .42; }
    wrapOn(B.obj.position.x, byy, 4, 0, squ[0], squ[1]*lowk); cordTo(RX - .27, H*.6*squ[1]*lowk + byy, .05, .22);
    st.ctrl.visible = true; st.ctrl.scale.setScalar(1); st.ctrl.position.set(RX - .05, H*.52*squ[1]*lowk + byy, .3); st.ctrl.rotation.set(0, 0, .3);
    if (n > 0 && since < hold + 2) burst(aimX - .05, aimY, .45, (since < 1 ? .26 : .4)*(since >= hold ? .6 : 1)*(stg === 3 ? 1.25 : 1), since*.5 + n);
    // 巻き戻しの絵：走査線（① は巻き戻しの間だけ、②③ は出しっぱなし）、青灰色、「◀◀」の印
    if (stg > 1 || rew) rewindFx(stg === 3 ? 1.5 : 0);
    if (rew && stg === 1){ tint = '#6f86c4'; ta = .26; }
    if (v3) speed(0, 0, 1.25, .2 + k3*.35);
    bars(.07 + k3e*.05);
    ui('rw', stg === 3 ? '◀◀ ×64' : stg === 2 ? '◀◀ ×8' : '◀◀', 'mid', 13, 19, { color:W });
    // カウンター：同じ場所で数だけ変わる。だんだん大きく。③ は真ん中の下で色ずれ
    if (n > N2){ var j57 = n === N2 + 1 ? 1 - seg(since, 0, 3) : 0;
      rgbText('ct', CT[n - 1] + '回目', 'big', 24, 72, { color:W, rot:-3, scale:1.5 + k3*1.0 + j57*.8 }, .5 + k3*1.1); }
    else { var pun = n > 0 && since < 6 ? 1 - since/6 : 0; ui('ct', (n ? CT[n - 1] : 1) + '回目', 'big', 68, 18, { color:'#ffcf3a', rot:4, scale:(stg >= 2 ? 1.1 + (n - N1)*.05 : 1.1)*(1 + pun*.4) }); }
    // 相手の心の声（① の 2 回だけ、巻き戻しから叩かれるまで出しっぱなし）→「同じ結果」
    if (stg === 1 && !isHit) ui('sy', n === 0 ? '（今度はガード…！）' : '（しゃがめば…！）', 'line', 60, 82, {});
    if (f >= HT[N1 - 1] && f < HT[N1 - 1] + 40) ui('sy2', '同じ結果', 'mid', 84, 50, { color:'#9fe3ff', scale:lerp(1.5, 1, eo(seg(f, HT[N1 - 1], HT[N1 - 1] + 5))) });
    if (f >= HT[N2 - 2]) ui('rt', '再現率 100%', 'mid', 84, 36, { color:'#9fe3ff' });
    if (n > 0 && n <= N1) fl(p0, [[W, .5], [D0, .3]]);
    fl(HT[N2], [[W, .6], [D0, .45], [W, .2]]);
    for (i = 0; i < HT.length; i++) if (api.cross(HT[i])){ var gp = (i < HT.length - 1 ? HT[i + 1] : F_SIL) - HT[i]; api.hit(i === N2 ? 'hv' : gp >= 8 ? 'md' : 'lt'); if (gp >= 5 || i % 2 === 0) api.sfx('harisen'); }
    hit(F_R0, null, 'blackout'); hit(F_R0 + 2, null, 'slip'); hit(HT[0] + 6, null, 'slip'); hit(HT[2] + 4, null, 'cursor'); hit(HT[4] + 3, null, 'cursor'); hit(HT[N2] + 1, null, 'alarm');
  }
  else if (f < FIN){
    /* ===== S1 無音の溜め：目を閉じて深呼吸「100回目」。最後に目を開ける ===== */
    B.obj.visible = false;
    var br = Math.sin(seg(f, F_SIL + 2, F_SIL + 36)*PI);   // 吸って、吐く
    api.place(A, AX, 0, 1); A.obj.rotation.y = .5;
    pose(A, 'noriW', { sp:[-.1*br, .15, 0], hd:[-.12*br, 0, 0], nA:[-.25, 0, .3 + br*.12, -.5], fA:[-.2, 0, .35 + br*.12, -.4], by:br*.025, face: f >= FIN - 8 ? 'normal' : 'closed' });
    A.obj.updateMatrixWorld(true);
    var hp = wpos(A.J.head, st.v3), ex = hp.x, ey = hp.y + .08; t = seg(f, F_SIL, FIN); cam(ex + .5, ey + .02, lerp(1.95, 1.45, t), ex + .03, ey, 0, 20);
    backdrop(3.6, '#04050a', 0); bars(.16);
    hari(st.hari, 2.75, HL);
    if (f >= F_SIL + 2 && f < F_SIL + 42) ui('su', 'すぅ……', 'mid', 70, 34, { color:'#8fa3c8', alpha:.8*(1 - seg(f, F_SIL + 34, F_SIL + 42)), scale:.8 });
    if (f >= F_SIL + 6) ui('hk', '100回目', 'big', 72, 50, { color:W, scale:lerp(.7, .9, eo(seg(f, F_SIL + 6, FIN))) });
  }
  else {
    /* ===== 決め：特大ハリセンで一閃 → 止め → 壁にめり込む →「修正済み」→ 決め絵 ===== */
    var h = f - F_HIT, rel = f - F_FLY, wl = f - F_WALL, sp5 = f - F_STAMP, hero = f >= F_HERO;
    st.wall.visible = true; st.wall.position.set(.9, 0, WALLZ);
    // ひへい：構え（体ごと大きくひねる）→ 2F で振り抜く → ひねり切ったヒットのポーズ → フォロースルーを長く
    api.place(A, A5 + (h >= 0 && rel < 0 ? jit(F_HIT, STOP, .03, 3) : 0), 0, 1);
    if (f < F_SW) pose(A, 'tsW', { sp:[-.3, -1.05, 0], nk:[.1, .5, 0], hd:[0, .3, 0], nA:[-2.4, 0, 1.25, -.25], nL:[.5, .16, .3], fL:[-.6, .12, .75], face:'normal' });
    else if (rel < 8) pose(A, 'tsH', { sp:[.4, 1.0, -.08], nk:[.05, -.45, 0], nA:[-1.5, 0, .2, -.05], nL:[.75, .12, .1], fL:[-.95, .1, .7], bz:.16, face:'laugh' });
    else if (!hero) pose(A, 'tsF', { sp:[.6, 1.15, -.05] });
    else { A.obj.rotation.y = -.25; pose(A, 'noriW', { nA:[-2.3, 0, .6, -2.2], sp:[-.08, .2, 0], face:'laugh' }); k = back(seg(f, F_HERO, F_HERO + 6)); A.obj.scale.set(1.06 - k*.06, .92 + k*.08, 1); }   // ハリセンを肩にかついでカメラへ
    // 相手：ふらふら →「く」の字で止め（大きく震える）→ 回りながら奥の壁へ → 大の字でめり込む → ずり落ちる
    var bx5 = B5, by5 = 0, bz5 = 0, brz = 0, bs = [1, 1], sl = Math.max(0, f - (F_HERO + 4))*.012;
    if (h < 0){ api.place(B, B5, 0, -1); B.obj.rotation.z = Math.sin(f*.3)*.07; pose(B, 'block', { face:'surprise', hd:[-.2, 0, .2] }); }
    else if (rel < 0){ bx5 = B5 + .12 + jit(F_HIT, STOP, .2, 1); by5 = Math.max(0, jit(F_HIT, STOP, .08, 2)); api.place(B, bx5, by5, -1, 1, .6); B.obj.scale.set(.8, 1.08, .8);   // 引きの絵で特大ハリセンの板に隠れないよう、少し手前に置く
      pose(B, 'hitH', { sp:[-.2, .6, .85], hd:[-.3, .3, .6], nA:[.9, 0, 1.5, -.3], fA:[.6, 0, 1.7, -.4], nL:[.5, .3, .2], fL:[-.3, .35, .5] }); }
    else if (wl < 0){ t = seg(f, F_FLY, F_WALL); bx5 = lerp(B5 + .12, WX, t); by5 = lerp(.3, WY - .8, t) + Math.sin(t*PI)*.9; bz5 = lerp(0, WALLZ + .25, t); brz = -rel*1.3;
      api.place(B, bx5 - Math.sin(brz)*.8, by5 + .8 - Math.cos(brz)*.8, -1, 1, bz5); B.obj.rotation.z = brz; pose(B, 'fall'); }
    else { k = wl < 6 ? 1 - wl/6 : 0; bs = [1 + k*.45, 1 - k*.4];
      api.place(B, WX, WY - .82 - sl + jit(F_WALL, 6, .05, 2), -1, 1, WALLZ + .2); B.obj.rotation.y = 0; B.obj.scale.set(bs[0], bs[1], 1); pose(B, 'splat');
      st.wcrack.visible = true; st.wcrack.position.set(WX, WY, WALLZ); st.wcrack.scale.setScalar(back(seg(wl, 0, 5))*1.1); }
    // カメラ：F1 引き（構えの間ゆっくり上がりながら寄り、ヒットでグッと寄る。止めの間は動かさない）／F2 壁からゆっくり引く ／F3 あおりの決め絵
    if (rel < 0){ t = eio(seg(f, FIN, F_SW)); cam(-.3 - t*.2, lerp(1.5, 1.95, t), lerp(8.9, 8.1, t), -.3, 1.25, 0, 30); if (f < F_SW){ tint = '#05070f'; ta = .3*seg(f, FIN + 10, F_SW); } }
    else if (!hero){ t = eio(seg(f, F_FLY, F_HERO)); cam(WX - .9 + t*.2, 1.75, WALLZ + lerp(5.2, 6.2, t), WX - .25, WY + .1, WALLZ, 32); }
    else { t = eo(seg(f, F_HERO, LEN)); cam(A5 - .75 - t*.1, lerp(.5, .62, t), lerp(2.5, 2.8, t), A5 + 1.25, 1.72, -1.6, 38); }
    bars(f < F_HIT ? .13 : hero ? .1*eo(seg(f, F_HERO, F_HERO + 8)) : 0);
    // 特大ハリセン（壁の絵では、画面の外のひへいの分は出さない）
    var len = lerp(HL, BIG, back(seg(f, FIN, FIN + 14)));
    var phi = f < F_SW ? -2.45 - seg(f, FIN + 14, F_SW)*.12 + (hs(f, 5) - .5)*.02 : f === F_SW ? -1.0 : f === F_SW + 1 ? .35 : 1.5 + jit(F_HIT, STOP, .02, 6);
    if (hero) hari(st.hari, -1.0, HL); else if (rel < 0) hariY(st.hari, phi, f < F_SW ? .32 : .04, len);
    if (f >= F_SW + 1 && rel < 0){ st.slash.visible = true; hand(A); st.slash.position.set(st.v1.x, st.v1.y + .05, st.v1.z); st.slash.rotation.set(0, 0, 0); st.slash.children[0].material.opacity = .6*(1 - seg(h, 6, STOP)); st.slash.children[1].material.opacity = .9*(1 - seg(h, 6, STOP)); }
    if (h >= 0 && rel < 0) wrapOn(bx5, by5, 4, .5, .8, 1.05, .6);
    if (h < 0){ wrapOn(B5, 0, 4, B.obj.rotation.z, 1, 1); st.ctrl.visible = true; st.ctrl.scale.setScalar(1); st.ctrl.position.set(B5 - .05, H*.52, .3); st.ctrl.rotation.set(0, 0, .3); }
    // ヒットマーク：止めの間も回して広げる（引きの絵なので小さめに、当たった側へずらして相手を隠さない）
    if (h >= 0 && rel < 0){ burst(B5 - .5, H*.8, .9, h < 3 ? lerp(.2, .5, h/3) : .5 + h*.008, h*.33); speed(.2, 0, .95, .6); }
    if (wl >= 0 && wl < 8) burst(WX, WY, WALLZ + .6, (wl < 2 ? .8 : 1.3)*(1 - wl/8)*1.6, wl*.4);
    // ハンコ「修正済み」
    if (sp5 >= 0){ st.stamp.visible = true; t = eo(seg(sp5, 0, 4)); st.stamp.position.set(WX - .1 + jit(F_STAMP + 4, 6, .04), WY + .15 - sl, lerp(-1, WALLZ + .75, t)); st.stamp.rotation.set(0, 0, -.2); st.stamp.scale.setScalar(lerp(2.2, 1, t)); }
    // 文字（画面の中央 38% 付近は K.O. のためにあける）
    if (f >= FIN + 6 && f < F_SW) ui('ex', '！', 'cue', 66, 24, { scale:1.3 });
    if (h >= 0 && h < 40){ k = 1 - seg(h, 32, 40);
      ui('pn', 'パァァン！！', 'big', 50 + jit(F_HIT, STOP, 2.5, 4), 78 + jit(F_HIT, STOP, 2, 5), { color:W, rot:-7, scale:lerp(1.6, 2.3, eo(seg(h, 0, 5))), alpha:k });
      ui('hc', '100回目', 'big', 82, 19, { color:'#ffcf3a', rot:4, scale:lerp(1.6, 1, eo(seg(h, 0, 6))), alpha:k }); }
    if (sp5 >= 4 && !hero) ui('fx', '状態：修正済み', 'mid', 30, 80, { color:'#3ddc84', scale:lerp(1.5, 1, back(seg(sp5, 4, 10))) });
    if (f >= F_HERO + 2) ui('db', 'デバック完了です！', 'line', 24, 24, { scale:lerp(1.9, 1.35, back(seg(f, F_HERO + 2, F_HERO + 8))), rot:-3 });
    if (f >= F_DMG) ui('dm', (o && o.name || '再現100回') + ' -' + (o && o.dmg || 400), 'big', 50, 84, { color:'#ffcf3a', rot:-3, scale:lerp(2.6, 1.15, back(seg(f, F_DMG, F_DMG + 8))) });
    // 明暗を交互に。ヒットの 2F 目は白黒を反転
    if (f === F_SW + 1){ tint = W; ta = .55; }
    fl(F_HIT, [[W, .95], null, [W, .6], [D0, .5], ['#ffcf3a', .35], [D0, .22]]); if (h === 1) gr = 'invert(1) contrast(1.2)';
    fl(F_WALL, [[W, .5], [D0, .3]]); fl(F_STAMP + 4, [['#3ddc84', .4], [D0, .25]]);
    hit(FIN + 1, null, 'cutin'); hit(FIN + 14, null, 'alarm'); hit(F_SW - 2, null, 'harisen_swing'); hit(F_HIT, 'hv', 'harisen'); hit(F_HIT + 1, null, 'explosion');
    hit(F_FLY, null, 'whistle_fall'); hit(F_WALL, 'hv', 'bounce'); hit(F_STAMP + 4, 'parry', 'camera_shutter'); hit(F_HERO + 2, null, 'confirm'); hit(F_DMG, 'star', 'chime');
  }
  if (A.scyHold) A.scyHold.visible = f < F_THROW;   // 手のコントローラーは投げたら消す（api.pose が毎回出すので、最後に決める）
  grade(gr); api.tint(tint, ta);
}

(window.FIGHT_CINE = window.FIGHT_CINE || {}).hihei = {
  name:'再現100回', len:LEN, shortLen:40 + (LEN - FIN), finishF:FIN,
  build:build, draw:draw,
  clear:function(api, st){ grade(''); if (!st || !st.all) return; for (var i = 0; i < st.all.length; i++) st.all[i].visible = false; }
};
})();
