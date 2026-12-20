from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math, os

OUT = r"d:\My Folder\CS Project\Frontend\frontend\assets"
W, H = 1200, 800
BG=(7,8,13); PANEL=(13,16,23); CARD=(16,20,28); CARD2=(10,13,19)
BORDER=(38,48,66); TEXT=(240,242,245); MUTED=(160,168,182); DIM=(100,108,124)
RED=(255,70,85); RED2=(255,35,60); PURPLE=(124,58,173); PURPLEL=(185,120,255)
GREEN=(0,255,150); AMBER=(255,196,90); CYAN=(60,220,255)

def F(size, kind="bold"):
    names={
      "impact":[r"C:\Windows\Fonts\impact.ttf"],
      "black":[r"C:\Windows\Fonts\arialblack.ttf",r"C:\Windows\Fonts\arialbd.ttf"],
      "bold":[r"C:\Windows\Fonts\arialbd.ttf",r"C:\Windows\Fonts\seguisb.ttf"],
      "reg":[r"C:\Windows\Fonts\arial.ttf",r"C:\Windows\Fonts\segoeui.ttf"],
      "mono":[r"C:\Windows\Fonts\consola.ttf",r"C:\Windows\Fonts\arial.ttf"],
    }
    for p in names.get(kind,[]):
        try: return ImageFont.truetype(p,size)
        except: pass
    return ImageFont.load_default()

def lerp(a,b,t): return tuple(int(a[i]+(b[i]-a[i])*t) for i in range(3))

def bg():
    img=Image.new("RGB",(W,H),BG)
    ov=Image.new("RGBA",(W,H),(0,0,0,0)); d=ImageDraw.Draw(ov)
    # diagonal beams
    for i,x in enumerate(range(-200,1300,180)):
        c=RED if i%3==0 else PURPLE
        d.polygon([(x,H),(x+90,H),(x+420,0),(x+330,0)],fill=c+(10,))
    # dot grid top right / bottom left
    for gx in range(850,1180,28):
        for gy in range(90,330,28): d.ellipse([gx,gy,gx+3,gy+3],fill=(255,255,255,28))
    for gx in range(24,300,28):
        for gy in range(560,780,28): d.ellipse([gx,gy,gx+3,gy+3],fill=(255,255,255,20))
    # perspective floor lines
    for i in range(6):
        y=690+i*22; d.line([(0,y),(W,y-70)],fill=(255,255,255,14),width=1)
    img=Image.alpha_composite(img.convert("RGBA"),ov).convert("RGB")
    # glows
    glow=Image.new("RGB",(W,H),(0,0,0)); gd=ImageDraw.Draw(glow)
    gd.polygon([(820,0),(1200,0),(1200,360),(980,120)],fill=(70,8,18))
    gd.polygon([(0,560),(340,800),(0,800)],fill=(32,10,58))
    glow=glow.filter(ImageFilter.GaussianBlur(90))
    return Image.blend(img,glow,0.55).convert("RGBA")

def chamfer(d,box,c=14,fill=CARD,outline=BORDER,width=1):
    x1,y1,x2,y2=box
    pts=[(x1+c,y1),(x2,y1),(x2,y1+c),(x2,y2-c),(x2-c,y2),(x1,y2),(x1,y2-c),(x1,y1+c)]
    d.polygon(pts,fill=fill,outline=outline,width=width)
    return pts

def chamfer_mask(box,c=14):
    m=Image.new("L",(W,H),0); d=ImageDraw.Draw(m); chamfer(d,box,c,fill=255,outline=255); return m

def grad_poly(img,pts,col1,col2,vertical=False):
    # fill polygon with gradient clipped
    xs=[p[0] for p in pts]; ys=[p[1] for p in pts]
    x1,x2,y1,y2=min(xs),max(xs),min(ys),max(ys)
    g=Image.new("RGB",(x2-x1+1,y2-y1+1))
    gd=ImageDraw.Draw(g)
    steps=(y2-y1+1) if vertical else (x2-x1+1)
    for i in range(steps):
        col=lerp(col1,col2,i/max(1,steps-1))
        if vertical: gd.line([(0,i),(x2-x1,i)],fill=col)
        else: gd.line([(i,0),(i,y2-y1)],fill=col)
    mask=Image.new("L",g.size,0); md=ImageDraw.Draw(mask); md.polygon([(x-x1,y-y1) for x,y in pts],fill=255)
    img.paste(g,(x1,y1),mask); return img

def txt(d,xy,s,size=13,fill=TEXT,kind="bold",anchor=None):
    d.text(xy,s,font=F(size,kind),fill=fill,anchor=anchor)

def T(s,size,fill,kind="bold"): return (s,F(size,kind),fill)

def skew_title(img,text,xy,size,fill,kind="impact"):
    # Impact font is already condensed; draw plain (affine shear clipped text)
    d=ImageDraw.Draw(img); d.text(xy,text,font=F(size,kind),fill=fill); return img

def overlay(img,drawfn):
    # draw translucent shapes properly blended (ImageDraw on RGBA replaces alpha)
    ov=Image.new("RGBA",(W,H),(0,0,0,0)); drawfn(ImageDraw.Draw(ov)); img.alpha_composite(ov)
    return ImageDraw.Draw(img)

def slant_btn(img,box,label,fill=RED,tcol=(255,255,255),size=13):
    x1,y1,x2,y2=box; s=10
    pts=[(x1+s,y1),(x2,y1),(x2-s,y2),(x1,y2)]
    ov=Image.new("RGBA",(W,H),(0,0,0,0)); d=ImageDraw.Draw(ov); d.polygon(pts,fill=fill+(255,))
    img.alpha_composite(ov)
    d=ImageDraw.Draw(img); txt(d,((x1+x2)//2,(y1+y2)//2),label,size,tcol,"bold","mm")

def crosshair(d,cx,cy,r,col=RED):
    for rr_,w in [(r,2),(r*0.55,1)]: d.ellipse([cx-rr_,cy-rr_,cx+rr_,cy+rr_],outline=col,width=w)
    for (x1,y1,x2,y2) in [(cx-r-10,cy,cx-r//3,cy),(cx+r//3,cy,cx+r+10,cy),(cx,cy-r-10,cx,cy-r//3),(cx,cy+r//3,cy,cy+r+10)]:
        d.line([(x1,y1),(x2,y2)],fill=col,width=2)
    d.ellipse([cx-2,cy-2,cx+2,cy+2],fill=col)

def header(img,active):
    d=ImageDraw.Draw(img)
    d.rectangle([0,0,W,66],fill=(10,13,19,235))
    d.line([(0,66),(W,66)],fill=BORDER,width=1)
    # skewed logo
    d.polygon([(18,12),(150,12),(138,54),(6,54)],fill=RED)
    txt(d,(78,33),"EMS",20,(255,255,255),"impact","mm")
    txt(d,(162,28),"ESPORTS MANAGEMENT",12,TEXT,"bold","lm")
    txt(d,(162,46),"TACTICAL OPS SYSTEM",9,DIM,"bold","lm")
    nav=["Dashboard","Teams","Players","Matches","Analytics"]; x=470
    for n in nav:
        act=(n==active)
        if act:
            ov=Image.new("RGBA",(W,H),(0,0,0,0)); od=ImageDraw.Draw(ov)
            od.polygon([(x-14,16),(x+86,16),(x+76,50),(x-24,50)],fill=(255,70,85,38))
            img.alpha_composite(ov); d=ImageDraw.Draw(img)
        txt(d,(x+30,33),n.upper(),12,RED if act else MUTED,"bold","mm")
        if act: d.line([(x-10,52),(x+80,52)],fill=RED,width=3)
        x+=118
    return d

def page_title(d,eyebrow,title):
    txt(d,(28,92),eyebrow,11,RED,"bold","lm")
    d.rectangle([24,102,64,106],fill=RED)
    txt(d,(24,134),title.upper(),34,TEXT,"impact","lm")

def footer(d,txts="FLASK :5000  //  MYSQL esports  //  FRONTEND :8080"):
    txt(d,(24,778),txts,10,DIM,"mono","lm")
    txt(d,(1176,778),"EMS /// 2026",10,DIM,"mono","rm")

def save(img,name):
    img.convert("RGB").save(os.path.join(OUT,name),"PNG"); print(name)

# ---------------- DASHBOARD ----------------
def dashboard():
    img=bg(); d=header(img,"Dashboard")
    page_title(d,"// 01 COMMAND CENTER","Dashboard Overview")
    # HERO banner diagonal gradient
    hero=[(24,178),(1176,178),(1120,318),(24,318)]
    img=grad_poly(img,hero,(150,10,28),(90,25,140))
    d=ImageDraw.Draw(img)
    # diagonal stripes on hero (translucent -> overlay blend)
    def hero_stripes(od):
        for i,xx in enumerate(range(760,1180,46)):
            od.polygon([(xx,318),(xx+18,318),(xx+120,178),(xx+102,178)],fill=(255,255,255,26))
    d=overlay(img,hero_stripes)
    crosshair(d,1020,248,42,(255,255,255))
    txt(d,(52,208),"SEASON 2026 — SPLIT 2",11,(255,255,255),"bold","lm")
    img=skew_title(img,"TACTICAL OPS",(46,224),54,(255,255,255))
    d=ImageDraw.Draw(img)
    txt(d,(52,292),"Every squad. Every player. Every clutch — live from MySQL.",13,(255,220,225),"reg","lm")
    # shard KPIs overlapping hero bottom -> angled cards straddling
    kpis=[("TEAMS","4",RED),("PLAYERS","10",PURPLEL),("MATCHES","6",GREEN),("WIN RATE","58%",AMBER)]
    x=24
    for label,val,col in kpis:
        box=[x,338,x+276,448]
        # glow shadow
        sh=Image.new("RGBA",(W,H),(0,0,0,0)); sd=ImageDraw.Draw(sh); chamfer(sd,[box[0]+6,box[1]+8,box[2]+6,box[3]+8],16,fill=col+(70,))
        sh=sh.filter(ImageFilter.GaussianBlur(10)); img.alpha_composite(sh); d=ImageDraw.Draw(img)
        chamfer(d,box,16,CARD,BORDER)
        d.polygon([(box[0],box[1]),(box[0]+92,box[1]),(box[0]+74,box[1]+28),(box[0],box[1]+28)],fill=col)
        txt(d,(box[0]+14,box[1]+14),label,10,(10,10,12),"bold","lm")
        txt(d,(box[0]+22,box[1]+48),val,36,TEXT,"impact","lt")
        # mini spark bars
        for i in range(5):
            h=8+i*4; d.rectangle([box[0]+170+i*18,box[1]+102-h,box[0]+182+i*18,box[1]+102],fill=col if i<4 else BORDER)
        txt(d,(box[0]+22,box[1]+100),"▲ vs last split",10,MUTED,"bold","lt")
        x+=296
    # Recent matches broadcast rows (slanted)
    txt(d,(24,482),"RECENT MATCHES",16,TEXT,"impact","lm"); txt(d,(210,482),"// match center feed",11,DIM,"mono","lm")
    slant_btn(img,[1000,462,1176,494],"VIEW ALL  →",RED,size=12); d=ImageDraw.Draw(img)
    rows=[("#1001","SENTINELS","2 - 1","CLOUD9","WIN",GREEN),("#1002","G2 ESPORTS","1 - 2","FNATIC","LOSS",RED),("#1003","DRX","2 - 0","T1","WIN",GREEN)]
    y=502
    for mid,a,sc,b,res,col in rows:
        pts=[(24,y+12),(1176,y),(1164,y+44),(36,y+56)]
        d.polygon(pts,fill=(16,20,28),outline=BORDER)
        d.polygon([(24,y+12),(60,y+11),(52,y+55),(36,y+56)],fill=col)
        txt(d,(78,y+28),mid,12,DIM,"mono","lm"); txt(d,(190,y+27),a,15,TEXT,"impact","lm")
        txt(d,(600,y+27),sc,18,col,"impact","mm"); txt(d,(720,y+27),b,15,TEXT,"impact","lm")
        txt(d,(1000,y+27),res,13,col,"bold","mm"); txt(d,(1120,y+27),"››",16,col,"bold","mm")
        y+=64
    # MVP spotlight strip bottom
    box=[24,704,1176,764]
    img=grad_poly(img,[(24,704),(1176,704),(1150,764),(24,764)],(24,16,44),(60,10,24)); d=ImageDraw.Draw(img)
    txt(d,(48,734),"» MVP SPOTLIGHT",13,AMBER,"impact","lm")
    txt(d,(250,734),"SCREAM",18,TEXT,"impact","lm"); txt(d,(380,734),"PERF 142.5   •   K/D 1.42   •   AVG DMG 241",12,MUTED,"bold","lm")
    footer(d); save(img,"ui-dashboard.png")

# ---------------- TEAMS ----------------
def teams():
    img=bg(); d=header(img,"Teams"); page_title(d,"// 02 SQUAD REGISTRY","Teams Registry")
    slant_btn(img,[980,96,1176,132],"+ REGISTER TEAM",RED,size=13); d=ImageDraw.Draw(img)
    # region tabs slanted
    tabs=[("ALL REGIONS",True,RED),("NORTH AMERICA",False,PURPLEL),("EUROPE",False,PURPLEL),("ASIA",False,AMBER)]
    x=24
    for label,act,col in tabs:
        w=170 if label=="NORTH AMERICA" else 130
        pts=[(x+12,158),(x+w,158),(x+w-12,194),(x,194)]
        d.polygon(pts,fill=col if act else (16,20,28),outline=col if act else BORDER)
        txt(d,(x+w//2,176),label,12,(255,255,255) if act else MUTED,"bold","mm"); x+=w+14
    slant_btn(img,[1010,158,1090,194],"GRID",PURPLE,size=12); slant_btn(img,[1096,158,1176,194],"LIST",CARD,tcol=MUTED,size=12); d=ImageDraw.Draw(img)
    data=[("#01","C9","CLOUD9","NA",RED,3),("#02","G2","G2 ESPORTS","EU",PURPLEL,2),("#03","DRX","DRX","ASIA",AMBER,5),
          ("#04","SEN","SENTINELS","NA",RED,4),("#05","FNC","FNATIC","EU",PURPLEL,5),("#06","T1","T1","ASIA",AMBER,3)]
    roles=["DUELIST","INITIATOR","CONTROLLER","SENTINEL","FLEX"]
    pos=[(24,222),(416,222),(808,222),(24,486),(416,486),(808,486)]
    for (tid,mono,name,reg,col,filled),(x,y) in zip(data,pos):
        # glow border colour top slant
        chamfer(d,[x,y,x+364,y+240],18,CARD,BORDER)
        d.polygon([(x,y),(x+364,y),(x+330,y+34),(x+34,y+34)],fill=col)  # angled top band clipped approx
        # redraw inner to keep band trapezoid over card: overlay card below band
        d.polygon([(x+34,y+34),(x+330,y+34),(x+364,y+240),(x,y+240)],fill=CARD)
        d.rectangle([x,y+34,x+364,y+36],fill=CARD)
        # watermark big mono
        txt(d,(x+340,y+120),mono,64,(255,255,255),"impact","rm")
        # region chip slanted
        d.polygon([(x+16,y+48),(x+104,y+48),(x+94,y+72),(x+6,y+72)],fill=col)
        txt(d,(x+55,y+60),reg+"  //  "+tid,10,(255,255,255),"bold","mm")
        # monogram shard
        shp=[(x+16,y+86),(x+76,y+86),(x+64,y+146),(x+4,y+146)]
        d.polygon(shp,fill=CARD2,outline=col,width=2); txt(d,(x+40,y+116),mono,20,col,"impact","mm")
        txt(d,(x+88,y+104),name,19,TEXT,"impact","lm"); txt(d,(x+88,y+128),f"{filled}/5 ACTIVE ROSTER",10,MUTED,"bold","lm")
        # chevron pips
        cx=x+20
        for i in range(5):
            pts=[(cx,y+162),(cx+16,y+162),(cx+22,y+178),(cx+6,y+178)]
            d.polygon(pts,fill=col if i<filled else CARD2,outline=col if i<filled else BORDER,width=1); cx+=28
        txt(d,(x+200,y+170),roles[filled-1]+" ×"+str(filled),10,col,"bold","lm")
        # progress slash bar
        d.polygon([(x+16,y+192),(x+348,y+192),(x+340,y+200),(x+8,y+200)],fill=CARD2)
        pw=int(332*filled/5); d.polygon([(x+16,y+192),(x+16+pw,y+192),(x+8+pw,y+200),(x+8,y+200)],fill=col)
        # actions
        slant_btn(img,[x+16,y+208,x+160,y+234],"EDIT",CARD2,tcol=MUTED,size=11)
        slant_btn(img,[x+200,y+208,x+348,y+234],"VIEW SQUAD ›",col,tcol=(255,255,255),size=11)
        d=ImageDraw.Draw(img)
    save(img,"ui-teams.png")

# ---------------- PLAYERS ----------------
def players():
    img=bg(); d=header(img,"Players"); page_title(d,"// 03 COMPETITORS","Player Roster")
    # big featured spotlight left angled
    # starburst VS-like polygon behind featured
    box=[24,176,400,748]
    img=grad_poly(img,[(24,176),(400,176),(400,748),(24,748)],(70,9,20),(38,12,72)); d=ImageDraw.Draw(img)
    def feat_stripes(od):
        for i,xx in enumerate(range(40,400,52)):
            od.polygon([(xx,748),(xx+14,748),(xx+180,176),(xx+166,176)],fill=(255,255,255,18))
    d=overlay(img,feat_stripes)
    # silhouette
    cx,cy=212,330
    d.ellipse([cx-44,cy-70,cx+44,cy+18],fill=(7,8,13))
    d.polygon([(cx-86,cy+150),(cx-40,cy+20),(cx+40,cy+20),(cx+86,cy+150)],fill=(7,8,13))
    crosshair(d,cx,cy-20,86,(255,255,255))
    slant_btn(img,[150,452,274,484],"» FEATURED",AMBER,tcol=(10,10,10),size=12); d=ImageDraw.Draw(img)
    img=skew_title(img,"SCREAM",(120,500),44,(255,255,255)); d=ImageDraw.Draw(img)
    txt(d,(212,576),"CLOUD9  //  DUELIST",13,(255,200,205),"bold","mm")
    # stat bars
    stats=[("K/D",1.42,95),("ASSISTS",18.5,78),("DMG",241,88)]
    y=606
    for lab,v,p in stats:
        txt(d,(70,y),lab,10,(255,255,255),"bold","lm"); txt(d,(354,y),str(v),12,AMBER,"bold","rm")
        d.polygon([(70,y+10),(354,y+10),(346,y+20),(62,y+20)],fill=(0,0,0))
        w=int(276*p/100); d.polygon([(70,y+10),(70+w,y+10),(62+w,y+20),(62,y+20)],fill=AMBER); y+=32
    txt(d,(212,722),"PERF SCORE   142.5",16,TEXT,"impact","mm")
    # right roster as slanted rows with role pills + mini bars
    txt(d,(436,196),"ACTIVE ROSTER",16,TEXT,"impact","lm")
    # search shard
    d.polygon([(900,176),(1176,176),(1164,212),(888,212)],fill=CARD2,outline=BORDER)
    txt(d,(916,194),"SEARCH BY IGN...",12,DIM,"bold","lm")
    slant_btn(img,[436,216,620,250],"+ ENROLL PLAYER",RED,size=12); d=ImageDraw.Draw(img)
    rows=[("#1","SCREAM","DUELIST","C9",RED,95),("#2","TENZ","SENTINEL","C9",GREEN,82),("#3","ZEKKEN","CONTROLLER","G2",PURPLEL,80),
          ("#4","MADA","INITIATOR","G2",PURPLEL,70),("#5","ZMJJKK","DUELIST","DRX",AMBER,76),("#6","CHRONICLE","SENTINEL","FNC",PURPLEL,68),("#7","SOMETHING","CONTROLLER","DRX",AMBER,64)]
    y=266
    for pid,ign,role,team,col,p in rows:
        pts=[(436,y+8),(1176,y),(1162,y+52),(450,y+60)]
        d.polygon(pts,fill=CARD,outline=BORDER)
        d.polygon([(436,y+8),(466,y+7),(458,y+59),(450,y+60)],fill=col)
        txt(d,(482,y+30),pid,13,DIM,"mono","lm"); txt(d,(540,y+29),ign,16,TEXT,"impact","lm")
        # role pill slanted
        d.polygon([(720,y+16),(832,y+14),(824,y+38),(712,y+40)],fill=(10,13,19),outline=col,width=2)
        txt(d,(772,y+27),role,10,col,"bold","mm")
        txt(d,(860,y+29),team,13,MUTED,"bold","lm")
        # perf mini bar
        d.rectangle([950,y+24,1050,y+32],fill=CARD2)
        d.rectangle([950,y+24,950+int(100*p/100),y+32],fill=col)
        txt(d,(1058,y+28),str(p),12,col,"bold","lm")
        slant_btn(img,[1106,y+16,1170,y+44],"›",col,size=14); d=ImageDraw.Draw(img)
        y+=68
    # enroll tip bottom right
    txt(d,(806,748),"DUPLICATE IGNS REJECTED BY API   ///   ROLE TRANSFER VIA EDIT",10,DIM,"mono","mm")
    save(img,"ui-players.png")

# ---------------- MATCHES (VERSUS screen) ----------------
def matches():
    img=bg(); d=header(img,"Matches"); page_title(d,"// 04 FIXTURES","Match Center")
    slant_btn(img,[976,96,1176,132],"+ SCHEDULE",RED,size=13); d=ImageDraw.Draw(img)
    # VS stage
    # left team panel angled inward
    left=[(24,176),(520,176),(600,430),(24,430)]
    right=[(1176,176),(680,430),(1176,430)]
    right=[(1176,176),(680,176),(600,430),(1176,430)]
    img=grad_poly(img,left,(16,20,36),(90,14,30)); img=grad_poly(img,right,(26,14,52),(14,26,36)); d=ImageDraw.Draw(img)
    # centre line
    d.line([(600,176),(600,430)],fill=(255,255,255),width=2)
    # diagonal slashes across stage (translucent -> overlay)
    def stage_slashes(od):
        for xx in range(60,1140,90):
            od.line([(xx,430),(xx+120,176)],fill=(255,255,255,18),width=10)
    d=overlay(img,stage_slashes)
    # team A
    txt(d,(90,220),"TEAM A  //  #1",11,RED,"bold","lm")
    d.polygon([(90,240),(190,240),(172,330),(72,330)],fill=CARD2,outline=RED,width=3); txt(d,(131,285),"SEN",28,RED,"impact","mm")
    txt(d,(90,362),"SENTINELS",30,TEXT,"impact","lm"); txt(d,(90,394),"NA  •  4/5 ACTIVE",11,MUTED,"bold","lm")
    # team B
    txt(d,(1110,220),"TEAM B  //  #5",11,PURPLEL,"bold","rm")
    d.polygon([(1010,240),(1110,240),(1128,330),(1028,330)],fill=CARD2,outline=PURPLEL,width=3); txt(d,(1069,285),"FNC",28,PURPLEL,"impact","mm")
    txt(d,(1110,362),"FNATIC",30,TEXT,"impact","rm"); txt(d,(1110,394),"EU  •  5/5 ACTIVE",11,MUTED,"bold","rm")
    # VS starburst centre
    cx,cy=600,303; outer=[];
    for i in range(24):
        ang=math.pi*i/12; r=86 if i%2==0 else 58
        outer.append((cx+math.cos(ang)*r,cy+math.sin(ang)*r))
    d.polygon(outer,fill=RED,outline=(255,255,255),width=2)
    txt(d,(cx,cy-8),"VS",34,(255,255,255),"impact","mm"); txt(d,(cx,cy+22),"BO3",11,(255,255,255),"bold","mm")
    crosshair(d,cx,cy,118,(255,255,255))
    # date / status under stage
    txt(d,(600,448),"2026-12-15   ///   UPCOMING",11,AMBER,"bold","mm")
    # schedule form strip + fixtures list
    txt(d,(24,466),"SCHEDULE FIXTURE",15,TEXT,"impact","lm")
    fields=["MATCH ID","TEAM A","TEAM B","DATE"]
    x=24
    for f in fields:
        d.polygon([(x+10,486),(x+270,486),(x+260,526),(x,526)],fill=CARD2,outline=BORDER)
        txt(d,(x+18,506),f+" ...",12,MUTED,"bold","lm"); x+=288
    slant_btn(img,[24,540,380,578],"SCHEDULE MATCH  →",RED,size=13); d=ImageDraw.Draw(img)
    txt(d,(420,559),"WINNER = BLANK UNTIL RESULT IS RECORDED",11,DIM,"mono","lm")
    # fixture rows
    fix=[("#1006","DRX","2 — 0","T1","WIN • DRX",GREEN),("#1007","CLOUD9","1 — 2","G2","WIN • G2",PURPLEL),("#1008","LIQUID","VS","NRG","UPCOMING",AMBER)]
    y=596
    for mid,a,sc,b,st,col in fix:
        pts=[(24,y+8),(1176,y),(1162,y+42),(38,y+50)]
        d.polygon(pts,fill=CARD,outline=BORDER); d.polygon([(24,y+8),(58,y+7),(50,y+49),(38,y+50)],fill=col)
        txt(d,(76,y+25),mid,12,DIM,"mono","lm"); txt(d,(180,y+24),a,15,TEXT,"impact","lm")
        txt(d,(500,y+24),sc,16,col,"impact","lm"); txt(d,(620,y+24),b,15,TEXT,"impact","lm")
        d.polygon([(930,y+12),(1110,y+10),(1102,y+38),(922,y+40)],fill=(10,13,19),outline=col,width=2)
        txt(d,(1016,y+25),st,11,col,"bold","mm"); y+=56
    save(img,"ui-matches.png")

# ---------------- ANALYTICS (elevated version of liked one) ----------------
def analytics():
    img=bg(); d=header(img,"Analytics"); page_title(d,"// 05 PERFORMANCE","Analytics & Leaderboard")
    slant_btn(img,[940,96,1176,132],"REFRESH DATA",PURPLE,size=12); d=ImageDraw.Draw(img)
    # --- Bar chart card with glow (full width) ---
    chamfer(d,[24,168,1176,498],18,CARD,BORDER)
    txt(d,(52,196),"PERFORMANCE SCORE",17,TEXT,"impact","lm")
    txt(d,(52,218),"perf = K/D×100 + assists×2 + dmg×0.01 + MVP×25 + aces×15",11,MUTED,"mono","lm")
    # gridlines
    for gv in [0,50,100,150]:
        gx=200+int(860*gv/150); d.line([(gx,246),(gx,452)],fill=(255,255,255,20),width=1); txt(d,(gx,462),str(gv),9,DIM,"mono","mm")
    data=[("SCREAM",142,RED),("TENZ",131,PURPLEL),("ZEKKEN",128,AMBER),("MADA",112,GREEN),("CHRON",104,PURPLEL),("ZMJJKK",98,RED)]
    y=252
    for name,score,col in data:
        txt(d,(52,y+11),name,12,TEXT,"bold","lm")
        # glow copy
        sh=Image.new("RGBA",(W,H),(0,0,0,0)); sd=ImageDraw.Draw(sh)
        w=int(860*score/150); sd.rounded_rectangle([198,y+2,198+w,y+22],radius=8,fill=col+(180,))
        sh=sh.filter(ImageFilter.GaussianBlur(6)); img.alpha_composite(sh); d=ImageDraw.Draw(img)
        d.rounded_rectangle([198,y+2,1060,y+22],radius=10,fill=CARD2,outline=BORDER)
        d.rounded_rectangle([198,y+2,198+w,y+22],radius=10,fill=col)
        # diagonal shine stripes clipped approx (translucent -> overlay)
        def shine(od,sx0=210,w_=w,y_=y):
            for sx in range(sx0,198+w_-10,26):
                od.line([(sx,y_+20),(sx+10,y_+4)],fill=(255,255,255,70),width=4)
        d=overlay(img,shine)
        txt(d,(1074,y+12),str(score),13,col,"bold","lm"); y+=36
    # Leaderboard table angled header (full width)
    chamfer(d,[24,522,1176,762],18,CARD,BORDER)
    txt(d,(52,550),"LEADERBOARD REPORT",17,TEXT,"impact","lm")
    def _pill(od): od.polygon([(880,538),(1152,538),(1140,564),(868,564)],fill=(124,58,173,60),outline=PURPLEL)
    d=overlay(img,_pill)
    txt(d,(1010,551),"GET /api/reports/leaderboard",10,PURPLEL,"mono","mm")
    heads=[("RK",60),("PLAYER",130),("TEAM",360),("K/D",560),("AST",700),("DMG",840),("PERF",1000)]
    for htxt,hx in heads: txt(d,(hx,584),htxt,10,DIM,"bold","lm")
    d.line([(52,596),(1148,596)],fill=BORDER,width=1)
    rows=[("1","SCREAM","CLOUD9","1.42","18.5","241","142.5",RED),("2","TENZ","CLOUD9","1.31","16.0","218","131.0",PURPLEL),("3","ZEKKEN","G2","1.28","15.2","205","128.4",AMBER),("4","MADA","G2","1.18","14.1","196","112.0",GREEN),("5","ZMJJKK","DRX","1.12","13.0","188","98.0",RED)]
    y=602
    for r in rows:
        pts=[(52,y+4),(1148,y),(1142,y+26),(58,y+30)]; d.polygon(pts,fill=CARD2,outline=BORDER)
        # rank shard
        d.polygon([(52,y+4),(82,y+3),(76,y+29),(58,y+30)],fill=r[7]); txt(d,(68,y+17),r[0],13,(255,255,255),"bold","mm")
        xs=[130,360,560,700,840,1000]; cols=[TEXT,MUTED,TEXT,TEXT,TEXT,r[7]]
        for v,hx,c in zip(r[1:7],xs,cols): txt(d,(hx,y+15),v,12,c,"bold","lm")
        y+=32
    save(img,"ui-analytics.png")

if __name__=="__main__":
    os.makedirs(OUT,exist_ok=True)
    dashboard(); teams(); players(); matches(); analytics(); print("DONE")
