// Tiny synthesized sounds (WebAudio oscillators, no audio files): a soft plip for
// planting, a splashy noise for watering, a happy chirp for harvests, a coin
// jingle for selling. Nothing loads over the network.
let audioCtx = null;

function ctx() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone(freq, dur, type, vol, when = 0) {
  const ac = ctx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol, ac.currentTime + when);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(ac.currentTime + when);
  osc.stop(ac.currentTime + when + dur + 0.02);
}

export function playSound(name, muted) {
  if (muted) return;
  try {
    if (name === 'plant') tone(340, 0.12, 'sine', 0.12);
    else if (name === 'water') {
      tone(520, 0.09, 'triangle', 0.08);
      tone(660, 0.09, 'triangle', 0.06, 0.07);
      tone(780, 0.12, 'triangle', 0.05, 0.14);
    } else if (name === 'harvest') {
      tone(660, 0.1, 'sine', 0.12);
      tone(880, 0.16, 'sine', 0.12, 0.08);
    } else if (name === 'sell') {
      tone(988, 0.09, 'square', 0.05);
      tone(1319, 0.14, 'square', 0.05, 0.08);
    } else if (name === 'click') tone(440, 0.05, 'sine', 0.06);
    else if (name === 'error') tone(180, 0.15, 'sawtooth', 0.06);
  } catch {
    // Audio is decoration; a browser without it still plays fine.
  }
}
