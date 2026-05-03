export interface FrequencyBand {
  id: number;
  centerFrequency: number;
  minFrequency: number;
  maxFrequency: number;
  gain: number;
  q: number;
}

export interface AudioAnalysisData {
  timestamp: number;
  frequencyData: Uint8Array;
  timeDomainData: Uint8Array;
  spl: number;
}

export interface NoiseReductionParams {
  noiseThreshold: number;
  attenuation: number;
  attackTime: number;
  releaseTime: number;
  smoothingFactor: number;
}

export interface HearingPreset {
  id: string;
  name: string;
  description: string;
  sceneType: SceneType;
  frequencyBands: FrequencyBand[];
  noiseReduction: NoiseReductionParams;
  createdAt: number;
  updatedAt: number;
  isDefault: boolean;
}

export type SceneType = 'quiet' | 'restaurant' | 'outdoor' | 'car' | 'meeting' | 'music' | 'custom';

export interface SceneInfo {
  type: SceneType;
  name: string;
  description: string;
  icon: string;
}

export interface SpectrogramConfig {
  fftSize: number;
  minDb: number;
  maxDb: number;
  colormap: 'viridis' | 'plasma' | 'inferno' | 'magma' | 'cividis';
  timeWindow: number;
  scrollSpeed: number;
}

export interface AudioEngineState {
  isInitialized: boolean;
  isRunning: boolean;
  isPaused: boolean;
  hasMicrophonePermission: boolean;
  sampleRate: number;
  latency: number;
}

export interface WebWorkerMessage {
  type: 'process_noise' | 'get_analysis' | 'update_params' | 'cleanup';
  payload?: any;
  id: string;
}

export interface WebWorkerResponse {
  type: 'analysis_complete' | 'params_updated' | 'error' | 'ready';
  payload?: any;
  id: string;
  timestamp: number;
}
