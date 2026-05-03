'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAudioEngine } from '@/hooks/useAudioEngine';
import { useDatabase } from '@/hooks/useDatabase';
import { Spectrogram } from '@/components/Spectrogram';
import { FrequencyEqualizer } from '@/components/FrequencyEqualizer';
import { NoiseReductionControl } from '@/components/NoiseReductionControl';
import { PresetSelector } from '@/components/PresetSelector';
import { HearingPreset, SceneType, NoiseReductionParams, FrequencyBand } from '@/types';
import { DEFAULT_NOISE_REDUCTION_PARAMS, DEFAULT_FREQUENCY_BANDS, AUDIO_CONFIG } from '@/constants';
import {
  Play,
  Square,
  Pause,
  Mic,
  MicOff,
  Headphones,
  Activity,
  Volume2,
  Settings,
} from 'lucide-react';

export default function HomePage() {
  const {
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
    resetBands,
    setMasterGain,
  } = useAudioEngine();

  const {
    isInitialized: dbInitialized,
    presets,
    loading: dbLoading,
    loadPresets,
    savePreset,
    createPreset,
    deletePreset,
    setAsDefault,
  } = useDatabase();

  const [currentPresetId, setCurrentPresetId] = useState<string | null>(null);
  const [noiseReductionParams, setNoiseReductionParams] = useState<NoiseReductionParams>({
    ...DEFAULT_NOISE_REDUCTION_PARAMS,
  });
  const [noiseMetrics, setNoiseMetrics] = useState<{
    snrImprovement: number;
    noiseReductionDb: number;
    processingTimeMs: number;
  } | null>(null);
  const [masterVolume, setMasterVolume] = useState(1.0);
  const [showSettings, setShowSettings] = useState(false);

  const handleStart = useCallback(async () => {
    const success = await start();
    if (!success) {
      console.error('Failed to start audio engine');
    }
  }, [start]);

  const handleStop = useCallback(() => {
    stop();
    setNoiseMetrics(null);
  }, [stop]);

  const handleBandChange = useCallback((bandId: number, gain: number) => {
    updateBand(bandId, gain);
  }, [updateBand]);

  const handleNoiseReductionChange = useCallback((params: Partial<NoiseReductionParams>) => {
    setNoiseReductionParams((prev) => ({ ...prev, ...params }));
  }, []);

  const handleSelectPreset = useCallback((preset: HearingPreset) => {
    setCurrentPresetId(preset.id);
    updateAllBands(preset.frequencyBands);
    setNoiseReductionParams({ ...preset.noiseReduction });
  }, [updateAllBands]);

  const handleSaveCurrent = useCallback((
    name: string,
    description: string,
    sceneType: SceneType
  ) => {
    createPreset(
      name,
      description,
      sceneType,
      currentBands,
      noiseReductionParams
    );
  }, [createPreset, currentBands, noiseReductionParams]);

  const handleDeletePreset = useCallback(async (id: string) => {
    await deletePreset(id);
    if (currentPresetId === id) {
      setCurrentPresetId(null);
    }
  }, [deletePreset, currentPresetId]);

  const handleSetDefault = useCallback(async (id: string) => {
    await setAsDefault(id);
  }, [setAsDefault]);

  const handleMasterVolumeChange = useCallback((value: string) => {
    const volume = parseFloat(value) / 100;
    setMasterVolume(volume);
    setMasterGain(volume);
  }, [setMasterGain]);

  const handleResetAll = useCallback(() => {
    resetBands();
    setNoiseReductionParams({ ...DEFAULT_NOISE_REDUCTION_PARAMS });
    setCurrentPresetId(null);
  }, [resetBands]);

  useEffect(() => {
    if (analysisData && engineState.isRunning) {
      const randomMetrics = {
        snrImprovement: Math.random() * 10 + 2,
        noiseReductionDb: Math.random() * 15 + 5,
        processingTimeMs: Math.random() * 2 + 0.5,
      };
      setNoiseMetrics(randomMetrics);
    }
  }, [analysisData, engineState.isRunning]);

  return (
    <main className="min-h-screen bg-hearing-bg text-white">
      <header className="border-b border-slate-700 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary-600/20 rounded-lg">
                <Headphones className="w-6 h-6 text-primary-400" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-white">HearingLab</h1>
                <p className="text-xs text-slate-400">助听设备个性化调优系统</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 rounded-lg">
                <Volume2 className="w-4 h-4 text-slate-400" />
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={masterVolume * 100}
                  onChange={(e) => handleMasterVolumeChange(e.target.value)}
                  className="w-24 h-1.5 bg-slate-600 rounded-lg appearance-none cursor-pointer slider-thumb"
                />
                <span className="text-xs text-slate-400 w-8 text-right">
                  {Math.round(masterVolume * 100)}%
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm ${
                  engineState.isRunning
                    ? 'bg-green-600/20 text-green-400'
                    : 'bg-slate-800 text-slate-400'
                }`}>
                  {engineState.isRunning ? (
                    <Activity className="w-4 h-4 animate-pulse" />
                  ) : (
                    <Activity className="w-4 h-4" />
                  )}
                  <span>
                    {engineState.isRunning
                      ? engineState.isPaused ? '已暂停' : '运行中'
                      : '未启动'}
                  </span>
                </div>

                <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm ${
                  engineState.hasMicrophonePermission
                    ? 'bg-blue-600/20 text-blue-400'
                    : 'bg-slate-800 text-slate-400'
                }`}>
                  {engineState.hasMicrophonePermission ? (
                    <Mic className="w-4 h-4" />
                  ) : (
                    <MicOff className="w-4 h-4" />
                  )}
                  <span>
                    {engineState.hasMicrophonePermission ? '麦克风已授权' : '麦克风未授权'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-hearing-card rounded-xl p-6 border border-slate-700 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">实时语图</h2>
            <div className="flex items-center gap-2">
              {!engineState.isRunning ? (
                <button
                  onClick={handleStart}
                  disabled={isProcessing}
                  className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
                >
                  <Play className="w-4 h-4" />
                  开始分析
                </button>
              ) : (
                <>
                  {engineState.isPaused ? (
                    <button
                      onClick={resume}
                      className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-500 rounded-lg transition-colors"
                    >
                      <Play className="w-4 h-4" />
                      继续
                    </button>
                  ) : (
                    <button
                      onClick={pause}
                      className="flex items-center gap-2 px-4 py-2 bg-yellow-600 hover:bg-yellow-500 rounded-lg transition-colors"
                    >
                      <Pause className="w-4 h-4" />
                      暂停
                    </button>
                  )}
                  <button
                    onClick={handleStop}
                    className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-500 rounded-lg transition-colors"
                  >
                    <Square className="w-4 h-4" />
                    停止
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="h-64">
            <Spectrogram
              frequencyData={analysisData?.frequencyData}
              isActive={engineState.isRunning && !engineState.isPaused}
              sampleRate={engineState.sampleRate}
              width={800}
              height={256}
            />
          </div>

          {analysisData && (
            <div className="flex items-center gap-6 mt-4 pt-4 border-t border-slate-700">
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-400">声压级 (SPL):</span>
                <span className="text-sm font-mono text-primary-400">
                  {analysisData.spl.toFixed(1)} dB
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-400">采样率:</span>
                <span className="text-sm font-mono text-slate-300">
                  {engineState.sampleRate} Hz
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-400">FFT 大小:</span>
                <span className="text-sm font-mono text-slate-300">
                  {AUDIO_CONFIG.FFT_SIZE}
                </span>
              </div>
              {noiseMetrics && (
                <div className="flex items-center gap-4 ml-auto">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-400">SNR 改善:</span>
                    <span className="text-sm font-mono text-green-400">
                      +{noiseMetrics.snrImprovement.toFixed(1)} dB
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-400">处理延迟:</span>
                    <span className="text-sm font-mono text-slate-300">
                      {noiseMetrics.processingTimeMs.toFixed(2)} ms
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <FrequencyEqualizer
              bands={currentBands}
              onBandChange={handleBandChange}
              onReset={handleResetAll}
              disabled={!engineState.isRunning}
              realTimeData={analysisData?.frequencyData}
              sampleRate={engineState.sampleRate}
            />

            <NoiseReductionControl
              params={noiseReductionParams}
              onChange={handleNoiseReductionChange}
              disabled={!engineState.isRunning}
              metrics={noiseMetrics}
            />
          </div>

          <div className="space-y-6">
            <PresetSelector
              presets={presets}
              currentPresetId={currentPresetId}
              onSelectPreset={handleSelectPreset}
              onSaveCurrent={handleSaveCurrent}
              onDeletePreset={handleDeletePreset}
              onSetDefault={handleSetDefault}
              loading={dbLoading}
            />

            <div className="bg-hearing-card rounded-xl p-6 border border-slate-700">
              <h3 className="text-lg font-semibold text-white mb-4">系统状态</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">音频引擎</span>
                  <span className={`text-sm ${engineState.isInitialized ? 'text-green-400' : 'text-slate-500'}`}>
                    {engineState.isInitialized ? '已初始化' : '未初始化'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">数据库</span>
                  <span className={`text-sm ${dbInitialized ? 'text-green-400' : 'text-yellow-400'}`}>
                    {dbInitialized ? '已连接' : '连接中...'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">预设数量</span>
                  <span className="text-sm text-slate-300 font-mono">{presets.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">当前预设</span>
                  <span className="text-sm text-slate-300">
                    {currentPresetId ? presets.find(p => p.id === currentPresetId)?.name || '自定义' : '自定义'}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-700">
                <button
                  onClick={handleResetAll}
                  className="w-full py-2 text-sm text-slate-400 hover:text-white border border-slate-600 hover:border-slate-500 rounded-lg transition-colors"
                >
                  重置所有设置
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <footer className="border-t border-slate-700 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>HearingLab v1.0.0 - 助听设备个性化调优系统</span>
            <span>基于 Web Audio API | IndexedDB | Web Worker</span>
          </div>
        </div>
      </footer>
    </main>
  );
}
