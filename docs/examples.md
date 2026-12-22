# MCP 调用示例

以下 JSON 是 `tools/call` 的 `params`。前六个例子可以在新工程中依次执行。先用 `list_projects` 确认目标标签。需要防止操作落在其他工程时，将新建结果中的 `project_id` 填入后续工具的 `arguments`。

## 一张两面可见的贴片

创建一个 Java 物品工程。UV 画布采用 16×16，真实贴图采用 32×32。

```json
{"name":"create_project","arguments":{"format":"java_block","name":"swatch","texture_width":16,"texture_height":16}}
```

```json
{"name":"ensure_texture","arguments":{"name":"panel.png","width":32,"height":32,"fill":"#473a32"}}
```

一次创建分组和零厚度 Cube。先关闭所有面，只启用南北面并镜像共享 UV。局部 ID 仅在本次请求内有效。预检时可在 `arguments` 添加 `"dry_run":true`，正式执行时移除。

```json
{
  "name": "apply_operations",
  "arguments": {
    "undo_label": "Create a two-sided plane",
    "operations": [
      {"op":"create_group","name":"Holder","id":"g","origin":[8,8,8]},
      {
        "op":"create_cube","id":"panel","name":"Plate","parent":"g",
        "from":[6,7,8],"to":[10,9,8],"origin":[8,8,8],"texture":null,
        "faces":{
          "north":{"texture":"panel.png","uv":[0,0,4,2]},
          "south":{"texture":"panel.png","uv":[4,0,0,2]}
        }
      }
    ]
  }
}
```

北面跨度为 8×4 真实像素。编辑同一块 UV 时，南面也会变化。

```json
{
  "name":"edit_texture",
  "arguments":{
    "texture":"panel.png",
    "edits":[{
      "face":{"cube":"Plate","face":"north"},
      "ops":[{
        "type":"grid",
        "rows":["++++++++","+######+","+######+","--------"],
        "palette":{"+":"#f2d18c","#":"#b57b45","-":"#654431"}
      }]
    }]
  }
}
```

两个有效面的局部边长均为 4×2，按当前 UV 算出的密度是 2×2。检查结果应含两个图案面、四个关闭面、无密度偏差。

```json
{"name":"analyze_texel_density","arguments":{"expected":2,"tolerance":0.05,"detail":"all"}}
```

```json
{"name":"check_model","arguments":{"profile":"minecraft","rules":{"INTERSECTION":"off","COPLANAR":"warn"}}}
```

这里应出现 `PLANE` 和 `UV_SHARED` 两条信息。再从两个方向确认贴图。正交视图按照 Blockbench 的模型坐标命名，north 在负 Z 侧。

```json
{"name":"capture_views","arguments":{"views":["north","iso"],"max_edge":512}}
```

## 局部编辑、阵列与撤销

`update` 按字段更新已有对象，`set_face` 只改指定面。对面设置 `texture:null` 会关闭面，`texture:false` 清除显式贴图分配，格式仍可能使用默认贴图。多张贴图时按名字或 UUID 指定，重名时使用 UUID。

```json
{"name":"apply_operations","arguments":{"dry_run":true,"operations":[{"op":"update","ref":"Holder","rotation":[0,0,22.5]},{"op":"set_face","ref":"Plate","face":"north","uv":[0,2,4,4],"rotation":180}]}}
```

`count` 是副本个数。`offset` 和 `rotate` 表示每一份增加的位移和角度，`pivot` 默认原点。选中组及其子项时只处理一次。几何参数采用父级空间，旋转角度单位为度。格式能否在游戏中保留组旋转需另行核对导出结果。

```json
{"name":"duplicate_elements","arguments":{"refs":["Holder"],"count":3,"rotate":[0,90,0],"pivot":[8,8,8],"dry_run":true}}
```

```json
{"name":"transform_elements","arguments":{"refs":["Plate"],"mirror":"x","pivot":[8,8,8],"translate":[1,0,0],"dry_run":true}}
```

`undo` 和 `redo` 操作编辑器当前历史。上面三次预检都不会写入历史。不要为预检调用撤销，否则会撤销更早的编辑。

## 纹理与 UV

- `get_texture` 的 `output` 取 `image`、`pixels` 或 `revision`。可以把读到的 `revision` 回传为 `edit_texture.expected_revision`。不匹配时整批写入取消。
- 像素 `rect` 是 `[x,y,width,height]`，UV 则是 `[u0,v0,u1,v1]`。面局部像素从左上角开始计数，已计入旋转和翻转。整张动画位图不传 `frame` 时覆盖所有帧，按面读写默认取当前帧。
- 支持 `pixels`、`grid`、`fill`、`rect`、`ellipse`、`line`、`replace`、`flood`、`copy`、`transform`。颜色可用 `#RRGGBB` 或 `#RRGGBBAA`，`null` 表示透明。复制的源面与目标必须属于同一张贴图且像素尺寸相同。编辑工具针对平面位图，遇到启用图层的纹理会停止。
- `get_uv_layout` 返回 UV 单位。岛列表默认每页 250 条，重叠另行限量。多贴图工程请求 `image:true` 时指定 `texture`。
- `edit_uv` 的 `pack` 会重新放置 UV，已有图案不会随 UV 搬移。默认保留未选中区域，扩容需显式 `auto_resize:true`，只支持单张静态、无图层且 UV 与像素一比一的画布。纹理过滤不会重新分配面。需要绑定时用 `assign_texture`。
- `set_project_meta` 修改共享的逐面 UV 画布时同步缩放 UV 坐标，位图不变。`resize_texture` 默认只改位图，使用最近邻采样。开启 `rescale_uvs` 时还会同步改变共享画布和逐面 UV 坐标，限单张贴图。

## 工程 JSON 与文件

```json
{"name":"get_model_json","arguments":{"codec":"project"}}
```

默认返回 `result.model`，含原生工程结构和内嵌 PNG。需要较小的结构数据时可用 `bitmaps:false`。回写时把模型对象传给 `apply_model_json` 的 `model`，`codec` 与读取时一致。默认在新标签导入，`mode:"merge"` 合并到相同格式的活动工程。导入略去编辑器会话状态、历史与外部路径，不能用来恢复整个应用环境。

```json
{"name":"get_model_json","arguments":{"codec":"java_block","bitmaps":true}}
```

Java 模型的 `result.model` 保留资源名，`result.bitmaps` 是资源名到 PNG data URL 的映射。调用 `apply_model_json` 时分别传给 `model` 和 `bitmaps`。若返回 `notes`，先核对缺失的资源。`codec:"active"` 只用于读取当前格式能编译的 JSON，二进制输出使用 `export_model`。

```json
{"name":"project_scope","arguments":{"action":"request","path":"C:/Models/Example","reason":"保存 .bbmodel 副本和 PNG"}}
```

先换成已有的本机目录，并在 Blockbench 里确认。此后 `open_project`、`save_project`、`export_model`、`texture_png` 和按路径读取的参考图只能访问授权目录。`save_project` 保存副本，`export_model` 使用指定或当前 Codec，默认拒绝覆盖同名文件。打开 Java 资源包时，目录需同时覆盖模型和对应的 textures 路径。

## 视口

```json
{"name":"capture_views","arguments":{}}
```

```json
{"name":"capture_views","arguments":{"mode":"unlit","views":["north","east","iso"],"max_edge":640}}
```

```json
{"name":"capture_views","arguments":{"slot":"gui"}}
```

```json
{"name":"capture_views","arguments":{"slot":"thirdperson_righthand"}}
```

默认视口走原生截图，保留取景和长宽比，最长边默认 768，PNG。预设正交视图共七个，见 [参数表](tools.md)。`mode:"display"` 不带槽位时截当前展示状态，传 `slot` 时可临时进入指定槽位。实际展示取景有可能裁掉模型。只有 `set_camera_angle` 用来主动改变当前相机。参考图的 `compare` 提供归一化轮廓重合率和叠图，没有通过分数。
