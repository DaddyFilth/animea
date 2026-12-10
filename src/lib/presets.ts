import { AspectRatio, Motif } from './types';

export interface Palette {
  skyTop: string;
  skyBottom: string;
  glow: string;
  far: string;
  mid: string;
  near: string;
  ink: string;
}

export interface StylePreset {
  id: string;
  name: string;
  tagline: string;
  motif: Motif;
  palette: Palette;
  grain: number;
  night: boolean;
  descriptor: string;
}

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'golden',
    name: 'Golden Hour',
    tagline: 'Warm sun, long shadows',
    motif: 'dunes',
    night: false,
    grain: 0.45,
    descriptor: 'golden hour sunlight, warm amber highlights, long soft shadows and haze in the air',
    palette: {
      skyTop: '#2E1B34',
      skyBottom: '#F2A65A',
      glow: '#FFE3A3',
      far: '#9A5A42',
      mid: '#5E3038',
      near: '#241318',
      ink: '#120A0C',
    },
  },
  {
    id: 'noir',
    name: 'Neo-Noir',
    tagline: 'Neon, rain, paranoia',
    motif: 'city',
    night: true,
    grain: 0.7,
    descriptor: 'neon-noir night, magenta and cyan neon reflecting off wet pavement, heavy atmospheric haze',
    palette: {
      skyTop: '#070C16',
      skyBottom: '#15313C',
      glow: '#FF5C8A',
      far: '#12303A',
      mid: '#0A1D24',
      near: '#04080B',
      ink: '#020507',
    },
  },
  {
    id: 'scifi',
    name: 'Anamorphic',
    tagline: 'Deep space, cold light',
    motif: 'orbit',
    night: true,
    grain: 0.4,
    descriptor: 'cold blue science-fiction light, lens flare, vast scale and negative space',
    palette: {
      skyTop: '#04081A',
      skyBottom: '#123A6B',
      glow: '#8FDFFF',
      far: '#15345E',
      mid: '#0A1D3C',
      near: '#040914',
      ink: '#02040C',
    },
  },
  {
    id: 'analog',
    name: 'Analog 16mm',
    tagline: 'Faded, textured, honest',
    motif: 'forest',
    night: false,
    grain: 0.9,
    descriptor: 'faded 16mm film stock, soft bloom, muted earthy tones and visible grain',
    palette: {
      skyTop: '#7C8B6A',
      skyBottom: '#DDCB9E',
      glow: '#FBEFC4',
      far: '#5C6D4E',
      mid: '#38452F',
      near: '#1B2417',
      ink: '#0F130C',
    },
  },
  {
    id: 'mono',
    name: 'Monochrome',
    tagline: 'High contrast, no color',
    motif: 'ridges',
    night: false,
    grain: 0.85,
    descriptor: 'high-contrast black and white, deep blacks, silver highlights, classic studio lighting',
    palette: {
      skyTop: '#E2E2E2',
      skyBottom: '#8C8C8C',
      glow: '#FFFFFF',
      far: '#6E6E6E',
      mid: '#3A3A3A',
      near: '#131313',
      ink: '#080808',
    },
  },
  {
    id: 'pastel',
    name: 'Pastel Dream',
    tagline: 'Soft light, sugar colors',
    motif: 'ocean',
    night: false,
    grain: 0.3,
    descriptor: 'soft pastel light, cotton-candy skies, gentle diffusion and dreamy atmosphere',
    palette: {
      skyTop: '#B9A6E8',
      skyBottom: '#FFC2D1',
      glow: '#FFF3CF',
      far: '#B48FC9',
      mid: '#8A67A4',
      near: '#3B2C4F',
      ink: '#1A1226',
    },
  },
  {
    id: 'western',
    name: 'Crimson West',
    tagline: 'Dust, blood, sunset',
    motif: 'dunes',
    night: false,
    grain: 0.65,
    descriptor: 'crimson western dusk, dust in the air, hard rim light and scorched earth tones',
    palette: {
      skyTop: '#431C18',
      skyBottom: '#E4713A',
      glow: '#FFC46B',
      far: '#8C3A24',
      mid: '#55200F',
      near: '#1F0B06',
      ink: '#120503',
    },
  },
  {
    id: 'cosmic',
    name: 'Cosmic Horror',
    tagline: 'Something vast, watching',
    motif: 'orbit',
    night: true,
    grain: 0.8,
    descriptor: 'sickly green cosmic light, impossible scale, oppressive fog and dread',
    palette: {
      skyTop: '#04070D',
      skyBottom: '#173A33',
      glow: '#A9F2A0',
      far: '#12302A',
      mid: '#0A1C18',
      near: '#020806',
      ink: '#010403',
    },
  },
];

export function getStyle(id: string): StylePreset {
  return STYLE_PRESETS.find((s) => s.id === id) ?? STYLE_PRESETS[0];
}

export const CAMERA_MOVES = [
  'Slow Push In',
  'Orbit',
  'Dolly Zoom',
  'Crane Up',
  'Handheld',
  'Whip Pan',
  'Rack Focus',
  'Static',
];

export const ASPECTS: { id: AspectRatio; label: string; sub: string }[] = [
  { id: '16:9', label: '16:9', sub: 'Widescreen' },
  { id: '2.39:1', label: '2.39:1', sub: 'Anamorphic' },
  { id: '9:16', label: '9:16', sub: 'Vertical' },
  { id: '1:1', label: '1:1', sub: 'Square' },
];

export const DURATIONS = [5, 8, 12];

export const GENRES = [
  'Sci-Fi',
  'Thriller',
  'Drama',
  'Western',
  'Horror',
  'Romance',
  'Documentary',
  'Fantasy',
];

export const PROMPT_IDEAS = [
  {
    title: 'Derelict',
    prompt:
      'A derelict colony ship drifts into frame against a vast ringed planet, hull lights flickering in the dark.',
    styleId: 'scifi',
    genre: 'Sci-Fi',
  },
  {
    title: 'Neon Alley',
    prompt:
      'A rain-slicked alley in a megacity, holographic signs bleeding into puddles, steam rising past the camera.',
    styleId: 'noir',
    genre: 'Thriller',
  },
  {
    title: 'Last Rider',
    prompt:
      'A lone rider crests a crimson dune at sunset, dust trailing behind, the horizon burning gold.',
    styleId: 'western',
    genre: 'Western',
  },
  {
    title: 'Morning Field',
    prompt:
      'A slow drift through a dew-soaked field at dawn, pollen glowing in shafts of light, 16mm texture.',
    styleId: 'analog',
    genre: 'Drama',
  },
  {
    title: 'Glass City',
    prompt:
      'A glass cathedral on the edge of the sea, waves frozen mid-crash, soft pastel light everywhere.',
    styleId: 'pastel',
    genre: 'Fantasy',
  },
  {
    title: 'Signal',
    prompt:
      'A radio telescope array at night turns in unison toward a green light rising over the ridge.',
    styleId: 'cosmic',
    genre: 'Horror',
  },
];

export const PROMPT_CHIPS = [
  'volumetric light',
  'shot on 35mm',
  'slow motion',
  'low angle',
  'silhouette',
  'lens flare',
  'rain',
  'dust in the air',
  'anamorphic bokeh',
  'moonlight',
  'handheld urgency',
  'golden reflections',
];
