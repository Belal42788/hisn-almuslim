/* منطق نقي قابل للاختبار في Node والمتصفح معًا */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HisnLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // إزالة التشكيل وعلامات الضبط العربية
  function stripDiacritics(text) {
    return String(text || '')
      .replace(/[ً-ٰٟۖ-ۭ]/g, '')
      .replace(/ـ/g, '');
  }

  // تطبيع عربي للبحث: همزات، تاء مربوطة، ألف مقصورة، أرقام عربية
  function normalizeArabic(text) {
    return stripDiacritics(text)
      .replace(/[إأآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  /* بحث بالحاجة/الموضوع: كلمات بلال اليومية تتوصل لأبواب الكتاب
     (قلق -> الهم والحزن والكرب، سفر -> السفر والركوب...). */
  var TOPICS = {
    'قلق': ['هم', 'حزن', 'كرب'], 'توتر': ['هم', 'حزن', 'كرب'], 'ضيق': ['هم', 'كرب'],
    'هم': ['هم', 'حزن', 'كرب'], 'حزن': ['حزن', 'هم'], 'كرب': ['كرب', 'هم'],
    'سفر': ['سفر', 'ركوب', 'مسافر'], 'مسافر': ['سفر', 'مسافر', 'ركوب'], 'طريق': ['سفر', 'ركوب'],
    'نوم': ['نوم', 'تقلب', 'فزع'], 'ارق': ['نوم', 'تقلب'], 'فزع': ['فزع', 'نوم'],
    'مرض': ['مريض', 'وجع', 'يعوذ'], 'شفاء': ['مريض', 'وجع', 'يعوذ'], 'وجع': ['وجع', 'مريض'],
    'الم': ['وجع', 'مريض'], 'رزق': ['دين', 'قضاء'], 'دين': ['دين', 'قضاء'],
    'فلوس': ['دين', 'قضاء'], 'مال': ['دين', 'قضاء'],
    'خوف': ['خاف', 'خوف', 'فزع'], 'خايف': ['خاف', 'خوف'],
    'غضب': ['غضب'], 'عصبي': ['غضب'],
    'وسوسه': ['وسوسه', 'شيطان'], 'شيطان': ['شيطان', 'وساوس'],
    'مطر': ['مطر', 'استسقاء'], 'رعد': ['رعد'], 'ريح': ['ريح'],
    'استغفار': ['استغفار', 'توبه'], 'توبه': ['توبه', 'استغفار'], 'ذنب': ['اذنب', 'استغفار'],
    'حفظ': ['يعوذ', 'عين', 'شيطان'], 'حمايه': ['يعوذ', 'عين'], 'عين': ['عين', 'يعوذ'],
    'زواج': ['متزوج', 'زوجه'], 'اكل': ['طعام'], 'طعام': ['طعام'],
    'مسجد': ['مسجد'], 'وضوء': ['وضوء'], 'بيت': ['منزل'], 'منزل': ['منزل'],
    'موت': ['ميت', 'قبر'], 'ميت': ['ميت'], 'استخاره': ['استخاره'], 'قرار': ['استخاره'],
    'صباح': ['صباح'], 'مساء': ['مساء'], 'استيقاظ': ['استيقاظ'], 'صلاه': ['صلاه', 'سلام']
  };
  function topicTerms(query) {
    var q = normalizeArabic(query), terms = [];
    Object.keys(TOPICS).forEach(function (k) {
      if (q.indexOf(normalizeArabic(k)) !== -1) {
        TOPICS[k].forEach(function (t) { if (terms.indexOf(t) === -1) terms.push(t); });
      }
    });
    return terms;
  }
  function chapterScore(set, q, words, terms) {
    var title = normalizeArabic(set.title_ar), score = 0;
    if (title.indexOf(q) !== -1) score += 50;
    words.forEach(function (w) { if (title.indexOf(w) !== -1) score += 12; });
    terms.forEach(function (t, i) { if (title.indexOf(normalizeArabic(t)) !== -1) score += i === 0 ? 20 : 12; });
    if (score > 0) score += Math.min(set.items.length, 15) / 3 + Math.max(0, 30 - title.length) / 3;
    if (score > 0 && ['morning', 'evening', 'sleep', 'waking', 'after_prayer'].indexOf(set.key) !== -1) score += 8;
    return score;
  }
  function searchChapters(sets, query) {
    var q = normalizeArabic(query);
    if (!q) return sets.slice();
    var words = q.split(' '), terms = topicTerms(query);
    return sets.map(function (set) { return { set: set, score: chapterScore(set, q, words, terms) }; })
      .filter(function (r) { return r.score > 0; })
      .sort(function (a, b) { return b.score - a.score; })
      .map(function (r) { return r.set; });
  }
  function searchAdhkar(sets, query, limit, explainMap) {
    var q = normalizeArabic(query);
    if (!q) return [];
    var words = q.split(' '), terms = topicTerms(query), out = [];
    sets.forEach(function (set) {
      var cScore = chapterScore(set, q, words, terms);
      set.items.forEach(function (item, index) {
        var explain = explainMap && explainMap[set.key] ? explainMap[set.key][index] || '' : '';
        var hay = normalizeArabic(item.arabic + ' ' + (item.source_ar || ''));
        var exHay = normalizeArabic(explain);
        var textOk = words.every(function (w) { return hay.indexOf(w) !== -1; });
        var exOk = words.every(function (w) { return exHay.indexOf(w) !== -1; });
        var score = cScore;
        if (hay.indexOf(q) !== -1) score += 40;
        if (textOk) score += 25;
        if (exOk) score += 15;
        terms.forEach(function (t) {
          var nt = normalizeArabic(t);
          if (hay.indexOf(nt) !== -1) score += 6;
          if (exHay.indexOf(nt) !== -1) score += 4;
        });
        if (textOk || exOk || cScore >= 20) {
          out.push({ setKey: set.key, setTitle: set.title_ar, index: index, item: item, score: score });
        }
      });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out.slice(0, limit || 60);
  }
  function searchAll(sets, query, explainMap) {
    return {
      chapters: searchChapters(sets, query),
      items: searchAdhkar(sets, query, 60, explainMap)
    };
  }

  // ورد الوقت بمواقيت الصلاة: الصباح من الفجر حتى العصر، والمساء من العصر حتى الفجر
  // nowHours: الوقت الحالي بالساعات العشرية، times: مواقيت اليوم (fajr/asr بالساعات العشرية)
  function wirdForTime(nowHours, times) {
    if (!times || typeof times.fajr !== 'number' || typeof times.asr !== 'number') {
      return nowHours >= 4 && nowHours < 15 ? 'morning' : 'evening';
    }
    return nowHours >= times.fajr && nowHours < times.asr ? 'morning' : 'evening';
  }

  // المظهر: اليدوي (فاتح/داكن) يغلب دائمًا، والتلقائي يتبع الورد:
  // فاتح مع أذكار الصباح (الفجر للعصر) وداكن مع أذكار المساء (العصر للفجر)
  function resolveTheme(mode, nowHours, times) {
    if (mode === 'light' || mode === 'dark') return mode;
    return wirdForTime(nowHours, times) === 'morning' ? 'light' : 'dark';
  }

  /*
   * عدّاد ذكر واحد داخل باب.
   * state: { index, count } حيث count = كم مرة قيل الذكر الحالي.
   * tap() يرجع { state, completedItem, finishedSet }
   */
  function tapCounter(items, state) {
    var item = items[state.index];
    if (!item) return { state: state, completedItem: false, finishedSet: true };
    var count = state.count + 1;
    if (count < item.repeat) {
      return { state: { index: state.index, count: count }, completedItem: false, finishedSet: false };
    }
    var next = state.index + 1;
    if (next >= items.length) {
      return { state: { index: items.length, count: 0 }, completedItem: true, finishedSet: true };
    }
    return { state: { index: next, count: 0 }, completedItem: true, finishedSet: false };
  }

  function setProgress(items, state) {
    if (!items.length) return 1;
    var done = 0;
    for (var i = 0; i < Math.min(state.index, items.length); i++) done += items[i].repeat;
    if (state.index < items.length) done += Math.min(state.count, items[state.index].repeat);
    var total = items.reduce(function (a, it) { return a + it.repeat; }, 0);
    return total ? done / total : 1;
  }

  // سلسلة المداومة: أيام متتالية منتهية اليوم أو أمس
  function dayKey(date) {
    var d = new Date(date);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function computeStreak(doneDays, today) {
    var set = {};
    (doneDays || []).forEach(function (d) { set[d] = true; });
    var cursor = new Date(today || new Date());
    cursor.setHours(12, 0, 0, 0);
    if (!set[dayKey(cursor)]) cursor.setDate(cursor.getDate() - 1);
    var streak = 0;
    while (set[dayKey(cursor)]) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  // سبحة: هدف 0 = مفتوح
  function tapTasbih(state) {
    var count = state.count + 1;
    var cycles = state.cycles || 0;
    var reached = false;
    if (state.target > 0 && count >= state.target) {
      reached = true;
      cycles++;
      count = 0;
    }
    return { state: { count: count, cycles: cycles, target: state.target, total: (state.total || 0) + 1 }, reachedTarget: reached };
  }

  /*
   * بناء جدول تنبيهات الصلاة على النبي: كل intervalMinutes من startHour إلى endHour
   * مع استبعاد ساعات الهدوء (quietStart..quietEnd وقد تعبر منتصف الليل).
   * يرجع قائمة {hour, minute} لليوم الواحد.
   */
  function inQuietHours(hour, quietStart, quietEnd) {
    if (quietStart === quietEnd) return false;
    if (quietStart < quietEnd) return hour >= quietStart && hour < quietEnd;
    return hour >= quietStart || hour < quietEnd; // تعبر منتصف الليل
  }

  // عبارات التذكير الدوري بالذكر، تتناوب كل مرة
  var PERIODIC_PHRASES = [
    { title: 'صلِّ على النبي', body: 'اللهم صلِّ وسلم على نبينا محمد' },
    { title: 'اذكر الله', body: 'سبحان الله وبحمده' },
    { title: 'اذكر الله', body: 'لا إله إلا الله' },
    { title: 'اذكر الله', body: 'الحمد لله' },
    { title: 'اذكر الله', body: 'الله أكبر' },
    { title: 'اذكر الله', body: 'أستغفر الله' }
  ];
  function periodicPhrase(index, mode) {
    if (mode === 'salawat') return PERIODIC_PHRASES[0];
    if (mode === 'dhikr') return PERIODIC_PHRASES[1 + (Math.abs(index) % (PERIODIC_PHRASES.length - 1))];
    return PERIODIC_PHRASES[Math.abs(index) % PERIODIC_PHRASES.length]; // both: تناوب
  }

  function salawatSchedule(opts) {
    var interval = Math.max(5, opts.intervalMinutes || 60);
    var out = [];
    for (var m = 0; m < 24 * 60; m += interval) {
      var hour = Math.floor(m / 60);
      if (inQuietHours(hour, opts.quietStart, opts.quietEnd)) continue;
      out.push({ hour: hour, minute: m % 60 });
    }
    return out;
  }

  // تحويل "HH:MM" إلى {hour, minute} أو null
  function parseTime(str) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(str || ''));
    if (!m) return null;
    var hour = +m[1], minute = +m[2];
    if (hour > 23 || minute > 59) return null;
    return { hour: hour, minute: minute };
  }

  /*
   * مواقيت الصلاة محسوبة على الجهاز (خوارزمية فلكية قياسية، USNO).
   * method: {fajr: زاوية الفجر, isha: زاوية العشاء, asrFactor: 1 شافعي/مالكي/حنبلي، 2 حنفي}
   * الافتراضي طريقة الهيئة المصرية العامة للمساحة: فجر 19.5 وعشاء 17.5.
   * يرجع {fajr, sunrise, dhuhr, asr, maghrib, isha} بساعات عشرية بالتوقيت المحلي.
   */
  var D2R = Math.PI / 180;
  function fixAngle(a) { a = a % 360; return a < 0 ? a + 360 : a; }
  function fixHour(a) { a = a % 24; return a < 0 ? a + 24 : a; }
  function julianDay(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }
  function sunPosition(jd) {
    var D = jd - 2451545.0;
    var g = fixAngle(357.529 + 0.98560028 * D) * D2R;
    var q = fixAngle(280.459 + 0.98564736 * D);
    var L = fixAngle(q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * D2R;
    var e = (23.439 - 0.00000036 * D) * D2R;
    var RA = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / D2R / 15;
    var decl = Math.asin(Math.sin(e) * Math.sin(L)) / D2R;
    var eqT = q / 15 - fixHour(RA);
    return { declination: decl, equation: eqT };
  }
  function prayerTimes(date, lat, lng, tzOffsetHours, method) {
    method = method || {};
    var fajrAngle = method.fajr !== null && method.fajr !== undefined ? method.fajr : 19.5;
    var ishaAngle = method.isha !== null && method.isha !== undefined ? method.isha : 17.5;
    var asrFactor = method.asrFactor || 1;
    var jd = julianDay(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / 360;
    function midDay(t) {
      var eqt = sunPosition(jd + t).equation;
      return fixHour(12 - eqt);
    }
    function angleTime(angle, t, direction) {
      var decl = sunPosition(jd + t).declination * D2R;
      var noon = midDay(t);
      var cosH = (-Math.sin(angle * D2R) - Math.sin(decl) * Math.sin(lat * D2R)) /
                 (Math.cos(decl) * Math.cos(lat * D2R));
      cosH = Math.max(-1, Math.min(1, cosH));
      var H = Math.acos(cosH) / D2R / 15;
      return noon + (direction === 'ccw' ? -H : H);
    }
    function asrTime(t) {
      var decl = sunPosition(jd + t).declination;
      var angle = -Math.atan(1 / (asrFactor + Math.tan(Math.abs(lat - decl) * D2R))) / D2R;
      return angleTime(angle, t, 'cw');
    }
    var adjust = tzOffsetHours - lng / 15;
    var times = {
      fajr: angleTime(fajrAngle, 5 / 24, 'ccw'),
      sunrise: angleTime(0.833, 6 / 24, 'ccw'),
      dhuhr: midDay(12 / 24),
      asr: asrTime(13 / 24),
      maghrib: angleTime(0.833, 18 / 24, 'cw'),
      isha: angleTime(ishaAngle, 18 / 24, 'cw')
    };
    Object.keys(times).forEach(function (k) { times[k] = fixHour(times[k] + adjust); });
    return times;
  }
  // الصلاة الجاية من قائمة اليوم وبكرة: يرجع {key, at:Date, tomorrow}
  function nextPrayer(now, todayTimes, tomorrowTimes) {
    var order = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
    for (var i = 0; i < order.length; i++) {
      var at = new Date(now); at.setHours(0, 0, 0, 0);
      at.setMinutes(Math.round(todayTimes[order[i]] * 60));
      if (at > now) return { key: order[i], at: at, tomorrow: false };
    }
    var fajr = new Date(now); fajr.setDate(fajr.getDate() + 1); fajr.setHours(0, 0, 0, 0);
    fajr.setMinutes(Math.round(tomorrowTimes.fajr * 60));
    return { key: 'fajr', at: fajr, tomorrow: true };
  }
  function formatTime(hoursFloat) {
    var total = Math.round(hoursFloat * 60) % (24 * 60);
    var h = Math.floor(total / 60), m = total % 60;
    var suffix = h < 12 ? 'ص' : 'م';
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return h12 + ':' + String(m).padStart(2, '0') + ' ' + suffix;
  }

  // اتجاه القبلة والمسافة للكعبة (21.4225, 39.8262)
  var KAABA = { lat: 21.4225, lng: 39.8262 };
  function qiblaBearing(lat, lng) {
    var dLng = (KAABA.lng - lng) * D2R;
    var y = Math.sin(dLng);
    var x = Math.cos(lat * D2R) * Math.tan(KAABA.lat * D2R) - Math.sin(lat * D2R) * Math.cos(dLng);
    return fixAngle(Math.atan2(y, x) / D2R);
  }
  function distanceKm(lat, lng) {
    var R = 6371;
    var dLat = (KAABA.lat - lat) * D2R, dLng = (KAABA.lng - lng) * D2R;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat * D2R) * Math.cos(KAABA.lat * D2R) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  // أصغر فرق زاوي بين اتجاهين
  function angleDiff(a, b) {
    var d = Math.abs(fixAngle(a) - fixAngle(b)) % 360;
    return d > 180 ? 360 - d : d;
  }

  // التاريخ الهجري من تقويم النظام (أم القرى الحسابي في المتصفح والأندرويد)
  function hijriParts(date) {
    var parts = new Intl.DateTimeFormat('en-u-ca-islamic', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(date);
    var out = {};
    parts.forEach(function (p) { if (p.type !== 'literal' && p.type !== 'era') out[p.type] = parseInt(p.value, 10); });
    return out; // {day, month, year}
  }
  var HIJRI_MONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
    'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
  // أيام الصيام المستحبة في مدى: اثنين وخميس وأيام بيض (13 و14 و15 هجري)
  function fastingDays(start, days) {
    var out = [];
    for (var i = 0; i < days; i++) {
      var d = new Date(start); d.setDate(d.getDate() + i); d.setHours(12, 0, 0, 0);
      var types = [];
      if (d.getDay() === 1) types.push('monday');
      if (d.getDay() === 4) types.push('thursday');
      var h = hijriParts(d);
      if (h.day >= 13 && h.day <= 15) types.push('white');
      if (types.length) out.push({ date: d, types: types, hijri: h });
    }
    return out;
  }

  // دقائق الإقامة لصلاة: قيمة خاصة بالصلاة لو موجودة، وإلا العامة
  function iqamaMinutesFor(cfg, key) {
    if (!cfg || !cfg.iqamaOn) return 0;
    var per = cfg.iqamaPer && cfg.iqamaPer[key];
    return per > 0 ? per : (cfg.iqamaMinutes || 0);
  }

  /*
   * مواعيد منبه عام: {time:'HH:MM', repeat:'daily'|'days'|'once', days:[0..6], date:'YYYY-MM-DD'}
   * يرجع [{hour,minute,weekday?}] للمتكرر (weekday بأسلوب Capacitor: 1=الأحد)
   * أو [{at:Date}] للمرة الواحدة لو لسه جاية.
   */
  function alarmSchedule(alarm, now) {
    var t = parseTime(alarm && alarm.time);
    if (!t || !alarm.on) return [];
    if (alarm.repeat === 'once') {
      var at = alarm.date ? new Date(alarm.date + 'T00:00:00') : new Date(now);
      at.setHours(t.hour, t.minute, 0, 0);
      if (!alarm.date && at <= now) at.setDate(at.getDate() + 1);
      return at > now ? [{ at: at }] : [];
    }
    if (alarm.repeat === 'days' && alarm.days && alarm.days.length) {
      return alarm.days.map(function (d) {
        return { hour: t.hour, minute: t.minute, weekday: d + 1 };
      });
    }
    return [{ hour: t.hour, minute: t.minute }];
  }

  // حديث اليوم: اختيار ثابت لكل يوم من كل أذكار الكتاب
  function dailyIndex(total, date) {
    if (!total) return 0;
    var d = new Date(date || new Date()); d.setHours(12, 0, 0, 0);
    var days = Math.floor(d.getTime() / 86400000);
    return ((days % total) + total) % total;
  }
  // سلسلة الصلوات الخمس: أيام اكتملت فيها الخمس
  function prayerStreak(log, today) {
    var full = Object.keys(log || {}).filter(function (d) {
      return ['fajr','dhuhr','asr','maghrib','isha'].every(function (k) { return (log[d] || []).indexOf(k) !== -1; });
    });
    return computeStreak(full, today);
  }
  // حالة صلاة اليوم: done صلّاها، due وقتها دخل ولسه ما علّمش،
  // missed اللي بعدها دخلت وهو ما علّمش، upcoming لسه ما جتش
  function prayerTrackState(key, now, times, doneList) {
    if ((doneList || []).indexOf(key) !== -1) return 'done';
    var order = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    var i = order.indexOf(key);
    function at(k) { var d = new Date(now); d.setHours(0, 0, 0, 0); d.setMinutes(Math.round(times[k] * 60)); return d; }
    if (now < at(key)) return 'upcoming';
    if (i < order.length - 1 && now >= at(order[i + 1])) return 'missed';
    return 'due';
  }
  // تنبيه «لسه ما صليتش؟»: بعد دخول وقت الصلاة بفترة يختارها المستخدم،
  // ويرجع null لو التذكير مقفول أو الفترة مش صالحة
  function missedPrayerReminderAt(prayerAt, cfg) {
    if (!cfg || !cfg.missedOn) return null;
    var m = +cfg.missedMinutes;
    if ([15, 30, 45, 60].indexOf(m) === -1) m = 30;
    return new Date(new Date(prayerAt).getTime() + m * 60000);
  }
  function makeBackup(data, now) {
    return { app: 'hisni', version: 1, exportedAt: (now || new Date()).toISOString(), data: data || {} };
  }
  var BACKUP_KEYS = ['settings','progress','doneSets','favorites','custom','tasbih','prayer','alarms','reminders','prayerLog','prayerNotLog'];
  function parseBackup(obj) {
    if (!obj || obj.app !== 'hisni' || !obj.data || typeof obj.data !== 'object' || Array.isArray(obj.data)) return null;
    var out = {};
    BACKUP_KEYS.forEach(function (k) {
      var v = obj.data[k];
      if (v !== undefined && v !== null && typeof v === 'object') out[k] = v;
    });
    return Object.keys(out).length ? out : null;
  }

  return {
    dailyIndex: dailyIndex,
    prayerStreak: prayerStreak,
    prayerTrackState: prayerTrackState,
    missedPrayerReminderAt: missedPrayerReminderAt,
    makeBackup: makeBackup,
    parseBackup: parseBackup,
    iqamaMinutesFor: iqamaMinutesFor,
    alarmSchedule: alarmSchedule,
    hijriParts: hijriParts,
    HIJRI_MONTHS: HIJRI_MONTHS,
    fastingDays: fastingDays,
    qiblaBearing: qiblaBearing,
    distanceKm: distanceKm,
    angleDiff: angleDiff,
    prayerTimes: prayerTimes,
    nextPrayer: nextPrayer,
    formatTime: formatTime,
    stripDiacritics: stripDiacritics,
    normalizeArabic: normalizeArabic,
    searchAdhkar: searchAdhkar,
    searchChapters: searchChapters,
    searchAll: searchAll,
    wirdForTime: wirdForTime,
    resolveTheme: resolveTheme,
    tapCounter: tapCounter,
    setProgress: setProgress,
    dayKey: dayKey,
    computeStreak: computeStreak,
    tapTasbih: tapTasbih,
    inQuietHours: inQuietHours,
    salawatSchedule: salawatSchedule,
    periodicPhrase: periodicPhrase,
    PERIODIC_PHRASES: PERIODIC_PHRASES,
    parseTime: parseTime
  };
});
