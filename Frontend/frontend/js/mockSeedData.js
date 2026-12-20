/**
 * Seed data for standalone mock-data mode.
 * Mirrors mock_data/*.json from the backend, normalized to the shapes
 * expected by api.js mock store:
 *   teams:        { team_id, team_name, region, coach_name? }
 *   players:      { player_id, ign, real_name, team_id }   (ign from tag_name)
 *   matches:      { match_id, tour_name, match_date, team1_id, team2_id, team1_score, team2_score, winner_id, status? }
 *   player_stats: { stat_id, match_id, player_id, kills, deaths, assists, dmg, mvp, aces }
 *
 * No backend / cloud SQL required. Loaded once into localStorage on first use.
 */

export const MOCK_TEAMS = [
  { team_id: 101, team_name: "LOUD", region: "Americas", coach_name: "Bruno Garcia" },
  { team_id: 102, team_name: "NRG", region: "Americas", coach_name: "Bonkar Rench" },
  { team_id: 103, team_name: "EDG", region: "China", coach_name: "Autumn" },
  { team_id: 104, team_name: "GE", region: "Pacific", coach_name: "Platoon" },
  { team_id: 105, team_name: "FNATIC", region: "EMEA", coach_name: "Elmapuddy" },
  { team_id: 106, team_name: "SENTINELS", region: "Americas", coach_name: "Kaplan" },
  { team_id: 107, team_name: "T1", region: "EMEA", coach_name: "kim dong-gun" },
];

export const MOCK_PLAYERS = [
  { player_id: 201, ign: "Falcon", real_name: "Robin", team_id: 101 },
  { player_id: 202, ign: "Victor", real_name: "Vinay", team_id: 101 },
  { player_id: 203, ign: "Less", real_name: "Felipe", team_id: 101 },
  { player_id: 204, ign: "Saadhak", real_name: "Matias", team_id: 101 },
  { player_id: 205, ign: "Cauanzin", real_name: "Cauan", team_id: 101 },
  { player_id: 206, ign: "Something", real_name: "Abhishek", team_id: 102 },
  { player_id: 207, ign: "Jampi", real_name: "Jon", team_id: 102 },
  { player_id: 208, ign: "Ethan", real_name: "Ethan", team_id: 102 },
  { player_id: 209, ign: "Crashies", real_name: "Austin", team_id: 102 },
  { player_id: 210, ign: "S0m", real_name: "Sam", team_id: 102 },
  { player_id: 211, ign: "Erde", real_name: "Ram Altman", team_id: 103 },
  { player_id: 212, ign: "Reflex", real_name: "Nikhil", team_id: 103 },
  { player_id: 213, ign: "ZmjjKK", real_name: "Zheng", team_id: 103 },
  { player_id: 214, ign: "CHICHOO", real_name: "Wan", team_id: 103 },
  { player_id: 215, ign: "Smoggy", real_name: "Zhang", team_id: 103 },
  { player_id: 216, ign: "Xavier", real_name: "Vinod", team_id: 104 },
  { player_id: 217, ign: "Jingg", real_name: "Chad", team_id: 104 },
  { player_id: 218, ign: "SkRossi", real_name: "Ganesh", team_id: 104 },
  { player_id: 219, ign: "Lightning", real_name: "Abhirup", team_id: 104 },
  { player_id: 220, ign: "Texture", real_name: "Kim", team_id: 104 },
  { player_id: 221, ign: "Derke", real_name: "Nikita", team_id: 105 },
  { player_id: 222, ign: "Boaster", real_name: "Jake", team_id: 105 },
  { player_id: 223, ign: "Alfajer", real_name: "Emir", team_id: 105 },
  { player_id: 224, ign: "Chronicle", real_name: "Timofey", team_id: 105 },
  { player_id: 225, ign: "Leo", real_name: "Leo", team_id: 105 },
  { player_id: 226, ign: "TenZ", real_name: "Tyson", team_id: 106 },
  { player_id: 227, ign: "Zekken", real_name: "Zachary", team_id: 106 },
  { player_id: 228, ign: "Sacy", real_name: "Gustavo", team_id: 106 },
  { player_id: 229, ign: "Johnqt", real_name: "Mohamed", team_id: 106 },
  { player_id: 230, ign: "Zellsis", real_name: "Jordan", team_id: 106 },
  { player_id: 231, ign: "Shadow", real_name: "Mayank", team_id: 107 },
  { player_id: 232, ign: "Munchkin", real_name: "Anay", team_id: 107 },
  { player_id: 233, ign: "stax", real_name: "Riyan", team_id: 107 },
  { player_id: 234, ign: "meteor", real_name: "jun-syaung", team_id: 107 },
  { player_id: 235, ign: "buzz", real_name: "Ned", team_id: 107 },
];

export const MOCK_MATCHES = [
  { match_id: 301, tour_name: "VCT Americas Kickoff", match_date: "2026-12-04 18:00:00", team1_id: 101, team2_id: 102, team1_score: 13, team2_score: 8, winner_id: 101, status: "Completed" },
  { match_id: 302, tour_name: "VCT Pacific vs China", match_date: "2026-12-06 19:30:00", team1_id: 103, team2_id: 104, team1_score: 13, team2_score: 8, winner_id: 103, status: "Completed" },
  { match_id: 303, tour_name: "VCT Masters Clash", match_date: "2026-12-08 20:00:00", team1_id: 105, team2_id: 106, team1_score: 11, team2_score: 13, winner_id: 106, status: "Completed" },
  { match_id: 304, tour_name: "VCT Upper Semifinal", match_date: "2026-12-15 18:00:00", team1_id: 101, team2_id: 103, team1_score: 13, team2_score: 6, winner_id: 101, status: "Completed" },
  { match_id: 305, tour_name: "TBD", match_date: "2026-12-16 09:00:00", team1_id: 102, team2_id: 105, team1_score: 0, team2_score: 0, winner_id: null, status: "SCHEDULED" },
  { match_id: 306, tour_name: "TBD", match_date: "2026-12-16 18:00:00", team1_id: 103, team2_id: 107, team1_score: 0, team2_score: 0, winner_id: null, status: "SCHEDULED" },
];

export const MOCK_STATS = [
  { stat_id: 401, match_id: 301, player_id: 201, kills: 26, deaths: 15, assists: 6, dmg: 3920, mvp: 1, aces: 1 },
  { stat_id: 402, match_id: 301, player_id: 202, kills: 18, deaths: 16, assists: 11, dmg: 2740, mvp: 0, aces: 0 },
  { stat_id: 403, match_id: 301, player_id: 203, kills: 22, deaths: 14, assists: 5, dmg: 3310, mvp: 0, aces: 0 },
  { stat_id: 404, match_id: 301, player_id: 204, kills: 15, deaths: 17, assists: 14, dmg: 2410, mvp: 0, aces: 0 },
  { stat_id: 405, match_id: 301, player_id: 205, kills: 19, deaths: 16, assists: 9, dmg: 2890, mvp: 0, aces: 0 },
  { stat_id: 406, match_id: 301, player_id: 206, kills: 24, deaths: 18, assists: 4, dmg: 3650, mvp: 0, aces: 1 },
  { stat_id: 407, match_id: 301, player_id: 207, kills: 17, deaths: 19, assists: 8, dmg: 2480, mvp: 0, aces: 0 },
  { stat_id: 408, match_id: 301, player_id: 208, kills: 17, deaths: 18, assists: 12, dmg: 2620, mvp: 0, aces: 0 },
  { stat_id: 409, match_id: 301, player_id: 209, kills: 14, deaths: 17, assists: 10, dmg: 2210, mvp: 0, aces: 0 },
  { stat_id: 410, match_id: 301, player_id: 210, kills: 19, deaths: 18, assists: 7, dmg: 2940, mvp: 0, aces: 0 },
  { stat_id: 411, match_id: 302, player_id: 211, kills: 21, deaths: 14, assists: 8, dmg: 3240, mvp: 0, aces: 0 },
  { stat_id: 412, match_id: 302, player_id: 212, kills: 18, deaths: 15, assists: 7, dmg: 2790, mvp: 0, aces: 0 },
  { stat_id: 413, match_id: 302, player_id: 213, kills: 28, deaths: 14, assists: 5, dmg: 4280, mvp: 1, aces: 1 },
  { stat_id: 414, match_id: 302, player_id: 214, kills: 17, deaths: 13, assists: 11, dmg: 2650, mvp: 0, aces: 0 },
  { stat_id: 415, match_id: 302, player_id: 215, kills: 20, deaths: 15, assists: 9, dmg: 3010, mvp: 0, aces: 0 },
  { stat_id: 416, match_id: 302, player_id: 216, kills: 15, deaths: 18, assists: 8, dmg: 2340, mvp: 0, aces: 0 },
  { stat_id: 417, match_id: 302, player_id: 217, kills: 22, deaths: 17, assists: 4, dmg: 3410, mvp: 0, aces: 1 },
  { stat_id: 418, match_id: 302, player_id: 218, kills: 19, deaths: 18, assists: 6, dmg: 2960, mvp: 0, aces: 0 },
  { stat_id: 419, match_id: 302, player_id: 219, kills: 13, deaths: 19, assists: 11, dmg: 2120, mvp: 0, aces: 0 },
  { stat_id: 420, match_id: 302, player_id: 220, kills: 17, deaths: 17, assists: 7, dmg: 2680, mvp: 0, aces: 0 },
  { stat_id: 421, match_id: 303, player_id: 221, kills: 23, deaths: 18, assists: 5, dmg: 3560, mvp: 0, aces: 0 },
  { stat_id: 422, match_id: 303, player_id: 222, kills: 14, deaths: 19, assists: 13, dmg: 2190, mvp: 0, aces: 0 },
  { stat_id: 423, match_id: 303, player_id: 223, kills: 21, deaths: 16, assists: 6, dmg: 3290, mvp: 0, aces: 1 },
  { stat_id: 424, match_id: 303, player_id: 224, kills: 18, deaths: 17, assists: 10, dmg: 2810, mvp: 0, aces: 0 },
  { stat_id: 425, match_id: 303, player_id: 225, kills: 19, deaths: 15, assists: 12, dmg: 2970, mvp: 0, aces: 0 },
  { stat_id: 426, match_id: 303, player_id: 226, kills: 25, deaths: 16, assists: 8, dmg: 3890, mvp: 0, aces: 1 },
  { stat_id: 427, match_id: 303, player_id: 227, kills: 27, deaths: 16, assists: 6, dmg: 4150, mvp: 1, aces: 0 },
  { stat_id: 428, match_id: 303, player_id: 228, kills: 16, deaths: 17, assists: 14, dmg: 2540, mvp: 0, aces: 0 },
  { stat_id: 429, match_id: 303, player_id: 229, kills: 17, deaths: 16, assists: 11, dmg: 2670, mvp: 0, aces: 0 },
  { stat_id: 430, match_id: 303, player_id: 230, kills: 18, deaths: 18, assists: 9, dmg: 2830, mvp: 0, aces: 0 },
  { stat_id: 431, match_id: 304, player_id: 201, kills: 15, deaths: 17, assists: 11, dmg: 3658, mvp: 0, aces: 0 },
  { stat_id: 432, match_id: 304, player_id: 202, kills: 22, deaths: 15, assists: 8, dmg: 3995, mvp: 1, aces: 0 },
  { stat_id: 433, match_id: 304, player_id: 203, kills: 11, deaths: 13, assists: 9, dmg: 2836, mvp: 0, aces: 0 },
  { stat_id: 434, match_id: 304, player_id: 204, kills: 15, deaths: 15, assists: 5, dmg: 3074, mvp: 0, aces: 0 },
  { stat_id: 435, match_id: 304, player_id: 205, kills: 19, deaths: 14, assists: 7, dmg: 3386, mvp: 0, aces: 0 },
  { stat_id: 436, match_id: 304, player_id: 212, kills: 29, deaths: 20, assists: 3, dmg: 4009, mvp: 1, aces: 1 },
  { stat_id: 437, match_id: 304, player_id: 211, kills: 22, deaths: 14, assists: 5, dmg: 4001, mvp: 0, aces: 0 },
  { stat_id: 438, match_id: 304, player_id: 213, kills: 17, deaths: 12, assists: 9, dmg: 3548, mvp: 0, aces: 0 },
  { stat_id: 439, match_id: 304, player_id: 214, kills: 15, deaths: 13, assists: 10, dmg: 3027, mvp: 0, aces: 0 },
  { stat_id: 440, match_id: 304, player_id: 215, kills: 11, deaths: 12, assists: 15, dmg: 2774, mvp: 0, aces: 0 },
];
