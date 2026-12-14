const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const root = path.join(__dirname, '..')
const types = {'.js':'text/javascript','.css':'text/css','.html':'text/html'}
const server = http.createServer((req,res) => {
  const file = req.url === '/' ? 'index.html' : req.url.slice(1)
  if (!/^(index\.html|(?:src|vendor\/mind-elixir)\/[\w.-]+\.(?:js|css))$/.test(file)) return res.writeHead(404).end()
  fs.readFile(path.join(root,file), (err, data) => {
    if (err) return res.writeHead(404).end()
    res.writeHead(200, {'Content-Type': types[path.extname(file)]+'; charset=utf-8','Cache-Control':'no-store'})
    res.end(data)
  })
})
server.listen(Number(process.env.PORT || 4318),'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port))
