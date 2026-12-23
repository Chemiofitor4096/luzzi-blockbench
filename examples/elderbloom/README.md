# 古藤弩 · Elderbloom

[打开 V3 工程](models/Elderbloom-III.bbmodel) · [查看像素贴图](textures/elder-sun.png) · [查看建模方法](../../skills/mc-pixel-modeling/references/elderbloom.md)

这是一次独立 Codex 会话的三轮建模记录。用户启用了 `mc-pixel-modeling`，思考强度为中档。会话中使用本地 Python 脚本构造模型和贴图，通过 Blockbench MCP 在编辑器里检查效果。这里保留三轮原始提示词和可编辑文件，第四轮修改单列。

![古藤弩 V3，木质弩身、黄铜固定件和藤蔓绑带](previews/preview-III.png)

## 三轮对话

| V1 · 定形 | V2 · 结构 | V3 · 光影 |
|:---:|:---:|:---:|
| ![第一版](previews/preview.png) | ![第二版](previews/preview-II.png) | ![第三版](previews/preview-III.png) |
| [模型](models/Elderbloom.bbmodel) · [贴图](textures/bark.png) | [模型](models/Elderbloom-II.bbmodel) · [贴图](textures/elder-ivy.png) | [模型](models/Elderbloom-III.bbmodel) · [贴图](textures/elder-sun.png) |

**第一轮** · 1 分 32 秒

> 帮我生成一个简约风的弩，视觉上要有藤蔓和古木。

先用反曲弩臂和木质导轨确定大形。绿色绑带和少量黄铜让不同材质在远处也容易分辨。第一版的取景与后两版不同。

**第二轮** · 3 分 9 秒

> 结构有点简单，而且有深度冲突，优化一下。

补齐弩臂分叉、弩梢、双导轨、扳机护圈和镂空后托。对照[俯视图](previews/top-II.png)和[侧视图](previews/side-II.png)，检查连接、留白和遮挡。共面告警由 9 条降到 0 条。

**第三轮** · 3 分 1 秒

> 优化一下光影设计

保持结构和 UV，重画木材的暖光、绑带下的遮蔽、黄铜短高光和箭头的冷色切面。将 V2 与 V3 在同一角度切换到无光照视图，能直接比较贴图的作用。以上耗时取自本次对话截图，不能用于预测其他任务。

## 第四轮 · 后续变体

用户希望减轻前端的视觉重量，让脚蹬更锐利、连接更可信。V4 去掉面甲和中央宝石，保留木件，加入双侧连接耳与横销。菱形脚蹬独立分组，箭矢已隐藏。

[模型](models/Elderbloom-IV.bbmodel) · [贴图](textures/elder-thorn.png) · [整体](previews/preview-IV.png) · [脚蹬近景](previews/front-IV.png)

## 怎样复核

四版均为 Blockbench 自由格式，PNG 已内嵌。直接打开 `.bbmodel` 即可，无需 Python 或 MCP。没有游戏内手持配置或机械仿真验证。

| 版本 | Cube 总数（含隐藏） | 共面告警 | 每模型单位纹素 | 贴图尺寸 |
|---|---:|---:|---:|---:|
| V1 | 31 | 9 | 2 | 256 × 256 |
| V2 | 73 | 0 | 2 | 256 × 256 |
| V3 | 73 | 0 | 2 | 256 × 256 |
| V4 | 75 | 0 | 2 | 256 × 256 |

在仓库根目录安装依赖并构建后，运行 `npm run check:example`。脚本调用共享分析库的 `generic` 检查和 `sample: false` 几何密度计算，核对每版的分组引用、有效面数及内嵌 PNG 与独立文件的一致性，并对比 V2、V3 的元素和大纲。零共面告警无法排除所有视角的闪烁。技术检查也不评判风格。

作为新会话的对照样本时，先只给三条提示，逐轮保存输出，最后再看这里的成品。记录工具版本、是否提供参考、是否人工调整和相同视角的截图。重点比较轮廓、材质和问题修复，Cube 数量仅供参考。

另在[隔离编辑器](../../docs/validation.md)中对 V3 做了真实位图采样。438 个有效面包括 346 个图案面和 92 个纯色面，主密度为 2，未检出密度或接缝问题。

## 可选 · 重建资产

复制 [source](source) 中五个脚本到空目录，在该目录的 Python 环境中依次运行以下命令。脚本会写入当前目录并覆盖同名生成文件。验证环境使用 NumPy 2.5.4 和 Pillow 13.0.0。

```sh
python -m pip install numpy pillow
python build.py
python build_v2.py
python sunlight.py
python thorn.py
```

每次生成新的 UUID。预览来自编辑器，脚本只生成工程与贴图。`verify.py` 用于构造阶段的辅助检查，表中的共面数据由仓库分析库复核。
