import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'


process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const page = () => {
  const readme=readFileSync('../README.md','utf8')
  function section(theme) {
    const html=readme.replace(/<source [^>]+>/g,'').replaceAll('-light.svg','-'+theme+'.svg')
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
    p:has(picture) a{width:49%}p:has(picture):has(a:nth-child(4)) a{width:23%}
    picture{display:contents}a img{width:100%}
  </style>
  <nav><a href="#light">Light</a><a href="#dark">Dark</a></nav><main>`+
    ['light','dark'].map(section).join('')+'</main>'
}
createServer((req,res)=>{
  const {pathname:path}=new URL(req.url,'http://127.0.0.1')
  if(path==='/') return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(page())
  if(/^\/profile\/cards\/(?:[a-z0-9-]+\/)?[a-z0-9-]+\.svg$/.test(path)){
    try {
      const svg=readFileSync('..'+path,'utf8')
      return res.writeHead(200,{'Content-Type':'image/svg+xml'}).end(svg)
    } catch {}
  }
  res.writeHead(404).end()
}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173/'))
