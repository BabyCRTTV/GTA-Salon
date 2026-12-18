import {BufferAttribute, Color} from 'three'

// Each row is a complete, clothed silhouette for each adult model, then its house
// palette and weave. The portrait ticket retains the full design directions.
const woman={
  city:'toigo_female_suit_2', blazer:'toigo_female_suit', double:'toigo_female_double-breasted_suit',
  office:'female_elegantsuit01', denim:'female_casualsuit01', shorts:'female_casualsuit02',
  day:'dress_knee01', maxi:'dress_maxi01', gown:'gown01',
  lace:'toigo_bodice_dress_with_lace_ruffle_skirt', full:'toigo_camisole_dress_with_full_skirt',
  tiered:'toigo_dress_with_tiered_skirt', halter:'toigo_halter_dress_knee_length',
  midi:'toigo_halter_dress_midi', trumpet:'toigo_halter_dress_with_fluted_skirt',
  keyhole:'toigo_keyhole_neck_dress', shift:'toigo_shift_dress', ruffle:'toigo_strapless_ruffle_top_dress'
}
const man={
  city:'male_casualsuit01', crew:'male_casualsuit02', button:'male_casualsuit03',
  sports:'male_casualsuit04', field:'male_casualsuit05', tee:'male_casualsuit06',
  formal:'male_elegantsuit01', denim:'male_worksuit01', double:'toigo_male_double-breasted_suit',
  business:'toigo_male_suit_3', dinner:'toigo_suit_with_dinner_jacket'
}
const themes={
 'City chic':            ['double','city','0a5556','123839','f6d69a'],
 'Beach wear':           ['halter','tee','12a994','164975','ffca55','wave'],
 'Tennis preppy':        ['shorts','sports','fff6dc','f0efe6','1b7663','varsity'],
 'Ski chalet':           ['double','field','ce4034','223746','fffcf4','slope'],
 'Masquerade vampire':   ['trumpet','dinner','71102d','211222','d9ae66','velvet'],
 'Festive sweater':      ['office','crew','98162b','214a3f','fff0d5','snow'],
 'New Year sparkle':     ['ruffle','dinner','caa267','24182b','fff7d8','lurex'],
 'Disco':                ['midi','button','a52da2','512769','ffcb98','lurex'],
 'Gothic Victorian':     ['maxi','double','22182e','322132','a94564','damask'],
 'Pinstripe mob boss':   ['double','double','282639','282639','e6d8ad','pinstripe'],
 'Opera cape':           ['gown','dinner','672345','230e22','ffd587','velvet'],
 'Space cadet':          ['city','denim','c4def1','374162','fa744a','chrome'],
 'Gallery opening':      ['keyhole','business','005d55','163b41','ffa862','velvet'],
 'Bike club':            ['city','field','211c25','3b485a','db985e','leather'],
 'Skater':               ['shorts','crew','db7046','354d60','201425','check'],
 'Rodeo':                ['office','button','af5233','304b6f','f0d89f','plaid'],
 'Garden picnic':        ['day','button','e44557','ffd9ce','fff8ec','check'],
 'Florist':              ['tiered','denim','527a5d','c29869','fff5ae','flower'],
 'Coffee run':           ['denim','crew','bc8975','412a2b','ffe4c4','knit'],
 'Street racer':         ['city','field','d22535','1c2032','fff6df','racing'],
 'Yacht club':           ['double','tee','193a5d','f5ecd4','fff7de','breton'],
 'Pool party':           ['lace','tee','f06f64','006680','fff1b6','wave'],
 'Black tie':            ['gown','dinner','211b2a','15151d','cdc8b9','satin'],
 'Rainy day':            ['double','field','e9b134','26334a','6d3728','shell'],
 'Autumn walk':          ['office','city','8b3428','644533','eabb67','plaid'],
 'Ballet class':         ['full','tee','e2aaa5','85637c','ffe7d7','satin'],
 'Rock show':            ['shorts','tee','272431','323342','d93548','rock'],
 'Punk':                 ['office','field','85182e','241e28','efbf8a','tartan'],
 'Prom':                 ['gown','business','6983bf','213369','ead8fe','satin'],
 'Office hours':         ['office','business','474661','2d3046','efc793'],
 'Old money':            ['day','city','e3cbaa','344137','a87756','knit'],
 'Denim day':            ['denim','denim','4a739b','2e5071','c89a61','denim'],
 'Lounge':               ['maxi','city','9579a3','493d63','ffddc7','satin'],
 'Coastal linen':        ['maxi','button','f8ead4','bfa17b','5d967d','linen'],
 'Hiking':               ['denim','field','3c5c48','564c3a','f08136','shell'],
 'Vintage diner':        ['full','button','cb233b','371b2a','fff0ca','dots'],
 'Boxing club':          ['shorts','sports','a7222e','1a2134','fff0de','racing'],
 'Festival':             ['tiered','button','e0804c','5a467b','fed486','flower'],
 'Space western':        ['shift','double','727f9d','333243','c6f5ff','chrome'],
 'Noir detective':       ['double','formal','7c7368','332d35','dbc3a2'],
 'Royal court':          ['gown','double','582485','2f1549','ffe38d','damask'],
 'Winter market':        ['double','field','345f63','302a44','f8c776','knit'],
 'Motor mechanic':       ['denim','denim','285372','293955','ff914f','denim'],
 'Yoga studio':          ['denim','tee','a781a4','403149','f2c4d0','slope'],
 'Jazz lounge':          ['midi','double','aa473a','3a2034','ffda8a','lurex'],
 'Safari':               ['day','field','b8a577','6f6847','624e3d','linen'],
 'Varsity':              ['office','crew','882b45','252742','fff2d2','varsity'],
 'Velvet midnight':      ['trumpet','formal','00604a','11362c','ffe091','velvet']
}
const themeOf=p=>{
 const row=Object.hasOwn(themes,p.Theme)?themes[p.Theme]:themes['City chic']
 return row===themes['City chic']&&p.Model==='Man'?['city','city','aa214c','261934','ffd198']:row
}

export function wardrobe(p){
 const row=themeOf(p)
 return p.Model==='Man'?man[row[1]]:woman[row[0]]
}

// Approximate source swatch values for these UV atlases. Normalize in the
// shader, retaining the original textile relief, stitching, folds and embroidery.
const sourceTone={
 [woman.city]:[199,194], [woman.blazer]:[51,48], [woman.double]:[71,71],
 [woman.office]:[67,73], [woman.denim]:[136,126], [woman.shorts]:[136,145],
 [woman.lace]:[235,230], [woman.full]:[174,174], [woman.tiered]:[203,192],
 [woman.halter]:[72,72], [woman.midi]:[88,88], [woman.trumpet]:[65,65],
 [woman.keyhole]:[75,75], [woman.shift]:[43,43], [woman.ruffle]:[123,80],
 [man.city]:[98,108], [man.crew]:[142,122], [man.button]:[78,122],
 [man.sports]:[142,122], [man.field]:[65,122], [man.tee]:[207,122],
 [man.formal]:[42,42], [man.denim]:[203,255], [man.double]:[93,93],
 [man.business]:[62,62], [man.dinner]:[235,47]
}
const weaves=['plain','pinstripe','plaid','tartan','check','slope','racing','breton','dots','lurex','snow','wave','flower','damask','varsity','rock','knit','denim','linen']
const finishes={
 leather:[.36,.08],chrome:[.28,.46],satin:[.36,.07],lurex:[.31,.27],
 velvet:[.66,.04],damask:[.58,.1],shell:[.48,.03],denim:[.86,0],linen:[.88,0]
}

// HumanForge stores complete ensembles as a single skinned mesh. Find the
// disconnected panels before posing, so a jacket keeps its own colour even
// where its hem overlaps the waistband or a sleeve hangs beside a trouser leg.
function labelPanels(geo,id,height,dress){
 if(geo.getAttribute('salonPanel'))return
 const pos=geo.getAttribute('position'), indices=geo.index.array
 const parents=Int32Array.from({length:pos.count},(_,i)=>i)
 function root(n){
   while(parents[n]!==n){parents[n]=parents[parents[n]];n=parents[n]}
   return n
 }
 for(let i=0;i<indices.length;i+=3){
   const a=root(indices[i])
   parents[root(indices[i+1])]=a
   parents[root(indices[i+2])]=a
 }
 const panels=new Map()
 for(let i=0;i<pos.count;i++){
   const node=root(i),y=pos.getY(i)/height
   if(!panels.has(node))panels.set(node,{min:y,max:y,count:0})
   const part=panels.get(node)
   part.min=Math.min(part.min,y)
   part.max=Math.max(part.max,y)
   part.count++
 }
 for(const part of panels.values()){
   const {min,max,count}=part
   part.tag=0
   if(max<.59)part.tag=1
   if(id===man.denim)part.tag=min>.554 && max>.77?1:0
   if(!dress && max-min<.041 && count<520)part.tag=2
   if(dress && max-min<.041)part.tag=2
   // The tailoring proxies keep the shirt, tie, lapels, trim and each button
   // in separate UV islands. Color by panel, never by a noisy texture threshold.
   if(id===woman.double){
     if(count===130 || count===535)part.tag=3
     if(count===272 || count===256)part.tag=4
     if(count===169 || count===147 || count===140)part.tag=5
   }
 }
 const panel=new Float32Array(pos.count)
 for(let i=0;i<pos.count;i++)panel[i]=panels.get(root(i)).tag
 geo.setAttribute('salonPanel',new BufferAttribute(panel,1))
}

// Three reuses a compiled material when only its uniform values change.
// Keep the same per-material uniform wrappers across edits to an existing mesh.
const garmentUniforms=new WeakMap()
const textileShader=`
varying vec3 vSalonPos;
varying float vSalonPanel; varying vec3 salonFacing;
uniform vec3 salonMain,salonSecond,salonAccent,salonPrint;
uniform vec2 salonReference;
uniform float salonHeight, salonHem;
uniform int salonWeave;
uniform bool salonDress,salonFormal,salonWhiteShirt,salonCity;
float piping(float value,float width) {
 float edge=clamp(fwidth(value)*.65,.003,.29);
 return 1.-smoothstep(width-edge,width+edge,abs(fract(value+.5)-.5));
}
float edgeBand(float v,float width) {
 float edge=clamp(fwidth(v)*.65,.0001,.003);
 return 1.-smoothstep(width-edge,width+edge,abs(v));
}
vec3 salonFabric(vec3 cloth){
 vec3 P=vSalonPos/salonHeight;
 float z=P.y;
 float x=P.x+P.z*.26;
 if(vSalonPanel>2.5 && vSalonPanel<3.5)return vec3(.93,.858,.76);
 if(vSalonPanel>3.5 && vSalonPanel<4.5){
   if(salonCity)return vec3(.93,.858,.76);
   return salonAccent*.81;
 }
 if(salonCity && P.z>.012 && z>.605 && z<.78 && (vSalonPanel<.5 || vSalonPanel>4.5)){
   float width=min(.033,(z-.605)*.315)-.016*smoothstep(.706,.775,z);
   float delta=abs(P.x)-width;
   vec3 tailoring=salonMain*mix(1.31,1.0,smoothstep(.014,.017,delta));
   return mix(vec3(.93,.858,.76),tailoring,smoothstep(-.0009,.0009,delta));
 }
 if(vSalonPanel>4.5)return salonMain*1.26;
 float part=salonDress?1.-smoothstep(.529,.531,z):step(.5,vSalonPanel);
 float ref=mix(salonReference.x,salonReference.y,part);
 float brightness=pow(max(.0001,max(cloth.r,max(cloth.g,cloth.b))),.4545);
 float textureDepth=clamp(brightness/ref,.31,1.35);
 vec3 base=mix(salonMain,salonSecond,part);
 float trim=step(1.5,vSalonPanel);
 float panel=salonDress?1.:1.-part;
 vec3 accent=salonAccent;
 float band=salonDress?edgeBand(z-.535,.004):0.;
 float hem=edgeBand(z-salonHem-.008,.003);
 // Rest-space patterns follow the moving skeleton, with anti-aliased edges.
 int mode=salonWeave;
 vec2 grid=vec2(x,z);
 if(salonWhiteShirt&&z>.592&&z<.812&&abs(P.x)<.045 && brightness>.91 && cloth.g>.33)trim=0.;
 if(mode==1){
   trim=max(trim,piping(x*53.,.043)*.55);
 }else if(mode==2||mode==3||mode==4){
   vec2 c=grid*(mode==4?24.:12.);
   float u=piping(c.x,.227),v=piping(c.y,.227);
   vec3 checkTone=mode==4?mix(salonMain,salonSecond,.37):mix(base,vec3(.002),.76);
   if(mode==4&&distance(salonMain,salonSecond)<.05)checkTone=mix(base,accent,.67);
   base=mix(base,checkTone,clamp(.44*(u+v)+.15*u*v,0.,1.)*panel);
   if(mode!=4)trim=max(trim,panel*(.45*piping(c.x+.28,.025)+.45*piping(c.y+.28,.025)));
 }else if(mode==5 || mode==6 || mode==14 || mode==15){
   float stripe=(mode==5?x+z:mode==6?x*.75-z:z)-(mode==14?.61:mode==15?.68:.59);
   float bands=max(edgeBand(stripe,.008),edgeBand(stripe-.018,.0035));
   trim=max(trim,bands*panel);
 }else if(mode==7){
   base=mix(base,salonSecond,.7*piping(z*23.,.19)*panel);
 }else if(mode==8){
   vec2 uv=grid*34.;
   uv.x+=.5*floor(uv.y);
   float dist=length(fract(uv)-.5);
   trim=max(trim,panel*(1.-smoothstep(.108,.195,dist)));
 }else if(mode==9){
   vec2 uv=grid*124.;
   float noise=fract(sin(dot(floor(uv),vec2(15.91,45.13)))*412.85);
   float discs=1.-smoothstep(.15,.42,length(fract(uv)-.5));
   trim=max(trim,panel*step(.68,noise)*discs*.86);
 }else if(mode==10){
   vec2 uv=fract(grid*16.)-.5;
   float n=abs(z-.683);
   float flake=max(edgeBand(uv.x,.034),edgeBand(abs(uv.x)-abs(uv.y)*1.62,.05));
   float border=edgeBand(n-.048,.003)+edgeBand(n-.06,.0018);
   trim=max(trim,clamp(flake*edgeBand(length(uv),.342)*edgeBand(z-.66,.033)+border,0.,1.)*panel);
 }else if(mode==11){
   float wave=(z+.01*sin(x*75.))*18.;
   base=mix(base,salonPrint,piping(wave,.12)*panel*.73);
 }else if(mode==12 || mode==13){
   vec2 uv=grid*(mode==12?17.:14.);
   uv.x+=.5*floor(uv.y);
   uv=fract(uv)-.5;
   float angle=atan(uv.y,uv.x);
   float f=length(uv)-.188-.085*cos(angle*(mode==12?5.:4.));
   trim=max(trim,panel*(mode==12?(1.-smoothstep(-.05,.04,f))*.54:edgeBand(f,.022)*.62));
 }else if(mode>=16){
   float thread=piping((z+.24*x)*146.,.12)*.06;
   base*=1.-thread;
 }
 trim=max(trim,max(hem,band));
 vec3 color=mix(base,accent,clamp(trim,0.,1.));
 if(salonCity)return color*textureDepth;
 if(salonFormal && part<.5 && brightness>min(ref*1.75,.927) && z>.575 && abs(P.x)<.068 && (z>.67 || salonWhiteShirt)){
   color=vec3(.94,.905,.85);
   textureDepth=clamp(brightness,.48,1.08);
 }
 return color*textureDepth;
}
`

export function fabric(avatar,p,palette={}){
 const [,,a,b,c,weave]=themeOf(p)
 const id=wardrobe(p)
 const mesh=avatar.group.getObjectByName('clothes-'+id)
 if(!mesh)return ()=>{}
 const m=mesh.material,g=mesh.geometry
 const dress=/dress|gown/.test(id)
 const formal=/elegant|breasted|toigo_.*suit/.test(id) && id!==man.dinner
 const select=(key,fallback)=>new Color(p[key+'Hex']||palette[p[key]]||'#'+fallback)
 const main=select('Main',a)
 const separate=!!(p.SecondHex||p.Second)
 const second=dress && !separate?main:select('Second',b)
 const trim=select('Accent',c)
 const h=avatar.metrics().height
 g.computeBoundingBox()
 labelPanels(g,id,h,dress)
 const originalColor=m.color.clone(), oldRoughness=m.roughness, oldMetal=m.metalness
 const originalCompile=m.onBeforeCompile, oldKey=m.customProgramCacheKey
 m.color.set(0xffffff)
 ;[m.roughness,m.metalness]=finishes[weave]||[.72,.008]
 const source=sourceTone[id]||[227,227]
 const params={
   salonMain:main,salonSecond:second,salonAccent:trim,salonPrint:select('Second',b),
   salonReference:source.map(v=>v/255),salonHeight:h,salonHem:g.boundingBox.min.y/h,
   salonWeave:Math.max(0,weaves.indexOf(weave)),salonDress:dress,salonFormal:formal,
   salonWhiteShirt:id===woman.city||id===man.business, salonCity:themeOf(p)===themes['City chic']
 }
 const values=garmentUniforms.get(m)||{}
 for(const name in params){
   if(!values[name])values[name]={value:params[name]}
   else values[name].value=params[name]
 }
 garmentUniforms.set(m,values)
 m.onBeforeCompile=function(shader,renderer){
   originalCompile.call(this,shader,renderer)
   Object.assign(shader.uniforms,values)
   shader.vertexShader='attribute float salonPanel; varying float vSalonPanel; varying vec3 salonFacing; varying vec3 vSalonPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n salonFacing=normalize(normalMatrix*vec3(0.,.22,1.)); vSalonPos=position; vSalonPanel=salonPanel;')
   shader.fragmentShader=textileShader+shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 if(salonCity && vSalonPanel>2.5 && vSalonPanel<4.5 && vSalonPos.z>.036){
   normal=normalize(mix(normal,salonFacing,.79));
 }
 `).replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=salonFabric(diffuseColor.rgb);')
 }
 m.customProgramCacheKey=()=> 'salon-weave-1'
 m.needsUpdate=true
 return ()=>{
   m.color.copy(originalColor)
   m.roughness=oldRoughness
   m.metalness=oldMetal
   m.onBeforeCompile=originalCompile
   m.customProgramCacheKey=oldKey
   m.needsUpdate=true
 }
}
