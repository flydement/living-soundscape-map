import type { BinauralMode, VisualizerTelemetry } from '../types';

type NoiseType = 'white' | 'pink' | 'brown';

interface TrackChannel {
  active: boolean;
  volume: number;
  pan: number;
  driftPhase: number;
  driftSpeed: number;
  gainNode: GainNode;
  panNode: StereoPannerNode | null;
  stopFn: () => void;
}

interface NoiseBank {
  white: AudioBuffer;
  pink: AudioBuffer;
  brown: AudioBuffer;
}

const BINAURAL_FREQS: Record<Exclude<BinauralMode, 'off'>, { carrier: number; beat: number }> = {
  delta: { carrier: 140, beat: 2.5 },
  theta: { carrier: 180, beat: 6.0 },
  alpha: { carrier: 210, beat: 10.0 },
  beta: { carrier: 240, beat: 16.0 },
};

/**
 * 角落留声机 · 纯 Web Audio API 程序化声景合成与空间混音引擎 (v3.0 TypeScript)
 * - 22 组零外部文件依赖的程序化声景
 * - 每轨独立音量推子 + 立体声声像定位 (L/R Pan) + 动态呼吸声场 (Organic Drift)
 * - 独立双耳脑波合成副引擎 (Delta / Theta / Alpha / Beta)
 * - 主总线柔和动态压缩器 + 空间暖度低通滤镜 + 卷积混响 + 实时频谱/示波分析
 */
export class SoundscapeAudioEngine {
  private ctx: AudioContext | null = null;
  private masterBus: GainNode | null = null;
  private bassFilter: BiquadFilterNode | null = null;
  private warmthFilter: BiquadFilterNode | null = null;
  private dryGain: GainNode | null = null;
  private reverbConvolver: ConvolverNode | null = null;
  private wetGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private muteGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;
  private recordDest: MediaStreamAudioDestinationNode | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private recordingActive = false;

  private noiseBuffers: NoiseBank | null = null;
  private tracks = new Map<string, TrackChannel>();
  private customBuffers = new Map<string, AudioBuffer>();
  private customSources = new Map<string, Blob | string>();

  private masterVolume = 0.8;
  private bassBoostDb = 0; // -6 .. +6 dB 低频厚度
  private warmthAmount = 0; // 0 (明亮通透 18kHz) .. 1 (温暖助眠 1.6kHz)
  private reverbAmount = 0.18; // 0 (干声贴耳) .. 1 (空间大厅混响)
  private isMuted = false;
  private fadeTimerId: number | null = null;
  private organicDrift = false;
  private driftIntervalId: number | null = null;
  private binauralVolume = 0.18;
  private binauralStopFn: (() => void) | null = null;
  private binauralGainNode: GainNode | null = null;
  private timeDomainBuffer: Uint8Array<ArrayBuffer> | null = null;
  private frequencyBuffer: Uint8Array<ArrayBuffer> | null = null;

  async ensureContext(): Promise<AudioContext> {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        throw new Error('当前浏览器不支持 Web Audio API，请更换现代浏览器体验');
      }
      this.ctx = new AudioCtx();

      this.masterBus = this.ctx.createGain();
      this.masterBus.gain.value = 1.0;

      this.bassFilter = this.ctx.createBiquadFilter();
      this.bassFilter.type = 'lowshelf';
      this.bassFilter.frequency.value = 140;
      this.bassFilter.gain.value = this.bassBoostDb;

      this.warmthFilter = this.ctx.createBiquadFilter();
      this.warmthFilter.type = 'lowpass';
      this.warmthFilter.frequency.value = this._warmthToHz(this.warmthAmount);
      this.warmthFilter.Q.value = 0.65;

      // Parallel Dry / Wet Space Reverb Bus
      this.dryGain = this.ctx.createGain();
      this.dryGain.gain.value = 1.0 - this.reverbAmount * 0.25;

      this.reverbConvolver = this.ctx.createConvolver();
      this.reverbConvolver.buffer = this._createReverbImpulse(this.ctx, 2.2, 2.8);

      this.wetGain = this.ctx.createGain();
      this.wetGain.gain.value = this.reverbAmount * 0.55;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVolume;

      this.muteGain = this.ctx.createGain();
      this.muteGain.gain.value = this.isMuted ? 0.0 : 1.0;

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 3.5;
      this.compressor.attack.value = 0.008;
      this.compressor.release.value = 0.22;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 2048;
      this.analyser.smoothingTimeConstant = 0.82;

      this.masterBus.connect(this.bassFilter);
      this.bassFilter.connect(this.warmthFilter);
      this.warmthFilter.connect(this.dryGain);
      this.dryGain.connect(this.masterGain);

      this.warmthFilter.connect(this.reverbConvolver);
      this.reverbConvolver.connect(this.wetGain);
      this.wetGain.connect(this.masterGain);

      this.masterGain.connect(this.muteGain);
      this.muteGain.connect(this.compressor);
      this.compressor.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this.timeDomainBuffer = new Uint8Array(new ArrayBuffer(this.analyser.fftSize));
      this.frequencyBuffer = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
      this.noiseBuffers = this._createNoiseBuffers(this.ctx);
    }

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    return this.ctx;
  }

  private _createReverbImpulse(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        data[i] = (Math.random() * 2 - 1) * env * 0.45;
      }
    }
    return buffer;
  }

  private _warmthToHz(amount: number): number {
    const clamped = Math.max(0, Math.min(1, amount));
    // 对数曲线映射：0 -> 18000Hz，1 -> 1500Hz
    return Math.round(18000 * Math.pow(1500 / 18000, clamped));
  }

  private _createNoiseBuffers(ctx: AudioContext): NoiseBank {
    const sampleRate = ctx.sampleRate;
    const duration = 5;
    const length = sampleRate * duration;
    const fadeSamples = Math.floor(sampleRate * 0.15);

    const makeBuffer = (gen: (data: Float32Array, len: number) => void): AudioBuffer => {
      const buffer = ctx.createBuffer(2, length, sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = buffer.getChannelData(ch);
        gen(data, length);
        for (let i = 0; i < fadeSamples; i++) {
          const t = i / fadeSamples;
          const endIdx = length - fadeSamples + i;
          data[endIdx] = data[endIdx] * (1 - t) + data[i] * t;
        }
      }
      return buffer;
    };

    const white = makeBuffer((data, len) => {
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    });

    const pink = makeBuffer((data, len) => {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        const out = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
        data[i] = Math.max(-1, Math.min(1, out));
      }
    });

    const brown = makeBuffer((data, len) => {
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.02 * w) / 1.02;
        data[i] = Math.max(-1, Math.min(1, last * 3.2));
      }
    });

    return { white, pink, brown };
  }

  private _loopNoise(type: NoiseType, playbackRate = 1.0): AudioBufferSourceNode {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffers![type];
    src.loop = true;
    src.playbackRate.value = playbackRate;
    return src;
  }

  private _createPanner(initialPan = 0): StereoPannerNode | null {
    if (!this.ctx || typeof this.ctx.createStereoPanner !== 'function') return null;
    const p = this.ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, initialPan));
    return p;
  }

  registerCustomAudio(trackId: string, source: Blob | string): void {
    this.customSources.set(trackId, source);
    this.customBuffers.delete(trackId);
  }

  removeCustomTrack(trackId: string): void {
    this.stopTrack(trackId);
    this.customSources.delete(trackId);
    this.customBuffers.delete(trackId);
  }

  private async _getCustomBuffer(trackId: string): Promise<AudioBuffer> {
    const cached = this.customBuffers.get(trackId);
    if (cached) return cached;

    const source = this.customSources.get(trackId);
    if (!source) {
      throw new Error(`找不到自定义音频资源：${trackId}`);
    }
    const ctx = await this.ensureContext();
    let arrBuf: ArrayBuffer;
    if (source instanceof Blob) {
      arrBuf = await source.arrayBuffer();
    } else {
      const res = await fetch(source);
      arrBuf = await res.arrayBuffer();
    }
    const decoded = await ctx.decodeAudioData(arrBuf.slice(0));
    this.customBuffers.set(trackId, decoded);
    return decoded;
  }

  async setTrackState(trackId: string, active: boolean, volume = 0.6, pan = 0): Promise<void> {
    const clampedVol = Math.max(0, Math.min(1, Number(volume) || 0));
    const clampedPan = Math.max(-1, Math.min(1, Number(pan) || 0));

    if (!active || clampedVol <= 0.001) {
      this.stopTrack(trackId);
      return;
    }

    const ctx = await this.ensureContext();
    this.cancelFadeOut();
    if (this.masterGain && this.masterGain.gain.value < 0.005 && this.masterVolume > 0) {
      this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
      this.masterGain.gain.setTargetAtTime(this.masterVolume, ctx.currentTime, 0.12);
    }

    const existing = this.tracks.get(trackId);
    if (existing && existing.active) {
      existing.volume = clampedVol;
      existing.pan = clampedPan;
      existing.gainNode.gain.setTargetAtTime(clampedVol, ctx.currentTime, 0.08);
      if (existing.panNode) {
        existing.panNode.pan.setTargetAtTime(clampedPan, ctx.currentTime, 0.08);
      }
      return;
    }

    const trackGain = ctx.createGain();
    trackGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    const trackPan = this._createPanner(clampedPan);
    if (trackPan) {
      trackGain.connect(trackPan);
      trackPan.connect(this.masterBus!);
    } else {
      trackGain.connect(this.masterBus!);
    }

    let stopFn: (() => void) | null = null;
    if (this.customSources.has(trackId)) {
      stopFn = await this._buildCustomTrack(trackId, trackGain);
    } else {
      stopFn = this._buildProceduralTrack(trackId, trackGain);
    }

    if (!stopFn) {
      trackGain.disconnect();
      trackPan?.disconnect();
      return;
    }

    trackGain.gain.setTargetAtTime(clampedVol, ctx.currentTime, 0.24);
    this.tracks.set(trackId, {
      active: true,
      volume: clampedVol,
      pan: clampedPan,
      driftPhase: Math.random() * Math.PI * 2,
      driftSpeed: 0.35 + Math.random() * 0.4,
      gainNode: trackGain,
      panNode: trackPan,
      stopFn,
    });
  }

  setTrackPan(trackId: string, pan: number): void {
    const entry = this.tracks.get(trackId);
    if (!entry || !this.ctx) return;
    const clamped = Math.max(-1, Math.min(1, pan));
    entry.pan = clamped;
    if (entry.panNode) {
      entry.panNode.pan.setTargetAtTime(clamped, this.ctx.currentTime, 0.06);
    }
  }

  stopTrack(trackId: string): void {
    const entry = this.tracks.get(trackId);
    if (!entry) return;
    this.tracks.delete(trackId);
    const { gainNode, panNode, stopFn } = entry;

    if (this.ctx) {
      const now = this.ctx.currentTime;
      try {
        gainNode.gain.cancelScheduledValues(now);
        gainNode.gain.setTargetAtTime(0.0001, now, 0.11);
      } catch {
        // ignore teardown errors
      }
      window.setTimeout(() => {
        try {
          stopFn();
        } catch {
          // safe cleanup
        }
        try {
          gainNode.disconnect();
          panNode?.disconnect();
        } catch {
          // safe cleanup
        }
      }, 380);
    } else {
      stopFn();
    }
  }

  stopAll(): void {
    for (const id of Array.from(this.tracks.keys())) {
      this.stopTrack(id);
    }
    this._stopBinauralNodes();
  }

  /**
   * 动态呼吸声场（Organic Drift）：让每条激活声轨以不同慢周期轻微起伏音量与声像，避免长听疲劳
   */
  setOrganicDrift(enabled: boolean): void {
    this.organicDrift = Boolean(enabled);
    if (this.driftIntervalId !== null) {
      window.clearInterval(this.driftIntervalId);
      this.driftIntervalId = null;
    }
    if (!this.organicDrift) {
      if (this.ctx) {
        const now = this.ctx.currentTime;
        this.tracks.forEach((ch) => {
          ch.gainNode.gain.setTargetAtTime(ch.volume, now, 0.45);
          if (ch.panNode) ch.panNode.pan.setTargetAtTime(ch.pan, now, 0.45);
        });
      }
      return;
    }
    this.driftIntervalId = window.setInterval(() => {
      if (!this.ctx || !this.organicDrift || this.tracks.size === 0) return;
      const now = this.ctx.currentTime;
      this.tracks.forEach((ch) => {
        ch.driftPhase += ch.driftSpeed;
        const volMod = 1 + Math.sin(ch.driftPhase) * 0.16;
        const targetVol = Math.max(0.03, Math.min(1, ch.volume * volMod));
        ch.gainNode.gain.setTargetAtTime(targetVol, now, 0.9);
        if (ch.panNode) {
          const panMod = Math.cos(ch.driftPhase * 0.72) * 0.14;
          const targetPan = Math.max(-1, Math.min(1, ch.pan + panMod));
          ch.panNode.pan.setTargetAtTime(targetPan, now, 0.95);
        }
      });
    }, 1600);
  }

  /**
   * 双耳脑波副引擎（Delta/Theta 助眠，Alpha/Beta 专注）
   */
  async setBinaural(mode: BinauralMode, volume = this.binauralVolume): Promise<void> {
    this.binauralVolume = Math.max(0, Math.min(1, Number(volume) || 0));

    if (mode === 'off' || this.binauralVolume <= 0.005) {
      this._stopBinauralNodes();
      return;
    }

    const ctx = await this.ensureContext();
    this._stopBinauralNodes();

    const cfg = BINAURAL_FREQS[mode];
    const oscL = ctx.createOscillator();
    const oscR = ctx.createOscillator();
    oscL.type = 'sine';
    oscR.type = 'sine';
    oscL.frequency.value = cfg.carrier;
    oscR.frequency.value = cfg.carrier + cfg.beat;

    const panL = this._createPanner(-1);
    const panR = this._createPanner(1);
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, ctx.currentTime);
    bus.gain.setTargetAtTime(this.binauralVolume * 0.16, ctx.currentTime, 0.4);

    if (panL && panR) {
      oscL.connect(panL);
      panL.connect(bus);
      oscR.connect(panR);
      panR.connect(bus);
    } else {
      oscL.connect(bus);
      oscR.connect(bus);
    }
    bus.connect(this.masterGain!);
    oscL.start();
    oscR.start();

    this.binauralGainNode = bus;
    const nodes: AudioNode[] = [oscL, oscR, bus];
    if (panL) nodes.push(panL);
    if (panR) nodes.push(panR);
    this.binauralStopFn = () => this._disposeNodes(nodes);
  }

  setBinauralVolume(volume: number): void {
    this.binauralVolume = Math.max(0, Math.min(1, Number(volume) || 0));
    if (this.ctx && this.binauralGainNode) {
      this.binauralGainNode.gain.setTargetAtTime(
        this.binauralVolume * 0.16,
        this.ctx.currentTime,
        0.12
      );
    }
  }

  private _stopBinauralNodes(): void {
    const stop = this.binauralStopFn;
    const gain = this.binauralGainNode;
    this.binauralStopFn = null;
    this.binauralGainNode = null;
    if (!stop) return;
    if (this.ctx && gain) {
      try {
        gain.gain.cancelScheduledValues(this.ctx.currentTime);
        gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
      } catch {
        // ignore
      }
      window.setTimeout(() => stop(), 320);
    } else {
      stop();
    }
  }

  /**
   * 专注计时完成时的柔和颂钵提示音
   */
  async playCompletionChime(): Promise<void> {
    try {
      const ctx = await this.ensureContext();
      const now = ctx.currentTime;
      const freqs = [523.25, 659.25, 1046.5];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.12);
        env.gain.setValueAtTime(0.0001, now + idx * 0.12);
        env.gain.linearRampToValueAtTime(idx === 0 ? 0.08 : 0.045, now + idx * 0.12 + 0.03);
        env.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.12 + 2.8);
        osc.connect(env);
        env.connect(ctx.destination);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 2.9);
      });
    } catch {
      // ignore audio context block
    }
  }

  setMasterVolume(vol: number): void {
    this.masterVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.06);
    }
  }

  setBassBoost(db: number): void {
    this.bassBoostDb = Math.max(-6, Math.min(6, Number(db) || 0));
    if (this.ctx && this.bassFilter) {
      this.bassFilter.gain.setTargetAtTime(this.bassBoostDb, this.ctx.currentTime, 0.1);
    }
  }

  setWarmth(amount: number): void {
    this.warmthAmount = Math.max(0, Math.min(1, Number(amount) || 0));
    if (this.ctx && this.warmthFilter) {
      this.warmthFilter.frequency.setTargetAtTime(
        this._warmthToHz(this.warmthAmount),
        this.ctx.currentTime,
        0.12
      );
    }
  }

  setReverb(amount: number): void {
    this.reverbAmount = Math.max(0, Math.min(1, Number(amount) || 0));
    if (this.ctx && this.dryGain && this.wetGain) {
      const now = this.ctx.currentTime;
      this.dryGain.gain.setTargetAtTime(1.0 - this.reverbAmount * 0.25, now, 0.1);
      this.wetGain.gain.setTargetAtTime(this.reverbAmount * 0.55, now, 0.1);
    }
  }

  isRecordingMix(): boolean {
    return this.recordingActive;
  }

  async startMixRecording(): Promise<boolean> {
    if (this.recordingActive) return true;
    if (typeof MediaRecorder === 'undefined') {
      throw new Error('当前浏览器不支持实时录制混音导出');
    }
    const ctx = await this.ensureContext();
    if (!this.analyser) return false;
    if (!this.recordDest) {
      this.recordDest = ctx.createMediaStreamDestination();
      this.analyser.connect(this.recordDest);
    }
    const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : MediaRecorder.isTypeSupported('audio/webm')
      ? 'audio/webm'
      : '';
    this.recordedChunks = [];
    this.mediaRecorder = mime
      ? new MediaRecorder(this.recordDest.stream, { mimeType: mime })
      : new MediaRecorder(this.recordDest.stream);
    this.mediaRecorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) this.recordedChunks.push(ev.data);
    };
    this.mediaRecorder.start(250);
    this.recordingActive = true;
    return true;
  }

  stopMixRecording(): Promise<Blob | null> {
    return new Promise((resolve) => {
      if (!this.mediaRecorder || !this.recordingActive) {
        this.recordingActive = false;
        resolve(null);
        return;
      }
      const rec = this.mediaRecorder;
      const mime = rec.mimeType || 'audio/webm';
      rec.onstop = () => {
        this.recordingActive = false;
        this.mediaRecorder = null;
        const blob = this.recordedChunks.length > 0 ? new Blob(this.recordedChunks, { type: mime }) : null;
        this.recordedChunks = [];
        resolve(blob);
      };
      try {
        rec.stop();
      } catch {
        this.recordingActive = false;
        this.mediaRecorder = null;
        resolve(null);
      }
    });
  }

  setMuted(muted: boolean): void {
    this.isMuted = Boolean(muted);
    if (this.ctx && this.muteGain) {
      this.muteGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.muteGain.gain.setTargetAtTime(this.isMuted ? 0.0 : 1.0, this.ctx.currentTime, 0.08);
    }
  }

  cancelFadeOut(): void {
    if (this.fadeTimerId !== null) {
      window.clearTimeout(this.fadeTimerId);
      this.fadeTimerId = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.masterVolume, now, 0.1);
    }
  }

  fadeOutAndStop(durationSeconds = 6, onComplete?: () => void): void {
    this.cancelFadeOut();
    if (!this.ctx || !this.masterGain || this.tracks.size === 0) {
      this.stopAll();
      onComplete?.();
      return;
    }

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSeconds);

    this.fadeTimerId = window.setTimeout(() => {
      this.fadeTimerId = null;
      this.stopAll();
      if (this.ctx && this.masterGain) {
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
      }
      onComplete?.();
    }, durationSeconds * 1000 + 250);
  }

  getActiveCount(): number {
    return this.tracks.size;
  }

  getVisualizerData(): VisualizerTelemetry {
    if (!this.analyser || !this.timeDomainBuffer || !this.frequencyBuffer) {
      return { timeDomain: null, frequency: null, db: -Infinity, rms: 0 };
    }
    this.analyser.getByteTimeDomainData(this.timeDomainBuffer);
    this.analyser.getByteFrequencyData(this.frequencyBuffer);

    let sumSquares = 0;
    const len = this.timeDomainBuffer.length;
    for (let i = 0; i < len; i++) {
      const normalized = (this.timeDomainBuffer[i] - 128) / 128;
      sumSquares += normalized * normalized;
    }
    const rms = Math.sqrt(sumSquares / len);
    const db = rms > 0.0002 ? 20 * Math.log10(rms) : -Infinity;
    return { timeDomain: this.timeDomainBuffer, frequency: this.frequencyBuffer, db, rms };
  }

  private async _buildCustomTrack(trackId: string, dest: AudioNode): Promise<() => void> {
    const buffer = await this._getCustomBuffer(trackId);
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const warmth = ctx.createBiquadFilter();
    warmth.type = 'lowpass';
    warmth.frequency.value = 12000;

    const trim = ctx.createGain();
    trim.gain.value = 0.85;

    src.connect(warmth);
    warmth.connect(trim);
    trim.connect(dest);
    src.start();

    return () => this._disposeNodes([src, warmth, trim]);
  }

  private _buildProceduralTrack(trackId: string, dest: AudioNode): (() => void) | null {
    switch (trackId) {
      case 'balcony-rain':
        return this._synthBalconyRain(dest);
      case 'breakfast-steam':
        return this._synthBreakfastSteam(dest);
      case 'late-subway':
        return this._synthLateSubway(dest);
      case 'afternoon-fan':
        return this._synthAfternoonFan(dest);
      case 'winter-hearth':
        return this._synthWinterHearth(dest);
      case 'library-clock':
        return this._synthLibraryClock(dest);
      case 'dusk-river':
        return this._synthDuskRiver(dest);
      case 'midnight-konbini':
        return this._synthMidnightKonbini(dest);
      case 'forest-breeze':
        return this._synthForestBreeze(dest);
      case 'vinyl-study':
        return this._synthVinylStudy(dest);
      case 'temple-chime':
        return this._synthTempleChime(dest);
      case 'night-cat-purr':
        return this._synthNightCatPurr(dest);
      case 'deep-pink-sleep':
        return this._synthDeepPinkSleep(dest);
      case 'distant-thunder':
        return this._synthDistantThunder(dest);
      case 'night-crickets':
        return this._synthNightCrickets(dest);
      case 'mountain-stream':
        return this._synthMountainStream(dest);
      case 'sleeper-train':
        return this._synthSleeperTrain(dest);
      case 'singing-bowl':
        return this._synthSingingBowl(dest);
      case 'ocean-night':
        return this._synthOceanNight(dest);
      case 'campfire-woods':
        return this._synthCampfireWoods(dest);
      case 'keyboard-cafe':
        return this._synthKeyboardCafe(dest);
      case 'snow-wind':
        return this._synthSnowWind(dest);
      case 'brown-noise-cabin':
        return this._synthBrownNoiseCabin(dest);
      case 'rain-on-tent':
        return this._synthRainOnTent(dest);
      case 'bamboo-wind-chime':
        return this._synthBambooWindChime(dest);
      default:
        return null;
    }
  }

  private _synthBalconyRain(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];
    let alive = true;
    let timerId: number | null = null;

    const rainNoise = this._loopNoise('pink', 1.0);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 260;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1250;
    bp.Q.value = 0.52;

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.34;
    rainNoise.connect(hp);
    hp.connect(bp);
    bp.connect(rainGain);
    rainGain.connect(dest);
    rainNoise.start();
    nodes.push(rainNoise, hp, bp, rainGain);

    const lowNoise = this._loopNoise('brown', 0.9);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 230;
    const lowGain = ctx.createGain();
    lowGain.gain.value = 0.22;
    lowNoise.connect(lp);
    lp.connect(lowGain);
    lowGain.connect(dest);
    lowNoise.start();
    nodes.push(lowNoise, lp, lowGain);

    const scheduleDrop = () => {
      if (!alive || !this.ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const pan = this._createPanner((Math.random() * 2 - 1) * 0.72);

      const freq = 480 + Math.random() * 1250;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 1.18, now);
      osc.frequency.exponentialRampToValueAtTime(freq, now + 0.032);

      filter.type = 'bandpass';
      filter.frequency.value = freq;
      filter.Q.value = 2.4;

      const peak = 0.025 + Math.random() * 0.055;
      const decay = 0.035 + Math.random() * 0.055;
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.003);
      env.gain.exponentialRampToValueAtTime(0.0001, now + decay);

      osc.connect(filter);
      filter.connect(env);
      if (pan) {
        env.connect(pan);
        pan.connect(dest);
      } else {
        env.connect(dest);
      }

      osc.start(now);
      osc.stop(now + decay + 0.02);
      timerId = window.setTimeout(scheduleDrop, 75 + Math.random() * 290);
    };
    scheduleDrop();

    return () => {
      alive = false;
      if (timerId) window.clearTimeout(timerId);
      this._disposeNodes(nodes);
    };
  }

  private _synthBreakfastSteam(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];
    let alive = true;
    let timerId: number | null = null;

    const steam = this._loopNoise('pink', 1.12);
    const steamBp = ctx.createBiquadFilter();
    steamBp.type = 'bandpass';
    steamBp.frequency.value = 1680;
    steamBp.Q.value = 0.85;
    const steamGain = ctx.createGain();
    steamGain.gain.value = 0.19;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.21;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.065;
    lfo.connect(lfoDepth);
    lfoDepth.connect(steamGain.gain);

    steam.connect(steamBp);
    steamBp.connect(steamGain);
    steamGain.connect(dest);
    steam.start();
    lfo.start();
    nodes.push(steam, steamBp, steamGain, lfo, lfoDepth);

    const warmth = this._loopNoise('brown', 1.0);
    const warmBp = ctx.createBiquadFilter();
    warmBp.type = 'bandpass';
    warmBp.frequency.value = 310;
    warmBp.Q.value = 0.75;
    const warmGain = ctx.createGain();
    warmGain.gain.value = 0.26;
    warmth.connect(warmBp);
    warmBp.connect(warmGain);
    warmGain.connect(dest);
    warmth.start();
    nodes.push(warmth, warmBp, warmGain);

    const triggerClink = (delayOffset = 0) => {
      if (!alive || !this.ctx) return;
      const now = ctx.currentTime + delayOffset;
      const baseFreq = 2250 + Math.random() * 1450;
      const pan = this._createPanner((Math.random() * 2 - 1) * 0.65);
      const out = pan || dest;
      if (pan) pan.connect(dest);

      [1, 1.52].forEach((ratio, idx) => {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq * ratio, now);
        const amp = (idx === 0 ? 0.032 : 0.015) * (0.65 + Math.random() * 0.5);
        const dur = idx === 0 ? 0.14 : 0.09;
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(amp, now + 0.0025);
        env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(env);
        env.connect(out);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      });
    };

    const scheduleClink = () => {
      if (!alive) return;
      triggerClink(0);
      if (Math.random() < 0.42) triggerClink(0.14 + Math.random() * 0.12);
      timerId = window.setTimeout(scheduleClink, 2400 + Math.random() * 4400);
    };
    timerId = window.setTimeout(scheduleClink, 900);

    return () => {
      alive = false;
      if (timerId) window.clearTimeout(timerId);
      this._disposeNodes(nodes);
    };
  }

  private _synthLateSubway(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];
    let alive = true;
    let timerId: number | null = null;

    const rumble = this._loopNoise('brown', 0.85);
    const rumbleLp = ctx.createBiquadFilter();
    rumbleLp.type = 'lowpass';
    rumbleLp.frequency.value = 160;
    rumbleLp.Q.value = 1.2;
    const rumbleGain = ctx.createGain();
    rumbleGain.gain.value = 0.42;
    rumble.connect(rumbleLp);
    rumbleLp.connect(rumbleGain);
    rumbleGain.connect(dest);
    rumble.start();
    nodes.push(rumble, rumbleLp, rumbleGain);

    const drone1 = ctx.createOscillator();
    drone1.type = 'sine';
    drone1.frequency.value = 57;
    const drone2 = ctx.createOscillator();
    drone2.type = 'triangle';
    drone2.frequency.value = 114;
    const droneLp = ctx.createBiquadFilter();
    droneLp.type = 'lowpass';
    droneLp.frequency.value = 180;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.055;
    drone1.connect(droneLp);
    drone2.connect(droneLp);
    droneLp.connect(droneGain);
    droneGain.connect(dest);
    drone1.start();
    drone2.start();
    nodes.push(drone1, drone2, droneLp, droneGain);

    const wind = this._loopNoise('pink', 1.0);
    const windBp = ctx.createBiquadFilter();
    windBp.type = 'bandpass';
    windBp.frequency.value = 390;
    windBp.Q.value = 1.25;
    const windLfo = ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.value = 0.085;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 145;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windBp.frequency);
    const windGain = ctx.createGain();
    windGain.gain.value = 0.16;
    wind.connect(windBp);
    windBp.connect(windGain);
    windGain.connect(dest);
    wind.start();
    windLfo.start();
    nodes.push(wind, windBp, windLfo, windLfoGain, windGain);

    const triggerJoint = (offsetSec: number, pitchScale: number) => {
      if (!alive || !this.ctx) return;
      const now = ctx.currentTime + offsetSec;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140 * pitchScale, now);
      osc.frequency.exponentialRampToValueAtTime(52 * pitchScale, now + 0.075);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.14, now + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 320;
      osc.connect(lp);
      lp.connect(env);
      env.connect(dest);
      osc.start(now);
      osc.stop(now + 0.11);
    };

    const scheduleRailBeat = () => {
      if (!alive) return;
      triggerJoint(0, 1.0);
      triggerJoint(0.165, 0.92);
      if (Math.random() < 0.25 && this.ctx) {
        const now = ctx.currentTime;
        const curveOsc = ctx.createOscillator();
        const curveGain = ctx.createGain();
        curveOsc.type = 'sine';
        curveOsc.frequency.setValueAtTime(470 + Math.random() * 80, now);
        curveOsc.frequency.linearRampToValueAtTime(430 + Math.random() * 50, now + 1.8);
        curveGain.gain.setValueAtTime(0.0001, now);
        curveGain.gain.linearRampToValueAtTime(0.012, now + 0.65);
        curveGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);
        curveOsc.connect(curveGain);
        curveGain.connect(dest);
        curveOsc.start(now);
        curveOsc.stop(now + 1.9);
      }
      timerId = window.setTimeout(scheduleRailBeat, 1320 + Math.random() * 190);
    };
    scheduleRailBeat();

    return () => {
      alive = false;
      if (timerId) window.clearTimeout(timerId);
      this._disposeNodes(nodes);
    };
  }

  private _synthAfternoonFan(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];

    const fanAir = this._loopNoise('brown', 1.05);
    const fanLp = ctx.createBiquadFilter();
    fanLp.type = 'lowpass';
    fanLp.frequency.value = 265;
    const motor = ctx.createOscillator();
    motor.type = 'sine';
    motor.frequency.value = 96;
    const motorGain = ctx.createGain();
    motorGain.gain.value = 0.04;
    const fanMix = ctx.createGain();
    fanMix.gain.value = 0.34;

    const flutterLfo = ctx.createOscillator();
    flutterLfo.type = 'sine';
    flutterLfo.frequency.value = 5.6;
    const flutterDepth = ctx.createGain();
    flutterDepth.gain.value = 0.04;
    flutterLfo.connect(flutterDepth);
    flutterDepth.connect(fanMix.gain);

    const oscPan = this._createPanner(0);
    const sweepLfo = ctx.createOscillator();
    sweepLfo.type = 'sine';
    sweepLfo.frequency.value = 0.135;
    const panDepth = ctx.createGain();
    panDepth.gain.value = 0.58;
    if (oscPan) {
      sweepLfo.connect(panDepth);
      panDepth.connect(oscPan.pan);
    }

    const sweepVolDepth = ctx.createGain();
    sweepVolDepth.gain.value = 0.06;
    sweepLfo.connect(sweepVolDepth);
    sweepVolDepth.connect(fanMix.gain);

    fanAir.connect(fanLp);
    fanLp.connect(fanMix);
    motor.connect(motorGain);
    motorGain.connect(fanMix);
    if (oscPan) {
      fanMix.connect(oscPan);
      oscPan.connect(dest);
      nodes.push(oscPan);
    } else {
      fanMix.connect(dest);
    }

    fanAir.start();
    motor.start();
    flutterLfo.start();
    sweepLfo.start();
    nodes.push(fanAir, fanLp, motor, motorGain, fanMix, flutterLfo, flutterDepth, sweepLfo, panDepth, sweepVolDepth);

    const cicadaNoise = this._loopNoise('white', 1.0);
    const cicadaBp1 = ctx.createBiquadFilter();
    cicadaBp1.type = 'bandpass';
    cicadaBp1.frequency.value = 4650;
    cicadaBp1.Q.value = 5.2;
    const cicadaBp2 = ctx.createBiquadFilter();
    cicadaBp2.type = 'bandpass';
    cicadaBp2.frequency.value = 5950;
    cicadaBp2.Q.value = 6.0;
    const cicadaGain = ctx.createGain();
    cicadaGain.gain.value = 0.032;

    const shimmerLfo = ctx.createOscillator();
    shimmerLfo.frequency.value = 13.5;
    const shimmerDepth = ctx.createGain();
    shimmerDepth.gain.value = 0.011;
    shimmerLfo.connect(shimmerDepth);
    shimmerDepth.connect(cicadaGain.gain);

    const swellLfo = ctx.createOscillator();
    swellLfo.frequency.value = 0.17;
    const swellDepth = ctx.createGain();
    swellDepth.gain.value = 0.018;
    swellLfo.connect(swellDepth);
    swellDepth.connect(cicadaGain.gain);

    cicadaNoise.connect(cicadaBp1);
    cicadaNoise.connect(cicadaBp2);
    cicadaBp1.connect(cicadaGain);
    cicadaBp2.connect(cicadaGain);
    cicadaGain.connect(dest);
    cicadaNoise.start();
    shimmerLfo.start();
    swellLfo.start();
    nodes.push(cicadaNoise, cicadaBp1, cicadaBp2, cicadaGain, shimmerLfo, shimmerDepth, swellLfo, swellDepth);

    return () => this._disposeNodes(nodes);
  }

  private _synthWinterHearth(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];
    let alive = true;
    let timerId: number | null = null;

    const rumble = this._loopNoise('brown', 0.88);
    const rumbleLp = ctx.createBiquadFilter();
    rumbleLp.type = 'lowpass';
    rumbleLp.frequency.value = 148;
    const rumbleGain = ctx.createGain();
    rumbleGain.gain.value = 0.4;

    const flickerLfo = ctx.createOscillator();
    flickerLfo.frequency.value = 0.48;
    const flickerDepth = ctx.createGain();
    flickerDepth.gain.value = 0.09;
    flickerLfo.connect(flickerDepth);
    flickerDepth.connect(rumbleGain.gain);

    rumble.connect(rumbleLp);
    rumbleLp.connect(rumbleGain);
    rumbleGain.connect(dest);
    rumble.start();
    flickerLfo.start();
    nodes.push(rumble, rumbleLp, rumbleGain, flickerLfo, flickerDepth);

    const flame = this._loopNoise('pink', 1.0);
    const flameBp = ctx.createBiquadFilter();
    flameBp.type = 'bandpass';
    flameBp.frequency.value = 460;
    flameBp.Q.value = 0.85;
    const flameGain = ctx.createGain();
    flameGain.gain.value = 0.13;
    flame.connect(flameBp);
    flameBp.connect(flameGain);
    flameGain.connect(dest);
    flame.start();
    nodes.push(flame, flameBp, flameGain);

    const scheduleCrackle = () => {
      if (!alive || !this.ctx) return;
      const now = ctx.currentTime;
      const isDeepPop = Math.random() < 0.22;
      const burst = ctx.createBufferSource();
      burst.buffer = this.noiseBuffers!.white;
      const offset = Math.random() * 3.5;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = isDeepPop ? 650 + Math.random() * 450 : 2300 + Math.random() * 3200;
      filter.Q.value = isDeepPop ? 2.2 : 1.8;

      const env = ctx.createGain();
      const peak = isDeepPop ? 0.14 + Math.random() * 0.14 : 0.08 + Math.random() * 0.16;
      const dur = isDeepPop ? 0.028 : 0.007 + Math.random() * 0.011;
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.0012);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      const pan = this._createPanner((Math.random() * 2 - 1) * 0.65);
      burst.connect(filter);
      filter.connect(env);
      if (pan) {
        env.connect(pan);
        pan.connect(dest);
      } else {
        env.connect(dest);
      }

      burst.start(now, offset, dur + 0.015);
      timerId = window.setTimeout(scheduleCrackle, 90 + Math.random() * 560);
    };
    scheduleCrackle();

    return () => {
      alive = false;
      if (timerId) window.clearTimeout(timerId);
      this._disposeNodes(nodes);
    };
  }

  private _synthLibraryClock(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];
    let alive = true;
    let clockInterval: number | null = null;
    let pageTimer: number | null = null;
    let isTick = true;

    const room = this._loopNoise('pink', 0.92);
    const roomLp = ctx.createBiquadFilter();
    roomLp.type = 'lowpass';
    roomLp.frequency.value = 310;
    const roomGain = ctx.createGain();
    roomGain.gain.value = 0.075;
    room.connect(roomLp);
    roomLp.connect(roomGain);
    roomGain.connect(dest);
    room.start();
    nodes.push(room, roomLp, roomGain);

    const playPendulum = () => {
      if (!alive || !this.ctx) return;
      const now = ctx.currentTime;
      const freq = isTick ? 840 : 655;
      isTick = !isTick;

      const clickSrc = ctx.createBufferSource();
      clickSrc.buffer = this.noiseBuffers!.pink;
      const woodBp = ctx.createBiquadFilter();
      woodBp.type = 'bandpass';
      woodBp.frequency.value = freq;
      woodBp.Q.value = 4.5;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.22, now + 0.0025);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

      const bodyOsc = ctx.createOscillator();
      bodyOsc.type = 'sine';
      bodyOsc.frequency.setValueAtTime(freq * 0.95, now);
      bodyOsc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.032);
      const bodyEnv = ctx.createGain();
      bodyEnv.gain.setValueAtTime(0.0001, now);
      bodyEnv.gain.linearRampToValueAtTime(0.055, now + 0.002);
      bodyEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

      const pan = this._createPanner(isTick ? -0.14 : 0.14);
      const out = pan || dest;
      if (pan) pan.connect(dest);

      clickSrc.connect(woodBp);
      woodBp.connect(env);
      env.connect(out);
      bodyOsc.connect(bodyEnv);
      bodyEnv.connect(out);

      clickSrc.start(now, Math.random() * 2.5, 0.06);
      bodyOsc.start(now);
      bodyOsc.stop(now + 0.05);
    };

    playPendulum();
    clockInterval = window.setInterval(playPendulum, 1000);

    const schedulePageTurn = () => {
      if (!alive || !this.ctx) return;
      const now = ctx.currentTime;
      const dur = 0.28 + Math.random() * 0.16;
      const paper = ctx.createBufferSource();
      paper.buffer = this.noiseBuffers!.pink;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(920, now);
      bp.frequency.exponentialRampToValueAtTime(2400, now + dur * 0.55);
      bp.frequency.exponentialRampToValueAtTime(1100, now + dur);
      bp.Q.value = 1.6;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.11, now + dur * 0.42);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      const pan = this._createPanner((Math.random() * 2 - 1) * 0.45);
      paper.connect(bp);
      bp.connect(env);
      if (pan) {
        env.connect(pan);
        pan.connect(dest);
      } else {
        env.connect(dest);
      }
      paper.start(now, Math.random() * 2.8, dur + 0.04);
      pageTimer = window.setTimeout(schedulePageTurn, 4800 + Math.random() * 6800);
    };
    pageTimer = window.setTimeout(schedulePageTurn, 2600);

    return () => {
      alive = false;
      if (clockInterval) window.clearInterval(clockInterval);
      if (pageTimer) window.clearTimeout(pageTimer);
      this._disposeNodes(nodes);
    };
  }

  private _synthDuskRiver(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];

    const wave1 = this._loopNoise('pink', 1.0);
    const lp1 = ctx.createBiquadFilter();
    lp1.type = 'lowpass';
    lp1.frequency.value = 620;
    const gain1 = ctx.createGain();
    gain1.gain.value = 0.24;
    const lfo1 = ctx.createOscillator();
    lfo1.frequency.value = 0.105;
    const lfo1Freq = ctx.createGain();
    lfo1Freq.gain.value = 380;
    lfo1.connect(lfo1Freq);
    lfo1Freq.connect(lp1.frequency);
    const lfo1Amp = ctx.createGain();
    lfo1Amp.gain.value = 0.13;
    lfo1.connect(lfo1Amp);
    lfo1Amp.connect(gain1.gain);
    wave1.connect(lp1);
    lp1.connect(gain1);
    gain1.connect(dest);
    wave1.start();
    lfo1.start();
    nodes.push(wave1, lp1, gain1, lfo1, lfo1Freq, lfo1Amp);

    const wave2 = this._loopNoise('white', 0.96);
    const bp2 = ctx.createBiquadFilter();
    bp2.type = 'bandpass';
    bp2.frequency.value = 820;
    const gain2 = ctx.createGain();
    gain2.gain.value = 0.065;
    const lfo2 = ctx.createOscillator();
    lfo2.frequency.value = 0.072;
    const lfo2Amp = ctx.createGain();
    lfo2Amp.gain.value = 0.048;
    lfo2.connect(lfo2Amp);
    lfo2Amp.connect(gain2.gain);
    wave2.connect(bp2);
    bp2.connect(gain2);
    gain2.connect(dest);
    wave2.start();
    lfo2.start();
    nodes.push(wave2, bp2, gain2, lfo2, lfo2Amp);

    const deep = this._loopNoise('brown', 0.8);
    const deepLp = ctx.createBiquadFilter();
    deepLp.type = 'lowpass';
    deepLp.frequency.value = 135;
    const deepGain = ctx.createGain();
    deepGain.gain.value = 0.2;
    deep.connect(deepLp);
    deepLp.connect(deepGain);
    deepGain.connect(dest);
    deep.start();
    nodes.push(deep, deepLp, deepGain);

    return () => this._disposeNodes(nodes);
  }

  private _synthMidnightKonbini(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];
    let alive = true;
    let timerId: number | null = null;

    const humLp = ctx.createBiquadFilter();
    humLp.type = 'lowpass';
    humLp.frequency.value = 260;
    humLp.connect(dest);
    nodes.push(humLp);

    const harmonics: Array<{ freq: number; gain: number; type: OscillatorType }> = [
      { freq: 60, gain: 0.075, type: 'sine' },
      { freq: 120, gain: 0.036, type: 'sine' },
      { freq: 180, gain: 0.014, type: 'triangle' },
    ];
    harmonics.forEach((h) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = h.type;
      osc.frequency.value = h.freq;
      g.gain.value = h.gain;
      osc.connect(g);
      g.connect(humLp);
      osc.start();
      nodes.push(osc, g);
    });

    const air = this._loopNoise('pink', 1.0);
    const airLp = ctx.createBiquadFilter();
    airLp.type = 'lowpass';
    airLp.frequency.value = 420;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.095;
    air.connect(airLp);
    airLp.connect(airGain);
    airGain.connect(dest);
    air.start();
    nodes.push(air, airLp, airGain);

    const playDoorChime = () => {
      if (!alive || !this.ctx) return;
      const now = ctx.currentTime;
      const notes = [659.25, 523.25, 392.0, 523.25];
      const chimeLp = ctx.createBiquadFilter();
      chimeLp.type = 'lowpass';
      chimeLp.frequency.value = 1950;
      const pan = this._createPanner(0.28);
      if (pan) {
        chimeLp.connect(pan);
        pan.connect(dest);
      } else {
        chimeLp.connect(dest);
      }

      notes.forEach((freq, i) => {
        const t = now + i * 0.27;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.036, t + 0.015);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
        osc.connect(env);
        env.connect(chimeLp);
        osc.start(t);
        osc.stop(t + 0.78);
      });
      timerId = window.setTimeout(playDoorChime, 11500 + Math.random() * 9500);
    };
    timerId = window.setTimeout(playDoorChime, 3200);

    return () => {
      alive = false;
      if (timerId) window.clearTimeout(timerId);
      this._disposeNodes(nodes);
    };
  }

  /**
   * 9. 槐荫林间晨风鸟鸣（新增） — Canopy leaf rustle LFO + delicate stereo morning songbird calls
   */
  private _synthForestBreeze(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];
    let alive = true;
    let birdTimer: number | null = null;

    const breeze = this._loopNoise('pink', 1.04);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 680;
    bp.Q.value = 0.7;

    const breezeGain = ctx.createGain();
    breezeGain.gain.value = 0.22;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.12;
    const lfoFreq = ctx.createGain();
    lfoFreq.gain.value = 340;
    lfo.connect(lfoFreq);
    lfoFreq.connect(bp.frequency);

    const lfoAmp = ctx.createGain();
    lfoAmp.gain.value = 0.09;
    lfo.connect(lfoAmp);
    lfoAmp.connect(breezeGain.gain);

    breeze.connect(bp);
    bp.connect(breezeGain);
    breezeGain.connect(dest);
    breeze.start();
    lfo.start();
    nodes.push(breeze, bp, breezeGain, lfo, lfoFreq, lfoAmp);

    const triggerBird = () => {
      if (!alive || !this.ctx) return;
      const now = ctx.currentTime;
      const pan = this._createPanner((Math.random() * 2 - 1) * 0.75);
      const out = pan || dest;
      if (pan) pan.connect(dest);

      const base = 2400 + Math.random() * 900;
      const syllables = Math.random() < 0.55 ? 2 : 3;
      for (let i = 0; i < syllables; i++) {
        const t = now + i * 0.19;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base * (1 + i * 0.08), t);
        osc.frequency.exponentialRampToValueAtTime(base * (1.24 - i * 0.04), t + 0.08);
        osc.frequency.exponentialRampToValueAtTime(base * 0.94, t + 0.15);

        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.024, t + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);

        osc.connect(env);
        env.connect(out);
        osc.start(t);
        osc.stop(t + 0.18);
      }
      birdTimer = window.setTimeout(triggerBird, 3600 + Math.random() * 5800);
    };
    birdTimer = window.setTimeout(triggerBird, 1400);

    return () => {
      alive = false;
      if (birdTimer) window.clearTimeout(birdTimer);
      this._disposeNodes(nodes);
    };
  }

  /**
   * 10. 旧书店黑胶底噪与雨窗（新增） — Lo-fi warm turntable bed + organic stylus dust crackles
   */
  private _synthVinylStudy(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];
    let alive = true;
    let dustTimer: number | null = null;

    // Warm analog surface hiss
    const hiss = this._loopNoise('pink', 0.96);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 950;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 5400;
    const hissGain = ctx.createGain();
    hissGain.gain.value = 0.11;
    hiss.connect(hp);
    hp.connect(lp);
    lp.connect(hissGain);
    hissGain.connect(dest);
    hiss.start();
    nodes.push(hiss, hp, lp, hissGain);

    // Subtle turntable 33rpm rumble
    const rumble = this._loopNoise('brown', 0.72);
    const rLp = ctx.createBiquadFilter();
    rLp.type = 'lowpass';
    rLp.frequency.value = 95;
    const rGain = ctx.createGain();
    rGain.gain.value = 0.24;
    rumble.connect(rLp);
    rLp.connect(rGain);
    rGain.connect(dest);
    rumble.start();
    nodes.push(rumble, rLp, rGain);

    // Organic gentle dust crackles
    const scheduleDust = () => {
      if (!alive || !this.ctx) return;
      const now = ctx.currentTime;
      const burst = ctx.createBufferSource();
      burst.buffer = this.noiseBuffers!.white;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2800 + Math.random() * 2400;
      bp.Q.value = 2.0;
      const env = ctx.createGain();
      const peak = 0.045 + Math.random() * 0.075;
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.001);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.006);
      burst.connect(bp);
      bp.connect(env);
      env.connect(dest);
      burst.start(now, Math.random() * 4.0, 0.01);
      dustTimer = window.setTimeout(scheduleDust, 140 + Math.random() * 680);
    };
    scheduleDust();

    return () => {
      alive = false;
      if (dustTimer) window.clearTimeout(dustTimer);
      this._disposeNodes(nodes);
    };
  }

  /**
   * 11. 古寺檐下铜铃与远风 — Gentle courtyard breeze + resonant bronze pentatonic wind chimes
   */
  private _synthTempleChime(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];
    let alive = true;
    let chimeTimer: number | null = null;

    // Soft courtyard air
    const air = this._loopNoise('pink', 0.94);
    const airBp = ctx.createBiquadFilter();
    airBp.type = 'bandpass';
    airBp.frequency.value = 520;
    airBp.Q.value = 0.65;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.14;
    air.connect(airBp);
    airBp.connect(airGain);
    airGain.connect(dest);
    air.start();
    nodes.push(air, airBp, airGain);

    // Pentatonic bronze bell overtones (D4, E4, G4, A4, B4, D5)
    const scale = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33];
    const triggerChime = () => {
      if (!alive || !this.ctx) return;
      const now = ctx.currentTime;
      const fundamental = scale[Math.floor(Math.random() * scale.length)];
      const pan = this._createPanner((Math.random() * 2 - 1) * 0.55);
      const out = pan || dest;
      if (pan) pan.connect(dest);

      // Bronze bell partials (fundamental + inharmonic metallic overtone)
      [
        { ratio: 1.0, gain: 0.055, decay: 3.4 },
        { ratio: 2.02, gain: 0.022, decay: 2.1 },
        { ratio: 3.16, gain: 0.01, decay: 1.3 },
      ].forEach((p) => {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(fundamental * p.ratio, now);
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(p.gain, now + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
        osc.connect(env);
        env.connect(out);
        osc.start(now);
        osc.stop(now + p.decay + 0.08);
      });

      chimeTimer = window.setTimeout(triggerChime, 3200 + Math.random() * 5400);
    };
    chimeTimer = window.setTimeout(triggerChime, 700);

    return () => {
      alive = false;
      if (chimeTimer) window.clearTimeout(chimeTimer);
      this._disposeNodes(nodes);
    };
  }

  /**
   * 12. 窗台橘猫呼噜与轻雨 — Warm 26Hz rhythmic cat purr with natural inhale/exhale breath cycle
   */
  private _synthNightCatPurr(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];

    // Purring core: warm low-passed brown noise + 52Hz body resonance modulated at ~25Hz
    const purrNoise = this._loopNoise('brown', 0.85);
    const purrLp = ctx.createBiquadFilter();
    purrLp.type = 'lowpass';
    purrLp.frequency.value = 185;
    purrLp.Q.value = 1.4;

    const purrTone = ctx.createOscillator();
    purrTone.type = 'triangle';
    purrTone.frequency.value = 52;
    const purrToneGain = ctx.createGain();
    purrToneGain.gain.value = 0.09;

    const flutterGain = ctx.createGain();
    flutterGain.gain.value = 0.28;

    const purrLfo = ctx.createOscillator();
    purrLfo.type = 'sine';
    purrLfo.frequency.value = 25.5;
    const purrLfoDepth = ctx.createGain();
    purrLfoDepth.gain.value = 0.16;
    purrLfo.connect(purrLfoDepth);
    purrLfoDepth.connect(flutterGain.gain);

    // Slow breathing envelope (~0.32Hz = 3.1s breath cycle)
    const breathGain = ctx.createGain();
    breathGain.gain.value = 0.55;
    const breathLfo = ctx.createOscillator();
    breathLfo.type = 'sine';
    breathLfo.frequency.value = 0.32;
    const breathDepth = ctx.createGain();
    breathDepth.gain.value = 0.36;
    breathLfo.connect(breathDepth);
    breathDepth.connect(breathGain.gain);

    purrNoise.connect(purrLp);
    purrLp.connect(flutterGain);
    purrTone.connect(purrToneGain);
    purrToneGain.connect(flutterGain);
    flutterGain.connect(breathGain);
    breathGain.connect(dest);

    purrNoise.start();
    purrTone.start();
    purrLfo.start();
    breathLfo.start();

    // Subtle soft window rain ambience behind the cat
    const softRain = this._loopNoise('pink', 0.96);
    const rainLp = ctx.createBiquadFilter();
    rainLp.type = 'lowpass';
    rainLp.frequency.value = 780;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.09;
    softRain.connect(rainLp);
    rainLp.connect(rainGain);
    rainGain.connect(dest);
    softRain.start();

    nodes.push(
      purrNoise, purrLp, purrTone, purrToneGain, flutterGain,
      purrLfo, purrLfoDepth, breathGain, breathLfo, breathDepth,
      softRain, rainLp, rainGain
    );

    return () => this._disposeNodes(nodes);
  }

  /**
   * 13. 深夜柔雾粉噪（助眠底噪） — Velvety low-passed pink/brown sleep blanket with slow breathing LFO
   */
  private _synthDeepPinkSleep(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];

    const pink = this._loopNoise('pink', 0.9);
    const pinkLp = ctx.createBiquadFilter();
    pinkLp.type = 'lowpass';
    pinkLp.frequency.value = 420;
    pinkLp.Q.value = 0.5;
    const pinkGain = ctx.createGain();
    pinkGain.gain.value = 0.28;

    const brown = this._loopNoise('brown', 0.78);
    const brownLp = ctx.createBiquadFilter();
    brownLp.type = 'lowpass';
    brownLp.frequency.value = 145;
    const brownGain = ctx.createGain();
    brownGain.gain.value = 0.34;

    const breathBus = ctx.createGain();
    breathBus.gain.value = 0.86;
    const breathLfo = ctx.createOscillator();
    breathLfo.type = 'sine';
    breathLfo.frequency.value = 0.065;
    const breathDepth = ctx.createGain();
    breathDepth.gain.value = 0.11;
    breathLfo.connect(breathDepth);
    breathDepth.connect(breathBus.gain);

    pink.connect(pinkLp);
    pinkLp.connect(pinkGain);
    pinkGain.connect(breathBus);

    brown.connect(brownLp);
    brownLp.connect(brownGain);
    brownGain.connect(breathBus);

    breathBus.connect(dest);
    pink.start();
    brown.start();
    breathLfo.start();

    nodes.push(pink, pinkLp, pinkGain, brown, brownLp, brownGain, breathBus, breathLfo, breathDepth);
    return () => this._disposeNodes(nodes);
  }

  /**
   * 14. 远雷闷响与深宵雨幕 — Soft muffled night rain + distant rolling low-end thunder
   */
  private _synthDistantThunder(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];
    let alive = true;
    let thunderTimer: number | null = null;

    const rain = this._loopNoise('pink', 0.96);
    const rainLp = ctx.createBiquadFilter();
    rainLp.type = 'lowpass';
    rainLp.frequency.value = 1100;
    const rainHp = ctx.createBiquadFilter();
    rainHp.type = 'highpass';
    rainHp.frequency.value = 180;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.28;
    rain.connect(rainHp);
    rainHp.connect(rainLp);
    rainLp.connect(rainGain);
    rainGain.connect(dest);
    rain.start();
    nodes.push(rain, rainHp, rainLp, rainGain);

    const triggerThunder = () => {
      if (!alive || !this.ctx) return;
      const now = ctx.currentTime;
      const dur = 4.2 + Math.random() * 2.8;
      const pan = this._createPanner((Math.random() * 2 - 1) * 0.55);
      const out = pan || dest;
      if (pan) pan.connect(dest);

      const rumble = ctx.createBufferSource();
      rumble.buffer = this.noiseBuffers!.brown;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(160, now);
      lp.frequency.exponentialRampToValueAtTime(62, now + dur);
      lp.Q.value = 1.2;

      const env = ctx.createGain();
      const peak = 0.28 + Math.random() * 0.18;
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.55);
      env.gain.linearRampToValueAtTime(peak * 0.65, now + 1.4);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      rumble.connect(lp);
      lp.connect(env);
      env.connect(out);
      rumble.start(now, Math.random() * 1.5, dur + 0.1);

      thunderTimer = window.setTimeout(triggerThunder, 8500 + Math.random() * 11000);
    };
    thunderTimer = window.setTimeout(triggerThunder, 2200);

    return () => {
      alive = false;
      if (thunderTimer) window.clearTimeout(thunderTimer);
      this._disposeNodes(nodes);
    };
  }

  /**
   * 15. 仲夏竹院虫鸣与晚风 — Warm summer night breeze + gentle stereo cricket chorus
   */
  private _synthNightCrickets(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];
    let alive = true;
    let chirpTimer: number | null = null;

    const air = this._loopNoise('pink', 0.92);
    const airLp = ctx.createBiquadFilter();
    airLp.type = 'lowpass';
    airLp.frequency.value = 480;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.14;
    air.connect(airLp);
    airLp.connect(airGain);
    airGain.connect(dest);
    air.start();
    nodes.push(air, airLp, airGain);

    const triggerChirp = () => {
      if (!alive || !this.ctx) return;
      const now = ctx.currentTime;
      const pan = this._createPanner((Math.random() * 2 - 1) * 0.72);
      const out = pan || dest;
      if (pan) pan.connect(dest);

      const baseFreq = 3850 + Math.random() * 480;
      const pulses = 3 + Math.floor(Math.random() * 2);
      for (let i = 0; i < pulses; i++) {
        const t = now + i * 0.068;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq, t);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.018, t + 0.01);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.052);
        osc.connect(env);
        env.connect(out);
        osc.start(t);
        osc.stop(t + 0.06);
      }
      chirpTimer = window.setTimeout(triggerChirp, 650 + Math.random() * 1450);
    };
    chirpTimer = window.setTimeout(triggerChirp, 400);

    return () => {
      alive = false;
      if (chirpTimer) window.clearTimeout(chirpTimer);
      this._disposeNodes(nodes);
    };
  }

  /**
   * 16. 溪谷潺潺流水 — Layered mountain brook flow + soft pebble water droplets
   */
  private _synthMountainStream(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];
    let alive = true;
    let bubbleTimer: number | null = null;

    const flow = this._loopNoise('pink', 1.06);
    const flowBp = ctx.createBiquadFilter();
    flowBp.type = 'bandpass';
    flowBp.frequency.value = 920;
    flowBp.Q.value = 0.58;
    const flowGain = ctx.createGain();
    flowGain.gain.value = 0.28;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.24;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 210;
    lfo.connect(lfoDepth);
    lfoDepth.connect(flowBp.frequency);
    flow.connect(flowBp);
    flowBp.connect(flowGain);
    flowGain.connect(dest);
    flow.start();
    lfo.start();
    nodes.push(flow, flowBp, flowGain, lfo, lfoDepth);

    const bed = this._loopNoise('brown', 0.9);
    const bedLp = ctx.createBiquadFilter();
    bedLp.type = 'lowpass';
    bedLp.frequency.value = 260;
    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.22;
    bed.connect(bedLp);
    bedLp.connect(bedGain);
    bedGain.connect(dest);
    bed.start();
    nodes.push(bed, bedLp, bedGain);

    const scheduleBubble = () => {
      if (!alive || !this.ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const pan = this._createPanner((Math.random() * 2 - 1) * 0.65);
      const startFreq = 580 + Math.random() * 680;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(startFreq * 1.42, now + 0.045);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.022 + Math.random() * 0.025, now + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      osc.connect(env);
      if (pan) {
        env.connect(pan);
        pan.connect(dest);
      } else {
        env.connect(dest);
      }
      osc.start(now);
      osc.stop(now + 0.07);
      bubbleTimer = window.setTimeout(scheduleBubble, 140 + Math.random() * 380);
    };
    scheduleBubble();

    return () => {
      alive = false;
      if (bubbleTimer) window.clearTimeout(bubbleTimer);
      this._disposeNodes(nodes);
    };
  }

  /**
   * 17. 绿皮卧铺夜行车厢 — Deep cozy cabin hum + slow lullaby rail clack
   */
  private _synthSleeperTrain(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];
    let alive = true;
    let clackTimer: number | null = null;

    const cabin = this._loopNoise('brown', 0.76);
    const cabinLp = ctx.createBiquadFilter();
    cabinLp.type = 'lowpass';
    cabinLp.frequency.value = 145;
    const cabinGain = ctx.createGain();
    cabinGain.gain.value = 0.44;
    cabin.connect(cabinLp);
    cabinLp.connect(cabinGain);
    cabinGain.connect(dest);
    cabin.start();
    nodes.push(cabin, cabinLp, cabinGain);

    const hush = this._loopNoise('pink', 0.9);
    const hushLp = ctx.createBiquadFilter();
    hushLp.type = 'lowpass';
    hushLp.frequency.value = 340;
    const hushGain = ctx.createGain();
    hushGain.gain.value = 0.14;
    hush.connect(hushLp);
    hushLp.connect(hushGain);
    hushGain.connect(dest);
    hush.start();
    nodes.push(hush, hushLp, hushGain);

    const triggerClack = (offset: number, pitch: number) => {
      if (!alive || !this.ctx) return;
      const now = ctx.currentTime + offset;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 210;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(110 * pitch, now);
      osc.frequency.exponentialRampToValueAtTime(44 * pitch, now + 0.085);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.11, now + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
      osc.connect(lp);
      lp.connect(env);
      env.connect(dest);
      osc.start(now);
      osc.stop(now + 0.12);
    };

    const scheduleRhythm = () => {
      if (!alive) return;
      triggerClack(0, 1.0);
      triggerClack(0.22, 0.9);
      triggerClack(0.72, 0.95);
      triggerClack(0.94, 0.86);
      clackTimer = window.setTimeout(scheduleRhythm, 2150 + Math.random() * 180);
    };
    scheduleRhythm();

    return () => {
      alive = false;
      if (clackTimer) window.clearTimeout(clackTimer);
      this._disposeNodes(nodes);
    };
  }

  /**
   * 18. 颂钵泛音与冥想呼吸 — Warm Tibetan singing bowl harmonics with gentle slow decay
   */
  private _synthSingingBowl(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];
    let alive = true;
    let bowlTimer: number | null = null;

    const room = this._loopNoise('pink', 0.88);
    const roomLp = ctx.createBiquadFilter();
    roomLp.type = 'lowpass';
    roomLp.frequency.value = 260;
    const roomGain = ctx.createGain();
    roomGain.gain.value = 0.08;
    room.connect(roomLp);
    roomLp.connect(roomGain);
    roomGain.connect(dest);
    room.start();
    nodes.push(room, roomLp, roomGain);

    const bowlNotes = [174.61, 196.0, 220.0, 261.63];
    const triggerBowl = () => {
      if (!alive || !this.ctx) return;
      const now = ctx.currentTime;
      const base = bowlNotes[Math.floor(Math.random() * bowlNotes.length)];
      const partials = [
        { freq: base, gain: 0.07, dur: 7.5 },
        { freq: base * 1.004, gain: 0.05, dur: 7.2 },
        { freq: base * 2.756, gain: 0.02, dur: 4.8 },
      ];
      partials.forEach((p) => {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(p.freq, now);
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(p.gain, now + 0.55);
        env.gain.exponentialRampToValueAtTime(0.0001, now + p.dur);
        osc.connect(env);
        env.connect(dest);
        osc.start(now);
        osc.stop(now + p.dur + 0.1);
      });
      bowlTimer = window.setTimeout(triggerBowl, 6400 + Math.random() * 4200);
    };
    triggerBowl();

    return () => {
      alive = false;
      if (bowlTimer) window.clearTimeout(bowlTimer);
      this._disposeNodes(nodes);
    };
  }

  /**
   * 19. 深夜海岸远涛 — Deep rolling ocean swell + soft surf foam wash
   */
  private _synthOceanNight(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];

    const swell = this._loopNoise('brown', 0.82);
    const swellLp = ctx.createBiquadFilter();
    swellLp.type = 'lowpass';
    swellLp.frequency.value = 320;
    const swellGain = ctx.createGain();
    swellGain.gain.value = 0.34;

    const tideLfo = ctx.createOscillator();
    tideLfo.type = 'sine';
    tideLfo.frequency.value = 0.095;
    const tideFreqDepth = ctx.createGain();
    tideFreqDepth.gain.value = 210;
    tideLfo.connect(tideFreqDepth);
    tideFreqDepth.connect(swellLp.frequency);

    const tideAmpDepth = ctx.createGain();
    tideAmpDepth.gain.value = 0.16;
    tideLfo.connect(tideAmpDepth);
    tideAmpDepth.connect(swellGain.gain);

    swell.connect(swellLp);
    swellLp.connect(swellGain);
    swellGain.connect(dest);
    swell.start();
    tideLfo.start();
    nodes.push(swell, swellLp, swellGain, tideLfo, tideFreqDepth, tideAmpDepth);

    const foam = this._loopNoise('pink', 0.96);
    const foamBp = ctx.createBiquadFilter();
    foamBp.type = 'bandpass';
    foamBp.frequency.value = 960;
    foamBp.Q.value = 0.7;
    const foamGain = ctx.createGain();
    foamGain.gain.value = 0.1;
    const foamLfo = ctx.createOscillator();
    foamLfo.type = 'sine';
    foamLfo.frequency.value = 0.095;
    const foamDepth = ctx.createGain();
    foamDepth.gain.value = 0.08;
    foamLfo.connect(foamDepth);
    foamDepth.connect(foamGain.gain);
    foam.connect(foamBp);
    foamBp.connect(foamGain);
    foamGain.connect(dest);
    foam.start();
    foamLfo.start();
    nodes.push(foam, foamBp, foamGain, foamLfo, foamDepth);

    return () => this._disposeNodes(nodes);
  }

  /**
   * 20. 松林露营篝火 — Forest night breeze + warm campfire bed + crisp pine crackles
   */
  private _synthCampfireWoods(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];
    let alive = true;
    let popTimer: number | null = null;

    const ember = this._loopNoise('brown', 0.85);
    const emberLp = ctx.createBiquadFilter();
    emberLp.type = 'lowpass';
    emberLp.frequency.value = 180;
    const emberGain = ctx.createGain();
    emberGain.gain.value = 0.36;
    ember.connect(emberLp);
    emberLp.connect(emberGain);
    emberGain.connect(dest);
    ember.start();
    nodes.push(ember, emberLp, emberGain);

    const pineWind = this._loopNoise('pink', 0.98);
    const windBp = ctx.createBiquadFilter();
    windBp.type = 'bandpass';
    windBp.frequency.value = 540;
    windBp.Q.value = 0.65;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.14;
    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.11;
    const windDepth = ctx.createGain();
    windDepth.gain.value = 0.06;
    windLfo.connect(windDepth);
    windDepth.connect(windGain.gain);
    pineWind.connect(windBp);
    windBp.connect(windGain);
    windGain.connect(dest);
    pineWind.start();
    windLfo.start();
    nodes.push(pineWind, windBp, windGain, windLfo, windDepth);

    const schedulePop = () => {
      if (!alive || !this.ctx) return;
      const now = ctx.currentTime;
      const burst = ctx.createBufferSource();
      burst.buffer = this.noiseBuffers!.white;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1800 + Math.random() * 3400;
      bp.Q.value = 2.0;
      const env = ctx.createGain();
      const peak = 0.09 + Math.random() * 0.14;
      const dur = 0.008 + Math.random() * 0.014;
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.0015);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      const pan = this._createPanner((Math.random() * 2 - 1) * 0.55);
      burst.connect(bp);
      bp.connect(env);
      if (pan) {
        env.connect(pan);
        pan.connect(dest);
      } else {
        env.connect(dest);
      }
      burst.start(now, Math.random() * 3.5, dur + 0.02);
      popTimer = window.setTimeout(schedulePop, 120 + Math.random() * 620);
    };
    schedulePop();

    return () => {
      alive = false;
      if (popTimer) window.clearTimeout(popTimer);
      this._disposeNodes(nodes);
    };
  }

  /**
   * 21. 午后咖啡馆轻敲键盘 — Cozy cafe low murmur + soft tactile mechanical typing bursts
   */
  private _synthKeyboardCafe(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];
    let alive = true;
    let typeTimer: number | null = null;

    const room = this._loopNoise('brown', 0.94);
    const roomBp = ctx.createBiquadFilter();
    roomBp.type = 'bandpass';
    roomBp.frequency.value = 340;
    roomBp.Q.value = 0.7;
    const roomGain = ctx.createGain();
    roomGain.gain.value = 0.2;
    room.connect(roomBp);
    roomBp.connect(roomGain);
    roomGain.connect(dest);
    room.start();
    nodes.push(room, roomBp, roomGain);

    const triggerKey = (isSpace = false) => {
      if (!alive || !this.ctx) return;
      const now = ctx.currentTime;
      const click = ctx.createBufferSource();
      click.buffer = this.noiseBuffers!.pink;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = isSpace ? 760 + Math.random() * 140 : 1450 + Math.random() * 780;
      bp.Q.value = 2.6;
      const env = ctx.createGain();
      const peak = isSpace ? 0.14 : 0.08 + Math.random() * 0.06;
      const dur = isSpace ? 0.036 : 0.022;
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.002);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      const pan = this._createPanner((Math.random() * 2 - 1) * 0.32);
      click.connect(bp);
      bp.connect(env);
      if (pan) {
        env.connect(pan);
        pan.connect(dest);
      } else {
        env.connect(dest);
      }
      click.start(now, Math.random() * 3.5, dur + 0.02);
    };

    let burstLeft = 6;
    const scheduleKey = () => {
      if (!alive) return;
      if (burstLeft <= 0) {
        burstLeft = 4 + Math.floor(Math.random() * 11);
        typeTimer = window.setTimeout(scheduleKey, 520 + Math.random() * 1350);
        return;
      }
      burstLeft -= 1;
      triggerKey(burstLeft === 0 || Math.random() < 0.14);
      typeTimer = window.setTimeout(scheduleKey, 85 + Math.random() * 115);
    };
    scheduleKey();

    return () => {
      alive = false;
      if (typeTimer) window.clearTimeout(typeTimer);
      this._disposeNodes(nodes);
    };
  }

  /**
   * 22. 雪夜孤窗寒风 — Soft resonant winter wind sweeping past attic windowpanes
   */
  private _synthSnowWind(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];

    const gust = this._loopNoise('pink', 0.92);
    const gustBp = ctx.createBiquadFilter();
    gustBp.type = 'bandpass';
    gustBp.frequency.value = 420;
    gustBp.Q.value = 2.8;
    const gustGain = ctx.createGain();
    gustGain.gain.value = 0.22;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.085;
    const lfoFreq = ctx.createGain();
    lfoFreq.gain.value = 220;
    lfo.connect(lfoFreq);
    lfoFreq.connect(gustBp.frequency);

    const lfoAmp = ctx.createGain();
    lfoAmp.gain.value = 0.11;
    lfo.connect(lfoAmp);
    lfoAmp.connect(gustGain.gain);

    gust.connect(gustBp);
    gustBp.connect(gustGain);
    gustGain.connect(dest);
    gust.start();
    lfo.start();
    nodes.push(gust, gustBp, gustGain, lfo, lfoFreq, lfoAmp);

    const sub = this._loopNoise('brown', 0.78);
    const subLp = ctx.createBiquadFilter();
    subLp.type = 'lowpass';
    subLp.frequency.value = 155;
    const subGain = ctx.createGain();
    subGain.gain.value = 0.26;
    sub.connect(subLp);
    subLp.connect(subGain);
    subGain.connect(dest);
    sub.start();
    nodes.push(sub, subLp, subGain);

    return () => this._disposeNodes(nodes);
  }

  /**
   * 23. 万米高空机舱棕噪 — Deep warm cruise-altitude brown noise cabin hum + gentle air vent
   */
  private _synthBrownNoiseCabin(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];

    const hull = this._loopNoise('brown', 0.72);
    const hullLp = ctx.createBiquadFilter();
    hullLp.type = 'lowpass';
    hullLp.frequency.value = 190;
    hullLp.Q.value = 0.85;
    const hullGain = ctx.createGain();
    hullGain.gain.value = 0.46;
    hull.connect(hullLp);
    hullLp.connect(hullGain);
    hullGain.connect(dest);
    hull.start();
    nodes.push(hull, hullLp, hullGain);

    const vent = this._loopNoise('pink', 0.94);
    const ventBp = ctx.createBiquadFilter();
    ventBp.type = 'bandpass';
    ventBp.frequency.value = 460;
    ventBp.Q.value = 0.7;
    const ventGain = ctx.createGain();
    ventGain.gain.value = 0.14;
    vent.connect(ventBp);
    ventBp.connect(ventGain);
    ventGain.connect(dest);
    vent.start();
    nodes.push(vent, ventBp, ventGain);

    const engineOsc = ctx.createOscillator();
    engineOsc.type = 'sine';
    engineOsc.frequency.value = 84;
    const engineGain = ctx.createGain();
    engineGain.gain.value = 0.032;
    engineOsc.connect(engineGain);
    engineGain.connect(dest);
    engineOsc.start();
    nodes.push(engineOsc, engineGain);

    return () => this._disposeNodes(nodes);
  }

  /**
   * 24. 山野帐篷听雨 — Warm muffled canvas rain pattering + gentle tent fabric breeze
   */
  private _synthRainOnTent(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];
    let alive = true;
    let patTimer: number | null = null;

    const rain = this._loopNoise('pink', 0.94);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1450;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 210;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.32;
    rain.connect(hp);
    hp.connect(lp);
    lp.connect(rainGain);
    rainGain.connect(dest);
    rain.start();
    nodes.push(rain, hp, lp, rainGain);

    const schedulePat = () => {
      if (!alive || !this.ctx) return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffers!.pink;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 340 + Math.random() * 480;
      bp.Q.value = 2.8;
      const env = ctx.createGain();
      const peak = 0.08 + Math.random() * 0.1;
      const dur = 0.025 + Math.random() * 0.03;
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.003);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      const pan = this._createPanner((Math.random() * 2 - 1) * 0.7);
      src.connect(bp);
      bp.connect(env);
      if (pan) {
        env.connect(pan);
        pan.connect(dest);
      } else {
        env.connect(dest);
      }
      src.start(now, Math.random() * 3.8, dur + 0.02);
      patTimer = window.setTimeout(schedulePat, 65 + Math.random() * 210);
    };
    schedulePat();

    return () => {
      alive = false;
      if (patTimer) window.clearTimeout(patTimer);
      this._disposeNodes(nodes);
    };
  }

  /**
   * 25. 山居竹风铃与竹叶风 — Soft bamboo grove rustle + hollow wooden bamboo chime knocks
   */
  private _synthBambooWindChime(dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const nodes: AudioNode[] = [];
    let alive = true;
    let chimeTimer: number | null = null;

    const leaves = this._loopNoise('pink', 1.02);
    const leavesBp = ctx.createBiquadFilter();
    leavesBp.type = 'bandpass';
    leavesBp.frequency.value = 880;
    leavesBp.Q.value = 0.8;
    const leavesGain = ctx.createGain();
    leavesGain.gain.value = 0.15;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.06;
    lfo.connect(lfoDepth);
    lfoDepth.connect(leavesGain.gain);
    leaves.connect(leavesBp);
    leavesBp.connect(leavesGain);
    leavesGain.connect(dest);
    leaves.start();
    lfo.start();
    nodes.push(leaves, leavesBp, leavesGain, lfo, lfoDepth);

    const bambooNotes = [246.94, 293.66, 329.63, 392.0, 440.0];
    const triggerKnock = (offset = 0) => {
      if (!alive || !this.ctx) return;
      const now = ctx.currentTime + offset;
      const f = bambooNotes[Math.floor(Math.random() * bambooNotes.length)];
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f * 1.04, now);
      osc.frequency.exponentialRampToValueAtTime(f, now + 0.045);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = f * 2.2;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.09, now + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      const pan = this._createPanner((Math.random() * 2 - 1) * 0.6);
      osc.connect(lp);
      lp.connect(env);
      if (pan) {
        env.connect(pan);
        pan.connect(dest);
      } else {
        env.connect(dest);
      }
      osc.start(now);
      osc.stop(now + 0.46);
    };

    const scheduleBamboo = () => {
      if (!alive) return;
      triggerKnock(0);
      if (Math.random() < 0.6) triggerKnock(0.24 + Math.random() * 0.22);
      if (Math.random() < 0.3) triggerKnock(0.58 + Math.random() * 0.25);
      chimeTimer = window.setTimeout(scheduleBamboo, 2200 + Math.random() * 4200);
    };
    chimeTimer = window.setTimeout(scheduleBamboo, 800);

    return () => {
      alive = false;
      if (chimeTimer) window.clearTimeout(chimeTimer);
      this._disposeNodes(nodes);
    };
  }

  private _disposeNodes(nodes: AudioNode[]): void {
    for (const n of nodes) {
      try {
        if ('stop' in n && typeof (n as OscillatorNode).stop === 'function') {
          (n as OscillatorNode).stop();
        }
      } catch {
        // ignore
      }
      try {
        n.disconnect();
      } catch {
        // ignore
      }
    }
  }
}
