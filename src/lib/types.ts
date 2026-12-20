export type FishPalette = 'orange' | 'coral' | 'gold' | 'cyan';

export type FishSpeciesId =
  | 'clownfish'
  | 'butterfly'
  | 'manta'
  | 'turtle'
  | 'dolphin'
  | 'shark'
  | 'orca'
  | 'whale';

export interface FishSpeciesSpec {
  id: FishSpeciesId;
  level: number;
  name: string;
  englishName: string;
  xpRequired: number;
  speedMul: number;
  turnMul: number;
  jumpMul: number;
  radius: number;
  scale: number;
  predatorImmune: boolean;
  stingResist: number; // 0 = full sting, 1 = immune
  accent: string;
  tagline: string;
}

export interface VisitorFishSave {
  name: string;
  whatsapp: string;
  xp: number;
  coins: number;
  speciesId: FishSpeciesId;
  discoveredZones: ZoneId[];
  updatedAt: string;
}

export interface ProfileData {
  name: string;
  nickname: string;
  role: string;
  tagline: string;
  bio: string;
  location: string;
  email: string;
  phone?: string;
  availability: string;
  avatarInitials: string;
  catName: string;
  fishPalette: FishPalette;
}

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  year: string;
  summary: string;
  description: string;
  tech: string[];
  liveUrl: string;
  repoUrl: string;
  color: string;
  featured: boolean;
}

export interface ExperienceItem {
  id: string;
  role: string;
  organization: string;
  location: string;
  period: string;
  description: string;
  highlights: string[];
}

export interface CommitteeItem {
  id: string;
  year: string;
  event: string;
  role: string;
}

export interface PublicationItem {
  id: string;
  kind: 'Artikel Ilmiah' | "Karya Tulis Ilmiah Al-Qur'an" | 'Buku';
  title: string;
  venue: string;
  year: string;
  description: string;
  url: string;
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  period: string;
  score: string;
  description: string;
}

export interface AchievementItem {
  id: string;
  title: string;
  issuer: string;
  year: string;
  level: 'Internasional' | 'Nasional' | 'Regional' | 'Kampus';
  description: string;
  credentialUrl: string;
}

export interface SkillItem {
  id: string;
  name: string;
  category: 'Frontend' | '3D & Creative' | 'Backend' | 'Tools' | 'Lainnya';
  level: number;
}

export type SocialPlatform =
  | 'instagram'
  | 'linkedin'
  | 'github'
  | 'email'
  | 'whatsapp'
  | 'youtube'
  | 'x'
  | 'tiktok'
  | 'website';

export interface SocialItem {
  id: string;
  platform: SocialPlatform;
  label: string;
  handle: string;
  url: string;
  color: string;
  enabled: boolean;
}

export interface PortfolioSettings {
  adminPasscode: string;
  defaultCamera: 'third' | 'first';
  quality: 'high' | 'medium' | 'low';
}

export interface PortfolioData {
  profile: ProfileData;
  projects: ProjectItem[];
  experiences: ExperienceItem[];
  committees: CommitteeItem[];
  publications: PublicationItem[];
  education: EducationItem[];
  achievements: AchievementItem[];
  skills: SkillItem[];
  socials: SocialItem[];
  settings: PortfolioSettings;
}

export type ZoneId =
  | 'pier'
  | 'beach'
  | 'profile'
  | 'projects'
  | 'achievements'
  | 'experiences'
  | 'education'
  | 'socials'
  | 'skills'
  | 'publications'
  | 'cave';

export interface OceanZone {
  id: ZoneId;
  label: string;
  shortLabel: string;
  subtitle: string;
  x: number;
  y: number;
  z: number;
  color: string;
  icon: string;
  radius: number;
}

export type MonumentPayload =
  | { kind: 'profile'; data: ProfileData }
  | { kind: 'project'; data: ProjectItem }
  | { kind: 'experience'; data: ExperienceItem }
  | { kind: 'committees'; data: CommitteeItem[] }
  | { kind: 'publication'; data: PublicationItem }
  | { kind: 'education'; data: EducationItem }
  | { kind: 'achievement'; data: AchievementItem }
  | { kind: 'skill'; data: SkillItem }
  | { kind: 'social'; data: SocialItem }
  | { kind: 'caveLore'; data: { title: string; subtitle: string; body: string; accent: string } };

export interface NearbyMarkerScreen {
  id: string;
  label: string;
  x: number;
  y: number;
  distance: number;
  isPrimary: boolean;
  accent: string;
}

export type WeatherId =
  | 'sunny'
  | 'partly_cloudy'
  | 'golden_hour'
  | 'overcast'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'squall'
  | 'thunderstorm'
  | 'night_biolum';

export type MusicMood = 'auto' | 'lagoon' | 'calm' | 'mystic' | 'epic';

export type MarineArchetype =
  | 'fusiform_fish'
  | 'reef_disc_fish'
  | 'elongated_eel'
  | 'flatfish_ray'
  | 'shark_torpedo'
  | 'cephalopod'
  | 'jellyfish_medusa'
  | 'crustacean'
  | 'chelonian_turtle'
  | 'cetacean_mammal'
  | 'seahorse_pipe'
  | 'echinoderm_star'
  | 'deep_abyssal'
  | 'pelagic_specialist';

export interface WorldHudState {
  phase: 'loading' | 'intro' | 'waking' | 'explore';
  introProgress: number;
  cameraMode: 'third' | 'first';
  depth: number;
  depthZoneName: string;
  speed: number;
  headingDeg: number;
  playerX: number;
  playerY: number;
  playerZ: number;
  coins: number;
  coinsTotal: number;
  xp: number;
  species: FishSpeciesSpec;
  nextSpecies: FishSpeciesSpec | null;
  stung: boolean;
  chased: boolean;
  strandedOn: 'none' | 'beach' | 'boat' | 'shipwreck' | 'pier';
  inCave: boolean;
  inVortex: boolean;
  vortexStrength: number;
  activeZone: OceanZone | null;
  nearbyPrompt: string | null;
  nearbyItem: MonumentPayload | null;
  markers: NearbyMarkerScreen[];
  muted: boolean;
  musicEnabled: boolean;
  musicVolume: number;
  musicMood: MusicMood;
  weather: WeatherId;
  weatherLabel: string;
  weatherAuto: boolean;
  biotaDiscovered: number;
  biotaTotal: number;
  autopilotTarget: string | null;
  boundaryWarn: boolean;
  fps: number;
}
