import React from "react";
import {
  completionPartPassed,
  modulePassed,
  setRoadmapCompletion,
  setRoadmapPartCompletion,
} from "../domain/plan.js";

export default function ModuleCompletion({
  plan,
  module: m,
  onChange,
  expanded = false,
  partIndex,
}) {
  const passed = modulePassed(plan, m.id);
  if (m.independentCompletionParts) {
    return (
      <div className={expanded ? "module-completion-row" : "grid-completion"}>
        {m.workload
          .filter((_, index) => partIndex === undefined || index === partIndex)
          .map((part) => {
            const partPassed = completionPartPassed(plan, m.id, part);
            const recordedPass = plan.attempts.some(
              (a) =>
                a.moduleId === m.id &&
                a.componentId === part.componentId &&
                part.componentId &&
                a.status === "passed" &&
                a.source !== "roadmap-completion",
            );
            return (
              <label
                key={part.completionId || part.componentId}
                title={
                  recordedPass
                    ? "Pass recorded in exam history"
                    : `Mark ${part.label} complete independently`
                }
              >
                <input
                  type="checkbox"
                  checked={partPassed}
                  disabled={recordedPass}
                  aria-label={`Completed: ${part.label}`}
                  onChange={(event) => {
                    const completed = event.target.checked;
                    onChange((previous) =>
                      setRoadmapPartCompletion(previous, m.id, part, completed),
                    );
                  }}
                />
                {expanded ? (
                  <span>
                    <strong>{part.label}</strong>
                    <small>
                      {recordedPass
                        ? "Pass recorded in Exams"
                        : partPassed
                          ? `${part.lp} LP earned`
                          : `Adds ${part.lp} LP to your earned credits`}
                    </small>
                  </span>
                ) : (
                  part.label
                )}
              </label>
            );
          })}
      </div>
    );
  }
  const recordedPass = plan.attempts.some(
    (a) =>
      a.moduleId === m.id &&
      a.status === "passed" &&
      !a.componentId &&
      a.source !== "roadmap-completion",
  );
  return (
    <label
      className={expanded ? "module-completion-row" : "grid-completion"}
      title={recordedPass ? "Pass recorded in exam history" : "Mark the whole module complete"}
    >
      <input
        type="checkbox"
        checked={passed}
        disabled={recordedPass}
        aria-label={`Completed: ${m.name}`}
        onChange={(event) => {
          const completed = event.target.checked;
          onChange((previous) => setRoadmapCompletion(previous, m.id, completed));
        }}
      />
      {expanded ? (
        <span>
          <strong>{passed ? "Completed" : "Mark as completed"}</strong>
          <small>
            {recordedPass
              ? "Pass recorded in Exams"
              : passed
                ? `${m.lp} LP earned`
                : `Adds ${m.lp} LP to your earned credits`}
          </small>
        </span>
      ) : (
        "Completed"
      )}
    </label>
  );
}
