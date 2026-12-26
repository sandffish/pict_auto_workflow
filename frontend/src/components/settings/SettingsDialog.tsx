import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, RotateCcw, Bot, ImageIcon } from 'lucide-react';
import { Dialog } from '../shared/Dialog';
import { Button } from '../shared/Button';
import {
  useSettingsStore,
  LLM_PROVIDER_PRESETS,
  IMAGE_PROVIDER_PRESETS,
} from '../../store/settingsStore';
import type { LlmProvider, ImageProvider, ProviderConfig } from '../../store/settingsStore';

interface ApiKeyFieldProps {
  value: string;
  onChange: (v: string) => void;
}

function ApiKeyField({ value, onChange }: ApiKeyFieldProps) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="sk-...（留空则使用内置代理 Key）"
        className="w-full px-3 py-2 pr-9 text-sm rounded-lg border border-surface-600 bg-surface-50 text-surface-100 placeholder-surface-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/40 transition-colors"
        autoComplete="off"
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        className="absolute right-2 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-200 transition-colors"
        title={show ? '隐藏' : '显示'}
      >
        {show ? <EyeOff size={15} /> : <Eye size={15} />}
      </button>
    </div>
  );
}

interface ProviderSectionProps {
  icon: React.ReactNode;
  title: string;
  provider: string;
  onProviderChange: (p: string) => void;
  presets: Record<string, { label: string }>;
  config: ProviderConfig;
  onConfigChange: (updates: Partial<ProviderConfig>) => void;
  baseUrlPlaceholder: string;
}

function ProviderSection({
  icon,
  title,
  provider,
  onProviderChange,
  presets,
  config,
  onConfigChange,
  baseUrlPlaceholder,
}: ProviderSectionProps) {
  return (
    <section className="rounded-xl border border-surface-700 bg-surface-900 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-violet-500">{icon}</span>
        <h3 className="text-sm font-semibold text-surface-100">{title}</h3>
      </div>

      {/* 提供商 */}
      <div>
        <label className="block text-xs font-medium text-surface-300 mb-1.5">提供商</label>
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(presets).map(([key, preset]) => (
            <button
              key={key}
              onClick={() => onProviderChange(key)}
              className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                provider === key
                  ? 'border-violet-500 bg-violet-500/10 text-violet-600 font-medium'
                  : 'border-surface-600 bg-surface-800 text-surface-300 hover:border-surface-500'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* 接口地址 */}
      <div>
        <label className="block text-xs font-medium text-surface-300 mb-1.5">
          接口地址 (Base URL)
        </label>
        <input
          type="text"
          value={config.baseUrl}
          onChange={(e) => onConfigChange({ baseUrl: e.target.value })}
          placeholder={baseUrlPlaceholder}
          className="w-full px-3 py-2 text-sm rounded-lg border border-surface-600 bg-surface-800 text-surface-100 placeholder-surface-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/40 transition-colors"
          spellCheck={false}
        />
      </div>

      {/* 模型 */}
      <div>
        <label className="block text-xs font-medium text-surface-300 mb-1.5">模型名称</label>
        <input
          type="text"
          value={config.model}
          onChange={(e) => onConfigChange({ model: e.target.value })}
          placeholder="model-name"
          className="w-full px-3 py-2 text-sm rounded-lg border border-surface-600 bg-surface-800 text-surface-100 placeholder-surface-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/40 transition-colors"
          spellCheck={false}
        />
      </div>

      {/* API Key */}
      <div>
        <label className="block text-xs font-medium text-surface-300 mb-1.5">API Key</label>
        <ApiKeyField value={config.apiKey} onChange={(v) => onConfigChange({ apiKey: v })} />
      </div>
    </section>
  );
}

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsDialog({ open, onClose }: SettingsDialogProps) {
  const store = useSettingsStore();

  // 本地草稿，保存时才写入
  const [draft, setDraft] = useState(store);

  useEffect(() => {
    if (open) setDraft(store);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleSave = () => {
    useSettingsStore.setState({
      llmProvider: draft.llmProvider,
      llm: draft.llm,
      imageProvider: draft.imageProvider,
      image: draft.image,
    });
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} title="模型设置" className="max-w-xl">
      <div className="space-y-4">
        <p className="text-xs text-surface-400 leading-relaxed">
          配置提示词扩写与图像生成所使用的模型提供商。接口地址留空时走本地代理
          （Key 内置于 vite.config.ts）；填写地址和 Key 后将直连对应服务商。
        </p>

        <ProviderSection
          icon={<Bot size={16} />}
          title="提示词扩写模型 (LLM)"
          provider={draft.llmProvider}
          onProviderChange={(p) => {
            const lp = p as LlmProvider;
            if (lp !== 'custom') {
              const preset = LLM_PROVIDER_PRESETS[lp];
              setDraft({
                ...draft,
                llmProvider: lp,
                llm: { ...draft.llm, baseUrl: preset.baseUrl, model: preset.model },
              });
            } else {
              setDraft({ ...draft, llmProvider: lp });
            }
          }}
          presets={LLM_PROVIDER_PRESETS}
          config={draft.llm}
          onConfigChange={(u) => setDraft({ ...draft, llm: { ...draft.llm, ...u } })}
          baseUrlPlaceholder="https://api.deepseek.com/v1"
        />

        <ProviderSection
          icon={<ImageIcon size={16} />}
          title="图像生成模型"
          provider={draft.imageProvider}
          onProviderChange={(p) => {
            const ip = p as ImageProvider;
            if (ip !== 'custom') {
              const preset = IMAGE_PROVIDER_PRESETS[ip];
              setDraft({
                ...draft,
                imageProvider: ip,
                image: { ...draft.image, baseUrl: preset.baseUrl, model: preset.model },
              });
            } else {
              setDraft({ ...draft, imageProvider: ip });
            }
          }}
          presets={IMAGE_PROVIDER_PRESETS}
          config={draft.image}
          onConfigChange={(u) => setDraft({ ...draft, image: { ...draft.image, ...u } })}
          baseUrlPlaceholder="https://api.apiyi.com/v1"
        />

        <div className="flex items-center justify-between pt-3 border-t border-surface-700">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              store.resetDefaults();
              setDraft(useSettingsStore.getState());
            }}
          >
            <RotateCcw size={13} />
            恢复默认
          </Button>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose}>
              取消
            </Button>
            <Button onClick={handleSave}>保存</Button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
