import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'ms-lassani-institute' });
  });

  app.post('/api/setup/verify-code', (req, res) => {
    const submittedCode = typeof req.body?.setupCode === 'string' ? req.body.setupCode.trim() : '';
    const configuredCode = process.env.SUPER_ADMIN_SETUP_CODE?.trim() || '';

    if (!submittedCode || submittedCode.length < 4) {
      return res.status(400).json({ valid: false, message: 'Setup code must be at least 4 characters.' });
    }

    if (configuredCode.length > 0) {
      const a = Buffer.from(submittedCode, 'utf8');
      const b = Buffer.from(configuredCode, 'utf8');
      const matches = a.length === b.length && crypto.timingSafeEqual(a, b);
      if (!matches) {
        return res.status(403).json({ valid: false, message: 'Invalid Super Admin setup code.' });
      }
      return res.json({ valid: true, mode: 'env_verified' });
    }

    return res.json({ valid: true, mode: 'first_run_claim' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
