/* TOPページの動き（メニュー開閉・詳細の開閉・タブ・スクロール表示）
   文章・画像・余白は index.html に直接書かれており、このファイルは書き換えません。 */
(function () {
  'use strict';

  // --- ヘッダー：サービス一覧のドロップダウン（PC） ---
  document.querySelectorAll('[data-rt-dropdown]').forEach(function (wrap) {
    var btn = wrap.querySelector('button[aria-controls]');
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    var set = function (open) { btn.setAttribute('aria-expanded', open ? 'true' : 'false'); panel.hidden = !open; };
    wrap.addEventListener('mouseenter', function () { set(true); });
    wrap.addEventListener('mouseleave', function () { set(false); });
    btn.addEventListener('click', function () { set(panel.hidden); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
  });

  // --- ヘッダー：メニューボタン（タブレット・スマートフォン） ---
  var burger = document.querySelector('button[aria-controls="rt-mobile-menu"]');
  var menu = document.getElementById('rt-mobile-menu');
  if (burger && menu) {
    burger.addEventListener('click', function () {
      var open = menu.hidden;
      menu.hidden = !open;
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 1200 && !menu.hidden) { menu.hidden = true; burger.setAttribute('aria-expanded', 'false'); }
    });
  }

  // --- サービスの「詳細を見る」 ---
  document.querySelectorAll('button[data-rt-accordion]').forEach(function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    var label = btn.querySelector('[data-rt-label]');
    var icon = btn.querySelector('[data-rt-icon]');
    var closedText = label.textContent;
    btn.addEventListener('click', function () {
      var open = panel.hidden;
      panel.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      label.textContent = open ? btn.getAttribute('data-open-label') : closedText;
      icon.textContent = open ? '−' : '+';
    });
  });

  // --- I-connect の機能タブ ---
  document.querySelectorAll('[role="tablist"]').forEach(function (list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    var pick = function (i, focus) {
      tabs.forEach(function (t, j) {
        var on = i === j;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.setAttribute('tabindex', on ? '0' : '-1');
        var p = document.getElementById(t.getAttribute('aria-controls'));
        if (p) p.hidden = !on;
      });
      if (focus) tabs[i].focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pick(i); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') pick((i + 1) % tabs.length, true);
        if (e.key === 'ArrowLeft') pick((i - 1 + tabs.length) % tabs.length, true);
      });
    });
  });

  // --- スクロール時の表示アニメーション ---
  // 編集画面（iframe 内）や「動きを減らす」設定では動かさず、そのまま表示します。
  var inFrame = false;
  try { inFrame = window.self !== window.top; } catch (e) { inFrame = true; }
  if (inFrame || !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var sel = 'main section h1,main section h2,main section > div > div > span:first-child,main section p,main section article,main section figure,main section [role="img"],main section [role="tablist"],main section dl > div,main section ul > li,main section a[style*="border-radius:6px"]';
  var picked = [];
  var isInside = function (el) { for (var r = el.parentElement; r; r = r.parentElement) if (picked.indexOf(r) >= 0) return true; return false; };
  Array.prototype.forEach.call(document.querySelectorAll(sel), function (el) {
    if (el.offsetParent === null || isInside(el)) return;
    picked.push(el);
  });
  var pending = picked;
  pending.forEach(function (el) {
    var idx = Math.min(Array.prototype.indexOf.call(el.parentElement.children, el), 5);
    el.setAttribute('data-rt-i', String(idx));
    el.setAttribute('data-rt-pend', '');
  });
  document.documentElement.classList.add('rt-motion');
  var reveal = function (el) { el.setAttribute('data-rt-anim', ''); el.removeAttribute('data-rt-pend'); io.unobserve(el); };
  // 画像枠は切り抜き状態だと交差判定されないことがあるため、位置でも確認する
  var sweep = function () {
    var h = window.innerHeight;
    Array.prototype.forEach.call(document.querySelectorAll('[data-rt-pend][data-rt-anim]'), function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < h * 0.94 && r.bottom > 0) reveal(el);
    });
  };
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) reveal(e.target); }); },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  // 2フレーム待ってから observe（初期状態を確定させてからトランジションを有効にする）
  requestAnimationFrame(function () { requestAnimationFrame(function () {
    pending.forEach(function (el) { el.setAttribute('data-rt-anim', ''); io.observe(el); });
    sweep();
  }); });

  // 背景の模様をゆっくり動かす
  var shapes = Array.prototype.map.call(document.querySelectorAll('img[src*="/rigtec-design-sample/assets/patterns"]'), function (el, i) {
    return { el: el, f: [0.12, -0.08, 0.16, -0.1, 0.09, -0.14][i % 6], r: i % 2 ? -1 : 1 };
  });
  var raf = 0;
  var onScroll = function () {
    sweep();
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      var h = window.innerHeight;
      shapes.forEach(function (s) {
        var b = s.el.parentElement.getBoundingClientRect();
        var a = b.top + b.height / 2 - h / 2;
        s.el.style.transform = 'translateY(' + (a * s.f).toFixed(1) + 'px) rotate(' + (a * 0.02 * s.r).toFixed(2) + 'deg)';
      });
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();

// --- ヒーロー動画：音声のオン／オフ（オンにすると最初から音声付きで再生。再生バーは出さない） ---
(function () {
  'use strict';
  document.querySelectorAll('[data-rt-video]').forEach(function (box) {
    var id = box.getAttribute('data-rt-video');
    var frame = box.querySelector('iframe');
    var btn = box.querySelector('[data-rt-sound]');
    if (!frame || !btn) return;
    var base = 'https://player.vimeo.com/video/' + id + '?autopause=0&dnt=1&loop=1&autoplay=1';
    var muted = base + '&background=1&muted=1';
    var sound = base + '&muted=0&controls=0&title=0&byline=0&portrait=0&playsinline=1';
    btn.addEventListener('click', function () {
      var on = btn.getAttribute('aria-pressed') !== 'true';
      frame.src = on ? sound : muted;
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.querySelector('[data-rt-sound-icon]').textContent = on ? '🔊' : '🔇';
      btn.querySelector('[data-rt-sound-label]').textContent = on ? '音声をオフ' : '音声をオン';
      btn.setAttribute('aria-label', on ? '音声をオフ' : '音声をオン');
    });
  });
})();

// --- 右下の予約ボタン：閉じたらこのタブを閉じるまで出さない／相談・問い合わせページでは出さない ---
(function () {
  'use strict';
  var box = document.querySelector('[data-rt-fcta]');
  if (!box) return;
  var key = 'rt-fcta-closed';
  var onContact = /^\/rigtec-design-sample\/contact(\/|$)/.test(location.pathname);
  try { if (onContact || sessionStorage.getItem(key)) box.hidden = true; } catch (e) { if (onContact) box.hidden = true; }
  var btn = box.querySelector('[data-rt-fcta-close]');
  if (btn) btn.addEventListener('click', function () {
    box.hidden = true;
    try { sessionStorage.setItem(key, '1'); } catch (e) {}
  });
})();
