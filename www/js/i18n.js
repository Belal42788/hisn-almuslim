/*
 * نصوص الواجهة كلها في مكان واحد، عشان إضافة لغة جديدة (إنجليزي مثلًا)
 * تبقى ترجمة هنا بس، من غير لمس باقي الكود.
 * نصوص الأذكار نفسها عربية دائمًا (من كتاب حصن المسلم) ولا تُترجم هنا.
 */
(function () {
  'use strict';
  var STRINGS = {
    ar: {
      dir: 'rtl', appName: 'حِصْني',
      nav_home: 'الرئيسية', nav_chapters: 'الأبواب', nav_search: 'البحث', nav_favorites: 'المفضلة',
      tile_chapters: 'أبواب حصن المسلم', tile_tasbih: 'السبحة', tile_prayer: 'مواقيت الصلاة',
      tile_qibla: 'القبلة', tile_favorites: 'المفضلة وأذكاري', tile_settings: 'الإعدادات',
      explainTitle: 'شرح مبسط', explainSoon: 'شرح هذا الباب يأتي في نسخة قادمة بإذن الله',
      explainNote: 'شرح مبسط مكتوب بأسلوبنا من معنى النص نفسه، ومصدر الذكر الشرعي مكتوب فوقه من الكتاب.',
      nav_prayer: 'الصلاة', nav_tasbih: 'السبحة', nav_settings: 'الإعدادات',
      chapters: 'أبواب حصن المسلم', searchTitle: 'البحث في الأذكار',
      favoritesTitle: 'المفضلة وأذكاري', prayerTitle: 'مواقيت الصلاة',
      tasbihTitle: 'السبحة', settingsTitle: 'الإعدادات', reminders: 'التنبيهات',
      qibla: 'اتجاه القبلة', language: 'لغة الواجهة'
    },
    en: {
      dir: 'ltr', appName: 'Hisni',
      nav_home: 'Home', nav_chapters: 'Chapters', nav_search: 'Search', nav_favorites: 'Favorites',
      tile_chapters: 'Hisn al-Muslim chapters', tile_tasbih: 'Tasbih', tile_prayer: 'Prayer times',
      tile_qibla: 'Qibla', tile_favorites: 'Favorites & my adhkar', tile_settings: 'Settings',
      explainTitle: 'Simple explanation', explainSoon: 'Explanation for this chapter is coming in a later version',
      explainNote: 'A simplified explanation written in our own words from the meaning of the text; the dhikr source from the book is shown above it.',
      nav_prayer: 'Prayer', nav_tasbih: 'Tasbih', nav_settings: 'Settings',
      chapters: 'Hisn al-Muslim chapters', searchTitle: 'Search adhkar',
      favoritesTitle: 'Favorites & my adhkar', prayerTitle: 'Prayer times',
      tasbihTitle: 'Tasbih', settingsTitle: 'Settings', reminders: 'Reminders',
      qibla: 'Qibla direction', language: 'Interface language'
    }
  };
  var current = 'ar';
  function setLanguage(lang) {
    if (!STRINGS[lang]) lang = 'ar';
    current = lang;
    document.documentElement.lang = lang;
    document.documentElement.dir = STRINGS[lang].dir;
    document.title = STRINGS[lang].appName;
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (STRINGS[lang][key]) el.textContent = STRINGS[lang][key];
    });
  }
  function t(key) {
    return (STRINGS[current] && STRINGS[current][key]) || STRINGS.ar[key] || key;
  }
  window.HisnI18n = { setLanguage: setLanguage, t: t, languages: Object.keys(STRINGS),
    get current() { return current; } };
})();
