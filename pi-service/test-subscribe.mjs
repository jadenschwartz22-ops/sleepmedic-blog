/** Signup abuse behavior. Run: node pi-service/test-subscribe.mjs */
import assert from 'assert';
import { spawn } from 'child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';

const dir = mkdtempSync(path.join(tmpdir(), 'sm-'));
writeFileSync(path.join(dir, 'subscribers.json'), '[]');
const port = 38000 + Math.floor(Math.random() * 1000);
const server = spawn(process.execPath, [new URL('./server.mjs', import.meta.url).pathname], {
  env: { ...process.env, PORT: port, DATA_DIR: dir, RESEND_API_KEY: '', DISCORD_WEBHOOK_URL: '', ADMIN_EMAIL: '' }, stdio: 'ignore'
});
const base = `http://127.0.0.1:${port}`;
const list = () => JSON.parse(readFileSync(path.join(dir, 'subscribers.json'), 'utf8'));
const post = (p, body) => fetch(base + p, { method: 'POST', body: JSON.stringify(body) });

try {
  for (let i = 0; i < 50; i++) { try { await fetch(base + '/health'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  assert.strictEqual((await post('/subscribe', { email: 'a@example.com' })).status, 400, 'no source is rejected');
  assert.strictEqual((await post('/subscribe', { email: 'a@example.com', source: 'post' })).status, 200);
  assert.strictEqual(list().length, 0, 'a signup alone adds nobody');
  const [{ token }] = JSON.parse(readFileSync(path.join(dir, 'pending-subscribers.json'), 'utf8'));
  await fetch(`${base}/confirm?token=${token}`);
  assert.strictEqual(list().length, 0, 'opening the link adds nobody');
  await fetch(`${base}/confirm?token=${token}`, { method: 'POST' });
  assert.deepStrictEqual(list().map(s => s.email), ['a@example.com']);
  for (const n of [2, 3]) await post('/subscribe', { email: `${n}@example.com`, source: 'post' });
  assert.strictEqual((await post('/subscribe', { email: '4@example.com', source: 'post' })).status, 429, 'rate limited');
  console.log('subscribe: ok');
} finally { server.kill(); }
