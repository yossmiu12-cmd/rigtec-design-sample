/* 下層ページ共通の動き（メニュー開閉・よくある質問・お知らせの絞り込み・スクロール表示）
   文章・画像・余白は各ページの HTML に直接書かれており、このファイルは書き換えません。 */
(function () {
  'use strict';
  var each = function (sel, fn, root) { Array.prototype.forEach.call((root || document).querySelectorAll(sel), fn); };

  // --- ヘッダー：サービス一覧のドロップダウン（PC） ---
  each('[data-rt-dropdown]', function (wrap) {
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

  // --- よくある質問の開閉 ---
  each('button[data-rt-faq]', function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    var icon = btn.querySelector('[data-rt-icon]');
    btn.addEventListener('click', function () {
      var open = panel.hidden;
      panel.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (icon) icon.textContent = open ? '−' : '+';
    });
  });

  // --- お知らせ一覧：カテゴリの絞り込み ---
  each('[role="tablist"][data-rt-filter]', function (list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    var panel = list.parentElement.querySelector('[role="tabpanel"]');
    var pick = function (i) {
      var cat = tabs[i].textContent.trim(), shown = 0;
      tabs.forEach(function (t, j) { t.setAttribute('aria-selected', i === j ? 'true' : 'false'); });
      each('li[data-rt-cats]', function (li) {
        var on = i === 0 || li.getAttribute('data-rt-cats').split('|').indexOf(cat) >= 0;
        li.hidden = !on; if (on) shown++;
      }, panel);
      var ul = panel.querySelector('ul'); if (ul) ul.hidden = shown === 0;
      var empty = panel.querySelector('[data-rt-empty]'); if (empty) empty.hidden = shown > 0;
    };
    tabs.forEach(function (t, i) { t.addEventListener('click', function () { pick(i); }); });
  });


  // --- スクロール時の表示アニメーション ---
  // 編集画面（iframe 内）や「動きを減らす」設定では動かさず、そのまま表示します。
  var inFrame = false;
  try { inFrame = window.self !== window.top; } catch (e) { inFrame = true; }
  if (inFrame || !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var SEL = 'h1,h2,p,article,figure,[data-rt-img],[role="tablist"],dl > div,ul > li,ol > li,form';
  var pending = [];
  each('main[data-rt-motion] section', function (sec) {
    each(SEL, function (el) {
      if (el.hasAttribute('data-rt-i') || el.closest('nav') || el.offsetParent === null) return;
      for (var p = el.parentElement; p && p !== sec; p = p.parentElement) if (p.hasAttribute('data-rt-i')) return;
      el.setAttribute('data-rt-i', String(Math.min(Array.prototype.indexOf.call(el.parentElement.children, el), 5)));
      el.setAttribute('data-rt-pend', '');
      pending.push(el);
    }, sec);
  });
  document.documentElement.classList.add('rt-motion');
  var io;
  var reveal = function (el) { el.setAttribute('data-rt-anim', ''); el.removeAttribute('data-rt-pend'); io.unobserve(el); };
  var sweep = function () {
    var h = window.innerHeight;
    each('[data-rt-pend][data-rt-anim]', function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < h * 0.94 && r.bottom > 0) reveal(el);
    });
  };
  io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) reveal(e.target); }); },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  requestAnimationFrame(function () { requestAnimationFrame(function () {
    pending.forEach(function (el) { el.setAttribute('data-rt-anim', ''); io.observe(el); });
    sweep();
  }); });

  // 背景の模様をゆっくり動かす
  var shapes = Array.prototype.map.call(document.querySelectorAll('main[data-rt-motion] img[src*="assets/patterns"]'), function (el, k) {
    return { el: el, f: [0.12, -0.08, 0.16, -0.1, 0.09, -0.14][k % 6], r: k % 2 ? -1 : 1 };
  });
  var raf = 0;
  var onScroll = function () {
    sweep();
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      var vh = window.innerHeight;
      shapes.forEach(function (s) {
        var b = s.el.parentElement.getBoundingClientRect();
        var d = b.top + b.height / 2 - vh / 2;
        s.el.style.transform = 'translateY(' + (d * s.f).toFixed(1) + 'px) rotate(' + (d * 0.02 * s.r).toFixed(2) + 'deg)';
      });
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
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

// --- コラムのキーワード検索：記事のタイトル・カテゴリ・説明文から絞り込む ---
(function () {
  'use strict';
  var form = document.querySelector('[data-rt-search]');
  var box = document.querySelector('[data-rt-search-results]');
  if (!form || !box) return;
  var input = form.querySelector('input[type="search"]');
  var status = box.querySelector('[data-rt-search-status]');
  var items = Array.prototype.slice.call(box.querySelectorAll('[data-rt-search-item]'));
  function norm(s) {
    s = (s || '').normalize ? (s || '').normalize('NFKC') : (s || '');
    // カタカナ→ひらがな、小文字化
    return s.toLowerCase().replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); });
  }
  items.forEach(function (li) { li._t = norm(li.getAttribute('data-text') + ' ' + li.textContent); });
  function run(q, push) {
    var words = norm(q).split(/\s+/).filter(Boolean);
    if (!words.length) { box.hidden = true; if (push) history.replaceState(null, '', location.pathname + '#sec-1'); return; }
    var n = 0;
    items.forEach(function (li) {
      var hit = words.every(function (w) { return li._t.indexOf(w) !== -1; });
      li.hidden = !hit; if (hit) n++;
    });
    status.textContent = n ? '「' + q.trim() + '」の検索結果：' + n + '件' : '「' + q.trim() + '」に一致する記事は見つかりませんでした。別の言葉でお試しください。';
    box.hidden = false;
    if (push) history.replaceState(null, '', location.pathname + '?q=' + encodeURIComponent(q.trim()) + '#sec-1');
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); run(input.value, true); });
  input.addEventListener('input', function () { run(input.value, false); });
  var q0 = new URLSearchParams(location.search).get('q');
  if (q0) { input.value = q0; run(q0, false); }
})();
