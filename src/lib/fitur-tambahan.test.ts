// Fitur tambahan kartu grafik (US-14): rentang Tarik Terakhir, titik tertinggi/terendah (BR-25), harga SOL.
import { describe, expect, it } from "vitest";
import { hitungPool, kumulatif, perubahanHargaSol, seriRentang, terapkanLive, titikAcuan, type Seri, type TitikSeri } from "./engine";
import { ms, MULAI_BACA, semuaTitik, titikEstimasi } from "./onchain";
import { dataAwal, WAKTU_AWAL } from "./seed";
import type { DataPool, Permintaan } from "./types";
import { grafikKosong, keteranganEkstrem, labelRentang, labelTombolRentang, opsiRentang } from "./view";

const near = (a: number, b: number, tol = 0.01) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol + 1e-9);

function konteks(d: DataPool, sekarang = ms(WAKTU_AWAL)) {
  const arus = d.arus.filter((a) => ms(a.waktu) <= sekarang);
  const est = d.estimasi ? titikEstimasi(d.snapshots.filter((x) => x.sumber === "impor"), d.permintaan, MULAI_BACA) : [];
  const titik = [...est.filter((t) => t.ms < MULAI_BACA), ...semuaTitik()].filter((t) => t.ms <= sekarang);
  const resmi = hitungPool(d.anggota, d.snapshots, d.permintaan, d.pengaturan, arus);
  terapkanLive(resmi, d.anggota, d.snapshots, arus, titik, sekarang, d.pengaturan);
  return { h: resmi, anggota: d.anggota, snaps: d.snapshots, permintaan: d.permintaan, arus, titik, sekarang, set: d.pengaturan };
}

const tarik = (id: string, anggotaId: string, tanggal: string, jumlah: number): Permintaan => ({
  id,
  anggotaId,
  jenis: "tarik",
  jumlahUsd: jumlah,
  status: "selesai",
  tanggalEfektif: tanggal,
  jumlahFinalUsd: jumlah,
  sumber: "app",
  dibuatPada: `${tanggal}T07:00:00+07:00`,
});

let jam = 0;
function t(p: Partial<TitikSeri> & { usd: number; nav: number }): TitikSeri {
  jam += 1;
  return {
    ms: jam * 3600_000,
    waktu: new Date(jam * 3600_000).toISOString(),
    harian: false,
    sol: p.usd / (p.harga ?? 100),
    harga: 100,
    arusUsd: 0,
    transaksi: [],
    ...p,
  };
}

describe("rentang Tarik Terakhir (BR-25 a)", () => {
  it("investor: mulai dari penarikan terakhir, penarikan itu tidak dihitung rugi", () => {
    const d = dataAwal();
    d.permintaan.push(tarik("tk1", "salman", "2026-11-11", 50));
    const c = konteks(d);
    const s = seriRentang(c, "Tarik Terakhir", "salman");
    expect(s.awal).toBe(1);
    expect(s.titik[s.awal].waktu.slice(0, 10)).toBe("2026-11-11");
    expect(s.titik[s.awal].arusUsd).toBe(-50);
  });

  it("pool: memakai penarikan siapa pun di pool", () => {
    const d = dataAwal();
    d.permintaan.push(tarik("tk1", "salman", "2026-11-10", 50), tarik("tk2", "rezki", "2026-11-12", 20));
    const s = seriRentang(konteks(d), "Tarik Terakhir", null);
    expect(s.titik[s.awal].waktu.slice(0, 10)).toBe("2026-11-12");
  });

  it("opsiRentang: Tarik Terakhir hanya muncul bila fitur aktif dan sudah ada penarikan selesai", () => {
    const d = dataAwal();
    expect(opsiRentang(d.permintaan, "salman", true)).not.toContain("Tarik Terakhir");
    d.permintaan.push(tarik("tk1", "salman", "2026-11-11", 50));
    expect(opsiRentang(d.permintaan, "salman")).toEqual(["24J", "7H", "Setoran Terakhir", "Semua"]);
    // maksimal 4 tombol: Sejak Tarik menggantikan Sejak Setor (NF-14 c)
    expect(opsiRentang(d.permintaan, "salman", true)).toEqual(["24J", "7H", "Tarik Terakhir", "Semua"]);
    expect(opsiRentang(d.permintaan, "faiz", true)).toEqual(["24J", "7H", "Semua"]);
    expect(opsiRentang(d.permintaan, "rezki", true)).not.toContain("Tarik Terakhir");
    expect(opsiRentang(d.permintaan, null, true)).toContain("Tarik Terakhir");
  });

  it("label rentang diringkas (OQ-18)", () => {
    expect(labelRentang("Setoran Terakhir")).toBe("Sejak Setor");
    expect(labelRentang("Tarik Terakhir")).toBe("Sejak Tarik");
    expect(labelRentang("24J")).toBe("24J");
  });
});

describe("titik tertinggi dan terendah (BR-25 b)", () => {
  it("pool: memakai NAV, sehingga penarikan tidak menjadi titik terendah", () => {
    // 1000 unit. Titik 3: tarik $600 pada NAV 1,15 -> isi wallet $550 (saldo mentah terendah, tapi bukan rugi)
    const s: Seri = {
      jenis: "pool",
      awal: 1,
      titik: [
        t({ usd: 1000, nav: 1.0 }),
        t({ usd: 1100, nav: 1.1 }),
        t({ usd: 1200, nav: 1.2 }),
        t({ usd: 550, nav: 1.15, arusUsd: -600 }),
        t({ usd: 564.35, nav: 1.18 }),
      ],
    };
    const a = titikAcuan(s, 0, "USD")!;
    expect(a.tertinggi.idx).toBe(2);
    near(a.tertinggi.persen, (1.18 / 1.2 - 1) * 100);
    near(a.tertinggi.jumlah, -35.65);
    expect(a.terendah.idx).toBe(0);
    near(a.terendah.persen, 18);
    near(a.terendah.jumlah, 164.35);
    expect(a.tertinggi.sekarang).toBe(false);
  });

  it("pool SOL: memakai NAV SOL (NAV / harga)", () => {
    const s: Seri = {
      jenis: "pool",
      awal: 1,
      titik: [t({ usd: 1000, nav: 1.0, harga: 100 }), t({ usd: 1000, nav: 1.0, harga: 50 }), t({ usd: 1100, nav: 1.1, harga: 100 })],
    };
    const a = titikAcuan(s, 0, "SOL")!;
    // NAV SOL: 0,01 / 0,02 / 0,011 -> tertinggi di titik 1 walau NAV USD-nya terendah
    expect(a.tertinggi.idx).toBe(1);
    near(a.tertinggi.persen, (0.011 / 0.02 - 1) * 100);
  });

  it("saya: memakai untung/rugi kumulatif, setoran tidak menjadi titik tertinggi", () => {
    const s: Seri = {
      jenis: "saya",
      awal: 1,
      titik: [
        t({ usd: 100, nav: 1 }),
        t({ usd: 110, nav: 1 }),
        t({ usd: 215, nav: 1, arusUsd: 100 }),
        t({ usd: 200, nav: 1 }),
        t({ usd: 205, nav: 1 }),
      ],
    };
    const k = kumulatif(s).map((x) => Math.round(x.ruUsd * 100) / 100);
    expect(k).toEqual([0, 10, 15, 0, 5]);
    const a = titikAcuan(s, 0, "USD")!;
    expect(a.tertinggi.idx).toBe(2);
    near(a.tertinggi.persen, (-10 / 215) * 100);
    near(a.tertinggi.jumlah, -10);
    // untung/rugi 0 di titik 0 dan 3: dipakai yang paling akhir
    expect(a.terendah.idx).toBe(3);
    near(a.terendah.persen, 2.5);
  });

  it("saya: setoran sesudah titik acuan ikut menjadi pembagi persen", () => {
    const s: Seri = {
      jenis: "saya",
      awal: 1,
      titik: [t({ usd: 100, nav: 1 }), t({ usd: 120, nav: 1 }), t({ usd: 110, nav: 1 }), t({ usd: 210, nav: 1, arusUsd: 100 })],
    };
    const a = titikAcuan(s, 0, "USD")!;
    expect(a.tertinggi.idx).toBe(1);
    // untung/rugi 20 -> 10, pembagi = nilai di titik tertinggi 120 + setoran sesudahnya 100
    near(a.tertinggi.persen, (-10 / 220) * 100);
  });

  it("titik sekarang adalah titik tertinggi", () => {
    const s: Seri = { jenis: "pool", awal: 1, titik: [t({ usd: 100, nav: 1 }), t({ usd: 90, nav: 0.9 }), t({ usd: 120, nav: 1.2 })] };
    const a = titikAcuan(s, 0, "USD")!;
    expect(a.tertinggi.sekarang).toBe(true);
    expect(a.tertinggi.persen).toBe(0);
    expect(a.terendah.idx).toBe(1);
  });

  it("hanya mencari di titik yang tampil, dan butuh minimal 2 titik", () => {
    const s: Seri = { jenis: "pool", awal: 2, titik: [t({ usd: 500, nav: 5 }), t({ usd: 100, nav: 1 }), t({ usd: 110, nav: 1.1 })] };
    expect(titikAcuan(s, 1, "USD")!.tertinggi.idx).toBe(2);
    expect(titikAcuan(s, 2, "USD")).toBeNull();
  });
});

describe("perubahan harga SOL (US-14 poin 3)", () => {
  it("dari pembanding awal rentang sampai titik yang tampil", () => {
    const s: Seri = {
      jenis: "pool",
      awal: 1,
      titik: [t({ usd: 1, nav: 1, harga: 80 }), t({ usd: 1, nav: 1, harga: 88 }), t({ usd: 1, nav: 1, harga: 76 })],
    };
    near(perubahanHargaSol(s, 2), -5);
    near(perubahanHargaSol(s, 1), 10);
  });
});

describe("rentang Dari Puncak / Dari Dasar (BR-25 b)", () => {
  const c = konteks(dataAwal());
  const eps = 1e-9;

  // waktu setor/tarik terakhir: transfer onchain (pool) atau transaksi selesai milik anggota
  const arusTerakhir = (id: string | null) =>
    id
      ? Math.max(...c.permintaan.filter((p) => p.anggotaId === id && p.status === "selesai").map((p) => ms(p.waktuEfektif ?? `${p.tanggalEfektif}T08:00:00+07:00`)))
      : Math.max(...c.arus.filter((a) => a.status === "belum" || a.status === "dicocokkan").map((a) => ms(a.waktu)));
  const tanpaLompatan = (s: Seri) => {
    for (const t of s.titik.slice(1)) expect(Math.abs(t.arusUsd)).toBeLessThan(0.005);
  };

  it("pool: puncak dicari sejak transaksi terakhir, grafik tanpa lompatan setor/tarik (OQ-20)", () => {
    const s = seriRentang(c, "Dari Puncak", null);
    expect(s.awal).toBe(1);
    expect(s.titik.length).toBeGreaterThan(1);
    expect(s.titik[0].ms).toBeGreaterThanOrEqual(arusTerakhir(null));
    const puncak = s.titik[0].nav;
    for (const t of s.titik) expect(t.nav).toBeLessThanOrEqual(puncak + eps);
    tanpaLompatan(s);
    // persen rentang = NAV sekarang / NAV puncak − 1
    near(kumulatif(s).at(-1)!.persenUsd, (s.titik.at(-1)!.nav / puncak - 1) * 100, 1e-6);
  });

  it("pool: Dari Dasar juga sejak transaksi terakhir", () => {
    const s = seriRentang(c, "Dari Dasar", null);
    expect(s.titik[0].ms).toBeGreaterThanOrEqual(arusTerakhir(null));
    for (const t of s.titik) expect(t.nav).toBeGreaterThanOrEqual(s.titik[0].nav - eps);
    tanpaLompatan(s);
  });

  it("saya: puncak tidak jatuh sebelum setor/tarik terakhir milik sendiri", () => {
    const s = seriRentang(c, "Dari Puncak", "salman");
    expect(s.titik[0].ms).toBeGreaterThanOrEqual(arusTerakhir("salman"));
    tanpaLompatan(s);
  });

  it("tanpa transaksi sesudah data pertama (Faiz): dicari dari seluruh data", () => {
    const semua = seriRentang(c, "Semua", "faiz");
    const ru = kumulatif(semua).map((k) => k.ruUsd);
    const iMax = ru.lastIndexOf(Math.max(...ru));
    const s = seriRentang(c, "Dari Puncak", "faiz");
    expect(Math.abs(s.titik[0].ms - semua.titik[iMax].ms)).toBeLessThanOrEqual(6 * 3600_000);
    for (const k of kumulatif(s)) expect(k.ruUsd).toBeLessThanOrEqual(eps);
  });

  it("pool SOL: puncak dicari dari NAV dalam SOL", () => {
    const s = seriRentang(c, "Dari Puncak", null, "SOL");
    const nSol = (t: TitikSeri) => t.nav / t.harga;
    for (const t of s.titik) expect(nSol(t)).toBeLessThanOrEqual(nSol(s.titik[0]) + eps);
  });

  it("saya: untung/rugi sejak puncak tidak pernah positif, sejak dasar tidak pernah negatif", () => {
    const p = kumulatif(seriRentang(c, "Dari Puncak", "salman"));
    const d = kumulatif(seriRentang(c, "Dari Dasar", "salman"));
    for (const k of p) expect(k.ruUsd).toBeLessThanOrEqual(eps);
    for (const k of d) expect(k.ruUsd).toBeGreaterThanOrEqual(-eps);
  });

  it("opsiRentang: Puncak/Dasar menggantikan 7H, tetap paling banyak 4 tombol", () => {
    const d = dataAwal();
    expect(opsiRentang(d.permintaan, "salman", false, "Dari Puncak")).toEqual(["24J", "Dari Puncak", "Setoran Terakhir", "Semua"]);
    d.permintaan.push(tarik("tk1", "salman", "2026-11-11", 50));
    expect(opsiRentang(d.permintaan, "salman", true, "Dari Dasar")).toEqual(["24J", "Dari Dasar", "Tarik Terakhir", "Semua"]);
    expect(opsiRentang(d.permintaan, "salman", true)).toContain("7H");
  });

  it("titik sekarang adalah puncaknya: pesan pengganti grafik dan keterangan titik awal", () => {
    const satu: Seri = { jenis: "pool", titik: [t({ usd: 100, nav: 1 })], awal: 1 };
    expect(grafikKosong(satu, "Dari Puncak", 5)).toBe("Sedang di titik tertinggi sepanjang data.");
    expect(grafikKosong(satu, "Dari Dasar", 5)).toBe("Sedang di titik terendah sepanjang data.");
    const s = seriRentang(c, "Dari Puncak", null);
    expect(grafikKosong(s, "Dari Puncak", 5)).toBeNull();
    expect(keteranganEkstrem(s, "Dari Puncak")).toMatch(/^Puncak \d+ \w+ 2026, \d{2}\.\d{2} WIB$/);
    expect(labelTombolRentang("Dari Puncak")).toBe("Puncak");
    expect(labelRentang("Dari Dasar")).toBe("Dari Dasar");
  });
});

describe("untung/rugi total & terealisasi (BR-27)", () => {
  it("total = nilai bersih + ditarik − disetor = posisi sekarang + terealisasi", () => {
    const d = dataAwal();
    const sebelum = konteks(d).h.posisi.find((p) => p.id === "salman")!;
    expect(sebelum.ditarikUsd).toBe(0);
    expect(sebelum.untungTerealisasiUsd).toBe(0);
    near(sebelum.untungTotalUsd, sebelum.profitUsd, 1e-9);

    d.permintaan.push(tarik("tk1", "salman", "2026-11-11", 50));
    const h = konteks(d).h;
    const p = h.posisi.find((x) => x.id === "salman")!;
    const disetor = d.permintaan
      .filter((x) => x.anggotaId === "salman" && x.status === "selesai" && x.jenis === "setor")
      .reduce((a, x) => a + x.jumlahFinalUsd!, 0);
    expect(p.ditarikUsd).toBe(50);
    near(p.untungTotalUsd, p.netUsd + 50 - disetor, 1e-6);
    near(p.untungTotalUsd, p.profitUsd + p.untungTerealisasiUsd, 1e-6);
    // terealisasi = W − modal yang ikut keluar
    near(p.untungTerealisasiUsd, 50 - (disetor - p.modalUsd), 1e-6);
  });
});
