/**
 * 角落留声机 · 纯 Web Audio API 实时程序化声景引擎
 * LivingSoundscapeEngine — Zero external audio dependencies.
 * Synthesizes 8 rich procedural ambient soundscapes + supports looping custom recordings,
 * multi-track mixing, smooth fade ramps, and real-time AnalyserNode telemetry.
 */

(function (global) {
  'use strict';

  class LivingSoundscapeEngine {
    constructor() {
      this.ctx = null;
      this.masterBus = null;
      this.masterGain = null;
      this.muteGain = null;
      this.compressor = null;
      this.analyser = null;

      this.noiseBuffers = null;
      this.tracks = new Map(); // trackId -> { volume, active, gainNode, stopFn }
      this.customBuffers = new Map(); // trackId -> AudioBuffer
      this.customSources = new Map(); // trackId -> dataUrl or ArrayBuffer (lazy decode)

      this.masterVolume = 0.8;
      this.isMuted = false;
      this.timeDomainBuffer = null;
      this.frequencyBuffer = null;
    }

    /**
     * Ensure AudioContext is created and resumed cleanly on user gesture.
     */
    async ensureContext() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) {
          throw new Error('当前浏览器不支持 Web Audio API');
        }
        this.ctx = new AudioCtx();

        this.masterBus = this.ctx.createGain();
        this.masterBus.gain.value = 1.0;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.masterVolume;

        this.muteGain = this.ctx.createGain();
        this.muteGain.gain.value = this.isMuted ? 0.0 : 1.0;

        // Gentle studio compressor to keep multi-track mixes warm and clip-free
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -14;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 3.5;
        this.compressor.attack.value = 0.008;
        this.compressor.release.value = 0.22;

        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 2048;
        this.analyser.smoothingTimeConstant = 0.82;

        this.masterBus.connect(this.masterGain);
        this.masterGain.connect(this.muteGain);
        this.muteGain.connect(this.compressor);
        this.compressor.connect(this.analyser);
        this.analyser.connect(this.ctx.destination);

        this.timeDomainBuffer = new Uint8Array(this.analyser.fftSize);
        this.frequencyBuffer = new Uint8Array(this.analyser.frequencyBinCount);

        this.noiseBuffers = this._createNoiseBuffers(this.ctx);
      }

      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      return this.ctx;
    }

    /**
     * Pre-generate seamlessly loopable White, Pink, and Brown noise buffers (5s stereo).
     */
    _createNoiseBuffers(ctx) {
      const sampleRate = ctx.sampleRate;
      const duration = 5;
      const length = sampleRate * duration;
      const fadeSamples = Math.floor(sampleRate * 0.15);

      const makeBuffer = (generatorFn) => {
        const buffer = ctx.createBuffer(2, length, sampleRate);
        for (let ch = 0; ch < 2; ch++) {
          const data = buffer.getChannelData(ch);
          generatorFn(data, length);
          // Crossfade edges for click-free looping
          for (let i = 0; i < fadeSamples; i++) {
            const t = i / fadeSamples;
            const endIdx = length - fadeSamples + i;
            data[endIdx] = data[endIdx] * (1 - t) + data[i] * t;
          }
        }
        return buffer;
      };

      const white = makeBuffer((data, len) => {
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      });

      // Paul Kellet's refined Pink Noise filter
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

      // Warm Brown Noise (leaky integrator)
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

    /**
     * Helper: create a looping BufferSource from one of the pre-generated noise buffers.
     */
    _loopNoise(type, playbackRate = 1.0) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffers[type];
      src.loop = true;
      src.playbackRate.value = playbackRate;
      return src;
    }

    /**
     * Helper: create a StereoPannerNode with graceful mono GainNode fallback.
     */
    _createPanner(initialPan = 0) {
      if (typeof this.ctx.createStereoPanner === 'function') {
        const panner = this.ctx.createStereoPanner();
        panner.pan.value = initialPan;
        return panner;
      }
      const fallback = this.ctx.createGain();
      fallback.pan = { value: initialPan };
      return fallback;
    }

    /**
     * Register a custom recorded/uploaded audio source (Data URL or ArrayBuffer) for lazy decoding.
     */
    registerCustomAudio(trackId, dataUrl) {
      this.customSources.set(trackId, dataUrl);
      this.customBuffers.delete(trackId);
    }

    /**
     * Remove custom track resources completely.
     */
    removeCustomTrack(trackId) {
      this.stopTrack(trackId);
      this.customSources.delete(trackId);
      this.customBuffers.delete(trackId);
    }

    /**
     * Decode a stored custom track into an AudioBuffer on demand.
     */
    async _getCustomBuffer(trackId) {
      if (this.customBuffers.has(trackId)) {
        return this.customBuffers.get(trackId);
      }
      const source = this.customSources.get(trackId);
      if (!source) {
        throw new Error(`找不到自定义音频源: ${trackId}`);
      }
      const ctx = await this.ensureContext();
      let arrayBuffer;
      if (source instanceof ArrayBuffer) {
        arrayBuffer = source.slice(0);
      } else if (typeof source === 'string') {
        const res = await fetch(source);
        arrayBuffer = await res.arrayBuffer();
      } else if (source instanceof Blob) {
        arrayBuffer = await source.arrayBuffer();
      } else {
        throw new Error('不支持的音频源格式');
      }
      const decoded = await ctx.decodeAudioData(arrayBuffer);
      this.customBuffers.set(trackId, decoded);
      return decoded;
    }

    /**
     * Start or update a track at the given normalized volume (0..1).
     */
    async setTrackState(trackId, active, volume = 0.6) {
      const clampedVol = Math.max(0, Math.min(1, Number(volume) || 0));

      if (!active || clampedVol <= 0.001) {
        this.stopTrack(trackId);
        return;
      }

      const ctx = await this.ensureContext();
      // Restore master gain if a previous timer fade-out left it at 0
      if (this.masterGain.gain.value < 0.005 && this.masterVolume > 0) {
        this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
        this.masterGain.gain.setTargetAtTime(this.masterVolume, ctx.currentTime, 0.12);
      }

      const existing = this.tracks.get(trackId);
      if (existing && existing.active) {
        existing.volume = clampedVol;
        existing.gainNode.gain.setTargetAtTime(clampedVol, ctx.currentTime, 0.08);
        return;
      }

      // Build track channel gain and fade in smoothly
      const trackGain = ctx.createGain();
      trackGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      trackGain.connect(this.masterBus);

      let stopFn = null;
      if (this.customSources.has(trackId)) {
        stopFn = await this._buildCustomTrack(trackId, trackGain);
      } else {
        stopFn = this._buildProceduralTrack(trackId, trackGain);
      }

      if (!stopFn) {
        trackGain.disconnect();
        return;
      }

      trackGain.gain.setTargetAtTime(clampedVol, ctx.currentTime, 0.25);

      this.tracks.set(trackId, {
        active: true,
        volume: clampedVol,
        gainNode: trackGain,
        stopFn
      });
    }

    /**
     * Smoothly stop a single track and dispose all audio nodes & timers.
     */
    stopTrack(trackId) {
      const entry = this.tracks.get(trackId);
      if (!entry) return;

      this.tracks.delete(trackId);
      const { gainNode, stopFn } = entry;

      if (this.ctx && gainNode) {
        const now = this.ctx.currentTime;
        try {
          gainNode.gain.cancelScheduledValues(now);
          gainNode.gain.setTargetAtTime(0.0001, now, 0.12);
        } catch (_) {
          // Ignore parameter scheduling errors during teardown
        }
        global.setTimeout(() => {
          try {
            if (typeof stopFn === 'function') stopFn();
          } catch (_) {
            // Safe cleanup
          }
          try {
            gainNode.disconnect();
          } catch (_) {
            // Safe cleanup
          }
        }, 420);
      } else if (typeof stopFn === 'function') {
        stopFn();
      }
    }

    /**
     * Stop all active tracks immediately with smooth ramp.
     */
    stopAll() {
      const ids = Array.from(this.tracks.keys());
      for (const id of ids) {
        this.stopTrack(id);
      }
    }

    /**
     * Master volume control (0..1).
     */
    setMasterVolume(vol) {
      this.masterVolume = Math.max(0, Math.min(1, Number(vol) || 0));
      if (this.ctx && this.masterGain) {
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.06);
      }
    }

    /**
     * Toggle or set master mute without losing individual track states.
     */
    setMuted(muted) {
      this.isMuted = Boolean(muted);
      if (this.ctx && this.muteGain) {
        this.muteGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.muteGain.gain.setTargetAtTime(this.isMuted ? 0.0 : 1.0, this.ctx.currentTime, 0.08);
      }
    }

    /**
     * Gentle fade-out used by the Focus/Sleep timer before stopping all tracks.
     */
    fadeOutAndStop(durationSeconds = 6, onComplete) {
      if (!this.ctx || !this.masterGain || this.tracks.size === 0) {
        this.stopAll();
        if (typeof onComplete === 'function') onComplete();
        return;
      }

      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSeconds);

      global.setTimeout(() => {
        this.stopAll();
        // Restore master gain target quietly for next session
        if (this.ctx && this.masterGain) {
          this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
          this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
        }
        if (typeof onComplete === 'function') onComplete();
      }, durationSeconds * 1000 + 250);
    }

    /**
     * Return active track count.
     */
    getActiveCount() {
      return this.tracks.size;
    }

    /**
     * Real-time visualizer telemetry from AnalyserNode.
     */
    getVisualizerData() {
      if (!this.analyser || !this.timeDomainBuffer || !this.frequencyBuffer) {
        return { timeDomain: null, frequency: null, db: -Infinity };
      }
      this.analyser.getByteTimeDomainData(this.timeDomainBuffer);
      this.analyser.getByteFrequencyData(this.frequencyBuffer);

      // Compute RMS dB level
      let sumSquares = 0;
      const len = this.timeDomainBuffer.length;
      for (let i = 0; i < len; i++) {
        const normalized = (this.timeDomainBuffer[i] - 128) / 128;
        sumSquares += normalized * normalized;
      }
      const rms = Math.sqrt(sumSquares / len);
      const db = rms > 0.0002 ? 20 * Math.log10(rms) : -Infinity;

      return {
        timeDomain: this.timeDomainBuffer,
        frequency: this.frequencyBuffer,
        db
      };
    }

    /* ========================================================================
       Custom Looping Track Builder
       ======================================================================== */
    async _buildCustomTrack(trackId, dest) {
      const buffer = await this._getCustomBuffer(trackId);
      const ctx = this.ctx;

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      // Gentle warm high-shelf trim so mic recordings sit smoothly in the mix
      const warmth = ctx.createBiquadFilter();
      warmth.type = 'lowpass';
      warmth.frequency.value = 12000;

      const trim = ctx.createGain();
      trim.gain.value = 0.85;

      src.connect(warmth);
      warmth.connect(trim);
      trim.connect(dest);
      src.start();

      return () => {
        try { src.stop(); } catch (_) {}
        try { src.disconnect(); } catch (_) {}
        try { warmth.disconnect(); } catch (_) {}
        try { trim.disconnect(); } catch (_) {}
      };
    }

    /* ========================================================================
       Procedural Soundscape Synthesizers (8 Bespoke Acoustic Worlds)
       ======================================================================== */
    _buildProceduralTrack(trackId, dest) {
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
        default:
          return null;
      }
    }

    /**
     * 1. 阳台雨打铁皮 — Filtered pink rain sheet + brown rumble + resonant tin-roof raindrops
     */
    _synthBalconyRain(dest) {
      const ctx = this.ctx;
      const nodes = [];
      let alive = true;
      let timerId = null;

      // Steady rain sheet on awning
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

      // Distant atmospheric low rain fullness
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

      // Stochastic tin-awning raindrop plinks
      const scheduleDrop = () => {
        if (!alive || !this.ctx) return;
        const now = ctx.currentTime;

        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        const pan = this._createPanner();

        // Galvanized tin resonance frequencies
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

        pan.pan.value = (Math.random() * 2 - 1) * 0.72;

        osc.connect(filter);
        filter.connect(env);
        env.connect(pan);
        pan.connect(dest);

        osc.start(now);
        osc.stop(now + decay + 0.02);

        timerId = global.setTimeout(scheduleDrop, 75 + Math.random() * 290);
      };
      scheduleDrop();

      return () => {
        alive = false;
        if (timerId) global.clearTimeout(timerId);
        this._disposeNodes(nodes);
      };
    }

    /**
     * 2. 早餐店蒸汽与杯盏 — Warm breathing bamboo steamer hiss + cozy murmur + delicate porcelain clinks
     */
    _synthBreakfastSteam(dest) {
      const ctx = this.ctx;
      const nodes = [];
      let alive = true;
      let timerId = null;

      // Steamer hiss modulated by slow breath LFO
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

      // Warm morning kitchen / boiling pot bed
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

      // Occasional porcelain cup & spoon clinks
      const triggerClink = (delayOffset = 0) => {
        if (!alive || !this.ctx) return;
        const now = ctx.currentTime + delayOffset;
        const baseFreq = 2250 + Math.random() * 1450;
        const pan = this._createPanner();
        pan.pan.value = (Math.random() * 2 - 1) * 0.65;
        pan.connect(dest);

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
          env.connect(pan);
          osc.start(now);
          osc.stop(now + dur + 0.02);
        });
      };

      const scheduleClink = () => {
        if (!alive) return;
        triggerClink(0);
        // Occasionally produce a soft double-tap like a ceramic spoon resting on a bowl
        if (Math.random() < 0.42) {
          triggerClink(0.14 + Math.random() * 0.12);
        }
        timerId = global.setTimeout(scheduleClink, 2400 + Math.random() * 4400);
      };
      timerId = global.setTimeout(scheduleClink, 900);

      return () => {
        alive = false;
        if (timerId) global.clearTimeout(timerId);
        this._disposeNodes(nodes);
      };
    }

    /**
     * 3. 深夜末班地铁过弯 — Deep carriage rhythm + sweeping tunnel wind + periodic rail-joint clacks
     */
    _synthLateSubway(dest) {
      const ctx = this.ctx;
      const nodes = [];
      let alive = true;
      let timerId = null;

      // Deep rolling railbed rumble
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

      // Subtle warm traction motor drone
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

      // Tunnel wind rush with slow curve sweep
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

      // Periodic rail joint double-beat ("ka-da ... ka-da")
      const triggerJoint = (offsetSec, pitchScale) => {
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
        // Subtle soft rail-curve harmonic sigh occasionally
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
        timerId = global.setTimeout(scheduleRailBeat, 1320 + Math.random() * 190);
      };
      scheduleRailBeat();

      return () => {
        alive = false;
        if (timerId) global.clearTimeout(timerId);
        this._disposeNodes(nodes);
      };
    }

    /**
     * 4. 午后老式风扇与蝉鸣 — Oscillating desk-fan airflow + pan sweep + silky distant cicadas
     */
    _synthAfternoonFan(dest) {
      const ctx = this.ctx;
      const nodes = [];

      // Vintage fan airflow + soft motor hum
      const fanAir = this._loopNoise('brown', 1.05);
      const fanLp = ctx.createBiquadFilter();
      fanLp.type = 'lowpass';
      fanLp.frequency.value = 265;
      fanLp.Q.value = 0.7;

      const motor = ctx.createOscillator();
      motor.type = 'sine';
      motor.frequency.value = 96;
      const motorGain = ctx.createGain();
      motorGain.gain.value = 0.04;

      const fanMix = ctx.createGain();
      fanMix.gain.value = 0.34;

      // Blade whoosh flutter (~5.6 Hz)
      const flutterLfo = ctx.createOscillator();
      flutterLfo.type = 'sine';
      flutterLfo.frequency.value = 5.6;
      const flutterDepth = ctx.createGain();
      flutterDepth.gain.value = 0.04;
      flutterLfo.connect(flutterDepth);
      flutterDepth.connect(fanMix.gain);

      // Slow oscillating head sweep (pan + subtle volume contour)
      const oscPan = this._createPanner();
      const sweepLfo = ctx.createOscillator();
      sweepLfo.type = 'sine';
      sweepLfo.frequency.value = 0.135;
      const panDepth = ctx.createGain();
      panDepth.gain.value = 0.58;
      if (oscPan.pan && typeof oscPan.pan.setValueAtTime === 'function') {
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
      fanMix.connect(oscPan);
      oscPan.connect(dest);

      fanAir.start();
      motor.start();
      flutterLfo.start();
      sweepLfo.start();
      nodes.push(
        fanAir, fanLp, motor, motorGain, fanMix,
        flutterLfo, flutterDepth, oscPan, sweepLfo, panDepth, sweepVolDepth
      );

      // Distant warm summer cicada shimmer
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
      shimmerLfo.type = 'sine';
      shimmerLfo.frequency.value = 13.5;
      const shimmerDepth = ctx.createGain();
      shimmerDepth.gain.value = 0.011;
      shimmerLfo.connect(shimmerDepth);
      shimmerDepth.connect(cicadaGain.gain);

      const swellLfo = ctx.createOscillator();
      swellLfo.type = 'sine';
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
      nodes.push(
        cicadaNoise, cicadaBp1, cicadaBp2, cicadaGain,
        shimmerLfo, shimmerDepth, swellLfo, swellDepth
      );

      return () => {
        this._disposeNodes(nodes);
      };
    }

    /**
     * 5. 冬夜炉火噼啪 — Deep hearth rumble + warm flame breath + crisp wood crackles & ember pops
     */
    _synthWinterHearth(dest) {
      const ctx = this.ctx;
      const nodes = [];
      let alive = true;
      let timerId = null;

      // Deep firebox rumble with gentle flickering
      const rumble = this._loopNoise('brown', 0.88);
      const rumbleLp = ctx.createBiquadFilter();
      rumbleLp.type = 'lowpass';
      rumbleLp.frequency.value = 148;
      const rumbleGain = ctx.createGain();
      rumbleGain.gain.value = 0.4;

      const flickerLfo = ctx.createOscillator();
      flickerLfo.type = 'sine';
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

      // Soft flame rush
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

      // Stochastic crisp wood crackles & warm ember pops
      const scheduleCrackle = () => {
        if (!alive || !this.ctx) return;
        const now = ctx.currentTime;
        const isDeepPop = Math.random() < 0.22;

        const burst = ctx.createBufferSource();
        burst.buffer = this.noiseBuffers.white;
        const offset = Math.random() * 3.5;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = isDeepPop
          ? 650 + Math.random() * 450
          : 2300 + Math.random() * 3200;
        filter.Q.value = isDeepPop ? 2.2 : 1.8;

        const env = ctx.createGain();
        const peak = isDeepPop
          ? 0.14 + Math.random() * 0.14
          : 0.08 + Math.random() * 0.16;
        const dur = isDeepPop ? 0.028 : 0.007 + Math.random() * 0.011;

        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(peak, now + 0.0012);
        env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        const pan = this._createPanner();
        pan.pan.value = (Math.random() * 2 - 1) * 0.65;

        burst.connect(filter);
        filter.connect(env);
        env.connect(pan);
        pan.connect(dest);

        burst.start(now, offset, dur + 0.015);

        timerId = global.setTimeout(scheduleCrackle, 90 + Math.random() * 560);
      };
      scheduleCrackle();

      return () => {
        alive = false;
        if (timerId) global.clearTimeout(timerId);
        this._disposeNodes(nodes);
      };
    }

    /**
     * 6. 图书馆翻书与旧钟 — Quiet wooden room air + warm 1Hz pendulum tick-tock + gentle paper page turns
     */
    _synthLibraryClock(dest) {
      const ctx = this.ctx;
      const nodes = [];
      let alive = true;
      let clockInterval = null;
      let pageTimer = null;
      let isTick = true;

      // Archival quiet room tone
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

      // Warm wooden pendulum clock (1Hz)
      const playPendulum = () => {
        if (!alive || !this.ctx) return;
        const now = ctx.currentTime;
        const freq = isTick ? 840 : 655;
        isTick = !isTick;

        // Soft wooden knock via bandpass noise impulse + warm sine resonance
        const clickSrc = ctx.createBufferSource();
        clickSrc.buffer = this.noiseBuffers.pink;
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

        const pan = this._createPanner();
        pan.pan.value = isTick ? -0.14 : 0.14;

        clickSrc.connect(woodBp);
        woodBp.connect(env);
        env.connect(pan);
        bodyOsc.connect(bodyEnv);
        bodyEnv.connect(pan);
        pan.connect(dest);

        clickSrc.start(now, Math.random() * 2.5, 0.06);
        bodyOsc.start(now);
        bodyOsc.stop(now + 0.05);
      };

      playPendulum();
      clockInterval = global.setInterval(playPendulum, 1000);

      // Occasional delicate archival page turn rustle
      const schedulePageTurn = () => {
        if (!alive || !this.ctx) return;
        const now = ctx.currentTime;
        const dur = 0.28 + Math.random() * 0.16;

        const paper = ctx.createBufferSource();
        paper.buffer = this.noiseBuffers.pink;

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

        const pan = this._createPanner();
        pan.pan.value = (Math.random() * 2 - 1) * 0.45;

        paper.connect(bp);
        bp.connect(env);
        env.connect(pan);
        pan.connect(dest);

        paper.start(now, Math.random() * 2.8, dur + 0.04);
        pageTimer = global.setTimeout(schedulePageTurn, 4800 + Math.random() * 6800);
      };
      pageTimer = global.setTimeout(schedulePageTurn, 2600);

      return () => {
        alive = false;
        if (clockInterval) global.clearInterval(clockInterval);
        if (pageTimer) global.clearTimeout(pageTimer);
        this._disposeNodes(nodes);
      };
    }

    /**
     * 7. 黄昏江边微浪 — Dual slow-LFO tidal filter/amplitude swells + deep river undertone
     */
    _synthDuskRiver(dest) {
      const ctx = this.ctx;
      const nodes = [];

      // Primary rolling wave swell (~9.5s cycle)
      const wave1 = this._loopNoise('pink', 1.0);
      const lp1 = ctx.createBiquadFilter();
      lp1.type = 'lowpass';
      lp1.frequency.value = 620;
      lp1.Q.value = 0.8;

      const gain1 = ctx.createGain();
      gain1.gain.value = 0.24;

      const lfo1 = ctx.createOscillator();
      lfo1.type = 'sine';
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

      // Secondary offset shore shimmer (~13.8s cycle)
      const wave2 = this._loopNoise('white', 0.96);
      const bp2 = ctx.createBiquadFilter();
      bp2.type = 'bandpass';
      bp2.frequency.value = 820;
      bp2.Q.value = 0.85;

      const gain2 = ctx.createGain();
      gain2.gain.value = 0.065;

      const lfo2 = ctx.createOscillator();
      lfo2.type = 'sine';
      lfo2.frequency.value = 0.072;
      const lfo2Amp = ctx.createGain();
      lfo2Amp.gain.value = 0.048;
      lfo2.connect(lfo2Amp);
      lfo2Amp.connect(gain2.gain);

      const pan2 = this._createPanner();
      const lfo2Pan = ctx.createGain();
      lfo2Pan.gain.value = 0.35;
      if (pan2.pan && typeof pan2.pan.setValueAtTime === 'function') {
        lfo2.connect(lfo2Pan);
        lfo2Pan.connect(pan2.pan);
      }

      wave2.connect(bp2);
      bp2.connect(gain2);
      gain2.connect(pan2);
      pan2.connect(dest);
      wave2.start();
      lfo2.start();
      nodes.push(wave2, bp2, gain2, lfo2, lfo2Amp, pan2, lfo2Pan);

      // Deep serene river undertone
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

      return () => {
        this._disposeNodes(nodes);
      };
    }

    /**
     * 8. 凌晨便利店微鸣 — Warm refrigerator harmonic hum + soft fan air + occasional gentle door chime
     */
    _synthMidnightKonbini(dest) {
      const ctx = this.ctx;
      const nodes = [];
      let alive = true;
      let timerId = null;

      // Warm compressor harmonic cluster (60Hz / 120Hz / 180Hz)
      const harmonics = [
        { freq: 60, gain: 0.075, type: 'sine' },
        { freq: 120, gain: 0.036, type: 'sine' },
        { freq: 180, gain: 0.014, type: 'triangle' }
      ];

      const humLp = ctx.createBiquadFilter();
      humLp.type = 'lowpass';
      humLp.frequency.value = 260;
      humLp.connect(dest);
      nodes.push(humLp);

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

      // Soft chilled beverage cabinet air circulation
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

      // Occasional warm automatic-door pentatonic bell chime
      const playDoorChime = () => {
        if (!alive || !this.ctx) return;
        const now = ctx.currentTime;
        // Soft warm 4-note chordal melody (E5 -> C5 -> G4 -> C5)
        const notes = [659.25, 523.25, 392.0, 523.25];
        const chimeLp = ctx.createBiquadFilter();
        chimeLp.type = 'lowpass';
        chimeLp.frequency.value = 1950;

        const pan = this._createPanner();
        pan.pan.value = 0.28;
        chimeLp.connect(pan);
        pan.connect(dest);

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

        timerId = global.setTimeout(playDoorChime, 11500 + Math.random() * 9500);
      };

      timerId = global.setTimeout(playDoorChime, 3200);

      return () => {
        alive = false;
        if (timerId) global.clearTimeout(timerId);
        this._disposeNodes(nodes);
      };
    }

    _disposeNodes(nodes) {
      for (const n of nodes) {
        try {
          if (typeof n.stop === 'function') n.stop();
        } catch (_) {}
        try {
          if (typeof n.disconnect === 'function') n.disconnect();
        } catch (_) {}
      }
    }
  }

  global.LivingSoundscapeEngine = LivingSoundscapeEngine;
})(typeof window !== 'undefined' ? window : globalThis);
