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

  function searchAdhkar(sets, query, limit) {
    var q = normalizeArabic(query);
    if (!q) return [];
    var words = q.split(' ');
    var out = [];
    sets.forEach(function (set) {
      var titleHit = normalizeArabic(set.title_ar).indexOf(q) !== -1;
      set.items.forEach(function (item, index) {
        var hay = normalizeArabic(item.arabic + ' ' + (item.source_ar || ''));
        var ok = words.every(function (w) { return hay.indexOf(w) !== -1; });
        if (ok || titleHit) out.push({ setKey: set.key, setTitle: set.title_ar, index: index, item: item });
      });
    });
    return out.slice(0, limit || 60);
  }

  // ورد الوقت: الصباح من ٤ فجرًا حتى ٢ ظهرًا، وبعده المساء
  function wirdForHour(hour) {
    return hour >= 4 && hour < 14 ? 'morning' : 'evening';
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

  return {
    stripDiacritics: stripDiacritics,
    normalizeArabic: normalizeArabic,
    searchAdhkar: searchAdhkar,
    wirdForHour: wirdForHour,
    tapCounter: tapCounter,
    setProgress: setProgress,
    dayKey: dayKey,
    computeStreak: computeStreak,
    tapTasbih: tapTasbih,
    inQuietHours: inQuietHours,
    salawatSchedule: salawatSchedule,
    parseTime: parseTime
  };
});
