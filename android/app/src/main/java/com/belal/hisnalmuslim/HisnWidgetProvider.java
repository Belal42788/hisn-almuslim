package com.belal.hisnalmuslim;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;

import java.util.Calendar;

/**
 * Widget الشاشة الرئيسية: يعرض ورد الوقت الحالي (صباح/مساء حسب الساعة،
 * بنفس قاعدة التطبيق: من ٤ فجرًا لـ٢ ظهرًا صباح، وبعدها مساء)
 * وزرارين يفتحوا التطبيق بروابط hisni:// على الورد ومواقيت الصلاة.
 * بيتحدث كل ساعة من الـwidget info.
 */
public class HisnWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] widgetIds) {
        for (int id : widgetIds) {
            manager.updateAppWidget(id, buildViews(context));
        }
    }

    private RemoteViews buildViews(Context context) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_hisni);

        int hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY);
        boolean morning = hour >= 4 && hour < 14;
        views.setTextViewText(R.id.widget_wird,
                context.getString(morning ? R.string.shortcut_morning : R.string.shortcut_evening));

        views.setOnClickPendingIntent(R.id.widget_btn_wird, openApp(context, "hisni://wird", 1));
        views.setOnClickPendingIntent(R.id.widget_btn_prayer, openApp(context, "hisni://prayer", 2));
        views.setOnClickPendingIntent(R.id.widget_root, openApp(context, "hisni://wird", 3));
        return views;
    }

    private PendingIntent openApp(Context context, String url, int requestCode) {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
        intent.setClass(context, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(context, requestCode, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
