# COMPARE

**Comparative Assessment Matrix for Performance Analysis and Review Evaluation**

An interactive dashboard that compares AI-generated assessments of student papers with assessments by human examiners: overall grades, criterion scores, criterion weightings, similarity measures and rank correlation.

> **Scope:** COMPARE is a research tool built to analyse the data behind one study. It is not a production grading system.

![Overview: KPI cards and grade distribution](docs/screenshots/overview.png)

## Research question

Can a large language model assess student papers in a way that matches human examiners, and where exactly do the two differ? The study looked beyond the final grade: for each of eleven assessment criteria it compares the score *and* the weight that AI and humans assigned, to explain where grade differences come from.

## Key findings (dataset in this repository)

21 student papers (4 analytical, 17 constructive), each graded by a human examiner and by the AI on the German scale (1.0 = best, 4.0 = pass).

- **The AI compresses the grading scale.** AI grades range only from 1.8 to 2.6 (SD 0.24), human grades from 1.0 to 4.0 (SD 1.11). Mean grades are similar (2.16 vs. 2.02).
- **The AI does not separate weak from strong work.** The five papers that humans graded 3.5–4.0 received AI grades between 2.3 and 2.6, while very good papers (human 1.0–1.2) were graded lower by the AI.
- **The ranking agrees only moderately.** Spearman's ρ = 0.64 (average ranks for ties). Mean absolute grade difference: 0.82.
- Only 6 of 21 papers differ by less than 0.5 grade points; 5 differ by more than 1.0.

## Features

- **Analytics dashboard** with tabs for overview, grade distribution (boxplot, violin plot), rank analysis, criteria analysis, similarity analysis and analysis by work type
- **Per-paper views** of scores, weightings, combined values and statistics (bar, line, radar and composed charts)
- **Similarity measures:** cosine similarity and normalized Euclidean distance between AI and human score vectors, with research-based thresholds
- **Weighting analysis:** how often AI and humans deviated from the standard criterion weights, and how much each criterion contributes to the grade difference
- German / English interface, light / dark theme

![Rank analysis](docs/screenshots/rank-analysis.png)

![Criteria analysis in dark mode](docs/screenshots/criteria-analysis-dark.png)

## Data and privacy

The dataset contains real assessments. To protect the students, all paper titles were replaced by neutral identifiers (`A1`–`A4` analytical, `K1`–`K17` constructive) and the order of the papers was randomized. Grades, criterion scores and weights are unchanged.

## Tech stack and architecture

- **React 19** with **Vite**, charts with **Recharts**, plain CSS with custom properties for theming
- **State:** a single React Context (`src/AppContext.jsx`) holds the selected paper, view mode, language and theme
- **Data:** `src/data/works.js` (scores, weights, grades); translations of labels in `src/locales/`
- **Computation:** pure functions in `src/utils/` (vector similarity, statistics, rank analysis, criteria aggregation) with a small cache layer; components only render
- **Components:** `src/components/dashboard/` (analytics dashboard and its tabs), `src/components/charts/` (reusable chart wrappers), `src/components/visualization/` (per-paper views)

## Getting started

Requires Node.js 20.19+ or 22.12+.

```bash
git clone https://github.com/schuetz-dhbw/compare.git
cd compare
npm install
npm run dev
```

The app then runs at `http://localhost:5173`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint |

## Publication

Schuetz & Hänisch: *Enhancing Student Evaluation with AI-Driven Text Analysis for Quality Assurance in Higher Education.* ATINER conference 2025, Athens (accepted, not yet published).

## Development note

COMPARE was originally built in 2025 by the author as a Create React App project. In 2026 it was modernized with the help of an AI assistant (Claude): migration to Vite, dependency updates, lint fixes, removal of dead code, a tie-corrected Spearman correlation, anonymization of the data and this README. Research design, data and analysis concept are the author's own.
