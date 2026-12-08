"use client";

// Fitur tambahan kartu grafik (US-14): default mati, disimpan di perangkat seperti pengaturan Tampilan.
import { useSyncExternalStore } from "react";

export interface FiturTambahan {
  /** Rentang "Sejak Tarik" (BR-25 a). */
  tarikTerakhir: boolean;
  /** Rentang Dari Puncak / Dari Dasar menggantikan 7H (BR-25 b). */
  titikEkstrem: boolean;
  /** Titik yang dipakai rentang itu, dipilih di menu Lainnya. */
  acuanEkstrem: "puncak" | "dasar";
  /** Baris harga SOL di kartu grafik. */
  hargaSol: boolean;
  /** Padanan rupiah di bawah angka besar (BR-26). */
  rupiah: boolean;
}

const KUNCI = "pasti-cuan-fitur-tambahan";
export const FITUR_MATI: FiturTambahan = { tarikTerakhir: false, titikEkstrem: false, hargaSol: false, rupiah: false, acuanEkstrem: "puncak" };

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
        acuanEkstrem: p.acuanEkstrem === "dasar" ? "dasar" : "puncak",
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

/** Rentang Dari Puncak/Dasar yang menggantikan 7H, atau null bila fiturnya mati. */
export function rentangEkstrem(f: FiturTambahan): "Dari Puncak" | "Dari Dasar" | null {
  return f.titikEkstrem ? (f.acuanEkstrem === "dasar" ? "Dari Dasar" : "Dari Puncak") : null;
}

export function useFitur(): FiturTambahan {
  return useSyncExternalStore(langganan, baca, () => FITUR_MATI);
}
