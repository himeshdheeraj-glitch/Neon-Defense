import { Projectile } from './Projectile.js';

export class Player {
    constructor(game) {
        this.game = game;
        this.width = 32;
        this.height = 48;
        this.x = game.width / 2;
        this.y = game.height / 2;

        // Physics
        this.vy = 0;
        this.gravity = 2500;
        this.jumpPower = -1100;
        this.weight = 1;
        this.groundY = game.height - 150;

        this.color = '#38bdf8'; // Primary neon color
        this.angle = 0;
        this.speed = 300;
        this.facing = 1; // 1 = Right, -1 = Left

        // Dash
        this.dashSpeed = 1000;
        this.dashDuration = 0.2;
        this.dashTimer = 0;
        this.dashCooldown = 1.5;
        this.dashCooldownTimer = 0;
        this.isDashing = false;

        // Damage Cooldown
        this.hitCooldown = 0;
        this.invulnerableDuration = 1.0;

        // Animation
        this.walkCycle = 0;
        this.attackTimer = 0; // 0 to 0.2
        this.isAttacking = false;
        this.comboState = false; // Alternating Strikes

        // Combat
        this.currentWeaponId = 'katana';
        this.weaponStats = game.upgradeManager.getWeaponStats(this.currentWeaponId);
        this.shootTimer = 0;
        this.shootInterval = this.weaponStats.interval;
        this.shootInterval = this.weaponStats.interval;
        this.maxHealth = 100;
        this.health = 100;
        this.isDead = false;
    }

    update(deltaTime) {
        // Timers
        if (this.shootTimer > 0) this.shootTimer -= deltaTime;
        if (this.dashCooldownTimer > 0) this.dashCooldownTimer -= (deltaTime / 1000);
        if (this.hitCooldown > 0) this.hitCooldown -= (deltaTime / 1000);
        if (this.attackTimer > 0) this.attackTimer -= (deltaTime / 1000);
        else this.isAttacking = false;

        // Handle Dash Timer
        if (this.isDashing) {
            this.dashTimer -= (deltaTime / 1000);
            if (this.dashTimer <= 0) {
                this.isDashing = false;
                this.vy = 0; // Stop vertical dash momentum if any
            }
        }

        // Action: Attack (Melee or Ranged)
        if (this.game.input.isDown('mousedown') && this.shootTimer <= 0) {
            this.attack();
            this.shootTimer = this.weaponStats.interval;
        }

        // Weapon Switching
        if (this.game.input.isDown('1')) this.setWeapon('katana');
        if (this.game.input.isDown('2')) this.setWeapon('odachi'); // Odachi
        if (this.game.input.isDown('3')) this.setWeapon('ninja_blades');
        if (this.game.input.isDown('4')) this.setWeapon('fire_katana');
        if (this.game.input.isDown('5')) this.setWeapon('chained_knife');
        if (this.game.input.isDown('6')) this.setWeapon('m134_minigun');

        // Movement (X Axis only)
        let dx = 0;
        if (!this.isDashing) {
            if (this.game.input.isDown('a') || this.game.input.isDown('arrowleft')) dx -= 1;
            if (this.game.input.isDown('d') || this.game.input.isDown('arrowright')) dx += 1;

            this.x += dx * this.speed * (deltaTime / 1000);
        } else {
            let dashDx = 0;
            if (this.game.input.isDown('a') || this.game.input.isDown('arrowleft')) dashDx -= 1;
            if (this.game.input.isDown('d') || this.game.input.isDown('arrowright')) dashDx += 1;

            // If No Input, Dash in Facing Direction
            if (dashDx === 0) dashDx = this.facing;

            this.x += dashDx * this.dashSpeed * (deltaTime / 1000);
        }

        // Update Facing
        if (dx > 0) this.facing = 1;
        if (dx < 0) this.facing = -1;

        // Check Dash Input
        if (!this.isDashing && this.dashCooldownTimer <= 0 && (this.game.input.isDown('shift'))) {
            this.startDash();
        }

        // Animation update
        if (dx !== 0) {
            this.walkCycle += deltaTime * 0.015; // Faster (Running)
        } else {
            this.walkCycle = 0;
        }

        // Jumping & Gravity
        const onGround = this.y >= this.groundY;

        if (!this.isDashing) {
            if ((this.game.input.isDown('w') || this.game.input.isDown('arrowup') || this.game.input.isDown(' ')) && onGround) {
                this.vy = this.jumpPower;
            }
            this.vy += this.gravity * (deltaTime / 1000);
            this.y += this.vy * (deltaTime / 1000);
        } else {
            this.vy = 0;
        }

        // Ground Collision
        if (this.y > this.groundY) {
            this.y = this.groundY;
            this.vy = 0;
        }

        // Clamp to screen edges
        this.x = Math.max(this.width / 2, Math.min(this.game.width - this.width / 2, this.x));

        // Angle (For projectiles, strictly horizontal now)
        this.angle = (this.facing === 1) ? 0 : Math.PI;
    }

    startDash() {
        this.isDashing = true;
        this.dashTimer = this.dashDuration;
        this.dashCooldownTimer = this.dashCooldown;
        this.game.createExplosion(this.x, this.y, '#ffffff'); // Puff of smoke
        this.hitCooldown = this.dashDuration; // i-frames
    }

    triggerDeath() {
        this.isDead = true;
        // Optional: Add death particles
        this.game.createExplosion(this.x, this.y, '#ef4444');
    }

    drawDeath(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        // Lying down pose
        ctx.rotate(Math.PI / 2); // 90 degrees

        ctx.strokeStyle = '#555'; // Grey/Dead color
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowBlur = 0;

        // Simplified Body
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(0, -50);
        ctx.stroke();

        // Limbs in ragged pose
        ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(-10, 0); ctx.stroke(); // Leg 1
        ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(10, 5); ctx.stroke(); // Leg 2
        ctx.beginPath(); ctx.moveTo(0, -45); ctx.lineTo(-15, -35); ctx.stroke(); // Arm 1
        ctx.beginPath(); ctx.moveTo(0, -45); ctx.lineTo(15, -55); ctx.stroke(); // Arm 2

        // Head (X eyes?)
        ctx.fillStyle = '#1f2937';
        ctx.beginPath(); ctx.arc(0, -58, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        ctx.restore();
    }

    attack() {
        this.isAttacking = true;
        this.attackTimer = 0.2; // 200ms Swing Duration

        // Alternating Attacks for Dual Weapons
        if (this.currentWeaponId === 'dual_katana') {
            this.comboState = !this.comboState; // Toggle Left/Right
        } else {
            this.comboState = false; // Reset for others
        }

        if (this.weaponStats.type === 'melee_scan') {
            this.performMeleeAttack();
        } else {
            this.performRangedAttack();
        }
    }

    performMeleeAttack() {
        const range = this.weaponStats.range || 80;
        const damage = this.weaponStats.damage;
        const effect = this.weaponStats.effect; // 'burn', etc.

        // Determine Hitbox direction based on Facing, NOT mouse
        const facingRight = this.facing === 1;

        // Hitbox: In front of player
        const hitX = facingRight ? this.x : this.x - range;
        const hitWidth = range;
        const hitY = this.y - 60; // Head/Chest height
        const hitHeight = 80;

        // Check Enemies
        this.game.enemies.forEach(enemy => {
            if (enemy.markedForDeletion || enemy.isDead) return;

            // Interaction Box (Enemy)
            const ex = enemy.x - enemy.width / 2;
            const ey = enemy.y - enemy.height;
            const ew = enemy.width;
            const eh = enemy.height;

            // Simple Rect Overlap
            if (hitX < ex + ew &&
                hitX + hitWidth > ex &&
                hitY < ey + eh &&
                hitY + hitHeight > ey) {

                // HIT!
                enemy.takeDamage(damage, 'melee');

                // Apply Special Effects
                if (effect === 'burn') {
                    enemy.applyBurn();
                }

                this.game.showDamage(enemy.x, enemy.y - 60, `-${damage}`, '#fff');
                this.game.createExplosion(enemy.x, enemy.y - 30, this.weaponStats.color || '#fff');
            }
        });
    }

    performRangedAttack() {
        const spawnY = this.y - 32;
        const projectile = new Projectile(this.game, this.x, spawnY, this.angle, this.weaponStats);
        this.game.projectiles.push(projectile);
    }

    setWeapon(id) {
        if (this.game.upgradeManager.unlockedWeapons.includes(id) && this.currentWeaponId !== id) {
            this.currentWeaponId = id;
            this.weaponStats = this.game.upgradeManager.getWeaponStats(id);
            this.shootInterval = this.weaponStats.interval;
            // UI updated by UpgradeManager re-render or active state toggle if implemented. 
            // For now, toolbar handles selection visualization.
            this.game.upgradeManager.updateWeaponUI();
        }
    }

    takeDamage(amount) {
        if (this.isDashing) return false;
        if (this.hitCooldown > 0) return false; // Invulnerable

        this.health -= amount;
        this.hitCooldown = this.invulnerableDuration; // Start i-frames

        if (this.health <= 0) {
            this.game.gameOver();
        }
        // Update HUD
        const hpDisplay = document.getElementById('hp-display');
        if (hpDisplay) hpDisplay.innerText = Math.floor(this.health);

        return true;
    }

    draw(ctx) {
        if (this.isDead) {
            this.drawDeath(ctx);
            return;
        }

        ctx.save();
        ctx.translate(this.x, this.y);

        // Blink if hurt
        if (this.hitCooldown > 0 && Math.floor(Date.now() / 100) % 2 === 0) {
            ctx.globalAlpha = 0.5;
        }

        // Determine facing direction
        if (this.facing === -1) ctx.scale(-1, 1);

        // Stickman Styling (High Quality)
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 4; // Thicker lines
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 4; // Thicker lines
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowBlur = 0; // Removed for fps

        // --- ANIMATION CALCULATIONS ---

        // --- ANIMATION CALCULATIONS ---
        const runAnim = Math.sin(this.walkCycle * 1.5);
        const kneeBend = Math.abs(runAnim) * 10;

        // --- LEGS ---
        ctx.beginPath();
        const backLegAngle = runAnim * 0.8;
        const bKneeX = -10 + Math.sin(backLegAngle) * 15;
        const bKneeY = -5 + Math.abs(Math.cos(backLegAngle)) * 5;
        ctx.moveTo(0, -20);
        ctx.quadraticCurveTo(bKneeX, bKneeY, -15 + Math.sin(backLegAngle) * 25, 0);
        ctx.stroke();

        ctx.beginPath();
        const frontLegAngle = -runAnim * 0.8;
        const fKneeX = 10 + Math.sin(frontLegAngle) * 15;
        const fKneeY = -5 + Math.abs(Math.cos(frontLegAngle)) * 5;
        ctx.moveTo(0, -20);
        ctx.quadraticCurveTo(fKneeX, fKneeY, 15 + Math.sin(frontLegAngle) * 25, 0);
        ctx.stroke();

        // --- BODY ---
        const lean = (Math.abs(this.vy) > 100) ? 15 : (Math.abs(this.walkCycle) > 0.1 ? 10 : 0);

        ctx.beginPath();
        ctx.moveTo(0, -20); // Hip
        ctx.lineTo(lean, -50); // Neck
        ctx.stroke();

        // --- HEAD ---
        ctx.fillStyle = '#fff'; // White face (Iconic)
        ctx.beginPath();
        ctx.arc(lean, -58, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // --- ARMS & WEAPONS ---
        const weaponId = this.currentWeaponId;
        const shoulderX = lean;
        const shoulderY = -48;

        // Arm Rotation Logic
        let backArmRot = Math.sin(this.walkCycle) * 0.8;
        let frontArmRot = -Math.sin(this.walkCycle) * 0.8;

        // Attack Overrides
        if (this.attackTimer > 0) {
            const progress = 1 - (this.attackTimer / (this.weaponStats.interval / 1000));

            if (this.currentWeaponId === 'm134_minigun') {
                // RECOIL (No Swing)
                const shake = (Math.random() - 0.5) * 0.2; // Jitter
                frontArmRot = -0.2 + shake;
                backArmRot = 0.5 + shake;
            } else {
                // SWORD SWING LOGIC
                const swingArc = -2.5 + (progress * 5.0); // Wider physical swing (approx 280 degrees)
                frontArmRot = swingArc;
            }

            // Swoosh (Visual Only)
            if (this.weaponStats.type === 'melee_scan') {
                ctx.save();
                ctx.rotate(this.comboState ? backArmRot : frontArmRot); // Follow the active arm
                ctx.fillStyle = 'rgba(255, 255, 255, 0.5)'; // Brighter
                ctx.beginPath();
                // Bigger swoosh for Odachi
                const range = weaponId === 'odachi' ? 140 : 80;
                // Draw a crescent/trail
                ctx.arc(0, 0, range, -1.0, 1.0); // Wide 2-radian sweep (~115 degrees)
                ctx.fill();
                ctx.restore();
            }
        } else {
            if (weaponId === 'katana') frontArmRot = -0.5;
            if (weaponId === 'odachi') {
                frontArmRot = 0.8; // Held low/heavy
                backArmRot = 1.0;  // Two handed?
            }
        }

        // BACK ARM (Draw First)
        ctx.save();
        ctx.translate(shoulderX - 5, shoulderY);
        ctx.rotate(backArmRot);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 20); ctx.stroke();

        if (weaponId === 'dual_katana') {
            ctx.translate(0, 20);
            ctx.rotate(Math.PI / 2);
            this.drawKatana(ctx, '#38bdf8', 50, 4);
        }
        ctx.restore();

        // FRONT ARM (Draw Second)
        ctx.save();
        ctx.translate(shoulderX + 5, shoulderY);
        ctx.rotate(frontArmRot);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 20); ctx.stroke();

        // Weapon Draw
        ctx.translate(0, 20);
        if (weaponId === 'katana') {
            ctx.rotate(-Math.PI / 3);
            this.drawKatana(ctx, '#fff', 50, 4);
        } else if (weaponId === 'fire_katana') {
            ctx.rotate(-Math.PI / 3);
            ctx.shadowBlur = 20;
            ctx.shadowColor = '#ef4444'; // Red Glow
            this.drawKatana(ctx, '#ef4444', 50, 4); // Red Blade
        } else if (weaponId === 'odachi') {
            ctx.rotate(-Math.PI / 2.5);
            this.drawKatana(ctx, '#ef4444', 90, 6); // Long and Thick
        } else if (weaponId === 'chained_knife') {
            ctx.fillStyle = '#f472b6';
            ctx.fillRect(-2, -2, 12, 6);
        } else if (weaponId === 'ninja_blades') {
            ctx.fillStyle = '#10b981';
            ctx.fillRect(-2, -2, 10, 4);
        } else if (weaponId === 'm134_minigun') {
            // Minigun Visual
            ctx.fillStyle = '#1f2937'; // Dark Grey Body
            ctx.fillRect(-10, -5, 40, 15);
            ctx.fillStyle = '#fbbf24'; // Brass Barrels
            ctx.fillRect(30, -5, 20, 15);
            // Flash if shooting
            if (this.isAttacking) {
                ctx.fillStyle = '#fff';
                ctx.fillRect(50, -10, 30, 25); // Muzzle Flash
            }
        }


        ctx.restore();

        // --- SCARF (Flowing) ---
        ctx.lineWidth = 2;
        ctx.beginPath();
        const scarfX = shoulderX;
        const scarfY = shoulderY - 2;
        ctx.moveTo(scarfX, scarfY);
        const flow = Math.sin(Date.now() * 0.01) * 5;
        const runFlow = Math.sin(this.walkCycle * 2) * 15;
        const totalFlow = flow + runFlow - 20; // Blow back

        ctx.quadraticCurveTo(scarfX - 10, scarfY + 5, scarfX + totalFlow, scarfY + 10);
        ctx.stroke();

        ctx.restore();
    }

    drawKatana(ctx, color, length, width) {
        ctx.fillStyle = color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = color;
        ctx.fillRect(-2, -2, length, width);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-2, -2, 12, width);
    }
}
