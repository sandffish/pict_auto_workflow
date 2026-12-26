import React, { useState } from 'react';
import { RefreshCw, ZoomIn, ArrowLeftRight } from 'lucide-react';
import { Button } from '../shared/Button';
import { readFileAsDataUrl } from '../../services/fileSystem';
import type { GenerationResult } from '../../types';

interface ImageGalleryProps {
  results: GenerationResult[];
  onRefresh: () => void;
  onCompare: (a: GenerationResult, b: GenerationResult) => void;
}

export function ImageGallery({ results, onRefresh, onCompare }: ImageGalleryProps) {
  const [imageCache, setImageCache] = useState<Record<string, string>>({});
  const [selectedForCompare, setSelectedForCompare] = useState<GenerationResult | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const loadImage = async (result: GenerationResult) => {
    if (imageCache[result.id]) {
      setPreviewImage(imageCache[result.id]);
      return;
    }
    const dataUrl = await readFileAsDataUrl(result.imagePath);
    if (dataUrl) {
      setImageCache((prev) => ({ ...prev, [result.id]: dataUrl }));
      setPreviewImage(dataUrl);
    }
  };

  const handleCompareClick = (result: GenerationResult) => {
    if (!selectedForCompare) {
      setSelectedForCompare(result);
    } else {
      onCompare(selectedForCompare, result);
      setSelectedForCompare(null);
    }
  };

  if (results.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-surface-500 px-4">
        <div className="text-3xl mb-2">🖼️</div>
        <p className="text-xs text-center">暂无生成结果</p>
        <p className="text-[10px] text-center mt-1">
          Roo Code 生成图片后将自动出现在此处
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* 头部 */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-surface-700 shrink-0">
        <span className="text-xs font-semibold text-surface-400 uppercase tracking-wider">
          输出监视 ({results.length})
        </span>
        <Button size="sm" variant="ghost" onClick={onRefresh}>
          <RefreshCw size={13} />
        </Button>
      </div>

      {/* 图片列表 */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {results.map((result) => (
          <div
            key={result.id}
            className={`rounded-lg border overflow-hidden cursor-pointer transition-all ${
              selectedForCompare?.id === result.id
                ? 'border-amber-500 ring-1 ring-amber-500/50'
                : 'border-surface-700 hover:border-surface-500'
            }`}
          >
            {/* 缩略图 */}
            <div
              className="aspect-video bg-surface-900 flex items-center justify-center relative group cursor-pointer"
              onClick={() => {
                const src = result.dataUrl || imageCache[result.id];
                if (src) {
                  setPreviewImage(src);
                } else {
                  loadImage(result);
                }
              }}
            >
              {result.dataUrl ? (
                <img
                  src={result.dataUrl}
                  alt={`v${String(result.version).padStart(3, '0')}`}
                  className="w-full h-full object-cover"
                />
              ) : imageCache[result.id] ? (
                <img
                  src={imageCache[result.id]}
                  alt={`v${String(result.version).padStart(3, '0')}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-1 text-surface-500">
                  {result.imagePath ? (
                    <>
                      <ZoomIn size={16} />
                      <span className="text-[10px]">点击加载</span>
                    </>
                  ) : (
                    <span className="text-[10px]">无图片数据</span>
                  )}
                </div>
              )}

              {/* 操作层 */}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCompareClick(result);
                  }}
                  className="px-2 py-1 rounded bg-surface-800 text-surface-200 text-[11px] hover:bg-violet-600 transition-colors"
                >
                  <ArrowLeftRight size={12} className="inline mr-1" />
                  对比
                </button>
              </div>
            </div>

            {/* 版本信息 */}
            <div className="px-3 py-1.5 bg-surface-900 flex items-center justify-between">
              <span className="text-xs font-mono text-surface-400">
                v{String(result.version).padStart(3, '0')}
              </span>
              <span className="text-[10px] text-surface-500">
                {new Date(result.timestamp).toLocaleTimeString('zh-CN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* 全屏预览 */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center cursor-pointer"
          onClick={() => setPreviewImage(null)}
        >
          <img
            src={previewImage}
            alt="预览"
            className="max-w-[90vw] max-h-[90vh] rounded-lg shadow-2xl"
          />
        </div>
      )}

      {/* 对比提示 */}
      {selectedForCompare && (
        <div className="px-3 py-1.5 bg-amber-500/10 border-t border-amber-500/30 text-[11px] text-amber-400">
          已选择 v{String(selectedForCompare.version).padStart(3, '0')}，点击另一张图片完成对比
        </div>
      )}
    </div>
  );
}
