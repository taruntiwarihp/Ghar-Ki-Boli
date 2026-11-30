// npm run doctor — checks this machine can run Ghar Ki Boli and says exactly what to fix.
// It never prints your API key. The last check makes one tiny Sarvam call (a 2-word voice clip).

import { existsSync, readFileSync } from 'node:fs';

let ok = true;
const pass = (m) => console.log(`  ✓ ${m}`);
const fail = (m, fix) => {
  ok = false;
  console.log(`  ✗ ${m}\n      -> ${fix}`);
};

console.log('\nGhar Ki Boli setup check\n');

// 1. Node version (Next.js 16 + the built-in test runner need Node 22.6 or newer)
const [major, minor] = process.versions.node.split('.').map(Number);
if (major > 22 || (major === 22 && minor >= 6)) pass(`Node ${process.versions.node}`);
else fail(`Node ${process.versions.node} is too old`, 'Install Node 22 LTS or newer from https://nodejs.org');

// 2. Dependencies
if (existsSync('node_modules/next')) pass('Dependencies installed');
else fail('Dependencies are not installed', 'Run: npm install');

// 3. API key
let key = process.env.SARVAM_API_KEY ?? '';
if (!key && existsSync('.env.local')) {
  const m = readFileSync('.env.local', 'utf8').match(/^SARVAM_API_KEY=(.*)$/m);
  key = m ? m[1].trim().replace(/^["']|["']$/g, '') : '';
}
if (!existsSync('.env.local') && !process.env.SARVAM_API_KEY) {
  fail('No .env.local file', 'Copy .env.example to .env.local (Windows: copy .env.example .env.local) and paste your key');
} else if (!key) {
  fail('SARVAM_API_KEY is empty', 'Get a free key at https://dashboard.sarvam.ai and put it after SARVAM_API_KEY= in .env.local');
} else {
  pass('SARVAM_API_KEY is set');
  // 4. The key really works
  try {
    const res = await fetch('https://api.sarvam.ai/text-to-speech', {
      method: 'POST',
      headers: { 'api-subscription-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'नमस्ते', language_code: 'hi-IN', model: 'bulbul:v3', speaker: 'priya' }),
    });
    if (res.ok) pass('Sarvam AI answered (speech-to-text, voice and chat all use this key)');
    else if (res.status === 401 || res.status === 403) fail(`Sarvam rejected the key (${res.status})`, 'Check the key in .env.local, or create a new one at https://dashboard.sarvam.ai');
    else if (res.status === 429) fail('Sarvam says too many requests or no credits left (429)', 'Check your credits at https://dashboard.sarvam.ai');
    else fail(`Sarvam returned ${res.status}`, 'Try again in a minute; if it persists, check https://docs.sarvam.ai');
  } catch {
    fail('Could not reach api.sarvam.ai', 'Check your internet connection or firewall');
  }
}

console.log(ok ? '\nAll good. Start the app with: npm run dev  ->  http://localhost:3000\n' : '\nFix the items marked ✗ above, then run npm run doctor again.\n');
process.exit(ok ? 0 : 1);
