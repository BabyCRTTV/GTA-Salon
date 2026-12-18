"""Create the editable showcase scene with lighting and camera bookmarks.
Run with blender -b --factory-startup -P showroom.py. Saves into the Gallery folder.
"""
import sys
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
import build_salon as b
b.room()
b.waterfront()
b.entrance()
b.studio()
b.sidewalls()
import bpy,os,math,mathutils
from mathutils import Vector
sc=bpy.context.scene
sc.render.engine="CYCLES"
cycles=sc.cycles
cycles.samples=int(os.getenv('COUNT','64'))
cycles.use_denoising=False
cycles.max_bounces=3
cycles.diffuse_bounces=1
cycles.glossy_bounces=2
cycles.caustics_reflective=False
cycles.caustics_refractive=False
cycles.sample_clamp_indirect=2.6
cycles.sample_clamp_direct=25
cycles.use_adaptive_sampling=False
cycles.use_light_tree=True
cycles.blur_glossy=.35
sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.43,.19,.35,1)
sc.render.resolution_x=int(os.getenv('WIDTH','1920'))
sc.render.resolution_y=round(sc.render.resolution_x*9/16)
sc.render.resolution_percentage=100
sc.render.use_persistent_data=True
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=-1.075
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGB'
sc.render.image_settings.color_depth='16'
sc.render.image_settings.compression=10
for mat in bpy.data.materials:
 if not mat.use_nodes:continue
 if getattr(mat,'cycles',None):mat.cycles.emission_sampling='NONE'
 if mat.name=='Sol' or mat.name.startswith(('City','Sky','Lagoon')):
  b=mat.node_tree.nodes.get("Principled BSDF").inputs
  b['Emission Strength'].default_value*=2.6 if mat.name=='Sol' else 1.48
 if mat.name in ('Tile','Inlay','Obsidian'):
  b=mat.node_tree.nodes.get("Principled BSDF").inputs
  b['Roughness'].default_value=.145
  b['Metallic'].default_value=.37
def area(x,y,z,target,hue,pow,sx,sy=None):
 bpy.ops.object.light_add(type='AREA',location=(x,y,z))
 lamp=bpy.context.object
 lamp.data.energy=pow
 lamp.visible_glossy=False
 lamp.data.color=hue
 lamp.data.shape='RECTANGLE'
 lamp.data.size=sx
 lamp.data.size_y=sy or sx
 lamp.rotation_euler=(Vector(target)-lamp.location).to_track_quat('-Z','Y').to_euler()
 return lamp
for sign in (-1,1):
 for j in range(4):
  x=4.59*sign
  y=-6.4+3.74*j
  area(x,y,3.82,(6.1*sign,y,1), (1,.62,.46),176,1.64,1.2)
  area(5.86*sign,y,2.27,(4*sign,y,1.7), (1,.43,.30) if sign<0 else (.65,.55,1),56,1,1.15)
 for y in (-4.3,2.9):
  area(5.25*sign,y,4.32,(6.93*sign,y,3.31),(1,.045,.21),140,4.5,.32)
 area(3.64*sign,.2,4.78,(4.73*sign,1.42,.4),(.32,.24,1),320,1.5,9)
 area(4.6*sign,-7.88,2.22,(2.38*sign,-5,.94), (1,.14,.30),220,2.04,1.2)
area(0,-.33,3.76,(0,0,0),(1,.5,.35),425,3.28,2)
area(.01,1.6,3.48,(0,3.46,.85),(1,.56,.32),230,3.5,1.45)
area(-3.18,8.06,3.21,(-1,4,1.19),(1,.28,.055),820,4,2)
area(3.05,8.22,3.98,(2.33,4.0,.75),(1,.16,.23),560,4,2)
area(-.59,9.96,2.78,(.82,-1,.14),(1,.22,.11),1200,7,2.6)
area(-.61,-7.6,4.06,(0,.54,2.14),(.48,.65,1),380,5,2.5)
bpy.ops.object.camera_add()
cam=bpy.context.object
sc.camera=cam
cams={
 "salonboutique":((.91,-4.11,1.39),(6.37,-6.17,1.6),31),
 "salonstyle":((1.98,-3.19,1.54),(6.29,-6.32,1.479),29),
 "loungeB":((.06,5.28,1.29),(-3.44,7.81,1.34),24.2),
 "loungeC":((-.08,4.22,1.18),(-2.54,7.77,1.57),26),
 "detailsB":((-3.04,-.09,1.18),(-6.28,1.33,1.14),32),
 "style":((1.52,-3.34,1.68),(6.17,-6.55,1.52),30),
 "salonbay":((1.06,-1.93,1.61),(-.14,4.52,2),21),
 "salonhero":((.71,-7.57,1.365),(.087,4.2,2.315),17.8),
 "salonbeauty":((-.84,-4.63,1.58),(-6.55,-.91,1.52),25.4),
 "salonlounge":((-.35,4.31,1.47),(-3.18,7.77,1.45),26.5),
 "hero2":((0,-7.75,1.48),(0,4,2.35),18),
 "hero3":((1.42,-6.66,1.52),(.11,4,2.24),17.5),
 "vanity":((-1.21,-4.35,1.46),(-6.4,-1.06,1.51),25),
 "sofa":((.36,2.28,1.63),(-3.5,7.7,1.72),31),
 "sun":((-.99,-1.82,1.69),(-.47,4.17,1.93),22),
 'hero':((-1.06,-6.31,1.54),(-.06,4.6,2.06),17.5),
 'front':((.62,-4.06,1.53),(-.24,4.74,1.96),15.5),
 'detail':((-2.59,-1.33,1.56),(-5.98,1.24,1.63),25),
 'beauty':((-1.72,-4.9,1.62),(-6.1,-.66,1.48),27),
 'bay':((-.42,-.63,1.39),(-1.26,4.94,1.88),23),
 'boutique':((2.52,-3.81,1.36),(6.45,-6.2,1.57),28),
 'nails':((-3.27,2.77,1.2),(-5.6,4.83,1.44),27)
}

for i,name in enumerate(['salonhero','salonbeauty','salonboutique','salonlounge','nails']):
 if i:
  bpy.ops.object.camera_add()
  cam=bpy.context.object
 cam.name=name
 pos,target,f=cams[name]
 cam.location=pos
 cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.lens=f
 marker=sc.timeline_markers.new(name,frame=i+1)
 marker.camera=cam
sc.camera=bpy.data.objects['salonhero']
sc.frame_end=5
sc.frame_set(1)
sc.render.filepath='//Images/Salon-'
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   space=area.spaces.active
   space.region_3d.view_perspective='CAMERA'
   space.overlay.show_overlays=False
   space.shading.color_type='MATERIAL'
bpy.ops.object.select_all(action='DESELECT')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.outliner.orphans_purge(do_recursive=True)
target=here.parents[1]/'Gallery'/'OceanDrive.blend'
target.parent.mkdir(exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
