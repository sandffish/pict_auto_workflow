import React, { useState } from 'react';
import {
  Layout,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Settings,
  ScrollText,
} from 'lucide-react';
import { useUIStore } from '../../store/workflowStore';
import { Button } from '../shared/Button';
import { SettingsDialog } from '../settings/SettingsDialog';

export function Header() {
  const {
    sidebarOpen,
    monitorOpen,
    logOpen,
    toggleSidebar,
    toggleMonitor,
    toggleLog,
  } = useUIStore();

  // ---- 模型设置对话框 ----
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <header className="h-12 border-b border-surface-700 bg-surface-900 flex items-center justify-between px-4 shrink-0">
      {/* 左侧：侧栏开关 + Logo */}
      <div className="flex items-center gap-3">
        <button
          onClick={toggleSidebar}
          className="text-surface-400 hover:text-surface-200 transition-colors"
          title={sidebarOpen ? '收起任务面板' : '展开任务面板'}
        >
          {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
        </button>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-violet-600 flex items-center justify-center">
            <Layout size={14} className="text-white" />
          </div>
          <span className="font-serif font-semibold text-surface-100 text-sm">PICT 工作台</span>
        </div>
      </div>

      {/* 右侧：工具按钮 */}
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSettingsOpen(true)}
          title="模型设置"
        >
          <Settings size={16} />
        </Button>
        <button
          onClick={toggleLog}
          className={`transition-colors ${
            logOpen ? 'text-violet-400' : 'text-surface-400 hover:text-surface-200'
          }`}
          title={logOpen ? '收起日志面板' : '展开日志面板'}
        >
          <ScrollText size={18} />
        </button>
        <button
          onClick={toggleMonitor}
          className={`transition-colors ${
            monitorOpen ? 'text-violet-400' : 'text-surface-400 hover:text-surface-200'
          }`}
          title={monitorOpen ? '收起输出面板' : '展开输出面板'}
        >
          {monitorOpen ? <PanelRightClose size={18} /> : <PanelRightOpen size={18} />}
        </button>
      </div>

      {/* 模型设置对话框 */}
      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </header>
  );
}
