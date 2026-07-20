// Desk Defender — procedural audio (Web Audio API synthesis, no external files).
// A single shared instance drives UI/event SFX, ambience, and an evolving
// music bed whose intensity rises with the focus phase.

type PhaseKind = 'warmup' | 'lockin' | 'finalpush';
type Ambience = 'bedroom' | 'rooftop';

const MUTE_KEY = 'dd_muted_v1';

// Pentatonic-ish scale (Hz) that sounds pleasant in any order.
const SCALE = [220.0, 246.94, 293.66, 329.63, 392.0, 440.0, 493.88, 587.33];

class AudioManagerImpl {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfxBus!: GainNode;
  private musicBus!: GainNode;
  private ambBus!: GainNode;

  private started = false;
  private _muted = false;

  // ambience nodes
  private ambNodes: AudioNode[] = [];
  // music scheduler
  private musicTimer: number | null = null;
  private nextNoteTime = 0;
  private step = 0;
  private phase: PhaseKind = 'warmup';
  private musicOn = false;

  constructor() {
    try {
      this._muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      this._muted = false;
    }
  }

  // ── lifecycle ────────────────────────────────────────────────────────────
  /** Must be called from a user gesture to satisfy autoplay policies. */
  unlock() {
    this.ensure();
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  private ensure() {
    if (this.started) return;
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      this.ctx = new Ctor();
    } catch {
      this.ctx = null;
      return;
    }
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = this._muted ? 0 : 0.9;
    this.master.connect(c.destination);

    this.sfxBus = c.createGain();
    this.sfxBus.gain.value = 0.9;
    this.sfxBus.connect(this.master);

    this.musicBus = c.createGain();
    this.musicBus.gain.value = 0.0; // ramps in when music starts
    this.musicBus.connect(this.master);

    this.ambBus = c.createGain();
    this.ambBus.gain.value = 0.0;
    this.ambBus.connect(this.master);

    this.started = true;
  }

  get muted() {
    return this._muted;
  }

  setMuted(m: boolean) {
    this._muted = m;
    try {
      localStorage.setItem(MUTE_KEY, m ? '1' : '0');
    } catch {
      /* ignore */
    }
    if (this.started && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.02);
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this._muted);
    return this._muted;
  }

  // ── low-level helpers ──────────────────────────────────────────────────────
  private now(): number {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  private tone(
    freq: number,
    dur: number,
    opts: {
      type?: OscillatorType; gain?: number; at?: number; bus?: GainNode;
      glideTo?: number; attack?: number; pan?: number;
    } = {},
  ) {
    if (!this.ctx) return;
    const c = this.ctx;
    const at = opts.at ?? c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = opts.type ?? 'square';
    osc.frequency.setValueAtTime(freq, at);
    if (opts.glideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, opts.glideTo), at + dur);
    const peak = opts.gain ?? 0.25;
    const atk = opts.attack ?? 0.006;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(g);

    const bus = opts.bus ?? this.sfxBus;
    let panner: StereoPannerNode | null = null;
    if (opts.pan !== undefined) {
      try {
        panner = c.createStereoPanner();
        panner.pan.value = Math.max(-1, Math.min(1, opts.pan));
        g.connect(panner);
        panner.connect(bus);
      } catch {
        g.connect(bus);
      }
    } else {
      g.connect(bus);
    }

    osc.onended = () => {
      try { osc.disconnect(); g.disconnect(); panner?.disconnect(); } catch { /* already disconnected */ }
    };
    osc.start(at);
    osc.stop(at + dur + 0.02);
  }

  private noise(
    dur: number,
    opts: {
      gain?: number; at?: number; type?: BiquadFilterType; freq?: number;
      q?: number; bus?: GainNode; pan?: number;
    } = {},
  ) {
    if (!this.ctx) return;
    const c = this.ctx;
    const at = opts.at ?? c.currentTime;
    const frames = Math.floor(c.sampleRate * dur);
    const buffer = c.createBuffer(1, frames, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filt = c.createBiquadFilter();
    filt.type = opts.type ?? 'bandpass';
    filt.frequency.value = opts.freq ?? 1800;
    filt.Q.value = opts.q ?? 1;
    const g = c.createGain();
    const peak = opts.gain ?? 0.2;
    g.gain.setValueAtTime(peak, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(filt);
    filt.connect(g);

    const bus = opts.bus ?? this.sfxBus;
    let panner: StereoPannerNode | null = null;
    if (opts.pan !== undefined) {
      try {
        panner = c.createStereoPanner();
        panner.pan.value = Math.max(-1, Math.min(1, opts.pan));
        g.connect(panner);
        panner.connect(bus);
      } catch {
        g.connect(bus);
      }
    } else {
      g.connect(bus);
    }

    src.onended = () => {
      try { src.disconnect(); filt.disconnect(); g.disconnect(); panner?.disconnect(); } catch { /* already disconnected */ }
    };
    src.start(at);
    src.stop(at + dur + 0.02);
  }

  // ── UI + event SFX ─────────────────────────────────────────────────────────
  hover() {
    this.ensure();
    this.tone(660, 0.05, { type: 'square', gain: 0.05 });
  }

  click() {
    this.ensure();
    this.tone(520, 0.07, { type: 'square', gain: 0.14 });
    this.tone(780, 0.06, { type: 'square', gain: 0.08, at: this.now() + 0.01 });
  }

  back() {
    this.ensure();
    this.tone(360, 0.09, { type: 'square', gain: 0.12, glideTo: 240 });
  }

  telegraph(eventId = 'generic', pan = 0) {
    this.ensure();
    const t = this.now();
    const at = (offset = 0) => t + offset;
    const isPest = ['mosquito', 'fly', 'wasp', 'moth'].includes(eventId);
    const isDoor = ['door', 'hatch', 'fridge'].includes(eventId);
    const isAnimal = ['cat', 'dog', 'pigeon', 'crow'].includes(eventId);

    if (eventId === 'phone') {
      this.tone(170, 0.07, { type: 'square', gain: 0.10, pan, glideTo: 145 });
      this.tone(170, 0.07, { type: 'square', gain: 0.08, pan, glideTo: 145, at: at(0.11) });
    } else if (isDoor) {
      this.noise(0.11, { gain: 0.08, freq: 620, type: 'lowpass', pan });
      this.tone(235, 0.13, { type: 'triangle', gain: 0.10, pan, glideTo: 185 });
    } else if (isPest) {
      this.tone(760, 0.16, { type: 'sawtooth', gain: 0.055, pan, glideTo: 1180 });
      this.tone(920, 0.12, { type: 'sawtooth', gain: 0.04, pan, glideTo: 690, at: at(0.07) });
    } else if (eventId === 'router') {
      this.tone(740, 0.06, { type: 'square', gain: 0.10, pan });
      this.tone(370, 0.11, { type: 'square', gain: 0.09, pan, at: at(0.08) });
    } else if (eventId === 'window') {
      this.noise(0.18, { gain: 0.10, freq: 1400, type: 'bandpass', q: 0.6, pan });
      this.tone(310, 0.14, { type: 'triangle', gain: 0.05, pan, glideTo: 250 });
    } else if (eventId === 'charger') {
      this.tone(880, 0.07, { type: 'square', gain: 0.10, pan });
      this.tone(660, 0.07, { type: 'square', gain: 0.08, pan, at: at(0.10) });
    } else if (isAnimal) {
      this.tone(eventId === 'dog' ? 240 : 420, 0.15, {
        type: 'triangle', gain: 0.09, pan,
        glideTo: eventId === 'dog' ? 180 : 510,
      });
      this.noise(0.07, { gain: 0.04, freq: 1100, type: 'bandpass', pan, at: at(0.05) });
    } else if (eventId === 'sleepiness') {
      this.tone(220, 0.28, { type: 'sine', gain: 0.09, pan, glideTo: 165, attack: 0.03 });
    } else if (eventId === 'shirt' || eventId === 'textbook') {
      this.noise(0.14, { gain: 0.08, freq: 1900, type: 'bandpass', q: 0.7, pan });
      this.tone(520, 0.08, { type: 'triangle', gain: 0.06, pan, at: at(0.05) });
    } else if (eventId === 'drone') {
      this.tone(145, 0.22, { type: 'sawtooth', gain: 0.06, pan, glideTo: 165 });
      this.tone(290, 0.22, { type: 'square', gain: 0.035, pan, at: at(0.02) });
    } else {
      this.tone(880, 0.08, { type: 'triangle', gain: 0.12, pan });
      this.tone(1180, 0.07, { type: 'triangle', gain: 0.08, pan, at: at(0.08) });
    }
  }

  /** reaction 0..1 (faster => higher, brighter) */
  resolve(reaction: number, comboStep = 0) {
    this.ensure();
    const base = 440 + Math.round(reaction * 220);
    const idx = Math.min(SCALE.length - 1, 2 + comboStep);
    const n = SCALE[idx];
    this.tone(base, 0.09, { type: 'square', gain: 0.2 });
    this.tone(n * 2, 0.14, { type: 'triangle', gain: 0.16, at: this.now() + 0.03 });
    this.noise(0.06, { gain: 0.08, freq: 5200, type: 'highpass' });
  }

  swat() {
    this.ensure();
    this.noise(0.09, { gain: 0.22, freq: 900, type: 'lowpass', q: 0.7 });
    this.tone(180, 0.08, { type: 'square', gain: 0.12, glideTo: 90 });
  }

  miss() {
    this.ensure();
    this.tone(300, 0.22, { type: 'sawtooth', gain: 0.16, glideTo: 130 });
    this.noise(0.12, { gain: 0.06, freq: 500, type: 'lowpass' });
  }

  phaseSting(kind: PhaseKind) {
    this.ensure();
    const t = this.now();
    if (kind === 'lockin') {
      [392, 494, 587].forEach((f, i) => this.tone(f, 0.18, { type: 'triangle', gain: 0.18, at: t + i * 0.06 }));
    } else if (kind === 'finalpush') {
      [523, 440, 523, 659].forEach((f, i) => this.tone(f, 0.16, { type: 'square', gain: 0.18, at: t + i * 0.05 }));
    }
  }

  win() {
    this.ensure();
    const t = this.now();
    [392, 494, 587, 784].forEach((f, i) => {
      this.tone(f, 0.22, { type: 'square', gain: 0.2, at: t + i * 0.1 });
      this.tone(f * 2, 0.22, { type: 'triangle', gain: 0.1, at: t + i * 0.1 });
    });
  }

  lose() {
    this.ensure();
    const t = this.now();
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.3, { type: 'triangle', gain: 0.16, at: t + i * 0.14 }));
  }

  newBest() {
    this.ensure();
    const t = this.now();
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.16, { type: 'square', gain: 0.16, at: t + i * 0.07 }));
  }

  boost() {
    this.ensure();
    const t = this.now();
    [440, 587, 880].forEach((f, i) => this.tone(f, 0.14, { type: 'triangle', gain: 0.18, at: t + i * 0.05 }));
    this.noise(0.08, { gain: 0.06, freq: 6000, type: 'highpass' });
  }

  comboMilestone(step: number) {
    this.ensure();
    const t = this.now();
    const base = 523 + step * 40;
    [base, base * 1.5].forEach((f, i) => this.tone(f, 0.18, { type: 'square', gain: 0.16, at: t + i * 0.06 }));
  }

  whoosh() {
    this.ensure();
    this.noise(0.5, { gain: 0.12, freq: 700, type: 'lowpass', q: 0.6 });
    this.tone(140, 0.5, { type: 'triangle', gain: 0.1, glideTo: 320 });
  }

  // ── ambience ────────────────────────────────────────────────────────────────
  startAmbience(kind: Ambience) {
    this.ensure();
    if (!this.ctx) return;
    this.stopAmbience();
    const c = this.ctx;

    // Low room drone
    const drone = c.createOscillator();
    drone.type = 'sine';
    drone.frequency.value = kind === 'bedroom' ? 66 : 92;
    const droneG = c.createGain();
    droneG.gain.value = 0.12;
    drone.connect(droneG);
    droneG.connect(this.ambBus);
    drone.start();

    // Airy filtered noise (fan hum / rooftop breeze)
    const frames = Math.floor(c.sampleRate * 2);
    const buf = c.createBuffer(1, frames, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < frames; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filt = c.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = kind === 'bedroom' ? 420 : 900;
    const nG = c.createGain();
    nG.gain.value = kind === 'bedroom' ? 0.05 : 0.09;
    src.connect(filt);
    filt.connect(nG);
    nG.connect(this.ambBus);
    src.start();

    this.ambNodes = [drone, droneG, src, filt, nG];
    this.ambBus.gain.setTargetAtTime(0.5, c.currentTime, 0.6);
  }

  stopAmbience() {
    if (!this.ctx) return;
    this.ambBus.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.2);
    const nodes = this.ambNodes;
    this.ambNodes = [];
    window.setTimeout(() => {
      nodes.forEach((n) => {
        try {
          (n as OscillatorNode).stop?.();
        } catch {
          /* not a source */
        }
        try {
          n.disconnect();
        } catch {
          /* ignore */
        }
      });
    }, 400);
  }

  // ── evolving music bed ───────────────────────────────────────────────────────
  startMusic() {
    this.ensure();
    if (!this.ctx || this.musicOn) return;
    this.musicOn = true;
    this.step = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.1;
    this.musicBus.gain.setTargetAtTime(0.5, this.ctx.currentTime, 0.8);
    this.musicTimer = window.setInterval(() => this.scheduler(), 40);
  }

  setMusicPhase(phase: PhaseKind) {
    this.phase = phase;
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.musicOn = false;
    if (this.ctx) this.musicBus.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.3);
  }

  private scheduler() {
    if (!this.ctx) return;
    const tempo = this.phase === 'finalpush' ? 0.16 : this.phase === 'lockin' ? 0.2 : 0.26;
    while (this.nextNoteTime < this.ctx.currentTime + 0.2) {
      this.scheduleStep(this.step, this.nextNoteTime);
      this.nextNoteTime += tempo;
      this.step++;
    }
  }

  private scheduleStep(step: number, at: number) {
    if (!this.ctx) return;
    const bus = this.musicBus;
    // Bass every 4 steps
    if (step % 4 === 0) {
      const root = [110, 110, 98, 123][(step / 4) % 4 | 0];
      this.tone(root, 0.26, { type: 'triangle', gain: 0.18, at, bus });
    }
    // Arp
    const density = this.phase === 'finalpush' ? 1 : this.phase === 'lockin' ? 2 : 3;
    if (step % density === 0) {
      const note = SCALE[(step * 3) % SCALE.length];
      this.tone(note, 0.16, { type: 'square', gain: 0.07, at, bus });
    }
    // Percussion tick intensifies in later phases
    if (this.phase !== 'warmup' && step % 2 === 0) {
      this.noise(0.03, {
        gain: this.phase === 'finalpush' ? 0.06 : 0.035,
        freq: 6000,
        type: 'highpass',
        at,
        bus,
      });
    }
  }

  /** Full stop for scene teardown. */
  stopAll() {
    this.stopMusic();
    this.stopAmbience();
  }
}

export const Audio = new AudioManagerImpl();
