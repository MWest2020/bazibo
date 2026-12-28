package work.westerweel.bazibo;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertThrows;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class RendererRecoveryTest {

    @Test
    public void allowsUpToMaxWithinTheWindow() {
        RendererRecovery r = new RendererRecovery(3, 600_000L);
        assertTrue(r.allow(1_000));
        assertTrue(r.allow(2_000));
        assertTrue(r.allow(3_000));
        assertFalse("a fourth within ten minutes: crash as before", r.allow(4_000));
        assertFalse(r.allow(600_999));
    }

    @Test
    public void oldRecoveriesFallOutOfTheWindow() {
        RendererRecovery r = new RendererRecovery(3, 600_000L);
        assertTrue(r.allow(0));
        assertTrue(r.allow(10_000));
        assertTrue(r.allow(20_000));
        assertFalse(r.allow(599_999));
        assertTrue("the first is ten minutes old", r.allow(600_000));
        assertFalse(r.allow(605_000));
        assertTrue(r.allow(620_000));
    }

    @Test
    public void aRefusalIsNotCounted() {
        RendererRecovery r = new RendererRecovery(1, 1_000L);
        assertTrue(r.allow(0));
        assertFalse(r.allow(500));
        assertTrue("the refusal at 500 did not restart the window", r.allow(1_000));
    }

    @Test
    public void rejectsNonsense() {
        assertThrows(IllegalArgumentException.class, () -> new RendererRecovery(0, 1_000L));
        assertThrows(IllegalArgumentException.class, () -> new RendererRecovery(1, 0L));
    }
}
