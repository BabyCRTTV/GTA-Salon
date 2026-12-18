import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Dimensions below are in proportion to the model's standing height. Each
// piece has a complete strap or harness, so changing a gesture leaves hands free.
const shapes={
 'Clutch':[.134,.071,.026,.588,'#371d30'],
 'Baguette':[.156,.068,.042,.601,'#933144'],
 'Tote':[.164,.159,.055,.561,'#a05a36'],
 'Crossbody':[.121,.087,.048,.561,'#5c293f'],
 'Backpack':[.163,.194,.079,.631,'#263e50'],
 'Satchel':[.155,.115,.05,.568,'#874a2c'],
 'Bucket':[.117,.13,.111,.567,'#7b2337'],
 'Belt bag':[.141,.068,.046,.552,'#1c1a29'],
 'Straw bag':[.162,.131,.049,.569,'#dbad69'],
 'Duffel':[.196,.119,.108,.537,'#313140']
}
export function bags(avatar,p,palette={}){
 const id=p.Bags
 if(!Object.hasOwn(shapes,id))return ()=>{}
 const [w,h,d,y,color]=shapes[id]
 const pack=id==='Backpack',belt=id==='Belt bag',bucket=id==='Bucket',sport=id==='Duffel'
 const chain=id==='Clutch'||id==='Baguette',cross=id==='Crossbody'||id==='Satchel'||sport
 const bone=avatar.bones.find(b=>b.name.split(':').pop()===(belt?'Spine':'Spine2'))
 if(!bone)return ()=>{}
 const V=(...xyz)=>new T.Vector3(...xyz),root=new T.Group(),parts=new Map()
 const base=new T.Color(p.SecondHex||palette[p.Second]||color)
 const material=(color,roughness=.52,metalness=.04)=>{
   const m=new T.MeshStandardMaterial({color,roughness,metalness,emissive:color,emissiveIntensity:.05+.17*metalness})
   parts.set(m,[])
   return m
 }
 const leather=material(base,id==='Straw bag'?.88:.41)
 const binding=material(base.clone().multiplyScalar(.48))
 const top=material(base.clone().multiplyScalar(1.29))
 const metal=material(p.AccentHex||palette[p.Accent]||'#ffcc78',.24,.57)
 function add(geo,mat,x=0,y=0,z=0,rot=0){
   if(rot)geo.rotateZ(rot)
   geo.translate(x,y,z)
   let g=geo
   if(geo.index){g=geo.toNonIndexed();geo.dispose()}
   parts.get(mat).push(g)
 }
 function box(m,a,b,c,x,y,z,r=.004){
   add(new RoundedBoxGeometry(a,b,c,2,r),m,x,y,z)
 }
 function band(m,pts,r){
   const path=new T.CatmullRomCurve3(pts.map(t=>V(...t)))
   add(new T.TubeGeometry(path,Math.max(16,pts.length*4),r,7,false),m)
 }
 const x=pack?0:belt?.023:sport?.093:.083
 const z=pack?-.085-d/2:.097+d/2
 const f=z+d/2,cap=y+h/2
 const loop=(x,y,z,r=.009)=>add(new T.TorusGeometry(r,.00168,6,20),metal,x,y,z)
 if(pack){
   box(leather,w,h,d,0,y,z,.024)
   box(top,w*.82,h*.40,.025,0,y-.04,z-d/2,.012)
   box(metal,w*.65,.003,.002,0,y-.022,z-d/2-.013)
   band(binding,[[-.027,cap,z],[0,cap+.019,z],[.027,cap,z]],.005)
   for(const s of [-1,1]){
     band(binding,[[s*.045,cap-.015,z],[s*.064,.764,-.041],[s*.069,.787,.018],[s*.077,.753,.078],[s*.079,.68,.104],[s*.095,.621,.076],[s*.115,.574,.026],[s*.069,.546,z]],.011)
     box(metal,.023,.013,.008,s*.079,.678,.114)
   }
 }else{
   if(belt){
     const pts=Array.from({length:35},(_,i)=>{
       const a=(i-17)*Math.PI/17
       return [.116*Math.sin(a),y,.093*Math.cos(a)+.014]
     })
     band(binding,pts,.01)
   }else{
     const shoulder=cross?-.069:.074
     const far=x-w*.39,near=x+w*.39
     const r=chain?.0027:sport?.008:.006
     band(chain?metal:binding,[[far,cap,z],[.54*far+.46*shoulder,(cap+.766)*.5,.122],[shoulder,.745,.086],[shoulder,.78,.04],[shoulder,.778,-.025],
       [shoulder,.719,-.077],[cross?.057:.092,.624,-.092],[.119,.595,-.034],[near+.003,cap+.017,.067],[near,cap,z]],r)
     for(const a of [far,near])loop(a,cap,z,.007)
   }
   if(bucket){
     add(new T.CylinderGeometry(w*.51,w*.41,h,36),leather,x,y,z)
     add(new T.CylinderGeometry(w*.516,w*.512,.007,36),binding,x,cap-.004,z)
     for(let i=-2;i<=2;i++)loop(x+i*.02,cap-.025,z+Math.sqrt(.054**2-(i*.02)**2),.0035)
     for(const a of [-1,1])band(metal,[[x,cap-.025,f],[x+.007*a,y,f],[x+.009*a,y-.029,f]],.0017)
   }else{
     box(leather,w,h,d,x,y,z,sport?.039:.012)
     if(id==='Straw bag')for(let i=1;i<16;i++)box(top,w-.007,.003,.002,x,y+h*(i/16-.5),f)
     if(id==='Tote'||id==='Straw bag'||sport){
       for(const s of [-1,1]){
         box(binding,.01,h*.8,.004,x+s*w*.29,y,f)
         box(metal,.006,.006,.003,x+s*w*.29,cap-.017,f+.003)
       }
       band(binding,[[x-w*.29,cap-.021,f],[x-w*.21,cap+.035,z],[x,cap+.05,z],[x+w*.21,cap+.035,z],[x+w*.29,cap-.021,f]],.005)
     }else if(belt){
       box(top,w*.88,h*.6,.012,x,y,f,.005)
       box(metal,w*.73,.002,.002,x,y+.008,f+.006)
       box(metal,.005,.017,.004,x+w*.32,y+.001,f+.008)
     }else{
       box(binding,w*.994,h*.51,.009,x,y+h*.21,f)
       box(top,w*.997,h*.484,.01,x,y+h*.23,f+.001)
       box(metal,.024,.016,.005,x,y,f+.008)
       box(binding,.014,.007,.004,x,y,f+.011)
       if(id==='Satchel')for(const s of [-1,1]){
         box(binding,.011,h*.75,.007,x+s*w*.32,y+.003,f+.006)
         box(metal,.016,.01,.007,x+s*w*.32,y-.013,f+.011)
       }
     }
   }
 }
 for(const [mat,geometries] of parts){
   if(!geometries.length)continue
   const merged=mergeGeometries(geometries)
   geometries.forEach(g=>g.dispose())
   root.add(new T.Mesh(merged,mat))
 }
 root.name='salon-bag'
 root.scale.setScalar(avatar.metrics().height)
 avatar.group.add(root)
 avatar.group.updateWorldMatrix(true,true)
 bone.attach(root)
 return ()=>{
   root.removeFromParent()
   for(const part of root.children)part.geometry.dispose()
   for(const mat of parts.keys())mat.dispose()
   root.clear()
 }
}
