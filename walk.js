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
    camera.position.set(y, eyes, -x)
    camera.rotation.set(pitch, -yaw, 0, 'YXZ')
  }

  function endDrag() {
    const id=drag?.id
    drag=null
    if (id !== undefined && canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture(id)
  }

  function stop() {
    keys.clear()
    vx=vy=0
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
    stop()
    ;[x,y]=point
    const dx=target.x-x, dy=target.y-y
    yaw=Math.atan2(dy,dx)
    pitch=Math.atan2((target.z || 1.45)-eyes,Math.hypot(dx,dy))
    sync()
    return true
  }

  function active() {
    return !disposed && !document.hidden && !document.querySelector('dialog[open]') &&
      !canvas.hidden && canvas.style.display !== 'none' && canvas.getClientRects().length>0
  }
  function use() {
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
    else keys.add(e.code)
  })
  on(window,'keyup',e => keys.delete(e.code))
  on(window,'blur',stop)
  on(document,'visibilitychange',stop)
  on(canvas,'pointerdown',e => {
    if (drag || e.button!==0 || !active()) return
    drag={id:e.pointerId, x:e.clientX, y:e.clientY}
    canvas.setPointerCapture?.(e.pointerId)
    canvas.focus?.({preventScroll:true})
    e.preventDefault()
  })
  on(canvas,'pointermove',e => {
    if (!drag || drag.id!==e.pointerId) return
    if (!active()) return stop()
    const speed=3.25/Math.max(320,Math.min(canvas.clientWidth,canvas.clientHeight))
    yaw+=(e.clientX-drag.x)*speed
    pitch-=(e.clientY-drag.y)*speed
    drag.x=e.clientX
    drag.y=e.clientY
    sync()
  })
  for (const event of ['pointerup','pointercancel','lostpointercapture']) {
    on(canvas,event,e=>{if (e.pointerId===drag?.id) endDrag()})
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
    const pressed=button(0)
    if (pressed && !heldA) {
      heldA=true
      if (use()) return -1
    }
    heldA=pressed
    const down=code=>Number(keys.has(code))
    const turn=down('ArrowRight')-down('ArrowLeft')+stick(pad?.axes[2])
    yaw+=turn*step*2.25
    pitch-=stick(pad?.axes[3])*step*1.68
    const forward=Number(keys.has('KeyW') || keys.has('ArrowUp') || button(12))-
      Number(keys.has('KeyS') || keys.has('ArrowDown') || button(13))-stick(pad?.axes[1])
    const strafe=down('KeyD')-down('KeyA')+Number(button(15))-Number(button(14))+stick(pad?.axes[0])
    const fast=keys.has('ShiftLeft') || keys.has('ShiftRight') || button(10) || button(7)
    const speed=(fast ? 4.55 : 2.68)/Math.max(1,Math.hypot(forward,strafe))
    const cs=Math.cos(yaw), sn=Math.sin(yaw)
    const response=1-Math.exp(-17*step)
    vx+=((forward*cs-strafe*sn)*speed-vx)*response
    vy+=((forward*sn+strafe*cs)*speed-vy)*response
    // Small substeps prevent passing through narrow furniture even after a frame stall.
    const n=Math.max(1,Math.ceil(Math.hypot(vx,vy)*step/.055))
    const dx=vx*step/n,dy=vy*step/n
    for(let i=0;i<n;++i) {
      if (dx && canStand(x+dx,y)) x+=dx
      if (dy && canStand(x,y+dy)) y+=dy
    }
    sync()
    return nearest()
  }
  function dispose() {
    disposed=true
    stop()
    for (const off of listeners.splice(0)) off()
  }
  reset()
  return {update,dispose,reset,jump,stop}
}
