import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readDraft, selectMode} from '../utils/workDocuments.mjs';
test('Galaxy remains the default and legacy Professional migrates to Monochrome', () => {
  assert.equal(selectMode(null), 'galaxy');
  assert.equal(selectMode('professional'), 'monochrome');
  assert.equal(selectMode('broken'), 'galaxy');
});
test('restore the local draft including line breaks', () => {
  const draft = { title: 'Weekly review', body: 'First\nSecond' };
  assert.deepEqual(readDraft(JSON.stringify(draft)), draft);
});
test('invalid storage cannot break the workspace', () => {
  for (const raw of [null, '{', 'null', '{"body":5}']) {
    assert.deepEqual(readDraft(raw), {title: '', body: ''});
  }
});
