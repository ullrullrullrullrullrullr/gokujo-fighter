/* なー「加工800%」— 3本技の演出（SUPER-CONTRACT.md の形で登録する）
   カット割り（60fps）
     0〜 40  カットイン：スマホを構え、8F でウインク、12F でパシャ「当方加工までがお化粧なので」
    40〜180  加工スライダー 100 → 200 → 400 → 800%。押すたびに体が弾けて伸び、カメラは遅れて引く（一瞬フレームからはみ出す）
   180〜214  相手の寄り。空から巨大な指が2本おりてきて、えりをつまんで「ひょい」
   214〜252  見上げる引き。216F で 1F のうちに頭上へ掲げる「どっ」
   252〜276  無音の溜め。月が奥に見える（短縮版・飛ばしは 270 から）
   276〜296  「せい！」投げ。止め 20F、相手は伸びて大きく震える
   296〜326  月まで飛んで、キラッ。月にばんそうこう
   326〜368  スライダーが 0% に戻り、元の大きさで「美女です」。相手の影が落ちてくる
   368〜414  着地でクレーター（止め 8F）。足だけ出ている相手をパシャ。「加工800% -400」 */
(function(){
var LEN = 414, FIN = 270, THROW = 276, MOONHIT = 320, BACK = 326, POOF = 332, LAND = 368;
var STEP = [62, 104, 146], SIZE = [1, 2, 4, 8], KNOB = [.12, .4, .68, .96], PCT = ['100%', '200%', '400%', '800%', '0%'];
var MOON = [26, 38, -70];

function sg(f, a, b){ return f <= a ? 0 : f >= b ? 1 : (f-a)/(b-a); }
function eo(t){ return 1 - (1-t)*(1-t)*(1-t); }
function back(t){ var c = 2.4; t -= 1; return 1 + (c+1)*t*t*t + c*t*t; }   // 行き過ぎて少し戻す
function lerp(a, b, t){ return a + (b-a)*t; }

function build(api){
  var T = api.T, st = { all:[], v1:new T.Vector3(), v2:new T.Vector3() }, i;
  function reg(o){ api.add(o); st.all.push(o); o.visible = false; return o; }
  function basic(col, o){ return new T.MeshBasicMaterial(Object.assign({ color:col, fog:false }, o || {})); }
  function hudMat(col){ return basic(col, { depthTest:false, depthWrite:false, transparent:true }); }
  function hudMesh(geo, col, ro){ var m = new T.Mesh(geo, hudMat(col)); m.renderOrder = ro; return m; }
  function hudText(s, h, fill, stroke, ro){ var m = api.text(s, h, fill, stroke); m.material.depthTest = false; m.material.fog = false; m.renderOrder = ro; return m; }
  function star4(c1, c2){ var g = new T.Group(); [[c2, 1.25, -.001], [c1, 1, 0]].forEach(function(q){ [0, Math.PI/2].forEach(function(r, j){ var s = new T.Shape(); var L = j ? .6 : 1; s.moveTo(0, L); s.lineTo(.09, 0); s.lineTo(0, -L); s.lineTo(-.09, 0); var m = new T.Mesh(new T.ShapeGeometry(s), basic(q[0], { depthTest:false, transparent:true, side:T.DoubleSide })); m.rotation.z = r; m.scale.setScalar(q[1]); m.position.z = q[2]; m.renderOrder = 30; g.add(m); }); }); return g; }

  // カットインの背景：ピンクの幕に星
  st.bg = reg(new T.Mesh(new T.PlaneGeometry(60, 34), basic('#ffc2dc')));
  st.bg2 = reg(new T.Group()); for (i = 0; i < 9; i++){ var sp = new T.Mesh(new T.PlaneGeometry(60, .5), basic(i % 2 ? '#ffd9ea' : '#ffaccf')); sp.position.y = (i - 4)*1.1; sp.rotation.z = .0; st.bg2.add(sp); }
  st.tw = []; for (i = 0; i < 7; i++) st.tw.push(reg(star4('#ffffff', '#e0559a')));

  // 月（奥）。当たったあとのばんそうこう
  var cv = document.createElement('canvas'); cv.width = cv.height = 256; var x = cv.getContext('2d');
  x.fillStyle = '#fff3c4'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill(); x.lineWidth = 8; x.strokeStyle = '#1b2130'; x.stroke();
  [[80, 90, 26], [160, 70, 16], [170, 160, 30], [95, 175, 14], [60, 135, 10]].forEach(function(c){ x.fillStyle = '#e9d58e'; x.beginPath(); x.arc(c[0], c[1], c[2], 0, 7); x.fill(); });
  st.moon = reg(new T.Mesh(new T.PlaneGeometry(18, 18), basic('#ffffff', { map:new T.CanvasTexture(cv), transparent:true })));
  st.patch = new T.Group(); [.6, -.6].forEach(function(r){ var b = new T.Mesh(new T.PlaneGeometry(4.6, 1.3), basic('#f2c9a0')); b.rotation.z = r; b.position.z = .05; st.patch.add(b); var p = new T.Mesh(new T.PlaneGeometry(1.5, 1.0), basic('#fbe9d6')); p.rotation.z = r; p.position.z = .08; st.patch.add(p); }); st.patch.position.set(-1.5, 1.2, 0); st.moon.add(st.patch);

  // 加工スライダー（画面に貼る）。幅 1 を基準に作り、描くときに画面の幅へ合わせる
  st.sl = reg(new T.Group());
  var base = hudMesh(new T.PlaneGeometry(1.34, .2), '#1b2130', 40); base.position.set(-.06, .015, 0); st.sl.add(base);
  var base2 = hudMesh(new T.PlaneGeometry(1.32, .18), '#fff7fb', 41); base2.position.set(-.06, .015, 0); st.sl.add(base2);
  var tr = hudMesh(new T.PlaneGeometry(1.02, .05), '#1b2130', 42); tr.position.x = .5 - .5 + .0; st.sl.add(tr); st.track = tr; tr.position.set(0, 0, 0);
  var fg = new T.PlaneGeometry(1, .03); fg.translate(.5, 0, 0); st.fill = hudMesh(fg, '#ff5fa8', 43); st.fill.position.set(-.5, 0, 0); st.sl.add(st.fill);
  KNOB.forEach(function(k){ var tk = hudMesh(new T.PlaneGeometry(.012, .07), '#1b2130', 43); tk.position.set(-.5 + k, 0, 0); st.sl.add(tk); });
  st.knob = new T.Group(); st.knob.add(hudMesh(new T.CircleGeometry(.052, 20), '#1b2130', 44)); st.knob.add(hudMesh(new T.CircleGeometry(.04, 20), '#ffffff', 45)); st.knob.add(hudMesh(new T.CircleGeometry(.018, 12), '#ff5fa8', 46)); st.sl.add(st.knob);
  var ttl = hudText('加工', .075, '#ff5fa8', '#1b2130', 46); ttl.position.set(-.62, .012, 0); st.sl.add(ttl);
  st.pct = PCT.map(function(s, j){ var m = hudText(s, .085, j === 3 ? '#ff3b3b' : '#1b2130', '#ffffff', 47); st.sl.add(m); return m; });

  // つまむ指（寄りのカット用）。つけ根を上、指先が原点で合う
  st.fing = reg(new T.Group()); st.fingers = [];
  [1, -1].forEach(function(sn){ var pv = new T.Group(); pv.position.y = 2.6; var fm = api.sphere(.17, '#fbe3d2'); fm.scale.set(1, 7.7, 1); fm.position.y = -1.3; pv.add(fm);
    var nail = api.sphere(.1, '#ff9ec6'); nail.scale.set(1, 1.6, .5); nail.position.set(0, -2.32, .14); pv.add(nail); st.fing.add(pv); st.fingers.push(pv); });

  // 投げの線・放射・星
  var tg = new T.PlaneGeometry(1, 1); tg.translate(.5, 0, 0); st.trail = reg(new T.Mesh(tg, basic('#ffffff', { transparent:true, side:T.DoubleSide, depthTest:false }))); st.trail.renderOrder = 28;
  st.trail2 = reg(new T.Mesh(tg, basic('#1b2130', { transparent:true, side:T.DoubleSide, depthTest:false }))); st.trail2.renderOrder = 27;
  st.burst = reg(new T.Group()); st.rays = [];
  for (i = 0; i < 12; i++){ var rg = new T.PlaneGeometry(1, .16); rg.translate(.5, 0, 0); var rm = new T.Mesh(rg, basic(['#ffffff', '#1b2130', '#ff5fa8'][i % 3], { side:T.DoubleSide, transparent:true, depthTest:false })); rm.renderOrder = 29; st.burst.add(rm); st.rays.push(rm); }
  st.star = reg(star4('#ffffff', '#1b2130'));

  // 落ちてくる影・クレーター・がれき・土けむり
  st.shadow = reg(new T.Mesh(new T.CircleGeometry(1, 24), basic('#1b2130', { transparent:true, opacity:.4, depthWrite:false }))); st.shadow.rotation.x = -Math.PI/2;
  st.crater = reg(new T.Group());
  var c1 = new T.Mesh(new T.CircleGeometry(1.15, 28), basic('#6b5a4c')); c1.rotation.x = -Math.PI/2; c1.position.y = .012; st.crater.add(c1);
  var c2 = new T.Mesh(new T.CircleGeometry(.8, 28), basic('#3a2f2c')); c2.rotation.x = -Math.PI/2; c2.position.y = .018; st.crater.add(c2);
  var c3 = new T.Mesh(new T.RingGeometry(1.1, 1.24, 28), basic('#1b2130')); c3.rotation.x = -Math.PI/2; c3.position.y = .02; st.crater.add(c3);
  for (i = 0; i < 7; i++){ var ck = new T.Mesh(new T.PlaneGeometry(1.1, .06), basic('#1b2130')); ck.rotation.x = -Math.PI/2; ck.rotation.z = i*.9 + .3; ck.position.set(Math.cos(i*.9 + .3)*1.7, .015, -Math.sin(i*.9 + .3)*1.7); st.crater.add(ck); }
  st.rim = []; for (i = 0; i < 8; i++){ var rb = api.box(.34, .2, .3, i % 2 ? '#cdbba4' : '#a89682'); st.crater.add(rb); rb.position.set(Math.cos(i*.785)*1.2, .08, Math.sin(i*.785)*1.2); rb.rotation.set(i, i*2, i*.7); st.rim.push(rb); }
  st.deb = []; for (i = 0; i < 10; i++) st.deb.push(reg(api.box(.2, .16, .18, i % 2 ? '#cdbba4' : '#8a7868')));
  st.dust = []; for (i = 0; i < 7; i++) st.dust.push(reg(api.sphere(.4, '#efe4d4')));
  st.ring = reg(new T.Mesh(new T.RingGeometry(.82, 1, 32), basic('#ffffff', { transparent:true, side:T.DoubleSide, depthWrite:false }))); st.ring.rotation.x = -Math.PI/2;
  st.puff = []; for (i = 0; i < 6; i++) st.puff.push(reg(api.sphere(.3, '#ffffff')));
  return st;
}

function draw(api, st, f, A, B, o){
  var PI = Math.PI, i, k, t, cam = null, shx = 0, shy = 0, hud = [];
  for (i = 0; i < st.all.length; i++) st.all[i].visible = false;
  function put(obj, x, y, z){ obj.visible = true; obj.position.set(x, y, z || 0); return obj; }
  function who(F, pose, x, y, dir, sc, z){ api.place(F, x, y, dir, sc || 1, z || 0); api.pose(F, pose); }
  function C(px, py, pz, tx, ty, tz, fov){ cam = [px, py, pz, tx, ty, tz, fov]; }
  function quake(f0, len, amp, axis, far){ if (f < f0 || f >= f0 + len) return; var d = 1 - (f - f0)/len, sgn = ((f - f0) % 2 ? -1 : 1), a = amp*d*d*(.75 + api.hash(f, 7)*.5)*sgn*(far || 1); if (axis === 'v') shy += a; else shx += a; }   // far：カメラが遠いほど振幅を大きく
  function hands(F){ F.obj.updateMatrixWorld(true); F.J.rHand.getWorldPosition(st.v1); F.J.lHand.getWorldPosition(st.v2); return st.v1.add(st.v2).multiplyScalar(.5); }
  function burst(x, y, z, t, size, seed){ if (t < 0 || t >= 1) return; var g = put(st.burst, x, y, z); hud.push([g, 'face']);
    for (var j = 0; j < 12; j++){ var m = st.rays[j], kk = .7 + api.hash(seed, j)*.6; m.rotation.z = j*PI/6 + api.hash(seed, j + 40)*.4; var r0 = size*(.4 + eo(t)*.7)*kk; m.position.set(Math.cos(m.rotation.z)*r0, Math.sin(m.rotation.z)*r0, 0); m.scale.set(size*(1 - t)*.8*kk + .001, (1 - t*.7)*size*.45, 1); } }

  // 月：カットインのあとはずっと奥にある。当たったら揺れて、ばんそうこう
  if (f >= 40){ put(st.moon, MOON[0], MOON[1], MOON[2]); k = sg(f, MOONHIT, MOONHIT + 14); st.moon.scale.setScalar(f >= MOONHIT ? 1 + Math.sin(k*PI*3)*.12*(1 - k) : 1); st.moon.rotation.z = f >= MOONHIT ? Math.sin(k*PI*4)*.1*(1 - k) : 0; st.patch.visible = f >= MOONHIT + 4; }

  // 大きさ：スライダーを押すたびに段で伸びる。体は先に、カメラは遅れて
  var S = 1, Sc = 1, stage = 0, e = 0;
  for (i = 0; i < 3; i++){ S += (SIZE[i + 1] - SIZE[i])*back(sg(f, STEP[i], STEP[i] + 9)); Sc += (SIZE[i + 1] - SIZE[i])*eo(sg(f, STEP[i] + 4, STEP[i] + 16)); if (f >= STEP[i]){ stage = i + 1; e = Math.sin(PI*sg(f, STEP[i], STEP[i] + 10))*.13; } }
  if (f >= POOF){ k = eo(sg(f, POOF, POOF + 6)); S = lerp(8, 1, k); e = -Math.sin(PI*sg(f, POOF, POOF + 9))*.2; }
  var ax = -.8 - (S - 1)*.35, bx = .8 + (Math.min(Sc, 8) - 1)*.12;
  function naa(pose, dir){ who(A, pose, ax, 0, dir || 1, 1); A.obj.scale.set(S*(1 - e), S*(1 + e*1.6), S*(1 - e)); if (A.phone) A.phone.visible = /^kako/.test(pose); }

  // スライダーのつまみ
  var kn = KNOB[0], label = 0, slShake = 0;
  for (i = 0; i < 3; i++){ if (f >= STEP[i] - 8 && f < STEP[i]) kn += (api.hash(f, 3) - .5)*.012*(i + 1); kn += (KNOB[i + 1] - KNOB[i])*back(sg(f, STEP[i], STEP[i] + 6)); if (f >= STEP[i]) label = i + 1; }
  if (f >= STEP[2] && f < STEP[2] + 24) slShake = (1 - sg(f, STEP[2], STEP[2] + 24));
  if (f >= BACK + 2){ kn = lerp(KNOB[3], 0, eo(sg(f, BACK + 2, BACK + 7))); if (f >= BACK + 5) label = 4; }
  function slider(yN, wN){ st.sl.visible = true; st.knob.position.set(-.5 + kn, 0, 0); st.fill.scale.set(Math.max(.001, Math.min(kn, 1.02)), 1, 1);
    for (var j = 0; j < 5; j++){ st.pct[j].visible = j === label; } var pm = st.pct[label], pop = 1;
    for (j = 0; j < 3; j++) if (f >= STEP[j] && f < STEP[j] + 10) pop = 1 + (1 - sg(f, STEP[j], STEP[j] + 10))*(.5 + j*.35);
    if (f >= BACK + 5 && f < BACK + 14) pop = 1 + (1 - sg(f, BACK + 5, BACK + 14))*.6;
    pm.position.set(Math.max(-.44, Math.min(.5, -.5 + kn)), .125, 0); pm.scale.setScalar(pop*(label === 3 ? 1.25 : 1));
    hud.push([st.sl, 'hud', (api.hash(f, 11) - .5)*.03*slShake, yN + (api.hash(f, 12) - .5)*.03*slShake, wN]); }

  /* ===== 0〜40：カットイン ===== */
  if (f < 40){
    B.obj.visible = false;
    var snap = f >= 8;
    who(A, snap ? 'kakoH' : 'kakoW', -.8, 0, 1, 1); if (A.phone) A.phone.visible = true; A.obj.rotation.y = .55;
    if (snap){ k = sg(f, 8, 14); A.obj.scale.set(1.06 - back(k)*.06, .9 + back(k)*.1, 1); A.obj.rotation.z = -.06*back(k); }
    else { k = sg(f, 0, 7); A.obj.scale.set(1 + k*.05, 1 - k*.06, 1); }
    if (!snap) C(-.35, 1.32, 2.5 - f*.02, -.78, 1.28, 0, 28);
    else { k = eo(sg(f, 8, 40)); C(-.25 + k*.05, 1.2, 2.15 - k*.2, -.74, 1.32 + k*.02, 0, 30); quake(12, 8, .03, 'v'); }
    hud.push([st.bg, 'behind', 1.5, 0]); hud.push([st.bg2, 'behind', 1.45, -.35 + f*.004]);
    for (i = 0; i < 7; i++){ var tw = st.tw[i]; if (!snap) continue; t = ((f + i*5) % 14)/14; tw.scale.setScalar(.12 + Math.sin(t*PI)*.2*(.6 + api.hash(i, 2)*.8)); hud.push([tw, 'hudFar', (api.hash(i, 5) - .5)*1.7, (api.hash(i, 6) - .5)*1.5]); }
    if (f >= 12 && f < 30) api.ui('n_pasha', 'パシャ', 'cue', 70, 26 - back(sg(f, 12, 18))*4, { rot:8, color:'#ffffff' });
    if (f >= 14) api.ui('n_line', '当方加工までがお化粧なので', 'line', 50, 84, { scale:1.3 });
    if (api.cross(1)) api.sfx('cutin');
    if (api.cross(12)){ api.sfx('camera_shutter'); api.flash(2); }
  }

  /* ===== 40〜180：加工スライダー ===== */
  else if (f < 180){
    var pre = (stage < 3 && f >= STEP[stage] - 10);       // 押す前は画面を見る（構え）
    naa(pre ? 'kakoW' : ['kakoH', 'bijoH', 'wwwH', 'winB'][stage]);
    who(B, ['guard', 'block', 'hitH', 'cblock'][stage], bx, 0, -1, 1);
    if (stage >= 1){ k = stage === 3 ? .05 : .02*stage; B.obj.position.x += (api.hash(f, 4) - .5)*k; }     // 相手はだんだん震える
    if (stage === 2 || stage === 3){ var jump = sg(f, STEP[stage - 1], STEP[stage - 1] + 12); B.obj.position.y = Math.sin(jump*PI)*.25*stage; }   // 地ひびきで浮く
    C(.1 - (Sc - 1)*.1, .9 + .25*Sc, 4.6 + 3.4*Sc, -.1 - (Sc - 1)*.15, .64*Sc, 0, 28);
    for (i = 0; i < 3; i++){ quake(STEP[i], 10 + i*5, .04 + i*.03, 'v', 1 + SIZE[i + 1]*.35); if (i === 2) quake(STEP[i] + 12, 12, .05, 'h', 3); }
    slider(-.7, 1.15);
    var words = ['盛れた', '超盛れた', '盛りすぎ'];
    for (i = 0; i < 3; i++) if (f >= STEP[i] && f < STEP[i] + 28) api.ui('n_more', words[i], i === 2 ? 'big' : 'cue', 66, 26 - back(sg(f, STEP[i], STEP[i] + 7))*5, { rot:6 - i*5, scale:1 + i*.25, color:i === 2 ? '#ff3b3b' : '#ffffff' });
    if (stage === 3 && f >= STEP[2] + 14) api.ui('n_b', '← 相手', 'line', 70, 66);
    for (i = 0; i < 3; i++){
      if (api.cross(STEP[i] - 8)) api.sfx('cursor');
      if (api.cross(STEP[i])){ api.sfx('camera_shutter'); api.hit(i === 0 ? 'md' : 'hv'); api.flash(i + 1); }
      if (api.cross(STEP[i] + 5)) api.sfx(i === 2 ? 'explosion' : 'step_heavy');
    }
  }

  /* ===== 180〜214：指でつまむ（相手の寄り）===== */
  else if (f < 214){
    naa('throwW');
    var down = eo(sg(f, 183, 196)), pinch = f >= 199, liftK = sg(f, 203, 214), lift = liftK*liftK*3.2;
    var fy = lerp(5.5, 1.36, down) + lift, open = pinch ? .05 : .3 - Math.sin(sg(f, 196, 199)*PI)*.06;
    who(B, pinch ? 'air' : 'hitH', bx, pinch ? lift + .12 : 0, -1, 1);
    if (!pinch) B.obj.position.x += (api.hash(f, 4) - .5)*.05;
    else { B.obj.rotation.z = Math.sin((f - 199)*.5)*.16; B.obj.scale.set(.94, 1.08, 1); }
    put(st.fing, bx + .02, fy, .0); st.fingers[0].rotation.z = open; st.fingers[1].rotation.z = -open; st.fingers[0].position.x = -Math.sin(open)*2.6 - .15; st.fingers[1].position.x = Math.sin(open)*2.6 + .15;
    put(st.shadow, bx, .02, 0); st.shadow.scale.setScalar(.4 + down*.9); st.shadow.material.opacity = .15 + down*.3;
    C(bx + .5, .9, 5.4 - down*.5, bx, 1.55 + lift*.35, 0, 32); quake(199, 6, .04, 'v');
    api.tint('#1b2130', .1 + down*.14);
    if (pinch) api.ui('n_hyoi', 'ひょい', 'cue', 66, 34 - liftK*10, { rot:-8 });
    else if (f >= 186) api.ui('n_q', '！？', 'cue', 64, 44);
    slider(-.76, .8);
    if (api.cross(183)) api.sfx('whistle_fall');
    if (api.cross(199)){ api.sfx('bounce'); api.hit('lt'); }
  }

  /* ===== 214〜296：掲げる「どっ」→ 無音 →「せい！」（止め 20F）===== */
  else if (f < THROW + 20){
    var thrown = f >= THROW, up = f >= 216;
    naa(thrown ? 'throwF' : up ? 'throwH' : 'throwW');
    if (up && !thrown){ k = sg(f, 216, 224); A.obj.scale.set(S*(1.08 - back(k)*.08), S*(.86 + back(k)*.14), S); if (f >= 252) A.obj.position.x += (api.hash(f, 2) - .5)*.05; }   // 掲げた瞬間に伸び、溜めでは力んで震える
    if (thrown) A.obj.position.x += (f % 2 ? .04 : -.04);                                                                        // 与えた側は小さく
    var h = hands(A), hx = h.x, hy = h.y, hz = h.z, dx = MOON[0] - hx, dy = MOON[1] - hy, dz = MOON[2] - hz, dl = Math.sqrt(dx*dx + dy*dy + dz*dz);
    if (!thrown){ who(B, 'air', hx + .1, hy - .5, -1, 2.4, hz); B.obj.rotation.z = Math.sin(f*.9)*.12; B.obj.position.x += (api.hash(f, 4) - .5)*.06; }
    else { var pt = f - THROW, amp = .5*(1 - pt/20)*(1 - pt/20) + .08, off = 2.6 + pt*.05;     // 受けた側は大きく震え、投げた向きへ伸びる
      who(B, 'fall', hx + dx/dl*off + (f % 2 ? amp : -amp), hy + dy/dl*off + (f % 2 ? -amp*.6 : amp*.6), -1, 1, hz + dz/dl*off);
      B.obj.rotation.z = Math.atan2(dy, dx) - PI/2; B.obj.scale.set(1.3, 4.4, 1.3);
      burst(hx + dx/dl*1.2, hy + dy/dl*1.2, hz + 1.5, sg(f, THROW, THROW + 20), 4.2, 5);
      put(st.trail2, hx, hy, hz); st.trail2.rotation.z = Math.atan2(dy, dx); st.trail2.scale.set(off + 1.2, .5, 1); st.trail2.material.opacity = .9;
      put(st.trail, hx, hy + .05, hz + .01); st.trail.rotation.z = Math.atan2(dy, dx); st.trail.scale.set(off + 1, .28, 1); st.trail.material.opacity = 1; }
    k = sg(f, 214, THROW);
    if (!thrown) C(1.4 - k*.3, .3, 13.2 - k*1.0, -2.5, 8.3, 0, 56);
    else C(1.0, .3, 11.4, -1.6, 9.0, 0, 52);
    quake(216, 12, .1, 'v', 3); quake(THROW, 10, .16, 'v', 4); quake(THROW + 10, 12, .12, 'h', 4);
    if (f >= 252 && !thrown) api.tint('#101430', .28);
    if (up && f < 252) api.ui('n_do', 'どっ', 'big', 30, 42 - back(sg(f, 216, 223))*6, { scale:1.7, rot:-8 });
    else if (!thrown && f >= 252) api.ui('n_do', 'どっ', 'big', 30, 36, { scale:1.7, rot:-8, alpha:.45 });
    if (thrown) api.ui('n_sei', 'せい！', 'big', 34, 36, { scale:3.4 - back(sg(f, THROW, THROW + 6))*1.0, rot:-10, color:'#ff3b3b' });
    if (!thrown) slider(-.78, .7);
    if (api.cross(216)){ api.sfx('step_heavy'); api.hit('md'); }
    if (api.cross(THROW)){ api.sfx('harisen'); api.hit('hv'); api.sfx('explosion'); api.flash(4); }
  }

  /* ===== 296〜326：月まで ===== */
  else if (f < BACK){
    naa('throwF');
    var h2 = hands(A), kk = eo(sg(f, THROW + 20, MOONHIT)), hit2 = f >= MOONHIT;
    var px = lerp(h2.x + 2, MOON[0] - 1.5, kk), py = lerp(h2.y + 2, MOON[1] + 1.2, kk), pz = lerp(h2.z, MOON[2] + 1, kk);
    if (!hit2){ who(B, 'fall', px, py, -1, 2.4 + kk*3, pz); B.obj.rotation.z = f*1.3; }
    else B.obj.visible = false;
    var ang = Math.atan2(py - h2.y, px - h2.x), len2 = Math.sqrt((px - h2.x)*(px - h2.x) + (py - h2.y)*(py - h2.y));
    if (!hit2){ put(st.trail, lerp(h2.x, px, kk*.8), lerp(h2.y, py, kk*.8), lerp(h2.z, pz, kk*.8)); st.trail.rotation.z = ang; st.trail.scale.set(len2*(1 - kk*.8), .3*(1 - kk*.6), 1); st.trail.material.opacity = 1 - kk*.5; }
    if (f >= MOONHIT - 2){ k = sg(f, MOONHIT - 2, BACK); put(st.star, MOON[0] - 1.5, MOON[1] + 1.2, MOON[2] + 2); st.star.scale.setScalar(Math.sin(Math.min(1, k*1.6)*PI)*16 + .01); st.star.rotation.z = k*1.2; hud.push([st.star, 'face']); }
    k = sg(f, THROW + 20, BACK); C(-3 + k*1.5, 3, 24, 12 + k*3, 22 + k*5, -30, 40);
    quake(MOONHIT, 6, .1, 'v', 2);
    if (hit2) api.ui('n_kira', 'キラッ', 'cue', 66, 30, { color:'#ffffff' });
    if (api.cross(THROW + 21)) api.sfx('whistle_fall');
    if (api.cross(MOONHIT)){ api.sfx('stars'); api.hit('lt'); api.flash(1); }
  }

  /* ===== 326〜：0% に戻って「美女です」→ 着地 ===== */
  else {
    var landed = f >= LAND, lt = f - LAND, stop = landed && lt < 8, photo = f >= LAND + 26;
    naa(f < POOF ? 'throwF' : photo ? 'kakoH' : 'bijoH', 1);
    if (f >= POOF && !photo) A.obj.rotation.y = .35;
    if (landed && lt < 16){ k = sg(f, LAND + 2, LAND + 16); A.obj.position.y = Math.sin(k*PI)*.28; }           // 衝撃で、決めポーズのまま浮く
    for (i = 0; i < 6; i++){ t = (f - POOF - i*.4)/10; if (t >= 0 && t < 1){ var a = i*PI/3; put(st.puff[i], -.8 + Math.cos(a)*t*1.3, 1.0 + Math.sin(a)*t*1.1, .3); st.puff[i].scale.setScalar((1 - t)*1.4 + .01); } }
    var cx = 1.15;
    if (!landed){ B.obj.visible = false; k = sg(f, POOF + 8, LAND);
      if (f >= POOF + 8){ put(st.shadow, cx, .02, 0); st.shadow.scale.setScalar(.15 + k*k*1.0); st.shadow.material.opacity = .15 + k*.4; }
      if (f >= LAND - 5){ var fk = sg(f, LAND - 5, LAND); who(B, 'fall', cx, lerp(9, .4, fk), -1, 1); B.obj.rotation.z = PI; B.obj.scale.set(.7, 1.7, .7); B.obj.position.y += 1.6; } }
    else {
      // 逆さに刺さって、足だけ出ている
      who(B, ((lt/7 | 0) % 2 && lt > 10 && lt < 40) ? 'airUp' : 'air', cx, 0, -1, 1); B.obj.rotation.z = PI; B.obj.position.y = 1.02 + (stop ? (f % 2 ? .06 : -.06) : 0); B.obj.position.x += stop ? (f % 2 ? .1 : -.1)*(1 - lt/8) : 0;
      if (stop) B.obj.scale.set(1.3, .8, 1.3);
      put(st.crater, cx, 0, 0); k = back(sg(f, LAND, LAND + 5)); st.crater.scale.set(k, 1, k);
      for (i = 0; i < 10; i++){ t = lt - 1; var da = i*.63 + api.hash(i, 1), v = .05 + api.hash(i, 2)*.05, vy = .16 + api.hash(i, 3)*.1, yy = .1 + vy*t - .008*t*t; if (t >= 0 && yy > 0){ put(st.deb[i], cx + Math.cos(da)*(1 + v*t*8), yy, Math.sin(da)*(.6 + v*t*5)); st.deb[i].rotation.set(t*.3, t*.2 + i, t*.25); } }
      for (i = 0; i < 7; i++){ t = (lt - i*.5)/26; if (t >= 0 && t < 1){ var qa = i*.9; put(st.dust[i], cx + Math.cos(qa)*(.8 + eo(t)*1.6), .2 + eo(t)*(.2 + api.hash(i, 8)*.5), Math.sin(qa)*(.5 + eo(t)*.8) - .3); st.dust[i].scale.setScalar((.3 + eo(t)*.6)*(1 - t*t)); } }
      if (lt < 14){ t = lt/14; put(st.ring, cx, .05, 0); st.ring.scale.setScalar(.6 + eo(t)*3.6); st.ring.material.opacity = 1 - t; }
      burst(cx, .5, 1.2, sg(f, LAND, LAND + 14), 1.0, 9);
    }
    k = sg(f, BACK, LEN); C(.3, 1.25 - k*.05, 5.3 - k*.3, .2, .95, 0, 28);
    quake(LAND, 10, .2, 'v'); quake(LAND + 10, 10, .1, 'h');
    if (!landed) slider(-.76, .8);
    if (f >= POOF + 6 && f < LAND - 2) api.ui('n_bijo', '美女です', 'line', 30, 30, { scale:1.5 });
    if (f >= POOF && f < POOF + 14) api.ui('n_shu', 'しゅん', 'cue', 40, 40 - back(sg(f, POOF, POOF + 6))*4, { color:'#ffffff' });
    if (landed && lt < 22) api.ui('n_don', 'ドゴォ', 'big', 66, 34 - back(sg(f, LAND, LAND + 6))*6, { rot:8, scale:1.4, color:'#ff3b3b' });
    if (f >= LAND + 22) api.ui('n_name', '加工800% -' + (o && o.dmg || 400), 'big', 50, 22 - back(sg(f, LAND + 22, LAND + 29))*4, { rot:-3, scale:1.2 });
    if (photo && f < LAND + 40) api.ui('n_pasha2', 'パシャ', 'cue', 34, 40, { rot:-8, color:'#ffffff' });
    if (api.cross(BACK + 2)) api.sfx('cancel');
    if (api.cross(POOF)) api.sfx('slip');
    if (api.cross(POOF + 10)) api.sfx('whistle_fall');
    if (api.cross(LAND)){ api.sfx('explosion'); api.hit('hv'); api.flash(3); }
    if (api.cross(LAND + 22)) api.sfx('chime');
    if (api.cross(LAND + 27)){ api.sfx('camera_shutter'); api.flash(1); }
  }

  // カメラを決めてから、画面に貼る物（スライダー・背景・放射）を置く
  if (!cam) cam = [0, 1.35, 6.2, 0, 1, 0, 28];
  api.cam(cam[0] + shx, cam[1] + shy, cam[2], cam[3] + shx, cam[4] + shy, cam[5], cam[6]);
  var vx = cam[3] - cam[0], vy2 = cam[4] - cam[1], vz = cam[5] - cam[2], L = Math.sqrt(vx*vx + vy2*vy2 + vz*vz), hh = Math.tan(cam[6]*PI/360);
  for (i = 0; i < hud.length; i++){ var q = hud[i], ob = q[0];
    if (q[1] === 'face'){ api.face(ob); if (ob === st.star) ob.rotateZ(f*.05); continue; }
    var d = q[1] === 'behind' ? L + q[2] : q[1] === 'hudFar' ? L + 1.2 : 2;
    ob.visible = true; ob.position.set(cam[0] + shx + vx/L*d, cam[1] + shy + vy2/L*d, cam[2] + vz/L*d); api.face(ob);
    if (q[1] === 'behind'){ ob.rotateZ(q[3]); }
    else if (q[1] === 'hudFar'){ ob.translateX(q[2]*hh*d*1.7); ob.translateY(q[3]*hh*d); ob.rotateZ(f*.04); }
    else { var w = hh*d*16/9; ob.translateX(q[2]*w); ob.translateY(q[3]*hh*d); ob.scale.setScalar(w*q[4]); }
  }
}

function clear(api, st){ for (var i = 0; i < st.all.length; i++) st.all[i].visible = false; }

(window.FIGHT_CINE = window.FIGHT_CINE || {}).naa = {
  name: '加工800%', len: LEN, shortLen: 40 + LEN - FIN, finishF: FIN,
  build: build, draw: draw, clear: clear
};
})();
