const art={}
const ready=Promise.all(['mirror','poster','sunset','scenes','her','him'].map(k=>{
 let im=art[k]=new Image();im.src=k+'.webp?v=1';return im.decode()
}))
const rgb=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16))
const canvas=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
function type(c,man){
 if(c==='Long waves'&&!man||c==='Side part'&&man||!c)return -1
 return [/bob|fade|taper/i,/blunt|crop|crew|caesar|ivy/i,/pony|quiff|pomp|brushed|hawk|spiky/i,/curly|afro|coil|curls/i,/bun|knot|twist|chignon/i,/pixie|buzz|shaved|short|undercut|tight/i,/braid|cornrow|locs|fishtail/i,/long|flow|silk|waves|straight/i,/lob|shag|curtain|mullet|layer|wolf|butterfly/i].findIndex((r,i)=>r.test(c)&&(i||!c.includes('Blunt')))
}
function portrait(p,final){
 const man=p.Model==='Man',idx=type(p.Cut,man),atlas=idx>=0
 // Keep the original mirror pixels. Color masks and overlays use 800-unit coordinates.
 const side=atlas||final?800:art.mirror.naturalHeight, ratio=side/800
 let c=canvas(side),ctx=c.getContext('2d'),im=atlas?art[man?'him':'her']:art[final?'poster':'mirror']
 if(atlas){let n=im.width/3;ctx.drawImage(im,n*(idx%3)+5,n*Math.floor(idx/3)+5,n-10,n-10,0,0,800,800)}
 else ctx.drawImage(im,man?im.height:0,0,im.height,im.height,0,0,side,side)
 let data=ctx.getImageData(0,0,side,side),d=data.data
 const [hc,tc]=(p.ColorHex?[p.ColorHex]:dye[p.Color]||dye['Dark brown']).map(rgb),skin=rgb(p['Skin tone']),main=rgb(shade(p,'Main')||['#9d2545','#163448','#246963','#b24c32','#6d335e','#494453'][Object.keys(outfits).indexOf(p.Theme)%6]||'#663843'),second=rgb(shade(p,'Second')||'#fff6ee'),trim=shade(p,'Accent')&&rgb(shade(p,'Accent'))
 let [cx,ey,unit]=atlas?(man?[406,272,62]:[[415,250,60],[400,253,60],[410,260,60],[423,282,60],[404,300,60],[420,282,60],[420,226,60],[405,234,60],[410,245,60]][idx]):(man?(final?[386,187,43]:[434,194,45]):final?[416,204,44]:[376,213,44])
 let beard=man&&p.Beard&&p.Beard!=='Clean-shaven'?p.Beard:''
 let lip=p.Lips?rgb(palette[p.Lips]):p['Full face']?rgb('#ba2443'):null
 for(let j=0;j<d.length;j+=4){
 if(!d[j+3])continue
 let r=d[j],g=d[j+1],b=d[j+2],x=(j/4%side)/ratio,y=Math.floor(j/(4*side))/ratio,color,v,glow=0
 if(b>r*1.18&&b>g*1.12){
 let mix=0
 if(tc)mix=/split/.test(p.Color)?+(x>cx):/money/.test(p.Color)?+(x>cx-2.6*unit&&x<cx-1.15*unit):/roots/.test(p.Color)?Math.max(0,1-y/160):/ends|ombr|balay/.test(p.Color)?Math.min(1,Math.max(0,(y/(man?180:550)-.48)*2)):Math.pow(Math.abs(Math.sin(x/29+y/71)),8)
 color=hc;v=.24+b/185;glow=Math.max(0,b-120)*.45
 for(let k=0;k<3;k++)d[j+k]=(hc[k]*(1-mix)+(tc?.[k]||0)*mix)*v+glow
 continue
 }else if(g>r*1.13&&g>b*1.1){
 color=trim&&g>155?trim:main;v=.15+g/138;glow=Math.max(0,g-125)*.9
 if(/stripe|gingham|plaid|Festive/i.test(p.Theme)&&((x+Math.floor(y*.1))%34<3||(!/stripe/i.test(p.Theme)&&y%44<3)))color=second
 }else if(y>ey+unit*4&&r>65&&Math.max(r,g,b)-Math.min(r,g,b)<35){color=second;v=r/246}
 else if(r>g*1.16&&r>b*1.2&&r>38){
 if(lip&&Math.abs(x-cx)<unit&&Math.abs(y-ey-unit*2.03)<unit*.48&&g<r*.53){color=lip;v=r/186}
 else{for(let k=0;k<3;k++)d[j+k]=d[j+k]*skin[k]/[231,152,101][k]+Math.max(0,r-224)*.32;continue}
 }else continue
 for(let k=0;k<3;k++)d[j+k]=color[k]*v+glow
 }
 if(beard){
 let moustache=/mustache|Van Dyke|Balbo|Goatee|Anchor|beard|stubble|Garibaldi|Ducktail/i.test(beard),chin=!/mustache$/i.test(beard),jaw=!/Goatee|Van Dyke|Circle|Soul|Anchor|Balbo/i.test(beard)
 for(let i=0;i<d.length;i+=4){
 let x=Math.abs(((i/4%side)/ratio-cx)/unit),y=(Math.floor(i/(4*side))/ratio-ey)/unit
 if(y<.55||y>3.67||x>2.2||!d[i+3]||d[i]<=d[i+2])continue
 let edge=3.53-.33*x*x,inside=(jaw&&chin&&y<edge&&y>2.88-.43*x*x)||(chin&&x<.72&&y>2.41&&y<edge)||(moustache&&x<.99&&y>1.48+.16*x&&y<1.78+.18*x)
 if(!inside)continue
 let amount=(beard==='Light stubble'?.24:/stubble/.test(beard)?.46:.83)*(.66+.34*Math.sin(i*37))
 for(let k=0;k<3;k++)d[i+k]=d[i+k]*(1-amount)+hc[k]*amount*.64
 }
 }
 ctx.putImageData(data,0,0)
 ctx.scale(ratio,ratio);ctx.translate(cx,ey);ctx.scale(unit,unit)
 function oval(x,y,w,h,c,stroke=0){ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);if(stroke){ctx.lineWidth=stroke;ctx.strokeStyle=c;ctx.stroke()}else{ctx.fillStyle=c;ctx.fill()}}
 let bi=brows.indexOf(p.Brows)
 for(let side of [-1,1]){
 ctx.save();ctx.scale(side,1)
 if(p.Eyeliner||p.Lashes){
 ctx.beginPath();ctx.moveTo(.51,.01);ctx.quadraticCurveTo(.98,-.34,1.57,-.14);ctx.lineTo(1.79,-.29);ctx.strokeStyle='#211214';ctx.lineWidth=p.Lashes?.075:.045;ctx.stroke()
 }
 if(p.Blush){let grd=ctx.createRadialGradient(1.33,.94,0,1.33,.94,.8);grd.addColorStop(0,palette[p.Blush]+'99');grd.addColorStop(1,'transparent');oval(1.33,.94,.8,.72,grd)}
 if(p['Face extras']?.length)for(let i=0;i<10*p['Face extras'].length;i++)oval(.4+i*37%15/10,.57+(i*7%11)/22,.032,.03,'#50211090')
 if(bi>=0){
 ctx.beginPath();let peak=[.9,.46,.68,.85,.92,.7,.61,.49,.46,.98,.75,.86][bi]
 ctx.moveTo(.35,-.39);ctx.quadraticCurveTo(1.43,-peak*1.42,1.82,-.42)
 ctx.lineWidth=[.07,.26,.15,.1,.23,.08,.24,.17,.08,.27,.22,.05][bi]
 ctx.strokeStyle=['#171416','#311910','#806757','#743221','#743d23','#393233','#ce8e46','#101012','#eee0b7','#361c17','#66564b','#090608'][bi];ctx.lineCap=bi%2?'round':'butt';ctx.stroke()
 }
 if(p.Eyeshadow?.length)oval(1,-.18,.53,.18,palette[p.Eyeshadow[0]]+'77')
 if(p.Eyeshadow?.[1])oval(1.33,-.21,.29,.14,palette[p.Eyeshadow[1]]+'88')
 if(p.Eyewear){oval(1,0,.88,.6,/specs|Wire|Rimless/.test(p.Eyewear)?'#ffffff25':'#221927bd');oval(1,0,.88,.6,'#c49353',.055);ctx.fillStyle='#bc965c';ctx.fillRect(0,-.1,.15,.06)}
 for(let a of p.Jewelry||[])if(/hoops|studs|drops|earrings/.test(a))oval(2.18,1.18,.19,/hoop/.test(a)?.37:.19,/Silver/.test(a)?'#eee':'#ffe099',/hoop/.test(a)?.075:0)
 ctx.restore()
 }
 for(let a of p.Placement||[]){let sign=a.startsWith('left')?1:-1,[x,y]=/nostril/.test(a)?[.39,1.25]:/septum/.test(a)?[0,1.45]:/eyebrow/.test(a)?[1.4,-.59]:/lip/.test(a)?[0,2.42]:/helix/.test(a)?[2.4,.05]:[2.23,.89]
 if(!a.includes('navel'))oval(sign*x,y,.097,.12,a.includes('gold')?'#ffda63':a.includes('black')?'#181717':'#fafafa',/hoop|ring|horseshoe/.test(a)?.038:0)}
 if(p.Jewelry?.some(a=>/pendant|necklace|chain|choker/.test(a))){ctx.beginPath();ctx.moveTo(-1.65,4);ctx.quadraticCurveTo(0,8,1.65,4);ctx.strokeStyle='#ffda88';ctx.lineWidth=.06;ctx.stroke();if(p.Jewelry.some(x=>x.includes('pendant')))oval(0,6.15,.21,.29,'#f7cb67')}
 if(p['Hair pieces']?.length){
 for(let [i,a] of p['Hair pieces'].entries()){
 let x=-2.13+i*.27,y=-.65-i*.4
 ctx.save();ctx.translate(x,y);ctx.rotate(-.45)
 oval(0,0,.15,.15,'#e2ac5b')
 if(/Rose|Orchid/.test(a))for(let k=0;k<6;k++){ctx.rotate(Math.PI/3);oval(0,.23,.15,.23,a==='Rose'?'#e73c5e':'#d3a1ff')}
 else if(/pin|Tiara/.test(a))for(let k=0;k<4;k++)oval(.16*k,0,.09,.09,'#ffede0')
 else oval(0,0,.44,.09,'#ffca7a')
 ctx.restore()
 }
 }
 return c
}
function sceneIndex(b){
 let i=Object.values(scenes).findIndex(l=>l.includes(b))
 if(i>=3)return i+1
 let j=[/diner|arcade/i,/hotel|house|chapel|penthouse/i,/club|jazz|rink/i,/library|shop/i,/lake|woods|waterfall/i,/moon|observatory/i].findIndex(r=>r.test(b))
 return j>=0?10+j:i===2&&/garden|orchard|rose/i.test(b)?3:Math.max(0,i)
}
function render(s,final=false){
 let w=s.couple?1200:800,h=1000,c=canvas(w,h),ctx=c.getContext('2d'),sc=s.scene,n=sceneIndex(sc.Backdrop),a=art.scenes.width/4
 if(!final){
  const density=Math.min(1.5,Math.max(1,(window.devicePixelRatio||1)*.6))
  c.width=Math.round(w*density);c.height=Math.round(h*density)
  ctx.scale(density,density)
  ctx.imageSmoothingQuality='high'
 }
 ctx.filter=final?'saturate(1.14)':'blur(3px)'
 if(!final&&sc.Backdrop==='Sunset salon')ctx.drawImage(art.sunset,-8,-8,w+16,h+16)
 else ctx.drawImage(art.scenes,n%4*a+2,Math.floor(n/4)*a+2,a-4,a-4,-9,-9,w+18,h+18)
 ctx.filter=final?'contrast(1.06)':'saturate(.91)'
 s.people.slice(0,s.couple?2:1).forEach((p,i)=>{
 let z=(sc.Framing==='Close-up'?1280:sc.Framing==='Full body'?1000:1040)*(s.couple?.86:1),base=type(p.Cut,p.Model==='Man')<0
 let dx=base&&!final?(p.Model==='Man'?-.04:.028):0
 ctx.drawImage(portrait(p,final),w*(s.couple?(i?.73:.27):.5)-z*(.5-dx),Math.min(126,Math.max(50,1000-z)),z,z)
 })
 ctx.filter='none'
 ctx.fillStyle=['#00000000','#ffb14b32','#a208a94a','#f15b164d','#4458cb54','#25345474','#ffc0ed48','#fffcf12c','#ff705440','#3155be49'][menus.Scene.Lighting.indexOf(sc.Lighting)];ctx.fillRect(0,0,w,h)
 let t=menus.Scene.Weather.indexOf(sc.Weather)
 if(t){ctx.fillStyle=['','#7097bb42','#aadeff30','#ff7eac20','#30210838','#eb77252a','#b7dce575','#ffdc8519','#ffac7420','#ad53ff17','#eee6e789','#ffe98538'][t];ctx.fillRect(0,0,w,h)
 for(let i=0;i<95;i++){let x=(i*379+i*i*21)%w,y=(i*157+i*i*41)%h;ctx.save();ctx.translate(x,y);ctx.rotate(t===1?.24:i);ctx.globalAlpha=.7;ctx.fillStyle=['','white','white','pink','#fffa72','#eb7819','transparent','white','#ffb655',['#ff5376','#8ef','#fd4'][i%3],'transparent','#fff4b721'][t];ctx.font='28px serif';if(t===7||t===8)ctx.fillText(t===7?'✦':'🦋',0,0);else if(t===1||t===9||t===11)ctx.fillRect(0,0,t===1?2:8,t===11?500:20);else{ctx.beginPath();ctx.ellipse(0,0,t===3||t===5?12:4,5,0,0,7);ctx.fill()}ctx.restore()}}
 return c
}
