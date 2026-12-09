/* pekochi の3本技の演出「特上一周」（SUPER-CONTRACT.md の形で登録する）
   10 カット・600F（等倍 60fps で 10 秒）。1 カットは 45F 以上。切り替えで見せず、1 カットの中でカメラをゆっくり動かす。
   絵コンテ（カットイン → つかみ → 3 段でエスカレート → 無音の溜め → 決め）はそのまま。
   ── カットイン（屋上）
     k1    0〜 45  あおりの顔アップへゆっくり寄る。(°д° )!! がドン
   ── つかみ（屋上がレーンになる）
     k2   45〜105  肩ごし。指さす → レーンが走る → 相手の足もとに大皿。カメラはじわっと上がって引く
     k3  105〜162  横から。照れるぺこち（半透明）、相手が流されていくのに並走 → 空へ振って白
   ── 一周（寿司の空間。3 段で速く、低く、赤く）
     k4  162〜268  真上。ゆっくり回りながら降りていく。1 段目 2 発、2 段目 4 発
     k5  268〜330  真っ赤。レーンに乗ったカメラで相手を正面から。8 発。最後に引いて全景、急ブレーキ
   ── 無音の溜め（暗転からスポット）
     k6  330〜384  引きの 2 人。塔だけがしなり、「お会計」の札が相手の顔の前へ
     k7  384〜429  ぺこちの照れ顔の寄り。¥11,580。奥で相手に影が落ちる
   ── 決め（finishF = 429。ここからだけで成り立つ）
     k8  429〜497  正面の引きで巨大🍣が降ってくる → 453 着弾（20F の止め、ズームの一撃、背景の明暗交互、縦→横の揺れ）→ 皿が飛び散り、カメラは弾かれて引く
     k9  497〜545  握りになった相手を低く → 高く回り込む。「へいおまち」
     k10 545〜600  2 人の引き。「特上一周 -400」(*´艸`)
   draw は f だけからすべてを決める。音は api.cross で 1 回だけ。 */
(function(){
var PI = Math.PI, LEN = 600, FIN = 429, IMP = 453, REL = 473;
var F_GRAB = 45, F_FLOW = 105, L0 = 162, F_RED = 268, F_SIL = 330, F_TERE = 384, R9 = 24, R10 = 72;   // カットの頭（R9・R10 は REL からの数）
var R = 2.7, WY = 40;                          // レーンの半径／寿司の空間の高さ（屋上の真上、別世界）
var HITS  = [176,190, 216,227,238,248, 274,281,287,293,298,303,308,313];
var PRICE = [120,120, 240,240,360,480, 600,720,840,960,1200,1500,1800,2400];
var PCOL  = ['#ffffff','#ffd23f','#ff6b6b','#5bc0eb','#7bd88f'];
var N = HITS.length, GAP = .13, TOTAL = 11580;
function cl(x, a, b){ return x < a ? a : x > b ? b : x; }
function k(f, a, b){ return cl((f - a)/(b - a), 0, 1); }
function lp(a, b, t){ return a + (b - a)*t; }
function sm(t){ return t*t*(3 - 2*t); }
function eo(t){ return 1 - (1 - t)*(1 - t)*(1 - t); }
function back(t){ var c = 2.4, u = t - 1; return 1 + (c + 1)*u*u*u + c*u*u; }   // 行き過ぎて戻る
function rnd(a, b){ var x = Math.sin(a*127.1 + b*311.7)*43758.5453; return x - Math.floor(x); }
function yen(n){ return String(n).replace(/\B(?=(\d{3})+$)/g, ','); }
function lap(f){ var t = k(f, L0, F_SIL); return PI/2 - 2*PI*3*t*t; }   // 3 周して (R, 0, 0) に戻る。だんだん速く
function hitsAt(f){ var n = 0; for (var i = 0; i < N; i++) if (HITS[i] <= f) n++; return n; }

(window.FIGHT_CINE = window.FIGHT_CINE || {}).pekochi = {
  name: '特上一周', len: LEN, shortLen: 40 + LEN - FIN, finishF: FIN,

  build: function(api){
    var T = api.T, st = { all: [] }, root = new T.Group(), i; api.add(root); st.root = root;
    function reg(o){ root.add(o); st.all.push(o); return o; }
    function mat(c){ return api.box(.01, .01, .01, c).material.clone(); }
    function cyl(rt, rb, h, c, seg){ var m = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg || 20), mat(c)); m.castShadow = true; return m; }
    function basic(c, op){ return new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op == null ? 1 : op, depthWrite: false, side: T.DoubleSide, fog: false }); }
    function flat(geo, c){ var m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: c, fog: false })); m.rotation.x = -PI/2; return m; }
    st.v = new T.Vector3(); st.fw = new T.Vector3(); st.upv = new T.Vector3(); st.rt = new T.Vector3(); st.dc = new T.Object3D();
    // 屋上のまっすぐなレーン（つかみ）
    st.belt = reg(new T.Group()); st.belt.add(api.box(26, .05, 1.0, '#5b6477'));
    var e1 = api.box(26, .07, .06, '#e9c9a0'), e2 = api.box(26, .07, .06, '#e9c9a0'); e1.position.z = .53; e2.position.z = -.53; st.belt.add(e1); st.belt.add(e2);
    st.marks = []; for (i = 0; i < 16; i++) st.marks.push(reg(api.box(.08, .012, .9, '#7c869c')));
    // 寿司の空間：背景の球・床・回るレーン（色は場面ごとに塗り替える）
    st.sky = reg(new T.Mesh(new T.SphereGeometry(32, 24, 16), new T.MeshBasicMaterial({ color: '#ffe9b8', side: T.BackSide, fog: false })));
    st.floor = reg(flat(new T.CircleGeometry(30, 48), '#fff6dc'));
    st.ring = reg(flat(new T.RingGeometry(R - .5, R + .5, 64), '#5b6477'));
    st.rimIn = reg(flat(new T.RingGeometry(R - .62, R - .5, 64), '#c99a5b'));
    st.rimOut = reg(flat(new T.RingGeometry(R + .5, R + .62, 64), '#c99a5b'));
    st.counter = reg(flat(new T.CircleGeometry(R - .62, 48), '#f3d9ae'));
    st.rmarks = []; for (i = 0; i < 20; i++){ var rm = new T.Mesh(new T.BoxGeometry(.9, .012, .07), new T.MeshBasicMaterial({ color: '#7c869c', fog: false })); st.rmarks.push(reg(rm)); }
    st.spot = []; for (i = 0; i < 2; i++) st.spot.push(reg(flat(new T.CircleGeometry(1, 40), '#fff3c4')));
    // レーンを流れる飾りの皿
    st.deco = []; for (i = 0; i < 9; i++){ var dg = reg(new T.Group()); dg.add(cyl(.2, .15, .04, PCOL[(i + 1) % 5])); var su = api.text('🍣', .3, '#ffffff', null); su.position.y = .2; dg.add(su); dg.userData.t = su; st.deco.push(dg); }
    // 相手が乗る大皿
    st.dish = reg(new T.Group()); st.dish.add(cyl(.6, .48, .08, '#ffffff', 28)); var dr = cyl(.63, .6, .03, '#ffd23f', 28); dr.position.y = .012; st.dish.add(dr);
    // 頭に積む皿
    st.plates = []; for (i = 0; i < N; i++){ var pl = reg(new T.Group()); pl.add(cyl(.3, .22, .06, PCOL[i % 5], 20)); var pr = cyl(.31, .3, .02, i % 2 ? '#e8434f' : '#1b2130', 20); pr.position.y = .012; pl.add(pr); st.plates.push(pl); }
    // 投げる🍣・当たりの星・値段
    st.shots = []; for (i = 0; i < 3; i++) st.shots.push(reg(api.text('🍣', .5, '#ffffff', null)));
    st.star = reg(new T.Group()); var sk = api.text('✸', 1.05, '#1b2130', null); sk.renderOrder = 11; st.star.add(sk); var sy = api.text('✸', .82, '#ffe14d', null); sy.position.z = .02; sy.renderOrder = 12; st.star.add(sy);
    st.yen = {}; PRICE.forEach(function(p){ if (!st.yen[p]) st.yen[p] = reg(api.text('+' + p + '円', .42, p >= 600 ? '#ffe14d' : '#ffffff', '#1b2130')); });
    // 文字
    st.kao = reg(api.text('(°д° )!!', .5, '#ffffff', '#1b2130'));
    st.tere = reg(api.text('(*´艸`)', .34, '#ffd1e3', '#1b2130'));
    st.q = reg(api.text('？', .5, '#ffffff', '#1b2130'));
    st.title = {};
    // お会計の札
    st.sign = reg(new T.Group()); var sb = api.box(1.0, .5, .04, '#ffffff'), stx = api.text('お会計', .3, '#1b2130', null); stx.position.z = .03; var stick = api.box(.05, .7, .04, '#c99a5b'); stick.position.y = -.55; st.sign.add(sb); st.sign.add(stx); st.sign.add(stick);
    // 巨大な寿司（シャリとネタは別々に動く）
    st.shari = reg(api.box(1.9, .8, 1.1, '#fffaf0'));
    st.neta = reg(new T.Group()); st.neta.add(api.box(2.4, .3, 1.3, '#ff7a4d')); for (i = 0; i < 4; i++){ var ln = api.box(.09, .31, 1.31, '#ffd3bd'); ln.position.x = -.8 + i*.55; ln.rotation.y = .35; st.neta.add(ln); }
    st.nori = reg(api.box(.42, .62, 1.2, '#1b2130'));
    st.gdish = reg(new T.Group()); st.gdish.add(cyl(1.5, 1.2, .1, '#ffd23f', 32)); var gr = cyl(1.56, 1.5, .04, '#e8434f', 32); gr.position.y = .02; st.gdish.add(gr);
    st.shadow = reg(new T.Mesh(new T.CircleGeometry(1, 32), basic('#1b2130', .4))); st.shadow.rotation.x = -PI/2;
    // 着弾の印：明暗のトゲと輪（止めの間も動かす）
    st.burst = reg(new T.Group()); for (i = 0; i < 10; i++){ var sp = new T.Mesh(new T.PlaneGeometry(i % 2 ? .1 : .16, i % 2 ? 1.0 : 1.4), basic(i % 2 ? '#1b2130' : '#ffe14d')); sp.geometry.translate(0, 1.75 + (i % 2 ? .1 : .3), 0); sp.rotation.z = i*PI/5; sp.position.z = i % 2 ? 0 : .01; st.burst.add(sp); }
    st.shock = reg(new T.Mesh(new T.RingGeometry(.82, 1, 40), basic('#ffffff', .9))); st.shock.rotation.x = -PI/2;
    st.smoke = []; for (i = 0; i < 9; i++) st.smoke.push(reg(api.sphere(.3, i % 3 ? '#f3efe6' : '#8b8f9d')));
    st.glints = []; for (i = 0; i < 4; i++) st.glints.push(reg(api.text('✦', .4, '#ffffff', '#ffcf3a')));
    // カメラに貼る物：黒帯・集中線・流線（いちばん手前に描く）
    function hud(m, ro){ m.material.depthTest = false; m.renderOrder = ro; m.frustumCulled = false; return m; }
    st.bars = [reg(hud(new T.Mesh(new T.PlaneGeometry(8, 2), basic('#000000')), 40)), reg(hud(new T.Mesh(new T.PlaneGeometry(8, 2), basic('#000000')), 40))];
    st.focus = reg(new T.Group()); for (i = 0; i < 30; i++){ var fl = hud(new T.Mesh(new T.PlaneGeometry(.012 + rnd(i, 1)*.03, 1.6), basic(i % 3 ? '#ffffff' : '#1b2130', .9)), 30); fl.geometry.translate(0, 1.15 + rnd(i, 2)*.25, 0); fl.rotation.z = i*PI*2/30 + rnd(i, 3)*.12; st.focus.add(fl); }
    st.streak = reg(new T.Group()); for (i = 0; i < 18; i++){ var sl = hud(new T.Mesh(new T.PlaneGeometry(1, .008 + rnd(i, 4)*.012), basic(i % 3 ? '#ffffff' : '#1b2130', .85)), 30); st.streak.add(sl); }
    return st;
  },

  draw: function(api, st, f, A, B, o){
    var T = api.T, i, n, t, dmg = (o && o.dmg) || 400, nm = (o && o.name) || '特上一周';
    for (i = 0; i < st.all.length; i++) st.all[i].visible = false;
    function on(m, x, y, z){ m.visible = true; m.position.set(x, y, z); m.rotation.z = 0; m.scale.set(1, 1, 1); return m; }
    function flatOn(m, x, y, z, c){ m.visible = true; m.position.set(x, y, z); m.scale.set(1, 1, 1); if (c) m.material.color.set(c); return m; }
    function snd(F0, fn){ if (api.cross(F0) && f - F0 < 6) fn(); }
    function head(F){ F.obj.updateMatrixWorld(true); F.J.head.getWorldPosition(st.v); return st.v; }
    var cx = 0, cy = 1.35, cz = 6.2, tx = 0, ty = 1, tz = 0, fov = 28, shx = 0, shy = 0, late = [];
    function cam(a, b, c, d, e, g, v){ cx = a; cy = b; cz = c; tx = d; ty = e; tz = g; fov = v; }
    function quake(F0, len, amp, axis){ if (f < F0 || f >= F0 + len) return; var a = amp*(1 - (f - F0)/len)*(.6 + .4*rnd(f, 3))*((f & 1) ? 1 : -1); if (axis === 'y') shy += a; else shx += a; }
    var blink = (f % 6) < 3;                                  // 照れて半透明（ちらつき）
    var bars = k(f, 0, 6)*(1 - k(f, LEN - 20, LEN - 8)), focus = 0, focusDark = 0, streak = 0, streakRot = 0;
    var hx, hy, hz;

    // 寿司の空間をまとめて置く（ph＝レーンの回り、色は場面ごと）
    function world(ph, sky, floor, ringC, counterC, skip){
      flatOn(st.sky, 0, WY, 0, sky);
      flatOn(st.floor, 0, WY + .012, 0, floor); flatOn(st.ring, 0, WY + .03, 0, ringC || '#5b6477'); flatOn(st.rimIn, 0, WY + .05, 0); flatOn(st.rimOut, 0, WY + .05, 0); flatOn(st.counter, 0, WY + .04, 0, counterC || '#f3d9ae');
      for (var j = 0; j < st.rmarks.length; j++){ var ma = ph + j*PI/10; on(st.rmarks[j], Math.sin(ma)*R, WY + .04, Math.cos(ma)*R).rotation.y = ma; }
      for (j = 0; j < st.deco.length; j++){ if (j === skip) continue; var da = ph + (j + 1)*2*PI/10; on(st.deco[j], Math.sin(da)*R, WY + .07, Math.cos(da)*R); late.push(st.deco[j].userData.t); }
    }
    // 皿の塔（n 枚。根もとは頭の上）
    function tower(n, bx, by, bz, sway, drop){
      for (var j = 0; j < n; j++){ var hh = (j + 1)/N, age = drop ? f - HITS[j] : 99, dy = age < 5 ? (1 - age/5)*.7 : 0, sq = age >= 5 && age < 9 ? 1 - Math.sin((age - 5)/4*PI)*.35 : 1;
        var p = on(st.plates[j], bx + sway*hh*hh, by + j*GAP + dy - Math.abs(sway)*hh*hh*.25, bz); p.scale.set(2 - sq, sq, 2 - sq); p.rotation.z = -sway*hh*.6; p.rotation.y = j*1.3; }
    }

    /* ================= k1 カットイン（屋上）：あおりの顔アップへ寄る ================= */
    if (f < F_GRAB){
      api.place(A, -.8, 0, 1); if (f < 4) api.pose(A, 'guard'); else api.pose(A, 'guard', 'hitH', .78 + Math.sin(f*.5)*.02);
      api.place(B, 6, 0, -1); api.pose(B, 'guard'); head(A); hx = st.v.x; hy = st.v.y;
      var e1 = eo(k(f, 0, 8)); t = k(f, 8, F_GRAB);
      cam(hx + 1.9 - .35*e1 - t*.15, hy - .95, 2.5 - .75*e1 - t*.2, hx + .42, hy + .22, 0, 40);     // すっと寄って、あとはじわっと
      if (f >= 4){ var ks = f < 10 ? back(k(f, 4, 10)) : 1 + Math.sin(f*.4)*.02;
        on(st.kao, hx + .7 + (rnd(f, 1) - .5)*.04*(f < 12 ? 1 : 0), hy + .62, -.5).scale.setScalar(ks*1.25); st.kao.userData.rz = .1; late.push(st.kao); }
      focus = .6*k(f, 2, 7); focusDark = 1;
      snd(1, function(){ api.sfx('cutin'); });
      snd(4, function(){ api.hit('parry'); api.flash(2); });
      quake(4, 6, .05, 'y');
    }

    /* ================= つかみ（屋上がレーンになる） ================= */
    else if (f < L0){
      var s = f - F_GRAB, u = f - F_FLOW, bw = eo(k(s, 12, 26)), flow = u < 10 ? 0 : 4.9*Math.pow((u - 10)/42, 3), slide = Math.max(0, s - 12)*.02 + flow, bx = 1.5 + flow;
      on(st.belt, 0, .03, .05).scale.set(Math.max(.001, bw), 1, 1);
      for (i = 0; i < st.marks.length; i++){ var mx = ((i*1.7 + slide) % 26 + 26) % 26 - 13; if (Math.abs(mx) < 13*bw) on(st.marks[i], mx, .062, .05); }
      for (i = 0; i < 7; i++){ var dx = ((i*3.7 + 1.2 + slide) % 26 + 26) % 26 - 13; if (Math.abs(dx) < 13*bw && Math.abs(dx - bx) > .9){ on(st.deco[i], dx, .08, .05); late.push(st.deco[i].userData.t); } }
      var hop = s >= 30 && s < 42 ? Math.sin((s - 30)/12*PI)*.3 : 0, ds = s < 30 ? 0 : back(k(s, 30, 38));
      if (ds > 0) on(st.dish, bx, .075, .05).scale.set(ds, 1, ds);
      api.place(B, bx, .1*Math.min(1, ds) + hop, u < 14 ? -1 : 1);
      api.pose(B, s < 5 ? 'guard' : s < 12 ? 'hitH' : s < 30 ? 'guard' : s < 46 ? 'hitH' : u < 14 ? 'guard' : ((f >> 2) & 1) ? 'hitL' : 'hitH');
      if (s >= 5 && s < 10) B.obj.position.x += (rnd(f, 1) - .5)*.06;
      if (u >= 14) B.obj.rotation.z = Math.sin(f*.8)*.14;
      api.place(A, -.8, 0, 1);
      if (u < 0) api.pose(A, 'onigW', 'orderH', k(s, 0, 2)); else { api.pose(A, 'laughW'); A.obj.visible = blink; }
      head(A); var ahx = st.v.x, ahy = st.v.y;
      if (u < 0){           // k2 肩ごし。指さす → レーンが走る → 大皿。カメラはじわっと上がって引く
        t = sm(k(s, 0, 60));
        cam(-2.25 - t*.2, ahy + .2 + t*.3, 1.25 + t*.3, 1.3, 1.0 - t*.3, 0, 34);
        if (s >= 5){ head(B); on(st.q, st.v.x - .05, st.v.y + .36 + Math.sin(f*.3)*.02, .2).scale.setScalar(back(k(s, 5, 10))*.9); late.push(st.q); }
        snd(F_GRAB + 1, function(){ api.sfx('harisen_swing'); });
        snd(F_GRAB + 5, function(){ api.sfx('cursor'); });
        snd(F_GRAB + 13, function(){ api.sfx('harisen_swing'); }); snd(F_GRAB + 19, function(){ api.sfx('step'); });
        snd(F_GRAB + 30, function(){ api.sfx('elevator_ding'); api.hit('lt'); });
        quake(F_GRAB + 30, 5, .04, 'y');
      } else {              // k3 横から。照れるぺこち → 流される相手に並走 → 空へ振って白
        var w3 = k(u, 45, 57);
        cam(.2 + flow*.8, 1.2 + w3*w3*2, 5.4 + flow*.3, .35 + flow*.8 + w3*3, 1.0 + w3*w3*14, 0, 30 + w3*14);
        on(st.tere, ahx + .1, ahy + .46 + Math.sin(f*.3)*.02, 0).scale.setScalar(back(k(u, 2, 10))*1.1); late.push(st.tere);
        streak = .9*k(u, 14, 26)*(1 - w3); streakRot = PI/2*w3;
        if (u >= 48) api.tint('#ffffff', k(u, 48, 56));
        snd(F_FLOW + 1, function(){ api.sfx('chime'); });
        snd(F_FLOW + 14, function(){ api.sfx('slip'); });
        snd(F_FLOW + 45, function(){ api.sfx('whistle_fall'); });
      }
    }

    /* ================= 一周（寿司の空間） ================= */
    else if (f < F_SIL){
      var ph = lap(f), bX = Math.sin(ph)*R, bZ = Math.cos(ph)*R, stage = f < L0 + 48 ? 1 : f < F_RED ? 2 : 3;
      n = hitsAt(f); var last = n ? f - HITS[n - 1] : 99, next = n < N ? HITS[n] - f : 99;
      var red = stage === 3, pulse = red ? ((f >> 3) & 1) : 0;
      world(ph, red ? (pulse ? '#e8434f' : '#c9303f') : '#ffe9b8', red ? '#ffc9bf' : '#fff6dc');
      // 相手：大皿ごと回る。当たったら震える
      var amp = last < 6 ? (.05 + stage*.035)*(1 - last/6) : 0, jx = (rnd(f, 1) - .5)*2*amp, jz = (rnd(f, 2) - .5)*2*amp;
      on(st.dish, bX, WY + .075, bZ);
      api.place(B, bX + jx, WY + .1, 1, 1, bZ + jz); B.obj.rotation.y = stage < 3 ? ph - PI/2 : ph - PI/2 + Math.sin(f*.9)*.5;
      api.pose(B, last < 7 ? ((n & 1) ? 'hitH' : 'hitL') : stage === 3 ? 'hitH' : 'guard');
      if (stage === 3) B.obj.rotation.z = Math.sin(f*.7)*.1;
      // ぺこち：真ん中から投げる。構えは瞬時、投げたあとは余韻
      api.place(A, 0, WY + .04, 1); A.obj.rotation.y = Math.atan2(bX, bZ);
      api.pose(A, next <= 9 && next > 4 ? 'onigW' : (next <= 4 || last < 5) ? 'decoH' : 'guard');
      head(B); hx = st.v.x; hy = st.v.y + .2; hz = st.v.z;
      // 🍣：当たる瞬間の相手の位置へまっすぐ飛ぶ
      for (i = 0; i < N; i++){ var h = HITS[i], fl = stage === 3 ? 6 : 9; if (f >= h - fl && f < h){ var hp = lap(h), uu = (f - (h - fl))/fl, s3 = st.shots[i % 3]; on(s3, lp(0, Math.sin(hp)*R, uu), WY + lp(1.15, hy - WY - .45, uu) + Math.sin(uu*PI)*.5, lp(0, Math.cos(hp)*R, uu)).scale.setScalar(1 + uu*.5); late.push(s3); } }
      tower(n, hx, hy, hz, Math.sin(f*.5)*.05*(stage === 3 ? 2.2 : 1)*(n/N), 1);
      if (last < 6 && n){ on(st.star, hx, hy + .1 + n*GAP, hz).scale.setScalar(.6 + last*.13 + stage*.12); late.push(st.star); }
      if (stage < 3 && n && last < 10){ var ym = st.yen[PRICE[n - 1]]; on(ym, bX*.55, hy + .45 + n*GAP + last*.05, bZ*.55).scale.setScalar(back(k(last, 0, 4))*(1 + stage*.12)); late.push(ym); }   // 値段は次の 1 発まで出しておく（真っ赤の段は合計だけ）
      // カメラ
      var punch = last < 6 ? (1 - last/6)*(.3 + stage*.15) : 0;
      if (f < F_RED){       // k4 真上。ゆっくり回りながら降りて、相手の方へ少し寄る
        var t4 = sm(k(f, L0, F_RED)), r4 = .5 + (f - L0)*.006, fol = .35*t4;
        cam(bX*fol + Math.sin(r4)*.02, WY + lp(11, 8.8, t4) - punch*(1 + .4*t4), bZ*fol + Math.cos(r4)*.02, bX*fol, WY, bZ*fol, 40);
        if (f < L0 + 6) api.tint('#ffffff', 1 - k(f, L0, L0 + 6));
        snd(L0 + 1, function(){ api.sfx('cutin'); });
      } else {              // k5 真っ赤。レーンに乗ったカメラで相手を正面から。最後は引いて全景（急ブレーキ）
        t = k(f, F_RED, F_SIL); var out = eo(k(f, F_SIL - 14, F_SIL)), ra = ph - lp(.8, .55, sm(t)), rr = R + lp(.7, 1.9, sm(t)) + out*2.6;
        cam(Math.sin(ra)*rr, WY + 1.2 + t*1.0 + out*1.4, Math.cos(ra)*rr, hx, hy - .4 + n*GAP*.22 + out*.3, hz, 50 - punch*8 - out*6);
        focus = .9*(1 - out); focusDark = 1; streak = .5;
      }
      if (last < 4){ shx += (rnd(f, 5) - .5)*.05*stage; shy += (rnd(f, 6) - .5)*.05*stage; }
      // 合計の値段（速くなるほど大きく）と、ぺこちの顔文字
      var total = 0; for (i = 0; i < n; i++) total += PRICE[i];
      if (n) api.ui('bill', '¥' + yen(total), 'big', 80, 22, { color: red ? '#ffe14d' : '#ffffff', scale: (last < 5 ? 1.4 - last*.08 : 1)*(red ? 1.25 : 1), rot: -4 });
      api.ui('lap', stage === 1 ? '(っ’-‘)╮ =🍣' : stage === 2 ? '(っ’-‘)╮ =🍣🍣' : '(っ’-‘)╮ =🍣🍣🍣!!', 'mid', 21, 22, { rot: -3, scale: red ? 1.15 + Math.sin(f*.5)*.04 : 1 });
      for (i = 0; i < N; i++) (function(i){ snd(HITS[i], function(){ api.hit(i < 6 ? 'lt' : i < 13 ? 'md' : 'hv'); api.sfx('cursor'); }); })(i);
      snd(F_RED, function(){ api.sfx('alarm'); api.flash(2); });
      snd(F_SIL - 6, function(){ api.sfx('slip'); });
    }

    /* ================= 無音の溜め（暗転からスポット） ================= */
    else if (f < FIN){
      var q = f - F_SIL, q7 = f - F_TERE, sway = Math.sin(q*.42)*Math.exp(-q/16)*.9 + Math.sin(q*.13)*.05;
      world(PI/2, '#0d101c', '#171b2b', '#2a3042', '#2b2a36', 4);
      flatOn(st.spot[0], R, WY + .06, 0).scale.setScalar(1.25); flatOn(st.spot[1], .6, WY + .06, 0).scale.setScalar(.9);
      on(st.dish, R, WY + .075, 0);
      api.place(B, R, WY + .1, -1); api.pose(B, 'hitH'); B.obj.rotation.z = -sway*.12; head(B); hx = st.v.x; hy = st.v.y + .2;
      tower(N, hx, hy, 0, sway, 0);
      api.place(A, .6, WY + .04, 1); if (q < 6) api.pose(A, 'guard'); else if (q7 < 0) api.pose(A, 'orderH'); else { api.pose(A, 'laughW'); A.obj.visible = (f % 4) < 3; }
      head(A); var sx = st.v.x, sy = st.v.y;
      if (q >= 6 && q7 < 0){ t = back(k(q, 6, 15)); on(st.sign, lp(R - 2.4, R - .9, t), hy - .28, .25).scale.setScalar(1.25); st.sign.rotation.z = (1 - t)*.5 - .06; }   // 「お会計」の札（寄りのカットでは相手が隠れるので出さない）
      if (q7 >= 20) on(st.shadow, R, WY + .1, 0).scale.setScalar(.3 + k(q7, 20, 34)*.5);
      if (q7 < 0){          // k6 引きの 2 人。塔だけがしなり、札が相手の顔の前へ。じわっと寄る
        t = q/(F_TERE - F_SIL);
        cam(lp(1.5, 1.9, t), WY + 2.0, 9.6 - t*1.0, 1.8, WY + 2.0, 0, 28);
      } else {              // k7 ぺこちの照れ顔の寄り。奥で相手に影が落ちる
        t = k(f, F_TERE, FIN);
        cam(sx - 1.15 + t*.2, sy + .05, 1.55 - t*.2, sx + .35, sy + .02, 0, 30);
        on(st.tere, sx + .25, sy + .3, -.3).scale.setScalar(back(k(q7, 2, 10))*.6); late.push(st.tere);
        api.ui('bill', '¥' + yen(TOTAL), 'big', 70, 30, { size: 'clamp(40px,7vw,80px)', color: '#ffe14d', rot: -4, alpha: q7 < 4 ? 0 : 1, scale: q7 < 4 ? 1 : 1.7 - back(k(q7, 4, 12))*.7 });
      }
    }

    /* ================= 決め ================= */
    else {
      var stop = f >= IMP && f < REL, after = f >= REL, r = f - REL, g = f - IMP;
      var bright = stop ? ((g >> 1) & 1) : 0;
      world(PI/2, f < IMP ? '#0d101c' : stop ? (bright ? '#ffe14d' : '#1b2130') : '#ffe9b8', f < IMP ? '#171b2b' : stop ? (bright ? '#ffffff' : '#3a3f52') : '#fff6dc', f < IMP ? '#2a3042' : null, f < IMP ? '#2b2a36' : null, 4);
      if (f < IMP) flatOn(st.spot[0], R, WY + .06, 0).scale.setScalar(1.25);
      api.place(B, R, WY + .1, -1); api.pose(B, 'hitH'); head(B); var base = st.v.y + .2, top = base + N*GAP;
      var yi = WY + .1 + (base - WY - .3)*.58 + .16;                    // つぶれた相手の頭の高さ
      // 巨大🍣の底の高さ：降ってくる → てっぺんに触れる → スローでめり込む → 1F で押しつぶす
      var yb = f < FIN + 12 ? lp(WY + 15, top + 3.2, k(f, FIN, FIN + 12)) : f < FIN + 18 ? lp(top + 3.2, top + .05, Math.pow(k(f, FIN + 12, FIN + 18), 2)) : f < IMP ? top + .05 - (f - FIN - 18)*.035 : yi;
      if (f < IMP) on(st.shadow, R, WY + .1, 0).scale.setScalar(.8 + k(f, FIN, IMP)*1.1);
      // 相手
      var ba = stop ? .17*(1 - g/26) : 0;
      if (!after){
        on(st.dish, R, WY + .075, 0);
        api.place(B, R + (rnd(f, 1) - .5)*2*ba, WY + .1, -1); api.pose(B, 'hitH');
        if (stop) B.obj.scale.set(1.35, .58, 1.35); else B.obj.rotation.z = Math.sin(f*.9)*.05;
      }
      // 皿：つぶされて横へはじける → 止めのあと飛び散る
      for (i = 0; i < N; i++){
        var py0 = base + i*GAP, sd = (i % 2 ? 1 : -1), sqz = Math.max(0, py0 - (yb - .05)), pxx = R + sd*sqz*(.5 + rnd(i, 4)*.9), pyy = Math.min(py0, yb - .05 - (N - 1 - i)*.012), lowY = WY + .6;
        if (!after){ on(st.plates[i], pxx + (stop ? (rnd(f, i + 9) - .5)*.05 : Math.sin(f*.8 + i)*.006*i), Math.max(lowY, pyy), sd*sqz*.2).rotation.z = sd*Math.min(1.2, sqz*.8); }
        else { var vx = sd*(2.5 + rnd(i, 5)*5.5), vy = 4 + rnd(i, 6)*6, vz = (rnd(i, 7) - .3)*5, tt = r/60, yy = Math.max(lowY, pyy) + vy*tt - 18*tt*tt, land = yy < WY + .1;
          on(st.plates[i], pxx + vx*tt, land ? WY + .1 : yy, sd*sqz*.2 + vz*tt).rotation.z = land ? 0 : r*.5*sd; }
        st.plates[i].rotation.y = i*1.3;
      }
      // 巨大🍣
      if (!after){
        var sqs = stop ? 1 - .22*Math.exp(-g/5) : 1, tilt = f < FIN + 18 ? .14*(1 - k(f, FIN, FIN + 18)) : 0, jj = stop ? (rnd(f, 2) - .5)*.05 : 0;
        on(st.shari, R + jj, yb + .4*sqs, 0).scale.set(2 - sqs, sqs, 2 - sqs); st.shari.rotation.z = tilt;
        on(st.neta, R + jj, yb + .8*sqs + .14, 0).scale.set(2 - sqs, sqs, 2 - sqs); st.neta.rotation.z = tilt;
      } else {
        var bo = r < 20 ? 1 + Math.sin(r*.5)*.28*Math.exp(-r/7) : 1, ly = WY + .17;
        on(st.gdish, R, WY + .1, 0).scale.set(2 - bo, 1, 2 - bo);
        on(st.shari, R, ly + .4*bo, 0).scale.set(2 - bo, bo, 2 - bo);
        var nt = r/60; on(st.neta, R + 6.6*nt, ly + .95 + 9*nt - 14*nt*nt, -1 - nt*4).rotation.z = -r*.21;   // 本物のネタは飛んでいく
        if (st.neta.position.y < WY - 1) st.neta.visible = false;
        api.place(B, R - .05, ly + .8*bo + .02, -1); api.pose(B, 'down');
        on(st.nori, R + .05, ly + .8*bo - .02, 0);
      }
      // 着弾の印（止めの間も回す）と煙
      if (f >= IMP && f < REL + 3){ on(st.burst, R, WY + 1.05, .7).scale.setScalar((g < 3 ? .5 + g*.2 : 1.1 + Math.sin(g*1.3)*.06)*(f >= REL ? 1.5 : 1));
        on(st.shock, R, WY + .12, 0).scale.setScalar(1 + g*.32); st.shock.material.opacity = Math.max(0, .9 - g/28); }
      if (after && r < 26) for (i = 0; i < st.smoke.length; i++){ var sa = i*PI*2/9 + rnd(i, 8), sr = eo(k(r, 0, 12))*(1.2 + rnd(i, 9)*1.1), ss = r < 8 ? r/8 : Math.max(0, 1 - (r - 8)/18); on(st.smoke[i], R + Math.cos(sa)*sr, WY + .5 + Math.abs(Math.sin(sa))*sr*.8 + r*.012, .6 + rnd(i, 10)*.5).scale.setScalar(Math.max(.001, ss*(1 + rnd(i, 11)*.6))); }
      // ぺこち
      api.place(A, .6, WY + .04, 1);
      if (r < 8) api.pose(A, 'block'); else if (r < 28) api.pose(A, 'guard'); else if (r < R10 + 14) api.pose(A, 'guard', 'orderH', k(r, 28, 31)); else { api.pose(A, 'laughW'); A.obj.visible = blink || r < R10 + 18; }
      head(A); var px = st.v.x, py = st.v.y;

      if (f < IMP){         // k8 正面の引き：巨大🍣が降ってきて、塔のてっぺんに触れる（最後はスロー）
        t = k(f, FIN, IMP);
        cam(R - .5, WY + 2.9 - t*.3, 10 - t*.8, R - .1, WY + 2.9 - t*.3, 0, 32);
        focus = .6; focusDark = 1;
        if (f >= FIN + 18) api.tint('#1b2130', .25);
      } else if (!after){   // 　 着弾。ズームの一撃（2F で寄って、止めの間にじわっと戻る）
        var zp = g < 2 ? 21 : lp(23, 30, eo(k(g, 2, 14)));
        cam(R - .5, WY + 1.2, 6.0 + g*.03, R - .1, WY + 1.15, 0, zp);
        focus = g < 12 ? 1 : 0; focusDark = bright ? 1 : 0;
      } else if (r < R9){   // 　 皿が飛び散る。カメラは弾かれて引く
        t = eo(k(r, 0, 14));
        cam(lp(R - .5, 1.5, t), WY + lp(1.2, 1.9, t), lp(6.6, 10.5, t), lp(R - .1, 1.6, t), WY + lp(1.15, 1.3, t), 0, 30);
      } else if (r < R10){  // k9 握りになった相手を回り込む（低く → 高く）。「へいおまち」
        t = sm(k(r, R9, R10)); var a23 = lp(-.75, .45, t);
        cam(R + Math.sin(a23)*3.7, WY + lp(.55, 1.9, t), Math.cos(a23)*3.7, R, WY + 1.0, 0, 32);
        for (i = 0; i < st.glints.length; i++){ var gp = ((r - R9) + i*5) % 20; if (gp < 10){ on(st.glints[i], R + (rnd(i, 12) - .5)*2.0, WY + 1.0 + rnd(i, 13)*.9, .7).scale.setScalar(Math.sin(gp/10*PI)*(.8 + rnd(i, 14)*.6)); late.push(st.glints[i]); } }
        if (r >= R9 + 6) api.ui('hei', 'へいおまち', 'line', 50, 80, { scale: 2.3 - back(k(r, R9 + 6, R9 + 13))*.6, rot: -3 });
      } else {              // k10 2 人の引き。技名
        t = k(r, R10, LEN - REL);
        cam(1.6, WY + 1.5, 9.2 - t*.8, 1.6, WY + 1.2, 0, 28);
        var tk = nm + '|' + dmg, tm = st.title[tk]; if (!tm){ tm = st.title[tk] = api.text(nm + '  -' + dmg, .5, '#ffcf3a', '#1b2130'); tm.renderOrder = 13; st.root.add(tm); st.all.push(tm); }
        if (r >= R10 + 4){ on(tm, 1.6, WY + 2.75, .6).scale.setScalar(2 - back(k(r, R10 + 4, R10 + 12))); tm.userData.rz = .05; late.push(tm); }
        if (r >= R10 + 14){ on(st.tere, px, py + .5 + Math.sin(f*.3)*.03, .3).scale.setScalar(back(k(r, R10 + 14, R10 + 22))*1.2); late.push(st.tere); }
      }
      quake(IMP, 10, .16, 'y'); quake(IMP + 10, 16, .13, 'x'); quake(REL, 10, .07, 'y');
      if (stop && g < 16) api.ui('don', 'ドン！！', 'big', 22, 24, { rot: -8, scale: 2.2 - back(k(g, 0, 6))*.9, color: bright ? '#1b2130' : '#ffe14d' });
      // 音：落ちてくる笛 → 着弾（止めの間に主な音が終わる）→ 皿が散る → へいおまち → 技名
      snd(FIN, function(){ api.sfx('whistle_fall'); });
      snd(IMP, function(){ api.hit('hv'); api.sfx('explosion'); api.flash(4); });
      snd(REL, function(){ api.sfx('sword_clang'); api.flash(2); });
      snd(REL + 8, function(){ api.sfx('bounce'); });
      snd(REL + R9, function(){ api.sfx('stars'); });
      snd(REL + R9 + 6, function(){ api.sfx('elevator_ding'); });
      snd(REL + R10 + 4, function(){ api.sfx('confirm'); });
    }

    /* ---------- カメラを決めてから、カメラに合わせる物を置く ---------- */
    api.cam(cx + shx, cy + shy, cz, tx + shx, ty + shy, tz, fov);
    for (i = 0; i < late.length; i++){ api.face(late[i]); if (late[i].userData.rz) late[i].rotateZ(late[i].userData.rz); }
    if (st.burst.visible){ api.face(st.burst); st.burst.rotateZ((f - IMP)*.11); }
    api.face(st.dc); var qd = st.dc.quaternion, fw = st.fw.set(0, 0, -1).applyQuaternion(qd), up = st.upv.set(0, 1, 0).applyQuaternion(qd);
    var half = Math.tan(fov*PI/360), ex = cx + shx, ey = cy + shy, ez = cz;
    if (bars > 0) for (i = 0; i < 2; i++){ var sg = i ? -1 : 1, off = sg*(half*(1 - .12*bars) + 1), b = st.bars[i]; b.visible = true; b.position.set(ex + fw.x + up.x*off, ey + fw.y + up.y*off, ez + fw.z + up.z*off); b.quaternion.copy(qd); b.scale.set(1, 1, 1); }
    if (focus > 0){ var fg = st.focus; fg.visible = true; fg.position.set(ex + fw.x, ey + fw.y, ez + fw.z); fg.quaternion.copy(qd); fg.rotateZ(rnd(f >> 1, 7)*6.28); fg.scale.setScalar(half*(1.5 - focus*.55));
      for (i = 0; i < fg.children.length; i++){ var c = fg.children[i]; c.visible = rnd(i, f >> 1) < .75; c.material.color.set(focusDark && i % 3 === 0 ? '#1b2130' : '#ffffff'); } }
    if (streak > 0){ var sg2 = st.streak; sg2.visible = true; sg2.position.set(ex + fw.x, ey + fw.y, ez + fw.z); sg2.quaternion.copy(qd); sg2.rotateZ(streakRot); sg2.scale.setScalar(half);
      for (i = 0; i < sg2.children.length; i++){ var s = sg2.children[i], sp = ((rnd(i, 5) + f*(.11 + rnd(i, 6)*.09)) % 1); s.visible = rnd(i, 8) < streak; s.position.set(2.4 - sp*4.8, (rnd(i, 9) - .5)*1.7, 0); s.scale.set(.5 + rnd(i, 10)*1.1, 1, 1); } }
  },

  clear: function(api, st){ if (st && st.all) for (var i = 0; i < st.all.length; i++) st.all[i].visible = false; }
};
})();
