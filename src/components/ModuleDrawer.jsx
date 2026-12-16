import React, { useEffect, useRef, useState } from "react";
import { BookOpen, ExternalLink, Trash2, X } from "lucide-react";
import ModuleCompletion from "./ModuleCompletion.jsx";
import { handbookLink } from "../domain/catalogue.js";

export default function ModuleDrawer({
  active,
  setActive,
  plan,
  find,
  patch,
  record,
  managingExams,
}) {
  const [recordStatus, setRecordStatus] = useState("planned");
  const [componentId, setComponentId] = useState("");

  const dialogRef = useRef(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const m = find(active.moduleId);
  const attempts = plan.attempts.filter((a) => a.moduleId === m.id);
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="module-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        setActive(null);
      }}
      className={
        managingExams ? "overlay module-dialog" : "overlay module-dialog plan-module-dialog"
      }
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setActive(null);
      }}
    >
      <div className="drawer">
        <div className="drawer-head">
          <div>
            <h2 id="module-dialog-title">{m.name}</h2>
            <p>
              Semester {active.semester} · {m.lp} LP · {m.category}
            </p>
          </div>
          <button aria-label="Close module" className="icon-button" onClick={() => setActive(null)}>
            <X size={20} />
          </button>
        </div>
        <div className="drawer-body">
          {!managingExams && <ModuleCompletion expanded plan={plan} module={m} onChange={patch} />}
          {m.source === "handbook" && (
            <a
              className="module-handbook-link"
              href={handbookLink(m.page)}
              target="_blank"
              rel="noreferrer"
            >
              <BookOpen size={18} aria-hidden="true" /> Module handbook
              <span>p. {m.page}</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          )}
          {managingExams && (
            <>
              <h3>Exam attempt history</h3>
              {attempts.length ? (
                attempts.map((a, i) => (
                  <div className="attempt" key={a.id}>
                    <div>
                      <strong>
                        Attempt {i + 1} · {a.status}
                      </strong>
                      {(a.componentId || a.partId) && (
                        <small>
                          {m.workload?.find(
                            (part) => (part.completionId || part.componentId) === a.partId,
                          )?.label ||
                            m.components?.find((c) => c.id === a.componentId)?.name ||
                            a.componentId ||
                            a.partId}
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
                    {[...new Set(m.components?.map((c) => c.group))].map((group) => (
                      <optgroup key={group} label={group || "Teilleistungen"}>
                        {m.components
                          .filter((c) => c.group === group)
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} ({c.lp} LP) · {c.id}
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                </label>
                <p className="record-help">
                  Individual assessment records do not award the full module’s LP. Record a
                  whole-module pass once all required assessments and exercise certificates are
                  complete.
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
            </>
          )}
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
    </dialog>
  );
}
