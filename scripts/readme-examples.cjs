// 构建编辑器后执行。直接用各版 README 的第一份 Markdown 示例生成插图。
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const ids={zh:'README.md',tw:'docs/zh-TW/README.md',en:'docs/en/README.md',ja:'docs/ja/README.md',ko:'docs/ko/README.md'}

// 首页链接打开咖啡案例，封面也使用同一个离线文件的实际界面。
async function coffeeCover(browser){
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720},deviceScaleFactor:2})
  const url=pathToFileURL(path.resolve('dist/open-mubu-coffee.html')).href
  const logo=fs.readFileSync('docs/readme/brand-day.svg','utf8')
    .replace('0 0 880 116','283 19 310 76')
  await page.goto(url)
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>
    body{margin:0;background:#f3f3f0;color:#1c1d1b;font:22px/1.65 "Helvetica Neue","PingFang SC",sans-serif}
    main{margin:62px 0 0 56px;width:452px}
    header{display:flex;align-items:center;gap:8px;font-weight:600}
    svg{width:156px;height:40px}
    h1{margin:110px 0 38px;font-size:35px;line-height:1.54;letter-spacing:-1px}
    p{color:#51524f}
    iframe{position:absolute;top:36px;right:40px;width:795px;height:768px;transform-origin:top right;transform:scale(.844);
      border:none;border-radius:16px;box-shadow:0 12px 38px #22221c1f,0 0 0 1px #0001}
    </style><main><header>${logo} - 思维导图</header>
    <h1>同一杯拿铁，<br>为什么有人愿意多付 4 元？</h1>
    <p>多付 4 元，取餐并不会更快。<br>你能在下单时知道几点拿到咖啡。</p>
    <p>如果火车快开了，你会怎么选？</p></main>
    <iframe src="${url}"></iframe>`)
  const panel=page.frameLocator('iframe')
  await panel.locator('[data-picture] img').evaluate(el=>el.decode())
  await panel.locator('#readStep').waitFor()
  await page.evaluate(()=>document.fonts.ready)
  const png=path.resolve('test-results/coffee-cover.png')
  await page.screenshot({path:png})
  await page.close()
  require('node:child_process').execFileSync('cwebp',['-quiet','-q','85','-m','6','-resize','1280','720',png,'-o','docs/readme/coffee-preview.webp'])
}

async function run(){
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    if(process.argv.includes('--cover'))return await coffeeCover(browser)
    for(const width of [1440,390]){
      const page=await browser.newPage({offline:true,viewport:{width,height:900},reducedMotion:'reduce'})
      await page.goto(pathToFileURL(path.resolve('dist/open-mubu.html')).href)
      for(const [lang,file] of Object.entries(ids)){
        const sample=fs.readFileSync(file,'utf8').match(/```markdown\n([\s\S]*?)\n```/)
        if(!sample)throw Error(file+' 缺少大纲示例')
        await page.evaluate(text=>create(text,'map','numbered'),sample[1])
        for(const [theme,variant] of [[3,'day'],[7,'night']]){
          const svg=await page.evaluate(async theme=>{
            await document.fonts.ready
            restyle('theme',theme)
            const image=await vector().text()
            // 去掉不参与绘制的透明文本框，保留主题、连线、实心圆和标签。
            const xml=new DOMParser().parseFromString(image,'image/svg+xml')
            xml.querySelectorAll('rect[fill="rgba(0, 0, 0, 0)"]').forEach(el=>el.remove())
            return new XMLSerializer().serializeToString(xml.documentElement)
          },theme)
          fs.writeFileSync('docs/readme/map-'+lang+(width<560?'-small':'')+'-'+variant+'.svg',svg+'\n')
        }
      }
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
