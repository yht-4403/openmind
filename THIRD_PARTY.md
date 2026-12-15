# 第三方软件和参考项目

## Mind Elixir 5.11.2

运行时使用 [Mind Elixir](https://github.com/SSShooter/mind-elixir-core)。下列文件直接取自 [npm 5.11.2 发布包](https://registry.npmjs.org/mind-elixir/-/mind-elixir-5.11.2.tgz)。原始 MIT 许可和版权声明见 [vendor/mind-elixir/LICENSE](vendor/mind-elixir/LICENSE)，构建单文件版时会一并嵌入。

- MindElixir.iife.js 的 SHA-256 为 e83fd10e4e5783516a8816b685141cd3cbb741d47a669f48f71e37879f15c1ca。
- MindElixir.css 的 SHA-256 为 a6871b04c4d49f13a8ae54d52694c4c42839ad4eb390ef23e6621ed31fe24148。

## Dagre 3.1.5 与 Graphlib 4.1.0

流程图、架构图和关系网络图使用 [Dagre 的 npm 发布包](https://registry.npmjs.org/@dagrejs/dagre/-/dagre-3.1.5.tgz)内的浏览器构建，包含 Graphlib。移除 source map 引用，补充 CommonJS 导出，供本机命令行与面板共用。发布包附带 [Dagre 许可](vendor/dagre/LICENSE)、[Graphlib 许可](vendor/dagre/graphlib-LICENSE)和[构建许可说明](vendor/dagre/dagre.min.js.LEGAL.txt)。

## 标准面板内置的 Node.js

标准版使用 [Node.js 24.24.0 LTS](https://nodejs.org/en/blog/release/v24.24.0) 对应平台的二进制文件。完整许可随标准版保存在 `runtime/LICENSE`，来源与压缩包摘要在 `runtime/release.json`。轻量版和独立 HTML 不分发此运行环境。

## 本地渲染

[@napi-rs/canvas](https://github.com/Brooooooklyn/canvas) 1.2.1 用于本地测字、排版和 PNG 输出。依赖由 npm 按平台安装，保留包内许可。项目不分发系统字体。独立 HTML 不需要此依赖。

## 开发工具

[GSAP](https://gsap.com/) 3.13.0 用于制作演示片，随开发依赖安装。演示配乐由项目脚本合成。编辑器和面板无需安装 GSAP。

[Playwright Core](https://github.com/microsoft/playwright) 用于界面自动化测试。版本锁定在 package-lock.json，不随单文件页面分发。浏览器由使用者自行安装。

## 设计参考

[ShuaiXianghui/mindmap](https://github.com/ShuaiXianghui/mindmap) 提供了在本地从大纲生成思维导图的使用场景。此项目直接从 npm 取得引擎，独立实现编辑器和转换脚本，未复制该仓库的页面、脚本和桌面端。
