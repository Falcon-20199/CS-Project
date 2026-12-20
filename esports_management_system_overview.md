# Esports Management & Analytics System

## 1. Project Overview
The **Esports Management & Analytics System** is a web-based platform designed to organize, track, and evaluate competitive esports tournaments, teams, players, and match statistics. Instead of relying on scattered spreadsheets or manual calculations, the platform centralizes tournament operations into a single interactive dashboard—automatically transforming raw match results into live player performance ratings.

---

## 2. Core Objectives
* **Centralized Tournament Operations:** Maintain structured records for participating teams, active player rosters, scheduled matches, and post-match statistics.
* **Real-Time Roster & Match Management:** Allow administrators or tournament organizers to seamlessly add, view, search, update, and remove records through an intuitive web interface.
* **Automated Performance Evaluation:** Eliminate manual rating calculations by automatically computing and updating each player's overall performance score whenever match statistics are recorded, edited, or removed.
* **Data Integrity & Reliability:** Ensure teams, players, matches, and statistics remain accurately linked so historical match data and player records stay consistent.

---

## 3. System Modules & Features

### A. Team Management
* **Roster Directory:** View all registered esports teams along with their regional affiliations and assigned coaches.
* **Team Administration:** Register new teams entering a tournament, update team details (such as region transfers or coaching changes), and remove inactive teams when no longer tied to active rosters or matches.
* **Quick Search:** Filter teams rapidly by name on the frontend for fast lookup during tournament administration.

### B. Player Management
* **Player Profiles:** Maintain individual player profiles featuring unique identifiers, in-game tags (`tag_name`), real names, and current team assignments.
* **Transfer & Roster Updates:** Easily reassign players to new teams, update player tags, or add incoming rookies to existing squads.
* **Team Linkage:** Every player is directly linked to their parent organization, keeping team rosters accurate across all tournaments.

### C. Match & Tournament Scheduling
* **Match Center:** Track competitive fixtures across tournaments, recording the tournament name, match date, and the two competing teams.
* **Schedule Maintenance:** Log upcoming or completed matches, adjust match dates or matchups if schedules shift, and remove cancelled fixtures.

### D. Match Statistics Tracking
* **Detailed Box Scores:** Record individual player performance for every match played, capturing core competitive metrics:
  * **Combat Metrics:** Kills, Deaths, and Assists
  * **Impact Metrics:** Total Damage Dealt (`dmg`), Match MVP awards (`mvp`), and Ace rounds (`aces`)
* **Stat Corrections:** Edit post-match numbers if official stat adjustments occur, or remove erroneous stat entries.

---

## 4. Automated Performance Score Engine
A standout feature of the platform is its **live player rating system**, which eliminates the need to manually update leaderboards or calculate player rankings.

### What It Does
* **Automatic Synchronization:** Whenever a player's match statistics are **added**, **updated**, or **deleted**, the system immediately recalculates that player's cumulative performance across all recorded matches and updates their official rating.
* **Balanced Multi-Metric Evaluation:** Rather than judging players on kills alone, the performance score weighs multiple aspects of competitive play:
  * **Kill-to-Death Efficiency:** Rewards strong survival and fragging consistency while safely handling deathless performances.
  * **Teamplay & Utility:** Credits assists to recognize supportive playmakers.
  * **Raw Output:** Factors in total damage dealt across matches.
  * **Clutch & High-Impact Moments:** Grants bonus weight for Match MVPs and Aces.
* **Live Leaderboard Readiness:** Because ratings stay synchronized automatically behind the scenes, the platform can always display up-to-date player rankings without manual intervention.

---

## 5. End-to-End User Workflow
1. **Setup Organizations & Rosters:** Organizers register competing teams and assign players to their respective squads.
2. **Schedule Matches:** Fixtures are logged under their tournament name with scheduled dates and competing teams.
3. **Log Post-Match Stats:** After each match concludes, administrators enter each participant's kills, deaths, assists, damage, MVPs, and aces.
4. **Instant Rating Updates:** Upon saving match stats, the system automatically recalculates each player's overall performance score and updates the ratings table in real time.
5. **Review & Manage:** Organizers can search rosters, review match histories, inspect individual box scores, or edit past entries with confidence that player ratings will adjust automatically.