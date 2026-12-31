import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string;
};

/**
 * Dev-only Vite middleware allowing the user to drag-and-drop or paste reference screenshots
 * directly from their browser into `.dev-refs/` so the AI assistant can inspect them locally.
 */
function devRefUploadPlugin(): Plugin {
  const refDir = resolve(process.cwd(), '.dev-refs');
  const logDir = resolve(process.cwd(), '.dev-logs');
  const knownIds = new Map<string, Set<string>>();
  const readKnownIds = (path: string): Set<string> => {
    const known = knownIds.get(path) ?? new Set<string>();
    if (!knownIds.has(path)) {
      knownIds.set(path, known);
      if (existsSync(path)) {
        for (const [, uid] of readFileSync(path, 'utf8').matchAll(/"uid":"([^"]+)"/g)) known.add(uid);
      }
    }
    return known;
  };
  let revision = { value: 'unknown', readAt: 0 };
  /** Commit under test, « -dirty » with uncommitted changes. */
  const readRevision = (): string => {
    if (Date.now() - revision.readAt > 30_000) {
      let value = 'unknown';
      try {
        value = execFileSync('git', ['describe', '--always', '--dirty', '--exclude', '*'], { encoding: 'utf8' }).trim();
      } catch {
        // Not a git folder
      }
      revision = { value, readAt: Date.now() };
    }
    return revision.value;
  };

  return {
    name: 'dev-ref-upload',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__dev/list-logs', (_req, res) => {
        try {
          mkdirSync(logDir, { recursive: true });
          const files = readdirSync(logDir)
            .filter((f) => f.endsWith('.jsonl'))
            .sort()
            .reverse();
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ files }));
        } catch {
          res.statusCode = 500;
          res.end(JSON.stringify({ files: [] }));
        }
      });

      // Whole logs, for the progression page (`/balance.html`)
      server.middlewares.use('/__dev/read-logs', (_req, res) => {
        try {
          mkdirSync(logDir, { recursive: true });
          const files = readdirSync(logDir)
            .filter((f) => f.endsWith('.jsonl'))
            .map((file) => ({ file, text: readFileSync(join(logDir, file), 'utf8') }));
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ files }));
        } catch {
          res.statusCode = 500;
          res.end(JSON.stringify({ files: [] }));
        }
      });

      server.middlewares.use('/__dev/log', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end('Method Not Allowed');
          return;
        }
        const chunks: Buffer[] = [];
        req.on('data', (chunk: Buffer) => chunks.push(chunk));
        req.on('end', () => {
          try {
            const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) as {
              sessionId?: string;
              entries?: Record<string, unknown>[];
            };
            const safeSession = (body.sessionId ?? 'run')
              .replace(/[^a-zA-Z0-9_-]/g, '_')
              .slice(0, 64);
            if (!Array.isArray(body.entries)) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false }));
              return;
            }
            mkdirSync(logDir, { recursive: true });
            const filename = `${safeSession}.jsonl`;
            const fullPath = join(logDir, filename);
            // A page that did not hear the answer sends its entries again
            const known = readKnownIds(fullPath);
            const rev = readRevision();
            const fresh = body.entries.filter(({ uid }) => typeof uid !== 'string' || !known.has(uid));
            for (const { uid } of fresh) if (typeof uid === 'string') known.add(uid);
            appendFileSync(fullPath, fresh.map((entry) => `${JSON.stringify({ rev, ...entry })}\n`).join(''), 'utf8');
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true, filename }));
          } catch {
            res.statusCode = 500;
            res.end(JSON.stringify({ ok: false }));
          }
        });
      });

      server.middlewares.use('/__dev/list-refs', (_req, res) => {
        try {
          mkdirSync(refDir, { recursive: true });
          const files = readdirSync(refDir).sort().reverse();
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ files }));
        } catch {
          res.statusCode = 500;
          res.end(JSON.stringify({ files: [] }));
        }
      });

      server.middlewares.use('/__dev/upload-ref', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end('Method Not Allowed');
          return;
        }
        const chunks: Buffer[] = [];
        req.on('data', (chunk: Buffer) => chunks.push(chunk));
        req.on('end', () => {
          try {
            const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) as {
              filename?: string;
              dataUrl?: string;
            };
            const match = /^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i.exec(
              body.dataUrl ?? '',
            );
            if (!match) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: 'Format image invalide' }));
              return;
            }
            const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
            const safeBase = (body.filename ?? 'ref')
              .replace(/\.[^.]+$/, '')
              .replace(/[^a-zA-Z0-9_-]/g, '_')
              .slice(0, 40);
            const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
            const finalName = `${stamp}_${safeBase || 'ref'}.${ext}`;

            mkdirSync(refDir, { recursive: true });
            const fullPath = join(refDir, finalName);
            writeFileSync(fullPath, Buffer.from(match[2], 'base64'));

            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true, filename: finalName, path: fullPath }));
          } catch {
            res.statusCode = 500;
            res.end(JSON.stringify({ ok: false, error: 'Erreur écriture fichier' }));
          }
        });
      });
    },
  };
}

/**
 * Injects the hashed JS, CSS and font file names into `dist/sw.js` so the game opens offline after a single
 * visit, and derives the cache name from them so each deploy drops the previous assets.
 */
function swPrecachePlugin(): Plugin {
  return {
    name: 'sw-precache',
    apply: 'build',
    writeBundle(options, bundle) {
      const assets = Object.keys(bundle)
        .filter((file) => /\.(js|css|woff2)$/.test(file))
        .sort()
        .map((file) => `/${file}`);
      const hash = createHash('sha256').update(assets.join()).digest('hex').slice(0, 8);
      const swPath = join(options.dir ?? 'dist', 'sw.js');
      const source = readFileSync(swPath, 'utf8');
      const output = source
        .replace("const BUILD_ID = 'dev';", `const BUILD_ID = 'v${pkg.version}-${hash}';`)
        .replace('const BUILD_ASSETS = [];', `const BUILD_ASSETS = ${JSON.stringify(assets)};`);
      if (output.includes("BUILD_ID = 'dev'") || output.includes('BUILD_ASSETS = []')) {
        throw new Error('sw-precache: placeholders not found in public/sw.js');
      }
      writeFileSync(swPath, output);
    },
  };
}

/** A game in progress must never go on under other rules: an engine change reloads the page, save included. */
function reloadOnEngineChangePlugin(): Plugin {
  return {
    name: 'reload-on-engine-change',
    apply: 'serve',
    handleHotUpdate({ file, server }) {
      if (!file.includes('/src/engine/')) return undefined;
      server.ws.send({ type: 'full-reload' });
      return [];
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), reloadOnEngineChangePlugin(), devRefUploadPlugin(), swPrecachePlugin()],
  server: {
    host: '0.0.0.0',
    allowedHosts: true,
  },
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
