import { NextResponse } from "next/server";
import { GoogleGenAI, Type, type Schema } from "@google/genai";
import {
  BOGOR_SPOTS,
  type BogorSpot,
  type Coordinates,
  type SpotCategory,
} from "@/data/spotData";
import type {
  AnalyzeRequest,
  AnalyzeResponse,
  GroupProfile,
  LocationStatus,
  SafetyAnalysis,
  SafetyStatus,
  VehicleType,
  WeatherBundle,
  WeatherPoint,
} from "@/types/safety";

const OPEN_METEO_TIMEOUT_MS = 1500;
const NOMINATIM_TIMEOUT_MS = 2000;
const GEMINI_RACE_TIMEOUT_MS = 4000;
const CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutes

const analyzeCache = new Map<
  string,
  { data: AnalyzeResponse; expiresAt: number }
>();

const FALLBACK_WEATHER: WeatherPoint = {
  temp: 26,
  precipitation: 0.2,
  rain: 0.2,
  windSpeed: 11,
  weatherCode: 2,
  precipProb: 35,
  isFallback: true,
};

interface OpenMeteoResponse {
  current?: {
    temperature_2m?: number;
    precipitation?: number;
    rain?: number;
    weather_code?: number;
    wind_speed_10m?: number;
  };
  hourly?: {
    time?: string[];
    temperature_2m?: number[];
    precipitation_probability?: number[];
    precipitation?: number[];
    wind_speed_10m?: number[];
    weather_code?: number[];
  };
}

async function fetchWeatherPoint(
  coords: Coordinates,
  departureDate: string,
  departureTime: string
): Promise<WeatherPoint> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), OPEN_METEO_TIMEOUT_MS);

  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.searchParams.set("latitude", coords.lat.toString());
    url.searchParams.set("longitude", coords.lon.toString());
    url.searchParams.set(
      "current",
      "temperature_2m,precipitation,rain,weather_code,wind_speed_10m"
    );
    url.searchParams.set(
      "hourly",
      "temperature_2m,precipitation_probability,precipitation,wind_speed_10m,weather_code"
    );
    url.searchParams.set("forecast_days", "3");
    url.searchParams.set("timezone", "Asia/Jakarta");

    const response = await fetch(url.toString(), {
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      return { ...FALLBACK_WEATHER };
    }

    const data = (await response.json()) as OpenMeteoResponse;
    const current = data.current;
    const hourly = data.hourly;

    if (!current && !hourly?.time?.length) {
      return { ...FALLBACK_WEATHER };
    }

    const hourPart = (departureTime.split(":")[0] ?? "07").padStart(2, "0");
    const targetTimestamp = `${departureDate}T${hourPart}:00`;
    const matchedIndex =
      hourly?.time?.findIndex((t) => t === targetTimestamp) ?? -1;

    const tempVal =
      matchedIndex >= 0
        ? hourly?.temperature_2m?.[matchedIndex]
        : current?.temperature_2m;
    const precipVal =
      matchedIndex >= 0
        ? hourly?.precipitation?.[matchedIndex]
        : current?.precipitation;
    const windVal =
      matchedIndex >= 0
        ? hourly?.wind_speed_10m?.[matchedIndex]
        : current?.wind_speed_10m;
    const probVal =
      matchedIndex >= 0
        ? hourly?.precipitation_probability?.[matchedIndex]
        : hourly?.precipitation_probability?.[0];
    const codeVal =
      matchedIndex >= 0
        ? hourly?.weather_code?.[matchedIndex]
        : current?.weather_code;

    return {
      temp: Number((tempVal ?? FALLBACK_WEATHER.temp).toFixed(1)),
      precipitation: Number(
        (precipVal ?? FALLBACK_WEATHER.precipitation).toFixed(1)
      ),
      rain: Number((precipVal ?? current?.rain ?? FALLBACK_WEATHER.rain).toFixed(1)),
      windSpeed: Number((windVal ?? FALLBACK_WEATHER.windSpeed).toFixed(1)),
      weatherCode: codeVal ?? FALLBACK_WEATHER.weatherCode,
      precipProb: Math.round(probVal ?? FALLBACK_WEATHER.precipProb),
      isFallback: false,
    };
  } catch {
    return { ...FALLBACK_WEATHER };
  } finally {
    clearTimeout(timeoutId);
  }
}

const ANALYSIS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    safetyScore: {
      type: Type.INTEGER,
      description: "Skor keamanan 0 sampai 100.",
    },
    status: {
      type: Type.STRING,
      enum: ["AMAN", "WASPADA", "TUNDA KUNJUNGAN"],
      description: "Status keputusan keamanan perjalanan.",
    },
    headline: {
      type: Type.STRING,
      description:
        "1 kalimat ringkas dan tegas yang merangkum status keamanan dalam Bahasa Indonesia.",
    },
    terrainAndWeatherAnalysis: {
      type: Type.STRING,
      description:
        "2-3 kalimat analisis cuaca titik tujuan, cuaca hulu/ketinggian, serta risiko khas kategori destinasi.",
    },
    vehicleAndGroupAdvice: {
      type: Type.STRING,
      description:
        "2-3 kalimat evaluasi kesesuaian jalur untuk jenis kendaraan dan profil rombongan.",
    },
    bestWindow: {
      type: Type.STRING,
      description:
        "Rekomendasi jam aman berkunjung dan waktu kembali dalam Bahasa Indonesia.",
    },
    packingList: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "Tepat 5 item perlengkapan atau langkah keselamatan spesifik dalam Bahasa Indonesia.",
    },
    alternatives: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          category: { type: Type.STRING },
          area: { type: Type.STRING },
          reason: { type: Type.STRING },
          difficulty: { type: Type.STRING },
        },
        required: ["name", "category", "area", "reason", "difficulty"],
      },
      description:
        "Tepat 2 destinasi alternatif di Bogor yang lebih aman dan relevan.",
    },
  },
  required: [
    "safetyScore",
    "status",
    "headline",
    "terrainAndWeatherAnalysis",
    "vehicleAndGroupAdvice",
    "bestWindow",
    "packingList",
    "alternatives",
  ],
};

const SYSTEM_INSTRUCTION = `Anda Ranger Keselamatan Wisata Alam Bogor (AlamBogor Safe). Jawab ringkas, objektif, dan natural dalam Bahasa Indonesia.
Aturan ketat berbasis data:
- Gunakan HANYA data cuaca Open-Meteo aktual (suhu, curah hujan mm, angin km/j, kode cuaca WMO), metadata destinasi (kategori, elevasi, roadAndTrail), jenis kendaraan, profil rombongan, serta foto lapangan (jika ada).
- JANGAN mengarang bahaya cuaca yang tidak ada di data Open-Meteo. Jika cuaca cerah/kering dan medan berisiko rendah, pertahankan safetyScore tinggi sesuai skor acuan data.
- Sesuaikan safetyScore dengan skor acuan berbasis data yang disertakan pada prompt (hanya turunkan/sesuaikan jika foto lapangan menunjukkan bahaya visual nyata seperti awan gelap pekat, air sungai keruh/cokelat, kabut tebal, atau jalur sangat licin).
- Sertakan pengingat jam tutup gerbang (TNGHS/curug umumnya 15:30–16:00 WIB) dan Ganjil-Genap/One-Way jika area Puncak.
- Skor: 75-100 AMAN, 45-74 WASPADA, 0-44 TUNDA KUNJUNGAN. Beri 5 item packingList spesifik dan 2 alternatif Bogor yang relevan.`;

interface NominatimResultItem {
  lat?: string;
  lon?: string;
  display_name?: string;
}

export function inferCategoryFromName(name: string): SpotCategory {
  const lower = name.toLowerCase();
  if (lower.includes("curug") || lower.includes("air terjun") || lower.includes("leuwi")) {
    return "Curug";
  }
  if (lower.includes("kawah") || lower.includes("gua") || lower.includes("goa")) {
    return "Kawah & Gua";
  }
  if (
    lower.includes("bukit") ||
    lower.includes("gunung") ||
    lower.includes("pinus") ||
    lower.includes("puncak") ||
    lower.includes("camp")
  ) {
    return "Hutan Pinus & Bukit";
  }
  return "Agrowisata, Taman & Budaya";
}

interface ResolvedCustomSpotResult {
  spot: BogorSpot;
  locationStatus: "geocoded" | "fallback_bogor";
  resolvedLabel?: string;
  locationNote?: string;
}

async function resolveCustomBogorSpot(
  customSpotName: string
): Promise<ResolvedCustomSpotResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), NOMINATIM_TIMEOUT_MS);

  let lat = -6.65;
  let lon = 106.78;
  let area = "Bogor & Sekitarnya";
  let locationStatus: "geocoded" | "fallback_bogor" = "fallback_bogor";
  let resolvedLabel: string | undefined;
  let locationNote: string | undefined =
    "Lokasi spesifik tidak ditemukan di peta Bogor atau permintaan waktu habis, sehingga koordinat acuan umum Bogor digunakan.";

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
      `${customSpotName} Bogor`
    )}&bounded=1&viewbox=106.40,-6.20,107.25,-6.85&limit=1`;

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "AlamBogorSafe/1.0",
      },
      cache: "no-store",
    });

    if (response.ok) {
      const results = (await response.json()) as NominatimResultItem[];
      const match = results[0];
      const parsedLat = match?.lat ? Number.parseFloat(match.lat) : Number.NaN;
      const parsedLon = match?.lon ? Number.parseFloat(match.lon) : Number.NaN;

      if (Number.isFinite(parsedLat) && Number.isFinite(parsedLon)) {
        lat = Number(parsedLat.toFixed(4));
        lon = Number(parsedLon.toFixed(4));
        locationStatus = "geocoded";
        resolvedLabel = match.display_name;
        locationNote = undefined;
        if (match.display_name) {
          const parts = match.display_name
            .split(",")
            .map((part) => part.trim())
            .filter(Boolean);
          area = parts.slice(1, 3).join(", ") || parts[0] || area;
        }
      }
    }
  } catch {
    // Graceful fallback to central Bogor highlands coordinates
  } finally {
    clearTimeout(timeoutId);
  }

  const category = inferCategoryFromName(customSpotName);
  const slug = customSpotName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return {
    spot: {
      id: `custom-${slug || "bogor"}`,
      name: customSpotName,
      category,
      area,
      elevation: "Menyesuaikan kontur lokasi",
      elevationMeters:
        category === "Curug" || category === "Hutan Pinus & Bukit" ? 650 : 350,
      coords: { lat, lon },
      referenceCoords: {
        lat: Number((lat - 0.022).toFixed(4)),
        lon: Number((lon + 0.012).toFixed(4)),
      },
      roadAndTrail: `Destinasi kustom di wilayah ${area}; perhatikan kondisi akses jalan lokal, kontur medan, dan perubahan cuaca mikro-iklim Bogor.`,
    },
    locationStatus,
    resolvedLabel,
    locationNote,
  };
}

function normalizeStatus(score: number, rawStatus: string): SafetyStatus {
  if (
    rawStatus === "AMAN" ||
    rawStatus === "WASPADA" ||
    rawStatus === "TUNDA KUNJUNGAN"
  ) {
    return rawStatus;
  }
  if (score >= 75) return "AMAN";
  if (score >= 45) return "WASPADA";
  return "TUNDA KUNJUNGAN";
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableGeminiError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  const status =
    typeof error === "object" && error !== null && "status" in error
      ? Number((error as { status?: unknown }).status)
      : undefined;
  return (
    status === 503 ||
    status === 429 ||
    msg.includes("503") ||
    msg.includes("429") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("RESOURCE_EXHAUSTED") ||
    msg.toLowerCase().includes("high demand")
  );
}

function isModelNotFoundError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  const status =
    typeof error === "object" && error !== null && "status" in error
      ? Number((error as { status?: unknown }).status)
      : undefined;
  return status === 404 || msg.includes("404") || msg.includes("NOT_FOUND");
}

interface DataDrivenScoreResult {
  safetyScore: number;
  status: SafetyStatus;
  factors: string[];
  isRainActive: boolean;
  isHighWind: boolean;
  hasSteepOrTechnicalTerrain: boolean;
  weatherSummary: string;
}

function describeWmoWeatherCode(code: number): string {
  if (code === 0) return "Cerah";
  if (code <= 3) return "Berawan";
  if (code === 45 || code === 48) return "Berkabut";
  if (code >= 51 && code <= 57) return "Gerimis";
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "Hujan";
  if (code >= 95) return "Badai Petir";
  return "Berawan";
}

function computeDataDrivenSafetyScore(
  spot: BogorSpot,
  spotWeather: WeatherPoint,
  refWeather: WeatherPoint,
  groupProfile: GroupProfile,
  vehicleType: VehicleType
): DataDrivenScoreResult {
  let score = 96;
  const factors: string[] = [];

  const destRain = spotWeather.precipitation;
  const upstreamRain = refWeather.precipitation;
  const destCode = spotWeather.weatherCode;
  const refCode = refWeather.weatherCode;

  const hasStormCode = destCode >= 95 || refCode >= 95;
  const hasFogCode = destCode === 45 || destCode === 48 || refCode === 45 || refCode === 48;
  const isRainActive =
    destRain > 0 ||
    upstreamRain > 0 ||
    (destCode >= 51 && destCode <= 67) ||
    (destCode >= 80 && destCode <= 82);
  const isHighWind = spotWeather.windSpeed >= 20 || refWeather.windSpeed >= 25;

  // 1. Destination weather deductions (proportional to actual mm & WMO code)
  if (destRain > 0) {
    const rainPenalty = Math.max(6, Math.min(32, Math.round(destRain * 5)));
    score -= rainPenalty;
    factors.push(`Hujan di lokasi ${destRain} mm (-${rainPenalty})`);
  }
  if (hasStormCode) {
    score -= 18;
    factors.push("Kode cuaca badai petir (-18)");
  } else if (hasFogCode) {
    score -= 8;
    factors.push("Kode cuaca berkabut (-8)");
  }

  // High wind deduction
  if (spotWeather.windSpeed >= 30) {
    score -= 14;
    factors.push(`Angin kencang ${spotWeather.windSpeed} km/jam (-14)`);
  } else if (spotWeather.windSpeed >= 20) {
    score -= 6;
    factors.push(`Angin cukup kencang ${spotWeather.windSpeed} km/jam (-6)`);
  }

  // 2. Upstream / reference rain deductions (only when actual precipitation > 0)
  if (upstreamRain > 0) {
    if (spot.category === "Curug" || spot.category === "Kawah & Gua") {
      const upPenalty = Math.max(8, Math.min(30, Math.round(upstreamRain * 8)));
      score -= upPenalty;
      factors.push(`Hujan hulu ${upstreamRain} mm berisiko air bah/genangan (-${upPenalty})`);
    } else {
      const upPenalty = Math.max(4, Math.min(16, Math.round(upstreamRain * 4)));
      score -= upPenalty;
      factors.push(`Hujan di titik acuan hulu ${upstreamRain} mm (-${upPenalty})`);
    }
  }

  // 3. Terrain & elevation deductions grounded in spotData
  const trailLower = spot.roadAndTrail.toLowerCase();
  const hasSevereTerrain =
    /(curam|terjal|vertikal|offroad|tebing tinggi|longsor)/.test(trailLower);
  const hasModerateTerrain =
    /(sempit|berkelok|berbatu|licin|akar|berlumut)/.test(trailLower);
  const hasSteepOrTechnicalTerrain = hasSevereTerrain || hasModerateTerrain;

  if (hasSevereTerrain) {
    score -= 8;
    factors.push("Medan curam/terjal/tebing pada karakteristik jalur (-8)");
  } else if (hasModerateTerrain) {
    score -= 4;
    factors.push("Jalur sempit/berbatu/berpotensi licin (-4)");
  }

  if (spot.elevationMeters >= 1000) {
    score -= 4;
    factors.push(`Elevasi tinggi ${spot.elevation} (-4)`);
  }

  // 4. Vehicle & group deductions tied directly to terrain & weather
  if (
    vehicleType === "Motor Matic" &&
    (hasSevereTerrain || spot.elevationMeters >= 600 || isRainActive)
  ) {
    score -= 8;
    factors.push("Motor Matic pada jalur menanjak/curam atau basah (-8)");
  } else if (
    vehicleType === "Transportasi Umum / Jalan Kaki" &&
    (isRainActive || /(offroad|terpencil|jauh)/.test(trailLower))
  ) {
    score -= 6;
    factors.push("Transportasi umum/jalan kaki saat hujan atau akses jauh (-6)");
  }

  if (
    groupProfile === "Keluarga & Anak Kecil" &&
    (hasSevereTerrain ||
      spot.elevationMeters >= 850 ||
      isRainActive ||
      spotWeather.temp <= 18)
  ) {
    score -= 8;
    factors.push("Keluarga & Anak Kecil pada medan teknis/dingin/hujan (-8)");
  } else if (
    groupProfile === "Rombongan / Komunitas Trekking" &&
    hasSteepOrTechnicalTerrain &&
    isRainActive
  ) {
    score -= 5;
    factors.push("Rombongan trekking pada jalur teknis saat hujan (-5)");
  }

  const safetyScore = Math.max(10, Math.min(96, Math.round(score)));
  const status = normalizeStatus(safetyScore, "");
  const weatherSummary = `${describeWmoWeatherCode(destCode)} (${spotWeather.temp}°C, hujan ${destRain} mm, angin ${spotWeather.windSpeed} km/jam) | Hulu: ${describeWmoWeatherCode(refCode)} (${refWeather.temp}°C, hujan ${upstreamRain} mm)`;

  return {
    safetyScore,
    status,
    factors,
    isRainActive,
    isHighWind,
    hasSteepOrTechnicalTerrain,
    weatherSummary,
  };
}

function buildDynamicFallbackAnalysis(
  spot: BogorSpot,
  spotWeather: WeatherPoint,
  refWeather: WeatherPoint,
  departureDate: string,
  departureTime: string,
  groupProfile: GroupProfile,
  vehicleType: VehicleType,
  hasImage: boolean
): SafetyAnalysis {
  const scored = computeDataDrivenSafetyScore(
    spot,
    spotWeather,
    refWeather,
    groupProfile,
    vehicleType
  );
  const {
    safetyScore,
    status,
    isRainActive,
    isHighWind,
    hasSteepOrTechnicalTerrain,
  } = scored;
  const destRain = spotWeather.precipitation;
  const upstreamRain = refWeather.precipitation;

  const headline =
    status === "AMAN"
      ? `${spot.name} terpantau aman dikunjungi pada ${departureDate} pukul ${departureTime} WIB dengan kondisi cuaca mendukung.`
      : status === "WASPADA"
        ? `Waspadai faktor cuaca/medan menuju ${spot.name} pada ${departureDate} pukul ${departureTime} WIB.`
        : `Disarankan menunda kunjungan ke ${spot.name} pada ${departureDate} pukul ${departureTime} WIB karena kombinasi risiko cuaca dan medan.`;

  const categoryRiskNote =
    spot.category === "Curug"
      ? isRainActive
        ? "Karena terdapat hujan aktual, waspadai kenaikan debit air bah dan batu sungai licin."
        : "Saat cerah, tetap pantau warna air sungai sebagai indikator hujan di hulu."
      : spot.category === "Hutan Pinus & Bukit"
        ? isHighWind || isRainActive
          ? "Waspadai embusan angin, jarak pandang berkurang, dan potensi dahan pinus jatuh."
          : "Kondisi angin & cuaca relatif bersahabat untuk aktivitas luar ruang."
        : spot.category === "Kawah & Gua"
          ? isRainActive
            ? "Waspadai jalur akar/karst licin, genangan di lorong gua, dan kabut."
            : "Perhatikan kondisi pijakan batu/akar dan etika keselamatan area kawah/gua."
          : isHighWind
            ? "Waspadai potensi dahan pohon tua tumbang saat angin kencang."
            : "Area taman/agrowisata relatif nyaman sesuai kondisi cuaca aktual.";

  const operationalNote = spot.area.toLowerCase().includes("puncak")
    ? " Perhatikan jadwal Ganjil-Genap dan rekayasa One-Way jalur Puncak."
    : " Perhatikan batas jam masuk gerbang wisata alam (umumnya 15:30–16:00 WIB).";

  const imageFallbackNote = hasImage
    ? " Aturan cuaca & medan telah diterapkan, namun inspeksi visual foto dilewati karena mode fallback cepat aktif."
    : "";

  const terrainAndWeatherAnalysis = `Data Open-Meteo di ${spot.name}: ${scored.weatherSummary}. ${categoryRiskNote}${operationalNote}${imageFallbackNote}`;

  const vehicleNote =
    vehicleType === "Motor Matic"
      ? hasSteepOrTechnicalTerrain || spot.elevationMeters >= 600 || isRainActive
        ? "Penggunaan Motor Matic membutuhkan kewaspadaan ekstra pada turunan curam (risiko rem panas/brake fade tanpa engine braking) dan permukaan licin."
        : "Motor Matic cukup memadai untuk akses ini selama kondisi rem dan ban tetap prima."
      : vehicleType === "Motor Manual / Kopling"
        ? "Motor Manual / Kopling lebih siap menghadapi tanjakan dan dapat memanfaatkan engine braking saat turunan, namun tetap jaga jarak pengereman bila jalur basah."
        : vehicleType === "Mobil"
          ? "Mobil nyaman hingga area parkir utama, namun perhatikan lebar jalan desa/sempit dan kepadatan lalu lintas."
          : "Untuk Transportasi Umum / Jalan Kaki, cek ketersediaan angkot/ojek lokal dari titik turun utama dan siapkan pelindung hujan karena paparan langsung cuaca.";

  const groupNote =
    groupProfile === "Keluarga & Anak Kecil"
      ? " Untuk Keluarga & Anak Kecil, prioritaskan jalur landai, bawa pakaian hangat/cadangan untuk suhu dingin, dan hindari area tebing/aliran air licin."
      : groupProfile === "Rombongan / Komunitas Trekking"
        ? " Untuk Rombongan / Komunitas Trekking, jaga koordinasi barisan (leader & sweeper), bawa P3K kelompok, dan patuhi batas waktu turun sebelum gelap."
        : " Untuk Solo / Pasangan, pastikan mengabarkan rencana perjalanan ke kerabat dan pantau perubahan cuaca sebelum masuk jalur inti.";

  const vehicleAndGroupAdvice = `${vehicleNote}${groupNote}`;

  const bestWindow =
    spot.category === "Agrowisata, Taman & Budaya"
      ? "07:00 – 15:30 WIB untuk kenyamanan maksimal dan menghindari hujan sore."
      : "07:00 – 11:30 WIB, dan usahakan kembali ke area parkir sebelum pukul 15:00 WIB.";

  const packingList = [
    isRainActive
      ? "Jas hujan ponco/setelan tahan air & pelindung tas (dry bag)"
      : "Jas hujan lipat ringan untuk antisipasi hujan mikro-iklim Bogor",
    spot.category === "Curug" || spot.category === "Kawah & Gua"
      ? "Sandal gunung atau sepatu trekking bersol anti-selip"
      : "Alas kaki nyaman yang tidak licin di jalan setapak basah",
    "Air minum minimal 1 liter dan camilan berenergi",
    "P3K pribadi, obat-obatan rutin, dan powerbank terisi penuh",
    vehicleType === "Motor Matic"
      ? "Cek kampas rem & tekanan ban sebelum melibas turunan"
      : "Senter kecil/headlamp dan uang tunai untuk tiket gerbang",
  ];

  const preferSafeCitySpots = safetyScore < 65 || isRainActive || isHighWind;
  const alternatives = preferSafeCitySpots
    ? [
        {
          name:
            spot.id === "kebun-raya-bogor" ? "Situ Gede" : "Kebun Raya Bogor",
          category: "Agrowisata, Taman & Budaya",
          area:
            spot.id === "kebun-raya-bogor"
              ? "Situgede, Bogor Barat"
              : "Paledang, Bogor Tengah",
          reason:
            "Akses jalan kota datar, ramah semua kendaraan dan keluarga, serta aman dari risiko banjir bandang atau tanjakan curam.",
          difficulty: "Mudah",
        },
        {
          name:
            spot.id === "situ-gede"
              ? "Kampung Budaya Sindangbarang"
              : "Situ Gede",
          category: "Agrowisata, Taman & Budaya",
          area:
            spot.id === "situ-gede"
              ? "Tamansari, Kaki Gunung Salak"
              : "Situgede, Bogor Barat",
          reason:
            "Alternatif wisata alam/budaya yang lebih landai dan mudah dijangkau saat cuaca kurang bersahabat.",
          difficulty: "Mudah",
        },
      ]
    : [
        {
          name:
            spot.id === "curug-bidadari"
              ? "Hutan Pinus Gunung Pancar"
              : "Curug Bidadari",
          category:
            spot.id === "curug-bidadari" ? "Hutan Pinus & Bukit" : "Curug",
          area:
            spot.id === "curug-bidadari"
              ? "Babakan Madang, Sentul"
              : "Bojong Koneng, Sentul",
          reason:
            "Akses jalan beraspal lebar via Sentul City dengan area wisata yang lebih tertata.",
          difficulty: "Mudah - Sedang",
        },
        {
          name:
            spot.id === "kebun-raya-bogor" ? "Situ Gede" : "Kebun Raya Bogor",
          category: "Agrowisata, Taman & Budaya",
          area:
            spot.id === "kebun-raya-bogor"
              ? "Situgede, Bogor Barat"
              : "Paledang, Bogor Tengah",
          reason:
            "Pilihan santai dengan jalur pedestrian rapi yang ramah keluarga dan semua jenis kendaraan.",
          difficulty: "Mudah",
        },
      ];

  return {
    safetyScore,
    status,
    headline,
    terrainAndWeatherAnalysis,
    vehicleAndGroupAdvice,
    bestWindow,
    packingList,
    alternatives,
  };
}

export async function POST(request: Request) {
  console.time("analyze-request");
  try {
    let body: Partial<AnalyzeRequest>;
    try {
      body = (await request.json()) as Partial<AnalyzeRequest>;
    } catch {
      return NextResponse.json(
        { error: "Format permintaan JSON tidak valid." },
        { status: 400 }
      );
    }

    const {
      spotId,
      customSpotName,
      departureDate,
      departureTime,
      groupProfile,
      vehicleType,
      fieldImage,
    } = body;

    const trimmedCustomName = customSpotName?.trim() ?? "";

    if (
      (!spotId && !trimmedCustomName) ||
      !departureDate ||
      !departureTime ||
      !groupProfile ||
      !vehicleType
    ) {
      return NextResponse.json(
        {
          error:
            "Data belum lengkap. Pastikan destinasi, tanggal & jam keberangkatan, profil rombongan, dan jenis kendaraan telah dipilih.",
        },
        { status: 400 }
      );
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(departureDate)) {
      return NextResponse.json(
        { error: "Format tanggal keberangkatan tidak valid (gunakan YYYY-MM-DD)." },
        { status: 400 }
      );
    }

    if (!/^\d{2}:\d{2}$/.test(departureTime)) {
      return NextResponse.json(
        { error: "Format jam keberangkatan tidak valid (gunakan HH:mm)." },
        { status: 400 }
      );
    }

    let spot: BogorSpot | undefined;
    let locationStatus: LocationStatus = "curated";
    let resolvedLabel: string | undefined;
    let locationNote: string | undefined;

    if (trimmedCustomName) {
      const resolved = await resolveCustomBogorSpot(trimmedCustomName);
      spot = resolved.spot;
      locationStatus = resolved.locationStatus;
      resolvedLabel = resolved.resolvedLabel;
      locationNote = resolved.locationNote;
    } else {
      spot = BOGOR_SPOTS.find((item) => item.id === spotId);
      if (!spot) {
        return NextResponse.json(
          { error: `Destinasi dengan ID "${spotId}" tidak ditemukan.` },
          { status: 400 }
        );
      }
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY belum dikonfigurasi. Tambahkan GEMINI_API_KEY di file .env.local atau Vercel Environment Variables.",
        },
        { status: 500 }
      );
    }

    const hasFieldImage =
      Boolean(fieldImage?.data) &&
      Boolean(fieldImage?.mimeType) &&
      /^image\/(jpeg|png|webp)$/.test(fieldImage?.mimeType ?? "");

    const spotCacheKey = trimmedCustomName
      ? `custom:${trimmedCustomName.toLowerCase()}`
      : spot.id;

    const cacheKey = `${spotCacheKey}|${departureDate}|${departureTime}|${groupProfile}|${vehicleType}|${
      hasFieldImage && fieldImage ? fieldImage.data.slice(-24) : "no-img"
    }`;

    const cachedEntry = analyzeCache.get(cacheKey);
    if (cachedEntry && cachedEntry.expiresAt > Date.now()) {
      return NextResponse.json(cachedEntry.data, { status: 200 });
    }
    if (cachedEntry) {
      analyzeCache.delete(cacheKey);
    }

    const [spotWeather, refWeather] = await Promise.all([
      fetchWeatherPoint(spot.coords, departureDate, departureTime),
      fetchWeatherPoint(spot.referenceCoords, departureDate, departureTime),
    ]);

    const weather: WeatherBundle = {
      spot: spotWeather,
      reference: refWeather,
      fetchedAt: new Date().toISOString(),
    };

    const dataDriven = computeDataDrivenSafetyScore(
      spot,
      spotWeather,
      refWeather,
      groupProfile,
      vehicleType
    );

    const prompt = `${spot.name} (${spot.category}, ${spot.area}, ${spot.elevation}) | Jalur: ${spot.roadAndTrail}
Jadwal: ${departureDate} ${departureTime} WIB | ${groupProfile} | ${vehicleType} | Foto: ${hasFieldImage ? "Terlampir (inspeksi visual)" : "Tidak ada"}
Cuaca tujuan${spotWeather.isFallback ? " (fallback)" : ""}: ${describeWmoWeatherCode(spotWeather.weatherCode)} (WMO ${spotWeather.weatherCode}), ${spotWeather.temp}°C, hujan ${spotWeather.precipitation}mm (peluang ${spotWeather.precipProb}%), angin ${spotWeather.windSpeed}km/j.
Cuaca hulu${refWeather.isFallback ? " (fallback)" : ""}: ${describeWmoWeatherCode(refWeather.weatherCode)} (WMO ${refWeather.weatherCode}), ${refWeather.temp}°C, hujan ${refWeather.precipitation}mm (peluang ${refWeather.precipProb}%), angin ${refWeather.windSpeed}km/j.
Skor acuan berbasis data aktual: ${dataDriven.safetyScore}/100 (${dataDriven.status})${
      dataDriven.factors.length > 0
        ? ` | Pengurang nyata: ${dataDriven.factors.join("; ")}`
        : " | Tidak ada faktor pengurang cuaca/medan signifikan"
    }.`;

    const contents =
      hasFieldImage && fieldImage
        ? [
            { text: prompt },
            {
              inlineData: {
                data: fieldImage.data,
                mimeType: fieldImage.mimeType,
              },
            },
          ]
        : prompt;

    const runGeminiWithFallback = async (): Promise<string | undefined> => {
      const ai = new GoogleGenAI({ apiKey });
      const modelsToTry = [
        "gemini-2.5-flash",
        "gemini-2.5-flash-lite",
        "gemini-3.8-flash",
      ] as const;
      const retryDelaysMs = [500, 1200] as const;

      for (const model of modelsToTry) {
        for (let attempt = 0; attempt <= retryDelaysMs.length; attempt++) {
          try {
            const result = await ai.models.generateContent({
              model,
              contents,
              config: {
                systemInstruction: SYSTEM_INSTRUCTION,
                responseMimeType: "application/json",
                responseSchema: ANALYSIS_SCHEMA,
                thinkingConfig: { thinkingBudget: 0 },
                temperature: 0.3,
              },
            });
            if (result.text) {
              return result.text;
            }
          } catch (err) {
            if (isModelNotFoundError(err)) {
              break;
            }
            if (isRetryableGeminiError(err)) {
              if (attempt < retryDelaysMs.length) {
                await sleep(retryDelaysMs[attempt]);
                continue;
              }
              break;
            }
            throw err;
          }
        }
      }
      return undefined;
    };

    let rawText: string | undefined;
    let raceTimerId: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeoutPromise = new Promise<undefined>((resolve) => {
        raceTimerId = setTimeout(() => resolve(undefined), GEMINI_RACE_TIMEOUT_MS);
      });
      rawText = await Promise.race([runGeminiWithFallback(), timeoutPromise]);
    } catch (error) {
      console.error("Gemini analyze error:", error);
      rawText = undefined;
    } finally {
      if (raceTimerId) {
        clearTimeout(raceTimerId);
      }
    }

    let analysis: SafetyAnalysis;
    if (rawText) {
      try {
        const parsed = JSON.parse(rawText) as SafetyAnalysis;
        const clampedScore = Math.max(
          0,
          Math.min(100, Math.round(parsed.safetyScore))
        );
        analysis = {
          safetyScore: clampedScore,
          status: normalizeStatus(clampedScore, parsed.status),
          headline: parsed.headline,
          terrainAndWeatherAnalysis: parsed.terrainAndWeatherAnalysis,
          vehicleAndGroupAdvice: parsed.vehicleAndGroupAdvice,
          bestWindow: parsed.bestWindow,
          packingList: (parsed.packingList ?? []).slice(0, 5),
          alternatives: (parsed.alternatives ?? []).slice(0, 2),
        };
      } catch {
        analysis = buildDynamicFallbackAnalysis(
          spot,
          spotWeather,
          refWeather,
          departureDate,
          departureTime,
          groupProfile,
          vehicleType,
          hasFieldImage
        );
      }
    } else {
      analysis = buildDynamicFallbackAnalysis(
        spot,
        spotWeather,
        refWeather,
        departureDate,
        departureTime,
        groupProfile,
        vehicleType,
        hasFieldImage
      );
    }

    const payload: AnalyzeResponse = {
      analysis,
      weather,
      spot,
      locationStatus,
      ...(resolvedLabel ? { resolvedLabel } : {}),
      ...(locationNote ? { locationNote } : {}),
    };
    analyzeCache.set(cacheKey, {
      data: payload,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    return NextResponse.json(payload, { status: 200 });
  } finally {
    console.timeEnd("analyze-request");
  }
}
