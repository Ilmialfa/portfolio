export type FishPalette = 'orange' | 'coral' | 'gold' | 'cyan';

export interface ProfileData {
  name: string;
  nickname: string;
  role: string;
  tagline: string;
  bio: string;
  location: string;
  email: string;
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
  education: EducationItem[];
  achievements: AchievementItem[];
  skills: SkillItem[];
  socials: SocialItem[];
  settings: PortfolioSettings;
}

export type ZoneId =
  | 'pier'
  | 'profile'
  | 'projects'
  | 'achievements'
  | 'experiences'
  | 'education'
  | 'socials'
  | 'skills';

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
  | { kind: 'education'; data: EducationItem }
  | { kind: 'achievement'; data: AchievementItem }
  | { kind: 'skill'; data: SkillItem }
  | { kind: 'social'; data: SocialItem };

export interface WorldHudState {
  phase: 'loading' | 'intro' | 'waking' | 'explore';
  introProgress: number;
  cameraMode: 'third' | 'first';
  depth: number;
  speed: number;
  headingDeg: number;
  playerX: number;
  playerY: number;
  playerZ: number;
  pearlsCollected: number;
  pearlsTotal: number;
  activeZone: OceanZone | null;
  nearbyPrompt: string | null;
  nearbyItem: MonumentPayload | null;
  muted: boolean;
  autopilotTarget: string | null;
  boundaryWarn: boolean;
  fps: number;
}
