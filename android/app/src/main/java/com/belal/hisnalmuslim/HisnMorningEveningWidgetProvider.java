package com.belal.hisnalmuslim;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

import java.util.Calendar;

/** Widget صباح/مساء: ورد الوقت الحالي وزرارين للصباح والمساء. */
public class HisnMorningEveningWidgetProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] widgetIds) {
        for (int id : widgetIds) manager.updateAppWidget(id, buildViews(context));
    }
    private RemoteViews buildViews(Context context) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_morning_evening);
        int hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY);
        boolean morning = hour >= 4 && hour < 14;
        views.setTextViewText(R.id.widget_me_now,
                context.getString(morning ? R.string.shortcut_morning : R.string.shortcut_evening));
        views.setOnClickPendingIntent(R.id.widget_btn_morning,
                HisnWidgetProvider.openApp(context, "hisni://morning", 31));
        views.setOnClickPendingIntent(R.id.widget_btn_evening,
                HisnWidgetProvider.openApp(context, "hisni://evening", 32));
        return views;
    }
}
