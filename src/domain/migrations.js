import { starterPlan } from "./plan.js";
import { catalogue, HANDBOOK_VERSION, RULESET_VERSION } from "./catalogue.js";

// Preserve pre-migration backups and never implicitly merge examination histories.
const oldRecords = {
  "M-INFO-107200": ["Advanced Data Structures", 5.0],
  "M-INFO-105338": ["Authentisierung und Verschlüsselung", 4.0],
  "M-INFO-107885": ["Bachelorarbeit", 15.0],
  "M-INFO-107707": ["Berechenbarkeit und Komplexität", 5.0],
  "M-INFO-107705": ["Betriebssysteme", 5.0],
  "M-INFO-104921": ["Datenbanksysteme", 5.0],
  "M-INFO-103455": ["Einführung in Rechnernetze", 5.0],
  "M-INFO-106626": ["Engineering Self-Adaptive Systems", 3.0],
  "M-INFO-107713": ["Ethik in der Informatik", 2.0],
  "M-INFO-107706": ["Grundlagen der theoretischen Informatik", 6.0],
  "M-INFO-107448": ["Hardware-efficient Artificial Intelligence", 3.0],
  "M-MATH-107738": ["Höhere Mathematik", 15.0],
  "M-INFO-100786": ["IT-Sicherheitsmanagement für vernetzte Systeme", 5.0],
  "M-MATH-107701": ["Lineare Algebra 1 für die Fachrichtung Informatik", 9.0],
  "M-MATH-107702": ["Lineare Algebra 2 für die Fachrichtung Informatik", 5.0],
  "M-INFO-106102": ["Logical Foundations of Cyber-Physical Systems", 6.0],
  "M-MATH-107704": ["Praktische Mathematik", 10.0],
  "M-INFO-107796": ["Praxis der Software-Entwicklung", 9.0],
  "M-INFO-107736": ["Programmieren 1", 5.0],
  "M-INFO-107795": ["Programmieren 2", 5.0],
  "M-INFO-107212": ["Software Product Line Engineering", 3.0],
  "M-INFO-107737": ["Softwaretechnik 1", 5.0],
  "M-INFO-107797": ["Technische Informatik", 11.0],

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
  prog: "M-INFO-101174",
  gbi: "M-INFO-101170",
  algo: "M-INFO-100030",
  hm: "M-MATH-101305",
  swt: "M-INFO-101175",
  bs: "M-INFO-101177",
  tgi: "M-INFO-101172",
  ki: "M-INFO-106014",
  thesis: "M-INFO-106111",
};

const previousStarts = {
  "M-INFO-107706": 1,
  "M-INFO-100030": 2,
  "M-INFO-107707": 3,
  "M-INFO-107736": 1,
  "M-INFO-107737": 2,
  "M-INFO-107795": 2,
  "M-INFO-107796": 3,
  "M-INFO-107797": 1,
  "M-INFO-107705": 3,
  "M-INFO-104921": 4,
  "M-INFO-103455": 4,
  "M-INFO-106014": 5,
  "M-INFO-106015": 4,
  "M-MATH-107704": 3,
  "M-INFO-107713": 1,
  "M-INFO-107885": 6,
  "M-INFO-101181": 3,
  "M-MATH-107738": 2,
  "M-MATH-107701": 1,
};
function updateDefaultReservations(plan) {
  const placeholders = plan.placeholders;
  if (placeholders.some((placeholder) => placeholder.courseSlot)) return placeholders;

  const selectedIds = new Set(plan.placements.map((placement) => placement.moduleId));
  const selectedLp = (matches) =>
    catalogue
      .filter((module) => selectedIds.has(module.id) && matches(module))
      .reduce((total, module) => total + module.lp, 0);
  const selectedCoreLp = selectedLp(
    (module) => module.category === "Wahlbereich Informatik" && module.core,
  );
  const selectedElectiveLp = selectedLp(
    (module) => module.category === "Wahlbereich Informatik" && module.elective && !module.core,
  );
  const selectedSupplementLp = selectedLp((module) => module.category.startsWith("Ergänzungsfach"));
  const reservedLp = (category) =>
    placeholders
      .filter((placeholder) => placeholder.category === category)
      .reduce((total, placeholder) => total + placeholder.lp, 0);
  if (
    reservedLp("Stammmodul") +
      reservedLp("Wahlbereich Informatik") +
      selectedCoreLp +
      selectedElectiveLp !==
      28 ||
    reservedLp("Ergänzungsfach") + selectedSupplementLp !== 12
  )
    return placeholders;

  const electiveSlots = placeholders.filter(
    (placeholder) =>
      placeholder.category === "Stammmodul" || placeholder.category === "Wahlbereich Informatik",
  );
  const electiveSemesters = electiveSlots
    .map((placeholder) => placeholder.semester)
    .sort((a, b) => a - b);
  const electiveSemester = electiveSemesters.length
    ? electiveSemesters[Math.floor(electiveSemesters.length / 2)]
    : 5;
  const supplementSlots = placeholders.filter(
    (placeholder) => placeholder.category === "Ergänzungsfach",
  );
  const supplementSemester =
    supplementSlots.length && supplementSlots.some((slot) => slot.semester !== electiveSemester)
      ? Math.max(...supplementSlots.map((slot) => slot.semester))
      : 6;
  const reservation = (category, remainingLp, semester) => {
    if (!remainingLp) return [];
    const old = placeholders.filter((placeholder) => placeholder.category === category);
    return [
      {
        id: old[0]?.id || crypto.randomUUID(),
        category,
        lp: remainingLp,
        semester,
      },
    ];
  };
  return [
    ...placeholders.filter(
      (placeholder) =>
        !["Stammmodul", "Wahlbereich Informatik", "Ergänzungsfach"].includes(placeholder.category),
    ),
    ...reservation(
      "Wahlbereich Informatik",
      28 - selectedCoreLp - selectedElectiveLp,
      electiveSemester,
    ),
    ...reservation("Ergänzungsfach", 21 - selectedSupplementLp, supplementSemester),
  ];
}

export function migratePlan(input) {
  const p = structuredClone(input);
  if (
    p.catalogueVersion === HANDBOOK_VERSION &&
    p.rulesetVersion === RULESET_VERSION &&
    p.spo === "2022"
  )
    return p;
  p.preSpo2022Backup = structuredClone(input);
  p.customModules ??= [];
  p.placeholders ??= [];
  p.attempts ??= [];
  const fresh = starterPlan();
  const priorSlots = [
    [4, "Stammmodul", 6],
    [4, "Wahlbereich Informatik", 4],
    [5, "Wahlbereich Informatik", 9],
    [5, "Ergänzungsfach", 12],
    [6, "Wahlbereich Informatik", 14],
    [6, "Schlüsselqualifikationen", 4],
  ];
  const matchesStarter =
    Object.entries(previousStarts).every(([id, n]) =>
      p.placements.some((row) => row.moduleId === id && row.semester === n),
    ) &&
    p.placements.length === Object.keys(previousStarts).length &&
    priorSlots.length === p.placeholders.length &&
    priorSlots.every(([n, c, lp]) =>
      p.placeholders.some((row) => row.semester === n && row.category === c && row.lp === lp),
    );
  if (
    matchesStarter &&
    !p.attempts.length &&
    !p.customModules.length &&
    !Object.keys(p.examDates || {}).length
  ) {
    p.placements = fresh.placements;
    p.placeholders = fresh.placeholders;
  } else {
    const known = new Set(catalogue.map((m) => m.id));
    const used = new Set([...p.placements, ...p.attempts].map((row) => row.moduleId));
    for (const id of used) {
      if (known.has(id) || p.customModules.some((m) => m.id === id)) continue;
      const dest = equivalent[id];
      if (dest && !used.has(dest)) {
        for (const row of [...p.placements, ...p.attempts])
          if (row.moduleId === id) row.moduleId = dest;
      } else {
        const [name, lp] = oldRecords[id] || [id, 0];
        p.customModules.push({ id, name, lp, category: "Legacy / needs review", source: "legacy" });
      }
    }
    const legacy = new Set(p.customModules.filter((m) => m.source === "legacy").map((m) => m.id));
    p.archivedPlacements = [
      ...(p.archivedPlacements || []),
      ...p.placements.filter((row) => legacy.has(row.moduleId)),
    ];
    p.placements = p.placements.filter((row) => !legacy.has(row.moduleId));
  }
  p.placeholders = updateDefaultReservations(p);
  return {
    ...p,
    spo: "2022",
    catalogueVersion: HANDBOOK_VERSION,
    rulesetVersion: RULESET_VERSION,
    handbookMigration: true,
  };
}
