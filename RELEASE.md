# 公开发布前的检查

- 核对版本号、MIT 许可与第三方声明。保留 package.json 的 private 字段以防误发布到 npm。GitHub Release 上传构建得到的 open-mubu.html 和 open-mubu-coffee.html。
- 核对第三方声明和依赖版本，复查引擎升级说明。检查 Git 作者和远程地址，避免把个人邮箱、私有笔记、访问令牌或本机路径带入仓库。
- 在空目录解压源码包，按下面的命令安装、构建并运行测试。断网打开单文件版并导入中文示例，核对 PNG 和 SVG。
- 当前自动化覆盖 Chrome 桌面浏览器的四种视口。公开承诺移动端支持以前，用实际触屏设备复测输入法、缩放、拖动和文件下载。
- 源码包不包含 node_modules、浏览器数据和测试截图。单文件版单独作为发布附件。确认公开范围后再推送和创建版本标签。

## 打包和验收 GitHub 附件

在含有 zip 命令的 macOS 或 Linux 上执行。脚本只从白名单取文件，已有同名压缩包会保留，请先移动旧包或指定新文件名。

```sh
npm ci --ignore-scripts
node scripts/build.cjs --bakery --alipay
npm test
npm run test:ui
npm run pack:standard
npm run pack:panel
npm run pack:source
```

- 发布时需要本机 Chrome。用 `--bakery` 构建面包店案例，用 `--alipay` 构建内含六张子图的支付宝退款案例。对应文件为 `dist/openmind-bakery.html` 和 `dist/openmind-alipay-refund.html`。日常运行 `npm run build` 不需要 Chrome。
- 离线编辑器是 `dist/openmind.html`，咖啡案例是 `dist/openmind-coffee.html`。构建时同时生成内容相同的旧文件名，保留已有下载地址。
- 标准版按平台发布。`npm run pack:standard` 构建本机平台。交叉打包可运行 `node scripts/package.cjs --standard linux-arm64 --zip`。平台支持 darwin-arm64、darwin-x64、linux-arm64、linux-x64。默认从 Node.js 官方下载固定版本的发行包，可用 `--archives 目录` 指向预先下载好的 tar.gz 文件。只有通过固定摘要检查的二进制和许可证才进入压缩包。
- 已安装 Node.js 20 或更新版本的用户可选轻量版 `dist/open-mubu-panel.zip`。在仓库外的空目录解压，按 PANEL.md 验证示例、增量更新、备份和恢复，全程不安装依赖。
- 需要 MCP、PNG 或二次开发的用户下载 `dist/open-mubu-source.zip`。解压后在空环境重跑安装、构建与测试，检查协议工具和界面资源。只安装运行依赖时用 `npm ci --ignore-scripts --omit=dev`。

发布前检查 Git 待提交文件，确认新版脚本和测试都被跟踪，备份、测试截图、原书和访问凭证未包含。核对附件的 SHA-256。GitHub 自动生成的源码存档来自提交，独立附件需要在发布时另外上传。具体参见 [GitHub Release 附件说明](https://docs.github.com/en/repositories/releasing-projects-on-github/linking-to-releases)。

### 标准版验收

重新核对 Node.js 的签名校验清单，升级时同步更新 `scripts/runtime.cjs` 的版本、各平台 SHA-256 和许可。分别在对应系统解压，确认 `runtime/bin/node`、`runtime/LICENSE` 和 `runtime/release.json`，在系统找不到 node 时测试 `./zhitu demo --session smoke`、增量更新、备份和恢复。保留系统签名检查。压缩包不包含系统级安装器。跨平台构建成功不能代替目标机运行验证。

## 生成源码目录

运行 `node scripts/package.cjs dist/open-mubu-0.10.0` 将列明的公开文件复制到新目录，再压缩该目录。更新版本时同步检查清单中的示例和依赖声明。源码目录变动后相应更新脚本文件清单。

## README 演示

安装 Chrome、FFmpeg 和 WebP 命令行工具，先执行 `npm run build`。两个脚本选项都用无头 Chrome 采集界面，再按每秒 60 帧生成 1920 × 1080 的视频。省略 `--render` 可以先看关键帧。

- `node scripts/readme-motion.cjs --render` 生成 29.75 秒的 `dist/walkthrough/openmind.mp4` 和静音预览 `openmind.webp`。面包店发券是为[《市场营销原理（全球版·第15版）》第 2 章](https://www.tup.tsinghua.edu.cn/bookscenter/book_07208501.html)设计的模拟练习。脚本打开配图和 [HTML 示例](examples/bakery.html)，补充复购数据，点「聚焦」逐步阅读五个分支，再点「看全图」并修改大纲。镜头、指针和声音在后期合成。
  - 加上 `--desktop "截图路径"` 可以生成 `openmind-marketing-15.mp4`。封面后先播放一轮问答，接着展示聊天里的导图和右侧面板，镜头跟着鼠标移到右侧的配图。
  - 对话按面包店案例编写。窗口控件取自指定的 3024 × 1898 截图。聊天里的导图由本地 MCP Apps 测试宿主渲染。更换截图时要重新核对取景区域，避免录入会话地址、输入草稿或其他个人信息。
- `node scripts/readme-motion.cjs --editor --render` 生成 27 秒的 `dist/walkthrough/picnic.mp4`。脚本在离线编辑器中粘贴大纲、改字、导出 HTML，再在新的浏览器环境里打开并编辑。

- `node scripts/readme-motion.cjs --alipay --desktop "截图路径" --render` 生成支付宝分次退款演示。用无头浏览器在模拟订单里点击六张子图，再将第二次退款结果写入同一条时间轴。

五种语言的 README 共用 `https://assets.onlybuiltcounts.cn/jc/github/openmind/` 下的深浅色标志、退款演示预览动图和完整 MP4。动图的文件名带有 `-preview`，点击预览播放完整视频。文件名在扩展名前加短横线和文件 SHA-256 的前 12 位。先确认新地址能匿名加载，再统一更新链接。保留旧地址供历史版本使用。互动导图 HTML 继续使用对应版本的 GitHub Release 附件。不要把视频母版、截图或会话资料提交到 Git。

## README 多语言与示例图

根目录 README.md 使用简体中文。繁体中文、英文、日文和韩文分别在 docs/zh-TW、docs/en、docs/ja 和 docs/ko。涉及界面路径、安装和隐私的更改需同步到各语言版。

多语言入门大纲保存在 `examples/tutorials.json`。修改示例后执行 `npm run build` 和 `node scripts/readme-examples.cjs`，重新生成各版插图。发布前运行 `npm test`，确认本地链接、示例和插图一致。更换演示时检查各语言首页的图片和互动导图下载链接。
