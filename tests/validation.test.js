import test from 'node:test';
import assert from 'node:assert/strict';
import { validateNote, validateId, HttpError } from '../server/validation.js';

test('trims note values and supplies optional defaults', () => {
  assert.deepEqual(validateNote({ title: ' A thought ', content: ' Keep this. ' }), { title: 'A thought', content: 'Keep this.', color: 'paper', pinned: false });
});
test('rejects missing, wrong-type, whitespace-only and overlong fields', () => {
  for (const body of [null, [], {}, { title: ' ', content: 'ok' }, { title: 4, content: 'ok' }, { title: 'ok', content: 42 }, { title: 'a'.repeat(121), content: 'ok' }, { title: 'ok', content: 'a'.repeat(20001) }, { title: 'ok', content: 'ok', color: 'red' }, { title: 'ok', content: 'ok', pinned: 'false' }]) {
    assert.throws(() => validateNote(body), error => error instanceof HttpError && error.status === 400);
  }
});
test('preserves multiline Unicode content and supported optional values', () => {
  assert.deepEqual(validateNote({ title: 'Idea 🌱', content: '你好\n\nKeep growing 🌿', color: 'sage', pinned: true }), { title: 'Idea 🌱', content: '你好\n\nKeep growing 🌿', color: 'sage', pinned: true });
});
test('IDs reject injection strings, fractions, signs and unsafe integers', () => {
  for (const value of ['1 OR 1=1', '0', '-1', '1.5', '01', '9007199254740992', 'NaN']) assert.throws(() => validateId(value), HttpError);
  assert.equal(validateId('12'), 12);
});