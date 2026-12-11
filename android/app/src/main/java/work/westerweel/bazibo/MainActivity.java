package work.westerweel.bazibo;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.webkit.WebSettingsCompat;
import androidx.webkit.WebViewFeature;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    // Licht of donker (docs/reference/dark-mode.md). The activity's theme is DayNight (styles.xml,
    // AppTheme.NoActionBar), so with the phone in dark mode the WebView reports prefers-color-scheme: dark
    // (apps targeting API 33+: the WebView follows the theme's isLightTheme) and the page shows its own
    // dark colours (web/js/theme.js). The WebView must never darken the page by itself on top of that:
    // algorithmic darkening off, said out loud (it is off by default for API 33+, but a WebView or a
    // later default must not change what children see).
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView != null && WebViewFeature.isFeatureSupported(WebViewFeature.ALGORITHMIC_DARKENING)) {
            WebSettingsCompat.setAlgorithmicDarkeningAllowed(webView.getSettings(), false);
        }
    }
}
