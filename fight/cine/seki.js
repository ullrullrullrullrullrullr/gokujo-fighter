/* seki の3本技「姫の乾杯」の演出（SUPER-CONTRACT.md の形で登録する）
 *
 * カット割り（60fps、全 510F ＝ 8.5 秒）
 *   0〜 40  カットイン「えらちぃ」… 顔のアップ。1F 目でポーズを飛ばす
 *  40〜110  つかみ … 一口飲んで「ひっく」。空からナイトが 1 人降ってきて、ひざまずく
 * 110〜270  3段のエスカレート …「ナイト〜！」の連呼で 2 → 4 → 8 人。相手を輪で囲む。カメラは呼ぶたびに引いて上がる
 * 270〜300  無音の溜め … 顔のアップ「しらんけど」
 * 300〜396  ピンボール … ナイトが順にタックル。間隔が 20F → 7F へ詰まる。せきは見もせず飲んでいる
 * 396〜418  決めの構え … 最後のナイトが相手を打ち上げ、せきの前へ落ちてくる。バッグを振りかぶる（無音）
 * 418〜438  決め「えいっ」… 20F の止め。受け側を大きく震わせ、縦 → 横の揺れ、明暗のフラッシュ
 * 438〜470  一番飛ぶ … 相手は空の星に。ナイトは拍手
 * 470〜510  「うれち」「姫の乾杯 −400」… ナイトが全員ひざまずく。おまけの「ひっく」
 * 短縮版は 0〜40F のカットイン → 396F 以降。
 *
 * 桜井流：構えは瞬時に極端に（各カットの 1F 目でポーズを飛ばす）／やり過ぎてちょうどよい（バッグは 3 倍）／
 * ヒットの瞬間のポーズが一番目に残る（止めの 20F は bagH と hitH を見せ切る）／フォロースルーは時間を使い切る（bagF を 32F）／
 * 受け側を大きく・与えた側を小さく震わせる／揺れは最初強く収束、縦 → 横／ヒットマークは暗い縁つきのはっきりした形で、止めの間も動かす。
 */
(function(){
'use strict';
var PI = Math.PI, NK = 8;

/* 【調整値】時間はフレーム、距離は m。u は「せきから相手へ向かう向き」を＋にした横の位置 */
var P = {
  len:510, finishF:396, cutinEnd:40,
  sipW:40, sipH:48, hicF:76,
  land:[100, 130, 166, 172, 206, 211, 216, 221],   // ナイト i が着地するフレーム
  call:[114, 152, 192],                           //「ナイト〜！」と呼ぶフレーム
  snapF:244, readyF:256, hushF:270, pinF:300, ringF:404,
  hitT:[300, 320, 338, 354, 368, 380, 389, 396],  // ピンボールの当たり（最後が打ち上げ＝finishF）
  impactF:418, stopLen:20, flyF:438, starF:462, resultF:470, hic2F:496,   // 決めは finishF＋22F（KO の文字が出る＋20F の直後）
  uA:-2.3, uB:.9, R:1.75, zK:.8,                  // せきの位置、輪の中心（相手）、輪の半径、奥行きのつぶし
  uHit:-.95, yHit:1.2,                          // バッグが当たる位置（相手の体の中心）
  bagBig:3.0, bagUp:2.1, fallH:7
};
var ANG = [PI, 0, PI/2, PI*1.5, PI/4, PI*.75, PI*1.25, PI*1.75];   // ナイト i の持ち場（輪の上の角度）
var SEQ = [6, 2, 7, 0, 4, 3, 5, 1];                                // ピンボールで当てる順（輪を横切る星形。最後は奥のナイト）

function seg(f, a, b){ return f <= a ? 0 : f >= b ? 1 : (f - a)/(b - a); }
function lerp(a, b, t){ return a + (b - a)*t; }
function back(t){ var s = 1.9; t -= 1; return t*t*((s + 1)*t + s) + 1; }   // 行き過ぎて戻る
function out(t){ return 1 - (1 - t)*(1 - t); }
function mix3(a, b, t){ return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }

function build(api){
  var T = api.T, st = { T:T, kn:[], dust:[], sparks:[], lines:[] };
  st.dc = new T.PerspectiveCamera(40, 16/9, .1, 100);
  st.zax = new T.Vector3(0, 0, 1); st.v1 = new T.Vector3(); st.v2 = new T.Vector3(); st.v3 = new T.Vector3();
  function basic(c){ return new T.MeshBasicMaterial({ color:c, side:T.DoubleSide }); }
  function add(m){ m.visible = false; api.add(m); return m; }
  st.all = [];
  function reg(m){ st.all.push(m); return add(m); }

  /* ナイト 8 人。人形が作れなければ色つきの板 */
  for (var i = 0; i < NK; i++){
    var p = null;
    try { p = api.puppet('knight1'); } catch (e){ p = null; }
    if (!p || !p.obj){
      var g = new T.Group(), body = api.box(.5, 1.15, .14, '#2f6fd6'), head = api.sphere(.2, '#2f6fd6'); body.position.y = .62; head.position.y = 1.45; g.add(body); g.add(head); api.add(g);
      p = { obj:g, board:1 };
    }
    p.obj.visible = false; st.kn.push(p);
  }
  /* 着地の土けむり（床の輪） */
  var ringG = new T.RingGeometry(.72, 1, 28);
  for (i = 0; i < NK; i++){ var r = reg(new T.Mesh(ringG, basic('#f4efe4'))); r.rotation.x = -PI/2; st.dust.push(r); }

  /* ヒットマーク：ギザギザの星。暗い縁を後ろに敷く */
  var sh = new T.Shape(), n = 9;
  for (i = 0; i < n*2; i++){ var rr = i % 2 ? .4 : (i % 4 ? .82 : 1), a = i*PI/n; if (i) sh.lineTo(Math.cos(a)*rr, Math.sin(a)*rr); else sh.moveTo(rr, 0); }
  sh.closePath(); var burstG = new T.ShapeGeometry(sh);
  function burst(c1, c2){ var g2 = new T.Group(), b = new T.Mesh(burstG, basic('#1b1030')), m = new T.Mesh(burstG, basic(c1)), c = new T.Mesh(burstG, basic(c2)); b.scale.setScalar(1.16); b.position.z = -.02; c.scale.setScalar(.52); c.position.z = .02; c.rotation.z = .35; g2.add(b); g2.add(m); g2.add(c); return reg(g2); }
  for (i = 0; i < 3; i++) st.sparks.push(burst('#ffd54a', '#ffffff'));
  st.big = burst('#ff6fa8', '#fff6c8');
  st.wave = reg(new T.Mesh(new T.RingGeometry(.95, 1, 48), basic('#ffffff')));
  st.wave2 = reg(new T.Mesh(new T.RingGeometry(.92, 1, 48), basic('#1b1030')));

  /* 背景の幕と集中線（カットインと決めの瞬間） */
  st.bd = reg(new T.Group());
  st.bdMat = basic('#7a2a5c'); st.lnMat = basic('#ffffff');
  var bp = new T.Mesh(new T.PlaneGeometry(40, 24), st.bdMat); bp.position.z = -.05; st.bd.add(bp);
  var lineG = new T.PlaneGeometry(1, 1); lineG.translate(.5, 0, 0);
  for (i = 0; i < 22; i++){ var ln = new T.Mesh(lineG, st.lnMat); st.bd.add(ln); st.lines.push(ln); }

  /* 星（飛んでいった先でキラーン） */
  var s4 = new T.Shape(); for (i = 0; i < 8; i++){ var r4 = i % 2 ? .16 : 1, a4 = i*PI/4; if (i) s4.lineTo(Math.cos(a4)*r4, Math.sin(a4)*r4); else s4.moveTo(r4, 0); } s4.closePath();
  var starG = new T.ShapeGeometry(s4);
  st.star = reg(new T.Group()); var sb = new T.Mesh(starG, basic('#1b1030')); sb.scale.setScalar(1.25); sb.position.z = -.02; st.star.add(sb); st.star.add(new T.Mesh(starG, basic('#fff6c8')));
  st.glints = []; for (i = 0; i < 6; i++){ var gl = reg(new T.Mesh(starG, basic(i % 2 ? '#fff6c8' : '#ffb3d9'))); st.glints.push(gl); }

  /* シネスコの黒帯（カメラの目の前に置く板） */
  st.bars = [0, 1].map(function(){ var m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color:'#000000', depthTest:false, depthWrite:false, transparent:true })); m.renderOrder = 999; m.frustumCulled = false; return reg(m); });
  st.vf = new T.Vector3(); st.vu = new T.Vector3();

  /* グラス（一口飲む） */
  st.glass = reg(new T.Group());
  var cup = new T.Mesh(new T.CylinderGeometry(.045, .034, .11, 12), basic('#f5b942')), foam = new T.Mesh(new T.CylinderGeometry(.048, .048, .03, 12), basic('#fffdf2')), rim = new T.Mesh(new T.CylinderGeometry(.05, .039, .115, 12), new T.MeshBasicMaterial({ color:'#3a2a18', side:T.BackSide }));
  foam.position.y = .07; st.glass.add(rim); st.glass.add(cup); st.glass.add(foam);

  /* 決めで振る大きなバッグ（本物のバッグが出ないときの代わり。出ていれば隠す） */
  st.bag = reg(new T.Group());
  var bb = api.box(.26, .2, .1, '#e86fa3'); bb.position.y = -.2; st.bag.add(bb);
  var bo = new T.Mesh(new T.BoxGeometry(.29, .23, .13), new T.MeshBasicMaterial({ color:'#3a1028', side:T.BackSide })); bo.position.y = -.2; st.bag.add(bo);
  var hd = new T.Mesh(new T.TorusGeometry(.07, .014, 6, 14, PI), basic('#f6d36b')); hd.position.y = -.1; st.bag.add(hd);
  var ck = api.box(.06, .04, .11, '#f6d36b'); ck.position.y = -.15; st.bag.add(ck);
  return st;
}

/* ---- この演出だけのポーズ（poses.js の形。元のポーズに上書きして作る） ---- */
var MY = {
  drinkW: ['seki', 'guard', { sp:[-.05,-.2,0], nA:[.12,0,.22,-.25], fA:[-1.05,0,.35,-1.9], hd:[.05,.15,0], sc:0, face:'laugh' }],
  drinkH: ['seki', 'guard', { sp:[-.32,-.2,0], nk:[-.2,.1,0], hd:[-.42,.12,0], nA:[.2,0,.3,-.2], fA:[-1.75,0,.5,-2.25], nL:[.12,.05,.05], fL:[-.15,.1,.1], sc:0, face:'closed' }],
  hic:    ['seki', 'guard', { sp:[.2,-.2,.08], hd:[.25,.2,.15], nA:[.1,0,.35,-.3], fA:[-.9,0,.5,-1.7], sc:0, face:'shy' }],
  shrug:  ['seki', 'guard', { sp:[-.05,.25,0], hd:[.05,.3,-.18], nA:[-.35,0,.75,-1.5], fA:[-.35,0,.75,-1.5], nH:[-.6,0,0], fH:[-.6,0,0], sc:0, face:'wink' }],
  swingW: ['seki', 'bagW', { sp:[-.15,-1.05,0], nA:[-2.5,0,.7,-.5], fA:[-.9,0,.5,-1.2], nL:[.4,.1,.25], fL:[-.45,.1,.55], sc:2.3, face:'closed' }],
  swingH: ['seki', 'bagH', { sp:[.28,.95,-.05], nA:[-1.55,0,.35,-.03], fA:[.3,0,.8,-.6], nL:[.65,.1,.1], fL:[-.8,.08,.55], bz:.14, sc:-1.57, face:'laugh' }],
  swingF: ['seki', 'bagF', { sp:[.4,1.35,-.05], nA:[-.75,0,.9,-.1], fA:[.4,0,.9,-.5], nL:[.65,.1,.1], fL:[-.85,.08,.7], bz:.14, sc:-.45, face:'laugh' }],
  toastW: ['seki', 'guard', { sp:[.1,-.2,0], nA:[.1,0,.3,-.25], fA:[-.8,0,.3,-1.8], sc:0, face:'laugh' }],
  toast:  ['seki', 'guard', { sp:[-.12,.25,.06], hd:[-.05,.3,-.15], nA:[.1,0,.35,-.3], fA:[-2.75,0,.45,-.25], nL:[.1,.05,.05], fL:[-.2,.25,.3], sc:0, face:'wink' }],
  kneel:  ['knight1', 'guard', { sp:[.42,0,0], nk:[.2,0,0], hd:[.3,0,0], nA:[-.75,0,-.25,-2.2], fA:[.15,0,.2,-.35], nL:[-1.5,.1,1.55], fL:[.25,.08,1.85], face:'closed' }]
};
var MYC = {};
function my(name){
  if (MYC[name]) return MYC[name];
  var m = MY[name], PS = window.FIGHT_POSES, b = PS && PS.get(m[0], m[1]); if (!b) return m[1];
  var o = {}, k; for (k in b) o[k] = b[k] && b[k].slice ? b[k].slice() : b[k]; for (k in m[2]) o[k] = m[2][k] && m[2][k].slice ? m[2][k].slice() : m[2][k];
  return (MYC[name] = o);
}
/* ---- 置き方 ---- */
function pose(api, p, name){ if (!p.board) api.pose(p, MY[name] ? my(name) : name); }
function put(api, st, p, x, y, z, dir, sc, rz, sq){
  var o = p.obj; o.visible = true; o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1);
  if (p.board){ o.position.set(x, y, z || 0); o.scale.set((sc || 1)*(dir < 0 ? -1 : 1), sc || 1, sc || 1); }
  else { api.place(p, x, y, dir, sc || 1); o.position.z = z || 0; }
  if (rz) o.rotateOnWorldAxis(st.zax, rz);
  if (sq && sq !== 1){ var w = 1/Math.sqrt(sq); o.scale.y *= sq; o.scale.x *= w; o.scale.z *= w; }
}
/* 体の中心（cx, cy）を軸に回して置く */
function putC(api, st, p, cx, cy, z, dir, sc, rz, h){ h = (h || .8)*(sc || 1); put(api, st, p, cx + Math.sin(rz)*h, cy - Math.cos(rz)*h, z, dir, sc, rz); }
function cam(api, st, p, t, fov, sx, sy){
  sx = sx || 0; sy = sy || 0;
  var c = st.dc; c.position.set(p[0] + sx, p[1] + sy, p[2]); c.lookAt(t[0] + sx, t[1] + sy, t[2]);
  c.fov = fov; c.aspect = (window.innerWidth || 16)/(window.innerHeight || 9); c.updateProjectionMatrix(); c.updateMatrixWorld(true); c.matrixWorldInverse.copy(c.matrixWorld).invert();
  api.cam(p[0] + sx, p[1] + sy, p[2], t[0] + sx, t[1] + sy, t[2], fov);
  st.cp = [p[0] + sx, p[1] + sy, p[2]]; st.ct = [t[0] + sx, t[1] + sy, t[2]];
}
function scr(st, x, y, z){ var v = st.v3.set(x, y, z || 0).project(st.dc); return [50 + v.x*50, 50 - v.y*50]; }
function bill(st, m, rz){ m.quaternion.copy(st.dc.quaternion); if (rz) m.rotateZ(rz); }
/* 幕：注視点の後ろ dist に、カメラへ向けて置く。集中線は (lx, ly) から外へ */
function backdrop(api, st, f, col, lcol, dist, inner, spin){
  var bd = st.bd, cp = st.cp, ct = st.ct, dx = ct[0] - cp[0], dy = ct[1] - cp[1], dz = ct[2] - cp[2], L = Math.sqrt(dx*dx + dy*dy + dz*dz) || 1;
  bd.visible = true; bd.position.set(ct[0] + dx/L*dist, ct[1] + dy/L*dist, ct[2] + dz/L*dist); bd.quaternion.copy(st.dc.quaternion);
  st.bdMat.color.set(col); st.lnMat.color.set(lcol);
  for (var i = 0; i < st.lines.length; i++){
    var ln = st.lines[i], a = i/st.lines.length*PI*2 + api.hash(3, i)*.2 + f*spin, r0 = inner*(1 + api.hash(Math.floor(f/3), i)*.5);
    ln.position.set(Math.cos(a)*r0, Math.sin(a)*r0, 0); ln.rotation.z = a; ln.scale.set(14, .05 + api.hash(7, i)*.16, 1);
  }
}
var BASE = { big:54, cue:46, mid:32, line:19 };
function ui(api, key, text, cls, x, y, o){ o = o || {}; if (o.px) o.scale = o.px/(BASE[cls] || 24); api.ui(key, text, cls, x, y, o); }
function bars(st, k){
  if (k <= 0) return; var c = st.dc, H = 2*Math.tan(c.fov*PI/360), hb = H*.105*k, fw = st.vf.set(0, 0, -1).applyQuaternion(c.quaternion), up = st.vu.set(0, 1, 0).applyQuaternion(c.quaternion);
  for (var i = 0; i < 2; i++){ var m = st.bars[i], s = i ? -1 : 1, oy = s*(H/2 - hb/2); m.visible = true; m.quaternion.copy(c.quaternion); m.position.set(c.position.x + fw.x + up.x*oy, c.position.y + fw.y + up.y*oy, c.position.z + fw.z + up.z*oy); m.scale.set(H*4, hb, 1); }
}
function decay(f, f0, len){ var t = (f - f0)/len; return (t < 0 || t >= 1) ? 0 : (1 - t)*(1 - t); }
function jit(api, f, i){ return api.hash(f, i)*2 - 1; }

function draw(api, st, f, A, B, o){
  var d = 1, cx = 0, i, t, k;   // 舞台は core が決める：撃った側が左で右向き
  function X(u){ return cx + d*u; }
  for (i = 0; i < st.all.length; i++) st.all[i].visible = false;
  for (i = 0; i < NK; i++) st.kn[i].obj.visible = false;
  var xA = X(P.uA), xB = X(P.uB), hA = A.H || 1.55, hB = B.H || 1.6, sB = hB/1.6;
  var bagK = 1, tint = null, tintA = 0, noBag = 0;

  /* ---------- ナイト ---------- */
  function slotU(i){ return P.uB + Math.cos(ANG[i])*P.R; }
  function slotZ(i){ return Math.sin(ANG[i])*P.R*P.zK; }
  function faceB(i){ var c = Math.cos(ANG[i]); return Math.abs(c) < .01 ? (Math.sin(ANG[i]) > 0 ? 1 : -1) : (c < 0 ? 1 : -1); }   // 相手のほうを向く（u の向き）
  function knight(i){
    var p = st.kn[i], L = P.land[i], u = slotU(i), z = slotZ(i), y = 0, du = faceB(i), ps = 'guard', sq = 1, rz = 0;
    var F0 = i === 0 ? 16 : 10; if (f < L - F0) return;
    if (f < L){ t = seg(f, L - F0, L); y = P.fallH*(1 - t*t); ps = 'air'; sq = 1.18; }
    else if (f < P.snapF){ ps = 'kneel'; sq = 1 - .34*decay(f, L, 9); if (i === 0 && f < P.call[0] + 30) du = -1; }
    else if (f < P.readyF){ ps = 'guard'; y = .16*Math.sin(PI*seg(f, P.snapF, P.snapF + 8)); }
    else if (f < P.ringF){
      ps = 'tackleW';
      var h = SEQ.indexOf(i), Th = P.hitT[h], tw = f - Th, inR = h === 0 ? .3 : .84;
      if (f >= P.pinF - 7 || h > 0){
        if (tw >= -7 && tw < 0){ k = out(seg(tw, -7, 0)); u = lerp(u, P.uB + Math.cos(ANG[i])*P.R*inR, k); z = lerp(z, slotZ(i)*inR, k); ps = 'tackleW'; sq = 1 - .12*k; }
        else if (tw >= 0 && tw < 9){ u = P.uB + Math.cos(ANG[i])*P.R*inR; z = slotZ(i)*inR; ps = h === 7 ? 'kitaH' : 'tackle'; u += jit(api, f, 40 + i)*.02*decay(f, Th, 6); }
        else if (tw >= 9 && tw < 18){ k = seg(tw, 9, 18); u = lerp(P.uB + Math.cos(ANG[i])*P.R*inR, u, k); z = lerp(slotZ(i)*inR, z, k); ps = 'guard'; }
        else if (tw >= 18) ps = 'guard';
      }
    }
    else if (f < P.resultF){ u = .1 + (i % 4)*.85 + (i > 3 ? .4 : 0); z = -1.1 - (i > 3 ? .9 : 0); du = -1; ps = 'guard';
      if (f >= P.flyF){ ps = 'clapH'; du = 1; y = Math.abs(Math.sin((f + i*5)*.36))*.24; } }
    else { u = -.95 + (i % 4)*.72 + (i > 3 ? .36 : 0); z = -.45 - (i > 3 ? .85 : 0); ps = 'kneel'; du = -1; sq = 1 - .25*decay(f, P.resultF + i, 8); }
    put(api, st, p, X(u), y, z, d*du, 1, rz, sq); pose(api, p, ps);
  }
  function dust(i, f0, x, z, size){ var m = st.dust[i], tt = seg(f, f0, f0 + 12); if (f < f0 || tt >= 1) return; m.visible = true; m.position.set(x, .03, z); m.scale.setScalar((.25 + out(tt)*.95)*(size || 1)); }

  /* ---------- グラスを高いほうの手に ---------- */
  function glass(){
    var J = A.J, g = st.glass, v = st.v1, w = st.v2;
    if (J && J.lHand && J.rHand){ A.obj.updateMatrixWorld(true); J.lHand.getWorldPosition(v); J.rHand.getWorldPosition(w); if (w.y > v.y) v.copy(w); }
    else v.set(xA + d*.2, hA*.82, .1);
    g.visible = true; g.position.set(v.x + d*.03, v.y + .05, v.z + .02); g.rotation.set(0, 0, -d*.5);
  }
  /* 手に持つバッグ（低いほうの手＝振る手ではなく、sc で決まる本物が見えていればそれを太らせる） */
  function bagScale(kk){ bagK = kk; }

  /* ====================================================== */
  if (f < P.cutinEnd){
    /* ---- カットイン「えらちぃ」 ---- */
    B.obj.visible = false;
    put(api, st, A, xA, 0, 0, d, 1, 0, 1 + .06*decay(f, 5, 8)); pose(api, A, f < 5 ? 'bijoW' : 'bijoH');
    if (f < 14){ t = out(seg(f, 0, 14)); cam(api, st, [xA + lerp(1.2, .82, t), hA*.93, lerp(.9, .62, t)], [xA + .04, hA*.9, 0], 24); }
    else { t = out(seg(f, 14, 40)); cam(api, st, [xA + lerp(1.75, 1.5, t), lerp(.7, .8, t), lerp(1.75, 1.5, t)], [xA + .1, hA*.78, 0], 34); }
    noBag = 1;
    backdrop(api, st, f, '#8a2f66', '#ffd0e6', 2.4, 1.7, .012);
    for (i = 0; i < 6; i++){ var gm = st.glints[i], gt = ((f + i*7) % 22)/22; gm.visible = f > 4; gm.position.set(xA + d*(-.55 + api.hash(11, i)*1.3), hA*.55 + api.hash(12, i)*.8, -.3 + api.hash(13, i)*.5); bill(st, gm, f*.12 + i); gm.scale.setScalar(.13*Math.sin(gt*PI)); }
    if (f >= 14){ k = back(seg(f, 14, 21)); ui(api, 's_line', 'えらちぃ', 'big', 27, 42, { color:'#ffe9a8', px:Math.round(74*k), rot:-7*d }); }
    if (api.cross(0)) api.sfx('cutin');
    if (api.cross(14)){ api.sfx('chime'); api.hit('star'); }
  }
  else if (f < P.hushF){
    /* ---- つかみ → ナイト 2 → 4 → 8 ---- */
    var nCall = f >= P.call[2] ? 3 : f >= P.call[1] ? 2 : f >= P.call[0] ? 1 : 0;
    // せき
    var ps = 'guard', yA = 0, rzA = 0;
    if (f < P.sipH) ps = 'drinkW';
    else if (f < P.hicF){ ps = 'drinkH'; rzA = -d*.1*seg(f, P.sipH, P.sipH + 6); }
    else if (f < P.call[0] - 6){ ps = 'hic'; yA = .14*Math.sin(PI*seg(f, P.hicF, P.hicF + 9)); rzA = d*.07*Math.sin((f - P.hicF)*.5)*decay(f, P.hicF, 24); }
    else {
      var c0 = P.call[Math.max(0, nCall - 1)], nx = P.call[nCall];
      if (nCall < 3 && f >= nx - 6) ps = 'orderW';
      else if (nCall === 3) ps = f < P.snapF ? 'kitaH' : 'orderH';
      else ps = 'orderH';
      if (nCall > 0) yA = (nCall === 3 ? .22 : .1)*Math.sin(PI*seg(f, c0, c0 + 10));
    }
    put(api, st, A, xA, yA, 0, d, 1, rzA); pose(api, A, ps);
    if (f < P.call[0] - 6) glass();
    // 相手：きょとん → きょろきょろ → 縮こまる
    var nLand = 0, lastL = -99; for (i = 0; i < NK; i++) if (f >= P.land[i]){ nLand++; if (P.land[i] > lastL){ lastL = P.land[i]; k = i; } }
    var bps = 'guard', bd = -1, by = 0;
    if (nLand){ bd = -faceB(k); by = .1*decay(f, lastL, 8); bps = nLand >= 5 ? 'cblock' : nLand >= 2 ? 'block' : 'guard'; }
    if (f >= P.snapF) bps = 'cblock';
    put(api, st, B, xB + jit(api, f, 3)*.02*(nLand >= 5 ? 1 : 0), by, 0, d*bd, 1); pose(api, B, bps);
    for (i = 0; i < NK; i++){ knight(i); dust(i, P.land[i], X(slotU(i)), slotZ(i), 1 + i*.05); }
    var shy = 0; for (i = 0; i < NK; i++) shy += (.035 + i*.012)*decay(f, P.land[i], 9)*(api.hash(f, 20 + i) > .5 ? 1 : -1);
    shy += .09*decay(f, P.snapF, 10)*jit(api, f, 31);
    // カメラ：カットごとに据え方を変える（手元のアップ → 横 → 空を見上げる → 地面すれすれ → あおり → クレーン → 真上 → 回り込み）
    var cp, cg, cv;
    if (f < 62){ t = out(seg(f, 40, 62)); cp = [xA + lerp(1.05, .88, t), hA*.98, lerp(1.05, .88, t)]; cg = [xA + .12, hA*.92, .05]; cv = 26; }
    else if (f < 84){ t = seg(f, 62, 84); cp = [X(lerp(-1.05, -.8, t)), 1.15, 5.3]; cg = [X(lerp(-1.05, -.8, t)), 1.0, 0]; cv = 28; }
    else if (f < 98){ t = seg(f, 84, 100); cp = [X(-.55), .2, 1.25]; cg = [X(-.85), Math.max(1.3, P.fallH*(1 - t*t) + .8), 0]; cv = 38; B.obj.visible = false; }   // 空を見上げる：降ってくるナイトを追う
    else if (f < 112){ t = out(seg(f, 98, 112)); cp = [X(lerp(.95, .75, t)), .2, lerp(2.6, 2.3, t)]; cg = [X(-.95), .62, 0]; cv = 34; }
    else if (f < 124){ t = out(seg(f, 112, 124)); cp = [xA + lerp(1.55, 1.3, t), .55, 1.6]; cg = [xA + .1, hA*.85, 0]; cv = 36; noBag = 1; }
    else if (f < 150){ t = seg(f, 124, 150); cp = [X(lerp(.7, 1.1, t)), 1.1, 5.5]; cg = [X(lerp(.8, 1.1, t)), 1.0, 0]; cv = 30; }
    else if (f < 162){ t = out(seg(f, 150, 162)); cp = [xA + lerp(1.25, 1.0, t), .4, 1.3]; cg = [xA + .1, hA*.9, 0]; cv = 40; noBag = 1; }
    else if (f < 190){ t = api.ease(seg(f, 162, 190)); cp = [X(.9), lerp(1.1, 4.4, t), lerp(5.0, 5.6, t)]; cg = [X(.9), .8, 0]; cv = 32; }
    else if (f < 202){ t = out(seg(f, 190, 202)); cp = [xA + lerp(.95, .75, t), .2, 1.15]; cg = [xA + .05, hA, 0]; cv = 46; noBag = 1; }
    else if (f < 232){ t = seg(f, 202, 232); cp = [X(.9), lerp(8.4, 7.4, t), .9]; cg = [X(.9), 0, 0]; cv = 34; }
    else { t = api.ease(seg(f, 232, P.hushF)); var oa = lerp(-1.0, 1.15, t), orr = lerp(3.9, 3.3, t); cp = [X(.9) + Math.sin(oa)*orr, lerp(1.5, 1.15, t), Math.cos(oa)*orr]; cg = [X(.9), 1.0, 0]; cv = 38; }
    cam(api, st, cp, cg, cv, 0, shy);
    // 文字
    var q; if (f >= P.hicF && f < 84){ q = scr(st, xA + d*.35, hA + .25); ui(api, 's_hic', 'ひっく', 'mid', q[0], Math.max(16, q[1]), { color:'#ffb3d9', px:Math.round(34*back(seg(f, P.hicF, P.hicF + 7))), rot:8*d }); }
    if (f >= 124 && f < P.land[1]){ q = scr(st, xB, hB + .3); ui(api, 's_q', '？', 'cue', q[0], Math.max(16, q[1]), { color:'#ffffff', px:44 }); }
    if (nCall){ var cf = P.call[nCall - 1], txt = ['ナイト〜！', 'ナイト〜！！', 'ナイト〜〜！！！'][nCall - 1];
      if (f < cf + 10){ ui(api, 's_call', txt, 'big', [30, 33, 38][nCall - 1], 24, { color:'#ffe9a8', px:Math.round((38 + nCall*16)*back(seg(f, cf, cf + 8))), rot:-6*d }); }
      if (nLand >= 2 && f >= 124){ var shown = nLand >= 8 ? 8 : nLand >= 4 ? 4 : 2, sf = P.land[shown - 1]; ui(api, 's_cnt', 'ナイト ×' + shown, 'cue', d > 0 ? 80 : 20, 22, { color:'#9fe3ff', px:Math.round((30 + shown*3)*(1 + .5*decay(f, sf, 8))) }); }
    }
    if (f >= P.snapF && f < P.hushF){ ui(api, 's_zat', 'ザッ', 'big', 50, 30, { color:'#ffffff', px:Math.round(70*(1 + .4*decay(f, P.snapF, 6))) }); }
    // 音
    if (api.cross(P.sipH)) api.sfx('touch_te');
    if (api.cross(P.hicF)) api.sfx('bounce');
    for (i = 0; i < NK; i++) if (api.cross(P.land[i])){ api.sfx('step_heavy'); if (i === 0 || i >= 4) api.hit('md'); }
    for (i = 0; i < 3; i++) if (api.cross(P.call[i])) api.sfx(i === 2 ? 'whistle_fall' : 'confirm');
    if (api.cross(P.snapF)) api.sfx('sword_clang');
    if (api.cross(P.readyF)) api.sfx('harisen_swing');
  }
  else if (f < P.pinF){
    /* ---- 無音の溜め「しらんけど」 ---- */
    put(api, st, A, xA, 0, 0, d, 1); pose(api, A, f < P.hushF + 4 ? 'guard' : 'shrug');
    put(api, st, B, xB, 0, 0, -d, 1); pose(api, B, 'cblock');
    for (i = 0; i < NK; i++) knight(i);
    t = seg(f, P.hushF, P.pinF);
    cam(api, st, [xA + d*lerp(1.5, 1.42, t), hA*.9, lerp(1.2, 1.12, t)], [xA + d*.02, hA*.84, 0], 30); noBag = 1;
    backdrop(api, st, 0, '#24122c', '#3a2146', 2.4, 2.6, 0);
    tint = '#12061a'; tintA = .22;
    if (f >= P.hushF + 6){ ui(api, 's_shiran', 'しらんけど', 'line', d > 0 ? 66 : 34, 40, { px:30 }); }
  }
  else if (f < P.finishF){
    /* ---- ピンボール ---- */
    var h = 0; for (i = 0; i < NK; i++) if (f >= P.hitT[i]) h = i;
    function Q(j){ var kI = SEQ[j], r = j === 0 ? 0 : .6; return [P.uB + Math.cos(ANG[kI])*P.R*r, 1.35 + (j % 2)*.3, Math.sin(ANG[kI])*P.R*P.zK*r]; }
    var q0 = Q(h), q1 = Q(Math.min(NK - 1, h + 1)), T0 = P.hitT[h], T1 = P.hitT[Math.min(NK - 1, h + 1)], stopN = h < 5 ? 3 : 2;
    var bt = seg(f, T0 + stopN, T1), bu = lerp(q0[0], q1[0], bt), bz = lerp(q0[2], q1[2], bt), byy = lerp(q0[1], q1[1], bt) + Math.sin(bt*PI)*.5;
    var am = .09*decay(f, T0, stopN + 3);
    putC(api, st, B, X(bu) + jit(api, f, 1)*am, byy + jit(api, f, 2)*am, bz, d*(h % 2 ? 1 : -1), 1, (f < T0 + stopN ? T0 : f)*.55*(h % 2 ? 1 : -1), .8*sB); pose(api, B, (h % 2) ? 'fall' : 'hitH');
    put(api, st, A, xA, 0, 0, d, 1, -d*.08); pose(api, A, 'drinkH'); glass();   // 見もせず飲んでいる
    for (i = 0; i < NK; i++) knight(i);
    // 当たりの星
    for (i = 0; i <= h; i++){ var sp = st.sparks[i % 3], age = f - P.hitT[i]; if (age >= 0 && age < 7){ var qq = Q(i); sp.visible = true; sp.position.set(X(qq[0]), qq[1] - .25, qq[2] - .25); bill(st, sp, age*.4 + i); sp.scale.setScalar((.22 + out(age/7)*.38)*(1 + i*.05)); } }
    // カメラ：上から。当たるたびに寄る。小さい揺れは縦だけ
    t = seg(f, P.pinF, P.finishF); var sy = 0; for (i = 0; i <= h; i++) sy += (.03 + i*.012)*decay(f, P.hitT[i], 7)*(api.hash(f, 50 + i) > .5 ? 1 : -1);
    var pp, pg, pv, ins = f >= 372 && f < 380;
    if (f < 338){ t = seg(f, P.pinF, 338); pp = [X(.9), lerp(7.6, 6.6, t), 1.0]; pg = [X(.9), 0, 0]; pv = 34 - 3*decay(f, T0, 5); }
    else if (f < 368){ t = seg(f, 338, 368); var pa = lerp(.9, -.3, t); pp = [X(.9) + Math.sin(pa)*3.4, .45, Math.cos(pa)*3.4]; pg = [X(.9), 1.35, 0]; pv = 46; }
    else if (ins){ t = seg(f, 372, 380); pp = [xA + lerp(1.05, .95, t), hA*.95, 1.0]; pg = [xA + .1, hA*.9, .05]; pv = 26; sy = 0; }
    else { pp = [X(bu) + .9, byy + .5, bz + 2.7]; pg = [X(bu), byy, bz]; pv = 40; }
    cam(api, st, pp, pg, pv, 0, sy);
    if (ins) ui(api, 's_goku', 'ごくごく', 'mid', 30, 40, { color:'#ffffff', px:30, rot:-6 });
    ui(api, 's_hit', (h + 1) + ' HIT', 'cue', d > 0 ? 80 : 20, 26, { color:'#ffe9a8', px:Math.round((34 + h*5)*(1 + .5*decay(f, T0, 6))), rot:-5 });
    for (i = 0; i < NK - 1; i++) if (api.cross(P.hitT[i])){ api.hit(i < 5 ? 'md' : 'hv'); api.sfx('bounce'); }
  }
  else {
    /* ---- 決め ---- */
    var IM = P.impactF, SE = IM + P.stopLen;
    for (i = 0; i < NK; i++) knight(i);
    if (f < IM){
      /* 打ち上げ → 落ちてくる。せきは 1F 目で振りかぶる */
      t = seg(f, P.finishF, IM); var te = 1 - Math.pow(1 - t, 2.4), q7u = P.uB + P.R*.6;
      var u = lerp(q7u, P.uHit, te), y = lerp(1.65, P.yHit, te) + Math.sin(te*PI)*2.4;
      putC(api, st, B, X(u), y, 0, -d, 1, -d*(P.finishF + (f - P.finishF)*(1 - t*.8))*.45, .8*sB); pose(api, B, 'fall');
      bagScale(1 + (P.bagUp - 1)*back(seg(f, P.finishF + 2, P.finishF + 14)));
      var kw = seg(f, IM - 10, IM);
      put(api, st, A, xA + jit(api, f, 5)*.012*kw, 0, 0, d, 1, -d*.1*kw, 1 - .06*kw); pose(api, A, 'swingW');
      if (f < P.ringF) cam(api, st, [X(2.5), .25, 2.6], [X(lerp(1.9, u, .7)), lerp(1.4, y, .7), 0], 48, 0, .08*decay(f, P.finishF, 6)*jit(api, f, 6));
      else { k = seg(f, P.ringF, IM); cam(api, st, [X(lerp(-1.9, -2.0, k)), lerp(.7, .6, k), lerp(3.3, 2.9, k)], [X(-1.55), lerp(1.9, 1.35, k), 0], 44); }
      tint = '#12061a'; tintA = .4*seg(f, P.finishF + 8, IM - 2);
      if (api.cross(P.finishF)){ api.hit('hv'); api.sfx('whistle_fall'); }
    }
    else if (f < SE){
      /* 止め 20F「えいっ」 */
      var a2 = decay(f, IM, P.stopLen), amB = .13*a2, amA = .02*a2;
      putC(api, st, B, X(P.uHit) + jit(api, f, 1)*amB, P.yHit + jit(api, f, 2)*amB, 0, -d, 1, -d*.5, .8*sB); pose(api, B, 'hitH');
      bagScale(P.bagBig*(1 + .12*decay(f, IM, 6)));
      put(api, st, A, xA + jit(api, f, 5)*amA, 0, 0, d, 1, d*.06); pose(api, A, 'swingH');
      var hx = X(P.uHit - .25), hy = P.yHit + .05, vy = f < IM + 10 ? .17*decay(f, IM, 10)*(api.hash(f, 8) > .5 ? 1 : -1) : 0, vx = f >= IM + 10 ? .11*decay(f, IM + 10, 10)*(api.hash(f, 9) > .5 ? 1 : -1) : 0;
      cam(api, st, [X(-2.0), .6, 2.9], [X(-1.55), 1.35, 0], 44 - 10*out(seg(f, IM, IM + 3)) + 5*seg(f, IM + 4, SE), vx, vy);   // 当たった瞬間にズームの一撃
      backdrop(api, st, f, ((f - IM) < 8 && ((f - IM) >> 1) % 2) ? '#fff6e0' : '#1b1030', ((f - IM) < 8 && ((f - IM) >> 1) % 2) ? '#1b1030' : '#ffe27a', 2.2, 1.5, .02);
      st.bd.position.x += (hx - st.ct[0])*.6;
      var bg = st.big; bg.visible = true; bg.position.set(hx, hy, -.35); bill(st, bg, (f - IM)*.05); bg.scale.setScalar(1.75*back(seg(f, IM, IM + 4))*(1 + .05*Math.sin(f*1.7)));
      var wv = st.wave, w2 = st.wave2, wt = out(seg(f, IM, SE)); wv.visible = w2.visible = true; wv.position.set(hx, hy, -.3); w2.position.set(hx, hy, -.32); bill(st, wv); bill(st, w2); wv.scale.setScalar(.5 + wt*2.6); w2.scale.setScalar(.54 + wt*2.7);
      ui(api, 's_ei', 'えいっ', 'big', 70, 20, { color:'#ffffff', px:Math.round(110*back(seg(f, IM, IM + 5))), rot:-10*d });
      if (api.cross(IM)){ api.hit('hv'); api.sfx('harisen'); api.flash(3); }
    }
    else if (f < P.resultF){
      /* 一番飛ぶ：1F 目から遠い。せきは振り抜きを保つ */
      t = seg(f, SE, P.starF); var tf = out(t), SX = 3.4, SY = 5.6, SZ = -5, fu = lerp(P.uHit, SX, tf), fy = lerp(P.yHit, SY, tf);
      if (f < P.starF){ putC(api, st, B, X(fu), fy, tf*SZ, d, lerp(1, .25, tf), -d*f*.9, .8*sB); pose(api, B, 'fall'); } else B.obj.visible = false;
      bagScale(lerp(P.bagBig, 1, seg(f, SE + 6, SE + 22)));
      put(api, st, A, xA, 0, 0, d, 1, d*.05); pose(api, A, 'swingF');
      if (f < SE + 12){ k = seg(f, SE, SE + 12); cam(api, st, [X(lerp(-.7, .9, k)), 1.2, 6.2], [X(lerp(-.3, 1.5, k)), lerp(1.4, 2.7, k), 0], 34, 0, .05*decay(f, SE, 8)*jit(api, f, 4)); }
      else { k = out(seg(f, SE + 12, P.resultF)); cam(api, st, [X(-.4), .7, 3.2], [X(lerp(2.4, SX*.92, k)), lerp(4.3, SY*.96, k), SZ*.85], 38); }
      if (f >= P.starF){ var sm = st.star; sm.visible = true; sm.position.set(X(SX), SY, SZ); bill(st, sm, (f - P.starF)*.2); sm.scale.setScalar(1.3*Math.sin(PI*seg(f, P.starF, P.resultF))*(1 + .2*Math.sin(f))); }
      for (i = 0; i < 3; i++){ var tr = st.sparks[i], tt2 = tf - i*.07; if (f < P.starF && tt2 > 0){ tr.visible = true; tr.position.set(X(lerp(P.uHit, SX, tt2)), lerp(P.yHit, SY, tt2), tt2*SZ - .1); bill(st, tr, f*.5 + i); tr.scale.setScalar(.34 - i*.08); } }
      if (api.cross(SE)) api.sfx('harisen_swing');
      if (api.cross(P.starF)){ api.hit('star'); api.sfx('stars'); }
    }
    else {
      /* 「うれち」「姫の乾杯 −400」 */
      B.obj.visible = false;
      var hop = .13*Math.sin(PI*seg(f, P.hic2F, P.hic2F + 8));
      put(api, st, A, xA, hop, 0, d, 1, 0, 1 + .07*decay(f, P.resultF + 4, 8)); pose(api, A, f < P.resultF + 4 ? 'toastW' : 'toast'); glass();
      t = out(seg(f, P.resultF, P.len));
      t = out(seg(f, P.resultF, P.resultF + 22)); k = seg(f, P.resultF + 22, P.len);
      cam(api, st, [X(lerp(-.8, -1.6, t) - .1*k), lerp(3.6, 1.1, t), lerp(5.8, 4.1, t) - .25*k], [X(-1.45), 1.0, 0], 34);
      for (i = 0; i < 6; i++){ var g2 = st.glints[i], g3 = ((f + i*6) % 20)/20; g2.visible = true; g2.position.set(xA + d*(-.6 + api.hash(21, i)*1.2), .5 + api.hash(22, i)*1.4, .3); bill(st, g2, f*.1 + i); g2.scale.setScalar(.11*Math.sin(g3*PI)); }
      if (f >= P.resultF + 4){ q = scr(st, xA + d*.1, hA + .32); ui(api, 's_ure', 'うれち', 'mid', q[0], q[1], { color:'#ffb3d9', px:Math.round(40*back(seg(f, P.resultF + 4, P.resultF + 11))), rot:-6*d }); }
      if (f >= P.resultF + 10) ui(api, 's_res', (o && o.name || '姫の乾杯') + ' −' + (o && o.dmg || 400), 'big', 50, 84, { color:'#ffd54a', px:Math.round(58*back(seg(f, P.resultF + 10, P.resultF + 17))) });
      if (f >= P.hic2F){ q = scr(st, xA + d*.5, hA*.9); ui(api, 's_hic2', 'ひっく', 'mid', q[0], q[1], { color:'#ffffff', px:22, rot:10*d }); }
      if (api.cross(P.resultF + 4)) api.sfx('chime');
      if (api.cross(P.resultF + 10)) api.sfx('confirm');
      if (api.cross(P.hic2F)) api.sfx('bounce');
    }
  }

  /* バッグの大きさ：本物（近い手の小物）があれば太らせ、無ければ代わりのバッグを手に付ける */
  var tool = A.scythe;
  if (noBag && A.scyHold) A.scyHold.visible = false;
  if (tool && A.scyHold && A.scyHold.visible !== false && A.scyHold.parent){ st.tool = tool; tool.scale.setScalar(bagK); }
  else if (f >= P.finishF && f < P.resultF && A.J && A.J.rHand){
    var hand = A.J[d > 0 ? 'rHand' : 'lHand'], bgm = st.bag; A.obj.updateMatrixWorld(true); hand.getWorldPosition(st.v1);
    bgm.visible = true; bgm.position.copy(st.v1); bgm.scale.setScalar(bagK*1.1); bgm.rotation.set(0, 0, f < P.impactF ? d*2.2 : -d*1.2);
  }
  bars(st, f < P.resultF ? out(seg(f, 0, 8)) : 1 - seg(f, P.len - 16, P.len - 4));
  api.tint(tintA > 0 ? tint : null, tintA);
}

function clear(api, st){
  for (var i = 0; i < st.all.length; i++) st.all[i].visible = false;
  for (i = 0; i < NK; i++){ var o = st.kn[i].obj; o.visible = false; o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); }
  if (st.tool){ st.tool.scale.setScalar(1); st.tool = null; }
  api.tint(null, 0);
}

(window.FIGHT_CINE = window.FIGHT_CINE || {}).seki = {
  name: '姫の乾杯',
  len: P.len,
  shortLen: 40 + (P.len - P.finishF),   // カットイン 40F ＋ 決め 114F
  finishF: P.finishF,
  build: build, draw: draw, clear: clear,
  P: P
};
})();
