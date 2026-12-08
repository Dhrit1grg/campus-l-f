import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../server/package.json', import.meta.url));
const { MongoMemoryServer } = require('mongodb-memory-server');

const mongod = await MongoMemoryServer.create();
const uri = mongod.getUri();
console.log('In-memory MongoDB started at', uri);

const env = { ...process.env, MONGODB_URI: uri };
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

// Seed demo data into the in-memory DB
await new Promise((resolve, reject) => {
  const seed = spawn(npm, ['run', 'seed'], { stdio: 'inherit', env, shell: process.platform === 'win32' });
  seed.on('exit', code => (code === 0 ? resolve() : reject(new Error(`Seed exited with ${code}`))));
});

const dev = spawn(npm, ['run', 'dev'], { stdio: 'inherit', env, shell: process.platform === 'win32' });

async function stop(code = 0) {
  if (!dev.killed) dev.kill('SIGTERM');
  await mongod.stop().catch(() => {});
  process.exit(code);
}

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
dev.on('exit', code => stop(code || 0));
