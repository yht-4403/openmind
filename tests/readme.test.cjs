const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {parse}=require('../src/outline.js')
const pages=['README.md',...['en','ja','ko','zh-TW'].map(lang=>'docs/'+lang+'/README.md')]

for(const file of pages)test(file+' 的语言导航、链接和插图对应大纲',()=>{
  const md=fs.readFileSync(file,'utf8')
  const targets=[...md.matchAll(/(?:href|src|srcset)="([^"]+)"|\]\(([^)]+)\)/g)].map(m=>m[1]||m[2])
  const local=targets.filter(s=>!/^https?:/.test(s)).map(s=>path.join(path.dirname(file),s.split("#")[0]))
  for(const target of local)assert.ok(fs.statSync(target).isFile(),target)
  for(const page of pages)if(page!==file)assert.ok(local.includes(page),page)
  for(const name of ['open-mubu.html','open-mubu-coffee.html','coffee-preview.webp','openmind-bakery.html','openmind-marketing-15.mp4','openmind-marketing-15.webp'])assert.ok(targets.some(t=>t.endsWith('/'+name)),name)
  const maps=local.filter(s=>s.includes('readme/map-'))
  assert.equal(new Set(maps).size,4)
  const sample=md.match(/```markdown\n([\s\S]*?)\n```/)[1]
  if(file==='README.md')assert.equal(sample,require('../src/writing.js').tutorial)
  const outline=parse(sample)
  const labels=[]
  let badges=0
  function visit(n,depth=0){
    labels.push(n.topic)
    if(depth<3&&n.children.length>1)badges+=n.children.length
    n.children.forEach(child=>visit(child,depth+1))
  }
  visit(outline)
  const compact=s=>s.replace(/\s/g,'')
  for(const map of maps){
    const svg=fs.readFileSync(map,'utf8')
    assert.match(svg,/^<svg /)
    assert.doesNotMatch(svg,/<script|<foreignObject|href=/i)
    assert.equal((svg.match(/<circle /g)||[]).length,badges)
    const visible=compact(svg.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>'))
    for(const label of labels)assert.ok(visible.includes(compact(label)),map+' 缺少 '+label)
  }
})

test('首页封面是小尺寸 WebP，字标和按钮使用黑白灰',()=>{
  const folder='docs/readme/'
  const poster=fs.readFileSync(folder+'coffee-preview.webp')
  assert.equal(poster.toString('ascii',8,12),'WEBP')
  assert(poster.length<64*1024)
  for(const logo of fs.readdirSync(folder).filter(s=>/^(brand-|download-|play)/.test(s))){
    const svg=fs.readFileSync(folder+logo,'utf8')
    assert.doesNotMatch(svg,/<linearGradient|<script|<foreignObject/i)
    for(const [,hex] of svg.matchAll(/#([a-f0-9]{6})/ig)){
      const rgb=hex.match(/../g).map(c=>parseInt(c,16))
      assert(Math.max(...rgb)-Math.min(...rgb)<=6,logo)
    }
  }
})
