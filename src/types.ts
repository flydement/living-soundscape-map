export type RouteName = 'map' | 'mixer' | 'scenes' | 'focus' | 'collect';

export type TrackCategory = 'nature' | 'city' | 'indoor' | 'custom';

export type ThemeMode = 'light' | 'dark' | 'sleep';

export type VisualizerMode = 'wave' | 'spectrum' | 'radial';

export type BinauralMode = 'off' | 'delta' | 'theta' | 'alpha' | 'beta';

export type AcousticPresetId = 'studio' | 'cozy' | 'sleep' | 'hall';

export type BreathPatternId = '4-4-6' | '4-7-8' | 'box';

export interface SoundscapeTrack {
  id: string;
  name: string;
  shortName: string;
  category: TrackCategory;
  location: string;
  timeOfDay: string;
  weather: string;
  story: string;
  mapX: number;
  mapY: number;
  defaultVolume: number;
  defaultPan: number; // -1 (Left) .. 0 (Center) .. 1 (Right)
  isCustom: boolean;
  createdAt?: string;
  mimeType?: string;
}

export interface TrackRuntimeState {
  active: boolean;
  volume: number; // 0..1
  pan: number; // -1..1
}

export interface SceneRecipe {
  id: string;
  name: string;
  desc: string;
  tag: string;
  isCustom?: boolean;
  mix: Record<string, number>;
  pans?: Record<string, number>;
}

export interface TimerState {
  mode: 'focus' | 'sleep';
  totalSeconds: number;
  remainingSeconds: number;
  fadeSeconds: number;
  running: boolean;
  paused: boolean;
  fading: boolean;
}

export interface RouteMatch {
  route: RouteName;
  params: URLSearchParams;
}

export interface VisualizerTelemetry {
  timeDomain: Uint8Array | null;
  frequency: Uint8Array | null;
  db: number;
  rms: number;
}
