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
  matchesReservation,
  HANDBOOK_VERSION,
  RULESET_VERSION,
  requiredIds,
} from "../src/domain/index.js";
const module = (id) => catalogue.find((m) => m.id === id);
const total = (p) =>
  p.placements.reduce((n, r) => n + allModules(p).find((m) => m.id === r.moduleId).lp, 0) +
  p.placeholders.reduce((n, r) => n + r.lp, 0);

test("complete handbook catalogue has official codes, source pages and assessment descriptions", () => {
  assert.equal(catalogue.length, 135);
  assert.equal(new Set(catalogue.map((m) => m.id)).size, 135);
  const components = new Set();
  for (const m of catalogue) {
    assert.match(m.id, /^M-[A-Z]+-\d+$/);
    assert.ok(m.page >= 24 && m.page <= 206);
    assert.ok(m.lp > 0);
    assert.ok(m.components.length);
    for (const c of m.components) {
      components.add(c.id);
      assert.ok(c.name !== c.id);
      assert.ok(c.page >= 208 && c.page <= 439);
      assert.ok(Number.isFinite(c.lp));
    }
  }
  assert.equal(components.size, 224);
  assert.equal(module("M-INFO-101177").lp, 6);
  assert.equal(module("M-INFO-101180").lp, 12);
  assert.equal(module("M-MATH-101308").lp, 9);
  assert.ok(
    module("M-INFO-101174").components.some((c) => c.name.includes("Übungsschein") && c.lp === 0),
  );
});

test("starter plan reserves both elective maxima and preserves its required modules", () => {
  const p = starterPlan();
  assert.equal(total(p), 189);
  assert.equal(
    p.placements.reduce((n, r) => n + module(r.moduleId).lp, 0),
    136,
  );
  assert.equal(
    p.placeholders.reduce((n, r) => n + r.lp, 0),
    53,
  );
  assert.deepEqual(
    p.placeholders
      .filter((placeholder) => placeholder.category === "Wahlbereich Informatik")
      .map((placeholder) => placeholder.lp),
    [28],
  );
  assert.deepEqual(
    p.placeholders
      .filter((placeholder) => placeholder.category === "Ergänzungsfach")
      .map((placeholder) => placeholder.lp),
    [21],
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
  assert.deepEqual(loads, [29, 29, 31.5, 20.5, 39, 40]);
  assert.equal(
    loads.reduce((a, b) => a + b, 0),
    total(p),
  );
  const ti = semesterPlacements(p, 3).find((x) => x.moduleId === "M-INFO-101180");
  assert.ok(ti.continuation);
  assert.equal(ti.plannedLp, 6);
  const hm = p.placements.find((x) => x.moduleId === "M-MATH-101305");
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
  assert.deepEqual(p.preSpo2022Backup, original);
  assert.equal(p.catalogueVersion, HANDBOOK_VERSION);
  assert.equal(p.placements[0].moduleId, "M-INFO-101177");
  assert.equal(p.placements[0].semester, 5);
  assert.deepEqual(p.attempts[0], { ...old.attempts[0], moduleId: "M-INFO-101177" });
  assert.deepEqual(p.placeholders, old.placeholders);
  for (const id of ["la"])
    assert.ok(p.customModules.some((m) => m.id === id && m.source === "legacy"));
  assert.equal(p.customModules.find((m) => m.id === "la").lp, 14);
  assert.equal(p.spo, "2022");
  assert.equal(p.rulesetVersion, RULESET_VERSION);
  assert.deepEqual(p.preSpo2022Backup, original);
  assert.equal(p.archivedPlacements.length, 1);
  assert.ok(!p.placements.some((row) => ["gbi", "tgi", "la"].includes(row.moduleId)));
  assert.ok(modulePassed(p, "M-INFO-101170"));
  assert.deepEqual(migratePlan(p), p);
});

test("migration never silently merges a legacy record into an already selected official module", () => {
  const p = migratePlan({
    schemaVersion: 1,
    placements: [
      { moduleId: "prog", semester: 1 },
      { moduleId: "M-INFO-101174", semester: 2 },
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

test("migration consolidates default elective reservations and raises supplementary LP room", () => {
  const old = starterPlan();
  old.rulesetVersion = "spo-2022-r1";
  old.placements.push({ id: "selected-supplement", moduleId: "M-WIWI-105768", semester: 5 });
  old.placeholders = [
    { id: "core", semester: 4, category: "Stammmodul", lp: 6 },
    { id: "elective-1", semester: 4, category: "Wahlbereich Informatik", lp: 4 },
    { id: "elective-2", semester: 5, category: "Wahlbereich Informatik", lp: 9 },
    { id: "supplement", semester: 5, category: "Ergänzungsfach", lp: 6 },
    { id: "elective-3", semester: 6, category: "Wahlbereich Informatik", lp: 9 },
    { id: "skills", semester: 6, category: "Schlüsselqualifikationen", lp: 4 },
  ];

  const migrated = migratePlan(old);
  const areaReservations = (category) =>
    migrated.placeholders.filter((placeholder) => placeholder.category === category);
  assert.deepEqual(
    areaReservations("Wahlbereich Informatik").map((placeholder) => placeholder.lp),
    [28],
  );
  assert.deepEqual(
    areaReservations("Ergänzungsfach").map((placeholder) => placeholder.lp),
    [15],
  );
  assert.equal(areaReservations("Stammmodul").length, 0);
  assert.equal(old.placeholders.length, 6);
});

test("an individual assessment pass does not award a whole multi-component module", () => {
  const p = starterPlan();
  p.attempts.push({ moduleId: "M-MATH-101305", componentId: "T-MATH-102234", status: "passed" });
  assert.equal(modulePassed(p, "M-MATH-101305"), false);
  p.attempts.push({ moduleId: "M-MATH-101305", status: "passed" });
  assert.ok(modulePassed(p, "M-MATH-101305"));
});

test("exclusive mathematics routes and mixed supplementary subjects are rejected", () => {
  const p = starterPlan();
  assert.match(selectionIssue(p, "M-MATH-101306"), /one module/);
  assert.match(selectionIssue(p, "M-MATH-101309"), /one module/);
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
  assert.match(degreeChecks(p).find((c) => c.label === "Degree total").detail, /160 \/ 180/);
});

test("orientation LA 1 route requires both the examination and its exercise certificate", () => {
  const p = starterPlan();
  p.placements = p.placements.filter((x) => !["M-MATH-101307"].includes(x.moduleId));
  p.placements.push({ moduleId: "M-MATH-101309", semester: 1 });
  p.attempts = [
    { moduleId: "M-INFO-101170", status: "passed" },
    { moduleId: "M-INFO-101174", status: "passed" },
    { moduleId: "M-MATH-101309", componentId: "T-MATH-106338", status: "passed" },
  ];
  assert.equal(degreeChecks(p).find((c) => c.label === "Orientierungsprüfung").ok, false);
  p.attempts.push({ moduleId: "M-MATH-101309", componentId: "T-MATH-102249", status: "passed" });
  assert.ok(degreeChecks(p).find((c) => c.label === "Orientierungsprüfung").ok);
});

test("reservation choices come only from the handbook block", () => {
  const choices = (category) => catalogue.filter((m) => matchesReservation(m, category));
  assert.equal(choices("Stammmodul").length, 11);
  assert.equal(choices("Wahlbereich Informatik").length, 30);
  assert.ok(!choices("Wahlbereich Informatik").some((m) => m.id === "M-INFO-101181"));
  assert.deepEqual(
    choices("Ergänzungsfach Physik").map((m) => m.id),
    ["M-PHYS-101339", "M-PHYS-101340"],
  );
  assert.equal(new Set(choices("Ergänzungsfach").map((m) => m.category)).size, 9);
  assert.ok(!matchesReservation({ source: "custom", core: true }, "Stammmodul"));
});
test("supplementary credits also require the subject's compulsory selections", () => {
  const p = starterPlan();
  const check = () => degreeChecks(p).find((c) => c.label === "Supplementary subject").ok;
  for (const id of ["M-WIWI-101421", "M-WIWI-101424"]) p.placements.push({ moduleId: id });
  assert.equal(check(), false);
  p.placements.pop();
  p.placements.push({ moduleId: "M-WIWI-105768" }, { moduleId: "M-WIWI-105769" });
  assert.equal(check(), true);
});

test("Ergänzungsfach and Wahlbereich can each reach their independent LP maximum", () => {
  const p = starterPlan();
  const add = (id) => {
    assert.equal(selectionIssue(p, id), "");
    p.placements.push({ moduleId: id, semester: 4 });
  };

  for (const id of ["M-WIWI-105769", "M-WIWI-105768", "M-WIWI-105610"]) add(id);
  assert.match(selectionIssue(p, "M-WIWI-105770"), /21 LP/);

  add("M-INFO-107201");
  const sixLpChoices = allModules(p).filter(
    (m) =>
      m.category === "Wahlbereich Informatik" &&
      m.elective &&
      !m.seminar &&
      m.lp === 6 &&
      !p.placements.some((placement) => placement.moduleId === m.id),
  );
  assert.ok(sixLpChoices.length >= 3);
  for (const m of sixLpChoices.slice(0, 3)) add(m.id);
  const fourLpChoice = allModules(p).find(
    (m) => m.category === "Wahlbereich Informatik" && m.elective && !m.seminar && m.lp === 4,
  );
  add(fourLpChoice.id);

  const checks = degreeChecks(p);
  assert.ok(checks.find((c) => c.label === "Supplementary subject").ok);
  assert.ok(checks.find((c) => c.label === "Informatics electives").ok);
  assert.ok(checks.find((c) => c.label === "Mathematics + electives + supplementary subject").ok);
  const extraSixLpChoice = allModules(p).find(
    (m) =>
      m.category === "Wahlbereich Informatik" &&
      m.elective &&
      m.lp === 6 &&
      !p.placements.some((placement) => placement.moduleId === m.id),
  );
  assert.ok(extraSixLpChoice);
  assert.match(selectionIssue(p, extraSixLpChoice.id), /31 LP/);
});
test("superseded official placements retain exam history in the archive", () => {
  const p = starterPlan();
  p.spo = "2026";
  p.placements.push({ moduleId: "M-INFO-107736", semester: 1, id: "old" });
  p.attempts.push({ moduleId: "M-INFO-107736", status: "passed" });
  const migrated = migratePlan(p);
  assert.equal(migrated.archivedPlacements[0].id, "old");
  assert.deepEqual(migrated.preSpo2022Backup, p);
  assert.deepEqual(migrated.attempts, p.attempts);
  assert.deepEqual(migratePlan(migrated), migrated);
});
