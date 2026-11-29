import type { BogorSpot, SpotCategory } from "@/data/spotData";

export type GroupProfile =
  | "Solo / Pasangan"
  | "Keluarga & Anak Kecil"
  | "Rombongan / Komunitas Trekking";

export type VehicleType =
  | "Motor Matic"
  | "Motor Manual / Kopling"
  | "Mobil"
  | "Transportasi Umum / Jalan Kaki";

export type SafetyStatus = "AMAN" | "WASPADA" | "TUNDA KUNJUNGAN";

export type LocationStatus = "curated" | "geocoded" | "fallback_bogor";

export interface FieldImagePayload {
  data: string; // base64 without data URL prefix
  mimeType: string;
}

export interface AnalyzeRequest {
  spotId?: string;
  customSpotName?: string;
  departureDate: string; // YYYY-MM-DD
  departureTime: string; // HH:mm
  groupProfile: GroupProfile;
  vehicleType: VehicleType;
  fieldImage?: FieldImagePayload;
}

export interface AlternativeSpot {
  name: string;
  category: SpotCategory | string;
  area: string;
  reason: string;
  difficulty: string;
}

export interface SafetyAnalysis {
  safetyScore: number;
  status: SafetyStatus;
  headline: string;
  terrainAndWeatherAnalysis: string;
  vehicleAndGroupAdvice: string;
  bestWindow: string;
  packingList: string[];
  alternatives: AlternativeSpot[];
}

export interface WeatherPoint {
  temp: number;
  precipitation: number;
  rain: number;
  windSpeed: number;
  weatherCode: number;
  precipProb: number;
  isFallback: boolean;
}

export interface WeatherBundle {
  spot: WeatherPoint;
  reference: WeatherPoint;
  fetchedAt: string;
}

export interface AnalyzeResponse {
  analysis: SafetyAnalysis;
  weather: WeatherBundle;
  spot: BogorSpot;
  locationStatus: LocationStatus;
  resolvedLabel?: string;
  locationNote?: string;
}
