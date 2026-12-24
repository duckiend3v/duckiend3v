import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { SaxesParser } from 'saxes'
import { shares, streaks } from './metrics.mjs'
import {names, pagePath, tint, colors} from './colors.mjs'
import {dirname, resolve} from 'node:path'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const files=new Set()
for(const name of names) {
  const rgb=tint('#0077ff',name).slice(1).match(/../g).map(v=>parseInt(v,16))
  const [r,g,b]=rgb
  const actual=(Math.atan2(Math.sqrt(3)*(g-b),2*r-g-b)*180/Math.PI+360)%360
  assert.ok(Math.abs((actual-colors[name]+540)%360-180)<2, name+' hue mismatch')
  const path=resolve('..',pagePath(name))
  const html=readFileSync(path,'utf8')
  const srcs=[...html.matchAll(/(?:srcset|src)="([^"]+\.svg)"/g)]
  assert.equal(srcs.length,48+names.length)
  for(const [,src] of srcs) files.add(resolve(dirname(path),src))
  assert.ok(html.includes(`color-${name}-active.svg`))
  const links=[...html.matchAll(/href="([^"]+\.md)"/g)].map(([,url])=>resolve(dirname(path),url))
  assert.deepEqual(links,names.filter(n=>n!==name).map(n=>resolve('..',pagePath(n))))
}
assert.equal(files.size,names.length*34)
for(const file of files){
  const svg=readFileSync(file,'utf8')
  const parser=new SaxesParser({xmlns:true})
  parser.write(svg).close()
  if (/[/\\]color-[^/\\]+\.svg$/.test(file)) {
    assert.match(svg,/viewBox="0 0 26 26"/)
    assert.equal(svg.includes('stroke-width='),file.endsWith('-active.svg'))
  } else {
    assert.match(svg,/data:font\/woff2;base64,d09GMg/)
    assert.match(svg,/prefers-reduced-motion:no-preference/)
  }
  assert.doesNotMatch(svg,/<script|<image|@import|href=/i)
}
assert.equal(shares({a:1,b:1,c:1}).reduce((a,r)=>a+r.pct,0),100)
const test=streaks([1,1,0,1,0].map(contributionCount=>({contributionCount})))
assert.equal(test.current.length,1)
assert.equal(test.longest.length,2)
console.log(`Validated ${files.size} SVGs, palette links, language rounding and streaks.`)
