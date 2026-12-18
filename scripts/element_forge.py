"""Blender 4.5: blender -b -t 3 -P scripts/element_forge.py -- wind tide storm ember earth
Use -- draft to produce quick proofs in scratch. One editable scene per frame."""
import sys, random
from math import pi, sin, cos
from pathlib import Path
import bpy
from mathutils import Vector
from mathutils.geometry import interpolate_bezier
root=Path(__file__).resolve().parents[1]
scratch=root/'scratch'
scratch.mkdir(exist_ok=True)
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
draft='draft' in args
themes={
    'wind':('風','11806a','052923','65FFCE','DAAF57'),
    'tide':('水','1253A5','031a49','39DBFF','D3E7F9'),
    'storm':('雷','5C20B1','1D0D40','BF6EFF','AEC4E2'),
    'ember':('火','C32D0C','420E0D','FF6604','F0AA47'),
    'earth':('土','A9681E','261D17','FFB019','BF894A'),
}
def rgb(hexcode):
    return tuple((int(hexcode[j:j+2],16)/255)**2.2 for j in (0,2,4))+(1,)
def material(label,color,rough=.27,metal=.8,light=0,noise=.012):
    m=bpy.data.materials.new(label);m.use_nodes=True
    tree=m.node_tree; bs=tree.nodes['Principled BSDF']
    setv=lambda name,value:setattr(bs.inputs[name],'default_value',value)
    setv('Base Color',rgb(color));setv('Metallic',metal);setv('Roughness',rough)
    if light:
        setv('Emission Color',rgb(color));setv('Emission Strength',light)
    if noise:
        grain=tree.nodes.new('ShaderNodeTexNoise');grain.inputs['Scale'].default_value=42
        grain.inputs['Detail'].default_value=3
        b=tree.nodes.new('ShaderNodeBump')
        b.inputs['Strength'].default_value=.26;b.inputs['Distance'].default_value=noise
        tree.links.new(grain.outputs['Fac'],b.inputs['Height']);tree.links.new(b.outputs[0],bs.inputs['Normal'])
    return m

def put(data,mat):
    obj=bpy.data.objects.new(mat.name,data); scene.collection.objects.link(obj)
    if not data.materials:data.materials.append(mat)
    return obj
def mesh(vertices,faces,mat,bevel=0):
    data=bpy.data.meshes.new(mat.name)
    data.from_pydata(vertices,[],faces)
    obj=put(data,mat)
    if bevel:
        mod=obj.modifiers.new('Hand polished edge','BEVEL');mod.width=bevel;mod.segments=3
        obj.modifiers.new('Surface normals','WEIGHTED_NORMAL')
    return obj
def cable(points,w,m,loop=False,rad=None):
    c=bpy.data.curves.new(m.name,'CURVE');c.dimensions='3D'
    c.bevel_depth=w;c.bevel_resolution=2;c.use_fill_caps=True
    s=c.splines.new('POLY');s.points.add(len(points)-1)
    for i,(p,q) in enumerate(zip(s.points,points)):
        p.co=(*q,1)
        if rad is not None:p.radius=rad[i]
    s.use_cyclic_u=loop
    return put(c,m)
def arc(p,w,m,r1=1,r2=1):
    points=interpolate_bezier(*[Vector(v) for v in p],36)
    return cable(points,w,m,rad=[r1+(r2-r1)*i/35 for i in range(36)])
def torus(x,y,z,r,w,m):
    return cable([(x+r*cos(i*pi/42),y+r*sin(i*pi/42),z) for i in range(84)],w,m,True)
def oval(x,y,z,r,m,scale=(1,1,1)):
    if m.name not in models:
        import bmesh
        me=bpy.data.meshes.new(m.name);bm=bmesh.new()
        bmesh.ops.create_uvsphere(bm,u_segments=24,v_segments=16,radius=1)
        bm.to_mesh(me);bm.free()
        for p in me.polygons:p.use_smooth=True
        models[m.name]=me
    ob=put(models[m.name],m);ob.location=(x,y,z);ob.scale=tuple(q*r for q in scale);return ob
def contour(h,r):
    return [(sx*(h-r)+r*cos(a*pi/2+t*pi/40),sy*(h-r)+r*sin(a*pi/2+t*pi/40))
            for a,(sx,sy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]) for t in range(21)]
def bezel(h,r,z,w,m):
    cable([(x,y,z) for x,y in contour(h,r)],w,m,True)
def band(inner,outer,z,m,d=.20,b=.038):
    rings=[[(x,y,high) for x,y in contour(t,t-1.96)] for high,t in [(z,inner),(z,outer),(z-d,outer),(z-d,inner)]]
    n=len(rings[0])
    mesh(sum(rings,[]),[(k*n+i,((k+1)%4)*n+i,((k+1)%4)*n+(i+1)%n,k*n+(i+1)%n) for k in range(4) for i in range(n)],m,b)
def plate(pts,z,m,d=.12,b=.035):
    if sum(x*v-y*u for (x,y),(u,v) in zip(pts,pts[1:]+pts[:1]))<0:pts=pts[::-1]
    n=len(pts)
    mesh([(x,y,h) for h in (z-d,z) for x,y in pts],[tuple(reversed(range(n))),tuple(range(n,2*n))]+
        [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],m,b)
def jewel(x,y,z,w,h,m,ang=0,n=6):
    vs=[];faces=[]
    for sz,d in [(1,0),(.85,.15),(.33,.38)]:
        for i in range(n):
            t=2*pi*i/n;u=sz*w*sin(t);v=sz*h*cos(t)
            vs.append((x+u*cos(ang)-v*sin(ang),y+u*sin(ang)+v*cos(ang),z+d*(w+h)))
    for k in range(2):
        for i in range(n):
            a=k*n+i;b=k*n+(i+1)%n
            faces.extend([(a,a+n,b),(b,a+n,b+n)])
    faces.append(tuple(reversed(range(2*n,3*n))))
    obj=mesh(vs,faces,m,.008)
    obj.data.materials.append(accent);obj.data.materials.append(metal)
    for i,f in enumerate(obj.data.polygons):
        if i < n*2:f.material_index=(2 if i%3==0 else 1)
        elif i % 4==0:f.material_index=1

def plume(points,w,m,trim=None,ridge=None,style=0):
    path=interpolate_bezier(*[Vector(v) for v in points],35)
    l=[];r=[];spine=[]
    for i,p in enumerate(path):
        t=i/34;v=path[min(34,i+1)]-path[max(i-1,0)];normal=Vector((-v.y,v.x,0)).normalized()
        a=w*(.016+sin(pi*t)**.81)*(1.3-.78*t)
        l.append(p+normal*a);r.append(p-normal*a*(.68+.21*cos(pi*t*2)))
        spine.append(p+Vector((0,0,a*.47)))
    pts=l+spine+r
    obj=mesh(pts,[(i,i+35,i+36,i+1) for j in (0,35) for i in range(j,j+34)],m)
    for p in obj.data.polygons:p.use_smooth=True
    so=obj.modifiers.new('Hammered leaf','SOLIDIFY');so.thickness=.025
    if trim:
        cable(l,.022,trim);cable(r,.015,trim)
    if ridge:cable(spine,.023,ridge,rad=[1-i/36 for i in range(35)])
    if style:
        for j in range(5,25,3):
            for side in [l,r]:
                cable([spine[j]+Vector((0,0,.008)),side[j+5]+Vector((0,0,.008))],.009,trim)
def fixture(x,y,z,r):
    torus(x,y,z,r,.041,metal);oval(x,y,z,r*.79,glow,(1,1,.69))
def caption(char):
    # Chamfered lacquer tablet with twin gold edging and a raised character.
    for k,mat in enumerate([dark,gold,dark,body]):
        w=1.3-.075*k;h=.594-.052*k
        plate([(x,y-3.72) for x,y in [(-w+.17,h),(w-.17,h),(w,h-.18),(w,-h+.18),(w-.17,-h),(-w+.17,-h),(-w,-h+.18),(-w,h-.18)]],.62+.06*k,mat,.19,.025)
    for sign in (-1,1):
        for k in range(3):
            x=sign*(.69+.12*k)
            cable([(x,-3.72+.19-.04*k,.82),(x+sign*.09,-3.72,.82),(x,-3.72-.19+.04*k,.82)],.029,gold)
    c=bpy.data.curves.new(char,'FONT');c.body=char;c.align_x='CENTER';c.align_y='CENTER';c.extrude=.04;c.bevel_depth=.008;c.bevel_resolution=3
    c.font=bpy.data.fonts.load('C:/Windows/Fonts/YuGothB.ttc')
    o=put(c,litgold);o.location=(0,-3.72,.85)
    bpy.context.view_layer.update()
    box=list(zip(*o.bound_box));s=.74/max(max(v)-min(v) for v in box[:2]);o.scale=(s,s,1)
    for k in [0,1]:o.location[k]-=(min(box[k])+max(box[k]))*.5*s
def foundation():
    band(2.62,3.51,0,body,.38,.055)
    band(2.64,2.80,.12,metal,.15,.047)
    bezel(2.68,.72,.12,.043,gold)
    bezel(2.83,.87,.075,.021,glow)
    bezel(2.92,.96,.075,.038,metal)
    bezel(3.30,1.34,.075,.055,metal)
    bezel(3.42,1.46,.075,.019,gold)
    # Hammered enamel herringbone, carved scrollwork and rivets.
    for side in range(4):
        def turn(x,y,z=.09):
            a=side*pi/2
            return (x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z)
        for i in range(16):
            x=(i-7.5)*.245
            cable([turn(x-.15,2.98),turn(x+.04,3.11),turn(x-.15,3.24)],.018,metal)
            oval(*turn(x-.08,3.11),.031,gold)
        for off in [-1,1]:
            for j in range(6):
                a=pi/4+off*(j+.5)*pi/24
                p=turn(1.96+1.14*cos(a),1.96+1.14*sin(a),.13)
                oval(*p,.057,metal)
        x,y,z=turn(2.77,2.77,.21)
        torus(x,y,z,.275,.06,gold)
        oval(x,y,z,.245,accent)
        torus(x,y,z+.22,.10,.028,metal)
        oval(x,y,z+.24,.072,glow)
    caption(char)
def breeze(s):
    for j in range(7):
        y=4.19-.98*j
        x=4.77-.012*j*j
        plume([(s*2.96,-.40-.43*j,.24+j*.07),(s*3.66,-.17-.49*j,.28+j*.07),(s*(x-.42),y-.90,.21+j*.07),(s*x,y,.20+j*.07)],.37, [accent,body,accent][j%3],gold,metal,1)
    for j in range(3):
        arc([(s*1.1,-3.61,.36),(s*(4+j*.3),-3.21,.47),(s*(3-j*.28),-.24,.67),(s*(4.39+.11*j),2.77-.6*j,.39)],.052,[gold,mint,glow][j],1,.03)
    for i in range(3):
        plume([(s*.17,3.16,.42),(s*.92,3.1,.21),(s*1.45,3.48,.19),(s*(2.2-.39*i),4.14-.3*i,.18)],.19,accent,gold,mint)
    for j in range(5):
        x=s*(2.1+j*.53)
        y=-3.69+.09*j*j
        arc([(x,y,.1),(x+s*.3,y-.1,.18),(x+s*.48,y+.14,.31),(x+s*.7,y+.49,.06)],.034,glow,1,0)
    for j in range(2):
        x=s*(1.54+j*.32)
        arc([(x,-3.37,.1),(x,-3.55,.16),(x+.1*s,-3.9,.35),(x,-4.16,.4)],.023,gold)
        oval(x,-4.16,.38,.112,gold);jewel(x,-4.48,.43,.095,.235,accent)
def wave(s):
    # Coiling crests with pearl spray.
    for j in range(4):
        a=3.46-j*1.77
        p=[(s*3.12,a-1.24,.12),(s*4.47,a-1.36,.28),(s*4.82,a+.24,.35),(s*3.86,a+.33,.36)]
        plume(p,.46,accent,silver,glow)
        for i in range(3):
            points=[]
            for k in range(66):
                t=k/65;angle=t*1.61*pi
                r=(.74+i*.081-j*.077)*(1-.76*t)
                points.append((s*(3.93-.085*j+r*cos(angle)),a-.38+r*sin(angle),.40+i*.07))
            cable(points,.096-i*.030,[accent,glow,pearl][i],rad=[1.2-.98*k/65 for k in range(66)])
        for i in range(5):
            x=s*(3.78+random.random()*.9)
            oval(x,a+.44+random.random()*.5,.25,.025+random.random()*.081,pearl)
    for j in range(3):
        arc([(s*1.0,-3.54-j*.11,.34),(s*1.8,-4.38-j*.23,.36),(s*3.65,-4.38+j*.22,.46),(s*4.26,-2.1,.37)],.056,[silver,glow,accent][j],1.4,.07)
        plume([(s*.69,3.22,.32),(s*1.16,3.17,.23),(s*1.98,3.65,.27),(s*(2.7-.38*j),4.04-.29*j,.31)],.235,accent,silver,pearl)
    # A pair of gold moon crescents.
    plume([(s*.02,2.98,.64),(s*1.33,3.09,.62),(s*1.37,4.08,.61),(s*.57,4.66,.67)],.159,gold,gold,litgold)
def lightning(s):
    for i in range(3):
        y=1.28-1.94*i
        for k,mat in enumerate([metal,body,accent]):
            w=.46-.145*k
            plate([(s*x,v+y) for x,v in [(3.08,-.78),(3.08,.62),(3.82+w,1.91-k*.21),(3.79+w,.72),(3.58,.10),(3.82+w,.28),(3.04,-1.38+k*.23)]],.175+.08*k,mat,.19,.045)
        jewel(s*3.51,y+.39,.43,.177,.54,gem,-s*.25)
    for j in range(3):
        plume([(s*.38,3.12,.34),(s*1.64,3.15,.19),(s*2.64,3.29,.21),(s*(3.87-.57*j),4.62-.36*j,.2)],.231,body,metal,glow)
    for n in range(2):
        pts=[]
        for k in range(45):
            t=k/44
            x=3.87+n*.23+.30*sin(t*15)+random.uniform(-.21,.21)
            y=(.5-t)*8.44+random.uniform(-.077,.077)
            pts.append((s*x,y,.65))
        cable(pts,.022,glow,rad=[sin(pi*k/44)**.5 for k in range(45)])
        cable([(x,y,z+.024) for x,y,z in pts],.009,mint)
        for j in (9,21,30):
            x,y,z=pts[j]
            cable([(x,y,z),(x-.31*s,y+.42,z),(x-.34*s,y+.24,z),(x-.66*s,y+.74,z)],.021,glow,rad=[1,.8,.45,.03])
    for j in range(4):
        jewel(s*(1.56+j*.41),-3.6+.071*j*j,.21,.253,.55-.055*j,accent,.74*s,4)
def fire(s):
    for i in range(4):
        x=3.21+i*.027;y=-2.74+i*1.46
        for j in range(3):
            p=[(s*x,y-.54,.35+.16*j),(s*(5.42-j*.21),y+.17,.45+.16*j),(s*(2.12+j*.1),y+1.64,.48+.16*j),(s*(4.66-.16*j),y+2.47-.26*j,.54+.16*j)]
            plume(p,.49-j*.165,[body,accent,glow][j],gold if j==0 else None,litgold if j==2 else None)
            x-=.019
    for j in range(4):
        plume([(s*.24,3.19,.33),(s*1.12,3.21,.26),(s*(1.18+.38*j),3.64,.42),(s*(1.25+.5*j),4.71-.33*j,.28)],.28,accent,gold,glow)
        plume([(s*.96,-3.64,.23),(s*2.95,-4.56,.23),(s*3.26,-3.21,.35),(s*(4.68-.23*j),-1.66-.57*j,.27)],.299,accent,gold,glow)
    for i in range(24):
        oval(s*random.uniform(4.30,4.77),random.uniform(-3.92,4.24),.38,random.uniform(.018,.071),glow,(.74,1.66,1))
def mountain(s):
    for i in range(5):
        x=3.62;y=2.57-i*1.33
        for j,m in enumerate([body,metal,dark]):
            a=.57-.081*j
            plate([(s*(x+u),y+v) for u,v in [(-a,a-.17),(-a,-a),(.67*a,-a),(a,-a+.16),(a,a),(-a+.17,a)]],.14+.06*j,m,.28,.038)
        jewel(s*x,y,.285,.39,.39,gem if i%2==0 else metal,.785,4)
        for f in [-1,1]:oval(s*(x+f*.42),y,.38,.06,gold)
    for j in range(4):
        x=s*(.54+j*.43)
        jewel(x,3.45+.17*sin(j),.12,.30,.79-.12*j,gem if j%2 else metal,-s*j*.21)
        jewel(s*(3.35+j*.33),2.79+.1*j,.29,.344,1.50-.34*j,gem if j%2 else metal,-s*(j*.24))
    for i in range(12):
        x=s*(4.03+.41*sin(i*pi/11))
        y=2.42-i*.46
        o=torus(x,y,.24,.285,.053,gold)
        if i%2:o.location.x=.56*x;o.scale.x=.44
    for i in range(3):
        x=s*(2.22+i*.78)
        jewel(x,-3.65-.17*sin(i),.31,.689,.61,metal,0,6)
        jewel(x,-3.65-.17*sin(i),1.01,.439,.41,gem,0,6)

def lamp(p,energy,w,col):
    data=bpy.data.lights.new('Softbox','AREA');data.energy=energy;data.color=col;data.shape='RECTANGLE';data.size=w;data.size_y=1.25
    obj=bpy.data.objects.new('Light',data);scene.collection.objects.link(obj)
    obj.location=p;obj.rotation_euler=Vector(p).to_track_quat('Z','Y').to_euler()
for name,(char,color,base,light,tint) in themes.items():
    if set(args).intersection(themes) and name not in args:continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    models={}
    scene=bpy.context.scene
    random.seed(785)
    scene.render.engine='CYCLES';scene.cycles.samples=3 if draft else (10 if name in ['wind','tide'] else 6)
    scene.cycles.use_denoising=True;scene.cycles.max_bounces=4
    scene.render.film_transparent=True
    scene.render.resolution_x=scene.render.resolution_y=384 if draft else 1024
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
    scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - High Contrast';scene.view_settings.exposure=-.42
    scene.world=bpy.data.worlds.new('Cool studio');scene.world.color=(.097,.14,.20)
    bpy.ops.object.camera_add(location=(0,0,14));scene.camera=bpy.context.object
    scene.camera.data.type='ORTHO';scene.camera.data.ortho_scale=10.24
    lamp((-3,6,5),730,6,(1,.90,.72));lamp((6,1,4),410,6,(.63,.81,1))
    lamp((-3,-6,3),418,5,(1,.69,.48));lamp((-5,0,3),240,4,(.65,.8,1));lamp((1,1,9),185,3,(1,.91,.86))
    metal=material('Brushed metal',tint,.28,.88)
    silver=material('Steel','D2E3FF',.25,.86)
    dark=material('Obsidian','141927',.39,.54)
    gold=material('Gilt trim','FFC771',.26,.86)
    pearl=material('Moon pearl','DBEFFF',.19,.36,.28)
    litgold=material('Sunlit script','FFE39A',.31,.54,1.8)
    body=material('Lacquer',base,.34,.45,.018)
    accent=material('Silk enamel',color,.23,.49,.04)
    glow=material('Soul',light,.21,.15,2.4,0)
    gem=material('Quartz',light,.145,.78,.14,0)
    mint=material('Snow','D3FFF2',.22,.47,.71)
    foundation()
    for s in [-1,1]:
        {'wind':breeze,'tide':wave,'storm':lightning,'ember':fire,'earth':mountain}[name](s)
    oval(0,3.64,.35,.795,body,(1,1,.38))
    torus(0,3.64,.58,.641,.087,metal);torus(0,3.64,.62,.55,.026,glow)
    for j in range(32):oval(.748*cos(j*pi/16),3.64+.748*sin(j*pi/16),.52,.052,gold)
    if name=='tide':
        for s in (-1,1):
            for j in range(3):
                arc([(s*1.99,-3.26,.63),(s*5.01,-2.83,.81),(s*2.54,1.59,.73),(s*(4.11+.19*j),3.09-j*.40,.76)],.053,[silver,accent,glow][j],1.25,.04)
        oval(0,3.64,.67,.485,pearl)
    elif name=='wind':
        plume([(0,3.17,.75),(-.40,3.54,.83),(.17,4.22,.77),(.27,4.84,.68)],.476,accent,gold,mint,1)
    elif name=='storm':
        jewel(0,3.82,.72,.515,1.033,gem,0,6)
        plate([(.223,4.48),(-.30,3.69),(-.049,3.69),(-.234,3.18),(.27,3.89),(.06,3.89)],1.36,glow,.07,.011)
    elif name=='ember':
        for j in range(3):
            plume([(0,3.18,.71+j*.17),(-.58,3.57,.76+j*.17),(.46,4.12,.76+j*.14),(-.02,4.83-j*.28,.66+j*.18)],.455-j*.13,[accent,glow,litgold][j])
    else:
        jewel(0,3.87,.72,.525,1.014,gem,0,6)
        jewel(0,3.69,1.344,.259,.483,litgold,0,4)
    if not draft:
        bpy.ops.file.pack_all()
        bpy.ops.wm.save_as_mainfile(filepath=str(scratch/f'element-{name}.blend'))
    scene.render.filepath=str((scratch/f'draft-{name}.png') if draft else root/'client'/'public'/'frames'/f'frame_element_{name}_mlbb.png')
    bpy.ops.render.render(write_still=True)
