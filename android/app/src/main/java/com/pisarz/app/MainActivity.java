package com.pisarz.app;

import android.annotation.SuppressLint;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends AppCompatActivity {
    private static final String PARTNER_PKG = "com.rachmistrz.app";
    private static final String PARTNER_ACTION = "com.rachmistrz.app.SUITE_PAYLOAD";
    private static final String EXTRA_PAYLOAD = "suite_payload";

    private WebView webView;
    private ValueCallback<Uri[]> fileCallback;
    private String pendingSuitePayload = null;
    private boolean pageLoaded = false;

    private final ActivityResultLauncher<Intent> filePickerLauncher =
            registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
                if (fileCallback == null) return;
                Uri[] uris = null;
                if (result.getResultCode() == RESULT_OK && result.getData() != null) {
                    Intent data = result.getData();
                    if (data.getClipData() != null) {
                        ClipData cd = data.getClipData();
                        uris = new Uri[cd.getItemCount()];
                        for (int i = 0; i < cd.getItemCount(); i++) {
                            uris[i] = cd.getItemAt(i).getUri();
                        }
                    } else if (data.getData() != null) {
                        uris = new Uri[]{data.getData()};
                    }
                }
                fileCallback.onReceiveValue(uris);
                fileCallback = null;
            });

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        setContentView(webView);

        // jasny pasek stanu z ciemnymi ikonami (motyw „Atelier”)
        getWindow().setStatusBarColor(android.graphics.Color.parseColor("#F5F2EC"));
        androidx.core.view.WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView()).setAppearanceLightStatusBars(true);

        WebSettings ws = webView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setAllowFileAccess(true);
        ws.setAllowContentAccess(true);
        ws.setSupportZoom(false);
        ws.setBuiltInZoomControls(false);

        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .setDomain("localhost")
                .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if ("localhost".equals(url.getHost())) {
                    String path = url.getPath();
                    if (path == null || path.equals("/") || path.isEmpty()) path = "/index.html";
                    Uri mapped = url.buildUpon().path("/public" + path).build();
                    WebResourceResponse resp = assetLoader.shouldInterceptRequest(mapped);
                    if (resp != null) return resp;
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                pageLoaded = true;
                deliverPendingPayload();
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                if (params != null && params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) {
                    intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                }
                try {
                    filePickerLauncher.launch(intent);
                    return true;
                } catch (Exception e) {
                    fileCallback = null;
                    return false;
                }
            }
        });

        webView.addJavascriptInterface(new PrintBridge(), "AndroidPrint");
        webView.addJavascriptInterface(new FilesBridge(), "AndroidFiles");
        webView.addJavascriptInterface(new SuiteBridge(), "AndroidSuite");

        handleIncomingIntent(getIntent());
        webView.loadUrl("https://localhost/index.html");
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIncomingIntent(intent);
        if (pageLoaded) deliverPendingPayload();
    }

    private void handleIncomingIntent(Intent intent) {
        if (intent == null) return;
        try {
            String direct = intent.getStringExtra(EXTRA_PAYLOAD);
            if (direct != null && !direct.isEmpty()) {
                pendingSuitePayload = direct;
                return;
            }
            Uri dataUri = intent.getData();
            if (dataUri != null && "content".equals(dataUri.getScheme())) {
                try (InputStream in = getContentResolver().openInputStream(dataUri)) {
                    if (in != null) {
                        ByteArrayOutputStream out = new ByteArrayOutputStream();
                        byte[] buf = new byte[8192];
                        int n;
                        while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
                        pendingSuitePayload = out.toString(StandardCharsets.UTF_8.name());
                    }
                }
            }
        } catch (Exception ignored) { }
    }

    private void deliverPendingPayload() {
        if (pendingSuitePayload == null || webView == null) return;
        final String payload = pendingSuitePayload;
        pendingSuitePayload = null;
        final String quoted = JSONObject.quote(payload);
        webView.post(() -> webView.evaluateJavascript("window.onSuitePayload && window.onSuitePayload(" + quoted + ");", null));
    }

    class PrintBridge {
        @JavascriptInterface
        public void print(final String jobName) {
            webView.post(() -> {
                PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                if (pm == null) return;
                pm.print(jobName, webView.createPrintDocumentAdapter(jobName), new PrintAttributes.Builder().build());
            });
        }
    }

    class FilesBridge {
        @JavascriptInterface
        public void saveAndShare(final String fileName, final String mimeType, final String base64Data) {
            webView.post(() -> {
                try {
                    File dir = new File(getCacheDir(), "exports");
                    if (!dir.exists()) dir.mkdirs();
                    File out = new File(dir, fileName);
                    byte[] bytes = Base64.decode(base64Data, Base64.DEFAULT);
                    try (FileOutputStream fos = new FileOutputStream(out)) {
                        fos.write(bytes);
                    }
                    Uri uri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".fileprovider", out);
                    Intent share = new Intent(Intent.ACTION_SEND);
                    share.setType(mimeType != null && !mimeType.isEmpty() ? mimeType : "*/*");
                    share.putExtra(Intent.EXTRA_STREAM, uri);
                    share.putExtra(Intent.EXTRA_SUBJECT, fileName);
                    share.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(Intent.createChooser(share, "Zapisz lub wyślij: " + fileName));
                } catch (Exception ignored) { }
            });
        }
    }

    class SuiteBridge {
        @JavascriptInterface
        public String consumePendingPayload() {
            String p = pendingSuitePayload;
            pendingSuitePayload = null;
            return p;
        }

        @JavascriptInterface
        public boolean openPartner() {
            try {
                Intent launch = getPackageManager().getLaunchIntentForPackage(PARTNER_PKG);
                if (launch == null) return false;
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(launch);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean sendToPartner(final String jsonPayload) {
            try {
                Intent intent = new Intent(PARTNER_ACTION);
                intent.setPackage(PARTNER_PKG);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);

                if (jsonPayload.length() < 120000) {
                    intent.putExtra(EXTRA_PAYLOAD, jsonPayload);
                } else {
                    File dir = new File(getCacheDir(), "suite");
                    if (!dir.exists()) dir.mkdirs();
                    File f = new File(dir, "payload_" + System.currentTimeMillis() + ".json");
                    try (FileOutputStream fos = new FileOutputStream(f)) {
                        fos.write(jsonPayload.getBytes(StandardCharsets.UTF_8));
                    }
                    Uri uri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".fileprovider", f);
                    intent.setData(uri);
                    intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    grantUriPermission(PARTNER_PKG, uri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
                }
                startActivity(intent);
                return true;
            } catch (Exception e) {
                return false;
            }
        }
    }
}
