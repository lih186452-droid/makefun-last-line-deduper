import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

function dedupe(input) {
  const n = input.length;
  if (input.indexOf(10) === n - 1) return input;

  let capacity = 1024;
  while (capacity <= n / 4) capacity *= 2;
  const mask = capacity - 1;
  const starts = new Int32Array(capacity);
  const lengths = new Int32Array(capacity);
  const output = Buffer.allocUnsafe(n);
  let writePos = n;

  lines: for (let end = n - 1; end >= 0;) {
    const lf = end;
    let h = 0;
    while (--end >= 0) {
      const byte = input[end];
      if (byte === 10) break;
      h = (Math.imul(h, 131) + byte) | 0;
    }
    const start = end + 1;
    const len = lf - start;
    h ^= len;
    h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
    h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
    let slot = (h ^ (h >>> 16)) & mask;

    // Zero is empty, so offset zero is stored as one.
    while (starts[slot] !== 0) {
      if (lengths[slot] === len) {
        const other = starts[slot] - 1;
        let i = 0;
        while (i < len && input[start + i] === input[other + i]) ++i;
        if (i === len) continue lines;
      }
      slot = (slot + 1) & mask;
    }
    starts[slot] = start + 1;
    lengths[slot] = len;
    for (let i = lf; i >= start; --i) output[--writePos] = input[i];
  }
  return output.subarray(writePos);
}

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const [name] = readdirSync(inputDir);
const input = readFileSync(join(inputDir, name));
writeFileSync(join(outputDir, name.slice(0, -2) + 'out'), dedupe(input));
