(function () {
  'use strict';
  var L = window.HisnLogic;
  var SETS = window.HISN_DATA.sets;
  var VERSION = '0.1.0';

  /* ---------- تخزين محلي ---------- */
  function load(key, fallback) {
    try { var v = localStorage.getItem('hisn.' + key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem('hisn.' + key, JSON.stringify(value)); } catch (e) {}
  }

  var settings = Object.assign({ dark: false, fontSize: 32, vibrate: true }, load('settings', {}));
  // تقدم كل باب: { [setKey]: {index, count, day} } — يُصفَّر لو من يوم فات
  var progress = load('progress', {});
  var doneSets = load('doneSets', {}); // { 'YYYY-MM-DD': [setKey,...] }

  function todayKey() { return L.dayKey(new Date()); }
  function progressOf(setKey) {
    var p = progress[setKey];
    if (!p || p.day !== todayKey()) return { index: 0, count: 0 };
    return { index: p.index, count: p.count };
  }
  function saveProgress(setKey, state) {
    progress[setKey] = { index: state.index, count: state.count, day: todayKey() };
    save('progress', progress);
  }
  function markDone(setKey) {
    var t = todayKey();
    doneSets[t] = doneSets[t] || [];
    if (doneSets[t].indexOf(setKey) === -1) { doneSets[t].push(setKey); save('doneSets', doneSets); }
  }
  function isDoneToday(setKey) { return (doneSets[todayKey()] || []).indexOf(setKey) !== -1; }

  /* ---------- أيقونات SVG نظيفة ---------- */
  var ICONS = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="12" r="2.2"/><circle cx="17" cy="17" r="2.2"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5 5l1.8 1.8M17.2 17.2 19 19M19 5l-1.8 1.8M6.8 17.2 5 19"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m14 6-6 6 6 6"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.5 5 5 10-11"/></svg>'
  };

  function $(id) { return document.getElementById(id); }
  function arNum(n) { return String(n); } // أرقام غربية أوضح في خط الواجهة
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var toastTimer = null;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.add('hidden'); }, 2600);
  }
  function buzz(kind) { if (settings.vibrate) window.HisnNative.vibrate(kind); }

  /* ---------- التنقل ---------- */
  var currentView = 'home';
  var NAV = [
    { id: 'home', label: 'الرئيسية', icon: 'home' },
    { id: 'settings', label: 'الإعدادات', icon: 'settings' }
  ];
  function renderNav() {
    $('bottom-nav').innerHTML = NAV.map(function (n) {
      return '<button class="nav-item' + (currentView === n.id ? ' active' : '') + '" data-view="' + n.id + '">' + ICONS[n.icon] + '<span>' + n.label + '</span></button>';
    }).join('');
    Array.prototype.forEach.call($('bottom-nav').children, function (btn) {
      btn.addEventListener('click', function () { showView(btn.dataset.view); });
    });
  }
  function showView(id) {
    currentView = id;
    ['home', 'reader', 'settings'].forEach(function (v) {
      var el = $('view-' + v);
      if (el) el.classList.toggle('hidden', v !== id);
    });
    $('bottom-nav').classList.toggle('hidden', id === 'reader');
    renderNav();
    window.scrollTo(0, 0);
    if (id === 'home') renderHome();
  }

  /* ---------- الرئيسية ---------- */
  function setByKey(key) { return SETS.find(function (s) { return s.key === key; }); }

  function renderHome() {
    var now = new Date();
    try {
      $('hero-date').innerHTML = '<bdi>' + new Intl.DateTimeFormat('ar-EG-u-ca-islamic', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now) + '</bdi>  •  <bdi>' + new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(now) + '</bdi>';
    } catch (e) { $('hero-date').textContent = ''; }

    var wirdKey = L.wirdForHour(now.getHours());
    var wird = setByKey(wirdKey);
    var state = progressOf(wirdKey);
    var pct = Math.round(L.setProgress(wird.items, state) * 100);
    $('wird-title').textContent = wird.title_ar;
    $('wird-label').textContent = isDoneToday(wirdKey) ? 'أتممت وردك، تقبّل الله' : (state.index > 0 ? 'أكمل وردك من حيث وقفت' : 'وردك الآن');
    $('wird-meta').textContent = arNum(wird.items.length) + ' ذكرًا  •  ' + (pct === 0 ? 'لم تبدأ بعد' : 'أنجزت ' + arNum(pct) + '%');
    $('ring-pct').textContent = arNum(pct) + '%';
    $('ring-fg').style.strokeDashoffset = String(226 * (1 - pct / 100));
    $('wird-card').onclick = function () { openReader(wirdKey); };

    var totalItems = SETS.reduce(function (a, s) { return a + s.items.length; }, 0);
    $('hero-stats').innerHTML =
      '<div class="stat-chip"><b>' + arNum(SETS.length) + '</b><span>بابًا</span></div>' +
      '<div class="stat-chip"><b>' + arNum(totalItems) + '</b><span>ذكرًا ودعاء</span></div>' +
      '<div class="stat-chip"><b>' + arNum((doneSets[todayKey()] || []).length) + '</b><span>بابًا أتممته اليوم</span></div>';

    $('chapters-count').textContent = arNum(SETS.length) + ' بابًا';
    $('chapters').innerHTML = SETS.map(function (set, i) {
      var st = progressOf(set.key);
      var p = L.setProgress(set.items, st);
      var done = isDoneToday(set.key);
      return '<button class="chapter' + (done ? ' done' : '') + '" data-key="' + set.key + '">' +
        '<span class="chapter-num">' + (done ? ICONS.check.replace('viewBox', 'width="20" height="20" viewBox') : arNum(i + 1)) + '</span>' +
        '<span class="chapter-main"><span class="chapter-title">' + esc(set.title_ar) + '</span>' +
        '<span class="chapter-meta" style="display:block">' + arNum(set.items.length) + (set.items.length === 1 ? ' ذكر' : set.items.length === 2 ? ' ذكران' : set.items.length <= 10 ? ' أذكار' : ' ذكرًا') +
        (done ? '  •  أتممته اليوم' : p > 0 ? '  •  ' + arNum(Math.round(p * 100)) + '%' : '') + '</span>' +
        (p > 0 && !done ? '<span class="chapter-bar"><i style="width:' + Math.round(p * 100) + '%"></i></span>' : '') +
        '</span><span class="chapter-chev">' + ICONS.chev + '</span></button>';
    }).join('');
    Array.prototype.forEach.call($('chapters').children, function (btn) {
      btn.addEventListener('click', function () { openReader(btn.dataset.key); });
    });
  }

  /* ---------- شاشة الذكر ---------- */
  var reader = null; // {set, state}
  function openReader(setKey, startIndex) {
    var set = setByKey(setKey);
    if (!set) return;
    var state = progressOf(setKey);
    if (typeof startIndex === 'number') state = { index: startIndex, count: 0 };
    if (state.index >= set.items.length) state = { index: 0, count: 0 }; // أتمه قبل كده: ابدأ من جديد
    reader = { set: set, state: state };
    showView('reader');
    renderReader();
  }

  function renderReader() {
    var set = reader.set, state = reader.state;
    $('reader-title').textContent = set.title_ar;
    var finished = state.index >= set.items.length;
    $('reader-body').classList.toggle('hidden', finished);
    $('reader-done').classList.toggle('hidden', !finished);
    $('reader-progress').style.width = Math.round(L.setProgress(set.items, state) * 100) + '%';
    if (finished) {
      $('reader-pos').textContent = 'اكتمل الباب';
      $('done-mark').innerHTML = ICONS.check;
      $('done-meta').textContent = 'أتممت «' + set.title_ar + '» كاملًا اليوم، ' + arNum(set.items.length) + ' ذكرًا.';
      return;
    }
    var item = set.items[state.index];
    $('reader-pos').textContent = 'الذكر ' + arNum(state.index + 1) + ' من ' + arNum(set.items.length);
    $('dhikr-text').textContent = item.arabic;
    var len = item.arabic.length;
    var fit = len > 420 ? 23 : len > 260 ? 26 : len > 130 ? 29 : settings.fontSize;
    $('dhikr-text').style.fontSize = Math.min(settings.fontSize, fit) + 'px';
    $('dhikr-source').textContent = item.source_ar || '';
    $('dhikr-source').style.display = item.source_ar ? '' : 'none';
    $('counter-num').textContent = arNum(state.count);
    $('counter-of').textContent = item.repeat === 1 ? 'مرة واحدة' : 'من ' + arNum(item.repeat) + ' مرات';
    $('btn-prev').disabled = state.index === 0;
    $('btn-next').disabled = state.index >= set.items.length - 1;
  }

  function tapDhikr() {
    if (!reader) return;
    var res = L.tapCounter(reader.set.items, reader.state);
    reader.state = res.state;
    saveProgress(reader.set.key, reader.state);
    if (res.finishedSet) {
      markDone(reader.set.key);
      buzz('complete');
    } else if (res.completedItem) {
      buzz('complete');
    } else {
      buzz('tap');
    }
    renderReader();
  }

  /* ---------- الإعدادات ---------- */
  function applySettings() {
    document.documentElement.dataset.theme = settings.dark ? 'dark' : 'light';
    document.documentElement.style.setProperty('--dhikr-size', settings.fontSize + 'px');
    $('btn-theme').innerHTML = settings.dark ? ICONS.sun : ICONS.moon;
    $('set-dark').classList.toggle('on', settings.dark);
    $('set-dark').setAttribute('aria-checked', settings.dark);
    $('set-vibrate').classList.toggle('on', settings.vibrate);
    $('set-vibrate').setAttribute('aria-checked', settings.vibrate);
    $('set-font').value = settings.fontSize;
    $('font-preview').style.fontSize = settings.fontSize + 'px';
  }
  function updateSettings(patch) {
    Object.assign(settings, patch);
    save('settings', settings);
    applySettings();
  }

  /* ---------- ربط الأحداث ---------- */
  function init() {
    $('btn-back').innerHTML = ICONS.back;
    $('btn-prev').innerHTML = ICONS.prev;
    $('btn-next').innerHTML = ICONS.next;
    $('about-line').textContent = 'حصن المسلم — نسخة بلال الخاصة  •  إصدار ' + arNum(VERSION) + '  •  يعمل دون إنترنت';

    $('btn-theme').addEventListener('click', function () { updateSettings({ dark: !settings.dark }); });
    $('set-dark').addEventListener('click', function () { updateSettings({ dark: !settings.dark }); });
    $('set-vibrate').addEventListener('click', function () { updateSettings({ vibrate: !settings.vibrate }); });
    $('set-font').addEventListener('input', function (e) { updateSettings({ fontSize: +e.target.value }); });

    $('btn-back').addEventListener('click', function () { showView('home'); });
    $('dhikr-card').addEventListener('click', tapDhikr);
    $('counter-pill').addEventListener('click', tapDhikr);
    $('btn-prev').addEventListener('click', function () {
      if (reader && reader.state.index > 0) {
        reader.state = { index: reader.state.index - 1, count: 0 };
        saveProgress(reader.set.key, reader.state);
        renderReader();
      }
    });
    $('btn-next').addEventListener('click', function () {
      if (reader && reader.state.index < reader.set.items.length - 1) {
        reader.state = { index: reader.state.index + 1, count: 0 };
        saveProgress(reader.set.key, reader.state);
        renderReader();
      }
    });
    $('btn-done-home').addEventListener('click', function () { showView('home'); });
    $('btn-done-again').addEventListener('click', function () {
      if (!reader) return;
      reader.state = { index: 0, count: 0 };
      saveProgress(reader.set.key, reader.state);
      renderReader();
    });

    applySettings();
    showView('home');
  }

  // واجهة صغيرة للاختبار والتصوير
  window.HisnApp = { openReader: openReader, showView: showView, tapDhikr: tapDhikr, version: VERSION };
  document.addEventListener('DOMContentLoaded', init);
})();
