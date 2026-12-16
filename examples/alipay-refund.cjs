'use strict'
// 模拟商家。普通订单只用一张无资金流的营销券，按先退自有资金的规则计算。
// 规则来源 https://aipay.alipay.com/docs/subscribe/api-list/other-basic-interfaces/alipay-trade-refund.html
// 仅描述买家、商家和支付宝之间的业务关系，不推测支付宝内部系统。
const mapId='alipay-partial-refund'
const outline=[
  '# 支付宝分次退款',
  '## 先退鼠标',
  '- 只退鼠标，退款 100 元',
  '- 商家确认后，支付宝原路退款',
  '## 再退键盘',
  '- 还可退 170 元和 30 元券',
  '- 同一笔付款，分别开两张退款单',
  '## 退款结果',
  '- 键盘的 200 元分成钱和券退回',
  '- 两次退款明细'
].join('\n')
const node=(id,label,shape)=>shape?{id,label,shape}:{id,label}
const edge=(from,to,label,extra)=>({id:from+'-'+to,from,to,...label?{label}:{},...extra})
const diagrams=[
  {id:'j3',diagram:{
    kind:'flow',title:'首次退货的两种选择',
    nodes:[node('order','商品合计 300 元','terminal'),node('choose','退哪些商品？','decision'),
      node('mouse','部分退款 100 元','terminal'),node('all','退 300 元（含券）')],
    edges:[edge('order','choose'),edge('choose','mouse','只退鼠标'),edge('choose','all','两件一起退')]
  },links:[{from:'mouse',to:'j4'}]},
  {id:'j4',diagram:{
    kind:'swimlane',title:'第一笔退款 · 鼠标',
    lanes:[node('buyer','买家'),node('shop','商家'),node('pay','支付宝')],
    nodes:[['apply','申请退鼠标','buyer'],['approve','同意退款','shop'],['submit','发起退款','shop'],
      ['return','原路退款','pay'],['receive','收到 100 元','buyer']].map(([id,label,lane])=>({id,label,lane})),
    edges:[edge('apply','approve'),edge('approve','submit'),edge('submit','return','100 元'),edge('return','receive')]
  },links:[{from:'receive',to:'j6'}]},
  {id:'j6',diagram:{
    kind:'network',title:'第一笔退款后的余额',
    nodes:[node('order','合计 300 元','terminal'),node('cash','实付 270 元'),node('coupon','用券抵 30 元'),
      node('returned','已退 100 元'),node('left','可退 170 元'),node('unused','券还没退')],
    edges:[['order','cash'],['order','coupon'],['cash','returned'],['cash','left'],['coupon','unused']]
      .map(([a,b])=>edge(a,b,'',{directed:false}))
  },links:[{from:'left',to:'j7'}]},
  {id:'j7',diagram:{
    kind:'architecture',title:'商家退款系统示意',
    nodes:[node('shop','商家售后','terminal'),node('refund','商家退款系统'),
      node('original','原支付订单','database'),node('records','退款记录','database'),node('pay','支付宝','terminal')],
    edges:[edge('shop','refund','确认退货'),edge('refund','original','核对原单'),
      edge('refund','records','登记两张退款单'),edge('refund','pay','鼠标 100 元'),{...edge('refund','pay','键盘 200 元'),id:'second'}]
  },links:[{from:'pay',to:'j9'}]},
  {id:'j9',diagram:{
    kind:'sequence',title:'第二笔退款 · 键盘',
    nodes:[node('buyer','买家'),node('shop','商家'),node('pay','支付宝')],
    edges:[edge('buyer','shop','申请退键盘'),edge('shop','pay','退款 200 元'),
      edge('pay','buyer','原路退回 170 元'),{...edge('pay','buyer','退回 30 元券'),id:'voucher'},
      edge('pay','shop','确认退款结果',{style:'dashed'})]
  },links:[{from:'pay',to:'j10'}]},
  {id:'j10',diagram:{
    kind:'timeline',title:'模拟订单 · 付款与退款',
    nodes:[{id:'purchase',time:'周一',label:'实付 270 元，用券抵 30 元'},
      {id:'mouse',time:'周三',label:'退鼠标，收到 100 元'},
      {id:'keyboard',time:'周五',label:'商家同意退货，键盘 200 元'}],edges:[]
  }}
]
const receipt=[
  {op:'diagram',id:'j10',ops:[{op:'addNode',node:{id:'paid',time:'周五',label:'收到 170 元和 30 元券'}}]},
  {op:'rename',id:'j10',topic:'合计退回 270 元和 30 元券'}
]
function complete(){
  const {update}=require('../lib/live.cjs')
  const start=update(null,{mapId,outline,diagrams,baseVersion:0,numberDepth:1})
  return update(start,{mapId,baseVersion:start.version,ops:receipt})
}
module.exports={mapId,outline,diagrams,receipt,complete}
