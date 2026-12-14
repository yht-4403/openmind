// 兼容旧的两参数调用。
const {read,save}=require('../lib/files.cjs')
const [input,out]=process.argv.slice(2)
try{
  if(!input||!out)throw Error('用法：node scripts/render.cjs 大纲.md 输出.png')
  console.log('已生成 '+save(read(input),out))
}catch(e){console.error(e.message);process.exitCode=1}
