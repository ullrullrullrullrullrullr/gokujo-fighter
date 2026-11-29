/* 極上株式会社 — audio.js（効果音と BGM をすべて WebAudio でその場で合成する。音声ファイルなし・通信なし）
 * 2026-11 に、聞き比べで決めた改善案（もと audio-next.js）を本番にした。前の音は audio.js.bak-sound（= audio-old.js）。
 *
 * 出し方：
 *   ふつうに読むと window.GOKUJO_AUDIO に出る（ゲーム用）。
 *   <script src="game/audio.js" data-next="1"> と書くと window.AU_NEXT に出る（聞き比べページで、前の音と並べる用）。
 *
 * 新しく足した名前：SFX_NEW（場面ごとの音）、SFX_ALT（声をまねない案の候補。採用したものは本体の名前に入れ、
 * 前の声っぽい案は 名前_prev に残した）。「…ん？」の猶予の刻みは AU.sfx('clock', {dur}) / AU.sfx('clock_stop')。
 *
 * audio.js から変えたこと（くわしくは各 def の上の一言）：
 *   - のこぎり波・矩形波の生音をやめ、倍音を少しなだらかにした波（PeriodicWave）に置き換え（耳に刺さる高域を抑える）
 *   - 効果音の残響を 1.4 秒の畳み込みから、短いディレイ網の部屋鳴り（約 0.25 秒）に変更（アタック強め、残響ほどほど）
 *   - 音量の基準を「ピーク」から「体感の大きさ（K 特性つき 100ms の最大）」に変更し、プレイヤーへの影響度で段をつけた
 *   - 頻繁に鳴る音（足音・心音・カーソル・ハリセンなど）は毎回、音程と音色を少しずらす
 *   - BGM を下げる（ダッキング）を重ねがけできるようにした（小さな音が大きな音のダッキングを解かない）
 *   - BGM の 2〜4kHz を少しへこませ、効果音の通り道をあける
 */
(function () {
  'use strict';

  var AC = window.AudioContext || window.webkitAudioContext;
  var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;

  // ---- 計測で決めた補正値（_audio-test.html の「CAL をコピー」で更新） ----
  // ---- 計測で決めた補正値（sound-compare の計測で更新。目標は def の「体感の目標dB」） ----
  var CAL = {
    sfx: {
      step: 3.35, step_heavy: 0.3802, harisen_swing: 2.541, harisen: 0.7674, harisen_whiff: 2.154, stars: 0.8626, gasp: 0.5188,
      doubt: 0.9261, goma_try: 0.9605, goma_ok: 0.6892, goma_half: 0.843, blush: 0.8398, fan: 2.6, combo_up: 1.086, touch_kata: 1,
      touch_te: 1.043, touch_hug: 1.148, heart_tick: 0.3898, heart_up: 0.7039, release: 1.161, perfect: 0.5559, good: 0.7762,
      confirm: 0.5119, cancel: 0.5309, cursor: 0.6918, peel: 1.479, whistle_fall: 0.2441, tarai: 0.4416, laugh: 0.5689, crowd_ushiro: 0.3795,
      chime: 0.3589, cutin: 0.3589, explosion: 0.4624, slip: 0.1816, bounce: 0.4624, door: 0.7079, elevator_ding: 0.1995,
      sword_clang: 0.4074, blackout: 0.4169, alarm: 0.3162, camera_shutter: 0.7674, buzz: 0.3162, bad: 0.4519, rumor_up: 0.7328,
      badend: 0.6918, unlock: 0.2884 },
    bgm: {
      title: 0.182, lunch: 0.3508, evening: 0.2089, confession: 0.2884, event: 0.2371, result: 0.3126, badend: 0.1799 }
  };
  // 声をまねない案（laugh_a など。下の「声をまねない案」）の補正値。同じ測り方で目標 dB に合わせた
  var CAL_ALT = {
    clock_tick: 0.7161,
    laugh_a: 0.2226, laugh_b: 0.3966, laugh_c: 0.3126, crowd_ushiro_a: 0.2478, crowd_ushiro_b: 0.955, crowd_ushiro_c: 0.5559,
    gasp_a: 0.5559, gasp_b: 0.5495, rumor_up_a: 0.5188, rumor_up_b: 0.5888, goma_try_a: 0.7674, goma_try_b: 0.7286,
    goma_ok_a: 0.6839, goma_ok_b: 0.631, goma_half_a: 0.9333, blush_a: 0.7792 };
  Object.keys(CAL_ALT).forEach(function (k) { CAL.sfx[k] = CAL_ALT[k]; });
  var BGM_RMS_TARGET = -26;   // （audio.js の名残。計測ページの表示用）
  var BGM_PEAK_MAX = -8;
  // BGM の体感（K 特性つき、曲全体）。audio.js とほぼ同じ大きさ。昼休み（遊んでいる間）と結果は少し控えめにして効果音をあける
  var BGM_LOUD_TARGET = { title: -25, lunch: -28, evening: -25, confession: -25, event: -25, result: -27, badend: -25 };
  var CAL_BGM_DEFAULT = 0.3;

  // ---- 乱数（計測を再現できるように種つき） ----
  var _s = 1;
  function seed(n) { _s = (n >>> 0) || 1; }
  function rnd() {
    _s = (_s + 0x6D2B79F5) | 0;
    var t = Math.imul(_s ^ (_s >>> 15), 1 | _s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function rr(a, b) { return a + (b - a) * rnd(); }
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  // ---- 共有バッファ（ノイズ・残響・レコードのプチプチ） ----
  var BUF = {};
  function buffers(ctx) {
    var sr = ctx.sampleRate, b = BUF[sr], i, ch, d;
    if (b) return b;
    seed(424242);
    b = BUF[sr] = {};
    b.noise = ctx.createBuffer(1, sr * 2, sr);
    d = b.noise.getChannelData(0);
    for (i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;

    // 残響：減衰するノイズ。後ろほど高域を落とす。小さめの部屋（オフィスのスタジオ感）
    var n = Math.floor(sr * 1.4);
    b.ir = ctx.createBuffer(2, n, sr);
    for (ch = 0; ch < 2; ch++) {
      d = b.ir.getChannelData(ch);
      var y = 0, pre = Math.floor(sr * 0.012);
      for (i = pre; i < n; i++) {
        var t = (i - pre) / sr;
        var k = 0.85 * Math.exp(-t / 0.4) + 0.12;
        y += ((rnd() * 2 - 1) * Math.exp(-t / 0.26) - y) * k;
        d[i] = y;
      }
      for (i = 0; i < 6; i++) {           // 初期反射
        var at = Math.floor(sr * rr(0.006, 0.045));
        d[at] += (rnd() < 0.5 ? -1 : 1) * rr(0.25, 0.6);
      }
    }

    n = sr * 3;
    b.crackle = ctx.createBuffer(1, n, sr);
    d = b.crackle.getChannelData(0);
    for (i = 0; i < n; i++) d[i] = (rnd() * 2 - 1) * 0.015;
    for (i = 0; i < 46; i++) {
      var p = Math.floor(rnd() * (n - 8)), a = rr(0.2, 1) * (rnd() < 0.5 ? -1 : 1);
      d[p] += a; d[p + 1] -= a * 0.6; d[p + 2] += a * 0.25;
    }
    return b;
  }

  // ---- ノードの小道具 ----
  function gain(R, v) { var g = R.ctx.createGain(); g.gain.value = v; return g; }
  function filt(R, type, f, q) {
    var x = R.ctx.createBiquadFilter();
    x.type = type; x.frequency.value = Math.min(f, R.ctx.sampleRate * 0.45); x.Q.value = q == null ? 0.7 : q;
    return x;
  }
  // のこぎり波・矩形波は、倍音を少しなだらかにした波に置き換える（生の波形は 4kHz 以上がきつい）。
  // 'rawsaw' / 'rawsquare' と書けば生の波形。
  function waves(ctx) {
    if (ctx._gkWaves) return ctx._gkWaves;
    function mk(odd, roll) {
      var N = 64, re = new Float32Array(N + 1), im = new Float32Array(N + 1);
      for (var n = 1; n <= N; n++) {
        if (odd && n % 2 === 0) continue;
        im[n] = (1 / n) / (1 + Math.pow(n / roll, 2));
      }
      return ctx.createPeriodicWave(re, im);
    }
    try { ctx._gkWaves = { sawtooth: mk(false, 14), square: mk(true, 15) }; } catch (e) { ctx._gkWaves = {}; }
    return ctx._gkWaves;
  }
  function osc(R, type, f, t0, t1, det) {
    var o = R.ctx.createOscillator(), w = (type === 'sawtooth' || type === 'square') && waves(R.ctx)[type];
    if (w) o.setPeriodicWave(w);
    else o.type = type === 'rawsaw' ? 'sawtooth' : type === 'rawsquare' ? 'square' : type;
    o.frequency.setValueAtTime(f, t0);
    if (det) o.detune.value = det;
    o.start(t0); o.stop(t1);
    return o;
  }
  function noise(R, t0, t1) {
    var s = R.ctx.createBufferSource();
    s.buffer = R.noise; s.loop = true;
    s.start(t0, rnd() * 1.7); s.stop(t1);
    return s;
  }
  function panner(R, v) {
    if (!R.ctx.createStereoPanner) return gain(R, 1);
    var p = R.ctx.createStereoPanner(); p.pan.value = v; return p;
  }
  function perc(param, t, peak, a, d) {
    param.setValueAtTime(0.0001, t);
    param.linearRampToValueAtTime(Math.max(peak, 0.0002), t + a);
    param.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function trap(param, t, peak, a, dur, r) {
    var hold = Math.max(t + a, t + dur - r);
    param.setValueAtTime(0, t);
    param.linearRampToValueAtTime(peak, t + a);
    param.setValueAtTime(peak, hold);
    param.linearRampToValueAtTime(0, hold + r);
  }
  // 減衰する純音。返した osc の frequency にグライドを足せる
  function ping(R, out, t, f, peak, dec, type, a) {
    a = a || 0.002;
    var o = osc(R, type || 'sine', f, t, t + a + dec + 0.03), g = gain(R, 0);
    perc(g.gain, t, peak, a, dec);
    o.connect(g); g.connect(out);
    return o;
  }
  // フィルターを通したノイズの一発。返したフィルターの frequency を動かせる
  function burst(R, out, t, peak, dec, ftype, ff, q, a) {
    a = a || 0.001;
    var n = noise(R, t, t + a + dec + 0.03), f = filt(R, ftype, ff, q), g = gain(R, 0);
    perc(g.gain, t, peak, a, dec);
    n.connect(f); f.connect(g); g.connect(out);
    return f;
  }
  function bellTone(R, out, t, f, v, dec) {
    ping(R, out, t, f, 0.5 * v, dec);
    ping(R, out, t, f * 2, 0.12 * v, dec * 0.5);
    ping(R, out, t, f * 2.76, 0.13 * v, dec * 0.4);
    ping(R, out, t, f * 5.4, 0.03 * v, dec * 0.18);   // audio.js は 0.06（高すぎる倍音を半分に）
  }

  // ---- 改善版で足した小道具 ----
  // 軽い歪み（tanh）。芯を太くして小さいスピーカーでも聞こえるようにする
  var CURVES = {};
  function drive(R, k) {
    var sh = R.ctx.createWaveShaper(), key = k.toFixed(2);
    if (!CURVES[key]) {
      var n = 1025, c = new Float32Array(n), nk = Math.tanh(k);
      for (var i = 0; i < n; i++) { var x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / nk; }
      CURVES[key] = c;
    }
    sh.curve = CURVES[key]; sh.oversample = '2x';
    return sh;
  }
  // 音程が落ちる胴鳴り（打撃の芯）。f0→f1 を dropT 秒で
  function thump(R, out, t, f0, f1, peak, dec, dropT) {
    var o = ping(R, out, t, f0, peak, dec, 'sine', 0.0008);
    o.frequency.exponentialRampToValueAtTime(f1, t + (dropT || dec * 0.6));
    return o;
  }
  // 帯域を絞ったノイズが f0→f1 へ動く（風切り・息）
  function sweep(R, out, t, f0, f1, q, peak, a, d, curveT) {
    var n = noise(R, t, t + a + d + 0.05), f = filt(R, 'bandpass', f0, q), g = gain(R, 0);
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + (curveT || a + d * 0.5));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    n.connect(f); f.connect(g); g.connect(out);
    return f;
  }
  // 木琴っぽい丸い粒（UI 用）。打った瞬間だけ少し高い
  function pok(R, out, t, f, peak, dec) {
    var o = ping(R, out, t, f * 1.5, peak, dec, 'sine', 0.001);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.012);
    ping(R, out, t, f * 3.98, peak * 0.12, dec * 0.25, 'sine', 0.0008);
    return o;
  }
  // やわらかい鈴（bellTone の高い倍音を減らしたもの）
  function softBell(R, out, t, f, v, dec) {
    ping(R, out, t, f, 0.55 * v, dec, 'sine', 0.0015);
    ping(R, out, t, f * 2, 0.1 * v, dec * 0.45, 'sine', 0.0015);
    ping(R, out, t, f * 3.01, 0.05 * v, dec * 0.25, 'sine', 0.0015);
    ping(R, out, t, f * 0.5, 0.06 * v, dec * 0.5, 'sine', 0.004);
  }
  // 1 回ぶんの「jit」：毎回ちがう音程の倍率（セント）。p.j があればそれも掛ける
  function cents(c) { return Math.pow(2, c / 1200); }

  // ---- 人の声っぽいもの（笑い・ざわめき用）：のこぎり波＋息 → フォルマント2本 ----
  function voice(R, out, t0, t1, f0, pan) {
    var s = osc(R, 'sawtooth', f0, t0, t1), n = noise(R, t0, t1);
    var mix = gain(R, 1), sg = gain(R, 0.7), ng = gain(R, 0.12), nf = filt(R, 'highpass', 1800, 0.5);
    var f1 = filt(R, 'bandpass', 700, 4), f2 = filt(R, 'bandpass', 1200, 6), g2 = gain(R, 0.7);
    var amp = gain(R, 0), lp = filt(R, 'lowpass', 3800, 0.5), p = panner(R, pan);
    s.connect(sg); sg.connect(mix); n.connect(nf); nf.connect(ng); ng.connect(mix);
    mix.connect(f1); mix.connect(f2); f1.connect(amp); f2.connect(g2); g2.connect(amp);
    amp.connect(lp); lp.connect(p); p.connect(out);
    return { fr: s.frequency, f1: f1.frequency, f2: f2.frequency, amp: amp.gain, ng: ng.gain };
  }
  function syl(V, t, dur, a, f, F1, F2) {
    V.fr.setTargetAtTime(f, t, 0.015);
    V.f1.setTargetAtTime(F1, t, 0.02);
    V.f2.setTargetAtTime(F2, t, 0.02);
    V.amp.setTargetAtTime(a, t, 0.012);
    V.amp.setTargetAtTime(0, t + dur * 0.45, dur * 0.22);
  }

  // =====================================================================
  //  楽器（BGM と一部の効果音で共用）  I.name(R, out, t, note, dur, vel, x)
  // =====================================================================
  var I = {};

  I.brass = function (R, o, t, m, d, v) {
    var f = mtof(m), e = t + d + 0.12, lp = filt(R, 'lowpass', f * 1.5, 1.2), g = gain(R, 0);
    [-7, 7].forEach(function (c) {
      var s = osc(R, 'sawtooth', f * 0.975, t, e, c);
      s.frequency.exponentialRampToValueAtTime(f, t + 0.045);   // しゃくり上げ
      s.connect(lp);
    });
    var top = Math.min(f * (3.5 + 3 * v), 6500);
    lp.frequency.setValueAtTime(f * 1.5, t);
    lp.frequency.exponentialRampToValueAtTime(top, t + 0.04);
    lp.frequency.exponentialRampToValueAtTime(Math.max(f * 2.2, 400), t + 0.04 + Math.min(Math.max(d, 0.08), 0.5));
    var hold = t + Math.max(d, 0.05);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.32 * v, t + 0.022);
    g.gain.linearRampToValueAtTime(0.25 * v, hold);
    g.gain.linearRampToValueAtTime(0, hold + 0.07);
    lp.connect(g); g.connect(o);
  };

  I.trombone = function (R, o, t, m, d, v, x) {
    var f = mtof(m), bend = (x && x.bend) || 0, e = t + d + 0.2;
    var lp = filt(R, 'lowpass', f * 2, 3), g = gain(R, 0);
    var s = osc(R, 'sawtooth', f * 0.955, t, e), s2 = osc(R, 'square', f * 0.955, t, e), g2 = gain(R, 0.25);
    var lfo = osc(R, 'sine', 5.3, t, e), ld = gain(R, 0);
    ld.gain.setValueAtTime(0, t + 0.12);
    ld.gain.linearRampToValueAtTime(f * 0.014, t + 0.4);
    lfo.connect(ld);
    [s, s2].forEach(function (q) {
      q.frequency.exponentialRampToValueAtTime(f, t + 0.06);
      if (bend) {
        q.frequency.setValueAtTime(f, t + d * 0.35);
        q.frequency.exponentialRampToValueAtTime(f * Math.pow(2, bend / 12), t + d);
      }
      ld.connect(q.frequency);
    });
    lp.frequency.setValueAtTime(f * 2, t);
    lp.frequency.exponentialRampToValueAtTime(f * 5, t + 0.08);
    lp.frequency.exponentialRampToValueAtTime(f * (bend ? 1.3 : 3), t + d);   // ワウ…と閉じる
    trap(g.gain, t, 0.36 * v, 0.04, d + 0.12, 0.12);
    s.connect(lp); s2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(o);
  };

  I.pizz = function (R, o, t, m, d, v) {
    var f = mtof(m), e = t + 0.3, lp = filt(R, 'lowpass', f * 7, 1), g = gain(R, 0), g2 = gain(R, 0.35);
    var s = osc(R, 'triangle', f, t, e), s2 = osc(R, 'sawtooth', f, t, e);
    lp.frequency.setValueAtTime(Math.min(f * 7, 9000), t);
    lp.frequency.exponentialRampToValueAtTime(f * 1.8, t + 0.07);
    perc(g.gain, t, 0.5 * v, 0.003, 0.22);
    s.connect(lp); s2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(o);
  };

  I.pbass = function (R, o, t, m, d, v) {
    var f = mtof(m), e = t + 0.5, lp = filt(R, 'lowpass', f * 5, 1), g = gain(R, 0);
    var s = osc(R, 'triangle', f, t, e), s2 = osc(R, 'sawtooth', f, t, e), g2 = gain(R, 0.3);
    lp.frequency.setValueAtTime(f * 6, t);
    lp.frequency.exponentialRampToValueAtTime(f * 1.6, t + 0.1);
    perc(g.gain, t, 0.7 * v, 0.004, 0.4);
    s.connect(lp); s2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(o);
    ping(R, o, t, f, 0.4 * v, 0.4);
  };

  I.bass = function (R, o, t, m, d, v) {
    var f = mtof(m), e = t + d + 0.1, lp = filt(R, 'lowpass', f * 3.2, 0.8), g = gain(R, 0);
    var s = osc(R, 'sawtooth', f, t, e), s2 = osc(R, 'sine', f, t, e), g2 = gain(R, 0.9);
    trap(g.gain, t, 0.42 * v, 0.018, d + 0.06, 0.06);
    s.connect(lp); lp.connect(g); s2.connect(g2); g2.connect(g); g.connect(o);
  };

  I.pulse = function (R, o, t, m, d, v) {
    var f = mtof(m), e = t + d + 0.05, lp = filt(R, 'lowpass', f * 6, 4), g = gain(R, 0);
    var s = osc(R, 'square', f, t, e);
    lp.frequency.setValueAtTime(f * 7, t);
    lp.frequency.exponentialRampToValueAtTime(f * 1.6, t + Math.min(d, 0.16));
    trap(g.gain, t, 0.26 * v, 0.003, d, 0.03);
    s.connect(lp); lp.connect(g); g.connect(o);
  };

  I.marimba = function (R, o, t, m, d, v) {
    var f = mtof(m);
    ping(R, o, t, f, 0.6 * v, 0.32);
    ping(R, o, t, f * 4, 0.2 * v, 0.07);
    ping(R, o, t, f * 9.2, 0.06 * v, 0.025);
  };

  I.bell = function (R, o, t, m, d, v, x) {
    bellTone(R, o, t, mtof(m), v, (x && x.dec) || 1.0);
  };

  I.ep = function (R, o, t, m, d, v) {
    var f = mtof(m), e = t + d + 0.5, lp = filt(R, 'lowpass', 2800, 0.5), g = gain(R, 0);
    var c = osc(R, 'sine', f, t, e), mo = osc(R, 'sine', f, t, e), mg = gain(R, 0);
    mg.gain.setValueAtTime(f * 1.6 * v, t);
    mg.gain.exponentialRampToValueAtTime(f * 0.25, t + 0.35);
    mo.connect(mg); mg.connect(c.frequency);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.4 * v, t + 0.006);
    g.gain.setTargetAtTime(0.2 * v, t + 0.006, 0.2);
    g.gain.setTargetAtTime(0, t + Math.max(d, 0.05), 0.07);
    c.connect(lp); lp.connect(g); g.connect(o);
  };

  function padCore(R, t, m, d, v, cut) {
    var f = mtof(m), e = t + d + 0.9, lp = filt(R, 'lowpass', Math.min(f * 4, cut), 0.5), g = gain(R, 0), g2 = gain(R, 0.25);
    osc(R, 'sawtooth', f, t, e, -9).connect(lp);
    osc(R, 'sawtooth', f, t, e, 9).connect(lp);
    var s3 = osc(R, 'sawtooth', f * 2, t, e, 4); s3.connect(g2); g2.connect(lp);
    g.gain.setValueAtTime(0, t);
    g.gain.setTargetAtTime(0.16 * v, t, 0.1);
    g.gain.setTargetAtTime(0, t + d, 0.15);
    lp.connect(g);
    return g;
  }
  I.pad = function (R, o, t, m, d, v) { padCore(R, t, m, d, v, 2200).connect(o); };
  I.trem = function (R, o, t, m, d, v, x) {
    var g = padCore(R, t, m, d, v, 3200), hp = filt(R, 'highpass', 500, 0.5), tg = gain(R, 0.5), lg = gain(R, 0.5);
    var lfo = osc(R, 'sine', (x && x.rate) || 12, t, t + d + 0.9);
    lfo.connect(lg); lg.connect(tg.gain);
    g.connect(hp); hp.connect(tg); tg.connect(o);
  };

  I.sq = function (R, o, t, m, d, v) {
    var f = mtof(m), e = t + d + 0.05, lp = filt(R, 'lowpass', 3500, 0.7), g = gain(R, 0);
    var s = osc(R, 'square', f, t, e), lfo = osc(R, 'sine', 6, t, e), ld = gain(R, f * 0.006);
    lfo.connect(ld); ld.connect(s.frequency);
    trap(g.gain, t, 0.2 * v, 0.005, d, 0.03);
    s.connect(lp); lp.connect(g); g.connect(o);
  };

  I.lead = function (R, o, t, m, d, v) {
    var f = mtof(m), e = t + d + 0.15, g = gain(R, 0), g2 = gain(R, 0.35);
    var s = osc(R, 'sine', f, t, e), s2 = osc(R, 'triangle', f, t, e);
    var lfo = osc(R, 'sine', 5, t, e), ld = gain(R, 0);
    ld.gain.setValueAtTime(0, t + 0.18);
    ld.gain.linearRampToValueAtTime(f * 0.008, t + 0.45);
    lfo.connect(ld); ld.connect(s.frequency); ld.connect(s2.frequency);
    trap(g.gain, t, 0.3 * v, 0.03, d + 0.1, 0.1);
    s.connect(g); s2.connect(g2); g2.connect(g); g.connect(o);
  };

  I.siren = function (R, o, t, m, d, v) {
    var f = mtof(m), e = t + d + 0.05, lp = filt(R, 'lowpass', 1800, 2), g = gain(R, 0);
    var s = osc(R, 'sawtooth', f, t, e);
    s.frequency.exponentialRampToValueAtTime(f * 2, t + d);
    trap(g.gain, t, 0.18 * v, 0.05, d, 0.08);
    s.connect(lp); lp.connect(g); g.connect(o);
  };

  I.drum = function (R, o, t, key, d, v) {
    var s;
    switch (key) {
      case 'k':
        s = ping(R, o, t, 150, 0.9 * v, 0.22); s.frequency.exponentialRampToValueAtTime(48, t + 0.1);
        burst(R, o, t, 0.15 * v, 0.008, 'highpass', 1500, 0.7);
        break;
      case 's':
        burst(R, o, t, 0.55 * v, 0.13, 'bandpass', 1900, 0.6);
        burst(R, o, t, 0.3 * v, 0.09, 'highpass', 5000, 0.7);
        s = ping(R, o, t, 200, 0.35 * v, 0.07, 'triangle'); s.frequency.exponentialRampToValueAtTime(160, t + 0.06);
        break;
      case 'b':   // やわらかいスネア（ローファイ用）
        burst(R, o, t, 0.45 * v, 0.1, 'bandpass', 1200, 0.5, 0.003);
        ping(R, o, t, 180, 0.2 * v, 0.06, 'triangle');
        break;
      case 'h': burst(R, o, t, 0.28 * v, 0.035, 'highpass', 7500, 0.7); break;
      case 'o': burst(R, o, t, 0.28 * v, 0.22, 'highpass', 7500, 0.7); break;
      case 'r':
        ping(R, o, t, 820, 0.4 * v, 0.03); burst(R, o, t, 0.3 * v, 0.02, 'bandpass', 1800, 3);
        break;
      case 'w':
        ping(R, o, t, 1150, 0.45 * v, 0.045); ping(R, o, t, 2310, 0.15 * v, 0.02);
        break;
      case 'c':   // 指パッチン／手拍子
        burst(R, o, t, 0.35 * v, 0.02, 'bandpass', 1400, 1.5);
        burst(R, o, t + 0.011, 0.35 * v, 0.02, 'bandpass', 1400, 1.5);
        burst(R, o, t + 0.022, 0.5 * v, 0.11, 'bandpass', 1400, 1.5);
        break;
      case 'sh': burst(R, o, t, 0.22 * v, 0.05, 'bandpass', 6500, 1, 0.015); break;
      case 'lp':   // 緊張の低い脈（小さいスピーカーでも聞こえるよう 2 倍音つき）
        s = ping(R, o, t, 74, 0.9 * v, 0.16); s.frequency.exponentialRampToValueAtTime(46, t + 0.1);
        s = ping(R, o, t, 148, 0.3 * v, 0.07); s.frequency.exponentialRampToValueAtTime(96, t + 0.06);
        burst(R, o, t, 0.12 * v, 0.02, 'lowpass', 700, 0.7, 0.002);
        break;
      case 't':
        s = ping(R, o, t, 115, 0.8 * v, 0.55); s.frequency.exponentialRampToValueAtTime(85, t + 0.2);
        burst(R, o, t, 0.4 * v, 0.1, 'lowpass', 300, 0.7);
        break;
      case 'cr':
        burst(R, o, t, 0.4 * v, 1.1, 'highpass', 5500, 0.7); burst(R, o, t, 0.2 * v, 0.6, 'bandpass', 9000, 1);
        break;
      case 'vinyl':
        s = R.ctx.createBufferSource(); s.buffer = R.crackle; s.loop = true;
        var hp = filt(R, 'highpass', 800, 0.5), g = gain(R, 0);
        trap(g.gain, t, 0.12 * v, 0.02, d, 0.02);
        s.connect(hp); hp.connect(g); g.connect(o);
        s.start(t, rnd() * 2); s.stop(t + d + 0.05);
        break;
    }
  };

  // =====================================================================
  //  効果音
  //  def(name, 長さ秒, 体感の目標dB, BGMを下げる深さ0..1, 部屋鳴りの量, 合成)
  //  体感の目標 = K 特性をかけた 100ms の RMS の最大（dBFS）。ピークは -1 dBFS で頭打ち。
  //  段（プレイヤーへの影響度。桜井 032）。全体の大きさは audio.js の中央値（約 -16）にそろえ、段の差だけを変えた：
  //    -10 発覚・ハリセンの当たり
  //    -12 大きなギャグ（タライ・爆発・カットイン・解禁）・ふれあい大成功・ハグ
  //    -13 ふれあいの成立・♥・うわさ・「…ん？」
  //    -14 ごまかしの結果・結果発表・笑い声
  //    -16 空振り・ずっこけ・小道具
  //    -18 振り・言い訳・あおぐ・赤面
  //    -20 決定・取消　-24 カーソル・心音　-22 足音（ゲームは vol .25 で呼ぶので実際は -34）
  // =====================================================================
  var S = {}, SFX_NAMES = [], SFX_NEW = [];
  function def(name, dur, tgt, duck, rev, fn) { S[name] = { dur: dur, tgt: tgt, duck: duck, rev: rev, fn: fn }; SFX_NAMES.push(name); }
  function defNew(name, dur, tgt, duck, rev, fn) { def(name, dur, tgt, duck, rev, fn); SFX_NEW.push(name); }

  // 毎回のばらつき：c = 音程の幅（セント）、v = 音量の幅（dB）。頻繁な音ほど広く
  var JIT = {
    step: { c: 90, v: 2.5 }, step_heavy: { c: 50, v: 1.5 }, heart_tick: { c: 25, v: 1 }, cursor: { c: 45, v: 1 },
    confirm: { c: 15, v: 0.5 }, cancel: { c: 15, v: 0.5 }, harisen: { c: 70, v: 1 }, harisen_swing: { c: 90, v: 1.5 },
    harisen_whiff: { c: 60, v: 1 }, bounce: { c: 50, v: 1 }, slip: { c: 50, v: 1 }, combo_up: { c: 0, v: 0.5 },
    touch_kata: { c: 20, v: 0.5 }, touch_te: { c: 20, v: 0.5 }, touch_hug: { c: 15, v: 0.5 }, heart_up: { c: 20, v: 0.5 },
    gasp: { c: 35, v: 0.5 }, doubt: { c: 25, v: 0.5 }, fan: { c: 60, v: 1.5 }, goma_try: { c: 80, v: 1 },
    blush: { c: 50, v: 1 }, camera_shutter: { c: 30, v: 1 }, door: { c: 50, v: 1 }, stars: { c: 40, v: 0.5 },
    release: { c: 30, v: 0.5 }, goma_ok: { c: 15, v: 0.5 }, goma_half: { c: 15, v: 0.5 }, peel: { c: 60, v: 1 },
    laugh_a: { c: 25, v: 0.5 }, laugh_b: { c: 30, v: 0.5 }, laugh_c: { c: 20, v: 0.5 },
    crowd_ushiro_a: { c: 40, v: 1 }, crowd_ushiro_b: { c: 40, v: 1 }, crowd_ushiro_c: { c: 40, v: 1 }, gasp_a: { c: 35, v: 0.5 }, gasp_b: { c: 35, v: 0.5 },
    goma_try_a: { c: 60, v: 1 }, goma_try_b: { c: 60, v: 1 }, blush_a: { c: 50, v: 1 }
  };

  // ---------------- 足音 ----------------
  // 変更：かかとの「トン」（低い芯）＋つま先の「サッ」（帯域を絞ったこすれ）の2つに分け、毎回ずらす。
  // 1 秒に 5 回鳴るので、いちばん小さく、高域をきつくしない
  def('step', 0.14, -22, 0, 0.04, function (R, o, t, p) {
    var P = p.pitch, k = p.v % 4, lp = filt(R, 'lowpass', 2600, 0.7);   // じゅうたん：高域を落として耳に残らないように
    lp.connect(o); o = lp;
    thump(R, o, t, rr(190, 240) * P, rr(110, 130) * P, 0.13, 0.04, 0.03);
    burst(R, o, t + 0.004, 0.22, 0.03, 'lowpass', 600 * P, 0.7, 0.002);
    burst(R, o, t + rr(0.028, 0.05), rr(0.5, 0.7), rr(0.025, 0.04), 'bandpass', [820, 980, 720, 900][k] * P * rr(0.9, 1.1), 1.3, 0.004);
  });
  def('step_heavy', 0.28, -21, 0, 0.06, function (R, o, t, p) {
    var f = [85, 78, 92, 81][p.v % 4] * p.pitch, d = drive(R, 1.6), g = gain(R, 0.8);
    d.connect(g); g.connect(o);
    thump(R, d, t, f * 1.6, f * 0.55, 1, 0.18, 0.1);
    burst(R, d, t, 0.6, 0.08, 'lowpass', 260 * p.pitch, 0.7, 0.002);
    burst(R, o, t + 0.01, 0.12, 0.05, 'bandpass', 1400 * p.pitch, 1.5, 0.003);   // 床のきしみ
  });

  // ---------------- ハリセン ----------------
  // 新：振り。0.05 秒で当たるので、出だし 0.03 秒で山が来る短い風切り
  defNew('harisen_swing', 0.18, -18, 0, 0.05, function (R, o, t, p) {
    var P = p.pitch;
    sweep(R, o, t, 500 * P, 2800 * P, 1.3, 0.9, 0.025, 0.1, 0.07);
    sweep(R, o, t, 2500 * P, 6000 * P, 2, 0.25, 0.02, 0.06, 0.05);
  });
  // スパーン（当たり）。変更：
  //  ・紙の折り目が順に鳴る「パパパッ」（5 発、1 回ごとに間隔と高さが変わる）
  //  ・紙がビビる短いふるえ（38Hz で揺らした中域のノイズ）
  //  ・頭に当たる芯（210→70Hz の落とし込み）を軽く歪ませて太く
  //  ・主要部は 0.1 秒で終わる（ヒットストップ 7 フレーム = 0.117 秒の中）
  def('harisen', 0.42, -10, 0.55, 0.1, function (R, o, t, p) {
    var P = p.pitch, d = drive(R, 3.2), bus = gain(R, 0.75);
    d.connect(bus); bus.connect(o);
    burst(R, d, t, 1, 0.004, 'highpass', 1500, 0.7, 0.0003);                                   // パッ（最初の一撃）
    [0, 0.005, 0.011, 0.018, 0.027].forEach(function (dt, i) {                                 // 折り目
      burst(R, d, t + dt + rr(-0.0015, 0.0015), [1, 0.8, 0.62, 0.45, 0.3][i], rr(0.03, 0.045), 'bandpass', rr(1700, 3300) * P, 1.1, 0.0004);
    });
    var n = noise(R, t, t + 0.25), bp = filt(R, 'bandpass', 1300 * P, 0.8), am = gain(R, 0.5), lfo = osc(R, 'triangle', rr(34, 42), t, t + 0.25), lg = gain(R, 0.5), eg = gain(R, 0);
    lfo.connect(lg); lg.connect(am.gain);                                                     // 紙のビビり
    perc(eg.gain, t + 0.006, 0.9, 0.004, 0.12);
    n.connect(bp); bp.connect(am); am.connect(eg); eg.connect(d);
    thump(R, d, t, 230 * P, 80 * P, 0.5, 0.09, 0.045);                                         // 芯（低すぎるとスマホで消えるので控えめ）
    thump(R, d, t, 110 * P, 55 * P, 0.2, 0.11, 0.06);
    burst(R, d, t, 0.3, 0.03, 'highpass', 6500, 0.7, 0.0005);                                  // 空気
    // 採用（B の方向）：漫才のツッコミの高い「パーン！」。紙が張って鳴る高い響きを、折り目の直後に重ねる。
    // 響きは 0.08 秒で消える（ヒットストップ 0.117 秒の中）。叩かれた相手の声は入れない
    var hp = filt(R, 'highpass', 1800, 0.7); hp.connect(o);
    [2350, 3180, 4270].forEach(function (f, i) {
      ping(R, hp, t + 0.014, f * P * rr(0.97, 1.03), [0.3, 0.2, 0.12][i], [0.075, 0.06, 0.045][i], 'sine', 0.002);
    });
    burst(R, hp, t + 0.012, 0.7, 0.06, 'bandpass', 3000 * P, 3.5, 0.003);                      // パーン（張った紙の鳴り。最初の一撃と山を重ねない）
    burst(R, hp, t + 0.03, 0.35, 0.03, 'bandpass', 3600 * P, 3, 0.0005);                       // 2 発目の「ン」
  });
  // 新：空振り「スカッ」。風が抜けていって、しょんぼり下がる小さな笛。ツルッ（slip）とは別の音にした
  defNew('harisen_whiff', 0.5, -16, 0.15, 0.08, function (R, o, t, p) {
    var P = p.pitch;
    sweep(R, o, t, 2400 * P, 650 * P, 1.6, 0.9, 0.03, 0.22, 0.2);
    sweep(R, o, t, 900 * P, 3200 * P, 2.2, 0.3, 0.02, 0.1, 0.08);
    var s = ping(R, o, t + 0.12, 1050 * P, 0.22, 0.28, 'triangle', 0.02);
    s.frequency.exponentialRampToValueAtTime(400 * P, t + 0.4);
  });
  // 目から星。変更：1 オクターブ下げて（5kHz 以上の倍音が多すぎた）、粒ごとに少しずらす
  def('stars', 0.95, -17, 0, 0.15, function (R, o, t, p) {
    [0, 4, 7, 12, 7, 16, 12, 19].forEach(function (st, i) {
      var f = 880 * p.pitch * Math.pow(2, st / 12) * cents(rr(-8, 8)), tt = t + i * 0.072 + rr(0, 0.008);
      softBell(R, o, tt, f, 0.8 * (1 - i * 0.06), 0.22);
    });
  });

  // ---------------- 発覚 ----------------
  // 見ちゃった：息をのむ → 「ジャン！」。変更：
  //  ・2〜4kHz の細い「！」だけだったのを、胴鳴りの一撃＋不協和の和音の一撃＋「！」の鈴に重ねた
  //  ・出だしの息は 0.12 秒、そのあと 5ms で山（いちばん大事な音なのでアタック最速）
  def('gasp', 0.75, -10, 0.65, 0.12, function (R, o, t, p) {
    var P = p.pitch, n = noise(R, t, t + 0.16), bp = filt(R, 'bandpass', 700, 2.5), g = gain(R, 0);
    bp.frequency.setValueAtTime(700, t); bp.frequency.exponentialRampToValueAtTime(3000, t + 0.12);
    trap(g.gain, t, 0.45, 0.08, 0.13, 0.02);
    n.connect(bp); bp.connect(g); g.connect(o);
    var h = t + 0.12, d = drive(R, 2.6), bus = gain(R, 0.8);
    d.connect(bus); bus.connect(o);
    thump(R, d, h, 190 * P, 65 * P, 0.6, 0.24, 0.12);
    [58, 64, 69].forEach(function (m, i) {                                                     // B♭3・E4・A4（三全音＋長7度＝ドキッ）
      var f = mtof(m) * P, lp = filt(R, 'lowpass', 4200, 1.2), gg = gain(R, 0);
      [-8, 8].forEach(function (c) { osc(R, 'sawtooth', f, h, h + 0.5, c).connect(lp); });
      lp.frequency.setValueAtTime(4200, h); lp.frequency.exponentialRampToValueAtTime(700, h + 0.3);
      perc(gg.gain, h, 0.3, 0.003, 0.38);
      lp.connect(gg); gg.connect(d);
    });
    softBell(R, o, h + 0.005, 1568 * P, 0.9, 0.3);
    burst(R, o, h, 0.45, 0.16, 'highpass', 3500, 0.7, 0.0008);
  });

  // ---------------- ごまかし ----------------
  // 新：「…ん？」。今は「心音を低く＋ブブー」で、ブブーが“失敗”に聞こえていた。
  //  時間がゆっくりになる「ヒュゥン↓」＋「ぽ…ぽん↑」の問いかけの 2 音＋どきっとする胴鳴り
  defNew('doubt', 0.9, -13, 0.5, 0.15, function (R, o, t, p) {
    var P = p.pitch;
    var s = ping(R, o, t, 520 * P, 0.35, 0.42, 'triangle', 0.01);                             // 時間が伸びる
    s.frequency.exponentialRampToValueAtTime(190 * P, t + 0.4);
    sweep(R, o, t, 2400, 320, 1.2, 0.22, 0.02, 0.38, 0.38);
    thump(R, o, t, 95 * P, 48 * P, 0.8, 0.14, 0.08);
    pok(R, o, t + 0.1, 494 * P, 0.65, 0.16);                                                  // ぽ…
    var q = pok(R, o, t + 0.3, 659 * P, 0.8, 0.3);                                            // ぽん↑（語尾が上がる）
    q.frequency.setValueAtTime(659 * P, t + 0.32);
    q.frequency.exponentialRampToValueAtTime(784 * P, t + 0.52);
  });
  // 新：「ごまかす」を押した＝言い訳を言う「あわわ」（早口の 4 粒、毎回ちがう高さ）
  defNew('goma_try', 0.35, -18, 0, 0.06, function (R, o, t, p) {
    for (var i = 0; i < 4; i++) {
      var tt = t + i * 0.048 + rr(0, 0.01), f = rr(620, 1000) * p.pitch, s = ping(R, o, tt, f, 0.6, 0.05, 'sine', 0.003);
      s.frequency.exponentialRampToValueAtTime(f * rr(0.82, 1.2), tt + 0.045);
    }
  });
  // 新：納得「なんだ〜」。ほっと息が抜ける＋「ぽん・ぽわーん」（解決する和音）
  defNew('goma_ok', 0.95, -14, 0.35, 0.15, function (R, o, t, p) {
    var P = p.pitch;
    sweep(R, o, t, 1400, 380, 0.7, 0.28, 0.05, 0.35, 0.35);
    pok(R, o, t + 0.04, 784 * P, 0.6, 0.12);
    [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { softBell(R, o, t + 0.16 + i * 0.012, f * P, 0.55, 0.6); });
    ping(R, o, t + 0.16, 261.6 * P, 0.25, 0.45, 'sine', 0.02);
  });
  // 新：半信半疑「…ふーん？」。解決しない音程（三全音）で止まり、揺れる
  defNew('goma_half', 0.95, -14, 0.35, 0.15, function (R, o, t, p) {
    var P = p.pitch;
    pok(R, o, t, 698 * P, 0.6, 0.14);
    var s = osc(R, 'triangle', 494 * P, t + 0.15, t + 0.8), g = gain(R, 0), lfo = osc(R, 'sine', 5.5, t + 0.15, t + 0.8), lg = gain(R, 0);
    lg.gain.setValueAtTime(0, t + 0.25); lg.gain.linearRampToValueAtTime(494 * P * 0.025, t + 0.6);
    lfo.connect(lg); lg.connect(s.frequency);
    s.frequency.setValueAtTime(494 * P, t + 0.15); s.frequency.exponentialRampToValueAtTime(523 * P, t + 0.7);
    trap(g.gain, t + 0.15, 0.4, 0.02, 0.6, 0.18);
    s.connect(g); g.connect(o);
    ping(R, o, t + 0.15, 247 * P, 0.25, 0.5, 'sine', 0.02);
  });
  // 新：赤面「ぽっ」。下から上へ丸く上がる小さな粒＋ほわっとした息
  defNew('blush', 0.35, -18, 0, 0.1, function (R, o, t, p) {
    var P = p.pitch, s = ping(R, o, t, 420 * P, 0.7, 0.14, 'sine', 0.004);
    s.frequency.exponentialRampToValueAtTime(1050 * P, t + 0.07);
    ping(R, o, t + 0.05, 2100 * P, 0.1, 0.1, 'sine', 0.004);
    burst(R, o, t, 0.18, 0.08, 'lowpass', 1400, 0.7, 0.01);
  });
  // 新：あおぐ「パタパタ」。今は足音を高くしたもので代用していた。紙うちわの 4 回のはためき
  defNew('fan', 0.45, -18, 0, 0.05, function (R, o, t, p) {
    for (var i = 0; i < 4; i++) {
      var tt = t + i * 0.085 + rr(-0.006, 0.006), f = (i % 2 ? 620 : 760) * p.pitch * rr(0.9, 1.1);
      burst(R, o, tt, rr(0.7, 1), 0.045, 'bandpass', f, 0.9, 0.003);
      sweep(R, o, tt, 1800, 700, 1.2, 0.18, 0.01, 0.05, 0.05);
    }
  });

  // ---------------- ふれあい・♥ ----------------
  // 成立の「ぽわん♪」：泡がはじける低い粒＋やわらかい鈴＋きらめき。lv = 1 肩ポン、2 手つなぎ、3 ハグ
  function touchFx(R, o, t, P, lv, k) {
    var base = 659.25 * Math.pow(2, ([0, 2, 4, 7, 9][k % 5] + 12 * Math.floor(k / 5)) / 12) * P;
    var s = ping(R, o, t, 300 * P, 0.6, 0.06, 'sine', 0.002);                                  // ぽ
    s.frequency.exponentialRampToValueAtTime(560 * P, t + 0.04);
    softBell(R, o, t + 0.02, base, 0.85, 0.5);
    if (lv >= 2) softBell(R, o, t + 0.1, base * 1.5, 0.6, 0.55);
    if (lv >= 3) {
      softBell(R, o, t + 0.18, base * 2, 0.5, 0.7);
      var pg = gain(R, 0), lp = filt(R, 'lowpass', 1500, 0.5);                                  // ハグ：あたたかい和音がふくらむ
      [1, 1.26, 1.5].forEach(function (r) { osc(R, 'sawtooth', base * 0.5 * r, t, t + 1.1, rr(-6, 6)).connect(lp); });
      pg.gain.setValueAtTime(0, t); pg.gain.linearRampToValueAtTime(0.12, t + 0.25); pg.gain.linearRampToValueAtTime(0, t + 1.05);
      lp.connect(pg); pg.connect(o);
    }
    for (var i = 0; i < 2 + lv; i++) ping(R, o, t + 0.05 + rr(0, 0.18), rr(2600, 4200) * P, 0.07, 0.08, 'sine', 0.002);
  }
  // combo_up（ゲームは成立の瞬間に pitch = 1 + 背伸び段数で鳴らしている）。変更：細い 880Hz の三角波 → 上の「ぽわん♪」
  def('combo_up', 0.7, -13, 0.25, 0.15, function (R, o, t, p) { touchFx(R, o, t, 1, Math.min(3, 1 + p.k), Math.min(p.k, 14)); });
  // 新：段別の成立音（ゲームから段を渡せるようにするなら）
  defNew('touch_kata', 0.6, -14, 0.2, 0.15, function (R, o, t, p) { touchFx(R, o, t, p.pitch, 1, 0); });
  defNew('touch_te', 0.75, -13, 0.25, 0.15, function (R, o, t, p) { touchFx(R, o, t, p.pitch, 2, 0); });
  defNew('touch_hug', 1.15, -12, 0.35, 0.18, function (R, o, t, p) { touchFx(R, o, t, p.pitch, 3, 0); });

  // ふれているあいだの心音。変更：1.3kHz の「ピッ」の連打 → 低い「ドクン」（ドッ・クン）。
  // スマホのスピーカーでも聞こえるよう 2 倍音を足す。毎回少しずらす
  def('heart_tick', 0.32, -24, 0, 0.03, function (R, o, t, p) {
    var P = p.pitch;
    thump(R, o, t, 78 * P, 50 * P, 1, 0.09, 0.06);
    thump(R, o, t, 150 * P, 100 * P, 0.4, 0.06, 0.04);
    thump(R, o, t, 330 * P, 210 * P, 0.16, 0.035, 0.03);                                       // 小さいスピーカー用の「コ」
    burst(R, o, t, 0.12, 0.02, 'lowpass', 900, 0.7, 0.002);
    var t2 = t + rr(0.125, 0.14);
    thump(R, o, t2, 300 * P, 200 * P, 0.11, 0.03, 0.03);
    thump(R, o, t2, 68 * P, 46 * P, 0.7, 0.08, 0.05);
    thump(R, o, t2, 136 * P, 92 * P, 0.28, 0.05, 0.04);
  });
  // ♥がたまった（ふれあい成功）。変更：鈴を 1 オクターブ下げて 7〜14kHz の刺さりを消し、頭に「ぽ」を足した
  def('heart_up', 1.0, -13, 0.3, 0.15, function (R, o, t, p) {
    var P = p.pitch;
    ping(R, o, t, 400 * P, 0.5, 0.05, 'sine', 0.002).frequency.exponentialRampToValueAtTime(700 * P, t + 0.04);
    [659.25, 830.6, 987.8, 1318.5].forEach(function (f, i) { softBell(R, o, t + 0.02 + i * 0.065, f * P, i === 3 ? 1.1 : 0.85, i === 3 ? 0.6 : 0.4); });
    for (var i = 0; i < 4; i++) ping(R, o, t + 0.2 + rr(0, 0.25), rr(2600, 4000) * P, 0.06, 0.08, 'sine', 0.002);
  });
  def('release', 0.35, -17, 0, 0.08, function (R, o, t, p) {
    ping(R, o, t, 900 * p.pitch, 0.6, 0.14, 'triangle', 0.003).frequency.exponentialRampToValueAtTime(360 * p.pitch, t + 0.12);
    ping(R, o, t + 0.09, 600 * p.pitch, 0.4, 0.14, 'triangle', 0.003).frequency.exponentialRampToValueAtTime(260 * p.pitch, t + 0.22);
    burst(R, o, t, 0.25, 0.09, 'bandpass', 1100, 0.7, 0.01);
  });
  // 極上！・背伸び成功・（今は）ごまかし納得。変更：鈴を下げ、和音の下にあたたかい低音を足す
  def('perfect', 1.4, -12, 0.4, 0.18, function (R, o, t, p) {
    var P = p.pitch, ns = [784, 987.8, 1174.7, 1568];
    ns.forEach(function (f, i) { softBell(R, o, t + i * 0.055, f * P, 0.9, 0.3); });
    [1046.5, 1318.5, 1568, 2093].forEach(function (f) { softBell(R, o, t + 0.22, f * P, 0.55, 0.9); });
    ping(R, o, t + 0.22, 261.6 * P, 0.35, 0.8, 'sine', 0.01); ping(R, o, t + 0.22, 392 * P, 0.2, 0.7, 'sine', 0.01);
    for (var i = 0; i < 6; i++) ping(R, o, t + rr(0.25, 0.8), rr(2500, 4500), 0.07, 0.1);
  });
  def('good', 0.5, -14, 0.2, 0.15, function (R, o, t, p) {
    softBell(R, o, t, 1318.5 * p.pitch, 0.9, 0.3); softBell(R, o, t + 0.08, 1568 * p.pitch, 1, 0.35);
  });

  // ---------------- UI ----------------
  // 変更：三角波の「ピッ」→ 木琴っぽい丸い粒。決定は上がる 2 粒、取消は下がる 2 粒（短く、こもらせる）、カーソルは小さな 1 粒
  def('confirm', 0.25, -20, 0, 0.05, function (R, o, t, p) {
    pok(R, o, t, 784 * p.pitch, 0.6, 0.06); pok(R, o, t + 0.05, 1175 * p.pitch, 0.8, 0.12);
  });
  def('cancel', 0.25, -21, 0, 0.05, function (R, o, t, p) {
    var lp = filt(R, 'lowpass', 2200, 0.7); lp.connect(o);
    pok(R, lp, t, 587 * p.pitch, 0.7, 0.06); pok(R, lp, t + 0.055, 440 * p.pitch, 0.7, 0.1);
  });
  def('cursor', 0.08, -24, 0, 0.02, function (R, o, t, p) {
    pok(R, o, t, 1320 * p.pitch, 0.7, 0.03);
  });

  // 新：ゴシップ新聞をはがす「ビリッ」（今は slip を高くして代用）
  defNew('peel', 0.4, -16, 0.1, 0.06, function (R, o, t, p) {
    for (var i = 0; i < 9; i++) burst(R, o, t + i * 0.024 + rr(0, 0.006), rr(0.6, 0.9), rr(0.012, 0.02), 'bandpass', rr(1800, 4200) * p.pitch, 1.5, 0.001);
    sweep(R, o, t, 1500, 4000, 1, 0.3, 0.02, 0.2, 0.2);
  });

  // ---------------- ここから下は音の作りは audio.js のまま（音量の段だけ合わせた） ----------------
  def('whistle_fall', 1.0, -15, 0.2, 0.15, function (R, o, t, p) {
    var e = t + 0.97, f0 = 2600 * p.pitch, f1 = 420 * p.pitch;
    var s = osc(R, 'sine', f0, t, e), g = gain(R, 0), lfo = osc(R, 'sine', 6.5, t, e), ld = gain(R, 28);
    s.frequency.exponentialRampToValueAtTime(f1, t + 0.93);
    lfo.connect(ld); ld.connect(s.frequency);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.7, t + 0.03);
    g.gain.linearRampToValueAtTime(1, t + 0.8);
    g.gain.linearRampToValueAtTime(0, t + 0.95);
    s.connect(g); g.connect(o);
    var n = noise(R, t, e), bp = filt(R, 'bandpass', f0, 9), ng = gain(R, 0);   // 息
    bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + 0.93);
    trap(ng.gain, t, 0.5, 0.03, 0.95, 0.12);
    n.connect(bp); bp.connect(ng); ng.connect(o);
  });
  def('tarai', 3.2, -12, 0.6, 0.25, function (R, o, t, p) {
    var f0 = 176 * p.pitch, bus = gain(R, 0.75), e = t + 3.2;
    var ratio = [1, 1.51, 2.07, 2.83, 3.46, 4.41, 5.63, 7.12];
    var amp = [1, 0.7, 0.55, 0.5, 0.35, 0.3, 0.2, 0.15];
    var dec = [2.8, 2.4, 1.9, 1.5, 1.1, 0.8, 0.5, 0.35];
    ratio.forEach(function (r, i) {
      [1, 1.006].forEach(function (dt, j) {
        var f = f0 * r * dt, s = ping(R, bus, t, f * 1.03, amp[i] * (j ? 0.5 : 1) * 0.3, dec[i], 'sine', 0.001);
        s.frequency.exponentialRampToValueAtTime(f, t + 0.09);
      });
    });
    var lfo = osc(R, 'sine', 4.6, t, e), ld = gain(R, 0.22);    // わんわん揺れる
    ld.gain.setValueAtTime(0.22, t); ld.gain.linearRampToValueAtTime(0, t + 2.5);
    lfo.connect(ld); ld.connect(bus.gain); bus.connect(o);
    burst(R, o, t, 0.9, 0.05, 'bandpass', 1800 * p.pitch, 0.8, 0.0008);
    burst(R, o, t, 0.4, 0.02, 'highpass', 5000, 0.7, 0.0008);
    ping(R, o, t, 120 * p.pitch, 0.9, 0.12, 'sine', 0.001).frequency.exponentialRampToValueAtTime(55 * p.pitch, t + 0.1);
  });
  def('laugh', 2.6, -14, 0.35, 0.25, function (R, o, t) {
    for (var i = 0; i < 14; i++) (function (i) {
      var fem = i % 2, f0 = fem ? rr(210, 290) : rr(110, 165), sc = fem ? 1.17 : 1, hee = i % 5 === 4;
      var F1 = (hee ? 430 : 780) * sc * rr(0.93, 1.07), F2 = (hee ? 2050 : 1250) * sc * rr(0.93, 1.07);
      var V = voice(R, o, t, t + 2.6, f0, rr(-0.8, 0.8));
      function bout(start, n, lvl) {
        var rate = rr(4.3, 6.2);
        for (var k = 0; k < n; k++) {
          var ts = start + k / rate, f = f0 * (1.4 - 0.45 * k / n) * rr(0.97, 1.03);
          syl(V, ts, 1 / rate, lvl * (1 - 0.55 * k / n) * rr(0.75, 1), f, F1, F2);
          V.fr.setTargetAtTime(f * 0.85, ts + 0.05, 0.05);
        }
      }
      bout(t + (i < 4 ? rr(0, 0.04) : rr(0.02, 0.3)), 4 + Math.floor(rnd() * 5), 1);
      if (rnd() < 0.6) bout(t + rr(1.0, 1.4), 3 + Math.floor(rnd() * 3), 0.55);
    })(i);
  });
  def('crowd_ushiro', 3.0, -14, 0.4, 0.25, function (R, o, t) {
    var VOW = [[750, 1200], [320, 2200], [350, 1150], [480, 1900], [470, 850]], T = 1.9;
    for (var i = 0; i < 16; i++) {
      var fem = i % 2, f0 = fem ? rr(200, 280) : rr(105, 160), sc = fem ? 1.17 : 1;
      var V = voice(R, o, t, t + 3.0, f0, rr(-0.9, 0.9)), ts = t + rr(0, 0.25);
      while (ts < t + T - 0.1) {
        var d = rr(0.14, 0.28), prog = (ts - t) / T, vw = VOW[Math.floor(rnd() * 5)];
        syl(V, ts, d, (0.12 + 0.5 * Math.pow(prog, 1.7)) * rr(0.6, 1), f0 * rr(0.9, 1.12) * (1 + 0.15 * prog), vw[0] * sc, vw[1] * sc);
        ts += d * rr(0.9, 1.3);
      }
      var j = t + T + rr(-0.05, 0.07);
      syl(V, j, 0.13, 0.8, f0 * 1.2, 350 * sc, 1100 * sc);                       // う
      V.ng.setTargetAtTime(1.2, j + 0.12, 0.01); V.ng.setTargetAtTime(0.12, j + 0.2, 0.02);
      syl(V, j + 0.13, 0.13, 0.6, f0 * 1.3, 310 * sc, 2250 * sc);                // し
      var tr = j + 0.27;                                                          // ろー
      V.fr.setTargetAtTime(f0 * 1.35, tr, 0.02);
      V.fr.setTargetAtTime(f0 * 1.7, tr + 0.1, 0.12);
      V.fr.setTargetAtTime(f0 * 1.2, tr + 0.45, 0.15);
      V.f1.setTargetAtTime(480 * sc, tr, 0.02); V.f2.setTargetAtTime(860 * sc, tr, 0.02);
      V.amp.setTargetAtTime(1, tr, 0.015); V.amp.setTargetAtTime(0, tr + 0.4, 0.12);
    }
  });
  def('chime', 2.4, -15, 0.3, 0.25, function (R, o, t, p) {
    [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
      var tt = t + i * 0.28; f *= p.pitch;
      ping(R, o, tt, f, 0.8, 1.1); ping(R, o, tt, f * 2, 0.2, 0.5); ping(R, o, tt, f * 4.1, 0.07, 0.15);
    });
  });
  def('cutin', 0.95, -12, 0.6, 0.2, function (R, o, t) {
    var n = noise(R, t, t + 0.25), bp = filt(R, 'bandpass', 300, 1.5), g = gain(R, 0);
    bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(7000, t + 0.16);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.7, t + 0.15); g.gain.linearRampToValueAtTime(0, t + 0.2);
    n.connect(bp); bp.connect(g); g.connect(o);
    var h = t + 0.16;
    [3100, 4370, 5900, 7800].forEach(function (f, i) { ping(R, o, h, f, 0.35 - i * 0.06, 0.5 - i * 0.1, 'sine', 0.001); });
    ping(R, o, h, 140, 1, 0.18, 'sine', 0.001).frequency.exponentialRampToValueAtTime(50, t + 0.3);
    burst(R, o, h, 0.6, 0.03, 'highpass', 3000, 0.7, 0.0008);
  });
  def('explosion', 1.8, -12, 0.6, 0.2, function (R, o, t) {
    var f = burst(R, o, t, 1, 1.4, 'lowpass', 4000, 0.7, 0.003);
    f.frequency.setValueAtTime(4000, t); f.frequency.exponentialRampToValueAtTime(150, t + 1.2);
    ping(R, o, t, 95, 1, 0.7, 'sine', 0.002).frequency.exponentialRampToValueAtTime(28, t + 0.5);
    burst(R, o, t, 0.7, 0.04, 'highpass', 2500, 0.7, 0.0008);
    burst(R, o, t, 0.7, 1.2, 'lowpass', 120, 0.7, 0.05);
    for (var i = 0; i < 5; i++) burst(R, o, t + rr(0.25, 0.85), 0.15, 0.05, 'bandpass', rr(2000, 4200), 2);
  });
  def('slip', 0.35, -16, 0.2, 0.1, function (R, o, t, p) {
    var e = t + 0.26, g = gain(R, 0), g2 = gain(R, 0.4);
    var s = osc(R, 'sine', 320 * p.pitch, t, e), s2 = osc(R, 'triangle', 320 * p.pitch, t, e);
    [s, s2].forEach(function (q) { q.frequency.exponentialRampToValueAtTime(1900 * p.pitch, t + 0.2); });
    trap(g.gain, t, 0.8, 0.01, 0.24, 0.04);
    s.connect(g); s2.connect(g2); g2.connect(g); g.connect(o);
    burst(R, o, t, 0.3, 0.03, 'highpass', 5000, 0.7);
  });
  def('bounce', 0.5, -16, 0, 0.1, function (R, o, t, p) {
    var e = t + 0.47, g = gain(R, 0), g2 = gain(R, 0.2);
    var s = osc(R, 'sine', 150 * p.pitch, t, e), s2 = osc(R, 'triangle', 300 * p.pitch, t, e);
    var lfo = osc(R, 'sine', 11, t, e), ld = gain(R, 0), ld2 = gain(R, 2);
    s.frequency.exponentialRampToValueAtTime(300 * p.pitch, t + 0.06);
    s2.frequency.exponentialRampToValueAtTime(600 * p.pitch, t + 0.06);
    ld.gain.setValueAtTime(90 * p.pitch, t); ld.gain.linearRampToValueAtTime(0, t + 0.42);
    lfo.connect(ld); ld.connect(s.frequency); ld.connect(ld2); ld2.connect(s2.frequency);
    perc(g.gain, t, 1, 0.005, 0.42);
    s.connect(g); s2.connect(g2); g2.connect(g); g.connect(o);
  });
  def('door', 0.6, -17, 0.3, 0.15, function (R, o, t) {
    burst(R, o, t, 0.35, 0.01, 'highpass', 3000, 0.7);
    var h = t + 0.02;
    ping(R, o, h, 110, 1, 0.18, 'sine', 0.001).frequency.exponentialRampToValueAtTime(55, h + 0.12);
    burst(R, o, h, 0.8, 0.12, 'lowpass', 700, 0.7);
    burst(R, o, t + 0.05, 0.15, 0.08, 'bandpass', 2200, 3);
  });
  def('elevator_ding', 1.8, -17, 0.2, 0.2, function (R, o, t, p) {
    var f = 1568 * p.pitch;
    ping(R, o, t, f, 0.9, 1.5); ping(R, o, t, f * 2, 0.2, 0.9);
    ping(R, o, t, f * 2.76, 0.3, 0.7); ping(R, o, t, f * 5.4, 0.12, 0.25);
    burst(R, o, t, 0.15, 0.01, 'highpass', 6000, 0.7);
  });
  def('sword_clang', 1.3, -12, 0.5, 0.2, function (R, o, t, p) {
    var f0 = 920 * p.pitch;
    [1, 1.47, 2.09, 2.56, 3.39, 4.12, 5.33].forEach(function (r, i) {
      ping(R, o, t, f0 * r, 0.4 - i * 0.04, 0.9 - i * 0.1, 'sine', 0.0008);
      ping(R, o, t, f0 * r * 1.007, 0.2 - i * 0.02, 0.8 - i * 0.09, 'sine', 0.0008);
    });
    burst(R, o, t, 1, 0.018, 'highpass', 3500, 0.7, 0.0005);
    burst(R, o, t, 0.5, 0.06, 'bandpass', 6000, 1);
    burst(R, o, t, 0.12, 0.3, 'bandpass', 5200, 6);
  });
  def('blackout', 1.1, -14, 0.5, 0.12, function (R, o, t) {
    var e = t + 0.82, lp = filt(R, 'lowpass', 2400, 1), g = gain(R, 0), g2 = gain(R, 0.3);
    var s = osc(R, 'sawtooth', 240, t, e), s2 = osc(R, 'square', 100, t, e);
    s.frequency.exponentialRampToValueAtTime(28, t + 0.75);
    s2.frequency.exponentialRampToValueAtTime(30, t + 0.75);
    lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(120, t + 0.75);
    trap(g.gain, t, 0.7, 0.01, 0.8, 0.04);
    s.connect(lp); s2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(o);
    var h = t + 0.78;
    ping(R, o, h, 70, 1, 0.15, 'sine', 0.001).frequency.exponentialRampToValueAtTime(40, h + 0.1);
    burst(R, o, h, 0.7, 0.06, 'lowpass', 500, 0.7);
  });
  def('alarm', 1.7, -15, 0.3, 0.1, function (R, o, t, p) {
    for (var i = 0; i < 6; i++) {
      var tt = t + i * 0.26, lp = filt(R, 'lowpass', 2600, 0.7), g = gain(R, 0);
      var s = osc(R, 'square', (i % 2 ? 660 : 880) * p.pitch, tt, tt + 0.27);
      trap(g.gain, tt, 0.5, 0.01, 0.26, 0.02);
      s.connect(lp); lp.connect(g); g.connect(o);
    }
  });
  def('camera_shutter', 0.3, -15, 0.2, 0.08, function (R, o, t) {
    burst(R, o, t, 0.9, 0.012, 'highpass', 2200, 0.7, 0.0005);
    burst(R, o, t + 0.01, 0.4, 0.03, 'bandpass', 1100, 2);
    burst(R, o, t + 0.075, 0.7, 0.015, 'highpass', 3000, 0.7, 0.0005);
    burst(R, o, t + 0.08, 0.35, 0.05, 'bandpass', 700, 1.5);
  });
  def('buzz', 0.65, -16, 0.3, 0.06, function (R, o, t, p) {
    [[0, 0.13], [0.19, 0.38]].forEach(function (q) {
      var tt = t + q[0], e = tt + q[1] + 0.02, lp = filt(R, 'lowpass', 1400, 0.7), g = gain(R, 0), g2 = gain(R, 0.6);
      osc(R, 'sawtooth', 98 * p.pitch, tt, e).connect(lp);
      osc(R, 'sawtooth', 104 * p.pitch, tt, e).connect(lp);
      var s = osc(R, 'square', 49 * p.pitch, tt, e); s.connect(g2); g2.connect(lp);
      trap(g.gain, tt, 0.5, 0.008, q[1], 0.02);
      lp.connect(g); g.connect(o);
    });
  });
  def('bad', 0.65, -14, 0.2, 0.1, function (R, o, t, p) {
    [[0, 0.14, 311.1, 1], [0.16, 0.4, 233.1, 0.94]].forEach(function (q) {
      var tt = t + q[0], e = tt + q[1] + 0.05, lp = filt(R, 'lowpass', 1100, 1), g = gain(R, 0), g2 = gain(R, 0.6);
      var s = osc(R, 'sawtooth', q[2] * p.pitch, tt, e), s2 = osc(R, 'triangle', q[2] * p.pitch / 2, tt, e);
      s.frequency.exponentialRampToValueAtTime(q[2] * p.pitch * q[3], tt + q[1]);
      trap(g.gain, tt, 0.6, 0.006, q[1], 0.04);
      s.connect(lp); s2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(o);
    });
  });
  def('rumor_up', 1.2, -13, 0.3, 0.2, function (R, o, t) {
    for (var i = 0; i < 8; i++) {
      var tt = t + i * 0.115 + rr(0, 0.03), pn = panner(R, i % 2 ? 0.7 : -0.7), d = rr(0.06, 0.1);
      burst(R, pn, tt, 0.5, d, 'bandpass', rr(1500, 2200), 4, 0.02);
      burst(R, pn, tt, 0.35, d, 'bandpass', rr(2800, 3800), 5, 0.02);
      pn.connect(o);
    }
    ping(R, o, t + 0.1, 98, 0.8, 0.3, 'sine', 0.003);
    ping(R, o, t + 0.55, 104, 0.9, 0.5, 'sine', 0.003);
    var s = osc(R, 'triangle', 300, t, t + 1.15), g = gain(R, 0);
    s.frequency.exponentialRampToValueAtTime(620, t + 1.1);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 1.0); g.gain.linearRampToValueAtTime(0, t + 1.12);
    s.connect(g); g.connect(o);
  });
  def('badend', 2.9, -12, 0.7, 0.2, function (R, o, t) {
    I.trombone(R, o, t, 58, 0.3, 1);
    I.trombone(R, o, t + 0.38, 57, 0.3, 1);
    I.trombone(R, o, t + 0.76, 56, 0.3, 1);
    I.trombone(R, o, t + 1.14, 55, 1.45, 1, { bend: -3 });
  });
  def('unlock', 2.0, -12, 0.7, 0.25, function (R, o, t) {
    I.brass(R, o, t, 67, 0.1, 1); I.brass(R, o, t + 0.13, 72, 0.1, 1); I.brass(R, o, t + 0.26, 76, 0.1, 1);
    var h = t + 0.39;
    [48, 60, 67, 72, 76, 79].forEach(function (m) { I.brass(R, o, h, m, 1.1, 0.9); });
    I.drum(R, o, h, 't', 0, 1); I.drum(R, o, h, 'cr', 0, 0.9);
    [2093, 2637, 3136].forEach(function (f, i) { bellTone(R, o, h + 0.08 + i * 0.07, f, 0.5, 0.5); });
  });

  // =====================================================================
  //  声をまねない案（聞き比べ用の別名）。
  //  「人の声っぽい音（笑い・うしろー・息など）が全部微妙」を受けて、楽器・漫画の効果音・物音で
  //  同じ意味を伝える案。採用が決まるまで laugh などの本体は差し替えない（ゲームは今のまま）。
  //  フォルマント（声の響き）・声帯の波形・息のノイズは使わない。
  // =====================================================================
  var SFX_ALT = [];
  function defAlt(name, dur, tgt, duck, rev, fn) { def(name, dur, tgt, duck, rev, fn); SFX_ALT.push(name); }

  // 木のブロック「カッ」。f = 胴の高さ。打った瞬間のクリック＋木の不協和な倍音（2.7 倍）
  function woodBlock(R, out, t, f, peak, dec) {
    dec = dec || 0.06;
    ping(R, out, t, f, peak, dec, 'sine', 0.0005);
    ping(R, out, t, f * 2.71, peak * 0.45, dec * 0.45, 'sine', 0.0005);
    burst(R, out, t, peak * 0.8, 0.006, 'bandpass', f * 1.8, 1.5, 0.0003);
  }
  // 木琴の 1 粒（低めの音域。基音＋3 倍音、打った瞬間に少し高い）
  function xylo(R, out, t, f, v) {
    var o = ping(R, out, t, f * 1.02, 0.6 * v, 0.16, 'sine', 0.0008);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.01);
    ping(R, out, t, f * 3, 0.3 * v, 0.05, 'sine', 0.0008);
    ping(R, out, t, f * 6.3, 0.06 * v, 0.02, 'sine', 0.0008);
    burst(R, out, t, 0.25 * v, 0.004, 'bandpass', 2500, 1, 0.0003);
  }
  // スライドホイッスル（息の音は入れない。正弦波＋少しの三角波、速いビブラート）
  function slideWhistle(R, out, t, f0, f1, d, v) {
    var e = t + d + 0.03, s = osc(R, 'sine', f0, t, e), s2 = osc(R, 'triangle', f0, t, e), g = gain(R, 0), g2 = gain(R, 0.25);
    var lfo = osc(R, 'sine', 9, t, e), ld = gain(R, f1 * 0.012);
    lfo.connect(ld); ld.connect(s.frequency); ld.connect(s2.frequency);
    [s, s2].forEach(function (q) { q.frequency.exponentialRampToValueAtTime(f1, t + d * 0.85); });
    trap(g.gain, t, v, 0.015, d, 0.04);
    s.connect(g); s2.connect(g2); g2.connect(g); g.connect(out);
  }
  // ミュートトランペットの 1 音。wah > 0 で、吹いた瞬間にフィルターがぱっと開く（閉じる「ウ」はやらない）
  function muteTp(R, out, t, f, d, v, wah) {
    var e = t + d + 0.1, hp = filt(R, 'highpass', 320, 0.7), bp = filt(R, 'bandpass', f * 2, 1.6), lp = filt(R, 'lowpass', f * 2.5, 0.8);
    var g = gain(R, 0), gb = gain(R, 0.9), gl = gain(R, 0.4);
    [-6, 6].forEach(function (c) {
      var s = osc(R, 'sawtooth', f * 0.965, t, e, c);
      s.frequency.exponentialRampToValueAtTime(f, t + 0.025);
      s.connect(hp);
    });
    hp.connect(bp); hp.connect(lp); bp.connect(gb); lp.connect(gl); gb.connect(g); gl.connect(g);
    bp.frequency.setValueAtTime(f * 1.6, t);
    bp.frequency.exponentialRampToValueAtTime(Math.min(f * (wah || 3), 4800), t + 0.03 + (wah ? 0.06 : 0));
    trap(g.gain, t, v, 0.006, d, 0.05);
    g.connect(out);
  }
  // 弦の速い刻み（トレモロ）。lp0→lp1 へ明るくなり、cents ぶん音程が上がる
  function tremStrings(R, out, t, ms, d, v, lp0, lp1, up) {
    var e = t + d + 0.1, lp = filt(R, 'lowpass', lp0, 0.9), tg = gain(R, 0.5), eg = gain(R, 0);
    var lfo = osc(R, 'square', rr(13, 15), t, e), lg = gain(R, 0.5);
    lfo.connect(lg); lg.connect(tg.gain);
    ms.forEach(function (m) {
      [-10, 10].forEach(function (c) {
        var s = osc(R, 'sawtooth', mtof(m), t, e, c);
        if (up) s.frequency.exponentialRampToValueAtTime(mtof(m) * cents(up), t + d);
        s.connect(lp);
      });
    });
    lp.frequency.setValueAtTime(lp0, t);
    lp.frequency.exponentialRampToValueAtTime(lp1, t + d);
    eg.gain.setValueAtTime(0.0001, t);
    eg.gain.linearRampToValueAtTime(v * 0.35, t + 0.03);
    eg.gain.exponentialRampToValueAtTime(v, t + d - 0.02);
    eg.gain.linearRampToValueAtTime(0, t + d + 0.05);
    lp.connect(tg); tg.connect(eg); eg.connect(out);
  }
  // カラカラ（木のラチェット）。n 回、だんだん間があく
  function ratchet(R, out, t, n, gap, f, v) {
    var tt = t;
    for (var i = 0; i < n; i++) {
      var a = v * (1 - i / (n + 1));
      burst(R, out, tt, a, 0.012, 'bandpass', f * rr(0.92, 1.08), 3.5, 0.0004);
      ping(R, out, tt, f * 0.5 * rr(0.95, 1.05), a * 0.35, 0.015, 'sine', 0.0005);
      tt += gap * (1 + i * 0.12);
    }
  }
  // 短いシンバル（クラッシュより短い。笑いの「ダダン！」用）
  function shortCym(R, out, t, v, dec) {
    burst(R, out, t, 0.5 * v, dec, 'highpass', 6000, 0.7, 0.0008);
    burst(R, out, t, 0.25 * v, dec * 0.6, 'bandpass', 9000, 1);
  }
  // 不協和の和音の一撃（金管）。ms = 音の並び。ドライブで太く
  function stab(R, out, t, ms, v, dec) {
    ms.forEach(function (m) {
      var f = mtof(m), lp = filt(R, 'lowpass', 4200, 1.2), gg = gain(R, 0);
      [-8, 8].forEach(function (c) { osc(R, 'sawtooth', f, t, t + dec + 0.1, c).connect(lp); });
      lp.frequency.setValueAtTime(4200, t); lp.frequency.exponentialRampToValueAtTime(700, t + dec * 0.8);
      perc(gg.gain, t, 0.3 * v, 0.003, dec);
      lp.connect(gg); gg.connect(out);
    });
  }

  // ---------------- 笑い（ギャグが決まった・ハリセンのあと）----------------
  // 0.6 秒以内。目から星（880Hz から上の鈴）とぶつからないよう、中低音で鳴らす。
  // 当たり（体感 −15）より少し小さい −16 に（いちばん大きいのは当たりのまま）
  // A：ミュートトランペット「パッ・パッ・パーン↑」（上がる長3和音、最後だけぱっと開く）
  defAlt('laugh_a', 0.7, -16, 0.25, 0.12, function (R, o, t, p) {
    var P = p.pitch;
    muteTp(R, o, t, 329.6 * P, 0.07, 0.8, 0);            // E4
    muteTp(R, o, t + 0.1, 392 * P, 0.07, 0.8, 0);        // G4
    muteTp(R, o, t + 0.2, 523.3 * P, 0.3, 1, 3.4);       // C5（伸ばす）
    I.drum(R, o, t + 0.2, 'r', 0, 0.7);                  // リムで頭をそろえる
    ping(R, o, t + 0.2, 130.8 * P, 0.4, 0.25, 'triangle', 0.004);
  });
  // B：木琴の「コロコロ↑」＋スライドホイッスル「ピューイ↑」
  defAlt('laugh_b', 0.6, -16, 0.25, 0.12, function (R, o, t, p) {
    var P = p.pitch;
    [60, 62, 64, 67, 69, 72].forEach(function (m, i) { xylo(R, o, t + i * 0.032, mtof(m) * P, 0.75 + i * 0.05); });
    slideWhistle(R, o, t + 0.2, 620 * P, 1500 * P, 0.26, 0.42);
  });
  // C：ツッコミのあとのドラム「ダ・ダン！」＋短い明るい和音（ジングル）
  defAlt('laugh_c', 0.6, -16, 0.25, 0.1, function (R, o, t, p) {
    var P = p.pitch, h = t + 0.11;
    I.drum(R, o, t, 's', 0, 0.6);
    thump(R, o, t, 210 * P, 160 * P, 0.5, 0.09, 0.05);          // タム（ダ）
    I.drum(R, o, h, 'k', 0, 1); I.drum(R, o, h, 's', 0, 1);     // ダン！
    thump(R, o, h, 150 * P, 105 * P, 0.6, 0.14, 0.08);
    shortCym(R, o, h, 0.9, 0.32);
    [60, 64, 67, 72].forEach(function (m) { I.brass(R, o, h, m + 12 * Math.log2(P), 0.12, 0.55); });
  });

  // ---------------- 「うしろー！」（背後から見られそう＝危険の予告）----------------
  // 2.2 秒おきに鳴りうるので 0.6 秒以内。こもった低い音から始める（後ろ・遠くの感じ）
  // A：弦のトレモロが下から迫る「ゾワ…ッ」（短2度でぶつけ、こもった音からだんだん明るく・高く）
  defAlt('crowd_ushiro_a', 0.7, -15, 0.2, 0.08, function (R, o, t, p) {
    var P = p.pitch, tr = 12 * Math.log2(P), lp = filt(R, 'lowpass', 500, 0.7);
    lp.connect(o);
    thump(R, lp, t, 95 * P, 60 * P, 0.7, 0.16, 0.1);                         // こもった「ドッ」（入りの手応え）
    I.pizz(R, lp, t, 40 + tr, 0.1, 0.8);
    tremStrings(R, o, t, [52 + tr, 53 + tr, 59 + tr], 0.56, 0.6, 260, 2600, 200);
  });
  // B：低い脈「ドッ」→ ピチカートの速い 2 音「ピピッ」（三全音）→ もう一度「ドッ」
  defAlt('crowd_ushiro_b', 0.5, -15, 0.2, 0.08, function (R, o, t, p) {
    var P = p.pitch, tr = 12 * Math.log2(P), lp = filt(R, 'lowpass', 420, 0.7);
    lp.connect(o);
    thump(R, lp, t, 80 * P, 52 * P, 0.45, 0.12, 0.08);
    thump(R, lp, t, 160 * P, 104 * P, 0.3, 0.06, 0.05);
    I.pizz(R, o, t + 0.075, 76 + tr, 0.1, 0.85);
    I.pizz(R, o, t + 0.14, 82 + tr, 0.1, 1);
    thump(R, lp, t + 0.27, 72 * P, 48 * P, 0.4, 0.12, 0.08);
  });
  // C：こもった「コッ」→ 漫画の「ギクッ」（短く下がる）→ 木の「カラカラ」
  defAlt('crowd_ushiro_c', 0.5, -15, 0.2, 0.08, function (R, o, t, p) {
    var P = p.pitch, lp = filt(R, 'lowpass', 700, 0.7);
    lp.connect(o);
    woodBlock(R, lp, t, 300 * P, 0.5, 0.07);
    thump(R, lp, t, 120 * P, 70 * P, 0.3, 0.1, 0.06);
    var s = ping(R, o, t + 0.03, 1150 * P, 1, 0.13, 'triangle', 0.002);      // ギクッ
    s.frequency.exponentialRampToValueAtTime(430 * P, t + 0.12);
    ping(R, o, t + 0.03, 575 * P, 0.5, 0.12, 'sine', 0.002).frequency.exponentialRampToValueAtTime(215 * P, t + 0.12);
    ratchet(R, o, t + 0.13, 6, 0.026, 2300 * P, 0.45);
  });

  // ---------------- 発覚（見ちゃった！）----------------
  // 息をやめ、「！」の一撃だけで立たせる。最初の 0.07 秒は無音（BGM も深く下げる＝間）→ 一撃。
  // A：木のブロック「カッ！」＋ドキッとする不協和の金管（B♭3・E4・A4）＋胴鳴り
  defAlt('gasp_a', 0.65, -10, 0.9, 0.12, function (R, o, t, p) {
    var P = p.pitch, tr = 12 * Math.log2(P), h = t + 0.07, d = drive(R, 2.6), bus = gain(R, 0.8);
    d.connect(bus); bus.connect(o);
    woodBlock(R, o, h, 1250 * P, 1, 0.07);
    thump(R, d, h, 190 * P, 65 * P, 0.6, 0.24, 0.12);
    stab(R, d, h, [58 + tr, 64 + tr, 69 + tr], 1, 0.38);
  });
  // B：拍子木「カカンッ」＋オーケストラの一撃（ティンパニ＋金管の三全音の和音）
  defAlt('gasp_b', 0.7, -10, 0.9, 0.14, function (R, o, t, p) {
    var P = p.pitch, tr = 12 * Math.log2(P), h = t + 0.07, d = drive(R, 2.2), bus = gain(R, 0.8);
    d.connect(bus); bus.connect(o);
    woodBlock(R, o, h - 0.03, 1900 * P, 0.55, 0.04);                          // カ
    woodBlock(R, o, h, 1650 * P, 1, 0.08);                                    // カンッ
    thump(R, d, h, 120 * P, 88 * P, 0.9, 0.38, 0.2);                          // ティンパニ
    burst(R, d, h, 0.4, 0.06, 'lowpass', 400, 0.7, 0.001);
    stab(R, d, h, [48 + tr, 54 + tr, 59 + tr, 66 + tr], 0.85, 0.42);
  });

  // ---------------- うわさが広まった ----------------
  // 今は「ひそひそ声」（声の響きの帯域に絞ったノイズ）。声をやめる
  // A：ピチカートの半音ずつ上がるさざ波が左右に広がる＋低い「ドッ・ドン↑」
  defAlt('rumor_up_a', 1.1, -13, 0.3, 0.15, function (R, o, t, p) {
    for (var i = 0; i < 9; i++) {
      var tt = t + i * (0.1 - i * 0.004), pn = panner(R, (i % 2 ? 1 : -1) * Math.min(0.85, 0.2 + i * 0.08));
      I.pizz(R, pn, tt, 64 + i, 0.1, 0.55 + i * 0.04); pn.connect(o);
    }
    ping(R, o, t + 0.05, 98, 0.8, 0.3, 'sine', 0.003);
    ping(R, o, t + 0.55, 104, 0.9, 0.5, 'sine', 0.003);
    I.drum(R, o, t + 0.55, 't', 0, 0.5);
  });
  // B：ゴシップ記事を打つタイプライター「カタカタ…チーン」＋低い「ドッ・ドン↑」
  defAlt('rumor_up_b', 1.1, -13, 0.3, 0.15, function (R, o, t, p) {
    for (var i = 0; i < 7; i++) {
      var tt = t + i * 0.068 + rr(0, 0.015), pn = panner(R, rr(-0.6, 0.6));
      burst(R, pn, tt, rr(0.6, 0.9), 0.012, 'bandpass', rr(2600, 3400), 2.5, 0.0003);
      ping(R, pn, tt, rr(700, 900), 0.3, 0.025, 'sine', 0.0005);
      pn.connect(o);
    }
    softBell(R, o, t + 0.55, 2093, 0.7, 0.45);                                 // チーン
    ping(R, o, t + 0.05, 98, 0.8, 0.3, 'sine', 0.003);
    ping(R, o, t + 0.55, 104, 0.9, 0.5, 'sine', 0.003);
  });

  // ---------------- ごまかし（言い訳・納得・半信半疑・赤面）----------------
  // goma_try は早口の「あわわ」を音程の揺れでまねている → 木の粒に
  // A：テンプルブロック「ポコポコッ」（3 つの高さを行き来、音程は揺らさない）
  defAlt('goma_try_a', 0.3, -18, 0, 0.06, function (R, o, t, p) {
    var fs = [620, 820, 720, 940];
    for (var i = 0; i < 4; i++) woodBlock(R, o, t + i * 0.05 + rr(0, 0.008), fs[(i + p.v) % 4] * p.pitch, 0.7, 0.05);
  });
  // B：ピチカートの「てててっ」（あわてて上がって、ずれる）
  defAlt('goma_try_b', 0.35, -18, 0, 0.06, function (R, o, t, p) {
    var tr = 12 * Math.log2(p.pitch);
    [72, 74, 76, 75].forEach(function (m, i) { I.pizz(R, o, t + i * 0.052, m + tr, 0.1, 0.8); });
  });
  // goma_ok の「ほっと息が抜ける」をやめる
  // A：ハープの下がるグリッサンド「ポロロロン↓」→ 解決する和音
  defAlt('goma_ok_a', 0.95, -14, 0.35, 0.15, function (R, o, t, p) {
    var P = p.pitch;
    [1046.5, 880, 784, 659.3, 587.3, 523.3].forEach(function (f, i) { ping(R, o, t + i * 0.025, f * P, 0.4, 0.25, 'triangle', 0.002); });
    [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { softBell(R, o, t + 0.17 + i * 0.012, f * P, 0.55, 0.6); });
    ping(R, o, t + 0.17, 261.6 * P, 0.25, 0.45, 'sine', 0.02);
  });
  // B：「ぽん」＋ウクレレ風に下から上へかき鳴らす「ポロン♪」
  defAlt('goma_ok_b', 0.95, -14, 0.35, 0.15, function (R, o, t, p) {
    var P = p.pitch;
    pok(R, o, t, 784 * P, 0.6, 0.12);
    [392, 523.25, 659.25, 880].forEach(function (f, i) {
      var tt = t + 0.13 + i * 0.022, lp = filt(R, 'lowpass', 2600, 0.8), g = gain(R, 0), s = osc(R, 'triangle', f * P, tt, tt + 0.7), s2 = osc(R, 'sawtooth', f * P, tt, tt + 0.7), g2 = gain(R, 0.3);
      lp.frequency.setValueAtTime(3200, tt); lp.frequency.exponentialRampToValueAtTime(900, tt + 0.3);
      perc(g.gain, tt, 0.35, 0.002, 0.6);
      s.connect(lp); s2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(o);
    });
    ping(R, o, t + 0.13, 261.6 * P, 0.25, 0.45, 'sine', 0.02);
  });
  // goma_half は「ふーん↑？」の語尾の上がり方を三角波でまねている → 鉄琴（ビブラフォン）の解決しない 2 音
  defAlt('goma_half_a', 0.95, -14, 0.35, 0.15, function (R, o, t, p) {
    var P = p.pitch, am = gain(R, 0.7), lfo = osc(R, 'sine', 6, t, t + 0.95), lg = gain(R, 0.3);
    lfo.connect(lg); lg.connect(am.gain); am.connect(o);
    softBell(R, am, t, 698.5 * P, 0.9, 0.5);
    softBell(R, am, t + 0.16, 493.9 * P, 0.9, 0.7);                         // 三全音で止まる
    ping(R, o, t + 0.16, 246.9 * P, 0.22, 0.5, 'sine', 0.02);
  });
  // blush の「ほわっとした息」をやめ、「ぽっ」＋小さなカリンバ
  defAlt('blush_a', 0.35, -18, 0, 0.1, function (R, o, t, p) {
    var P = p.pitch, s = ping(R, o, t, 420 * P, 0.7, 0.14, 'sine', 0.004);
    s.frequency.exponentialRampToValueAtTime(1050 * P, t + 0.07);
    ping(R, o, t + 0.06, 1568 * P, 0.25, 0.18, 'sine', 0.002);
    ping(R, o, t + 0.06, 1568 * P * 5.4, 0.03, 0.03, 'sine', 0.001);
  });

  // ---------------- 「…ん？」の猶予の刻み（チクタク） ----------------
  // 1 粒。tick と tock を交互に（p.k = 0/1）。毎回少し高く・速くなるのは clock の側で決める
  def('clock_tick', 0.12, -19, 0, 0.04, function (R, o, t, p) {
    var P = p.pitch, f = p.k ? 1180 : 1520;
    woodBlock(R, o, t, f * P, 0.8, 0.035);
    ping(R, o, t, f * 0.5 * P, 0.25, 0.03, 'sine', 0.0005);
  });

  // ---------------- 採用（声をまねない案から） ----------------
  // 本体の名前をその案の音にする。前の案（声っぽいもの）は name + '_prev' に残す（聞き比べページ用）
  var ADOPT = { laugh: 'laugh_c', crowd_ushiro: 'crowd_ushiro_c', gasp: 'gasp_a', rumor_up: 'rumor_up_b',
    goma_try: 'goma_try_a', goma_ok: 'goma_ok_a', goma_half: 'goma_half_a', blush: 'blush_a' };
  Object.keys(ADOPT).forEach(function (n) {
    var a = ADOPT[n];
    S[n + '_prev'] = S[n]; CAL.sfx[n + '_prev'] = CAL.sfx[n]; if (JIT[n]) JIT[n + '_prev'] = JIT[n];
    S[n] = S[a]; CAL.sfx[n] = CAL.sfx[a]; if (JIT[a]) JIT[n] = JIT[a];
  });

  // =====================================================================
  //  BGM：曲データ（16分音符 = 1 ステップ、1小節 = 16 ステップ）
  // =====================================================================
  var PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  var QUAL = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], m7b5: [0, 3, 6, 10] };
  function nn(s) {
    var m = /^([A-G])([#b]?)(-?\d)$/.exec(s);
    return 12 * (+m[3] + 1) + PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  }
  function chordOf(name) {
    var m = /^([A-G])([#b]?)(.*)$/.exec(name);
    return { root: PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0), iv: QUAL[m[3]] || QUAL[''] };
  }
  function H(s) { return s.split(/\s+/); }                                   // 半小節ごとのコード
  function W(s) { var o = []; H(s).forEach(function (c) { o.push(c, c); }); return o; }   // 1小節ごと
  function pcm(c, tr, oct) { return 12 * (oct + 1) + ((c.root + (tr || 0)) % 12 + 12) % 12; }

  // "G4:1 C5:1 E5:2 | R:2 …"（長さは8分音符単位）→ ノート列
  function seq(str, o) {
    o = o || {};
    var pos = o.start || 0, unit = o.unit || 2, out = [];
    str.split(/\s+/).forEach(function (tok) {
      if (!tok || tok === '|') return;
      var a = tok.split(':'), len = +a[1] * unit;
      if (a[0] !== 'R') {
        var m = nn(a[0]);
        if (o.map) m = o.map(m);
        out.push([pos, m + (o.tr || 0), len, o.vel || 0.85]);
      }
      pos += len;
    });
    return out;
  }
  // 和音の刻み。pat は1小節16文字（x=強, o=弱, .=休み）
  function comp(prog, pat, o) {
    o = o || {};
    var out = [], oct = o.oct == null ? 4 : o.oct;
    prog.forEach(function (name, h) {
      var c = chordOf(name);
      for (var i = 0; i < 8; i++) {
        var s = h * 8 + i, ch = pat[s % pat.length];
        if (ch !== 'x' && ch !== 'o') continue;
        c.iv.forEach(function (iv) {
          out.push([(o.start || 0) + s, 12 * (oct + 1) + ((c.root + iv + (o.tr || 0)) % 12 + 12) % 12, o.len || 1, (ch === 'x' ? 1 : 0.6) * (o.vel || 0.7)]);
        });
      }
    });
    return out;
  }
  // ベース。pat は1小節16文字（r=根音, 5=5度, o=オクターブ上, 3=3度）
  function bassline(prog, pat, o) {
    o = o || {};
    var out = [], oct = o.oct == null ? 2 : o.oct;
    prog.forEach(function (name, h) {
      var c = chordOf(name), base = pcm(c, o.tr, oct);
      for (var i = 0; i < 8; i++) {
        var s = h * 8 + i, ch = pat[s % pat.length];
        var add = ch === 'r' ? 0 : ch === '5' ? 7 : ch === 'o' ? 12 : ch === '3' ? c.iv[1] : -1;
        if (add < 0) continue;
        out.push([(o.start || 0) + s, base + add, o.len || 2, o.vel || 0.85]);
      }
    });
    return out;
  }
  // 分散和音（半小節に8分音符4つ）
  function arp(prog, order, o) {
    o = o || {};
    var out = [], oct = o.oct == null ? 4 : o.oct;
    prog.forEach(function (name, h) {
      var c = chordOf(name), base = pcm(c, o.tr, oct), n = c.iv.length;
      order.forEach(function (ix, k) {
        out.push([(o.start || 0) + h * 8 + k * 2, base + c.iv[ix % n] + 12 * Math.floor(ix / n), 2, o.vel || 0.7]);
      });
    });
    return out;
  }
  function drums(bars, map, o) {
    o = o || {};
    var out = [];
    Object.keys(map).forEach(function (key) {
      var pat = map[key];
      for (var s = 0; s < bars * 16; s++) {
        var ch = pat[s % pat.length];
        if (ch === 'x' || ch === 'o') out.push([(o.start || 0) + s, key, o.len || 1, ch === 'x' ? 1 : 0.5]);
      }
    });
    return out;
  }
  function minor(m) { var pc = m % 12; return (pc === 4 || pc === 9) ? m - 1 : m; }   // ハ長調 → ハ短調（3度と6度を下げる）

  // ---- 主題（title・lunch・confession で共通）。「ソ・ド・ミー」の上がる形が合言葉 ----
  var MOTIF_A = 'G4:1 C5:1 E5:2 D5:1 C5:1 A4:2 | A4:1 C5:1 F5:2 D5:1 B4:1 D5:2 | ' +
                'G4:1 C5:1 E5:2 G5:1 E5:1 C5:2 | D5:1 E5:1 F5:1 D5:1 B4:1 D5:1 G5:2';
  var MOTIF_B = 'A5:2 G5:1 F5:1 E5:2 C5:1 D5:1 | E5:2 D5:1 C5:1 G4:2 C5:1 D5:1 | ' +
                'F5:1 F5:1 E5:1 D5:1 G5:2 F5:1 D5:1 | E5:1 D5:1 C5:3 R:3';
  var PROG_A = 'C Am F G C Am Dm G', PROG_B = 'F F C C Dm G C C';

  var SONG_DEFS = {
    // タイトル：はずむブラスのラブコメ主題
    title: function () {
      var prog = H(PROG_A + ' ' + PROG_B);
      return {
        bpm: 140, swing: 0.56, bars: 8, tracks: [
          { name: 'lead', inst: 'brass', vol: 1.0, rev: 0.15, gate: 0.85, notes: seq(MOTIF_A + ' | ' + MOTIF_B, { vel: 0.95 }) },
          { name: 'glock', inst: 'bell', vol: 1.0, rev: 0.25, x: { dec: 0.5 }, notes: seq(MOTIF_B, { start: 64, tr: 12 }) },
          { name: 'stabs', inst: 'brass', vol: 0.9, rev: 0.12, pan: 0.25, gate: 0.6, notes: comp(prog, '..x...x...x...x.', { oct: 4 }) },
          { name: 'bass', inst: 'bass', vol: 0.45, notes: bassline(prog, 'r...5...r...5...', { len: 3 }) },
          { name: 'drums', inst: 'drum', vol: 1.1, rev: 0.06, notes:
              drums(7, { k: 'x.......x.x.....', s: '....x.......x...', h: 'x.o.x.o.x.o.x.o.' })
              .concat(drums(1, { k: 'x.......x.x.....', s: '....x.......x.xx', h: 'x.o.x.o.x.o.x.o.' }, { start: 112 }))
              .concat([[0, 'cr', 1, 0.7]]) }
        ]
      };
    },
    // 昼休み：こそこそ忍び足。主題を短調のピチカートとマリンバで。緊張レイヤーつき
    lunch: function () {
      var prog = H('Cm Ab Fm G Cm Ab Dm7b5 G Fm Fm Cm Cm Dm7b5 G Cm Cm');
      return {
        bpm: 120, swing: 0.6, bars: 8, tracks: [
          { name: 'pizz lead', inst: 'pizz', vol: 1.0, rev: 0.22, notes: seq(MOTIF_A, { map: minor, vel: 0.95 }) },
          { name: 'marimba lead', inst: 'marimba', vol: 0.9, rev: 0.2, notes: seq(MOTIF_B, { start: 64, map: minor, vel: 0.95 }) },
          { name: 'marimba comp', inst: 'marimba', vol: 0.8, rev: 0.2, pan: 0.3, notes: comp(prog.slice(0, 8), '......x.......x.', { oct: 4 }) },
          { name: 'pizz comp', inst: 'pizz', vol: 0.8, rev: 0.2, pan: -0.3, notes: comp(prog.slice(8), '..x...x...x...x.', { oct: 4, start: 64 }) },
          { name: 'bass', inst: 'pbass', vol: 0.45, rev: 0.05, notes: bassline(prog, 'r.....5.r.....5.') },
          { name: 'drums', inst: 'drum', vol: 0.6, rev: 0.1, notes: drums(8, { k: 'x.........x.....', c: '....x.......x...', h: 'x.o.x.o.x.o.x.o.' }) },
          // 緊張（AU.tension）は 3 段。見張りが近いほど段が上がり、低い脈 → 刻みの密度 → 16 分の詰め、と耳で分かるように。
          // メロディ・コード・テンポは変えない（刻みが細かくなることで、急いでいる感じを出す）
          //  段 1（0〜0.3 でふくらむ。ふれているだけで入る）：低い脈が 4 分で「ドッ・ドッ」＋木の刻みが 8 分
          { name: 'T1 pulse', layer: 1, inst: 'drum', vol: 0.9, notes: drums(8, { lp: 'x...x...x...x...' }) },
          { name: 'T1 ticks', layer: 1, inst: 'drum', vol: 0.45, rev: 0.1, notes: drums(8, { w: 'x.o.x.o.x.o.x.o.' }) },
          //  段 2（0.5〜0.75。見張りが近づく）：脈が 8 分に倍速、ベースの刻み、弦のトレモロ
          { name: 'T2 pulse', layer: 2, inst: 'drum', vol: 0.75, notes: drums(8, { lp: '..o...o...o...o.' }) },
          { name: 'T2 bass', layer: 2, inst: 'pulse', vol: 0.4, notes: bassline(prog, 'r.r.r.r.r.r.r.r.', { len: 1 }) },
          { name: 'T2 tremolo', layer: 2, inst: 'trem', vol: 0.6, rev: 0.25, x: { rate: 8 }, notes: comp(prog, 'x.......x.......', { oct: 5, len: 8 }) },
          //  段 3（0.8〜1。今にも見られる・見られた）：刻みが 16 分に詰まり、シェイカーとタムの頭打ち
          { name: 'T3 ticks', layer: 3, inst: 'drum', vol: 0.45, rev: 0.1, notes: drums(8, { w: '.o.o.o.o.o.o.o.o', sh: 'xoxoxoxoxoxoxoxo' }) },
          { name: 'T3 toms', layer: 3, inst: 'drum', vol: 0.5, notes: drums(8, { t: 'x...............' }) }
        ]
      };
    },
    // 定時後：夕焼けのローファイ
    evening: function () {
      var prog = W('Fmaj7 Em7 Dm7 Cmaj7 Fmaj7 Em7 Dm7 G7');
      var mel = 'G4:1 C5:1 E5:4 D5:2 | D5:2 B4:2 G4:4 | F4:1 A4:1 C5:4 D5:2 | E5:3 D5:1 C5:4 | ' +
                'A5:3 G5:1 E5:2 C5:2 | D5:2 E5:1 G5:1 B4:4 | C5:1 D5:1 F5:2 E5:2 D5:2 | D5:3 B4:1 G4:4';
      return {
        bpm: 78, swing: 0.58, bars: 8, lp: 3600, tracks: [
          { name: 'lead', inst: 'lead', vol: 0.9, rev: 0.3, notes: seq(mel) },
          { name: 'epiano', inst: 'ep', vol: 0.5, rev: 0.2, notes: comp(prog, 'x.........x.....', { oct: 4, len: 8 }) },
          { name: 'bass', inst: 'bass', vol: 0.4, notes: bassline(prog, 'r.........r...5.', { len: 5 }) },
          { name: 'drums', inst: 'drum', vol: 1.2, rev: 0.08, notes:
              drums(8, { k: 'x.........x.....', b: '....x.......x...', h: 'o.o.o.o.o.o.o.o.' })
              .concat(drums(8, { vinyl: 'x...............' }, { len: 16 })) }
        ]
      };
    },
    // 告白：主題をオルゴールで。4小節の前置きのあと、8小節でふくらむ（ループは5小節目から）
    confession: function () {
      var prog = H(PROG_A + ' ' + PROG_A + ' ' + PROG_B), TR = 2;
      return {
        bpm: 84, bars: 12, loopFrom: 4, tracks: [
          { name: 'music box', inst: 'bell', vol: 0.9, rev: 0.35, notes:
              seq(MOTIF_A, { tr: TR + 12 }).concat(seq(MOTIF_A, { start: 64, tr: TR + 12 }), seq(MOTIF_B, { start: 128, tr: TR + 12, vel: 1 })) },
          { name: 'lead', inst: 'lead', vol: 0.6, rev: 0.3, notes: seq(MOTIF_B, { start: 128, tr: TR }) },
          { name: 'pad', inst: 'pad', vol: 0.45, rev: 0.3, gate: 1, notes: comp(prog, 'x.......x.......', { oct: 4, len: 8, tr: TR }) },
          { name: 'strings', inst: 'pad', vol: 0.5, rev: 0.35, gate: 1, notes: comp(prog.slice(16), 'x.......x.......', { oct: 5, len: 8, tr: TR, start: 128 }) },
          { name: 'arp', inst: 'ep', vol: 0.6, rev: 0.25, pan: -0.2, notes: arp(prog.slice(8), [0, 1, 2, 1], { start: 64, tr: TR }) },
          { name: 'bass', inst: 'bass', vol: 0.3, notes:
              bassline(prog.slice(8, 16), 'r.......r.......', { start: 64, len: 7, tr: TR })
              .concat(bassline(prog.slice(16), 'r.....r.r.....5.', { start: 128, len: 5, tr: TR })) },
          { name: 'drums', inst: 'drum', vol: 1.0, rev: 0.12, notes:
              drums(4, { k: 'x.......x.......', r: '....x.......x...', sh: 'x.x.x.x.x.x.x.x.' }, { start: 128 }).concat([[128, 'cr', 1, 0.6]]) }
        ]
      };
    },
    // 大事件：あわてふためく
    event: function () {
      var prog = W('Am Am F E');
      var mel = 'A5:1 A5:1 E5:1 A5:1 C6:1 B5:1 A5:1 E5:1 | A5:1 A5:1 E5:1 A5:1 C6:1 B5:1 A5:2 | ' +
                'F5:1 A5:1 C6:1 A5:1 F5:1 A5:1 C6:1 A5:1 | E5:1 G#5:1 B5:1 G#5:1 E6:4';
      return {
        bpm: 172, bars: 4, tracks: [
          { name: 'lead', inst: 'sq', vol: 0.7, rev: 0.12, gate: 0.8, notes: seq(mel) },
          { name: 'brass', inst: 'brass', vol: 0.7, rev: 0.12, gate: 0.8, notes: seq(mel, { tr: -12 }) },
          { name: 'stabs', inst: 'brass', vol: 0.6, pan: 0.3, gate: 0.6, notes: comp(prog, 'x..x..x.x..x..x.', { oct: 4 }) },
          { name: 'bass', inst: 'pulse', vol: 0.6, notes: bassline(prog, 'r.o.r.o.r.o.r.o.', { len: 1.6 }) },
          { name: 'drums', inst: 'drum', vol: 0.7, rev: 0.06, notes:
              drums(3, { k: 'x...x...x...x...', s: '....x.......x...', h: 'xoxoxoxoxoxoxoxo' })
              .concat(drums(1, { k: 'x...x...x...x...', s: '....x...x.x.xxxx', h: 'xoxoxoxoxoxoxoxo' }, { start: 48 }))
              .concat([[0, 'cr', 1, 0.8]]) },
          { name: 'siren', inst: 'siren', vol: 0.5, rev: 0.2, gate: 1, notes: [[0, 69, 16, 1], [32, 69, 16, 1]] }
        ]
      };
    },
    // 結果発表：のんきなマリンバ
    result: function () {
      var prog = W('C Am F G');
      var mel = 'E5:1 G5:1 C6:2 B5:1 G5:1 E5:2 | C5:1 E5:1 A5:2 G5:1 E5:1 C5:2 | ' +
                'F5:1 A5:1 C6:2 A5:2 F5:2 | G5:1 B5:1 D6:2 B5:1 G5:1 D5:2';
      return {
        bpm: 110, swing: 0.57, bars: 4, tracks: [
          { name: 'lead', inst: 'marimba', vol: 1.0, rev: 0.2, notes: seq(mel, { vel: 0.95 }) },
          { name: 'comp', inst: 'pizz', vol: 0.9, rev: 0.2, pan: 0.25, notes: comp(prog, '..x...x...x...x.', { oct: 4 }) },
          { name: 'bass', inst: 'pbass', vol: 0.5, notes: bassline(prog, 'r...5...r...5...') },
          { name: 'drums', inst: 'drum', vol: 0.8, rev: 0.1, notes: drums(4, { k: 'x.......x.......', c: '....x.......x...', sh: 'x.o.x.o.x.o.x.o.' }) }
        ]
      };
    },
    // BAD END：しょんぼりトロンボーン
    badend: function () {
      var prog = W('Cm Cm G7 G7');
      return {
        bpm: 72, bars: 4, tracks: [
          { name: 'trombone', inst: 'trombone', vol: 1.0, rev: 0.25, gate: 0.82, notes: [
              [0, 58, 4, 1], [4, 57, 4, 1], [8, 56, 4, 1], [12, 55, 16, 1, { bend: -3 }],
              [32, 56, 4, 1], [36, 55, 4, 1], [40, 53, 4, 1], [44, 50, 18, 1, { bend: -4 }]] },
          { name: 'comp', inst: 'pizz', vol: 1.2, rev: 0.2, notes: comp(prog, '....x.......x...', { oct: 3 }) },
          { name: 'bass', inst: 'bass', vol: 0.4, notes: bassline(prog, 'r.......5.......', { len: 5 }) },
          { name: 'drums', inst: 'drum', vol: 1.0, rev: 0.1, notes: drums(4, { h: '....x.......x...', k: 'x...............' }) }
        ]
      };
    }
  };
  var BGM_NAMES = ['title', 'lunch', 'tension', 'evening', 'confession', 'result', 'badend', 'event'];

  var SONGS = {};
  function song(name) {
    if (SONGS[name]) return SONGS[name];
    var d = SONG_DEFS[name];
    if (!d) return null;
    d = d();
    var ev = [];
    d.tracks.forEach(function (tr, ti) {
      tr.notes.forEach(function (n) { ev.push({ s: n[0], tr: ti, n: n[1], len: n[2], v: n[3] == null ? 0.8 : n[3], x: n[4] }); });
    });
    ev.sort(function (a, b) { return a.s - b.s; });
    d.ev = ev; d.steps = d.bars * 16; d.loopFrom = (d.loopFrom || 0) * 16; d.beat = 60 / d.bpm;
    return (SONGS[name] = d);
  }
  // ステップ → 秒（スウィングは拍の中の前半を伸ばす）
  function stime(sg, s) {
    var b = Math.floor(s / 4), x = (s - b * 4) / 4, r = sg.swing || 0.5;
    x = x < 0.5 ? x * r * 2 : r + (x - 0.5) * (1 - r) * 2;
    return (b + x) * sg.beat;
  }

  // =====================================================================
  //  配線
  // =====================================================================
  function setComp(c) {
    c.threshold.value = -3; c.knee.value = 2; c.ratio.value = 20; c.attack.value = 0.002; c.release.value = 0.12;
  }
  function softClipCurve() {
    var n = 2049, c = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      var x = i / (n - 1) * 2 - 1, a = Math.abs(x);
      c[i] = (a <= 0.8 ? a : 0.8 + 0.19 * Math.tanh((a - 0.8) / 0.19)) * (x < 0 ? -1 : 1);
    }
    return c;
  }
  var TRIM_FALLBACK = 0.8;
  var trimP = null;
  // DynamicsCompressor は実装が勝手にメイクアップゲインを足すので、実測して打ち消す
  function limiterTrim() {
    if (trimP) return trimP;
    trimP = new Promise(function (res) {
      try {
        var oc = new OAC(1, 8820, 44100), o = oc.createOscillator(), g = oc.createGain(), c = oc.createDynamicsCompressor();
        o.frequency.value = 1000; g.gain.value = 0.1; setComp(c);
        o.connect(g); g.connect(c); c.connect(oc.destination); o.start();
        oc.startRendering().then(function (buf) {
          var d = buf.getChannelData(0), pk = 0;
          for (var i = 4410; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i]));
          res(pk > 0.001 ? clamp(0.1 / pk, 0.4, 1) : TRIM_FALLBACK);
        }, function () { res(TRIM_FALLBACK); });
      } catch (e) { res(TRIM_FALLBACK); }
    });
    return trimP;
  }

  // 効果音用の短い部屋鳴り：4 本のディレイの帰還（くし形）を左右に振り分ける。残響は約 0.25 秒、低域は入れない
  function room(R) {
    var ctx = R.ctx, inp = gain(R, 1), out = gain(R, 1), hp = filt(R, 'highpass', 250, 0.7), RT = 0.25;
    inp.connect(hp);
    [[0.0113, -0.6], [0.0167, 0.6], [0.0229, -0.3], [0.0311, 0.3]].forEach(function (q) {
      var d = ctx.createDelay(0.1), fb = gain(R, Math.pow(10, -3 * q[0] / RT)), lp = filt(R, 'lowpass', 5000, 0.5), pn = panner(R, q[1]);
      d.delayTime.value = q[0];
      hp.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(pn); pn.connect(out);
    });
    out.gain.value = 0.5;
    return { inp: inp, out: out };
  }

  function buildRig(ctx, full, trim) {
    var b = buffers(ctx), R = { ctx: ctx, noise: b.noise, crackle: b.crackle };
    R.master = gain(R, 1); R.sfxVol = gain(R, 1); R.bgmVol = gain(R, 1); R.duck = gain(R, 1);
    R.sfxBus = gain(R, 1); R.bgmBus = gain(R, 1); R.sfxRevIn = gain(R, 1); R.bgmRevIn = gain(R, 1);
    var c2 = ctx.createConvolver(), r2 = gain(R, 0.8);
    c2.buffer = b.ir;
    var rm = room(R);
    R.sfxBus.connect(R.sfxVol); R.sfxRevIn.connect(rm.inp); rm.out.connect(R.sfxVol); R.sfxVol.connect(R.master);
    // BGM：効果音の通り道（2.8kHz あたり）を少しへこませ、9kHz より上を少し落とす
    var eq1 = filt(R, 'peaking', 2800, 0.8), eq2 = filt(R, 'highshelf', 9000, 0.7);
    eq1.gain.value = -2.5; eq2.gain.value = -2;
    R.bgmBus.connect(eq1); R.bgmRevIn.connect(c2); c2.connect(r2); r2.connect(eq1); eq1.connect(eq2); eq2.connect(R.duck);
    R.duck.connect(R.bgmVol); R.bgmVol.connect(R.master);
    R.duckLvl = 1; R.duckEnd = 0;
    if (full) {
      // マスター：リミッター → メイクアップ打ち消し → ソフトクリップ（0 dBFS を絶対に超えない）
      R.comp = ctx.createDynamicsCompressor(); setComp(R.comp);
      R.trim = gain(R, trim || TRIM_FALLBACK);
      var sh = ctx.createWaveShaper(); sh.curve = softClipCurve();
      R.master.connect(R.comp); R.comp.connect(R.trim); R.trim.connect(sh); sh.connect(ctx.destination);
    } else {
      R.master.connect(ctx.destination);
    }
    return R;
  }

  function playSfx(R, name, t, opts) {
    var d = S[name];
    if (!d) return null;
    opts = opts || {};
    var pitch = +opts.pitch > 0 ? +opts.pitch : 1, combo = name === 'combo_up';
    var p = { pitch: combo ? 1 : pitch, k: combo ? Math.max(0, Math.round(pitch - 1)) : (opts.k || 0), v: opts._v || 0 };
    seed(hash(name) + p.v * 7919);
    var j = JIT[name], jv = 1;
    if (j && opts._v) { p.pitch *= cents(rr(-j.c, j.c)); jv = Math.pow(10, rr(-j.v, j.v) / 20); }   // 毎回のばらつき（_v ごとに決まる）
    var cal = opts.raw ? 1 : (CAL.sfx[name] || 1);
    var vg = gain(R, cal * jv * (opts.vol == null ? 1 : clamp(+opts.vol, 0, 2)));
    vg.connect(R.sfxBus);
    if (d.rev) { var sd = gain(R, d.rev); vg.connect(sd); sd.connect(R.sfxRevIn); }
    d.fn(R, vg, t, p);
    if (d.duck && !opts.noDuck) {       // 大事な音のあいだ、BGM を一瞬ゆずらせる。重なったら深い方・長い方を取る
      var g = R.duck.gain, hold = clamp(d.dur * 0.6, 0.2, 1.2), lvl = 1 - d.duck * 0.75, end = t + hold;
      if (R.duckEnd > t) { lvl = Math.min(lvl, R.duckLvl); end = Math.max(end, R.duckEnd); }
      if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else g.cancelScheduledValues(t);
      g.setTargetAtTime(lvl, t, 0.012);
      g.setTargetAtTime(1, end, 0.25);
      R.duckLvl = lvl; R.duckEnd = end;
    }
    return vg;
  }

  // 曲の1インスタンス（配線だけ。鳴らすのは fire）
  function makeSong(R, name, cal) {
    var sg = song(name), inst = { name: name, sg: sg, tracks: [] };
    inst.pre = gain(R, 1); inst.dry = gain(R, cal); inst.wetSum = gain(R, 1); inst.wet = gain(R, cal);
    inst.tl = {};   // 緊張の段ごとの出口（段 → { d: そのまま, w: 残響へ }）
    if (sg.lp) { var lp = filt(R, 'lowpass', sg.lp, 0.5); inst.pre.connect(lp); lp.connect(inst.dry); }
    else inst.pre.connect(inst.dry);
    inst.dry.connect(R.bgmBus); inst.wetSum.connect(inst.wet); inst.wet.connect(R.bgmRevIn);
    sg.tracks.forEach(function (tr) {
      var g = gain(R, tr.vol), last = g;
      if (tr.pan) { last = panner(R, tr.pan); g.connect(last); }
      var L = tr.layer && tensLayer(R, inst, tr.layer);
      last.connect(L ? L.d : inst.pre);
      if (tr.rev) { var sd = gain(R, tr.rev); last.connect(sd); sd.connect(L ? L.w : inst.wetSum); }
      inst.tracks.push({ g: g, def: tr });
    });
    return inst;
  }
  function tensLayer(R, inst, k) {
    if (!inst.tl[k]) { var d = gain(R, 0), w = gain(R, 0); d.connect(inst.pre); w.connect(inst.wetSum); inst.tl[k] = { d: d, w: w }; }
    return inst.tl[k];
  }
  // 緊張 x（0..1）に対する段 k の大きさ。段 1 は 0〜0.3、段 2 は 0.5〜0.75、段 3 は 0.8〜1 でふくらむ
  var TENS_RANGE = { 1: [0, 0.3], 2: [0.5, 0.75], 3: [0.8, 1] };
  function tensLv(k, x) {
    var r = TENS_RANGE[k] || [0, 1], u = clamp((x - r[0]) / Math.max(1e-6, r[1] - r[0]), 0, 1);
    return u * u * (3 - 2 * u);
  }
  function setTens(inst, x, now, tc) {
    Object.keys(inst.tl).forEach(function (k) {
      var v = tensLv(+k, x), L = inst.tl[k];
      if (now == null) { L.d.gain.value = v; L.w.gain.value = v; }
      else { L.d.gain.setTargetAtTime(v, now, tc); L.w.gain.setTargetAtTime(v, now, tc); }
    });
  }
  function fire(R, inst, ev, time) {
    var tr = inst.tracks[ev.tr], d = tr.def;
    var dur = ev.len * inst.sg.beat / 4 * (d.gate == null ? 0.9 : d.gate);
    I[d.inst](R, tr.g, time, ev.n, dur, ev.v, ev.x || d.x);
  }
  function calBgm(name) { return CAL.bgm[name] || CAL_BGM_DEFAULT; }

  // =====================================================================
  //  実機側の状態
  // =====================================================================
  var L = null;            // 実機の配線
  var cur = null;          // 鳴っている曲
  var want = null;         // init 前に頼まれた曲
  var timer = null;
  var tension = 0;
  var vols = { master: 1, bgm: 1, sfx: 1 };
  var lastAt = {}, variant = {};
  var LOOK = 0.25;

  function init() {
    if (L) { resume(); return true; }
    if (!AC) return false;
    try {
      var ctx;
      try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { ctx = new AC(); }
      L = buildRig(ctx, true, TRIM_FALLBACK);
      L.master.gain.value = vols.master; L.bgmVol.gain.value = vols.bgm; L.sfxVol.gain.value = vols.sfx;
      if (OAC) limiterTrim().then(function (v) { L.trim.gain.value = v; });
      resume();
      if (want) { var w = want; want = null; bgm(w); }
      return true;
    } catch (e) {
      L = null;
      return false;
    }
  }
  function resume() {
    if (L && L.ctx.state === 'suspended' && L.ctx.resume) { try { var p = L.ctx.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  }

  // 「…ん？」の猶予のチクタク。AU.sfx('clock', { dur: 秒 }) で始まり、dur 秒でちょうど終わる。
  // だんだん速く（0.34 → 0.13 秒おき）・高く（+5 半音）・大きく。
  // AU.sfx('clock_stop') か、結果の音（言い訳・納得・半信半疑・発覚・ハリセンの当たり）が鳴ると止まる
  var clockNodes = [], CLOCK_STOP = { clock_stop: 1, goma_try: 1, goma_ok: 1, goma_half: 1, gasp: 1, harisen: 1 };
  function clockSched(R, t0, D, out) {
    var t = 0, i = 0, list = [];
    while (t < D - 0.02 && i < 200) {
      var u = t / D;
      list.push({ at: t0 + t, k: i % 2, pitch: Math.pow(2, 5 * u / 12), vol: 0.7 + 0.3 * u });
      t += 0.34 - 0.21 * u; i++;
    }
    list.forEach(function (q, j) { out.push(playSfx(R, 'clock_tick', q.at, { k: q.k, pitch: q.pitch, vol: q.vol, _v: j + 1 })); });
  }
  function clockStop() {
    clockNodes.forEach(function (g) { try { g.disconnect(); } catch (e) {} });
    clockNodes = [];
  }
  function sfx(name, opts) {
    if (L && CLOCK_STOP[name]) clockStop();
    if (L && name === 'clock') {
      var D = clamp(+(opts && opts.dur) || 2, 0.3, 12);
      clockStop();
      var mine = clockNodes;
      try { clockSched(L, L.ctx.currentTime + 0.02, D, mine); } catch (e) {}
      setTimeout(function () { if (clockNodes === mine) clockStop(); }, (D + 1) * 1000);
      return;
    }
    if (!L || !S[name]) return;
    resume();
    var now = L.ctx.currentTime;
    if (lastAt[name] != null && now - lastAt[name] < 0.03) return;    // 同じ音の重ね打ちを防ぐ
    lastAt[name] = now;
    opts = opts || {};
    var o = { vol: opts.vol, pitch: opts.pitch, _v: 1 + Math.floor(Math.random() * 1e6) };   // 毎回ちがう _v → ばらつき
    if (name === 'step' || name === 'step_heavy') {                   // 足音は毎回ちょっと違う
      variant[name] = ((variant[name] || 0) + 1 + Math.floor(Math.random() * 2)) % 4;
      o._v = variant[name] + 4 * (1 + Math.floor(Math.random() * 1e5));
      o.vol = (o.vol == null ? 1 : o.vol) * (0.8 + Math.random() * 0.35);
      o.pitch = (+o.pitch > 0 ? +o.pitch : 1) * (0.94 + Math.random() * 0.12);
    }
    var vg;
    try { vg = playSfx(L, name, now + 0.005, o); } catch (e) { return; }
    if (vg) setTimeout(function () { try { vg.disconnect(); } catch (e) {} }, (S[name].dur + 2.5) * 1000);
  }

  function applyTension(inst, tc) {
    if (!L || !inst) return;
    var now = L.ctx.currentTime;
    setTens(inst, tension, now, tc);
  }
  function setTension(x) {
    tension = clamp(+x || 0, 0, 1);
    applyTension(cur, 0.25);
  }

  function kill(inst, fade) {
    var now = L.ctx.currentTime, tc = Math.max(fade, 0.02) / 3;
    inst.dead = true;
    inst.dry.gain.setTargetAtTime(0, now, tc);
    inst.wet.gain.setTargetAtTime(0, now, tc);
    setTimeout(function () { try { inst.dry.disconnect(); inst.wet.disconnect(); } catch (e) {} }, (fade + 3) * 1000);
  }

  function tick() {
    var inst = cur;
    if (!inst || !L) return;
    var sg = inst.sg, now = L.ctx.currentTime, look = (typeof document !== 'undefined' && document.hidden) ? 1.5 : LOOK;
    for (var guard = 0; guard < 20000; guard++) {
      if (inst.idx >= sg.ev.length) {                       // 1周の終わり → ループ位置へ
        var end = inst.t0 + stime(sg, sg.steps) - stime(sg, inst.from);
        if (end >= now + look) break;
        inst.t0 = end; inst.from = sg.loopFrom; inst.idx = 0;
        while (inst.idx < sg.ev.length && sg.ev[inst.idx].s < inst.from) inst.idx++;
        continue;
      }
      var ev = sg.ev[inst.idx], tm = inst.t0 + stime(sg, ev.s) - stime(sg, inst.from);
      if (tm >= now + look) break;
      if (tm >= now - 0.02) { try { fire(L, inst, ev, Math.max(tm, now)); } catch (e) {} }   // 遅れすぎた音は捨てる
      inst.idx++;
    }
  }

  function bgm(name) {
    if (name === 'tension') { tension = 1; name = 'lunch'; }
    else if (name === 'lunch') tension = 0;
    if (!SONG_DEFS[name]) return;
    if (!L) { want = name; return; }
    resume();
    if (cur && cur.name === name) { applyTension(cur, 0.25); return; }
    if (cur) kill(cur, 0.35);
    var inst = makeSong(L, name, calBgm(name));
    inst.t0 = L.ctx.currentTime + 0.08; inst.from = 0; inst.idx = 0;
    cur = inst;
    setTens(inst, tension);
    if (!timer) timer = setInterval(tick, 40);
    tick();
  }
  function stopBgm(fadeSec) {
    want = null;
    if (!L || !cur) return;
    kill(cur, fadeSec == null ? 0.5 : Math.max(0, +fadeSec || 0));
    cur = null;
    if (timer) { clearInterval(timer); timer = null; }
  }
  function setVolume(kind, v) {
    if (!(kind in vols)) return;
    vols[kind] = clamp(+v || 0, 0, 1);
    if (!L) return;
    var node = kind === 'master' ? L.master : kind === 'bgm' ? L.bgmVol : L.sfxVol;
    node.gain.setTargetAtTime(vols[kind], L.ctx.currentTime, 0.03);
  }

  // =====================================================================
  //  オフライン計測（_audio-test.html 用）。耳で確かめられない分、数字で確かめる
  // =====================================================================
  function render(kind, name, opts) {
    opts = opts || {};
    if (!OAC) return Promise.reject(new Error('OfflineAudioContext がない'));
    var sr = 44100;
    return (opts.chain ? limiterTrim() : Promise.resolve(1)).then(function (trim) {
      var oc, R;
      if (kind === 'sfx') {
        oc = new OAC(2, Math.ceil((S[name].dur + 1.3) * sr), sr);
        R = buildRig(oc, !!opts.chain, trim);
        playSfx(R, name, 0.02, { raw: opts.raw, pitch: opts.pitch, vol: opts.vol, _v: opts._v });
      } else {
        // kind 'bgm'（opts.sfx を渡すと、その効果音を at 秒に全部重ねる＝最悪ケースの確認）
        var tens = name === 'tension' ? 1 : (opts.tension || 0), sname = name === 'tension' ? 'lunch' : name, sg = song(sname);
        var bars = opts.bars || sg.bars, total = stime(sg, bars * 16);
        oc = new OAC(2, Math.ceil((total + 1.2) * sr), sr);
        R = buildRig(oc, !!opts.chain, trim);
        seed(hash(sname));
        var inst = makeSong(R, sname, opts.raw ? 1 : calBgm(sname));
        setTens(inst, tens);
        var t0 = 0.02, from = 0, done = 0, list = [];
        while (done < bars * 16) {
          for (var i = 0; i < sg.ev.length; i++) {
            var ev = sg.ev[i];
            if (ev.s < from || done + ev.s - from >= bars * 16) continue;
            if (opts.solo != null && ev.tr !== opts.solo) continue;
            list.push({ t: t0 + stime(sg, ev.s) - stime(sg, from), ev: ev });
          }
          t0 += stime(sg, sg.steps) - stime(sg, from); done += sg.steps - from; from = sg.loopFrom;
        }
        // 全部の音を先に並べるとノードが数千個になって激遅なので、0.5 秒ずつ止めては次を並べる
        var pos = 0, chunk = 0.5;
        var sched = function (T) {
          while (pos < list.length && list[pos].t < T + chunk + 0.01) { fire(R, inst, list[pos].ev, list[pos].t); pos++; }
        };
        if (oc.suspend) {
          sched(0);
          for (var T = chunk; T < total + 0.5; T += chunk) (function (T) {
            oc.suspend(T).then(function () { sched(T); oc.resume(); });
          })(T);
        } else {
          sched(1e9);
        }
        (opts.sfx || []).forEach(function (n) { playSfx(R, n, opts.at || 1, {}); });
      }
      return oc.startRendering();
    });
  }
  function meta() {
    var m = { sfx: {}, bgm: {}, cal: CAL, bgmRmsTarget: BGM_RMS_TARGET, bgmPeakMax: BGM_PEAK_MAX, bgmLoudTarget: BGM_LOUD_TARGET, sfxNew: SFX_NEW.slice(), sfxAlt: SFX_ALT.slice() };
    SFX_NAMES.forEach(function (n) { m.sfx[n] = { dur: S[n].dur, tgt: S[n].tgt, duck: S[n].duck, rev: S[n].rev }; });
    Object.keys(SONG_DEFS).forEach(function (n) {
      var sg = song(n);
      m.bgm[n] = { bpm: sg.bpm, bars: sg.bars, loopFrom: sg.loopFrom / 16, sec: stime(sg, sg.steps), tracks: sg.tracks.map(function (t) { return t.name; }) };
    });
    return m;
  }

  var API = {
    init: init,
    sfx: sfx,
    bgm: bgm,
    stopBgm: stopBgm,
    setVolume: setVolume,
    setTension: setTension,
    SFX: SFX_NAMES.slice(),
    BGM: BGM_NAMES.slice(),
    get ready() { return !!L; },
    get state() { return L ? L.ctx.state : 'none'; },
    get current() { return cur ? cur.name : null; },
    SFX_NEW: SFX_NEW.slice(),
    SFX_ALT: SFX_ALT.slice(),
    _render: render,
    _meta: meta,
    _limiterTrim: limiterTrim
  };
  var cs = typeof document !== 'undefined' && document.currentScript;
  if (cs && cs.dataset && cs.dataset.next) window.AU_NEXT = API;
  else window.GOKUJO_AUDIO = API;
})();
