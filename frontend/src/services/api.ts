/**
 * 真实 API 调用服务
 * - 图像 API（ApiYi，双端点自动分流）：
 *     · 有参考图 → POST {base}/images/edits      (multipart/form-data, 图编辑/融合)
 *     · 无参考图 → POST {base}/images/generations (application/json, 纯文生图)
 * - LLM API (DeepSeek / OpenAI 兼容, prompt 扩写)
 *
 * 默认通过 Vite proxy 转发并自动添加 API Key：
 *   /api/image → https://api.apiyi.com
 *   /api/ds    → https://api.deepseek.com
 * 若用户在设置窗口中配置了自定义 baseUrl + apiKey，则直接从浏览器调用。
 */

import { useSettingsStore } from '../store/settingsStore';

// ===== 类型 =====

export interface ImageApiResponse {
  data: Array<{ b64_json?: string; url?: string }>;
  created: number;
}

export interface DsApiResponse {
  id: string;
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
}

export interface GenerateImageParams {
  prompt: string;
  referenceImages: Array<{ dataUrl: string; fileName: string }>;
  model?: string;
  responseFormat?: 'b64_json' | 'url';
}

export interface ExpandPromptParams {
  systemPrompt: string;
  userMessage: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

// ===== 工具 =====

function joinUrl(base: string, path: string): string {
  return `${base.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
}

// ===== Data URL → Blob 转换 =====

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeType = header.match(/:(.*?);/)?.[1] || 'image/png';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

// ===== 图像生成 API（双端点分流） =====

/**
 * 根据是否携带参考图自动选择端点：
 * - referenceImages 非空 → {base}/images/edits（图编辑，multipart）
 * - referenceImages 为空 → {base}/images/generations（文生图，JSON）
 */
export async function generateImage(params: GenerateImageParams): Promise<ImageApiResponse> {
  const settings = useSettingsStore.getState().image;

  const model = params.model || settings.model || 'gpt-image-2-all';

  // 有效参考图（dataUrl 合法），最多 3 张
  const refs = params.referenceImages
    .slice(0, 3)
    .filter((ref) => ref.dataUrl && ref.dataUrl.startsWith('data:'));

  // baseUrl 为空时走内置代理；否则直连用户配置的提供商
  const base = settings.baseUrl.trim() || '/api/image/v1';

  let response: Response;

  if (refs.length > 0) {
    // ---- 图编辑需求：multipart/form-data → /v1/images/edits ----
    const formData = new FormData();
    formData.append('model', model);
    formData.append('prompt', params.prompt);
    formData.append('response_format', params.responseFormat || 'b64_json');
    for (const ref of refs) {
      const blob = dataUrlToBlob(ref.dataUrl);
      formData.append('image', blob, ref.fileName || 'reference.png');
    }

    const editHeaders: Record<string, string> = {};
    if (settings.apiKey.trim()) {
      editHeaders['Authorization'] = `Bearer ${settings.apiKey.trim()}`;
    }

    response = await fetch(joinUrl(base, 'images/edits'), {
      method: 'POST',
      headers: editHeaders,
      body: formData,
    });
  } else {
    // ---- 文生图需求：application/json → /v1/images/generations ----
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (settings.apiKey.trim()) {
      headers['Authorization'] = `Bearer ${settings.apiKey.trim()}`;
    }

    response = await fetch(joinUrl(base, 'images/generations'), {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        prompt: params.prompt,
        response_format: params.responseFormat || 'b64_json',
      }),
    });
  }

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`图像 API 请求失败 (${response.status}): ${errorText}`);
  }

  const data: ImageApiResponse = await response.json();

  if (!data.data || data.data.length === 0) {
    throw new Error('图像 API 返回空结果');
  }

  return data;
}

// ===== LLM 提示词扩写 API =====

/**
 * 调用 LLM (chat/completions) 进行 prompt 扩写
 */
export async function expandPrompt(params: ExpandPromptParams): Promise<string> {
  const settings = useSettingsStore.getState().llm;

  // baseUrl 为空时走内置代理；否则直连用户配置的提供商
  const base = settings.baseUrl.trim() || '/api/ds/v1';
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (settings.apiKey.trim()) {
    headers['Authorization'] = `Bearer ${settings.apiKey.trim()}`;
  }

  const response = await fetch(joinUrl(base, 'chat/completions'), {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: params.model || settings.model || 'deepseek-chat',
      messages: [
        { role: 'system', content: params.systemPrompt },
        { role: 'user', content: params.userMessage },
      ],
      max_tokens: params.maxTokens ?? 2048,
      temperature: params.temperature ?? 0.7,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`LLM API 请求失败 (${response.status}): ${errorText}`);
  }

  const data: DsApiResponse = await response.json();

  if (!data.choices || data.choices.length === 0) {
    throw new Error('LLM API 返回空结果');
  }

  return data.choices[0].message.content.trim();
}
