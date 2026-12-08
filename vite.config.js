import { defineConfig } from 'vite';
import { competitionMiddleware } from './server/competition.js';

export default defineConfig({
  plugins: [{
    name: 'meridian-competition',
    configureServer(server) {
      server.middlewares.use(competitionMiddleware());
    },
    configurePreviewServer(server) {
      server.middlewares.use(competitionMiddleware());
    },
  }],
});
