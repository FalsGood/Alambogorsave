"use client";

import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import Image from "next/image";
import {
  Calendar,
  Camera,
  Car,
  Clock,
  Loader2,
  MapPin,
  Mountain,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
  Users,
  Zap,
} from "lucide-react";
import {
  BOGOR_SPOTS,
  SPOT_CATEGORIES,
  type BogorSpot,
  type SpotCategory,
} from "@/data/spotData";
import type { DepartureDayOption } from "@/lib/dateUtils";
import type {
  AnalyzeRequest,
  FieldImagePayload,
  GroupProfile,
  VehicleType,
} from "@/types/safety";

const TIME_SLOTS = ["06:00", "08:00", "10:00", "12:00", "14:00", "16:00"] as const;

const GROUP_OPTIONS: GroupProfile[] = [
  "Solo / Pasangan",
  "Keluarga & Anak Kecil",
  "Rombongan / Komunitas Trekking",
];

const VEHICLE_OPTIONS: VehicleType[] = [
  "Motor Matic",
  "Motor Manual / Kopling",
  "Mobil",
  "Transportasi Umum / Jalan Kaki",
];

interface TripConfigPanelProps {
  upcomingDays: DepartureDayOption[];
  minDate: string;
  maxDate: string;
  selectedSpotId: string;
  onSelectSpotId: (id: string) => void;
  customSpotName: string | null;
  onSelectCustomSpot: (name: string | null) => void;
  departureDate: string;
  onChangeDepartureDate: (val: string) => void;
  departureTime: string;
  onChangeDepartureTime: (val: string) => void;
  groupProfile: GroupProfile;
  onChangeGroupProfile: (val: GroupProfile) => void;
  vehicleType: VehicleType;
  onChangeVehicleType: (val: VehicleType) => void;
  fieldImage: FieldImagePayload | null;
  onChangeFieldImage: (val: FieldImagePayload | null) => void;
  isLoading: boolean;
  onAnalyze: () => void;
  onApplyPreset: (preset: AnalyzeRequest) => void;
}

const CATEGORY_BADGE_COLORS: Record<SpotCategory, string> = {
  Curug: "bg-sky-50 text-sky-800 border-sky-200",
  "Hutan Pinus & Bukit": "bg-emerald-50 text-emerald-800 border-emerald-200",
  "Agrowisata, Taman & Budaya": "bg-amber-50 text-amber-800 border-amber-200",
  "Kawah & Gua": "bg-rose-50 text-rose-800 border-rose-200",
};

const MAX_IMAGE_WIDTH = 600;

function resizeImageToBase64(file: File): Promise<FieldImagePayload> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("File bukan gambar yang valid."));
      img.onload = () => {
        const scale =
          img.width > MAX_IMAGE_WIDTH ? MAX_IMAGE_WIDTH / img.width : 1;
        const targetWidth = Math.round(img.width * scale);
        const targetHeight = Math.round(img.height * scale);

        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas tidak tersedia."));
          return;
        }
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        const outputMime = "image/jpeg";
        const dataUrl = canvas.toDataURL(outputMime, 0.7);
        const base64Data = dataUrl.split(",")[1] ?? "";
        resolve({ data: base64Data, mimeType: outputMime });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function TripConfigPanel({
  upcomingDays,
  minDate,
  maxDate,
  selectedSpotId,
  onSelectSpotId,
  customSpotName,
  onSelectCustomSpot,
  departureDate,
  onChangeDepartureDate,
  departureTime,
  onChangeDepartureTime,
  groupProfile,
  onChangeGroupProfile,
  vehicleType,
  onChangeVehicleType,
  fieldImage,
  onChangeFieldImage,
  isLoading,
  onAnalyze,
  onApplyPreset,
}: TripConfigPanelProps) {
  const [activeCategory, setActiveCategory] = useState<SpotCategory | "Semua">(
    "Semua"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [imageName, setImageName] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleProcessFile = async (file: File | undefined) => {
    if (!file) return;
    setImageError(null);
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setImageError("Gunakan format JPG, PNG, atau WebP.");
      return;
    }
    try {
      const resized = await resizeImageToBase64(file);
      onChangeFieldImage(resized);
      setImageName(file.name);
    } catch (err) {
      setImageError(
        err instanceof Error ? err.message : "Gagal memproses foto."
      );
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    void handleProcessFile(e.target.files?.[0]);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    void handleProcessFile(e.dataTransfer.files?.[0]);
  };

  const handleClearImage = () => {
    onChangeFieldImage(null);
    setImageName(null);
    setImageError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const filteredSpots = useMemo<BogorSpot[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return BOGOR_SPOTS.filter((spot) => {
      const matchesCategory =
        activeCategory === "Semua" || spot.category === activeCategory;
      const matchesSearch =
        !q ||
        spot.name.toLowerCase().includes(q) ||
        spot.area.toLowerCase().includes(q) ||
        spot.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery]);

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-center justify-between border-b border-stone-100 pb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Konfigurasi Rencana Perjalanan
          </h3>
          <p className="text-xs text-slate-500">
            Pilih destinasi Bogor, waktu, rombongan, dan kendaraan Anda.
          </p>
        </div>
        <span className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
          {BOGOR_SPOTS.length} Spot
        </span>
      </div>

      {/* Category Filter */}
      <div className="space-y-3">
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
          Filter Kategori
        </label>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setActiveCategory("Semua")}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
              activeCategory === "Semua"
                ? "border-emerald-800 bg-emerald-800 text-white"
                : "border-stone-200 bg-stone-50 text-slate-700 hover:bg-stone-100"
            }`}
          >
            Semua ({BOGOR_SPOTS.length})
          </button>
          {SPOT_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                activeCategory === category
                  ? "border-emerald-800 bg-emerald-800 text-white"
                  : "border-stone-200 bg-stone-50 text-slate-700 hover:bg-stone-100"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Cari ${BOGOR_SPOTS.length} spot atau ketik lokasi Bogor mana saja (mis. Curug Pangeran)...`}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
          />
        </div>

        {searchQuery.trim().length > 0 && (
          <button
            type="button"
            onClick={() => onSelectCustomSpot(searchQuery.trim())}
            className="flex w-full items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-left text-xs font-semibold text-emerald-900 transition hover:bg-emerald-100"
          >
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
              <span>Gunakan Lokasi Ini: &ldquo;{searchQuery.trim()}&rdquo;</span>
            </span>
            <span className="shrink-0 rounded-md bg-emerald-800 px-2 py-0.5 text-[10px] font-bold text-white">
              Cari di Bogor
            </span>
          </button>
        )}

        {customSpotName && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-700 bg-emerald-50/80 px-3.5 py-2 text-xs">
            <span className="font-semibold text-emerald-950">
              Lokasi Kustom Aktif: {customSpotName}
            </span>
            <button
              type="button"
              onClick={() => onSelectCustomSpot(null)}
              className="font-semibold text-rose-600 hover:underline"
            >
              Reset
            </button>
          </div>
        )}
      </div>

      {/* Spot List */}
      <div className="mt-4 space-y-2">
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
          Pilih Destinasi ({filteredSpots.length})
        </label>
        <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
          {filteredSpots.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50 p-4 text-center text-xs text-slate-500">
              Tidak ada di daftar preset. Klik tombol{" "}
              <strong>&ldquo;Gunakan Lokasi Ini&rdquo;</strong> di atas untuk
              menganalisis <strong>{searchQuery}</strong> di Bogor!
            </div>
          ) : (
            filteredSpots.map((spot) => {
              const isSelected = !customSpotName && spot.id === selectedSpotId;
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => {
                    onSelectCustomSpot(null);
                    onSelectSpotId(spot.id);
                  }}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    isSelected
                      ? "border-emerald-700 bg-emerald-50/70 ring-1 ring-emerald-700"
                      : "border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {spot.name}
                    </span>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        CATEGORY_BADGE_COLORS[spot.category]
                      }`}
                    >
                      {spot.category}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {spot.area}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                      <Mountain className="h-3.5 w-3.5 text-emerald-700" />
                      {spot.elevation}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Departure Date & Time */}
      <div className="mt-5 space-y-3">
        <div className="space-y-2">
          <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Calendar className="h-3.5 w-3.5" />
            Hari Keberangkatan
          </label>
          <div className="grid grid-cols-3 gap-2">
            {upcomingDays.map((day) => {
              const isSelected = departureDate === day.value;
              return (
                <button
                  key={day.value}
                  type="button"
                  onClick={() => onChangeDepartureDate(day.value)}
                  className={`flex flex-col items-center rounded-xl border px-2 py-2 text-center transition ${
                    isSelected
                      ? "border-emerald-800 bg-emerald-800 text-white shadow-xs"
                      : "border-stone-200 bg-stone-50 text-slate-700 hover:bg-stone-100"
                  }`}
                >
                  <span className="text-xs font-bold">{day.label}</span>
                  <span
                    className={`mt-0.5 text-[10px] ${
                      isSelected ? "text-emerald-100" : "text-slate-500"
                    }`}
                  >
                    {day.formattedDate}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2 pt-1">
            <span className="text-xs font-medium text-slate-500">
              Atau pilih tanggal (maks. 7 hari):
            </span>
            <input
              type="date"
              aria-label="Tanggal keberangkatan"
              min={minDate}
              max={maxDate}
              value={departureDate}
              onChange={(e) => {
                if (e.target.value) {
                  onChangeDepartureDate(e.target.value);
                }
              }}
              className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Clock className="h-3.5 w-3.5" />
            Jam Keberangkatan (WIB)
          </label>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {TIME_SLOTS.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => onChangeDepartureTime(slot)}
                className={`rounded-xl border px-2 py-1.5 text-xs font-semibold transition ${
                  departureTime === slot
                    ? "border-emerald-800 bg-emerald-800 text-white shadow-xs"
                    : "border-stone-200 bg-stone-50 text-slate-700 hover:bg-stone-100"
                }`}
              >
                {slot}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 pt-1">
            <span className="text-xs font-medium text-slate-500">
              Atau pilih jam persis:
            </span>
            <input
              type="time"
              aria-label="Jam keberangkatan persis"
              value={departureTime}
              onChange={(e) => {
                if (e.target.value) {
                  onChangeDepartureTime(e.target.value);
                }
              }}
              className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
            />
          </div>
        </div>
      </div>

      {/* Group Profile */}
      <div className="mt-5 space-y-2">
        <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <Users className="h-3.5 w-3.5" />
          Profil Rombongan
        </label>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {GROUP_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => onChangeGroupProfile(option)}
              className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                groupProfile === option
                  ? "border-emerald-800 bg-emerald-800 text-white shadow-xs"
                  : "border-stone-200 bg-stone-50 text-slate-700 hover:bg-stone-100"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      {/* Vehicle Type */}
      <div className="mt-5 space-y-2">
        <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <Car className="h-3.5 w-3.5" />
          Jenis Kendaraan
        </label>
        <div className="grid grid-cols-2 gap-2">
          {VEHICLE_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => onChangeVehicleType(option)}
              className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                vehicleType === option
                  ? "border-emerald-800 bg-emerald-800 text-white shadow-xs"
                  : "border-stone-200 bg-stone-50 text-slate-700 hover:bg-stone-100"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      {/* Optional Field Photo Upload */}
      <div className="mt-5 space-y-2">
        <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <Camera className="h-3.5 w-3.5" />
          Foto Kondisi Langit / Sungai / Jalur (Opsional)
        </label>

        {fieldImage ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-2.5">
            <div className="flex items-center gap-3 overflow-hidden">
              <Image
                src={`data:${fieldImage.mimeType};base64,${fieldImage.data}`}
                alt="Preview kondisi lapangan"
                width={56}
                height={56}
                unoptimized
                className="h-14 w-14 shrink-0 rounded-lg object-cover border border-stone-200"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-800">
                  {imageName ?? "Foto kondisi lapangan"}
                </p>
                <p className="text-[11px] text-emerald-700">
                  Siap diinspeksi visual oleh Gemini Vision
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClearImage}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus
            </button>
          </div>
        ) : (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50 px-4 py-4 text-center transition hover:border-emerald-600 hover:bg-emerald-50/30"
          >
            <UploadCloud className="h-5 w-5 text-emerald-700" />
            <p className="mt-1.5 text-xs font-medium text-slate-700">
              Klik atau seret foto ke sini (JPG, PNG, WebP)
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              AI cek awan gelap, air sungai keruh, kabut, atau jalur licin
            </p>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />

        {imageError && (
          <p className="text-xs font-medium text-rose-600">{imageError}</p>
        )}
      </div>

      {/* Quick Demo Presets */}
      <div className="mt-5 space-y-2 border-t border-stone-100 pt-4">
        <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          <Zap className="h-3 w-3" />
          Quick Demo Presets
        </span>
        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveCategory("Semua");
              setSearchQuery("");
              onApplyPreset({
                spotId: "curug-cikuluwung",
                departureDate: upcomingDays[0].value,
                departureTime: "15:00",
                groupProfile: "Solo / Pasangan",
                vehicleType: "Motor Matic",
              });
            }}
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-left text-xs font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50/50"
          >
            Skenario 1: Curug Cikuluwung + Sore + Motor Matic
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveCategory("Semua");
              setSearchQuery("");
              onApplyPreset({
                spotId: "kebun-raya-bogor",
                departureDate: upcomingDays[0].value,
                departureTime: "07:00",
                groupProfile: "Keluarga & Anak Kecil",
                vehicleType: "Mobil",
              });
            }}
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-left text-xs font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50/50"
          >
            Skenario 2: Kebun Raya Bogor + Keluarga &amp; Anak
          </button>
        </div>
      </div>

      {/* Submit Button */}
      <button
        type="button"
        onClick={onAnalyze}
        disabled={isLoading || (!selectedSpotId && !customSpotName)}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Menganalisis Cuaca &amp; Jalur...
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            Analisis Keamanan Jalur
          </>
        )}
      </button>
    </div>
  );
}
