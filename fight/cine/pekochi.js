/* pekochi の3本技の演出「特上一周」（SUPER-CONTRACT.md の形で登録する）
   カット割り（60fps）：
     0〜 40  カットイン：(°д° )!! の顔アップ
    40〜120  つかみ：床がレーンになり、相手が皿に乗って流される。ぺこちは照れて半透明
   120〜276  真上のカメラ：レーンが回る。🍣が当たるたびに頭へ皿が積まれる（2 → 4 → 8 発、値段も上がる）
   276〜312  無音：急停止。皿の塔がしなる。「お会計」の札
   312〜424  決め：巨大🍣が塔ごと押しつぶす（330 で着弾、20F の止め）→ 相手がネタになって「へいおまち」
   draw は f だけからすべてを決める。音は api.cross で 1 回だけ。 */
(function(){
var PI = Math.PI, LEN = 424, FIN = 312, IMP = 330, REL = 350;
var R = 2.7;                                   // レーンの半径
var HITS  = [140,160, 180,193,206,218, 228,236,243,249,255,260,265,270];   // 🍣が当たるフレーム（3 段で詰まる）
var PRICE = [120,120, 240,240,360,480, 600,720,840,960,1200,1500,1800,2400];
var PCOL  = ['#ffffff','#ffd23f','#ff6b6b','#5bc0eb','#7bd88f'];
var GAP = .13;                                 // 積んだ皿の間隔
function cl(x, a, b){ return x < a ? a : x > b ? b : x; }
function k(f, a, b){ return cl((f - a)/(b - a), 0, 1); }
function lp(a, b, t){ return a + (b - a)*t; }
function sm(t){ return t*t*(3 - 2*t); }
function eo(t){ return 1 - (1 - t)*(1 - t)*(1 - t); }
function back(t){ var c = 2.4, u = t - 1; return 1 + (c + 1)*u*u*u + c*u*u; }   // 行き過ぎて戻る
function rnd(a, b){ var x = Math.sin(a*127.1 + b*311.7)*43758.5453; return x - Math.floor(x); }
function yen(n){ return String(n).replace(/\B(?=(\d{3})+$)/g, ','); }
function lap(f){ var t = k(f, 120, 276); return PI/2 - 2*PI*3*t*t; }   // 3 周して (R, 0, 0) に戻る。だんだん速く
function hitsAt(f){ var n = 0; for (var i = 0; i < HITS.length; i++) if (HITS[i] <= f) n++; return n; }

(window.FIGHT_CINE = window.FIGHT_CINE || {}).pekochi = {
  name: '特上一周', len: LEN, shortLen: 40 + LEN - FIN, finishF: FIN,

  build: function(api){
    var T = api.T, st = { all: [] }, root = new T.Group(); api.add(root);
    function reg(o, parent){ (parent || root).add(o); if (!parent) st.all.push(o); return o; }
    function mat(c){ return api.box(.01, .01, .01, c).material; }
    function cyl(rt, rb, h, c, seg){ var m = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg || 20), mat(c)); m.castShadow = true; return m; }
    function basic(c, op){ return new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op == null ? 1 : op, depthWrite: false, side: T.DoubleSide }); }
    var i;
    // まっすぐのレーン（つかみ）
    st.belt = reg(new T.Group()); st.belt.add(api.box(26, .05, 1.0, '#5b6477'));
    var edge1 = api.box(26, .07, .06, '#e9c9a0'), edge2 = api.box(26, .07, .06, '#e9c9a0'); edge1.position.z = .53; edge2.position.z = -.53; st.belt.add(edge1); st.belt.add(edge2);
    st.marks = []; for (i = 0; i < 14; i++){ var mk = api.box(.08, .012, .9, '#7c869c'); reg(mk); st.marks.push(mk); }
    // 回るレーン（真上のカット以降）
    st.floor = reg(new T.Mesh(new T.CircleGeometry(16, 48), mat('#f6ecd9'))); st.floor.rotation.x = -PI/2;
    st.ring = reg(new T.Mesh(new T.RingGeometry(R - .5, R + .5, 64), mat('#5b6477'))); st.ring.rotation.x = -PI/2;
    st.rimIn = reg(new T.Mesh(new T.RingGeometry(R - .62, R - .5, 64), mat('#c99a5b'))); st.rimIn.rotation.x = -PI/2;
    st.rimOut = reg(new T.Mesh(new T.RingGeometry(R + .5, R + .62, 64), mat('#c99a5b'))); st.rimOut.rotation.x = -PI/2;
    st.counter = reg(new T.Mesh(new T.CircleGeometry(R - .62, 48), mat('#f3d9ae'))); st.counter.rotation.x = -PI/2;
    st.rmarks = []; for (i = 0; i < 20; i++){ var rm = api.box(.9, .012, .07, '#7c869c'); reg(rm); st.rmarks.push(rm); }
    // レーンを流れる飾りの皿
    st.deco = []; for (i = 0; i < 9; i++){ var dg = reg(new T.Group()); dg.add(cyl(.2, .15, .04, PCOL[(i + 1) % 5])); var su = api.text('🍣', .3, '#ffffff', null); su.position.y = .2; dg.add(su); dg.userData.t = su; st.deco.push(dg); }
    // 相手が乗る大皿
    st.dish = reg(new T.Group()); st.dish.add(cyl(.6, .48, .08, '#ffffff', 28)); var dr = cyl(.63, .6, .03, '#ffd23f', 28); dr.position.y = .012; st.dish.add(dr);
    // 頭に積む皿
    st.plates = []; for (i = 0; i < HITS.length; i++){ var pl = reg(new T.Group()); pl.add(cyl(.3, .22, .06, PCOL[i % 5], 20)); var pr = cyl(.31, .3, .02, i % 2 ? '#e8434f' : '#1b2130', 20); pr.position.y = .012; pl.add(pr); st.plates.push(pl); }
    // 投げる🍣・当たりの星・値段
    st.shots = []; for (i = 0; i < 3; i++) st.shots.push(reg(api.text('🍣', .5, '#ffffff', null)));
    st.star = reg(new T.Group()); var sk = api.text('✸', 1.05, '#1b2130', null); sk.renderOrder = 11; st.star.add(sk); var sy = api.text('✸', .82, '#ffe14d', null); sy.position.z = .02; sy.renderOrder = 12; st.star.add(sy);
    st.yen = {}; PRICE.forEach(function(p){ if (!st.yen[p]) st.yen[p] = reg(api.text('+' + p + '円', .42, p >= 600 ? '#ff5964' : '#ffffff', '#1b2130')); });
    // 文字
    st.kao = reg(api.text('(°д° )!!', .5, '#ffffff', '#1b2130'));
    st.tere = reg(api.text('(*´艸`)', .34, '#ffd1e3', '#1b2130'));
    st.q = reg(api.text('？', .5, '#ffffff', '#1b2130'));
    // お会計の札
    st.sign = reg(new T.Group()); var sb = api.box(1.0, .5, .04, '#ffffff'), stx = api.text('お会計', .3, '#1b2130', null); stx.position.z = .03; var stick = api.box(.05, .6, .04, '#c99a5b'); stick.position.y = -.5; st.sign.add(sb); st.sign.add(stx); st.sign.add(stick);
    // 巨大な寿司（シャリとネタは別々に動く）
    st.shari = reg(api.box(1.9, .8, 1.1, '#fffaf0'));
    st.neta = reg(new T.Group()); st.neta.add(api.box(2.4, .3, 1.3, '#ff7a4d')); for (i = 0; i < 4; i++){ var ln = api.box(.09, .31, 1.31, '#ffd3bd'); ln.position.x = -.8 + i*.55; ln.rotation.y = .35; st.neta.add(ln); }
    st.nori = reg(api.box(.42, .62, 1.2, '#1b2130'));
    st.v = new T.Vector3();
    st.gdish = reg(new T.Group()); st.gdish.add(cyl(1.5, 1.2, .1, '#ffd23f', 32)); var gr = cyl(1.56, 1.5, .04, '#e8434f', 32); gr.position.y = .02; st.gdish.add(gr);
    st.shadow = reg(new T.Mesh(new T.CircleGeometry(1, 32), basic('#1b2130', .38))); st.shadow.rotation.x = -PI/2;
    // 着弾の印：明暗のトゲと輪（止めの間も動かす）
    st.burst = reg(new T.Group()); for (i = 0; i < 10; i++){ var sp = new T.Mesh(new T.PlaneGeometry(i % 2 ? .1 : .16, i % 2 ? 1.0 : 1.4), basic(i % 2 ? '#1b2130' : '#ffe14d')); sp.geometry.translate(0, 1.75 + (i % 2 ? .1 : .3), 0); sp.rotation.z = i*PI/5; sp.position.z = i % 2 ? 0 : .01; st.burst.add(sp); }
    st.shock = reg(new T.Mesh(new T.RingGeometry(.82, 1, 40), basic('#ffffff', .9))); st.shock.rotation.x = -PI/2;
    st.smoke = []; for (i = 0; i < 9; i++) st.smoke.push(reg(api.sphere(.3, i % 3 ? '#f3efe6' : '#8b8f9d')));
    return st;
  },

  draw: function(api, st, f, A, B, o){
    var i, n, t, H = B.H || 1.6, HA = A.H || 1.54, dmg = (o && o.dmg) || 400;
    for (i = 0; i < st.all.length; i++) st.all[i].visible = false;
    function on(m, x, y, z){ m.visible = true; m.position.set(x, y, z); m.rotation.z = 0; m.scale.set(1, 1, 1); return m; }
    function snd(F0, fn){ if (api.cross(F0) && f - F0 < 6) fn(); }
    var cx = 0, cy = 0, cz = 0, tx = 0, ty = 0, tz = 0, fov = 28, shx = 0, shy = 0;
    function cam(a, b, c, d, e, g, v){ cx = a; cy = b; cz = c; tx = d; ty = e; tz = g; fov = v; }
    function quake(F0, len, amp, axis){ if (f < F0 || f >= F0 + len) return; var a = amp*(1 - (f - F0)/len)*(.6 + .4*rnd(f, 3))*((f & 1) ? 1 : -1); if (axis === 'y') shy += a; else shx += a; }
    function head(F){ F.obj.updateMatrixWorld(true); F.J.head.getWorldPosition(st.v); return st.v; }
    var hx, hy, hz;
    var blink = (f % 6) < 3;                      // 照れて半透明（ちらつき）
    var late = [];                                // カメラが決まってから向きを合わせる板

    /* ---------- 0〜40：カットイン ---------- */
    if (f < 40){
      t = k(f, 0, 6);
      api.place(A, -.8, 0, 1); if (f < 1) api.pose(A, 'guard'); else api.pose(A, 'guard', 'hitH', .62 + Math.sin(f*.7)*.03);   // 1 フレーム目でのけぞる
      api.place(B, 6, 0, -1); api.pose(B, 'guard');
      head(A); hx = st.v.x; hy = st.v.y;
      var push = back(t);
      cam(hx + 2.1 - .5*push, hy + .1, 3.0 - 1.1*push - f*.004, hx + .42, hy + .12, 0, 30);
      if (f >= 2){ var ks = f < 8 ? back(k(f, 2, 8)) : 1 + Math.sin(f*.9)*.03; on(st.kao, hx + .78 + (rnd(f, 1) - .5)*.03*(f < 14 ? 1 : 0), hy + .42, -.15).scale.setScalar(ks*.62); st.kao.rotation.z = .08; late.push(st.kao); }
      snd(1, function(){ api.sfx('cutin'); api.flash(1); });
    }

    /* ---------- 40〜120：つかみ（床がレーンになる） ---------- */
    else if (f < 120){
      var bw = eo(k(f, 40, 52));                 // レーンが左右へシャッと伸びる
      on(st.belt, 0, .03, .05).scale.set(Math.max(.001, bw), 1, 1);
      var flow = f < 70 ? 0 : Math.pow((f - 70)/50, 2)*7.5, slide = (f - 40)*.012 + flow;
      for (i = 0; i < st.marks.length; i++){ var mx = ((i*1.9 + slide) % 26 + 26) % 26 - 13; if (Math.abs(mx) < 13*bw) on(st.marks[i], mx, .062, .05); }
      for (i = 0; i < 6; i++){ var dx = ((i*4.3 + 2 + slide) % 26 + 26) % 26 - 13; if (Math.abs(dx) < 13*bw && Math.abs(dx - (.8 + flow)) > .9){ on(st.deco[i], dx, .08, .05); late.push(st.deco[i].userData.t); } }
      // 相手：足もとに大皿がカポッ → きょとん → 流される
      var bx = .8 + flow, hop = f >= 54 && f < 66 ? Math.sin((f - 54)/12*PI)*.28 : 0, ds = f < 54 ? 0 : back(k(f, 54, 62));
      if (ds > 0) on(st.dish, bx, .075, .05).scale.set(ds, 1, ds);
      api.place(B, bx, .1*Math.min(1, ds) + hop, f < 86 ? -1 : 1); api.pose(B, f < 54 ? 'guard' : f < 70 ? 'hitH' : f < 86 ? 'guard' : ((f >> 2) & 1) ? 'hitL' : 'hitH');
      if (f >= 86) B.obj.rotation.z = Math.sin(f*.8)*.12;
      if (f >= 58 && f < 84){ head(B); on(st.q, st.v.x + .1, st.v.y + .55 + Math.sin(f*.4)*.03, .3).scale.setScalar(back(k(f, 58, 64))); late.push(st.q); }
      // ぺこち：指さして注文 → 照れて半透明
      api.place(A, -.8, 0, 1);
      if (f < 46) api.pose(A, 'onigW'); else if (f < 76) api.pose(A, 'orderH'); else { api.pose(A, 'laughW'); A.obj.visible = blink; on(st.tere, -.8, HA + .32 + Math.sin(f*.3)*.03, .3).scale.setScalar(back(k(f, 76, 84))); late.push(st.tere); }
      // カメラ：2 人 → 流れる相手を追う → 真上へ上がる
      var follow = sm(k(f, 70, 104))*Math.min(flow, 3.2)*.4, up = Math.pow(k(f, 100, 120), 2);
      cam(.1 + follow, 1.3 + up*7, 6.2 - up*2.4, .1 + follow*1.2, 1.1 - up*.7, 0, 28 + up*8);
      snd(41, function(){ api.sfx('harisen_swing'); });
      snd(54, function(){ api.sfx('elevator_ding'); });
      snd(70, function(){ api.sfx('slip'); });
    }

    /* ---------- 120〜276：真上から。レーンが回り、🍣が次々に当たる ---------- */
    else if (f < 276){
      var ph = lap(f), bX = Math.sin(ph)*R, bZ = Math.cos(ph)*R, stage = f < 170 ? 1 : f < 225 ? 2 : 3;
      n = hitsAt(f); var last = n ? f - HITS[n - 1] : 99, next = n < HITS.length ? HITS[n] - f : 99;
      on(st.floor, 0, .012, 0); on(st.ring, 0, .03, 0); on(st.rimIn, 0, .05, 0); on(st.rimOut, 0, .05, 0); on(st.counter, 0, .04, 0);
      st.floor.rotation.z = st.ring.rotation.z = st.rimIn.rotation.z = st.rimOut.rotation.z = st.counter.rotation.z = 0;
      for (i = 0; i < st.rmarks.length; i++){ var ma = ph + i*PI/10; on(st.rmarks[i], Math.sin(ma)*R, .04, Math.cos(ma)*R).rotation.y = ma; }
      for (i = 0; i < st.deco.length; i++){ var da = ph + (i + 1)*2*PI/10; on(st.deco[i], Math.sin(da)*R, .07, Math.cos(da)*R); late.push(st.deco[i].userData.t); }
      // 相手：大皿ごと回る。当たったら震える
      var amp = last < 6 ? (.05 + stage*.035)*(1 - last/6) : 0, jx = (rnd(f, 1) - .5)*2*amp, jz = (rnd(f, 2) - .5)*2*amp;
      on(st.dish, bX, .075, bZ);
      api.place(B, bX + jx, .1, 1, 1, bZ + jz); B.obj.rotation.y = stage < 3 ? ph - PI/2 : ph*2.5;
      api.pose(B, last < 7 ? ((n & 1) ? 'hitH' : 'hitL') : stage === 3 ? 'hitH' : 'guard');
      // ぺこち：真ん中から投げる。構えは瞬時、投げたあとは余韻
      api.place(A, 0, .04, 1); A.obj.rotation.y = Math.atan2(bX, bZ);
      api.pose(A, next <= 9 && next > 4 ? 'onigW' : (next <= 4 || last < 5) ? 'decoH' : 'guard');
      // 🍣：当たる瞬間の相手の位置へまっすぐ飛ぶ
      for (i = 0; i < HITS.length; i++){ var h = HITS[i], fl = stage === 3 ? 6 : 9; if (f >= h - fl && f < h){ var hp = lap(h), u = (f - (h - fl))/fl, s3 = st.shots[i % 3]; on(s3, lp(0, Math.sin(hp)*R, u), lp(1.15, H*.85, u) + Math.sin(u*PI)*.5, lp(0, Math.cos(hp)*R, u)).scale.setScalar(1 + u*.5); late.push(s3); } }
      // 皿の塔：当たるたびに 1 枚、上から落ちてきて弾む
      head(B); hx = st.v.x; hy = st.v.y + .2; hz = st.v.z;
      for (i = 0; i < n; i++){ var age = f - HITS[i], dy = age < 5 ? (1 - age/5)*.7 : 0, sq = age >= 5 && age < 9 ? 1 - Math.sin((age - 5)/4*PI)*.35 : 1, sw = Math.sin(f*.5 + i*.7)*.012*i*(stage === 3 ? 1.8 : 1);
        on(st.plates[i], hx + sw, hy + i*GAP + dy, hz).scale.set(2 - sq, sq, 2 - sq); st.plates[i].rotation.y = i*1.3; }
      if (last < 6 && n){ on(st.star, hx, hy + .1 + n*GAP, hz).scale.setScalar(.6 + last*.13 + stage*.12); late.push(st.star);
        var ym = st.yen[PRICE[n - 1]]; on(ym, bX*(stage === 3 ? .9 : .55), hy + .4 + n*GAP + last*.06, bZ*(stage === 3 ? .9 : .55)).scale.setScalar(back(k(last, 0, 4))*(1 + stage*.12)); late.push(ym); }
      // 合計の値段（速くなるほど赤く）
      var total = 0; for (i = 0; i < n; i++) total += PRICE[i];
      if (n) api.ui('bill', '¥' + yen(total), 'big', 80, 16, { color: stage === 3 ? '#ff5964' : '#ffffff', scale: last < 5 ? 1.35 - last*.07 : 1, rot: -4 });
      api.ui('lap', stage === 1 ? '(っ’-‘)╮ =🍣' : stage === 2 ? '(っ’-‘)╮ =🍣🍣' : '(っ’-‘)╮ =🍣🍣🍣!!', 'mid', 20, 14, { rot: -3, scale: stage === 3 ? 1.15 + Math.sin(f*.9)*.05 : 1 });
      // カメラ：真上（ゆっくり回る。当たるたびに少し寄る）→ 3 段目は回りながら降りて塔の高さを見せる
      var roll = .5 + (f - 120)*.006, u3 = sm(k(f, 225, 270)), punch = last < 6 ? (1 - last/6)*(.25 + stage*.12) : 0;
      var d = lp(.02, 8.2, u3), hg = lp(10.8, 2.6, u3) - punch*(1 - u3), al = roll + u3*1.3;
      cam(Math.sin(al)*d, hg, Math.cos(al)*d, 0, lp(0, 1.7, u3), 0, lp(40, 34, u3));
      if (last < 4){ shx += (rnd(f, 5) - .5)*.05*stage; shy += (rnd(f, 6) - .5)*.05*stage; }
      for (i = 0; i < HITS.length; i++) (function(i){ snd(HITS[i], function(){ api.hit(i < 6 ? 'lt' : i < 13 ? 'md' : 'hv'); api.sfx('cursor'); if (i === 6) api.flash(1); }); })(i);
      snd(121, function(){ api.sfx('cutin'); });
      snd(272, function(){ api.sfx('slip'); });
    }

    /* ---------- 276 以降：回るレーンの世界を正面から ---------- */
    else {
      on(st.floor, 0, .012, 0); on(st.ring, 0, .03, 0); on(st.rimIn, 0, .05, 0); on(st.rimOut, 0, .05, 0); on(st.counter, 0, .04, 0);
      st.floor.rotation.z = st.ring.rotation.z = st.rimIn.rotation.z = st.rimOut.rotation.z = st.counter.rotation.z = 0;
      for (i = 0; i < st.rmarks.length; i++){ var mb = PI/2 + i*PI/10; on(st.rmarks[i], Math.sin(mb)*R, .04, Math.cos(mb)*R).rotation.y = mb; }
      for (i = 0; i < st.deco.length; i++){ var db = PI/2 + (i + 1)*2*PI/10; if (i !== 4){ on(st.deco[i], Math.sin(db)*R, .07, Math.cos(db)*R); late.push(st.deco[i].userData.t); } }
      var N = HITS.length;
      api.place(B, R, .1, -1); api.pose(B, 'hitH'); head(B); var base = st.v.y + .2, top = base + N*GAP;   // 塔の根もと（頭の上）

      /* ---- 276〜312：無音。急停止して塔がしなる。「お会計」 ---- */
      if (f < FIN){
        var q = f - 276, sway = Math.sin(q*.42)*Math.exp(-q/16)*.9 + Math.sin(q*.13)*.05;
        on(st.dish, R, .075, 0);
        api.place(B, R, .1, -1); api.pose(B, 'hitH'); B.obj.rotation.z = -sway*.12; head(B); hx = st.v.x;
        for (i = 0; i < N; i++){ var hh = (i + 1)/N; on(st.plates[i], hx + sway*hh*hh, base + i*GAP - Math.abs(sway)*hh*hh*.25, 0).rotation.z = -sway*hh*.6; st.plates[i].rotation.y = i*1.3; }
        api.place(A, 0, .04, 1); if (q < 12) api.pose(A, 'guard'); else { api.pose(A, 'orderH'); A.obj.visible = blink || q < 22; }
        if (q >= 12){ var sg = back(k(q, 12, 20)); on(st.sign, 1.05, 1.5 + (1 - sg)*.3, .35).scale.setScalar(sg); st.sign.rotation.z = (1 - sg)*.5 - .06; }
        cam(1.5, 2.0, 11.4 - q*.02, 1.5, 1.95, 0, 28);
        api.ui('bill', '¥' + yen(11580), 'big', 27, 80, { size: 'clamp(40px,7vw,80px)', color: '#ff5964', rot: -4, alpha: q < 12 ? 0 : 1, scale: q < 12 ? 1 : 1.5 - back(k(q, 12, 20))*.5 });
      }

      /* ---- 312〜424：決め ---- */
      else {
        var g = f - FIN, stop = f >= IMP && f < REL, after = f >= REL, r = f - REL;
        // 巨大🍣の高さ（底）：落ちる → 塔を押しつぶす → 着弾
        var yi = .1 + (base - .3)*.58 + .16;      // つぶれた相手の頭の高さ
        var yb = f < 326 ? 10.5 - (10.5 - top)*Math.pow(k(f, FIN, 326), 2) : f < IMP ? lp(top, yi, k(f, 326, IMP)) : yi;
        // 影が広がって予告する
        if (f < IMP){ on(st.shadow, R, .09, 0).scale.setScalar(.3 + k(f, FIN, IMP)*1.6); }
        // 相手
        var bs = f < IMP ? 0 : stop ? 1 : 0, ba = stop ? .16*(1 - (f - IMP)/26) : 0;
        if (!after){
          on(st.dish, R, .075, 0);
          api.place(B, R + (rnd(f, 1) - .5)*2*ba, .1, -1); api.pose(B, 'hitH');
          if (stop) B.obj.scale.set(1.35, .58, 1.35); else B.obj.rotation.z = Math.sin(g*.9)*.05;
        }
        // 皿：つぶされて横へはじける → 止めのあと飛び散る
        for (i = 0; i < N; i++){
          var py0 = base + i*GAP, sd = (i % 2 ? 1 : -1), sqz = Math.max(0, py0 - (yb - .05)), pxx = R + sd*sqz*(.5 + rnd(i, 4)*.9), pyy = Math.min(py0, yb - .05 - (N - 1 - i)*.012);
          if (!after){ on(st.plates[i], pxx + (stop ? (rnd(f, i + 9) - .5)*.05 : Math.sin(g*.8 + i)*.01*i), Math.max(.6, pyy), sd*sqz*.2).rotation.z = sd*Math.min(1.2, sqz*.8); }
          else { var vx = sd*(2.5 + rnd(i, 5)*5.5), vy = 4 + rnd(i, 6)*6, vz = (rnd(i, 7) - .3)*5, tt = r/60, yy = Math.max(.6, pyy) + vy*tt - 18*tt*tt, land = yy < .1;
            on(st.plates[i], pxx + vx*tt, land ? .1 : yy, sd*sqz*.2 + vz*tt).rotation.z = land ? 0 : r*.5*sd; }
          st.plates[i].rotation.y = i*1.3;
        }
        // 巨大🍣：落下 → 着弾でつぶれる → 煙のむこうで「相手がネタ」に入れ替わる
        if (!after){
          var sqs = stop ? 1 - .22*Math.exp(-(f - IMP)/5) : 1, tilt = f < IMP ? .16 - k(f, FIN, IMP)*.16 : 0;
          on(st.shari, R + (stop ? (rnd(f, 2) - .5)*.05 : 0), yb + .4*sqs, 0).scale.set(2 - sqs, sqs, 2 - sqs); st.shari.rotation.z = tilt;
          on(st.neta, R + (stop ? (rnd(f, 2) - .5)*.05 : 0), yb + .8*sqs + .14, 0).scale.set(2 - sqs, sqs, 2 - sqs); st.neta.rotation.z = tilt;
        } else {
          var bo = r < 20 ? 1 + Math.sin(r*.5)*.28*Math.exp(-r/7) : 1, ly = .17;
          on(st.gdish, R, .1, 0).scale.set(2 - bo, 1, 2 - bo);
          on(st.shari, R, ly + .4*bo, 0).scale.set(2 - bo, bo, 2 - bo);
          var nt = r/60; on(st.neta, R + 2.2*nt*3, ly + .95 + 9*nt - 14*nt*nt, -1 - nt*4).rotation.z = -r*.21;   // 本物のネタは飛んでいく
          if (st.neta.position.y < -1) st.neta.visible = false;
          api.place(B, R - .05, ly + .8*bo + .02, -1); api.pose(B, 'down');
          on(st.nori, R + .05, ly + .8*bo - .02, 0);
        }
        // 着弾の印：止めの間も回して広げる（明暗のトゲ + 輪）
        if (f >= IMP && f < REL + 3){ var bt = f - IMP; on(st.burst, R, 1.05, .7).scale.setScalar((bt < 3 ? .5 + bt*.2 : 1.1 + Math.sin(bt*1.3)*.06)*(f >= REL ? 1.5 : 1));
          on(st.shock, R, .12, 0).scale.setScalar(1 + bt*.32); st.shock.material.opacity = Math.max(0, .9 - bt/28); }
        // 煙：止めが明けたら広がって、すぐ収まる
        if (after && r < 26) for (i = 0; i < st.smoke.length; i++){ var sa = i*PI/6 + rnd(i, 8), sr = eo(k(r, 0, 12))*(1.2 + rnd(i, 9)*1.1), ss = r < 8 ? r/8 : Math.max(0, 1 - (r - 8)/18); on(st.smoke[i], R + Math.cos(sa)*sr, .5 + Math.abs(Math.sin(sa))*sr*.8 + r*.012, .6 + rnd(i, 10)*.5).scale.setScalar(Math.max(.001, ss*(1 + rnd(i, 11)*.6))); }
        // ぺこち：見上げてびっくり → 止めのあと差し出す「へいおまち」→ 照れる
        api.place(A, 0, .04, 1);
        if (r < 8) api.pose(A, 'block'); else if (r < 30) api.pose(A, 'guard', 'orderH', k(r, 26, 30)); else if (r < 58) api.pose(A, 'orderH'); else { api.pose(A, 'laughW'); A.obj.visible = blink || r < 62; }
        if (r >= 58){ on(st.tere, 0, HA + .36 + Math.sin(f*.3)*.03, .3).scale.setScalar(back(k(r, 58, 66))*1.2); late.push(st.tere); }
        // カメラ：あおりで落下を見せる → 着弾は真横から寄る → 引いて全体
        if (f < IMP){ var fa = k(f, FIN, IMP); cam(1.0, .4, 5.4, R - .2, lp(5.0, 1.8, fa*fa), 0, 46); }
        else if (!after){ cam(R - .5, 1.2, 6.0 + (f - IMP)*.03, R - .1, 1.15, 0, 30); }
        else { var pb = eo(k(r, 0, 20)); cam(lp(R - .5, 1.35, pb), lp(1.2, 1.5, pb), lp(6.6, 9.2, pb) - k(r, 20, 74)*.7, lp(R - .1, 1.35, pb), lp(1.15, 1.15, pb), 0, lp(30, 28, pb)); }
        quake(IMP, 10, .16, 'y'); quake(IMP + 10, 16, .13, 'x'); quake(REL, 10, .07, 'y');
        // 文字
        if (stop && f - IMP < 16) api.ui('don', 'ドン！！', 'big', 34, 30, { rot: 6, scale: 2.2 - back(k(f - IMP, 0, 6))*.9, color: '#ffe14d' });
        if (r >= 30 && r < 74) api.ui('hei', 'へいおまち', 'line', 46, 50, { scale: 1.9 - back(k(r, 30, 37))*.5, rot: -3 });
        if (r >= 46) api.ui('dm', '特上一周 -' + dmg, 'big', 50, 20, { size: 'clamp(44px,8vw,92px)', rot: -3, scale: 2 - back(k(r, 46, 54)) });
        // 音：落ちてくる笛 → 着弾（止めの間に主な音が終わる）→ 皿が散る → へいおまち
        snd(FIN, function(){ api.sfx('whistle_fall'); });
        snd(IMP, function(){ api.hit('hv'); api.sfx('explosion'); api.flash(4); });
        snd(REL, function(){ api.sfx('sword_clang'); api.flash(2); });
        snd(REL + 8, function(){ api.sfx('bounce'); });
        snd(REL + 30, function(){ api.sfx('elevator_ding'); });
        snd(REL + 46, function(){ api.sfx('chime'); });
      }
    }

    api.cam(cx + shx, cy + shy, cz, tx + shx, ty + shy, tz, fov);
    for (i = 0; i < late.length; i++) if (late[i]) api.face(late[i]);
    if (st.burst.visible){ api.face(st.burst); st.burst.rotateZ((f - IMP)*.11); }
  },

  clear: function(api, st){ if (st && st.all) for (var i = 0; i < st.all.length; i++) st.all[i].visible = false; }
};
})();
