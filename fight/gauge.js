/* 稟議ゲージの表示（hud 担当）
 * 読むだけ：window.__fight.fighters[i].gauge（0〜300）と window.__fight.G.cine。試合の値は一切変えない。
 * core から呼ばれる：window.FIGHT_HUD.cutin(side, 技名, cost) / denied(side) / edge(side, frames)
 * 見た目の数値は下の CFG にまとめてある（調整用）。
 */
(function(){
'use strict';
var CFG = {
  per: 100,            // 【ハンコ1つぶんのゲージ】
  slots: 3,            // 【ハンコ欄の数】
  stampCool: 24,       // 【同じ欄の押し直しを抑える描画フレーム数】（巻き戻しで値が揺れても二度押ししない）
  cutSec: { 1: .55, 2: .7, 3: .9 },   // 【カットインの長さ（秒）】本数ごと
  denySec: .62,        // 【却下の表示（秒）】
  sfx: { stamp: 'step_heavy', full: 'chime' }   // 【ハンコの音】【決裁の音】
};
var $ = function(id){ return document.getElementById(id); };
var gfx = $('gfx'), hud = $('hud'), edgeEl = $('gedge');
if (!gfx || !hud) return;
var AU = window.GOKUJO_AUDIO;
function sfx(n){ if (AU && AU.sfx) try { AU.sfx(n); } catch (e){} }
function el(tag, cls, txt){ var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function replay(e, cls){ e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); }

/* ---------- ハンコ欄 ---------- */
var UI = [0, 1].map(function(i){
  var rg = $('rg' + i); if (!rg) return null;
  var cells = [].slice.call(rg.querySelectorAll('.cells i'));
  return { rg: rg, cells: cells, fills: cells.map(function(c){ return c.querySelector('u'); }), hint: rg.querySelector('s'),
    n: -1, pct: [-1, -1, -1], full: false, cool: [0, 0, 0] };
});
var superBtn = document.querySelector('#tbtns [data-k=ab]'), touchEl = $('touch');
var lastMatch = null;

function drawGauge(i, g, quiet){
  var U = UI[i]; if (!U) return;
  g = Math.max(0, Math.min(CFG.per*CFG.slots, +g || 0));
  var n = Math.floor(g/CFG.per + 1e-6);
  for (var k = 0; k < CFG.slots; k++){
    var on = k < n, was = U.n >= 0 && k < U.n, c = U.cells[k];
    if (U.cool[k] > 0) U.cool[k]--;
    if (on !== c.classList.contains('on')){
      c.classList.toggle('on', on);
      c.classList.remove('hit', 'out');
      if (!quiet && on && !was && U.cool[k] <= 0){ replay(c, 'hit'); U.cool[k] = CFG.stampCool; sfx(CFG.sfx.stamp); }   // 朱印ドン
      else if (!quiet && !on && was) replay(c, 'out');                                                               // 使った
    }
    var pct = on ? 100 : k === n ? Math.round((g - n*CFG.per)/CFG.per*100) : 0;
    if (pct !== U.pct[k]){ U.pct[k] = pct; U.fills[k].style.height = pct + '%'; U.fills[k].classList.toggle('z', pct <= 0); }
  }
  var full = n >= CFG.slots;
  if (full !== U.full){
    U.full = full; U.rg.classList.toggle('full', full);
    if (full && !quiet) sfx(CFG.sfx.full);
  }
  U.n = n;
}

/* ---------- 3本技の演出中：HUD をしまい、押した側に「飛ばす✓」 ---------- */
var SK = [$('gsk0'), $('gsk1')], skState = ['', ''];
function skipBit(cine, i){
  var s = cine.skip;
  if (s == null) return false;
  if (typeof s === 'number') return !!(s & (1 << i));
  if (typeof s === 'boolean') return s;
  return !!s[i];   // 配列・オブジェクトの形でも読む
}
function drawCine(cine){
  hud.classList.toggle('cine', !!cine);
  for (var i = 0; i < 2; i++){
    var st = !cine ? '' : skipBit(cine, i) ? 'ok' : cine.short ? '' : 'ask';
    if (st === skState[i] || !SK[i]) continue;
    skState[i] = st;
    SK[i].className = 'gskip ' + (i ? 'r' : 'l') + (st ? ' show' : '') + (st === 'ok' ? ' ok' : '');
    SK[i].textContent = st === 'ok' ? '飛ばす ✓' : st === 'ask' ? 'ボタンで飛ばす' : '';
  }
}

/* ---------- 毎フレーム ---------- */
function mySide(FT){ try { var n = FT.G.mode === 'net' && FT.net ? FT.net() : null; return n && n.side != null ? n.side : 0; } catch (e){ return 0; } }
function tick(){
  requestAnimationFrame(tick);
  var FT = window.__fight; if (!FT) return;
  var fs = FT.fighters || [], G = FT.G || {};
  var quiet = fs[0] !== lastMatch;   // 試合が変わった最初の描画は、演出なしで合わせる
  lastMatch = fs[0];
  for (var i = 0; i < 2; i++) drawGauge(i, fs[i] ? fs[i].gauge : 0, quiet);
  drawCine(G.cine && !(G.cine.f < 0) ? G.cine : null);   // f が負の間（始動ヒット直後の止め）はまだ通常画面なので HUD を出したまま
  var touch = !!(touchEl && touchEl.classList.contains('on')), me = mySide(FT);
  for (i = 0; i < 2; i++) if (UI[i] && UI[i].hint){ var t = touch ? '' : '弱＋強で決め技'; if (UI[i].hint.textContent !== t){ UI[i].hint.textContent = t; UI[i].hint.style.display = t ? '' : 'none'; } }
  if (superBtn) superBtn.classList.toggle('rdy', !!(UI[me] && UI[me].full));
  // 逆境：体力が少ないときの決め技は強い（ハンコが3つ揃っている間だけ知らせる）
  var CGc = (window.FIGHT_DATA && FIGHT_DATA.common) || {}, caU = (CGc.cine && CGc.cine.caUnder) || 0;
  for (i = 0; i < 2; i++) if (UI[i]){ var ca = !!(fs[i] && UI[i].full && fs[i].hp > 0 && fs[i].hp <= (CGc.hp || 1000)*caU); if (ca !== UI[i].ca){ UI[i].ca = ca; UI[i].rg.classList.toggle('ca', ca); var em = UI[i].rg.querySelector('em'); if (em) em.textContent = ca ? '逆境！決裁' : '決裁'; } }
}
requestAnimationFrame(tick);

/* ---------- core から呼ばれる ---------- */
function charOf(side){
  var FT = window.__fight, F = FT && FT.fighters && FT.fighters[side], D = window.FIGHT_DATA;
  var c = F && D && D.chars && D.chars[F.id];
  return { name: c && c.name || '', col: c && c.col || (side ? '#7a2fd0' : '#ff6f9c') };
}
var cutNow = [null, null];
function cutin(side, name, cost){
  side = side ? 1 : 0; cost = Math.max(1, Math.min(3, cost | 0 || 1));
  if (cutNow[side]) cutNow[side].remove();
  var ch = charOf(side), box = el('div', 'gcut ' + (side ? 'r' : 'l') + (cost >= 3 ? ' c3' : ''));
  box.style.setProperty('--c', ch.col); box.style.setProperty('--t', CFG.cutSec[cost] + 's');
  if (ch.name) box.appendChild(el('span', 'who', ch.name));
  var mv = el('span', 'mv', name || ''); box.appendChild(mv);
  if (cost >= 3) box.appendChild(el('span', 'kes', '決裁'));
  else { var cs = el('span', 'cost'); for (var k = 0; k < cost; k++) cs.appendChild(el('i', '', '印')); box.appendChild(cs); }
  gfx.appendChild(box); cutNow[side] = box;
  // 長い技名は帯に収まるまで字を小さくする（1・2本はタイマーの手前まで、3本は画面の幅まで）
  var cst = getComputedStyle(box), kids = [].slice.call(box.children), gap = parseFloat(cst.columnGap) || 0;
  var need = parseFloat(cst.paddingLeft) + parseFloat(cst.paddingRight) + gap*(kids.length - 1);
  kids.forEach(function(k){ need += k.offsetWidth; });
  var room = cost >= 3 ? gfx.clientWidth - 16 : gfx.clientWidth/2 - 46, mw = mv.offsetWidth;
  if (need > room && mw > 0){ var fs = parseFloat(getComputedStyle(mv).fontSize); mv.style.fontSize = Math.max(13, Math.floor(fs*Math.max(.4, (room - (need - mw))/mw))) + 'px'; }
  var done = function(){ if (cutNow[side] === box) cutNow[side] = null; box.remove(); };
  box.addEventListener('animationend', function(e){ if (e.target === box) done(); });
  setTimeout(done, CFG.cutSec[cost]*1000 + 200);
}
function denied(side){
  side = side ? 1 : 0;
  var U = UI[side]; if (!U) return;
  replay(U.rg, 'no');
  var r = U.rg.querySelector('.cells').getBoundingClientRect(), d = el('div', 'gden', '却下');
  d.style.left = (side ? r.left - 46 : r.right + 46) + 'px'; d.style.top = (r.top + r.height/2 + 4) + 'px';   // 欄の内側どなり（残りの数は隠さない）
  gfx.querySelectorAll('.gden.s' + side).forEach(function(o){ o.remove(); });
  d.classList.add('s' + side); gfx.appendChild(d);
  setTimeout(function(){ d.remove(); }, CFG.denySec*1000 + 60);
}
var edgeT = 0;
function edge(side, frames){
  if (!edgeEl) return;
  edgeEl.className = (side === 0 || side === 1 ? (side ? 'r' : 'l') : '');
  replay(edgeEl, 'on');
  clearTimeout(edgeT); edgeT = setTimeout(function(){ edgeEl.classList.remove('on'); }, Math.max(1, frames || 30)*1000/60);
}
/* K.O. のあと：ボタンで先へ進めることを知らせる */
var koEl = null, koT = 0;
function koHint(){
  if (!koEl){ koEl = el('div', 'gko', ''); gfx.appendChild(koEl); }
  koEl.textContent = 'ボタンで つぎへ ▶'; replay(koEl, 'show'); clearTimeout(koT); koT = setTimeout(function(){ koEl.classList.remove('show'); }, 3600);
}
window.FIGHT_HUD = { cutin: cutin, denied: denied, edge: edge, koHint: koHint, CFG: CFG };
})();
