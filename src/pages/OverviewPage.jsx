import React from "react";
import { AlertTriangle, ArrowRight } from "lucide-react";
import Metric from "../components/Metric.jsx";

export default function OverviewPage({ plan, earned, assigned, reserved, warnings, setPage }) {
  return (
    <>
      <div className="metrics">
        <Metric label="Earned credits" value={`${earned} LP`} note="Passed modules" />
        <Metric label="Assigned modules" value={`${assigned} LP`} note="Real module selections" />
        <Metric label="Reserved workload" value={`${reserved} LP`} note="Unfilled placeholders" />
        <Metric
          label="Target duration"
          value={`${plan.semesters} sem.`}
          note={`Currently semester ${plan.currentSemester}`}
        />
      </div>
      <div className="panel">
        <h2>Degree progress</h2>
        <div className="progress">
          <div style={{ width: `${Math.min(100, (earned / 180) * 100)}%` }} />
        </div>
        <p>
          {earned} of 180 LP earned · {Math.max(0, 180 - earned)} LP remaining
        </p>
        <button className="primary" onClick={() => setPage("Study Plan")}>
          Open study roadmap <ArrowRight size={16} />
        </button>
      </div>
      <div className="panel">
        <h2>Needs attention</h2>
        {warnings.map((w, i) => (
          <div className="warning-row" key={i}>
            <AlertTriangle size={16} />
            {w.text}
          </div>
        ))}
        <p className="muted">
          Open Requirements to check selected modules against the handbook’s degree structure.
        </p>
      </div>
    </>
  );
}
