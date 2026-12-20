"""Render a true orthographic view from the same Sand3D geometry."""
import bpy
from mathutils import Vector
from machine import Spec,build,phase

cfg=Spec()
m=build(cfg,True)
phase(m,cfg,42)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=24
scene.cycles.use_denoising=True
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format="PNG"
scene.render.image_settings.color_mode="RGBA"
scene.view_settings.view_transform="AgX"
scene.world=bpy.data.worlds.new("studio")
scene.world.color=(.55,.58,.65)
def source(name,pos,target,power):
    d=bpy.data.lights.new(name,type='AREA')
    d.shape='DISK'
    d.size=400
    d.energy=power
    ob=bpy.data.objects.new(name,d)
    scene.collection.objects.link(ob)
    ob.location=Vector(pos)
    ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
source('key',(-300,-420,580),(0,0,90),6100000)
source('hair',(160,260,430),(0,0,100),5200000)
source('fill',(300,-200,140),(0,0,65),1900000)
cam=bpy.data.cameras.new("elevation")
cam.type='ORTHO'
cam.clip_end=2500
camera=bpy.data.objects.new('camera',cam)
scene.collection.objects.link(camera)
scene.camera=camera
def render(name,target,direction,scale,w,h):
    camera.location=Vector(target)+Vector(direction)
    camera.rotation_euler=(-Vector(direction)).to_track_quat('-Z','Y').to_euler()
    cam.ortho_scale=scale
    scene.render.resolution_x=w
    scene.render.resolution_y=h
    scene.render.filepath=__import__('os').path.abspath(name+'.png')
    bpy.ops.render.render(write_still=True)
render('hero',(-8,-25,70),(185,-745,325),475,700,940)
for o in bpy.data.objects:
    if o.type=='MESH' and (o.parent is None or o.parent.name[:2] not in ['01','02','03'] or 'shear' in o.name or o.name=="rail.001"):o.hide_render=True
for angle in [0,90,180]:
    phase(m,cfg,angle)
    render('plate'+str(angle),(-8,-20,21),(100,-410,360),232,590,345)
