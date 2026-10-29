import { starterPlan, starterIds } from "./plan.js";
import { recommended, requiredIds, HANDBOOK_VERSION, RULESET_VERSION } from "./catalogue.js";

// Preserve pre-migration backups and never implicitly merge examination histories.
const oldRecords = {
  prog: ["Programmieren", 5],
  gbi: ["Grundbegriffe der Informatik", 6],
  la: ["Lineare Algebra", 14],
  algo: ["Algorithmen I", 6],
  hm: ["Höhere Mathematik", 15],
  swt: ["Softwaretechnik I", 6],
  bs: ["Betriebssysteme", 6],
  tgi: ["Theoretische Grundlagen der Informatik", 6],
  dbs: ["Datenbanksysteme", 4],
  rn: ["Rechnernetze", 4],
  ki: ["Grundlagen der Künstlichen Intelligenz", 5],
  thesis: ["Bachelorarbeit", 15],
};
const equivalent = {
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
export function migratePlan(input) {
  const p = structuredClone(input);
  p.customModules ??= [];
  p.placeholders ??= [];
  p.attempts ??= [];
  if (
    p.catalogueVersion === HANDBOOK_VERSION &&
    p.rulesetVersion === RULESET_VERSION &&
    p.spo === "2026"
  )
    return p;
  p.preHandbookBackup ??= structuredClone(input);
  p.preSpo2026Backup ??= structuredClone(input);
  const used = new Set([...p.placements, ...p.attempts].map((x) => x.moduleId));
  const customIds = new Set(p.customModules.map((m) => m.id));
  const remap = {};
  for (const oldId of used) {
    if (!oldRecords[oldId] || customIds.has(oldId)) continue;
    const dest = equivalent[oldId];
    if (dest && !used.has(dest)) {
      remap[oldId] = dest;
      continue;
    }
    const [name, lp] = oldRecords[oldId];
    p.customModules.push({
      id: oldId,
      name,
      lp,
      category: "Legacy / needs review",
      source: "legacy",
    });
  }
  for (const row of [...p.placements, ...p.attempts])
    row.moduleId = remap[row.moduleId] || row.moduleId;
  const uneditedPrototype =
    !p.attempts.length &&
    !p.customModules.some((m) => m.source !== "legacy") &&
    (() => {
      const original = input.preHandbookBackup || input;
      const originalSemesters = {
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
      };
      return (
        original.placements.length === 12 &&
        original.placements.every((row) => originalSemesters[row.moduleId] === row.semester) &&
        original.placeholders?.length === 3 &&
        original.placeholders.every((row) => row.lp === 6) &&
        p.placements.length === 12 &&
        p.placements.every((row) => {
          const oldId =
            Object.keys(equivalent).find((id) => equivalent[id] === row.moduleId) || row.moduleId;
          return originalSemesters[oldId] === row.semester;
        }) &&
        p.placeholders.length === 3 &&
        p.placeholders.every((row) =>
          original.placeholders.some(
            (old) =>
              old.category === row.category && old.semester === row.semester && old.lp === row.lp,
          ),
        )
      );
    })();
  const previousStarterIds = [...starterIds, "M-MATH-107702"];
  const uneditedPreviousStarter =
    input.catalogueVersion === HANDBOOK_VERSION &&
    !p.attempts.length &&
    !p.customModules.length &&
    p.placements.length === previousStarterIds.length &&
    previousStarterIds.every((id) =>
      p.placements.some((row) => row.moduleId === id && row.semester === recommended[id]),
    ) &&
    p.placeholders.length === 6 &&
    [
      [4, "Stammmodul", 6],
      [4, "Wahlbereich Informatik", 4],
      [5, "Wahlbereich Informatik", 9],
      [5, "Ergänzungsfach", 12],
      [6, "Wahlbereich Informatik", 9],
      [6, "Schlüsselqualifikationen", 4],
    ].every(([semester, category, lp]) =>
      p.placeholders.some(
        (row) => row.semester === semester && row.category === category && row.lp === lp,
      ),
    );
  if (uneditedPrototype || uneditedPreviousStarter) {
    const fresh = starterPlan();
    p.placements = fresh.placements;
    p.placeholders = fresh.placeholders;
    p.customModules = p.customModules.filter((m) => m.source !== "legacy");
  } else {
    const legacy = p.placements.filter((row) =>
      p.customModules.some((m) => m.id === row.moduleId && m.source === "legacy"),
    );
    p.archivedPlacements = [...(p.archivedPlacements || []), ...legacy];
    p.placements = p.placements.filter((row) => !legacy.includes(row));
    if (legacy.length) {
      for (const id of requiredIds)
        if (!p.placements.some((row) => row.moduleId === id)) {
          p.placements.push({ id: crypto.randomUUID(), moduleId: id, semester: recommended[id] });
        }
      if (!p.placements.some((row) => ["M-MATH-107738", "M-MATH-101306"].includes(row.moduleId)))
        p.placements.push({ id: crypto.randomUUID(), moduleId: "M-MATH-107738", semester: 2 });
      if (!p.placements.some((row) => ["M-MATH-107701", "M-MATH-101309"].includes(row.moduleId))) {
        p.placements.push({
          id: crypto.randomUUID(),
          moduleId: "M-MATH-107701",
          semester: legacy.find((row) => row.moduleId === "la")?.semester || 1,
        });
      }
    }
  }
  p.semesters = Math.max(
    p.semesters || 6,
    p.currentSemester || 1,
    ...p.placements.map((row) => row.semester),
  );
  p.spo = "2026";
  p.catalogueVersion = HANDBOOK_VERSION;
  p.rulesetVersion = RULESET_VERSION;
  p.handbookMigration = true;
  return p;
}
