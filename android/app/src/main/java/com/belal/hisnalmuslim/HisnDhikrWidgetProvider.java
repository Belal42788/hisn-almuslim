package com.belal.hisnalmuslim;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

import java.util.Calendar;

/** Widget ذكر متغير: عبارة تتغير كل نص ساعة، والضغط يفتح السبحة. */
public class HisnDhikrWidgetProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] widgetIds) {
        for (int id : widgetIds) manager.updateAppWidget(id, buildViews(context));
    }
    private RemoteViews buildViews(Context context) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_dhikr);
        String[] phrases = {"اللهم صلِّ وسلم على نبينا محمد", "سبحان الله وبحمده", "لا إله إلا الله",
                "الحمد لله", "الله أكبر", "أستغفر الله"};
        int slot = (int) (System.currentTimeMillis() / (30L * 60 * 1000));
        views.setTextViewText(R.id.widget_dhikr_text, phrases[Math.abs(slot) % phrases.length]);
        views.setOnClickPendingIntent(R.id.widget_dhikr_root,
                HisnWidgetProvider.openApp(context, "hisni://tasbih", 11));
        return views;
    }
}
