"use client";

// Lembar "Yang baru" (US-15): muncul sekali setelah ada pembaruan, bisa dibuka lagi dari Lainnya.
import { usePathname, useRouter } from "next/navigation";
import { IconAdjustmentsHorizontal, IconDeviceMobile, IconScale } from "@tabler/icons-react";
import { tanggal } from "@/lib/format";
import { type IkonPembaruan, kelompokkan, PEMBARUAN, pembaruanBaru, versiTerbaru } from "@/lib/pembaruan";
import { BELUM_DIBACA, mintaBukaFitur, setRiwayat, tandaiDilihat, useDilihat, useRiwayat } from "@/lib/pembaruan-klien";
import { Sheet } from "./ui";

const IKON: Record<IkonPembaruan, typeof IconScale> = {
  skala: IconScale,
  fitur: IconAdjustmentsHorizontal,
  layar: IconDeviceMobile,
};

/** `tahan`: jangan muncul otomatis di halaman ini (alur setor/tarik yang butuh fokus). */
export default function YangBaru({ tahan }: { tahan: boolean }) {
  const dilihat = useDilihat();
  const riwayat = useRiwayat();
  const router = useRouter();
  const path = usePathname();

  const baru = dilihat === BELUM_DIBACA ? [] : pembaruanBaru(PEMBARUAN, dilihat);
  const buka = riwayat || (!tahan && baru.length > 0);
  const kelompok = kelompokkan(riwayat ? PEMBARUAN : baru);
  const adaFitur = kelompok.some((k) => k.poin.some((p) => p.keFitur));

  const tutup = () => {
    tandaiDilihat(versiTerbaru(PEMBARUAN));
    setRiwayat(false);
  };

  return (
    <Sheet buka={buka} onTutup={tutup} judul="Yang baru">
      <div className="yb">
        {kelompok.map((k) => (
          <section key={k.tanggal} aria-label={`Pembaruan ${tanggal(k.tanggal)}`}>
            <p className="yb-tgl">{tanggal(k.tanggal)}</p>
            <ul>
              {k.poin.map((p) => {
                const Ikon = IKON[p.ikon];
                return (
                  <li key={p.versi}>
                    <span className="ico-dot">
                      <Ikon size={18} aria-hidden="true" />
                    </span>
                    <span className="t">
                      <span>{p.judul}</span>
                      <small>{p.isi}</small>
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      {adaFitur ? (
        <div className="btn-row">
          <button
            type="button"
            className="btn ton"
            onClick={() => {
              tutup();
              mintaBukaFitur();
              if (path !== "/lainnya") router.push("/lainnya");
            }}
          >
            Lihat fitur
          </button>
          <button type="button" className="btn pri" onClick={tutup}>
            Mengerti
          </button>
        </div>
      ) : (
        <button type="button" className="btn pri block" onClick={tutup}>
          Mengerti
        </button>
      )}
    </Sheet>
  );
}
