package com.belal.hisnalmuslim;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

import java.util.Calendar;

/** Widget السبحة: ضغطة تفتح السبحة على طول. */
public class HisnTasbihWidgetProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] widgetIds) {
        for (int id : widgetIds) manager.updateAppWidget(id, buildViews(context));
    }
    private RemoteViews buildViews(Context context) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_tasbih);
        views.setOnClickPendingIntent(R.id.widget_tasbih_root,
                HisnWidgetProvider.openApp(context, "hisni://tasbih", 21));
        return views;
    }
}
