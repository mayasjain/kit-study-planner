import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { buildSync } from "esbuild";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  starterPlan,
  semesterPlacements,
  semesterLP,
  allModules,
  canSplitCourseReservations,
  ensureSupplementaryReservation,
  splitCourseReservations,
  matchesReservationSlot,
  selectionIssue,
  degreeChecks,
} from "../src/domain/index.js";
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
    row = find(p, "M-INFO-101174");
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
    hm = find(p, "M-MATH-101305");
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
    ti = find(p, "M-INFO-101180");
  const moved = moveRoadmapItem(p, { kind: "module", id: ti.id, semester: 6 });
  assert.equal(moved.semesters, 7);
  assert.ok(
    semesterPlacements(moved, 7).some((r) => r.moduleId === ti.moduleId && r.plannedLp === 6),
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
    ["theory", "software", "math", "technical", "elective", "supplement", "skills"],
  );
  assert.ok(html.includes('<table class="study-grid">'));
  assert.ok(html.includes("Grundlagenstudium"));
  assert.equal((html.match(/class="grid-semester"/g) || []).length, 6);
  assert.equal((html.match(/class="grid-module area-/g) || []).length, 22); // 18 modules plus four additional teaching-part cards
  assert.equal((html.match(/class="grid-placeholder area-/g) || []).length, 3);
  assert.equal((html.match(/class="grid-move-label"/g) || []).length, 26);
  assert.equal((html.match(/class="grid-module area-technical/g) || []).length, 1);
  assert.ok(html.includes("Optional course-slot layouts"));
  assert.ok(html.includes("Ergänzungsfach: 6 / 6 / 9 LP"));
  assert.ok(html.includes("Wahlbereich: 3 / 6 / 6 / 4 / 6 LP"));
  for (const part of [
    "Datenbanksysteme",
    "Einführung in Rechnernetze",
    "Digitaltechnik und Entwurfsverfahren",
    "Rechnerorganisation",
  ])
    assert.ok(html.includes(part));
  assert.ok(html.includes('aria-label="Move Höhere Mathematik 2 to semester"'));
  assert.match(html, /<td[^>]*colSpan="4"[^>]*class="grid-cell grid-thesis-cell/);
  assert.ok(html.includes('aria-live="polite"'));
});

test("moving a core module into the thesis semester renders it alongside the thesis without losing columns", () => {
  const p = starterPlan(),
    row = find(p, "M-INFO-101174");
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

test("rendered reservation pickers contain only the selected handbook block", () => {
  const bundle = buildSync({
    entryPoints: ["src/pages/CataloguePage.jsx"],
    bundle: true,
    platform: "node",
    format: "cjs",
    packages: "external",
    write: false,
  });
  const result = { exports: {} };
  new Function("require", "module", "exports", bundle.outputFiles[0].text)(
    require,
    result,
    result.exports,
  );
  const plan = starterPlan();
  plan.placeholders.push({
    id: "stammmodul-picker",
    category: "Stammmodul",
    lp: 6,
    semester: 4,
  });
  function picker(category, categoryFilter = "") {
    const slot = plan.placeholders.find((p) => p.category === category);
    return renderToStaticMarkup(
      React.createElement(result.exports.default, {
        plan,
        modules: allModules(plan),
        placed: plan.placements,
        addTo: slot.semester,
        addPlaceholder: slot.id,
        categoryFilter,
        search: "",
      }),
    );
  }
  const modulesIn = (html) => [...html.matchAll(/id="semester-([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(modulesIn(picker("Ergänzungsfach")), []);
  assert.deepEqual(modulesIn(picker("Ergänzungsfach", "Ergänzungsfach Physik")), [
    "M-PHYS-101339",
    "M-PHYS-101340",
  ]);
  plan.placements.push({ id: "physics", moduleId: "M-PHYS-101339", semester: 4 });
  assert.deepEqual(modulesIn(picker("Ergänzungsfach")), ["M-PHYS-101340"]);
  assert.equal(modulesIn(picker("Wahlbereich Informatik")).length, 30);
  assert.equal(modulesIn(picker("Stammmodul")).length, 11);
});

test("course-slot templates create LP-matched selectable modules without duplicating Proseminar", () => {
  const plan = starterPlan(),
    supplement = splitCourseReservations(plan, "supplement"),
    elective = splitCourseReservations(plan, "elective");
  const slotsFor = (p, category) =>
    p.placeholders.filter((slot) => slot.courseSlot && slot.category === category);

  assert.deepEqual(
    slotsFor(supplement, "Ergänzungsfach").map((slot) => slot.lp),
    [6, 6, 9],
  );
  assert.deepEqual(
    slotsFor(elective, "Wahlbereich Informatik").map((slot) => slot.lp),
    [6, 4, 6],
  );
  assert.deepEqual(
    slotsFor(elective, "Stammmodul").map((slot) => slot.lp),
    [6],
  );
  assert.equal(
    slotsFor(elective, "Stammmodul").reduce((sum, slot) => sum + slot.lp, 0) +
      slotsFor(elective, "Wahlbereich Informatik").reduce((sum, slot) => sum + slot.lp, 0) +
      3,
    25,
  );
  assert.ok(
    plan.placeholders.some((slot) => slot.category === "Wahlbereich Informatik" && slot.lp === 28),
  );

  const sixLpSlot = slotsFor(elective, "Wahlbereich Informatik")[0];
  const sixLpModule = allModules(plan).find(
    (module) => module.category === "Wahlbereich Informatik" && module.lp === 6,
  );
  assert.equal(matchesReservationSlot(sixLpModule, sixLpSlot), true);
  assert.equal(matchesReservationSlot({ ...sixLpModule, lp: 9 }, sixLpSlot), false);
  assert.equal(canSplitCourseReservations(plan, "supplement"), true);
  assert.equal(
    canSplitCourseReservations(
      { ...plan, placements: [...plan.placements, { moduleId: "M-PHYS-101339" }] },
      "supplement",
    ),
    false,
  );

  const withoutProseminar = {
    ...plan,
    placements: plan.placements.filter((placement) => placement.moduleId !== "M-INFO-101181"),
  };
  const allElectiveSlots = slotsFor(
    splitCourseReservations(withoutProseminar, "elective"),
    "Wahlbereich Informatik",
  );
  assert.deepEqual(
    allElectiveSlots.map((slot) => slot.lp),
    [3, 6, 4, 6],
  );
  assert.ok(
    allElectiveSlots.some((slot) =>
      matchesReservationSlot(
        allModules(withoutProseminar).find((module) => module.id === "M-INFO-101181"),
        slot,
      ),
    ),
  );
});

test("the BWL 6/6/9 layout accounts for selected courses and accepts Financial Data Science", () => {
  const plan = starterPlan();
  for (const [index, moduleId] of ["M-WIWI-105769", "M-WIWI-105768"].entries())
    plan.placements.push({ id: `bwl-${index}`, moduleId, semester: 4 });

  assert.equal(canSplitCourseReservations(plan, "supplement"), true);
  const arranged = splitCourseReservations(plan, "supplement"),
    slot = arranged.placeholders.find(
      (placeholder) => placeholder.courseSlot && placeholder.category === "Ergänzungsfach",
    ),
    financialDataScience = allModules(plan).find((module) => module.id === "M-WIWI-105610");

  assert.equal(slot.lp, 9);
  assert.equal(matchesReservationSlot(financialDataScience, slot), true);
  assert.equal(selectionIssue(plan, financialDataScience.id), "");
  plan.placements.push({
    id: "bwl-financial-data-science",
    moduleId: financialDataScience.id,
    semester: slot.semester,
  });
  assert.equal(
    degreeChecks(plan).find((check) => check.label === "Supplementary subject").ok,
    true,
  );
});

test("a generic Ergänzungsfach reservation preserves room up to 21 LP", () => {
  const plan = starterPlan();
  plan.placements.push(
    { id: "bwl-financial-data-science", moduleId: "M-WIWI-105610", semester: 5 },
    { id: "bwl-management-marketing", moduleId: "M-WIWI-105768", semester: 5 },
  );
  const placeholder = plan.placeholders.find((slot) => slot.category === "Ergänzungsfach");
  placeholder.lp = 3;

  const updated = ensureSupplementaryReservation(plan, 5, placeholder.id);
  assert.equal(updated.placeholders.find((slot) => slot.id === placeholder.id).lp, 6);
  assert.equal(placeholder.lp, 3);

  const withoutPlaceholder = {
    ...plan,
    placeholders: plan.placeholders.filter((slot) => slot.category !== "Ergänzungsfach"),
  };
  const restored = ensureSupplementaryReservation(withoutPlaceholder, 5);
  assert.equal(restored.placeholders.find((slot) => slot.category === "Ergänzungsfach").lp, 6);
  assert.ok(render(withoutPlaceholder).includes('class="panel grid-slot-templates" open="">'));
});

test("completion colors every teaching part, supports undo and preserves exam history", async () => {
  const { setRoadmapCompletion, modulePassed } = await import("../src/domain/plan.js");
  const p = starterPlan(),
    id = "M-MATH-101305";
  p.attempts.push({
    id: "component",
    moduleId: id,
    componentId: "T-MATH-102232",
    status: "passed",
  });
  const completed = setRoadmapCompletion(p, id, true);
  assert.equal((render(completed).match(/grid-module area-math is-passed/g) || []).length, 2);
  assert.equal(modulePassed(completed, id), true);
  assert.equal(setRoadmapCompletion(completed, id, true).attempts.length, 2);
  assert.deepEqual(setRoadmapCompletion(completed, id, false).attempts, p.attempts);
  completed.attempts.push({ id: "manual", moduleId: id, status: "passed", grade: "1.3" });
  assert.ok(modulePassed(setRoadmapCompletion(completed, id, false), id));
});

test("Praktische Mathematik parts can be completed and credited independently", async () => {
  const { completionPartPassed, moduleEarnedLp, modulePassed, setRoadmapPartCompletion } =
    await import("../src/domain/plan.js");
  const p = starterPlan(),
    id = "M-MATH-101308",
    module = allModules(p).find((m) => m.id === id),
    [probability, numerical] = module.workload;

  const probabilityDone = setRoadmapPartCompletion(p, id, probability, true);
  assert.equal(completionPartPassed(probabilityDone, id, probability), true);
  assert.equal(completionPartPassed(probabilityDone, id, numerical), false);
  assert.equal(modulePassed(probabilityDone, id), false);
  assert.equal(moduleEarnedLp(probabilityDone, module), 4.5);

  const bothDone = setRoadmapPartCompletion(probabilityDone, id, numerical, true);
  assert.equal(modulePassed(bothDone, id), true);
  assert.equal(moduleEarnedLp(bothDone, module), 9);
  assert.equal(modulePassed(setRoadmapPartCompletion(bothDone, id, probability, false), id), false);
  const cards = [
    ...render(probabilityDone).matchAll(
      /<article class="grid-module area-math[^>]*>[\s\S]*?<\/article>/g,
    ),
  ].map(([markup]) => markup);
  assert.ok(
    cards.find((markup) => markup.includes("Wahrscheinlichkeitstheorie"))?.includes("is-passed"),
  );
  assert.ok(
    !cards.find((markup) => markup.includes("Numerische Mathematik"))?.includes("is-passed"),
  );
});

test("mathematics split cards each show only their own completion control", () => {
  const cards = [
    ...render(starterPlan()).matchAll(
      /<article class="grid-module area-math[^>]*>[\s\S]*?<\/article>/g,
    ),
  ]
    .map(([markup]) => markup)
    .filter((markup) =>
      /Completed: (Wahrscheinlichkeitstheorie und Statistik|Numerische Mathematik)/.test(markup),
    );
  assert.equal(cards.length, 2);
  assert.ok(cards[0].includes('aria-label="Completed: Wahrscheinlichkeitstheorie und Statistik"'));
  assert.ok(!cards[0].includes('aria-label="Completed: Numerische Mathematik"'));
  assert.ok(cards[1].includes('aria-label="Completed: Numerische Mathematik"'));
  assert.ok(!cards[1].includes('aria-label="Completed: Wahrscheinlichkeitstheorie und Statistik"'));
  assert.ok(
    cards[0].includes('aria-label="Move Wahrscheinlichkeitstheorie und Statistik to semester"'),
  );
  assert.ok(cards[1].includes('aria-label="Move Numerische Mathematik to semester"'));
  assert.ok(cards.every((card) => card.includes(">Completed</label>")));
});

test("communication and technical-informatics courses complete independently", async () => {
  const { completionPartPassed, moduleEarnedLp, modulePassed, setRoadmapPartCompletion } =
    await import("../src/domain/plan.js");
  const p = starterPlan();
  for (const [id, expectedLp] of [
    ["M-INFO-101178", 4],
    ["M-INFO-101180", 6],
  ]) {
    const module = allModules(p).find((m) => m.id === id);
    const [first, second] = module.workload;
    const firstDone = setRoadmapPartCompletion(p, id, first, true);
    assert.equal(completionPartPassed(firstDone, id, first), true);
    assert.equal(completionPartPassed(firstDone, id, second), false);
    assert.equal(modulePassed(firstDone, id), false);
    assert.equal(moduleEarnedLp(firstDone, module), expectedLp);

    const bothDone = setRoadmapPartCompletion(firstDone, id, second, true);
    assert.equal(modulePassed(bothDone, id), true);
    assert.equal(moduleEarnedLp(bothDone, module), module.lp);
  }
});

test("LA I and II complete and earn LP independently, honoring their exercise certificates", async () => {
  const { completionPartPassed, moduleEarnedLp, modulePassed } =
    await import("../src/domain/plan.js");
  const plan = starterPlan();

  for (const [id, firstExam, secondExam, firstCertificate, secondCertificate, expectedLp] of [
    ["M-MATH-101307", "T-MATH-103215", "T-MATH-102241", "T-MATH-102238", "T-MATH-102240", 14],
    ["M-MATH-101309", "T-MATH-106338", "T-MATH-106339", "T-MATH-102249", "T-MATH-102259", 18],
  ]) {
    const module = allModules(plan).find((entry) => entry.id === id);
    if (!find(plan, id)) plan.placements.push({ id: `${id}-placement`, moduleId: id, semester: 1 });
    const [first, second] = module.workload;
    let progress = {
      ...plan,
      attempts: [{ id: `${id}-la1`, moduleId: id, componentId: firstExam, status: "passed" }],
    };

    assert.equal(completionPartPassed(progress, id, first), false);
    progress.attempts.push({
      id: `${id}-certificate1`,
      moduleId: id,
      componentId: firstCertificate,
      status: "passed",
    });
    assert.equal(completionPartPassed(progress, id, first), true);
    assert.equal(completionPartPassed(progress, id, second), false);
    assert.equal(moduleEarnedLp(progress, module), first.lp);
    const firstCard = [
      ...render(progress).matchAll(
        /<article class="grid-module area-math[^>]*>[\s\S]*?<\/article>/g,
      ),
    ]
      .map(([markup]) => markup)
      .find((markup) => markup.includes(`aria-label="Completed: ${first.label}"`));
    assert.ok(firstCard?.includes("is-passed"));
    assert.ok(firstCard?.includes(">Completed</label>"));

    progress.attempts.push({
      id: `${id}-la2`,
      moduleId: id,
      componentId: secondExam,
      status: "passed",
    });
    if (second.requiredComponentIds) {
      assert.equal(completionPartPassed(progress, id, second), false);
      progress.attempts.push({
        id: `${id}-certificate2`,
        moduleId: id,
        componentId: secondCertificate,
        status: "passed",
      });
    }
    assert.equal(completionPartPassed(progress, id, second), true);
    assert.equal(modulePassed(progress, id), true);
    assert.equal(moduleEarnedLp(progress, module), expectedLp);
  }
});

test("the combined Technische Informatik card keeps DT and RO accessible without duplicate visible labels", () => {
  const card = render(starterPlan()).match(
    /<article class="grid-module area-technical[^>]*>[\s\S]*?<\/article>/,
  )?.[0];
  assert.ok(card);
  assert.equal((card.match(/>Completed<\/label>/g) || []).length, 2);
  assert.ok(card.includes(">Move TI</span>"));
  assert.ok(card.includes(">Move Rechnerorganisation</span>"));
  assert.ok(card.includes('aria-label="Completed: Digitaltechnik und Entwurfsverfahren"'));
  assert.ok(card.includes('aria-label="Completed: Rechnerorganisation"'));
  assert.ok(!card.includes(">Digitaltechnik und Entwurfsverfahren</label>"));
  assert.ok(!card.includes(">Rechnerorganisation</label>"));
});

test("split Technische Informatik credits are shown and counted in their assigned semesters", () => {
  const plan = starterPlan(),
    row = find(plan, "M-INFO-101180");
  plan.placements = [row];
  plan.placeholders = [];
  let moved = moveRoadmapItem(plan, {
    kind: "module",
    id: row.id,
    partIndex: 0,
    semester: 5,
  });
  moved = moveRoadmapItem(moved, {
    kind: "module",
    id: row.id,
    partIndex: 1,
    semester: 6,
  });

  assert.equal(semesterLP(moved, 5), 6);
  assert.equal(semesterLP(moved, 6), 6);
  assert.equal(semesterLP(moved, 5) + semesterLP(moved, 6), 12);
  const card = render(moved).match(
    /<article class="grid-module area-technical[^>]*>[\s\S]*?<\/article>/,
  )?.[0];
  assert.ok(card?.includes("6 LP<small> / 12 total</small>"));
});

test("Schlüsselqualifikationen allows manual partial LP progress up to its 4-LP value", async () => {
  const { moduleEarnedLp, modulePassed, setModuleCompletedLp } =
    await import("../src/domain/plan.js");
  const plan = starterPlan(),
    id = "M-INFO-101723",
    module = allModules(plan).find((entry) => entry.id === id);
  plan.placements.push({ id: "skills-placement", moduleId: id, semester: 6 });

  const partial = setModuleCompletedLp(plan, id, 1.5);
  assert.equal(moduleEarnedLp(partial, module), 1.5);
  assert.equal(modulePassed(partial, id), false);
  assert.equal(moduleEarnedLp(plan, module), 0);
  assert.throws(() => setModuleCompletedLp(partial, id, 4.5), /between 0 and 4/);
  assert.throws(() => setModuleCompletedLp(partial, id, 1.25), /0.5 LP increments/);

  const complete = setModuleCompletedLp(partial, id, 4);
  assert.equal(moduleEarnedLp(complete, module), 4);
  assert.equal(modulePassed(complete, id), true);
  assert.ok(render(complete).includes('aria-label="Completed ECTS for Schlüsselqualifikationen"'));
});

test("Praktische Mathematik teaching parts can be moved to separate semesters", () => {
  const plan = starterPlan(),
    row = find(plan, "M-MATH-101308");
  assert.equal(allModules(plan).find((m) => m.id === row.moduleId).independentTeachingParts, true);

  const moved = moveRoadmapItem(plan, {
    kind: "module",
    id: row.id,
    partIndex: 0,
    semester: 2,
  });
  const semesters = [1, 2, 3, 4, 5, 6]
    .flatMap((n) => semesterPlacements(moved, n))
    .filter((part) => part.moduleId === row.moduleId)
    .sort((a, b) => a.partIndex - b.partIndex)
    .map((part) => part.displaySemester);
  assert.deepEqual(semesters, [2, 4]);
});

test("DT and RO can share either teaching semester and still have one module and exam", () => {
  const plan = starterPlan(),
    row = find(plan, "M-INFO-101180");
  const module = allModules(plan).find((m) => m.id === row.moduleId);
  assert.equal(module.components.length, 1);
  plan.attempts.push({ id: "exam", moduleId: module.id, status: "passed" });
  for (const [partIndex, semester, previous] of [
    [0, 3, 2],
    [1, 2, 3],
  ]) {
    const move = { kind: "module", id: row.id, partIndex };
    const together = moveRoadmapItem(plan, { ...move, semester });
    const rows = semesterPlacements(together, semester).filter((r) => r.moduleId === module.id);
    assert.deepEqual(
      rows.map((r) => r.partIndex),
      [0, 1],
    );
    assert.equal(
      rows.reduce((sum, r) => sum + r.plannedLp, 0),
      12,
    );
    assert.equal(together.placements.filter((r) => r.moduleId === module.id).length, 1);
    assert.equal(lp(together), lp(plan));
    assert.deepEqual(together.attempts, plan.attempts);
    assert.deepEqual(moveRoadmapItem(together, { ...move, semester: previous }), plan);
  }
});
