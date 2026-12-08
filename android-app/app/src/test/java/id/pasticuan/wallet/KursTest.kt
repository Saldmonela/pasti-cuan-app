package id.pasticuan.wallet

import id.pasticuan.wallet.domain.engine.KursEngine
import id.pasticuan.wallet.domain.model.Kurs
import id.pasticuan.wallet.domain.util.Formatters
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** Paritas kurs.test.ts: padanan rupiah (US-14, BR-26). */
class KursTest {
    private val kurs = listOf(Kurs("2026-12-03", 18341.0), Kurs("2026-12-04", 18350.0), Kurs("2026-12-07", 18375.0))

    @Test
    fun titikMemakaiKursTerbitTerakhirPadaTanggalWib() {
        assertEquals(18350.0, KursEngine.kursPada(kurs, "2026-12-04T10:00:00+07:00")!!.idr, 0.0)
        assertEquals(18350.0, KursEngine.kursPada(kurs, "2026-12-06T21:00:00+07:00")!!.idr, 0.0)
        assertEquals(18375.0, KursEngine.kursPada(kurs, "2026-12-06T23:30:00Z")!!.idr, 0.0)
        assertEquals(18375.0, KursEngine.kursPada(kurs, "2026-12-09T08:00:00+07:00")!!.idr, 0.0)
    }

    @Test
    fun titikSebelumDeretTidakPunyaPadanan() {
        assertNull(KursEngine.kursPada(kurs, "2026-12-02T23:00:00+07:00"))
        assertNull(KursEngine.kursPada(emptyList(), "2026-12-07T10:00:00+07:00"))
    }

    @Test
    fun formatRupiahTanpaDesimal() {
        assertEquals("Rp19.001.955", Formatters.rupiah(1034.12 * 18375))
        assertEquals("−Rp1.500", Formatters.rupiah(-1500.4))
        assertEquals("Rp0", Formatters.rupiah(-0.4))
    }

    @Test
    fun kursContohHariKerjaSamaDenganWeb() {
        val c = KursEngine.KURS_CONTOH.kurs
        assertFalse(c.any { it.tanggal == "2026-12-05" })
        assertNotNull(KursEngine.kursPada(c, "2026-11-11T07:00:00+07:00"))
        assertTrue(c.all { it.idr > 18000 })
        // sama dengan KURS_CONTOH web: 13 Nov 2026 = Rp18.366
        assertEquals(18366.0, c.first { it.tanggal == "2026-11-13" }.idr, 0.0)
    }
}
