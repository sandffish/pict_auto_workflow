import React from 'react';
import { X } from 'lucide-react';
import type { GenerationResult } from '../../types';

interface ImageCompareProps {
  resultA: GenerationResult;
  resultB: GenerationResult;
  imageCache: Record<string, string>;
  onClose: () => void;
}

export function ImageCompare({
  resultA,
  resultB,
  imageCache,
  onClose,
}: ImageCompareProps) {
  const imgA = imageCache[resultA.id];
  const imgB = imageCache[resultB.id];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex flex-col"
      onClick={onClose}
    >
      {/* 头部 */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-surface-700 shrink-0">
        <div className="flex items-center gap-4">
          <span className="text-sm text-surface-200">
            版本对比
          </span>
          <span className="text-xs font-mono text-violet-400">
            v{String(resultA.version).padStart(3, '0')}
          </span>
          <span className="text-xs text-surface-500">vs</span>
          <span className="text-xs font-mono text-amber-400">
            v{String(resultB.version).padStart(3, '0')}
          </span>
        </div>
        <button
          onClick={onClose}
          className="text-surface-400 hover:text-surface-200 transition-colors"
        >
          <X size={20} />
        </button>
      </div>

      {/* 对比图 */}
      <div className="flex-1 flex items-center justify-center gap-4 p-4" onClick={(e) => e.stopPropagation()}>
        {imgA ? (
          <div className="flex-1 max-w-[45%]">
            <div className="text-xs text-surface-500 mb-2 text-center">
              v{String(resultA.version).padStart(3, '0')} —{' '}
              {new Date(resultA.timestamp).toLocaleTimeString('zh-CN', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </div>
            <img
              src={imgA}
              alt={`版本 ${resultA.version}`}
              className="w-full rounded-lg border border-surface-700"
            />
          </div>
        ) : (
          <div className="flex-1 max-w-[45%] aspect-video bg-surface-900 rounded-lg flex items-center justify-center text-surface-500 text-sm">
            未加载
          </div>
        )}

        <div className="text-2xl text-surface-500">vs</div>

        {imgB ? (
          <div className="flex-1 max-w-[45%]">
            <div className="text-xs text-surface-500 mb-2 text-center">
              v{String(resultB.version).padStart(3, '0')} —{' '}
              {new Date(resultB.timestamp).toLocaleTimeString('zh-CN', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </div>
            <img
              src={imgB}
              alt={`版本 ${resultB.version}`}
              className="w-full rounded-lg border border-surface-700"
            />
          </div>
        ) : (
          <div className="flex-1 max-w-[45%] aspect-video bg-surface-900 rounded-lg flex items-center justify-center text-surface-500 text-sm">
            未加载
          </div>
        )}
      </div>
    </div>
  );
}
