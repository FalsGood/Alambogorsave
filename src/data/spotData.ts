export type SpotCategory =
  | "Curug"
  | "Hutan Pinus & Bukit"
  | "Agrowisata, Taman & Budaya"
  | "Kawah & Gua";

export interface Coordinates {
  lat: number;
  lon: number;
}

export interface BogorSpot {
  id: string;
  name: string;
  category: SpotCategory;
  area: string;
  elevation: string;
  elevationMeters: number;
  coords: Coordinates;
  referenceCoords: Coordinates;
  roadAndTrail: string;
}

export const SPOT_CATEGORIES: SpotCategory[] = [
  "Agrowisata, Taman & Budaya",
  "Curug",
  "Hutan Pinus & Bukit",
  "Kawah & Gua",
];

export const BOGOR_SPOTS: BogorSpot[] = [
  {
    id: "kebun-raya-bogor",
    name: "Kebun Raya Bogor",
    category: "Agrowisata, Taman & Budaya",
    area: "Paledang, Bogor Tengah",
    elevation: "260 mdpl",
    elevationMeters: 260,
    coords: { lat: -6.5976, lon: 106.7996 },
    referenceCoords: { lat: -6.615, lon: 106.805 },
    roadAndTrail:
      "Akses pusat kota sangat mudah untuk semua jenis kendaraan; jalur jalan kaki aspal dan taman luas ramah keluarga, namun waspadai pohon tua tumbang saat angin kencang atau hujan badai.",
  },
  {
    id: "curug-leuwi-hejo",
    name: "Curug Leuwi Hejo",
    category: "Curug",
    area: "Babakan Madang, Sentul",
    elevation: "450 mdpl",
    elevationMeters: 450,
    coords: { lat: -6.5824, lon: 106.9068 },
    referenceCoords: { lat: -6.605, lon: 106.925 },
    roadAndTrail:
      "Jalur perbukitan berkelok dengan tanjakan curam berbatu ke parkiran; trekking 20-30 menit menyusuri tepi sungai dan tangga batu licin saat basah.",
  },
  {
    id: "curug-cigamea",
    name: "Curug Cigamea",
    category: "Curug",
    area: "Pamijahan, Gunung Salak Endah",
    elevation: "850 mdpl",
    elevationMeters: 850,
    coords: { lat: -6.6853, lon: 106.6897 },
    referenceCoords: { lat: -6.712, lon: 106.705 },
    roadAndTrail:
      "Tanjakan panjang kawasan TNGHS rawan kabut sore hari; ratusan anak tangga batu curam dan lembap dekat aliran tebing.",
  },
  {
    id: "curug-cikuluwung",
    name: "Curug Cikuluwung",
    category: "Curug",
    area: "Pamijahan, Bogor Barat",
    elevation: "620 mdpl",
    elevationMeters: 620,
    coords: { lat: -6.6631, lon: 106.6789 },
    referenceCoords: { lat: -6.695, lon: 106.692 },
    roadAndTrail:
      "Jalan desa sempit menurun tajam ke lembah; ngarai sempit diapit tebing tinggi yang sangat sensitif terhadap hujan di hulu.",
  },
  {
    id: "curug-nangka",
    name: "Curug Nangka",
    category: "Curug",
    area: "Tamansari, Kaki Gunung Salak",
    elevation: "750 mdpl",
    elevationMeters: 750,
    coords: { lat: -6.6708, lon: 106.7275 },
    referenceCoords: { lat: -6.698, lon: 106.725 },
    roadAndTrail:
      "Aspal menanjak cukup ramah mobil keluarga namun menyempit di 1 km terakhir; jalur hutan pinus dan aliran sungai berbatu.",
  },
  {
    id: "curug-bidadari",
    name: "Curug Bidadari",
    category: "Curug",
    area: "Bojong Koneng, Sentul",
    elevation: "400 mdpl",
    elevationMeters: 400,
    coords: { lat: -6.5975, lon: 106.8986 },
    referenceCoords: { lat: -6.62, lon: 106.91 },
    roadAndTrail:
      "Akses jalan lebar beraspal mulus via Sentul City; area wisata tertata dengan kolam landai yang ramah keluarga dan anak-anak.",
  },
  {
    id: "gunung-pancar",
    name: "Hutan Pinus Gunung Pancar",
    category: "Hutan Pinus & Bukit",
    area: "Babakan Madang, Sentul",
    elevation: "800 mdpl",
    elevationMeters: 800,
    coords: { lat: -6.5786, lon: 106.8794 },
    referenceCoords: { lat: -6.592, lon: 106.888 },
    roadAndTrail:
      "Akses menanjak dengan beberapa bagian tanah/batu berundak; area hutan pinus teduh namun rawan cabang jatuh/angin kencang saat badai.",
  },
  {
    id: "bukit-alesano",
    name: "Bukit Alesano",
    category: "Hutan Pinus & Bukit",
    area: "Cijeruk, Kaki Gunung Salak",
    elevation: "900 mdpl",
    elevationMeters: 900,
    coords: { lat: -6.7167, lon: 106.7611 },
    referenceCoords: { lat: -6.73, lon: 106.755 },
    roadAndTrail:
      "Jalur menanjak menantang dan sempit menjelang puncak bukit; area camping/pandang terbuka yang rawan kabut tebal dan angin saat hujan.",
  },
  {
    id: "gunung-mas",
    name: "Kebun Teh Gunung Mas",
    category: "Agrowisata, Taman & Budaya",
    area: "Cisarua, Puncak",
    elevation: "1,200 mdpl",
    elevationMeters: 1200,
    coords: { lat: -6.7158, lon: 106.9564 },
    referenceCoords: { lat: -6.732, lon: 106.95 },
    roadAndTrail:
      "Akses jalur Puncak (perhatikan sistem buka-tutup/one-way & cuaca); jalur jalan kebun tertata namun suhu dingin dan berkabut saat hujan.",
  },
  {
    id: "taman-safari-indonesia",
    name: "Taman Safari Indonesia",
    category: "Agrowisata, Taman & Budaya",
    area: "Cisarua, Puncak",
    elevation: "1,100 mdpl",
    elevationMeters: 1100,
    coords: { lat: -6.7192, lon: 106.9503 },
    referenceCoords: { lat: -6.735, lon: 106.955 },
    roadAndTrail:
      "Akses utama jalur Puncak yang bergantung pada jadwal buka-tutup (one-way) dan ganjil-genap; area berkendara aman untuk mobil, namun wahana jalan kaki rawan hujan dan kabut sore.",
  },
  {
    id: "situ-gede",
    name: "Situ Gede",
    category: "Agrowisata, Taman & Budaya",
    area: "Situgede, Bogor Barat",
    elevation: "260 mdpl",
    elevationMeters: 260,
    coords: { lat: -6.5572, lon: 106.7517 },
    referenceCoords: { lat: -6.575, lon: 106.745 },
    roadAndTrail:
      "Akses jalan kota/pinggiran yang relatif datar dan mudah dijangkau semua kendaraan; jalur santai di tepi danau dan hutan kota.",
  },
  {
    id: "kampung-budaya-sindangbarang",
    name: "Kampung Budaya Sindangbarang",
    category: "Agrowisata, Taman & Budaya",
    area: "Tamansari, Kaki Gunung Salak",
    elevation: "600 mdpl",
    elevationMeters: 600,
    coords: { lat: -6.6639, lon: 106.7486 },
    referenceCoords: { lat: -6.685, lon: 106.74 },
    roadAndTrail:
      "Akses jalan desa beraspal menanjak dari arah Ciapus; area terbuka dengan bangunan adat bambu/kayu dan tangga batu yang licin saat hujan.",
  },
  {
    id: "kawah-ratu",
    name: "Kawah Ratu Gunung Salak",
    category: "Kawah & Gua",
    area: "Gunung Bunder / Pamijahan",
    elevation: "1,435 mdpl",
    elevationMeters: 1435,
    coords: { lat: -6.7267, lon: 106.7139 },
    referenceCoords: { lat: -6.735, lon: 106.72 },
    roadAndTrail:
      "Trekking pendakian cukup panjang dan terjal dengan akar/batu licin, suhu sejuk-dingin, serta gas belerang & kabut di area kawah.",
  },
  {
    id: "goa-agung-garunggang",
    name: "Goa Agung Garunggang",
    category: "Kawah & Gua",
    area: "Babakan Madang, Sentul",
    elevation: "550 mdpl",
    elevationMeters: 550,
    coords: { lat: -6.5897, lon: 106.9231 },
    referenceCoords: { lat: -6.605, lon: 106.93 },
    roadAndTrail:
      "Jalur trekking perbukitan tanah merah dan bebatuan karst yang sangat licin saat hujan; akses masuk mulut gua vertikal membutuhkan kehati-hatian ekstra.",
  },
];
