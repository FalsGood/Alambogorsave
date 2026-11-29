"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Backpack,
  Car,
  Check,
  CheckCircle2,
  Clock,
  CloudRain,
  Compass,
  Copy,
  Droplets,
  ExternalLink,
  HeartPulse,
  Loader2,
  MapPin,
  Mountain,
  Navigation,
  PhoneCall,
  RefreshCw,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Thermometer,
  Wind,
} from "lucide-react";
import type { BogorSpot } from "@/data/spotData";
import type {
  AnalyzeResponse,
  LocationStatus,
  SafetyStatus,
} from "@/types/safety";

interface SafetyDashboardProps {
  selectedSpot: BogorSpot;
  result: AnalyzeResponse | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

const STATUS_STYLES: Record<
  SafetyStatus,
  {
    badge: string;
    border: string;
    bg: string;
    scoreColor: string;
    icon: typeof ShieldCheck;
  }
> = {
  AMAN: {
    badge: "bg-emerald-800 text-white",
    border: "border-emerald-200",
    bg: "bg-gradient-to-br from-emerald-50/90 to-white",
    scoreColor: "text-emerald-800",
    icon: ShieldCheck,
  },
  WASPADA: {
    badge: "bg-amber-600 text-white",
    border: "border-amber-200",
    bg: "bg-gradient-to-br from-amber-50/90 to-white",
    scoreColor: "text-amber-600",
    icon: AlertTriangle,
  },
  "TUNDA KUNJUNGAN": {
    badge: "bg-rose-600 text-white",
    border: "border-rose-200",
    bg: "bg-gradient-to-br from-rose-50/90 to-white",
    scoreColor: "text-rose-600",
    icon: ShieldAlert,
  },
};

interface EmergencyFacilityInfo {
  regionLabel: string;
  medicalFacility: string;
  policeOrSar: string;
}

function getEmergencyFacilityInfo(area: string): EmergencyFacilityInfo {
  const lower = area.toLowerCase();
  if (lower.includes("sentul") || lower.includes("babakan madang")) {
    return {
      regionLabel: "Koridor Sentul & Babakan Madang",
      medicalFacility: "RS EMC Sentul / Puskesmas Babakan Madang",
      policeOrSar: "Polsek Babakan Madang & Posko SAR Sentul",
    };
  }
  if (
    lower.includes("pamijahan") ||
    lower.includes("salak") ||
    lower.includes("gunung bunder") ||
    lower.includes("tamansari") ||
    lower.includes("cijeruk")
  ) {
    return {
      regionLabel: "Koridor Gunung Salak / Pamijahan / Tamansari",
      medicalFacility: "Puskesmas Pamijahan / Puskesmas Tamansari / RSUD Leuwiliang",
      policeOrSar: "Posko Ranger TNGHS & Polsek Pamijahan / Tamansari",
    };
  }
  if (lower.includes("cisarua") || lower.includes("puncak")) {
    return {
      regionLabel: "Koridor Puncak & Cisarua",
      medicalFacility: "RSPG Cisarua / RSUD Ciawi",
      policeOrSar: "Polsek Cisarua & Posko Lantas Gadog–Puncak",
    };
  }
  return {
    regionLabel: "Koridor Bogor Tengah & Bogor Barat",
    medicalFacility: "RSUD Kota Bogor / PMI Kota Bogor",
    policeOrSar: "Polsek Bogor Tengah / Barat & BPBD Kota Bogor",
  };
}

interface LocationMatchBannerProps {
  spot: BogorSpot;
  locationStatus: LocationStatus;
  resolvedLabel?: string;
  locationNote?: string;
}

function LocationMatchBanner({
  spot,
  locationStatus,
  resolvedLabel,
  locationNote,
}: LocationMatchBannerProps) {
  if (locationStatus === "fallback_bogor") {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-950">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
            <AlertTriangle className="h-3 w-3" />
            Lokasi Spesifik Tidak Ditemukan — Pakai Acuan Bogor (Cek Ejaan)
          </span>
          <span className="font-mono text-[11px] text-amber-800">
            {spot.coords.lat.toFixed(4)}, {spot.coords.lon.toFixed(4)}
          </span>
        </div>
        <p className="mt-1.5 leading-relaxed text-amber-900">
          {locationNote ??
            "Lokasi spesifik tidak ditemukan di peta Bogor, sehingga koordinat acuan umum Bogor digunakan."}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-800 px-2.5 py-0.5 text-[11px] font-bold text-white">
          <CheckCircle2 className="h-3 w-3" />
          Lokasi Terdeteksi di Bogor
        </span>
        <span className="font-mono text-[11px] text-emerald-800">
          {spot.coords.lat.toFixed(4)}, {spot.coords.lon.toFixed(4)}
        </span>
      </div>
      {resolvedLabel && (
        <p className="mt-1.5 text-[11px] leading-relaxed text-emerald-900">
          Cocok dengan: <span className="font-medium">{resolvedLabel}</span>
        </p>
      )}
    </div>
  );
}

interface SpotMapPreviewProps {
  spot: BogorSpot;
}

function SpotMapPreview({ spot }: SpotMapPreviewProps) {
  const mapQuery = encodeURIComponent(`${spot.name} Bogor`);
  const embedUrl = `https://maps.google.com/maps?q=${mapQuery}&z=14&output=embed`;
  const directionsUrl = spot.id.startsWith("custom")
    ? `https://www.google.com/maps/dir/?api=1&destination=${mapQuery}`
    : `https://www.google.com/maps/dir/?api=1&destination=${spot.coords.lat},${spot.coords.lon}`;

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
        <iframe
          title={`Peta lokasi ${spot.name}`}
          src={embedUrl}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-52 w-full border-0 sm:h-60"
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-slate-500">
          Koordinat: {spot.coords.lat.toFixed(4)}, {spot.coords.lon.toFixed(4)}
        </span>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-700 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-800 hover:text-white"
        >
          <Navigation className="h-3.5 w-3.5" />
          Buka Rute di Google Maps
        </a>
      </div>
    </div>
  );
}

const LOADING_STEPS = [
  "Mengambil data cuaca titik & hulu...",
  "Mengevaluasi risiko jalur, kendaraan & rombongan...",
  "Menyusun checklist keamanan & alternatif Bogor...",
] as const;

function LoadingProgressCard() {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % LOADING_STEPS.length);
    }, 1200);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6 shadow-xs">
        <div className="flex items-center gap-3">
          <Loader2 className="h-5 w-5 shrink-0 animate-spin text-emerald-700" />
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
              AI Safety Ranger sedang bekerja
            </p>
            <p className="mt-0.5 text-sm font-bold text-slate-900">
              {LOADING_STEPS[stepIndex]}
            </p>
          </div>
        </div>
        <div className="mt-4 flex gap-1.5">
          {LOADING_STEPS.map((_, idx) => (
            <div
              key={idx}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                idx <= stepIndex ? "bg-emerald-700" : "bg-emerald-200"
              }`}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-24 animate-pulse rounded-2xl border border-stone-200 bg-white p-4"
          >
            <div className="h-3 w-24 rounded bg-stone-200" />
            <div className="mt-3 h-6 w-16 rounded bg-stone-200" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {[1, 2].map((idx) => (
          <div
            key={idx}
            className="h-36 animate-pulse rounded-2xl border border-stone-200 bg-white p-5"
          >
            <div className="h-4 w-40 rounded bg-stone-200" />
            <div className="mt-3 space-y-2">
              <div className="h-3 w-full rounded bg-stone-100" />
              <div className="h-3 w-5/6 rounded bg-stone-100" />
              <div className="h-3 w-4/6 rounded bg-stone-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SafetyDashboard({
  selectedSpot,
  result,
  isLoading,
  error,
  onRetry,
}: SafetyDashboardProps) {
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const [copied, setCopied] = useState(false);

  const toggleChecklistItem = (index: number) => {
    setCheckedItems((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  // Loading Skeleton State
  if (isLoading) {
    return <LoadingProgressCard />;
  }

  // Error State
  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-6 text-rose-950 shadow-sm">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-rose-600" />
          <div className="space-y-3">
            <div>
              <h3 className="text-base font-bold">
                Analisis Tidak Dapat Diproses
              </h3>
              <p className="mt-1 text-sm text-rose-800">{error}</p>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Coba Lagi
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Initial Preview State
  if (!result) {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
              <Compass className="h-3.5 w-3.5" />
              Pratinjau Destinasi Terpilih
            </span>
            <span className="rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-medium text-slate-600">
              {selectedSpot.category}
            </span>
          </div>

          <div className="mt-4 space-y-3">
            <h3 className="text-xl font-bold text-slate-900">
              {selectedSpot.name}
            </h3>
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-emerald-700" />
                {selectedSpot.area}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mountain className="h-4 w-4 text-emerald-700" />
                {selectedSpot.elevation}
              </span>
            </div>
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Karakteristik Akses &amp; Jalur
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                {selectedSpot.roadAndTrail}
              </p>
            </div>
            {selectedSpot.id !== "custom" && (
              <LocationMatchBanner
                spot={selectedSpot}
                locationStatus="curated"
              />
            )}
            <SpotMapPreview spot={selectedSpot} />
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-6">
          <h4 className="text-sm font-bold text-emerald-950">
            Mengapa Cek Cuaca Titik &amp; Hulu/Ketinggian Penting di Bogor?
          </h4>
          <p className="mt-2 text-sm leading-relaxed text-emerald-900/80">
            Mikro-iklim Bogor berubah sangat cepat. Pagi cerah di gerbang wisata
            tidak menjamin keamanan: hujan deras di hulu pegunungan dapat
            memicu <em>air bah</em> mendadak di curug, kabut tebal &amp; angin
            kencang di bukit/kawah, genangan di lorong gua, hingga risiko dahan
            pohon tua tumbang di taman kota. Klik{" "}
            <strong>Analisis Keamanan Jalur</strong> untuk mendapatkan skor
            keamanan real-time dari Gemini 2.5 Flash.
          </p>
        </div>
      </div>
    );
  }

  // Result State
  const { analysis, weather, spot, locationStatus, resolvedLabel, locationNote } =
    result;
  const statusStyle = STATUS_STYLES[analysis.status];
  const StatusIcon = statusStyle.icon;
  const totalItems = analysis.packingList.length;
  const completedCount = analysis.packingList.filter(
    (_, idx) => checkedItems[idx]
  ).length;

  const formatChecklistText = () => {
    const lines = [
      `*AlamBogor Safe — Laporan Keamanan Wisata*`,
      `Destinasi: *${spot.name}* (${spot.area})`,
      `Status: *${analysis.status}* (Skor ${analysis.safetyScore}/100)`,
      `Waktu Terbaik: ${analysis.bestWindow}`,
      ``,
      `*Checklist Persiapan:*`,
      ...analysis.packingList.map(
        (item, idx) => `${checkedItems[idx] ? "[x]" : "[ ]"} ${item}`
      ),
    ];
    return lines.join("\n");
  };

  const handleCopyChecklist = async () => {
    try {
      await navigator.clipboard.writeText(formatChecklistText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be unavailable in non-HTTPS contexts
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    formatChecklistText()
  )}`;

  return (
    <div className="space-y-4">
      {/* 1. Verdict Banner Card */}
      <div
        className={`rounded-2xl border p-6 shadow-sm ${statusStyle.border} ${statusStyle.bg}`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tracking-wide ${statusStyle.badge}`}
              >
                <StatusIcon className="h-3.5 w-3.5" />
                {analysis.status}
              </span>
              <span className="text-xs font-medium text-slate-600">
                {spot.name} &bull; {spot.area}
              </span>
            </div>
            <h3 className="text-lg font-bold leading-snug text-slate-900 sm:text-xl">
              {analysis.headline}
            </h3>
          </div>

          <div className="flex flex-col items-end rounded-xl border border-stone-200/80 bg-white px-4 py-2.5 shadow-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Safety Score
            </span>
            <span className={`text-3xl font-extrabold ${statusStyle.scoreColor}`}>
              {analysis.safetyScore}
              <span className="text-sm font-semibold text-slate-400">/100</span>
            </span>
          </div>
        </div>

        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs">
          <Clock className="h-3.5 w-3.5 text-emerald-700" />
          <span>
            <strong>Rekomendasi Waktu:</strong> {analysis.bestWindow}
          </span>
        </div>

        <div className="mt-4 space-y-3 border-t border-stone-200/70 pt-4">
          <LocationMatchBanner
            spot={spot}
            locationStatus={locationStatus}
            resolvedLabel={resolvedLabel}
            locationNote={locationNote}
          />
          <SpotMapPreview spot={spot} />
        </div>
      </div>

      {/* 2. Live Telemetry Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Cuaca Titik Tujuan</span>
            <Thermometer className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">
              {weather.spot.temp}&deg;C
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-700">
              <Droplets className="h-3.5 w-3.5" />
              {weather.spot.precipitation} mm
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Peluang hujan {weather.spot.precipProb}%
            {weather.spot.isFallback ? " (Estimasi Fallback)" : ""}
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Cuaca Hulu / Ketinggian</span>
            <CloudRain className="h-4 w-4 text-sky-700" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">
              {weather.reference.temp}&deg;C
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-700">
              <Droplets className="h-3.5 w-3.5" />
              {weather.reference.precipitation} mm
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Peluang hujan {weather.reference.precipProb}%
            {weather.reference.isFallback ? " (Estimasi Fallback)" : ""}
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Angin &amp; Elevasi</span>
            <Wind className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">
              {weather.spot.windSpeed}
              <span className="ml-1 text-xs font-semibold text-slate-500">
                km/j
              </span>
            </span>
          </div>
          <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
            <Mountain className="h-3 w-3 text-emerald-700" />
            {spot.elevation}
          </p>
        </div>
      </div>

      {/* 3. Detailed AI Analysis Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <CloudRain className="h-4 w-4 text-emerald-700" />
            Analisis Cuaca &amp; Medan
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
            {analysis.terrainAndWeatherAnalysis}
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Car className="h-4 w-4 text-emerald-700" />
            Kesesuaian Kendaraan &amp; Rombongan
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
            {analysis.vehicleAndGroupAdvice}
          </p>
        </div>
      </div>

      {/* 4. Interactive Pre-Trip Checklist */}
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3.5">
          <div className="flex items-center gap-2">
            <Backpack className="h-4 w-4 text-emerald-700" />
            <h4 className="text-sm font-bold text-slate-900">
              Checklist Persiapan Sebelum Berangkat
            </h4>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
              {completedCount}/{totalItems} siap
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyChecklist}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-stone-100"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Checklist
                </>
              )}
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-900"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share ke WhatsApp
            </a>
          </div>
        </div>

        <ul className="mt-3.5 space-y-2">
          {analysis.packingList.map((item, idx) => {
            const isChecked = Boolean(checkedItems[idx]);
            return (
              <li key={idx}>
                <button
                  type="button"
                  onClick={() => toggleChecklistItem(idx)}
                  className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left text-sm transition ${
                    isChecked
                      ? "border-emerald-200 bg-emerald-50/50 text-slate-500 line-through"
                      : "border-stone-200 bg-stone-50/60 text-slate-800 hover:bg-stone-100/70"
                  }`}
                >
                  <CheckCircle2
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      isChecked ? "text-emerald-700" : "text-stone-300"
                    }`}
                  />
                  <span>{item}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* 5. Smart Bogor Alternatives */}
      <div className="space-y-2.5">
        <h4 className="text-sm font-bold text-slate-900">
          Rekomendasi Alternatif Destinasi Bogor yang Lebih Aman
        </h4>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {analysis.alternatives.map((alt, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h5 className="text-sm font-bold text-slate-900">
                    {alt.name}
                  </h5>
                  <p className="mt-0.5 text-xs text-slate-500">{alt.area}</p>
                </div>
                <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                  {alt.difficulty}
                </span>
              </div>
              <div className="mt-2">
                <span className="inline-block rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                  {alt.category}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {alt.reason}
              </p>
              <div className="mt-3 border-t border-stone-100 pt-2.5">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${alt.name} Bogor`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 transition hover:text-emerald-950 hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Lihat di Maps
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 6. Emergency & Nearest Medical/SAR Card */}
      {(() => {
        const emergency = getEmergencyFacilityInfo(spot.area);
        const nearbyMedicalMapsUrl = `https://www.google.com/maps/search/?api=1&query=Puskesmas+atau+Rumah+Sakit+dekat+${encodeURIComponent(
          spot.area
        )}`;
        return (
          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <HeartPulse className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Info Darurat &amp; Fasilitas Terdekat
                  </h4>
                  <p className="text-xs text-slate-500">
                    {emergency.regionLabel}
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                Layanan 24 Jam: 112
              </span>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-2.5 rounded-xl border border-stone-100 bg-stone-50 p-3.5 text-xs sm:grid-cols-2">
              <div>
                <span className="font-semibold text-slate-500">
                  Faskes / RS Rujukan:
                </span>
                <p className="mt-0.5 font-medium text-slate-800">
                  {emergency.medicalFacility}
                </p>
              </div>
              <div>
                <span className="font-semibold text-slate-500">
                  Kepolisian / Posko SAR:
                </span>
                <p className="mt-0.5 font-medium text-slate-800">
                  {emergency.policeOrSar}
                </p>
              </div>
            </div>

            <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
              <a
                href="tel:112"
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-700"
              >
                <PhoneCall className="h-3.5 w-3.5" />
                Call 112 (Darurat)
              </a>
              <a
                href={nearbyMedicalMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-stone-100"
              >
                <ExternalLink className="h-3.5 w-3.5 text-emerald-700" />
                Cari Puskesmas / RS Terdekat di Maps
              </a>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
