import { openDB, IDBPDatabase } from 'idb';
import { HearingPreset, AudioAnalysisData, SceneType, FrequencyBand } from '@/types';
import {
  DEFAULT_FREQUENCY_BANDS,
  DEFAULT_NOISE_REDUCTION_PARAMS,
  DATABASE_CONFIG,
  SCENE_INFO,
} from '@/constants';

interface AnalysisHistoryEntry {
  id: string;
  presetId: string;
  timestamp: number;
  sceneType: SceneType;
  averageSPL: number;
  durationMs: number;
  notes?: string;
}

interface UserSettings {
  id: string;
  defaultPresetId?: string;
  theme: 'light' | 'dark' | 'system';
  language: 'zh' | 'en';
  autoSaveInterval: number;
  sampleRate: number;
  fftSize: number;
}

const DB_NAME = DATABASE_CONFIG.NAME;
const DB_VERSION = DATABASE_CONFIG.VERSION;

export class HearingLabDatabase {
  private db: IDBPDatabase<any> | null = null;
  private isInitialized = false;

  async initialize(): Promise<boolean> {
    try {
      if (typeof indexedDB === 'undefined') {
        console.warn('IndexedDB is not supported in this environment');
        return false;
      }

      this.db = await openDB(DB_NAME, DB_VERSION, {
        upgrade(db, oldVersion, newVersion, transaction) {
          if (oldVersion < 1) {
            const presetsStore = db.createObjectStore('presets', { keyPath: 'id' });
            presetsStore.createIndex('by-scene', 'sceneType');
            presetsStore.createIndex('by-updated', 'updatedAt');
            presetsStore.createIndex('by-default', 'isDefault');

            const historyStore = db.createObjectStore('analysisHistory', { keyPath: 'id' });
            historyStore.createIndex('by-timestamp', 'timestamp');
            historyStore.createIndex('by-preset', 'presetId');

            db.createObjectStore('userSettings', { keyPath: 'id' });
          }
        },
      });

      this.isInitialized = true;
      await this.ensureDefaultPresets();
      await this.ensureDefaultSettings();

      return true;
    } catch (error) {
      console.error('Failed to initialize database:', error);
      return false;
    }
  }

  private async ensureDefaultPresets(): Promise<void> {
    if (!this.db) return;

    const existingPresets = await this.db.getAll('presets');

    if (existingPresets.length === 0) {
      const defaultPresets: HearingPreset[] = [
        {
          id: 'preset-quiet',
          name: '安静环境',
          description: '适合室内安静环境，如家庭、办公室',
          sceneType: 'quiet',
          frequencyBands: DEFAULT_FREQUENCY_BANDS.map(b => ({ ...b })),
          noiseReduction: { ...DEFAULT_NOISE_REDUCTION_PARAMS, noiseThreshold: 0.5 },
          createdAt: Date.now(),
          updatedAt: Date.now(),
          isDefault: true,
        },
        {
          id: 'preset-restaurant',
          name: '餐厅模式',
          description: '适合嘈杂的餐厅和社交环境，增强语音频率',
          sceneType: 'restaurant',
          frequencyBands: DEFAULT_FREQUENCY_BANDS.map((b, i) => ({
            ...b,
            gain: i >= 2 && i <= 5 ? 6 : (i === 1 || i === 6 ? 3 : 0),
          })),
          noiseReduction: { ...DEFAULT_NOISE_REDUCTION_PARAMS, noiseThreshold: 0.2, attenuation: 0.8 },
          createdAt: Date.now(),
          updatedAt: Date.now(),
          isDefault: false,
        },
        {
          id: 'preset-outdoor',
          name: '户外模式',
          description: '适合户外环境，降低风噪和环境音',
          sceneType: 'outdoor',
          frequencyBands: DEFAULT_FREQUENCY_BANDS.map((b, i) => ({
            ...b,
            gain: i === 0 ? -5 : (i >= 2 && i <= 5 ? 8 : (i === 7 ? -3 : 2)),
          })),
          noiseReduction: { ...DEFAULT_NOISE_REDUCTION_PARAMS, noiseThreshold: 0.3, attenuation: 0.75 },
          createdAt: Date.now(),
          updatedAt: Date.now(),
          isDefault: false,
        },
        {
          id: 'preset-car',
          name: '车内模式',
          description: '适合汽车、地铁等交通环境，降低低频噪音',
          sceneType: 'car',
          frequencyBands: DEFAULT_FREQUENCY_BANDS.map((b, i) => ({
            ...b,
            gain: i === 0 ? -8 : (i === 1 ? -4 : (i >= 2 && i <= 5 ? 10 : 3)),
          })),
          noiseReduction: { ...DEFAULT_NOISE_REDUCTION_PARAMS, noiseThreshold: 0.25, attenuation: 0.85 },
          createdAt: Date.now(),
          updatedAt: Date.now(),
          isDefault: false,
        },
        {
          id: 'preset-meeting',
          name: '会议模式',
          description: '适合会议、演讲等需要清晰语音的环境',
          sceneType: 'meeting',
          frequencyBands: DEFAULT_FREQUENCY_BANDS.map((b, i) => ({
            ...b,
            gain: i >= 2 && i <= 6 ? 10 : (i === 1 || i === 7 ? 4 : 0),
          })),
          noiseReduction: { ...DEFAULT_NOISE_REDUCTION_PARAMS, noiseThreshold: 0.4, attenuation: 0.6 },
          createdAt: Date.now(),
          updatedAt: Date.now(),
          isDefault: false,
        },
        {
          id: 'preset-music',
          name: '音乐模式',
          description: '适合欣赏音乐，平衡全频段响应',
          sceneType: 'music',
          frequencyBands: DEFAULT_FREQUENCY_BANDS.map((b, i) => ({
            ...b,
            gain: i === 0 ? 2 : (i === 7 ? 3 : 1),
          })),
          noiseReduction: { ...DEFAULT_NOISE_REDUCTION_PARAMS, noiseThreshold: 0.6, attenuation: 0.3 },
          createdAt: Date.now(),
          updatedAt: Date.now(),
          isDefault: false,
        },
      ];

      const tx = this.db.transaction('presets', 'readwrite');
      for (const preset of defaultPresets) {
        await tx.store.put(preset);
      }
      await tx.done;
    }
  }

  private async ensureDefaultSettings(): Promise<void> {
    if (!this.db) return;

    const settings = await this.db.get('userSettings', 'main');

    if (!settings) {
      const defaultSettings: UserSettings = {
        id: 'main',
        theme: 'dark',
        language: 'zh',
        autoSaveInterval: 30000,
        sampleRate: 44100,
        fftSize: 2048,
      };

      await this.db.put('userSettings', defaultSettings);
    }
  }

  async getAllPresets(): Promise<HearingPreset[]> {
    if (!this.db) return [];
    return this.db.getAll('presets');
  }

  async getPresetById(id: string): Promise<HearingPreset | undefined> {
    if (!this.db) return undefined;
    return this.db.get('presets', id);
  }

  async getPresetsByScene(sceneType: SceneType): Promise<HearingPreset[]> {
    if (!this.db) return [];
    return this.db.getAllFromIndex('presets', 'by-scene', sceneType);
  }

  async getDefaultPreset(): Promise<HearingPreset | undefined> {
    if (!this.db) return undefined;
    const presets = await this.db.getAllFromIndex('presets', 'by-default', true);
    return presets[0];
  }

  async savePreset(preset: HearingPreset): Promise<string> {
    if (!this.db) throw new Error('Database not initialized');

    const existingPreset = preset.id ? await this.getPresetById(preset.id) : undefined;

    const presetToSave: HearingPreset = {
      ...preset,
      id: existingPreset?.id || `preset-${Date.now()}`,
      createdAt: existingPreset?.createdAt || Date.now(),
      updatedAt: Date.now(),
    };

    await this.db.put('presets', presetToSave);
    return presetToSave.id;
  }

  async createPreset(
    name: string,
    description: string,
    sceneType: SceneType,
    frequencyBands: FrequencyBand[],
    noiseReduction: typeof DEFAULT_NOISE_REDUCTION_PARAMS
  ): Promise<string> {
    const newPreset: HearingPreset = {
      id: `preset-${Date.now()}`,
      name,
      description,
      sceneType,
      frequencyBands: frequencyBands.map(b => ({ ...b })),
      noiseReduction: { ...noiseReduction },
      createdAt: Date.now(),
      updatedAt: Date.now(),
      isDefault: false,
    };

    return this.savePreset(newPreset);
  }

  async deletePreset(id: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    await this.db.delete('presets', id);
  }

  async setAsDefault(id: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const preset = await this.getPresetById(id);
    if (!preset) throw new Error('Preset not found');

    const tx = this.db.transaction('presets', 'readwrite');
    const allPresets = await tx.store.getAll();

    for (const p of allPresets) {
      if (p.id === id) {
        p.isDefault = true;
      } else {
        p.isDefault = false;
      }
      await tx.store.put(p);
    }

    await tx.done;
  }

  async getUserSettings(): Promise<UserSettings> {
    if (!this.db) {
      return {
        id: 'main',
        theme: 'dark',
        language: 'zh',
        autoSaveInterval: 30000,
        sampleRate: 44100,
        fftSize: 2048,
      };
    }
    const settings = await this.db.get('userSettings', 'main');
    return settings || {
      id: 'main',
      theme: 'dark',
      language: 'zh',
      autoSaveInterval: 30000,
      sampleRate: 44100,
      fftSize: 2048,
    };
  }

  async updateUserSettings(updates: Partial<UserSettings>): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const currentSettings = await this.getUserSettings();
    const updatedSettings: UserSettings = {
      ...currentSettings,
      ...updates,
    };

    await this.db.put('userSettings', updatedSettings);
  }

  async addAnalysisHistory(entry: Omit<AnalysisHistoryEntry, 'id'>): Promise<string> {
    if (!this.db) throw new Error('Database not initialized');

    const historyEntry: AnalysisHistoryEntry = {
      ...entry,
      id: `history-${Date.now()}`,
    };

    await this.db.put('analysisHistory', historyEntry);
    return historyEntry.id;
  }

  async getAnalysisHistory(limit: number = 50): Promise<AnalysisHistoryEntry[]> {
    if (!this.db) return [];

    const allResults = await this.db.getAll('analysisHistory');
    const sortedResults = allResults
      .sort((a: AnalysisHistoryEntry, b: AnalysisHistoryEntry) => b.timestamp - a.timestamp)
      .slice(0, limit);

    return sortedResults;
  }

  async clearAnalysisHistory(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    await this.db.clear('analysisHistory');
  }

  async exportAllData(): Promise<{
    presets: HearingPreset[];
    settings: UserSettings;
    history: AnalysisHistoryEntry[];
  }> {
    if (!this.db) {
      return { presets: [], settings: {} as UserSettings, history: [] };
    }

    return {
      presets: await this.getAllPresets(),
      settings: await this.getUserSettings(),
      history: await this.getAnalysisHistory(1000),
    };
  }

  async importData(data: {
    presets?: HearingPreset[];
    settings?: UserSettings;
  }): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    if (data.presets && data.presets.length > 0) {
      const tx = this.db.transaction('presets', 'readwrite');
      for (const preset of data.presets) {
        await tx.store.put({
          ...preset,
          updatedAt: Date.now(),
        });
      }
      await tx.done;
    }

    if (data.settings) {
      await this.updateUserSettings(data.settings);
    }
  }

  close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
    this.isInitialized = false;
  }

  getIsInitialized(): boolean {
    return this.isInitialized;
  }
}

export const database = new HearingLabDatabase();
