@echo off
rem SmartNote Stick 一键演示脚本（Windows）
rem 同时启动后端（统一 server.mjs）与前端（vite dev）

echo ============================================
echo  SmartNote Stick - 一键演示启动
echo ============================================
echo.

rem 检查依赖
if not exist "node_modules" (
  echo [1/3] 安装依赖...
  call npm install
  if errorlevel 1 (
    echo 依赖安装失败，请检查网络或 Node 版本。
    pause
    exit /b 1
  )
) else (
  echo [1/3] 依赖已存在，跳过安装。
)

rem 检查 .env
if not exist ".env" (
  echo [2/3] 未检测到 .env，从 .env.example 复制（默认 mock 模式）。
  copy .env.example .env >nul
) else (
  echo [2/3] .env 已存在，跳过。
)

echo [3/3] 启动服务...
echo.
echo   - 后端:  http://127.0.0.1:8000  ^(统一入口^)
echo   - 前端:  http://localhost:5173
echo.
echo 按 Ctrl+C 停止全部服务。
echo ============================================
echo.

start "SmartNoteStick-Backend" cmd /k "npm run server"
start "SmartNoteStick-Frontend" cmd /k "npm run dev"

exit /b 0
