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
    { semester: 5, category: "Wahlbereich Informatik", lp: 28 },
    { semester: 6, category: "Ergänzungsfach", lp: 21 },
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
export function setModuleCompletedLp(plan, moduleId, completedLp) {
  const module = catalogue.find((m) => m.id === moduleId);
  if (moduleId !== skillsModuleId || !module)
    throw Error("Manual LP progress is only supported for Schlüsselqualifikationen.");
  if (
    !Number.isFinite(completedLp) ||
    completedLp < 0 ||
    completedLp > module.lp ||
    !Number.isInteger(completedLp * 2)
  )
    throw Error(`Choose a completed LP amount between 0 and ${module.lp} in 0.5 LP increments.`);
  if (!plan.placements.some((placement) => placement.moduleId === moduleId))
    throw Error("Add Schlüsselqualifikationen to the study plan before recording completed LP.");
  return {
    ...plan,
    placements: plan.placements.map((placement) =>
      placement.moduleId === moduleId ? { ...placement, completedLp } : placement,
    ),
  };
}
export const allModules = (plan) => [...catalogue, ...(plan.customModules || [])];
export const SUPPLEMENTARY_LP_LIMIT = 21;
export function ensureSupplementaryReservation(plan, semester, placeholderId) {
  const target = plan.placeholders.find((placeholder) => placeholder.id === placeholderId);
  if (target?.category === "Ergänzungsfach" && target.courseSlot) return plan;
  const modules = allModules(plan);
  const selectedLp = plan.placements.reduce((total, placement) => {
    const module = modules.find((entry) => entry.id === placement.moduleId);
    return total + (module?.category.startsWith("Ergänzungsfach") ? module.lp : 0);
  }, 0);
  const otherReservedLp = plan.placeholders
    .filter(
      (placeholder) => placeholder.category === "Ergänzungsfach" && placeholder.id !== target?.id,
    )
    .reduce((total, placeholder) => total + placeholder.lp, 0);
  const remainingLp = Math.max(0, SUPPLEMENTARY_LP_LIMIT - selectedLp - otherReservedLp);
  if (target?.category === "Ergänzungsfach") {
    return remainingLp
      ? {
          ...plan,
          placeholders: plan.placeholders.map((placeholder) =>
            placeholder.id === target.id ? { ...placeholder, lp: remainingLp } : placeholder,
          ),
        }
      : {
          ...plan,
          placeholders: plan.placeholders.filter((placeholder) => placeholder.id !== target.id),
        };
  }
  if (remainingLp === 0 || plan.placeholders.some((p) => p.category === "Ergänzungsfach"))
    return plan;
  return {
    ...plan,
    placeholders: [
      ...plan.placeholders,
      { id: crypto.randomUUID(), category: "Ergänzungsfach", lp: remainingLp, semester },
    ],
  };
}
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
    slots: [
      { semester: 4, category: "Wahlbereich Informatik", lp: 3 },
      { semester: 4, category: "Stammmodul", lp: 6 },
      { semester: 5, category: "Wahlbereich Informatik", lp: 6 },
      { semester: 5, category: "Wahlbereich Informatik", lp: 4 },
      { semester: 6, category: "Wahlbereich Informatik", lp: 6 },
    ],
  },
};
function remainingCourseSlots(plan, type) {
  const template = courseSlotTemplates[type];
  if (!template) return null;
  const slots = template.slots.map((slot) => ({
    ...slot,
    category: slot.category || template.category,
  }));
  const modules = allModules(plan);
  const selected = plan.placements
    .map((placement) => modules.find((module) => module.id === placement.moduleId))
    .filter(
      (module) =>
        module?.source === "handbook" &&
        (type === "supplement"
          ? module.category.startsWith("Ergänzungsfach")
          : module.category === "Wahlbereich Informatik"),
    );
  for (const module of selected) {
    const slotIndex = slots.findIndex(
      (slot) =>
        slot.lp === module.lp &&
        (type === "supplement"
          ? slot.category === "Ergänzungsfach"
          : module.id === "M-INFO-101181"
            ? slot.lp === 3 && slot.category === "Wahlbereich Informatik"
            : module.core
              ? slot.category === "Stammmodul"
              : slot.category === "Wahlbereich Informatik"),
    );
    if (slotIndex < 0) return null;
    slots.splice(slotIndex, 1);
  }
  return slots;
}
export const canSplitCourseReservations = (plan, type) => {
  const slots = remainingCourseSlots(plan, type);
  return (
    slots !== null &&
    (slots.length > 0 ||
      plan.placeholders.some((placeholder) =>
        type === "supplement"
          ? placeholder.category === "Ergänzungsfach"
          : [
              "Stammmodul",
              "Wahlbereich Informatik",
              "Wahlbereich",
              "Wahlmodul",
              "Wahlmodule",
            ].includes(placeholder.category),
      ))
  );
};
export function splitCourseReservations(plan, type) {
  const template = courseSlotTemplates[type];
  if (!template) throw Error("Choose an available course-slot layout.");
  const slots = remainingCourseSlots(plan, type);
  if (slots === null) throw Error("Some selected courses do not match this course-slot layout.");
  const categories =
    type === "elective"
      ? ["Stammmodul", "Wahlbereich Informatik", "Wahlbereich", "Wahlmodul", "Wahlmodule"]
      : [template.category];
  return {
    ...plan,
    placeholders: [
      ...plan.placeholders.filter((p) => !categories.includes(p.category)),
      ...slots.map((slot) => ({
        ...slot,
        id: crypto.randomUUID(),
        courseSlot: true,
      })),
    ],
  };
}
const skillsModuleId = "M-INFO-101723";
const reportedModuleLp = (plan, id) =>
  Math.max(
    0,
    ...plan.placements
      .filter((placement) => placement.moduleId === id)
      .map((p) => p.completedLp || 0),
  );
const passedComponentLp = (plan, module) =>
  Math.min(
    module.lp,
    module.components
      .filter((component) => componentPassed(plan, module.id, component.id))
      .reduce((total, component) => total + component.lp, 0),
  );
export const componentPassed = (plan, id, componentId) =>
  plan.attempts.some(
    (x) => x.moduleId === id && x.componentId === componentId && x.status === "passed",
  );
export const completionPartPassed = (plan, id, part) =>
  plan.attempts.some(
    (x) =>
      x.moduleId === id &&
      x.partId === (part.completionId || part.componentId) &&
      x.source === "roadmap-completion" &&
      x.status === "passed",
  ) ||
  (!!part.componentId &&
    componentPassed(plan, id, part.componentId) &&
    (part.requiredComponentIds || []).every((componentId) =>
      componentPassed(plan, id, componentId),
    ) &&
    (part.requiredAnyComponentIds || []).every((componentIds) =>
      componentIds.some((componentId) => componentPassed(plan, id, componentId)),
    ));
export const modulePassed = (plan, id) => {
  if (
    plan.attempts.some(
      (x) => x.moduleId === id && x.status === "passed" && !x.componentId && !x.partId,
    )
  )
    return true;
  const module = catalogue.find((m) => m.id === id);
  if (
    module?.id === skillsModuleId &&
    Math.max(reportedModuleLp(plan, id), passedComponentLp(plan, module)) >= module.lp
  )
    return true;
  return (
    !!module?.independentCompletionParts &&
    module.workload.every((part) => completionPartPassed(plan, id, part))
  );
};
export const moduleEarnedLp = (plan, module) => {
  if (module.id === skillsModuleId) {
    if (modulePassed(plan, module.id)) return module.lp;
    return Math.max(reportedModuleLp(plan, module.id), passedComponentLp(plan, module));
  }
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
