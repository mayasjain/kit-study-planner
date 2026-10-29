import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { buildSync } from "esbuild";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { starterPlan, semesterPlacements, semesterLP, allModules } from "../src/domain/index.js";
import {
  roadmapColumns,
  roadmapArea,
  placeholderArea,
  moveRoadmapItem,
} from "../src/domain/roadmap.js";

const find = (p, id) => p.placements.find((r) => r.moduleId === id);
const lp = (p) =>
  p.placements.reduce((n, r) => n + allModules(p).find((m) => m.id === r.moduleId).lp, 0);
const require = createRequire(import.meta.url);
const compiled = buildSync({
  entryPoints: ["src/components/StudyGrid.jsx"],
  bundle: true,
  platform: "node",
  format: "cjs",
  packages: "external",
  write: false,
});
const componentModule = { exports: {} };
new Function("require", "module", "exports", compiled.outputFiles[0].text)(
  require,
  componentModule,
  componentModule.exports,
);
const StudyGrid = componentModule.exports.default;
const render = (plan) =>
  renderToStaticMarkup(
    React.createElement(StudyGrid, {
      plan,
      onChange() {},
      onOpenModule() {},
      onChooseModule() {},
      onAddModule() {},
      onAddPlaceholder() {},
    }),
  );

test("moving a module changes semester workload, preserves subject and exam history, and is reversible", () => {
  const p = starterPlan(),
    row = find(p, "M-INFO-107736");
  p.attempts.push({
    id: "exam",
    moduleId: row.moduleId,
    semester: 1,
    status: "failed",
    grade: "5.0",
  });
  const original = structuredClone(p);
  const moved = moveRoadmapItem(p, { kind: "module", id: row.id, semester: 4 });
  assert.deepEqual(p, original);
  assert.equal(find(moved, row.moduleId).semester, 4);
  assert.equal(semesterLP(moved, 1), semesterLP(p, 1) - 5);
  assert.equal(semesterLP(moved, 4), semesterLP(p, 4) + 5);
  assert.deepEqual(moved.attempts, p.attempts);
  assert.equal(lp(moved), lp(p));
  assert.equal(roadmapArea(allModules(moved).find((m) => m.id === row.moduleId)), "software");
  const undone = moveRoadmapItem(moved, { kind: "module", id: row.id, semester: 1 });
  assert.deepEqual(undone, p);
});

test("moving a continuation part keeps the whole module sequence together", () => {
  const p = starterPlan(),
    hm = find(p, "M-MATH-107738");
  const moved = moveRoadmapItem(p, { kind: "module", id: hm.id, semester: 5, offset: 1 });
  assert.equal(find(moved, hm.moduleId).semester, 4);
  assert.equal(semesterPlacements(moved, 4).find((r) => r.moduleId === hm.moduleId).plannedLp, 9);
  const second = semesterPlacements(moved, 5).find((r) => r.moduleId === hm.moduleId);
  assert.equal(second.plannedLp, 6);
  assert.equal(second.continuation, true);
  assert.ok(!semesterPlacements(moved, 2).some((r) => r.moduleId === hm.moduleId));
  assert.equal(lp(moved), lp(p));
  assert.throws(
    () => moveRoadmapItem(p, { kind: "module", id: hm.id, semester: 1, offset: 1 }),
    /must follow/,
  );
});

test("a move at the end of the roadmap extends it to fit both teaching semesters", () => {
  const p = starterPlan(),
    ti = find(p, "M-INFO-107797");
  const moved = moveRoadmapItem(p, { kind: "module", id: ti.id, semester: 6 });
  assert.equal(moved.semesters, 7);
  assert.ok(
    semesterPlacements(moved, 7).some((r) => r.moduleId === ti.moduleId && r.plannedLp === 5),
  );
});

test("reserved workload can move without changing credit coverage or module selections", () => {
  const p = starterPlan(),
    reserved = p.placeholders[0];
  const moved = moveRoadmapItem(p, { kind: "placeholder", id: reserved.id, semester: 2 });
  assert.equal(moved.placeholders.find((r) => r.id === reserved.id).semester, 2);
  assert.equal(semesterLP(moved, 2), semesterLP(p, 2) + reserved.lp);
  assert.equal(
    semesterLP(moved, reserved.semester),
    semesterLP(p, reserved.semester) - reserved.lp,
  );
  assert.deepEqual(moved.placements, p.placements);
  assert.equal(placeholderArea(reserved), "elective");
});

test("invalid or stale moves never change the plan", () => {
  const p = starterPlan(),
    row = p.placements[0],
    original = structuredClone(p);
  for (const semester of [0, -1, 1.5, 31, NaN])
    assert.throws(() => moveRoadmapItem(p, { kind: "module", id: row.id, semester }));
  assert.throws(
    () => moveRoadmapItem(p, { kind: "module", id: "not-in-plan", semester: 3 }),
    /no longer/,
  );
  assert.throws(
    () => moveRoadmapItem(p, { kind: "module", id: row.id, semester: 3, offset: 1 }),
    /Invalid teaching part/,
  );
  assert.throws(() => moveRoadmapItem(p, { kind: "unknown", id: row.id, semester: 3 }), /Unknown/);
  assert.deepEqual(p, original);
});

test("the table follows handbook subject order and exposes every teaching part and touch/keyboard move control", () => {
  const p = starterPlan(),
    html = render(p);
  assert.deepEqual(
    roadmapColumns.map((c) => c.id),
    ["theory", "software", "core", "math", "technical", "elective", "supplement", "skills"],
  );
  assert.ok(html.includes('<table class="study-grid">'));
  assert.ok(html.includes("Grundlagenstudium"));
  assert.equal((html.match(/class="grid-semester"/g) || []).length, 6);
  assert.equal((html.match(/class="grid-module area-/g) || []).length, 22); // 19 modules, three split across two semesters
  assert.equal((html.match(/class="grid-placeholder area-/g) || []).length, 6);
  assert.equal((html.match(/class="grid-move-label"/g) || []).length, 28);
  assert.ok(html.includes('aria-label="Move Höhere Mathematik 2 to semester"'));
  assert.match(html, /<td[^>]*colSpan="5"[^>]*class="grid-cell grid-thesis-cell/);
  assert.ok(html.includes('aria-live="polite"'));
});

test("moving a core module into the thesis semester renders it alongside the thesis without losing columns", () => {
  const p = starterPlan(),
    row = find(p, "M-INFO-107736");
  const html = render(moveRoadmapItem(p, { kind: "module", id: row.id, semester: 6 }));
  assert.ok(html.includes('class="grid-thesis-row"'));
  assert.ok(html.includes('rowSpan="2" class="grid-semester"'));
  assert.equal((html.match(/class="grid-module area-/g) || []).length, 22);
});

test("custom modules get a separate column and remain movable", () => {
  const p = starterPlan();
  p.customModules.push({
    id: "my-module",
    name: "Independent course",
    category: "Custom / unverified",
    lp: 3,
  });
  p.placements.push({ id: "custom-placement", moduleId: "my-module", semester: 2 });
  const html = render(p);
  assert.ok(html.includes("Custom modules"));
  assert.ok(html.includes("Independent course"));
  assert.ok(html.includes('aria-label="Move Independent course to semester"'));
  assert.equal(roadmapArea(p.customModules[0]), "custom");
});
