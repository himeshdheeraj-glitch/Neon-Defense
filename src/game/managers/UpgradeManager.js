export class UpgradeManager {
    constructor(game) {
        this.game = game;
        this.xp = 0;
        this.level = 1;
        this.nextLevelXP = 100; // XP to reach level 2

        // Weapon definitions
        this.weapons = {
            'katana': {
                name: 'Katana',
                damage: 25,
                interval: 300, // Faster (was 400)
                color: '#ffffff',
                type: 'melee_scan',
                range: 90,
                description: 'Standard Ninja Blade'
            },
            'odachi': {
                name: 'Odachi',
                damage: 60, // High Damage
                interval: 600, // Faster (was 900)
                color: '#ef4444', // Red
                type: 'melee_scan',
                range: 150, // Long Reach
                description: 'Heavy Greatsword'
            },
            'fire_katana': {
                name: 'Fire Katana',
                damage: 30,
                interval: 350,
                color: '#f97316', // Orange
                type: 'melee_scan',
                effect: 'burn', // Special Effect
                range: 100,
                description: 'Burns Enemies'
            },
            'ninja_blades': {
                name: 'Ninja Blades',
                damage: 15,
                interval: 150,
                color: '#10b981',
                type: 'ranged',
                projectileType: 'blade',
                speed: 700
            },
            'chained_knife': {
                name: 'Chained Knife',
                damage: 1000, // One-shot kill
                interval: 800,
                color: '#f472b6',
                type: 'hybrid',
                projectileType: 'chain',
                speed: 600,
                range: 350
            },
            'm134_minigun': {
                name: 'M134 Minigun',
                damage: 120, // SUPER BUFFED (was 75)
                interval: 50, // Fast Fire Rate
                color: '#fbbf24',
                type: 'ranged',
                projectileType: 'bullet',
                speed: 1200,
                description: 'Machine Gun'
            }
        };

        this.unlockedWeapons = ['katana']; // Start with Katana only
    }

    addXP(amount) {
        this.xp += amount;
        const xpDisplay = document.getElementById('xp-display');
        if (xpDisplay) xpDisplay.innerText = this.xp;
    }

    checkUnlocks(level) {
        let newWeapon = null;
        if (level === 2) newWeapon = 'odachi';
        if (level === 3) newWeapon = 'ninja_blades';
        if (level === 4) newWeapon = 'fire_katana';
        if (level === 5) newWeapon = 'chained_knife';
        if (level === 10) newWeapon = 'm134_minigun';

        if (newWeapon && !this.unlockedWeapons.includes(newWeapon)) {
            this.unlockedWeapons.push(newWeapon);
            this.game.player.setWeapon(newWeapon);

            // Visual Notification
            this.game.showDamage(this.game.player.x, this.game.player.y - 100, `UNLOCKED: ${this.weapons[newWeapon].name}`, '#ffd700');
        }
    }

    getWeaponStats(id) {
        return this.weapons[id];
    }

    updateWeaponUI() {
        const toolbar = document.getElementById('weapon-toolbar');
        if (toolbar) {
            toolbar.style.display = 'none'; // Hidden per user request
            toolbar.innerHTML = '';
        }
    }
}
