'use client';

import { useRef, useEffect, useState } from 'react';
import { FrequencyBand } from '@/types';
import { AUDIO_CONFIG } from '@/constants';
import { RefreshCw } from 'lucide-react';

interface FrequencyEqualizerProps {
  bands: FrequencyBand[];
  onBandChange: (bandId: number, gain: number) => void;
  onReset: () => void;
  disabled?: boolean;
  realTimeData?: Uint8Array;
  sampleRate?: number;
}

const SLIDER_HEIGHT = 200;
const BAND_LABELS = ['125Hz', '250Hz', '500Hz', '1kHz', '2kHz', '4kHz', '8kHz', '16kHz'];

export function FrequencyEqualizer({
  bands,
  onBandChange,
  onReset,
  disabled = false,
  realTimeData,
  sampleRate = AUDIO_CONFIG.SAMPLE_RATE,
}: FrequencyEqualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoveredBand, setHoveredBand] = useState<number | null>(null);

  useEffect(() => {
    if (!canvasRef.current || !realTimeData) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, rect.width, rect.height);

    const binCount = realTimeData.length;
    const barWidth = rect.width / binCount;
    const nyquist = sampleRate / 2;

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
    ctx.lineWidth = 1;

    for (let i = 0; i < binCount; i++) {
      const value = realTimeData[i];
      const normalizedValue = value / 255;
      const barHeight = normalizedValue * rect.height;
      const x = i * barWidth;
      const y = rect.height - barHeight;

      const hue = 200 + normalizedValue * 40;
      const alpha = 0.3 + normalizedValue * 0.5;
      ctx.fillStyle = `hsla(${hue}, 80%, 50%, ${alpha})`;
      ctx.fillRect(x, y, barWidth, barHeight);

      if (i > 0) {
        const prevX = (i - 1) * barWidth;
        const prevValue = realTimeData[i - 1];
        const prevNormalized = prevValue / 255;
        const prevY = rect.height - prevNormalized * rect.height;

        ctx.beginPath();
        ctx.moveTo(prevX + barWidth / 2, prevY);
        ctx.lineTo(x + barWidth / 2, y);
        ctx.stroke();
      }
    }

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();

    for (let i = 0; i < binCount; i++) {
      const value = realTimeData[i];
      const normalizedValue = value / 255;
      const x = i * barWidth + barWidth / 2;
      const y = rect.height - normalizedValue * rect.height;

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

  }, [realTimeData, sampleRate]);

  const formatFrequencyLabel = (freq: number): string => {
    if (freq >= 1000) {
      return `${freq / 1000}k`;
    }
    return `${freq}Hz`;
  };

  const getGainPosition = (gain: number): number => {
    const gainRange = AUDIO_CONFIG.GAIN_MAX - AUDIO_CONFIG.GAIN_MIN;
    return ((gain - AUDIO_CONFIG.GAIN_MIN) / gainRange) * SLIDER_HEIGHT;
  };

  const getGainFromPosition = (position: number): number => {
    const gainRange = AUDIO_CONFIG.GAIN_MAX - AUDIO_CONFIG.GAIN_MIN;
    return (position / SLIDER_HEIGHT) * gainRange + AUDIO_CONFIG.GAIN_MIN;
  };

  return (
    <div className="bg-hearing-card rounded-xl p-6 border border-slate-700">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-white">频率均衡器</h3>
        <button
          onClick={onReset}
          disabled={disabled}
          className="flex items-center gap-2 px-3 py-1.5 text-sm text-slate-300 hover:text-white bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw className="w-4 h-4" />
          重置
        </button>
      </div>

      {realTimeData && (
        <div className="mb-6">
          <div className="text-xs text-slate-400 mb-2">实时频谱分析</div>
          <div className="relative h-32 bg-hearing-bg rounded-lg overflow-hidden">
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full"
            />
            <div className="absolute bottom-0 left-0 right-0 flex justify-between px-2 text-[10px] text-slate-500">
              <span>20Hz</span>
              <span>1kHz</span>
              <span>10kHz</span>
              <span>22kHz</span>
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-between items-end gap-2">
        {bands.map((band, index) => (
          <div
            key={band.id}
            className="flex flex-col items-center gap-2 flex-1"
            onMouseEnter={() => setHoveredBand(band.id)}
            onMouseLeave={() => setHoveredBand(null)}
          >
            <div className="relative h-[240px] w-12 flex flex-col items-center">
              <div className="absolute -top-4 text-xs text-primary-400 font-mono">
                {band.gain > 0 ? '+' : ''}{band.gain.toFixed(1)} dB
              </div>

              <div
                className="absolute w-10 bg-slate-800 rounded-full"
                style={{
                  top: 0,
                  height: `${SLIDER_HEIGHT}px`,
                }}
              />

              <div
                className="absolute w-10 rounded-full transition-all duration-150"
                style={{
                  top: `${SLIDER_HEIGHT - getGainPosition(band.gain)}px`,
                  height: `${getGainPosition(band.gain)}px`,
                  background: band.gain >= 0
                    ? 'linear-gradient(to top, rgba(16, 185, 129, 0.3), rgba(16, 185, 129, 0.8))'
                    : 'linear-gradient(to top, rgba(239, 68, 68, 0.8), rgba(239, 68, 68, 0.3))',
                }}
              />

              <div
                className="absolute w-12 h-1 bg-slate-500"
                style={{ top: `${SLIDER_HEIGHT / 2}px` }}
              />

              <div
                className="absolute w-12 h-0.5 bg-slate-600"
                style={{ top: '0px' }}
              />
              <div
                className="absolute w-12 h-0.5 bg-slate-600"
                style={{ top: `${SLIDER_HEIGHT}px` }}
              />

              <input
                type="range"
                min={AUDIO_CONFIG.GAIN_MIN}
                max={AUDIO_CONFIG.GAIN_MAX}
                step={AUDIO_CONFIG.GAIN_STEP}
                value={band.gain}
                onChange={(e) => {
                  const newGain = parseFloat(e.target.value);
                  onBandChange(band.id, newGain);
                }}
                disabled={disabled}
                className="absolute w-[240px] h-10 cursor-pointer opacity-0"
                style={{
                  top: '0px',
                  left: '50%',
                  transform: 'translateX(-50%) rotate(-90deg)',
                }}
              />
            </div>

            <div className="text-xs text-slate-400 font-mono">
              {BAND_LABELS[index] || formatFrequencyLabel(band.centerFrequency)}
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-between mt-4 text-xs text-slate-500">
        <span>{AUDIO_CONFIG.GAIN_MIN} dB</span>
        <span>0 dB</span>
        <span>+{AUDIO_CONFIG.GAIN_MAX} dB</span>
      </div>
    </div>
  );
}
