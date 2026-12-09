/* 極上ファイター — けいこ（fight/keiko.js）
 * ツッコミ・ハメ抜け・ハメ返し・3本技を、実際に押して覚える。文章で説明しない（お題は1行だけ）
 * 形は「ひとりで遊ぶ」のまま。相手（せき）が決まった動きをくり返す。体力もハリセンも減らない。記録は取らない
 * main.js からは think（相手の入力）と tick（毎フレームの世話と合否）だけ呼ばれる。調整値は下の LES と T */
(function(){
  var T = { gap:110, gapHame:80, near:1.45, far:1.75, tooNear:.8, hpFloor:600, okF:70, chainF:170, openF:100, openGap:120 };   // gap：相手が技を出す間隔 chainF：ハメ返しから3本技までの猶予 openF：わざと見せる隙の長さ
  var LES = [
    { id:'tsuk',  name:'ツッコミ', how:'相手に「！」が出たら <b>ツッコミ</b>', need:2 },
    { id:'out',   name:'ハメ抜け', how:'わざと食らって、動けない間に <b>ツッコミ</b>', need:2 },
    { id:'back',  name:'ハメ返し', how:'食らったら「せーの → 今！」で <b>ツッコミ</b>', need:3 },
    { id:'sp3',   name:'3本技',   how:'相手がずっこけたら <b>弱＋強</b> を同時押し', howT:'相手がずっこけたら <b>超</b>', need:1 },
    { id:'chain', name:'逆転',    how:'ハメ返し → すぐ <b>弱＋強</b> を同時押し', howT:'ハメ返し → すぐ <b>超</b>', need:1 }
  ];
  var TOUCH = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  function FT(){ return window.__fight; }
  function K(){ var f = FT(); return f && f.G ? f.G.keiko : null; }
  function EV(k){ return (window.__ev && window.__ev[k]) || 0; }

  // ---- 画面の1行（お題・あと何回・前後・やめる） ----
  var css = document.createElement('style');
  css.textContent =
    '#keiko{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:6;display:none;align-items:center;gap:8px;max-width:96vw;background:rgba(16,19,28,.72);border:2px solid rgba(255,255,255,.6);border-radius:14px;padding:6px 10px;color:#fff;font:800 15px/1.25 var(--body)}' +
    '#keiko .no{font-weight:900;font-size:13px;background:var(--gold);color:var(--ink);border-radius:8px;padding:3px 8px;white-space:nowrap}' +
    '#keiko .how b{color:var(--gold)}' +
    '#keiko .left{font-weight:900;font-size:16px;color:var(--gold);white-space:nowrap}' +
    '#keiko button{font:900 14px/1.2 var(--body);padding:3px 10px;border:2px solid var(--ink);border-radius:8px;background:var(--paper);color:var(--ink);cursor:pointer;white-space:nowrap}' +
    '#keiko.ok{border-color:var(--gold);box-shadow:0 0 0 3px var(--gold)}' +
    '@media (max-height:520px){#keiko{bottom:4px;left:44%;max-width:50vw;font-size:12px;padding:4px 7px;gap:5px}#keiko .left{font-size:13px}#keiko button{font-size:12px;padding:2px 7px}}';
  document.head.appendChild(css);
  var bar = document.createElement('div'); bar.id = 'keiko';
  bar.innerHTML = '<button data-k="prev" aria-label="まえのお題">‹</button><span class="no"></span><span class="how"></span><span class="left"></span><button data-k="next" aria-label="つぎのお題">›</button><button data-k="quit">やめる</button>';
  document.body.appendChild(bar);
  var elNo = bar.querySelector('.no'), elHow = bar.querySelector('.how'), elLeft = bar.querySelector('.left'), shown = '';
  bar.addEventListener('click', function(e){ var k = e.target && e.target.dataset ? e.target.dataset.k : ''; if (!k) return; e.stopPropagation(); var s = K(); if (!s) return;
    if (k === 'quit'){ FT().G.paused = false; FT().K.toTitle(); return; }
    go(s, (s.n + (k === 'next' ? 1 : LES.length - 1)) % LES.length); });
  function draw(s){
    var L = LES[s.n], txt = s.all ? 'all' : s.n + ':' + s.got;
    if (txt === shown) return; shown = txt;
    if (s.all){ elNo.textContent = 'けいこ'; elHow.innerHTML = 'ぜんぶできた！ <b>ひとりで遊ぶ</b> で試そう'; elLeft.textContent = ''; return; }
    elNo.textContent = (s.n + 1) + '/' + LES.length + ' ' + L.name; elHow.innerHTML = (TOUCH && L.howT) || L.how; elLeft.textContent = 'あと ' + Math.max(0, L.need - s.got) + ' 回';
  }
  setInterval(function(){ var s = K(), hud = document.getElementById('hud'), on = !!(s && hud && hud.classList.contains('on')); bar.style.display = on ? 'flex' : 'none'; if (on) draw(s); else shown = ''; }, 150);

  function snap(s){ s.e = { parryBoke:EV('parryBoke'), hameOut:EV('hameOut'), hameBack:EV('hameBack'), sp3hit:EV('sp3hit') }; }
  function go(s, n){ s.n = n; s.got = 0; s.cd = 50; s.okT = 0; s.hbF = -9999; s.all = 0; s.open = 0; snap(s); bar.classList.remove('ok'); }

  // ---- 相手の動き ----
  function think(F, O){
    var s = K(), out = { u:0, d:0, l:0, r:0, a:0, b:0, c:0, t:0 }, A = FT().K, G = FT().G;
    if (!s || s.got == null || G.phase !== 'fight' || s.all) return out;
    var L = LES[s.n], dist = Math.abs(O.x - F.x), fwd = O.x > F.x ? 'r' : 'l', back = fwd === 'r' ? 'l' : 'r';
    if (!A.actionable(F)) return out;
    if (dist > T.far){ out[fwd] = 1; return out; }
    if (dist < T.tooNear){ out[back] = 1; return out; }
    if (L.id === 'sp3') return out;                       // 隙は tick で見せる
    if (s.cd > 0 || s.okT > 0) return out;
    if (!A.actionable(O) || G.cine) return out;           // 相手（けいこする人）が動けるときだけ出す
    out.c = 1; out.u = 1; s.cd = L.id === 'tsuk' ? T.gap : T.gapHame;   // えらちぃ（照れて動けない 60F。ガードできない）
    return out;
  }

  // ---- 毎フレームの世話と合否 ----
  function tick(F0, F1){
    var s = K(), f = FT(), G = f.G, A = f.K, D = f.D, CM = D.common, max = (CM.gauge && CM.gauge.max) || 300;
    if (!s) return; if (s.got == null) go(s, s.n || 0);
    if (G.phase === 'ko' && G.phaseF > 40){ A.startRound(); return; }   // 念のため：倒れてもすぐ仕切り直す（勝ち数は数えない）
    if (G.phase !== 'fight') return;
    var L = LES[s.n];
    G.timer = CM.roundSec*60;
    [F0, F1].forEach(function(F){ if (F.hp < T.hpFloor){ F.hp = CM.hp; F.trail = CM.hp; } });
    F0.harisenN = A.HAME.per; F1.gauge = 0; F1.harisenN = 0;
    if ((L.id === 'sp3' || L.id === 'chain') && !G.cine && F0.st !== 'atk') F0.gauge = max;
    if (s.cd > 0 && !G.stop && !G.cine) s.cd--;
    // 3本技のお題：相手がわざと隙を見せる
    if (L.id === 'sp3' && !G.cine && !s.okT){
      if (s.open > 0) s.open--;
      else if (A.actionable(F1) && A.actionable(F0) && Math.abs(F0.x - F1.x) < T.far + .1){ F1.st = 'zukko'; F1.sf = 0; F1.mv = null; F1.stun = T.openF; F1.vx = 0; A.popAt(F1, 'すきあり', 'mid', 1.5, 50); A.sfx('slip'); s.open = T.openF + T.openGap; }
    }
    // 合否（試合の出来事の数で見る。相手はツッコまないので、増えたぶんは全部けいこする人のもの）
    var e = s.e, d = function(k){ var n = EV(k) - e[k]; e[k] = EV(k); return n; };
    var pb = d('parryBoke'), ho = d('hameOut'), hb = d('hameBack'), s3 = d('sp3hit'), ok = 0;
    if (hb > 0) s.hbF = G.frame;
    if (L.id === 'tsuk') ok = pb; else if (L.id === 'out') ok = ho + hb; else if (L.id === 'back') ok = hb; else if (L.id === 'sp3') ok = s3;
    else if (L.id === 'chain') ok = s3 > 0 && G.frame - s.hbF < T.chainF ? 1 : 0;
    if (L.id === 'back' && ho > 0 && !s.all) A.popAt(F0, 'おしい！ 光ってから', 'mid', 1.6, 60);
    if (L.id === 'chain' && s3 > 0 && !ok) A.popAt(F0, 'ハメ返しから続けて', 'mid', 1.6, 70);
    if (ok > 0 && !s.all && !s.okT){ s.got += ok; if (s.got >= L.need){ s.okT = T.okF; bar.classList.add('ok'); } else A.big('できた！ ' + s.got + '/' + L.need, 'sm'); A.sfx('confirm'); }
    // お題クリア：演出が終わってから「できた！」→ 次へ
    if (s.okT > 0 && !G.cine){
      if (s.okT === T.okF){ A.big(s.n === LES.length - 1 ? 'けいこ おわり！' : 'できた！'); A.confetti(F0); A.sfx('chime'); }
      if (--s.okT === 0){ if (s.n === LES.length - 1){ s.all = 1; A.sfx('laugh'); } else { go(s, s.n + 1); A.big('つぎ：' + LES[s.n].name, 'sm'); } }
    }
  }
  window.FIGHT_KEIKO = { vs:'seki', think:think, tick:tick, LES:LES, T:T };
})();
