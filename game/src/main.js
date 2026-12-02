// Sunnybrook Garden: bootstrap. Opens the garden, wires mouse and keyboard,
// and paints every animation frame. With ?shot=<name>&seed=<n> in the URL it
// stages one of the deterministic screenshot scenes instead of a fresh game.
import { newGame } from './state.js';
import { render, statusLine } from './render.js';
import { handleClick, handleKey, handleMouseMove } from './input.js';
import { describeScene, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '7') || 7;

const state = shotName ? stageShot(shotName, seed) : newGame(seed);
if (shotName) {
  document.title = `Sunnybrook Garden — shot ${shotName}`;
  console.log(`[shot] ${shotName}: ${describeScene(state)}`);
}

canvas.addEventListener('click', (event) => handleClick(state, canvas, event, performance.now()));
canvas.addEventListener('mousemove', (event) => handleMouseMove(state, canvas, event));
window.addEventListener('keydown', (event) => {
  if ([' ', 'ArrowUp', 'ArrowDown'].includes(event.key)) event.preventDefault();
  handleKey(state, event, performance.now());
});

function frame(now) {
  render(ctx, state, now);
  if (!shotName && Math.floor(now / 500) !== Math.floor((now - 16) / 500)) {
    document.title = `Sunnybrook Garden — ${statusLine(state)}`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
