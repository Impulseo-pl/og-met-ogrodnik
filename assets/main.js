// OG-MET Ogrodnik - interaktywność: menu na telefonie, cień paska, wjazd sekcji, podgląd zdjęć
(function () {
  // ---- menu na telefonie ----
  var toggle = document.getElementById('navToggle');
  var links = document.getElementById('navLinks');
  var nav = document.getElementById('nav');
  var backdrop = document.createElement('div');
  backdrop.className = 'nav-backdrop';
  document.body.appendChild(backdrop);
  function closeMenu(){ if (!links) return; links.classList.remove('open'); toggle.classList.remove('open'); toggle.setAttribute('aria-expanded','false'); backdrop.classList.remove('show'); }
  function openMenu(){ links.classList.add('open'); toggle.classList.add('open'); toggle.setAttribute('aria-expanded','true'); backdrop.classList.add('show'); }
  if (toggle && links) toggle.addEventListener('click', function(){ links.classList.contains('open') ? closeMenu() : openMenu(); });
  backdrop.addEventListener('click', closeMenu);
  if (links) links.querySelectorAll('a').forEach(function(a){ a.addEventListener('click', closeMenu); });

  // ---- cień paska po przewinięciu ----
  function onScroll(){ if (!nav) return; if (window.scrollY > 10) nav.classList.add('scrolled'); else nav.classList.remove('scrolled'); }
  window.addEventListener('scroll', onScroll, { passive:true });
  requestAnimationFrame(onScroll);

  // ---- wjazd sekcji przy przewijaniu ----
  var els = [].slice.call(document.querySelectorAll('.reveal'));
  function show(el){ el.classList.add('in'); }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){ if (e.isIntersecting){ show(e.target); io.unobserve(e.target); } });
    }, { threshold:.12, rootMargin:'0px 0px -40px 0px' });
    els.forEach(function(el){ io.observe(el); });
    // Bezpiecznik: w karcie otwartej w tle obserwator bywa uśpiony i sekcje zostają
    // niewidoczne. Dosłaniamy to, co jest w kadrze, przy przewijaniu, zmianie okna i powrocie do karty.
    var odslon = function(){
      var h = window.innerHeight || document.documentElement.clientHeight;
      els.forEach(function(el){
        if (el.classList.contains('in')) return;
        var r = el.getBoundingClientRect();
        if (r.top < h - 20 && r.bottom > 0) show(el);
      });
    };
    requestAnimationFrame(odslon);
    window.addEventListener('scroll', odslon, { passive:true });
    window.addEventListener('resize', odslon);
    document.addEventListener('visibilitychange', function(){ if (!document.hidden) odslon(); });
    setTimeout(odslon, 1200);
  } else {
    els.forEach(show);
  }

  // ---- podgląd zdjęć z galerii ----
  var lb = document.getElementById('lightbox');
  if (lb) {
    var lbImg = document.getElementById('lbImg');
    var lbCap = document.getElementById('lbCap');
    var tiles = [].slice.call(document.querySelectorAll('.gallery .tile'));
    var idx = 0;
    function pokaz(i){ idx = (i + tiles.length) % tiles.length; var t = tiles[idx]; lbImg.src = t.getAttribute('href'); lbImg.alt = t.getAttribute('data-cap') || ''; lbCap.textContent = t.getAttribute('data-cap') || ''; }
    function openLb(i){ pokaz(i); lb.classList.add('open'); lb.setAttribute('aria-hidden','false'); document.body.style.overflow = 'hidden'; }
    function closeLb(){ lb.classList.remove('open'); lb.setAttribute('aria-hidden','true'); document.body.style.overflow = ''; }
    tiles.forEach(function(t,i){ t.addEventListener('click', function(ev){ ev.preventDefault(); openLb(i); }); });
    document.getElementById('lbClose').addEventListener('click', closeLb);
    document.getElementById('lbPrev').addEventListener('click', function(){ pokaz(idx-1); });
    document.getElementById('lbNext').addEventListener('click', function(){ pokaz(idx+1); });
    lb.addEventListener('click', function(e){ if (e.target === lb) closeLb(); });
    document.addEventListener('keydown', function(e){
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') pokaz(idx-1);
      if (e.key === 'ArrowRight') pokaz(idx+1);
    });
  }
})();

// LICZNIK WAŻNOŚCI DEMA (K. 09.08: pełne odliczanie dni/godzin/minut/sekund).
// Nie wita klienta przy wejściu - wjeżdża po zejściu z pierwszego ekranu i chowa się po powrocie na górę.
(function () {
  var el = document.querySelector('.demo-wazne');
  if (!el || !el.getAttribute('data-do')) return;
  var koniec = new Date(el.getAttribute('data-do') + 'T23:59:59');
  if (isNaN(koniec)) return;
  var txt = el.querySelector('.dw-txt') || el;
  var dwa = function (n) { return (n < 10 ? '0' : '') + n; };
  var cykl = parseInt(el.getAttribute('data-cykl') || '0', 10);   // dni; 0 = brak wznowienia
  function tyka() {
    var teraz = new Date(), ms = koniec - teraz;
    while (ms <= 0 && cykl > 0) {
      koniec = new Date(koniec.getTime() + cykl * 86400000);
      ms = koniec - teraz;
    }
    if (ms <= 0) { txt.innerHTML = 'Wersja pokazowa wygasła'; el.classList.add('is-koniec'); return false; }
    var s = Math.floor(ms / 1000), d = Math.floor(s / 86400);
    var g = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sek = s % 60;
    var zegar = dwa(g) + ':' + dwa(m) + ':' + dwa(sek);
    txt.innerHTML = d > 0
      ? 'Wersja pokazowa · <b>' + d + ' dni</b> <span class="dw-zeg">' + zegar + '</span>'
      : 'Wersja pokazowa · <b class="dw-pilne">' + zegar + '</b>';
    el.classList.toggle('is-pilne', d === 0);
    return true;
  }
  if (tyka() !== false) setInterval(tyka, 1000);
  el.hidden = false;
  var tick = false;
  function stan() {
    el.classList.toggle('is-on', (window.scrollY || 0) > window.innerHeight * 0.55);
    tick = false;
  }
  window.addEventListener('scroll', function () {
    if (tick) return; tick = true; requestAnimationFrame(stan);
  }, { passive: true });
  stan();
})();

// DOLNY PASEK NA TELEFONIE: chowa się, gdy w kadrze jest stopka albo pas z tymi samymi przyciskami.
(function () {
  try {
    var pasek = document.querySelector('.sticky-call');
    if (!pasek || !('IntersectionObserver' in window)) return;
    var cele = document.querySelectorAll('footer, .ctaband, .contact');
    if (!cele.length) return;
    var widoczne = 0;
    var io = new IntersectionObserver(function (wpisy) {
      wpisy.forEach(function (w) { widoczne += w.isIntersecting ? 1 : -1; });
      if (widoczne < 0) widoczne = 0;
      pasek.classList.toggle('schowany', widoczne > 0);
    }, { threshold: 0.01 });
    cele.forEach(function (el) { io.observe(el); });
  } catch (e) {}
})();
