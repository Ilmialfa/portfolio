import type { MusicMood, WeatherId } from './types';

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface MoodPalette {
  bpm: number;
  chords: number[][]; // MIDI notes (pad + melody scale pool)
  melodyPool: number[];
  padCutoff: number;
  padGain: number;
  arpGain: number;
  wave: OscillatorType;
}

const MOOD_PALETTES: Record<Exclude<MusicMood, 'auto'>, MoodPalette> = {
  lagoon: {
    bpm: 72,
    chords: [
      [48, 55, 60, 64, 67, 71], // Cmaj9
      [45, 52, 57, 60, 64, 67], // Am9
      [41, 48, 53, 57, 60, 64], // Fmaj9
      [43, 50, 55, 59, 62, 67], // G6
    ],
    melodyPool: [67, 69, 71, 72, 74, 76, 79, 81, 83],
    padCutoff: 980,
    padGain: 0.085,
    arpGain: 0.075,
    wave: 'triangle',
  },
  calm: {
    bpm: 60,
    chords: [
      [50, 57, 62, 65, 69, 72], // Dm9
      [46, 53, 58, 62, 65, 69], // Bbmaj9
      [43, 50, 55, 58, 62, 65], // Gm9
      [45, 52, 57, 60, 64, 69], // Am7
    ],
    melodyPool: [62, 65, 67, 69, 72, 74, 77, 79],
    padCutoff: 760,
    padGain: 0.09,
    arpGain: 0.06,
    wave: 'sine',
  },
  mystic: {
    bpm: 64,
    chords: [
      [51, 58, 63, 67, 70, 74], // Ebmaj9
      [48, 55, 60, 63, 67, 70], // Cm9
      [44, 51, 56, 60, 63, 67], // Abmaj7
      [46, 53, 58, 62, 65, 70], // Bbadd9
    ],
    melodyPool: [63, 67, 70, 72, 74, 75, 79, 82],
    padCutoff: 860,
    padGain: 0.095,
    arpGain: 0.07,
    wave: 'sine',
  },
  epic: {
    bpm: 84,
    chords: [
      [48, 55, 60, 63, 67, 70], // Cm7
      [44, 51, 56, 60, 63, 68], // Abmaj7
      [41, 48, 53, 56, 60, 65], // Fm7
      [43, 50, 55, 59, 62, 67], // G7sus->G
    ],
    melodyPool: [60, 63, 65, 67, 70, 72, 74, 75, 79],
    padCutoff: 1180,
    padGain: 0.095,
    arpGain: 0.085,
    wave: 'triangle',
  },
};

export class OceanAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbSend: GainNode | null = null;

  private ambienceGain: GainNode | null = null;
  private ambienceFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;

  private muted = false;
  private musicEnabled = true;
  private musicVolume = 0.62;
  private musicMood: MusicMood = 'auto';
  private activeResolvedMood: Exclude<MusicMood, 'auto'> = 'lagoon';
  private started = false;
  private underwaterAmount = 0;
  private inCave = false;
  private lastBubbleTime = 0;
  private lastGullTime = 0;
  private lastCaveChime = 0;

  private schedulerTimer: number | null = null;
  private chordIndex = 0;
  private beatStep = 0;
  private nextStepTime = 0;
  private activePadOscs: OscillatorNode[] = [];

  private coastSource:AudioBufferSourceNode|null=null
  private coastGain:GainNode|null=null
  private coastFilter:BiquadFilterNode|null=null
  private loadingCoast=false
  private async loadShoreline(){
    const ctx=this.ctx
    if(!ctx||this.muted||this.coastSource||this.loadingCoast||!this.master)return
    this.loadingCoast=true
    try{
      const res=await fetch('/surf.mp3')
      if(!res.ok)return
      const buffer=await ctx.decodeAudioData(await res.arrayBuffer())
      if(ctx!==this.ctx||ctx.state==='closed'||!this.master)return
      const source=ctx.createBufferSource()
      source.loop=true;source.buffer=buffer
      const level=ctx.createGain(),filter=ctx.createBiquadFilter()
      level.gain.value=0;filter.type='lowpass';filter.frequency.value=750
      source.connect(filter).connect(level).connect(this.master)
      source.start()
      this.coastGain=level;this.coastFilter=filter;this.coastSource=source
    }catch{/* The existing environment layer remains available offline. */}
    finally{this.loadingCoast=false}
  }

  public unlock(): void {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.48;
      this.master.connect(ctx.destination);

      // Soft algorithmic hall reverb for warm oceanic music & chimes
      this.reverbNode = ctx.createConvolver();
      const irLen = Math.floor(ctx.sampleRate * 2.6);
      const ir = ctx.createBuffer(2, irLen, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < irLen; i++) {
          const env = Math.pow(1 - i / irLen, 2.35);
          d[i] = (Math.random() * 2 - 1) * env * 0.55;
        }
      }
      this.reverbNode.buffer = ir;
      this.reverbSend = ctx.createGain();
      this.reverbSend.gain.value = 0.42;
      this.reverbSend.connect(this.reverbNode);
      this.reverbNode.connect(this.master);

      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = 0.92;
      this.sfxBus.connect(this.master);

      this.musicFilter = ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 2600;
      this.musicFilter.Q.value = 0.55;

      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = this.musicEnabled ? this.musicVolume : 0;
      this.musicBus.connect(this.musicFilter);
      this.musicFilter.connect(this.master);
      this.musicFilter.connect(this.reverbSend);

      // 1. Ocean surf ambience (brown noise)
      const bufSize = ctx.sampleRate * 3;
      const brownBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const bData = brownBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufSize; i++) {
        const w = Math.random() * 2 - 1;
        bData[i] = (lastOut + 0.035 * w) / 1.035;
        lastOut = bData[i];
      }
      const surfSrc = ctx.createBufferSource();
      surfSrc.buffer = brownBuf;
      surfSrc.loop = true;

      this.ambienceFilter = ctx.createBiquadFilter();
      this.ambienceFilter.type = 'lowpass';
      this.ambienceFilter.frequency.value = 920;
      this.ambienceFilter.Q.value = 0.7;

      this.ambienceGain = ctx.createGain();
      this.ambienceGain.gain.value = 0.16;

      surfSrc.connect(this.ambienceFilter);
      this.ambienceFilter.connect(this.ambienceGain);
      this.ambienceGain.connect(this.master);
      surfSrc.start();

      const surfLfo = ctx.createOscillator();
      const surfLfoGain = ctx.createGain();
      surfLfo.type = 'sine';
      surfLfo.frequency.value = 0.14;
      surfLfoGain.gain.value = 0.06;
      surfLfo.connect(surfLfoGain);
      surfLfoGain.connect(this.ambienceGain.gain);
      surfLfo.start();

      // 2. Rain layer (filtered pink-ish white noise)
      const pinkBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const pData = pinkBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufSize; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        pData[i] = (b0 + b1 + b2 + w * 0.12) * 0.45;
      }
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = pinkBuf;
      rainSrc.loop = true;
      this.rainFilter = ctx.createBiquadFilter();
      this.rainFilter.type = 'bandpass';
      this.rainFilter.frequency.value = 2100;
      this.rainFilter.Q.value = 0.5;
      this.rainGain = ctx.createGain();
      this.rainGain.gain.value = 0;
      rainSrc.connect(this.rainFilter);
      this.rainFilter.connect(this.rainGain);
      this.rainGain.connect(this.master);
      rainSrc.start();

      // 3. Wind / squall howling layer
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = brownBuf;
      windSrc.loop = true;
      this.windFilter = ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 420;
      this.windFilter.Q.value = 2.6;
      this.windGain = ctx.createGain();
      this.windGain.gain.value = 0;
      windSrc.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.master);
      windSrc.start();

      const windLfo = ctx.createOscillator();
      const windLfoGain = ctx.createGain();
      windLfo.frequency.value = 0.19;
      windLfoGain.gain.value = 180;
      windLfo.connect(windLfoGain);
      windLfoGain.connect(this.windFilter.frequency);
      windLfo.start();

      this.started = true;
      void this.loadShoreline()
      this.startMusicScheduler();
    } catch {
      this.started = false;
    }
  }

  private startMusicScheduler(): void {
    if (!this.ctx || this.schedulerTimer !== null) return;
    this.nextStepTime = this.ctx.currentTime + 0.15;
    this.schedulerTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicBus || this.muted || !this.musicEnabled) return;
      if (this.ctx.state !== 'running') return;
      // Guard against tab-switch / unmute catchup burst scheduling dozens of oscillators at once!
      if (this.nextStepTime < this.ctx.currentTime - 0.08) {
        this.nextStepTime = this.ctx.currentTime + 0.05;
      }
      const pal = MOOD_PALETTES[this.activeResolvedMood];
      const stepDur = 60 / pal.bpm / 2; // eighth note
      while (this.nextStepTime < this.ctx.currentTime + 0.25) {
        this.scheduleMusicStep(this.nextStepTime, stepDur, pal);
        this.nextStepTime += stepDur;
      }
    }, 85);
  }

  private scheduleMusicStep(t: number, stepDur: number, pal: MoodPalette): void {
    if (!this.ctx || !this.musicBus) return;
    const barStep = this.beatStep % 16; // 2 bars per chord change
    if (barStep === 0) {
      const chord = pal.chords[this.chordIndex % pal.chords.length];
      this.chordIndex++;
      const chordDur = stepDur * 16;
      // Warm soft pad voices (detuned slight stereo shimmer)
      for (let i = 1; i < Math.min(5, chord.length); i++) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const f = this.ctx.createBiquadFilter();
        osc.type = i % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = midiToHz(chord[i]) * (i === 2 ? 1.003 : i === 3 ? 0.997 : 1);
        f.type = 'lowpass';
        f.frequency.setValueAtTime(pal.padCutoff * 0.65, t);
        f.frequency.exponentialRampToValueAtTime(pal.padCutoff * 1.15, t + chordDur * 0.5);
        f.frequency.exponentialRampToValueAtTime(pal.padCutoff * 0.72, t + chordDur);

        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(pal.padGain * 0.36, t + chordDur * 0.26);
        g.gain.linearRampToValueAtTime(pal.padGain * 0.28, t + chordDur * 0.78);
        g.gain.exponentialRampToValueAtTime(0.0001, t + chordDur + 0.6);

        osc.connect(f);
        f.connect(g);
        g.connect(this.musicBus);
        osc.start(t);
        osc.stop(t + chordDur + 0.7);
      }
      // Deep warm bass note
      const bass = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      bass.type = 'sine';
      bass.frequency.value = midiToHz(chord[0] - 12);
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.linearRampToValueAtTime(pal.padGain * 0.68, t + 0.55);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + chordDur + 0.4);
      bass.connect(bg);
      bg.connect(this.musicBus);
      bass.start(t);
      bass.stop(t + chordDur + 0.45);
    }

    // Gentle plucked harp / marimba arpeggio notes (ALWAYS integer chord index!)
    const chord = pal.chords[(this.chordIndex - 1 + pal.chords.length) % pal.chords.length];
    if (barStep % 2 === 0 || (this.activeResolvedMood === 'epic' && barStep % 3 === 0)) {
      const idx = (Math.floor(barStep / 2) + Math.floor(Math.random() * 2)) % chord.length;
      const note = chord[idx];
      if (Number.isFinite(note)) {
        this.playPluck(t, midiToHz(note + (Math.random() > 0.7 ? 12 : 0)), pal.arpGain * (0.75 + Math.random() * 0.35), stepDur * 2.8, pal.wave);
      }
    }

    // Occasional soaring lyrical melody note on strong beats
    if (barStep === 0 || barStep === 6 || barStep === 10 || (barStep === 14 && Math.random() > 0.45)) {
      if (Math.random() > 0.25) {
        const mNote = pal.melodyPool[Math.floor(Math.random() * pal.melodyPool.length)];
        if (Number.isFinite(mNote)) {
          this.playPluck(t, midiToHz(mNote), pal.arpGain * 1.15, stepDur * 5.2, 'sine');
        }
      }
    }

    this.beatStep++;
  }

  private playPluck(t: number, freq: number, vol: number, dur: number, wave: OscillatorType): void {
    if (!this.ctx || !this.musicBus || !Number.isFinite(freq) || freq <= 0 || !Number.isFinite(t)) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.028);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if(!muted)void this.loadShoreline()
    if (!muted && this.ctx) {
      this.nextStepTime = this.ctx.currentTime + 0.08;
    }
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.48, this.ctx.currentTime, 0.08);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    if (enabled && this.ctx) {
      this.nextStepTime = this.ctx.currentTime + 0.08;
    }
    if (this.musicBus && this.ctx) {
      this.musicBus.gain.setTargetAtTime(enabled ? this.musicVolume : 0, this.ctx.currentTime, 0.14);
    }
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public setMusicVolume(v: number): void {
    this.musicVolume = Math.max(0, Math.min(1, v));
    if (this.musicBus && this.ctx && this.musicEnabled) {
      this.musicBus.gain.setTargetAtTime(this.musicVolume, this.ctx.currentTime, 0.08);
    }
  }

  public getMusicMood(): MusicMood {
    return this.musicMood;
  }

  public setMusicMood(mood: MusicMood): void {
    this.musicMood = mood;
    if (mood !== 'auto') this.activeResolvedMood = mood;
  }

  public setEnvironmentAudio(
    underwaterAmount: number,
    timeSec: number,
    weather: WeatherId,
    rainAmt: number,
    windAmt: number,
    inCave: boolean,
    depth: number,
    shoreDistance=0
  ): void {
    this.underwaterAmount = Math.max(0, Math.min(1, underwaterAmount));
    this.inCave = inCave;

    if (this.musicMood === 'auto') {
      if (weather === 'thunderstorm' || weather === 'squall') this.activeResolvedMood = 'epic';
      else if (inCave || weather === 'night_biolum' || depth > 20) this.activeResolvedMood = 'mystic';
      else if (weather === 'fog' || weather === 'overcast' || weather === 'drizzle' || weather === 'rain') this.activeResolvedMood = 'calm';
      else this.activeResolvedMood = 'lagoon';
    }

    if (!this.ctx || !this.ambienceFilter || !this.ambienceGain || !this.rainGain || !this.rainFilter || !this.windGain || !this.musicFilter) return;
    const now = this.ctx.currentTime;
    const uw = this.underwaterAmount;

    // Ocean surf muffles deeply underwater; intensifies on surface storms!
    const nearBeach=Math.exp(-Math.max(0,shoreDistance-8)/34)
    const presence=inCave?0:nearBeach*Math.exp(-Math.max(0,depth)/6)
    this.coastGain?.gain.setTargetAtTime(presence*(1.08+.26*windAmt)*(1-.68*uw),now,.48)
    this.coastFilter?.frequency.setTargetAtTime(uw?410:11500,now,.23)
    const surfFreq = 980 - uw * 680 + windAmt * (1 - uw) * 420;
    this.ambienceFilter.frequency.setTargetAtTime(Math.max(180, surfFreq), now, 0.16);
    this.ambienceGain.gain.setTargetAtTime((0.14 + uw * 0.1 + windAmt * 0.12)*(1-(this.coastSource?presence*.54:0)), now, 0.16);

    // Rain audio: crisp hiss above water, cozy muted patter right beneath surface, quiet in deep/cave!
    const depthMuffle = Math.exp(-Math.max(0, depth) / 12);
    const rainTarget = inCave ? 0 : rainAmt * (uw > 0.5 ? 0.14 * depthMuffle : 0.28);
    this.rainGain.gain.setTargetAtTime(rainTarget, now, 0.22);
    this.rainFilter.frequency.setTargetAtTime(uw > 0.5 ? 480 : 2100 + rainAmt * 750, now, 0.2);

    // Wind / squall audio
    this.windGain.gain.setTargetAtTime(inCave ? 0.02 : windAmt * (uw > 0.5 ? 0.04 : 0.22), now, 0.25);

    // Muffle music softly when deep underwater or in calm storm shadow
    const musicCut = inCave ? 2100 : 3200 - uw * 1550 - Math.min(1, depth / 42) * 650;
    this.musicFilter.frequency.setTargetAtTime(Math.max(650, musicCut), now, 0.25);

    if (uw > 0.7 && !this.muted && timeSec - this.lastBubbleTime > 3.2 + Math.random() * 4.5) {
      this.lastBubbleTime = timeSec;
      this.playBubble(0.06);
    }
    if (uw < 0.2 && !inCave && (weather === 'sunny' || weather === 'partly_cloudy' || weather === 'golden_hour') && !this.muted) {
      if (timeSec - this.lastGullTime > 12 + Math.random() * 14) {
        this.lastGullTime = timeSec;
        this.playSeagull();
      }
    }
    if (inCave && !this.muted && timeSec - this.lastCaveChime > 6 + Math.random() * 8) {
      this.lastCaveChime = timeSec;
      this.playCrystalChime();
    }
  }

  public setUnderwater(amount: number, timeSec: number): void {
    this.setEnvironmentAudio(amount, timeSec, 'sunny', 0, 0, this.inCave, amount * 8);
  }

  /** Physically delayed thunder rumble (speed of sound ~343 m/s)! */
  public playThunderDelayed(distanceMeters: number, intensity = 1): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const delayMs = Math.min(3500, Math.max(120, (distanceMeters / 343) * 1000));
    window.setTimeout(() => {
      if (!this.ctx || !this.sfxBus || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const dur = 2.8 + Math.random() * 1.4;
      const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < data.length; i++) {
        const t = i / data.length;
        // High-frequency electric crack transient on strike onset followed by deep rolling rumble
        const crack = t < 0.045 ? (Math.random() * 2 - 1) * Math.pow(1 - t / 0.045, 2.2) * 0.85 : 0;
        const env = Math.pow(1 - t, 1.55) * (0.6 + 0.4 * Math.sin(t * 22));
        const w = Math.random() * 2 - 1;
        last = (last + 0.08 * w) / 1.08;
        data[i] = (last * 2.2 + crack) * env;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(this.inCave ? 160 : this.underwaterAmount > 0.5 ? 210 : 620, now);
      f.frequency.exponentialRampToValueAtTime(70, now + dur);
      const g = this.ctx.createGain();
      const att = this.inCave ? 0.14 : this.underwaterAmount > 0.5 ? 0.24 : 0.48;
      const vol = att * Math.min(1.15, intensity);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(f);
      f.connect(g);
      g.connect(this.sfxBus);
      src.start(now);
    }, delayMs);
  }

  private playSeagull(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const f = 1480 + Math.random() * 340;
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 1.24, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(f * 0.86, now + 0.46);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.032, now + 0.07);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
    osc.connect(g);
    g.connect(this.reverbSend || this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  private playCrystalChime(): void {
    if (!this.ctx || !this.musicBus || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [880, 1046.5, 1318.5, 1568];
    const freq = notes[Math.floor(Math.random() * notes.length)];
    this.playPluck(now, freq, 0.06, 1.9, 'sine');
  }

  public playCatStep(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160 + Math.random() * 40, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.055);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playCatBump(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(610, now + 0.25);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.3);

    const thud = this.ctx.createOscillator();
    const tg = this.ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(175, now + 0.04);
    thud.frequency.exponentialRampToValueAtTime(62, now + 0.19);
    tg.gain.setValueAtTime(0.32, now + 0.04);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    thud.connect(tg);
    tg.connect(this.sfxBus);
    thud.start(now + 0.04);
    thud.stop(now + 0.22);
  }

  public playSplash(intensity = 1): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const dur = 0.65;
    const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 1.35);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.52);
    filter.Q.value = 0.7;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.42 * Math.min(1.2, intensity), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxBus);
    src.start(now);

    for (let i = 0; i < 3; i++) {
      setTimeout(() => this.playBubble(0.12), 100 + i * 95);
    }
  }

  public playBubble(vol = 0.1): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const base = 320 + Math.random() * 260;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 2.1, now + 0.085);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playCoinChime(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    [987.77, 1318.51].forEach((f, idx) => {
      if (!this.ctx || !this.sfxBus) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      const t = now + idx * 0.045;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playLevelUp(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, i) => {
      if (!this.ctx || !this.sfxBus) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const t = now + i * 0.07;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.15, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.68);
    });
  }

  public playStingZap(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.22);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100;
    filter.Q.value = 3;
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playSharkAlert(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    [82.41, 87.31].forEach((freq, i) => {
      if (!this.ctx || !this.sfxBus) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 320;
      const t = now + i * 0.22;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
      osc.connect(f);
      f.connect(g);
      g.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  public playVortexWhoosh(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const dur = 1.4;
    const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const env = Math.sin((i / data.length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(160, now);
    filter.frequency.exponentialRampToValueAtTime(1250, now + 0.65);
    filter.frequency.exponentialRampToValueAtTime(220, now + 1.38);
    filter.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxBus);
    src.start(now);
  }

  public playOctopusReveal(opening: boolean): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    if (opening) {
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(360, now + 0.16);
    } else {
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.16);
    }
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.24);
    this.playBubble(0.09);
  }

  public playWhaleSong(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(196, now);
    osc.frequency.exponentialRampToValueAtTime(130.8, now + 0.9);
    osc.frequency.exponentialRampToValueAtTime(164.8, now + 1.5);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
    osc.connect(g);
    g.connect(this.reverbSend || this.sfxBus);
    osc.start(now);
    osc.stop(now + 1.65);
  }

  public playZoneDiscover(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    [293.66, 440, 587.33].forEach((freq, i) => {
      if (!this.ctx || !this.sfxBus) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const t = now + i * 0.04;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.15);
      osc.connect(g);
      g.connect(this.reverbSend || this.sfxBus);
      osc.start(t);
      osc.stop(t + 1.2);
    });
  }

  public playDash(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * 0.25), this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / data.length) * Math.PI);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(240, now);
    f.frequency.exponentialRampToValueAtTime(720, now + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    src.connect(f);
    f.connect(g);
    g.connect(this.sfxBus);
    src.start(now);
  }

  public dispose(): void {
    this.coastSource?.stop()
    this.coastSource?.disconnect()
    this.coastGain?.disconnect()
    this.coastFilter?.disconnect()
    this.coastSource=null;this.coastGain=null;this.coastFilter=null
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    this.activePadOscs.length = 0;
    try {
      if (this.ctx && this.ctx.state !== 'closed') {
        void this.ctx.close().catch(() => {});
      }
    } catch {
      // ignore
    }
    this.ctx = null;
    this.started = false;
  }
}
