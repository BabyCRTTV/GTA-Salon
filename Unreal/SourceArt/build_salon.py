"""GTA Salon • Ocean Drive. Run in Blender 4.3+ with --background --factory-startup --python.
Local X right, Y north toward the ocean, Z up. Units metres. All scenery is original.
"""
import bpy, bmesh, json, random, math, os, sys
from pathlib import Path
from math import pi,sin,cos,radians
from mathutils import Vector,Matrix
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.unit_settings.scale_length=1
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
bpy.context.preferences.edit.use_global_undo=False
random.seed(501)
choose=random.choice
R=random.uniform
world=dict(spawn=[-548,0,0],bounds=[-900,-700,900,700],stations=[],collisions=[],lights=[],display=dict(position=[-878,0,187],yaw=0,width=187,height=233))
def ue(x,y,z):return [round(v*100,3) for v in (y,x,z)]
def station(id,title,x,y,z=1.56):
 world['stations'].append(dict(id=id,title=title,position=ue(x,y,z)))
def block(x,y,w,d,h=2):
 world['collisions'].append(ue(x,y,h/2)+ue(w,d,h))
def lamp(x,y,z,col,energy=650,r=3.6):
 world['lights'].append(dict(position=ue(x,y,z),color=col,intensity=energy,radius=r*100))
def color(h):
 return tuple(((i/255+.055)/1.055)**2.4 if i>10 else i/3294.6 for i in bytes.fromhex(h))
def mat(n,h,m=0,r=.45,e=0):
 a=bpy.data.materials.new(n)
 a.use_nodes=True
 col=(*color(h),1)
 a.diffuse_color=col
 b=a.node_tree.nodes.get("Principled BSDF").inputs
 b['Base Color'].default_value=col
 b['Metallic'].default_value=m
 b['Roughness'].default_value=r
 b['Emission Color'].default_value=col
 b['Emission Strength'].default_value=e
 return a
plum=mat('Merlot','53233d')
wall=mat('Wallpaper','622c48')
oak=mat('Rosewood','7c3a3c',.15)
ink=mat('Piano','231527',.23,.24)
dark=mat('Shadow','160e24')
metal=mat('Gunmetal','40384d',.6,.22)
gold=mat('Champagne','f8b85c',.67,.24)
brass=mat('Bronze','b16b38',.66,.3)
pearl=mat('Carrara','f6dac9',.12,.28)
rose=mat('Upholstery','b52053',0,.66)
pink=mat('Velour','e44169',0,.69)
piping=mat('Cord','ff947b')
moss=mat('Emerald','105453',.12,.34)
leaf=mat('Palm','24765f')
tile=mat('Obsidian','321d34',.36,.19)
tile2=mat('Inlay','3c2136',.31,.25)
teal=mat('Seafoam','4effdc',0,.31,2.6)
ice=mat('CeilingCove','be52ff',0,.42,2.2)
neon=mat('Neon','ff1968',0,.3,4)
ivory=mat('Light','ffdfaa',0,.3,3.1)
apricot=mat('Amber','ff8642',0,.3,2.8)
shell=mat('Mirror','b48194',.86,.1)
rug=mat('WineCarpet','7c173f',0,.89)
wine=mat('RugBorder','d45154',0,.71)
pool={}
def add(mesh,m,pos,size=(1,1,1),rot=(0,0,0)):
 obj=bpy.data.objects.new(m.name,mesh)
 scene.collection.objects.link(obj)
 obj.location=pos;obj.scale=size;obj.rotation_euler=rot
 if not mesh.materials:mesh.materials.append(m)
 return obj
def primitive(k,m,gen):
 if (k,m.name) not in pool:
  mesh=bpy.data.meshes.new(k)
  bm=bmesh.new();gen(bm);bm.to_mesh(mesh);bm.free()
  pool[(k,m.name)]=mesh
 return pool[(k,m.name)]
def box(m,x,y,z,w,d,h,b=0,ang=0):
 mesh=primitive('box',m,lambda bm:bmesh.ops.create_cube(bm,size=1))
 obj=add(mesh,m,(x,y,z),(w,d,h),(0,0,ang))
 if b:
  obj.data=obj.data.copy()
  obj.data.transform(Matrix.Diagonal((w,d,h,1)))
  obj.scale=(1,1,1)
  mod=obj.modifiers.new('Round','BEVEL');mod.width=b;mod.segments=3
 return obj
def cyl(m,x,y,z,r,h,n=32,rot=(0,0,0)):
 mesh=primitive('tube'+str(n),m,lambda bm:bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=n,radius1=1,radius2=1,depth=1))
 return add(mesh,m,(x,y,z),(r,r,h),rot)
def blob(m,x,y,z,w,d,h):
 mesh=primitive('ball',m,lambda bm:bmesh.ops.create_uvsphere(bm,u_segments=14,v_segments=10,radius=1))
 for f in mesh.polygons:f.use_smooth=True
 return add(mesh,m,(x,y,z),(w,d,h))
def bar(m,p,q,r=.02,n=10):
 p,q=Vector(p),Vector(q);v=q-p
 return cyl(m,*((p+q)*.5),r,v.length,n,v.to_track_quat('Z','Y').to_euler())
def path(m,pts,r=.01):
 for a,b in zip(pts,pts[1:]):bar(m,a,b,r,8)
def ring(m,x,y,z,r,t=.015,n=60):
 path(m,[(x+r*cos(i*2*pi/n),y+r*sin(i*2*pi/n),z) for i in range(n+1)],t)
def label(text,x,y,z,size,m=ivory,rot=0):
 font=bpy.data.curves.new('Type','FONT');font.body=text
 font.align_x='CENTER';font.align_y='CENTER';font.space_character=1.25
 font.size=size;font.extrude=.006;font.bevel_depth=.001;font.bevel_resolution=0;font.resolution_u=4
 return add(font,m,(x,y,z),rot=(pi/2,0,rot))
def mesh(m,verts,faces):
 o=bpy.data.meshes.new('Custom');o.from_pydata(verts,[],faces);o.update()
 return add(o,m,(0,0,0))
def frond(m,x,y,z,a,length,up,wide,droop):
 verts=[];faces=[]
 for i in range(13):
  u=i/12;w=wide*(sin(pi*u)**.6)
  for j in (-1,0,1):
   s=length*u-abs(j)*w*.18
   verts.append((x+cos(a)*s-sin(a)*w*j,y+sin(a)*s+cos(a)*w*j,z+up*u-u*u*droop+.4*w*(1-abs(j))))
  if i:
   b=i*3
   for t in (b,b+1): faces.append([t-3,t,t+1,t-2])
 obj=mesh(m,verts,faces)
 obj.modifiers.new('Leaf','SOLIDIFY').thickness=.003
def planter(x,y,h=1.4):
 block(x,y,.67,.67)
 for z,r,t,m in [(.05,.29,.1,ink),(.36,.32,.55,brass),(.65,.34,.065,gold),(.63,.31,.05,dark)]:
  cyl(m,x,y,z,r,t)
 for i in range(20):
  a=pi*i/10
  cyl(gold,x+.32*cos(a),y+.32*sin(a),.36,.013,.51,6)
  l=R(.4,.98);frond(choose([moss,leaf]),x,y,.65,a,l,h*R(1,1.5),.13,l**2*1.8)
def pendant(x,y,z):
 cyl(brass,x,y,(z+4.9)/2,.016,4.9-z,10)
 for s in (-1,1):cyl(gold,x,y,z+s*.24,.12,.055)
 cyl(ivory,x,y,z,.095,.46,16)
 for i in range(6):cyl(gold,x+.122*cos(i*pi/3),y+.122*sin(i*pi/3),z,.01,.47,8)
def piece(make,x,y,angle=0,scale=1):
 before=set(scene.objects)
 make()
 root=Matrix.Translation((x,y,0))@Matrix.Rotation(angle,4,'Z')@Matrix.Scale(scale,4)
 bpy.context.view_layer.update()
 for ob in set(scene.objects)-before:
  if not ob.parent:ob.matrix_world=root@ob.matrix_world.copy()
def room():
 box(dark,0,0,-.11,14.4,18.4,.19)
 for i in range(14):
  for j in range(18):box(tile if (i+j)%2 else tile2,i-6.5,j-8.5,-.018,.994,.994,.034)
 box(ink,0,0,5.09,14.3,18.4,.2)
 box(plum,0,0,5,11.8,15.5,.12)
 box(plum,0,-9.1,2.5,14.1,.2,5)
 for side in [-1,1]:
  x=side*6.5
  box(wall,side*7.1,0,2.5,.2,18,5)
  for z,m,th in [(.13,ink,.25),(.26,gold,.025),(3.73,brass,.19),(3.82,neon,.034),(4.54,gold,.04),(4.88,apricot,.065)]:
   box(m,6.935*side,0,z,.13,18,th)
   box(m,0,-8.94,z,14,.13,th)
  for j in range(88):box(oak,side*6.95,j*.2-8.8,4.18,.07,.052,.58)
  for i in [-8.55,-4.33,-.7,2.92,6.43,8.84]:
   box(ink,x+side*.31,i,2.47,.42,.43,4.94,.05)
   for k in [-1,1]:
    box(brass,x+side*.08,i+k*.18,2.45,.06,.045,4.9)
   for z in [0.16,4.45]:
    box(gold,x+side*.3,i,z,.52,.58,.15,.025)
   for z,m,w,d,h in [(2.28,brass,.065,.22,1.57),(2.28,ivory,.1,.115,1.32)]:
    box(m,x+side*(.04 if m==brass else -.025),i,z,w,d,h,.02)
   block(x+side*.28,i,.55,.51,5)
  for i,(a,b,m) in enumerate([(5.92,7.8,neon),(5.66,7.53,gold),(4.74,6.52,ice),(4.57,6.35,brass)]):
   box(m,a*side,0,4.91,.065,2*b,.05)
   box(m,0,b*side,4.91,a*2,.061,.05)
  for i in range(7):pendant(side*5.12,i*2.32-7.16,3.42+(i%2)*.3)
  for i in (-6,-1.65,2.1,6):lamp(5.42*side,i,2.94,[1,.56,.34],1050,4.4)
  for i in [-6.4,0,6.4]:
   box(gold,side*4.47,i,.004,.024,4.84,.008)
 for r,z,m in [(2.26,.006,gold),(2.21,.012,wine),(2.13,.018,rug)]:
  cyl(m,0,0,z,r,.01,88)
 for r in (1.98,1.92,.82):ring(wine,0,0,.026,r,.009,80)
 for i in range(24):
  a=pi*i/12
  bar(wine,(.83*cos(a),.83*sin(a),.025),(1.74*cos(a),1.74*sin(a),.025),.007,5)
 for radius,z,m in [(1.98,4.41,brass),(1.93,4.37,ivory),(1.46,4.21,brass),(1.42,4.16,neon),(.92,4.03,gold),(.89,3.99,ivory)]:ring(m,0,0,z,radius,.045)
 for i in range(36):
  a=pi*i/18
  for r,z in [(1.97,4.4),(1.46,4.2),(.92,4)]:
   cyl(brass if i%3 else gold,r*cos(a),r*sin(a),(4.95+z)/2,.014,4.95-z,8)
   cyl(ivory if i%2 else apricot,r*cos(a),r*sin(a),z-.09,.024,.22,8)
 lamp(0,0,3.8,[1,.62,.43],3000,6.5)
def entrance():
 box(ink,0,-8.83,1.9,2.16,.09,2.62)
 for w,h,y,m in [(2.14,2.57,-8.78,gold),(2.04,2.49,-8.76,plum),(1.97,2.4,-8.74,apricot),(1.93,2.37,-8.72,ink)]:box(m,0,y,1.87,w,.03,h)
 label('THE RUNWAY',0,-8.66,3.4,.31,ivory,pi)
 # inset starburst behind the featured portrait until the first painting
 for i in range(16):
  a=i*pi/8
  bar(gold,(.18*cos(a),-8.692,1.87+.18*sin(a)),((.58 if i%2 else .79)*cos(a),-8.692,1.87+(.58 if i%2 else .79)*sin(a)),.012,6)
 for s in [-1,1]:
  for i in range(12):box(brass,s*(1.4+.18*i),-8.92,1.95,.048,.14,3.5)
  for i in range(4):box(neon if i==1 else rose,s*4.72,-8.95,1.52+i*.21,2.16,.04,.055)
  planter(s*2.19,-8.18,1.82)
  piece(counter,s*4.23,-8.19,pi)
  block(s*4.23,-8.19,2.5,1)
  label('ALBUM' if s==1 else 'LOOKS',4.22*s,-8.84,2.84,.4,ivory,pi)
 station('run','Runway',0,-8.48,1.85)
 station('album','Lookbook Album',4.23,-8.14)
 station('looks','Saved looks',-4.23,-8.14)
 world['display']['position']=[-866,0,187]
def counter():
 box(ink,0,0,.51,2.46,.78,1,.085)
 box(brass,0,0,.12,2.52,.8,.08,.03)
 for i in range(26):box(oak,-1.12+.09*i,-.391,.55,.065,.042,.71,.016)
 box(gold,0,0,.979,2.53,.86,.045,.012)
 box(pearl,0,0,1.044,2.59,.89,.096,.025)
 box(neon,0,-.412,.94,2.38,.023,.017)
 for x,y in [(.85,.12),(-.85,-.07)]:
  cyl(gold,x,y,1.16,.076,.15)
  blob(ivory,x,y,1.32,.121,.121,.121)
 box(gold,0,0,1.115,.51,.26,.036,.01)
 box(ink,0,.09,1.28,.47,.044,.35,.018).rotation_euler.x=-.25
 box(shell,0,.06,1.28,.428,.014,.311,.004).rotation_euler.x=-.25

def waterfront():
 # A broad, layered sunset and skyline outside the north glass wall
 for i in range(30):
  u=i/29
  lo,hi=('ff9866','d22365') if i<9 else ('d22365','361859')
  t=i/9 if i<9 else (i-9)/20
  rgb=bytes(round(a*(1-t)+b*t) for a,b in zip(bytes.fromhex(lo),bytes.fromhex(hi))).hex()
  sky=mat('Sky%02d'%i,rgb,0,.95,1.36)
  box(sky,0,45,i*.78-.38,104,.15,.79)
 water=mat('Lagoon','9b4765',.37,.17,.51)
 box(water,0,26,-.32,89,40,.15)
 disk=mat('Sol','ffcb62',0,.5,3.5)
 cyl(disk,-4,36,4.23,3.82,.12,84,(pi/2,0,0))
 for j in range(8):box(apricot,-4,35.89,.93+j*.43,3.6+.58*j,.045,.115-j*.01)
 city=[mat('City'+str(i),h,0,.76,.52) for i,h in enumerate(['633057','713954','462147','a94162','833160'])]
 for k in range(48):
  x=1.68*(k-24)
  if -9<x<1:continue
  h=R(1.8,9.4);d=R(21,33);ww=R(1.55,3.35)
  box(choose(city),x,d,h/2,ww,2,h)
  box(choose(city),x,d,h,ww*.74,1.58,.42)
  for j in range(int(h*1.3)):box(choose([ivory,apricot,neon,plum]),x,d-1.05,.46+j*.72,ww*.75,.025,.058)
 for i in range(135):box(choose([apricot,rose,pearl,piping]),R(-21,21),R(9.5,21),-.21,R(.24,3.5),.06,.018)
 for x,y,h in [(-7,14,6.4),(5.4,13,5.1),(10,14,8),(-10,16,8),(2.2,20,4),(-4.1,11,4.45)]:
  xx=x-.57
  for i in range(12):
   u=i/12
   bar(dark,(x-.57*u*u,y,h*u-.18),(x-.57*(u+1/12)**2,y,h*(u+1/12)-.18),.14-.047*u)
  for j in range(15):frond(dark,xx,y,h-.18,j*2.4,R(1.4,2.85),R(1,3),.25,R(2.15,3.68))
 for x in (-6.9,-4.9,-2.95,-1.04,1.04,2.95,4.9,6.9):
  box(ink,x,8.97,2.5,.08,.2,5)
  box(gold,x,8.855,2.5,.027,.04,5)
 for z in (.22,3.88,4.85):
  box(brass,0,8.9,z,14,.22,.091)
 box(ink,0,8.98,.1,14,.13,.23)
 for s in (-1,1):
  for j in range(9):
   cyl(rose if j%2 else plum,s*(6.92-j*.13),8.69+(.06 if j%2 else 0),2.54,.109,5.05,16)
  planter(s*5.82,7.92,2.22)
 lamp(0,7.95,2.33,[1,.22,.07],3100,7.2)
def photo():
 # tripod portrait camera
 for i in range(3):
  a=2*pi*i/3-.6
  bar(brass,(.51*cos(a),.51*sin(a),0),(0,0,1.38),.029)
 cyl(ink,0,0,1.38,.11,.14)
 box(ink,0,0,1.57,.4,.2,.28,.025)
 box(brass,.03,0,1.764,.19,.2,.105,.017)
 for y,r,t,m in [(-.14,.095,.16,metal),(-.27,.081,.11,ink),(-.32,.1,.058,brass),(-.358,.078,.026,shell)]:
  cyl(m,0,y,1.59,r,t,28,(pi/2,0,0))
def studio():
 cyl(ink,3.85,7.18,.098,1.27,.194,60)
 cyl(neon,3.85,7.18,.185,1.29,.033,60)
 cyl(plum,3.85,7.18,.235,1.26,.064,60)
 for i in range(3):
  r=1.04+.089*i
  path(choose([teal,ivory,neon]),[(3.85+r*cos(j*pi/32),7.73,1.83+r*sin(j*pi/32)) for j in range(65)],.025)
 for s in [-1,1]:
  bar(gold,(3.85+s*1.11,7.73,.24),(3.85+s*1.11,7.73,1.84),.025)
 piece(photo,3.02,5.49,2.55)
 block(3.02,5.49,.82,.89)
 block(3.85,7.23,2.49,2.24)
 station('Scene','Photo studio',3.02,5.49,1.82)
 station('Expression','Expression',4.47,6.95,1.63)
 # Velvet lounge
 for z,w,d,h,m in [( .12,2.6,.9,.19,gold),(.29,2.82,1.05,.32,rose),(.476,2.65,1.08,.21,pink)]:
  box(m,-3.77,7.53,z,w,d,h,.09)
 for j in range(11):box(rose,-4.97+.24*j,7.92,.8,.26,.34,1.15-.024*abs(j-5),.117)
 for s in [-1,1]:
  box(rose,-3.77+s*1.33,7.56,.57,.29,1.15,.64,.143)
  box(moss,-3.77+s*.88,7.5,.84,.59,.265,.59,.115).rotation_euler.y=s*.35
  blob(gold,-3.77+s*.88,7.356,.84,.044,.019,.044)
 block(-3.77,7.56,2.97,1.13)
 cyl(gold,-3.73,6.09,.3,.085,.6)
 cyl(brass,-3.73,6.09,.06,.31,.12)
 cyl(pearl,-3.73,6.09,.636,.58,.071)
 for j in range(3):
  box(choose([piping,plum,moss]),-3.62,6.25,.692+j*.048,.43,.32,.047,.012,ang=j*.17)
 cyl(brass,-4.02,6.01,.864,.098,.39)
 for j in range(6):frond(leaf,-4.02,6.01,1,j*1.05,.24,.59,.055,.47)
 block(-3.73,6.09,1.06,1.06)
 station('Companions','Companions',-3.73,6.09,1.39)
 # Reception under a custom floating sign
 piece(counter,0,3.48)
 block(0,3.48,2.65,.92)
 station('deck','Client briefs',0,3.46,1.51)
 for s in [-1,1]:
  planter(s*1.75,3.51,1.51)
  cyl(gold,1.54*s,3.56,4,.015,1.94)
 box(ink,0,3.54,3.08,3.81,.11,.93,.051)
 box(gold,0,3.464,3.08,3.75,.033,.86,.015)
 box(dark,0,3.44,3.08,3.71,.032,.82,.015)
 label('GTA',-1.07,3.41,3.12,.549,ivory)
 label('SALON',.74,3.403,3.12,.55,neon)
 for s in [-1,1]:box(neon,0,3.409,3.083+s*.338,3.54,.016,.016)
def sidewalls():
 import beauty,fashion
 # left wing
 piece(beauty.vanity,-6.54,-6.45,pi/2)
 piece(beauty.vanity,-6.54,-2.55,pi/2)
 piece(beauty.vanity,-6.54,1.1,pi/2)
 piece(beauty.nails,-5.6,4.65,pi/2)
 for y,id,title in [(-6.45,'Character','Character'),(-2.55,'Hair','Hair'),(1.1,'Makeup','Makeup'),(4.65,'Nails','Nails')]:
  piece(beauty.chair,-5.1 if id!='Nails' else -4.6,y,-pi/2-.25 if id!='Nails' else -pi/2,.91 if id=='Nails' else 1)
  block(-6.48,y,.89,2.57,2.63)
  block(-5.1 if id!='Nails' else -5.03,y,1.34 if id!='Nails' else 2.05,1.48)
  label(title.upper(),-6.72,y,3.24,.309,ivory,pi/2)
  station(id,title,-4.97,y,1.62)
 for z in (1.36,1.81,2.26):
  box(brass,-6.76,4.68,z,.45,2.25,.064)
  for i in range(11):
   y=3.73+i*.19;h=R(.11,.22)
   cyl(choose([ink,rose,moss,plum,pink,teal]),-6.71,y,z+h/2+.04,.059,h,12)
   cyl(gold,-6.71,y,z+.08+h,.035,.092,10)
 # right wing
 piece(fashion.boutique,6.43,-6.45,-pi/2)
 piece(fashion.displaycase,6.14,-2.5,-pi/2)
 piece(fashion.displaycase,6.14,1.07,-pi/2)
 piece(beauty.chair,5.42,4.56,pi/2+.57)
 block(6.37,-6.45,1.15,3.56)
 for y in (-2.5,1.07):
  block(6.14,y,1,2.12)
  for r,m in [(.94,brass),(.91,ivory),(.882,shell)]:
   cyl(m,6.83+r*.08,y,2.13,r,.1,52,(0,pi/2,0))
 block(5.42,4.56,1.4,1.65)
 for j in range(3):
  y=3.76+.87*j
  for m,w,x in [(brass,.8,6.96),(dark,.74,6.92)]:
   box(m,x,y,2.13,.055,w,1.24 if m==brass else 1.18)
  for i in range(4):
   pts=[(6.88,y+cos(k*pi/4+i*.14)*.28,2.13+sin(k*pi/4+i*.14)*.48) for k in range(9)]
   path(gold,pts,.006)
 for y,id,title in [(-6.45,'Outfit','Outfit'),(-2.5,'Accessories','Accessories'),(1.07,'Piercings','Piercings'),(4.56,'Tattoos','Tattoos')]:
  label(title.upper(),6.74,y,3.24,.305,ivory,-pi/2)
  station(id,title,5.65,y,1.63)
 for s in [-1,1]:
  for y in [-4.4,-.72,2.92]:
   planter(5.95*s,y,1.21)
def bake():
 # Evaluate curves and modifiers to a single mesh with one slot for each shared material.
 bpy.context.view_layer.update()
 dg=bpy.context.evaluated_depsgraph_get()
 verts=[];faces=[];indices=[];slots={};smooth=[]
 for ob in list(scene.objects):
  if ob.type not in {'MESH','CURVE','FONT'}:continue
  obj=ob.evaluated_get(dg);data=obj.to_mesh()
  data.transform(obj.matrix_world)
  if obj.matrix_world.to_3x3().determinant()<0:data.flip_normals()
  keymap=[slots.setdefault(m,len(slots)) for m in ob.data.materials]
  start=len(verts);verts.extend(tuple(v.co) for v in data.vertices)
  for f in data.polygons:
   faces.append([start+j for j in f.vertices]);indices.append(keymap[f.material_index]);smooth.append(f.use_smooth)
  obj.to_mesh_clear()
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 ma=bpy.data.meshes.new('SM_Salon');ma.from_pydata(verts,[],faces);ma.update()
 for m in slots:ma.materials.append(m)
 ma.polygons.foreach_set('material_index',indices);ma.polygons.foreach_set('use_smooth',smooth)
 ob=bpy.data.objects.new('SM_Salon',ma);scene.collection.objects.link(ob)
 bpy.context.view_layer.objects.active=ob;ob.select_set(True)
 palette=[]
 for m in slots:
  b=m.node_tree.nodes.get('Principled BSDF').inputs
  e=b['Emission Strength'].default_value
  c=list(b['Base Color'].default_value)[:3]
  palette.append(dict(name=m.name,color=c,metallic=b['Metallic'].default_value,roughness=b['Roughness'].default_value,emission=e))
  m.use_backface_culling=False
 print('Baked',len(verts),'vertices',len(faces),'faces',len(slots),'materials')
 save(here/'materials.json',palette)
 save(here/'bounds.json',[[round(f(v[j] for v in [ue(*co) for co in verts]),3) for j in range(3)] for f in (min,max)])
 return ob
def save(file,value):
 file.parent.mkdir(exist_ok=True,parents=True)
 file.write_text(json.dumps(value,indent=1)+'\n',encoding='utf-8')
def export():
 room();waterfront();entrance();studio();sidewalls()
 save(here.parent/'Content'/'Salon'/'world.json',world)
 ob=bake()
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.outliner.orphans_purge(do_recursive=True)
 bpy.ops.wm.save_as_mainfile(filepath=str(here/'Salon.blend'),compress=True)
 bpy.ops.export_scene.gltf(filepath=str(here/'Salon.glb'),export_format='GLB',use_selection=True,export_texcoords=False,export_yup=True)
 ob.data.transform(Matrix.Rotation(-pi/2,4,'Z'));ob.data.update()
 bpy.ops.export_scene.fbx(filepath=str(here/'Salon.fbx'),use_selection=True,axis_forward='Y',axis_up='Z',apply_unit_scale=True,apply_scale_options='FBX_SCALE_NONE',bake_anim=False,mesh_smooth_type='FACE',use_triangles=True)
if __name__=='__main__':export()

