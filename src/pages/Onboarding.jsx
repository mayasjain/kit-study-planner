import React from "react";
import { GraduationCap, AlertTriangle, ArrowRight } from "lucide-react";
import { useState } from "react";
import { starterPlan } from "../domain/plan.js";

export default function Onboarding({ setPlan }) {
  const [setup, setSetup] = useState({
    startYear: 2026,
    startTerm: "WS",
    currentSemester: 1,
    semesters: 6,
  });
  return (
    <div className="onboard">
      <div className="brand">
        <GraduationCap /> KIT Study Planner
      </div>
      <div className="onboard-card">
        <span className="eyebrow">WELCOME</span>
        <h1>Your entire degree, in one place.</h1>
        <p>Start with a six-semester roadmap, then adapt it as your studies evolve.</p>
        <div className="callout">
          <AlertTriangle size={17} />{" "}
          <span>
            <b>Handbook edition:</b> SPO 2026 · 12 October 2026. Start with the Informatik linear
            algebra route (with LA 2 available as an optional choice) and Höhere Mathematik.
            Elective subjects remain yours to choose.
          </span>
        </div>
        <label>Degree</label>
        <div className="fixed-field">KIT Informatik B.Sc. · SPO 2026</div>
        <div className="two">
          <div>
            <label>Starting term</label>
            <select
              value={setup.startTerm}
              onChange={(e) => setSetup({ ...setup, startTerm: e.target.value })}
            >
              <option value="WS">Winter semester</option>
              <option value="SS">Summer semester</option>
            </select>
          </div>
          <div>
            <label>Starting year</label>
            <input
              type="number"
              min="2020"
              max="2040"
              value={setup.startYear}
              onChange={(e) => setSetup({ ...setup, startYear: +e.target.value })}
            />
          </div>
          <div>
            <label>Current study semester</label>
            <select
              value={setup.currentSemester}
              onChange={(e) => setSetup({ ...setup, currentSemester: +e.target.value })}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i + 1}>
                  Semester {i + 1}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>Target duration</label>
            <select
              value={setup.semesters}
              onChange={(e) => setSetup({ ...setup, semesters: +e.target.value })}
            >
              {Array.from({ length: 10 }, (_, i) => (
                <option key={i} value={i + 6}>
                  {i + 6} semesters
                </option>
              ))}
            </select>
          </div>
        </div>
        <button
          className="primary wide"
          onClick={() => {
            const p = starterPlan();
            Object.assign(p, setup);
            p.semesters = Math.max(p.semesters, p.currentSemester);
            setPlan(p);
          }}
        >
          Create my study plan <ArrowRight size={17} />
        </button>
        <small>Saved automatically in this browser. Export backups regularly.</small>
      </div>
    </div>
  );
}
