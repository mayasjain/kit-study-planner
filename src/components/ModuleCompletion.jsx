import React from "react";
import {
  completionPartPassed,
  moduleEarnedLp,
  modulePassed,
  setModuleCompletedLp,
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
  if (m.id === "M-INFO-101723") {
    const completedLp = moduleEarnedLp(plan, m);
    const recordedPass = plan.attempts.some(
      (a) =>
        a.moduleId === m.id &&
        a.status === "passed" &&
        !a.componentId &&
        !a.partId &&
        a.source !== "roadmap-completion",
    );
    return (
      <div className={expanded ? "module-completion-row" : "grid-completion skill-credit-progress"}>
        <label>
          <strong>ECTS completed</strong>
          <select
            aria-label="Completed ECTS for Schlüsselqualifikationen"
            value={completedLp}
            disabled={recordedPass}
            onChange={(event) =>
              onChange((previous) =>
                setModuleCompletedLp(previous, m.id, Number(event.target.value)),
              )
            }
          >
            {Array.from({ length: 9 }, (_, index) => index / 2).map((lp) => (
              <option key={lp} value={lp}>
                {lp} LP
              </option>
            ))}
          </select>
        </label>
        {expanded && (
          <small>{recordedPass ? "Pass recorded in Exams" : `${completedLp} / ${m.lp} LP`}</small>
        )}
      </div>
    );
  }
  if (m.independentCompletionParts) {
    return (
      <div className={expanded ? "module-completion-row" : "grid-completion"}>
        {m.workload
          .filter((_, index) => partIndex === undefined || index === partIndex)
          .map((part) => {
            const partPassed = completionPartPassed(plan, m.id, part);
            const recordedAttempt = plan.attempts.some(
              (a) =>
                a.moduleId === m.id &&
                a.componentId === part.componentId &&
                part.componentId &&
                a.status === "passed" &&
                a.source !== "roadmap-completion",
            );
            const recordedPass = recordedAttempt && partPassed;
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
                  "Completed"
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
