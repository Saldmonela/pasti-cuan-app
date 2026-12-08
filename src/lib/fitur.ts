"use client";

// Fitur tambahan kartu grafik (US-14): default mati, disimpan di perangkat seperti pengaturan Tampilan.
import { useSyncExternalStore } from "react";

export interface FiturTambahan {
  /** Rentang "Sejak Tarik" (BR-25 a). */
  tarikTerakhir: boolean;
  /** Persen dari titik tertinggi & terendah (BR-25 b). */
  titikEkstrem: boolean;
  /** Baris harga SOL di kartu grafik. */
  hargaSol: boolean;
  /** Padanan rupiah di bawah angka besar (BR-26). */
  rupiah: boolean;
}

const KUNCI = "pasti-cuan-fitur-tambahan";
export const FITUR_MATI: FiturTambahan = { tarikTerakhir: false, titikEkstrem: false, hargaSol: false, rupiah: false };

let simpanan: FiturTambahan | null = null;
const pendengar = new Set<() => void>();

function baca(): FiturTambahan {
  if (simpanan) return simpanan;
  if (typeof window === "undefined") return FITUR_MATI;
  simpanan = FITUR_MATI;
  try {
    const raw = localStorage.getItem(KUNCI);
    if (raw) {
      const p = JSON.parse(raw) as Partial<FiturTambahan>;
      simpanan = {
        tarikTerakhir: p.tarikTerakhir === true,
        titikEkstrem: p.titikEkstrem === true,
        hargaSol: p.hargaSol === true,
        rupiah: p.rupiah === true,
      };
    }
  } catch {
    /* ignore */
  }
  return simpanan;
}

export function setFitur(patch: Partial<FiturTambahan>) {
  simpanan = { ...baca(), ...patch };
  try {
    localStorage.setItem(KUNCI, JSON.stringify(simpanan));
  } catch {
    /* ignore */
  }
  pendengar.forEach((fn) => fn());
}

function langganan(fn: () => void) {
  pendengar.add(fn);
  return () => {
    pendengar.delete(fn);
  };
}

export function useFitur(): FiturTambahan {
  return useSyncExternalStore(langganan, baca, () => FITUR_MATI);
}
