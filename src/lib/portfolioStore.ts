import seedData from '../data/portfolio.json';
import type {
  OceanZone,
  PortfolioData,
  ProjectItem,
  ExperienceItem,
  CommitteeItem,
  PublicationItem,
  EducationItem,
  AchievementItem,
  SkillItem,
  SocialItem,
  FishPalette,
  FishSpeciesSpec,
  VisitorFishSave,
  ZoneId,
} from './types';

export const STORAGE_KEY = 'ocean_portfolio_data_v2';
export const VISITOR_PROFILES_KEY = 'ocean_visitor_fishes_v1';
export const ACTIVE_VISITOR_KEY = 'ocean_active_visitor_wa_v1';

export const FISH_SPECIES: FishSpeciesSpec[] = [
  {
    id: 'clownfish',
    level: 1,
    name: 'Ikan Badut',
    englishName: 'Clownfish',
    xpRequired: 0,
    speedMul: 1.0,
    turnMul: 1.08,
    jumpMul: 1.0,
    radius: 0.72,
    scale: 1.0,
    predatorImmune: false,
    stingResist: 0,
    accent: '#fb923c',
    tagline: 'Lincah & gesit untuk menyusuri celah karang!',
  },
  {
    id: 'butterfly',
    level: 2,
    name: 'Ikan Kepe Emas',
    englishName: 'Golden Butterflyfish',
    xpRequired: 320,
    speedMul: 1.12,
    turnMul: 1.16,
    jumpMul: 1.08,
    radius: 0.84,
    scale: 1.18,
    predatorImmune: false,
    stingResist: 0.15,
    accent: '#facc15',
    tagline: 'Sirip pita elegan yang menari cepat di laguna.',
  },
  {
    id: 'manta',
    level: 3,
    name: 'Pari Manta',
    englishName: 'Manta Ray',
    xpRequired: 550,
    speedMul: 1.24,
    turnMul: 0.96,
    jumpMul: 1.18,
    radius: 1.38,
    scale: 1.12,
    predatorImmune: false,
    stingResist: 0.35,
    accent: '#38bdf8',
    tagline: 'Melayang lebar menyusuri arus laut lepas.',
  },
  {
    id: 'turtle',
    level: 4,
    name: 'Penyu Hijau',
    englishName: 'Green Sea Turtle',
    xpRequired: 760,
    speedMul: 1.08,
    turnMul: 0.92,
    jumpMul: 0.95,
    radius: 1.26,
    scale: 1.25,
    predatorImmune: false,
    stingResist: 0.72,
    accent: '#4ade80',
    tagline: 'Tempurung kokoh tahan sengatan ubur-ubur!',
  },
  {
    id: 'dolphin',
    level: 5,
    name: 'Lumba-lumba',
    englishName: 'Bottlenose Dolphin',
    xpRequired: 950,
    speedMul: 1.42,
    turnMul: 1.15,
    jumpMul: 1.48,
    radius: 1.32,
    scale: 1.35,
    predatorImmune: true,
    stingResist: 0.55,
    accent: '#67e8f9',
    tagline: 'Pelompat tinggi — predator karang mulai menghindar!',
  },
  {
    id: 'shark',
    level: 6,
    name: 'Hiu Karang',
    englishName: 'Reef Shark',
    xpRequired: 1150,
    speedMul: 1.52,
    turnMul: 1.04,
    jumpMul: 1.28,
    radius: 1.58,
    scale: 1.48,
    predatorImmune: true,
    stingResist: 0.68,
    accent: '#94a3b8',
    tagline: 'Predator puncak laguna — hiu liar gentar!',
  },
  {
    id: 'orca',
    level: 7,
    name: 'Paus Pembunuh (Orca)',
    englishName: 'Orca',
    xpRequired: 1320,
    speedMul: 1.58,
    turnMul: 0.92,
    jumpMul: 1.35,
    radius: 1.98,
    scale: 1.65,
    predatorImmune: true,
    stingResist: 0.85,
    accent: '#e2e8f0',
    tagline: 'Penguasa samudra berwibawa tinggi.',
  },
  {
    id: 'whale',
    level: 8,
    name: 'Paus Biru',
    englishName: 'Blue Whale',
    xpRequired: 1500,
    speedMul: 1.46,
    turnMul: 0.72,
    jumpMul: 1.22,
    radius: 2.75,
    scale: 1.95,
    predatorImmune: true,
    stingResist: 1.0,
    accent: '#60a5fa',
    tagline: 'Raksasa legendaris samudra — kebal segalanya!',
  },
];

// Each tier requires all three goals. Ordered thresholds keep the collection contiguous.
export function fishChallenge(sp: FishSpeciesSpec) {
  const i=sp.level-1
  return {missions:i===0?0:i+1,coins:[0,4,8,11,14,17,20,24][i],xp:sp.xpRequired}
}
export function earnedFish(xp:number,coins:number,missions:number) {
  return FISH_SPECIES.filter(sp=>{
    const goal=fishChallenge(sp)
    return xp>=goal.xp && coins>=goal.coins && missions>=goal.missions
  })
}

export function normalizeWhatsapp(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  if (digits.startsWith('8')) return '62' + digits;
  return digits;
}

export function loadAllVisitorProfiles(): Record<string, VisitorFishSave> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(VISITOR_PROFILES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, VisitorFishSave>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function loadVisitorProfile(whatsapp?: string): VisitorFishSave | null {
  if (typeof window === 'undefined') return null;
  const all = loadAllVisitorProfiles();
  let key=''
  try {key = whatsapp ? normalizeWhatsapp(whatsapp) : window.localStorage.getItem(ACTIVE_VISITOR_KEY) || ''}catch{return null}
  if (!key) return null;
  return all[key] || null;
}

export function saveVisitorProfile(save: VisitorFishSave): VisitorFishSave | null {
  if (typeof window === 'undefined') return null;
  const key = normalizeWhatsapp(save.whatsapp);
  const cleanName = save.name.trim().slice(0, 40);
  if (!key || key.length < 8 || !cleanName) return null;
  const all = loadAllVisitorProfiles();
  const normalized: VisitorFishSave = {
    ...save,
    name: cleanName,
    whatsapp: key,
    xp: Math.max(0, Math.round(save.xp)),
    coins: Math.max(0, Math.round(save.coins)),
    speciesId: FISH_SPECIES.find(sp=>sp.id===save.speciesId)?.id ?? 'clownfish',
    updatedAt: new Date().toISOString(),
  };
  all[key] = normalized;
  try{
    window.localStorage.setItem(VISITOR_PROFILES_KEY, JSON.stringify(all));
    window.localStorage.setItem(ACTIVE_VISITOR_KEY, key);
  }catch{return null}
  return normalized;
}

export const OCEAN_ZONES: OceanZone[] = [
  {
    id: 'pier',
    label: 'Dermaga Kayu',
    shortLabel: 'Dermaga',
    subtitle: 'Titik awal bersama si Oyen & perahu',
    x: -2,
    y: -3.2,
    z: 0,
    color: '#fb923c',
    icon: 'anchor',
    radius: 16,
  },
  {
    id: 'beach',
    label: 'Pantai Berombak',
    shortLabel: 'Pantai',
    subtitle: 'Pesisir dangkal landai & mercusuar',
    x: 34,
    y: 0.2,
    z: 10,
    color: '#fde047',
    icon: 'sun',
    radius: 26,
  },
  {
    id: 'profile',
    label: 'Gerbang Profil',
    shortLabel: 'Profil',
    subtitle: 'Kerang mutiara M. Ilmi Alfaridzi',
    x: -2,
    y: -8.0,
    z: -28,
    color: '#38bdf8',
    icon: 'user',
    radius: 20,
  },
  {
    id: 'projects',
    label: 'Teluk Bangkai Kapal',
    shortLabel: 'Proyek',
    subtitle: '17 karya nyata di sekitar kapal tenggelam',
    x: -58,
    y: -12.0,
    z: -38,
    color: '#2dd4bf',
    icon: 'briefcase',
    radius: 42,
  },
  {
    id: 'achievements',
    label: 'Astrolab Prestasi',
    shortLabel: 'Prestasi',
    subtitle: '16 penghargaan daerah hingga nasional',
    x: 58,
    y: -13.0,
    z: -42,
    color: '#fbbf24',
    icon: 'trophy',
    radius: 38,
  },
  {
    id: 'experiences',
    label: 'Hutan Kelp Pengalaman',
    shortLabel: 'Pengalaman',
    subtitle: '9 peran kepemimpinan & 35 kepanitiaan',
    x: -66,
    y: -14.0,
    z: 30,
    color: '#4ade80',
    icon: 'compass',
    radius: 40,
  },
  {
    id: 'education',
    label: 'Reruntuhan Pendidikan',
    shortLabel: 'Pendidikan',
    subtitle: 'UMRI & SMAN 1 Sungai Apit',
    x: 72,
    y: -14.0,
    z: 46,
    color: '#a78bfa',
    icon: 'graduation',
    radius: 34,
  },
  {
    id: 'socials',
    label: 'Teluk Sosial',
    shortLabel: 'Sosial',
    subtitle: 'Instagram, LinkedIn, GitHub, WA & Email',
    x: -6,
    y: -6.0,
    z: 68,
    color: '#f472b6',
    icon: 'share',
    radius: 32,
  },
  {
    id: 'publications',
    label: 'Arus Publikasi',
    shortLabel: 'Publikasi',
    subtitle: 'Ikan pari & lanternfish pembawa jurnal & buku',
    x: 0,
    y: -15.0,
    z: -62,
    color: '#67e8f9',
    icon: 'book',
    radius: 32,
  },
  {
    id: 'skills',
    label: 'Palung Dalam',
    shortLabel: 'Palung',
    subtitle: 'Laut dalam gelap bioluminesens & keahlian',
    x: 0,
    y: -31.0,
    z: -102,
    color: '#22d3ee',
    icon: 'sparkles',
    radius: 44,
  },
  {
    id: 'cave',
    label: 'Goa Bawah Laut',
    shortLabel: 'Goa',
    subtitle: 'Dunia rahasia di ujung pusaran badai!',
    x: 132,
    y: -18.0,
    z: -108,
    color: '#f472b6',
    icon: 'moon',
    radius: 34,
  },
];

export const DEFAULT_PORTFOLIO: PortfolioData = structuredClone(seedData) as PortfolioData;

export function sanitizeUrl(raw: string | undefined | null): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.toLowerCase().startsWith('mailto:') && trimmed.length > 7) return trimmed;
  if (trimmed.startsWith('#') || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
    return '';
  } catch {
    return '';
  }
}

export function sanitizeColor(raw: string | undefined, fallback = '#38bdf8'): string {
  if (!raw || typeof raw !== 'string') return fallback;
  return /^#[0-9a-fA-F]{6}$/.test(raw.trim()) ? raw.trim() : fallback;
}

const VALID_PALETTES = new Set<FishPalette>(['orange', 'coral', 'gold', 'cyan']);

function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

function asArray<T>(v: unknown, fallback: T[]): T[] {
  return Array.isArray(v) ? (v as T[]) : fallback;
}

function normalizeProject(p: Partial<ProjectItem>, idx: number): ProjectItem {
  return {
    id: asString(p.id, `proj-${idx + 1}`),
    title: asString(p.title, 'Proyek Tanpa Judul'),
    category: asString(p.category, 'Web Development'),
    year: asString(p.year, String(new Date().getFullYear())),
    summary: asString(p.summary, ''),
    description: asString(p.description, asString(p.summary, '')),
    tech: Array.isArray(p.tech) ? p.tech.filter((t): t is string => typeof t === 'string' && t.trim().length > 0) : [],
    liveUrl: asString(p.liveUrl, ''),
    repoUrl: asString(p.repoUrl, ''),
    color: sanitizeColor(p.color, '#38bdf8'),
    featured: Boolean(p.featured),
  };
}

function normalizeExperience(e: Partial<ExperienceItem>, idx: number): ExperienceItem {
  return {
    id: asString(e.id, `exp-${idx + 1}`),
    role: asString(e.role, 'Posisi'),
    organization: asString(e.organization, 'Organisasi'),
    location: asString(e.location, ''),
    period: asString(e.period, ''),
    description: asString(e.description, ''),
    highlights: Array.isArray(e.highlights) ? e.highlights.filter((h): h is string => typeof h === 'string') : [],
  };
}

function normalizeCommittee(c: Partial<CommitteeItem>, idx: number): CommitteeItem {
  return {
    id: asString(c.id, `com-${idx + 1}`),
    year: asString(c.year, ''),
    event: asString(c.event, ''),
    role: asString(c.role, ''),
  };
}

function normalizePublication(p: Partial<PublicationItem>, idx: number): PublicationItem {
  const validKinds = ['Artikel Ilmiah', "Karya Tulis Ilmiah Al-Qur'an", 'Buku'] as const;
  const kind = validKinds.includes(p.kind as (typeof validKinds)[number])
    ? (p.kind as PublicationItem['kind'])
    : 'Artikel Ilmiah';
  return {
    id: asString(p.id, `pub-${idx + 1}`),
    kind,
    title: asString(p.title, ''),
    venue: asString(p.venue, ''),
    year: asString(p.year, ''),
    description: asString(p.description, ''),
    url: asString(p.url, ''),
  };
}

function normalizeEducation(e: Partial<EducationItem>, idx: number): EducationItem {
  return {
    id: asString(e.id, `edu-${idx + 1}`),
    institution: asString(e.institution, 'Institusi'),
    degree: asString(e.degree, 'Program'),
    period: asString(e.period, ''),
    score: asString(e.score, ''),
    description: asString(e.description, ''),
  };
}

function normalizeAchievement(a: Partial<AchievementItem>, idx: number): AchievementItem {
  const level = a.level;
  const validLevel =
    level === 'Internasional' || level === 'Nasional' || level === 'Regional' || level === 'Kampus'
      ? level
      : 'Nasional';
  return {
    id: asString(a.id, `ach-${idx + 1}`),
    title: asString(a.title, 'Penghargaan'),
    issuer: asString(a.issuer, ''),
    year: asString(a.year, ''),
    level: validLevel,
    description: asString(a.description, ''),
    credentialUrl: asString(a.credentialUrl, ''),
  };
}

function normalizeSkill(s: Partial<SkillItem>, idx: number): SkillItem {
  const cats = ['Frontend', '3D & Creative', 'Backend', 'Tools', 'Lainnya'] as const;
  const category = cats.includes(s.category as (typeof cats)[number]) ? (s.category as SkillItem['category']) : 'Lainnya';
  const lvl = Number(s.level);
  return {
    id: asString(s.id, `sk-${idx + 1}`),
    name: asString(s.name, 'Skill'),
    category,
    level: Number.isFinite(lvl) ? Math.max(5, Math.min(100, Math.round(lvl))) : 75,
  };
}

function normalizeSocial(s: Partial<SocialItem>, idx: number): SocialItem {
  const platforms = ['instagram', 'linkedin', 'github', 'email', 'whatsapp', 'youtube', 'x', 'tiktok', 'website'] as const;
  const platform = platforms.includes(s.platform as (typeof platforms)[number])
    ? (s.platform as SocialItem['platform'])
    : 'website';
  return {
    id: asString(s.id, `soc-${idx + 1}`),
    platform,
    label: asString(s.label, platform),
    handle: asString(s.handle, ''),
    url: asString(s.url, ''),
    color: sanitizeColor(s.color, '#38bdf8'),
    enabled: s.enabled !== false,
  };
}

export function validatePortfolioData(input: unknown): PortfolioData {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Format JSON tidak valid: root harus berupa objek.');
  }
  const obj = input as Record<string, unknown>;
  const rawProfile = (obj.profile && typeof obj.profile === 'object' ? obj.profile : {}) as Record<string, unknown>;
  const rawSettings = (obj.settings && typeof obj.settings === 'object' ? obj.settings : {}) as Record<string, unknown>;
  const palette = asString(rawProfile.fishPalette, DEFAULT_PORTFOLIO.profile.fishPalette) as FishPalette;
  const quality = asString(rawSettings.quality, DEFAULT_PORTFOLIO.settings.quality);

  return {
    profile: {
      name: asString(rawProfile.name, DEFAULT_PORTFOLIO.profile.name),
      nickname: asString(rawProfile.nickname, DEFAULT_PORTFOLIO.profile.nickname),
      role: asString(rawProfile.role, DEFAULT_PORTFOLIO.profile.role),
      tagline: asString(rawProfile.tagline, DEFAULT_PORTFOLIO.profile.tagline),
      bio: asString(rawProfile.bio, DEFAULT_PORTFOLIO.profile.bio),
      location: asString(rawProfile.location, DEFAULT_PORTFOLIO.profile.location),
      email: asString(rawProfile.email, DEFAULT_PORTFOLIO.profile.email),
      phone: asString(rawProfile.phone, DEFAULT_PORTFOLIO.profile.phone || ''),
      availability: asString(rawProfile.availability, DEFAULT_PORTFOLIO.profile.availability),
      avatarInitials: asString(rawProfile.avatarInitials, DEFAULT_PORTFOLIO.profile.avatarInitials).slice(0, 3),
      catName: asString(rawProfile.catName, DEFAULT_PORTFOLIO.profile.catName),
      fishPalette: VALID_PALETTES.has(palette) ? palette : 'orange',
    },
    projects: asArray<Partial<ProjectItem>>(obj.projects, DEFAULT_PORTFOLIO.projects).map(normalizeProject),
    experiences: asArray<Partial<ExperienceItem>>(obj.experiences, DEFAULT_PORTFOLIO.experiences).map(normalizeExperience),
    committees: asArray<Partial<CommitteeItem>>(obj.committees, DEFAULT_PORTFOLIO.committees).map(normalizeCommittee),
    publications: asArray<Partial<PublicationItem>>(obj.publications, DEFAULT_PORTFOLIO.publications).map(normalizePublication),
    education: asArray<Partial<EducationItem>>(obj.education, DEFAULT_PORTFOLIO.education).map(normalizeEducation),
    achievements: asArray<Partial<AchievementItem>>(obj.achievements, DEFAULT_PORTFOLIO.achievements).map(normalizeAchievement),
    skills: asArray<Partial<SkillItem>>(obj.skills, DEFAULT_PORTFOLIO.skills).map(normalizeSkill),
    socials: asArray<Partial<SocialItem>>(obj.socials, DEFAULT_PORTFOLIO.socials).map(normalizeSocial),
    settings: {
      adminPasscode: asString(rawSettings.adminPasscode, DEFAULT_PORTFOLIO.settings.adminPasscode) || 'laut2026',
      defaultCamera: rawSettings.defaultCamera === 'first' ? 'first' : 'third',
      quality: quality === 'low' || quality === 'medium' ? quality : 'high',
    },
  };
}

export function loadPortfolioData(): PortfolioData {
  if (typeof window === 'undefined') {
    return structuredClone(DEFAULT_PORTFOLIO);
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_PORTFOLIO);
    return validatePortfolioData(JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_PORTFOLIO);
  }
}

export function savePortfolioData(data: PortfolioData): void {
  if (typeof window === 'undefined') return;
  const validated = validatePortfolioData(data);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(validated));
}

export function resetPortfolioData(): PortfolioData {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(STORAGE_KEY);
  }
  return structuredClone(DEFAULT_PORTFOLIO);
}

export async function isDevSaveAvailable(): Promise<boolean> {
  if (!import.meta.env.DEV) return false;
  try {
    const res = await fetch('/__admin-save', { method: 'GET' });
    if (!res.ok) return false;
    const json = (await res.json()) as { available?: boolean };
    return Boolean(json.available);
  } catch {
    return false;
  }
}

export async function savePortfolioToDiskDev(data: PortfolioData): Promise<{ ok: boolean; error?: string }> {
  if (!import.meta.env.DEV) {
    return { ok: false, error: 'Simpan ke disk hanya aktif saat npm run dev.' };
  }
  try {
    const validated = validatePortfolioData(data);
    const res = await fetch('/__admin-save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validated),
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !json.ok) {
      return { ok: false, error: json.error || 'Gagal menyimpan ke file.' };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Koneksi dev gagal.' };
  }
}

export function downloadPortfolioJson(data: PortfolioData): void {
  const blob = new Blob([JSON.stringify(validatePortfolioData(data), null, 2) + '\n'], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'portfolio.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export type { ZoneId };
