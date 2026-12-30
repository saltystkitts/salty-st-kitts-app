package com.saltystkitts.guide;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(InstallLinkPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
