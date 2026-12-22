import assert from 'node:assert/strict';
import test from 'node:test';
import { ACTIVE_THEME, normalizeTheme, availableTemplates } from '../src/lib/active-theme.ts';
import { resolveTheme } from '../src/lib/theme-resolver.ts';

test('only the Warahmah bottom-nav design is selectable', () => {
  assert.equal(ACTIVE_THEME.id, 't15');
  assert.deepEqual(availableTemplates.map(t => t.id), ['t15']);
});

test('old saved and query theme ids normalize to the one active design', () => {
  for (const id of ['t1', 't14', 'basic', 'unknown', '', undefined]) {
    assert.equal(normalizeTheme(id), 't15');
    assert.equal(resolveTheme(id ?? '').id, 't15');
  }
});
