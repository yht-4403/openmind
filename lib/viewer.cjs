'use strict'
// 只拼接随项目发布的可信脚本。大纲通过工具消息或本机接口传递。
const {readFileSync}=require('node:fs')
const path=require('node:path')
const read=file=>readFileSync(path.join(__dirname,file),'utf8')
const icon=d=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${d}"/></svg>`
function layouts(){
  const tree='<rect x="3" y="15" width="14" height="10" rx="3" fill="currentColor"/><path d="M17 20h9V8h7m-7 12h7m-7 0v12h7M33 8h16M33 20h16M33 32h16"/>'
  const shapes=[
    ['right','向右',tree],
    ['both','两侧','<rect x="19" y="15" width="14" height="10" rx="3" fill="currentColor"/><path d="M19 20h-5V9H3m11 11v11H3m30-11h5V9h11M38 20v11h11"/>'],
    ['left','向左','<g transform="translate(52 0) scale(-1 1)">'+tree+'</g>'],
    ['column','向下','<rect x="5" y="3" width="21" height="8" rx="3" fill="currentColor"/><path d="M11 11v18h9m-9-11h9m0 0h24M20 29h24"/>']
  ]
  return shapes.map(([id,label,svg])=>`<button data-layout="${id}"><svg viewBox="0 0 52 40" aria-hidden="true">${svg}</svg>${label}</button>`).join('')
}
function html({script,embedded=false}){
  const graph=require('./diagram-page.cjs')
  const scripts=[read('../src/core.js'),read('layout.cjs'),...graph.engine.map(file=>read('../'+file)),read('../src/subdiagram.js'),read('../src/reading.js'),read('../src/finder.js'),read('../src/card.js'),read('../src/study.js'),read('../src/tips.js'),...(embedded?[]:['outline','branches','editor-controls','editor','panel-outline'].map(name=>read('../src/'+name+'.js'))),read('../src/viewer.js'),script]
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>openmind - 思维导图</title>
<style>${read('../src/viewer.css')}
${read('../src/reading.css')}
${embedded?'':read('../src/editor.css')+read('../src/panel-outline.css')}</style></head>
<body${embedded?' class="embedded"':''}>
<main id="scene" aria-label="思维导图"><div id="world"></div></main>
<svg id="relation" aria-hidden="true" hidden><path/><circle r="3"/></svg>
<div id="where" role="tooltip" hidden><small></small><strong></strong></div>
<header id="tools">
${embedded?'':'<div class="viewSwitch" role="group" aria-label="视图"><span aria-current="true">导图</span><button id="toOutline" aria-keyshortcuts="Alt+o">大纲</button></div>'}
<aside id="links" hidden>
<button id="returnLink" aria-label="返回上一处" title="返回上一处" hidden>${icon('M19 12H5m6-6-6 6 6 6')}<span>返回</span></button>
<button id="overview" aria-label="全书目录" title="全书目录">${icon('M4 5h3m4 0h9M4 12h3m4 0h9M4 19h3m4 0h9')}<span>目录</span></button></aside>
<button id="locationLabel" aria-label="查看主题路径" popovertarget="crumbs"></button>
<aside id="viewTools">
<button id="find" title="查找主题  ⌘ K / Ctrl K" aria-label="查找主题" aria-keyshortcuts="Control+k Meta+k /">${icon('M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM15.5 15.5 21 21')}</button>
<button id="isolate" aria-pressed="false" title="专注阅读" aria-label="专注阅读">${icon('M4 9V5h4m8 0h4v4m0 6v4h-4m-8 0H4v-4M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z')}<span>专注</span></button>
<button id="practice" aria-pressed="false" title="遮住子项，在原位置回忆">${icon('M7 4h13v13H7zM4 8v12h12M11 10a2.4 2.4 0 1 1 3.5 2l-1 1m0 2h.01')}<span>自测</span></button>
<button id="template" popovertarget="templateOptions" aria-label="布局与底色" title="布局与配色">${icon('M3 10h6v4H3zM15 4h6v5h-6zM15 15h6v5h-6zM9 12h3V6.5h3M12 12v5.5h3')}<span>布局</span></button>
<button id="readSettings">${icon('M4 7h4m4 0h8M4 17h8m4 0h4M8 5h4v4H8zm4 10h4v4h-4z')}<span>阅读</span></button>
</aside><div id="readLine" hidden></div></header>
<section id="crumbs" popover aria-label="当前位置"></section>
<dialog id="finder" aria-label="查找主题">
<section><label>${icon('M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM15.5 15.5 21 21')}
<input id="query" type="search" placeholder="查找全图，含折叠分支" aria-label="查找全图" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="matches" autofocus>
<button id="closeFind" aria-label="关闭查找">Esc</button></label>
<small id="matchCount" role="status"></small>
<div id="matches" role="listbox" aria-label="匹配的主题"></div>
<footer>↑ ↓ 选择　回车定位　Esc 关闭</footer></section></dialog>
<section id="templateOptions" popover aria-label="布局与底色">
<strong>分支方向</strong><div class="directions">${layouts()}</div>
<strong>画布底色</strong><div class="papers"><button data-paper="white">白色</button><button data-paper="warm">暖纸</button></div>
</section>
${embedded?'':`<dialog id="outlineEditor" aria-label="大纲编辑器">
<header>
<div class="viewSwitch" role="group" aria-label="视图"><button id="toMap" aria-keyshortcuts="Alt+o">导图</button><span aria-current="true">大纲</span></div>
<small id="outlineInfo" role="status"></small>
<button id="cancelOutline" hidden>放弃修改</button><button id="saveOutline" disabled>保存</button>
</header>
<div id="editorMount"></div>
<div id="outlineNotice" role="alert" hidden></div>
<div id="menu" hidden></div>
<div id="toast" role="status" hidden></div>
<dialog id="modal" aria-labelledby="heading">
 <div class="head"><h2 id="heading"></h2><button id="dismiss" aria-label="关闭" data-icon="close"></button></div>
 <div id="content"></div>
</dialog>
</dialog>`}
<div id="status" role="status"></div>
<nav aria-label="导图操作">
<button id="answer" hidden>看答案</button>
<button id="readPrev" title="上一步 ↑" aria-label="上一步">${icon("M15 5 8 12l7 7")}</button>
<button aria-live="polite" id="readStep" title="逐个聚焦分支">聚焦</button>
<button id="readNext" title="下一步 ↓" aria-label="下一步">${icon("M9 5l7 7-7 7")}</button>
<button id="readExit" title="退出聚焦 Esc" hidden>看全图</button>
<i></i><button id="zoomOut" aria-label="缩小" title="缩小">${icon("M5 12h14")}</button>
<button id="percent" title="恢复原始大小">100%</button>
<button id="zoomIn" aria-label="放大" title="放大">${icon("M5 12h14M12 5v14")}</button>
<button id="fit" title="适应画布" aria-label="适应画布"><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 8V3h5m4 0h5v5m0 4v5h-5m-4 0H3v-5"/></svg></button>
</nav>
<dialog id="editor" aria-label="修改主题"><form>
<label for="editTopic">修改主题</label><input id="editTopic" maxlength="240" autocomplete="off" required>
<section id="pictureArea">
<input id="pictureFile" type="file" accept="image/jpeg,image/png,image/webp" hidden>
<img id="pictureDraft" hidden alt="待保存的配图">
<button type="button" id="addPicture">添加图片</button>
<button type="button" id="clearPicture" hidden>移除图片</button>
<button type="button" id="showHTML" aria-controls="cardArea">添加 HTML</button>
<small>可粘贴图片，或拖入图片和 HTML 文件</small>
</section>
<section id="cardArea" hidden>
<div class="htmlHeading"><label for="cardSource">HTML</label><button type="button" id="copyHTMLPrompt">复制 AI 指令</button></div>
<textarea id="cardSource" aria-label="HTML 源码" spellcheck="false" placeholder="粘贴 HTML，可用 &lt;style&gt; 设置样式"></textarea>
<input id="cardFile" type="file" accept=".html,.htm,text/html" hidden>
<div class="htmlActions"><button id="addCard" type="button">选择文件</button><button id="previewCard" type="button">预览</button><button id="clearCard" type="button">移除</button></div>
<textarea id="htmlPrompt" readonly hidden aria-label="可复制的 HTML 指令">${require('../src/writing.js').htmlPrompt.replaceAll('&','&amp;').replaceAll('<','&lt;')}</textarea>
<small role="status" id="htmlPromptStatus" hidden></small>
<small>可自定义排版和颜色。最多 32 KB，不运行脚本，不加载外部资源。</small></section>
<small id="usage"></small>
<p id="editError" role="alert"></p>
<div><button id="cancelEdit" type="button">取消</button><button id="saveEdit">保存</button></div>
</form></dialog>
<dialog id="lightbox" aria-label="查看配图"><button id="closePicture" aria-label="关闭大图">×</button><img id="fullPicture" alt=""></dialog>
<dialog id="graphBox" aria-label="查看子图"><div id="graphHost"></div></dialog>
${graph.template(embedded)}
<dialog id="cardBox" aria-label="查看 HTML"><header><button id="closeCard" aria-label="关闭 HTML">×</button></header><section id="cardBody"></section></dialog>
${scripts.map(s=>'<script>'+s.replace(/<\/script/gi,'<\\/script')+'</script>').join('\n')}
</body></html>`
}
module.exports={html}
