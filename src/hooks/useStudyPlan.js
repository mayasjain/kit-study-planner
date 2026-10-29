import { useState, useEffect, useMemo } from "react";
import { allModules, modulePassed, degreeChecks } from "../domain/index.js";
import { planAdvisories } from "../domain/advisories.js";
import { loadPlan, savePlan } from "../lib/storage.js";

export default function useStudyPlan() {
  const [plan, setPlan] = useState(loadPlan);
  useEffect(() => {
    if (plan) savePlan(plan);
  }, [plan]);
  const patch = (fn) => setPlan((p) => fn(structuredClone(p)));
  const modules = plan ? allModules(plan) : [];
  const find = (id) => modules.find((m) => m.id === id);
  const placed = plan?.placements || [];
  const earned = plan
    ? modules
        .filter((m) => placed.some((p) => p.moduleId === m.id) && modulePassed(plan, m.id))
        .reduce((s, m) => s + m.lp, 0)
    : 0;
  const assigned = plan ? placed.reduce((s, p) => s + (find(p.moduleId)?.lp || 0), 0) : 0;
  const reserved = plan?.placeholders.reduce((s, p) => s + p.lp, 0) || 0;
  const checks = plan ? degreeChecks(plan) : [];
  const warnings = useMemo(() => planAdvisories(plan), [plan]);

  return {
    plan,
    setPlan,
    patch,
    modules,
    find,
    placed,
    earned,
    assigned,
    reserved,
    checks,
    warnings,
  };
}
