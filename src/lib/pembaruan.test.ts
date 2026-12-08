// Lembar "Yang baru" (US-15): poin mana yang tampil otomatis.
import { describe, expect, it } from "vitest";
import { kelompokkan, PEMBARUAN, pembaruanBaru, versiTerbaru, type PoinPembaruan } from "./pembaruan";

const p = (versi: number, tanggal: string): PoinPembaruan => ({ versi, tanggal, judul: `v${versi}`, isi: "", ikon: "fitur" });
const daftar = [p(5, "2026-12-10"), p(4, "2026-12-09"), p(3, "2026-12-08"), p(2, "2026-12-08"), p(1, "2026-12-08")];
const versi = (x: PoinPembaruan[]) => x.map((y) => y.versi);

describe("pembaruan (US-15)", () => {
  it("semua poin pada tanggal yang punya poin baru, bukan hanya poin terakhir", () => {
    expect(versi(pembaruanBaru(daftar, 3))).toEqual([5, 4]);
    // poin baru ditambah di tanggal yang sudah pernah dilihat: seluruh tanggal itu tampil lagi
    expect(versi(pembaruanBaru([p(6, "2026-12-08"), ...daftar], 5))).toEqual([6, 3, 2, 1]);
    expect(pembaruanBaru(daftar, 5)).toEqual([]);
  });

  it("belum pernah melihat: hanya tanggal terakhir (AC-15-03)", () => {
    expect(versi(pembaruanBaru(daftar, null))).toEqual([5]);
    expect(versi(pembaruanBaru(daftar.slice(2), null))).toEqual([3, 2, 1]);
    expect(pembaruanBaru([], null)).toEqual([]);
  });

  it("dikelompokkan per tanggal, terbaru di atas", () => {
    const k = kelompokkan(pembaruanBaru(daftar, 1));
    expect(k.map((x) => x.tanggal)).toEqual(["2026-12-10", "2026-12-09", "2026-12-08"]);
    expect(versi(k[2].poin)).toEqual([3, 2, 1]);
    expect(versiTerbaru(daftar)).toBe(5);
  });

  it("daftar asli: versi unik dan poin ke fitur tambahan ada", () => {
    const v = versi(PEMBARUAN);
    expect(new Set(v).size).toBe(v.length);
    // poin terbaru di atas: Lainnya menampilkan tanggal PEMBARUAN[0]
    expect(v).toEqual([...v].sort((a, b) => b - a));
    expect(PEMBARUAN.some((x) => x.keFitur)).toBe(true);
    for (const x of PEMBARUAN) expect(x.isi.length).toBeGreaterThan(0);
  });
});
