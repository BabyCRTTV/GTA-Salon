// A single WebGL surface survives option changes, resizing and station visits.
// Camera, angle and preview preference are deliberately outside the portrait ticket.
let showModel=localStorage.getItem('gtaSalon.preview')!=='art',roomMirror,openingMirror,mirrorEpoch=0,renderJob=0,backgroundKey,previewKey
let beforeEdit=null
let view='Auto',lockedView=false
const modelSurface=document.createElement('canvas')
modelSurface.id='liveModel'
modelSurface.tabIndex=0
modelSurface.setAttribute('aria-label','Drag or use arrow keys to turn. Double-click or press Home to face forward.')
function pauseMirror(){
 mirrorEpoch++;cancelAnimationFrame(renderJob);roomMirror?.pause()
}
function mirrorMode(three){
 localStorage.setItem('gtaSalon.preview',three?'3d':'art')
 showModel=three;refreshMirror()
}
async function openMirror(){
 if(!window.buildFittingRoom){
  const script=document.createElement('script')
  script.src='ui/avatar.min.js?v=40'
  await new Promise((resolve,reject)=>{
   script.onload=resolve;script.onerror=reject;document.head.append(script)
  })
 }
 return window.buildFittingRoom(modelSurface,{tones,dye,brows,palette,lights:menus.Scene.Lighting,fallback:mirrorFallback})
}
function mirrorFallback(error){
 if(error)console.warn('3D mirror',error)
 showModel=false;openingMirror=null
 roomMirror?.pause()
 refreshMirror()
 tell('Using the Art mirror. Check WebGL 2 and your connection, then tap 3D to retry.')
}
function refreshMirror(){
 const epoch=++mirrorEpoch
 cancelAnimationFrame(renderJob)
 if(inRoom())return
 const inspected=beforeEdit||state
 $('frame').classList.toggle('before',!!beforeEdit)
 const root=$('mirror'),active=root.contains(modelSurface)
 $('frame').classList.toggle('live',showModel)
 for(const id of ['model3D','art2D']){
  const on=(id==='model3D')===showModel
  $(id).classList.toggle('on',on);$(id).setAttribute('aria-pressed',on)
 }
 $('frame').classList.toggle('wideShot',(view==='Auto'?inspected.scene.Framing:view)==='Full body')
 $('crop').textContent=view==='Auto'?'View':view==='Close-up'?'Face':view==='Full body'?'Body':view==='Nails'?'Nails':'Waist'
 if(!showModel||!active){
  const artKey=JSON.stringify([inspected.people,inspected.scene,inspected.couple])
  if(artKey!==previewKey||active||!root.firstChild){
   const image=render(inspected,false,true)
   if(inspected.couple)image.className='pair'
   root.replaceChildren(image);animateWeather(root,inspected)
   previewKey=artKey;backgroundKey=null
  }
 }
 if(!showModel){
  roomMirror?.pause()
  $('mirrorStatus').hidden=true
  return
 }
 if(!active){
  $('mirrorStatus').textContent='Fitting your 3D model…'
  $('mirrorStatus').hidden=false
 }
 renderJob=requestAnimationFrame(async()=>{
  if(inRoom()||epoch!==mirrorEpoch)return
  const delay=setTimeout(()=>{
   if(epoch===mirrorEpoch){$('mirrorStatus').textContent='Fitting…';$('mirrorStatus').hidden=false}
  },290)
  try{
   roomMirror=await (openingMirror ||= openMirror())
   if(epoch!==mirrorEpoch)return
   const s=copyStyle(inspected)
   roomMirror.resume()
   await roomMirror.update(s,view,who)
   if(epoch!==mirrorEpoch)return
   const bg=JSON.stringify([s.couple,s.scene.Lighting,s.scene.Backdrop,s.scene.Weather])
   if(bg!==backgroundKey||!root.contains(modelSurface)){
    const backdrop=render({...s,people:[]},false,true)
    if(!root.contains(modelSurface)){
     root.replaceChildren(backdrop,modelSurface)
     root.classList.add('ready')
     if(!matchMedia('(prefers-reduced-motion: reduce)').matches)modelSurface.animate([{opacity:0},{opacity:1}],{duration:280})
    }else root.firstChild.replaceWith(backdrop)
    backgroundKey=bg;previewKey=null
    animateWeather(root,s)
   }
   $('mirrorStatus').hidden=true
   roomMirror.resume()
  }catch(e){
   if(epoch===mirrorEpoch)mirrorFallback(e)
  }finally{clearTimeout(delay)}
 })
}
function resetRotation(){roomMirror?.turn(0)}
function stationCamera(){
 if(lockedView)return
 view=['Hair','Makeup','Piercings','Expression','Facial hair'].includes(station)?'Close-up':
 station==='Nails'?'Nails':station==='Outfit'||key==='Footwear'||key==='Bags'?'Full body':
 station==='Accessories'&&['Hats','Eyewear','Hair pieces'].includes(key)?'Close-up':'Auto'
}
function chooseView(){
 const views=['Auto','Close-up','Waist-up','Full body','Nails']
 pop('Mirror camera','<p>Choose a view for styling. Your finished portrait keeps its framing from Scene.</p><div class="directory">'+btn('Follow station','setCamera(-1)',!lockedView)+views.map((v,i)=>btn(i?v:'Match scene','setCamera('+i+')',lockedView&&view===v)).join('')+'</div><div class="row">'+btn(ic('undo-2')+'Face forward','resetRotation();modal.close()')+'</div>')
}
function setCamera(i){
 lockedView=i>=0
 if(lockedView)view=['Auto','Close-up','Waist-up','Full body','Nails'][i]
 else stationCamera()
 modal.close();refreshMirror()
}
function inspectMirror(){
 const open=document.body.classList.toggle('inspect')
 for(const el of document.querySelectorAll('header,aside,.actions,#modes,.panel'))el.inert=open
 $(open?'exitInspector':'enlarge').focus({preventScroll:true})
 roomMirror?.resume()
}
modal.addEventListener('close',()=>{if(showModel&&!inRoom())roomMirror?.resume()})
function traits(p){
 const colors=['#a68349','#59311d','#5c954c','#378688','#38659b','#869297','#a8e2ee','#344487','#7dc4ed']
 return ['Eye color','Face shape'].map((name,t)=>{
  const opts=menus.Character[name],choice=p[name]||opts[0]
  return '<div class="line"><h3>'+name+'</h3><span>'+esc(choice)+'</span></div><div class="'+(t?'grid faces':'tones eyes')+'">'+opts.map((n,i)=>t?btn(n,'trait(1,'+i+')',choice===n):'<button class="'+(choice===n?'on':'')+'" title="'+n+'" aria-label="'+n+' eyes" aria-pressed="'+(choice===n)+'" style="--eye:'+colors[i]+'" onclick="trait(0,'+i+')"></button>').join('')+'</div>'
 }).join('')
}
function trait(t,i){
 if(!lockedView)view='Close-up'
 const field=['Eye color','Face shape'][t]
 checkpoint();current()[field]=menus.Character[field][i];refresh();options()
}
function salonMenu(){
 pop('Ocean Drive','<div class="menuTiles">'+Array.from(document.querySelectorAll('header nav button,#gear,#fullscreen')).filter(b=>!b.hidden).map(b=>'<button onclick="modal.close();'+b.getAttribute('onclick')+'">'+b.innerHTML+(b.textContent?'':b.id==='gear'?'Settings':'Fullscreen')+'</button>').join('')+'</div>')
}
let searchRows=[]
function finder(){
 searchRows=[]
 for(const [name,fields] of Object.entries(menus)){
  if(current().Model!=='Man'&&name==='Facial hair')continue
  for(const [field,group] of Object.entries(fields)){
   const values=Array.isArray(group)?group:Object.values(group).flat()
   values.forEach((n,i)=>searchRows.push({name,field,i,label:field==='Skin tone'?toneNames[i]:n}))
  }
 }
 pop('Quick find','<div class="query">'+ic('search')+'<input type="search" id="findStyle" autocomplete="off" placeholder="Find a station, style or shade" aria-label="Search all stations" oninput="showMatches(this.value)"></div><div id="results"></div>')
 showMatches('');$('findStyle').focus()
}
function showMatches(q){
 const words=q.toLowerCase().trim().split(/\s+/)
 const names=Object.keys(menus).filter(n=>n!=='Facial hair'||current().Model==='Man')
 const hits=searchRows.map((r,i)=>({...r,id:i})).filter(r=>words.every(w=>(r.name+' '+r.field+' '+r.label).toLowerCase().includes(w))).sort((a,b)=>Number(b.label.toLowerCase().startsWith(words[0]))-Number(a.label.toLowerCase().startsWith(words[0])))
 $('results').innerHTML=words[0]?(hits.slice(0,48).map(({id,label,field,name})=>btn(ic(stationIcons[name])+'<span>'+esc(label)+'<small>'+esc(name+' · '+field)+'</small></span>'+ic('chevron-right'),'locateOption('+id+')')).join('')||'<p>No matches. Try a shorter name.</p>'):'<div class="directory">'+names.map(n=>btn(ic(stationIcons[n])+n,"modal.close();go('"+n+"')")).join('')+'</div>'
}
function locateOption(id){
 const {name,field,i,label}=searchRows[id]
 modal.close()
 if(document.body.classList.contains('inspect'))inspectMirror()
 go(name,field)
 const selector={Model:'.models','Skin tone':'.tones:not(.eyes)','Eye color':'.eyes','Face shape':'.faces'}[field]||'.group .grid'
 if($('search')){$('search').value='';filter('')}
 const el=$('scroll').querySelectorAll(selector+' button')[i]
 if(!el)return
 el.scrollIntoView({block:'center',inline:'nearest'});el.focus({preventScroll:true})
}

