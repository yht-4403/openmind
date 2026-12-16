'use strict'
// 模拟记录。入口使用大纲行号，跨图链接只指向本大纲中已有的主题。
const mapId='refund-check'
const outline=[
  '# 少到账的 100 元',
  '## 退款审核',
  '- 商家批了多少钱？',
  '- 谁负责退钱？',
  '## 退款去向',
  '- 128 元怎么拆？',
  '- 钱从哪里退回？',
  '## 到账进度',
  '- 银行怎么回复？',
  '- 两笔钱何时到账？'
].join('\n')
const node=(id,label,shape)=>shape?{id,label,shape}:{id,label}
const edge=(from,to,label,opts)=>({id:from+'-'+to,from,to,...label?{label}:{},...opts})
const diagrams=[
  {id:'j3',diagram:{
    kind:'flow',title:'商家审核结果',
    nodes:[node('apply','申请退款 128 元','terminal'),node('check','验货通过？','decision'),
      node('extra','联系买家'),node('approve','全额退 128 元'),node('issue','原路退款','terminal')],
    edges:[edge('apply','check'),edge('check','extra','否'),edge('check','approve','是'),edge('approve','issue')]
  },links:[{from:'issue',to:'j4'}]},
  {id:'j4',diagram:{
    kind:'swimlane',title:'退款交接记录',
    lanes:[node('buyer','买家'),node('shop','商家'),node('platform','支付平台')],
    nodes:[['request','寄回商品','buyer'],['accept','验货通过','shop'],['send','发起退款','shop'],['split','按原路退款','platform']]
      .map(([id,label,lane])=>({id,label,lane})),
    edges:[edge('request','accept','签收'),edge('accept','send'),edge('send','split','128 元')]
  },links:[{from:'split',to:'j6'}]},
  {id:'j6',diagram:{
    kind:'network',title:'原订单的两笔付款',
    nodes:[node('order','订单 128 元','terminal'),node('wallet','余额付 28 元'),node('card','银行卡付 100 元'),
      node('received','已到账'),node('pending','处理中')],
    edges:[['order','wallet'],['order','card'],['wallet','received'],['card','pending']].map(([a,b])=>edge(a,b,'',{directed:false}))
  },links:[{from:'card',to:'j7'}]},
  {id:'j7',diagram:{
    kind:'architecture',title:'两条退款通道',
    nodes:[node('main','售后系统','terminal'),node('pay','支付平台'),node('balance','余额服务'),
      node('bank','银行接口'),node('book','余额明细','database'),node('ledger','银行卡流水','database')],
    edges:[edge('main','pay','128 元'),edge('pay','balance','28 元'),edge('pay','bank','100 元'),
      edge('balance','book'),edge('bank','ledger')]
  },links:[{from:'bank',to:'j9'}]},
  {id:'j9',diagram:{
    kind:'sequence',title:'银行卡退款回执',
    nodes:[node('shop','售后系统'),node('pay','支付平台'),node('bank','银行')],
    edges:[edge('shop','pay','查询退款'),edge('pay','bank','查询 100 元'),edge('bank','pay','处理中',{style:'dashed'}),
      edge('pay','shop','等待银行入账',{style:'dashed'})]
  },links:[{from:'bank',to:'j10'}]},
  {id:'j10',diagram:{
    kind:'timeline',title:'退款进度',
    nodes:[{id:'approved',time:'10:00',label:'商家同意全额退款 128 元'},
      {id:'wallet',time:'10:02',label:'余额到账 28 元'},{id:'bank',time:'10:05',label:'银行受理退款 100 元'}],edges:[]
  }}
]
const receipt=[
  {op:'diagram',id:'j10',ops:[{op:'addNode',node:{id:'paid',time:'14:06',label:'银行卡到账 100 元'}}]},
  {op:'diagram',id:'j6',ops:[{op:'set',id:'pending',changes:{label:'已到账'}}]},
  {op:'rename',id:'j10',topic:'两笔共到账 128 元'},
  {op:'rename',id:'j1',topic:'128 元已退回'}
]
module.exports={mapId,outline,diagrams,receipt}
