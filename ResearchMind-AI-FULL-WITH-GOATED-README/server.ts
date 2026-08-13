import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { spawn, execSync, ChildProcess } from 'child_process';
import http from 'http';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const FASTAPI_PORT = 8008;
const FASTAPI_HOST = '127.0.0.1';

// Resolve a usable Python runtime instead of assuming `python3` or a user-specific path.
function resolvePythonExecutable(): string {
  const configured = process.env.RESEARCHMIND_PYTHON;
  const candidates: string[] = [];

  if (configured) candidates.push(configured);

  if (process.platform === 'win32') {
    try {
      const py310 = execSync('py -3.10 -c "import sys; print(sys.executable)"', {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore']
      }).trim();
      if (py310) candidates.push(py310);
    } catch (_) {
      // Fall through to common Windows Python locations.
    }

    candidates.push(
      path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Python', 'Python310', 'python.exe'),
      path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Python', 'Python311', 'python.exe'),
      path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Python', 'Python312', 'python.exe'),
      path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Python', 'Python313', 'python.exe'),
      path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Python', 'Python314', 'python.exe')
    );

    try {
      const wherePython = execSync('where python', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
        .split(/\r?\n/)
        .map(v => v.trim())
        .filter(Boolean);
      candidates.push(...wherePython);
    } catch (_) {}
  } else {
    candidates.push('python3', 'python');
  }

  for (const candidate of candidates) {
    if (!candidate) continue;
    if (path.isAbsolute(candidate) && !fs.existsSync(candidate)) continue;
    try {
      execSync(`"${candidate}" -m uvicorn --version`, { stdio: 'ignore' });
      return candidate;
    } catch (_) {}
  }

  throw new Error('No usable Python installation found. Install Python 3.10+ or set RESEARCHMIND_PYTHON.');
}

const PYTHON_EXECUTABLE = resolvePythonExecutable();
let pythonProcess: ChildProcess | null = null;

function ensurePythonDependencies() {
  try {
    execSync(`"${PYTHON_EXECUTABLE}" -m uvicorn --version`, { stdio: 'ignore' });
    console.log(`[FastAPI] Python ready: ${PYTHON_EXECUTABLE}`);
  } catch (_e) {
    console.error(`[FastAPI] Uvicorn is not installed for ${PYTHON_EXECUTABLE}.`);
    console.error('[FastAPI] Run setup.bat once, then start the app again.');
    process.exit(1);
  }
}

function killPortIfBusy(port: number) {
  if (process.platform !== 'win32') return;
  try {
    const output = execSync(
      `powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-NetTCPConnection -LocalPort ${port} -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique"`,
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    );
    const pids = output.split(/\r?\n/).map(v => Number(v.trim())).filter(pid => Number.isInteger(pid) && pid > 0 && pid !== process.pid);
    for (const pid of pids) {
      try {
        execSync(`taskkill /PID ${pid} /T /F`, { stdio: 'ignore' });
        console.log(`[Server] Released port ${port} (PID ${pid}).`);
      } catch (_) {}
    }
  } catch (_) {}
}

function startFastAPIBackend() {
  ensurePythonDependencies();
  console.log(`[FastAPI] Starting Python backend server on port ${FASTAPI_PORT}...`);

  pythonProcess = spawn(
    PYTHON_EXECUTABLE,
    ['-m', 'uvicorn', 'backend.app.main:app', '--host', FASTAPI_HOST, '--port', String(FASTAPI_PORT)],
    {
      stdio: 'inherit',
      env: { ...process.env, PYTHONUNBUFFERED: '1' }
    }
  );

  pythonProcess.on('error', (err) => {
    console.error('[FastAPI] Failed to start Python process:', err);
  });

  pythonProcess.on('exit', (code, signal) => {
    if (code !== 0) console.error(`[FastAPI] Python backend exited with code ${code}, signal ${signal}`);
  });
}

function makeProxyAttempt(
  req: express.Request,
  res: express.Response,
  bodyBuffer: Buffer,
  attempt: number
) {
  const MAX_ATTEMPTS = 15;
  const RETRY_DELAY_MS = 300;

  const headers = { ...req.headers };
  delete headers.host;
  headers.host = `${FASTAPI_HOST}:${FASTAPI_PORT}`;
  if (bodyBuffer.length > 0) {
    headers['content-length'] = bodyBuffer.length.toString();
  }

  const options: http.RequestOptions = {
    hostname: FASTAPI_HOST,
    port: FASTAPI_PORT,
    path: req.originalUrl,
    method: req.method,
    headers: headers
  };

  const proxyReq = http.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode || 500, proxyRes.headers);
    proxyRes.pipe(res, { end: true });
  });

  proxyReq.on('error', (err: any) => {
    if ((err.code === 'ECONNREFUSED' || err.code === 'ECONNRESET') && attempt <= MAX_ATTEMPTS && !res.headersSent) {
      setTimeout(() => {
        makeProxyAttempt(req, res, bodyBuffer, attempt + 1);
      }, RETRY_DELAY_MS);
      return;
    }

    console.error(`[Proxy Error] Unable to connect to FastAPI at ${req.originalUrl}:`, err.message);
    if (!res.headersSent) {
      res.status(503).json({
        status: 'error',
        message: 'FastAPI Backend is initializing or unreachable',
        detail: err.message,
        timestamp: new Date().toISOString()
      });
    }
  });

  if (bodyBuffer.length > 0) {
    proxyReq.write(bodyBuffer);
  }
  proxyReq.end();
}

function proxyToFastAPI(req: express.Request, res: express.Response) {
  const chunks: Buffer[] = [];
  req.on('data', (chunk) => chunks.push(chunk));
  req.on('end', () => {
    const bodyBuffer = Buffer.concat(chunks);
    makeProxyAttempt(req, res, bodyBuffer, 1);
  });
  req.on('error', (err) => {
    console.error('[Req Stream Error]:', err);
    if (!res.headersSent) {
      res.status(400).json({ status: 'error', message: 'Request stream error' });
    }
  });
}

async function main() {
  const app = express();

  // Prevent stale local dev processes from causing EADDRINUSE.
  killPortIfBusy(PORT);
  killPortIfBusy(FASTAPI_PORT);
  killPortIfBusy(24678);
  killPortIfBusy(24679);

  // Start FastAPI Python server
  startFastAPIBackend();

  // Route API requests to FastAPI first (before body parsing)
  app.use('/api', (req, res) => {
    proxyToFastAPI(req, res);
  });

  // Parse JSON bodies for other routes if needed
  app.use(express.json());

  // Attach Vite middleware or static serving
  if (process.env.NODE_ENV !== 'production') {
    console.log('[Server] Connecting Vite dev middleware...');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: { port: 24679 } },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    console.log('[Server] Serving production static files...');
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] ResearchMind AI running on http://0.0.0.0:${PORT}`);
    console.log(`[Server] Proxying /api requests -> http://${FASTAPI_HOST}:${FASTAPI_PORT}/api`);
  });

  const cleanup = () => {
    console.log('[Server] Shutting down cleanly...');
    if (pythonProcess) {
      pythonProcess.kill('SIGTERM');
    }
    server.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);
}

main().catch((err) => {
  console.error('[Server Fatal Error]:', err);
  process.exit(1);
});
