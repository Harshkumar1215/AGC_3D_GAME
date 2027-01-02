import './styles.css';
import { Game } from './game/Game';

const root = document.querySelector<HTMLElement>('#game-view');
if (!root) throw new Error('Missing #game-view element.');

const boot = document.getElementById('boot');
const home = document.getElementById('home-screen');
const campusTour = document.getElementById('campus-tour-card');

campusTour?.addEventListener('click', () => {
  if (!home || home.hidden) return;
  home.hidden = true;

  new Game(root).start().then(() => boot?.remove()).catch(error => {
    console.error(error);
    if (boot) boot.textContent = 'Campus could not start. Enable WebGL 2 and reload the page.';
  });
});
