import { defineConfig } from 'vite';

export default defineConfig({
    server: {
        allowedHosts: true,
        host: true // Also ensures it listens on all interfaces, good for tunnels
    }
});
