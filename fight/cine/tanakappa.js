/* たなかっぱの3本技「御請求・複利」（SUPER-CONTRACT.md の形で登録する）
 *
 * カット割り（60fps、全 600F = 10 秒。9 カット。等倍で見る前提。カメラは切り替えずに、1 カットの中でゆっくり動かす）
 *   1    0〜 46  カットイン：真正面の真顔にゆっくり寄る「たなかはそう思います」（0〜39 が短縮版のカットイン）
 *   2   46〜 99  横の 2 人：歩かずに「すーっ」と滑ってきて、名刺をピッ
 *   3   99〜161  肩ごしに相手と名刺へ寄る：「あ、どうも」→ くるっと裏返すと請求書「！？」ふるえて大きくなる
 *   4  161〜227  横の 2 人：1→2→4→8 枚、倍のたびにおじぎ。ゆっくり引く
 *   5  227〜272  床からのあおりで回り込む：16→128 枚、相手が縮む
 *   6  272〜370  上がりながら大きく引く：ビルより高く雲の上へ、ゆらゆら、金額が暴走 →「¥∞（税別）」
 *   7  370〜504  無音（60F）：相手がそーっと抜け出す、真顔で手を上げる「…おもろい」
 *                → 430 から決め：塔が倒れて影が伸びる「！」                             ← finishF（同じカメラが下がっていく）
 *                → 454 止め（20F）：塔が頭に触れた形。ズームの一撃、明暗のフラッシュ、縦揺れ「ズドン」
 *                → 474 地面まで一気に（横揺れ、紙が舞う）「ぺちゃんこ」
 *   8  504〜554  上から寄る：ぺらぺらの相手 → 最後の 1 枚がひらり → 朱印ドン
 *   9  554〜600  深々とおじぎ「後ほど送付致しました」「御請求・複利 -400」
 *
 * 桜井流：構え（おじぎ・親指）は 1 フレームで切り替える／ヒットの瞬間の形を 20F 見せる（振り抜く途中でなく当たった所）／
 *   受けた側を大きく・塔は小さく震わせ、大→小へ収束／揺れは縦→横で型を変える／フラッシュは明暗交互／
 *   左右対称の真正面はコミカルにしたいときだけ（カットインの真顔）／音は段が上がるほど高く速く、無音の溜めのあとに一番重い音。
 * draw は f だけから絶対値で決める（足し込まない）。ばらつきは hs(a, b)。
 */
(function(){
'use strict';
var PI = Math.PI;
function cl(x, a, b){ return x < a ? a : x > b ? b : x; }
function seg(f, a, b){ return cl((f - a)/(b - a), 0, 1); }
function lerp(a, b, t){ return a + (b - a)*t; }
function outC(t){ t = 1 - t; return 1 - t*t*t; }
function inQ(t){ return t*t; }
function back(t){ var c = 2.2; t -= 1; return 1 + (c + 1)*t*t*t + c*t*t; }
function hs(a, b){ var x = Math.sin(a*127.1 + b*311.7 + 1.3)*43758.5453; return x - Math.floor(x); }
function punch(f, f0, len){ return f < f0 ? 0 : 1 - seg(f, f0, f0 + len); }
function decay(f, f0, len, amp){ if (f < f0 || f >= f0 + len) return 0; return ((f - f0) % 2 ? -1 : 1)*amp*(1 - (f - f0)/len); }
function yen(n){ return '¥' + String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

/* 倍になる瞬間（k 回目で 2^k 枚）。間隔がだんだん詰まる */
var BEAT = [165, 185, 203, 219, 233, 245, 256, 266, 275, 283, 290, 296, 301, 305];   // 間隔 20→18→16→14→12→11→10→9→8→7→6→5→4
var F_IN = 46, F_PI = 86, F_GIVE = 92, C3 = 99, F_FLIP = 117, F_CMP = 161, C5 = 227, C6 = 272;   // 滑り出す／名刺をピッ／相手が受け取る／カット 3 の頭／裏返す／複利の始まり（カット 4）／カット 5・6 の頭
var F_RUN = 305, F_INF = 326, F_LEAN = 316;   // 金額が暴走／∞ になる／塔が傾き始める
var F_SIL = 370, F_OMO = 390, F_FIN = 430, F_HIT = 454, F_REL = 474, F_FLAT = 478, F_HIGH = 504, F_LAST = 510, F_STAMP = 540, F_END = 554, LEN = 600;
var NSEG = 14, TW = 1.5, TD = 1.1, HMAX = 46;

function build(api){
  var T = api.T, CH = window.GOKUJO_CHARS_GLB || window.GOKUJO_CHARS || null, st = { objs:[] };
  function mat(c){ return api.box(.01, .01, .01, c).material; }
  function ol(m, w){ try { if (CH && CH.outline) CH.outline(m, w || .012); } catch(e){} return m; }
  function basic(c, o){ var m = new T.MeshBasicMaterial(Object.assign({ color:c, side:T.DoubleSide }, o || {})); m.fog = false; return m; }
  function reg(o){ api.add(o); o.visible = false; st.objs.push(o); return o; }
  function ctex(w, h, fn){ var c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }

  /* --- 請求書の絵 --- */
  var billTex = ctex(512, 380, function(x, W, H){
    x.fillStyle = '#fffdf6'; x.fillRect(0, 0, W, H); x.strokeStyle = '#2b2f3a'; x.lineWidth = 9; x.strokeRect(12, 12, W - 24, H - 24);
    x.fillStyle = '#2b2f3a'; x.textAlign = 'center'; x.font = '900 78px sans-serif'; x.fillText('請 求 書', W/2, 104);
    x.font = '700 26px sans-serif'; x.fillText('株式会社極上 御中', W/2, 152);
    x.font = '900 56px sans-serif'; x.fillStyle = '#e8434f'; x.fillText('複利でお願いします', W/2, 236);
    x.fillStyle = '#2b2f3a'; x.font = '700 24px sans-serif'; x.fillText('品名：おもろい代（後ほど送付）', W/2 - 50, 300);
    x.strokeStyle = '#e8434f'; x.lineWidth = 7; x.beginPath(); x.arc(W - 86, H - 82, 50, 0, PI*2); x.stroke(); x.fillStyle = '#e8434f'; x.font = '900 30px sans-serif'; x.fillText('たなか', W - 86, H - 72);
  });
  var sideTex = ctex(64, 256, function(x, W, H){      // 紙の束の横（細い線の重なり）
    x.fillStyle = '#fbf8ee'; x.fillRect(0, 0, W, H);
    for (var i = 0; i < 64; i++){ x.fillStyle = i % 8 === 3 ? 'rgba(232,67,79,.55)' : 'rgba(43,47,58,' + (.12 + hs(i, 1)*.2) + ')'; x.fillRect(0, i*4, W, 1 + (hs(i, 2) > .7 ? 1 : 0)); }
  });
  sideTex.wrapS = sideTex.wrapT = T.RepeatWrapping; st.sideTex = sideTex;
  var paper = mat('#fffdf6'), sideM = new T.MeshLambertMaterial({ map:sideTex }), billM = new T.MeshLambertMaterial({ map:billTex });
  /* --- 塔：つながった 14 節（節ごとに少しずつ曲げて、ゆらゆらさせる） --- */
  var segGeo = new T.BoxGeometry(TW, 1, TD); st.segs = [];
  for (var i = 0; i < NSEG; i++){ var m = new T.Mesh(segGeo, [sideM, sideM, i === NSEG - 1 ? billM : paper, paper, sideM, sideM]); ol(m, .02); st.segs.push(reg(m)); }
  /* --- 降ってくる請求書（1 枚の板。表に請求書の絵） --- */
  function slab(){ var m = new T.Mesh(new T.BoxGeometry(TW, .05, TD), [paper, paper, billM, paper, paper, paper]); ol(m, .014); return m; }
  st.drop = reg(slab()); st.last = reg(slab());
  /* --- 名刺（表「たなか」・裏「請求書」） --- */
  var card = new T.Group(), cb = new T.Mesh(new T.BoxGeometry(.3, .18, .008), paper); ol(cb, .006); card.add(cb);
  var c1 = api.text('たなか', .075, '#1b2130', null); c1.position.z = .006; card.add(c1);
  var c2 = api.text('請求書', .07, '#e8434f', null); c2.position.set(0, .03, -.006); c2.rotation.y = PI; card.add(c2);
  var c3 = api.text('¥1,000', .055, '#1b2130', null); c3.position.set(0, -.045, -.006); c3.rotation.y = PI; card.add(c3);
  st.card = reg(card);
  /* --- 舞う紙 --- */
  st.sheets = []; var shGeo = new T.PlaneGeometry(.5, .36), shM = new T.MeshLambertMaterial({ map:billTex, side:T.DoubleSide }), shW = new T.MeshLambertMaterial({ color:'#fffdf6', side:T.DoubleSide });
  for (i = 0; i < 34; i++) st.sheets.push(reg(new T.Mesh(shGeo, i % 3 ? shW : shM)));
  /* --- 影・ほこり・雲・朱印・光 --- */
  st.shadow = reg(new T.Mesh(new T.CircleGeometry(1, 28), basic('#1b2130', { transparent:true, opacity:.4, depthWrite:false }))); st.shadow.rotation.x = -PI/2;
  st.dust = []; for (i = 0; i < 9; i++) st.dust.push(reg(api.sphere(1, i % 2 ? '#e9e4da' : '#cfc8ba')));
  st.clouds = []; for (i = 0; i < 6; i++){ var g = new T.Group(); for (var j = 0; j < 4; j++){ var s = new T.Mesh(new T.SphereGeometry(1, 12, 8), basic('#fff4ea')); s.position.set((j - 1.5)*1.5, hs(i, j)*.5, hs(j, i)*.8); s.scale.set(1.5 + hs(i, j + 4)*.8, .8 + hs(i, j + 8)*.3, 1.2); g.add(s); } st.clouds.push(reg(g)); }
  var seal = new T.Group(), ring = new T.Mesh(new T.RingGeometry(.2, .26, 28), basic('#e8434f')); seal.add(ring);
  var stx = api.text('済', .3, '#e8434f', null); stx.position.z = .002; seal.add(stx); st.seal = reg(seal);
  function starShape(n, r0){ var s2 = new T.Shape(); for (var q = 0; q < n*2; q++){ var r = q % 2 ? r0 : 1, a = PI/2 + q*PI/n; if (q) s2.lineTo(Math.cos(a)*r, Math.sin(a)*r); else s2.moveTo(Math.cos(a)*r, Math.sin(a)*r); } s2.closePath(); return new T.ShapeGeometry(s2); }
  var g10 = starShape(10, .42), bg2 = new T.Group();
  ['#1b2130', '#ffcf3a', '#fff6c8'].forEach(function(c, q){ var m2 = new T.Mesh(g10, basic(c, { depthWrite:false, transparent:true })); m2.scale.setScalar([1.12, 1, .6][q]); m2.position.z = q*.03; m2.renderOrder = 1 + q; bg2.add(m2); });
  st.burst = reg(bg2);
  // 集中線の背景（カメラに正対させて置く板）
  var bt = ctex(512, 512, function(x){ x.fillStyle = '#ffffff'; x.fillRect(0, 0, 512, 512); x.translate(256, 256);
    for (var q = 0; q < 40; q++){ var a = q/40*PI*2 + hs(q, 3)*.08, w = .015 + hs(q, 7)*.03, r0 = 110 + hs(q, 9)*70; x.fillStyle = q % 2 ? 'rgba(0,0,0,.28)' : 'rgba(0,0,0,.14)'; x.beginPath(); x.moveTo(Math.cos(a)*r0, Math.sin(a)*r0); x.lineTo(Math.cos(a - w)*420, Math.sin(a - w)*420); x.lineTo(Math.cos(a + w)*420, Math.sin(a + w)*420); x.fill(); } });
  st.bg = reg(new T.Mesh(new T.PlaneGeometry(1, 1), basic('#ffffff', { map:bt })));
  var bt2 = ctex(512, 512, function(x){ x.fillStyle = '#ffffff'; x.fillRect(0, 0, 512, 512); for (var q = 0; q < 70; q++){ x.fillStyle = q % 3 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.9)'; var w = 120 + hs(q, 12)*380; x.fillRect(hs(q, 13)*512 - w/2, hs(q, 11)*512, w, 2 + hs(q, 14)*7); } });
  st.bg2 = reg(new T.Mesh(new T.PlaneGeometry(1, 1), basic('#ffffff', { map:bt2 })));
  var bars = new T.Group(); [1, -1].forEach(function(sg){ var b = new T.Mesh(new T.PlaneGeometry(1, 1), basic('#0b0d14', { depthTest:false, depthWrite:false, transparent:true })); b.renderOrder = 900; b.userData.sg = sg; bars.add(b); });
  st.bars = reg(bars);
  st.cp = new T.Vector3(); st.ct = new T.Vector3(); st.v = new T.Vector3();
  return st;
}

function cam(api, st, px, py, pz, tx, ty, tz, fov, sv, sh, roll){
  sv = sv || 0; sh = sh || 0; st.cp.set(px + sh, py + sv, pz); st.ct.set(tx + sh, ty + sv, tz); st.fov = fov;
  api.cam(px + sh, py + sv, pz, tx + sh, ty + sv, tz, fov, roll || 0);
}
function orbit(api, st, tx, ty, tz, a, r, h, fov, sv, sh, roll){ cam(api, st, tx + Math.sin(a)*r, ty + h, tz + Math.cos(a)*r, tx, ty, tz, fov, sv, sh, roll); }
function backdrop(st, b, dist, color, rot){
  var v = st.v.copy(st.ct).sub(st.cp), L = v.length(); v.normalize();
  b.position.copy(st.ct).addScaledVector(v, dist); b.lookAt(st.cp); b.rotateZ(rot || 0);
  var h = 2*Math.tan(st.fov*PI/360)*(L + dist)*3.2; b.scale.set(h, h, 1); b.material.color.set(color); b.visible = true;
}
function bars(api, st, amt){
  if (api.bars){ api.bars(amt); return; }
  var g = st.bars; if (amt <= 0){ g.visible = false; return; }
  var v = st.v.copy(st.ct).sub(st.cp).normalize(), D = .5, hh = D*Math.tan(st.fov*PI/360);
  g.visible = true; g.position.copy(st.cp).addScaledVector(v, D); api.face(g);
  for (var i = 0; i < 2; i++){ var b = g.children[i], sg = b.userData.sg; b.scale.set(hh*8, hh, 1); b.position.set(0, sg*(hh*(1 - .22*amt) + hh*.5), 0); }
}
function face(o, cp){ o.quaternion.identity(); o.lookAt(cp); }
function put(api, F, x, y, dir, s, z){ api.place(F, x, y, dir, s == null ? 1 : s, z || 0); F.obj.visible = true; F.obj.rotation.z = 0; }
function setFace(F, name){ try { if (F.faceNow !== name){ F.faceNow = name; F.ud && F.ud.setFace && F.ud.setFace(name); } } catch(e){} }

/* 塔の高さ：倍になるたびに、行き過ぎてから落ち着く */
function towerK(f){            // いま 2 の何乗か（小数：倍になる瞬間だけ動く。-1 は「まだ無い」）
  var k = -1; for (var i = 0; i < BEAT.length; i++) if (f >= BEAT[i]) k = i;
  if (k < 0) return -1;
  var kk = k === 0 ? 0 : k - 1 + back(seg(f, BEAT[k], BEAT[k] + 5));
  if (f > F_RUN) kk += (f - F_RUN)*.06;
  return kk;
}
function towerH(kk){ return kk < 0 ? 0 : Math.min(HMAX, .14*Math.pow(2, kk)); }

function draw(api, st, f, A, B, o){
  var i, t, k;
  var ax = -1.7, bx = .6, fx = 3.0, ZB = .85;          // A の立ち位置／塔の根元（相手の最初の位置）／相手が逃げた先
  for (i = 0; i < st.objs.length; i++) st.objs[i].visible = false;
  api.tint(null, 0);
  var nb = -1; for (i = 0; i < BEAT.length; i++) if (f >= BEAT[i]) nb = i;
  var lastB = nb >= 0 ? BEAT[nb] : -99;

  /* ================= 音 ================= */
  if (api.cross(0)) api.sfx('cutin');
  for (i = 0; i < 5; i++) if (api.cross(4 + i*3)) api.sfx('cursor');
  if (api.cross(F_PI)) api.hit('whiff');
  if (api.cross(F_FLIP + 3)){ api.hit('lt'); api.sfx('cursor'); }
  if (api.cross(F_FLIP + 8)) api.sfx('doubt');
  for (i = 0; i < BEAT.length; i++) if (api.cross(BEAT[i])){
    if (api.blip) api.blip(392*Math.pow(2, i/7), .07, 'square', .2); else api.sfx('cursor');
    api.hit(i < 5 ? 'block' : i < 9 ? 'lt' : 'md'); if (i === 8 || i === 12) api.sfx('step_heavy');
  }
  for (i = 0; i < 8; i++) if (api.cross(F_RUN + 3 + i*3)){ if (api.blip) api.blip(1100*Math.pow(2, i/6), .04, 'square', .16); else if (i % 2 === 0) api.hit('block'); }
  // F_SIL〜F_FIN（370〜430）は無音
  if (api.cross(F_FIN)) api.sfx('whistle_fall');
  if (api.cross(F_HIT)){ api.hit('hv'); api.sfx('tarai'); }
  if (api.cross(F_REL)){ api.hit('hv'); api.sfx('explosion'); }
  if (api.cross(F_LAST + 18)) api.hit('lt');
  if (api.cross(F_STAMP)){ api.hit('md'); api.sfx('confirm'); }

  /* ================= 塔 ================= */
  var kk = towerK(f), H = towerH(kk);
  var prog = cl(kk/9, 0, 1), sB = f < F_CMP ? 1 : lerp(1, .5, prog);                 // 相手は塔が伸びるほど縮む
  var HB = (B.H || 1.6)*.97, y0 = f < F_FIN ? HB*sB : lerp(HB*.5, .78, seg(f, F_FIN, F_HIT));   // 塔の根元の高さ（相手の両手の上。倒れる間に下がる）
  var sway = f < BEAT[9] ? 0 : Math.sin(f*.085)*lerp(.02, .2, seg(f, BEAT[9], F_SIL - 4));       // ゆらゆら（てっぺんで何ラジアン傾くか）
  var lean = .2*inQ(seg(f, F_LEAN, F_SIL));                                            // 相手の側へ傾いていく
  if (f >= F_SIL) sway = .2*Math.sin(F_SIL*.085)*(1 - seg(f, F_SIL, F_SIL + 4));   // 無音の間はぴたりと止まる
  // 倒れる角度：傾き → 頭に触れる角度（止め）→ 真横
  var touch = 1.1, fall = f < F_FIN ? 0 : f < F_HIT ? lerp(0, touch - .2, inQ(seg(f, F_FIN, F_HIT))) : f < F_REL ? touch - .2 + (f - F_HIT)*.0015 : lerp(touch - .2, PI/2 - .2, seg(f, F_REL, F_FLAT));
  var tJit = f >= F_HIT && f < F_REL ? decay(f, F_HIT, 20, .03) : 0;                // 塔は小さく震える
  var thin = f < F_FLAT ? 1 : 1 - inQ(seg(f, F_FLAT + 1, F_FLAT + 12));            // 紙になって散る（厚みがなくなる）
  var beatSq = nb >= 1 ? punch(f, lastB, 5) : 0;
  if (H > 0 && thin > .02){
    var hSeg = H/NSEG, pxx = bx, pyy = y0 + tJit, ang0 = lean + fall;
    if (f >= F_REL) pyy = lerp(.78, TW*.5*thin, seg(f, F_REL, F_FLAT));
    st.sideTex.repeat.set(1, cl(hSeg*5, .08, 40));
    for (i = 0; i < NSEG; i++){
      var s = st.segs[i], a = ang0 + sway*(1 - seg(f, F_FIN, F_HIT))*((i + .5)/NSEG)*2, ux = Math.sin(a), uy = Math.cos(a);
      s.visible = true; s.position.set(pxx + ux*hSeg*.5, pyy + uy*hSeg*.5, 0); s.rotation.set(0, 0, -a);
      s.scale.set((1 + beatSq*.12)*thin, hSeg*1.02, 1 + beatSq*.12);
      pxx += ux*hSeg; pyy += uy*hSeg;
    }
  }
  // 降ってくる 1 枚（最初の 5 回だけ、絵が読める速さで）
  if (nb < 5){ var nx = nb + 1, tb = BEAT[nx]; if (f >= tb - 12 && f < tb){ t = seg(f, tb - 12, tb); var dp = st.drop; dp.visible = true; dp.position.set(bx, y0 + H + (1 - inQ(t))*3.2 + .03, 0); dp.rotation.set(lerp(.9, 0, outC(t)), 0, (1 - t)*(nx % 2 ? .5 : -.5)); } }

  /* 舞う紙とほこり（ぺちゃんこの瞬間から。横のカメラでも上からのカメラでも同じ式） */
  function papers(){
    // 舞う紙：倒れた線に沿って吹き上がり、ひらひら落ちる
    var ts = (f - F_REL)/60;
    for (i = 0; i < st.sheets.length; i++){ var shq = st.sheets[i], x0 = bx + 1 + hs(i, 1)*7.5, vy = 3.5 + hs(i, 2)*5, vx = (hs(i, 3) - .5)*3, yy = .2 + vy*ts - 5.2*ts*ts;
      if (yy < .03){ yy = .03; shq.rotation.set(-PI/2, 0, hs(i, 6)*6); } else shq.rotation.set(ts*(3 + hs(i, 4)*5), ts*(2 + hs(i, 5)*4), Math.sin(ts*6 + i)*.8);
      shq.visible = true; shq.position.set(x0 + vx*ts + Math.sin(ts*5 + i)*.25, yy, (hs(i, 7) - .5)*2.6 - .2); }
    for (i = 0; i < st.dust.length; i++){ var du = st.dust[i], td = seg(f, F_REL + (i % 3), F_REL + 26 + (i % 3)*3); if (td <= 0 || td >= 1) continue; du.visible = true; du.position.set(bx + .6 + i*.75, .18 + td*.5, .95 + (i % 2)*.3); du.scale.setScalar((.12 + hs(i, 3)*.12)*Math.sin(Math.min(1, td*1.4)*PI*.5)*(1 - inQ(seg(td, .5, 1)))); }
  }

  /* ================= 人の位置とポーズ：カメラに関係なく f だけで決まる ================= */
  var stop = f >= F_HIT && f < F_REL, kS = seg(f, F_HIT, F_REL), hb = (B.H || 1.6);
  // たなかっぱ
  if (f < F_IN){ put(api, A, ax, 0, 1); api.pose(A, 'sIdle'); setFace(A, f >= 20 && f < 23 ? 'closed' : 'normal'); }
  else if (f < F_CMP){ var axx = lerp(ax, -.42, outC(seg(f, F_IN + 2, F_IN + 36))); put(api, A, axx, 0, 1); api.pose(A, f < F_PI ? 'cardW' : f < C3 ? 'cardH' : 'sIdle');
    try { if (A.cards && f >= F_IN + 4 && f < F_GIVE) A.cards[0].visible = true; } catch(e){} }
  else if (f < F_SIL){ put(api, A, ax + .5, 0, 1); api.pose(A, 'sIdle', 'bowH', f < BEAT[0] ? 0 : f >= F_RUN ? 1 : outC(punch(f, lastB, 9))); }   // 倍のたびに 1 フレームで深くおじぎ
  else if (f < F_END){ put(api, A, ax + .5, 0, 1); api.pose(A, f < F_OMO ? 'bowH' : 'omoH'); if (f >= F_OMO) setFace(A, 'normal'); }
  else { put(api, A, fx - 1.55, 0, 1); api.pose(A, 'sIdle', 'bowH', outC(seg(f, F_END, F_END + 3))); }
  // 相手
  if (f < F_CMP){ put(api, B, bx, 0, -1); api.pose(B, f < F_GIVE ? 'guard' : 'giftW'); if (f < F_IN) B.obj.visible = false; if (f >= F_GIVE) setFace(B, f >= F_FLIP + 6 ? 'surprise' : 'normal'); }
  else if (f < F_SIL){ put(api, B, bx + decay(f, lastB, 7, .03 + nb*.006), 0, -1); api.pose(B, f < BEAT[0] ? 'giftW' : 'ctrlW'); setFace(B, 'surprise');
    var bq = punch(f, lastB, 5)*.12; B.obj.scale.set(1 + (1 - sB)*.7 + bq, sB - bq, 1 + (1 - sB)*.7); }
  else if (f < F_FIN){ var tw = seg(f, F_SIL + 2, F_FIN), stp = Math.sin(tw*PI*7), bxx = lerp(bx, fx, tw), po = seg(bxx, bx + 1.0, bx + 1.25), boing = lerp(.5, 1, back(po));   // そーっと抜け出す。塔の下を出たらボヨンと戻る
    put(api, B, bxx, Math.abs(stp)*.06, 1, 1, ZB*tw); api.pose(B, 'guard', 'crouch', .45 + stp*.15); setFace(B, 'sad'); B.obj.scale.set(1.5 - boing*.5, boing, 1.5 - boing*.5); B.obj.rotation.z = stp*.05*po; }
  else if (f < F_HIT){ put(api, B, fx, 0, 1, 1, ZB); B.obj.rotation.y = -.5; api.pose(B, 'guard', 'hitH', seg(f, F_FIN + 4, F_FIN + 7)); setFace(B, 'surprise'); }
  else if (stop){ var amp = lerp(.15, .03, kS); put(api, B, fx + ((f % 2) ? 1 : -1)*amp, 0, 1, 1, ZB); B.obj.rotation.y = -.5; api.pose(B, 'ctrlW'); setFace(B, 'surprise'); B.obj.scale.set(1.2, .72, 1.2); }   // 受けた形で大きく震える（大→小）
  else if (f < F_FLAT){ t = seg(f, F_REL, F_FLAT); put(api, B, fx, 0, 1, 1, ZB); B.obj.rotation.y = -.5*(1 - t); api.pose(B, 'ctrlW', 'splat', t); B.obj.scale.set(1.2 + t*.55, lerp(.72, .06, t), 1.2 + t*.55); }
  else { var wob = punch(f, F_FLAT, 22); put(api, B, fx, 0, 1, 1, ZB); B.obj.rotation.y = 0; api.pose(B, 'splat'); setFace(B, 'surprise'); B.obj.scale.set(1.75, .06 + Math.sin(wob*PI*3)*.04*wob, 1.75); }
  // 名刺
  var cd = st.card;
  if (f >= F_GIVE && f < C3){ cd.visible = true; cd.position.set(bx - .42, 1.13, .12); cd.rotation.set(-.3, -.5, 0); cd.scale.setScalar(1 + punch(f, F_GIVE, 4)*.5); }
  else if (f >= C3 && f < F_CMP){ var fl = seg(f, F_FLIP, F_FLIP + 6), gr = seg(f, F_FLIP + 6, F_CMP), shk = f >= F_FLIP + 6; cd.visible = true;
    cd.position.set(bx - .56, 1.13 + Math.sin(fl*PI)*.06 + gr*.08, .12 + (shk ? (hs(f, 1) - .5)*.012 : 0));
    cd.rotation.set(-.15, -.25 + fl*PI, shk ? (hs(f, 2) - .5)*.12 : 0); cd.scale.setScalar((1 + Math.sin(fl*PI)*.25)*(1 + gr*gr*1.2)); }
  else if (f >= F_CMP && f < BEAT[0]){ t = seg(f, F_CMP, BEAT[0]); cd.visible = true; cd.position.set(bx - .42*(1 - t), lerp(1.2, 1.9, t), .1); cd.rotation.set(-PI/2*t, 0, 0); cd.scale.setScalar(2.2 + t*2.5); }
  // 影・当たりの光・紙・最後の 1 枚・朱印
  if (f >= F_FIN && f < F_REL){ var shd = st.shadow; shd.visible = true; shd.position.set(fx + .3, .02, ZB*.5); t = seg(f, F_FIN, F_HIT); shd.scale.set(.4 + t*2.6, .3 + t*.9, 1); shd.material.opacity = .15 + t*.35; }
  if (stop){ var br = st.burst; br.visible = true; br.position.set(fx - .1, 1.3, .6); br.rotation.set(0, 0, f*.1); br.scale.setScalar(lerp(1.2, 2.0, outC(kS)) + (f % 2)*.1); }
  if (f >= F_REL) papers();
  if (f >= F_LAST){ var ls = st.last, tl = seg(f, F_LAST, F_LAST + 18), e2 = 1 - tl; ls.visible = true; ls.scale.setScalar(.62); ls.position.set(fx + Math.sin(e2*7)*.5*e2, .14 + e2*e2*2.6, ZB + .15); ls.rotation.set(.35*(1 - tl), 0, Math.sin(e2*7)*.5*e2); }
  if (f >= F_STAMP){ var se = st.seal, tsl = seg(f, F_STAMP, F_STAMP + 3); se.visible = true; se.position.set(fx + .22, .18, ZB + .32); se.rotation.set(-PI/2, 0, -.25); se.scale.setScalar(lerp(3.2, 1, tsl)); }
  var clouds = function(){ for (i = 0; i < st.clouds.length; i++){ var c = st.clouds[i]; c.visible = true; c.position.set(-9 + i*4.3 + Math.sin(i*2.1)*1.5 + f*.006, 19 + (i % 3)*3.2, -3 - (i % 2)*4); c.scale.setScalar(1 + (i % 3)*.25); } };
  // 金額：倍々 → 暴走 → ∞
  var money = function(y){
    var amt; if (f < F_RUN) amt = yen(1000*Math.pow(2, Math.max(0, nb)));
    else if (f < F_INF){ var dg = 8 + Math.floor((f - F_RUN)/3), sN = ''; for (i = 0; i < dg; i++) sN += Math.floor(hs(f, i)*10) + (i < dg - 1 && (dg - 1 - i) % 3 === 0 ? ',' : ''); amt = '¥' + (sN[0] === '0' ? '9' + sN.slice(1) : sN); }
    else amt = '¥∞（税別）';
    var hot = nb >= 9 ? '#ff5a4a' : nb >= 5 ? '#ffd23f' : '#ffffff';
    if (f >= BEAT[0]) api.ui('t_amt', amt, 'big', 50, y || 20, { color:hot, scale:(f >= F_RUN ? .9 : 1.15) + punch(f, f >= F_INF ? F_INF : lastB, 5)*.5, rot:f >= F_RUN && f < F_INF ? (hs(f, 9) - .5)*6 : -2 });
    if (nb >= 1 && f < F_RUN && f - lastB < 8) api.ui('t_x2', '×2', 'mid', 70 + (nb % 2)*6, 38 - (nb % 3)*4, { color:'#ffcf3a', scale:1.3 + punch(f, lastB, 4)*1.2, rot:nb % 2 ? 10 : -8 });
  };
  var beat = decay(f, lastB, 8, .012 + Math.max(0, nb)*.006), bar = 1, sv = 0, sh = 0, k2;
  
  /* ================= カメラ（9 カット。1 カットの中でゆっくり動かす） ================= */
  if (f < F_IN){         /* 1 カットイン：真正面の真顔（左右対称＝コミカル。まばたき 1 回だけ）。ゆっくり寄る。黒帯が閉じる */
    A.obj.rotation.y = 0; k = seg(f, 0, F_IN); cam(api, st, ax + .1, 1.47, 2.55 - k*.35, ax + .1, 1.44, 0, 24); backdrop(st, st.bg, 1.2, '#4a1024', 0); bar = seg(f, 0, 6);
    if (f < 2) api.tint('#ffffff', .6 - f*.3);
    var line = 'たなかはそう思います', n = cl(Math.floor((f - 3)/1.2), 0, line.length); if (n > 0) api.ui('t_line', line.slice(0, n), 'mid', 50, 80, { color:'#ffffff', scale:1.5 });
  }
  else if (f < C3){      /* 2 横の 2 人：歩かずに、すーっと滑ってくる → 名刺をピッ。ゆっくり寄る */
    k = seg(f, F_IN, C3); cam(api, st, -.3 + k*.3, 1.3, 5.7 - k*.6, -.2 + k*.3, 1.12, 0, 28);
    if (f >= F_IN + 2 && f < F_IN + 42) api.ui('t_su', 'すーっ', 'mid', 26, 24, { color:'#ffffff', alpha:.9, rot:-3 });
  }
  else if (f < F_CMP){   /* 3 肩ごしに相手（つい受け取る）→ 名刺へ寄る：くるっと裏返すと請求書。ふるえて大きくなる */
    k = seg(f, C3, F_CMP); cam(api, st, lerp(-1.05, -.7, k), lerp(1.55, 1.3, k), lerp(1.5, 1.3, k), lerp(bx - .1, bx - .5, k), lerp(hb*.84, 1.2, k), lerp(0, .1, k), lerp(30, 27, k), decay(f, F_FLIP + 3, 5, .012));
    if (f >= C3 + 2 && f < C3 + 42) api.ui('t_domo', 'あ、どうも', 'line', 62, 22, { scale:1.4 });
    if (f >= F_FLIP + 4) api.ui('t_e', '！？', 'cue', 84, 40, { scale:1 + punch(f, F_FLIP + 4, 5)*.8 });
  }
  else if (f < C5){      /* 4 横の 2 人：最初の 1 枚、おじぎ、1→8 枚。ゆっくり引く */
    k = seg(f, F_CMP, C5); cam(api, st, -.2, 1.5, 6.4 + k*.7, -.1, 1.35 + k*.15, 0, 28, beat); money(18);
  }
  else if (f < C6){      /* 5 床からのあおりで回り込む：16、32、64、128 枚。相手が縮む */
    k = seg(f, C5, C6); orbit(api, st, bx - .2, 1.25 + k*1.5, 0, lerp(-.9, -.45, k), 4.2 + k*.6, -1.1 - k*1.4, 54, beat*.6); money(18);
  }
  else if (f < F_SIL){   /* 6 塔にそって上がりながら大きく引く：ビルより高く、雲の上へ。ゆらゆら、金額が暴走 → ¥∞（税別） */
    k = api.ease(seg(f, C6, C6 + 56)); k2 = seg(f, C6, F_SIL);
    cam(api, st, lerp(bx - 4.5, -2.5, k) - k2*.5, lerp(2, 5, k) + k2, lerp(11, 38, k) + k2*4, lerp(bx, bx + 1, k), lerp(4, 11, k) + k2, 0, 39, beat, f >= F_LEAN ? Math.sin(f*1.9)*.03 : 0); clouds(); money(18);
    if (f >= F_RUN + 2 && f < F_RUN + 44) api.ui('t_maiz', Math.pow(2, Math.min(13, nb)).toLocaleString() + '枚〜', 'mid', 24, 34, { color:'#ffffff', rot:-6 });
  }
  else if (f < F_HIGH){  /* 7 無音 → 決め。横からの 1 カット：そーっと抜け出す、真顔で手を上げる → 塔が倒れる → 止め → ぺちゃんこ */
    if (f < F_FIN){        // 無音：塔は宙で傾いたまま。ゆっくり右へ
      k = seg(f, F_SIL, F_FIN); cam(api, st, 1.1 + k*.3, 1.5, 7.6, 1.5 + k*.3, 1.55, 0, 30); bar = 1 + seg(f, F_SIL, F_SIL + 10)*.5; api.tint('#1b2130', .12);
      if (f >= F_SIL + 2 && f < F_SIL + 44) api.ui('t_soro', 'そろ〜…', 'mid', 86, 54, { color:'#ffffff', alpha:seg(f, F_SIL + 4, F_SIL + 10), scale:.9 });
      if (f >= F_OMO) api.ui('t_omo', '…おもろい', 'line', 22, 30, { scale:1.2 });
    }
    else if (f < F_HIT){   // 倒れてくる：カメラが下がって寄る。影が伸びる
      k = api.ease(seg(f, F_FIN, F_HIT)); cam(api, st, lerp(1.4, 1.9, k), lerp(1.5, .7, k), lerp(7.6, 7.8, k), lerp(1.8, 2.5, k), lerp(1.55, 1.6, k), 0, lerp(30, 34, k));
    }
    else if (f < F_REL){   // 止め（20F）：ズームの一撃、明暗のフラッシュ、縦揺れ
      sv = decay(f, F_HIT, 20, .16); cam(api, st, 1.9, .7, 7.8, 2.5, 1.6, 0, lerp(26, 34, outC(seg(f, F_HIT, F_HIT + 5))), sv);
      if (f < F_HIT + 8) api.tint(['#ffffff', '#1b2130', '#ffffff', '#ffcf3a'][((f - F_HIT) >> 1) % 4], .55);
    }
    else {                 // 地面まで一気に：横揺れ、紙が舞う。少し引く
      sh = decay(f, F_REL, 24, .2); k = outC(seg(f, F_REL, F_HIGH)); cam(api, st, 1.9, .7 + k*.3, 7.8 + k*1.2, 2.5, 1.6 - k*.5, 0, 34, 0, sh);
      api.tint((f - F_REL) < 2 ? '#ffffff' : (f - F_REL) < 4 ? '#1b2130' : null, .5);
    }
    if (f >= F_FIN + 2 && f < F_REL) api.ui('t_bikk', '！', 'cue', 72, 44, { scale:1.3 + punch(f, F_FIN + 2, 5)*.6 });
    if (f >= F_HIT && f < F_HIT + 40) api.ui('t_don', 'ズドン', 'big', 28, 28, { color:'#ffffff', rot:-8 + (f < F_REL ? ((f % 2) ? 2 : -2) : 0), scale:1.3 });
    if (f >= F_FLAT) api.ui('t_pecha', 'ぺちゃんこ', 'big', 62, 30, { color:'#ffffff', scale:1 + punch(f, F_FLAT, 5)*.8, rot:-4 });
  }
  else if (f < F_END){   /* 8 上から：紙が舞う中に、ぺらぺらの相手。最後の 1 枚がひらり → 朱印ドン。ゆっくり寄る */
    k = seg(f, F_HIGH, F_END); sv = decay(f, F_STAMP, 6, .06); orbit(api, st, fx + .1, .15, ZB + .1, lerp(-.4, -.1, k), 5.2 - k*1.3, 3.4 - k*.5, 32, sv);
    if (f < F_FLAT + 40) api.ui('t_pecha', 'ぺちゃんこ', 'big', 62, 30, { color:'#ffffff', rot:-4 });
    if (f >= F_STAMP && f < F_STAMP + 2) api.tint('#e8434f', .3);
  }
  else {                 /* 9 深々とおじぎ。ゆっくり上がりながら引く。技名 */
    k = seg(f, F_END, LEN); cam(api, st, fx - .8 - k*.2, 1.2 + k*.5, 6.6 + k*.5, fx - .75, .75, 0, 28);
    api.ui('t_okuri', '後ほど送付致しました', 'line', 64, 22, { scale:1.3 });
    if (f >= F_END + 3) api.ui('t_name', ((o && o.name) || '御請求・複利') + '　-' + ((o && o.dmg) || 400), 'big', 70, 48, { color:'#ffffff', rot:-2, scale:1 + punch(f, F_END + 3, 6)*.6 });   // 同時に出す文字を 2 つまでにするため、技名とダメージは 1 つの文字にする
  }
  bars(api, st, bar);
}

function clear(api, st){
  for (var i = 0; i < st.objs.length; i++) st.objs[i].visible = false;
  api.tint(null, 0); if (api.bars) api.bars(0);
}

(window.FIGHT_CINE = window.FIGHT_CINE || {}).tanakappa = {
  name: '御請求・複利',
  len: LEN,                    // 600：10 秒
  shortLen: 40 + (LEN - F_FIN),// 210：カットイン 40F ＋ 決め 170F
  finishF: F_FIN,              // 430：塔が倒れ始める所から
  build: build, draw: draw, clear: clear
};
})();
