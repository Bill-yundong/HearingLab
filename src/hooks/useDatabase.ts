'use client';

import { useState, useEffect, useCallback } from 'react';
import { HearingPreset, SceneType, NoiseReductionParams, FrequencyBand } from '@/types';
import { database } from '@/lib/database';

interface UseDatabaseReturn {
  isInitialized: boolean;
  presets: HearingPreset[];
  loading: boolean;
  error: string | null;
  loadPresets: () => Promise<void>;
  getPresetById: (id: string) => HearingPreset | undefined;
  savePreset: (preset: HearingPreset) => Promise<string>;
  createPreset: (
    name: string,
    description: string,
    sceneType: SceneType,
    frequencyBands: FrequencyBand[],
    noiseReduction: NoiseReductionParams
  ) => Promise<string>;
  deletePreset: (id: string) => Promise<void>;
  setAsDefault: (id: string) => Promise<void>;
  getDefaultPreset: () => Promise<HearingPreset | undefined>;
}

export function useDatabase(): UseDatabaseReturn {
  const [isInitialized, setIsInitialized] = useState(false);
  const [presets, setPresets] = useState<HearingPreset[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        setLoading(true);
        const success = await database.initialize();
        setIsInitialized(success);
        if (success) {
          const loadedPresets = await database.getAllPresets();
          setPresets(loadedPresets);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Database initialization failed');
      } finally {
        setLoading(false);
      }
    };

    init();

    return () => {
      database.close();
    };
  }, []);

  const loadPresets = useCallback(async () => {
    try {
      setLoading(true);
      const loadedPresets = await database.getAllPresets();
      setPresets(loadedPresets);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load presets');
    } finally {
      setLoading(false);
    }
  }, []);

  const getPresetById = useCallback((id: string): HearingPreset | undefined => {
    return presets.find(p => p.id === id);
  }, [presets]);

  const savePreset = useCallback(async (preset: HearingPreset): Promise<string> => {
    try {
      const id = await database.savePreset(preset);
      await loadPresets();
      return id;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save preset');
      throw err;
    }
  }, [loadPresets]);

  const createPreset = useCallback(async (
    name: string,
    description: string,
    sceneType: SceneType,
    frequencyBands: FrequencyBand[],
    noiseReduction: NoiseReductionParams
  ): Promise<string> => {
    try {
      const id = await database.createPreset(
        name,
        description,
        sceneType,
        frequencyBands,
        noiseReduction
      );
      await loadPresets();
      return id;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create preset');
      throw err;
    }
  }, [loadPresets]);

  const deletePreset = useCallback(async (id: string): Promise<void> => {
    try {
      await database.deletePreset(id);
      await loadPresets();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete preset');
      throw err;
    }
  }, [loadPresets]);

  const setAsDefault = useCallback(async (id: string): Promise<void> => {
    try {
      await database.setAsDefault(id);
      await loadPresets();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set default preset');
      throw err;
    }
  }, [loadPresets]);

  const getDefaultPreset = useCallback(async (): Promise<HearingPreset | undefined> => {
    return database.getDefaultPreset();
  }, []);

  return {
    isInitialized,
    presets,
    loading,
    error,
    loadPresets,
    getPresetById,
    savePreset,
    createPreset,
    deletePreset,
    setAsDefault,
    getDefaultPreset,
  };
}
