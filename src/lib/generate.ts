import { AspectRatio, Shot, Take } from './types';
import { StylePreset } from './presets';
import { makeId } from './random';

export interface ShotInput {
  projectId: string;
  prompt: string;
  enhancedPrompt: string;
  styleId: string;
  camera: string;
  aspect: AspectRatio;
  duration: number;
  sceneNumber: number;
  imageUri?: string | null;
  references?: string[];
  researchNote?: string | null;
}

export function buildShot(input: ShotInput): Shot {
  const id = makeId('shot');
  const baseSeed = `${input.prompt}|${input.styleId}|${input.camera}|${input.sceneNumber}`;
  const takes: Take[] = [0, 1, 2].map((i) => ({
    id: `${id}-t${i + 1}`,
    label: `Take 0${i + 1}`,
    seed: `${baseSeed}::take${i + 1}`,
    favorite: false,
    createdAt: Date.now() + i,
  }));

  return {
    id,
    projectId: input.projectId,
    prompt: input.prompt,
    enhancedPrompt: input.enhancedPrompt,
    styleId: input.styleId,
    camera: input.camera,
    aspect: input.aspect,
    duration: input.duration,
    sceneNumber: input.sceneNumber,
    status: 'rendering',
    takes,
    activeTakeId: takes[0].id,
    imageUri: input.imageUri ?? null,
    references: input.references ?? [],
    researchNote: input.researchNote ?? null,
    createdAt: Date.now(),
  };
}

export function nextTake(shot: Shot): Take {
  const n = shot.takes.length + 1;
  return {
    id: `${shot.id}-t${n}-${Math.random().toString(36).slice(2, 6)}`,
    label: `Take ${String(n).padStart(2, '0')}`,
    seed: `${shot.takes[0]?.seed ?? shot.id}::extra${n}`,
    favorite: false,
    createdAt: Date.now(),
  };
}

export function enhancePrompt(
  prompt: string,
  style: StylePreset,
  camera: string,
  aspect: AspectRatio,
): string {
  const clean = prompt.trim().replace(/[\s.,;]+$/, '');
  if (!clean) return clean;
  if (clean.toLowerCase().includes(style.descriptor.split(',')[0].toLowerCase())) {
    return clean;
  }
  const framing =
    aspect === '2.39:1'
      ? 'anamorphic 2.39:1 widescreen framing'
      : aspect === '9:16'
        ? 'vertical 9:16 framing'
        : aspect === '1:1'
          ? 'square 1:1 framing'
          : '16:9 widescreen framing';

  return `${clean}, ${style.descriptor}, ${camera.toLowerCase()} camera movement, ${framing}, volumetric light, shallow depth of field, 35mm film grain, cinematic color grade, shot on a cinema camera at 24 fps.`;
}

export const RENDER_STAGES = [
  { key: 'parse', label: 'Parsing screenplay', log: 'Reading intent, tone and setting from the prompt' },
  { key: 'cast', label: 'Casting & set design', log: 'Building characters, wardrobe and practical sets' },
  { key: 'block', label: 'Blocking the camera', log: 'Plotting the dolly track and lens package' },
  { key: 'light', label: 'Lighting the scene', log: 'Placing key, fill and practical lights' },
  { key: 'render', label: 'Rendering frames', log: 'Synthesising 24 fps frames at 4K' },
  { key: 'grade', label: 'Color grade & grain', log: 'Applying film emulation and final grade' },
] as const;
