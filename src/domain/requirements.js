import { catalogue, requiredIds, spoLink } from "./catalogue.js";
import { allModules, modulePassed } from "./plan.js";

export function selectionIssue(plan, id) {
  const ids = new Set(plan.placements.map((p) => p.moduleId));
  if (ids.has(id)) return "This module is already in your plan.";
  if (
    (id === "M-MATH-107738" && ids.has("M-MATH-101306")) ||
    (id === "M-MATH-101306" && ids.has("M-MATH-107738"))
  )
    return "Choose either Höhere Mathematik or Analysis 1 und 2.";
  if (id === "M-MATH-101309" && (ids.has("M-MATH-107701") || ids.has("M-MATH-107702")))
    return "Lineare Algebra 1 und 2 cannot be combined with the Informatik linear algebra route.";
  if (["M-MATH-107701", "M-MATH-107702"].includes(id) && ids.has("M-MATH-101309"))
    return "The Informatik linear algebra route cannot be combined with Lineare Algebra 1 und 2.";
  const m = catalogue.find((m2) => m2.id === id);
  if (m?.category.startsWith("Ergänzungsfach")) {
    const other = allModules(plan).find(
      (m2) =>
        ids.has(m2.id) &&
        m2.category.startsWith("Ergänzungsfach") &&
        m2.category !== catalogue.find((x) => x.id === id).category,
    );
    if (other)
      return `Choose modules from one Ergänzungsfach. Your plan already includes ${other.category}.`;
  }
  return "";
}
export function degreeChecks(plan) {
  const mods = allModules(plan),
    ids = new Set(plan.placements.map((p) => p.moduleId));
  const selected = mods.filter((m) => ids.has(m.id) && m.source === "handbook");
  const sum = (f) => selected.filter(f).reduce((s, m) => s + m.lp, 0);
  const math = sum((m) => m.category === "Mathematik"),
    electives = sum((m) => m.category === "Wahlbereich Informatik"),
    supp = sum((m) => m.category.startsWith("Ergänzungsfach")),
    sq = sum((m) => m.category === "Überfachliche Qualifikationen");
  const checks = [];
  const add = (label, ok, detail, page) => checks.push({ label, ok, detail, page });
  const addSpo = (label, ok, detail, section, page) =>
    checks.push({ label, ok, detail, url: spoLink(page), reference: `SPO 2026 ${section}` });
  for (const [area, target] of [
    ["Theoretische Informatik", 17],
    ["Software Entwicklung", 24],
    ["Technische Informatik", 16],
    ["Weitere Kernfächer", 20],
  ]) {
    const lp = sum((m) => m.category === area);
    addSpo(area, lp === target, `${lp} / ${target} LP selected.`, "§ 20 (2)", 14);
  }
  addSpo(
    "Mathematics credit range",
    math >= 34 && math <= 46,
    `${math} LP selected; 34–46 LP required.`,
    "§ 20 (2)",
    14,
  );
  const missing = requiredIds.filter((id) => !ids.has(id));
  add(
    "Required modules",
    !missing.length,
    missing.length
      ? `Missing: ${missing.map((id) => catalogue.find((m) => m.id === id).name).join(", ")}`
      : "All compulsory modules and the Proseminar are selected.",
    14,
  );
  const hm = ids.has("M-MATH-107738"),
    an = ids.has("M-MATH-101306"),
    la = ids.has("M-MATH-107701"),
    fullLa = ids.has("M-MATH-101309"),
    la2 = ids.has("M-MATH-107702");
  add(
    "Mathematics choices",
    hm !== an && la !== fullLa && (!la2 || (la && !fullLa)),
    `${math} LP selected. Choose HM or Analysis, and one linear algebra route. LA 2 for Informatik is optional with LA 1 for Informatik.`,
    11,
  );
  addSpo(
    "Mathematics + electives + supplementary subject",
    math + electives + supp >= 82,
    `${math + electives + supp} LP selected; at least 82 LP required. One module registration may cross the 82 LP threshold. Registration order must be checked separately.`,
    "§ 20 (3)",
    15,
  );
  add(
    "Informatics electives",
    electives >= 15 && electives <= 36,
    `${electives} LP selected; 15–36 LP required, including a 3 LP Proseminar.`,
    12,
  );
  add(
    "Stammmodul",
    selected.some((m) => m.core),
    `${sum((m) => m.core)} LP selected; at least one Stammmodul of 6 LP required.`,
    17,
  );
  const practical = sum((m) => m.seminar);
  add(
    "Informatics seminars and practicals",
    practical <= 8,
    `${practical} / 8 LP maximum, excluding the Proseminar and supplementary subject.`,
    12,
  );
  const subjects = [
    ...new Set(
      selected.filter((m) => m.category.startsWith("Ergänzungsfach")).map((m) => m.category),
    ),
  ];
  const min =
    subjects[0] === "Ergänzungsfach Volkswirtschaftslehre"
      ? 19
      : subjects[0] === "Ergänzungsfach Wirtschaftsinformatik"
        ? 13
        : 12;
  add(
    "Supplementary subject",
    subjects.length === 1 && supp >= min && supp <= 21,
    `${supp} LP selected; choose one subject with ${min}–21 LP. Subject-specific module combinations must also be checked in the handbook.`,
    12,
  );
  add(
    "Transferable skills",
    sq === 6 && ids.has("M-INFO-107713"),
    `${sq} / 6 LP selected, including Ethik in der Informatik (2 LP).`,
    21,
  );
  addSpo(
    "Degree total",
    sum(() => true) >= 180,
    `${sum(() => true)} / 180 LP from selected handbook modules. Placeholders and custom entries are excluded. Excess LP do not automatically count toward the degree.`,
    "§ 3 (5), § 20",
    4,
  );
  const orientation = ["M-INFO-107706", "M-INFO-107736"];
  const orientationPassed =
    orientation.every((id) => modulePassed(plan, id)) &&
    (modulePassed(plan, "M-MATH-107701") ||
      modulePassed(plan, "M-MATH-101309") ||
      ["T-MATH-106338", "T-MATH-102249"].every((componentId) =>
        plan.attempts.some(
          (a) =>
            a.componentId === componentId &&
            a.status === "passed" &&
            a.moduleId === "M-MATH-101309",
        ),
      ));
  addSpo(
    "Orientierungsprüfung",
    orientationPassed,
    `${orientationPassed ? "The required passes are recorded. " : "Passes are still missing. "}Programmieren 1, GTI and LA 1 must first be taken by the end of semester 2, and passed including retakes by the end of semester 3. Recorded completion alone does not verify deadlines; certified MINT-Kolleg extensions and other exceptions require review.`,
    "§ 8 (1)–(2)",
    8,
  );
  const earnedModules = mods.filter((m) => m.source === "handbook" && modulePassed(plan, m.id));
  const beforeThesis = earnedModules
    .filter((m) => m.id !== "M-INFO-107885")
    .reduce((n, m) => n + m.lp, 0);
  addSpo(
    "Bachelor thesis admission",
    beforeThesis >= 120,
    `${beforeThesis} / 120 LP in passed modules before the thesis. The thesis module has 15 LP including a presentation; the written thesis accounts for 12 LP.`,
    "§ 14 (1), (1a), (4)",
    11,
  );
  return checks;
}
