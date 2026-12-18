const studioURL='https://gta-salon-painter.8bittrade.workers.dev/'
const $=id=>document.getElementById(id),modal=$('modal'),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;')
const person=man=>({Model:man?'Man':'Woman','Skin tone':tones[3],Cut:man?'Side part':'Long waves',Color:man?'Espresso':'Dark brown',Theme:'City chic',Extras:'Include extras',Mood:'Soft smile',...(man?{Beard:'Clean-shaven'}:{})})
let state=JSON.parse(localStorage.getItem('gtaSalon.draft')||'null')||{people:[person(false),person(true)],couple:false,scene:{Backdrop:'Sunset salon',Pose:poses[0],Framing:'Waist-up',Lighting:'Natural',Weather:'None'}},who=0,station='Character',key='Model',endpoint=localStorage.getItem('gtaSalon.painter')||'',token='',busy=false
const current=()=>state.people[who],shared=()=>['Scene','Companions'].includes(station),target=()=>shared()?state.scene:current()
const icons=['M4 21v-2a8 6 0 0 1 16 0v2M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0','M4 21L20 4M4 4l16 17M9 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0','M8 21h8V10H8zM10 10V5l4-3v8M8 14h8','M8 9h8l2 3v9H6v-9zM10 9V2h4v7M10 14h4','M8 4a4 4 0 0 0 8 0l6 4-3 5-3-2v10H8V11l-3 2-3-5z','M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z','M12 4a8 8 0 1 1-7 4M15 4a3 3 0 1 1-6 0 3 3 0 1 1 6 0','M3 9l4-5h10l4 5-9 12zM3 9h18M8 9l4 12 4-12-4-5z','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 10h1m6 0h1M8 15q4 5 8 0','M12 12C6 3 6 19 2 13Q3 22 12 16Q21 22 22 13C18 19 18 3 12 12','M3 4h18v16H3zM3 17l6-7 5 6 3-3 4 5M16 8h1','M6 17q6-12 12 0q2 5-6 3-8 2-6-3M4 10v2M9 5v3m6-3v3m5 2v2']
function btn(text,fn,on=false,cls=''){return '<button class="'+cls+(on?' on':'')+'" aria-pressed="'+on+'" onclick="'+fn+'">'+text+'</button>'}
function go(name,k=Object.keys(menus[name])[0]){
 station=name;key=k;drawUI();$('scroll').scrollTop=0
}
function switchMode(c,i=0){state.couple=c;who=i;if(!c&&state.brief?.couple||c&&state.brief&&!state.brief.couple)delete state.brief;go('Character')}
function refresh(){
 localStorage.setItem('gtaSalon.draft',JSON.stringify(state))
 let c=render(state);if(state.couple)c.className='pair';$('mirror').replaceChildren(c)
 $('engine').textContent=(endpoint===studioURL?(token?'✦ AI painter ready':'Unlock AI painter'):endpoint?'Connected painter':'Local • Enable AI painter')+'  ⚙︎'
 $('pin').textContent=state.brief?'✧  '+state.brief.text:''
 $('pin').onclick=deck
}
function drawUI(){
 refresh()
 let man=current().Model==='Man'
 $('stations').innerHTML=Object.keys(menus).map((n,i)=>!man&&i===9?'':btn('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[i]+'"/></svg>'+n,"go('"+n+"')",n===station)).join('')
 $('stations').querySelector('.on')?.scrollIntoView({block:'nearest',inline:'nearest'})
 $('modes').innerHTML=btn('Solo','switchMode(false)',!state.couple)+btn('Couple','switchMode(true)',state.couple)+(state.couple?['A','B'].map((a,i)=>btn(a,'switchMode(true,'+i+')',who===i)).join(''):'')
 $('heading').innerHTML='<small>'+(shared()?'Shared setting':state.couple?'Character '+(who?'B':'A'):'Styling studio')+'</small><h2>'+station+'</h2>'
 let keys=Object.keys(menus[station])
 $('tabs').innerHTML=station==='Character'||keys.length===1?'':keys.map(k=>btn(k,"go(station,'"+k+"')",key===k)).join('')
 $('tabs').style.display=$('tabs').innerHTML?'flex':'none'
 $('tabs').querySelector('.on')?.scrollIntoView({block:'nearest',inline:'nearest'})
 options()
}
let choices=[]
const pickerCards=[]
function options(){
 let p=target(),box=$('scroll'),pos=box.scrollTop
 if(station==='Character'){
 box.innerHTML='<h3>Choose your model</h3><div class="grid">'+['Woman','Man'].map((n,i)=>btn('<canvas></canvas>'+n,'model('+i+')',p.Model===n,'model')).join('')+'</div><h3>Skin tone</h3><div class="tones">'+tones.map((v,i)=>'<button aria-label="Tone '+(i+1)+'" style="background:'+v+'" class="'+(p['Skin tone']===v?'on':'')+'" onclick="tone('+i+')"></button>').join('')+'</div><p>Choose any station to start styling. You can change your model at any time.</p><button onclick="go(\'Hair\')">Style hair &nbsp; →</button>'
 box.querySelectorAll('canvas').forEach((slot,i)=>{
  // Retain the native-resolution canvas across station and skin tone changes.
  pickerCards[i] ??= portrait(person(i),false)
  slot.replaceWith(pickerCards[i])
 })
 return
 }
 let values=menus[station][key],group=Array.isArray(values)?{'':values}:values
 choices=Object.values(group).flat()
 let custom=['Color','Design','Main','Second','Accent'].includes(key),v=p[key+'Hex'],lim=limits[key],q=$('search')?.dataset.k===key?$('search').value:''
 box.innerHTML='<div class="line"><h3>'+key+'</h3>'+(!['Extras','Lighting','Weather','Backdrop','Framing','Pose','Beard'].includes(key)?btn('Clear','clearField()'):'')+'</div>'+
 (lim?'<p>'+(lim<10?'Choose up to '+lim:'Select any')+(key==='Design'?' • second design on ring finger':'')+' · '+(p[key]?.length||0)+' selected</p>':'')+
 (custom?'<div class="row"><input aria-label="Exact shade" type="color" value="'+esc(v||shade(p,key)||'#b92741')+'" oninput="customShade(this.value)" onchange="options()"><span id="hex">'+(v?esc(v):'Custom shade')+'</span>'+btn('Use preset','customShade(null);options()')+'</div>':'')+
 (choices.length>20?'<input type="search" id="search" data-k="'+key+'" style="margin-top:12px" placeholder="Search '+choices.length+' options" oninput="filter(this.value)">':'')+
 Object.entries(group).map(([g,opts])=>'<div class="group">'+(g?'<h3>'+g+'</h3>':'')+'<div class="grid">'+opts.map(n=>{
 let col=key==='Color'?dye[n]:palette[n]?[palette[n]]:null
 let dot=col?'<span class="dot" style="background:'+(col.length===1?col[0]:'linear-gradient(125deg,'+col.join(',')+')')+'"></span>':''
 let selected=lim?p[key]?.includes(n):p[key]===n
 return btn(dot+esc(n)+(selected?' ✓':''),'choose('+choices.indexOf(n)+')',!!selected)
 }).join('')+'</div></div>').join('')
 if($('search')){$('search').value=q;filter(q)}box.scrollTop=pos
}
function filter(v){document.querySelectorAll('.group').forEach(g=>{let count=0;g.querySelectorAll('button').forEach(b=>{b.hidden=!b.textContent.toLowerCase().includes(v.toLowerCase());if(!b.hidden)count++});g.hidden=!count})}
function customShade(v){if(v)target()[key+'Hex']=v;else delete target()[key+'Hex'];$('hex').textContent=v||'Custom shade';refresh()}
function model(i){let p=current();if(p.Model===['Woman','Man'][i])return;p.Model=i?'Man':'Woman';p.Cut=person(i).Cut;if(i)p.Beard='Clean-shaven';else delete p.Beard;drawUI()}
function tone(i){current()['Skin tone']=tones[i];refresh();options()}
function clearField(){delete target()[key];delete target()[key+'Hex'];refresh();options()}
function choose(i){
 let p=target(),v=choices[i],lim=limits[key]
 if(lim){let a=p[key]||[];if(a.includes(v))p[key]=a.filter(x=>x!==v);else if(a.length<lim)p[key]=[...a,v];else return tell('Remove a selection first.')}
 else p[key]=v
 refresh();options()
}
function pop(title,html){modal.innerHTML='<div class="line"><h2>'+esc(title)+'</h2><button onclick="modal.close()" aria-label="Close">✕</button></div>'+html;modal.showModal();modal.scrollTop=0}
function tell(msg){if(modal.open)return alert(msg);$('notice').textContent=msg;clearTimeout(tell.id);tell.id=setTimeout(()=>$('notice').textContent='',3500)}
const db=new Promise((ok,no)=>{let q=indexedDB.open('gtaSalon.vault',1);q.onupgradeneeded=()=>['run','looks','album','history'].forEach(k=>q.result.createObjectStore(k,{keyPath:'id'}));q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})
async function tx(names,fn){
 let d=await db
 return new Promise((ok,no)=>{let t=d.transaction(names,'readwrite'),res=fn(k=>t.objectStore(k));t.oncomplete=()=>ok(res?.result);t.onabort=()=>no(t.error)})
}
const all=k=>tx([k],o=>o(k).getAll()),snapshot=()=>structuredClone(state)
function record(name,s=snapshot()){return {id:crypto.randomUUID(),date:Date.now(),name,state:s,ticket:ticket(s)}}
async function saveLook(){let name=prompt('Name your look','Sunset look');if(name?.trim()){await tx(['looks'],o=>o('looks').add(record(name.trim())));tell('Look saved on this device')}}
let pending
async function addPortrait(image,s,mode){
 let item={...record(s.brief?'Brief '+(s.brief.id+1):'Studio portrait',s),image,mode}
 pending=item
 await tx(['run','history'],o=>{o('run').add(item);if(s.brief)o('history').put(s.brief)})
 pending=null;await gallery('run')
}
async function paint(){
 if(busy)return
 if(endpoint===studioURL&&!token)return settings()
 const painter=endpoint
 busy=true;$('paint').disabled=true;$('paint').textContent='Painting…'
 let s=snapshot()
 try{
 let image
 if(endpoint){
 let r=await fetch(painter,{redirect:'error',method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({prompt:ticket(s),size:s.couple?'1536x1024':'1024x1536'})})
 if(!r.ok)throw Error(({401:'Unlock the painter in settings',429:'Painter usage limit reached. Try again later',502:'The image service could not complete this portrait'})[r.status]||'Painter returned '+r.status)
 image=await r.blob();await validate(image)
 }else image=await new Promise(resolve=>render(s,true).toBlob(resolve,'image/webp',.96))
 await addPortrait(image,s,painter===studioURL?'AI portrait':painter?'Connected painter':'Local poster')
 }catch(e){tell(e.message+'. Your selections are still here.')}
 finally{busy=false;$('paint').disabled=false;$('paint').textContent='✦  Paint portrait'}
}
async function validate(b){if(!/^image\/(png|jpeg|webp)$/.test(b.type))throw Error('Expected PNG, JPEG or WebP');let im=await createImageBitmap(b);im.close()}
async function showTicket(){pop('Portrait ticket','<p>'+esc(state.scene.Lighting)+' · '+esc(state.scene.Weather)+' · '+esc(state.scene.Framing)+'</p><textarea readonly>'+esc(ticket(state))+'</textarea><div class="row">'+btn('Copy prompt','copyPrompt()')+'<label>Import finished painting <input type="file" accept="image/png,image/webp,image/jpeg" onchange="importPainting(this.files[0])"></label></div><p>Paste the ticket into your image tool, then import the result to this Runway. Keep the styling unchanged until import.</p>')}
async function copyPrompt(){let a=modal.querySelector('textarea');a.select();if(!document.execCommand('copy'))await navigator.clipboard.writeText(a.value);a.blur();modal.querySelector('.row button').textContent='Copied'}
async function importPainting(b){if(b){await validate(b);await addPortrait(b,snapshot(),'Imported')}}
let rows=[],urls=[]
modal.addEventListener('close',()=>{urls.forEach(u=>URL.revokeObjectURL(u));urls=[]})
const labels={run:'Runway',album:'Lookbook Album',looks:'Saved looks'}
async function gallery(k){
 rows=(await all(k)).sort((a,b)=>b.date-a.date)
 pop(labels[k],(k==='run'&&rows.length?btn('Clear Runway','clearRun()'):'')+(!rows.length?'<p>'+({album:'Send a portrait here from the Runway to keep it.',run:'Paint a portrait in the studio to see it here.',looks:'Save your first look in the studio.'})[k]+'</p>':'')+rows.map((r,i)=>{
 let u=r.image&&URL.createObjectURL(r.image);if(u)urls.push(u)
 return '<article>'+(u?'<img loading="lazy" alt="Portrait" src="'+u+'">':'')+'<h3>'+esc(r.name)+'</h3><p>'+esc([r.mode,r.state.scene.Backdrop,r.state.scene.Lighting,r.state.scene.Weather].filter(Boolean).join(' · '))+'</p>'+(r.state.brief?'<p>✧ '+esc(r.state.brief.text)+'</p>':'')+'<div class="row">'+(k==='run'?btn('Send to Album','send('+i+')',false,'primary'):'')+btn(k==='looks'?'Load':'Restyle','loadLook('+i+')')+(k!=='album'?btn('Rename',"renameItem('"+k+"',"+i+")")+btn('Delete',"removeItem('"+k+"',"+i+")"):'')+(u?btn('Download','downloadRow('+i+')'):'')+'</div><details><summary>Portrait ticket</summary><pre>'+esc(r.ticket)+'</pre></details></article>'
 }).join(''))
}
function loadLook(i){state=structuredClone(rows[i].state);who=0;modal.close();go('Character')}
async function renameItem(k,i){let r=rows[i],name=prompt('New name',r.name);if(name?.trim()){await tx([k],o=>{let a=o(k),q=a.get(r.id);q.onsuccess=()=>{if(q.result)a.put({...q.result,name:name.trim()})}});gallery(k)}}
async function removeItem(k,i){if(confirm('Delete this item?')){await tx([k],o=>o(k).delete(rows[i].id));gallery(k)}}
async function clearRun(){if(confirm('Clear all Runway portraits? The Album stays untouched.')){await tx(['run'],o=>o('run').clear());gallery('run')}}
async function hash(b){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await b.arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join('')}
async function send(i){
 let r=rows[i],id=await hash(r.image),dup=false
 await tx(['run','album'],o=>{let a=o('album'),b=o('run'),q=a.getKey(id);q.onsuccess=()=>{if(q.result){dup=true;return}let src=b.get(r.id);src.onsuccess=()=>{if(src.result){a.add({...src.result,id});b.delete(r.id)}}}})
 if(dup)return tell('This exact portrait is already in your Album.')
 gallery('album')
}
async function deck(){
 let done=(await all('history')).map(b=>b.id)
 pop('Client briefs','<p>Pick a card or draw from your current mode. Each brief stays pinned until you change it.</p><div class="row">'+btn('Draw '+(state.couple?'couple':'solo')+' brief','pinBrief('+(Math.floor(Math.random()*(state.couple?12:36))+(state.couple?36:0))+')',false,'primary')+(state.brief?btn('Unpin','pinBrief(-1)'):'')+'</div>'+[0,36].map((start,j)=>'<h3>'+(j?'Couples':'Solo')+'</h3><div class="grid">'+briefs.slice(start,j?48:36).map((t,i)=>btn((done.includes(i+start)?'✓ Painted · ':'')+t,'pinBrief('+(i+start)+')',state.brief?.id===i+start)).join('')+'</div>').join(''))
}
function pinBrief(id){if(id<0)delete state.brief;else {state.brief={id,text:briefs[id],couple:id>=36};state.couple=id>=36;who=0}modal.close();go('Character')}
window.onunhandledrejection=e=>tell(e.reason?.message||'Unable to save. Check free space.')
ready.then(()=>go('Character')).catch(e=>tell('Studio failed to load. '+e.message))
function settings(){
 pop('Studio settings',`<h3>✦ AI portrait studio</h3>
 <p>Paint from your full ticket with FLUX.2 Klein on Cloudflare. Only the ticket is sent when you paint. The studio uses the owner's shared daily allowance. Paid accounts can incur overage charges. Check hands, jewelry and other fine details.</p>
 <div class="row"><input type="password" id="salonCode" autocomplete="off" placeholder="Private studio code" aria-label="Private studio code"><button class="primary" id="unlock" onclick="activatePainter()">Enable AI</button></div>
 <p>Or select your private code file. Access lasts until you reload.</p>
 <input style="max-width:100%" type="file" accept=".txt,text/plain" id="studioFile" onchange="readCode(this.files[0])">
 <p id="authStatus" role="status">${endpoint===studioURL&&token?'AI enabled':endpoint?'Painter selected':'Local poster active'}</p>
 <button onclick="useLocal()">Use local posters</button>
 <details><summary>Local posters and custom servers</summary><p>Local posters use 20 illustrated model bases and 16 background families. They approximate hair, colors, some makeup, jewelry, lighting and weather. They share poses, clothes and expressions and omit fine details, tattoos, pets and full-body framing.</p>
 <p>For a custom painting, copy the full Ticket to an image tool and import its result, or connect a private painter for one-button rendering. A connected painter receives your styling prompt and may incur charges. Check the result for accuracy.</p>
 <input id="endpoint" type="url" style="width:100%" placeholder="Private HTTPS painter URL" value="${esc(endpoint===studioURL?'':endpoint)}"><div class="row"><input id="token" type="password" autocomplete="off" placeholder="Painter passcode"><button onclick="connect()">Apply</button><button onclick="$('endpoint').value='';connect()">Use local</button></div><p>Passcode lasts until reload. Never enter a provider API key here.</p></details>
 <h3>Keep your work</h3><p>Saved in this browser or app on this device. Export before clearing storage, uninstalling or changing devices. Restore merges missing records and keeps existing ones.</p>
 <div class="row"><button onclick="backup()">Export backup</button><label>Restore backup <input type="file" accept=".json" onchange="restore(this.files[0])"></label></div>
 <h3>GTA Salon · 0.2.1</h3><div class="row"><button onclick="updateGame()">Check for updates</button><a href="GTA-Salon.apk" download>Android APK</a><a href="GTA-Salon.exe" download>Windows EXE</a><a href="https://github.com/BabyCRTTV/GTA-Salon">GitHub</a></div><p>Independent fan project. No affiliation with Rockstar Games.</p>`)
}
function useLocal(){endpoint='';token='';localStorage.removeItem('gtaSalon.painter');modal.close();refresh()}
async function readCode(file){
 if(!file)return
 if(file.size>256){$('authStatus').textContent='Select the private studio text file.';return}
 $('salonCode').value=(await file.text()).trim()
 await activatePainter()
}
async function activatePainter(){
 const value=$('salonCode').value.trim(),msg=$('authStatus'),button=$('unlock')
 if(!/^[0-9a-f]{32}$/i.test(value)){msg.textContent='Use the private 32-character studio code.';return}
 button.disabled=true;msg.textContent='Checking access…'
 try{
 const r=await fetch(studioURL+'check',{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+value}})
 if(!r.ok){msg.textContent=r.status===401?'Incorrect studio code.':'Painter unavailable. Please retry.';return}
 if(!modal.open||!button.isConnected)return
 endpoint=studioURL;token=value;localStorage.setItem('gtaSalon.painter',endpoint)
 $('salonCode').value='';modal.close();refresh();tell('AI painter ready. Choose Paint portrait.')
 }catch{msg.textContent='Could not reach the studio. Check your connection.'}
 finally{button.disabled=false}
}
function connect(){let v=$('endpoint').value.trim();if(v&&!/^https:\/\//.test(v))return tell('Use an HTTPS endpoint')
 endpoint=v;token=v&&v!==studioURL?$('token').value:'';localStorage.setItem('gtaSalon.painter',v);modal.close();refresh()}
async function updateGame(){let r=await fetch('version.json',{cache:'no-store'});if(!r.ok)return tell('Could not check for updates');let v=await r.json();if(v.version==='0.2.1')return tell('You have the latest version.');if(confirm('Load '+v.version+'? Your work stays on this device.')){await (await navigator.serviceWorker?.getRegistration())?.update();location.reload()}}
const toData=b=>new Promise((ok,no)=>{let r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b)})
async function download(b,name){
 if(window.SalonFiles){SalonFiles.save(name,(await toData(b)).split(',')[1]);return}
 let a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function downloadRow(i){let b=rows[i].image;download(b,'GTA-Salon-'+Date.now()+'.'+b.type.split('/')[1])}
const stores=['run','album','looks','history']
async function backup(){
 let obj={format:'GTA Salon 1'}
 let reqs=[]
 await tx(stores,o=>{reqs=stores.map(k=>o(k).getAll())})
 for(let [i,k] of stores.entries()){obj[k]=reqs[i].result;for(let r of obj[k])if(r.image)r.image=await toData(r.image)}
 await download(new Blob([JSON.stringify(obj)],{type:'application/json'}),'GTA-Salon-'+Date.now()+'.json')
}
async function restore(file){
 if(!file)return
 let obj=JSON.parse(await file.text())
 if(obj.format!=='GTA Salon 1')throw Error('Unrecognized backup')
 for(let k of stores)for(let r of obj[k]){
 if(k!=='history'&&(!r.state?.people||!r.state.scene))throw Error('Incomplete backup')
 if(k==='run'||k==='album'){if(!/^data:image\/(png|jpeg|webp);base64,/.test(r.image))throw Error('Invalid image')
 r.image=await (await fetch(r.image)).blob();await validate(r.image);if(k==='album'&&r.id!==await hash(r.image))throw Error('Album checksum mismatch')}
 }
 if(!confirm('Restore missing items, including '+obj.album.length+' backed-up Album records?'))return
 await tx(stores,o=>{for(let k of stores)for(let r of obj[k]){let a=o(k),q=a.getKey(r.id);q.onsuccess=()=>{if(q.result===undefined)a.add(r)}}})
 tell('Backup restored.')
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
