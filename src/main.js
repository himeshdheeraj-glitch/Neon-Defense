import './style.css';
import { Game } from './game/Game.js';
import { Auth } from './ui/Auth.js';

window.addEventListener('load', () => {
  const canvas = document.getElementById('gameCanvas');
  const hud = document.getElementById('hud');

  // Initialize Game
  const game = new Game(canvas);

  // Initialize Auth
  const auth = new Auth((username) => {
    console.log(`User ${username} logged in!`);
    hud.classList.remove('hidden');
    game.start();
  });

  // Check for existing session (Optional, maybe always ask for MVP)
  // auth.show(); 
});
