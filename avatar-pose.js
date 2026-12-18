import * as T from 'three'

const vec=(...xyz)=>new T.Vector3(...xyz), quat=()=>new T.Quaternion()
const {sin,PI}=Math
const pos=b=>b.getWorldPosition(vec())
const orientation=b=>b.getWorldQuaternion(quat())
const difference=(a,b)=>a.clone().sub(b)

function frame(direction,side){
 const x=direction.clone().normalize(),z=vec().crossVectors(x,side).normalize()
 return quat().setFromRotationMatrix(new T.Matrix4().makeBasis(x,vec().crossVectors(z,x),z))
}

// Capture the real joint lengths, finger fan and elbow plane after each body reshape.
function measure(fig){
 const {bones,rest}=fig
 const arms=[1,-1].map(sign=>{
  const prefix=sign>0?'Left':'Right', joint=n=>bones[prefix+n]
  const upper=joint('Arm'),fore=joint('ForeArm'),wrist=joint('Hand')
  const U=difference(pos(fore),pos(upper)),F=difference(pos(wrist),pos(fore))
  const fingers=difference(pos(joint('HandMiddle1')),pos(wrist))
  const thumb=difference(pos(joint('HandIndex1')),pos(joint('HandPinky1')))
  const palm=vec().crossVectors(fingers,thumb).multiplyScalar(sign)
  palm.normalize()
  const digits=['Index','Middle','Ring','Pinky'].map(name=>[1,2,3].map(i=>{
    const b=joint('Hand'+name+i),inverse=orientation(b).invert()
    const direction=i===3?difference(pos(b),pos(b.parent)):difference(pos(joint('Hand'+name+(i+1))),pos(b))
    return {b,axis:direction.clone().cross(palm).normalize().applyQuaternion(inverse),
      bringIn:quat().setFromUnitVectors(direction.normalize(),fingers.clone().normalize()).multiply(orientation(b)).premultiply(inverse)}
  }))
  return {digits,prefix,sign,upper,fore,wrist,u:U.length(),f:F.length(),F:F.normalize(),
   shoulder:pos(upper),arm:frame(U,F).invert(),hand:frame(fingers,palm).invert(),
   qUpper:orientation(upper),qFore:orientation(fore),qWrist:orientation(wrist)}
 })
 return {rest,arms}
}

// Solve the elbow circle at the selected hand target. Rotate the upper arm in
// the bend plane, then let the forearm share the rotation needed at the wrist.
function aim(arm,target,pole,fingers,palm){
 const {upper,fore,wrist,u,f}=arm,from=pos(upper),delta=difference(target,from)
 const d=T.MathUtils.clamp(delta.length(),Math.abs(u-f)+.004,u+f-.002)
 const axis=delta.normalize(),along=(u*u+d*d-f*f)/(2*d)
 const perp=pole.addScaledVector(axis,-pole.dot(axis)).normalize()
 const a=axis.clone().multiplyScalar(along).addScaledVector(perp,Math.sqrt(Math.max(0,u*u-along*along)))
 const b=axis.clone().multiplyScalar(d).sub(a).normalize()
 const upperDelta=frame(a,b).multiply(arm.arm)
 const handDelta=frame(fingers,palm).multiply(arm.hand)
 const twist=quat().setFromUnitVectors(arm.F.clone().applyQuaternion(handDelta),b).multiply(handDelta)
 const lowerDelta=upperDelta.clone().slerp(twist,.47)
 const set=(bone,q,bind)=>bone.quaternion.copy(orientation(bone.parent)).invert().multiply(q).multiply(bind)
 set(upper,upperDelta,arm.qUpper);set(fore,lowerDelta,arm.qFore);set(wrist,handDelta,arm.qWrist)
}

export function updatePose(fig,time,pose='Relaxed stance',animated=true){
 const {avatar,bones,rest,p,index,stage}=fig
 const t=animated?time+index*2.43:0
 const breath=animated?sin(t*1.53+.16*sin(t*.43)):0,shift=animated?sin(t*.68):0
 const sway=animated?sin(t*.43+1.1):0
 const tick=(t+1.39)%8.63
 const blink=animated?T.MathUtils.smoothstep(1-Math.min(Math.abs(tick-.15),Math.abs(tick-4.2))/.126,0,1):0
 avatar.setExpression('eyeBlinkLeft',/Eyes closed|Wink/.test(p.Mood)?1:blink)
 avatar.setExpression('eyeBlinkRight',p.Mood==='Eyes closed'?1:blink)
 // Solve in unrotated rig space for identical gestures while the mirror is spun.
 stage.rotation.y=0
 const offset=stage.position.clone()
 const couple=Math.abs(offset.x)>.15, outer=couple?(index?1:-1):-1
 stage.position.set(0,0,0)
 for(const name in rest)bones[name].quaternion.copy(rest[name])
 stage.updateMatrixWorld(true)
 if(fig.gesture?.rest!==rest)fig.gesture=measure(fig)
 const rotate=(name,x,y,z)=>bones[name]?.quaternion.multiply(quat().setFromEuler(new T.Euler(x,y,z,'YXZ')))
 const turn=pose==='Profile left'?-1.44:pose==='Profile right'?1.44:pose==='Back to camera'?PI:pose==='Over shoulder'?1.87:pose==='Half turn'?.93:pose==='Shoulder forward'?.43:0
 const tilt=pose==='Looking down'?.27:/skyward|lifted/.test(pose)?-.24:/Shy|Bashful/.test(p.Mood)?.11:0
 const side=/sideways/.test(p.Mood)?-.31:/Distant|Thoughtful/.test(p.Mood)?.21:0
 const hip=pose==='Weight on left'?-.13:pose==='Weight on right'?.13:pose==='Hand on hip'?-.061:0
 const lean=pose==='Leaning forward'?.21:pose==='Leaning back'?-.14:pose==='Jogging'?.13:0
 // Bend each leg about the model's lateral axis, independent of the joint's bind rotation.
 const offsetJoint=(bone,x,z=0)=>{
   const parent=orientation(bone.parent)
   const q=quat().setFromEuler(new T.Euler(x,0,z,'ZXY'))
   bone.quaternion.premultiply(parent.clone().invert().multiply(q).multiply(parent))
 }
 for(const s of [-1,1]){
   const prefix=s===1?'Left':'Right',out=s===outer
   let upper=0,knee=0,ankle=0,wide=0
   if(pose==='Feet wide')wide=(couple?.06:.155)*s
   if(/stride|walk/.test(pose)){
     upper=s===outer?.21:-.28
     knee=s===outer?.11:.13
     ankle=-upper-knee+(out?.39:0)
   }
   if(pose==='One knee bent'&&out){upper=-.30;knee=.67;ankle=.05;wide=.065*s}
   if(pose==='Jogging'){upper=out?.26:-.75;knee=out?.99:.79;ankle=out?-.48:.18}
   if(pose==='Dance step'||pose==='Mid spin'||pose==='Ballet stretch'){
     if(out){upper=.18;knee=.48;ankle=.11;wide=.14*s}
   }
   if(pose==='Jumping'){upper=-.09;knee=out?.63:.45;ankle=.2;wide=.11*s}
   if(pose==='Tiptoes')ankle=.31
   if(upper||wide)offsetJoint(bones[prefix+'UpLeg'],upper,wide)
   if(knee)offsetJoint(bones[prefix+'Leg'],knee)
   if(ankle||wide)offsetJoint(bones[prefix+'Foot'],ankle,-wide)
 }
 rotate('Spine',lean*.42-breath*.009,shift*.026,hip*.58+.016*sway)
 rotate('Spine1',lean*.38-breath*.007,pose==='Over shoulder'?-.24:0,hip*.16)
 rotate('Spine2',lean*.20-breath*.01,pose==='Over shoulder'?-.19:.035+shift*.025,-hip*.54-.015*sway)
 rotate('Neck',tilt*.36-lean*.48,side*.35+shift*.035,.016*shift)
 rotate('Head',tilt*.64+.012*breath-lean*.33,side*.65+sway*.064-.04-(pose==='Over shoulder'?.82:pose==='Half turn'?.29:0),.032*shift+(/Wink|Curious|Playful/.test(p.Mood)?.135:-.024))

 for(const arm of fig.gesture.arms){
   const s=arm.sign,primary=s===outer,reach=arm.u+arm.f
   const center=pos(arm.upper),local=(x,y,z)=>vec(s*x,y,z)
   const point=(x,y,z)=>center.clone().addScaledVector(local(x,y,z),reach)
   const hand=(xyz,e,d,n)=>aim(arm,point(...xyz),local(...e),local(...d),local(...n))
   const curl=(value,straight=0)=>{
     arm.digits.forEach((digit,i)=>digit.forEach(({b,axis,bringIn},j)=>{
       if(j===0)b.quaternion.multiply(quat().slerp(bringIn,.44))
       const amount=i<straight?-.16:value
       b.quaternion.multiply(quat().setFromAxisAngle(axis,amount*[.63,1,.55][j]))
     }))
   }
   const hipHand=pose==='Both hands on hips'||/Hand on hip|Hand at waist/.test(pose)&&primary
   if(hipHand){
      const high=pose==='Hand at waist'
      hand([p.Model==='Man'?-.061:.019,high?-.45:-.59,p.Model==='Man'?.137:.245],[1,-.5,-.38],[-.59,-.67,.38],[-.57,.01,-1])
      curl(.012)
   }else if(pose==='Crossed arms'){
      hand([-.43,s>0?-.162:-.354,s>0?.54:.425],[.39,-1,.54],[-1,.18,-.22],[0,-.16,-1])
      curl(.36)
   }else if(/wave|Peace|Thumbs up/.test(pose)&&primary){
      const thumb=pose==='Thumbs up'
      if(thumb)hand([.06,-.15,.53],[.4,-1,.05],[-1,.22,.12],[0,-.1,-1]);else hand([.085,.155,.395],[.5,-1,.25],[.22*sin(t*5),1,.14],[0,-.16,1])
      if(thumb)curl(1.24)
      if(pose==='Peace sign')curl(1.32,2)
   }else if(/heart|Touching collar/.test(pose)&&primary&&pose!=='Hands forming heart'){
      hand([-.19,-.025,.345],[.79,-1,.12],[-.78,.56,-.12],[0,.03,-1]);curl(.05)
   }else if(/Arms overhead|Jumping/.test(pose)||pose==='Ballet stretch'&&primary){
      hand([-.04,.92,.145],[1,0,.01],[-.36,1,0],[0,0,1]);curl(.05)
   }else if(/Arms open|Mid spin|Dance step/.test(pose)||pose==='Ballet stretch'){
      hand([couple&&!primary?.08:.89,pose==='Mid spin'?-.08:-.29,couple&&!primary?.83:.24],[0,0,-1],[1,.04,.09],[0,.88,.23]);curl(.13)
   }else if(/Arms behind head/.test(pose)){
      hand([-.117,.377,-.197],[1,-.05,.18],[-1,-.11,-.07],[0,0,1]);curl(.25)
   }else if(pose==='Hands behind back'){
      hand([-.206,-.791,-.348],[1,0,-.3],[-1,-.38,-.06],[0,-.41,-1]);curl(.21)
   }else if(/pocket/.test(pose)&&(s===1||pose.startsWith('Both'))){
      hand([.017,-.638,.29],[.64,-.35,-1],[-.28,-1,-.19],[-.71,0,-1]);curl(.04)
   }else if(pose==='Hands clasped'||pose==='Hands forming heart'){
      const heart=pose==='Hands forming heart'
      hand([-.177,heart?-.092:-.622,.468+(heart?0:s*.05)],[.45,-1,.1],[-1,heart?.64:-.35,0],[0,-.57,-1])
      curl(heart?.65:.37)
   }else if(pose==='Palm up'&&primary){
      hand([.112,-.34,.534],[.11,-1,-.24],[.12,.05,1],[0,1,0]);curl(.19)
   }else if(pose==='Camera reach'&&primary){
      hand([-.14,-.02,.89],[.29,-1,0],[0,.44,1],[0,.9,-.36]);curl(.17)
   }else if(/Hand in hair|Salute|temple/.test(pose)&&primary||pose==='Hands framing face'){
      const high=pose==='Hand in hair'||pose==='Salute'
      hand([-.076,high?.338:.235,.321],[1,-.27,.31],[-.58,pose==='Salute'?.22:.75,-.21],[-1,-.41,-.59])
      curl(pose==='Finger to temple'?1:.17,pose==='Finger to temple'?1:0)
   }else if(/kiss|lips|smile/.test(pose)&&primary){
      hand([-.222,.222,.393],[.45,-1,.55],[-.57,.93,-.18],[0,-.08,-1])
      curl(pose==='Finger to lips'?.88:.095,pose==='Finger to lips'?1:0)
   }else if(pose==='Adjusting sleeve'){
      if(primary)hand([-.39,-.38,.51],[.4,-1,.61],[-1,.04,-.25],[0,-.27,-1])
      else hand([-.14,-.4,.43],[.43,-1,.21],[-.34,.36,.84],[-.67,0,-.23])
      curl(.26)
   }else if(/Jogging|walk|stride/.test(pose)){
      const forward=primary
      hand([.116,forward?(pose==='Jogging'?-.15:-.72):-.796,forward?.51:-.34],[.28,-1,-.32],[0,-.55,1],[-1,0,-.12])
      curl(pose==='Jogging'?1:.23)
   }else{
      const relax=.153+.013*breath
      hand([relax,-.95,.085+.026*shift],[.44,-.12,-1],[-.104,-1,.21],[-1,.05,-.14])
      curl(.18+.037*shift)
   }
 }
 stage.position.copy(offset)
 stage.rotation.y=fig.spin+turn+(index?.11:-.085)
}

