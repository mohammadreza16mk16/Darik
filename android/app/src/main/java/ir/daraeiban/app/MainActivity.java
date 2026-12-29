package ir.daraeiban.app;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.print.PrintManager;
import android.util.Base64;
import android.webkit.*;
import android.widget.Toast;
import java.io.OutputStream;

public class MainActivity extends Activity {
  private static final String HOST = "app.daraeiban.local";
  private WebView web;
  private byte[] pending;
  private ValueCallback<Uri[]> chooser;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    web = new WebView(this);
    setContentView(web);
    web.getSettings().setJavaScriptEnabled(true);
    web.getSettings().setDomStorageEnabled(true);
    web.getSettings().setAllowFileAccess(false);
    web.addJavascriptInterface(this, "Android");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        if (!HOST.equals(r.getUrl().getHost())) return null;
        String p = r.getUrl().getPath().substring(1);
        if (p.isEmpty()) p = "index.html";
        String type = p.endsWith(".js") ? "text/javascript" : p.endsWith(".css") ? "text/css" : p.endsWith(".html") ? "text/html" : p.endsWith(".png") ? "image/png" : p.endsWith(".woff2") ? "font/woff2" : "application/json";
        try { return new WebResourceResponse(type, "utf-8", getAssets().open(p)); }
        catch (Exception e) { return new WebResourceResponse("text/plain", "utf-8", null); }
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
        if (chooser != null) chooser.onReceiveValue(null);
        chooser = cb;
        Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
        startActivityForResult(i, 1);
        return true;
      }
    });
    web.loadUrl("https://" + HOST + "/index.html");
  }

  @JavascriptInterface public void save(String name, String data, String mime) {
    runOnUiThread(() -> {
      pending = Base64.decode(data, Base64.DEFAULT);
      Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime.split(";")[0]).putExtra(Intent.EXTRA_TITLE, name);
      startActivityForResult(i, 2);
    });
  }

  @JavascriptInterface public void print() {
    runOnUiThread(() -> ((PrintManager) getSystemService(PRINT_SERVICE)).print("daraeiban", web.createPrintDocumentAdapter("daraeiban"), null));
  }

  @Override protected void onActivityResult(int code, int result, Intent data) {
    Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
    if (code == 1 && chooser != null) { chooser.onReceiveValue(uri == null ? null : new Uri[]{uri}); chooser = null; }
    if (code == 2 && uri != null && pending != null) {
      try (OutputStream out = getContentResolver().openOutputStream(uri)) { out.write(pending); Toast.makeText(this, "ذخیره شد", Toast.LENGTH_SHORT).show(); }
      catch (Exception e) { Toast.makeText(this, "ذخیره فایل ناموفق بود", Toast.LENGTH_LONG).show(); }
      pending = null;
    }
  }
}
