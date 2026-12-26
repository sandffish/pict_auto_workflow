import React from 'react';

interface PromptEditorProps {
  value: string;
  onChange: (text: string) => void;
  placeholder?: string;
  language?: string;
}

export function PromptEditor({
  value,
  onChange,
  placeholder = '编写提示词...',
}: PromptEditorProps) {
  return (
    <div className="relative">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={18}
        className="w-full bg-surface-900 border border-surface-600 rounded-lg px-4 py-3 text-sm text-surface-200 font-mono leading-relaxed resize-y focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/50 transition-colors placeholder:text-surface-500"
        spellCheck={false}
      />
      <div className="flex items-center justify-between mt-2">
        <span className="text-[11px] text-surface-500">
          {value.length} 字符 | {value.split('\n').length} 行
        </span>
        <span className="text-[11px] text-surface-500">
          Ctrl+S 保存
        </span>
      </div>
    </div>
  );
}
