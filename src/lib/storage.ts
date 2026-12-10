import AsyncStorage from '@react-native-async-storage/async-storage';
import { StoreState } from './types';

const KEY = 'cineforge.studio.v1';

export async function loadState(): Promise<StoreState | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoreState;
    if (!parsed || !Array.isArray(parsed.projects) || !Array.isArray(parsed.shots)) return null;
    return { ...parsed, settings: { ...defaultSettings(), ...(parsed.settings ?? {}) } };
  } catch {
    return null;
  }
}

export async function saveState(state: StoreState) {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Persistence is best-effort; the studio still works in memory.
  }
}

export function defaultSettings() {
  return { grain: true, letterbox: true, autoplay: true, reduceMotion: false };
}
