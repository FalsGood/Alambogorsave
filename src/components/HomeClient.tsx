"use client";

import { useMemo, useState } from "react";
import { HeroBanner } from "@/components/HeroBanner";
import { Navbar } from "@/components/Navbar";
import { SafetyDashboard } from "@/components/SafetyDashboard";
import { TripConfigPanel } from "@/components/TripConfigPanel";
import { BOGOR_SPOTS } from "@/data/spotData";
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
  const [departureDate, setDepartureDate] = useState<string>(
    dateConfig.minDate
  );
  const [departureTime, setDepartureTime] = useState<string>("08:00");
  const [groupProfile, setGroupProfile] =
    useState<GroupProfile>("Keluarga & Anak");
  const [vehicleType, setVehicleType] =
    useState<VehicleType>("Mobil Keluarga");
  const [fieldImage, setFieldImage] = useState<FieldImagePayload | null>(null);

  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedSpot = useMemo(
    () =>
      BOGOR_SPOTS.find((spot) => spot.id === selectedSpotId) ?? BOGOR_SPOTS[0],
    [selectedSpotId]
  );

  const runAnalysis = async (payload: AnalyzeRequest) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/analyze", {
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
      spotId: selectedSpotId,
      departureDate,
      departureTime,
      groupProfile,
      vehicleType,
      ...(fieldImage ? { fieldImage } : {}),
    });
  };

  const handleApplyPreset = (preset: AnalyzeRequest) => {
    setSelectedSpotId(preset.spotId);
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
