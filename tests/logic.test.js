const { test } = require('node:test');
const assert = require('node:assert');
const L = require('../www/js/logic.js');
// البيانات كما تصل التطبيق فعلًا (ناتج tools/build-data.js)
const fs = require('fs');
const path = require('path');
const window = {};
eval(fs.readFileSync(path.join(__dirname, '../www/js/data.js'), 'utf8'));
const data = window.HISN_DATA;

test('البيانات: الكتاب كاملًا وكل ذكر له تكرار ومصدر', () => {
  assert.strictEqual(data.sets.length, 133);
  const total = data.sets.reduce((a, s) => a + s.items.length, 0);
  assert.strictEqual(total, 302);
  const keys = new Set(data.sets.map(s => s.key));
  assert.strictEqual(keys.size, 133, 'مفاتيح أبواب مكررة');
  for (const k of ['morning', 'evening', 'sleep', 'waking', 'after_prayer']) {
    assert.ok(keys.has(k), 'باب أساسي ناقص: ' + k);
  }
  for (const s of data.sets) {
    assert.ok(s.title_ar && s.key, 'باب بلا عنوان أو مفتاح');
    assert.ok(s.items.length > 0, 'باب فارغ: ' + s.key);
    for (const i of s.items) {
      assert.ok(i.arabic.length > 3, 'نص قصير');
      assert.ok(Number.isInteger(i.repeat) && i.repeat >= 1, 'تكرار غير صالح');
      assert.ok(i.source_ar, 'ذكر بلا مصدر');
    }
  }
});

test('أذكار الصباح والمساء كاملة بالنص المعروف', () => {
  const morning = data.sets.find(s => s.key === 'morning');
  const evening = data.sets.find(s => s.key === 'evening');
  assert.strictEqual(morning.items.length, 24);
  assert.strictEqual(evening.items.length, 22);
  assert.ok(morning.items.some(i => L.normalizeArabic(i.arabic).startsWith('اصبحنا واصبح الملك لله')));
  assert.ok(evening.items.some(i => L.normalizeArabic(i.arabic).startsWith('امسينا وامسي الملك لله')));
  assert.ok(morning.items.some(i => i.repeat === 100));
  // أبواب كانت ناقصة قبل اكتمال الكتاب
  assert.ok(data.sets.some(s => s.title_ar.includes('الاستخارة')));
  assert.ok(data.sets.some(s => s.title_ar.includes('عرفة')));
});

test('إزالة التشكيل والتطبيع', () => {
  assert.strictEqual(L.stripDiacritics('سُبْحَانَ اللَّهِ'), 'سبحان الله');
  assert.strictEqual(L.normalizeArabic('أَصْبَحْنَا'), 'اصبحنا');
  assert.strictEqual(L.normalizeArabic('الصلاة'), 'الصلاه');
});

test('البحث يتجاهل التشكيل والهمزات', () => {
  const sets = data.sets;
  const r1 = L.searchAdhkar(sets, 'سبحان الله وبحمده');
  assert.ok(r1.length >= 2, 'نتائج سبحان الله: ' + r1.length);
  const r2 = L.searchAdhkar(sets, 'استغفر الله');
  assert.ok(r2.length >= 1);
  const r3 = L.searchAdhkar(sets, 'كلام غير موجود ابدا xyz');
  assert.strictEqual(r3.length, 0);
  assert.deepStrictEqual(L.searchAdhkar(sets, '   '), []);
});

test('البحث بالحاجة يوصل لأبواب الكتاب', () => {
  const sets = data.sets;
  const anxiety = L.searchChapters(sets, 'قلق').map(s => s.key);
  assert.ok(anxiety.includes('ch-035'), 'قلق -> الهم والحزن: ' + anxiety);
  assert.ok(anxiety.includes('ch-036'), 'قلق -> الكرب: ' + anxiety);
  assert.ok(L.searchChapters(sets, 'سفر').some(s => s.key === 'ch-097'));
  assert.ok(L.searchChapters(sets, 'نوم').some(s => s.key === 'sleep'));
  assert.ok(L.searchChapters(sets, 'شفاء').some(s => s.key === 'ch-050'));
  const items = L.searchAdhkar(sets, 'قلق');
  assert.ok(items.length >= 2 && items.some(r => r.setKey === 'ch-035'));
  const all = L.searchAll(sets, 'سفر');
  assert.ok(all.chapters.length >= 1 && all.items.length >= 1);
  assert.strictEqual(L.searchChapters(sets, '').length, 133);
});

test('ورد الوقت بمواقيت الصلاة: المساء بعد العصر مش قبلها', () => {
  // القاهرة 31 ديسمبر: الفجر 5:18 والعصر 14:47
  const times = { fajr: 5.3, asr: 14 + 47 / 60 };
  assert.strictEqual(L.wirdForTime(5.5, times), 'morning');
  assert.strictEqual(L.wirdForTime(14 + 5 / 60, times), 'morning'); // 14:05 قبل العصر: صباح
  assert.strictEqual(L.wirdForTime(14 + 46 / 60, times), 'morning');
  assert.strictEqual(L.wirdForTime(14 + 47 / 60, times), 'evening'); // من العصر: مساء
  assert.strictEqual(L.wirdForTime(16, times), 'evening');
  assert.strictEqual(L.wirdForTime(23, times), 'evening');
  assert.strictEqual(L.wirdForTime(2, times), 'evening'); // قبل الفجر: مساء
  assert.strictEqual(L.wirdForTime(5.3, times), 'morning'); // من الفجر: صباح
});

test('المظهر التلقائي مع الورد واليدوي يغلب', () => {
  const times = { fajr: 5.3, asr: 14 + 47 / 60 };
  // تلقائي: فاتح صباحًا من الفجر للعصر، داكن مساءً من العصر للفجر
  assert.strictEqual(L.resolveTheme('auto', 5.3, times), 'light');
  assert.strictEqual(L.resolveTheme('auto', 14 + 46 / 60, times), 'light');
  assert.strictEqual(L.resolveTheme('auto', 14 + 47 / 60, times), 'dark');
  assert.strictEqual(L.resolveTheme('auto', 23, times), 'dark');
  assert.strictEqual(L.resolveTheme('auto', 2, times), 'dark');
  // يدوي يغلب مهما كان الوقت
  assert.strictEqual(L.resolveTheme('light', 23, times), 'light');
  assert.strictEqual(L.resolveTheme('dark', 10, times), 'dark');
  // قيمة غلط ترجع للتلقائي
  assert.strictEqual(L.resolveTheme('x', 10, times), 'light');
  assert.strictEqual(L.resolveTheme(undefined, 20, times), 'dark');
});

test('العدّاد: انتقال تلقائي وإتمام الباب', () => {
  const items = [{ repeat: 3 }, { repeat: 1 }, { repeat: 2 }];
  let s = { index: 0, count: 0 };
  let r = L.tapCounter(items, s); s = r.state;
  assert.deepStrictEqual(s, { index: 0, count: 1 }); assert.strictEqual(r.completedItem, false);
  r = L.tapCounter(items, s); s = r.state;
  r = L.tapCounter(items, s); s = r.state;
  assert.deepStrictEqual(s, { index: 1, count: 0 }); assert.strictEqual(r.completedItem, true);
  r = L.tapCounter(items, s); s = r.state;
  assert.deepStrictEqual(s, { index: 2, count: 0 });
  r = L.tapCounter(items, s); s = r.state;
  r = L.tapCounter(items, s); s = r.state;
  assert.strictEqual(r.finishedSet, true);
  assert.strictEqual(L.setProgress(items, s), 1);
  assert.strictEqual(L.setProgress(items, { index: 0, count: 0 }), 0);
  assert.ok(Math.abs(L.setProgress(items, { index: 1, count: 0 }) - 0.5) < 1e-9);
});

test('سلسلة المداومة', () => {
  const today = new Date(2026, 11, 30, 12);
  assert.strictEqual(L.computeStreak(['2026-12-30', '2026-12-29', '2026-12-28'], today), 3);
  assert.strictEqual(L.computeStreak(['2026-12-29', '2026-12-28'], today), 2); // اليوم لسه ما خلصش
  assert.strictEqual(L.computeStreak(['2026-12-27'], today), 0);
  assert.strictEqual(L.computeStreak([], today), 0);
});

test('السبحة: هدف ودورات وعد مفتوح', () => {
  let s = { count: 0, cycles: 0, target: 3, total: 0 };
  let r;
  for (let i = 0; i < 3; i++) { r = L.tapTasbih(s); s = r.state; }
  assert.strictEqual(r.reachedTarget, true);
  assert.deepStrictEqual(s, { count: 0, cycles: 1, target: 3, total: 3 });
  let open = { count: 0, cycles: 0, target: 0, total: 0 };
  for (let i = 0; i < 5; i++) { r = L.tapTasbih(open); open = r.state; }
  assert.strictEqual(open.count, 5);
  assert.strictEqual(r.reachedTarget, false);
});

test('جدول الصلاة على النبي مع ساعات الهدوء', () => {
  const s = L.salawatSchedule({ intervalMinutes: 60, quietStart: 23, quietEnd: 6 });
  assert.strictEqual(s.length, 17); // ٦ صباحًا حتى ١٠ مساءً
  assert.deepStrictEqual(s[0], { hour: 6, minute: 0 });
  assert.deepStrictEqual(s[s.length - 1], { hour: 22, minute: 0 });
  const half = L.salawatSchedule({ intervalMinutes: 30, quietStart: 0, quietEnd: 0 });
  assert.strictEqual(half.length, 48);
  assert.strictEqual(L.inQuietHours(2, 23, 6), true);
  assert.strictEqual(L.inQuietHours(12, 23, 6), false);
  assert.strictEqual(L.inQuietHours(13, 12, 14), true);
});

test('عبارات التذكير الدوري تتناوب حسب الاختيار', () => {
  assert.strictEqual(L.periodicPhrase(0, 'both').title, 'صلِّ على النبي');
  assert.strictEqual(L.periodicPhrase(1, 'both').body, 'سبحان الله وبحمده');
  assert.strictEqual(L.periodicPhrase(6, 'both').title, 'صلِّ على النبي');
  assert.strictEqual(L.periodicPhrase(3, 'salawat').title, 'صلِّ على النبي');
  assert.strictEqual(L.periodicPhrase(0, 'dhikr').title, 'اذكر الله');
  assert.notStrictEqual(L.periodicPhrase(0, 'dhikr').body, L.periodicPhrase(1, 'dhikr').body);
});

test('تحليل الوقت', () => {
  assert.deepStrictEqual(L.parseTime('05:30'), { hour: 5, minute: 30 });
  assert.strictEqual(L.parseTime('25:00'), null);
  assert.strictEqual(L.parseTime(''), null);
});

test('مواقيت الصلاة: القاهرة ٣٠ ديسمبر بالطريقة المصرية', () => {
  const t = L.prayerTimes(new Date(2026, 11, 30), 30.0444, 31.2357, 2);
  const mins = h => Math.round(h * 60);
  // قيم معروفة تقريبية لمواقيت القاهرة في هذا اليوم (±3 دقائق)
  assert.ok(Math.abs(mins(t.fajr) - (5 * 60 + 19)) <= 3, 'fajr ' + L.formatTime(t.fajr));
  assert.ok(Math.abs(mins(t.sunrise) - (6 * 60 + 51)) <= 3, 'sunrise ' + L.formatTime(t.sunrise));
  assert.ok(Math.abs(mins(t.dhuhr) - (11 * 60 + 57)) <= 3, 'dhuhr ' + L.formatTime(t.dhuhr));
  assert.ok(Math.abs(mins(t.asr) - (14 * 60 + 46)) <= 3, 'asr ' + L.formatTime(t.asr));
  assert.ok(Math.abs(mins(t.maghrib) - (17 * 60 + 4)) <= 3, 'maghrib ' + L.formatTime(t.maghrib));
  assert.ok(Math.abs(mins(t.isha) - (18 * 60 + 27)) <= 3, 'isha ' + L.formatTime(t.isha));
  assert.ok(t.fajr < t.sunrise && t.sunrise < t.dhuhr && t.dhuhr < t.asr && t.asr < t.maghrib && t.maghrib < t.isha);
});

test('الصلاة الجاية والعد التنازلي', () => {
  const today = L.prayerTimes(new Date(2026, 11, 30), 30.0444, 31.2357, 2);
  const tomorrow = L.prayerTimes(new Date(2026, 11, 31), 30.0444, 31.2357, 2);
  const noon = new Date(2026, 11, 30, 12, 30);
  assert.strictEqual(L.nextPrayer(noon, today, tomorrow).key, 'asr');
  const night = new Date(2026, 11, 30, 23, 0);
  const n = L.nextPrayer(night, today, tomorrow);
  assert.strictEqual(n.key, 'fajr');
  assert.strictEqual(n.tomorrow, true);
  assert.strictEqual(L.formatTime(5.3), '5:18 ص');
  assert.strictEqual(L.formatTime(17.08), '5:05 م');
});

test('اتجاه القبلة والمسافة من القاهرة', () => {
  const b = L.qiblaBearing(30.0444, 31.2357);
  assert.ok(b > 135 && b < 140, 'bearing ' + b); // القاهرة: حوالي 136 درجة (جنوب شرقي)
  const d = L.distanceKm(30.0444, 31.2357);
  assert.ok(d > 1250 && d < 1350, 'distance ' + d);
  assert.strictEqual(L.angleDiff(350, 10), 20);
  assert.strictEqual(L.angleDiff(136, 136), 0);
});

test('الهجري وأيام الصيام', () => {
  const h = L.hijriParts(new Date(2026, 11, 30));
  assert.deepStrictEqual(h, { month: 7, day: 21, year: 1448 });
  assert.strictEqual(L.HIJRI_MONTHS[h.month - 1], 'رجب');
  const days = L.fastingDays(new Date(2026, 11, 28), 14); // اثنين ٢٨ ديسمبر ٢٠٢٦
  assert.ok(days.some(d => d.types.includes('monday')));
  assert.ok(days.some(d => d.types.includes('thursday')));
  for (const d of days) {
    if (d.types.includes('white')) assert.ok(d.hijri.day >= 13 && d.hijri.day <= 15);
  }
});

/* شرح الأذكار v0.9 (بيانات فقط، الربط بالواجهة مع التصميم الجديد) */
const explain = require('../www/js/explain.js');
test('الشرح مقابل لترتيب البيانات والأبواب الأساسية كاملة', () => {
  for (const key of ['morning', 'evening', 'sleep', 'waking', 'after_prayer']) {
    assert.ok(explain.EXPLAIN[key], key);
  }
  let explained = 0;
  for (const [key, arr] of Object.entries(explain.EXPLAIN)) {
    const set = data.sets.find(s => s.key === key);
    assert.ok(set, 'باب غير موجود: ' + key);
    assert.equal(arr.length, set.items.length, key);
    arr.forEach((text, i) => {
      assert.ok(text && text.length > 40, key + ' ' + i);
      explained++;
    });
  }
  assert.deepEqual(explain.coverage(data.sets), { explained, total: 302 });
  assert.ok(explained >= 73);
});

test('iqama minutes: per-prayer override and off switch', () => {
  const cfg = { iqamaOn: true, iqamaMinutes: 15, iqamaPer: { fajr: 20 } };
  assert.equal(L.iqamaMinutesFor(cfg, 'fajr'), 20);
  assert.equal(L.iqamaMinutesFor(cfg, 'dhuhr'), 15);
  assert.equal(L.iqamaMinutesFor({ iqamaOn: false, iqamaMinutes: 15 }, 'fajr'), 0);
});

test('alarm schedule: daily, specific days, once', () => {
  const now = new Date(2026, 11, 31, 8, 0);
  assert.deepEqual(L.alarmSchedule({ on: true, time: '06:30', repeat: 'daily' }, now),
    [{ hour: 6, minute: 30 }]);
  assert.deepEqual(L.alarmSchedule({ on: true, time: '06:30', repeat: 'days', days: [1, 4] }, now),
    [{ hour: 6, minute: 30, weekday: 2 }, { hour: 6, minute: 30, weekday: 5 }]);
  const once = L.alarmSchedule({ on: true, time: '07:00', repeat: 'once', date: '2027-01-02' }, now);
  assert.equal(once.length, 1);
  assert.equal(once[0].at.getDate(), 2);
  assert.deepEqual(L.alarmSchedule({ on: false, time: '06:30', repeat: 'daily' }, now), []);
  assert.deepEqual(L.alarmSchedule({ on: true, time: '07:00', repeat: 'once', date: '2026-12-01' }, now), []);
});

test('hadith of day, prayer streak, backup roundtrip', () => {
  assert.equal(L.dailyIndex(302, new Date(2026, 11, 31, 8)), L.dailyIndex(302, new Date(2026, 11, 31, 23)));
  assert.notEqual(L.dailyIndex(302, new Date(2026, 11, 31)), L.dailyIndex(302, new Date(2027, 0, 1)));
  const all = ['fajr','dhuhr','asr','maghrib','isha'];
  const log = { '2026-12-30': all, '2026-12-31': all.slice(0, 4) };
  assert.equal(L.prayerStreak(log, new Date(2026, 11, 31)), 1);
  log['2026-12-31'] = all;
  assert.equal(L.prayerStreak(log, new Date(2026, 11, 31)), 2);
  const b = L.makeBackup({ settings: { dark: true } }, new Date(2026, 11, 31));
  assert.deepEqual(L.parseBackup(b), { settings: { dark: true } });
  assert.equal(L.parseBackup({ app: 'x', data: {} }), null);
});

test('prayer track state: done, due, missed, upcoming', () => {
  const times = { fajr: 5.3, dhuhr: 11.97, asr: 14.78, maghrib: 17.08, isha: 18.47 };
  const at = (h, m) => new Date(2026, 11, 31, h, m);
  assert.equal(L.prayerTrackState('dhuhr', at(10, 0), times, []), 'upcoming');
  assert.equal(L.prayerTrackState('dhuhr', at(12, 30), times, []), 'due');
  assert.equal(L.prayerTrackState('dhuhr', at(15, 0), times, []), 'missed');
  assert.equal(L.prayerTrackState('dhuhr', at(15, 0), times, ['dhuhr']), 'done');
  assert.equal(L.prayerTrackState('isha', at(23, 0), times, []), 'due');
  assert.equal(L.prayerTrackState('fajr', at(12, 0), times, []), 'missed');
});

test('missed prayer reminder: on by default period, off, invalid period falls back', () => {
  const at = new Date(2026, 11, 31, 11, 58);
  assert.equal(L.missedPrayerReminderAt(at, { missedOn: true, missedMinutes: 30 }).getTime(), at.getTime() + 30 * 60000);
  assert.equal(L.missedPrayerReminderAt(at, { missedOn: true, missedMinutes: 15 }).getMinutes(), 13);
  assert.equal(L.missedPrayerReminderAt(at, { missedOn: false, missedMinutes: 30 }), null);
  assert.equal(L.missedPrayerReminderAt(at, null), null);
  assert.equal(L.missedPrayerReminderAt(at, { missedOn: true, missedMinutes: 99 }).getTime(), at.getTime() + 30 * 60000);
});
