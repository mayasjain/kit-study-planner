import { allModules, placementWorkload } from "./plan.js";
export const roadmapColumns = [
  {
    id: "theory",
    label: "Theoretische Informatik",
    credits: "17 LP",
    category: "Theoretische Informatik",
  },
  {
    id: "software",
    label: "Softwareentwicklung",
    credits: "24 LP",
    category: "Software Entwicklung",
  },
  { id: "core", label: "Weitere Kernfächer", credits: "20 LP", category: "Weitere Kernfächer" },
  { id: "math", label: "Mathematik", credits: "34–46 LP", category: "Mathematik" },
  {
    id: "technical",
    label: "Technische Informatik",
    credits: "16 LP",
    category: "Technische Informatik",
  },
  {
    id: "elective",
    label: "Wahlbereich Informatik",
    credits: "15–36 LP",
    category: "Wahlbereich Informatik",
  },
  { id: "supplement", label: "Ergänzungsfach", credits: "12–21 LP", category: "Ergänzungsfach" },
  {
    id: "skills",
    label: "Überfachliche Qualifikationen",
    credits: "6 LP",
    category: "Überfachliche Qualifikationen",
  },
];
export function roadmapArea(module) {
  if (module?.category === "Bachelorarbeit") return "thesis";
  if (module?.category?.startsWith("Ergänzungsfach")) return "supplement";
  return roadmapColumns.find((c) => c.category === module?.category)?.id || "custom";
}
export function placeholderArea(placeholder) {
  if (placeholder.category === "Stammmodul" || placeholder.category.startsWith("Wahlbereich"))
    return "elective";
  if (placeholder.category === "Schlüsselqualifikationen") return "skills";
  return roadmapArea(placeholder);
}
export function moveRoadmapItem(plan, { kind, id, semester, offset = 0 }) {
  if (!Number.isInteger(semester) || semester < 1 || semester > 30)
    throw Error("Choose a semester between 1 and 30.");
  if (!Number.isInteger(offset) || offset < 0) throw Error("Invalid teaching part.");
  const key = kind === "module" ? "placements" : kind === "placeholder" ? "placeholders" : null;
  if (!key) throw Error("Unknown roadmap item.");
  const row = plan[key].find((p) => p.id === id);
  if (!row) throw Error("This item is no longer in the plan.");
  const module = kind === "module" ? allModules(plan).find((m) => m.id === row.moduleId) : null;
  if (kind === "module" && !module) throw Error("Module details are unavailable.");
  const parts = kind === "module" ? placementWorkload(row, module) : [{ semester: row.semester }];
  if (!parts.some((part) => part.semester - row.semester === offset))
    throw Error("Invalid teaching part.");
  const start = semester - offset;
  if (start < 1)
    throw Error("This part must follow the module’s first semester. Move it to a later semester.");
  const end = start + Math.max(...parts.map((part) => part.semester - row.semester));
  if (end > 30) throw Error("This move would extend the module beyond semester 30.");
  return {
    ...plan,
    [key]: plan[key].map((p) => (p.id === id ? { ...p, semester: start } : p)),
    semesters: Math.max(plan.semesters, end),
  };
}
