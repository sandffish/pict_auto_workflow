import { defineConfig, loadEnv } from 'vite';
import type { Connect, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// 生成图片自动归档目录（项目根目录 assests/）
const ASSETS_DIR = resolve(fileURLToPath(new URL('.', import.meta.url)), '../assests');
const MAX_BODY_BYTES = 64 * 1024 * 1024;

function timestamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

function sanitizeBaseName(name: string): string {
  const cleaned = name
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[\\/:*?"<>|\s]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return cleaned || 'image';
}

function uniqueName(base: string, ext: string): string {
  let name = `${base}.${ext}`;
  let i = 1;
  while (existsSync(resolve(ASSETS_DIR, name))) {
    name = `${base}_${i}.${ext}`;
    i += 1;
  }
  return name;
}

interface SaveAssetPayload {
  dataUrl?: string;
  name?: string;
  prompt?: string;
}

/**
 * 开发/预览服务器中间件：接收 POST /api/save-asset
 * 将生成的原图（PNG/JPEG）与同名提示词 txt 写入项目根目录 assests/
 */
function saveGeneratedAssetPlugin(): Plugin {
  const middleware: Connect.NextHandleFunction = (req, res, next) => {
    if (!req.url || req.url.split('?')[0] !== '/api/save-asset' || req.method !== 'POST') {
      next();
      return;
    }

    const chunks: Buffer[] = [];
    let size = 0;
    let aborted = false;

    req.on('data', (chunk: Buffer) => {
      if (aborted) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        aborted = true;
        res.statusCode = 413;
        res.end(JSON.stringify({ ok: false, error: 'payload too large' }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (aborted) return;
      try {
        const payload = JSON.parse(Buffer.concat(chunks).toString('utf8')) as SaveAssetPayload;
        const match = payload.dataUrl?.match(/^data:image\/([a-z0-9+.-]+);base64,(.+)$/i);
        if (!match) {
          res.statusCode = 400;
          res.end(JSON.stringify({ ok: false, error: 'invalid image dataUrl' }));
          return;
        }

        const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
        const base = `${timestamp()}_${sanitizeBaseName(payload.name || '')}`;

        mkdirSync(ASSETS_DIR, { recursive: true });
        const imageName = uniqueName(base, ext);
        writeFileSync(resolve(ASSETS_DIR, imageName), Buffer.from(match[2], 'base64'));

        let promptName: string | undefined;
        if (payload.prompt && payload.prompt.trim()) {
          promptName = `${imageName.replace(/\.[a-z0-9]+$/i, '')}.txt`;
          writeFileSync(resolve(ASSETS_DIR, promptName), payload.prompt, 'utf8');
        }

        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ ok: true, image: imageName, prompt: promptName }));
      } catch (err) {
        res.statusCode = 500;
        res.end(JSON.stringify({ ok: false, error: String(err) }));
      }
    });
  };

  return {
    name: 'pict-save-generated-asset',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
  plugins: [react(), saveGeneratedAssetPlugin()],
  server: {
    port: 5173,
    open: true,
    proxy: {
      '/api/ds': {
        target: 'https://api.deepseek.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/ds/, ''),
        secure: true,
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => {
            if (env.DEEPSEEK_API_KEY) proxyReq.setHeader('Authorization', `Bearer ${env.DEEPSEEK_API_KEY}`);
          });
        },
      },
      '/api/image': {
        target: 'https://api.apiyi.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/image/, ''),
        secure: true,
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => {
            if (env.IMAGE_API_KEY) proxyReq.setHeader('Authorization', `Bearer ${env.IMAGE_API_KEY}`);
          });
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  };
});
