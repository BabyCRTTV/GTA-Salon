const studioURL='https://gta-salon-painter.8bittrade.workers.dev/'
const $=id=>document.getElementById(id),modal=$('modal'),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;')
const person=man=>({Model:man?'Man':'Woman','Skin tone':tones[3],Cut:man?'Side part':'Long waves',Color:man?'Espresso':'Dark brown',Theme:'City chic',Extras:'Include extras',Mood:'Soft smile',...(man?{Beard:'Clean-shaven'}:{})})
let state=JSON.parse(localStorage.getItem('gtaSalon.draft')||'null')||{people:[person(false),person(true)],couple:false,scene:{Backdrop:'Sunset salon',Pose:poses[0],Framing:'Waist-up',Lighting:'Natural',Weather:'None'}},who=0,station='Character',key='Model',endpoint=localStorage.getItem('gtaSalon.painter')||'',token='',busy=false
const current=()=>state.people[who],shared=()=>['Scene','Companions'].includes(station),target=()=>shared()?state.scene:current()
function pop(title,html){if($('notice').parentNode===modal)document.body.append($('notice'));modal.className='';modal.innerHTML='<div class="line"><h2>'+esc(title)+'</h2><button onclick="modal.close()" aria-label="Close">✕</button></div>'+html;modal.showModal();modal.scrollTop=0}
function tell(msg){if(modal.open){modal.append($('notice'));modal.addEventListener('close',()=>document.body.append($('notice')),{once:true})}$('notice').textContent=msg;clearTimeout(tell.id);tell.id=setTimeout(()=>$('notice').textContent='',3500)}
const db=new Promise((ok,no)=>{let q=indexedDB.open('gtaSalon.vault',1);q.onupgradeneeded=()=>['run','looks','album','history'].forEach(k=>q.result.createObjectStore(k,{keyPath:'id'}));q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})
async function tx(names,fn){
 let d=await db
 return new Promise((ok,no)=>{let t=d.transaction(names,'readwrite'),res=fn(k=>t.objectStore(k));t.oncomplete=()=>ok(res?.result);t.onabort=()=>no(t.error)})
}
const all=k=>tx([k],o=>o(k).getAll()),snapshot=()=>copyStyle(state)
function record(name,s=snapshot()){return {id:salonID(),date:Date.now(),name,state:s,ticket:ticket(s)}}
async function saveLook(){let name=await askPlayer('Name your look','Sunset look','Save look');if(name?.trim()){await tx(['looks'],o=>o('looks').add(record(name.trim())));tell('Look saved on this device')}}
let pending
async function addPortrait(image,s,mode){
 let item={...record(s.brief?briefTitles[s.brief.id]:'Studio portrait',s),image,mode}
 pending=item
 await tx(['run','history'],o=>{o('run').add(item);if(s.brief)o('history').put(s.brief)})
 pending=null;await gallery('run',item.id)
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
 finally{busy=false;$('paint').disabled=false;$('paint').innerHTML=ic('paintbrush')+'Paint portrait'}
}
async function validate(b){if(!/^image\/(png|jpeg|webp)$/.test(b.type))throw Error('Expected PNG, JPEG or WebP');let im=await createImageBitmap(b);im.close()}
async function showTicket(){pop('Portrait ticket','<p>'+esc(state.scene.Lighting)+' · '+esc(state.scene.Weather)+' · '+esc(state.scene.Framing)+'</p><textarea readonly>'+esc(ticket(state))+'</textarea><div class="row">'+btn('Copy prompt','copyPrompt()')+'<label>Import finished painting <input type="file" accept="image/png,image/webp,image/jpeg" onchange="importPainting(this.files[0])"></label></div><p>Paste the ticket into your image tool, then import the result to this Runway. Keep the styling unchanged until import.</p>')}
async function copyPrompt(){let a=modal.querySelector('textarea');a.select();if(!document.execCommand('copy'))await navigator.clipboard.writeText(a.value);a.blur();modal.querySelector('.row button').textContent='Copied'}
async function importPainting(b){if(b){await validate(b);await addPortrait(b,snapshot(),'Imported')}}
window.onunhandledrejection=e=>tell(e.reason?.message||'Unable to save. Check free space.')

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
 <details><summary>Using the 3D mirror</summary><p>Drag to turn. Double-click to face forward. Choose View to change the camera without changing your portrait framing. The Art switch brings back the illustrated mirror. Both run on this device.</p><p>The 3D fitting uses shared cuts and outfit meshes. Some poses, props, ink and accessories are approximations. Companions are specified on the ticket. The painter uses your selections and may draw details differently.</p><a href="models/LICENSE.txt">Model credits</a></details>
 <h3>Keep your work</h3><p>Saved in this browser or app on this device. Export before clearing storage, uninstalling or changing devices. Restore merges missing records and keeps existing ones.</p>
 <div class="row"><button onclick="backup()">Export backup</button><label>Restore backup <input type="file" accept=".json" onchange="restore(this.files[0])"></label></div>
 <h3>GTA Salon · 0.4.0</h3><div class="row"><button onclick="updateGame()">Check for updates</button><a href="GTA-Salon.exe" download>Desktop launcher</a><a href="https://github.com/BabyCRTTV/GTA-Salon">GitHub</a></div><p>Independent fan project. No affiliation with Rockstar Games.</p>`)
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
async function updateGame(){let r=await fetch('version.json',{cache:'no-store'});if(!r.ok)return tell('Could not check for updates');let v=await r.json();if(v.version==='0.4.0')return tell('You have the latest version.');if(await askPlayer('Load '+v.version+'? Your work stays on this device.')){await (await navigator.serviceWorker?.getRegistration())?.update();location.reload()}}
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
 if(!await askPlayer('Restore missing items, including '+obj.album.length+' backed-up Album records?'))return
 await tx(stores,o=>{for(let k of stores)for(let r of obj[k]){let a=o(k),q=a.getKey(r.id);q.onsuccess=()=>{if(q.result===undefined)a.add(r)}}})
 tell('Backup restored.')
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
// Some embedded Chromium releases predate these web APIs. Only clone plain styling data here.
function copyStyle(s){return typeof structuredClone==='function'?structuredClone(s):JSON.parse(JSON.stringify(s))}
function salonID(){return crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')}
