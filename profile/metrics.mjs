import {readFileSync} from 'node:fs'

export function metrics(username) {
  try {
    const data = JSON.parse(readFileSync('data/github.json'))
    if (data.username === username) return data
  } catch (e) {
    if (e.code !== 'ENOENT') throw e
  }
  const days = Array.from({length:365}, (_,i) => ({
    date:new Date(Date.UTC(2025,0,1+i)).toISOString().slice(0,10),
    contributionCount:Math.max(0,Math.floor(7*Math.sin(i*321)**2+2*Math.cos(i*.27)-1))
  }))
  return {sample:true, days, total:days.reduce((s,d)=>s+d.contributionCount,0),
    commits:648, prs:38, issues:15, stars:76, repos:24,
    languages:{Python:38,PHP:26,TypeScript:17,JavaScript:11,HTML:5,CSS:3}}
}

export function streaks(days) {
  let current = [], longest = []
  for (const [i,d] of days.entries()) {
    if (d.contributionCount) current = [...current,d]
    else if (i !== days.length-1) current = []
    if (current.length > longest.length) longest = current
  }
  return {current,longest}
}

// Largest remainders keep the displayed percentages and cell count in sync.
export function shares(languages) {
  const sorted = Object.entries(languages).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1])
  const sum = rows => rows.reduce((s,[,n])=>s+n,0)
  const total = sum(sorted)
  if (!total) return []
  const top = sorted.filter(([name,n])=>name!=='Other' && n/total>=.005)
    .slice(0,sorted.length>6 ? 5 : 6)
  if (sum(top)<total) top.push(['Other',total-sum(top)])
  const rows = top.map(([name,n])=>({name,exact:n*100/total,pct:Math.floor(n*100/total)}))
  const left = 100-rows.reduce((s,r)=>s+r.pct,0)
  rows.slice().sort((a,b)=>(b.exact-b.pct)-(a.exact-a.pct)).slice(0,left).forEach(r=>r.pct++)
  return rows
}
