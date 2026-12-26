import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ===== 提供商类型 =====

export type LlmProvider = 'deepseek' | 'openai' | 'custom';
export type ImageProvider = 'apiyi' | 'openai' | 'custom';

export interface ProviderConfig {
  // 接口基础地址（如 https://api.deepseek.com/v1）；留空则走内置 Vite 代理
  baseUrl: string;
  model: string;
  apiKey: string;
}

// ===== 提供商预设 =====

export const LLM_PROVIDER_PRESETS: Record<
  LlmProvider,
  { label: string; baseUrl: string; model: string }
> = {
  deepseek: { label: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  openai:   { label: 'OpenAI 兼容', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  custom:   { label: '自定义', baseUrl: '', model: '' },
};

export const IMAGE_PROVIDER_PRESETS: Record<
  ImageProvider,
  { label: string; baseUrl: string; model: string }
> = {
  apiyi:  { label: 'ApiYi (gpt-image)', baseUrl: 'https://api.apiyi.com/v1', model: 'gpt-image-2-all' },
  openai: { label: 'OpenAI 兼容', baseUrl: 'https://api.openai.com/v1', model: 'gpt-image-1' },
  custom: { label: '自定义', baseUrl: '', model: '' },
};

// ===== 默认值（空 = 走 Vite 代理 + frontend/.env.local 服务端环境变量）=====

const DEFAULT_LLM: ProviderConfig = {
  baseUrl: '',
  model: 'deepseek-chat',
  apiKey: '',
};

const DEFAULT_IMAGE: ProviderConfig = {
  baseUrl: '',
  model: 'gpt-image-2-all',
  apiKey: '',
};

// ===== Store =====

interface SettingsState {
  llmProvider: LlmProvider;
  llm: ProviderConfig;
  imageProvider: ImageProvider;
  image: ProviderConfig;

  setLlmProvider: (p: LlmProvider) => void;
  setLlm: (updates: Partial<ProviderConfig>) => void;
  setImageProvider: (p: ImageProvider) => void;
  setImage: (updates: Partial<ProviderConfig>) => void;
  resetDefaults: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      llmProvider: 'deepseek',
      llm: DEFAULT_LLM,
      imageProvider: 'apiyi',
      image: DEFAULT_IMAGE,

      setLlmProvider: (p) =>
        set((s) => {
          if (p === 'custom') return { llmProvider: p };
          const preset = LLM_PROVIDER_PRESETS[p];
          return {
            llmProvider: p,
            llm: { ...s.llm, baseUrl: preset.baseUrl, model: preset.model },
          };
        }),

      setLlm: (updates) =>
        set((s) => ({ llm: { ...s.llm, ...updates } })),

      setImageProvider: (p) =>
        set((s) => {
          if (p === 'custom') return { imageProvider: p };
          const preset = IMAGE_PROVIDER_PRESETS[p];
          return {
            imageProvider: p,
            image: { ...s.image, baseUrl: preset.baseUrl, model: preset.model },
          };
        }),

      setImage: (updates) =>
        set((s) => ({ image: { ...s.image, ...updates } })),

      resetDefaults: () =>
        set({ llmProvider: 'deepseek', llm: DEFAULT_LLM, imageProvider: 'apiyi', image: DEFAULT_IMAGE }),
    }),
    { name: 'pict-model-settings' }
  )
);
