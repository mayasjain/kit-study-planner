import React from "react";
import { Trash2, Download, Upload } from "lucide-react";
import { spoLink } from "../domain/catalogue.js";
import { PLAN_STORAGE_KEY as KEY, downloadBackup } from "../lib/storage.js";

export default function SettingsPage({ plan, patch, find, setPlan, importFile }) {
  return (
    <>
      <div className="panel">
        <h2>Study preferences</h2>
        <div className="settings-grid">
          <label>
            Current semester
            <select
              value={plan.currentSemester}
              onChange={(e) =>
                patch((p) => {
                  p.currentSemester = +e.target.value;
                  if (p.currentSemester > p.semesters) p.semesters = p.currentSemester;
                  return p;
                })
              }
            >
              {Array.from({ length: plan.semesters }, (_, i) => (
                <option value={i + 1} key={i}>
                  {i + 1}
                </option>
              ))}
            </select>
          </label>
          <label>
            Target semesters
            <input
              type="number"
              min={Math.max(6, plan.currentSemester)}
              max="30"
              value={plan.semesters}
              onChange={(e) =>
                patch((p) => {
                  p.semesters = Math.max(p.currentSemester, 6, Math.min(30, +e.target.value || 6));
                  return p;
                })
              }
            />
          </label>
        </div>
      </div>
      <div className="panel">
        <h2>Your data</h2>
        {!!plan.archivedPlacements?.length && (
          <details className="module-reference">
            <summary>
              Archived entries from the previous roadmap ({plan.archivedPlacements.length})
            </summary>
            <p>
              These entries and their exam history are retained for review. Their old credits do not
              count toward the SPO 2026 roadmap.
            </p>
            {plan.archivedPlacements.map((row, i) => {
              const m = find(row.moduleId);
              const history = plan.attempts.filter((a) => a.moduleId === row.moduleId);
              return (
                <div className="exam-row" key={row.id || i}>
                  <div>
                    <strong>{m?.name || row.moduleId}</strong>
                    <small>
                      Previously planned in semester {row.semester} · {m?.lp || 0} old LP
                    </small>
                    {history.map((a, j) => (
                      <small key={a.id || j}>
                        {a.date || "No date"} · {a.status}
                        {a.grade ? ` · Grade ${a.grade}` : ""}
                      </small>
                    ))}
                  </div>
                </div>
              );
            })}
          </details>
        )}
        <p>
          Active regulation: <b>SPO 2026</b> ·{" "}
          <a href={spoLink()} target="_blank" rel="noreferrer">
            Official regulation
          </a>
        </p>
        {(plan.preSpo2026Backup || plan.preHandbookBackup) && (
          <button
            className="outline"
            onClick={() => {
              downloadBackup(
                plan.preSpo2026Backup || plan.preHandbookBackup,
                "study-plan-before-spo-2026-correction.json",
              );
            }}
          >
            <Download size={16} /> Export plan before SPO 2026 correction
          </button>
        )}
        <p>
          Data is stored only in this browser. It does not sync across devices and can be lost if
          browser data is cleared.
        </p>
        <div className="button-row">
          <button className="primary" onClick={() => downloadBackup(plan)}>
            <Download size={16} /> Export JSON backup
          </button>
          <label className="outline upload">
            <Upload size={16} /> Import backup
            <input type="file" accept=".json,application/json" onChange={importFile} hidden />
          </label>
        </div>
        <div className="divider" />
        <button
          className="danger-button"
          onClick={() => {
            if (
              confirm(
                "Delete your locally saved study plan? This cannot be undone unless you have exported a backup.",
              )
            ) {
              localStorage.removeItem(KEY);
              setPlan(null);
            }
          }}
        >
          <Trash2 size={16} /> Reset local plan
        </button>
      </div>
    </>
  );
}
