import {
  catalogue,
  recommended,
  requiredIds,
  HANDBOOK_VERSION,
  RULESET_VERSION,
} from "./catalogue.js";

export const starterIds = [...requiredIds, "M-MATH-107738", "M-MATH-107701"];
export const starterPlan = () => ({
  schemaVersion: 1,
  catalogueVersion: HANDBOOK_VERSION,
  rulesetVersion: RULESET_VERSION,
  spo: "2026",
  startYear: 2026,
  startTerm: "WS",
  currentSemester: 1,
  semesters: 6,
  placements: starterIds.map((moduleId) => ({
    id: crypto.randomUUID(),
    moduleId,
    semester: recommended[moduleId],
  })),
  placeholders: [
    { semester: 4, category: "Stammmodul", lp: 6 },
    { semester: 4, category: "Wahlbereich Informatik", lp: 4 },
    { semester: 5, category: "Wahlbereich Informatik", lp: 9 },
    { semester: 5, category: "Ergänzungsfach", lp: 12 },
    { semester: 6, category: "Wahlbereich Informatik", lp: 14 },
    { semester: 6, category: "Schlüsselqualifikationen", lp: 4 },
  ].map((p) => ({ ...p, id: crypto.randomUUID() })),
  attempts: [],
  examDates: {},
  customModules: [],
});
export const semesterName = (plan, n) => {
  const offset = n - 1;
  const isWinter = plan.startTerm === "WS" ? offset % 2 === 0 : offset % 2 === 1;
  const year = plan.startYear + Math.floor((offset + (plan.startTerm === "SS" ? 1 : 0)) / 2);
  return isWinter ? `WS ${year}/${String((year + 1) % 100).padStart(2, "0")}` : `SS ${year}`;
};
export const allModules = (plan) => [...catalogue, ...(plan.customModules || [])];
export const modulePassed = (plan, id) =>
  plan.attempts.some((x) => x.moduleId === id && x.status === "passed" && !x.componentId);
export const placementWorkload = (p, m) =>
  m?.workload?.map((w) => ({ ...w, semester: p.semester + w.offset })) || [
    { semester: p.semester, lp: m?.lp || 0 },
  ];
export const semesterPlacements = (plan, n) =>
  plan.placements.flatMap((p) => {
    const m = allModules(plan).find((m2) => m2.id === p.moduleId);
    return placementWorkload(p, m)
      .filter((w) => w.semester === n)
      .map((w) => ({
        ...p,
        plannedLp: w.lp,
        partLabel: w.label,
        continuation: n !== p.semester,
        displaySemester: n,
      }));
  });
export const semesterLP = (plan, n) =>
  semesterPlacements(plan, n).reduce((s, p) => s + p.plannedLp, 0) +
  plan.placeholders.filter((p) => p.semester === n).reduce((s, p) => s + p.lp, 0);
