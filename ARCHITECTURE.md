# Architecture

React and TypeScript, built with Vite. No backend.

| Area | File |
| --- | --- |
| Draft board | `src/DraftBoard.tsx` |
| Top 25 | `src/Top25.tsx` |
| Playoff builder | `src/Playoff.tsx` |
| Teams, conferences, logos | `src/fbs.ts`, `src/Logo.tsx`, `data/team-bank.json` |
| Players and sources | `src/data.ts`, `data/` |
| Look | `src/styles.css` |

The Top 25 loads live from ESPN. Rankings save in the browser. A built copy is also in the `sports-book/` folder of the sethmitzel.com repo.
