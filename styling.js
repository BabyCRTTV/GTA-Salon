const stationIcons={Character:'user-round',Hair:'scissors',Makeup:'brush',Nails:'palette',Outfit:'shirt',Tattoos:'feather',Piercings:'gem',Accessories:'watch',Expression:'smile','Facial hair':'scan-face',Scene:'image',Companions:'paw-print'}
const toneNames=list('Porcelain|Linen|Peach|Honey|Amber|Caramel|Cinnamon|Copper|Chestnut|Umber|Espresso|Ebony')
const undoStack=[],redoStack=[]
function checkpoint(){
 if(undoStack.length>59)undoStack.shift()
 undoStack.push({state:snapshot(),who})
 redoStack.length=0
}
function stepHistory(direction){
 const [from,to]=direction<0?[undoStack,redoStack]:[redoStack,undoStack]
 if(!from.length)return
 to.push({state:snapshot(),who})
 const saved=from.pop();state=saved.state;who=saved.who
 if(station==='Facial hair'&&current().Model!=='Man')go('Character')
 else drawUI()
}
function btn(text,fn,on=false,cls=''){return '<button class="'+cls+(on?' on':'')+'" aria-pressed="'+on+'" onclick="'+fn+'">'+text+'</button>'}
function go(name,k=Object.keys(menus[name])[0]){
 const change=station!==name||key!==k
 station=name;key=k;if(change)stationCamera()
 drawUI()
 if(change&&!matchMedia('(prefers-reduced-motion: reduce)').matches)$('scroll').animate([{opacity:.52,translate:'0 8px'},{opacity:1,translate:'0 0'}],{duration:190,easing:'ease-out'})
 $('scroll').scrollTop=0
}
function switchMode(c,i=0){
 if(state.couple!==c)checkpoint()
 state.couple=c;who=i
 if(state.brief&&state.brief.couple!==c)delete state.brief
 if(station==='Facial hair'&&current().Model!=='Man')go('Hair')
 else drawUI()
}
function refresh(){
 localStorage.setItem('gtaSalon.draft',JSON.stringify(state))
 refreshMirror()
 $('engine').innerHTML=ic('sparkles')+(endpoint===studioURL?(token?'AI ready':'Unlock AI'):endpoint?'Connected':'Enable AI')
 $('engine').classList.toggle('enabled',!!endpoint&&(endpoint!==studioURL||!!token))
 $('draw').querySelector('strong').textContent=state.brief?briefTitles[state.brief.id]||'Pinned brief':'Client briefs'
 $('pin').textContent=state.brief?.text||'Draw a card'
 $('draw').title=state.brief?.text||'Draw a client brief'
 $('draw').classList.toggle('pinned',!!state.brief)
 $('undo').disabled=$('compare').disabled=!undoStack.length
 $('redo').disabled=!redoStack.length
}
function drawUI(){
 refresh()
 const man=current().Model==='Man'
 $('stations').innerHTML=Object.keys(menus).filter(n=>man||n!=='Facial hair').map(n=>btn(ic(stationIcons[n])+n+(n===station?ic('chevron-right'):''),"go('"+n+"')",n===station)).join('')
 Array.from($('stations').children).forEach(b=>b.title=b.textContent)
 $('stations').querySelector('.on')?.scrollIntoView({block:'nearest',inline:'nearest'})
 $('modes').innerHTML='<div>'+btn(ic('user-round')+'Solo','switchMode(false)',!state.couple)+btn(ic('users-round')+'Couple','switchMode(true)',state.couple)+'</div>'+(state.couple?'<div>'+['A','B'].map((a,i)=>btn(a,'switchMode(true,'+i+')',who===i)).join('')+'</div>':'')
 $('heading').innerHTML='<div><small>'+(shared()?'Shared setting':state.couple?'Character '+(who?'B':'A'):'Styling studio')+'</small><h2>'+station+'</h2></div>'+ic(stationIcons[station])
 const keys=Object.keys(menus[station])
 $('tabs').innerHTML=station==='Character'||keys.length===1?'':keys.map(k=>btn(k,"go(station,'"+k+"')",key===k)).join('')
 $('tabs').querySelector('.on')?.scrollIntoView({block:'nearest',inline:'nearest'})
 options()
}
let choices=[]
const pickerCards=[],cutCards=new Map()
let cutEpoch=0
function cutPreviews(){
 const epoch=++cutEpoch,p=current(),man=p.Model==='Man',skin=p['Skin tone']
 const slots=new Map()
 for(const slot of $('scroll').querySelectorAll('[data-cut]')){
  const n=choices[+slot.dataset.cut],idx=type(n,man),id=man+'_'+idx+'_'+skin
  if(cutCards.has(id)){slot.src=cutCards.get(id);continue}
  if(!slots.has(id))slots.set(id,{n,idx,items:[]})
  slots.get(id).items.push(slot)
 }
 // Draw one previously unseen base per animation frame to keep drag and typing responsive.
 const queue=Array.from(slots)
 function next(){
  if(cutEpoch!==epoch||!queue.length||key!=='Cut')return
  const [id,{n,idx,items}]=queue.shift()
  if(!items[0].isConnected)return
  const c=canvas(372,300),ctx=c.getContext('2d')
  const src=portrait({...person(man),'Skin tone':skin,Cut:n},false,544)
  ctx.imageSmoothingQuality='high'
  const w=idx<0?src.width*.69:src.width*.9
  ctx.drawImage(src,(src.width-w)/2,0,w,w*.81,0,0,372,300)
  const url=c.toDataURL('image/webp',.96)
  if(cutCards.size>40)cutCards.delete(cutCards.keys().next().value)
  cutCards.set(id,url)
  items.forEach(slot=>slot.src=url)
  if(queue.length)requestAnimationFrame(next)
 }
 if(queue.length)requestAnimationFrame(next)
}
function options(){
 const p=target(),box=$('scroll'),pos=box.scrollTop
 if(station==='Character'){
 box.innerHTML='<h3>Model</h3><div class="grid models">'+['Woman','Man'].map((n,i)=>btn('<canvas></canvas><span>'+n+'</span>'+(p.Model===n?ic('circle-check'):''),'model('+i+')',p.Model===n,'model')).join('')+'</div><div class="line"><h3>Skin tone</h3><span>'+esc(toneNames[tones.indexOf(p['Skin tone'])])+'</span></div><div class="tones">'+tones.map((v,i)=>'<button aria-label="Tone '+(i+1)+'" title="'+toneNames[i]+'" style="background:'+v+'" class="'+(p['Skin tone']===v?'on':'')+'" onclick="tone('+i+')">'+(p['Skin tone']===v?ic('check'):'')+'</button>').join('')+'</div>'+traits(p)+'<button class="next" onclick="go(\'Hair\')">Style hair '+ic('arrow-right')+'</button>'
 box.querySelectorAll('canvas').forEach((slot,i)=>{pickerCards[i]??=portrait(person(i),false);slot.replaceWith(pickerCards[i])})
 box.scrollTop=pos
 return
 }
 const values=menus[station][key],group=Array.isArray(values)?{'':values}:values
 choices=Object.values(group).flat()
 const custom=['Color','Design','Main','Second','Accent'].includes(key),v=p[key+'Hex'],lim=limits[key],q=$('search')?.dataset.k===key?$('search').value:''
 const groups=Object.keys(group)
 box.innerHTML='<div class="line"><h3>'+key+'</h3>'+(!['Extras','Lighting','Weather','Backdrop','Framing','Pose','Beard'].includes(key)?btn('Clear','clearField()',false,'clear'):'')+'</div>'+
 (lim?'<p>'+(lim<10?'Choose up to '+lim:'Select any')+(key==='Design'?' • second design on ring finger':'')+' · '+(p[key]?.length||0)+' selected</p>':'')+
 (custom?'<div class="row color"><input aria-label="Exact shade" type="color" value="'+esc(v||shade(p,key)||'#b92741')+'" oninput="customShade(this.value)" onchange="shadeEditing=false;options()"><span id="hex">'+(v?esc(v):'Custom shade')+'</span>'+btn('Use preset','customShade(null);options()')+'</div>':'')+
 (choices.length>20?'<div class="query">'+ic('search')+'<input type="search" id="search" data-k="'+key+'" placeholder="Search '+choices.length+' options" oninput="filter(this.value)">'+(groups.length>1?'<select aria-label="Jump to group" onchange="jumpGroup(this.value)"><option value="">Groups</option>'+groups.map((g,i)=>'<option value="'+i+'">'+g+'</option>').join('')+'</select>':'')+'</div>':'')+
 Object.entries(group).map(([g,opts])=>'<div class="group">'+(g?'<h3>'+g+'</h3>':'')+'<div class="grid '+(['Theme','Backdrop','Cut'].includes(key)?'visual':'')+'">'+opts.map(n=>{
 let col=key==='Color'?dye[n]:palette[n]?[palette[n]]:null,i=choices.indexOf(n)
 let graphic=col?'<span class="dot" style="background:'+(col.length===1?col[0]:'linear-gradient(125deg,'+col.join(',')+')')+'"></span>':salonSample(key,n,i,p)
 if(key==='Theme'||key==='Backdrop'){
  const a=key==='Theme'?i%16:sceneIndex(n),src=key==='Theme'?'outfits'+(Math.floor(i/16)+1)+'.webp':'scenes.webp?v=1'
  graphic='<span class="tile" style="background-image:url('+src+');background-position:'+((a%4)*100/3)+'% '+(Math.floor(a/4)*100/3)+'%"></span>'
 }
 if(key==='Cut')graphic='<img alt="" data-cut="'+i+'">'
 const selected=lim?p[key]?.includes(n):p[key]===n
 return btn(graphic+'<span>'+esc(n)+'</span>'+(selected?ic('check'):''),'choose('+i+')',!!selected)
 }).join('')+'</div></div>').join('')+'<p id="emptySearch" hidden>No matches. Try another name or clear your search.</p>'
 if(key==='Cut')cutPreviews()
 if($('search')){$('search').value=q;filter(q)}box.scrollTop=pos
}
function jumpGroup(i){
 if(!i)return
 $('search').value='';filter('')
 const group=$('scroll').querySelectorAll('.group')[+i]
 $('scroll').scrollTop+=group.getBoundingClientRect().top-$('scroll').getBoundingClientRect().top-56
}
function filter(v){
 let matches=0
 document.querySelectorAll('.group').forEach(g=>{let count=0;g.querySelectorAll('button').forEach(b=>{b.hidden=!b.textContent.toLowerCase().includes(v.trim().toLowerCase());if(!b.hidden)count++});g.hidden=!count;matches+=count})
 $('emptySearch').hidden=!!matches
}
let shadeEditing=false
function customShade(v){
 if(!shadeEditing||!v)checkpoint();shadeEditing=!!v
 if(v)target()[key+'Hex']=v;else delete target()[key+'Hex'];$('hex').textContent=v||'Custom shade';refresh()
}
function model(i){let p=current();if(p.Model===['Woman','Man'][i])return;checkpoint();p.Model=i?'Man':'Woman';p.Cut=person(i).Cut;if(i)p.Beard='Clean-shaven';else delete p.Beard;drawUI()}
function tone(i){checkpoint();current()['Skin tone']=tones[i];refresh();options()}
function clearField(){checkpoint();delete target()[key];delete target()[key+'Hex'];refresh();options()}
function choose(i){
 let p=target(),v=choices[i],lim=limits[key]
 if(lim){let a=p[key]||[];if(!a.includes(v)&&a.length>=lim)return tell('Remove a selection first.');checkpoint();p[key]=a.includes(v)?a.filter(x=>x!==v):[...a,v]}
 else{checkpoint();p[key]=v}
 refresh();options()
}
function compareStart(e){
 if(!undoStack.length||beforeEdit)return
 if(e.pointerId!=null)$('compare').setPointerCapture(e.pointerId)
 beforeEdit=undoStack[undoStack.length-1].state
 refreshMirror()
}
function compareEnd(){if(beforeEdit){beforeEdit=null;refreshMirror()}}
window.addEventListener('blur',compareEnd)
$('compare').onpointerdown=compareStart
$('compare').onlostpointercapture=compareEnd
$('compare').onkeydown=e=>{if([' ','Enter'].includes(e.key))compareStart(e)}
$('compare').onkeyup=compareEnd
$('compare').onblur=compareEnd
$('tabs').addEventListener('wheel',e=>{if(e.deltaY&&$('tabs').scrollWidth>$('tabs').clientWidth){e.preventDefault();$('tabs').scrollLeft+=e.deltaY}},{passive:false})
function askPlayer(question,initial=null,action='Confirm'){
 const el=$('ask')
 return new Promise(resolve=>{
  el.innerHTML='<form method="dialog"><h3>'+esc(question)+'</h3>'+(initial===null?'':'<input aria-label="Name" maxlength="100" value="'+esc(initial)+'" required>')+'<div class="row"><button value="cancel" formnovalidate>Cancel</button><button type="submit" class="primary" value="ok">'+esc(action)+'</button></div></form>'
  el.returnValue=''
  el.onclose=()=>resolve(el.returnValue==='ok'?(initial===null?true:el.querySelector('input').value):null)
  el.showModal();el.querySelector('input')?.select()
  el.querySelector('input')?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();el.querySelector('.primary').click()}})
 })
}
