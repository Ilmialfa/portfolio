import { defineConfig } from 'astro/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.resolve(__dirname, 'src/data/portfolio.json');
const MAX_BODY_BYTES = 512 * 1024;
const REQUIRED_TOP_KEYS = [
  'profile',
  'projects',
  'experiences',
  'education',
  'achievements',
  'skills',
  'socials',
  'settings',
];
// Optional array keys kept backward-compatible for older JSON backups;
// normalized to [] if omitted and strictly validated when present.
const OPTIONAL_ARRAY_KEYS = ['committees', 'publications'];

function isLocalhost(value) {
  if (!value) return false;
  try {
    const normalized = new URL(value.startsWith('http') ? value : `http://${value}`).hostname;
    return normalized === 'localhost' || normalized === '127.0.0.1' || normalized === '::1' || normalized === '[::1]';
  } catch {
    return false;
  }
}

function devPortfolioSavePlugin() {
  return {
    name: 'dev-portfolio-save',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__admin-save', (req, res) => {
        if (req.method === 'GET') {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ available: true }));
          return;
        }
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }
        if (!isLocalhost(req.headers.host) || (req.headers.origin && !isLocalhost(req.headers.origin))) {
          res.statusCode = 403;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Forbidden host' }));
          return;
        }

        if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'') ||
           !req.headers.origin || new URL(req.headers.origin).host!==req.headers.host){
          res.statusCode=403
          res.end(JSON.stringify({error:'Gunakan studio lokal pada alamat yang sama.'}))
          return
        }
        const chunks = [];
        let size = 0;
        let aborted = false;

        req.on('data', (chunk) => {
          size += chunk.length;
          if (size > MAX_BODY_BYTES) {
            aborted = true;
            res.statusCode = 413;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Payload too large (max 512KB)' }));
            req.destroy();
            return;
          }
          chunks.push(chunk);
        });

        req.on('end', async () => {
          if (aborted) return;
          try {
            const raw = Buffer.concat(chunks).toString('utf8');
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
              throw new Error('Root must be JSON object');
            }
            for (const key of REQUIRED_TOP_KEYS) {
              if (!(key in parsed)) {
                throw new Error(`Missing required field: ${key}`);
              }
            }
            for (const arrKey of ['projects', 'experiences', 'education', 'achievements', 'skills', 'socials']) {
              if (!Array.isArray(parsed[arrKey])) {
                throw new Error(`Field ${arrKey} must be an array`);
              }
            }
            for (const optKey of OPTIONAL_ARRAY_KEYS) {
              if (optKey in parsed) {
                if (!Array.isArray(parsed[optKey])) {
                  throw new Error(`Field ${optKey} must be an array`);
                }
              } else {
                parsed[optKey] = [];
              }
            }
            for(const field of ['projects','publications']){
              const ids=new Set()
              for(const row of parsed[field]){
                if(!row||typeof row.id!=='string'||!/^[a-z0-9_-]{1,100}$/i.test(row.id)||ids.has(row.id.toLowerCase())||typeof row.title!=='string'||!row.title.trim()){
                  throw Error('Periksa alamat dan judul di '+field)
                }
                ids.add(row.id.toLowerCase())
              }
            }
            await fs.writeFile(DATA_FILE, JSON.stringify(parsed, null, 2) + '\n', 'utf8');
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true, updatedAt: new Date().toISOString() }));
          } catch (err) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Invalid payload' }));
          }
        });
      });
    },
  };
}

export default defineConfig({
  site: 'https://ilmialfaridzi.my.id',
  output: 'static',
  vite: {
    plugins: [devPortfolioSavePlugin()],
    build: {
      // Keep small page scripts in external chunks for script-src 'self'.
      assetsInlineLimit: 0,
      chunkSizeWarningLimit: 600,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/three')) return 'vendor-three';
            if (id.includes('node_modules/gsap')) return 'vendor-gsap';
          },
        },
      },
    },
  },
});
