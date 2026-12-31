/* جسر Capacitor: يستخدم الإضافات الأصلية داخل تطبيق الأندرويد، وبدائل الويب في المتصفح */
(function () {
  'use strict';
  function plugin(name) {
    return (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins[name]) || null;
  }
  var isNative = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

  /* اهتزاز خفيف جدًا: نبضة واحدة قصيرة عند الإتمام بس،
     ولا شيء مع كل عدّة (بلال: الاهتزاز كان رخم) */
  function vibrate(pattern) {
    if (pattern !== 'complete') return;
    var haptics = plugin('Haptics');
    if (haptics) {
      try { haptics.impact({ style: 'LIGHT' }); return; } catch { /* نكمل للبديل */ }
    }
    if (navigator.vibrate) navigator.vibrate(25);
  }

  function shareText(title, text) {
    var share = plugin('Share');
    if (share) return share.share({ title: title, text: text, dialogTitle: title });
    if (navigator.share) return navigator.share({ title: title, text: text });
    return Promise.reject(new Error('share-unavailable'));
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); resolve(); } catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  }

  /*
   * جدولة تنبيهات يومية متكررة.
   * items: [{id, title, body, hour, minute}]
   * داخل الأندرويد: LocalNotifications. في الويب: لا جدولة حقيقية والتنبيه يعمل
   * فقط والتطبيق مفتوح (يُعلَن ذلك للمستخدم صراحة في الواجهة).
   */
  function scheduleDaily(items, atItems) {
    var ln = plugin('LocalNotifications');
    if (!ln) return Promise.resolve({ native: false, scheduled: 0 });
    atItems = atItems || [];
    return ln.requestPermissions().then(function (perm) {
      if (perm.display !== 'granted') return { native: true, scheduled: 0, denied: true };
      return ln.getPending().then(function (pending) {
        var cancel = pending.notifications.length
          ? ln.cancel({ notifications: pending.notifications.map(function (n) { return { id: n.id }; }) })
          : Promise.resolve();
        return cancel.then(function () {
          var all = items.map(function (it) {
            return {
              id: it.id, title: it.title, body: it.body,
              schedule: { on: { hour: it.hour, minute: it.minute }, allowWhileIdle: true }
            };
          }).concat(atItems.map(function (it) {
            return {
              id: it.id, title: it.title, body: it.body,
              schedule: { at: it.at, allowWhileIdle: true }
            };
          }));
          if (!all.length) return { native: true, scheduled: 0 };
          return ln.schedule({ notifications: all })
            .then(function () { return { native: true, scheduled: all.length }; });
        });
      });
    });
  }

  /* روابط hisni:// من اختصارات الأيقونة والـwidget:
     getLaunchUrl عند الفتح البارد، وappUrlOpen والتطبيق شغال. */
  function onDeepLink(handler) {
    var app = plugin('App');
    if (!app) return;
    if (app.getLaunchUrl) {
      app.getLaunchUrl().then(function (res) {
        if (res && res.url) handler(res.url);
      }).catch(function () {});
    }
    if (app.addListener) {
      app.addListener('appUrlOpen', function (event) {
        if (event && event.url) handler(event.url);
      });
    }
  }

  window.HisnNative = {
    isNative: isNative,
    vibrate: vibrate,
    shareText: shareText,
    copyText: copyText,
    scheduleDaily: scheduleDaily,
    onDeepLink: onDeepLink
  };
})();
