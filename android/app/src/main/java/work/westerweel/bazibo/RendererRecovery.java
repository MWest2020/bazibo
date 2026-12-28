package work.westerweel.bazibo;

/**
 * When the WebView's renderer process is gone (crashed, or killed by Android for memory), MainActivity starts
 * the page anew instead of letting the app crash (docs/reference/android-vitals.md). This decides whether it may:
 * at most {@code max} times within {@code windowMs}; past that the renderer keeps dying (a page that crashes it
 * at every start) and the app crashes as before, so a child never sees a page that restarts over and over.
 * Pure (the time comes in), so RendererRecoveryTest drives it.
 */
final class RendererRecovery {

    private final int max;
    private final long windowMs;
    private final long[] times;
    private int count;

    RendererRecovery(int max, long windowMs) {
        if (max < 1 || windowMs <= 0) throw new IllegalArgumentException("max >= 1 and windowMs > 0");
        this.max = max;
        this.windowMs = windowMs;
        this.times = new long[max];
    }

    /** Whether a recovery at {@code nowMs} (a monotonic clock: SystemClock.elapsedRealtime) is allowed; if so, it counts. */
    synchronized boolean allow(long nowMs) {
        int kept = 0;
        for (int i = 0; i < count; i++) {
            if (nowMs - times[i] < windowMs) times[kept++] = times[i];
        }
        count = kept;
        if (count >= max) return false;
        times[count++] = nowMs;
        return true;
    }
}
