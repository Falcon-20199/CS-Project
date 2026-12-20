# Esports Management System — Frontend Development Blueprint

> **Purpose:** This `README.md` serves as the development specification and phased roadmap for building the **Esports Management System** web frontend in **Antigravity**. The UI is designed to be built and tested independently using a mock data layer first, then connected seamlessly to the Python (`main.py` + Flask) and MySQL (`schema.sql`) backend.

---

## 1. Tech Stack & Architecture Rules

* **Core Stack:** HTML5, CSS3 (modern Flexbox/Grid or Tailwind CSS), Vanilla JavaScript (ES6+ Modules).
* **Design Theme:** Dark esports dashboard aesthetic (high-contrast typography, clean data tables, status badges for `TBD` vs. `Completed` matches, responsive layout).
* **Data Layer Pattern:** All data requests MUST go through a single `js/api.js` service file containing a `USE_MOCK_DATA` flag.
  * When `USE_MOCK_DATA = true`: The app reads/writes to in-memory/localStorage mock arrays matching the exact MySQL schema.
  * When `USE_MOCK_DATA = false`: The app sends `fetch()` requests to the Python Flask backend (`API_BASE`).
* **Strict Schema Alignment:** All form input names and JSON keys must match the backend database columns exactly (`team_id`, `team_name`, `region`, `player_id`, `ign`, `role`, `match_id`, `match_date`, `team1_id`, `team2_id`, `winner_id`, `stat_id`, `kills`, `assists`).

### Target Folder Structure
```text
frontend/
├── index.html          # Main Dashboard & Overview
├── teams.html          # Module 1: Team Management
├── players.html        # Module 2: Player Roster Control
├── matches.html        # Module 3: Match Scheduling & Results
├── analytics.html      # Module 4: Performance Analytics & Reports
├── css/
│   └── style.css       # Global theme, layout, tables, modals, forms
└── js/
    ├── api.js          # Centralized API / Mock Data bridge
    ├── ui.js           # Reusable helpers (toasts, modals, table renderers)
    ├── teams.js        # Module 1 controller
    ├── players.js      # Module 2 controller
    ├── matches.js      # Module 3 controller
    └── analytics.js    # Module 4 controller
```

---

## 2. Phased Development Roadmap

### Phase 1: Foundation, Design System & Mock API Layer
*Goal: Establish the visual shell, navigation, and data abstraction so every module can be built without waiting for the backend.*

- [ ] **Global Layout & Navigation:** Build a responsive sidebar/top navigation bar linking `Dashboard`, `Teams`, `Players`, `Matches`, and `Analytics`, with active-page highlighting.
- [ ] **Design System (`css/style.css`):** Define CSS variables for colors, spacing, typography, dark cards, styled data tables, primary/danger buttons, and form inputs.
- [ ] **Reusable UI Utilities (`js/ui.js`):**
  - Toast notification banner for `[SUCCESS]` and `[ERROR]` feedback.
  - Confirmation modal before any `DELETE` action.
  - Empty-state placeholder component when a table has 0 rows.
- [ ] **Centralized Data Bridge (`js/api.js`):**
  - Define `const USE_MOCK_DATA = true;` and `const API_BASE = "http://127.0.0.1:5000/api";`.
  - Seed realistic mock arrays for `teams`, `players`, `matches`, and `player_stats` so all pages render live-looking data immediately.
- [ ] **Overview Dashboard (`index.html`):** Display 4 summary KPI cards (Total Teams, Total Players, Scheduled Matches, Logged Stat Entries) and a "Recent Matches" preview table.

---

### Phase 2: Module 1 — Team Management (`teams.html`)
*Goal: Full CRUD interface for registered esports organizations (`teams` table).*

- [ ] **Squad Directory Table:** Display all teams sorted by `team_id` with columns: `Team ID`, `Team Name`, `Region`, and `Actions` (Edit / Delete).
- [ ] **Register New Team Form:**
  - Inputs: `team_id` (integer), `team_name` (non-empty text), `region` (dropdown/text e.g., `NA`, `EU`, `APAC`, `KR`).
  - Client-side validation to prevent empty fields or duplicate `team_id`.
- [ ] **Update Team Modal:** Allow editing `team_name` and/or `region` for an existing `team_id`, pre-filling current values.
- [ ] **Delete Team Action:** Trigger confirmation modal and display a clear error toast if the backend rejects deletion due to foreign key constraints (active players assigned to the team).

---

### Phase 3: Module 2 — Player Roster Control (`players.html`)
*Goal: Manage competitor profiles, IGN search, and inter-team transfers (`players` table).*

- [ ] **Player Roster Table:** Display `Player ID`, `IGN`, `Role`, `Team` (showing readable `team_name` + `team_id`), and `Actions`.
- [ ] **Live IGN Search Bar:** Filter players by partial, case-insensitive `ign` match (wired to `GET /api/players?ign=...` in API mode).
- [ ] **Enroll New Player Form:**
  - Inputs: `player_id` (int), `ign` (non-empty text), `role` (e.g., `Duelist`, `Controller`, `IGL`, `Sentinel`), and a **Team `<select>` dropdown** populated dynamically from `teams` (displays `team_name`, submits `team_id`).
- [ ] **Update Role / Transfer Team Modal:**
  - Allow changing a player's `role` and/or transferring them to a different `team_id` via dropdown.
- [ ] **Delete Player Action:** Remove player record with confirmation dialog.

---

### Phase 4: Module 3 — Match Scheduling & Results (`matches.html`)
*Goal: Schedule tournament fixtures and record verified winners (`matches` table).*

- [ ] **Fixtures & Results Table:** Display `Match ID`, `Date (YYYY-MM-DD)`, `Team 1`, `Team 2`, `Winner` (show a subtle `TBD` badge when `winner_id` is `null`), and `Actions`.
- [ ] **Schedule New Match Form:**
  - Inputs: `match_id` (int), `match_date` (`<input type="date">`), `team1_id` (`<select>`), and `team2_id` (`<select>`).
  - **UI Validation Rule:** Automatically disable or reject selecting the same team for both `team1_id` and `team2_id`.
- [ ] **Record / Update Match Winner Modal:**
  - Restrict the winner `<select>` dropdown strictly to **Team 1** or **Team 2** of that specific match (mirroring backend validation).
- [ ] **Delete Match Action:** Remove a scheduled or completed fixture with confirmation.

---

### Phase 5: Module 4 — Performance Analytics & Reports (`analytics.html`)
*Goal: Log post-match player metrics and render multi-table reports (`player_stats` + `NATURAL JOIN` views).*

- [ ] **Log Post-Match Stats Form:**
  - Inputs: `stat_id` (int), `player_id` (searchable `<select>` showing `IGN`), `match_id` (`<select>` showing `Match ID & Date`), `kills` (int $\ge 0$), `assists` (int $\ge 0$).
  - Enforce non-negative integer validation on `kills` and `assists`.
- [ ] **Edit Inaccurate Stats Modal:** Allow updating `kills` and `assists` for an existing `stat_id`.
- [ ] **Tabbed Cross-Table Reports Section:**
  1. **Tab 1 — Roster & Teams Report:** Columns `Player ID`, `IGN`, `Role`, `Team ID`, `Team Name`, `Region`.
  2. **Tab 2 — Match Stats & IGNs Report:** Columns `Stat ID`, `Match ID`, `Player ID`, `IGN`, `Role`, `Kills`, `Assists` (sorted by `match_id`, `kills DESC`).
  3. **Tab 3 — Career Leaderboard:** Columns `Rank`, `Player ID`, `IGN`, `Team Name`, `Matches Played`, `Total Kills`, `Total Assists` (sorted by `total_kills DESC, total_assists DESC`).

---

### Phase 6: Future Backend API Integration & Hosting Readiness
*Goal: Flip from mock data to the live Python/MySQL backend with zero UI refactoring.*

- [ ] **Switch Data Source:** Set `USE_MOCK_DATA = false` in `js/api.js`.
- [ ] **Verify Endpoint Contract:** Ensure `js/api.js` matches the Flask routes exposed in `backend/main.py`:

| Module | Method & Endpoint | Request Payload / Query |
| :--- | :--- | :--- |
| **Teams** | `GET /api/teams` | — |
| | `POST /api/teams` | `{ team_id, team_name, region }` |
| | `PUT /api/teams/:id` | `{ team_name, region }` |
| | `DELETE /api/teams/:id` | — |
| **Players** | `GET /api/players?ign=` | Optional `ign` query string |
| | `POST /api/players` | `{ player_id, ign, role, team_id }` |
| | `PUT /api/players/:id` | `{ role, team_id }` |
| | `DELETE /api/players/:id` | — |
| **Matches** | `GET /api/matches` | — |
| | `POST /api/matches` | `{ match_id, match_date, team1_id, team2_id }` |
| | `PUT /api/matches/:id/winner` | `{ winner_id }` |
| | `DELETE /api/matches/:id` | — |
| **Analytics** | `POST /api/stats` | `{ stat_id, player_id, match_id, kills, assists }` |
| | `PUT /api/stats/:id` | `{ kills, assists }` |
| | `GET /api/reports/roster` | `players NATURAL JOIN teams` |
| | `GET /api/reports/match-stats` | `player_stats NATURAL JOIN players` |
| | `GET /api/reports/leaderboard` | Aggregated career totals |

- [ ] **Error & Loading States:** Display loading spinners during `fetch()` calls and surface backend HTTP `400`/`404`/`500` error messages directly in the UI toast.
- [ ] **Environment Flexibility:** Keep `API_BASE` configurable in one place (`http://127.0.0.1:5000/api` for local testing, `/api` when deployed under the same domain).

---

## 3. Instructions for Antigravity Agent
When generating or editing frontend code for this project:
1. Build **one phase at a time** and verify all forms, tables, and validations work in `USE_MOCK_DATA = true` mode before moving to the next phase.
2. Never hardcode `http://localhost:5000` inside individual page scripts—always import helper functions from `js/api.js`.
3. Never require users to type raw Foreign Key IDs when a `<select>` dropdown with human-readable names (`team_name`, `ign`) can be used.