import React from "react";
import { modulePassed, setRoadmapCompletion } from "../domain/plan.js";

export default function ModuleCompletion({ plan, module: m, onChange, expanded = false }) {
  const passed = modulePassed(plan, m.id);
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
