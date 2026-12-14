// 构建编辑器后执行。直接用各版 README 的第一份 Markdown 示例生成插图。
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const ids={zh:'README.md',tw:'docs/zh-TW/README.md',en:'docs/en/README.md',ja:'docs/ja/README.md',ko:'docs/ko/README.md'}

async function run(){
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    for(const width of [1440,390]){
      const page=await browser.newPage({offline:true,viewport:{width,height:900},reducedMotion:'reduce'})
      await page.goto(pathToFileURL(path.resolve('dist/open-mubu.html')).href)
      for(const [lang,file] of Object.entries(ids)){
        const sample=fs.readFileSync(file,'utf8').match(/```markdown\n([\s\S]*?)\n```/)
        if(!sample)throw Error(file+' 缺少大纲示例')
        await page.evaluate(text=>create(text,'map','numbered'),sample[1])
        for(const [theme,variant] of [[1,'day'],[8,'night']]){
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
