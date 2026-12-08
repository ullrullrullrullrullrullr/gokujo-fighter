// タイトルの登場演出は最初の1回だけ。キーかタップで即座に完成形へ（入力そのものは main.js がそのまま受ける）
(function(){
  var t = document.getElementById('title'); if (!t) return;
  function done(){ t.classList.add('seen'); }
  ['keydown','pointerdown'].forEach(function(ev){ window.addEventListener(ev, function(){ if (t.classList.contains('on')) done(); }, true); });
  t.addEventListener('animationend', function(e){ if (e.target.classList.contains('tbang')) done(); });
})();
