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
  /* قنوات أندرويد لكل صوت: صوت القناة ثابت بعد إنشائها، فكل صوت له قناته */
  var CHANNELS = [
    { id: 'hisn_adhan1', name: 'الأذان — صوت 1', sound: 'adhan1.mp3', importance: 5, visibility: 1 },
    { id: 'hisn_adhan2', name: 'الأذان — صوت 2', sound: 'adhan2.mp3', importance: 5, visibility: 1 },
    { id: 'hisn_chime', name: 'نغمة تنبيه', sound: 'chime.wav', importance: 4, visibility: 1 },
    { id: 'hisn_iqama', name: 'تنبيه الإقامة', sound: 'iqama.wav', importance: 4, visibility: 1 },
    { id: 'hisn_quiet', name: 'تنبيهات صامتة', importance: 3, visibility: 1 }
  ];
  function ensureChannels(ln) {
    if (!ln.createChannel) return Promise.resolve();
    return Promise.all(CHANNELS.map(function (c) {
      return ln.createChannel(c).catch(function () {});
    }));
  }

  function scheduleDaily(items, atItems) {
    var ln = plugin('LocalNotifications');
    if (!ln) return Promise.resolve({ native: false, scheduled: 0 });
    atItems = atItems || [];
    return ln.requestPermissions().then(function (perm) {
      if (perm.display !== 'granted') return { native: true, scheduled: 0, denied: true };
      return ensureChannels(ln).then(function () {
      return ln.getPending().then(function (pending) {
        var cancel = pending.notifications.length
          ? ln.cancel({ notifications: pending.notifications.map(function (n) { return { id: n.id }; }) })
          : Promise.resolve();
        return cancel.then(function () {
          var all = items.map(function (it) {
            var on = { hour: it.hour, minute: it.minute };
            if (it.weekday) on.weekday = it.weekday;
            return {
              id: it.id, title: it.title, body: it.body,
              channelId: it.channelId || 'hisn_chime',
              smallIcon: 'ic_stat_icon', largeIcon: 'ic_notification_large', iconColor: '#0b5c48',
              extra: it.extra || {},
              schedule: { on: on, allowWhileIdle: true }
            };
          }).concat(atItems.map(function (it) {
            return {
              id: it.id, title: it.title, body: it.body,
              channelId: it.channelId || 'hisn_chime',
              smallIcon: 'ic_stat_icon', largeIcon: 'ic_notification_large', iconColor: '#0b5c48',
              extra: it.extra || {},
              schedule: { at: it.at, allowWhileIdle: true }
            };
          }));
          if (!all.length) return { native: true, scheduled: 0 };
          return ln.schedule({ notifications: all })
            .then(function () { return { native: true, scheduled: all.length }; });
        });
      });
      });
    });
  }

  /* الضغط على إشعار يفتح القسم المناسب (extra.target) */
  function onNotificationTap(handler) {
    var ln = plugin('LocalNotifications');
    if (!ln || !ln.addListener) return;
    ln.addListener('localNotificationActionPerformed', function (action) {
      var extra = action && action.notification && action.notification.extra;
      if (extra && extra.target) handler(extra.target);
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

  /* شريط الإشعارات: أيقونات غامقة على العاجي في الفاتح (كانت بيضاء
     على فاتح فمش باينة)، وفاتحة على الزمردي الغامق في الليلي */
  function setStatusBar(dark) {
    var sb = plugin('StatusBar');
    if (!sb) return;
    try {
      sb.setStyle({ style: dark ? 'DARK' : 'LIGHT' });
      sb.setBackgroundColor({ color: dark ? '#0c2b23' : '#f7f1e3' });
      if (sb.setOverlaysWebView) sb.setOverlaysWebView({ overlay: false });
    } catch { /* تجاهل */ }
  }

  window.HisnNative = {
    setStatusBar: setStatusBar,
    isNative: isNative,
    vibrate: vibrate,
    shareText: shareText,
    copyText: copyText,
    scheduleDaily: scheduleDaily,
    onNotificationTap: onNotificationTap,
    onDeepLink: onDeepLink
  };
})();
