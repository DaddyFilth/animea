import { Shot, StoreState } from './types';
import { defaultSettings } from './storage';

function takes(seed: string, favorites: number[] = []): Shot['takes'] {
  return [0, 1, 2].map((i) => ({
    id: `${seed}-t${i + 1}`,
    label: `Take 0${i + 1}`,
    seed: `${seed}::take${i + 1}`,
    favorite: favorites.includes(i),
    createdAt: 0,
  }));
}

function shot(
  projectId: string,
  sceneNumber: number,
  prompt: string,
  styleId: string,
  camera: string,
  aspect: Shot['aspect'],
  duration: number,
  seed: string,
  favorites: number[] = [],
): Shot {
  const shotTakes = takes(seed, favorites);
  return {
    id: `${projectId}-s${sceneNumber}`,
    projectId,
    prompt,
    enhancedPrompt: `${prompt} Cinematic composition, volumetric light, shallow depth of field, film grain.`,
    styleId,
    camera,
    aspect,
    duration,
    sceneNumber,
    status: 'complete',
    takes: shotTakes,
    activeTakeId: shotTakes[0].id,
    imageUri: null,
    references: [],
    createdAt: Date.now() - (10 - sceneNumber) * 3600 * 1000,
  };
}

export function seedState(): StoreState {
  const now = Date.now();

  const horizonShots: Shot[] = [
    shot(
      'p-horizon',
      1,
      "A derelict colony ship drifts into frame against a vast ringed planet, hull lights flickering in the dark.",
      'scifi',
      'Slow Push In',
      '2.39:1',
      12,
      'seed-horizon-1',
      [0, 2],
    ),
    shot(
      'p-horizon',
      2,
      "Close-up of an astronaut's helmet reflecting a glowing alien obelisk, breath fogging the glass.",
      'scifi',
      'Rack Focus',
      '2.39:1',
      8,
      'seed-horizon-2',
      [1],
    ),
    shot(
      'p-horizon',
      3,
      'The crew walks a narrow catwalk above a bottomless luminous chasm, dust floating in the air.',
      'scifi',
      'Crane Up',
      '2.39:1',
      8,
      'seed-horizon-3',
      [],
    ),
    shot(
      'p-horizon',
      4,
      'A silhouette stands at a rain-streaked viewport as the structure begins to unfold in the distance.',
      'scifi',
      'Static',
      '2.39:1',
      5,
      'seed-horizon-4',
      [2],
    ),
  ];

  const requiemShots: Shot[] = [
    shot(
      'p-requiem',
      1,
      'A rain-slicked neon alley in a megacity, holographic signs reflected in puddles, steam rising.',
      'noir',
      'Handheld',
      '16:9',
      8,
      'seed-requiem-1',
      [0],
    ),
    shot(
      'p-requiem',
      2,
      'A detective in a long coat steps out of a magenta-lit doorway, cigarette smoke curling.',
      'noir',
      'Slow Push In',
      '16:9',
      8,
      'seed-requiem-2',
      [],
    ),
    shot(
      'p-requiem',
      3,
      'A slow push through a crowded night market as a figure in red disappears into the crowd.',
      'noir',
      'Whip Pan',
      '16:9',
      12,
      'seed-requiem-3',
      [1, 2],
    ),
  ];

  const dustShots: Shot[] = [
    shot(
      'p-dust',
      1,
      'A lone rider crests a crimson dune at sunset, dust trailing behind, long shadows.',
      'western',
      'Crane Up',
      '2.39:1',
      12,
      'seed-dust-1',
      [0, 1],
    ),
    shot(
      'p-dust',
      2,
      'Two gunslingers face each other on an empty main street as tumbleweed rolls past.',
      'western',
      'Static',
      '2.39:1',
      8,
      'seed-dust-2',
      [],
    ),
    shot(
      'p-dust',
      3,
      'A wide shot of a frontier town at dusk, windows glowing amber under a bruised sky.',
      'western',
      'Dolly Zoom',
      '2.39:1',
      8,
      'seed-dust-3',
      [2],
    ),
  ];

  const fieldShots: Shot[] = [
    shot(
      'p-field',
      1,
      'A slow drift through a dew-soaked field at dawn, pollen glowing in shafts of light.',
      'analog',
      'Handheld',
      '16:9',
      8,
      'seed-field-1',
      [0],
    ),
    shot(
      'p-field',
      2,
      'A girl runs through tall grass toward a distant farmhouse, the camera tracking alongside.',
      'analog',
      'Orbit',
      '16:9',
      8,
      'seed-field-2',
      [],
    ),
  ];

  return {
    projects: [
      {
        id: 'p-horizon',
        title: 'The Last Horizon',
        logline:
          'A deep-space salvage crew wakes to find their ship orbiting a structure that should not exist.',
        genre: 'Sci-Fi',
        styleId: 'scifi',
        aspect: '2.39:1',
        coverSeed: 'cover-last-horizon',
        createdAt: now - 6 * 24 * 3600 * 1000,
        updatedAt: now - 2 * 3600 * 1000,
      },
      {
        id: 'p-requiem',
        title: 'Neon Requiem',
        logline:
          'A haunted detective tracks a missing singer through a city that never stops raining.',
        genre: 'Thriller',
        styleId: 'noir',
        aspect: '16:9',
        coverSeed: 'cover-neon-requiem',
        createdAt: now - 12 * 24 * 3600 * 1000,
        updatedAt: now - 26 * 3600 * 1000,
      },
      {
        id: 'p-dust',
        title: 'Dust & Gold',
        logline: 'Two gunslingers inherit a town that was never theirs to take.',
        genre: 'Western',
        styleId: 'western',
        aspect: '2.39:1',
        coverSeed: 'cover-dust-gold',
        createdAt: now - 21 * 24 * 3600 * 1000,
        updatedAt: now - 4 * 24 * 3600 * 1000,
      },
      {
        id: 'p-field',
        title: 'Morning Field',
        logline: 'A quiet summer, remembered one frame at a time.',
        genre: 'Drama',
        styleId: 'analog',
        aspect: '16:9',
        coverSeed: 'cover-morning-field',
        createdAt: now - 30 * 24 * 3600 * 1000,
        updatedAt: now - 8 * 24 * 3600 * 1000,
      },
    ],
    shots: [...horizonShots, ...requiemShots, ...dustShots, ...fieldShots],
    settings: defaultSettings(),
  };
}
