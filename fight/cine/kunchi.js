/* くんち「社長決裁」— 3本技の演出（SUPER-CONTRACT.md の形で登録する）。黒帯つき、10 カット、10 秒（600F）
   カット割り（60fps・等倍で見る前提。1 カットの中でカメラをゆっくり動かし、切り替えは少なく）
    1   0〜 48  カットイン。しゃがんで溜め（6F）→「キタコレ‼️」。あおりからクレーンで上がりながら寄る
    2  48〜112  色が抜けて時間停止。固まった相手を回り込みながら引くと、社長椅子が滑って来る。「給与」バーをベリッ、カメラはバーへ見上げる
    3 112〜202  机。バーが落ちてきてドン →「まあいっか〜」ハサミがチャキチャキ → チョキ1「賞与 カット」（止め 6F）。見おろしからバーの高さへ下りながら寄る
    4 202〜268  チョキ2「有給 カット」（止め 8F）。開いた刃ごしに社長を見上げて回り込む
    5 268〜358  チョキ3：暗転してスポット「さいごは、基本給」。巨大ハサミを下から上へクレーン →「基本給 カット」（白黒が反転する止め 12F）
    6 358〜404  切れ端を扇に「すぎ家いこ」→ 牛丼を食べる。机へ寄っていく
    7 404〜449  机に飛び乗って寝る「おやすぅー」。あとは無音で、上へ後ろへ引いていく（溜め）
    8 449〜475  決めの構え：寝たままの手もとでハンコがゆっくり上がる → 決裁印ドン（465）。色が戻る（短縮版・飛ばしはここから。衝撃の差し込みなので短い）
    9 475〜535  相手へゆっくり寄る。「−賞与 −有給 −基本給」がまとめて刺さり（止め 20F）、ガクッと崩れる
   10 535〜600  倒れた相手の足もとから、机で寝る社長までクレーンで引く。「手取り 0」「社長決裁 -400」 */
(function(){
var LEN = 600, FIN = 449, STAMP = 465;
var C2 = 48, KITA = 6, SL0 = 62, SL1 = 90, RIP = 98, C3 = 112, SCUP = 132, C6 = 358, C7 = 404;
var HIT = [162, 228, 310], WIND = [146, 202, 268], STOP = [6, 8, 12], SCALE = [1, 1.7, 3.6];
var NAMES = ['基本給', '有給', '賞与'];       // 左から。切るのは右（賞与）から
var DX = -.9, DESK_Y = .8, BX = 2.25;        // 机の中心 x、天板の高さ、止まっている相手の x
var SLAM = 118, POOF = 372, EAT = 378, FLOP = 408, TAGHIT = [479, 484, 489];

function sg(f, a, b){ return f <= a ? 0 : f >= b ? 1 : (f-a)/(b-a); }
function eo(t){ return 1 - (1-t)*(1-t)*(1-t); }
function back(t){ var c = 2.4; t -= 1; return 1 + (c+1)*t*t*t + c*t*t; }   // 行き過ぎて少し戻す
function lerp(a, b, t){ return a + (b-a)*t; }
function yen(n){ return '¥' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

function build(api){
  var T = api.T, st = { all:[] };
  function reg(o){ api.add(o); st.all.push(o); o.visible = false; return o; }
  function basic(col, o){ return new T.MeshBasicMaterial(Object.assign({ color:col, fog:false }, o || {})); }
  function toon(col){ return api.box(.01, .01, .01, col).material; }
  function burst(n, cols, depth){ var g = new T.Group(); g.userData.rays = [];
    for (var i = 0; i < n; i++){ var geo = new T.PlaneGeometry(1, .16); geo.translate(.5, 0, 0); var m = new T.Mesh(geo, basic(cols[i % cols.length], { side:T.DoubleSide, depthTest:!!depth, transparent:true })); m.renderOrder = 20; g.add(m); g.userData.rays.push(m); }
    return reg(g); }

  // カットインの背景：紺の幕と、金と藍の放射線
  st.bg = reg(new T.Mesh(new T.PlaneGeometry(80, 46), basic('#141833')));
  st.rays = reg(new T.Group());
  for (var i = 0; i < 16; i++){ var rg = new T.PlaneGeometry(1, 1); rg.translate(.5, 0, 0); var r = new T.Mesh(rg, basic(i % 2 ? '#ffcf3a' : '#2c3470', { side:T.DoubleSide })); r.rotation.z = i*Math.PI/8; r.scale.set(30, i % 2 ? .16 : .5, 1); st.rays.add(r); }

  // 給与バー：左端の「給与」札と3つの区切り
  st.cap = reg(new T.Group()); st.cap.add(api.box(.4, .34, .05, '#1b2130')); var ct = api.text('給与', .17, '#ffcf3a', '#1b2130'); ct.position.z = .04; st.cap.add(ct);
  st.segs = []; var cols = ['#58c26a', '#e9c23a', '#f08a3c'];
  for (i = 0; i < 3; i++){ var g = new T.Group(); g.add(api.box(.8, .34, .05, '#1b2130')); var fr = api.box(.74, .26, .06, cols[i]); g.add(fr); var tx = api.text(NAMES[i], .16, '#ffffff', '#1b2130'); tx.position.z = .045; g.add(tx); st.segs.push(reg(g)); }

  // 机・社長の札・稟議書
  st.desk = reg(new T.Group());
  var top = api.box(3.3, .08, 1.0, '#9a6a44'); top.position.y = -.04; st.desk.add(top);
  var fp = api.box(3.2, .62, .05, '#6f452b'); fp.position.set(0, -.39, .46); st.desk.add(fp);
  [-1.55, 1.55].forEach(function(x){ var l = api.box(.08, .74, .9, '#6f452b'); l.position.set(x, -.43, 0); st.desk.add(l); });
  var np = api.box(.46, .13, .08, '#c9a227'); np.position.set(-1.3, .07, .4); st.desk.add(np); var nt = api.text('社長', .1, '#1b2130', null); nt.position.set(-1.3, .07, .445); st.desk.add(nt);
  st.paper = reg(new T.Group()); var pp = api.plane(.5, .36, '#ffffff'); st.paper.add(pp); var pt = api.text('稟議書', .07, '#1b2130', null); pt.position.set(-.08, .11, .004); st.paper.add(pt);
  for (i = 0; i < 3; i++){ var ln = api.plane(.36, .012, '#9aa3b5'); ln.position.set(0, .03 - i*.06, .003); st.paper.add(ln); }
  st.mark = new T.Group(); var ring = new T.Mesh(new T.RingGeometry(.075, .092, 24), basic('#e0242e', { side:T.DoubleSide })); st.mark.add(ring); var mt = api.text('決裁', .075, '#e0242e', null); mt.position.z = .002; st.mark.add(mt); st.mark.position.set(.13, -.07, .006); st.mark.rotation.z = .18; st.paper.add(st.mark);

  // 社長椅子
  st.chair = reg(new T.Group()); var bl = '#2a2d3a';
  var pole = new T.Mesh(new T.CylinderGeometry(.03, .03, .5, 8), toon('#9aa3b5')); pole.position.y = .3; st.chair.add(pole);
  var seat = api.box(.56, .09, .56, bl); seat.position.y = .58; st.chair.add(seat); var bk = api.box(.56, .7, .08, bl); bk.position.set(0, .95, -.26); st.chair.add(bk);
  for (i = 0; i < 5; i++){ var lg = api.box(.05, .04, .34, '#9aa3b5'); lg.rotation.y = i*Math.PI*2/5; lg.position.set(Math.sin(i*Math.PI*2/5)*.16, .04, Math.cos(i*Math.PI*2/5)*.16); st.chair.add(lg); }

  // ハサミ：2枚の刃（明るい刃に暗い縁）と赤い持ち手。原点が要
  st.sc = reg(new T.Group()); st.blades = [];
  [1, -1].forEach(function(sn){ var b = new T.Group();
    var dk = new T.Mesh(new T.BoxGeometry(1.0, .15, .02), basic('#1b2130')); dk.position.set(.46, 0, -.012); b.add(dk);
    var bd = new T.Mesh(new T.BoxGeometry(.94, .09, .02), basic('#eef3fb')); bd.position.set(.47, sn*.012, 0); b.add(bd);
    var ed = new T.Mesh(new T.BoxGeometry(.9, .02, .022), basic('#8fa0bd')); ed.position.set(.47, -sn*.03, .002); b.add(ed);
    var shk = new T.Mesh(new T.BoxGeometry(.34, .1, .02), basic('#1b2130')); shk.position.set(-.15, -sn*.03, -.012); shk.rotation.z = sn*.25; b.add(shk);
    var hd = new T.Mesh(new T.TorusGeometry(.14, .045, 8, 18), basic('#e0242e')); hd.position.set(-.44, -sn*.1, 0); b.add(hd);
    var hk = new T.Mesh(new T.TorusGeometry(.14, .066, 8, 18), basic('#1b2130')); hk.position.set(-.44, -sn*.1, -.02); b.add(hk);
    b.position.z = sn*.012; st.sc.add(b); st.blades.push(b); });
  var pin = new T.Mesh(new T.CircleGeometry(.045, 12), basic('#1b2130')); pin.position.z = .03; st.sc.add(pin);

  // 切った線（白と黒の2本）、ヒットの放射
  st.slash = reg(new T.Group()); var s1 = new T.Mesh(new T.PlaneGeometry(.07, 1), basic('#ffffff', { depthTest:false, transparent:true })), s2 = new T.Mesh(new T.PlaneGeometry(.05, 1), basic('#1b2130', { depthTest:false, transparent:true })); s2.position.x = .07; s1.renderOrder = s2.renderOrder = 21; st.slash.add(s1); st.slash.add(s2);
  st.bA = burst(10, ['#ffffff', '#1b2130', '#ffcf3a']);
  st.bB = burst(14, ['#ffffff', '#1b2130', '#ff4a4a', '#ffcf3a'], 1);
  st.bF = burst(8, ['#ffffff', '#ffcf3a'], 1);     // 時間停止で宙に止まったままの火花

  // 止まっている間にたまる請求
  st.tags = ['−賞与', '−有給', '−基本給'].map(function(s){ return reg(api.text(s, .26, '#ff4a4a', '#ffffff')); });

  // 牛丼・湯気がわりの煙・米つぶ
  st.don = reg(new T.Group()); var bowl = new T.Mesh(new T.CylinderGeometry(.21, .12, .17, 18), toon('#2b2224')); bowl.position.y = .085; st.don.add(bowl);
  var rim = new T.Mesh(new T.CylinderGeometry(.215, .215, .03, 18), toon('#c9a227')); rim.position.y = .17; st.don.add(rim);
  st.rice = api.sphere(.185, '#fff7e6'); st.rice.scale.set(1, .5, 1); st.rice.position.y = .18; st.don.add(st.rice);
  st.beef = api.sphere(.15, '#8a5a3a'); st.beef.scale.set(1, .38, 1); st.beef.position.y = .25; st.don.add(st.beef);
  var gin = api.sphere(.04, '#e8434f'); gin.position.set(.04, .31, .03); st.beef.userData.g = gin; st.don.add(gin);
  st.puff = []; for (i = 0; i < 6; i++) st.puff.push(reg(api.sphere(.14, '#ffffff')));
  st.bits = []; for (i = 0; i < 6; i++) st.bits.push(reg(api.sphere(.025, '#fff7e6')));

  // Z、ハンコ、相手に押す大きな決裁印
  st.zs = [.2, .3, .44].map(function(h){ return reg(api.text('Z', h, '#cfe4ff', '#1b2130')); });
  st.hanko = reg(new T.Group()); var hh = new T.Mesh(new T.CylinderGeometry(.045, .055, .26, 12), toon('#b5803c')); hh.position.y = .17; st.hanko.add(hh); var hf = new T.Mesh(new T.CylinderGeometry(.06, .06, .05, 12), toon('#e0242e')); hf.position.y = .025; st.hanko.add(hf);
  st.seal = reg(new T.Group()); var br = new T.Mesh(new T.RingGeometry(.5, .6, 36), basic('#e0242e', { side:T.DoubleSide, transparent:true })); st.seal.add(br);
  var bt = api.text('決裁', .5, '#e0242e', '#ffffff'); bt.position.z = .01; st.seal.add(bt); st.sealParts = [br, bt];
  // 白と黒の幕（暗転・反転）、黒帯
  st.bgK = reg(new T.Mesh(new T.PlaneGeometry(120, 70), basic('#0b0d18')));
  st.bgW = reg(new T.Mesh(new T.PlaneGeometry(120, 70), basic('#ffffff')));
  st.bars = [0, 1].map(function(){ var m = new T.Mesh(new T.PlaneGeometry(1, 1), basic('#000000', { depthTest:false, depthWrite:false, transparent:true })); m.renderOrder = 90; return reg(m); });
  return st;
}

var CV = null;
function greyCv(v){ CV = CV || document.getElementById('cv'); if (CV && CV.style.filter !== v) CV.style.filter = v; }   // 時間停止：3D の絵だけ白黒にする（文字は色のまま）

function drawBurst(g, x, y, z, t, size, seed, api){
  if (t < 0 || t >= 1){ g.visible = false; return; }
  g.visible = true; g.position.set(x, y, z);
  var rs = g.userData.rays, n = rs.length;
  for (var i = 0; i < n; i++){ var m = rs[i], k = .7 + api.hash(seed, i)*.6;
    m.rotation.z = i*Math.PI*2/n + api.hash(seed, i + 40)*.5;
    var r0 = size*(.42 + eo(t)*.7)*k; m.position.set(Math.cos(m.rotation.z)*r0, Math.sin(m.rotation.z)*r0, 0);
    m.scale.set(size*(1 - t)*.75*k + .001, (1 - t*.7)*size*.4, 1); }
}

function draw(api, st, f, A, B, o){
  var PI = Math.PI, i, k, t, E = api.ease;
  for (i = 0; i < st.all.length; i++) st.all[i].visible = false;
  function put(obj, x, y, z){ obj.visible = true; obj.position.set(x, y, z || 0); return obj; }
  function who(F, pose, x, y, dir, z){ api.place(F, x, y, dir, 1, z || 0); api.pose(F, pose); if (F.scythe) F.scythe.visible = false; }
  function who2(F, a, b, kk, x, y, dir, z){ api.place(F, x, y, dir, 1, z || 0); api.pose(F, a, b, kk); if (F.scythe) F.scythe.visible = false; }
  var cam = [0, 1.35, 6.2, 0, 1, 0, 28, 0], shx = 0, shy = 0, back2 = [];
  function C(a, b, kk){ if (!b){ for (var j = 0; j < 8; j++) cam[j] = a[j] || 0; return; } for (j = 0; j < 8; j++) cam[j] = lerp(a[j] || 0, b[j] || 0, kk); }   // カメラ：[位置3, 注視点3, 画角, 傾き]。2つ渡すとその間
  function punch(f0, amt, len){ if (f >= f0 && f < f0 + len) cam[6] *= 1 - amt*(1 - eo(sg(f, f0, f0 + len))); }                                             // インパクトで一瞬寄る
  function quake(f0, len, amp, axis){ if (f < f0 || f >= f0 + len) return; var d = 1 - (f - f0)/len, sgn = ((f - f0) % 2 ? -1 : 1), a = amp*d*d*(.75 + api.hash(f, 7)*.5)*sgn; if (axis === 'v') shy += a; else shx += a; }
  function behind(obj, d, roll){ back2.push([obj, d, roll || 0]); }

  // 色：時間停止（48〜54）で抜け、決裁印の瞬間に戻る。無音の溜めは一段暗く
  var gk = f < C2 ? 0 : f < STAMP ? sg(f, C2, C2 + 6) : 0, dark = f >= C7 && f < STAMP ? .62 : f >= WIND[2] && f < C6 ? 1 : .88;
  greyCv(gk > 0 ? 'grayscale(' + (gk*.95).toFixed(2) + ') brightness(' + lerp(1, dark, gk).toFixed(2) + ') contrast(1.1)' : '');
  if (gk > 0) api.tint('#3a4a8c', .12);

  /* ---- 場面の部品 ---- */
  function segHome(j){ return DX - .24 + j*.8; }
  function cutX(n){ return segHome(2 - n) - .4; }
  function sparks(x){ drawBurst(st.bF, x - .35, 1.25, .3, .34, .45, 3, api); }
  function frozenB(){ who(B, 'hitH', BX, 0, -1); sparks(BX); }
  function barOnWall(tilt){ var bx = BX - .1, by = 2.62;
    put(st.cap, bx - 1.4, by - .5*tilt, -.25); st.cap.rotation.set(0, 0, tilt*.35); st.cap.scale.set(1, 1, 1);
    for (var j = 0; j < 3; j++){ put(st.segs[j], bx - .8 + j*.8, by + (j - .5)*.28*tilt, -.25); st.segs[j].rotation.set(0, 0, tilt*.35); st.segs[j].scale.set(1, 1, 1); } }
  function deskSet(){ put(st.desk, DX, DESK_Y, .35); put(st.paper, DX + 1.2, DESK_Y + .006, .5); st.paper.rotation.set(-PI/2, 0, -.12); st.mark.visible = f >= STAMP; }
  function capOnDesk(sq){ put(st.cap, DX - .84, DESK_Y + .14, .32); st.cap.rotation.set(-.95, 0, 0); st.cap.scale.set(1, sq || 1, 1); }
  function barOnDesk(sq){
    var lean = -.95, y = DESK_Y + .14; capOnDesk(sq);
    for (var j = 0; j < 3; j++){
      var cutI = 2 - j, h = HIT[cutI] + STOP[cutI], g = st.segs[j]; g.scale.set(1, sq, 1);
      if (f < h){ put(g, segHome(j), y, .32); g.rotation.set(lean, 0, 0);
        if (f >= HIT[cutI]){ g.position.x += .03 + api.hash(f, j)*.02; g.rotation.z = -.06; } }      // 止めの間、切れた側がわずかにずれる
      else { var tt = f - h, yy = y + .075*tt - .0042*tt*tt;                                           // 机の手前へ跳ねて床に落ちる
        if (yy <= .03){ put(g, segHome(j) + .5 + cutI*.12, .03, 1.05 + cutI*.16); g.rotation.set(-PI/2, 0, .4 + cutI*.5); }
        else { put(g, segHome(j) + Math.min(tt, 30)*.017, yy, .32 + tt*.03); g.rotation.set(lean - tt*.21, 0, tt*.17); } }
    }
  }
  function tags(){ for (var j = 0; j < 3; j++) if (f >= HIT[j]){ var kk = back(sg(f, HIT[j], HIT[j] + 6)); put(st.tags[j], BX + [-.4, .35, -.05][j], 2.05 + j*.36, .2); st.tags[j].scale.setScalar(kk); st.tags[j].rotation.z = [.12, -.1, .06][j]; } }
  function pay(){ var p = 300000; for (var j = 0; j < 3; j++) p -= 100000*sg(f, HIT[j], HIT[j] + 14); api.ui('k_pay', '手取り ' + yen(p), 'mid', 80, 19, { color: p < 1 ? '#ff4a4a' : '#ffffff' }); }
  function scissors(x, y, z, S, open, tilt){ put(st.sc, x, y, z); st.sc.scale.setScalar(S); st.sc.rotation.set(0, 0, -PI/2 + (tilt || 0)); st.blades[0].rotation.z = open/2; st.blades[1].rotation.z = -open/2; }
  function donAt(x, z, left, bob){ put(st.don, x, DESK_Y + (bob || 0), z); st.don.scale.setScalar(1); st.don.rotation.z = 0; var L2 = left + .001; st.rice.scale.set(L2, .5*L2, L2); st.beef.scale.set(L2, .38*L2, L2); st.beef.userData.g.visible = left > .6; }
  function zzz(x, y){ for (var j = 0; j < 3; j++){ var tz = (f + j*14) % 42; put(st.zs[j], x - j*.22 - tz*.004, y + j*.36 + tz*.006, .5); st.zs[j].scale.setScalar(.8 + Math.sin(tz*.15)*.2); st.zs[j].rotation.z = .2; } }

  /* ===== 1：0〜48　カットイン「キタコレ‼️」。あおりからクレーンで上がりながら寄る ===== */
  if (f < C2){
    B.obj.visible = false;
    if (f < KITA){ k = sg(f, 0, KITA - 1); who(A, 'kitaW', DX, 0, 1); A.obj.rotation.y = .42; A.obj.scale.set(1 + k*.1, 1 - k*.12, 1); A.obj.position.x += (api.hash(f, 1) - .5)*.03*k; }   // ぐっと沈んで震える
    else { k = sg(f, KITA, KITA + 6); who(A, 'kitaH', DX, 0, 1); A.obj.rotation.y = .42; A.obj.scale.set(1.1 - back(k)*.1, .84 + back(k)*.16, 1); }                                   // 伸び上がって戻る
    C([DX + 1.0, .3, 3.9, DX + .05, 1.45, 0, 40, .06], [DX + .45, .85, 2.9, DX + .05, 1.62, 0, 34, .02], eo(sg(f, 0, C2)));
    punch(KITA, .22, 8); quake(KITA, 10, .07, 'v');
    behind(st.bg, 1.4); behind(st.rays, 1.3, f*.012); st.rays.scale.setScalar(.6);
    if (f >= KITA) api.ui('k_kita', 'キタコレ‼️', 'big', 50, 30, { rot:-5, scale:1.9 - back(sg(f, KITA, KITA + 7))*.6 });
    if (api.cross(1)) api.sfx('cutin');
    if (api.cross(KITA)){ api.sfx('chime'); api.hit('hv'); api.flash(2); }
  }
  /* ===== 2：48〜112　時間停止。相手を回り込みながら引くと椅子が滑って来て、バーをベリッ ===== */
  else if (f < C3){
    var arrived = f >= SL1, got = f >= RIP, cx = lerp(-3.6, BX - .75, E(sg(f, SL0, SL1))), rot = lerp(.5, PI*2, E(sg(f, SL0 + 6, SL1)));
    frozenB(); barOnWall(got ? back(sg(f, RIP, RIP + 6)) : 0);
    if (f >= SL0){
      put(st.chair, cx, 0, -.05); st.chair.rotation.y = rot;
      if (!arrived){ who(A, 'hipdrop', cx, .6, 1, .05); A.obj.rotation.y = rot; }
      else { who(A, got ? 'chairW' : 'orderW', cx, .63, 1, .05); if (!got){ k = sg(f, SL1, SL1 + 3); A.obj.scale.set(1, .8 + back(k)*.2, 1); } }
    } else A.obj.visible = false;
    if (f < SL1) C([0, .75, 2.6, BX - .1, 1.15, 0, 34, .04], [-.6, .6, 3.6, BX - .7, 1.1, 0, 38, 0], E(sg(f, C2, SL1)));
    else C([-.6, .6, 3.6, BX - .7, 1.1, 0, 38, 0], [BX - 1.3, 1.0, 3.0, BX - .55, 2.0, 0, 40, -.04], E(sg(f, SL1, C3 - 4)));      // バーへ見上げていく
    punch(RIP, .15, 6); quake(RIP, 6, .05, 'v');
    if (f < C2 + 44) api.ui('k_stop', '— 時間停止 —', 'mid', 50, 22, { color:'#dfe6f2', scale:1.5 - eo(sg(f, C2, C2 + 8))*.5 });
    if (api.cross(C2)){ api.sfx('blackout'); api.flash(1); }
    if (api.cross(SL0 + 1)) api.sfx('slip');
    if (api.cross(SL0 + 14)) api.sfx('harisen_whiff');
    if (api.cross(SL1 - 1)) api.sfx('step');
    if (api.cross(RIP)){ api.sfx('harisen_whiff'); api.hit('lt'); }
  }
  /* ===== 3〜5：112〜358　机にドン → チョキ×3（1 本ごとに 1 カット。カメラは切らずに動かす） ===== */
  else if (f < C6){
    var n = f < WIND[1] ? 0 : f < WIND[2] ? 1 : 2, w = WIND[n], h = HIT[n], sp = STOP[n], S = SCALE[n], cx2 = cutX(n), top = DESK_Y + .14;
    var hitNow = f >= h, inStop = hitNow && f < h + sp, pre = f < SCUP, axx = cx2 - (n === 2 ? .75 : .62);
    deskSet(); frozenB(); tags();
    if (pre){                                                                                         // バーが上から落ちてきて、机にドン
      var hitD = f >= SLAM; who(A, hitD ? 'chairH' : 'chairW', axx, 0, 1, -.3);
      if (!hitD){ k = sg(f, C3, SLAM); var yb = lerp(4.2, DESK_Y + .5, k*k); put(st.cap, DX - .84, yb, .32); st.cap.rotation.set(-PI/2 + .3, 0, 0); st.cap.scale.set(1, 1, 1); for (i = 0; i < 3; i++){ put(st.segs[i], segHome(i), yb, .32); st.segs[i].rotation.set(-PI/2 + .3, 0, 0); st.segs[i].scale.set(1, 1, 1); } }
      else barOnDesk(.55 + back(sg(f, SLAM, SLAM + 6))*.45);
    } else {
      barOnDesk(1);
      // 社長：構えは 1F 目で腕を上げ切り、溜めるほど震える。切る瞬間は振り下ろした形
      who(A, hitNow ? (n === 2 ? 'chairH' : 'orderH') : (n === 2 ? 'chairW' : 'orderW'), axx, 0, 1, -.3);
      if (!hitNow){ k = sg(f, w, h); A.obj.position.x += (api.hash(f, 2) - .5)*.024*(1 + k*2*n); A.obj.scale.set(1, 1 + k*.05, 1); }
      else if (inStop) A.obj.position.x += (f % 2) ? .012 : -.012;                                    // 与えた側は小さく
      // ハサミ：（1 本目だけ）チャキチャキと出てくる → 開いて溜め、1F で閉じる。閉じたあとは少し行き過ぎて戻す
      var open, sy, sx = cx2, sS = S;
      if (f < w){ k = eo(sg(f, SCUP, SCUP + 7)); open = .15 + Math.abs(Math.sin((f - SCUP)*PI/5))*.7; sy = lerp(top + .15, top + S*.62, k); sx = lerp(axx + .25, cx2, k); sS = S*lerp(.45, 1, k); }
      else if (!hitNow){ k = sg(f, w, w + 4); var tr = sg(f, w + 4, h); open = back(k)*(1.0 + n*.12) + Math.sin(f*1.7)*.03*tr; sy = top + S*(.62 + back(k)*.2) + (api.hash(f, 5) - .5)*.04*tr*S; sx += (api.hash(f, 6) - .5)*.024*S; }
      else { k = sg(f, h, h + 5); open = .02; sy = top + S*(.3 - (1 - back(k))*.06); }
      scissors(sx, sy, .34, sS, open, hitNow ? 0 : .12);
      if (hitNow && f < h + sp + 6){ k = sg(f, h, h + sp + 6); put(st.slash, cx2, n === 2 ? 2.2 : top, .7); st.slash.rotation.z = -.12; st.slash.scale.set(1 + n*.8, n === 2 ? 9 : (.5 + n*.5)*(1.4 - k*.5), 1); st.slash.children[0].material.opacity = st.slash.children[1].material.opacity = 1 - k*k; }
      drawBurst(st.bA, cx2, top + .05, .75, hitNow ? sg(f, h, h + sp + 8) : -1, .6 + n*.5, n + 10, api);
    }
    // カメラ：1 本につき 1 つの動き。切る瞬間は画角だけ詰める
    if (n === 0){                                                                                     // 机を見おろす高さから、バーの高さまで下りながら寄る
      if (!hitNow) C([DX + .5, 3.6, 3.6, DX + .1, .9, .3, 34, 0], [-1.1, 1.6, 2.7, -.2, 1.2, .2, 34, 0], E(sg(f, C3, h)));
      else C([-1.1, 1.6, 2.7, -.2, 1.2, .2, 34, 0], [-1.2, 1.55, 2.5, -.2, 1.16, .2, 34, 0], sg(f, h, WIND[1]));
      punch(SLAM, .2, 6); quake(SLAM, 7, .1, 'v');
    } else if (n === 1){                                                                              // 開いた刃ごしに社長を見上げて、ゆっくり回り込む
      C([cx2 - .6, .95, 2.7, cx2 - .3, 1.6, 0, 40, .04], [cx2 - 1.5, 1.1, 2.5, cx2 - .35, 1.45, 0, 40, .06], E(sg(f, w, WIND[2])));
    } else {                                                                                          // 暗転してスポット。巨大ハサミを下から上へクレーン、切ったらそのまま正面で受ける
      if (!hitNow) C([cx2 + 1.6, .75, 5.3, cx2 + .5, 1.1, 0, 42, .05], [cx2 + .9, 1.6, 4.9, cx2 + .6, 2.05, 0, 46, 0], E(sg(f, w, h - 4)));
      else C([cx2 + .9, 1.6, 4.9, cx2 + .6, 2.05, 0, 46, 0], [cx2 + .9, 1.6, 4.6, cx2 + .6, 2.0, 0, 46, 0], sg(f, h, C6));
      behind(hitNow && ((f - h) >> 1) % 2 === 0 && f < h + 8 ? st.bgW : st.bgK, 3);                    // 切った瞬間は白黒の反転
    }
    punch(h, .12 + n*.08, sp + 2); quake(h, 6 + n*3, .05 + n*.04, 'v'); if (n === 2) quake(h + 9, 10, .08, 'h');
    // 文字：同時に 2 つまで
    if (pre && f >= SLAM) api.ui('k_don', 'ドン', 'cue', 30, 34, { rot:-8, scale:1.8 - back(sg(f, SLAM, SLAM + 5))*.7 });
    else if (n === 0 && f >= SLAM && f < SLAM + 40) api.ui('k_don', 'ドン', 'cue', 30, 34, { rot:-8, scale:1.1 });
    if (n === 0 && f >= SLAM + 4 && !hitNow) api.ui('k_maa', 'まあいっか〜', 'line', 68, 36, { scale:1.2 });
    if (n === 2 && f >= w + 2 && !hitNow) api.ui('k_sai', 'さいごは、基本給', 'mid', 50, 78, { color:'#ffffff' });
    if (hitNow && f < h + 40) api.ui('k_cut', NAMES[2 - n] + ' カット', n === 2 ? 'big' : 'cue', n === 1 ? 62 : 50, 30, { color:'#ff4a4a', rot:(n - 1)*6, scale:(1.9 - back(sg(f, h, h + 6))*.7)*(n === 2 ? 1.3 : 1) });
    if (n > 0 || hitNow) pay();
    // 音
    if (api.cross(SLAM)){ api.sfx('step_heavy'); api.hit('md'); }
    if (api.cross(SCUP + 2) || api.cross(SCUP + 7) || api.cross(SCUP + 12)) api.sfx('cursor');
    if (api.cross(w + 1)) api.sfx(n === 2 ? 'harisen_swing' : 'cursor');
    if (n === 2 && api.cross(w + 2)) api.sfx('blackout');
    if (api.cross(h)){ api.sfx('sword_clang'); api.hit(n === 0 ? 'md' : 'blade'); if (n === 2) api.hit('hv'); api.flash(n + 1); }
    if (n === 1 && api.cross(h + sp)) api.sfx('harisen_whiff');
  }
  /* ===== 6：358〜404　切れ端を扇に「すぎ家いこ」→ 牛丼。机へ寄っていく ===== */
  else if (f < C7){
    deskSet(); capOnDesk(); frozenB();
    var has = f >= POOF, munch = f >= EAT, left = 1 - sg(f, EAT, C7 - 2);
    who(A, munch ? (((f - EAT)/6 | 0) % 2 ? 'kitaW' : 'sleepW') : has ? 'kitaW' : 'orderW', DX - .1, 0, 1, -.3);
    if (!has) for (i = 0; i < 3; i++){ k = back(sg(f, C6 + i, C6 + 5 + i)); put(st.segs[i], DX + .25 + (i - 1)*.2*k, 1.95 + k*.2 - Math.abs(i - 1)*.08, .1); st.segs[i].rotation.set(0, 0, -(i - 1)*.5*k); st.segs[i].scale.setScalar(.55); }
    else {
      donAt(DX + .22, .25, left, munch && (f - EAT) % 6 < 2 ? .03 : 0); k = back(sg(f, POOF, POOF + 5)) + .001; st.don.scale.set(k, k, k);
      for (i = 0; i < 6; i++){ t = (f - POOF - i*.5)/9; if (t >= 0 && t < 1){ var a = i*PI/3; put(st.puff[i], DX + .22 + Math.cos(a)*t*.5, DESK_Y + .2 + Math.sin(a)*t*.4, .3); st.puff[i].scale.setScalar((1 - t)*1.3 + .01); } }
      if (munch) for (i = 0; i < 6; i++){ t = ((f - EAT + i*5) % 15)/15; put(st.bits[i], DX + .22 + (api.hash(i, 9) - .5)*t*.9, DESK_Y + .35 + t*.5 - t*t*.6, .3 + api.hash(i, 4)*.2); }
    }
    C([DX + 1.0, 1.55, 3.0, DX + .15, 1.5, 0, 34, 0], [DX + .7, 1.25, 2.0, DX + .15, 1.1, .1, 32, 0], E(sg(f, C6, C7)));
    if (f >= C6 + 2 && f < C6 + 42) api.ui('k_sugi', 'すぎ家いこ', 'line', 34, 34, { scale:1.3 });
    if (api.cross(C6 + 1)) api.sfx('confirm');
    if (api.cross(POOF)) api.sfx('bounce');
    for (i = 0; i < 4; i++) if (api.cross(EAT + i*6 + 1)) api.sfx('step');
  }
  /* ===== 7：404〜449　机に飛び乗って寝る「おやすぅー」。無音のまま、上へ後ろへ引いていく（溜め） ===== */
  else if (f < FIN){
    deskSet(); capOnDesk(); frozenB(); for (i = 0; i < 3; i++){ put(st.tags[i], BX + [-.4, .35, -.05][i], 2.05 + i*.36, .2); st.tags[i].scale.setScalar(1); st.tags[i].rotation.z = [.12, -.1, .06][i]; }
    if (f < FLOP){ k = sg(f, C7, FLOP); who(A, 'air', DX - .2, .3 + k*1.1, 1, .1); }                         // 飛び乗る
    else { who(A, 'sleep', DX - .35, DESK_Y, 1, .3); k = sg(f, FLOP, FLOP + 8); A.obj.scale.set(1 + (1 - back(k))*.25, 1, 1); }
    donAt(DX + 1.05 + sg(f, FLOP, FLOP + 6)*.25, .2, 0, f >= FLOP && f < FLOP + 6 ? Math.sin(sg(f, FLOP, FLOP + 6)*PI)*.12 : 0);
    if (f >= FLOP + 8) for (i = 0; i < 3; i++){ var z0 = FLOP + 8 + i*8; if (f >= z0){ t = (f - z0) % 60; put(st.zs[i], DX - .9 - i*.22 - t*.004, DESK_Y + .75 + i*.36 + t*.006, .5); st.zs[i].scale.setScalar(back(sg(f, z0, z0 + 6))); st.zs[i].rotation.z = .15 + Math.sin(t*.12)*.1; } }
    C([DX + .5, 1.45, 4.2, DX + .1, 1.15, .2, 30, 0], [.5, 2.8, 6.6, .3, 1.2, 0, 29, 0], E(sg(f, C7, FIN)));
    quake(FLOP, 8, .06, 'v');
    if (f >= FLOP && f < FLOP + 40) api.ui('k_oyasu', 'おやすぅー', 'line', 40, 34, { scale:1.3 });
    if (api.cross(C7)) api.sfx('harisen_whiff');
    if (api.cross(FLOP)) api.sfx('step_heavy');
  }
  /* ===== 8〜10：決め（短縮版・飛ばしはここから） ===== */
  else {
    var post = f - STAMP, hs = post - 10, bx = BX;       // post：決裁印からのフレーム、hs：相手のカットに入ってからのフレーム
    deskSet(); capOnDesk(); donAt(DX + 1.3, .2, 0, 0);
    who(A, 'sleep', DX - .35, DESK_Y, 1, .3);
    if (post >= 0 && post < 4) A.obj.position.x += (f % 2) ? .015 : -.015;
    if (f < STAMP || post >= 70) zzz(DX - .9, DESK_Y + .75);
    // ハンコ：ゆっくり上がって震え、1F で落ちる
    var hx = DX + 1.33;
    if (f < STAMP){ k = eo(sg(f, FIN, FIN + 10)); put(st.hanko, hx + (api.hash(f, 8) - .5)*.02*sg(f, FIN + 6, STAMP), DESK_Y + .1 + k*.5 + (api.hash(f, 3) - .5)*.03*sg(f, FIN + 6, STAMP), .43); st.hanko.rotation.z = .12; st.hanko.scale.setScalar(1.6); }
    else { k = sg(f, STAMP, STAMP + 5); put(st.hanko, hx, DESK_Y + .006, .43); st.hanko.rotation.z = 0; st.hanko.scale.set(1.6*(1 + (1 - back(k))*.3), 1.6*(.7 + back(k)*.3), 1.6); }
    // 相手：止まっていた分がまとめて来る。受けた側は大きく震える（見た目だけ）。そのあとゆっくり崩れる
    if (hs < 20){ who(B, 'hitH', bx, 0, -1);
      if (hs >= 0){ var amp = .16*(1 - hs/20)*(1 - hs/20) + .03; B.obj.position.x += (f % 2 ? amp : -amp); B.obj.rotation.z = (f % 2 ? .05 : -.07)*(1 - hs/26); } else sparks(bx); }
    else if (hs < 34) who2(B, 'hitH', 'hitL', E(sg(hs, 20, 32)), bx - .05, 0, -1);
    else if (hs < 44) who2(B, 'hitL', 'getup', E(sg(hs, 34, 44)), bx - .1, 0, -1);
    else { who(B, 'down', bx - .2, 0, -1); k = sg(hs, 44, 52); B.obj.position.y = Math.abs(Math.sin(k*PI))*.14*(1 - k); }
    for (i = 0; i < 3; i++){
      var thh = TAGHIT[i], tg = st.tags[i], hx0 = bx + [-.4, .35, -.05][i], hy0 = 2.05 + i*.36;
      if (f < thh - 2){ put(tg, hx0, hy0, .2); tg.scale.setScalar(1); tg.rotation.z = [.12, -.1, .06][i]; }
      else if (f < thh + 16){ k = sg(f, thh - 2, thh); put(tg, lerp(hx0, bx + [.62, .7, .58][i], k), lerp(hy0, [1.62, 1.2, .78][i], k), .2); tg.scale.setScalar(.72 + (f >= thh ? (1 - sg(f, thh, thh + 6))*.6 : .28)); tg.rotation.z = [-.22, .12, -.1][i]; }
    }
    if (f >= TAGHIT[0]) drawBurst(st.bB, bx, 1.1, -.3, sg(f, TAGHIT[0], TAGHIT[0] + 28), f >= TAGHIT[2] ? 2.2 : 1.7, 21, api);
    if (hs >= 6 && hs < 56){ k = sg(hs, 6, 10); put(st.seal, bx - .42, 1.5, -.45); st.seal.scale.setScalar(3.2 - eo(k)*1.5); st.seal.rotation.z = -.2; var op = 1 - sg(hs, 34, 56); st.sealParts[0].material.opacity = op; st.sealParts[1].material.opacity = op; }
    // カメラ：8 手もとのハンコ（奥に寝顔）→ 9 相手へゆっくり寄る → 10 足もとからクレーンで引く
    if (post < 10){ C([hx + .75, 1.22, 2.0, hx - .25, 1.12, .4, 34, .04], [hx + .6, 1.2, 1.7, hx - .2, 1.2, .4, 32, .06], E(sg(f, FIN, STAMP + 10))); punch(STAMP, .28, 6); }
    else if (post < 70){ C([bx - 1.4, .7, 4.2, bx - .05, 1.3, 0, 36, .04], [bx - 1.6, .75, 3.9, bx - .2, .75, 0, 32, 0], E(sg(post, 10, 70))); for (i = 0; i < 3; i++) punch(TAGHIT[i], .1, 4); }
    else { k = eo(sg(post, 70, 132)); C([bx + .5, .22, 2.4, bx - .3, .25, 0, 34, .06], [.45, 2.1, 7.9, .35, 1.0, 0, 28, 0], k); }
    quake(STAMP, 10, .16, 'v'); quake(STAMP + 10, 12, .12, 'h'); quake(STAMP + 54, 8, .06, 'v');
    // 文字（KO のときに core が出す「K.O.」のため、中央 38% はあけておく）
    if (post >= 0 && post < 40) api.ui('k_kessai', '決裁', 'big', 24, 68, { color:'#e0242e', rot:-10, scale:2.4 - back(sg(post, 0, 5))*.8 });
    if (hs >= 20 && hs < 60) api.ui('k_gaku', 'ガクッ', 'cue', 72, 28 + sg(hs, 20, 40)*8, { rot:10, scale:1.3 });
    if (post >= 74) api.ui('k_zero', '手取り 0', 'big', 50, 22, { color:'#ff4a4a', rot:-4, scale:2.2 - back(sg(post, 74, 81))*.8 });
    if (post >= 88) api.ui('k_name', (o && o.name || '社長決裁') + ' -' + (o && o.dmg || 400), 'cue', 50, 78, { scale:1.8 - back(sg(post, 88, 95))*.6 });
    // 音。ハンコは強いアタック、あとは短く
    if (api.cross(FIN + 1)) api.sfx('harisen_swing');
    if (api.cross(STAMP)){ api.sfx('tarai'); api.hit('hv'); api.flash(4); }
    for (i = 0; i < 3; i++) if (api.cross(TAGHIT[i])){ api.hit(i === 2 ? 'hv' : 'md'); api.sfx(i === 2 ? 'explosion' : 'sword_clang'); }
    if (api.cross(STAMP + 31)) api.sfx('slip');
    if (api.cross(STAMP + 54)) api.sfx('step_heavy');
    if (api.cross(STAMP + 74)) api.sfx('stars');
    if (api.cross(STAMP + 88)) api.sfx('chime');
  }

  // カメラを決めてから、カメラ基準の物（幕・黒帯）を置く
  var px = cam[0] + shx, py = cam[1] + shy, pz = cam[2], vx = cam[3] - cam[0], vy = cam[4] - cam[1], vz = cam[5] - cam[2], L = Math.sqrt(vx*vx + vy*vy + vz*vz) || 1;
  api.cam(px, py, pz, cam[3] + shx, cam[4] + shy, cam[5], cam[6], cam[7]);
  for (i = 0; i < back2.length; i++){ var q = back2[i], d = L + q[1]; q[0].visible = true; q[0].position.set(px + vx/L*d, py + vy/L*d, pz + vz/L*d); api.face(q[0]); q[0].rotateZ(q[2]); }
  var hh = Math.tan(cam[6]*PI/360)*1, ww = hh*16/9, barK = eo(sg(f, 0, 5))*.11;      // 黒帯：上下 11%。頭の 5F で入る
  for (i = 0; i < 2; i++){ var bar = st.bars[i]; bar.visible = true; bar.position.set(px + vx/L, py + vy/L, pz + vz/L); api.face(bar); bar.translateY((i ? -1 : 1)*hh*(1 - barK)); bar.scale.set(ww*2.4, hh*barK*2, 1); }
}

function clear(api, st){ for (var i = 0; i < st.all.length; i++) st.all[i].visible = false; greyCv(''); }

(window.FIGHT_CINE = window.FIGHT_CINE || {}).kunchi = {
  name: '社長決裁', len: LEN, shortLen: 40 + LEN - FIN, finishF: FIN,
  build: build, draw: draw, clear: clear
};
})();
