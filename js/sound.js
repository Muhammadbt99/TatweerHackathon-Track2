// The soft sound of a new arrival: two notes, and the rattle of the flaps. Made here, so there is
// no sound file. Browsers only allow sound after somebody taps, so it starts switched off.
let audio = null, on = false;

export const soundIsOn = () => on;

export function switchSound() {
  on = !on;
  if (on) {
    audio ??= new AudioContext();
    audio.resume();
    ding();
  }
}

function note(pitch, start, length, loud) {
  const tone = audio.createOscillator(), volume = audio.createGain();
  tone.type = 'sine';
  tone.frequency.value = pitch;
  volume.gain.setValueAtTime(0, start);
  volume.gain.linearRampToValueAtTime(loud, start + 0.02);
  volume.gain.exponentialRampToValueAtTime(0.0001, start + length);
  tone.connect(volume).connect(audio.destination);
  tone.start(start);
  tone.stop(start + length);
}

// One flap landing: a very short burst of noise.
function clack(start, loud) {
  const length = Math.floor(audio.sampleRate * 0.02);
  const buffer = audio.createBuffer(1, length, audio.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
  const noise = audio.createBufferSource(), tone = audio.createBiquadFilter(), volume = audio.createGain();
  noise.buffer = buffer;
  tone.type = 'bandpass';
  tone.frequency.value = 1900;
  volume.gain.value = loud;
  noise.connect(tone).connect(volume).connect(audio.destination);
  noise.start(start);
}

export function ding() {
  if (!on) return;
  const start = audio.currentTime + 0.02;
  for (let i = 0; i < 14; i++) clack(start + i * 0.062, 0.16);
  note(659.3, start + 0.1, 1.1, 0.09);
  note(523.3, start + 0.42, 1.5, 0.09);
}
