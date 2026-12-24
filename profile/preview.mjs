import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {names,defaultColor,pagePath} from './colors.mjs'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const page = selected => {
  const current = names.includes(selected)?selected:defaultColor
  const readme=readFileSync('../'+pagePath(current),'utf8')
  function section(theme) {
    const html=readme.replace(/<source [^>]+>/g,'')
      .replaceAll('-light.svg','-'+theme+'.svg')
      .replace(/src="(?:profile\/cards\/)?([^"]+)"/g,(_,file)=>`src="/profile/cards/${file}?mode=${theme}"`)
      .replace(/href="([^"]+\.md)"/g,(_,file)=>{
        const name=names.find(n=>pagePath(n).endsWith('/'+file) || pagePath(n)===file) ?? defaultColor
        return `href="/?color=${name}#${theme}"`
      })
    return `<section id="${theme}">${html}</section>`
  }
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
  <title>Profile preview</title>
  <style>
    body{margin:0;background:#172333;color:#fff;font:16px monospace}
    nav{padding:20px;text-align:center}nav a{margin:0 20px;color:white}
    main{display:flex;flex-wrap:wrap;justify-content:center;gap:16px}
    section{padding:16px;width:min(896px,100% - 32px);background:white}
    #dark{background:#0d1117}p{margin:0 0 12px}p:last-child{margin:0}
    img{vertical-align:middle}p{display:flex;justify-content:space-between}
    p:has(a) a{width:49%}p:has(a:nth-child(4)) a{width:23%}
    picture{display:contents}a img{width:100%}
    p:nth-child(2){align-items:center;justify-content:center;gap:1%}
    p:nth-child(2)>a,p:nth-child(2)>img{width:min(15%,${94/names.length}%)}
    p:nth-child(2) a img{display:block}
    @media(max-width:620px){p:nth-child(2){flex-wrap:wrap;gap:6px}
      p:nth-child(2)>a,p:nth-child(2)>img{width:30%}}
  </style>
  <nav><a href="#light">Light</a><a href="#dark">Dark</a></nav><main>`+
    ['light','dark'].map(section).join('')+'</main>'
}
createServer((req,res)=>{
  const {pathname:path,searchParams}=new URL(req.url,'http://127.0.0.1')
  if(path==='/') return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(page(searchParams.get('color')))
  if(/^\/profile\/cards\/(?:[a-z0-9-]+\/)?[a-z0-9-]+\.svg$/.test(path)){
    try {
      const mode=searchParams.get('mode')
      let svg=readFileSync('..'+path,'utf8')
      if(mode==='dark'||mode==='light') svg=svg.replace('@media(prefers-color-scheme:dark)',mode==='dark'?'@media all':'@media print')
      return res.writeHead(200,{'Content-Type':'image/svg+xml'}).end(svg)
    } catch {}
  }
  res.writeHead(404).end()
}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173/'))
