package id.pasticuan.wallet

import id.pasticuan.wallet.domain.engine.PembaruanEngine
import id.pasticuan.wallet.domain.engine.PembaruanEngine.Poin
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** Lembar "Yang baru" (US-15): kasus yang sama dengan src/lib/pembaruan.test.ts. */
class PembaruanTest {
    private fun p(versi: Int, tanggal: String) = Poin(versi, tanggal, "v$versi", "", PembaruanEngine.Ikon.FITUR)
    private val daftar = listOf(p(5, "2026-12-10"), p(4, "2026-12-09"), p(3, "2026-12-08"), p(2, "2026-12-08"), p(1, "2026-12-08"))
    private fun List<Poin>.versi() = map { it.versi }

    @Test
    fun semuaPoinPadaTanggalYangPunyaPoinBaru() {
        assertEquals(listOf(5, 4), PembaruanEngine.pembaruanBaru(daftar, 3).versi())
        // poin baru ditambah di tanggal yang sudah pernah dilihat: seluruh tanggal itu tampil lagi
        assertEquals(listOf(6, 3, 2, 1), PembaruanEngine.pembaruanBaru(listOf(p(6, "2026-12-08")) + daftar, 5).versi())
        assertEquals(emptyList<Int>(), PembaruanEngine.pembaruanBaru(daftar, 5).versi())
    }

    @Test
    fun belumPernahMelihatHanyaTanggalTerakhir() {
        assertEquals(listOf(5), PembaruanEngine.pembaruanBaru(daftar, null).versi())
        assertEquals(listOf(3, 2, 1), PembaruanEngine.pembaruanBaru(daftar.drop(2), null).versi())
        assertEquals(emptyList<Int>(), PembaruanEngine.pembaruanBaru(emptyList(), null).versi())
    }

    @Test
    fun dikelompokkanPerTanggalTerbaruDiAtas() {
        val k = PembaruanEngine.kelompokkan(PembaruanEngine.pembaruanBaru(daftar, 1))
        assertEquals(listOf("2026-12-10", "2026-12-09", "2026-12-08"), k.map { it.tanggal })
        assertEquals(listOf(3, 2, 1), k[2].poin.versi())
        assertEquals(5, PembaruanEngine.versiTerbaru(daftar))
    }

    @Test
    fun daftarAsliVersiUnikDanUrut() {
        val v = PembaruanEngine.PEMBARUAN.versi()
        assertEquals(v.size, v.toSet().size)
        assertEquals(v.sortedDescending(), v)
        assertTrue(PembaruanEngine.PEMBARUAN.any { it.keFitur })
        PembaruanEngine.PEMBARUAN.forEach { assertTrue(it.isi.isNotBlank()) }
    }
}
