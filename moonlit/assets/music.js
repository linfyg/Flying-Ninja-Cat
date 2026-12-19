// A small offline score. All sounds come from oscillators and a short noise buffer.
class LanternMusic {
  constructor() {
    this.muted = false;
    try { this.muted = localStorage.getItem("flying-ninja-cat-muted") === "true"; } catch {}
    this.suspended = false;
    this.loops = new Set();
    this.track = null;
    this.step = 0;
    this.laps = 0;
    this.limits = {};
    const unlock = () => this.unlock();
    for (const event of ["pointerdown", "keydown"]) window.addEventListener(event, unlock, {capture:true});
  }
  unlock() {
    if (this.suspended || this.muted) return;
    try {
      if (!this.ctx) {
        const AudioAPI = window.AudioContext || window.webkitAudioContext;
        if (!AudioAPI) return;
        const ctx = this.ctx = new AudioAPI();
        this.gain = ctx.createGain();
        this.gain.gain.value = .29;
        this.gain.connect(ctx.destination);
        this.noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * .3), ctx.sampleRate);
        const raw = this.noise.getChannelData(0);
        for (let n = 0; n < raw.length; n++) raw[n] = Math.random() * 2 - 1;
        this.nextNote = ctx.currentTime + .04;
        this.timer = setInterval(() => this.schedule(), 55);
      }
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    } catch { /* A browser without audio support can still play. */ }
  }
  tone(note, t, duration, volume, type = "sine", end = note) {
    if (!this.ctx || !this.gain || this.suspended || this.muted) return;
    const c = this.ctx, oscillator = c.createOscillator(), envelope = c.createGain();
    const hz = n => 440 * 2 ** ((n - 69) / 12);
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(hz(note), t);
    if (end !== note) oscillator.frequency.exponentialRampToValueAtTime(hz(end), t + duration * .74);
    envelope.gain.setValueAtTime(.0001, t);
    envelope.gain.exponentialRampToValueAtTime(Math.max(.001, volume), t + Math.min(.009, duration * .2));
    envelope.gain.exponentialRampToValueAtTime(.0001, t + duration);
    oscillator.connect(envelope).connect(this.gain);
    oscillator.start(t);
    oscillator.stop(t + duration + .01);
  }
  breath(t, strength, length, freq) {
    if (!this.noise || this.suspended || this.muted) return;
    const c = this.ctx, hit = c.createBufferSource(), filter = c.createBiquadFilter(), env = c.createGain();
    hit.buffer = this.noise;
    filter.type = "bandpass"; filter.frequency.value = freq;
    env.gain.setValueAtTime(strength, t);
    env.gain.exponentialRampToValueAtTime(.0001, t + length);
    hit.connect(filter).connect(env).connect(this.gain);
    hit.start(t);
    hit.stop(t + length);
  }
  schedule() {
    if (!this.ctx || !this.track || this.muted || this.suspended || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    if (this.nextNote < now) this.nextNote = now + .018;
    const bars = [
      [62,69,74,76,78,76,74,69], [59,66,69,74,71,0,69,66],
      [55,62,67,69,74,0,71,69], [57,64,69,71,76,74,69,0],
      [62,69,78,81,83,81,78,76], [59,66,71,74,78,76,74,71],
      [55,62,71,74,76,74,71,69], [57,64,69,76,74,0,69,0]
    ];
    const bass = [38,35,31,33,38,35,31,33];
    while (this.nextNote < now + .16) {
      const st = this.step % 8, bar = Math.floor(this.step / 8) % bars.length;
      const note = bars[bar][st], t = this.nextNote;
      if (note) {
        this.tone(note, t, .61, st % 2 === 0 ? .126 : .087);
        this.tone(note + 12, t, .23, .024, "triangle");
        if (st === 2 || st === 5) this.tone(note, t + .34, .71, .038);
      }
      if (st === 0 || st === 4) {
        this.tone(bass[bar] + (st === 4 ? 7 : 0), t, .83, .16, "triangle");
        this.tone(46, t, .17, .08, "sine", 30);
      }
      if (st % 2) this.breath(t, .023, .063, 6000);
      if (this.loops.has("run")) this.breath(t, .025, .044, 870);
      if (this.loops.has("spin")) this.tone(83, t, .16, .03, "sine", 90);
      this.nextNote += this.track === "gameMusic" ? .172 : .24;
      this.step = (this.step + 1) % 64;
    }
  }
  music(name) { this.track = name; this.step = 0; this.nextNote = (this.ctx?.currentTime || 0) + .04; }
  stopMusic() { this.track = null; }
  stop(name) { this.loops.delete(name); }
  play(name, { loop = false, volume = .65 } = {}) {
    if (loop) { this.loops.add(name); return; }
    if (!this.ctx || this.muted || this.suspended) return;
    const t = this.ctx.currentTime, v = volume * .34;
    if ((this.limits[name] ?? -1) > t) return;
    this.limits[name] = t + (name === "silver" || name === "gold" ? .065 : .04);
    const notes = { gold: [86,93], silver: [81], bonus: [74,78,81,86],
      speed: [69,76,83], best: [81,85,88,93], button: [74,81], ropeCatch: [74,86],
      gameOver: [69,66,62,57], finish: [62,66,69,74,78,81,86], fade: [69,74,81] };
    if (name === "jump") this.tone(57, t, .21, v, "triangle", 80);
    if (name === "land") this.breath(t, .2, .13, 340);
    if (name === "shoot") { this.tone(82, t, .12, .09, "sine", 99); this.breath(t, .13, .11, 3400); }
    const gap = ["gameOver","finish"].includes(name) ? .13 : .06;
    notes[name]?.forEach((n, i) => this.tone(n, t + gap * i, gap * 4, v * .72));
  }
  setMuted(flag) {
    this.muted = Boolean(flag);
    try { localStorage.setItem("flying-ninja-cat-muted", String(this.muted)); } catch {}
    if (!this.muted) this.unlock();
    if (this.gain) this.gain.gain.setTargetAtTime(this.muted ? 0 : .29, this.ctx.currentTime, .012);
  }
  setSuspended(flag) {
    this.suspended = flag;
    if (!this.ctx) return;
    if (flag) this.ctx.suspend().catch(() => {});
    else if (!this.muted) this.ctx.resume().catch(() => {});
  }
}
