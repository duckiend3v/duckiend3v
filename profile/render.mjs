import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import * as logos from 'simple-icons'
import subset from 'subset-font'
import {metrics, shares, streaks} from './metrics.mjs'
import {names, defaultColor, cardDir, pagePath, tint} from './colors.mjs'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const cfg = JSON.parse(readFileSync('config.json'))
const data = metrics(cfg.username)
const font = readFileSync('../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2')
const [left,top,width] = cfg.crop
const pixels = await sharp(cfg.photo).extract({left,top,width,height:width})
  .resize(40,40).greyscale().raw().toBuffer()
for (const name of names) mkdirSync('cards/'+cardDir(name),{recursive:true})

const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const list = (n,f) => Array.from({length:n},(_,i)=>f(i)).join('')
const wrap = (s,n) => s.split(' ').reduce((a,w)=>{
  if (a.at(-1).length+w.length>=n) a.push(w)
  else a[a.length-1] = (a.at(-1)+' '+w).trim()
  return a
},[''])
const glyphs = {
  D:[30,17,17,17,17,17,30], U:[17,17,17,17,17,17,14], C:[15,16,16,16,16,16,15],
  K:[17,18,20,24,20,18,17], I:[31,4,4,4,4,4,31], E:[31,16,16,30,16,16,31],
  N:[17,25,25,21,19,19,17], ' ':[0,0,0,0,0,0,0]
}
const paths = {
  Email:'M2 4H22V20H2Z M2 5L12 13L22 5',
  Repositories:'M5 2H20V22H5Q2 22 2 19V5Q2 2 5 2 M2 19Q2 16 5 16H20 M8 2V10L11 8L14 10V2',
  CSS3:'M3 2H21L19 20L12 22L5 20Z M7 7H17L16 16L12 17L8 16 M10 11H16',
  Instagram:'M7 2H17Q22 2 22 7V17Q22 22 17 22H7Q2 22 2 17V7Q2 2 7 2 M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12 M17 6H19',
  Arrow:'M5 19L19 5M6 5H19V18'
}
const icons = new Map(Object.values(logos).filter(i=>i.slug).map(i=>[i.slug,i.path]))
const cards = []
for (const [theme,palette] of Object.entries(cfg.themes)) {
  const [bg,border,ink,muted,empty,low,mid,blue,full] = palette
  const dark = theme==='dark'
  const accent = dark ? '#79B9FF' : blue
  const shades = [empty,low,mid,blue,full]
  let chars = ''
  const rect = (x,y,w,h,c,r=3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
  const sq = (x,y,s,c,r) => rect(x,y,s,s,c,r)
  const txt = (x,y,s,size=22,c=ink,anchor='start') => {
    chars += s
    return `<text x="${x}" y="${y}" font-size="${size}" fill="${c}" text-anchor="${anchor}">${esc(s)}</text>`
  }
  const icon = (name,x,y,s,c=ink) => {
    const d = icons.get(name.toLowerCase().replace('.', 'dot').replace(/[^a-z0-9]/g,''))
    const line = paths[name] ?? 'M8 5L1 12L8 19M16 5L23 12L16 19M14 2L10 22'
    return `<path transform="translate(${x} ${y}) scale(${s/24})" ${d ? `fill="${c}" d="${d}"` : `fill="none" stroke="${c}" stroke-width="1.8" stroke-linejoin="round" d="${line}"`}/>`
  }
  const anim = (ms,body,kind='pop') => `<g class="${kind}" style="animation-delay:${Math.round(ms)}ms">${body}</g>`
  const title = (label,w=1280,sample=false) =>
    list(4,i=>anim(i*70,sq(36+i%2*15,32+Math.floor(i/2)*15,12,[mid,blue,blue,full][i],2))) +
    txt(80,56,label,28) + (sample && data.sample ? txt(w-36,54,'Sample data',18,muted,'end'):'')
  async function save(id,w,h,alt,body,href='') {
    const face = await subset(font,[...new Set(chars)].join(''),{targetFormat:'woff2'})
    chars = ''
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<title>${esc(alt)}</title>
<style>
@font-face{font-family:JB;src:url(data:font/woff2;base64,${face.toString('base64')}) format('woff2')}
text{font-family:JB,monospace;font-variant-ligatures:none}
@media (prefers-reduced-motion:no-preference){
g[class]{transform-box:fill-box;transform-origin:center;animation:pop 12s ease-in-out infinite backwards}
g.flip{animation-name:flip}g.drop{animation-name:drop}g.glow{animation-name:glow}
@keyframes pop{0%,99%,100%{opacity:0;transform:scale(.25)}2%{opacity:1;transform:scale(1.08)}3%,96%{opacity:1;transform:scale(1)}}
@keyframes flip{0%,99%,100%{opacity:0;transform:scaleX(0)}4%,96%{opacity:1;transform:scaleX(1)}}
@keyframes drop{0%,99%,100%{opacity:0;transform:translateY(-24px)}3%,96%{opacity:1;transform:translateY(0)}}
@keyframes glow{0%,99%,100%{opacity:0}2%,96%{opacity:1;filter:brightness(1)}12%{filter:brightness(${dark?1.5:3}) drop-shadow(0 0 5px ${accent})}16%{filter:brightness(1)}}
}
</style>
${rect(0,0,w,h,border,24)}${rect(2,2,w-4,h-4,bg,22)}
${body}
</svg>\n`
    for (const name of names) {
      const cache = new Map()
      const themed = svg.replace(/#[0-9a-f]{6}\b/gi, hex=>{
        if (!cache.has(hex)) cache.set(hex,tint(hex,name))
        return cache.get(hex)
      })
      writeFileSync(`cards/${cardDir(name)}${id}-${theme}.svg`,themed)
    }
    if (!dark) cards.push({id,w,alt,href})
  }

  const ramp = dark ? [ink,'#C0DBFB','#93C4F8',accent,full,'#3475C1',blue] : [ink,full,blue,'#5483B4',mid,'#96B5D6',low]
  const portrait = list(1600,i=>{
    const x=i%40,y=Math.floor(i/40),v=pixels[i]
    const blank = v>=26 && v<=65 && (y<18 || x<6 || x>33 || (y>30 && (x<16 || x>23)))
    const level = Math.min(6,Math.floor(v/25))
    return anim((x+y)*13,sq(38+x*8.6,38+y*8.6,7.5,blank?empty:ramp[dark?6-level:level],1.6))
  })
  const name = list(47*11,i=>{
    const x=i%47,y=Math.floor(i/47)
    const on = x%6<5 && (glyphs[cfg.name[Math.floor(x/6)]]?.[y-2] & (16 >> (x%6)))
    const cell = color=>sq(425+x*17,42+y*17,15,color,3)
    const noise = Math.abs(Math.sin(i*23.78)*43758)%1
    return cell(noise>.95?mid:noise>.72?low:empty) + (on?anim(280+x*25,cell(ink),'glow'):'')
  })
  await save('header',1280,420,`${cfg.name} | ${cfg.role} | ${cfg.focus} | ${cfg.location}`,
    portrait+name+txt(425,273,cfg.role,32)+
    wrap(cfg.focus,59).map((s,i)=>txt(425,310+i*29,s,22,muted)).join('')+
    list(3,i=>sq(426+i*16,375,12,shades[i+2],2))+txt(490,388,cfg.location,20,accent))

  const log = cfg.about.map(([msg,date],i)=>{
    const y=126+i*62
    const hash=createHash('sha1').update(msg).digest('hex').slice(0,7)
    return (i?anim(i*250-90,rect(48,y-69,4,62,mid)):txt(76,97,'(HEAD -> main)',17,accent))+
      anim(i*250,sq(40,y-17,20,i?mid:full,4)+txt(76,y,hash,20,accent)+txt(180,y,msg,19)+txt(1244,y,date,17,muted,'end'))
  }).join('')
  await save('about',1280,350,'git log --graph | '+cfg.about.map(a=>a.join(' / ')).join(' | '),title('git log --graph')+log)

  await save('stack',1280,408,'Stack | '+cfg.stack.join(', '),title('Tech stack')+
    cfg.stack.map((label,i)=>{
      const x=36+153*(i%8),y=86+152*Math.floor(i/8)
      return anim(i*84,sq(x,y,136,empty,14)+icon(label,x+42,y+23,52,dark?accent:full)+txt(x+68,y+111,label,19,ink,'middle'),'flip')
    }).join(''))

  const sample = data.sample ? 'Sample data | ' : ''
  const values = {Commits:data.commits,PRs:data.prs,Issues:data.issues,Stars:data.stars,Repos:data.repos}
  const max = Math.log1p(Math.max(1,...Object.values(values)))
  await save('stats',630,390,sample+Object.entries(values).map(a=>a.join(' ')).join(', '),
    title('GitHub stats',630,true)+Object.entries(values).map(([label,n],i)=>{
      const x=91+i*112
      const count=Math.ceil(9*Math.log1p(n)/max)
      return list(9,j=>list(4,k=>{
        const block=c=>sq(x-44+k*23,300-j*23,20,c,4)
        return block(empty)+(j<count?anim(i*100+j*92+k*26,block(shades[2+Math.floor(j/3)]),'drop'):'')
      }))+anim(i*100+count*92,txt(x,308-count*23,n,String(n).length>5?19:26,ink,'middle'))+
        txt(x,359,label,21,muted,'middle')
    }).join(''))

  const rows=shares(data.languages)
  const colors=dark?['#8CCBFF','#408CE3','#245797','#54B9BC','#967EDA','#586B84']:
    ['#153E75','#346BA5','#729BC5','#28898D','#8064B1','#A1B4CA']
  const cells=rows.flatMap((row,i)=>Array(row.pct).fill(colors[i]))
  await save('languages',630,390,sample+'Languages | '+(rows.map(r=>r.name+' '+r.pct+'%').join(', ')||'No language data'),
    title('Languages',630,true)+list(100,i=>anim(i*14,sq(36+i%10*27,91+Math.floor(i/10)*27,23,cells[i]??empty,4)))+
    (rows.length?rows.map(({name,pct},i)=>{
      const y=120+44*i
      return sq(337,y-16,16,colors[i])+txt(368,y,name,Math.min(21,255/name.length))+
        txt(594,y,pct+'%',21,muted,'end')
    }).join(''):txt(330,224,'No language data')))

  const {days,total}=data
  const {current,longest}=streaks(days)
  const offset=new Date(days[0].date).getUTCDay()
  const date=d=>new Date(d.date).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
  const range=a=>a.length?date(a[0])+' - '+date(a.at(-1)):'No active days'
  const graph=days.map((d,i)=>{
    const index=i+offset, x=92+Math.floor(index/7)*16,y=131+index%7*16
    const level=['NONE','FIRST_QUARTILE','SECOND_QUARTILE','THIRD_QUARTILE','FOURTH_QUARTILE'].indexOf(d.contributionLevel)
    const j=longest.indexOf(d)
    const month=d.date.endsWith('-01') && i<days.length-14?txt(x,113,date(d).split(' ')[0],17,muted):''
    return month+anim(i*2,sq(x,y,13,shades[level<0?Math.min(4,d.contributionCount):level],2))+
      (j<0?'':anim(1050+j*Math.min(85,1200/longest.length),sq(x,y,13,ink,2),'glow'))
  }).join('')
  const summary=[['Contributions',total,range(days)],['Current streak',current.length,range(current)],['Longest streak',longest.length,range(longest)]]
  await save('streak',1280,322,sample+summary.map(row=>row.join(' ')).join(' | '),
    title('Contribution calendar',1280,true)+graph+
    ['Mon','Wed','Fri'].map((s,i)=>txt(36,159+i*32,s,17,muted)).join('')+
    txt(92,287,days[0].date+' / '+days.at(-1).date,18,muted)+txt(665,287,'Less',17,muted)+
    shades.map((c,i)=>sq(719+i*19,274,15,c)).join('')+txt(820,287,'More',17,muted)+
    sq(880,274,15,ink)+txt(905,287,'Best',17,muted)+rect(980,82,2,211,border)+
    summary.map(([label,n,dates],i)=>txt(1005,106+i*76,label,19)+txt(1244,106+i*76,n,24,accent,'end')+
      txt(1005,134+i*76,dates,17,muted)).join(''))

  await save('projects',1280,92,'Projects',title('Projects')+list(48,i=>anim(i*24,sq(385+i*18,39,13,shades[Math.floor(i/12)+1]))))
  for (const [i,[name,url,description,lang,tags]] of cfg.projects.entries()) {
    let x=42+lang.length*11+36
    await save('project-'+i,630,278,[name,description,lang,...tags].join(' | '),
      anim(50,icon('Repositories',32,31,31,accent))+txt(78,57,name,29)+icon('Arrow',563,31,32,accent)+
      wrap(description,42).map((s,j)=>anim(220+j*100,txt(34,107+j*31,s,22,muted))).join('')+
      sq(34,224,15,lang==='Python'?accent:'#8191A8')+txt(58,238,lang,18)+
      tags.map((tag,j)=>{
        const w=tag.length*10.3+20
        const pill=anim(600+j*125,rect(x,212,w,37,empty,6)+txt(x+10,237,tag,17,dark?accent:full))
        x+=w+9
        return pill
      }).join(''),url)
  }
  for (const [i,[name,url]] of cfg.links.entries()) {
    await save('link-'+i,294,93,name+' | '+url,anim(50,icon(name,24,27,38,accent),'flip')+
      txt(80,55,name,21)+anim(400,icon('Arrow',247,34,24,muted)),url)
  }
  await save('footer',1280,106,'git push origin main | Everything up-to-date',
    txt(36,61,'git push origin main',22)+list(32,i=>anim(i*45,sq(345+i*18,46,14,shades[2+Math.floor(i/11)])))+
    anim(1550,txt(1244,61,'Everything up-to-date',22,accent,'end')))
}

function picture({id,w,href,alt},prefix) {
  const path=prefix+id
  const img=`<picture><source media="(prefers-color-scheme: dark)" srcset="${path}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="${path}-light.svg"><img src="${path}-light.svg" width="${w===1280?100:w===630?49:23}%" alt="${esc(alt)}"></picture>`
  return href?`<a href="${esc(href)}">${img}</a>`:img
}
for (const name of names) {
  const label=name[0].toUpperCase()+name.slice(1)
  const face=await subset(font,label,{targetFormat:'woff2'})
  for (const active of [false,true]) {
    const swatch=cfg.themes.light.slice(-3).map((hex,i)=>
      `<rect x="${17+i*12}" y="23" width="10" height="10" rx="2" fill="${tint(hex,name)}"/>`).join('')
    const button=`<svg xmlns="http://www.w3.org/2000/svg" width="180" height="56" viewBox="0 0 180 56">
<style>
@font-face{font-family:JB;src:url(data:font/woff2;base64,${face.toString('base64')}) format('woff2')}
.box{fill:${tint(active?'#E0E8F2':'#F0F4F8',name)};stroke:${tint(active?'#346BA5':'#D4DFEB',name)}}
text{font-family:JB,monospace;fill:#10243A}
@media(prefers-color-scheme:dark){
.box{fill:${tint(active?'#142F50':'#080F1C',name)};stroke:${tint(active?'#79B9FF':'#1A2B40',name)}}
text{fill:#E6EDF7}}
</style>
<rect class="box" x="2" y="2" width="176" height="52" rx="12" stroke-width="${active?3:2}"/>
${swatch}<text x="65" y="35" font-size="${Math.min(21,170/label.length)}">${label}</text></svg>\n`
    writeFileSync(`cards/color-${name}${active?'-active':''}.svg`,button)
  }
}

for (const selected of names) {
  const root=selected===defaultColor
  const base=root?'profile/cards/':''
  const buttons=names.map(name=>{
    const url=root?pagePath(name):name===defaultColor?'../../README.md':name+'.md'
    const active=name===selected
    const img=`<img src="${base}color-${name}${active?'-active':''}.svg" width="${Math.min(15,Math.floor(94/names.length))}%" alt="${name}${active?' (selected)':''}">`
    return active?img:`<a href="${url}">${img}</a>`
  })
  const lines=[]
  for(let i=0;i<cards.length;) {
    const count=cards[i].w===1280?1:cards[i].w===630?2:4
    const images=cards.slice(i,i+count).map(card=>picture(card,base+cardDir(selected)))
    lines.push('<p align="center">\n  '+images.join('\n  ')+'\n</p>')
    if(i===0) lines.push('<p align="center">\n  '+buttons.join('\n  ')+'\n</p>')
    i+=count
  }
  writeFileSync('../'+pagePath(selected),lines.join('\n\n')+'\n')
}
console.log(`Generated ${names.length} palettes with ${cards.length*2} cards each`)
