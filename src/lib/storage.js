import { migratePlan } from "../domain/migrations.js";

export const PLAN_STORAGE_KEY = "kit-study-planner-v1";

export function loadPlan(storage = localStorage) {
  try {
    const plan = JSON.parse(storage.getItem(PLAN_STORAGE_KEY));
    if (plan?.schemaVersion === 1 && Array.isArray(plan.placements)) return migratePlan(plan);
  } catch {
    // Missing or unreadable browser data shows onboarding instead of crashing.
  }
  return null;
}

export function savePlan(plan, storage = localStorage) {
  storage.setItem(PLAN_STORAGE_KEY, JSON.stringify(plan));
}

export function downloadBackup(plan, filename = "kit-study-plan-backup.json") {
  const blob = new Blob([JSON.stringify(plan, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
