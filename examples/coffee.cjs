'use strict'
// 独立的虚构教学案例。附件和主题一次写入，已有同名图保留原内容。
const fs=require('node:fs'),path=require('node:path')
const {update}=require('../lib/live.cjs')
module.exports=function coffee(){
  const first=update(null,{mapId:'coffee',baseVersion:0,outline:[
    '# 顾客为什么多付钱',
    '## 同一杯拿铁，两种价格',
    '- 12 元，取餐要等 1 到 8 分钟。',
    '- 16 元，下单就知道几点取餐，排队顺序不变。',
    '## 你会多付 4 元吗？',
    '- 距离发车还有 20 分钟，车站就在柜台旁。',
    '## 顾客买到了什么？',
    '- 多花 4 元能提前知道取餐时间，方便安排下一步。'
  ].join('\n')})
  const image='data:image/webp;base64,'+fs.readFileSync(path.join(__dirname,'coffee.webp')).toString('base64')
  const html='<h2>如果是你，会选哪杯？</h2><p>还有 20 分钟发车，最长等 8 分钟。两杯咖啡按同样的顺序制作。</p>'+
    '<details><summary>看看 12 元的理由</summary><p>就算等满 8 分钟，还剩 12 分钟。时间充裕，我会省下 4 元。</p></details>'+
    '<details><summary>什么时候会选 16 元？</summary><p>我还想去隔壁买早餐。知道几点回来拿咖啡，能帮我安排这段时间。</p></details>'
  return {...first,tree:update(first,{mapId:first.mapId,baseVersion:1,ops:[
    {op:'image',id:'j2',image},{op:'html',id:'j5',html}
  ]}).tree}
}
