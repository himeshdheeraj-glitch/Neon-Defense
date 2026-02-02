import { Projectile } from './Projectile.js';

export class Enemy {
    constructor(game, x, y, stats) {
        this.game = game;
        this.x = x;
        this.y = y;
        this.id = Math.random();

        this.isDead = false;
        this.deathTimer = 0;

        this.type = stats.type || 'normal';
        this.width = 30;
        this.height = 48;

        // Visuals matching Player (Step 828 Polish)
        this.color = '#ef4444';
        if (this.type === 'armored') this.color = '#fbbf24';
        if (this.type === 'heavy') this.color = '#a855f7';
        if (this.type === 'fast') this.color = '#10b981';

        this.speed = stats.speed || 100;
        this.health = stats.health || 20;
        this.maxHealth = this.health;
        this.markedForDeletion = false;

        // Physics (Simple)
        this.groundY = game.height - 150;
        this.y = this.groundY;

        this.walkCycle = 0;

        // Combat Stats
        this.attackRange = 60;
        this.attackCooldown = 1.5;
        this.attackTimer = 0;
        this.isAttacking = false;

        // Status Effects
        this.isBurning = false;
        this.burnTimer = 0;
        this.burnTickTimer = 0;
        this.burnDuration = 0;

        // NO DASH, NO SKILLS (Reverted)

        if (this.type === 'fast') {
            this.attackRange = 300;
            this.attackCooldown = 2.0;
            this.scale = 0.9;
            this.width *= 0.9;
            this.height *= 0.9;
        } else if (this.type === 'heavy') {
            this.attackRange = 100;
            this.attackCooldown = 2.5;
            this.scale = 1.6; // BIGGER
            this.width *= 1.6;
            this.height *= 1.6;
            this.health *= 2.0; // Tougher
        } else if (this.type === 'armored') {
            this.attackRange = 70;
            this.attackCooldown = 1.0;
            this.scale = 1.2;
            this.width *= 1.2;
            this.height *= 1.2;
            this.health *= 2.0; // Tougher
        } else if (this.type === 'armored') {
            this.attackRange = 70;
            this.attackCooldown = 1.0;
            this.scale = 1.2;
            this.width *= 1.2;
            this.height *= 1.2;
        } else if (this.type === 'mage') {
            this.color = '#9333ea'; // Purple
            this.reviveCount = 0;
            this.maxRevives = 2;
            this.reviveTimer = 0;
            this.targetCorpse = null;
        } else if (this.type === 'boss') {
            this.color = '#16a34a'; // Hulk Green
            this.scale = 3.0; // BIG
            this.width *= 2.5; // Wider hitbox
            this.height *= 3.0;
            this.health = stats.health || 10000;
            this.maxHealth = this.health;
            this.speed = 50; // Slow

            // Boss Abilities
            // Boss Abilities
            this.jumpTimer = 5.0; // Trigger IMMEDIATE JUMP on spawn
            this.jumpInterval = 5.0; // Every 5s
            this.isJumping = false;
            this.verticalSpeed = 0;
            this.jumpVx = 0;
        } else {
            this.scale = 1.0;
        }
    }

    updateBoss(dt) {
        // Boss Logic

        // 1. Jump Attack Logic
        if (this.isJumping) {
            // physics for jump
            this.y += this.verticalSpeed * dt;
            this.verticalSpeed += 1500 * dt; // Gravity

            // Ground Hit (Smash)
            if (this.y >= this.groundY) {
                this.y = this.groundY;
                this.isJumping = false;
                this.verticalSpeed = 0;

                // SMASH EFFECT
                this.game.createExplosion(this.x, this.y, '#16a34a');
                this.game.createExplosion(this.x - 50, this.y, '#16a34a');
                this.game.createExplosion(this.x + 50, this.y, '#16a34a');

                // Add Ground Decal (Persistent Visual)
                this.game.addGroundEffect(this.x, this.y, 'smash');

                // Screen Shake (simulated by text pop? or just visual)
                this.game.showDamage(this.x, this.y - 150, "SMASH!", "#ffffff");

                // AOE DAMAGE
                const dist = Math.abs(this.game.player.x - this.x);
                if (dist < 300 && Math.abs(this.game.player.y - this.y) < 100) {
                    const hit = this.game.player.takeDamage(40); // Big Damage
                    if (hit) {
                        this.game.showDamage(this.game.player.x, this.game.player.y - 50, "-40", "#ff0000");
                    }
                }
            }
            return; // Can't move while mid-air
        }

        this.jumpTimer += dt;
        if (this.jumpTimer > this.jumpInterval) {
            // Trigger Jump
            this.isJumping = true;
            this.verticalSpeed = -800; // Jump Force
            this.jumpTimer = 0;
            this.game.showDamage(this.x, this.y - 200, "ROAR!", "#16a34a");
            return;
        }

        // 2. Movement (Slow Chase)
        const targetX = this.game.player.x;
        const dx = targetX - this.x;
        if (Math.abs(dx) > 50) {
            this.x += Math.sign(dx) * this.speed * dt;
            this.facing = Math.sign(dx);
            this.walkCycle += dt * 3; // Slow heavy steps
        } else {
            this.walkCycle = 0;
        }
    }

    updateMage(dt) {
        // 1. Check Revive Limit
        if (this.reviveCount >= this.maxRevives) {
            // Job Done: Flee or Idle
            // Let's just wander away or fade out. Fleeing is good.
            const fromLeft = this.x < 0; // if it spawned left
            // Actually just run towards nearest edge
            const dir = this.x < this.game.width / 2 ? -1 : 1;
            this.x += dir * this.speed * dt;
            this.facing = dir;
            this.walkCycle += dt * 5;

            // Despawn if offscreen
            if (this.x < -100 || this.x > this.game.width + 100) {
                this.markedForDeletion = true;
            }
            return;
        }

        // 2. Find Corpse
        if (!this.targetCorpse) {
            // Find nearest
            let nearest = null;
            let minDst = Infinity;

            // Iterate backwards to find recent ones?
            for (let i = this.game.corpses.length - 1; i >= 0; i--) {
                const c = this.game.corpses[i];
                if (c.claimed) continue;

                // EXPIRE CHECK: If body is gone visually (>8s), ignore it
                if (Date.now() - c.time > 8000) continue;

                // RESTRICTION: Red (normal) or Orange (armored) only
                // Fast (Green) and Heavy (Purple) are ignored
                if (c.type !== 'normal' && c.type !== 'armored') continue;

                const dst = Math.abs(this.x - c.x);
                if (dst < minDst) {
                    minDst = dst;
                    nearest = c;
                }
            }

            if (nearest) {
                this.targetCorpse = nearest;
                nearest.claimed = true; // Claim it
            }
        }

        // 3. Move to Corpse or Revive
        if (this.targetCorpse) {
            const dx = this.targetCorpse.x - this.x;
            const dist = Math.abs(dx);

            if (dist > 10) { // Walk CLOSER
                // Move towards
                this.x += Math.sign(dx) * this.speed * dt;
                this.facing = Math.sign(dx);
                this.walkCycle += dt * 5;
            } else {
                // In range: Revive Channel
                this.reviveTimer += dt;
                this.walkCycle = 0; // Stand still

                // Visual Channeling
                if (Math.random() < 0.1) this.game.createExplosion(this.x, this.y - 40, '#d8b4fe');

                if (this.reviveTimer > 2.0) { // 2 seconds to revive
                    this.revive(this.targetCorpse);
                    this.reviveCount++;
                    this.targetCorpse = null;
                    this.reviveTimer = 0;
                }
            }
        } else {
            // No corpses? Wander / Wait
            // Just idle
            this.walkCycle = 0;
        }
    }

    revive(corpse) {
        // Remove from list
        const idx = this.game.corpses.indexOf(corpse);
        if (idx > -1) this.game.corpses.splice(idx, 1);

        // Find the visual body
        const deadEntity = this.game.enemies.find(e => e.id === corpse.id);

        if (deadEntity) {
            // RESURRECT EXISTING
            deadEntity.isDead = false;
            deadEntity.markedForDeletion = false;
            deadEntity.deathTimer = 0;
            deadEntity.health = deadEntity.maxHealth; // Full heal? Or partial? Let's go full.
            deadEntity.color = '#a855f7'; // Purple (Revived look)

            // Visual Pop
            this.game.createExplosion(deadEntity.x, deadEntity.y, '#9333ea');
            this.game.showDamage(deadEntity.x, deadEntity.y - 60, "RISEN!", "#9333ea");
        } else {
            // Fallback: Spawn new if original is gone
            const stats = {
                health: 50,
                speed: 100,
                type: corpse.type || 'normal',
                aggression: 1.0
            };
            if (stats.type === 'heavy') stats.health = 100;
            if (stats.type === 'fast') stats.speed = 200;

            const newEnemy = new Enemy(this.game, corpse.x, corpse.y, stats);
            newEnemy.color = '#a855f7';
            this.game.enemies.push(newEnemy);
            this.game.createExplosion(corpse.x, corpse.y, '#9333ea');
        }
    }

    applyBurn() {
        if (!this.isBurning) {
            this.isBurning = true;
            this.burnDuration = 5.0; // Burn for 5 seconds
            this.game.createExplosion(this.x, this.y, '#f97316');
        } else {
            this.burnDuration = 5.0; // Refresh
        }
    }

    update(deltaTime) {
        if (this.isDead) {
            // LAGG FIX: Instant clean up at Level 10+ (Horde Mode)
            if (this.game.levelManager.level >= 10) {
                this.markedForDeletion = true;
                return;
            }

            this.deathTimer += deltaTime / 1000;
            if (this.deathTimer > 4) this.markedForDeletion = true; // Visuals stay for 4s (was 8s)
            if (this.y < this.groundY) this.y += 500 * (deltaTime / 1000);
            return;
        }

        const dt = deltaTime / 1000;

        // --- MAGE LOGIC ---
        if (this.type === 'mage') {
            this.updateMage(dt);
            this.y = this.groundY;
            return; // Skip normal behavior
        }

        // --- BOSS LOGIC ---
        if (this.type === 'boss') {
            this.updateBoss(dt);
            return;
        }

        // --- BURN LOGIC ---
        if (this.isBurning) {
            this.burnDuration -= dt;
            this.burnTickTimer -= dt;

            // DoT Effect
            if (this.burnTickTimer <= 0) {
                this.takeDamage(2, 'fire'); // 2 dmg per tick
                this.burnTickTimer = 0.5; // Tick every 0.5s
                this.game.createExplosion(this.x, this.y - 20, '#f97316'); // Fire particle
            }

            // Spread Fire (Contagious)
            this.game.enemies.forEach(other => {
                if (other === this || other.isDead || other.markedForDeletion || other.isBurning) return;

                // Distance check for spread (Body touch)
                const dist = Math.abs(this.x - other.x);
                if (dist < (this.width + other.width) * 0.8) {
                    other.applyBurn(); // Ignite neighbor
                }
            });

            if (this.burnDuration <= 0) this.isBurning = false;

            // Visual override
            this.color = '#f97316'; // Turn orange while burning
        } else {
            // Restore Color (Naive reset, ideally store original)
            if (this.type === 'normal') this.color = '#ef4444';
            if (this.type === 'armored') this.color = '#fbbf24';
            if (this.type === 'heavy') this.color = '#a855f7';
            if (this.type === 'fast') this.color = '#10b981';
        }

        const targetX = this.game.player.x;
        let direction = Math.sign(targetX - this.x);

        // --- BURN OVERRIDE (PANIC) ---
        if (this.isBurning) {
            // Run AWAY from player / Back to spawn (Edges)
            // If on left side of player, run left (-1). If on right, run right (1).
            direction = Math.sign(this.x - targetX);
            if (direction === 0) direction = -1; // Fallback

            // Visual Panic Speed (Optional: Run faster?)
            // For now, normal speed but retreating.
        }

        const dist = Math.abs(this.x - targetX);

        // Update Facing
        if (direction !== 0) this.facing = direction;

        if (this.attackTimer > 0) this.attackTimer -= dt;

        // Simple Behavior: Move or Attack
        if (this.isBurning) {
            // FLEEING: Just Move, Don't Attack
            this.x += direction * this.speed * dt;
            this.walkCycle += dt * 15; // Panic running (faster feet)
            this.isAttacking = false;
        } else if (dist > this.attackRange) {
            // Normal Chasing
            this.x += direction * this.speed * dt;
            this.walkCycle += dt * 8;
            this.isAttacking = false;
        } else {
            // Attacking
            this.walkCycle = 0;
            if (this.attackTimer <= 0) {
                this.performAttack();
            }
        }

        this.y = this.groundY;
    }

    performAttack() {
        this.isAttacking = true;
        this.attackTimer = this.attackCooldown;

        // Ranged (Fixed: STATIC IMPORT)
        if (this.type === 'fast') {
            const stats = { type: 'blade', speed: 500, damage: 10, color: '#10b981', isEnemy: true }; // isEnemy added
            const angle = Math.atan2((this.game.player.y - 40) - (this.y - 40), this.game.player.x - this.x);
            // Projectile class is imported at top, safe to use.
            const p = new Projectile(this.game, this.x, this.y - 40, angle, stats);
            this.game.projectiles.push(p);
            return;
        }

        // Melee (Simple Distance Check, Removed complex hitbox scan)
        const range = this.attackRange + 20;
        const dist = Math.abs(this.x - this.game.player.x);

        if (dist <= range && Math.abs(this.y - this.game.player.y) < 60) {
            let damage = 10;
            if (this.type === 'heavy') damage = 30;
            if (this.type === 'armored') damage = 15;

            const hit = this.game.player.takeDamage(damage);
            if (hit) {
                this.game.showDamage(this.game.player.x, this.game.player.y - 60, `-${damage}`, '#ef4444');
                this.game.createExplosion(this.game.player.x, this.game.player.y, '#ef4444');
            }
        }
    }

    takeDamage(amount, type) {
        if (this.isDead) return;

        // Simple Resistance
        if (this.type === 'armored') amount *= 0.5;
        if (this.type === 'boss') amount *= 0.2; // Massive Resistance (80% reduction)

        this.health -= amount;
        this.game.createExplosion(this.x, this.y, this.color);
        this.game.showDamage(this.x, this.y - 60, `-${Math.floor(amount)}`, type === 'fire' ? '#f97316' : '#fff');

        if (this.health <= 0) {
            this.isDead = true;
            this.game.score += 10;
            if (this.game.levelManager) {
                this.game.levelManager.addKill();
            }

            // Register Corpse (If not a mage itself, to avoid mage-revive-mage loop loops?)
            // Actually reviving mages might be OP, let's allow it but they only revive others.
            if (this.type !== 'mage') {
                this.game.corpses.push({
                    id: this.id, // Link to visual entity
                    x: this.x,
                    y: this.y,
                    type: this.type,
                    time: Date.now()
                });
            }

            // BOSS DEATH -> VICTORY
            if (this.type === 'boss') {
                setTimeout(() => {
                    this.game.victory();
                }, 4000); // 4 seconds to watch him fall
            }
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);

        if (this.isDead) {
            ctx.rotate(Math.PI / 2);
            ctx.translate(0, -15);
        }

        if (this.facing === -1) ctx.scale(-1, 1);
        // If facing undefined, default is right? 
        // We added `this.facing` to update() but need to make sure it's used.
        // Actually, previous simple Draw checked `targetX` directly.
        // Let's stick to checking `targetX` here for robustness if `this.facing` isn't perfect.
        // Or just trust the `update` logic. Let's start with trust.
        // Wait, I added `this.facing = direction` in update above. Good.

        // Stickman Styling
        const baseScale = this.height / (48 * this.scale); // Normalization
        ctx.scale(baseScale * this.scale, baseScale * this.scale);

        ctx.strokeStyle = this.color;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // shadowBlur Removed for performance
        // ctx.shadowBlur = 0;
        // ctx.shadowColor = this.color;

        // 1. Legs
        const runAnim = Math.sin(this.walkCycle * 5); // Simple sine
        const legAngle = runAnim * 0.8;

        ctx.beginPath();
        const bKneeX = -10 + Math.sin(legAngle) * 15;
        const bKneeY = -5 + Math.abs(Math.cos(legAngle)) * 5;
        ctx.moveTo(0, -20);
        ctx.quadraticCurveTo(bKneeX, bKneeY, -15 + Math.sin(legAngle) * 25, 0);
        ctx.stroke();

        ctx.beginPath();
        const fKneeX = 10 + Math.sin(-legAngle) * 15;
        const fKneeY = -5 + Math.abs(Math.cos(-legAngle)) * 5;
        ctx.moveTo(0, -20);
        ctx.quadraticCurveTo(fKneeX, fKneeY, 15 + Math.sin(-legAngle) * 25, 0);
        ctx.stroke();

        // 2. Body
        const lean = 10;
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(lean, -50);
        ctx.stroke();

        // 3. Head
        ctx.fillStyle = this.color; // Restored
        ctx.beginPath(); // Restored
        ctx.arc(lean, -58, 8, 0, Math.PI * 2);
        ctx.fill();

        // MAGE VISUAL HAT
        if (this.type === 'mage') {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.moveTo(lean - 12, -64);
            ctx.lineTo(lean + 12, -64);
            ctx.lineTo(lean, -90); // Pointy hat
            ctx.fill();
        }

        // BOSS VISUALS (Muscles)
        if (this.type === 'boss') {
            ctx.fillStyle = '#15803d'; // Darker Green
            // Shoulder pads / Muscles
            ctx.beginPath(); ctx.arc(lean, -45, 12, 0, Math.PI * 2); ctx.fill();

            // Abs (Simple lines)
            ctx.strokeStyle = '#14532d';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(lean, -40); ctx.lineTo(lean, -20);
            ctx.moveTo(lean - 5, -30); ctx.lineTo(lean + 5, -30);
            ctx.stroke();
        }

        // 4. Arms
        const shoulderX = lean;
        const shoulderY = -45;
        ctx.beginPath();
        ctx.moveTo(shoulderX, shoulderY);

        const handX = shoulderX + 15;
        const armWave = Math.sin(this.walkCycle * 5) * 5;
        const handY = -40 + armWave;
        ctx.lineTo(handX, handY);
        ctx.stroke();

        // Weapon
        ctx.save();
        ctx.translate(handX, handY);

        let weaponAngle = -Math.PI / 6;
        if (this.isAttacking) {
            const timePassed = this.attackCooldown - this.attackTimer;
            if (timePassed < 0.3) {
                weaponAngle += Math.sin((timePassed / 0.3) * Math.PI) * 2.0;
            }
        }

        ctx.rotate(weaponAngle);

        if (this.type === 'fast') {
            ctx.fillStyle = '#cbd5e1'; ctx.fillRect(0, 0, 20, 4);
        } else if (this.type === 'heavy') {
            ctx.fillStyle = '#cbd5e1'; ctx.fillRect(0, 0, 50, 6);
        } else {
            ctx.fillStyle = this.color; ctx.fillRect(0, 0, 30, 4);
        }
        ctx.restore();

        ctx.restore();

        // HP
        if (!this.isDead) {
            ctx.fillStyle = 'red';
            ctx.fillRect(this.x - 15, this.y - this.height - 25, 30, 4);
            ctx.fillStyle = '#10b981';
            ctx.fillRect(this.x - 15, this.y - this.height - 25, 30 * (this.health / this.maxHealth), 4);
        }
    }
}
