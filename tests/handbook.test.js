import test from "node:test";
import assert from "node:assert/strict";
import {
  catalogue,
  starterPlan,
  migratePlan,
  allModules,
  modulePassed,
  semesterLP,
  semesterPlacements,
  degreeChecks,
  selectionIssue,
  HANDBOOK_VERSION,
  RULESET_VERSION,
  requiredIds,
} from "../src/domain/index.js";
const module = (id) => catalogue.find((m) => m.id === id);
const total = (p) =>
  p.placements.reduce((n, r) => n + allModules(p).find((m) => m.id === r.moduleId).lp, 0) +
  p.placeholders.reduce((n, r) => n + r.lp, 0);

test("complete handbook catalogue has official codes, source pages and assessment descriptions", () => {
  assert.equal(catalogue.length, 126);
  assert.equal(new Set(catalogue.map((m) => m.id)).size, 126);
  const components = new Set();
  for (const m of catalogue) {
    assert.match(m.id, /^M-[A-Z]+-\d+$/);
    assert.ok(m.page >= 22 && m.page <= 190);
    assert.ok(m.lp > 0);
    assert.ok(m.components.length);
    for (const c of m.components) {
      components.add(c.id);
      assert.ok(c.name !== c.id);
      assert.ok(c.page >= 191 && c.page <= 399);
      assert.ok(Number.isFinite(c.lp));
    }
  }
  assert.equal(components.size, 201);
  assert.equal(module("M-INFO-107705").lp, 5);
  assert.equal(module("M-INFO-104921").lp, 5);
  assert.equal(module("M-INFO-103455").lp, 5);
  assert.equal(module("M-MATH-107702").lp, 5);
  assert.equal(module("M-INFO-107797").lp, 11);
  assert.equal(module("M-MATH-107704").lp, 10);
  assert.ok(
    module("M-INFO-107736").components.some((c) => c.name.includes("Übungsschein") && c.lp === 0),
  );
});

test("starter plan covers 180 LP, preserves required modules and has a consistent mathematics route", () => {
  const p = starterPlan();
  assert.equal(total(p), 180);
  assert.equal(
    p.placements.reduce((n, r) => n + module(r.moduleId).lp, 0),
    131,
  );
  assert.equal(
    p.placeholders.reduce((n, r) => n + r.lp, 0),
    49,
  );
  assert.equal(new Set(p.placements.map((p) => p.moduleId)).size, p.placements.length);
  assert.ok(requiredIds.every((id) => p.placements.some((p) => p.moduleId === id)));
  const checks = degreeChecks(p);
  assert.ok(checks.find((c) => c.label === "Required modules").ok);
  assert.ok(checks.find((c) => c.label === "Mathematics choices").ok);
  assert.equal(checks.find((c) => c.label === "Degree total").ok, false); // placeholders are not selected modules
});

test("multi-semester workloads are distributed without double-counting", () => {
  const p = starterPlan();
  const loads = Array.from({ length: 6 }, (_, i) => semesterLP(p, i + 1));
  assert.deepEqual(loads, [28, 30, 33, 30, 26, 33]);
  assert.equal(
    loads.reduce((a, b) => a + b, 0),
    total(p),
  );
  const ti = semesterPlacements(p, 2).find((x) => x.moduleId === "M-INFO-107797");
  assert.ok(ti.continuation);
  assert.equal(ti.plannedLp, 5);
  const hm = p.placements.find((x) => x.moduleId === "M-MATH-107738");
  hm.semester = 5;
  assert.equal(semesterPlacements(p, 6).find((x) => x.moduleId === hm.moduleId).plannedLp, 6);
});

test("migration keeps original history and placements, updates equivalents, preserves ambiguous modules and is idempotent", () => {
  const old = {
    schemaVersion: 1,
    semesters: 8,
    currentSemester: 2,
    placements: [
      { id: "p1", moduleId: "bs", semester: 5 },
      { id: "p2", moduleId: "gbi", semester: 1 },
      { id: "p3", moduleId: "la", semester: 2 },
      { id: "p4", moduleId: "tgi", semester: 3 },
    ],
    attempts: [
      { id: "a1", moduleId: "bs", status: "failed", semester: 3, date: "2026-10-01", grade: "5.0" },
      { id: "a2", moduleId: "gbi", status: "passed", semester: 1 },
    ],
    placeholders: [{ id: "h1", lp: 6, semester: 4, category: "Wahlbereich" }],
    customModules: [{ id: "mine", name: "My course", lp: 3, category: "Custom" }],
  };
  const original = structuredClone(old),
    p = migratePlan(old);
  assert.deepEqual(old, original);
  assert.deepEqual(p.preHandbookBackup, original);
  assert.equal(p.catalogueVersion, HANDBOOK_VERSION);
  assert.equal(p.placements[0].moduleId, "M-INFO-107705");
  assert.equal(p.placements[0].semester, 5);
  assert.deepEqual(p.attempts[0], { ...old.attempts[0], moduleId: "M-INFO-107705" });
  assert.deepEqual(p.placeholders, old.placeholders);
  for (const id of ["gbi", "la", "tgi"])
    assert.ok(p.customModules.some((m) => m.id === id && m.source === "legacy"));
  assert.equal(p.customModules.find((m) => m.id === "la").lp, 14);
  assert.equal(p.spo, "2026");
  assert.equal(p.rulesetVersion, RULESET_VERSION);
  assert.deepEqual(p.preSpo2026Backup, original);
  assert.equal(p.archivedPlacements.length, 3);
  assert.ok(!p.placements.some((row) => ["gbi", "tgi", "la"].includes(row.moduleId)));
  assert.ok(modulePassed(p, "gbi"));
  assert.deepEqual(migratePlan(p), p);
});

test("migration never silently merges a legacy record into an already selected official module", () => {
  const p = migratePlan({
    schemaVersion: 1,
    placements: [
      { moduleId: "prog", semester: 1 },
      { moduleId: "M-INFO-107736", semester: 2 },
    ],
    attempts: [{ moduleId: "prog", status: "passed" }],
    placeholders: [],
    customModules: [],
  });
  assert.equal(p.archivedPlacements[0].moduleId, "prog");
  assert.ok(!p.placements.some((row) => row.moduleId === "prog"));
  assert.equal(p.attempts[0].moduleId, "prog");
  assert.ok(p.customModules.some((m) => m.id === "prog" && m.source === "legacy"));
});

test("an individual assessment pass does not award a whole multi-component module", () => {
  const p = starterPlan();
  p.attempts.push({ moduleId: "M-MATH-107738", componentId: "T-MATH-115126", status: "passed" });
  assert.equal(modulePassed(p, "M-MATH-107738"), false);
  p.attempts.push({ moduleId: "M-MATH-107738", status: "passed" });
  assert.ok(modulePassed(p, "M-MATH-107738"));
});

test("exclusive mathematics routes and mixed supplementary subjects are rejected", () => {
  const p = starterPlan();
  assert.match(selectionIssue(p, "M-MATH-101306"), /either/);
  assert.match(selectionIssue(p, "M-MATH-101309"), /cannot/);
  p.placements.push({ moduleId: "M-INFO-101190", semester: 4 });
  assert.match(selectionIssue(p, "M-PHYS-101339"), /one Ergänzungsfach/);
});

test("requirements distinguish chosen modules from reservations and identify caps/conflicts", () => {
  const p = starterPlan();
  p.placements.push({ moduleId: "M-INFO-107201", semester: 4 });
  assert.ok(degreeChecks(p).find((c) => c.label === "Stammmodul").ok);
  p.placements.push({ moduleId: "M-MATH-101306", semester: 1 });
  assert.equal(degreeChecks(p).find((c) => c.label === "Mathematics choices").ok, false);
  p.customModules.push({ id: "custom", lp: 100, category: "Custom" });
  p.placements.push({ moduleId: "custom", semester: 5 });
  assert.match(degreeChecks(p).find((c) => c.label === "Degree total").detail, /155 \/ 180/);
});

test("orientation LA 1 route requires both the examination and its exercise certificate", () => {
  const p = starterPlan();
  p.placements = p.placements.filter(
    (x) => !["M-MATH-107701", "M-MATH-107702"].includes(x.moduleId),
  );
  p.placements.push({ moduleId: "M-MATH-101309", semester: 1 });
  p.attempts = [
    { moduleId: "M-INFO-107706", status: "passed" },
    { moduleId: "M-INFO-107736", status: "passed" },
    { moduleId: "M-MATH-101309", componentId: "T-MATH-106338", status: "passed" },
  ];
  assert.equal(degreeChecks(p).find((c) => c.label === "Orientierungsprüfung").ok, false);
  p.attempts.push({ moduleId: "M-MATH-101309", componentId: "T-MATH-102249", status: "passed" });
  assert.ok(degreeChecks(p).find((c) => c.label === "Orientierungsprüfung").ok);
});

const prototype = () => ({
  schemaVersion: 1,
  spo: "2026",
  startYear: 2026,
  startTerm: "WS",
  currentSemester: 1,
  semesters: 6,
  placements: Object.entries({
    prog: 1,
    gbi: 1,
    la: 1,
    algo: 2,
    hm: 2,
    swt: 3,
    bs: 3,
    tgi: 3,
    dbs: 4,
    rn: 4,
    ki: 5,
    thesis: 6,
  }).map(([moduleId, semester]) => ({ id: crypto.randomUUID(), moduleId, semester })),
  placeholders: [
    { id: "h1", semester: 4, category: "Wahlbereich", lp: 6 },
    { id: "h2", semester: 5, category: "Ergänzungsfach", lp: 6 },
    { id: "h3", semester: 6, category: "Wahlbereich", lp: 6 },
  ],
  attempts: [],
  customModules: [],
});
test("an untouched 92 LP prototype becomes the actual SPO 2026 roadmap on load", () => {
  const input = prototype(),
    p = migratePlan(input);
  assert.equal(total(p), 180);
  assert.equal(p.placements.length, 19);
  assert.ok(!p.placements.some((row) => ["gbi", "tgi", "la"].includes(row.moduleId)));
  assert.equal(p.placements.find((row) => row.moduleId === "M-INFO-107737").semester, 2);
  assert.ok(!p.placements.some((row) => row.moduleId === "M-MATH-107702"));
  assert.deepEqual(p.preSpo2026Backup, input);
  assert.deepEqual(migratePlan(p), p);
});
test("plans migrated by the earlier handbook import are corrected even with the same catalogue date", () => {
  const original = prototype();
  const partial = {
    ...original,
    catalogueVersion: HANDBOOK_VERSION,
    preHandbookBackup: structuredClone(original),
    customModules: [
      { id: "gbi", name: "Grundbegriffe der Informatik", lp: 6, source: "legacy" },
      { id: "tgi", name: "Theoretische Grundlagen der Informatik", lp: 6, source: "legacy" },
      { id: "la", name: "Lineare Algebra", lp: 14, source: "legacy" },
    ],
  };
  const equivalents = {
    prog: "M-INFO-107736",
    algo: "M-INFO-100030",
    hm: "M-MATH-107738",
    swt: "M-INFO-107737",
    bs: "M-INFO-107705",
    dbs: "M-INFO-104921",
    rn: "M-INFO-103455",
    ki: "M-INFO-106014",
    thesis: "M-INFO-107885",
  };
  partial.placements = partial.placements.map((row) => ({
    ...row,
    moduleId: equivalents[row.moduleId] || row.moduleId,
  }));
  const p = migratePlan(partial);
  assert.equal(total(p), 180);
  assert.equal(p.rulesetVersion, RULESET_VERSION);
  assert.equal(p.customModules.length, 0);
  assert.equal(p.placements.find((row) => row.moduleId === "M-INFO-107737").semester, 2);
  assert.deepEqual(p.preSpo2026Backup, partial);
});
test("a user-edited official placement and all prior records survive SPO 2026 correction", () => {
  const input = prototype();
  input.placements.find((row) => row.moduleId === "bs").semester = 5;
  input.attempts.push({ id: "past", moduleId: "gbi", semester: 1, status: "passed" });
  const p = migratePlan(input);
  assert.equal(p.placements.find((row) => row.moduleId === "M-INFO-107705").semester, 5);
  assert.ok(p.attempts.some((a) => a.id === "past" && a.moduleId === "gbi"));
  assert.ok(p.archivedPlacements.some((row) => row.moduleId === "gbi"));
  assert.ok(!modulePassed(p, "M-INFO-107706"));
});
test("optional LA 2 stays optional and SPO uses at least 82 LP, with a sourced overshoot note", () => {
  const p = starterPlan();
  assert.ok(!p.placements.some((row) => row.moduleId === "M-MATH-107702"));
  p.placeholders = [];
  const ids = [
    "M-INFO-107201",
    "M-INFO-100856",
    "M-INFO-100799",
    "M-INFO-107166",
    "M-INFO-106998",
    "M-INFO-107169",
    "M-PHYS-101339",
    "M-INFO-101723",
  ];
  for (const id of ids) p.placements.push({ id: crypto.randomUUID(), moduleId: id, semester: 5 });
  const checks = degreeChecks(p),
    combined = checks.find((c) => c.label === "Mathematics + electives + supplementary subject");
  assert.ok(combined.ok);
  assert.match(combined.detail, /at least 82/);
  assert.match(combined.detail, /once|One module/);
  assert.match(combined.reference, /SPO 2026/);
  assert.ok(!checks.some((c) => c.label === "Electives + supplementary subject cap"));
  assert.ok(checks.find((c) => c.label === "Degree total").ok);
});
test("orientation rules cite the 2026 SPO and include both first-sitting and final deadlines", () => {
  const c = degreeChecks(starterPlan()).find((c) => c.label === "Orientierungsprüfung");
  assert.match(c.detail, /end of semester 2/);
  assert.match(c.detail, /end of semester 3/);
  assert.match(c.reference, /§ 8/);
});

test("previous complete starter is corrected without forcing optional LA 2", () => {
  const old = starterPlan();
  delete old.rulesetVersion;
  old.placements.push({ id: "optional", moduleId: "M-MATH-107702", semester: 2 });
  old.placeholders.find(
    (row) => row.semester === 6 && row.category === "Wahlbereich Informatik",
  ).lp = 9;
  const p = migratePlan(old);
  assert.equal(total(p), 180);
  assert.ok(!p.placements.some((row) => row.moduleId === "M-MATH-107702"));
  assert.deepEqual(p.preSpo2026Backup, old);
  assert.equal(
    p.placeholders.reduce((n, row) => n + row.lp, 0),
    49,
  );
});
