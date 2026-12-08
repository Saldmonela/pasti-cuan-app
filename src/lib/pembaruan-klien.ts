"use client";

// Status lembar "Yang baru" (US-15) di perangkat: versi terakhir yang dilihat, buka riwayat dari Lainnya,
// dan permintaan membuka accordion Fitur tambahan setelah pindah ke Lainnya.
import { useSyncExternalStore } from "react";

const KUNCI = "pasti-cuan-pembaruan-dilihat";
/** Penanda belum terbaca (render server): lembar jangan muncul sebelum localStorage dibaca. */
export const BELUM_DIBACA = -1;

let dilihat: number | null | undefined;
let riwayat = false;
let mintaFitur = 0;
let mintaFiturDilayani = 0;
const pendengar = new Set<() => void>();
const kabari = () => pendengar.forEach((fn) => fn());

function langganan(fn: () => void) {
  pendengar.add(fn);
  return () => {
    pendengar.delete(fn);
  };
}

function bacaDilihat(): number | null {
  if (dilihat !== undefined) return dilihat;
  dilihat = null;
  try {
    const n = Number(localStorage.getItem(KUNCI));
    if (n > 0) dilihat = n;
  } catch {
    /* ignore */
  }
  return dilihat;
}

/** Versi terbesar yang sudah dilihat; null bila belum pernah; BELUM_DIBACA saat render server. */
export const useDilihat = () => useSyncExternalStore(langganan, bacaDilihat, () => BELUM_DIBACA);

export function tandaiDilihat(versi: number) {
  if ((bacaDilihat() ?? 0) >= versi) return;
  dilihat = versi;
  try {
    localStorage.setItem(KUNCI, String(versi));
  } catch {
    /* ignore */
  }
  kabari();
}

/** Lembar berisi semua riwayat, dibuka dari baris "Yang baru" di Lainnya (AC-15-02). */
export const useRiwayat = () => useSyncExternalStore(langganan, () => riwayat, () => false);
export function setRiwayat(v: boolean) {
  riwayat = v;
  kabari();
}

/** Minta Lainnya membuka accordion Fitur tambahan (tombol "Lihat fitur" di lembar). */
export function mintaBukaFitur() {
  mintaFitur++;
  kabari();
}
export const useMintaFitur = () => useSyncExternalStore(langganan, () => mintaFitur, () => 0);
/** Ada permintaan yang belum dilayani Lainnya (dibaca saat halaman dipasang). */
export const adaMintaFitur = () => mintaFitur > mintaFiturDilayani;
/** Dipanggil Lainnya setelah membuka accordion, supaya kunjungan berikutnya tidak ikut membukanya. */
export function layaniMintaFitur() {
  mintaFiturDilayani = mintaFitur;
}
