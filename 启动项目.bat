@echo off
title PICT 自动图像生成工作流

cd /d "%~dp0"

echo ============================================
echo   PICT 自动图像生成工作流 - 快速启动
echo ============================================
echo.

where npm >nul 2>nul
if errorlevel 1 (
    echo [错误] 未检测到 Node.js / npm，请先安装：https://nodejs.org/
    echo.
    pause
    exit /b 1
)

if not exist "frontend\node_modules" (
    echo [首次运行] 正在安装前端依赖，可能需要几分钟，请耐心等待...
    echo.
    pushd frontend
    call npm install
    if errorlevel 1 (
        popd
        echo.
        echo [错误] 依赖安装失败，请检查网络后重试。
        pause
        exit /b 1
    )
    popd
    echo.
    echo [完成] 依赖安装成功。
    echo.
)

echo 正在启动开发服务器，浏览器将自动打开 http://localhost:5173 ...
echo 关闭本窗口即可停止服务。
echo.
pushd frontend
call npm run dev
popd

echo.
echo 开发服务器已退出。
pause
