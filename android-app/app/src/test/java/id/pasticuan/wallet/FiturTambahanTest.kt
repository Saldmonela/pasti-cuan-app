package id.pasticuan.wallet

import id.pasticuan.wallet.domain.engine.OnchainSimulator
import id.pasticuan.wallet.domain.engine.PoolEngine
import id.pasticuan.wallet.domain.engine.SeedData
import id.pasticuan.wallet.domain.model.DataPool
import id.pasticuan.wallet.domain.model.FiturTambahan
import id.pasticuan.wallet.domain.model.Jenis
import id.pasticuan.wallet.domain.model.Permintaan
import id.pasticuan.wallet.domain.model.Rentang
import id.pasticuan.wallet.domain.model.Satuan
import id.pasticuan.wallet.domain.model.StatusPermintaan
import id.pasticuan.wallet.domain.util.Formatters
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

/** Paritas fitur-tambahan.test.ts (US-14): rentang Sejak Tarik, titik tertinggi/terendah (BR-25), harga SOL. */
class FiturTambahanTest {

    private val sim by lazy {
        val f = listOf(File("src/main/assets/harga_pasar.json"), File("app/src/main/assets/harga_pasar.json")).first { it.exists() }
        OnchainSimulator(f.readText())
    }

    private fun tarik(id: String, anggotaId: String, tanggal: String, jumlah: Double) = Permintaan(
        id = id,
        anggotaId = anggotaId,
        jenis = Jenis.TARIK,
        jumlahUsd = jumlah,
        status = StatusPermintaan.SELESAI,
        tanggalEfektif = tanggal,
        jumlahFinalUsd = jumlah,
        dibuatPada = "${tanggal}T07:00:00+07:00"
    )

    private fun konteks(d: DataPool): PoolEngine.KonteksSeri {
        val sekarang = Formatters.ms(SeedData.WAKTU_AWAL)
        val arus = d.arus.filter { Formatters.ms(it.waktu) <= sekarang }
        val titik = (sim.titikEstimasi(d.snapshots, d.permintaan) + sim.semuaTitik()).filter { it.ms <= sekarang }
        val h = PoolEngine.hitungPool(d.anggota, d.snapshots, d.permintaan, d.pengaturan, arus)
        return PoolEngine.KonteksSeri(h, d.anggota, d.snapshots, d.permintaan, arus, titik, sekarang, d.pengaturan)
    }

    private var jam = 0L
    private fun t(usd: Double, nav: Double, harga: Double = 100.0, arusUsd: Double = 0.0): PoolEngine.TitikSeri {
        jam += 1
        return PoolEngine.TitikSeri(
            ms = jam * 3_600_000L,
            waktu = Formatters.isoWib(jam * 3_600_000L),
            harian = false,
            usd = usd,
            sol = usd / harga,
            harga = harga,
            nav = nav,
            arusUsd = arusUsd,
            transaksi = emptyList()
        )
    }

    @Test
    fun sejakTarikInvestorMulaiDariPenarikanTerakhir() {
        val d = SeedData.buatDataAwal(sim).let { it.copy(permintaan = it.permintaan + tarik("tk1", "salman", "2026-11-11", 50.0)) }
        val s = PoolEngine.seriRentang(konteks(d), Rentang.TARIK_TERAKHIR, "salman")
        assertEquals(1, s.awal)
        assertEquals("2026-11-11", s.titik[s.awal].waktu.substring(0, 10))
        assertEquals(-50.0, s.titik[s.awal].arusUsd, 1e-9)
    }

    @Test
    fun sejakTarikPoolMemakaiPenarikanSiapaPun() {
        val d = SeedData.buatDataAwal(sim).let {
            it.copy(permintaan = it.permintaan + tarik("tk1", "salman", "2026-11-10", 50.0) + tarik("tk2", "rezki", "2026-11-12", 20.0))
        }
        val s = PoolEngine.seriRentang(konteks(d), Rentang.TARIK_TERAKHIR, null)
        assertEquals("2026-11-12", s.titik[s.awal].waktu.substring(0, 10))
    }

    @Test
    fun opsiRentangSejakTarikHanyaBilaAktifDanAdaPenarikan() {
        val awal = SeedData.buatDataAwal(sim).permintaan
        assertFalse(Rentang.TARIK_TERAKHIR in PoolEngine.opsiRentang(awal, "salman", true))
        val p = awal + tarik("tk1", "salman", "2026-11-11", 50.0)
        assertEquals(listOf(Rentang.JAM_24, Rentang.HARI_7, Rentang.SETORAN_TERAKHIR, Rentang.SEMUA), PoolEngine.opsiRentang(p, "salman"))
        assertEquals(
            listOf(Rentang.JAM_24, Rentang.HARI_7, Rentang.TARIK_TERAKHIR, Rentang.SEMUA),
            PoolEngine.opsiRentang(p, "salman", true)
        )
        assertFalse(Rentang.TARIK_TERAKHIR in PoolEngine.opsiRentang(p, "rezki", true))
        assertTrue(Rentang.TARIK_TERAKHIR in PoolEngine.opsiRentang(p, null, true))
        assertEquals("Sejak Setor", Rentang.SETORAN_TERAKHIR.label)
        assertEquals("Sejak Tarik", Rentang.TARIK_TERAKHIR.label)
    }

    @Test
    fun poolMemakaiNavSehinggaPenarikanBukanTitikTerendah() {
        val s = PoolEngine.Seri(
            "pool",
            listOf(t(1000.0, 1.0), t(1100.0, 1.1), t(1200.0, 1.2), t(550.0, 1.15, arusUsd = -600.0), t(564.35, 1.18)),
            1
        )
        val a = PoolEngine.titikAcuan(s, 0, Satuan.USD)!!
        assertEquals(2, a.tertinggi.idx)
        assertEquals((1.18 / 1.2 - 1) * 100, a.tertinggi.persen, 0.01)
        assertEquals(-35.65, a.tertinggi.jumlah, 0.01)
        assertEquals(0, a.terendah.idx)
        assertEquals(18.0, a.terendah.persen, 0.01)
        assertEquals(164.35, a.terendah.jumlah, 0.01)
        assertFalse(a.tertinggi.sekarang)
    }

    @Test
    fun poolSolMemakaiNavSol() {
        val s = PoolEngine.Seri("pool", listOf(t(1000.0, 1.0, 100.0), t(1000.0, 1.0, 50.0), t(1100.0, 1.1, 100.0)), 1)
        val a = PoolEngine.titikAcuan(s, 0, Satuan.SOL)!!
        assertEquals(1, a.tertinggi.idx)
        assertEquals((0.011 / 0.02 - 1) * 100, a.tertinggi.persen, 0.01)
    }

    @Test
    fun sayaMemakaiUntungRugiKumulatif() {
        val s = PoolEngine.Seri(
            "saya",
            listOf(t(100.0, 1.0), t(110.0, 1.0), t(215.0, 1.0, arusUsd = 100.0), t(200.0, 1.0), t(205.0, 1.0)),
            1
        )
        val a = PoolEngine.titikAcuan(s, 0, Satuan.USD)!!
        assertEquals(2, a.tertinggi.idx)
        assertEquals(-10.0 / 215 * 100, a.tertinggi.persen, 0.01)
        assertEquals(-10.0, a.tertinggi.jumlah, 0.01)
        assertEquals(3, a.terendah.idx)
        assertEquals(2.5, a.terendah.persen, 0.01)
    }

    @Test
    fun sayaSetoranSesudahAcuanIkutPembagi() {
        val s = PoolEngine.Seri("saya", listOf(t(100.0, 1.0), t(120.0, 1.0), t(110.0, 1.0), t(210.0, 1.0, arusUsd = 100.0)), 1)
        val a = PoolEngine.titikAcuan(s, 0, Satuan.USD)!!
        assertEquals(1, a.tertinggi.idx)
        assertEquals(-10.0 / 220 * 100, a.tertinggi.persen, 0.01)
    }

    @Test
    fun titikSekarangAdalahTertinggiDanMinimalDuaTitik() {
        val s = PoolEngine.Seri("pool", listOf(t(100.0, 1.0), t(90.0, 0.9), t(120.0, 1.2)), 1)
        val a = PoolEngine.titikAcuan(s, 0, Satuan.USD)!!
        assertTrue(a.tertinggi.sekarang)
        assertEquals(0.0, a.tertinggi.persen, 1e-9)
        assertEquals(1, a.terendah.idx)

        val s2 = PoolEngine.Seri("pool", listOf(t(500.0, 5.0), t(100.0, 1.0), t(110.0, 1.1)), 2)
        assertEquals(2, PoolEngine.titikAcuan(s2, 1, Satuan.USD)!!.tertinggi.idx)
        assertNull(PoolEngine.titikAcuan(s2, 2, Satuan.USD))
    }

    @Test
    fun perubahanHargaSolDariPembanding() {
        val s = PoolEngine.Seri("pool", listOf(t(1.0, 1.0, 80.0), t(1.0, 1.0, 88.0), t(1.0, 1.0, 76.0)), 1)
        assertEquals(-5.0, PoolEngine.perubahanHargaSol(s, 2), 0.01)
        assertEquals(10.0, PoolEngine.perubahanHargaSol(s, 1), 0.01)
    }

    // ---- Rentang Dari Puncak / Dari Dasar (BR-25 b) ----

    @Test
    fun dariPuncakDasarSamaDenganWeb() {
        val c = konteks(SeedData.buatDataAwal(sim))
        // Hasil engine.ts untuk fixture yang sama (cetak 8 Des 2026): waktu titik awal, jumlah titik, persen akhir
        data class Harap(val id: String?, val r: Rentang, val u: Satuan, val n: Int, val awal: String, val persen: Double)
        val harap = listOf(
            Harap(null, Rentang.DARI_PUNCAK, Satuan.USD, 255, "2026-11-05T00:00", -20.5288),
            Harap(null, Rentang.DARI_PUNCAK, Satuan.SOL, 10, "2026-11-15T09:00", -1.7195),
            Harap(null, Rentang.DARI_DASAR, Satuan.USD, 355, "2026-10-17T02:00", 52.8117),
            Harap(null, Rentang.DARI_DASAR, Satuan.SOL, 356, "2026-10-17T00:00", 123.9830),
            Harap("salman", Rentang.DARI_PUNCAK, Satuan.USD, 255, "2026-11-05T00:00", -19.2087),
            Harap("salman", Rentang.DARI_DASAR, Satuan.USD, 16, "2026-11-15T06:00", 3.0595),
            Harap("salman", Rentang.DARI_DASAR, Satuan.SOL, 356, "2026-10-17T00:00", 20.6115)
        )
        for (h in harap) {
            val s = PoolEngine.seriRentang(c, h.r, h.id, h.u)
            val k = PoolEngine.kumulatif(s).last()
            val label = "${h.id} ${h.r} ${h.u}"
            assertEquals(label, h.n, s.titik.size)
            assertEquals(label, h.awal, s.titik[0].waktu.take(16))
            assertEquals(label, h.persen, if (h.u == Satuan.USD) k.persenUsd else k.persenSol, 1e-3)
        }
    }

    @Test
    fun dariPuncakTidakAdaTitikLebihTinggi() {
        val c = konteks(SeedData.buatDataAwal(sim))
        val semua = PoolEngine.seriRentang(c, Rentang.SEMUA, null)
        val s = PoolEngine.seriRentang(c, Rentang.DARI_PUNCAK, null)
        assertEquals(1, s.awal)
        assertTrue(s.titik[0].nav >= semua.titik.maxOf { it.nav } - 1e-9)
        assertTrue(s.titik.all { it.nav <= s.titik[0].nav + 1e-9 })
        val d = PoolEngine.seriRentang(c, Rentang.DARI_DASAR, null)
        assertTrue(d.titik.all { it.nav >= d.titik[0].nav - 1e-9 })
        // grafik saya: untung/rugi sejak puncak tidak pernah positif
        assertTrue(PoolEngine.kumulatif(PoolEngine.seriRentang(c, Rentang.DARI_PUNCAK, "salman")).all { it.ruUsd <= 1e-9 })
    }

    @Test
    fun opsiRentangPuncakDasarMenggantikan7H() {
        val awal = SeedData.buatDataAwal(sim).permintaan
        assertEquals(
            listOf(Rentang.JAM_24, Rentang.DARI_PUNCAK, Rentang.SETORAN_TERAKHIR, Rentang.SEMUA),
            PoolEngine.opsiRentang(awal, "salman", false, Rentang.DARI_PUNCAK)
        )
        val p = awal + tarik("tk1", "salman", "2026-11-11", 50.0)
        assertEquals(
            listOf(Rentang.JAM_24, Rentang.DARI_DASAR, Rentang.TARIK_TERAKHIR, Rentang.SEMUA),
            PoolEngine.opsiRentang(p, "salman", true, Rentang.DARI_DASAR)
        )
        assertEquals("Puncak", Rentang.DARI_PUNCAK.labelTombol)
        assertEquals("Dari Dasar", Rentang.DARI_DASAR.label)
        assertEquals(Rentang.DARI_DASAR, FiturTambahan(titikEkstrem = true, acuanEkstrem = "dasar").rentangEkstrem)
        assertNull(FiturTambahan(acuanEkstrem = "dasar").rentangEkstrem)
    }

    @Test
    fun puncakSekarangDanKeterangan() {
        val satu = PoolEngine.Seri("pool", listOf(t(100.0, 1.0)), 1)
        assertEquals("Sedang di titik tertinggi sepanjang data.", PoolEngine.grafikKosong(satu, Rentang.DARI_PUNCAK, 5))
        assertEquals("Sedang di titik terendah sepanjang data.", PoolEngine.grafikKosong(satu, Rentang.DARI_DASAR, 5))
        val s = PoolEngine.seriRentang(konteks(SeedData.buatDataAwal(sim)), Rentang.DARI_DASAR, null)
        assertNull(PoolEngine.grafikKosong(s, Rentang.DARI_DASAR, 5))
        assertEquals("Dasar 17 Okt 2026, 02.00 WIB", PoolEngine.keteranganEkstrem(s, Rentang.DARI_DASAR))
    }
}
