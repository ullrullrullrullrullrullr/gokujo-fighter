/* 極上ファイター — プレイの記録（fight/log.js）
 * 送るのはボタン入力だけ（名前などは送らない）。試合は「種（seed）＋毎フレームの入力」で必ず同じに再現できるので、
 * あとで手元で再生して「状況ごとに人がどう動いたか」を取り出し、CPU を人に近づけるのに使う。
 * 送り先：GitHub 版だけ、Firebase（オンライン対戦と同じデータベースの fightlog/）。Artifact の閲覧者は書き込めないので Artifact 版では記録しない。
 * タイトルの右上の「記録：オン／オフ」で止められる（この端末に覚える）。
 * VER は公開のたびに上げる（技の数値が変わると古い記録は同じ試合にならないので、当時の版で再生する）。 */
(function(){
  var VER = '2026-12-10j';
  var DB = 'https://gokujoslotbattle-default-rtdb.asia-southeast1.firebasedatabase.app';
  var MIN_F = 600, MAX_F = 40000;   // 10 秒未満は送らない／長すぎる記録は打ち切る
  var ls = (function(){ try { return window.localStorage; } catch (e){ return null; } })();
  function get(k){ try { return ls ? ls.getItem(k) : null; } catch (e){ return null; } }
  function put(k, v){ try { if (ls) ls.setItem(k, v); } catch (e){} }
  function uid(){ var v = get('gokujoFightUid'); if (!v){ v = Math.random().toString(36).slice(2, 10); put('gokujoFightUid', v); } return v; }
  var IN_ARTIFACT = !!(window.claude && window.claude.use);   // Artifact の閲覧者は書き込めないので、Artifact 版では記録しない（表示も出さない）
  var L = { on:!IN_ARTIFACT && get('gokujoFightLog') !== 'off', cur:null, ver:VER, sent:0 };

  L.begin = function(m){
    if (L.cur) L.end({ quit:1 });
    if (!L.on) return;
    L.cur = { v:VER, t:Date.now(), u:uid(), mode:m.mode, pick:m.pick, seed:m.seed, f0:m.f0, lv:m.lv || '', r:[], n:0, last:-1 };
  };
  L.frame = function(a, b){   // a：1P、b：2P（ひとりで遊ぶなら 2P は CPU）の入力（8 ビット）
    var c = L.cur; if (!c || c.n >= MAX_F) return;
    var x = (a & 255) | ((b & 255) << 8);
    if (x === c.last) c.r[c.r.length - 1]++; else { c.r.push(x, 1); c.last = x; }
    c.n++;
  };
  L.end = function(res){
    var c = L.cur; L.cur = null;
    if (!c || c.n < MIN_F) return;
    delete c.last; c.res = res || {}; send(c);
  };
  function send(c){
    L.sent++;
    if (IN_ARTIFACT) return;
    if (!/^https?:/.test(location.protocol) || /localhost|127\.0\.0\.1/.test(location.host)) return;   // 手元の確認では送らない
    try { fetch(DB + '/fightlog/' + VER.replace(/[.#$\[\]\/]/g, '_') + '.json', { method:'POST', body:JSON.stringify(c), keepalive:c.r.length < 30000 }).catch(function(){}); } catch (e){}
  }
  // タイトルの右上に、記録していることと止め方を出す
  function badge(){
    var t = document.getElementById('title'); if (!t || IN_ARTIFACT || document.getElementById('logSw')) return;
    var b = document.createElement('button'); b.id = 'logSw'; b.type = 'button';
    b.style.cssText = 'position:fixed;top:10px;right:12px;z-index:5;font:700 12px/1.35 var(--body,system-ui);color:#fff;background:rgba(16,19,28,.62);border:2px solid rgba(255,255,255,.55);border-radius:10px;padding:5px 10px;cursor:pointer;text-align:left;max-width:min(300px,46vw)';
    var draw = function(){ b.textContent = ''; var s = document.createElement('span'); s.textContent = 'プレイの記録：' + (L.on ? 'オン' : 'オフ'); s.style.cssText = 'color:' + (L.on ? '#ffcf3a' : '#9aa3b5') + ';display:block'; var m = document.createElement('small'); m.textContent = 'ボタン操作だけを送って、CPU を人に近づけるのに使います（押すと切りかえ）'; m.style.cssText = 'font-weight:600;opacity:.85'; b.appendChild(s); b.appendChild(m); };
    b.addEventListener('click', function(e){ e.stopPropagation(); L.on = !L.on; put('gokujoFightLog', L.on ? 'on' : 'off'); if (!L.on) L.cur = null; draw(); });
    b.addEventListener('pointerdown', function(e){ e.stopPropagation(); });
    draw(); t.appendChild(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', badge); else badge();
  window.FIGHT_LOG = L;
})();
