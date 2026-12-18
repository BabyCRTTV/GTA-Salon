import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createWalk } from './walk.js'

const metres = ([x,y,z]) => new THREE.Vector3(y/100,z/100,-x/100)
const clamp = THREE.MathUtils.clamp
const screenVertex = `
  varying vec2 vUv;
  void main(){
    vUv=uv;
    gl_Position=vec4(position.xy,0.0,1.0);
  }
`

// Reuse one geometry pass for the image, ambient contact shading and soft neon bloom.
function finishing(renderer, camera, scene) {
  const hdr=renderer.extensions.has('EXT_color_buffer_float')
  const targetOptions={type:hdr?THREE.HalfFloatType:THREE.UnsignedByteType,depthBuffer:false}
  const depth=new THREE.DepthTexture(1,1,THREE.UnsignedIntType)
  const image=new THREE.WebGLRenderTarget(1,1,{...targetOptions,depthBuffer:true,depthTexture:depth})
  const gl=renderer.getContext()
  const samples=gl.getInternalformatParameter(gl.RENDERBUFFER,hdr?gl.RGBA16F:gl.RGBA8,gl.SAMPLES)
  const maxSamples=Math.max(0,...(samples||[]))
  const levels=[2,4,8,16].map(()=>new THREE.WebGLRenderTarget(1,1,targetOptions))
  const flat=new THREE.OrthographicCamera(-1,1,1,-1,0,2)
  const pass=(uniforms,fragmentShader)=>new THREE.ShaderMaterial({
    uniforms,vertexShader:screenVertex,fragmentShader,depthWrite:false,depthTest:false
  })
  const spread=pass({
    source:{value:null},
    pixel:{value:new THREE.Vector2()},
    threshold:{value:0}
  },`
    uniform sampler2D source;
    uniform vec2 pixel;
    uniform float threshold;
    varying vec2 vUv;
    vec3 tap(vec2 offset){
      vec3 v=texture2D(source,vUv+pixel*offset).rgb;
      float energy=max(v.r,max(v.g,v.b));
      return min(v,vec3(4.0))*smoothstep(threshold*.48,threshold+.01,energy);
    }
    void main(){
      vec3 color=tap(vec2(0.0))*4.0;
      color+=tap(vec2(-1.0,1.0))+tap(vec2(1.0,-1.0));
      color+=tap(vec2(-1.0,-1.0))+tap(vec2(1.0,1.0));
      gl_FragColor=vec4(color*.125,1.0);
    }
  `)
  const compose=pass({
    source:{value:image.texture}, depth:{value:depth},
    bloomA:{value:levels[1].texture}, bloomB:{value:levels[2].texture}, bloomC:{value:levels[3].texture},
    pixel:{value:new THREE.Vector2()}, limits:{value:new THREE.Vector2(camera.near,camera.far)},
    occlusion:{value:true}
  },`
    varying vec2 vUv;
    uniform sampler2D source,depth,bloomA,bloomB,bloomC;
    uniform vec2 pixel, limits;
    uniform bool occlusion;
    float rangeAt(vec2 uv){
      float d=texture2D(depth,uv).x;
      return limits.x*limits.y/(limits.y-d*(limits.y-limits.x));
    }
    float shadow(vec2 offset,float z){
      float delta=z-rangeAt(vUv+offset);
      return clamp((delta-.012)*22.0,-1.,1.)*(1.-smoothstep(.08,.46,abs(delta)));
    }
    float contact(vec2 offset,float z){
      return clamp(shadow(offset,z)+shadow(-offset,z),0.,1.);
    }
    void main(){
      vec3 color=texture2D(source,vUv).rgb;
      if(occlusion){
        float z=rangeAt(vUv);
        vec2 p=pixel*clamp(20./z,2.,13.);
        float ao=contact(vec2(p.x,0.),z)+contact(vec2(0.,p.y),z);
        ao+=contact(p*vec2(.65,.65),z)+contact(p*vec2(.65,-.65),z);
        ao+=contact(p*vec2(.18,.36),z)+contact(p*vec2(.36,-.18),z);
        color*=1.-.062*ao;
      }
      vec3 glow=texture2D(bloomA,vUv).rgb*.065+
        texture2D(bloomB,vUv).rgb*.103+texture2D(bloomC,vUv).rgb*.166;
      vec2 cent=vUv-.5;
      color=color*(1.-.52*dot(cent,cent))+glow;
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `)
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(2,2),spread)
  screen.frustumCulled=false
  function size(w,h,quality){
    image.samples=quality>.9?Math.min(maxSamples,window.matchMedia('(pointer:coarse)').matches?2:4):0
    image.setSize(w,h)
    levels.forEach((level,i)=>level.setSize(Math.max(1,w>>(i+1)),Math.max(1,h>>(i+1))))
    compose.uniforms.pixel.value.set(1/w,1/h)
    compose.uniforms.occlusion.value=quality>.59
  }
  function draw() {
    renderer.setRenderTarget(image)
    renderer.render(scene,camera)
    screen.material=spread
    let previous=image
    for (const [i,level] of levels.entries()) {
      spread.uniforms.source.value=previous.texture
      spread.uniforms.pixel.value.set(1/previous.width,1/previous.height).multiplyScalar(i?1.5:.68)
      spread.uniforms.threshold.value=i?0:hdr?1.14:.87
      renderer.setRenderTarget(level)
      renderer.render(screen,flat)
      previous=level
    }
    screen.material=compose
    renderer.setRenderTarget(null)
    renderer.render(screen,flat)
  }
  return {size,draw}
}

function illuminate(scene,renderer,world) {
  scene.background=new THREE.Color(0xf59482)
  scene.add(new THREE.HemisphereLight(0xffe2ef,0x92506e,1.27))
  const key=new THREE.DirectionalLight(0xffc187,1.08)
  key.position.set(-4,4.2,-9)
  scene.add(key)
  const fill=new THREE.DirectionalLight(0xdacaff,.73)
  fill.position.set(3,4.2,7.4)
  scene.add(fill)
  for(const sign of [-1,1]){
    const front=new THREE.PointLight(sign<0?0xffc8aa:0xffbad6,8.5,7.9,1.7)
    front.position.set(sign*2.85,3.14,4.51)
    scene.add(front)
  }
  // Distribute the strongest bulbs over the room instead of evaluating every fixture per pixel.
  const candidates=(world.lights||[]).map(l=>({...l,pos:metres(l.position)}))
  const chosen=[]
  while (candidates.length && chosen.length<9) {
    const score=bulb=>bulb.intensity*Math.min(4,...chosen.map(other=>other.pos.distanceTo(bulb.pos)))
    candidates.sort((a,b)=>score(b)-score(a))
    const light=candidates.shift()
    chosen.push(light)
    const point=new THREE.PointLight(new THREE.Color().fromArray(light.color),
      light.intensity/145,light.radius*.011,1.85)
    point.position.copy(light.pos)
    scene.add(point)
  }
  const rim=new THREE.PointLight(0xea55af,13,9,1.8)
  rim.position.set(0,3.15,6.8)
  scene.add(rim)
  if (renderer.extensions.has('EXT_color_buffer_float')) {
    // Capture the actual sunset, salon and ceiling rings just once for brass and glass.
    const cube=new THREE.WebGLCubeRenderTarget(256,{type:THREE.HalfFloatType})
    const probe=new THREE.CubeCamera(.13,110,cube)
    probe.position.set(0,1.8,0)
    probe.update(renderer,scene)
    const pmrem=new THREE.PMREMGenerator(renderer)
    scene.environment=pmrem.fromCubemap(cube.texture).texture
    scene.environmentIntensity=.84
    pmrem.dispose()
    cube.dispose()
  }
}

// The painter's original pixels stay in the vault. The display only consumes a texture.
function runway(scene,spec,invalidate){
  if (!spec) return ()=>{}
  const surface=new THREE.Mesh(new THREE.PlaneGeometry(1,1),
    new THREE.MeshBasicMaterial({toneMapped:false}))
  surface.position.copy(metres(spec.position))
  surface.position.z-=.008
  surface.rotation.y=Math.PI
  surface.visible=false
  scene.add(surface)
  const loader=new THREE.TextureLoader()
  let sequence=0
  return async url=>{
    const turn=++sequence
    if (!url) {
      surface.visible=false
      surface.material.map?.dispose()
      surface.material.map=null
      invalidate()
      return
    }
    let texture
    try {texture=await loader.loadAsync(url)} catch {return false}
    if(turn!==sequence){texture.dispose();return false}
    texture.colorSpace=THREE.SRGBColorSpace
    texture.anisotropy=4
    const {width,height}=texture.image
    const scale=Math.min(spec.width/width,spec.height/height)/100
    surface.scale.set(width*scale,height*scale,1)
    surface.material.map?.dispose()
    surface.material.map=texture
    surface.material.needsUpdate=true
    surface.visible=true
    invalidate()
    return true
  }
}

window.openFloor=async function openFloor(canvas,world,visit,hud) {
  const renderer=new THREE.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false})
  renderer.outputColorSpace=THREE.SRGBColorSpace
  renderer.toneMapping=THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.03
  const scene=new THREE.Scene()
  const camera=new THREE.PerspectiveCamera(65,1,.04,150)
  const data=await window.salonGLB()
  const glb=await new GLTFLoader().parseAsync(data,'')
  scene.add(glb.scene)
  illuminate(scene,renderer,world)
  const finish=finishing(renderer,camera,scene)
  const lightRig=scene.children.filter(o=>o.isLight).map(o=>[o,o.color.clone()])
  const strips=new Map()
  scene.traverse(obj=>{
    const mat=obj.material
    if(mat?.emissive&&['Neon','CeilingCove','Light','Amber'].includes(mat.name))strips.set(mat,mat.emissive.clone())
  })
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
  let look=0, blend=null
  function light(){
    look=(look+1)%3
    const changes=[]
    lightRig.forEach(([obj,base],i)=>{
      const end=base.clone()
      if(look===1)end.setHex(i%2?0x666aff:0xff3b93)
      if(look===2)end.setHex(i%2?0xffce8d:0xffa966)
      changes.push([obj.color,obj.color.clone(),end])
    })
    strips.forEach((base,m)=>{
      const end=base.clone()
      if(look===1)end.setHex(m.name==='Neon'?0x22e6ff:0xff409c)
      if(look===2)end.setHex(m.name==='Neon'?0xff7852:0xffcf7d)
      changes.push([m.emissive,m.emissive.clone(),end])
    })
    blend={changes,from:scene.environmentIntensity,to:[.84,.4,.84][look],time:0}
    dirty=true
    return ['Studio lights','Neon night','Golden glow'][look]
  }
  function crossfade(dt){
    if(!blend)return
    blend.time+=Math.min(dt,.23)
    const t=reduced.matches?1:clamp(blend.time/.62,0,1)
    const f=t*t*(3-2*t)
    for(const [color,from,to] of blend.changes)color.lerpColors(from,to,f)
    scene.environmentIntensity=THREE.MathUtils.lerp(blend.from,blend.to,f)
    if(t>=1)blend=null
    dirty=true
  }
  const walk=createWalk(camera,canvas,world,visit)
  const points=world.stations.map(s=>metres(s.position))
  const screen=new THREE.Vector3()
  const eye=new THREE.Vector3()
  const rotation=new THREE.Quaternion()
  let frame=0,last=0,running=false,dirty=true,width=0,height=0,quality=1,slow=0
  let lastIndex=-2, destination=null
  const invalidate=()=>{dirty=true}
  const display=runway(scene,world.display,invalidate)
  function project(bounds) {
    const result=[]
    for (let index=0;index<points.length;++index){
      const pos=points[index]
      const distance=pos.distanceTo(camera.position)
      if (distance>10 || distance<.12) continue
      screen.copy(pos).project(camera)
      if(screen.z< -1 || screen.z>1 || Math.abs(screen.x)>1 || Math.abs(screen.y)>1) continue
      result.push({index,x:bounds.left+(screen.x+1)*bounds.width/2,
        y:bounds.top+(1-screen.y)*bounds.height/2,distance})
    }
    return result
  }
  function render(time) {
    if(!running)return
    frame=requestAnimationFrame(render)
    const bounds=canvas.getBoundingClientRect()
    if(!bounds.width||!bounds.height||document.hidden){last=0;return}
    const dt=last?(time-last)*.001:0
    last=time
    crossfade(dt)
    const index=walk.update(dt)
    const route=walk.route()
    if(index!==lastIndex || route?.id!==destination || route)dirty=true
    lastIndex=index
    destination=route?.id
    if(!running)return
    if(width!==bounds.width || height!==bounds.height){
      width=bounds.width
      height=bounds.height
      const density=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt((width<760?1250000:2250000)/(width*height)))*quality
      const w=Math.max(1,Math.floor(width*density)),h=Math.max(1,Math.floor(height*density))
      renderer.setSize(w,h,false)
      finish.size(w,h,quality)
      camera.aspect=width/height
      camera.fov=clamp(2*Math.atan(1.045/camera.aspect)*180/Math.PI,55,85)
      camera.updateProjectionMatrix()
      dirty=true
    }
    // Static scenery costs no GPU work while admiring a view.
    if (!dirty && camera.position.distanceToSquared(eye)<1e-10 && camera.quaternion.equals(rotation)) return
    eye.copy(camera.position)
    rotation.copy(camera.quaternion)
    dirty=false
    finish.draw()
    hud(index,project(bounds),route)
    if(dt>.031)slow++
    else slow=Math.max(0,slow-1)
    if (slow>=24 && quality>.59) {
      quality=Math.max(.58,quality*.8)
      width=0
      slow=0
    }
  }
  function pause(){
    running=false
    cancelAnimationFrame(frame)
    walk.stop()
  }
  function resume(){
    dirty=true
    if(running)return
    running=true
    last=0
    frame=requestAnimationFrame(render)
  }
  function jump(id){dirty=true;return walk.jump(id)}
  function reset(){dirty=true;return walk.reset()}
  function cancel(){dirty=true;return walk.cancel()}
  canvas.addEventListener('webglcontextrestored',invalidate)
  resume()
  return {pause,resume,reset,jump,display,light,cancel}
}
