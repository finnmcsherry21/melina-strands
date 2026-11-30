// node test.js  – checks every puzzle + the daily Pacific schedule. No packages needed.
const fs = require("fs"), assert = require("assert");

function load(file){
  const html = fs.readFileSync(__dirname + "/" + file, "utf8");
  const cfg = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const logic = html.match(/\/\/ ---- daily schedule \(pure, testable\) ----([\s\S]*?)function puzzleIndexForWeek\(week, count\)\{[^}]+\}/)[0];
  return new Function(cfg + "\n" + logic + ";return {SETTINGS,PUZZLES,weekInfo,puzzleIndexForWeek};")();
}

function letterCount(p){
  const all = [p.spangram, ...(p.words || [])].join("").replace(/[^A-Za-z]/g, "");
  return all.length;
}

const api = load("index.html");
const { SETTINGS, PUZZLES, weekInfo, puzzleIndexForWeek } = api;
assert.strictEqual(SETTINGS.startDate, "2026-11-30");
assert.strictEqual(SETTINGS.timeZone, "America/Los_Angeles");
assert.strictEqual(PUZZLES.length, 28);

const start = Date.UTC(2026, 10, 30);
let failures = 0;
const ok = (cond, msg) => { if (!cond){ failures++; console.log("  ✗ " + msg); } };

PUZZLES.forEach((p, i) => {
  const date = new Date(start + i * 86400000).toISOString().slice(0, 10);
  const letters = letterCount(p);
  console.log(`day  ${String(i).padStart(2)}  ${date}  ${letters === 48 ? "✓" : "✗"}  ${p.title}  (${letters} letters)`);
  ok(p.title, "title");
  ok(p.theme, `${p.title}: theme`);
  ok(p.spangram, `${p.title}: spangram`);
  ok(Array.isArray(p.words) && p.words.length, `${p.title}: words`);
  ok(letters === 48, `${p.title}: ${letters} letters, need 48`);
});

console.log("\nschedule checks (Pacific time, daily midnight switch)");
const W = iso => weekInfo(new Date(iso), SETTINGS);
assert.strictEqual(W("2026-11-26T20:00:00Z").week, 0); assert(W("2026-11-26T20:00:00Z").beforeStart);
assert.strictEqual(W("2026-11-30T08:00:00Z").week, 0);
assert.strictEqual(W("2026-11-30T08:00:00Z").day, 0);
assert.strictEqual(W("2026-11-30T08:00:00Z").beforeStart, false);
assert.strictEqual(W("2026-12-01T07:59:00Z").week, 0);
assert.strictEqual(W("2026-12-01T08:00:00Z").week, 1);
assert.strictEqual(W("2026-12-10T08:00:00Z").week, 10);
assert.strictEqual(W("2027-03-15T06:59:00Z").week, 104);
assert.strictEqual(W("2027-03-15T07:00:00Z").week, 105);
assert.strictEqual(W("2026-12-01T07:00:00Z").msToNext, 3600000);
assert.strictEqual(puzzleIndexForWeek(0, 28), 0);
assert.strictEqual(puzzleIndexForWeek(27, 28), 27);
assert.strictEqual(puzzleIndexForWeek(28, 28), 0);
assert.strictEqual(puzzleIndexForWeek(29, 28), 1);
console.log("  ✓ Melina schedule OK");

console.log("Mom schedule");
const mom = load("mom.html");
assert.strictEqual(mom.SETTINGS.startDate, "2026-11-30");
assert.strictEqual(mom.SETTINGS.timeZone, "America/Los_Angeles");
assert.strictEqual(mom.PUZZLES.length, 8);
assert.strictEqual(mom.weekInfo(new Date("2026-11-30T08:00:00Z"), mom.SETTINGS).week, 0);
assert.strictEqual(mom.weekInfo(new Date("2026-12-01T08:00:00Z"), mom.SETTINGS).week, 1);
assert.strictEqual(mom.puzzleIndexForWeek(7, 8), 7);
assert.strictEqual(mom.puzzleIndexForWeek(8, 8), 0);
assert.strictEqual(mom.PUZZLES[0].title, "Family time");
mom.PUZZLES.forEach((p, i) => {
  const letters = letterCount(p);
  ok(letters === 48, `Mom ${p.title}: ${letters} letters, need 48`);
});
console.log("  ✓ Mom daily schedule OK");

if (failures){ console.log(`\n${failures} problem(s) found`); process.exit(1); }
console.log(`\nALL OK – Melina ${PUZZLES.length} unique days, Mom ${mom.PUZZLES.length} unique days`);
