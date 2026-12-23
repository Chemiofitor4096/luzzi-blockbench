# Minecraft 像素建模 Skill

[mc-pixel-modeling](mc-pixel-modeling/SKILL.md) 是可选的建模指南，包含纹素判断、几何案例、材质高光、风格取舍和预览方法。它通过客户端调用已连接的 MCP，插件本身也可单独使用。

## 在 Codex 中使用

将整个 `mc-pixel-modeling` 目录复制到 `$CODEX_HOME/skills/`，默认位置为 `~/.codex/skills/`。保留 `agents` 与 `references`。已有同名本地版本时先比较改动，避免覆盖个人案例。重新开始会话后可直接发送以下提示。

> $mc-pixel-modeling 帮我生成一个简约风的弩，视觉上要有藤蔓和古木。

> $mc-pixel-modeling 检查当前模型的纹素密度和接缝，截正面与斜视图，只做评审。

## 内容边界

本目录保留可独立使用的文字案例。第三方模型的完整 JSON、个人研究快照和聊天记录不随仓库分发。可编辑的[古藤弩](../examples/elderbloom/README.md)另存于示例目录。桌面 ZIP 和 npm 包均不安装此 Skill。
