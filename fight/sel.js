/* 極上ファイター — 選手をえらぶ画面の「もどる」と「CPU のつよさ」（fight/sel.js）
 * もどる：キーの K と同じ（決めた選手を選びなおす／最初の画面へ）。スマホでも戻れるようにボタンで置く
 * CPU のつよさ：ひとりで遊ぶときだけ。よわい・ふつう・つよい（data.js の cpuLv）。↑↓ かタップで変える。この端末に覚える */
(function(){
  var KEY = 'gokujoCpuLv', ORDER = ['easy', 'normal', 'hard'];
  function get(){ try { return localStorage.getItem(KEY); } catch (e){ return null; } }
  function put(v){ try { localStorage.setItem(KEY, v); } catch (e){} }
  var lv = get(); if (ORDER.indexOf(lv) < 0) lv = 'normal';
  window.FIGHT_CPU_LV = lv;

  var sel = document.getElementById('select'); if (!sel) return;
  var css = document.createElement('style');
  css.textContent =
    '#selBack,#selLeave{position:fixed;top:12px;left:12px;z-index:6;font-family:var(--disp);font-size:17px;padding:6px 16px;border:3px solid var(--ink);border-radius:10px;background:var(--paper);box-shadow:3px 3px 0 var(--ink);color:var(--ink);cursor:pointer}' +
    '#selLeave{left:auto;right:12px;font-size:14px;display:none}' +
    '#selLv{position:fixed;top:12px;right:12px;z-index:6;display:none;align-items:center;gap:6px;background:rgba(16,19,28,.62);border:2px solid rgba(255,255,255,.55);border-radius:12px;padding:5px 8px}' +
    '#selLv span{color:#fff;font:800 12px/1 var(--body);margin-right:2px;white-space:nowrap}' +
    '#selLv button{font-family:var(--disp);font-size:15px;padding:4px 10px;border:3px solid var(--ink);border-radius:9px;background:var(--paper);color:var(--ink);cursor:pointer}' +
    '#selLv button.on{background:var(--gold);box-shadow:2px 2px 0 var(--ink);transform:translate(-1px,-1px)}' +
    '@media (max-height:520px){#selBack{top:6px;left:8px;font-size:14px;padding:4px 12px}#selLv{top:6px;right:8px;padding:3px 6px}#selLv button{font-size:13px;padding:3px 8px}#selLv span{display:none}}';
  document.head.appendChild(css);

  function key(code){ window.dispatchEvent(new KeyboardEvent('keydown', { code:code, bubbles:true })); }
  function btn(id, text, fn){ var b = document.createElement('button'); b.type = 'button'; b.id = id; b.textContent = text; b.addEventListener('click', function(e){ e.stopPropagation(); fn(); }); return b; }
  var back = btn('selBack', '← もどる', function(){ key('KeyK'); });
  var leave = btn('selLeave', '部屋を出る', function(){ key('Escape'); });
  var box = document.createElement('div'); box.id = 'selLv';
  var lab = document.createElement('span'); lab.textContent = 'CPU のつよさ（↑↓）'; box.appendChild(lab);
  var names = (window.FIGHT_DATA && window.FIGHT_DATA.cpuLvName) || { easy:'よわい', normal:'ふつう', hard:'つよい' }, bs = {};
  function draw(){ ORDER.forEach(function(k){ bs[k].classList.toggle('on', k === lv); }); }
  function set(v){ if (ORDER.indexOf(v) < 0 || v === lv) return; lv = v; window.FIGHT_CPU_LV = v; put(v); draw(); }
  ORDER.forEach(function(k){ bs[k] = btn('selLv_' + k, names[k], function(){ set(k); }); box.appendChild(bs[k]); });
  sel.appendChild(back); sel.appendChild(leave); sel.appendChild(box); draw();

  function mode(){ return window.__fight && window.__fight.G ? window.__fight.G.mode : ''; }
  function shown(){ return sel.classList.contains('on'); }
  setInterval(function(){ if (!shown()) return; var m = mode(); box.style.display = m === 'cpu' && !window.__fight.G.keiko ? 'flex' : 'none';   /* けいこでは強さを選ばない */ leave.style.display = m === 'net' ? 'block' : 'none'; }, 150);
  // ↑↓（W S）で強さを変える（ひとりで遊ぶときだけ。選手は ← → なのでぶつからない）
  window.addEventListener('keydown', function(e){
    if (!shown() || mode() !== 'cpu' || window.__fight.G.keiko) return;
    var i = ORDER.indexOf(lv);
    if (e.code === 'ArrowUp' || e.code === 'KeyW') set(ORDER[Math.min(ORDER.length - 1, i + 1)]);
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') set(ORDER[Math.max(0, i - 1)]);
  });
})();
