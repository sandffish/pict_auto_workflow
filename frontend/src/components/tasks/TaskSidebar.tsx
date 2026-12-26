import React from 'react';
import { Plus, Loader2, CheckCircle2, AlertCircle, PencilLine, Trash2, ImageIcon } from 'lucide-react';
import { useTaskStore } from '../../store/taskStore';
import type { Task, TaskStatus } from '../../store/taskStore';

const STATUS_META: Record<
  TaskStatus,
  { label: string; className: string; icon: React.ReactNode }
> = {
  running: {
    label: '正在运行',
    className: 'bg-violet-500/10 text-violet-600 border-violet-400/40',
    icon: <Loader2 size={10} className="animate-spin" />,
  },
  completed: {
    label: '已完成',
    className: 'bg-emerald-500/10 text-emerald-600 border-emerald-400/40',
    icon: <CheckCircle2 size={10} />,
  },
  failed: {
    label: '失败',
    className: 'bg-red-500/10 text-red-600 border-red-400/40',
    icon: <AlertCircle size={10} />,
  },
  editing: {
    label: '编辑中',
    className: 'bg-surface-700 text-surface-300 border-surface-600',
    icon: <PencilLine size={10} />,
  },
};

function TaskCard({ task, active }: { task: Task; active: boolean }) {
  const selectTask = useTaskStore((s) => s.selectTask);
  const deleteTask = useTaskStore((s) => s.deleteTask);

  const thumb = task.thumbDataUrl ?? task.referenceImages[0]?.dataUrl;
  const status = STATUS_META[task.status];

  return (
    <div
      onClick={() => selectTask(task.id)}
      className={`group relative flex gap-2.5 px-3 py-2.5 mx-1.5 my-0.5 rounded-xl cursor-pointer border transition-all ${
        active
          ? 'bg-white border-violet-400/60 shadow-md shadow-black/5'
          : 'bg-transparent border-transparent hover:bg-white/60'
      } ${task.status === 'running' ? '' : ''}`}
    >
      {/* 缩略图 */}
      <div className="w-12 h-12 rounded-lg overflow-hidden bg-surface-800 border border-surface-600 shrink-0 flex items-center justify-center">
        {thumb ? (
          <img src={thumb} alt="" className="w-full h-full object-cover" />
        ) : (
          <ImageIcon size={16} className="text-surface-500" />
        )}
      </div>

      {/* 文字 */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span
            className={`text-xs font-medium truncate ${
              active ? 'text-surface-100' : 'text-surface-200'
            }`}
          >
            {task.title}
          </span>
        </div>
        <p className="text-[11px] text-surface-500 line-clamp-1 mt-0.5">
          {task.rawRequest || task.prompt || '（空任务，输入需求开始创作）'}
        </p>
        <span
          className={`inline-flex items-center gap-1 mt-1 px-1.5 py-px rounded-full border text-[10px] ${status.className}`}
        >
          {status.icon}
          {status.label}
        </span>
      </div>

      {/* 删除 */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          if (task.status === 'running') return;
          if (confirm(`删除任务「${task.title}」？`)) deleteTask(task.id);
        }}
        disabled={task.status === 'running'}
        className="absolute top-1.5 right-1.5 p-1 rounded-md text-surface-400 hover:text-red-500 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-all disabled:cursor-not-allowed"
        title={task.status === 'running' ? '运行中的任务不可删除' : '删除任务'}
      >
        <Trash2 size={13} />
      </button>
    </div>
  );
}

export function TaskSidebar() {
  const tasks = useTaskStore((s) => s.tasks);
  const activeTaskId = useTaskStore((s) => s.activeTaskId);
  const createTask = useTaskStore((s) => s.createTask);
  const runningCount = tasks.filter((t) => t.status === 'running').length;

  return (
    <div className="flex flex-col h-full w-full">
      {/* 头部：加号新建对话窗口 */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-surface-700 shrink-0">
        <span className="text-xs font-semibold text-surface-400 uppercase tracking-wider">
          任务列表
          {runningCount > 0 && (
            <span className="ml-1.5 inline-flex items-center gap-0.5 text-[10px] normal-case tracking-normal text-violet-600 font-medium">
              <Loader2 size={10} className="animate-spin" />
              {runningCount} 个运行中
            </span>
          )}
        </span>
        <button
          onClick={() => createTask()}
          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium transition-colors shadow-sm"
          title="新建对话窗口"
        >
          <Plus size={14} />
          新任务
        </button>
      </div>

      {/* 任务卡片列表 */}
      <div className="flex-1 overflow-y-auto py-1.5">
        {tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-surface-500 gap-2 px-4 text-center">
            <Plus size={22} />
            <p className="text-xs">点击上方「新任务」</p>
            <p className="text-[11px] text-surface-500">开启你的第一个创作对话</p>
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard key={task.id} task={task} active={task.id === activeTaskId} />
          ))
        )}
      </div>
    </div>
  );
}
