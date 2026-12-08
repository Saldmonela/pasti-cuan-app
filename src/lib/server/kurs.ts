// Pengambil kurs USD→IDR di server (BR-26). Tidak disimpan di database: hasil fetch di-cache Next.js
// (Data Cache, revalidate) supaya semua anggota memakai 1 panggilan ke penyedia kurs per jam.
import { ApiError } from "./auth";
import { dariFrankfurter, type DataKurs } from "@/lib/kurs";

const FRANKFURTER = "https://api.frankfurter.dev/v1";
const COINGECKO = "https://api.coingecko.com/api/v3/simple/price?ids=usd-coin&vs_currencies=idr";

/** Awal deret: tanggal 1, 13 bulan lalu. Dibulatkan ke awal bulan supaya URL (kunci cache) tetap sebulan penuh. */
function awalDeret(sekarang = new Date()): string {
  const d = new Date(Date.UTC(sekarang.getUTCFullYear(), sekarang.getUTCMonth() - 13, 1));
  return d.toISOString().slice(0, 10);
}

async function ambilJson(url: string, revalidate: number): Promise<unknown> {
  const res = await fetch(url, { next: { revalidate }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function ambilKurs(): Promise<DataKurs> {
  try {
    const kurs = dariFrankfurter(await ambilJson(`${FRANKFURTER}/${awalDeret()}..?base=USD&symbols=IDR`, 3600));
    if (kurs.length) return { sumber: "ECB", kurs };
  } catch {
    /* lanjut ke cadangan */
  }
  try {
    const json = (await ambilJson(COINGECKO, 600)) as { "usd-coin"?: { idr?: unknown } };
    const idr = Number(json["usd-coin"]?.idr);
    if (Number.isFinite(idr) && idr > 0) {
      const hariIni = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
      // Cadangan hanya punya kurs hari ini: titik sebelum hari ini tidak diberi padanan rupiah (BR-26 c).
      return { sumber: "CoinGecko", kurs: [{ tanggal: hariIni, idr }] };
    }
  } catch {
    /* keduanya gagal */
  }
  throw new ApiError(502, "ATURAN_BISNIS", "Kurs rupiah belum bisa diambil. Coba lagi nanti.");
}
