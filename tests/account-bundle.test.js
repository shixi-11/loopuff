import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';

// The Mac mini service runs a flat copy of server/. Every sibling module a
// deployed file imports must be in the copy list, or the service fails to start.
test('account-service bundle copies every sibling module the server imports', () => {
  const script = readFileSync(new URL('../scripts/build-account.mjs', import.meta.url), 'utf8');
  const listed = new Set(script.match(/'[\w-]+\.mjs'/g).map(name => name.slice(1, -1)));
  const server = new URL('../server/', import.meta.url);
  const missing = [];
  for (const file of readdirSync(server).filter(name => name.endsWith('.mjs') && !name.endsWith('.test.mjs'))) {
    if (file === 'install-mac.py') continue;
    for (const [, sibling] of readFileSync(new URL(file, server), 'utf8').matchAll(/from\s*'\.\/([\w-]+\.mjs)'/g))
      if (!listed.has(sibling)) missing.push(`${file} -> ${sibling}`);
  }
  assert.deepEqual(missing, []);
});
