package app.cadetcompass;

import android.os.Bundle;
import android.webkit.WebView;

import androidx.activity.OnBackPressedCallback;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppUpdatePlugin.class); // in-app updates from GitHub releases
        super.onCreate(savedInstanceState);
        // Back goes back a screen in the app (window.cadetBack in App.svelte). On Home it puts the app
        // away, like the home button, instead of closing it.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView web = getBridge() == null ? null : getBridge().getWebView();
                if (web == null) { moveTaskToBack(true); return; }
                web.evaluateJavascript("String(!!(window.cadetBack && window.cadetBack()))", (result) -> {
                    if (!"\"true\"".equals(result)) moveTaskToBack(true);
                });
            }
        });
    }
}
