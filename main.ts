import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

// Fastest log secret redactor.
//
// Semantics are exactly the brief's three sequential replacements:
//   1. /(sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g            -> [KEY]
//   2. /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g -> [EMAIL]
//   3. /\b(?:\d{4}[- ]?){3}\d{4}\b/g               -> [CARD]
//
// Two speed ideas, both byte-exact:
//  * Work on the latin1 view of the bytes. Every character the patterns
//    name is ASCII, and bytes >= 0x80 are non-word characters just like
//    the non-ASCII characters they encode, so matches are identical and
//    every other byte round-trips unchanged (no UTF-8 decode/encode).
//  * The email regex is the slow pass (its local-part class is tried at
//    every position). Replace it with an indexOf('@') scan that computes
//    the same match the regex would: the local part is the maximal
//    [A-Za-z0-9._%+-] run ending at the '@' (bounded by the end of the
//    previous match), and the domain split is the rightmost dot in the
//    maximal [A-Za-z0-9.-] run after the '@' that has at least one
//    domain character before it and at least two letters after it
//    (that is where the greedy domain class backtracks to), with the
//    final letter run taken greedily. A match contains exactly one
//    '@', so scanning '@' positions left to right and resuming after
//    each match reproduces the regex's leftmost, non-overlapping
//    global matching exactly.

const LOCAL = new Uint8Array(256);
const DOMAIN = new Uint8Array(256);
const ALPHA = new Uint8Array(256);
for (let c = 0; c < 128; c++) {
  const alpha = (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
  const digit = c >= 48 && c <= 57;
  if (alpha || digit || c === 46 || c === 95 || c === 37 || c === 43 || c === 45) LOCAL[c] = 1;
  if (alpha || digit || c === 46 || c === 45) DOMAIN[c] = 1;
  if (alpha) ALPHA[c] = 1;
}

function redactEmails(s: string): string {
  const n = s.length;
  let pos = 0;
  let last = 0;
  let parts: string[] | null = null;
  for (;;) {
    const at = s.indexOf('@', pos);
    if (at < 0) break;
    // Local part: maximal LOCAL run ending at `at`, not before `pos`.
    let start = at;
    while (start > pos && LOCAL[s.charCodeAt(start - 1)]) start--;
    if (start === at) {
      pos = at + 1;
      continue;
    }
    // Domain: maximal DOMAIN run after `at`; remember the rightmost
    // qualifying dot (one domain char before it, two letters after).
    let e = at + 1;
    let dot = -1;
    while (e < n) {
      const c = s.charCodeAt(e);
      if (!DOMAIN[c]) break;
      if (c === 46 && e > at + 1 && ALPHA[s.charCodeAt(e + 1)] && ALPHA[s.charCodeAt(e + 2)]) {
        dot = e;
      }
      e++;
    }
    if (dot < 0) {
      pos = at + 1;
      continue;
    }
    let end = dot + 3;
    while (end < n && ALPHA[s.charCodeAt(end)]) end++;
    if (parts === null) parts = [];
    parts.push(s.slice(last, start), '[EMAIL]');
    last = end;
    pos = end;
  }
  if (parts === null) return s;
  parts.push(s.slice(last));
  return parts.join('');
}

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
let text = readFileSync(inDir + '/' + name, 'latin1');
text = text.replace(/(?:sk|pk|mfk)_[-\w]{12,}/g, '[KEY]');
// Cheap guard: with no '@' anywhere the email scan can only return its
// input, so skip the call (and its closure setup) entirely.
if (text.includes('@')) text = redactEmails(text);
text = text.replace(/\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b/g, '[CARD]');
writeFileSync(outDir + '/' + name.replace(/\.in$/, '.out'), text, 'latin1');
