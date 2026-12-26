import React from 'react';

interface TabsProps {
  tabs: { key: string; label: string }[];
  activeKey: string;
  onChange: (key: string) => void;
}

export function Tabs({ tabs, activeKey, onChange }: TabsProps) {
  return (
    <div className="flex gap-0.5 border-b border-surface-600">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          onClick={() => onChange(tab.key)}
          className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
            activeKey === tab.key
              ? 'border-violet-500 text-violet-400'
              : 'border-transparent text-surface-400 hover:text-surface-200'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
