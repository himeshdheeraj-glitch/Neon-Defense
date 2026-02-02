export class Projectile {
    constructor(game, x, y, angle, stats) {
        this.game = game;
        this.x = x;
        this.y = y;
        this.startX = x;
        this.startY = y;

        this.speed = stats.speed || 800; // Use stats speed
        this.radius = 4;
        this.angle = angle;
        this.markedForDeletion = false;

        this.damage = stats.damage;
        this.color = stats.color;
        this.damageType = stats.type;
        this.projectileType = stats.projectileType || 'orb';

        this.rotation = 0;

        this.returnToPlayer = false;
        this.maxRange = stats.range || 1000;
        this.distTraveled = 0;
        this.hitIds = []; // Track enemies hit by this projectile (for piercing)

        this.isEnemy = stats.isEnemy || false; // Friendly Fire logic
    }

    update(deltaTime) {
        if (this.projectileType === 'chain') {
            this.updateChain(deltaTime);
        } else {
            // Standard Movement
            const moveStep = this.speed * (deltaTime / 1000);
            this.x += Math.cos(this.angle) * moveStep;
            this.y += Math.sin(this.angle) * moveStep;
            this.distTraveled += moveStep;

            // Melee Slash short range check
            if (this.projectileType === 'melee' && this.distTraveled > (this.maxRange || 60)) {
                this.markedForDeletion = true;
            }
        }

        // Rotation for blades
        if (this.projectileType === 'blade' || this.projectileType === 'shuriken') {
            this.rotation += 15 * (deltaTime / 1000);
        }

        // Cleanup if off screen (unless chain returning)
        if (this.projectileType !== 'chain') {
            if (this.x < 0 || this.x > this.game.width ||
                this.y < 0 || this.y > this.game.height) {
                this.markedForDeletion = true;
            }
        }
    }

    updateChain(deltaTime) {
        const player = this.game.player;
        const moveStep = this.speed * (deltaTime / 1000);

        if (!this.returnToPlayer) {
            // Moving Out
            this.x += Math.cos(this.angle) * moveStep;
            this.y += Math.sin(this.angle) * moveStep;
            this.distTraveled += moveStep;

            if (this.distTraveled >= this.maxRange) {
                this.returnToPlayer = true;
            }
        } else {
            // returning to player
            const dx = player.x - this.x;
            const dy = (player.y - 30) - this.y; // Aim for chest
            const dist = Math.hypot(dx, dy);

            if (dist < 20) {
                this.markedForDeletion = true;
                return;
            }

            const angleToPlayer = Math.atan2(dy, dx);
            this.x += Math.cos(angleToPlayer) * moveStep;
            this.y += Math.sin(angleToPlayer) * moveStep;
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle + this.rotation);

        ctx.fillStyle = this.color;

        // Shadow/Glow effect REMOVED for Performance
        // ctx.shadowBlur = 10;
        // ctx.shadowColor = this.color;

        if (this.projectileType === 'blade' || this.projectileType === 'shuriken') {
            // 3-blade Ninja Star
            ctx.beginPath();
            for (let i = 0; i < 3; i++) {
                ctx.rotate(Math.PI * 2 / 3);
                ctx.moveTo(0, 0);
                ctx.lineTo(12, 0); // Exaggerated blades
                ctx.lineTo(0, 4);
            }
            ctx.fill();
        } else if (this.projectileType === 'chain') {
            // Chain Head
            ctx.beginPath();
            ctx.moveTo(10, 0);
            ctx.lineTo(-5, 5);
            ctx.lineTo(-5, -5);
            ctx.fill();

            // Draw Chain Link back to player (visual only)
            ctx.restore(); // Undo local transform to draw global line
            ctx.save();
            ctx.strokeStyle = '#555';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(this.x, this.y);
            ctx.lineTo(this.game.player.x, this.game.player.y - 30);
            ctx.stroke();
            ctx.restore();
            return; // Already restored
        } else if (this.projectileType === 'melee') {
            // Simple slash visual
            // handled mostly by swift motion, but let's draw a trail
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.beginPath();
            ctx.arc(0, 0, 20, 0, Math.PI * 2); // Flash
            ctx.fill();
        } else if (this.projectileType === 'knife') {
            // Thin dagger
            ctx.beginPath();
            ctx.moveTo(10, 0);
            ctx.lineTo(-5, 3);
            ctx.lineTo(-5, -3);
            ctx.fill();
        } else if (this.projectileType === 'bullet') {
            // Minigun Bullet (Tracer)
            ctx.fillStyle = '#fde047'; // Bright Yellow
            // No Shadow, No Glow -> Pure Performance

            ctx.beginPath();
            ctx.fillRect(0, -2, 15, 4); // Long streak
        } else {
            // Default Orb
            ctx.beginPath();
            ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }
}
