// The QR code for audience mode, made by our own encoder. Its codes were checked with a real decoder
// (tests/fixtures/qr.json says how); these tests keep it making exactly those codes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { codewords, errorWords, formatBits, qrMatrix, versionBits } from '../js/qr.js';

const { codes } = JSON.parse(readFileSync(new URL('fixtures/qr.json', import.meta.url), 'utf8'));
const rows = text => qrMatrix(text).map(row => row.map(on => (on ? 1 : 0)).join(''));

test('error correction matches the worked example for "HELLO WORLD", version 1-M', () => {
  const data = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17];
  assert.deepEqual(errorWords(data, 10), [196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
});

test('format and version information match the tables in the standard', () => {
  const levelM = ['101010000010010', '101000100100101', '101111001111100', '101101101001011',
    '100010111111001', '100000011001110', '100111110010111', '100101010100000'];
  levelM.forEach((bits, mask) => assert.equal(formatBits(mask).toString(2).padStart(15, '0'), bits, `mask ${mask}`));
  assert.equal(versionBits(7), 0x07c94);
  assert.equal(versionBits(10), 0x0a4d3);
});

test('the codes match the ones a real decoder read back', () => {
  for (const { text, rows: expected } of codes) assert.deepEqual(rows(text), expected, text);
});

test('it picks the smallest size that fits, and refuses what does not', () => {
  assert.equal(codewords('a'.repeat(14)).version, 1);
  assert.equal(codewords('a'.repeat(15)).version, 2);
  assert.equal(codewords('a'.repeat(213)).version, 10);
  assert.equal(codewords('a'.repeat(213)).words.length, 346);
  assert.throws(() => codewords('a'.repeat(214)), RangeError);
  assert.equal(qrMatrix('ليوا').length, 21, 'Arabic is sent as UTF-8 bytes');
});
