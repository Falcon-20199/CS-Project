import mysql.connector

def connection():
    return mysql.connector.connect(
        host='localhost',
        user='root',
        password='87654321',
        database='esports'
    )

def show_teams():
    cn = connection()
    cur = cn.cursor()
    cur.execute('select * from teams')
    teams = cur.fetchall()
    cn.close()
    return teams

def add_team(team_id, team_name, region, coach_name):
    cn = connection()
    cur = cn.cursor()
    query = "insert into teams values (%s, %s, %s, %s)"
    cur.execute(query,(team_id, team_name, region, coach_name))
    cn.commit()
    cn.close()
    return True

def update_team(team_id, team_name, region, coach_name):
    cn = connection()
    cur = cn.cursor()
    query = 'update teams set team_name = %s, region = %s, coach_name = %s where team_id = %s'
    cur.execute(query,(team_name, region, coach_name, team_id))
    cn.commit()
    rowcount = cur.rowcount
    cn.close()
    return rowcount > 0

def delete_team(team_id):
    cn = connection()
    cur = cn.cursor()
    query = 'delete from teams where team_id = %s'
    cur.execute(query, (team_id,))
    cn.commit()
    rowcount = cur.rowcount
    cn.close()
    return rowcount > 0

def show_players():
    cn = connection()
    cur = cn.cursor()
    cur.execute('select * from players')
    players = cur.fetchall()
    cn.close()
    return players

def add_player(player_id, tag_name, real_name, team_id):
    cn = connection()
    cur = cn.cursor()
    query = 'insert into players values (%s, %s, %s, %s)'
    cur.execute(query,(player_id, tag_name, real_name, team_id))
    cn.commit()
    cn.close()
    return True

def update_player(player_id, tag_name, real_name, team_id):
    cn = connection()
    cur = cn.cursor()
    query = 'update players set tag_name = %s, real_name = %s, team_id = %s where player_id = %s'
    cur.execute(query,(tag_name, real_name, team_id, player_id))
    cn.commit()
    rowcount = cur.rowcount
    cn.close()
    return rowcount > 0

def delete_player(player_id):
    cn = connection()
    cur = cn.cursor()
    query = 'delete from players where player_id = %s'
    cur.execute(query,(player_id,))
    cn.commit()
    rowcount = cur.rowcount
    cn.close()
    return rowcount > 0

def show_matches():
    cn = connection()
    cur = cn.cursor()
    cur.execute('select * from matches')
    matches = cur.fetchall()
    cn.close()
    return matches

def delete_match(match_id):
    cn = connection()
    cur = cn.cursor()
    query = 'delete from matches where match_id = %s'
    cur.execute(query,(match_id,))
    cn.commit()
    rowcount = cur.rowcount
    cn.close()
    return rowcount > 0

def add_match(match_id, tour_name, match_date, team1_id, team2_id, team1_score=None, team2_score=None, winner_team_id=None, status=None):
    cn = connection()
    cur = cn.cursor()
    if status is None:
        status = 'SCHEDULED'
    query = 'insert into matches values (%s, %s, %s, %s, %s, %s, %s, %s, %s)'
    cur.execute(query, (match_id, tour_name, match_date, team1_id, team2_id, team1_score, team2_score, winner_team_id, status))
    cn.commit()
    cn.close()
    return True

def show_player_stats():
    cn = connection()
    cur = cn.cursor()
    cur.execute('select * from player_stats')
    stats = cur.fetchall()
    cn.close()
    return stats

def add_player_stat(stat_id, match_id, player_id, kills, deaths, assists, dmg, mvp, aces):
    cn = connection()
    cur = cn.cursor()
    query = 'insert into player_stats values (%s, %s, %s, %s, %s, %s, %s, %s, %s)'
    cur.execute(query,(stat_id, match_id, player_id, kills, deaths, assists, dmg, mvp, aces))
    cn.commit()
    cn.close()
    calculate_perf_score()
    return True

def update_player_stat(stat_id, kills, deaths, assists, dmg, mvp, aces):
    cn = connection()
    cur = cn.cursor()
    query = 'update player_stats set kills = %s, deaths = %s, assists = %s, dmg = %s, mvp = %s, aces = %s where stat_id = %s'
    cur.execute(query,(kills, deaths, assists, dmg, mvp, aces, stat_id))
    cn.commit()
    rowcount = cur.rowcount
    cn.close()
    calculate_perf_score()
    return rowcount > 0

def delete_player_stat(stat_id):
    cn = connection()
    cur = cn.cursor()
    query = 'delete from player_stats where stat_id = %s'
    cur.execute(query,(stat_id,))
    cn.commit()
    rowcount = cur.rowcount
    cn.close()
    calculate_perf_score()
    return rowcount > 0

def calculate_perf_score():
    cn = connection()
    cur = cn.cursor()
    query = 'select player_id, count(*), sum(kills), sum(deaths), sum(assists), avg(dmg), sum(mvp), sum(aces) from player_stats group by player_id'
    cur.execute(query,())
    rows = cur.fetchall()

    cur.execute('delete from player_ratings')
    rating_id = 1

    for row in rows:
        matches_played = row[1]
        kd_ratio = round(float(row[2]) / float(row[3]), 2) if float(row[3]) > 0 else round(float(row[2]) / float(matches_played), 2)
        avg_dmg = round(float(row[5] or 0), 2)
        avg_assists = float(row[4]) / float(matches_played)
        avg_mvp = float(row[6] or 0) / float(matches_played)
        avg_aces = float(row[7] or 0) / float(matches_played)

        perf_score = round(
            kd_ratio * 100
            + avg_assists * 2
            + avg_dmg * 0.01
            + avg_mvp * 25
            + avg_aces * 15, 2
        )

        query = 'insert into player_ratings values (%s, %s, %s, %s, %s, %s)'
        cur.execute(query,(rating_id, row[0], matches_played, kd_ratio, avg_dmg, perf_score))
        rating_id += 1

    cn.commit()
    cn.close()
    return True

def show_leaderboard():
    cn = connection()
    cur = cn.cursor()
    query = 'select p.player_id, p.tag_name, p.real_name, t.team_id, t.team_name, t.region, r.matches_played, r.kd_ratio, r.avg_dmg, r.perf_score from player_ratings r join players p on p.player_id = r.player_id join teams t on t.team_id = p.team_id order by r.perf_score desc'
    cur.execute(query,())
    rows = cur.fetchall()
    cn.close()
    return rows

def get_roster_report():
    cn = connection()
    cur = cn.cursor()
    query = 'select p.player_id, p.tag_name, t.team_id, t.team_name, t.region from players p join teams t on p.team_id = t.team_id order by t.team_id, p.player_id'
    cur.execute(query,())
    rows = cur.fetchall()
    cn.close()
    return rows

def get_stats_by_match(match_id=None):
    cn = connection()
    cur = cn.cursor()
    if match_id is None:
        query = 'select s.stat_id, s.match_id, s.player_id, p.tag_name, s.kills, s.assists from player_stats s join players p on s.player_id = p.player_id order by s.match_id, s.kills desc'
        cur.execute(query,())
    else:
        query = 'select s.stat_id, s.match_id, s.player_id, p.tag_name, s.kills, s.assists from player_stats s join players p on s.player_id = p.player_id where s.match_id = %s order by s.match_id, s.kills desc'
        cur.execute(query, (match_id,))
    rows = cur.fetchall()
    cn.close()
    return rows

def get_leaderboard_report():
    cn = connection()
    cur = cn.cursor()
    query = 'select p.player_id, p.tag_name, t.team_name, count(s.stat_id), sum(s.kills), sum(s.assists) from player_stats s join players p on p.player_id = s.player_id join teams t on p.team_id = t.team_id group by p.player_id, p.tag_name, t.team_name order by sum(s.kills) desc, sum(s.assists) desc'
    cur.execute(query,())
    rows = cur.fetchall()
    cn.close()
    return rows

def get_pending_stats_report():
    cn = connection()
    cur = cn.cursor()
    query = 'select count(*) from matches m join players p on p.team_id in (m.team1_id, m.team2_id) where m.winner_team_id is not null and m.team1_score is not null and m.team2_score is not null and not exists (select 1 from player_stats ps where ps.match_id = m.match_id and ps.player_id = p.player_id)'
    cur.execute(query, ())
    pending_count = cur.fetchone()[0]

    query = 'select count(distinct m.match_id) from matches m join players p on p.team_id in (m.team1_id, m.team2_id) where m.winner_team_id is not null and m.team1_score is not null and m.team2_score is not null and not exists (select 1 from player_stats ps where ps.match_id = m.match_id and ps.player_id = p.player_id)'
    cur.execute(query, ())
    pending_matches = cur.fetchone()[0]

    query = 'select count(*) from matches where winner_team_id is not null and team1_score is not null and team2_score is not null'
    cur.execute(query, ())
    completed_matches = cur.fetchone()[0]
    cn.close()
    return (pending_count, pending_matches, completed_matches)

def update_match_result(match_id, team1_score, team2_score, winner_team_id, status):
    cn = connection()
    cur = cn.cursor()
    query = 'update matches set team1_score = %s, team2_score = %s, winner_team_id = %s, status = %s where match_id = %s'
    cur.execute(query,(team1_score, team2_score, winner_team_id, status, match_id))
    cn.commit()
    rowcount = cur.rowcount
    cn.close()
    return rowcount > 0


'''def show_teams()

def add_team(team_id, team_name, region, coach_name)

def update_team(team_id, team_name, region, coach_name)

def delete_team(team_id)

def show_players()

def get_players_by_team(team_id) (optional filter for team roster view) PENDING

def add_player(player_id, tag_name, real_name, team_id)

def update_player(player_id, tag_name, real_name, team_id) (handles transfers & edits)

def delete_player(player_id)

def show_matches()

def add_match(match_id, tour_name, match_date, team1_id, team2_id) PENDING

def update_match_result(match_id, team1_score, team2_score, winner_team_id, status) PENDING

def delete_match(match_id)

def show_player_stats()

def get_stats_by_match(match_id) (optional filter for match scoreboard view) PENDING

def add_player_stat(stat_id, match_id, player_id, kills, deaths, assists, dmg, mvp, aces)

def update_player_stat(stat_id, kills, deaths, assists, dmg, mvp, aces)

def delete_player_stat(stat_id)

def calculate_perf_score() (reads player_stats, calculates kd_ratio, avg_dmg, and performance_score, and updates player_ratings)

def show_leaderboard() (returns player_ratings joined with players and teams, sorted by performance_score descending) '''