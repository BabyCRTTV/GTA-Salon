import * as T from 'three';import {manicure} from './avatar-manicure.js';import {HumanAvatar,warmHumanPackage} from 'humanforge/human';import {loadRig,config,dyeHair,expression} from './avatar-core.js';import {updatePose} from './avatar-pose.js';import {accessories} from './avatar-accessories.js';import {cosmetics} from './avatar-cosmetics.js';import {bags} from './avatar-bags.js';import {fabric} from './avatar-wardrobe.js';

// Each model's root remains in bind space. Only the surrounding stage translates or turns.
window.buildFittingRoom=async function(el,options){
 const renderer=new T.WebGLRenderer({canvas:el,alpha:true,antialias:true,powerPreference:'high-performance'})
 renderer.outputColorSpace=T.SRGBColorSpace
 renderer.setClearColor(0,0)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.02,30)
 const key=new T.DirectionalLight(),fill=new T.DirectionalLight(),edge=new T.DirectionalLight(),ambient=new T.HemisphereLight(0xfffaf5,0xffced9,1)
 key.position.set(2.9,3.4,3);fill.position.set(-3,1.2,1.8);edge.position.set(-1.9,2,-1.8)
 scene.add(ambient,key,fill,edge)
 const lightColors=[
 [0xfff4eb,0xffecfa,0xffc585,2.36,.83,3.65,1.06],
 [0xffc58d,0xffd5cf,0xff8e35,2,1,4,1.15],
 [0xff5dc6,0x4fb9ff,0x44e9ff,2.9,2.35,4.7,.67],
 [0xffba6f,0xf47544,0xff9023,1.85,.72,2.45,.82],
 [0xc1d7ff,0x8472ff,0x38afff,1.45,.8,3.3,.7],
 [0xb1cffe,0x946997,0xcdfcff,1.63,.67,4.5,.73],
 [0xffc5d9,0xffd9bf,0x96edff,1.7,1.4,3,1.43],
 [0xffffff,0xe7f7ff,0xffffff,2.2,1.26,3,1.22],
 [0xffab87,0xfe98af,0xff315d,1.65,1,3.7,1.13],
 [0xb4deff,0x747eff,0xffb99c,1.5,.88,3.3,.94]]
 const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
 const software=debug&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
 const shadows=!matchMedia('(pointer:coarse)').matches&&!software
 if(shadows){
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  key.castShadow=true
  key.shadow.normalBias=.0012;key.shadow.bias=-.00017
  key.shadow.mapSize.set(1024,1024)
  Object.assign(key.shadow.camera,{near:.4,far:8})
  scene.add(key.target)
 }
 let activeWho=0
 const rig=await loadRig(),figures=[],reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let request=0,last=0,w=0,h=0,dirty=true,drag,angle=0,goal=0,span=.82,target=.82,center=1.32,focus=1.32,mode='Auto',settings,paused=false,clock=0,revision=0,chain=Promise.resolve(),initial=true
 function retire(fig){fig.release?.();fig.stage.removeFromParent();fig.avatar.dispose();fig.avatar.skeleton.dispose()}
 async function updateFig(p,index,cfg){
  let fig=figures[index]
  if(!fig){
   const avatar=new HumanAvatar(rig),stage=new T.Group()
   stage.add(avatar.group);scene.add(stage);stage.visible=false
   fig=figures[index]={avatar,stage,index,spin:0}
  }
  const avatar=fig.avatar,style=JSON.stringify(p)
  if(style===fig.style)return
  const newModel=JSON.stringify(cfg),same=fig.geometry===newModel
  fig.release?.();fig.release=null
  if(!same){
   await avatar.setConfig(cfg)
   if(!avatar.group.getObjectByName('clothes-'+cfg.clothes[0]))throw Error('Missing garment')
   fig.geometry=newModel
   const pos=avatar.body.geometry.attributes.position
   fig.height=0
   for(let i=0;i<pos.count;i++)fig.height=Math.max(fig.height,pos.getY(i))
   fig.bones={};fig.rest={}
   for(const bone of avatar.bones){
    const id=bone.name.split(':').pop()
    fig.bones[id]=bone;fig.rest[id]=bone.quaternion.clone()
   }
  }
  for(const [id,b] of Object.entries(fig.bones))b.quaternion.copy(fig.rest[id])
  fig.stage.position.set(0,0,0);fig.stage.rotation.set(0,0,0);fig.stage.updateMatrixWorld(true)
  expression(avatar,p)
  dyeHair(avatar,p,cfg,options)
  const cleaners=[cosmetics(avatar,p,options.palette),fabric(avatar,p,options.palette),accessories(avatar,p,options.palette),bags(avatar,p,options.palette)]
  fig.release=()=>cleaners.forEach(f=>f?.())
  avatar.group.traverse(m=>{
   if(!m.isMesh)return
   const name=m.name
   if(name.startsWith('eyes-')){
    m.material.roughness=.21
    m.material.envMapIntensity=.7
   }
   if(shadows){
    m.castShadow=!m.userData.softPass&&/^(body|hair-|clothes-)/.test(name)
    m.receiveShadow=!m.userData.softPass&&!name.startsWith('eyes-')
   }
  })
  fig.p=p;fig.style=style;fig.stage.visible=true
 }
 function frame(){
  if(!settings||!figures.length)return
  const height=Math.max(...figures.map(f=>f.height))
  const crop=mode==='Auto'?settings.scene.Framing:mode
  const full=crop==='Full body',headroom=/Arms overhead|Ballet stretch|Jumping/.test(settings.scene.Pose)?.32:0
  const level=full?height+.27+headroom:crop==='Close-up'?.46:.83+headroom
  if(shadows){
   const radius=figures.length>1||full?1.17:crop==='Close-up'?.38:.65
   key.target.position.set(0,height-(full?.85:crop==='Close-up'?.15:.35),0)
   Object.assign(key.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius})
   key.shadow.camera.updateProjectionMatrix()
  }
  const minWidth=figures.length>1?(crop==='Close-up'?.87:1.23):(crop==='Full body'?.84:crop==='Close-up'?.31:.48)
  const pair=figures.length>1,pose=settings.scene.Pose
  const reach=/Arms open|Mid spin|Dance step|Ballet stretch/.test(pose)?(pair?2.3:1.68):/Small wave|Peace sign|Thumbs up/.test(pose)&&pair?1.84:minWidth
  target=Math.max(level,(crop==='Close-up'?minWidth:reach)/camera.aspect)
  focus=height-level*.5+(full?.080:crop==='Close-up'?.078:.10)+(crop!=='Close-up'?headroom:0)
  if(initial||reduced.matches){center=focus;span=target}
  figures.forEach(f=>{
   f.stage.position.x=figures.length===1?0:(f.index?1:-1)*(crop==='Close-up'?.226:.327)
   f.stage.position.y=crop==='Full body'?0:height-f.height
  })
 }
 function resize(){
  const width=el.clientWidth,height=el.clientHeight
  if(!width||!height||w===width&&h===height)return
  w=width;h=height
  const scale=Math.min(2.8,Math.max(software?1:1.35,devicePixelRatio||1),Math.sqrt(1600000/(w*h)))
  renderer.setSize(Math.round(w*scale),Math.round(h*scale),false)
  camera.aspect=w/h;camera.updateProjectionMatrix();frame();dirty=true
 }
 function draw(){
  for(const f of figures){
   f.spin=angle
   updatePose(f,clock,settings.scene.Pose,!reduced.matches)
  }
  camera.position.set(0,center,span/(2*Math.tan(camera.fov*Math.PI/360))+.065)
  const restore=mode==='Nails'?manicure(figures[activeWho]||figures[0],camera):null
  try{renderer.render(scene,camera)}finally{restore?.()}
 }
 function loop(now){
  request=0
  if(paused||!el.isConnected||document.hidden||!settings||!el.clientHeight)return
  const elapsed=now-last
  if(!dirty&&elapsed<(software?82:16)){request=requestAnimationFrame(loop);return}
  const dt=Math.min(.07,elapsed*.001)
  clock+=dt;last=now;resize()
  const amt=reduced.matches?1:1-Math.exp(-dt*13)
  angle+=(goal-angle)*amt;span+=(target-span)*amt;center+=(focus-center)*amt
  if(!el.parentElement.querySelector('#previous')&&!document.querySelector('dialog[open]')){
   try{draw()}catch(error){options.fallback(error);return}
  }
  initial=false;dirty=false
  if(!reduced.matches)request=requestAnimationFrame(loop)
 }
 function wake(){
  dirty=true
  if(!paused&&!request&&el.isConnected&&!document.hidden)request=requestAnimationFrame(loop)
 }
 const observer=new ResizeObserver(()=>{resize();wake()})
 observer.observe(el)
 document.addEventListener('visibilitychange',wake)
 reduced.addEventListener('change',wake)
 function update(state,view,who=0){
  const rev=++revision
  const participants=state.people.slice(0,state.couple?2:1)
  const configs=participants.map(p=>config(p,options))
  const warm=Promise.all(configs.map(c=>warmHumanPackage(rig,{config:c,textureSize:'2k'})))
  return warm.then(()=>{
   if(rev!==revision)return
   chain=chain.catch(()=>{}).then(async()=>{
    if(rev!==revision)return
    const reset=!settings||settings.couple!==state.couple||settings.people[0].Model!==participants[0].Model
    while(figures.length>participants.length)retire(figures.pop())
    await Promise.all(participants.map((p,i)=>updateFig(p,i,configs[i])))
    settings=state;mode=view;activeWho=who
    if(reset)goal=angle=0
    const [k,f,e,ki,fi,ei,ai]=lightColors[options.lights.indexOf(state.scene.Lighting)]||lightColors[0]
    key.color.setHex(k);fill.color.setHex(f);edge.color.setHex(e)
    key.intensity=ki;fill.intensity=fi;edge.intensity=ei;ambient.intensity=ai
    resize();frame()
    if(el.clientHeight&&!paused){initial=false}
    wake()
   })
   return chain
  })
 }
 el.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;el.setPointerCapture(e.pointerId);drag={start:e.clientX,angle:goal};el.classList.add('turning')})
 el.addEventListener('pointermove',e=>{if(!drag||!el.hasPointerCapture(e.pointerId))return;goal=drag.angle+(e.clientX-drag.start)*5.4/Math.max(w,150);wake()})
 el.addEventListener('lostpointercapture',()=>{drag=null;el.classList.remove('turning')})
 function turn(by){
  goal=by===0?Math.round(angle/(Math.PI*2))*Math.PI*2:goal+by
  wake()
 }
 el.ondblclick=()=>turn(0)
 el.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){turn(e.key==='ArrowLeft'?-.3:.3);e.preventDefault()}if(e.key==='Home')turn(0)}
 el.addEventListener('webglcontextlost',e=>{e.preventDefault();options.fallback()})
 return {update,turn,setView(v){mode=v;frame();wake()},pause(){paused=true;cancelAnimationFrame(request);request=0},resume(){paused=false;wake()}}
}
