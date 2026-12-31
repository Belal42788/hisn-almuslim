package com.belal.hisnalmuslim;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // شريط الإشعارات: خلفية عاجية زي التطبيق وأيقونات غامقة باينة
        // (كانت بيضاء على خلفية فاتحة فمش باينة — بلال 2026-12-31).
        // الوضع الليلي بيغيّرها من JS عبر إضافة StatusBar.
        Window window = getWindow();
        window.setStatusBarColor(Color.parseColor("#f7f1e3"));
        window.setNavigationBarColor(Color.parseColor("#fdfaf2"));
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            int flags = window.getDecorView().getSystemUiVisibility();
            flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            }
            window.getDecorView().setSystemUiVisibility(flags);
        }
    }
}
