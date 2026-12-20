from PIL import Image, ImageDraw, ImageFont
import os

OUT = r"d:\My Folder\CS Project\Frontend\frontend\assets"
W, H = 1200, 800

BG = (8, 10, 15)
PANEL = (15, 20, 28)
CARD = (17, 21, 28)
CARD2 = (13, 16, 21)
BORDER = (31, 42, 58)
BORDER2 = (42, 51, 69)
TEXT = (234, 236, 239)
MUTED = (154, 163, 178)
DIM = (102, 111, 127)
RED = (255, 70, 85)
PURPLE = (124, 58, 173)
PURPLE_L = (165, 105, 200)
GREEN = (0, 230, 118)
AMBER = (255, 196, 106)

def font(size, bold=False):
    path = r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf"
    try:
        return ImageFont.truetype(path, size)
    except:
        return ImageFont.load_default()

def rr(d, box, r=12, fill=CARD, outline=BORDER, width=1):
    d.rounded_rectangle(box, radius=r, fill=fill, outline=outline, width=width)

def txt(d, xy, s, size=13, fill=TEXT, bold=False, anchor=None):
    d.text(xy, s, font=font(size, bold), fill=fill, anchor=anchor)

def topbar(d, active):
    d.rectangle([0, 0, W, 68], fill=PANEL)
    d.line([(0, 68), (W, 68)], fill=BORDER, width=1)
    rr(d, [24, 14, 184, 54], 10, CARD, BORDER)
    txt(d, (104, 34), "EMS", 16, TEXT, True, "mm")
    txt(d, (200, 34), "// ESPORTS MANAGEMENT SYSTEM", 11, DIM, True, "lm")
    nav = ["Dashboard", "Teams", "Players", "Matches", "Analytics"]
    x = 560
    for n in nav:
        c = RED if n == active else MUTED
        txt(d, (x, 36), n, 13, c, True, "mm")
        if n == active:
            d.line([(x-30, 62), (x+30, 62)], fill=RED, width=3)
        x += 112 if n != "Dashboard" else 104
    # live pill
    rr(d, [1052, 18, 1176, 50], 16, CARD, BORDER2)
    d.ellipse([1066, 29, 1074, 37], fill=GREEN)
    txt(d, (1114, 34), "API LIVE", 11, PURPLE_L, True, "mm")

def base(active, eyebrow, title, sub=None):
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    # subtle glow dots
    for (gx, gy) in [(1080, 120), (60, 720), (1120, 660)]:
        d.ellipse([gx-70, gy-70, gx+70, gy+70], fill=(12, 14, 20))
    topbar(d, active)
    txt(d, (24, 96), eyebrow, 11, DIM, True, "lm")
    txt(d, (24, 126), title, 26, TEXT, True, "lm")
    if sub:
        txt(d, (24, 152), sub, 13, MUTED, False, "lm")
    return img, d

def btn(d, box, label, primary=True, size=13):
    fill = RED if primary else CARD
    outline = RED if primary else BORDER2
    rr(d, box, 8, fill, outline)
    txt(d, ((box[0]+box[2])//2, (box[1]+box[3])//2), label, size, (255,255,255) if primary else MUTED, True, "mm")

def save(img, name):
    path = os.path.join(OUT, name)
    img.save(path, "PNG")
    print(path, img.size)

# ---------- DASHBOARD (sidebar layout - different) ----------
def dashboard():
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    # sidebar
    d.rectangle([0, 0, 228, H], fill=PANEL)
    d.line([(228, 0), (228, H)], fill=BORDER, width=1)
    rr(d, [20, 20, 208, 64], 10, CARD, BORDER)
    txt(d, (114, 42), "EMS  //  OPS", 15, TEXT, True, "mm")
    nav = [("Dashboard", True), ("Teams", False), ("Players", False), ("Matches", False), ("Analytics", False)]
    y = 100
    for label, active in nav:
        fill = (255, 70, 85) if active else CARD
        # active uses translucent approximation via solid dark red tint
        if active:
            rr(d, [16, y, 212, y+44], 10, (42, 18, 24), RED)
            txt(d, (36, y+22), label, 14, RED, True, "lm")
        else:
            txt(d, (36, y+22), label, 14, MUTED, True, "lm")
        y += 56
    rr(d, [16, 660, 212, 764], 12, CARD, BORDER)
    txt(d, (34, 684), "SERVER STATUS", 10, DIM, True, "lm")
    d.ellipse([34, 702, 44, 712], fill=GREEN)
    txt(d, (52, 707), "Flask API :5000", 12, TEXT, False, "lm")
    txt(d, (52, 729), "MySQL  esports", 12, MUTED, False, "lm")
    txt(d, (52, 749), "Frontend :8080", 12, MUTED, False, "lm")

    # main
    txt(d, (260, 44), "// COMMAND CENTER", 11, DIM, True, "lm")
    txt(d, (260, 74), "Dashboard Overview", 26, TEXT, True, "lm")
    txt(d, (260, 98), "Live tactical summary across every squad, player and fixture.", 13, MUTED, False, "lm")
    # KPI cards
    kpis = [("TEAMS", "4", RED), ("PLAYERS", "10", PURPLE_L), ("MATCHES", "6", GREEN), ("WIN RATE", "58%", AMBER)]
    x = 260
    for label, val, col in kpis:
        rr(d, [x, 124, x+216, 244], 16, CARD, BORDER)
        d.rectangle([x, 124, x+216, 128], fill=col)
        txt(d, (x+20, 150), label, 11, DIM, True, "lm")
        txt(d, (x+20, 184), val, 32, TEXT, True, "lm")
        txt(d, (x+20, 220), "vs last season", 11, MUTED, False, "lm")
        d.ellipse([x+168, 142, x+200, 174], fill=CARD2, outline=BORDER2)
        txt(d, (x+184, 158), val[:2], 12, col, True, "mm")
        x += 232
    # recent matches table
    txt(d, (260, 282), "Recent Matches", 16, TEXT, True, "lm")
    btn(d, [1016, 262, 1176, 298], "View All  ->", True, 12)
    rr(d, [260, 306, 1176, 560], 16, CARD, BORDER)
    headers = ["MATCH", "TEAM A", "SCORE", "TEAM B", "RESULT", "DATE"]
    xs = [284, 400, 560, 700, 900, 1010]
    for hx, htxt in zip(xs, headers):
        txt(d, (hx, 330), htxt, 11, DIM, True, "lm")
    d.line([(284, 346), (1152, 346)], fill=BORDER, width=1)
    rows = [
        ("#1001", "Sentinels", "2 - 1", "Cloud9", "WIN", "2026-11-20", GREEN),
        ("#1002", "G2 Esports", "1 - 2", "Fnatic", "LOSS", "2026-11-22", RED),
        ("#1003", "DRX", "2 - 0", "T1", "WIN", "2026-11-25", GREEN),
        ("#1004", "Liquid", "0 - 2", "NRG", "LOSS", "2026-11-28", RED),
    ]
    y = 360
    for r in rows:
        rr(d, [276, y, 1160, y+44], 8, CARD2, None)
        txt(d, (284, y+22), r[0], 13, TEXT, True, "lm")
        txt(d, (400, y+22), r[1], 13, TEXT, False, "lm")
        txt(d, (560, y+22), r[2], 13, TEXT, True, "lm")
        txt(d, (700, y+22), r[3], 13, TEXT, False, "lm")
        rr(d, [900, y+10, 964, y+34], 12, CARD, r[6])
        txt(d, (932, y+22), r[4], 11, r[6], True, "mm")
        txt(d, (1010, y+22), r[5], 12, MUTED, False, "lm")
        y += 54
    # top performers strip
    txt(d, (260, 592), "Top Performers", 16, TEXT, True, "lm")
    performers = [("Scream", "142.5", RED), ("TenZ", "131.0", PURPLE_L), ("Zekken", "128.4", AMBER)]
    x = 260
    for name, score, col in performers:
        rr(d, [x, 612, x+292, 716], 14, CARD, BORDER)
        d.ellipse([x+16, 636, x+56, 676], fill=CARD2, outline=col, width=2)
        txt(d, (x+36, 656), name[:2].upper(), 13, col, True, "mm")
        txt(d, (x+68, 646), name, 15, TEXT, True, "lm")
        txt(d, (x+68, 668), "PERF SCORE", 10, DIM, True, "lm")
        txt(d, (x+276, 656), score, 20, col, True, "rm")
        x += 308
    txt(d, (260, 768), "EMS Tactical Ops  |  Backend: Flask + MySQL  |  Frontend: localhost:8080  |  API: localhost:5000", 10, DIM, False, "lm")
    save(img, "ui-dashboard.png")

# ---------- TEAMS ----------
def teams():
    img, d = base("Teams", "// MODULE 01 — SQUAD REGISTRY", "Teams Registry", "Register squads, filter by region and open a full squad profile.")
    btn(d, [1004, 100, 1176, 138], "+ Register Team", True, 13)
    # region pills
    pills = [("All Regions", True, 110), ("North America", False, 150), ("Europe", False, 92), ("Asia", False, 76)]
    x = 24
    for label, active, wd in pills:
        rr(d, [x, 168, x+wd, 206], 19, RED if active else CARD, RED if active else BORDER2)
        txt(d, (x+wd//2, 187), label, 12, (255,255,255) if active else MUTED, True, "mm")
        x += wd + 12
    # view toggle
    rr(d, [1004, 168, 1076, 206], 8, RED, RED)
    txt(d, (1040, 187), "Grid", 12, (255,255,255), True, "mm")
    rr(d, [1084, 168, 1176, 206], 8, CARD, BORDER2)
    txt(d, (1130, 187), "Table", 12, MUTED, True, "mm")

    data = [
        ("#1", "C9", "Cloud9", "NORTH AMERICA", RED, 3),
        ("#2", "G2", "G2 Esports", "EUROPE", PURPLE_L, 2),
        ("#3", "DRX", "DRX", "ASIA", AMBER, 5),
        ("#4", "SEN", "Sentinels", "NORTH AMERICA", RED, 4),
        ("#5", "FNC", "Fnatic", "EUROPE", PURPLE_L, 5),
        ("#6", "T1", "T1", "ASIA", AMBER, 3),
    ]
    positions = [(24, 230), (416, 230), (808, 230), (24, 484), (416, 484), (808, 484)]
    for (tid, mono, name, region, col, filled), (x, y) in zip(data, positions):
        rr(d, [x, y, x+364, y+230], 16, CARD, BORDER)
        d.rectangle([x, y, x+364, y+4], fill=col)
        # region badge
        rr(d, [x+18, y+18, x+18+150, y+42], 12, CARD2, col)
        d.ellipse([x+28, y+27, x+36, y+35], fill=col)
        txt(d, (x+44, y+30), region, 10, col, True, "lm")
        txt(d, (x+346, y+30), tid, 12, DIM, True, "rm")
        # monogram square positioned below badge
        rr(d, [x+18, y+56, x+62, y+100], 10, CARD2, col)
        txt(d, (x+40, y+78), mono, 14, col, True, "mm")
        txt(d, (x+74, y+78), name, 16, TEXT, True, "lm")
        txt(d, (x+18, y+128), "ROSTER CAPACITY", 10, DIM, True, "lm")
        txt(d, (x+346, y+128), f"{filled}/5 ACTIVE", 11, MUTED, True, "rm")
        for i in range(5):
            cx = x + 28 + i*22
            fill = col if i < filled else CARD2
            outline = col if i < filled else BORDER2
            d.ellipse([cx-6, y+148, cx+6, y+160], fill=fill, outline=outline, width=1)
        # progress bar
        rr(d, [x+18, y+172, x+346, y+178], 3, CARD2, None)
        d.rounded_rectangle([x+18, y+172, x+18+328*filled//5, y+178], radius=3, fill=col)
        btn(d, [x+18, y+192, x+178, y+218], "Edit", False, 12)
        btn(d, [x+186, y+192, x+346, y+218], "View Squad", True, 12)
    save(img, "ui-teams.png")

# ---------- PLAYERS ----------
def players():
    img, d = base("Players", "// MODULE 02 — COMPETITORS", "Player Roster Control", "Enroll competitors, search by IGN, update roles and process transfers.")
    # left form
    rr(d, [24, 184, 420, 700], 16, CARD, BORDER)
    txt(d, (44, 212), "Enroll New Player", 16, TEXT, True, "lm")
    txt(d, (44, 232), "All fields required. Team must exist in registry.", 11, MUTED, False, "lm")
    fields = [("PLAYER ID", "#  e.g.  101"), ("IGN", "e.g.  Scream"), ("REAL NAME", "e.g.  Adil Benrlitom"), ("ROLE", "Duelist / Initiator / Controller / Sentinel"), ("TEAM ID", "Select team...")]
    y = 256
    for label, ph in fields:
        txt(d, (44, y), label, 10, DIM, True, "lm")
        rr(d, [44, y+10, 400, y+48], 8, CARD2, BORDER2)
        txt(d, (58, y+29), ph, 12, MUTED, False, "lm")
        y += 66
    btn(d, [44, 600, 400, 644], "Enroll Player", True, 14)
    txt(d, (222, 668), "Duplicate IGNs are rejected by the API.", 11, DIM, False, "mm")
    # right table
    txt(d, (452, 212), "Player Roster", 16, TEXT, True, "lm")
    rr(d, [920, 192, 1176, 230], 8, CARD, BORDER2)
    txt(d, (936, 211), "Search by IGN...", 13, DIM, False, "lm")
    rr(d, [452, 246, 1176, 700], 16, CARD, BORDER)
    headers = [("PLAYER", 476), ("IGN", 560), ("ROLE", 720), ("TEAM", 880), ("ACTIONS", 1010)]
    for htxt, hx in headers:
        txt(d, (hx, 272), htxt, 11, DIM, True, "lm")
    d.line([(476, 288), (1152, 288)], fill=BORDER, width=1)
    rows = [
        ("#1", "Scream", "Duelist", "#1", GREEN),
        ("#2", "TenZ", "Sentinel", "#1", GREEN),
        ("#3", "Zekken", "Controller", "#2", PURPLE_L),
        ("#4", "mada", "Initiator", "#2", PURPLE_L),
        ("#5", "ZmjjKK", "Duelist", "#3", AMBER),
        ("#6", "something", "Controller", "#3", AMBER),
        ("#7", "Chronicle", "Sentinel", "#5", PURPLE_L),
    ]
    y = 300
    for pid, ign, role, team, col in rows:
        rr(d, [468, y, 1160, y+48], 8, CARD2, BORDER)
        txt(d, (484, y+24), pid, 13, TEXT, True, "lm")
        txt(d, (560, y+24), ign, 13, TEXT, True, "lm")
        rr(d, [720, y+12, 824, y+36], 12, CARD, col)
        txt(d, (772, y+24), role, 11, col, True, "mm")
        txt(d, (880, y+24), team, 13, MUTED, True, "lm")
        btn(d, [1010, y+12, 1074, y+36], "Edit", False, 11)
        btn(d, [1082, y+12, 1152, y+36], "Delete", True, 11)
        y += 56
    save(img, "ui-players.png")

# ---------- MATCHES ----------
def matches():
    img, d = base("Matches", "// MODULE 03 — FIXTURES", "Match Center", "Schedule fixtures, record scores and crown the winner.")
    # left schedule form
    rr(d, [24, 184, 420, 560], 16, CARD, BORDER)
    txt(d, (44, 212), "Schedule Match", 16, TEXT, True, "lm")
    fields = [("MATCH ID", "#  e.g.  1007"), ("TEAM A", "Select team..."), ("TEAM B", "Select team..."), ("DATE", "YYYY-MM-DD"), ("WINNER", "Leave blank for upcoming")]
    y = 240
    for label, ph in fields:
        txt(d, (44, y), label, 10, DIM, True, "lm")
        rr(d, [44, y+10, 400, y+48], 8, CARD2, BORDER2)
        txt(d, (58, y+29), ph, 12, MUTED, False, "lm")
        y += 64
    btn(d, [44, 576, 400, 620], "Schedule Match", True, 14)
    # right fixtures
    txt(d, (452, 212), "Upcoming & Recent Fixtures", 16, TEXT, True, "lm")
    fixtures = [
        ("#1005", "Sentinels", "vs", "Fnatic", "UPCOMING", "2026-12-15", AMBER),
        ("#1006", "DRX", "2 - 0", "T1", "WIN — DRX", "2026-12-10", GREEN),
        ("#1007", "Cloud9", "1 - 2", "G2 Esports", "WIN — G2", "2026-12-08", PURPLE_L),
        ("#1008", "Liquid", "vs", "NRG", "UPCOMING", "2026-12-18", AMBER),
    ]
    y = 240
    for mid, a, score, b, status, date, col in fixtures:
        rr(d, [452, y, 1176, y+104], 14, CARD, BORDER)
        txt(d, (476, y+24), mid, 12, DIM, True, "lm")
        txt(d, (476, y+58), a, 16, TEXT, True, "lm")
        txt(d, (700, y+58), score, 18, RED if score != "vs" else AMBER, True, "mm")
        txt(d, (760, y+58), b, 16, TEXT, True, "lm")
        rr(d, [976, y+18, 1152, y+46], 14, CARD, col)
        txt(d, (1064, y+32), status, 11, col, True, "mm")
        txt(d, (1152, y+72), date, 12, MUTED, False, "rm")
        btn(d, [976, y+62, 1052, y+90], "Edit", False, 11)
        btn(d, [1060, y+62, 1152, y+90], "Delete", True, 11)
        y += 120
    save(img, "ui-matches.png")

# ---------- ANALYTICS ----------
def analytics():
    img, d = base("Analytics", "// MODULE 04 — PERFORMANCE", "Analytics & Leaderboard", "Performance scores, roster reports and match statistics from MySQL.")
    # bar chart card
    rr(d, [24, 184, 700, 500], 16, CARD, BORDER)
    txt(d, (44, 212), "Performance Score by Player", 15, TEXT, True, "lm")
    txt(d, (44, 232), "perf = K/D x100 + assists x2 + dmg x0.01 + MVP x25 + aces x15", 11, MUTED, False, "lm")
    data = [("Scream", 142, RED), ("TenZ", 131, PURPLE_L), ("Zekken", 128, AMBER), ("mada", 112, GREEN), ("Chronicle", 104, PURPLE_L), ("ZmjjKK", 98, RED)]
    y = 262
    for name, score, col in data:
        txt(d, (44, y+12), name, 12, TEXT, True, "lm")
        rr(d, [160, y+2, 620, y+22], 10, CARD2, BORDER)
        w = int(460 * score / 150)
        d.rounded_rectangle([160, y+2, 160+w, y+22], radius=10, fill=col)
        txt(d, (632, y+12), str(score), 12, col, True, "lm")
        y += 36
    # donut / win rate
    rr(d, [724, 184, 1176, 500], 16, CARD, BORDER)
    txt(d, (744, 212), "Overall Win Rate", 15, TEXT, True, "lm")
    # donut using pieslice
    d.pieslice([800, 250, 1020, 470], start=0, end=360, fill=CARD2, outline=BORDER)
    d.pieslice([800, 250, 1020, 470], start=-90, end=int(-90+360*0.58), fill=RED)
    d.ellipse([850, 300, 970, 420], fill=CARD)
    txt(d, (910, 360), "58%", 28, TEXT, True, "mm")
    txt(d, (910, 390), "WIN RATE", 10, DIM, True, "mm")
    d.ellipse([800, 488, 810, 498], fill=RED)
    txt(d, (818, 493), "Wins", 12, MUTED, False, "lm")
    d.ellipse([880, 488, 890, 498], fill=CARD2, outline=BORDER2)
    txt(d, (898, 493), "Losses", 12, MUTED, False, "lm")
    # leaderboard table
    rr(d, [24, 524, 1176, 736], 16, CARD, BORDER)
    txt(d, (44, 552), "Leaderboard Report", 15, TEXT, True, "lm")
    txt(d, (760, 552), "GET /api/reports/leaderboard", 11, PURPLE_L, True, "lm")
    headers = [("RANK", 60), ("PLAYER", 160), ("TEAM", 320), ("K/D", 480), ("ASSISTS", 620), ("AVG DMG", 790), ("PERF SCORE", 960)]
    for htxt, hx in headers:
        txt(d, (hx, 584), htxt, 11, DIM, True, "lm")
    d.line([(60, 600), (1152, 600)], fill=BORDER, width=1)
    rows = [
        ("1", "Scream", "Cloud9", "1.42", "18.5", "241", "142.5"),
        ("2", "TenZ", "Cloud9", "1.31", "16.0", "218", "131.0"),
        ("3", "Zekken", "G2 Esports", "1.28", "15.2", "205", "128.4"),
    ]
    y = 612
    for r in rows:
        rr(d, [44, y, 1156, y+36], 8, CARD2, BORDER)
        xs = [60, 160, 320, 480, 620, 790, 960]
        cols = [RED if r[0]=="1" else TEXT, TEXT, MUTED, TEXT, TEXT, TEXT, PURPLE_L]
        for val, hx, col in zip(r, xs, cols):
            txt(d, (hx, y+18), val, 13, col, True, "lm")
        y += 44
    save(img, "ui-analytics.png")

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    dashboard()
    teams()
    players()
    matches()
    analytics()
    print("DONE")
