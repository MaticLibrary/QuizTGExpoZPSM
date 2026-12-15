import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import net from 'node:net';

async function isProxyRunning() {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: '127.0.0.1', port: 3001 });
    socket.setTimeout(500);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => resolve(false));
  });
}

const proxyRunning = await isProxyRunning();
const proxy = proxyRunning
  ? null
  : spawn(process.execPath, ['scripts/quiz-api-proxy.mjs'], {
      stdio: 'inherit',
      shell: false,
    });

const expoCli = fileURLToPath(new URL('../node_modules/expo/bin/cli', import.meta.url));
const expo = spawn(process.execPath, [expoCli, 'start', '--web'], {
  stdio: 'inherit',
  shell: false,
});

function stop() {
  if (proxy) proxy.kill();
  expo.kill();
  process.exit();
}

process.on('SIGINT', stop);
process.on('SIGTERM', stop);
if (proxy) {
  proxy.on('exit', (code) => {
    if (code && code !== 0) stop();
  });
}
expo.on('exit', stop);
