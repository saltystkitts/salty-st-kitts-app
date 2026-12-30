package com.saltystkitts.guide;

import android.content.Intent;
import android.net.Uri;
import com.android.installreferrer.api.InstallReferrerClient;
import com.android.installreferrer.api.InstallReferrerStateListener;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.concurrent.atomic.AtomicBoolean;

/** Tells the app which Google Play link it was installed from (used for the friends link). */
@CapacitorPlugin(name = "InstallLink")
public class InstallLinkPlugin extends Plugin {

    private String openedCode;

    @Override
    public void load() {
        rememberLink(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        rememberLink(intent);
    }

    private void rememberLink(Intent intent) {
        Uri uri = intent == null ? null : intent.getData();
        if (uri != null && "saltystkitts".equals(uri.getScheme()) && "fam".equals(uri.getHost())) {
            openedCode = uri.getLastPathSegment();
        }
    }

    /** Code from the friends link when it opened an app that was already installed. */
    @PluginMethod
    public void getOpenedCode(PluginCall call) {
        JSObject out = new JSObject();
        out.put("code", openedCode == null ? "" : openedCode);
        call.resolve(out);
    }

    @PluginMethod
    public void getReferrer(PluginCall call) {
        final AtomicBoolean done = new AtomicBoolean(false);
        final InstallReferrerClient client = InstallReferrerClient.newBuilder(getContext()).build();
        try {
            client.startConnection(
                new InstallReferrerStateListener() {
                    @Override
                    public void onInstallReferrerSetupFinished(int code) {
                        if (!done.compareAndSet(false, true)) return;
                        try {
                            if (code == InstallReferrerClient.InstallReferrerResponse.OK) {
                                JSObject out = new JSObject();
                                out.put("referrer", client.getInstallReferrer().getInstallReferrer());
                                call.resolve(out);
                            } else {
                                call.reject("Install link unavailable: " + code);
                            }
                        } catch (Exception e) {
                            call.reject("Install link unavailable");
                        } finally {
                            client.endConnection();
                        }
                    }

                    @Override
                    public void onInstallReferrerServiceDisconnected() {
                        if (done.compareAndSet(false, true)) call.reject("Install link unavailable");
                    }
                }
            );
        } catch (Exception e) {
            if (done.compareAndSet(false, true)) call.reject("Install link unavailable");
        }
    }
}
