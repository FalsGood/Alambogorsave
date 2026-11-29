import type { BogorSpot, SpotCategory } from "@/data/spotData";

export type GroupProfile =
  | "Solo / Dewasa Fit"
  | "Keluarga & Anak"
  | "Pemula Trekking";

export type VehicleType =
  | "Motor Matic"
  | "Motor Kopling / Trail"
  | "Mobil Keluarga";

export type SafetyStatus = "AMAN" | "WASPADA" | "TUNDA KUNJUNGAN";

export interface FieldImagePayload {
  data: string; // base64 without data URL prefix
  mimeType: string;
}

export interface AnalyzeRequest {
  spotId: string;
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
}
