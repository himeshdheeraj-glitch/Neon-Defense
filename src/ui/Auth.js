export class Auth {
    constructor(onLogin) {
        this.screen = document.getElementById('auth-screen');
        this.input = document.getElementById('username-input');
        this.btn = document.getElementById('start-btn');
        this.onLogin = onLogin;

        this.btn.addEventListener('click', () => this.handleLogin());
    }

    handleLogin() {
        const username = this.input.value.trim();
        if (username) {
            localStorage.setItem('game_user', username);
            this.hide();
            this.onLogin(username);
        } else {
            this.input.style.borderColor = 'var(--danger-color)';
        }
    }

    show() {
        this.screen.classList.remove('hidden');
    }

    hide() {
        this.screen.classList.add('hidden');
    }
}
