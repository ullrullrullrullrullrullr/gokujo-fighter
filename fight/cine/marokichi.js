/* まろきちの3本技「特別監査」（SUPER-CONTRACT.md の形で登録する）
 *
 * カット割り（60fps、全 496F ＝ 約 8.3 秒、24 カット）
 *  [カットイン]
 *   C1    0〜 40  ステッキを引いて（構え）→ 8F で画面へ突き出す「監査に入ります」。片眼鏡がキラッ、カメラは一気に寄ってからじわっと
 *  [つかみ：寒いダジャレ]
 *   C2a  40〜 52  あおり：大きく反って息を吸う
 *   C2b  52〜 70  2 人の引き：ダジャレの文字が口から出て、ゆっくり相手へ
 *   C2c  70〜 90  相手の顔の寄り：きょとん → 84F、その顔のまま凍る「カチーン」
 *   C2d  90〜120  ドンと引く：氷のトゲが足もとから波のように広がり、文字も凍って床に落ちる。室温が下がる
 *  [3段：差押の赤札]
 *   C3a 120〜170  1 枚ずつ、貼るたびにカメラを変える（おでこの寄り → 胸の真横 → ひざをあおる）「ペタ」
 *   C3b 170〜243  下からあおって回り込む。間隔が 14F → 7F に詰まる
 *   C3c 243〜288  正面の引き。3名体制（分身が反対側と氷の上）で 3F ごとに連打、揺れが増す
 *   C3d 288〜300  特大の 1 枚が手前から飛んできて氷ごと覆う「一括差押」
 *  [無音の溜め]
 *   C4a 300〜316  暗く静かな横の絵。特大の札がはがれてパタンと倒れる
 *   C4b 316〜334  ステッキの先の寄り：コツン「…失礼」、ひびが走る
 *   C4c 334〜350  氷ごしに奥を見る：黒船の影と汽笛
 *  [決め]（finishF = 350）
 *   C5a 350〜358  正面のあおり：赤い日輪を背に黒船。まろきちが横へ飛びのく「幕末の志士、参る」
 *   C5b 358〜365  凍った相手ごしに、船がぐんぐん大きくなる
 *   C5c 365〜377  真横：船首が画面に入ってくる。368F からスローモーション（青く沈めて無音）
 *   C5d 377〜388  スローモーションの寄り：船首の先が、おでこの札に届くまで
 *   C5e 388〜395  真横で激突。ここから 20F の止め（明暗のフラッシュ、縦→横の揺れ、カメラが変わるたびに寄りの一撃）
 *   C5f 395〜402  止めの 2 つ目：正面のあおり
 *   C5g 402〜408  止めの 3 つ目：氷の中の相手、ひびだらけ
 *   C5h 408〜420  粉砕：氷と札が手前へ飛び散り、船体が画面を横切って場面転換
 *   C5i 420〜496  残骸にモザイク「監査上、お見せできません」。まろきちが一礼 → 黒帯が開いて「特別監査 -400」
 * 全編：シネマスコープの黒帯（始まりに入り、結果の文字の前に開く）。
 * 短縮版は C1 のあと C5 へ（finishF = 350）。
 *
 * 桜井流：構えは瞬時に極端に（ポーズは補間せず切り替える）／ヒットの瞬間のポーズと止めを一番長く見せる／受け側を大きく震わせ大→小へ／
 * フラッシュは明暗を交互に／揺れは縦→横でパターンを変え、最初強く収束／ヒットマークは止めの間も動かす・暗い色も混ぜる／
 * 爆発は閃光→破片→残骸（収束）／無音の溜めで直後の一撃を立てる／音は主役（ヒット）を優先し、連打では数を絞る。
 * draw は f だけから絵を決める（足し込まない）。ばらつきは api.hash。音は api.cross で 1 回だけ。
 */
(function(){
var PI = Math.PI;
function cl(x){ return x < 0 ? 0 : x > 1 ? 1 : x; }
function seg(f, a, b){ return cl((f - a)/(b - a)); }
function lerp(a, b, t){ return a + (b - a)*t; }
function eo(t){ t = cl(t); return 1 - (1 - t)*(1 - t)*(1 - t); }     // 速く出て止まる
function ei(t){ t = cl(t); return t*t*t; }                            // ゆっくり出て加速
function back(t){ t = cl(t); var c = 2.4; return 1 + (c + 1)*Math.pow(t - 1, 3) + c*Math.pow(t - 1, 2); }   // 行き過ぎて戻る

/* 調整用の数値（【】は仕様の呼び名） */
var FIN = 350;
var F_FREEZE = 84;            // 【凍る瞬間】
var F_TAP = 318;              // 【ステッキでコツン】
var F_SLOW = 368, F_HIT = 388, STOP = 20;   // 【スローモーションの始まり】【黒船の激突】【止めの長さ】
var F_WIPE = F_HIT + 26, F_AFTER = F_HIT + 32, LEN = F_AFTER + 76;   // 【船体で場面転換】【残骸の絵】【全体の長さ】
var AX = -1.25, BX = 1.25;    // 【立ち位置】
var ZHIT = -8.4, SHIP = 2.4;  // 【激突のときの船の位置（船首が氷に届く）】【船の大きさ】
// 【札を貼るフレーム】①3枚 ②7枚 ③10枚（間隔を 18F → 3F へ詰める）
var TG = [132,150,166, 180,192,203,213,222,230,237, 243,248,253,257,261,265,268,271,274,277];
var F_BIG = 288;              // 【特大の札】

function build(api){
  var T = api.T, K = window.GOKUJO_CHARS_GLB || window.GOKUJO_CHARS || {};
  var st = { all:[] };
  function toon(c, o){ return K.toonMat ? K.toonMat(c, o) : new T.MeshLambertMaterial({ color:c }); }
  function flat(c, op, noDepth){ var m = new T.MeshBasicMaterial({ color:c, side:T.DoubleSide, fog:false }); if (op != null && op < 1){ m.transparent = true; m.opacity = op; m.depthWrite = false; } if (noDepth){ m.depthTest = false; m.depthWrite = false; m.transparent = true; } return m; }
  function facet(c){ return new T.MeshLambertMaterial({ color:c, flatShading:true, emissive:'#27506e', emissiveIntensity:.35 }); }
  function ol(m, w){ try { if (K.outline) K.outline(m, w || .012); } catch (e){} return m; }
  function M(geo, mat, parent, x, y, z){ var m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); (parent || root).add(m); return m; }
  function G(parent){ var g = new T.Group(); (parent || root).add(g); return g; }
  function reg(o){ st.all.push(o); return o; }
  var root = new T.Group(); api.add(root);

  // 画面に貼りつく層（カメラの前 1m。縦 ±1 が画面の上下）
  st.vc = new T.PerspectiveCamera(28, 1, .1, 100);
  st.scr = G();
  // シネマスコープの黒帯（上下）
  st.bars = [1, -1].map(function(q){ var b = M(new T.PlaneGeometry(8, .4), flat('#000000', null, 1), st.scr, 0, q*1.0, -1); b.renderOrder = 45; return b; });
  // 奥の空：暗い幕と赤い日輪（黒船を影絵で見せる）
  st.sun = reg(G()); M(new T.PlaneGeometry(320, 170), flat('#231035'), st.sun, 0, 0, -4); M(new T.CircleGeometry(17, 48), flat('#e8434f'), st.sun, 0, 0, -2); M(new T.CircleGeometry(13.5, 48), flat('#ff7a5c'), st.sun);
  // 背景の幕と流れる線（カットイン用）
  st.bd = reg(G()); st.bdP = M(new T.PlaneGeometry(1, 1), flat('#0f2a17'), st.bd); st.bdP.scale.set(8, 4, 1);
  st.streak = [];
  for (var i = 0; i < 12; i++){ var sk = M(new T.PlaneGeometry(1, 1), flat(i % 3 ? '#1f5a2c' : '#c9a227', i % 3 ? .9 : .7), st.bd, 0, 0, .01); st.streak.push(sk); }
  // 片眼鏡のキラッ（4 方向の光）
  st.kira = reg(G());
  [0, PI/2, PI/4, -PI/4].forEach(function(a, j){ var b = M(new T.PlaneGeometry(j < 2 ? .5 : .26, .03), flat('#ffffff', null, 1), st.kira); b.rotation.z = a; b.renderOrder = 26; });
  M(new T.CircleGeometry(.05, 12), flat('#fff6c8', null, 1), st.kira).renderOrder = 27;

  // ダジャレの文字
  st.joke = reg(api.text('布団がふっとんだ', .3, '#e9f8ff', '#1b2130')); root.add(st.joke);
  // 氷：相手を包む塊
  st.ice = reg(G());
  st.iceBox = M(new T.BoxGeometry(1, 1, 1), flat('#bfe6ff', .46), st.ice, 0, .5, 0);
  st.iceEdge = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)), new T.LineBasicMaterial({ color:'#ffffff' })); st.iceEdge.position.y = .5; st.ice.add(st.iceEdge);
  st.iceHi = M(new T.PlaneGeometry(.12, .62), flat('#ffffff', .75), st.ice, -.27, .66, .505); st.iceHi.rotation.z = -.35;
  M(new T.PlaneGeometry(.05, .3), flat('#ffffff', .75), st.ice, -.12, .72, .505).rotation.z = -.35;
  // ひび（コツンで走る。線をつないだジグザグ）
  st.crack = reg(G(st.ice)); st.crackSeg = [];
  var cp = [[.06,.56],[-.07,.64],[.1,.72],[-.03,.8],[.14,.9],[.02,1.0],[.2,.47],[.3,.52],[.36,.4],[-.12,.46],[-.2,.36],[-.33,.4],[-.4,.28]];
  var link = [[0,1],[1,2],[2,3],[3,4],[4,5],[0,6],[6,7],[7,8],[0,9],[9,10],[10,11],[11,12]];
  link.forEach(function(q){ var a = cp[q[0]], b = cp[q[1]], dx = b[0]-a[0], dy = b[1]-a[1], L = Math.sqrt(dx*dx + dy*dy);
    var m = M(new T.PlaneGeometry(1, .02), flat('#ffffff'), st.crack, (a[0]+b[0])/2, (a[1]+b[1])/2, .51); m.scale.x = L; m.rotation.z = Math.atan2(dy, dx); st.crackSeg.push(m); });
  // 床から生える氷のトゲ
  st.spikes = [];
  var cone = new T.ConeGeometry(.5, 1, 5); cone.translate(0, .5, 0);
  for (i = 0; i < 18; i++){
    var back2 = i < 13, sx = back2 ? -5.2 + i*.86 + (api.hash(i, 3) - .5)*.5 : -4.4 + (i - 13)*2.2 + (api.hash(i, 3) - .5)*.6, sz = back2 ? -.75 - api.hash(i, 4)*1.3 : .95 + api.hash(i, 4)*.5;
    var sp = reg(M(cone, facet(i % 2 ? '#d6f1ff' : '#a8dcff'), root, sx, 0, sz)); sp.userData = { w:(back2 ? .3 : .2) + api.hash(i, 5)*.28, h:(back2 ? .9 : .3) + api.hash(i, 6)*(back2 ? 1.5 : .45), tilt:(api.hash(i, 7) - .5)*.5 };
    st.spikes.push(sp);
  }
  // 差押の赤札（20 枚＋特大）
  function tag(w, h, th){ var g = new T.Group(); M(new T.BoxGeometry(w, h, .012), flat('#e8434f'), g); M(new T.BoxGeometry(w + .03, h + .03, .006), flat('#7a0f18'), g, 0, 0, -.006);
    var t = api.text('差押', th, '#ffffff', '#7a0f18'); t.position.z = .012; g.add(t); root.add(g); return reg(g); }
  st.tags = []; for (i = 0; i < 20; i++) st.tags.push(tag(.36, .2, .17));
  st.bigTag = tag(2.5, 1.3, 1.05);
  // 黒船（船首が +z ＝ 手前を向く）
  st.ship = reg(G());
  (function(){
    var g = st.ship, hull = toon('#1d1b1c'), wood = toon('#6b4a32'), gold = toon('#c9a227');
    ol(M(new T.BoxGeometry(1.5, .85, 3.8), hull, g, 0, .5, 0), .02);
    var bg = new T.ConeGeometry(1.06, 1.5, 4); bg.rotateY(PI/4); bg.scale(1, 1, .57); var bow = ol(M(bg, hull, g, 0, .5, 2.65), .02); bow.rotation.x = PI/2;
    M(new T.BoxGeometry(1.54, .14, 3.84), toon('#8c1c22'), g, 0, .2, 0);
    M(new T.BoxGeometry(1.4, .08, 3.7), wood, g, 0, .95, 0);
    [-1, 1].forEach(function(q){ var w = ol(M(new T.CylinderGeometry(.62, .62, .2, 16), hull, g, q*.86, .55, -.25), .015); w.rotation.z = PI/2; var hb = M(new T.CylinderGeometry(.14, .14, .24, 10), gold, g, q*.86, .55, -.25); hb.rotation.z = PI/2;
      var eye = M(new T.BoxGeometry(.04, .16, .34), flat('#fff6c8'), g, q*.42, .68, 2.55); eye.rotation.y = q*.55; eye.rotation.x = -q*0; eye.rotation.z = q*.5; });   // 怒った目つきの灯り
    ol(M(new T.CylinderGeometry(.2, .25, 1.6, 12), toon('#141316'), g, 0, 1.75, -.35), .015); M(new T.CylinderGeometry(.215, .23, .2, 12), toon('#8c1c22'), g, 0, 2.2, -.35);
    [[1.0, 3.0], [-1.4, 2.5]].forEach(function(q){ M(new T.CylinderGeometry(.045, .055, q[1], 8), wood, g, 0, .95 + q[1]/2, q[0]);
      var sail = ol(M(new T.PlaneGeometry(1.7, q[1]*.5), toon('#f3efe6', { side:T.DoubleSide }), g, 0, 1.2 + q[1]*.52, q[0] + .06), .012); sail.userData.sail = 1; });
    var nm = api.text('黒船', .62, '#1b2130', '#f3efe6'); nm.position.set(0, 2.78, 1.1); g.add(nm);
    var fl = M(new T.BoxGeometry(.5, .28, .01), flat('#e8434f'), g, .27, 4.05, 1.0); var ft = api.text('監査', .2, '#ffffff', '#7a0f18'); ft.position.set(0, 0, .012); fl.add(ft);
    M(new T.SphereGeometry(.09, 10, 8), gold, g, 0, .78, 3.38);
  })();
  st.ship.traverse(function(q){ if (q.material && !q.material.map){ q.material.fog = false; } });   // 舞台の霧で遠くの船が白く溶けないように（影絵で見せる）
  st.smoke = []; for (i = 0; i < 6; i++) st.smoke.push(reg(M(new T.SphereGeometry(.3, 10, 8), flat('#2b2a2e'), root)));
  // 飛び散る氷のかけら
  st.shards = []; var tet = new T.TetrahedronGeometry(.16);
  for (i = 0; i < 26; i++) st.shards.push(reg(M(i % 3 ? tet : new T.BoxGeometry(.16, .22, .12), facet(i % 2 ? '#d6f1ff' : '#8fd0ff'), root)));
  // ヒットマーク（暗い輪＋明るいトゲ。止めの間も動かす）
  st.burst = reg(G());
  M(new T.RingGeometry(.62, .8, 28), flat('#1b2130', null, 1), st.burst).renderOrder = 24;
  var tri = new T.ConeGeometry(.13, 1, 3); tri.translate(0, .5, 0);
  for (i = 0; i < 12; i++){ var spk = M(tri, flat(i % 2 ? '#ffffff' : '#ffb300', null, 1), st.burst); spk.rotation.z = i*PI/6; spk.scale.set(1, i % 2 ? 1.05 : 1.5, .01); spk.renderOrder = 25; }
  M(new T.CircleGeometry(.4, 20), flat('#fff6c8', null, 1), st.burst).renderOrder = 26;
  // 画面を横切る船体（場面転換）
  st.wipe = reg(G(st.scr));
  var w1 = M(new T.PlaneGeometry(6, 2.4), flat('#141316', null, 1), st.wipe, 0, 0, -1); w1.renderOrder = 40;
  var w2 = M(new T.PlaneGeometry(6, .16), flat('#8c1c22', null, 1), st.wipe, 0, -.45, -1); w2.renderOrder = 41;
  for (i = 0; i < 5; i++){ var pt = M(new T.CircleGeometry(.09, 14), flat('#c9a227', null, 1), st.wipe, -2 + i*1.0, .2, -1); pt.renderOrder = 41; }
  // 残骸（氷の山）とモザイク
  st.heap = reg(G());
  [[-1.0,.2,.1,.5],[-.55,.36,-.15,.8],[.1,.5,-.2,1.05],[.7,.32,-.1,.74],[1.15,.17,.1,.44],[-.15,.14,.5,.34],[.5,.12,.55,.3],[-.8,.12,.5,.28],[.2,.95,-.2,.46]].forEach(function(q, j){
    var c = M(j % 2 ? new T.BoxGeometry(1, 1, 1) : new T.TetrahedronGeometry(.75), facet(j % 2 ? '#d6f1ff' : '#a8dcff'), st.heap, q[0], q[1], q[2]); c.scale.setScalar(q[3]); c.rotation.set(j*.7, j*1.3, j*.4); });
  var mc = document.createElement('canvas'); mc.width = 96; mc.height = 48; var mx = mc.getContext('2d'), seed = 7;
  for (var yy = 0; yy < 6; yy++) for (var xx = 0; xx < 12; xx++){ seed = (seed*1103515245 + 12345) & 0x7fffffff; var v = 120 + (seed % 110); mx.fillStyle = 'rgb(' + v + ',' + (v - 22) + ',' + (v - 8) + ')'; mx.fillRect(xx*8, yy*8, 8, 8); }
  st.mosTex = new T.CanvasTexture(mc); st.mosTex.magFilter = T.NearestFilter; st.mosTex.minFilter = T.NearestFilter; st.mosTex.wrapS = st.mosTex.wrapT = T.RepeatWrapping;
  st.mos = reg(M(new T.PlaneGeometry(1.5, .7), new T.MeshBasicMaterial({ map:st.mosTex, depthTest:false, depthWrite:false, transparent:true }), root)); st.mos.renderOrder = 30;
  var mt = api.text('自主規制', .24, '#ffffff', '#1b2130'); mt.position.set(0, .5, .01); mt.material.depthTest = false; mt.renderOrder = 31; st.mos.add(mt);
  // 3名体制（分身）
  st.pup = [];
  try { st.pup.push(api.puppet('marokichi')); st.pup.push(api.puppet('marokichi')); } catch (e){ st.pup = []; }
  return st;
}

function draw(api, st, f, A, B, o){
  var T = api.T, PS = window.FIGHT_POSES, H = B.H || 1.7, i, j, t, k;
  function hs(a, b){ return api.hash(a, b); }
  function pose(F, name, ov){ if (!ov){ api.pose(F, name); return; } var b = PS.get(F.id, name), P = {}, q; for (q in b) P[q] = b[q]; for (q in ov) P[q] = ov[q]; api.pose(F, P); }
  function ui(key, text, cls, x, y, opt){ api.ui(key, text, cls, x, y, opt); }
  function hit(F0, kind, snd){ if (api.cross(F0)){ if (kind) api.hit(kind); if (snd) api.sfx(snd); } }
  // 揺れ：最初強く、収束。偶数奇数で向きを返し、少しばらつかせる
  function shk(F0, n, amp, ch){ var d = f - F0; if (d < 0 || d >= n) return 0; return (d % 2 ? -1 : 1)*amp*(1 - d/n)*(.65 + .35*hs(f, 40 + (ch || 0))); }
  var cp = null;
  function cam(px, py, pz, tx, ty, tz, fov, sx, sy){
    sx = sx || 0; sy = sy || 0; px += sx; tx += sx; py += sy; ty += sy;
    api.cam(px, py, pz, tx, ty, tz, fov); cp = { px:px, py:py, pz:pz, tx:tx, ty:ty, tz:tz, fov:fov };
    st.vc.position.set(px, py, pz); st.vc.lookAt(tx, ty, tz); st.vc.updateMatrixWorld();
    st.scr.position.set(px, py, pz); st.scr.quaternion.copy(st.vc.quaternion); var h = Math.tan(fov*PI/360); st.scr.scale.set(h, h, 1);
  }
  function bill(m){ m.quaternion.copy(st.vc.quaternion); }
  function backdrop(dist, color){   // カメラの向こう dist m に幕を張る（cam のあとで呼ぶ）
    var dx = cp.tx - cp.px, dy = cp.ty - cp.py, dz = cp.tz - cp.pz, L = Math.sqrt(dx*dx + dy*dy + dz*dz) || 1, h = Math.tan(cp.fov*PI/360)*dist;
    st.bd.visible = true; st.bd.position.set(cp.px + dx/L*dist, cp.py + dy/L*dist, cp.pz + dz/L*dist); bill(st.bd); st.bd.scale.set(h, h, 1); st.bdP.material.color.set(color);
  }
  for (i = 0; i < st.all.length; i++) st.all[i].visible = false;
  for (i = 0; i < st.pup.length; i++) if (st.pup[i] && st.pup[i].obj) st.pup[i].obj.visible = false;
  var tint = null, ta = 0;
  var nTag = 0; for (i = 0; i < TG.length; i++) if (f >= TG[i]) nTag = i + 1;
  var lastTag = nTag ? f - TG[nTag - 1] : 99;

  /* ---- 氷と札（C2 の凍った瞬間から、激突の止めが終わるまで共通） ---- */
  function iceAt(x, y, jx, crackK, big){
    st.ice.visible = true; var g = back(seg(f, F_FREEZE, F_FREEZE + 7));
    st.ice.position.set(x + jx, y, 0); st.iceBox.scale.set(.98*g, H*1.04*g, .84); st.iceEdge.scale.copy(st.iceBox.scale); st.iceBox.position.y = st.iceEdge.position.y = H*.52*g;
    st.iceHi.visible = g > .9; st.iceHi.position.y = H*.75; st.ice.rotation.z = 0;
    st.crack.visible = crackK > 0; st.crack.scale.setScalar(big ? 1.9 : 1); st.crack.position.set(big ? -.1 : 0, big ? -.45 : 0, big ? -.085 : -.085);
    for (var q = 0; q < st.crackSeg.length; q++) st.crackSeg[q].visible = q < crackK*st.crackSeg.length;
  }
  function tagSpot(n){   // 札の貼り場所（氷の正面。最初の 3 枚はおでこ・胸・ひざ）
    if (n === 0) return [.02, H*.93, -.12]; if (n === 1) return [-.1, H*.62, .14]; if (n === 2) return [.12, H*.3, -.2];
    return [(hs(n, 1) - .5)*.78, H*(.1 + hs(n, 2)*.92), (hs(n, 3) - .5)*.9];
  }
  function tagsOn(x, y, jx){
    for (var n = 0; n < nTag; n++){ var g = st.tags[n], p = tagSpot(n), d = f - TG[n], sc = d < 4 ? lerp(2.6, 1, eo(d/4)) : 1;
      g.visible = true; g.position.set(x + jx + p[0], y + p[1], .43 + n*.004); g.rotation.set(0, 0, p[2]); g.scale.setScalar(sc*(n < 3 ? 1.25 : 1)); }
  }

  if (f < 40){
    /* ===== C1 カットイン：構え（引く）→ 8F で突き出す ===== */
    api.place(A, AX, 0, 1); A.obj.rotation.y = .62; B.obj.visible = false;
    if (f < 8) pose(A, 'caneSW', { face:'normal' }); else pose(A, 'caneH', { face:'wink', hd:[-.05, -.35, -.12] });
    k = lerp(1.6, 1, eo(seg(f, 0, 7)))*lerp(1, .93, seg(f, 7, 40));   // 一気に寄ってから、じわっと寄り続ける
    t = f >= 8 ? shk(8, 8, .03) : 0;
    cam(AX + .18 + .95*k, 1.34 - .2*k, 2.5*k, AX + .2, 1.5, 0, 24, 0, t);
    backdrop(4.2, '#0f2a17');
    for (i = 0; i < st.streak.length; i++){ var sk = st.streak[i], u = ((hs(i, 11) + f*(.035 + hs(i, 12)*.05)) % 1);   // 斜めに流れる線
      sk.position.set(lerp(2.6, -2.6, u), lerp(-1.1, 1.1, hs(i, 13)) + (u - .5)*.5, .01); sk.rotation.z = -.2; sk.scale.set(.5 + hs(i, 14)*1.3, .012 + hs(i, 15)*.05, 1); }
    if (f >= 8 && f < 22){ st.kira.visible = true; st.kira.position.set(AX + .27, 1.6, .32); bill(st.kira); t = f - 8; st.kira.scale.setScalar((t < 4 ? back(t/4)*.62 : lerp(.62, 0, seg(t, 4, 14)))); st.kira.rotateZ(t*.12); }
    if (f >= 2) ui('nm', '特別監査', 'big', 50, 13, { color:'#ffe9a8', scale:lerp(1.5, .8, eo(seg(f, 2, 8))) });
    if (f >= 8) ui('l1', '監査に入ります', 'big', 50, 84, { color:'#ffffff', rot:-3, scale:f < 14 ? lerp(1.9, 1, back(seg(f, 8, 14))) : 1 });
    if (f === 8){ tint = '#ffffff'; ta = .55; } else if (f === 9){ tint = '#0b1020'; ta = .4; } else if (f === 10){ tint = '#ffffff'; ta = .2; }
    hit(1, null, 'cutin'); hit(8, 'parry', 'camera_shutter');
  }
  else if (f < 120){
    /* ===== C2 つかみ：ダジャレ → 画面ごと凍る ===== */
    var fz = f >= F_FREEZE;
    api.place(A, AX, 0, 1);
    if (f < 52) pose(A, 'laughW', { sp:[-.42, -.2, 0], hd:[-.5, 0, 0] });        // 息を吸う（大きく反る）
    else if (f < 104) pose(A, 'guard', { sp:[-.18, .35, 0], hd:[-.15, -.2, 0], nA:[-2.5, 0, .95, -.35], fA:[-1.0, 0, 1.0, -.7], nL:[.4, .14, .1], fL:[-.45, .12, .4], sc:-.5, face:'laugh' });                          // 言い放つ
    else pose(A, 'laughH');                                                         // 自分で笑う
    t = fz ? shk(F_FREEZE, 20, .16) : 0;
    api.place(B, BX + t, 0, -1);
    if (!fz) pose(B, 'guard', { face: f > 70 ? 'surprise' : 'normal', hd: f > 70 ? [-.1, .1, .22] : [.04, .12, 0] });   // 70F〜きょとん（首をかしげる）
    else pose(B, 'hitH');
    // ダジャレの文字：口から出てふくらみ、相手へゆっくり寄る。凍ったら白くなって床へ落ちる
    if (f >= 52){
      st.joke.visible = true; var jx = lerp(AX + .55, .15, eo(seg(f, 52, 66))) + seg(f, 66, F_FREEZE)*.45, jy = 1.78 + Math.sin(f*.2)*.03*(fz ? 0 : 1), jr = 0, jsc = lerp(.15, 1, back(seg(f, 52, 62)));
      if (fz){ t = seg(f, 92, 103); jy = lerp(1.78, .18, ei(t)); jr = -.28*t; if (f >= 103) jy += Math.abs(Math.sin((f - 103)*.5))*.12*(1 - seg(f, 103, 113)); }
      st.joke.position.set(jx + (fz ? shk(F_FREEZE, 8, .05, 2) : 0), jy, .5); st.joke.rotation.set(0, 0, jr); st.joke.scale.setScalar(jsc); st.joke.material.color.set(fz ? '#9fd4ff' : '#ffffff');
    }
    if (fz){ iceAt(BX, 0, t, 0);
      for (i = 0; i < st.spikes.length; i++){ var sp = st.spikes[i], ud = sp.userData, d0 = F_FREEZE + 5 + Math.abs(sp.position.x - AX)*2.2, g = back(seg(f, d0, d0 + 6));   // まろきちの足もとから波のように生える
        sp.visible = g > 0; sp.scale.set(ud.w, ud.h*g, ud.w); sp.rotation.z = ud.tilt; } }
    if (f < 52) cam(AX + .95, .7, lerp(2.9, 2.6, seg(f, 40, 52)), AX + .05, 1.42, 0, 30);                                   // あおり：大きく息を吸う
    else if (f < 70) cam(0, 1.2, lerp(6.5, 6.0, seg(f, 52, 70)), 0, 1.15, 0, 28);                                          // 2 人の引き：文字が飛ぶ
    else if (f < F_FREEZE + 6){ k = fz ? shk(F_FREEZE, 6, .05, 1) : 0; cam(BX - 1.0, H*.9, lerp(2.9, 2.5, seg(f, 70, F_FREEZE)), BX - .12, H*.84, 0, 24 - (fz ? 2 : 0), 0, k); }   // 相手の顔：きょとん → その顔のまま凍る
    else { k = lerp(1.0, 0, eo(seg(f, F_FREEZE + 6, F_FREEZE + 16))); cam(0, 1.2, 6.2 + k, 0, 1.08, 0, 28, 0, shk(F_FREEZE + 6, 14, .09, 1)); }   // ドンと引いて、氷が波のように広がる
    if (f >= 72 && !fz) ui('q', '……？', 'mid', 70, 20, {});
    if (fz && f < 112) ui('kc', 'カチーン', 'big', 50, 52, { color:'#9fe3ff', rot:-4, scale:lerp(2.2, 1, back(seg(f, F_FREEZE, F_FREEZE + 7))) });
    if (f >= 88) ui('tp', '室温 ' + Math.round(lerp(24, -40, eo(seg(f, 88, 108)))) + '℃', 'mid', 15, 17, { color:'#9fe3ff' });
    if (f === F_FREEZE){ tint = '#ffffff'; ta = .9; } else if (f === F_FREEZE + 1){ tint = '#0b1a33'; ta = .6; } else if (f === F_FREEZE + 2){ tint = '#ffffff'; ta = .45; } else if (fz){ tint = '#8fd0ff'; ta = .2; }
    hit(41, null, 'gasp'); hit(52, 'whiff', null); hit(F_FREEZE, 'hv', 'blackout'); hit(103, 'lt', null);
  }
  else if (f < 300){
    /* ===== C3 差押の赤札：①1枚ずつ ②加速 ③3名体制で連打 → 特大の1枚 ===== */
    var stg = f < 176 ? 1 : f < 243 ? 2 : 3, jolt = lastTag < 5 ? .06*(1 - lastTag/5)*(nTag % 2 ? 1 : -1) : 0, bigT = f - F_BIG;
    if (bigT >= 4) jolt = shk(F_BIG + 4, 10, .1);
    api.place(B, BX + jolt, 0, -1); pose(B, 'hitH');
    iceAt(BX, 0, jolt, 0); tagsOn(BX, 0, jolt);
    for (i = 0; i < st.spikes.length; i++){ var s2 = st.spikes[i], u2 = s2.userData; s2.visible = true; s2.scale.set(u2.w, u2.h, u2.w); s2.rotation.z = u2.tilt; }
    // 貼る人：次の札の 4F 前から構え（腕を引く）、貼った瞬間に突き出して 4F 止める
    var nx = nTag < TG.length ? TG[nTag] - f : 99, wind = nx <= (stg === 1 ? 6 : 3), hitP = lastTag < (stg === 1 ? 6 : 3);
    var ax = stg === 3 ? BX - .95 : BX - .9 + (stg === 2 && hitP ? .08 : 0);
    api.place(A, ax, 0, 1);
    if (bigT >= 0) pose(A, bigT < 4 ? 'caneSW' : 'caneSH');
    else if (hitP) pose(A, nTag % 2 ? 'jabH' : 'caneH', { face:'laugh' });
    else if (wind) pose(A, 'jabW');
    else pose(A, stg === 1 ? 'guard' : 'jabW', { face:'laugh' });
    if (stg === 3 && bigT < 0){   // 3名体制：反対側と、氷の上（しゃがんで上から）
      for (i = 0; i < st.pup.length; i++){ var p = st.pup[i]; if (!p || !p.obj) continue; var ph = ((f + i*2) % 4) < 2, pg = back(seg(f, 243 + i*5, 249 + i*5)); if (pg <= 0) continue;
        if (i === 0){ api.place(p, BX + .95, 0, -1, pg); api.pose(p, ph ? 'jabH' : 'jabW'); }
        else { api.place(p, BX - .1, H*1.04, 1, pg*.92); api.pose(p, ph ? 'lowJabH' : 'lowJabW'); p.obj.rotation.y = .5; } }
    }
    // 特大の札：カメラの手前から飛んできて、氷ごと覆ってバン
    if (bigT >= 0){ st.bigTag.visible = true; t = eo(seg(bigT, 0, 4)); st.bigTag.position.set(BX - .1 + (bigT >= 4 ? jolt : 0), lerp(1.6, 1.0, t), lerp(4.2, .62, t)); st.bigTag.rotation.set(0, 0, lerp(.6, -.09, t)); st.bigTag.scale.setScalar(lerp(2.2, 1, t)); }
    // カメラ：①寄り（貼るたびにグッと寄る）②下からあおる ③正面で引きながら揺れが増す
    var punch = lastTag < 6 ? (1 - lastTag/6) : 0;
    if (stg === 1){ var sh1 = shk(TG[Math.max(0, nTag - 1)], 5, .02);
      if (f < 141) cam(BX - .75, H*.98, 2.7 - punch*.2, BX - .1, H*.9, 0, 26 - punch*2, 0, sh1);            // おでこ：顔の寄り
      else if (f < 158) cam(BX - 1.5, H*.66, 2.5 - punch*.2, BX - .15, H*.62, 0, 28 - punch*2, sh1, 0);     // 胸：真横ぎみ
      else cam(BX - .8, .16, 2.3, BX - .05, H*.45, 0, 34 - punch*2, 0, sh1); }                              // ひざ：足もとからあおる
    else if (stg === 2){ k = seg(f, 176, 243); cam(BX - 2.5 + k*.7, .5, 3.1 - k*.3, BX - .1, 1.12, 0, 31 - punch*2, shk(TG[Math.max(0, nTag - 1)], 4, .025), 0); }
    else { k = seg(f, 243, 288); cam(BX - .15, 1.6, 6.9 + k*1.2 - (bigT >= 4 ? eo(seg(bigT, 4, 9))*.9 : 0), BX - .15, 1.42, 0, 28, bigT >= 4 ? shk(F_BIG + 4, 14, .13, 1) : shk(TG[Math.max(0, nTag - 1)], 3, .02 + k*.04, 1), bigT >= 4 ? shk(F_BIG + 4, 10, .16) : shk(TG[Math.max(0, nTag - 1)], 3, .02 + k*.05)); }
    if (nTag > 0 && bigT < 4) ui('ct', '差押 ×' + nTag, 'big', stg === 1 ? 24 : 50, stg === 1 ? 20 : 15, { color:'#ff5a66', rot:(hs(nTag, 9) - .5)*10, scale:1 + punch*(.5 + nTag*.03) });
    if (lastTag < 7 && stg === 1) ui('pt', 'ペタ', 'mid', 66 + hs(nTag, 5)*8, 30 + hs(nTag, 6)*30, { alpha:1 - lastTag/7, rot:(hs(nTag, 7) - .5)*30 });
    if (stg === 3 && bigT < 0 && f >= 247) ui('s3', '（監査は3名体制で行います）', 'line', 50, 90, {});
    if (bigT >= 4) ui('bg', '一括差押', 'big', 50, 17, { color:'#ff5a66', rot:-4, scale:lerp(2.4, 1.2, back(seg(bigT, 4, 10))) });
    tint = '#8fd0ff'; ta = .16; if (bigT === 4){ tint = '#ffffff'; ta = .8; } else if (bigT === 5){ tint = '#3a0a10'; ta = .55; } else if (bigT === 6){ tint = '#ffffff'; ta = .35; }
    for (i = 0; i < TG.length; i++) if (api.cross(TG[i])){ api.hit(i < 3 ? 'md' : 'lt'); if (i < 10 || i % 3 === 0) api.sfx('camera_shutter'); }
    hit(F_BIG, null, 'harisen_swing'); hit(F_BIG + 4, 'hv', 'tarai');
  }
  else if (f < FIN){
    /* ===== C4 無音の溜め：静かな横の絵。コツン「…失礼」→ ひび → 奥に黒船 ===== */
    api.place(B, BX, 0, -1); pose(B, 'hitH');
    t = shk(F_TAP, 6, .012);
    iceAt(BX, 0, t, seg(f, F_TAP + 1, F_TAP + 20)); nTag = 20; tagsOn(BX, 0, t);
    for (i = 0; i < st.spikes.length; i++){ var s3 = st.spikes[i], u3 = s3.userData; s3.visible = true; s3.scale.set(u3.w, u3.h, u3.w); s3.rotation.z = u3.tilt; }
    // 特大の札は、はがれて手前へパタンと倒れる
    st.bigTag.visible = true; k = ei(seg(f, 302, 316)); st.bigTag.position.set(BX - .1, lerp(1.0, .03, k), lerp(.62, 1.5, k)); st.bigTag.rotation.set(-PI/2*k, 0, -.09); st.bigTag.scale.setScalar(1);
    api.place(A, BX - 1.42, 0, 1);
    if (f < 310) pose(A, 'guard', { face:'normal', sp:[0, -.2, 0] }); else if (f < F_TAP) pose(A, 'caneW'); else pose(A, 'caneH', { sp:[.08, .3, 0], face:'closed', bz:.04 });
    if (f < F_TAP - 2) cam(BX - .75, 1.15, lerp(5.6, 5.4, seg(f, 300, F_TAP)), BX - .65, 1.02, 0, 24);          // 静かな横の絵
    else if (f < 334) cam(BX - .95, 1.3, lerp(2.3, 2.1, seg(f, F_TAP - 2, 334)), BX - .5, 1.24, .25, 22, 0, shk(F_TAP, 4, .01));   // ステッキの先の寄り：コツン、ひびが走る
    else cam(BX + .2, 1.05, lerp(7.6, 7.2, seg(f, 334, FIN)), BX + 1.1, 1.7, -20, 20);                           // 氷ごしに奥を見る：黒船の影
    tint = '#060a18'; ta = .42;
    if (f >= F_TAP && f < F_TAP + 10) ui('kt', 'コツン', 'mid', 60, 30, { alpha:1 - (f - F_TAP)/10 });
    if (f >= F_TAP + 2 && f < 334) ui('sr', '…失礼', 'line', 30, 24, {});
    if (f >= 334) sunOn();
    if (f >= 336){ shipAt(seg(f, 336, FIN)*8 - 50, 0, 2.2); ui('bo', 'ボォ〜〜', 'mid', 66 + hs(f, 3)*.6, 20 + hs(f, 4)*.6, { color:'#c8d2e6', scale:.9 + seg(f, 336, FIN)*.4 }); }
    hit(302, null, 'slip'); hit(F_TAP, 'lt', null); hit(F_TAP + 8, null, 'cursor'); hit(338, null, 'alarm');
  }
  else {
    /* ===== C5 決め：黒船が奥から突っこむ → 激突の止め → 粉砕 → 船体で場面転換 → 残骸にモザイク ===== */
    var h = f - F_HIT, rel = f - (F_HIT + STOP);
    if (f < F_AFTER){
      sunOn(); var slow = f >= F_SLOW && h < 0;
      for (i = 0; i < st.spikes.length; i++){ var s4 = st.spikes[i], u4 = s4.userData; s4.visible = s4.position.z < 0 ? Math.abs(s4.position.x - BX) > 1.7 : true; s4.scale.set(u4.w, u4.h, u4.w); s4.rotation.z = u4.tilt; }   // 船の通り道のトゲはどける
      // まろきち：横へ飛びのいて、指さす「参る」
      t = seg(f, FIN, FIN + 10); api.place(A, lerp(BX - 1.42, BX - 2.75, eo(t)), Math.sin(t*PI)*.5, 1);
      if (t < 1) pose(A, 'air'); else pose(A, 'orderH', { face:'laugh' });
      var sz = f < F_SLOW ? lerp(-46, ZHIT - 1.5, Math.pow(seg(f, FIN, F_SLOW), .62)) : f < F_HIT - 2 ? lerp(ZHIT - 1.5, ZHIT - .5, seg(f, F_SLOW, F_HIT - 2)) : h < 0 ? lerp(ZHIT - .5, ZHIT, (f - (F_HIT - 2))/2) : rel < 0 ? ZHIT + shk(F_HIT, STOP, .05, 3) : ZHIT + rel*2.3;
      shipAt(sz, h < 0 && !slow ? Math.sin(f*.9)*.04 : 0, h < 0 ? 2.2*(1 - eo(seg(f, FIN, F_SLOW - 2))) : 0);
      if (rel < 0){   // 激突の前と、止めの間：氷の中の相手。止めでは受け側を大きく震わせる（大→小）
        var bx = h >= 0 ? shk(F_HIT, STOP, .2, 1) : 0, by = h >= 0 ? shk(F_HIT, STOP, .1, 2) : 0;
        api.place(B, BX + bx, Math.max(0, by), -1); pose(B, 'hitH', h >= 0 ? { sp:[-.75, .5, .25], hd:[-.6, .4, .2], nA:[.9, 0, 1.2, -.3], fA:[.6, 0, 1.4, -.4] } : null);
        nTag = 20; iceAt(BX, 0, bx, 1, h >= 0); tagsOn(BX, 0, bx);
        if (h >= 0){ st.ice.rotation.z = -.05; }
      } else {       // 粉砕：氷のかけらと札が飛び散り、相手は手前へ吹っ飛ぶ
        B.obj.visible = rel < 10; var bt = rel/60; api.place(B, BX + rel*.05, 1.0 + rel*.16, -1, 1, rel*.42); B.obj.rotation.z = -rel*.9; pose(B, 'fall');
        for (i = 0; i < st.shards.length; i++){ var sh = st.shards[i], a = hs(i, 21)*PI*2, vz = 2 + hs(i, 22)*9, vr = 1.5 + hs(i, 23)*4.5, vy = 2.5 + hs(i, 24)*7;
          sh.visible = true; sh.position.set(BX + Math.cos(a)*vr*bt, .3 + hs(i, 25)*1.4 + vy*bt - 14*bt*bt, vz*bt); sh.rotation.set(rel*(.3 + hs(i, 26)), rel*(.2 + hs(i, 27)), 0); sh.scale.setScalar(.7 + hs(i, 28)*1.9); }
        for (i = 0; i < 20; i++){ var tg = st.tags[i], a2 = hs(i, 31)*PI*2, p2 = tagSpot(i); tg.visible = true; tg.scale.setScalar(1.2);
          tg.position.set(BX + p2[0] + Math.cos(a2)*(2 + hs(i, 32)*3)*bt, p2[1] + (3 + hs(i, 33)*5)*bt - 9*bt*bt, .43 + (1 + hs(i, 34)*7)*bt); tg.rotation.set(rel*(.2 + hs(i, 35)*.5), rel*.3, p2[2] + rel*.2); }
      }
      // ヒットマーク：止めの間も回して広げる
      if (h >= 0 && rel < 6){ st.burst.visible = true; st.burst.position.set(BX + (h < 7 ? .5 : .12), h < 7 ? 1.2 : h < 14 ? 1.72 : H + .35, h < 7 ? -.75 : .5); bill(st.burst); st.burst.rotateZ(h*.33); st.burst.scale.setScalar((h < 3 ? lerp(.2, .52, h/3) : .52 + h*.006)*(h >= 14 && rel < 0 ? .55 : 1)*(rel > 0 ? 1 - rel/6 : 1)); }
      // 煙突の煙
      for (i = 0; i < st.smoke.length; i++){ var sm = st.smoke[i], age = ((f*.9 + i*5) % 30)/30; sm.visible = h < 0 || rel >= 0; sm.position.set(st.ship.position.x + Math.sin(i*2.1)*.2, 2.6*SHIP + age*1.6, sz - .35*SHIP - age*lerp(3, 1, cl(h))); sm.scale.setScalar(.7 + age*2.2); }
      // カメラ：低い位置から見上げる。船が大きくなるほど揺れる。激突は縦→横
      var rum = slow ? 0 : h < 0 ? seg(f, FIN, F_SLOW) : 0, tipZ = sz + 3.4*SHIP, cy = h < 0 ? (hs(f, 1) - .5)*.07*rum : shk(F_HIT, 11, .2) + (rel >= 0 ? shk(F_HIT + STOP, 10, .12) : 0), cx = h < 0 ? (hs(f, 2) - .5)*.03*rum : (h >= 9 ? shk(F_HIT + 9, 16, .17, 1) : 0);
      k = h >= 0 ? eo(seg(h, 0, 4)) : 0;
      var zp = h >= 0 ? 1 - eo(seg((h % 7), 0, 5))*1 : 0;   // 止めの間、カメラが変わるたびにグッと寄る
      if (f < FIN + 8 || rel >= 0) cam(BX - .95 + k*.1, .55, 5.9 - rum*.6 + k*.8, BX - .3, lerp(1.3, 1.75, rum), -1.5, 34 - k*3, cx, cy);   // 正面のあおり（飛びのく／粉砕）
      else if (f < FIN + 15) cam(BX - .35, H*.86, lerp(2.9, 2.6, seg(f, FIN + 8, FIN + 15)), BX - .02, H*.9, 0, 30, cx, cy);                // 凍った相手ごしに、船がぐんぐん大きくなる
      else if (f >= F_SLOW + 9 && h < 0) cam(BX + 2.3 - seg(f, F_SLOW + 9, F_HIT)*.3, 1.5, (tipZ - .42)/2 + .7, BX - .05, 1.22, (tipZ - .42)/2, 19);   // スローモーション：船首の先が、おでこの札に届くまで
      else if (h < 7) cam(BX + 7.5 - k*.6, 1.25, -1.2 + cx*2, BX, 1.35, -1.6 + cx*2, 30 - (h >= 0 ? 3 - zp*3 : 0), 0, cy);                  // 真横：船首が氷に届く → 激突の瞬間（横から見たシルエット）
      else if (h < 14) cam(BX - .9, .5, 5.2, BX - .2, 1.5, -1.2, 30 + zp*3, cx, cy);                                                        // 正面のあおり
      else cam(BX - .55 + cx, H*.8 + cy, 2.9, BX - .05, H*.72, 0, 27 + zp*3);                                                               // 氷の中の相手：ひびだらけ
      if (h < 0 && f < FIN + 8) ui('mr', '幕末の志士、参る', 'mid', 30, 16, { color:'#ffe9a8', rot:-3, scale:lerp(1.8, 1, back(seg(f, FIN + 2, FIN + 9))) });
      if (h >= 0 && rel < 3) ui('dn', 'ドォォン', 'big', 30 + shk(F_HIT, STOP, 2.5, 4), 24 + shk(F_HIT, STOP, 2, 5), { color:'#ffffff', rot:-7, scale:lerp(1.4, 2.6, eo(seg(h, 0, 5))) });
      // 明暗を交互に（白一色で塗らない）
      if (h === 0){ tint = '#ffffff'; ta = .95; } else if (h === 1){ tint = '#0b1020'; ta = .75; } else if (h === 2){ tint = '#ffffff'; ta = .65; } else if (h === 3){ tint = '#0b1020'; ta = .5; } else if (h === 4){ tint = '#ffcf3a'; ta = .35; } else if (h === 5){ tint = '#0b1020'; ta = .22; }
      else if (rel === 0){ tint = '#ffffff'; ta = .7; } else if (rel === 1){ tint = '#0b1a33'; ta = .4; } else if (slow){ tint = '#0b1a33'; ta = .34; } else if (h < 0){ tint = '#060a18'; ta = .3*(1 - seg(f, FIN, FIN + 8)); }
      // 船体が画面を横切る（場面転換）
      if (f >= F_WIPE){ st.wipe.visible = true; st.wipe.position.set(lerp(-5.2, 0, eo(seg(f, F_WIPE, F_AFTER - 1))), 0, 0); }
    } else {
      /* 残骸の絵 */
      var q = f - F_AFTER;
      st.wipe.visible = q < 7; if (q < 7) st.wipe.position.set(lerp(0, 5.4, ei(q/7)), 0, 0);
      for (i = 0; i < st.spikes.length; i++){ var s5 = st.spikes[i], u5 = s5.userData; s5.visible = Math.abs(s5.position.x - BX) > 1.9; s5.scale.set(u5.w, u5.h*.8, u5.w); s5.rotation.z = u5.tilt; }
      st.heap.visible = true; k = q < 10 ? 1 + Math.sin(q*.9)*.1*(1 - q/10) : 1; st.heap.position.set(BX - .1, 0, 0); st.heap.scale.set(1/k, k, 1);
      api.place(B, BX + .2, .0, -1); pose(B, 'down'); B.obj.visible = true;
      st.mos.visible = true; st.mos.position.set(BX - .02, .42, .95); bill(st.mos); st.mosTex.offset.set(Math.floor(hs(f >> 3, 1)*12)/12, Math.floor(hs(f >> 3, 2)*6)/6);
      for (i = 0; i < 7; i++){ var tg2 = st.tags[i], land = 20 + i*9, d = cl(q/land), gx = BX - 1.3 + i*.45 + (hs(i, 41) - .5)*.4;   // 札がひらひら落ちてくる
        tg2.visible = true; tg2.scale.setScalar(1.2); tg2.position.set(gx + Math.sin(q*.17 + i)*.25*(1 - d), lerp(2.9, .03 + i*.004, d), .55 + hs(i, 42)*.9);
        tg2.rotation.set(d >= 1 ? -PI/2 : Math.sin(q*.2 + i)*.9, 0, (hs(i, 43) - .5)*1.2); }
      // まろきち：カメラを向いて、深く一礼
      api.place(A, BX - 2.05, 0, 1); A.obj.rotation.y = .35; k = eo(seg(q, 8, 16)) - eo(seg(q, 44, 54));
      pose(A, 'noriW', { sp:[.08 + k*.85, 0, 0], nk:[k*.25, 0, 0], hd:[k*.1, 0, 0], nA:[-.35, 0, .25, -1.9], fA:[.25, 0, .2, -.2], face: k > .5 ? 'closed' : 'laugh' });
      cam(BX - .85, 1.1, lerp(5.9, 5.5, seg(q, 0, 76)), BX - .8, .82, 0, 26, 0, shk(F_AFTER, 8, .06));
      if (q >= 8) ui('om', '監査上、お見せできません', 'line', 50, 12, { scale:lerp(1.5, 1.15, back(seg(q, 8, 14))) });
      if (q >= 34) ui('dm', (o && o.name || '特別監査') + ' -' + (o && o.dmg || 400), 'big', 50, 84, { color:'#ffcf3a', rot:-3, scale:lerp(2.6, 1.15, back(seg(q, 34, 42))) });
      if (q === 34){ tint = '#ffffff'; ta = .4; } else if (q === 35){ tint = '#0b1020'; ta = .25; }
    }
    hit(FIN, null, 'alarm'); hit(FIN + 4, null, 'step_heavy'); hit(FIN + 12, null, 'step_heavy'); hit(FIN + 18, null, 'step_heavy');
    hit(F_HIT, 'hv', 'explosion'); hit(F_HIT + STOP, 'hv', 'sword_clang'); hit(F_WIPE, null, 'harisen_swing');
    hit(F_AFTER + 2, null, 'bounce'); hit(F_AFTER + 8, null, 'buzz'); hit(F_AFTER + 34, 'star', 'chime');
  }
  api.tint(tint, ta);
  // 黒帯：始まりにスッと入り、最後の結果の文字の前に開く
  var bk = eo(seg(f, 0, 6))*(1 - eo(seg(f, F_AFTER + 30, F_AFTER + 38)));
  st.bars[0].position.y = 1.2 - bk*.3; st.bars[1].position.y = -1.2 + bk*.3;

  function sunOn(){ st.sun.visible = true; st.sun.position.set(BX + 1.6, 8.5, -76); }
  function shipAt(z, roll, dx){
    st.ship.visible = true; st.ship.position.set(BX - .05 + (dx || 0), 0, z); st.ship.scale.setScalar(SHIP); st.ship.rotation.set(0, 0, roll || 0);
  }
}

(window.FIGHT_CINE = window.FIGHT_CINE || {}).marokichi = {
  name:'特別監査', len:LEN, shortLen:40 + (LEN - FIN), finishF:FIN,
  build:build, draw:draw,
  clear:function(api, st){ if (!st || !st.all) return; for (var i = 0; i < st.all.length; i++) st.all[i].visible = false; }
};
})();
