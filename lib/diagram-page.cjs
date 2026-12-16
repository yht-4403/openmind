'use strict'
// 独立页面和导图内的子图共用一份控件、布局和导出实现。
const {readFileSync}=require('node:fs')
const path=require('node:path')
const read=name=>readFileSync(path.join(__dirname,'..',name),'utf8')
const engine=['vendor/dagre/dagre.min.js','src/diagram-layout.js','src/diagram-files.js','src/diagram-view.js']
function controls(embedded,nested=false){
  const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'
  return '<header id="tools">'+
    (nested?'<button id="backGraph" hidden aria-label="返回上一张图" title="返回上一张图">'+icon('M15 5l-7 7 7 7')+'</button>':'')+
    '<span id="kind"></span><select hidden id="gallery" aria-label="切换示例图"></select><strong id="diagramTitle"></strong><aside id="viewTools">'+
    '<button id="copy" title="复制完整 JSON，交给 AI 继续修改">复制 JSON</button>'+
    (embedded?'':'<button id="download" popovertarget="formats" title="导出到其他工具">'+icon('M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4')+'导出</button>')+
    (nested?'<button id="closeGraph" title="返回思维导图" aria-label="返回思维导图">'+icon('M6 6l12 12M6 18L18 6')+'</button>':'')+
    '</aside></header><main id="scene" tabindex="0" aria-label="关系图"><div id="canvas"></div></main>'+
    '<div id="status" role="status"></div>'+
    '<nav aria-label="阅读与缩放">'+
    '<button id="prev" title="上一步 ↑" aria-label="上一步">'+icon('M14 6l-6 6 6 6')+'</button>'+
    '<button id="step" title="从头阅读">逐步看</button>'+
    '<button id="next" title="下一步 ↓" aria-label="下一步">'+icon('M10 6l6 6-6 6')+'</button><i></i>'+
    '<button id="minus" title="缩小" aria-label="缩小">'+icon('M5 12h14')+'</button><button id="zoom" title="原始大小">100%</button>'+
    '<button id="plus" title="放大" aria-label="放大">'+icon('M5 12h14M12 5v14')+'</button>'+
    '<button id="fit" title="查看完整图形 Esc" aria-label="查看全图">'+icon('M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5')+'</button></nav>'+
    '<section id="formats" popover aria-label="导出格式">'+
    [['json','openmind 原稿','JSON · 供 AI 读写'],['drawio','draw.io','可编辑的图形'],['md','Markdown','含 Mermaid 代码块'],['mmd','Mermaid','纯文本图形代码'],['svg','矢量图','SVG · 适合插入文档']].map(([key,title,hint])=>'<button data-file="'+key+'"><b>'+title+'</b><small>'+hint+'</small></button>').join('')+'</section>'+
    '<dialog id="source"><strong>复制 openmind 原稿</strong><textarea readonly aria-label="JSON 原稿"></textarea><button>关闭</button></dialog>'+
    '<dialog id="edit"><form><label>修改文字<input required maxlength="120" id="label"></label><small role="alert"></small><footer><button type="button" id="cancel">取消</button><button id="save">保存</button></footer></form></dialog>'+
    '<!--'+read('vendor/dagre/dagre.min.js.LEGAL.txt').replace(/--/g,'- -')+'-->'
}
function template(embedded){
  return '<template id="subgraphUI"><style>'+read('src/diagram.css')+
    '</style><div id="sheet">'+controls(embedded,true)+'</div></template>'
}
function html(embedded=false){
  const scripts=['src/core.js',...engine,embedded?'src/mcp-app.js':'src/panel.js']
  return '<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>openmind - 关系图</title><style>'+read('src/diagram.css')+'</style></head>'+
    '<body>'+controls(embedded)+
    scripts.map(file=>'<script>'+read(file).replace(/<\/script/gi,'<\\/script')+'</script>').join('\n')+'</body></html>'
}
module.exports={html,template,engine}
