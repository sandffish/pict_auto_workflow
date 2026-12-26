# 前端工作台 — 技术方案

## 一、需求概述

为现有图像生成工作流构建一个**可视化节点管理前端**，当前为线性串联，预留 ComfyUI 式节点图架构扩展空间。

### 核心功能

| 编号 | 功能 | 说明 |
|------|------|------|
| F1 | 节点管理 | 查看/创建/删除/重排工作流处理节点 |
| F2 | 提示词编辑 | 每个节点独立编辑 system prompt 模板，实时预览 |
| F3 | 参考图上传 | 上传本地图片到 input/ 目录，绑定到节点 |
| F4 | 生成监视 | 查看每个节点产出的中间/最终图片 |
| F5 | 架构预留 | 数据模型 + UI 框架原生支持未来节点图 |

---

## 二、技术栈选型

| 层级 | 选择 | 理由 |
|------|------|------|
| 框架 | **React 18 + TypeScript** | 组件化，生态最大，React Flow 天然兼容 |
| 构建 | **Vite 5** | 秒级 HMR，零配置 TypeScript |
| 状态管理 | **Zustand** | 极轻量（<1KB），API 简洁，适合中等复杂度 |
| 样式 | **Tailwind CSS 3** | 原子化，快速构建，暗色模式内置 |
| 节点图（未来） | **React Flow** | ComfyUI 同款底层库，节点/连线/画布开箱即用 |
| 文件系统 | **File System Access API** | 浏览器原生读写本地文件 |
| 图标 | **Lucide React** | 轻量图标库，Tree-shakable |

### 为什么选这个组合

- **React Flow** 是 ComfyUI 使用的底层库（`@xyflow/react`），选它就是为未来节点图铺路
- **Zustand** 的 store 模型天然适合"节点列表 → 选中节点 → 编辑面板"的数据流
- **Tailwind** 让你作为个人开发者快速出 UI，不需要手写 CSS
- **File System Access API** 让前端可以直接读写 `prompts/*.md`、`history/*.png`，无需后端服务

---

## 三、项目结构

```
pict_auto_workflow/
├── frontend/                          # 新增：前端项目
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── tailwind.config.js
│   ├── index.html
│   ├── public/
│   │   └── favicon.svg
│   └── src/
│       ├── main.tsx                   # 入口
│       ├── App.tsx                    # 根组件
│       ├── store/
│       │   ├── workflowStore.ts       # 工作流状态（Zustand）
│       │   └── uiStore.ts            # UI 状态（面板开关/选中节点）
│       ├── types/
│       │   └── index.ts              # 所有 TypeScript 类型定义
│       ├── components/
│       │   ├── layout/
│       │   │   ├── AppShell.tsx       # 整体布局（三栏）
│       │   │   ├── Header.tsx         # 顶部栏
│       │   │   └── Sidebar.tsx        # 左侧节点列表
│       │   ├── nodes/
│       │   │   ├── NodeList.tsx       # 节点列表面板
│       │   │   ├── NodeCard.tsx       # 单个节点卡片
│       │   │   ├── NodeEditor.tsx     # 节点编辑器（中间主区域）
│       │   │   └── NodeCreateDialog.tsx # 创建节点对话框
│       │   ├── prompt/
│       │   │   ├── PromptEditor.tsx   # 提示词文本编辑器
│       │   │   └── PromptPreview.tsx  # 提示词预览（渲染变量）
│       │   ├── images/
│       │   │   ├── ImageUploader.tsx  # 参考图上传
│       │   │   ├── ImageGallery.tsx   # 图片画廊（监视输出）
│       │   │   └── ImageCompare.tsx   # 并排对比组件
│       │   └── shared/
│       │       ├── Button.tsx
│       │       ├── Dialog.tsx
│       │       ├── Tabs.tsx
│       │       └── Badge.tsx
│       ├── services/
│       │   ├── fileSystem.ts         # File System Access API 封装
│       │   ├── configLoader.ts       # 读取 config/*.json
│       │   └── historyScanner.ts     # 扫描 history/ 目录
│       └── utils/
│           ├── prompt.ts             # 提示词变量替换
│           └── path.ts               # 路径工具函数
├── config/                            # 已有
├── prompts/                           # 已有（前端直接读写）
├── history/                           # 已有（前端直接扫描显示）
├── input/                             # 已有（前端上传目标）
├── output/                            # 已有
├── snapshots/                         # 已有
├── plan.md                            # 已有
├── workflow.md                        # 已有
└── frontend_plan.md                   # 本文件（你正在读）
```

---

## 四、数据模型

### 4.1 TypeScript 类型定义 ([`types/index.ts`](frontend/src/types/index.ts))

```typescript
// ===== 节点定义 =====

type NodeType = 'input' | 'parse' | 'expand' | 'generate' | 'output' | 'custom';

interface WorkflowNode {
  id: string;                    // UUID
  type: NodeType;
  name: string;                  // 显示名称
  description: string;           // 简短说明
  promptTemplate: string;        // System prompt / 提示词模板
  promptFilePath: string | null; // 关联的 prompts/*.md 文件路径
  referenceImages: ReferenceImage[];
  // 未来节点图预留
  position: { x: number; y: number };
  inputs: string[];              // 父节点 ID 列表（当前只有一个）
  outputs: string[];             // 子节点 ID 列表（当前只有一个）
  enabled: boolean;
}

// ===== 参考图 =====

interface ReferenceImage {
  id: string;
  fileName: string;
  localPath: string;             // 相对于项目根目录
  role: 'character' | 'style' | 'pose' | 'reference';
  dataUrl: string | null;        // 缩略图 base64
}

// ===== 生成结果 =====

interface GenerationResult {
  id: string;
  nodeId: string;
  version: number;
  timestamp: string;
  prompt: string;
  imagePath: string;             // history/.../*.png
  params: Record<string, unknown>;
}

// ===== 工作流 =====

interface Workflow {
  id: string;
  name: string;
  nodes: WorkflowNode[];
  worldview: WorldviewConfig | null;
}

interface WorldviewConfig {
  name: string;
  description: string;
  visualRules: Record<string, string>;
  promptPrefix: string;
}

// ===== 节点类型元数据 =====

const NODE_TYPE_META: Record<NodeType, {
  label: string;
  icon: string;
  color: string;
  defaultPromptFile: string | null;
}> = {
  'input':    { label: '输入',    icon: 'ImagePlus',   color: 'emerald',  defaultPromptFile: null },
  'parse':    { label: '需求解析', icon: 'Brain',       color: 'blue',     defaultPromptFile: 'prompts/system_parse.md' },
  'expand':   { label: '提示词扩写', icon: 'Wand2',    color: 'violet',   defaultPromptFile: 'prompts/system_expand.md' },
  'generate': { label: '图像生成', icon: 'Sparkles',    color: 'amber',    defaultPromptFile: null },
  'output':   { label: '输出',    icon: 'ImageDown',   color: 'rose',     defaultPromptFile: null },
  'custom':   { label: '自定义',  icon: 'Puzzle',      color: 'slate',    defaultPromptFile: null },
};
```

### 4.2 Zustand Store ([`store/workflowStore.ts`](frontend/src/store/workflowStore.ts))

```
workflowStore:
  workflow: Workflow
  selectedNodeId: string | null
  
  // Actions
  selectNode(id: string)
  createNode(type: NodeType, afterNodeId?: string)
  deleteNode(id: string)
  updateNodePrompt(id: string, template: string)
  addReferenceImage(nodeId: string, image: ReferenceImage)
  removeReferenceImage(nodeId: string, imageId: string)
  reorderNodes(fromIndex: number, toIndex: number)
  loadWorkflow()          // 从 config + prompts 目录初始化
  savePromptToFile(id: string)  // 回写 prompts/*.md
  scanHistory()           // 扫描 history/ 获取生成结果
  getNodeResults(nodeId: string): GenerationResult[]
```

---

## 五、UI 布局设计

### 5.1 整体布局（三栏）

```
┌──────────────────────────────────────────────────────┐
│  Header：工作流名称 | 保存状态 | 运行按钮              │
├────────────┬───────────────────────────┬──────────────┤
│            │                          │              │
│  节点列表  │     节点编辑器             │   输出监视    │
│  (200px)  │     (flex-1)              │  (320px)     │
│            │                          │              │
│ ┌────────┐ │  ┌────────────────────┐  │ ┌──────────┐ │
│ │ 📥 输入 │ │  │ [需求解析]          │  │ │ v001.png │ │
│ │ 🧠 解析 │ │  │                    │  │ │ v002.png │ │
│ │ ✨ 扩写 │ │  │ System Prompt:     │  │ │ v003.png │ │
│ │ 🎨 生成 │ │  │ ┌────────────────┐ │  │ │          │ │
│ │ 📤 输出 │ │  │ │ 你是一个图像... │ │  │ │ [对比]   │ │
│ │         │ │  │ │                │ │  │ │          │ │
│ │ [+新建] │ │  │ └────────────────┘ │  │ └──────────┘ │
│ └────────┘ │  │                    │  │              │
│            │  │ 参考图:            │  │              │
│            │  │ [📷] [📷] [+上传]  │  │              │
│            │  └────────────────────┘  │              │
├────────────┴───────────────────────────┴──────────────┤
│  状态栏：上次生成 14:30 | 角色：骑士Elara | v003      │
└──────────────────────────────────────────────────────┘
```

### 5.2 视图模式（预留）

当前默认 **列表模式**（左侧线性节点列表），未来通过 React Flow 切换为 **画布模式**：

```
列表模式（当前）                    画布模式（未来 React Flow）
┌────┐                             ┌──────────────────┐
│ 📥  │──→  🧠  ──→  ✨  ──→  🎨   │  [📥]→[🧠]→[✨]  │
└────┘                             │         ↓        │
                                   │        [🎨]      │
                                   └──────────────────┘
```

---

## 六、核心功能流程

### 6.1 初始化流程

```mermaid
flowchart TD
    A[打开前端] --> B[File System Access API 请求目录权限]
    B --> C{权限授予?}
    C -->|是| D[读取 config/ds_api.json]
    C -->|否| E[显示手动选择目录按钮]
    D --> F[读取 config/worldview.json]
    F --> G[扫描 prompts/ 目录]
    G --> H[扫描 history/ 目录]
    H --> I[根据已有文件重建节点列表]
    I --> J[扫描 input/ 目录加载参考图]
    J --> K[渲染 UI]
```

### 6.2 编辑提示词流程

```mermaid
flowchart TD
    A[用户点击节点] --> B[加载 promptTemplate 到编辑器]
    B --> C[用户编辑文本]
    C --> D{自动保存?}
    D -->|失焦3秒后| E[调用 File System Access API 写回 prompts/*.md]
    D -->|手动 Ctrl+S| E
    E --> F[更新 store 中 promptTemplate]
    F --> G[状态栏显示"已保存"]
```

### 6.3 上传参考图流程

```mermaid
flowchart TD
    A[点击节点编辑器中"上传参考图"] --> B[浏览器文件选择器]
    B --> C[读取图片文件]
    C --> D[生成缩略图 dataUrl]
    D --> E[File System Access API 复制到 input/ 目录]
    E --> F[更新节点 referenceImages 列表]
    F --> G[缩略图显示在节点编辑器]
```

### 6.4 输出监视流程

```mermaid
flowchart TD
    A[用户点击节点] --> B[右侧面板切换为该节点的输出]
    B --> C[scanner 读取 history/{date}/{character}/ 下所有图片]
    C --> D[按版本排序展示缩略图]
    D --> E{用户选择操作}
    E -->|点击缩略图| F[大图预览]
    E -->|选择两个版本| G[并排对比 ImageCompare]
    E -->|点击刷新| C
```

---

## 七、与现有系统的桥接

### 7.1 文件映射

| 前端操作 | 对应的文件系统操作 |
|----------|-------------------|
| 编辑"需求解析"节点 prompt | 读写 [`prompts/system_parse.md`](prompts/system_parse.md) |
| 编辑"提示词扩写"节点 prompt | 读写 [`prompts/system_expand.md`](prompts/system_expand.md) |
| 编辑"模糊需求"节点 prompt | 读写 [`prompts/system_ambiguous.md`](prompts/system_ambiguous.md) |
| 创建自定义节点 | 创建 `prompts/custom_{id}.md` |
| 上传参考图 | 复制到 `input/` 目录 |
| 查看生成结果 | 扫描 `history/{date}/{character}/` |
| 修改世界观 | 读写 [`config/worldview.json`](config/worldview.json) |

### 7.2 不影响 Roo Code 工作流

前端 **只读写文件**，不替代 Roo Code 的编排逻辑。两者的协作模式：

```
前端                           Roo Code
─────                          ────────
编辑 prompts/*.md   ──读取──→  workflow.md Step 4/7
上传 input/*.png    ──读取──→  workflow.md Step 3
读取 history/*.png  ←──写入──  workflow.md Step 9
```

---

## 八、未来节点图架构预留

### 8.1 数据结构已就绪

当前数据模型中已包含未来节点图所需字段：

```typescript
interface WorkflowNode {
  position: { x: number; y: number };  // 画布坐标
  inputs: string[];                     // 多父节点支持
  outputs: string[];                    // 多子节点支持
}
```

当前 UI 将它们序列化为线性列表，切换到画布模式时只需渲染为 React Flow 的节点+边。

### 8.2 React Flow 集成路径

切换到画布模式时：

1. WorkflowNode → React Flow `Node` 类型
2. inputs/outputs → React Flow `Edge` 类型（`{ source, target }`）
3. 每个节点类型对应自定义 React Flow Node 组件
4. 连线操作自动更新 inputs/outputs 数组

当前代码结构兼容，只需添加 `WorkflowCanvas.tsx` 组件切换。

### 8.3 节点扩展

`custom` 类型允许用户创建任意新节点。未来可扩展：

- **条件分支**：根据解析结果选择不同 prompt 路径
- **多图融合**：多张参考图分别处理后合并
- **后处理**：超分辨率、风格迁移、背景替换
- **外部调用**：调用其他 API（如 ControlNet、IP-Adapter）

---

## 九、实施步骤

| 步骤 | 产出 | 依赖 |
|------|------|------|
| 1. 初始化 Vite + React + TS 项目 | [`frontend/package.json`](frontend/package.json) | — |
| 2. 安装依赖（Zustand/Tailwind/Lucide/React Flow） | `node_modules` | 1 |
| 3. 创建 types/index.ts | 所有类型定义 | 1 |
| 4. 创建 store/workflowStore.ts | Zustand store + actions | 3 |
| 5. 创建 services/fileSystem.ts | File System Access API 封装 | — |
| 6. 创建 services/historyScanner.ts | history 目录扫描 | 5 |
| 7. 创建 AppShell + Header + Sidebar 布局组件 | 三栏骨架 | 2 |
| 8. 创建 NodeList + NodeCard 组件 | 左侧节点列表面板 | 7 |
| 9. 创建 NodeEditor + PromptEditor | 中间编辑区 | 4 |
| 10. 创建 ImageUploader + ImageGallery | 参考图 + 输出监视 | 6 |
| 11. 创建 NodeCreateDialog | 新建节点对话框 | 4 |
| 12. 初始化逻辑（加载已有 prompt + 重建节点） | 端到端可运行 | 全上 |
| 13. 测试：编辑 prompt → 写回文件 → Roo Code 验证 | 桥接验证 | 12 |

---

## 十、关键设计决策

| 决策 | 选择 | 原因 |
|------|------|------|
| 无后端 | 纯前端 + File System Access API | 个人工具不需要服务器，零运维 |
| 文件即真实数据源 | 读写 `prompts/*.md` 和 `config/*.json` | 前端只做可视化，Roo Code 直接读文件，不存在数据同步问题 |
| 双模式预留 | 列表模式（当前）+ 画布模式（未来） | React Flow 的 node/edge 模型与当前数据结构完全兼容 |
| 不替代 Roo Code | 前端只管理配置+监视输出 | 单一职责，降低复杂度 |
