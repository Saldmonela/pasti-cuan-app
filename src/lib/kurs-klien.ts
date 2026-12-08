"use client";

// Kurs rupiah di perangkat (BR-26): diambil dari /api/kurs hanya saat fitur "Nilai dalam rupiah" aktif,
// disimpan di localStorage supaya tetap tampil saat offline, disegarkan paling sering 1 jam sekali.
import { useEffect, useSyncExternalStore } from "react";
import { KURS_CONTOH, type DataKurs } from "./kurs";
import { IS_PROTOTYPE } from "./store";

export interface KeadaanKurs {
  data: DataKurs | null;
  /** Belum pernah berhasil mengambil kurs (tidak ada cadangan di perangkat). */
  gagal: boolean;
}

const KUNCI = "pasti-cuan-kurs";
const UMUR = 3600_000;
const JEDA_GAGAL = 5 * 60_000;
const KOSONG: KeadaanKurs = { data: null, gagal: false };
const CONTOH: KeadaanKurs = { data: KURS_CONTOH, gagal: false };

let keadaan: KeadaanKurs = KOSONG;
let diambilPada = 0;
let dimuat = false;
let berjalan = false;
const pendengar = new Set<() => void>();

function baca(): KeadaanKurs {
  if (!dimuat && typeof window !== "undefined") {
    dimuat = true;
    try {
      const raw = localStorage.getItem(KUNCI);
      if (raw) {
        const c = JSON.parse(raw) as { data?: DataKurs; pada?: number };
        if (c.data && Array.isArray(c.data.kurs) && c.data.kurs.length) {
          keadaan = { data: c.data, gagal: false };
          diambilPada = Number(c.pada) || 0;
        }
      }
    } catch {
      /* ignore */
    }
  }
  return keadaan;
}

function langganan(fn: () => void) {
  pendengar.add(fn);
  return () => {
    pendengar.delete(fn);
  };
}

async function segarkan() {
  baca();
  if (berjalan || Date.now() - diambilPada < UMUR) return;
  berjalan = true;
  try {
    const res = await fetch("/api/kurs", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as DataKurs;
    if (!Array.isArray(data.kurs) || !data.kurs.length) throw new Error("kurs kosong");
    keadaan = { data, gagal: false };
    diambilPada = Date.now();
    try {
      localStorage.setItem(KUNCI, JSON.stringify({ data, pada: diambilPada }));
    } catch {
      /* ignore */
    }
  } catch {
    // tetap pakai kurs tersimpan bila ada; coba lagi setelah jeda singkat
    keadaan = { data: keadaan.data, gagal: !keadaan.data };
    diambilPada = Date.now() - UMUR + JEDA_GAGAL;
  } finally {
    berjalan = false;
    pendengar.forEach((fn) => fn());
  }
}

/** Kurs untuk padanan rupiah. Mode prototipe memakai kurs contoh tanpa server. */
export function useKurs(aktif: boolean): KeadaanKurs {
  const k = useSyncExternalStore(langganan, baca, () => KOSONG);
  useEffect(() => {
    if (!aktif || IS_PROTOTYPE) return;
    void segarkan();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") void segarkan();
    }, 10 * 60_000);
    return () => clearInterval(id);
  }, [aktif]);
  if (!aktif) return KOSONG;
  return IS_PROTOTYPE ? CONTOH : k;
}
