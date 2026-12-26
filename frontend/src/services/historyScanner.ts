import type { GenerationResult } from '../types';

/**
 * 扫描 history/ 目录结构，提取所有生成结果
 * 由于浏览器 File System Access API 的限制，此方法需要用户先授予目录访问权限。
 *
 * 目录结构期望：
 * history/{YYYY-MM-DD}/{character_name}/
 *   v001_HHMMSS.png
 *   v001_HHMMSS_params.json
 *   v001_HHMMSS_prompt.txt
 */
export async function scanHistory(
  dirHandle: FileSystemDirectoryHandle
): Promise<GenerationResult[]> {
  const results: GenerationResult[] = [];

  for await (const [dateName, dateHandle] of dirHandle.entries()) {
    if (dateHandle.kind !== 'directory') continue;

    for await (const [charName, charHandle] of dateHandle.entries()) {
      if (charHandle.kind !== 'directory') continue;

      const files = new Map<string, { png?: string; params?: string; prompt?: string }>();

      for await (const [fileName, fileHandle] of charHandle.entries()) {
        if (fileHandle.kind !== 'file') continue;

        const match = fileName.match(/^(v\d{3}_\d{6})(?:_params\.json|_prompt\.txt|\.png)$/);
        if (!match) continue;

        const base = match[1];
        if (!files.has(base)) files.set(base, {});

        const entry = files.get(base)!;
        if (fileName.endsWith('.png')) entry.png = fileName;
        else if (fileName.endsWith('_params.json')) entry.params = fileName;
        else if (fileName.endsWith('_prompt.txt')) entry.prompt = fileName;
      }

      for (const [base, entry] of files) {
        if (entry.png) {
          const versionMatch = base.match(/^v(\d{3})_(\d{6})$/);
          results.push({
            id: `${dateName}/${charName}/${base}`,
            nodeId: 'node-output',
            version: versionMatch ? parseInt(versionMatch[1], 10) : 1,
            timestamp: versionMatch
              ? `${dateName}T${versionMatch[2].slice(0, 2)}:${versionMatch[2].slice(2, 4)}:${versionMatch[2].slice(4, 6)}Z`
              : dateName,
            prompt: '',
            imagePath: `history/${dateName}/${charName}/${entry.png}`,
            params: {},
          });
        }
      }
    }
  }

  return results.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

/**
 * 读取 params.json 中的 prompt 文本
 */
export async function readPromptFromParams(
  dirHandle: FileSystemDirectoryHandle,
  result: GenerationResult
): Promise<string> {
  const parts = result.id.split('/');
  if (parts.length !== 3) return '';

  const [dateName, charName, base] = parts;
  try {
    const dateHandle = await dirHandle.getDirectoryHandle(dateName);
    const charHandle = await dateHandle.getDirectoryHandle(charName);
    const paramsFile = await charHandle.getFileHandle(`${base}_params.json`);
    const file = await paramsFile.getFile();
    const text = await file.text();
    const params = JSON.parse(text);
    return params.prompt || '';
  } catch {
    return '';
  }
}
