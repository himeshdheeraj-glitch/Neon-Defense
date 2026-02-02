import { Input } from './Input.js';
import { Player } from './entities/Player.js';
import { Enemy } from './entities/Enemy.js';
import { Particle } from './entities/Particle.js';
import { LevelManager } from './managers/LevelManager.js';
import { UpgradeManager } from './managers/UpgradeManager.js';
import { FloatingText } from './ui/FloatingText.js';

export class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width = window.innerWidth;
        this.height = this.canvas.height = window.innerHeight;

        this.isRunning = false;
        this.lastTime = 0;

        // Managers
        this.upgradeManager = new UpgradeManager(this);
        this.levelManager = new LevelManager(this);

        // Components
        this.input = new Input(this);
        this.player = new Player(this);

        // Entities
        this.projectiles = [];
        this.enemies = [];
        this.corpses = []; // Track dead enemy locations
        this.particles = [];
        this.groundEffects = []; // Visuals on the floor
        this.floatingTexts = [];
        this.score = 0;
        this.enemySpawnTimer = 0;
        this.enemySpawnInterval = 2000;

        // Mage Spawn Logic
        this.mageSpawnTimer = 0;
        this.mageInterval = 60000; // 1 minute

        // Resize listener
        window.addEventListener('resize', () => {
            this.width = this.canvas.width = window.innerWidth;
            this.height = this.canvas.height = window.innerHeight;
        });

        // Initialize UI
        setTimeout(() => this.upgradeManager.updateWeaponUI(), 0);

        // Restart buttons
        const restartBtn = document.getElementById('restart-btn');
        if (restartBtn) restartBtn.addEventListener('click', () => this.restart());

        const playAgainBtn = document.getElementById('play-again-btn');
        if (playAgainBtn) playAgainBtn.addEventListener('click', () => this.restart());
    }

    start() {
        this.isRunning = true;
        this.lastTime = 0;
        this.gameSpeed = 1.0;
        this.isPaused = false;

        // Reset Listener (Prevent duplicates)
        window.removeEventListener('keydown', this.pauseHandler);
        this.pauseHandler = (e) => {
            if (e.key === 'Escape' && this.isRunning) {
                this.togglePause();
            }
        };
        window.addEventListener('keydown', this.pauseHandler);

        requestAnimationFrame(this.animate.bind(this));
    }

    restart() {
        // Hide Screens
        document.getElementById('game-over-screen').classList.add('hidden');
        document.getElementById('victory-screen').classList.add('hidden');

        // Reset Stats
        this.score = 0;
        this.levelManager.level = 1;
        this.levelManager.kills = 0;
        this.levelManager.killsForNextLevel = 10;
        document.getElementById('level-display').innerText = 1;

        // Reset Entities
        this.player = new Player(this); // Reset Player completely
        this.enemies = [];
        this.projectiles = [];
        this.particles = [];
        this.floatingTexts = [];
        this.corpses = [];
        this.groundEffects = [];

        // Reset Spawners
        this.enemySpawnTimer = 0;

        // Reset Upgrades (Optional: keep upgrades? No, full restart usually resets)
        // For Roguelite, maybe keep some? Let's do full reset for now.
        this.upgradeManager = new UpgradeManager(this);
        this.upgradeManager.updateWeaponUI(); // Refresh UI with basic weapon

        // Reset Speed
        this.gameSpeed = 1.0;

        // Start
        this.start();
    }

    stop() {
        this.isRunning = false;
    }

    animate(timeStamp) {
        if (!this.isRunning) return;

        if (!this.lastTime) this.lastTime = timeStamp;
        const rawDeltaTime = timeStamp - this.lastTime;
        this.lastTime = timeStamp;

        // PAUSE CHECK
        if (this.isPaused) {
            // Draw Pause Overlay on top of frozen game
            this.ctx.save();
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            this.ctx.fillRect(0, 0, this.width, this.height);

            this.ctx.fillStyle = '#fff';
            this.ctx.font = 'bold 48px monospace';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('PAUSED', this.width / 2, this.height / 2);
            this.ctx.font = '24px monospace';
            this.ctx.fillText('Press ESC to Resume', this.width / 2, this.height / 2 + 40);
            this.ctx.restore();

            requestAnimationFrame(this.animate.bind(this));
            return;
        }

        // Apply Game Speed
        const deltaTime = rawDeltaTime * this.gameSpeed;

        // Clear canvas
        // FIXED: Use solid color to prevent "ghosting/3d trails"
        this.ctx.fillStyle = '#0f172a';
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Update & Draw
        this.update(deltaTime);
        this.draw(this.ctx);

        requestAnimationFrame(this.animate.bind(this));
    }

    update(deltaTime) {
        this.player.update(deltaTime);

        // Handle Projectiles
        this.projectiles.forEach(p => p.update(deltaTime));
        this.projectiles = this.projectiles.filter(p => !p.markedForDeletion);

        // Handle Enemies
        this.enemies.forEach(e => e.update(deltaTime));
        this.enemies = this.enemies.filter(e => !e.markedForDeletion);

        // Handle Particles
        this.particles.forEach(p => p.update(deltaTime));
        this.particles = this.particles.filter(p => !p.markedForDeletion);

        // Handle Floating Texts
        this.floatingTexts.forEach(t => t.update(deltaTime));
        this.floatingTexts = this.floatingTexts.filter(t => !t.markedForDeletion);

        // Limit entities to prevent freeze (Performance Optimization)
        if (this.particles.length > 200) this.particles.splice(0, this.particles.length - 200);
        if (this.projectiles.length > 50) this.projectiles.splice(0, this.projectiles.length - 50);
        if (this.floatingTexts.length > 30) this.floatingTexts.splice(0, this.floatingTexts.length - 30);

        // Spawning Enemies
        const config = this.levelManager.getCurrentConfig();
        this.enemySpawnInterval = config.spawnInterval;

        if (this.enemySpawnTimer > this.enemySpawnInterval) {
            const count = config.spawnCount || 1;
            for (let i = 0; i < count; i++) {
                this.spawnEnemy(config);
            }
            this.enemySpawnTimer = 0;
        } else {
            this.enemySpawnTimer += deltaTime;
        }

        // Mage Spawn Logic - DISABLED
        /*
        this.mageSpawnTimer += deltaTime;
        if (this.mageSpawnTimer >= 15000) { // 15 seconds
            this.spawnMage();
            this.mageSpawnTimer = 0;
        }
        */

        // Limit Corpses (Prevent memory leak)
        if (this.corpses.length > 20) {
            this.corpses.shift(); // Remove oldest
        }

        // Collision Detection
        this.checkCollisions();
    }

    spawnEnemy(config) {
        let fromLeft;

        // Level 10+ (Horde/Beast Mode): BOTH SIDES (Reverted from Right Only)
        // Levels 1-9: Random Sides
        fromLeft = Math.random() < 0.5;

        const x = fromLeft ? -30 : this.width + 30;
        const y = Math.random() * this.height;

        // Pick random type from allowed types
        const type = config.types[Math.floor(Math.random() * config.types.length)];

        const stats = {
            health: config.enemyHealth,
            speed: config.enemySpeed,
            type: type,
            aggression: config.aggression || 0.1 // Default low
        };

        this.enemies.push(new Enemy(this, x, y, stats));
    }

    spawnMage() {
        // Spawn from a random side edge
        const fromLeft = Math.random() < 0.5;
        const x = fromLeft ? -30 : this.width + 30;
        const y = this.height - 150; // Ground level-ish

        const stats = {
            health: 200, // Reasonable health
            speed: 150, // FASTER (was 80) to reach bodies in time
            type: 'mage',
            aggression: 0 // Passive
        };

        this.enemies.push(new Enemy(this, x, y, stats));
        this.showDamage(x, y - 80, "MAGE APPEARED", "#9333ea");
    }

    checkCollisions() {
        // Projectiles hitting Enemies
        this.projectiles.forEach(projectile => {
            if (projectile.markedForDeletion) return;

            if (projectile.isEnemy) {
                // Enemy Projectile -> hits Player
                const pRad = projectile.radius || 4;
                const player = this.player;
                // Simple Player Hitbox (Body center). Player w=32, h=48.
                const px = player.x;
                const py = player.y - 24;

                if (Math.abs(projectile.x - px) < 20 && Math.abs(projectile.y - py) < 30) {
                    const hit = player.takeDamage(projectile.damage);
                    if (hit) {
                        this.showDamage(player.x, player.y - 50, `-${projectile.damage}`, '#ff0000');
                        this.createExplosion(player.x, player.y - 20, '#ff0000');
                        projectile.markedForDeletion = true;
                    }
                }

            } else {
                // Player Projectile -> hits Enemies
                this.enemies.forEach(enemy => {
                    if (enemy.markedForDeletion || enemy.isDead) return;

                    // AABB Collision (Rectangular Hitbox)
                    const visualHeight = enemy.height * 1.4;

                    const left = enemy.x - enemy.width / 2;
                    const right = enemy.x + enemy.width / 2;
                    const bottom = enemy.y;
                    const top = enemy.y - visualHeight;

                    const pRad = projectile.radius || 4;

                    if (
                        projectile.x + pRad > left &&
                        projectile.x - pRad < right &&
                        projectile.y + pRad > top &&
                        projectile.y - pRad < bottom
                    ) {
                        // Piercing Logic (Chain)
                        if (projectile.projectileType === 'chain') {
                            if (!projectile.hitIds.includes(enemy.id)) {
                                enemy.takeDamage(projectile.damage, projectile.damageType);
                                projectile.hitIds.push(enemy.id);
                                // Do NOT delete projectile
                            }
                        } else {
                            // Normal Projectile
                            enemy.takeDamage(projectile.damage, projectile.damageType);
                            projectile.markedForDeletion = true;
                        }
                    }
                });
            }
        });
    }

    showDamage(x, y, amount, color) {
        this.floatingTexts.push(new FloatingText(amount, x, y, color));
    }

    gameOver() {
        this.stop();
        this.player.triggerDeath();
        // Force one last draw to show the death pose
        this.draw(this.ctx);

        document.getElementById('game-over-screen').classList.remove('hidden');
        document.getElementById('final-score').innerText = this.score;
    }

    victory() {
        this.stop();
        const screen = document.getElementById('victory-screen');
        screen.classList.remove('hidden');

        // Update text to THE END
        // Assuming there's an h1 or we just append/replace
        const h1 = screen.querySelector('h1');
        if (h1) h1.innerText = "THE END";

        const p = screen.querySelector('p');
        if (p) p.innerText = "You have defeated the Boss!";
    }

    createExplosion(x, y, color) {
        // Reduced particle count for performance
        for (let i = 0; i < 4; i++) {
            this.particles.push(new Particle(this, x, y, color));
        }
    }

    addGroundEffect(x, y, type) {
        // Simple object for ground decal
        this.groundEffects.push({
            x: x,
            y: y,
            type: type,
            life: 255, // Opacity basically
            decay: 0.5 // Fade speed
        });
    }

    draw(ctx) {
        // Draw Floor
        const groundY = this.height - 150;

        // Ground Effects (Smashed Ground)
        this.groundEffects.forEach(g => {
            ctx.save();
            ctx.translate(g.x, groundY);
            ctx.globalAlpha = g.life / 255;

            if (g.type === 'smash') {
                // Draw Cracks
                ctx.strokeStyle = '#16a34a'; // Greenish crack
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(-30, 0);
                ctx.lineTo(30, 0);
                ctx.moveTo(0, -10);
                ctx.lineTo(0, 10);
                ctx.moveTo(-20, -10);
                ctx.lineTo(-10, 0);
                ctx.moveTo(20, -10);
                ctx.lineTo(10, 0);
                ctx.stroke();

                // Dark spot
                ctx.fillStyle = '#000';
                ctx.beginPath();
                ctx.ellipse(0, 0, 40, 10, 0, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.restore();

            // Fade logic
            g.life -= g.decay;
        });
        // Remove dead effects
        this.groundEffects = this.groundEffects.filter(g => g.life > 0);


        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.lineTo(this.width, groundY);
        ctx.stroke();

        this.player.draw(ctx);
        this.projectiles.forEach(p => p.draw(ctx));
        this.enemies.forEach(e => e.draw(ctx));
        this.particles.forEach(p => p.draw(ctx));
        this.floatingTexts.forEach(t => t.draw(ctx)); // Draw on top
    }
}
