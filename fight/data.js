/* 極上ファイター — data.js（調整用の数値をここに集める。フレームは 60fps、距離はメートル、速度は m/秒）
 *
 * 技の項目
 *   s 【発生】最初に当たるフレーム  a 【持続】  r 【硬直】持続のあとの隙
 *   d 【ダメージ】（体力は 1000）   hs 【のけぞり】 bs 【ガード硬直】  stop 【ヒットストップ】
 *   hb 【判定】[前の端0, 前の端1, 下, 上]（足もとから、向いている方向が＋）
 *   kb 【押し出し】  low 下段（しゃがみガード）  over 中段（立ちガード）  kd ダウンさせる  launch 浮かせる速さ
 *   boke ボケ（ツッコミでずっこける大技。発生の1フレーム目に「！」が出る）
 *   cancel 当たったら必殺技でキャンセルできる  inv [無敵の始め, 終わり]  armor 発生までに1発だけ耐える
 *   go [始め, 終わり, 速さ] 前に進む  hits [間隔, 回数] 多段  proj 飛び道具  name 技名（画面に小さく出る）
 *   cost 【必要な稟議ゲージの本数】0（無し）〜3。押した時点で消費する。ツッコまれたときの罰は common.gauge
 *   k ポーズの並び [[フレーム, ポーズ名], ...]（poses.js）。0 フレーム目のポーズへは補間せずに一瞬で切り替える（構えは瞬時に極端に）
 */
window.FIGHT_DATA = {
  common: {
    hp: 1000, roundSec: 60, winRounds: 2,
    bindHs: 30, bindRepHs: 10, bindFree: 12,   // 【縛り技とみなすのけぞり】30F 以上（ふつうの強は入らない）【同じ縛り技の2回目ののけぞり】10F（1つのハメの中で、同じ縛り技は1回だけ効く）
    smallTaken: 1.25,          // 【縮んだ相手が受けるダメージの倍率】（しわすの「カワイイ」）
    stageHalf: 4.2,            // 【ステージの端】
    maxSep: 4.0,               // 【2人の最大の距離】（画面の外に出ない）
    push: .46,                 // 【体の押し合いの幅】
    gUp: 24, gDown: 34,        // 【重力】上昇中・落下中（落ちる方を速く＝力強い）
    jumpSquat: 3, landLag: 3,
    buffer: 6,                 // 【先行入力】ボタンを覚えておくフレーム
    cmdWindow: 16,             // 【コマンドの受付】
    tsuk: { s:2, a:28, r:16, d:50, stopOK:22, stopNorm:9, zukko:54, parried:18, myRec:8, normRec:5, reflect:1.35 },  // ツッコミ
    counterMul: 1.25,          // 空振りツッコミ・技の出始めを殴ったとき
    scale: [1, 1, .9, .8, .7, .6, .5],   // コンボの補正（何発目か）
    downF: 34, getupF: 16, fallVy: 3.4, fallVx: 2.2, juggleMax: 3,
    koSlow: .3, koSlowF: 70,
    /* 稟議ゲージ（1本＝unit、最大 max）。溜まり方は「ダメージ×係数」か固定値 */
    gaugeArmor: 1,             // 【稟議の通った技は止まらない】ゲージを使う技（1〜3本）は、出るまで殴られても止まらない（ダメージは半分）。0 で無効
    gauge: {
      max:300, unit:100,
      start:100,               // 【試合の開始時に持っているゲージ】全員 1本
      hit:.10,                 // 【攻撃を当てた】ダメージ×
      block:.05,               // 【ガードさせた】ダメージ×
      hurt:.20,                // 【殴られた】ダメージ×
      hameEvery:60, hameGain:10,   // 【ハメられている時間】このフレームごとに＋
      escape:25, hameBack:50,  // 【ハメ抜け】【ハメ返し】
      zukko:40, reflect:15,    // 【ツッコミ成功（ずっこけさせた）】【打ち返し】
      roundLoss:100,           // 【ラウンドを落とした】次のラウンドの開始時に＋
      healCap:150,             // 【回復の上限】1ラウンドの合計
      deniedF:6,               // 【却下】ゲージ不足で押したときの首振りの長さ
      sp3Buf:4,                // 【3本技の同時押しの猶予】弱と強のずれをこのフレームまで許す（弱・強の出始めからも切り替わる）
      tsuk2:{ zukko:70, gain:50 },    // 【2本技をツッコまれた】ずっこけの長さ、相手のゲージ＋
      tsuk3:{ zukko:90, gain:100 }    // 【3本技をツッコまれた】「却下」
    },
    /* 3本技の演出 */
    cine: {
      stampF:12,               // 【決裁印ドン】始動が当たってから演出が始まるまでの止め
      cutF:40,                 // 【カットインの長さ】短縮版はこのあと決めへ飛ぶ
      rate:1, rateFin:1,    // 【再生の速さ】決めの前／決め以降（1 でそのまま、小さいほどゆっくり。.7 なら 9 秒の演出が約 12 秒）
      skipMin:20,              // 【飛ばせるようになるフレーム】
      dmg:400, dmgMin:300,     // 【ダメージ】コンボ補正あり、最低
      caUnder:.3, caMul:1.25,  // 【逆境】体力がこの割合以下なら、3本技の威力がこの倍率
      koF:110,                 // 3本技で KO したとき、KO 演出をここから始める（勝ちポーズは 150）
      endGap:1.5               // 【終わったあとの 2 人の距離】受けた側はここでダウン
    },
    /* 3本技の始動（全員共通。名前だけ下の sp3Name）：踏み込んで単発。発生 28F、ガードされると隙 40F ほど、空振りは 52F */
    sp3: { cost:3, sp3:1, s:28, a:6, r:49, d:400, hs:30, bs:14, stop:12, kb:.6, boke:1, go:[14,28,5.5], hb:[.1,1.25,.1,1.9], sfx:'hv',   // 【持続】3→6【判定の前の端】.95→1.25（当てづらすぎたので広げた。隙の合計は同じ）
           k:[[0,'crouch'],[14,'jabW'],[28,'jabH'],[40,'jabH'],[83,'guard']] }
  },

  chars: {
    /* キラリ：社長秘書。ありえない物を出して戦う。「www」で殴り、社長を呼び、ウインクで星にする */
    kirari: {
      name:'キラリ', role:'社長秘書', one:'巨大おにぎり、社長タックル、ウインクビーム。だいたい何でも出てくる', col:'#ff6f9c',
      walkF:2.3, walkB:1.8, jumpV:7.4, jumpVx:2.8, hpMul:1.05, H:1.66,
      tsukLine:['なにそれ〜www','ちょっとぉ〜www'], winLine:['🤟🥴ありがとぉ〜〜ねっ❣️','(⁎⁍̴̛ᴗ⁍̴̛⁎)キラーン✨️','ばいばいきーん👋'],
      moves: {
        a5: { s:5, a:5, r:9, d:44, hs:14, bs:10, stop:7, kb:.6, hb:[.1,1.0,1.1,1.55], cancel:1, sfx:'lt', www:1,
              k:[[0,'laughW'],[4,'laughH'],[10,'laughH'],[18,'guard']] },
        a2: { s:5, a:3, r:8, d:30, hs:12, bs:9, stop:6, kb:.5, low:1, hb:[.1,.74,0,.36], cancel:1, sfx:'lt', crouch:1,
              k:[[0,'lowJabW'],[4,'lowJabH'],[9,'lowJabH'],[16,'crouch']] },
        b5: { s:9, a:4, r:18, d:96, hs:20, bs:14, stop:12, kb:1.1, hb:[.1,1.1,.45,1.75], cancel:1, sfx:'md', name:'👏', bigHand:2.8,
              k:[[0,'clpW'],[8,'clpH'],[14,'clpH'],[31,'guard']] },
        b2: { s:9, a:4, r:20, d:75, hs:18, bs:12, stop:9, kb:.8, low:1, kd:1, hb:[.1,1.0,0,.3], sfx:'md', crouch:1, tablet:1,
              k:[[0,'sweepW'],[8,'sweepH'],[13,'sweepH'],[33,'crouch']] },
        ja: { s:5, a:10, r:3, d:55, hs:14, bs:10, stop:7, kb:.5, over:1, air:1, hb:[0,.62,.15,.95], sfx:'lt',
              k:[[0,'airKW'],[4,'airKH'],[18,'airKH']] },
        jb: { s:7, a:6, r:6, d:80, hs:18, bs:12, stop:9, kb:.8, over:1, air:1, hb:[.05,.78,.25,1.1], sfx:'md', tablet:1,
              k:[[0,'airTW'],[6,'airTH'],[19,'airTH']] },
        /* 必殺：背丈くらいのたらこおにぎりを転がす */
        spA:{ s:14, a:1, r:20, d:110, hs:22, bs:14, stop:11, kb:1.0, boke:1, kd:1, name:'たらこおにぎり', sfx:'hv',
              proj:{ kind:'onigiri', v:3.8, r:.44, life:260 },
              k:[[0,'onigW'],[13,'onigH'],[22,'onigH'],[35,'guard']] },
        /* ↑必殺：ウインクから極太ビーム。当たると星になって空へ */
        spB:{ cost:1, s:18, a:14, r:26, d:180, hs:30, bs:16, stop:16, kb:2, boke:1, gag:'star', beam:1, hb:[.3,12,1.12,1.62], name:'キラーン✨', sfx:'hv',
              k:[[0,'beamW'],[17,'beamH'],[32,'beamH'],[58,'guard']] },
        /* →必殺：社長命令。くんちがタックルで乱入、相手はホワイトボードに人型の穴 */
        spC:{ cost:2, s:26, a:1, r:24, boke:1, summon:'kunchi', name:'社長命令です',
              k:[[0,'orderW'],[10,'orderH'],[36,'orderH'],[51,'guard']] },
        /* ↓必殺：プレゼント箱を置く。触ると爆発してアフロ（自分が触っても） */
        spD:{ s:12, a:1, r:20, boke:1, gift:1, name:'ナイギフ',
              k:[[0,'giftW'],[11,'giftH'],[20,'giftH'],[33,'guard']] }
      },
      kunchi: { model:'kunchi', d:240, hs:24, bs:22, stop:16, kb:2.2, boke:1, gag:'wall', pop:'社長〜!?', sfx:'hv', speed:11, line:'イェイ🤟イェイ🤘' },
      gift:   { d:150, hs:24, bs:0, stop:14, kb:1.5, boke:1, unblock:1, gag:'afro', sfx:'hv', life:480, arm:30, free:20 }   // arm：置いてから反応するまで free：相手が動けるようになってから反応するまで
    },

    /* たなかっぱ：取引先。淡々と理不尽。大鎌は紙製で、殴るたびに伸びて、5回で折れる */
    tanakappa: {
      name:'たなかっぱ', role:'取引先', ai:'keep', one:'請求書でぺちゃんこ、⁉️で串刺し、「おもろい」で吹っ飛ばす。大鎌は紙', col:'#a3183c',
      walkF:1.75, walkB:1.5, jumpV:7.0, jumpVx:2.4, hpMul:1.05, H:1.63, scythe:1, scytheLate:1,   // scytheLate：試合の最初は大鎌を持っていない（「後ほど送付致します」で届く）
      paper:7,          // 【大鎌の耐久】大鎌の技が当たる・ガードされるたびに 1 減る（連打でも1技で1）。0 で折れる（ツッコミされると一発で折れる）。必殺「後ほど送付」で新品が届く
      grow:.28, growMax:3.0,   // 【大鎌の伸び】強を出すたびに伸びる
      tsukLine:['たなかはそうは思わないです','なるほど（なるほどではない）'], winLine:['おもろい','あ、どうも。極上さんの…誰でしたっけ','たなかはそう思います'],
      moves: {
        a5: { s:6, a:1, r:19, d:40, hs:14, bs:10, stop:7, kb:.6, cancel:1, sfx:'lt',   // r 12→19：当てたあと、次の名刺まで 12F の間が空く（連打で一方的に削れない）
              proj:{ kind:'card', v:9, r:.14, y:1.3, life:26 },
              k:[[0,'cardW'],[5,'cardH'],[14,'cardH'],[26,'sIdle']] },
        a2: { s:5, a:3, r:9, d:30, hs:12, bs:9, stop:6, kb:.5, low:1, hb:[.1,.72,0,.36], cancel:1, sfx:'lt', crouch:1,
              k:[[0,'lowJabW'],[4,'lowJabH'],[9,'lowJabH'],[17,'crouch']] },
        b5: { s:13, a:5, r:22, d:110, hs:41, bs:15, stop:11, kb:1.3, hook:6, boke:1, blade:1, grows:1, hb:[.25,1.55,.6,1.5], cancel:1, sfx:'blade', name:'大鎌',
              k:[[0,'scyW'],[12,'scyH'],[18,'scyF'],[40,'sIdle']] },
        b2: { s:12, a:5, r:24, d:92, hs:18, bs:13, stop:10, kb:.9, low:1, kd:1, blade:1, hb:[.2,1.45,0,.32], sfx:'blade', crouch:1,
              k:[[0,'scyLW'],[11,'scyLH'],[17,'scyLF'],[41,'crouch']] },
        ja: { s:5, a:8, r:4, d:55, hs:14, bs:10, stop:7, kb:.5, over:1, air:1, hb:[0,.66,.15,.95], sfx:'lt',
              k:[[0,'airKW'],[4,'airKH'],[16,'airKH']] },
        jb: { s:9, a:6, r:6, d:102, hs:19, bs:13, stop:10, kb:.8, over:1, air:1, blade:1, hb:[0,1.15,-.25,.9], sfx:'blade',
              k:[[0,'airSW'],[8,'airSH'],[21,'airSH']] },
        /* 必殺：後ほど送付致します。少しあとで、ビルくらいの請求書が相手の上に落ちてくる */
        spA:{ cost:1, s:18, a:1, r:22, boke:1, bill:1, name:'後ほど送付致します',
              k:[[0,'bowW'],[14,'bowH'],[30,'bowH'],[41,'sIdle']] },
        /* ↑必殺：⁉️ が頭から生えて串刺し */
        spB:{ s:9, a:6, r:30, d:110, hs:30, bs:16, stop:14, kb:.5, boke:1, inv:[1,8], gag:'skewer', qmark:1, hb:[.05,1.6,.3,3.0], sfx:'hv',
              k:[[0,'qW'],[8,'qH'],[30,'qH'],[45,'sIdle']] },
        /* →必殺：あーーーー‼️ 急に熱くなって連打。終わると「失礼しました」 */
        spC:{ s:20, a:24, r:34, d:36, hs:14, bs:8, stop:5, kb:.2, boke:1, blade:1, go:[18,44,6.8], hits:[4,6], kdLast:1, hb:[.05,1.0,.4,1.6], name:'あーーーー‼️‼️‼️', sfx:'blade',
              k:[[0,'rushW'],[18,'rushH'],[22,'rushH2'],[26,'rushH'],[30,'rushH2'],[34,'rushH'],[38,'rushH2'],[44,'rushF'],[78,'sIdle']] },
        /* ↓必殺：おもろい。何もしないのに相手が吹っ飛ぶ（ガード不能。ツッコミだけが効く） */
        spD:{ cost:2, s:34, a:1, r:30, d:220, hs:20, bs:0, stop:16, kb:2, boke:1, unblock:1, gag:'fly', omoroi:1, sfx:'hv',
              k:[[0,'omoW'],[33,'omoH'],[46,'omoH'],[65,'sIdle']] }
      },
      bill: { d:170, hs:20, bs:0, stop:18, kb:0, boke:1, unblock:1, gag:'flat', sfx:'hv', warn:40, fall:60, land:84 }
    },

    /* くんち：社長。重くて遅くて固い。「給料カット」と「時間停止」で一発逆転。寝ると回復、1回だけ復活 */
    kunchi: {
      name:'くんち', role:'社長', one:'重くて固い。給料カットで体力バーを切り、キタコレで時間を止める', col:'#8e9cc4', ai:'rush',
      walkF:1.55, walkB:1.3, jumpV:6.2, jumpVx:2.0, hpMul:1.1, H:1.80, tool:{ kind:'chair' },
      revive:{ under:200, heal:60, line:'滑っても成立するキャラが我々です' },
      tsukLine:['それなぁ','まあいっか〜'], winLine:['キタコレ‼️','イェイ🤟イェイ🤘','極上、最高でしょ？','おやすぅー'],
      moves: {
        a5: { s:5, a:3, r:9, d:40, hs:13, bs:10, stop:7, kb:.5, hb:[.1,.85,1.3,1.75], cancel:1, sfx:'lt', glint:1, name:'きらん',
              k:[[0,'kiranW'],[4,'kiranH'],[9,'kiranH'],[16,'guard']] },
        a2: { s:7, a:4, r:12, d:45, hs:14, bs:10, stop:8, kb:.7, low:1, hb:[.1,.9,0,.4], cancel:1, sfx:'md', crouch:1, name:'ゆるキック',
              k:[[0,'lowJabW'],[6,'lowJabH'],[12,'lowJabH'],[22,'crouch']] },
        /* 強：社長椅子を頭の上でぶん回す（上に強い、出は遅い） */
        b5: { s:14, a:6, r:22, d:120, hs:22, bs:16, stop:14, kb:1.4, hb:[-.4,1.25,.9,2.5], sfx:'hv', name:'社長椅子', prop:1,
              k:[[0,'chairW'],[13,'chairH'],[19,'chairF'],[42,'guard']] },
        b2: { s:12, a:5, r:24, d:95, hs:20, bs:14, stop:12, kb:1.0, low:1, kd:1, hb:[.1,1.3,0,.35], sfx:'hv', crouch:1, prop:1, name:'椅子すべり',
              k:[[0,'chairLW'],[11,'chairLH'],[17,'chairLH'],[41,'crouch']] },
        ja: { s:5, a:10, r:3, d:55, hs:14, bs:10, stop:7, kb:.5, over:1, air:1, hb:[0,.66,.15,1.0], sfx:'lt',
              k:[[0,'airKW'],[4,'airKH'],[18,'airKH']] },
        jb: { s:10, a:6, r:6, d:110, hs:20, bs:14, stop:12, kb:1.0, over:1, air:1, hb:[-.3,.6,-.3,.5], sfx:'hv', name:'ヒップドロップ',
              k:[[0,'airKW'],[9,'hipdrop'],[22,'hipdrop']] },
        /* 必殺：すぎ家いこ。巨大な牛丼どんぶりが転がる */
        spA:{ s:16, a:1, r:26, d:110, hs:22, bs:14, stop:11, kb:1.0, boke:1, kd:1, name:'すぎ家いこ', sfx:'hv',
              proj:{ kind:'don', v:3.2, r:.46, life:260 },
              k:[[0,'donW'],[15,'donH'],[24,'donH'],[42,'guard']] },
        /* ↑必殺：キタコレ‼️ 時間が止まる。くんちだけ動ける */
        spB:{ cost:2, s:26, a:1, r:14, boke:1, timestop:150, name:'キタコレ‼️',
              k:[[0,'kitaW'],[25,'kitaH'],[36,'kitaH'],[41,'guard']] },
        /* →必殺：給料カット。巨大なハサミで、相手の体力バーそのものを切る（今の体力の 1/4） */
        spC:{ cost:1, s:24, a:1, r:24, boke:1, cut:.18, name:'給料カット',
              k:[[0,'orderW'],[16,'orderH'],[40,'orderH'],[50,'guard']] },
        /* ↓必殺：おやすぅー。寝る。寝ている間は回復、殴られると寝返りで反撃 */
        spD:{ s:10, a:120, r:20, boke:1, sleep:1, heal:1, healEvery:2, name:'おやすぅー',
              k:[[0,'sleepW'],[10,'sleep'],[130,'sleep'],[140,'getup'],[150,'guard']] }
      },
      cutMv: { d:0, hs:24, bs:0, stop:20, kb:.4, boke:1, unblock:1, sfx:'hv' },
      roll: { d:70, hs:20, bs:0, stop:14, kb:2, unblock:1, gag:'fly', sfx:'hv' }
    },

    /* なー：見た目は可憐、中身は豪快。前を2回押すとダッシュ。寄って、投げる */
    naa: {
      name:'なー', role:'社員', one:'ダッシュで寄って豪快に投げる。名乗り中に近づくと投げ返す。加工で巨大化', col:'#9fc4f2', ai:'rush',
      walkF:2.3, walkB:1.9, jumpV:7.1, jumpVx:2.8, hpMul:1.0, H:1.58, dash:6.8,
      bigF:300, bigScale:1.5, bigDmg:1.6,
      tsukLine:['こわ！','わかる'], winLine:['WWWWWWWW','なーと申します。美女です。','くやし…くないわ！'],
      moves: {
        a5: { s:3, a:2, r:8, d:34, hs:13, bs:9, stop:7, kb:.4, hb:[.1,.82,1.15,1.5], cancel:1, sfx:'lt', name:'デコピン',
              k:[[0,'decoW'],[2,'decoH'],[6,'decoH'],[12,'guard']] },
        a2: { s:4, a:3, r:8, d:28, hs:12, bs:9, stop:6, kb:.4, low:1, hb:[.1,.74,0,.36], cancel:1, sfx:'lt', crouch:1,
              k:[[0,'lowJabW'],[3,'lowJabH'],[8,'lowJabH'],[15,'crouch']] },
        b5: { s:10, a:5, r:18, d:100, hs:20, bs:14, stop:12, kb:1.6, hb:[0,1.15,.45,1.6], cancel:1, sfx:'hv', name:'ラリアット',
              k:[[0,'lariW'],[9,'lariH'],[15,'lariH'],[33,'guard']] },
        b2: { s:11, a:3, r:24, d:60, hs:52, bs:12, stop:22, kb:.2, hb:[.1,.85,.5,.95], kinteki:1, sfx:'md',
              k:[[0,'kinW'],[10,'kinH'],[16,'kinH'],[37,'guard']] },
        ja: { s:5, a:10, r:3, d:55, hs:14, bs:10, stop:7, kb:.5, over:1, air:1, hb:[0,.66,.15,1.0], sfx:'lt',
              k:[[0,'airKW'],[4,'airKH'],[18,'airKH']] },
        jb: { s:6, a:5, r:8, d:80, hs:18, bs:12, stop:10, kb:.9, over:1, air:1, hb:[.05,.8,.2,1.1], sfx:'md', grabAir:1, name:'つかみ',
              k:[[0,'throwW'],[5,'throwH'],[18,'throwH']] },
        /* 必殺：豪快投げ。つかんでビルの向こうまで（ガード不能） */
        spA:{ s:6, a:3, r:34, d:110, hs:20, bs:0, stop:16, kb:0, boke:1, unblock:1, grab:1, hb:[.1,.9,.2,1.6], gag:'star', name:'どっせい！', sfx:'hv',
              k:[[0,'throwW'],[5,'throwH'],[12,'throwF'],[43,'guard']] },
        /* ダッシュ中の必殺：どっせい！（遠くまで届く。空振りの隙は長い） */
        spAd:{ s:6, a:3, r:46, d:110, hs:20, bs:0, stop:16, kb:0, boke:1, unblock:1, grab:1, hb:[.1,1.3,.2,1.6], gag:'star', name:'どっせい！', sfx:'hv',
              k:[[0,'throwW'],[5,'throwH'],[12,'throwF'],[55,'guard']] },
        /* ↑必殺：なーと申します。美女です。名乗っている間に近づいた相手を、自動で投げる */
        spB:{ s:8, a:60, r:16, boke:1, catchStance:1, name:'なーと申します。美女です。',
              k:[[0,'bijoW'],[8,'bijoH'],[68,'bijoH'],[84,'guard']] },
        /* →必殺：WWWWWWWW 笑いながら体当たりして吹っ飛ばす */
        spC:{ cost:1, armor:1, s:18, a:16, r:26, d:170, hs:24, bs:16, stop:14, kb:2, boke:1, go:[16,34,7.5], gag:'fly', pop:'笑われた', hb:[.05,.8,.4,1.5], name:'WWWWWWWW', sfx:'hv',
              k:[[0,'wwwW'],[16,'lariH'],[34,'lariH'],[60,'guard']] },
        /* ↓必殺：当方加工までがお化粧なので。巨大化 */
        spD:{ cost:2, s:26, a:1, r:28, boke:1, kako:1, phone:1, name:'当方加工までがお化粧なので',
              k:[[0,'kakoW'],[12,'kakoH'],[36,'kakoH'],[47,'guard']] }
      },
      catchMv: { d:110, hs:20, bs:0, stop:16, kb:0, unblock:1, gag:'star', sfx:'hv' }
    },

    /* まろきち：紳士。ステッキで中間距離。凍らせる・モザイク・差し押さえで相手を困らせる */
    marokichi: {
      name:'まろきち', role:'社外監査役', one:'ステッキで間合いを取り、ダジャレで凍らせ、下ネタでモザイク、監査で技を差し押さえる', col:'#4f9a4a', ai:'keep',
      walkF:1.8, walkB:1.7, jumpV:6.8, jumpVx:2.3, hpMul:1.05, H:1.76, tool:{ kind:'cane', always:1 },
      tsukLine:['失礼。今のは監査上、聞かなかったことに','格ゲー、すなわち格差社会ゲーム'], winLine:['幕末の志士、ここに参上','のらりくらりと勝ちました','監査の結果、わたくしの勝ちです'],
      moves: {
        /* 弱：ステッキで突く（細くて長い） */
        a5: { s:6, a:3, r:10, d:36, hs:13, bs:10, stop:7, kb:.6, hb:[.3,1.35,1.05,1.35], cancel:1, sfx:'lt', name:'失礼',
              k:[[0,'caneW'],[5,'caneH'],[10,'caneH'],[18,'guard']] },
        a2: { s:7, a:3, r:12, d:34, hs:12, bs:9, stop:7, kb:.6, low:1, hb:[.3,1.3,0,.3], cancel:1, sfx:'lt', crouch:1, name:'足もとを失礼',
              k:[[0,'caneLW'],[6,'caneLH'],[11,'caneLH'],[22,'crouch']] },
        /* 強：ステッキを大きく振る */
        b5: { s:11, a:5, r:20, d:92, hs:20, bs:14, stop:12, kb:1.2, hb:[.2,1.45,.7,1.8], cancel:1, sfx:'md', name:'紳士のたしなみ',
              k:[[0,'caneSW'],[10,'caneSH'],[16,'caneSF'],[36,'guard']] },
        b2: { s:12, a:4, r:24, d:80, hs:18, bs:12, stop:10, kb:.9, low:1, kd:1, hb:[.2,1.45,0,.3], sfx:'md', crouch:1,
              k:[[0,'caneLW'],[11,'caneLH'],[16,'caneLH'],[40,'crouch']] },
        ja: { s:5, a:10, r:3, d:55, hs:14, bs:10, stop:7, kb:.5, over:1, air:1, hb:[0,.66,.15,1.0], sfx:'lt',
              k:[[0,'airKW'],[4,'airKH'],[18,'airKH']] },
        jb: { s:8, a:6, r:6, d:82, hs:18, bs:12, stop:9, kb:.8, over:1, air:1, hb:[.1,1.2,-.1,.7], sfx:'md',
              k:[[0,'caneSW'],[7,'caneSF'],[20,'caneSF']] },
        /* 必殺：寒いダジャレ。文字がゆっくり飛んで、当たると凍る */
        spA:{ s:14, a:1, r:24, d:70, hs:20, bs:14, stop:10, kb:.8, boke:1, gag:'freeze', freezeF:60, sfx:'md',
              proj:{ kind:'text', texts:['アルミ缶の上にあるミカン','布団がふっとんだ','監査が完璧で感謝'], size:.34, color:'#bfe6ff', v:2.6, r:.4, y:1.2, life:180 },
              k:[[0,'kiranW'],[13,'orderH'],[22,'orderH'],[38,'guard']] },
        /* ↑必殺：下ネタ。「ピー」。相手の姿にモザイクがかかる（3秒） */
        spB:{ s:20, a:1, r:22, boke:1, mosaic:180, line:'実はわたくし、昨晩……■■■■（ピー）',
              k:[[0,'laughW'],[19,'laughH'],[32,'laughH'],[42,'guard']] },
        /* →必殺：幕末の志士。黒船が突っこんでくる */
        spC:{ cost:2, s:26, a:1, r:24, boke:1, summon:'ship', name:'幕末の志士、参る',
              k:[[0,'orderW'],[10,'orderH'],[34,'orderH'],[50,'guard']] },
        /* ↓必殺：監査。差押えの札を投げる。当たると、相手が最後に使った必殺技をそのラウンド使えなくする */
        spD:{ cost:1, s:18, a:1, r:22, d:30, hs:16, bs:10, stop:12, kb:.4, boke:1, seal:1, sfx:'md', name:'監査',
              proj:{ kind:'text', text:'差押', size:.45, color:'#e8434f', v:5.5, r:.3, y:1.2, life:60 },
              k:[[0,'caneW'],[17,'caneH'],[26,'caneH'],[40,'guard']] }
      },
      ship:  { mesh:'ship', d:250, hs:24, bs:22, stop:16, kb:2.2, boke:1, gag:'wall', pop:'黒船〜!?', sfx:'hv', speed:9 }
    },

    /* ひへい：インターン。ツッコミ担当。返すのが得意。オートツッコミ、ノリツッコミで倍返し */
    hihei: {
      name:'ひへい', role:'インターン生', one:'コントローラーで巻き取って「再現お願いします」。何をしてもボケになった相手に、ツッコむか叩くか', col:'#f0c9b6', ai:'rush',
      walkF:2.2, walkB:1.9, jumpV:7.3, jumpVx:2.7, hpMul:.95, H:1.72, tsukA:40, tool:{ kind:'controller', always:1 },
      tsukLine:['コラ‼️','いやそれ僕の仕事ちゃいますやん！','ほんまに！？'], winLine:['せやねん','デバック完了です','おおきに〜'],
      moves: {
        a5: { s:3, a:2, r:7, d:30, hs:12, bs:9, stop:7, kb:.4, hb:[.1,.95,1.15,1.55], cancel:1, sfx:'lt', name:'コラ‼️',
              k:[[0,'chopW'],[2,'chopH'],[6,'chopH'],[12,'guard']] },
        a2: { s:5, a:3, r:8, d:30, hs:12, bs:9, stop:6, kb:.5, low:1, hb:[.1,.7,0,.36], cancel:1, sfx:'lt', crouch:1,
              k:[[0,'lowJabW'],[4,'lowJabH'],[9,'lowJabH'],[16,'crouch']] },
        /* 強：コントローラーで上から叩く */
        b5: { s:10, a:4, r:24, d:92, hs:26, bs:14, stop:12, kb:1.1, hb:[0,1.0,.5,2.0], go:[4,10,5], cancel:1, sfx:'md', name:'なんでやねん', reproUnblock:1,   // go：半歩（0.5m）踏み込んで叩く。届く距離はおよそ 1.5m。そのぶん空振りの隙は長い（24F）
                // 相手が再現待ちのあいだはガードできない（固まるのもボケ）
             
              k:[[0,'ctrlW'],[9,'ctrlH'],[14,'ctrlH'],[37,'guard']] },
        b2: { s:9, a:4, r:20, d:75, hs:18, bs:12, stop:9, kb:.8, low:1, kd:1, hb:[.1,1.0,0,.3], sfx:'md', crouch:1,
              k:[[0,'lowJabW'],[8,'lowJabH'],[13,'lowJabH'],[33,'crouch']] },
        ja: { s:5, a:10, r:3, d:55, hs:14, bs:10, stop:7, kb:.5, over:1, air:1, hb:[0,.66,.15,1.0], sfx:'lt',
              k:[[0,'airKW'],[4,'airKH'],[18,'airKH']] },
        jb: { s:7, a:6, r:6, d:82, hs:18, bs:12, stop:9, kb:.8, over:1, air:1, hb:[0,1.05,-.1,1.0], sfx:'md',
              k:[[0,'ctrlW'],[6,'ctrlH'],[19,'ctrlH']] },
        /* 必殺：フルオートあかんよー！ 勝手に連打 */
        spA:{ s:10, a:26, r:22, d:17, hs:12, bs:7, stop:4, kb:.15, boke:1, hits:[3,9], kdLast:1, go:[10,36,4.5], hb:[.05,.9,.9,1.6], name:'フルオートあかんよー！', sfx:'lt',
              k:[[0,'chopW'],[10,'chopH'],[13,'chopW'],[16,'chopH'],[19,'chopW'],[22,'chopH'],[25,'chopW'],[28,'chopH'],[31,'chopW'],[34,'chopH'],[58,'guard']] },
        /* ↑必殺：オートツッコミ。4秒間、相手のボケに勝手にツッコむ */
        spB:{ cost:2, s:26, a:1, r:12, boke:1, autoTsuk:240, name:'オートツッコミ',
              k:[[0,'tsW'],[25,'tsH'],[34,'tsH'],[39,'guard']] },
        /* →必殺：コントローラーを投げる。ブーメランのように戻ってくる */
        spC:{ s:10, a:1, r:30, d:50, hs:16, bs:10, stop:9, kb:.6, sfx:'md', name:'コントローラー投げ', out:{ hs:22, pullTo:.75, repro:0 }, ret:{ hs:26, pullTo:.75, repro:60 },   // out：行きに当たっても巻き取る（再現待ちは短い 90F）   // ret：戻りに当たったとき【巻き取り先】ひへいの前 0.75m【のけぞり】26【再現待ち】150F
              proj:{ kind:'boomerang', v:9.5, r:.3, y:1.25, life:90 },
              k:[[0,'ctrlW'],[9,'orderH'],[20,'orderH'],[40,'guard']] },
        /* ↓必殺：ノリツッコミ。殴られても耐えて「せやな〜」、そのあと倍返しで「なんでやねん！」 */
        spD:{ cost:1, s:18, a:70, r:16, boke:1, nori:1, name:'せやな〜',
              k:[[0,'guard'],[18,'noriW'],[88,'noriW'],[104,'guard']] }
      },
      noriMv: { d:0, hs:24, bs:0, stop:18, kb:2, unblock:1, gag:'fly', pop:'なんでやねん！', sfx:'hv' },
      /* 再現待ち：戻りのコントローラーが当たった相手は、どの技を出しても「！」（水色）。自分でツッコむと「デバック完了です」。空振りの隙は大きい。
         解けるのは、ツッコミ成功・ひへいが殴られる・150F たつ。オートツッコミは反応しない */
      debugMv: { d:110, hs:24, bs:0, stop:18, kb:2, unblock:1, gag:'fly', pop:'デバック完了です', sfx:'hv' },
      reproWhiffR: 28
    },

    /* ぺこち：奥手。ふわふわ浮く。🍣3連投、顔文字で跳ね返し、回転寿司で場を流し、照れて透明になる */
    pekochi: {
      name:'ぺこち', role:'社員', one:'ふわふわ浮く。顔文字で跳ね返し、回転寿司で床を流し、照れて透明になる', col:'#f3a9c0', ai:'rush',
      clearDmg:1.5, walkF:2.0, walkB:1.8, jumpV:7.6, jumpVx:2.6, hpMul:.9, H:1.54, gUp:15, gDown:10,
      tsukLine:['そなの！？','(°д° )!!','な、なんで？'], winLine:['(*´艸`)','(´∀`*)ヶﾗヶﾗ','あ、あの…勝ちました…'],
      moves: {
        a5: { s:4, a:3, r:8, d:28, hs:13, bs:10, stop:6, kb:.6, hb:[.1,.8,.9,1.4], cancel:1, sfx:'lt', name:'あ、あの…',
              k:[[0,'jabW'],[3,'jabH'],[8,'jabH'],[14,'guard']] },
        a2: { s:5, a:3, r:8, d:30, hs:12, bs:9, stop:6, kb:.5, low:1, hb:[.1,.7,0,.36], cancel:1, sfx:'lt', crouch:1,
              k:[[0,'lowJabW'],[4,'lowJabH'],[9,'lowJabH'],[16,'crouch']] },
        /* 強：羽ではたく（上に広い） */
        b5: { s:8, a:6, r:18, d:80, hs:18, bs:12, stop:10, kb:1.0, hb:[-.3,1.0,1.0,2.4], cancel:1, sfx:'md', name:'はたく',
              k:[[0,'wingW'],[7,'wingH'],[14,'wingH'],[32,'guard']] },
        b2: { s:9, a:4, r:20, d:70, hs:18, bs:12, stop:9, kb:.8, low:1, kd:1, hb:[.1,.95,0,.3], sfx:'md', crouch:1,
              k:[[0,'lowJabW'],[8,'lowJabH'],[13,'lowJabH'],[33,'crouch']] },
        /* 空中：ふわっと長く出る */
        ja: { s:5, a:16, r:3, d:45, hs:14, bs:10, stop:7, kb:.5, over:1, air:1, hb:[-.2,.66,.15,1.1], sfx:'lt',
              k:[[0,'airKW'],[4,'wingH'],[24,'wingH']] },
        jb: { s:7, a:6, r:6, d:78, hs:18, bs:12, stop:9, kb:.8, over:1, air:1, hb:[.05,.82,.2,1.1], sfx:'md',
              k:[[0,'airKW'],[6,'airKH'],[19,'airKH']] },
        /* 必殺：(っ’-‘)╮ =͟͟͞͞🍣ﾌﾞｫﾝ 🍣を3連投 */
        spA:{ s:12, a:1, r:26, d:40, hs:14, bs:10, stop:7, kb:.6, boke:1, name:'(っ’-‘)╮ =͟͟͞͞🍣', sfx:'lt',
              proj:{ kind:'text', text:'🍣', size:.5, v:6.5, r:.25, y:1.15, life:70, multi:[0,7,14] },
              k:[[0,'onigW'],[11,'decoH'],[18,'decoW'],[25,'decoH'],[44,'guard']] },
        /* ↑必殺：(°д° )!! 顔文字のバリア。飛び道具は跳ね返し、殴られたら反撃 */
        spB:{ s:4, a:50, r:16, boke:1, counter:1, reflect:1, cmv:'kao', name:'(°д° )!!',
              k:[[0,'block'],[4,'block'],[54,'block'],[70,'guard']] },
        /* →必殺：回転寿司。床がベルトコンベアになって、2人とも流される（5秒） */
        spC:{ cost:2, s:26, a:1, r:22, boke:1, conveyor:300, convD:24, convEvery:36, name:'回転寿司',   // 36F ごとに皿が当たって 24（最大 8回＝192）
              k:[[0,'onigW'],[25,'orderH'],[40,'orderH'],[48,'guard']] },
        /* ↓必殺：(*´艸`) 照れて3秒透明になる */
        spD:{ cost:1, s:18, a:1, r:14, boke:1, clear:180, name:'(*´艸`)',
              k:[[0,'laughW'],[17,'laughW'],[28,'laughW'],[32,'guard']] }
      },
      kao:   { d:90, hs:20, bs:0, stop:14, kb:2, unblock:1, gag:'fly', pop:'(°д° )!!', sfx:'hv' }
    },

    /* しわす：多言語のバリキャリ。相手を動かす。呼び寄せる、帰らせる、縮める */
    shiwasu: {
      name:'しわす', role:'バリキャリ', one:'言語ごとに飛び方が変わる。電話で呼び寄せ、「またね👋」で帰らせ、「カワイイ」で縮める', col:'#f5b3c8', ai:'keep',
      walkF:2.2, walkB:1.9, jumpV:7.3, jumpVx:2.7, hpMul:1.0, H:1.68,
      tsukLine:['Sorry, 何？','そそ、それはない'], winLine:['またね👋','ナイギフ〜!','カワイイ〜❤'],
      moves: {
        a5: { s:4, a:3, r:8, d:36, hs:13, bs:10, stop:6, kb:.55, hb:[.1,.8,1.1,1.55], cancel:1, sfx:'lt', name:'Sorry',
              k:[[0,'jabW'],[3,'jabH'],[8,'jabH'],[14,'guard']] },
        a2: { s:5, a:3, r:8, d:30, hs:12, bs:9, stop:6, kb:.5, low:1, hb:[.1,.7,0,.36], cancel:1, sfx:'lt', crouch:1,
              k:[[0,'lowJabW'],[4,'lowJabH'],[9,'lowJabH'],[16,'crouch']] },
        /* 強：スマホの角で叩く */
        b5: { s:9, a:4, r:18, d:90, hs:20, bs:14, stop:12, kb:1.2, hb:[.1,1.0,.45,1.7], cancel:1, sfx:'md', names:['Bonjour!','Ciao!','Hola!','你好!','Hello!','Danke!'], phone:1,
              k:[[0,'phW'],[8,'phH'],[14,'phH'],[31,'guard']] },
        b2: { s:9, a:4, r:20, d:75, hs:18, bs:12, stop:9, kb:.8, low:1, kd:1, hb:[.1,1.0,0,.3], sfx:'md', crouch:1,
              k:[[0,'lowJabW'],[8,'lowJabH'],[13,'lowJabH'],[33,'crouch']] },
        ja: { s:5, a:10, r:3, d:55, hs:14, bs:10, stop:7, kb:.5, over:1, air:1, hb:[0,.66,.15,1.0], sfx:'lt',
              k:[[0,'airKW'],[4,'airKH'],[18,'airKH']] },
        jb: { s:7, a:6, r:6, d:82, hs:18, bs:12, stop:9, kb:.8, over:1, air:1, hb:[.05,.82,.2,1.1], sfx:'md', phone:1,
              k:[[0,'phW'],[6,'phH'],[19,'phH']] },
        /* 必殺：あいさつ。言語で飛び方が変わる（Hello! はまっすぐ速い、Ciao! は大きくゆっくり、Bonjour! は山なり） */
        spA:{ s:12, a:1, r:24, d:72, hs:20, bs:14, stop:10, kb:1.0, boke:1, kd:1, sfx:'md',
              proj:{ kind:'text', variants:[
                { text:'Hello!', size:.42, color:'#bfe6ff', v:7.5, r:.32, y:1.25, life:60 },
                { text:'Ciao!', size:.9, color:'#ffd1e3', v:2.2, r:.7, y:1.1, life:200 },
                { text:'Bonjour!', size:.5, color:'#ffe680', v:3.8, vy:6.5, g:12, r:.4, y:1.4, life:120 },
                { text:'你好！', size:.5, color:'#ff9a9a', v:4.8, r:.4, y:.35, life:90 } ] },
              k:[[0,'orderW'],[11,'orderH'],[22,'orderH'],[36,'guard']] },
        /* ↑必殺：ちょっと来て。電話で呼ぶと、相手が勝手に歩いて寄ってくる */
        spB:{ s:10, a:1, r:16, boke:1, pull:60, phone:1, line:'あ、ちょっと来て〜',
              k:[[0,'kakoW'],[9,'kakoW'],[20,'kakoW'],[26,'guard']] },
        /* →必殺：またね👋 相手が本当に画面の外へ帰っていく */
        spC:{ cost:2, s:26, a:1, r:22, boke:1, aura:'bye', name:'またね👋',
              k:[[0,'orderW'],[25,'byeH'],[40,'byeH'],[48,'guard']] },
        /* ↓必殺：カワイイ〜❤ 相手が縮む（攻撃も弱くなる） */
        spD:{ cost:1, s:18, a:1, r:22, boke:1, aura:'cute', name:'カワイイ〜❤',
              k:[[0,'bijoW'],[17,'cuteH'],[32,'cuteH'],[40,'guard']] }
      },
      bye:  { backD:200, d:20, hs:20, bs:0, stop:12, kb:0, boke:1, unblock:1, gag:'leave', range:3.2, pop:'またね〜', color:'#ffd1e3', sfx:'md' },
      cute: { d:20, hs:16, bs:0, stop:12, kb:0, boke:1, unblock:1, shrink:300, range:3.0, pop:'ちっちゃくなった', color:'#ffb3d9', sfx:'star' }
    },

    /* せき：社内のお姫様。本人は弱い。ナイトが10秒そばで守って戦う。お酒で強くなる */
    seki: {
      name:'せき', role:'社内のお姫様', one:'本人は弱い。ナイトが10秒そばで守って戦う。えらちぃで照れさせ、お酒で強くなる', col:'#d9b8dc', ai:'rush',
      walkF:1.8, walkB:1.6, jumpV:7.2, jumpVx:2.5, hpMul:.9, H:1.55, tool:{ kind:'bag', always:1 },
      tsukLine:['しらんけど','草'], winLine:['うれち','えらちぃ','あたしの勝ちなんや'],
      moves: {
        a5: { s:5, a:3, r:9, d:26, hs:12, bs:9, stop:6, kb:.5, hb:[.1,.8,1.0,1.45], cancel:1, sfx:'lt', name:'えいっ',
              k:[[0,'decoW'],[4,'decoH'],[9,'decoH'],[16,'guard']] },
        a2: { s:5, a:3, r:8, d:30, hs:12, bs:9, stop:6, kb:.5, low:1, hb:[.1,.7,0,.36], cancel:1, sfx:'lt', crouch:1,
              k:[[0,'lowJabW'],[4,'lowJabH'],[9,'lowJabH'],[16,'crouch']] },
        /* 強：ハンドバッグをぐるっと振り回す（前も後ろも当たる、出は遅い） */
        b5: { s:12, a:8, r:20, d:85, hs:20, bs:14, stop:12, kb:1.2, hb:[-.7,1.15,.5,1.5], cancel:1, sfx:'md', name:'ハンドバッグ',
              k:[[0,'bagW'],[11,'bagH'],[19,'bagF'],[40,'guard']] },
        b2: { s:9, a:4, r:20, d:70, hs:18, bs:12, stop:9, kb:.8, low:1, kd:1, hb:[.1,.95,0,.3], sfx:'md', crouch:1,
              k:[[0,'lowJabW'],[8,'lowJabH'],[13,'lowJabH'],[33,'crouch']] },
        ja: { s:5, a:10, r:3, d:55, hs:14, bs:10, stop:7, kb:.5, over:1, air:1, hb:[0,.66,.15,1.0], sfx:'lt',
              k:[[0,'airKW'],[4,'airKH'],[18,'airKH']] },
        jb: { s:7, a:6, r:6, d:78, hs:18, bs:12, stop:9, kb:.8, over:1, air:1, hb:[-.4,.9,.2,1.1], sfx:'md',
              k:[[0,'bagW'],[6,'bagH'],[19,'bagH']] },
        /* 必殺：しらんけど。ほかの人の飛び道具がランダムに出る */
        spA:{ s:14, a:1, r:24, boke:1, gacha:1, name:'しらんけど',
              k:[[0,'kitaW'],[13,'orderH'],[24,'orderH'],[38,'guard']] },
        /* ↑必殺：えらちぃ。褒められた相手が照れて動けない（照れさせるのはせきだけ） */
        spB:{ s:14, a:1, r:24, boke:1, aura:'erachi', name:'えらちぃ',
              k:[[0,'bijoW'],[13,'bijoH'],[30,'bijoH'],[38,'guard']] },
        /* →必殺：ナイト！ 10秒、ナイトがそばにいて守って戦う。もう一度でタックルして帰る */
        spC:{ cost:2, s:26, a:1, r:20, boke:1, bodyguard:600, name:'ナイト〜！',
              k:[[0,'orderW'],[10,'orderH'],[36,'orderH'],[48,'guard']] },
        /* ↓必殺：お酒。飲むと酔って、しばらく強くなる */
        spD:{ cost:1, s:18, a:1, r:22, boke:1, buff:'drunk', name:'ひっく',
              k:[[0,'kakoW'],[10,'kakoH'],[30,'kakoH'],[40,'guard']] }
      },
      drunkF:300, drunkDmg:1.5,
      erachi: { d:40, hs:20, bs:0, stop:12, kb:0, boke:1, unblock:1, gag:'daze', dazeF:60, range:2.6, pop:'照れる…', color:'#ffc1dc', sfx:'star' },
      knight: { model:'knight1', d:160, hs:24, bs:22, stop:16, kb:2.2, boke:1, gag:'wall', pop:'ナイト〜!?', sfx:'hv', speed:10 },
      knightHit: { d:45, hs:16, bs:12, stop:9, kb:.9, sfx:'md' }
    },

    /* まほろ（隠しキャラ）：何もしなくても強い。近くにいるだけでダメージ。空からハートが降る */
    mahoro: {
      name:'まほろ', role:'隠しキャラ', one:'近くにいるだけでキラキラのダメージ。あいさつで相手を操り、ハートの雨を降らせる', col:'#5a1f33', ai:'rush',
      walkF:2.5, walkB:2.1, jumpV:7.4, jumpVx:2.9, hpMul:1.0, H:1.84, tool:{ kind:'rose' },
      passive:{ range:1.1, every:18, d:6 },   // 【イケメンのオーラ】近くにいるだけで、この間隔でダメージ
      tsukLine:['無理しなくていいよ〜','僕がやっとくから〜'], winLine:['んゃゅょっ゛ー♡','おつかれ。僕がやっとくから〜','無理しなくていいよ'],
      moves: {
        a5: { s:3, a:3, r:7, d:34, hs:13, bs:10, stop:7, kb:.55, hb:[.1,.9,1.15,1.7], cancel:1, sfx:'lt', name:'さらっと', glint:1,
              k:[[0,'decoW'],[2,'decoH'],[7,'decoH'],[13,'guard']] },
        a2: { s:5, a:3, r:8, d:30, hs:12, bs:9, stop:6, kb:.5, low:1, hb:[.1,.7,0,.36], cancel:1, sfx:'lt', crouch:1,
              k:[[0,'lowJabW'],[4,'lowJabH'],[9,'lowJabH'],[16,'crouch']] },
        /* 強：薔薇。花びらが3回当たる */
        b5: { s:8, a:9, r:18, d:36, hs:14, bs:10, stop:6, kb:.4, hits:[3,3], hb:[.1,1.2,.9,1.8], cancel:1, sfx:'star', name:'薔薇', prop:1, petals:1,
              k:[[0,'roseW'],[7,'roseH'],[17,'roseH'],[35,'guard']] },
        b2: { s:9, a:4, r:20, d:75, hs:18, bs:12, stop:9, kb:.8, low:1, kd:1, hb:[.1,1.05,0,.3], sfx:'md', crouch:1,
              k:[[0,'lowJabW'],[8,'lowJabH'],[13,'lowJabH'],[33,'crouch']] },
        ja: { s:5, a:10, r:3, d:55, hs:14, bs:10, stop:7, kb:.5, over:1, air:1, hb:[0,.66,.15,1.0], sfx:'lt',
              k:[[0,'airKW'],[4,'airKH'],[18,'airKH']] },
        jb: { s:7, a:6, r:6, d:82, hs:18, bs:12, stop:9, kb:.8, over:1, air:1, hb:[.05,.9,.2,1.1], sfx:'md',
              k:[[0,'airKW'],[6,'airKH'],[19,'airKH']] },
        /* 必殺：んゃゅょっ゛ー♡ 当たると、相手が操作を奪われて同じあいさつを返す */
        spA:{ s:13, a:1, r:24, d:50, hs:20, bs:12, stop:10, kb:.4, boke:1, gag:'mimic', mimicF:60, sfx:'star',
              proj:{ kind:'text', text:'んゃゅょっ゛ー♡', size:.42, color:'#ffb3d9', v:4.2, r:.42, y:1.3, life:120 },
              k:[[0,'bijoW'],[12,'byeH'],[22,'byeH'],[36,'guard']] },
        /* ↑必殺：無理しなくていいよ。体力が戻る */
        spB:{ cost:1, s:18, a:1, r:24, boke:1, buff:'heal', heal:150, line:'無理しなくていいよ',
              k:[[0,'bijoW'],[17,'bijoH'],[32,'bijoH'],[42,'guard']] },
        /* →必殺：僕がやっとくから〜 さらっと背後へ回って一撃 */
        spC:{ s:14, a:4, r:30, d:100, hs:24, bs:16, stop:14, kb:1.8, boke:1, warp:1, gag:'wall', pop:'いつの間に!?', hb:[.0,1.0,.8,1.7], name:'僕がやっとくから〜', sfx:'hv',
              k:[[0,'decoW'],[12,'yeiW'],[14,'yeiH'],[22,'yeiH'],[44,'guard']] },
        /* ↓必殺：モテ期。5秒間ハートが降る。相手に当たるとダメージ、まほろに当たると回復 */
        spD:{ cost:2, s:30, a:1, r:24, boke:1, hearts:300, heartEvery:6, heartW:4, heartD:20, heartHeal:8, name:'モテ期',   // 6F ごとに1個、相手を中心に幅 4m。1個 20。動かない相手に全部で約200が目安
              k:[[0,'bijoW'],[29,'kitaH'],[42,'kitaH'],[54,'guard']] }
      }
    }
  },

  /* 3本技の名前（始動は common.sp3 で全員共通。演出は fight/cine/<id>.js） */
  sp3Name: { kirari:'だいたい全部出ます', tanakappa:'御請求・複利', kunchi:'社長決裁', naa:'加工800%', marokichi:'特別監査', hihei:'再現100回', pekochi:'特上一周', shiwasu:'海外出張', seki:'姫の乾杯', mahoro:'全社モテ期' },

  /* 技の一覧（ひと休み →「技をみる」）。[技のキー, 技名, ひとこと]。必要なゲージの本数は技の cost から main.js が付ける。キーが無い行は操作のコツ。入力の表示とボケの印は main.js が付ける */
  cmds: {
    kirari:   [[null,'うごき','足が速い。体力は少なめ'],['a5','www','笑いながらはたく'],['b5','👏','巨大な手ではたく'],['spA','たらこおにぎり','巨大おにぎりを転がす'],['spC','社長命令です','くんちがタックルで乱入'],['spB','キラーン✨','極太ビーム。当たると星になる'],['spD','ナイギフ','箱を置く。触るとアフロ（自分も）'],['sp3','だいたい全部出ます','バッグの中身を全部出して山積みにして、爆発']],
    tanakappa:[[null,'大鎌','最初は持っていない。「後ほど送付致します」で届く。リーチが長い。ツッコまれると折れる'],['a5','名刺','名刺を投げる'],['b5','大鎌','当てると引き寄せて、鎌が伸びる。紙なので7回で折れる'],['spA','後ほど送付致します','請求書が落ちてくる。折れた大鎌も新品が届く'],['spC','あーーーー‼️','突進して連打。殴られると止まる'],['spB','⁉️','頭から生えて串刺し。出始めは無敵'],['spD','おもろい','何もしないのに相手が吹っ飛ぶ。ガードできない'],['sp3','御請求・複利','請求書が倍々に積み上がって、倒れてくる']],
    kunchi:   [[null,'体力','打たれ強い。動きは遅い'],['a5','きらん','軽くはたく'],['b5','社長椅子','椅子をぶん回す。上に強い'],['spA','すぎ家いこ','巨大な牛丼が転がる'],['spC','給料カット','相手の今の体力を 2割ちかく切る'],['spB','キタコレ‼️','時間が止まる。自分だけ動ける'],['spD','おやすぅー','寝て回復。殴られると寝返りで反撃'],['sp3','社長決裁','時間を止めて、相手の体力バーをハサミで切る']],
    naa:      [[null,'ダッシュ','前を2回すばやく押す。飛び道具をすり抜ける。ダッシュ中に必殺で、遠くまで届く投げ'],['a5','デコピン','とても速い'],['b5','ラリアット','大きく振る'],['spA','どっせい！','つかんで投げる。ガードできない'],['spC','WWWWWWWW','笑いながら体当たり。殴られても止まらない'],['spB','なーと申します。美女です。','名乗っている間に近づいた相手を投げる'],['spD','当方加工までがお化粧なので','巨大化する'],['sp3','加工800%','800% まで加工して巨大化。つまんで月まで投げる']],
    marokichi:[[null,'ステッキ','リーチが長い。体力は少し多め'],['a5','失礼','ステッキで突く。細くて長い'],['b5','紳士のたしなみ','ステッキを大きく振る'],['spA','寒いダジャレ','文字がゆっくり飛ぶ。当たると凍る'],['spC','幕末の志士、参る','黒船が突っこんでくる'],['spB','下ネタ（ピー）','相手の姿にモザイクがかかる'],['spD','監査','当たると、相手が最後に使った必殺技を差し押さえ'],['sp3','特別監査','凍らせて差押の札を貼り、黒船で粉砕']],
    hihei:    [[null,'ツッコミ','受付がほかの人より長い'],['a5','コラ‼️','いちばん速い。連打でつながる'],['b5','なんでやねん','半歩踏み込んでコントローラーで叩く。遠くまで届く。再現待ちの相手はガードできない'],['spA','フルオートあかんよー！','突進して連打'],['spC','コントローラー投げ','当たると目の前まで巻き取って「再現お願いします」（戻りで当てると長い）。その間、相手の技は全部ボケ。ツッコむと「デバック完了です」'],['spB','オートツッコミ','4秒間、相手のボケに勝手にツッコむ'],['spD','せやな〜','殴られても耐えて、倍返し'],['sp3','再現100回','同じ瞬間を 100 回くり返してから一閃']],
    pekochi:  [[null,'ジャンプ','ふわふわ浮く'],['a5','あ、あの…','そっとつつく'],['b5','はたく','羽ではたく。上に広い'],['spA','🍣','おすしを3連投'],['spC','回転寿司','床が流れて、2人とも流される。流れてくる皿が相手に当たる'],['spB','(°д° )!!','飛び道具を跳ね返す。殴られたら反撃'],['spD','(*´艸`)','照れて3秒透明になる。透明からの一撃は1.5倍'],['sp3','特上一周','相手を皿に乗せてレーンを一周、最後に巨大🍣']],
    shiwasu:  [[null,'うごき','くせがなく、足が速い'],['a5','Sorry','軽くはたく'],['b5','スマホの角','スマホの角で叩く'],['spA','あいさつ','出すたびに言語が変わって、飛び方も変わる'],['spC','またね👋','相手が画面の外へ帰っていく。戻ってきた瞬間に 200'],['spB','ちょっと来て','相手が勝手に歩いて寄ってくる'],['spD','カワイイ〜❤','相手が縮んで、攻撃も弱くなる。縮んだ相手は受けるダメージが増える'],['sp3','海外出張','相手を地球一周の出張に行かせる']],
    seki:     [[null,'体力','少ない。ナイトを呼んで戦う'],['a5','えいっ','軽くはたく'],['b5','ハンドバッグ','ぐるっと振り回す。前も後ろも当たる'],['spA','しらんけど','ほかの人の飛び道具がランダムに出る'],['spC','ナイト〜！','10秒、ナイトがそばで守って戦う'],['spB','えらちぃ','褒められた相手が照れて動けない'],['spD','ひっく','お酒を飲んで、しばらく強くなる'],['sp3','姫の乾杯','ナイト 8 人でピンボール、最後はバッグ']],
    mahoro:   [[null,'キラキラ','近くにいるだけで相手にダメージ'],['a5','さらっと','速くて長い'],['b5','薔薇','花びらが3回当たる'],['spA','んゃゅょっ゛ー♡','当たると相手が操られる'],['spC','僕がやっとくから〜','背後へ回って一撃'],['spB','無理しなくていいよ','体力が戻る'],['spD','モテ期','ハートが降る。相手にはダメージ、自分は回復。ツッコまれると終わる'],['sp3','全社モテ期','全社員が殺到して、通り道の相手を踏んでいく']]
  },

  /* CPU（ふつう）。反応の遅れは人間らしさ。強い CPU は守りより攻め */
  cpu: { react:12, reactVar:18, miss:.06, bokeDare:1, tsukChance:.3, guardChance:.6, antiAir:.45, jumpIn:.006, approach:.8,
         punish:.85, combo:.85, projGuard:.85, sp3Punish:.85, sp3Raw:.006, sp2Punish:.5, sp1Mix:.45, sp1Save:.2, glowFull:.3, readGlow:.03 }   // reactVar：反応の遅れのばらつき（12〜30F）miss：押し損じ bokeDare：大技を出す度胸（大きいほど返されても出す）
};
/* CPU の強さ（ひとりで遊ぶ）。つよい＝上の cpu そのまま。react は反応の遅れ、miss は押し損じ、aggr は手数、escape はハメ抜けの頻度 */
(function(D){ var c = D.cpu;
  D.cpuLv = {
    easy:   Object.assign({}, c, { react:24, reactVar:22, miss:.22, tsukChance:.08, guardChance:.25, antiAir:.12, aggr:.5,  escape:.35, punish:.35, combo:.35, projGuard:.4, sp3Punish:.25, sp3Raw:.002, sp2Punish:.15, sp1Mix:.25, glowFull:.08, readGlow:.002 }),
    normal: Object.assign({}, c, { react:17, reactVar:20, miss:.12, tsukChance:.18, guardChance:.42, antiAir:.28, aggr:.75, escape:.7,  punish:.6, combo:.6, projGuard:.65, sp3Punish:.55, sp3Raw:.004, sp2Punish:.35, sp1Mix:.35, glowFull:.18, readGlow:.012 }),
    hard:   c
  };
  D.cpuLvName = { easy:'よわい', normal:'ふつう', hard:'つよい' };
})(window.FIGHT_DATA);
/* 3本技の始動を全員に配る */
(function(D){ Object.keys(D.chars).forEach(function(id){ D.chars[id].moves.sp3 = Object.assign({}, D.common.sp3, { name:D.sp3Name[id] || '決裁' }, D.chars[id].sp3 || {}); }); })(window.FIGHT_DATA);
