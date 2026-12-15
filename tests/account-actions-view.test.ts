import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const projectRoot = process.cwd();

test('navbar keeps logout available below the desktop breakpoint', () => {
  const source = readFileSync(
    join(projectRoot, 'components/layout/Navbar.tsx'),
    'utf8',
  );

  assert.match(source, /\{session && \(\s*<div className="flex items-center gap-1 sm:gap-2">/);
  assert.match(source, /<div className="hidden sm:flex[^>]*>[\s\S]*?session\.name/);
  assert.doesNotMatch(source, /\{session && \(\s*<div className="hidden sm:flex/);
});

test('premium settings keeps account management and hides version update settings', () => {
  const premiumSource = readFileSync(
    join(projectRoot, 'app/premium/settings/page.tsx'),
    'utf8',
  );
  const regularSource = readFileSync(
    join(projectRoot, 'app/settings/page.tsx'),
    'utf8',
  );

  assert.match(premiumSource, /import \{ AccountSettings \} from '@\/components\/settings\/AccountSettings';/);
  assert.match(premiumSource, /<AccountSettings \/>/);
  assert.doesNotMatch(premiumSource, /AppVersionSettings/);
  assert.doesNotMatch(regularSource, /AppVersionSettings/);
});
