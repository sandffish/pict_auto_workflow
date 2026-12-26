import { create } from 'zustand';

// ===== UI Store =====

const MIN_SIDEBAR_WIDTH = 200;
const MAX_SIDEBAR_WIDTH = 500;
const DEFAULT_SIDEBAR_WIDTH = 260;

interface UIStore {
  viewMode: 'list' | 'canvas';
  sidebarOpen: boolean;
  sidebarWidth: number;
  monitorOpen: boolean;
  logOpen: boolean;
  darkMode: boolean;
  toggleSidebar: () => void;
  setSidebarWidth: (width: number) => void;
  toggleMonitor: () => void;
  toggleLog: () => void;
  toggleDarkMode: () => void;
  setViewMode: (mode: 'list' | 'canvas') => void;
}

export const useUIStore = create<UIStore>((set) => ({
  viewMode: 'list',
  sidebarOpen: true,
  sidebarWidth: DEFAULT_SIDEBAR_WIDTH,
  // 右侧面板：输出图与日志互斥，同一时间只显示一个（可同时收起）
  monitorOpen: true,
  logOpen: false,
  darkMode: false,
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarWidth: (width) =>
    set({
      sidebarWidth: Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, width)),
    }),
  toggleMonitor: () =>
    set((s) => ({ monitorOpen: !s.monitorOpen, logOpen: false })),
  toggleLog: () =>
    set((s) => ({ logOpen: !s.logOpen, monitorOpen: false })),
  toggleDarkMode: () => set((s) => ({ darkMode: !s.darkMode })),
  setViewMode: (mode) => set({ viewMode: mode }),
}));

// ===== Log Store =====

interface LogStore {
  logs: import('../types').LogEntry[];
  addLog: (entry: Omit<import('../types').LogEntry, 'id' | 'timestamp'>) => void;
  clearLogs: () => void;
}

let _logIdCounter = 0;

export const useLogStore = create<LogStore>((set) => ({
  logs: [],
  addLog: (entry) =>
    set((state) => ({
      logs: [
        ...state.logs,
        {
          ...entry,
          id: `log-${++_logIdCounter}`,
          timestamp: new Date().toISOString(),
        },
      ],
    })),
  clearLogs: () => set({ logs: [] }),
}));
