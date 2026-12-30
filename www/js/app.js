(function () {
  'use strict';
  var L = window.HisnLogic;
  var SETS = window.HISN_DATA.sets;
  var VERSION = '0.2.0';

  /* ---------- تخزين محلي ---------- */
  function load(key, fallback) {
    try { var v = localStorage.getItem('hisn.' + key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem('hisn.' + key, JSON.stringify(value)); } catch (e) {}
  }

  var settings = Object.assign({ dark: false, fontSize: 32, vibrate: true, diacritics: true }, load('settings', {}));
  // تقدم كل باب: { [setKey]: {index, count, day} } — يُصفَّر لو من يوم فات
  var progress = load('progress', {});
  var doneSets = load('doneSets', {}); // { 'YYYY-MM-DD': [setKey,...] }
  var favorites = load('favorites', []); // [{setKey, index}]
  var customAdhkar = load('custom', []); // [{id, title, text, repeat}]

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
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.6-4.6"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9Z"/></svg>',
    starFill: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9Z"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="5.5" r="2.6"/><circle cx="18" cy="18.5" r="2.6"/><path d="m8.3 10.8 7.4-4M8.3 13.2l7.4 4"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M7 4.5v15l13-7.5Z"/></svg>',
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
    { id: 'search', label: 'البحث', icon: 'search' },
    { id: 'favorites', label: 'المفضلة', icon: 'star' },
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
    ['home', 'reader', 'search', 'favorites', 'settings'].forEach(function (v) {
      var el = $('view-' + v);
      if (el) el.classList.toggle('hidden', v !== id);
    });
    $('bottom-nav').classList.toggle('hidden', id === 'reader');
    renderNav();
    window.scrollTo(0, 0);
    if (id === 'home') renderHome();
    if (id === 'favorites') renderFavorites();
  }

  /* ---------- الرئيسية ---------- */
  function setByKey(key) { return SETS.find(function (s) { return s.key === key; }); }

  function renderHome() {
    var now = new Date();
    try {
      $('hero-date').innerHTML = '<bdi>' + new Intl.DateTimeFormat('ar-EG-u-ca-islamic-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now) + '</bdi>  •  <bdi>' + new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }).format(now) + '</bdi>';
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
  function displayText(text) {
    return settings.diacritics ? text : L.stripDiacritics(text);
  }

  /* ---------- البحث ---------- */
  function renderSearch(query) {
    var box = $('search-results');
    if (!query.trim()) {
      box.innerHTML = '<div class="empty"><span class="big">ابحث في ' + SETS.reduce(function(a,s){return a+s.items.length;},0) + ' ذكرًا</span>جرّب: استغفر الله، أو دعاء السفر، أو الهم والحزن</div>';
      return;
    }
    var results = L.searchAdhkar(SETS, query);
    box.innerHTML = results.length ? results.map(function (r, i) {
      return '<button class="result" data-r="' + i + '"><span class="result-set">' + esc(r.setTitle) + '</span>' +
        '<span class="result-text" style="display:block">' + esc(displayText(r.item.arabic)) + '</span></button>';
    }).join('') : '<div class="empty"><span class="big">لا نتائج</span>جرّب كلمة أقصر أو من غير همزات</div>';
    Array.prototype.forEach.call(box.querySelectorAll('[data-r]'), function (btn) {
      btn.addEventListener('click', function () {
        var r = results[+btn.dataset.r];
        openReader(r.setKey, r.index);
      });
    });
  }

  /* ---------- شاشة الذكر ---------- */
  var reader = null; // {set, state}
  function openReader(setKey, startIndex) {
    var set = setKey === '__favorites' ? favoritesSet() : setKey === '__custom' ? customSet() : setByKey(setKey);
    if (!set || !set.items.length) return;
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
    $('dhikr-source').textContent = item.source_ar || '';
    $('dhikr-source').style.display = item.source_ar ? '' : 'none';
    $('counter-num').textContent = arNum(state.count);
    $('counter-of').textContent = item.repeat === 1 ? 'مرة واحدة' : 'من ' + arNum(item.repeat) + ' مرات';
    $('btn-prev').disabled = state.index === 0;
    $('btn-next').disabled = state.index >= set.items.length - 1;
  }

  function renderReaderActions(item) {
    var refSet = item.refSet || (reader.set.key.indexOf('__') === 0 ? null : reader.set.key);
    var refIndex = typeof item.refIndex === 'number' ? item.refIndex : reader.state.index;
    var fav = refSet && isFavorite(refSet, refIndex);
    $('reader-actions').innerHTML =
      (refSet ? '<button class="icon-btn fav-btn' + (fav ? ' active' : '') + '" id="act-fav" aria-label="المفضلة">' + (fav ? ICONS.starFill : ICONS.star) + '</button>' : '') +
      '<button class="icon-btn" id="act-copy" aria-label="نسخ">' + ICONS.copy + '</button>' +
      '<button class="icon-btn" id="act-share" aria-label="مشاركة">' + ICONS.share + '</button>';
    if (refSet) $('act-fav').addEventListener('click', function () { toggleFavorite(refSet, refIndex); renderReader(); });
    $('act-copy').addEventListener('click', function () {
      window.HisnNative.copyText(item.arabic).then(function () { toast('نُسخ الذكر'); }, function () { toast('تعذّر النسخ'); });
    });
    $('act-share').addEventListener('click', function () {
      var text = item.arabic + (item.source_ar ? '\n\n' + item.source_ar : '') + '\n\nمن حصن المسلم';
      window.HisnNative.shareText(reader.set.title_ar, text).catch(function () {
        window.HisnNative.copyText(text).then(function () { toast('المشاركة غير متاحة هنا، نُسخ النص بدلًا منها'); });
      });
    });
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
    $('set-diacritics').classList.toggle('on', settings.diacritics);
    $('set-diacritics').setAttribute('aria-checked', settings.diacritics);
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
    $('set-diacritics').addEventListener('click', function () { updateSettings({ diacritics: !settings.diacritics }); });
    $('search-icon').innerHTML = ICONS.search;
    $('search-input').addEventListener('input', function (e) { renderSearch(e.target.value); });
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
