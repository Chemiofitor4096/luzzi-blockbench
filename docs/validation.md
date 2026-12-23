# 验证记录

2026-12-22，在 Windows、Node.js 24.22.1 和 Blockbench 5.2.4 上验证 `luzzi-blockbench-mcp` 2.0.0。单元测试、隔离编辑器和用户桌面分别覆盖不同的行为。

## 手动试用

在刷新过 MCP 工具列表的对话里打开一个熟悉的模型，以下三项可以独立试。前两项只读。第三项使用另存的副本。

| 试用场景 | 可直接发送的请求 | 关注点 |
|---|---|---|
| 肉眼对照 | 用 Blockbench MCP 截当前原生视口，再截 GUI 和第三人称右手。不要修改模型或我的取景。 | 刃芯、护手、描边是否与手动预览一致，截完有没有恢复原视角 |
| 纹素判断 | 分析当前模型的纹素密度，分开列出图案面偏差、小数边界和共面接缝。不要改动工程。 | 纯色薄边是否被误判，明显的密集图案能否定位到具体面。若基准已知，在请求中直接写明 |
| 批量操作 | 在副本里把一个指定分组镜像复制一次，先做预检，再正式应用。 | 重名是否能用 UUID 区分，贴图朝向和负尺寸是否保留，手动撤销一次能否恢复 |

若有异常，记录目标格式、涉及的部件、工具参数及预期和实际效果即可。排查截图问题时，最好保留同一视角的手动截图作为对照。请勿附上令牌。

## 桌面回环服务

旧版与新版同时启用时，旧版继续占用端口。停用旧版并从插件管理器重新加载 Luzzi 后，原有认证连接及 HTTP `/health` 都返回新版。服务清单与本地生成的 35 份输入契约逐项一致。当前安装环境列出 12 种格式、17 个具有编译方法的 Codec。客户端缓存需要独立刷新，服务返回的清单不保证每个旧对话已经更新。

通过最近工程打开已有的 `kilnblade.bbmodel`，在桌面运行只读工具，取样后关闭测试标签页。没有保存或覆盖源文件。截图前后比较原生 Codec 编译的完整工程 JSON，各项无差异。临时切换渲染方式和展示槽后重新截取原视口，解码的两张 760×639 图像共 1,942,560 个 RGBA 通道值一致。

| 检查 | 结果 |
|---|---|
| Java 方块工程 | 54 个 Cube，9 个组，28 个 Cube 带旋转 |
| UV 画布和 PNG | 均为 128×128，1 张贴图 |
| 完整 JSON | 工程 JSON 含内嵌 PNG，Java JSON 含 54 个元素并返回 1 项 PNG 映射 |
| 有效面 | 320，包含 104 个图案面与 216 个纯色面，另有 4 个关闭面 |
| 纹素 | 主密度 3，0 个存在问题的面，0 处格点相位异常，扫描无截断 |
| 非整数边界 | 200 个面，单独记录，不计为混素 |
| 技术检查 | 0 个错误，0 个警告，171 条信息，包括 2 个反向尺寸、8 个薄层、159 处相交和 2 组描边外壳候选 |
| UV 布局 | 320 个区域，无越界、完全共享或部分重叠 |

### 真实截图

以下图片直接取自桌面插件返回的 MCP PNG 内容块。查看 GUI 与第三人称右手时，剑刃亮芯、护手和反向外壳可分辨。它们只代表当前编辑器中的显示效果，游戏内未验证。

| GUI | 第三人称右手 |
|---|---|
| ![GUI 槽](validation/gui.png) | ![第三人称右手](validation/hand.png) |

| 正交斜视 | 纯色剪影 |
|---|---|
| ![正交斜视](validation/isometric.png) | ![纯色剪影](validation/solid.png) |

[按实际贴图叠加的 UV 布局](validation/uv.png)。上述案例图仅用于说明验证结果，不打进插件、ZIP 或 npm 包。

## 自动化与隔离编辑器

本次通过 100 项测试，其中共享计算与契约 36 项、插件 61 项、网关 3 项。

`npm run verify` 执行完整构建、类型检查、Vitest 套件和工具文档比对。测试涵盖实际发布版 IIFE 的注册、回环 HTTP、stdio、批量修改与失败处理、参数一致性、3 MiB 模型交换和文档示例。纹素测试包含 0.25 单位薄边、织布机的 20 片条带、8 对描边、纵向动画、旋转和翻转、不同 UV 画布，以及 3,000 个连续面末端的半格错位。测试样本使用抽取的几何数值。

`npm run test:editor` 在干净的 Chromium 会话里加载官方 Web 编辑器、本地应用静态资源和仅供测试的工具入口。新闻、插件列表和统计请求由测试环境隔离。真实编辑器验证包括原生撤销和重做、改名和画布变化、双面零厚度结构、镜像与子树删除、位图缩放、贴图取样方向、标签切换、工程与 Java 导入合并、原生截图与状态恢复。初始化中途注入失败后额外核对大纲根节点、元素列表、3D 节点和导出数据，防止隐藏残留。

### 复现实验

准备与本机 Blockbench 匹配的 [官方 Web 编辑器](https://web.blockbench.net/) 页面与其 `dist/bundle.js`，在临时目录中分别保存为 `web.html` 和 `web.js`。不要把编辑器源文件或 npm 缓存提交到本仓库。以 PowerShell 为例，在仓库根目录执行以下命令。若官方在线版本已升级，应使用与本机版本匹配的资源。

```powershell
$env:BLOCKBENCH_WEB = Join-Path $env:TEMP 'luzzi-editor-test'
New-Item -ItemType Directory -Force -Path $env:BLOCKBENCH_WEB | Out-Null
Invoke-WebRequest 'https://web.blockbench.net/' -OutFile (Join-Path $env:BLOCKBENCH_WEB 'web.html')
Invoke-WebRequest 'https://web.blockbench.net/dist/bundle.js' -OutFile (Join-Path $env:BLOCKBENCH_WEB 'web.js')
npm install --prefix "$env:BLOCKBENCH_WEB" --no-save --ignore-scripts playwright-core@1.66.1
$env:NODE_PATH = Join-Path $env:BLOCKBENCH_WEB 'node_modules'
$env:LUZZI_TEST_OUTPUT = $env:BLOCKBENCH_WEB
npm run test:editor
```

非默认安装位置可设置 `BLOCKBENCH_ASAR` 和 `CHROME_PATH`。可设置 `LUZZI_TEST_MODEL` 为自有的、包含内嵌 PNG 的明文 .bbmodel 文件。若参考模型已知主密度，附上 `LUZZI_EXPECT_DENSITY` 会断言它的密度、零问题和零相位异常。默认用脚本自建的小型模型，测试不会访问桌面编辑器已打开的工程。

### 古藤弩实测

在上述隔离环境中加载[古藤弩 V3](../examples/elderbloom/models/Elderbloom-III.bbmodel)，可将真实位图采样与离线几何检查互相对照。在已设置 `BLOCKBENCH_WEB` 和 `NODE_PATH` 的 PowerShell 中运行以下命令。

```powershell
$env:LUZZI_TEST_MODEL = (Resolve-Path 'examples/elderbloom/models/Elderbloom-III.bbmodel').Path
$env:LUZZI_EXPECT_DENSITY = '2'
npm run test:editor
```

Blockbench 5.2.4 读取到 73 个 Cube、8 个组和 1 张 256 × 256 位图。438 个面中有 346 个图案面、92 个纯色面，主密度为 2。没有密度问题、非整数边界、共面告警或接缝相位异常。另有 2 条薄层和 158 条相交提示。视口、正交、纯色、无光照和线框截图均成功。此记录只覆盖编辑器。

### 对接当前桌面服务

在开发环境构建后，通过本机环境变量 `BBMCP_TOKEN` 显式提供访问令牌，再执行 `npm run smoke:live`。非默认端口可设置 `BBMCP_URL`。它仅初始化、列工具、读服务状态和标签数量。脚本不会尝试发现令牌，也不会新建、编辑或切换工程。

发布前执行 `npm run pack:check` 和 `npm run release`。ZIP 仅保留 5 个文件。发布目录附带 SHA256SUMS，可对照压缩包、单文件插件与网关验证字节一致性。
