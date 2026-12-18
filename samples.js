// Miniatures use the stable option order in catalog.js. Each SVG owns its paint IDs.
const salonSample = (() => {
  let serial = 0
  const times = (n,f) => Array.from({length:n},(_,j)=>f(j)).join('')
  const path = (d,fill='none',stroke='none',w=1) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`
  const circle = (x,y,r,c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
  const line = (d,c,w=1) => path(d,'none',c,w)
  const turn = (angle,body,x=24,y=24) => `<g transform="rotate(${angle} ${x} ${y})">${body}</g>`
  const gradient = (id,colors,x=100,y=100) => `<linearGradient id="${id}" x2="${x}%" y2="${y}%">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
  const wine='#49172e', cream='#fff4de', gold='#ffc76b', pink='#ff5788', ink='#1e0f21'
  const glow = (x,y,r,c=cream)=>path(`M${x} ${y-r}q0 ${r} ${r*.78} ${r}q${-r*.78} 0 ${-r*.78} ${r}q0 ${-r} ${-r*.78} ${-r}q${r*.78} 0 ${r*.78} ${-r}Z`,c)
  const polar = (radius,angle) => [24+Math.sin(angle)*radius,24-Math.cos(angle)*radius].join(',')
  // Each motif has a contour followed by optional interior etching.
  const motifs = [
    ['M18 7A18 18 0 1 1 15 40Q43 26 18 7Z'],
    ['M'+Array.from({length:14},(_,i)=>polar(i%2?8:18,Math.PI*i/7)).join('L')+'Z'],
    ['M22 25Q5 36 7 18T23 21Q42 1 41 21T26 25L37 38L31 36L29 41L24 28L16 41L15 36L9 38Z','M20 21Q25 17 28 21L27 26Q24 28 20 26ZM10 22Q13 18 20 24M28 23L36 19'],
    ['M5 32Q11 32 12 23Q12 13 22 16Q17 18 19 25Q21 12 31 13Q25 16 27 24Q31 14 40 17Q29 23 43 32Q24 39 5 32Z','M13 30Q15 27 16 24M21 29Q24 28 24 24M29 31Q31 31 32 27'],
    ['M14 11L19 15L24 6L29 15L34 11Q36 26 24 27Q12 26 14 11ZM24 41Q11 41 9 28Q22 30 24 41Q26 29 39 28Q35 40 24 41Z','M24 26V41M19 15Q25 19 26 25M29 15L25 20'],
    ['M24 11C39-3 41 13 36 18C52 22 39 36 31 33C32 48 15 45 16 33C3 40 2 22 11 20C2 7 19 2 24 11Z','M24 11C35 11 36 27 27 25C20 24 22 16 27 19M11 20Q21 31 22 21M36 18Q37 32 22 29M31 33Q18 40 16 25M16 33L21 29'],
    ['M12 18Q8 4 25 12Q34 6 36 9L37 20C47 25 42 41 28 40C12 44 1 35 7 22Z','M12 18L15 10M37 20L34 10M11 20L24 30L37 20M7 31Q13 26 27 31T41 24M15 20Q17 22 19 21M28 21Q30 22 33 20M20 30Q23 33 22 39'],
    ['M4 31L14 22L9 7Q20 15 22 21L31 5Q33 14 28 23L35 18L45 20L35 22L27 29L16 29L8 41L14 28Z','M14 22L22 27M29 11L23 23'],
    ['M24 5L39 18L24 43L9 18Z','M9 18H39M24 5L18 18L24 43L30 18Z'],
    ['M24 4L32 36L24 31L16 36Z','M24 8V30M15 12A15 15 0 1 0 33 12M5 24H13M35 24H43M24 35V44'],
    ['M27 5L10 27H21L15 43L39 17H26L34 5Z'],
    ['M19 34Q-1 22 8 14Q13 9 19 16Q30 6 32 18Q34 23 19 34ZM29 38Q10 26 18 18Q23 13 29 20Q39 11 42 21Q44 27 29 38Z'],
    ['M23 5L42 39L25 33L7 41Z','M23 5L25 33L20 39L18 36M21 36L23 11'],
    ['M19 7A14 14 0 1 1 17 32Q36 21 19 7ZM27 40A3 3 0 1 1 21 40A3 3 0 1 1 27 40Z'],
    ['M22 19Q7 17 7 30Q14 22 22 19Q13 28 19 34Q21 26 24 20Q32 29 29 41L35 41Q36 30 26 19Q39 21 40 32Q43 20 28 18Q36 14 42 18Q40 9 27 15Q34 9 35 5Q24 5 24 15Q16 5 6 13Q15 12 22 19Z'],
    ['M7 28C4 4 41-1 41 24Q42 41 21 40L10 42Z','M10 36Q30 44 35 29C42 11 13 8 14 25C14 36 31 36 30 24Q29 18 23 20Q19 21 22 26M9 19L14 21M13 12L17 16M21 8L22 14M30 8L28 15M38 15L34 19'],
    ['M3 36L14 16L18 23L25 8L32 22L36 16L45 36Z','M12 30L19 22L25 26L29 17M28 29L32 22M11 23L15 25L17 22M34 23L37 25L39 22'],
    ['M23 23Q3-3 6 16Q5 25 13 26Q2 37 15 40Q22 41 24 30Q31 48 39 36Q44 31 35 26Q43 23 42 14Q39 3 25 23Z','M24 33V18L20 13M24 18L28 13M14 25L24 28L35 25M17 19a2 2 0 1 0-4 0a2 2 0 1 0 4 0M35 19a2 2 0 1 0-4 0a2 2 0 1 0 4 0M18 33a1.5 1.5 0 1 0-3 0a1.5 1.5 0 1 0 3 0M33 33a1.5 1.5 0 1 0-3 0a1.5 1.5 0 1 0 3 0'],
    ['M24 39L3 19Q24-2 45 19Z','M8 23Q24 8 40 23M24 39V10M24 39L11 15M24 39L37 15M20 35L28 35'],
    ['M4 22L12 19L18 19Q24 7 38 6Q28 10 27 22L44 16L36 24L44 31L26 28Q19 38 10 40Q18 30 15 26Z','M17 22Q21 23 26 22M12 22H13'],
    ['M11 7H37Q37 18 27 24Q37 30 37 41H11Q11 30 21 24Q11 18 11 7Z','M9 5H39M9 43H39M15 15H33M15 37L24 31L33 37ZM24 20V28'],
    ['M39 24A15 15 0 1 0 9 24A15 15 0 0 0 39 24Z','M10 22C-17 47 55 18 37 17M11 34L16 33M39 17L44 16M20 14H26'],
    ['M24 43Q3 40 14 15Q14 21 19 22Q25 17 24 4Q34 10 31 24L37 17Q45 40 24 43Z','M24 42Q16 38 22 31L25 26L28 34Q31 40 24 42Z'],
    ['M22 15A5 5 0 1 1 26 15V19H34V22H26V36Q33 35 36 30L32 29L42 24L41 35L38 32Q33 39 24 43Q15 39 10 32L7 35L6 24L16 29L12 30Q15 35 22 36V22H14V19H22Z','M26 10A2 2 0 1 1 22 10A2 2 0 1 1 26 10Z'],
    ['M24 39Q4 39 4 29L9 29L6 19L14 21L13 12L20 17L24 6L29 17L36 12L35 21L42 19L39 29L44 29Q43 39 24 39Z','M24 39Q14 28 20 17M24 39Q34 28 29 17M9 29L24 39L39 29M14 21L19 32M35 21L29 32']
  ]
  const tattoo = i => {
    const m=i%28, style=Math.floor(i/28), c=[ink,'#142663','#a11027',ink][style]
    let mark
    if(m>=25){
      const text=['AMOR','TIDE','LUZ'][m-25]
      mark=turn(-10,`<text x="24" y="29" fill="${c}" font-family="Georgia,serif" font-size="${text.length===3?15:12}" text-anchor="middle" font-style="italic" font-weight="bold">${text}</text>`+line('M8 34Q25 30 39 33',c,1))
    }else{
      const [outline,etch]=motifs[m]
      mark=path(outline,style===3?c:'none',c,style===1?2.3:1.7)
      if(etch)mark+=line(etch,style===3?'#ebb38d':c,1.4)
    }
    if(style===1)mark=line('M43 24a19 19 0 1 1-38 0a19 19 0 1 1 38 0',c,.85)+`<g transform="translate(5 5) scale(.79)" stroke-dasharray=".35 2.25">${mark}</g>`
    if(style===3)mark=`<g transform="translate(4.6 2.5) scale(.81)">${mark}</g>`+circle(24,41,2.7,'#966225')+circle(24,40.5,2,gold)
    return style===0||style===2?`<g transform="translate(2.4 2.4) scale(.9)">${mark}</g>`:mark
  }

  // The nail contour itself is the clip path for every finish.
  const shapes=[
    'M24 3Q37 10 36 33Q36 45 24 45Q12 45 12 33Q11 10 24 3Z',
    'M24 1Q39 31 34 40Q31 45 24 45Q17 45 14 40Q9 31 24 1Z',
    'M11 6H37V34Q37 45 24 45Q11 45 11 34Z',
    'M17 3H31L37 31Q38 45 24 45Q10 45 11 31Z',
    'M24 4Q37 4 37 26T24 45Q11 45 11 26T24 4Z',
    'M17 6H31Q37 6 37 12V34Q37 45 24 45Q11 45 11 34V12Q11 6 17 6Z',
    'M24 11Q37 11 37 24V33Q37 45 24 45Q11 45 11 33V24Q11 11 24 11Z',
    'M12 3L36 16V33Q36 45 24 45Q12 45 12 33Z',
    'M18 2H30Q36 16 36 33Q36 45 24 45Q12 45 12 33Q12 16 18 2Z',
    'M16 17H32Q37 17 37 22V33Q37 45 24 45Q11 45 11 33V22Q11 17 16 17Z'
  ]
  const colors=['#e49a8d','#d81328','#ccdae8','#18131f','#f0c6e5','#eca4a6','#df7a86','#7c96de','#cf6c27','#f58824',cream,pink,'#62163b','#372464','#ffb0c3','#6fbfee',ink,'#fdd6d5','#2e234c','#bf77ce','#355758','#f5dde2','#bd5b73','#242659','#ffd6bf','#8d0b35','#bc2a42',cream,'#7aac88','#435', '#2399a7','#e28ca5',cream,'#ff5280','#227081','#181248','#da8a8e','#871539','#5e95cc','#efac73']
  const art = (i,id)=>{
    // Each miniature is clipped, allowing patterns to run cleanly off the edges.
    const stripe = (c,w,gap,start=0)=>times(12,k=>line('M0 '+(k*gap+start)+'h48',c,w))
    const flecks=(count,c,dy=0)=>times(count,j=>circle(12+((j*31)%25),dy+(j*13%37),.45+(j%3)*.39,c))
    const jewel=(x,y)=>circle(x,y,3.6,'#155065')+circle(x,y,3,'#aec7f0')+path(`M${x} ${y-3}l2 4-4 1Z`,cream)
    switch(i){
      case 2:return path('M0 0H48V48H0Z',`url(#${id}chrome)`)
      case 4:return glow(26,16,5)+glow(20,30,3)+flecks(14,'#ffffff99',6)
      case 5:return path('M8 23Q24 9 40 23V0H8Z',cream)
      case 6:return path('M8 28Q24 47 40 28V48H8Z',cream)
      case 7:return times(3,k=>`<g transform="translate(${k%2?-4:3} ${(k-1)*12})">${times(6,j=>turn(j*60,circle(24,20.5,2.4,cream)))}${circle(24,24,2.5,gold)}</g>`)
      case 8:return times(11,j=>circle(11+(j*11)%27,5+(j*17)%39,4+j%3,'#551408aa')+circle(11+(j*11)%27,5+(j*17)%39,2+j%3,'#2d0c15cc'))
      case 9:case 10:return times(6,j=>`<g transform="translate(0 ${j*7})">${path(j%2?'M6 0Q21 1 30 9L19 6L11 9L5 5Z':'M42 0Q28 8 17 7L27 2L22 1L42 -3Z',ink)}</g>`)
      case 11:return times(18,k=>path(`M${6+((k%3)*14)+(Math.floor(k/3)%2)*7} ${2+Math.floor(k/3)*7}h7v7h-7Z`,ink))
      case 12:return times(13,k=>turn(k*97,path(`M23 ${6+k%4*3}l3 4-3 2-1-4Z`,gold)))
      case 13:return times(5,k=>turn(k*77,glow(24,14,3+(k%2),'#e5e8ff')))+glow(24,24,5)
      case 14:return times(2,k=>`<g transform="translate(${k?-3:3} ${k?9:-6})">${line('M19 26Q20 19 25 16L29 25M25 16L19 17','#296638',1.6)}${circle(19,26,4,'#cc1532')+circle(29,25,4,'#cc1532')+circle(18,25,1,cream)+circle(28,24,1,cream)}</g>`)
      case 15:return times(3,k=>`<g transform="translate(${k%2?8:-7} ${(k-1)*11})">${circle(24,24,5,cream)+circle(30,25,3,cream)+circle(19,25,3,cream)}</g>`)
      case 16:return path('M9 48V18Q23 27 20 31Q26 28 23 9Q35 20 30 33Q34 32 39 20V48Z','#ee3446')+path('M16 47L17 32Q23 38 27 23L31 48Z',gold)
      case 17:return times(4,k=>path(`M${k%2?21:27} ${15+k*8}q-9-7 0-6q9-1 0 6Z`,'#bd0635'))
      case 18:return circle(24,13,4,cream)+circle(26,12,4,'#2e234c')+circle(24,24,5,cream)+circle(24,35,4,cream)+circle(22,35,4,'#2e234c')
      case 19:return path('M24 25C5 3 13 31 20 26Q12 40 24 30Q36 40 28 26C37 28 42 2 24 25Z','#53185a',cream,.9)+line('M24 30V21L21 17M24 21L27 17',ink,1.2)
      case 20:return line('M10 8L37 33L27 40L10 22L35 5L37 14L11 38',gold,1.6)
      case 21:return line('M8 27L18 25L21 18L30 13L37 0M17 46L19 36L30 30L35 19M19 36L12 33','#a08492',2)+line('M10 29L19 26L24 19L38 15M20 38L38 29','#bd8037',.9)
      case 22:return times(36,k=>circle(12+(k*7)%25,5+((k*13)%28),1.7-k/25,k%2?gold:cream))
      case 23:return turn(-31,line('M24 0V48','#8278f7',9)+line('M24 0V48','#b0e2fe',4)+line('M24 0V48',cream,1.5))+glow(24,24,6)
      case 24:return times(3,k=>`<g transform="translate(${k%2?4:-3} ${(k-1)*12})">${path('M25 30L16 28L18 24L24 27L31 24L30 28Z','#295c4b')+circle(24,22,5,'#aa1b42')+line('M20 21q3 7 7 1q-1-4-4-1','#ff97a0',1.5)}</g>`)
      case 25:return times(14,k=>turn(k*360/14,circle(24,14,1.6,cream)))
      case 26:return stripe(ink+'8a',5,12)+turn(90,stripe(ink+'8a',5,12))+stripe(gold,1,12,4)+turn(90,stripe(gold,1,12,4))
      case 27:return path('M9 6Q20 16 26 7T38 14Q40 21 27 17Q22 16 23 23Q22 32 13 29ZM25 30Q24 21 41 27L30 48Q18 38 25 30ZM9 40Q18 29 19 42L12 48Z',ink)
      case 28:return times(6,k=>line(`M4 ${k*8}l5 5 5-5 5 5 5-5 5 5 5-5 5 5`,'#294439',2))
      case 29:return times(4,k=>line(`M8 ${15+k*9}Q33 ${30+k*9} 40 ${-12+k*9}`,[pink,'#94ff77','#4ce3ff',gold][k],3))
      case 30:return times(4,k=>line(`M10 ${15+8*k}Q24 ${21+8*k} 28 ${11+8*k}Q31 ${5+8*k} 36 ${8+8*k}`,cream,2))+flecks(10,cream,5)
      case 31:return times(5,k=>line(`M${10+k*6} 17q3 9 6 0`,cream,1.8))+path('M9 17H39V0H9Z',cream)+times(5,k=>circle(12+k*6,14,1.3,wine))
      case 32:return turn(-37,stripe('#e92846',5,10)+stripe(pink,1,10,4))
      case 33:return path('M0 0H48V48H0Z',`url(#${id}sun)`)+circle(24,24,5,cream)
      case 34:return jewel(24,14)+jewel(20,25)+jewel(28,32)
      case 35:return turn(36,line('M24 0V48','#7336b7',10)+line('M24 0V48','#da63de',3))+flecks(24,cream,4)+glow(19,17,3)+glow(28,30,4)
      case 36:return times(5,k=>circle(24,k*7+10,2.5,'#ac806a')+circle(24,k*7+9,2.3,cream))
      case 37:return path('M24 22Q10 8 14 22Q12 34 22 25L17 34L23 32L24 25L30 35L32 32L27 25Q36 33 34 21Q37 9 24 22Z','#ffc0ca')+circle(24,23,2,gold)
      case 38:return times(6,k=>turn(k*60,line('M24 24V12M20 15L24 18L28 15',cream,1.6)))
      case 39:return times(7,k=>`<g transform="translate(${k%2?-5:5} ${(k-3)*6})">${circle(24,24,3.6,'#983830')+line('M20 24Q22 18 26 21M28 23Q29 28 24 28',ink,2)}</g>`)
      default:return ''
    }
  }
  function nail(shape,design,id,custom){
    const d=shapes[shape]||shapes[0], color=custom||colors[design]||'#f06c85'
    const defs=`<defs><clipPath id="${id}clip">${path(d,cream)}</clipPath>`+
      gradient(id+'gloss',['#24092665','#fff1ff4c','#ffffff05','#41072150'],100,0)+
      (design===33?gradient(id+'sun',['#5a328b','#f6307c','#ff9852','#ffc964'],0,100):'')+
      (design===2?gradient(id+'chrome',['#aaa9b9','#38375a','#f9fafc','#96a4bd','#46506e','#deddf1','#8392b3'],100,0):'')+'</defs>'
    const paint=path(d,color)+`<g clip-path="url(#${id}clip)">${art(design,id)}`+
      (design===3?'':path(d,`url(#${id}gloss)`)+line('M17 13Q14 18 15 29M15 32V33','#ffffffa3',1.65))+'</g>'
    return defs+circle(24,24,23,'#ffffff0b')+turn(12,paint+line(d,'#ffe8d985',.9))+glow(40,13,3.5,gold)
  }
  function brow(i) {
    const c=['#261918','#432520','#967364','#883b30','#7c4431','#44343b','#bc7a2e','#14121a','#ffedcf','#3e221e','#79635c','#160d11'][i]
    const arch=[
      'M7 23L23 14Q27 11 31 14L42 22Q32 17 29 16Q27 14 24 16Z',
      'M6 16L30 15Q35 15 42 22L32 21L6 23Z',
      'M6 18Q29 7 42 22Q31 15 22 18L7 23Z',
      'M6 21L30 12L42 22L30 15L7 24Z',
      'M6 18Q18 17 30 10L43 16Q31 15 29 17Q16 24 7 25Z',
      'M6 22Q24 5 42 22Q23 10 6 25Z',
      'M6 18Q29 9 42 21L31 20L7 25Z',
      'M6 17L31 16L42 21L32 20L6 22Z',
      'M6 18L33 17L42 21L32 19L6 21Z',
      'M6 18L29 9L42 22L29 16L7 25Z',
      'M6 17Q27 5 42 22Q27 17 7 25Z',
      'M6 22L26 12L42 22L26 14L6 24Z'
    ][i]
    // Eyelid provides the visual baseline for comparing arches.
    const eye=path('M10 34Q24 22 38 31Q28 38 10 34Z','#fff2e293')+circle(24,31,4,'#774338')+circle(24,31,2.6,ink)+circle(25,30,1,cream)+line('M10 34Q23 22 38 31L41 29','#572d28',1.6)
    const tufts=([1,4,6].includes(i))?times(7,k=>line(`M${7+k*2} 21l${1+k*.31} ${-6-k*.3}`,c,1.15)):''
    return eye+([2,8,10].includes(i)?line(arch,c+'55',2):'')+path(arch,c)+tufts
  }
  return function salonSample(key,n,i,p={}){
    if(!['Ink','Design','Shape','Brows'].includes(key)||!Number.isInteger(i)||i<0)return ''
    const id='salon-mini-'+serial+++'-'
    let body
    if(key==='Ink'||key==='Brows'){
      if(i>=(key==='Ink'?112:12))return ''
      body='<defs>'+gradient(id+'skin',['#ffe0be','#eaaa84','#bd6757'])+'</defs>'+circle(24,24,23,`url(#${id}skin)`)+
        (key==='Ink'?tattoo(i):brow(i))
    }else{
      const custom=/^#[0-9a-f]{6}$/i.test(p.DesignHex)?p.DesignHex:null
      const shape=key==='Shape'?i:(typeof menus==='object'?menus.Nails.Shape.indexOf(p.Shape):-1)
      body=nail(shape,key==='Design'?i:-1,id,custom)
    }
    return `<svg class="salon-sample" width="48" height="48" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
  }
})()
