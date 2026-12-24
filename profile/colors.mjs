import {readFileSync} from 'node:fs'

export const {colors, defaultColor} = JSON.parse(readFileSync(new URL('config.json',import.meta.url)))
export const names = Object.keys(colors)
if (!names.includes(defaultColor)) throw Error('defaultColor must be a key in colors')
for (const [name,hue] of Object.entries(colors)) {
  if (!/^[a-z][a-z0-9-]{0,11}$/.test(name) || !Number.isFinite(hue) || hue<0 || hue>=360)
    throw Error('Use lowercase color names and hue angles from 0 to 359')
}
export const pagePath = name => name===defaultColor ? 'README.md' : `profile/cards/${name}.md`
export const cardDir = name => name===defaultColor ? '' : name+'/'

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
