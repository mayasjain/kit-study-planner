import {
  catalogue,
  recommended,
  requiredIds,
  HANDBOOK_VERSION,
  RULESET_VERSION,
} from "./catalogue.js";

export const starterIds = [...requiredIds, "M-MATH-101305", "M-MATH-101307"];
export const starterPlan = () => ({
  schemaVersion: 1,
  catalogueVersion: HANDBOOK_VERSION,
  rulesetVersion: RULESET_VERSION,
  spo: "2022",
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
    { semester: 6, category: "Wahlbereich Informatik", lp: 9 },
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
export function setRoadmapCompletion(plan, moduleId, completed) {
  if (modulePassed(plan, moduleId) === completed) return plan;
  if (!completed) {
    return {
      ...plan,
      attempts: plan.attempts.filter(
        (a) => !(a.moduleId === moduleId && a.source === "roadmap-completion"),
      ),
    };
  }
  const attempt = {
    id: crypto.randomUUID(),
    moduleId,
    semester: plan.currentSemester,
    status: "passed",
    source: "roadmap-completion",
    createdAt: new Date().toISOString(),
    date: "",
    grade: "",
  };
  return { ...plan, attempts: [...plan.attempts, attempt] };
}
export const placementWorkload = (p, m) =>
  m?.workload?.map((w, index) => ({
    ...w,
    partIndex: index,
    semester: p.semester + (p.partOffsets?.[index] ?? w.offset),
  })) || [{ semester: p.semester, lp: m?.lp || 0 }];
export const semesterPlacements = (plan, n) =>
  plan.placements.flatMap((p) => {
    const m = allModules(plan).find((m2) => m2.id === p.moduleId);
    return placementWorkload(p, m)
      .filter((w) => w.semester === n)
      .map((w) => ({
        ...p,
        plannedLp: w.lp,
        partLabel: w.label,
        partIndex: w.partIndex,
        continuation: n !== p.semester,
        displaySemester: n,
      }));
  });
export const semesterLP = (plan, n) =>
  semesterPlacements(plan, n).reduce((s, p) => s + p.plannedLp, 0) +
  plan.placeholders.filter((p) => p.semester === n).reduce((s, p) => s + p.lp, 0);
