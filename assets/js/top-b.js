// Heroのスクロール演出：絵がぼやけて消える → 文字だけ残る → ピコたちが浮かんでくる
// 「動きを減らす」設定・編集画面（iframe）・JavaScriptなしでは動かさず、ふつうのHeroを表示する
(function () {
  'use strict';
  var hero = document.querySelector('.nd-hero'), stage = hero && hero.querySelector('.nb-stage');
  var framed = true; try { framed = window.self !== window.top; } catch (e) {}
  if (!stage || framed || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var arts = hero.querySelectorAll('.nd-hero__art>img'), picos = [].slice.call(hero.querySelectorAll('.nb-pico'));
  var art = hero.querySelector('.nd-hero__art'), copy = hero.querySelector('.nd-hero__copy');
  var run = 1, top = 76, raf = 0, shrink = 1;
  var clamp = function (v) { return Math.max(0, Math.min(1, v)); };
  var back = function (t) { var u = t - 1; return 1 + 2.2 * u * u * u + 1.2 * u * u; }; // 少し行き過ぎて戻る
  // ピコをコピーのまわりに少し横長の円で、上から時計回りで並べる。コピーは輪に収まる大きさまで縮める
  var ring = function (cut) {
    var w = art.offsetWidth, h = art.offsetHeight, pw = picos[0].offsetWidth, ph = pw * 226 / 186;
    var cx = copy.offsetLeft + copy.offsetWidth / 2, cy = copy.offsetTop + copy.offsetHeight / 2;
    var up = Math.max(cy - cut - 8, 0), down = h - cy + 2;
    cy += (down - up) / 2; // 上下の余白が同じになる位置を輪の中心にする
    var wide = 1.28; // 横長の度合い（1でまんまる）
    var side = Math.min(cx, w - cx) - pw / 2 + 10, R = Math.min((up + down) / 2 - ph / 2, side / 1.15), Rx = Math.min(R * wide, side);
    shrink = Math.min(1, (Rx - pw / 2 - Math.max(16, w * 0.03)) / (copy.offsetWidth / 2));
    copy.style.setProperty('--nb-dy', (cy - copy.offsetTop - copy.offsetHeight / 2).toFixed(1));
    picos.forEach(function (el, i) {
      var a = i / picos.length * Math.PI * 2;
      el.style.left = (cx + Rx * Math.sin(a)).toFixed(1) + 'px'; el.style.top = (cy - R * Math.cos(a)).toFixed(1) + 'px';
    });
  };
  var measure = function () {
    var vh = window.innerHeight, head = document.querySelector('header').offsetHeight;
    run = Math.round(vh * (window.innerWidth < 768 ? 0.95 : 1.2));
    top = Math.min(head, vh - stage.offsetHeight);
    hero.style.setProperty('--nb-run', run + 'px'); hero.style.setProperty('--nb-top', top + 'px');
    ring(Math.max(0, head - top));
    draw();
  };
  var draw = function () {
    raf = 0;
    var pad = parseFloat(getComputedStyle(hero).paddingTop);
    var p = clamp((top - hero.getBoundingClientRect().top - pad) / run), vh = window.innerHeight;
    var b = clamp((p - 0.03) / 0.33);
    arts.forEach(function (el) {
      el.style.filter = b ? 'blur(' + (b * 18).toFixed(1) + 'px)' : ''; el.style.opacity = (1 - b * b).toFixed(3);
      el.style.scale = (1 + b * 0.06).toFixed(3); el.style.visibility = b >= 1 ? 'hidden' : '';
    });
    var e = b * b * (3 - 2 * b), dy = parseFloat(copy.style.getPropertyValue('--nb-dy')) || 0;
    copy.style.transform = b ? 'translateY(' + (dy * e).toFixed(1) + 'px) scale(' + (1 - (1 - shrink) * e).toFixed(4) + ')' : '';
    picos.forEach(function (el, i) {
      var t = clamp((p - 0.48 - i * 0.027) / 0.27);
      el.style.opacity = clamp(t * 3).toFixed(3); el.style.visibility = t ? 'visible' : 'hidden';
      el.style.transform = 'translate(-50%,-50%) translate3d(0,' + ((1 - back(t)) * vh * 0.55).toFixed(1) + 'px,0) rotate(' + ((1 - t) * (i % 2 ? 24 : -24)).toFixed(1) + 'deg)';
    });
  };
  var ask = function () { if (!raf) raf = requestAnimationFrame(draw); };
  hero.classList.add('nb-scene');
  measure();
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', measure); addEventListener('load', measure);
})();
