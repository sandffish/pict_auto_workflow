/**
 * 生成结果自动归档：调用 Vite 本地中间件将原图 + 提示词写入项目根目录 assests/
 * 仅在 `npm run dev` / `vite preview` 下可用；失败时静默降级，不影响生成流程。
 */

export interface SavedAsset {
  image: string;
  prompt?: string;
}

export async function saveGeneratedAsset(
  dataUrl: string,
  prompt: string,
  name?: string
): Promise<SavedAsset | null> {
  try {
    const response = await fetch('/api/save-asset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl, prompt, name }),
    });
    if (!response.ok) return null;

    const data = (await response.json()) as {
      ok: boolean;
      image?: string;
      prompt?: string;
    };
    if (!data.ok || !data.image) return null;

    return { image: data.image, prompt: data.prompt };
  } catch (err) {
    console.warn('[assets] 保存生成图片失败:', err);
    return null;
  }
}
