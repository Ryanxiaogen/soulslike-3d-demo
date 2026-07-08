import { Game } from './core/Game.js';

const canvas = document.getElementById('scene-canvas');
const game = new Game(canvas);
game.start();
