'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { AudioEngine } from '@/lib/audioEngine';
import { FrequencyBand, AudioAnalysisData, AudioEngineState } from '@/types';
import { DEFAULT_FREQUENCY_BANDS, AUDIO_CONFIG } from '@/constants';

interface UseAudioEngineReturn {
  engineState: AudioEngineState;
  currentBands: FrequencyBand[];
  analysisData: AudioAnalysisData | null;
  isProcessing: boolean;
  start: () => Promise<boolean>;
  stop: () => void;
  pause: () => void;
  resume: () => void;
  updateBand: (bandId: number, gain: number) => void;
  updateAllBands: (bands: FrequencyBand[]) => void;
  setMasterGain: (gain: number) => void;
  resetBands: () => void;
}

export function useAudioEngine(): UseAudioEngineReturn {
  const engineRef = useRef<AudioEngine | null>(null);
  const [engineState, setEngineState] = useState<AudioEngineState>({
    isInitialized: false,
    isRunning: false,
    isPaused: false,
    hasMicrophonePermission: false,
    sampleRate: AUDIO_CONFIG.SAMPLE_RATE,
    latency: 0,
  });

  const [currentBands, setCurrentBands] = useState<FrequencyBand[]>(
    [...DEFAULT_FREQUENCY_BANDS]
  );
  const [analysisData, setAnalysisData] = useState<AudioAnalysisData | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const updateState = useCallback(() => {
    if (engineRef.current) {
      setEngineState(engineRef.current.getState());
    }
  }, []);

  const handleAnalysis = useCallback((data: AudioAnalysisData) => {
    setAnalysisData(data);
  }, []);

  const initEngine = useCallback(() => {
    if (!engineRef.current) {
      engineRef.current = new AudioEngine();
      engineRef.current.setOnAnalysisCallback(handleAnalysis);
    }
    return engineRef.current;
  }, [handleAnalysis]);

  const start = useCallback(async (): Promise<boolean> => {
    const engine = initEngine();
    setIsProcessing(true);

    try {
      const success = await engine.start();
      if (success) {
        setCurrentBands(engine.getCurrentBands());
        updateState();
      }
      return success;
    } finally {
      setIsProcessing(false);
    }
  }, [initEngine, updateState]);

  const stop = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.stop();
      setAnalysisData(null);
      updateState();
    }
  }, [updateState]);

  const pause = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.pause();
      updateState();
    }
  }, [updateState]);

  const resume = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.resume();
      updateState();
    }
  }, [updateState]);

  const updateBand = useCallback((bandId: number, gain: number) => {
    if (engineRef.current) {
      engineRef.current.updateFrequencyBand(bandId, gain);
      setCurrentBands(engineRef.current.getCurrentBands());
    }
  }, []);

  const updateAllBands = useCallback((bands: FrequencyBand[]) => {
    if (engineRef.current) {
      engineRef.current.updateAllBands(bands);
      setCurrentBands(engineRef.current.getCurrentBands());
    }
  }, []);

  const setMasterGain = useCallback((gain: number) => {
    if (engineRef.current) {
      engineRef.current.setMasterGain(gain);
    }
  }, []);

  const resetBands = useCallback(() => {
    const defaultBands = DEFAULT_FREQUENCY_BANDS.map(b => ({ ...b }));
    updateAllBands(defaultBands);
  }, [updateAllBands]);

  useEffect(() => {
    return () => {
      if (engineRef.current) {
        engineRef.current.destroy();
        engineRef.current = null;
      }
    };
  }, []);

  return {
    engineState,
    currentBands,
    analysisData,
    isProcessing,
    start,
    stop,
    pause,
    resume,
    updateBand,
    updateAllBands,
    setMasterGain,
    resetBands,
  };
}
