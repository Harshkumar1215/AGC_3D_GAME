import './styles.css';
import { Game } from './game/Game';

const root = document.querySelector<HTMLElement>('#game-view');
if (!root) throw new Error('Missing #game-view element.');

const boot = document.getElementById('boot');
new Game(root).start().then(() => boot?.remove()).catch(error => {
  console.error(error);
  if (boot) boot.textContent = 'Campus could not start. Enable WebGL 2 and reload the page.';
});
