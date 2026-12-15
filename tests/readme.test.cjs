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
  for(const name of ['open-mubu.html','open-mubu-coffee.html','open-mubu.mp4','open-mubu.webp'])assert.ok(targets.some(t=>t.endsWith('/'+name)),name)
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
