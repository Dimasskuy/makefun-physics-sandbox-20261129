// SFX sintetis via WebAudio — tanpa file audio, tanpa network. Semua bunyi dibuat
// dari osilator + noise buffer saat pertama kali dipanggil (butuh gestur pengguna).
export function createAudio() {
  let ctx = null;
  let enabled = true;
  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }
  function noiseBuffer(duration) {
    const c = ensure();
    if (!c) return null;
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * duration), c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }
  function playNoise(duration, filterFreq, gainValue) {
    const c = ensure();
    if (!c || !enabled) return;
    try {
      const src = c.createBufferSource();
      src.buffer = noiseBuffer(duration);
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const gain = c.createGain();
      gain.gain.setValueAtTime(gainValue, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
      src.connect(filter).connect(gain).connect(c.destination);
      src.start();
    } catch { /* audio opsional */ }
  }
  function playTone(freqFrom, freqTo, duration, type, gainValue) {
    const c = ensure();
    if (!c || !enabled) return;
    try {
      const osc = c.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freqFrom, c.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), c.currentTime + duration);
      const gain = c.createGain();
      gain.gain.setValueAtTime(gainValue, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
      osc.connect(gain).connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + duration);
    } catch { /* audio opsional */ }
  }
  return {
    unlock() { ensure(); },
    setEnabled(v) { enabled = v; },
    isEnabled() { return enabled; },
    click() { playTone(660, 520, 0.06, 'square', 0.05); },
    thud(strength) {
      playNoise(0.09, 320, Math.min(0.25, 0.05 + strength * 0.12));
      playTone(120, 55, 0.1, 'sine', Math.min(0.2, 0.04 + strength * 0.08));
    },
    crack() { playNoise(0.12, 1400, 0.2); },
    boom() {
      playNoise(0.5, 220, 0.4);
      playTone(90, 28, 0.45, 'sine', 0.35);
    },
    pop() { playTone(420, 900, 0.09, 'sine', 0.12); },
    win() {
      playTone(523, 523, 0.12, 'triangle', 0.12);
      window.setTimeout(() => playTone(659, 659, 0.12, 'triangle', 0.12), 110);
      window.setTimeout(() => playTone(784, 784, 0.22, 'triangle', 0.14), 220);
    },
  };
}
