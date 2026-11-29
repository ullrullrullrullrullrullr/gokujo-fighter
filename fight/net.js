/* 極上ファイター — net.js（通信の通り道）  window.FIGHT_NET
 *
 *   FIGHT_NET.open(code, role, handlers) → Promise<{ kind, sendU(m), sendR(m), close() }>
 *     role      'host'（部屋をつくる）/ 'guest'（部屋にはいる）
 *     handlers  onState(文)  … つながるまでの様子
 *               onPeer()     … 相手とつながった
 *               onMsg(m)     … 相手から届いた
 *               onClose(文)  … 切れた
 *     sendU  届かなくてもよい・順番も問わない（毎フレームの入力。速さ優先）
 *     sendR  必ず届く・順番どおり（選手選びや開始の合図）
 *   kind
 *     'rtc'    端末どうしを直接つなぐ（WebRTC）。最初の橋渡しだけ Firebase を使う
 *     'relay'  直接つながらなかったとき。Firebase を通して中継する（遅い）
 *     'bc'     同じ端末のタブどうし（確認用。?net=bc&lag=60&jit=20&loss=5 で、わざと遅らせたり落としたりできる）
 */
(function(){
'use strict';
/* いまは人生スロット・人生すごろくと同じ Firebase のプロジェクトを使い回している（置き場所は jinsei/fg-合言葉）。分けるときはこの値を差し替える */
var FIREBASE_CONFIG = {
  apiKey: "AIzaSyDqWoHcODF14KdVuY4C5kiF74hbvPRwr1w",
  authDomain: "gokujoslotbattle.firebaseapp.com",
  databaseURL: "https://gokujoslotbattle-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "gokujoslotbattle",
  appId: "1:192381314910:web:584b07ca35f458d1fd11cf"
};
var PARAM = {
  ice:[{ urls:['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }],
  gatherMs:2500,     // 【経路集めを待つ時間】
  directMs:9000,     // 【直接つなぐのを待つ時間】これを過ぎたら中継に切り替える
  staleMs:6*3600*1000   // 【古い部屋】これより前に作られた部屋は無視する
};
var Q = new URLSearchParams(location.search);
var NORTC = !window.RTCPeerConnection || Q.get('relay') === '1';   // ?relay=1 で、わざと中継にする（確認用）
function script(src){ return new Promise(function(ok, ng){ var e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = function(){ ng(new Error('読みこみ失敗')); }; document.head.appendChild(e); }); }
function fb(){
  return (window.firebase && firebase.database ? Promise.resolve() : script('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js').then(function(){ return script('https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js'); }))
    .then(function(){ if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG); return firebase.database(); });
}

/* ---- 確認用：同じ端末のタブどうし。遅れ・ゆらぎ・取りこぼしを作れる ---- */
function openBC(code, role, H){
  var bc = new BroadcastChannel('gokujo-fight-' + code), lag = +Q.get('lag') || 0, jit = +Q.get('jit') || 0, loss = (+Q.get('loss') || 0)/100, peer = false, closed = false, rAt = 0, timer = null;
  var tr = { kind:Q.get('relaysim') ? 'relay' : 'bc',
    sendU:function(m){ if (closed || Math.random() < loss) return; var d = lag + Math.random()*jit; if (d <= 0) bc.postMessage({ u:m }); else setTimeout(function(){ if (!closed) bc.postMessage({ u:m }); }, d); },
    sendR:function(m){ if (closed) return; var at = Math.max(rAt, performance.now() + lag + Math.random()*jit); rAt = at + .01; var d = at - performance.now(); if (d <= 0) bc.postMessage({ r:m }); else setTimeout(function(){ if (!closed) bc.postMessage({ r:m }); }, d); },
    close:function(){ closed = true; clearInterval(timer); try { bc.close(); } catch (e){} } };
  function got(){ if (!peer){ peer = true; clearInterval(timer); H.onPeer(); } }
  bc.onmessage = function(e){ var d = e.data; if (!d || closed) return;
    if (d.hello){ if (role === 'host'){ bc.postMessage({ welcome:1 }); got(); } return; }
    if (d.welcome){ if (role === 'guest') got(); return; }
    if (d.u) H.onMsg(d.u); else if (d.r) H.onMsg(d.r); };
  if (role === 'guest'){ H.onState('部屋を探しています…'); timer = setInterval(function(){ bc.postMessage({ hello:1 }); }, 300); bc.postMessage({ hello:1 }); }
  else H.onState('相手を待っています…');
  return Promise.resolve(tr);
}

/* ---- 本番：WebRTC（橋渡しは Firebase）。直接つながらなければ Firebase で中継 ---- */
function gathered(pc){ return new Promise(function(ok){ if (pc.iceGatheringState === 'complete') return ok(); var t = setTimeout(ok, PARAM.gatherMs); pc.addEventListener('icegatheringstatechange', function(){ if (pc.iceGatheringState === 'complete'){ clearTimeout(t); ok(); } }); }); }
function openRTC(code, role, H){
  return fb().then(function(db){
    var room = db.ref('jinsei/fg-' + code), sig = room.child('sig'), mref = room.child('m'), closed = false, peer = false, me = Math.random().toString(36).slice(2, 10);
    var pc = null, chU = null, chR = null, direct = false, relay = false, fbTimer = null, relayQ = null, seqOut = 0, seqIn = 0, hold = {};
    var tr = { kind:'rtc',
      sendU:function(m){ if (closed) return; if (direct){ if (chU.readyState === 'open' && chU.bufferedAmount < 16000) try { chU.send(JSON.stringify(m)); } catch (e){} } else if (relay) mref.push({ f:me, u:JSON.stringify(m) }); },
      sendR:function(m){ if (closed) return; if (direct){ try { chR.send(JSON.stringify(m)); } catch (e){} } else if (relay) mref.push({ f:me, n:++seqOut, r:JSON.stringify(m) }); },
      close:function(){ closed = true; clearTimeout(fbTimer); try { sig.off(); if (relayQ) relayQ.off(); } catch (e){} try { if (pc) pc.close(); } catch (e){} if (role === 'host') try { room.remove(); } catch (e){} } };
    function up(){ if (peer || closed) return; peer = true; clearTimeout(fbTimer); H.onPeer(); }
    function deliver(s){ var m; try { m = JSON.parse(s); } catch (e){ return; } if (m && typeof m === 'object') H.onMsg(m); }
    function startRelay(){   // 直接つながらなかった：Firebase を通して送り合う
      if (relay || direct || closed) return; relay = true; tr.kind = 'relay';
      mref.limitToLast(1).once('value').then(function(last){
        var key = null; last.forEach(function(c){ key = c.key; });
        relayQ = key ? mref.orderByKey().startAfter(key) : mref;
        relayQ.on('child_added', function(c){ var d = c.val(); if (!d || d.f === me || closed) return;
          if (d.hi){ if (!peer){ mref.push({ f:me, hi:1 }); up(); } return; }
          if (d.u){ deliver(d.u); return; }
          if (d.r){ hold[d.n] = d.r; while (hold[seqIn + 1] !== undefined){ seqIn++; var s = hold[seqIn]; delete hold[seqIn]; deliver(s); } } });
        mref.push({ f:me, hi:1 });
      });
    }
    function makePC(){
      pc = new RTCPeerConnection({ iceServers:PARAM.ice });
      chU = pc.createDataChannel('u', { negotiated:true, id:0, ordered:false, maxRetransmits:0 });
      chR = pc.createDataChannel('r', { negotiated:true, id:1, ordered:true });
      var n = 0, open = function(){ if (++n < 2 || closed || relay) return; direct = true; tr.kind = 'rtc'; up(); };
      chU.onopen = open; chR.onopen = open;
      chU.onmessage = function(e){ deliver(e.data); }; chR.onmessage = function(e){ deliver(e.data); };
      pc.onconnectionstatechange = function(){ if (closed) return; if (direct && (pc.connectionState === 'failed' || pc.connectionState === 'closed')) H.onClose('相手との通信が切れました'); };
      chR.onclose = function(){ if (!closed && direct) H.onClose('相手との通信が切れました'); };
    }
    if (NORTC){ H.onState('このブラウザは直接つなげないので、中継でつなぎます…'); }
    if (role === 'host'){
      room.onDisconnect().remove();
      H.onState('部屋を作っています…');
      var first = room.remove();
      if (NORTC) return first.then(function(){ return sig.child('offer').set({ relay:1, t:Date.now(), id:me }); }).then(function(){ H.onState('相手を待っています…'); sig.child('answer').on('value', function(s){ if (s.val()) startRelay(); }); return tr; });
      makePC();
      return first.then(function(){ return pc.createOffer(); }).then(function(o){ return pc.setLocalDescription(o); }).then(function(){ return gathered(pc); }).then(function(){
        return sig.child('offer').set({ sdp:pc.localDescription.sdp, t:Date.now(), id:me });
      }).then(function(){
        H.onState('相手を待っています…');
        sig.child('answer').on('value', function(s){ var a = s.val(); if (!a || closed || tr._ans) return; tr._ans = 1;
          H.onState('相手が来ました。つないでいます…');
          if (a.relay){ startRelay(); return; }
          pc.setRemoteDescription({ type:'answer', sdp:a.sdp }).catch(function(){ startRelay(); });
          fbTimer = setTimeout(function(){ if (!direct) startRelay(); }, PARAM.directMs); });
        sig.child('relay').on('value', function(s){ if (s.val() && !direct) startRelay(); });
        return tr;
      });
    }
    H.onState('部屋を探しています…');
    return new Promise(function(ok, ng){
      var done = false, t = setTimeout(function(){ if (!done){ done = true; sig.child('offer').off(); ng(new Error('その合言葉の部屋が見つかりません')); } }, 8000);
      sig.child('offer').on('value', function(s){ var o = s.val(); if (!o || done) return; if (Date.now() - (o.t || 0) > PARAM.staleMs) return;
        done = true; clearTimeout(t); sig.child('offer').off();
        sig.child('answer').once('value').then(function(as){
          if (as.val()){ ng(new Error('その部屋はもう2人そろっています')); return; }
          H.onState('部屋が見つかりました。つないでいます…');
          if (o.relay || NORTC){ sig.child('answer').set({ relay:1, id:me }).then(function(){ startRelay(); ok(tr); }); return; }
          makePC();
          pc.setRemoteDescription({ type:'offer', sdp:o.sdp }).then(function(){ return pc.createAnswer(); }).then(function(a){ return pc.setLocalDescription(a); }).then(function(){ return gathered(pc); }).then(function(){
            return sig.child('answer').set({ sdp:pc.localDescription.sdp, id:me });
          }).then(function(){
            fbTimer = setTimeout(function(){ if (!direct){ sig.child('relay').set(1); startRelay(); } }, PARAM.directMs);
            sig.child('relay').on('value', function(s2){ if (s2.val() && !direct) startRelay(); });
            ok(tr);
          }).catch(ng);
        });
      });
    });
  });
}
function open(code, role, H){
  if (window.__fightTransport) return Promise.resolve(window.__fightTransport(code, role, H));
  if (Q.get('net') === 'bc'){ if (!window.BroadcastChannel) return Promise.reject(new Error('この環境では確認用の通信が使えません')); return openBC(code, role, H); }
  return openRTC(code, role, H);
}
window.FIGHT_NET = { open:open, PARAM:PARAM };
})();
