# 公开发布前的检查

- 核对版本号、MIT 许可与第三方声明。保留 package.json 的 private 字段以防误发布到 npm。GitHub Release 上传构建得到的 open-mubu.html。
- 核对第三方声明和依赖版本，复查引擎升级说明。检查 Git 作者和远程地址，避免把个人邮箱、私有笔记、访问令牌或本机路径带入仓库。
- 在空目录解压源码包，运行 README 中的安装、构建、测试和命令行导图。断网打开单文件版并导入中文示例，核对 PNG 和 SVG。
- 当前自动化覆盖 Chrome 桌面浏览器的四种视口。公开承诺移动端支持以前，用实际触屏设备复测输入法、缩放、拖动和文件下载。
- 源码包不包含 node_modules、浏览器数据和测试截图。单文件版单独作为发布附件。确认公开范围后再推送和创建版本标签。

## 生成源码包

运行 `node scripts/package.cjs dist/open-mubu-0.7.0` 将列明的公开文件复制到新目录，再压缩该目录。更新版本时同步检查清单中的示例和依赖声明。源码目录变动后相应更新脚本文件清单。

## README 演示

安装 Chrome、FFmpeg 和 WebP 命令行工具后先执行 `npm run build`。运行 `node scripts/readme-motion.cjs` 检查各视口关键帧，再用 `node scripts/readme-motion.cjs --render` 输出 12 秒的循环 WebP 与 60 fps MP4。文件保存在 test-results/motion。只将成品放入版本附件。重新录制前使用空的帧目录。
