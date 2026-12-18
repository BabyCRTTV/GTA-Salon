import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Coordinates are in millimetres on the reshaped HumanForge 0.9 rest mesh.
// Model left is +X. Build in avatar space then reparent to the correct bone.
export function accessories(avatar,p,palette={}){
 const jewels=p.Jewelry||[], piercings=p.Placement||[], pieces=p['Hair pieces']||[]
 if(!avatar.positions||!(jewels.length||piercings.length||pieces.length||p.Hats||p.Eyewear))return ()=>{}
 const V=(...a)=>new THREE.Vector3(...a), P=i=>V().fromArray(avatar.positions,3*i).multiplyScalar(1000)
 const undoHair=[],mounted=[],materials=new Set(), {PI,sin,cos,abs}=Math, TAU=PI*2
 const mat=(color,metalness=.1,roughness=.36,alpha=1)=>{
    const m=new THREE.MeshStandardMaterial({color,metalness,roughness,emissive:color,emissiveIntensity:metalness*.26,
      transparent:alpha<1,opacity:alpha,depthWrite:alpha===1,side:THREE.DoubleSide})
    materials.add(m);return m
 }
 const gold=mat('#ffc158',.58,.2),silver=mat('#e2eeff',.48,.17),jet=mat('#1d1320',.24,.22),pearl=mat('#fff4db',.2,.2)
 const gem=mat('#d0f8ff',.31,.13),ruby=mat('#d52055',.17,.21),fabric=mat(p.AccentHex||palette[p.Accent]||'#be2457',0,.69)
 const bone=id=>avatar.bones.find(b=>b.name.endsWith(':'+id)||b.name===id)
 avatar.group.updateWorldMatrix(true,true)
 const joint=id=>avatar.group.worldToLocal(bone(id).getWorldPosition(V())).multiplyScalar(1000)
 const mount=id=>{const root=new THREE.Group();root.name='salon-'+id;root.scale.setScalar(.001)
  mounted.push([bone(id),root]);return root}
 const head=mount('Head'),chest=mount('Spine2')
 function object(parent,item,point=V(),rotation=[]){
   item.position.copy(point);if(rotation.length)item.rotation.set(...rotation)
   parent.add(item);return item
 }
 const group=(parent,point,rotation)=>object(parent,new THREE.Group(),point,rotation)
 const add=(parent,g,m,pt,r)=>object(parent,new THREE.Mesh(g,m),pt,r)
 const bead=(parent,m,pt,x,y=x,z=x,r)=>{const o=add(parent,new THREE.SphereGeometry(1,16,10),m,pt,r);o.scale.set(x,y,z);return o}
 const stone=(parent,m,pt,s)=>add(parent,new THREE.OctahedronGeometry(s),m,pt,[.54,0,.38])
 const box=(parent,m,pt,x,y,z,r)=>add(parent,new THREE.BoxGeometry(x,y,z),m,pt,r)
 const ring=(parent,m,pt,size,thick,r,arc=TAU)=>add(parent,new THREE.TorusGeometry(size,thick,8,36,arc),m,pt,r)
 const rope=(parent,m,points,r=1,closed=false)=>add(parent,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,closed),Math.max(18,points.length*3),r,7,closed),m)
 const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
 const pair=(s,a,b)=>P(s<0?a:b)
 const lobe=s=>pair(s,5442,12041)
 const nose=P(131), size=abs(P(76).x)/37, fitted=group(head,nose)
 fitted.scale.setScalar(size);fitted.position.y+=size*10;fitted.position.z+=size*3
 if(p.Eyewear){
  const name=p.Eyewear, heart=name==='Heart shades', cat=name==='Cat eye', avi=name==='Aviators'
  const open=/Round|Wire|Rimless/.test(name), frame=avi||heart||name==='Wire frames'?gold:open?silver:jet
  const lens=mat(heart?'#cd1149':open?'#bddcec':name==='Tinted squares'?'#945070':'#191525',.15,.16,open?.15:.86)
  const thick=name==='Rimless'?.35:open||avi?1.1:2.4
  if(name==='Visor'){
    add(fitted,new THREE.CylinderGeometry(78,78,42,38,1,true,-1.12,2.24),lens,V(0,1,-53))
    for(const y of [-20,22])rope(fitted,silver,seq(30,i=>V(78*sin(i/29*2.24-1.12),y,78*cos(i/29*2.24-1.12)-53)),1.5)
  }
  for(const s of [-1,1]){
    const side=group(fitted,V(s*34,0,13),[0,s*.16,0])
    if(name!=='Visor'){
     const path=seq(50,i=>{
      const a=TAU*i/50,c=cos(a),u=sin(a),rounded=t=>Math.sign(t)*Math.pow(abs(t),.56)
      if(heart)return V(28*c**3,2+1.6*(13*u+5*cos(2*a)+2*sin(3*a)-cos(4*a)),0)
      if(cat)return V(29*c*(1+u*.21),16*u+s*c*8,0)
      if(avi)return V(27*c*(1+.13*u),21*u-s*c*4-3,0)
      if(/Round|Wire/.test(name))return V(24*c,23*u,0)
      return V(27*rounded(c)*(1+.10*u), (name==='Oversized sun'?26:20)*rounded(u),0)
     })
     const outline=new THREE.Shape(path.map(v=>new THREE.Vector2(v.x,v.y)))
     add(side,new THREE.ShapeGeometry(outline),lens)
     rope(side,frame,path,thick,true)
     bead(side,gold,V(s*27,5,.8),2.1,1.1,1)
    }
    rope(fitted,frame,[V(s*60,5,9),V(s*68,5,5),V(s*73,2,-53),V(s*73,11,-90),V(s*73,-7,-110)],thick<1.5?1.35:2.1)
  }
  if(name!=='Visor'){
    rope(fitted,frame,[V(-12,2,16),V(0,6,17),V(12,2,16)],Math.max(1.35,thick))
    if(avi)rope(fitted,gold,[V(-26,19,14),V(0,18,18),V(26,19,14)],1.1)
  }
 }
 for(const entry of piercings){
   const s=entry.startsWith('left')?1:-1
   const metal=entry.includes('gold')?gold:entry.includes('black')?jet:silver
   if(entry.includes('septum')){
    const horseshoe=entry.includes('horseshoe'),pt=P(317).add(V(0,-2,4))
    ring(head,silver,pt,5,.88,[0,0,horseshoe?-.85:0],horseshoe?PI+1.7:TAU)
    if(horseshoe)for(const d of [-1,1])bead(head,silver,pt.clone().add(V(d*3.3,-3.7,0)),1.45)
   }else if(entry.includes('lower lip')){
     bead(head,silver,P(495).add(V(0,-3,1)),2)
   }else if(entry.includes('navel')){
     const pt=P(4121),belly=mount('Spine')
     bead(belly,silver,pt.clone().add(V(0,5,1)),2.3)
     bead(belly,gem,pt.clone().add(V(0,-4,1)),3.8)
     rope(belly,silver,[pt.clone().add(V(0,4,0)),pt.clone().add(V(0,-4,0))],1.2)
   }else{
    const ear=entry.includes('lobe'),nasal=entry.includes('nostril'),brow=entry.includes('eyebrow'),upper=entry.includes('helix')
    const pt=nasal?pair(s,5057,11674):brow?pair(s,91,6875):ear?lobe(s):upper?pair(s,5439,12038):pair(s,5412,12011)
    if(entry.includes('hoop')){
      const rad=ear?8:nasal?4.9:5.4
      ring(head,metal,pt.add(V(nasal?s*1.4:0,ear?-5:nasal?-3:0,nasal?0:1)),rad,.98,[0,s*(ear?.74:brow?1.13:.4),upper?.5:0])
    }else{
      const radius=nasal?1.75:2.45
      pt.add(V(s*.45,0,.8));bead(head,metal,pt,radius)
      if(entry.includes('diamond'))stone(head,gem,pt.add(V(0,0,radius*.65)),radius)
    }
   }
 }
 let pairIndex=0
 for(const e of jewels.filter(x=>/hoops|studs|drops|earrings/.test(x))){
   for(const s of [-1,1]){
     const a=group(head,lobe(s).add(V(s*(2+pairIndex),pairIndex*4,2-pairIndex*2)),[0,s*.54,0])
     if(e.includes('hoop'))ring(a,e.startsWith('Gold')?gold:silver,V(0,-15,0),16,1.7)
     if(e==='Pearl studs')bead(a,pearl,V(),4.8)
     if(e==='Diamond studs')stone(a,gem,V(),5.2)
     if(e==='Crystal drops'){
       stone(a,gem,V(),3.8);ring(a,gold,V(0,-7,0),3.4,.9)
       stone(a,gem,V(0,-21,0),8).scale.y=1.65
     }
     if(e==='Chain earrings')for(let j=0;j<6;j++)ring(a,gold,V(0,-j*6,0),3,1,[0,j%2?1.05:0,0]).scale.y=1.46
   }
   pairIndex++
 }
 // Drape neckwear on the actual garment or skin surface.
 const surfaces=avatar.group.children.filter(c=>c.name==='body'||c.name.startsWith('clothes-'))
 function surface(x,y,z,items=surfaces){
   for(const item of items){
     const g=item.geometry,xyz=g.attributes.position.array,ind=g.index?.array
     if(!ind)continue
     const px=x/1000,py=y/1000
     for(let j=0;j<ind.length;j+=3){
       const a=ind[j]*3,b=ind[j+1]*3,c=ind[j+2]*3
       if(Math.min(xyz[a],xyz[b],xyz[c])>px||Math.max(xyz[a],xyz[b],xyz[c])<px||
          Math.min(xyz[a+1],xyz[b+1],xyz[c+1])>py||Math.max(xyz[a+1],xyz[b+1],xyz[c+1])<py)continue
       const ax=xyz[a]-xyz[c],bx=xyz[b]-xyz[c],ay=xyz[a+1]-xyz[c+1],by=xyz[b+1]-xyz[c+1]
       const det=ax*by-bx*ay;if(!det)continue
       const u=((px-xyz[c])*by-(py-xyz[c+1])*bx)/det,v=(ax*(py-xyz[c+1])-ay*(px-xyz[c]))/det
       if(u>=0&&v>=0&&u+v<=1)z=Math.max(z,1000*(u*xyz[a+2]+v*xyz[b+2]+(1-u-v)*xyz[c+2]))
     }
   }
   return z
 }
 let chains=0
 for(const e of jewels){
   if(/pendant|necklace|Cuban|choker/.test(e)){
     const chain=/Silver|Tennis/.test(e)?silver:e==='Velvet choker'?jet:gold
     const collar=e.includes('choker'), thick=collar?5:e.includes('Cuban')?3.6:1.45
     const y=P(805).y+17,a=P(797),width=(p.Model==='Man'?72:59),back=P(1032).z-11
     const drop=(e.includes('pendant')?102:collar?4:55)+chains++*19
     const path=seq(25,i=>{
        const t=i/12-1,x=t*(collar?width*.85:width),h=y-drop*(1-Math.pow(abs(t),1.25))
        return V(x,h,surface(x,h,25)+thick+2)
     })
     const wire=[...path,V(width+2,y,5),V(29,y+4,back),V(-29,y+4,back),V(-width-2,y,5)]
     rope(chest,chain,wire,thick,true)
     if(/necklace|choker/.test(e)&&!collar){
      const beads=new THREE.CatmullRomCurve3(wire,true),rad=e.includes('Pearl')?4.35:2.9
      for(const pt of beads.getSpacedPoints(Math.round(beads.getLength()/(rad*2.05))))bead(chest,e.includes('Pearl')?pearl:gem,pt,rad)
     }
     if(e.includes('pendant')){
       const charm=group(chest,path[12],[-.47,0,0])
       ring(charm,chain,V(0,-3,0),3.6,1.15)
       if(e.includes('Cross')){
         box(charm,chain,V(0,-20,0),4,29,3)
         box(charm,chain,V(0,-15,0),20,4,3)
       }else if(e.includes('moon')){
         ring(charm,silver,V(0,-17,0),9,2.8,[0,0,.73],4.83)
         stone(charm,gem,V(5,-17,0),3)
       }else if(e.includes('heart')){
         const heart=new THREE.Shape()
         heart.moveTo(0,-10);heart.bezierCurveTo(-11,2,-16,-15,0,-25);heart.bezierCurveTo(16,-15,11,2,0,-10)
         add(charm,new THREE.ExtrudeGeometry(heart,{depth:2,bevelSegments:2,bevelThickness:1,bevelSize:.6}),gold)
         stone(charm,ruby,V(0,-15,3),3.5)
       }else{
         bead(charm,gold,V(0,-19,0),10,13,4)
         bead(charm,ruby,V(0,-19,2),7.5,10,3)
       }
     }
   }else if(e==='Brooch'){
     const x=87,y=P(1399).y+30,anchor=group(chest,V(x,y,surface(x,y,80)+2))
     for(let i=0;i<7;i++)bead(anchor,gold,V(10*sin(i*.9),10*cos(i*.9),0),4,8,3,[0,0,-i*.9])
     stone(anchor,ruby,V(0,0,4),9)
   }else if(/ring|Watch|bracelet|bangle|cuff|Anklet/.test(e)&&!e.includes('earrings')){
     const s=/Watch|Signet|Anklet/.test(e)?'Left':'Right'
     const digit=e.includes('ring'),foot=e==='Anklet'
     const src=s+(digit?'HandRing1':foot?'Foot':'Hand'),dst=s+(digit?'HandRing2':foot?'Leg':'ForeArm')
     if(!bone(src)||!bone(dst))continue
     const start=joint(src),axis=joint(dst).sub(start).normalize()
     const holder=group(mount(digit?src:dst),start.addScaledVector(axis,digit?11:foot?39:e==='Watch'?38:e==='Gold cuff'?53:27))
     holder.quaternion.setFromUnitVectors(V(0,1,0),axis)
     const r=(digit?10:foot?42:34)*size
     if(e==='Watch'||e==='Gold cuff'){
       add(holder,new THREE.CylinderGeometry(r,r,21,36,1,true),e==='Watch'?jet:gold)
       for(const y of [-11,11])ring(holder,gold,V(0,y,0),r,1.8,[PI/2,0,0])
       if(e==='Watch'){
         bead(holder,gold,V(0,0,r),17,17,4);bead(holder,pearl,V(0,0,r+2),14,14,4)
         box(holder,jet,V(0,5,r+6),1.3,11,1)
         box(holder,jet,V(-4,-1,r+6),8,1.4,1)
       }
     }else{
       ring(holder,e.includes('Silver')?silver:gold,V(),r,2,[PI/2,0,0])
       if(e==='Signet ring')box(holder,gold,V(0,0,r),9,10,3)
       if(e==='Stacking rings')for(const y of [-5,5])ring(holder,silver,V(0,y,0),r,1.75,[PI/2,0,0])
       if(e==='Charm bracelet')for(let i=0;i<7;i++)stone(holder,i%2?gold:ruby,V(r*sin(i*.9),0,r*cos(i*.9)),6)
     }
   }
 }
 const hair=avatar.group.children.filter(c=>c.name.startsWith('hair-')&&!c.name.endsWith('-tips'))
 const skull=P(1008),midZ=(P(3750).z+P(5389).z)/2,hatSize=Math.max(.94,abs(skull.x)/69)
 const top=P(879).y
 if(p.Hats){
   const n=p.Hats,cap=/Cap|Newsboy/.test(n),wide=/Sunhat|Cowboy/.test(n),high=n==='Top hat',crown=n==='Crown'
   const hat=group(head,V(0,skull.y+4,midZ),[.025,0,n==='Beret'?-.2:0])
   hat.scale.set(hatSize,Math.max(.9,(top-skull.y)/68),hatSize*1.16)
   // Tuck hair into the cap in rest space, preserving each original buffer for removal.
   if(!crown)for(const proxy of hair){
     const attribute=proxy.geometry.attributes.position,src=attribute.array.slice()
     undoHair.push(()=>{attribute.array.set(src);attribute.needsUpdate=true})
     hat.updateMatrix()
     const inverse=hat.matrix.clone().invert(),pt=V()
     for(let i=0;i<attribute.count;i++){
       pt.fromBufferAttribute(attribute,i).multiplyScalar(1000).applyMatrix4(inverse)
       if(pt.y< -18)continue
       const weight=THREE.MathUtils.smoothstep(pt.y,-18,2)
       const projected=pt.clone();projected.y=Math.min(projected.y,67)
       const allowed=Math.sqrt(Math.max(0,75**2-Math.max(0,projected.y)**2))
       const k=Math.min(1,allowed/(Math.hypot(projected.x,projected.z)||1))
       projected.x*=k;projected.z*=k
       pt.lerp(projected,weight).applyMatrix4(hat.matrix).multiplyScalar(.001)
       attribute.setXYZ(i,pt.x,pt.y,pt.z)
     }
     attribute.needsUpdate=true
   }
   const body=n==='Sunhat'?mat('#dfbc78'):n==='Cowboy'?mat('#824326'):crown?gold:/Top hat|Fedora|Newsboy/.test(n)?jet:fabric
   const brim=wide?164:n==='Bucket'?119:110
   if(crown){
     add(hat,new THREE.CylinderGeometry(91,86,23,56,1,true),gold,V(0,21,0))
     for(let i=0;i<14;i++){
       const node=group(hat,V(89*sin(i*TAU/14),34,89*cos(i*TAU/14)),[0,i*TAU/14,0])
       const h=i%2?36:53
       add(node,new THREE.ConeGeometry(21,h,4),gold,V(0,h/2-3,0),[0,PI/2,0])
       stone(node,i%2?gem:ruby,V(0,0,8),8)
       bead(node,pearl,V(0,h-3,0),5)
     }
   }else if(/Beret|Cap|Newsboy|Beanie/.test(n)){
     const beret=n==='Beret',r=beret?106:n==='Newsboy'?96:89
     const dome=add(hat,new THREE.SphereGeometry(1,48,24,0,TAU,0,beret?2.34:PI/2),body,V(beret?9:0,beret?33:0,0))
     dome.scale.set(r,beret?49:89,r)
     if(cap)bead(hat,body,V(0,-2,83),73,4,48,[.13,0,0])
     if(n==='Beanie')add(hat,new THREE.CylinderGeometry(91,92,26,56,1,true),body,V(0,7,0))
     if(n==='Cap')for(let i=0;i<6;i++){
       const t=i*PI/3
       rope(hat,pearl,seq(15,j=>V(89.4*sin(j*.11)*sin(t),89.4*cos(j*.11),89.4*sin(j*.11)*cos(t))),.55)
     }
     bead(hat,body,V(beret?9:0,beret?83:90,0),6,4,6)
   }else{
     const h=high?146:90
     add(hat,new THREE.CylinderGeometry(high?90:77,89,h,56),body,V(0,h/2,0))
     const brimShape=new THREE.CylinderGeometry(brim,brim,4,72)
     const coords=brimShape.attributes.position
     for(let i=0;i<coords.count;i++)coords.setY(i,coords.getY(i)+(n==='Cowboy'?47*(coords.getX(i)/brim)**4:n==='Bucket'?-24*Math.hypot(coords.getX(i),coords.getZ(i))/brim:0))
     brimShape.computeVertexNormals()
     add(hat,brimShape,body,V())
     if(n==='Bucket')add(hat,new THREE.CylinderGeometry(86,119,28,64,1,true),body,V(0,-10,0))
     add(hat,new THREE.CylinderGeometry(89,91,17,56,1,true),n==='Sunhat'?fabric:gold,V(0,12,0))
   }
   ring(hat,crown?gold:body,V(0,crown?10:1,0),86,3.5,[PI/2,0,0])
 }
 for(const [idx,n] of pieces.entries()){
   if(/Tiara|Headband|Silk wrap/.test(n)){
     const tiara=n==='Tiara',band=group(head,V(0,skull.y-6,midZ))
     band.scale.set(hatSize,hatSize,hatSize*1.15)
     rope(band,tiara?gold:fabric,seq(32,i=>{
       const t=(i/31-.5)*PI
       return V(86*sin(t),tiara?20*cos(t):77*cos(t),tiara?89*cos(t):15)
     }),n==='Silk wrap'?14:tiara?2.4:6)
     if(tiara)for(let j=-4;j<5;j++){
       const t=j*.18
       const node=group(band,V(86*sin(t),20*cos(t),89*cos(t)),[0,t,0])
       const h=24-abs(j)*4
       stone(node,j===0?ruby:gem,V(0,h*.42,0),h*.4).scale.y=1.55
       bead(node,gold,V(0,h,0),1.6)
     }
     continue
   }
   if(n==='Scrunchie'){
     ring(head,fabric,V(0,skull.y-40,P(5389).z-2),27,11,[PI*.33,0,0]);continue
   }
   const s=idx===1?-1:1,x=s*61*hatSize,y=skull.y+14-(idx===2?36:0)
   const z=surface(x,y,midZ+31,hair)
   const clip=group(head,V(x,y,z+3),[0,.65*s,-s*.29])
   if(/Orchid|Rose/.test(n)){
     for(let j=0;j<11;j++){
       const a=TAU*j/7+.3,d=j>6?6:14
       bead(clip,n==='Rose'?ruby:pearl,V(d*sin(a),d*cos(a),j*.65),8,12,4,[.22,0,-a])
     }
     bead(clip,gold,V(0,0,9),5)
   }else if(/Velvet|Butterfly/.test(n)){
     for(const d of [-1,1]){
       bead(clip,fabric,V(d*15,5,0),17,9,6,[0,0,.41*d]);bead(clip,fabric,V(d*13,-8,0),14,7,6,[0,0,-.5*d])
       if(n==='Velvet ribbon')box(clip,fabric,V(d*9,-17,0),11,36,3,[0,0,.43*d])
     }
     bead(clip,gold,V(0,0,3),5,8,5)
   }else{
     box(clip,gold,V(),37,5,3)
     for(let j=-2;j<=2;j++){
       if(n==='Pearl pins')bead(clip,pearl,V(j*7,0,3),3.7)
       if(n==='Crystal comb')stone(clip,gem,V(j*7,3,2),5)
       if(/Claw|comb/.test(n))box(clip,gold,V(j*7,-7,0),2,16,3)
     }
   }
 }
 // Batch opaque shapes by bone and material. Jewelry remains rigid when posing.
 for(const [b,root] of mounted){
   if(!b||!root.children.length)continue
   const batches=new Map()
   root.scale.setScalar(1);root.updateMatrixWorld(true)
   root.traverse(m=>{
     if(!m.isMesh)return
     const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry
     if(g!==m.geometry)m.geometry.dispose()
     g.applyMatrix4(m.matrixWorld)
     if(!batches.has(m.material))batches.set(m.material,[])
     batches.get(m.material).push(g)
   })
   root.clear()
   for(const [material,geometries] of batches){
     const geo=geometries.length===1?geometries[0]:mergeGeometries(geometries)
     if(geometries.length>1)geometries.forEach(g=>g.dispose())
     root.add(new THREE.Mesh(geo,material))
   }
   root.scale.setScalar(.001)
   avatar.group.add(root);b.attach(root)
 }
 return ()=>{
    for(const [,root] of mounted){root.removeFromParent();root.traverse(o=>o.geometry?.dispose());root.clear()}
    materials.forEach(m=>m.dispose());undoHair.splice(0).forEach(f=>f())
 }
}
