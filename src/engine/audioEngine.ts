import { CustomSfxAsset, MusicPresetId, SfxId, StoryProject } from '../types/story';

class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private voiceAnalyser: AnalyserNode | null = null;
  private recordDest: MediaStreamAudioDestinationNode | null = null;

  private musicTimer: number | null = null;
  private musicStep = 0;
  private currentPreset: MusicPresetId = 'morning_acoustic';
  private musicVol = 0.65;
  private sfxVol = 0.55;
  private isPlaying = false;

  private customMusicEl: HTMLAudioElement | null = null;
  private customMusicNode: MediaElementAudioSourceNode | null = null;
  private customMusicUrl: string | null = null;

  private voiceEl: HTMLAudioElement | null = null;
  private voiceNode: MediaElementAudioSourceNode | null = null;
  private voiceUrl: string | null = null;

  private customSfxBuffers = new Map<string, AudioBuffer>();
  private analyserData = new Uint8Array(64);

  ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1;
      this.masterGain.connect(this.ctx.destination);

      this.recordDest = this.ctx.createMediaStreamDestination();
      this.masterGain.connect(this.recordDest);

      this.voiceGain = this.ctx.createGain();
      this.voiceGain.gain.value = 1;
      this.voiceAnalyser = this.ctx.createAnalyser();
      this.voiceAnalyser.fftSize = 128;
      this.voiceGain.connect(this.voiceAnalyser);
      this.voiceAnalyser.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVol * 0.45;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVol * 0.85;
      this.sfxGain.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  getRecordingStream(): MediaStream | null {
    this.ensureContext();
    return this.recordDest?.stream ?? null;
  }

  setMusicVolume(vol: number) {
    this.musicVol = Math.max(0, Math.min(1, vol));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicVol * 0.45, this.ctx.currentTime, 0.04);
    }
  }

  setSfxVolume(vol: number) {
    this.sfxVol = Math.max(0, Math.min(1, vol));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVol * 0.85, this.ctx.currentTime, 0.04);
    }
  }

  getVoiceLevel(fallbackSpeaking: boolean, timeSec: number): number {
    if (this.voiceAnalyser && this.voiceEl && !this.voiceEl.paused && !this.voiceEl.ended) {
      this.voiceAnalyser.getByteFrequencyData(this.analyserData);
      let sum = 0;
      for (let i = 0; i < 24; i++) sum += this.analyserData[i];
      const norm = sum / (24 * 255);
      return Math.min(1, norm * 2.1);
    }
    // Gentle animated cadence when previewing without uploaded voice track
    if (fallbackSpeaking) {
      return Math.max(0, Math.sin(timeSec * 14) * 0.45 + Math.sin(timeSec * 7.3) * 0.35 + 0.25);
    }
    return 0;
  }

  attachVoice(url: string | null) {
    if (this.voiceUrl === url) return;
    if (this.voiceEl) {
      this.voiceEl.pause();
      this.voiceEl.src = '';
    }
    if (this.voiceNode) {
      try {
        this.voiceNode.disconnect();
      } catch {
        // ignore
      }
      this.voiceNode = null;
    }
    this.voiceUrl = url;
    if (!url) {
      this.voiceEl = null;
      return;
    }

    const ctx = this.ensureContext();
    const el = new Audio(url);
    el.crossOrigin = 'anonymous';
    el.preload = 'auto';
    const node = ctx.createMediaElementSource(el);
    node.connect(this.voiceGain!);
    this.voiceEl = el;
    this.voiceNode = node;
  }

  attachCustomMusic(url: string | null) {
    if (this.customMusicUrl === url) return;
    if (this.customMusicEl) {
      this.customMusicEl.pause();
      this.customMusicEl.src = '';
    }
    if (this.customMusicNode) {
      try {
        this.customMusicNode.disconnect();
      } catch {
        // ignore
      }
      this.customMusicNode = null;
    }
    this.customMusicUrl = url;
    if (!url) {
      this.customMusicEl = null;
      return;
    }

    const ctx = this.ensureContext();
    const el = new Audio(url);
    el.crossOrigin = 'anonymous';
    el.loop = true;
    el.preload = 'auto';
    const node = ctx.createMediaElementSource(el);
    node.connect(this.musicGain!);
    this.customMusicEl = el;
    this.customMusicNode = node;
  }

  setMusicPreset(preset: MusicPresetId) {
    this.currentPreset = preset;
    if (this.isPlaying) {
      this.stopMusicLoop();
      if (!this.customMusicEl && preset !== 'none') {
        this.startMusicLoop();
      }
    }
  }

  startPlayback(atTimeSec: number) {
    this.ensureContext();
    this.isPlaying = true;

    if (this.voiceEl) {
      try {
        if (Math.abs(this.voiceEl.currentTime - atTimeSec) > 0.15) {
          this.voiceEl.currentTime = Math.min(atTimeSec, Math.max(0, (this.voiceEl.duration || 999) - 0.05));
        }
        this.voiceEl.play().catch(() => {});
      } catch {
        // ignore
      }
    }

    if (this.customMusicEl) {
      this.customMusicEl.currentTime = atTimeSec % (this.customMusicEl.duration || 60);
      this.customMusicEl.play().catch(() => {});
    } else if (this.currentPreset !== 'none') {
      this.startMusicLoop();
    }
  }

  seek(timeSec: number) {
    if (this.voiceEl && Number.isFinite(this.voiceEl.duration)) {
      this.voiceEl.currentTime = Math.max(0, Math.min(this.voiceEl.duration, timeSec));
    }
  }

  stopPlayback() {
    this.isPlaying = false;
    this.stopMusicLoop();
    if (this.voiceEl) {
      this.voiceEl.pause();
    }
    if (this.customMusicEl) {
      this.customMusicEl.pause();
    }
  }

  private stopMusicLoop() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private startMusicLoop() {
    this.stopMusicLoop();
    this.musicStep = 0;

    const schedules: Record<
      Exclude<MusicPresetId, 'none'>,
      { bpm: number; notes: number[]; bass: number[]; type: OscillatorType; decay: number }
    > = {
      morning_acoustic: {
        bpm: 112,
        notes: [523.25, 659.25, 783.99, 659.25, 587.33, 739.99, 880.0, 739.99, 493.88, 659.25, 783.99, 659.25, 523.25, 659.25, 783.99, 1046.5],
        bass: [130.81, 146.83, 123.47, 130.81],
        type: 'triangle',
        decay: 0.42,
      },
      playful_folk: {
        bpm: 126,
        notes: [392.0, 493.88, 587.33, 783.99, 659.25, 587.33, 493.88, 587.33, 440.0, 523.25, 659.25, 880.0, 783.99, 659.25, 587.33, 493.88],
        bass: [196.0, 146.83, 164.81, 196.0],
        type: 'triangle',
        decay: 0.25,
      },
      village_breeze: {
        bpm: 92,
        notes: [329.63, 440.0, 523.25, 659.25, 293.66, 392.0, 493.88, 587.33, 261.63, 329.63, 392.0, 523.25, 293.66, 349.23, 440.0, 523.25],
        bass: [110.0, 98.0, 130.81, 146.83],
        type: 'sine',
        decay: 0.65,
      },
      emotional_piano: {
        bpm: 78,
        notes: [261.63, 329.63, 392.0, 493.88, 220.0, 261.63, 329.63, 440.0, 174.61, 220.0, 261.63, 349.23, 196.0, 246.94, 293.66, 392.0],
        bass: [130.81, 110.0, 87.31, 98.0],
        type: 'sine',
        decay: 0.9,
      },
      night_lullaby: {
        bpm: 84,
        notes: [523.25, 659.25, 783.99, 987.77, 880.0, 783.99, 659.25, 523.25, 587.33, 659.25, 783.99, 659.25, 523.25, 392.0, 493.88, 523.25],
        bass: [130.81, 110.0, 146.83, 130.81],
        type: 'sine',
        decay: 0.75,
      },
    };

    const cfg = schedules[this.currentPreset === 'none' ? 'morning_acoustic' : this.currentPreset];
    const stepMs = (60 / cfg.bpm / 2) * 1000;

    const triggerNote = () => {
      if (!this.isPlaying || !this.ctx || !this.musicGain || this.currentPreset === 'none') return;
      const now = this.ctx.currentTime;
      const noteFreq = cfg.notes[this.musicStep % cfg.notes.length];

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = cfg.type;
      osc.frequency.setValueAtTime(noteFreq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + cfg.decay);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + cfg.decay + 0.05);

      if (this.musicStep % 4 === 0) {
        const bassFreq = cfg.bass[Math.floor(this.musicStep / 4) % cfg.bass.length];
        const bOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bassFreq, now);
        bGain.gain.setValueAtTime(0.001, now);
        bGain.gain.linearRampToValueAtTime(0.22, now + 0.04);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + cfg.decay * 2.1);
        bOsc.connect(bGain);
        bGain.connect(this.musicGain);
        bOsc.start(now);
        bOsc.stop(now + cfg.decay * 2.2);
      }

      this.musicStep += 1;
    };

    triggerNote();
    this.musicTimer = window.setInterval(triggerNote, stepMs);
  }

  async playSfx(id: SfxId, customAssets: CustomSfxAsset[] = [], sceneText = '') {
    const ctx = this.ensureContext();
    if (!this.sfxGain) return;

    // Check custom keyword-triggered SFX first
    const lower = sceneText.toLowerCase();
    const matchedCustom = customAssets.find(
      (a) => a.keyword && lower.includes(a.keyword.toLowerCase().trim())
    );
    if (matchedCustom) {
      await this.playCustomSfxUrl(matchedCustom.url);
      return;
    }

    if (id === 'none') return;
    const now = ctx.currentTime;

    const tone = (
      freqStart: number,
      freqEnd: number,
      dur: number,
      type: OscillatorType,
      vol: number,
      delay = 0
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now + delay);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + delay + dur);
      gain.gain.setValueAtTime(0.001, now + delay);
      gain.gain.linearRampToValueAtTime(vol, now + delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.03);
    };

    const noiseBurst = (dur: number, filterFreq: number, vol: number, delay = 0) => {
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      filter.Q.value = 1.2;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);
      src.start(now + delay);
    };

    switch (id) {
      case 'shovel_dig':
        noiseBurst(0.18, 420, 0.55, 0);
        tone(160, 75, 0.14, 'triangle', 0.4, 0);
        noiseBurst(0.14, 720, 0.3, 0.16);
        break;
      case 'footsteps':
        noiseBurst(0.08, 300, 0.35, 0);
        noiseBurst(0.08, 280, 0.3, 0.28);
        noiseBurst(0.08, 310, 0.32, 0.56);
        break;
      case 'birds':
        tone(2200, 2900, 0.11, 'sine', 0.16, 0);
        tone(2600, 2100, 0.1, 'sine', 0.14, 0.12);
        tone(2400, 3100, 0.12, 'sine', 0.16, 0.34);
        break;
      case 'rooster':
        tone(680, 1280, 0.25, 'sawtooth', 0.14, 0);
        tone(1280, 920, 0.38, 'sawtooth', 0.12, 0.25);
        break;
      case 'chime':
        tone(1046.5, 1046.5, 0.55, 'sine', 0.24, 0);
        tone(1318.5, 1318.5, 0.55, 'sine', 0.2, 0.08);
        tone(1568.0, 1568.0, 0.7, 'sine', 0.22, 0.16);
        break;
      case 'coin':
        tone(1318.5, 1760, 0.18, 'sine', 0.28, 0);
        tone(1760, 2093, 0.4, 'sine', 0.25, 0.08);
        break;
      case 'pop':
        tone(320, 820, 0.09, 'sine', 0.32, 0);
        break;
      case 'sigh':
        noiseBurst(0.55, 650, 0.2, 0);
        tone(320, 180, 0.45, 'sine', 0.08, 0.05);
        break;
      case 'gasp':
        noiseBurst(0.22, 1400, 0.26, 0);
        tone(420, 740, 0.16, 'sine', 0.14, 0);
        break;
      case 'applause':
        tone(523.25, 659.25, 0.2, 'triangle', 0.2, 0);
        tone(659.25, 783.99, 0.25, 'triangle', 0.2, 0.12);
        tone(783.99, 1046.5, 0.35, 'triangle', 0.22, 0.24);
        noiseBurst(0.45, 1200, 0.18, 0.1);
        break;
      case 'night_crickets':
        tone(4200, 4100, 0.05, 'sine', 0.06, 0);
        tone(4200, 4100, 0.05, 'sine', 0.06, 0.08);
        tone(4200, 4100, 0.05, 'sine', 0.06, 0.16);
        tone(4200, 4100, 0.05, 'sine', 0.06, 0.42);
        tone(4200, 4100, 0.05, 'sine', 0.06, 0.5);
        break;
      default:
        break;
    }
  }

  async playCustomSfxUrl(url: string) {
    try {
      const ctx = this.ensureContext();
      if (!this.sfxGain) return;
      let buf = this.customSfxBuffers.get(url);
      if (!buf) {
        const res = await fetch(url);
        const arr = await res.arrayBuffer();
        buf = await ctx.decodeAudioData(arr);
        this.customSfxBuffers.set(url, buf);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.sfxGain);
      src.start();
    } catch {
      // ignore invalid audio
    }
  }

  async renderOfflineAudio(
    totalDurationSec: number,
    project: StoryProject,
    voiceUrl: string | null,
    musicPreset: MusicPresetId,
    customMusicUrl: string | null,
    customSfx: CustomSfxAsset[]
  ): Promise<AudioBuffer> {
    const sampleRate = 48000;
    const totalSamples = Math.ceil(totalDurationSec * sampleRate);
    const offlineCtx = new OfflineAudioContext(2, Math.max(sampleRate, totalSamples), sampleRate);

    const masterGain = offlineCtx.createGain();
    masterGain.gain.value = 1;
    masterGain.connect(offlineCtx.destination);

    const voiceGain = offlineCtx.createGain();
    voiceGain.gain.value = 1;
    voiceGain.connect(masterGain);

    const musicGain = offlineCtx.createGain();
    musicGain.gain.value = this.musicVol * 0.45;
    musicGain.connect(masterGain);

    const sfxGain = offlineCtx.createGain();
    sfxGain.gain.value = this.sfxVol * 0.85;
    sfxGain.connect(masterGain);

    if (voiceUrl) {
      try {
        const res = await fetch(voiceUrl);
        const arr = await res.arrayBuffer();
        const decoded = await offlineCtx.decodeAudioData(arr);
        const src = offlineCtx.createBufferSource();
        src.buffer = decoded;
        src.connect(voiceGain);
        src.start(0);
      } catch (err) {
        console.error('Offline voice decode error:', err);
      }
    }

    if (customMusicUrl) {
      try {
        const res = await fetch(customMusicUrl);
        const arr = await res.arrayBuffer();
        const decoded = await offlineCtx.decodeAudioData(arr);
        let cursor = 0;
        while (cursor < totalDurationSec) {
          const src = offlineCtx.createBufferSource();
          src.buffer = decoded;
          src.connect(musicGain);
          src.start(cursor);
          cursor += decoded.duration || 60;
        }
      } catch (err) {
        console.error('Offline custom music error:', err);
      }
    } else if (musicPreset !== 'none') {
      this.scheduleOfflinePresetMusic(offlineCtx, musicGain, musicPreset, totalDurationSec);
    }

    let sceneCursor = 0;
    for (const scene of project.scenes) {
      const sfxTime = sceneCursor + Math.max(0, scene.sfxDelaySec ?? 0.25);
      if (scene.sfx && scene.sfx !== 'none') {
        this.scheduleOfflineSfx(
          offlineCtx,
          sfxGain,
          scene.sfx,
          sfxTime,
          customSfx,
          `${scene.narration} ${scene.caption}`
        );
      }
      sceneCursor += Math.max(0.5, scene.durationSec);
    }

    const rendered = await offlineCtx.startRendering();
    return this.normalizeAudioToLufs(rendered, -14.0, -1.2);
  }

  /**
   * ITU-R BS.1770-4 K-weighted integrated loudness measurement +
   * iterative gain normalization to targetLufs (-14 LUFS) with a
   * 4x oversampled true-peak limiter strictly below maxTruePeakDb (-1.2 dBTP < -1 dB).
   */
  private normalizeAudioToLufs(
    buffer: AudioBuffer,
    targetLufs = -14.0,
    maxTruePeakDb = -1.2
  ): AudioBuffer {
    const sampleRate = buffer.sampleRate;
    const numChannels = buffer.numberOfChannels;
    const length = buffer.length;
    if (length === 0 || numChannels === 0) return buffer;

    const channels: Float32Array[] = [];
    for (let c = 0; c < numChannels; c++) {
      channels.push(new Float32Array(buffer.getChannelData(c)));
    }

    const measureLufs = (chData: Float32Array[]): number => {
      // K-weighting biquad coefficients derived analytically for any sampleRate (exact BS.1770 match at 48 kHz)
      const f0Shelf = 1681.974450955533;
      const gShelf = 3.999843853973347;
      const qShelf = 0.7071752369554196;
      const kShelf = Math.tan((Math.PI * f0Shelf) / sampleRate);
      const vh = Math.pow(10, gShelf / 20);
      const vb = Math.pow(vh, 0.4996667741545416);
      const a0Shelf = 1 + kShelf / qShelf + kShelf * kShelf;
      const sb0 = (vh + (vb * kShelf) / qShelf + kShelf * kShelf) / a0Shelf;
      const sb1 = (2 * (kShelf * kShelf - vh)) / a0Shelf;
      const sb2 = (vh - (vb * kShelf) / qShelf + kShelf * kShelf) / a0Shelf;
      const sa1 = (2 * (kShelf * kShelf - 1)) / a0Shelf;
      const sa2 = (1 - kShelf / qShelf + kShelf * kShelf) / a0Shelf;

      const f0Hp = 38.13547087602444;
      const qHp = 0.5003270373238773;
      const kHp = Math.tan((Math.PI * f0Hp) / sampleRate);
      const a0Hp = 1 + kHp / qHp + kHp * kHp;
      const hb0 = 1 / a0Hp;
      const hb1 = -2 / a0Hp;
      const hb2 = 1 / a0Hp;
      const ha1 = (2 * (kHp * kHp - 1)) / a0Hp;
      const ha2 = (1 - kHp / qHp + kHp * kHp) / a0Hp;

      const blockSize = Math.max(1, Math.round(sampleRate * 0.4)); // 400 ms gating block
      const stepSize = Math.max(1, Math.round(sampleRate * 0.1)); // 100 ms hop (75% overlap)
      const numBlocks =
        length <= blockSize ? 1 : Math.floor((length - blockSize) / stepSize) + 1;

      const blockPowers = new Float64Array(numBlocks);
      const filtered = chData.map(() => new Float32Array(length));

      for (let c = 0; c < numChannels; c++) {
        const src = chData[c];
        const dst = filtered[c];
        let s1 = 0, s2 = 0, h1 = 0, h2 = 0;
        for (let i = 0; i < length; i++) {
          const x = src[i];
          const yShelf = sb0 * x + s1;
          s1 = sb1 * x - sa1 * yShelf + s2;
          s2 = sb2 * x - sa2 * yShelf;
          const yHp = hb0 * yShelf + h1;
          h1 = hb1 * yShelf - ha1 * yHp + h2;
          h2 = hb2 * yShelf - ha2 * yHp;
          dst[i] = yHp;
        }
      }

      for (let b = 0; b < numBlocks; b++) {
        const start = b * stepSize;
        const end = Math.min(length, start + blockSize);
        const count = end - start;
        if (count <= 0) continue;
        let sumSq = 0;
        for (let c = 0; c < numChannels; c++) {
          const f = filtered[c];
          let chSum = 0;
          for (let i = start; i < end; i++) {
            const v = f[i];
            chSum += v * v;
          }
          sumSq += chSum / count;
        }
        blockPowers[b] = sumSq;
      }

      // Absolute gate at -70 LUFS
      const absThreshold = Math.pow(10, (-70 + 0.691) / 10);
      let absSum = 0;
      let absCount = 0;
      for (let b = 0; b < numBlocks; b++) {
        if (blockPowers[b] > absThreshold) {
          absSum += blockPowers[b];
          absCount++;
        }
      }
      if (absCount === 0) return -Infinity;
      const relThreshold = (absSum / absCount) * Math.pow(10, -10 / 10); // -10 dB relative gate

      let relSum = 0;
      let relCount = 0;
      for (let b = 0; b < numBlocks; b++) {
        if (blockPowers[b] > absThreshold && blockPowers[b] >= relThreshold) {
          relSum += blockPowers[b];
          relCount++;
        }
      }
      if (relCount === 0) return -Infinity;
      return -0.691 + 10 * Math.log10(relSum / relCount);
    };

    const ceiling = Math.pow(10, maxTruePeakDb / 20); // ~0.871 for -1.2 dBTP
    const initialLufs = measureLufs(channels);
    if (!Number.isFinite(initialLufs) || initialLufs < -68) {
      return buffer;
    }

    // Estimate 4x oversampled inter-sample peak at sample index i via cubic Hermite interpolation
    const estimateTruePeak = (data: Float32Array, idx: number): number => {
      const len = data.length;
      const y0 = data[Math.max(0, idx - 1)];
      const y1 = data[idx];
      const y2 = data[Math.min(len - 1, idx + 1)];
      const y3 = data[Math.min(len - 1, idx + 2)];
      let peak = Math.max(Math.abs(y1), Math.abs(y2));
      for (let k = 1; k <= 3; k++) {
        const t = k * 0.25;
        const t2 = t * t;
        const t3 = t2 * t;
        const a0 = -0.5 * y0 + 1.5 * y1 - 1.5 * y2 + 0.5 * y3;
        const a1 = y0 - 2.5 * y1 + 2.0 * y2 - 0.5 * y3;
        const a2 = -0.5 * y0 + 0.5 * y2;
        const interp = Math.abs(a0 * t3 + a1 * t2 + a2 * t + y1);
        if (interp > peak) peak = interp;
      }
      return peak;
    };

    const applyGainAndLimit = (srcChannels: Float32Array[], gainLinear: number): Float32Array[] => {
      const outChannels = srcChannels.map(() => new Float32Array(length));
      // Smooth lookahead true-peak limiter (linked stereo envelope so imaging stays clean)
      const releaseCoeff = Math.exp(-1 / (sampleRate * 0.08));
      const lookahead = Math.max(1, Math.round(sampleRate * 0.005));
      const env = new Float32Array(length);

      // Compute instantaneous required gain reduction from 4x true peak
      const scaled = srcChannels.map((ch) => {
        const s = new Float32Array(length);
        for (let i = 0; i < length; i++) s[i] = ch[i] * gainLinear;
        return s;
      });

      const reqGain = new Float32Array(length);
      for (let i = 0; i < length; i++) {
        let maxPk = 0;
        for (let c = 0; c < numChannels; c++) {
          const pk = estimateTruePeak(scaled[c], i);
          if (pk > maxPk) maxPk = pk;
        }
        reqGain[i] = maxPk > ceiling ? ceiling / maxPk : 1.0;
      }

      // O(N) sliding-window lookahead minimum via monotonic deque so limiter attacks cleanly before transients
      const dequeIdx = new Int32Array(length);
      let head = 0;
      let tail = 0;
      // Seed initial lookahead window [0, lookahead)
      const initEnd = Math.min(length, lookahead);
      for (let j = 0; j < initEnd; j++) {
        while (tail > head && reqGain[dequeIdx[tail - 1]] >= reqGain[j]) tail--;
        dequeIdx[tail++] = j;
      }

      let minAhead = 1.0;
      for (let i = 0; i < length; i++) {
        const nextJ = i + lookahead;
        if (nextJ < length) {
          while (tail > head && reqGain[dequeIdx[tail - 1]] >= reqGain[nextJ]) tail--;
          dequeIdx[tail++] = nextJ;
        }
        while (tail > head && dequeIdx[head] < i) head++;
        const winMin = reqGain[dequeIdx[head]];
        if (winMin < minAhead) {
          minAhead = winMin;
        } else {
          minAhead = minAhead * releaseCoeff + winMin * (1 - releaseCoeff);
        }
        env[i] = Math.min(reqGain[i], minAhead);
      }

      for (let c = 0; c < numChannels; c++) {
        const s = scaled[c];
        const dst = outChannels[c];
        for (let i = 0; i < length; i++) {
          const limited = s[i] * env[i];
          // Final safety clamp strictly under ceiling
          dst[i] = Math.max(-ceiling, Math.min(ceiling, limited));
        }
      }

      // Final 4x true-peak verification pass (guarantees inter-sample peaks stay < maxTruePeakDb)
      let globalMaxTp = 0;
      for (let c = 0; c < numChannels; c++) {
        const dst = outChannels[c];
        for (let i = 0; i < length; i++) {
          const tp = estimateTruePeak(dst, i);
          if (tp > globalMaxTp) globalMaxTp = tp;
        }
      }
      if (globalMaxTp > ceiling) {
        const trim = (ceiling * 0.995) / globalMaxTp;
        for (let c = 0; c < numChannels; c++) {
          const dst = outChannels[c];
          for (let i = 0; i < length; i++) dst[i] *= trim;
        }
      }
      return outChannels;
    };

    // Iterative loudness match (up to 3 passes) so after limiting we hit -14.0 LUFS closely
    let currentGainDb = Math.max(-24, Math.min(36, targetLufs - initialLufs));
    let mastered = applyGainAndLimit(channels, Math.pow(10, currentGainDb / 20));
    for (let pass = 0; pass < 2; pass++) {
      const postLufs = measureLufs(mastered);
      if (!Number.isFinite(postLufs)) break;
      const errDb = targetLufs - postLufs;
      if (Math.abs(errDb) < 0.25) break;
      currentGainDb = Math.max(-24, Math.min(38, currentGainDb + errDb));
      mastered = applyGainAndLimit(channels, Math.pow(10, currentGainDb / 20));
    }

    for (let c = 0; c < numChannels; c++) {
      buffer.getChannelData(c).set(mastered[c]);
    }
    return buffer;
  }

  private scheduleOfflinePresetMusic(
    ctx: OfflineAudioContext,
    output: GainNode,
    preset: MusicPresetId,
    totalDuration: number
  ) {
    const schedules: Record<
      Exclude<MusicPresetId, 'none'>,
      { bpm: number; notes: number[]; bass: number[]; type: OscillatorType; decay: number }
    > = {
      morning_acoustic: {
        bpm: 112,
        notes: [523.25, 659.25, 783.99, 659.25, 587.33, 739.99, 880.0, 739.99, 493.88, 659.25, 783.99, 659.25, 523.25, 659.25, 783.99, 1046.5],
        bass: [130.81, 146.83, 123.47, 130.81],
        type: 'triangle',
        decay: 0.42,
      },
      playful_folk: {
        bpm: 126,
        notes: [392.0, 493.88, 587.33, 783.99, 659.25, 587.33, 493.88, 587.33, 440.0, 523.25, 659.25, 880.0, 783.99, 659.25, 587.33, 493.88],
        bass: [196.0, 146.83, 164.81, 196.0],
        type: 'triangle',
        decay: 0.25,
      },
      village_breeze: {
        bpm: 92,
        notes: [329.63, 440.0, 523.25, 659.25, 293.66, 392.0, 493.88, 587.33, 261.63, 329.63, 392.0, 523.25, 293.66, 349.23, 440.0, 523.25],
        bass: [110.0, 98.0, 130.81, 146.83],
        type: 'sine',
        decay: 0.65,
      },
      emotional_piano: {
        bpm: 78,
        notes: [261.63, 329.63, 392.0, 493.88, 220.0, 261.63, 329.63, 440.0, 174.61, 220.0, 261.63, 349.23, 196.0, 246.94, 293.66, 392.0],
        bass: [130.81, 110.0, 87.31, 98.0],
        type: 'sine',
        decay: 0.9,
      },
      night_lullaby: {
        bpm: 84,
        notes: [523.25, 659.25, 783.99, 987.77, 880.0, 783.99, 659.25, 523.25, 587.33, 659.25, 783.99, 659.25, 523.25, 392.0, 493.88, 523.25],
        bass: [130.81, 110.0, 146.83, 130.81],
        type: 'sine',
        decay: 0.75,
      },
    };

    const cfg = schedules[preset === 'none' ? 'morning_acoustic' : preset];
    const stepSec = 60 / cfg.bpm / 2;
    let t = 0;
    let step = 0;

    while (t < totalDuration) {
      const noteFreq = cfg.notes[step % cfg.notes.length];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = cfg.type;
      osc.frequency.setValueAtTime(noteFreq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + cfg.decay);
      osc.connect(gain);
      gain.connect(output);
      osc.start(t);
      osc.stop(t + cfg.decay + 0.05);

      if (step % 4 === 0) {
        const bassFreq = cfg.bass[Math.floor(step / 4) % cfg.bass.length];
        const bOsc = ctx.createOscillator();
        const bGain = ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bassFreq, t);
        bGain.gain.setValueAtTime(0.001, t);
        bGain.gain.linearRampToValueAtTime(0.22, t + 0.04);
        bGain.gain.exponentialRampToValueAtTime(0.001, t + cfg.decay * 2.1);
        bOsc.connect(bGain);
        bGain.connect(output);
        bOsc.start(t);
        bOsc.stop(t + cfg.decay * 2.2);
      }

      step++;
      t += stepSec;
    }
  }

  private scheduleOfflineSfx(
    ctx: OfflineAudioContext,
    output: GainNode,
    id: SfxId,
    atTime: number,
    customAssets: CustomSfxAsset[],
    sceneText: string
  ) {
    const lower = sceneText.toLowerCase();
    const matchedCustom = customAssets.find(
      (a) => a.keyword && lower.includes(a.keyword.toLowerCase().trim())
    );
    if (matchedCustom) {
      fetch(matchedCustom.url)
        .then((res) => res.arrayBuffer())
        .then((arr) => ctx.decodeAudioData(arr))
        .then((buf) => {
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.connect(output);
          src.start(atTime);
        })
        .catch(() => {});
      return;
    }

    if (id === 'none') return;
    const now = atTime;

    const tone = (
      freqStart: number,
      freqEnd: number,
      dur: number,
      type: OscillatorType,
      vol: number,
      delay = 0
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now + delay);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + delay + dur);
      gain.gain.setValueAtTime(0.001, now + delay);
      gain.gain.linearRampToValueAtTime(vol, now + delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.connect(gain);
      gain.connect(output);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.03);
    };

    const noiseBurst = (dur: number, filterFreq: number, vol: number, delay = 0) => {
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      filter.Q.value = 1.2;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(output);
      src.start(now + delay);
    };

    switch (id) {
      case 'shovel_dig':
        noiseBurst(0.18, 420, 0.55, 0);
        tone(160, 75, 0.14, 'triangle', 0.4, 0);
        noiseBurst(0.14, 720, 0.3, 0.16);
        break;
      case 'footsteps':
        noiseBurst(0.08, 300, 0.35, 0);
        noiseBurst(0.08, 280, 0.3, 0.28);
        noiseBurst(0.08, 310, 0.32, 0.56);
        break;
      case 'birds':
        tone(2200, 2900, 0.11, 'sine', 0.16, 0);
        tone(2600, 2100, 0.1, 'sine', 0.14, 0.12);
        tone(2400, 3100, 0.12, 'sine', 0.16, 0.34);
        break;
      case 'rooster':
        tone(680, 1280, 0.25, 'sawtooth', 0.14, 0);
        tone(1280, 920, 0.38, 'sawtooth', 0.12, 0.25);
        break;
      case 'chime':
        tone(1046.5, 1046.5, 0.55, 'sine', 0.24, 0);
        tone(1318.5, 1318.5, 0.55, 'sine', 0.2, 0.08);
        tone(1568.0, 1568.0, 0.7, 'sine', 0.22, 0.16);
        break;
      case 'coin':
        tone(1318.5, 1760, 0.18, 'sine', 0.28, 0);
        tone(1760, 2093, 0.4, 'sine', 0.25, 0.08);
        break;
      case 'pop':
        tone(320, 820, 0.09, 'sine', 0.32, 0);
        break;
      case 'sigh':
        noiseBurst(0.55, 650, 0.2, 0);
        tone(320, 180, 0.45, 'sine', 0.08, 0.05);
        break;
      case 'gasp':
        noiseBurst(0.22, 1400, 0.26, 0);
        tone(420, 740, 0.16, 'sine', 0.14, 0);
        break;
      case 'applause':
        tone(523.25, 659.25, 0.2, 'triangle', 0.2, 0);
        tone(659.25, 783.99, 0.25, 'triangle', 0.2, 0.12);
        tone(783.99, 1046.5, 0.35, 'triangle', 0.22, 0.24);
        noiseBurst(0.45, 1200, 0.18, 0.1);
        break;
      case 'night_crickets':
        tone(4200, 4100, 0.05, 'sine', 0.06, 0);
        tone(4200, 4100, 0.05, 'sine', 0.06, 0.08);
        tone(4200, 4100, 0.05, 'sine', 0.06, 0.16);
        tone(4200, 4100, 0.05, 'sine', 0.06, 0.42);
        tone(4200, 4100, 0.05, 'sine', 0.06, 0.5);
        break;
      default:
        break;
    }
  }
}

export const audioEngine = new StudioAudioEngine();
