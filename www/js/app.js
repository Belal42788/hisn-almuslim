(function () {
  'use strict';
  var L = window.HisnLogic;
  var SETS = window.HISN_DATA.sets;
  var VERSION = '0.35.0';

  /* ---------- تخزين محلي ---------- */
  function load(key, fallback) {
    try { var v = localStorage.getItem('hisn.' + key); return v ? JSON.parse(v) : fallback; }
    catch { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem('hisn.' + key, JSON.stringify(value)); } catch {}
  }

  var storedSettings = load('settings', {});
  var settings = Object.assign({ themeMode: 'auto', fontSize: 32, vibrate: true, diacritics: true, language: 'ar' }, storedSettings);
  // ترحيل من مفتاح الوضع الليلي القديم: اللي كان مختار داكن صراحة يفضل داكن يدوي، والباقي تلقائي مع الورد
  if (['auto', 'light', 'dark'].indexOf(settings.themeMode) === -1) {
    settings.themeMode = storedSettings.dark === true ? 'dark' : 'auto';
  } else if (!storedSettings.themeMode && storedSettings.dark === true) {
    settings.themeMode = 'dark';
  }
  delete settings.dark;
  // تقدم كل باب: { [setKey]: {index, count, day} } — يُصفَّر لو من يوم فات
  var progress = load('progress', {});
  var doneSets = load('doneSets', {}); // { 'YYYY-MM-DD': [setKey,...] }
  var favorites = load('favorites', []); // [{setKey, index}]
  var customAdhkar = load('custom', []); // [{id, title, text, repeat}]
  var tasbih = load('tasbih', null); // {day, total, name, target, byName:{}}
  var prayerCfg = Object.assign({
    country: 'مصر', city: 'القاهرة', lat: 30.0444, lng: 31.2357, tz: 2, method: 'egypt', asrFactor: 1,
    adhanOn: true, beforeOn: true, beforeMinutes: 10, adhanSound: 'adhan1', iqamaOn: true, iqamaMinutes: 15, iqamaPer: {},
    missedOn: true, missedMinutes: 30
  }, load('prayer', {}));
  var alarms = load('alarms', []);
  var prayerLog = load('prayerLog', {});
  var prayerNotLog = load('prayerNotLog', {}); // علّم صراحة «ما صليتش»
  var usage = load('usage', {}); // { tileKey: عدد مرات الفتح } لشارة «الأكثر قراءة»
  var askLater = load('askLater', {});
  var hadithHiddenDay = load('hadithHiddenDay', ''); // يوم إخفاء حديث اليوم بعد قراءته // { 'YYYY-MM-DD': [key] } قال «لسه» فما نسألش تاني النهاردة // { 'YYYY-MM-DD': ['fajr',...] } // [{id,name,time,repeat,days,date,target,on}]
  var reminders = Object.assign({
    morning: { on: true, time: '06:00' }, evening: { on: true, time: '17:00' },
    sleep: { on: false, time: '22:30' }, waking: { on: false, time: '05:30' },
    salawat: { on: false, interval: 60, quietStart: '23:00', quietEnd: '06:00', mode: 'both', sound: 'chime' },
    fasting: { on: true }, friday: { on: true }, hadith: { on: false, time: '07:00' }
  }, load('reminders', {}));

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
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/> <path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/> <circle cx="12" cy="12" r="3"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5 5l1.8 1.8M17.2 17.2 19 19M19 5l-1.8 1.8M6.8 17.2 5 19"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m14 6-6 6 6 6"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="m21 21-4.34-4.34"/> <circle cx="11" cy="11" r="8"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9Z"/></svg>',
    starFill: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9Z"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="5.5" r="2.6"/><circle cx="18" cy="18.5" r="2.6"/><path d="m8.3 10.8 7.4-4M8.3 13.2l7.4 4"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>',
    beads: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="8.064" cy="15.1468" r="1.558"/> <circle cx="5.0402" cy="12.5228" r="1.558"/> <circle cx="4.292" cy="8.638" r="1.558"/> <circle cx="6.3727" cy="5.2555" r="1.558"/> <circle cx="10.0013" cy="3.5232" r="1.558"/> <circle cx="14.009" cy="3.5232" r="1.558"/> <circle cx="17.6273" cy="5.2657" r="1.558"/> <circle cx="19.708" cy="8.6483" r="1.558"/> <circle cx="18.9598" cy="12.533" r="1.558"/> <circle cx="15.9258" cy="15.1468" r="1.558"/> <circle cx="12" cy="16.4895" r="1.558"/> <path d="M12 18.2422c-0.3895 1.4658 -2.542 1.4658 -3.1263 3.608"/> <path d="M12 18.2422c0.2973 1.558 -0.1948 2.3473 -0.1948 3.9975"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M7 4.5v15l13-7.5Z"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v16"/> <path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"/></svg>',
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
  /* مؤشر سكرول: تدرج وسهم فوق التنقل لما فيه باقي تحت،
     وتنبيه جوه بطاقة الذكر لما النص أطول من البطاقة */
  function updateScrollHints() {
    var hint = $('scroll-hint');
    if (hint) {
      var more = document.documentElement.scrollHeight - window.innerHeight - window.scrollY > 24;
      hint.classList.toggle('show', more);
    }
    var card = $('dhikr-card'), ch = $('card-scroll-hint');
    if (card && ch && currentView === 'reader') {
      var cmore = card.scrollHeight - card.clientHeight - card.scrollTop > 12;
      ch.classList.toggle('show', cmore);
    }
  }
  window.addEventListener('scroll', updateScrollHints, { passive: true });
  window.addEventListener('resize', updateScrollHints);
  document.addEventListener('click', function () { setTimeout(updateScrollHints, 60); });
  setInterval(updateScrollHints, 1500);
  var NAV = [
    { id: 'home', icon: 'home' }, { id: 'chapters', icon: 'book' },
    { id: 'prayer', icon: 'clock' }, { id: 'tasbih', icon: 'beads' },
    { id: 'favorites', icon: 'heart' }, { id: 'settings', icon: 'settings' }
  ]; // التسميات من i18n.js: nav_<id>
  function renderNav() {
    $('bottom-nav').innerHTML = NAV.map(function (n) {
      return '<button class="nav-item' + (currentView === n.id ? ' active' : '') + '" data-view="' + n.id + '">' + ICONS[n.icon] + '<span>' + window.HisnI18n.t('nav_' + n.id) + '</span></button>';
    }).join('');
    Array.prototype.forEach.call($('bottom-nav').children, function (btn) {
      btn.addEventListener('click', function () { showView(btn.dataset.view); });
    });
  }
  function showView(id) {
    currentView = id;
    ['home', 'chapters', 'reader', 'search', 'favorites', 'prayer', 'tasbih', 'settings'].forEach(function (v) {
      var el = $('view-' + v);
      if (el) el.classList.toggle('hidden', v !== id);
    });
    $('bottom-nav').classList.toggle('hidden', id === 'reader');
    renderNav();
    window.scrollTo(0, 0);
    if (id === 'home') renderHome();
    if (id === 'chapters') renderChapters();
    if (id === 'favorites') renderFavorites();
    if (id === 'tasbih') renderTasbih();
    if (id === 'prayer') renderPrayer();
    window.requestAnimationFrame(updateScrollHints);
  }

  /* ---------- الرئيسية ---------- */
  function setByKey(key) { return SETS.find(function (s) { return s.key === key; }); }

  function renderHome() {
    var now = new Date();
    try {
      $('date-weekday').textContent = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long' }).format(now);
      $('date-hijri').textContent = new Intl.DateTimeFormat('ar-EG-u-ca-islamic-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }).format(now);
      $('date-greg').textContent = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }).format(now);
    } catch { $('date-weekday').textContent = ''; $('date-hijri').textContent = ''; $('date-greg').textContent = ''; }

    var wirdKey = L.wirdForTime(now.getHours() + now.getMinutes() / 60, timesFor(now));
    var wird = setByKey(wirdKey);
    var state = progressOf(wirdKey);
    var pct = Math.round(L.setProgress(wird.items, state) * 100);
    var done = isDoneToday(wirdKey);
    $('wird-title').textContent = wird.title_ar;
    $('wird-label').textContent = window.HisnI18n.t(done ? 'wirdDone' : state.index > 0 ? 'wirdContinue' : 'wirdToday');
    $('wird-sub').textContent = window.HisnI18n.t(wirdKey === 'morning' ? 'wirdSubMorning' : 'wirdSubEvening');
    $('wird-meta').innerHTML =
      '<span>' + arNum(wird.items.length) + ' ذكرًا</span><i></i>' +
      '<span>' + (pct === 0 ? 'لم تبدأ بعد' : 'أنجزت ' + arNum(pct) + '%') + '</span><i></i>' +
      '<span><bdi>' + arNum(state.index) + ' / ' + arNum(wird.items.length) + '</bdi></span>';
    $('wird-btn-label').textContent = window.HisnI18n.t(state.index > 0 && !done ? 'continueNow' : 'startNow');
    $('wird-btn-icon').innerHTML = ICONS.chev;
    $('wird-card').classList.toggle('evening', wirdKey !== 'morning');
    $('wird-card').onclick = function () { openReader(wirdKey); };
    $('btn-view-all').onclick = function () { showView('chapters'); };
    $('view-all-icon').innerHTML = ICONS.chev;

    $('wird-streak').textContent = 'أيام وردك المتتالية: ' + arNum(streak());
    $('all-chapters-sub').textContent = arNum(SETS.length) + ' بابًا من الكتاب';
    $('all-chapters-icon').innerHTML = ICONS.book;
    $('all-chapters-chev').innerHTML = ICONS.chev;
    $('all-chapters').onclick = function () { showView('chapters'); };

    renderNextPrayerChip();
    renderPrayerTrack();
    renderTiles();
  }

  /* أيقونات المداخل المعتمدة من بلال 2026-12-31، SVG موحدة اللون والحجم:
     Islamicons sunrise/prayer-times/prayer-beads (MIT)، Phosphor moon-stars (MIT)،
     Lucide bed (ISC)، Tabler building-castle (MIT) — الرخص في docs/ */
  var TILE_ICONS = {
    morning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M1.75 19.6875h20.5"/> <path d="M1.955 19.6875a2.4598 2.4598 0 0 1 4.92 0Z" fill="currentColor"/> <path d="M4.415 14.7675L4.415 13.3325"/> <path d="M6.8002 15.3846L7.4961 14.1289"/> <path d="M8.5878 17.0799L9.8044 16.3204"/> <path d="M7.6438 9.4795h0.0103"/> <path d="M10.4871 8.0794h0.0103"/> <path d="M13.5129 8.0794h0.0103"/> <path d="M16.3563 9.4795h0.0103"/> <path d="M18.6738 12.1107h0.0103"/> <path d="M20.1867 15.6562h0.0103"/></svg>',
    evening: '<svg viewBox="0 0 256 256" fill="currentColor"><path d="M240,96a8,8,0,0,1-8,8H216v16a8,8,0,0,1-16,0V104H184a8,8,0,0,1,0-16h16V72a8,8,0,0,1,16,0V88h16A8,8,0,0,1,240,96ZM144,56h8v8a8,8,0,0,0,16,0V56h8a8,8,0,0,0,0-16h-8V32a8,8,0,0,0-16,0v8h-8a8,8,0,0,0,0,16Zm72.77,97a8,8,0,0,1,1.43,8A96,96,0,1,1,95.07,37.8a8,8,0,0,1,10.6,9.06A88.07,88.07,0,0,0,209.14,150.33,8,8,0,0,1,216.77,153Zm-19.39,14.88c-1.79.09-3.59.14-5.38.14A104.11,104.11,0,0,1,88,64c0-1.79,0-3.59.14-5.38A80,80,0,1,0,197.38,167.86Z"/></svg>',
    prayer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M1.75 22.25h7.175"/> <path d="M1.75 22.25V9.4375c0 -1.435 0.82 -2.46 2.05 -3.5875c1.23 1.1275 2.05 2.1525 2.05 3.5875V22.25"/> <path d="M3.8 5.85V3.8"/> <path d="M5.85 13.025h3.5875"/> <path d="M9.4375 13.025C7.1825 11.4875 6.67 9.4375 7.285 7.9C8.105 5.7475 10.975 4.62 12 2.2625c1.025 2.3575 3.895 3.485 4.715 5.6375"/> <circle cx="16.6125" cy="16.6125" r="5.6375"/> <path d="M16.6125 13.5375v3.075l2.05 1.5375"/></svg>',
    sleep: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4v16"/> <path d="M2 8h18a2 2 0 0 1 2 2v10"/> <path d="M2 17h20"/> <path d="M6 8v9"/></svg>',
    ruqya: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"> <path d="M15 19v-2a3 3 0 0 0 -6 0v2a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-14h4v3h3v-3h4v3h3v-3h4v14a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1"/> <path d="M3 11l18 0"/></svg>',
    tasbih: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="8.064" cy="15.1468" r="1.558"/> <circle cx="5.0402" cy="12.5228" r="1.558"/> <circle cx="4.292" cy="8.638" r="1.558"/> <circle cx="6.3727" cy="5.2555" r="1.558"/> <circle cx="10.0013" cy="3.5232" r="1.558"/> <circle cx="14.009" cy="3.5232" r="1.558"/> <circle cx="17.6273" cy="5.2657" r="1.558"/> <circle cx="19.708" cy="8.6483" r="1.558"/> <circle cx="18.9598" cy="12.533" r="1.558"/> <circle cx="15.9258" cy="15.1468" r="1.558"/> <circle cx="12" cy="16.4895" r="1.558"/> <path d="M12 18.2422c-0.3895 1.4658 -2.542 1.4658 -3.1263 3.608"/> <path d="M12 18.2422c0.2973 1.558 -0.1948 2.3473 -0.1948 3.9975"/></svg>'
  };
  var TILES = [
    { setKey: 'morning', icon: 'morning' }, { setKey: 'evening', icon: 'evening' },
    { setKey: 'after_prayer', icon: 'prayer' }, { setKey: 'sleep', icon: 'sleep' },
    { ruqya: true, icon: 'ruqya' }, { view: 'tasbih', icon: 'tasbih' }
  ];
  function tileLabel(t) {
    if (t.setKey) return window.HisnI18n.t('tile_' + t.setKey);
    return window.HisnI18n.t(t.ruqya ? 'tile_ruqya' : 'tile_tasbih_full');
  }
  function tileSub(t) {
    if (t.setKey) {
      var n = setByKey(t.setKey).items.length;
      return arNum(n) + (n <= 10 ? ' أذكار' : ' ذكرًا');
    }
    return window.HisnI18n.t(t.ruqya ? 'tile_ruqya_sub' : 'tile_tasbih');
  }
  function tileKey(t) { return t.setKey || (t.ruqya ? '__ruqya' : t.view); }
  function mostReadKey() {
    var best = null, bestN = 1; // الشارة من مرتين فتح فأكثر، مش من أول مرة
    TILES.forEach(function (t) {
      var n = usage[tileKey(t)] || 0;
      if (n > bestN) { bestN = n; best = tileKey(t); }
    });
    return best;
  }
  function bumpUsage(key) {
    if (!key) return;
    usage[key] = (usage[key] || 0) + 1;
    save('usage', usage);
  }
  function renderTiles() {
    var top = mostReadKey();
    $('home-tiles').innerHTML = TILES.map(function (t, i) {
      return '<button class="tile' + (tileKey(t) === top ? ' tile-top' : '') + '" data-tile="' + i + '">' +
        (tileKey(t) === top ? '<span class="tile-badge">الأكثر قراءة</span>' : '') +
        '<span class="tile-med">' + TILE_ICONS[t.icon] + '</span>' +
        '<span class="tile-text"><span class="tile-label">' + esc(tileLabel(t)) + '</span>' +
        '<span class="tile-sub">' + esc(tileSub(t)) + '</span></span></button>';
    }).join('');
    Array.prototype.forEach.call($('home-tiles').children, function (btn) {
      btn.addEventListener('click', function () {
        var t = TILES[+btn.dataset.tile];
        if (t.setKey) openReader(t.setKey);
        else if (t.ruqya) openReader('__ruqya');
        else { bumpUsage(t.view); showView(t.view); }
      });
    });
  }
  /* ---------- حديث اليوم من الكتاب نفسه ---------- */
  var WHEN = { morning: 'يُقال في الصباح', evening: 'يُقال في المساء', sleep: 'يُقال عند النوم',
    waking: 'يُقال عند الاستيقاظ', after_prayer: 'يُقال بعد الصلاة' };
  function hadithOfDay(date) {
    var flat = [];
    SETS.forEach(function (set) { set.items.forEach(function (item, i) { flat.push({ set: set, item: item, index: i }); }); });
    return flat[L.dailyIndex(flat.length, date || new Date())];
  }
  function dhikrShareText(title, item) {
    return item.arabic + (item.repeat > 1 ? '\n\nيُكرر ' + item.repeat + ' مرات' : '') +
      (title ? '\n\nمن باب: ' + title : '') +
      (item.source_ar ? '\nالمصدر: ' + item.source_ar : '') + '\n\nمن تطبيق حِصْني — حصن المسلم';
  }
  function copyWithFeedback(btn, text, label) {
    window.HisnNative.copyText(text).then(function () {
      toast('اتنسخ ✓');
      if (btn) { var old = btn.innerHTML; btn.innerHTML = ICONS.check + '<span>اتنسخ</span>'; btn.classList.add('copied');
        setTimeout(function () { btn.innerHTML = old; btn.classList.remove('copied'); }, 1800); }
    }, function () { toast('تعذّر النسخ'); });
    void label;
  }
  function shareDhikr(title, item) {
    var text = dhikrShareText(title, item);
    window.HisnNative.shareText(title || 'حِصْني', text).catch(function () {
      window.HisnNative.copyText(text).then(function () { toast('المشاركة غير متاحة هنا، اتنسخ النص بدلًا منها'); });
    });
  }
  function renderHadith() {
    var h = hadithOfDay();
    if (!h || !$('hadith-text')) return;
    $('hadith-card').classList.toggle('hidden', hadithHiddenDay === todayKey());
    $('hadith-text').textContent = displayText(h.item.arabic);
    $('hadith-when').textContent = WHEN[h.set.key] || 'من أبواب الكتاب';
    $('hadith-chapter').textContent = 'باب: ' + h.set.title_ar;
    $('hadith-source').textContent = sourceText(h.item.source_ar);
    $('hadith-card').onclick = function () { openReader(h.set.key, h.index); };
    $('hadith-copy').onclick = function (e) { e.stopPropagation(); copyWithFeedback(e.currentTarget, dhikrShareText(h.set.title_ar, h.item)); };
    $('hadith-share').onclick = function (e) { e.stopPropagation(); shareDhikr(h.set.title_ar, h.item); };
    $('hadith-hide').onclick = function (e) {
      e.stopPropagation();
      hadithHiddenDay = todayKey(); save('hadithHiddenDay', hadithHiddenDay);
      $('hadith-card').classList.add('hidden');
      toast('اتخفى حديث اليوم، هيظهر حديث جديد بكرة');
    };
  }

  function renderChapters() {
    renderHadith();
    var q = $('chapters-search-input') ? $('chapters-search-input').value : '';
    var shown = L.searchChapters(SETS, q);
    if (q.trim()) $('hadith-card').classList.add('hidden');
    $('chapters-count').textContent = q.trim()
      ? arNum(shown.length) + ' من ' + arNum(SETS.length) + ' بابًا'
      : arNum(SETS.length) + ' بابًا';
    $('chapters').innerHTML = shown.length ? shown.map(function (set) {
      var i = SETS.indexOf(set);
      var st = progressOf(set.key);
      var p = L.setProgress(set.items, st);
      var done = isDoneToday(set.key);
      return '<button class="chapter' + (done ? ' done' : '') + '" data-key="' + set.key + '">' +
        '<span class="chapter-num">' + (done ? ICONS.check.replace('viewBox', 'width="20" height="20" viewBox') : arNum(i + 1)) + '</span>' +
        '<span class="chapter-main"><span class="chapter-title">' + esc(set.title_ar) + '</span>' +
        '<span class="chapter-meta" style="display:block">' + arNum(set.items.length) + (set.items.length === 1 ? ' ذكر' : set.items.length === 2 ? ' ذكران' : set.items.length <= 10 ? ' أذكار' : ' ذكرًا') +
        (done ? '  •  أتممته اليوم' : p > 0 ? '  •  ' + '<bdi>' + arNum(Math.round(p * 100)) + '%</bdi>' : '') + '</span>' +
        (p > 0 && !done ? '<span class="chapter-bar"><i style="width:' + Math.round(p * 100) + '%"></i></span>' : '') +
        '</span><span class="chapter-chev">' + ICONS.chev + '</span></button>';
    }).join('') : '<div class="empty"><span class="big">لا أبواب مطابقة</span>جرّب: هم، سفر، نوم، شفاء</div>';
    Array.prototype.forEach.call($('chapters').children, function (btn) {
      btn.addEventListener('click', function () { openReader(btn.dataset.key); });
    });
  }

  /* ---------- المفضلة والأذكار الخاصة ---------- */
  function isFavorite(setKey, index) {
    return favorites.some(function (f) { return f.setKey === setKey && f.index === index; });
  }
  function toggleFavorite(setKey, index) {
    if (isFavorite(setKey, index)) {
      favorites = favorites.filter(function (f) { return !(f.setKey === setKey && f.index === index); });
      toast('أُزيل من المفضلة');
    } else {
      favorites.push({ setKey: setKey, index: index });
      toast('أُضيف إلى المفضلة');
    }
    save('favorites', favorites);
  }
  function favoritesSet() {
    return {
      key: '__favorites', title_ar: 'المفضلة',
      items: favorites.map(function (f) {
        var set = setByKey(f.setKey);
        var item = set && set.items[f.index];
        return item ? { arabic: item.arabic, source_ar: set.title_ar + (item.source_ar ? '  •  ' + item.source_ar : ''), repeat: item.repeat, refSet: f.setKey, refIndex: f.index } : null;
      }).filter(Boolean)
    };
  }
  function customSet() {
    return {
      key: '__custom', title_ar: 'أذكاري الخاصة',
      items: customAdhkar.map(function (c) {
        return { arabic: c.text, source_ar: c.title, repeat: c.repeat, customId: c.id };
      })
    };
  }
  function renderFavorites() {
    $('fav-count').textContent = favorites.length ? favorites.length + ' ذكرًا' : '';
    $('fav-list').innerHTML = favorites.length ? favorites.map(function (f, i) {
      var set = setByKey(f.setKey); var item = set && set.items[f.index];
      if (!item) return '';
      return '<button class="result" data-fav="' + i + '"><span class="result-set">' + esc(set.title_ar) + '</span>' +
        '<span class="result-text" style="display:block">' + esc(displayText(item.arabic)) + '</span></button>';
    }).join('') : '<div class="empty"><span class="big">لا مفضلة بعد</span>اضغط النجمة في شاشة أي ذكر لحفظه هنا</div>';
    Array.prototype.forEach.call($('fav-list').querySelectorAll('[data-fav]'), function (btn) {
      btn.addEventListener('click', function () { openReader('__favorites', +btn.dataset.fav); });
    });
    $('custom-list').innerHTML = customAdhkar.length ? customAdhkar.map(function (c, i) {
      return '<div class="custom-item"><div class="grow"><div class="custom-title">' + esc(c.title) +
        ' <span class="muted small">× ' + c.repeat + '</span></div>' +
        '<div class="custom-text">' + esc(displayText(c.text)) + '</div></div>' +
        '<button class="mini-btn" data-play="' + i + '" aria-label="قراءة">' + ICONS.play + '</button>' +
        '<button class="mini-btn danger" data-del="' + i + '" aria-label="حذف">' + ICONS.trash + '</button></div>';
    }).join('') : '<div class="empty">أضف دعاءك الخاص من النموذج اللي تحت، بعدد التكرار اللي تحبه</div>';
    Array.prototype.forEach.call($('custom-list').querySelectorAll('[data-play]'), function (btn) {
      btn.addEventListener('click', function () { openReader('__custom', +btn.dataset.play); });
    });
    Array.prototype.forEach.call($('custom-list').querySelectorAll('[data-del]'), function (btn) {
      btn.addEventListener('click', function () {
        customAdhkar.splice(+btn.dataset.del, 1);
        save('custom', customAdhkar);
        renderFavorites();
        toast('حُذف الذكر');
      });
    });
  }
  /* الأقواس العادية بتتقلب بصريًا في RTL عند حدود السطر (بلال لاحظها
     مفتوحة بالعكس)، فبنعرضها بأقواس مزخرفة ﴿ ﴾ وأقواس الآيات {} زي ما هي
     مع عزل اتجاهي. النص الأصلي في البيانات والنسخ ما بيتغيرش. */
  function displayText(text) {
    var t = settings.diacritics ? text : L.stripDiacritics(text);
    return t.replace(/\(/g, '﴿').replace(/\)/g, '﴾');
  }
  /* أرقام المصدر (11/ 113) بتتعكس في RTL، نعزلها باتجاهها */
  function sourceText(text) {
    return (text || '').replace(/([0-9]+\s*\/\s*[0-9]+)/g, '\u2066$1\u2069');
  }

  /* ---------- البحث ---------- */
  var TOPIC_CHIPS = ['الهم والقلق', 'السفر', 'النوم', 'الشفاء', 'الدين والرزق', 'الخوف', 'الغضب', 'الاستغفار'];
  function renderTopicChips() {
    $('topic-chips').innerHTML = TOPIC_CHIPS.map(function (t) {
      return '<button class="topic-chip" type="button" data-topic="' + esc(t) + '">' + esc(t) + '</button>';
    }).join('');
    Array.prototype.forEach.call($('topic-chips').children, function (btn) {
      btn.addEventListener('click', function () {
        $('search-input').value = btn.dataset.topic;
        renderSearch(btn.dataset.topic);
      });
    });
  }
  function renderSearch(query) {
    var box = $('search-results');
    if (!query.trim()) {
      box.innerHTML = '<div class="empty"><span class="big">ابحث في ' + arNum(SETS.reduce(function(a,s){return a+s.items.length;},0)) + ' ذكرًا و' + arNum(SETS.length) + ' بابًا</span>بكلمة من الذكر من غير تشكيل، أو بحاجتك: قلق، سفر، نوم، شفاء</div>';
      return;
    }
    var explainMap = window.HisnExplain ? window.HisnExplain.EXPLAIN : null;
    var found = L.searchAll(SETS, query, explainMap);
    var chapters = found.chapters.slice(0, 6), results = found.items;
    var html = '';
    if (chapters.length) {
      html += '<div class="search-group">أبواب مطابقة</div>' + chapters.map(function (set) {
        return '<button class="result result-chapter" data-chapter="' + set.key + '">' +
          '<span class="result-set">باب من حصن المسلم</span>' +
          '<span class="result-chapter-title">' + esc(set.title_ar) + '</span>' +
          '<span class="result-meta">' + arNum(set.items.length) + ' ذكرًا — اضغط لفتح الباب</span></button>';
      }).join('');
    }
    if (results.length) {
      html += '<div class="search-group">' + arNum(results.length) + ' أذكار مطابقة</div>' + results.map(function (r, i) {
        return '<button class="result" data-r="' + i + '"><span class="result-set">' + esc(r.setTitle) + '</span>' +
          '<span class="result-text" style="display:block">' + esc(displayText(r.item.arabic)) + '</span></button>';
      }).join('');
    }
    box.innerHTML = html || '<div class="empty"><span class="big">لا نتائج</span>جرّب كلمة أقصر، أو حاجة زي: قلق، سفر، نوم</div>';
    Array.prototype.forEach.call(box.querySelectorAll('[data-chapter]'), function (btn) {
      btn.addEventListener('click', function () { openReader(btn.dataset.chapter); });
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-r]'), function (btn) {
      btn.addEventListener('click', function () {
        var r = results[+btn.dataset.r];
        openReader(r.setKey, r.index);
      });
    });
  }
  function openSearch(query) {
    showView('search');
    if (typeof query === 'string') $('search-input').value = query;
    renderSearch($('search-input').value);
    setTimeout(function () { $('search-input').focus(); }, 60);
  }

  function ruqyaSet() {
    var refs = [['morning', 1], ['morning', 2], ['ch-049', 0]];
    return {
      key: '__ruqya', title_ar: window.HisnI18n.t('tile_ruqya'),
      items: refs.map(function (r) {
        var set = setByKey(r[0]), item = set.items[r[1]];
        return { arabic: item.arabic, repeat: item.repeat, refSet: r[0], refIndex: r[1],
          source_ar: set.title_ar + (item.source_ar ? '  •  ' + item.source_ar : '') };
      })
    };
  }

  /* ---------- شاشة الذكر ---------- */
  var reader = null; // {set, state}
  function openReader(setKey, startIndex) {
    var set = setKey === '__favorites' ? favoritesSet() : setKey === '__custom' ? customSet() :
      setKey === '__ruqya' ? ruqyaSet() : setByKey(setKey);
    if (!set || !set.items.length) return;
    bumpUsage(setKey);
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
    $('dhikr-text').textContent = displayText(item.arabic);
    renderReaderActions(item);
    var len = item.arabic.length;
    var fit = len > 420 ? 23 : len > 260 ? 26 : len > 130 ? 29 : settings.fontSize;
    $('dhikr-text').style.fontSize = Math.min(settings.fontSize, fit) + 'px';
    $('dhikr-source').textContent = sourceText(item.source_ar);
    $('dhikr-source').style.display = item.source_ar ? '' : 'none';
    renderExplain(item);
    $('dhikr-repeat').textContent = item.repeat === 1 ? 'مرة واحدة' : 'يُكرر ' + arNum(item.repeat) + ' مرات';
    $('counter-pill').style.setProperty('--p', Math.round(state.count / item.repeat * 100) + '%');
    var once = item.repeat === 1;
    $('counter-pill').classList.toggle('once', once);
    $('counter-num').textContent = once ? '✓' : arNum(state.count);
    $('counter-of').textContent = once ? 'تم، اللي بعده' : 'من ' + arNum(item.repeat) + ' مرات';
    $('tap-hint').textContent = once
      ? 'اقرأ الذكر مرة واحدة، وبعدين المس «تم» أو البطاقة عشان تنتقل للي بعده'
      : 'المس البطاقة أو العداد للعدّ، وينتقل للذكر التالي وحده عند الإتمام';
    window.requestAnimationFrame(updateScrollHints);
    $('btn-prev').disabled = state.index === 0;
    $('btn-next').disabled = state.index >= set.items.length - 1;
  }

  /* شرح مبسط قابل للطي تحت الذكر — البيانات في explain.js،
     وبيظهر بس للأذكار اللي شرحها مكتوب (الأبواب الأساسية حاليًا،
     وباقي الكتاب يتزود في explain.js من غير تغيير هنا).
     المفضلة توصل لشرح ذكرها الأصلي عن طريق refSet/refIndex. */
  function renderExplain(item) {
    var box = $('explain-box');
    var refSet = item.refSet || (reader.set.key.indexOf('__') === 0 ? null : reader.set.key);
    var refIndex = typeof item.refIndex === 'number' ? item.refIndex : reader.state.index;
    var text = refSet && window.HisnExplain ? window.HisnExplain.getExplanation(refSet, refIndex) : null;
    if (!text) { box.classList.add('hidden'); box.innerHTML = ''; return; }
    var open = !!settings.explainOpen;
    box.classList.remove('hidden');
    box.innerHTML =
      '<button class="explain-toggle" id="explain-toggle" aria-expanded="' + open + '">' +
      esc(window.HisnI18n.t('explainTitle')) + '</button>' +
      '<div class="explain-body' + (open ? '' : ' hidden') + '">' + esc(text) +
      '<span class="ex-src">' + esc(window.HisnI18n.t('explainNote')) + '</span></div>';
    // الضغط على الشرح أو زراره ما يعدّش الذكر
    box.onclick = function (e) { e.stopPropagation(); };
    $('explain-toggle').addEventListener('click', function () {
      updateSettings({ explainOpen: !settings.explainOpen });
      renderExplain(item);
    });
  }

  function renderReaderActions(item) {
    var refSet = item.refSet || (reader.set.key.indexOf('__') === 0 ? null : reader.set.key);
    var refIndex = typeof item.refIndex === 'number' ? item.refIndex : reader.state.index;
    var fav = refSet && isFavorite(refSet, refIndex);
    /* أزرار النسخ/المشاركة/المفضلة تحت البطاقة بس، من غير تكرار فوق */
    $('reader-actions').innerHTML = '';
    $('tool-copy').innerHTML = ICONS.copy + '<span>نسخ الذكر</span>';
    $('tool-share').innerHTML = ICONS.share + '<span>مشاركة</span>';
    $('tool-fav').innerHTML = (fav ? ICONS.starFill : ICONS.star) + '<span>' + (fav ? 'في المفضلة' : 'المفضلة') + '</span>';
    $('tool-fav').classList.toggle('active', !!fav);
    $('tool-fav').style.display = refSet ? '' : 'none';
    $('tool-copy').onclick = function (e) { copyWithFeedback(e.currentTarget, dhikrShareText(reader.set.title_ar, item)); };
    $('tool-share').onclick = function () { shareDhikr(reader.set.title_ar, item); };
    $('tool-fav').onclick = function () { if (refSet) { toggleFavorite(refSet, refIndex); renderReader(); } };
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

  /* ---------- مواقيت الصلاة ---------- */
  var PRAYER_NAMES = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
  var METHODS = {
    egypt: { fajr: 19.5, isha: 17.5 }, mwl: { fajr: 18, isha: 17 },
    isna: { fajr: 15, isha: 15 }, dubai: { fajr: 18.2, isha: 18.2 },
    makkah: { fajr: 18.5, isha: 18.5 }, turkey: { fajr: 18, isha: 17 },
    karachi: { fajr: 18, isha: 18 }, kemenag: { fajr: 20, isha: 18 },
    jakim: { fajr: 20, isha: 18 }
  };
  // بلاد ومدن رئيسية: إحداثيات ومنطقة زمنية وطريقة حساب مناسبة لكل بلد
  var COUNTRIES = [
    { name: 'مصر', method: 'egypt', cities: [
      { name: 'القاهرة', tz: 2, lat: 30.0444, lng: 31.2357 }, { name: 'المقطم', tz: 2, lat: 30.0128, lng: 31.3103 },
      { name: 'الإسكندرية', tz: 2, lat: 31.2001, lng: 29.9187 }, { name: 'المنصورة', tz: 2, lat: 31.0409, lng: 31.3785 },
      { name: 'طنطا', tz: 2, lat: 30.7865, lng: 31.0004 }, { name: 'أسيوط', tz: 2, lat: 27.1783, lng: 31.1859 },
      { name: 'الأقصر', tz: 2, lat: 25.6872, lng: 32.6396 } ] },
    { name: 'السعودية', method: 'makkah', cities: [
      { name: 'مكة المكرمة', tz: 3, lat: 21.4225, lng: 39.8262 }, { name: 'المدينة المنورة', tz: 3, lat: 24.4672, lng: 39.6111 },
      { name: 'الرياض', tz: 3, lat: 24.7136, lng: 46.6753 }, { name: 'جدة', tz: 3, lat: 21.4858, lng: 39.1925 } ] },
    { name: 'الإمارات', method: 'dubai', cities: [
      { name: 'دبي', tz: 4, lat: 25.2048, lng: 55.2708 }, { name: 'أبوظبي', tz: 4, lat: 24.4539, lng: 54.3773 } ] },
    { name: 'فلسطين', method: 'mwl', cities: [
      { name: 'القدس', tz: 2, lat: 31.7683, lng: 35.2137 }, { name: 'غزة', tz: 2, lat: 31.5017, lng: 34.4668 } ] },
    { name: 'الأردن', method: 'mwl', cities: [ { name: 'عمّان', tz: 3, lat: 31.9539, lng: 35.9106 } ] },
    { name: 'تركيا', method: 'turkey', asrFactor: 2, cities: [
      { name: 'إسطنبول', tz: 3, lat: 41.0082, lng: 28.9784 }, { name: 'أنقرة', tz: 3, lat: 39.9334, lng: 32.8597 } ] },
    { name: 'المغرب', method: 'mwl', cities: [
      { name: 'الدار البيضاء', tz: 1, lat: 33.5731, lng: -7.5898 }, { name: 'الرباط', tz: 1, lat: 34.0209, lng: -6.8416 } ] },
    { name: 'الجزائر', method: 'mwl', cities: [ { name: 'الجزائر العاصمة', tz: 1, lat: 36.7538, lng: 3.0588 } ] },
    { name: 'تونس', method: 'mwl', cities: [ { name: 'تونس العاصمة', tz: 1, lat: 36.8065, lng: 10.1815 } ] },
    { name: 'قطر', method: 'mwl', cities: [ { name: 'الدوحة', tz: 3, lat: 25.2854, lng: 51.531 } ] },
    { name: 'الكويت', method: 'mwl', cities: [ { name: 'مدينة الكويت', tz: 3, lat: 29.3759, lng: 47.9774 } ] },
    { name: 'العراق', method: 'mwl', cities: [ { name: 'بغداد', tz: 3, lat: 33.3152, lng: 44.3661 } ] },
    { name: 'ماليزيا', method: 'jakim', cities: [ { name: 'كوالالمبور', tz: 8, lat: 3.139, lng: 101.6869 } ] },
    { name: 'إندونيسيا', method: 'kemenag', cities: [ { name: 'جاكرتا', tz: 7, lat: -6.2088, lng: 106.8456 } ] },
    { name: 'باكستان', method: 'karachi', asrFactor: 2, cities: [
      { name: 'كراتشي', tz: 5, lat: 24.8608, lng: 67.0011 }, { name: 'لاهور', tz: 5, lat: 31.5204, lng: 74.3587 } ] },
    { name: 'بريطانيا', method: 'mwl', cities: [ { name: 'لندن', tz: 0, lat: 51.5074, lng: -0.1278 } ] },
    { name: 'أمريكا', method: 'isna', cities: [
      { name: 'نيويورك', tz: -5, lat: 40.7128, lng: -74.006 }, { name: 'شيكاغو', tz: -6, lat: 41.8781, lng: -87.6298 } ] }
  ];
  var CITIES = [];
  COUNTRIES.forEach(function (co) {
    co.cities.forEach(function (c) {
      CITIES.push({ name: c.name, country: co.name, tz: c.tz, lat: c.lat, lng: c.lng,
        method: co.method, asrFactor: co.asrFactor || 1 });
    });
  });
  // أشهر 10 مدن في العالم لعرض مواقيتها
  var WORLD_CITIES = ['مكة المكرمة', 'المدينة المنورة', 'القاهرة', 'القدس', 'إسطنبول',
    'دبي', 'الرياض', 'كوالالمبور', 'جاكرتا', 'لندن'].map(function (n) {
    return CITIES.find(function (c) { return c.name === n; });
  });
  function timesFor(date) {
    var m = METHODS[prayerCfg.method] || METHODS.egypt;
    return L.prayerTimes(date, prayerCfg.lat, prayerCfg.lng, prayerCfg.tz !== null && prayerCfg.tz !== undefined ? prayerCfg.tz : -date.getTimezoneOffset() / 60,
      { fajr: m.fajr, isha: m.isha, asrFactor: prayerCfg.asrFactor });
  }
  function nextPrayerInfo() {
    var now = new Date();
    var tomorrow = new Date(now); tomorrow.setDate(tomorrow.getDate() + 1);
    return L.nextPrayer(now, timesFor(now), timesFor(tomorrow));
  }
  function countdownText(at) {
    var diff = Math.max(0, at - new Date());
    var h = Math.floor(diff / 3600000), m = Math.floor(diff % 3600000 / 60000), sec = Math.floor(diff % 60000 / 1000);
    return h + ':' + String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
  }
  function renderNextPrayerChip() {
    var n = nextPrayerInfo();
    var now = new Date();
    $('next-prayer-big').textContent = PRAYER_NAMES[n.key] + ' ' +
      L.formatTime(n.at.getHours() + n.at.getMinutes() / 60);
    $('next-prayer-sub').textContent = window.HisnI18n.t('remaining') + ' ' + countdownText(n.at).slice(0, -3);
    // شريط التقدم: من الصلاة اللي فاتت للصلاة الجاية
    var times = timesFor(now), prev = null;
    Object.keys(PRAYER_NAMES).forEach(function (k) {
      var d = new Date(now); d.setHours(0, 0, 0, 0);
      d.setMinutes(Math.round(times[k] * 60));
      if (d < now && (!prev || d > prev)) prev = d;
    });
    if (!prev) {
      var y = new Date(now); y.setDate(y.getDate() - 1);
      prev = new Date(y); prev.setHours(0, 0, 0, 0);
      prev.setMinutes(Math.round(timesFor(y).isha * 60));
    }
    var frac = n.at > prev ? (now - prev) / (n.at - prev) : 0;
    $('next-prayer-bar').style.width = Math.round(Math.min(1, Math.max(0, frac)) * 100) + '%';
    $('next-prayer').onclick = function () { showView('prayer'); };
  }
  var prayerTimer = null;
  function renderPrayer() {
    var now = new Date();
    var times = timesFor(now);
    var n = nextPrayerInfo();
    $('prayer-city').textContent = prayerCfg.city + '  •  ' +
      new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' }).format(now);
    $('prayer-hero').classList.toggle('evening',
      n.key === 'maghrib' || n.key === 'isha' || n.key === 'fajr');
    $('prayer-next-name').textContent = PRAYER_NAMES[n.key] + (n.tomorrow ? ' (بكرة)' : '');
    $('prayer-next-at').textContent = 'الساعة ' + L.formatTime(n.at.getHours() + n.at.getMinutes() / 60);
    $('prayer-countdown').textContent = countdownText(n.at);
    $('prayer-list').innerHTML = Object.keys(PRAYER_NAMES).map(function (k) {
      return '<div class="prayer-row' + (k === n.key && !n.tomorrow ? ' next' : '') + '">' +
        '<span class="p-name">' + PRAYER_NAMES[k] +
        (k === n.key && !n.tomorrow ? ' <span class="p-next-badge">القادمة</span>' : '') + '</span>' +
        '<span class="p-time">' + L.formatTime(times[k]) + '</span></div>';
    }).join('');
    var curCountry = COUNTRIES.find(function (co) { return co.name === prayerCfg.country; }) ||
      COUNTRIES.find(function (co) { return co.cities.some(function (c) { return c.name === prayerCfg.city; }); }) || COUNTRIES[0];
    $('prayer-country-select').innerHTML = COUNTRIES.map(function (co) {
      return '<option' + (co.name === curCountry.name ? ' selected' : '') + '>' + co.name + '</option>';
    }).join('');
    $('prayer-city-select').innerHTML = curCountry.cities.map(function (c) {
      return '<option' + (c.name === prayerCfg.city ? ' selected' : '') + '>' + c.name + '</option>';
    }).join('') + (curCountry.cities.some(function (c) { return c.name === prayerCfg.city; }) ? '' : '<option selected>' + esc(prayerCfg.city) + '</option>');
    $('world-cities').innerHTML = WORLD_CITIES.map(function (c) {
      var m = METHODS[c.method] || METHODS.mwl;
      var t = L.prayerTimes(now, c.lat, c.lng, c.tz, { fajr: m.fajr, isha: m.isha, asrFactor: c.asrFactor });
      return '<div class="world-row"><div class="world-city">' + c.name +
        '<span class="muted small">' + c.country + '</span></div>' +
        '<div class="world-times">' +
        '<span>الفجر <b>' + L.formatTime(t.fajr) + '</b></span>' +
        '<span>الظهر <b>' + L.formatTime(t.dhuhr) + '</b></span>' +
        '<span>العصر <b>' + L.formatTime(t.asr) + '</b></span>' +
        '<span>المغرب <b>' + L.formatTime(t.maghrib) + '</b></span>' +
        '<span>العشاء <b>' + L.formatTime(t.isha) + '</b></span></div></div>';
    }).join('');
    $('prayer-lat').value = prayerCfg.lat;
    $('prayer-lng').value = prayerCfg.lng;
    $('prayer-method').value = prayerCfg.method;
    $('prayer-asr').value = String(prayerCfg.asrFactor);
    $('prayer-before').value = String(prayerCfg.beforeMinutes);
    $('prayer-adhan-on').classList.toggle('on', prayerCfg.adhanOn);
    $('prayer-adhan-sound').value = prayerCfg.adhanSound || 'adhan1';
    $('prayer-iqama-on').classList.toggle('on', !!prayerCfg.iqamaOn);
    $('prayer-iqama-minutes').value = String(prayerCfg.iqamaMinutes || 15);
    $('iqama-per').innerHTML = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map(function (k) {
      var v = (prayerCfg.iqamaPer && prayerCfg.iqamaPer[k]) || 0;
      return '<div class="iqama-row"><span>' + PRAYER_NAMES[k] + '</span>' +
        '<select data-iqama-per="' + k + '">' +
        [0, 5, 10, 15, 20, 25, 30].map(function (m) {
          return '<option value="' + m + '"' + (m === v ? ' selected' : '') + '>' + (m === 0 ? 'الوقت العام' : m + ' دقيقة') + '</option>';
        }).join('') + '</select></div>';
    }).join('');
    Array.prototype.forEach.call($('iqama-per').querySelectorAll('[data-iqama-per]'), function (sel) {
      sel.addEventListener('change', function () {
        prayerCfg.iqamaPer = prayerCfg.iqamaPer || {};
        prayerCfg.iqamaPer[sel.dataset.iqamaPer] = +sel.value;
        savePrayerCfg();
      });
    });
    renderPrayerTrack();
    renderMonthly();
    renderQibla();
    renderHijri();
    clearInterval(prayerTimer);
    prayerTimer = setInterval(function () {
      if (currentView !== 'prayer') { clearInterval(prayerTimer); return; }
      var nn = nextPrayerInfo();
      $('prayer-countdown').textContent = countdownText(nn.at);
      if (nn.key !== n.key) renderPrayer();
    }, 1000);
  }
  function prayerNotificationItems() {
    var items = [], id = 1000;
    for (var d = 0; d < 7; d++) {
      var date = new Date(); date.setDate(date.getDate() + d);
      var times = timesFor(date);
      ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(function (k) {
        var at = new Date(date); at.setHours(0, 0, 0, 0);
        at.setMinutes(Math.round(times[k] * 60));
        var missedAt = L.missedPrayerReminderAt(at, prayerCfg);
        if (missedAt && missedAt > new Date() &&
            (prayerLog[L.dayKey(date)] || []).indexOf(k) === -1) {
          items.push({ id: id++, title: 'لسه ما صليتش ' + PRAYER_NAMES[k] + '؟',
            body: 'عدى ' + (prayerCfg.missedMinutes || 30) + ' دقيقة على وقت ' + PRAYER_NAMES[k] +
              '، لو صليتها علّم «صليت» في التطبيق',
            at: missedAt, channelId: 'hisn_chime', extra: { target: 'prayer' } });
        }
        if (at > new Date()) {
          if (prayerCfg.adhanOn) {
            var chan = prayerCfg.adhanSound === 'none' ? 'hisn_quiet' : 'hisn_' + (prayerCfg.adhanSound || 'adhan1');
            items.push({ id: id++, title: 'حان وقت صلاة ' + PRAYER_NAMES[k], body: 'الله أكبر، حان الآن وقت صلاة ' + PRAYER_NAMES[k] + ' في ' + prayerCfg.city, at: at, channelId: chan, extra: { target: 'prayer' } });
          }
          if (prayerCfg.beforeOn !== false && prayerCfg.beforeMinutes > 0) {
            var before = new Date(at.getTime() - prayerCfg.beforeMinutes * 60000);
            if (before > new Date()) items.push({ id: id++, title: 'صلاة ' + PRAYER_NAMES[k] + ' قربت', body: 'باقي ' + prayerCfg.beforeMinutes + ' دقائق على صلاة ' + PRAYER_NAMES[k], at: before, channelId: 'hisn_chime', extra: { target: 'prayer' } });
          }
          var iq = L.iqamaMinutesFor(prayerCfg, k);
          if (iq > 0) {
            var iqAt = new Date(at.getTime() + iq * 60000);
            if (iqAt > new Date()) items.push({ id: id++, title: 'إقامة صلاة ' + PRAYER_NAMES[k], body: 'حان وقت إقامة صلاة ' + PRAYER_NAMES[k] + '، قوموا إلى صلاتكم', at: iqAt, channelId: 'hisn_iqama', extra: { target: 'prayer' } });
          }
        }
      });
    }
    return items;
  }
  var TRACK_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  function togglePrayerTrack(k) {
    var today0 = prayerLog[todayKey()] || [];
    if (L.prayerTrackState(k, new Date(), timesFor(new Date()), today0) === 'upcoming') return;
    var day = todayKey();
    prayerLog[day] = prayerLog[day] || [];
    prayerNotLog[day] = prayerNotLog[day] || [];
    var i = prayerLog[day].indexOf(k), j = prayerNotLog[day].indexOf(k);
    // 3 حالات بالضغط: فاضي ← صليت ← ما صليتش ← فاضي
    if (i === -1 && j === -1) { prayerLog[day].push(k); buzz('complete'); }
    else if (i !== -1) { prayerLog[day].splice(i, 1); prayerNotLog[day].push(k); }
    else prayerNotLog[day].splice(j, 1);
    save('prayerLog', prayerLog); save('prayerNotLog', prayerNotLog);
    renderPrayerTrack();
    applyReminders(true); // إعادة جدولة: تنبيه «لسه ما صليتش» للصلاة المؤشرة يتلغي
  }
  var TRACK_LABEL = { done: 'صليت', due: 'صليت؟', missed: 'فاتت', upcoming: 'لسه', notprayed: 'ما صليتش' };
  function trackButtons(today) {
    var now = new Date(), times = timesFor(now);
    return TRACK_KEYS.map(function (k) {
      var st = (prayerNotLog[todayKey()] || []).indexOf(k) !== -1 ? 'notprayed' : L.prayerTrackState(k, now, times, today);
      var on = st === 'done';
      var locked = st === 'upcoming';
      return '<button class="track-btn st-' + st + (on ? ' on' : '') + '" data-track="' + k + '"' +
        (locked ? ' disabled aria-disabled="true"' : '') +
        ' aria-pressed="' + on + '" aria-label="' + PRAYER_NAMES[k] + ' ' + TRACK_LABEL[st] +
        (locked ? '، وقتها لسه ما جاش' : '') + '">' +
        '<span class="track-check">' + (on ? ICONS.check : st === 'notprayed' ? '✕' : st === 'missed' ? '!' : '') + '</span>' +
        '<span class="track-name">' + PRAYER_NAMES[k] + '</span>' +
        '<span class="track-state">' + TRACK_LABEL[st] + '</span></button>';
    }).join('');
  }
  // سؤال تشجيعي بعد دخول وقت الصلاة: «صليت الظهر النهاردة؟» صليت/لسه
  function renderAsk(today) {
    var now = new Date(), times = timesFor(now);
    var due = TRACK_KEYS.find(function (k) {
      return (prayerNotLog[todayKey()] || []).indexOf(k) === -1 && L.prayerTrackState(k, now, times, today) === 'due' &&
        (askLater[todayKey()] || []).indexOf(k) === -1;
    });
    var missed = TRACK_KEYS.filter(function (k) {
      return (prayerNotLog[todayKey()] || []).indexOf(k) === -1 && L.prayerTrackState(k, now, times, today) === 'missed';
    });
    var html = '';
    if (today.length === 5) {
      var ps = L.prayerStreak(prayerLog, new Date());
      html = '<p class="ask-done">مبروك، صليت النهاردة كل الصلوات، تقبّل الله منك' +
        (ps > 1 ? '، وسلسلتك ' + ps + ' أيام كاملة، كمّل كده' : '') + '</p>';
    } else if (due) {
      html = '<p class="ask-q">صليت ' + PRAYER_NAMES[due] + ' النهاردة؟</p>' +
        '<div class="ask-btns"><button class="ask-yes" data-ask-yes="' + due + '">صليت، الحمد لله</button>' +
        '<button class="ask-no" data-ask-no="' + due + '">لسه</button></div>';
    } else if (missed.length) {
      html = '<p class="ask-q soft">' + missed.map(function (k) { return PRAYER_NAMES[k]; }).join(' و') +
        ' فات وقتها، لو صليتها علّم «صليت» تحت</p>';
    }
    ['home-ask', 'prayer-ask'].forEach(function (id) {
      var el = $(id); if (!el) return;
      el.innerHTML = html;
      el.classList.toggle('hidden', !html);
      var yes = el.querySelector('[data-ask-yes]'), no = el.querySelector('[data-ask-no]');
      if (yes) yes.addEventListener('click', function () { togglePrayerTrack(yes.dataset.askYes); });
      if (no) no.addEventListener('click', function () {
        var day = todayKey();
        askLater[day] = askLater[day] || [];
        if (askLater[day].indexOf(no.dataset.askNo) === -1) askLater[day].push(no.dataset.askNo);
        save('askLater', askLater);
        renderPrayerTrack();
      });
    });
  }
  function bindTrackRow(el) {
    if (!el) return;
    Array.prototype.forEach.call(el.children, function (btn) {
      btn.addEventListener('click', function () { togglePrayerTrack(btn.dataset.track); });
    });
  }
  /* متابعة الصلوات في شاشة الصلاة وفي الرئيسية، من نفس السجل فمتزامنة */
  function renderPrayerTrack() {
    var today = prayerLog[todayKey()] || [];
    renderAsk(today);
    var html = trackButtons(today);
    if ($('prayer-track')) { $('prayer-track').innerHTML = html; bindTrackRow($('prayer-track')); }
    if ($('home-track')) { $('home-track').innerHTML = html; bindTrackRow($('home-track')); }
    var st = L.prayerStreak(prayerLog, new Date());
    var stat = 'اليوم ' + today.length + '/5  •  سلسلة الخمس ' + st + (st === 1 ? ' يوم' : ' أيام');
    if ($('prayer-track-stat')) $('prayer-track-stat').textContent = stat;
    if ($('home-track-stat')) $('home-track-stat').textContent = today.length + '/5';
    if (!$('prayer-track-week')) return;
    var week = '';
    for (var i = 6; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i);
      var n = (prayerLog[L.dayKey(d)] || []).length;
      week += '<div class="track-day"><i class="' + (n === 5 ? 'full' : n > 0 ? 'part' : '') + '"></i><span>' +
        new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'narrow' }).format(d) + '</span><b>' + n + '/5</b></div>';
    }
    $('prayer-track-week').innerHTML = week;
    var wk = $('prayer-week-note');
    if (wk) {
      function sumDays(from, to) { var t = 0; for (var j = from; j <= to; j++) { var dd = new Date(); dd.setDate(dd.getDate() - j); t += (prayerLog[L.dayKey(dd)] || []).length; } return t; }
      var thisW = sumDays(0, 6), lastW = sumDays(7, 13);
      wk.textContent = thisW === 35 ? 'الأسبوع ده صليت الحمد لله كل الصلوات، تقبّل الله منك' :
        'الأسبوع ده صليت ' + thisW + ' من 35 صلاة' +
        (lastW > 0 ? (thisW > lastW ? '، أحسن من الأسبوع اللي فات (' + lastW + ')، كمّل كده' :
          thisW === lastW ? '، زي الأسبوع اللي فات بالضبط' : '، الأسبوع اللي فات كان ' + lastW + '، تقدر ترجع أحسن') : '');
    }
  }
  function monthlyRows() {
    var now = new Date(), y = now.getFullYear(), m = now.getMonth();
    var days = new Date(y, m + 1, 0).getDate(), rows = [];
    for (var d = 1; d <= days; d++) rows.push({ day: d, date: new Date(y, m, d), times: timesFor(new Date(y, m, d)) });
    return rows;
  }
  function monthlyText() {
    var now = new Date();
    var head = 'مواقيت الصلاة في ' + prayerCfg.city + ' — ' +
      new Intl.DateTimeFormat('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' }).format(now);
    return head + '\n' + monthlyRows().map(function (r) {
      return r.day + ' | الفجر ' + L.formatTime(r.times.fajr) + ' | الظهر ' + L.formatTime(r.times.dhuhr) +
        ' | العصر ' + L.formatTime(r.times.asr) + ' | المغرب ' + L.formatTime(r.times.maghrib) +
        ' | العشاء ' + L.formatTime(r.times.isha);
    }).join('\n') + '\nمن تطبيق حِصْني';
  }
  function renderMonthly() {
    var today = new Date().getDate();
    $('monthly-box').innerHTML = '<div class="monthly-head"><span>اليوم</span><span>الفجر</span><span>الظهر</span><span>العصر</span><span>المغرب</span><span>العشاء</span></div>' +
      monthlyRows().map(function (r) {
        return '<div class="monthly-row' + (r.day === today ? ' today' : '') + '"><b>' + r.day + '</b>' +
          TRACK_KEYS.map(function (k) { return '<span>' + L.formatTime(r.times[k]).replace(/ [صم]$/, '') + '</span>'; }).join('') + '</div>';
      }).join('');
  }
  function savePrayerCfg() {
    save('prayer', prayerCfg);
    applySettings(); // مواقيت مدينة جديدة ممكن تبدل المظهر التلقائي
    renderPrayer(); renderReminders();
    applyReminders();
  }

  /* ---------- التقويم الهجري والصيام والجمعة ---------- */
  function renderHijri() {
    var now = new Date();
    var h = L.hijriParts(now);
    $('hijri-title').textContent = L.HIJRI_MONTHS[h.month - 1] + ' ' + h.year + ' هـ';
    // أول يوم في الشهر الهجري الحالي
    var first = new Date(now); first.setDate(first.getDate() - (h.day - 1));
    var cells = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة']
      .map(function (d) { return '<div class="dow">' + d.slice(0, 4) + '</div>'; }).join('');
    var startDow = (first.getDay() + 1) % 7; // السبت أول الأسبوع هنا
    for (var i = 0; i < startDow; i++) cells += '<div></div>';
    for (var d = 0; d < 31; d++) {
      var date = new Date(first); date.setDate(first.getDate() + d);
      var hd = L.hijriParts(date);
      if (hd.month !== h.month) break;
      var cls = 'hijri-day' + (hd.day === h.day ? ' today' : '') +
        (hd.day >= 13 && hd.day <= 15 ? ' white' : '');
      var dot = (date.getDay() === 1 || date.getDay() === 4) ? '<i></i>' : '';
      cells += '<div class="' + cls + '">' + hd.day + dot + '</div>';
    }
    $('hijri-grid').innerHTML = cells;
    var next = L.fastingDays(now, 21).filter(function (f) {
      return f.date.toDateString() !== now.toDateString();
    })[0];
    if (next) {
      var names = { monday: 'الاثنين', thursday: 'الخميس', white: 'من الأيام البيض' };
      $('fasting-next').innerHTML = 'أقرب صيام مستحب: <b>' +
        next.types.map(function (t) { return names[t]; }).join(' و') + '</b>، ' +
        new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' }).format(next.date) +
        ' (' + next.hijri.day + ' ' + L.HIJRI_MONTHS[next.hijri.month - 1] + ')';
    }
  }
  function fastingFridayItems() {
    var items = [], id = 5000;
    if (reminders.fasting && reminders.fasting.on) {
      L.fastingDays(new Date(), 21).forEach(function (f) {
        var eve = new Date(f.date); eve.setDate(eve.getDate() - 1); eve.setHours(21, 0, 0, 0);
        if (eve > new Date()) {
          var what = f.types.indexOf('white') !== -1 ? 'من الأيام البيض' :
            f.types.indexOf('monday') !== -1 ? 'الاثنين' : 'الخميس';
          items.push({ id: id++, title: 'صيام بكرة', body: 'بكرة ' + what + '، نويت تصوم؟ تقبّل الله منك', at: eve });
        }
      });
    }
    if (reminders.friday && reminders.friday.on) {
      for (var d = 0; d < 21; d++) {
        var date = new Date(); date.setDate(date.getDate() + d);
        if (date.getDay() !== 5) continue;
        var morning = new Date(date); morning.setHours(9, 0, 0, 0);
        if (morning > new Date()) items.push({ id: id++, title: 'سنن الجمعة', body: 'الغسل والتطيب والتبكير وكثرة الصلاة على النبي صلى الله عليه وسلم', at: morning });
        var maghrib = timesFor(date).maghrib;
        var hour = new Date(date); hour.setHours(0, 0, 0, 0);
        hour.setMinutes(Math.round(maghrib * 60) - 60);
        if (hour > new Date()) items.push({ id: id++, title: 'ساعة الإجابة', body: 'آخر ساعة قبل مغرب الجمعة، ادعُ الله بما تحب', at: hour });
      }
    }
    return items;
  }

  /* ---------- القبلة ---------- */
  var qiblaHeading = null, qiblaBuzzed = false;
  var qiblaSmooth = null, qiblaAccuracy = null, qiblaJitter = 0, qiblaAbsolute = false;
  var qiblaCalibrateForced = false, qiblaOutlier = null, qiblaLastRender = 0;
  function renderQibla() {
    var bearing = L.qiblaBearing(prayerCfg.lat, prayerCfg.lng);
    var dist = Math.round(L.distanceKm(prayerCfg.lat, prayerCfg.lng));
    var rotate = qiblaHeading === null ? bearing : bearing - qiblaHeading;
    $('qibla-needle').style.transform = 'rotate(' + rotate + 'deg)';
    var diff = qiblaHeading === null ? null : L.angleDiff(bearing, qiblaHeading);
    var aligned = diff !== null && diff <= 4;
    $('qibla-dial').classList.toggle('aligned', aligned);
    var weak = (qiblaAccuracy !== null && (qiblaAccuracy < 0 || qiblaAccuracy > 25)) || qiblaJitter > 6;
    var turn = '';
    if (diff !== null && !aligned) {
      var signed = ((bearing - qiblaHeading + 540) % 360) - 180;
      turn = '<br><span class="muted">اتجاهك دلوقتي <b>' + Math.round(qiblaHeading) + '°</b>، لف ' +
        (signed > 0 ? 'يمين' : 'شمال') + ' <b>' + Math.round(diff) + '°</b></span>';
    } else if (aligned) {
      turn = '<br><b>انت واقف للقبلة دلوقتي (' + Math.round(qiblaHeading) + '°)</b>';
    }
    $('qibla-info').innerHTML = 'القبلة من <b>' + esc(prayerCfg.city) + '</b> على اتجاه <b>' +
      Math.round(bearing) + '°</b> من الشمال، والمسافة لمكة <b>' + dist.toLocaleString('ar-EG-u-nu-latn') + ' كم</b>' +
      (qiblaHeading === null ? '<br><span class="muted">البوصلة لسه ما اشتغلتش، السهم مرسوم على الاتجاه من الشمال</span>' : turn) +
      (weak && qiblaHeading !== null
        ? '<br><span class="muted">دقة البوصلة ضعيفة ومحتاجة ضبط، شوف الشرح تحت</span>' : '');
    $('qibla-calibrate').classList.toggle('hidden', !(weak && qiblaHeading !== null) && !qiblaCalibrateForced);
    if (aligned && !qiblaBuzzed) { buzz('complete'); qiblaBuzzed = true; }
    if (!aligned) qiblaBuzzed = false;
  }
  function startCompass() {
    function listen() {
      window.addEventListener('deviceorientationabsolute', onOrient, true);
      window.addEventListener('deviceorientation', onOrient, true);
      $('qibla-start').textContent = 'البوصلة شغالة';
    }
    function onOrient(e) {
      var heading = null;
      if (e.type === 'deviceorientationabsolute' || e.absolute) qiblaAbsolute = true;
      else if (qiblaAbsolute) return; // المطلق أدق، نتجاهل النسبي بعده
      if (typeof e.webkitCompassHeading === 'number') heading = e.webkitCompassHeading;
      else if (e.alpha !== null && e.alpha !== undefined) heading = 360 - e.alpha;
      if (typeof e.webkitCompassAccuracy === 'number') qiblaAccuracy = e.webkitCompassAccuracy;
      if (heading === null || currentView !== 'prayer') return;
      heading = ((heading % 360) + 360) % 360;
      if (qiblaSmooth === null) {
        qiblaSmooth = heading;
      } else {
        var delta = ((heading - qiblaSmooth + 540) % 360) - 180;
        // قياس اهتزاز الحساس لتنبيه الضبط
        qiblaJitter = qiblaJitter * 0.92 + (Math.abs(delta) > 20 ? 1 : 0);
        if (Math.abs(delta) > 60) {
          // قفزة مفاجئة: غالبًا قراءة غلط، نتجاهلها إلا لو اتكررت في نفس الاتجاه
          if (qiblaOutlier !== null && Math.abs(((heading - qiblaOutlier + 540) % 360) - 180) < 15) {
            qiblaSmooth = heading; qiblaOutlier = null;
          } else { qiblaOutlier = heading; return; }
        } else if (Math.abs(delta) < 0.8) {
          return; // منطقة ميتة: اهتزاز صغير ما يحركش الإبرة
        } else {
          // تنعيم أقوى للحركة الصغيرة وأسرع للف الحقيقي
          var k = Math.abs(delta) < 8 ? 0.07 : Math.abs(delta) < 25 ? 0.14 : 0.3;
          qiblaSmooth = ((qiblaSmooth + delta * k) % 360 + 360) % 360;
        }
      }
      qiblaHeading = qiblaSmooth;
      var nowMs = Date.now();
      if (nowMs - qiblaLastRender < 90) return; // تحديث الإبرة بمعدل ثابت هادي
      qiblaLastRender = nowMs;
      renderQibla();
    }
    if (typeof DeviceOrientationEvent !== 'undefined' &&
        typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().then(function (res) {
        if (res === 'granted') listen();
        else toast('إذن البوصلة اترفض');
      }).catch(function () { toast('تعذّر تشغيل البوصلة'); });
    } else if (typeof DeviceOrientationEvent !== 'undefined') {
      listen();
    } else {
      toast('البوصلة غير متاحة في المتصفح ده، هتشتغل على التليفون');
    }
  }

  /* ---------- المتابعة والسبحة ---------- */
  function wirdDoneDays() {
    return Object.keys(doneSets).filter(function (d) {
      return doneSets[d].indexOf('morning') !== -1 || doneSets[d].indexOf('evening') !== -1;
    });
  }
  function streak() { return L.computeStreak(wirdDoneDays(), new Date()); }

  var TASBIH_NAMES = ['سُبْحَانَ اللَّهِ', 'الْحَمْدُ لِلَّهِ', 'اللَّهُ أَكْبَرُ', 'لَا إِلَهَ إِلَّا اللَّهُ', 'أَسْتَغْفِرُ اللَّهَ', 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ'];
  function tasbihState() {
    if (!tasbih || tasbih.day !== todayKey()) {
      tasbih = { day: todayKey(), total: 0, name: TASBIH_NAMES[0], target: 33, byName: {} };
    }
    if (!tasbih.byName[tasbih.name]) tasbih.byName[tasbih.name] = { count: 0, cycles: 0 };
    return tasbih;
  }
  function renderTasbih() {
    var t = tasbihState();
    var cur = t.byName[t.name];
    $('tasbih-names').innerHTML = TASBIH_NAMES.map(function (n) {
      return '<button class="chip' + (n === t.name ? ' active' : '') + '" data-name="' + esc(n) + '">' + esc(displayText(n)) + '</button>';
    }).join('');
    Array.prototype.forEach.call($('tasbih-names').children, function (btn) {
      btn.addEventListener('click', function () { t.name = btn.dataset.name; save('tasbih', t); renderTasbih(); });
    });
    $('tasbih-name').textContent = displayText(t.name);
    $('tasbih-count').textContent = cur.count;
    $('tasbih-sub').textContent = t.target > 0 ? 'الهدف ' + t.target + '  •  الدورة ' + (cur.cycles + 1) : 'عدّ مفتوح بلا هدف';
    $('tasbih-targets').innerHTML = [33, 100, 0].map(function (v) {
      return '<button class="chip' + (t.target === v ? ' active' : '') + '" data-target="' + v + '">' + (v === 0 ? 'مفتوح' : v) + '</button>';
    }).join('');
    Array.prototype.forEach.call($('tasbih-targets').children, function (btn) {
      btn.addEventListener('click', function () { t.target = +btn.dataset.target; save('tasbih', t); renderTasbih(); });
    });
    $('tasbih-total').textContent = t.total;
    $('tasbih-cycles').textContent = Object.keys(t.byName).reduce(function (a, k) { return a + t.byName[k].cycles; }, 0);
    $('streak-num').textContent = streak();
    var done = wirdDoneDays();
    var days = [];
    for (var i = 6; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i);
      days.push({ key: L.dayKey(d), label: new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'narrow' }).format(d) });
    }
    $('week-row').innerHTML = days.map(function (d) {
      return '<div class="week-day' + (done.indexOf(d.key) !== -1 ? ' done' : '') + '"><i></i><span>' + d.label + '</span></div>';
    }).join('');
  }
  function tapTasbih() {
    var t = tasbihState();
    var cur = t.byName[t.name];
    var res = L.tapTasbih({ count: cur.count, cycles: cur.cycles, target: t.target, total: t.total });
    cur.count = res.state.count; cur.cycles = res.state.cycles; t.total = res.state.total;
    save('tasbih', t);
    buzz(res.reachedTarget ? 'complete' : 'tap');
    if (res.reachedTarget) toast('أتممت ' + t.target + '، تقبّل الله');
    renderTasbih();
  }

  /* روابط hisni://morning|evening|tasbih|prayer|wird من الاختصارات والـwidget */
  function routeDeepLink(url) {
    var m = String(url || '').match(/^hisni:\/\/([a-z]+)/);
    if (!m) return;
    var target = m[1];
    if (target === 'morning' || target === 'evening') openReader(target);
    else if (target === 'wird') { var wn = new Date(); openReader(L.wirdForTime(wn.getHours() + wn.getMinutes() / 60, timesFor(wn))); }
    else if (target === 'sleep' || target === 'waking') openReader(target);
    else if (target === 'hadith') { var h = hadithOfDay(); if (h) openReader(h.set.key, h.index); }
    else if (target === 'tasbih' || target === 'prayer') showView(target);
  }

  /* ---------- التنبيهات ---------- */
  var REMINDER_DEFS = [
    { key: 'morning', name: 'أذكار الصباح', body: 'حان وقت أذكار الصباح، ابدأ يومك مع حِصْني' },
    { key: 'evening', name: 'أذكار المساء', body: 'حان وقت أذكار المساء' },
    { key: 'sleep', name: 'أذكار النوم', body: 'قبل ما تنام، أذكار النوم في انتظارك' },
    { key: 'waking', name: 'أذكار الاستيقاظ', body: 'الحمد لله الذي أحيانا بعد ما أماتنا وإليه النشور' }
  ];
  function buildReminderItems() {
    var items = [];
    REMINDER_DEFS.forEach(function (def, i) {
      var r = reminders[def.key];
      var t = r.on && L.parseTime(r.time);
      if (t) items.push({ id: 100 + i, title: def.name, body: def.body, hour: t.hour, minute: t.minute, channelId: 'hisn_chime', extra: { target: def.key } });
    });
    if (reminders.hadith && reminders.hadith.on) {
      var ht = L.parseTime(reminders.hadith.time || '07:00');
      var h = hadithOfDay();
      if (ht && h) items.push({ id: 150, title: 'حديث اليوم من حصن المسلم',
        body: h.set.title_ar + ' — ' + h.item.arabic.slice(0, 90) + '…',
        hour: ht.hour, minute: ht.minute, channelId: 'hisn_chime', extra: { target: 'hadith' } });
    }
    if (reminders.salawat.on) {
      var qs = L.parseTime(reminders.salawat.quietStart);
      var qe = L.parseTime(reminders.salawat.quietEnd);
      L.salawatSchedule({
        intervalMinutes: reminders.salawat.interval,
        quietStart: qs ? qs.hour : 23, quietEnd: qe ? qe.hour : 6
      }).forEach(function (slot, i) {
        var phrase = L.periodicPhrase(i, reminders.salawat.mode || 'both');
        items.push({ id: 200 + i, title: phrase.title, body: phrase.body, hour: slot.hour, minute: slot.minute,
          channelId: reminders.salawat.sound === 'silent' ? 'hisn_quiet' : 'hisn_chime', extra: { target: 'tasbih' } });
      });
    }
    return items;
  }
  function alarmItems() {
    var daily = [], at = [], id = 7000;
    alarms.forEach(function (a) {
      L.alarmSchedule(a, new Date()).forEach(function (slot) {
        var item = { id: id++, title: a.name, body: 'منبهك: ' + a.name, channelId: 'hisn_chime', extra: { target: a.target || '' } };
        if (slot.at) { item.at = slot.at; at.push(item); }
        else { item.hour = slot.hour; item.minute = slot.minute; item.weekday = slot.weekday; daily.push(item); }
      });
    });
    return { daily: daily, at: at };
  }
  function applyReminders(silent) {
    save('reminders', reminders);
    save('alarms', alarms);
    var items = buildReminderItems();
    var al = alarmItems();
    window.HisnNative.scheduleDaily(items.concat(al.daily),
      prayerNotificationItems().concat(fastingFridayItems()).concat(al.at)).then(function (res) {
      if (res.denied) toast('إذن التنبيهات مرفوض، فعّله من إعدادات التليفون');
      else if (res.native && !silent) toast('اتظبطت التنبيهات');
    }).catch(function () {});
  }
  function prayerToggleRow(key, name, sub) {
    var on = key === 'beforeOn' || key === 'missedOn' ? prayerCfg[key] !== false : !!prayerCfg[key];
    return '<div class="reminder-row"><div class="grow"><div class="setting-name">' + name + '</div>' +
      '<div class="muted small">' + sub + '</div></div>' +
      '<button class="switch' + (on ? ' on' : '') + '" data-prayer-on="' + key + '" role="switch" aria-checked="' + on + '" aria-label="' + name + '"><span></span></button></div>';
  }
  function renderReminders() {
    var html = '<div class="rem-group">تنبيهات الأذكار</div>' + REMINDER_DEFS.map(function (def) {
      var r = reminders[def.key];
      return '<div class="reminder-row"><div class="grow"><div class="setting-name">' + def.name + '</div></div>' +
        '<input type="time" data-rem-time="' + def.key + '" value="' + r.time + '">' +
        '<button class="switch' + (r.on ? ' on' : '') + '" data-rem-on="' + def.key + '" role="switch" aria-label="' + def.name + '"><span></span></button></div>';
    }).join('');
    var hr = reminders.hadith || { on: false, time: '07:00' };
    html += '<div class="rem-group">حديث اليوم</div>' +
      '<div class="reminder-row"><div class="grow"><div class="setting-name">تنبيه حديث اليوم</div>' +
      '<div class="muted small">ذكر من حصن المسلم كل يوم، مع بابه ووقته</div></div>' +
      '<input type="time" data-rem-time="hadith" value="' + hr.time + '">' +
      '<button class="switch' + (hr.on ? ' on' : '') + '" data-rem-on="hadith" role="switch" aria-label="حديث اليوم"><span></span></button></div>';
    html += '<div class="rem-group">تنبيهات الصلوات</div>' +
      prayerToggleRow('adhanOn', 'تنبيه الأذان', 'عند دخول وقت كل صلاة') +
      prayerToggleRow('beforeOn', 'تنبيه قبل الصلاة', 'قبل الوقت بـ' + (prayerCfg.beforeMinutes || 10) + ' دقائق') +
      '<div class="setting-row col"><div class="setting-name">قبل الصلاة بـ</div>' +
      '<select id="set-before-minutes">' +
      [5, 10, 15, 20, 30].map(function (v) {
        return '<option value="' + v + '"' + (v === (prayerCfg.beforeMinutes || 10) ? ' selected' : '') + '>' + v + ' دقائق</option>';
      }).join('') + '</select></div>' +
      prayerToggleRow('iqamaOn', 'تنبيه الإقامة', 'بعد الأذان بوقت الإقامة اللي اخترته') +
      prayerToggleRow('missedOn', 'تذكير لو ما صليتش', 'لو عدت فترة على الوقت ولسه ما علّمتش «صليت»') +
      '<div class="setting-row col"><div class="setting-name">يفكرك بعد وقت الصلاة بـ</div>' +
      '<select id="set-missed-minutes">' +
      [15, 30, 45, 60].map(function (v) {
        return '<option value="' + v + '"' + (v === (prayerCfg.missedMinutes || 30) ? ' selected' : '') + '>' + v + ' دقيقة</option>';
      }).join('') + '</select></div>';
    var sal = reminders.salawat;
    html += '<div class="rem-group">تذكير دوري بالذكر</div>' +
      '<div class="reminder-row"><div class="grow"><div class="setting-name">صلِّ على النبي / اذكر الله</div>' +
      '<div class="muted small">تذكير دوري، وساعات الهدوء من ' + sal.quietStart + ' إلى ' + sal.quietEnd + '</div></div>' +
      '<button class="switch' + (sal.on ? ' on' : '') + '" data-rem-on="salawat" role="switch" aria-label="تذكير دوري بالذكر"><span></span></button></div>' +
      '<div class="setting-row col"><div class="setting-name">كل قد إيه؟</div>' +
      '<select id="salawat-interval">' +
      [15, 30, 60, 120].map(function (v) {
        return '<option value="' + v + '"' + (sal.interval === v ? ' selected' : '') + '>' + (v < 60 ? 'كل ' + v + ' دقيقة' : v === 60 ? 'كل ساعة' : 'كل ساعتين') + '</option>';
      }).join('') + '</select>' +
      '<div class="setting-name" style="margin-top:8px">يقول إيه؟</div>' +
      '<select id="salawat-mode">' +
      [['both','بالتناوب: صلِّ على النبي واذكر الله'],['salawat','صلِّ على النبي بس'],['dhikr','اذكر الله بس (أذكار متنوعة)']].map(function (o) {
        return '<option value="' + o[0] + '"' + ((sal.mode || 'both') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select>' +
      '<div class="setting-name" style="margin-top:8px">الصوت</div>' +
      '<select id="salawat-sound">' +
      [['chime','بنغمة هادية'],['silent','صامت، يظهر بس']].map(function (o) {
        return '<option value="' + o[0] + '"' + ((sal.sound || 'chime') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select>' +
      '<div class="muted small" style="margin-top:8px">وفيه ويدجتات للشاشة الرئيسية: ذكر متغير، سبحة، وصباح/مساء. ضغطة طويلة على الشاشة الرئيسية واختار «حِصْني».</div>' +
      '<div class="row-2"><div><label class="muted small">هدوء من</label><input type="time" id="quiet-start" value="' + sal.quietStart + '"></div>' +
      '<div><label class="muted small">هدوء إلى</label><input type="time" id="quiet-end" value="' + sal.quietEnd + '"></div></div></div>';
    html += '<div class="rem-group">الصيام والجمعة</div>' +
      '<div class="reminder-row"><div class="grow"><div class="setting-name">تذكير الصيام</div>' +
      '<div class="muted small">ليلة الاثنين والخميس والأيام البيض، 9 مساءً</div></div>' +
      '<button class="switch' + (reminders.fasting && reminders.fasting.on ? ' on' : '') + '" data-rem-on="fasting" role="switch" aria-label="تذكير الصيام"><span></span></button></div>' +
      '<div class="reminder-row"><div class="grow"><div class="setting-name">سنن الجمعة وساعة الإجابة</div>' +
      '<div class="muted small">9 صباحًا، وآخر ساعة قبل المغرب</div></div>' +
      '<button class="switch' + (reminders.friday && reminders.friday.on ? ' on' : '') + '" data-rem-on="friday" role="switch" aria-label="سنن الجمعة"><span></span></button></div>';
    $('reminders-card').innerHTML = html;
    $('reminders-note').textContent = window.HisnNative.isNative
      ? 'التنبيهات بتتجدول على التليفون نفسه وبتشتغل والتطبيق مقفول، من غير إنترنت.'
      : 'ملحوظة صريحة: وانت بتجرب في المتصفح، التنبيهات دي إعدادات محفوظة بس ومش هتوصل والتطبيق مقفول. التنبيه الحقيقي بيشتغل في نسخة الأندرويد (Capacitor LocalNotifications) بعد ما تتثبت على التليفون.';
    Array.prototype.forEach.call($('reminders-card').querySelectorAll('[data-rem-on]'), function (btn) {
      btn.addEventListener('click', function () {
        var k = btn.dataset.remOn;
        reminders[k].on = !reminders[k].on;
        applyReminders();
      });
    });
    Array.prototype.forEach.call($('reminders-card').querySelectorAll('[data-rem-time]'), function (input) {
      input.addEventListener('change', function () {
        reminders[input.dataset.remTime].time = input.value;
        applyReminders();
      });
    });
    Array.prototype.forEach.call($('reminders-card').querySelectorAll('[data-prayer-on]'), function (btn) {
      btn.addEventListener('click', function () {
        var k = btn.dataset.prayerOn;
        prayerCfg[k] = !(k === 'beforeOn' || k === 'missedOn' ? prayerCfg[k] !== false : !!prayerCfg[k]);
        save('prayer', prayerCfg); renderReminders(); applyReminders();
      });
    });
    $('set-before-minutes').addEventListener('change', function (e) {
      prayerCfg.beforeMinutes = +e.target.value; save('prayer', prayerCfg); renderReminders(); applyReminders();
    });
    $('set-missed-minutes').addEventListener('change', function (e) {
      prayerCfg.missedMinutes = +e.target.value; save('prayer', prayerCfg); applyReminders();
    });
    $('salawat-interval').addEventListener('change', function (e) { reminders.salawat.interval = +e.target.value; applyReminders(); });
    $('salawat-mode').addEventListener('change', function (e) { reminders.salawat.mode = e.target.value; applyReminders(); });
    $('salawat-sound').addEventListener('change', function (e) { reminders.salawat.sound = e.target.value; applyReminders(); });
    $('quiet-start').addEventListener('change', function (e) { reminders.salawat.quietStart = e.target.value; renderReminders(); applyReminders(); });
    $('quiet-end').addEventListener('change', function (e) { reminders.salawat.quietEnd = e.target.value; renderReminders(); applyReminders(); });
  }

  /* ---------- المنبهات العامة ---------- */
  var DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  function alarmRepeatText(a) {
    if (a.repeat === 'once') return 'مرة واحدة' + (a.date ? ' — ' + a.date : '');
    if (a.repeat === 'days' && a.days && a.days.length) {
      return a.days.slice().sort().map(function (d) { return DAY_NAMES[d]; }).join('، ');
    }
    return 'كل يوم';
  }
  function renderAlarms() {
    var card = $('alarms-card');
    if (!alarms.length) {
      card.innerHTML = '<div class="muted small" style="padding:6px 0">لسه ما عملتش منبهات. المنبهات الجاهزة فوق (الصباح والمساء والنوم والاستيقاظ والصلاة على النبي)، أو اعمل منبه باسمك تحت.</div>';
      return;
    }
    card.innerHTML = alarms.map(function (a) {
      return '<div class="reminder-row"><div class="grow"><div class="setting-name">' + esc(a.name) + '</div>' +
        '<div class="muted small">' + esc(a.time) + ' — ' + esc(alarmRepeatText(a)) + '</div></div>' +
        '<button class="mini-btn danger" data-alarm-del="' + a.id + '">حذف</button>' +
        '<button class="switch' + (a.on ? ' on' : '') + '" data-alarm-on="' + a.id + '" role="switch" aria-label="' + esc(a.name) + '"><span></span></button></div>';
    }).join('');
    Array.prototype.forEach.call(card.querySelectorAll('[data-alarm-on]'), function (btn) {
      btn.addEventListener('click', function () {
        var a = alarms.find(function (x) { return String(x.id) === btn.dataset.alarmOn; });
        if (a) { a.on = !a.on; renderAlarms(); applyReminders(); }
      });
    });
    Array.prototype.forEach.call(card.querySelectorAll('[data-alarm-del]'), function (btn) {
      btn.addEventListener('click', function () {
        alarms = alarms.filter(function (x) { return String(x.id) !== btn.dataset.alarmDel; });
        renderAlarms(); applyReminders();
      });
    });
  }
  function initAlarmForm() {
    var daysBox = $('alarm-days');
    daysBox.innerHTML = DAY_NAMES.map(function (d, i) {
      return '<button type="button" class="day-chip" data-day="' + i + '">' + d + '</button>';
    }).join('');
    Array.prototype.forEach.call(daysBox.querySelectorAll('.day-chip'), function (chip) {
      chip.addEventListener('click', function () { chip.classList.toggle('on'); });
    });
    $('alarm-repeat').addEventListener('change', function (e) {
      daysBox.classList.toggle('hidden', e.target.value !== 'days');
      $('alarm-date').classList.toggle('hidden', e.target.value !== 'once');
    });
    $('alarm-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('alarm-name').value.trim();
      if (!name) return;
      var repeat = $('alarm-repeat').value;
      var days = Array.prototype.filter.call(daysBox.querySelectorAll('.day-chip.on'), function () { return true; })
        .map(function (c) { return +c.dataset.day; });
      if (repeat === 'days' && !days.length) { toast('اختار يوم واحد على الأقل'); return; }
      alarms.push({
        id: Date.now(), name: name, time: $('alarm-time').value, repeat: repeat,
        days: days, date: $('alarm-date').value || '', target: $('alarm-target').value, on: true
      });
      $('alarm-name').value = '';
      renderAlarms(); applyReminders();
      toast('اتضاف المنبه: ' + name);
    });
  }

  /* ---------- الإعدادات ---------- */
  function effectiveTheme() {
    var now = new Date();
    return L.resolveTheme(settings.themeMode, now.getHours() + now.getMinutes() / 60, timesFor(now));
  }
  function applySettings() {
    var theme = effectiveTheme();
    document.documentElement.dataset.theme = theme;
    if (window.HisnNative && window.HisnNative.setStatusBar) window.HisnNative.setStatusBar(theme === 'dark');
    document.documentElement.style.setProperty('--dhikr-size', settings.fontSize + 'px');
    $('btn-theme').innerHTML = theme === 'dark' ? ICONS.sun : ICONS.moon;
    $('btn-theme').setAttribute('aria-label', theme === 'dark' ? 'المظهر الفاتح' : 'المظهر الداكن');
    Array.prototype.forEach.call(document.querySelectorAll('[data-theme-mode]'), function (btn) {
      var on = btn.dataset.themeMode === settings.themeMode;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on);
    });
    $('set-vibrate').classList.toggle('on', settings.vibrate);
    $('set-diacritics').classList.toggle('on', settings.diacritics);
    $('set-diacritics').setAttribute('aria-checked', settings.diacritics);
    $('set-vibrate').setAttribute('aria-checked', settings.vibrate);
    $('set-font').value = settings.fontSize;
    $('set-language').value = settings.language || 'ar';
    window.HisnI18n.setLanguage(settings.language || 'ar');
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
    $('about-line').textContent = 'حِصْني — نسخة بلال الخاصة  •  إصدار ' + arNum(VERSION) + '  •  يعمل دون إنترنت';

    // زرار فوق تبديل سريع يدوي عكس المظهر الحالي، ويرجع للتلقائي من الإعدادات
    $('btn-theme').addEventListener('click', function () {
      updateSettings({ themeMode: effectiveTheme() === 'dark' ? 'light' : 'dark' });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-theme-mode]'), function (btn) {
      btn.addEventListener('click', function () { updateSettings({ themeMode: btn.dataset.themeMode }); });
    });
    // التلقائي يتبدل لوحده لو التطبيق مفتوح وقت دخول العصر أو الفجر
    setInterval(function () {
      if (settings.themeMode === 'auto' &&
          document.documentElement.dataset.theme !== effectiveTheme()) applySettings();
    }, 30000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && settings.themeMode === 'auto') applySettings();
    });
    $('set-vibrate').addEventListener('click', function () { updateSettings({ vibrate: !settings.vibrate }); });
    $('set-diacritics').addEventListener('click', function () { updateSettings({ diacritics: !settings.diacritics }); });
    $('set-language').addEventListener('change', function (e) { updateSettings({ language: e.target.value }); renderNav(); });
    $('search-icon').innerHTML = ICONS.search;
    $('home-search-icon').innerHTML = ICONS.search;
    $('chapters-search-icon').innerHTML = ICONS.search;
    $('home-search').addEventListener('click', function () { openSearch(''); });
    $('chapters-search-input').addEventListener('input', renderChapters);
    $('search-input').addEventListener('input', function (e) { renderSearch(e.target.value); });
    renderTopicChips();
    renderSearch('');
    $('custom-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var title = $('custom-title').value.trim();
      var text = $('custom-text').value.trim();
      var repeat = Math.max(1, Math.min(1000, parseInt($('custom-repeat').value, 10) || 1));
      if (!title || !text) return;
      customAdhkar.push({ id: Date.now(), title: title, text: text, repeat: repeat });
      save('custom', customAdhkar);
      $('custom-title').value = ''; $('custom-text').value = ''; $('custom-repeat').value = '1';
      renderFavorites();
      toast('أُضيف إلى أذكارك الخاصة');
    });
    $('set-font').addEventListener('input', function (e) { updateSettings({ fontSize: +e.target.value }); });

    $('btn-back').addEventListener('click', function () { showView('home'); });
    $('dhikr-card').addEventListener('click', tapDhikr);
    $('dhikr-card').addEventListener('scroll', updateScrollHints, { passive: true });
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

    $('tasbih-circle').addEventListener('click', tapTasbih);
    $('tasbih-reset').addEventListener('click', function () {
      var t = tasbihState();
      t.byName[t.name] = { count: 0, cycles: 0 };
      save('tasbih', t);
      renderTasbih();
    });
    $('prayer-country-select').addEventListener('change', function (e) {
      var co = COUNTRIES.find(function (x) { return x.name === e.target.value; });
      if (!co) return;
      var c = co.cities[0];
      prayerCfg.country = co.name; prayerCfg.city = c.name;
      prayerCfg.lat = c.lat; prayerCfg.lng = c.lng; prayerCfg.tz = c.tz;
      prayerCfg.method = co.method; prayerCfg.asrFactor = co.asrFactor || 1;
      savePrayerCfg();
    });
    $('prayer-city-select').addEventListener('change', function (e) {
      var c = CITIES.find(function (x) { return x.name === e.target.value; });
      if (c) {
        prayerCfg.country = c.country; prayerCfg.city = c.name;
        prayerCfg.lat = c.lat; prayerCfg.lng = c.lng; prayerCfg.tz = c.tz;
        prayerCfg.method = c.method; prayerCfg.asrFactor = c.asrFactor;
        savePrayerCfg();
      }
    });
    $('nearby-mosques').addEventListener('click', function () {
      // يفتح تطبيق الخرائط ويبحث عن مسجد قريب
      var url = 'geo:' + prayerCfg.lat + ',' + prayerCfg.lng + '?q=' + encodeURIComponent('مسجد');
      var w = window.open(url, '_system');
      if (!w) window.location.href = 'https://www.google.com/maps/search/' + encodeURIComponent('mosque مسجد') +
        '/@' + prayerCfg.lat + ',' + prayerCfg.lng + ',14z';
    });
    $('qibla-calibrate-btn').addEventListener('click', function () {
      qiblaCalibrateForced = !qiblaCalibrateForced;
      renderQibla();
    });
$('prayer-geolocate').addEventListener('click', function () {
  if (!navigator.geolocation) { toast('تحديد الموقع غير متاح هنا'); return; }
  toast('بحدد موقعك...');
  navigator.geolocation.getCurrentPosition(function (pos) {
    prayerCfg.city = 'موقعي الحالي'; prayerCfg.tz = -new Date().getTimezoneOffset() / 60;
    prayerCfg.lat = +pos.coords.latitude.toFixed(4);
    prayerCfg.lng = +pos.coords.longitude.toFixed(4);
    savePrayerCfg();
    toast('اتحدد موقعك واتحسبت المواقيت عليه');
  }, function () { toast('تعذّر تحديد الموقع، اختر مدينة أو اكتب الإحداثيات'); }, { timeout: 12000 });
});
$('prayer-lat').addEventListener('change', function (e) { prayerCfg.lat = parseFloat(e.target.value) || prayerCfg.lat; prayerCfg.city = 'مكان مخصص'; savePrayerCfg(); });
$('prayer-lng').addEventListener('change', function (e) { prayerCfg.lng = parseFloat(e.target.value) || prayerCfg.lng; prayerCfg.city = 'مكان مخصص'; savePrayerCfg(); });
$('prayer-method').addEventListener('change', function (e) { prayerCfg.method = e.target.value; savePrayerCfg(); });
$('prayer-asr').addEventListener('change', function (e) { prayerCfg.asrFactor = +e.target.value; savePrayerCfg(); });
$('prayer-before').addEventListener('change', function (e) { prayerCfg.beforeMinutes = +e.target.value; savePrayerCfg(); });
$('prayer-adhan-on').addEventListener('click', function () { prayerCfg.adhanOn = !prayerCfg.adhanOn; savePrayerCfg(); });
$('prayer-adhan-sound').addEventListener('change', function (e) { prayerCfg.adhanSound = e.target.value; savePrayerCfg(); });
$('prayer-iqama-on').addEventListener('click', function () { prayerCfg.iqamaOn = !prayerCfg.iqamaOn; savePrayerCfg(); });
$('prayer-iqama-minutes').addEventListener('change', function (e) { prayerCfg.iqamaMinutes = +e.target.value; savePrayerCfg(); });
var previewAudio = null;
$('adhan-preview').addEventListener('click', function () {
  var custom = load('adhanCustom', null);
  var src = custom && custom.data ? custom.data
    : 'audio/' + (prayerCfg.adhanSound === 'none' ? 'chime.wav' : (prayerCfg.adhanSound || 'adhan1') + (prayerCfg.adhanSound === 'chime' ? '.wav' : '.mp3'));
  if (previewAudio) { previewAudio.pause(); previewAudio = null; $('adhan-preview').textContent = 'اسمع الصوت'; return; }
  previewAudio = new window.Audio(src);
  previewAudio.addEventListener('ended', function () { previewAudio = null; $('adhan-preview').textContent = 'اسمع الصوت'; });
  previewAudio.play().catch(function () { toast('تعذّر تشغيل الصوت هنا'); });
  $('adhan-preview').textContent = 'إيقاف';
});
$('adhan-custom-file').addEventListener('change', function (e) {
  var f = e.target.files && e.target.files[0];
  if (!f) return;
  if (f.size > 3 * 1024 * 1024) { toast('الملف كبير، اختار ملف أصغر من 3 ميجا'); return; }
  var reader = new window.FileReader();
  reader.onload = function () {
    save('adhanCustom', { name: f.name, data: reader.result });
    $('adhan-custom-name').textContent = '— ' + f.name;
    toast('اتحفظ صوتك، دوس اسمع الصوت للمعاينة');
  };
  reader.readAsDataURL(f);
});
var savedCustom = load('adhanCustom', null);
if (savedCustom && savedCustom.name) $('adhan-custom-name').textContent = '— ' + savedCustom.name;
$('qibla-start').addEventListener('click', startCompass);
renderReminders();
    $('monthly-copy').addEventListener('click', function (e) { copyWithFeedback(e.currentTarget, monthlyText()); });
    $('monthly-share').addEventListener('click', function () {
      window.HisnNative.shareText('مواقيت الشهر', monthlyText()).catch(function () {
        window.HisnNative.copyText(monthlyText()).then(function () { toast('اتنسخ الجدول ✓'); });
      });
    });
    $('backup-export').addEventListener('click', function () {
      var data = { settings: settings, progress: progress, doneSets: doneSets, favorites: favorites,
        custom: customAdhkar, tasbih: tasbih, prayer: prayerCfg, alarms: alarms,
        reminders: reminders, prayerLog: prayerLog, prayerNotLog: prayerNotLog };
      var blob = new window.Blob([JSON.stringify(L.makeBackup(data), null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = window.URL.createObjectURL(blob);
      a.download = 'hisni-backup-' + todayKey() + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { window.URL.revokeObjectURL(a.href); }, 4000);
      toast('اتصدّرت النسخة الاحتياطية');
    });
    $('backup-import').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var reader2 = new window.FileReader();
      reader2.onload = function () {
        var data = null;
        try { data = L.parseBackup(JSON.parse(reader2.result)); } catch { data = null; }
        if (!data) { toast('الملف ده مش نسخة احتياطية من حِصْني'); return; }
        ['settings','progress','doneSets','favorites','custom','tasbih','prayer','alarms','reminders','prayerLog','prayerNotLog']
          .forEach(function (k) { if (data[k] !== undefined) save(k, data[k]); });
        toast('اترجعت النسخة، بنعيد تحميل التطبيق');
        setTimeout(function () { window.location.reload(); }, 900);
      };
      reader2.readAsText(f);
    });
    $('btn-chapters-back').innerHTML = ICONS.back;
    $('btn-chapters-back').addEventListener('click', function () { showView('home'); });
    renderReminders(); renderAlarms(); initAlarmForm();
    window.HisnNative.onNotificationTap(function (target) { routeDeepLink('hisni://' + target); });
    if (window.HisnNative.isNative) applyReminders();
    window.HisnNative.onDeepLink(routeDeepLink);
    applySettings();
    showView('home');
  }

  // واجهة صغيرة للاختبار والتصوير
  window.HisnApp = { openReader: openReader, showView: showView, tapDhikr: tapDhikr, routeDeepLink: routeDeepLink, version: VERSION };
  document.addEventListener('DOMContentLoaded', init);
})();
