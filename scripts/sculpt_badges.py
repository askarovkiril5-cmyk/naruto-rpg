"""Blender 4.5: blender -b --factory-startup -P scripts/sculpt_badges.py
Fronts, backs and edge walls share a silhouette. Export mesh format as in MedalViewer.jsx.
Use the existing seal meshes for level-specific lettering."""
from pathlib import Path
import bpy, numpy as np, gzip, struct, sys
root=Path(__file__).resolve().parents[1]
dest=root/'client/public/insignia'
studio=root/'scratch'/'painted-medals'
studio.mkdir(exist_ok=True,parents=True)
# Local modelling brush centers and radii in XY, in units of the badge half-width.
strokes={
 'first_step':[(.24,.31,.35,.39,.19),(-.46,-.44,.19,.20,.26)],
 'shadow_strategist':[(-.28,.39,.31,.25,.28),(-.07,.01,.38,.52,.21),(-.09,-.64,.53,.09,.19)],
 'mist_ghost':[(0,.16,.41,.48,.31),(0,-.34,.16,.34,.39),(.42,.02,.15,.14,.19)],
 'seal_master':[(0,.69,.62,.13,.30),(0,-.66,.62,.13,.31),(.46,.44,.24,.21,.29)],
 'yellow_flash':[(0,.11,.38,.49,.21),(.41,-.21,.21,.16,.18)],
 'brothers_in_arms':[(0,.02,.28,.27,.44),(.36,-.28,.17,.17,.22)],
 'will_of_fire':[(0,-.43,.53,.32,.38),(.14,.24,.22,.41,.21)],
 'cold_blooded':[(0,-.14,.37,.42,.55),(.47,-.24,.17,.21,.18)],
 'friends_bane':[(0,.01,.21,.21,.47)],
 'illusion_lord':[(0,0,.43,.41,.54),(0,.42,.43,.15,.16)],
 'leaf_hero':[(0,.40,.42,.14,.18),(0,0,.62,.12,.25),(0,-.34,.78,.13,.28)],
 'clan_keeper':[(0,.14,.38,.28,.35),(0,-.09,.23,.18,.40),(.53,.28,.19,.24,.14)],
 'shinobi_god':[(0,.30,.29,.30,.38),(0,-.13,.29,.27,.40),(.49,.21,.20,.21,.24)],
 'academy':[(.57,-.17,.13,.27,.18),(0,.65,.24,.14,.20)],
 'genin':[(.51,.18,.18,.21,.23)],
 'chunin':[(.65,.21,.19,.32,.27),(0,.63,.18,.16,.21)],
 'tokubetsu':[(.53,-.04,.21,.21,.23),(0,.59,.14,.18,.28)],
 'jonin':[(.55,.32,.23,.22,.28),(0,.54,.24,.16,.24)],
 'anbu':[(0,.53,.34,.21,.34),(.57,.18,.14,.16,.21)],
 'sannin':[(.54,.15,.19,.19,.30),(0,-.54,.54,.15,.26)],
 'kage':[(.46,.49,.24,.19,.27),(.59,-.13,.22,.22,.17)],
 'legend':[(.59,.25,.27,.20,.36),(0,-.52,.19,.21,.33),(0,.63,.21,.18,.24)]}
ranks={'academy','genin','chunin','tokubetsu','jonin','anbu','sannin','kage','legend'}
strokes.update({
 'sakura_oath':[(.1,.2,.31,.32,.35),(-.35,-.31,.33,.15,.19),(.45,.38,.23,.22,.21)],
 'snow_hunter':[(0,.25,.47,.38,.31),(0,-.03,.28,.26,.48),(.36,.08,.23,.19,.22),(0,-.55,.27,.14,.30)],
 'night_raven':[(.56,.23,.22,.21,.40),(.11,.02,.43,.21,.26),(-.4,.45,.37,.34,.21),(.74,-.03,.09,.14,.25)],
 'golden_koi':[(.33,.51,.27,.27,.34),(-.11,.13,.25,.41,.30),(.29,-.53,.32,.19,.19)],
 'crimson_dragon':[(0,.05,.25,.24,.51),(.38,.48,.17,.31,.26),(.23,.18,.2,.12,.27),(0,-.47,.24,.17,.34)],
 'war_fan':[(0,-.21,.18,.18,.44),(.46,-.49,.10,.21,.22),(.34,.24,.33,.22,.14)],
 'time_keeper':[(0,.27,.32,.31,.33),(0,-.3,.3,.26,.36),(0,.67,.47,.11,.25),(.5,.03,.09,.47,.22)]})
def smooth(a,n):
    for _ in range(n):
        for axis in (0,1):a=(np.roll(a,1,axis)+2*a+np.roll(a,-1,axis))/4
    return a
N=145
v,u=np.mgrid[0:N,0:N]/(N-1)
x=2*u-1
y=1-2*v
r=np.hypot(x,y)
def make(name,rank):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    img=bpy.data.images.load(str(dest/(name+'.png')))
    raw=np.empty(672*672*4,'f')
    img.pixels.foreach_get(raw)
    pixel=raw.reshape(672,672,4)[::-1][np.rint(v*671).astype(int),np.rint(u*671).astype(int)]
    alpha=pixel[:,:,3]
    luma=np.sqrt(pixel[:,:,:3]@[.24,.65,.11])
    fill=smooth(alpha,6)
    z=.045+.16*fill+.12*(1-r)+.13*smooth(luma,3)+.042*(luma-smooth(luma,6))
    xx=x if name in ('first_step','shadow_strategist','seal_master','yellow_flash','will_of_fire','sakura_oath','night_raven','golden_koi') else abs(x)
    for a,b,c,d,h in strokes[name]:
        z+=h*np.exp(-((xx-a)/c)**2-((y-b)/d)**2)
    if rank:
        radius={'kage':.336,'legend':.341,'academy':.44}.get(name,.396)
        f=np.clip((r-radius+.015)/.068,0,1)
        z=.042+(z-.042)*f*f*(3-2*f)
    z=smooth(z,1)
    # Cut through the entire blank along the outline and round over the edges.
    valid=smooth(alpha,1)>.39
    cells=valid[1:,1:]|valid[:-1,1:]|valid[1:,:-1]|valid[:-1,:-1]
    start=np.arange(N*N).reshape(N,N)[:-1,:-1][cells]
    quads=np.stack([start,start+N,start+N+1,start+1],axis=1)
    used,indices=np.unique(quads,return_inverse=True)
    q=indices.reshape(-1,4)
    size=len(used)
    edges=np.stack([q.ravel(),np.roll(q,-1,axis=1).ravel()],axis=1)
    _,pos,counts=np.unique(np.sort(edges,axis=1),axis=0,return_index=True,return_counts=True)
    ab=edges[pos[counts==1]]
    a,b=ab.T
    walls=np.stack([b,a,a+size,b+size],axis=1)
    faces=np.concatenate([q,q[:,::-1]+size,walls])
    def pts(depth):
        return np.stack([2*x,2*y,depth],axis=-1).reshape(-1,3)[used]
    xyz=np.vstack([pts(z),pts(-.048-.13*fill-.08*z)])
    # Relax the traced outline along the contour and feather the correction
    # into adjacent rows. Keep the painted details in registration with XY.
    boundary=np.unique(ab)
    neighbors=np.concatenate([a,b])
    degree=np.bincount(neighbors,minlength=size)
    initial=xyz[:size,:2].copy()
    pos=initial.copy()
    for _ in range(6):
        sums=np.zeros_like(pos)
        np.add.at(sums,neighbors,pos[np.concatenate([b,a])])
        pos[boundary]=.55*pos[boundary]+.45*sums[boundary]/degree[boundary,None]
    delta=pos-initial
    allpoints=edges[:,0]
    adjacent=np.bincount(allpoints,minlength=size)
    for _ in range(3):
        sums=np.zeros_like(delta)
        np.add.at(sums,allpoints,delta[edges[:,1]])
        delta=.68*sums/adjacent[:,None]
        delta[boundary]=pos[boundary]-initial[boundary]
    xyz[:size,:2]+=delta
    xyz[size:,:2]+=delta
    xyz[boundary,2]*=.68
    xyz[boundary+size,2]*=.74
    geo=bpy.data.meshes.new(name)
    geo.from_pydata(xyz.tolist(),[],faces.tolist())
    geo.update()
    obj=bpy.data.objects.new(name,geo)
    bpy.context.scene.collection.objects.link(obj)
    coords=xyz[:,:2]/4+.5
    uv=geo.uv_layers.new()
    uv.data.foreach_set('uv',coords[faces].reshape(-1,2).astype('f').ravel())
    mat=bpy.data.materials.new('Fired enamel')
    mat.use_nodes=True
    tex=mat.node_tree.nodes.new('ShaderNodeTexImage')
    tex.image=img
    shader=mat.node_tree.nodes['Principled BSDF']
    mat.node_tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
    shader.inputs['Metallic'].default_value=.42
    shader.inputs['Roughness'].default_value=.36
    geo.materials.append(mat)
    side=bpy.data.materials.new('Gilt edge')
    side.diffuse_color=(.63,.31,.056,1)
    side.metallic=.92
    geo.materials.append(side)
    for poly in geo.polygons:
        poly.use_smooth=True
        if poly.index>=2*len(q):poly.material_index=1
    img.pack()
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(studio/(name+'.blend')),compress=True)
    # Use distinct vertices at the edge for sharp transitions in the GPU shader.
    normals=np.empty(len(xyz)*3,'f')
    geo.vertices.foreach_get('normal',normals)
    normals=normals.reshape(-1,3)
    def pack(vertices,norms,kind):
        data=np.zeros((len(vertices),16),'uint8')
        data[:,:6]=np.rint(vertices*8192).astype('<i2').view('uint8')
        data[:,6:9]=np.rint(norms*127).astype('int8').view('uint8')
        data[:,9:14]=[192,96,28,211,82]
        data[:,14]=kind
        return data
    shell=pack(xyz,normals,1)
    shell[size:,14]=2
    ns=np.cross(xyz[a]-xyz[b],xyz[a+size]-xyz[b])
    ns/=np.maximum(np.linalg.norm(ns,axis=1)[:,None],1e-5)
    rim_normals=np.zeros((size,3))
    np.add.at(rim_normals,a,ns)
    np.add.at(rim_normals,b,ns)
    rim_normals/=np.maximum(np.linalg.norm(rim_normals,axis=1)[:,None],1e-6)
    edge=pack(xyz[walls.ravel()],rim_normals[walls.ravel()%size],0)
    edge[:,9:14]=[86,38,9,225,90]
    faces[2*len(q):]=np.arange(walls.size).reshape(-1,4)+len(shell)
    triangles=faces[:,[0,1,2,2,3,0]].astype('<u4')
    with gzip.open(dest/(name+'.mesh.gz'),'wb',compresslevel=5) as f:
        f.write(struct.pack('<II',len(shell)+len(edge),len(triangles)*2))
        f.write(shell.tobytes()+edge.tobytes()+triangles.tobytes())
    print('Sculpt',name,len(shell),flush=True)
selected=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
for i,key in enumerate(strokes):
    if not selected or key in selected:make(key,key in ranks)
