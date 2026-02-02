export class FloatingText {
    constructor(text, x, y, color) {
        this.text = text;
        this.x = x;
        this.y = y;
        this.color = color;
        this.life = 0.6; // Reduced for performance (was 1.0)
        this.velocity = -50;
        this.markedForDeletion = false;
    }

    update(deltaTime) {
        this.y += this.velocity * (deltaTime / 1000);
        this.life -= deltaTime / 1000;
        if (this.life <= 0) this.markedForDeletion = true;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.life);
        ctx.fillStyle = this.color;
        ctx.font = 'bold 20px "Courier New", monospace';
        ctx.fillText(this.text, this.x, this.y);
        ctx.restore();
    }
}
