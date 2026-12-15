'use strict'
// 只保存内嵌的静态位图，禁止路径、网络引用及带脚本的文档。
const limit=768*1024
function dimensions(buf,type){
  if(type==='png'&&buf.length>=33&&buf.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&
     buf.toString('ascii',12,16)==='IHDR'&&buf.toString('ascii',buf.length-8,buf.length-4)==='IEND')
    return [buf.readUInt32BE(16),buf.readUInt32BE(20)]
  if(type==='jpeg'&&buf.length>12&&buf.readUInt16BE(0)===0xffd8&&buf.readUInt16BE(buf.length-2)===0xffd9){
    for(let i=2;i+9<buf.length&&buf[i]===255;){
      const marker=buf[i+1],length=buf.readUInt16BE(i+2)
      if(length<2||i+length+2>buf.length)break
      if([192,193,194].includes(marker))return [buf.readUInt16BE(i+7),buf.readUInt16BE(i+5)]
      i+=length+2
    }
  }
  if(type==='webp'&&buf.length>=30&&buf.toString('ascii',0,4)==='RIFF'&&
     buf.toString('ascii',8,12)==='WEBP'&&buf.readUInt32LE(4)+8===buf.length){
    const kind=buf.toString('ascii',12,16)
    if(kind==='VP8X'&&!(buf[20]&2))return [buf.readUIntLE(24,3)+1,buf.readUIntLE(27,3)+1]
    if(kind==='VP8 ')return [buf.readUInt16LE(26)&16383,buf.readUInt16LE(28)&16383]
    if(kind==='VP8L')return [(buf.readUInt32LE(21)&16383)+1,((buf.readUInt32LE(21)>>>14)&16383)+1]
  }
  throw Error('无法识别图片，请选择 PNG、JPEG 或静态 WebP。')
}
function picture(value){
  if(typeof value!=='string'||value.length>limit*4/3+30)throw Error('每张图片压缩后最多 768 KB。')
  const parsed=/^data:image\/(png|jpeg|webp);base64,([a-zA-Z0-9+/]+={0,2})$/.exec(value)
  if(!parsed)throw Error('请使用内嵌图片，不能使用网址或文件路径。')
  const bytes=Buffer.from(parsed[2],'base64')
  if(bytes.length>limit||bytes.toString('base64')!==parsed[2])throw Error('图片过大或数据无效。')
  const [w,h]=dimensions(bytes,parsed[1])
  if(!w||!h||Math.max(w,h)>2048)throw Error('图片最长边不能超过 2048 像素。')
  return value
}
module.exports={picture,limit}
