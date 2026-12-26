# PICT 自动图像生成工作流

基于 React、TypeScript、Vite 和 Zustand 的本地图像生成工作台，将需求整理、提示词扩写、参考图输入、生成和结果对比放在同一界面中。

## 已实现功能

- 任务创建、切换与状态管理，支持编辑原始需求和生成提示词。
- 通过兼容 Chat Completions 的 LLM 扩写提示词，提供多种风格选项。
- 纯文字生图；有参考图时自动切换图像编辑接口，最多接收 3 张参考图。
- 输出画廊、历史面板、图片预览和版本对比。
- 本地开发服务将生成图片和同名提示词写入 `assests/`（目录名沿用项目原拼写）。
- 可在设置中选择模型提供商、模型名、API 地址和密钥；支持浏览器本地状态持久化。
- 提供世界观配置和 Roo Code 工作流说明，便于按角色、画风、背景、姿势组织生成需求。

## 快速启动

需要 Node.js 20 或更高版本及 npm。

```powershell
git clone https://github.com/sandffish/pict_auto_workflow.git
cd pict_auto_workflow/frontend
npm ci
Copy-Item .env.example .env.local
```

编辑 `frontend/.env.local`，填写 `DEEPSEEK_API_KEY` 与 `IMAGE_API_KEY`，然后运行：

```powershell
npm run dev -- --host 127.0.0.1
```

默认访问 http://127.0.0.1:5173 。默认设置中 API 地址留空，使用 Vite 服务端代理。密钥不再写在源码中。详细配置、构建与部署限制见 [DEPLOY.md](DEPLOY.md)。

## 目录

| 路径 | 内容 |
| --- | --- |
| `frontend/src/components/` | 任务、提示词、画廊、设置等界面 |
| `frontend/src/services/api.ts` | LLM 和图像接口调用 |
| `frontend/src/store/` | 工作流、任务、画廊与设置状态 |
| `frontend/vite.config.ts` | 开发代理和本地图片归档中间件 |
| `config/*.example.json` | 无密钥的编排配置模板 |
| `config/worldview.json` | 世界观配置 |
| `prompts/` | 解析、扩写和模糊需求处理提示词 |
| `workflow.md` | Roo Code 编排说明 |
| `plan.md` / `frontend_plan.md` | 历史设计方案，可能包含待实现内容 |

## 使用边界

此仓库提供个人本地工作台，没有独立的生产 API 后端或用户认证。浏览器直连模式受供应商 CORS 策略限制，并会在浏览器保存配置的密钥。默认代理模式适合个人本机使用。模型名为配置值，应按自己账号实际可用的模型调整。个人生成图片、运行日志与真实 API 配置不随仓库上传。
