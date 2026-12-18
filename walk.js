// Walk on the Unreal floor plane in metres. Only the camera transform changes axes.
export function createWalk(camera, canvas, world, visit) {
  const reach = 2.5, radius = .26, eyes = 1.6
  const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value))
  const [x0,y0,x1,y1] = world.bounds.map(v => v / 100)
  const stops = world.stations.map(s => ({
    id:s.id, x:s.position[0]/100, y:s.position[1]/100, z:s.position[2]/100
  }))
  const obstacles = (world.collisions || [])
    .filter(([, , z, , , h]) => z+h/2 > 5 && z-h/2 < 178)
    .map(([x,y,,w,d]) => [(x-w/2)/100,(y-d/2)/100,(x+w/2)/100,(y+d/2)/100])
  let x, y, yaw, pitch, vx=0, vy=0, drag=null, heldA=false, disposed=false
  const keys = new Set()
  const listeners = []
  function on(element, event, handler) {
    element.addEventListener(event, handler)
    listeners.push(() => element.removeEventListener(event, handler))
  }

  function canStand(px,py) {
    if (px < x0+radius || px > x1-radius || py < y0+radius || py > y1-radius) return false
    for (const [left,top,right,bottom] of obstacles) {
      const dx = px-clamp(px,left,right), dy = py-clamp(py,top,bottom)
      if (dx*dx+dy*dy < radius*radius) return false
    }
    return true
  }

  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
  const mix=(a,b,t)=>a+(b-a)*t
  const interpolate=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)]
  const ease=t=>t*t*(3-2*t)
  const shortTurn=a=>Math.atan2(Math.sin(a),Math.cos(a))
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)') || {matches:false}
  let trip=null, bob=0, phase=0, stickDrag=null
  let prevShoulder=0, previousCancel=false

  // Sweep a disc along the entire segment. Each obstacle expands into two
  // rectangles and four circular corners. Room bounds are convex.
  function clearPath(a,b) {
    const [ax,ay]=a, [bx,by]=b, dx=bx-ax, dy=by-ay
    const d2=dx*dx+dy*dy
    if (!d2) return true
    function crosses(xmin,ymin,xmax,ymax){
      const tx1=(xmin-ax)/(dx || 1e-12), tx2=(xmax-ax)/(dx || 1e-12)
      const ty1=(ymin-ay)/(dy || 1e-12), ty2=(ymax-ay)/(dy || 1e-12)
      return Math.max(Math.min(tx1,tx2),Math.min(ty1,ty2),0) <= Math.min(Math.max(tx1,tx2),Math.max(ty1,ty2),1)
    }
    function clips(px,py){
      const f=clamp(((px-ax)*dx+(py-ay)*dy)/d2,0,1)
      return (ax+dx*f-px)**2+(ay+dy*f-py)**2 < radius*radius
    }
    for(const [l,t,r,bottom] of obstacles){
      if(Math.max(ax,bx)<l-radius || Math.min(ax,bx)>r+radius ||
         Math.max(ay,by)<t-radius || Math.min(ay,by)>bottom+radius)continue
      if(crosses(l-radius,t,r+radius,bottom) || crosses(l,t-radius,r,bottom+radius) ||
         clips(l,t) || clips(l,bottom) || clips(r,t) || clips(r,bottom))return false
    }
    return true
  }

  // Use the same furniture footprint as manual movement. Plan only when the
  // straight aisle is obstructed, preferring room to turn over hugging a desk.
  const waypoints=[]
  for(const [l,t,r,b] of obstacles){
    for(const margin of [.27,.015]){
      const d=radius+margin
      for(const px of [l-d,r+d])for(const py of [t-d,b+d]){
        if(canStand(px,py))waypoints.push([px,py])
      }
    }
  }
  function plan(from,to){
    if(clearPath(from,to))return [from,to]
    const nodes=[from,to,...waypoints], count=nodes.length
    const costs=new Float64Array(count).fill(Infinity)
    const estimate=nodes.map(n=>dist(n,to))
    const parents=new Int16Array(count).fill(-1)
    const done=new Uint8Array(count)
    costs[0]=0
    for(;;){
      let best=Infinity, i=-1
      for(let k=0;k<count;k++){
        const score=costs[k]+estimate[k]
        if(!done[k] && score<best){best=score;i=k}
      }
      if(i<0)return null
      if(i===1) {
        const path=[]
        for(;i>=0;i=parents[i])path.unshift(nodes[i])
        return path
      }
      done[i]=1
      for(let j=1;j<count;j++){
        if(done[j])continue
        const cost=costs[i]+dist(nodes[i],nodes[j])+(j===1 ? 0 : .18)
        if(cost<costs[j] && clearPath(nodes[i],nodes[j])){
          parents[j]=i
          costs[j]=cost
        }
      }
    }
  }
  function roundTurns(nodes){
    const corners=[nodes[0]]
    for(let i=1;i<nodes.length-1;i++){
      const before=nodes[i-1], apex=nodes[i], after=nodes[i+1]
      const a=dist(before,apex), b=dist(after,apex)
      let cut=Math.min(.85,Math.min(a,b)*.43)
      for(;cut>.018;cut*=.5){
        const start=interpolate(apex,before,cut/a), end=interpolate(apex,after,cut/b)
        const curve=[start]
        for(let j=1;j<=8;j++){
          const f=j/8
          curve.push(interpolate(interpolate(start,apex,f),interpolate(apex,end,f),f))
        }
        if(curve.every((v,j)=>!j || clearPath(curve[j-1],v))){
          corners.push(...curve)
          break
        }
      }
      if(cut<=.018)corners.push(apex)
    }
    corners.push(nodes.at(-1))
    let length=0
    const ends=corners.map((point,i)=>i ? length+=dist(point,corners[i-1]) : 0)
    return {length,point(t){
      const offset=t*length
      let i=1
      while(i<ends.length-1 && ends[i]<offset)++i
      return interpolate(corners[i-1],corners[i],(offset-ends[i-1])/(ends[i]-ends[i-1] || 1))
    }}
  }
  function arrive(){
    x=trip.destination[0]
    y=trip.destination[1]
    yaw=trip.yaw
    pitch=trip.pitch
    trip=null
    bob=0
    sync()
  }
  function cruise(dt){
    const ride=trip
    ride.elapsed+=clamp(dt,0,.25)
    const t=Math.min(1,ride.elapsed/ride.duration)
    if(t>=1 || reduced.matches){arrive();return nearest()}
    const travel=ease(t)
    ;[x,y]=ride.route.point(travel)
    // One continuous pan with an eased stop. Keep the horizon stable and arc
    // slightly toward the aisle while the camera clears the furniture.
    const aim=ease(Math.min(1,t*1.09)), arc=Math.sin(Math.PI*t)**2
    yaw=ride.startYaw+aim*ride.turn+ride.lead*arc
    pitch=mix(ride.startPitch,ride.pitch,aim)-.036*arc
    bob=.052*arc
    sync()
    return -1
  }
  function route(){
    return trip ? {id:stops[trip.index].id,index:trip.index,progress:trip.elapsed/trip.duration} : null
  }
  function cancel(){
    if(!trip)return false
    trip=null
    return true
  }

  function nearest(px=x, py=y) {
    let best=-1, dist=reach*reach
    for (let i=0; i<stops.length; ++i) {
      const s = stops[i], d = (s.x-px)**2+(s.y-py)**2
      if (d <= dist) { best=i; dist=d }
    }
    return best
  }

  function sync() {
    pitch=clamp(pitch,-1.20,1.08)
    camera.position.set(y, eyes+bob, -x)
    camera.rotation.set(pitch, -yaw, 0, 'YXZ')
  }

  function endDrag() {
    const id=drag?.id
    drag=null
    if (id !== undefined && canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture(id)
  }

  function stop() {
    keys.clear()
    vx=vy=bob=0
    cancel()
    endStick()
    endDrag()
  }

  // For jumps, prefer the aisle on the room-facing side of each counter.
  // Reject samples that would highlight a different station.
  function approach(cx,cy,index) {
    const mx=(x0+x1)*.5-cx, my=(y0+y1)*.5-cy
    // Wall stations are best seen square on. Use an oblique centre approach elsewhere.
    const bearing=Math.abs(my)>.33*(y1-y0) ? Math.sign(my)*Math.PI/2 :
      Math.abs(mx)>.33*(x1-x0) ? Math.atan2(0,mx) : Math.atan2(my,mx)
    let point=null, cost=Infinity
    for (let k=0; k<72; ++k) {
      const a=k*Math.PI/36, dx=Math.cos(bearing+a), dy=Math.sin(bearing+a)
      const anglePenalty=index < 0 ? 0 : (1-Math.cos(a))*1.6
      if (anglePenalty >= cost) continue
      const rings=index < 0 ? 100 : 24
      for (let r=1; r<=rings; ++r) {
        const distance=index < 0 ? r*.2 : r*.1
        const score=anglePenalty+(index < 0 ? distance : Math.abs(distance-2.35))
        if (score >= cost) continue
        const px=cx+dx*distance, py=cy+dy*distance
        if (!canStand(px,py) || (index >= 0 && nearest(px,py)!==index)) continue
        point=[px,py]
        cost=score
      }
    }
    return point
  }

  function reset() {
    stop()
    const [sx,sy]=world.spawn.map(value => value/100)
    const start=canStand(sx,sy) ? [sx,sy] : approach(sx,sy,-1)
    if (!start) return false
    ;[x,y]=start
    yaw=pitch=0
    sync()
    return true
  }

  function jump(id) {
    const index=stops.findIndex(s => s.id===id)
    if (index < 0) return false
    const target=stops[index], point=approach(target.x,target.y,index)
    if (!point) return false
    const path=plan([x,y],point)
    if(!path)return false
    stop()
    const dx=target.x-point[0],dy=target.y-point[1]
    const heading=Math.atan2(dy,dx), turn=shortTurn(heading-yaw)
    const aim=Math.atan2((target.z || 1.45)-eyes,Math.hypot(dx,dy))
    const route=roundTurns(path)
    const along=route.point(.42)
    const lead=shortTurn(Math.atan2(along[1]-y,along[0]-x)-yaw-turn*.5)
    trip={
      destination:point,index,route,elapsed:0,
      startYaw:yaw,startPitch:pitch,yaw:heading,pitch:aim,turn,
      lead:clamp(lead,-.64,.64)*Math.min(1,route.length/4),
      duration:clamp(.39+route.length*.124+Math.abs(turn)*.19,.48,2.45)
    }
    if(reduced.matches || (route.length<.06&&Math.abs(turn)<.09))arrive()
    return true
  }

  function active() {
    return !disposed && !document.hidden && !document.querySelector('dialog[open]') &&
      !canvas.hidden && canvas.style.display !== 'none' && canvas.getClientRects().length>0
  }
  function use() {
    if(trip)return false
    const index=nearest()
    if (index < 0) return false
    stop()
    visit(stops[index].id)
    return true
  }

  const controlKeys = new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','KeyE','Enter','NumpadEnter'])
  on(window,'keydown',e => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !controlKeys.has(e.code) || !active()) return
    if (e.target?.isContentEditable || e.target?.closest?.('input,textarea,select,[role=textbox]')) return
    if ((e.code==='Enter'||e.code==='NumpadEnter') && e.target?.closest?.('a,button,[role=button]')) return
    if (!e.code.startsWith('Shift')) e.preventDefault()
    if (e.repeat) return
    if (e.code==='KeyE'||e.code.endsWith('Enter')) use()
    else {
      if(!e.code.startsWith('Shift'))cancel()
      keys.add(e.code)
    }
  })
  on(window,'keyup',e => keys.delete(e.code))
  on(window,'blur',stop)
  on(document,'visibilitychange',stop)
  // The pad only occupies space while the player's thumb is down. A second
  // pointer can turn the camera at the same time without stealing this pointer.
  function beginStick(e){
    const ring=document.createElement('div'), thumb=document.createElement('div')
    ring.style.cssText='position:fixed;pointer-events:none;z-index:3;width:92px;height:92px;box-sizing:border-box;border-radius:50%;border:1px solid #ffebc499;background:#24102870;box-shadow:inset 0 0 22px #fe7eb124,0 6px 20px #11081944'
    thumb.style.cssText='position:absolute;left:calc(50% - 15px);top:calc(50% - 15px);width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#fff3c5,#ffad77);box-shadow:0 2px 14px #ff9a6877'
    ring.style.left=(e.clientX-46)+'px'
    ring.style.top=(e.clientY-46)+'px'
    ring.setAttribute('aria-hidden','true')
    ring.append(thumb)
    canvas.parentElement.append(ring)
    stickDrag={id:e.pointerId,x:e.clientX,y:e.clientY,ring,thumb,strafe:0,forward:0}
  }
  function moveStick(e){
    const pad=stickDrag, dx=e.clientX-pad.x, dy=e.clientY-pad.y
    const length=Math.hypot(dx,dy), scale=clamp((length-5)/34,0,1)/(length||1)
    pad.forward=-dy*scale
    pad.strafe=dx*scale
    pad.thumb.style.transform='translate('+pad.strafe*32+'px,'+(-pad.forward)*32+'px)'
  }
  function endStick(){
    const pad=stickDrag
    if(!pad)return
    stickDrag=null
    pad.ring.remove()
    if(canvas.hasPointerCapture?.(pad.id))canvas.releasePointerCapture(pad.id)
  }

  on(canvas,'pointerdown',e => {
    if(e.button!==0 || !active())return
    const bounds=canvas.getBoundingClientRect()
    const movement=e.pointerType==='touch' && e.clientX<bounds.left+bounds.width*.5
    if(movement ? stickDrag : drag)return
    cancel()
    if(movement)beginStick(e)
    else drag={id:e.pointerId, x:e.clientX, y:e.clientY}
    canvas.setPointerCapture?.(e.pointerId)
    canvas.focus?.({preventScroll:true})
    e.preventDefault()
  })
  on(canvas,'pointermove',e => {
    if(e.pointerId!==stickDrag?.id && e.pointerId!==drag?.id)return
    if(!active())return stop()
    if(e.pointerId===stickDrag?.id)return moveStick(e)
    const speed=3.25/Math.max(320,Math.min(canvas.clientWidth,canvas.clientHeight))
    yaw+=(e.clientX-drag.x)*speed
    pitch-=(e.clientY-drag.y)*speed
    drag.x=e.clientX
    drag.y=e.clientY
    sync()
  })
  for (const event of ['pointerup','pointercancel','lostpointercapture']) {
    on(canvas,event,e=>{
      if(e.pointerId===drag?.id)endDrag()
      if(e.pointerId===stickDrag?.id)endStick()
    })
  }

  function stick(v=0) {
    return Math.sign(v)*clamp((Math.abs(v)-.17)/.83,0,1)
  }
  function update(dt) {
    if (!active()) {stop();return -1}
    const step=clamp(dt||0,0,.09)
    let pad=null
    try { pad=Array.from(navigator.getGamepads?.() || []).find(p=>p?.connected) } catch { /* Browser may restrict gamepads. */ }
    const button=i=>!!pad?.buttons[i]?.pressed
    const shoulder=Number(button(5))-Number(button(4))
    if(shoulder && shoulder!==prevShoulder && stops.length){
      const from=trip?.index??nearest()
      const index=from<0?(shoulder>0?0:stops.length-1):(from+shoulder+stops.length)%stops.length
      jump(stops[index].id)
    }
    prevShoulder=shoulder
    if(button(1)&&!previousCancel)cancel()
    previousCancel=button(1)
    const pressed=button(0)
    if (pressed && !heldA) {
      heldA=true
      if (use()) return -1
    }
    heldA=pressed
    const down=code=>Number(keys.has(code))
    const turn=down('ArrowRight')-down('ArrowLeft')+stick(pad?.axes[2])
    const tilt=stick(pad?.axes[3])
    const forward=Number(keys.has('KeyW') || keys.has('ArrowUp') || button(12))-
      Number(keys.has('KeyS') || keys.has('ArrowDown') || button(13))-stick(pad?.axes[1])+(stickDrag?.forward||0)
    const strafe=down('KeyD')-down('KeyA')+Number(button(15))-Number(button(14))+stick(pad?.axes[0])+(stickDrag?.strafe||0)
    if(trip){
      if(forward||strafe||turn||tilt)cancel()
      else return cruise(dt)
    }
    yaw+=turn*step*2.25
    pitch-=tilt*step*1.68
    const fast=keys.has('ShiftLeft') || keys.has('ShiftRight') || button(10) || button(7)
    const speed=(fast ? 4.55 : 2.68)/Math.max(1,Math.hypot(forward,strafe))
    const cs=Math.cos(yaw), sn=Math.sin(yaw)
    const response=1-Math.exp((forward||strafe?-13:-20)*step)
    vx+=((forward*cs-strafe*sn)*speed-vx)*response
    vy+=((forward*sn+strafe*cs)*speed-vy)*response
    // Small substeps prevent passing through narrow furniture even after a frame stall.
    const prevX=x,prevY=y
    const n=Math.max(1,Math.ceil(Math.hypot(vx,vy)*step/.055))
    const dx=vx*step/n,dy=vy*step/n
    for(let i=0;i<n;++i) {
      if (dx && canStand(x+dx,y)) x+=dx
      if (dy && canStand(x,y+dy)) y+=dy
    }
    const moved=Math.hypot(x-prevX,y-prevY)
    phase+=moved*7
    const stepHeight=step>0 && !reduced.matches ? Math.min(1,moved/step*.42)*.011 : 0
    bob+=(stepHeight*Math.sin(phase)-bob)*(1-Math.exp(-17*step))
    if(reduced.matches||Math.abs(bob)<.00001)bob=0
    sync()
    return nearest()
  }
  function dispose() {
    disposed=true
    stop()
    for (const off of listeners.splice(0)) off()
  }
  reset()
  return {update,dispose,reset,jump,stop,cancel,route}
}
