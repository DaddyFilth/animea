import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from 'react';
import { AdaptationMeta, Project, Settings, Shot, StoreState } from './types';
import { loadState, saveState } from './storage';
import { seedState } from './seed';
import { nextTake } from './generate';
import { makeId } from './random';

type Action =
  | { type: 'hydrate'; state: StoreState }
  | { type: 'addProject'; project: Project }
  | { type: 'addShot'; shot: Shot }
  | { type: 'updateShot'; shotId: string; patch: Partial<Shot> }
  | { type: 'deleteShot'; shotId: string }
  | { type: 'deleteProject'; projectId: string }
  | { type: 'appendTake'; shotId: string }
  | { type: 'setActiveTake'; shotId: string; takeId: string }
  | { type: 'toggleFavorite'; shotId: string; takeId: string }
  | { type: 'setSettings'; patch: Partial<Settings> }
  | { type: 'reset'; state: StoreState };

function reducer(state: StoreState, action: Action): StoreState {
  switch (action.type) {
    case 'hydrate':
    case 'reset':
      return action.state;
    case 'addProject':
      return { ...state, projects: [action.project, ...state.projects] };
    case 'addShot':
      return {
        ...state,
        shots: [action.shot, ...state.shots],
        projects: state.projects.map((p) =>
          p.id === action.shot.projectId ? { ...p, updatedAt: Date.now() } : p,
        ),
      };
    case 'updateShot':
      return {
        ...state,
        shots: state.shots.map((s) =>
          s.id === action.shotId ? { ...s, ...action.patch, id: s.id } : s,
        ),
      };
    case 'deleteShot':
      return { ...state, shots: state.shots.filter((s) => s.id !== action.shotId) };
    case 'deleteProject':
      return {
        ...state,
        projects: state.projects.filter((p) => p.id !== action.projectId),
        shots: state.shots.filter((s) => s.projectId !== action.projectId),
      };
    case 'appendTake':
      return {
        ...state,
        shots: state.shots.map((s) => {
          if (s.id !== action.shotId) return s;
          const take = nextTake(s);
          return { ...s, takes: [...s.takes, take], activeTakeId: take.id };
        }),
      };
    case 'setActiveTake':
      return {
        ...state,
        shots: state.shots.map((s) =>
          s.id === action.shotId ? { ...s, activeTakeId: action.takeId } : s,
        ),
      };
    case 'toggleFavorite':
      return {
        ...state,
        shots: state.shots.map((s) =>
          s.id === action.shotId
            ? {
                ...s,
                takes: s.takes.map((t) =>
                  t.id === action.takeId ? { ...t, favorite: !t.favorite } : t,
                ),
              }
            : s,
        ),
      };
    case 'setSettings':
      return { ...state, settings: { ...state.settings, ...action.patch } };
    default:
      return state;
  }
}

interface StoreValue {
  state: StoreState;
  hydrated: boolean;
  createProject: (input: {
    title: string;
    logline: string;
    genre: string;
    styleId: string;
    aspect: Project['aspect'];
    coverSeed: string;
    adaptation?: AdaptationMeta | null;
  }) => Project;
  addShot: (shot: Shot) => void;
  updateShot: (shotId: string, patch: Partial<Shot>) => void;
  deleteShot: (shotId: string) => void;
  deleteProject: (projectId: string) => void;
  appendTake: (shotId: string) => void;
  setActiveTake: (shotId: string, takeId: string) => void;
  toggleFavorite: (shotId: string, takeId: string) => void;
  setSettings: (patch: Partial<Settings>) => void;
  resetStudio: () => void;
  refresh: () => Promise<void>;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => seedState());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let alive = true;
    loadState().then((loaded) => {
      if (!alive) return;
      dispatch({ type: 'hydrate', state: loaded ?? seedState() });
      setHydrated(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (hydrated) saveState(state);
  }, [state, hydrated]);

  const createProject = useCallback<StoreValue['createProject']>((input) => {
    const project: Project = {
      ...input,
      id: makeId('proj'),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    dispatch({ type: 'addProject', project });
    return project;
  }, []);

  const addShot = useCallback((shot: Shot) => dispatch({ type: 'addShot', shot }), []);
  const updateShot = useCallback(
    (shotId: string, patch: Partial<Shot>) => dispatch({ type: 'updateShot', shotId, patch }),
    [],
  );
  const deleteShot = useCallback((shotId: string) => dispatch({ type: 'deleteShot', shotId }), []);
  const deleteProject = useCallback(
    (projectId: string) => dispatch({ type: 'deleteProject', projectId }),
    [],
  );
  const appendTake = useCallback((shotId: string) => dispatch({ type: 'appendTake', shotId }), []);
  const setActiveTake = useCallback(
    (shotId: string, takeId: string) => dispatch({ type: 'setActiveTake', shotId, takeId }),
    [],
  );
  const toggleFavorite = useCallback(
    (shotId: string, takeId: string) => dispatch({ type: 'toggleFavorite', shotId, takeId }),
    [],
  );
  const setSettings = useCallback(
    (patch: Partial<Settings>) => dispatch({ type: 'setSettings', patch }),
    [],
  );
  const resetStudio = useCallback(() => dispatch({ type: 'reset', state: seedState() }), []);

  const refresh = useCallback(async () => {
    const loaded = await loadState();
    dispatch({ type: 'hydrate', state: loaded ?? seedState() });
  }, []);

  const value = useMemo<StoreValue>(
    () => ({
      state,
      hydrated,
      createProject,
      addShot,
      updateShot,
      deleteShot,
      deleteProject,
      appendTake,
      setActiveTake,
      toggleFavorite,
      setSettings,
      resetStudio,
      refresh,
    }),
    [
      state,
      hydrated,
      createProject,
      addShot,
      updateShot,
      deleteShot,
      deleteProject,
      appendTake,
      setActiveTake,
      toggleFavorite,
      setSettings,
      resetStudio,
      refresh,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export function shotsForProject(state: StoreState, projectId: string) {
  return state.shots
    .filter((s) => s.projectId === projectId)
    .sort((a, b) => a.sceneNumber - b.sceneNumber);
}

export function activeTakeOf(shot: Shot) {
  return shot.takes.find((t) => t.id === shot.activeTakeId) ?? shot.takes[0];
}
