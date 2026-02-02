export class Input {
    constructor(game) {
        this.game = game;
        this.keys = new Set();
        this.mouse = { x: 0, y: 0 };

        window.addEventListener('keydown', (e) => this.keys.add(e.key.toLowerCase()));
        window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));

        window.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
        });

        window.addEventListener('mousedown', () => this.keys.add('mousedown'));
        window.addEventListener('mouseup', () => this.keys.delete('mousedown'));
    }

    isDown(key) {
        return this.keys.has(key.toLowerCase());
    }
}
