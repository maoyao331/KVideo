import assert from 'node:assert/strict';
import test from 'node:test';

import { normalizeEpisodeLayout } from '@/lib/store/settings-store';

test('legacy settings without an episode layout preserve the existing grid default', () => {
  assert.equal(normalizeEpisodeLayout(undefined), 'grid');
  assert.equal(normalizeEpisodeLayout(null), 'grid');
  assert.equal(normalizeEpisodeLayout('unexpected'), 'grid');
});

test('valid persisted episode layouts are retained', () => {
  assert.equal(normalizeEpisodeLayout('grid'), 'grid');
  assert.equal(normalizeEpisodeLayout('list'), 'list');
});
