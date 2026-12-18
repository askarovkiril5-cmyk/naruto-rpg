"""blender -b --factory-startup -t 6 -P scripts/medallions.py -- [asset names]"""
import bpy, sys, math, gzip, struct, os, re
from pathlib import Path
from math import pi, sin,cos
from mathutils import Vector
from types import SimpleNamespace
import numpy as np
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'scripts'))
out=root/'client/public/insignia'
models=root/'scratch/medals'
models.mkdir(exist_ok=True,parents=True)
tau=2*pi
def setup():
    global scene
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.render.engine='CYCLES'
    scene.cycles.samples=int(os.getenv('MEDAL_SAMPLES','6'))
    scene.cycles.max_bounces=3
    scene.cycles.use_denoising=True
    scene.render.film_transparent=True
    scene.render.resolution_x=scene.render.resolution_y=int(os.getenv('MEDAL_SIZE','672'))
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA'
    scene.view_settings.view_transform='AgX'
    scene.view_settings.exposure=-.74
    scene.view_settings.look='AgX - Very High Contrast'
    scene.world=bpy.data.worlds.new('Midnight')
    scene.world.color=(.22,.25,.34)
    bpy.ops.object.camera_add(location=(0,0,12))
    cam=scene.camera=bpy.context.object
    cam.data.type='ORTHO'
    cam.data.ortho_scale=4.10
    def strip(x,y,z,power,w,h,c):
        bpy.ops.object.light_add(type='AREA',location=(x,y,z))
        o=bpy.context.object
        o.rotation_euler=Vector((x,y,z)).to_track_quat('Z','Y').to_euler()
        o.data.energy=power
        o.data.shape='RECTANGLE'
        o.data.size=w
        o.data.size_y=h
        o.data.color=c
    strip(-3,4,4,540,4,2.6,(1,.87,.68))
    strip(4,1,2,440,1.2,4,(.58,.79,1))
    strip(1,-4,1,285,3,.6,(1,.50,.19))
    strip(-3,-1,.4,160,1,3,(.38,.67,1))
    strip(0,1.4,6,135,5,1.7,(1,.96,.86))
def material(name,col,metal=.87,rough=.29):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    m.diffuse_color=(*col,1)
    m.metallic=metal
    m.roughness=rough
    p=m.node_tree.nodes.get('Principled BSDF').inputs
    p['Base Color'].default_value=(*col,1)
    p['Metallic'].default_value=metal
    p['Roughness'].default_value=rough
    if metal<.6:p['Coat Weight'].default_value=.26
    return m
def link(data,m):
    o=bpy.data.objects.new(m.name,data)
    scene.collection.objects.link(o)
    data.materials.append(m)
    return o
def mesh(v,f,m,b=0,smooth=False):
    d=bpy.data.meshes.new(m.name)
    d.from_pydata(v,[],f)
    o=link(d,m)
    if smooth:
        for p in d.polygons:p.use_smooth=True
    if b>0:
        mod=o.modifiers.new('Chamfer','BEVEL')
        mod.width=b
        mod.segments=3
        mod.harden_normals=True
        o.modifiers.new('Polish','WEIGHTED_NORMAL')
    return o
def plate(points,z,thickness,bevel,mat):
    pts=list(points)
    if pts[0]==pts[-1]:pts.pop()
    if sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(pts,pts[1:]+pts[:1]))<0:pts.reverse()
    n=len(pts)
    v=[(x,y,h) for h in (z-thickness,z) for x,y in pts]
    f=[tuple(reversed(range(n))),tuple(range(n,2*n))]
    f.extend((i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n))
    return mesh(v,f,mat,bevel)
def line(points,radius,mat):
    d=bpy.data.curves.new('Wire','CURVE')
    d.dimensions='3D'
    d.bevel_depth=radius
    d.bevel_resolution=1
    d.use_fill_caps=True
    s=d.splines.new('POLY')
    points=list(points)
    s.points.add(len(points)-1)
    for p,xyz in zip(s.points,points):p.co=(*xyz,1)
    return link(d,mat)
def lathe(x,y,z,profile,n,mat,smooth=True):
    v=[(x+rx*cos(i*tau/n),y+ry*sin(i*tau/n),z+h) for rx,ry,h in profile for i in range(n)]
    f=[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in range(len(profile)-1) for i in range(n)]
    if not smooth:f.extend([tuple(reversed(range(n))),tuple(range(len(v)-n,len(v)))])
    return mesh(v,f,mat,smooth=smooth)
def ring(x,y,z,r,wire,mat):
    n=96 if r>.7 else 40 if r>.2 else 20
    return lathe(x,y,z,[(r+wire*cos(k*tau/10),)*2+(wire*sin(k*tau/10),) for k in range(11)],n,mat)
def orb(x,y,z,rx,ry,rz,mat):
    n=20 if max(rx,ry)>.08 else 10
    return lathe(x,y,z,[(rx*sin(k*tau/n),ry*sin(k*tau/n),-rz*cos(k*tau/n)) for k in range(n//2+1)],n,mat)
def stone(x,y,z,r,mat,n=8):
    return lathe(x,y,z,[(r*.67,r*.67,-r*.47),(r,r,0),(.89*r,.89*r,.26*r),(.5*r,.5*r,.55*r)],n,mat,False)
def polar(a,r,t=0):return (sin(a)*r+cos(a)*t,cos(a)*r-sin(a)*t)
def disk(r,z,d,b,m,n=96):
    return plate([polar(i*tau/n,r) for i in range(n)],z,d,b,m)
def api_for(col):
    color=tuple((int(col[i:i+2],16)/255)**2 for i in (0,2,4))
    return SimpleNamespace(plate=plate,line=line,ring=ring,orb=orb,stone=stone,
        gold=material('Aurum',(1,.46,.078)),light=material('Electrum',(1,.74,.33)),
        dark=material('Tempered blue',(.052,.094,.16)),ink=material('Lacquer',(.009,.016,.031),.34,.29),
        steel=material('Pale steel',(.58,.74,.89)),red=material('Vermilion',(.53,.017,.007),.27,.22),
        ivory=material('Ivory',(.95,.83,.60),.19,.28),gem=material('Enamel',color,.34,.19),
        recess=material('Sunburst',tuple(.115*x+.008 for x in color),.56,.36))

def body(a,rank):
    r=1.08 if rank else 1.29
    disk(r,.006,.23,.048,a.dark)
    disk(r-.082,.021,.069,.019,a.recess)
    ring(0,0,.026,r-.033,.044,a.gold)
    ring(0,0,.046,r-.09,.019,a.light)
    ring(0,0,.031,r-.156,.012,a.gold)
    for i in range(48):
        x,y=polar(i*tau/48,r-.122)
        orb(x,y,.036,.018,.018,.017,a.steel if rank else a.light)
    # Inlaid chrysanthemum on the reverse.
    ring(0,0,-.218,r-.105,.024,a.gold)
    ring(0,0,-.224,.25,.028,a.light)
    for i in range(12):
        p=i*tau/12
        plate([polar(p,rad,t) for rad,t in [(.28,0),(.62,.13),(r-.19,0),(.62,-.13)]],-.2,.054,.018,a.gold)
    stone(0,0,-.241,.197,a.gem)
    if not rank:
        for i in range(24):
            line([(*polar(tau*i/24+.22*t,.4+.685*t),.016) for t in (0,.25,.5,.75,1)],.009,a.dark)
def border(a,index):
    n=[6,8,4,8,6,6,9,8,7,10,6,4,12][index]
    rim=a.steel if index in (0,1,2,5,7,11) else a.gold
    main=a.light if rim==a.gold else a.steel
    disk(1.44,-.08,.16,.04,a.dark,2*n)
    ring(0,0,-.015,1.308,.046,rim)
    ring(0,0,-.012,1.385,.044,a.ink)
    ring(0,0,.011,1.423,.022,a.light)
    for k in range(n):
        p=tau*k/n
        w=3.53/n
        length=(1.71,1.89,1.77,1.93)[index%4]
        if k%2 and n%2==0:length-=.18
        def shape(coords,z,d,b,m):
            plate([polar(p,u,v*w) for u,v in coords],z,d,b,m)
        # Layered fan plates, translucent-coloured insets and claw settings.
        pattern=[(1.19,-.61),(1.45,-1.04),(length-.17,-.73),(length,0),(length-.17,.73),(1.45,1.04),(1.19,.61)]
        if index in (0,2,6,9):
            pattern=[(1.2,-.55),(1.54,-.86),(length-.05,-.43),(length,0),(length-.05,.43),(1.54,.86),(1.2,.55)]
        shape(pattern,-.025,.165,.039,rim)
        shape([(1.29,-.65),(1.49,-.76),(length-.071,0),(1.49,.76),(1.29,.65)],.011,.068,.019,a.dark)
        shape([(1.36,0),(1.47,-.46),(length-.099,0),(1.47,.46)],.047,.067,.016,a.gem)
        for sign in (-1,1):
            line([(*polar(p,u,v*sign*w),.039) for u,v in [(1.31,.35),(1.47,.65),(length-.13,.25)]],.014,a.light)
        x,y=polar(p,1.328)
        ring(x,y,.086,.117,.032,main)
        stone(x,y,.098,.102,a.gem)
        for i in (-1,1):
            x,y=polar(p,1.325,i*.153)
            orb(x,y,.066,.037,.037,.037,a.gold)
        q=p+pi/n
        x,y=polar(q,1.43)
        orb(x,y,-.039,.079,.079,.086,rim)
        stone(x,y,.039,.046,a.light,5)
    # Braided wire between settings.
    for sign,m in [(1,a.gold),(-1,rim)]:
        line([(*polar(i*tau/384,1.347+.019*sign*sin(i*tau/12)),.021+.022*sign*cos(i*tau/12)) for i in range(385)],.018,m)

def export(name):
    graph=bpy.context.evaluated_depsgraph_get()
    verts=[]; faces=[]; total=0
    for ob in scene.objects:
        if ob.type not in ('MESH','CURVE','FONT'):continue
        o=ob.evaluated_get(graph)
        d=o.to_mesh()
        d.transform(ob.matrix_world)
        d.calc_loop_triangles()
        if not len(d.loop_triangles):
            o.to_mesh_clear()
            continue
        xyz=np.empty(len(d.vertices)*3,'f')
        d.vertices.foreach_get('co',xyz)
        normals=np.empty(len(d.loops)*3,'f')
        d.corner_normals.foreach_get('vector',normals)
        idx=np.empty(len(d.loops),'i')
        d.loops.foreach_get('vertex_index',idx)
        buf=np.zeros((len(idx),16),np.uint8)
        buf[:,:6]=np.rint(xyz.reshape(-1,3)[idx]*8192).astype('<i2').view(np.uint8)
        buf[:,6:9]=np.rint(normals.reshape(-1,3)*127).astype(np.int8).view(np.uint8)
        m=d.materials[0]
        buf[:,9:14]=np.rint(np.array([*m.diffuse_color[:3],m.metallic,m.roughness])*255)
        unique,inverse=np.unique(buf.view('V16').ravel(),return_inverse=True)
        tri=np.empty(len(d.loop_triangles)*3,'i')
        d.loop_triangles.foreach_get('loops',tri)
        faces.append((inverse.ravel()[tri]+total).astype('<u4'))
        verts.append(unique.tobytes())
        total+=len(unique)
        o.to_mesh_clear()
    indices=np.concatenate(faces)
    with gzip.open(out/(name+'.mesh.gz'),'wb',compresslevel=6) as f:
        f.write(struct.pack('<II',total,len(indices)//3))
        f.write(b''.join(verts))
        f.write(indices.tobytes())
    print(name,total,len(indices)//3,flush=True)

titles=re.findall(r"id:\s*'([a-z_]+)'[^}]*?color:\s*'#([\da-fA-F]{6})'",(root/'client/src/data/titlesData.js').read_text(encoding='utf8'))
ranks=list(zip('academy genin chunin tokubetsu jonin anbu sannin kage legend'.split(),'80bebe 83bbff 12efa9 239fff 9a63ff fa326f ff9821 ff3524 ffcd35'.split()))
chosen=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
assert len(titles)==13,titles
for name,col in titles+ranks:
    if chosen and name not in chosen:continue
    setup()
    a=api_for(col)
    rank=(name,col) in ranks
    body(a,rank)
    if rank:
        import rank_crests
        rank_crests.build(name,a)
    else:
        import title_reliefs
        border(a,titles.index((name,col)))
        title_reliefs.build(name,a)
    export(name)
    scene.render.filepath=str(out/(name+'.png'))
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(models/(name+'.blend')),compress=True)
    bpy.ops.render.render(write_still=True)

if 'seals' in chosen:
    import json
    paths=json.loads((root/'scratch/kanji.json').read_text(encoding='utf-8-sig'))
    setup()
    a=api_for('ffffff')
    for level,path in enumerate(paths,1):
        pts=np.asarray(path).reshape(-1,3)
        xy=pts[:,:2]
        xy=(xy-(xy.max(0)+xy.min(0))*.5)*(1.32/max(np.ptp(xy,axis=0)))
        # Bound diagonal corners to the inner radius of the engraved bezel.
        xy*=min(1,.868/max(np.linalg.norm(xy,axis=1)))
        data=bpy.data.curves.new('Seal','CURVE')
        data.dimensions='2D'
        data.fill_mode='BOTH'
        data.extrude=.051
        data.bevel_depth=.006
        data.bevel_resolution=1
        starts=np.where((pts[:,2].astype(int)&7)==0)[0]
        for points in np.split(xy,starts[1:]):
            if len(points)<3: continue
            s=data.splines.new('POLY')
            s.points.add(len(points)-1)
            for p,(x,y) in zip(s.points,points):p.co=(x,-y,0,1)
            s.use_cyclic_u=True
        o=link(data,a.light if level>=70 else a.steel)
        o.location.z=.083
        export('seal-'+str(level))
        bpy.data.objects.remove(o,do_unlink=True)
        bpy.data.curves.remove(data)

