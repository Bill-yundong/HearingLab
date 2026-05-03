import { NoiseReductionParams, WebWorkerMessage, WebWorkerResponse } from '@/types';
import { DEFAULT_NOISE_REDUCTION_PARAMS } from '@/constants';

const ctx: Worker = self as any;

let noiseFloor: Float32Array | null = null;
let smoothedNoiseFloor: Float32Array | null = null;
let params: NoiseReductionParams = { ...DEFAULT_NOISE_REDUCTION_PARAMS };
let isInitialized = false;
let frameCount = 0;
const ESTIMATION_FRAMES = 100;

function initializeNoiseFloor(frequencyBinCount: number) {
  noiseFloor = new Float32Array(frequencyBinCount).fill(-100);
  smoothedNoiseFloor = new Float32Array(frequencyBinCount).fill(-100);
  isInitialized = true;
  frameCount = 0;
}

function estimateNoiseFloor(frequencyData: Uint8Array, sampleRate: number) {
  if (!noiseFloor || !smoothedNoiseFloor) return;

  const binCount = frequencyData.length;
  const nyquist = sampleRate / 2;

  for (let i = 0; i < binCount; i++) {
    const freq = (i / binCount) * nyquist;
    const value = frequencyData[i];
    const dbValue = -100 + (value / 255) * 90;

    if (frameCount < ESTIMATION_FRAMES) {
      if (frameCount === 0) {
        noiseFloor[i] = dbValue;
      } else {
        noiseFloor[i] = Math.min(noiseFloor[i], dbValue);
      }
    } else {
      const smoothingFactor = params.smoothingFactor;
      noiseFloor[i] = smoothingFactor * noiseFloor[i] + (1 - smoothingFactor) * dbValue;
    }

    smoothedNoiseFloor[i] = 0.9 * smoothedNoiseFloor[i] + 0.1 * noiseFloor[i];
  }

  frameCount++;
}

function applySpectralSubtraction(
  frequencyData: Uint8Array,
  sampleRate: number
): {
  processedData: Uint8Array;
  noiseEstimate: Float32Array;
  gainFactors: Float32Array;
} {
  const binCount = frequencyData.length;
  const processedData = new Uint8Array(binCount);
  const noiseEstimate = new Float32Array(binCount);
  const gainFactors = new Float32Array(binCount);

  if (!noiseFloor || !smoothedNoiseFloor) {
    return { processedData: frequencyData, noiseEstimate, gainFactors };
  }

  const nyquist = sampleRate / 2;
  const noiseThresholdDb = params.noiseThreshold * 90 - 100;
  const attenuation = params.attenuation;

  for (let i = 0; i < binCount; i++) {
    const freq = (i / binCount) * nyquist;
    const value = frequencyData[i];
    const dbValue = -100 + (value / 255) * 90;

    noiseEstimate[i] = smoothedNoiseFloor[i];

    const snr = dbValue - smoothedNoiseFloor[i];
    const isNoise = snr < noiseThresholdDb - (-100);

    let gainFactor = 1.0;

    if (isNoise) {
      gainFactor = Math.max(0.1, 1.0 - attenuation);
    } else {
      const snrNormalized = Math.max(0, snr / 30);
      gainFactor = 0.1 + (1.0 - 0.1) * Math.min(1, snrNormalized);
    }

    gainFactors[i] = gainFactor;

    const processedDbValue = dbValue * gainFactor;
    const normalizedValue = Math.max(0, Math.min(1, (processedDbValue + 100) / 90));
    processedData[i] = Math.round(normalizedValue * 255);
  }

  return { processedData, noiseEstimate, gainFactors };
}

function calculateMetrics(
  originalData: Uint8Array, processedData: Uint8Array): {
  snrImprovement: number;
  noiseReductionDb: number;
  processingTimeMs: number;
} {
  const startTime = performance.now();

  let originalPower = 0;
  let processedPower = 0;
  let noisePowerOriginal = 0;
  let noisePowerProcessed = 0;

  for (let i = 0; i < originalData.length; i++) {
    const originalDb = -100 + (originalData[i] / 255) * 90;
    const processedDb = -100 + (processedData[i] / 255) * 90;

    originalPower += Math.pow(10, originalDb / 20);
    processedPower += Math.pow(10, processedDb / 20);

    if (originalDb < -60) {
      noisePowerOriginal += Math.pow(10, originalDb / 20);
      noisePowerProcessed += Math.pow(10, processedDb / 20);
    }
  }

  const originalSnr = 10 * Math.log10(originalPower / Math.max(noisePowerOriginal, 0.001));
  const processedSnr = 10 * Math.log10(processedPower / Math.max(noisePowerProcessed, 0.001));

  const noiseReductionDb = originalPower > 0
    ? 10 * Math.log10(noisePowerOriginal / Math.max(noisePowerProcessed, 0.001))
    : 0;

  const processingTimeMs = performance.now() - startTime;

  return {
    snrImprovement: processedSnr - originalSnr,
    noiseReductionDb,
    processingTimeMs,
  };
}

function generateId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

ctx.onmessage = function (e: MessageEvent<WebWorkerMessage>) {
  const { type, payload, id } = e.data;

  try {
    switch (type) {
      case 'process_noise': {
        const { frequencyData, sampleRate } = payload;

        if (!isInitialized) {
          initializeNoiseFloor(frequencyData.length);
        }

        estimateNoiseFloor(frequencyData, sampleRate);

        const { processedData, noiseEstimate, gainFactors } = applySpectralSubtraction(
          frequencyData,
          sampleRate
        );

        const metrics = calculateMetrics(frequencyData, processedData);

        const response: WebWorkerResponse = {
          type: 'analysis_complete',
          id,
          timestamp: performance.now(),
          payload: {
            originalData: Array.from(frequencyData),
            processedData: Array.from(processedData),
            noiseEstimate: Array.from(noiseEstimate),
            gainFactors: Array.from(gainFactors),
            metrics,
            frameCount,
            isNoiseFloorEstimated: frameCount >= ESTIMATION_FRAMES,
          },
        };

        ctx.postMessage(response);
        break;
      }

      case 'update_params': {
        const newParams = payload as Partial<NoiseReductionParams>;
        params = { ...params, ...newParams };

        const response: WebWorkerResponse = {
          type: 'params_updated',
          id,
          timestamp: performance.now(),
          payload: { params },
        };

        ctx.postMessage(response);
        break;
      }

      case 'get_analysis': {
        const response: WebWorkerResponse = {
          type: 'analysis_complete',
          id,
          timestamp: performance.now(),
          payload: {
            params,
            frameCount,
            isNoiseFloorEstimated: frameCount >= ESTIMATION_FRAMES,
          },
        };

        ctx.postMessage(response);
        break;
      }

      case 'cleanup': {
        noiseFloor = null;
        smoothedNoiseFloor = null;
        isInitialized = false;
        frameCount = 0;
        params = { ...DEFAULT_NOISE_REDUCTION_PARAMS };

        const response: WebWorkerResponse = {
          type: 'ready',
          id,
          timestamp: performance.now(),
          payload: { message: 'Noise reduction worker cleaned up' },
        };

        ctx.postMessage(response);
        break;
      }

      default:
        const errorResponse: WebWorkerResponse = {
          type: 'error',
          id,
          timestamp: performance.now(),
          payload: { error: `Unknown message type: ${type}` },
        };
        ctx.postMessage(errorResponse);
    }
  } catch (error) {
    const errorResponse: WebWorkerResponse = {
      type: 'error',
      id,
      timestamp: performance.now(),
      payload: { error: (error as Error).message },
    };
    ctx.postMessage(errorResponse);
  }
};

const initResponse: WebWorkerResponse = {
  type: 'ready',
  id: generateId(),
  timestamp: performance.now(),
  payload: { message: 'Noise reduction worker initialized' },
};

ctx.postMessage(initResponse);

export {};
