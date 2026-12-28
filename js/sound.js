// Every sound is a beep made on the spot, so there are no audio files. Sound starts off.

const sound = {
  on: false,
  context: null,
  volume: null,

  // Everything goes through one volume knob, so turning it down cuts everything at once.
  connect() {
    const context = new AudioContext();
    const volume = context.createGain();
    const soften = context.createBiquadFilter();
    volume.gain.value = 0;
    soften.type = 'lowpass';
    soften.frequency.value = 6000;
    volume.connect(soften);
    soften.connect(context.destination);
    this.context = context;
    this.volume = volume;
  },

  // Browsers only allow sound after a click, so nothing is set up until someone asks for it.
  async toggle() {
    if (!this.context) this.connect();
    this.on = !this.on;
    this.volume.gain.setTargetAtTime(this.on ? 3 : 0, this.context.currentTime, 0.01);
    if (this.on) await this.context.resume();
  },
};

// One beep. Pitches are in Hz and times in seconds. It can slide to another pitch, or start a little later.
function beep(pitch, secs, volume, { wave = 'triangle', to = 0, later = 0 } = {}) {
  if (!sound.on) return;
  const { context } = sound;
  const start = context.currentTime + later;

  const play = (pitch, to, volume, secs) => {
    const note = context.createOscillator();
    const fade = context.createGain();
    note.type = wave;
    note.frequency.setValueAtTime(pitch, start);
    if (to) note.frequency.exponentialRampToValueAtTime(to, start + secs);
    fade.gain.setValueAtTime(volume, start);
    fade.gain.exponentialRampToValueAtTime(volume * 0.12, start + secs);
    fade.gain.linearRampToValueAtTime(0, start + secs + 0.012);
    note.connect(fade);
    fade.connect(sound.volume);
    note.start(start);
    note.stop(start + secs + 0.02);
  };

  play(pitch, to, volume, secs);
  // Laptops and phones can't play the lowest thuds, so those also get a knock two octaves up.
  if (pitch < 200 && (wave === 'triangle' || wave === 'sine')) play(pitch * 4, to * 4, volume * 0.5, secs * 0.8);
}

// A few notes in a row.
function tune(pitches, gap, volume = 0.045, wave = 'triangle') {
  pitches.forEach((pitch, i) => beep(pitch, 0.11, volume, { wave, later: i * gap }));
}
