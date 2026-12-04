package com.pisarz.app;

import android.content.Context;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

/**
 * Podmień ten plik po "npx cap add android" (patrz README.md).
 * Dodaje most JS -> Android, dzięki któremu "Drukuj / PDF" w aplikacji
 * otwiera systemowe okno drukowania (z opcją "Zapisz jako PDF").
 */
public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WebView wv = getBridge().getWebView();
        wv.addJavascriptInterface(new PrintBridge(wv), "AndroidPrint");
    }

    static class PrintBridge {
        private final WebView webView;

        PrintBridge(WebView webView) {
            this.webView = webView;
        }

        @JavascriptInterface
        public void print(final String jobName) {
            webView.post(() -> {
                PrintManager pm = (PrintManager) webView.getContext().getSystemService(Context.PRINT_SERVICE);
                if (pm == null) return;
                pm.print(jobName, webView.createPrintDocumentAdapter(jobName), new PrintAttributes.Builder().build());
            });
        }
    }
}
