package com.mahinderbanquet.booking;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle state) {
        registerPlugin(DeskNativePlugin.class);
        super.onCreate(state);
    }
}
