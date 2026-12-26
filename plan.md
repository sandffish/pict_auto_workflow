# 图像生成工作流 — 详细技术方案 (v2)

## 一、需求概述

个人开发者使用的图像生成工作流，由 Roo Code 编排，核心能力：

| 序号 | 能力 | 说明 |
|------|------|------|
| 1 | 参考图输入 | 本地路径提供 1-3 张参考图（角色/风格/姿势） |
| 2 | 角色一致性 | 基于参考图保持特征，不依赖纯文字描述 |
| 3 | 四要素可控 | 画风、角色、背景、姿势独立调整组合 |
| 4 | 迭代优化 | 单维度微调，快速对比前后效果 |
| 5 | 世界观绑定 | 自定义世界观配置文件作为默认上下文 |
| 6 | 灵活扩展 | "不确定需求节点"处理模糊/临时想法 |
| 7 | 输出纯图片 | 仅生成图片文件，不附带文案 |

---

## 二、技术栈与工具边界

```
┌─────────────────────────────────────────────────────┐
│                   Roo Code (编排层)                   │
│   接收用户指令 → 调用 DS V4 → 装配 prompt → 调图     │
└──────────┬──────────────────────┬───────────────────┘
           │                      │
           ▼                      ▼
┌──────────────────┐    ┌──────────────────────────┐
│ DeepSeek-V4-Flash│    │ 用户自建图像 API          │
│ (独立端点)        │    │ 文+图混合输入            │
│ 需求解析+prompt   │    │ 类似 Imagen2/NanoBanana │
│ DeepSeek 官方 API │    │ 支持 input_references    │
└──────────────────┘    └──────────────────────────┘
```

### 2.1 图像生成 API（用户自建）

- 端点：`https://api.apiyi.com/v1/images/edits`（gpt-image-2-all 图编辑 API）
- 协议：`multipart/form-data`（`-F` 字段传递参数，`image` 字段可重复多次传入参考图）
- 模型：`gpt-image-2-all`（必填 text 参数）
- API Key：直接写在配置文件 `api_key` 字段中
- 关键参数：`prompt`（改图/融合描述）、`image`（参考图文件，最多 3 个）、`response_format`（`b64_json` 或 `url`）
- 输出：默认返回 `b64_json`（含 `data:image/png;base64,` 前缀），可选 `url` 临时链接
- 超时：300 秒
- 这意味着架构比最初设想的更简单：**不需要双路径策略**，始终走图编辑/融合模式即可

### 2.2 DeepSeek-V4-Flash（独立配置）

- 端点：DeepSeek 官方 API（`https://api.deepseek.com/v1/chat/completions`）
- API Key：独立配置，与图像 API 分开
- 职责：
  1. **需求拆解**：将用户自然语言解析为 `{画风, 角色, 背景, 姿势}` 结构化标签
  2. **Prompt 扩写**：将标签 + 世界观上下文扩写成高质量英文 image prompt
  3. **模糊需求处理**：不确定需求节点的歧义消解和建议生成

---

## 三、项目目录结构

```
pict_auto_workflow/
├── plan.md                          # 本文件
├── config/
│   ├── worldview.json               # 世界观配置（D&D中世纪幻想为默认模板）
│   ├── image_api.json               # 图像 API 配置（端点/Key/默认参数）
│   └── ds_api.json                  # DeepSeek API 配置
├── prompts/
│   ├── system_parse.md              # DS V4 需求拆解 system prompt
│   ├── system_expand.md             # DS V4 prompt 扩写 system prompt
│   └── system_ambiguous.md          # DS V4 模糊需求处理 system prompt
├── history/
│   └── {YYYY-MM-DD}/
│       └── {character_name}/
│           ├── v001_{timestamp}.png
│           ├── v001_{timestamp}_params.json
│           ├── v002_{timestamp}.png
│           └── v002_{timestamp}_params.json
├── snapshots/
│   └── {character_name}/
│       ├── reference_image.png      # 角色参考图副本
│       └── character_snapshot.json  # 角色绑定信息
├── input/                           # 用户放置参考图的临时目录
│   └── (用户自行放置图片于此)
└── output/                          # 最新生成输出
    └── latest.png
```

---

## 四、核心流程设计

### 4.1 主流程

```mermaid
flowchart TD
    A[用户输入] --> B{输入类型判断}
    B -->|含参考图路径| C[读取参考图 base64]
    B -->|纯文本| D[无参考图标记]
    C --> E[DS V4 需求解析]
    D --> E
    E --> F[DS V4 Prompt 扩写]
    F --> G{世界观上下文?}
    G -->|有| H[注入世界观设定]
    G -->|跳过| I[直接装配]
    H --> I
    I --> J[组装图像API请求]
    C --> J
    J --> K[调用自建图像API]
    K --> L[保存图片 + 参数记录]
    L --> M[输出给用户]
```

### 4.2 统一图编辑路径

由于用户的图像 API（gpt-image-2-all）是图编辑/融合 API，所有生成统一走 `multipart/form-data` 模式：

1. 参考图以文件形式通过 `-F "image=@路径"` 传入（最多 3 张）
2. 文字 prompt 由 DS V4 扩写为英文描述
3. API 返回 `b64_json`（含 `data:image/png;base64,` 前缀），解码保存为 PNG
4. 无需"描述参考图 → 转文生图"的降级路径

---

## 五、四要素可控模型

### 5.1 数据结构

```json
{
  "style": {
    "label": "油画厚涂",
    "prompt_fragment": "oil painting impasto style, rich textures, visible brushstrokes"
  },
  "character": {
    "reference_paths": ["input/char_front.png", "input/char_side.png"],
    "snapshot_id": "knight_elara_001",
    "prompt_fragment": "female knight in silver plate armor, short auburn hair, green eyes, scar across right eyebrow"
  },
  "background": {
    "label": "古堡废墟",
    "prompt_fragment": "ancient castle ruins at twilight, overgrown with ivy, scattered stone blocks, dramatic sky"
  },
  "pose": {
    "label": "举剑",
    "prompt_fragment": "holding longsword upright with both hands, solemn oath-taking stance, cape billowing in wind"
  },
  "worldview": "dnd_medieval_fantasy"
}
```

### 5.2 独立调整策略

每次迭代只修改一个要素，其余锁定：

| 迭代版本 | 画风 | 角色 | 背景 | 姿势 |
|----------|------|------|------|------|
| v001 | 油画厚涂 | 骑士Elara | 古堡废墟 | 举剑 |
| v002 | 油画厚涂 | 骑士Elara | **龙巢** | 举剑 |
| v003 | **水墨风** | 骑士Elara | 古堡废墟 | 举剑 |
| v004 | 油画厚涂 | 骑士Elara | 古堡废墟 | **冲锋** |

> Roo Code 会话内保持上次参数，用户只需说"背景换成龙巢"即可。

---

## 六、世界观配置

默认模板为 **D&D 中世纪幻想**，详见 [`config/worldview.json`](config/worldview.json)。

世界观在每次生成时自动注入 prompt 前缀，用户可通过 `--no-worldview` 跳过。

---

## 七、不确定需求节点

为处理用户"模糊描述"或"临时想法"设计的三阶段处理：

```
用户输入："角色更有气势一点"
     │
     ▼
┌─────────────────────┐
│ 阶段1: DS V4 歧义消解 │  →  输出："你希望增强哪个方面？
│                     │       A. 姿势张力  B. 光影对比  
│ (追问用户3选1)      │       C. 构图角度"
└─────────────────────┘
     │
     ▼
┌─────────────────────┐
│ 阶段2: 建议生成     │  →  输出："基于你选的'姿势张力'，
│                     │       建议：广角低视角 + 披风展开 +
│ (DS V4 给具体方案)  │       能量粒子环绕"
└─────────────────────┘
     │
     ▼
┌─────────────────────┐
│ 阶段3: 执行生成     │  →  正常流程生成 + 对比输出
└─────────────────────┘
```

---

## 八、文件组织系统

### 8.1 生成历史命名规范

```
history/2026-05-15/knight_elara_001/
├── v001_20260515_143022_prompt.txt
├── v001_20260515_143022_params.json
├── v001_20260515_143022.png
├── v002_20260515_143512_prompt.txt
├── v002_20260515_143512_params.json
├── v002_20260515_143512.png
└── diff_v001_vs_v002.png        # 对比图（并排拼接）
```

### 8.2 角色快照

[`snapshots/{character_name}/character_snapshot.json`](snapshots/knight_elara_001/character_snapshot.json)：

```json
{
  "character_name": "骑士·Elara",
  "created_at": "2026-05-15T14:00:00Z",
  "reference_images": [
    {
      "path": "snapshots/knight_elara_001/reference_front.png",
      "role": "角色正面",
      "key_features": "绿色眼眸，右眉上方有斜向剑痕，银色及肩短发"
    },
    {
      "path": "snapshots/knight_elara_001/reference_pose.png",
      "role": "姿势参考",
      "key_features": "双手持剑直立，宣誓姿态"
    }
  ],
  "base_prompt_fragment": "female knight Elara, short silver hair, green eyes, diagonal scar above right eyebrow, silver engraved plate armor with blue cape, solemn expression",
  "worldview": "dnd_medieval_fantasy"
}
```

---

## 九、Roo Code 会话协议

### 9.1 用户指令格式（自然语言）

```
# 首次创建
"创建一个角色：骑士Elara，参考图在 input/knight_ref.png，
 画风油画厚涂，站在古堡废墟里，举剑宣誓姿态"

# 迭代微调
"背景换成龙巢"
"姿势改成冲锋"
"把画风从油画厚涂改成水墨风"

# 使用不确定需求节点
"让角色更有气势一点"      → 触发歧义消解
"我想试试不同的感觉"      → 触发歧义消解
```

### 9.2 Roo Code 内部工作步骤

1. **解析用户输入** → 调用 DS V4 识别：是新建/微调/模糊需求
2. **加载上下文** → 上次使用的四要素参数（如果在同一会话）
3. **加载世界观** → 默认注入，除非用户明确跳过
4. **读取参考图** → 从本地路径确认参考图存在
5. **调用 DS V4 扩写 prompt** → 四边形要素 → 高质量英文 prompt
6. **调用 gpt-image-2-all API** → curl multipart/form-data 传入 prompt + 参考图文件
7. **解码 b64_json 并保存** → 保存到 history，输出图片路径

---

## 十、API 配置文件

### 10.1 [`config/image_api.json`](config/image_api.json)

gpt-image-2-all 图编辑 API 配置文件：

```json
{
  "endpoint": "https://api.apiyi.com/v1/images/edits",
  "api_key": "sk-...",
  "model": "gpt-image-2-all",
  "protocol": "multipart/form-data",
  "params": {
    "model": { "type": "text", "required": true, "value": "gpt-image-2-all" },
    "prompt": { "type": "text", "required": true, "description": "改图/融合的自然语言描述" },
    "image": { "type": "file", "required": true, "multiple": true, "max": 3 },
    "response_format": { "type": "text", "required": false, "default": "b64_json", "options": ["b64_json", "url"] }
  },
  "max_reference_images": 3,
  "timeout_seconds": 300,
  "retry": { "max_attempts": 3, "delay_seconds": 5 }
}
```

### 10.2 [`config/ds_api.json`](config/ds_api.json)

```json
{
  "endpoint": "https://api.deepseek.com/v1/chat/completions",
  "api_key_env": "DEEPSEEK_API_KEY",
  "model": "deepseek-chat",
  "max_tokens": 2048,
  "temperature": 0.7
}
```

---

## 十一、关键风险与缓解

| 风险 | 影响 | 缓解措施 |
|------|------|----------|
| gpt-image-2-all API 不稳定 | 生成中断 | 自动重试（最多3次，间隔5s），中断时保留已装配的 prompt |
| DS V4 解析偏差 | 四要素标签不准 | system prompt 中提供示例 few-shot |
| 多个参考图特征冲突 | 生成结果混乱 | 优先级策略：角色 > 风格 > 姿势；角色图始终为主 |
| 单次成本过高 | 个人开发者预算 | 迭代时用 `response_format=url` 快速预览，确认后用 `b64_json` 保存 |
| 图片文件过大 | API 调用超时 | curl 设置 `--max-time 300`，大图在本地预压缩到合理尺寸 |

---

## 十二、实施步骤

| 步骤 | 产出 | 依赖 |
|------|------|------|
| 1. 创建目录结构 | 空目录骨架 | — |
| 2. 编写 worldview.json | D&D 中世纪幻想模板 | — |
| 3. 编写 API 配置文件 | image_api.json + ds_api.json | — |
| 4. 编写 DS V4 system prompt | 3 个 prompt 模板 | — |
| 5. 实现主工作流指令 | Roo Code 可执行 prompt chain | 1-4 |
| 6. 创建示例参考图 + 跑通首条链路 | 端到端验证 | 5 |
| 7. 实现迭代对比输出 | diff 图生成 | 6 |
