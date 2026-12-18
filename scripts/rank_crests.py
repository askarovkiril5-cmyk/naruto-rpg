"""Nine martial crests for the medallions. Camera on +Z, dimensions in seal radii."""
from math import sin, cos, pi, hypot

RANKS = ('academy', 'genin', 'chunin', 'tokubetsu', 'jonin', 'anbu', 'sannin', 'kage', 'legend')


def beam(a, b, c, i, n):
    t = i/n
    return tuple((1-t)**2*p + 2*(1-t)*t*q + t*t*r for p, q, r in zip(a,b,c))


def build(name, api):
    tier = RANKS.index(name)
    G, L, S, D, E, I = api.gold, api.light, api.steel, api.dark, api.gem, api.ink
    metal = G if tier >= 6 else S
    accent = G if tier in (0,2,4,5) else L
    angle, sign = 0, 1

    def xy(x,y):
        return sign*x*cos(angle)-y*sin(angle), sign*x*sin(angle)+y*cos(angle)

    def plate(points, z, mat, bevel=.028, depth=.10):
        pts = [xy(x,y) for x,y in points]
        if sum(x*v-y*u for (x,y),(u,v) in zip(pts,pts[1:]+pts[:1])) < 0:
            pts.reverse()
        api.plate(pts,z,depth,bevel,mat)

    def stripe(points,z,w,mat):
        api.line([(*xy(x,y),z) for x,y in points],w,mat)

    def peg(x,y,z,r,mat):
        api.orb(*xy(x,y),z,r,r,.65*r,mat)

    def gem(x,y,z,r,mat=E):
        api.ring(*xy(x,y),z,r*.96,r*.22,accent)
        api.stone(*xy(x,y),z+.01,r,mat,8)

    def rib(a, b, c, width, z, h, mat, edge):
        """Curved blade with raised, non-planar central spine and rolled edges."""
        import bpy
        left, right, spine = [], [], []
        n = 13
        for k in range(n+1):
            t = k/n
            x,y = beam(a,b,c,k,n)
            dx,dy = [(1-t)*(q-p)+t*(r-q) for p,q,r in zip(a,b,c)]
            profile = .035+.965*sin(pi*t)**.78
            w = width*profile / max(hypot(dx,dy),1.e-5)
            left.append(xy(x-w*dy,y+w*dx))
            right.append(xy(x+w*dy,y-w*dx))
            spine.append((*xy(x-.15*w*dy,y+.15*w*dx),z+h*profile))
        verts = [p for k in range(n+1) for p in [(*left[k],z),spine[k],(*right[k],z)]]
        faces = []
        for j in range(0,n*3,3):
            faces += [(j,j+1,j+4,j+3),(j+1,j+2,j+5,j+4)]
        # A folded return closes the reverse when inspected edge-on or from behind.
        offset=len(verts)
        verts.extend((x,y,z-.028-.40*(height-z)) for x,y,height in spine)
        for i in range(n):
            j, k = 3*i, offset+i
            faces += [(j,j+3,k+1,k), (k,k+1,j+5,j+2)]
        faces += [(0,offset,2,1),(3*n,3*n+1,3*n+2,offset+n)]
        if sign < 0:
            faces = [face[::-1] for face in faces]
        mesh = bpy.data.meshes.new('Forged rib')
        mesh.from_pydata(verts,[],faces)
        mesh.materials.append(mat)
        obj = bpy.data.objects.new('Forged rib',mesh)
        bpy.context.scene.collection.objects.link(obj)
        for rim in (left,right):
            api.line([(x,y,z) for x,y in rim],.014,edge)
        api.line(spine,.011,edge)

    def arc(r,start,end,z,w,mat):
        stripe([(r*sin(start+(end-start)*k/16), r*cos(start+(end-start)*k/16)) for k in range(17)],z,w,mat)

    def lames(count, top, edge, mat):
        """Overlapping embossed shoulder guards with two rows of lacing."""
        for j in reversed(range(count)):
            y=top-.30*j
            x=edge-.04*j
            z=.065-.065*j
            plate([(1.056,y+.12),(x-.20,y+.23),(x,y-.17),(x-.28,y-.30),(1.056,y-.24)],z,mat)
            plate([(1.07,y+.07),(x-.23,y+.16),(x-.08,y-.13),(x-.29,y-.22),(1.07,y-.17)],z+.025,D,.016,.045)
            stripe([(1.08,y-.19),(x-.27,y-.26),(x-.05,y-.16)],z+.034,.022,accent)
            for xx in (x-.46,x-.28):
                stripe([(xx-.04,y+.075),(xx+.03,y-.12)],z+.062,.027,E)
                peg(xx+.03,y-.125,z+.065,.034,accent)

    # Construct the unique outer silhouette before seating the lacquer dial.
    if name == 'academy':
        # Four openwork curled lobes of a mokko sword guard.
        for i in range(4):
            angle = i*pi/2
            for rr,w,mat,z in ((.60,.144,D,-.149),(.60,.082,G,-.084),(.495,.028,L,-.031)):
                api.ring(*xy(0,.99),z,rr,w,mat)
            plate([(-.42,1.04),(-.35,1.33),(0,1.54),(.35,1.33),(.42,1.04)],.01,S)
            plate([(-.34,1.08),(0,1.42),(.34,1.08)],.045,I,.018,.06)
            gem(0,1.40,.081,.116)
            for sign in (-1,1):
                rib((.05,1.17),(.52,1.64),(1.12,1.14),.092,.02,.11,E,G)
                peg(.43,1.45,.104,.042,L)
            sign=1
            plate([(.77,.98),(1.18,1.18),(.98,.77)],.045,G)
            peg(1.005,1.005,.056,.067,S)

    elif name == 'genin':
        # Four swept, pointed blades with pierced tangs.
        for i in range(4):
            angle=i*pi/2
            plate([(-.90,.66),(-.44,1.31),(.35,1.90),(.22,1.34),(.42,1.03),(.95,.65)],-.046,D)
            plate([(-.78,.76),(-.38,1.30),(.30,1.82),(.15,1.33),(.35,1.04),(.82,.74)],.025,S)
            plate([(-.56,.97),(.21,1.71),(.055,1.31),(.27,1.035)],.057,E,.016,.048)
            stripe([(-.35,1.15),(.137,1.56),(.02,1.31)],.077,.015,L)
            plate([(.61,.76),(.93,1.07),(1.21,.93),(.87,.58)],-.085,S)
            api.ring(*xy(.96,.892),-.042,.113,.04,D)
            peg(.96,.892,-.039,.088,E)

    elif name == 'chunin':
        # A pointed forest shield; forged leaves carried on the side rails.
        plate([(0,1.71),(1.53,1.03),(1.49,-.24),(1.13,-1.01),(0,-1.88),
               (-1.13,-1.01),(-1.49,-.24),(-1.53,1.03)],-.108,S,.064,.17)
        plate([(0,1.58),(1.42,.94),(1.39,-.22),(1.03,-.93),(0,-1.72),
               (-1.03,-.93),(-1.39,-.22),(-1.42,.94)],-.015,D,.04,.11)
        for sign in (-1,1):
            stripe([(0,1.48),(1.32,.89),(1.28,-.20),(.96,-.86),(0,-1.59)],.026,.023,G)
            for j in range(3):
                rib((1.01-.15*j,.08-.54*j),(1.41-.09*j,.23-.38*j),
                    (1.78-.135*j,1.17-.68*j),.17,.05,.115,E,S)
            rib((.08,1.2),(.51,1.42),(.99,1.18),.099,.039,.095,E,G)
        gem(0,1.427,.063,.114)
        gem(0,-1.455,.062,.131)

    elif name == 'tokubetsu':
        # Storm compass, twin hoops and diagonal, tapered thunderbolts.
        api.ring(0,0,-.076,1.38,.109,D)
        api.ring(0,0,.0,1.43,.041,S)
        api.ring(0,0,.014,1.296,.026,E)
        for i in range(4):
            angle=i*pi/2
            plate([(-.30,1.07),(-.21,1.47),(0,1.89),(.21,1.47),(.30,1.07)],.049,S)
            rib((0,1.13),(0,1.39),(0,1.797),.141,.06,.135,E,L)
            plate([(.36,1.05),(1.18,1.24),(1.14,1.08),(1.56,1.15),
                   (.83,.52),(.91,.78),(.60,.74)],-.02,S)
            plate([(.56,1.03),(1.09,1.155),(1.01,.99),(1.36,1.062),
                   (.93,.703),(1.02,.885),(.71,.83)],.023,E,.015,.063)
            for j in range(3):
                t=.255+.102*j
                stripe([(1.30*sin(t),1.30*cos(t)),(1.413*sin(t),1.413*cos(t))],.055,.017,L)

    elif name == 'jonin':
        # A crested general's helmet with linked violet lamellar guards.
        for sign in (-1,1):
            lames(3,.19,1.79,S)
            plate([(.0,1.45),(.64,1.31),(1.24,.78),(1.7,.69),(1.51,.30),(.73,.27),(.0,.84)],-.019,S)
            stripe([(.16,1.31),(.60,1.19),(1.18,.65),(1.54,.56)],.082,.045,D)
            rib((.06,1.15),(.98,1.12),(1.78,1.54),.181,.095,.136,E,G)
            rib((.59,.98),(1.28,.73),(1.64,1.08),.116,.102,.105,D,L)
            rib((.016,-1.622),(.75,-1.404),(1.21,-.756),.134,.037,.11,E,S)
        sign=1
        plate([(0,1.887),(.285,1.421),(0,1.041),(-.285,1.421)],.127,G)
        gem(0,1.433,.181,.174)
        gem(0,-1.415,.081,.132)

    elif name == 'anbu':
        # Carved fox mask outline with long ears and fang-like cheek guards.
        for sign in (-1,1):
            plate([(.25,1.03),(.84,1.346),(1.58,1.854),(1.53,.755),
                   (1.38,.19),(1.59,-.29),(.49,-1.61),(.35,-1.02)],-.056,D)
            plate([(.437,1.029),(1.498,1.73),(1.458,.764),(1.28,.22),(.97,.15)],.025,api.ivory)
            plate([(.691,1.092),(1.424,1.584),(1.217,.597)],.072,I)
            rib((.905,.88),(1.191,1.081),(1.387,1.484),.112,.091,.127,E,L)
            rib((.723,.947),(1.45,.691),(1.735,-.027),.192,.082,.142,S,D)
            rib((1.016,.16),(1.389,.411),(1.617,.686),.103,.177,.099,E,L)
            for j in range(3):
                rib((1.611-.157*j,.014-.305*j),(1.274-.15*j,-.55-.235*j),
                    (.694-.167*j,-1.05-.293*j),.137,.063-.025*j,.11,api.ivory,D)
                stripe([(1.453-.153*j,-.179-.306*j),(1.271-.15*j,-.416-.245*j)],.19-.025*j,.031,E)
        sign=1
        plate([(0,1.554),(.467,1.15),(0,1.009),(-.467,1.15)],.092,D)
        gem(0,1.317,.122,.119)
        plate([(0,-1.837),(.477,-1.063),(-.477,-1.063)],.028,S)
        rib((0,-1.199),(0,-1.472),(0,-1.76),.144,.042,.109,E,D)

    elif name == 'sannin':
        # A miniature shrine: layered, upturned eaves, pillars and pendant cords.
        for sign in (-1,1):
            plate([(1.016,.939),(1.421,.94),(1.575,-1.204),(1.227,-1.204)],-.147,G)
            plate([(1.126,.74),(1.327,.81),(1.476,-1.06),(1.318,-1.06)],-.094,api.red)
            for y in (-.93,.57):
                x=1.317-.083*y
                plate([(x-.244,y+.102),(x+.244,y+.102),(x+.277,y-.112),(x-.277,y-.112)],-.008,D)
                stripe([(x-.2,y),(x+.212,y)],.026,.028,G)
                peg(x,y,.069,.069,E)
            stripe([(1.54,.97),(1.713,.533),(1.713,-.013)],-.025,.037,L)
            gem(1.713,-.029,.018,.091)
            for i in (-1,0,1):
                stripe([(1.713,-.091),(1.713+.099*i,-.453+.077*abs(i))],.02,.038,api.red)
            for j in (1,0):
                y=1.73-.396*j
                w=1.424+.434*j
                z=.09-.079*j
                plate([(-.005,y),(w*.62,y-.376),(w,y-.305),(w*.838,y-.616),(.0,y-.434)],z,D)
                stripe([(0,y),(w*.62,y-.376),(w,y-.305)],z+.041,.046,G)
                stripe([(.0,y-.345),(w*.77,y-.532),(w*.944,y-.453)],z+.037,.024,L)
                for i in range(1,6):
                    stripe([(i*w*.113,y-.058*i-.04),(i*w*.119,y-.065*i-.20)],z+.033,.015,G)
            rib((.035,-1.636),(.76,-1.315),(1.447,-1.261),.139,.067,.108,E,G)
        gem(0,1.575,.151,.133)
        gem(0,-1.427,.139,.137)

    elif name == 'kage':
        # Imperial kabuto, large gilt crescent, flared red lames and face guard.
        for sign in (-1,1):
            lames(4,.346,1.854,api.red)
            rib((.045,1.139),(.821,1.777),(1.51,.491),.257,-.079,.146,api.red,G)
            rib((.237,1.086),(1.278,.717),(1.829,1.841),.24,.113,.17,G,L)
            rib((.22,1.109),(1.221,.626),(1.855,.897),.121,.075,.122,api.red,G)
            plate([(.042,-1.631),(1.286,-.635),(1.324,-1.036),(.0,-1.814)],.086,G)
            stripe([(.131,-1.633),(1.163,-.955)],.119,.033,D)
            rib((.18,-1.531),(.584,-1.033),(1.032,-.911),.141,.075,.134,api.red,L)
        sign=1
        plate([(0,1.902),(.427,1.308),(0,1.063),(-.427,1.308)],.157,G)
        plate([(0,1.788),(.289,1.333),(0,1.195),(-.289,1.333)],.203,I)
        gem(0,1.416,.241,.164)
        gem(0,-1.433,.113,.147)

    else:
        # Solar crown. Eight flame petals alternate with diamond-set spokes.
        api.ring(0,0,-.12,1.566,.065,G)
        api.ring(0,0,-.04,1.465,.023,L)
        for i in range(8):
            angle=pi*i/4
            plate([(-.277,1.178),(-.215,1.58),(0,1.907),(.215,1.58),(.277,1.178)],.03,G)
            plate([(-.206,1.23),(-.168,1.545),(0,1.801),(.168,1.545),(.206,1.23)],.087,D)
            gem(0,1.46,.117,.136,E if i%2 else api.red)
            angle+=pi/8
            rib((0,1.145),(-.285,1.601),(.059,1.984),.17,.105,.147,E,L)
            rib((0,1.177),(.331,1.52),(.069,1.913),.105,.117,.144,G,L)

    # Metal collar with individual enamel channels and applied fasteners.
    outer = G if tier in (0,4,6,7,8) else S
    api.ring(0,0,-.058,1.071,.152,D)
    api.ring(0,0,.016,1.127,.084,outer)
    api.ring(0,0,.106,1.072,.027,L if tier>=6 else S)
    api.ring(0,0,.092,1.186,.022,accent)
    sign = 1
    for i in range(8):
        angle=pi*i/4
        arc(1.128,.082,.704,.097,.032,I)
        arc(1.128,.101,.685,.116,.019,E)
        if i%2 == 0:
            gem(0,1.128,.137,.074)
        else:
            peg(0,1.128,.109,.062,accent)

