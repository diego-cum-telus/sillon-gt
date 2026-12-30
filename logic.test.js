const test = require('node:test');
const assert = require('node:assert/strict');
const { slotBusy } = require('./logic');

test('should return true when slot exceeds business hours', () => {
  const list = [];
  const result = slotBusy(19, 60, list, null, 'monday');
  assert.strictEqual(result, true);
});

test('should return false when slot is free', () => {
  const list = [{ id: 1, day: 'monday', hour: 9, length: 60 }];
  const result = slotBusy(10, 60, list, null, 'monday');
  assert.strictEqual(result, false);
});

test('should return true when slot conflicts with existing appointment', () => {
  const list = [{ id: 1, day: 'monday', hour: 9, length: 60 }];
  const result = slotBusy(9, 60, list, null, 'monday');
  assert.strictEqual(result, true);
});

test('should return false when editing existing appointment', () => {
  const list = [{ id: 1, day: 'monday', hour: 9, length: 60 }];
  const result = slotBusy(9, 60, list, 1, 'monday');
  assert.strictEqual(result, false);
});
