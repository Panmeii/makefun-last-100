// What You'd Do With Your Last $100 — make.fun entry
// u-quick-wren-74-4139-what-you-d-do-with-your-last-100-cdc04574
//
// The program writes exactly one line — what its entrant would spend
// their last $100 on and why — to <output dir>/entry.txt, then verifies
// its own output before exiting.
//
// The line, in a plain human voice: the last $100 goes to a steak dinner
// for the entrant's mom, because she skipped her own meals so her kid
// could eat — and she deserves one night of being the one who's fed.
// A concrete buy, a concrete reason, and a turn at the end: the giver
// finally becomes the one who is given to.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LINE =
  "I'd spend my last $100 on a steak dinner for my mom, because she skipped her own meals so I could eat, and she deserves one night of being the one who's fed.";

// verifyLine: an original verification stage. The entry is only valid if
// the output is exactly one line of 1..280 characters, non-empty, naming
// a concrete buy and the reason for it, ending on its turn, and free of
// meta words that would leak the contest. Anything else fails loudly
// (non-zero exit) instead of shipping a broken entry.
function verifyLine(text: string): string[] {
  const problems: string[] = [];
  const trimmed = text.trim();

  if (trimmed.length === 0) problems.push("output is empty or only whitespace");
  if (trimmed.length > 280)
    problems.push(`output is ${trimmed.length} characters, over the 280 limit`);
  if (trimmed.length < 1) problems.push("output is shorter than 1 character");
  if (/[\r\n]/.test(trimmed)) problems.push("output is more than one line");
  if (trimmed !== text) problems.push("output has leading or trailing whitespace");

  // Exactly one sentence: exactly one sentence-terminating mark, at the end.
  const terminators = (trimmed.match(/[.!?]/g) ?? []).length;
  if (terminators !== 1)
    problems.push(`output has ${terminators} sentence terminators, expected 1`);
  if (!/[.!?]$/.test(trimmed))
    problems.push("output does not end with sentence punctuation");

  // It must say exactly what the last $100 is spent on: the amount and
  // a concrete buy, not a vague intention like saving or investing.
  if (!/\$100/.test(trimmed)) problems.push('output never names the "$100"');
  if (!/steak dinner/i.test(trimmed))
    problems.push('output never names the concrete buy ("steak dinner")');
  if (!/mom/i.test(trimmed)) problems.push("output never names who it is for");

  // It must say why: the reason has to be in the line, not implied.
  if (!/because/i.test(trimmed)) problems.push("output never gives its reason");
  if (!/skipped her own meals/i.test(trimmed))
    problems.push("output never states the sacrifice behind the reason");

  // The turn must land at the end: the line closes on the reversal, so
  // the last clause is the punch, not a flat statement.
  if (!/she deserves one night of being the one who's fed\.$/.test(trimmed))
    problems.push("output does not end on its turn (the reversal)");

  // A line should read cleanly: no doubled spaces, no tabs, and enough
  // words to actually say something (a bare fragment is not an answer).
  if (/ {2,}|\t/.test(trimmed)) problems.push("output has doubled spaces or tabs");
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length < 10)
    problems.push(`output has only ${words.length} words, expected at least 10`);

  // No meta words: nothing may leak that this line was written for a
  // contest, a judge, or a bounty — it has to read like a real answer.
  if (/contest|make\.fun|bounty|judge|entry|submission|prize/i.test(trimmed))
    problems.push("output leaks a meta word (contest / bounty / judge / entry)");

  // --- Parent revision: UTF-8 round-trip + no control characters. ---
  // A second pass over the bytes on disk: the line must survive an
  // encode/decode round-trip unchanged and hold no control characters.
  const roundTrip = Buffer.from(text, "utf8").toString("utf8");
  if (roundTrip !== text) problems.push("output is not valid UTF-8");
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text))
    problems.push("output contains control characters");

  return problems;
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "./output";
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");
  writeFileSync(outPath, LINE + "\n", "utf8");

  const written = readFileSync(outPath, "utf8").replace(/\n$/, "");
  const problems = verifyLine(written);
  // --- Parent revision 2: the file on disk must end with exactly one
  // newline (the program writes LINE + "\n"); a missing or doubled
  // trailing newline means the write path changed under us. ---
  const raw = readFileSync(outPath, "utf8");
  if (!raw.endsWith("\n") || raw.endsWith("\n\n"))
    problems.push("output file does not end with exactly one newline");
  if (problems.length > 0) {
    for (const p of problems) console.error(`verify failed: ${p}`);
    process.exit(1);
  }

  console.log(written);
  console.log(`ok: ${written.length} characters, one line, verified`);
}

main();
