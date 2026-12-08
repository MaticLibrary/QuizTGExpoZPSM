import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const proxy = spawn(process.execPath, ['scripts/quiz-api-proxy.mjs'], {
  stdio: 'inherit',
  shell: false,
});

const expoCli = fileURLToPath(new URL('../node_modules/expo/bin/cli', import.meta.url));
const expo = spawn(process.execPath, [expoCli, 'start', '--web'], {
  stdio: 'inherit',
  shell: false,
});

function stop() {
  proxy.kill();
  expo.kill();
  process.exit();
}

process.on('SIGINT', stop);
process.on('SIGTERM', stop);
proxy.on('exit', (code) => {
  if (code && code !== 0) stop();
});
expo.on('exit', stop);
