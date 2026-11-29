"use client";

import { useMemo, useState } from "react";
import { HeroBanner } from "@/components/HeroBanner";
import { Navbar } from "@/components/Navbar";
import { SafetyDashboard } from "@/components/SafetyDashboard";
import { TripConfigPanel } from "@/components/TripConfigPanel";
import { BOGOR_SPOTS, type BogorSpot } from "@/data/spotData";
import type { DepartureDateConfig } from "@/lib/dateUtils";
import type {
  AnalyzeRequest,
  AnalyzeResponse,
  FieldImagePayload,
  GroupProfile,
  VehicleType,
} from "@/types/safety";

interface HomeClientProps {
  dateConfig: DepartureDateConfig;
}

export function HomeClient({ dateConfig }: HomeClientProps) {
  const [selectedSpotId, setSelectedSpotId] = useState<string>(
    BOGOR_SPOTS[0].id
  );
  const [customSpotName, setCustomSpotName] = useState<string | null>(null);
  const [departureDate, setDepartureDate] = useState<string>(
    dateConfig.minDate
  );
  const [departureTime, setDepartureTime] = useState<string>("08:00");
  const [groupProfile, setGroupProfile] =
    useState<GroupProfile>("Keluarga & Anak Kecil");
  const [vehicleType, setVehicleType] =
    useState<VehicleType>("Mobil");
  const [fieldImage, setFieldImage] = useState<FieldImagePayload | null>(null);

  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedSpot = useMemo<BogorSpot>(() => {
    if (customSpotName) {
      return {
        id: "custom",
        name: customSpotName,
        category: "Agrowisata, Taman & Budaya",
        area: "Kota / Kabupaten Bogor (Lokasi Kustom)",
        elevation: "Menyesuaikan kontur lokasi",
        elevationMeters: 500,
        coords: { lat: -6.65, lon: 106.78 },
        referenceCoords: { lat: -6.672, lon: 106.792 },
        roadAndTrail:
          "Koordinat & prakiraan cuaca titik + hulu akan diselesaikan otomatis saat Anda menekan Analisis Keamanan Jalur.",
      };
    }
    return (
      BOGOR_SPOTS.find((spot) => spot.id === selectedSpotId) ?? BOGOR_SPOTS[0]
    );
  }, [customSpotName, selectedSpotId]);

  const runAnalysis = async (payload: AnalyzeRequest) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as AnalyzeResponse & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(
          data.error || "Terjadi kesalahan saat menganalisis jalur."
        );
      }

      setResult(data);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Gagal terhubung ke server analisis.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnalyze = () => {
    void runAnalysis({
      ...(customSpotName
        ? { customSpotName }
        : { spotId: selectedSpotId }),
      departureDate,
      departureTime,
      groupProfile,
      vehicleType,
      ...(fieldImage ? { fieldImage } : {}),
    });
  };

  const handleApplyPreset = (preset: AnalyzeRequest) => {
    setCustomSpotName(null);
    setSelectedSpotId(preset.spotId ?? BOGOR_SPOTS[0].id);
    setDepartureDate(preset.departureDate);
    setDepartureTime(preset.departureTime);
    setGroupProfile(preset.groupProfile);
    setVehicleType(preset.vehicleType);
    void runAnalysis(preset);
  };

  return (
    <div className="flex min-h-screen flex-col bg-stone-50">
      <Navbar />
      <HeroBanner />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <TripConfigPanel
              upcomingDays={dateConfig.upcomingDays}
              minDate={dateConfig.minDate}
              maxDate={dateConfig.maxDate}
              selectedSpotId={selectedSpotId}
              onSelectSpotId={setSelectedSpotId}
              customSpotName={customSpotName}
              onSelectCustomSpot={setCustomSpotName}
              departureDate={departureDate}
              onChangeDepartureDate={setDepartureDate}
              departureTime={departureTime}
              onChangeDepartureTime={setDepartureTime}
              groupProfile={groupProfile}
              onChangeGroupProfile={setGroupProfile}
              vehicleType={vehicleType}
              onChangeVehicleType={setVehicleType}
              fieldImage={fieldImage}
              onChangeFieldImage={setFieldImage}
              isLoading={isLoading}
              onAnalyze={handleAnalyze}
              onApplyPreset={handleApplyPreset}
            />
          </div>

          <div className="lg:col-span-7">
            <SafetyDashboard
              key={result?.weather.fetchedAt ?? "preview"}
              selectedSpot={selectedSpot}
              result={result}
              isLoading={isLoading}
              error={error}
              onRetry={handleAnalyze}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-stone-200 bg-white py-5">
        <div className="mx-auto max-w-7xl px-4 text-center text-xs text-slate-500 sm:px-6 lg:px-8">
          AlamBogor Safe &mdash; Submitted for DevFest Bogor 2026 Community AI
          Showcase. Powered by Google AI Studio (Gemini 2.5 Flash), Open-Meteo
          &amp; Antigravity.
        </div>
      </footer>
    </div>
  );
}
