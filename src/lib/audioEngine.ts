import { FrequencyBand, AudioEngineState, AudioAnalysisData } from '@/types';
import { DEFAULT_FREQUENCY_BANDS, AUDIO_CONFIG } from '@/constants';

export class AudioEngine {
  private audioContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private mediaSource: MediaStreamAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private gainNodes: BiquadFilterNode[] = [];
  private masterGain: GainNode | null = null;
  private audioDestination: MediaStreamAudioDestinationNode | null = null;
  private analysisInterval: number | null = null;
  private state: AudioEngineState;
  private onAnalysisCallback: ((data: AudioAnalysisData) => void) | null = null;
  private currentBands: FrequencyBand[] = [...DEFAULT_FREQUENCY_BANDS];

  constructor() {
    this.state = {
      isInitialized: false,
      isRunning: false,
      isPaused: false,
      hasMicrophonePermission: false,
      sampleRate: 44100,
      latency: 0,
    };
  }

  getState(): AudioEngineState {
    return { ...this.state };
  }

  async initialize(): Promise<boolean> {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: AUDIO_CONFIG.SAMPLE_RATE,
      });

      this.state.sampleRate = this.audioContext.sampleRate;
      this.state.latency = this.audioContext.baseLatency || 0;
      this.state.isInitialized = true;

      return true;
    } catch (error) {
      console.error('Failed to initialize AudioContext:', error);
      return false;
    }
  }

  async requestMicrophonePermission(): Promise<boolean> {
    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      this.state.hasMicrophonePermission = true;
      return true;
    } catch (error) {
      console.error('Failed to get microphone permission:', error);
      this.state.hasMicrophonePermission = false;
      return false;
    }
  }

  async start(): Promise<boolean> {
    if (!this.state.isInitialized) {
      const initialized = await this.initialize();
      if (!initialized) return false;
    }

    if (!this.mediaStream || !this.state.hasMicrophonePermission) {
      const hasPermission = await this.requestMicrophonePermission();
      if (!hasPermission) return false;
    }

    try {
      if (!this.audioContext || !this.mediaStream) {
        this.state.isInitialized = false;
        return false;
      }

      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }

      this.mediaSource = this.audioContext.createMediaStreamSource(this.mediaStream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = AUDIO_CONFIG.FFT_SIZE;
      this.analyser.minDecibels = AUDIO_CONFIG.MIN_DB;
      this.analyser.maxDecibels = AUDIO_CONFIG.MAX_DB;
      this.analyser.smoothingTimeConstant = 0.8;

      this.masterGain = this.audioContext.createGain();
      this.masterGain.gain.value = 1.0;

      this.audioDestination = this.audioContext.createMediaStreamDestination();

      await this.createEqualizerBands();

      this.connectAudioGraph();
      this.startAnalysis();

      this.state.isRunning = true;
      this.state.isPaused = false;

      return true;
    } catch (error) {
      console.error('Failed to start audio engine:', error);
      return false;
    }
  }

  private async createEqualizerBands(): Promise<void> {
    if (!this.audioContext) return;

    this.gainNodes.forEach(node => node.disconnect());
    this.gainNodes = [];

    for (const band of this.currentBands) {
      const filter = this.audioContext.createBiquadFilter();
      filter.type = 'peaking';
      filter.frequency.value = band.centerFrequency;
      filter.Q.value = band.q;
      filter.gain.value = band.gain;
      this.gainNodes.push(filter);
    }
  }

  private connectAudioGraph(): void {
    if (!this.mediaSource || !this.analyser || !this.masterGain) return;

    let currentNode: AudioNode = this.mediaSource;

    for (const filter of this.gainNodes) {
      currentNode.connect(filter);
      currentNode = filter;
    }

    currentNode.connect(this.analyser);
    this.analyser.connect(this.masterGain);

    if (this.audioDestination) {
      this.masterGain.connect(this.audioDestination);
    }
  }

  private startAnalysis(): void {
    if (this.analysisInterval) {
      cancelAnimationFrame(this.analysisInterval);
    }

    const analyze = () => {
      if (!this.analyser || !this.state.isRunning) return;

      const bufferLength = this.analyser.frequencyBinCount;
      const frequencyData = new Uint8Array(bufferLength);
      const timeDomainData = new Uint8Array(bufferLength);

      this.analyser.getByteFrequencyData(frequencyData);
      this.analyser.getByteTimeDomainData(timeDomainData);

      const spl = this.calculateSPL(frequencyData);

      const analysisData: AudioAnalysisData = {
        timestamp: performance.now(),
        frequencyData,
        timeDomainData,
        spl,
      };

      if (this.onAnalysisCallback) {
        this.onAnalysisCallback(analysisData);
      }

      this.analysisInterval = requestAnimationFrame(analyze);
    };

    analyze();
  }

  private calculateSPL(frequencyData: Uint8Array): number {
    let sum = 0;
    for (let i = 0; i < frequencyData.length; i++) {
      sum += frequencyData[i];
    }
    const average = sum / frequencyData.length;
    return AUDIO_CONFIG.MIN_DB + (average / 255) * (AUDIO_CONFIG.MAX_DB - AUDIO_CONFIG.MIN_DB);
  }

  setOnAnalysisCallback(callback: (data: AudioAnalysisData) => void): void {
    this.onAnalysisCallback = callback;
  }

  updateFrequencyBand(bandId: number, gain: number): void {
    const bandIndex = this.currentBands.findIndex(b => b.id === bandId);
    if (bandIndex === -1 || !this.gainNodes[bandIndex]) return;

    const clampedGain = Math.max(
      AUDIO_CONFIG.GAIN_MIN,
      Math.min(AUDIO_CONFIG.GAIN_MAX, gain)
    );

    this.currentBands[bandIndex].gain = clampedGain;
    this.gainNodes[bandIndex].gain.value = clampedGain;
  }

  updateAllBands(bands: FrequencyBand[]): void {
    this.currentBands = [...bands];
    if (this.state.isRunning && this.audioContext) {
      this.createEqualizerBands();
      this.reconnectAudioGraph();
    }
  }

  private reconnectAudioGraph(): void {
    if (!this.mediaSource || !this.analyser || !this.masterGain) return;

    this.mediaSource.disconnect();
    for (const filter of this.gainNodes) {
      filter.disconnect();
    }
    this.analyser.disconnect();
    this.masterGain.disconnect();

    this.connectAudioGraph();
  }

  setMasterGain(gain: number): void {
    if (this.masterGain) {
      this.masterGain.gain.value = Math.max(0, Math.min(2, gain));
    }
  }

  getCurrentBands(): FrequencyBand[] {
    return [...this.currentBands];
  }

  pause(): void {
    if (this.audioContext && this.state.isRunning) {
      this.audioContext.suspend();
      this.state.isPaused = true;
    }
  }

  resume(): void {
    if (this.audioContext && this.state.isPaused) {
      this.audioContext.resume();
      this.state.isPaused = false;
    }
  }

  stop(): void {
    if (this.analysisInterval) {
      cancelAnimationFrame(this.analysisInterval);
      this.analysisInterval = null;
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
    }

    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }

    this.mediaSource = null;
    this.analyser = null;
    this.gainNodes = [];
    this.masterGain = null;
    this.audioDestination = null;

    this.state.isRunning = false;
    this.state.isPaused = false;
    this.state.isInitialized = false;
  }

  destroy(): void {
    this.stop();
    this.onAnalysisCallback = null;
  }
}
