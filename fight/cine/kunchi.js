/* くんち「社長決裁」— 3本技の演出（SUPER-CONTRACT.md の形で登録する）。黒帯つき、23 カット、9 秒
   カット割り（60fps。どのカットもカメラが動く）
    1   0〜 10  眼鏡の超アップ。しゃがんで溜め、寄る
    2  10〜 40  「キタコレ‼️」あおりで両手を突き上げ、クレーンで上がりながら寄る
    3  40〜 58  色が抜けて時間停止。固まった相手のまわりを回り込む
    4  58〜 84  社長椅子で滑って来る。床すれすれの並走、途中で1回転
    5  84〜 96  相手の頭上の「給与」バーを椅子の上からベリッ。下から上へクレーン
    6  96〜108  机の真上から。バーが手前から落ちてきてドン
    7 108〜122  机ごしの顔アップ。ハサミがチャキチャキと上がってくる
    8 122〜150  チョキ1の構え：机の端からバーをなめる縦の構図、寄る
    9 150〜164  チョキ1：真上の寄り。止め 6F「賞与 カット」
   10 164〜196  チョキ2の構え：開いた刃ごしに社長を見上げる、回り込む
   11 196〜212  チョキ2：真横の超アップ。止め 8F、切れ端を追って床へ振る
   12 212〜246  チョキ3の構え：暗転してスポット。巨大ハサミを下から上へクレーン
   13 246〜258  チョキ3：正面。白黒が反転する止め 12F、画面を縦に割る白い線
   14 258〜276  床の切れ端から、請求のたまった相手へ振り上げる
   15 276〜282  切れ端を扇に持つ「すぎ家いこ」
   16 282〜312  牛丼。寄り → 真横 → 真上の3つを 10F ずつで切り替える
   17 312〜336  机に飛び乗って寝る「おやすぅー」
   18 336〜384  無音。寝ている社長から上へ後ろへ引いていく（溜め）
   19 384〜398  決めの構え：寝たままの手もとでハンコがゆっくり上がる（短縮版・飛ばしはここから）
   20 398〜404  決裁印ドン。真上の寄り。色が戻る
   21 404〜418  相手へ3回のジャンプカットで寄る。「−賞与 −有給 −基本給」がまとめて刺さる（止めは 398 から 20F）
   22 418〜450  ガクッ。スローで崩れる横の移動
   23 450〜540  倒れた相手の足もとから、机で寝る社長までクレーンで引く。「手取り 0」「社長決裁 -400」 */
(function(){
var LEN = 540, FIN = 384, STAMP = 398;
var HIT = [150, 196, 246], WIND = [122, 164, 212], STOP = [6, 8, 12], SCALE = [1, 1.7, 3.6];
var NAMES = ['基本給', '有給', '賞与'];       // 左から。切るのは右（賞与）から
var DX = -.9, DESK_Y = .8, BX = 2.25;        // 机の中心 x、天板の高さ、止まっている相手の x
var SLAM = 101, POOF = 282, EAT = 286, FLOP = 314, TAGHIT = [404, 408, 412];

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

  // 色：40〜46 で抜け、決裁印の瞬間に戻る。無音の溜めは一段暗く
  var gk = f < 40 ? 0 : f < STAMP ? sg(f, 40, 46) : 0, dark = f >= 336 && f < STAMP ? .62 : f >= 212 && f < 258 ? 1 : .88;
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

  /* ===== 1：0〜10　眼鏡の超アップ ===== */
  if (f < 10){
    B.obj.visible = false; k = sg(f, 0, 9);
    who(A, 'kitaW', DX, 0, 1); A.obj.rotation.y = .3; A.obj.scale.set(1 + k*.1, 1 - k*.12, 1); A.obj.position.x += (api.hash(f, 1) - .5)*.03*k;   // ぐっと沈んで震える
    C([DX + .3, 1.14, 1.75, DX + .02, 1.1, 0, 24, -.06], [DX + .22, 1.1, 1.3, DX + .02, 1.08, 0, 24, -.1], E(k));
    behind(st.bg, 1.4); behind(st.rays, 1.3, f*.02); st.rays.scale.setScalar(.3 + f*.03);
    api.ui('k_tame', '……', 'mid', 50, 30);
    if (api.cross(1)) api.sfx('cutin');
  }
  /* ===== 2：10〜40　キタコレ‼️ ===== */
  else if (f < 40){
    B.obj.visible = false; k = sg(f, 10, 16);
    who(A, 'kitaH', DX, 0, 1); A.obj.rotation.y = .42; A.obj.scale.set(1.1 - back(k)*.1, .84 + back(k)*.16, 1);          // 伸び上がって戻る
    C([DX + 1.0, .3, 3.9, DX + .05, 1.45, 0, 40, .12], [DX + .45, .85, 2.9, DX + .05, 1.62, 0, 34, .04], eo(sg(f, 10, 40)));
    punch(10, .22, 8); quake(10, 10, .07, 'v');
    behind(st.bg, 1.4); behind(st.rays, 1.3, f*.03);
    api.ui('k_kita', 'キタコレ‼️', 'big', 50, 30, { rot:-5, scale:1.9 - back(sg(f, 10, 17))*.6 });
    if (api.cross(10)){ api.sfx('chime'); api.hit('hv'); api.flash(2); }
  }
  /* ===== 3：40〜58　時間停止。相手のまわりを回り込む ===== */
  else if (f < 58){
    k = sg(f, 40, 58); frozenB(); barOnWall(0); A.obj.visible = false;
    var th = lerp(-.75, .1, E(k)), R = lerp(3.4, 2.7, k);
    C([BX + Math.sin(th)*R, .75, Math.cos(th)*R, BX, 1.2, 0, 32, lerp(.14, .04, k)]);
    api.ui('k_stop', '— 時間停止 —', 'mid', 50, 22, { color:'#dfe6f2', scale:1.5 - eo(sg(f, 40, 48))*.5 });
    if (api.cross(40)){ api.sfx('blackout'); api.flash(1); }
  }
  /* ===== 4：58〜84　椅子で滑って来る ===== */
  else if (f < 84){
    k = sg(f, 58, 84); var e = E(k), cx = lerp(-3.6, BX - .75, e), spin = E(sg(k, .25, .8))*PI*2;
    frozenB(); barOnWall(0);
    put(st.chair, cx, 0, -.05); st.chair.rotation.y = .5 + spin;
    who(A, 'hipdrop', cx, .6, 1, .05); A.obj.rotation.y = .5 + spin;
    C([cx + 1.1, .22, 2.7, cx + .1, .8, 0, 42, -.08], [cx + .7, .3, 2.5, cx + .2, .85, 0, 40, .05], k);
    if (api.cross(59)) api.sfx('slip');
    if (api.cross(72)) api.sfx('harisen_whiff');
    if (api.cross(83)) api.sfx('step');
  }
  /* ===== 5：84〜96　バーをベリッ ===== */
  else if (f < 96){
    var got = f >= 90; frozenB();
    put(st.chair, BX - .75, 0, 0); st.chair.rotation.y = 0;
    who(A, got ? 'chairW' : 'orderW', BX - .75, .63, 1);
    if (!got){ k = sg(f, 84, 87); A.obj.scale.set(1, .8 + back(k)*.2, 1); }
    barOnWall(got ? back(sg(f, 90, 95)) : 0);
    C([BX - 1.7, .2, 3.0, BX - .6, 1.6, 0, 44, -.1], [BX - 1.2, 1.2, 2.6, BX - .5, 2.45, -.1, 34, -.16], eo(sg(f, 84, 96)));
    punch(90, .15, 6); quake(90, 6, .05, 'v');
    if (got) api.ui('k_beri', 'ベリッ', 'cue', 64, 30, { rot:8, scale:1.6 - back(sg(f, 90, 95))*.6 });
    if (api.cross(90)){ api.sfx('harisen_whiff'); api.hit('lt'); }
  }
  /* ===== 6：96〜108　真上から。机にドン ===== */
  else if (f < 108){
    deskSet(); var hitD = f >= SLAM;
    who(A, hitD ? 'chairH' : 'chairW', DX - .3, 0, 1, -.35);
    if (!hitD){ k = sg(f, 96, SLAM); var yb = lerp(4.2, DESK_Y + .5, k*k); put(st.cap, DX - .84, yb, .32); st.cap.rotation.set(-PI/2 + .3, 0, 0); st.cap.scale.set(1, 1, 1); for (i = 0; i < 3; i++){ put(st.segs[i], segHome(i), yb, .32); st.segs[i].rotation.set(-PI/2 + .3, 0, 0); st.segs[i].scale.set(1, 1, 1); } }
    else barOnDesk(.55 + back(sg(f, SLAM, SLAM + 6))*.45);
    C([DX + .1, 5.0, 1.5, DX, .8, .3, 30, .1], [DX + .05, 4.3, 1.2, DX, .8, .3, 30, .06], sg(f, 96, 108));
    punch(SLAM, .2, 6); quake(SLAM, 7, .1, 'v');
    if (hitD) api.ui('k_don', 'ドン', 'cue', 30, 34, { rot:-8, scale:1.8 - back(sg(f, SLAM, SLAM + 5))*.7 });
    if (api.cross(SLAM)){ api.sfx('step_heavy'); api.hit('md'); }
  }
  /* ===== 7：108〜122　顔のアップ。ハサミがチャキチャキ ===== */
  else if (f < 122){
    deskSet(); barOnDesk(1); k = sg(f, 108, 122);
    who(A, 'orderW', DX - .1, 0, 1, -.3); A.obj.rotation.y = .5;
    var snap = Math.abs(Math.sin((f - 108)*PI/5));
    scissors(DX + .5, lerp(.7, 1.72, eo(sg(f, 108, 114))), .25, .62, .15 + snap*.85, .5);
    C([DX + .35, 1.15, 1.9, DX + .1, 1.6, -.1, 32, .1], [DX + .3, 1.3, 1.55, DX + .08, 1.68, -.1, 30, .16], E(k));
    api.ui('k_chaki', 'チャキ', 'cue', 66, 40 - ((f - 108)/5 | 0)*3, { rot:10, color:'#dfe6f2', scale:.8 + ((f - 108) % 5 < 2 ? .25 : 0) });
    pay();
    if (api.cross(110) || api.cross(115) || api.cross(120)) api.sfx('cursor');
  }
  /* ===== 8〜13：チョキ×3 ===== */
  else if (f < 258){
    var n = f < WIND[1] ? 0 : f < WIND[2] ? 1 : 2, w = WIND[n], h = HIT[n], sp = STOP[n], S = SCALE[n], cx2 = cutX(n), top = DESK_Y + .14;
    var hitNow = f >= h, inStop = hitNow && f < h + sp;
    deskSet(); barOnDesk(1); frozenB(); tags();
    // 社長：構えは 1F 目で腕を上げ切り、溜めるほど震える。切る瞬間は振り下ろした形
    who(A, hitNow ? (n === 2 ? 'chairH' : 'orderH') : (n === 2 ? 'chairW' : 'orderW'), cx2 - (n === 2 ? .75 : .62), 0, 1, -.3);
    if (!hitNow){ k = sg(f, w, h); A.obj.position.x += (api.hash(f, 2) - .5)*.024*(1 + k*2*n); A.obj.scale.set(1, 1 + k*.05, 1); }
    else if (inStop) A.obj.position.x += (f % 2) ? .012 : -.012;                                                               // 与えた側は小さく
    // ハサミ：開いて溜め、1F で閉じる。閉じたあとは少し行き過ぎて戻す
    var open, sy;
    if (!hitNow){ k = sg(f, w, w + 4); var tr = sg(f, w + 4, h); open = back(k)*(1.0 + n*.12) + Math.sin(f*1.7)*.03*tr; sy = top + S*(.62 + back(k)*.2) + (api.hash(f, 5) - .5)*.04*tr*S; }
    else { k = sg(f, h, h + 5); open = .02; sy = top + S*(.3 - (1 - back(k))*.06); }
    scissors(cx2 + (hitNow ? 0 : (api.hash(f, 6) - .5)*.024*S), sy, .34, S, open, hitNow ? 0 : .12);
    if (hitNow && f < h + sp + 6){ k = sg(f, h, h + sp + 6); put(st.slash, cx2, n === 2 ? 2.2 : top, .7); st.slash.rotation.z = -.12; st.slash.scale.set(1 + n*.8, n === 2 ? 9 : (.5 + n*.5)*(1.4 - k*.5), 1); st.slash.children[0].material.opacity = st.slash.children[1].material.opacity = 1 - k*k; }
    drawBurst(st.bA, cx2, top + .05, .75, hitNow ? sg(f, h, h + sp + 8) : -1, .6 + n*.5, n + 10, api);
    // カメラ：構えと切る瞬間で毎回アングルを変える
    k = sg(f, w, h);
    if (n === 0){
      if (!hitNow) C([DX + 2.5, 1.2, 1.25, cx2 - .5, 1.2, .25, 32, .06], [DX + 2.0, 1.12, 1.0, cx2 - .5, 1.22, .25, 30, .1], E(k));                 // 机の端からバーをなめる
      else C([cx2 + .1, 3.0, 1.15, cx2, .9, .32, 30, -.12], [cx2 + .1, 2.8, 1.1, cx2, .9, .32, 30, -.1], sg(f, h, 164));                              // 真上の寄り
    } else if (n === 1){
      if (!hitNow) C([cx2 + .5, .98, 2.3, cx2 - .25, 1.85, 0, 38, -.1], [cx2 - .1, .95, 1.9, cx2 - .3, 1.9, 0, 36, -.2], E(k));                      // 刃ごしに見上げて回り込む
      else { var wp = eo(sg(f, h + sp, 212)); C([cx2 - 1.5, 1.05, 1.5, cx2, 1.0, .32, 26, .08], [cx2 - 1.2, .7, 2.2, cx2 + .9, .1, 1.1, 30, .2], wp); }   // 真横の超アップ → 切れ端を追う
    } else {
      if (!hitNow){ C([cx2 + 1.3, .75, 5.2, cx2 + .1, 1.0, 0, 42, .1], [cx2 + .9, 3.5, 4.4, cx2 + .1, 3.3, 0, 42, -.06], E(k)); behind(st.bgK, 3); }   // 暗転。下から上へクレーン
      else { C([cx2 + .2, 1.5, 4.7, cx2, 2.0, 0, 46, -.04]); behind(((f - h) >> 1) % 2 === 0 && f < h + 8 ? st.bgW : st.bgK, 3); }                        // 正面。白黒の反転
    }
    punch(h, .12 + n*.08, sp + 2); quake(h, 6 + n*3, .05 + n*.04, 'v'); if (n === 2) quake(h + 9, 10, .08, 'h');
    if (hitNow && f < h + sp + 16) api.ui('k_cut', NAMES[2 - n] + ' カット', n === 2 ? 'big' : 'cue', n === 1 ? 62 : 50, 30, { color:'#ff4a4a', rot:(n - 1)*6, scale:(1.9 - back(sg(f, h, h + 6))*.7)*(n === 2 ? 1.3 : 1) });
    else if (!hitNow && f > w + 5 && n < 2) api.ui('k_maa', n === 0 ? 'まあいっか〜' : 'それなぁ', 'line', n === 0 ? 30 : 68, 34, { scale:1.2 });
    else if (!hitNow && f > w + 8 && n === 2) api.ui('k_sai', 'さいごは、基本給', 'mid', 50, 22, { color:'#ffffff' });
    pay();
    if (api.cross(w + 1)) api.sfx(n === 2 ? 'harisen_swing' : 'cursor');
    if (n === 2 && api.cross(w + 2)) api.sfx('blackout');
    if (api.cross(h)){ api.sfx('sword_clang'); api.hit(n === 0 ? 'md' : 'blade'); if (n === 2) api.hit('hv'); api.flash(n + 1); }
    if (n === 1 && api.cross(h + sp)) api.sfx('harisen_whiff');
  }
  /* ===== 14：258〜276　床の切れ端から、請求のたまった相手へ ===== */
  else if (f < 276){
    deskSet(); barOnDesk(1); frozenB(); tags();
    who(A, 'orderH', cutX(2) - .75, 0, 1, -.3);
    k = E(sg(f, 262, 275)); C([-.9, .1, 3.3, .3, .12, 1.1, 34, .14], [.1, .35, 3.6, BX - .1, 2.0, 0, 34, -.1], k);
    api.ui('k_pay', '手取り ¥0', 'mid', 80, 19, { color:'#ff4a4a' });
    if (f >= 268) api.ui('k_ato', '請求：あとでまとめて', 'line', 40, 30, { scale:1.2 });
    if (api.cross(262)) api.sfx('harisen_whiff');
  }
  /* ===== 15：276〜282　切れ端を扇に ===== */
  else if (f < POOF){
    deskSet(); capOnDesk();
    who(A, 'orderW', DX - .1, 0, 1, -.3);
    for (i = 0; i < 3; i++){ k = back(sg(f, 276 + i*.5, 280 + i*.5)); put(st.segs[i], DX + .25 + (i - 1)*.2*k, 1.95 + k*.2 - Math.abs(i - 1)*.08, .1); st.segs[i].rotation.set(0, 0, -(i - 1)*.5*k); st.segs[i].scale.setScalar(.55); }
    C([DX + .9, 1.5, 2.6, DX + .2, 1.85, 0, 32, .12], [DX + .75, 1.6, 2.3, DX + .2, 1.9, 0, 32, .08], sg(f, 276, POOF));
    api.ui('k_sugi', 'すぎ家いこ', 'line', 34, 34, { scale:1.3 });
    if (api.cross(277)) api.sfx('confirm');
  }
  /* ===== 16：282〜312　牛丼。3つのアングルで切り替える ===== */
  else if (f < 312){
    deskSet(); capOnDesk();
    var munch = f >= EAT, left = 1 - sg(f, EAT, 310), cutN = f < 292 ? 0 : f < 302 ? 1 : 2;
    who(A, munch ? (((f - EAT)/3 | 0) % 2 ? 'kitaW' : 'sleepW') : 'kitaW', DX - .1, 0, 1, -.25);
    donAt(DX + .22, .25, left, munch && (f - EAT) % 3 === 0 ? .03 : 0); k = back(sg(f, POOF, POOF + 5)); st.don.scale.set(k, k, k);
    for (i = 0; i < 6; i++){ t = (f - POOF - i*.5)/9; if (t >= 0 && t < 1){ var a = i*PI/3; put(st.puff[i], DX + .22 + Math.cos(a)*t*.5, DESK_Y + .2 + Math.sin(a)*t*.4, .3); st.puff[i].scale.setScalar((1 - t)*1.3 + .01); } }
    if (munch) for (i = 0; i < 6; i++){ t = ((f - EAT + i*3) % 9)/9; put(st.bits[i], DX + .22 + (api.hash(i, 9) - .5)*t*.9, DESK_Y + .35 + t*.5 - t*t*.6, .3 + api.hash(i, 4)*.2); }
    k = sg(f, [282, 292, 302][cutN], [292, 302, 312][cutN]);
    if (cutN === 0) C([DX + .75, 1.2, 1.75, DX + .2, 1.0, .2, 30, .08], [DX + .65, 1.2, 1.5, DX + .2, 1.02, .2, 30, .08], k);
    else if (cutN === 1) C([DX - 1.5, 1.25, 1.4, DX + .05, 1.12, .05, 30, -.12], [DX - 1.3, 1.25, 1.2, DX + .05, 1.12, .05, 30, -.12], k);
    else C([DX + .3, 2.7, .95, DX + .22, .9, .25, 28, .2], [DX + .3, 2.3, .9, DX + .22, .9, .25, 28, .35], k);
    if (munch) api.ui('k_gatsu', 'ガツガツ', 'cue', cutN === 1 ? 68 : 32, 32 + ((f/3 | 0) % 2)*2, { rot:((f/3 | 0) % 2 ? 6 : -6) });
    if (api.cross(POOF)) api.sfx('bounce');
    for (i = 0; i < 8; i++) if (api.cross(EAT + i*3 + 1)) api.sfx('step');
    if (api.cross(292) || api.cross(302)) api.sfx('cursor');
  }
  /* ===== 17・18：312〜384　机で寝る → 無音で引く ===== */
  else if (f < FIN){
    deskSet(); capOnDesk(); frozenB(); for (i = 0; i < 3; i++){ put(st.tags[i], BX + [-.4, .35, -.05][i], 2.05 + i*.36, .2); st.tags[i].scale.setScalar(1); st.tags[i].rotation.z = [.12, -.1, .06][i]; }
    if (f < FLOP){ k = sg(f, 312, FLOP); who(A, 'air', DX - .2, .3 + k*1.1, 1, .1); }                         // 飛び乗る
    else { who(A, 'sleep', DX - .35, DESK_Y, 1, .3); k = sg(f, FLOP, FLOP + 8); A.obj.scale.set(1 + (1 - back(k))*.25, 1, 1); }
    donAt(DX + 1.05 + sg(f, FLOP, FLOP + 6)*.25, .2, 0, f >= FLOP && f < FLOP + 6 ? Math.sin(sg(f, FLOP, FLOP + 6)*PI)*.12 : 0);
    if (f >= FLOP + 8) for (i = 0; i < 3; i++){ var z0 = FLOP + 8 + i*8; if (f >= z0){ t = (f - z0) % 60; put(st.zs[i], DX - .9 - i*.22 - t*.004, DESK_Y + .75 + i*.36 + t*.006, .5); st.zs[i].scale.setScalar(back(sg(f, z0, z0 + 6))); st.zs[i].rotation.z = .15 + Math.sin(t*.12)*.1; } }
    if (f < 336) C([DX + .5, 1.45, 4.3, DX + .1, 1.15, .2, 30, .05], [DX + .35, 1.5, 3.9, DX, 1.1, .2, 30, 0], eo(sg(f, 312, 336)));
    else { k = E(sg(f, 336, FIN)); C([DX + .35, 1.5, 3.9, DX, 1.1, .2, 30, 0], [.9, 4.6, 8.6, .5, 1.0, 0, 28, -.05], k); }   // クレーンで上へ後ろへ
    quake(FLOP, 8, .06, 'v');
    if (f >= FLOP && f < FLOP + 40) api.ui('k_oyasu', 'おやすぅー', 'line', 40, 34, { scale:1.3 });
    if (api.cross(312)) api.sfx('harisen_whiff');
    if (api.cross(FLOP)) api.sfx('step_heavy');
  }
  /* ===== 19〜23：決め ===== */
  else {
    var post = f - STAMP, stop = post >= 0 && post < 20, bx = BX;
    deskSet(); capOnDesk(); donAt(DX + 1.3, .2, 0, 0);
    who(A, 'sleep', DX - .35, DESK_Y, 1, .3);
    if (post >= 0 && post < 4) A.obj.position.x += (f % 2) ? .015 : -.015;
    if (f < STAMP || post >= 52) zzz(DX - .9, DESK_Y + .75);
    // ハンコ：ゆっくり上がって震え、1F で落ちる
    var hx = DX + 1.33;
    if (f < STAMP){ k = eo(sg(f, FIN, FIN + 9)); put(st.hanko, hx + (api.hash(f, 8) - .5)*.02*sg(f, FIN + 6, STAMP), DESK_Y + .1 + k*.5 + (api.hash(f, 3) - .5)*.03*sg(f, FIN + 6, STAMP), .43); st.hanko.rotation.z = .12; st.hanko.scale.setScalar(1.6); }
    else { k = sg(f, STAMP, STAMP + 5); put(st.hanko, hx, DESK_Y + .006, .43); st.hanko.rotation.z = 0; st.hanko.scale.set(1.6*(1 + (1 - back(k))*.3), 1.6*(.7 + back(k)*.3), 1.6); }
    // 相手：止まっていた分がまとめて来る。受けた側は大きく震える（見た目だけ）。そのあとスローで崩れる
    if (post < 20){ who(B, 'hitH', bx, 0, -1);
      if (post >= 0){ var amp = .16*(1 - post/20)*(1 - post/20) + .03; B.obj.position.x += (f % 2 ? amp : -amp); B.obj.rotation.z = (f % 2 ? .05 : -.07)*(1 - post/26); } else sparks(bx); }
    else if (post < 34) who2(B, 'hitH', 'hitL', E(sg(post, 20, 32)), bx - .05, 0, -1);
    else if (post < 44) who2(B, 'hitL', 'getup', E(sg(post, 34, 44)), bx - .1, 0, -1);
    else { who(B, 'down', bx - .2, 0, -1); k = sg(post, 44, 52); B.obj.position.y = Math.abs(Math.sin(k*PI))*.14*(1 - k); }
    for (i = 0; i < 3; i++){
      var thh = TAGHIT[i], tg = st.tags[i], hx0 = bx + [-.4, .35, -.05][i], hy0 = 2.05 + i*.36;
      if (f < thh - 2){ put(tg, hx0, hy0, .2); tg.scale.setScalar(1); tg.rotation.z = [.12, -.1, .06][i]; }
      else if (f < thh + 16){ k = sg(f, thh - 2, thh); put(tg, lerp(hx0, bx + [.62, .7, .58][i], k), lerp(hy0, [1.62, 1.2, .78][i], k), .2); tg.scale.setScalar(.72 + (f >= thh ? (1 - sg(f, thh, thh + 6))*.6 : .28)); tg.rotation.z = [-.22, .12, -.1][i]; }
    }
    if (f >= TAGHIT[0]) drawBurst(st.bB, bx, 1.1, -.3, sg(f, TAGHIT[0], STAMP + 32), f >= TAGHIT[2] ? 2.2 : 1.7, 21, api);
    if (post >= 6 && post < 52){ k = sg(post, 6, 10); put(st.seal, bx - .42, 1.5, -.45); st.seal.scale.setScalar(3.2 - eo(k)*1.5); st.seal.rotation.z = -.2; var op = 1 - sg(post, 30, 52); st.sealParts[0].material.opacity = op; st.sealParts[1].material.opacity = op; }
    // カメラ
    if (f < STAMP) C([hx + .75, 1.22, 2.0, hx - .25, 1.12, .4, 34, .1], [hx + .6, 1.2, 1.7, hx - .2, 1.2, .4, 32, .16], E(sg(f, FIN, STAMP)));       // 手もとのハンコ、奥に寝顔
    else if (post < 6){ C([hx + .05, 2.4, 1.0, hx - .05, .8, .5, 30, -.2]); punch(STAMP, .28, 6); }                                                 // 真上の寄り
    else if (post < 20){ var jc = post < 10 ? 0 : post < 14 ? 1 : 2; C([bx - 1.3 + jc*.3, .6, 3.9 - jc*.65, bx - .05, 1.25, 0, 36 - jc*3, [.12, -.1, .16][jc]]); punch(TAGHIT[jc], .12, 4); }   // 刺さるたびに寄る
    else if (post < 52){ k = sg(post, 20, 52); C([bx - 2.0, .85, 3.8, bx - .2, 1.0, 0, 30, .08], [bx - 1.5, .7, 4.2, bx - .25, .6, 0, 30, 0], k); }   // スローで崩れる
    else { k = eo(sg(post, 52, 110)); C([bx + .5, .22, 2.4, bx - .3, .25, 0, 34, .12], [.45, 2.1, 7.9, .35, 1.0, 0, 28, 0], k); }                    // 足もとからクレーンで引く
    quake(STAMP, 10, .16, 'v'); quake(STAMP + 10, 12, .12, 'h'); quake(STAMP + 44, 8, .06, 'v');
    // 文字（KO のときに core が出す「K.O.」のため、中央 38% はあけておく）
    if (post >= 0 && post < 6) api.ui('k_kessai', '決裁', 'big', 30, 34, { color:'#e0242e', rot:-10, scale:2.6 - back(sg(post, 0, 5))*.8 });
    if (post >= 20 && post < 50) api.ui('k_gaku', 'ガクッ', 'cue', 72, 28 + sg(post, 20, 40)*8, { rot:10, scale:1.3 });
    if (post >= 62) api.ui('k_zero', '手取り 0', 'big', 50, 22, { color:'#ff4a4a', rot:-4, scale:2.2 - back(sg(post, 62, 69))*.8 });
    if (post >= 78) api.ui('k_name', (o && o.name || '社長決裁') + ' -' + (o && o.dmg || 400), 'cue', 50, 78, { scale:1.8 - back(sg(post, 78, 85))*.6 });
    if (post >= 104) api.ui('k_yei', 'イェイ🤟…むにゃ', 'line', 24, 46);
    // 音。ハンコは強いアタック、あとは短く
    if (api.cross(FIN + 1)) api.sfx('harisen_swing');
    if (api.cross(STAMP)){ api.sfx('tarai'); api.hit('hv'); api.flash(4); }
    for (i = 0; i < 3; i++) if (api.cross(TAGHIT[i])){ api.hit(i === 2 ? 'hv' : 'md'); api.sfx(i === 2 ? 'explosion' : 'sword_clang'); }
    if (api.cross(STAMP + 21)) api.sfx('slip');
    if (api.cross(STAMP + 44)) api.sfx('step_heavy');
    if (api.cross(STAMP + 62)) api.sfx('stars');
    if (api.cross(STAMP + 78)) api.sfx('chime');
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
