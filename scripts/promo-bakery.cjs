'use strict'
// 第 2 章 2.5 节的自拟练习。假设每单一盒，固定费用不变，150 单全部用券。
const assert=require('node:assert/strict')
const path=require('node:path')
const mapId='bakery'
const outline=[
  '# 面包店该继续发券吗？',
  '## 一盒面包，降价 4 元',
  '- 原价卖 100 盒，每盒赚 10 元。',
  '- 用券卖 150 盒，每盒赚 6 元。',
  '## 分两笔账算',
  '- 发券当天少赚 100 元。',
  '## 还要继续发券吗？',
  '- 只算不发券就不会有的复购。'
].join('\n')
const ops=[
  {op:'add',parentId:'j6',topic:'原本赚 1,000 元，发券后赚 900 元。'},
  {op:'add',parentId:'j5',id:'j10',topic:'多了 20 单原价复购'},
  {op:'add',parentId:'j10',topic:'每单赚 10 元，合计多赚 200 元。'},
  {op:'add',parentId:'j10',topic:'多 10 单就回本，从第 11 单开始多赚。'}
]
const html=require('node:fs').readFileSync(path.join(__dirname,'../examples/bakery.html'),'utf8')

// 这张图是活动当天的利润对比。与普通用户的插图走同一条附件路径。
async function chart(browser){
  const page=await browser.newPage({offline:true,viewport:{width:900,height:520},deviceScaleFactor:2})
  try{
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>
      *{box-sizing:border-box}body{margin:0;background:#fcfaf5;font-family:"PingFang SC",sans-serif;color:#25221e;padding:36px 48px}
      header{display:flex;align-items:center;gap:19px;font-weight:650;font-size:42px;letter-spacing:-1px}
      small{margin-left:auto;font-size:22px;color:#786e5f;font-weight:400}
      section{margin-top:25px;font-size:27px;font-weight:500}
      section div{border-radius:9px;margin-top:10px;background:#222b28;padding:0 24px;line-height:70px;font:600 36px/70px "Helvetica Neue","PingFang SC",sans-serif;color:white}
      section+section div{background:#ad5024;width:90%}
      footer{font-size:24px;line-height:36px;margin-top:32px;color:#51483d;border-top:1px solid #d9d1c7;padding-top:21px}
    </style><header><svg width="58" height="58" viewBox="0 0 58 58" fill="none" stroke="#98491e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 48V31C-4 17 16 8 29 8s33 9 17 23v17Z" fill="#f6dfba"/>
      <path d="M19 28q-2-6 1-10m9 8v-9m10 11q2-6-1-10"/></svg>面包店一天赚了多少？<small>模拟案例</small></header>
      <section>不发券　100 盒 × 每盒赚 10 元<div>1,000 元</div></section>
      <section>每盒减 4 元　150 盒 × 每盒赚 6 元<div>900 元</div></section>
      <footer>每单买一盒，原价 20 元，成本 10 元。其他费用不变。</footer>`)
    await page.evaluate(()=>document.fonts.ready)
    const png=await page.screenshot()
    return 'data:image/png;base64,'+png.toString('base64')
  }finally{await page.close()}
}

async function start(browser,client){
  client.update({mapId,baseVersion:0,outline,guide:'branches'})
  client.update({mapId,baseVersion:1,ops:[
    {op:'image',id:'j2',image:await chart(browser)},
    {op:'html',id:'j5',html}
  ]})
}

// 发布用的离线示例沿用演示里的数据、配图和五步聚焦顺序。
async function example(browser){
  const {update}=require('../lib/live.cjs')
  let doc=null
  await start(browser,{update(input){doc=update(doc,input)}})
  return update(doc,{mapId,baseVersion:doc.version,ops:[
    ...ops.map((op,i)=>({...op,id:op.id||'j'+(i+9)})),
    {op:'rename',id:'j7',topic:'算上复购，多赚 100 元'}
  ]})
}

// 实际 MCP 工具返回的聊天卡片。只在本地宿主中完成握手并截取整个 iframe。
async function inline(browser,dir,example){
  const {uri,call,exchange}=require('../tests/mcp-app-fixture.cjs')
  const [,read,show]=exchange([['resources/read',{uri}],call(example||{mapId,outline})])
  const page=await browser.newPage({viewport:{width:730,height:420},deviceScaleFactor:3})
  try{
    const local='http://127.0.0.1:43219/'
    await page.route('**/*',route=>route.request().url()===local?route.fulfill({
      contentType:'text/html',body:'<body style="margin:0"><iframe sandbox="allow-scripts" style="border:0;display:block;width:730px;height:420px"></iframe>'
    }):route.abort())
    await page.goto(local)
    await page.evaluate(({html,result})=>{
      const f=document.querySelector('iframe')
      const send=m=>f.contentWindow.postMessage({jsonrpc:'2.0',...m},'*')
      addEventListener('message',e=>{
        if(e.source!==f.contentWindow)return
        const m=e.data
        if(m.method==='ui/initialize')send({id:m.id,result:{protocolVersion:'2026-01-26',
          hostInfo:{name:'preview',version:'1'},hostCapabilities:{},hostContext:{
            displayMode:'inline',availableDisplayModes:['inline','fullscreen'],containerDimensions:{width:730,height:420}
          }}})
        if(m.method==='ui/notifications/initialized')send({method:'ui/notifications/tool-result',params:result})
      })
      f.srcdoc=html
    },{html:read.result.contents[0].text,result:show.result})
    const app=page.frameLocator('iframe')
    await app.locator('[data-node=j8]').waitFor({timeout:4500})
    if(example){
      await app.locator('#fit').press('Enter')
      await app.locator('#fit').blur()
      await page.mouse.move(12,220)
    }
    await page.waitForTimeout(150)
    await page.screenshot({path:path.join(dir,'inline.png')})
    for(const item of await app.locator('[data-node],#tools,#readStep').all()){
      const b=await item.boundingBox()
      assert(b&&b.y>=0&&b.y+b.height<=420&&b.x>=0&&b.x+b.width<=730,'聊天卡片超出窗口 '+JSON.stringify(b))
    }
  }finally{await page.close()}
}
module.exports={mapId,ops,start,inline,example}
