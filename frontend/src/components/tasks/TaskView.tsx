import React, { useRef, useState } from 'react';
import {
  ImagePlus,
  Trash2,
  Sparkles,
  Loader2,
  Wand2,
  Check,
  Star,
  RotateCw,
  AlertCircle,
  MessageSquarePlus,
} from 'lucide-react';
import { useTaskStore } from '../../store/taskStore';
import type { Task } from '../../store/taskStore';
import { useLogStore } from '../../store/workflowStore';
import { useGalleryStore } from '../../store/galleryStore';
import type { GalleryItem } from '../../store/galleryStore';
import { EXPAND_STYLES } from '../../constants/expandStyles';
import { ImagePreview } from '../shared/ImagePreview';

// ===== 空状态（无选中任务） =====

function EmptyState() {
  const createTask = useTaskStore((s) => s.createTask);
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-3 text-surface-500">
      <MessageSquarePlus size={32} />
      <p className="text-sm">尚未选择任务</p>
      <button
        onClick={() => createTask()}
        className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-violet-600 hover:bg-violet-500 text-white transition-colors"
      >
        <MessageSquarePlus size={14} />
        新建对话窗口
      </button>
    </div>
  );
}

// ===== 参考图缩略图 =====

function RefThumb({ task, img }: { task: Task; img: { id: string; dataUrl: string; fileName: string } }) {
  const updateTask = useTaskStore((s) => s.updateTask);
  return (
    <div className="group relative w-16 h-16 rounded-lg overflow-hidden border border-surface-600 bg-surface-900 shrink-0">
      <img src={img.dataUrl} alt={img.fileName} className="w-full h-full object-cover" />
      <button
        onClick={() =>
          updateTask(task.id, {
            referenceImages: task.referenceImages.filter((i) => i.id !== img.id),
          })
        }
        disabled={task.status === 'running'}
        className="absolute top-1 right-1 p-0.5 rounded bg-red-500/80 text-white opacity-0 group-hover:opacity-100 transition-opacity disabled:cursor-not-allowed"
        title="移除"
      >
        <Trash2 size={12} />
      </button>
    </div>
  );
}

// ===== 任务视图 =====

export function TaskView() {
  const tasks = useTaskStore((s) => s.tasks);
  const activeTaskId = useTaskStore((s) => s.activeTaskId);
  const updateTask = useTaskStore((s) => s.updateTask);
  const startTask = useTaskStore((s) => s.startTask);
  const addLog = useLogStore((s) => s.addLog);

  const task = tasks.find((t) => t.id === activeTaskId);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(false);
  const favId = task ? `fav-task-${task.id}` : '';
  const favorites = useGalleryStore((s) => s.favorites);
  const toggleFavorite = useGalleryStore((s) => s.toggleFavorite);
  const favorited = favorites.some((f) => f.id === favId);

  if (!task) return <EmptyState />;

  const style = EXPAND_STYLES.find((s) => s.id === task.styleId) ?? EXPAND_STYLES[0];
  const running = task.status === 'running';

  // 编辑输入时，已完成/失败的任务回到编辑中状态
  const edit = (updates: Partial<Task>) => {
    if (running) return;
    updateTask(task.id, { ...updates, status: 'editing' });
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    for (const file of Array.from(files)) {
      if (task.referenceImages.length >= 3) break;
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
      edit({
        referenceImages: [
          ...task.referenceImages,
          { id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, fileName: file.name, dataUrl },
        ],
      });
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFavorite = () => {
    const item: GalleryItem = {
      id: favId,
      imageDataUrl: task.thumbDataUrl ?? task.resultDataUrl ?? '',
      prompt: task.prompt || task.rawRequest,
      rawRequest: task.rawRequest,
      styleId: task.expandEnabled ? style.id : null,
      styleLabel: task.expandEnabled ? style.label : null,
      timestamp: task.updatedAt,
    };
    const added = toggleFavorite(item);
    addLog({
      level: 'info',
      nodeId: null,
      nodeName: '收藏',
      message: added ? '已收藏当前任务结果' : '已取消收藏',
    });
  };

  return (
    <div className="flex-1 overflow-y-auto px-6 py-6">
      <div className="max-w-3xl w-full mx-auto flex flex-col gap-4">
        {/* 标题行 */}
        <div className="flex items-center justify-between">
          <h1 className="text-base font-semibold text-surface-100 truncate">{task.title}</h1>
          {task.resultDataUrl && !running && (
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleFavorite}
                className={`flex items-center gap-1 px-2.5 py-1 text-[11px] rounded-lg border transition-colors ${
                  favorited
                    ? 'border-amber-400 bg-amber-500/10 text-amber-600'
                    : 'border-surface-600 bg-surface-800 text-surface-400 hover:text-amber-500'
                }`}
                title={favorited ? '取消收藏' : '收藏图片与提示词'}
              >
                <Star size={12} fill={favorited ? 'currentColor' : 'none'} />
                {favorited ? '已收藏' : '收藏'}
              </button>
              <button
                onClick={() => startTask(task.id)}
                className="flex items-center gap-1 px-2.5 py-1 text-[11px] rounded-lg border border-surface-600 bg-surface-800 text-surface-300 hover:border-violet-400 hover:text-violet-500 transition-colors"
                title="使用当前设置重新生成"
              >
                <RotateCw size={12} />
                重新生成
              </button>
            </div>
          )}
        </div>

        {/* 输入卡片 */}
        <div className="rounded-2xl border border-surface-600 bg-surface-800 shadow-md shadow-black/5 overflow-hidden">
          <textarea
            value={task.rawRequest}
            onChange={(e) => edit({ rawRequest: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) startTask(task.id);
            }}
            placeholder="描述你想要的图片，例如：一位银甲骑士站在古堡废墟中，举剑宣誓，黄昏光线..."
            className="w-full bg-transparent px-4 py-3.5 text-sm text-surface-100 leading-relaxed resize-none focus:outline-none placeholder:text-surface-500 min-h-[96px]"
            spellCheck={false}
            disabled={running}
          />

          {/* 参考图 */}
          {task.referenceImages.length > 0 && (
            <div className="flex gap-2 flex-wrap px-4 pb-2">
              {task.referenceImages.map((img) => (
                <RefThumb key={img.id} task={task} img={img} />
              ))}
            </div>
          )}

          {/* 底部操作栏 */}
          <div className="flex items-center gap-2 px-3 py-2.5 border-t border-surface-700 bg-surface-900/60">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              onChange={handleFileSelect}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={task.referenceImages.length >= 3 || running}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-surface-600 bg-surface-800 text-surface-300 hover:border-violet-400 hover:text-violet-500 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              title={
                task.referenceImages.length >= 3
                  ? '最多 3 张参考图'
                  : '上传参考图（有参考图时走图编辑端点）'
              }
            >
              <ImagePlus size={14} />
              参考图{task.referenceImages.length > 0 ? ` (${task.referenceImages.length}/3)` : ''}
            </button>

            <button
              onClick={() => edit({ expandEnabled: !task.expandEnabled })}
              disabled={running}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border transition-colors disabled:opacity-40 ${
                task.expandEnabled
                  ? 'border-violet-400 bg-violet-500/10 text-violet-600'
                  : 'border-surface-600 bg-surface-800 text-surface-400 hover:border-surface-500'
              }`}
              title={task.expandEnabled ? '点击关闭提示词扩写' : '点击开启提示词扩写'}
            >
              <Wand2 size={13} />
              扩写{task.expandEnabled ? '：开' : '：关'}
            </button>

            <div className="flex-1" />

            <span className="text-[11px] text-surface-500">{task.rawRequest.length} 字</span>

            <button
              onClick={() => startTask(task.id)}
              disabled={!task.rawRequest.trim() || running}
              className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-lg bg-violet-600 hover:bg-violet-500 text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {running ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              {running
                ? task.phase === 'expanding'
                  ? '扩写中...'
                  : '生成中...'
                : task.resultDataUrl
                  ? '重新生成'
                  : '生成'}
            </button>
          </div>

          {/* 风格选择 */}
          {task.expandEnabled && (
            <div className="px-3 py-2 border-t border-surface-700 bg-surface-900/60">
              <div className="flex flex-wrap gap-1.5">
                {EXPAND_STYLES.map((st) => (
                  <button
                    key={st.id}
                    onClick={() => edit({ styleId: st.id })}
                    disabled={running}
                    title={st.description}
                    className={`flex items-center gap-1 px-2.5 py-1 text-[11px] rounded-full border transition-colors disabled:opacity-40 ${
                      task.styleId === st.id
                        ? 'border-violet-500 bg-violet-500/10 text-violet-600 font-medium'
                        : 'border-surface-600 bg-surface-800 text-surface-400 hover:border-surface-500 hover:text-surface-200'
                    }`}
                  >
                    {task.styleId === st.id && <Check size={11} />}
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 结果区 */}
        {running && (
          <div className="rounded-2xl border border-dashed border-violet-400/50 bg-violet-500/5 px-6 py-10 flex flex-col items-center gap-3">
            <Loader2 size={24} className="animate-spin text-violet-500" />
            <p className="text-xs text-surface-400">
              {task.phase === 'expanding'
                ? '正在调用 LLM 扩写提示词...'
                : task.referenceImages.length > 0
                  ? '正在调用图编辑 API 生成图像...'
                  : '正在调用文生图 API 生成图像...'}
            </p>
          </div>
        )}

        {task.status === 'failed' && (
          <div className="rounded-xl border border-red-400/50 bg-red-500/5 px-4 py-3 flex items-start gap-2.5">
            <AlertCircle size={16} className="text-red-500 mt-0.5 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-red-600">生成失败</p>
              <p className="text-[11px] text-surface-400 mt-0.5 break-all">{task.error}</p>
            </div>
            <button
              onClick={() => startTask(task.id)}
              className="ml-auto shrink-0 flex items-center gap-1 px-2.5 py-1 text-[11px] rounded-lg border border-surface-600 bg-surface-800 text-surface-300 hover:text-violet-500 hover:border-violet-400 transition-colors"
            >
              <RotateCw size={12} />
              重试
            </button>
          </div>
        )}

        {task.status === 'completed' && task.resultDataUrl && (
          <div className="rounded-2xl overflow-hidden border border-surface-600 bg-surface-800 shadow-md shadow-black/5">
            <img
              src={task.resultDataUrl}
              alt={task.title}
              className="w-full max-h-[52vh] object-contain bg-black/90 cursor-zoom-in"
              onClick={() => setPreview(true)}
            />
            {task.prompt && (
              <div className="px-4 py-2.5 border-t border-surface-700">
                <p className="text-[10px] uppercase tracking-wider text-surface-500 mb-1">
                  最终提示词{task.expandEnabled ? ` · ${style.label}` : ''}
                </p>
                <p className="text-[11px] leading-relaxed text-surface-300 break-words line-clamp-4">
                  {task.prompt}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {preview && task.resultDataUrl && (
        <ImagePreview
          src={task.resultDataUrl}
          caption={task.prompt}
          onClose={() => setPreview(false)}
        />
      )}
    </div>
  );
}
