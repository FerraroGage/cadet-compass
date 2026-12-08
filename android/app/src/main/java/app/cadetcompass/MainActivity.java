package app.cadetcompass;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppUpdatePlugin.class); // in-app updates from GitHub releases
        super.onCreate(savedInstanceState);
    }
}
