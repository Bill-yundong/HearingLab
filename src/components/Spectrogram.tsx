'use client';

import { useEffect, useRef, useState } from 'react';
import { createColormapLookup, ColormapType } from '@/lib/colormap';
import { SpectrogramConfig } from '@/types';
import { SPECTROGRAM_CONFIG, AUDIO_CONFIG } from '@/constants';

interface SpectrogramProps {
  frequencyData?: Uint8Array;
  config?: Partial<SpectrogramConfig>;
  sampleRate?: number;
  isActive?: boolean;
  width?: number;
  height?: number;
}

const DEFAULT_CONFIG: SpectrogramConfig = {
  fftSize: 2048,
  minDb: -100,
  maxDb: -10,
  colormap: 'viridis',
  timeWindow: 5,
  scrollSpeed: 1,
};

export function Spectrogram({
  frequencyData,
  config: configOverrides,
  sampleRate = AUDIO_CONFIG.SAMPLE_RATE,
  isActive = true,
  width = 800,
  height = 300,
}: SpectrogramProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenCanvasRef = useRef<OffscreenCanvas | null>(null);
  const lastDataRef = useRef<Uint8Array | null>(null);
  const [config] = useState<SpectrogramConfig>({
    ...DEFAULT_CONFIG,
    ...configOverrides,
  });

  const colormapRef = useRef<Uint8ClampedArray | null>(null);
  const frequencyLabelsRef = useRef<{ freq: number; y: number }[]>([]);

  useEffect(() => {
    colormapRef.current = createColormapLookup(config.colormap);
  }, [config.colormap]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    offscreenCanvasRef.current = new OffscreenCanvas(width * dpr, height * dpr);

    const frequencyLabels = generateFrequencyLabels(height, sampleRate, config.fftSize);
    frequencyLabelsRef.current = frequencyLabels;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, width, height);
    }
  }, [width, height, sampleRate, config.fftSize]);

  useEffect(() => {
    if (!isActive || !frequencyData) {
      return;
    }

    const canvas = canvasRef.current;
    const offscreen = offscreenCanvasRef.current;
    const colormap = colormapRef.current;

    if (!canvas || !offscreen || !colormap) return;

    const dpr = window.devicePixelRatio || 1;
    const ctx = canvas.getContext('2d');
    const offCtx = offscreen.getContext('2d');

    if (!ctx || !offCtx) return;

    const data = new Uint8Array(frequencyData);
    const lastData = lastDataRef.current;

    if (lastData) {
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.max(data[i], lastData[i]);
      }
    }
    lastDataRef.current = new Uint8Array(frequencyData);

    const scrollAmount = Math.max(1, Math.floor(config.scrollSpeed * 2));
    offCtx.drawImage(
      offscreen,
      scrollAmount * dpr,
      0,
      offscreen.width - scrollAmount * dpr,
      offscreen.height,
      0,
      0,
      offscreen.width - scrollAmount * dpr,
      offscreen.height
    );

    offCtx.fillStyle = '#0f172a';
    offCtx.fillRect(
      offscreen.width - scrollAmount * dpr,
      0,
      scrollAmount * dpr,
      offscreen.height
    );

    const binCount = data.length;
    const dbRange = config.maxDb - config.minDb;

    for (let i = 0; i < binCount; i++) {
      const value = data[i];
      const normalizedValue = Math.max(0, Math.min(1, value / 255));
      const colorIndex = Math.floor(normalizedValue * 255);

      const y = ((binCount - 1 - i) / (binCount - 1)) * height;
      const barHeight = height / binCount;

      const r = colormap[colorIndex * 4];
      const g = colormap[colorIndex * 4 + 1];
      const b = colormap[colorIndex * 4 + 2];

      offCtx.fillStyle = `rgba(${r}, ${g}, ${b}, ${normalizedValue > 0 ? 1 : 0.3})`;
      offCtx.fillRect(
        offscreen.width - scrollAmount * dpr,
        y * dpr,
        scrollAmount * dpr,
        barHeight * dpr + 1
      );
    }

    ctx.drawImage(offscreen, 0, 0, width, height);
    drawGridLines(ctx, width, height);
    drawFrequencyLabels(ctx, width, height, sampleRate, config.fftSize);

  }, [frequencyData, isActive, config, width, height, sampleRate]);

  function generateFrequencyLabels(
    canvasHeight: number,
    sampleRate: number,
    fftSize: number
  ): { freq: number; y: number }[] {
    const nyquist = sampleRate / 2;
    const labels: { freq: number; y: number }[] = [];
    const targetLabels = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];

    targetLabels.forEach((freq) => {
      if (freq <= nyquist) {
        const normalizedY = 1 - freq / nyquist;
        const y = normalizedY * canvasHeight;
        labels.push({ freq, y });
      }
    });

    return labels;
  }

  function drawGridLines(ctx: CanvasRenderingContext2D, width: number, height: number) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
    ctx.lineWidth = 1;

    frequencyLabelsRef.current.forEach(({ y }) => {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    });
  }

  function drawFrequencyLabels(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    sampleRate: number,
    fftSize: number
  ) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'right';

    frequencyLabelsRef.current.forEach(({ freq, y }) => {
      const label = freq >= 1000 ? `${(freq / 1000).toFixed(1)}k` : `${freq}`;
      ctx.fillText(label, width - 5, y + 3);
    });
  }

  return (
    <div className="relative bg-hearing-bg rounded-lg overflow-hidden border border-hearing-card">
      <canvas
        ref={canvasRef}
        className="block"
        style={{ width: '100%', height: '100%' }}
      />
      {!isActive && (
        <div className="absolute inset-0 flex items-center justify-center bg-hearing-bg bg-opacity-80">
          <span className="text-slate-400 text-sm">点击开始按钮启动频谱分析</span>
        </div>
      )}
      <div className="absolute top-2 left-2 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <span>频率轴</span>
          <span className="text-xs text-slate-500">
            (20Hz - {Math.round(sampleRate / 2 / 1000)}kHz)
          </span>
        </div>
      </div>
      <div className="absolute bottom-2 left-2 text-xs text-slate-400 flex items-center gap-2">
        <span>时间轴</span>
        <div className="w-32 h-2 bg-gradient-to-r from-transparent to-slate-600 rounded" />
      </div>
      <div className="absolute top-2 right-2 flex items-center gap-2">
        <div className="flex items-center gap-1 text-xs text-slate-400">
          <div
            className="w-3 h-3 rounded"
            style={{ background: 'linear-gradient(to top, #000044, #00ffcc)' }}
          />
          <span>低</span>
          <div
            className="w-3 h-3 rounded"
            style={{ background: 'linear-gradient(to top, #00ffcc, #ffffcc)' }}
          />
          <span>高</span>
        </div>
      </div>
    </div>
  );
}
