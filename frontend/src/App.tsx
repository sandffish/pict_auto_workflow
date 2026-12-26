import { useState, useCallback, useMemo } from 'react';
import { useUIStore } from './store/workflowStore';
import { useTaskStore } from './store/taskStore';
import { Header } from './components/layout/Header';
import { TaskSidebar } from './components/tasks/TaskSidebar';
import { TaskView } from './components/tasks/TaskView';
import { HistoryRail } from './components/history/HistoryRail';
import { ImageGallery } from './components/images/ImageGallery';
import { ImageCompare } from './components/images/ImageCompare';
import { LogPanel } from './components/layout/LogPanel';
import type { GenerationResult } from './types';

export default function App() {
  const { sidebarOpen, monitorOpen, logOpen, toggleMonitor, toggleLog } = useUIStore();
  const tasks = useTaskStore((s) => s.tasks);

  // 图片对比状态
  const [comparePair, setComparePair] = useState<{
    a: GenerationResult;
    b: GenerationResult;
  } | null>(null);

  // 已完成任务 → 右侧输出图面板数据（version 按完成顺序递增）
  const results: GenerationResult[] = useMemo(() => {
    const done = tasks
      .filter((t) => t.resultDataUrl)
      .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
    return done.map((t, i) => ({
      id: t.id,
      nodeId: 'task',
      version: i + 1,
      timestamp: t.updatedAt,
      prompt: t.prompt || t.rawRequest,
      imagePath: '',
      dataUrl: t.resultDataUrl,
      params: {},
    }));
  }, [tasks]);

  const imageCache = useMemo(
    () => Object.fromEntries(results.map((r) => [r.id, r.dataUrl ?? ''])),
    [results]
  );

  const handleRefresh = useCallback(() => {
    console.log('[App] 刷新输出监视');
  }, []);

  const handleCompare = useCallback((a: GenerationResult, b: GenerationResult) => {
    setComparePair({ a, b });
  }, []);

  const handleCloseCompare = useCallback(() => {
    setComparePair(null);
  }, []);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-surface-950">
      {/* 顶部导航 */}
      <Header />

      {/* 主体三栏布局 */}
      <div className="flex-1 flex overflow-hidden">
        {/* 左侧：任务列表（多任务并行） */}
        <aside
          className={`border-r border-surface-700 bg-surface-900 shrink-0 transition-all duration-200 ease-in-out overflow-hidden ${
            sidebarOpen ? 'w-64' : 'w-0 border-r-0'
          }`}
        >
          {sidebarOpen && (
            <div className="w-64 h-full">
              <TaskSidebar />
            </div>
          )}
        </aside>

        {/* 中间：历史/收藏栏 + 当前任务页 */}
        <main className="flex-1 flex flex-col overflow-hidden bg-surface-950">
          <HistoryRail />
          <TaskView />
        </main>

        {/* 右侧：输出面板（Tab 切换：输出图 / 日志，互斥选中） */}
        <aside
          className={`border-l border-surface-700 bg-surface-900 flex flex-col transition-all duration-200 ease-in-out overflow-hidden ${
            monitorOpen || logOpen ? 'w-72' : 'w-0 border-l-0'
          }`}
        >
          <div className="w-72 h-full flex flex-col">
            {/* Tab 栏 */}
            <div className="flex items-center shrink-0 border-b border-surface-700">
              <button
                onClick={toggleMonitor}
                className={`flex-1 py-2 text-xs font-medium transition-colors ${
                  monitorOpen
                    ? 'text-violet-400 border-b-2 border-violet-500'
                    : 'text-surface-500 hover:text-surface-300'
                }`}
              >
                输出图
              </button>
              <button
                onClick={toggleLog}
                className={`flex-1 py-2 text-xs font-medium transition-colors ${
                  logOpen
                    ? 'text-violet-400 border-b-2 border-violet-500'
                    : 'text-surface-500 hover:text-surface-300'
                }`}
              >
                日志
              </button>
            </div>
            {/* 面板内容 */}
            <div className="flex-1 overflow-hidden">
              {monitorOpen && (
                <ImageGallery results={results} onRefresh={handleRefresh} onCompare={handleCompare} />
              )}
              {logOpen && <LogPanel />}
            </div>
          </div>
        </aside>
      </div>

      {/* 版本对比浮层 */}
      {comparePair && (
        <ImageCompare
          resultA={comparePair.a}
          resultB={comparePair.b}
          imageCache={imageCache}
          onClose={handleCloseCompare}
        />
      )}
    </div>
  );
}
