# 纹素密度与技术检查

两个工具都只读。分析范围是当前工程的 Group 和 Cube。Mesh、自由曲面、材质着色器和游戏内的光照、抗锯齿与 mipmap 不在计算范围内。

## 纹素密度

`analyze_texel_density` 的单位是纹素／模型单位。它沿面的两条局部边分别计算，不受截图缩放、相机透视或展示槽位影响。先调用 `{"detail":"summary"}` 可以减少上下文用量，再用 `{"detail":"issues","refs":["零件 UUID"]}` 看具体问题。限定范围后主密度也按该范围重新估计。需要与整件模型比较时，把整件的数值传入 `expected`。

### 从 UV 到纹素

1. 按 Blockbench 的几何顺序计算有符号边长。每轴为 `(to - from + 2 × inflate) × stretch`。已启用 Java `rescale` 时再计入原生网格缩放。先保留符号，用于区分反向面，求长度时才取绝对值。南北面取 X/Y，东西面取 Z/Y，上下面取 X/Z。
2. 从贴图读取实际像素宽高 W/H、有效 UV 画布 U/V、纵向动画帧数 F。位图跨度是 `(|Δu| × W/U, |Δv| × H/(F × V))`。普通贴图 F 为 1。动画默认使用当前帧，`frame` 从 0 开始，用于指定动画帧。
3. 贴图旋转 90° 或 270° 时交换跨度，分别除以两条面边长，得到 `density`。例如 32×32 位图、16×16 UV、矩形 `[0,0,1,2]`，旋转 90° 后实际跨度为 4×2 纹素。在 2×1 的面上，两轴密度都是 2。
4. `max_grid_offset` 记录四条位图边界到最近整数格线的最大距离，范围 0 到 0.5。小数边界计入 `fractional_boundaries`，单独出现时不增加 `issues`。例如 0.25 单位厚的织布机布边只跨 0.25 纹素，边界可以是小数，比例仍为 1。

### 取样与基准

| `sample` | 观测 | 默认参与主密度与差异比较 |
|---|---|---|
| `patterned` | 矩形覆盖了至少两种可区分的 RGBA 值，透明与不透明相接也算 | 是 |
| `solid` | 单一可见 RGBA 值 | 否 |
| `transparent` | 全透明。忽略透明像素隐藏的 RGB 值 | 否 |
| `unknown` | 读不到像素、超出预算、数据异常或关闭了取样 | 否 |

- 每个图案面把实际面积的一半分配给每条轴。按 `tolerance` 聚合同一尺度附近的观测，选覆盖面积最大的区间，取加权中位数。相差不超过十万分之一时，优先同一小范围内面积最大的实测值。分布保留最多 32 组原始数值。不同尺度并列且无法判定时，`dominant_density` 为 `null`。
- `expected` 可提供设计基准。默认容差 `0.05` 即 5%。`relative_error` 为 `实测 / 基准 - 1`，超出容差会标 `density_deviation`。两轴之差超过较大值乘以容差会标 `anisotropic`。没有基准时仍能识别各向异性。
- `sample:false` 时，几何和 UV 合法的所有面都参加比较，`basis` 改为 `geometry`。这适合无像素数据的技术检查，此时色板复用也可能被标出。默认排除隐藏组、隐藏 Cube、关闭面和几何面积为零的面。`include_hidden:true` 可纳入隐藏项。
- 缺图、UV 失效、越界、坍缩和帧错误独立报告。采样预算为 32 Mi 个像素访问，单张位图超过 16 Mi 像素会跳过像素解码。检查 `unknown` 和 `sample_budget_exhausted`，必要时按部件拆分。小数 UV 按实际覆盖到的像素分类，无法衡量纹样在目标距离是否可读。
- 对同朝向、共面、边线平行且确实共边的相邻面，在包含父组旋转的坐标系内比较沿接缝的格点相位。相对密度差在容差内才比较。翻转和整格平移本身不会产生相位差。结果 `seams[].offset_texels` 以纹素计，独立于 `summary.issues`。它只测沿边的格点，颜色连续性、斜接和视觉错觉仍需看图。
- `detail` 支持 `summary`、`issues`、`all`，默认返回前 120 行。用 `offset`、`limit` 和 `next_offset` 分页。面列表的分页不会缩小测量范围。接缝扫描有单独的预算和 500 条上限，留意 `seam_scan_truncated`。

## 技术检查

`check_model` 给出 `profile`、`summary`、每条规则的 `counts` 及按严重程度排序的证据 `findings`。默认一次返回 100 行。结果带 `truncated:true` 时，检查量或记录数到了上限，不能把未报告的区域视作验证完成。

`profile:"auto"` 对 Java 方块、Bedrock、GeckoLib 和 modded_entity 使用 `minecraft`，其他格式用 `generic`。也可显式选择 `solid`。用 `rules` 将任一规则设置成 `off`、`info`、`warn`、`error`。覆盖只在当前调用生效，未知代码会被拒绝。

| 规则 | Minecraft 默认 | 含义 |
|---|---|---|
| `INVALID_GEOMETRY`、`MISSING_PARENT`、`PARENT_CYCLE` | error | 坐标异常、无效父级或父链成环 |
| `INVALID_UV`、`INVALID_UV_ROTATION`、`MISSING_TEXTURE` | error | UV 数据异常、旋转角度无效或贴图引用缺失 |
| `UV_OUT_OF_BOUNDS`、`COPLANAR`、`DEGENERATE` | warn | 超出对应贴图画布、疑似重合面或无可用面的退化结构 |
| `UNASSIGNED_FACE`、`COLLAPSED_UV` | info | 启用但未分配贴图，或 UV 零面积 |
| `UV_SHARED`、`UV_PARTIAL` | info | 同一张贴图上完全复用或部分重叠的区域 |
| `PLANE`、`INVERTED`、`THIN` | info | 有可用面的零厚度 Cube、反向尺寸、非零且小于 0.5 单位的厚度 |
| `NESTED`、`OUTLINE_CANDIDATE`、`INTERSECTION` | info | 嵌套、同心且各轴都反向扩大的外壳候选、其他相交 |
| `EMPTY_GROUP` | info | 在被检查的组与方块中没有子项 |

`generic` 将平面、反向尺寸和未分配面提升为警告。`solid` 把平面与退化结构视为错误，将反向尺寸、相交和未分配面视为警告。碰撞检查采用有向包围盒与分离轴测试，跳过隐藏部件间的碰撞。相交与外壳候选只描述形状关系，不能据此推断作者意图或能量轮廓是否成立。

对应源码见 [density.ts](../packages/shared/src/pure/density.ts)、[inspect.ts](../packages/shared/src/pure/inspect.ts) 和 [Blockbench Cube 实现](https://github.com/JannisX11/blockbench/blob/v5.2.4/js/outliner/types/cube.js)。[验证记录](validation.md) 包含真实截图与测量结果。
