import * as T from 'three'
import {unzipSync} from 'fflate'
import {HumanAvatar,loadHumanPackage,warmHumanPackage} from 'humanforge/human'
import {wardrobe} from './avatar-wardrobe.js'
const packs=new Map()
async function fetchAsset(name){
 const response=await fetch('models/'+name+'?v=40')
 if(!response.ok)throw Error('Could not load '+name)
 return response
}
export async function loadRig(){
 const index=await (await fetchAsset('index.json')).json()
 async function get(path){
  const file=path.slice(7),name=index[file]
  if(!name)throw Error('Absent fitting '+file)
  if(!packs.has(name))packs.set(name,fetchAsset(name+'.bin').then(r=>r.arrayBuffer()).then(b=>unzipSync(new Uint8Array(b))).catch(e=>{packs.delete(name);throw e}))
  return (await packs.get(name))[file]
 }
 const pkg=await loadHumanPackage('models',{
  fetch:async path=>{const v=await get(path);return v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength)},
  loadTexture:async path=>{const v=await get(path),url=URL.createObjectURL(new Blob([v],{type:'image/webp'}))
   try{return await new T.TextureLoader().loadAsync(url)}finally{URL.revokeObjectURL(url)}}
 })
 const shapes='eyeBlinkLeft eyeBlinkRight eyeWideLeft eyeWideRight eyeSquintLeft eyeSquintRight browDownLeft browDownRight browUpLeft browUpRight mouthSmile mouthFrown mouthLeft mouthDimple mouthPucker mouthPress jawOpen mouthUpperUp'.split(' ')
 for(const [k,v] of Object.entries(pkg.manifest.expressions))if(!shapes.includes(v))delete pkg.manifest.expressions[k]
 return pkg
}
function hairID(c,man){
 const choices=[
 [/shaved head/i,null],[/curled|French bob/i,'toigo_curled_under_bob'],[/blunt bob/i,'toigo_blunt_bob_with_bangs'],[/sleek bob/i,'toigo_blunt_bob'],[/asymmetric|coiled bob/i,'toigo_inverted_bob_with_bangs'],[/wavy bob/i,'bob02'],[/curly|afro|high top|volume|coils|fade curls|flat top/i,'afro01'],[/buzz|crew|ivy|crop|caesar|high and tight|fade|undercut/i,'short01'],[/pixie|soft fringe|curtains/i,'short03'],[/bun|knot|chignon|french twist/i,'rehmanpolanski_hair_bun_brown'],[/braid|cornrow|locs|fishtail|twist/i,'braid01'],[/pony|half-up/i,'ponytail01'],[/straight bangs|curtain bangs/i,'cortu_straight_bangs'],[/silk|straight|mermaid|long sleek/i,'culturalibre_hair_01'],[/mullet|layers|butterfly|lob|shag|wolf|flow/i,'sonntag78_junglebook_hair'],[/grown-out|slick|swept back|executive/i,'short04'],[/pompadour|mohawk|quiff|brushed|spiky/i,'short02'],[/short|part/i,'culturalibre_hair_02'],[/long waves|Hollywood waves|blowout|pin curls/i,'culturalibre_hair_01'],[/waves/i,'long01']]
 const found=choices.find(([rx])=>rx.test(c||''))
 return found?found[1]:man?'culturalibre_hair_02':'long01'
}
const faces={Classic:{},Sculpted:{cheekBones:.36,cheekVolume:-.16,jaw:.17,browHeight:-.1,headSquare:.18,eyeTilt:.08},'Soft oval':{headOval:.52,faceFat:.2,jaw:-.22,cheekVolume:.23,mouthWidth:-.07,upperLip:.22},Heart:{headHeart:.55,headWidth:.12,chinWidth:-.25,upperLip:.15,browHeight:.18,eyeTilt:.14},Angular:{faceFat:-.28,chinWidth:.22,chinHeight:.09,noseDepth:.1,noseWidth:.15,cheekBones:.35,headWidth:-.09},Round:{headRound:.58,headWidth:.18,cheekVolume:.24,chinHeight:-.16,eyeSpacing:.09,noseLength:-.14}}
export function config(p,{tones,dye,brows}){
 const man=p.Model==='Man',slot=Math.max(0,tones.indexOf(p['Skin tone'])),deep=slot>=8
 const b=brows.indexOf(p.Brows),i=b<0?(man?1:4):b
 const neutral=Object.fromEntries(Object.values(faces).flatMap(x=>Object.keys(x)).map(n=>[n,0]))
 const shoe=/trainer|high top/i.test(p.Footwear)?'shoes05':/boots|platform/i.test(p.Footwear)?'shoes03':/loafers|oxford/i.test(p.Footwear)?'shoes01':man?'shoes04':'shoes03'
 const eyes={Hazel:'brownlight',Brown:'brown',Green:'green',Ocean:'bluegreen',Blue:'blue',Grey:'grey',Ice:'ice',Indigo:'deepblue','Sky blue':'lightblue'}
 const hair=p.ColorHex||(dye[p.Color]||['#442720'])[0]
 const tint=['#fffdfa','#fff1e6','#ffe3cd','#ffd7c2','#f3c1ab','#d8a38d','#bc8e7a','#a37563','#fff7ec','#e1c9bf','#c3ab9d','#ad8d80'][slot]
 return {gender:man?1:0,age:.142,muscle:man?.59:.48,height:.55,weight:.51,proportions:.54,caucasian:.52,african:.23,asian:.25,
  detail:{...neutral,cheekBones:.14,mouthCorners:.075,upperLip:man?.03:.165,lowerLip:man?.03:.09,eyeBags:-.32,eyeOpening:-.135,chinCleft:-.25,jaw:man?.2:-.12,...faces[p['Face shape']]},
  skin:'young_'+(deep?'african':'caucasian')+'_'+(man?'male':'female'),skinTint:tint,eyes:eyes[p['Eye color']]||'brownlight',
  eyebrows:'eyebrow'+String([6,9,3,11,1,7,8,4,5,2,10,12][i]).padStart(3,'0'),
  eyebrowColor:['#1c141b','#3e261e','#88604b','#8a4129','#733721','#3f3135','#b0773d','#130e1b','#e4cbb2','#3b201e','#756459','#130f14'][i],
  eyelashes:'eyelashes0'+(/spiky|outer|wispy/i.test(p.Lashes)?4:/full|doll|lifted/i.test(p.Lashes)?3:man?1:2),
  hair:hairID(p.Cut,man),hairColor:new T.Color(hair).multiplyScalar(1.9).getStyle(),clothes:[wardrobe(p),shoe]}
}
// Keep a pristine bind shape for switches between cuts that share a proxy.
// HumanForge refits the original buffer when the head or outfit changes.
const combedGeometry=new WeakMap()
function setHairShape(avatar,geo,p){
 const pos=geo.attributes.position
 let record=combedGeometry.get(geo)
 if(record){
  let matches=true
  for(let i=0;i<pos.array.length;i++)if(pos.array[i]!==record.result[i]){matches=false;break}
  if(matches)pos.array.set(record.base)
  else record=null
 }
 const bob=/wavy bob/i.test(p.Cut),waves=/long waves|Hollywood waves|blowout|pin curls/i.test(p.Cut)
 if(!bob&&!waves&&!record){combedGeometry.delete(geo);return}
 const base=record?.base||pos.array.slice()
 const eye=avatar.group.getObjectByName('eyes-high-poly').geometry.attributes.position
 let top=-Infinity,bottom=Infinity
 for(let i=0;i<eye.count;i++){top=Math.max(eye.getY(i),top);bottom=Math.min(eye.getY(i),bottom)}
 const line=(top+bottom)/2,scale=(top-bottom)/.03028
 const ease=T.MathUtils.smoothstep
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i)/scale,z=pos.getZ(i)/scale,y=(line-pos.getY(i))/scale
  const side=x<0?-1:1
  const flank=ease(Math.abs(x),.018,.071)
  const crown=1-ease(y,-.111,-.01)
  let X=x,Y=y,Z=z
  if(bob){
   // Move brow-crossing cards along the forehead towards the part's open
   // side, then turn their tips into a broken wave at the jawline.
   const fringe=ease(z,.095,.14)*(1-ease(x,.007,.043))
   const lift=fringe*ease(y,-.095,-.026)*(1-ease(y,-.015,.09))
   Y-=.032*lift
   X-=.043*lift*(.46+.54*ease(x,-.076,-.025))
   Z-=.026*lift*ease(-x,-.026,.033)
   // Ease the sweep back into the temples to clear a three-quarter view.
   Z-=.013*fringe*ease(-x,.004,.055)*ease(y,-.074,-.015)*(1-ease(y,.017,.085))
   X-=.008*fringe*ease(y,-.069,-.03)*(1-ease(y,.0,.045))
   const wave=Math.sin(60*y+z*19+.9*side)
   const end=ease(y,.048,.111)
   X+=side*flank*(.012+.009*wave+.013*end)
   Z+=flank*.005*Math.cos(y*67+z*14+.9*side)
   Y-=.018*crown+.009*end-.004*flank*Math.sin(x*76+z*47)*end
  }else if(waves){
   const curl=/pin curls/i.test(p.Cut)?63:/blowout/i.test(p.Cut)?31:48
   const weight=ease(y,-.09,.052)
   const front=ease(z,.011,.077)
   const loop=curl*y+side*.57+1.2*Math.sin(z*28+x*11)
   const sway=.016*Math.sin(loop)+.004*Math.cos(loop*1.5)
   X+=flank*side*(.009+.008*weight+sway*weight)
   Z+=.009*(z>.045?1:-1)*flank+.013*weight*Math.cos(loop+.9)+front*ease(y,.039,.17)*.055
   Y-=.013*crown
   Y+=(.11+.028*Math.cos(x*72+z*8)+side*.014)*ease(y,.113,.28)
   const taper=ease(y,.197,.305)*front
   X-=side*taper*.027
   Z+=.036*taper
   const drape=.11+.101*ease(Y,.108,.318)-.071*ease(Math.abs(X),.072,.171)
   Z+=Math.max(0,drape-Z)*ease(z,.021,.057)*ease(Y,.074,.166)
   Z-=ease(.044-Math.abs(X),.0,.044)*(1-front)*ease(y,.077,.115)*.018
   X+=.016*crown*ease(z,.02,.1)
   Y+=.009*ease(z,.105,.13)*crown
  }
  pos.setXYZ(i,X*scale,line-Y*scale,Z*scale)
 }
 pos.needsUpdate=true
 geo.computeVertexNormals()
 geo.computeBoundingSphere()
 combedGeometry.set(geo,{base,result:pos.array.slice()})
}

// Fine, antialiased strands are sampled in hair-card UVs so the combed
// highlights remain attached during motion and across the two alpha passes.
function strandFinish(mat){
 if(mat.userData.fiber)return
 mat.userData.fiber=true
 mat.roughness=.54
 const previous=mat.onBeforeCompile
 mat.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer)
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   #ifdef USE_MAP
    float coord=vMapUv.x + .00034*sin(vMapUv.y*44.0+vMapUv.x*53.0);
    float strand=coord*2940.0;
    float wave0=sin(strand+sin(strand*.09)*2.7);
    float wave1=sin(strand*2.43+.73);
    float weight0=1.-smoothstep(1.2,3.6,fwidth(strand));
    float weight1=1.-smoothstep(.4,1.55,fwidth(strand));
    float fiber=1.+.16*wave0*weight0+.22*wave1*weight1;
    float curlGroup=.98+.052*cos(strand*.47+sin(strand*.018)*4.5)+.029*sin(strand*.16);
    diffuseColor.rgb *= fiber*curlGroup;
   #endif
  `)
 }
 mat.customProgramCacheKey=()=> 'salon-strands-v1'
 mat.needsUpdate=true
}
export function dyeHair(avatar,p,config,{dye}){
 let recipe=p.ColorHex?null:dye[p.Color]
 const mix=recipe?.length>1,kind=p.Color||'',a=new T.Color(config.hairColor),b=mix?new T.Color(recipe[1]).multiplyScalar(1.9):a
 for(const hair of avatar.group.children.filter(o=>o.name.startsWith('hair-'))){
  const mat=hair.material,geo=hair.geometry
  mat.color.setScalar(1)
  strandFinish(mat)
  if(!hair.userData.softPass){
   setHairShape(avatar,geo,p)
   const pos=geo.attributes.position
   geo.computeBoundingBox()
   const {min,max}=geo.boundingBox
   const colors=geo.attributes.color||new T.BufferAttribute(new Float32Array(pos.count*3),3),tmp=new T.Color()
   for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),t=(max.y-pos.getY(i))/(max.y-min.y),phi=Math.atan2(x,z-.015)
    const u=geo.attributes.uv.getX(i)
    const lock=(.5+.5*Math.cos(u*89+Math.sin(u*54)))**4
    const bands=.47*lock+.21*(.5+.5*Math.cos(phi*23+t*1.6))**5
    let f=kind.includes('split')?+(x>0):kind.includes('money')?T.MathUtils.smoothstep(x,.02,.05)*(1-T.MathUtils.smoothstep(x,.07,.095))*T.MathUtils.smoothstep(z,.01,.055):
    kind.includes('ends')?T.MathUtils.smoothstep(t,.57,.82):kind.includes('ombré')?T.MathUtils.smoothstep(t,.22,.86):kind.includes('balayage')?t*.75+bands*.25:kind.includes('roots')?1-T.MathUtils.smoothstep(t,.05,.38):kind.includes('peekaboo')?T.MathUtils.smoothstep(t,.22,.65)*(z<0?1:0):bands
    tmp.copy(a).lerp(b,mix?f:0);colors.setXYZ(i,tmp.r,tmp.g,tmp.b)
   }
   colors.needsUpdate=true;geo.setAttribute('color',colors)
  }
  if(!mat.vertexColors){mat.vertexColors=true;mat.needsUpdate=true}
 }
}
const moods=[[.55,.10],[.5,.12,0,.35,.32],[.02,.3],[.84,.4,.32,.13],[.65,.06,0,.25,.12],[.09,0,0,.64],[.14,.42,.06],[0,0,0,0,0,.46],[0,-.43,.27,.48],[.1,-.15,.06,.27],[.5,.15,0,.09,-.16],[.74,.12,.1,.1],[.17,.08],[-.22,.05],[.23,.3],[.25],[0,.47,0,-.57],[0,.2,0,-.38],[.53,.07,.1,.36],[-.1,.03,0,-.13,.21],[.86,.23,.16],[0],[.52,.21,.14,.23,-.33],[0,.27,.04,.05,0,.83],[0,.16,.03],[.45,.23,0,.4,.19],[-.09,.32,0,.56,.31],[.22,-.23,.09,.28],[.44,.19,0,.05,.19],[.8,.25,.24]]
export function expression(avatar,p){
 const [smile=0,squint=0,open=0,brow=0,side=0,purse=0]=moods[menus.Expression.Mood.indexOf(p.Mood)]||[.15]
 const weights={mouthSmile:Math.max(smile,0),mouthFrown:Math.max(-smile,0),mouthLeft:side,mouthPucker:purse,jawOpen:open,browUpLeft:Math.max(0,brow),browUpRight:Math.max(0,brow)*(p.Mood==='Raised brow'||p.Mood==='Skeptical'?.08:.85)}
 for(const suffix of ['Left','Right']){
  weights['eyeWide'+suffix]=Math.max(-squint,0);weights['eyeSquint'+suffix]=Math.max(squint,0);weights['browDown'+suffix]=Math.max(0,-brow)
 }
 for(let n of avatar.expressionNames)avatar.setExpression(n,weights[n]||0)
}
