/*
 * نصوص الواجهة كلها في مكان واحد، عشان إضافة لغة جديدة (إنجليزي مثلًا)
 * تبقى ترجمة هنا بس، من غير لمس باقي الكود.
 * نصوص الأذكار نفسها عربية دائمًا (من كتاب حصن المسلم) ولا تُترجم هنا.
 */
(function () {
  'use strict';
  var STRINGS = {
    ar: {
      dir: 'rtl', appName: 'حِصني',
      nav_home: 'الرئيسية', nav_search: 'البحث', nav_favorites: 'المفضلة',
      nav_prayer: 'الصلاة', nav_tasbih: 'السبحة', nav_settings: 'الإعدادات',
      chapters: 'أبواب حصن المسلم', searchTitle: 'البحث في الأذكار',
      favoritesTitle: 'المفضلة وأذكاري', prayerTitle: 'مواقيت الصلاة',
      tasbihTitle: 'السبحة', settingsTitle: 'الإعدادات', reminders: 'التنبيهات',
      qibla: 'اتجاه القبلة', language: 'لغة الواجهة'
    },
    en: {
      dir: 'ltr', appName: 'Hisni',
      nav_home: 'Home', nav_search: 'Search', nav_favorites: 'Favorites',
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
