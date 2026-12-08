/* mahoro の3本技「全社モテ期」の演出（SUPER-CONTRACT.md の形で登録する）
 *
 * カット割り（60fps、全 540F ＝ 9 秒）
 *   0〜 40  カットイン … 薔薇を口もとに → カメラへ差し出す「無理しなくていいよ」
 *  40〜108  つかみ … ハートが 1 個、相手の頭にふわっ。相手きょとん
 * 108〜240  1段目 … 指を鳴らすと空がピンクに。ハートの豪雨、当たる間隔が詰まる「♥×1 … ×999」。相手はハートに埋まる
 * 240〜372  2段目 … 地鳴り。社員 9 人がまほろへ殺到し、通り道の相手を踏んでいく（踏む間隔も詰まる）。まほろは囲まれる
 * 372〜408  無音の溜め … 画面が暗く止まる。輪の中にいたはずのまほろが、相手の背後で「僕がやっとくから〜」
 * 408〜430  決めの構え … 薔薇を一輪、足もとに置いて、背を向けて歩き出す（無音）
 * 430〜450  決め … ハート形の爆発。20F の止め、受け側を大きく震わせ、縦 → 横の揺れ、明暗のフラッシュ。まほろは振り返らない
 * 450〜494  余韻 … 相手は真上へ飛んで落ちてくる。社員は吹き飛ぶ。爆発は 閃光 → 爆炎 → 煙 → 収束
 * 494〜540  「んゃゅょっ゛ー♡」「全社モテ期 −400」
 * 短縮版は 0〜40F のカットイン → 408F 以降。
 *
 * 桜井流：構えは瞬時に極端に／やり過ぎてちょうどよい／ヒットの瞬間のポーズが一番目に残る（止めの 20F は相手をハートの前に抜く。爆発は相手の後ろ）／
 * 爆発は 閃光 → 爆炎 → 黒煙 → 収束／受け側を大きく震わせる／揺れは最初強く収束、縦 → 横／明るい背景でも見えるよう、ハートには暗い縁。
 */
(function(){
'use strict';
var PI = Math.PI;
var IDS = ['kirari', 'tanakappa', 'kunchi', 'naa', 'marokichi', 'hihei', 'pekochi', 'shiwasu', 'seki'];
var NC = IDS.length, NR = 64, NP = 14, NB = 18, NPET = 26;

/* 【調整値】時間はフレーム、距離は m */
var P = {
  len:540, finishF:408, cutinEnd:40,
  oneF:46, landF:92, rainF:108,
  hits:[132, 150, 166, 180, 192, 202, 210, 217, 223, 228, 232, 235, 238],   // 大きなハートが頭に当たるフレーム
  quakeF:240, turnF:250, crowdF:262, arriveF:346, hushF:372, lineF:380, gaspF:396,
  boomF:430, stopLen:20, riseF:450, fallF:472, downF:488, resultF:494,
  xA:-1.5, xB:1.0, xBack:.78,                    // まほろ、相手、背後に立つ距離
  speed:.13, startU:6.5,
  lag:[0, 1.2, 2.2, 3.0, 3.6, 4.1, 4.5, 4.8, 5.0],              // 走ってくる順の間隔（後ろほど詰まる）
  lane:[.15, -.45, .5, -.2, .35, -.6, 0, .6, -.35],
  tu:[-.8, -2.2, -.35, -2.65, -1.2, -3.05, .05, -1.85, -2.4],   // まほろを囲む位置
  tz:[.3, .3, -.3, -.25, -.85, .4, .35, -.85, -.7],
  exS:3.3
};
var HCOL = ['#ff6f9c', '#ff9ccf', '#e8434f'];

function seg(f, a, b){ return f <= a ? 0 : f >= b ? 1 : (f - a)/(b - a); }
function lerp(a, b, t){ return a + (b - a)*t; }
function back(t){ var s = 1.9; t -= 1; return t*t*((s + 1)*t + s) + 1; }
function out(t){ return 1 - (1 - t)*(1 - t); }
function mix3(a, b, t){ return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
function decay(f, f0, len){ var t = (f - f0)/len; return (t < 0 || t >= 1) ? 0 : (1 - t)*(1 - t); }

/* ---- この演出だけのポーズ ---- */
var MY = {
  snap:    ['mahoro', 'guard', { sp:[-.1,.25,0], hd:[-.12,.3,-.1], nA:[-2.8,0,.3,-.3], fA:[-.08,0,.12,-.35], nL:[.1,.08,.05], fL:[-.25,.2,.3], face:'wink' }],
  whisper: ['mahoro', 'guard', { sp:[.42,.15,0], nk:[.12,.1,0], hd:[.05,.3,-.12], nA:[-.08,0,.12,-.35], fA:[-1.0,0,.75,-2.35], nL:[.3,.08,.1], fL:[-.3,.15,.3], face:'wink' }],
  away:    ['mahoro', 'guard', { sp:[-.04,-.35,0], hd:[.02,-.2,0], nA:[-.08,0,.12,-.35], fA:[-.08,0,.14,-.35], nL:[-.3,.06,.1], fL:[.3,.06,.35], face:'closed' }],
  away2:   ['mahoro', 'guard', { sp:[-.04,-.35,0], hd:[.02,-.2,0], nA:[-.08,0,.12,-.35], fA:[-.08,0,.14,-.35], nL:[.3,.06,.35], fL:[-.3,.06,.1], face:'closed' }]
};
var MYC = {};
function my(name){
  if (MYC[name]) return MYC[name];
  var m = MY[name], PS = window.FIGHT_POSES, b = PS && PS.get(m[0], m[1]); if (!b) return m[1];
  var o = {}, k; for (k in b) o[k] = b[k] && b[k].slice ? b[k].slice() : b[k]; for (k in m[2]) o[k] = m[2][k] && m[2][k].slice ? m[2][k].slice() : m[2][k];
  return (MYC[name] = o);
}

function build(api){
  var T = api.T, st = { T:T, all:[], crowd:[], rain:[], bigH:[], pile:[], burst:[], over:[], orbit:[], ex:[], petals:[], dust:[], foot:[], smoke:[], glints:[], lines:[] }, i;
  st.dc = new T.PerspectiveCamera(30, 16/9, .1, 100);
  st.zax = new T.Vector3(0, 0, 1); st.v1 = new T.Vector3(); st.v3 = new T.Vector3();
  var MC = {};
  function basic(c){ return MC[c] || (MC[c] = new T.MeshBasicMaterial({ color:c, side:T.DoubleSide, fog:false })); }
  function reg(m){ m.visible = false; api.add(m); st.all.push(m); return m; }

  /* ハート：暗い縁を後ろに敷く */
  var hs = new T.Shape(); hs.moveTo(0, -.5); hs.bezierCurveTo(-.95, .08, -.55, .78, 0, .3); hs.bezierCurveTo(.55, .78, .95, .08, 0, -.5);
  var heartG = new T.ShapeGeometry(hs, 10);
  function heart(col, edge){ var g = new T.Group(), b = new T.Mesh(heartG, basic(edge || '#5a1030')), m = new T.Mesh(heartG, basic(col)), hl = new T.Mesh(heartG, basic('#ffffff')); b.scale.setScalar(1.2); b.position.set(0, -.01, -.012); hl.scale.setScalar(.16); hl.position.set(-.2, .2, .012); g.add(b); g.add(m); g.add(hl); return reg(g); }
  st.one = heart(HCOL[0]);
  for (i = 0; i < NR; i++) st.rain.push(heart(HCOL[i % 3]));
  for (i = 0; i < P.hits.length; i++) st.bigH.push(heart(HCOL[(i + 2) % 3]));
  for (i = 0; i < NP; i++) st.pile.push(heart(HCOL[i % 3]));
  for (i = 0; i < NB; i++) st.burst.push(heart(HCOL[i % 3]));
  for (i = 0; i < NC; i++) st.over.push(heart(HCOL[0]));
  for (i = 0; i < 3; i++) st.orbit.push(heart(HCOL[i]));
  /* 爆発のハート（奥から：暗い縁・赤・ピンク・白）と、閃光 */
  ['#3a0a1e', '#e8434f', '#ff8fc0', '#fff4f8'].forEach(function(c){ st.ex.push(reg(new T.Mesh(heartG, basic(c)))); });
  st.flashH = reg(new T.Mesh(heartG, basic('#ffffff')));

  /* 社員 9 人。人形が作れなければ色つきの板 */
  var CH = (window.GOKUJO_DATA && window.GOKUJO_DATA.chars) || {};
  for (i = 0; i < NC; i++){
    var p = null;
    try { p = api.puppet(IDS[i]); } catch (e){ p = null; }
    if (!p || !p.obj){
      var g = new T.Group(), col = ['#f2c14e', '#4c8f6a', '#3d7edb', '#e86fa3', '#6b4a8f', '#3a3f52', '#f29b76', '#c0392b', '#d9b8dc'][i], body = api.box(.5, 1.1, .14, col), head = api.sphere(.21, col); body.position.y = .6; head.position.y = 1.4; g.add(body); g.add(head); api.add(g);
      p = { obj:g, board:1, id:IDS[i] };
    }
    p.obj.visible = false; st.crowd.push(p);
  }

  /* 薔薇（握る所が原点、花が上） */
  st.rose = reg(new T.Group());
  var stem = new T.Mesh(new T.CylinderGeometry(.012, .012, .5, 6), basic('#2f7d3a')); stem.position.y = .25; st.rose.add(stem);
  var bl0 = new T.Mesh(new T.SphereGeometry(.105, 12, 10), new T.MeshBasicMaterial({ color:'#4a0714', side:T.BackSide })); bl0.position.y = .53; st.rose.add(bl0);
  var bl1 = new T.Mesh(new T.SphereGeometry(.09, 12, 10), basic('#d8203a')); bl1.position.y = .53; bl1.scale.set(1, .85, 1); st.rose.add(bl1);
  var bl2 = new T.Mesh(new T.SphereGeometry(.055, 10, 8), basic('#ff5a72')); bl2.position.set(.02, .58, .03); st.rose.add(bl2);
  var bl3 = new T.Mesh(new T.TorusGeometry(.05, .014, 6, 12), basic('#8f0f24')); bl3.position.y = .56; bl3.rotation.x = PI/2; st.rose.add(bl3);
  [-1, 1].forEach(function(sg){ var lf = new T.Mesh(new T.SphereGeometry(.05, 8, 6), basic('#3f9a4a')); lf.scale.set(1.5, .25, .7); lf.position.set(sg*.06, .22 + sg*.05, 0); lf.rotation.z = sg*.6; st.rose.add(lf); });

  /* 花びら・土けむり・足あと・煙・キラキラ */
  var petG = new T.PlaneGeometry(.1, .15);
  for (i = 0; i < NPET; i++) st.petals.push(reg(new T.Mesh(petG, basic(['#d8203a', '#ff6f9c', '#ff9ccf'][i % 3]))));
  var circG = new T.CircleGeometry(.5, 16);
  for (i = 0; i < 14; i++) st.dust.push(reg(new T.Mesh(circG, basic(i % 2 ? '#f4efe4' : '#d9cfbd'))));
  for (i = 0; i < 9; i++){ var ft = new T.Group(), so = new T.Mesh(circG, basic('#4a3a30')), he = new T.Mesh(circG, basic('#4a3a30')); so.scale.set(.2, .3, 1); he.scale.set(.15, .15, 1); he.position.y = -.24; ft.add(so); ft.add(he); ft.rotation.x = -PI/2; st.foot.push(reg(ft)); }
  for (i = 0; i < 8; i++) st.smoke.push(reg(new T.Mesh(circG, basic(i % 2 ? '#6b3a52' : '#a8748c'))));
  var s4 = new T.Shape(); for (i = 0; i < 8; i++){ var r4 = i % 2 ? .16 : 1, a4 = i*PI/4; if (i) s4.lineTo(Math.cos(a4)*r4, Math.sin(a4)*r4); else s4.moveTo(r4, 0); } s4.closePath();
  var starG = new T.ShapeGeometry(s4);
  for (i = 0; i < 7; i++){ var gg = new T.Group(), gb = new T.Mesh(starG, basic('#5a1030')), gm = new T.Mesh(starG, basic(i % 2 ? '#fff6c8' : '#ffffff')); gb.scale.setScalar(1.3); gb.position.z = -.01; gg.add(gb); gg.add(gm); st.glints.push(reg(gg)); }

  /* 幕と集中線、ピンクの空 */
  st.bd = reg(new T.Group());
  st.bdMat = new T.MeshBasicMaterial({ color:'#4a1230', side:T.DoubleSide, fog:false }); st.lnMat = new T.MeshBasicMaterial({ color:'#ff9ccf', side:T.DoubleSide, fog:false });
  var bp = new T.Mesh(new T.PlaneGeometry(40, 24), st.bdMat); bp.position.z = -.05; st.bd.add(bp);
  var lineG = new T.PlaneGeometry(1, 1); lineG.translate(.5, 0, 0);
  for (i = 0; i < 22; i++){ var ln = new T.Mesh(lineG, st.lnMat); st.bd.add(ln); st.lines.push(ln); }
  st.sky = reg(new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color:'#ffa8cf', side:T.DoubleSide, fog:false })));
  return st;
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
function show(st, m, x, y, z, s, rz){ m.visible = true; m.position.set(x, y, z); bill(st, m, rz); m.scale.setScalar(s); }
function backdrop(api, st, f, col, lcol, dist, inner, spin, ox, oy){
  var bd = st.bd, cp = st.cp, ct = st.ct, dx = ct[0] - cp[0], dy = ct[1] - cp[1], dz = ct[2] - cp[2], L = Math.sqrt(dx*dx + dy*dy + dz*dz) || 1;
  bd.visible = true; bd.position.set(ct[0] + dx/L*dist + (ox || 0), ct[1] + dy/L*dist + (oy || 0), ct[2] + dz/L*dist); bd.quaternion.copy(st.dc.quaternion);
  st.bdMat.color.set(col); st.lnMat.color.set(lcol);
  for (var i = 0; i < st.lines.length; i++){
    var ln = st.lines[i], a = i/st.lines.length*PI*2 + api.hash(3, i)*.2 + f*spin, r0 = inner*(1 + api.hash(Math.floor(f/3), i)*.5);
    ln.position.set(Math.cos(a)*r0, Math.sin(a)*r0, 0); ln.rotation.z = a; ln.scale.set(14, .05 + api.hash(7, i)*.16, 1);
  }
}
var BASE = { big:54, cue:46, mid:32, line:19 };
function ui(api, key, text, cls, x, y, o){ o = o || {}; if (o.px) o.scale = o.px/(BASE[cls] || 24); api.ui(key, text, cls, x, y, o); }
function jit(api, f, i){ return api.hash(f, i)*2 - 1; }

function draw(api, st, f, A, B, o){
  var i, t, k, q, xA = P.xA, xB = P.xB, hA = A.H || 1.84, hB = B.H || 1.6, sB = hB/1.6;
  for (i = 0; i < st.all.length; i++) st.all[i].visible = false;
  for (i = 0; i < NC; i++) st.crowd[i].obj.visible = false;
  var tint = null, tintA = 0, pink = 0;

  function petals(n, x0, x1, y0, y1, z, speed){
    for (var j = 0; j < n; j++){ var m = st.petals[j], ph = api.hash(31, j), yy = y1 - (((f*speed + ph*(y1 - y0)*100) % ((y1 - y0)*100))/100); m.visible = true; m.position.set(lerp(x0, x1, api.hash(32, j)) + Math.sin(f*.05 + j)*.18, yy, z + api.hash(33, j)*.6); m.rotation.set(f*.07 + j, f*.05 + j*2, f*.09 + j*3); }
  }
  function sky(){ var m = st.sky; m.visible = true; m.position.set(0, 14, -34); m.rotation.set(0, 0, 0); m.scale.set(190, 70, 1); pink = 1; }
  function rose(inHand, x, y, z, rz, sc){
    var r = st.rose; r.visible = true;
    if (inHand && A.J && A.J.rHand){ A.obj.updateMatrixWorld(true); A.J.rHand.getWorldPosition(st.v1); r.position.copy(st.v1); r.position.y -= .12*(sc || 1); }
    else r.position.set(x, y, z || 0);
    r.rotation.set(0, 0, rz || 0); r.scale.setScalar(sc || 1);
  }
  /* 社員 j の走り：u は max(囲む位置, 走ってくる位置) */
  function rawU(j){ return P.startU + P.lag[j] - P.speed*(f - P.crowdF); }
  function stompF(j){ return P.crowdF + (P.startU + P.lag[j] - xB)/P.speed; }
  function crowd(mode){
    for (var j = 0; j < NC; j++){
      var p = st.crowd[j]; if (p.id === B.id) continue;
      var u, z, y = 0, dir = -1, ps = 'guard', rz = 0, sc = 1;
      if (mode === 'run'){
        var ru = rawU(j); if (f < P.crowdF) continue;
        if (ru > P.tu[j]){ u = ru; k = seg(ru, xB - 1.2, xB + 1.5); z = lerp(P.tz[j], P.lane[j], k); ps = ((f + j*3) >> 2) % 2 ? 'tackle' : 'dashH'; y = Math.abs(Math.sin((f + j*3)*.55))*.2; rz = .12; }
        else { u = P.tu[j]; z = P.tz[j]; dir = u < xA ? 1 : -1; ps = 'cuteH'; y = Math.abs(Math.sin((f + j*4)*.33))*.2; }
      }
      else if (mode === 'hush'){ u = P.tu[j]; z = P.tz[j]; dir = api.hash(5, j) > .5 ? 1 : -1; ps = 'guard'; }
      else if (mode === 'boom'){
        u = P.tu[j]; z = P.tz[j]; dir = 1;
        if (f < P.riseF){ ps = 'hitH'; u += jit(api, f, 60 + j)*.05*decay(f, P.boomF, 20); }
        else { t = seg(f, P.riseF, P.riseF + 34); var te = out(t); if (t >= 1) continue; ps = 'fall'; u = P.tu[j] - (2.5 + j*.5)*te; y = 1 + Math.sin(te*PI*.75)*(2.2 + (j % 3)*.9); z = P.tz[j] - te*(j % 2 ? 2 : .5); rz = f*(.3 + j*.03); sc = 1; }
      }
      if (rz && mode === 'boom') putC(api, st, p, u, y, z, dir, sc, rz, .8); else put(api, st, p, u, y, z, dir, sc, rz);
      pose(api, p, ps);
      if (mode !== 'boom' || f < P.riseF){ var oh = st.over[j]; show(st, oh, u, y + 1.95 + Math.sin((f + j*9)*.2)*.05, z, .24 + (mode === 'run' ? .05*Math.sin(f*.5 + j) : 0), Math.sin(f*.2 + j)*.2); }
    }
  }
  function glints(n, x, y, z, spread, size){ for (var j = 0; j < n; j++){ var gm = st.glints[j], gt = ((f + j*7) % 22)/22; show(st, gm, x + (api.hash(11, j) - .5)*spread, y + (api.hash(12, j) - .5)*spread, z + api.hash(13, j)*.3, size*Math.sin(gt*PI), f*.1 + j); } }

  /* ====================================================== */
  if (f < P.cutinEnd){
    /* ---- カットイン ---- */
    B.obj.visible = false;
    put(api, st, A, xA, 0, 0, 1, 1, 0, 1 + .05*decay(f, 6, 8)); pose(api, A, f < 6 ? 'roseW' : 'roseH');
    t = out(seg(f, 0, 40));
    cam(api, st, [xA + lerp(1.95, 1.7, t), hA*.9, lerp(1.3, 1.05, t)], [xA + .1, hA*.84, 0], 30);
    backdrop(api, st, f, '#4a1230', '#c2487e', 2.6, 1.9, .01);
    rose(1, 0, 0, 0, f < 6 ? .25 : -.5, 1.15);
    petals(NPET, xA - 1.6, xA + 2.2, hA*.2, hA*1.3, -.9, 2.2);
    glints(6, xA + .3, hA*.8, .2, 1.5, .1);
    if (f >= 10){ k = back(seg(f, 10, 18)); ui(api, 'm_line', '無理しなくていいよ', 'line', 30, 36, { px:30*k, rot:-3 }); }
    if (api.cross(0)) api.sfx('cutin');
    if (api.cross(6)) api.hit('star');
  }
  else if (f < P.rainF){
    /* ---- つかみ：ハートが 1 個、ふわっ ---- */
    put(api, st, A, xA, 0, 0, 1, 1); pose(api, A, f < 50 ? 'roseH' : 'guard'); if (f < 50) rose(1, 0, 0, 0, -.5, 1.15);
    put(api, st, B, xB, .06*decay(f, P.landF, 8), 0, -1, 1, 0, 1 - .05*decay(f, P.landF, 8)); pose(api, B, 'guard');
    if (f < 72) cam(api, st, [-.25, 1.3, 5.6], [-.25, 1.2, 0], 28);
    else { t = out(seg(f, 72, P.rainF)); cam(api, st, [xB - lerp(.9, .75, t), hB*.98, lerp(2.9, 2.6, t)], [xB - .05, hB*.95, 0], 30); }
    t = seg(f, P.oneF, P.landF); var e1 = t*t*(3 - 2*t);
    var hx = xB - .1 + Math.sin(t*7)*.32*(1 - t), hy = lerp(3.0, hB + .16, e1);
    var hsq = f >= P.landF ? 1 + .35*decay(f, P.landF, 9) : 1;
    show(st, st.one, hx, hy, .05, .3*hsq, Math.sin(t*9)*.3*(1 - t));
    if (f >= P.landF){ q = scr(st, xB - .5, hB + .32); ui(api, 'm_fuwa', 'ふわっ', 'mid', q[0], q[1], { color:'#ffb3d9', px:30*back(seg(f, P.landF, P.landF + 7)), rot:-8 }); }
    if (f >= P.landF + 6){ q = scr(st, xB + .42, hB + .1); ui(api, 'm_q', '？', 'cue', q[0], q[1], { color:'#ffffff', px:44 }); }
    if (api.cross(P.landF)) api.sfx('heart_tick');
  }
  else if (f < P.quakeF){
    /* ---- 1段目：ハートの豪雨 ---- */
    var nh = 0, lastH = -99; for (i = 0; i < P.hits.length; i++) if (f >= P.hits[i]){ nh = i + 1; lastH = P.hits[i]; }
    put(api, st, A, xA, .1*Math.sin(PI*seg(f, P.rainF, P.rainF + 10)), 0, 1, 1); pose(api, A, f < P.rainF + 30 ? 'snap' : 'bijoH');
    var bps = nh === 0 ? 'guard' : nh < 4 ? 'block' : nh < 9 ? (nh % 2 ? 'hitH' : 'hitL') : 'cblock', am = .05*decay(f, lastH, 6) + (nh >= 9 ? .012 : 0);
    put(api, st, B, xB + jit(api, f, 1)*am, 0, 0, -1, 1, 0, 1 - .16*decay(f, lastH, 6)); pose(api, B, bps);
    var c0 = { p:[-.25, 1.3, 5.6], t:[-.25, 1.2, 0], v:28 }, c1 = { p:[0, 1.0, 6.2], t:[0, 2.2, 0], v:34 }, c2 = { p:[xB - 1.0, 1.25, 4.4], t:[xB - .25, 1.15, 0], v:30 }, c3 = { p:[xB - .55, 1.05, 3.5], t:[xB - .05, 1.0, 0], v:30 };
    var ca, cb, ct; if (f < 152){ ca = c0; cb = c1; ct = out(seg(f, P.rainF, P.rainF + 12)); } else if (f < 196){ ca = c1; cb = c2; ct = out(seg(f, 152, 166)); } else { ca = c2; cb = c3; ct = seg(f, 196, 236); }
    var sy = 0; for (i = 0; i < nh; i++) sy += (.02 + i*.004)*decay(f, P.hits[i], 6)*(api.hash(f, 20 + i) > .5 ? 1 : -1);
    cam(api, st, mix3(ca.p, cb.p, ct), mix3(ca.t, cb.t, ct), lerp(ca.v, cb.v, ct), 0, sy);
    sky(); tint = '#ff5fa2'; tintA = .14*seg(f, P.rainF, P.rainF + 8);
    // 降るハート：数が 2 乗で増える
    for (i = 0; i < NR; i++){
      var sf = P.rainF + 118*Math.sqrt(i/NR); if (f < sf) continue;
      var v = .07 + api.hash(41, i)*.05, span = 6.2, yy = 5.6 - (((f - sf)*v) % span), rx = -4.6 + api.hash(42, i)*9.2, rz = -1.6 + api.hash(43, i)*2.6;
      if (Math.abs(rx - xB) < .5 && rz > -.4 && yy < hB + .3) continue;   // 相手の顔は隠さない
      if (Math.abs(rx - xA) < .45 && rz > -.2) rx += .9;                   // まほろにも掛けない
      show(st, st.rain[i], rx + Math.sin(f*.07 + i)*.12, yy, rz, .2 + api.hash(44, i)*.26, Math.sin(f*.11 + i)*.35);
    }
    // 頭に当たる大きなハート
    for (i = 0; i < P.hits.length; i++){
      var H = P.hits[i], bh = st.bigH[i], sd = i % 2 ? 1 : -1;
      if (f >= H - 8 && f < H){ t = seg(f, H - 8, H); show(st, bh, xB + sd*.5*(1 - t), hB + .25 + 2.6*(1 - t*t), .12, .62, sd*.4); }
      else if (f >= H && f < H + 10){ t = seg(f, H, H + 10); show(st, bh, xB + sd*(.15 + t*1.1), hB + .25 + Math.sin(t*PI)*.5 - t*.6, .12, .62*(1 + .4*decay(f, H, 4))*(1 - t*.6), sd*(.4 + t*3)); }
    }
    // 足もとに積もる
    var np = Math.floor(seg(f, 172, 238)*NP);
    for (i = 0; i < np; i++){ var pf = 172 + i/NP*66; show(st, st.pile[i], xB + (api.hash(51, i) - .5)*1.5, .2 + (i % 4)*.2 + api.hash(52, i)*.1, .3 + api.hash(53, i)*.35, (.36 + api.hash(54, i)*.2)*back(seg(f, pf, pf + 6)), (api.hash(55, i) - .5)*1.2); }
    if (nh){ var n = Math.min(999, Math.floor(1 + 998*Math.pow(seg(f, P.hits[0], 236), 3))), mx = n >= 999;
      ui(api, 'm_cnt', '♥×' + n, 'cue', 74, 24, { color:mx ? '#ffe9a8' : '#ff9ccf', px:(34 + 34*seg(f, P.hits[0], 236))*(1 + .3*decay(f, lastH, 5)) + (mx ? 18 : 0), rot:mx ? jit(api, f, 9)*4 : -5 }); }
    if (f < P.rainF + 26){ q = scr(st, xA + .3, hA + .3); ui(api, 'm_snap', 'パチン', 'mid', q[0], Math.max(12, q[1]), { color:'#ffffff', px:34*back(seg(f, P.rainF, P.rainF + 6)), rot:8 }); }
    if (api.cross(P.rainF)){ api.sfx('touch_kata'); api.sfx('chime'); api.flash(1); }
    for (i = 0; i < P.hits.length; i++) if (api.cross(P.hits[i])){ api.hit(i < 9 ? 'lt' : 'md'); api.sfx('heart_tick'); }
    if (api.cross(236)) api.sfx('heart_up');
  }
  else if (f < P.hushF){
    /* ---- 2段目：全社員が殺到 ---- */
    sky(); tint = '#ff5fa2'; tintA = .1;
    put(api, st, A, xA, 0, 0, 1, 1); pose(api, A, f < P.arriveF ? 'guard' : 'bijoH');
    // 踏まれる
    var S0 = 1e9, SL = -99, ns = 0, sqB = 1, lastS = -99;
    for (i = 0; i < NC; i++){ if (st.crowd[i].id === B.id) continue; var S = stompF(i); if (S < S0) S0 = S; if (S > SL) SL = S; if (f >= S){ ns++; if (S > lastS) lastS = S; } }
    if (f < S0){
      k = f >= P.turnF; put(api, st, B, xB + (k ? jit(api, f, 2)*.012 : 0), .12*Math.sin(PI*seg(f, P.quakeF, P.quakeF + 8)), 0, k ? 1 : -1, 1); pose(api, B, k ? 'parried' : 'guard');
    } else {
      sqB = (f > SL + 8 ? .5 : .62) - .3*decay(f, lastS, 7);
      put(api, st, B, xB + jit(api, f, 2)*.03*decay(f, lastS, 7), .1*decay(f, lastS, 7), 0, 1, 1, 0, sqB); pose(api, B, 'down');
    }
    crowd('run');
    // カメラ
    var d0 = { p:[0, 1.2, 6.2], t:[.2, 1.1, 0], v:30 }, d1 = { p:[1.9, 1.0, 6.0], t:[2.4, 1.0, 0], v:30 }, d2 = { p:[xB + .35, .55, 3.7], t:[xB + .05, .62, 0], v:34 }, d3 = { p:[-1.1, 1.3, 5.6], t:[-1.2, 1.1, 0], v:30 };
    var da, db, dt; if (f < 296){ da = d0; db = d1; dt = out(seg(f, P.crowdF - 6, P.crowdF + 8)); } else if (f < P.arriveF){ da = d1; db = d2; dt = out(seg(f, 296, 306)); } else { da = d2; db = d3; dt = out(seg(f, P.arriveF, P.arriveF + 10)); }
    var rumble = (.008 + .03*seg(f, P.quakeF, 300))*(f < P.arriveF ? 1 : 1 - seg(f, P.arriveF, P.arriveF + 14))*(f % 2 ? 1 : -1), st2 = 0;
    for (i = 0; i < NC; i++) st2 += .06*decay(f, stompF(i), 6)*(api.hash(f, 70 + i) > .5 ? 1 : -1);
    cam(api, st, mix3(da.p, db.p, dt), mix3(da.t, db.t, dt), lerp(da.v, db.v, dt), 0, rumble + st2);
    // 積もったハートが地鳴りで弾ける
    if (f < P.quakeF + 14){ t = seg(f, P.quakeF, P.quakeF + 14); for (i = 0; i < NP; i++){ var ang = api.hash(56, i)*PI; show(st, st.pile[i], xB + (api.hash(51, i) - .5)*1.5 + Math.cos(ang)*t*2.2, .3 + (i % 4)*.2 + Math.sin(ang)*t*2.4 - t*t*1.2, .3, (.4)*(1 - t), t*4*(i % 2 ? 1 : -1)); } }
    // 土けむり
    for (i = 0; i < 14; i++){ var cj = i % NC; if (st.crowd[cj].id === B.id) continue; var ru = rawU(cj); if (f < P.crowdF || ru <= P.tu[cj]) continue; var cyc = ((f + i*5) % 12)/12; show(st, st.dust[i], ru + .35 + cyc*.9, .18 + cyc*.3, P.lane[cj] + .1, .25 + cyc*.55*(1 - cyc*.4), 0); }
    // 足あと
    k = 0; for (i = 0; i < NC; i++){ if (st.crowd[i].id === B.id) continue; if (f >= stompF(i) && k < 9){ var fm = st.foot[k++]; fm.visible = true; fm.position.set(xB + (api.hash(61, i) - .5)*1.3, .02, .25 + api.hash(62, i)*.7); fm.rotation.set(-PI/2, 0, PI/2 + (api.hash(63, i) - .5)*.6); fm.scale.setScalar(.7); } }
    // 文字
    if (f < 300){ ui(api, 'm_dodo', 'ドドドドド', 'big', lerp(86, 72, seg(f, P.quakeF, 296)), 40 + jit(api, f, 4)*1.2, { color:'#ffffff', px:lerp(26, 78, seg(f, P.quakeF, 296)), rot:-8 + jit(api, f, 5)*2 }); }
    if (f >= P.turnF && f < S0 && f < 290){ q = scr(st, xB - .35, hB + .25); ui(api, 'm_e', 'え？', 'mid', q[0], q[1], { color:'#ffffff', px:34 }); }
    if (f >= S0 && f - lastS < 9 && f < SL + 9){ q = scr(st, xB + jit(api, lastS, 6)*.5, .95); ui(api, 'm_gue', ['むぎゅ', 'ぐえ', 'ふがっ', 'ぶへ'][ns % 4], 'mid', q[0], q[1], { color:'#ffe9a8', px:36*(1 + .4*decay(f, lastS, 5)), rot:jit(api, lastS, 7)*14 }); }
    if (f >= P.arriveF + 6){ ui(api, 'm_kya', 'キャー♡', 'mid', 26, 26, { color:'#ff9ccf', px:38*back(seg(f, P.arriveF + 6, P.arriveF + 13)), rot:-8 }); }
    if (f >= P.arriveF + 12){ ui(api, 'm_kya2', 'まほろさ〜ん♡', 'mid', 66, 20, { color:'#ffb3d9', px:28*back(seg(f, P.arriveF + 12, P.arriveF + 19)), rot:6 }); q = scr(st, xB, .5); ui(api, 'm_piku', 'ぴくぴく', 'mid', api.clamp(q[0], 8, 90), q[1], { color:'#ffffff', px:20, rot:jit(api, f >> 2, 8)*6 }); }
    // 音：地鳴りは間隔が詰まる
    for (k = P.quakeF + 4; k < P.arriveF; k += (k < 290 ? 8 : 5)) if (api.cross(k)) api.sfx('step_heavy');
    for (i = 0; i < NC; i++){ if (st.crowd[i].id === B.id) continue; if (api.cross(Math.ceil(stompF(i)))){ api.hit(stompF(i) >= SL ? 'hv' : 'md'); } }
    if (api.cross(P.arriveF + 6)) api.sfx('chime');
  }
  else if (f < P.finishF){
    /* ---- 無音の溜め：背後に立っている ---- */
    sky(); tint = '#12061a'; tintA = .46;
    crowd('hush');
    put(api, st, B, xB, 0, 0, -1, 1, 0, f < P.hushF + 8 ? .8 + .2*seg(f, P.hushF, P.hushF + 8) : 1); pose(api, B, f < P.hushF + 8 ? 'getup' : f < P.gaspF ? 'guard' : 'parried');
    put(api, st, A, xB + P.xBack, 0, .12, -1, 1); pose(api, A, 'whisper');
    t = seg(f, P.hushF, P.finishF);
    cam(api, st, [xB + lerp(.15, .25, t), 1.42, lerp(3.3, 3.05, t)], [xB + .38, 1.3, 0], 30);
    var pt = st.petals[0]; pt.visible = true; pt.position.set(xA + Math.sin(f*.08)*.15, 1.9 - (f - P.hushF)*.035, .1); pt.rotation.set(f*.05, f*.04, f*.06);
    if (f >= P.lineF){ q = scr(st, xB + P.xBack + .25, hA + .2); ui(api, 'm_boku', '僕がやっとくから〜', 'line', api.clamp(q[0] + 8, 20, 78), Math.max(14, q[1]), { px:27 }); }
    if (f >= P.gaspF){ q = scr(st, xB - .35, hB + .12); ui(api, 'm_gasp', '…！', 'cue', q[0], q[1], { color:'#ffffff', px:42 }); }
  }
  else {
    /* ---- 決め ---- */
    var BM = P.boomF, SE = BM + P.stopLen, rx0 = xB + .38, xM = xB + P.xBack, ex = xB, ey = 1.3;
    sky();
    if (f < BM){
      /* 薔薇を一輪置いて、背を向けて歩き出す（無音） */
      crowd('hush');
      put(api, st, B, xB, 0, 0, -1, 1); pose(api, B, 'parried');
      if (f < 420){ put(api, st, A, xM, 0, .12, -1, 1); pose(api, A, 'giftH'); }
      else { k = seg(f, 420, BM); put(api, st, A, xM + .25 + k*.55, 0, .12, 1, 1); pose(api, A, ((f - 420) >> 2) % 2 ? 'away' : 'away2'); }
      t = seg(f, P.finishF, BM);
      cam(api, st, [rx0 + .25, lerp(.32, .45, t), lerp(2.3, 2.1, t)], [rx0 + .05, lerp(.42, .5, t), 0], 36);
      k = out(seg(f, P.finishF, P.finishF + 8)); var pulse = f >= 418 ? 1 + .1*Math.abs(Math.sin((f - 418)*.5*(1 + (f - 418)*.06))) : 1;
      rose(0, rx0, lerp(.42, 0, k), .3, lerp(-.9, -.12, k), 1.25*pulse);
      if (f >= 414) show(st, st.glints[0], rx0 + .02, .7, .45, .2*Math.sin(PI*seg(f, 414, 426)), f*.15);
      tint = '#12061a'; tintA = .4;
      if (api.cross(P.finishF + 8)) api.sfx('cursor');
    }
    else {
      var stop = f < SE, a2 = decay(f, BM, P.stopLen);
      crowd('boom');
      // まほろは振り返らずに歩き去る
      k = seg(f, BM, P.resultF);
      if (f < P.resultF){ put(api, st, A, xM + .8 + k*.9, 0, .12, 1, 1); pose(api, A, ((f - 420) >> 3) % 2 ? 'away' : 'away2'); }
      // 相手
      if (stop){ putC(api, st, B, ex + jit(api, f, 1)*.15*a2, ey + jit(api, f, 2)*.15*a2, 0, -1, 1, .35, .8*sB); pose(api, B, 'hitH'); }
      else if (f < P.fallF){ t = out(seg(f, SE, SE + 14)); putC(api, st, B, ex, ey + t*9, 0, -1, 1, f*.8, .8*sB); pose(api, B, 'fall'); }
      else if (f < P.downF){ t = seg(f, P.fallF, P.downF); putC(api, st, B, ex, 9.5 - 8.9*t*t, 0, -1, 1, f*.6, .8*sB); pose(api, B, 'fall'); }
      else { put(api, st, B, ex, .25*decay(f, P.downF, 10), 0, -1, 1, 0, 1 - .4*decay(f, P.downF, 8)); pose(api, B, 'down'); }
      // カメラ
      if (f < P.resultF){
        var vy = f < BM + 10 ? .2*decay(f, BM, 10)*(api.hash(f, 8) > .5 ? 1 : -1) : 0, vx = (f >= BM + 10 && stop) ? .13*decay(f, BM + 10, 10)*(api.hash(f, 9) > .5 ? 1 : -1) : 0;
        vy += .1*decay(f, P.downF, 9)*(api.hash(f, 10) > .5 ? 1 : -1);
        k = out(seg(f, SE, SE + 12)) - out(seg(f, P.fallF - 6, P.downF));
        cam(api, st, [ex + .2, 1.45, 6.3], [ex + .15, 1.6 + k*1.1, 0], 34, vx, vy);
      } else {
        t = out(seg(f, P.resultF, P.len)); var xR = xM + 1.7;
        put(api, st, A, xR, 0, .5, -1, 1, 0, 1 + .05*decay(f, P.resultF + 4, 8)); pose(api, A, f < P.resultF + 4 ? 'guard' : 'win');
        cam(api, st, [xR - lerp(1.75, 1.6, t), hA*.84, lerp(3.2, 3.0, t)], [xR - .55, hA*.74, 0], 30);
      }
      // 爆発：閃光 → 爆炎（ハート）→ 煙 → 収束
      if (stop){
        var alt = (f - BM) < 8 && ((f - BM) >> 1) % 2;
        backdrop(api, st, f, alt ? '#fff0f6' : '#2a0a1c', alt ? '#2a0a1c' : '#ff8fc0', 3.2, 2.6, .02, 0, 0);
      }
      var grow = back(seg(f, BM, BM + 6)), shrink = 1 - seg(f, SE, SE + 14), S = P.exS*grow*shrink*(1 + .035*Math.sin(f*1.9));
      if (S > .02){ var sc = [1.13, 1, .7, .4]; for (i = 0; i < 4; i++){ var m = st.ex[i]; show(st, m, ex, ey + .25, -.5 + i*.03, S*sc[i]*(i === 3 ? (1 - seg(f, BM + 6, SE)) + .001 : 1), Math.sin(f*.9)*.03); } }
      if (f < BM + 3) show(st, st.flashH, ex, ey + .25, -.38, 1.2 + (f - BM)*2.4, 0);
      t = seg(f, BM, BM + 44); if (t < 1) for (i = 0; i < NB; i++){ var ba = i/NB*PI*2 + api.hash(81, i)*.3, br = .9 + (3.6 + api.hash(82, i)*2.2)*out(t); show(st, st.burst[i], ex + Math.cos(ba)*br, ey + .25 + Math.sin(ba)*br*.8, -.3 + api.hash(83, i)*.5, (.22 + api.hash(84, i)*.3)*(1 - t*t), f*.25*(i % 2 ? 1 : -1)); }
      t = seg(f, SE, SE + 36); if (f >= SE && t < 1) for (i = 0; i < 8; i++){ var sa = i/8*PI*2 + .3; show(st, st.smoke[i], ex + Math.cos(sa)*(.5 + t*1.3), ey + .2 + Math.sin(sa)*(.4 + t*.8) + t*1.0, -.45, (.9 + api.hash(85, i)*.5)*(1 - t)*(.6 + t), 0); }
      if (f >= P.downF){ for (i = 0; i < 9; i++){ var dm = st.dust[i], dt2 = seg(f, P.downF, P.downF + 14); if (dt2 < 1){ var da2 = i/9*PI*2; show(st, dm, ex + Math.cos(da2)*(.3 + dt2*1.1), .15 + Math.abs(Math.sin(da2))*dt2*.5, .2, .5*(1 - dt2), 0); } }
        for (i = 0; i < 3; i++){ var oa = f*.14 + i*PI*2/3; show(st, st.orbit[i], ex + .55 + Math.cos(oa)*.3, .62 + Math.sin(oa*2)*.04, .1 + Math.sin(oa)*.2, .15, 0); } }
      if (f >= P.resultF){
        petals(NPET, ex - 1.5, ex + 4.5, 0, 3.2, -.6, 1.6);
        glints(5, xM + 1.7, hA*.75, .7, 1.4, .09);
        if (f >= P.resultF + 4){ ui(api, 'm_nya', 'んゃゅょっ゛ー♡', 'mid', 68, 24, { color:'#ffb3d9', px:40*back(seg(f, P.resultF + 4, P.resultF + 11)), rot:5 }); }
        if (f >= P.resultF + 10) ui(api, 'm_res', (o && o.name || '全社モテ期') + ' −' + (o && o.dmg || 400), 'big', 50, 85, { color:'#ffd54a', px:58*back(seg(f, P.resultF + 10, P.resultF + 17)) });
      }
      tint = '#ff5fa2'; tintA = stop ? 0 : .08;
      if (api.cross(BM)){ api.sfx('explosion'); api.hit('hv'); api.flash(4); }
      if (api.cross(SE)) api.sfx('whistle_fall');
      if (api.cross(P.downF)){ api.hit('md'); api.sfx('step_heavy'); }
      if (api.cross(P.resultF + 4)) api.sfx('chime');
      if (api.cross(P.resultF + 10)) api.sfx('confirm');
    }
  }
  api.tint(tintA > 0 ? tint : null, tintA);
}

function clear(api, st){
  for (var i = 0; i < st.all.length; i++) st.all[i].visible = false;
  for (i = 0; i < NC; i++){ var o = st.crowd[i].obj; o.visible = false; o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); }
  api.tint(null, 0);
}

(window.FIGHT_CINE = window.FIGHT_CINE || {}).mahoro = {
  name: '全社モテ期',
  len: P.len,
  shortLen: 40 + (P.len - P.finishF),   // カットイン 40F ＋ 決め 132F
  finishF: P.finishF,
  build: build, draw: draw, clear: clear,
  P: P
};
})();
