/**
 * File System Access API 封装
 * 用于读写项目本地文件（prompts/*.md、config/*.json）
 */

let rootDirHandle: FileSystemDirectoryHandle | null = null;

export function getRootHandle(): FileSystemDirectoryHandle | null {
  return rootDirHandle;
}

export async function requestRootDirectory(): Promise<FileSystemDirectoryHandle | null> {
  try {
    const handle = await window.showDirectoryPicker({
      mode: 'readwrite',
      startIn: 'documents',
    });
    rootDirHandle = handle;
    return handle;
  } catch (err) {
    if ((err as Error).name === 'AbortError') return null;
    console.error('Failed to get directory access:', err);
    return null;
  }
}

/**
 * 读取文件文本内容
 */
export async function readFileText(relativePath: string): Promise<string | null> {
  if (!rootDirHandle) return null;

  try {
    const parts = relativePath.replace(/\\/g, '/').split('/').filter(Boolean);
    let current: FileSystemDirectoryHandle | FileSystemFileHandle = rootDirHandle;

    for (let i = 0; i < parts.length; i++) {
      if (i === parts.length - 1) {
        const fileHandle = await (current as FileSystemDirectoryHandle).getFileHandle(parts[i]);
        const file = await fileHandle.getFile();
        return await file.text();
      } else {
        current = await (current as FileSystemDirectoryHandle).getDirectoryHandle(parts[i]);
      }
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * 写入文件文本内容
 */
export async function writeFileText(relativePath: string, content: string): Promise<boolean> {
  if (!rootDirHandle) return false;

  try {
    const parts = relativePath.replace(/\\/g, '/').split('/').filter(Boolean);
    let current: FileSystemDirectoryHandle | FileSystemFileHandle = rootDirHandle;

    for (let i = 0; i < parts.length - 1; i++) {
      current = await (current as FileSystemDirectoryHandle).getDirectoryHandle(parts[i]);
    }

    const fileName = parts[parts.length - 1];
    const fileHandle = await (current as FileSystemDirectoryHandle).getFileHandle(fileName, {
      create: true,
    });
    const writable = await fileHandle.createWritable();
    await writable.write(content);
    await writable.close();
    return true;
  } catch (err) {
    console.error(`Failed to write ${relativePath}:`, err);
    return false;
  }
}

/**
 * 复制文件到指定目录（用于上传参考图）
 */
export async function copyFileToDir(
  file: File,
  targetDir: string,
  newFileName?: string
): Promise<string | null> {
  if (!rootDirHandle) return null;

  try {
    const parts = targetDir.replace(/\\/g, '/').split('/').filter(Boolean);
    let current: FileSystemDirectoryHandle = rootDirHandle;

    for (const part of parts) {
      current = await current.getDirectoryHandle(part, { create: true });
    }

    const fileName = newFileName || file.name;
    const fileHandle = await current.getFileHandle(fileName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(await file.arrayBuffer());
    await writable.close();

    return `${targetDir}/${fileName}`;
  } catch (err) {
    console.error('Failed to copy file:', err);
    return null;
  }
}

/**
 * 读取图片文件为 dataUrl
 */
export async function readFileAsDataUrl(relativePath: string): Promise<string | null> {
  if (!rootDirHandle) return null;

  try {
    const parts = relativePath.replace(/\\/g, '/').split('/').filter(Boolean);
    let current: FileSystemDirectoryHandle | FileSystemFileHandle = rootDirHandle;

    for (let i = 0; i < parts.length; i++) {
      if (i === parts.length - 1) {
        const fileHandle = await (current as FileSystemDirectoryHandle).getFileHandle(parts[i]);
        const file = await fileHandle.getFile();
        return await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => reject(new Error(`读取文件失败: ${parts.join('/')}`));
          reader.readAsDataURL(file);
        });
      } else {
        current = await (current as FileSystemDirectoryHandle).getDirectoryHandle(parts[i]);
      }
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * 获取目录句柄（用于 historyScanner）
 */
export async function getDirectoryHandle(
  relativePath: string
): Promise<FileSystemDirectoryHandle | null> {
  if (!rootDirHandle) return null;

  try {
    const parts = relativePath.replace(/\\/g, '/').split('/').filter(Boolean);
    let current: FileSystemDirectoryHandle = rootDirHandle;

    for (const part of parts) {
      current = await current.getDirectoryHandle(part);
    }
    return current;
  } catch {
    return null;
  }
}
