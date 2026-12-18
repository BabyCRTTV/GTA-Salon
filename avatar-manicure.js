import * as T from 'three'

// Bind a macro camera to the active hand. Use the disposer immediately after
// renderer.render so a stationary pose, other views and the original rig are intact.
export function manicure(figure,camera){
 const bones=figure?.bones
 if(!bones?.RightHand||!bones.RightHandIndex3||!bones.RightHandMiddle3||!bones.RightHandPinky3)return
 const {stage,rest}=figure
 const position=camera.position.clone(),up=camera.up.clone(),rotation=camera.quaternion.clone(),far=camera.far
 const changed=[]
 function save(obj){changed.push([obj,obj.quaternion.clone()])}
 // Clear the partner from this frame only, even if they stand in front of the hand.
 const hidden=stage.parent.children.filter(group=>group!==stage&&group.isGroup&&group.visible)
 for(const group of hidden)group.visible=false
 // Use the open bind-pose arm for a clear view regardless of the scene pose.
 save(stage)
 const turn=Math.sin(figure.spin||0)
 stage.rotation.y=.41+turn*.36
 for(const name of ['RightArm','RightForeArm','RightHand']){
  if(!bones[name]||!rest[name])continue
  save(bones[name])
  bones[name].quaternion.copy(rest[name])
 }
 // Spread the roll along each outside digit so both side nails face the lens.
 for(const [name,roll] of [['Thumb',.36],['Pinky',-.18]]){
  for(let i=1;i<=3;i++){
   const joint=bones['RightHand'+name+i]
   if(!joint)continue
   save(joint)
   const axis=joint.children[0]?.position.clone().normalize()||new T.Vector3(0,1,0)
   joint.rotateOnAxis(axis,roll)
  }
 }
 stage.updateMatrixWorld(true)
 const pos=name=>new T.Vector3().setFromMatrixPosition(bones['RightHand'+name].matrixWorld)
 const index=pos('Index3'),little=pos('Pinky3'),middle=pos('Middle3'),wrist=pos('')
 const scale=index.distanceTo(little)/.08171
 const vertical=wrist.clone().sub(middle).normalize()
 const side=index.clone().sub(little).normalize()
 const normal=side.clone().cross(vertical).normalize()
 normal.addScaledVector(side,.27+.11*turn).addScaledVector(vertical,-.25).normalize()
 const wide=T.MathUtils.smoothstep(camera.aspect,.84,1.4)
 const target=index.clone().lerp(little,.5).lerp(wrist,.16)
 target.addScaledVector(side,.013*scale).addScaledVector(vertical,-.015*scale)
 const height=scale*Math.max(.171,.149/camera.aspect)
 const distance=height/(2*Math.tan(camera.fov*Math.PI/360))
 camera.position.copy(target).addScaledVector(normal,distance)
 camera.up.copy(vertical)
 camera.lookAt(target)
 camera.rotateZ(-.33+.21*wide)
 // Exclude the outfit beyond the wrist to cleanly isolate the polish.
 camera.far=distance+.083*scale
 camera.updateProjectionMatrix()
 return ()=>{
  for(const [obj,q] of changed)obj.quaternion.copy(q)
  for(const group of hidden)group.visible=true
  camera.position.copy(position);camera.up.copy(up);camera.quaternion.copy(rotation)
  camera.far=far
  camera.updateProjectionMatrix()
 }
}
