package id.pasticuan.wallet.domain.engine

/**
 * Daftar pembaruan untuk lembar "Yang baru" (US-15), logika sama dengan src/lib/pembaruan.ts.
 * Daftar poinnya sendiri: hanya pembaruan yang berlaku di Android. Tulis dengan bahasa anggota.
 * Tambah poin baru di ATAS dengan `versi` lebih besar dari semua poin sebelumnya.
 */
object PembaruanEngine {

    enum class Ikon { SKALA, FITUR, LAYAR }

    data class Poin(
        /** Naik terus; perangkat menyimpan versi terbesar yang sudah dilihat. */
        val versi: Int,
        val tanggal: String,
        val judul: String,
        val isi: String,
        val ikon: Ikon,
        /** Poin ini mengarah ke bagian "Fitur tambahan" di Lainnya. */
        val keFitur: Boolean = false
    )

    data class Kelompok(val tanggal: String, val poin: List<Poin>)

    val PEMBARUAN: List<Poin> = listOf(
        Poin(
            versi = 3,
            tanggal = "2026-12-08",
            judul = "Untung/rugi total sejak awal",
            isi = "Kalau kamu pernah tarik, kartu \"Dari mana nilai kamu\" kini ikut menghitung hasil yang terkunci saat tarik, jadi angkanya bisa dicocokkan dengan rekap pengelola.",
            ikon = Ikon.SKALA
        ),
        Poin(
            versi = 2,
            tanggal = "2026-12-08",
            judul = "4 fitur tambahan di Lainnya",
            isi = "Rentang Sejak Tarik, rentang dari puncak/dasar, harga SOL, dan nilai dalam rupiah. Semuanya mati sampai kamu nyalakan.",
            ikon = Ikon.FITUR,
            keFitur = true
        )
    )

    /** Kelompokkan per tanggal, terbaru di atas; di dalam tanggal, versi terbaru di atas. */
    fun kelompokkan(poin: List<Poin>): List<Kelompok> =
        poin.sortedWith(compareByDescending<Poin> { it.tanggal }.thenByDescending { it.versi })
            .groupBy { it.tanggal }
            .map { (t, p) -> Kelompok(t, p) }

    /**
     * Poin yang tampil otomatis (AC-15-01, AC-15-03): semua poin pada tanggal yang punya poin belum dilihat.
     * Belum pernah melihat sama sekali (`dilihat` null): hanya tanggal terakhir. Kosong bila semua sudah dilihat.
     */
    fun pembaruanBaru(semua: List<Poin>, dilihat: Int?): List<Poin> {
        if (semua.isEmpty()) return emptyList()
        if (dilihat == null) {
            val terakhir = semua.maxOf { it.tanggal }
            return semua.filter { it.tanggal == terakhir }
        }
        val tanggalBaru = semua.filter { it.versi > dilihat }.map { it.tanggal }.toSet()
        return semua.filter { it.tanggal in tanggalBaru }
    }

    fun versiTerbaru(semua: List<Poin>): Int = semua.maxOfOrNull { it.versi } ?: 0
}
