/* くんち「社長決裁」— 3本技の演出（SUPER-CONTRACT.md の形で登録する）
   カット割り（60fps）
     0〜 40  カットイン：しゃがんで溜め → 10F で両手を突き上げ「キタコレ‼️」
    40〜 96  時間停止：グレー。社長椅子で滑って来て、相手の頭上の「給与」バーをベリッと外す
    96〜122  机にドン。給与バー（基本給・有給・賞与）と稟議書が机に並ぶ
   122〜270  巨大ハサミでチョキ×3（賞与 → 有給 → 基本給）。ハサミは 1 → 1.7 → 3.6 倍、止めは 6 → 8 → 12F
   270〜300  切れ端が牛丼になる。3F 刻みでかきこむ
   300〜336  机の上で寝る「おやすぅー」。無音で Z が浮く（溜め）
   336〜348  決めの構え：寝たままハンコが上がる（短縮版・飛ばしはここから）
   348〜368  決裁印ドン。色が戻り、止め 20F。溜まっていた「−賞与 −有給 −基本給」が相手にまとめて刺さる
   368〜400  相手がガクッ → ひざ → 床
   400〜480  引きの絵。社長は寝たまま。「手取り 0」「社長決裁 -400」「イェイ🤟」 */
(function(){
var LEN = 480, FIN = 336, STAMP = 348;
var HIT = [150, 196, 246], WIND = [122, 160, 206], STOP = [6, 8, 12], SCALE = [1, 1.7, 3.6];
var NAMES = ['基本給', '有給', '賞与'];       // 左から。切るのは右（賞与）から
var DX = -.9, DESK_Y = .8, BX = 1.9;         // 机の中心 x、天板の高さ、止まっている相手の x（どれも左右反転前）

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
  var s = 1, i, k, t;   // 舞台は決まった形（A が左・B が右）。core が毎フレーム置き直す
  var PI = Math.PI, hip = (A.u && A.u.L) || .9;
  for (i = 0; i < st.all.length; i++) st.all[i].visible = false;
  function put(obj, x, y, z){ obj.visible = true; obj.position.set(s*x, y, z || 0); return obj; }
  function who(F, pose, x, y, dir, z, noFloor){ api.place(F, x, y, dir, 1, z || 0); if (noFloor) F.obj.rotation.x = 1e-4; api.pose(F, pose); if (F.scythe) F.scythe.visible = false; }   // noFloor：足を床に合わせ直さない（椅子に座る）
  var cam = null, shx = 0, shy = 0;
  function C(px, py, pz, tx, ty, tz, fov){ cam = [s*px, py, pz, s*tx, ty, tz, fov]; }
  // 揺れ：最初に強く、収束。v は縦、h は横。前の値に足し込まない
  function quake(f0, len, amp, axis){ if (f < f0 || f >= f0 + len) return; var d = 1 - (f - f0)/len, sgn = ((f - f0) % 2 ? -1 : 1), a = amp*d*d*(.75 + api.hash(f, 7)*.5)*sgn; if (axis === 'v') shy += a; else shx += a; }

  var grey = f >= 40 && f < STAMP;
  greyCv(grey ? (f >= 300 ? 'grayscale(1) brightness(.62) contrast(1.1)' : 'grayscale(.92) brightness(.86) contrast(1.08)') : '');   // 無音の溜めは一段暗く
  if (grey) api.tint('#3a4a8c', f >= 300 ? .2 : .12);

  // 給与バーの置き場所：壁（相手の頭上）か机の上
  function barOnWall(tilt){ var bx = BX - .1, by = 2.62;
    put(st.cap, bx - 1.4, by + (tilt ? -.5*tilt : 0), -.25); st.cap.rotation.set(0, 0, s*tilt*.35);
    for (var j = 0; j < 3; j++){ put(st.segs[j], bx - .8 + j*.8, by + (tilt ? (j - .5)*.28*tilt : 0), -.25); st.segs[j].rotation.set(0, 0, s*tilt*.35); st.segs[j].scale.set(1, 1, 1); } st.cap.scale.set(1, 1, 1); }
  function segHome(j){ return DX - .24 + j*.8; }
  function barOnDesk(sq){
    var lean = -.95, y = DESK_Y + .14;
    put(st.cap, DX - .84, y, .32); st.cap.rotation.set(lean, 0, 0); st.cap.scale.set(1, sq, 1);
    for (var j = 0; j < 3; j++){
      var cutI = 2 - j, h = HIT[cutI] + STOP[cutI], g = st.segs[j]; g.scale.set(1, sq, 1);
      if (f < h){ put(g, segHome(j), y, .32); g.rotation.set(lean, 0, 0);
        if (f >= HIT[cutI]){ g.position.x += s*.03 + api.hash(f, j)*.02; g.rotation.z = s*-.06; } }      // 止めの間、切れた側がわずかにずれる
      else if (f < 270){ var tt = f - h, vy = .075, yy = y + vy*tt - .0042*tt*tt, land = yy <= .03;        // 机の手前へ跳ねて床に落ちる
        if (land){ put(g, segHome(j) + .5 + cutI*.12, .03, 1.05 + cutI*.16); g.rotation.set(-PI/2, 0, s*(.4 + cutI*.5)); }
        else { put(g, segHome(j) + Math.min(tt, 30)*.017, yy, .32 + tt*.03); g.rotation.set(lean - tt*.21, 0, s*tt*.17); } }
    }
  }

  /* ===== 0〜40：カットイン ===== */
  if (f < 40){
    B.obj.visible = false;
    var up = f >= 10;
    who(A, up ? 'kitaH' : 'kitaW', DX, 0, 1, 0, 1); A.obj.rotation.y = s*.42;
    if (up){ k = sg(f, 10, 16); A.obj.scale.set(1.1 - back(k)*.1, .84 + back(k)*.16, 1); }   // 伸び上がって戻る
    else { k = sg(f, 0, 9); A.obj.scale.set(1 + k*.1, 1 - k*.12, 1); A.obj.position.x += s*api.hash(f, 1)*.02*k; }   // ぐっと沈んで震える
        if (!up) C(DX + .5, 1.05, 2.9 - f*.03, DX, .95, 0, 26);
    else { k = eo(sg(f, 10, 40)); C(DX + .75, .55, 3.7 - k*.5, DX + .05, 1.5 + k*.06, 0, 36); quake(10, 10, .07, 'v'); }
    behind(st.bg, 1.4, 0); behind(st.rays, 1.3, f*.02); st.rays.scale.setScalar(up ? 1 : .35 + f*.03);
    if (up) api.ui('k_kita', 'キタコレ‼️', 'big', 50, 30 - back(sg(f, 10, 17))*6, { rot:-5 });
    else api.ui('k_tame', '……', 'mid', 50, 30);
    if (api.cross(1)) api.sfx('cutin');
    if (api.cross(10)){ api.sfx('chime'); api.flash(2); }
  }

  /* ===== 40〜96：時間停止。椅子で来て、バーを外す ===== */
  else if (f < 96){
    who(B, 'hitH', BX, 0, -1); drawBurst(st.bF, s*(BX - .35), 1.25, .3, .34, .45, 3, api);
    var arrive = 80, grab = 88;
    if (f < arrive){ k = sg(f, 44, arrive); var e = k*k*(3 - 2*k), cx = lerp(-3.4, BX - .75, e);
      var spin = api.ease(sg(k, .3, .75))*PI*2; put(st.chair, cx, 0, -.05); st.chair.rotation.y = .5 + spin;
      who(A, 'hipdrop', cx, .6, 1, .05); A.obj.rotation.y = .5 + spin;
      C(lerp(-.6, .3, e), 1.5, 7.4 - e*.5, lerp(-.2, .6, e), 1.25, 0, 28);
      barOnWall(0);
    } else {
      put(st.chair, BX - .75, 0, 0); st.chair.rotation.y = 0;
      var got = f >= grab;
      who(A, got ? 'chairW' : 'orderW', BX - .75, .63, 1);                    // 椅子の上に立つ
      if (!got){ k = sg(f, arrive, arrive + 3); A.obj.scale.set(1, .8 + back(k)*.2, 1); }
      barOnWall(got ? back(sg(f, grab, grab + 5)) : 0);
      C(BX - 1.5, 1.2, 5.6, BX - .5, 2.0, 0, 30); quake(grab, 8, .05, 'v');
      if (got) api.ui('k_beri', 'ベリッ', 'cue', 62, 22, { rot:8 });
    }
    if (f < 76) api.ui('k_stop', '— 時間停止 —', 'mid', 50, 20, { color:'#dfe6f2' });
    if (api.cross(40)){ api.sfx('blackout'); api.flash(1); }
    if (api.cross(46)) api.sfx('slip');
    if (api.cross(arrive)) api.sfx('step');
    if (api.cross(grab)){ api.sfx('harisen_whiff'); api.hit('lt'); }
  }

  /* ===== 96〜270：机にドン → チョキ×3 ===== */
  else if (f < 270){
    who(B, 'hitH', BX + .35, 0, -1); drawBurst(st.bF, s*(BX), 1.25, .3, .34, .45, 3, api);
    put(st.desk, DX, DESK_Y, .35); put(st.paper, DX + 1.2, DESK_Y + .006, .5); st.paper.rotation.set(-PI/2, 0, s*-.12); st.mark.visible = false;
    var n = f < WIND[1] ? 0 : f < WIND[2] ? 1 : 2, cutting = f >= WIND[0];
    var slam = 106;
    if (!cutting){
      // 頭上に掲げて（構え）→ 机にドン
      if (f < slam){ who(A, 'chairW', DX - .3, 0, 1, -.2); put(st.cap, DX - .84, 2.55, -.1); st.cap.rotation.set(0, 0, 0); st.cap.scale.set(1, 1, 1); for (i = 0; i < 3; i++){ put(st.segs[i], segHome(i), 2.55 + api.hash(f, i)*.02, -.1); st.segs[i].rotation.set(0, 0, 0); st.segs[i].scale.set(1, 1, 1); }
        C(DX - .2, 1.0, 5.2, DX, 1.7, 0, 32); }
      else { who(A, 'chairH', DX - .3, 0, 1, -.2); k = sg(f, slam, slam + 8); barOnDesk(.55 + back(k)*.45);
        C(DX + 1.3, 2.3, 4.3, DX + .1, 1.0, .2, 28); quake(slam, 10, .09, 'v');
        if (f < slam + 14) api.ui('k_don', 'ドン', 'cue', 44, 30, { rot:-6 }); }
      if (api.cross(slam)){ api.sfx('step_heavy'); api.hit('md'); }
    } else {
      var w = WIND[n], h = HIT[n], sp = STOP[n], S = SCALE[n], cx2 = segHome(2 - n) - .4;   // 切る位置
      var hitNow = f >= h, inStop = hitNow && f < h + sp;
      // 社長：構えは 1F 目で腕を上げ切る。切る瞬間は振り下ろした形
      var ax = cx2 - (n === 2 ? .75 : .62);
      who(A, hitNow ? (n === 2 ? 'chairH' : 'orderH') : (n === 2 ? 'chairW' : 'orderW'), ax, 0, 1, -.2);
      if (!hitNow){ k = sg(f, w, h); A.obj.position.x += s*api.hash(f, 2)*.012*(1 + k*2*n); A.obj.scale.set(1, 1 + k*.05, 1); }   // 溜めるほど震える
      else if (inStop) A.obj.position.x += s*((f % 2) ? .012 : -.012);                                                        // 与えた側は小さく
      barOnDesk(1);
      // ハサミ：開いて溜め、1F で閉じる。閉じたあとは少し行き過ぎて戻す
      var open, sy, top = DESK_Y + .14;
      if (!hitNow){ k = sg(f, w, w + 4); var tr = sg(f, w + 4, h); open = back(k)*(1.0 + n*.12) + Math.sin(f*1.7)*.03*tr; sy = top + S*(.62 + back(k)*.2) + api.hash(f, 5)*.02*tr*S; }
      else { k = sg(f, h, h + 5); open = .02; sy = top + S*(.3 - (1 - back(k))*.06); }
      put(st.sc, cx2 + (hitNow ? 0 : api.hash(f, 6)*.012*S), sy, .34); st.sc.scale.setScalar(S); st.sc.rotation.z = -PI/2 + s*(hitNow ? 0 : .12);
      st.blades[0].rotation.z = open/2; st.blades[1].rotation.z = -open/2;
      // 切った線と放射。止めの間も動かし続ける
      if (hitNow && f < h + sp + 6){ k = sg(f, h, h + sp + 6); put(st.slash, cx2, top, .7); st.slash.rotation.z = s*-.12; st.slash.scale.set(1 + n*.6, (.5 + n*.5)*(1.4 - k*.5), 1); st.slash.children[0].material.opacity = st.slash.children[1].material.opacity = 1 - k*k; }
      drawBurst(st.bA, s*cx2, top + .05, .75, hitNow ? sg(f, h, h + sp + 8) : -1, .7 + n*.55, n + 10, api);
      // カメラ：1回目は斜め上、2回目は逆側の低め、3回目は机の下から見上げる。ヒットで寄る
      if (n === 0) C(cx2 + 1.0, 2.0, hitNow ? 3.5 : 4.1, cx2 - .1, 1.1, .25, hitNow ? 25 : 28);
      else if (n === 1) C(cx2 - 1.5, 1.35, hitNow ? 3.0 : 3.6, cx2 + .1, 1.3, .25, hitNow ? 27 : 31);
      else { k = sg(f, w, h); C(cx2 + .9, .5, hitNow ? 4.3 : 5.6 - k*.5, cx2 + .25, hitNow ? 1.7 : 2.3, 0, hitNow ? 40 : 46); }
      quake(h, 6 + n*3, .05 + n*.035, 'v'); if (n === 2) quake(h + 9, 10, .07, 'h');
      if (hitNow && f < h + 26) api.ui('k_cut', NAMES[2 - n] + ' カット', n === 2 ? 'big' : 'cue', 50, 30 - back(sg(f, h, h + 6))*5, { color:'#ff4a4a', rot:(n - 1)*5 });
      else if (!hitNow && f > w + 5 && n < 2) api.ui('k_maa', n === 0 ? 'まあいっか〜' : 'それなぁ', 'line', 36, 34);
      else if (!hitNow && f > w + 8 && n === 2) api.ui('k_sai', 'さいごは', 'mid', 50, 24);
    }
    // 相手の頭上にたまる請求（時間が止まっているので、まだ効かない）
    for (i = 0; i < 3; i++) if (f >= HIT[i]){ k = back(sg(f, HIT[i], HIT[i] + 6)); put(st.tags[i], BX + .35 + [-.4, .35, -.05][i], 2.05 + i*.36, .2); st.tags[i].scale.setScalar(k); st.tags[i].rotation.z = s*[.12, -.1, .06][i]; }
    // 手取りの表示：切るたびに転がり落ちる
    if (f >= slam){ var pay = 300000; for (i = 0; i < 3; i++) pay -= 100000*sg(f, HIT[i], HIT[i] + 14); api.ui('k_pay', '手取り ' + yen(pay), 'mid', 78, 16, { color: pay < 1 ? '#ff4a4a' : '#ffffff' }); }
    for (i = 0; i < 3; i++){
      if (api.cross(WIND[i] + 1)) api.sfx(i === 2 ? 'harisen_swing' : 'cursor');
      if (api.cross(HIT[i])){ api.sfx('sword_clang'); api.hit(i === 0 ? 'md' : 'hv'); api.flash(i + 1); }
    }
  }

  /* ===== 270〜336：切れ端で牛丼 → 寝る → 無音 ===== */
  else if (f < FIN){
    who(B, 'hitH', BX + .35, 0, -1); drawBurst(st.bF, s*(BX), 1.25, .3, .34, .45, 3, api);
    put(st.desk, DX, DESK_Y, .35); put(st.paper, DX + 1.2, DESK_Y + .006, .5); st.paper.rotation.set(-PI/2, 0, s*-.12); st.mark.visible = false;
    put(st.cap, DX - .84, DESK_Y + .14, .32); st.cap.rotation.set(-.95, 0, 0); st.cap.scale.set(1, 1, 1);
    for (i = 0; i < 3; i++){ put(st.tags[i], BX + .35 + [-.4, .35, -.05][i], 2.05 + i*.36, .2); st.tags[i].scale.setScalar(1); st.tags[i].rotation.z = s*[.12, -.1, .06][i]; }
    var poof = 279, eat = 282, flop = 300;
    if (f < flop){
      if (f < poof){ who(A, 'orderW', DX - .1, 0, 1, -.2);       // 切れ端を扇に持って掲げる
        for (i = 0; i < 3; i++){ k = back(sg(f, 270 + i, 275 + i)); put(st.segs[i], DX + .25 + (i - 1)*.2*k, 1.95 + k*.2 - Math.abs(i - 1)*.08, .1); st.segs[i].rotation.set(0, 0, s*-(i - 1)*.5*k); st.segs[i].scale.setScalar(.55); }
        api.ui('k_sugi', 'すぎ家いこ', 'line', 40, 26);
      } else {
        var munch = f >= eat; who(A, munch ? (((f - eat)/3 | 0) % 2 ? 'kitaW' : 'sleepW') : 'kitaW', DX - .1, munch ? 0 : 0, 1, -.25);
        put(st.don, DX + .22, DESK_Y + (munch ? ((f - eat) % 3 === 0 ? .03 : 0) : 0), .25); k = back(sg(f, poof, poof + 5)); st.don.scale.set(k, k, k);
        var left = 1 - sg(f, eat, flop - 3); st.rice.scale.set(left + .001, .5*left + .001, left + .001); st.beef.scale.set(left + .001, .38*left + .001, left + .001); st.beef.userData.g.visible = left > .6;
        for (i = 0; i < 6; i++){ t = (f - poof - i*.5)/9; if (t >= 0 && t < 1){ var a = i*PI/3; put(st.puff[i], DX + .22 + Math.cos(a)*t*.5, DESK_Y + .2 + Math.sin(a)*t*.4, .3); st.puff[i].scale.setScalar((1 - t)*1.3 + .01); } }
        if (munch) for (i = 0; i < 6; i++){ t = ((f - eat + i*3) % 9)/9; var dir2 = api.hash(i, 9) - .5; put(st.bits[i], DX + .22 + dir2*t*.9, DESK_Y + .35 + t*.5 - t*t*.6, .3 + api.hash(i, 4)*.2); }
        if (munch) api.ui('k_gatsu', 'ガツガツ', 'cue', 58, 30 + ((f/3 | 0) % 2)*2, { rot:((f/3 | 0) % 2 ? 6 : -6) });
      }
      api.ui('k_pay', '手取り ¥0', 'mid', 78, 16, { color:'#ff4a4a' });
      C(DX + .5, 1.55, 4.4, DX + .15, 1.2, .1, 28);
    } else {
      // 机の上で寝る。着地で潰れて戻る。ここから無音
      who(A, 'sleep', DX - .35, DESK_Y, 1, .3); k = sg(f, flop, flop + 8); A.obj.scale.set(1 + (1 - back(k))*.25, 1, 1);
      put(st.don, DX + 1.05 + sg(f, flop, flop + 6)*.25, DESK_Y, .2); st.don.rotation.z = 0; st.don.scale.setScalar(1); st.rice.scale.setScalar(.001); st.beef.scale.setScalar(.001); st.beef.userData.g.visible = false;
      for (i = 0; i < 3; i++){ var z0 = 308 + i*8; if (f >= z0){ t = f - z0; put(st.zs[i], DX - .9 - i*.22 - t*.004, DESK_Y + .75 + i*.36 + t*.006, .5); st.zs[i].scale.setScalar(back(sg(f, z0, z0 + 6))); st.zs[i].rotation.z = s*(.15 + Math.sin(t*.12)*.1); } }
      k = sg(f, flop, FIN); C(DX + .2, 1.75, 5.0 - k*.5, DX, 1.05, .2, 27); quake(flop, 8, .05, 'v');
      if (f < flop + 34) api.ui('k_oyasu', 'おやすぅー', 'line', 42, 30);
    }
    if (api.cross(272)) api.sfx('confirm');
    if (api.cross(poof)) api.sfx('bounce');
    for (i = 0; i < 5; i++) if (api.cross(eat + i*3 + 1)) api.sfx('step');
    if (api.cross(flop)) api.sfx('step_heavy');
  }

  /* ===== 336〜：決め ===== */
  else {
    var stop = f >= STAMP && f < STAMP + 20, post = f - STAMP;
    put(st.desk, DX, DESK_Y, .35); put(st.paper, DX + 1.2, DESK_Y + .006, .5); st.paper.rotation.set(-PI/2, 0, s*-.12); st.mark.visible = f >= STAMP;
    put(st.cap, DX - .84, DESK_Y + .14, .32); st.cap.rotation.set(-.95, 0, 0); st.cap.scale.set(1, 1, 1);
    put(st.don, DX + 1.3, DESK_Y, .2); st.don.scale.setScalar(1); st.rice.scale.setScalar(.001); st.beef.scale.setScalar(.001); st.beef.userData.g.visible = false;
    who(A, 'sleep', DX - .35, DESK_Y, 1, .3);
    if (f >= STAMP && f < STAMP + 4) A.obj.position.x += s*((f % 2) ? .015 : -.015);
    // Z は寝ている間ずっと。決めのあとも寝たまま
    for (i = 0; i < 3; i++){ t = (f + i*14) % 42; put(st.zs[i], DX - .9 - i*.22 - t*.004, DESK_Y + .75 + i*.36 + t*.006, .5); st.zs[i].scale.setScalar(stop ? 1 : .8 + Math.sin(t*.15)*.2); st.zs[i].rotation.z = s*.2; st.zs[i].visible = !(f >= STAMP && f < STAMP + 52); }
    // ハンコ：上がって震え、1F で落ちる
    var hx = DX + 1.33, hy;
    if (f < STAMP){ k = eo(sg(f, FIN, FIN + 4)); hy = DESK_Y + .1 + k*.55 + api.hash(f, 3)*.02*sg(f, FIN + 4, STAMP); put(st.hanko, hx + api.hash(f, 8)*.01, hy, .43); st.hanko.rotation.z = s*.12; st.hanko.scale.setScalar(1.6); }
    else { k = sg(f, STAMP, STAMP + 5); put(st.hanko, hx, DESK_Y + .006 + (f > STAMP + 40 ? .0 : 0), .43); st.hanko.rotation.z = 0; st.hanko.scale.set(1.6*(1 + (1 - back(k))*.3), 1.6*(.7 + back(k)*.3), 1.6); }

    // 相手：止まっていた分がまとめて来る。受けた側は大きく震える（見た目だけ）
    var bx = BX + .35, tagHit = [STAMP + 4, STAMP + 8, STAMP + 12];
    if (f < STAMP + 20){ who(B, 'hitH', bx, 0, -1);
      if (f >= STAMP){ var amp = .16*(1 - post/20)*(1 - post/20) + .03; B.obj.position.x += (f % 2 ? amp : -amp); B.obj.rotation.z = s*(f % 2 ? .05 : -.07)*(1 - post/26); } }
    else if (f < STAMP + 28){ who(B, 'hitL', bx - .05, 0, -1); k = sg(f, STAMP + 20, STAMP + 24); B.obj.scale.set(1 + k*.08, 1 - k*.1, 1); }
    else if (f < STAMP + 38){ who(B, 'getup', bx - .1, 0, -1); }
    else { who(B, 'down', bx - .2, 0, -1); k = sg(f, STAMP + 38, STAMP + 46); B.obj.position.y = Math.abs(Math.sin(k*PI))*.12*(1 - k); }
    for (i = 0; i < 3; i++){
      var th = tagHit[i], tg = st.tags[i], hx0 = bx + [-.4, .35, -.05][i], hy0 = 2.05 + i*.36;
      if (f < th - 2){ put(tg, hx0, hy0, .2); tg.scale.setScalar(1); tg.rotation.z = s*[.12, -.1, .06][i]; }
      else if (f < th + 14){ k = sg(f, th - 2, th); put(tg, lerp(hx0, bx + [.62, .7, .58][i], k), lerp(hy0, [1.62, 1.2, .78][i], k), .2); tg.scale.setScalar(.72 + (f >= th ? (1 - sg(f, th, th + 6))*.6 : .28)); tg.rotation.z = [-.22, .12, -.1][i]; }
    }
    if (f >= tagHit[2] - 2) drawBurst(st.bB, bx, 1.0, -.3, sg(f, tagHit[0], STAMP + 30), 2.2, 21, api);
    else if (f >= tagHit[0]) drawBurst(st.bB, bx, 1.2, -.3, sg(f, tagHit[0], STAMP + 30), 1.7, 21, api);
    if (f < STAMP) drawBurst(st.bF, s*(bx - .35), 1.25, .3, .34, .45, 3, api);
    // 相手に押される大きな決裁印：大きく出て縮み、止めのあと薄れる
    if (f >= STAMP + 2 && f < STAMP + 46){ k = sg(f, STAMP + 2, STAMP + 6); put(st.seal, bx - .42, 1.5, -.45); st.seal.scale.setScalar(3.2 - eo(k)*1.5); st.seal.rotation.z = -.2; var op = 1 - sg(f, STAMP + 26, STAMP + 46); st.sealParts[0].material.opacity = op; st.sealParts[1].material.opacity = op; }

    // カメラ
    if (f < STAMP + 2){ k = sg(f, FIN, STAMP); C(hx + .5 - k*.1, 1.7, 3.6 - k*.3 - (f >= STAMP ? .8 : 0), hx - .15, f < STAMP ? 1.2 : 1.0, .4, f < STAMP ? 36 : 30); }
    else if (f < STAMP + 20) C(bx - 1.0, .7, 3.5, bx - .05, 1.25, 0, 34);
    else if (f < STAMP + 52){ k = eo(sg(f, STAMP + 20, STAMP + 52)); C(bx - 1.4, 1.1 + k*.2, 4.4 + k*.6, bx - .3, .85 - k*.2, 0, 30); }
    else { k = eo(sg(f, STAMP + 52, LEN)); C(.55, 1.75, 7.6 - k*.3, .55, 1.05, 0, 28); }
    quake(STAMP, 10, .16, 'v'); quake(STAMP + 10, 12, .12, 'h'); quake(STAMP + 38, 8, .06, 'v');

    // 文字
    if (f >= STAMP && f < STAMP + 3) api.ui('k_kessai', '決裁', 'big', 50, 46, { color:'#e0242e', rot:-10 });
    if (f >= STAMP + 20 && f < STAMP + 50) api.ui('k_gaku', 'ガクッ', 'cue', 72, 30 + sg(f, STAMP + 20, STAMP + 26)*6, { rot:10 });
    if (f >= STAMP + 56) api.ui('k_zero', '手取り 0', 'big', 50, 34 - back(sg(f, STAMP + 56, STAMP + 63))*6, { color:'#ff4a4a', rot:-4, scale:1.25 });
    if (f >= STAMP + 72) api.ui('k_name', '社長決裁 -' + (o && o.dmg || 400), 'cue', 50, 47, { scale:1.5 - back(sg(f, STAMP + 72, STAMP + 79))*.5 });
    if (f >= STAMP + 96) api.ui('k_yei', 'イェイ🤟…むにゃ', 'line', 24, 44);

    // 音。ハンコは強いアタック、あとは短く
    if (api.cross(FIN + 1)) api.sfx('harisen_swing');
    if (api.cross(STAMP)){ api.sfx('tarai'); api.hit('hv'); api.flash(4); }
    for (i = 0; i < 3; i++) if (api.cross(tagHit[i])){ api.hit(i === 2 ? 'hv' : 'md'); if (i === 2) api.sfx('explosion'); }
    if (api.cross(STAMP + 21)) api.sfx('slip');
    if (api.cross(STAMP + 38)){ api.sfx('step_heavy'); }
    if (api.cross(STAMP + 56)) api.sfx('stars');
    if (api.cross(STAMP + 72)) api.sfx('chime');
  }

  function behind(obj, d, roll){ var c = cam, vx = c[3] - c[0], vy = c[4] - c[1], vz = c[5] - c[2], L = Math.sqrt(vx*vx + vy*vy + vz*vz); api.cam(c[0], c[1], c[2], c[3], c[4], c[5], c[6]); obj.visible = true; obj.position.set(c[3] + vx/L*d, c[4] + vy/L*d, c[5] + vz/L*d); api.face(obj); obj.rotateZ(roll); }   // 注視点の奥に、カメラへ向けて置く
  if (cam) api.cam(cam[0] + shx, cam[1] + shy, cam[2], cam[3] + shx, cam[4] + shy, cam[5], cam[6]);
}

function clear(api, st){ for (var i = 0; i < st.all.length; i++) st.all[i].visible = false; greyCv(''); }

(window.FIGHT_CINE = window.FIGHT_CINE || {}).kunchi = {
  name: '社長決裁', len: LEN, shortLen: 40 + LEN - FIN, finishF: FIN,
  build: build, draw: draw, clear: clear
};
})();
