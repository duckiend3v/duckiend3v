import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { SaxesParser } from 'saxes'
import { shares, streaks } from './metrics.mjs'
import {names, cycleSeconds, tint, colors} from './colors.mjs'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const files=new Set()
for(const name of names) {
  const rgb=tint('#0077ff',name).slice(1).match(/../g).map(v=>parseInt(v,16))
  const [r,g,b]=rgb
  const actual=(Math.atan2(Math.sqrt(3)*(g-b),2*r-g-b)*180/Math.PI+360)%360
  assert.ok(Math.abs((actual-colors[name]+540)%360-180)<2, name+' hue mismatch')
}
const html=readFileSync('../README.md','utf8')
assert.doesNotMatch(html,/cards\/color-|\.md"/)
for (const [,src] of html.matchAll(/srcset="profile\/(cards\/[^"]+\.svg)"/g)) files.add(src)
assert.equal(files.size,32)
for(const file of files){
  const svg=readFileSync(file,'utf8')
  const parser=new SaxesParser({xmlns:true})
  parser.write(svg).close()
  assert.match(svg,/data:font\/woff2;base64,d09GMg/)
  assert.match(svg,/prefers-reduced-motion:no-preference/)
  assert.ok(svg.includes(`animation:palette0 ${cycleSeconds}s ease-in-out infinite`))
  const frames=svg.match(/@keyframes palette0\{(.+)\}/)[1]
  assert.equal(frames.match(/fill:/g).length,names.length+1)
  assert.doesNotMatch(svg,/<script|<image|@import|href=/i)
}
assert.equal(shares({a:1,b:1,c:1}).reduce((a,r)=>a+r.pct,0),100)
const test=streaks([1,1,0,1,0].map(contributionCount=>({contributionCount})))
assert.equal(test.current.length,1)
assert.equal(test.longest.length,2)
console.log(`Validated ${files.size} SVGs, color cycles, language rounding and streaks.`)
