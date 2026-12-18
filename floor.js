// The desktop preview and Unreal share one Blender mesh and station manifest.
const params=new URLSearchParams(location.search),inEngine=params.get('from')==='unreal'
let floorController, floorData, roomPromise, welcome=true, stationIndex=-1
const inRoom=()=>!$('floor').hidden
const floorIcon=id=>stationIcons[id]||({deck:'layers',run:'gallery-horizontal-end',looks:'bookmark',album:'book-open'})[id]||'sparkles'
async function asset(name){
 const r=await fetch(name)
 if(!r.ok)throw Error('Missing room asset '+name)
 return r
}
async function salonGLB(){
 const files=await (await asset('ui/room.json?v=30')).json()
 const chunks=await Promise.all(files.map(async f=>(await asset(f+'?v=30')).blob()))
 $('loadText').textContent='Turning on the lights…'
 return new Response(new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
async function showLastPortrait(){
 if(!floorController||!inRoom())return
 const recent=(await all('run')).sort((a,b)=>b.date-a.date)[0]
 const url=recent?.image?URL.createObjectURL(recent.image):null
 try{await floorController.display(url)}finally{if(url)URL.revokeObjectURL(url)}
}
function populateFloor(){
 $('pins').innerHTML=floorData.stations.map((s,i)=>'<button hidden class="pin" title="'+esc(s.title)+'" aria-label="'+esc(s.title)+'" onclick="visitIndex('+i+')">'+ic(floorIcon(s.id))+'<span>'+esc(s.title)+'</span></button>').join('')
}
function visitIndex(i){if(i>=0)salonVisit(floorData.stations[i].id)}
function projectFloor(i,points,route){
 stationIndex=i
 let stored=[]
 for(const p of points.sort((a,b)=>a.distance-b.distance)){
  if(p.index===i&&floorData.stations[i].id==='run')continue
  if(p.y<100||p.y>innerHeight-94||p.x<30||p.x>innerWidth-34||stored.some(q=>Math.abs(p.x-q.x)<62&&Math.abs(p.y-q.y)<58))continue
  let el=$('pins').children[p.index]
  el.hidden=false
  el.classList.toggle('near',i===p.index)
  el.style.transform='translate3d('+Math.round(p.x-20)+'px,'+Math.round(p.y-20)+'px,0)'
  el.classList.toggle('flip',p.x>innerWidth-183)
  stored.push(p)
 }
 Array.from($('pins').children).forEach((el,id)=>{if(!stored.some(p=>p.index===id))el.hidden=true})
 let b=$('use')
 b.classList.toggle('enRoute',!!route)
 if(route){
  b.hidden=false
  if(b.dataset.trip!==route.id){
   b.dataset.trip=route.id
   b.innerHTML='Walking to '+esc(floorData.stations[route.index].title)+' &nbsp; ✕'
   b.onclick=()=>floorController.cancel()
  }
  b.style.setProperty('--walk',Math.round(route.progress*100)+'%')
  return
 }
 delete b.dataset.trip
 b.hidden=i<0
 if(i>=0){b.innerHTML='<kbd>E</kbd> '+esc(floorData.stations[i].title)+ic('chevron-right');b.onclick=()=>visitIndex(i)}
}
function explore(){
 welcome=false;$('entry').hidden=true;$('floor').classList.remove('intro')
 if(inRoom())$('room').focus({preventScroll:true})
}
function leaveRoom(){
 const away=inRoom()
 if(away)explore()
 $('floor').hidden=true
 floorController?.pause()
 document.body.classList.remove('walking','cleanView')
 $('enter').classList.remove('on');$('studio').classList.add('on')
 if(away)refreshMirror()
}
function salonVisit(id){
 if(!art.mirror?.complete)return
 if(document.body.classList.contains('inspect'))inspectMirror()
 if($('ask').open)$('ask').close()
 if(modal.open)modal.close()
 leaveRoom()
 if(Object.prototype.hasOwnProperty.call(menus,id))go(id==='Facial hair'&&current().Model!=='Man'?'Hair':id)
 else if(['run','looks','album'].includes(id))gallery(id)
 else if(id==='deck')deck()
 else if(id==='paint')showTicket()
}
async function launchRoom(){
 const script=document.createElement('script')
 script.src='ui/world.min.js?v=40'
 const loaded=new Promise((ok,no)=>{script.onload=ok;script.onerror=no})
 document.head.append(script)
 floorData=await (await asset('Unreal/Content/Salon/world.json?v=30')).json()
 populateFloor()
 await loaded
 return openFloor($('room'),floorData,salonVisit,projectFloor)
}
async function enterRoom(){
 if(inEngine)return
 if(inRoom()){if(floorController)directory();return}
 if(document.body.classList.contains('inspect'))inspectMirror()
 $('floor').hidden=false
 pauseMirror()
 document.body.classList.add('walking')
 $('studio').classList.remove('on');$('enter').classList.add('on')
 $('loading').hidden=!!floorController
 try{
  floorController=await (roomPromise ||= launchRoom())
  if(!inRoom()){floorController.pause();return}
  $('floor').classList.toggle('intro',welcome)
  $('entry').hidden=!welcome
  $('loading').hidden=true
  floorController.resume()
  $('room').focus({preventScroll:true})
  showLastPortrait()
 }catch(e){
  roomPromise=null
  console.warn(e)
  leaveRoom()
  tell('The 3D salon needs WebGL 2 and the room files. The styling studio is ready.')
 }
}
function directory(){
 if(!floorData||!floorController)return
 explore()
 pop('Floor plan','<p>Choose a station to walk straight to it. Press E to use it.</p><div class="directory">'+floorData.stations.map((s,i)=>'<button onclick="travel('+i+')">'+ic(floorIcon(s.id))+esc(s.title)+'</button>').join('')+'</div><button onclick="travel(-1)">Return to entrance</button>')
}
function travel(index){modal.close();explore();if(index<0)floorController.reset();else floorController.jump(floorData.stations[index].id);$('room').focus()}
function fullScreenGame(){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>tell('Use F11 to enter fullscreen.'))}
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.target.closest('input,textarea,select')||e.repeat)return
 if(inRoom()){
  if(/^Key[WASDE]|^Arrow/.test(e.code))explore()
  if(e.code==='KeyM')directory()
  if(e.code==='KeyL'&&floorController){explore();tell(floorController.light())}
  if(e.code==='KeyH'){explore();document.body.classList.toggle('cleanView')}
  if(e.code==='Home'&&floorController)travel(-1)
  if(e.code==='KeyR')salonVisit('run')
  if(e.code==='KeyK')salonVisit('deck')
  if(e.code==='Escape'&&!floorController?.cancel())leaveRoom()
 }else if(e.code==='Escape'&&document.body.classList.contains('inspect'))inspectMirror()
 else if(e.code==='Slash'){e.preventDefault();finder()}
 else if(e.code==='Escape'&&!inEngine)enterRoom()
 else if((e.metaKey||e.ctrlKey)&&['KeyZ','KeyY'].includes(e.code)){e.preventDefault();stepHistory(e.shiftKey||e.code==='KeyY'?1:-1)}
})
$('room').addEventListener('pointerdown',explore)
modal.addEventListener('close',()=>{if(inRoom()&&floorController)showLastPortrait()})
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=ic(el.dataset.i))
if(inEngine){$('enter').hidden=true;$('fullscreen').hidden=true}
if(!document.fullscreenEnabled)$('fullscreen').hidden=true
ready.then(()=>{
 go('Character')
 if(params.has('station'))salonVisit(params.get('station'))
 else if(innerWidth>=940&&!inEngine&&params.get('view')!=='studio')enterRoom()
}).catch(e=>{console.error(e);tell('The salon could not load. Please reload.')})
