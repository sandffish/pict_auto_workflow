/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // 暖白表面色阶（Claude 风格）
        // 注意：数值沿用旧语义 —— 100~600 为文字色（深→浅），700~950 为边框/背景色
        surface: {
          50: '#FAF9F5',   // 主背景（最浅米白）
          100: '#3D3929',  // 一级文字（暖炭黑）
          200: '#504A3D',  // 二级文字
          300: '#6B6455',  // 标签文字
          400: '#8A8375',  // 弱化图标/标签
          500: '#A59D8E',  // 占位符/提示
          600: '#DAD4C7',  // 强边框
          700: '#E7E3D8',  // 默认边框 / 进度条轨道 / 行悬停
          800: '#FFFFFF',  // 卡片 / 对话框 / 输入框（纯白）
          900: '#F0EEE6',  // 侧栏 / 顶栏（Anthropic 米色）
          950: '#FAF9F5',  // 主区域背景
        },
        // Claude 品牌橙（原 violet 强调色全局替换）
        violet: {
          300: '#EBB99C',
          400: '#D97757',
          500: '#CE6B49',
          600: '#BD5D3C',
          700: '#A04C2F',
        },
      },
      fontFamily: {
        serif: ['Georgia', 'Cambria', 'Times New Roman', 'serif'],
      },
    },
  },
  plugins: [],
};
