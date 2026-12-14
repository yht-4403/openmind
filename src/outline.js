// 只保留文本层级，导入的数据不能提供 HTML、主题脚本或外部资源。
(function (api) {
  if (typeof module !== 'undefined') module.exports = api
  else window.Outline = api
})((() => {
  const limits = { nodes: 500, depth: 18, length: 240, file: 512 * 1024 }

  function normalize(input) {
    let count = 0
    function visit(node, depth) {
      if (++count > limits.nodes || depth > limits.depth)
        throw Error('最多支持 500 个节点、18 层，请拆分大纲。')
      const value = node?.topic ?? node?.data?.text ?? node?.title ?? node?.name
      if (typeof value !== 'string' || !value.trim()) throw Error('每个节点都需要一行文字。')
      const topic = value.trim().replace(/[\r\n]+/g, ' ')
      if (topic.length > limits.length) throw Error('单个节点请控制在 240 个字符以内。')
      const children = node.children ?? []
      if (!Array.isArray(children)) throw Error('子节点必须是数组。')
      return { id: 'j' + count, topic, expanded: node.expanded !== false && node.data?.expand !== false,
        children: children.map(child => visit(child, depth + 1)) }
    }
    return visit(input?.nodeData ?? input?.root ?? input, 1)
  }

  function parse(text) {
    if (text.length > limits.file) throw Error('大纲过长，请拆分文件。')
    const base = {children: []}
    const stack = [{level: -1, node: base}]
    let heading = 0
    for (const [index, raw] of text.replace(/^\uFEFF/, '').split(/\r?\n/).entries()) {
      if (!raw.trim()) continue
      const line = raw.replace(/\t/g, '    ')
      const h = /^(#{1,6})\s+(.+)$/.exec(line)
      const item = /^( *)(?:[-*+]|\d+[.)])\s+(.+)$/.exec(line)
      let level, topic
      if (h) {
        heading = level = h[1].length
        topic = h[2]
      } else if (item) {
        level = heading + 1 + item[1].length
        topic = item[2]
      } else if (!base.children.length) {
        level = 0
        topic = line
      } else throw Error('第 ' + (index + 1) + ' 行请用 # 标题或 - 列表。')
      while (stack.at(-1).level >= level) stack.pop()
      const node = {topic, children: []}
      stack.at(-1).node.children.push(node)
      stack.push({level, node})
    }
    if (base.children.length !== 1) throw Error('请在开头写一个 # 主标题。')
    return normalize(base.children[0])
  }

  function stringify(root) {
    const lines = []
    function write(node, level) {
      const prefix = level === 0 ? '# ' : level === 1 ? '## ' : '  '.repeat(level - 2) + '- '
      lines.push(prefix + node.topic)
      node.children?.forEach(c => write(c, level + 1))
    }
    write(root, 0)
    return lines.join('\n')
  }
  return {normalize, parse, stringify, limits}
})())

// AI 回答常在大纲外包一层代码围栏，也可能只给同级列表。
;(function(O){
  O.fromPaste=function(text){
    const source=text.trim().replace(/^```(?:md|markdown|text|json)?[ \t]*\r?\n([\s\S]+)\n```$/i,'$1').trim()
    if(!source)throw Error('请粘贴大纲。')
    if(source.length>O.limits.file)throw Error('大纲超过 512 KB。')
    if(source.startsWith('{'))return O.normalize(JSON.parse(source))
    const lines=source.split(/\r?\n/).filter(s=>s.trim()).map(s=>s
      .replace(/^(\s*)[•·◦]\s+/,'$1- ')
      .replace(/\*\*(.+?)\*\*/g,'$1'))
    if(/^(?:[-*+]|\d+[.)])\s+/.test(lines[0]) &&
       lines.slice(1).some(s=>/^(?:[-*+]|\d+[.)])\s+/.test(s)))lines.unshift('# 未命名导图')
    if(!lines.some(s=>/^\s*(?:#{1,6}|[-*+]|\d+[.)])\s+/.test(s))){
      return O.parse(lines.map((s,i)=>i?s.replace(/^(\s*)/,'$1- '):'# '+s).join('\n'))
    }
    return O.parse(lines.join('\n'))
  }
})(typeof module!=='undefined'?module.exports:window.Outline)
