import '../styles.css';
import { Game } from './game/Game';

const root = document.querySelector<HTMLElement>('#game-view');
if (!root) throw new Error('Missing #game-view element.');

const boot = document.getElementById('boot');
const progressFill = document.getElementById('boot-progress-fill');
const progressText = document.getElementById('boot-progress-text');
const bootStatus = document.getElementById('boot-status');
const stages = [
  { at: 18, text: 'Preparing 3D environment' },
  { at: 42, text: 'Loading campus textures' },
  { at: 66, text: 'Building campus structures' },
  { at: 86, text: 'Starting physics and traffic' },
  { at: 96, text: 'Almost ready' },
];
let progress = 0;
let gameReady = false;

const progressTimer = window.setInterval(() => {
  progress = Math.min(gameReady ? 100 : 92, progress + 1);
  const stage = stages.filter(item => progress >= item.at).at(-1);
  if (progressFill) progressFill.style.width = `${progress}%`;
  if (progressText) progressText.textContent = `${progress}%`;
  if (stage && bootStatus) bootStatus.textContent = stage.text;
  if (gameReady && progress === 100) {
    window.clearInterval(progressTimer);
    if (bootStatus) bootStatus.textContent = 'Campus ready';
    boot?.classList.add('boot-ready');
    window.setTimeout(() => boot?.remove(), 500);
  }
}, 70);

new Game(root).start().then(() => {
  gameReady = true;
}).catch(error => {
  window.clearInterval(progressTimer);
  console.error(error);
  if (boot) boot.textContent = 'Campus could not start. Enable WebGL 2 and reload the page.';
});
