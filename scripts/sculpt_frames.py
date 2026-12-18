"""Blender 4.5 background script. Sculpt the painted reliefs on one UV surface each.
The browser reads the same vertex elevations as a lossless single-channel texture."""
import bpy, numpy as np, struct, zlib
from pathlib import Path
root=Path(__file__).resolve().parents[1]
frames=root/'client/public/frames'
out=root/'scratch'/'sculpted'
out.mkdir(exist_ok=True,parents=True)
# Brush strokes in the illustration's 887-unit square, radius, elevation, path.
brushes={
'clan_star':[
(57,46,[(444,39),(443,141),(444,255)]),(28,29,[(268,144),(448,144),(629,144)]),
(43,50,[(444,686),(444,789)]),(31,18,[(212,308),(45,381),(37,466),(155,545),(454,648),(730,563),(835,458)]),
(36,26,[(54,270),(157,420),(222,662)]),(40,26,[(789,268),(741,450),(662,656)])],
'element_wind':[
(63,46,[(447,665),(447,773)]),(40,35,[(443,116),(443,184)]),
(42,32,[(128,105),(75,352),(161,596),(322,725)]),(32,28,[(297,182),(154,267),(112,449)]),
(28,24,[(62,353),(162,597),(361,711)]),(34,19,[(410,111),(307,49),(257,135)])],
'element_tide':[
(41,39,[(437,35),(375,91),(412,156),(511,144)]),(39,32,[(458,119),(470,127)]),
(49,42,[(293,168),(263,111),(179,132),(135,269),(91,387)]),
(44,33,[(191,532),(133,491),(51,580),(102,677),(263,731),(423,780)]),
(29,25,[(201,505),(162,447),(88,479),(65,556)]),(41,24,[(443,722),(443,776)])],
'element_storm':[
(46,51,[(443,43),(441,154)]),(46,50,[(443,705),(443,810)]),
(40,53,[(38,325),(135,317),(243,222)]),(20,31,[(97,314),(229,173),(290,98)]),
(36,36,[(93,614),(231,687),(360,693)]),(33,39,[(175,474),(213,596)])],
'element_ember':[
(45,54,[(272,50),(431,104),(535,125),(590,162)]),(20,30,[(388,143),(489,123),(563,127)]),
(34,29,[(170,77),(88,247),(165,360),(84,487),(156,640),(334,724)]),
(36,28,[(718,92),(779,264),(731,375),(790,572),(590,690)]),
(46,55,[(733,502),(709,637),(586,691),(378,669),(288,772),(423,836)])],
'element_earth':[
(68,53,[(443,59),(443,168)]),(34,25,[(445,102),(445,151)]),
(42,33,[(415,58),(313,121),(142,202),(84,343)]),(33,27,[(397,579+139),(442,778),(491,728)]),
(51,44,[(126,478),(174,629),(265,743)]),(43,35,[(91,663),(188,720),(376,808)])]
}
brushes.update({
 'academy':[(54,37,[(104,450),(130,256),(252,121)]),(49,45,[(443,55),(443,135)]),(30,30,[(443,708),(443,840)])],
 'genin':[(63,40,[(300,115),(440,115)]),(30,44,[(123,235),(127,441),(74,556)]),(44,37,[(443,672),(443,764)])],
 'chunin':[(52,42,[(60,384),(114,248),(178,176)]),(73,51,[(443,617),(443,757)]),(48,41,[(443,44),(443,156)])],
 'legend_sakura':[(51,47,[(77,401),(76,491)]),(62,37,[(125,200),(304,100),(411,100)]),(61,42,[(443,728),(508,783)])],
 'legend_leopard':[(62,58,[(443,73),(443,229)]),(48,49,[(151,327),(232,237)]),(28,34,[(74,461),(179,652),(318,724)]),(47,42,[(443,703),(443,810)])],
 'legend_raven':[(39,41,[(90,136),(196,118),(302,206)]),(51,36,[(69,521),(101,301),(222,209)]),(37,53,[(443,678),(443,800)])],
 'legend_koi':[(48,49,[(380,160),(220,208),(107,377)]),(53,45,[(506,717),(674,676),(783,505)]),(36,39,[(443,731),(443,800)])],
 'legend_dragon':[(55,57,[(443,89),(443,259)]),(42,46,[(171,284),(95,401),(193,602),(322,695)]),(59,52,[(443,698),(443,775)])]})
import sys
selected=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
def elevation_file(path,data):
    def chunk(name,b):
        return struct.pack('>I',len(b))+name+b+struct.pack('>I',zlib.crc32(name+b))
    n=len(data)
    path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',n,n,8,0,0,0,0))+chunk(b'IDAT',zlib.compress(b''.join(b'\0'+row.tobytes() for row in data),9))+chunk(b'IEND',b''))
def blur(a,count):
    for _ in range(count):
        for axis in [0,1]:a=(np.roll(a,1,axis)+2*a+np.roll(a,-1,axis))*.25
    return a
n=241
v,u=np.mgrid[0:n,0:n]/(n-1)
x,y=u*913-13.5,v*913-13.5
rad=np.hypot(x-443,y-443)
for name,strokes in brushes.items():
    if selected and name not in selected:continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    im=bpy.data.images.load(str(frames/f'frame_{name}_mlbb.png'))
    pixels=np.empty(913*913*4,dtype='f')
    im.pixels.foreach_get(pixels)
    texels=pixels.reshape(913,913,4)[::-1]
    rgba=texels[np.rint(v*912).astype(int),np.rint(u*912).astype(int)]
    alpha=blur(rgba[:,:,3],3)
    value=np.sqrt(rgba[:,:,:3]@[.24,.6,.16])
    # Broad volumes are individually drawn. Carve the fine grooves of the paint last.
    height=16+26*np.exp(-((rad-312)/77)**2)
    bump=np.zeros_like(x)
    for width,strength,path in strokes:
        mx=443-np.abs(x-443) if name not in ('element_ember','clan_star','legend_koi') and path[0][0]<430 else x
        d2=np.full_like(x,1e9)
        for (a,b),(c,d) in zip(path,path[1:]):
            t=np.clip(((mx-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2),0,1)
            d2=np.minimum(d2,(mx-a-t*(c-a))**2+(y-b-t*(d-b))**2)
        bump+=strength*np.exp(-d2/(width**2))
    height=height+blur(bump,9)+17*blur(value,4)+6*(blur(value,1)-blur(value,9))
    height*=np.clip((rad-224)/58,0,1)*.76+.24
    height=blur(height*(.33+.67*alpha),3)
    quant=np.rint(np.clip(height,0,153)*255/153).astype('uint8')
    elevation_file(frames/(name+'.relief.png'),quant)
    xyz=np.stack([u-.5,.5-v,quant.astype(float)*.168/255],axis=-1).reshape(-1,3)*10
    ids=np.arange(n*n).reshape(n,n)[:-1,:-1]
    valid=blur(rgba[:,:,3],6)[:-1,:-1]>.18
    k=ids[valid]
    geo=bpy.data.meshes.new(name)
    geo.from_pydata(xyz.tolist(),[],np.column_stack([k,k+n,k+n+1,k+1]).tolist())
    obj=bpy.data.objects.new(name,geo)
    bpy.context.scene.collection.objects.link(obj)
    uv=geo.uv_layers.new()
    coords=np.stack([u,1-v],axis=-1).reshape(-1,2)
    uv.data.foreach_set('uv',coords[np.column_stack([k,k+n,k+n+1,k+1]).flatten()].astype('f').ravel())
    for poly in geo.polygons:poly.use_smooth=True
    m=bpy.data.materials.new('Painted enamel')
    m.use_nodes=True
    t=m.node_tree.nodes.new('ShaderNodeTexImage')
    t.image=im
    p=m.node_tree.nodes['Principled BSDF']
    m.node_tree.links.new(t.outputs['Color'],p.inputs['Base Color'])
    m.node_tree.links.new(t.outputs['Alpha'],p.inputs['Alpha'])
    p.inputs['Metallic'].default_value=.34
    p.inputs['Roughness'].default_value=.36
    geo.materials.append(m)
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.delete_loose()
    bpy.ops.object.mode_set(mode='OBJECT')
    obj.modifiers.new('Cast back','SOLIDIFY').thickness=.14
    im.pack()
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')),compress=True)

