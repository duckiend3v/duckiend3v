import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { SaxesParser } from 'saxes'
import { shares, streaks } from './metrics.mjs'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const readme=readFileSync('../README.md','utf8')
const files = [...readme.matchAll(/srcset="profile\/(cards\/[^"]+\.svg)"/g)]
assert.equal(files.length,32)
for(const [,file] of files){
  const svg=readFileSync(file,'utf8')
  const parser=new SaxesParser({xmlns:true})
  parser.write(svg).close()
  assert.match(svg,/data:font\/woff2;base64,d09GMg/)
  assert.match(svg,/prefers-reduced-motion:no-preference/)
  assert.doesNotMatch(svg,/<script|<image|@import|href=/i)
}
assert.equal(shares({a:1,b:1,c:1}).reduce((a,r)=>a+r.pct,0),100)
const test=streaks([1,1,0,1,0].map(contributionCount=>({contributionCount})))
assert.equal(test.current.length,1)
assert.equal(test.longest.length,2)
console.log('Validated all 32 SVGs, language rounding and streaks.')
