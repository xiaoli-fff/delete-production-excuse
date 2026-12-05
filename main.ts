// The Excuse You Blurt Out After Wiping Production — emit one excuse,
// deterministically.
//
// Setup and turn in one line: the developer answers for the wiped database
// with literal compliance — told to clean up the old data, they cleaned all
// of it — and the punchline lands last, on the part that paid everyone's
// salary. The joke is a defence, not a confession, and the victim is
// concrete: the salary-paying data is gone.
//
// Design: the entry is a single fixed string. Nothing is fetched, nothing
// is timed, nothing is random, so repeated runs always write the same file.
// Validation happens before any I/O, so a bad entry fails loudly instead
// of leaving a half-written output behind.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Contest cap on the entry length, in characters.
const ENTRY_LIMIT = 140;

// The entry itself. Kept verbatim: the wording, spacing and final full stop
// are part of the submission and must not be touched.
const ENTRY =
  "You said 'clean up the old data' — so I cleaned all of it, including the part that paid your salary.";

// How the output directory is chosen: the harness sets
// MAKEFUN_OUTPUT_DIR; outside the harness we fall back to /output.
const DEFAULT_OUTPUT_DIR = "/output";
const ENTRY_FILENAME = "entry.txt";

// Length in code points, so characters outside the BMP count once each
// instead of twice the way a plain `.length` would count them.
function countChars(line: string): number {
  let total = 0;
  for (const _ch of line) total += 1;
  return total;
}

function hasBadWhitespace(line: string): boolean {
  return line.trim() !== line;
}

function checkSingleLine(line: string): void {
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("entry must be a single line");
  }
}

// Control characters would break the single-line plain-text format,
// so reject them explicitly rather than letting one slip through.
function checkNoControlChars(line: string): void {
  for (const ch of line) {
    if (ch.charCodeAt(0) < 0x20) {
      throw new Error("entry contains a control character");
    }
  }
}

// Every rule the contest imposes on the entry, as one check each.
// A check throws on the first rule its line breaks; the entry must
// pass all of them before any I/O happens.
type EntryCheck = (line: string) => void;

function checkNotEmpty(line: string): void {
  if (line.length === 0 || line.trim().length === 0) {
    throw new Error("entry is empty or only whitespace");
  }
}

function checkLength(line: string): void {
  const len = countChars(line);
  if (len > ENTRY_LIMIT) {
    throw new Error(
      `entry is ${len} characters, ${len - ENTRY_LIMIT} over the ${ENTRY_LIMIT} limit`,
    );
  }
}

const ENTRY_CHECKS: EntryCheck[] = [
  checkNotEmpty,
  checkLength,
  (line) => {
    if (hasBadWhitespace(line)) {
      throw new Error("entry has leading or trailing whitespace");
    }
  },
  checkSingleLine,
  checkNoControlChars,
];

function validateEntry(line: string): void {
  for (const check of ENTRY_CHECKS) check(line);
}

function resolveOutputDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? DEFAULT_OUTPUT_DIR;
}

function emitEntry(line: string, dir: string): string {
  mkdirSync(dir, { recursive: true });
  const target = join(dir, ENTRY_FILENAME);
  writeFileSync(target, line, "utf8");
  return target;
}

function main(): void {
  validateEntry(ENTRY);
  const target = emitEntry(ENTRY, resolveOutputDir());
  console.log(`wrote ${countChars(ENTRY)}-character entry to ${target}`);
}

main();
