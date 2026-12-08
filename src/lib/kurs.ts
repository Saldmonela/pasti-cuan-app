// Kurs USD→IDR harian untuk padanan rupiah di kartu grafik (US-14, BR-26). Grafik tetap USD/SOL;
// rupiah hanya keterangan di bawah angka besar. Sumber utama kurs referensi ECB (lewat Frankfurter),
// cadangan harga USDC/IDR CoinGecko bila ECB tidak bisa dihubungi.
import { tambahHari, wibIso } from "./format";

export interface Kurs {
  /** Tanggal kurs "YYYY-MM-DD". ECB tidak terbit di akhir pekan & hari libur. */
  tanggal: string;
  /** Rupiah per 1 US$. */
  idr: number;
}

export type SumberKurs = "ECB" | "CoinGecko" | "Contoh";

export interface DataKurs {
  sumber: SumberKurs;
  /** Urut naik menurut tanggal. */
  kurs: Kurs[];
}

/** Kurs yang berlaku di waktu tertentu: kurs terbit terakhir pada atau sebelum tanggal WIB titik itu (BR-26 c). */
export function kursPada(kurs: Kurs[], waktu: string): Kurs | null {
  const tgl = wibIso(waktu).slice(0, 10);
  let lo = 0;
  let hi = kurs.length - 1;
  let hasil: Kurs | null = null;
  while (lo <= hi) {
    const m = (lo + hi) >> 1;
    if (kurs[m].tanggal <= tgl) {
      hasil = kurs[m];
      lo = m + 1;
    } else hi = m - 1;
  }
  return hasil;
}

/** Ubah balasan Frankfurter `{ rates: { "2026-12-07": { IDR: 18375 } } }` jadi deret kurs urut naik. */
export function dariFrankfurter(json: unknown): Kurs[] {
  const rates = (json as { rates?: Record<string, { IDR?: unknown }> } | null)?.rates;
  if (!rates || typeof rates !== "object") return [];
  return Object.entries(rates)
    .map(([tanggal, r]) => ({ tanggal, idr: Number(r?.IDR) }))
    .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.tanggal) && Number.isFinite(k.idr) && k.idr > 0)
    .sort((a, b) => (a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : 0));
}

/** Kurs contoh untuk mode prototipe & preview statis (tanpa server): hari kerja Sep 2026 s.d. Jan 2027, sekitar Rp18.300. */
export const KURS_CONTOH: DataKurs = (() => {
  const kurs: Kurs[] = [];
  for (let t = "2026-09-01", n = 0; t <= "2027-01-31"; t = tambahHari(t, 1), n++) {
    const hari = new Date(`${t}T00:00:00Z`).getUTCDay();
    if (hari === 0 || hari === 6) continue;
    kurs.push({ tanggal: t, idr: Math.round(18300 + 60 * Math.sin(n / 9) + 25 * Math.sin(n / 2.3)) });
  }
  return { sumber: "Contoh", kurs };
})();

export const NAMA_SUMBER: Record<SumberKurs, string> = {
  ECB: "kurs referensi ECB",
  CoinGecko: "harga USDC/IDR CoinGecko",
  Contoh: "kurs contoh (mode prototipe)",
};
