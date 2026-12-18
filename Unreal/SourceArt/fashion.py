"""The Pearl promenade. Procedural, texture-free, Z-up showroom furniture."""

from math import cos, sin, pi, radians
import bpy
from mathutils import Vector, Matrix

# sRGB metal and fabric swatches, followed by metalness, roughness and glow.
_FINISHES = {
    "brass": ("E9A447", .84, .24, 0), "gold": ("FFCC71", .77, .19, 0),
    "pale": ("FFE4A7", .68, .18, 0), "bronze": ("733B32", .70, .31, 0),
    "wine": ("5E153A", .14, .32, 0), "plum": ("280E28", .12, .29, 0),
    "black": ("130F22", .14, .23, 0), "jade": ("029688", .08, .31, 0),
    "lagoon": ("05474B", .06, .33, 0), "blush": ("F2AAA5", .04, .40, 0),
    "rose": ("F61B64", .09, .27, 0), "rosefold": ("9B0B43", .15, .34, 0),
    "cobalt": ("3D49B8", .09, .32, 0), "cream": ("FFDEC2", .04, .35, 0),
    "pearl": ("FFF4E5", .24, .21, 0), "melon": ("FF6049", .1, .3, 0),
    "glass": ("174452", .45, .08, 0), "mirror": ("90FAEE", .59, .12, .38),
    "fuchsia": ("FF187D", .05, .27, 3.4), "light": ("FFCA83", .08, .32, 2.8),
    "ruby": ("F70960", .36, .13, .15), "aqua": ("02DEC7", .4, .11, .17),
    "amethyst": ("A529F7", .29, .18, .11), "crystal": ("CBEFFF", .51, .08, .2)
}


def _material(key):
    name = 'FS_' + key
    old = bpy.data.materials.get(name)
    if old:
        return old
    hexval, metal, rough, glow = _FINISHES[key]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    rgba = tuple((int(hexval[i:i + 2], 16) / 255.) ** 2.2 for i in (0, 2, 4)) + (1.,)
    mat.diffuse_color = rgba
    shader.inputs['Base Color'].default_value = rgba
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = rough
    if glow:
        shader.inputs['Emission Color'].default_value = rgba
        shader.inputs['Emission Strength'].default_value = glow
    return mat


class _Form:
    """Build directly in local space. Retain flat jewelry facets and smooth cloth."""
    def __init__(self):
        self.points, self.faces, self.colors, self.smooth = [], [], [], []
        self.frame = Matrix.Identity(4)

    def at(self, x=0, y=0, z=0, yaw=0):
        self.frame = Matrix.Translation((x, y, z)) @ Matrix.Rotation(radians(yaw), 4, 'Z')

    def finish(self, name):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.points, [], self.faces)
        keys = list(dict.fromkeys(self.colors))
        for k in keys:
            mesh.materials.append(_material(k))
        for face, col, smooth in zip(mesh.polygons, self.colors, self.smooth):
            face.material_index = keys.index(col)
            face.use_smooth = smooth
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj

    def _face(self, ids, c, smooth=False):
        self.faces.append(ids)
        self.colors.append(c)
        self.smooth.append(smooth)

    def patch(self, c, pts):
        offset = len(self.points)
        self.points.extend(self.frame @ Vector(v) for v in pts)
        self._face(tuple(range(offset, len(self.points))), c)

    def loft(self, c, loops, smooth=True, caps=True, closed=False):
        n = len(loops[0])
        start = len(self.points)
        for loop in loops:
            self.points.extend(self.frame @ Vector(v) for v in loop)
        end = len(self.points) - n
        if caps and not closed:
            self._face(tuple(reversed(range(start, start + n))), c)
            self._face(tuple(range(end, end + n)), c)
        for a in range(start, end + (n if closed else 0), n):
            b = a + n if a < end else start
            for j in range(n):
                k = (j + 1) % n
                self._face((a + j, a + k, b + k, b + j), c, smooth)

    def shape(self, c, rings, n=12, smooth=True):
        # A level is (height, width radius, depth radius, center X, center Y).
        self.loft(c, [[(x + w * cos(t * 2*pi/n), y + d * sin(t * 2*pi/n), z)
                       for t in range(n)] for z, w, d, x, y in rings], smooth)

    def slab(self, c, x, y, z, w, d, h, r=.01, steps=2):
        r = min(r, w*.48, d*.48)
        rim = []
        for i in range(4):
            sx, sy = (1 if i in (0, 3) else -1), (1 if i < 2 else -1)
            for j in range(steps + 1):
                a = pi * (i + j / steps) / 2
                rim.append((x + sx*(w/2-r) + r*cos(a), y + sy*(d/2-r) + r*sin(a)))
        self.loft(c, [[(u, v, z + k*h/2) for u, v in rim] for k in (-1, 1)], False)

    def wire(self, c, pts, r=.008, sides=6, closed=False, smooth=True):
        path = list(map(Vector, pts))
        loops = []
        u = None
        for i, p in enumerate(path):
            a = path[i-1] if i or closed else p
            b = path[(i+1) % len(path)] if i+1 < len(path) or closed else p
            axis = (b-a).normalized()
            if u is None or abs(u.dot(axis)) > .98:
                u = Vector((0, 1, 0)) if abs(axis.y) < .95 else Vector((1, 0, 0))
            u = (u - axis * u.dot(axis)).normalized()
            v = axis.cross(u)
            radius = r[i] if isinstance(r, (tuple, list)) else r
            loops.append([p + (u*cos(2*pi*j/sides) + v*sin(2*pi*j/sides))*radius
                          for j in range(sides)])
        self.loft(c, loops, smooth, not closed, closed)

    def hoop(self, c, x, y, z, w, h, r=.006, n=20):
        self.wire(c, [(x + w*cos(2*pi*i/n), y, z + h*sin(2*pi*i/n)) for i in range(n)], r, 5, True)

    def bead(self, c, x, y, z, r, jewel=False):
        if jewel:
            self.loft(c, [[(x + a*r*cos(t*pi/4), y+b*r, z+1.17*a*r*sin(t*pi/4))
                           for t in range(8)] for a, b in ((.25, .7), (1., 0.), (.5, -.65))], False)
        else:
            self.shape(c, [(z + b*r, a*r, a*r, x, y) for a, b in
                           ((.43,-.9),(.94,-.37),(.94,.37),(.43,.9))], 7)

    def pendant(self, x, y, z, r, gem):
        self.hoop('gold', x, y, z, r*1.03, r*1.18, .13*r, 12)
        self.bead(gem, x, y - .14*r, z, r, True)


def _bag(a, x, y, z, c, w=.255):
    d = .118
    h = w*.61
    # Pinched gussets, envelope flap, arched handle and box lock.
    a.slab(c, x, y, z+h/2, w, d, h, .023)
    a.slab('gold', x, y, z+.004, w+.003, d+.003, .008, .023)
    edge = [(x + w*t, y-.062, z+h*k) for t,k in
            ((-.44,1),(-.41,.69),(0,.46),(.41,.69),(.44,1))]
    a.patch(c, edge)
    a.wire('gold', edge, .0035, 5)
    a.wire('gold', [(x + w*.25*cos(i*pi/8), y, z+h + .078*sin(i*pi/8)) for i in range(9)], .009)
    a.slab('gold', x, y-.068, z+h*.48, .049, .014, .028, .003, 1)
    a.slab('black', x, y-.076, z+h*.48, .02, .004, .011, .001, 1)


def _pump(a, x, y, z, c, s=1.):
    # Loft perpendicular to the shoe axis. The negative Z winding faces forward.
    sequence = [(-.168,.009,.009,.021),(-.105,.042,.023,.033),(-.05,.046,.018,.030),
                (-.008,.034,.013,.052),(.062,.029,.015,.103),(.088,.032,.027,.119),(.11,.018,.03,.132)]
    a.loft(c, [[(x+w*s*cos(t*pi/5), y+v*s, z+(k-d*sin(t*pi/5))*s) for t in range(10)]
               for v,w,d,k in sequence])
    a.wire('gold', [(x,y+.082*s,z+.004*s),(x,y+.086*s,z+.066*s),(x,y+.079*s,z+.1*s)],
           [.007*s,.006*s,.017*s])
    a.wire('bronze', [(x,y+.083*s,z),(x,y+.083*s,z+.009*s)], .009*s)
    a.wire('black', [(x,y-.17*s,z+.019*s),(x,y-.071*s,z+.006*s),(x,y-.002*s,z+.037*s),
                     (x,y+.068*s,z+.089*s)], .005*s)


def _hanger(a, c, trim, mode):
    # A hook viewed along the rail followed by a satin shoulder triangle.
    a.wire('gold', [(0,0,2.038),(0,0,2.092),(0,-.043,2.13),(0,-.04,2.176),
                    (0,0,2.193),(0,.042,2.173),(0,.042,2.143)], .006)
    a.wire('brass',[(-.186,0,1.978),(-.075,0,2.026),(0,0,2.053),
                    (.075,0,2.026),(.186,0,1.978)],.015)
    hem = [1.22,.85,1.36,1.12,.82,1.29,.97][mode]
    gown = mode in (1,4,6)
    waist = 1.625
    w = .238 if gown else .197
    a.shape(c,[(hem,w,.075,0,0),(hem+.063,w*.975,.074,0,0),
               (waist,.135,.049,0,0),(1.82,.161,.073,0,0),
               (1.938,.18,.058,0,0),(1.995,.068,.032,0,0)], 14)
    a.shape(trim,[(hem+.009,w,.077,0,0),(hem+.021,w*.997,.076,0,0)], 14)
    for s in (-1,1):
        if not gown:
            a.shape(c,[(1.347,.051,.048,.238*s,0),(1.555,.047,.053,.225*s,0),
                       (1.813,.054,.055,.19*s,0),(1.927,.058,.06,.164*s,0),
                       (1.964,.039,.043,.14*s,0)], 9)
            a.shape(trim,[(1.36,.053,.05,.238*s,0),(1.377,.052,.051,.237*s,0)], 9)
        if gown:
            a.wire(trim,[(.082*s,-.041,1.985),(0,-.079,1.819)],.009)
            if s==1:
                a.shape(trim,[(1.602,.143,.055,0,0),(1.647,.143,.056,0,0)],14)
        else:
            a.wire(trim,[(.09*s,-.041,1.98),(.117*s,-.062,1.897),
                         (.077*s,-.064,1.902),(.096*s,-.071,1.857),(0,-.07,1.675)],.011,5)
            a.wire(trim,[(.063*s,-.065,1.54),(.131*s,-.042,1.567)],.009,5)
    if not gown:
        a.wire(trim,[(0,-.06,1.675),(0,-.082,hem+.025)],.004)
        for i in range(3):
            a.bead('gold',.014,-.069,1.659-i*.07,.011)


def _mannequin(a):
    x = 1.119
    a.at(x,0,0)
    for z,d,h,c in ((.019,.414,.038,'gold'),(.082,.396,.088,'plum'),(.132,.404,.018,'fuchsia'),(.148,.399,.021,'brass')):
        a.shape(c,[(z-h/2,.49,d,0,0),(z+h/2,.49,d,0,0)],32)
    # Lit runway arch and a double halo behind the head.
    a.slab("plum",0,.352,.074,1.080,.159,.148,.046)
    a.slab("brass",0,.352,.15,1.082,.16,.021,.046)
    a.wire("brass",[(-.502,.347,.42),(.502,.347,.42)],.008)
    a.wire("brass",[(0,.35,2.20),(0,.35,2.57)],.008)
    for radius,thick,c in ((.495,.022,'brass'),(.459,.009,'light'),(.421,.006,'gold')):
        thetas=[pi*i/24 for i in range(25)]
        a.wire(c,[(radius,.343,.16)]+[(radius*cos(t),.343,2.08+radius*sin(t)) for t in thetas]
               +[(-radius,.343,.16)],thick,8)
    for r in (.304,.337):
        a.hoop('gold',0,.35,1.911,r,r,.006,32)
    for i in range(-4,5):
        a.wire('brass',[(i*.088,.374,.16),(i*.088,.374,1.49-abs(i)*.027)],.008)
    a.at(x,-.058,.158,-9)
    # Gold-leaf mannequin. The height from plinth to crown is 1.84 m.
    for s in (-1,1):
        x0=.104*s
        y0=.065*s
        _pump(a,x0,y0,0,'wine',.89)
        a.shape('cream',[(.106,.024,.038,x0,y0+.044),(.184,.029,.035,x0,y0+.031),
                          (.352,.048,.047,.087*s,y0+.031),(.416,.053,.051,.08*s,y0+.026),
                          (.54,.043,.045,.069*s,y0-.008),(.63,.06,.057,.073*s,y0),
                          (.857,.077,.079,.079*s,.01)],12)
    a.shape('cream',[(1.183,.125,.092,0,0),(1.32,.153,.114,0,-.02),
                      (1.393,.181,.087,0,0),(1.472,.169,.079,0,.001),
                      (1.501,.083,.064,0,0),(1.522,.046,.049,0,0),
                      (1.621,.045,.047,0,-.006)],20)
    # Featureless ceramic face with a defined jaw and rounded crown.
    a.shape('pearl',[(1.60,.021,.037,0,-.059),(1.634,.055,.075,0,-.034),
                     (1.686,.075,.092,0,-.021),(1.752,.080,.097,0,-.016),
                     (1.799,.071,.080,0,-.011),(1.832,.044,.05,0,-.011),
                     (1.841,.015,.019,0,-.011)],20)
    for s in (-1,1):
        a.hoop('gold',.082*s,-.035,1.639,.025,.053,.005,15)
        a.bead('ruby',.08*s,-.031,1.684,.011,True)
    # Bias-cut cocktail dress with a high-low asymmetric skirt.
    def drape(z,w,d,v,angle,pleat):
        return [((w+pleat*cos(12*t))*cos(t),v+(d+pleat*cos(12*t))*sin(t),z+angle*cos(t))
                for t in (2*pi*i/48 for i in range(48))]
    levels=[(.695,.241,.202,0,-.112,.014),(.809,.207,.181,0,-.078,.009),
            (.981,.173,.132,0,-.006,.003),(1.123,.119,.097,0,.003,0),
            (1.229,.141,.114,-.004,.019,0),(1.32,.158,.123,-.026,.026,0),
            (1.373,.166,.115,-.014,.031,0)]
    a.loft('rose',[drape(*level) for level in levels])
    for z,w,d,v,angle,pleat in (levels[0],levels[-1]):
        a.wire('gold',drape(z,w,d,v,angle,pleat),.005,5,True)
    a.shape('rosefold',[(1.085,.133,.108,0,-.001),(1.114,.125,.103,0,0),
                        (1.15,.135,.108,0,-.002)],20)
    a.slab('brass',0,-.112,1.118,.095,.018,.055,.003)
    a.pendant(0,-.125,1.118,.021,'ruby')
    for j in range(3):
        a.wire('gold',[(.051+j*.016,-.137,1.365),(.105+j*.013,-.085,1.451),
                       (.123+j*.013,0,1.482),(.115+j*.012,.074,1.388)],.008)
    a.wire('gold',[(-.056,0,1.533),(-.055,-.046,1.498),(0,-.092,1.444),
                   (.055,-.046,1.498),(.056,0,1.533)],.005)
    a.pendant(0,-.095,1.433,.015,'ruby')
    # Left hand rests at the hip. Her right hand holds the bag handle.
    for s in (-1,1):
        elbow=(-.343,.022,1.207) if s<0 else (.222,.01,1.15)
        wrist=(-.164,-.105,1.094) if s<0 else (.253,-.079,.919)
        shoulder=(.154*s,.003,1.419)
        a.wire('cream',[(.137*s,0,1.453),shoulder,((shoulder[0]+elbow[0])*.5,.012,
                 (shoulder[2]+elbow[2])*.5),elbow],[.035,.061,.051,.036],12)
        a.wire('wine',[elbow,tuple(elbow[k]*.68+wrist[k]*.32 for k in range(3)),wrist],
               [.038,.04,.024],12)
        a.bead('wine',*elbow,.04)
        a.bead('gold',*wrist,.028)
        if s<0:
            a.wire('wine',[wrist,(-.127,-.127,1.07),(-.098,-.122,1.052)],[.022,.031,.023],9)
            for j in range(4):
                a.wire('wine',[(-.119,-.128,1.078-j*.012),(-.067,-.127,1.068-j*.014)],
                       [.007,.005],6)
            a.wire('wine',[(-.141,-.127,1.08),(-.109,-.133,1.11)],.008)
        else:
            a.wire('wine',[wrist,(.251,-.09,.879),(.248,-.091,.844)],[.02,.029,.022],9)
            for j in range(4):
                a.wire('wine',[(.23+j*.012,-.106,.867),(.231+j*.012,-.104,.831),
                               (.232+j*.012,-.09,.821)],.006)
            a.wire('wine',[(.242,-.089,.874),(.227,-.081,.847)],.009)
    _bag(a,.245,-.095,.642,'black',.215)


def boutique():
    a = _Form()
    # Upholstered tiered plinth. Open storage faces the player.
    x = -.556
    for z,d,w,h,c in ((.036,.87,2.245,.072,'plum'),(.073,.883,2.26,.014,'gold'),
                      (.087,.875,2.23,.014,'wine'),(.321,.577,2.21,.032,'plum'),
                      (.344,.589,2.22,.017,'gold'),(.628,.471,2.21,.026,'plum'),
                      (.65,.481,2.22,.018,'brass')):
        a.slab(c,x,0,z,w,d,h,.051,3)
    for post in (-1.63,.515):
        a.wire('brass',[(post,0,.072),(post,0,2.33)],.029,12)
        for h in (.66,2.142,2.30):
            a.wire('gold',[(post,0,h-.024),(post,0,h+.026)],.039,10)
        a.bead('brass',post,0,2.367,.048)
        for i in (-1,1):
            a.wire('gold',[(post,i*.217,.088),(post,i*.217,.651)],.012,8)
    a.wire('gold',[(-1.63,0,2.147),(.515,0,2.147)],.021,12)
    a.wire('brass',[(-1.63,0,2.322),(.515,0,2.322)],.026,12)
    a.wire('fuchsia',[(-1.63,-.024,2.322),(.515,-.024,2.322)],.007)
    for j,(c,trim) in enumerate(zip(['rose','jade','cream','cobalt','wine','melon','black'],
                                      ['gold','pale','black','brass','pale','cream','gold'])):
        a.at(-1.408+.281*j,0,0,-60)
        _hanger(a,c,trim,j)
    a.at()
    for i,c in enumerate(('jade','rose','plum','cream','melon','cobalt')):
        _bag(a,-1.43+i*.345,-.132,.354,c)
    for i,c in enumerate(('black','melon','rose','jade','cream','wine')):
        for k in (-1,1):
            a.at(-1.423+i*.344+.062*k,-.213,0,-14)
            _pump(a,0,0,.092,c,.955)
    _mannequin(a)
    return a.finish('Palm_Boutique')


def _velvet(a, x, y, z, s, shade, gem, style):
    # Tiered padded jewelry busts, pearl and chain variations.
    def pos(u,v,h):
        return (x+u*s, y+v*s, z+h*s)
    def bead(c,u,v,h,r,j=False):
        a.bead(c,*pos(u,v,h),r*s,j)
    for c,h,w,d in (('gold',.014,.36,.235),('plum',.032,.336,.218)):
        a.slab(c,*pos(0,0,h),w*s,d*s,.021*s,.028*s)
    levels=[(.04,.114,.063,-.012),(.115,.133,.081,-.049),(.19,.177,.097,-.035),
            (.273,.222,.108,-.021),(.343,.232,.105,-.006),(.369,.184,.10,.006),
            (.406,.114,.088,.009),(.448,.081,.073,.012),(.527,.072,.065,.013)]
    a.shape(shade,[(z+h*s,w*s,d*s,x,y+v*s) for h,w,d,v in levels],24)
    a.shape('gold',[(z+.524*s,.074*s,.066*s,x,y+.013*s),(z+.531*s,.074*s,.066*s,x,y+.013*s)],20)
    for side in (-1,1):
        chain=[(.079,-.011,.485),(.091,-.039,.433),(.108,-.061,.389),(.115,-.102,.342),
               (.094,-.13,.273),(.052,-.144,.224),(0,-.15,.206)]
        a.wire('gold',[pos(u*side,v,h) for u,v,h in chain],s*.0055)
        for j in range(2,len(chain)-1):
            u,v,h=chain[j]
            uu,vv,hh=chain[j+1]
            for k in range(3):
                part=k/3
                parts=(side*(u+(uu-u)*part),v+(vv-v)*part,h+(hh-h)*part)
                if style==1:
                    bead('pearl',*parts,.011)
                elif k==1:
                    bead('gold',*parts,.012)
                    bead(gem,parts[0],parts[1]-.008,parts[2],.009,True)
        if style==0:
            a.wire('pale',[pos(.12*side,-.014,.405),pos(.148*side,-.083,.336),
                           pos(.082*side,-.128,.311),pos(0,-.144,.29)],s*.004)
            a.pendant(*pos(.064*side,-.142,.166),.014*s,gem)
    a.pendant(*pos(0,-.152,.149),.044*s,gem)
    bead('pale',0,-.151,.207,.009)
    if style==0:
        a.pendant(*pos(0,-.144,.266),.019*s,'crystal')
        bead('pearl',0,-.147,.086,.012)


def _rings(a,x,y,z,gem):
    a.slab('brass',x,y,z+.01,.208,.162,.02,.016)
    a.slab('wine',x,y,z+.026,.193,.153,.022,.014)
    a.slab('wine',x,y+.074,z+.068,.2,.026,.13,.011)
    a.slab('cream',x,y+.06,z+.073,.177,.008,.098,.003)
    for d in (-.044,.044):
        a.hoop('gold',x+d,y-.01,z+.06,.026,.029,.006,14)
        a.pendant(x+d,y-.015,z+.094,.016,gem)


def displaycase():
    a = _Form()
    # Smoked mirror top, opaque by design for consistent mobile and PC reflections.
    for c,h,w,d,t in (('brass',.019,1.85,.64,.038),('plum',.074,1.81,.62,.072),
                      ('gold',.11,1.843,.652,.015),('wine',.45,1.877,.68,.667),
                      ('gold',.787,1.984,.703,.026),('plum',.828,2,.72,.064),
                      ('light',.865,1.986,.715,.012),('brass',.884,1.991,.718,.031),
                      ('glass',.915,1.958,.695,.031),('mirror',.931,1.966,.698,.008)):
        a.slab(c,0,0,h,w,d,t,.087,5)
    a.slab('glass',0,0,.938,1.938,.675,.015,.078,5)
    # Fan marquetry on recessed plum lacquer panels with gold outlines.
    for side in (-1,1):
        x=side*.45
        a.slab('plum',x,-.338,.444,.788,.022,.58,.008)
        for i in range(11):
            u=(i-5)*.069
            a.wire('brass',[(x+u*.12,-.36,.214),(x+u,-.36,.696-abs(u)*.47)],.005,5)
        for radius in (.105,.142,.174):
            a.wire('gold',[(x+radius*cos(j*pi/18),-.361,.194+radius*sin(j*pi/18))
                           for j in range(19)],.006,6)
        a.wire('gold',[(x-.359,-.354,.19),(x-.359,-.354,.699),(x+.359,-.354,.699),
                       (x+.359,-.354,.19)],.007,6,True)
        a.wire('fuchsia',[(side*.875,-.336,.154),(side*.875,-.336,.729)],.008)
        a.wire('gold',[(side*.899,-.315,.133),(side*.899,-.315,.749)],.012)
    a.slab('gold',0,-.343,.448,.037,.03,.644,.009)
    a.slab('gold',0,-.348,.821,1.86,.014,.012,.005)
    _velvet(a,0,.112,.948,1,'black','ruby',0)
    _velvet(a,-.489,.118,.948,.773,'wine','aqua',1)
    _velvet(a,.489,.118,.948,.773,'cream','amethyst',2)
    for side in (-1,1):
        # T-bar earring stand at the outer ends.
        x=side*.81
        a.slab('plum',x,.08,.959,.177,.139,.022,.038)
        a.wire('gold',[(x,.08,.962),(x,.08,1.27)],.008)
        a.wire('gold',[(x-.082,.08,1.27),(x+.082,.08,1.27)],.006)
        for d in (-.053,.053):
            a.hoop('gold',x+d,.069,1.208,.031,.056,.004,16)
            a.pendant(x+d,.067,1.139,.02,'aqua' if side<0 else 'ruby')
            a.bead('pearl',x+d,.076,1.265,.01)
    for x,g in zip((-.731,-.366,0,.366,.731),('crystal','amethyst','ruby','aqua','crystal')):
        _rings(a,x,-.177,.947,g)
    a.points = [(x, y*.976, z) for x, y, z in a.points]
    return a.finish('Pearl_Display')
