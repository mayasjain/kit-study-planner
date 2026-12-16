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
const courseSlotTemplates = {
  supplement: {
    category: "Ergänzungsfach",
    slots: [
      { semester: 4, lp: 6 },
      { semester: 5, lp: 6 },
      { semester: 6, lp: 9 },
    ],
  },
  elective: {
    category: "Wahlbereich Informatik",
    slots: [
      { semester: 4, lp: 3 },
      { semester: 4, lp: 6 },
      { semester: 5, lp: 6 },
      { semester: 5, lp: 4 },
      { semester: 6, lp: 6 },
    ],
  },
};
export const canSplitCourseReservations = (plan, type) => {
  const modules = allModules(plan);
  if (type === "supplement")
    return !plan.placements.some((p) =>
      modules.find((m) => m.id === p.moduleId)?.category?.startsWith("Ergänzungsfach"),
    );
  if (type === "elective")
    return !plan.placements.some((p) => {
      const module = modules.find((m) => m.id === p.moduleId);
      return module?.category === "Wahlbereich Informatik" && module.id !== "M-INFO-101181";
    });
  return false;
};
export function splitCourseReservations(plan, type) {
  const template = courseSlotTemplates[type];
  if (!template) throw Error("Choose an available course-slot layout.");
  if (!canSplitCourseReservations(plan, type))
    throw Error("Remove selected courses in this area before creating course slots.");
  const categories =
    type === "elective"
      ? ["Wahlbereich Informatik", "Wahlbereich", "Wahlmodul", "Wahlmodule"]
      : [template.category];
  const slots =
    type === "elective" && plan.placements.some((p) => p.moduleId === "M-INFO-101181")
      ? template.slots.filter((slot) => slot.lp !== 3)
      : template.slots;
  return {
    ...plan,
    placeholders: [
      ...plan.placeholders.filter((p) => !categories.includes(p.category)),
      ...slots.map((slot) => ({
        ...slot,
        id: crypto.randomUUID(),
        category: template.category,
        courseSlot: true,
      })),
    ],
  };
}
export const componentPassed = (plan, id, componentId) =>
  plan.attempts.some(
    (x) => x.moduleId === id && x.componentId === componentId && x.status === "passed",
  );
export const completionPartPassed = (plan, id, part) =>
  (part.componentId && componentPassed(plan, id, part.componentId)) ||
  plan.attempts.some(
    (x) =>
      x.moduleId === id &&
      x.partId === (part.completionId || part.componentId) &&
      x.source === "roadmap-completion" &&
      x.status === "passed",
  );
export const modulePassed = (plan, id) => {
  if (
    plan.attempts.some(
      (x) => x.moduleId === id && x.status === "passed" && !x.componentId && !x.partId,
    )
  )
    return true;
  const module = catalogue.find((m) => m.id === id);
  return (
    !!module?.independentCompletionParts &&
    module.workload.every((part) => completionPartPassed(plan, id, part))
  );
};
export const moduleEarnedLp = (plan, module) => {
  if (modulePassed(plan, module.id)) return module.lp;
  if (!module.independentCompletionParts) return 0;
  return module.workload.reduce(
    (total, part) => total + (completionPartPassed(plan, module.id, part) ? part.lp : 0),
    0,
  );
};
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
export function setRoadmapPartCompletion(plan, moduleId, part, completed) {
  const completionId = part.completionId || part.componentId;
  if (completionPartPassed(plan, moduleId, part) === completed) return plan;
  if (!completed) {
    return {
      ...plan,
      attempts: plan.attempts.filter(
        (a) =>
          !(
            a.moduleId === moduleId &&
            a.source === "roadmap-completion" &&
            (a.partId === completionId || (!a.partId && a.componentId === part.componentId))
          ),
      ),
    };
  }
  const attempt = {
    id: crypto.randomUUID(),
    moduleId,
    ...(part.componentId && !part.completionId ? { componentId: part.componentId } : {}),
    partId: completionId,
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
