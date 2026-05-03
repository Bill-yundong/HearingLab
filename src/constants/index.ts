import { SceneType, SceneInfo, FrequencyBand, NoiseReductionParams } from '@/types';

export const DEFAULT_FREQUENCY_BANDS: FrequencyBand[] = [
  { id: 0, centerFrequency: 125, minFrequency: 80, maxFrequency: 180, gain: 0, q: 1.4 },
  { id: 1, centerFrequency: 250, minFrequency: 180, maxFrequency: 355, gain: 0, q: 1.4 },
  { id: 2, centerFrequency: 500, minFrequency: 355, maxFrequency: 710, gain: 0, q: 1.4 },
  { id: 3, centerFrequency: 1000, minFrequency: 710, maxFrequency: 1420, gain: 0, q: 1.4 },
  { id: 4, centerFrequency: 2000, minFrequency: 1420, maxFrequency: 2840, gain: 0, q: 1.4 },
  { id: 5, centerFrequency: 4000, minFrequency: 2840, maxFrequency: 5680, gain: 0, q: 1.4 },
  { id: 6, centerFrequency: 8000, minFrequency: 5680, maxFrequency: 11360, gain: 0, q: 1.4 },
  { id: 7, centerFrequency: 16000, minFrequency: 11360, maxFrequency: 20000, gain: 0, q: 1.4 },
];

export const SCENE_INFO: Record<SceneType, SceneInfo> = {
  quiet: {
    type: 'quiet',
    name: '安静环境',
    description: '适合室内安静环境，如家庭、办公室',
    icon: 'Home',
  },
  restaurant: {
    type: 'restaurant',
    name: '餐厅',
    description: '适合嘈杂的餐厅和社交环境',
    icon: 'Utensils',
  },
  outdoor: {
    type: 'outdoor',
    name: '户外',
    description: '适合户外环境，如公园、街道',
    icon: 'TreePine',
  },
  car: {
    type: 'car',
    name: '车内',
    description: '适合汽车、地铁等交通环境',
    icon: 'Car',
  },
  meeting: {
    type: 'meeting',
    name: '会议',
    description: '适合会议、演讲等需要清晰语音的环境',
    icon: 'Users',
  },
  music: {
    type: 'music',
    name: '音乐',
    description: '适合欣赏音乐、演唱会等场景',
    icon: 'Music',
  },
  custom: {
    type: 'custom',
    name: '自定义',
    description: '用户自定义的听力预设',
    icon: 'Settings',
  },
};

export const DEFAULT_NOISE_REDUCTION_PARAMS: NoiseReductionParams = {
  noiseThreshold: 0.3,
  attenuation: 0.7,
  attackTime: 0.01,
  releaseTime: 0.1,
  smoothingFactor: 0.9,
};

export const AUDIO_CONFIG = {
  FFT_SIZE: 2048,
  SAMPLE_RATE: 44100,
  BUFFER_SIZE: 4096,
  ANALYSIS_INTERVAL: 16,
  MIN_DB: -100,
  MAX_DB: -10,
  GAIN_MIN: -20,
  GAIN_MAX: 20,
  GAIN_STEP: 0.5,
};

export const SPECTROGRAM_CONFIG = {
  fftSize: 2048,
  minDb: -100,
  maxDb: -10,
  colormap: 'viridis' as const,
  timeWindow: 5,
  scrollSpeed: 1,
};

export const DATABASE_CONFIG = {
  NAME: 'HearingLabDB',
  VERSION: 1,
  STORES: {
    PRESETS: 'presets',
    ANALYSIS_HISTORY: 'analysisHistory',
    USER_SETTINGS: 'userSettings',
  },
};
