import { NoiseReductionParams, WebWorkerMessage, WebWorkerResponse } from '@/types';
import { DEFAULT_NOISE_REDUCTION_PARAMS, AUDIO_CONFIG } from '@/constants';

interface NoiseReductionResult {
  processedData: Uint8Array;
  noiseEstimate: Float32Array;
  gainFactors: Float32Array;
  metrics: {
    snrImprovement: number;
    noiseReductionDb: number;
    processingTimeMs: number;
  };
  frameCount: number;
  isNoiseFloorEstimated: boolean;
}

type OnResultCallback = (result: NoiseReductionResult) => void;
type OnErrorCallback = (error: string) => void;

export class NoiseReductionManager {
  private worker: Worker | null = null;
  private params: NoiseReductionParams = { ...DEFAULT_NOISE_REDUCTION_PARAMS };
  private onResultCallback: OnResultCallback | null = null;
  private onErrorCallback: OnErrorCallback | null = null;
  private pendingMessages: Map<string, (response: WebWorkerResponse) => void> = new Map();
  private isWorkerReady: boolean = false;
  private sampleRate: number = AUDIO_CONFIG.SAMPLE_RATE;

  constructor(sampleRate: number = AUDIO_CONFIG.SAMPLE_RATE) {
    this.sampleRate = sampleRate;
  }

  async initialize(): Promise<boolean> {
    try {
      if (typeof Worker === 'undefined') {
        console.warn('Web Workers are not supported in this environment');
        return false;
      }

      this.worker = new Worker(
        new URL('@/workers/noiseReduction.worker.ts', import.meta.url)
      );

      this.worker.onmessage = this.handleWorkerMessage.bind(this);
      this.worker.onerror = this.handleWorkerError.bind(this);

      return new Promise((resolve) => {
        const timeoutId = setTimeout(() => {
          console.warn('Worker initialization timeout');
          resolve(false);
        }, 5000);

        this.sendMessage('get_analysis', undefined, (response) => {
          clearTimeout(timeoutId);
          this.isWorkerReady = true;
          resolve(true);
        });
      });
    } catch (error) {
      console.error('Failed to initialize noise reduction worker:', error);
      return false;
    }
  }

  private handleWorkerMessage(e: MessageEvent<WebWorkerResponse>) {
    const { id, type, payload } = e.data;

    const pendingCallback = this.pendingMessages.get(id);
    if (pendingCallback) {
      pendingCallback(e.data);
      this.pendingMessages.delete(id);
    }

    if (type === 'error' && this.onErrorCallback) {
      this.onErrorCallback(payload?.error || 'Unknown error');
    }
  }

  private handleWorkerError(error: ErrorEvent) {
    console.error('Noise reduction worker error:', error);
    if (this.onErrorCallback) {
      this.onErrorCallback(error.message);
    }
  }

  private generateMessageId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private sendMessage(
    type: WebWorkerMessage['type'],
    payload?: any,
    callback?: (response: WebWorkerResponse) => void
  ): string {
    const id = this.generateMessageId();
    const message: WebWorkerMessage = { type, payload, id };

    if (callback) {
      this.pendingMessages.set(id, callback);
    }

    if (this.worker) {
      this.worker.postMessage(message);
    }

    return id;
  }

  processNoise(frequencyData: Uint8Array): Promise<NoiseReductionResult> {
    return new Promise((resolve, reject) => {
      if (!this.worker) {
        reject(new Error('Worker not initialized'));
        return;
      }

      this.sendMessage(
        'process_noise',
        { frequencyData: Array.from(frequencyData), sampleRate: this.sampleRate },
        (response) => {
          if (response.type === 'error') {
            reject(new Error(response.payload?.error || 'Processing error'));
            return;
          }

          const result: NoiseReductionResult = {
            processedData: new Uint8Array(response.payload.processedData),
            noiseEstimate: new Float32Array(response.payload.noiseEstimate),
            gainFactors: new Float32Array(response.payload.gainFactors),
            metrics: response.payload.metrics,
            frameCount: response.payload.frameCount,
            isNoiseFloorEstimated: response.payload.isNoiseFloorEstimated,
          };

          if (this.onResultCallback) {
            this.onResultCallback(result);
          }

          resolve(result);
        }
      );
    });
  }

  async updateParams(newParams: Partial<NoiseReductionParams>): Promise<NoiseReductionParams> {
    this.params = { ...this.params, ...newParams };

    return new Promise((resolve, reject) => {
      this.sendMessage('update_params', this.params, (response) => {
        if (response.type === 'error') {
          reject(new Error(response.payload?.error || 'Update params error'));
          return;
        }
        this.params = response.payload.params;
        resolve(this.params);
      });
    });
  }

  getParams(): NoiseReductionParams {
    return { ...this.params };
  }

  setOnResultCallback(callback: OnResultCallback): void {
    this.onResultCallback = callback;
  }

  setOnErrorCallback(callback: OnErrorCallback): void {
    this.onErrorCallback = callback;
  }

  reset(): void {
    this.sendMessage('cleanup', undefined);
    this.params = { ...DEFAULT_NOISE_REDUCTION_PARAMS };
  }

  destroy(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.pendingMessages.clear();
    this.onResultCallback = null;
    this.onErrorCallback = null;
    this.isWorkerReady = false;
  }
}
