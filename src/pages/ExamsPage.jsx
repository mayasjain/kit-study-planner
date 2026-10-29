import React from "react";
import { ChevronRight } from "lucide-react";

export default function ExamsPage({ placed, find, plan, setActive }) {
  return (
    <>
      <div className="page-heading">
        <div>
          <h2>Examination history</h2>
          <p>Dates are entered manually. Every attempt is preserved.</p>
        </div>
      </div>
      <div className="panel">
        <h2>Planned modules and attempts</h2>
        {placed.map((p) => {
          const m = find(p.moduleId);
          if (!m) return null;
          const a = plan.attempts.filter((a2) => a2.moduleId === m.id);
          return (
            <div className="exam-row" key={p.id}>
              <div>
                <strong>{m.name}</strong>
                <small>
                  Semester {p.semester} · {a.length} recorded attempt(s)
                </small>
                {a.map((x) => (
                  <small key={x.id}>
                    {x.date || "No date"} · {x.status}
                    {x.componentId
                      ? ` · ${m.components?.find((c) => c.id === x.componentId)?.name || x.componentId}`
                      : ""}
                    {x.grade ? ` · Grade ${x.grade}` : ""}
                  </small>
                ))}
              </div>
              <button
                className="outline small"
                onClick={() => {
                  setActive(p);
                }}
              >
                Manage <ChevronRight size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}
