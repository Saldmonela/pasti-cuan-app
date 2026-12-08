// Daftar pembaruan untuk lembar "Yang baru" (US-15). Tulis dengan bahasa anggota, bukan bahasa teknis.
// Tambah poin baru di ATAS dengan `versi` lebih besar dari semua poin sebelumnya.
import type { Tanggal } from "./types";

export type IkonPembaruan = "skala" | "fitur" | "layar";

export interface PoinPembaruan {
  /** Naik terus; perangkat menyimpan versi terbesar yang sudah dilihat. */
  versi: number;
  tanggal: Tanggal;
  judul: string;
  isi: string;
  ikon: IkonPembaruan;
  /** Poin ini mengarah ke bagian "Fitur tambahan" di Lainnya. */
  keFitur?: boolean;
}

export const PEMBARUAN: PoinPembaruan[] = [
  {
    versi: 3,
    tanggal: "2026-12-08",
    judul: "Untung/rugi total sejak awal",
    isi: "Kalau kamu pernah tarik, kartu \"Dari mana nilai kamu\" kini ikut menghitung hasil yang terkunci saat tarik, jadi angkanya bisa dicocokkan dengan rekap pengelola.",
    ikon: "skala",
  },
  {
    versi: 2,
    tanggal: "2026-12-08",
    judul: "4 fitur tambahan di Lainnya",
    isi: "Rentang Sejak Tarik, rentang dari puncak/dasar, harga SOL, dan nilai dalam rupiah. Semuanya mati sampai kamu nyalakan.",
    ikon: "fitur",
    keFitur: true,
  },
  {
    versi: 1,
    tanggal: "2026-12-08",
    judul: "Lebih rapi di layar kecil",
    isi: "Tombol satuan dan rentang tidak turun baris lagi, dan angka besar tidak terpotong di tengah.",
    ikon: "layar",
  },
];

export interface KelompokPembaruan {
  tanggal: Tanggal;
  poin: PoinPembaruan[];
}

/** Kelompokkan per tanggal, terbaru di atas; di dalam tanggal, urut sesuai daftar (versi terbaru di atas). */
export function kelompokkan(poin: PoinPembaruan[]): KelompokPembaruan[] {
  const urut = [...poin].sort((a, b) => (a.tanggal !== b.tanggal ? (a.tanggal < b.tanggal ? 1 : -1) : b.versi - a.versi));
  const out: KelompokPembaruan[] = [];
  for (const p of urut) {
    const akhir = out.at(-1);
    if (akhir && akhir.tanggal === p.tanggal) akhir.poin.push(p);
    else out.push({ tanggal: p.tanggal, poin: [p] });
  }
  return out;
}

/**
 * Poin yang tampil otomatis (AC-15-01, AC-15-03): semua poin pada tanggal yang punya poin belum dilihat, bukan hanya
 * poin terbaru. Belum pernah melihat sama sekali (`dilihat` null): hanya tanggal terakhir. Kosong bila semua sudah dilihat.
 */
export function pembaruanBaru(semua: PoinPembaruan[], dilihat: number | null): PoinPembaruan[] {
  if (!semua.length) return [];
  if (dilihat === null) {
    const terakhir = semua.reduce((m, p) => (p.tanggal > m ? p.tanggal : m), semua[0].tanggal);
    return semua.filter((p) => p.tanggal === terakhir);
  }
  const tanggalBaru = new Set(semua.filter((p) => p.versi > dilihat).map((p) => p.tanggal));
  return semua.filter((p) => tanggalBaru.has(p.tanggal));
}

export const versiTerbaru = (semua: PoinPembaruan[]) => semua.reduce((m, p) => Math.max(m, p.versi), 0);
