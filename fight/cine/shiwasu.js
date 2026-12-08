/* shiwasu の3本技の演出「海外出張」（SUPER-CONTRACT.md の形で登録する）
   全 560F = 9.3 秒、24 カット。黒帯つき。draw は f だけからすべてを決める。音は api.cross で 1 回だけ。
   ── カットイン ──
     0〜 12  ① 手元の超アップ：耳に当てたスマホ「プルルル…」。黒帯がバンと入る
    12〜 40  ② 顔のアップ（回り込みながら寄る）「あ、ちょっと来て〜」
   ── つかみ ──
    40〜 60  ③ 相手の足もと。床すれすれのカメラが横に付いて歩く「今行きます〜」
    60〜 80  ④ しわすの肩ごし。相手が歩いて来る。手が上がる（構えは 1 フレーム）
    80〜 92  ⑤ 手を振る顔のアップ「またね👋」
    92〜112  ⑥ 横の 2 人。当たり（止め 6F ＋ ズームの一撃）→ 相手は水平に飛び、カメラが振られて空へ
   ── 世界一周 ──
   112〜134  ⑦ 宇宙。地球がせり上がり、カメラが引く。相手が彗星のように入ってくる「✈ 海外出張」
   134〜172  ⑧ Hello!（156）   相手の後ろから追うカメラ
   172〜206  ⑨ Ciao!（192）    進む先で待ち構え、地表すれすれから見上げる
   206〜236  ⑩ Bonjour!（224） 真上から。軌道が円に見える
   236〜250  ⑪ 差し込み：屋上のしわす。スマホをシュッ「次は上海ね〜」
   250〜288  ⑫ 你好！（270）   相手に寄ってから、地球ごと揺れる一撃で大きく引く
   288〜322  ⑬ 大きく引く。点線が輪になって一周が完成「40,075 km」。相手は出発点へ落ちていく
   ── 無音 ──
   322〜346  ⑭ 床すれすれ。スーツケースを引いて帰ってくる相手（まだ普通の大きさに見える）
   346〜384  ⑮ カメラがクレーンで上がると、しわすがそびえている。相手は縮んでいた「カワイイ〜❤」
   ── 決め ──
   384〜400  ⑯ 相手の後ろ、床からのあおり。大きく振りかぶる（溜め）
   400〜410  ⑰ スマホの角の超アップ、キラッ
   410〜418  ⑱ 見上げる相手を真上から（影が落ちる）
   418〜428  ⑲ コツン（418、極小の音）。ここから無音の止め 30F
   428〜438  ⑳ 同じ絵に一段寄る          ← finishF（飛ばし・短縮版はここから）
   438〜448  ㉑ 当たった所の超アップ。震えが育つ
   448〜470  ㉒ 遅れて大衝撃（448 ＝ finishF + 20）。高い所からの引き。相手は釘のように床へ。縦揺れ → 横揺れ
   470〜490  ㉓ 宇宙から見た地球。出発点がピカッ「※ 宇宙からも見えました」
   490〜560  ㉔ あおりで余韻 → 引いて「またね👋」「出張おつかれ -400」
   桜井流：構えは 1 フレームで切り替える／ヒットの瞬間の形をいちばん長く見せる（止め）／受けた側を大きく震わせ大→小／
     揺れは縦→横で型を変える／フラッシュは明暗交互／効果は暗い色を混ぜる／音はアタック重視、無音の溜めのあとに一番大きい音。 */
(function(){
var PI = Math.PI;
var F_C2 = 12, F_WALK = 40, F_OTS = 60, F_WAVE = 80, F_HIT = 92, F_FLY = 98, F_SPACE = 112, F_HELLO = 134, F_CIAO = 172, F_BONJ = 206, F_INS = 236, F_NIHAO = 250, F_BACK = 288,
    F_SIL = 322, F_REV = 346, F_WIND = 384, F_CU1 = 400, F_CU2 = 410, IMP = 418, FIN = 428, F_P3 = 438, BOOM = 448, F_ORB = 470, F_END = 490, F_NAME = 512, LEN = 560;
var EY = 30, ER = 2, TILT = .35, PSI0 = -.9, OR = ER + .72, BS = .5;      // 地球の中心の高さ・半径・軌道の傾き／相手が飛ぶ高さと大きさ
var HITF = [156, 192, 224, 270], HITP = [.18, .42, .66, .9];
var SEG = [[112,134,-.08,.02],[134,156,.02,.18],[156,162,.18,.18],[162,172,.18,.25],[172,192,.3,.42],[192,198,.42,.42],[198,206,.42,.5],[206,224,.54,.66],[224,230,.66,.66],[230,250,.66,.76],[250,270,.78,.9],[270,280,.9,.9],[280,288,.9,.95],[288,322,.95,1.2]];   // 一周の進み（当たるたびに止まる）
var WORDS = [['Hello!', '#bfe6ff', .5], ['Ciao!', '#ffd1e3', .75], ['Bonjour!', '#ffe680', .8], ['你好！', '#ff9a9a', 1.1]];
var WROT = [-.12, .1, -.08, .14], WLEN = [12, 22, 18, 16];
function cl(x, a, b){ return x < a ? a : x > b ? b : x; }
function k(f, a, b){ return cl((f - a)/(b - a), 0, 1); }
function lp(a, b, t){ return a + (b - a)*t; }
function sm(t){ return t*t*(3 - 2*t); }
function eo(t){ return 1 - (1 - t)*(1 - t)*(1 - t); }
function back(t){ var c = 2.4, u = t - 1; return 1 + (c + 1)*u*u*u + c*u*u; }
function rnd(a, b){ var x = Math.sin(a*127.1 + b*311.7)*43758.5453; return x - Math.floor(x); }
function prog(f){ for (var i = 0; i < SEG.length; i++) if (f < SEG[i][1]) return lp(SEG[i][2], SEG[i][3], k(f, SEG[i][0], SEG[i][1])); return 1.2; }
function orb(p, r, out){ var ps = PSI0 + 2*PI*p; out.set(r*Math.sin(ps), EY - r*Math.cos(ps)*Math.sin(TILT), r*Math.cos(ps)*Math.cos(TILT)); return out; }
function comma(n){ return String(n).replace(/\B(?=(\d{3})+$)/g, ','); }

(window.FIGHT_CINE = window.FIGHT_CINE || {}).shiwasu = {
  name: '海外出張', len: LEN, shortLen: 40 + LEN - FIN, finishF: FIN,

  build: function(api){
    var T = api.T, st = { all: [] }, root = new T.Group(), i; api.add(root); st.root = root;
    function reg(o){ root.add(o); st.all.push(o); return o; }
    function mat(c){ return api.box(.01, .01, .01, c).material; }
    function basic(c, op){ return new T.MeshBasicMaterial({ color: c, transparent: op != null, opacity: op == null ? 1 : op, depthWrite: op == null, side: T.DoubleSide, fog: false }); }
    function over(c, map){ return new T.MeshBasicMaterial({ color: c, map: map || null, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, fog: false }); }
    st.v = new T.Vector3(); st.v2 = new T.Vector3(); st.v3 = new T.Vector3(); st.up = new T.Vector3(0, 1, 0);
    // しわすの、この演出だけのポーズ（電話・スマホ操作・大きな振りかぶり）
    var PS = window.FIGHT_POSES;
    function mk(base, ov){ var b = PS.get('shiwasu', base), o = {}, n; for (n in b) o[n] = b[n] && b[n].slice ? b[n].slice() : b[n]; for (n in ov) o[n] = ov[n]; return o; }
    st.P = {
      call:   mk('guard', { sp: [.02, -.15, .05], nA: [-.55, 0, 1.15, -2.45], hd: [.05, .3, .14], face: 'laugh' }),
      swipeA: mk('guard', { sp: [.18, -.1, 0], hd: [.32, .05, 0], nA: [-.95, 0, .15, -1.5], fA: [-1.0, 0, .55, -1.5], face: 'normal' }),
      swipeB: mk('guard', { sp: [.18, .1, 0], hd: [.32, .05, 0], nA: [-.95, 0, .15, -1.5], fA: [-1.25, 0, -.05, -1.2], face: 'laugh' }),
      waveW:  mk('guard', { sp: [-.12, -.45, 0], nA: [-2.2, 0, 1.0, -1.6], hd: [0, .2, 0], face: 'laugh' }),
      wind:   mk('guard', { sp: [-.42, -.6, 0], nk: [-.1, .2, 0], nA: [-3.0, 0, .3, -.7], fA: [-1.3, 0, .35, -.35], nL: [.45, .05, .2], fL: [-.4, -.05, .3], face: 'laugh' })
    };
    // 宇宙（屋上を隠す暗い球）と星
    st.space = reg(new T.Mesh(new T.SphereGeometry(19, 24, 16), new T.MeshBasicMaterial({ color: '#0b1030', side: T.BackSide, fog: false }))); st.space.position.set(0, EY, 0);
    st.stars = reg(new T.Group()); st.stars.position.set(0, EY, 0);
    for (i = 0; i < 70; i++){ var sp = new T.Mesh(new T.SphereGeometry(.03 + rnd(i, 1)*.06, 6, 4), basic(i % 5 ? '#ffffff' : '#ffe680')), a = rnd(i, 2)*PI*2, b = Math.acos(rnd(i, 3)*2 - 1); sp.position.set(17*Math.sin(b)*Math.cos(a), 17*Math.cos(b), 17*Math.sin(b)*Math.sin(a)); st.stars.add(sp); }
    // 地球：海・陸・氷・雲
    st.earth = reg(new T.Group()); st.earth.position.set(0, EY, 0);
    st.earth.add(new T.Mesh(new T.SphereGeometry(ER, 48, 32), mat('#3aa0e8')));
    function blob(lat, lon, sx, sy, c, r){ var m = new T.Mesh(new T.SphereGeometry(1, 14, 10), mat(c)); r = r || ER - .02; m.position.set(r*Math.cos(lat)*Math.sin(lon), r*Math.sin(lat), r*Math.cos(lat)*Math.cos(lon)); m.lookAt(0, 0, 0); m.scale.set(sx, sy, .09); st.earth.add(m); }
    [[.5,-.9,.75,.5],[.2,-.5,.5,.7],[-.35,-.7,.4,.55],[.55,.5,.9,.5],[.1,.9,.45,.6],[-.3,1.3,.5,.4],[.45,2.1,1.0,.6],[.05,2.5,.5,.55],[-.5,2.9,.55,.35],[.4,3.6,.8,.5],[-.2,4.1,.45,.7],[.3,4.9,.6,.45],[-.45,5.4,.5,.35]].forEach(function(c){ blob(c[0], c[1], c[2], c[3], '#58c46a'); });
    blob(1.5, 0, .8, .8, '#ffffff'); blob(-1.5, 0, .7, .7, '#ffffff');
    [[.7,.2,.5,.16],[-.1,1.7,.6,.15],[.3,3.1,.55,.14],[-.6,4.6,.5,.15],[.15,5.8,.45,.13]].forEach(function(c){ blob(c[0], c[1], c[2], c[3], '#f4f8ff', ER + .12); });
    // 航路の点線と、各地のピン
    st.dots = []; for (i = 0; i < 51; i++) st.dots.push(reg(new T.Mesh(new T.SphereGeometry(.045, 8, 6), basic('#ff5964'))));
    st.pins = []; WORDS.forEach(function(w){ var g = reg(new T.Group()), cone = new T.Mesh(new T.ConeGeometry(.09, .32, 10), mat(w[1])); cone.rotation.x = PI; cone.position.y = .16; var hd = new T.Mesh(new T.SphereGeometry(.13, 12, 8), mat(w[1])); hd.position.y = .36; g.add(cone); g.add(hd); st.pins.push(g); });
    st.words = WORDS.map(function(w){ return reg(api.text(w[0], w[2], w[1], '#1b2130')); });
    st.star = reg(new T.Group()); var sk = api.text('✸', 1.05, '#1b2130', null); sk.renderOrder = 11; st.star.add(sk); var sy = api.text('✸', .82, '#ffe14d', null); sy.position.z = .02; sy.renderOrder = 12; st.star.add(sy);
    st.ring = reg(new T.Mesh(new T.RingGeometry(.8, 1, 36), basic('#ffffff', .9)));
    // 屋上で使う物：飛ばされるときの線、スーツケース、きらめき、コツン、床の割れ、がれき、たんこぶ
    st.lines = []; for (i = 0; i < 6; i++) st.lines.push(reg(new T.Mesh(new T.BoxGeometry(1, .035, .02), basic(i % 2 ? '#ffffff' : '#1b2130'))));
    st.bag = reg(new T.Group()); var bg = api.box(.2, .24, .09, '#c0562f'); bg.position.y = .14; var bh = api.box(.02, .2, .02, '#3a3f52'); bh.position.set(.06, .34, 0); var bt = api.text('✈', .12, '#ffffff', null); bt.position.set(0, .15, .05); st.bag.add(bg); st.bag.add(bh); st.bag.add(bt);
    st.glint = reg(new T.Group()); var gk = api.text('✦', .74, '#1b2130', null); gk.renderOrder = 11; st.glint.add(gk); var gw = api.text('✦', .56, '#ffffff', null); gw.position.z = .01; gw.renderOrder = 12; st.glint.add(gw);
    st.kotsu = reg(api.text('コツン', .13, '#ffffff', '#1b2130'));
    st.q = reg(api.text('？', .2, '#ffffff', '#1b2130'));
    st.cracks = []; for (i = 0; i < 9; i++){ var cr = new T.Mesh(new T.BoxGeometry(1, .012, .05), basic('#1b2130')); cr.geometry.translate(.5, 0, 0); st.cracks.push(reg(cr)); }
    st.debris = []; for (i = 0; i < 12; i++) st.debris.push(reg(api.box(.1 + rnd(i, 4)*.12, .08, .1, i % 2 ? '#d9d4cb' : '#b7b0a6')));
    st.shock = reg(new T.Mesh(new T.RingGeometry(.84, 1, 40), basic('#ffffff', .9))); st.shock.rotation.x = -PI/2;
    st.shock2 = reg(new T.Mesh(new T.RingGeometry(.9, 1, 40), basic('#1b2130', .7))); st.shock2.rotation.x = -PI/2;
    st.burst = reg(new T.Group()); for (i = 0; i < 10; i++){ var bs = new T.Mesh(new T.PlaneGeometry(i % 2 ? .07 : .11, i % 2 ? .6 : .9), basic(i % 2 ? '#1b2130' : '#ffe14d', 1)); bs.geometry.translate(0, .75 + (i % 2 ? .05 : .2), 0); bs.rotation.z = i*PI/5; bs.position.z = i % 2 ? 0 : .01; st.burst.add(bs); }
    st.bump = reg(api.sphere(.07, '#ff6b6b'));
    st.piyo = []; for (i = 0; i < 3; i++) st.piyo.push(reg(api.text('✦', .16, '#ffe14d', '#1b2130')));
    st.shadow = reg(new T.Mesh(new T.CircleGeometry(1, 24), basic('#1b2130', .5))); st.shadow.rotation.x = -PI/2;
    st.dm = {};                                                   // 「出張おつかれ -400」の板（ダメージの数ごとに 1 枚）
    // 画面に貼りつく物（カメラの子のように動かす）：黒帯・集中線・流れる線・背景の色板
    st.hud = reg(new T.Group());
    st.barT = new T.Mesh(new T.PlaneGeometry(1, 1), over('#000000')); st.barB = new T.Mesh(new T.PlaneGeometry(1, 1), over('#000000')); st.barT.renderOrder = st.barB.renderOrder = 950; st.hud.add(st.barT); st.hud.add(st.barB);
    var c = document.createElement('canvas'); c.width = c.height = 512; var x = c.getContext('2d'); x.translate(256, 256);
    for (i = 0; i < 56; i++){ var an = i/56*PI*2 + rnd(i, 3)*.07, w = .012 + rnd(i, 7)*.03, r0 = 62 + rnd(i, 9)*52; x.fillStyle = i % 3 === 0 ? 'rgba(27,33,48,.85)' : 'rgba(255,255,255,.92)'; x.beginPath(); x.moveTo(Math.cos(an)*r0, Math.sin(an)*r0); x.lineTo(Math.cos(an - w)*380, Math.sin(an - w)*380); x.lineTo(Math.cos(an + w)*380, Math.sin(an + w)*380); x.fill(); }
    st.rad = new T.Mesh(new T.PlaneGeometry(1, 1), over('#ffffff', new T.CanvasTexture(c))); st.rad.renderOrder = 900; st.hud.add(st.rad);
    var c2 = document.createElement('canvas'); c2.width = 512; c2.height = 256; var x2 = c2.getContext('2d');
    for (i = 0; i < 34; i++){ var ly = rnd(i, 11)*256, lx = rnd(i, 12)*512, lw = 120 + rnd(i, 13)*300, lh = 1.5 + rnd(i, 14)*4; x2.fillStyle = i % 3 === 0 ? 'rgba(27,33,48,.8)' : 'rgba(255,255,255,.9)'; x2.fillRect(lx, ly, lw, lh); x2.fillRect(lx - 512, ly, lw, lh); }
    var t2 = new T.CanvasTexture(c2); t2.wrapS = t2.wrapT = T.RepeatWrapping; st.stkTex = t2;
    st.stk = new T.Mesh(new T.PlaneGeometry(1, 1), over('#ffffff', t2)); st.stk.renderOrder = 901; st.hud.add(st.stk);
    st.bd = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: '#ffffff', fog: false })); st.hud.add(st.bd);
    // 画数の多い漢字は DOM の太字だとつぶれるので、板の文字を画面に貼る
    function label(s, c){ var m = api.text(s, 1, c, '#1b2130'); m.material.depthTest = false; m.renderOrder = 940; st.hud.add(m); return m; }
    st.tTtl = label('✈ 海外出張', '#ffe14d'); st.tLap = label('世界一周 完了', '#ffe14d');
    return st;
  },

  draw: function(api, st, f, A, B, o){
    var i, dmg = (o && o.dmg) || 400, v = st.v, v2 = st.v2, P = st.P;
    for (i = 0; i < st.all.length; i++) st.all[i].visible = false;
    function on(m, x, y, z){ m.visible = true; m.position.set(x, y, z); m.rotation.z = 0; m.scale.set(1, 1, 1); return m; }
    function snd(F0, fn){ if (api.cross(F0) && f - F0 < 6) fn(); }
    function jw(F, name){ F.obj.updateMatrixWorld(true); F.J[name].getWorldPosition(v); return v; }
    function phone(){ var ph = A.phone; if (!ph) return; var s = null, hand = A.J.rHand; (A.props || []).forEach(function(e){ if (e.o === ph) s = e; });   // 演出では必ず手前の手に持つ
      if (ph.parent !== hand) hand.add(ph); if (s){ var mir = s.home === 'r' ? 1 : -1; ph.scale.x = Math.abs(ph.scale.x)*mir; ph.position.set(s.p.x*mir, s.p.y, s.p.z); ph.rotation.set(s.r.x, s.r.y*mir, s.r.z*mir); } ph.visible = true; }
    // カメラと画面の飾りは、いったん変数に決めてから最後にまとめて置く
    var cx = 0, cy = 1.35, cz = 6.2, tx = 0, ty = 1, tz = 0, fov = 28, shx = 0, shy = 0, late = [];
    var bars = .1, radA = 0, radRot = 0, radC = '#ffffff', stkA = 0, bdC = null, bdD = 2, ttlS = 0, lapS = 0;
    function cam(a, b, c, d, e, g, w){ cx = a; cy = b; cz = c; tx = d; ty = e; tz = g; fov = w; }
    function quake(F0, len, amp, axis){ if (f < F0 || f >= F0 + len) return; var a = amp*(1 - (f - F0)/len)*(.6 + .4*rnd(f, 3))*((f & 1) ? 1 : -1); if (axis === 'y') shy += a; else shx += a; }
    var AX = -.8;

    // 決めの形（振り下ろしたスマホの高さ）から、縮んだ相手の大きさと立ち位置を決める。無音のカットと決めで同じ値を使う
    api.place(B, 0, 0, -1, 1); api.pose(B, 'guard'); var bh1 = jw(B, 'head').y + .17;
    api.place(A, AX + .3, 0, 1); A.obj.rotation.z = -.72; api.pose(A, 'phH'); var hd = jw(A, 'rHand'), HX = hd.x + .04, HY = hd.y - .1;
    var SC = cl(HY/bh1, .3, .5), BX = HX, bury = bh1*SC*.6, S4 = SC/.4;
    A.obj.rotation.z = 0;

    /* 地球の場面の共通部分：宇宙・地球・点線・ピン・軌道を飛ぶ相手・あいさつ。相手の位置を st.v3 に返す */
    function earthScene(p, es, full){
      var n = 0, j; for (j = 0; j < 4; j++) if (HITF[j] <= f) n++;
      var last = n ? f - HITF[n - 1] : 99;
      A.obj.visible = false; A.obj.position.set(-30, 0, 0);
      on(st.space, 0, EY, 0); on(st.stars, 0, EY, 0); st.stars.rotation.y = f*.0015;
      var ej = n === 4 && last < 14 ? (rnd(f, 8) - .5)*.16*(1 - last/14) : 0;      // 4 発目は地球ごと揺れる
      on(st.earth, ej, EY, 0).scale.setScalar(es);
      for (j = 0; j < st.dots.length; j++){ var dp = j/50; if (dp < p - .012 && dp > p - (full ? 1.3 : .75)){ orb(dp, ER + .5, v); on(st.dots[j], v.x, v.y, v.z); } }
      for (j = 0; j < 4; j++){ orb(HITP[j], ER*es - .02, v); var pin = on(st.pins[j], v.x + ej, v.y, v.z); v2.set(v.x, v.y - EY, v.z).normalize(); pin.quaternion.setFromUnitVectors(st.up, v2); pin.scale.setScalar(j < n && f - HITF[j] < 8 ? 1.7 - (f - HITF[j])*.085 : 1); }
      // 相手：小さくなって軌道を飛ぶ。当たると外へはじかれて回る（受けた側を大きく震わせ、大→小）
      var kb = last < 12 ? Math.sin(last/12*PI)*(.25 + n*.12) : 0, ja = last < 6 ? (.04 + n*.03)*(1 - last/6) : 0;
      orb(p, OR + kb, v); var bxw = v.x + (rnd(f, 1) - .5)*2*ja, byw = v.y + (rnd(f, 2) - .5)*2*ja, bzw = v.z;
      api.place(B, bxw, byw, -1, BS, bzw); api.pose(B, last < 8 ? 'hitH' : 'fall');
      v2.set(v.x, v.y - EY, v.z).normalize(); B.obj.quaternion.setFromUnitVectors(st.up, v2); B.obj.rotateY(PSI0 + 2*PI*p + PI/2); B.obj.rotateX(1.2 + (last < 14 ? last*.7 : 0) + f*.05*n);
      // あいさつ：言語ごとに飛び方が違う（まっすぐ速い／大きくゆっくり／山なり／下から突き上げ）
      for (j = 0; j < 4; j++){
        var h = HITF[j], w = WLEN[j], u = (f - (h - w))/w, wd = st.words[j], age = f - h;
        if (u < 0 || age > 12) continue;
        orb(HITP[j], OR, v); orb(HITP[j], ER + .05, v2);                       // 当たる場所と、その下の地面（ピン）
        var px, py, pz, sc;
        if (age >= 0){ px = v.x; py = v.y + .25 + age*.02; pz = v.z; sc = (age < 4 ? 1.6 - age*.12 : 1.1)*(1 + j*.14); }
        else if (j === 0){ px = lp(v2.x, v.x, u); py = lp(v2.y, v.y, u); pz = lp(v2.z, v.z, u) + .2; sc = .5 + u*.6; }
        else if (j === 1){ orb(HITP[j] + .06*(1 - u), OR + .08, st.v3); px = st.v3.x; py = st.v3.y + .2; pz = st.v3.z; sc = .3 + eo(u)*1.1 + Math.sin(f*.5)*.04; }
        else if (j === 2){ px = lp(v2.x, v.x, u); py = lp(v2.y, v.y, u) + Math.sin(u*PI)*.4; pz = lp(v2.z, v.z, u) + Math.sin(u*PI)*1.2; sc = .6 + u*.6; }
        else { var u4 = u < .7 ? 0 : (u - .7)/.3; px = lp(v2.x, v.x, u4) + (u < .7 ? (rnd(f, 6) - .5)*.08 : 0); py = lp(v2.y, v.y, u4); pz = lp(v2.z, v.z, u4) + .15; sc = u < .7 ? .45 + u*.3 : .7 + u4*.9; }
        on(wd, px, py, pz).scale.setScalar(sc); late.push(wd);
        if (age >= 0 && age < 7){ on(st.star, v.x, v.y, v.z - .05).scale.setScalar(.5 + age*.13 + j*.14); late.push(st.star); on(st.ring, v.x, v.y, v.z).scale.setScalar(.3 + age*(.22 + j*.06)); st.ring.material.opacity = Math.max(0, .9 - age/7); late.push(st.ring); }
      }
      if (last < 6){ shx += (rnd(f, 5) - .5)*.05*n; shy += (rnd(f, 6) - .5)*.05*n; }
      // 文字：走った距離と、押されたスタンプ
      api.ui('km', '✈ ' + comma(cl(Math.round(p*40075), 0, 40075)) + ' km', 'mid', 80, 17, { rot: -3, color: p >= 1 ? '#ffe14d' : '' });
      for (j = 0; j < n; j++){ var sa = f - HITF[j]; api.ui('st' + j, WORDS[j][0], 'mid', 17 + j*19, 82, { color: WORDS[j][1], rot: [-9, 6, -5, 10][j], scale: sa < 6 ? 2.6 - sa*.23 : 1.2 + j*.1, size: j === 3 ? 'clamp(30px,5vw,56px)' : '' }); }
      orb(p, OR, st.v3);
      return { n: n, last: last };
    }
    function chase(p, bk, D, up){ var ps = PSI0 + 2*PI*(p - bk); orb(p, OR, v); cam(D*Math.sin(ps), EY + up - Math.cos(ps)*.9, D*Math.cos(ps), v.x*.55, EY + (v.y - EY)*.55, v.z*.55, 38); }

    /* ============ ① 0〜12：手元の超アップ ============ */
    if (f < F_C2){
      api.place(A, AX, 0, 1); api.pose(A, P.call); phone(); B.obj.visible = false;
      var h0 = jw(A, 'rHand'), e0 = eo(k(f, 0, 8));
      cam(h0.x + 1.0 - .35*e0, h0.y + .12, 1.55 - .6*e0, h0.x + .02, h0.y + .02, 0, 24);
      bdC = '#2a2350'; bdD = 1.4; radA = .35; radRot = f*.02;
      bars = .1*eo(k(f, 0, 5)) + .3*(1 - eo(k(f, 0, 5)));                       // 黒帯が外からバンと閉じてくる
      shx += (f % 4 < 2 ? 1 : -1)*.006;                                         // 呼び出しの震え
      api.ui('prr', 'プルルル…', 'mid', 30 + (f % 4 < 2 ? .4 : -.4), 30, { rot: -8, color: '#bfe6ff' });
    }
    /* ============ ② 12〜40：顔のアップ ============ */
    else if (f < F_WALK){
      api.place(A, AX, 0, 1); api.pose(A, P.call); phone(); B.obj.visible = false;
      A.obj.rotation.z = Math.sin(f*.18)*.025;
      var h1 = jw(A, 'head'), hx = h1.x, hy = h1.y, sn = back(k(f, F_C2, F_C2 + 6)), dr = k(f, F_C2, F_WALK);
      cam(hx + 1.9 - .55*sn - dr*.5, hy + .22 - dr*.1, 3.0 - 1.0*sn - dr*.3, hx + .3, hy + .06, 0, 26);    // 一気に寄ってから、回り込みつつじわっと寄る
      bdC = '#b79cf2'; bdD = 1.5; radA = .5; radRot = f*.012;
      if (f >= F_C2 + 2) api.ui('tel', 'あ、ちょっと来て〜', 'line', 66, 36, { scale: 2.2 - back(k(f, F_C2 + 2, F_C2 + 9))*.6, rot: -3 });
      if (f < F_C2 + 2) api.tint('#ffffff', .5);
    }
    /* ============ ③ 40〜60：相手の足もと ============ */
    else if (f < F_OTS){
      var wx = lp(3.7, 2.5, k(f, F_WALK, F_OTS)), wb = Math.abs(Math.sin((f - 40)*.35));
      api.place(A, AX, 0, 1); api.pose(A, P.call); phone();
      api.place(B, wx, wb*.06, -1); api.pose(B, 'guard'); B.obj.rotation.z = Math.sin((f - 40)*.35)*.07;
      cam(wx - .75, .14, 1.9, wx - .15, .42, 0, 36);
      shy += (1 - wb)*(1 - wb)*.012;                                            // 足が着くたびに小さく縦に
      api.ui('come', '今行きます〜', 'line', 62, 30, { rot: 3, scale: 1.3 });
    }
    /* ============ ④ 60〜80：肩ごし ============ */
    else if (f < F_WAVE){
      var arrive = AX + .95, wx2 = lp(2.5, arrive, sm(k(f, F_OTS, F_WAVE - 2))), walk = f < F_WAVE - 2, wb2 = Math.abs(Math.sin((f - 40)*.35));
      api.place(A, AX, 0, 1); api.pose(A, f < 74 ? 'guard' : P.waveW); phone();
      api.place(B, wx2, walk ? wb2*.06 : 0, -1); api.pose(B, 'guard'); if (walk) B.obj.rotation.z = Math.sin((f - 40)*.35)*.07;
      var d4 = k(f, F_OTS, F_WAVE);
      cam(AX - 1.35 + d4*.2, 1.62, 1.25 - d4*.1, .7, 1.1, 0, 36);
    }
    /* ============ ⑤ 80〜92：手を振る顔のアップ ============ */
    else if (f < F_HIT){
      api.place(A, AX, 0, 1); api.pose(A, 'byeH'); phone(); A.obj.rotation.z = Math.sin((f - 80)*.9)*.05; B.obj.visible = false;
      var h5 = jw(A, 'head'), z5 = back(k(f, 80, 85));
      cam(h5.x + 1.5 - .4*z5, h5.y + .2, 3.2 - 1.1*z5, h5.x + .25, h5.y + .16, 0, 28);
      bdC = '#ffb3d1'; bdD = 1.5; radA = .7; radRot = f*.05;
      api.ui('bye', 'またね👋', 'big', 66, 34, { scale: 2.2 - back(k(f, 80, 87))*1.0, rot: -5, size: 'clamp(44px,8vw,92px)' });
    }
    /* ============ ⑥ 92〜112：当たり → 水平に飛ぶ → カメラが振られて空へ ============ */
    else if (f < F_SPACE){
      var ar = AX + .95, stopF = f < F_FLY, fly = stopF ? 0 : f - F_FLY;
      api.place(A, AX + .12, 0, 1); api.pose(A, 'byeH'); phone(); A.obj.rotation.z = -.14 + (stopF ? 0 : Math.sin(fly*.5)*.03*Math.exp(-fly/8));
      if (stopF){ var ba = .14*(1 - (f - F_HIT)/8); api.place(B, ar + (rnd(f, 1) - .5)*2*ba, 0, -1); api.pose(B, 'hitH'); }
      else {
        var fx = ar + fly*1.0, fy = .75 + fly*.07;
        api.place(B, fx, fy, -1); api.pose(B, 'fall'); B.obj.rotation.z = -fly*.9; B.obj.scale.set(1, 1, 1.5);
        for (i = 0; i < st.lines.length; i++) on(st.lines[i], fx - 1.1 - i*.25, fy + .5 + (i - 2.5)*.22, .1).scale.set(1.2 + rnd(i, 2)*1.6, 1, 1);
      }
      if (f < F_HIT + 8){ var h6 = jw(B, 'head'); on(st.star, ar - .2, h6.y - .1, .4).scale.setScalar(.6 + (f - F_HIT)*.13); late.push(st.star); }
      var zp = stopF ? 1 - (f - F_HIT)/6*.5 : 0, pan = eo(k(f, F_FLY, F_FLY + 9))*4.2, sky = Math.pow(k(f, F_FLY + 4, F_SPACE), 2);
      cam(-.1 + pan*.55, 1.25, 5.6 - zp*1.5, -.1 + pan + zp*.3, 1.1 + sky*7, 0, 28);     // ズームの一撃 → ウィップパン
      if (!stopF) stkA = Math.sin(k(f, F_FLY, F_FLY + 10)*PI)*.8;
      if (stopF) shx += (rnd(f, 5) - .5)*.07;
      if (f < F_HIT + 4) api.tint((f - F_HIT) < 2 ? '#ffffff' : '#1b2130', .4);
      else if (f >= F_SPACE - 8) api.tint('#0b1030', k(f, F_SPACE - 8, F_SPACE));
      api.ui('bye', 'またね👋', 'big', 34, 26, { rot: -5, size: 'clamp(44px,8vw,92px)', alpha: 1 - k(f, F_FLY + 4, F_FLY + 10) });
    }
    /* ============ ⑦ 112〜134：宇宙。地球がせり上がる ============ */
    else if (f < F_HELLO){
      var p7 = prog(f), es7 = back(k(f, F_SPACE, F_SPACE + 12));
      earthScene(p7, es7);
      var pull = eo(k(f, F_SPACE, F_HELLO));
      chase(.02, .085, lp(3.8, 7.2, pull), lp(-.4, 1.7, pull));                 // 地表すれすれから、上がりながら引く
      if (f < F_SPACE + 6) api.tint('#0b1030', 1 - k(f, F_SPACE, F_SPACE + 6));
      if (f >= F_SPACE + 2) ttlS = (2.2 - back(k(f, F_SPACE + 2, F_SPACE + 10))*1.2)*(1 - k(f, F_HELLO - 4, F_HELLO));
    }
    /* ============ ⑧ 134〜172：Hello!　後ろから追う ============ */
    else if (f < F_CIAO){
      var p8 = prog(f), r8 = earthScene(p8, 1), pu8 = r8.last < 8 ? (1 - r8.last/8)*.9 : 0;
      chase(p8, .085, 6.9 - pu8, 1.7);
    }
    /* ============ ⑨ 172〜206：Ciao!　進む先の地表すれすれから見上げる ============ */
    else if (f < F_BONJ){
      var p9 = prog(f), r9 = earthScene(p9, 1), pu9 = r9.last < 8 ? (1 - r9.last/8) : 0, bx9 = st.v3.x, by9 = st.v3.y, bz9 = st.v3.z;
      var ps9 = PSI0 + 2*PI*(p9 + .1), D9 = 6.0 - pu9*.9 - k(f, F_CIAO, F_BONJ)*.4;          // 相手の少し前から、こちらへ飛んでくるのを迎える
      cam(D9*Math.sin(ps9), EY + .5 - Math.cos(ps9)*.9, D9*Math.cos(ps9), bx9*.6, EY + (by9 - EY)*.6, bz9*.6, 40);
    }
    /* ============ ⑩ 206〜236：Bonjour!　真上から ============ */
    else if (f < F_INS){
      var p10 = prog(f), r10 = earthScene(p10, 1), pu10 = r10.last < 8 ? (1 - r10.last/8) : 0, d10 = 10.5 - k(f, F_BONJ, F_INS)*.8 - pu10*1.6, a10 = (f - F_BONJ)*.006;
      cam(Math.sin(a10)*1.2, EY + d10*Math.cos(TILT), d10*Math.sin(TILT) + 1.0, st.v3.x*.3, EY, st.v3.z*.3, 36);
    }
    /* ============ ⑪ 236〜250：差し込み。屋上でスマホをシュッ ============ */
    else if (f < F_NIHAO){
      api.place(A, AX, 0, 1); api.pose(A, f < 240 ? P.swipeA : P.swipeB); phone(); B.obj.visible = false;
      var h11 = jw(A, 'rHand'), d11 = k(f, F_INS, F_NIHAO);
      cam(h11.x + .95 - d11*.12, h11.y + .42, 1.7 - d11*.15, h11.x - .05, h11.y + .12, 0, 26);
      bdC = '#bfe6ff'; bdD = 1.6; if (f >= 240){ stkA = (1 - k(f, 240, 247))*.6; }
      api.ui('next', '次は上海ね〜', 'line', 68, 34, { scale: 2 - back(k(f, F_INS + 1, F_INS + 7))*.5, rot: 3 });
      if (f >= 240 && f < 247) api.ui('shu', 'シュッ', 'mid', 34, 62, { rot: -10, color: '#1b2130', scale: 1.6 });
    }
    /* ============ ⑫ 250〜288：你好！　寄ってから、地球ごと揺れる一撃で引く ============ */
    else if (f < F_BACK){
      var p12 = prog(f), hit12 = f >= HITF[3], out12 = hit12 ? eo(k(f, HITF[3], HITF[3] + 4)) : 0;
      earthScene(p12, 1);
      var ps12 = PSI0 + 2*PI*(p12 - .06), D12 = lp(lp(6.2, 5.0, k(f, F_NIHAO, HITF[3])), 9.6, out12), tk = lp(.8, .4, out12);
      orb(p12, OR, v);
      cam(D12*Math.sin(ps12), EY + 1.2 - Math.cos(ps12)*.9, D12*Math.cos(ps12), v.x*tk, EY + (v.y - EY)*tk, v.z*tk, 38);
      if (!hit12 && f >= HITF[3] - 12){ shx += (rnd(f, 21) - .5)*.03; shy += (rnd(f, 22) - .5)*.03; }    // 地鳴り
      if (hit12 && f < HITF[3] + 6) api.tint(((f - HITF[3]) >> 1) % 2 ? '#1b2130' : '#ffffff', .45);
      if (hit12 && f < HITF[3] + 12) radA = .6*(1 - (f - HITF[3])/12);
    }
    /* ============ ⑬ 288〜322：大きく引く。一周が完成し、相手は出発点へ落ちていく ============ */
    else if (f < F_SIL){
      var p13 = prog(f), fallk = k(f, 300, 318);
      earthScene(Math.min(p13, 1.0), 1, 1);
      orb(1.0, OR - fallk*.7, v); if (p13 >= 1){ api.place(B, v.x, v.y, -1, BS*(1 - fallk*.85), v.z); api.pose(B, 'fall'); B.obj.rotation.z = f*.5; }
      var pl = eo(k(f, F_BACK, F_BACK + 14));
      cam(lp(-3, -.6, pl), EY + lp(1.5, 2.6, pl), lp(8, 13.5, pl) - k(f, F_BACK + 14, F_SIL)*.6, 0, EY - .1, 0, 38);
      if (f >= 296) lapS = 2.2 - back(k(f, 296, 303))*1.2;
      if (f >= 316){ on(st.glint, v.x, v.y, v.z + .1).scale.setScalar(Math.sin(k(f, 316, 322)*PI)*1.2 + .2); late.push(st.glint); }
      if (f >= F_SIL - 4) api.tint('#ffffff', k(f, F_SIL - 4, F_SIL)*.9);
    }
    /* ============ ⑭ 322〜346：無音。床すれすれ、帰ってくる相手 ============ */
    else if (f < F_REV){
      var bx14 = lp(-3.7, -2.5, k(f, F_SIL, F_REV)), wb14 = Math.abs(Math.sin(f*.5));
      api.place(A, AX, 0, 1); api.pose(A, 'guard'); phone();
      api.place(B, bx14, wb14*.03, 1, SC, .6); api.pose(B, 'guard'); B.obj.rotation.z = Math.sin(f*.5)*.1;
      on(st.bag, bx14 - .2*S4, 0, .6).scale.setScalar(S4); st.bag.rotation.z = Math.sin(f*.5 + 1)*.08 - .1;
      cam(bx14 + 1.3*SC, 1.0*SC, .6 + 5.0*SC, bx14 + .5*SC, .88*SC, .6, 28);
      bars = .15;
      if (f < F_SIL + 5) api.tint('#ffffff', .9*(1 - k(f, F_SIL, F_SIL + 5))); else api.tint('#1b2130', .16);
      if (f >= F_SIL + 8) api.ui('tada', '…ただいま', 'line', 60, 34, { rot: 2 });
    }
    /* ============ ⑮ 346〜384：クレーンで上がる。しわすがそびえている ============ */
    else if (f < F_WIND){
      var wk = k(f, F_REV, 372), bx15 = lp(-2.5, BX, wk), turned = f >= 374, see = f >= 362, bz15 = lp(.6, 0, sm(k(f, 356, 374)));
      api.place(A, AX, 0, 1); api.pose(A, see ? 'cuteH' : 'guard'); phone(); if (see) A.obj.scale.set(1, 1 + .05*(1 - k(f, 362, 368)), 1);
      api.place(B, bx15, wk < 1 ? Math.abs(Math.sin(f*.5))*.03 : 0, turned ? -1 : 1, SC, bz15); api.pose(B, 'guard'); if (wk < 1) B.obj.rotation.z = Math.sin(f*.5)*.1;
      on(st.bag, bx15 - (turned ? -.2 : .2)*S4, 0, bz15).scale.setScalar(S4); st.bag.rotation.z = wk < 1 ? Math.sin(f*.5 + 1)*.08 - .1 : 0;
      var lo = sm(k(f, F_REV, 366)), dl = k(f, 366, F_WIND);
      cam(lp(-2.5 + 1.3*SC, -.1, lo), lp(1.0*SC, 1.25, lo) + dl*.05, lp(.6 + 5.0*SC, 6.3, lo) - dl*.5, lp(-2.5 + .5*SC, -.45, lo), lp(.88*SC, .95, lo), lp(.6, 0, lo), 28);
      bars = .15; api.tint('#1b2130', .16*(1 - k(f, 362, 370)));
      if (see) api.ui('cute', 'カワイイ〜❤', 'line', 60, 22, { scale: 2 - back(k(f, 362, 369))*.5, rot: -3 });
    }
    /* ============ 決め（384〜） ============ */
    else {
      var wind = f < IMP, stop = f >= IMP && f < BOOM, after = f >= BOOM, r = f - BOOM, sq = f - IMP;
      // しわす：振りかぶり（1 フレームで極端に、溜めは長く）→ 振り下ろし → 余韻を粘る → またね
      if (wind){ var wu = eo(k(f, F_WIND, F_WIND + 8)); api.place(A, AX - .1*wu, 0, 1); A.obj.rotation.z = .22*wu + Math.sin(f*1.3)*.008; api.pose(A, P.wind); A.obj.scale.set(1, 1 + .06*wu, 1); }
      else if (f < F_END + 6){ api.place(A, AX + .3, 0, 1); A.obj.rotation.z = -.72 + (after ? Math.sin(r*.5)*.03*Math.exp(-r/8) : 0); api.pose(A, 'phH'); }
      else { var up = eo(k(f, F_END + 6, F_END + 16)); api.place(A, AX + .3 - up*.25, 0, 1); A.obj.rotation.z = -.72*(1 - up); if (up < .5) api.pose(A, 'phH'); else api.pose(A, f < F_NAME + 26 ? 'byeH' : 'win'); }
      phone();
      // 相手：見上げる → コツン → しばらく何も起きない → 震えが育つ → 釘のように床へ
      var trem = stop && sq > 8 ? Math.pow((sq - 8)/22, 2)*.05 : 0, sink = after ? eo(k(r, 0, 3)) : 0;
      api.place(B, BX + (rnd(f, 1) - .5)*2*trem + (after && r < 14 ? (rnd(f, 2) - .5)*.08*(1 - r/14) : 0), -bury*sink, -1, SC); api.pose(B, wind ? 'guard' : 'hitH');
      if (stop && sq < 4) B.obj.scale.set(SC*1.14, SC*(.78 + sq*.055), SC*1.14);
      if (!after) on(st.bag, BX + .22, 0, 0).scale.setScalar(S4); else { var bt2 = r/60; on(st.bag, BX + .22 + bt2*3.5, Math.max(0, 5*bt2 - 16*bt2*bt2), bt2*2).scale.setScalar(S4); st.bag.rotation.z = Math.min(r*.3, PI/2); }
      var hb = jw(B, 'head'), hbx = hb.x, hby = hb.y;
      if (stop){ on(st.kotsu, hbx + .2, hby + .22 + Math.min(sq, 6)*.008, .25).scale.setScalar(sq < 4 ? .6 + sq*.1 : 1); st.kotsu.rotation.z = -.1; late.push(st.kotsu); }
      // 大衝撃：明暗のトゲ・輪・床の割れ・がれき・たんこぶ
      if (after && (f < F_ORB || f >= F_END)){
        if (r < 16){ on(st.burst, BX, .25, .5).scale.setScalar(r < 3 ? .6 + r*.25 : 1.3 + Math.sin(r*1.3)*.07); late.push(st.burst); }
        if (r < 30){ on(st.shock, BX, .03, 0).scale.setScalar(.3 + r*.26); st.shock.material.opacity = Math.max(0, .9 - r/30); on(st.shock2, BX, .025, 0).scale.setScalar(.2 + r*.19); st.shock2.material.opacity = Math.max(0, .7 - r/26); }
        for (i = 0; i < st.cracks.length; i++){ var ca = i*PI*2/9 + rnd(i, 3)*.5, c1 = on(st.cracks[i], BX, .012, 0); c1.rotation.y = ca; c1.scale.set(eo(k(r, 0, 5))*(.6 + rnd(i, 5)*.9), 1, 1); }
        for (i = 0; i < st.debris.length; i++){ var da = i*PI/6 + rnd(i, 6), dv = 1.2 + rnd(i, 7)*2.2, dt = r/60, dy = (3.8 + rnd(i, 8)*4.4)*dt - 14*dt*dt; if (dy > 0){ var db = on(st.debris[i], BX + Math.cos(da)*dv*dt*1.6, dy, Math.sin(da)*dv*dt*.8 + .2); db.rotation.z = r*.4; db.rotation.x = r*.3; } }
        if (r >= 12){ on(st.bump, hbx, hby + .13*S4 + .02, 0).scale.setScalar(back(k(r, 12, 22))*S4*1.2); for (i = 0; i < 3; i++){ var pa = r*.16 + i*PI*2/3; on(st.piyo[i], hbx + Math.cos(pa)*.16, hby + .2, Math.sin(pa)*.16 + .05); late.push(st.piyo[i]); } }
      }

      /* ⑯ 384〜400：床からのあおり。振りかぶる */
      if (f < F_CU1){
        var cw = k(f, F_WIND, F_CU1); cam(BX + 1.3 - cw*.18, .26, 1.75 - cw*.25, AX + .1, 1.2, 0, 52);
        bars = .13; api.tint('#1b2130', k(f, F_WIND, F_CU1)*.32);
        if (f >= F_WIND + 6){ var ph = jw(A, 'rHand'); on(st.glint, ph.x - .05, ph.y + .14, .3).scale.setScalar(Math.sin(k(f, F_WIND + 6, F_CU1)*PI)*.9); late.push(st.glint); }
      }
      /* ⑰ 400〜410：スマホの角の超アップ */
      else if (f < F_CU2){
        B.obj.visible = false; st.bag.visible = false;
        var h17 = jw(A, 'rHand'), hx17 = h17.x, hy17 = h17.y, d17 = k(f, F_CU1, F_CU2);
        cam(hx17 + .75 - d17*.1, hy17 - .3, 1.25 - d17*.15, hx17 - .02, hy17 + .1, 0, 28);
        bdC = '#1b2130'; bdD = 1.6; radA = .8; radRot = f*.06; bars = .15;
        on(st.glint, hx17 - .04, hy17 + .17, .25).scale.setScalar(.25 + back(k(f, F_CU1, F_CU1 + 6))*.5); late.push(st.glint);
      }
      /* ⑱ 410〜418：見上げる相手を真上から。影が落ちてくる */
      else if (f < IMP){
        A.obj.visible = false;
        var d18 = k(f, F_CU2, IMP);
        cam(BX - .28*S4, hby + (1.5 - d18*.25)*S4, (.95 - d18*.1)*S4, BX + .03, hby - .12*S4, 0, 30);
        on(st.shadow, BX, .008, 0).scale.setScalar((.25 + d18*.45)*S4); st.shadow.material.opacity = .2 + d18*.4;
        on(st.q, hbx + .16*S4, hby + .2*S4, .1*S4).scale.setScalar(S4*.7*back(k(f, F_CU2, F_CU2 + 5))); st.q.rotation.z = -.2; late.push(st.q);
        bars = .15; api.tint('#1b2130', .1 + d18*.25);
      }
      /* ⑲⑳㉑ 418〜448：コツン → 無音の止め。10F ごとに一段ずつ寄る */
      else if (stop){
        var step = f < FIN ? 0 : f < F_P3 ? 1 : 2, dz = (f - [IMP, FIN, F_P3][step])*.012;
        if (step === 0) cam(BX - .15, .42, 2.6 - dz, BX - .18, .42, 0, 30);
        else if (step === 1) cam(BX - .05, hby + .12, 1.5 - dz, BX - .06, hby + .1, 0, 26);
        else cam(BX + .05, hby + .2, .78 - dz*.5, BX + .03, hby + .13, 0, 24);
        bars = [.15, .19, .23][step];
        if (sq < 3) api.tint('#ffffff', .35 - sq*.1);
        else if (sq > 8){ api.tint('#1b2130', (sq - 8)/22*.5); radA = (sq - 8)/22*.75; radRot = sq*.03; radC = '#1b2130'; }
      }
      /* ㉒ 448〜470：大衝撃。高い所からの引き */
      else if (f < F_ORB){
        var pb = eo(k(r, 0, 4));
        cam(lp(BX + .05, -.5, pb), lp(hby + .2, 2.9, pb), lp(.8, 7.4, pb) + r*.02, lp(BX, -.1, pb), lp(.3, .5, pb), 0, lp(24, 30, pb));
        quake(BOOM, 10, .24, 'y'); quake(BOOM + 10, 12, .17, 'x');
        bars = .1; if (r < 8) radA = .8*(1 - r/8);
        api.ui('don', 'ズドン！！', 'big', 76, 70, { rot: 6, scale: 1.9 - back(k(r, 0, 6))*1.1, color: '#ffe14d', size: 'clamp(44px,8vw,92px)' });
      }
      /* ㉓ 470〜490：宇宙から見た地球。出発点がピカッ */
      else if (f < F_END){
        A.obj.visible = false; B.obj.visible = false; st.bag.visible = false;
        var q = f - F_ORB, wob = Math.sin(q*.9)*Math.exp(-q/7)*.09;
        on(st.space, 0, EY, 0); on(st.stars, 0, EY, 0); st.stars.rotation.y = f*.0015;
        on(st.earth, 0, EY - wob*.5, 0).scale.set(1 + wob, 1 - wob, 1 + wob);
        for (i = 0; i < 51; i++){ orb(i/50, ER + .5, v); on(st.dots[i], v.x, v.y, v.z); }
        orb(0, ER + .12, v);
        on(st.star, v.x, v.y, v.z + .1).scale.setScalar(q < 4 ? .5 + q*.45 : 2.0 - k(q, 4, 20)*1.1); late.push(st.star);
        on(st.ring, v.x, v.y, v.z + .05).scale.setScalar(.3 + q*.2); st.ring.material.opacity = Math.max(0, .9 - q/16); late.push(st.ring);
        cam(-1.2, EY + 1.6, 11.5 - eo(k(q, 0, 5))*1.5 + q*.02, -.3, EY - .1, 0, 38);
        if (q < 3) api.tint('#ffffff', .5 - q*.15);
        if (q >= 5) api.ui('sat', '※ 宇宙からも見えました', 'line', 50, 80, { scale: 1.3 });
      }
      /* ㉔ 490〜560：あおりで余韻 → 引いて、またね */
      else {
        if (f < F_NAME){ var d24 = k(f, F_END, F_NAME); cam(BX + 1.15 - d24*.1, .2, 1.9 - d24*.1, AX + .35, .95, 0, 50); bars = .1; }
        else { var z24 = back(k(f, F_NAME, F_NAME + 7)), d25 = k(f, F_NAME, LEN); cam(-.25, 1.05 + d25*.1, 6.6 - z24*1.0 - d25*.4, -.25, .85, 0, 28); bars = .1*(1 - eo(k(f, F_NAME + 12, F_NAME + 24))); }
        if (f >= F_NAME + 6 && f < F_NAME + 36) api.ui('bye2', 'またね👋', 'line', 62, 46, { scale: 1.9 - back(k(f, F_NAME + 6, F_NAME + 12))*.5, rot: -3 });
        if (f >= F_NAME){ var dmT = st.dm[dmg]; if (!dmT){ dmT = st.dm[dmg] = api.text('出張おつかれ  -' + dmg, .46, '#ffcf3a', '#1b2130'); dmT.renderOrder = 13; st.root.add(dmT); st.all.push(dmT); }
          on(dmT, -.25, 1.72, .6).scale.setScalar(2 - back(k(f, F_NAME, F_NAME + 8))); late.push(dmT); st.dmOn = dmT; }
        if (f >= F_NAME && f < F_NAME + 2) api.tint('#ffffff', .35);
      }

      // 音：きらめき → 風切り → コツン（極小）→ 無音の止め → 大衝撃
      snd(F_CU1 + 1, function(){ api.sfx('chime'); });
      snd(IMP - 2, function(){ api.sfx('harisen_swing'); });
      snd(IMP, function(){ api.sfx('cursor'); });
      if (o && (o.short || o.skip === 3)) snd(FIN, function(){ api.sfx('cursor'); });      // 飛ばして来たときは、ここでコツン
      snd(BOOM, function(){ api.hit('hv'); api.sfx('explosion'); api.flash(4); });
      snd(BOOM + 12, function(){ api.sfx('bounce'); });
      snd(F_ORB + 1, function(){ api.hit('star'); });
      snd(F_NAME, function(){ api.hit('md'); api.sfx('confirm'); });
    }

    /* 音（決めより前） */
    if (f < F_WIND){
      snd(1, function(){ api.sfx('cutin'); api.flash(1); });
      snd(3, function(){ api.sfx('cursor'); }); snd(8, function(){ api.sfx('cursor'); });
      snd(F_C2 + 1, function(){ api.sfx('chime'); });
      [41, 49, 58, 67, 76].forEach(function(F0){ snd(F0, function(){ api.sfx('step'); }); });
      snd(F_WAVE, function(){ api.sfx('harisen_swing'); });
      snd(F_HIT, function(){ api.hit('md'); api.sfx('harisen'); });
      snd(F_FLY, function(){ api.sfx('whistle_fall'); });
      snd(F_SPACE + 1, function(){ api.sfx('cutin'); });
      for (i = 0; i < 4; i++) (function(i){ snd(HITF[i], function(){ api.hit(i < 2 ? 'md' : 'hv'); api.sfx('step_heavy'); if (i === 3) api.flash(2); }); })(i);
      snd(240, function(){ api.sfx('harisen_swing'); });
      snd(296, function(){ api.sfx('confirm'); });
      // 322〜384 は無音
    }

    /* カメラと、画面に貼りつく物をまとめて置く */
    api.cam(cx + shx, cy + shy, cz, tx + shx, ty + shy, tz, fov);
    for (i = 0; i < late.length; i++) api.face(late[i]);
    if (st.burst.visible) st.burst.rotateZ((f - BOOM)*.13);
    if (st.glint.visible) st.glint.rotateZ(f*.3);
    if (st.dmOn && st.dmOn.visible) st.dmOn.rotateZ(.05);
    for (i = 0; i < 4; i++) if (st.words[i].visible && f >= HITF[i]) st.words[i].rotateZ(WROT[i]);
    var hud = st.hud, hh = Math.tan(fov*PI/360);
    hud.visible = true; hud.position.set(cx + shx, cy + shy, cz); hud.scale.set(1, 1, 1); api.face(hud);
    var bh = bars*2*hh; st.barT.visible = st.barB.visible = bars > .002;
    st.barT.position.set(0, hh - bh/2, -1); st.barT.scale.set(hh*12, bh, 1); st.barB.position.set(0, -hh + bh/2, -1); st.barB.scale.set(hh*12, bh, 1);
    st.rad.visible = radA > .01; st.rad.position.set(0, 0, -1); st.rad.scale.set(hh*5.6, hh*5.6, 1); st.rad.rotation.z = radRot; st.rad.material.opacity = radA; st.rad.material.color.set(radC);
    st.stk.visible = stkA > .01; st.stk.position.set(0, 0, -1); st.stk.scale.set(hh*8, hh*2, 1); st.stk.material.opacity = stkA; st.stkTex.offset.x = -f*.17;
    st.tTtl.visible = ttlS > .01; st.tTtl.position.set(-hh*.7, hh*.42, -1); st.tTtl.rotation.z = .07; st.tTtl.scale.setScalar(hh*.3*ttlS);
    st.tLap.visible = lapS > .01; st.tLap.position.set(0, -hh*.42, -1); st.tLap.rotation.z = .06; st.tLap.scale.setScalar(hh*.3*lapS);
    st.bd.visible = !!bdC; if (bdC){ var dd = Math.sqrt((tx - cx)*(tx - cx) + (ty - cy)*(ty - cy) + (tz - cz)*(tz - cz)) + bdD; st.bd.position.set(0, 0, -dd); st.bd.scale.set(dd*hh*10, dd*hh*4, 1); st.bd.material.color.set(bdC); }
  },

  clear: function(api, st){ if (st && st.all) for (var i = 0; i < st.all.length; i++) st.all[i].visible = false; }
};
})();
