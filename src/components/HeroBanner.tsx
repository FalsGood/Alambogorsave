import { CloudRainWind, Compass, ShieldCheck } from "lucide-react";
import { SPOT_CATEGORIES } from "@/data/spotData";

export function HeroBanner() {
  return (
    <section className="border-b border-stone-200 bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900 text-white">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {SPOT_CATEGORIES.map((category) => (
                <span
                  key={category}
                  className="rounded-full border border-emerald-700/70 bg-emerald-800/50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-100"
                >
                  {category}
                </span>
              ))}
            </div>
            <h2 className="text-xl font-bold leading-snug tracking-tight sm:text-2xl lg:text-[26px]">
              Cek Keamanan Wisata Alam Bogor — Dari Kebun Raya, Curug, Hutan
              Pinus, hingga Kawah &amp; Gua.
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:w-[460px] lg:shrink-0 lg:grid-cols-1">
            <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/10 px-3.5 py-2.5 backdrop-blur-sm">
              <CloudRainWind className="h-4 w-4 shrink-0 text-emerald-300" />
              <span className="text-xs font-medium text-emerald-50">
                Cuaca Titik &amp; Hulu/Ketinggian
              </span>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/10 px-3.5 py-2.5 backdrop-blur-sm">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-300" />
              <span className="text-xs font-medium text-emerald-50">
                Analisis Kendaraan &amp; Rombongan
              </span>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/10 px-3.5 py-2.5 backdrop-blur-sm">
              <Compass className="h-4 w-4 shrink-0 text-emerald-300" />
              <span className="text-xs font-medium text-emerald-50">
                Alternatif Destinasi Cerdas
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
