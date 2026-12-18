"""Run from project root: blender -b --factory-startup -P scripts/forge.py"""
import bpy
from math import pi, cos, sin
from pathlib import Path
from mathutils import Vector

root = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 10
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.resolution_x, scene.render.resolution_y = 1536, 768
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.world = bpy.data.worlds.new('Studio')
scene.world.color = (.24,.29,.39)
bpy.ops.object.camera_add(location=(0,0,14))
cam = scene.camera = bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=10
def light(x,y,z,power,size,color):
    bpy.ops.object.light_add(type='AREA', location=(x,y,z))
    lamp=bpy.context.object
    lamp.data.energy=power
    lamp.data.color=color
    lamp.data.shape='RECTANGLE'
    lamp.data.size=size
    lamp.data.size_y=1.35
    lamp.rotation_euler=Vector((x,y,z)).to_track_quat('Z','Y').to_euler()
light(-3,4,5,680,6,(1,.88,.69))
light(4,1,3,410,4,(.56,.78,1))
light(0,-6,2,530,7,(1,.53,.22))
light(0,0,8,220,4,(1,1,1))

def metal(label,color,rough=.28,metallic=.88):
    m=bpy.data.materials.new(label)
    m.use_nodes=True
    inputs=m.node_tree.nodes['Principled BSDF'].inputs
    inputs['Base Color'].default_value=(*color,1)
    inputs['Metallic'].default_value=metallic
    inputs['Roughness'].default_value=rough
    return m
gold=metal('Champagne',(1,.56,.16))
silver=metal('Steel',(.55,.72,.95))
dark=metal('Gunmetal',(.027,.053,.102),.36)
amber=metal('Amber',(.77,.16,.013),.2,.27)
jade=metal('Jade',(.012,.35,.44),.19,.25)

def finish(o,m,b=0):
    o.data.materials.append(m)
    if b:
        mod=o.modifiers.new('Polished edges','BEVEL')
        mod.width=b
        mod.segments=3
        o.modifiers.new('Facet normals','WEIGHTED_NORMAL')
    return o

def plate(profile,z,m,bevel=.028,thick=.08):
    n=len(profile)
    vs=[(sign*x,y,h) for h in (z-thick,z) for x,y in profile]
    faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]
    faces.extend((i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n))
    if sign < 0: faces=[f[::-1] for f in faces]
    mesh=bpy.data.meshes.new('Inlay')
    mesh.from_pydata(vs,[],faces)
    o=bpy.data.objects.new(m.name,mesh)
    scene.collection.objects.link(o)
    return finish(o,m,bevel)

def ring(x,y,z,r,w,m):
    bpy.ops.mesh.primitive_torus_add(location=(x,y,z),major_radius=r,minor_radius=w,major_segments=128,minor_segments=12)
    finish(bpy.context.object,m)
    bpy.ops.object.shade_smooth()

for rank in (False,True):
    edge,gem=(silver,jade) if rank else (gold,amber)
    ring(0,0,-.35,1.94,.095,dark)
    ring(0,0,-.30,2.02,.027,edge)
    ring(0,0,-.28,2.13,.014,gold)
    for sign in (-1,1):
        for i in range(5):
            x=4.78-.37*i
            y=1.67-i*.69 if rank else 1.86-i*.71
            v=.62-.34*i
            z=.15-.14*i
            def blade(t,h):
                # Curved spine from the hub to the sharpened tip.
                return (1.26+(x-1.26)*t,v+(y-v)*t-.30*sin(pi*t)+h*(1-t**3))
            def wing(a,b,start,end):
                return [blade(start+(end-start)*j/10,a) for j in range(11)]+[blade(start+(end-start)*j/10,b) for j in reversed(range(11))]
            plate(wing(-.39,.25,0,.994),z,edge,.041)
            plate(wing(-.285,.19,.08,.916),z+.042,dark,.017,.045)
            plate(wing(-.188,.103,.18,.815),z+.074,gem if i%2==0 else edge,.021,.04)
            plate(wing(-.16,-.072,.22,.75),z+.09,edge,.008,.019)
            if not rank:
                for k in range(3):
                    t=.45+.052*k
                    plate([blade(t,-.27),blade(t+.024,-.27),blade(t+.061,.18),blade(t+.037,.18)],z+.12,gold,.009,.035)
        for i in range(3):
            x,y,z=2.02-.1*abs(i-1),.62*(i-1),.3
            ring(sign*x,y,z,.176,.045,gold)
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=.166,location=(sign*x,y,z))
            finish(bpy.context.object,gem)
        for i in range(9):
            a=(i-4)*.126
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=.039,location=(sign*2.13*cos(a),2.13*sin(a),.51))
            finish(bpy.context.object,gold)
    name='rank-wings' if rank else 'title-wings'
    scene.render.filepath=str(root/'client'/'public'/'insignia'/(name+'.png'))
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'scratch'/(name+'.blend')))
    bpy.ops.render.render(write_still=True)
    for o in list(scene.objects):
        if o.type=='MESH': bpy.data.objects.remove(o,do_unlink=True)

