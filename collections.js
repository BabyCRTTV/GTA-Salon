// Runway and Album share a viewer. Only send() writes a Runway portrait to the Album.
let rows=[], urls=[], lookObserver, collectionEpoch=0
let collectionQuery='', collectionIndices=[]
const labels={run:'Runway',album:'Lookbook Album',looks:'Saved looks'}
const collectionDate=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric'})
function collectionReset(){
 lookObserver?.disconnect()
 lookObserver=null
 urls.forEach(u=>URL.revokeObjectURL(u))
 urls=[]
}
modal.addEventListener('close',()=>{if(!modal.open){collectionEpoch++;collectionReset()}})
function collectionImage(image){
 const u=URL.createObjectURL(image)
 urls.push(u)
 return u
}
function collectionOpen(title,contents,theme){
 pop(title,contents)
 modal.classList.add('salonCollection',theme)
 const closeButton=modal.querySelector('[aria-label="Close"]')
 if(closeButton){
  closeButton.textContent='✕'
  // Reusing an open dialog detaches the old focus target. Keep navigation in the dialog.
  if(!modal.contains(document.activeElement))closeButton.focus({preventScroll:true})
 }
 modal.querySelectorAll('.briefCard,.collectionCard').forEach((card,i)=>card.style.setProperty('--order',Math.min(i,6)))
}
function collectionBtn(label,action,style=''){
 return '<button type="button" class="'+style+'" onclick="'+action+'">'+label+'</button>'
}
function collectionMessage(message){
 const note=modal.querySelector('.collectionNote')
 if(note){
  note.textContent=message
  note.scrollIntoView({block:'nearest'})
 }else tell(message)
}
function lookThumb(i){
 return '<canvas data-look="'+i+'" width="480" height="600" aria-label="Saved styling preview"></canvas>'
}
// Paint only visible previews and retain a smaller copy. The saved record remains untouched.
function previewLooks(){
 const queue=[]
 const observer=lookObserver=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting)continue
   queue.push(entry.target)
   observer.unobserve(entry.target)
  }
  if(queue.length&&!observer.scheduled){observer.scheduled=true;requestAnimationFrame(next)}
 },{root:modal,rootMargin:'120px'})
 function next(){
  if(lookObserver!==observer||!modal.open)return
  const canvas=queue.shift()
  if(canvas?.isConnected && !canvas.closest('[hidden]')){
   try{
    const look=rows[+canvas.dataset.look].state
    const source=render(look)
    canvas.height=Math.round(source.height*canvas.width/source.width)
    const ctx=canvas.getContext('2d')
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(source,0,0,canvas.width,canvas.height)
    canvas.classList.add('previewReady')
   }catch{
    // Older catalog entries can still be loaded even when no miniature is available.
    canvas.replaceWith(document.createTextNode('Saved styling'))
   }
  }
  if(canvas?.isConnected&&canvas.closest('[hidden]'))observer.observe(canvas)
  if(queue.length)requestAnimationFrame(next)
  else observer.scheduled=false
 }
 modal.querySelectorAll('[data-look]').forEach(c=>observer.observe(c))
}
// Only filter the view. Storage order and row IDs never depend on a search.
function collectionSearch(hint){
 return '<div class="collectionSearch">'+ic('search')+
  '<input type="search" autocomplete="off" spellcheck="false" enterkeyhint="search" aria-label="'+hint+'" placeholder="'+hint+'">'+
  '<span class="resultCount" role="status"></span></div>'
}
function collectionText(item){
 const s=item.state,cast=s.people.slice(0,s.couple?2:1)
 return [item.name,item.mode,s.couple?'couple':'solo',s.brief?.text,briefTitles[s.brief?.id],
  ...Object.values(s.scene),...cast.flatMap(p=>Object.values(p))].flat().filter(Boolean).join(' ')
}
function collectionFilter(index,query=''){
 const field=modal.querySelector('.collectionSearch input')
 if(!field)return
 const galleryList=modal.classList.contains('collectionOverview')
 const cards=[...modal.querySelectorAll('.collectionCard,.briefCard')]
 const display=modal.querySelector('.resultCount')
 const empty=modal.querySelector('.collectionMiss')
 const clear=modal.querySelector('.clearCollection')
 const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 const texts=index.map(normalize)
 function filter(){
  const terms=normalize(field.value).trim().split(/\s+/)
  const matches=[]
  cards.forEach((el,i)=>{
   el.hidden=!terms.every(term=>texts[i].includes(term))
   if(!el.hidden)matches.push(i)
  })
  if(galleryList){
   collectionQuery=field.value
   collectionIndices=matches
  }
  if(clear)clear.hidden=!!field.value.trim()
  if(!galleryList)modal.querySelector('.collectionTools .primary').disabled=!matches.length
  empty.hidden=!!matches.length
  display.textContent=matches.length===cards.length?String(cards.length):matches.length+' / '+cards.length
  display.setAttribute('aria-label',matches.length+' matches')
  modal.scrollTop=0
 }
 field.value=query
 field.addEventListener('input',filter)
 empty.querySelector('button').onclick=()=>{field.value='';filter();field.focus()}
 filter()
}
function collectionMiss(){
 return '<div class="collectionMiss" hidden><p>No matches found</p><button>Clear search</button></div>'
}
async function gallery(k,id){
 const epoch=++collectionEpoch
 const items=await all(k)
 if(epoch!==collectionEpoch)return
 rows=items.sort((a,b)=>b.date-a.date)
 collectionQuery=''
 collectionIndices=rows.map((_,i)=>i)
 const i=rows.findIndex(r=>r.id===id)
 if(i!==-1)collectionDetail(k,i,true)
 else collectionGrid(k)
}
function collectionGrid(k,returnIndex){
 collectionReset()
 let contents=''
 if(!rows.length){
  const [title,copy,action]={
   run:['Ready for your debut?','Choose Paint portrait in the studio to start your Runway.','Back to studio'],
   album:['A place for your best looks','Open a portrait on the Runway and choose Send to Album.','Open Runway'],
   looks:['Start your wardrobe','Use Save look in the studio to keep your styling choices for later.','Back to studio']
  }[k]
  contents='<div class="collectionBlank"><h3>'+title+'</h3><p>'+copy+'</p>'+collectionBtn(action,k==='album'?"gallery('run')":'modal.close()','primary')+'</div>'
 }else{
  const find=rows.length>1?collectionSearch(k==='looks'?'Find looks':'Find portraits'):'<span>'+(k==='looks'?'1 look':'1 portrait')+'</span>'
  const toolbar='<div class="collectionTools">'+find+
   (k==='run'?collectionBtn('Clear Runway','clearRun()','collectionQuiet clearCollection'):'')+'</div>'
  contents=toolbar+collectionMiss()+'<div class="collectionGrid">'+rows.map((r,i)=>{
   const preview=r.image?'<img loading="'+(i<4?'eager':'lazy')+'" decoding="async" alt="" src="'+collectionImage(r.image)+'">':lookThumb(i)
   return collectionBtn('<span class="collectionPreview'+(r.state.couple?' pairPreview':'')+'">'+preview+'</span><span class="collectionWords"><b>'+esc(r.name)+'</b><span>'+esc(r.state.scene.Backdrop)+' · '+(r.state.couple?'Couple':'Solo')+'</span></span>',"collectionDetail('"+k+"',"+i+")",'collectionCard')
  }).join('')+'</div>'
 }
 collectionOpen(labels[k],contents,'collectionOverview')
 if(rows.length>1)collectionFilter(rows.map(collectionText),collectionQuery)
 if(k==='looks'&&rows.length)previewLooks()
 if(returnIndex!=null){
  const prev=modal.querySelectorAll('.collectionCard')[returnIndex]
  prev?.focus({preventScroll:true})
  prev?.scrollIntoView({block:'nearest'})
 }
}
function collectionDetail(k,i,reveal=false,step=0){
 const r=rows[i]
 if(!r)return
 collectionReset()
 const scene=r.state.scene
 const tags=[scene.Backdrop,scene.Framing,scene.Lighting,scene.Weather].filter(v=>v&&v!=='None')
 const data=[r.state.couple?'Couple':'Solo',r.mode||'Saved look',Number.isFinite(r.date)?collectionDate.format(r.date):''].filter(Boolean)
 const back=collectionBtn(ic('grid-2x2')+(collectionQuery?'Results':k==='looks'?'All looks':'All portraits'),"collectionGrid('"+k+"',"+i+")",'collectionQuiet')
 const total=collectionIndices.length,position=collectionIndices.indexOf(i)
 const adjacent=dir=>collectionIndices[(position+dir+total)%total]
 const arrow=dir=>'<button aria-label="'+(dir>0?'Next':'Previous')+' item" onclick="collectionDetail(\''+k+'\','+adjacent(dir)+',false,'+dir+')">'+ic(dir>0?'arrow-right':'arrow-left')+'</button>'
 const pages=total>1?'<div class="collectionPages">'+arrow(-1)+'<span aria-live="polite">'+(position+1)+' / '+total+'</span>'+arrow(1)+'</div>':''
 const preview=r.image?'<img src="'+collectionImage(r.image)+'" alt="'+esc(r.name)+'">':lookThumb(i)
 const art=r.image?'<button aria-label="Enlarge portrait" class="collectionFull" onclick="zoomCollection(this)">'+preview+'<span class="zoomHint">'+ic('maximize-2')+'</span></button>':preview
 const actions=(k==='run'?collectionBtn(ic('book-open')+'Send to Album','send('+i+')','primary'):'')+
  collectionBtn(k==='looks'?ic('bookmark-check')+'Load look':'Restyle','loadLook('+i+')',k==='run'?'':'primary')+
  (r.image?collectionBtn('Download','downloadRow('+i+')'):'')
 const edit=k==='album'?'':'<div class="collectionEdit">'+collectionBtn('Rename',"renameItem('"+k+"',"+i+")",'collectionQuiet')+collectionBtn('Delete',"removeItem('"+k+"',"+i+")",'collectionQuiet')+'</div>'
 const motion=reveal?'galleryReveal':step>0?'galleryNext':step<0?'galleryPrev':'galleryOpen'
 const contents='<div class="collectionTools">'+back+pages+'</div>'+
  '<div class="collectionSplit '+motion+'"><div class="collectionStage">'+art+'</div>'+
  '<div class="collectionInfo"><small>'+esc(data.join(' · '))+'</small><h3>'+esc(r.name)+'</h3>'+
  '<div class="collectionActions">'+actions+'</div><p role="status" class="collectionNote"></p>'+
  '<div class="collectionTags">'+tags.map(v=>'<span>'+esc(v)+'</span>').join('')+'</div>'+
  (r.state.brief?'<div class="commission"><small>Client brief</small><p>'+esc(r.state.brief.text)+'</p></div>':'')+
  edit+'<details><summary>Portrait ticket</summary><pre>'+esc(r.ticket)+'</pre></details></div></div>'
 collectionOpen(labels[k],contents,'collectionView')
 if(k==='looks')previewLooks()
 if(total>1){
  const stage=modal.querySelector('.collectionStage')
  if(step)modal.querySelectorAll('.collectionPages button')[Number(step>0)].focus({preventScroll:true})
  let start
  stage.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true})
  stage.addEventListener('touchmove',e=>{if(e.touches.length>1)start=null},{passive:true})
  stage.addEventListener('touchend',e=>{
   if(!start||e.touches.length)return
   const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY
   if(Math.abs(dx)>Math.max(48,Math.abs(dy)*1.8)){
    const dir=dx<0?1:-1
    collectionDetail(k,adjacent(dir),false,dir)
   }
  },{passive:true})
 }
}
modal.addEventListener('keydown',event=>{
 if(!modal.classList.contains('salonCollection')||event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.isComposing)return
 const key=event.key,field=modal.querySelector('.collectionSearch input')
 const cards=[...modal.querySelectorAll('.collectionCard:not([hidden]),.briefCard:not([hidden])')]
 if(field&&event.target===field){
  if(key==='Escape'&&field.value){
   event.preventDefault()
   field.value=''
   field.dispatchEvent(new Event('input'))
  }else if((key==='Enter'||key==='ArrowDown')&&cards.length){
   event.preventDefault()
   if(key==='Enter'&&modal.classList.contains('collectionOverview'))cards[0].click()
   else cards[0].focus()
  }
  return
 }
 if(field&&(key==='/'||key.length===1&&key.trim())){
  event.preventDefault()
  field.focus()
  if(key==='/')field.select()
  else{field.value+=key;field.dispatchEvent(new Event('input'))}
  return
 }
 const current=cards.indexOf(event.target)
 if(current>=0&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(key)){
  event.preventDefault()
  const columns=getComputedStyle(cards[current].parentNode).gridTemplateColumns.split(' ').length
  const next={ArrowLeft:current-1,ArrowRight:current+1,ArrowUp:current-columns,ArrowDown:current+columns,Home:0,End:cards.length-1}[key]
  if(next<0&&field)field.focus()
  else cards[Math.max(0,Math.min(cards.length-1,next))].focus()
  return
 }
 if(key==='Escape'&&modal.classList.contains('collectionView')){
  event.preventDefault()
  modal.querySelector('.collectionTools .collectionQuiet').click()
  return
 }
 if(!['ArrowLeft','ArrowRight'].includes(key))return
 const navigation=modal.querySelectorAll('.collectionPages button')
 if(navigation.length){
  event.preventDefault()
  navigation[Number(key==='ArrowRight')].click()
 }
})
function zoomCollection(button){
 const lightbox=document.createElement('dialog')
 lightbox.className='collectionZoom'
 lightbox.setAttribute('aria-label','Portrait preview')
 lightbox.innerHTML='<button aria-label="Close preview">✕</button>'
 lightbox.append(button.querySelector('img').cloneNode())
 // The Android wrapper sends Back to the first dialog in the page.
 modal.before(lightbox)
 lightbox.onclick=event=>{if(event.target!==lightbox.lastChild)lightbox.close()}
 lightbox.onclose=()=>lightbox.remove()
 lightbox.showModal()
}
function loadLook(i){
 if(typeof checkpoint==='function')checkpoint()
 state=copyStyle(rows[i].state)
 who=0
 modal.close()
 leaveRoom()
 go('Character')
}
async function renameItem(k,i){
 if(k!=='looks'&&k!=='run')return
 const r=rows[i],name=await askPlayer('New name',r.name,'Rename')
 if(!name?.trim())return
 await tx([k],o=>{
  const a=o(k),q=a.get(r.id)
  q.onsuccess=()=>{if(q.result)a.put({...q.result,name:name.trim()})}
 })
 await gallery(k,r.id)
}
async function removeItem(k,i){
 if(k!=='looks'&&k!=='run')return
 const r=rows[i]
 if(!await askPlayer('Delete “'+r.name+'”?'))return
 await tx([k],o=>o(k).delete(r.id))
 await gallery(k)
}
async function clearRun(){
 if(!await askPlayer('Clear all Runway portraits? The Album stays untouched.'))return
 await tx(['run'],o=>o('run').clear())
 await gallery('run')
}
async function hash(b){
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',await b.arrayBuffer()))
 return Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('')
}
async function send(i){
 const r=rows[i],id=await hash(r.image)
 let result='missing'
 await tx(['run','album'],o=>{
  const album=o('album'),run=o('run'),check=album.getKey(id)
  check.onsuccess=()=>{
   if(check.result!==undefined){result='duplicate';return}
   const source=run.get(r.id)
   source.onsuccess=()=>{
    if(!source.result)return
    // Move only the requested row in this transaction. No decoding or recompression.
    album.add({...source.result,id})
    run.delete(r.id)
    result='moved'
   }
  }
 })
 if(result==='duplicate')return collectionMessage('This exact portrait is already in your Album.')
 if(result==='missing')return collectionMessage('This portrait has already left the Runway.')
 await gallery('album',id)
}

// Titles and scene swatches decorate the cards. A pinned brief retains its original ID and text.
const briefTitles=('Neon frequency|Match point|Night train|Last encore|Copper rain|Tulip season|Redline|Lunar silver|Alpine blue|On patrol|Monochrome|In motion|After midnight|Candy stripes|Halfpipe|Quiet chapter|Desert star|Sea spray|Opening night|Garage glam|Stargazer|Undercover|First bloom|Side B|Garden guest|Under sail|Silver screen|Snow market|Eight ball|Mirror ball|Pine trail|First light|Coral diner|Paperback date|Festival field|New beginnings|Golden skyline|Blue note|Rink rivals|Starting line|Sun seekers|Masked ball|Summit trail|Snow contrast|Disco duet|Moon landing|Opera box|Fireside').split('|')
const briefScenes=[12,6,1,11,7,5,10,15,4,0,11,3,8,9,10,13,2,0,11,1,15,8,5,12,3,6,11,9,10,12,14,0,10,13,5,9,1,11,4,2,6,8,14,4,12,15,11,9]
async function deck(couple=state.couple){
 const epoch=++collectionEpoch
 const done=new Set((await all('history')).map(b=>b.id))
 if(epoch!==collectionEpoch)return
 collectionReset()
 const tabs='<div class="briefTabs">'+btn('Solo','deck(false)',!couple)+btn('Couple','deck(true)',!!couple)+'</div>'
 const currentId=state.brief?.id
 const briefContext=state.brief&&couple!==state.brief.couple?'<p>'+esc(state.brief.text)+'</p>':''
 const pin=state.brief?'<div class="briefPinned"><div><small>'+ic('bookmark-check')+'Pinned · '+esc(briefTitles[currentId])+'</small>'+briefContext+'</div>'+collectionBtn('Unpin','pinBrief(-1)','collectionQuiet')+'</div>':''
 const first=couple?36:0,count=couple?12:36
 const draw=collectionBtn(ic('layers')+'Draw a brief','drawClientBrief()','primary')
 const ids=Array.from({length:count},(_,i)=>first+i)
 if(ids.includes(currentId))ids.unshift(ids.splice(ids.indexOf(currentId),1)[0])
 const cards=ids.map(id=>{
  const swatch=briefScenes[id]
  const pos=(swatch%4*100/3)+'% '+(Math.floor(swatch/4)*100/3)+'%'
  return btn('<span class="briefPic" style="--tile:'+pos+'"><b>'+esc(briefTitles[id])+'</b></span>'+
   '<span class="briefText"><b>'+esc(briefTitles[id])+'</b>'+esc(briefs[id])+'</span><span class="briefStatus"><span>'+(id===currentId?'Pinned':'Pin brief →')+'</span><span>'+(done.has(id)?'✓ Painted':'')+'</span></span>',
   'pinBrief('+id+')',id===currentId,'briefCard')
 }).join('')
 collectionOpen('Client briefs','<div class="collectionTools">'+tabs+draw+'</div>'+collectionSearch('Find a brief')+pin+collectionMiss()+'<div class="briefCards">'+cards+'</div>','briefBook')
 collectionFilter(ids.map(id=>[briefTitles[id],briefs[id],done.has(id)?'painted':'new'].join(' ')))
}
function drawClientBrief(){
 const cards=[...modal.querySelectorAll('.briefCard:not([hidden])')]
 const fresh=cards.filter(el=>!el.classList.contains('on'))
 const pool=fresh.length?fresh:cards
 if(pool.length)pool[Math.floor(Math.random()*pool.length)].click()
}
function pinBrief(id){
 if(id>=0&&state.brief?.id===id){modal.close();leaveRoom();return}
 if(typeof checkpoint==='function')checkpoint()
 if(id<0)delete state.brief
 else {
  state.brief={id,text:briefs[id],couple:id>=36}
  state.couple=id>=36
  who=0
 }
 modal.close()
 leaveRoom()
 go('Character')
}
