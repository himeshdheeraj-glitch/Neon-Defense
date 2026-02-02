export class Particle {
    constructor(game, x, y, color) {
        this.game = game;
        this.x = x;
        this.y = y;
        this.color = color;
        this.size = Math.random() * 3 + 1;
        this.speedX = Math.random() * 100 - 50;
        this.speedY = Math.random() * 100 - 50;
        this.life = 1.0; // 1 second
        this.decay = Math.random() * 2 + 3; // Fast Decay for Performance
        this.markedForDeletion = false;
    }

    update(deltaTime) {
        this.x += this.speedX * (deltaTime / 1000);
        this.y += this.speedY * (deltaTime / 1000);
        this.life -= this.decay * (deltaTime / 1000);

        if (this.life <= 0) {
            this.markedForDeletion = true;
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.size, this.size);
        ctx.restore();
    }
}
