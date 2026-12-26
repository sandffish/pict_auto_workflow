import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ===== 类型 =====

export interface GalleryItem {
  id: string;
  // 压缩后的 JPEG dataURL（持久化用）
  imageDataUrl: string;
  // 最终用于生成的完整提示词（扩写后）
  prompt: string;
  // 用户原始输入需求
  rawRequest?: string;
  styleId?: string | null;
  styleLabel?: string | null;
  timestamp: string;
}

// 历史上限 20 张；收藏栏上限（localStorage 容量考虑）24 张
export const HISTORY_LIMIT = 20;
export const FAVORITES_LIMIT = 24;

interface GalleryState {
  history: GalleryItem[];   // 最新在前
  favorites: GalleryItem[]; // 最新在前

  addHistory: (item: GalleryItem) => void;
  removeHistory: (id: string) => void;
  clearHistory: () => void;

  addFavorite: (item: GalleryItem) => void;
  removeFavorite: (id: string) => void;
  toggleFavorite: (item: GalleryItem) => boolean; // 返回是否已收藏

  isFavorited: (id: string) => boolean;
}

function dedupeCap(list: GalleryItem[], item: GalleryItem, cap: number): GalleryItem[] {
  const next = [item, ...list.filter((i) => i.id !== item.id)];
  return next.slice(0, cap);
}

export const useGalleryStore = create<GalleryState>()(
  persist(
    (set, get) => ({
      history: [],
      favorites: [],

      addHistory: (item) =>
        set((s) => ({ history: dedupeCap(s.history, item, HISTORY_LIMIT) })),

      removeHistory: (id) =>
        set((s) => ({ history: s.history.filter((i) => i.id !== id) })),

      clearHistory: () => set({ history: [] }),

      addFavorite: (item) =>
        set((s) => ({ favorites: dedupeCap(s.favorites, item, FAVORITES_LIMIT) })),

      removeFavorite: (id) =>
        set((s) => ({ favorites: s.favorites.filter((i) => i.id !== id) })),

      toggleFavorite: (item) => {
        const exists = get().favorites.some((i) => i.id === item.id);
        if (exists) {
          set((s) => ({ favorites: s.favorites.filter((i) => i.id !== item.id) }));
          return false;
        }
        set((s) => ({ favorites: dedupeCap(s.favorites, item, FAVORITES_LIMIT) }));
        return true;
      },

      isFavorited: (id) => get().favorites.some((i) => i.id === id),
    }),
    {
      name: 'pict-gallery',
      // 超出配额时静默丢弃最旧数据，避免写入失败
      storage: {
        getItem: (name) => {
          const str = localStorage.getItem(name);
          return str ? JSON.parse(str) : null;
        },
        setItem: (name, value) => {
          try {
            localStorage.setItem(name, JSON.stringify(value));
          } catch {
            // 配额不足：逐条裁剪两个列表后重试一次
            try {
              const state = value as { state?: { history?: GalleryItem[]; favorites?: GalleryItem[] } };
              if (state?.state) {
                state.state.history = (state.state.history ?? []).slice(0, Math.floor(HISTORY_LIMIT / 2));
                state.state.favorites = (state.state.favorites ?? []).slice(0, Math.floor(FAVORITES_LIMIT / 2));
                localStorage.setItem(name, JSON.stringify(state));
              }
            } catch {
              /* 忽略 */
            }
          }
        },
        removeItem: (name) => localStorage.removeItem(name),
      },
    }
  )
);
