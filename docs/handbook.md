# Handbook sources and planning behavior

## Handbook source

The bundled source is the user-supplied **Informatik Bachelor 2026, Wintersemester 2026/27, Stand 12.10.2026** (399 pages), available in the app as `public/handbook-2026.pdf`.

- `src/data/handbook.json`: all 126 module entries and 201 referenced assessment descriptions, with official IDs, credits, degree areas, offering cycles, prerequisites, and PDF page references.
- `src/domain/`: recommended module starts, multi-semester teaching workloads, degree-structure checks, and saved-plan migration.
- Rebuild the extracted catalogue with Python and PyMuPDF: `python3 scripts/import_handbook.py /path/to/handbook.pdf`. The script checks codes and credits and reports any assessment without a separate description.

Degree rules use the [official SPO dated 20 May 2026](https://publikationen.bibliothek.kit.edu/1000193883/182643268), effective 1 October 2026. Module selection and teaching schedules use the supplied SPO 2026 handbook.

The starter roadmap uses Höhere Mathematik, LA 1 for Informatik, and Praktische Mathematik (34 mathematics LP). LA 2 for Informatik is available as an optional choice and is not preselected. It selects 131 LP of modules and reserves 49 LP for a Stammmodul, further Informatik electives, a supplementary subject, and transferable skills, for 180 LP total. Elective reservations do not satisfy selection requirements or count as earned credits.

Technische Informatik, Höhere Mathematik, Praktische Mathematik, Analysis 1 und 2, and Lineare Algebra 1 und 2 have teaching workloads split across semesters according to the recommended plan on page 11. Moving their starting semester moves the whole teaching sequence. Assigned LP count each module once. Passing an individual assessment does not automatically pass its whole module; a whole-module pass explicitly confirms completion of all applicable assessments and exercise certificates.

## Table roadmap

The Plan page follows the handbook table: semester rows and fixed, colour-coded subject columns. Drag a module or reserved-credit card to another semester in its subject area, or use its labelled Move selector with touch or keyboard. Click a module title to open its details. Row headers show the term and planned LP, plus controls to add a module or reserve credits. Placeholders can be filled or removed.

Multi-semester teaching parts move as one sequence, including when the continuation card is dragged. The plan extends if the full module needs another semester. Undo move restores the prior placement without changing exam history. Thesis modules span the five foundation columns; if another foundation module is moved into that semester, the thesis appears in a second band. Custom modules have a separate column. The desktop table fits the available page width without an inner scroll area. On phones, semesters stack into compact sections with subject labels so the plan remains readable without sideways panning.

## Existing plans

Saved plans and imported backups are migrated on load. Clear equivalent modules receive official codes and updated credits, while placement IDs, chosen semesters, and examination history are preserved. Ambiguous old `gbi`, `tgi`, and `la` records remain as legacy entries with their original credit values. An equivalent that would collide with an already present official entry also remains a legacy entry; histories are never merged implicitly. Custom entries are preserved. Legacy placements are archived separately and do not appear in active roadmap totals. Their examination records remain accessible in the archive in Settings. Custom entries remain in the roadmap, but are excluded from official requirement checks.

The complete original plan is retained in `preHandbookBackup`; the state immediately before the SPO correction is retained in `preSpo2026Backup` and can be exported from Settings. A separate `rulesetVersion` ensures previously migrated plans are corrected even when the catalogue date is unchanged. Untouched prototype and previous starter roadmaps are replaced with the corrected SPO 2026 default on load. Edited plans retain official placements; legacy entries are archived, and missing compulsory modules and mathematics choices are added. Review elective reservations in edited plans.

## Requirement checks and source limitations

Requirements checks selected compulsory modules, mathematics alternatives, the at-least-82 LP mathematics/electives/supplementary requirement from § 20 (3), the fixed compulsory subject totals, mathematics/elective/supplementary credit ranges, a 6 LP Stammmodul, the 8 LP seminar/practical cap, transferable skills, the degree total, recorded Orientierungsprüfung completion (with the first-sitting deadline at semester 2 and final passing deadline at semester 3 displayed), and the 120 LP thesis admission threshold. A single module registration may cross the 82 LP threshold; the app does not infer registration order from planning placements. The app prevents selecting both mathematics alternatives or modules from different supplementary subjects.

These are planning checks, not comprehensive regulatory certification. Individual supplementary-subject combinations, prerequisite eligibility, examination attempt limits, exceptional permissions, MINT-Kolleg extensions, and current examination availability are not automatically validated. Their handbook descriptions are accessible in the module details. Examination dates remain manual.

Source discrepancies remain visible:

- LA 2 for Informatik is **5 LP** in its module entry (p. 111) and degree table (p. 15), while introductory prose on p. 11 says 6 LP. The catalogue uses 5 LP.
- The handbook lists mathematics as 34–46 LP, but also requires mathematics + electives + supplementary = 82 LP and electives + supplementary at most 43 LP. SPO § 20 (3) instead states at least 82 LP, allowing one module registration to cross that threshold. The app shows the conflicting handbook cap as a source discrepancy, not as a hard SPO rule. The starter retains the valid 34 LP mathematics choice without forcing optional LA 2.
- Telematics is marked for first use only until 31 March 2027 in this edition.

Data is saved only in this browser; JSON backups include the complete plan and retained pre-import snapshot. Removing a module from the roadmap preserves exam history; re-adding the module makes that history visible again.
