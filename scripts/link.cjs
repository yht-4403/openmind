const {read,link}=require('../lib/files.cjs')
const [input,note]=process.argv.slice(2)
try{
  if(!input||!note)throw Error('用法：node scripts/link.cjs 大纲.md 笔记.md')
  console.log(link(read(input),note).markdown)
}catch(e){console.error(e.message);process.exitCode=1}
