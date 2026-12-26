import React from 'react';
import { X } from 'lucide-react';

interface ImagePreviewProps {
  src: string | null;
  caption?: string;
  onClose: () => void;
}

export function ImagePreview({ src, caption, onClose }: ImagePreviewProps) {
  if (!src) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center cursor-pointer p-6"
      onClick={onClose}
    >
      <button
        className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
        title="关闭"
      >
        <X size={18} />
      </button>
      <img
        src={src}
        alt="预览"
        className="max-w-[90vw] max-h-[82vh] rounded-xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      />
      {caption && (
        <p className="mt-3 text-xs text-white/70 max-w-[80vw] truncate">{caption}</p>
      )}
    </div>
  );
}
