import './styles.css';
import { Game } from './game/Game';

const root = document.querySelector<HTMLElement>('#game-view');
if (!root) throw new Error('Missing #game-view element.');

const game = new Game(root);
void game.start();
