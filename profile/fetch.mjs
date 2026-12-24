import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const token = process.env.GITHUB_TOKEN
if (!token) {
  console.log('No GITHUB_TOKEN. Keeping cached data or using labeled sample data.')
  process.exit(0)
}
const {username} = JSON.parse(await readFile('config.json'))
async function query(fields, cursor = null) {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {Authorization: `Bearer ${token}`, 'Content-Type':'application/json'},
    body: JSON.stringify({
      query: `query($login:String!, $cursor:String) {
        user(login:$login) {
          ${fields}
          repositories(first:50, after:$cursor, ownerAffiliations:OWNER, privacy:PUBLIC, isFork:false) {
            totalCount pageInfo { hasNextPage endCursor }
            nodes { name stargazerCount languages(first:100) {
              totalSize edges { size node { name } }
            } }
          }
        }
      }`, variables: {login:username, cursor}
    })
  })
  if (!response.ok) throw Error(`GitHub HTTP ${response.status}`)
  const {data,errors} = await response.json()
  if (errors || !data?.user) throw Error(JSON.stringify(errors ?? 'Unknown GitHub user'))
  return data.user
}

const stats = {username, stars:0, languages:{}}
let cursor = null
do {
  const user = await query(cursor ? '' : `
    followers { totalCount }
    contributionsCollection {
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar {
        totalContributions weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }`, cursor)
  const repos = user.repositories
  if (!cursor) {
    const c = user.contributionsCollection
    Object.assign(stats, {
      followers:user.followers.totalCount, repos:repos.totalCount,
      commits:c.totalCommitContributions, prs:c.totalPullRequestContributions,
      issues:c.totalIssueContributions, total:c.contributionCalendar.totalContributions,
      days:c.contributionCalendar.weeks.flatMap(w => w.contributionDays)
    })
  }
  for (const repo of repos.nodes) {
    stats.stars += repo.stargazerCount
    let remaining = repo.languages.totalSize
    for (const {size,node} of repo.languages.edges) {
      stats.languages[node.name] = (stats.languages[node.name] ?? 0) + size
      remaining -= size
    }
    if (remaining) stats.languages.Other = (stats.languages.Other ?? 0) + remaining
  }
  cursor = repos.pageInfo.hasNextPage ? repos.pageInfo.endCursor : null
} while (cursor)
await mkdir('data', {recursive:true})
await writeFile('data/github.json', JSON.stringify(stats,null,2))
