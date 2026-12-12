package com.mahinderbanquet.booking;
import android.app.Activity;
import android.content.Intent;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.content.Context;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import com.google.android.gms.auth.api.signin.*;
import com.google.android.gms.common.api.ApiException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name="DeskNative")
public class DeskNativePlugin extends Plugin {
    @PluginMethod public void print(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                PrintManager manager = (PrintManager)getActivity().getSystemService(Context.PRINT_SERVICE);
                manager.print("Mahinder Banquet Receipt", getBridge().getWebView().createPrintDocumentAdapter("Mahinder Banquet Receipt"), new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).setColorMode(PrintAttributes.COLOR_MODE_COLOR).build());
                call.resolve();
            } catch(Exception e) { call.reject("Unable to open Android printing", e); }
        });
    }
    @PluginMethod public void googleSignIn(PluginCall call) {
        String id = call.getString("clientId");
        if(id == null || id.isEmpty()) { call.reject("Missing Google OAuth client ID"); return; }
        getActivity().runOnUiThread(() -> {
            try {
                GoogleSignInOptions options = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN).requestIdToken(id).requestEmail().build();
                startActivityForResult(call, GoogleSignIn.getClient(getActivity(), options).getSignInIntent(), "googleResult");
            } catch(Exception e) { call.reject("Google sign-in could not start", e); }
        });
    }
    @ActivityCallback private void googleResult(PluginCall call, ActivityResult result) {
        if(call == null) return;
        try {
            GoogleSignInAccount account = GoogleSignIn.getSignedInAccountFromIntent(result.getData()).getResult(ApiException.class);
            String token = account.getIdToken();
            if(token == null) { call.reject("No Google ID token returned"); return; }
            JSObject response = new JSObject(); response.put("idToken", token); call.resolve(response);
        } catch(Exception e) { call.reject("Google sign-in failed. Check Android OAuth package and signing SHA-1 in Firebase/Google Cloud.", e); }
    }
    @PluginMethod public void exportFile(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(call.getString("mimeType", "application/octet-stream"));
        intent.putExtra(Intent.EXTRA_TITLE, call.getString("filename", "backup.json"));
        startActivityForResult(call, intent, "exportResult");
    }
    @ActivityCallback private void exportResult(PluginCall call, ActivityResult result) {
        if(call == null) return;
        JSObject response = new JSObject();
        if(result.getResultCode() != Activity.RESULT_OK || result.getData() == null) { response.put("saved", false); call.resolve(response); return; }
        try(OutputStream stream = getContext().getContentResolver().openOutputStream(result.getData().getData(), "wt")) {
            if(stream == null) throw new IllegalStateException("Cannot open file");
            stream.write(call.getString("content", "").getBytes(StandardCharsets.UTF_8));
            response.put("saved", true); call.resolve(response);
        } catch(Exception e) { call.reject("Could not save backup", e); }
    }
}
