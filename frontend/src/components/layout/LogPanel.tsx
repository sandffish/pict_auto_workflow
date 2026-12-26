import React, { useRef, useEffect, useState } from 'react';
import { Trash2, ChevronDown, ChevronRight, Info, AlertTriangle, AlertCircle, CheckCircle2, ScrollText } from 'lucide-react';
import { useLogStore } from '../../store/workflowStore';
import type { LogEntry, LogLevel } from '../../types';
import { Button } from '../shared/Button';

const LEVEL_CONFIG: Record<LogLevel, { icon: React.ReactNode; color: string; bg: string }> = {
  info:    { icon: <Info size={12} />,            color: 'text-sky-400',  bg: 'bg-sky-500/10' },
  warn:    { icon: <AlertTriangle size={12} />,    color: 'text-amber-400', bg: 'bg-amber-500/10' },
  error:   { icon: <AlertCircle size={12} />,      color: 'text-red-400',  bg: 'bg-red-500/10' },
  success: { icon: <CheckCircle2 size={12} />,     color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
};

const LEVEL_LABEL: Record<LogLevel, string> = {
  info: 'INFO', warn: 'WARN', error: 'ERROR', success: 'OK',
};

function LogRow({ entry }: { entry: LogEntry }) {
  const [expanded, setExpanded] = useState(false);
  const cfg = LEVEL_CONFIG[entry.level];

  const time = new Date(entry.timestamp).toLocaleTimeString('zh-CN', { hour12: false });

  return (
    <div className="group">
      <div
        onClick={() => entry.detail && setExpanded(!expanded)}
        className={`flex items-start gap-2 px-2 py-1.5 text-xs ${entry.detail ? 'cursor-pointer hover:bg-surface-800' : ''}`}
      >
        <span className={`mt-0.5 shrink-0 ${cfg.color}`}>{cfg.icon}</span>
        <span className="text-surface-500 font-mono shrink-0">{time}</span>
        <span className={`font-medium shrink-0 ${cfg.color}`}>{LEVEL_LABEL[entry.level]}</span>
        {entry.nodeName && (
          <span className="text-surface-400 shrink-0 max-w-[100px] truncate">[{entry.nodeName}]</span>
        )}
        <span className="text-surface-300 flex-1 truncate">{entry.message}</span>
        {entry.detail && (
          <span className="text-surface-500 shrink-0">
            {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </span>
        )}
      </div>
      {expanded && entry.detail && (
        <div className={`mx-2 mb-1 px-3 py-2 rounded text-xs font-mono ${cfg.bg} ${cfg.color} whitespace-pre-wrap break-all max-h-48 overflow-y-auto`}>
          {entry.detail}
        </div>
      )}
    </div>
  );
}

export function LogPanel() {
  const { logs, clearLogs } = useLogStore();
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new logs
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs.length]);

  return (
    <div className="flex flex-col h-full">
      {/* 头部 */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-surface-700 shrink-0">
        <div className="flex items-center gap-2">
          <ScrollText size={14} className="text-surface-400" />
          <span className="text-xs font-semibold text-surface-400 uppercase tracking-wider">
            运行日志
          </span>
          {logs.length > 0 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface-700 text-surface-400">
              {logs.length}
            </span>
          )}
        </div>
        {logs.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearLogs}
            title="清空日志"
          >
            <Trash2 size={13} />
          </Button>
        )}
      </div>

      {/* 日志列表 */}
      <div ref={containerRef} className="flex-1 overflow-y-auto">
        {logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-surface-500 gap-2">
            <ScrollText size={24} />
            <span className="text-xs">运行工作流后，日志将显示在此处</span>
          </div>
        ) : (
          logs.map((entry) => <LogRow key={entry.id} entry={entry} />)
        )}
      </div>
    </div>
  );
}
