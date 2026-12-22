/* 極上ファイター — お知らせ（fight/news.js）
 * タイトルの左上のボタン（キーは N）で開く。新しい順。まだ読んでいないお知らせがあるとボタンに赤い印。
 * 書き足すときは NEWS の先頭に { id, date, title, body:[…] } を足す（id は重ならなければ何でもよい）。 */
(function(){
  var NEWS = [
    { id:'1223a', date:'12月23日', title:'社員証の写真、4人だけ撮りなおし',
      body:[
        '【ひへい・くんち】横を向くと前髪と帽子で目が隠れていたので、見えるようにしました。くんちのめがねのつるも、目にかからない位置へ。',
        '【まろきち】巻き毛がさらにもこもこになりました。',
        '【せき】ひじを曲げたときに出ていた黒い点を消しました。',
        '技と強さは変わっていません。'
      ] },
    { id:'1222b', date:'12月22日 夜', title:'社員証の写真、全員撮りなおしました（大型）',
      body:[
        '【7人のモデルを一から作りなおし】キラリ・なー・しわす・せき・くんち・まろきち・ひへい。顔、髪、服、小物まで全部です。技と強さは変わっていません。',
        '【全員、横顔に自信がつきました】鼻先からあごまでの線を、猫を手本に引きなおしました。格闘ゲームは横顔の時間がいちばん長いので、大事なところです。',
        '【ぺこち】午前中に撮ったばかりですが、横顔だけ撮りなおしました。本人は (°д° )!! と言っています。',
        '【なー】ときどきウインクします。',
        '【最初の読み込み】絵が細かくなったぶん、初回だけ少し長くかかります。お茶でも飲んでお待ちください。'
      ] },
    { id:'1222a', date:'12月22日', title:'ぺこち、社員証の写真を撮りなおす',
      body:[
        '【ぺこち】モデルを一から作りなおしました。顔、目、前髪、後ろ髪、ツノ、ヘッドホン、羽、服まで全部です。強さと技は変わっていません。変わったのは、かわいさだけです。',
        '【下から見ても大丈夫になりました】ふわふわ浮く人なので、下から見られることが多いのです。あごの裏まで作ってあります。',
        '【お知らせのお知らせ】ほかの社員も、順番に撮りなおします。まほろとたなかっぱは撮影済みです。'
      ] },
    { id:'1211a', date:'12月11日', title:'最初からハンコ1つ、たなかっぱは手ぶらで出社',
      body:[
        '【全員、ハンコ1つ持ってスタート】試合の最初からゲージが1本あります。開幕から1本技が飛んできます。朝イチの稟議は通りやすい。',
        '【たなかっぱ、大鎌を忘れる】試合の最初は大鎌を持っていません。「後ほど送付致します」（ゲージ1本）で届きます。最初の1本を大鎌に使うか、別のことに使うか。届いた大鎌・折れた大鎌は、次のラウンドにもそのまま持ち越します。',
        '【空中で拾えるのは3回まで】画面端で、落ちてくる相手を延々と拾い続けられる穴がありました。飛んだ相手を弱で落とすだけで始まり、誰でも使えて、誰も抜けられない、という平等な地獄でした。4回目は「もう拾えない」と出て、相手は無事に着地します。',
        '【トレーニング】ダメージは出ているのに「0 HIT」と表示される瞬間があったのを修正。'
      ] },
    { id:'1210m', date:'12月10日 深夜', title:'ハメの数え方を数えなおしました（大型）',
      body:[
        '【トレーニング、開講】タイトルに追加。相手を棒立ちにするもよし、ハメ返しだけさせるもよし。体力は勝手に戻り、時間は減らず、誰も倒れません。福利厚生です。',
        '【ハメ返しに読み合い】相手のハリセンが光った瞬間に、ハメている側もツッコミを振っておくと「読んだ！」。ハメ返しは不発になります。なお、ハメ返しの上限は 400 になりました。712 返された方、お疲れさまでした。',
        '【1コマ動けたらリセット、をやめました】これまでは相手が一瞬でも動けるとコンボ補正が新品に戻っていました。今後は 12コマ動けるまで「同じハメ」として数えます。心当たりのあるインターン生は、胸に手を当ててください。',
        '【逆境】体力が3割以下のときの決め技は威力 1.25 倍。追い詰められた社員は強い。',
        '【K.O. のあと、待たなくてよくなりました】ボタンで先へ進めます。余韻を味わいたい方は、押さなければ今までどおりです。',
        '【ひへい】コントローラー投げの威力と隙を見直し。戻りは「めくり」に戻しました（ご本人の強い希望による）。',
        '【くんち】体力・復活・給料カットをそれぞれ控えめに。社長にも予算というものがあります。',
        '【たなかっぱ】「あーーーー‼️」は殴られると止まるようになりました。熱くなっても、止めてくれる人がいるのは良いことです。',
        '【なー】ダッシュが飛び道具をすり抜けます。ダッシュ中の必殺は、遠くまで届く「どっせい！」。美女は止まらない。',
        '【キラリ・なー・しわす】強が、しゃがんだ相手・ずっこけた相手にも当たるようになりました。今まで頭の上を素通りしていました。',
        '【そのほか】止まっている間に押した必殺が消えない／ハメ返しで相手がちゃんと震える／文字が重なって読めないのを整理／結果の画面から負けた理由の「けいこ」へ直行／勝つと選手にハンコ／ハンコゲージを大きく。'
      ] },
    { id:'1210l', date:'12月10日 夜', title:'お客様の声にお応えしました',
      body:[
        '【キラリさんの永久機関、停止】画面端で「ナイギフ → 強 → ナイギフ → 強…」が永遠に続くとのご報告をいただきました。プレゼントは、起き上がった直後の方にはお渡ししないことにしました。',
        '【コントローラー、帰宅】画面端で投げたコントローラーが戻ってこない不具合を直しました。備品は大切に。',
        '【しらんけど】せきの「しらんけど」から、ひへいの技だけ出ない件。抽選表に名前がありませんでした。仕様ではなく、単なる入れ忘れです。すみません。'
      ] },
    { id:'1210k', date:'12月10日 夕方', title:'ひへいの投げ、ガードできるようになりました',
      body:[
        '【ひへい】行きのコントローラーが、後ろを押してもガードできませんでした。「ガードできない飛び道具」という新ジャンルを開拓してしまっていたので、閉じました。',
        '【キラリ・なー】しゃがみ弱が、密着すると当たらない問題を修正。近すぎて届かない、という哲学的な状態でした。',
        '【くんち】「おやすぅー」の回復量と、寝返りの威力を控えめに。寝ているだけで勝てる時代は終わりました。',
        '【なー（CPU）】ダッシュと投げを覚えました。'
      ] },
    { id:'1210c', date:'12月10日 未明', title:'同じ技で縛り続けるのは、1回までです',
      body:[
        '【縛り技】1つのハメの中で、同じ縛り技が効くのは1回だけ。2回目は「もう効かない」と言われます。違う技でつなぐハメは、今までどおり歓迎です。',
        '【ひへい】強を当てたのに反撃される、という理不尽を修正。',
        '【たなかっぱ】名刺を当てたあとの隙を広げました。名刺は、渡したら一礼するものです。'
      ] },
    { id:'1210a', date:'12月10日 未明', title:'負けた理由を、結果の画面が教えてくれます',
      body:[
        '【決まり手】結果の画面と、ラウンドを落とした直後に「何をどれだけ食らったか」を表示。言い訳の余地が減りました。',
        '【けいこがクエスト形式に】説明とお手本つき。「しゃがんでよける」も追加。できたらハンコがもらえます。',
        '【3本技の演出】カット割りを作り直して、等倍の速さに戻しました。ゆっくり再生は、見ていてだれるので。',
        '【威力の調整】モテ期・回転寿司・加工・酔い・透明・縮み・フルオート。',
        '【不具合】大鎌が消えたまま帰ってこない／なー・ぺこち・せきの弱が密着で当たらない、を修正。'
      ] },
    { id:'1209c', date:'12月9日 夜', title:'けいこ、はじめました',
      body:[
        '【けいこモード】ツッコミ・ハメ抜け・ハメ返し・3本技・逆転を、押して覚えます。相手役は、せきさんが快く引き受けてくれました（殴られ役です）。',
        '【ハメ返しに「せーの」】光る直前に合図が出ます。受付も広げました。これで「光ったの見えなかった」は通りません。',
        '【CPU が人間らしく】隙に気づくのが遅れたり、コンボを落としたり、ガードをしくじったりします。完璧な同僚は、こわいので。',
        '【技をみる】ゲージを使う技に赤い札、使わない必殺に白い札。'
      ] },
    { id:'1209b', date:'12月9日 午前', title:'CPU のつよさを選べるようになりました',
      body:[
        '【よわい・ふつう・つよい】選手をえらぶ画面の右上。まずは「よわい」で自信をつけてください。',
        '【もどるボタン】選手をえらぶ画面に追加。スマホでも戻れます。今までは、進むしかありませんでした。',
        '【ゲージ技】出始めを殴られても止まらないように。稟議の通った技は強い。3本技の判定も広げました。'
      ] },
    { id:'1209a', date:'12月9日 未明', title:'稟議ゲージと「3本技」を導入しました',
      body:[
        '【稟議ゲージ】係長・部長・社長のハンコを集めると、強い必殺が出せます。足りないのに押すと「却下」。会社です。',
        '【3本技】ハンコが3つ揃うと「決裁」。全員に、数秒かけた決め技の演出があります。飛ばせます。',
        '【ひへい「再現お願いします」】コントローラーで巻き取られると、何をしてもボケ扱いになります。デバッグとはそういうものです。',
        '【相手を選べるように】ひとりで遊ぶとき、戦う相手も自分で決められます。',
        '【新タイトル画面】「極上」の字が潰れて読めなかったので、書体も変えました。',
        '【重ねがけ禁止】モテ期を重ねて相手が何もできなくなる、などを防ぎました。モテ期は、1人1回です。',
        '【プレイの記録】ボタン操作だけを記録して、CPU を人に近づけるのに使います（タイトル右上で切れます）。'
      ] },
    { id:'1130', date:'11月30日', title:'極上ファイター、開業',
      body:[
        '極上株式会社の社員 10 名による格闘ゲームを公開しました。',
        'ルールは「ハメて、ハメられても、ハメ返せ」。ボケにはツッコミを。空振りすると自分が隙だらけなのは、現実と同じです。'
      ] }
  ];
  var KEY = 'gokujoNews', TOUCH = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  function seen(){ try { return localStorage.getItem(KEY) || ''; } catch (e){ return ''; } }
  function mark(){ try { localStorage.setItem(KEY, NEWS[0].id); } catch (e){} }
  function esc(t){ return String(t).replace(/[&<>"]/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }
  var title = document.getElementById('title'); if (!title) return;
  var css = document.createElement('style');
  css.textContent =
    '#newsBtn{position:fixed;top:12px;left:12px;z-index:6;display:none;font-family:var(--disp);font-size:17px;padding:6px 16px;border:3px solid var(--ink);border-radius:10px;background:var(--paper);box-shadow:3px 3px 0 var(--ink);color:var(--ink);cursor:pointer}' +
    '#newsBtn small{font:800 12px/1 var(--body);color:#5b6477;margin-left:8px}' +
    '#newsBtn.new::after{content:"NEW";position:absolute;top:-10px;right:-12px;font:900 12px/1 var(--body);color:#fff;background:#e2421f;border:2px solid var(--ink);border-radius:99px;padding:3px 7px;transform:rotate(9deg);animation:newsNew .5s ease-in-out infinite alternate}' +
    '@keyframes newsNew{from{transform:rotate(9deg) scale(1)}to{transform:rotate(9deg) scale(1.15)}}' +
    '#newsPanel{position:fixed;inset:0;z-index:9;display:none;align-items:center;justify-content:center;background:rgba(16,19,28,.55)}' +
    '#newsPanel .box{position:relative;background:var(--paper);border:4px solid var(--ink);border-radius:16px;box-shadow:6px 6px 0 var(--ink);width:min(760px,94vw);max-height:92vh;display:flex;flex-direction:column;color:var(--ink)}' +
    '#newsPanel .top{display:flex;align-items:center;justify-content:space-between;padding:12px 18px 8px;border-bottom:3px solid var(--ink)}' +
    '#newsPanel h3{font-family:var(--disp);font-size:24px;margin:0} #newsPanel h3 small{font:800 13px var(--body);color:#5b6477;margin-left:10px}' +
    '#newsPanel .cls{font-family:var(--disp);font-size:16px;padding:5px 16px;border:3px solid var(--ink);border-radius:10px;background:var(--gold);box-shadow:3px 3px 0 var(--ink);color:var(--ink);cursor:pointer}' +
    '#newsPanel .list{overflow:auto;padding:4px 18px 14px;-webkit-overflow-scrolling:touch}' +
    '#newsPanel .it{padding:12px 0 10px;border-bottom:2px dotted #d9d2c0} #newsPanel .it:last-child{border-bottom:0}' +
    '#newsPanel .dt{display:inline-block;font:900 12px/1 var(--body);color:#fff;background:var(--ink);border-radius:6px;padding:4px 8px;margin-right:8px;vertical-align:3px}' +
    '#newsPanel .it.unread .dt{background:#e2421f}' +
    '#newsPanel .tt{font:900 18px/1.35 var(--body)}' +
    '#newsPanel ul{margin:6px 0 0;padding-left:1.1em} #newsPanel li{font:700 14px/1.6 var(--body);margin:2px 0}' +
    '#newsPanel .kh{font:700 12px/1 var(--body);color:#5b6477;padding:0 18px 10px}' +
    '@media (max-height:520px){#newsBtn{top:6px;left:8px;font-size:14px;padding:4px 12px}#newsBtn small{display:none}#newsPanel .top{padding:6px 12px 5px}#newsPanel h3{font-size:18px}#newsPanel .list{padding:2px 12px 8px}#newsPanel .tt{font-size:15px}#newsPanel li{font-size:13px;line-height:1.5}#newsPanel .it{padding:7px 0 6px}#newsPanel .kh{display:none}}';
  document.head.appendChild(css);
  var btn = document.createElement('button'); btn.type = 'button'; btn.id = 'newsBtn'; btn.innerHTML = 'お知らせ' + (TOUCH ? '' : '<small>N</small>'); document.body.appendChild(btn);
  var panel = document.createElement('div'); panel.id = 'newsPanel'; document.body.appendChild(panel);
  function isOpen(){ return panel.style.display === 'flex'; }
  function open(){
    var last = seen(), unread = true;
    panel.innerHTML = '<div class="box"><div class="top"><h3>お知らせ<small>新しい順</small></h3><button type="button" class="cls">とじる</button></div><div class="list">' +
      NEWS.map(function(n){ if (n.id === last) unread = false; return '<div class="it' + (unread ? ' unread' : '') + '"><span class="dt">' + esc(n.date) + '</span><span class="tt">' + esc(n.title) + '</span><ul>' + n.body.map(function(b){ return '<li>' + esc(b) + '</li>'; }).join('') + '</ul></div>'; }).join('') +
      '</div><div class="kh">' + (TOUCH ? '' : '↑↓ で送る　Esc / K / Enter でとじる') + '</div></div>';
    panel.style.display = 'flex'; mark(); btn.classList.remove('new');
  }
  function close(){ panel.style.display = 'none'; }
  btn.addEventListener('click', function(e){ e.stopPropagation(); open(); });
  panel.addEventListener('click', function(e){ if (e.target === panel || (e.target.classList && e.target.classList.contains('cls'))) close(); });
  // 開いている間のキーは本体へ渡さない。タイトルでは N で開く
  window.addEventListener('keydown', function(e){
    if (isOpen()){
      e.stopImmediatePropagation(); e.preventDefault(); var c = e.code, L = panel.querySelector('.list');
      if (c === 'ArrowDown' || c === 'KeyS') L.scrollTop += 90; else if (c === 'ArrowUp' || c === 'KeyW') L.scrollTop -= 90;
      else if (c === 'Escape' || c === 'KeyK' || c === 'KeyJ' || c === 'Enter' || c === 'Space' || c === 'KeyN' || c === 'Backspace') close();
      return;
    }
    if (e.code === 'KeyN' && title.classList.contains('on')){ e.stopImmediatePropagation(); open(); }
  }, true);
  setInterval(function(){ var on = title.classList.contains('on'); btn.style.display = on ? 'block' : 'none'; if (on) btn.classList.toggle('new', seen() !== NEWS[0].id); else if (isOpen()) close(); }, 150);
  window.FIGHT_NEWS = { open:open, close:close, list:NEWS };
})();
