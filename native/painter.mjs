// Optional private Worker. Configure secrets on the host, never in site files.
export default {
 async fetch(req,env){
  const headers={'Access-Control-Allow-Origin':'https://babycrttv.github.io','Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'}
  const error=status=>new Response(null,{status,headers})
  if(req.method==='OPTIONS')return error(204)
  if(req.method!=='POST')return error(405)
  if(!env.SALON_PASS||!env.OPENAI_API_KEY||req.headers.get('Authorization')!=='Bearer '+env.SALON_PASS)return error(401)
  const {prompt,size}=await req.json()
  if(typeof prompt!=='string'||prompt.length>24000||!prompt.startsWith('GTA poster /')||!['1024x1536','1536x1024'].includes(size))return error(400)
  const r=await fetch('https://api.openai.com/v1/images/generations',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+env.OPENAI_API_KEY},body:JSON.stringify({model:env.IMAGE_MODEL||'gpt-image-1.5',prompt,size,n:1,output_format:'png'})})
  if(!r.ok)return error(r.status)
  const encoded=(await r.json()).data[0].b64_json
  return new Response(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)),{headers:{...headers,'Content-Type':'image/png'}})
 }
}
