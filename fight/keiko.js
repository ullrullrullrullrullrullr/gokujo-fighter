/* 極上ファイター — けいこ（fight/keiko.js）
 * クエストを一覧から1つ選ぶ → 「これは何か」の説明とお手本 → 自分でやる → できたらハンコ。
 * 形は「ひとりで遊ぶ」のまま。相手（せき）が決まった動きをくり返す。体力もハリセンも減らない。記録は取らない。
 * main.js から呼ばれるのは think（相手の入力）・tick（毎フレームの世話と合否）・demo（お手本のあいだの自分側の入力）。
 * 調整値は T・Q（クエスト）・HAME_OF（選手ごとのハメの入口）。 */
(function(){
  var T = { gap:110, gapHame:80, far:1.75, tooNear:.8, hpFloor:600, okF:70, chainF:170, openF:100, openGap:120, gaugeBoost:5, demoMax:900, demoEnd:50 };
  var VS = 'seki', KEY = 'gokujoKeiko';
  var TOUCH = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  var kb = function(k, t){ return TOUCH ? '<kbd>' + t + '</kbd>' : '<kbd>' + k + '</kbd>'; };
  var B = { a:kb('J', '弱'), b:kb('K', '強'), c:kb('L', '必殺'), t:kb('Space', 'ツッコミ'), s3:TOUCH ? '<kbd>超</kbd>' : '<kbd>J</kbd>＋<kbd>K</kbd>', back:'相手と反対の方向' };
  /* 選手ごとの「ハメの入口」：k＝動けなくする技、far＝離れて出す、t＝「ハメ続ける」で縛る長さ（F）。数値はヘッドレスで測った長さの 7〜8 割 */
  var HAME_OF = {
    kirari:{ k:'spB', t:90 }, tanakappa:{ k:'spB', t:75 }, kunchi:{ k:'spB', t:60 }, naa:{ k:'spA', t:90 }, marokichi:{ k:'spA', t:45 },
    hihei:{ k:'spA', t:30 }, pekochi:{ k:'spA', far:1, t:22 }, shiwasu:{ k:'spC', far:1, t:150 }, seki:{ k:'spB', far:1, t:45 }, mahoro:{ k:'spA', far:1, t:75 }
  };
  var IN = { spA:'必殺', spC:'前＋必殺', spB:'↑＋必殺', spD:'↓＋必殺' };
  var Q = [
    { id:'hit', ch:'きほん', name:'弱と強を当てる', need:5, dummy:'still',
      what:'弱は速くて軽い攻撃。強は遅いけれど重い攻撃。', when:'近づいたら、まず弱。', how:B.a + ' と ' + B.b, goal:'弱を3回、強を2回当てる' },
    { id:'guard', name:'ガードする', need:4, dummy:'atk',
      what:B.back + 'を押している間、相手の攻撃を防ぐ。', when:'相手が殴ってきたら。「！」が出る大技は、ガードよりツッコミが得。', how:'うしろを押しっぱなし', goal:'4回ガードする' },
    { id:'duck', name:'しゃがんでよける', need:4, dummy:'card', vs:'tanakappa',
      what:'高いところを飛ぶ飛び道具（たなかっぱの名刺など）は、しゃがむと頭の上を通り抜ける。', when:'名刺を連打されたら。しゃがんだまま近づいて、しゃがみ弱・しゃがみ強で返す。', how:'↓ を押しっぱなし', goal:'名刺を4枚よける' },
    { id:'cancel', name:'弱から必殺へつなぐ', need:2, dummy:'still', gauge:'full',   /* そのままの必殺がゲージ技の選手もいるので、満タンにしておく */
      what:'弱や強が当たった瞬間に必殺を押すと、すきまなく次の技が出る。', when:'弱が当たったら、すぐ必殺。これがコンボの基本。', how:B.a + ' が当たったら、すぐ ' + B.c, goal:'2回つなぐ' },
    { id:'sp4', ch:'必殺技', name:'必殺技を4つ出す', need:4, dummy:'far', gauge:'full',
      what:'必殺は、方向を押しながら押すと別の技になる。そのまま・前・↑・↓ の4つ。', when:'技の中身は、試合中に一時停止して「技をみる」で確かめられる。', how:B.c + '（そのまま／前／↑／↓ を押しながら）', goal:'4つとも1回ずつ出す' },
    { id:'gauge', name:'ゲージ技を出す', need:1, dummy:'still', gauge:'zero',
      what:'攻撃を当てたり受けたりすると、体力バーの下のハンコ（ゲージ）が溜まる。強い必殺はハンコを使う。足りないと「却下」。', when:'ハンコ1つで出せる技は、状況を変える一手。', how:'殴ってハンコを1つ溜める → ゲージ 1本の技', goal:'ハンコを1つ溜めて、ゲージ 1本の技を出す（けいこ中は早く溜まる）' },
    { id:'hame1', ch:'ハメる', name:'ハメ技を当てる', need:1, dummy:'still', gauge:'full',
      what:'ハメ＝相手を動けなくして、一方的に殴ること。まずは「動けなくする技」を当てる。', when:'どの選手にも、相手をしばらく動けなくする技がある。', how:'', goal:'動けなくする技を1回当てる' },
    { id:'hame2', name:'ハメ続ける', need:1, dummy:'still', gauge:'full',
      what:'動けなくした相手が動けるようになる前に、次の攻撃を当て続ける。これがハメ。', when:'動けなくする技 → 近づいて弱・強 → 必殺。切らさないのがコツ。', how:'', goal:'' },
    { id:'tsuk', ch:'ツッコミ', name:'ボケにツッコむ', need:2, dummy:'erachi',
      what:'頭に「！」が出る大技（ボケ）は、出る前にツッコむと相手がずっこけて大きな隙ができる。', when:'「！」が見えたら。空振りすると自分が隙だらけなので、見てから押す。', how:'「！」が出たら ' + B.t, goal:'2回ずっこけさせる' },
    { id:'reflect', name:'飛び道具を打ち返す', need:2, dummy:'proj',
      what:'飛んでくる物にツッコミを合わせると、相手へ打ち返せる。', when:'飛び道具が体に届く直前。', how:'当たる直前に ' + B.t, goal:'2回打ち返す' },
    { id:'out', ch:'ハメから逃げる', name:'ハメ抜け', need:2, dummy:'erachi',
      what:'ハメられて動けない最中でも、ツッコミを押せば抜けられる。ハリセンを1枚使う（1ラウンド3枚）。', when:'ハメが長引きそうなとき。いつ押しても抜けられる。', how:'わざと食らって、動けない間に ' + B.t, goal:'2回抜ける' },
    { id:'back', name:'ハメ返し', need:3, dummy:'erachi',
      what:'ハメ抜けを、ハリセンが光っている瞬間に押すと「ハメ返し」になる。受けたダメージの2倍（最大400）を返し、相手を長くずっこけさせる。', when:'ハメられたら、あわてず「せーの → 今！」の合図を待つ。', how:'食らったら「せーの → 今！」で ' + B.t, goal:'3回ハメ返す' },
    { id:'sp3', ch:'決め技', name:'3本技', need:1, dummy:'open', gauge:'full',
      what:'ハンコが3つ揃うと出せる、演出つきの決め技。400 ダメージ。出るのが遅いので、相手の隙に当てる。', when:'相手がずっこけているとき。外すとハンコが全部なくなる。', how:'相手がずっこけたら ' + B.s3, goal:'1回当てる' },
    { id:'chain', name:'逆転（ハメ返し → 3本技）', need:1, dummy:'erachi', gauge:'full',
      what:'ハメ返しでずっこけた相手には、3本技が確実に入る。ハメられた側の逆転の形。', when:'ハメられている間にハンコは溜まる。3つ揃っていたら狙う。', how:'「今！」で ' + B.t + ' → すぐ ' + B.s3, goal:'続けて1回決める' }
  ];
  function FT(){ return window.__fight; }
  function S(){ var f = FT(); return f && f.G ? f.G.keiko : null; }
  function EV(k){ return (window.__ev && window.__ev[k]) || 0; }
  function cleared(){ try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e){ return {}; } }
  function markClear(id){ try { var c = cleared(); c[id] = 1; localStorage.setItem(KEY, JSON.stringify(c)); } catch (e){} }
  function mvName(F, k){ var rows = (FT().D.cmds && FT().D.cmds[F.id]) || [], r = rows.filter(function(x){ return x[0] === k; })[0]; return r ? r[1] : (F.def.moves[k] && F.def.moves[k].name) || k; }
  function hameOf(F){ return HAME_OF[F.id] || { k:'spA', t:40 }; }
  function howOf(q, F){ var h = hameOf(F); return q.id === 'cancel' && F.def.moves.a5.proj ? 'しゃがみ弱（↓＋' + B.a + '）が当たったら、すぐ ' + B.c : q.id === 'hame1' ? '「' + mvName(F, h.k) + '」（' + IN[h.k] + '）を当てる' : q.id === 'hame2' ? '「' + mvName(F, h.k) + '」→ 近づいて ' + B.a + ' ' + B.b + ' → ' + B.c : q.how; }
  function goalOf(q, F){ return q.id === 'hame2' ? '相手を ' + (hameOf(F).t/60).toFixed(1) + ' 秒、動けなくし続ける' : q.goal; }

  // ---- 見た目：一覧・説明のパネルと、練習中の1行 ----
  var css = document.createElement('style');
  css.textContent =
    '#kkPanel{position:fixed;inset:0;z-index:9;display:none;align-items:center;justify-content:center;background:rgba(16,19,28,.55)}' +
    '#kkPanel .box{background:var(--paper);border:4px solid var(--ink);border-radius:16px;box-shadow:6px 6px 0 var(--ink);width:min(760px,94vw);max-height:92vh;overflow:auto;padding:14px 18px;color:var(--ink);font:500 15px/1.5 var(--body)}' +
    '#kkPanel h3{font-family:var(--disp);font-size:22px;margin:0 0 6px}' +
    '#kkPanel .ch{font:900 13px/1 var(--body);color:#5b6477;margin:10px 0 4px}' +
    '#kkPanel .qs{display:grid;grid-template-columns:1fr 1fr;gap:6px}' +
    '#kkPanel button{font:800 15px/1.25 var(--body);text-align:left;padding:7px 10px;border:3px solid var(--ink);border-radius:10px;background:#fff;color:var(--ink);cursor:pointer}' +
    '#kkPanel button.sel{background:var(--gold);box-shadow:3px 3px 0 var(--ink);transform:translate(-1px,-1px)}' +
    '#kkPanel button .st{float:right;font:900 12px/18px var(--body);width:20px;height:20px;text-align:center;border-radius:50%;border:2px solid #d8382c;color:#d8382c;transform:rotate(-9deg);visibility:hidden}' +
    '#kkPanel button.done .st{visibility:visible}' +
    '#kkPanel .row{display:grid;grid-template-columns:74px 1fr;gap:8px;padding:6px 0;border-bottom:2px dotted #d9d2c0;align-items:start}' +
    '#kkPanel .row b{font:900 13px/1.6 var(--body);background:var(--ink);color:#fff;border-radius:6px;text-align:center}' +
    '#kkPanel kbd{font:800 13px/1 var(--body);background:var(--gold);border:2px solid var(--ink);border-radius:5px;padding:1px 6px;white-space:nowrap}' +
    '#kkPanel .acts{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap} #kkPanel .acts button{text-align:center;flex:1;min-width:120px}' +
    '#kkPanel .kkh{font-size:12px;color:#5b6477;margin-top:8px}' +
    '#keiko{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:6;display:none;align-items:center;gap:8px;max-width:96vw;background:rgba(16,19,28,.72);border:2px solid rgba(255,255,255,.6);border-radius:14px;padding:6px 10px;color:#fff;font:800 15px/1.25 var(--body)}' +
    '#keiko .no{font-weight:900;font-size:13px;background:var(--gold);color:var(--ink);border-radius:8px;padding:3px 8px;white-space:nowrap}' +
    '#keiko .how kbd{font:800 13px/1 var(--body);background:var(--gold);color:var(--ink);border-radius:5px;padding:1px 5px}' +
    '#keiko .left{font-weight:900;font-size:16px;color:var(--gold);white-space:nowrap}' +
    '#keiko button{font:900 14px/1.2 var(--body);padding:3px 10px;border:2px solid var(--ink);border-radius:8px;background:var(--paper);color:var(--ink);cursor:pointer;white-space:nowrap}' +
    '#keiko.ok{border-color:var(--gold);box-shadow:0 0 0 3px var(--gold)} #keiko.demo{border-color:#6fd3ff;box-shadow:0 0 0 3px #6fd3ff}' +
    '@media (max-height:520px){#keiko{bottom:4px;left:44%;max-width:50vw;font-size:13px;padding:4px 7px;gap:5px}#keiko .left{font-size:13px}#keiko button{font-size:13px;padding:2px 7px}' +
    '#kkPanel .box{padding:8px 12px;font-size:13px}#kkPanel h3{font-size:17px;margin-bottom:2px}#kkPanel .qs{grid-template-columns:1fr 1fr 1fr;gap:4px}#kkPanel button{font-size:13px;padding:3px 7px;border-width:2px}#kkPanel .ch{font-size:13px;margin:4px 0 2px}#kkPanel .acts{margin-top:6px}#kkPanel .kkh{display:none}#kkPanel .row{padding:3px 0}}';
  document.head.appendChild(css);
  var bar = document.createElement('div'); bar.id = 'keiko';
  bar.innerHTML = '<span class="no"></span><span class="how"></span><span class="left"></span><button data-k="list">一覧</button><button data-k="quit">やめる</button>';
  document.body.appendChild(bar);
  var panel = document.createElement('div'); panel.id = 'kkPanel'; panel.innerHTML = '<div class="box"></div>'; document.body.appendChild(panel);
  var box = panel.firstChild, elNo = bar.querySelector('.no'), elHow = bar.querySelector('.how'), elLeft = bar.querySelector('.left'), shown = '';

  function pause(on){ FT().G.paused = !!on; }
  function quit(){ closePanel(); pause(false); FT().K.toTitle(); }
  function closePanel(){ panel.style.display = 'none'; }
  function openList(s){
    s.view = 'list'; s.demo = 0; pause(true); bar.classList.remove('ok', 'demo');
    var c = cleared(), h = '<h3>けいこ　<small style="font:800 13px var(--body);color:#5b6477">クエストを1つ選ぶ（' + Q.filter(function(q){ return c[q.id]; }).length + '/' + Q.length + ' クリア）</small></h3>', open = false;
    Q.forEach(function(q, i){ if (q.ch){ if (open) h += '</div>'; h += '<div class="ch">' + q.ch + '</div><div class="qs">'; open = true; }
      h += '<button data-q="' + i + '" class="' + (c[q.id] ? 'done ' : '') + (i === s.n ? 'sel' : '') + '">' + (i + 1) + '　' + q.name + '<span class="st">印</span></button>'; });
    h += '</div><div class="acts"><button data-k="quit">タイトルへもどる</button></div><div class="kkh">' + (TOUCH ? 'タップで選ぶ' : '↑↓←→ で選ぶ　J / Enter で決定　K / Esc でタイトルへ') + '</div>';
    box.innerHTML = h; panel.style.display = 'flex'; var b = box.querySelector('.sel'); if (b && b.scrollIntoView) b.scrollIntoView({ block:'nearest' });
  }
  function openCard(s){
    s.view = 'card'; s.demo = 0; s.cs = s.cs == null ? 1 : s.cs; pause(true); bar.classList.remove('ok', 'demo');
    var q = Q[s.n], F = FT().fighters[0];
    box.innerHTML = '<h3>' + (s.n + 1) + '　' + q.name + '</h3>' +
      '<div class="row"><b>なに？</b><span>' + q.what + '</span></div>' +
      '<div class="row"><b>いつ？</b><span>' + q.when + '</span></div>' +
      '<div class="row"><b>やり方</b><span>' + howOf(q, F) + '</span></div>' +
      '<div class="row"><b>クリア</b><span>' + goalOf(q, F) + '</span></div>' +
      '<div class="acts"><button data-k="demo"' + (s.cs === 0 ? ' class="sel"' : '') + '>お手本を見る</button><button data-k="go"' + (s.cs === 1 ? ' class="sel"' : '') + '>やってみる</button><button data-k="list"' + (s.cs === 2 ? ' class="sel"' : '') + '>一覧へ</button></div>' +
      '<div class="kkh">' + (TOUCH ? '' : '← → で選ぶ　J / Enter で決定　K / Esc で一覧へ') + '</div>';
    panel.style.display = 'flex';
  }
  function begin(s, demo){
    var f = FT(), G = f.G, A = f.K, q = Q[s.n], want = q.vs || VS;
    if (f.fighters[1].id !== want){   // このクエストの相手役に入れ替える（読み込みがまだなら待つ）
      var swap = function(){ if (S() !== s) return; f.start('cpu', G.pick[0], want); G.keiko = s; begin(s, demo); };
      if (A.ready(want)) return swap(); box.innerHTML = '<h3>相手を呼んでいます…</h3>'; A.load(want).then(swap); return; }
    closePanel(); pause(false);
    A.startRound(); G.phase = 'fight'; A.big('');
    var F0 = f.fighters[0];
    s.view = demo ? 'demo' : 'play'; s.demo = demo ? 1 : 0; s.got = 0; s.cd = 50; s.okT = 0; s.hbF = -9999; s.open = 0; s.dt = 0; s.de = 0; s.bcd = 20;
    s.w = 0; s.st = 0; s.cnt = {}; s.sp = {}; s.pid = null; s.patk = 0; s.gPrev = 0; s.stF = -9999; s.stId = null; s.hmOk = 0; s.sub = '';
    s.e = { parryBoke:EV('parryBoke'), hameOut:EV('hameOut'), hameBack:EV('hameBack'), sp3hit:EV('sp3hit'), block:EV('block'), hit:EV('hit') };
    F0.gauge = q.gauge === 'full' ? 300 : 0; bar.classList.toggle('demo', !!demo); shown = '';
  }
  function act(k){ var s = S(); if (!s) return;
    if (k === 'quit') return quit();
    if (k === 'list') return openList(s);
    if (k === 'demo') return begin(s, 1);
    if (k === 'go') return begin(s, 0); }
  panel.addEventListener('click', function(e){ var t = e.target.closest ? e.target.closest('button') : null; if (!t) return; e.stopPropagation(); var s = S(); if (!s) return;
    if (t.dataset.q != null){ s.n = +t.dataset.q; s.cs = 1; openCard(s); return; } act(t.dataset.k); });
  bar.addEventListener('click', function(e){ var k = e.target && e.target.dataset ? e.target.dataset.k : ''; if (!k) return; e.stopPropagation(); act(k); });
  // パネルが出ている間のキー：本体へ渡さず、ここで受ける
  window.addEventListener('keydown', function(e){
    var s = S(); if (!s || panel.style.display !== 'flex') return;
    e.stopImmediatePropagation(); e.preventDefault(); var c = e.code;
    var ok = c === 'KeyJ' || c === 'Enter' || c === 'Space', no = c === 'KeyK' || c === 'Escape';
    var dx = c === 'ArrowRight' || c === 'KeyD' ? 1 : c === 'ArrowLeft' || c === 'KeyA' ? -1 : 0, dy = c === 'ArrowDown' || c === 'KeyS' ? 1 : c === 'ArrowUp' || c === 'KeyW' ? -1 : 0;
    if (s.view === 'list'){
      if (dx || dy){ s.n = (s.n + dx + dy*2 + Q.length) % Q.length; openList(s); }
      else if (ok){ s.cs = 1; openCard(s); } else if (no) quit();
    } else if (s.view === 'card'){
      if (dx){ s.cs = (s.cs + dx + 3) % 3; openCard(s); } else if (ok) act(['demo', 'go', 'list'][s.cs]); else if (no) openList(s);
    }
  }, true);
  function draw(s){
    var q = Q[s.n], F = FT().fighters[0], txt = s.view + s.n + ':' + s.got + ':' + (s.sub || '');
    if (txt === shown) return; shown = txt;
    elNo.textContent = (s.demo ? 'お手本（見るだけ）' : (s.n + 1) + ' ' + q.name); elHow.innerHTML = howOf(q, F);
    elLeft.textContent = s.demo ? '' : (s.sub || 'あと ' + Math.max(0, q.need - s.got));
  }
  setInterval(function(){ var s = S(), hud = document.getElementById('hud'), on = !!(s && s.view && hud && hud.classList.contains('on') && (s.view === 'play' || s.view === 'demo'));
    bar.style.display = on ? 'flex' : 'none'; if (on && FT().fighters.length) draw(s); else shown = '';
    if (!s && panel.style.display === 'flex') closePanel(); }, 150);

  // ---- 相手の動き ----
  function think(F, O){
    var s = S(), out = { u:0, d:0, l:0, r:0, a:0, b:0, c:0, t:0 }, A = FT().K, G = FT().G;
    if (!s || s.got == null || G.phase !== 'fight' || !(s.view === 'play' || s.view === 'demo')) return out;
    if (s.de > 0) return out;   // お手本が成功したら、相手は手を止める
    var q = Q[s.n], dist = Math.abs(O.x - F.x), fwd = O.x > F.x ? 'r' : 'l', back = fwd === 'r' ? 'l' : 'r';
    if (!A.actionable(F)) return out;
    if (q.dummy === 'card'){ if (dist < 2.0) out[back] = 1; else if (dist > 3.2) out[fwd] = 1; else if (s.cd <= 0 && !s.okT){ out.a = 1; s.cd = 50; } return out; }   // 名刺を投げ続ける
    if (q.dummy === 'far' || q.dummy === 'proj'){ if (dist < 2.7) out[back] = 1; else if (dist > 3.5) out[fwd] = 1; if (q.dummy === 'far' || out[back] || out[fwd]) return out; }
    else if (q.dummy === 'atk'){ if (dist > .95){ out[fwd] = 1; return out; } }
    else { if (dist > (q.dummy === 'still' ? 2.6 : T.far)){ out[fwd] = 1; return out; } if (dist < T.tooNear && q.dummy === 'erachi'){ out[back] = 1; return out; } }   // still：ほぼ動かない（離れて出す技の練習のじゃまをしない）
    if (q.dummy === 'still' || q.dummy === 'open') return out;
    if (s.cd > 0 || s.okT > 0) return out;
    if (q.dummy === 'atk'){ out[(s.cd2 = !s.cd2) ? 'b' : 'a'] = 1; s.cd = 55; return out; }
    if (!A.actionable(O) || G.cine) return out;           // けいこする人が動けるときだけ出す
    if (q.dummy === 'proj'){ out.c = 1; s.cd = 130; return out; }                                   // しらんけど（だれかの飛び道具）
    out.c = 1; out.u = 1; s.cd = q.id === 'tsuk' ? T.gap : T.gapHame;                              // えらちぃ（照れて動けない 60F。ガードできない）
    return out;
  }

  // ---- お手本：自分側を決まった入力で動かす ----
  function demo(F, O){
    var s = S(); if (!s || !(s.demo || s.auto)) return null;   /* auto：確認用（練習の側も自動で動かす） */
    var f = FT(), A = f.K, G = f.G, q = Q[s.n], out = { u:0, d:0, l:0, r:0, a:0, b:0, c:0, t:0 };
    if (G.phase !== 'fight' || G.cine) return out;
    if (s.de > 0){ if (q.id === 'duck') out.d = 1; else if (q.id === 'guard') out[O.x > F.x ? 'l' : 'r'] = 1; return out; }   // 成功のあとの余韻：よけ・ガードは続ける（立ち上がって食らうと失敗に見える）
    var dist = Math.abs(O.x - F.x), fwd = O.x > F.x ? 'r' : 'l', bk = fwd === 'r' ? 'l' : 'r', act = A.actionable(F), ev2 = G.frame % 2 === 0;
    var tap = function(k, cool){ if (s.bcd > 0) return false; out[k] = 1; s.bcd = cool; return true; };
    var dirOf = function(k){ if (k === 'spC') out[fwd] = 1; else if (k === 'spB') out.u = 1; else if (k === 'spD') out.d = 1; };
    if (s.bcd > 0) s.bcd--;
    var id = q.id;
    if (id === 'hit'){ if (act && dist > .94) out[fwd] = 1; else if (act) tap(s.w < 3 ? 'a' : 'b', 22); }
    else if (id === 'guard'){ if (dist < 1.5) out[bk] = 1; }
    else if (id === 'duck'){ out.d = 1; }
    else if (id === 'cancel'){ var low = !!F.def.moves.a5.proj;   // 弱が飛び道具の選手（たなかっぱ）は、しゃがみ弱からつなぐ
      if (act && dist > .94) out[fwd] = 1; else if (act){ if (low) out.d = 1; tap('a', 30); } else if (F.st === 'atk' && F.hitAny && F.mv.cancel && ev2) out.c = 1; }   /* しゃがみ弱は、↓ を押したまま弱 */
    else if (id === 'sp4'){ var left = ['spA', 'spC', 'spB', 'spD'].filter(function(k){ return !s.sp[k]; }); if (act && left.length && tap('c', 70)) dirOf(left[0]); }
    else if (id === 'gauge'){ if (F.gauge < 100){ if (act && dist > .94) out[fwd] = 1; else if (act) tap(G.frame % 60 < 30 ? 'a' : 'b', 22); }
      else if (act){ var k1 = ['spA', 'spC', 'spB', 'spD'].filter(function(k){ return (F.def.moves[k].cost | 0) === 1; })[0]; if (k1 && tap('c', 80)) dirOf(k1); } }
    else if (id === 'hame1' || id === 'hame2'){ var h = hameOf(F), want = h.far ? 2.2 : .9, hm = A.hamed(O) || (G.ts && G.ts.o === F);
      if (act){ if (hm){ if (dist > .94) out[fwd] = 1; else if (ev2) out[G.frame % 12 < 8 ? 'a' : 'b'] = 1; }
        else if (dist > want + .15) out[fwd] = 1; else if (dist < want - .25) out[bk] = 1; else if (tap('c', 44)) dirOf(h.k); }
      else if (F.st === 'atk' && F.hitAny && F.mv && F.mv.cancel && ev2) out.c = 1; }
    else if (id === 'tsuk'){ if (O.st === 'atk' && O.mf >= 3 && O.mf < 10) tap('t', 30); }
    else if (id === 'reflect'){ var pr = A.projs().filter(function(p){ return p.owner !== F && Math.abs(p.x - F.x) < 1.25 && Math.sign(F.x - p.x) === Math.sign(p.vx); })[0]; if (pr) tap('t', 40); }
    else if (id === 'out'){ if (A.hamed(F) && F.hameT > 10 && !A.hameGlow(F)) tap('t', 30); }
    else if (id === 'back' || id === 'chain' || id === 'sp3'){
      if (id !== 'sp3' && A.hamed(F) && A.hameGlow(F)) tap('t', 8);
      else if (id !== 'back' && O.st === 'zukko' && act && tap('a', 30)) out.b = 1; }
    return out;
  }

  // ---- 毎フレームの世話と合否 ----
  function tick(F0, F1){
    var s = S(), f = FT(), G = f.G, A = f.K, D = f.D, CM = D.common, max = (CM.gauge && CM.gauge.max) || 300;
    if (!s) return;
    if (!s.view){ s.n = s.n || 0; if (s.card){ s.card = 0; s.cs = 1; openCard(s); } else openList(s); return; }   // card：結果の画面から来たときは、そのクエストの説明を開く             // 最初：一覧を出して止める
    if (s.view !== 'play' && s.view !== 'demo') return;
    if (G.phase === 'ko' && G.phaseF > 40){ A.startRound(); G.phase = 'fight'; A.big(''); return; }   // 念のため：倒れてもすぐ仕切り直す
    if (G.phase !== 'fight') return;
    var q = Q[s.n], id = q.id;
    G.timer = CM.roundSec*60;
    [F0, F1].forEach(function(F){ if (F.hp < T.hpFloor){ F.hp = CM.hp; F.trail = CM.hp; } });
    F0.harisenN = A.HAME.per; F1.gauge = 0; F1.harisenN = 0;
    if (q.gauge === 'full' && !G.cine && F0.st !== 'atk') F0.gauge = max;
    if (q.gauge === 'zero'){ var dg = F0.gauge - s.gPrev; if (dg > 0) F0.gauge = Math.min(max, F0.gauge + dg*(T.gaugeBoost - 1)); s.gPrev = F0.gauge; }   // けいこ中は早く溜まる
    if (s.cd > 0 && !G.stop && !G.cine) s.cd--;
    if (id === 'sp3' && !G.cine && !s.okT){   // 3本技：相手がわざと隙を見せる
      if (s.open > 0) s.open--;
      else if (A.actionable(F1) && A.actionable(F0) && Math.abs(F0.x - F1.x) < T.far + .1){ F1.st = 'zukko'; F1.sf = 0; F1.mv = null; F1.stun = T.openF; F1.vx = 0; A.popAt(F1, 'すきあり', 'mid', 1.5, 50); A.sfx('slip'); s.open = T.openF + T.openGap; }
    }
    // 合否
    var e = s.e, d = function(k){ var n = EV(k) - e[k]; e[k] = EV(k); return n; };
    var pb = d('parryBoke'), ho = d('hameOut'), hb = d('hameBack'), s3 = d('sp3hit'), bl = d('block'), ht = d('hit'), ok = 0, isN = function(k){ return /^(a5|a2|b5|b2|ja|jb)$/.test(k || ''); }, isS = function(k){ return /^sp[A-D]$/.test(k || ''); };
    if (hb > 0) s.hbF = G.frame;
    var atk = F0.st === 'atk' && F0.mv, key = F0.mvKey, mid = F0.mvId, fresh = atk && mid !== s.pid;
    if (id === 'tsuk') ok = pb; else if (id === 'out') ok = ho + hb; else if (id === 'back') ok = hb; else if (id === 'sp3') ok = s3; else if (id === 'guard') ok = bl;
    else if (id === 'chain') ok = s3 > 0 && G.frame - s.hbF < T.chainF ? 1 : 0;
    if (fresh){ s.lk = key; s.lid = mid; }   // 最後に出した技（名刺のように、手を離れてから当たる弱もある）
    if (id === 'hit'){ if (ht > 0 && isN(s.lk) && !s.cnt[s.lid]){ s.cnt[s.lid] = 1; var wk = s.lk.charAt(0) === 'a' || s.lk === 'ja'; if (wk && s.w < 3){ s.w++; ok = 1; } else if (!wk && s.st < 2){ s.st++; ok = 1; } } s.sub = '弱 あと' + (3 - s.w) + '／強 あと' + (2 - s.st); }
    else if (id === 'cancel'){ if (fresh && s.patk && s.phit && isN(s.pk) && isS(key)) ok = 1; }   // 動けるようになる前に必殺が出た＝つながった
    else if (id === 'sp4'){ if (fresh && isS(key) && !s.sp[key]){ s.sp[key] = 1; ok = 1; } s.sub = 'のこり：' + (['spA', 'spC', 'spB', 'spD'].filter(function(k){ return !s.sp[k]; }).map(function(k){ return IN[k]; }).join('・') || 'なし'); }
    else if (id === 'gauge'){ if (fresh && isS(key) && (F0.def.moves[key].cost | 0) >= 1) ok = 1; s.sub = F0.gauge >= 100 ? 'ゲージ 1本の技を出す' : 'ハンコ ' + Math.floor(F0.gauge) + '/100'; }
    else if (id === 'hame1'){ var h1 = hameOf(F0); if (fresh && key === h1.k){ s.stF = G.frame; s.stId = mid; }
      if (s.stId != null && G.frame - s.stF < 170 && F1.hameT >= 12 && !s.cnt[s.stId]){ s.cnt[s.stId] = 1; ok = 1; } }
    else if (id === 'hame2'){ var tt = hameOf(F0).t; if (F1.hameT >= tt && !s.hmOk){ s.hmOk = 1; ok = 1; } if (F1.hameT < 3) s.hmOk = 0; s.sub = 'しばり ' + (Math.min(tt, F1.hameT)/60).toFixed(1) + '/' + (tt/60).toFixed(1) + ' 秒'; }
    else if (id === 'duck'){ A.projs().forEach(function(p){ if (p.owner === F1 && !p._kk && Math.abs(p.x - F0.x) < .3 && A.crouching(F0)){ p._kk = 1; ok++; } }); }
    else if (id === 'reflect'){ A.projs().forEach(function(p){ if (p.reflected && p.owner === F0 && !p._kk){ p._kk = 1; ok++; } }); }
    if (atk){ s.pid = mid; s.pk = key; s.phit = F0.hitAny; s.patk = 1; } else if (A.actionable(F0)) s.patk = 0;
    // お手本：1回成功するか、時間切れで説明へ戻る
    if (s.demo){ s.dt++; if (!s.de && (ok > 0 || s.dt > T.demoMax)){ s.de = T.demoEnd; if (ok > 0) A.big('こう！', 'sm'); }
      if (s.de > 0 && !G.cine && --s.de === 0){ s.cs = 1; openCard(s); } return; }
    if (id === 'back' && ho > 0) A.popAt(F0, 'おしい！ 光ってから', 'mid', 1.6, 60);
    if (id === 'chain' && s3 > 0 && !ok) A.popAt(F0, 'ハメ返しから続けて', 'mid', 1.6, 70);
    if (ok > 0 && !s.okT){ s.got += ok; if (s.got >= q.need){ s.okT = T.okF; bar.classList.add('ok'); } else A.big('できた！ ' + s.got + '/' + q.need, 'sm'); A.sfx('confirm'); }
    if (s.okT > 0 && !G.cine){   // クリア：演出が終わってから「クリア！」→ ハンコを付けて一覧へ
      if (s.okT === T.okF){ A.big('クリア！'); A.confetti(F0); A.sfx('chime'); markClear(id); }
      if (--s.okT === 0){ var all = Q.every(function(x){ return cleared()[x.id]; }); if (s.n < Q.length - 1) s.n++; openList(s); if (all && !s.allSaid){ s.allSaid = 1; A.sfx('laugh'); } }
    }
  }
  window.FIGHT_KEIKO = { vs:VS, think:think, tick:tick, demo:demo, Q:Q, T:T, HAME_OF:HAME_OF };
})();
