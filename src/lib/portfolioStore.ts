import seedData from '../data/portfolio.json';
import type {
  OceanZone,
  PortfolioData,
  ProjectItem,
  ExperienceItem,
  EducationItem,
  AchievementItem,
  SkillItem,
  SocialItem,
  FishPalette,
} from './types';

export const STORAGE_KEY = 'ocean_portfolio_data_v1';

export const OCEAN_ZONES: OceanZone[] = [
  {
    id: 'pier',
    label: 'Dermaga Kayu',
    shortLabel: 'Dermaga',
    subtitle: 'Titik jatuh dari jembatan kayu & si Oyen',
    x: -4,
    y: -4.5,
    z: -2,
    color: '#fb923c',
    icon: 'anchor',
    radius: 13,
  },
  {
    id: 'profile',
    label: 'Gerbang Profil',
    shortLabel: 'Profil',
    subtitle: 'Tentang saya & cerita perjalanan',
    x: 0,
    y: -8.5,
    z: -24,
    color: '#38bdf8',
    icon: 'user',
    radius: 16,
  },
  {
    id: 'projects',
    label: 'Taman Proyek',
    shortLabel: 'Proyek',
    subtitle: 'Bangkai kapal & galeri karya interaktif',
    x: -44,
    y: -12.5,
    z: -34,
    color: '#2dd4bf',
    icon: 'briefcase',
    radius: 32,
  },
  {
    id: 'achievements',
    label: 'Terumbu Prestasi',
    shortLabel: 'Prestasi',
    subtitle: 'Gua kristal penghargaan & sertifikasi',
    x: 44,
    y: -13.5,
    z: -30,
    color: '#fbbf24',
    icon: 'trophy',
    radius: 30,
  },
  {
    id: 'experiences',
    label: 'Hutan Pengalaman',
    shortLabel: 'Pengalaman',
    subtitle: 'Hutan kelp raksasa & rekam jejak karier',
    x: -50,
    y: -14.5,
    z: 22,
    color: '#4ade80',
    icon: 'compass',
    radius: 30,
  },
  {
    id: 'education',
    label: 'Reruntuhan Pendidikan',
    shortLabel: 'Pendidikan',
    subtitle: 'Pilar marmer & fondasi keilmuan',
    x: 48,
    y: -15.5,
    z: 26,
    color: '#a78bfa',
    icon: 'graduation',
    radius: 30,
  },
  {
    id: 'socials',
    label: 'Teluk Sosial',
    shortLabel: 'Sosial',
    subtitle: 'Instagram, LinkedIn, GitHub & kontak',
    x: -2,
    y: -7.5,
    z: 52,
    color: '#f472b6',
    icon: 'share',
    radius: 27,
  },
  {
    id: 'skills',
    label: 'Palung Keahlian',
    shortLabel: 'Keahlian',
    subtitle: 'Palung bioluminesens teknologi & stack',
    x: 0,
    y: -27,
    z: -78,
    color: '#22d3ee',
    icon: 'sparkles',
    radius: 36,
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
  const platforms = ['instagram', 'linkedin', 'github', 'email', 'youtube', 'x', 'tiktok', 'website'] as const;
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
      availability: asString(rawProfile.availability, DEFAULT_PORTFOLIO.profile.availability),
      avatarInitials: asString(rawProfile.avatarInitials, DEFAULT_PORTFOLIO.profile.avatarInitials).slice(0, 3),
      catName: asString(rawProfile.catName, DEFAULT_PORTFOLIO.profile.catName),
      fishPalette: VALID_PALETTES.has(palette) ? palette : 'orange',
    },
    projects: asArray<Partial<ProjectItem>>(obj.projects, DEFAULT_PORTFOLIO.projects).map(normalizeProject),
    experiences: asArray<Partial<ExperienceItem>>(obj.experiences, DEFAULT_PORTFOLIO.experiences).map(normalizeExperience),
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
