'use client';

import { useState } from 'react';
import { NoiseReductionParams } from '@/types';
import { DEFAULT_NOISE_REDUCTION_PARAMS } from '@/constants';
import { Volume2, VolumeX, Zap, Clock, Sliders } from 'lucide-react';

interface NoiseReductionControlProps {
  params: NoiseReductionParams;
  onChange: (params: Partial<NoiseReductionParams>) => void;
  disabled?: boolean;
  metrics?: {
    snrImprovement: number;
    noiseReductionDb: number;
    processingTimeMs: number;
  } | null;
}

export function NoiseReductionControl({
  params,
  onChange,
  disabled = false,
  metrics,
}: NoiseReductionControlProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleThresholdChange = (value: string) => {
    const noiseThreshold = parseFloat(value) / 100;
    onChange({ noiseThreshold });
  };

  const handleAttenuationChange = (value: string) => {
    const attenuation = parseFloat(value) / 100;
    onChange({ attenuation });
  };

  const handleAttackTimeChange = (value: string) => {
    const attackTime = parseFloat(value) / 1000;
    onChange({ attackTime });
  };

  const handleReleaseTimeChange = (value: string) => {
    const releaseTime = parseFloat(value) / 100;
    onChange({ releaseTime });
  };

  const handleSmoothingChange = (value: string) => {
    const smoothingFactor = parseFloat(value) / 100;
    onChange({ smoothingFactor });
  };

  const handleReset = () => {
    onChange(DEFAULT_NOISE_REDUCTION_PARAMS);
  };

  return (
    <div className="bg-hearing-card rounded-xl p-6 border border-slate-700">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary-600/20 rounded-lg">
            <Volume2 className="w-5 h-5 text-primary-400" />
          </div>
          <h3 className="text-lg font-semibold text-white">降噪控制</h3>
        </div>
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex items-center gap-2 px-3 py-1.5 text-sm text-slate-300 hover:text-white bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
        >
          <Sliders className="w-4 h-4" />
          高级设置
        </button>
      </div>

      {metrics && (
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-hearing-bg rounded-lg p-3 text-center">
            <div className="text-xs text-slate-400 mb-1">SNR 改善</div>
            <div className="text-lg font-semibold text-primary-400">
              {metrics.snrImprovement > 0 ? '+' : ''}{metrics.snrImprovement.toFixed(1)} dB
            </div>
          </div>
          <div className="bg-hearing-bg rounded-lg p-3 text-center">
            <div className="text-xs text-slate-400 mb-1">降噪量</div>
            <div className="text-lg font-semibold text-hearing-success">
              {metrics.noiseReductionDb.toFixed(1)} dB
            </div>
          </div>
          <div className="bg-hearing-bg rounded-lg p-3 text-center">
            <div className="text-xs text-slate-400 mb-1">处理延迟</div>
            <div className="text-lg font-semibold text-slate-300">
              {metrics.processingTimeMs.toFixed(2)} ms
            </div>
          </div>
        </div>
      )}

      <div className="space-y-5">
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm text-slate-300 flex items-center gap-2">
              <VolumeX className="w-4 h-4 text-slate-500" />
              噪声阈值
            </label>
            <span className="text-sm font-mono text-primary-400">
              {(params.noiseThreshold * 100).toFixed(0)}%
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={params.noiseThreshold * 100}
            onChange={(e) => handleThresholdChange(e.target.value)}
            disabled={disabled}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed slider-thumb"
          />
          <div className="flex justify-between text-xs text-slate-500 mt-1">
            <span>灵敏</span>
            <span>保守</span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm text-slate-300 flex items-center gap-2">
              <Zap className="w-4 h-4 text-slate-500" />
              降噪强度
            </label>
            <span className="text-sm font-mono text-primary-400">
              {(params.attenuation * 100).toFixed(0)}%
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={params.attenuation * 100}
            onChange={(e) => handleAttenuationChange(e.target.value)}
            disabled={disabled}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed slider-thumb"
          />
          <div className="flex justify-between text-xs text-slate-500 mt-1">
            <span>弱</span>
            <span>强</span>
          </div>
        </div>
      </div>

      {showAdvanced && (
        <div className="mt-6 pt-4 border-t border-slate-700">
          <h4 className="text-sm font-medium text-slate-300 mb-4">高级参数</h4>
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm text-slate-400 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-500" />
                  启动时间
                </label>
                <span className="text-sm font-mono text-slate-400">
                  {(params.attackTime * 1000).toFixed(0)} ms
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="500"
                value={params.attackTime * 1000}
                onChange={(e) => handleAttackTimeChange(e.target.value)}
                disabled={disabled}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed slider-thumb"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm text-slate-400 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-500" />
                  释放时间
                </label>
                <span className="text-sm font-mono text-slate-400">
                  {(params.releaseTime * 100).toFixed(1)} s
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="100"
                value={params.releaseTime * 100}
                onChange={(e) => handleReleaseTimeChange(e.target.value)}
                disabled={disabled}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed slider-thumb"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm text-slate-400">平滑因子</label>
                <span className="text-sm font-mono text-slate-400">
                  {(params.smoothingFactor * 100).toFixed(0)}%
                </span>
              </div>
              <input
                type="range"
                min="50"
                max="99"
                value={params.smoothingFactor * 100}
                onChange={(e) => handleSmoothingChange(e.target.value)}
                disabled={disabled}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed slider-thumb"
              />
            </div>
          </div>

          <button
            onClick={handleReset}
            disabled={disabled}
            className="mt-4 w-full py-2 text-sm text-slate-400 hover:text-white border border-slate-600 hover:border-slate-500 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            重置为默认值
          </button>
        </div>
      )}
    </div>
  );
}
