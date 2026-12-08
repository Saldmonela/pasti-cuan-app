package id.pasticuan.wallet.domain.engine

import id.pasticuan.wallet.domain.model.DataKurs
import id.pasticuan.wallet.domain.model.Kurs
import id.pasticuan.wallet.domain.util.Formatters
import java.time.DayOfWeek
import java.time.LocalDate
import kotlin.math.sin

/** Paritas src/lib/kurs.ts: padanan rupiah di kartu grafik (US-14, BR-26). Grafik tetap USD/SOL. */
object KursEngine {

    /** Kurs yang berlaku di waktu tertentu: kurs terbit terakhir pada atau sebelum tanggal WIB titik itu (BR-26 c). */
    fun kursPada(kurs: List<Kurs>, waktu: String): Kurs? {
        val tgl = Formatters.wibIso(waktu).take(10)
        var lo = 0
        var hi = kurs.size - 1
        var hasil: Kurs? = null
        while (lo <= hi) {
            val m = (lo + hi) ushr 1
            if (kurs[m].tanggal <= tgl) {
                hasil = kurs[m]
                lo = m + 1
            } else {
                hi = m - 1
            }
        }
        return hasil
    }

    /** Kurs contoh untuk mode simulasi: hari kerja Sep 2026 s.d. Jan 2027, sekitar Rp18.300 (sama dengan web). */
    val KURS_CONTOH: DataKurs by lazy {
        val kurs = mutableListOf<Kurs>()
        var t = LocalDate.parse("2026-09-01")
        val akhir = LocalDate.parse("2027-01-31")
        var n = 0
        while (!t.isAfter(akhir)) {
            if (t.dayOfWeek != DayOfWeek.SATURDAY && t.dayOfWeek != DayOfWeek.SUNDAY) {
                kurs += Kurs(t.toString(), Math.round(18300 + 60 * sin(n / 9.0) + 25 * sin(n / 2.3)).toDouble())
            }
            t = t.plusDays(1)
            n++
        }
        DataKurs("Contoh", kurs)
    }

    fun namaSumber(sumber: String): String = when (sumber) {
        "ECB" -> "kurs referensi ECB"
        "CoinGecko" -> "harga USDC/IDR CoinGecko"
        "Contoh" -> "kurs contoh (mode simulasi)"
        else -> "kurs $sumber"
    }
}
