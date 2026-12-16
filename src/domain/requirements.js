import { catalogue, requiredIds } from "./catalogue.js";
import { moduleEarnedLp, modulePassed } from "./plan.js";

const mathRoutes = [
  ["M-MATH-101305", "M-MATH-101306"],
  ["M-MATH-101307", "M-MATH-101309"],
];
const sum = (modules) => modules.reduce((total, m) => total + m.lp, 0);
const selectedModules = (plan) => {
  const ids = new Set(plan.placements.map((p) => p.moduleId));
  return catalogue.filter((m) => ids.has(m.id));
};
const supplemental = (m) => m.category.startsWith("Ergänzungsfach");
const inBlock = (m, prefix) => m.groups.some((g) => g.startsWith(prefix));
const electiveMax = (math) => Math.min(31, 69 - math);

export function matchesReservation(m, category) {
  if (m.source !== "handbook") return false;
  if (category === "Stammmodul") return m.core;
  if (["Wahlbereich Informatik", "Wahlbereich", "Wahlmodul", "Wahlmodule"].includes(category))
    return m.elective;
  if (category === "Ergänzungsfach") return supplemental(m);
  if (category === "Schlüsselqualifikationen") return m.id === "M-INFO-101723";
  return m.category === category;
}

export function matchesReservationSlot(m, slot) {
  if (!m || !slot) return false;
  const canChooseProseminar =
    slot.courseSlot && slot.category === "Wahlbereich Informatik" && m.id === "M-INFO-101181";
  return (
    (canChooseProseminar || matchesReservation(m, slot.category)) &&
    (!slot.courseSlot || m.lp === slot.lp)
  );
}

export function selectionIssue(plan, id) {
  if (plan.placements.some((p) => p.moduleId === id)) return "This module is already in your plan.";
  const m = catalogue.find((m) => m.id === id);
  if (!m) return "";
  const selected = selectedModules(plan);
  if (
    mathRoutes.some(
      (route) => route.includes(id) && selected.some((other) => route.includes(other.id)),
    )
  )
    return "Choose one module from each mathematics alternative.";
  const subject = selected.filter(supplemental);
  const electives = selected.filter((other) => other.category === "Wahlbereich Informatik");
  const math = sum(selected.filter((other) => other.category === "Mathematik"));
  if (supplemental(m)) {
    if (subject.some((other) => other.category !== m.category))
      return "Choose modules from one Ergänzungsfach.";
    if (sum(subject) >= 21) return "The supplementary subject has reached 21 LP.";
    if (!supplementBlockFits([...subject, m]))
      return "This choice exceeds the LP range for its handbook block.";
    if (inBlock(m, "Auswahl (") && subject.some((other) => inBlock(other, "Auswahl (")))
      return "Choose one philosophy option.";
    if (
      inBlock(m, "Wahlbereich (") &&
      !inBlock(m, "Informationstechnik (") &&
      optionalElectricalCredits([...subject, m]) > 9
    )
      return "The electrical engineering Wahlbereich allows up to 9 LP.";
  }
  if (m.category === "Wahlbereich Informatik") {
    if (sum(electives) >= electiveMax(math))
      return "The informatics elective credit limit has been reached.";
    if (
      m.seminar &&
      sum(electives.filter((other) => other.seminar)) +
        m.lp +
        (!selected.some((other) => other.id === "M-INFO-101181") && m.id !== "M-INFO-101181"
          ? 3
          : 0) >
        9
    )
      return "Seminars and practicals allow 9 LP including the compulsory Proseminar.";
  }
  if (
    (m.elective || supplemental(m)) &&
    (sum(electives) + Math.min(21, sum(subject)) >= 43 ||
      math + sum(electives) + Math.min(21, sum(subject)) >= 81)
  )
    return "The combined handbook credit limit has been reached.";
  return "";
}

function optionalElectricalCredits(modules) {
  const options = modules.filter((m) => inBlock(m, "Wahlbereich ("));
  // The automation module occurs in two blocks. Allocate it to Informationstechnik when needed.
  return sum(options.filter((m) => !inBlock(m, "Informationstechnik (")));
}

function supplementBlockFits(modules) {
  const limits = [
    ["Wahlpflichtmodule (Wahl: zwischen 9 und 18 LP)", 18],
    ["Wahlpflichtmodule (Wahl: zwischen 12 und 21 LP)", 21],
  ];
  return limits.every(
    ([block, max]) => sum(modules.filter((m) => m.groups.includes(block))) <= max,
  );
}

function subjectRule(modules) {
  const group = (prefix) => modules.filter((m) => inBlock(m, prefix));
  const has = (id) => modules.some((m) => m.id === id);
  const name = modules[0]?.category;
  switch (name) {
    case "Ergänzungsfach Mathematik":
      return [
        has("M-MATH-101313"),
        "Include Proseminar Mathematik and 9–18 LP of listed choices.",
        12,
        19,
      ];
    case "Ergänzungsfach Physik":
      return [has("M-PHYS-101339"), "Include Grundlagen der Physik.", 12, 20];
    case "Ergänzungsfach Elektro- und Informationstechnik":
      return [
        group("Elektrotechnik (").length > 0 &&
          group("Informationstechnik (").length > 0 &&
          optionalElectricalCredits(modules) <= 9,
        "Choose at least one Elektrotechnik and one Informationstechnik module, with up to 9 LP in the Wahlbereich.",
        12,
        21,
      ];
    case "Ergänzungsfach Betriebswirtschaftslehre":
      return [
        group("Pflicht Betriebs").length >= 2 && modules.length >= 3,
        "Choose two Pflicht modules and at least one further listed module, such as Financial Data Science.",
        18,
        22,
      ];
    case "Ergänzungsfach Volkswirtschaftslehre":
      return [
        has("M-WIWI-101398") && group("Wahlpflichtmodule").length > 0,
        "Include Einführung in die Volkswirtschaftslehre and one listed elective.",
        19,
        22,
      ];
    case "Ergänzungsfach Philosophie":
      return [
        has("M-GEISTSOZ-107546") && group("Auswahl (").length === 1,
        "Choose Einführung in die Philosophie and one listed option. The subject counts for 21 LP.",
        21,
        23,
      ];
    case "Ergänzungsfach Wirtschaftsinformatik":
      return [
        sum(group("Wahlpflicht Wirtschaft")) >= 5,
        "Choose at least 5 LP from the Wahlpflicht block and up to 8 LP from the Pflicht block.",
        13,
        23,
      ];
    default:
      return [
        true,
        "Choose listed modules from one subject.",
        12,
        name?.includes("Operations Research") ? 23 : 19,
      ];
  }
}

export function degreeChecks(plan) {
  const selected = selectedModules(plan);
  const has = (id) => selected.some((m) => m.id === id);
  const area = (name) => selected.filter((m) => m.category === name);
  const checks = [];
  const add = (label, ok, detail, page) => checks.push({ label, ok, detail, page });
  for (const [name, target] of [
    ["Theoretische Informatik", 18],
    ["Praktische Informatik", 48],
    ["Technische Informatik", 12],
  ]) {
    const lp = sum(area(name));
    add(name, lp === target, `${lp} / ${target} LP selected.`, 15);
  }
  const missing = requiredIds.filter((id) => !has(id));
  add(
    "Required modules",
    !missing.length,
    missing.length
      ? "Missing: " + missing.map((id) => catalogue.find((m) => m.id === id).name).join(", ")
      : "All compulsory modules are selected.",
    16,
  );
  const math = sum(area("Mathematik"));
  add(
    "Mathematics choices",
    mathRoutes.every((route) => route.filter(has).length === 1) && has("M-MATH-101308"),
    `${math} LP selected. Choose HM or Analysis, one linear algebra route and Praktische Mathematik.`,
    16,
  );
  const electives = area("Wahlbereich Informatik");
  const elp = sum(electives);
  const core = electives.some((m) => m.core);
  const other = sum(electives.filter((m) => m.elective)) - (core ? 6 : 0);
  add(
    "Stammmodul",
    core,
    "Choose one listed 6 LP Stammmodul. Further Stammmodule may count as Wahlmodule.",
    18,
  );
  add(
    "Informatics electives",
    has("M-INFO-101181") && core && other >= 6 && other <= 22 && elp <= electiveMax(math),
    `${elp} LP selected. Include the Proseminar, one Stammmodul and 6–22 further LP. The current mathematics route allows up to ${electiveMax(math)} LP.`,
    18,
  );
  add(
    "Informatics seminars and practicals",
    sum(electives.filter((m) => m.seminar)) <= 9,
    `${sum(electives.filter((m) => m.seminar))} / 9 LP including the Proseminar.`,
    13,
  );
  const subjects = selected.filter(supplemental);
  const [valid, detail, min, page] = subjectRule(subjects);
  const slp = Math.min(21, sum(subjects));
  add(
    "Supplementary subject",
    new Set(subjects.map((m) => m.category)).size === 1 &&
      slp >= min &&
      valid &&
      supplementBlockFits(subjects),
    `${slp} credited LP. ${detail}`,
    page,
  );
  add(
    "Mathematics + electives + supplementary subject",
    math + elp + slp >= 81 && elp + slp <= 43,
    `${math + elp + slp} / 81 LP. Electives and supplementary subject combined: ${elp + slp} / 43 LP maximum.`,
    12,
  );
  add(
    "Transferable skills",
    sum(area("Überfachliche Qualifikationen")) === 6 && has("M-INFO-101225"),
    "6 LP including Teamarbeit in der Softwareentwicklung (2 LP).",
    14,
  );
  add(
    "Degree total",
    sum(selected) - sum(subjects) + slp >= 180,
    `${sum(selected) - sum(subjects) + slp} / 180 LP from selected handbook modules.`,
    12,
  );
  const passed = (id) => modulePassed(plan, id);
  const laPassed = [
    ["M-MATH-101307", "T-MATH-103215", "T-MATH-102238"],
    ["M-MATH-101309", "T-MATH-106338", "T-MATH-102249"],
  ].some(
    ([id, ...parts]) =>
      passed(id) ||
      parts.every((c) =>
        plan.attempts.some(
          (a) => a.moduleId === id && a.componentId === c && a.status === "passed",
        ),
      ),
  );
  add(
    "Orientierungsprüfung",
    passed("M-INFO-101170") && passed("M-INFO-101174") && laPassed,
    "Pass Grundbegriffe der Informatik, Programmieren and LA I including exercise certificates by the end of semester 3. MINT-Kolleg extensions require individual review.",
    13,
  );
  const foundation = catalogue.filter(
    (m) =>
      m.required &&
      [
        "Theoretische Informatik",
        "Praktische Informatik",
        "Technische Informatik",
        "Mathematik",
      ].includes(m.category),
  );
  const outstanding =
    foundation.filter((m) => !passed(m.id)).length +
    mathRoutes.filter((route) => !route.some(passed)).length;
  const earned = catalogue
    .filter((m) => m.id !== "M-INFO-106111")
    .reduce((total, m) => total + moduleEarnedLp(plan, m), 0);
  add(
    "Bachelor thesis admission",
    earned >= 120 && outstanding <= 1,
    `${earned} / 120 LP passed. ${outstanding} compulsory foundation examinations outstanding (at most one allowed).`,
    224,
  );
  return checks;
}
