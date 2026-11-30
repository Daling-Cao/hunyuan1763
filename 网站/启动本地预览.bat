@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 浑源志 · 本地预览服务（从 models 文件夹按需加载压缩 GLB 模型）
echo 关掉这个窗口即可停止预览服务。
echo.

where node >nul 2>nul
if %errorlevel%==0 (
  start /b node server.mjs
  goto :open
)

py -V >nul 2>nul
if %errorlevel%==0 (
  start /b py -m http.server 8000 --bind 127.0.0.1
  goto :open
)

python -V >nul 2>nul
if %errorlevel%==0 (
  start /b python -m http.server 8000 --bind 127.0.0.1
  goto :open
)

echo [错误] 未检测到 Node.js 或 Python，无法启动本地 HTTP 服务器。
echo 仍可直接双击 index.html 或 龟城3D.html 进行离线浏览。
pause
exit /b 1

:open
timeout /t 1 /nobreak >nul
start "" "http://localhost:8000/index.html"
echo 浏览器若未自动打开，请手动访问：
echo   首页：    http://localhost:8000/index.html
echo   3D 龟城： http://localhost:8000/龟城3D.html
pause >nul
