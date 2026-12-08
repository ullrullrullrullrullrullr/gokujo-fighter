/* ひへいの3本技「再現100回」（SUPER-CONTRACT.md の形で登録する）
 *
 * カット割り（60fps、全 420F ＝ 7 秒）
 *   C1   0〜 40  カットイン：コントローラーを頭上に構え → 8F で画面を指さす「再現お願いします」
 *   C2  40〜120  つかみ：コントローラーを投げ、コードが相手を 3 周 → 引くと相手がコマのように回って目の前へ
 *                → ハリセンを大きく引いて（構え）92F でパァン「1回目」（8F の止め）→「もう一回」
 *   C3 120〜288  3段：「◀◀」と走査線で同じ瞬間を巻き戻して繰り返す。①ゆっくり 2 回（相手がガードしても、しゃがんでも同じ結果）
 *                ②叩くたびに別のカメラ（リプレイ）で加速 ③残像のハリセンと特大のカウンター「…57…99回目」
 *   C4 288〜316  無音の溜め：黒い幕の前で目を閉じて深呼吸「100回目」
 *   C5 316〜420  決め：ハリセンが画面幅まで伸びる（構え）→ 2F で画面の手前を通って一閃 → 334F でヒット、20F の止め
 *                → 相手は奥のバグ票の壁にめり込む →「修正済み」のハンコ →「デバック完了です！」「再現100回 -400」
 * 短縮版は C1 のあと C5 へ（finishF = 316）。
 *
 * 桜井流：構えは瞬時に極端に、振り抜きは 1〜2F／ヒットの瞬間のポーズ（胴をひねる、正中線をまたぐ）を止めで長く見せる／
 * 受け側を大きく・与えた側を小さく震わせ、大→小へ／フォロースルーを長く粘る／風切りは 1 枚の板を一瞬だけ／
 * フラッシュは明暗を交互に、揺れは縦→横／ヒットマークは止めの間も動かす／無音の溜め／連打の音は数を絞ってヒット音を優先。
 * draw は f だけから絵を決める（足し込まない）。ばらつきは api.hash。音は api.cross で 1 回だけ。
 */
(function(){
var PI = Math.PI;
function cl(x){ return x < 0 ? 0 : x > 1 ? 1 : x; }
function seg(f, a, b){ return cl((f - a)/(b - a)); }
function lerp(a, b, t){ return a + (b - a)*t; }
function eo(t){ t = cl(t); return 1 - (1 - t)*(1 - t)*(1 - t); }
function ei(t){ t = cl(t); return t*t*t; }
function back(t){ t = cl(t); var c = 2.4; return 1 + (c + 1)*Math.pow(t - 1, 3) + c*Math.pow(t - 1, 2); }

/* 調整用の数値（【】は仕様の呼び名） */
var LEN = 420, FIN = 316;
var AX = -1.2, BX = 1.2, RX = .12;        // 【立ち位置】【巻き取ったあとの相手の位置】
var F_THROW = 42, F_WRAP = 50, F_PULL = 68, F_ARR = 80;   // 【投げる】【巻き始め】【引く】【目の前に着く】
var F_H1 = 92, STOP1 = 8;                   // 【1回目のヒット】【止め】
// 【巻き戻しのヒット（2〜99回目）】間隔を 26F → 2F へ詰める
var HT = [134,160,182,200,215,227,237,245,252,258,263,267,271,274,277,280,282,284,286,288];
var CT = [2,3,4,5,7,9,12,16,21,28,36,45,57,66,75,83,90,95,98,99];
var F_SIL = 288;                            // 【無音の溜め】
var F_SW = 332, F_HIT = 334, STOP = 20;     // 【一閃】【ヒット】【止めの長さ】
var F_FLY = F_HIT + STOP, F_WALL = 366, F_STAMP = 378, F_DMG = 392;   // 【吹っ飛び】【壁】【ハンコ】【結果の文字】
var A5 = -1.7, B5 = .9;                     // 【決めの立ち位置】
var WALLZ = -4.4, WX = 2.5, WY = 1.55;      // 【壁の奥行き】【めり込む位置】
var BIG = 7.6;                              // 【特大ハリセンの長さ】

function build(api){
  var T = api.T, st = { all:[] }, i;
  function flat(c, op, noDepth){ var m = new T.MeshBasicMaterial({ color:c, side:T.DoubleSide }); if (op != null && op < 1){ m.transparent = true; m.opacity = op; m.depthWrite = false; } if (noDepth){ m.depthTest = false; m.depthWrite = false; m.transparent = true; } return m; }
  function M(geo, mat, parent, x, y, z){ var m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); (parent || root).add(m); return m; }
  function G(parent){ var g = new T.Group(); (parent || root).add(g); return g; }
  function reg(o){ st.all.push(o); return o; }
  var root = new T.Group(); api.add(root);
  st.vc = new T.PerspectiveCamera(28, 1, .1, 100); st.scr = G(); st.q1 = new T.Quaternion(); st.q2 = new T.Quaternion(); st.v1 = new T.Vector3(); st.v2 = new T.Vector3(); st.up = new T.Vector3(0, 1, 0); st.ax = new T.Vector3();

  // 背景の幕と流れる線
  st.bd = reg(G()); st.bdP = M(new T.PlaneGeometry(1, 1), flat('#10162e'), st.bd); st.bdP.scale.set(8, 4, 1);
  st.streak = []; for (i = 0; i < 12; i++) st.streak.push(M(new T.PlaneGeometry(1, 1), flat(i % 3 === 0 ? '#e8434f' : i % 3 === 1 ? '#3d7edb' : '#26305c', .9), st.bd, 0, 0, .01));

  // ハリセン：握る所が原点、+y が先。ひだは扇形の板を明暗交互に（はっきり描いた形）
  function harisen(ghost){
    var g = new T.Group(), half = .3, n = 9;
    if (ghost){ M(new T.CircleGeometry(1, 6, PI/2 - half, half*2), flat('#ffffff', .32), g); }
    else {
      M(new T.CircleGeometry(1.035, 8, PI/2 - half - .035, half*2 + .07), flat('#2b2224'), g, 0, 0, -.004);
      for (var j = 0; j < n; j++) M(new T.CircleGeometry(1, 1, PI/2 - half + j*half*2/n, half*2/n), flat(j % 2 ? '#d9d3c4' : '#fffdf6'), g);
      M(new T.PlaneGeometry(.085, .2), flat('#2b2224'), g, 0, .03, .003); M(new T.PlaneGeometry(.06, .17), flat('#e8434f'), g, 0, .03, .005);
    }
    root.add(g); return reg(g);
  }
  st.hari = harisen(); st.ghost = []; for (i = 0; i < 5; i++) st.ghost.push(harisen(1));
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

  // 巻き戻しの走査線とノイズの帯（画面に貼りつく層）
  st.scan = reg(G(st.scr)); st.scanL = [];
  for (i = 0; i < 16; i++){ var ln = M(new T.PlaneGeometry(8, .008), flat('#ffffff', .22, 1), st.scan, 0, 0, -1); ln.renderOrder = 40; st.scanL.push(ln); }
  st.band = M(new T.PlaneGeometry(8, .2), flat('#ffffff', .2, 1), st.scan, 0, 0, -1); st.band.renderOrder = 40;
  st.band2 = M(new T.PlaneGeometry(8, .05), flat('#0b1020', .45, 1), st.scan, 0, 0, -1); st.band2.renderOrder = 40;

  // 奥の壁：バグ票の大きな画面
  st.wall = reg(G()); M(new T.PlaneGeometry(40, 16), flat('#10162e'), st.wall, 0, 6, 0);
  var c = document.createElement('canvas'); c.width = 1024; c.height = 512; var x = c.getContext('2d'), ff = '"Dela Gothic One","Hiragino Sans",sans-serif';
  x.fillStyle = '#171f44'; x.fillRect(0, 0, 1024, 512); x.strokeStyle = 'rgba(120,150,255,.16)'; x.lineWidth = 2;
  for (i = 0; i <= 16; i++){ x.beginPath(); x.moveTo(i*64, 0); x.lineTo(i*64, 512); x.stroke(); } for (i = 0; i <= 8; i++){ x.beginPath(); x.moveTo(0, i*64); x.lineTo(1024, i*64); x.stroke(); }
  x.fillStyle = '#3d7edb'; x.fillRect(0, 0, 1024, 84); x.fillStyle = '#ffffff'; x.font = '900 52px ' + ff; x.textBaseline = 'middle'; x.fillText('BUG #0100　再現100回', 28, 44);
  x.font = '900 40px ' + ff; x.fillStyle = '#cfd9ff'; x.fillText('再現手順：1. ハリセンで叩く', 28, 150); x.fillText('再現率　：100 / 100', 28, 222); x.fillText('担当　　：インターン', 28, 294); x.fillStyle = '#ffcf3a'; x.fillText('状態　　：対応中…', 28, 366);
  x.strokeStyle = '#3d7edb'; x.lineWidth = 10; x.strokeRect(5, 5, 1014, 502);
  var wt = new T.CanvasTexture(c); wt.anisotropy = 4; st.panel = M(new T.PlaneGeometry(9.6, 4.8), new T.MeshBasicMaterial({ map:wt }), st.wall, 0, 2.9, .02);
  // 壁のひびとハンコ
  st.wcrack = reg(G()); for (i = 0; i < 9; i++){ var cr = M(new T.PlaneGeometry(1, .035), flat('#ffffff'), st.wcrack, 0, 0, .04); cr.geometry.translate(.5, 0, 0); cr.rotation.z = i*PI*2/9 + api.hash(i, 3)*.5; cr.scale.x = .7 + api.hash(i, 4)*1.3; }
  M(new T.CircleGeometry(.75, 14), flat('#0a0e22'), st.wcrack, 0, 0, .03);
  st.stamp = reg(G()); var sm = flat('#3ddc84');
  [[0, .52, 3.5, .09], [0, -.52, 3.5, .09], [-1.71, 0, .09, 1.13], [1.71, 0, .09, 1.13]].forEach(function(q){ M(new T.PlaneGeometry(q[2], q[3]), sm, st.stamp, q[0], q[1], 0); });
  var stx = api.text('修正済み', .86, '#3ddc84', '#0b3d22'); st.stamp.add(stx);
  return st;
}

function draw(api, st, f, A, B, o){
  var T = api.T, PS = window.FIGHT_POSES, H = B.H || 1.7, i, t, k;
  function hs(a, b){ return api.hash(a, b); }
  function pose(F, name, ov){ if (!ov){ api.pose(F, name); return; } var b = PS.get(F.id, name), P = {}, q; for (q in b) P[q] = b[q]; for (q in ov) P[q] = ov[q]; api.pose(F, P); }
  function ui(key, text, cls, x, y, opt){ api.ui(key, text, cls, x, y, opt); }
  function hit(F0, kind, snd){ if (api.cross(F0)){ if (kind) api.hit(kind); if (snd) api.sfx(snd); } }
  function shk(F0, n, amp, ch){ var d = f - F0; if (d < 0 || d >= n) return 0; return (d % 2 ? -1 : 1)*amp*(1 - d/n)*(.65 + .35*hs(f, 40 + (ch || 0))); }
  var cp = null;
  function cam(px, py, pz, tx, ty, tz, fov, sx, sy){
    sx = sx || 0; sy = sy || 0; px += sx; tx += sx; py += sy; ty += sy;
    api.cam(px, py, pz, tx, ty, tz, fov); cp = { px:px, py:py, pz:pz, tx:tx, ty:ty, tz:tz, fov:fov };
    st.vc.position.set(px, py, pz); st.vc.lookAt(tx, ty, tz); st.vc.updateMatrixWorld();
    st.scr.position.set(px, py, pz); st.scr.quaternion.copy(st.vc.quaternion); var h = Math.tan(fov*PI/360); st.scr.scale.set(h, h, 1);
  }
  function bill(m){ m.quaternion.copy(st.vc.quaternion); }
  function backdrop(dist, color, lines){
    var dx = cp.tx - cp.px, dy = cp.ty - cp.py, dz = cp.tz - cp.pz, L = Math.sqrt(dx*dx + dy*dy + dz*dz) || 1, h = Math.tan(cp.fov*PI/360)*dist;
    st.bd.visible = true; st.bd.position.set(cp.px + dx/L*dist, cp.py + dy/L*dist, cp.pz + dz/L*dist); bill(st.bd); st.bd.scale.set(h, h, 1); st.bdP.material.color.set(color);
    for (var q = 0; q < st.streak.length; q++){ var sk = st.streak[q], u = ((hs(q, 11) + f*(.04 + hs(q, 12)*.05)) % 1); sk.visible = !!lines;
      sk.position.set(lerp(-2.6, 2.6, u), lerp(-1.1, 1.1, hs(q, 13)) - (u - .5)*.4, .01); sk.rotation.z = -.16; sk.scale.set(.5 + hs(q, 14)*1.3, .012 + hs(q, 15)*.05, 1); }
  }
  // ハリセンを手に持たせる。a：画面の中での傾き（0 ＝真上、＋で前へ倒れる）
  function hand(F){ F.obj.updateMatrixWorld(true); return F.J.rHand.getWorldPosition(st.v1); }
  function hari(g, a, len, p){ g.visible = true; g.position.copy(p || hand(A)); g.rotation.set(0, 0, -a); g.scale.set(len, len, 1); }
  // 特大ハリセン：床と水平に振る。phi：0 ＝カメラの方、π/2 ＝相手の方。eps：先の上がり
  function hariY(g, phi, eps, len){ g.visible = true; g.position.copy(hand(A)); st.q1.setFromAxisAngle(st.up, phi - PI/2); st.q2.setFromAxisAngle(st.ax.set(0, 0, 1), -PI/2 + eps); g.quaternion.copy(st.q1).multiply(st.q2); g.scale.set(len*.75, len, 1); }
  function cordTo(x1, y1, z1, sag){   // ひへいの奥の手から (x1,y1,z1) へコードを張る（真ん中を少したるませる）
    A.obj.updateMatrixWorld(true); var p0 = A.J.lHand.getWorldPosition(st.v2), mx = (p0.x + x1)/2, my = (p0.y + y1)/2 - (sag || 0), mz = (p0.z + z1)/2;
    link(st.cord[0], p0.x, p0.y, p0.z, mx, my, mz); link(st.cord[1], mx, my, mz, x1, y1, z1);
  }
  function link(m, x0, y0, z0, x1, y1, z1){ var dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.sqrt(dx*dx + dy*dy + dz*dz) || .001; m.visible = true; m.position.set(x0, y0, z0); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(st.up, st.ax.set(dx/L, dy/L, dz/L)); }
  function wrapOn(x, y, n, rz, sx, sy, z){ st.wrap.visible = true; st.wrap.position.set(x, y, z || 0); st.wrap.rotation.set(0, 0, rz || 0); st.wrap.scale.set((sx || 1), (sy || 1)*H/1.7, (sx || 1)); for (var q = 0; q < 4; q++) st.rings[q].visible = q < n; }
  function burst(x, y, z, sc, rot){ st.burst.visible = true; st.burst.position.set(x, y, z); bill(st.burst); st.burst.rotateZ(rot); st.burst.scale.setScalar(sc); }
  function rewindFx(on, amt){
    st.scan.visible = on; if (!on) return;
    for (var q = 0; q < st.scanL.length; q++){ var ln = st.scanL[q]; ln.position.y = ((q/st.scanL.length + f*.031) % 1)*2 - 1 + (hs(f, q) - .5)*.02; ln.position.x = (hs(f, 60 + q) - .5)*.3; }
    st.band.position.y = ((f*.085) % 1)*2.4 - 1.2; st.band2.position.y = 1.1 - ((f*.06 + .4) % 1)*2.2; st.band.scale.y = 1 + amt;
  }

  for (i = 0; i < st.all.length; i++) st.all[i].visible = false;
  var tint = null, ta = 0, squ, hp;
  if (A.scyHold) A.scyHold.visible = f < F_THROW;   // 手のコントローラーは投げたら消す（相手に巻きついている）

  if (f < 40){
    /* ===== C1 カットイン：頭上に構え → 8F で指さす ===== */
    api.place(A, AX, 0, 1); A.obj.rotation.y = .55; B.obj.visible = false;
    if (f < 8) pose(A, 'ctrlW', { face:'normal' }); else pose(A, 'jabH', { sp:[.2, .62, -.04], hd:[.02, -.35, .1], fA:[-.3, 0, .6, -1.9], face:'laugh' });
    if (A.scyHold) A.scyHold.visible = true;
    k = lerp(1.6, 1, eo(seg(f, 0, 7)))*lerp(1, .93, seg(f, 7, 40));
    cam(AX + .15 + .9*k, 1.3 - .16*k, 2.6*k, AX + .18, 1.42, 0, 24, 0, f >= 8 ? shk(8, 8, .03) : 0);
    backdrop(4.2, '#10162e', 1);
    if (f >= 2) ui('nm', '再現100回', 'big', 50, 13, { color:'#9fe3ff', scale:lerp(1.5, .8, eo(seg(f, 2, 8))) });
    if (f >= 8) ui('l1', '再現お願いします', 'big', 50, 84, { color:'#ffffff', rot:-3, scale:f < 14 ? lerp(1.9, 1, back(seg(f, 8, 14))) : 1 });
    if (f === 8){ tint = '#ffffff'; ta = .55; } else if (f === 9){ tint = '#0b1020'; ta = .4; } else if (f === 10){ tint = '#ffffff'; ta = .2; }
    hit(1, null, 'cutin'); hit(8, 'parry', 'confirm');
  }
  else if (f < 120){
    /* ===== C2 つかみ：投げる → 巻く → 引く → 構え → パァン「1回目」 ===== */
    var h1 = f - F_H1, stop1 = h1 >= 0 && h1 < STOP1;
    // ひへい
    api.place(A, AX + (stop1 ? shk(F_H1, STOP1, .02, 3) : 0), 0, 1);
    if (f < F_THROW) pose(A, 'ctrlW');
    else if (f < F_PULL) pose(A, 'orderH', { sp:[.2, .55, 0], face:'laugh' });
    else if (f < F_ARR + 4) pose(A, 'tsW', { fA:[.35, 0, .3, -1.5], sp:[-.1, -.45, 0], face:'laugh' });        // コードをぐいっと引く
    else if (h1 < 0) pose(A, 'tsW', { sp:[-.34, -.85, 0], nk:[.1, .35, 0], nA:[-3.0, 0, .5, -.35], face:'normal' });   // 構え：大きく反って引く
    else if (h1 < STOP1 + 4) pose(A, 'tsH', { sp:[.5, .8, -.06], face:'laugh' });                                     // ヒット：胴をひねって振り下ろす
    else if (f < 110) pose(A, 'tsF');
    else pose(A, 'orderH', { sp:[.1, .3, 0], face:'wink' });                                                          // 「もう一回」
    // 相手
    var bx = BX, by = 0, yaw = null, rz = 0, sxy = [1, 1];
    if (f < F_WRAP) pose(B, 'guard');
    else if (f < F_PULL){ api.place(B, BX + shk(F_WRAP, 6, .03), 0, -1); pose(B, 'block', { face:'surprise' }); }
    if (f >= F_PULL){
      t = seg(f, F_PULL, F_ARR); bx = lerp(BX, RX, back(t)*.0 + eo(t)); yaw = -(PI/2 - .38) + (1 - eo(t))*PI*2*3.5;   // コマのように回りながら寄ってくる
      if (f >= F_ARR && h1 < 0) rz = Math.sin((f - F_ARR)*.7)*.14*(1 - seg(f, F_ARR, F_H1));                           // 目が回ってふらふら
      if (stop1){ bx += shk(F_H1, STOP1, .11, 1); sxy = [1.28, .66]; } else if (h1 >= STOP1){ k = h1 - STOP1; sxy[1] = 1 + Math.sin(k*.85)*.3*(1 - seg(k, 0, 16)) - .34*(1 - seg(k, 0, 3)); sxy[0] = 1 - (sxy[1] - 1)*.6; }   // 潰れて、ボヨンと戻る
      api.place(B, bx, by, -1); if (yaw != null) B.obj.rotation.y = yaw; B.obj.rotation.z = rz; B.obj.scale.set(sxy[0], sxy[1], sxy[0]);
      if (h1 < 0) pose(B, f < F_ARR ? 'block' : 'guard', { face:'surprise', hd:[-.1, 0, .3] }); else pose(B, 'hitL', { sp:[.8, -.2, -.1], hd:[.45, .1, 0] });
    }
    // コントローラーとコード
    if (f >= F_THROW && f < F_PULL){
      st.ctrl.visible = true; var cx, cy, cz;
      if (f < F_WRAP){ t = eo(seg(f, F_THROW, F_WRAP)); cx = lerp(AX + .5, BX - .4, t); cy = 1.3 + Math.sin(t*PI)*.25; cz = .1; }
      else { var th = (f - F_WRAP)/(F_PULL - F_WRAP)*PI*2*3 + PI; cx = BX + Math.cos(th)*.4; cy = 1.32 - (f - F_WRAP)*.028; cz = Math.sin(th)*.4; }
      st.ctrl.position.set(cx, cy, cz); st.ctrl.rotation.set(f*.5, f*.9, f*.7); cordTo(cx, cy, cz, .12);
      if (f >= F_WRAP) wrapOn(BX, 0, Math.min(4, 1 + Math.floor((f - F_WRAP)/5)), 0, 1, 1);
    } else if (f >= F_PULL){
      wrapOn(bx, 0, 4, rz, sxy[0], sxy[1]); cordTo(bx - .27, H*.6*sxy[1], .05, f < F_ARR ? 0 : .22);
      st.ctrl.visible = true; st.ctrl.position.set(bx - .05, H*.52*sxy[1], .3); st.ctrl.rotation.set(0, 0, .3);
    }
    // ハリセン
    if (f >= F_PULL){ var ha = f < F_ARR + 4 ? -.7 : h1 < 0 ? -1.0 : h1 < STOP1 + 4 ? 1.5 : f < 110 ? 2.25 : 2.9;
      hari(st.hari, ha, back(seg(f, F_PULL, F_PULL + 5))*1.1); }
    if (h1 >= 0 && h1 < STOP1 + 3) burst(RX - .05, H*.98, .45, (h1 < 2 ? lerp(.25, .52, h1/2) : .52 + h1*.012)*(h1 >= STOP1 ? 1 - (h1 - STOP1)/3 : 1), h1*.4);
    // カメラ
    if (f < F_WRAP) cam(0, 1.25, lerp(6.6, 6.2, seg(f, 40, F_WRAP)), 0, 1.1, 0, 28);
    else if (f < F_PULL){ t = eo(seg(f, F_WRAP, F_WRAP + 8)); cam(lerp(0, BX - .5, t), 1.3, lerp(6.2, 4.4, t), lerp(0, BX - .1, t), 1.1, 0, 28); }
    else if (f < F_ARR){ cam(bx - .5, 1.3, 4.8, bx - .2, 1.1, 0, 28); }
    else { k = stop1 ? 1 : h1 >= STOP1 ? 1 - eo(seg(h1, STOP1, STOP1 + 10)) : 0; cam(-.55, 1.3, 4.8 - k*.75, -.5, 1.12 + k*.08, 0, 26, 0, shk(F_H1, 10, .09)); }
    if (f >= F_WRAP + 2 && f < F_PULL) ui('gr', 'ぐるぐるぐる', 'mid', 66, 24, { rot:(hs(f >> 2, 1) - .5)*12, color:'#9fe3ff' });
    if (f >= F_ARR + 2 && h1 < 0) ui('q', '！？', 'cue', 62, 22, {});
    if (h1 >= 0){ ui('pn', 'パァン', 'big', 37, 22, { color:'#ffffff', rot:-8, scale:lerp(2.2, 1.1, back(seg(h1, 0, 5))), alpha:1 - seg(h1, 14, 22) }); ui('c1', '1回目', 'big', 68, 22, { color:'#ffcf3a', rot:4, scale:lerp(2.4, 1.1, back(seg(h1, 2, 8))) }); }
    if (f >= 110) ui('mo', 'もう一回、再現お願いします', 'line', 36, 26, {});
    if (h1 === 0){ tint = '#ffffff'; ta = .7; } else if (h1 === 1){ tint = '#0b1020'; ta = .45; } else if (h1 === 2){ tint = '#ffffff'; ta = .25; }
    hit(F_THROW, 'whiff', 'harisen_swing'); hit(F_WRAP + 1, null, 'cursor'); hit(F_WRAP + 7, null, 'cursor'); hit(F_WRAP + 13, null, 'cursor'); hit(F_PULL, null, 'slip'); hit(F_ARR + 4, null, 'harisen_swing');
    hit(F_H1, 'hv', 'harisen'); hit(112, null, 'cursor');
  }
  else if (f < F_SIL){
    /* ===== C3 巻き戻して繰り返す：2…99回目 ===== */
    var n = 0; for (i = 0; i < HT.length; i++) if (f >= HT[i]) n = i + 1;
    var p0 = n ? HT[n - 1] : 120, p1 = n < HT.length ? HT[n] : F_SIL + 2, gap = p1 - p0, since = f - p0, ph = since/gap, stg = n < 2 ? 1 : n < 10 ? 2 : 3;
    var hold = n ? Math.min(4, Math.max(1, Math.round(gap*.2))) : 0, isHit = n > 0 && since < hold, rew = !isHit && ph < .56 && gap >= 8, rk = rew ? seg(since, hold, gap*.56) : 1;
    // この回の相手の出方：何をしても同じ結果になる（ガード、しゃがむ、跳ぶ…）
    var tries = ['block', 'crouch', 'airUp', 'cblock', 'block', 'crouch', 'airUp'], tr = n < 3 ? tries[n] : tries[Math.floor(hs(n, 7)*7)], prevTr = n < 1 ? 'guard' : n - 1 < 3 ? tries[n - 1] : tries[Math.floor(hs(n - 1, 7)*7)];
    var cur = isHit || (rew && rk < .5) ? prevTr : tr, low = cur === 'crouch' || cur === 'cblock', jump = cur === 'airUp';
    var headY = low ? H*.6 : jump ? H*.95 + .32 : H*.92, hitA = low ? 1.95 : jump ? 1.18 : 1.5;
    // ひへい
    api.place(A, AX + (isHit ? shk(p0, hold, .02, 3) : 0), 0, 1);
    if (isHit) pose(A, 'tsH', { sp:[.5, .8, -.06], face:'laugh' });
    else if (rew) api.pose(A, PS.get(A.id, 'tsH'), PS.get(A.id, 'tsW'), eo(rk));                                 // 巻き戻し：振り下ろしを逆にたどる
    else pose(A, 'tsW', { sp:[-.34, -.85, 0], nk:[.1, .35, 0], nA:[-3.0, 0, .5, -.35], face:'normal' });
    hari(st.hari, isHit ? hitA : rew ? lerp(hitA, -1.0, eo(rk)) : -1.0, 1.1);
    if (stg === 3) for (i = 0; i < st.ghost.length; i++) hari(st.ghost[i], lerp(-1.2, 1.3, i/4) + (hs(f, i) - .5)*.3, 1.1, st.hari.position);   // 残像
    // 相手
    squ = isHit ? [1.3, .64] : rew ? [lerp(1.3, 1, rk), lerp(.64, 1, rk)] : [1, 1];
    api.place(B, RX + (isHit ? shk(p0, hold + 2, .1, 1) : 0), jump && !isHit ? .32*(rew ? rk : 1) : 0, -1); B.obj.scale.set(squ[0], squ[1], squ[0]);
    if (isHit && !low) pose(B, 'hitL', { sp:[.8, -.2, -.1], hd:[.45, .1, 0] }); else pose(B, cur, { face: isHit ? 'sad' : 'surprise' });
    wrapOn(B.obj.position.x, B.obj.position.y, 4, 0, squ[0], squ[1]*(low ? .62 : 1)); cordTo(RX - .27, H*.6*squ[1]*(low ? .62 : 1) + B.obj.position.y, .05, .22);
    st.ctrl.visible = true; st.ctrl.position.set(RX - .05, H*.52*squ[1]*(low ? .62 : 1) + B.obj.position.y, .3); st.ctrl.rotation.set(0, 0, .3);
    if (n > 0 && since < hold + 2) burst(RX - .05, headY + .1, .45, (since < 1 ? .3 : .46)*(since >= hold ? .6 : 1)*(stg === 3 ? 1.25 : 1), since*.5 + n);
    // カメラ：①横の絵 ②叩くたびに別の位置（リプレイ）③正面で引きながら揺れる
    var pun = n > 0 && since < 6 ? 1 - since/6 : 0, jx = rew ? (hs(f, 9) - .5)*.05 : 0;
    if (stg === 1) cam(-.55 + jx, 1.3, 4.8 - pun*.4, -.5, 1.12, 0, 26, 0, n ? shk(p0, 6, .06) : 0);
    else if (stg === 2){ var an = n % 4;
      if (an === 0) cam(-.55 + jx, 1.3, 4.6 - pun*.4, -.5, 1.12, 0, 26, 0, shk(p0, 5, .06));
      else if (an === 1) cam(1.9 + jx, .45, 2.9, -.3, 1.2, 0, 33 - pun*2, shk(p0, 5, .05), 0);
      else if (an === 2) cam(-.55 + jx, 4.4, 3.1, -.45, .85, 0, 31 - pun*2, 0, shk(p0, 5, .06));
      else cam(-.05 + jx, 1.42, 2.9 - pun*.2, -.1, 1.25, 0, 25, 0, shk(p0, 5, .05)); }
    else { k = seg(f, HT[9], F_SIL); cam(-.55 + (hs(f, 9) - .5)*.04, 1.35, 4.6 + k*2.6, -.5, 1.15, 0, 28, (hs(f, 21) - .5)*(.03 + k*.07), (hs(f, 22) - .5)*(.04 + k*.1)); }
    // 巻き戻しの絵：走査線、「◀◀」、青灰色
    var rf = rew || (stg === 3 && (f % 4) < 2) || (gap < 8 && stg === 2 && since >= 1 && since < 3);
    rewindFx(rf, stg === 3 ? 1.5 : 0);
    if (rf){ ui('rw', '◀◀', 'cue', 9, 16, { color:'#ffffff', scale:1.1 }); tint = '#6f86c4'; ta = .3; }
    // カウンター：だんだん大きく、赤く
    if (n > 0){ var big3 = stg === 3 ? 1.5 + seg(f, HT[9], F_SIL)*1.3 : stg === 2 ? 1.15 + n*.03 : 1;
      ui('ct', CT[n - 1] + '回目', 'big', stg === 3 ? 50 + (hs(n, 1) - .5)*8 : 66, stg === 3 ? 22 + (hs(n, 2) - .5)*5 : 17, { color: stg === 3 ? '#ff5a66' : '#ffcf3a', rot:(hs(n, 3) - .5)*(stg === 3 ? 16 : 8), scale:big3*(1 + pun*.5) }); }
    if (stg === 1 && !isHit && !rew && n < 2) ui('sy', n === 0 ? '（今度はガード！）' : '（しゃがめば…！）', 'line', 62, 78, {});
    if (stg === 1 && isHit) ui('sy2', '同じ結果', 'mid', 60, 78, { color:'#9fe3ff' });
    if (stg === 3) ui('rt', '再現率 100%', 'mid', 50, 88, { color:'#9fe3ff' });
    if (isHit && since === 0 && gap >= 6){ tint = '#ffffff'; ta = .5; }
    for (i = 0; i < HT.length; i++) if (api.cross(HT[i])){ var gp = (i < HT.length - 1 ? HT[i + 1] : HT[i] + 2) - HT[i]; api.hit(gp >= 8 ? 'md' : 'lt'); if (gp >= 5 || i % 2 === 0) api.sfx('harisen'); }
    hit(120, null, 'slip'); hit(HT[0] + 5, null, 'slip'); hit(HT[1] + 4, null, 'slip'); hit(HT[2] + 4, null, 'slip'); hit(HT[4] + 3, null, 'slip');
  }
  else if (f < FIN){
    /* ===== C4 無音の溜め：目を閉じて深呼吸「100回目」 ===== */
    B.obj.visible = false;
    var br = Math.sin(seg(f, F_SIL + 2, F_SIL + 22)*PI);   // 吸って、吐く
    api.place(A, AX, 0, 1); A.obj.rotation.y = .5;
    pose(A, 'noriW', { sp:[-.1*br, .15, 0], hd:[-.12*br, 0, 0], nA:[-.25, 0, .3 + br*.12, -.5], fA:[-.2, 0, .35 + br*.12, -.4], by:br*.025, face: f < F_SIL + 22 ? 'closed' : 'normal' });
    hari(st.hari, 2.75, .95);
    cam(AX + .75, 1.42, lerp(2.9, 2.6, seg(f, F_SIL, FIN)), AX + .12, 1.4, 0, 22);
    backdrop(4.2, '#05060c', 0);
    if (f >= F_SIL + 3 && f < F_SIL + 20) ui('su', 'すぅ……', 'mid', 66, 30, { color:'#8fa3c8', alpha:.8, scale:.8 });
    if (f >= F_SIL + 20) ui('hk', '100回目', 'big', 68, 40, { color:'#ffffff', scale:lerp(.7, .9, eo(seg(f, F_SIL + 20, FIN))) });
  }
  else {
    /* ===== C5 決め：特大ハリセンで一閃 → 止め → 壁にめり込む →「修正済み」 ===== */
    var h = f - F_HIT, rel = f - F_FLY, wl = f - F_WALL, sp5 = f - F_STAMP;
    st.wall.visible = true; st.wall.position.set(.9, 0, WALLZ);
    // ひへい：構え（体ごと大きくひねる）→ 2F で振り抜く → ひねり切ったヒットのポーズ → フォロースルーを長く
    api.place(A, A5 + (h >= 0 && rel < 0 ? shk(F_HIT, STOP, .03, 3) : 0), 0, 1);
    if (f < F_SW) pose(A, 'tsW', { sp:[-.3, -1.05, 0], nk:[.1, .5, 0], hd:[0, .3, 0], nA:[-2.4, 0, 1.25, -.25], nL:[.5, .16, .3], fL:[-.6, .12, .75], face:'normal' });
    else if (rel < 8) pose(A, 'tsH', { sp:[.4, 1.0, -.08], nk:[.05, -.45, 0], nA:[-1.5, 0, .2, -.05], nL:[.75, .12, .1], fL:[-.95, .1, .7], bz:.16, face:'laugh' });
    else if (f < 384) pose(A, 'tsF', { sp:[.6, 1.15, -.05] });
    else { A.obj.rotation.y = .3; pose(A, 'noriW', { nA:[-2.3, 0, .6, -2.2], sp:[-.08, .2, 0], face:'laugh' }); }   // ハリセンを肩にかついでカメラへ
    var len = f < F_SW ? lerp(.95, BIG, back(seg(f, FIN, FIN + 9))) : f < 372 ? BIG : lerp(BIG, .95, eo(seg(f, 372, 380)));
    var phi = f < F_SW ? -2.45 - seg(f, FIN + 9, F_SW)*.12 + (hs(f, 5) - .5)*.03 : f === F_SW ? -1.0 : f === F_SW + 1 ? .35 : rel < 0 ? 1.5 + shk(F_HIT, STOP, .02, 6) : lerp(1.5, 2.5, eo(seg(rel, 0, 9)));
    if (f < 384) hariY(st.hari, phi, f < F_SW ? .32 : .04, len); else hari(st.hari, -1.0, .95);
    if (f >= F_SW + 1 && rel < 6){ st.slash.visible = true; hand(A); st.slash.position.set(st.v1.x, st.v1.y + .05, st.v1.z); st.slash.rotation.set(0, 0, 0); st.slash.children[0].material.opacity = .6*(1 - seg(rel, 0, 6)); st.slash.children[1].material.opacity = .9*(1 - seg(rel, 0, 6)); }
    // 相手：ふらふら →「く」の字で止め（大きく震える）→ 回りながら奥の壁へ → 大の字でめり込む → ずり落ちる
    var bx5 = B5, by5 = 0, bz5 = 0, brz = 0, bs = [1, 1];
    if (h < 0){ api.place(B, B5, 0, -1); B.obj.rotation.z = Math.sin(f*.5)*.07; pose(B, 'block', { face:'surprise', hd:[-.2, 0, .2] }); }
    else if (rel < 0){ bx5 = B5 + .12 + shk(F_HIT, STOP, .2, 1); by5 = Math.max(0, shk(F_HIT, STOP, .08, 2)); api.place(B, bx5, by5, -1); B.obj.scale.set(.8, 1.08, .8);
      pose(B, 'hitH', { sp:[-.2, .6, .85], hd:[-.3, .3, .6], nA:[.9, 0, 1.5, -.3], fA:[.6, 0, 1.7, -.4], nL:[.5, .3, .2], fL:[-.3, .35, .5] }); }
    else if (wl < 0){ t = seg(f, F_FLY, F_WALL); bx5 = lerp(B5 + .12, WX, t); by5 = lerp(.3, WY - .8, t) + Math.sin(t*PI)*.9; bz5 = lerp(0, WALLZ + .25, t); brz = -rel*1.3;
      api.place(B, bx5 - Math.sin(brz)*.8, by5 + .8 - Math.cos(brz)*.8, -1, 1, bz5); B.obj.rotation.z = brz; pose(B, 'fall'); }
    else { var sl = Math.max(0, f - 398)*.012; k = wl < 6 ? 1 - wl/6 : 0; bs = [1 + k*.45, 1 - k*.4];
      api.place(B, WX, WY - .82 - sl + shk(F_WALL, 6, .05, 2), -1, 1, WALLZ + .2); B.obj.rotation.y = 0; B.obj.scale.set(bs[0], bs[1], 1); pose(B, 'splat');
      st.wcrack.visible = true; st.wcrack.position.set(WX + .9, WY, WALLZ + .0); st.wcrack.scale.setScalar(back(seg(wl, 0, 5))*1.1); st.wcrack.position.x = WX; }
    if (h >= 0 && wl < 0){ if (rel < 0) wrapOn(bx5, by5, 4, .5, .8, 1.05); }
    if (h < 0){ wrapOn(B5, 0, 4, B.obj.rotation.z, 1, 1); st.ctrl.visible = true; st.ctrl.position.set(B5 - .05, H*.52, .3); st.ctrl.rotation.set(0, 0, .3); }
    // ヒットマーク：止めの間も回して広げる
    if (h >= 0 && rel < 5) burst(B5 + .05, H*.72, .5, (h < 3 ? lerp(.5, 1.5, h/3) : 1.5 + h*.02)*(rel > 0 ? 1 - rel/5 : 1), h*.33);
    if (wl >= 0 && wl < 8) burst(WX, WY, WALLZ + .6, (wl < 2 ? .8 : 1.3)*(1 - wl/8)*1.6, wl*.4);
    // ハンコ「修正済み」
    if (sp5 >= 0){ st.stamp.visible = true; t = eo(seg(sp5, 0, 4)); st.stamp.position.set(WX - .1 + shk(F_STAMP + 4, 6, .04), WY + .15 - Math.max(0, f - 398)*.012, lerp(-1, WALLZ + .75, t)); st.stamp.rotation.set(0, 0, -.2); st.stamp.scale.setScalar(lerp(2.2, 1, t)); }
    // カメラ：構えでじわっと寄る → ヒットでグッと寄って縦→横の揺れ → 飛ぶ相手を追う → 手前にひへい、奥に壁
    if (h < 0) cam(-.3, 1.9, lerp(8.6, 7.9, seg(f, FIN, F_SW)), -.3, 1.25, 0, 30, 0, f >= F_SW ? shk(F_SW, 3, .05) : 0);
    else if (rel < 0){ k = eo(seg(h, 0, 4)); cam(-.1 + k*.3, 1.7, 7.9 - k*1.5, .1, 1.2, 0, 30 - k*2, h >= 9 ? shk(F_HIT + 9, 14, .17, 1) : 0, shk(F_HIT, 11, .2)); }
    else if (wl < 0){ t = eo(seg(f, F_FLY, F_WALL)); cam(.2, 1.7, lerp(6.4, 7.4, t), lerp(.1, 1.2, t), lerp(1.2, 1.6, t), lerp(0, -2, t), 30, 0, shk(F_FLY, 8, .1)); }
    else cam(lerp(.2, -.1, eo(seg(wl, 0, 20))), 1.7, lerp(7.4, 7.9, eo(seg(wl, 0, 20))), 1.05, 1.62, -2, 30, shk(F_WALL, 10, .1, 1), shk(F_STAMP + 4, 8, .09));
    // 文字
    if (h < 0 && f >= FIN + 6) ui('ex', '！', 'cue', 62, 30, { scale:1.3 });
    if (h >= 0 && wl < 2) ui('pn', 'パァァン！！', 'big', 50 + shk(F_HIT, STOP, 2.5, 4), 20 + shk(F_HIT, STOP, 2, 5), { color:'#ffffff', rot:-7, scale:lerp(1.3, 2.3, eo(seg(h, 0, 5))) });
    if (f >= 384) ui('db', 'デバック完了です！', 'line', 27, 30, { scale:lerp(1.6, 1.2, back(seg(f, 384, 390))) });
    if (f >= F_DMG) ui('dm', (o && o.name || '再現100回') + ' -' + (o && o.dmg || 400), 'big', 50, 86, { color:'#ffcf3a', rot:-3, scale:lerp(2.6, 1.15, back(seg(f, F_DMG, F_DMG + 8))) });
    // 明暗を交互に
    if (f === F_SW + 1){ tint = '#ffffff'; ta = .55; }
    else if (h === 0){ tint = '#ffffff'; ta = .95; } else if (h === 1){ tint = '#0b1020'; ta = .75; } else if (h === 2){ tint = '#ffffff'; ta = .65; } else if (h === 3){ tint = '#0b1020'; ta = .5; } else if (h === 4){ tint = '#ffcf3a'; ta = .35; } else if (h === 5){ tint = '#0b1020'; ta = .22; }
    else if (wl === 0){ tint = '#ffffff'; ta = .5; } else if (wl === 1){ tint = '#0b1020'; ta = .3; }
    else if (sp5 === 4){ tint = '#3ddc84'; ta = .4; } else if (sp5 === 5){ tint = '#0b1020'; ta = .25; }
    hit(FIN + 1, null, 'cutin'); hit(F_SW - 2, null, 'harisen_swing'); hit(F_HIT, 'hv', 'harisen'); hit(F_HIT + 1, null, 'explosion');
    hit(F_FLY, null, 'whistle_fall'); hit(F_WALL, 'hv', 'bounce'); hit(F_STAMP + 4, 'parry', 'camera_shutter'); hit(F_DMG, 'star', 'chime');
  }
  api.tint(tint, ta);
}

(window.FIGHT_CINE = window.FIGHT_CINE || {}).hihei = {
  name:'再現100回', len:LEN, shortLen:40 + (LEN - FIN), finishF:FIN,
  build:build, draw:draw,
  clear:function(api, st){ if (!st || !st.all) return; for (var i = 0; i < st.all.length; i++) st.all[i].visible = false; }
};
})();
