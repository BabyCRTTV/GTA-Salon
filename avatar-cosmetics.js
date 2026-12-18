// Makeup painted in HumanForge's shared MakeHuman UV layout. Coordinates are
// local to the upright facial island in a 2048 atlas, so morphs carry every
// stroke with the actual lips, eyelids and cheeks as the character animates.
import * as THREE from 'three'

const looks = {
 'Clean glow':['#c77e72','#ffa993','#eeccad'],
 'Soft glam':['#b4525d','#e28373','#804447'],
 'Old Hollywood':['#b11326','#e66a68','#8d5a41'],
 'Smoky velvet':['#782437','#ce6772','#3d263c'],
 'No makeup makeup':['#c07c6a','#f8ae8b','#dfad89'],
 'Sun kissed':['#b75a36','#df7341','#b2592a'],
 'Editorial chrome':['#b25588','#e27f99','#98bcca'],
 'Peach monochrome':['#e6674c','#fa8364','#de744b'],
 'Runway gloss':['#dd5878','#d26875','#b57979'],
 'Disco frost':['#c34291','#e88aa8','#779bec'],
 Vamp:['#5d0927','#b74356','#431133'],
 'Rose romance':['#bd3c5d','#d45776','#aa5d73'],
 Bridal:['#c86c68','#eb9889','#cb937d'],
 'Dark grunge':['#4a1a29','#a7594e','#311d28'],
 'Graphic pop':['#e00b71','#f14889','#4c40c2'],
 'Golden bronze':['#a24632','#c15c3f','#c68a28']
}
const finishes={Satin:.5,Dewy:.35,Matte:.78,Radiant:.43,'Soft focus':.64,Sheer:.57,Velvet:.7,'Glass skin':.29}
const blushContour = {'Soft sculpt':'#93412d',Bronzed:'#ab491e','Sharp cheekbones':'#682f26','Cool shadow':'#80424b'}
const noChange=()=>{}

// Shared samples.js supplies vector art for nails and ink. Replay its own
// primitives directly into a canvas. No external images or asynchronous
// decodes, so a quick model change cannot paint the previous client's art.
function imprint(c,kind,id,p){
 const option=kind==='Ink'?menus.Tattoos.Ink[id]:menus.Nails.Design[id]
 const markup=salonSample(kind,option,id,p)
 const root=new DOMParser().parseFromString(markup,'image/svg+xml').documentElement
 const nail=kind==='Design'
 const gradients=new Map()
 for(const line of root.querySelectorAll('linearGradient')){
  const grad=c.createLinearGradient(0,0,parseFloat(line.getAttribute('x2'))*.48,parseFloat(line.getAttribute('y2'))*.48)
  for(const stop of line.children)grad.addColorStop(+stop.getAttribute('offset'),stop.getAttribute('stop-color'))
  gradients.set(line.id,grad)
 }
 const paint=v=>gradients.get(v?.slice(5,-1))||v
 function stroke(node){
  c.save()
  const attr=k=>node.getAttribute(k)
  const t=attr('transform')||''
  for(const [_,op,args] of t.matchAll(/(translate|scale|rotate)\(([^)]+)\)/g)){
   const [a,b=op==='scale'?a:0,d=0]=args.trim().split(/[ ,]+/).map(Number)
   if(op==='translate')c.translate(a,b)
   else if(op==='scale')c.scale(a,b)
   else {c.translate(b,d);c.rotate(a*Math.PI/180);c.translate(-b,-d)}
  }
  if(attr('stroke-dasharray'))c.setLineDash(attr('stroke-dasharray').split(' ').map(Number))
  if(attr('clip-path'))c.clip(new Path2D(root.querySelector('clipPath path').getAttribute('d')))
  if(node.localName==='g'){
   for(const child of node.children)stroke(child)
  } else if(node.localName==='text'){
   c.fillStyle=attr('fill');c.textAlign='center';c.font='italic bold '+attr('font-size')+'px Georgia,serif'
   c.fillText(node.textContent,24,29,39)
  } else {
   const shape=new Path2D(attr('d')||'')
   if(node.localName==='circle')shape.arc(+attr('cx'),+attr('cy'),+attr('r'),0,Math.PI*2)
   if(attr('fill')&&attr('fill')!=='none'){c.fillStyle=paint(attr('fill'));c.fill(shape)}
   if(attr('stroke')&&attr('stroke')!=='none'){
    c.strokeStyle=paint(attr('stroke'));c.lineWidth=+attr('stroke-width')||1;c.stroke(shape)
   }
  }
  c.restore()
 }
 c.save()
 c.lineJoin=c.lineCap='round'
 // Omit the picker backdrop and cosmetic chrome outside the actual nail.
 if(nail){
  const shapeGroup=root.querySelector('g')
  if(shapeGroup)for(const child of shapeGroup.children)stroke(child)
 }else for(const node of Array.from(root.children).slice(2))stroke(node)
 c.restore()
}

// 2K UV centers with two oriented tangent vectors for a nominal 4 cm patch.
// Derived in bind pose with +X on the character's left. The bases all have
// positive determinant, keeping script legible on either side.
const placements=[
 [1449.73,404.24,-10.1,-39.36,32.92,-8.46], // left inner forearm
 [340.82,353.15,3.95,45.09,-44.23,.2],     // right upper arm
 [923.61,384.67,77.08,-1.84,-21.79,66.43], // left clavicle
 [394.42,1709.95,43.95,18.99,-18.87,50.19] // right ankle
]
const plates=[ // thumb, index, middle, ring, pinky. UV center, width, depth and angle.
 [1099.4,1930,13,15,2.43],[1025.5,2011.3,12,15,2.84],
 [911.8,2016.8,11,15,3.55],[848,1953,10,14,4.02],[833,1879,8,11,4.45]
]
function skinArt(c,p){
 if(typeof salonSample!=='function'||typeof menus==='undefined')return
 const selected=(p.Ink||[]).map(item=>menus.Tattoos.Ink.indexOf(item)).filter(i=>i>=0)
 for(let area=0;area<4;area++){
  const [u,v,rx,ry,dx,dy]=placements[area]
  const marks=selected.filter(i=>Math.floor(i/28)===area)
  // When several designs share an area, tile the same patch without overlap.
  const cols=Math.ceil(Math.sqrt(marks.length)),rows=Math.ceil(marks.length/cols)
  marks.forEach((id,i)=>{
   c.setTransform(rx/48,ry/48,dx/48,dy/48,u,v)
   c.globalAlpha=.93
   c.scale(1.13/cols,1.13/cols)
   c.translate((i%cols-cols*.5)*48,(Math.floor(i/cols)-rows*.5)*48)
   imprint(c,'Ink',id,p)
  })
 }
 if(p.Design?.length||p.DesignHex||p.Shape){
  const primary=Math.max(0,menus.Nails.Design.indexOf(p.Design?.[0]))
  const accent=menus.Nails.Design.indexOf(p.Design?.[1])
  const finishes=new Map()
  for(const side of [-1,1])plates.forEach(([x,y,w,h,angle],finger)=>{
   const id=finger===3&&accent>=0?accent:primary
   if(!finishes.has(id)){
    const nail=document.createElement('canvas')
    nail.width=nail.height=96
    const brush=nail.getContext('2d')
    brush.scale(2,2)
    imprint(brush,'Design',id,p)
    finishes.set(id,nail)
   }
   c.setTransform(1,0,0,1,side<0?x:2302.57-x,side<0?y:y+1)
   c.rotate(side<0?angle:-angle)
   c.globalAlpha=.98
   c.scale(w/25,h/42)
   c.drawImage(finishes.get(id),-24,-24,48,48)
  })
 }
 c.globalAlpha=1
}

export function cosmetics(avatar,p,palette){
 const mat=avatar.group.getObjectByName('body')?.material
 const original=mat?.map, roughness=mat?.roughness
 if(!original?.image?.width)return noChange
 const preset=looks[p['Full face']]||[]
 const lip=palette[p.Lips]||preset[0], blush=palette[p.Blush]||preset[1]
 const colors=p.Eyeshadow?.length?p.Eyeshadow.map(key=>palette[key]):preset.slice(2)
 const liner=p.Eyeliner,extra=p['Face extras']||[],contour=p['Contour & highlight']
 const beard=p.Model==='Man'&&p.Beard!=='Clean-shaven'&&p.Beard
 mat.roughness=finishes[p.Foundation]??roughness
 const artwork=p.Design?.length||p.DesignHex||p.Shape||p.Ink?.length
 if(!(artwork||lip||blush||colors.length||liner||extra.length||contour||beard))return ()=>{mat.roughness=roughness}
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=2048
 const c=sheet.getContext('2d')
 c.drawImage(original.image,0,0,2048,2048)
 if(artwork)skinArt(c,p)
 c.setTransform(0,-1,1,0,1590,1058.3)
 let seed=21313
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function spot(x,y,r,s,color,opacity,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(r,s)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,color);g.addColorStop(.44,color+'ac');g.addColorStop(1,color+'00')
  c.globalAlpha=opacity;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 function path(d,col,opacity,weight=0){
  c.save();c.globalAlpha=opacity
  if(weight){c.strokeStyle=col;c.lineWidth=weight;c.lineCap='round';c.stroke(new Path2D(d))}
  else{c.fillStyle=col;c.fill(new Path2D(d))}
  c.restore()
 }
 function dot(x,y,r,col,a){c.save();c.globalAlpha=a;c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.restore()}
 const highlight=({'Rose gold':'#ffc188','Pearl sheen':'#fff5eb','Sunlit nose':'#ffdd97'})[contour]||'#fff3e1'
 if(contour)spot(0,176,8,32,highlight,.32)
 for(const side of [-1,1]){
  c.save();c.scale(side,1)
  if(contour){
   if(blushContour[contour])spot(132,232,78,29,blushContour[contour],.48,-.42)
   spot(105,176,54,13,highlight,.32,-.36)
  }
  if(blush)spot(101,205,72,41,blush,.43,-.31)
  if(colors.length){
   spot(73,118,56,20,colors[0],.72)
   spot(97,123,25,17,colors[1]||colors[0],.72,-.18)
   spot(47,124,13,7,'#fff0ca',.43)
   spot(82,149,38,8,colors[1]||colors[0],.30,-.1)
  }
  if(liner||preset.length){
   const col=({'Chocolate pencil':'#592f21','White graphic':'#fffaf1','Blue wing':'#173bbe','Gold line':'#edb557'})[liner]||'#210f18'
   const bold=['Black cat eye','Double flick','Fox eye'].includes(liner)
   const wing=bold?133:liner?123:109
   const end=liner==='Puppy liner'?143:bold?115:126
   if(liner==='Floating crease')path('M43 121 Q71 94 112 119',col,.94,3.5)
   else path('M39 141 C51 124 74 111 101 128 Q109 132 '+wing+' '+end+' Q109 138 98 135 C78 125 61 122 39 141Z',col,liner?.96:.58)
   if(liner==='Double flick')path('M90 140 Q111 140 129 128',col,.85,3)
   if(liner==='Smudged kohl'){spot(95,131,36,11,col,.67);spot(77,147,31,9,col,.55)}
  }
  c.restore()
 }
 if(lip){
  const border='M-42 273C-32 265 -28 250 -12 249Q-3 252 0 252Q5 252 11 249C27 248 34 266 42 273C32 284 26 301 0 302C-24 300 -35 287 -42 273Z'
  c.save();c.filter='blur(1.8px)';c.globalCompositeOperation='multiply';path(border,lip,.45)
  c.globalCompositeOperation='source-over';path(border,lip,.66);c.restore()
  path('M-39 274Q-29 271 -20 272T0 274Q10 271 20 272L39 274','#4e0c1f',.38,2.5)
  spot(-5,287,23,4,'#ffe4dd',p['Full face']==='Runway gloss'?.6:.27)
  spot(-12,253,8,3,'#ffe4dd',.28)
 }
 for(const key of extra){
  if(/freckles/i.test(key)||key.startsWith('Scattered')){
   const m=key.startsWith('Scattered'),count=m?(/heavy/.test(key)?32:/light/.test(key)?6:16):120
   for(let i=0;i<count;i++){
    const x=(random()-.5)*(key.startsWith('Nose')?93:264),y=(m?159+random()*86:190+(random()+random()-1)*34)
    dot(x,y,m?1.4+random()*1.8:.65+random()*1.35,key.startsWith('Golden')?'#f9b242':'#58311c',m?.72:.17+random()*.34)
   }
  }
  if(key==='Beauty mark right cheek')dot(-89,214,3.8,'#3e2218',.96)
  if(key==='Beauty mark above left lip')dot(42,246,3.2,'#44221d',.98)
  if(key.startsWith('Tiny heart'))path('M81 162C77 155 68 161 81 170C95 160 84 156 81 162','#34101c',.86)
  if(key.startsWith('Star'))path('M-126 117l3 6 7 1 -5 5 1 7 -6 -3 -7 3 1 -7 -5 -5 7 -1Z','#321629',.85)
  if(key.startsWith('Temple')||key.startsWith('Glitter'))for(let i=0;i<14;i++){
   const x=(i%2?-1:1)*(key.startsWith('Glitter')?78+random()*12:122+random()*22)
   const y=key.startsWith('Glitter')?158+random()*34:109+random()*41
   dot(x,y,3,'#a682cc',.81);dot(x-1,y-1,1.6,'#fffbee',1)
  }
 }
 if(beard){
  const stubble=/stubble/.test(beard),short=beard==='Light stubble'
  const cast=new THREE.Color(avatar.getConfig?.().hairColor||'#392119').multiplyScalar(.53)
  const tint='#'+cast.getHexString()
  const mustache=/mustache|Handlebar|Walrus|Chevron|Van Dyke|Circle|Anchor|Balbo|stubble|Full|Short boxed|Garibaldi|Ducktail/.test(beard)
  const jaw=/Chin strap|stubble|Full|Short boxed|Garibaldi|Ducktail|Mutton/.test(beard)
  const soul=/Soul patch|Van Dyke|Goatee|Circle|Balbo|Anchor|stubble|Full|Short boxed|Garibaldi|Ducktail/.test(beard)
  const full=/Full|Garibaldi|Ducktail/.test(beard)
  for(const side of [-1,1]){
   c.save();c.scale(side,1)
   const mask=new Path2D()
   // A feathered boundary keeps individual hairs from ending at a hard clip.
   const tile=document.createElement('canvas')
   tile.width=231;tile.height=395
   const layer=tile.getContext('2d')
   if(mustache){
    const edge=beard==='Pencil mustache'?243:beard==='Chevron mustache'?225:full?217:222
    mask.addPath(new Path2D('M1 247 Q15 245 28 257 Q41 264 52 '+(beard==='Walrus'||full?289:277)+' C51 '+edge+' 19 '+edge+' 3 '+edge+'Z'))
    if(beard==='Handlebar')mask.addPath(new Path2D('M38 264Q77 292 72 255Q63 271 40 252Z'))
   }
   if(jaw){
    const base=beard==='Mutton chops'?82:-3
    const height=beard==='Chin strap'?341:full?299:short?310:316
    mask.addPath(new Path2D('M'+base+' '+(height-base*.4)+' Q151 '+(height-70)+' 185 131 L215 125L208 273Q160 387 '+base+' 383Z'))
   }
   if(soul)mask.addPath(new Path2D(beard==='Soul patch'?'M0 307L18 304Q13 323 0 327Z':'M0 307Q21 308 34 301L53 349Q27 375 0 369Z'))
   if(/Circle|Goatee/.test(beard))mask.addPath(new Path2D('M33 250Q71 290 47 341L25 316Q52 289 33 250Z'))
   layer.globalAlpha=short?.05:stubble?.18:.80;layer.fillStyle=tint;layer.fill(mask)
   layer.lineWidth=short?.85:1.24
   for(let i=0;i<13000;i++){
    const x=random()*218,y=123+random()*261
    layer.strokeStyle=i%13?tint:'#92735c'
    layer.globalAlpha=(.25+.67*random())*(short?.4:stubble?.8:1)
    layer.beginPath();layer.moveTo(x,y)
    const d=(short?1.7:stubble?2.8:8)*(.6+random()*.8)
    layer.lineTo(x+d*(random()*.6+(x<56&&y<266?.47:-.54)),y+d)
    layer.stroke()
   }
   layer.globalAlpha=1;layer.globalCompositeOperation='destination-in'
   layer.filter=short?'blur(6px)':'blur(3px)';layer.fill(mask)
   c.drawImage(tile,0,0)
   c.restore()
  }
 }
 const texture=new THREE.CanvasTexture(sheet)
 texture.flipY=original.flipY;texture.colorSpace=original.colorSpace
 texture.anisotropy=original.anisotropy;texture.wrapS=original.wrapS;texture.wrapT=original.wrapT
 mat.map=texture
 return ()=>{if(mat.map===texture){mat.map=original;mat.roughness=roughness}texture.dispose()}
}
