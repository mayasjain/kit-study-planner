import { allModules, semesterLP, placementWorkload } from "./plan.js";

export function planAdvisories(plan) {
  if (!plan) return [];
  const modules = allModules(plan),
    placed = plan.placements,
    find = (id) => modules.find((m) => m.id === id);
  const assigned = placed.reduce((n, p) => n + (find(p.moduleId)?.lp || 0), 0);
  const reserved = plan.placeholders.reduce((n, p) => n + p.lp, 0);

  let a = [];
  if (assigned + reserved < 180)
    a.push({
      type: "info",
      text: `${180 - assigned - reserved} LP not yet represented in your roadmap.`,
    });
  if (assigned + reserved > 180)
    a.push({
      type: "warning",
      text: `Your roadmap contains ${assigned + reserved} LP; review selections and remaining placeholders against the 180 LP target.`,
    });
  if (modules.some((m) => m.source === "legacy" && placed.some((p) => p.moduleId === m.id)))
    a.push({
      type: "warning",
      text: "Legacy modules need review. Replace them with handbook modules after checking any recorded exam history.",
    });
  for (const p of placed) {
    const m = find(p.moduleId);
    if (placementWorkload(p, m).some((w) => w.semester > plan.semesters))
      a.push({
        type: "warning",
        text: `${m?.name} extends beyond your target duration. Add a semester or move the module earlier.`,
      });
    if (m?.id === "M-INFO-107243")
      a.push({
        type: "warning",
        text: "Telematics: this handbook permits first use only until 31 March 2027 (p. 17). Check eligibility before selecting it.",
      });
  }
  if (plan.placeholders.length)
    a.push({
      type: "info",
      text: `${plan.placeholders.length} elective placeholders still need real module selections.`,
    });
  for (let i = 1; i <= plan.semesters; i++) {
    let lp = semesterLP(plan, i);
    if (lp > 36)
      a.push({
        type: "warning",
        text: `Semester ${i} contains ${lp} planned LP, which may be a heavy workload.`,
      });
  }
  let exams = plan.attempts.filter((a2) => a2.date && a2.status !== "withdrawn");
  for (let i = 0; i < exams.length; i++)
    for (let j = i + 1; j < exams.length; j++)
      if (exams[i].date === exams[j].date && exams[i].moduleId !== exams[j].moduleId)
        a.push({ type: "warning", text: `Two assessments are scheduled on ${exams[i].date}.` });
  return a;
}
