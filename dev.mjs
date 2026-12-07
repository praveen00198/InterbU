import { spawn } from 'node:child_process';
import path from 'node:path';

/**
 * Starts both backend (port 5000) and frontend (port 5173) dev servers together.
 * Uses only Node built-ins and ignores stdin so Vite never exits on shared/closed TTYs.
 */
const isWindows = process.platform === 'win32';
const rootDir = process.cwd();

const backendBin = path.join(rootDir, 'backend', 'node_modules', 'tsx', 'dist', 'cli.mjs');
const frontendBin = path.join(rootDir, 'frontend', 'node_modules', 'vite', 'bin', 'vite.js');

function startService(name, scriptPath, args, cwd) {
  const child = spawn(process.execPath, [scriptPath, ...args], {
    cwd,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: process.env,
  });

  child.stdout?.on('data', (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line) console.log(`[${name}] ${line}`);
    }
  });

  child.stderr?.on('data', (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line) console.error(`[${name}] ${line}`);
    }
  });

  return child;
}

const processes = [
  startService('backend', backendBin, ['watch', 'src/app/server.ts'], path.join(rootDir, 'backend')),
  startService('frontend', frontendBin, [], path.join(rootDir, 'frontend')),
];

let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;

  for (const proc of processes) {
    if (!proc.pid) continue;
    if (isWindows) {
      spawn('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
    } else if (!proc.killed) {
      proc.kill(signal);
    }
  }
  setTimeout(() => process.exit(0), 200);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

for (const proc of processes) {
  proc.on('exit', (code) => {
    if (!shuttingDown && code && code !== 0) {
      shutdown('SIGTERM');
    }
  });
}
