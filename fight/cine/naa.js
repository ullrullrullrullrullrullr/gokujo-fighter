/* なー「加工800%」— 3本技の演出（SUPER-CONTRACT.md の形で登録する）
   全 564F = 9.4 秒、23 カット（60fps）。draw は f だけから絶対値で決める（足し込まない）。音は api.cross で 1 回だけ。
     0〜 12  ① スマホの手元へ一気に寄る（黒帯）
    12〜 40  ② ウインクの顔アップ、カメラは顔を回り込む。14F でパシャ「当方加工までがお化粧なので」
    40〜 60  ③ 屋上をあおりで見せる。加工スライダーが下から入る
    60〜 70  ④ スライダーの手元：指先が 200% へ
    70〜100  ⑤ 横から。体が弾けて 2 倍、カメラは遅れて引く「盛れた」
   100〜108  ⑥ 手元：400% へ
   108〜138  ⑦ 相手の足もとからのあおり。4 倍「超盛れた」
   138〜156  ⑧ 手元：暗い中で指がためらい、震え、最後に振り切って 800%
   156〜196  ⑨ クレーン：足もとから一気に引き上げて全身。8 倍「盛りすぎ」
   196〜218  ⑩ 空の高さの顔アップ（回り込み）「WWWWWWWW」
   218〜238  ⑪ 真上からの見おろし。豆粒の相手
   238〜262  ⑫ 相手の寄り。空から指がおりてくる
   262〜278  ⑬ つまんで「ひょい」。カメラは見上げながら追う
   278〜312  ⑭ 見上げる引き。頭上へ掲げて「どっ」。空が暮れはじめる
   312〜334  ⑮ 無音：指先でぶら下がる相手の寄り
   334〜378  ⑯ 無音：月を背にした影絵。ゆっくり寄る（短縮版・飛ばしは 372 から）
   378〜398  ⑰「せい！」止め 20F。画角を一撃で詰め、明暗のフラッシュ、相手は伸びて大きく震える
   398〜422  ⑱ カメラを振り上げ、月へ一気に寄る。相手は点になる
   422〜446  ⑲ 月の大写し。428F でキラッ、月にばんそうこう
   446〜458  ⑳ 手元：0% へ戻す
   458〜496  ㉑ 昼に戻る。しゅんと縮んで「美女です」（低い位置から回り込み）
   496〜520  ㉒ 着地でクレーター（止め 8F、縦→横の揺れ）
   520〜564  ㉓ 足だけ出ている相手と自撮り。写真の枠に「加工800% -400」
   桜井流：構えは 1F で切り替える／ヒットの瞬間の形を止めで長く見せる／受けた側を大きく・与えた側を小さく震わせ、大→小に収束／
     揺れは縦→横で型を変え、カメラが遠いほど大きく／フラッシュは明暗交互／効果は暗い色を混ぜる／行き過ぎて少し戻す／
     決めの前は無音／音はアタック重視で段が上がるほど重く。 */
(function(){
var PI = Math.PI;
var EST = 40, K1 = 60, G1 = 70, K2 = 100, G2 = 108, K3 = 138, G3 = 156, FACE = 196, POV = 218, FING = 238, PINCH = 262, DO = 278, UP = 282,
    DANG = 312, SIL = 334, FIN = 372, THROW = 378, REL = 398, MOON = 422, MHIT = 428, BACK = 446, BIJO = 458, LAND = 496, SELF = 520, LEN = 564;
var GROW = [G1, G2, G3], PUSH = [K1 + 4, K2 + 2, K3 + 13], SIZE = [1, 2, 4, 8], KNOB = [.12, .4, .68, .96], PCT = ['100%', '200%', '400%', '800%', '0%'];
var BXS = [.8, 1.0, 1.3, 1.64], CX = 1.15;

function sg(f, a, b){ return f <= a ? 0 : f >= b ? 1 : (f - a)/(b - a); }
function eo(t){ return 1 - (1 - t)*(1 - t)*(1 - t); }
function eio(t){ return t*t*(3 - 2*t); }
function back(t){ var c = 2.4; t -= 1; return 1 + (c + 1)*t*t*t + c*t*t; }   // 行き過ぎて少し戻す
function lerp(a, b, t){ return a + (b - a)*t; }

function build(api){
  var T = api.T, st = { all:[], v1:new T.Vector3(), v2:new T.Vector3(), v3:new T.Vector3(), v4:new T.Vector3(), v5:new T.Vector3(), R:new T.Vector3(), U:new T.Vector3(), Fw:new T.Vector3(), probe:new T.Object3D() }, i;
  function reg(o){ api.add(o); st.all.push(o); o.visible = false; return o; }
  function basic(col, o){ return new T.MeshBasicMaterial(Object.assign({ color:col, fog:false }, o || {})); }
  function hudMat(col, o){ return basic(col, Object.assign({ depthTest:false, depthWrite:false, transparent:true }, o || {})); }
  function hudMesh(geo, col, ro, o){ var m = new T.Mesh(geo, hudMat(col, o)); m.renderOrder = ro; return m; }
  function hudText(s, h, fill, stroke, ro){ var m = api.text(s, h, fill, stroke); m.material.depthTest = false; m.material.fog = false; m.renderOrder = ro; return m; }
  function star4(c1, c2, ro){ var g = new T.Group(); [[c2, 1.25, -.001], [c1, 1, 0]].forEach(function(q){ [0, PI/2].forEach(function(r, j){ var s = new T.Shape(); var L = j ? .6 : 1; s.moveTo(0, L); s.lineTo(.09, 0); s.lineTo(0, -L); s.lineTo(-.09, 0); var m = new T.Mesh(new T.ShapeGeometry(s), basic(q[0], { depthTest:false, transparent:true, side:T.DoubleSide })); m.rotation.z = r; m.scale.setScalar(q[1]); m.position.z = q[2]; m.renderOrder = ro || 36; g.add(m); }); }); return g; }
  function canvas(w, h){ var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // 背景の幕（斜めのしま。色は描くときに決める）
  var cv = canvas(256, 256), x = cv.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#e4e4e4';
  for (i = -4; i < 8; i += 2){ x.beginPath(); x.moveTo(i*64, 0); x.lineTo(i*64 + 64, 0); x.lineTo(i*64 + 64 - 256, 256); x.lineTo(i*64 - 256, 256); x.fill(); }
  var stripe = new T.CanvasTexture(cv); stripe.wrapS = stripe.wrapT = T.RepeatWrapping; stripe.repeat.set(3, 3);
  st.bg = reg(new T.Mesh(new T.PlaneGeometry(2, 2), basic('#ffc2dc', { map:stripe })));
  st.tw = []; for (i = 0; i < 6; i++) st.tw.push(reg(star4('#ffffff', '#e0559a')));

  // 画面いっぱいの幕（夜・フラッシュ・手元カットの地）、集中線、黒帯
  st.cur = reg(hudMesh(new T.PlaneGeometry(2, 2), '#0b1030', 30));
  cv = canvas(512, 512); x = cv.getContext('2d'); x.translate(256, 256);
  for (i = 0; i < 44; i++){ var a = i/44*PI*2 + api.hash(i, 3)*.1, w = .012 + api.hash(i, 7)*.03, r0 = 95 + api.hash(i, 9)*80; x.fillStyle = 'rgba(255,255,255,' + (i % 3 ? 1 : .6) + ')'; x.beginPath(); x.moveTo(Math.cos(a)*r0, Math.sin(a)*r0); x.lineTo(Math.cos(a - w)*380, Math.sin(a - w)*380); x.lineTo(Math.cos(a + w)*380, Math.sin(a + w)*380); x.fill(); }
  st.lines = reg(hudMesh(new T.PlaneGeometry(2, 2), '#ffffff', 32, { map:new T.CanvasTexture(cv) }));
  st.bar = [reg(hudMesh(new T.PlaneGeometry(2, 2), '#05060c', 60)), reg(hudMesh(new T.PlaneGeometry(2, 2), '#05060c', 60))];

  // 夜空の星（奥に固定）と月。幕より後・奥行きつきで描くので、幕で暗くなった体や街が月の前で影絵になる
  cv = canvas(1024, 512); x = cv.getContext('2d');
  for (i = 0; i < 150; i++){ x.fillStyle = 'rgba(255,255,' + (200 + (api.hash(i, 4)*55 | 0)) + ',' + (.5 + api.hash(i, 5)*.5) + ')'; x.beginPath(); x.arc(api.hash(i, 1)*1024, api.hash(i, 2)*512, 1.2 + api.hash(i, 3)*2.2, 0, 7); x.fill(); }
  st.nst = reg(new T.Mesh(new T.PlaneGeometry(250, 140), basic('#ffffff', { map:new T.CanvasTexture(cv), transparent:true, depthWrite:false }))); st.nst.renderOrder = 30.5;
  cv = canvas(256, 256); x = cv.getContext('2d');
  x.fillStyle = '#fff3c4'; x.beginPath(); x.arc(128, 128, 122, 0, 7); x.fill(); x.lineWidth = 8; x.strokeStyle = '#1b2130'; x.stroke();
  [[80, 90, 26], [160, 70, 16], [170, 160, 30], [95, 175, 14], [60, 135, 10]].forEach(function(c){ x.fillStyle = '#e9d58e'; x.beginPath(); x.arc(c[0], c[1], c[2], 0, 7); x.fill(); });
  st.moon = reg(new T.Group()); st.moonM = basic('#ffffff', { map:new T.CanvasTexture(cv), transparent:true, depthWrite:false });
  var md = new T.Mesh(new T.PlaneGeometry(1, 1), st.moonM); md.renderOrder = 31; st.moon.add(md);
  st.patch = new T.Group(); [.6, -.6].forEach(function(r){ var b = new T.Mesh(new T.PlaneGeometry(.26, .075), basic('#f2c9a0', { transparent:true, depthWrite:false })); b.rotation.z = r; b.position.z = .002; b.renderOrder = 31.2; st.patch.add(b); var p = new T.Mesh(new T.PlaneGeometry(.085, .058), basic('#fbe9d6', { transparent:true, depthWrite:false })); p.rotation.z = r; p.position.z = .004; p.renderOrder = 31.4; st.patch.add(p); }); st.patch.position.set(-.085, .065, 0); st.moon.add(st.patch);

  // 加工スライダー（画面に貼る）。幅 1 を基準に作り、描くときに画面の幅へ合わせる
  st.sl = reg(new T.Group());
  var base = hudMesh(new T.PlaneGeometry(1.34, .2), '#1b2130', 40); base.position.set(-.06, .015, 0); st.sl.add(base);
  var base2 = hudMesh(new T.PlaneGeometry(1.32, .18), '#fff7fb', 41); base2.position.set(-.06, .015, 0); st.sl.add(base2);
  st.sl.add(hudMesh(new T.PlaneGeometry(1.02, .05), '#1b2130', 42));
  var fg = new T.PlaneGeometry(1, .03); fg.translate(.5, 0, 0); st.fill = hudMesh(fg, '#ff5fa8', 43); st.fill.position.set(-.5, 0, 0); st.sl.add(st.fill);
  KNOB.forEach(function(k){ var tk = hudMesh(new T.PlaneGeometry(.012, .07), '#1b2130', 43); tk.position.set(-.5 + k, 0, 0); st.sl.add(tk); });
  st.knob = new T.Group(); st.knob.add(hudMesh(new T.CircleGeometry(.052, 20), '#1b2130', 44)); st.knob.add(hudMesh(new T.CircleGeometry(.04, 20), '#ffffff', 45)); st.knob.add(hudMesh(new T.CircleGeometry(.018, 12), '#ff5fa8', 46)); st.sl.add(st.knob);
  var ttl = hudText('加工', .075, '#ff5fa8', '#1b2130', 46); ttl.position.set(-.62, .012, 0); st.sl.add(ttl);
  st.pct = PCT.map(function(s, j){ var m = hudText(s, .085, j === 3 ? '#ff3b3b' : '#1b2130', '#ffffff', 47); st.sl.add(m); return m; });

  // 手元カットの指先（平らな絵。指先が原点、つけ根は下へ）
  st.tip = reg(new T.Group());
  function cap(wd, len, col, ro, dy){ var g = new T.PlaneGeometry(wd, len); g.translate(0, -len/2 - wd/2 + dy, 0); st.tip.add(hudMesh(g, col, ro)); var c = new T.CircleGeometry(wd/2, 18); c.translate(0, -wd/2 + dy, 0); st.tip.add(hudMesh(c, col, ro)); }
  cap(.21, 1.6, '#1b2130', 50, .015); cap(.18, 1.6, '#fbe3d2', 51, 0);
  var ng = new T.CircleGeometry(.062, 16); ng.scale(1, 1.25, 1); ng.translate(0, -.1, 0); st.tip.add(hudMesh(ng, '#1b2130', 52));
  ng = new T.CircleGeometry(.05, 16); ng.scale(1, 1.25, 1); ng.translate(0, -.1, 0); st.tip.add(hudMesh(ng, '#ff7fb8', 53));

  // つまむ指（寄りのカット用）。つけ根を上、指先が原点で合う
  st.fing = reg(new T.Group()); st.fingers = [];
  [1, -1].forEach(function(){ var pv = new T.Group(); pv.position.y = 2.6; var fm = api.sphere(.17, '#fbe3d2'); fm.scale.set(1, 7.7, 1); fm.position.y = -1.3; pv.add(fm);
    var nail = api.sphere(.1, '#ff9ec6'); nail.scale.set(1, 1.6, .5); nail.position.set(0, -2.32, .14); pv.add(nail); st.fing.add(pv); st.fingers.push(pv); });
  st.sweat = reg(api.sphere(.06, '#9fe3ff'));

  // 投げの線・放射・星
  var tg = new T.PlaneGeometry(1, 1); tg.translate(.5, 0, 0); st.trail = reg(new T.Mesh(tg, basic('#ffffff', { transparent:true, side:T.DoubleSide, depthTest:false }))); st.trail.renderOrder = 34;
  st.trail2 = reg(new T.Mesh(tg, basic('#1b2130', { transparent:true, side:T.DoubleSide, depthTest:false }))); st.trail2.renderOrder = 33;
  st.burst = reg(new T.Group()); st.rays = [];
  for (i = 0; i < 12; i++){ var rg = new T.PlaneGeometry(1, .16); rg.translate(.5, 0, 0); var rm = new T.Mesh(rg, basic(['#ffffff', '#1b2130', '#ff5fa8'][i % 3], { side:T.DoubleSide, transparent:true, depthTest:false })); rm.renderOrder = 35; st.burst.add(rm); st.rays.push(rm); }
  st.star = reg(star4('#ffffff', '#1b2130', 37));

  // 落ちてくる影・クレーター・がれき・土けむり
  st.shadow = reg(new T.Mesh(new T.CircleGeometry(1, 24), basic('#1b2130', { transparent:true, opacity:.4, depthWrite:false }))); st.shadow.rotation.x = -PI/2;
  st.crater = reg(new T.Group());
  var c1 = new T.Mesh(new T.CircleGeometry(1.15, 28), basic('#6b5a4c')); c1.rotation.x = -PI/2; c1.position.y = .012; st.crater.add(c1);
  var c2 = new T.Mesh(new T.CircleGeometry(.8, 28), basic('#3a2f2c')); c2.rotation.x = -PI/2; c2.position.y = .018; st.crater.add(c2);
  var c3 = new T.Mesh(new T.RingGeometry(1.1, 1.24, 28), basic('#1b2130')); c3.rotation.x = -PI/2; c3.position.y = .02; st.crater.add(c3);
  for (i = 0; i < 7; i++){ var ck = new T.Mesh(new T.PlaneGeometry(1.1, .06), basic('#1b2130')); ck.rotation.x = -PI/2; ck.rotation.z = i*.9 + .3; ck.position.set(Math.cos(i*.9 + .3)*1.7, .015, -Math.sin(i*.9 + .3)*1.7); st.crater.add(ck); }
  for (i = 0; i < 8; i++){ var rb = api.box(.34, .2, .3, i % 2 ? '#cdbba4' : '#a89682'); st.crater.add(rb); rb.position.set(Math.cos(i*.785)*1.2, .08, Math.sin(i*.785)*1.2); rb.rotation.set(i, i*2, i*.7); }
  st.deb = []; for (i = 0; i < 10; i++) st.deb.push(reg(api.box(.2, .16, .18, i % 2 ? '#cdbba4' : '#8a7868')));
  st.dust = []; for (i = 0; i < 7; i++) st.dust.push(reg(api.sphere(.4, '#efe4d4')));
  st.ring = reg(new T.Mesh(new T.RingGeometry(.82, 1, 32), basic('#ffffff', { transparent:true, side:T.DoubleSide, depthWrite:false }))); st.ring.rotation.x = -PI/2;
  st.puff = []; for (i = 0; i < 6; i++) st.puff.push(reg(api.sphere(.3, '#ffffff')));

  // 写真の枠（画面の半分を 1 として作る。枠の外は暗く落とす）
  st.frame = reg(new T.Group());
  var FX = .7, FT = .8, FB = -.86, BAND = .3, BD = .045;
  function fr(x0, y0, x1, y1, col, ro, al){ var m = hudMesh(new T.PlaneGeometry(x1 - x0, y1 - y0), col, ro); m.material.opacity = al == null ? 1 : al; m.position.set((x0 + x1)/2, (y0 + y1)/2, 0); st.frame.add(m); }
  fr(-4, FT, 4, 4, '#0b1030', 54, .6); fr(-4, -4, 4, FB, '#0b1030', 54, .6); fr(-4, FB, -FX, FT, '#0b1030', 54, .6); fr(FX, FB, 4, FT, '#0b1030', 54, .6);
  fr(-FX, FT - BD*1.8, FX, FT, '#ffffff', 56); fr(-FX, FB, FX, FB + BAND, '#ffffff', 56); fr(-FX, FB, -FX + BD, FT, '#ffffff', 56); fr(FX - BD, FB, FX, FT, '#ffffff', 56);
  return st;
}

function draw(api, st, f, A, B, o){
  var i, k, t, cam = null, hh = .25, shx = 0, shy = 0, hud = [];
  var asp = Math.max(.6, Math.min(2.6, (window.innerWidth || 16)/(window.innerHeight || 9)));
  for (i = 0; i < st.all.length; i++) st.all[i].visible = false;
  st.moonM.opacity = 1; st.moon.scale.set(1, 1, 1); st.patch.visible = false;

  function put(obj, x, y, z){ obj.visible = true; obj.position.set(x, y, z || 0); return obj; }
  function who(F, pose, x, y, dir, sc, z){ api.place(F, x, y, dir, sc || 1, z || 0); api.pose(F, pose); }
  /* カメラ：その場で向きを決め、画面の右・上・奥の向きを控える（画面に貼る物と月の置き場所に使う） */
  function C(px, py, pz, tx, ty, tz, fov, roll){ cam = [px, py, pz, tx, ty, tz, fov || 28, roll || 0]; api.cam(px, py, pz, tx, ty, tz, cam[6], cam[7]); api.face(st.probe);
    st.R.set(1, 0, 0).applyQuaternion(st.probe.quaternion); st.U.set(0, 1, 0).applyQuaternion(st.probe.quaternion); st.Fw.set(0, 0, -1).applyQuaternion(st.probe.quaternion); hh = Math.tan(cam[6]*PI/360); }
  function ray(xN, yN, D, out){ return out.set(cam[0], cam[1], cam[2]).addScaledVector(st.Fw, D).addScaledVector(st.R, xN*hh*D*asp).addScaledVector(st.U, yN*hh*D); }
  function quake(f0, len, amp, axis, far){ if (f < f0 || f >= f0 + len) return; var d = 1 - (f - f0)/len, sgn = ((f - f0) % 2 ? -1 : 1), a = amp*d*d*(.75 + api.hash(f, 7)*.5)*sgn*(far || 1); if (axis === 'v') shy += a; else shx += a; }   // far：カメラが遠いほど振幅を大きく
  function hands(F){ F.obj.updateMatrixWorld(true); F.J.rHand.getWorldPosition(st.v1); F.J.lHand.getWorldPosition(st.v2); return st.v1.add(st.v2).multiplyScalar(.5); }
  function head(F, sc){ F.obj.updateMatrixWorld(true); if (F.J && F.J.head) return F.J.head.getWorldPosition(st.v4); return st.v4.set(F.obj.position.x, F.obj.position.y + 1.42*(sc || 1), F.obj.position.z); }
  /* 画面に貼る物：x は画面の半分の幅、y は半分の高さを 1 とする */
  function scr(ob, x, y, s, rot){ ob.visible = true; hud.push({ o:ob, t:0, x:x, y:y, s:s, rot:rot || 0 }); }
  function full(ob, sx, sy, y, rot){ ob.visible = true; hud.push({ o:ob, t:1, x:0, y:y || 0, sx:sx, sy:sy, rot:rot || 0 }); }
  function behind(ob, dist, rot){ ob.visible = true; hud.push({ o:ob, t:2, d:dist, rot:rot || 0 }); }
  function faceCam(ob, rot){ hud.push({ o:ob, t:3, rot:rot || 0 }); }
  function veil(col, a){ if (a <= 0) return; st.cur.material.color.set(col); st.cur.material.opacity = a; if (!st.cur.visible) full(st.cur, 1.08, 1.08); }
  function night(a){ veil('#0b1030', a); if (a > .2){ put(st.nst, 0, 55, -92); st.nst.material.opacity = Math.min(1, (a - .2)*2.2); } }
  function lines(a, col, s){ if (a <= .01) return; st.lines.material.color.set(col || '#ffffff'); st.lines.material.opacity = a; var m = Math.max(1, asp)*(s || 1.25); full(st.lines, m, m*asp, 0, (api.hash(f >> 1, 31)*PI*2)); }
  function bars(b){ if (b <= 0) return; full(st.bar[0], 1.08, b, 1 - b); full(st.bar[1], 1.08, b, -(1 - b)); }
  function moonAt(p, size, al){ var m = st.moon; m.visible = true; m.position.copy(p); var d = st.v5.set(cam[0], cam[1], cam[2]).distanceTo(p); m.scale.setScalar(size*2*hh*d); st.moonM.opacity = al == null ? 1 : al; st.patch.visible = f >= MHIT + 4; faceCam(m, 0); return m; }
  function moonScr(xN, yN, size, al){ return moonAt(ray(xN, yN, 120, st.v3), size, al); }
  function burst(x, y, z, t, size, seed){ if (t < 0 || t >= 1) return; var g = put(st.burst, x, y, z); faceCam(g, 0);
    for (var j = 0; j < 12; j++){ var m = st.rays[j], kk = .7 + api.hash(seed, j)*.6; m.rotation.z = j*PI/6 + api.hash(seed, j + 40)*.4; var r0 = size*(.4 + eo(t)*.7)*kk; m.position.set(Math.cos(m.rotation.z)*r0, Math.sin(m.rotation.z)*r0, 0); m.scale.set(size*(1 - t)*.8*kk + .001, (1 - t*.7)*size*.45, 1); } }

  /* ---- 音（通過した瞬間に 1 回）---- */
  if (api.cross(1)) api.sfx('cutin');
  if (api.cross(14)){ api.sfx('camera_shutter'); api.flash(2); }
  if (api.cross(44)) api.sfx('cursor');
  for (i = 0; i < 3; i++){
    if (i < 2 && api.cross(PUSH[i] - 3)) api.sfx('cursor');
    if (api.cross(PUSH[i] + 2)){ api.sfx('confirm'); if (i === 2) api.hit('md'); }
    if (api.cross(GROW[i])){ api.sfx('camera_shutter'); api.hit(i === 0 ? 'md' : 'hv'); api.flash(i + 1); }
    if (api.cross(GROW[i] + 5)) api.sfx(i === 2 ? 'explosion' : 'step_heavy');
  }
  [1, 6, 9, 11].forEach(function(d){ if (api.cross(K3 + d)) api.sfx('cursor'); });     // ためらい：間がつまっていく
  if (api.cross(FACE + 1)) api.sfx('laugh');
  if (api.cross(FING + 2)) api.sfx('whistle_fall');
  if (api.cross(PINCH)){ api.sfx('bounce'); api.hit('lt'); }
  if (api.cross(UP)){ api.sfx('step_heavy'); api.hit('md'); }
  // 312〜378 は無音
  if (api.cross(THROW)){ api.sfx('harisen'); api.hit('hv'); api.sfx('explosion'); api.flash(4); }
  if (api.cross(REL + 1)) api.sfx('whistle_fall');
  if (api.cross(MHIT)){ api.sfx('stars'); api.hit('lt'); api.flash(1); }
  if (api.cross(BACK + 4)) api.sfx('cancel');
  if (api.cross(BIJO)) api.sfx('slip');
  if (api.cross(BIJO + 9)) api.sfx('chime');
  if (api.cross(BIJO + 16)) api.sfx('whistle_fall');
  if (api.cross(LAND)){ api.sfx('explosion'); api.hit('hv'); api.flash(3); }
  if (api.cross(SELF + 5)){ api.sfx('camera_shutter'); api.flash(1); }
  if (api.cross(SELF + 9)) api.sfx('chime');

  /* ---- 大きさ：スライダーを押すたびに段で伸びる。体は先に、カメラは遅れて ---- */
  var S = 1, Sc = 1, stage = 0, e = 0;
  for (i = 0; i < 3; i++){ S += (SIZE[i + 1] - SIZE[i])*back(sg(f, GROW[i], GROW[i] + 9)); Sc += (SIZE[i + 1] - SIZE[i])*eo(sg(f, GROW[i] + 4, GROW[i] + 18)); if (f >= GROW[i]){ stage = i + 1; e = Math.sin(PI*sg(f, GROW[i], GROW[i] + 10))*.13; } }
  if (f >= BIJO){ S = lerp(8, 1, eo(sg(f, BIJO, BIJO + 5))); e = -Math.sin(PI*sg(f, BIJO, BIJO + 9))*.2; }
  var ax = -.8 - (S - 1)*.35, bx = BXS[0], bhop = 0;
  for (i = 0; i < 3; i++){ k = sg(f, GROW[i], GROW[i] + 10); bx += (BXS[i + 1] - BXS[i])*eo(k); if (k > 0 && k < 1) bhop = Math.sin(k*PI)*(.16 + .1*i); }
  function naa(pose, dir){ who(A, pose, ax, 0, dir || 1, 1); A.obj.scale.set(S*(1 - e), S*(1 + e*1.6), S*(1 - e)); if (A.phone) A.phone.visible = /^kako/.test(pose); }
  function opp(pose, shiver){ who(B, pose, bx + (shiver ? (api.hash(f, 4) - .5)*shiver : 0), bhop, -1, 1); }

  /* ---- スライダーのつまみ ---- */
  var kn = KNOB[0], label = 0, slShake = 0;
  for (i = 0; i < 3; i++){ kn += (KNOB[i + 1] - KNOB[i])*back(sg(f, PUSH[i], PUSH[i] + 5)); if (f >= PUSH[i] + 2) label = i + 1; }
  if (f >= K3 && f < PUSH[2]){ k = sg(f, K3 + 2, PUSH[2]); kn += -.07*eo(k) + (api.hash(f, 3) - .5)*.02*k; slShake = k*.6; }     // 引いて、震える
  if (f >= PUSH[2] && f < PUSH[2] + 18) slShake = 1 - sg(f, PUSH[2], PUSH[2] + 18);
  if (f >= BACK + 3){ kn = lerp(KNOB[3], 0, eo(sg(f, BACK + 3, BACK + 7))); if (f >= BACK + 6) label = 4; }
  function slider(x, y, s){ st.knob.position.set(-.5 + kn, 0, 0); st.fill.scale.set(Math.max(.001, Math.min(kn, 1.02)), 1, 1);
    for (var j = 0; j < 5; j++) st.pct[j].visible = j === label; var pm = st.pct[label], pop = 1;
    for (j = 0; j < 3; j++) if (f >= PUSH[j] + 2 && f < PUSH[j] + 12) pop = 1 + (1 - sg(f, PUSH[j] + 2, PUSH[j] + 12))*(.5 + j*.4);
    if (f >= BACK + 6 && f < BACK + 14) pop = 1 + (1 - sg(f, BACK + 6, BACK + 14))*.6;
    pm.position.set(Math.max(-.44, Math.min(.5, -.5 + kn)), .125, 0); pm.scale.setScalar(pop*(label === 3 ? 1.25 : 1));
    scr(st.sl, x + (api.hash(f, 11) - .5)*.03*slShake, y + (api.hash(f, 12) - .5)*.05*slShake, s); }
  /* 手元のカット：色の地にスライダーを大きく。指先がつまみを押す */
  function insert(K, n){
    C(0, 1.35, 6.2, 0, 1, 0, 28);
    var s = (n === 2 ? 1.22 : 1.08)*(1 + (1 - eo(sg(f, K, K + 4)))*.3);     // 一気に寄って止める
    var hit = n < 3 ? f - (PUSH[n] + 2) : f - (BACK + 6);
    veil(['#4a2358', '#5a1f4c', '#1a0f26', '#ff9cc8'][n], 1);
    if (n === 2 && hit >= 0 && hit < 4) veil(hit % 2 ? '#1b2130' : '#ffffff', 1);                      // 振り切った瞬間：明暗
    lines(hit >= 0 ? .55*(1 - sg(hit, 0, 8)) + .12 : .12, n === 2 ? '#ff5fa8' : '#ffffff', 1.5);
    slider(.06, .02, s);
    var kxs = (-.5 + kn)*s + .06, ent = n === 3 ? 0 : 1 - eo(sg(f, K, K + 3)), lift = n === 3 ? sg(f, BACK + 8, BACK + 12) : 0;
    scr(st.tip, kxs + .012*s + ent*.5 + lift*.3 + (api.hash(f, 21) - .5)*.02*slShake, -.02*s*asp - ent*.9 - lift*.6 + .02, s, .5);
    bars(.11);
  }

  /* ===== ① 0〜12：スマホの手元 ===== */
  if (f < 12){
    B.obj.visible = false;
    who(A, 'kakoW', -.8, 0, 1, 1); if (A.phone) A.phone.visible = true; A.obj.rotation.y = .55;
    k = sg(f, 0, 7); A.obj.scale.set(1 + k*.05, 1 - k*.06, 1);
    A.obj.updateMatrixWorld(true); var pp = A.phone ? A.phone.getWorldPosition(st.v1) : hands(A);
    var ppx = pp.x, ppy = pp.y, ppz = pp.z; t = lerp(2.4, 1, eo(sg(f, 0, 8)));
    C(ppx + .42*t, ppy - .16, ppz + .85*t, ppx - .05, ppy + .03, ppz - .1, 26, -.1);
    st.bg.material.color.set('#ffc2dc'); behind(st.bg, 2.2, .3 + f*.004);
    bars(.12*eo(sg(f, 0, 5)));
  }
  /* ===== ② 12〜40：ウインク。顔を回り込む ===== */
  else if (f < EST){
    B.obj.visible = false;
    who(A, 'kakoH', -.8, 0, 1, 1); if (A.phone) A.phone.visible = true; A.obj.rotation.y = .55;
    k = sg(f, 12, 18); A.obj.scale.set(1.06 - back(k)*.06, .9 + back(k)*.1, 1); A.obj.rotation.z = -.06*back(k);
    var hp = head(A), hx0 = hp.x, hy0 = hp.y; k = eo(sg(f, 12, 40)); var th = lerp(-.1, .5, k), rr = (2.25 - k*.3)*(1 + (1 - eo(sg(f, 12, 16)))*.35);
    C(hx0 + Math.sin(th)*rr, hy0 - .02, Math.cos(th)*rr, hx0 + .02, hy0 + .02, 0, 28); quake(14, 8, .03, 'v');
    st.bg.material.color.set('#ffc2dc'); behind(st.bg, 2.2, .3 + f*.004);
    for (i = 0; i < 6; i++){ t = ((f + i*5) % 14)/14; var ta = i*1.047 + .5; scr(st.tw[i], Math.cos(ta)*(.62 + api.hash(i, 5)*.2), Math.sin(ta)*(.5 + api.hash(i, 6)*.2), .03 + Math.sin(t*PI)*.07*(.6 + api.hash(i, 2)*.8), f*.04 + i); }
    if (f >= 14 && f < 32) api.ui('n_pasha', 'パシャ', 'cue', 74, 30 - back(sg(f, 14, 20))*4, { rot:8, color:'#ffffff' });
    api.ui('n_line', '当方加工までがお化粧なので', 'line', 50, 80, { scale:1.3 });
    bars(.12);
  }
  /* ===== ③ 40〜60：屋上をあおりで。スライダーが入る ===== */
  else if (f < K1){
    naa('kakoH'); opp('guard');
    k = sg(f, EST, K1); C(2.7 - k*.3, .38, 4.5 - k*.35, -.2, 1.15, 0, 36, .06);
    slider(0, lerp(-1.5, -.68, back(sg(f, 43, 53))), .5);
    api.ui('n_line', '当方加工までがお化粧なので', 'line', 50, 20, { scale:1.1 });
    api.ui('n_q', '？', 'cue', 72, 30, { rot:8 });
    bars(.1);
  }
  else if (f < G1) insert(K1, 0);
  /* ===== ⑤ 70〜100：2 倍（横から）===== */
  else if (f < K2){
    naa('bijoH'); opp('block', .02);
    C(.3, .8 + .35*Sc, 3.6 + 2.2*Sc, -.2, .8*Sc + .1, 0, 30); quake(G1, 10, .05, 'v', 1.7);
    lines((1 - sg(f, G1, G1 + 9))*.6, '#ffffff'); slider(0, -.68, .5); bars(.1);
    api.ui('n_more', '盛れた', 'cue', 66, 30 - back(sg(f, G1, G1 + 7))*5, { rot:6, color:'#ffffff' });
  }
  else if (f < G2) insert(K2, 1);
  /* ===== ⑦ 108〜138：4 倍（相手の足もとからのあおり）===== */
  else if (f < K3){
    naa('wwwH'); opp('hitH', .04);
    k = sg(f, G2, K3); C(bx + 1.5 - k*.2, .22, 2.9, -1.3, .9 + .5*Sc, 0, 50, -.1); quake(G2, 14, .06, 'v', 1.6); quake(G2 + 6, 10, .03, 'h', 1.6);
    lines((1 - sg(f, G2, G2 + 9))*.7, '#ffffff'); slider(0, -.68, .5); bars(.1);
    api.ui('n_more', '超盛れた', 'cue', 30, 32 - back(sg(f, G2, G2 + 7))*5, { rot:-6, scale:1.25, color:'#ffffff' });
  }
  else if (f < G3){ insert(K3, 2); if (f < PUSH[2]) api.ui('n_lim', '…限界まで', 'line', 30, 26, { scale:1.2 }); }
  /* ===== ⑨ 156〜196：8 倍（クレーンで引き上げる）===== */
  else if (f < FACE){
    naa(f < G3 + 3 ? 'wwwH' : 'winB'); opp(f < G3 + 22 ? 'hitH' : 'cblock', .05);
    k = eio(sg(f, G3 + 2, G3 + 26)); t = sg(f, G3 + 26, FACE);
    C(lerp(2.4, 4.6, k) + t*.3, lerp(.35, 3.2, k) + t*.3, lerp(5.2, 26, k) + t*.8, lerp(ax, -1.6, k), lerp(2.6, 6.7, k), 0, lerp(42, 34, k));
    quake(G3, 20, .1, 'v', 1 + k*3); quake(G3 + 12, 14, .05, 'h', 1 + k*3);
    moonScr(.66, .62, .15, .55*sg(f, G3 + 14, G3 + 26));
    lines((1 - sg(f, G3, G3 + 12))*.8, '#ffffff'); slider(0, -.68, .5); bars(.1);
    api.ui('n_more', '盛りすぎ', 'big', 68, 30 - back(sg(f, G3, G3 + 7))*5, { rot:-5, scale:1.5, color:'#ff3b3b' });
  }
  /* ===== ⑩ 196〜218：空の高さの顔アップ ===== */
  else if (f < POV){
    naa(((f - FACE) >> 2) % 2 ? 'wwwW' : 'wwwH'); opp('cblock', .05);
    var hq = head(A, 8), qx = hq.x, qy = hq.y, qz = hq.z; k = sg(f, FACE, POV); th = lerp(1.0, .62, eo(k));
    C(ax + .6 + Math.sin(th)*10.5, 11.9 + k*.4, Math.cos(th)*10.5, lerp(ax + .3, qx, .5), lerp(11.7, qy, .5) + .2, qz*.5, 26, .08);
    moonScr(.74, .5, .2, .55);
    api.ui('n_w', 'WWWWWWWW', 'big', lerp(78, 30, k), 24 + ((f >> 1) % 2)*1.2, { rot:-6, scale:1.3, color:'#ffffff' });
    bars(.1);
  }
  /* ===== ⑪ 218〜238：見おろし。豆粒の相手 ===== */
  else if (f < FING){
    naa(f < POV + 8 ? 'wwwH' : 'throwW'); opp('cblock', .06);
    k = sg(f, POV, FING); C(ax + 2.2, 13.6, 4.2, bx - .5, .3, 0, lerp(26, 19, eo(k)));
    api.ui('n_b', 'ちっさ…', 'line', 34, 30, { scale:1.3 });
    if (f >= POV + 6) api.ui('n_hii', 'ひぃ', 'cue', 66, 44, { scale:.7, rot:10 });
    bars(.1);
  }
  /* ===== ⑫⑬ 238〜278：指がおりてくる → つまんで「ひょい」 ===== */
  else if (f < DO){
    naa('throwW');
    var down = eo(sg(f, FING + 3, FING + 20)), pinch = f >= PINCH, liftK = sg(f, PINCH + 4, DO), lift = liftK*liftK*4.6;
    var fy = lerp(5.8, 1.36, down) + lift, open = pinch ? .05 : .3 - Math.sin(sg(f, PINCH - 4, PINCH)*PI)*.06;
    who(B, pinch ? 'air' : 'hitH', bx, pinch ? lift + .12 : 0, -1, 1);
    if (!pinch) B.obj.position.x += (api.hash(f, 4) - .5)*.05;
    else { B.obj.rotation.z = Math.sin((f - PINCH)*.5)*.16; B.obj.scale.set(.94, 1.08, 1); }
    put(st.fing, bx + .02, fy, 0); st.fingers[0].rotation.z = open; st.fingers[1].rotation.z = -open; st.fingers[0].position.x = -Math.sin(open)*2.6 - .15; st.fingers[1].position.x = Math.sin(open)*2.6 + .15;
    if (lift < 1.2){ put(st.shadow, bx, .02, 0); st.shadow.scale.setScalar(.4 + down*.9); st.shadow.material.opacity = .15 + down*.3; }
    k = eo(sg(f, PINCH + 6, DO));     // 持ち上がる相手を、遅れて見上げながら追う
    C(bx + .55 - down*.1, .8 - k*.3, 5.3 - down*.6, bx, 1.5 + lift*.55, 0, 32 + k*8, .05); quake(PINCH, 6, .04, 'v');
    veil('#1b2130', .12 + down*.16);
    if (pinch) api.ui('n_hyoi', 'ひょい', 'cue', 68, 36 - liftK*12, { rot:-8 });
    else if (f >= FING + 6) api.ui('n_q2', '！？', 'cue', 66, 40);
    bars(.1);
  }
  /* ===== ⑭ 278〜312：頭上へ掲げて「どっ」 ===== */
  else if (f < DANG){
    var up = f >= UP; naa(up ? 'throwH' : 'throwW');
    if (up){ k = sg(f, UP, UP + 8); A.obj.scale.set(S*(1.08 - back(k)*.08), S*(.86 + back(k)*.14), S); }
    var h = hands(A); who(B, 'air', h.x + .1, h.y - .2, -1, 2.2, h.z); B.obj.rotation.z = Math.sin(f*.9)*.12; B.obj.position.x += (api.hash(f, 4) - .5)*.06;
    k = sg(f, DO, DANG); C(3.2 - k*.5, .5, 19.5 - k*1.8, -2.0, 8.6, 0, 50, -.07); quake(UP, 12, .1, 'v', 3);
    night(k*.32); moonScr(.64, .56, .17, .55 + k*.3);
    if (up) api.ui('n_do', 'どっ', 'big', 28, 44 - back(sg(f, UP, UP + 7))*6, { scale:1.8, rot:-8 });
    bars(.1);
  }
  /* ===== ⑮ 312〜334：無音。ぶら下がる相手の寄り ===== */
  else if (f < SIL){
    naa('throwH'); var h2 = hands(A), ux = h2.x, uy = h2.y, uz = h2.z;
    who(B, 'air', ux + .1, uy - .2, -1, 1, uz); B.obj.rotation.z = Math.sin((f - DANG)*.16)*.14;
    k = sg(f, DANG, SIL); C(ux + 2.6 - k*.5, uy + .5, uz + 5.6 - k*1.2, ux + .1, uy + .62, uz, 24, .1);
    t = ((f - DANG) % 16)/16; put(st.sweat, ux + .42, uy + 1.3 - t*t*.6, uz + .3); st.sweat.scale.set(1, 1.5, 1);
    night(.36 + k*.1);
    if (f >= DANG + 6) api.ui('n_e', '…え？', 'line', 64, 34, { scale:1.2 });
    bars(.12);
  }
  /* ===== ⑯ 334〜378：無音。月を背にした影絵 ===== */
  else if (f < THROW){
    naa('throwH'); if (f >= FIN - 10) A.obj.position.x += (api.hash(f, 2) - .5)*.07;      // 力んで震える
    var h3 = hands(A), wx = h3.x, wy = h3.y, wz = h3.z;
    who(B, 'air', wx + .1, wy - .2, -1, 2.2, wz); B.obj.rotation.z = Math.sin((f - DANG)*.16)*.14;
    k = sg(f, SIL, THROW); C(1.6 - k*.3, .6, 24 - k*4, -2.7, 10.6 + k*.4, 0, 44);
    night(lerp(.5, .9, eo(sg(f, SIL, SIL + 18))));
    st.v3.set(wx + .1 - cam[0], wy + 1.4 - cam[1], wz - cam[2]).normalize().multiplyScalar(120).add(st.v5.set(cam[0], cam[1], cam[2])); moonAt(st.v3, .5 + k*.04);
    bars(.14);
  }
  /* ===== ⑰ 378〜398：「せい！」止め 20F ／ ⑱ 398〜422：月へ ===== */
  else if (f < MOON){
    var rel = f >= REL, pt = f - THROW;
    naa('throwF'); if (!rel) A.obj.position.x += (f % 2 ? .04 : -.04);                       // 与えた側は小さく
    var h4 = hands(A), gx = h4.x, gy = h4.y, gz = h4.z;
    C(4.6, .8, 15.5, -1.2, 9.6, 0, 50); var mp = ray(.56, .5, 120, st.v3), mx = mp.x, my = mp.y, mz = mp.z;      // 月は「せい！」の画で決めた場所に固定
    var dH = Math.sqrt((gx - 4.6)*(gx - 4.6) + (gy - .8)*(gy - .8) + (gz - 15.5)*(gz - 15.5)), tp = ray(.56, .5, dH, st.v5);
    var dx = tp.x - gx, dy = tp.y - gy, dz = tp.z - gz, dl = Math.sqrt(dx*dx + dy*dy + dz*dz); dx /= dl; dy /= dl; dz /= dl;
    var ang = Math.atan2(dy, dx);
    if (!rel){
      var amp = .5*(1 - pt/20)*(1 - pt/20) + .08, off = 4 + pt*.05;                        // 受けた側は大きく震え、投げた向きへ伸びる
      who(B, 'fall', gx + dx*off + (f % 2 ? amp : -amp), gy + dy*off + (f % 2 ? -amp*.6 : amp*.6), -1, 1, gz + dz*off);
      B.obj.rotation.z = ang - PI/2; B.obj.scale.set(1.3, 4.6, 1.3);
      burst(gx + dx*1.2, gy + dy*1.2, gz + 1.5, sg(f, THROW, REL), 4.2, 5);
      put(st.trail2, gx, gy, gz); st.trail2.rotation.z = ang; st.trail2.scale.set(off + 1.2, .5, 1); st.trail2.material.opacity = .9;
      put(st.trail, gx, gy + .05, gz + .01); st.trail.rotation.z = ang; st.trail.scale.set(off + 1, .28, 1); st.trail.material.opacity = 1;
      C(4.6, .8, 15.5, -1.2, 9.6, 0, 50 - 9*eo(sg(f, THROW, THROW + 3)) + sg(f, THROW + 3, REL)*2, .14);      // 画角を一撃で詰める
      quake(THROW, 10, .16, 'v', 4); quake(THROW + 10, 10, .12, 'h', 4);
      if (pt < 8) veil(['#ffffff', '#0b1030', '#ffffff', '#ff5fa8'][(pt >> 1) % 4], pt < 2 ? .85 : .7); else night(.5);
      lines(pt < 8 ? .9 : .5*(1 - sg(f, THROW + 8, REL)), (pt >> 1) % 2 ? '#ffffff' : '#1b2130', 1.2);
      api.ui('n_sei', 'せい！', 'big', 27, 68, { scale:3.4 - back(sg(f, THROW, THROW + 6))*1.0, rot:-10, color:'#ff3b3b' });
    } else {
      var q = sg(f, REL, MOON), q2 = q*q, sx0 = gx + dx*5, sy0 = gy + dy*5, sz0 = gz + dz*5;
      var bxx = lerp(sx0, mx, q2*.93), byy = lerp(sy0, my, q2*.93), bzz = lerp(sz0, mz, q2*.93), bs = (1 + q2*1.5)*lerp(2.2, 1.5, q);
      who(B, 'fall', bxx, byy, -1, 1, bzz); B.obj.rotation.z = ang - PI/2 + (f - REL)*1.1; B.obj.scale.set(lerp(.6, 1, sg(q, 0, .3))*bs, lerp(2.1, 1, sg(q, 0, .3))*bs, bs);
      if (q < .5){ put(st.trail, gx, gy, gz); st.trail.rotation.z = ang; st.trail.scale.set(8*(1 - q*2) + .01, .3*(1 - q*2), 1); st.trail.material.opacity = 1 - q*2; }
      var w = eo(sg(f, REL, REL + 7)), zf = eio(sg(f, REL + 3, MOON));                        // カメラを振り上げて、月へ一気に寄る
      C(4.6, .8, 15.5, lerp(-1.2, mx, w), lerp(9.6, my, w), lerp(0, mz, w), lerp(43, 12, zf), .14*(1 - w));
      night(.5); lines(.35*(1 - sg(f, REL, REL + 8)), '#ffffff', 1.3);
    }
    moonAt(st.v3.set(mx, my, mz), .19); st.moon.scale.setScalar(.19*2*Math.tan(25*PI/180)*120);     // 月の大きさは寄っても変えない
    bars(.1);
  }
  /* ===== ⑲ 422〜446：月の大写し。キラッ ===== */
  else if (f < BACK){
    A.obj.visible = false;
    C(4.6, .8, 15.5, -1.2, 9.6, 0, 50); var mq = ray(.56, .5, 120, st.v3), nx = mq.x, ny = mq.y, nz = mq.z, MS = .19*2*Math.tan(25*PI/180)*120;
    k = sg(f, MOON, BACK); C(4.6, .8, 15.5, nx - MS*.12, ny + MS*.04, nz, 13 - k*1.2, -.05); quake(MHIT, 6, .5, 'v');
    night(.6); var mo = moonAt(st.v3.set(nx, ny, nz), .19), hit2 = f >= MHIT; t = sg(f, MHIT, MHIT + 14);
    mo.scale.set(MS*(hit2 ? 1 + Math.sin(t*PI*3)*.12*(1 - t) : 1), MS*(hit2 ? 1 - Math.sin(t*PI*3)*.12*(1 - t) : 1), MS);
    var ix = nx + st.R.x*MS*-.085 + st.U.x*MS*.065, iy = ny + st.R.y*MS*-.085 + st.U.y*MS*.065, iz = nz + st.R.z*MS*-.085 + st.U.z*MS*.065;
    if (!hit2){ t = sg(f, MOON, MHIT); who(B, 'fall', ix - st.R.x*MS*.5*(1 - t) - st.U.x*MS*.3*(1 - t), iy - st.R.y*MS*.5*(1 - t) - st.U.y*MS*.3*(1 - t) - .8, -1, 2.2 - t, iz + 3); B.obj.rotation.z = f*1.3; }
    else { B.obj.visible = false; t = sg(f, MHIT, BACK); put(st.star, ix, iy, iz + 4); st.star.scale.setScalar(Math.sin(Math.min(1, t*1.5)*PI)*MS*.34 + .01); faceCam(st.star, f*.08);
      api.ui('n_kira', 'キラッ', 'cue', 66, 30 - back(sg(f, MHIT, MHIT + 6))*4, { color:'#ffffff', rot:6 }); }
    bars(.1);
  }
  else if (f < BIJO){ A.obj.visible = false; B.obj.visible = false; insert(BACK, 3); }
  /* ===== ㉑ 458〜496：昼に戻る。「美女です」 ===== */
  else if (f < LAND){
    var snap = f >= BIJO + 9; naa(snap ? 'bijoH' : 'bijoW'); A.obj.rotation.y = .5; B.obj.visible = false;
    if (snap){ k = sg(f, BIJO + 9, BIJO + 15); A.obj.scale.set(1.07 - back(k)*.07, .9 + back(k)*.1, 1); }
    for (i = 0; i < 6; i++){ t = (f - BIJO - 2 - i*.4)/10; if (t >= 0 && t < 1){ var pa = i*PI/3; put(st.puff[i], -.8 + Math.cos(pa)*t*1.3, 1.0 + Math.sin(pa)*t*1.1, .3); st.puff[i].scale.setScalar((1 - t)*2.2 + .01); } }
    k = sg(f, BIJO, LAND); th = lerp(.75, .2, eo(k));
    C(-.8 + Math.sin(th)*2.9, .75, Math.cos(th)*2.9, -.78, 1.08, 0, 32, -.06);
    moonScr(.7, .56, .16, .6);
    if (snap) for (i = 0; i < 6; i++){ t = ((f + i*5) % 14)/14; ta = i*1.047 + .5; scr(st.tw[i], Math.cos(ta)*(.66 + api.hash(i, 5)*.2), Math.sin(ta)*(.52 + api.hash(i, 6)*.2), .03 + Math.sin(t*PI)*.06*(.6 + api.hash(i, 2)*.8), f*.04 + i); }
    veil('#1b2130', .3*sg(f, LAND - 9, LAND));                                              // 落ちてくる影がかぶる
    if (f < BIJO + 14) api.ui('n_shu', 'しゅん', 'cue', 66, 40 - back(sg(f, BIJO, BIJO + 6))*4, { color:'#ffffff' });
    if (snap) api.ui('n_bijo', '美女です', 'line', 50, 80, { scale:1.5 });
    bars(.1);
  }
  /* ===== ㉒ 496〜520：着地でクレーター ／ ㉓ 520〜564：自撮り ===== */
  else {
    var lt = f - LAND, stop = lt < 8, selfie = f >= SELF, shot = f >= SELF + 5;
    naa(selfie ? (shot ? 'kakoH' : 'kakoW') : 'bijoH', 1); B.obj.visible = true;
    if (selfie) A.obj.rotation.y = .25; else A.obj.rotation.y = .5;
    if (lt < 16){ k = sg(f, LAND + 2, LAND + 16); A.obj.position.y = Math.sin(k*PI)*.28; }           // 衝撃で、決めポーズのまま浮く
    if (shot){ k = sg(f, SELF + 5, SELF + 11); A.obj.scale.set(1.06 - back(k)*.06, .92 + back(k)*.08, 1); }
    // 逆さに刺さって、足だけ出ている
    who(B, ((lt/7 | 0) % 2 && lt > 10 && !shot) ? 'airUp' : 'air', CX, 0, -1, 1); B.obj.rotation.z = PI; B.obj.position.y = 1.02 + (stop ? (f % 2 ? .06 : -.06) : 0); B.obj.position.x += stop ? (f % 2 ? .1 : -.1)*(1 - lt/8) : 0;
    if (stop) B.obj.scale.set(1.3, .8, 1.3);
    put(st.crater, CX, 0, 0); k = back(sg(f, LAND, LAND + 5)); st.crater.scale.set(k, 1, k);
    for (i = 0; i < 10; i++){ t = lt - 1; var da = i*.63 + api.hash(i, 1), v = .05 + api.hash(i, 2)*.05, vy = .16 + api.hash(i, 3)*.1, yy = .1 + vy*t - .008*t*t; if (t >= 0 && yy > 0){ put(st.deb[i], CX + Math.cos(da)*(1 + v*t*8), yy, Math.sin(da)*(.6 + v*t*5)); st.deb[i].rotation.set(t*.3, t*.2 + i, t*.25); } }
    for (i = 0; i < 7; i++){ t = (lt - i*.5)/26; if (t >= 0 && t < 1){ var qa = i*.9; put(st.dust[i], CX + Math.cos(qa)*(.8 + eo(t)*1.6), .25 + eo(t)*(.5 + api.hash(i, 8)*.8), Math.sin(qa)*(.5 + eo(t)*.8)); st.dust[i].scale.setScalar((.5 + eo(t)*1.4)*(1 - t*t)); } }
    if (lt < 14){ t = lt/14; put(st.ring, CX, .05, 0); st.ring.scale.setScalar(.6 + eo(t)*3.6); st.ring.material.opacity = 1 - t; }
    if (!selfie){
      C(.35, 1.3, 5.9, .25, 1.0, 0, 28 - 6*(1 - eo(sg(f, LAND, LAND + 4))) - sg(f, LAND + 4, SELF)*.6);      // 着地の一撃で画角を詰める
      burst(CX, .5, 1.2, sg(f, LAND, LAND + 14), 2.6, 9);
      quake(LAND, 10, .2, 'v'); quake(LAND + 10, 10, .1, 'h');
      if (lt < 6) veil(['#ffffff', '#1b2130', '#ffffff'][(lt >> 1) % 3], .6);
      lines(.7*(1 - sg(f, LAND, LAND + 10)), (lt >> 1) % 2 ? '#1b2130' : '#ffffff');
      if (lt < 22) api.ui('n_don', 'ドゴォ', 'big', 68, 60 - back(sg(f, LAND, LAND + 6))*6, { rot:8, scale:1.4, color:'#ff3b3b' });
      if (lt >= 10) api.ui('n_name', '加工800% -' + (o && o.dmg || 400), 'big', 50, 22 - back(sg(f, LAND + 10, LAND + 17))*4, { rot:-3, scale:1.2 });
      bars(.1);
    } else {
      k = sg(f, SELF, LEN); C(-1.25 + k*.06, 1.38, 3.3 - k*.1, .12, 1.0, 0, 32);
      moonScr(.5, .5, .16, .6);
      if (shot){ t = back(sg(f, SELF + 5, SELF + 12)); full(st.frame, 1.3 - t*.3, 1.3 - t*.3, 0, -.045 + (1 - t)*.1);
        api.ui('n_name', '加工800% -' + (o && o.dmg || 400), 'big', 50, 86, { rot:2.5, scale:1.05 }); }
      else { api.ui('n_name', '加工800% -' + (o && o.dmg || 400), 'big', 50, 18, { rot:-3, scale:1.2 }); bars(.1); }
      if (shot && f < SELF + 26) api.ui('n_pasha2', 'パシャ', 'cue', 70, 30, { rot:8, color:'#ffffff' });
    }
  }

  // カメラを決めてから、画面に貼る物（スライダー・幕・黒帯・放射）を置く
  if (!cam) C(0, 1.35, 6.2, 0, 1, 0, 28);
  api.cam(cam[0] + shx, cam[1] + shy, cam[2], cam[3] + shx, cam[4] + shy, cam[5], cam[6], cam[7]);
  var cx = cam[0] + shx, cy = cam[1] + shy, cz = cam[2], Q = st.probe.quaternion;
  var vx = cam[3] - cam[0], vy2 = cam[4] - cam[1], vz = cam[5] - cam[2], L = Math.sqrt(vx*vx + vy2*vy2 + vz*vz), H2 = hh*2, W2 = H2*asp;
  for (i = 0; i < hud.length; i++){ var it = hud[i], ob = it.o;
    if (it.t === 3){ ob.quaternion.copy(Q); if (it.rot) ob.rotateZ(it.rot); continue; }
    if (it.t === 2){ var D = L + it.d; ob.position.set(cx, cy, cz).addScaledVector(st.Fw, D); ob.quaternion.copy(Q); ob.rotateZ(it.rot); var m2 = Math.max(hh*D*asp, hh*D)*1.6; ob.scale.set(m2, m2, 1); continue; }
    ob.position.set(cx, cy, cz).addScaledVector(st.Fw, 2).addScaledVector(st.R, it.x*W2).addScaledVector(st.U, it.y*H2); ob.quaternion.copy(Q); if (it.rot) ob.rotateZ(it.rot);
    if (it.t === 0) ob.scale.setScalar(it.s*W2); else ob.scale.set(it.sx*W2, it.sy*H2, 1);
  }
}

function clear(api, st){ for (var i = 0; i < st.all.length; i++) st.all[i].visible = false; }

(window.FIGHT_CINE = window.FIGHT_CINE || {}).naa = {
  name: '加工800%', len: LEN, shortLen: 40 + LEN - FIN, finishF: FIN,
  build: build, draw: draw, clear: clear
};
})();
