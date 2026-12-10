export type AspectRatio = '16:9' | '2.39:1' | '9:16' | '1:1';
export type Motif = 'ridges' | 'dunes' | 'ocean' | 'city' | 'orbit' | 'forest';
export type ShotStatus = 'rendering' | 'complete';

export interface Take {
  id: string;
  label: string;
  seed: string;
  favorite: boolean;
  createdAt: number;
}

export interface Shot {
  id: string;
  projectId: string;
  prompt: string;
  enhancedPrompt: string;
  styleId: string;
  camera: string;
  aspect: AspectRatio;
  duration: number;
  sceneNumber: number;
  status: ShotStatus;
  takes: Take[];
  activeTakeId: string;
  imageUri: string | null;
  references: string[];
  researchNote?: string | null;
  createdAt: number;
}

export interface CastMember {
  character: string;
  actor: string;
  role: string;
}

export interface DubLine {
  character: string;
  voice: string;
  line: string;
}

export interface AdaptScene {
  beat: string;
  prompt: string;
  duration: number;
}

export interface AdaptationMeta {
  mode: 'Live action' | 'Dub only';
  series: string;
  season: number;
  episode: number;
  episodeTitle: string;
  language: 'English dub' | 'Subtitled';
  logline: string;
  synopsis: string | null;
  source: string | null;
  thumbnail: string | null;
  cast: CastMember[];
  dubbing: DubLine[];
  scenes: AdaptScene[];
}

export interface Project {
  id: string;
  title: string;
  logline: string;
  genre: string;
  styleId: string;
  aspect: AspectRatio;
  coverSeed: string;
  adaptation?: AdaptationMeta | null;
  createdAt: number;
  updatedAt: number;
}

export interface Settings {
  grain: boolean;
  letterbox: boolean;
  autoplay: boolean;
  reduceMotion: boolean;
}

export interface StoreState {
  projects: Project[];
  shots: Shot[];
  settings: Settings;
}
