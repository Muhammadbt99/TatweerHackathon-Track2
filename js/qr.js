// A QR code, made on this device: no library, no internet. Written by us from the QR code standard
// (ISO/IEC 18004). It only does what audience mode needs: a link, in byte mode, with error correction
// level M (a code still scans with about 15% of it damaged), versions 1 to 10, so up to 213 bytes.
import { svgEl } from './dom.js';

// Level M, versions 1 to 10: [error codewords per block, blocks, data codewords in each, more blocks, data in each]
const BLOCKS = [null, [10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0],
  [16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]];
// Where the small alignment squares go, for versions 1 to 10.
const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
const LEVEL_M = 0; // the two bits that say "level M" in the format information

// ---------- Reed-Solomon error correction, in the field GF(256) ----------

const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = x;
  LOG[x] = i;
  x <<= 1;
  if (x & 256) x ^= 0x11d;
}
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
const times = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

// The `n` error correction codewords for a block of data codewords.
export function errorWords(data, n) {
  let generator = [1]; // (x - 1)(x - 2)(x - 4)... with n factors, highest power first
  for (let i = 0; i < n; i++) {
    const next = Array(generator.length + 1).fill(0);
    generator.forEach((g, j) => { next[j] ^= g; next[j + 1] ^= times(g, EXP[i]); });
    generator = next;
  }
  const left = Array(n).fill(0); // the remainder of data × x^n ÷ generator
  for (const byte of data) {
    const factor = byte ^ left.shift();
    left.push(0);
    for (let j = 0; j < n; j++) left[j] ^= times(generator[j + 1], factor);
  }
  return left;
}

// ---------- the bits ----------

const dataWords = v => BLOCKS[v][1] * BLOCKS[v][2] + BLOCKS[v][3] * BLOCKS[v][4];

// The smallest version that holds the text, and all its codewords in the order they are drawn.
export function codewords(text) {
  const bytes = new TextEncoder().encode(text);
  const version = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].find(v => 4 + (v < 10 ? 8 : 16) + 8 * bytes.length <= 8 * dataWords(v));
  if (!version) throw new RangeError(`Too long for a QR code here: ${bytes.length} bytes`);
  const bits = [];
  const put = (value, length) => { for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1); };
  put(0b0100, 4); // byte mode
  put(bytes.length, version < 10 ? 8 : 16);
  bytes.forEach(b => put(b, 8));
  const room = 8 * dataWords(version);
  put(0, Math.min(4, room - bits.length)); // the end
  put(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0; bits.length < room; pad++) put(pad % 2 ? 0x11 : 0xec, 8);
  const data = Array.from({ length: room / 8 }, (_, i) => bits.slice(i * 8, i * 8 + 8).reduce((n, b) => (n << 1) | b, 0));

  // Split into blocks, add each block's error correction, then take one codeword from each block in turn.
  const [ecc, count1, size1, count2, size2] = BLOCKS[version];
  const blocks = [];
  for (let b = 0, at = 0; b < count1 + count2; b++) {
    const size = b < count1 ? size1 : size2;
    blocks.push(data.slice(at, at + size));
    at += size;
  }
  const errors = blocks.map(block => errorWords(block, ecc));
  const words = [];
  for (let i = 0; i < Math.max(size1, size2); i++) for (const block of blocks) if (i < block.length) words.push(block[i]);
  for (let i = 0; i < ecc; i++) for (const error of errors) words.push(error[i]);
  return { version, words };
}

// ---------- the picture ----------

const MASKS = [
  (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

// BCH codes that protect the format and version information.
export function formatBits(mask) {
  const data = (LEVEL_M << 3) | mask;
  let left = data;
  for (let i = 0; i < 10; i++) left = (left << 1) ^ ((left >>> 9) * 0x537);
  return ((data << 10) | left) ^ 0x5412;
}

export function versionBits(version) {
  let left = version;
  for (let i = 0; i < 12; i++) left = (left << 1) ^ ((left >>> 11) * 0x1f25);
  return (version << 12) | left;
}

// The QR code as rows of true (dark) and false (light), without the quiet border.
export function qrMatrix(text) {
  const { version, words } = codewords(text);
  const size = 17 + 4 * version;
  const dark = Array.from({ length: size }, () => Array(size).fill(false));
  const fixed = Array.from({ length: size }, () => Array(size).fill(false));
  const set = (x, y, on) => { if (x >= 0 && y >= 0 && x < size && y < size) { dark[y][x] = on; fixed[y][x] = true; } };
  const bit = (n, i) => ((n >>> i) & 1) === 1;

  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); } // timing lines
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) { // the three big squares, with a light edge
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const d = Math.max(Math.abs(dx), Math.abs(dy));
      set(cx + dx, cy + dy, d !== 2 && d !== 4);
    }
  }
  const spots = ALIGN[version], last = spots.length - 1;
  spots.forEach((cx, i) => spots.forEach((cy, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return; // under a big square
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));
  const drawFormat = mask => {
    const bits = formatBits(mask);
    for (let i = 0; i <= 5; i++) set(8, i, bit(bits, i));
    set(8, 7, bit(bits, 6));
    set(8, 8, bit(bits, 7));
    set(7, 8, bit(bits, 8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(bits, i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(bits, i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(bits, i));
    set(8, size - 8, true); // always dark
  };
  drawFormat(0); // keeps its place free for now
  if (version >= 7) {
    const bits = versionBits(version);
    for (let i = 0; i < 18; i++) {
      const a = size - 11 + (i % 3), b = Math.floor(i / 3);
      set(a, b, bit(bits, i));
      set(b, a, bit(bits, i));
    }
  }

  // The codewords snake up and down in columns two wide, from the bottom right, skipping column 6.
  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j, y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
        if (fixed[y][x]) continue;
        dark[y][x] = i < words.length * 8 && bit(words[i >>> 3], 7 - (i & 7));
        i++;
      }
    }
  }

  // Try all eight masks and keep the one that is easiest to scan.
  const flip = mask => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y][x] && MASKS[mask](x, y)) dark[y][x] = !dark[y][x]; };
  let best = 0, lowest = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    flip(mask);
    drawFormat(mask);
    const score = penalty(dark);
    if (score < lowest) { lowest = score; best = mask; }
    flip(mask);
  }
  flip(best);
  drawFormat(best);
  return dark;
}

// How hard a pattern is to scan, by the standard's four rules: long runs, 2×2 blocks, things that look
// like the big squares, and too much dark or light.
function penalty(dark) {
  const size = dark.length;
  let score = 0, black = 0;
  const lines = [...dark, ...dark.map((_, x) => dark.map(row => row[x]))];
  for (const line of lines) {
    for (let i = 0, run = 1; i < size; i++, run++) {
      if (i === size - 1 || line[i] !== line[i + 1]) { if (run >= 5) score += run - 2; run = 0; }
    }
    const text = `0000${line.map(on => (on ? 1 : 0)).join('')}0000`;
    for (let at = text.indexOf('1011101'); at >= 0; at = text.indexOf('1011101', at + 1)) {
      if (text.slice(at - 4, at) === '0000' || text.slice(at + 7, at + 11) === '0000') score += 40;
    }
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (dark[y][x]) black++;
      if (x < size - 1 && y < size - 1 && dark[y][x] === dark[y][x + 1] && dark[y][x] === dark[y + 1][x] && dark[y][x] === dark[y + 1][x + 1]) score += 3;
    }
  }
  return score + 10 * (Math.ceil(Math.abs(black * 20 - size * size * 10) / (size * size)) - 1);
}

// The QR code as a picture: dark squares on white, with the quiet border scanners need.
export function qrSvg(text, label) {
  const dark = qrMatrix(text), edge = 4, size = dark.length + 2 * edge;
  const path = dark.flatMap((row, y) => row.flatMap((on, x) => (on ? [`M${x + edge} ${y + edge}h1v1h-1z`] : []))).join('');
  return svgEl('svg', { class: 'qr-svg', viewBox: `0 0 ${size} ${size}`, role: 'img', 'aria-label': label, 'shape-rendering': 'crispEdges' },
    svgEl('rect', { width: size, height: size, fill: '#fff' }),
    svgEl('path', { d: path, fill: '#000' }));
}
