const art={}
const ready=Promise.all(['mirror','poster','sunset','scenes','her','him'].map(k=>{
 let im=art[k]=new Image();im.src=k+'.webp?v=1';return im.decode()
}))
const rgb=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16))
const canvas=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
function type(c,man){
 if(c==='Long waves'&&!man||c==='Side part'&&man||!c)return -1
 return [/bob|fade|taper/i,/blunt|crop|crew|caesar|ivy/i,/pony|quiff|pomp|brushed|hawk|spiky/i,/curly|afro|coil|curls/i,/bun|knot|twist|chignon/i,/pixie|buzz|shaved|short|undercut|tight/i,/braid|cornrow|locs|fishtail/i,/long|flow|silk|waves|straight/i,/lob|shag|curtain|mullet|layer|wolf|butterfly/i].findIndex((r,i)=>r.test(c)&&(i||!c.includes('Blunt')))
}
// The local renderer keeps each original base and draws details in face-relative units.
// Anchors are nose X, eye level, half eye spacing, hair tip Y and mouth offset.
const salonFemaleAnchors=[
 [416,250,60,470,1.98],[405,257,60,475,1.92],[408,263,60,525,1.89],
 [426,281,59,475,1.96],[424,296,59,416,1.94],[417,285,60,235,1.91],
 [419,232,59,780,1.93],[401,237,59,780,2.0],[410,244,59,663,1.94]
]
const salonMaleAnchors=[
 [411,272,61,169,2],[407,272,60,212,2],[410,271,61,194,2],
 [412,273,61,330,2],[408,272,61,188,2],[411,272,61,155,2],
 [412,252,61,790,1.98],[411,252,60,691,1.98],[414,251,61,323,1.98]
]
const salonClamp=v=>Math.max(0,Math.min(1,v))
function salonRamp(v){v=salonClamp(v);return v*v*(3-2*v)}
function salonDye(color){
 if(!color)return 0
 return ['highlights','ends','money','balayage','ombré','split','peekaboo','ribbon','roots'].findIndex(n=>color.includes(n))+1
}
// Follow curved strands and scale color transitions to the hair's visible length.
function salonBlend(kind,x,y){
 const t=Math.abs(x-.46*Math.sin(12*y+x*.36)+.11*Math.sin(30*y))/(.45+1.62*Math.min(.4,y))
 switch(kind){
  case 1:return salonRamp((Math.sin(t*7+3*y)-.38)*2.1)*.92
  case 2:return salonRamp((y-.54)*4)
  case 3:return salonRamp((t-.94)*4)*salonRamp((2.51-t)*4)
  case 4:return salonRamp((y-.12)*1.38+Math.sin(7*t)*.22)
  case 5:return salonRamp((y-.17)*1.37)
  case 6:return salonRamp(5*(x+.22*Math.sin(y*9))+.42)
  case 7:return salonRamp((t-1.86)*3)*salonRamp(2.4*y-.4)
  case 8:return salonRamp(1.2*Math.sin(t*3+3*y))
  case 9:return 1-salonRamp((y-.07)*3.9)
  default:return 0
 }
}
const salonCosmetics=[
 ['Coral','Peach','Champagne'],['Rose','Blush','Cocoa'],['Scarlet','Rose','Honey'],
 ['Wine','Rose','Graphite'],['Cocoa','Peach','Sand'],['Coral','Copper','Gold'],
 ['Rose','Lilac','Silver'],['Coral','Peach','Peach'],['Fuchsia','Blush','Pearl'],
 ['Rose','Lilac','Sky'],['Wine','Wine','Indigo'],['Rose','Rose','Rose'],
 ['Rose','Blush','Champagne'],['Espresso','Wine','Graphite'],['Scarlet','Coral','Blue'],['Cocoa','Copper','Gold']
]
function portrait(p,final,thumb){
 const man=p.Model==='Man',idx=type(p.Cut,man),atlas=idx>=0
 const side=thumb||(atlas||final?800:art.mirror.naturalHeight), ratio=side/800
 let c=canvas(side),ctx=c.getContext('2d'),im=atlas?art[man?'him':'her']:art[final?'poster':'mirror']
 if(atlas){let n=im.width/3;ctx.drawImage(im,n*(idx%3)+5,n*Math.floor(idx/3)+5,n-10,n-10,0,0,side,side)}
 else ctx.drawImage(im,man?im.height:0,0,im.height,im.height,0,0,side,side)
 let data=ctx.getImageData(0,0,side,side),d=data.data
 const [hc,tc]=(p.ColorHex?[p.ColorHex]:dye[p.Color]||dye['Dark brown']).map(rgb)
 const kind=tc?salonDye(p.Color):0,skin=rgb(p['Skin tone']||tones[3])
 const main=rgb(shade(p,'Main')||['#9d2545','#163448','#246963','#b24c32','#6d335e','#494453'][Object.keys(outfits).indexOf(p.Theme)%6]||'#663843')
 const second=rgb(shade(p,'Second')||'#fff6ee'),trim=shade(p,'Accent')&&rgb(shade(p,'Accent'))
 const [cx,ey,unit,end,mouth]=atlas?(man?salonMaleAnchors:salonFemaleAnchors)[idx]:(man?(final?[386,187,43,151,1.98]:[434,194,45,152,2.06]):final?[416,204,44,666,1.94]:[376,213,44,700,2.04])
 const beard=man&&p.Beard&&p.Beard!=='Clean-shaven'?p.Beard:''
 const full=salonCosmetics[menus.Makeup['Full face'].indexOf(p['Full face'])]||[]
 const lip=palette[p.Lips||full[0]]?rgb(palette[p.Lips||full[0]]):null
 const patterned=/stripe|gingham|plaid|Festive/i.test(p.Theme),check=!/stripe/i.test(p.Theme)
 const highlight=/Dewy|Radiant|Glass/.test(p.Foundation)?1.4:/Matte|Velvet/.test(p.Foundation)?.52:1
 // Map channel values around a diffuse cheek tone. Dark shades retain warm reflected light.
 const reference=[231,152,101], lift=salonClamp((200-skin[0])/130),shadeRGB=skin.map((v,k)=>v+[42,25,18][k]*lift)
 const transfer=reference.map((v,k)=>Float32Array.from({length:256},(_,i)=>{
  const mid=shadeRGB[k]-(skin[0]>240?[0,7,18][k]:0),t=i/v
  return t<=1?mid*t:mid+(255-mid)*(i-v)/(255-v)*(1-lift*[.77,.56,.53][k])
 }))
 const facialHue=skin[0]>240?.18:.025
 for(let j=0;j<d.length;j+=4){
  if(!d[j+3])continue
  let r=d[j],g=d[j+1],b=d[j+2],x=(j/4%side)/ratio,y=Math.floor(j/(4*side))/ratio,color,v,glow=0
  if(b>r*1.035&&b>g*1.03){
   const mix=kind?salonBlend(kind,(x-cx)/unit,y/end):0
   v=.18+b/183;glow=Math.max(0,b-109)*.4
   for(let k=0;k<3;k++){
    let base=hc[k]*(1-mix)+(tc?.[k]||0)*mix
    d[j+k]=base*v+glow*(1-base/400)
   }
   continue
  }else if(g>r*1.045&&g>b*1.035){
   color=trim&&g>155?trim:main;v=.15+g/138;glow=Math.max(0,g-125)*.9
   if(patterned&&((x+Math.floor(y*.1))%34<3||(check&&y%44<3)))color=second
  }else if(y>ey+unit*4&&r>65&&Math.max(r,g,b)-Math.min(r,g,b)<35){color=second;v=r/246}
  else if(r>g*1.08&&r>b*1.07&&r>25){
   const ax=Math.abs(x-cx)/unit,ay=(y-ey)/unit
   if(((ax-1)*2.1)**2+(ay*7.5)**2<1&&g>r*.57&&r>80)continue
   const inLips=ax<1.01&&Math.abs(ay-mouth+.1*ax)<(man?.22:.32)*(1-ax*ax*.82)
   if(lip&&inLips){
    const weight=salonClamp((r-g)*.022)*(!p.Lips&&full[0]?(p['Full face']==='No makeup makeup'?.28:.7):.93)
    const sheen=Math.max(0,g-88)*1.32
    for(let k=0;k<3;k++)d[j+k]=transfer[k][d[j+k]]*(1-weight)+(lip[k]*r/187+sheen)*weight
    continue
   }
   // Preserve the luminance gradient at cheekbones and the nose without clipping red highlights.
   const spec=salonClamp((g-158)/87)*highlight, rim=salonClamp((r-217)/40)*salonClamp((g-95)/54)
   const sheen=spec*(8+37*lift)+rim*(4+24*lift)
   const colorCast=(g*.6+b*.4-r*.56)*facialHue
   d[j]=transfer[0][r]+sheen
   d[j+1]=transfer[1][g]+sheen*.8+colorCast
   d[j+2]=transfer[2][b]+sheen*.7+colorCast
   continue
  }else continue
  for(let k=0;k<3;k++)d[j+k]=color[k]*v+glow
 }
 if(beard){
 let moustache=/mustache|Van Dyke|Balbo|Goatee|Anchor|beard|stubble|Garibaldi|Ducktail/i.test(beard),chin=!/mustache$/i.test(beard),jaw=!/Goatee|Van Dyke|Circle|Soul|Anchor|Balbo/i.test(beard)
 for(let i=0;i<d.length;i+=4){
 let x=Math.abs(((i/4%side)/ratio-cx)/unit),y=(Math.floor(i/(4*side))/ratio-ey)/unit
 if(y<.55||y>3.67||x>2.2||!d[i+3]||d[i]<=d[i+2])continue
 let edge=3.53-.33*x*x,inside=(jaw&&chin&&y<edge&&y>2.88-.43*x*x)||(chin&&x<.72&&y>2.41&&y<edge)||(moustache&&x<.99&&y>1.48+.16*x&&y<1.78+.18*x)
 if(!inside)continue
 let amount=(beard==='Light stubble'?.24:/stubble/.test(beard)?.46:.83)*(.66+.34*Math.sin(i*37))
 for(let k=0;k<3;k++)d[i+k]=d[i+k]*(1-amount)+hc[k]*amount*.64
 }
 }
 // Sample around anatomical landmarks so the original paint texture stays continuous.
 const bi=brows.indexOf(p.Brows),mood=p.Mood||'Soft smile',fx=menus.Expression.Mood.indexOf(mood)
 const profile=[
 // Smile curvature, width, eyebrow lift, gaze, opening, asymmetric smirk
 [0,0,0,0,0,0],[.015,.025,.10,.18,-.07,.17],[-.16,-.04,-.045,0,-.085,0],[.23,.145,.075,0,-.26,.035],
 [.14,.05,.05,0,0,.07],[-.075,0,.21,0,0,.085],[-.08,-.01,-.025,-.08,-.12,.05],[-.2,-.205,0,0,.06,0],
 [-.145,-.12,.21,0,.18,0],[-.03,-.025,.145,-.12,.08,.065],[.07,-.07,.04,.11,-.14,.015],[.17,.12,.03,0,-.07,.045],
 [.015,-.065,0,0,-.21,0],[-.09,-.04,.025,-.14,-.15,0],[.02,-.05,.06,.12,-.22,.04],[0,0,0,0,0,0],
 [-.21,.01,-.135,0,-.11,0],[-.14,-.01,-.115,0,-.075,0],[.125,.09,.11,-.075,-.045,-.07],[-.16,-.055,.06,.145,-.08,0],
 [.21,.15,.045,0,-.14,0],[-.175,-.015,0,0,0,0],[.14,.035,.1,-.13,.02,.11],[-.17,-.255,.08,0,-.125,0],
 [-.12,0,.02,-.155,-.05,0],[.085,.045,.065,-.16,-.055,.095],[-.16,.035,.13,.14,-.19,.125],[.08,-.04,.12,.0,.08,0],
 [.035,-.095,.055,-.135,-.15,.035],[.195,.125,.09,0,-.13,.015]
 ][Math.max(0,fx)]
 const [arc,width,liftBrow,gaze,open,smirk]=profile
 const closeEye=sign=>fx===15||(fx===4&&sign===-1)
 if(fx>0||bi>=0){
  const u=unit*ratio,ox=cx*ratio,oy=ey*ratio
  const src=d.slice()
  for(let py=Math.floor(oy-1.28*u);py<oy+(mouth+.79)*u;py++){
   for(let px=Math.floor(ox-2*u);px<ox+2*u;px++){
    const x=(px-ox)/u,y=(py-oy)/u,ax=Math.abs(x),j=(py*side+px)*4,sign=x<0?-1:1
    let dx=0,dy=0
    if(y>mouth-.7){
     const weight=salonRamp((1.58-ax)*1.55)*salonRamp((.73-Math.abs(y-mouth))/.50)
     dy=(arc+smirk*sign)*salonRamp(ax*1.03)*weight
     dx=-x*width*weight
     if(width<0)dy+=width*(y-mouth)*1.1*weight
    }else if(y<.63){
     const horizontal=salonRamp((.82-Math.abs(ax-1))/.34)
     if(bi>=0&&ax>.22&&ax<1.84&&y<-.29&&y>-1.04){
      // Suppress the original dark arch before painting the selected brow.
      const high=man?-.49:-.56,mid=high-Math.sin((ax-.54)*2.3)*.088
      const layer=salonRamp((.31-Math.abs(y-mid))/.105)*salonRamp((ax-.22)*9)*salonRamp((1.84-ax)*6)
      const sample=(Math.floor(oy+(mid-.32)*u)*side+px)*4
      const blend=layer*salonClamp(1.8-src[j]/Math.max(1,src[sample]))
      for(let k=0;k<3;k++)d[j+k]=src[j+k]*(1-blend)+src[sample+k]*blend*.91
      continue
     }
     if(closeEye(sign)&&Math.abs(y)<.32&&Math.abs(ax-1)<.69){
      const r=Math.abs(ax-1),weight=salonRamp((.33-Math.abs(y))*6)*salonRamp((.69-r)*6)
      const tip=.06-r*r*.37,target=y<tip?-.234:.29
      const sample=(Math.round(oy+target*u)*side+px)*4
      for(let k=0;k<3;k++)d[j+k]=src[j+k]*(1-weight)+src[sample+k]*weight*(.90+y*.13)
      continue
     }
     if(y>=-.32){
      const weight=horizontal*salonRamp((.38-Math.abs(y))/.25)
      dx=-gaze*weight*salonRamp((.58-Math.abs(ax-1))/.33)
      dy=-y*open*weight
     }
     if(y<-.20&&bi<0)dy+=liftBrow*salonRamp((-y-.2)*3.8)*salonRamp((1.26+y)*2.7)*horizontal*(sign<0&&[1,5,9,26].includes(fx)?-.35:1)
    }
    if(dx===0&&dy===0)continue
    const tx=px+u*dx,ty=py+u*dy,a=Math.floor(tx),b=Math.floor(ty),sx=tx-a,sy=ty-b,i=(b*side+a)*4
    for(let k=0;k<3;k++){
     let top=src[i+k]*(1-sx)+src[i+4+k]*sx,bot=src[i+side*4+k]*(1-sx)+src[i+side*4+4+k]*sx
     d[j+k]=top*(1-sy)+bot*sy
    }
   }
  }
 }
 ctx.putImageData(data,0,0)
 ctx.scale(ratio,ratio);ctx.translate(cx,ey);ctx.scale(unit,unit)
 function oval(x,y,w,h,c,stroke=0){ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);if(stroke){ctx.lineWidth=stroke;ctx.strokeStyle=c;ctx.stroke()}else{ctx.fillStyle=c;ctx.fill()}}
 function trace(d,col,width){let path=new Path2D(d);if(width){ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke(path)}else{ctx.fillStyle=col;ctx.fill(path)}}
 function wash(x,y,w,h,col){
  ctx.save();ctx.translate(x,y);ctx.scale(w,h)
  const fade=ctx.createRadialGradient(0,0,0,0,0,1);fade.addColorStop(0,col);fade.addColorStop(1,'transparent')
  oval(0,0,1,1,fade);ctx.restore()
 }
 const blush=p.Blush||full[1],shadow=p.Eyeshadow?.length?p.Eyeshadow:[full[2]].filter(Boolean)
 for(let sign of [-1,1]){
  ctx.save();ctx.scale(sign,1)
  if(blush)wash(1.36,.92,.74,.55,palette[blush]+(p.Blush?'80':'49'))
  if(p['Contour & highlight']){
   const warm=/Bronze|Rose|Pearl/.test(p['Contour & highlight']),vivid=/Sharp|Glass/.test(p['Contour & highlight'])
   wash(1.47,1.37,.55,.57,(warm?'#9a4921':'#4e2027')+(vivid?'80':'53'))
   wash(1.39,.73,.4,.17,(warm?'#ffd596':'#ffe6d6')+(vivid?'81':'59'))
  }
  if(shadow[0])wash(1,-.23,.77,.265,palette[shadow[0]]+(p.Eyeshadow?.length?'cf':'6c'))
  if(shadow[1])wash(1.34,-.22,.42,.21,palette[shadow[1]]+'cf')
  if(bi>=0){
   const thickness=[.072,.255,.145,.105,.21,.09,.235,.16,.07,.265,.245,.048][bi]
   const peak=[.875,.58,.72,.84,.875,.70,.65,.56,.58,.915,.76,.90][bi]+liftBrow*.28
   const ink=['#171416','#311910','#806757','#743221','#743d23','#393233','#ce8e46','#101012','#eee0b7','#361c17','#66564b','#090608'][bi]
   const bend=[3,7,9,11].includes(bi),round=[2,5,6,10].includes(bi),tail=bend?1.8:1.73
   const h=.49+liftBrow*.18
   const edge=round?'Q 1.12 '+(-peak-.09):'Q .76 '+(-h-.04)
   trace('M .35 '+(-h)+' '+edge+' 1.26 '+(-peak)+' Q 1.46 '+(-peak-.03)+' '+tail+' -.56 Q 1.48 '+(-peak+thickness*.15)+' 1.28 '+(-peak+thickness*.68)+' Q .74 '+(-h+thickness*.96)+' .36 '+(-h+thickness*.81)+' Z',ink+'d4')
   ctx.lineCap='round'
   if(!bend)for(let n=0;n<32;n++){
    const t=n/32,x=.345+t*.96,th=thickness*(1-t*.28),y=h+t*(peak-h)+(round?.043:0)*Math.sin(t*Math.PI)
    trace('M '+x+' '+(-y+th*.76)+' l '+(.036+t*.105)+' '+(-th*(.78+.19*Math.sin(n*17))),ink+'96',.031)
   }
  }
  const liner=p.Eyeliner,lashes=p.Lashes
  if(closeEye(sign))trace('M .45 -.03 Q 1.03 .17 1.56 -.06 Q 1.22 .24 .45 -.03','#231216')
  if(liner||lashes){
   const col=({ 'Blue wing':'#2156be','Chocolate pencil':'#603421','White graphic':'#fff4ed','Gold line':'#f8ca68' })[liner]||'#1d101b'
   const curve=closeEye(sign)?'M .47 -.04 Q 1.04 .19 1.54 -.065':'M .47 .02 Q 1 -.31 1.54 -.09'
   if(liner)trace(curve+(liner==='Tightline'?'':liner==='Puppy liner'?' L 1.71 .01':' L 1.81 -.27 L 1.49 -.13'),col,liner==='Smudged kohl'?.088:.056)
   if(liner==='Double flick'||liner==='Floating crease')trace(liner==='Double flick'?'M 1.48 -.02 L 1.77 -.14':'M .57 -.16 Q .91 -.43 1.56 -.3',col,.036)
   if(lashes)for(let i=0;i<14;i++){
    const t=i/13,x=.7+t*.85,low=lashes==='Lower only'?1:-1,y=closeEye(sign)?.056-.4*(x-1)**2:low*(.14-.38*(x-1.14)**2)
    const len=(.077+.12*t)*(.88+.22*Math.cos(i*6.71))*(['Natural','Lower only'].includes(lashes)?.61:1)
    trace('M '+x+' '+y+' q .068 '+(len*low*.36)+' '+(.044+len*t*.6)+' '+(low*len),({Brown:'#521d16',Blue:'#3057a9'})[lashes]||'#170f1c',lashes==='Full volume'?.038:.02)
   }
  }
  ctx.restore()
 }
 if(p['Contour & highlight'])wash(0,1.08,.16,.22,'#ffeacd72')
 const metals=(x,y,s,silver=false)=>{
  const a=ctx.createLinearGradient(x-s,y-s,x+s,y+s)
  const stops=silver?['#5e6581','#fff','#c8d4ed','#818497','#fff']:['#a2642d','#fff8cc','#e8a94a','#ffda7b','#fff8ee']
  stops.forEach((stop,i)=>a.addColorStop(i*.25,stop));return a
 }
 function jewel(x,y,size,silver=false){
  oval(x+.016,y+.021,size*1.04,size*1.04,'#21152299')
  oval(x,y,size,size,metals(x,y,size,silver));oval(x-size*.31,y-size*.45,size*.21,size*.21,'#fff')
 }
 for(let a of p['Face extras']||[]){
  if(/freckles|moles/i.test(a)){
   const mole=/moles/i.test(a),count=mole?(/light/.test(a)?3:/heavy/.test(a)?13:7):46
   for(let i=0;i<count;i++){
    const x=Math.sin(i*123.31+4)*(mole?1.61:/Nose/.test(a)?.63:1.53)
    const y=mole?.84+1.18*Math.abs(Math.sin(i*4.75)): .45+.51*Math.abs(Math.sin(i*2.5))
    const r=(mole?.049:.032)*(1+.34*Math.sin(i*4.12))
    oval(x,y,r,r*.88,mole?'#2f151bc4':/Golden/.test(a)?'#ffcd7b96':'#5e261777')
   }
  }
  if(/Beauty/.test(a))oval(/lip/.test(a)?.85:-1.29,/lip/.test(a)?mouth-.31:1.12,.059,.053,'#37191bea')
  if(/Temple/.test(a))for(let i=0;i<4;i++)jewel(1.71+i*.066,-.21+i*.133,.045,true)
  if(/Tiny/.test(a))trace('M 1.32 .52 C 1.15 .37 1.28 .33 1.32 .4 C 1.4 .31 1.49 .41 1.32 .52','#79183a')
  if(/Glitter/.test(a))for(let i=0;i<9;i++)jewel(-1.1+.055*Math.cos(i*2),.24+i*.08,.03,true)
  if(/Star/.test(a))trace('M -1.75 -.49 l .035 .105 .121 .01 -.11 .047 .028 .121 -.1 -.077 -.1 .077 .04 -.122 -.1 -.049 .12 -.01Z','#f9d984')
 }
 const glasses=p.Eyewear
 if(glasses){
  const wire=/specs|Wire|Rimless/.test(glasses),cat=glasses==='Cat eye',round=/Round|Wire/.test(glasses),black=/Wayfare|Oversized|Square/.test(glasses)
  const frame=black?'#241921':metals(.1,0,.96,/Wire|Rimless/.test(glasses))
  const glass=ctx.createLinearGradient(0,-.54,0,.55)
  glass.addColorStop(0,wire?'#fff5f842':'#351830f2');glass.addColorStop(1,wire?'#d8e5fe0d':'#7b4134ad')
  trace('M -.26 .01 Q 0 -.17 .26 .01',frame,.077)
  for(let sign of [-1,1]){
   ctx.save();ctx.scale(sign,1)
   trace('M 1.75 -.26 L 2.19 -.12',frame,.084)
   const silhouette=cat?'M .2 -.17 Q .63 -.54 1.96 -.52 Q 1.84 .6 .96 .55 Q .33 .56 .2 -.17Z':glasses==='Heart shades'?'M 1 -.28 C .42 -1 -.48 .05 1 .67 C 2.39 -.22 1.57 -.94 1 -.28Z':glasses==='Aviators'?'M .28 .02 Q .35 -.45 .58 -.46 Q 1.53 -.61 1.76 -.39 C 2.34 1 1 .98 .28 .18Z':'M .2 -.35 Q .27 -.52 1.8 -.45 Q 1.97 -.41 1.73 .33 Q 1.55 .7 .53 .47 Q .23 .4 .2 -.35Z'
   if(round){oval(1,.03,.71,.67,glass);oval(1,.03,.71,.67,frame,.056)}
   else{trace(silhouette,glass);trace(silhouette,frame,black?.111:glasses==='Rimless'?.021:.06)}
   trace('M .47 -.23 Q .78 -.34 1.19 -.31','#fffafa41',.045)
   ctx.restore()
  }
 }
 const ear=atlas?(man?2.54:2.12):man?2.45:2.17
 for(let a of p.Placement||[]){
  const side=a.startsWith('left')?1:-1,silver=!a.includes('gold')
  let [x,y]=/nostril/.test(a)?[.375,1.28]:/septum/.test(a)?[0,1.45]:/eyebrow/.test(a)?[1.38,-.61]:/lip/.test(a)?[0,mouth+.37]:/helix/.test(a)?[ear+.076,.07]:/tragus/.test(a)?[ear-.15,.55]:[ear,.85]
  x*=side
  if(a.includes('navel'))continue
  if(/hoop|ring|horseshoe/.test(a)){
   const m=metals(x,y,.099,silver)
   if(/horseshoe/.test(a)){
    trace('M -.12 1.53 Q -.22 1.29 0 1.31 Q .22 1.29 .12 1.53',m,.037)
    jewel(-.12,1.53,.045,true);jewel(.12,1.53,.045,true)
   }else{
    oval(x+.012,y+.01,.094,.118,'#311b2784',.056)
    oval(x,y,.094,.118,m,.042)
   }
  }else if(a.includes('black'))oval(x,y,.069,.067,'#1b1618')
  else jewel(x,y,.071,true)
 }
 let length=0
 for(let a of p.Jewelry||[]){
  const silver=/Silver|diamond|crystal/i.test(a)
  if(/hoops|studs|drops|earrings/.test(a)){
   for(let sign of [-1,1]){
    let x=sign*ear,y=.91
    jewel(x,y,.078,silver)
    if(/hoops/.test(a)){
     oval(x+.015,y+.39,.24,.414,'#2f15199c',.074)
     oval(x,y+.365,.24,.407,metals(x,y+.35,.29,silver),.057)
    }else if(/drops|earrings/.test(a)){
     trace('M '+x+' '+y+'v .56',metals(x,y,.3,silver),.046)
     jewel(x,y+.57,.129,silver)
    }else jewel(x,y,.107,true)
   }
  }
  if(/pendant|necklace|chain|choker/.test(a)){
   const short=a==='Velvet choker',reach=short?1.96:atlas?1.44:1.55,top=man?3.9:3.73
   const depth=short?.51:(atlas?1.41:1.89)+length*.31
   const m=metals(0,top+depth,1.28,silver)
   const path='M '+(-reach)+' '+top+' Q 0 '+(top+depth*2)+' '+reach+' '+top
   trace(path,'#20101773',short?.24:.093)
   trace(path,short?'#2f1424':m,short?.21:/chain/.test(a)?.106:.047)
   if(/necklace/.test(a))for(let i=0;i<=32;i++){
    const t=i/16-1
    jewel(t*reach,top+depth*(1-t*t),/Pearl/.test(a)?.084:.049,true)
   }
   if(a.includes('pendant')){
    ctx.save();ctx.translate(0,top+depth+.044)
    jewel(0,0,.072,silver)
    if(/heart/.test(a))trace('M 0 .4 C -.53 .01 -.13 -.05 0 .11 C .12 -.05 .53 .01 0 .4',m)
    else if(/Cross/.test(a))trace('M 0 0V .53 M -.17 .19H .17',m,.095)
    else if(/moon/.test(a))trace('M .12 .04 C -.34 -.05 -.3 .52 .19 .36 Q -.19 .28 .12 .04',m)
    else oval(0,.21,.157,.228,m)
    ctx.restore()
   }
   length++
  }
 }
 if(p['Hair pieces']?.length){
 for(let [i,a] of p['Hair pieces'].entries()){
 let x=-2.13+i*.27,y=-.65-i*.4
 ctx.save();ctx.translate(x,y);ctx.rotate(-.45)
 oval(0,0,.15,.15,'#e2ac5b')
 if(/Rose|Orchid/.test(a))for(let k=0;k<6;k++){ctx.rotate(Math.PI/3);oval(0,.23,.15,.23,a==='Rose'?'#e73c5e':'#d3a1ff')}
 else if(/pin|Tiara/.test(a))for(let k=0;k<4;k++)oval(.16*k,0,.09,.09,'#ffede0')
 else oval(0,0,.44,.09,'#ffca7a')
 ctx.restore()
 }
 }
 return c
}
function sceneIndex(b){
 let i=Object.values(scenes).findIndex(l=>l.includes(b))
 if(i>=3)return i+1
 let j=[/diner|arcade/i,/hotel|house|chapel|penthouse/i,/club|jazz|rink/i,/library|shop/i,/lake|woods|waterfall/i,/moon|observatory/i].findIndex(r=>r.test(b))
 return j>=0?10+j:i===2&&/garden|orchard|rose/i.test(b)?3:Math.max(0,i)
}
function render(s,final=false,live=false){
 let w=s.couple?1200:800,h=1000,c=canvas(w,h),ctx=c.getContext('2d'),sc=s.scene,n=sceneIndex(sc.Backdrop),a=art.scenes.width/4
 if(!final){
  const density=Math.min(1.5,Math.max(1,(window.devicePixelRatio||1)*.6))
  c.width=Math.round(w*density);c.height=Math.round(h*density)
  ctx.scale(density,density)
  ctx.imageSmoothingQuality='high'
 }
 ctx.filter=final?'saturate(1.14)':'blur(3px)'
 if(!final&&sc.Backdrop==='Sunset salon')ctx.drawImage(art.sunset,-8,-8,w+16,h+16)
 else ctx.drawImage(art.scenes,n%4*a+2,Math.floor(n/4)*a+2,a-4,a-4,-9,-9,w+18,h+18)
 ctx.filter=final?'contrast(1.06)':'saturate(.91)'
 s.people.slice(0,s.couple?2:1).forEach((p,i)=>{
 let z=(sc.Framing==='Close-up'?1280:sc.Framing==='Full body'?1000:1040)*(s.couple?.86:1),base=type(p.Cut,p.Model==='Man')<0
 let dx=base&&!final?(p.Model==='Man'?-.04:.028):0
 ctx.drawImage(portrait(p,final),w*(s.couple?(i?.73:.27):.5)-z*(.5-dx),Math.min(126,Math.max(50,1000-z)),z,z)
 })
 ctx.filter='none'
 // A colored key, opposing rim light and shadow lift shape each scene's atmosphere.
 const mood=menus.Scene.Lighting.indexOf(sc.Lighting)
 if(mood>0){
  const [tint,key,edge,base]=[
   null,['#f6792521','#ffce7099','#ee545049','#7f212241'],
   ['#21083c6e','#f301a5c2','#16dbffcb','#5017a769'],
   ['#5b130f56','#ffaf4baf','#fa480838','#37072095'],
   ['#10214972','#c9efff87','#4a7ffbb0','#0311348f'],
   ['#17263d63','#e6f7ff8d','#567faf87','#11122bb4'],
   ['#eb87e51f','#ffa8b5a5','#96e2ff92','#c399ed40'],
   ['#eeeaff07','#fff6eacd','#eeffff7c','#ffffff19'],
   ['#a328402f','#fc8743c2','#fb548c63','#88094356'],
   ['#141d4e56','#558effb4','#3abafdbf','#3310426f']
  ][mood]
  ctx.save()
  ctx.fillStyle=tint;ctx.fillRect(0,0,w,h)
  const shadows=ctx.createLinearGradient(0,0,0,h)
  shadows.addColorStop(0,'transparent');shadows.addColorStop(.63,'transparent');shadows.addColorStop(1,base)
  ctx.fillStyle=shadows;ctx.fillRect(0,0,w,h)
  ctx.globalCompositeOperation='screen'
  function bloom(x,y,r,col){
   const ray=ctx.createRadialGradient(x,y,0,x,y,r)
   ray.addColorStop(0,col);ray.addColorStop(.53,col.slice(0,7)+'25');ray.addColorStop(1,'transparent')
   ctx.fillStyle=ray;ctx.fillRect(0,0,w,h)
  }
  bloom(0,mood===3?h*.65:h*.18,w*.66,key)
  bloom(w,h*.28,w*.57,edge)
  ctx.restore()
 }
 const t=menus.Scene.Weather.indexOf(sc.Weather)
 if(t>0){
  ctx.save()
  ctx.fillStyle=['','#7097bb42','#aadeff26','#ff7eac17','#30210838','#eb772523','#b7dce548','#ffdc8519','#ffac7420','#ad53ff17','#eee6e755','#ffe98513'][t]
  ctx.fillRect(0,0,w,h)
  // Live particles use a separate canvas. Collectibles retain the original static pixels.
  if(live&&!final&&t!==6&&t!==10){ctx.restore();return c}
  // Deterministic placement keeps repeat paintings byte-identical.
  const noise=i=>{let v=Math.sin(22.176*i+18.291)*83942.612;return v-Math.floor(v)}
  if(t===6||t===10){
   const fog=ctx.createLinearGradient(0,h*.35,0,h)
   fog.addColorStop(0,'transparent');fog.addColorStop(1,t===6?'#c1eff8b8':'#fafaffc8')
   ctx.fillStyle=fog;ctx.fillRect(0,0,w,h)
  }else if(t===11){
   ctx.globalCompositeOperation='screen'
   const light=ctx.createRadialGradient(-25,-20,0,0,0,h)
   light.addColorStop(0,'#fff4c3ad');light.addColorStop(.56,'#fee6a611');light.addColorStop(1,'transparent')
   ctx.fillStyle=light
   for(let i=0;i<8;i++){
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(w*1.6,h*i*.5);ctx.lineTo(w*1.6,h*(i*.5+.16));ctx.fill()
   }
  }else for(let i=0;i<[0,132,94,54,46,42,0,51,14,91][t];i++){
   let x=noise(i)*w,y=noise(i+143)*h
   // Leave eye and mouth areas clear, including both people in couple mode.
   if(y<.49*h&&y>.09*h&&(s.couple?Math.abs(Math.abs(x/w-.5)-.23)<.18:Math.abs(x/w-.5)<.23))continue
   ctx.save();ctx.translate(x,y);ctx.rotate(t===1?.24:t===7?0:noise(i+236)*5)
   const z=.4+noise(i+450)*1.15;ctx.scale(z,z)
   ctx.globalAlpha=.32+z*.36
   ctx.fillStyle=['','#c5e1ff','#fff',i%2?'#ffc2d7':'#fc779b','#fbffbb',i%2?'#fa9637':'#bd461d','','#fff9ba','#ffb655',['#ff5376','#8ef','#fd4'][i%3]][t]
   if(t===7||t===4){
    ctx.shadowColor=t===7?'#ffeba3':'#f3ff4f';ctx.shadowBlur=17
   }
   if(t===7)ctx.fill(new Path2D('M 0 -14 Q 1 -1 10 0 Q 1 1 0 14 Q -1 1 -10 0 Q -1 -1 0 -14'))
   else if(t===8){
    const wing=new Path2D('M 0 0 C 27 -42 31 -10 14 0 C 24 23 7 22 0 0')
    ctx.lineWidth=2.3;ctx.strokeStyle='#34192f'
    for(let f=0;f<2;f++){ctx.scale(-1,1);ctx.fill(wing);ctx.stroke(wing)}
   }else if(t===1||t===9)ctx.fillRect(0,0,t===1?1.7:8,t===1?31:15)
   else if(t===5)ctx.fill(new Path2D('M -14 0 Q 0 -14 14 0 Q 0 13 -14 0'))
   else{ctx.beginPath();ctx.ellipse(0,0,t===3?11:3.7,t===3?5:3.7,0,0,7);ctx.fill()}
   ctx.restore()
  }
  ctx.restore()
 }
 return c
}

// The studio has one active transparent layer. Everything here uses the same
// coordinate space and crop as the portrait, independent of screen density.
const animateWeather=(()=>{
 const tau=2*Math.PI
 const wrap=x=>x-Math.floor(x)
 const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
 const random=i=>wrap(Math.sin(i*17.289+30.786)*10783.072)
 const sprites=new Map()
 let dispose,phase=0,lastType=-1

 // Rasterize detailed silhouettes and luminous halos once, away from the frame loop.
 function sprite(type,variant){
  const key=type*8+variant
  if(sprites.has(key))return sprites.get(key)
  const size=(type===6||type===10)?160:type===8?112:64
  const image=canvas(size),g=image.getContext('2d')
  g.translate(size/2,size/2)
  g.scale(size/64,size/64)
  const paint=(path,color,stroke,width=1)=>{
   const p=new Path2D(path)
   if(color){g.fillStyle=color;g.fill(p)}
   if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p)}
  }
  const spot=(x,y,r,c)=>{
   g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill()
  }
  const halo=colors=>{
   const rad=g.createRadialGradient(0,0,0,0,0,32)
   colors.forEach(([at,c])=>rad.addColorStop(at,c))
   g.fillStyle=rad;g.fillRect(-32,-32,64,64)
  }
  if(type===1){
   const fade=g.createLinearGradient(0,-31,0,31)
   fade.addColorStop(0,'#bad8ff00');fade.addColorStop(1,'#eafaff')
   paint('M0 -31 Q12 3 11 23 Q10 29 0 31 Q-12 30 -11 23Z',fade)
  }
  if(type===2){
   halo([[0,'#ffffff'],[.27,'#fdffff'],[.46,variant?'#edfaff66':'#f6ffffca'],[1,'#c9eeff00']])
  }
  if(type===3){
   const color=g.createLinearGradient(-18,-15,12,19)
   color.addColorStop(0,'#fff5e4');color.addColorStop(.52,['#ff97bb','#ffbfd7','#ff84a4'][variant]);color.addColorStop(1,'#d92865')
   paint('M-24 13C-19 -11 0 -26 15 -17L17 -9L24 -10C27 7 5 21 -24 13Z',color)
   paint('M-22 13Q6 4 17 -9Q8 7 -22 13','#ffc4d6')
  }
  if(type===4||type===7){
   halo([[0,'#fffbc6'],[.19,type===4?'#eaff66bc':'#ffca5b96'],[1,type===4?'#e9ff5400':'#ffd97400']])
   if(type===4)spot(0,0,4.7,'#ffffef')
   else paint('M0 -24Q2 -2 16 0Q2 2 0 24Q-2 2 -16 0Q-2 -2 0 -24','#fff9dd')
  }
  if(type===5){
   paint('M-22 12C-19 -15 1 -24 27 -13Q22 -7 21 1L17 0Q15 16 -22 12Z',['#ffa633','#cf451f','#f47729'][variant])
   paint('M-27 15Q-11 6 21 -11M-11 7L-8 -6M-3 3L10 7',null,'#fff09e',1.65)
   paint('M-19 12Q12 18 26 -13Q15 -1 -19 12','#8e343069')
  }
  if(type===6||type===10){
   halo([[0,type===6?'#bef2ff':'#fff7ef'],[.55,'#eafaff62'],[1,'#eafaff00']])
  }
  if(type===8){
   const wing=['#ff9d38','#69e7f2','#ffa0d9'][variant]
   for(const side of [1,-1]){
    g.save();g.scale(side,1)
    paint('M0 -3C32 -40 36 -10 16 1C32 19 7 30 0 3Z','#28142b')
    paint('M2 -3Q28 -29 22 -10L14 -3ZM2 3Q18 3 16 10Q10 21 2 3Z',wing)
    paint('M0 1L23 -15M2 2L14 13',null,'#271230',1)
    for(const [x,y] of [[23,-18],[26,-14],[23,-9],[16,14]])spot(x,y,1.15,'#fff0cc')
    paint('M0 -5Q1 -14 7 -15',null,'#211426',1.4)
    g.restore()
   }
   spot(0,-5,2.8,'#23132a')
   paint('M-2 -5Q-3 7 0 13Q3 7 2 -5Z','#21142a')
  }
  if(type===9){
   paint('M-12 -18L8 -24L13 19L-7 24Z',['#ff3c92','#74eaff','#ffd248','#ff8157','#c886ff'][variant])
   paint('M-9 2L10 -11L12 0L-8 13Z','#ffffff88')
  }
  sprites.set(key,image)
  return image
 }

 function field(type,count){
  const n=[0,120,86,43,37,35,9,42,10,75,9,7][type]
  const variety=[0,1,2,3,1,3,1,1,3,5,1,1][type]
  return Array.from({length:Math.ceil(n*count)},(_,i)=>({
   left:random(i),start:random(i+150),depth:random(i+300),angle:tau*random(i+510),
   speed:.6+random(i+720)*.75,img:type===11?null:sprite(type,i%variety)
  }))
 }

 function draw(g,layer,particles,type,t,w,couple){
  g.setTransform(layer.width/w,0,0,layer.height/1000,0,0)
  g.clearRect(0,0,w,1000)
  if(type===11){
   g.save();g.globalCompositeOperation='lighter'
   const beam=g.createRadialGradient(0,0,0,0,0,1220)
   beam.addColorStop(0,'#fff9c4');beam.addColorStop(.45,'#fff3bc5c');beam.addColorStop(1,'#fdd58700')
   g.fillStyle=beam;g.translate(-55,-58)
   for(let j=0;j<particles.length;j++){
    const p=particles[j]
    g.save()
    g.globalAlpha=.21+.12*Math.sin(p.angle+t*.64)
    g.rotate(.15+j*.21+.08*Math.sin(t*.24+p.angle))
    g.beginPath();g.moveTo(0,0);g.lineTo(1440,-50);g.lineTo(1440,60+185*p.depth);g.fill()
    g.restore()
   }
   g.restore();return
  }
  for(const p of particles){
   const k=p.depth,v=p.speed,a=p.angle,u=a+t*v
   let x=p.left*w,y=p.start*1000,alpha=.38+.53*k,angle=0,sx,sy
   if(type===6||type===10){
    x+=145*Math.sin(u*.25)
    y=720+p.start*340+52*Math.cos(u*.32)
    sx=w*(.68+.43*k);sy=260+230*k
    alpha=.12+.07*Math.cos(u*.57)
   }else if(type===1){
    y=1100*wrap(p.start+t*(.82+k*.88))-50
    x=(w+56)*wrap(p.left-(y-500)*.192/(w+56))-28
    angle=.19;sx=2.5+3*k;sy=22+55*k;alpha=.33+k*.35
   }else if(type===4||type===7){
    const blink=(.5+.5*Math.sin(u*2.48))**2
    alpha=type===7?blink:.19+.81*blink
    x+=Math.cos(.83*u)*(type===4?49:9)
    y+=Math.sin(.54*u)*(type===4?77:13)
    sx=sy=(type===4?37:26)*(1+.57*k)*(.66+.42*blink)
    if(type===7)angle=.3*Math.sin(u*1.5)
   }else if(type===8){
    y=1140*wrap(p.start-.05*t*v)-70+30*Math.cos(1.9*u)
    x+=98*Math.sin(.94*u)+28*Math.sin(u*2)
    angle=.58*Math.cos(.94*u)
    sy=42+k*53;sx=sy*(.29+.71*Math.abs(Math.cos(9*u)))
    alpha=.68+.31*k
   }else{
    const snow=type===2,confetti=type===9
    const speed=snow?.042:confetti?.186:.082
    y=1110*wrap(p.start+t*speed*(.59+.8*k)*v)-55
    const drift=(snow?23:51)*Math.sin(u*1.35)+y*(snow?.08:.15)
    x=(w+80)*wrap(p.left+drift/(w+80))-40
    if(snow){
     sx=sy=7+16*k*k
    }else{
     angle=a+Math.sin(u*1.73)+(confetti?3:.55)*u
     sx=(confetti?18:type===5?39:31)*(1+.73*k)
     sy=sx*(.26+.74*Math.abs(Math.sin(u*2.63)))
    }
   }
   // Ease particles away from both faces rather than clipping at a hard edge.
   const dx=Math.abs(x/w-.5)
   const side=smooth((Math.abs(dx-(couple?.23:0))-(couple?.12:.17))/.10)
   const vertical=smooth(Math.abs((y-300)/240)-.56)
   alpha*=Math.max(vertical,side)
   if(alpha<.015)continue
   g.globalAlpha=alpha
   if(angle){
    g.save();g.translate(x,y);g.rotate(angle)
    g.drawImage(p.img,-sx/2,-sy/2,sx,sy);g.restore()
   }else g.drawImage(p.img,x-sx/2,y-sy/2,sx,sy)
  }
  g.globalAlpha=1
 }

 return function animateWeather(mirror,state){
  dispose?.()
  dispose=null
  const type=menus.Scene.Weather.indexOf(state.scene.Weather)
  if(type<1||!mirror.firstElementChild)return
  if(lastType!==type)phase=0
  lastType=type
  const couple=state.couple,w=couple?1200:800
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const mobile=matchMedia('(pointer: coarse)').matches||innerWidth<760
  const particles=field(type,(mobile?.72:1)*(couple?1.2:1))
  const layer=canvas(w,1000),g=layer.getContext('2d')
  layer.className='weatherLayer'
  layer.setAttribute('aria-hidden','true')
  layer.style.cssText='position:absolute;inset:0;pointer-events:none;object-fit:'+(couple?'contain':'cover')
  mirror.appendChild(layer)

  let visible=true,frame=0,last=0,stopped=false
  function blocked(){
   return stopped||!visible||document.hidden||!layer.isConnected||document.body.classList.contains('walking')||
    !!document.querySelector('dialog[open]')||!!mirror.querySelector('#previous')
  }
  function tick(now){
   frame=0
   if(blocked()||motion.matches)return
   const elapsed=now-last
   if(elapsed>=1000/(mobile?30:60)-1){
    if(last)phase+=Math.min(elapsed,72)/1000
    last=now
    draw(g,layer,particles,type,phase,w,couple)
   }
   frame=requestAnimationFrame(tick)
  }
  function sync(){
   if(stopped)return
   if(frame)cancelAnimationFrame(frame)
   frame=last=0
   if(blocked())return
   const mw=mirror.clientWidth,mh=mirror.clientHeight
   if(!mw||!mh)return
   const fit=(couple?Math.min:Math.max)(mw/w,mh/1000)
   const density=Math.min(mobile?.78:1.2,fit*Math.min(2,devicePixelRatio||1))
   const width=Math.max(1,Math.round(w*density)),height=Math.max(1,Math.round(1000*density))
   if(layer.width!==width||layer.height!==height){layer.width=width;layer.height=height}
   draw(g,layer,particles,type,phase,w,couple)
   if(!motion.matches)frame=requestAnimationFrame(tick)
  }
  const watch=new MutationObserver(sync)
  watch.observe(document.body,{attributes:true,attributeFilter:['class']})
  watch.observe(mirror,{childList:true})
  for(const dialog of document.querySelectorAll('dialog'))watch.observe(dialog,{attributes:true,attributeFilter:['open']})
  const bounds=new ResizeObserver(sync)
  bounds.observe(mirror)
  const view=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()})
  view.observe(mirror)
  motion.addEventListener('change',sync)
  document.addEventListener('visibilitychange',sync)
  dispose=()=>{
   stopped=true;cancelAnimationFrame(frame)
   watch.disconnect();bounds.disconnect();view.disconnect()
   document.removeEventListener('visibilitychange',sync)
   motion.removeEventListener('change',sync)
   layer.remove()
  }
  sync()
 }
})()
