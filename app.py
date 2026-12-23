"""
Flask API Layer for Esports Management System
Connects frontend JavaScript to MySQL backend via REST endpoints
Uses practice.py functions with schema adaptations
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import time
import practice

app = Flask(__name__)
CORS(app, max_age=86400)

_DASH_CACHE = {'ts': 0.0, 'payload': None}
_DASH_CACHE_TTL = 10.0

def _invalidate_dash_cache():
    _DASH_CACHE['ts'] = 0.0
    _DASH_CACHE['payload'] = None

@app.after_request
def _auto_invalidate_on_write(response):
    if request.method in ('POST', 'PUT', 'PATCH', 'DELETE') and response.status_code < 400:
        _invalidate_dash_cache()
    return response


# ============================================================================
# Root route
# ============================================================================

@app.route('/', methods=['GET'])
def root():
    """GET / - API info"""
    return jsonify({
        'name': 'Esports Management API',
        'version': '1.0',
        'endpoints': [
            'GET /api/teams',
            'GET /api/players',
            'GET /api/matches',
            'GET /api/reports/roster',
            'GET /api/reports/match-stats',
            'GET /api/reports/leaderboard',
            'GET /api/reports/pending-stats',
        ],
    }), 200


# ============================================================================
# TEAMS API
# ============================================================================

@app.route('/api/teams', methods=['GET'])
def get_teams():
    """GET /api/teams - Return all teams"""
    try:
        teams = practice.show_teams()
    except Exception:
        return jsonify([]), 200

    result = []
    for t in teams:
        # t = (team_id, team_name, region, coach_name)
        result.append({
            'team_id': t[0],
            'team_name': t[1],
            'region': t[2],
            'coach_name': t[3] if len(t) > 3 and t[3] else 'TBD',
        })
    return jsonify(result), 200


@app.route('/api/teams', methods=['POST'])
def create_team():
    """POST /api/teams - Create a new team"""
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No JSON data provided'}), 400

    team_id = data.get('team_id')
    team_name = data.get('team_name')
    region = data.get('region')
    coach_name = str(data.get('coach_name') or 'TBD').strip() or 'TBD'

    result = practice.add_team(team_id, team_name, region, coach_name)
    if result:
        return jsonify({
            'team_id': team_id,
            'team_name': team_name,
            'region': region,
            'coach_name': coach_name,
        }), 201
    return jsonify({'error': 'Failed to create team'}), 400


@app.route('/api/teams/<int:team_id>', methods=['PUT'])
def update_team(team_id):
    """PUT /api/teams/:id - Update team name, region, and coach"""
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No JSON data provided'}), 400

    team_name = data.get('team_name')
    region = data.get('region')
    raw_coach = data.get('coach_name')

    teams = practice.show_teams()
    existing = next((t for t in (teams or []) if t[0] == team_id), None) if teams else None
    existing_coach = existing[3] if existing and len(existing) > 3 and existing[3] else 'TBD'
    coach_name = str(raw_coach).strip() if raw_coach is not None and str(raw_coach).strip() else existing_coach

    result = practice.update_team(team_id, team_name, region, coach_name)
    if result:
        return jsonify({
            'team_id': team_id,
            'team_name': team_name,
            'region': region,
            'coach_name': coach_name,
        }), 200
    if existing and existing[1] == team_name and existing[2] == region and existing[3] == coach_name:
        return jsonify({
            'team_id': team_id,
            'team_name': team_name,
            'region': region,
            'coach_name': coach_name,
        }), 200
    return jsonify({'error': 'Team not found'}), 404


@app.route('/api/teams/<int:team_id>', methods=['DELETE'])
def delete_team(team_id):
    """DELETE /api/teams/:id - Delete a team"""
    result = practice.delete_team(team_id)
    if result:
        return jsonify({'deleted': True, 'team_id': team_id}), 200
    return jsonify({'error': 'Team not found or cannot be deleted (foreign key constraint)'}), 400


# ============================================================================
# PLAYERS API
# ============================================================================

@app.route('/api/players', methods=['GET'])
def get_players():
    """GET /api/players?ign=search - Get all players, optionally filtered by IGN"""
    ign_filter = request.args.get('ign', '')

    try:
        players = practice.show_players()
    except Exception:
        return jsonify([]), 200

    result = []
    for p in players:
        # p = (player_id, tag_name, real_name, team_id)
        result.append({
            'player_id': p[0],
            'ign': p[1],           # tag_name maps to ign
            'role': p[1] if len(p) > 2 else 'DPS',  # Default role from tag_name, or generic
            'team_id': p[3],
            'real_name': p[2] if len(p) > 2 else 'Unknown',
        })

    if ign_filter:
        result = [p for p in result if ign_filter.lower() in p['ign'].lower()]

    return jsonify(sorted(result, key=lambda x: x['player_id'])), 200


@app.route('/api/players', methods=['POST'])
def create_player():
    """POST /api/players - Create a new player"""
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No JSON data provided'}), 400

    player_id = data.get('player_id')
    tag_name = data.get('tag_name', data.get('ign', 'Unknown'))
    real_name = data.get('real_name', 'Unknown')
    team_id = data.get('team_id')

    result = practice.add_player(player_id, tag_name, real_name, team_id)
    if result:
        return jsonify({
            'player_id': player_id,
            'tag_name': tag_name,
            'ign': tag_name,      # Map tag_name -> ign for frontend
            'real_name': real_name,
            'role': tag_name,     # Default role to tag_name
            'team_id': team_id
        }), 201
    return jsonify({'error': 'Failed to create player'}), 400


@app.route('/api/players/<int:player_id>', methods=['PUT'])
def update_player(player_id):
    """PUT /api/players/:id - Update player's role/team (frontend sends role and team_id)"""
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No JSON data provided'}), 400

    # Frontend sends: role, team_id (and optionally tag_name, real_name for full updates)
    role = data.get('role')
    team_id = data.get('team_id')
    tag_name = data.get('tag_name')  # Optional for partial updates
    real_name = data.get('real_name')  # Optional for partial updates

    # Build the update - use existing values if not provided
    players = practice.show_players()

    current_player = next((p for p in players if p[0] == player_id), None)
    if not current_player:
        return jsonify({'error': 'Player not found'}), 404

    # Database: player_id, tag_name, real_name, team_id
    # current_player = (player_id, tag_name, real_name, team_id)
    current_tag_name = current_player[1]

    final_tag_name = tag_name if tag_name is not None else current_tag_name
    final_real_name = real_name if real_name is not None else current_tag_name

    result = practice.update_player(player_id, final_tag_name, final_real_name, team_id)
    if result:
        return jsonify({
            'player_id': player_id,
            'tag_name': final_tag_name,
            'ign': final_tag_name,      # Map ign -> ign for frontend
            'role': role if role is not None else final_tag_name,
            'real_name': final_real_name,
            'team_id': team_id
        }), 200
    return jsonify({'error': 'Player not found or update failed'}), 404


@app.route('/api/players/<int:player_id>', methods=['DELETE'])
def delete_player(player_id):
    """DELETE /api/players/:id - Delete a player"""
    result = practice.delete_player(player_id)
    if result:
        return jsonify({'deleted': True, 'player_id': player_id}), 200
    return jsonify({'error': 'Player not found or cannot be deleted'}), 400


# ============================================================================
# MATCHES API
# ============================================================================

@app.route('/api/matches', methods=['GET'])
def get_matches():
    """GET /api/matches - Return all matches"""
    try:
        matches = practice.show_matches()
    except Exception:
        return jsonify([]), 200

    result = []
    for m in matches:
        # m = (match_id, tour_name, match_date, team1_id, team2_id, team1_score, team2_score, winner_team_id, status)
        result.append({
            'match_id': m[0],
            'tour_name': m[1],
            'match_date': m[2],
            'team1_id': m[3],
            'team2_id': m[4],
            'winner_id': m[7],  # winner_team_id -> winner_id
            'team1_score': m[5],
            'team2_score': m[6],
            'status': m[8] if len(m) > 8 else 'Upcoming',
        })
    return jsonify(result), 200


@app.route('/api/matches', methods=['POST'])
def create_match():
    """POST /api/matches - Create a new match"""
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No JSON data provided'}), 400

    match_id = data.get('match_id')
    match_date = data.get('match_date')
    team1_id = data.get('team1_id')
    team2_id = data.get('team2_id')
    tour_name = data.get('tour_name', 'TBD')

    # practice.add_match expects: match_id, tour_name, match_date, team1_id, team2_id, team1_score, team2_score, winner_team_id, status
    result = practice.add_match(match_id, tour_name, match_date, team1_id, team2_id, 0, 0, None, 'SCHEDULED')
    if result:
        return jsonify({
            'match_id': match_id,
            'tour_name': tour_name,
            'match_date': match_date,
            'team1_id': team1_id,
            'team2_id': team2_id,
            'winner_id': None,
        }), 201
    return jsonify({'error': 'Failed to create match'}), 400


@app.route('/api/matches/<int:match_id>/winner', methods=['PUT'])
def update_match_winner(match_id):
    """PUT /api/matches/:id/winner - Record/update match winner and scores"""
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No JSON data provided'}), 400

    try:
        winner_team_id = int(data.get('winner_id'))
    except (TypeError, ValueError):
        return jsonify({'error': 'Valid winner_id is required'}), 400

    try:
        matches = practice.show_matches()
    except Exception:
        return jsonify({'error': 'Match not found'}), 404

    match = next((m for m in matches if m[0] == match_id), None)
    if not match:
        return jsonify({'error': 'Match not found'}), 404

    if winner_team_id not in (match[3], match[4]):
        return jsonify({'error': 'Winner must be one of the participating teams'}), 400

    raw_t1_score = data.get('team1_score')
    raw_t2_score = data.get('team2_score')
    try:
        team1_score = int(raw_t1_score) if raw_t1_score is not None and str(raw_t1_score).strip() != '' else int(match[5] or 0)
        team2_score = int(raw_t2_score) if raw_t2_score is not None and str(raw_t2_score).strip() != '' else int(match[6] or 0)
    except (TypeError, ValueError):
        return jsonify({'error': 'Scores must be valid non-negative integers'}), 400

    if team1_score < 0 or team2_score < 0:
        return jsonify({'error': 'Scores must be non-negative integers'}), 400

    status = 'Completed'
    if (
        match[5] == team1_score
        and match[6] == team2_score
        and match[7] == winner_team_id
        and match[8] == status
    ):
        result = True
    else:
        result = practice.update_match_result(match_id, team1_score, team2_score, winner_team_id, status)

    if result:
        updated_matches = practice.show_matches()
        updated = next((m for m in updated_matches if m[0] == match_id), None)
        if updated:
            return jsonify({
                'match_id': updated[0],
                'tour_name': updated[1],
                'match_date': updated[2],
                'team1_id': updated[3],
                'team2_id': updated[4],
                'winner_id': updated[7],
                'team1_score': updated[5],
                'team2_score': updated[6],
                'status': updated[8] if len(updated) > 8 else 'Completed',
            }), 200

    return jsonify({'error': 'Failed to update match winner'}), 400


@app.route('/api/matches/<int:match_id>', methods=['DELETE'])
def delete_match_route(match_id):
    """DELETE /api/matches/:id - Delete a match"""
    result = practice.delete_match(match_id)
    if result:
        return jsonify({'deleted': True, 'match_id': match_id}), 200
    return jsonify({'error': 'Match not found or cannot be deleted'}), 400


# ============================================================================
# STATS API
# ============================================================================

@app.route('/api/stats', methods=['POST'])
def create_stat():
    """POST /api/stats - Add player stats for a match"""
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No JSON data provided'}), 400

    stat_id = data.get('stat_id')
    player_id = data.get('player_id')
    match_id = data.get('match_id')
    kills = data.get('kills')
    assists = data.get('assists')
    deaths = data.get('deaths', 0)
    dmg = data.get('dmg', 0)
    mvp = data.get('mvp', 0)
    aces = data.get('aces', 0)

    result = practice.add_player_stat(stat_id, player_id, match_id, kills, deaths, assists, dmg, mvp, aces)
    if result:
        return jsonify({
            'stat_id': stat_id,
            'player_id': player_id,
            'match_id': match_id,
            'kills': kills,
            'assists': assists,
        }), 201
    return jsonify({'error': 'Failed to create stat'}), 400


@app.route('/api/stats/<int:stat_id>', methods=['PUT'])
def update_stat(stat_id):
    """PUT /api/stats/:id - Update kills and assists"""
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No JSON data provided'}), 400

    kills = data.get('kills')
    assists = data.get('assists')
    deaths = data.get('deaths', 0)
    dmg = data.get('dmg', 0)
    mvp = data.get('mvp', 0)
    aces = data.get('aces', 0)

    result = practice.update_player_stat(stat_id, kills, deaths, assists, dmg, mvp, aces)
    if result:
        return jsonify({'stat_id': stat_id, 'kills': kills, 'assists': assists}), 200
    return jsonify({'error': 'Stat not found'}), 404


@app.route('/api/stats/<int:stat_id>', methods=['DELETE'])
def delete_stat(stat_id):
    """DELETE /api/stats/:id - Delete a stat record"""
    result = practice.delete_player_stat(stat_id)
    if result:
        return jsonify({'deleted': True, 'stat_id': stat_id}), 200
    return jsonify({'error': 'Stat not found or cannot be deleted'}), 400


# ============================================================================
# REPORTS API
# ============================================================================

@app.route('/api/reports/roster', methods=['GET'])
def get_roster_report():
    """GET /api/reports/roster - Players with team info"""
    try:
        rows = practice.get_roster_report()
    except Exception:
        return jsonify([]), 200

    result = []
    for r in rows:
        result.append({
            'player_id': r[0],
            'ign': r[1],
            'role': r[1],
            'team_id': r[2],
            'team_name': r[3],
            'region': r[4],
        })
    return jsonify(result), 200


@app.route('/api/reports/match-stats', methods=['GET'])
def get_match_stats_report():
    """GET /api/reports/match-stats - Stats with player IGNs and full player_stats fields"""
    try:
        rows = practice.get_stats_by_match()
    except Exception:
        return jsonify([]), 200

    extra_by_stat_id = {}
    raw_stats = practice.show_player_stats() or []
    for s in raw_stats:
            sid = s[0]
            if sid is None:
                continue
            extra_by_stat_id[sid] = {
                'deaths': int(s[4] or 0),
                'dmg': int(s[6] or 0),
                'mvp': int(s[7] or 0),
                'aces': int(s[8] or 0),
            }

    result = []
    for r in rows:
        rid = r[0]
        rid2 = r[1]
        pid = r[2]
        ign = r[3]
        role = r[3]
        kills = r[4]
        assists = r[5]
        extra = extra_by_stat_id.get(rid, {'deaths': 0, 'dmg': 0, 'mvp': 0, 'aces': 0})
        deaths = extra['deaths']
        # Same formula as practice.calculate_perf_score() for a single match (matches_played = 1)
        kd_ratio = round(float(kills) / float(deaths), 2) if float(deaths) > 0 else round(float(kills), 2)
        result.append({
            'stat_id': rid,
            'match_id': rid2,
            'player_id': pid,
            'ign': ign,
            'role': role,
            'kills': kills,
            'assists': assists,
            'deaths': deaths,
            'kd_ratio': kd_ratio,
            'dmg': extra['dmg'],
            'mvp': extra['mvp'],
            'aces': extra['aces'],
        })
    return jsonify(result), 200


@app.route('/api/reports/leaderboard', methods=['GET'])
def get_leaderboard_report():
    """GET /api/reports/leaderboard - Career totals sorted by kills desc"""
    try:
        rows = practice.get_leaderboard_report()
    except Exception:
        return jsonify([]), 200

    aces_by_player = {}
    all_stats = practice.show_player_stats() or []
    for s in all_stats:
        pid = s[2]
        aces = int(s[8] or 0)
        if pid is not None:
            aces_by_player[pid] = aces_by_player.get(pid, 0) + aces

    perf_by_player = {}
    try:
        ratings_rows = practice.show_leaderboard() or []
        for lr in ratings_rows:
            perf_by_player[lr[0]] = round(float(lr[9] or 0), 2)
    except Exception:
        pass

    result = []
    for r in rows:
        result.append({
            'player_id': r[0],
            'ign': r[1],
            'team_name': r[2],
            'matches_played': r[3],
            'total_kills': r[4],
            'total_assists': r[5],
            'total_aces': aces_by_player.get(r[0], 0),
            'perf_score': perf_by_player.get(r[0], 0.0),
        })

    result.sort(key=lambda x: x['perf_score'], reverse=True)
    for i, r in enumerate(result):
        r['rank'] = i + 1

    return jsonify(result), 200

@app.route('/api/reports/pending-stats', methods=['GET'])
def get_pending_stats_report():
    """GET /api/reports/pending-stats - Player stats pending for completed matches"""
    try:
        row = practice.get_pending_stats_report()
    except Exception:
        return jsonify({'pending_count': 0, 'pending_matches': 0, 'completed_matches': 0}), 200

    # row = (pending_count, pending_matches, completed_matches)
    return jsonify({
        'pending_count': row[0],
        'pending_matches': row[1],
        'completed_matches': row[2],
    }), 200


@app.route('/api/dashboard', methods=['GET'])
def get_dashboard_bundle():
    """GET /api/dashboard - Single fast bundled response for the Dashboard page."""
    now = time.monotonic()
    if _DASH_CACHE['payload'] is not None and (now - _DASH_CACHE['ts']) < _DASH_CACHE_TTL:
        return jsonify(_DASH_CACHE['payload']), 200

    teams_res = get_teams()[0].get_json() or []
    players_res = get_players()[0].get_json() or []
    matches_res = get_matches()[0].get_json() or []
    leaderboard_res = get_leaderboard_report()[0].get_json() or []
    pending_res = get_pending_stats_report()[0].get_json() or {
        'pending_count': 0,
        'pending_matches': 0,
        'completed_matches': 0,
    }

    payload = {
        'teams': teams_res,
        'players': players_res,
        'matches': matches_res,
        'leaderboard': leaderboard_res,
        'pending_report': pending_res,
    }
    _DASH_CACHE['ts'] = now
    _DASH_CACHE['payload'] = payload
    return jsonify(payload), 200


# ============================================================================
# Main entry point
# ============================================================================

if __name__ == '__main__':
    print("Starting Flask API server...")
    print("Access at: http://127.0.0.1:5000/api")
    app.run(host='127.0.0.1', port=5000, debug=True)