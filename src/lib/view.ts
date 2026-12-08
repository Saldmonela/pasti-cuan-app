// Penyusun data tampilan dari hasil mesin hitung.
import type { Seri, TitikSeri } from "./engine";
import { tanggal, usd, waktu } from "./format";
import { RENTANG, type Permintaan, type Rentang } from "./types";

export const pendek = (r: Rentang) => r === "24J" || r === "7H";

/**
 * Opsi rentang grafik, maksimal 4 tombol supaya muat 1 baris di layar sempit (NF-14 c).
 * `ekstrem` (Dari Puncak atau Dari Dasar, BR-25 b) menggantikan 7H di posisi yang sama.
 * "Setoran Terakhir" hanya tampil bila sudah setor lebih dari 1 kali (kalau 1x sama dengan Semua).
 * "Tarik Terakhir" tampil bila fitur tambahannya aktif dan sudah ada penarikan selesai, dan menggantikan
 * "Setoran Terakhir" di posisi yang sama (US-14, BR-25 a).
 */
export function opsiRentang(
  permintaan: Permintaan[],
  anggotaId: string | null,
  tarikAktif = false,
  ekstrem: "Dari Puncak" | "Dari Dasar" | null = null,
): Rentang[] {
  const jumlah = (jenis: "setor" | "tarik") =>
    permintaan.filter((p) => p.status === "selesai" && p.jenis === jenis && (!anggotaId || p.anggotaId === anggotaId)).length;
  const tarik = tarikAktif && jumlah("tarik") > 0;
  const setor = !tarik && jumlah("setor") > 1;
  return RENTANG.filter((r) => {
    if (r === "Setoran Terakhir") return setor;
    if (r === "Tarik Terakhir") return tarik;
    if (r === "7H") return !ekstrem;
    if (r === "Dari Puncak" || r === "Dari Dasar") return r === ekstrem;
    return true;
  });
}

/** Label tombol rentang, diringkas supaya muat di layar sempit (OQ-18, NF-14 c). */
export function labelRentang(r: Rentang): string {
  return r === "Setoran Terakhir" ? "Sejak Setor" : r === "Tarik Terakhir" ? "Sejak Tarik" : r;
}

/** Teks tombol rentang: Dari Puncak/Dasar cukup "Puncak"/"Dasar" supaya 4 tombol muat di layar 320 px (NF-14 c). */
export function labelTombolRentang(r: Rentang): string {
  return r === "Dari Puncak" ? "Puncak" : r === "Dari Dasar" ? "Dasar" : labelRentang(r);
}

/** Keterangan titik awal rentang Dari Puncak/Dasar, contoh "Puncak 3 Des 2026, 14.30 WIB" (US-14 poin 2). */
export function keteranganEkstrem(s: Seri, r: Rentang): string | null {
  if (!ekstrem(r) || s.titik.length < 2) return null;
  return `${r === "Dari Puncak" ? "Puncak" : "Dasar"} ${labelWaktu(s.titik[0])}`;
}

/** Rentang yang mulai dari titik puncak/dasar seluruh data (BR-25 b). */
export const ekstrem = (r: Rentang) => r === "Dari Puncak" || r === "Dari Dasar";

/**
 * Indeks titik pertama yang digambar: rentang pendek ikut menampilkan titik pembanding di awal, begitu juga
 * Dari Puncak/Dasar karena pembandingnya adalah titik puncak/dasar itu sendiri.
 */
export function awalTampil(s: Seri, r: Rentang): number {
  return pendek(r) || ekstrem(r) ? Math.max(0, s.awal - 1) : s.awal;
}

/** Titik harian memakai tanggal; titik nilai memakai jam (BR-23 c). */
export const labelWaktu = (p: TitikSeri) => (p.harian ? tanggal(p.waktu) : waktu(p.waktu));

/**
 * Chip transaksi di titik yang disentuh (BR-23 e). Pool menyebut nama: "Tarik: Belum dicocokkan US$731,51".
 * Grafik saya cukup jumlahnya: "Setoran US$525,00".
 */
export function chipTransaksi(p: TitikSeri, jenis: Seri["jenis"]): string[] {
  const label = (j: "setor" | "tarik") => (j === "setor" ? "Setoran" : "Tarik");
  const est = p.estimasi ? ["Estimasi dari harga pasar per jam"] : [];
  if (jenis === "saya") return [...est, ...p.transaksi.map((x) => `${label(x.jenis)} ${usd(x.jumlahUsd)}`)];
  return [
    ...est,
    ...(["setor", "tarik"] as const).flatMap((j) => {
      const t = p.transaksi.filter((x) => x.jenis === j);
      return t.length ? [`${label(j)}: ${t.map((x) => `${x.nama} ${usd(x.jumlahUsd)}`).join(", ")}`] : [];
    }),
  ];
}

/** Keterangan kecil di bawah grafik yang memuat titik estimasi (BR-24), contoh "Sebelum 14 Nov 2026: estimasi per jam". */
export function keteranganEstimasi(s: Seri, r: Rentang): string | null {
  if (!s.estimasiSampai || !s.titik.slice(awalTampil(s, r)).some((p) => p.estimasi)) return null;
  return `Sebelum ${tanggal(new Date(s.estimasiSampai + 7 * 3600_000).toISOString())}: estimasi per jam`;
}

/** Pesan grafik kosong: harian butuh 2 snapshot, 24J butuh 2 titik nilai (sekitar 10 menit). */
export function grafikKosong(s: Seri, r: Rentang, jumlahHarian: number): string | null {
  if (r === "24J") return s.titik.length - awalTampil(s, r) < 2 ? "Grafik 24 jam muncul setelah ada data 10 menit." : null;
  if (jumlahHarian < 2) return "Grafik muncul setelah ada data 2 hari.";
  // Titik sekarang adalah puncak/dasar itu sendiri (AC-14-03)
  if (ekstrem(r) && s.titik.length < 2) {
    return `Sedang di titik ${r === "Dari Puncak" ? "tertinggi" : "terendah"} sepanjang data.`;
  }
  return null;
}

export const WARNA_PORSI = ["var(--share-1)", "var(--share-2)", "var(--share-3)", "var(--share-4)"];
