import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveTheme } from '../src/lib/theme-resolver.ts';
import { v195Sections } from '../src/components/preview/v195Sections.ts';

test('Warahmah • Burgundy is the active design for new and legacy IDs', () => {
  for (const id of ['t15', 't1', 't14']) {
    assert.equal(resolveTheme(id).id, 't15');
    assert.equal(resolveTheme(id).name, 'Warahmah • Burgundy');
  }
});

test('Sakinah includes baseline content plus free gift registry and caps gallery to ten photos', () => {
  const result = v195Sections('Sakinah', 15);
  assert.deepEqual(result.sections, ['opening', 'couple', 'events', 'gallery', 'rsvp', 'gift', 'footer']);
  assert.equal(result.maxPhotos, 10);
});

test('Mawaddah can present premium sections and unlimited gallery', () => {
  const result = v195Sections('Mawaddah', 15);
  assert.ok(result.sections.includes('love-story'));
  assert.ok(result.sections.includes('gift'));
  assert.equal(result.maxPhotos, 15);
});
