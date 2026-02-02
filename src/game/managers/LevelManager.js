export class LevelManager {
    constructor(game) {
        this.game = game;
        this.level = 1;
        this.maxLevels = 13;
        this.kills = 0;
        this.killsForNextLevel = 10;

        // Config per level
        this.levelConfig = {
            1: { spawnInterval: 2000, enemyHealth: 20, enemySpeed: 100, types: ['normal'], aggression: 0.1 },
            2: { spawnInterval: 1800, enemyHealth: 30, enemySpeed: 110, types: ['normal', 'heavy'], aggression: 0.5 }, // Intro Heavy
            3: { spawnInterval: 1600, enemyHealth: 40, enemySpeed: 120, types: ['normal', 'fast'], aggression: 0.6 },
            4: { spawnInterval: 1400, enemyHealth: 50, enemySpeed: 130, types: ['normal', 'fast', 'heavy'], aggression: 0.7 },
            5: { spawnInterval: 1200, enemyHealth: 70, enemySpeed: 140, types: ['armored'], aggression: 0.8 },
            6: { spawnInterval: 1100, enemyHealth: 90, enemySpeed: 150, types: ['normal', 'armored'], aggression: 0.85 },
            7: { spawnInterval: 1000, enemyHealth: 120, enemySpeed: 160, types: ['armored', 'heavy'], aggression: 0.9 },
            8: { spawnInterval: 900, enemyHealth: 150, enemySpeed: 170, types: ['heavy'], aggression: 0.95 },
            9: { spawnInterval: 800, enemyHealth: 200, enemySpeed: 180, types: ['armored', 'heavy'], aggression: 1.0 },
            10: { spawnInterval: 600, spawnCount: 1, enemyHealth: 300, enemySpeed: 200, types: ['normal', 'fast', 'armored'], aggression: 1.0 },
            // Scaling 11-12
            11: { spawnInterval: 650, enemyHealth: 320, enemySpeed: 210, types: ['heavy', 'armored'], aggression: 1.0 },
            12: { spawnInterval: 600, enemyHealth: 350, enemySpeed: 220, types: ['fast', 'heavy'], aggression: 1.0 },
            // LEVEL 13: THE BOSS
            13: { spawnInterval: 9999999, spawnCount: 1, enemyHealth: 10000, enemySpeed: 15, types: ['boss'], aggression: 1.0 }
        };
    }

    addKill() {
        this.kills++;
        this.game.upgradeManager.addXP(10 * this.level); // Just for XP number

        if (this.kills >= this.killsForNextLevel) {
            this.advanceLevel();
        }
    }

    advanceLevel() {
        if (this.level >= this.maxLevels) return; // Prevent going beyond max

        this.level++;
        this.kills = 0;
        this.killsForNextLevel = 5 + (this.level * 5); // Faster Progression (10, 15, 20...)

        // Config: If > 10, use 10 (or last defined)
        const config = this.getCurrentConfig();
        this.game.enemySpawnInterval = config.spawnInterval;

        // Speed Up Game
        this.game.gameSpeed += 0.1;

        // Notify HUD
        const lvlDisplay = document.getElementById('level-display');
        if (lvlDisplay) lvlDisplay.innerText = this.level;

        // Visuals & Healing (Moved from UpgradeManager)
        let levelMsg = `LEVEL UP!`;
        if (this.level === 13) levelMsg = "THE BOSS LEVEL";

        this.game.showDamage(this.game.player.x, this.game.player.y - 80, levelMsg, '#ffd700');
        this.game.player.health = this.game.player.maxHealth;
        document.getElementById('hp-display').innerText = Math.floor(this.game.player.health);

        // Unlock check
        this.game.upgradeManager.checkUnlocks(this.level);

        // Manual Boss Spawn for Final Level (13)
        if (this.level === 13) {
            console.log("BOSS LEVEL TRIGGERED");
            // Force spawn immediately
            this.game.spawnEnemy(config);
            // Ensure interval is set to infinite to prevent more spawns (handled by config)
        }

        console.log(`Level Up! Welcome to Level ${this.level}`);
    }

    getCurrentConfig() {
        return this.levelConfig[this.level] || this.levelConfig[10];
    }
}
