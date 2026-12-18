"""Sculpted miniature centrepieces in local medal coordinates, front along +Z."""
from math import sin, cos, pi, hypot, atan2
import bpy


def surface(label, rows, material, smooth=False):
    # Rows are sections along the object's spine, columns follow its curvature.
    n = len(rows[0])
    vertices = [v for row in rows for v in row]
    faces = []
    for i in range(len(rows)-1):
        for j in range(n-1):
            k = i*n+j
            f = (k,k+1,k+1+n,k+n)
            a,b,c = (vertices[t] for t in f[:3])
            if (b[0]-a[0])*(c[1]-a[1]) < (b[1]-a[1])*(c[0]-a[0]):
                f = f[::-1]
            faces.append(f)
    mesh = bpy.data.meshes.new(label)
    mesh.from_pydata(vertices,[],faces)
    mesh.materials.append(material)
    mesh.update()
    if smooth:
        for face in mesh.polygons:
            face.use_smooth = True
    bpy.context.collection.objects.link(bpy.data.objects.new(label,mesh))


def build(name, api):
    G,L,S,D,J,R,K,I = api.gold,api.light,api.steel,api.dark,api.gem,api.red,api.ink,api.ivory
    ring,orb,stone = api.ring,api.orb,api.stone

    def p(points,z,m,b=.025,h=.065):
        # Keep winding consistent even for mirrored contours.
        if sum(a*d-bb*c for (a,bb),(c,d) in zip(points,points[1:]+points[:1])) < 0:
            points=points[::-1]
        api.plate(points,z,h,b,m)

    def wire(points,z,m,r=.016):
        api.line([(x,y,z) for x,y in points],r,m)

    def box(x,y,w,h,z,m,b=.017):
        p([(x-w,y-h),(x+w,y-h),(x+w,y+h),(x-w,y+h)],z,m,b)

    def curve(pts,n=18):
        out=[]
        for j in range(n+1):
            f=j/n
            a=pts
            while len(a)>1:
                a=[(x*(1-f)+u*f,y*(1-f)+v*f) for (x,y),(u,v) in zip(a,a[1:])]
            out.append(a[0])
        return out

    def transform(x,y,angle):
        return lambda u,v: (x+u*cos(angle)-v*sin(angle),y+u*sin(angle)+v*cos(angle))

    def blade(start,end,width,z,m,arc=0,depth=.10,soft=False):
        # Curved forged ridge with a separate bright sharpened edge.
        x,y=start
        dx,dy=end[0]-x,end[1]-y
        length=hypot(dx,dy)
        T=transform(x,y,atan2(dy,dx))
        rows=[]
        for i in range(19):
            t=i/18
            w=width*(.003+sin(pi*t)**.78)*(1.3-.6*t)
            rows.append([(*T(length*t,w*u+arc*sin(pi*t)),z+depth*v*sin(pi*t)**.56)
                         for u,v in [(-1,0),(-.78,.32),(-.12,1),(.09,1),(.91,.26),(1,0)]])
        surface('Forged ridge',[r[1:] for r in rows],m,soft)
        surface('Edge',[r[:2] for r in rows],L)

    def studs(count,r,z,m,size=.022,a=0):
        for i in range(count):
            t=i*2*pi/count+a
            orb(r*cos(t),r*sin(t),z,size,size,size,m)

    if name=='first_step':
        # Split leaf. Raised rib, folded barbs, gilded vein down the spine.
        T=transform(0,0,pi/4)
        for sign in [-1,1]:
            rows=[]
            for k in range(25):
                t=k/24
                w=.48*(.003+sin(pi*t)**.88)
                rows.append([(*T(t*1.67-.65,w*v*sign),.09+(.16-.115*v+.055*sin(pi*v))*sin(t*pi))
                    for v in [0,.15,.3,.45,.6,.75,.9,1]])
            surface('Folded leaf',rows,S if sign==1 else J,True)
            api.line([r[-1] for r in rows],.028,G)
            for k in [4,8,12,16]:
                api.line([(rows[k+j][j][0],rows[k+j][j][1],rows[k+j][j][2]+.012)
                          for j in range(8)],.014,L)
        api.line([(*T(-.97,0),.075)]+[r[0] for r in rows],.035,G)
        for u in [-.91,-.81,-.71]:
            wire([T(u,-.06),T(u+.035,.06)],.115,L,.023)
        for x,y,r in [(-.08,.25,.076),(.24,-.11,.05),(-.27,.19,.035)]:
            orb(x,y,.26,r,r,r*.83,I)

    elif name=='shadow_strategist':
        # Cavalry chess piece with chased mane and gilt bridle.
        p([(-.42,-.52),(-.33,-.22),(-.05,.12),(-.39,.02),(-.65,-.09),(-.8,.09),
           (-.48,.49),(-.25,.59),(-.19,.88),(.04,.68),(.34,.75),(.29,.56),
           (.57,.35),(.48,.32),(.66,.04),(.52,.05),(.69,-.26),(.55,-.22),(.61,-.52)],.125,G,.04,.115)
        p([(-.38,-.48),(-.27,-.24),(.08,.17),(-.19,.21),(-.61,.005),(-.725,.11),
           (-.45,.445),(-.19,.54),(-.16,.75),(.015,.59),(.24,.63),(.12,.49),
           (.29,.25),(.39,-.46)],.20,S,.036,.10)
        for i in range(4):
            blade((.07+.065*i,.58-i*.21),(.58+.015*i,.17-i*.21),.105,.17,D,.055)
        blade((.19,.31),(-.25,-.42),.17,.208,J,.09)
        wire([(-.55,.31),(-.38,.105),(.09,.29),(.18,.5)],.245,G,.026)
        orb(-.285,.373,.219,.099,.054,.05,K)
        stone(-.315,.38,.26,.04,J)
        orb(-.628,.135,.21,.035,.024,.022,D)
        for w,y,m in [(.5,-.47,G),(.44,-.56,D),(.57,-.65,L),(.59,-.72,G)]:
            box(.05,y,w,.056,.22,m,.03)
        for x in [-.32,-.20,-.08,.04,.16,.28,.40]:
            orb(x,-.55,.228,.028,.028,.032,J)

    elif name=='mist_ghost':
        for s in [-1,1]:
            def mir(pts): return [(x*s,y) for x,y in pts]
            p(mir([(.14,.37),(.65,.798),(.63,.135)]),.145,G,.032,.12)
            p(mir([(.29,.39),(.586,.66),(.565,.28)]),.195,R)
        # Tapered porcelain mask with a convex forehead and projecting muzzle.
        sections=[(-.841,.018,.12),(-.775,.196,.22),(-.54,.413,.27),(-.23,.642,.25),
                  (.095,.69,.22),(.392,.53,.24),(.531,.29,.23),(.584,.012,.14)]
        surface('Porcelain', [[(u*w/12,y,.065+(1-(u/12)**2)*d) for u in range(-12,13)]
                            for y,w,d in sections],I,True)
        for s in [-1,1]:
            def mir(pts): return [(x*s,y) for x,y in pts]
            p(mir([(.063,-.153),(.15,.01),(.57,.146),(.465,-.083),(.26,-.177)]),.302,K,.022,.15)
            blade((.13*s,-.116),(.488*s,.055),.05,.317,J,-.027*s,.043)
            blade((.14*s,.099),(.568*s,.289),.059,.307,R,-.03*s,.039)
            for j in range(2):
                blade((s*(.157+.03*j),-.457-.13*j),(s*(.61-.1*j),-.19-.18*j),.046,.298,R,-s*.057,.042)
        stone(0,.29,.303,.106,G,4)
        stone(0,.29,.331,.067,J,4)
        p([(-.118,-.316),(.118,-.316),(0,-.418)],.361,D,.02)
        wire([(-.111,-.62),(0,-.56),(.111,-.62)],.34,G)

    elif name=='seal_master':
        box(0,0,.605,.64,.101,G)
        box(0,0,.55,.63,.15,I)
        for s in [-1,1]:
            y=.58*s
            orb(0,y,.186,.741,.113,.117,D)
            for t in [-1,1]:
                for x,m,w in [(.631,G,.039),(.545,J,.028),(.483,L,.017)]:
                    box(t*x,y,w,.109,.298,m)
                wire([(.455*t,-.47),(.455*t,.47)],.166,G,.017)
        for r,m in [(.378,R),(.301,G),(.185,R)]:
            ring(0,0,.182,r,.02,m)
        for j in range(8):
            T=transform(0,0,j*pi/4)
            wire([T(.184,.004),T(.25,.004),T(.25,.074)],.199,K,.019)
        stone(0,0,.202,.149,J,6)
        for i in range(8):
            y=-.396+i*.11
            for s in [-1,1]:
                wire([(.39*s,y),(.34*s,y),(.34*s,y+.025)],.18,D,.01)

    elif name=='yellow_flash':
        # Carved lightning bolt cut into overlapping facets.
        for j in range(2):
            ring(0,0,.052,.663+j*.063,.023 if j else .041,G if j else D)
        for s in [-1,1]:
            blade((.91*s,.34*s),(.345*s,.126*s),.082,.119,L)
            blade((.75*s,.565*s),(.4*s,.337*s),.056,.11,G)
        p([(.056,.881),(.505,.83),(.105,.201),(.63,.19),(-.392,-.94),(-.135,-.121),(-.562,-.136)],.215,G,.044,.172)
        p([(.094,.816),(.39,.79),(-.015,.133),(.483,.121),(-.24,-.653),(-.04,-.054),(-.44,-.066)],.267,J,.02)
        p([(.092,.796),(.235,.78),(-.213,.029),(.365,.035),(-.227,-.602),(.138,-.015),(-.336,-.029)],.306,L,.017)
        studs(8,.698,.094,L,.039,pi/8)

    elif name=='brothers_in_arms':
        for s in [-1,1]:
            T=transform(0,0,s*pi/4)
            z=.096 if s==1 else .222
            p([T(-.09,-.46),T(.09,-.46),T(.09,.803),T(0,1.01),T(-.09,.803)],z,S,.024)
            p([T(-.063,-.395),T(-.001,-.395),T(-.001,.924),T(-.063,.79)],z+.024,D,.01)
            wire([T(0,-.4),T(0,.896)],z+.03,L,.012)
            p([T(-.266,-.39),T(-.218,-.47),T(.218,-.47),T(.266,-.39)],z+.05,G)
            wire([T(0,-.475),T(0,-.825)],z,J,.074)
            for i in range(4):
                wire([T(-.059,-.47-i*.086),T(.059,-.536-i*.086)],z+.054,L,.019)
            ring(*T(0,-.89),z,.093,.036,G)
        ring(0,0,.265,.182,.045,G)
        stone(0,0,.272,.16,J)
        blade((0,.38),(0,.946),.104,.069,G)
        blade((0,-.388),(0,-.872),.096,.069,S)

    elif name=='will_of_fire':
        # Interwoven flame tongues with curved ridgelines.
        def tongue(x,y,h,w,d,z,m):
            rows=[]
            for i in range(25):
                t=i/24
                v=.001+sin(pi*t)**.76*(1.38-.88*t)
                cx=x+d*t+.115*sin(2*pi*t)
                rows.append([(cx+w*v*u,y+h*t,z+.115*v*(1-u*u))
                             for u in [-1,-.88,-.64,-.4,-.12,0,.12,.4,.64,.88,1]])
            surface('Flame',rows,m,True)
            api.line([r[0] for r in rows],.021,L)
            api.line([r[-1] for r in rows],.021,G)
        tongue(-.12,-.789,1.763,.432,.068,.056,R)
        tongue(-.44,-.632,1.133,.327,.013,.093,J)
        tongue(.188,-.7,1.255,.336,.447,.125,G)
        tongue(.02,-.835,1.389,.356,-.051,.168,J)
        tongue(-.095,-.716,.779,.166,.021,.254,L)
        for x,y in [(.36,.724),(-.53,.623),(.783,.21)]:
            blade((x,y-.143),(x+.044,y+.106),.062,.105,G,-.022)

    elif name=='cold_blooded':
        # A drop of garnet between two silver talons.
        for s in [-1,1]:
            blade((0,-.858),(.705*s,.511),.125,.069,S,s*.281)
            for i in range(3):
                y=.226-i*.216
                blade((.64*s,y-.155),(.883*s,y+.105),.05,.123,L)
        contour=[(0,.933),(-.174,.561),(-.43,.162),(-.532,-.15),(-.455,-.454),
                 (-.265,-.644),(0,-.714),(.265,-.644),(.455,-.454),(.532,-.15),(.43,.162),(.174,.561)]
        p(contour,.138,G,.05,.128)
        rows=[[(x*t,(y+.192)*t-.192,z) for x,y in contour+[contour[0]]] for t,z in
              [(.897,.14),(.803,.192),(.564,.281),(.297,.336),(.001,.336)]]
        surface('Rose cut',rows,J)
        for x,y in [(-.424,-.355),(.424,-.355),(0,.716),(0,-.749)]:
            orb(x,y,.184,.076,.078,.07,L)
        wire([(-.315,.117),(-.403,-.155),(-.37,-.274)],.235,I,.015)
        stone(0,-.189,.34,.102,R,4)

    elif name=='friends_bane':
        for i in range(4):
            T=transform(0,0,i*pi/2+.332)
            p([T(-.264,.167),T(-.038,.985),T(.124,.652),T(.334,.385),T(.577,.232),T(.206,.079)],.164,S,.031,.14)
            p([T(-.153,.28),T(-.038,.844),T(.009,.578),T(.201,.308)],.208,D,.017)
            blade(T(.018,.207),T(-.034,.91),.068,.225,G,.043,.054)
            stone(*T(.281,.337),.179,.066,J,4)
        for r,m in [(.334,G),(.267,D),(.181,L)]:
            ring(0,0,.227,r,.048,m)
        studs(10,.266,.274,J,.028)
        stone(0,0,.256,.16,J,6)

    elif name=='illusion_lord':
        for s in [-1,1]:
            for j in range(5):
                a=pi/2+(j-2)*.395
                blade((.544*cos(a),s*.503*sin(a)),(.898*cos(a),s*(.951-.055*abs(j-2))*sin(a)),.084,.067,G if j%2 else J)
        upper=curve([(-.971,0),(0,1.032),(.971,0)])
        p(upper+[(x,-y) for x,y in upper[-2:0:-1]],.133,I,.031,.11)
        for s in [-1,1]:
            wire([(x,y*s) for x,y in upper],.166,G,.048)
            wire([(x*.946,.905*y*s) for x,y in upper],.177,D,.029)
        orb(0,0,.16,.421,.421,.154,J)
        ring(0,0,.19,.403,.031,G)
        ring(0,0,.262,.299,.016,K)
        for j in range(18):
            T=transform(0,0,j*pi/9)
            api.line([(*T(0,.23),.293),(*T(.035,.362),.245)],.009,L)
        orb(0,0,.3,.158,.315,.052,K)
        stone(0,0,.345,.084,G,4)
        orb(-.136,.15,.348,.066,.067,.033,I)
        orb(-.201,.05,.325,.027,.028,.019,I)

    elif name=='leaf_hero':
        # Three storeys of tiled, upswept roofs over a vermilion gate.
        ring(0,0,.052,.78,.029,G)
        for i in range(3):
            w=.5+.171*i
            y=.524-.388*i
            z=.095+i*.043
            box(0,y-.198,.596*w,.165,z,R)
            box(0,y-.194,.49*w,.151,z+.034,D)
            for t in [-1,-.5,0,.5,1]:
                box(.484*t*w,y-.205,.022,.151,z+.071,L,.01)
            roof=[(-w,y+.036),(-.64*w,y+.017),(-.336*w,y+.119),(0,y+.256),
                  (.336*w,y+.119),(.64*w,y+.017),(w,y+.036),(.789*w,y-.09),(0,y-.104),(-.789*w,y-.09)]
            p(roof,z+.103,K,.022,.112)
            wire(roof[:7],z+.115,G,.028)
            wire(roof[7:],z+.12,G,.026)
            for j in range(-4,5):
                wire([(j*.164*w,y-.079),(j*.058*w,y+.184-.022*abs(j))],z+.118,S,.011)
            stone(0,y+.037,z+.118,.068,J,4)
        box(0,-.644,.618,.044,.253,G)
        box(0,-.722,.563,.029,.235,S)
        stone(0,.846,.157,.09,G,6)

    elif name=='clan_keeper':
        shield=[(0,.899),(.342,.714),(.759,.62),(.697,-.041),(.476,-.536),(0,-.955),
                (-.476,-.536),(-.697,-.041),(-.759,.62),(-.342,.714)]
        for scale,z,m in [(1,.103,G),(.91,.151,S),(.82,.189,D),(.753,.226,J)]:
            p([(scale*x,scale*y) for x,y in shield],z,m,.032,.073)
        for x,y in shield:
            orb(.886*x,.886*y,.18,.043,.043,.033,L)
        for i in range(6):
            T=transform(0,.032,i*pi/3)
            blade(T(0,.115),T(0,.534),.127,.229,G,.047,.091,True)
        ring(0,.032,.311,.162,.039,L)
        stone(0,.032,.311,.132,J)
        blade((0,-.712),(0,-.423),.04,.256,L)

    elif name=='shinobi_god':
        # Crowned kabuto, crescent horns, lamellar neck guards and menpo.
        orb(0,.021,.062,.615,.656,.165,D)
        for j in range(-2,3):
            x=j*.237
            blade((x,.093),(x*.24,.684),.099,.184,G,.026,.082)
        for s in [-1,1]:
            def m(pts): return [(s*x,y) for x,y in pts]
            for j in range(3):
                y=-.069-j*.187
                p(m([(.337,y),(.636,y+.099),(.802-.04*j,y-.126),(.476,y-.214)]),.137+j*.03,D,.019,.103)
                wire(m([(.776-.04*j,y-.119),(.479,y-.186)]),.148+j*.03,G,.027)
                for x in [.52,.625]:
                    orb(x*s,y-.047,.162+j*.03,.026,.035,.022,R)
            p(m([(.065,.181),(.357,.244),(.65,.469),(.822,.645),(.715,.27),(.531,.105),(.124,.02)]),.259,G,.037,.172)
            blade((.114*s,.129),(.811*s,.632),.075,.269,L,-s*.08,.049)
        p([(0,-.805),(-.411,-.517),(-.504,.075),(0,.132),(.504,.075),(.411,-.517)],.23,K,.034,.126)
        for s in [-1,1]:
            blade((.065*s,-.228),(.434*s,-.047),.051,.242,R,-s*.016,.045)
            blade((.039*s,-.09),(.561*s,.084),.078,.252,L,-s*.036,.078)
            p(m([(.04,-.338),(.191,-.269),(.43,-.2),(.36,-.458),(.084,-.646)]),.292,G,.024)
            blade((s*.251,-.533),(s*.316,-.298),.058,.308,I,-s*.03,.042)
        p([(0,-.018),(-.12,-.321),(0,-.405),(.12,-.321)],.341,S,.026)
        for j in range(2):
            wire([(-.126,-.443-j*.082),(0,-.484-j*.082),(.126,-.443-j*.082)],.318,D,.026)
        ring(0,.229,.293,.173,.034,L)
        stone(0,.229,.292,.147,J,6)
        stone(0,.773,.18,.117,G,4)
    else:
        raise ValueError('Unknown title: '+name)
