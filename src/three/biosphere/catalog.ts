import type { MarineArchetype, ZoneId } from '../../lib/types';

export type MarineHabitat = 'shallow' | 'reef' | 'kelp' | 'wreck' | 'pelagic' | 'trench' | 'cave' | 'surface' | 'sand';
export type MarineBehavior = 'schooling' | 'cruise' | 'patrol' | 'hover' | 'benthic_crawl' | 'ambush' | 'drift' | 'breach' | 'cleaner' | 'dart';
export type MarineEffect = 'none' | 'ink' | 'puff' | 'sting' | 'spark' | 'biolum_flash' | 'bubbles' | 'sand_puff' | 'spout' | 'glide' | 'flash_school';
export type MarineDiet = 'Herbivora' | 'Karnivora' | 'Omnivora' | 'Planktivora' | 'Detritivora';
export type MarineThreat = 'peaceful' | 'skittish' | 'defensive' | 'predator';
export type MarineWeatherPref = 'any' | 'sun' | 'storm' | 'night' | 'rain' | 'fog';
export type MarineCategory =
  | 'Ikan Karang'
  | 'Ikan Pelagis'
  | 'Belut & Ular Laut'
  | 'Hiu & Pari'
  | 'Sefalopoda'
  | 'Ubur-ubur'
  | 'Krustasea'
  | 'Penyu & Mamalia'
  | 'Kuda Laut & Pipa'
  | 'Ekinodermata'
  | 'Laut Dalam'
  | 'Ikan Spesialis';

export interface MarineSpeciesDef {
  id: string;
  nameId: string;
  nameEn: string;
  scientificName: string;
  archetype: MarineArchetype;
  category: MarineCategory;
  habitat: MarineHabitat;
  zoneHint: ZoneId;
  depthMin: number;
  depthMax: number;
  size: number;
  aspect: [number, number, number];
  speed: number;
  behavior: MarineBehavior;
  schoolCount: number;
  diet: MarineDiet;
  threat: MarineThreat;
  effect: MarineEffect;
  weatherPref: MarineWeatherPref;
  color1: string;
  color2: string;
  color3: string;
  pattern: 0 | 1 | 2 | 3 | 4 | 5; // 0=countershade, 1=v-bars, 2=h-stripes, 3=spots, 4=gradient, 5=glow-bands
  biolum: number;
  tailFreq: number;
  tailAmp: number;
  description: string;
}

type RawRow = [
  string, // id
  string, // nameId
  string, // nameEn
  string, // scientificName
  MarineArchetype,
  MarineCategory,
  MarineHabitat,
  number, // depthMin
  number, // depthMax
  number, // size
  [number, number, number], // aspect
  number, // speed
  MarineBehavior,
  number, // schoolCount
  MarineDiet,
  MarineThreat,
  MarineEffect,
  MarineWeatherPref,
  string, // color1
  string, // color2
  string, // color3
  0 | 1 | 2 | 3 | 4 | 5, // pattern
  number, // biolum
  number, // tailFreq
  number, // tailAmp
  string? // optional description (or filled from DESCRIPTIONS_FALLBACK)
];

const HABITAT_TO_ZONE: Record<MarineHabitat, ZoneId> = {
  shallow: 'beach',
  sand: 'socials',
  reef: 'profile',
  kelp: 'experiences',
  wreck: 'projects',
  pelagic: 'achievements',
  surface: 'pier',
  trench: 'skills',
  cave: 'cave',
};

const RAW_SPECIES: RawRow[] = [
  // ── A. IKAN KARANG & CAKRAM (26 species) ──
  ['sp_001', 'Ikan Badut Ocellaris', 'Ocellaris Clownfish', 'Amphiprion ocellaris', 'reef_disc_fish', 'Ikan Karang', 'reef', 3, 12, 0.42, [0.7, 0.95, 1.15], 2.8, 'hover', 3, 'Omnivora', 'peaceful', 'none', 'sun', '#f97316', '#f8fafc', '#1e293b', 1, 0, 7.2, 0.24, 'Hidup bersimbiosis di antara tentakel anemon karang dangkal.'],
  ['sp_002', 'Ikan Badut Marun', 'Maroon Clownfish', 'Premnas biaculeatus', 'reef_disc_fish', 'Ikan Karang', 'reef', 4, 14, 0.48, [0.72, 1.0, 1.18], 2.6, 'hover', 2, 'Omnivora', 'defensive', 'none', 'sun', '#9f1239', '#fef08a', '#fb7185', 1, 0, 6.8, 0.22, 'Berwarna merah marun pekat dengan garis kuning emas tegas.'],
  ['sp_003', 'Ikan Badut Tomat', 'Tomato Clownfish', 'Amphiprion frenatus', 'reef_disc_fish', 'Ikan Karang', 'reef', 3, 12, 0.44, [0.72, 0.96, 1.14], 2.8, 'hover', 2, 'Omnivora', 'peaceful', 'none', 'any', '#ef4444', '#f8fafc', '#0f172a', 1, 0, 7.0, 0.24, 'Ciri khas satu garis putih vertikal tepat di belakang mata.'],
  ['sp_004', 'Ikan Badut Skunk', 'Pink Skunk Clownfish', 'Amphiprion perideraion', 'reef_disc_fish', 'Ikan Karang', 'reef', 4, 14, 0.40, [0.68, 0.94, 1.15], 3.0, 'hover', 3, 'Omnivora', 'peaceful', 'none', 'sun', '#fda4af', '#fff7ed', '#fb923c', 2, 0, 7.5, 0.23, 'Memiliki garis putih memanjang di sepanjang punggungnya.'],
  ['sp_005', 'Kepe-kepe Garis Emas', 'Raccoon Butterflyfish', 'Chaetodon lunula', 'reef_disc_fish', 'Ikan Karang', 'reef', 4, 15, 0.56, [0.58, 1.25, 1.05], 3.2, 'cruise', 2, 'Omnivora', 'skittish', 'none', 'sun', '#facc15', '#1e293b', '#fef9c3', 1, 0, 6.4, 0.20, 'Aktif berkeliling karang berdua mencari alga dan polip kecil.'],
  ['sp_006', 'Kepe-kepe Hidung Panjang', 'Longnose Butterflyfish', 'Forcipiger flavissimus', 'reef_disc_fish', 'Ikan Karang', 'reef', 4, 16, 0.54, [0.52, 1.22, 1.15], 3.3, 'hover', 2, 'Karnivora', 'skittish', 'none', 'sun', '#fde047', '#0f172a', '#f8fafc', 0, 0, 6.8, 0.20, 'Moncong ramping dipakai menjangkau celah karang sempit.'],
  ['sp_007', 'Kepe-kepe Benang', 'Threadfin Butterflyfish', 'Chaetodon auriga', 'reef_disc_fish', 'Ikan Karang', 'reef', 4, 15, 0.55, [0.54, 1.24, 1.05], 3.2, 'cruise', 2, 'Omnivora', 'peaceful', 'none', 'sun', '#f8fafc', '#facc15', '#0f172a', 1, 0, 6.2, 0.20, 'Bintik mata hitam di sirip belakang mengelabui predator.'],
  ['sp_008', 'Kepe-kepe Tembaga', 'Copperband Butterflyfish', 'Chelmon rostratus', 'reef_disc_fish', 'Ikan Karang', 'reef', 4, 15, 0.56, [0.5, 1.28, 1.1], 3.0, 'hover', 2, 'Karnivora', 'skittish', 'none', 'any', '#f1f5f9', '#f97316', '#0f172a', 1, 0, 6.0, 0.20, 'Garis vertikal tembaga elegan dan sirip punggung berujung tinggi.'],
  ['sp_009', 'Moorish Idol', 'Moorish Idol', 'Zanclus cornutus', 'reef_disc_fish', 'Ikan Karang', 'reef', 4, 18, 0.62, [0.46, 1.48, 1.06], 3.4, 'cruise', 3, 'Omnivora', 'peaceful', 'none', 'sun', '#f8fafc', '#0f172a', '#facc15', 1, 0, 5.8, 0.22, 'Sirip punggung menjuntai panjang seperti panji di laguna tropis.'],
  ['sp_010', 'Botana Biru (Dory)', 'Regal Blue Tang', 'Paracanthurus hepatus', 'reef_disc_fish', 'Ikan Karang', 'reef', 3, 15, 0.52, [0.56, 1.08, 1.16], 4.2, 'schooling', 4, 'Herbivora', 'skittish', 'flash_school', 'sun', '#2563eb', '#0f172a', '#facc15', 2, 0, 7.8, 0.25, 'Perenang cepat berjumbai ekor kuning yang menyukai arus jernih.'],
  ['sp_011', 'Botana Kuning', 'Yellow Tang', 'Zebrasoma flavescens', 'reef_disc_fish', 'Ikan Karang', 'reef', 3, 14, 0.48, [0.52, 1.18, 1.06], 3.6, 'schooling', 4, 'Herbivora', 'skittish', 'none', 'sun', '#facc15', '#fef08a', '#f59e0b', 0, 0, 7.2, 0.22, 'Memakan lumut di bebatuan sehingga menjaga kesehatan terumbu.'],
  ['sp_012', 'Botana Layar', 'Sailfin Tang', 'Zebrasoma velifer', 'reef_disc_fish', 'Ikan Karang', 'reef', 4, 16, 0.64, [0.48, 1.38, 1.08], 3.1, 'cruise', 2, 'Herbivora', 'peaceful', 'none', 'any', '#cbd5e1', '#1e293b', '#facc15', 1, 0, 6.2, 0.21, 'Mengembangkan sirip layar besar saat menandai wilayahnya.'],
  ['sp_013', 'Botana Dada Bubuk', 'Powder Blue Tang', 'Acanthurus leucosternon', 'reef_disc_fish', 'Ikan Karang', 'reef', 4, 15, 0.54, [0.54, 1.1, 1.12], 4.0, 'cruise', 3, 'Herbivora', 'peaceful', 'none', 'sun', '#38bdf8', '#facc15', '#0f172a', 4, 0, 7.5, 0.23, 'Tubuh biru pastel terang dengan wajah hitam kontras.'],
  ['sp_014', 'Botana Badut', 'Clown Surgeonfish', 'Acanthurus lineatus', 'reef_disc_fish', 'Ikan Karang', 'shallow', 3, 11, 0.54, [0.54, 1.06, 1.18], 4.3, 'patrol', 2, 'Herbivora', 'defensive', 'none', 'sun', '#facc15', '#2563eb', '#0f172a', 2, 0, 7.9, 0.26, 'Garis biru-kuning mencolok, agresif menjaga padang alga dangkal.'],
  ['sp_015', 'Angel Kaisar', 'Emperor Angelfish', 'Pomacanthus imperator', 'reef_disc_fish', 'Ikan Karang', 'wreck', 6, 20, 0.72, [0.5, 1.28, 1.15], 3.0, 'patrol', 1, 'Omnivora', 'peaceful', 'none', 'any', '#1d4ed8', '#facc15', '#0f172a', 2, 0, 5.4, 0.19, 'Pola garis diagonal kuning-biru megah penghuni kapal karam.'],
  ['sp_016', 'Angel Agung', 'Regal Angelfish', 'Pygoplites diacanthus', 'reef_disc_fish', 'Ikan Karang', 'reef', 5, 18, 0.62, [0.5, 1.24, 1.1], 3.1, 'cruise', 2, 'Omnivora', 'skittish', 'none', 'sun', '#f97316', '#f8fafc', '#1e40af', 1, 0, 5.8, 0.2, 'Pemalu, suka melintas di bawah gua kecil dan lengkung karang.'],
  ['sp_017', 'Angel Ratu', 'Queen Angelfish', 'Holacanthus ciliaris', 'reef_disc_fish', 'Ikan Karang', 'reef', 5, 19, 0.70, [0.48, 1.32, 1.12], 3.0, 'cruise', 1, 'Omnivora', 'peaceful', 'none', 'sun', '#0ea5e9', '#facc15', '#3b82f6', 4, 0, 5.5, 0.2, 'Memiliki tanda mahkota biru bertepi emas di atas dahinya.'],
  ['sp_018', 'Angel Api', 'Flame Angelfish', 'Centropyge loricula', 'reef_disc_fish', 'Ikan Karang', 'reef', 4, 14, 0.42, [0.58, 1.08, 1.1], 3.6, 'dart', 2, 'Omnivora', 'skittish', 'none', 'sun', '#ef4444', '#0f172a', '#2563eb', 1, 0, 7.6, 0.24, 'Merah menyala seperti bara api di sela cabang karang.'],
  ['sp_019', 'Angel Biru Ring', 'Blue Ring Angelfish', 'Pomacanthus annularis', 'reef_disc_fish', 'Ikan Karang', 'wreck', 7, 22, 0.76, [0.5, 1.32, 1.14], 2.9, 'patrol', 1, 'Omnivora', 'peaceful', 'none', 'any', '#b45309', '#38bdf8', '#f8fafc', 2, 0, 5.2, 0.19, 'Memiliki cincin biru bercahaya khas tepat di atas sirip dada.'],
  ['sp_020', 'Ikan Bendera', 'Longfin Bannerfish', 'Heniochus acuminatus', 'reef_disc_fish', 'Ikan Karang', 'reef', 5, 18, 0.60, [0.46, 1.44, 1.02], 3.3, 'schooling', 4, 'Planktivora', 'peaceful', 'none', 'any', '#f8fafc', '#0f172a', '#facc15', 1, 0, 6.2, 0.21, 'Kerabat ikan kepe-kepe yang berenang beriringan di lereng karang.'],
  ['sp_021', 'Ikan Kelelawar Bulat', 'Circular Batfish', 'Platax orbicularis', 'reef_disc_fish', 'Ikan Karang', 'wreck', 6, 20, 0.85, [0.38, 1.62, 0.96], 2.5, 'hover', 2, 'Omnivora', 'peaceful', 'none', 'any', '#94a3b8', '#334155', '#e2e8f0', 1, 0, 4.6, 0.18, 'Tubuh pipih tinggi menyerupai daun melayang di sekitar bangkai kapal.'],
  ['sp_022', 'Ikan Kakatua Biru', 'Blue Parrotfish', 'Scarus coeruleus', 'reef_disc_fish', 'Ikan Karang', 'reef', 4, 16, 0.82, [0.68, 0.96, 1.35], 3.4, 'cruise', 2, 'Herbivora', 'peaceful', 'sand_puff', 'sun', '#0284c7', '#38bdf8', '#e0f2fe', 4, 0, 5.8, 0.22, 'Paruh kuatnya mengikis alga dan menghasilkan pasir putih pantai.'],
  ['sp_023', 'Ikan Kakatua Pelangi', 'Rainbow Parrotfish', 'Scarus guacamaia', 'reef_disc_fish', 'Ikan Karang', 'kelp', 5, 18, 0.92, [0.7, 0.98, 1.38], 3.2, 'cruise', 2, 'Herbivora', 'peaceful', 'none', 'sun', '#10b981', '#f97316', '#38bdf8', 4, 0, 5.4, 0.22, 'Kakatua terbesar di terumbu, warna zamrud-jingga memukau.'],
  ['sp_024', 'Ikan Kakatua Punuk', 'Bumphead Parrotfish', 'Bolbometopon muricatum', 'reef_disc_fish', 'Ikan Karang', 'reef', 7, 22, 1.25, [0.72, 1.08, 1.38], 2.9, 'schooling', 3, 'Herbivora', 'peaceful', 'bubbles', 'any', '#334155', '#64748b', '#94a3b8', 0, 0, 4.4, 0.22, 'Berpatroli berkelompok memecahkan karang mati menjadi pasir.'],
  ['sp_025', 'Triggerfish Badut', 'Clown Triggerfish', 'Balistoides conspicillum', 'reef_disc_fish', 'Ikan Karang', 'reef', 5, 18, 0.66, [0.58, 1.18, 1.16], 3.2, 'patrol', 1, 'Karnivora', 'defensive', 'none', 'any', '#0f172a', '#f8fafc', '#facc15', 3, 0, 6.2, 0.2, 'Totol putih besar di perut dan bibir kuning cerah yang mencolok.'],
  ['sp_026', 'Triggerfish Picasso', 'Picasso Triggerfish', 'Rhinecanthus aculeatus', 'reef_disc_fish', 'Ikan Karang', 'shallow', 3, 10, 0.56, [0.58, 1.12, 1.15], 3.4, 'patrol', 1, 'Omnivora', 'defensive', 'sand_puff', 'sun', '#e2e8f0', '#0f172a', '#38bdf8', 1, 0, 6.8, 0.22, 'Pola abstrak bak lukisan kubisme; pandai meniup pasir mencari mangsa.'],

  // ── B. IKAN PELAGIS & KAWANAN (26 species) ──
  ['sp_027', 'Tuna Sirip Kuning', 'Yellowfin Tuna', 'Thunnus albacares', 'fusiform_fish', 'Ikan Pelagis', 'pelagic', 4, 20, 1.12, [0.85, 0.92, 1.48], 6.4, 'schooling', 3, 'Karnivora', 'peaceful', 'flash_school', 'any', '#1e3a8a', '#e2e8f0', '#facc15', 0, 0, 8.8, 0.28, 'Perenang jarak jauh super cepat dengan sirip kuning sabit.'],
  ['sp_028', 'Tuna Sirip Biru', 'Bluefin Tuna', 'Thunnus thynnus', 'fusiform_fish', 'Ikan Pelagis', 'pelagic', 6, 24, 1.38, [0.92, 0.98, 1.5], 6.8, 'cruise', 2, 'Karnivora', 'peaceful', 'bubbles', 'any', '#0f2942', '#cbd5e1', '#38bdf8', 0, 0, 8.2, 0.28, 'Dapat menghangatkan otot tubuhnya saat menyelam ke air dingin.'],
  ['sp_029', 'Tuna Mata Besar', 'Bigeye Tuna', 'Thunnus obesus', 'fusiform_fish', 'Ikan Pelagis', 'pelagic', 8, 28, 1.18, [0.9, 1.0, 1.42], 5.8, 'cruise', 2, 'Karnivora', 'peaceful', 'none', 'night', '#1e40af', '#dbeafe', '#fde047', 0, 0, 7.6, 0.25, 'Bermigrasi vertikal ke permukaan saat malam tiba.'],
  ['sp_030', 'Ikan Tongkol', 'Skipjack Tuna', 'Katsuwonus pelamis', 'fusiform_fish', 'Ikan Pelagis', 'pelagic', 3, 18, 0.72, [0.78, 0.85, 1.38], 6.2, 'schooling', 5, 'Karnivora', 'skittish', 'flash_school', 'sun', '#1e3a8a', '#e2e8f0', '#64748b', 2, 0, 9.6, 0.28, 'Berkerumun rapat di perairan terbuka berburu ikan teri.'],
  ['sp_031', 'Lemadang (Mahi-mahi)', 'Mahi-mahi', 'Coryphaena hippurus', 'fusiform_fish', 'Ikan Pelagis', 'surface', 2, 12, 1.02, [0.58, 1.15, 1.48], 6.0, 'breach', 2, 'Karnivora', 'peaceful', 'glide', 'sun', '#10b981', '#facc15', '#38bdf8', 4, 0, 8.4, 0.28, 'Kilau hijau-emas-biru berkilatan saat melompati ombak cerah.'],
  ['sp_032', 'Barakuda Besar', 'Great Barracuda', 'Sphyraena barracuda', 'fusiform_fish', 'Ikan Pelagis', 'wreck', 4, 18, 1.24, [0.52, 0.62, 2.25], 6.5, 'patrol', 1, 'Karnivora', 'predator', 'bubbles', 'any', '#64748b', '#e2e8f0', '#1e293b', 1, 0, 7.5, 0.28, 'Predator ramping bergigi tajam, menyergap dalam hitungan milidetik.'],
  ['sp_033', 'Barakuda Chevron', 'Chevron Barracuda', 'Sphyraena qenie', 'fusiform_fish', 'Ikan Pelagis', 'pelagic', 5, 20, 0.88, [0.5, 0.58, 2.0], 5.2, 'schooling', 6, 'Karnivora', 'skittish', 'flash_school', 'any', '#94a3b8', '#f1f5f9', '#334155', 1, 0, 7.8, 0.26, 'Membentuk pusaran tornado perak raksasa di laut lepas.'],
  ['sp_034', 'Kuwe Gerong', 'Giant Trevally', 'Caranx ignobilis', 'fusiform_fish', 'Ikan Pelagis', 'reef', 5, 20, 1.08, [0.68, 1.1, 1.28], 5.4, 'patrol', 2, 'Karnivora', 'predator', 'bubbles', 'storm', '#475569', '#e2e8f0', '#94a3b8', 0, 0, 7.2, 0.26, 'Predator karang tangguh yang aktif saat arus dan badai menguat.'],
  ['sp_035', 'Kuwe Biru', 'Bluefin Trevally', 'Caranx melampygus', 'fusiform_fish', 'Ikan Pelagis', 'reef', 4, 18, 0.82, [0.65, 1.04, 1.24], 5.2, 'cruise', 3, 'Karnivora', 'peaceful', 'flash_school', 'sun', '#0284c7', '#e2e8f0', '#06b6d4', 3, 0, 7.6, 0.24, 'Sirip biru elektrik berkilau indah di bawah pantulan cahaya matahari.'],
  ['sp_036', 'Kembung Banjar', 'Indian Mackerel', 'Rastrelliger kanagurta', 'fusiform_fish', 'Ikan Pelagis', 'pelagic', 2, 14, 0.44, [0.62, 0.78, 1.3], 5.6, 'schooling', 7, 'Planktivora', 'skittish', 'flash_school', 'any', '#0d9488', '#f1f5f9', '#facc15', 3, 0, 10.2, 0.30, 'Berenang serempak bagai kilatan perak saat menghindar.'],
  ['sp_037', 'Sarden Pasifik', 'Pacific Sardine', 'Sardinops sagax', 'fusiform_fish', 'Ikan Pelagis', 'surface', 2, 12, 0.34, [0.52, 0.72, 1.35], 5.4, 'schooling', 8, 'Planktivora', 'skittish', 'flash_school', 'any', '#38bdf8', '#f8fafc', '#1e3a8a', 0, 0, 11.0, 0.32, 'Membentuk bola umpan rapat yang membelah ombak secara sinkron.'],
  ['sp_038', 'Teri Biru', 'Blue Anchovy', 'Engraulis encrasicolus', 'fusiform_fish', 'Ikan Pelagis', 'shallow', 2, 10, 0.28, [0.46, 0.64, 1.4], 5.2, 'schooling', 8, 'Planktivora', 'skittish', 'flash_school', 'sun', '#60a5fa', '#f8fafc', '#94a3b8', 2, 0, 11.6, 0.34, 'Ikan mungil lincah favorit kawanan burung laut dan tuna.'],
  ['sp_039', 'Ikan Terbang Tropis', 'Tropical Flying Fish', 'Exocoetus volitans', 'fusiform_fish', 'Ikan Pelagis', 'surface', 1, 6, 0.50, [0.98, 0.62, 1.5], 6.4, 'breach', 5, 'Planktivora', 'skittish', 'glide', 'storm', '#0284c7', '#e0f2fe', '#93c5fd', 0, 0, 10.0, 0.3, 'Melompat dan melayang jauh di atas permukaan saat angin kencang!'],
  ['sp_040', 'Ikan Jarum (Needlefish)', 'Hound Needlefish', 'Tylosurus crocodilus', 'fusiform_fish', 'Ikan Pelagis', 'surface', 1, 5, 0.68, [0.38, 0.44, 2.35], 6.2, 'breach', 3, 'Karnivora', 'skittish', 'glide', 'sun', '#0d9488', '#f1f5f9', '#38bdf8', 0, 0, 9.8, 0.28, 'Melesat di permukaan bak anak panah menghindari kejaran predator.'],
  ['sp_041', 'Marlin Biru', 'Blue Marlin', 'Makaira nigricans', 'fusiform_fish', 'Ikan Pelagis', 'pelagic', 3, 20, 1.62, [0.68, 0.92, 2.15], 7.2, 'breach', 1, 'Karnivora', 'peaceful', 'spout', 'storm', '#1d4ed8', '#e2e8f0', '#38bdf8', 1, 0, 7.2, 0.28, 'Raksasa samudra berpedang panjang yang sanggup melesat cepat.'],
  ['sp_042', 'Ikan Layaran', 'Indo-Pacific Sailfish', 'Istiophorus platypterus', 'fusiform_fish', 'Ikan Pelagis', 'pelagic', 3, 18, 1.52, [0.58, 1.42, 2.05], 7.4, 'breach', 1, 'Karnivora', 'peaceful', 'glide', 'sun', '#0284c7', '#f8fafc', '#1e1b4b', 3, 0, 7.8, 0.3, 'Salah satu ikan tercepat di dunia dengan sirip punggung mirip layar.'],
  ['sp_043', 'Ikan Todak', 'Swordfish', 'Xiphias gladius', 'fusiform_fish', 'Ikan Pelagis', 'trench', 12, 34, 1.48, [0.68, 0.88, 2.1], 6.8, 'patrol', 1, 'Karnivora', 'predator', 'bubbles', 'night', '#1e293b', '#94a3b8', '#334155', 0, 0, 7.0, 0.28, 'Menyelam ke palung gelap dan naik berburu cumi saat malam.'],
  ['sp_044', 'Wahoo', 'Wahoo', 'Acanthocybium solandri', 'fusiform_fish', 'Ikan Pelagis', 'pelagic', 4, 20, 1.18, [0.58, 0.72, 1.98], 7.0, 'cruise', 2, 'Karnivora', 'peaceful', 'flash_school', 'any', '#1d4ed8', '#cbd5e1', '#0ea5e9', 1, 0, 8.6, 0.28, 'Tubuh ramping bergaris vertikal biru kobalt, sangat gesit.'],
  ['sp_045', 'Tenggiri Spanyol', 'Spanish Mackerel', 'Scomberomorus commerson', 'fusiform_fish', 'Ikan Pelagis', 'pelagic', 4, 18, 0.96, [0.6, 0.78, 1.8], 6.0, 'cruise', 3, 'Karnivora', 'peaceful', 'flash_school', 'any', '#0f766e', '#e2e8f0', '#334155', 1, 0, 8.2, 0.26, 'Perenang tangkas di sepanjang batas karang dan laut terbuka.'],
  ['sp_046', 'Kakap Merah', 'Red Snapper', 'Lutjanus campechanus', 'fusiform_fish', 'Ikan Pelagis', 'wreck', 7, 22, 0.72, [0.68, 1.05, 1.24], 3.8, 'schooling', 4, 'Karnivora', 'peaceful', 'none', 'any', '#ef4444', '#fca5a5', '#fef2f2', 0, 0, 6.4, 0.22, 'Sering berkumpul di dekat struktur kapal karam dan terumbu dalam.'],
  ['sp_047', 'Kakap Kuning Biru', 'Bluestripe Snapper', 'Lutjanus kasmira', 'fusiform_fish', 'Ikan Pelagis', 'reef', 5, 16, 0.56, [0.66, 0.96, 1.26], 4.0, 'schooling', 6, 'Karnivora', 'skittish', 'flash_school', 'sun', '#facc15', '#38bdf8', '#fef08a', 2, 0, 7.2, 0.24, 'Kumpulan kuning cemerlang bergaris biru yang memenuhi tepi karang.'],
  ['sp_048', 'Ekor Kuning (Fusilier)', 'Yellowback Fusilier', 'Caesio xanthonota', 'fusiform_fish', 'Ikan Pelagis', 'reef', 4, 16, 0.48, [0.6, 0.8, 1.32], 5.0, 'schooling', 7, 'Planktivora', 'skittish', 'flash_school', 'sun', '#2563eb', '#facc15', '#e0f2fe', 4, 0, 9.2, 0.28, 'Menari lincah di atas puncak karang memakan plankton hanyut.'],
  ['sp_049', 'Anthias Oranye', 'Lyretail Anthias', 'Pseudanthias squamipinnis', 'fusiform_fish', 'Ikan Pelagis', 'reef', 3, 14, 0.36, [0.58, 0.86, 1.26], 4.6, 'schooling', 7, 'Planktivora', 'skittish', 'flash_school', 'sun', '#f97316', '#f43f5e', '#fde047', 4, 0, 9.8, 0.28, 'Kawanan jingga-merah muda yang berhamburan di atas koral meja.'],
  ['sp_050', 'Chromis Hijau', 'Blue-Green Chromis', 'Chromis viridis', 'fusiform_fish', 'Ikan Pelagis', 'shallow', 3, 10, 0.34, [0.6, 0.88, 1.22], 4.2, 'schooling', 7, 'Planktivora', 'skittish', 'flash_school', 'sun', '#2dd4bf', '#38bdf8', '#a7f3d0', 4, 0, 9.4, 0.26, 'Berkilau pirus berkumpul tepat di atas cabang karang tanduk.'],
  ['sp_051', 'Ikan Bandeng Laut', 'Milkfish', 'Chanos chanos', 'fusiform_fish', 'Ikan Pelagis', 'shallow', 2, 10, 0.68, [0.64, 0.82, 1.48], 4.8, 'schooling', 5, 'Herbivora', 'skittish', 'flash_school', 'any', '#cbd5e1', '#f8fafc', '#64748b', 0, 0, 7.8, 0.24, 'Tubuh keperakan mulus yang gemar berenang dekat pantai berombak.'],
  ['sp_052', 'Salmon Atlantik', 'Atlantic Salmon', 'Salmo salar', 'fusiform_fish', 'Ikan Pelagis', 'kelp', 4, 16, 0.78, [0.68, 0.82, 1.56], 5.0, 'breach', 3, 'Karnivora', 'peaceful', 'bubbles', 'rain', '#94a3b8', '#e2e8f0', '#fb7185', 3, 0, 7.4, 0.25, 'Aktif melompat saat hujan menyegarkan lapisan permukaan air.'],

  // ── C. BELUT, MORAY & ULAR LAUT (14 species) ──
  ['sp_053', 'Moray Hijau', 'Green Moray Eel', 'Gymnothorax javanicus', 'elongated_eel', 'Belut & Ular Laut', 'cave', 8, 28, 1.05, [0.76, 0.78, 1.52], 2.5, 'ambush', 1, 'Karnivora', 'defensive', 'none', 'night', '#15803d', '#84cc16', '#facc15', 3, 0, 4.6, 0.34, 'Bersembunyi di sela batu goa, aktif berburu saat senja dan malam.'],
  ['sp_054', 'Moray Pita Biru', 'Blue Ribbon Eel', 'Rhinomuraena quaesita', 'elongated_eel', 'Belut & Ular Laut', 'reef', 5, 16, 0.86, [0.64, 0.68, 1.62], 2.8, 'hover', 2, 'Karnivora', 'skittish', 'none', 'sun', '#0284c7', '#facc15', '#38bdf8', 2, 0, 5.4, 0.42, 'Bergoyang anggun bak pita sutra biru-kuning di atas pasir karang.'],
  ['sp_055', 'Moray Bintang Salju', 'Snowflake Moray', 'Echidna nebulosa', 'elongated_eel', 'Belut & Ular Laut', 'reef', 4, 15, 0.78, [0.68, 0.70, 1.48], 2.4, 'benthic_crawl', 1, 'Karnivora', 'peaceful', 'none', 'any', '#f8fafc', '#0f172a', '#facc15', 3, 0, 4.8, 0.36, 'Bermotif totol hitam bintang dengan mata kuning tajam.'],
  ['sp_056', 'Moray Naga', 'Dragon Moray', 'Enchelycore pardalis', 'elongated_eel', 'Belut & Ular Laut', 'cave', 8, 26, 0.92, [0.72, 0.74, 1.52], 2.6, 'ambush', 1, 'Karnivora', 'defensive', 'none', 'night', '#ea580c', '#fef08a', '#7c2d12', 3, 0, 4.8, 0.36, 'Tanduk lubang hidung panjang membuatnya mirip naga mini lautan.'],
  ['sp_057', 'Belut Taman', 'Spotted Garden Eel', 'Heteroconger hassi', 'elongated_eel', 'Belut & Ular Laut', 'sand', 3, 12, 0.64, [0.62, 0.64, 1.45], 1.4, 'hover', 6, 'Planktivora', 'skittish', 'sand_puff', 'sun', '#e2e8f0', '#334155', '#94a3b8', 3, 0, 4.2, 0.34, 'Bergoyang perlahan menangkap plankton dan menyelinap ke pasir.'],
  ['sp_058', 'Ular Laut Belang', 'Banded Sea Krait', 'Laticauda colubrina', 'elongated_eel', 'Belut & Ular Laut', 'shallow', 2, 14, 0.88, [0.64, 0.66, 1.58], 3.4, 'cruise', 1, 'Karnivora', 'defensive', 'sting', 'any', '#0f172a', '#93c5fd', '#e2e8f0', 1, 0, 5.6, 0.38, 'Garis hitam-biru perak kontras; berenang ke permukaan untuk bernapas.'],
  ['sp_059', 'Ular Laut Perut Kuning', 'Yellow-bellied Sea Snake', 'Hydrophis platurus', 'elongated_eel', 'Belut & Ular Laut', 'surface', 1, 8, 0.76, [0.62, 0.66, 1.52], 3.2, 'drift', 2, 'Karnivora', 'defensive', 'sting', 'rain', '#0f172a', '#facc15', '#fef08a', 0, 0, 5.2, 0.36, 'Mengapung tenang mengikuti arus permukaan sambil berburu ikan kecil.'],
  ['sp_060', 'Ikan Pita Raksasa (Oarfish)', 'Giant Oarfish', 'Regalecus glesne', 'elongated_eel', 'Belut & Ular Laut', 'trench', 18, 38, 1.42, [0.66, 0.88, 1.82], 2.2, 'hover', 1, 'Planktivora', 'peaceful', 'biolum_flash', 'storm', '#cbd5e1', '#ef4444', '#f8fafc', 4, 0.35, 3.2, 0.36, 'Ikan bertulang terpanjang di dunia dengan jambul merah terang.'],
  ['sp_061', 'Belut Serigala', 'Wolf Eel', 'Anarrhichthys ocellatus', 'elongated_eel', 'Belut & Ular Laut', 'kelp', 8, 22, 1.02, [0.74, 0.78, 1.54], 2.3, 'patrol', 1, 'Karnivora', 'peaceful', 'none', 'any', '#64748b', '#94a3b8', '#0f172a', 3, 0, 4.0, 0.32, 'Sangat ramah dan kerap hidup berpasangan di gua hutan kelp.'],
  ['sp_062', 'Belut Listrik Laut', 'Conger Eel', 'Conger conger', 'elongated_eel', 'Belut & Ular Laut', 'wreck', 10, 26, 1.08, [0.74, 0.76, 1.58], 2.8, 'ambush', 1, 'Karnivora', 'predator', 'none', 'night', '#334155', '#94a3b8', '#0f172a', 0, 0, 4.4, 0.34, 'Aktif keluar dari lambung kapal karam ketika langit menjadi gelap.'],
  ['sp_063', 'Ikan Seruling (Trumpetfish)', 'Trumpetfish', 'Aulostomus chinensis', 'elongated_eel', 'Belut & Ular Laut', 'kelp', 5, 16, 0.82, [0.62, 0.68, 1.62], 2.6, 'ambush', 2, 'Karnivora', 'skittish', 'none', 'any', '#facc15', '#84cc16', '#f97316', 4, 0, 5.2, 0.24, 'Sering berenang sejajar dengan ikan besar sebagai kamuflase.'],
  ['sp_064', 'Ikan Terompet Halus', 'Bluespotted Cornetfish', 'Fistularia commersonii', 'elongated_eel', 'Belut & Ular Laut', 'reef', 4, 15, 0.84, [0.62, 0.64, 1.64], 3.8, 'cruise', 2, 'Karnivora', 'skittish', 'none', 'sun', '#94a3b8', '#38bdf8', '#e0f2fe', 3, 0, 6.2, 0.28, 'Ekor filamen panjang membantunya mendeteksi gerakan arus mangsa.'],
  ['sp_065', 'Belut Pelikan (Gulper)', 'Gulper Eel', 'Eurypharynx pelecanoides', 'elongated_eel', 'Belut & Ular Laut', 'trench', 24, 42, 1.18, [0.72, 0.80, 1.62], 2.0, 'hover', 1, 'Karnivora', 'predator', 'biolum_flash', 'night', '#0f172a', '#1e293b', '#f43f5e', 5, 0.92, 3.6, 0.4, 'Ujung ekornya bercahaya merah muda untuk memancing ikan di palung.'],
  ['sp_066', 'Belut Bercahaya (Snipe)', 'Slender Snipe Eel', 'Nemichthys scolopaceus', 'elongated_eel', 'Belut & Ular Laut', 'trench', 20, 40, 1.02, [0.62, 0.64, 1.65], 2.4, 'drift', 2, 'Karnivora', 'peaceful', 'biolum_flash', 'night', '#1e293b', '#38bdf8', '#67e8f9', 5, 0.72, 4.4, 0.42, 'Paruh tipis melengkung menyaring udang kecil di zona abisal.'],

  // ── D. HIU & PARI (22 species) ──
  ['sp_067', 'Hiu Sirip Hitam', 'Blacktip Reef Shark', 'Carcharhinus melanopterus', 'shark_torpedo', 'Hiu & Pari', 'reef', 4, 16, 1.45, [0.85, 0.85, 1.15], 4.8, 'patrol', 1, 'Karnivora', 'predator', 'bubbles', 'any', '#64748b', '#f1f5f9', '#0f172a', 0, 0, 5.2, 0.28, 'Ikon laguna tropis dengan ujung sirip hitam tegas.'],
  ['sp_068', 'Hiu Sirip Putih', 'Whitetip Reef Shark', 'Triaenodon obesus', 'shark_torpedo', 'Hiu & Pari', 'cave', 8, 26, 1.42, [0.82, 0.82, 1.15], 4.2, 'patrol', 2, 'Karnivora', 'predator', 'none', 'night', '#475569', '#cbd5e1', '#f8fafc', 0, 0, 4.8, 0.26, 'Sering beristirahat di dasar goa dan berburu aktif di malam hari.'],
  ['sp_069', 'Hiu Martil', 'Scalloped Hammerhead', 'Sphyrna lewini', 'shark_torpedo', 'Hiu & Pari', 'pelagic', 8, 28, 1.85, [1.22, 0.88, 1.18], 5.2, 'patrol', 2, 'Karnivora', 'predator', 'bubbles', 'storm', '#64748b', '#e2e8f0', '#334155', 0, 0, 4.6, 0.28, 'Bentuk kepala lebar memberikan pandangan 360° dan sensor listrik tajam.'],
  ['sp_070', 'Hiu Macan', 'Tiger Shark', 'Galeocerdo cuvier', 'shark_torpedo', 'Hiu & Pari', 'pelagic', 10, 30, 2.05, [0.95, 0.92, 1.2], 4.9, 'patrol', 1, 'Karnivora', 'predator', 'bubbles', 'any', '#475569', '#e2e8f0', '#1e293b', 1, 0, 4.2, 0.26, 'Corak garis gelap di punggung memudahkannya menyamar di laut dalam.'],
  ['sp_071', 'Hiu Paus', 'Whale Shark', 'Rhincodon typus', 'shark_torpedo', 'Hiu & Pari', 'pelagic', 4, 20, 3.10, [1.18, 0.95, 1.32], 3.2, 'cruise', 1, 'Planktivora', 'peaceful', 'bubbles', 'sun', '#1e3a5f', '#e0f2fe', '#93c5fd', 3, 0, 2.6, 0.22, 'Ikan terbesar di bumi yang lembut, pemakan plankton bertotol bintang.'],
  ['sp_072', 'Hiu Perawat', 'Nurse Shark', 'Ginglymostoma cirratum', 'shark_torpedo', 'Hiu & Pari', 'sand', 5, 18, 1.55, [0.96, 0.72, 1.12], 2.8, 'benthic_crawl', 1, 'Karnivora', 'peaceful', 'sand_puff', 'any', '#a16207', '#fef3c7', '#78350f', 0, 0, 3.8, 0.24, 'Tenang di atas pasir menyedot krustasea dengan kumis sensorik.'],
  ['sp_073', 'Hiu Rubah (Thresher)', 'Pelagic Thresher Shark', 'Alopias pelagicus', 'shark_torpedo', 'Hiu & Pari', 'pelagic', 10, 30, 1.75, [0.76, 0.86, 1.55], 5.6, 'patrol', 1, 'Karnivora', 'skittish', 'flash_school', 'any', '#1e40af', '#f1f5f9', '#38bdf8', 0, 0, 5.4, 0.34, 'Menggunakan ekor cambuk panjang untuk mengejutkan kawanan sarden.'],
  ['sp_074', 'Hiu Leopard', 'Zebra / Leopard Shark', 'Stegostoma tigrinum', 'shark_torpedo', 'Hiu & Pari', 'sand', 4, 16, 1.48, [0.88, 0.72, 1.3], 3.0, 'cruise', 1, 'Karnivora', 'peaceful', 'sand_puff', 'sun', '#eab308', '#fef9c3', '#451a03', 3, 0, 4.0, 0.28, 'Hiu jinak bertotol macan tutul yang sangat populer di kalangan penyelam.'],
  ['sp_075', 'Hiu Wobbegong', 'Tasselled Wobbegong', 'Eucrossorhinus dasypogon', 'shark_torpedo', 'Hiu & Pari', 'reef', 5, 16, 1.25, [1.22, 0.56, 1.05], 2.0, 'ambush', 1, 'Karnivora', 'defensive', 'sand_puff', 'any', '#92400e', '#fcd34d', '#451a03', 3, 0, 3.2, 0.22, 'Hiu karpet berjumbai sempurna menyamar di celah terumbu karang.'],
  ['sp_076', 'Hiu Goblin', 'Goblin Shark', 'Mitsukurina owstoni', 'shark_torpedo', 'Hiu & Pari', 'trench', 22, 42, 1.85, [0.8, 0.86, 1.32], 3.4, 'patrol', 1, 'Karnivora', 'predator', 'biolum_flash', 'night', '#be123c', '#fda4af', '#4c0519', 4, 0.28, 3.8, 0.26, 'Hiu purba laut dalam berhidung panjang dan rahang lentur.'],
  ['sp_077', 'Hiu Berjumbai (Frilled)', 'Frilled Shark', 'Chlamydoselachus anguineus', 'elongated_eel', 'Hiu & Pari', 'trench', 24, 42, 1.28, [0.72, 0.76, 1.62], 2.8, 'patrol', 1, 'Karnivora', 'predator', 'none', 'night', '#334155', '#475569', '#94a3b8', 0, 0.15, 3.6, 0.34, 'Fosil hidup bertubuh seperti belut dengan enam pasang insang berjumbai.'],
  ['sp_078', 'Hiu Lentera Kerdil', 'Dwarf Lanternshark', 'Etmopterus perryi', 'shark_torpedo', 'Hiu & Pari', 'trench', 20, 38, 0.65, [0.7, 0.72, 1.15], 3.6, 'hover', 2, 'Karnivora', 'peaceful', 'biolum_flash', 'night', '#0f172a', '#22d3ee', '#38bdf8', 5, 0.95, 6.2, 0.26, 'Hiu terkecil di dunia dengan photophore bercahaya di bagian perut.'],
  ['sp_079', 'Pari Manta Karang', 'Reef Manta Ray', 'Mobula alfredi', 'flatfish_ray', 'Hiu & Pari', 'pelagic', 4, 18, 2.15, [1.28, 0.82, 1.0], 4.2, 'cruise', 2, 'Planktivora', 'peaceful', 'bubbles', 'sun', '#0f2942', '#e0f2fe', '#38bdf8', 3, 0, 2.8, 0.32, 'Sayap lebarnya mengepak lembut seperti burung raksasa bawah air.'],
  ['sp_080', 'Pari Manta Oseanik', 'Giant Oceanic Manta', 'Mobula birostris', 'flatfish_ray', 'Hiu & Pari', 'pelagic', 6, 26, 2.65, [1.38, 0.85, 1.02], 4.0, 'cruise', 1, 'Planktivora', 'peaceful', 'spout', 'any', '#0f172a', '#f8fafc', '#0ea5e9', 0, 0, 2.4, 0.32, 'Bentang sayap dapat mencapai 7 meter, ramah dan penuh rasa ingin tahu.'],
  ['sp_081', 'Pari Elang Tutul', 'Spotted Eagle Ray', 'Aetobatus narinari', 'flatfish_ray', 'Hiu & Pari', 'reef', 4, 16, 1.48, [1.18, 0.82, 1.08], 4.6, 'breach', 2, 'Karnivora', 'peaceful', 'sand_puff', 'sun', '#1e3a5f', '#f8fafc', '#93c5fd', 3, 0, 3.6, 0.32, 'Bercak putih elegan; kerap melompat keluar permukaan air saat dikejar.'],
  ['sp_082', 'Pari Tutul Biru', 'Bluespotted Ribbontail Ray', 'Taeniura lymma', 'flatfish_ray', 'Hiu & Pari', 'sand', 3, 12, 0.92, [0.95, 0.72, 1.0], 3.0, 'benthic_crawl', 2, 'Karnivora', 'defensive', 'sand_puff', 'sun', '#ca8a04', '#38bdf8', '#2563eb', 3, 0.12, 3.8, 0.24, 'Menyelinap di pasir hangat dengan totol biru elektrik yang memukau.'],
  ['sp_083', 'Pari Listrik', 'Pacific Electric Ray', 'Tetronarce californica', 'flatfish_ray', 'Hiu & Pari', 'kelp', 7, 22, 1.12, [1.0, 0.78, 0.98], 2.5, 'ambush', 1, 'Karnivora', 'defensive', 'spark', 'night', '#334155', '#38bdf8', '#bae6fd', 3, 0.45, 3.2, 0.22, 'Mampu melumpuhkan mangsa menggunakan kejutan listrik biologis!'],
  ['sp_084', 'Pari Setan (Mobula)', 'Spinetail Devil Ray', 'Mobula mobular', 'flatfish_ray', 'Hiu & Pari', 'surface', 2, 14, 1.65, [1.25, 0.78, 1.0], 5.0, 'breach', 3, 'Planktivora', 'peaceful', 'glide', 'storm', '#1e293b', '#e2e8f0', '#64748b', 0, 0, 3.8, 0.34, 'Terkenal karena lompatan akrobatiknya berkelompok di atas ombak.'],
  ['sp_085', 'Pari Gitar', 'Giant Shovelnose Ray', 'Glaucostegus typus', 'flatfish_ray', 'Hiu & Pari', 'sand', 3, 12, 1.32, [0.76, 0.62, 1.48], 2.8, 'benthic_crawl', 1, 'Karnivora', 'peaceful', 'sand_puff', 'sun', '#a8a29e', '#fef3c7', '#57534e', 0, 0, 4.0, 0.26, 'Bentuk tubuh memanjang menyerupai gitar menyusuri dasar pasir dangkal.'],
  ['sp_086', 'Ikan Gergaji', 'Largetooth Sawfish', 'Pristis pristis', 'shark_torpedo', 'Hiu & Pari', 'shallow', 4, 14, 1.75, [0.82, 0.62, 1.42], 3.2, 'patrol', 1, 'Karnivora', 'defensive', 'sand_puff', 'any', '#78716c', '#e7e5e4', '#44403c', 0, 0, 3.6, 0.24, 'Mendeteksi denyut jantung ikan tersembunyi dengan rostrum bergerigi.'],
  ['sp_087', 'Ikan Sebelah (Flounder)', 'Peacock Flounder', 'Bothus lunatus', 'flatfish_ray', 'Hiu & Pari', 'sand', 3, 12, 0.72, [0.88, 0.36, 1.15], 2.4, 'ambush', 1, 'Karnivora', 'skittish', 'sand_puff', 'any', '#d6d3d1', '#38bdf8', '#78716c', 3, 0, 4.6, 0.24, 'Cepat menyamarkan motif cincin biru mengikuti warna dasar pasir.'],
  ['sp_088', 'Ikan Lidah Pasir', 'Tropical Sole', 'Solea solea', 'flatfish_ray', 'Hiu & Pari', 'sand', 3, 10, 0.66, [0.74, 0.32, 1.28], 2.1, 'ambush', 1, 'Karnivora', 'skittish', 'sand_puff', 'any', '#a8a29e', '#78350f', '#e7e5e4', 3, 0, 4.4, 0.24, 'Meluncur tipis di permukaan pasir dangkal saat malam hari.'],

  // ── E. SEFALOPODA: GURITA, CUMI, SOTONG, NAUTILUS (14 species) ──
  ['sp_089', 'Gurita Karang', 'Common Reef Octopus', 'Octopus vulgaris', 'cephalopod', 'Sefalopoda', 'reef', 5, 18, 0.88, [1.0, 1.0, 1.0], 3.4, 'benthic_crawl', 1, 'Karnivora', 'skittish', 'ink', 'any', '#c2410c', '#fed7aa', '#7c2d12', 3, 0, 3.6, 0.28, 'Menyemprotkan awan tinta gelap untuk melarikan diri ketika kaget!'],
  ['sp_090', 'Gurita Cincin Biru', 'Blue-ringed Octopus', 'Hapalochlaena lunulata', 'cephalopod', 'Sefalopoda', 'shallow', 3, 11, 0.48, [1.0, 0.9, 1.0], 2.8, 'benthic_crawl', 1, 'Karnivora', 'defensive', 'spark', 'sun', '#facc15', '#0ea5e9', '#0f172a', 3, 0.55, 4.2, 0.28, 'Cincin biru elektrik menyala terang sebagai peringatan bahaya.'],
  ['sp_091', 'Gurita Mimik', 'Mimic Octopus', 'Thaumoctopus mimicus', 'cephalopod', 'Sefalopoda', 'sand', 4, 14, 0.84, [0.95, 0.9, 1.15], 3.2, 'dart', 1, 'Karnivora', 'skittish', 'ink', 'any', '#451a03', '#f8fafc', '#92400e', 1, 0, 4.0, 0.34, 'Master penyamaran yang mampu meniru bentuk ikan singa dan ular laut!'],
  ['sp_092', 'Gurita Dumbo', 'Dumbo Octopus', 'Grimpoteuthis bathynectes', 'cephalopod', 'Sefalopoda', 'trench', 22, 42, 0.78, [1.05, 0.95, 1.0], 2.0, 'hover', 1, 'Karnivora', 'peaceful', 'biolum_flash', 'night', '#fda4af', '#fff1f2', '#fb7185', 4, 0.42, 2.8, 0.24, 'Mengapung tenang di palung dalam sambil mengepakkan sirip mirip telinga.'],
  ['sp_093', 'Gurita Kelapa', 'Coconut Octopus', 'Amphioctopus marginatus', 'cephalopod', 'Sefalopoda', 'sand', 4, 14, 0.68, [0.98, 0.96, 1.0], 2.9, 'benthic_crawl', 1, 'Karnivora', 'skittish', 'sand_puff', 'any', '#92400e', '#fde68a', '#38bdf8', 2, 0, 3.8, 0.26, 'Dikenal cerdas membawa tempurung kelapa sebagai pelindung berjalan.'],
  ['sp_094', 'Cumi-cumi Karang', 'Bigfin Reef Squid', 'Sepioteuthis lessoniana', 'cephalopod', 'Sefalopoda', 'reef', 3, 15, 0.74, [0.74, 0.74, 1.48], 4.8, 'schooling', 4, 'Karnivora', 'skittish', 'ink', 'night', '#2dd4bf', '#f8fafc', '#e879f9', 4, 0.38, 4.8, 0.28, 'Berkumpul membentuk barisan berkilau pelangi saat memantulkan cahaya.'],
  ['sp_095', 'Cumi Kunang-kunang', 'Firefly Squid', 'Watasenia scintillans', 'cephalopod', 'Sefalopoda', 'trench', 14, 34, 0.46, [0.68, 0.68, 1.38], 4.2, 'schooling', 6, 'Planktivora', 'skittish', 'biolum_flash', 'night', '#0284c7', '#22d3ee', '#e0f2fe', 5, 1.0, 6.2, 0.26, 'Menyalakan ratusan titik biru elektrik di sekujur tubuh saat malam!'],
  ['sp_096', 'Cumi Vampir', 'Vampire Squid', 'Vampyroteuthis infernalis', 'cephalopod', 'Sefalopoda', 'trench', 24, 42, 0.88, [1.0, 1.0, 1.05], 2.2, 'hover', 1, 'Detritivora', 'peaceful', 'biolum_flash', 'night', '#7f1d1d', '#f43f5e', '#38bdf8', 5, 0.85, 2.6, 0.26, 'Menyemburkan awan lendir bercahaya bila merasa terancam di kegelapan.'],
  ['sp_097', 'Cumi Raksasa', 'Giant Squid', 'Architeuthis dux', 'cephalopod', 'Sefalopoda', 'trench', 26, 44, 2.25, [0.72, 0.72, 1.85], 4.4, 'patrol', 1, 'Karnivora', 'predator', 'ink', 'storm', '#991b1b', '#fecaca', '#38bdf8', 4, 0.32, 3.4, 0.28, 'Legenda abisal bermata sebesar piring makan dan lengan panjang.'],
  ['sp_098', 'Sotong Flamboyan', 'Flamboyant Cuttlefish', 'Metasepia pfefferi', 'cephalopod', 'Sefalopoda', 'sand', 4, 14, 0.56, [0.95, 0.82, 1.1], 2.6, 'hover', 1, 'Karnivora', 'defensive', 'spark', 'sun', '#db2777', '#facc15', '#4c1d95', 1, 0.3, 4.4, 0.24, 'Kromatoforma kulitnya mengalirkan gelombang warna magenta-kuning!'],
  ['sp_099', 'Sotong Raksasa', 'Giant Cuttlefish', 'Sepia apama', 'cephalopod', 'Sefalopoda', 'kelp', 6, 20, 1.02, [0.96, 0.82, 1.24], 3.1, 'cruise', 1, 'Karnivora', 'peaceful', 'ink', 'any', '#6366f1', '#facc15', '#22d3ee', 1, 0.2, 3.6, 0.24, 'Dapat mengubah warna dan tekstur kulitnya hanya dalam sekejap mata.'],
  ['sp_100', 'Sotong Ekor Bundar', 'Hawaiian Bobtail Squid', 'Euprymna scolopes', 'cephalopod', 'Sefalopoda', 'shallow', 3, 12, 0.42, [0.96, 0.92, 1.0], 3.0, 'dart', 2, 'Karnivora', 'skittish', 'biolum_flash', 'night', '#38bdf8', '#f472b6', '#e0f2fe', 3, 0.85, 5.8, 0.26, 'Bakteri bercahaya di perutnya menghapus bayangan dari cahaya bulan.'],
  ['sp_101', 'Nautilus Berongga', 'Chambered Nautilus', 'Nautilus pompilius', 'cephalopod', 'Sefalopoda', 'cave', 12, 30, 0.78, [0.95, 1.12, 0.96], 1.8, 'drift', 2, 'Karnivora', 'peaceful', 'bubbles', 'night', '#fff7ed', '#c2410c', '#9a3412', 1, 0, 2.6, 0.16, 'Fosil hidup bercangkang spiral yang mengatur daya apung dengan gas.'],
  ['sp_102', 'Argonaut Kertas', 'Greater Argonaut', 'Argonauta argo', 'cephalopod', 'Sefalopoda', 'surface', 2, 12, 0.62, [0.85, 1.0, 0.95], 2.4, 'drift', 2, 'Planktivora', 'peaceful', 'ink', 'any', '#f8fafc', '#94a3b8', '#38bdf8', 0, 0, 3.4, 0.2, 'Gurita pelagis anggun yang melayang membawa cangkang tipis berkilau.'],

  // ── F. UBUR-UBUR & CTENOPHORE (14 species) ──
  ['sp_103', 'Ubur-ubur Bulan', 'Moon Jellyfish', 'Aurelia aurita', 'jellyfish_medusa', 'Ubur-ubur', 'pelagic', 3, 18, 0.92, [1.0, 0.95, 1.0], 0.9, 'drift', 3, 'Planktivora', 'peaceful', 'biolum_flash', 'night', '#e0f2fe', '#c084fc', '#67e8f9', 5, 0.68, 2.1, 0.26, 'Tudung bening berpendar ungu lembut yang hanyut mengikuti arus.'],
  ['sp_104', 'Ubur-ubur Surai Singa', 'Lions Mane Jellyfish', 'Cyanea capillata', 'jellyfish_medusa', 'Ubur-ubur', 'pelagic', 5, 22, 1.38, [1.15, 1.25, 1.15], 0.75, 'drift', 1, 'Karnivora', 'defensive', 'sting', 'storm', '#f97316', '#fde047', '#dc2626', 4, 0.45, 1.7, 0.28, 'Tentakel merah-jingga panjang melambai indah namun menyengat!'],
  ['sp_105', 'Ubur-ubur Kotak', 'Sea Wasp Box Jelly', 'Chironex fleckeri', 'jellyfish_medusa', 'Ubur-ubur', 'shallow', 4, 15, 0.78, [0.92, 1.18, 0.92], 1.4, 'drift', 1, 'Karnivora', 'defensive', 'sting', 'any', '#bae6fd', '#38bdf8', '#e0f2fe', 4, 0.48, 2.9, 0.24, 'Nyaris transparan, berenang aktif dan memiliki sengatan kuat.'],
  ['sp_106', 'Ubur-ubur Atolla', 'Atolla Crown Jellyfish', 'Atolla wyvillei', 'jellyfish_medusa', 'Ubur-ubur', 'trench', 22, 42, 0.88, [1.05, 0.95, 1.05], 0.85, 'drift', 2, 'Karnivora', 'peaceful', 'biolum_flash', 'night', '#be123c', '#38bdf8', '#f43f5e', 5, 1.0, 2.3, 0.28, 'Menyalakan cincin cahaya alarm biru-merah saat diganggu predator.'],
  ['sp_107', 'Ubur-ubur Kristal', 'Crystal Jelly', 'Aequorea victoria', 'jellyfish_medusa', 'Ubur-ubur', 'pelagic', 5, 22, 0.82, [1.1, 0.85, 1.1], 0.85, 'drift', 2, 'Planktivora', 'peaceful', 'biolum_flash', 'night', '#22d3ee', '#4ade80', '#e0f2fe', 5, 0.95, 2.2, 0.25, 'Penghasil protein GFP hijau bercahaya yang terkenal di dunia sains!'],
  ['sp_108', 'Ubur-ubur Jelatang Pasifik', 'Pacific Sea Nettle', 'Chrysaora fuscescens', 'jellyfish_medusa', 'Ubur-ubur', 'kelp', 4, 18, 1.05, [0.98, 1.25, 0.98], 0.95, 'drift', 2, 'Planktivora', 'defensive', 'sting', 'any', '#f59e0b', '#fb7185', '#fef3c7', 4, 0.35, 2.0, 0.26, 'Lengan keemasan berkibar lembut di sela pucuk hutan kelp.'],
  ['sp_109', 'Ubur-ubur Emas Palau', 'Golden Jellyfish', 'Mastigias papua', 'jellyfish_medusa', 'Ubur-ubur', 'shallow', 3, 10, 0.72, [0.95, 0.95, 0.95], 1.1, 'drift', 4, 'Planktivora', 'peaceful', 'none', 'sun', '#eab308', '#fef08a', '#92400e', 3, 0.2, 2.6, 0.24, 'Mengikuti cahaya matahari agar alga di tubuhnya berfotosintesis.'],
  ['sp_110', 'Ubur-ubur Telur Ceplok', 'Fried Egg Jellyfish', 'Cotylorhiza tuberculata', 'jellyfish_medusa', 'Ubur-ubur', 'surface', 2, 10, 0.82, [1.08, 0.82, 1.08], 0.9, 'drift', 2, 'Planktivora', 'peaceful', 'none', 'sun', '#f8fafc', '#f59e0b', '#8b5cf6', 4, 0, 2.1, 0.22, 'Kubah tengah kuning cerah dikelilingi tepian putih bak telur mata sapi.'],
  ['sp_111', 'Ubur-ubur Baret', 'Blue Blubber Jellyfish', 'Catostylus mosaicus', 'jellyfish_medusa', 'Ubur-ubur', 'shallow', 3, 12, 0.78, [1.02, 0.98, 1.02], 1.05, 'drift', 3, 'Planktivora', 'peaceful', 'none', 'any', '#3b82f6', '#93c5fd', '#1d4ed8', 0, 0.15, 2.4, 0.24, 'Lincah berdenyut cepat dalam kelompok kecil dekat pantai.'],
  ['sp_112', 'Ubur-ubur Sisir Pelangi', 'Rainbow Comb Jelly', 'Beroe abyssicola', 'jellyfish_medusa', 'Ubur-ubur', 'trench', 14, 38, 0.68, [0.78, 1.15, 0.78], 1.2, 'drift', 3, 'Planktivora', 'peaceful', 'biolum_flash', 'night', '#e879f9', '#22d3ee', '#4ade80', 5, 1.0, 2.8, 0.2, 'Deretan silia pemecah cahaya memancarkan kilatan pelangi dinamis.'],
  ['sp_113', 'Ubur-ubur Helm', 'Helmet Jellyfish', 'Periphylla periphylla', 'jellyfish_medusa', 'Ubur-ubur', 'trench', 20, 42, 0.95, [0.9, 1.22, 0.9], 0.9, 'drift', 2, 'Karnivora', 'peaceful', 'biolum_flash', 'night', '#9f1239', '#a78bfa', '#fda4af', 5, 0.85, 2.0, 0.26, 'Bermigrasi naik menuju perairan tengah setiap langit berubah gelap.'],
  ['sp_114', 'Ubur-ubur Kembang Api', 'Firework Jellyfish', 'Halitrephes maasi', 'jellyfish_medusa', 'Ubur-ubur', 'trench', 22, 42, 0.90, [1.18, 0.86, 1.18], 0.75, 'drift', 1, 'Karnivora', 'peaceful', 'biolum_flash', 'night', '#fb7185', '#fde047', '#c084fc', 5, 1.0, 1.9, 0.26, 'Tampak bagai kembang api berpendar saat terkena cahaya senter.'],
  ['sp_115', 'Man o War Portugis', 'Portuguese Man o War', 'Physalia physalis', 'jellyfish_medusa', 'Ubur-ubur', 'surface', 1, 3, 0.92, [1.0, 0.95, 1.25], 1.3, 'drift', 1, 'Karnivora', 'defensive', 'sting', 'storm', '#0ea5e9', '#a855f7', '#e0f2fe', 4, 0.4, 2.2, 0.24, 'Pelampung biru-ungu mengapung mengikuti arah hembusan angin badai.'],
  ['sp_116', 'Ubur-ubur Abadi', 'Immortal Jellyfish', 'Turritopsis dohrnii', 'jellyfish_medusa', 'Ubur-ubur', 'cave', 6, 20, 0.42, [0.92, 1.0, 0.92], 0.95, 'drift', 3, 'Planktivora', 'peaceful', 'biolum_flash', 'night', '#fda4af', '#f43f5e', '#f8fafc', 5, 0.78, 3.1, 0.22, 'Mampu memutar balik siklus hidupnya menjadi muda lagi saat stres!'],

  // ── G. KRUSTASEA: KEPITING, LOBSTER, UDANG (14 species) ──
  ['sp_117', 'Kepiting Kelapa', 'Blue Swimming Crab', 'Portunus pelagicus', 'crustacean', 'Krustasea', 'sand', 2, 8, 0.62, [1.22, 0.72, 0.92], 1.8, 'benthic_crawl', 2, 'Omnivora', 'defensive', 'sand_puff', 'any', '#0284c7', '#e0f2fe', '#1e3a8a', 3, 0, 5.2, 0.22, 'Capit biru panjang dipakai berenang dan menggali pasir dangkal.'],
  ['sp_118', 'Kepiting Laba-laba', 'Japanese Spider Crab', 'Macrocheira kaempferi', 'crustacean', 'Krustasea', 'trench', 20, 42, 1.35, [1.45, 0.85, 1.2], 1.0, 'benthic_crawl', 1, 'Detritivora', 'peaceful', 'sand_puff', 'night', '#c2410c', '#fed7aa', '#7c2d12', 3, 0, 2.8, 0.18, 'Krustasea berkaki terpanjang yang merayap tenang di palung gelap.'],
  ['sp_119', 'Kepiting Kelomang', 'Giant Hermit Crab', 'Dardanus megistos', 'crustacean', 'Krustasea', 'shallow', 2, 9, 0.56, [0.95, 0.95, 1.1], 1.1, 'benthic_crawl', 2, 'Detritivora', 'skittish', 'sand_puff', 'sun', '#ef4444', '#f8fafc', '#1e293b', 3, 0, 4.4, 0.2, 'Membawa cangkang keong merah bertotol putih sebagai rumah berjalan.'],
  ['sp_120', 'Kepiting Yeti', 'Yeti Crab', 'Kiwa hirsuta', 'crustacean', 'Krustasea', 'trench', 24, 44, 0.68, [1.1, 0.75, 1.12], 1.0, 'benthic_crawl', 2, 'Detritivora', 'peaceful', 'bubbles', 'night', '#f1f5f9', '#cbd5e1', '#67e8f9', 0, 0.35, 3.4, 0.2, 'Menumbuhkan bakteri di capit berbulunya dekat ventilasi hidrotermal.'],
  ['sp_121', 'Lobster Berduri', 'Painted Spiny Lobster', 'Panulirus versicolor', 'crustacean', 'Krustasea', 'cave', 6, 22, 0.86, [0.85, 0.75, 1.45], 2.2, 'benthic_crawl', 2, 'Omnivora', 'defensive', 'sand_puff', 'night', '#0d9488', '#f8fafc', '#1e1b4b', 2, 0, 4.8, 0.24, 'Antena putih panjang menjulur dari celah batu karang dan goa.'],
  ['sp_122', 'Lobster Biru', 'Rare Blue Lobster', 'Homarus gammarus', 'crustacean', 'Krustasea', 'wreck', 7, 22, 0.90, [0.88, 0.78, 1.48], 2.1, 'benthic_crawl', 1, 'Karnivora', 'defensive', 'sand_puff', 'any', '#2563eb', '#60a5fa', '#1e3a8a', 0, 0.15, 4.2, 0.22, 'Mutasi genetik langka menghasilkan warna biru safir berkilau.'],
  ['sp_123', 'Udang Mantis Merak', 'Peacock Mantis Shrimp', 'Odontodactylus scyllarus', 'crustacean', 'Krustasea', 'reef', 4, 16, 0.66, [0.76, 0.68, 1.52], 3.2, 'dart', 1, 'Karnivora', 'defensive', 'spark', 'sun', '#10b981', '#f43f5e', '#38bdf8', 4, 0.32, 6.2, 0.26, 'Pukulan capitnya tercepat di laut, memicu percikan kavitasi!'],
  ['sp_124', 'Udang Pembersih', 'Scarlet Cleaner Shrimp', 'Lysmata amboinensis', 'crustacean', 'Krustasea', 'reef', 4, 14, 0.42, [0.58, 0.62, 1.38], 2.4, 'cleaner', 3, 'Detritivora', 'peaceful', 'none', 'any', '#ef4444', '#f8fafc', '#facc15', 2, 0, 6.8, 0.22, 'Membuka stasiun pembersih parasit bagi ikan besar yang lewat.'],
  ['sp_125', 'Udang Harlequin', 'Harlequin Shrimp', 'Hymenocera picta', 'crustacean', 'Krustasea', 'reef', 4, 14, 0.44, [0.72, 0.7, 1.28], 1.8, 'benthic_crawl', 2, 'Karnivora', 'peaceful', 'none', 'sun', '#fff7ed', '#db2777', '#3b82f6', 3, 0, 5.4, 0.2, 'Motif kelopak merah muda-biru elegan seperti porselen hidup.'],
  ['sp_126', 'Udang Pistol', 'Tiger Pistol Shrimp', 'Alpheus bellulus', 'crustacean', 'Krustasea', 'sand', 3, 12, 0.46, [0.68, 0.64, 1.32], 2.0, 'benthic_crawl', 2, 'Omnivora', 'defensive', 'spark', 'any', '#fde68a', '#92400e', '#f97316', 1, 0, 5.8, 0.22, 'Menjentikkan capit besar menghasilkan letupan suara dan gelembung.'],
  ['sp_127', 'Krill Antartika', 'Antarctic Krill', 'Euphausia superba', 'crustacean', 'Krustasea', 'pelagic', 4, 24, 0.30, [0.48, 0.52, 1.35], 3.8, 'schooling', 8, 'Planktivora', 'skittish', 'biolum_flash', 'night', '#fda4af', '#fb7185', '#67e8f9', 5, 0.72, 9.6, 0.28, 'Sumber makanan utama paus biru; berpendar halus di malam hari.'],
  ['sp_128', 'Isopoda Raksasa', 'Giant Deep-sea Isopod', 'Bathynomus giganteus', 'crustacean', 'Krustasea', 'trench', 26, 44, 0.78, [0.92, 0.58, 1.48], 1.1, 'benthic_crawl', 1, 'Detritivora', 'peaceful', 'sand_puff', 'night', '#cbd5e1', '#64748b', '#94a3b8', 1, 0.12, 3.0, 0.16, 'Kerabat kutu kayu versi abisal berlapis cangkang perak kokoh.'],
  ['sp_129', 'Kepiting Hantu Pasir', 'Horned Ghost Crab', 'Ocypode ceratophthalmus', 'crustacean', 'Krustasea', 'shallow', 1, 5, 0.44, [1.0, 0.72, 0.92], 2.8, 'dart', 3, 'Omnivora', 'skittish', 'sand_puff', 'sun', '#fde68a', '#eab308', '#a8a29e', 0, 0, 7.6, 0.24, 'Lari menyamping super cepat di pasir basah sepanjang ombak pantai.'],
  ['sp_130', 'Kepiting Laba-laba Karang', 'Arrow Crab', 'Stenorhynchus seticornis', 'crustacean', 'Krustasea', 'wreck', 6, 20, 0.52, [0.95, 0.85, 1.1], 1.6, 'benthic_crawl', 2, 'Detritivora', 'peaceful', 'none', 'any', '#fef08a', '#78350f', '#38bdf8', 2, 0, 4.6, 0.18, 'Kaki panjang kurus membantunya memanjat kayu bangkai kapal.'],

  // ── H. PENYU & MAMALIA LAUT (14 species) ──
  ['sp_131', 'Penyu Hijau', 'Green Sea Turtle', 'Chelonia mydas', 'chelonian_turtle', 'Penyu & Mamalia', 'shallow', 2, 16, 1.18, [1.0, 1.0, 1.0], 2.8, 'cruise', 2, 'Herbivora', 'peaceful', 'bubbles', 'sun', '#15803d', '#a16207', '#84cc16', 3, 0, 2.4, 0.3],
  ['sp_132', 'Penyu Sisik', 'Hawksbill Sea Turtle', 'Eretmochelys imbricata', 'chelonian_turtle', 'Penyu & Mamalia', 'reef', 3, 18, 1.02, [0.95, 0.95, 1.05], 2.9, 'cruise', 1, 'Omnivora', 'peaceful', 'bubbles', 'sun', '#92400e', '#facc15', '#451a03', 3, 0, 2.6, 0.3],
  ['sp_133', 'Penyu Belimbing', 'Leatherback Sea Turtle', 'Dermochelys coriacea', 'chelonian_turtle', 'Penyu & Mamalia', 'pelagic', 4, 24, 1.68, [1.18, 1.05, 1.25], 3.3, 'cruise', 1, 'Karnivora', 'peaceful', 'spout', 'any', '#1e293b', '#64748b', '#93c5fd', 2, 0, 2.2, 0.32],
  ['sp_134', 'Penyu Tempayan', 'Loggerhead Sea Turtle', 'Caretta caretta', 'chelonian_turtle', 'Penyu & Mamalia', 'kelp', 4, 18, 1.26, [1.06, 1.0, 1.08], 2.6, 'cruise', 1, 'Karnivora', 'peaceful', 'bubbles', 'any', '#b45309', '#fde68a', '#78350f', 3, 0, 2.3, 0.28],
  ['sp_135', 'Penyu Lekang', 'Olive Ridley Turtle', 'Lepidochelys olivacea', 'chelonian_turtle', 'Penyu & Mamalia', 'shallow', 2, 14, 0.92, [0.95, 0.92, 0.98], 2.7, 'cruise', 2, 'Omnivora', 'peaceful', 'bubbles', 'any', '#4d7c0f', '#d9f99d', '#365314', 0, 0, 2.5, 0.28],
  ['sp_136', 'Lumba-lumba Hidung Botol', 'Bottlenose Dolphin', 'Tursiops truncatus', 'cetacean_mammal', 'Penyu & Mamalia', 'surface', 1, 14, 1.52, [0.85, 0.88, 1.12], 5.6, 'breach', 3, 'Karnivora', 'peaceful', 'spout', 'sun', '#38bdf8', '#e0f2fe', '#0284c7', 0, 0, 4.4, 0.32],
  ['sp_137', 'Lumba-lumba Spinner', 'Spinner Dolphin', 'Stenella longirostris', 'cetacean_mammal', 'Penyu & Mamalia', 'surface', 1, 12, 1.32, [0.78, 0.84, 1.15], 6.0, 'breach', 4, 'Karnivora', 'peaceful', 'spout', 'sun', '#64748b', '#f1f5f9', '#0f172a', 0, 0, 5.2, 0.34],
  ['sp_138', 'Paus Orca', 'Orca (Killer Whale)', 'Orcinus orca', 'cetacean_mammal', 'Penyu & Mamalia', 'pelagic', 2, 22, 2.35, [1.0, 1.05, 1.18], 5.8, 'breach', 2, 'Karnivora', 'peaceful', 'spout', 'storm', '#0f172a', '#f8fafc', '#1e293b', 1, 0, 3.2, 0.3],
  ['sp_139', 'Paus Bungkuk', 'Humpback Whale', 'Megaptera novaeangliae', 'cetacean_mammal', 'Penyu & Mamalia', 'pelagic', 3, 24, 3.20, [1.18, 1.0, 1.25], 3.6, 'breach', 1, 'Planktivora', 'peaceful', 'spout', 'any', '#1e3a5f', '#cbd5e1', '#0f172a', 0, 0, 2.1, 0.32],
  ['sp_140', 'Paus Sperma', 'Sperm Whale', 'Physeter macrocephalus', 'cetacean_mammal', 'Penyu & Mamalia', 'trench', 14, 38, 3.10, [1.08, 1.05, 1.32], 3.8, 'cruise', 1, 'Karnivora', 'peaceful', 'spout', 'night', '#334155', '#64748b', '#0f172a', 0, 0, 2.0, 0.28],
  ['sp_141', 'Paus Beluga', 'Beluga Whale', 'Delphinapterus leucas', 'cetacean_mammal', 'Penyu & Mamalia', 'surface', 2, 16, 1.95, [0.95, 0.92, 1.08], 3.8, 'cruise', 2, 'Karnivora', 'peaceful', 'spout', 'fog', '#f8fafc', '#e0f2fe', '#94a3b8', 0, 0, 3.0, 0.28],
  ['sp_142', 'Paus Narwhal', 'Narwhal', 'Monodon monoceros', 'cetacean_mammal', 'Penyu & Mamalia', 'pelagic', 4, 22, 1.85, [0.9, 0.9, 1.35], 4.0, 'cruise', 2, 'Karnivora', 'peaceful', 'bubbles', 'fog', '#94a3b8', '#e2e8f0', '#334155', 3, 0, 3.1, 0.28],
  ['sp_143', 'Dugong (Duyung)', 'Dugong', 'Dugong dugon', 'cetacean_mammal', 'Penyu & Mamalia', 'shallow', 2, 10, 1.55, [1.04, 0.92, 1.02], 2.4, 'cruise', 2, 'Herbivora', 'peaceful', 'sand_puff', 'sun', '#78716c', '#d6d3d1', '#57534e', 0, 0, 2.5, 0.24],
  ['sp_144', 'Berang-berang Laut', 'Sea Otter', 'Enhydra lutris', 'cetacean_mammal', 'Penyu & Mamalia', 'kelp', 1, 5, 0.85, [0.82, 0.72, 1.05], 2.2, 'drift', 2, 'Karnivora', 'peaceful', 'bubbles', 'any', '#78350f', '#fde68a', '#451a03', 0, 0, 3.8, 0.2],

  // ── I. KUDA LAUT, NAGA LAUT & PIPA (6 species) ──
  ['sp_145', 'Kuda Laut Kuning', 'Common Seahorse', 'Hippocampus kuda', 'seahorse_pipe', 'Kuda Laut & Pipa', 'kelp', 3, 14, 0.56, [1.0, 1.0, 1.0], 1.1, 'hover', 2, 'Planktivora', 'peaceful', 'none', 'any', '#eab308', '#fef08a', '#92400e', 3, 0, 9.5, 0.16],
  ['sp_146', 'Kuda Laut Pygmy', 'Bargibants Pygmy Seahorse', 'Hippocampus bargibanti', 'seahorse_pipe', 'Kuda Laut & Pipa', 'reef', 5, 16, 0.36, [1.0, 1.0, 1.0], 0.9, 'hover', 2, 'Planktivora', 'skittish', 'none', 'sun', '#f472b6', '#fbcfe8', '#e11d48', 3, 0, 10.5, 0.16],
  ['sp_147', 'Naga Laut Berdaun', 'Leafy Seadragon', 'Phycodurus eques', 'seahorse_pipe', 'Kuda Laut & Pipa', 'kelp', 4, 16, 0.88, [1.25, 1.18, 1.15], 1.1, 'drift', 2, 'Planktivora', 'peaceful', 'none', 'any', '#84cc16', '#facc15', '#166534', 4, 0, 5.2, 0.2],
  ['sp_148', 'Naga Laut Berumput', 'Weedy Seadragon', 'Phyllopteryx taeniolatus', 'seahorse_pipe', 'Kuda Laut & Pipa', 'kelp', 5, 18, 0.84, [1.1, 1.12, 1.2], 1.2, 'drift', 2, 'Planktivora', 'peaceful', 'none', 'any', '#ef4444', '#facc15', '#7e22ce', 3, 0, 5.6, 0.2],
  ['sp_149', 'Ikan Pipa Hantu', 'Ornate Ghost Pipefish', 'Solenostomus paradoxus', 'seahorse_pipe', 'Kuda Laut & Pipa', 'reef', 5, 16, 0.58, [0.95, 1.0, 1.15], 1.0, 'hover', 2, 'Planktivora', 'skittish', 'none', 'sun', '#fb7185', '#0f172a', '#fde047', 1, 0, 7.6, 0.18],
  ['sp_150', 'Ikan Pipa Berjalur', 'Banded Pipefish', 'Corythoichthys intestinalis', 'seahorse_pipe', 'Kuda Laut & Pipa', 'shallow', 3, 12, 0.52, [0.78, 0.9, 1.3], 1.3, 'hover', 3, 'Planktivora', 'peaceful', 'none', 'any', '#cbd5e1', '#78350f', '#facc15', 1, 0, 7.2, 0.18],

  // ── J. EKINODERMATA & BENTIK (8 species) ──
  ['sp_151', 'Bintang Laut Biru', 'Blue Sea Star', 'Linckia laevigata', 'echinoderm_star', 'Ekinodermata', 'shallow', 2, 12, 0.72, [1.0, 0.9, 1.0], 0.3, 'benthic_crawl', 3, 'Detritivora', 'peaceful', 'none', 'sun', '#2563eb', '#38bdf8', '#1d4ed8', 0, 0, 1.2, 0.12],
  ['sp_152', 'Bintang Laut Mahkota Duri', 'Crown-of-Thorns Starfish', 'Acanthaster planci', 'echinoderm_star', 'Ekinodermata', 'reef', 4, 16, 0.88, [1.18, 1.15, 1.18], 0.4, 'benthic_crawl', 1, 'Karnivora', 'defensive', 'sting', 'any', '#9333ea', '#ef4444', '#facc15', 3, 0, 1.4, 0.12],
  ['sp_153', 'Bintang Laut Cokelat', 'Chocolate Chip Sea Star', 'Protoreaster nodosus', 'echinoderm_star', 'Ekinodermata', 'sand', 2, 10, 0.76, [1.05, 1.05, 1.05], 0.3, 'benthic_crawl', 3, 'Detritivora', 'peaceful', 'none', 'sun', '#f59e0b', '#451a03', '#fde68a', 3, 0, 1.0, 0.1],
  ['sp_154', 'Bintang Mengular', 'Red Brittle Star', 'Ophioderma squamosissima', 'echinoderm_star', 'Ekinodermata', 'cave', 8, 28, 0.82, [1.35, 0.65, 1.35], 0.65, 'benthic_crawl', 2, 'Detritivora', 'skittish', 'sand_puff', 'night', '#dc2626', '#fca5a5', '#7f1d1d', 1, 0, 2.8, 0.18],
  ['sp_155', 'Bulu Babi Hitam', 'Long-spined Sea Urchin', 'Diadema setosum', 'echinoderm_star', 'Ekinodermata', 'reef', 3, 14, 0.68, [0.95, 1.8, 0.95], 0.25, 'benthic_crawl', 3, 'Herbivora', 'defensive', 'sting', 'any', '#0f172a', '#3b82f6', '#f97316', 5, 0.25, 1.6, 0.08],
  ['sp_156', 'Teripang Nanas', 'Pineapple Sea Cucumber', 'Thelenota ananas', 'echinoderm_star', 'Ekinodermata', 'sand', 4, 16, 0.86, [0.75, 0.9, 1.55], 0.22, 'benthic_crawl', 2, 'Detritivora', 'peaceful', 'sand_puff', 'any', '#ea580c', '#fde68a', '#7c2d12', 3, 0, 0.9, 0.08],
  ['sp_157', 'Bintang Keranjang', 'Basket Star', 'Gorgonocephalus eucnemis', 'echinoderm_star', 'Ekinodermata', 'trench', 18, 38, 1.05, [1.28, 1.05, 1.28], 0.35, 'hover', 1, 'Planktivora', 'peaceful', 'biolum_flash', 'night', '#f97316', '#fde047', '#c2410c', 4, 0.35, 1.8, 0.16],
  ['sp_158', 'Lili Laut Emas', 'Golden Feather Star', 'Oxycomanthus bennetti', 'echinoderm_star', 'Ekinodermata', 'reef', 5, 18, 0.82, [1.1, 1.35, 1.1], 0.3, 'hover', 2, 'Planktivora', 'peaceful', 'none', 'any', '#facc15', '#15803d', '#fef08a', 4, 0, 2.2, 0.2],

  // ── K. LAUT DALAM / ABISAL (10 species) ──
  ['sp_159', 'Anglerfish Laut Dalam', 'Humpback Anglerfish', 'Melanocetus johnsonii', 'deep_abyssal', 'Laut Dalam', 'trench', 20, 42, 0.98, [1.0, 1.05, 1.08], 1.8, 'ambush', 1, 'Karnivora', 'predator', 'biolum_flash', 'night', '#0f172a', '#22d3ee', '#e0f2fe', 5, 1.0, 3.4, 0.24],
  ['sp_160', 'Ikan Viper Sloane', 'Sloanes Viperfish', 'Chauliodus sloani', 'deep_abyssal', 'Laut Dalam', 'trench', 24, 44, 1.02, [0.76, 0.82, 1.48], 2.5, 'ambush', 1, 'Karnivora', 'predator', 'biolum_flash', 'night', '#1e293b', '#67e8f9', '#f43f5e', 5, 0.95, 4.4, 0.26],
  ['sp_161', 'Ikan Kepala Transparan', 'Barreleye Fish', 'Macropinna microstoma', 'deep_abyssal', 'Laut Dalam', 'trench', 22, 42, 0.84, [0.85, 0.95, 1.18], 1.6, 'hover', 1, 'Karnivora', 'peaceful', 'biolum_flash', 'night', '#0f172a', '#4ade80', '#bbf7d0', 5, 0.92, 3.2, 0.2],
  ['sp_162', 'Ikan Naga Hitam', 'Black Dragonfish', 'Idiacanthus atlanticus', 'deep_abyssal', 'Laut Dalam', 'trench', 24, 44, 1.18, [0.64, 0.72, 1.72], 2.2, 'patrol', 1, 'Karnivora', 'predator', 'biolum_flash', 'night', '#020617', '#f43f5e', '#38bdf8', 5, 0.95, 4.2, 0.28],
  ['sp_163', 'Ikan Senter (Flashlight)', 'Splitfin Flashlightfish', 'Anomalops katoptron', 'deep_abyssal', 'Laut Dalam', 'cave', 10, 30, 0.62, [0.78, 0.92, 1.2], 3.4, 'schooling', 4, 'Planktivora', 'skittish', 'biolum_flash', 'night', '#0f172a', '#38bdf8', '#e0f2fe', 5, 1.0, 6.2, 0.26],
  ['sp_164', 'Ikan Kapak Perak', 'Giant Hatchetfish', 'Argyropelecus gigas', 'deep_abyssal', 'Laut Dalam', 'trench', 18, 38, 0.56, [0.56, 1.25, 0.95], 2.4, 'hover', 4, 'Planktivora', 'skittish', 'biolum_flash', 'night', '#64748b', '#bae6fd', '#22d3ee', 5, 0.88, 5.4, 0.22],
  ['sp_165', 'Ikan Lentera Myctophid', 'Lanternfish', 'Myctophum punctatum', 'deep_abyssal', 'Laut Dalam', 'trench', 14, 38, 0.50, [0.64, 0.82, 1.22], 3.8, 'schooling', 6, 'Planktivora', 'skittish', 'biolum_flash', 'night', '#1e3a5f', '#22d3ee', '#e0f2fe', 5, 1.0, 7.6, 0.26],
  ['sp_166', 'Ikan Taring (Fangtooth)', 'Common Fangtooth', 'Anoplogaster cornuta', 'deep_abyssal', 'Laut Dalam', 'trench', 26, 44, 0.78, [0.95, 1.02, 1.05], 2.2, 'ambush', 1, 'Karnivora', 'predator', 'biolum_flash', 'night', '#18181b', '#fb7185', '#94a3b8', 5, 0.65, 3.8, 0.24],
  ['sp_167', 'Ikan Stoplight', 'Stoplight Loosejaw', 'Malacosteus niger', 'deep_abyssal', 'Laut Dalam', 'trench', 24, 42, 0.86, [0.76, 0.84, 1.38], 2.6, 'patrol', 1, 'Karnivora', 'predator', 'biolum_flash', 'night', '#09090b', '#ef4444', '#22d3ee', 5, 0.98, 4.0, 0.25],
  ['sp_168', 'Ikan Gumpal (Blobfish)', 'Smooth-head Blobfish', 'Psychrolutes marcidus', 'deep_abyssal', 'Laut Dalam', 'trench', 28, 44, 0.74, [1.1, 0.92, 1.0], 0.95, 'hover', 1, 'Detritivora', 'peaceful', 'none', 'any', '#fda4af', '#fce7f3', '#fb7185', 4, 0.15, 1.8, 0.16],

  // ── L. IKAN SPESIALIS (6 species -> total 174 distinct real marine species!) ──
  ['sp_169', 'Ikan Buntal Koral', 'Guineafowl Pufferfish', 'Arothron meleagris', 'pelagic_specialist', 'Ikan Spesialis', 'reef', 3, 14, 0.64, [1.0, 1.0, 1.05], 2.4, 'hover', 2, 'Omnivora', 'defensive', 'puff', 'any', '#0f172a', '#f8fafc', '#facc15', 3, 0, 6.2, 0.22],
  ['sp_170', 'Ikan Buntal Duri', 'Porcupinefish', 'Diodon hystrix', 'pelagic_specialist', 'Ikan Spesialis', 'wreck', 5, 18, 0.74, [1.05, 1.0, 1.08], 2.2, 'hover', 2, 'Karnivora', 'defensive', 'puff', 'any', '#a16207', '#fef3c7', '#451a03', 3, 0, 5.4, 0.22],
  ['sp_171', 'Ikan Singa (Lionfish)', 'Red Lionfish', 'Pterois volitans', 'pelagic_specialist', 'Ikan Spesialis', 'wreck', 5, 20, 0.76, [1.22, 1.28, 1.1], 1.9, 'hover', 2, 'Karnivora', 'defensive', 'sting', 'any', '#991b1b', '#f8fafc', '#fb923c', 1, 0, 4.4, 0.2],
  ['sp_172', 'Ikan Mola-mola', 'Ocean Sunfish', 'Mola mola', 'pelagic_specialist', 'Ikan Spesialis', 'pelagic', 4, 24, 2.15, [0.52, 1.75, 1.12], 2.0, 'cruise', 1, 'Karnivora', 'peaceful', 'bubbles', 'sun', '#94a3b8', '#e2e8f0', '#475569', 3, 0, 2.2, 0.18],
  ['sp_173', 'Ikan Kotak Kuning', 'Yellow Boxfish', 'Ostracion cubicus', 'pelagic_specialist', 'Ikan Spesialis', 'reef', 3, 14, 0.52, [0.95, 0.92, 1.05], 2.1, 'hover', 2, 'Omnivora', 'defensive', 'puff', 'sun', '#facc15', '#0f172a', '#fde047', 3, 0, 6.8, 0.18],
  ['sp_174', 'Ikan Batu (Stonefish)', 'Reef Stonefish', 'Synanceia verrucosa', 'pelagic_specialist', 'Ikan Spesialis', 'sand', 3, 12, 0.62, [1.22, 0.78, 1.02], 0.85, 'ambush', 1, 'Karnivora', 'defensive', 'sting', 'any', '#57534e', '#a8a29e', '#84cc16', 3, 0, 2.0, 0.12],
];

// Clean up any typo/extra note and fill Indonesian descriptions for sea turtles/mammals/seahorses/starfish that had short rows
const DESCRIPTIONS_FALLBACK: Record<string, string> = {
  sp_131: 'Penjelajah padang lamun yang dapat beristirahat lama di bawah permukaan.',
  sp_132: 'Paruh runcing seperti elang memudahkannya memakan spons di karang.',
  sp_133: 'Penyu terbesar di bumi dengan cangkang lentur berurat panjang.',
  sp_134: 'Berkepala besar dan rahang kuat untuk memecahkan cangkang kerang.',
  sp_135: 'Penyu mungil zaitun yang kerap bertelur serentak di pantai berpasir.',
  sp_136: 'Cerdas, ramah, dan senang berselancar melompati puncak ombak!',
  sp_137: 'Terkenal karena lompatan memutar indah di udara ketika cuaca cerah.',
  sp_138: 'Predator puncak samudra yang hidup dalam ikatan keluarga erat.',
  sp_139: 'Terkenal karena nyanyian bawah lautnya dan sirip dada yang sangat panjang.',
  sp_140: 'Menyelam sangat dalam untuk berburu cumi raksasa di palung gelap.',
  sp_141: 'Putih mulus bagai salju, dijuluki kenari laut karena kicauannya.',
  sp_142: 'Memiliki gading spiral unik yang peka terhadap perubahan suhu air.',
  sp_143: 'Mamalia lembut pemakan lamun yang hidup damai di teluk dangkal.',
  sp_144: 'Mengapung santai di permukaan hutan kelp menggunakan ganggang sebagai jangkar.',
  sp_145: 'Berenang tegak sambil mengibaskan sirip punggung cepat di antara daun kelp.',
  sp_146: 'Kuda laut mini seukuran kuku yang berkamuflase sempurna di kipas gorgonia.',
  sp_147: 'Tubuh bertabur tonjolan daun emas-hijau sehingga nyaris tak terlihat di lamun.',
  sp_148: 'Kerabat kuda laut berjumbai merah-kuning anggun penghuni padang rumput laut.',
  sp_149: 'Bersembunyi terbalik meniru karang lunak dengan warna cerah menawan.',
  sp_150: 'Tubuh ramping berjalur perak-cokelat yang melayang tenang di dasar dangkal.',
  sp_151: 'Bintang laut biru kobalt cerah yang merayap lambat di pasir dangkal jernih.',
  sp_152: 'Bintang laut berduri pemangsa polip karang; memiliki duri pelindung beracun.',
  sp_153: 'Bintang laut berbentol cokelat mirip keping cokelat di perairan tropis hangat.',
  sp_154: 'Lima lengan panjang lentur membuatnya melesat cepat di lantai goa gelap.',
  sp_155: 'Duri panjang hitam-biru berdenyut untuk mengusir predator terumbu.',
  sp_156: 'Pembersih pasir alami berbentuk nanas jingga di dasar teluk tenang.',
  sp_157: 'Lengan bercabang rumit membuka seperti jaring penangkap plankton malam.',
  sp_158: 'Mengembangkan lengan berbulu emas menangkap arus plankton laut terbuka.',
  sp_159: 'Memancing mangsa di kegelapan abisal memakai lentera bakteri bercahaya.',
  sp_160: 'Taring melengkung raksasa seperti jarum dan perut bercahaya biru dingin.',
  sp_161: 'Kubah kepala transparan memungkinkan matanya melihat ke atas menembus tengkorak!',
  sp_162: 'Pemburu abisal panjang hitam pekat dengan lampu merah di bawah mata.',
  sp_163: 'Berkelompok di gua gelap dengan organ senter biru yang bisa berkedip.',
  sp_164: 'Sisi perak tipis dan photophore perut untuk berkamuflase dari bawah.',
  sp_165: 'Pelaku migrasi vertikal harian terbesar dari palung dalam menuju permukaan.',
  sp_166: 'Ikan kecil ganas bertaring proporsional terbesar di antara semua ikan laut.',
  sp_167: 'Mampu memancarkan cahaya merah tersembunyi untuk melacak udang abisal.',
  sp_168: 'Beradaptasi hidup pada tekanan ekstrem dasar palung tanpa gelembung renang.',
  sp_169: 'Mengembungkan tubuhnya penuh air menjadi bola besar saat merasa terancam!',
  sp_170: 'Mengembangkan tubuh dan menegakkan ratusan duri tajam untuk pertahanan diri.',
  sp_171: 'Sirip pita merah-putih megah yang melayang tenang namun berduri berbisa.',
  sp_172: 'Ikan bertulang terberat di dunia yang sering berjemur dekat permukaan.',
  sp_173: 'Tubuh kubus kuning bertotol hitam; berenang lincah bagai kotak mainan.',
  sp_174: 'Ahli kamuflase batu dasar laut yang diam menunggu mangsa melintas.',
};

// Normalize descriptions & sanitize effects strictly to enum
export const MARINE_CATALOG: MarineSpeciesDef[] = RAW_SPECIES.map((r) => {
  const validEffect = (['none', 'ink', 'puff', 'sting', 'spark', 'biolum_flash', 'bubbles', 'sand_puff', 'spout', 'glide', 'flash_school'].includes(r[16])
    ? r[16]
    : 'none') as MarineEffect;
  const validThreat = (['peaceful', 'skittish', 'defensive', 'predator'].includes(r[15])
    ? r[15]
    : 'peaceful') as MarineThreat;
  return {
    id: r[0],
    nameId: r[1],
    nameEn: r[2],
    scientificName: r[3],
    archetype: r[4],
    category: r[5],
    habitat: r[6],
    zoneHint: HABITAT_TO_ZONE[r[6]],
    depthMin: r[7],
    depthMax: r[8],
    size: r[9],
    aspect: r[10],
    speed: r[11],
    behavior: r[12],
    schoolCount: r[13],
    diet: r[14],
    threat: validThreat,
    effect: validEffect,
    weatherPref: r[17],
    color1: r[18],
    color2: r[19],
    color3: r[20],
    pattern: r[21],
    biolum: r[22],
    tailFreq: r[23],
    tailAmp: r[24],
    description: DESCRIPTIONS_FALLBACK[r[0]] || r[25] || `${r[1]} (${r[3]}) hidup alami di habitat ${r[6]}.`,
  };
});

export const MARINE_SPECIES_COUNT = MARINE_CATALOG.length; // 174 real distinct marine species!

export const MARINE_CATEGORIES: MarineCategory[] = [
  'Ikan Karang',
  'Ikan Pelagis',
  'Belut & Ular Laut',
  'Hiu & Pari',
  'Sefalopoda',
  'Ubur-ubur',
  'Krustasea',
  'Penyu & Mamalia',
  'Kuda Laut & Pipa',
  'Ekinodermata',
  'Laut Dalam',
  'Ikan Spesialis',
];

export const DISCOVERED_BIOTA_KEY = 'ocean_discovered_biota_v1';

export function loadDiscoveredBiota(): Set<string> {
  try {
    const raw = localStorage.getItem(DISCOVERED_BIOTA_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((s) => typeof s === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export function saveDiscoveredBiota(ids: Set<string>): void {
  try {
    localStorage.setItem(DISCOVERED_BIOTA_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore storage quota errors
  }
}
