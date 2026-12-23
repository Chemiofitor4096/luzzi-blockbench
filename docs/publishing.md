# 维护与发布

根目录管理 pnpm 工作区，保持 `private: true`。唯一公开包位于 [packages/plugin](../packages/plugin/package.json)。GitHub 仓库名为 `luzzi-blockbench`，npm 名为 `luzzi-blockbench-mcp`，Blockbench 插件 ID 为 `luzzi_blockbench_mcp`。网关与共享库均不单独发布。

## 发布前

1. 对照 `git remote -v` 确认目标仓库和包内链接。核对上游 MIT 署名、附带许可、作品和文档授权。只提交公开示例和脱敏提示词，排除本地会话、令牌和第三方模型。
2. 核对根目录、`packages/shared`、`packages/plugin` 和 `gateway` 的版本，以及发布文档和 ZIP 链接。版本变更时同步插件常量与测试。查询目标版本是否已有发布记录，避免重复使用版本。
3. 用 Node.js 24 和 pnpm 10.14.0 在仓库根目录执行下列命令。修改工具契约时先执行 `npm run tools:docs`。

```sh
pnpm install --frozen-lockfile
npm run release
npm run pack:check
git diff --check
git status --short
```

`npm run release` 会运行构建、类型检查、单元测试、工具文档一致性和古藤弩复核，并在 [release](../release/README.md) 生成桌面发行文件。Windows 使用系统 tar，其他平台需要 zip 和 unzip。ZIP 只含插件、网关、安装说明、README 和 LICENSE。压缩工具可能写入时间戳，发布时使用同一轮构建的 ZIP 和 SHA256SUMS。

`npm run pack:check` 在临时目录实际打包、检查六项文件白名单、离线安装并检查 CLI。npm 包另带 CLI，不含测试入口、Skill、示例或归档。GitHub Actions 在 Windows 和 Linux 运行这些检查，不持有发布凭据，不会推送或发布。

## 本地预演

在仓库根目录运行。`--dry-run` 只预演发布。首次公开发布前，registry 查询可能返回 404，这不能证明包名可用或当前账号有发布权。

```sh
npm view luzzi-blockbench-mcp versions --registry=https://registry.npmjs.org/
npm publish --workspace=packages/plugin --dry-run --access public
```

可按[验证记录](validation.md)执行隔离编辑器与桌面只读测试。检查加载的插件版本、工具数量、截图和撤销。手工复查 README 在 GitHub 上的图片与相对链接。

## 正式发布时

- 审核提交清单和差异，确认工作树与待发布版本一致。推送到目标仓库，待 CI 通过后从同一提交创建对应的版本标签和 GitHub Release。附上 ZIP、单文件插件、网关和 SHA256SUMS。源码包中包含可选 Skill 和案例。
- 确认 npm 登录身份、目标 registry 和版本后，从根目录执行 `npm publish --workspace=packages/plugin --access public`。按 npm 提示完成认证。不要把凭据写入仓库。
- 在干净环境安装已发布的精确版本，检查 `--plugin-path` 和 `--http-url`，使用实际下载的插件连接客户端。确认成功后再将首页的 npm 预发布提示改为已发布安装命令。
