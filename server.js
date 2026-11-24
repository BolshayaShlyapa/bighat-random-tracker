import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { iconCatalog } from './scripts/icon-catalog.js';
let developmentIconIndex;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SAVES_DIR = path.join(__dirname, 'saves');

// Ensure saves directory exists
if (!fs.existsSync(SAVES_DIR)) {
  try {
    fs.mkdirSync(SAVES_DIR, { recursive: true });
  } catch (e) {
    console.error('Failed to create saves directory:', e);
  }
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function handleRequest(req, res) {
  // CORS & Preflight
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const urlPath = decodeURI(req.url.split('?')[0]);
  if(urlPath==='/assets/randomizer/icon-index.json') {
    developmentIconIndex ??= JSON.stringify(iconCatalog(path.join(__dirname,'Icons_ds2')).index);
    res.writeHead(200,{'Content-Type':'application/json'}).end(developmentIconIndex);
    return;
  }

  // --- API: Save Run to saves/ folder ---
  if (urlPath === '/api/save-run' && req.method === 'POST') {
    const bodyChunks = [];
    let receivedBytes = 0;
    const MAX_BYTES = 120 * 1024 * 1024; // 120MB limit for rich runs with many screenshots

    req.on('data', chunk => {
      receivedBytes += chunk.length;
      if (receivedBytes > MAX_BYTES) {
        res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, error: 'Файл сохранения слишком большой (>120MB)' }));
        req.destroy();
        return;
      }
      bodyChunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const bodyStr = Buffer.concat(bodyChunks).toString('utf-8');
        const data = JSON.parse(bodyStr);

        if (!fs.existsSync(SAVES_DIR)) {
          fs.mkdirSync(SAVES_DIR, { recursive: true });
        }

        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const timeStamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;

        let seedsPart = '';
        if (data.seeds) {
          const it = (data.seeds.items || '').trim();
          const en = (data.seeds.enemies || '').trim();
          if (it || en) {
            seedsPart = `_seed_${it || 'none'}_${en || 'none'}`;
          }
        }

        const safeFilename = `bighat_run_${timeStamp}${seedsPart}.json`;
        const savePath = path.join(SAVES_DIR, safeFilename);

        fs.writeFileSync(savePath, JSON.stringify(data, null, 2), 'utf-8');

        console.log(`[Save Run] Successfully saved: ${safeFilename} (${(receivedBytes / 1024).toFixed(1)} KB)`);

        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
          success: true,
          filename: safeFilename,
          relativePath: `saves/${safeFilename}`,
          fullPath: savePath,
          sizeBytes: receivedBytes,
          savedAt: now.toISOString()
        }));
      } catch (err) {
        console.error('Error saving run file:', err);
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, error: err.message }));
      }
    });
    return;
  }

  // --- API: List saved runs from saves/ folder ---
  if (urlPath === '/api/list-runs' && req.method === 'GET') {
    try {
      if (!fs.existsSync(SAVES_DIR)) {
        fs.mkdirSync(SAVES_DIR, { recursive: true });
      }
      const files = fs.readdirSync(SAVES_DIR)
        .filter(f => f.endsWith('.json') || f.endsWith('.bighat'))
        .map(filename => {
          try {
            const fullP = path.join(SAVES_DIR, filename);
            const stat = fs.statSync(fullP);
            return {
              filename,
              size: stat.size,
              sizeBytes: stat.size,
              mtime: stat.mtime.toISOString(),
              modified: stat.mtime.toISOString(),
              createdAt: stat.birthtime.toISOString()
            };
          } catch (_) {
            return null;
          }
        })
        .filter(Boolean)
        .sort((a, b) => new Date(b.mtime) - new Date(a.mtime));

      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ success: true, runs: files }));
    } catch (err) {
      console.error('Error listing runs:', err);
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // --- API: Load a run file from saves/ folder ---
  if (urlPath === '/api/load-run' && req.method === 'GET') {
    try {
      const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      const filename = path.basename(urlObj.searchParams.get('file') || '');
      if (!filename) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, error: 'Имя файла не указано' }));
        return;
      }
      const filePath = path.join(SAVES_DIR, filename);
      if (!fs.existsSync(filePath)) {
        res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ success: false, error: 'Файл сохранения не найден' }));
        return;
      }
      const content = fs.readFileSync(filePath, 'utf-8');
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(content);
    } catch (err) {
      console.error('Error loading run file:', err);
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // --- Static Files ---
  let reqPath = urlPath;
  if (reqPath === '/') reqPath = '/index.html';

  const filePath = path.join(__dirname, reqPath);
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('404 Not Found');
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('500 Server Error');
      }
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content);
    }
  });
}

function startServerOnPort(port) {
  const srv = http.createServer(handleRequest);
  srv.listen(port, '127.0.0.1', () => {
    console.log(`BigHat Random Tracker running at http://localhost:${port}/`);
  });
  srv.on('error', (err) => {
    console.warn(`Port ${port} not available:`, err.message);
  });
  return srv;
}

// Support both port 3000 and port 8080 simultaneously
startServerOnPort(3000);
startServerOnPort(8080);
