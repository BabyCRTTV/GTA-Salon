const anchor='GTA poster / loading-screen key art. Flat saturated shapes, smooth painted skin, soft cel shading, clean graphic edges, realistic adult anatomy. Never caricature, cartoon, anime or storybook.'
const shade=(p,k)=>p[k+'Hex']||palette[p[k]]
function ticket(s){
 let parts=[anchor,'Original fictional adults only. Tall, long-limbed, never stubby, 7.5 heads tall, normal neck length. Each person has precisely two arms, two hands and two legs. Respect natural joints and correct hands. Respect the crop. No typography, border or logo.',
 'Shared scene '+JSON.stringify(s.scene)+(s.scene.Pose==='Hand on hip'?' Right hand on right hip, left arm hanging naturally at side.':'')+'. '+(s.couple?'Two distinct people. A on viewer left, B on viewer right. Never swap, mirror, merge or blend any features or selections.':'Exactly one person.')+' Only the specified animals, one of each.']
 s.people.slice(0,s.couple?2:1).forEach((p,i)=>{
 let {Theme,Extras,Main,Second,Accent,Color,Design,Brows,Ink,Placement,Beard,...rest}=p
 for(let k in rest)if(k.endsWith('Hex'))delete rest[k]
 if(rest.Cut?.startsWith('Wavy bob'))rest.Cut='Wavy bob, deep side part, no bangs. Aim at earlobe level, maximum jawline, entire neck bare.'
 if(rest.Cut==='Grown-out side part')rest.Cut+=' with same neat sweep and longer top'
 if(!rest.Jewelry?.length)parts.push((i?'B':'A')+' has a plain unadorned neckline, no jewelry.'+(!Placement?.length?' Bare ears and plain unpierced skin.':''))
 let man=p.Model==='Man',garment=Theme?outfits[Theme][+man]:'simple fitted tee and jeans'
 if(shade(p,'Main'))garment=garment.replace('emerald ','')
 if(Extras==='No extras')garment=garment.replace(/ (with|and) (cape|hat|scarf|basket|apron|fedora)$/,'')
 parts.push((i?'B':'A')+' ONLY '+JSON.stringify(rest),
 man?'Strong smooth jaw, no cleft or excessive weathering. Facial hair '+(Beard||'Clean-shaven'):'',
 'Hair dye '+(p.ColorHex||Color||'natural dark brown'),
 'Clothes '+(Extras==='No extras'?'':(Theme||''))+' '+garment+'. '+(Extras==='No extras'?'Forbid built-in hats, scarves, capes, aprons, baskets and held props. Keep explicitly selected accessories.':'Include theme extras.'),
 ...['Main','Second','Accent'].map((k,j)=>shade(p,k)?['Primary garment','Other major piece','Trim and small details only'][j]+' MUST be '+shade(p,k):''),
 'Nails base design '+(Design?.[0]||'natural')+', ring finger accent '+(Design?.[1]||'same')+', base shade '+(p.DesignHex||'as designed'),
 'Brows take priority over any full-face look. Render exactly '+(Brows||'natural')+'.',
 'Only tattoos '+(Ink?.map(x=>ink[x]).join(' / ')||'none')+'. Script exactly as spelled, omit spelling guides.',
 'Only piercings '+(Placement?.join(', ')||'none')+'. No invented ink or metal.')
 })
 return [...parts,'Every vest, open hoodie, jacket and open layer requires a proper shirt underneath. Never bare chest or torso. ',s.people.slice(0,s.couple?2:1).some(p=>p.Jewelry?.some(a=>a.includes('pendant')))?'Selected pendants hang from visible chains.':'',s.people.slice(0,s.couple?2:1).some(p=>p.Jewelry?.some(a=>/earring|hoop|drop|stud/i.test(a)))?'Selected earring jewelry on both lobes.':'',s.scene.Pose==='Crossed arms'?'Cross arms, layer forearms cleanly one over the other. Each hand grips opposite arm with exactly five distinct separate fingers. No extra or fused fingers, no hands merged into sleeves.':'',
 anchor,'Final checklist • correct A/B assignment and gender-specific clothes • 7.5 heads, natural neck, every limb and hand anatomically correct • shirt underneath • only selected tattoos and piercings, exact spelling, placement and form, never mirrored or merged, hoops remain hoops and studs remain studs • brow thickness, arch, edge and color override makeup • selected clothing colors override theme colors, preserve patterns • obey extras, crop, pose, lighting and weather.'].filter(Boolean).join('\n')
}
