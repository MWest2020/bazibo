package work.westerweel.bazibo;

import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import android.view.ViewGroup;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import androidx.lifecycle.Lifecycle;
import androidx.webkit.WebSettingsCompat;
import androidx.webkit.WebViewFeature;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    // A renderer that is gone (docs/reference/android-vitals.md): at most 3 fresh starts in 10 minutes, kept for the
    // whole process (recreate() makes a new activity, the count must survive it)
    private static final RendererRecovery RECOVERY = new RendererRecovery(3, 10 * 60_000L);

    // a renderer gone while the app was in the background: the fresh start waits until it is seen again (onStart), so
    // a new WebView is not made in the background, where Android would likely take its memory again
    private boolean recreateOnStart;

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
        if (getBridge() != null && getResources().getBoolean(R.bool.bazibo_renderer_recover)) {
            getBridge().addWebViewListener(new RendererGone());
        }
    }

    @Override
    public void onStart() {
        super.onStart();
        if (recreateOnStart) {
            recreateOnStart = false;
            recreate();
        }
    }

    // The WebView's renderer process gone: crashed, or killed by Android to free memory (more often on 4 GB
    // tablets). Capacitor's BridgeWebViewClient returns false unless a listener handles it, and then the WebView
    // ends the whole app on purpose. Here the dead WebView leaves the screen and the activity starts anew, with a
    // fresh bridge and WebView: the home screen again, the save as it was (storage.js writes as the child plays).
    // A game in progress is lost either way; this keeps the app open. More than RECOVERY allows: crash as before.
    private final class RendererGone extends WebViewListener {
        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            // called from API 26 on (onRenderProcessGone's own level); the check keeps lint's minSdk 24 view honest
            boolean crashed = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && detail != null && detail.didCrash();
            boolean seen = getLifecycle().getCurrentState().isAtLeast(Lifecycle.State.STARTED);
            // in the background: off the screen now, the fresh start (and its count) when it is seen again
            if (!seen && !isFinishing() && !isDestroyed()) {
                Log.w("Bazibo", "renderer gone in the background (crashed=" + crashed + "), starting anew when seen");
                if (view.getParent() instanceof ViewGroup) ((ViewGroup) view.getParent()).removeView(view);
                recreateOnStart = true;
                return true;
            }
            if (isFinishing() || isDestroyed() || !RECOVERY.allow(SystemClock.elapsedRealtime())) {
                Log.w("Bazibo", "renderer gone (crashed=" + crashed + "), not recovering");
                return false;
            }
            Log.w("Bazibo", "renderer gone (crashed=" + crashed + "), starting the page anew");
            // the WebView cannot be used again: off the screen now, destroyed by the bridge as the activity goes
            if (view.getParent() instanceof ViewGroup) ((ViewGroup) view.getParent()).removeView(view);
            recreate();
            return true;
        }
    }
}
