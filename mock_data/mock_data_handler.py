"""
Mock Data Handler for Esports Management System
================================================
Isolated mock data fallback layer - used only when MySQL is unavailable.
This module is separate from the main practice.py logic.
"""

import os
import json

# Path to mock data directory
MOCK_DATA_DIR = os.path.join(os.path.dirname(__file__))

# Cache for mock data
_mock_cache = {}

def load_mock_data(filename):
    """Load mock data from JSON file with caching"""
    if filename not in _mock_cache:
        filepath = os.path.join(MOCK_DATA_DIR, filename)
        try:
            with open(filepath, 'r', encoding='utf-8') as f:
                _mock_cache[filename] = json.load(f)
        except (FileNotFoundError, json.JSONDecodeError):
            _mock_cache[filename] = []
    return _mock_cache[filename]

def save_mock_data(filename, data):
    """Save mock data to JSON file"""
    filepath = os.path.join(MOCK_DATA_DIR, filename)
    with open(filepath, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2)

# ============================================================================
# TEAMS
# ============================================================================
def mock_show_teams():
    return load_mock_data('teams.json')

def mock_add_team(team_id, team_name, region, coach_name):
    teams = load_mock_data('teams.json')
    teams.append({"team_id": team_id, "team_name": team_name, "region": region, "coach_name": coach_name})
    save_mock_data('teams.json', teams)
    return True

def mock_update_team(team_id, team_name, region, coach_name):
    teams = load_mock_data('teams.json')
    for t in teams:
        if t['team_id'] == team_id:
            t['team_name'] = team_name
            t['region'] = region
            t['coach_name'] = coach_name
            save_mock_data('teams.json', teams)
            return True
    return False

def mock_delete_team(team_id):
    teams = load_mock_data('teams.json')
    for i, t in enumerate(teams):
        if t['team_id'] == team_id:
            teams.pop(i)
            save_mock_data('teams.json', teams)
            return True
    return False

# ============================================================================
# PLAYERS
# ============================================================================
def mock_show_players():
    return load_mock_data('players.json')

def mock_add_player(player_id, tag_name, real_name, team_id):
    players = load_mock_data('players.json')
    players.append({"player_id": player_id, "tag_name": tag_name, "real_name": real_name, "team_id": team_id})
    save_mock_data('players.json', players)
    return True

def mock_update_player(player_id, tag_name, real_name, team_id):
    players = load_mock_data('players.json')
    for p in players:
        if p['player_id'] == player_id:
            p['tag_name'] = tag_name
            p['real_name'] = real_name
            p['team_id'] = team_id
            save_mock_data('players.json', players)
            return True
    return False

def mock_delete_player(player_id):
    players = load_mock_data('players.json')
    for i, p in enumerate(players):
        if p['player_id'] == player_id:
            players.pop(i)
            save_mock_data('players.json', players)
            return True
    return False

# ============================================================================
# MATCHES
# ============================================================================
def mock_show_matches():
    return load_mock_data('matches.json')

def mock_add_match(match_id, tour_name, match_date, team1_id, team2_id, team1_score=None, team2_score=None, winner_team_id=None, status=None):
    matches = load_mock_data('matches.json')
    match = {
        "match_id": match_id,
        "tour_name": tour_name,
        "match_date": match_date,
        "team1_id": team1_id,
        "team2_id": team2_id,
        "team1_score": team1_score if team1_score is not None else 0,
        "team2_score": team2_score if team2_score is not None else 0,
        "winner_id": winner_team_id,
        "status": status if status is not None else 'SCHEDULED'
    }
    matches.append(match)
    save_mock_data('matches.json', matches)
    return True

def mock_update_match_result(match_id, team1_score, team2_score, winner_team_id, status):
    matches = load_mock_data('matches.json')
    for m in matches:
        if m['match_id'] == match_id:
            m['team1_score'] = team1_score
            m['team2_score'] = team2_score
            m['winner_id'] = winner_team_id
            m['status'] = status
            save_mock_data('matches.json', matches)
            return True
    return False

def mock_delete_match(match_id):
    matches = load_mock_data('matches.json')
    for i, m in enumerate(matches):
        if m['match_id'] == match_id:
            matches.pop(i)
            save_mock_data('matches.json', matches)
            return True
    return False

# ============================================================================
# PLAYER STATS
# ============================================================================
def mock_show_player_stats():
    return load_mock_data('player_stats.json')

def mock_add_player_stat(stat_id, match_id, player_id, kills, deaths, assists, dmg, mvp, aces):
    stats = load_mock_data('player_stats.json')
    stats.append({
        "stat_id": stat_id,
        "match_id": match_id,
        "player_id": player_id,
        "kills": kills,
        "deaths": deaths,
        "assists": assists,
        "dmg": dmg,
        "mvp": mvp,
        "aces": aces
    })
    save_mock_data('player_stats.json', stats)
    mock_calculate_perf_score()
    return True

def mock_update_player_stat(stat_id, kills, deaths, assists, dmg, mvp, aces):
    stats = load_mock_data('player_stats.json')
    for s in stats:
        if s['stat_id'] == stat_id:
            s['kills'] = kills
            s['deaths'] = deaths
            s['assists'] = assists
            s['dmg'] = dmg
            s['mvp'] = mvp
            s['aces'] = aces
            save_mock_data('player_stats.json', stats)
            mock_calculate_perf_score()
            return True
    return False

def mock_delete_player_stat(stat_id):
    stats = load_mock_data('player_stats.json')
    for i, s in enumerate(stats):
        if s['stat_id'] == stat_id:
            stats.pop(i)
            save_mock_data('player_stats.json', stats)
            mock_calculate_perf_score()
            return True
    return False

# ============================================================================
# REPORTS
# ============================================================================
def mock_calculate_perf_score():
    """Calculate performance scores from mock data and save to player_ratings.json"""
    player_stats = load_mock_data('player_stats.json')

    player_aggregates = {}
    for s in player_stats:
        pid = s['player_id']
        if pid not in player_aggregates:
            player_aggregates[pid] = {
                'matches_played': 0,
                'total_kills': 0,
                'total_deaths': 0,
                'total_assists': 0,
                'total_dmg': 0,
                'total_mvp': 0,
                'total_aces': 0
            }
        agg = player_aggregates[pid]
        agg['matches_played'] += 1
        agg['total_kills'] += s['kills']
        agg['total_deaths'] += s['deaths']
        agg['total_assists'] += s['assists']
        agg['total_dmg'] += s['dmg']
        agg['total_mvp'] += s['mvp']
        agg['total_aces'] += s['aces']

    ratings = []
    rating_id = 1
    for pid, agg in player_aggregates.items():
        matches_played = agg['matches_played']
        kd_ratio = round(float(agg['total_kills']) / float(agg['total_deaths']), 2) if agg['total_deaths'] > 0 else round(float(agg['total_kills']) / float(matches_played), 2)
        avg_dmg = round(float(agg['total_dmg']) / float(matches_played), 2)
        avg_assists = float(agg['total_assists']) / float(matches_played)
        avg_mvp = float(agg['total_mvp']) / float(matches_played)
        avg_aces = float(agg['total_aces']) / float(matches_played)

        perf_score = round(
            kd_ratio * 100
            + avg_assists * 2
            + avg_dmg * 0.01
            + avg_mvp * 25
            + avg_aces * 15, 2
        )

        ratings.append({
            "rating_id": rating_id,
            "player_id": pid,
            "matches_played": matches_played,
            "kd_ratio": kd_ratio,
            "avg_dmg": avg_dmg,
            "perf_score": perf_score
        })
        rating_id += 1

    ratings.sort(key=lambda x: x['perf_score'], reverse=True)
    for i, r in enumerate(ratings):
        r['rating_id'] = i + 1

    save_mock_data('player_ratings.json', ratings)
    return True

def mock_show_leaderboard():
    ratings = load_mock_data('player_ratings.json')
    players = load_mock_data('players.json')
    teams = load_mock_data('teams.json')

    player_map = {p['player_id']: p for p in players}
    team_map = {t['team_id']: t for t in teams}

    result = []
    for r in ratings:
        p = player_map.get(r['player_id'])
        if not p:
            continue
        t = team_map.get(p['team_id'])
        if not t:
            continue
        result.append((
            p['player_id'],
            p['tag_name'],
            p['real_name'],
            t['team_id'],
            t['team_name'],
            t['region'],
            r['matches_played'],
            r['kd_ratio'],
            r['avg_dmg'],
            r['perf_score']
        ))
    return result

def mock_get_roster_report():
    players = load_mock_data('players.json')
    teams = load_mock_data('teams.json')
    team_map = {t['team_id']: t for t in teams}

    result = []
    for p in players:
        t = team_map.get(p['team_id'])
        if t:
            result.append((
                p['player_id'],
                p['tag_name'],
                t['team_id'],
                t['team_name'],
                t['region']
            ))
    return result

def mock_get_stats_by_match(match_id=None):
    player_stats = load_mock_data('player_stats.json')
    players = load_mock_data('players.json')
    player_map = {p['player_id']: p for p in players}

    if match_id is not None:
        player_stats = [s for s in player_stats if s['match_id'] == match_id]

    result = []
    for s in player_stats:
        p = player_map.get(s['player_id'])
        if p:
            result.append((
                s['stat_id'],
                s['match_id'],
                s['player_id'],
                p['tag_name'],
                s['kills'],
                s['assists']
            ))
    result.sort(key=lambda x: (x[1], -x[4]))
    return result

def mock_get_leaderboard_report():
    player_stats = load_mock_data('player_stats.json')
    players = load_mock_data('players.json')
    teams = load_mock_data('teams.json')

    player_map = {p['player_id']: p for p in players}
    team_map = {t['team_id']: t for t in teams}

    agg = {}
    for s in player_stats:
        pid = s['player_id']
        if pid not in agg:
            agg[pid] = {'total_kills': 0, 'total_assists': 0, 'total_aces': 0, 'matches_played': 0}
        agg[pid]['total_kills'] += s['kills']
        agg[pid]['total_assists'] += s['assists']
        agg[pid]['total_aces'] += s['aces']
        agg[pid]['matches_played'] += 1

    result = []
    for pid, a in agg.items():
        p = player_map.get(pid)
        if not p:
            continue
        t = team_map.get(p['team_id'])
        if not t:
            continue
        result.append((
            p['player_id'],
            p['tag_name'],
            t['team_name'],
            a['matches_played'],
            a['total_kills'],
            a['total_assists']
        ))
    result.sort(key=lambda x: (-x[4], -x[5]))
    return result

def mock_get_pending_stats_report():
    matches = load_mock_data('matches.json')
    players = load_mock_data('players.json')
    player_stats = load_mock_data('player_stats.json')

    existing_stats = set((s['match_id'], s['player_id']) for s in player_stats)

    completed_matches = [m for m in matches if m['winner_id'] is not None and m['team1_score'] is not None and m['team2_score'] is not None]
    completed_match_ids = {m['match_id'] for m in completed_matches}

    pending_count = 0
    pending_match_ids = set()

    for match in completed_matches:
        team1_players = [p['player_id'] for p in players if p['team_id'] == match['team1_id']]
        team2_players = [p['player_id'] for p in players if p['team_id'] == match['team2_id']]
        match_players = set(team1_players + team2_players)

        for pid in match_players:
            if (match['match_id'], pid) not in existing_stats:
                pending_count += 1
                pending_match_ids.add(match['match_id'])

    return (pending_count, len(pending_match_ids), len(completed_matches))