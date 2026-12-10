import { AdaptationMeta, AdaptScene, CastMember, DubLine } from './types';
import { hashString, makeRng } from './random';

const ACTORS = [
  'Milo Reyes',
  'Anika Okafor',
  'Jun Park',
  'Sofia Marchetti',
  'Dev Anand',
  'Clara Lindqvist',
  'Theo Brandt',
  'Yara Haddad',
  'Kenji Sato',
  'Isabel Duarte',
  'Noah Adeyemi',
  'Mei Lin',
  'Rafael Costa',
  'Freya Dahl',
];

const ARCHETYPES: { role: string; character: string }[] = [
  { role: 'Lead', character: 'the determined lead' },
  { role: 'Rival', character: 'the sharp-tongued rival' },
  { role: 'Mentor', character: 'the weary mentor' },
  { role: 'Ally', character: 'the loyal best friend' },
  { role: 'Antagonist', character: 'the charismatic antagonist' },
];

const VOICES = [
  'Avery Quinn',
  'Marcus Bell',
  'Nadia Reyes',
  'Elliot Shaw',
  'Rin Takahashi',
  'Jonah Pike',
  'Selene Ward',
  'Dante Cole',
];

const EPISODE_TITLES = [
  'The Weight of Silence',
  'Ashes and Oaths',
  'A Door Left Open',
  'The Long Way Home',
  'What the Rain Remembers',
  'House of Small Hours',
  'The Price of Daylight',
  'Letters Never Sent',
];

const BEATS = [
  'a rain-soaked rooftop confrontation at dusk, real actors, practical wind machines',
  'a quiet kitchen argument lit by a single practical bulb, handheld camera',
  'a crowded night market chase, neon practicals, anamorphic flares',
  'a hospital corridor at 3am, fluorescent light, slow push in',
  'a cliffside standoff at golden hour, wind in practical costumes',
  'an empty school hallway after class, dust motes in a shaft of light',
  'a train platform goodbye, steam and lens flare, long lens compression',
  'a basement dojo training sequence, hard key light and sweat',
];

const DUB_LINES = [
  'I said I would come back. I keep my promises.',
  'You do not get to decide what I am afraid of.',
  'Every choice we made led us here. Every single one.',
  'Then we go together, or not at all.',
  'Some doors only open once. Are you sure you want to knock?',
];

export interface AdaptInput {
  mode: 'Live action' | 'Dub only';
  series: string;
  season: number;
  episode: number;
  language: 'English dub' | 'Subtitled';
  styleName: string;
  synopsis?: string | null;
  source?: string | null;
  thumbnail?: string | null;
}

export function buildAdaptation(input: AdaptInput): AdaptationMeta {
  const key = `${input.series.trim().toLowerCase()}|${input.season}|${input.episode}`;
  const rng = makeRng(hashString(key));

  const dubOnly = input.mode === 'Dub only';
  const actorOffset = Math.floor(rng() * ACTORS.length);
  const cast: CastMember[] = ARCHETYPES.map((a, i) => ({
    character: a.character,
    role: dubOnly ? 'English voice' : a.role,
    actor: dubOnly
      ? VOICES[(Math.floor(rng() * VOICES.length) + i) % VOICES.length]
      : ACTORS[(actorOffset + i) % ACTORS.length],
  }));

  const voiceOffset = Math.floor(rng() * VOICES.length);
  const dubbing: DubLine[] =
    input.language === 'English dub' || dubOnly
      ? DUB_LINES.slice(0, 3).map((line, i) => ({
          character: cast[i % cast.length].character,
          voice: VOICES[(voiceOffset + i) % VOICES.length],
          line,
        }))
      : [];

  const episodeTitle = EPISODE_TITLES[Math.floor(rng() * EPISODE_TITLES.length)];
  const logline = input.synopsis
    ? `${input.synopsis}`.slice(0, 180)
    : dubOnly
      ? `${input.series}, season ${input.season} episode ${input.episode}, kept in its original Japanese animation and dubbed into English with a new voice cast.`
      : `${input.series}, season ${input.season} episode ${input.episode} reimagined as a live-action hour with a real cast and practical locations.`;

  const sceneCount = 5;
  const start = Math.floor(rng() * BEATS.length);
  const scenes: AdaptScene[] = Array.from({ length: sceneCount }).map((_, i) => {
    const beat = BEATS[(start + i) % BEATS.length];
    return {
      beat,
      prompt: dubOnly
        ? `Anime dub of ${input.series} season ${input.season} episode ${input.episode} — ${beat}, hand-drawn 2D cel animation, anime key animation, ${input.styleName.toLowerCase()} palette, original Japanese footage with English dubbed dialogue.`
        : `Live-action adaptation of ${input.series} season ${input.season} episode ${input.episode} — ${beat}, ${input.styleName.toLowerCase()} grade, cinematic 35mm texture, real actors, photorealistic.`,
      duration: i === 0 ? 12 : 8,
    };
  });

  return {
    mode: input.mode,
    series: input.series.trim(),
    season: input.season,
    episode: input.episode,
    episodeTitle,
    language: input.language,
    logline,
    synopsis: input.synopsis ?? null,
    source: input.source ?? null,
    thumbnail: input.thumbnail ?? null,
    cast,
    dubbing,
    scenes,
  };
}
