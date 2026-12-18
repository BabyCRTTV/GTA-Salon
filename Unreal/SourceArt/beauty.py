"""Original, metre-scale salon furniture for GTA Salon. Blender 4.3+.
Each entry point links and returns a single mesh with a local floor pivot.
The built-in finishes have no image dependencies.
"""
from math import cos, sin, pi, radians, sqrt
import bpy
from mathutils import Matrix, Vector

# Finish, sRGB hex, roughness, metallic, glow.
_FINISH = {
    'Leather': ('9a1644', .39, .02, 0),
    'Velvet': ('bb2450', .46, 0, 0),
    'Merlot': ('671032', .28, 0, 0),
    'Piping': ('eb6a78', .33, .13, 0),
    'Lacquer': ('321729', .21, .14, 0),
    'Mulberry': ('511c38', .24, .09, 0),
    'Jet': ('1c101d', .18, .28, 0),
    'Rubber': ('1a1418', .6, 0, 0),
    'Brass': ('e8a352', .21, .84, 0),
    'Bronze': ('97512c', .32, .68, 0),
    'Champagne': ('ffe0a2', .22, .78, 0),
    'Chrome': ('c9bdc2', .17, .9, 0),
    'MirrorGlass': ('a5c1c9', .07, .985, 0),
    'Quartz': ('fff0d9', .27, .04, 0),
    'RoseQuartz': ('f5b1af', .32, .04, 0),
    'Cream': ('ffdfba', .21, .07, 0),
    'OpalLight': ('ffe8ba', .19, .01, 3.4),
    'RoseLight': ('ff4873', .26, 0, 2.1),
    'VioletLight': ('b384ff', .24, 0, 1.9),
    'Geranium': ('ff4260', .22, .04, 0),
    'Orchid': ('de428f', .2, .12, 0),
    'Sapphire': ('326082', .18, .26, 0),
    'Spearmint': ('48ada8', .22, .25, 0),
    'Rouge': ('ae0e2c', .17, .1, 0),
    'Apricot': ('ffa365', .21, .05, 0),
    'Powder': ('d78d72', .67, 0, 0),
    'Bristles': ('653324', .71, 0, 0),
}
def _material(key):
    name = 'Beauty_' + key
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    tint, rough, metal, glow = _FINISH[key]
    def linear(x):
        return x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4
    rgba = tuple(linear(i/255) for i in bytes.fromhex(tint)) + (1.,)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.diffuse_color, m.roughness, m.metallic = rgba, rough, metal
    pin = m.node_tree.nodes.get('Principled BSDF').inputs
    pin['Base Color'].default_value = rgba
    pin['Metallic'].default_value = metal
    pin['Roughness'].default_value = rough
    if glow:
        pin['Emission Color'].default_value = rgba
        pin['Emission Strength'].default_value = glow
    return m

def _rot(angle=0, axis='X'):
    return Matrix.Rotation(radians(angle), 3, axis)

def _round(w,d,r,steps):
    """Closed footprint, CCW from the right edge as seen from above."""
    if r < .00001:
        return [(w/2,d/2),(-w/2,d/2),(-w/2,-d/2),(w/2,-d/2)]
    r = min(w/2-.00001,d/2-.00001,r)
    out=[]
    for i,(sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
        for j in range(steps+1):
            t=(i+j/steps)*pi/2
            out.append((sx*(w*.5-r)+cos(t)*r,sy*(d*.5-r)+sin(t)*r))
    return out

class _Build:
    def __init__(self):
        self.v=[]; self.f=[]; self.attr=[]; self.mat=[]
    def make(self,name):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.v,[],self.f)
        for key in self.mat: mesh.materials.append(_material(key))
        for polygon,(slot,smooth) in zip(mesh.polygons,self.attr):
            polygon.material_index=slot
            polygon.use_smooth=smooth
        mesh.validate()
        mesh.update()
        obj=bpy.data.objects.new(name,mesh)
        bpy.context.collection.objects.link(obj)
        return obj
    def rings(self,key,rings,smooth=True,loop=False):
        if key not in self.mat:self.mat.append(key)
        slot=self.mat.index(key)
        o=len(self.v); n=len(rings[0]); h=len(rings)
        for layer in rings:self.v.extend(layer)
        for j in range(h if loop else h-1):
            a=o+j*n; b=o+((j+1)%h)*n
            for i in range(n):
                k=(i+1)%n
                self.f.append((a+i,a+k,b+k,b+i))
                self.attr.append((slot,smooth))
        if not loop:
            self.f.extend([tuple(reversed(range(o,o+n))),tuple(range(o+n*(h-1),o+n*h))])
            self.attr.extend([(slot,False)]*2)
    def slab(self,key,pos,w,d,h,r=.0,bevel=.0,n=3,rot=None):
        b=min(bevel,h*.45,w*.25,d*.25)
        profile=[(0,-h/2),(0,h/2)] if not b else [(b,-h/2),(0,b-h/2),(0,h/2-b),(b,h/2)]
        tr=Vector(pos); M=rot if rot is not None else _rot()
        rings=[]
        for cut,z in profile:
            path=_round(w-2*cut,d-2*cut,max(r-cut,.0002) if r else 0,n)
            rings.append([tr+M@Vector((x,y,z)) for x,y in path])
        self.rings(key,rings,r>0)
    def lathe(self,key,pos,profile,n=20,M=None,scale=1.0):
        tr=Vector(pos); M=M if M is not None else _rot()
        self.rings(key,[[tr+M@Vector((r*cos(i*2*pi/n),r*sin(i*2*pi/n)*scale,z))
                         for i in range(n)] for z,r in profile])
    def rod(self,key,start,end,r,rb=None,n=12):
        a=Vector(start); vec=Vector(end)-a
        M=vec.to_track_quat('Z','Y').to_matrix()
        self.lathe(key,a,[(0,r),(vec.length,r if rb is None else rb)],n,M)
    def disc(self,key,x,y,z,r,h,n=16):
        self.rod(key,(x,y,z),(x,y,z+h),r,n=n)
    def ball(self,key,pos,r,scale=1,n=12):
        self.lathe(key,pos,[(scale*r*sin(t),r*cos(t)) for t in (-1.46,-1,-.52,0,.52,1,1.46)],n)
    def wire(self,key,points,r,n=7,loop=False):
        p=list(map(Vector,points)); rings=[]; prev=None
        for i,a in enumerate(p):
            b=p[(i+1)%len(p)] if loop or i+1<len(p) else a
            c=p[i-1] if loop or i else a
            t=(b-c).normalized()
            if prev is None:
                prev=Vector((0,0,1)) if abs(t.z)<.95 else Vector((0,1,0))
            u=(prev-t*prev.dot(t)).normalized()
            v=t.cross(u); prev=u
            rings.append([a+r*(u*cos(j*2*pi/n)+v*sin(j*2*pi/n)) for j in range(n)])
        self.rings(key,rings,True,loop)
    def cushion(self,pos,w,d,h,r,angle=0):
        """Padded shoulders, soft crown and two contrasting welt cords."""
        M=_rot(angle); tr=Vector(pos)
        def layer(cut,z):
            return [tr+M@Vector((x,y,z*h)) for x,y in _round(w-2*cut,d-2*cut,r-cut,6)]
        b=min(h*.31,r*.64)
        self.rings('Leather',[layer(b,-.5),layer(.21*b,-.43),layer(0,-.26),layer(0,.1),
                              layer(.22*b,.33),layer(.77*b,.44),layer(1.4*b,.49)])
        self.wire('Merlot',layer(.14*b,-.405),.004,loop=True)
        self.wire('Piping',layer(.31*b,.353),.0033,loop=True)

def _fan(b,x,y,z,r,key='Brass',count=11):
    # Decorative brass sunburst escutcheon on a vertical face.
    for i in range(count):
        a=1.23*(2*i/(count-1)-1)
        b.rod(key,(x+sin(a)*r*.22,y,z+cos(a)*r*.22),(x+sin(a)*r,y,z+cos(a)*r),
              .0025,.004,n=6)
    b.wire(key,[(x+sin(a)*r,y,z+cos(a)*r) for a in (1.23*(i/10-1) for i in range(21))],.003)
    b.rod('Champagne',(x,y-.005,z),(x,y+.005,z),r*.22,n=20)

def chair():
    b=_Build()
    # Hydraulic lift with broad weighted pedestal and floating treadle.
    b.lathe('Rubber',(0,.055,0),[(0,.300),(.018,.319),(.03,.319)],40)
    b.lathe('Brass',(0,.055,0),[(.018,.319),(.022,.325),(.034,.325),(.043,.318)],48)
    b.lathe('Jet',(0,.055,0),[(.041,.32),(.054,.315),(.073,.296),(.087,.239),(.092,.112)],48)
    b.disc('Champagne',0,.055,.091,.118,.009,32)
    b.lathe('Lacquer',(0,.055,0),[(.099,.11),(.116,.106),(.151,.086),(.291,.086),(.302,.079)],32)
    b.disc('Brass',0,.055,.267,.088,.021,32)
    b.disc('Chrome',0,.055,.300,.057,.137,28)
    b.disc('Brass',0,.055,.408,.086,.025,24)
    b.wire('Chrome',[(-.077,.055,.17),(-.107,.261,.125),(-.097,.348,.125),
                     (.097,.348,.125),(.107,.261,.125),(.077,.055,.17)],.011)
    b.slab('Rubber',(0,.344,.127),.158,.048,.027,.014,.004)
    # Deep shell, brass trim and padded seat. Channel tops follow the crown.
    b.slab('Jet',(0,.055,.432),.464,.42,.048,.075,.016,6)
    b.slab('Merlot',(0,.055,.465),.681,.534,.056,.113,.016,6)
    b.slab('Brass',(0,.055,.486),.693,.542,.018,.114,.005,6)
    b.cushion((0,.025,.551),.648,.554,.128,.106)
    for i in range(-3,4):
        b.slab('Velvet',(i*.077,.029,.610),.076,.47,.028,.036,.012,5)
    # Tapered 10-degree backrest and separate height-adjustable head cradle.
    M=_rot(80)
    def back(x,y,z):
        return Vector((0,.298,.882))+M@Vector((x,y,z))
    b.cushion(back(0,0,0),.657,.629,.127,.105,80)
    for i in range(-3,4):
        b.slab('Velvet',back(i*.078,.012,.063),.077,.537-.013*abs(i),.039,.038,.016,5,M)
    b.slab('Merlot',back(0,0,-.068),.532,.493,.022,.087,.007,5,M)
    b.wire('Brass',[back(x,y,-.079) for x,y in _round(.492,.447,.076,6)],.0035,loop=True)
    for i in range(13):
        a=(i/6-1)*1.21
        b.rod('Brass',back(.025*sin(a),-.080+.025*cos(a),-.080),back(.202*sin(a),-.080+.202*cos(a),-.080),
              .003,.005,7)
    b.rod('Champagne',back(0,-.08,-.091),back(0,-.08,-.076),.03,n=20)
    for sign in (-1,1):
        b.rod('Chrome',back(sign*.095,.288,0),back(sign*.095,.401,0),.012)
    b.cushion(back(0,.414,.018),.355,.152,.118,.062,80)
    # Sculpted armrests. Outboard rails terminate in stacked pivot caps.
    for sign in (-1,1):
        x=.349*sign
        b.slab('Merlot',(x,.045,.604),.088,.426,.24,.042,.03,5)
        for yy in (-.117,.212):
            b.rod('Brass',(x,yy,.672),(x,yy,.781),.019)
            b.rod('Bronze',(x,yy,.685),(x,yy,.694),.022)
        b.slab('Brass',(x,.034,.764),.143,.513,.026,.068,.007,4)
        b.cushion((x,.034,.811),.155,.530,.081,.075)
        b.slab('Mulberry',(sign*.398,.048,.603),.027,.342,.167,.012,.008,3)
        for yy in (-.064,.16):
            for rr,a,d,mat in [(.045,.409,.416,'Bronze'),(.039,.416,.424,'Brass'),(.023,.424,.428,'Merlot')]:
                b.rod(mat,(sign*a,yy,.61),(sign*d,yy,.61),rr,n=24)
        for zz in (.564,.614,.664):
            b.rod('Brass',(sign*.412,-.077,zz),(sign*.412,.17,zz),.004,n=7)
        # Cantilevered ribbed footboard.
        b.wire('Brass',[(sign*.202,-.064,.456),(sign*.202,-.16,.409),(sign*.202,-.273,.204),
                        (sign*.202,-.304,.184),(sign*.202,-.383,.184)],.018,n=10)
    b.slab('Brass',(0,-.373,.194),.517,.133,.032,.04,.008,4)
    b.slab('Rubber',(0,-.373,.214),.482,.106,.018,.032,.006,4)
    for i in range(-7,8):
        b.slab('Jet',(i*.029,-.373,.224),.013,.079,.004,.005,.001,2)
    return b.make('SM_Beauty_PalmChair')

def _arch(b,mat,r,y,z,base,depth,segments=36):
    # A filled arch extruded from back to front with eased edges.
    f=min(.006,depth*.36)
    def profile(cut,yy):
        w=r-cut
        pts=[(-w,yy,base+cut),(w,yy,base+cut)]
        pts.extend((w*cos(i*pi/segments),yy,z+w*sin(i*pi/segments)) for i in range(segments+1))
        return pts
    b.rings(mat,[profile(f,y),profile(0,y-f),profile(0,y-depth+f),profile(f,y-depth)],False)

def _trim(b,key,r,y,z,base,thickness):
    pts=[(r,y,base)]+[(r*cos(i*pi/44),y,z+r*sin(i*pi/44)) for i in range(45)]+[(-r,y,base)]
    b.wire(key,pts,thickness,n=8)

def _bottle(b,x,y,z,r,h,body,cap='Brass',kind='polish'):
    if kind=='polish':
        b.lathe(body,(x,y,z),[(0,.85*r),(.04*h,r),(.47*h,r),(.54*h,.82*r),(.575*h,.6*r)],12)
        b.disc('Champagne',x,y,z+.55*h,r*.68,h*.055,12)
        b.rod(cap,(x,y,z+.605*h),(x,y,z+h),r*.665,r*.51,12)
        b.slab('Quartz',(x,y-r*.98,z+.27*h),r*.88,.002,h*.155,.0005)
        return
    # Faceted perfume bottle / shallow cream jar.
    n=12
    b.lathe(body,(x,y,z),[(0,r*.86),(.08*h,r),(.65*h,r),(.73*h,r*.89)],n)
    b.disc('Brass',x,y,z+.07*h,r*1.01,.033*h,n)
    if kind=='jar':
        b.disc(cap,x,y,z+.73*h,r,.27*h,n)
        b.disc('Champagne',x,y,z+.81*h,r*1.025,.045*h,n)
    else:
        b.disc('Brass',x,y,z+.73*h,r*.46,h*.108,n)
        b.slab(cap,(x,y,z+.906*h),r*1.44,r*1.10,.18*h,r*.22,.003,2)
        b.slab('Cream',(x,y-r*.96,z+.39*h),r*1.21,.004,h*.293,.001)
        b.slab('Brass',(x,y-r*.96-.003,z+.39*h),r*.66,.002,h*.05)

def _drawers(b,cx,xlen,yfront,h1,h2,n=3):
    pitch=(h2-h1)/n
    for j in range(n):
        cz=h2-pitch*(.5+j)
        b.slab('Mulberry',(cx,yfront,cz),xlen,.045,pitch-.009,.018,.006)
        b.slab('Lacquer',(cx,yfront-.024,cz),xlen-.036,.009,pitch-.042,.003,.002,2)
        for sx in (-1,1):
            x=cx+sx*xlen*.185
            b.rod('Bronze',(x,yfront-.026,cz),(x,yfront-.050,cz),.010,n=10)
        b.rod('Brass',(cx-xlen*.223,yfront-.050,cz),(cx+xlen*.223,yfront-.050,cz),.009,n=10)

def _brushes(b,x,y,z):
    b.lathe('Lacquer',(x,y,z),[(0,.056),(.017,.06),(.136,.061)],16)
    b.disc('Champagne',x,y,z+.129,.063,.012)
    b.disc('Bronze',x,y,z+.01,.061,.006)
    for i in range(7):
        a=i*pi*2/7
        tilt=Vector((.29*cos(a),.29*sin(a),1)).normalized()
        root=Vector((x+.036*cos(a),y+.036*sin(a),z+.14))
        tip=root+tilt*(.085+.017*(i%3))
        b.rod('Merlot' if i%2 else 'Jet',root-tilt*.018,tip,.007,n=8)
        b.rod('Brass',tip-tilt*.041,tip,.008,.012,n=9)
        M=tilt.to_track_quat('Z','Y').to_matrix()
        r=.016+.004*(i%3)
        b.lathe('Bristles',tip,[(0,.012),(.024,r)],10,M)
        b.lathe('Powder',tip,[(.024,r),(.041,.83*r),(.049,.43*r)],10,M)

def _lipstick(b,x,y,z,key):
    b.disc('Jet',x,y,z,.016,.057)
    b.disc('Brass',x,y,z+.053,.017,.021)
    b.disc('Champagne',x,y,z+.073,.013,.027)
    b.rings(key,[[(x+.010*cos(a),y+.010*sin(a),z+.099+h+k*cos(a))
                  for a in (j*pi/6 for j in range(12))] for h,k in [(0,0),(.024,.009)]])

def vanity():
    b=_Build()
    # Twin floating lacquer drawer banks with champagne sabots.
    for side in (-1,1):
        cx=side*.888
        for dx in (-.207,.207):
            for y in (-.167,.202):
                x=cx+dx
                b.rod('Brass',(x,y,0),(x,y,.115),.025,.043)
                b.disc('Bronze',x,y,.014,.027,.009)
        b.slab('Brass',(cx,.018,.129),.554,.514,.037,.055,.006)
        b.slab('Lacquer',(cx,.018,.463),.561,.513,.638,.053,.017)
        _drawers(b,cx,.525,-.229,.155,.78)
        for j in range(9):
            y=-.173+j*.047
            x=cx+side*.278
            b.rod('Mulberry' if j%4 else 'Brass',(x,y,.163),(x,y,.765),.011,n=7)
        for j in (-1,1):
            x=cx+j*.266
            b.rod('Brass',(x,-.216,.146),(x,-.216,.765),.009,n=8)
    b.slab('Lacquer',(0,.030,.737),1.245,.440,.119,.027,.006)
    # Lower ornamental fascia under the stone countertop.
    b.slab('Brass',(0,0,.79),2.410,.573,.035,.070,.009,5)
    b.slab('Mulberry',(0,0,.814),2.425,.589,.028,.074,.004,5)
    b.slab('Quartz',(0,0,.858),2.45,.6,.064,.086,.012,5)
    _fan(b,0,-.212,.708,.064,count=7)
    for sx in (-1,1):
        for z in (.723,.750):
            b.rod('Brass',(sx*.091,-.195,z),(sx*.599,-.195,z),.0035,n=6)
    # Smoked glass, ebonized layered arch, double brass fillet and warm globe sockets.
    top=1.712
    _arch(b,'Lacquer',.938,.299,top,.89,.076)
    _arch(b,'Bronze',.918,.224,top,.89,.023)
    _arch(b,'Mulberry',.886,.202,top,.89,.024)
    _arch(b,'Brass',.750,.179,top,.913,.013)
    _arch(b,'MirrorGlass',.731,.167,top,.933,.012)
    _trim(b,'Champagne',.895,.198,top,.895,.009)
    _trim(b,'Brass',.767,.175,top,.895,.011)
    _trim(b,'RoseLight',.924,.223,top,.895,.004)
    b.slab('Lacquer',(0,.189,.92),1.869,.114,.064,.035,.008,4)
    b.slab('Brass',(0,.189,.948),1.857,.117,.013,.032,.003,4)
    coords=[(s*.826,top-i*.194) for s in (-1,1) for i in range(1,4)]
    coords+=[(.826*cos(i*pi/12),top+.826*sin(i*pi/12)) for i in range(13)]
    for x,z in coords:
        b.rod('Brass',(x,.18,z),(x,.143,z),.053,.042,12)
        b.ball('OpalLight',(x,.117,z),.051,1,12)
    for sign in (-1,1):
        # Stepped side fins and illuminated inlays.
        for j in range(3):
            h=1.04-.13*j
            x=sign*(.972+.061*j)
            b.slab('Lacquer',(x,.231,.89+.5*h),.06,.113,h,.018,.01,2)
            b.slab('Brass',(x,.176,.89+.5*h),.028,.009,h-.034,.003,.002,2)
            b.slab('RoseLight',(x,.170,.89+.5*h),.009,.008,h-.067)
    # Dresser set, handle brushes, perfume and cream jars.
    b.slab('Brass',(.82,-.063,.902),.559,.264,.024,.074,.005,4)
    b.slab('RoseQuartz',(.82,-.063,.916),.535,.240,.010,.066,.003,4)
    _bottle(b,.994,-.022,.921,.064,.247,'Orchid','Champagne','scent')
    _bottle(b,.84,-.016,.921,.068,.198,'Spearmint','Jet','scent')
    _bottle(b,.675,-.042,.921,.067,.139,'RoseQuartz','Brass','jar')
    _bottle(b,.906,-.130,.921,.037,.081,'Cream','Jet','jar')
    _brushes(b,-.999,-.036,.89)
    _bottle(b,-.795,.008,.89,.065,.181,'Geranium','Brass','scent')
    _bottle(b,-.676,-.108,.89,.060,.106,'Merlot','Champagne','jar')
    for i,key in enumerate(('Geranium','Orchid','Rouge')):
        _lipstick(b,-.924+i*.055,-.159,.889,key)
    # Fold-open blush compact and pressed pigment wells.
    b.slab('Brass',(-.367,-.136,.906),.242,.143,.032,.022,.006)
    b.slab('Jet',(-.367,-.136,.923),.23,.131,.009,.019,.003)
    for j,key in enumerate(('Velvet','Powder','Cream','Orchid','Apricot','RoseQuartz','Rouge','Champagne')):
        b.disc(key,-.448+.054*(j%4),-.165+.058*(j//4),.927,.023,.004,10)
    b.slab('Brass',(-.367,-.029,.986),.242,.144,.016,.021,.004,3,_rot(64))
    b.slab('MirrorGlass',(-.367,-.037,.990),.225,.125,.007,.015,.002,3,_rot(64))
    return b.make('SM_Beauty_MarquiseVanity')

def nails():
    b=_Build()
    # Curved pelmet and plinth. One fluted pedestal, one nail artist's supply chest.
    b.slab('Jet',(-.582,.0,.049),.455,.537,.098,.105,.012,5)
    b.slab('Brass',(-.582,.0,.106),.51,.580,.029,.118,.006,5)
    b.slab('Lacquer',(-.582,.0,.408),.533,.597,.590,.121,.014,5)
    _drawers(b,-.582,.407,-.296,.128,.685,4)
    for i in range(12):
        y=-.169+.030*i
        b.rod('Brass' if i%5==0 else 'Mulberry',(-.851,y,.14),(-.851,y,.682),.012,n=8)
    b.lathe('Brass',(.616,0,0),[(.0,.204),(.02,.216),(.04,.214),(.055,.192)],32,scale=1.37)
    b.lathe('Mulberry',(.616,0,0),[(.053,.190),(.067,.172),(.089,.16),(.668,.16),(.71,.192)],32,scale=1.37)
    for i in range(30):
        a=i*pi/15
        x=.616+.159*cos(a)
        y=.218*sin(a)
        b.rod('Brass' if i%5==0 else 'Leather',(x,y,.084),(x,y,.684),.012,n=8)
    for z in (.071,.663):
        b.lathe('Champagne',(.616,0,z),[(0,.174),(.026,.174)],32,scale=1.37)
    b.slab('Merlot',(.077,.199,.545),.88,.055,.325,.018,.007)
    for z in (.425,.454,.636,.665):
        b.rod('Brass',(-.317,.171,z),(.507,.171,z),.004,n=7)
    _fan(b,.069,.166,.481,.129)
    # Cocktail-shaped layered worktop with a soft pink light seam.
    b.slab('Lacquer',(0,0,.715),1.77,.723,.065,.22,.014,6)
    b.slab('RoseLight',(0,0,.748),1.789,.74,.012,.223,.002,5)
    b.slab('Brass',(0,0,.761),1.824,.775,.022,.241,.006,6)
    b.slab('Quartz',(0,0,.793),1.85,.80,.052,.253,.015,7)
    # Two-tier lacquer tester display.
    for j in range(2):
        z=.819+.085*j
        y=.033+.139*j
        b.slab('Lacquer',(-.533,y,.839+.0425*j),.596,.143,.040+.085*j,.024,.007)
        b.slab('Champagne',(-.533,y,z+.040),.602,.145,.011,.022,.003)
        for i in range(7):
            key=('RoseQuartz','Apricot','Geranium','Rouge','Velvet','Orchid','Merlot',
                 'Jet','Sapphire','Spearmint','Chrome','Brass','Cream','Quartz')[j*7+i]
            _bottle(b,-.778+i*.081,y,z+.045,.031,.146,key,'Jet' if j==0 else 'Brass')
    # Rose leather hand rest with a gold bridge beneath.
    b.slab('RoseQuartz',(-.075,-.11,.824),.551,.461,.010,.059,.003,4)
    for x in (-.255,.105):
        b.slab('Brass',(x,-.147,.875),.033,.141,.101,.016,.006)
    b.slab('Brass',(-.075,-.147,.918),.47,.168,.026,.054,.006)
    b.cushion((-.075,-.147,.956),.478,.182,.077,.06)
    # Rounded LED curing arch with open mouth, illuminated inside lip and control strip.
    x=.48; z=.887; y=-.099
    b.slab('Lacquer',(x,y,.836),.413,.365,.034,.069,.008,5)
    b.slab('RoseQuartz',(x,y-.014,.857),.343,.319,.010,.038,.004,4)
    b.slab('Cream',(x,y+.134,z+.028),.39,.085,.13,.032,.009)
    def hood(dx,dy,dz):
        # Arch with vertical legs and curved shoulders inside and out.
        left=[(-.210+dx,-.040+dx)]
        left.extend([(-(.210-dx)*cos(i*pi/30),(.121-dx)*sin(i*pi/30)) for i in range(31)])
        left.extend([(.210-dx,-.040+dx),(.168+dx,-.040+dx)])
        left.extend([((.168+dx)*cos(i*pi/30),(.081+dx)*sin(i*pi/30)) for i in range(31)])
        left.append((-.168-dx,-.040+dx))
        return [(x+u,y+dy,z+v+dz) for u,v in left]
    b.rings('Cream',[hood(.007,-.16,0),hood(0,-.152,0),hood(0,.137,0),hood(.011,.147,0)])
    lip=[(x+.172*cos(i*pi/32),y-.162,z+.084*sin(i*pi/32)) for i in range(33)]
    b.wire('VioletLight',lip,.004)
    b.slab('Jet',(x,y,1.009),.106,.061,.009,.028,.003)
    for i in (-1,0,1):
        b.disc('VioletLight' if not i else 'Brass',x+i*.03,y,1.013,.008,.003,n=10)
    # Side-swivel task lamp, counterbalanced arms and the glowing underside of its shade.
    x=.44; y=.245
    b.lathe('Brass',(x,y,.819),[(0,.095),(.024,.095),(.042,.079),(.052,.033)],24)
    b.disc('Lacquer',x,y,.87,.027,.134,16)
    pivots=[(x,y,1),(.557,y,1.372),(.001,y,1.533)]
    for i in (0,1):
        for shift in (-.017,.017):
            b.rod('Champagne',(pivots[i][0]+shift,y,pivots[i][2]),
                  (pivots[i+1][0]+shift,y,pivots[i+1][2]),.009,n=10)
    for px,py,pz in pivots:
        b.rod('Merlot',(px,py-.026,pz),(px,py+.026,pz),.036,n=18)
        b.rod('Brass',(px,py-.029,pz),(px,py+.029,pz),.023,n=18)
        b.rod('Jet',(px,py-.032,pz),(px,py+.032,pz),.010,n=12)
    b.wire('Brass',[(.001,.237,1.535),(.001,.150,1.535),(.001,.090,1.517),
                    (.001,.018,1.464),(.001,.002,1.420)],.014,n=10)
    b.slab('Mulberry',(0,0,1.392),.468,.141,.073,.069,.027,5)
    b.slab('Brass',(0,0,1.365),.472,.143,.021,.07,.006,5)
    b.slab('OpalLight',(0,0,1.353),.449,.119,.010,.057,.004,5)
    # A fan of emery boards on their own small tray.
    b.slab('Brass',(-.555,-.20,.832),.339,.183,.026,.064,.005,5)
    b.slab('Lacquer',(-.555,-.20,.845),.321,.165,.008,.061,.003,5)
    for i,key in enumerate(('RoseQuartz','Geranium','Champagne')):
        b.slab(key,(-.548,-.20+i*.013,.853+i*.006),.245,.032,.006,.015,.001,4,_rot(-20+i*12,'Z'))
    return b.make('SM_Beauty_CoralManicure')
