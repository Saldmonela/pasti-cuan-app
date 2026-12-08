// Padanan rupiah (US-14, BR-26): kurs berlaku per titik & format rupiah.
import { describe, expect, it } from "vitest";
import { rupiah } from "./format";
import { dariFrankfurter, KURS_CONTOH, kursPada } from "./kurs";

const kurs = dariFrankfurter({
  amount: 1,
  base: "USD",
  rates: { "2026-12-07": { IDR: 18375 }, "2026-12-04": { IDR: 18350 }, "2026-12-03": { IDR: 18341 }, rusak: { IDR: 1 }, "2026-12-05": {} },
});

describe("kurs rupiah (BR-26)", () => {
  it("deret Frankfurter diurutkan naik dan entri rusak dibuang", () => {
    expect(kurs.map((k) => k.tanggal)).toEqual(["2026-12-03", "2026-12-04", "2026-12-07"]);
    expect(dariFrankfurter(null)).toEqual([]);
  });

  it("titik memakai kurs terbit terakhir pada atau sebelum tanggal WIB-nya", () => {
    expect(kursPada(kurs, "2026-12-04T10:00:00+07:00")?.idr).toBe(18350);
    // akhir pekan: kurs Jumat
    expect(kursPada(kurs, "2026-12-06T21:00:00+07:00")?.idr).toBe(18350);
    // 6 Des 23.30 UTC = 7 Des 06.30 WIB
    expect(kursPada(kurs, "2026-12-06T23:30:00Z")?.idr).toBe(18375);
    expect(kursPada(kurs, "2026-12-09T08:00:00+07:00")?.idr).toBe(18375);
  });

  it("titik sebelum deret kurs tidak punya padanan", () => {
    expect(kursPada(kurs, "2026-12-02T23:00:00+07:00")).toBeNull();
    expect(kursPada([], "2026-12-07T10:00:00+07:00")).toBeNull();
  });

  it("format rupiah tanpa desimal dengan pemisah ribuan titik", () => {
    expect(rupiah(1034.12 * 18375)).toBe("Rp19.001.955");
    expect(rupiah(-1500.4)).toBe("−Rp1.500");
    expect(rupiah(-0.4)).toBe("Rp0");
  });

  it("kurs contoh prototipe hanya hari kerja dan menutup Nov–Des 2026", () => {
    expect(KURS_CONTOH.kurs.some((k) => k.tanggal === "2026-12-05")).toBe(false);
    expect(kursPada(KURS_CONTOH.kurs, "2026-11-11T07:00:00+07:00")).not.toBeNull();
    for (const k of KURS_CONTOH.kurs) expect(k.idr).toBeGreaterThan(18000);
  });
});
