# PICT 配置与部署

## 1. 安装

安装 Node.js 20+ 和 npm，克隆仓库后进入 `frontend`：

```powershell
npm ci
Copy-Item .env.example .env.local
```

编辑 `.env.local`：

```dotenv
DEEPSEEK_API_KEY=填写自己的LLM密钥
IMAGE_API_KEY=填写自己的图像接口密钥
```

这两个变量由 Vite 服务端配置读取，不能加 `VITE_` 前缀。环境文件不会提交。更改后需重启开发服务。默认代理地址为 DeepSeek 和 ApiYi，具体路由见 `vite.config.ts`。

## 2. 本地完整工作流

```powershell
npm run dev -- --host 127.0.0.1
```

打开 http://127.0.0.1:5173 ，在设置中保持 LLM 和图片接口基础地址为空，使用 `/api/ds` 和 `/api/image` 本地代理。也可配置自定义兼容接口的基础地址和密钥；这将由浏览器直连，目标必须允许 CORS。

新建任务 → 输入需求 → 可选上传参考图 → 扩写/编辑提示词 → 生成 → 查看或比较输出。自动归档写入仓库根目录 `assests/`，图片与提示词均被 Git 忽略。

## 3. 编排配置

前端的默认代理读取上面的环境变量；`config/` 的 JSON 用于 Roo Code 编排流程，不会自动注入前端代理。

```powershell
# 在仓库根目录执行
Copy-Item config/ds_api.example.json config/ds_api.json
Copy-Item config/image_api.example.json config/image_api.json
```

按 `workflow.md` 配置编排。`ds_api.json` 中 `api_key_env` 应设置为 `DEEPSEEK_API_KEY` 这样的环境变量名；图像配置按工作流要求填写本地私有密钥。两个实际配置文件均已加入忽略规则。

## 4. 构建与预览

```powershell
# frontend 目录
npm run build
npm run preview -- --host 127.0.0.1
```

构建输出为 `frontend/dist/`，预览默认使用 http://127.0.0.1:4173 。注意：Vite 的 `server.proxy` 仅在开发服务生效；预览虽包含保存图片中间件，但没有这里的开发 API 代理。预览时应在设置中配置允许 CORS 的直连接口，或由独立后端提供 `/api/ds`、`/api/image`。

## 5. 静态站点或远程部署

可将 `dist/` 部署至 HTTPS 静态站点，但静态服务器不会执行 Vite 插件：`/api/save-asset` 自动归档与默认 API 代理均不可用。需要完整功能时应另外实现有认证的服务端 API，再转发模型请求和保存图片。服务端密钥不得编译进浏览器资源。

File System Access API 的目录读写需要浏览器支持、用户授权和安全上下文，建议使用桌面 Chromium 浏览器；localhost 可用于本地开发。当前开发服务器没有用户认证，个人代理不应直接暴露至公网。

## 6. 常见问题与更新

- 401：检查对应密钥、账号额度和模型权限，重启服务；如使用代理，确认界面基础地址为空。
- CORS：自定义地址会触发浏览器直连，使用允许 CORS 的接口或本地代理。
- 静态部署生成失败：确认另行提供了 API 代理，或在设置中配置直连接口。
- 更新：备份本地配置、浏览器数据和 `assests/`，执行 `git pull --ff-only`、`npm ci`、`npm run build` 后重启。站点域名变化会改变浏览器存储所属域。
