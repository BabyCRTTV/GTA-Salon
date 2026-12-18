const origin='https://babycrttv.github.io'
export default {
 async fetch(req,env){
  const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
  const status=n=>new Response(null,{status:n,headers})
  if(req.headers.has('Origin')&&req.headers.get('Origin')!==origin)return status(403)
  if(req.method==='OPTIONS')return status(204)
  if(req.method!=='POST')return status(405)
  const auth=req.headers.get('Authorization')||''
  if(!auth.startsWith('Bearer ')||!env.PASS_HASH)return status(401)
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(auth.slice(7)))
  if(Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')!==env.PASS_HASH)return status(401)
  if(new URL(req.url).pathname==='/check')return status(env.AI?204:503)
  if(+req.headers.get('Content-Length')>48000)return status(413)
  const {prompt,size}=await req.json().catch(()=>({}))||{}
  if(typeof prompt!=='string'||prompt.length>24000||!prompt.startsWith('GTA poster /')||!['1024x1536','1536x1024'].includes(size))return status(400)
  try{
   let encoded
   if(env.OPENAI_API_KEY){
    const r=await fetch('https://api.openai.com/v1/images/generations',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+env.OPENAI_API_KEY},body:JSON.stringify({model:env.IMAGE_MODEL||'gpt-image-2.5-flare',prompt,size,n:1,output_format:'png'})})
    if(!r.ok)return status(r.status===429?429:502)
    encoded=(await r.json()).data[0].b64_json
   }else{
    const data=new FormData()
    const [width,height]=size.split('x')
    data.append('prompt',prompt)
    data.append('width',width)
    data.append('height',height)
    const body=new Response(data)
    const result=await env.AI.run('@cf/black-forest-labs/flux-2-klein-4b',{multipart:{body:body.body,contentType:body.headers.get('content-type')}})
    encoded=result.image
   }
   const type=encoded.startsWith('/9j/')?'image/jpeg':encoded.startsWith('iVBOR')?'image/png':encoded.startsWith('UklG')?'image/webp':null
   if(!type)return status(502)
   return new Response(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)),{headers:{...headers,'Content-Type':type}})
  }catch(e){return status(/limit|quota|429/i.test(e.message)?429:502)}
 }
}
