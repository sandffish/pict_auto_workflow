// ===== 节点类型 =====

export type NodeType = 'input' | 'parse' | 'expand' | 'generate' | 'output' | 'custom';

export interface WorkflowNode {
  id: string;
  type: NodeType;
  name: string;
  description: string;
  promptTemplate: string;
  promptFilePath: string | null;
  referenceImages: ReferenceImage[];
  // 未来节点图预留
  position: { x: number; y: number };
  inputs: string[];
  outputs: string[];
  enabled: boolean;
}

// ===== 工作流模式 =====

export type WorkflowMode = 'simple';

export const WORKFLOW_MODE_META: Record<WorkflowMode, {
  label: string;
  description: string;
}> = {
  simple: { label: '简单需求模式', description: '需求 → 扩写 → 输出，快速出图' },
};

// ===== 参考图 =====

export interface ReferenceImage {
  id: string;
  fileName: string;
  localPath: string;
  role: 'character' | 'style' | 'pose' | 'reference';
  dataUrl: string | null;
}

// ===== 生成结果 =====

export interface GenerationResult {
  id: string;
  nodeId: string;
  version: number;
  timestamp: string;
  prompt: string;
  imagePath: string;
  dataUrl?: string;
  params: Record<string, unknown>;
}

// ===== 工作流 =====

export interface Workflow {
  id: string;
  name: string;
  mode: WorkflowMode;
  nodes: WorkflowNode[];
  worldview: WorldviewConfig | null;
}

export interface WorldviewConfig {
  name: string;
  description: string;
  visualRules: Record<string, string>;
  promptPrefix: string;
}

// ===== 当前四要素参数 =====

export interface FourElementParams {
  style: { label: string | null; promptFragment: string | null };
  character: { name: string | null; promptFragment: string | null };
  background: { label: string | null; promptFragment: string | null };
  pose: { label: string | null; promptFragment: string | null };
}

// ===== 节点类型元数据 =====

export const NODE_TYPE_META: Record<NodeType, {
  label: string;
  icon: string;
  color: string;
  defaultPromptFile: string | null;
}> = {
  input:    { label: '输入',      icon: 'ImagePlus',  color: 'emerald',  defaultPromptFile: null },
  parse:    { label: '需求解析',   icon: 'Brain',      color: 'blue',     defaultPromptFile: 'prompts/system_parse.md' },
  expand:   { label: '提示词扩写', icon: 'Wand2',      color: 'violet',   defaultPromptFile: 'prompts/system_expand.md' },
  generate: { label: '图像生成',   icon: 'Sparkles',   color: 'amber',    defaultPromptFile: null },
  output:   { label: '输出',      icon: 'ImageDown',  color: 'rose',     defaultPromptFile: null },
  custom:   { label: '自定义',    icon: 'Puzzle',     color: 'slate',    defaultPromptFile: null },
};

// ===== 运行日志 =====

export type LogLevel = 'info' | 'warn' | 'error' | 'success';

export interface LogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  nodeId: string | null;
  nodeName: string;
  message: string;
  detail?: string; // 详细内容（JSON 或长文本）
}

// ===== UI 状态 =====

export type ViewMode = 'list' | 'canvas';

export interface UIState {
  viewMode: ViewMode;
  selectedNodeId: string | null;
  sidebarOpen: boolean;
  monitorOpen: boolean;
  darkMode: boolean;
}
