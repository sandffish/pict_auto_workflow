import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import { expandPrompt, generateImage } from '../services/api';
import { saveGeneratedAsset } from '../services/assetSaver';
import { compressDataUrl } from '../services/imageUtils';
import { useLogStore } from './workflowStore';
import { useGalleryStore } from './galleryStore';
import { EXPAND_STYLES } from '../constants/expandStyles';

// ===== 类型 =====

export type TaskStatus = 'editing' | 'running' | 'completed' | 'failed';

export interface TaskReferenceImage {
  id: string;
  fileName: string;
  dataUrl: string;
}

export interface Task {
  id: string;
  title: string;
  // 用户输入的原始需求
  rawRequest: string;
  // 扩写后实际用于生成的完整提示词
  prompt: string;
  status: TaskStatus;
  // running 子阶段
  phase: 'expanding' | 'generating' | null;
  error?: string;

  expandEnabled: boolean;
  styleId: string;

  referenceImages: TaskReferenceImage[];

  // 最新生成结果（全尺寸，仅内存）
  resultDataUrl?: string;
  // 压缩缩略图（侧栏/历史持久化用）
  thumbDataUrl?: string;

  createdAt: string;
  updatedAt: string;
}

function makeTitle(rawRequest: string): string {
  const t = rawRequest.trim().replace(/\s+/g, ' ');
  return t.length > 24 ? `${t.slice(0, 24)}…` : t || '新任务';
}

function nowIso(): string {
  return new Date().toISOString();
}

interface TaskState {
  tasks: Task[]; // 新建在前
  activeTaskId: string | null;

  createTask: () => string;
  selectTask: (id: string) => void;
  deleteTask: (id: string) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;

  startTask: (id: string) => Promise<void>;
}

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  activeTaskId: null,

  createTask: () => {
    const id = uuidv4();
    const task: Task = {
      id,
      title: '新任务',
      rawRequest: '',
      prompt: '',
      status: 'editing',
      phase: null,
      expandEnabled: true,
      styleId: 'auto',
      referenceImages: [],
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    set((s) => ({ tasks: [task, ...s.tasks], activeTaskId: id }));
    return id;
  },

  selectTask: (id) => set({ activeTaskId: id }),

  deleteTask: (id) =>
    set((s) => {
      if (s.tasks.find((t) => t.id === id)?.status === 'running') return s;
      const tasks = s.tasks.filter((t) => t.id !== id);
      const activeTaskId =
        s.activeTaskId === id ? tasks[0]?.id ?? null : s.activeTaskId;
      return { tasks, activeTaskId };
    }),

  updateTask: (id, updates) =>
    set((s) => ({
      tasks: s.tasks.map((t) =>
        t.id === id ? { ...t, ...updates, updatedAt: nowIso() } : t
      ),
    })),

  // ---- 执行生成管线（可多任务并行） ----
  startTask: async (id) => {
    const snapshot = get().tasks.find((t) => t.id === id);
    if (!snapshot || snapshot.status === 'running') return;

    const requestText = snapshot.rawRequest.trim();
    if (!requestText) return;

    const addLog = useLogStore.getState().addLog;
    const patch = (updates: Partial<Task>) => get().updateTask(id, updates);

    const style =
      EXPAND_STYLES.find((st) => st.id === snapshot.styleId) ?? EXPAND_STYLES[0];

    patch({
      status: 'running',
      phase: snapshot.expandEnabled ? 'expanding' : 'generating',
      error: undefined,
      prompt: '',
      resultDataUrl: undefined,
      thumbDataUrl: undefined,
      title: makeTitle(requestText),
    });

    addLog({
      level: 'info',
      nodeId: null,
      nodeName: `任务 ${makeTitle(requestText)}`,
      message: `开始生成（${snapshot.expandEnabled ? `扩写风格: ${style.label}` : '直接生成'}，参考图 ${snapshot.referenceImages.length} 张）`,
    });

    try {
      // 1. 提示词扩写（可选）
      let finalPrompt = requestText;
      if (snapshot.expandEnabled) {
        patch({ phase: 'expanding' });
        try {
          finalPrompt = await expandPrompt({
            systemPrompt: style.systemPrompt,
            userMessage: requestText,
          });
          addLog({
            level: 'success',
            nodeId: null,
            nodeName: '提示词扩写',
            message: `扩写完成（${style.label}）`,
            detail: `原始: ${requestText}\n\n扩写后:\n${finalPrompt}`,
          });
        } catch (err) {
          addLog({
            level: 'warn',
            nodeId: null,
            nodeName: '提示词扩写',
            message: `扩写失败，使用原始描述继续: ${String(err)}`,
          });
        }
      }

      // 2. 图像生成（api.ts 按是否有参考图自动分流 edits / generations 端点）
      patch({ prompt: finalPrompt, phase: 'generating' });
      addLog({
        level: 'info',
        nodeId: null,
        nodeName: '图像生成',
        message:
          snapshot.referenceImages.length > 0
            ? `图编辑模式：调用 /images/edits (${snapshot.referenceImages.length} 张参考图)`
            : '文生图模式：调用 /images/generations',
      });

      const apiResponse = await generateImage({
        prompt: finalPrompt,
        referenceImages: snapshot.referenceImages.map((img) => ({
          dataUrl: img.dataUrl,
          fileName: img.fileName,
        })),
        responseFormat: 'b64_json',
      });

      const rawB64 = apiResponse.data[0]?.b64_json;
      if (!rawB64) throw new Error('API 返回数据中无 b64_json 字段');
      const b64 = rawB64.startsWith('data:') ? rawB64 : `data:image/png;base64,${rawB64}`;

      // 3. 压缩缩略图并写入历史记录
      const thumb = await compressDataUrl(b64);
      patch({ status: 'completed', phase: null, resultDataUrl: b64, thumbDataUrl: thumb });

      useGalleryStore.getState().addHistory({
        id: `task-${id}-${Date.now()}`,
        imageDataUrl: thumb,
        prompt: finalPrompt,
        rawRequest: requestText,
        styleId: snapshot.expandEnabled ? style.id : null,
        styleLabel: snapshot.expandEnabled ? style.label : null,
        timestamp: nowIso(),
      });

      // 4. 原图 + 同名提示词 txt 自动归档到项目根目录 assests/
      const saved = await saveGeneratedAsset(b64, finalPrompt, requestText);
      addLog({
        level: saved ? 'success' : 'warn',
        nodeId: null,
        nodeName: '自动归档',
        message: saved
          ? `已保存 assests/${saved.image}${saved.prompt ? ` + ${saved.prompt}` : ''}`
          : '未能写入 assests 目录（需通过 npm run dev / vite preview 启动）',
      });

      addLog({
        level: 'success',
        nodeId: null,
        nodeName: `任务 ${makeTitle(requestText)}`,
        message: '生成完成，已存入历史',
      });
    } catch (err) {
      patch({
        status: 'failed',
        phase: null,
        error: err instanceof Error ? err.message : String(err),
      });
      addLog({
        level: 'error',
        nodeId: null,
        nodeName: `任务 ${makeTitle(requestText)}`,
        message: `生成失败: ${String(err)}`,
        detail: err instanceof Error ? err.stack : undefined,
      });
    }
  },
}));
