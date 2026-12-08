/* shiwasu の3本技の演出「海外出張」（SUPER-CONTRACT.md の形で登録する）
   カット割り（60fps）：
     0〜 40  カットイン：電話の顔アップ「あ、ちょっと来て〜」
    40〜108  つかみ：歩いて来た相手に「またね👋」。手を振っただけで相手は水平に画面の外へ
   108〜300  地球：相手が地球を一周する。カメラも地球を回って追う。Hello! → Ciao! → Bonjour! → 你好！が各地で命中（スタンプ×4、だんだん大きく速く）
   300〜348  無音：屋上。後ろから、縮んだ相手がスーツケースを引いて帰ってくる「カワイイ〜❤」
   348〜472  決め：大きく振りかぶって、スマホの角で「コツン」（370、極小の音）→ 特大の止め 28F → 遅れて大衝撃（398、相手は釘のように床へ）
   draw は f だけからすべてを決める。音は api.cross で 1 回だけ。 */
(function(){
var PI = Math.PI, LEN = 472, FIN = 348, IMP = 370, BOOM = 398;
var EY = 30, ER = 2, TILT = .35, PSI0 = -.9;                 // 地球の中心の高さ・半径・軌道の傾き
var HITF = [150, 198, 240, 274], HITP = [.18, .42, .66, .9];
var KEYS = [[118,0],[150,.18],[156,.18],[198,.42],[204,.42],[240,.66],[246,.66],[274,.9],[282,.9],[300,1.06]];   // 一周の進み（当たるたびに少し止まる）
var WORDS = [['Hello!', '#bfe6ff', .5], ['Ciao!', '#ffd1e3', .75], ['Bonjour!', '#ffe680', .8], ['你好！', '#ff9a9a', 1.1]];
function cl(x, a, b){ return x < a ? a : x > b ? b : x; }
function k(f, a, b){ return cl((f - a)/(b - a), 0, 1); }
function lp(a, b, t){ return a + (b - a)*t; }
function sm(t){ return t*t*(3 - 2*t); }
function eo(t){ return 1 - (1 - t)*(1 - t)*(1 - t); }
function back(t){ var c = 2.4, u = t - 1; return 1 + (c + 1)*u*u*u + c*u*u; }
function rnd(a, b){ var x = Math.sin(a*127.1 + b*311.7)*43758.5453; return x - Math.floor(x); }
function prog(f){ if (f <= KEYS[0][0]) return (f - KEYS[0][0])*.004; for (var i = 1; i < KEYS.length; i++) if (f <= KEYS[i][0]){ var a = KEYS[i - 1], b = KEYS[i]; return lp(a[1], b[1], (f - a[0])/(b[0] - a[0])); } return KEYS[KEYS.length - 1][1]; }
function orb(p, r, out){ var ps = PSI0 + 2*PI*p; out.set(r*Math.sin(ps), EY - r*Math.cos(ps)*Math.sin(TILT), r*Math.cos(ps)*Math.cos(TILT)); return out; }
function comma(n){ return String(n).replace(/\B(?=(\d{3})+$)/g, ','); }

(window.FIGHT_CINE = window.FIGHT_CINE || {}).shiwasu = {
  name: '海外出張', len: LEN, shortLen: 40 + LEN - FIN, finishF: FIN, koF: BOOM,

  build: function(api){
    var T = api.T, st = { all: [] }, root = new T.Group(), i; api.add(root);
    function reg(o){ root.add(o); st.all.push(o); return o; }
    function mat(c){ return api.box(.01, .01, .01, c).material; }
    function basic(c, op){ return new T.MeshBasicMaterial({ color: c, transparent: op != null, opacity: op == null ? 1 : op, depthWrite: op == null, side: T.DoubleSide, fog: false }); }
    st.v = new T.Vector3(); st.v2 = new T.Vector3(); st.v3 = new T.Vector3(); st.q = new T.Quaternion(); st.up = new T.Vector3(0, 1, 0);
    // 宇宙（屋上を隠す暗い球）と星
    st.space = reg(new T.Mesh(new T.SphereGeometry(16, 24, 16), new T.MeshBasicMaterial({ color: '#0b1030', side: T.BackSide, fog: false }))); st.space.position.set(0, EY, 0);
    st.stars = reg(new T.Group()); st.stars.position.set(0, EY, 0);
    for (i = 0; i < 60; i++){ var sp = new T.Mesh(new T.SphereGeometry(.03 + rnd(i, 1)*.05, 6, 4), basic(i % 5 ? '#ffffff' : '#ffe680')), a = rnd(i, 2)*PI*2, b = Math.acos(rnd(i, 3)*2 - 1); sp.position.set(14*Math.sin(b)*Math.cos(a), 14*Math.cos(b), 14*Math.sin(b)*Math.sin(a)); st.stars.add(sp); }
    // 地球：海・陸・氷・雲
    st.earth = reg(new T.Group()); st.earth.position.set(0, EY, 0);
    st.earth.add(new T.Mesh(new T.SphereGeometry(ER, 48, 32), mat('#3aa0e8')));
    function blob(lat, lon, sx, sy, c, r){ var m = new T.Mesh(new T.SphereGeometry(1, 14, 10), mat(c)); r = r || ER - .02; m.position.set(r*Math.cos(lat)*Math.sin(lon), r*Math.sin(lat), r*Math.cos(lat)*Math.cos(lon)); m.lookAt(0, 0, 0); m.scale.set(sx, sy, .09); st.earth.add(m); }
    [[.5,-.9,.75,.5],[.2,-.5,.5,.7],[-.35,-.7,.4,.55],[.55,.5,.9,.5],[.1,.9,.45,.6],[-.3,1.3,.5,.4],[.45,2.1,1.0,.6],[.05,2.5,.5,.55],[-.5,2.9,.55,.35],[.4,3.6,.8,.5],[-.2,4.1,.45,.7],[.3,4.9,.6,.45],[-.45,5.4,.5,.35]].forEach(function(c){ blob(c[0], c[1], c[2], c[3], '#58c46a'); });
    blob(1.5, 0, .8, .8, '#ffffff'); blob(-1.5, 0, .7, .7, '#ffffff');
    [[.7,.2,.5,.16],[-.1,1.7,.6,.15],[.3,3.1,.55,.14],[-.6,4.6,.5,.15],[.15,5.8,.45,.13]].forEach(function(c){ blob(c[0], c[1], c[2], c[3], '#f4f8ff', ER + .12); });
    // 航路の点線と、各地のピン
    st.dots = []; for (i = 0; i < 54; i++) st.dots.push(reg(new T.Mesh(new T.SphereGeometry(.045, 8, 6), basic('#ff5964'))));
    st.pins = []; WORDS.forEach(function(w, j){ var g = reg(new T.Group()), cone = new T.Mesh(new T.ConeGeometry(.09, .32, 10), mat(w[1])); cone.rotation.x = PI; cone.position.y = .16; var hd = new T.Mesh(new T.SphereGeometry(.13, 12, 8), mat(w[1])); hd.position.y = .36; g.add(cone); g.add(hd); st.pins.push(g); });
    st.words = WORDS.map(function(w){ return reg(api.text(w[0], w[2], w[1], '#1b2130')); });
    st.star = reg(new T.Group()); var sk = api.text('✸', 1.05, '#1b2130', null); sk.renderOrder = 11; st.star.add(sk); var sy = api.text('✸', .82, '#ffe14d', null); sy.position.z = .02; sy.renderOrder = 12; st.star.add(sy);
    st.ring = reg(new T.Mesh(new T.RingGeometry(.8, 1, 36), basic('#ffffff', .9)));
    // 屋上で使う物：飛ばされるときの線、スーツケース、きらめき、コツン、床の割れ、がれき、たんこぶ
    st.lines = []; for (i = 0; i < 6; i++) st.lines.push(reg(new T.Mesh(new T.BoxGeometry(1, .035, .02), basic(i % 2 ? '#ffffff' : '#1b2130'))));
    st.bag = reg(new T.Group()); var bg = api.box(.2, .24, .09, '#c0562f'); bg.position.y = .14; var bh = api.box(.02, .2, .02, '#3a3f52'); bh.position.set(.06, .34, 0); var bt = api.text('✈', .12, '#ffffff', null); bt.position.set(0, .15, .05); st.bag.add(bg); st.bag.add(bh); st.bag.add(bt);
    st.glint = reg(api.text('✦', .6, '#ffffff', '#1b2130'));
    st.kotsu = reg(api.text('コツン', .13, '#ffffff', '#1b2130'));
    st.cracks = []; for (i = 0; i < 7; i++){ var cr = new T.Mesh(new T.BoxGeometry(1, .012, .05), basic('#1b2130')); cr.geometry.translate(.5, 0, 0); st.cracks.push(reg(cr)); }
    st.debris = []; for (i = 0; i < 10; i++) st.debris.push(reg(api.box(.1 + rnd(i, 4)*.1, .08, .1, i % 2 ? '#d9d4cb' : '#b7b0a6')));
    st.shock = reg(new T.Mesh(new T.RingGeometry(.84, 1, 40), basic('#ffffff', .9))); st.shock.rotation.x = -PI/2;
    st.burst = reg(new T.Group()); for (i = 0; i < 10; i++){ var bs = new T.Mesh(new T.PlaneGeometry(i % 2 ? .07 : .11, i % 2 ? .6 : .9), basic(i % 2 ? '#1b2130' : '#ffe14d', 1)); bs.geometry.translate(0, .75 + (i % 2 ? .05 : .2), 0); bs.rotation.z = i*PI/5; bs.position.z = i % 2 ? 0 : .01; st.burst.add(bs); }
    st.bump = reg(api.sphere(.07, '#ff6b6b'));
    st.piyo = []; for (i = 0; i < 3; i++) st.piyo.push(reg(api.text('✦', .16, '#ffe14d', '#1b2130')));
    return st;
  },

  draw: function(api, st, f, A, B, o){
    var i, t, dmg = (o && o.dmg) || 400, v = st.v, v2 = st.v2;
    for (i = 0; i < st.all.length; i++) st.all[i].visible = false;
    function on(m, x, y, z){ m.visible = true; m.position.set(x, y, z); m.rotation.z = 0; m.scale.set(1, 1, 1); return m; }
    function snd(F0, fn){ if (api.cross(F0) && f - F0 < 6) fn(); }
    function jw(F, name){ F.obj.updateMatrixWorld(true); F.J[name].getWorldPosition(v); return v; }
    function phone(){ var ph = A.phone; if (!ph) return; var s = null, hand = A.J.rHand; (A.props || []).forEach(function(e){ if (e.o === ph) s = e; });   // 演出では必ず手前の手に持つ
      if (ph.parent !== hand) hand.add(ph); if (s){ var mir = s.home === 'r' ? 1 : -1; ph.scale.x = Math.abs(ph.scale.x)*mir; ph.position.set(s.p.x*mir, s.p.y, s.p.z); ph.rotation.set(s.r.x, s.r.y*mir, s.r.z*mir); } ph.visible = true; }
    var cx = 0, cy = 0, cz = 0, tx = 0, ty = 0, tz = 0, fov = 28, shx = 0, shy = 0, late = [];
    function cam(a, b, c, d, e, g, w){ cx = a; cy = b; cz = c; tx = d; ty = e; tz = g; fov = w; }
    function quake(F0, len, amp, axis){ if (f < F0 || f >= F0 + len) return; var a = amp*(1 - (f - F0)/len)*(.6 + .4*rnd(f, 3))*((f & 1) ? 1 : -1); if (axis === 'y') shy += a; else shx += a; }
    var AX = -.8;

    // 決めの形（振り下ろしたスマホの高さ）から、縮んだ相手の大きさと立ち位置を決める。無音のカットと決めで同じ値を使う
    api.place(B, 0, 0, -1, 1); api.pose(B, 'guard'); var bh1 = jw(B, 'head').y + .17;
    api.place(A, AX + .3, 0, 1); A.obj.rotation.z = -.72; api.pose(A, 'phH'); var hd = jw(A, 'rHand'), HX = hd.x + .04, HY = hd.y - .1;
    var SC = cl(HY/bh1, .3, .5), BX = HX;
    A.obj.rotation.z = 0;

    /* ---------- 0〜40：カットイン（電話） ---------- */
    if (f < 40){
      api.place(A, AX, 0, 1); if (f < 1) api.pose(A, 'guard'); else api.pose(A, 'kakoW'); phone();
      api.place(B, 6, 0, -1); api.pose(B, 'guard');
      var h0 = jw(A, 'head'), hx0 = h0.x, hy0 = h0.y, ps = back(k(f, 0, 6));
      cam(hx0 + 2.0 - .5*ps, hy0 + .12, 2.9 - 1.0*ps - f*.004, hx0 + .4, hy0 + .1, 0, 30);
      if (f >= 3) api.ui('tel', 'あ、ちょっと来て〜', 'line', 66, 34, { scale: 2.1 - back(k(f, 3, 10))*.6, rot: -3 });
      if (f >= 6 && f < 30 && (f % 8) < 5) api.ui('ring', '📱', 'mid', 40 + Math.sin(f*2)*.6, 22, { rot: Math.sin(f*1.7)*18 });
      snd(1, function(){ api.sfx('cutin'); api.flash(1); });
      snd(6, function(){ api.sfx('chime'); });
    }

    /* ---------- 40〜108：歩いて来た相手に「またね👋」→ 水平に吹っ飛ぶ ---------- */
    else if (f < 108){
      var arrive = AX + .95, wx = lp(3.3, arrive, sm(k(f, 40, 78))), walking = f < 78, stopF = f >= 84 && f < 90, fly = f >= 90 ? f - 90 : 0;
      // しわす：電話 → 振りかぶり（瞬時）→ 手を振る
      api.place(A, AX, 0, 1); api.pose(A, f < 74 ? 'kakoW' : f < 82 ? 'orderW' : 'byeH'); phone();
      if (f >= 82) A.obj.rotation.z = -Math.sin(k(f, 82, 96)*PI)*.08;
      // 相手：とことこ歩いて来る → 止め → 画面の外へ
      if (!fly){
        var ba = stopF ? .12*(1 - (f - 84)/8) : 0;
        api.place(B, wx + (rnd(f, 1) - .5)*2*ba, walking ? Math.abs(Math.sin(f*.5))*.05 : 0, -1); api.pose(B, stopF ? 'hitH' : 'guard');
        if (walking) B.obj.rotation.z = Math.sin(f*.5)*.07;
      } else {
        var fx = arrive + fly*.95, fy = .35 + fly*.1;
        api.place(B, fx, fy, -1); api.pose(B, 'fall'); B.obj.rotation.z = -fly*.9; B.obj.scale.set(1, 1, 1.5);
        for (i = 0; i < st.lines.length; i++) on(st.lines[i], fx - 1.1 - i*.25, fy + .5 + (i - 2.5)*.22, .1).scale.set(1.2 + rnd(i, 2)*1.6, 1, 1);
      }
      if (f >= 84 && f < 92){ var h1 = jw(B, 'head'); on(st.star, arrive - .2, h1.y - .1, .4).scale.setScalar(.5 + (f - 84)*.12); late.push(st.star); }
      if (f >= 44 && f < 74) api.ui('come', '今行きます〜', 'line', lp(84, 60, sm(k(f, 40, 78))), 36, { rot: 3 });
      if (f >= 84) api.ui('bye', 'またね👋', 'big', 36, 24, { scale: 2.2 - back(k(f, 84, 91))*1.0, rot: -5, size: 'clamp(44px,8vw,92px)' });
      // カメラ：2 人 → 当たりで寄る → 飛んだ方へ振って空へ
      var pan = eo(k(f, 90, 102))*3.2, sky = Math.pow(k(f, 94, 108), 2);
      cam(-.2 + pan*.5, 1.3, 6.4 - k(f, 40, 84)*.5 - (stopF ? .45 : 0), -.2 + pan, 1.05 + sky*6, 0, 28);
      if (f >= 98) api.tint('#0b1030', k(f, 98, 108));
      if (stopF){ shx += (rnd(f, 5) - .5)*.06; }
      snd(41, function(){ api.sfx('step'); }); snd(53, function(){ api.sfx('step'); }); snd(65, function(){ api.sfx('step'); });
      snd(82, function(){ api.sfx('harisen_swing'); });
      snd(84, function(){ api.hit('md'); api.flash(1); });
      snd(90, function(){ api.sfx('whistle_fall'); });
    }

    /* ---------- 108〜300：地球を一周。カメラも地球を回る ---------- */
    else if (f < 300){
      A.obj.visible = false; A.obj.position.set(-30, 0, 0);
      var p = prog(f), n = 0; for (i = 0; i < 4; i++) if (HITF[i] <= f) n++;
      var last = n ? f - HITF[n - 1] : 99, es = f < 124 ? back(k(f, 108, 124)) : 1;
      on(st.space, 0, EY, 0); on(st.stars, 0, EY, 0); st.stars.rotation.y = f*.0015;
      var ej = n === 4 && last < 12 ? (rnd(f, 8) - .5)*.12*(1 - last/12) : 0;      // 4 発目は地球ごと揺れる
      on(st.earth, ej, EY, 0).scale.setScalar(es);
      // 航路の点線（通った所だけ）とピン
      for (i = 0; i < st.dots.length; i++){ var dp = i/50; if (dp < p - .012 && dp > p - .75){ orb(dp, ER + .34, v); on(st.dots[i], v.x, v.y, v.z); } }
      for (i = 0; i < 4; i++){ orb(HITP[i], ER*es - .02, v); var pin = on(st.pins[i], v.x + ej, v.y, v.z); v2.set(v.x, v.y - EY, v.z).normalize(); pin.quaternion.setFromUnitVectors(st.up, v2); pin.scale.setScalar(i < n && f - HITF[i] < 8 ? 1.6 - (f - HITF[i])*.075 : 1); }
      // 相手：小さくなって軌道を飛ぶ。当たると外へはじかれて回る
      var kb = last < 12 ? Math.sin(last/12*PI)*(.25 + n*.12) : 0, ja = last < 6 ? (.03 + n*.025)*(1 - last/6) : 0;
      orb(p, ER + .5 + kb, v); var bxw = v.x + (rnd(f, 1) - .5)*2*ja, byw = v.y + (rnd(f, 2) - .5)*2*ja, bzw = v.z;
      api.place(B, bxw, byw, -1, f < 118 ? .3 + (118 - f)*.02 : .3, bzw); api.pose(B, last < 8 ? 'hitH' : 'fall');
      v2.set(v.x, v.y - EY, v.z).normalize(); B.obj.quaternion.setFromUnitVectors(st.up, v2); B.obj.rotateY(PSI0 + 2*PI*p + PI/2); B.obj.rotateX(1.2 + (last < 14 ? last*.7 : 0) + f*.05*n);
      // あいさつ：言語ごとに飛び方が違う（まっすぐ速い／大きくゆっくり／山なり／下から突き上げ）
      for (i = 0; i < 4; i++){
        var h = HITF[i], w = [12, 26, 20, 16][i], u = (f - (h - w))/w, wd = st.words[i], age = f - h;
        if (u < 0 || age > 12) continue;
        orb(HITP[i], ER + .5, v);                         // 当たる場所
        orb(HITP[i], ER + .05, v2);                       // その下の地面（ピン）
        var px, py, pz, sc;
        if (age >= 0){ px = v.x; py = v.y + .25 + age*.02; pz = v.z; sc = (age < 4 ? 1.5 - age*.1 : 1.1)*(1 + i*.12); }
        else if (i === 0){ px = lp(v2.x, v.x, u); py = lp(v2.y, v.y, u); pz = lp(v2.z, v.z, u) + .2; sc = .5 + u*.6; }
        else if (i === 1){ orb(HITP[i] + .05*(1 - u), ER + .55, st.v3); px = st.v3.x; py = st.v3.y + .2; pz = st.v3.z; sc = .3 + eo(u)*1.1 + Math.sin(f*.5)*.04; }
        else if (i === 2){ px = lp(v2.x, v.x, u); py = lp(v2.y, v.y, u) + Math.sin(u*PI)*1.5; pz = lp(v2.z, v.z, u) + Math.sin(u*PI)*.6; sc = .6 + u*.6; }
        else { var u4 = u < .7 ? 0 : (u - .7)/.3; px = lp(v2.x, v.x, u4) + (u < .7 ? (rnd(f, 6) - .5)*.06 : 0); py = lp(v2.y, v.y, u4); pz = lp(v2.z, v.z, u4) + .15; sc = u < .7 ? .45 + u*.3 : .7 + u4*.8; }
        on(wd, px, py, pz).scale.setScalar(sc); wd.rotation.z = age >= 0 ? [-.12, .1, -.08, .14][i] : 0; late.push(wd);
        if (age >= 0 && age < 7){ on(st.star, v.x, v.y, v.z - .05).scale.setScalar(.5 + age*.13 + i*.12); late.push(st.star); on(st.ring, v.x, v.y, v.z).scale.setScalar(.3 + age*(.22 + i*.05)); st.ring.material.opacity = Math.max(0, .9 - age/7); late.push(st.ring); }
      }
      // カメラ：相手の少し後ろから、地球を回って追う。当たるたびに寄る
      var pc = (f < 274 ? p : lp(.9, prog(300), k(f, 274, 300)*.35)) - .085, psc = PSI0 + 2*PI*pc;
      var punch = last < 8 ? (1 - last/8)*(.5 + n*.25) : 0, D = lp(13, 7.4, eo(k(f, 108, 128))) - punch + k(f, 282, 300)*1.2;
      orb(p, ER + .5, v);
      cam(D*Math.sin(psc), EY + 1.7 - Math.cos(psc)*.9, D*Math.cos(psc), v.x*.55, EY + (v.y - EY)*.55, v.z*.55, 38);
      if (last < 6){ shx += (rnd(f, 5) - .5)*.05*n; shy += (rnd(f, 6) - .5)*.05*n; }
      if (f < 114) api.tint('#0b1030', 1 - k(f, 108, 114));
      // 文字：走った距離（加速する）と、押されたスタンプ
      api.ui('km', '✈ ' + comma(Math.max(0, Math.round(p*40075))) + ' km', 'mid', 80, 14, { rot: -3 });
      for (i = 0; i < n; i++){ var sa = f - HITF[i]; api.ui('st' + i, WORDS[i][0], 'mid', 15 + i*19, 86, { color: WORDS[i][1], rot: [-9, 6, -5, 10][i], scale: sa < 6 ? 2.4 - sa*.23 : 1 + i*.08 }); }
      for (i = 0; i < 4; i++) (function(i){ snd(HITF[i], function(){ api.hit(i < 2 ? 'md' : 'hv'); api.sfx('step_heavy'); if (i >= 2) api.flash(i - 1); }); })(i);
      snd(109, function(){ api.sfx('cutin'); });
    }

    /* ---------- 300〜348：無音。縮んだ相手が後ろから帰ってくる ---------- */
    else if (f < FIN){
      var qf = f - 300, wk = k(f, 300, 334), bx = lp(-4.3, BX, wk), turned = f >= 338, see = f >= 326;
      api.place(A, AX, 0, 1); api.pose(A, see ? 'cuteH' : 'guard'); phone();
      api.place(B, bx, wk < 1 ? Math.abs(Math.sin(f*.7))*.03 : 0, turned ? -1 : 1, SC, lp(.5, 0, sm(k(f, 322, 340)))); api.pose(B, 'guard');
      if (wk < 1) B.obj.rotation.z = Math.sin(f*.7)*.1;
      on(st.bag, bx - (turned ? -.2 : .2), 0, B.obj.position.z).scale.setScalar(SC/.4); st.bag.rotation.z = wk < 1 ? Math.sin(f*.7 + 1)*.08 - .1 : 0;
      var lo = sm(k(f, 316, 346));
      cam(lp(-.9, .55, lo), lp(1.25, .42, lo), lp(7.4, 3.3, lo), lp(-.9, -.35, lo), lp(1.0, .72, lo), 0, lp(28, 36, lo));
      if (see) api.ui('cute', 'カワイイ〜❤', 'line', 40, 20, { scale: 2 - back(k(f, 326, 333))*.5, rot: -3 });
    }

    /* ---------- 348〜472：決め ---------- */
    else {
      var wind = f < 368, strike = f >= 368, stop = f >= IMP && f < BOOM, after = f >= BOOM, r = f - BOOM, sq = f - IMP;
      // しわす：振りかぶり（1 フレームで極端に、溜めは長く）→ 2 フレームで振り下ろす → 余韻を粘る → またね
      if (wind){ var wu = eo(k(f, 348, 356)); api.place(A, AX - .1*wu, 0, 1); A.obj.rotation.z = .2*wu + Math.sin(f*1.3)*.008; api.pose(A, 'phW'); A.obj.scale.set(1, 1 + .06*wu, 1); }
      else if (r < 34){ api.place(A, AX + .3, 0, 1); A.obj.rotation.z = -.72 + (after ? Math.sin(r*.5)*.03*Math.exp(-r/8) : 0); api.pose(A, 'phH'); }
      else { var up = eo(k(r, 34, 44)); api.place(A, AX + .3 - up*.25, 0, 1); A.obj.rotation.z = -.72*(1 - up); if (up < .5) api.pose(A, 'phH'); else api.pose(A, r < 58 ? 'byeH' : 'win'); }
      phone();
      // 相手：見上げる → コツン → しばらく何も起きない → 震えが育つ → 釘のように床へ
      var trem = stop && sq > 8 ? Math.pow((sq - 8)/20, 2)*.05 : 0, sink = after ? eo(k(r, 0, 3)) : 0, bury = bh1*SC*.86;
      api.place(B, BX + (rnd(f, 1) - .5)*2*trem + (after && r < 14 ? (rnd(f, 2) - .5)*.08*(1 - r/14) : 0), -bury*sink, -1, SC); api.pose(B, strike ? 'hitH' : 'guard');
      if (stop && sq < 4) B.obj.scale.set(SC*1.12, SC*(.8 + sq*.05), SC*1.12);
      if (!after) on(st.bag, BX + .22, 0, 0).scale.setScalar(SC/.4); else { var bt2 = r/60; on(st.bag, BX + .22 + bt2*3.5, Math.max(0, 5*bt2 - 16*bt2*bt2), bt2*2).scale.setScalar(SC/.4); st.bag.rotation.z = Math.min(r*.3, PI/2); }
      var hb = jw(B, 'head'), hbx = hb.x, hby = hb.y;
      // スマホのきらめき（溜めの合図）
      if (f >= 352 && f < 366){ var ph = jw(A, 'rHand'); on(st.glint, ph.x - .05, ph.y + .12, .3).scale.setScalar(Math.sin((f - 352)/14*PI)*1.3); st.glint.rotation.z = f*.3; late.push(st.glint); }
      // コツン：極小の文字。止めの間じっと出ている
      if (stop){ on(st.kotsu, hbx + .2, hby + .22 + Math.min(sq, 6)*.008, .25).scale.setScalar(sq < 4 ? .6 + sq*.1 : 1); st.kotsu.rotation.z = -.1; late.push(st.kotsu); }
      // 大衝撃：明暗のトゲ・輪・床の割れ・がれき
      if (after){
        if (r < 16){ on(st.burst, BX, .3, .5).scale.setScalar(r < 3 ? .6 + r*.3 : 1.5 + Math.sin(r*1.3)*.08); late.push(st.burst); }
        if (r < 30){ on(st.shock, BX, .03, 0).scale.setScalar(.3 + r*.2); st.shock.material.opacity = Math.max(0, .9 - r/30); }
        for (i = 0; i < st.cracks.length; i++){ var ca = i*PI*2/7 + rnd(i, 3)*.5, c1 = on(st.cracks[i], BX, .012, 0); c1.rotation.y = ca; c1.scale.set(eo(k(r, 0, 5))*(.5 + rnd(i, 5)*.7), 1, 1); }
        for (i = 0; i < st.debris.length; i++){ var da = i*PI/5 + rnd(i, 6), dv = 1.2 + rnd(i, 7)*2.2, dt = r/60, dy = (3.5 + rnd(i, 8)*4)*dt - 14*dt*dt; if (dy > 0){ var db = on(st.debris[i], BX + Math.cos(da)*dv*dt*1.6, dy, Math.sin(da)*dv*dt*.8 + .2); db.rotation.z = r*.4; db.rotation.x = r*.3; } }
        if (r >= 12){ on(st.bump, hbx, hby + .13*SC/.4 + .02, 0).scale.setScalar(back(k(r, 12, 22))*SC/.4*1.2); for (i = 0; i < 3; i++){ var pa = r*.16 + i*PI*2/3; on(st.piyo[i], hbx + Math.cos(pa)*.16, hby + .2, Math.sin(pa)*.16 + .05); late.push(st.piyo[i]); } }
      }
      // カメラ：相手の後ろ低くから見上げる（溜め）→ コツンは真横の寄り、止めの間だけじりじり寄る → 大衝撃で引く
      if (f < IMP){ var cw = k(f, 348, IMP); cam(BX + 1.25 - cw*.15, .28, 1.7 - cw*.2, AX + .1, 1.15, 0, 52); }
      else if (stop){ cam(BX - .15, .42, 2.5 - sq*.022, BX - .18, .42, 0, 30); }
      else { var pb = eo(k(r, 0, 4)), dr = k(r, 20, 74); cam(lp(BX - .15, -.25, pb), lp(.42, 1.0, pb) + dr*.15, lp(1.9, 5.6, pb) - dr*.5, lp(BX - .18, -.25, pb), lp(.42, .8, pb) + dr*.1, 0, lp(30, 28, pb)); }
      quake(BOOM, 10, .2, 'y'); quake(BOOM + 10, 18, .15, 'x');
      if (wind) api.tint('#1b2130', k(f, 348, 366)*.3);
      else if (stop && sq > 8) api.tint('#1b2130', (sq - 8)/20*.45);
      // 文字
      if (after && r < 20) api.ui('don', 'ズドン！！', 'big', 66, 26, { rot: 6, scale: 2.4 - back(k(r, 0, 6))*1.1, color: '#ffe14d', size: 'clamp(44px,8vw,92px)' });
      if (r >= 44 && r < 72) api.ui('bye2', 'またね👋', 'line', 30, 30, { scale: 1.9 - back(k(r, 44, 50))*.5, rot: -3 });
      if (r >= 34) api.ui('dm', '出張おつかれ -' + dmg, 'big', 54, 18, { rot: -3, scale: 2 - back(k(r, 34, 42)), size: 'clamp(44px,8vw,92px)' });
      // 音：きらめき → 風切り → コツン（極小）→ 無音の止め → 大衝撃
      snd(352, function(){ api.sfx('chime'); });
      snd(367, function(){ api.sfx('harisen_swing'); });
      snd(IMP, function(){ api.sfx('cursor'); });
      snd(BOOM, function(){ api.hit('hv'); api.sfx('explosion'); api.flash(4); });
      snd(BOOM + 12, function(){ api.sfx('bounce'); });
      snd(BOOM + 34, function(){ api.sfx('confirm'); });
    }

    api.cam(cx + shx, cy + shy, cz, tx + shx, ty + shy, tz, fov);
    for (i = 0; i < late.length; i++) api.face(late[i]);
    if (st.burst.visible) st.burst.rotateZ((f - BOOM)*.13);
    if (st.words) for (i = 0; i < 4; i++) if (st.words[i].visible && f >= HITF[i]) st.words[i].rotateZ([-.12, .1, -.08, .14][i]);
  },

  clear: function(api, st){ if (st && st.all) for (var i = 0; i < st.all.length; i++) st.all[i].visible = false; }
};
})();
