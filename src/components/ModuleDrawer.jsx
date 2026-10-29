import React, { useState } from "react";
import { Trash2, X } from "lucide-react";
import ModuleReference from "./ModuleReference.jsx";

export default function ModuleDrawer({ active, setActive, plan, find, patch, record }) {
  const [recordStatus, setRecordStatus] = useState("planned");
  const [componentId, setComponentId] = useState("");

  const m = find(active.moduleId);
  const attempts = plan.attempts.filter((a) => a.moduleId === m.id);
  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setActive(null);
      }}
    >
      <div className="drawer">
        <div className="drawer-head">
          <div>
            <span className="eyebrow">MODULE DETAILS</span>
            <h2>{m.name}</h2>
            <p>
              {m.category} · {m.lp} LP
            </p>
          </div>
          <button className="icon-button" onClick={() => setActive(null)}>
            <X size={20} />
          </button>
        </div>
        <div className="drawer-body">
          <ModuleReference module={m} expanded />
          <label>Module starting semester</label>
          <select
            value={active.semester}
            onChange={(e) => {
              const sem = +e.target.value;
              patch((p) => {
                const x = p.placements.find((x2) => x2.id === active.id);
                x.semester = sem;
                return p;
              });
              setActive({ ...active, semester: sem, displaySemester: sem });
            }}
          >
            {Array.from({ length: plan.semesters }, (_, i) => (
              <option key={i} value={i + 1}>
                Semester {i + 1}
              </option>
            ))}
          </select>
          <h3>Exam attempt history</h3>
          {attempts.length ? (
            attempts.map((a, i) => (
              <div className="attempt" key={a.id}>
                <div>
                  <strong>
                    Attempt {i + 1} · {a.status}
                  </strong>
                  {a.componentId && (
                    <small>
                      {m.components?.find((c) => c.id === a.componentId)?.name || a.componentId}
                    </small>
                  )}
                  <small>
                    {a.date || "Date not entered"}
                    {a.grade ? ` · Grade ${a.grade}` : ""} · Semester {a.semester}
                  </small>
                </div>
                <button
                  title="Delete erroneous entry"
                  className="icon-button"
                  onClick={() => {
                    if (confirm("Delete this recorded attempt?"))
                      patch((p) => {
                        p.attempts = p.attempts.filter((x) => x.id !== a.id);
                        return p;
                      });
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))
          ) : (
            <p className="muted">No attempts recorded yet.</p>
          )}
          <h3>Record an attempt</h3>
          <form
            key={active.id}
            className="attempt-form"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              record(
                m.id,
                +f.get("semester"),
                f.get("status"),
                f.get("date"),
                f.get("grade"),
                f.get("componentId"),
              );
            }}
          >
            <label>
              Exam semester
              <select name="semester" defaultValue={active.displaySemester || active.semester}>
                {Array.from({ length: plan.semesters }, (_, i) => (
                  <option key={i} value={i + 1}>
                    Semester {i + 1}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Record for
              <select
                name="componentId"
                value={componentId}
                onChange={(e) => setComponentId(e.target.value)}
              >
                <option value="">Whole module — all required assessments</option>
                {m.components?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.lp} LP)
                  </option>
                ))}
              </select>
            </label>
            <p className="record-help">
              Individual assessment records do not award the full module’s LP. Record a whole-module
              pass once all required assessments and exercise certificates are complete.
            </p>
            <label>
              Status
              <select
                name="status"
                value={recordStatus}
                onChange={(e) => setRecordStatus(e.target.value)}
              >
                <option value="planned">Planned</option>
                <option value="registered">Registered</option>
                <option value="pending">Written — result pending</option>
                <option value="passed">Passed</option>
                <option value="failed">Failed</option>
                <option value="withdrawn">Withdrawn / not attempted</option>
              </select>
            </label>
            <label>
              Exam date (optional)
              <input name="date" type="date" />
            </label>
            <label>
              Grade (optional)
              <input name="grade" placeholder="e.g. 2.3" />
            </label>
            {recordStatus === "passed" && !componentId && (
              <label className="pass-confirm">
                <input type="checkbox" required />I confirm that all required assessments and
                exercise certificates for this module are complete.
              </label>
            )}
            <button className="primary wide" type="submit">
              Save attempt
            </button>
          </form>
          <div className="divider" />
          <button
            className="danger-button"
            onClick={() => {
              if (
                !confirm(
                  "Remove this module from the roadmap? Exam history will remain in your local data.",
                )
              )
                return;
              patch((p) => {
                p.placements = p.placements.filter((x) => x.id !== active.id);
                return p;
              });
              setActive(null);
            }}
          >
            <Trash2 size={16} /> Remove from roadmap
          </button>
        </div>
      </div>
    </div>
  );
}
