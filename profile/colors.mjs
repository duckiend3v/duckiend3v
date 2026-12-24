import {readFileSync} from 'node:fs'

export const {colors, defaultColor} = JSON.parse(readFileSync(new URL('config.json',import.meta.url)))
export const names = Object.keys(colors)
if (!names.includes(defaultColor)) throw Error('defaultColor must be a key in colors')
for (const [name,hue] of Object.entries(colors)) {
  if (!/^[a-z][a-z0-9-]{0,11}$/.test(name) || !Number.isFinite(hue) || hue<0 || hue>=360)
    throw Error('Use lowercase color names and hue angles from 0 to 359')
}



// Rotate the original blue ramp in HSL, retaining its lightness and saturation.
export function tint(hex, name) {
  const turn = colors[name] - 212
  if (!turn) return hex
  const [r,g,b] = hex.slice(1).match(/../g).map(x=>parseInt(x,16))
  const hi=Math.max(r,g,b), lo=Math.min(r,g,b), span=hi-lo
  if (!span) return hex
  const h = (hi===r ? (g-b)/span : hi===g ? 2+(b-r)/span : 4+(r-g)/span) + turn/60
  return '#'+[0,4,2].map(offset=>{
    const k=(h+offset+12)%6
    const channel=hi-span*Math.max(0,Math.min(1,k-1,5-k))
    return Math.round(channel).toString(16).padStart(2,'0')
  }).join('')
}

// Hold each palette for 10.5 s, then blend into the next during the rebuild.
export const cycleSeconds = 12 * names.length
const start = names.indexOf(defaultColor)
const order = names.slice(start).concat(names.slice(0,start))
const percent = seconds => Number((100*seconds/cycleSeconds).toFixed(5))+'%'

export function animateColors(svg) {
  const paints = new Set()
  const base = svg.replace(/(fill|stroke)="(#[\da-f]{6})"/gi, (_,attr,hex)=>{
    const color = tint(hex,defaultColor)
    paints.add(attr+':'+hex)
    return `${attr}="${color}"`
  })
  const css = Array.from(paints, (key,i)=>{
    const [attr,hex] = key.split(':')
    const frames = order.map((name,j)=>
      `${percent(j*12)},${percent(j*12+10.5)}{${attr}:${tint(hex,name)}}`
    ).join('')
    const initial=tint(hex,defaultColor)
    return `[${attr}="${initial}"]{animation:palette${i} ${cycleSeconds}s ease-in-out infinite}
@keyframes palette${i}{${frames}100%{${attr}:${initial}}}`
  }).join('\n')
  const media='@media (prefers-reduced-motion:no-preference){'
  return base.replace(media,media+'\n'+css)
}
